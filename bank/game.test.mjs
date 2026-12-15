import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { judge, LIMIT_MS, lineup, matchday, MAX_POINTS, reference, resolveRun, roster } from '../src/game/challenges.ts';
import { options } from '../src/game/decisions.ts';
import { isTally, isVote } from '../src/game/contract.ts';
import { scoreSubmission, submission, totalScore } from '../src/game/scores.ts';
import { matchStills } from '../src/game/stills.ts';

function answer(item, time = 500) {
  const call = item.kind ? item.decision : reference(item).decision;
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
    const vote = { drill: item.id, call: choice, line, club: null, source: 'direct' };
    assert(isVote(vote));
    const wrongLine = item.kind ? 100 : null;
    assert(!isVote({ ...vote, line: wrongLine }));
    const invalid = submission(results);
    invalid.calls[0].line = wrongLine;
    assert.equal(scoreSubmission(invalid), null);
    const choices = options[item.kind ?? 'offside'];
    for (const call of Object.values(options).flat()) {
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

test('crowd comparisons require line medians only for eligible offsides', () => {
  const tally = { total: 7, first: 3, median: null, groups: [{ club: 'Arsenal', total: 5, first: 2 }] };
  assert(isTally(tally, false));
  assert(!isTally(tally, true));
  assert(isTally({ ...tally, median: 424 }, true));
  assert(!isTally({ ...tally, median: 424 }, false));
  assert(!isTally({ ...tally, first: 8 }, false));
});
