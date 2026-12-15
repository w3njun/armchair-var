import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { answerFor, choicesFor, judge, matchRuling, LIMIT_MS, lineup, matchday, MAX_POINTS, reference, resolveRun, roster } from '../src/game/challenges.ts';
import { options } from '../src/game/decisions.ts';
import { isTally, isVote, voteVersion } from '../src/game/contract.ts';
import { scoreSubmission, submission, totalScore } from '../src/game/scores.ts';
import { matchStills } from '../src/game/stills.ts';
import { gameScene } from '../src/tactics/plays.ts';
import { leadingEdge, skeleton } from '../src/tactics/rig.ts';
import { camera, flight } from '../src/tactics/scene.ts';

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
