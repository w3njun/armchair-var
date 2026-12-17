// Owner-only funnel report from the Workers Analytics Engine dataset written by /api/events.
// Usage: CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… npm run metrics -- [days]
// The token needs Account › Account Analytics › Read. Counts are anonymous steps, not people.

const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const token = process.env.CLOUDFLARE_API_TOKEN;
const days = Number(process.argv[2] ?? 7);
const dataset = 'armchair_var_events';
if (!account || !token) throw new Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (Account Analytics Read).');
if (!Number.isInteger(days) || days < 1 || days > 90) throw new Error('Days must be a whole number from 1 to 90.');

const window = `timestamp > NOW() - INTERVAL '${days}' DAY`;
const n = 'SUM(_sample_interval)';

async function query(sql) {
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: `${sql} FORMAT JSON`,
  });
  if (!response.ok) throw new Error(`Analytics Engine ${response.status}: ${await response.text()}`);
  return (await response.json()).data.map(row => Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, key === 'n' || key === 'position' || key === 'average' ? Number(value) : value])));
}

const [steps, positions, scores, incidents, timeouts, countries, daily, scored] = await Promise.all([
  query(`SELECT blob1 AS name, blob2 AS detail, blob3 AS via, ${n} AS n FROM ${dataset} WHERE ${window} GROUP BY name, detail, via`),
  query(`SELECT double1 AS position, blob2 AS detail, ${n} AS n FROM ${dataset} WHERE ${window} AND blob1 = 'call' GROUP BY position, detail ORDER BY position`),
  query(`SELECT blob2 AS detail, SUM(_sample_interval * double1) / ${n} AS average, ${n} AS n FROM ${dataset} WHERE ${window} AND blob1 = 'finish' AND blob2 != 'practice' GROUP BY detail`),
  query(`SELECT blob4 AS incident, blob3 AS via, ${n} AS n FROM ${dataset} WHERE ${window} AND blob1 = 'landing' AND blob4 != '' GROUP BY incident, via ORDER BY n DESC LIMIT 15`),
  query(`SELECT blob4 AS incident, blob2 AS detail, ${n} AS n FROM ${dataset} WHERE ${window} AND blob1 = 'call' GROUP BY incident, detail`),
  query(`SELECT blob5 AS country, ${n} AS n FROM ${dataset} WHERE ${window} AND blob1 = 'landing' GROUP BY country ORDER BY n DESC LIMIT 10`),
  query(`SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, blob1 AS name, ${n} AS n FROM ${dataset} WHERE ${window} AND blob1 IN ('landing', 'start', 'finish', 'share') GROUP BY day, name ORDER BY day`),
  query(`SELECT ${n} AS n FROM ${dataset} WHERE ${window} AND blob1 = 'landing' AND double1 = 1`),
]);

const count = (name, detail, via) => steps
  .filter(row => row.name === name && (!detail || [detail].flat().includes(row.detail)) && (!via || row.via === via))
  .reduce((total, row) => total + row.n, 0);
const rate = (part, whole) => whole ? `${(100 * part / whole).toFixed(1)}%` : '–';
const line = (label, value, note = '') => console.log(`  ${label.padEnd(34)}${String(value).padStart(8)}  ${note}`);

const landings = count('landing');
const timed = ['timed', 'challenge'];
const starts = count('start', timed);
const finishes = count('finish', timed);
const shares = count('share');
const challengeLandings = count('landing', 'challenge');

console.log(`\nArmchair VAR funnel · last ${days} days · anonymous step counts (sampled totals)\n`);
line('Landings', landings);
for (const via of ['direct', 'x', 'share']) line(`  via ${via}`, count('landing', null, via));
for (const entry of ['home', 'incident', 'challenge']) line(`  entry ${entry}`, count('landing', entry));
line('  challenge links with a score', scored[0]?.n ?? 0);
line('Guide shown', count('guide'), rate(count('guide'), landings) + ' of landings');
line('Timed runs started', starts, rate(starts, landings) + ' of landings');
line('  of which challenge runs', count('start', 'challenge'));
for (const position of [1, 2, 3, 4, 5]) {
  const reached = positions.filter(row => row.position === position).reduce((t, r) => t + r.n, 0);
  const late = positions.find(row => row.position === position && row.detail === 'timeout')?.n ?? 0;
  line(`  call ${position} decided`, reached, `${rate(reached, starts)} of starts · ${rate(late, reached)} timed out`);
}
line('Timed runs finished', finishes, rate(finishes, starts) + ' of starts');
for (const { detail, average, n: runs } of scores) line(`  avg score · ${detail}`, Math.round(average), `${runs} runs`);
line('Practice runs started', count('start', 'practice'));
line('Shuffle & play again', count('replay', 'shuffle'), rate(count('replay', 'shuffle'), finishes) + ' of finishes');
line('Shares', shares, rate(shares, finishes) + ' of finishes');
for (const channel of ['result', 'x', 'native', 'copy', 'png']) line(`  ${channel}`, count('share', channel));
line('Leaderboard opened / posted', `${count('board', 'open')}/${count('board', 'post')}`);

console.log('\nViral loop');
line('Challenge landings per share', shares ? (challengeLandings / shares).toFixed(2) : '–');
line('Challenge runs finished', count('finish', 'challenge'), rate(count('finish', 'challenge'), challengeLandings) + ' of challenge landings');
line('New challenge finishes per finish', finishes ? (count('finish', 'challenge') / finishes).toFixed(2) : '–', 'rough K-factor');

console.log('\nTop landing incidents');
for (const row of incidents) line(`  ${row.incident} (${row.via})`, row.n);

console.log('\nHardest calls by timeout share (≥ 20 decisions)');
const byIncident = new Map();
for (const row of timeouts) {
  const entry = byIncident.get(row.incident) ?? { total: 0, late: 0 };
  entry.total += row.n;
  if (row.detail === 'timeout') entry.late += row.n;
  byIncident.set(row.incident, entry);
}
[...byIncident].filter(([, e]) => e.total >= 20).sort((a, b) => b[1].late / b[1].total - a[1].late / a[1].total).slice(0, 10)
  .forEach(([incident, e]) => line(`  ${incident}`, e.total, rate(e.late, e.total) + ' timed out'));

console.log('\nLandings by country');
for (const row of countries) line(`  ${row.country || 'unknown'}`, row.n);

console.log('\nDaily');
const dayRows = new Map();
for (const row of daily) dayRows.set(row.day.slice(0, 10), { ...dayRows.get(row.day.slice(0, 10)), [row.name]: row.n });
console.log(`  ${'day'.padEnd(12)}${['landing', 'start', 'finish', 'share'].map(s => s.padStart(9)).join('')}`);
for (const [day, row] of dayRows) console.log(`  ${day.padEnd(12)}${['landing', 'start', 'finish', 'share'].map(s => String(row[s] ?? 0).padStart(9)).join('')}`);
console.log('\nSmall samples swing wildly. Report counts, not just percentages, until each step has hundreds of events.\n');
