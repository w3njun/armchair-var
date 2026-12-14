import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { matchday, reference } from '../src/game/challenges.ts';

const fields = ['id', 'status', 'competition', 'date', 'fixture', 'kind', 'players', 'question', 'matchRuling', 'laterReview', 'gameAnswer', 'source'];
const competitions = ['Premier League', 'La Liga', 'Champions League', 'World Cup', 'Euros', 'FA Cup'];
const kinds = ['offside', 'interference', 'penalty', 'handball', 'goal-line', 'boundary', 'card', 'foul', 'restart'];
const file = readFileSync(new URL('./incidents.tsv', import.meta.url), 'utf8');
const [header, ...rows] = file.trimEnd().split(/\r?\n/);
assert.equal(header, fields.join('\t'), 'Unexpected incident columns');

const ids = new Set();
const questions = new Set();
const events = new Set();
const fixtures = new Set();
const records = rows.map((row, index) => {
  const values = row.split('\t');
  assert.equal(values.length, fields.length, `Wrong column count on line ${index + 2}`);
  const record = Object.fromEntries(fields.map((field, position) => [field, values[position]]));
  const { id, status, competition, date, fixture, kind, players, question, gameAnswer, source } = record;
  assert(values.every(value => value.trim() && value.trim() === value), `Empty or padded field on line ${index + 2}`);
  assert(/^[a-z0-9]+(-[a-z0-9]+)+$/.test(id) && !ids.has(id), `Invalid or duplicate ID: ${id}`);
  assert(competitions.includes(competition) && kinds.includes(kind), `Unknown competition or kind: ${id}`);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().startsWith(date), `Invalid date: ${id}`);
  assert(fixture.includes(' v ') && question.endsWith('?') && !questions.has(question), `Check fixture or question: ${id}`);
  const event = [date, fixture, kind, ...players.split('; ').sort()].join('|');
  assert(!events.has(event), `Duplicate incident: ${id}`);
  assert(new URL(source).protocol === 'https:', `Missing HTTPS match source: ${id}`);
  ids.add(id);
  questions.add(question);
  events.add(event);
  fixtures.add(`${date}|${fixture}`);

  const challenge = matchday.find(item => item.id === id);
  if (challenge) {
    const { match } = challenge;
    assert(status === 'preview' && kind === 'offside', `Invalid preview: ${id}`);
    assert.equal(fixture, challenge.name, id);
    assert.equal(source, match.source, id);
    assert.equal(date, new Date(`${match.date} UTC`).toISOString().slice(0, 10), id);
    assert(match.competition.startsWith(competition) && players.includes(match.subject), `Check match details: ${id}`);
    assert(players.split('; ').every(name => match.setup.includes(name)), `Missing player in setup: ${id}`);
    assert.equal(gameAnswer, reference(challenge).decision, `Scoring disagrees with the bank: ${id}`);
  } else {
    assert(status === 'research' && gameAnswer === '—', `Unplayable incident has a score or preview: ${id}`);
  }
  return record;
});

assert(records.length >= 100, 'The bank needs at least 100 incidents');
assert.equal(new Set(matchday.map(item => item.id)).size, 5, 'A run needs five different incidents');
assert.equal(matchday.length, 5);
for (const item of matchday) assert(ids.has(item.id), `Missing preview: ${item.id}`);

const review = process.argv.includes('--review');
const terms = process.argv.slice(2).filter(term => term !== '--review').map(term => term.toLowerCase());
const matches = records.filter(({ id, status, competition, kind, date, players, fixture }) =>
  terms.every(term => [id, status, competition, kind, date, players, fixture].some(value => value.toLowerCase().includes(term))));
console.log(`${records.length} incidents · ${fixtures.size} fixtures · ${matchday.length} playable · ${records.length - matchday.length} research`);
if (terms.length) {
  console.table(matches.map(({ date, fixture, kind, players, status, id }) => ({ date, fixture, kind, players, status, id })));
} else {
  console.log(competitions.map(name => `${name}: ${records.filter(record => record.competition === name).length}`).join(' · '));
}

if (review) {
  const template = readFileSync(new URL('./review.template.html', import.meta.url), 'utf8');
  const data = JSON.stringify(matches).replaceAll('<', '\\u003c');
  writeFileSync(new URL('./review.local.html', import.meta.url), template.replace('[]</script>', () => `${data}</script>`));
  console.log('Open bank/review.local.html locally. Keep this review copy out of the public build.');
}
