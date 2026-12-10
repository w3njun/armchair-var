import type { CrowdCall, NormalizedLine } from '../types/var';

/* Shared canvas drawing helpers for offside lines (upload studio + match-center cards). */

export type Team = 'red' | 'blue';

export interface DrawableLine extends NormalizedLine {
  team: Team;
  seed: number;
}

export const TEAM_COLOR: Record<Team, string> = { red: '#ef4444', blue: '#3b82f6' };
export const TEAM_TAG: Record<Team, string> = { red: 'ATT', blue: 'DEF' };
/** Crowd ghost colours: purple for attacker lines, cyan for defender lines. */
export const CROWD_COLOR: Record<Team, string> = { red: '#c084fc', blue: '#22d3ee' };
export const OFFICIAL_COLOR = '#fbbf24';

const MONO = `'JetBrains Mono', ui-monospace, Menlo, monospace`;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgba(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function seedFromLine(l: NormalizedLine): number {
  return Math.floor((l.x1 * 7919 + l.y1 * 104729 + l.x2 * 1299709 + l.y2 * 15485863) * 1000) >>> 0;
}

export function toDrawable(line: NormalizedLine, team: Team): DrawableLine {
  return { x1: line.x1, y1: line.y1, x2: line.x2, y2: line.y2, team, seed: seedFromLine(line) };
}

export function stripLine(l: NormalizedLine): NormalizedLine {
  const r = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 10000) / 10000;
  return { x1: r(l.x1), y1: r(l.y1), x2: r(l.x2), y2: r(l.y2) };
}

export function isValidLine(l: unknown): l is NormalizedLine {
  if (!l || typeof l !== 'object') return false;
  const o = l as Record<string, unknown>;
  return ['x1', 'y1', 'x2', 'y2'].every((k) => typeof o[k] === 'number' && Number.isFinite(o[k] as number));
}

/** Turns a tap (tiny drag) into a classic near-vertical offside line through that point. */
export function normalizeTap(line: NormalizedLine, aspect: number): NormalizedLine {
  const dist = Math.hypot(line.x2 - line.x1, (line.y2 - line.y1) * aspect);
  if (dist >= 0.025) return line;
  const skew = (Math.random() - 0.5) * 0.05;
  return {
    x1: Math.min(0.98, Math.max(0.02, line.x1 - skew)),
    y1: 0.06,
    x2: Math.min(0.98, Math.max(0.02, line.x1 + skew)),
    y2: 0.94,
  };
}

/** Orient a line consistently (top → bottom, or left → right if near-horizontal) before averaging. */
function orient(l: NormalizedLine): NormalizedLine {
  const mostlyVertical = Math.abs(l.y2 - l.y1) >= Math.abs(l.x2 - l.x1);
  const flip = mostlyVertical ? l.y1 > l.y2 : l.x1 > l.x2;
  return flip ? { x1: l.x2, y1: l.y2, x2: l.x1, y2: l.y1 } : l;
}

export function averageLine(lines: Array<NormalizedLine | null | undefined>): NormalizedLine | null {
  const valid = lines.filter(isValidLine).map(orient);
  if (valid.length === 0) return null;
  const sum = valid.reduce(
    (acc, l) => ({ x1: acc.x1 + l.x1, y1: acc.y1 + l.y1, x2: acc.x2 + l.x2, y2: acc.y2 + l.y2 }),
    { x1: 0, y1: 0, x2: 0, y2: 0 }
  );
  const n = valid.length;
  return { x1: sum.x1 / n, y1: sum.y1 / n, x2: sum.x2 / n, y2: sum.y2 / n };
}

const midX = (l: NormalizedLine) => (l.x1 + l.x2) / 2;

/**
 * Auto-suggest a call from a red (attacker) + blue (defender) line. We assume the goal is on the
 * side of the frame where the action is — the attacker being nearer that side than the defender = offside.
 */
export function suggestCall(red: NormalizedLine | null, blue: NormalizedLine | null): CrowdCall | null {
  if (!red || !blue) return null;
  const r = midX(red);
  const b = midX(blue);
  const dir = (r + b) / 2 >= 0.5 ? 1 : -1;
  return (r - b) * dir > 0 ? 'offside' : 'onside';
}

/** Pseudo-scientific "millimetre" gap between two lines (frame ≈ 10.5 m wide, obviously). */
export function lineGapMm(a: NormalizedLine, b: NormalizedLine): number {
  return Math.round(Math.abs(midX(a) - midX(b)) * 10500);
}

/* ----------------------------------------------------------------- drawing */

function pill(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  w: number,
  h: number,
  scale: number,
  bg: string,
  fg = '#ffffff'
) {
  const fontSize = 11 * scale;
  ctx.save();
  ctx.font = `800 ${fontSize}px ${MONO}`;
  const tw = ctx.measureText(text).width;
  const pw = tw + 12 * scale;
  const ph = fontSize + 8 * scale;
  let px = cx - pw / 2;
  let py = cy - ph / 2;
  px = Math.min(Math.max(4, px), w - pw - 4);
  py = Math.min(Math.max(4, py), h - ph - 4);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6 * scale;
  ctx.fillStyle = bg;
  roundRectPath(ctx, px, py, pw, ph, 4 * scale);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1 * scale;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, px + pw / 2, py + ph / 2 + 0.5);
  ctx.restore();
}

