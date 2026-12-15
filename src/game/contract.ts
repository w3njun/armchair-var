import { isSubmission, roster, WIDTH } from './challenges.ts';
import type { Call } from './decisions.ts';

export const clubs = ['Neutral', 'Arsenal', 'Chelsea', 'Liverpool', 'Manchester City', 'Manchester United', 'Tottenham', 'Other'];
export const callsPath = '/api/calls';

export interface Vote {
  drill: string;
  call: Call;
  line: number | null;
  club: string | null;
  source: 'x' | 'share' | 'direct';
}

export interface Tally {
  total: number;
  first: number;
  median: number | null;
  groups: { club: string; total: number; first: number }[];
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isVote(value: unknown): value is Vote {
  if (!object(value) || Object.keys(value).length !== 5) return false;
  const { drill, call, line, club, source } = value;
  const challenge = roster.find(item => drill === item.id);
  return !!challenge && isSubmission(challenge, call, line, false) &&
    (club === null || (typeof club === 'string' && clubs.includes(club))) &&
    (source === 'x' || source === 'share' || source === 'direct');
}

function counts(value: Record<string, unknown>): value is Record<string, unknown> & Pick<Tally, 'total' | 'first'> {
  const { total, first } = value;
  return typeof total === 'number' && Number.isSafeInteger(total) && typeof first === 'number' &&
    Number.isSafeInteger(first) && first >= 0 && first <= total;
}

export function isTally(value: unknown, hasLine: boolean): value is Tally {
  if (!object(value) || Object.keys(value).length !== 4 || !counts(value)) return false;
  const { total, median, groups } = value;
  if ((!hasLine || total < 5) ? median !== null : !(typeof median === 'number' && median >= 0 && median <= WIDTH)) return false;
  if (!Array.isArray(groups) || groups.length > clubs.length) return false;
  const seen = new Set<string>();
  let grouped = 0;
  for (const group of groups) {
    if (!object(group) || Object.keys(group).length !== 3 || !counts(group) || group.total < 5 ||
        typeof group.club !== 'string' || !clubs.includes(group.club) || seen.has(group.club)) return false;
    seen.add(group.club);
    grouped += group.total;
  }
  return grouped <= total;
}
