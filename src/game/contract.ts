import { matchday, WIDTH } from './challenges.ts';

export const clubs = ['Neutral', 'Arsenal', 'Chelsea', 'Liverpool', 'Manchester City', 'Manchester United', 'Tottenham', 'Other'];
export const callsPath = '/api/calls';

export interface Vote {
  drill: string;
  call: 'onside' | 'offside';
  line: number;
  club: string | null;
  source: 'x' | 'share' | 'direct';
}

export interface Tally {
  total: number;
  onside: number;
  median: number | null;
  groups: { club: string; total: number; onside: number }[];
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isVote(value: unknown): value is Vote {
  if (!object(value) || Object.keys(value).length !== 5) return false;
  const { drill, call, line, club, source } = value;
  return matchday.some(item => drill === item.id) && (call === 'onside' || call === 'offside') &&
    typeof line === 'number' && Number.isInteger(line) && line >= 0 && line <= WIDTH &&
    (club === null || (typeof club === 'string' && clubs.includes(club))) &&
    (source === 'x' || source === 'share' || source === 'direct');
}

function counts(value: Record<string, unknown>): value is Record<string, unknown> & Pick<Tally, 'total' | 'onside'> {
  const { total, onside } = value;
  return typeof total === 'number' && Number.isSafeInteger(total) && typeof onside === 'number' &&
    Number.isSafeInteger(onside) && onside >= 0 && onside <= total;
}

export function isTally(value: unknown): value is Tally {
  if (!object(value) || Object.keys(value).length !== 4 || !counts(value)) return false;
  const { total, median, groups } = value;
  if (total < 5 ? median !== null : !(typeof median === 'number' && median >= 0 && median <= WIDTH)) return false;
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
