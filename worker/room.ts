import { roster } from '../src/game/challenges.ts';
import { callsPath, isTally, isVote } from '../src/game/contract.ts';
import { isMetric, metricBytes, metricsPath } from '../src/game/metrics.ts';
import { isBoard, leaderboardPath, scoreSubmission } from '../src/game/scores.ts';
import { MatchdayStore, retentionSeconds } from './store.ts';

export { MatchdayStore };

interface Env {
  ROOM_ORIGINS: string;
  ROOM_SIGNING_KEY: string;
  STORE: DurableObjectNamespace<MatchdayStore>;
  REQUESTS: RateLimit;
  SESSIONS: RateLimit;
  METRIC_LIMIT: RateLimit;
  EVENTS?: AnalyticsEngineDataset;
}

const voteCookie = '__Host-avr';
const boardCookie = '__Host-avr-board';
const storeName = 'global';
const encoder = new TextEncoder();
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

function empty(status: number, extra: Record<string, string> = {}) {
  return new Response(null, { status, headers: { ...headers, ...extra } });
}

function setCookie(cookie: string, value: string) {
  return { 'Set-Cookie': `${cookie}=${value}; Max-Age=${value ? retentionSeconds : 0}; Path=/; HttpOnly; Secure; SameSite=Strict` };
}

async function session(request: Request, env: Env, address: string, cookie: string): Promise<string | Response | null> {
  if (!env.ROOM_SIGNING_KEY || env.ROOM_SIGNING_KEY.length < 32) return empty(503);
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.ROOM_SIGNING_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const now = Math.floor(Date.now() / 1000);
  const prefix = cookie === boardCookie ? 'leaderboard:' : '';
  const value = request.headers.get('Cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookie}=`));
  const parts = value?.slice(cookie.length + 1).match(/^([a-f0-9-]{36})\.(\d{10})\.([a-zA-Z0-9+/]{43}=)$/);
  if (parts) {
    const [, id, issued, signature] = parts;
    const bytes = Uint8Array.from(atob(signature), char => char.charCodeAt(0));
    if (Number(issued) <= now && now - Number(issued) < retentionSeconds &&
        await crypto.subtle.verify('HMAC', key, bytes, encoder.encode(`${prefix}${id}.${issued}`))) return id;
  }
  if (request.method === 'GET') return null;
  if (request.method === 'DELETE') return value ? empty(403) : empty(204);
  if (!(await env.SESSIONS.limit({ key: address })).success) return empty(429, { 'Retry-After': '60' });
  const payload = `${crypto.randomUUID()}.${now}`;
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(prefix + payload));
  return empty(428, setCookie(cookie, `${payload}.${btoa(String.fromCharCode(...new Uint8Array(signature)))}`));
}

async function readJson(request: Request, limit: number): Promise<unknown> {
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return empty(415);
  if (!request.body) return empty(400);
  const reader = request.body.getReader();
  const bytes = new Uint8Array(limit);
  let offset = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (offset + value.length > bytes.length) {
      await reader.cancel();
      return empty(413);
    }
    bytes.set(value, offset);
    offset += value.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset))) as unknown;
  } catch {
    return empty(400);
  }
}

async function readBody(request: Request, board: boolean) {
  const data = await readJson(request, board ? 1024 : 512);
  if (data instanceof Response) return data;
  if (board) return scoreSubmission(data) ?? empty(400);
  return isVote(data) ? data : empty(400);
}

// Anonymous funnel counts. Nothing here reads or sets a cookie, and no IP address, user agent or ID is written.
async function recordMetric(request: Request, env: Env, address: string) {
  if (!(await env.METRIC_LIMIT.limit({ key: address })).success) return empty(429, { 'Retry-After': '60' });
  const metric = await readJson(request, metricBytes);
  if (metric instanceof Response) return metric;
  if (!isMetric(metric)) return empty(400);
  const country = request.cf?.country;
  env.EVENTS?.writeDataPoint({
    indexes: [metric.name],
    blobs: [metric.name, metric.detail, metric.via, metric.incident ?? '', typeof country === 'string' && /^[A-Z0-9]{2}$/.test(country) ? country : ''],
    doubles: [metric.value],
  });
  return empty(204);
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const metric = url.pathname === metricsPath;
    const board = url.pathname === leaderboardPath;
    const readCrowd = url.pathname === callsPath && request.method === 'GET';
    const drill = readCrowd ? url.searchParams.get('drill') : null;
    if ((!metric && !board && url.pathname !== callsPath) || (readCrowd
      ? url.searchParams.size !== 1 || !roster.some(item => item.id === drill)
      : !!url.search)) return empty(404);
    const allowed = metric ? ['POST'] : ['GET', 'POST', 'DELETE'];
    if (!allowed.includes(request.method)) return empty(405, { Allow: allowed.join(', ') });
    const sameOrigin = request.method === 'GET' ? request.headers.get('Sec-Fetch-Site') === 'same-origin' : request.headers.get('Origin') === url.origin;
    if (url.protocol !== 'https:' || !env.ROOM_ORIGINS?.split(' ').includes(url.origin) || !sameOrigin) return empty(403);
    const address = request.headers.get('CF-Connecting-IP');
    if (!address) return empty(403);
    try {
      if (metric) return await recordMetric(request, env, address);
      const body = request.method === 'POST' ? await readBody(request, board) : null;
      if (body instanceof Response) return body;
      const cookie = board ? boardCookie : voteCookie;
      const browser = await session(request, env, address, cookie);
      if (browser instanceof Response) return browser;
      if (!browser && request.method !== 'GET') return empty(403);
      if (!(await env.REQUESTS.limit({ key: browser ?? `read:${address}` })).success) return empty(429, { 'Retry-After': '60' });
      const store = env.STORE.getByName(storeName);
      if (request.method === 'DELETE' && browser) {
        if (board) await store.forgetScores(browser);
        else await store.forgetVotes(browser);
        return empty(204, setCookie(cookie, ''));
      }
      if (board) {
        const result = body && 'score' in body ? body : null;
        const rows = await store.leaderboard(browser, result);
        return isBoard(rows) ? Response.json(rows, { headers }) : empty(502);
      }
      const vote = body && 'drill' in body ? body : null;
      const challenge = roster.find(item => item.id === (vote?.drill ?? drill));
      if (!challenge || (!readCrowd && (!browser || !vote))) return empty(400);
      const tally = await store.crowd(browser, challenge.id, vote);
      return isTally(tally, challenge) ? Response.json(tally, { headers }) : empty(502);
    } catch {
      return empty(503);
    }
  },

  async scheduled(_event: unknown, env: Env) {
    await env.STORE.getByName(storeName).expire();
  },
};
