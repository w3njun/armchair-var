import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { answerFor, choicesFor, judge, matchRuling, LIMIT_MS, lineup, matchday, MAX_POINTS, reference, resolveRun, roster } from '../src/game/challenges.ts';
import { options } from '../src/game/decisions.ts';
import { isTally, isVote, voteVersion } from '../src/game/contract.ts';
import { scoreSubmission, submission, totalScore } from '../src/game/scores.ts';
import { isMetric, metricBytes, metricDetails } from '../src/game/metrics.ts';
import { formatRival, grid, marksFor, parseRival, resultText, sameRun } from '../src/game/rival.ts';
import { matchStills } from '../src/game/stills.ts';
import { gameScene, plays } from '../src/tactics/plays.ts';
import { leadingEdge, skeleton } from '../src/tactics/rig.ts';
import { ballRadius, camera, flight } from '../src/tactics/scene.ts';

function answer(item, time = 500) {
  const call = answerFor(item);
  const line = item.kind ? null : reference(item).boundary;
  return judge(item, call, line, time, true);
}

test('kickoffs, pinned links, shares and shuffles use five different decisions in the required mix', () => {
  for (const pin of [...roster, undefined]) {
    let previous = [];
    for (let pass = 0; pass < 40; pass++) {
      const run = lineup(pass ? undefined : pin?.id, previous);
      if (!pass && pin) assert.equal(run[0], pin);
      const ids = run.map(item => item.id);
      assert.equal(new Set(ids).size, 5);
      assert(!previous.some(item => ids.includes(item.id)));
      assert.deepEqual(run.map(item => item.kind ?? 'offside').sort(), ['card', 'goal', 'offside', 'offsideReview', 'penalty']);
      assert.equal(new Set(run.map(call => call.name + call.match.date)).size, 5);
      assert.deepEqual(resolveRun(ids), run);
      const results = run.map(item => answer(item));
      assert.equal(totalScore(results).score, 5 * MAX_POINTS);
      assert.deepEqual(scoreSubmission(submission(results)), totalScore(results));
      previous = run;
    }
  }
  assert.equal(resolveRun(matchday.map(item => item.id)), null);
  assert.equal(resolveRun(Array(5).fill(roster[0].id)), null);
  assert.equal(resolveRun(['bogus']), null);
});

test('a shared run cannot include two different decisions from the same fixture', () => {
  const run = lineup('aguero-sterling-2019');
  const ids = run.map(call => call.kind === 'goal' ? 'llorente-corner-2019' : call.id);
  assert.equal(resolveRun(ids), null);
});

