import { CALL_POINTS, LIMIT_MS, MAX_POINTS, RUN_LENGTH, type Challenge, type Result } from './challenges.ts';

/** y = matched the editor, n = wrong call, t = timed out. */
export type Mark = 'y' | 'n' | 't';

export interface Rival {
  score: number;
  marks: Mark[];
}

export const rivalParam = 'vs';

const squares: Record<Mark, string> = { y: '🟩', n: '🟥', t: '⬛' };

export function marksFor(rounds: Result[]): Mark[] {
  return rounds.map(round => !round.choice ? 't' : round.correct ? 'y' : 'n');
}

export function formatRival(rounds: Result[]) {
  const score = rounds.reduce((total, round) => total + round.points, 0);
  return `${score}.${marksFor(rounds).join('')}`;
}

// A challenge link carries the sender's points and right/wrong pattern, never their calls or the answers.
// It is unauthenticated, so it only labels the challenge and never feeds the leaderboard.
export function parseRival(value: string | null): Rival | null {
  const parts = value?.match(new RegExp(`^(\\d{1,4})\\.([ynt]{${RUN_LENGTH}})$`));
  if (!parts) return null;
  const score = Number(parts[1]);
  const marks = [...parts[2]] as Mark[];
  const correct = marks.filter(mark => mark === 'y').length;
  return score >= correct * CALL_POINTS && score <= correct * MAX_POINTS ? { score, marks } : null;
}

export function sameRun(left: Challenge[], right: Challenge[] | null) {
  return !!right && left.length === right.length && left.every((call, index) => call.id === right[index].id);
}

export function grid(marks: Mark[]) {
  return marks.map(mark => squares[mark]).join('');
}

export function resultText(rounds: Result[], rival: Rival | null) {
  const score = rounds.reduce((total, round) => total + round.points, 0);
  const beaten = rival && score > rival.score ? ` · beat ${rival.score}` : '';
  return [
    `Armchair VAR ${score}/${MAX_POINTS * rounds.length}${beaten}`,
    grid(marksFor(rounds)),
    `${rounds.length} real VAR calls, ${LIMIT_MS / 1000}s each. Can you beat me?`,
  ].join('\n');
}
