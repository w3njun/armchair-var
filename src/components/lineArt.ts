import type { CrowdCall, NormalizedLine } from '../types/var';

/* Shared canvas drawing helpers for offside lines (upload studio + match-center cards). */

export type Team = 'red' | 'blue';

export interface DrawableLine extends NormalizedLine {
  team: Team;
  seed: number;
}

export const TEAM_COLOR: Record<Team, string> = { red: '#ff2882', blue: '#2f8cff' };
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

/* ------------------------------------------------------- crowd consensus */

const HALF_PI = Math.PI / 2;

/** Wrap an angle into (-π/2, π/2]. */
function wrapHalfPi(a: number): number {
  let r = ((a + HALF_PI) % Math.PI + Math.PI) % Math.PI - HALF_PI; // [-π/2, π/2)
  if (r <= -HALF_PI + 1e-12) r += Math.PI;
  return r;
}

/** Robust centre: trimmed mean (20% each side) for n ≥ 4, median for n = 3, plain mean for n ≤ 2. */
function robustCenter(values: number[]): number {
  const n = values.length;
  if (n === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  if (n <= 2) return sorted.reduce((a, b) => a + b, 0) / n;
  if (n === 3) return sorted[1];
  const cut = Math.floor(n * 0.2);
  const kept = sorted.slice(cut, n - cut);
  return kept.reduce((a, b) => a + b, 0) / kept.length;
}

/** Liang–Barsky: parameter range [t0, t1] of p + t·d inside [x0, x1] × [y0, y1] (or null). */
function clipParams(
  px: number,
  py: number,
  dx: number,
  dy: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): [number, number] | null {
  let t0 = -Infinity;
  let t1 = Infinity;
  const edges: Array<[number, number]> = [
    [-dx, px - x0],
    [dx, x1 - px],
    [-dy, py - y0],
    [dy, y1 - py],
  ];
  for (const [p, q] of edges) {
    if (!Number.isFinite(q)) continue; // unbounded side
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
  }
  if (!Number.isFinite(t0) || !Number.isFinite(t1) || t0 > t1) return null;
  return [t0, t1];
}

/**
 * Robust crowd consensus line in Hesse normal form. Orientation- and length-invariant: every vote is
 * reduced to (normal angle θ, perpendicular offset ρ from the frame centre), each combined with an
 * outlier-rejecting trimmed mean, then rebuilt as a clean segment spanning the frame.
 */
export function averageLine(lines: Array<NormalizedLine | null | undefined>): NormalizedLine | null {
  const votes: Array<{ theta: number; mx: number; my: number }> = [];
  for (const l of lines) {
    if (!isValidLine(l)) continue;
    const dx = l.x2 - l.x1;
    const dy = l.y2 - l.y1;
    const len = Math.hypot(dx, dy);
    if (len <= 1e-4) continue;
    let nx = -dy / len;
    let ny = dx / len;
    if (nx < 0 || (Math.abs(nx) < 1e-6 && ny < 0)) {
      nx = -nx;
      ny = -ny;
    }
    votes.push({ theta: wrapHalfPi(Math.atan2(ny, nx)), mx: (l.x1 + l.x2) / 2, my: (l.y1 + l.y2) / 2 });
  }
  const n = votes.length;
  if (n === 0) return null;

  // Consensus normal angle: axial circular mean, then a robust trimmed mean of wrapped residuals.
  let s2 = 0;
  let c2 = 0;
  for (const v of votes) {
    s2 += Math.sin(2 * v.theta);
    c2 += Math.cos(2 * v.theta);
  }
  const theta0 = 0.5 * Math.atan2(s2 / n, c2 / n);
  const thetaC = theta0 + robustCenter(votes.map((v) => wrapHalfPi(v.theta - theta0)));
  const cnx = Math.cos(thetaC);
  const cny = Math.sin(thetaC);
  const tanX = -Math.sin(thetaC);
  const tanY = Math.cos(thetaC);

  // Consensus perpendicular offset from the frame centre.
  const rhoC = robustCenter(votes.map((v) => cnx * (v.mx - 0.5) + cny * (v.my - 0.5)));
  const px = 0.5 + cnx * rhoC;
  const py = 0.5 + cny * rhoC;

  // Rebuild a clean segment on the infinite consensus line spanning the frame:
  // y ∈ [0.12, 0.88] when steep, x ∈ [0.12, 0.88] when shallow, always kept inside [0, 1]².
  const steep = Math.abs(tanY) >= Math.abs(tanX);
  const band = steep
    ? clipParams(px, py, tanX, tanY, -Infinity, 0.12, Infinity, 0.88)
    : clipParams(px, py, tanX, tanY, 0.12, -Infinity, 0.88, Infinity);
  let [t0, t1] = band ?? [-0.42, 0.42];
  const frame = clipParams(px, py, tanX, tanY, 0, 0, 1, 1);
  if (frame && Math.max(t0, frame[0]) < Math.min(t1, frame[1])) {
    t0 = Math.max(t0, frame[0]);
    t1 = Math.min(t1, frame[1]);
  }
  const out = { x1: px + tanX * t0, y1: py + tanY * t0, x2: px + tanX * t1, y2: py + tanY * t1 };
  // Canonical orientation: top → bottom when steep, left → right when shallow.
  const flip = steep ? out.y1 > out.y2 : out.x1 > out.x2;
  return flip ? { x1: out.x2, y1: out.y2, x2: out.x1, y2: out.y1 } : out;
}

/** Distance from point (px, py) to the infinite line through `l`. */
function pointLineDistance(px: number, py: number, l: NormalizedLine): number {
  const dx = l.x2 - l.x1;
  const dy = l.y2 - l.y1;
  const len = Math.hypot(dx, dy);
  if (len <= 1e-9) return Math.hypot(px - l.x1, py - l.y1);
  return Math.abs((px - l.x1) * dy - (py - l.y1) * dx) / len;
}

/**
 * Symmetric geometric gap between two lines: mean of (a's midpoint → b's infinite line) and
 * (b's midpoint → a's infinite line). Drawing anywhere along the same line scores ≈ 0.
 */
export function linePerpDistance(a: NormalizedLine, b: NormalizedLine): number {
  const da = pointLineDistance((a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2, b);
  const db = pointLineDistance((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2, a);
  return (da + db) / 2;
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
  return Math.round(linePerpDistance(a, b) * 10500);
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
  return { ax, ay, bx, by, dx, dy, len, ux, uy, nx: -uy, ny: ux, ext: Math.hypot(w, h) * 8 };
}

/** Edge-to-edge span of the infinite line through (ax, ay) along (ux, uy), clipped to the canvas (+ margin). */
function edgeSpan(ax: number, ay: number, ux: number, uy: number, w: number, h: number, margin: number) {
  if (Math.abs(ux) < 1e-9 && Math.abs(uy) < 1e-9) return null;
  const t = clipParams(ax, ay, ux, uy, -margin, -margin, w + margin, h + margin);
  if (!t) return null;
  return { x0: ax + ux * t[0], y0: ay + uy * t[0], x1: ax + ux * t[1], y1: ay + uy * t[1] };
}

function strokeSpan(ctx: CanvasRenderingContext2D, span: { x0: number; y0: number; x1: number; y1: number }) {
  ctx.beginPath();
  ctx.moveTo(span.x0, span.y0);
  ctx.lineTo(span.x1, span.y1);
  ctx.stroke();
}

/** Solid, razor-straight broadcast laser shooting edge-to-edge, with calibration ticks, anchor reticles and a tag pill. */
export function drawOffsideLine(
  ctx: CanvasRenderingContext2D,
  line: DrawableLine,
  w: number,
  h: number,
  opts: { draft?: boolean; tag?: string } = {}
) {
  const scale = Math.max(0.5, w / 900);
  const color = TEAM_COLOR[line.team];
  const { ax, ay, bx, by, dx, dy, len, ux, uy, nx, ny } = geometry(line, w, h);
  const degenerate = Math.hypot(bx - ax, by - ay) < 0.5;
  const span = degenerate ? null : edgeSpan(ax, ay, ux, uy, w, h, 24 * scale);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);

  if (span) {
    // 1. Soft outer broadcast glow
    ctx.shadowColor = color;
    ctx.shadowBlur = 18 * scale;
    ctx.strokeStyle = hexToRgba(color, opts.draft ? 0.22 : 0.34);
    ctx.lineWidth = 10 * scale;
    strokeSpan(ctx, span);

    // 2. Bold solid core laser
    ctx.shadowBlur = 8 * scale;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.6 * scale;
    strokeSpan(ctx, span);

    // 3. Crisp white inner filament
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.1 * scale;
    strokeSpan(ctx, span);

    // 4a. Subtle perpendicular calibration ticks along the drawn segment
    const tickCount = Math.max(2, Math.floor(len / (38 * scale)));
    for (let i = 1; i < tickCount; i++) {
      const t = i / tickCount;
      const px = ax + dx * t;
      const py = ay + dy * t;
      const major = i % 3 === 0;
      const tl = (major ? 7 : 4) * scale;
      ctx.strokeStyle = major ? 'rgba(255,255,255,0.75)' : hexToRgba(color, 0.7);
      ctx.lineWidth = (major ? 1.4 : 1) * scale;
      ctx.beginPath();
      ctx.moveTo(px - nx * tl, py - ny * tl);
      ctx.lineTo(px + nx * tl, py + ny * tl);
      ctx.stroke();
    }
  }

  // 4b. Minimal target reticles at the two anchor points
  const anchors: Array<[number, number]> = degenerate ? [[ax, ay]] : [[ax, ay], [bx, by]];
  for (const [cx, cy] of anchors) {
    const r = 6.5 * scale;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 4 * scale;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.8, cy);
    ctx.lineTo(cx - r * 1.15, cy);
    ctx.moveTo(cx + r * 1.15, cy);
    ctx.lineTo(cx + r * 1.8, cy);
    ctx.moveTo(cx, cy - r * 1.8);
    ctx.lineTo(cx, cy - r * 1.15);
    ctx.moveTo(cx, cy + r * 1.15);
    ctx.lineTo(cx, cy + r * 1.8);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 5. Broadcast tag pill near the upper visible part of the laser
  const off = 20 * scale;
  if (span) {
    const visible = edgeSpan(ax, ay, ux, uy, w, h, 0) ?? span;
    const topFirst = visible.y0 <= visible.y1;
    const [tx, ty, ox, oy] = topFirst
      ? [visible.x0, visible.y0, visible.x1, visible.y1]
      : [visible.x1, visible.y1, visible.x0, visible.y0];
    const k = 0.12;
    const px = tx + (ox - tx) * k;
    const py = ty + (oy - ty) * k + 14 * scale;
    pill(ctx, opts.tag ?? TEAM_TAG[line.team], px + nx * off, py + ny * off, w, h, scale, color);
  } else {
    pill(ctx, opts.tag ?? TEAM_TAG[line.team], ax + off, ay - off, w, h, scale, color);
  }
}

/** Translucent thin solid ghost laser from another crowd member, extended edge-to-edge. */
export function drawGhostLine(ctx: CanvasRenderingContext2D, line: NormalizedLine, w: number, h: number, color: string) {
  const scale = Math.max(0.5, w / 900);
  const { ax, ay, bx, by, ux, uy } = geometry(line, w, h);
  if (Math.hypot(bx - ax, by - ay) < 0.5) return;
  const span = edgeSpan(ax, ay, ux, uy, w, h, 8 * scale);
  if (!span) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash([]);
  ctx.strokeStyle = hexToRgba(color, 0.2);
  ctx.lineWidth = 1.4 * scale;
  strokeSpan(ctx, span);
  ctx.strokeStyle = hexToRgba(color, 0.34);
  ctx.lineWidth = 2 * scale;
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