test('all calls have publisher pages and only identified stills can be released', () => {
  const photos = JSON.parse(readFileSync(new URL('../assets/stills.sha256.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(matchStills).sort(), roster.map(call => call.id).sort());
  for (const { id } of roster) {
    const still = matchStills[id];
    assert(still.caption.trim() && still.publisher.trim() && still.kind, id);
    if (still.focus) {
      const [detail, x, y] = still.focus;
      assert(detail && [x, y].every(n => n >= 0 && n <= 100), id);
    }
    const page = new URL(still.source);
    assert.equal(page.protocol, 'https:', id);
    assert.doesNotMatch(page.pathname, /\.(?:jpe?g|png|webp|gif|avif)$/i, id);
  }
  const paths = new Set();
  for (const [id, digest] of Object.entries(photos)) {
    assert(Object.hasOwn(matchStills, id), id);
    assert.match(digest, /^[0-9a-f]{64}$/, id);
    paths.add(digest.slice(0, 20));
  }
  assert.equal(paths.size, Object.keys(photos).length, 'Each still must have its own public path');
});

test('each category accepts only its own choices and meaningful line data', () => {
  for (const item of roster) {
    const run = lineup(item.id);
    const results = run.map(call => answer(call));
    const { choice, line } = results[0];
    assert.equal(results[0].points, MAX_POINTS);
    assert(answer(item, 12000).points < MAX_POINTS);
    const vote = { version: voteVersion, drill: item.id, call: choice, line, club: null, source: 'direct' };
    assert(isVote(vote));
    const wrongLine = item.kind ? 100 : null;
    assert(!isVote({ ...vote, line: wrongLine }));
    const invalid = submission(results);
    invalid.calls[0].line = wrongLine;
    assert.equal(scoreSubmission(invalid), null);
    const choices = choicesFor(item);
    for (const call of [...Object.values(options).flat(), 'inconclusive']) {
      assert.equal(isVote({ ...vote, call }), choices.includes(call));
      const attempt = submission(results);
      attempt.calls[0].choice = call;
      const score = scoreSubmission(attempt);
      if (!choices.includes(call)) assert.equal(score, null);
      else assert.equal(score.correct, call === choice ? 5 : 4);
    }
    const late = answer(item, LIMIT_MS);
    assert.equal(late.choice, null);
    assert.equal(late.points, 0);
    results[0] = late;
    assert.deepEqual(scoreSubmission(submission(results)), totalScore(results));
    assert.equal(judge(item, choice, line, 10, false).points, 0);
  }
});

test('editorial calls decide the score even when the official ruled differently', () => {
  for (const [id, editor, match] of [
    ['gyokeres-arm-2026', 'handball offence', 'no penalty'],
    ['de-jong-boot-2010', 'straight red', 'yellow'],
    ['kovacic-rice-2023', 'second yellow', 'no second yellow'],
    ['gabriel-costa-2015', 'yellow', 'straight red'],
    ['van-persie-whistle-2011', 'no card', 'second yellow'],
    ['campbell-header-2004', 'no foul', 'no goal'],
    ['doku-high-boot-2024', 'penalty', 'no penalty'],
    ['hurst-wembley-1966', 'inconclusive', 'goal'],
    ['spurs-liverpool-2023', 'onside', 'offside · no goal'],
  ]) {
    const item = roster.find(call => call.id === id);
    assert.equal(answerFor(item), editor);
    assert.equal(matchRuling(item), match);
    assert.equal(answer(item).correct, true);
    if (choicesFor(item).includes(match)) assert.equal(judge(item, match, null, 600, true).points, 0);
  }
  for (const item of roster) {
    assert.equal(choicesFor(item).includes('inconclusive'), !!item.kind);
    assert(choicesFor(item).includes(answerFor(item)));
    assert(matchRuling(item));
  }
});

test('Qatar v Ecuador freezes at the first header with two defenders closer to goal than the keeper', () => {
  const item = roster.find(call => call.id === 'estrada-keeper-2022');
  assert.equal(judge(item, 'offside', null, 600, true).points, MAX_POINTS);
  assert.equal(judge(item, 'onside', null, 600, true).points, 0);
  assert.equal(matchRuling(item), 'no goal');
  const scene = gameScene(item.id);
  const [runner, lineDefender, last, header, keeper] = scene.actors;
  const opponents = [...scene.actors, ...scene.support]
    .filter(person => person.team === 'defence' || person.team === 'keeper')
    .sort((a, b) => leadingEdge(b)[0] - leadingEdge(a)[0]);
  assert.deepEqual(opponents.slice(0, 2), [last, lineDefender]);
  assert.equal(keeper.team, 'keeper');
  const boot = leadingEdge(runner);
  assert(boot[2] < .15 && boot[0] > flight(scene.ball, 0)[0]);
  assert.deepEqual(opponents.filter(person => leadingEdge(person)[0] > boot[0]), [last]);

  // The free kick, side view and high camera all look towards a goal on the left.
  for (const index of scene.shots.keys()) {
    const { screen } = camera(scene, index, 0);
    const order = [[...scene.goal, 0], ...[last, runner, lineDefender, keeper].map(leadingEdge)]
      .map(point => screen(point).point[0]);
    assert(order.every((x, i) => !i || x > order[i - 1]), scene.shots[index][0]);
  }

  const gap = (time, point) => Math.hypot(...flight(scene.ball, time).map((value, i) => value - point[i]));
  assert(skeleton(keeper, -.04).limbs.some(({ hand }) => gap(-.04, hand) < .2));
  assert(gap(0, skeleton(header, 0).head) < .25);
  assert(gap(.4, skeleton(runner, .4).head) < .25);
});

const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));

test('offside freezes coincide with an attacking touch and preserve the line across lanes', () => {
  for (const [id, scene] of Object.entries(plays)) {
    if (scene.kind !== 'offside') continue;
    const [runner, ...others] = scene.actors;
    const ball = flight(scene.ball, 0);
    assert(others.some(person => {
      if (person.team !== 'attack') return false;
      const { head, limbs } = skeleton(person, 0);
      return distance(head, ball) < .25 || limbs.some(({ foot, heel }) => Math.min(distance(foot, ball), distance(heel, ball)) < .2);
    }), id);
    const second = others.filter(p => p.team === 'keeper' || p.team === 'defence')
      .map(leadingEdge).sort((a, b) => b[0] - a[0])[1];
    const limit = Math.max(second[0], ball[0] + ballRadius);
    const bootOrBody = leadingEdge(runner);
    const { screen, scale } = camera(scene, 1, 0);
    const x = point => screen(point).point[0];
    const projected = Math.abs(x(bootOrBody) - x([limit, second[1], 0])) / scale;
    assert(Math.abs(projected - Math.abs(bootOrBody[0] - limit)) < 1e-6, id);
    if (id === 'lundstram-toe-2019') assert(projected < .001, 'Disputed shoulder comparison illustrated level');
  }
});

test('side and overhead cameras agree on the whole ball and the outer edge of the paint', () => {
  // The unresolved cases illustrate the limiting position. No measured margin is available.
  const unresolved = ['yamal-flick-2024', 'garcia-anfield-2005', 'hurst-wembley-1966', 'willock-byline-2023'];
  const crossed = ['nyland-goal-line-2020', 'messi-neto-2017', 'lampard-bounce-2010', 'devic-clearance-2012'];
  for (const id of [...unresolved, ...crossed, 'mitoma-byline-2022']) {
    const scene = gameScene(id);
    const ball = flight(scene.ball, 0);
    const [line] = scene.goal;
    const margin = ball[0] - line - ballRadius;
    if (unresolved.includes(id)) assert(Math.abs(margin) < 1e-6, id);
    else if (crossed.includes(id)) assert(margin > 0, id);
    else assert(margin < 0, id);
    const direction = Math.sign(Math.cos(scene.shots[0][1] * Math.PI / 180));
    for (const index of [1, 2]) {
      const { screen } = camera(scene, index, 0);
      const edge = screen([line, 0, 0]).point[0];
      const { point, size } = screen(ball);
      assert(Math.abs(direction * (point[0] - edge) / size - ballRadius - margin) < 1e-6, id);
    }
  }
});

test('catch, spill, flicks and clearances stay connected to the ball', () => {
  const carry = gameScene('nyland-goal-line-2020');
  for (let tick = -93; tick <= 140; tick++) {
    const time = tick / 100;
    const ball = flight(carry.ball, time);
    for (const { hand } of skeleton(carry.actors[0], time).limbs) {
      assert(Math.abs(distance(ball, hand) - ballRadius) < .01, `Lost grip at ${time}s`);
    }
  }
  for (const [id, actor, time, part] of [
    ['messi-neto-2017', 0, -1.04, 'hand'], ['messi-neto-2017', 0, 0, 'hand'],
    ['yamal-flick-2024', 1, -.52, 'foot'], ['yamal-flick-2024', 0, 0, 'hand'],
    ['garcia-anfield-2005', 1, -.97, 'foot'], ['garcia-anfield-2005', 0, 0, 'foot'],
    ['devic-clearance-2012', 1, -1.09, 'hand'], ['devic-clearance-2012', 0, 0, 'foot'],
    ['hurst-wembley-1966', 1, .95, 'head'], ['willock-byline-2023', 0, 0, 'foot'],
    ['mitoma-byline-2022', 0, 0, 'foot'], ['mitoma-byline-2022', 1, .92, 'knee'],
  ]) {
    const scene = gameScene(id);
    const ball = flight(scene.ball, time);
    const pose = skeleton(scene.actors[actor], time);
    const points = part === 'head' ? [pose.head] : pose.limbs.map(limb => limb[part]);
    assert(points.some(point => distance(point, ball) < (part === 'head' ? .25 : .2)), `${id} ${part} at ${time}s`);
  }
  for (const time of [-.39, .69]) {
    const ball = flight(plays['lampard-bounce-2010'].ball, time);
    assert(Math.abs(ball[2] + ballRadius - 2.44) < .001);
  }
});

test('crowd counts and club totals match the choices for each question', () => {
  const line = matchday[0];
  const tally = { total: 7, counts: [3, 4], median: 424, groups: [{ club: 'Arsenal', total: 5, counts: [2, 3] }] };
  assert(isTally(tally, line));
  assert(!isTally({ ...tally, median: null }, line));
  assert(!isTally({ ...tally, counts: [0, 7] }, line));
  assert(!isTally({ ...tally, counts: [2, 4] }, line));
  const card = roster.find(call => call.kind === 'card');
  assert.deepEqual(choicesFor(card), ['no card', 'yellow', 'straight red', 'inconclusive']);
  const repeat = roster.find(call => call.id === 'kovacic-rice-2023');
  assert.deepEqual(choicesFor(repeat), ['no card', 'second yellow', 'straight red', 'inconclusive']);
  const split = { total: 7, counts: [0, 3, 3, 1], median: null, groups: [] };
  assert(isTally(split, card));
  assert(!isTally({ ...split, median: 424 }, card));
  assert(!isTally(tally, card));
  assert(!isTally({ ...split, counts: [7, 0] }, card));
  assert(!isTally({ ...split, counts: [-1, 3, 2, 3] }, card));
});

test('funnel events accept only fixed steps, public incident IDs and bounded values', () => {
  const call = { name: 'call', detail: 'answered', via: 'x', incident: roster[0].id, value: 3 };
  assert(isMetric(call));
  assert(isMetric({ name: 'landing', detail: 'home', via: 'direct', incident: null, value: 0 }));
  assert(isMetric({ name: 'landing', detail: 'challenge', via: 'share', incident: roster[1].id, value: 1 }));
  assert(isMetric({ name: 'finish', detail: 'challenge', via: 'share', incident: null, value: 1000 }));
  assert(isMetric({ name: 'share', detail: 'result', via: 'direct', incident: null, value: 1 }));
  for (const [name, details] of Object.entries(metricDetails)) {
    for (const detail of details) {
      const named = name === 'call' || (name === 'landing' && detail !== 'home');
      const value = name === 'call' || name === 'share' ? 1 : 0;
      const metric = { name, detail, via: 'direct', incident: named ? roster[0].id : null, value };
      assert(isMetric(metric), `${name}:${detail}`);
      assert(JSON.stringify({ ...metric, incident: roster.reduce((a, b) => a.id.length > b.id.length ? a : b).id }).length < metricBytes);
    }
  }
  for (const bad of [
    { ...call, detail: 'skipped' }, { ...call, name: 'toString' }, { ...call, via: 'email' },
    { ...call, incident: null }, { ...call, incident: 'channel-run' }, { ...call, value: 0 }, { ...call, value: 6 },
    { ...call, value: 2.5 }, { ...call, browser: 'abc' }, { name: 'guide', detail: 'shown', via: 'direct', incident: roster[0].id, value: 0 },
    { name: 'finish', detail: 'practice', via: 'direct', incident: null, value: 40 },
    { name: 'finish', detail: 'timed', via: 'direct', incident: null, value: 1001 },
    { name: 'share', detail: 'x', via: 'direct', incident: null, value: 3 }, null, [], 'call',
  ]) assert(!isMetric(bad), JSON.stringify(bad));
});

test('challenge links carry a plausible score and right/wrong pattern but no calls', () => {
  const run = lineup();
  const results = run.map((item, index) => index === 1 ? judge(item, null, null, LIMIT_MS, true)
    : index === 3 ? judge(item, choicesFor(item).find(call => call !== answerFor(item)), item.kind ? null : 0, 900, true)
    : answer(item));
  const encoded = formatRival(results);
  assert.match(encoded, /^\d+\.ytyny$/);
  assert.deepEqual(parseRival(encoded), { score: totalScore(results).score, marks: marksFor(results) });
  assert.equal(grid(marksFor(results)), '🟩⬛🟩🟥🟩');
  for (const call of results) assert(!encoded.includes(String(call.choice)));
  assert.equal(parseRival('1000.yyyyy').score, 1000);
  assert.equal(parseRival('0.nnntn').score, 0);
  for (const bad of [null, '', '1001.yyyyy', '201.ynnnn', '39.ynnnn', '50.nnnnn', '500.yyyy', '500.yyyyyy', '500.yyyya', '-1.nnnnn', '500yyyyy']) {
    assert.equal(parseRival(bad), null, bad);
  }
  const text = resultText(results, { score: 0, marks: ['n', 'n', 'n', 'n', 'n'] });
  assert.match(text, /^Armchair VAR \d+\/1000 · beat 0\n🟩⬛🟩🟥🟩\n/);
  assert(!resultText(results, { score: 1000, marks: ['y', 'y', 'y', 'y', 'y'] }).includes('· beat'));
  assert(sameRun(run, [...run]));
  assert(!sameRun(run, [...run].reverse()));
  assert(!sameRun(run, null));
});
