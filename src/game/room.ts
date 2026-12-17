import type { Result } from './challenges';
import { callsPath, isTally, voteVersion, type Tally, type Vote } from './contract';
import { isMetric, metricsPath, type Metric, type Source } from './metrics';
import { isBoard, leaderboardPath, submission, type Standing } from './scores';

export const roomEnabled = import.meta.env.VITE_ROOM_ENABLED === 'true';

const via = new URLSearchParams(window.location.search).get('via');
export const source: Source = via === 'x' || via === 'share' ? via : 'direct';

// Browsers that send Global Privacy Control or Do Not Track are not counted.
const counting = roomEnabled && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl &&
  navigator.doNotTrack !== '1';

/** Count one anonymous funnel step. No cookie, ID or answer is sent, and failures never affect play. */
export function track(name: Metric['name'], detail: string, extra: { incident?: string; value?: number } = {}) {
  const metric = { name, detail, via: source, incident: extra.incident ?? null, value: extra.value ?? 0 };
  if (!counting || !isMetric(metric)) return;
  try {
    void fetch(metricsPath, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(metric),
      keepalive: true, credentials: 'omit',
    }).catch(() => {});
  } catch {
    // Counting is best effort.
  }
}

export async function forgetVotes() {
  return remove(callsPath);
}

export async function removeScore() {
  return remove(leaderboardPath);
}

async function remove(path: string) {
  const response = await fetch(path, { method: 'DELETE', signal: AbortSignal.timeout(5000) });
  if (response.status !== 204) throw new Error('Removal unavailable');
}

async function post(path: string, body: object) {
  const signal = AbortSignal.timeout(6000);
  const send = () => fetch(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
  });
  const first = await send();
  return first.status === 428 ? send() : first;
}

export async function sharedScores(rounds?: Result[]): Promise<Standing[]> {
  if (!roomEnabled) throw new Error('Room disabled');
  const response = rounds ? await post(leaderboardPath, submission(rounds)) :
    await fetch(leaderboardPath, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error('Leaderboard unavailable');
  const board: unknown = await response.json();
  if (!isBoard(board) || (rounds && !board.some(entry => entry.mine))) throw new Error('Invalid standings');
  return board;
}

export async function crowdSnapshot(result: Result, club: string | null): Promise<Tally> {
  if (!roomEnabled) throw new Error('Crowd offline');
  const { challenge, choice } = result;
  let response: Response;
  if (club === null || !choice) {
    // Solo players and timeouts only read the aggregate. No choice, club or new cookie.
    response = await fetch(callsPath + '?drill=' + encodeURIComponent(challenge.id), { signal: AbortSignal.timeout(6000) });
  } else {
    const body: Vote = { version: voteVersion, drill: challenge.id, call: choice, line: result.line, club: club || null, source };
    response = await post(callsPath, body);
  }
  if (!response.ok) throw new Error('Crowd unavailable');
  const tally: unknown = await response.json();
  if (!isTally(tally, challenge)) throw new Error('Invalid crowd tally');
  return tally;
}