function geometry(line: NormalizedLine, w: number, h: number) {
  const ax = line.x1 * w;
  const ay = line.y1 * h;
  const bx = line.x2 * w;
  const by = line.y2 * h;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return { ax, ay, bx, by, dx, dy, len, ux, uy, nx: -uy, ny: ux, ext: Math.hypot(w, h) * 2 };
}

/** Full-fat hand-drawn broadcast line with glow, ticks, crosshairs and ATT/DEF pill. */
export function drawOffsideLine(
  ctx: CanvasRenderingContext2D,
  line: DrawableLine,
  w: number,
  h: number,
  opts: { draft?: boolean; tag?: string } = {}
) {
  const scale = Math.max(0.5, w / 900);
  const color = TEAM_COLOR[line.team];
  const { ax, ay, bx, by, dx, dy, len, ux, uy, nx, ny, ext } = geometry(line, w, h);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Dotted infinite extension across the frame
  ctx.setLineDash([2 * scale, 7 * scale]);
  ctx.strokeStyle = hexToRgba(color, 0.55);
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(ax - ux * ext, ay - uy * ext);
  ctx.lineTo(bx + ux * ext, by + uy * ext);
  ctx.stroke();

  // 2. Messy hand-drawn path (deterministic jitter)
  const rand = mulberry32(line.seed);
  const segs = Math.max(4, Math.round(len / (26 * scale)));
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const j = i === 0 || i === segs ? 0 : (rand() - 0.5) * 6 * scale;
    pts.push([ax + dx * t + nx * j, ay + dy * t + ny * j]);
  }
  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  };

  ctx.setLineDash([]);
  ctx.shadowColor = color;
  ctx.shadowBlur = 22 * scale;
  ctx.strokeStyle = hexToRgba(color, opts.draft ? 0.25 : 0.38);
  ctx.lineWidth = 13 * scale;
  tracePath();
  ctx.stroke();

  ctx.shadowBlur = 12 * scale;
  ctx.setLineDash([20 * scale, 9 * scale]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5.5 * scale;
  tracePath();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.4 * scale;
  tracePath();
  ctx.stroke();

  // 3. Perpendicular calibration ticks
  ctx.setLineDash([]);
  const tickCount = Math.max(2, Math.floor(len / (38 * scale)));
  for (let i = 1; i < tickCount; i++) {
    const t = i / tickCount;
    const px = ax + dx * t;
    const py = ay + dy * t;
    const major = i % 3 === 0;
    const tl = (major ? 11 : 6) * scale;
    ctx.strokeStyle = major ? 'rgba(255,255,255,0.9)' : hexToRgba(color, 0.9);
    ctx.lineWidth = (major ? 2 : 1.4) * scale;
    ctx.beginPath();
    ctx.moveTo(px - nx * tl, py - ny * tl);
    ctx.lineTo(px + nx * tl, py + ny * tl);
    ctx.stroke();
  }

  // 4. Target crosshairs at endpoints
  for (const [cx, cy] of [
    [ax, ay],
    [bx, by],
  ]) {
    const r = 10 * scale;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 * scale;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.3 * scale;
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.7, cy);
    ctx.lineTo(cx - r * 0.45, cy);
    ctx.moveTo(cx + r * 0.45, cy);
    ctx.lineTo(cx + r * 1.7, cy);
    ctx.moveTo(cx, cy - r * 1.7);
    ctx.lineTo(cx, cy - r * 0.45);
    ctx.moveTo(cx, cy + r * 0.45);
    ctx.lineTo(cx, cy + r * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 2 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 5. ATT / DEF telemetry pill
  const off = 22 * scale;
  pill(ctx, opts.tag ?? TEAM_TAG[line.team], bx + nx * off, by + ny * off, w, h, scale, color);
}

/** Translucent thin ghost line from another crowd member. */
export function drawGhostLine(ctx: CanvasRenderingContext2D, line: NormalizedLine, w: number, h: number, color: string) {
  const scale = Math.max(0.5, w / 900);
  const { ax, ay, bx, by, ux, uy, ext } = geometry(line, w, h);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = hexToRgba(color, 0.12);
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(ax - ux * ext, ay - uy * ext);
  ctx.lineTo(bx + ux * ext, by + uy * ext);
  ctx.stroke();
  ctx.strokeStyle = hexToRgba(color, 0.32);
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.restore();
}

/** Bold, solid extended line + label (crowd average or official). */
export function drawBoldLine(
  ctx: CanvasRenderingContext2D,
  line: NormalizedLine,
  w: number,
  h: number,
  color: string,
  label: string,
  opts: { dashed?: boolean; labelFg?: string; labelAt?: number } = {}
) {
  const scale = Math.max(0.5, w / 900);
  const { ax, ay, bx, by, dx, dy, ux, uy, nx, ny, ext } = geometry(line, w, h);
  const x0 = ax - ux * ext;
  const y0 = ay - uy * ext;
  const x1 = bx + ux * ext;
  const y1 = by + uy * ext;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18 * scale;
  ctx.strokeStyle = hexToRgba(color, 0.35);
  ctx.lineWidth = 10 * scale;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  ctx.shadowBlur = 8 * scale;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4 * scale;
  if (opts.dashed) ctx.setLineDash([16 * scale, 8 * scale]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1 * scale;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();

  const t = opts.labelAt ?? 0.15;
  const off = 18 * scale;
  pill(ctx, label, ax + dx * t + nx * off, ay + dy * t + ny * off, w, h, scale, color, opts.labelFg ?? '#09090b');
}
