import { MAX_POINTS, roster, RUN_LENGTH } from './challenges.ts';

export const metricsPath = '/api/events';
export const metricBytes = 256;

// Each event is one funnel step. Details are fixed lists, so the endpoint never stores free text or identifiers.
// `challenge` marks a timed run whose five calls match the shared link that opened the page.
export const metricDetails = {
  landing: ['home', 'incident', 'challenge'],
  guide: ['shown'],
  start: ['timed', 'challenge', 'practice'],
  call: ['answered', 'timeout'],
  finish: ['timed', 'challenge', 'practice'],
  replay: ['shuffle', 'missed'],
  share: ['x', 'native', 'copy', 'result', 'png'],
  board: ['open', 'post'],
} as const;

export type MetricName = keyof typeof metricDetails;
export type Source = 'direct' | 'x' | 'share';

/** Where a share button sits. */
export const shareSurface = { fullTime: 1, dialog: 2 } as const;

export interface Metric {
  name: MetricName;
  detail: string;
  via: Source;
  incident: string | null;
  /**
   * landing: 1 if the link carried a challenger score · call: position 1–5 ·
   * finish (timed or challenge): points · share: surface · otherwise 0.
   */
  value: number;
}

function valueFits({ name, detail, value }: Metric) {
  if (!Number.isInteger(value)) return false;
  if (name === 'landing') return value === 0 || value === 1;
  if (name === 'call') return value >= 1 && value <= RUN_LENGTH;
  if (name === 'finish') return detail === 'practice' ? value === 0 : value >= 0 && value <= RUN_LENGTH * MAX_POINTS;
  if (name === 'share') return Object.values(shareSurface).some(surface => surface === value);
  return value === 0;
}

export function isMetric(value: unknown): value is Metric {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 5) return false;
  const metric = value as Metric;
  const { name, detail, via, incident } = metric;
  if (typeof name !== 'string' || !Object.hasOwn(metricDetails, name)) return false;
  if (!(metricDetails[name] as readonly string[]).includes(detail)) return false;
  if (via !== 'direct' && via !== 'x' && via !== 'share') return false;
  // Only landings from a pinned link and timed calls name a public incident ID.
  const named = name === 'call' || (name === 'landing' && detail !== 'home');
  if (named ? !roster.some(item => item.id === incident) : incident !== null) return false;
  return valueFits(metric);
}
