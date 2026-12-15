import { isSubmission, judge, LIMIT_MS, roster, MAX_POINTS, resolveRun, RUN_LENGTH, type Result } from './challenges.ts';

export const leaderboardPath = '/api/leaderboard';
export const boardSize = 10;
export const scoringVersion = 4;
export const boardKey = `v${scoringVersion}:${roster.map(item => item.id).sort().join('/')}`;

export interface Score {
  score: number;
  correct: number;
  elapsedMs: number;
}

export interface Standing extends Score {
  rank: number;
  ref: string;
  mine: boolean;
}

export function totalScore(rounds: Result[]): Score {
  return {
    score: rounds.reduce((total, round) => total + round.points, 0),
    correct: rounds.filter(round => round.correct).length,
    elapsedMs: rounds.reduce((total, round) => total + round.elapsedMs, 0),
  };
}

export function compareScores(left: Score, right: Score) {
  return right.score - left.score || right.correct - left.correct || left.elapsedMs - right.elapsedMs;
}

export function isScore(value: unknown): value is Score {
  if (!value || typeof value !== 'object') return false;
  const { score, correct, elapsedMs } = value as Score;
  return Number.isInteger(correct) && correct >= 0 && correct <= RUN_LENGTH &&
    Number.isInteger(score) && score >= 0 && score <= correct * MAX_POINTS &&
    Number.isInteger(elapsedMs) && elapsedMs >= 0 && elapsedMs <= RUN_LENGTH * LIMIT_MS;
}

export function isBoard(value: unknown): value is Standing[] {
  if (!Array.isArray(value) || value.length > boardSize + 1) return false;
  let seenMine = false;
  return value.every((entry: Standing, index) => {
    if (!isScore(entry) || Object.keys(entry).length !== 6 || typeof entry.mine !== 'boolean' ||
        typeof entry.ref !== 'string' || !/^[A-F0-9]{6}$/.test(entry.ref) || (entry.mine && seenMine)) return false;
    if (entry.mine) seenMine = true;
    return Number.isSafeInteger(entry.rank) && (index < boardSize ? entry.rank === index + 1 : entry.mine && entry.rank > boardSize) &&
      (!index || compareScores(value[index - 1], entry) <= 0);
  });
}

export function submission(rounds: Result[]) {
  return {
    version: scoringVersion,
    calls: rounds.map(({ challenge, choice, line, elapsedMs }) => ({ id: challenge.id, choice, line, elapsedMs })),
  };
}

export function scoreSubmission(value: unknown): Score | null {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2) return null;
  const { version, calls } = value as ReturnType<typeof submission>;
  if (version !== scoringVersion || !Array.isArray(calls) || calls.length !== RUN_LENGTH) return null;
  const schedule = resolveRun(calls.map(call => call?.id));
  if (!schedule) return null;
  const results: Result[] = [];
  for (const [index, call] of calls.entries()) {
    if (!call || typeof call !== 'object' || Object.keys(call).length !== 4) return null;
    const { choice, line, elapsedMs } = call;
    if (!Number.isInteger(elapsedMs) || elapsedMs < 0 || elapsedMs > LIMIT_MS ||
        !isSubmission(schedule[index], choice, line, elapsedMs === LIMIT_MS)) return null;
    results.push(judge(schedule[index], choice, line, elapsedMs, true));
  }
  return totalScore(results);
}
