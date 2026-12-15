import { choicesFor, isSubmission, roster, WIDTH, type Challenge } from './challenges.ts';
import type { Call } from './decisions.ts';

export const clubs = ['Neutral', 'Arsenal', 'Chelsea', 'Liverpool', 'Manchester City', 'Manchester United', 'Tottenham', 'Other'];
export const callsPath = '/api/calls';
export const voteVersion = 2;

export interface Vote {
  version: typeof voteVersion;
  drill: string;
  call: Call;
  line: number | null;
  club: string | null;
  source: 'x' | 'share' | 'direct';
}

export interface Tally {
  total: number;
  counts: number[];
  median: number | null;
  groups: { club: string; total: number; counts: number[] }[];
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isVote(value: unknown): value is Vote {
  if (!object(value) || Object.keys(value).length !== 6 || value.version !== voteVersion) return false;
  const { drill, call, line, club, source } = value;
  const challenge = roster.find(item => drill === item.id);
  return !!challenge && isSubmission(challenge, call, line, false) &&
    (club === null || (typeof club === 'string' && clubs.includes(club))) &&
    (source === 'x' || source === 'share' || source === 'direct');
}

function counts(value: Record<string, unknown>, size: number): value is Record<string, unknown> & Pick<Tally, 'total' | 'counts'> {
  const { total, counts } = value;
  return Number.isSafeInteger(total) && Array.isArray(counts) && counts.length === size &&
    counts.every(n => Number.isSafeInteger(n) && n >= 0) && counts.reduce((a, b) => a + b, 0) === total;
}

export function isTally(value: unknown, challenge: Challenge): value is Tally {
  const size = choicesFor(challenge).length;
  if (!object(value) || Object.keys(value).length !== 4 || !counts(value, size)) return false;
  const { total, median, groups } = value;
  if ((challenge.kind || total < 5) ? median !== null : !(typeof median === 'number' && median >= 0 && median <= WIDTH)) return false;
  if (!Array.isArray(groups) || groups.length > clubs.length) return false;
  const seen = new Set<string>();
  const remaining = [...value.counts];
  for (const group of groups) {
    if (!object(group) || Object.keys(group).length !== 3 || !counts(group, size) || group.total < 5 ||
        typeof group.club !== 'string' || !clubs.includes(group.club) || seen.has(group.club)) return false;
    seen.add(group.club);
    for (const [i, count] of group.counts.entries()) {
      remaining[i] -= count;
      if (remaining[i] < 0) return false;
    }
  }
  return true;
}
