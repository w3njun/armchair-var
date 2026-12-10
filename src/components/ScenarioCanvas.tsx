import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { CrowdCall, NormalizedLine } from '../types/var';
import { CROWD_COLOR, drawBoldLine, drawGhostLine, drawOffsideLine, normalizeTap, seedFromLine, stripLine } from './lineArt';

export const OFFICIAL_GOLD = '#facc15';
export const CONSENSUS_PURPLE = '#a855f7';

export interface RevealOverlay {
  user: NormalizedLine;
  userCall: CrowdCall;
  consensus: NormalizedLine | null;
  ghosts: Array<{ line: NormalizedLine; call: CrowdCall }>;
  official: NormalizedLine | null;
  showOfficial: boolean;
}

interface ScenarioCanvasProps {
  src: string;
  alt: string;
  mode: 'draw' | 'reveal';
  call: CrowdCall;
  draft: NormalizedLine | null;
  onDraft: (line: NormalizedLine | null) => void;
  reveal: RevealOverlay | null;
  /** Changes whenever a fresh reveal should animate in. */
  revealKey: string;
}

const teamFor = (call: CrowdCall) => (call === 'offside' ? 'red' : 'blue');
const REVEAL_MS = 1200;

export default function ScenarioCanvas({ src, alt, mode, call, draft, onDraft, reveal, revealKey }: ScenarioCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ratio, setRatio] = useState(4 / 3);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const dragRef = useRef<{ start: { x: number; y: number }; seed: number; pointerId: number } | null>(null);
  const [live, setLive] = useState<NormalizedLine | null>(null);
  const animatedKeyRef = useRef<string>('');
  const rafRef = useRef<number>(0);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const paint = useCallback(
    (p: number) => {
      const canvas = canvasRef.current;
      if (!canvas || size.w === 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.round(size.w * dpr);
      const H = Math.round(size.h * dpr);
      if (canvas.width !== W) canvas.width = W;
      if (canvas.height !== H) canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      const { w, h } = size;

      if (mode === 'draw') {
        const line = live ?? draft;
        if (line) {
          drawOffsideLine(ctx, { ...line, team: teamFor(call), seed: dragRef.current?.seed ?? seedFromLine(line) }, w, h, {
            draft: Boolean(live),
            tag: call === 'offside' ? 'OFFSIDE' : 'ONSIDE',
          });
        }
        return;
      }

      if (!reveal) return;
      // Dim the photo slightly so the lines pop
      ctx.fillStyle = `rgba(9,9,11,${0.22 * Math.min(1, p * 2)})`;
      ctx.fillRect(0, 0, w, h);

      // 1. ghost voters
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 2.2);
      for (const g of reveal.ghosts) drawGhostLine(ctx, g.line, w, h, CROWD_COLOR[teamFor(g.call)]);
      ctx.restore();

      // 2. official
      if (reveal.showOfficial && reveal.official) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (p - 0.55) * 3));
        drawBoldLine(ctx, reveal.official, w, h, OFFICIAL_GOLD, 'OFFICIAL VAR LINE', { dashed: true, labelAt: 0.9 });
        ctx.restore();
      }

      // 3. crowd consensus sweeps in
      if (reveal.consensus) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (p - 0.25) * 2.5));
        drawBoldLine(ctx, reveal.consensus, w, h, CONSENSUS_PURPLE, 'CROWD CONSENSUS', { labelFg: '#ffffff', labelAt: 0.1 });
        ctx.restore();
      }

      // 4. your line on top
      drawOffsideLine(ctx, { ...reveal.user, team: teamFor(reveal.userCall), seed: seedFromLine(reveal.user) }, w, h, {
        tag: 'YOUR LINE',
      });
    },
    [size, mode, live, draft, call, reveal]
  );

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    if (mode === 'reveal' && reveal && animatedKeyRef.current !== revealKey) {
      animatedKeyRef.current = revealKey;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / REVEAL_MS);
        paint(p);
        if (p < 1) rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } else {
      paint(1);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [paint, mode, reveal, revealKey]);

  const toNorm = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw' || !loaded) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNorm(e);
    dragRef.current = { start: pt, seed: Math.floor(Math.random() * 1e9), pointerId: e.pointerId };
    setLive({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const pt = toNorm(e);
    setLive({ x1: d.start.x, y1: d.start.y, x2: pt.x, y2: pt.y });
  };

  const finish = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const pt = toNorm(e);
    const aspect = size.w > 0 ? size.h / size.w : 0.75;
    const line = stripLine(normalizeTap({ x1: d.start.x, y1: d.start.y, x2: pt.x, y2: pt.y }, aspect));
    dragRef.current = null;
    setLive(null);
    onDraft(line);
  };

  const cancel = () => {
    dragRef.current = null;
    setLive(null);
  };

  return (
    <div
      ref={wrapRef}
      className={`relative w-full overflow-hidden rounded-lg border bg-zinc-900 ${
        mode === 'reveal' ? 'border-[#04f5ff]/40 shadow-[0_0_30px_rgba(4,245,255,0.12)]' : call === 'offside' ? 'border-[#ff2882]/60 shadow-[0_0_30px_rgba(255,40,130,0.18)]' : 'border-[#2f8cff]/60 shadow-[0_0_30px_rgba(47,140,255,0.18)]'
      }`}
      style={{ aspectRatio: String(ratio) }}
    >
      {!failed ? (
        <img
          key={src}
          src={src}
          alt={alt}
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
            setLoaded(true);
          }}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-sm text-zinc-500">Couldn't load this incident photo.</div>
      )}
      {!loaded && !failed && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="font-telemetry animate-pulse text-xs uppercase tracking-widest text-zinc-500">Loading feed…</span>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full ${mode === 'draw' ? 'cursor-crosshair' : 'cursor-default'}`}
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={cancel}
        aria-label={mode === 'draw' ? 'Drag or tap on the photo to draw your offside line' : 'Reveal: your line vs the crowd'}
        role="img"
      />

      {/* Broadcast chrome */}
      <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 rounded bg-zinc-950/75 px-2 py-1 font-telemetry text-[10px] font-bold uppercase tracking-wider text-zinc-200 ring-1 ring-purple-500/50">
        <span className="h-1.5 w-1.5 animate-blink rounded-full bg-red-500" />
        {mode === 'draw' ? 'Stockley Park Cam · draw' : 'Wisdom of the crowd'}
      </div>
      {mode === 'draw' && loaded && !draft && !live && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <span
            className={`font-broadcast animate-fade-up rounded-full px-3 py-1 text-sm font-extrabold uppercase italic tracking-wide text-white shadow-lg ${
              call === 'offside' ? 'bg-red-600/90' : 'bg-blue-600/90'
            }`}
          >
            ✍️ Drag (or tap) to place your {call === 'offside' ? 'red' : 'blue'} line
          </span>
        </div>
      )}
    </div>
  );
}
