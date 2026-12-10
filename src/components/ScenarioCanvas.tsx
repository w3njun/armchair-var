import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Hand, Minus, Pencil, Plus, RotateCcw, ZoomIn } from 'lucide-react';
import type { CrowdCall, NormalizedLine } from '../types/var';
import {
  CROWD_COLOR,
  drawBoldLine,
  drawGhostLine,
  drawOffsideLine,
  normalizeTap,
  seedFromLine,
  stripLine,
} from './lineArt';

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
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_PRESETS = [1, 2, 3] as const;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const clampZoom = (z: number) => Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)) * 100) / 100;

function clampPan(px: number, py: number, zoom: number, w: number, h: number) {
  if (zoom <= 1 || w <= 0 || h <= 0) return { x: 0, y: 0 };
  const minX = w * (1 - zoom);
  const minY = h * (1 - zoom);
  return {
    x: Math.min(0, Math.max(minX, px)),
    y: Math.min(0, Math.max(minY, py)),
  };
}

export default function ScenarioCanvas({
  src,
  alt,
  mode,
  call,
  draft,
  onDraft,
  reveal,
  revealKey,
}: ScenarioCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ratio, setRatio] = useState(16 / 9);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Optical zoom & pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [tool, setTool] = useState<'draw' | 'pan'>('draw');

  // Keep refs synced for wheel & multi-touch gesture math
  const viewRef = useRef({ zoom: 1, pan: { x: 0, y: 0 }, size: { w: 0, h: 0 } });
  viewRef.current = { zoom, pan, size };

  const dragRef = useRef<{ start: { x: number; y: number }; seed: number; pointerId: number } | null>(null);
  const panDragRef = useRef<{ startClientX: number; startClientY: number; startPanX: number; startPanY: number; pointerId: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; midX: number; midY: number; startZoom: number; startPan: { x: number; y: number } } | null>(null);

  const [live, setLive] = useState<NormalizedLine | null>(null);
  const animatedKeyRef = useRef<string>('');
  const rafRef = useRef<number>(0);

  // Reset image & zoom cleanly whenever scenario photo changes
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setTool('draw');
    dragRef.current = null;
    panDragRef.current = null;
    pinchRef.current = null;
    pointersRef.current.clear();
    setLive(null);
  }, [src]);

  // If zoomed back out to 1x, return to draw tool automatically
  useEffect(() => {
    if (zoom <= 1) {
      setPan({ x: 0, y: 0 });
      setTool('draw');
    }
  }, [zoom]);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const nextW = el.clientWidth;
      const nextH = el.clientHeight;
      setSize({ w: nextW, h: nextH });
      setPan((prev) => clampPan(prev.x, prev.y, viewRef.current.zoom, nextW, nextH));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const zoomAt = useCallback((nextZoomRaw: number, focusX?: number, focusY?: number) => {
    const { zoom: curZ, pan: curP, size: curS } = viewRef.current;
    const nextZ = clampZoom(nextZoomRaw);
    if (curS.w <= 0 || curS.h <= 0) {
      setZoom(nextZ);
      return;
    }
    if (nextZ <= 1) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const fx = focusX ?? curS.w / 2;
    const fy = focusY ?? curS.h / 2;
    const imgNormX = (fx - curP.x) / (curS.w * curZ);
    const imgNormY = (fy - curP.y) / (curS.h * curZ);
    const nextPan = clampPan(
      fx - imgNormX * curS.w * nextZ,
      fy - imgNormY * curS.h * nextZ,
      nextZ,
      curS.w,
      curS.h
    );
    setZoom(nextZ);
    setPan(nextPan);
  }, []);

  // Mouse wheel zoom centered on cursor
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!loaded) return;
      // Allow zoom on scroll wheel over the VAR monitor
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const fx = e.clientX - rect.left;
      const fy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomAt(viewRef.current.zoom * factor, fx, fy);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [loaded, zoomAt]);

  const projectLine = useCallback(
    (l: NormalizedLine): NormalizedLine => {
      if (zoom <= 1 || size.w <= 0 || size.h <= 0) return l;
      const ox = pan.x / size.w;
      const oy = pan.y / size.h;
      return {
        x1: l.x1 * zoom + ox,
        y1: l.y1 * zoom + oy,
        x2: l.x2 * zoom + ox,
        y2: l.y2 * zoom + oy,
      };
    },
    [zoom, pan, size]
  );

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
          drawOffsideLine(
            ctx,
            { ...projectLine(line), team: teamFor(call), seed: dragRef.current?.seed ?? seedFromLine(line) },
            w,
            h,
            {
              draft: Boolean(live),
              tag: call === 'offside' ? 'OFFSIDE' : 'ONSIDE',
            }
          );
        }
        return;
      }

      if (!reveal) return;
      ctx.fillStyle = `rgba(9,9,11,${0.2 * Math.min(1, p * 2)})`;
      ctx.fillRect(0, 0, w, h);

      // 1. ghost voters
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 2.2);
      for (const g of reveal.ghosts) {
        drawGhostLine(ctx, projectLine(g.line), w, h, CROWD_COLOR[teamFor(g.call)]);
      }
      ctx.restore();

      // 2. official VAR line
      if (reveal.showOfficial && reveal.official) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (p - 0.55) * 3));
        drawBoldLine(ctx, projectLine(reveal.official), w, h, OFFICIAL_GOLD, 'OFFICIAL VAR LINE', {
          dashed: true,
          labelAt: 0.9,
        });
        ctx.restore();
      }

      // 3. crowd consensus sweeps in
      if (reveal.consensus) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (p - 0.25) * 2.5));
        drawBoldLine(ctx, projectLine(reveal.consensus), w, h, CONSENSUS_PURPLE, 'CROWD CONSENSUS', {
          labelFg: '#ffffff',
          labelAt: 0.1,
        });
        ctx.restore();
      }

      // 4. user's solid extended line on top
      drawOffsideLine(
        ctx,
        { ...projectLine(reveal.user), team: teamFor(reveal.userCall), seed: seedFromLine(reveal.user) },
        w,
        h,
        {
          tag: 'YOUR LINE',
        }
      );
    },
    [size, mode, live, draft, call, reveal, projectLine]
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

  const toNorm = (clientX: number, clientY: number, rect: DOMRect) => {
    const { zoom: z, pan: p } = viewRef.current;
    return {
      x: clamp01((clientX - rect.left - p.x) / (rect.width * z)),
      y: clamp01((clientY - rect.top - p.y) / (rect.height * z)),
    };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!loaded) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch-to-zoom & pan on touch devices
    if (pointersRef.current.size === 2) {
      dragRef.current = null;
      panDragRef.current = null;
      setLive(null);
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchRef.current = {
        dist,
        midX: (pts[0].x + pts[1].x) / 2 - rect.left,
        midY: (pts[0].y + pts[1].y) / 2 - rect.top,
        startZoom: viewRef.current.zoom,
        startPan: { ...viewRef.current.pan },
      };
      return;
    }

    const wantsPan =
      zoom > 1 && (mode === 'reveal' || tool === 'pan' || e.button === 1 || e.shiftKey);

    if (wantsPan) {
      panDragRef.current = {
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: viewRef.current.pan.x,
        startPanY: viewRef.current.pan.y,
        pointerId: e.pointerId,
      };
      return;
    }

    if (mode !== 'draw') return;
    const pt = toNorm(e.clientX, e.clientY, rect);
    dragRef.current = { start: pt, seed: Math.floor(Math.random() * 1e9), pointerId: e.pointerId };
    setLive({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    const rect = e.currentTarget.getBoundingClientRect();

    // Pinch gesture active
    if (pinchRef.current && pointersRef.current.size >= 2) {
      const pts = [...pointersRef.current.values()];
      const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const curMidX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const curMidY = (pts[0].y + pts[1].y) / 2 - rect.top;
      const { dist, midX, midY, startZoom, startPan } = pinchRef.current;
      const nextZ = clampZoom(startZoom * (curDist / dist));
      const imgNormX = (midX - startPan.x) / (rect.width * startZoom);
      const imgNormY = (midY - startPan.y) / (rect.height * startZoom);
      const nextPan = clampPan(
        curMidX - imgNormX * rect.width * nextZ,
        curMidY - imgNormY * rect.height * nextZ,
        nextZ,
        rect.width,
        rect.height
      );
      setZoom(nextZ);
      setPan(nextPan);
      return;
    }

    // Panning active
    const pDrag = panDragRef.current;
    if (pDrag && pDrag.pointerId === e.pointerId) {
      const dx = e.clientX - pDrag.startClientX;
      const dy = e.clientY - pDrag.startClientY;
      setPan(clampPan(pDrag.startPanX + dx, pDrag.startPanY + dy, viewRef.current.zoom, rect.width, rect.height));
      return;
    }

    // Drawing active
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const pt = toNorm(e.clientX, e.clientY, rect);
    // Gentle snap to pure vertical when dragging within ~3° of vertical
    const dxPx = Math.abs(pt.x - d.start.x) * rect.width;
    const dyPx = Math.abs(pt.y - d.start.y) * rect.height;
    const snappedX = dyPx > 14 && dxPx / dyPx < 0.055 ? d.start.x : pt.x;
    setLive({ x1: d.start.x, y1: d.start.y, x2: snappedX, y2: pt.y });
  };

  const finish = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }

    if (panDragRef.current?.pointerId === e.pointerId) {
      panDragRef.current = null;
      return;
    }

    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pt = toNorm(e.clientX, e.clientY, rect);
    const dxPx = Math.abs(pt.x - d.start.x) * rect.width;
    const dyPx = Math.abs(pt.y - d.start.y) * rect.height;
    const snappedX = dyPx > 14 && dxPx / dyPx < 0.055 ? d.start.x : pt.x;
    const screenDist = Math.hypot(
      (pt.x - d.start.x) * rect.width * viewRef.current.zoom,
      (pt.y - d.start.y) * rect.height * viewRef.current.zoom
    );
    const aspect = size.w > 0 ? size.h / size.w : 0.75;
    const rawLine =
      screenDist < 14
        ? normalizeTap({ x1: d.start.x, y1: d.start.y, x2: d.start.x, y2: d.start.y }, aspect)
        : { x1: d.start.x, y1: d.start.y, x2: snappedX, y2: pt.y };
    const line = stripLine(rawLine);
    dragRef.current = null;
    setLive(null);
    onDraft(line);
  };

  const cancel = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (panDragRef.current?.pointerId === e.pointerId) panDragRef.current = null;
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setLive(null);
    }
  };

  const isPanCursor = zoom > 1 && (mode === 'reveal' || tool === 'pan');

  return (
    <div
      ref={wrapRef}
      className={`relative w-full overflow-hidden rounded-lg border bg-zinc-900 ${
        mode === 'reveal'
          ? 'border-[#04f5ff]/40 shadow-[0_0_30px_rgba(4,245,255,0.12)]'
          : call === 'offside'
            ? 'border-[#ff2882]/60 shadow-[0_0_30px_rgba(255,40,130,0.18)]'
            : 'border-[#2f8cff]/60 shadow-[0_0_30px_rgba(47,140,255,0.18)]'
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
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className={`absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-300 will-change-transform ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-sm text-zinc-500">
          Couldn&apos;t load this incident photo.
        </div>
      )}
      {!loaded && !failed && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="font-telemetry animate-pulse text-xs uppercase tracking-widest text-zinc-500">
            Loading feed…
          </span>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full ${
          isPanCursor ? 'cursor-grab active:cursor-grabbing' : mode === 'draw' ? 'cursor-crosshair' : 'cursor-default'
        }`}
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={cancel}
        aria-label={
          mode === 'draw'
            ? 'Drag or tap on the photo to draw your solid offside line. Scroll or use zoom controls to magnify.'
            : 'Reveal: your line vs the crowd consensus'
        }
        role="img"
      />

      {/* Top-left Broadcast Cam Badge */}
      <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 rounded bg-[#07090e]/80 px-2 py-1 font-telemetry text-[10px] font-bold uppercase tracking-wider text-zinc-200 ring-1 ring-white/15">
        <span className="h-1.5 w-1.5 animate-blink rounded-full bg-[#ff2882]" />
        <span>{mode === 'draw' ? 'Stockley Park Cam' : 'Wisdom of the crowd'}</span>
        {zoom > 1 && <span className="text-[#00ff85]">· {zoom.toFixed(1)}×</span>}
      </div>

      {/* Top-right Optical Zoom & Pan HUD */}
      {loaded && (
        <div
          className="absolute right-2 top-2 z-10 flex flex-wrap items-center justify-end gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {zoom > 1 && mode === 'draw' && (
            <div className="flex overflow-hidden rounded border border-white/15 bg-[#07090e]/90 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setTool('draw')}
                title="Draw line mode"
                className={`font-telemetry flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                  tool === 'draw' ? 'bg-[#00ff85] text-[#07090e]' : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Pencil className="h-3 w-3" />
                <span className="hidden sm:inline">Draw</span>
              </button>
              <button
                type="button"
                onClick={() => setTool('pan')}
                title="Pan zoomed frame (or hold Shift + drag)"
                className={`font-telemetry flex items-center gap-1 border-l border-white/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                  tool === 'pan' ? 'bg-[#04f5ff] text-[#07090e]' : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Hand className="h-3 w-3" />
                <span className="hidden sm:inline">Pan</span>
              </button>
            </div>
          )}

          <div className="flex items-center overflow-hidden rounded border border-white/15 bg-[#07090e]/90 backdrop-blur-sm">
            <span className="hidden items-center px-1.5 text-zinc-400 sm:flex" aria-hidden="true">
              <ZoomIn className="h-3 w-3" />
            </span>
            <button
              type="button"
              onClick={() => zoomAt(zoom - 0.5)}
              disabled={zoom <= MIN_ZOOM}
              title="Zoom out"
              aria-label="Zoom out"
              className="grid h-6 w-6 place-items-center text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:opacity-35"
            >
              <Minus className="h-3 w-3" />
            </button>
            {ZOOM_PRESETS.map((z) => {
              const active = Math.abs(zoom - z) < 0.15;
              return (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    // If zooming in and user already has a line, center around that line's midpoint
                    if (z > 1 && zoom <= 1 && draft && size.w > 0 && size.h > 0) {
                      const mx = ((draft.x1 + draft.x2) / 2) * size.w;
                      const my = ((draft.y1 + draft.y2) / 2) * size.h;
                      zoomAt(z, mx, my);
                    } else {
                      zoomAt(z);
                    }
                  }}
                  className={`font-telemetry border-l border-white/10 px-1.5 py-1 text-[10px] font-bold transition ${
                    active ? 'bg-[#37003c] text-[#00ff85]' : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {z}×
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => zoomAt(zoom + 0.5)}
              disabled={zoom >= MAX_ZOOM}
              title="Zoom in"
              aria-label="Zoom in"
              className="grid h-6 w-6 place-items-center border-l border-white/10 text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:opacity-35"
            >
              <Plus className="h-3 w-3" />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={() => zoomAt(1)}
                title="Reset zoom to 1×"
                aria-label="Reset zoom"
                className="grid h-6 w-6 place-items-center border-l border-white/10 text-[#04f5ff] transition hover:bg-white/10"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom cue */}
      {mode === 'draw' && loaded && !draft && !live && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <span
            className={`font-broadcast animate-fade-up rounded px-3 py-1 text-sm font-extrabold uppercase tracking-wide text-white shadow-lg ${
              tool === 'pan' && zoom > 1
                ? 'bg-[#07090e]/90 ring-1 ring-[#04f5ff]/60'
                : call === 'offside'
                  ? 'bg-[#ff2882]/95'
                  : 'bg-[#2f8cff]/95'
            }`}
          >
            {tool === 'pan' && zoom > 1
              ? 'Drag to pan · switch to Draw to place line'
              : `Drag (or tap) to place solid ${call === 'offside' ? 'red offside' : 'blue onside'} line`}
          </span>
        </div>
      )}
      {zoom > 1 && mode === 'reveal' && (
        <div className="pointer-events-none absolute bottom-2 right-2 rounded bg-[#07090e]/80 px-2 py-0.5 font-telemetry text-[9px] font-bold uppercase tracking-wider text-zinc-400">
          Drag to pan · Scroll to zoom
        </div>
      )}
    </div>
  );
}
