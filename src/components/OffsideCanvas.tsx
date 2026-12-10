import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Camera, ImagePlus, RefreshCw, Trash2, Undo2 } from 'lucide-react';

import type { CrowdCall, NormalizedLine } from '../types/var';
import { drawOffsideLine, normalizeTap, roundRectPath, stripLine, suggestCall, type DrawableLine, type Team } from './lineArt';

interface OffsideLine extends DrawableLine {
  id: string;
}

export interface OffsideCanvasState {
  hasImage: boolean;
  redCount: number;
  blueCount: number;
  suggestedCall: CrowdCall | null;
}

export interface LatestLines {
  red: NormalizedLine | null;
  blue: NormalizedLine | null;
}

export interface OffsideCanvasHandle {
  exportCompositedBlob(): Promise<Blob>;
  exportCleanBlob(): Promise<Blob>;
  getLatestLines(): LatestLines;
  hasImage(): boolean;
}

interface OffsideCanvasProps {
  disabled?: boolean;
  onStateChange?: (state: OffsideCanvasState) => void;
}

export const SAMPLE_INCIDENTS = [
  { id: 'clasico', tag: 'LALIGA', label: 'El Clasico Offside Trap', src: '/samples/el-clasico-offside.jpg' },
  { id: 'diaz', tag: "34'", label: 'Díaz "Check Complete"', src: '/samples/scenario-1.jpg' },
  { id: 'bamford', tag: "17'", label: "Bamford's Pointing Sleeve", src: '/samples/scenario-2.jpg' },
] as const;

const MAX_EXPORT_WIDTH = 1280;

/* ---------------------------------------------------------------- helpers */

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load that image. Try a JPG or PNG.'));
    img.src = url;
  });
}

function latestOf(lines: OffsideLine[], team: Team): NormalizedLine | null {
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].team === team) return stripLine(lines[i]);
  }
  return null;
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size > 0) resolve(blob);
          else reject(new Error('Failed to export the VAR frame.'));
        },
        'image/jpeg',
        quality
      );
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Failed to export the VAR frame.'));
    }
  });
}

/* ---------------------------------------------------------- scene drawing */

function drawStamp(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const scale = Math.max(0.55, w / 900);
  const fs = 11 * scale;
  ctx.save();
  ctx.font = `700 ${fs}px 'JetBrains Mono', ui-monospace, Menlo, monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const label = 'STOCKLEY PARK CAM // VAR CHECK';
  const tw = ctx.measureText(label).width;
  const pad = 8 * scale;
  const bh = fs + pad * 1.2;
  const x = 10 * scale;
  const y = 10 * scale;
  ctx.fillStyle = 'rgba(9,9,11,0.72)';
  roundRectPath(ctx, x, y, tw + pad * 2 + 12 * scale, bh, 3 * scale);
  ctx.fill();
  ctx.strokeStyle = 'rgba(168,85,247,0.7)';
  ctx.lineWidth = 1 * scale;
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(x + pad + 3 * scale, y + bh / 2, 3.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e4e4e7';
  ctx.fillText(label, x + pad + 12 * scale, y + bh / 2 + 0.5);

  const now = new Date();
  const ts = `CAM 04 · 1/2000s · ${now.toLocaleTimeString('en-GB', { hour12: false })}`;
  ctx.font = `500 ${fs * 0.9}px 'JetBrains Mono', ui-monospace, Menlo, monospace`;
  const tw2 = ctx.measureText(ts).width;
  const bx = w - tw2 - pad * 2 - 10 * scale;
  const by = h - bh - 10 * scale;
  ctx.fillStyle = 'rgba(9,9,11,0.72)';
  roundRectPath(ctx, bx, by, tw2 + pad * 2, bh, 3 * scale);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,185,129,0.6)';
  ctx.stroke();
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText(ts, bx + pad, by + bh / 2 + 0.5);
  ctx.restore();
}

function hasBlueLine(lines: OffsideLine[]) {
  return lines.some((l) => l.team === 'blue');
}

function renderScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  img: HTMLImageElement,
  lines: OffsideLine[],
  draft: OffsideLine | null
) {
  ctx.save();
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();
  for (const line of lines) drawOffsideLine(ctx, line, w, h);
  if (draft) drawOffsideLine(ctx, draft, w, h, { draft: true });
  drawStamp(ctx, w, h);
}

/* ---------------------------------------------------------------- component */

const OffsideCanvas = forwardRef<OffsideCanvasHandle, OffsideCanvasProps>(function OffsideCanvas(
  { disabled = false, onStateChange },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const draftRef = useRef<OffsideLine | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const loadTokenRef = useRef(0);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [lines, setLines] = useState<OffsideLine[]>([]);
  const [tool, setTool] = useState<Team>('red');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [activeSample, setActiveSample] = useState<string | null>(null);
  const [cssSize, setCssSize] = useState<{ w: number; h: number } | null>(null);

  const linesRef = useRef(lines);
  linesRef.current = lines;

  const redCount = lines.filter((l) => l.team === 'red').length;
  const blueCount = lines.length - redCount;

  const latestRed = latestOf(lines, 'red');
  const latestBlue = latestOf(lines, 'blue');
  const suggestedCall = suggestCall(latestRed, latestBlue);

  useEffect(() => {
    onStateChange?.({ hasImage: Boolean(image), redCount, blueCount, suggestedCall });
  }, [image, redCount, blueCount, suggestedCall, onStateChange]);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    []
  );

  /* ----- sizing */
  const recomputeSize = useCallback(() => {
    const el = containerRef.current;
    const img = imgRef.current;
    if (!el || !img) return;
    const aspect = img.naturalHeight / img.naturalWidth || 9 / 16;
    const maxW = el.clientWidth;
    const maxH = Math.max(260, window.innerHeight * 0.62);
    let w = maxW;
    let h = w * aspect;
    if (h > maxH) {
      h = maxH;
      w = h / aspect;
    }
    setCssSize({ w: Math.round(w), h: Math.round(h) });
  }, []);

  useLayoutEffect(() => {
    if (!image) return;
    recomputeSize();
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => recomputeSize());
    ro.observe(el);
    window.addEventListener('resize', recomputeSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recomputeSize);
    };
  }, [image, recomputeSize]);

  /* ----- drawing */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !cssSize) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pw = Math.round(cssSize.w * dpr);
    const ph = Math.round(cssSize.h * dpr);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderScene(ctx, cssSize.w, cssSize.h, img, linesRef.current, draftRef.current);
  }, [cssSize]);

  useEffect(() => {
    draw();
  }, [draw, lines, image]);

  // Redraw once web fonts are ready so the telemetry text uses JetBrains Mono
  useEffect(() => {
    if (!image || !('fonts' in document)) return;
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) draw();
    });
    return () => {
      cancelled = true;
    };
  }, [image, draw]);

  /* ----- loading */
  const adoptImage = useCallback(async (getUrl: () => Promise<string>, sampleId: string | null) => {
    const token = ++loadTokenRef.current;
    setLoading(true);
    setError(null);
    try {
      const url = await getUrl();
      const isBlob = url.startsWith('blob:');
      const img = await loadImage(url).catch((err) => {
        if (isBlob) URL.revokeObjectURL(url);
        throw err;
      });
      if (token !== loadTokenRef.current) {
        if (isBlob) URL.revokeObjectURL(url);
        return;
      }
      if (!img.naturalWidth || !img.naturalHeight) throw new Error('That image has no readable dimensions.');
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = isBlob ? url : null;
      imgRef.current = img;
      draftRef.current = null;
      setLines([]);
      setActiveSample(sampleId);
      setImage(img);
    } catch (err) {
      if (token === loadTokenRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load image.');
      }
    } finally {
      if (token === loadTokenRef.current) setLoading(false);
    }
  }, []);

  const loadFile = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      if (!file.type.startsWith('image/') && !/\.(jpe?g|png|gif|webp|heic|heif|avif|bmp)$/i.test(file.name)) {
        setError('That is not an image. Even VAR has standards.');
        return;
      }
      void adoptImage(async () => URL.createObjectURL(file), null);
    },
    [adoptImage]
  );

  const loadSample = useCallback(
    (src: string, id: string) => {
      void adoptImage(async () => src, id);
    },
    [adoptImage]
  );

  /* ----- pointer handling */
  const toNorm = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (disabled || !imgRef.current) return;
    if (activePointerRef.current !== null) return;
    e.preventDefault();
    activePointerRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    const p = toNorm(e);
    draftRef.current = {
      id: makeId(),
      team: tool,
      x1: p.x,
      y1: p.y,
      x2: p.x,
      y2: p.y,
      seed: Math.floor(Math.random() * 1e9),
    };
    draw();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerRef.current !== e.pointerId || !draftRef.current) return;
    e.preventDefault();
    const p = toNorm(e);
    draftRef.current = { ...draftRef.current, x2: p.x, y2: p.y };
    draw();
  };

  const finishPointer = (e: ReactPointerEvent<HTMLCanvasElement>, cancelled: boolean) => {
    if (activePointerRef.current !== e.pointerId) return;
    activePointerRef.current = null;
    const d = draftRef.current;
    draftRef.current = null;
    if (!d || cancelled) {
      draw();
      return;
    }
    const aspect = cssSize ? cssSize.h / cssSize.w : 9 / 16;
    // A tap drops a classic near-vertical offside line through that point
    const committed: OffsideLine = { ...d, ...normalizeTap(d, aspect) };
    setLines((prev) => [...prev, committed]);
    // Zero-friction: after the attacker line, flip straight to the defender line
    if (committed.team === 'red' && !hasBlueLine(linesRef.current)) setTool('blue');
  };

  /* ----- drag & drop */
  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    if (!disabled) setDragOver(true);
  };
  const onDragLeave = () => setDragOver(false);
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    loadFile(e.dataTransfer.files?.[0]);
  };

  /* ----- imperative export */
  const renderOffscreen = async (withLines: boolean) => {
    const img = imgRef.current;
    if (!img) throw new Error('Load a photo or sample frame first.');
    if (withLines && 'fonts' in document) {
      try {
        await document.fonts.ready;
      } catch {
        /* noop */
      }
    }
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const w = Math.min(MAX_EXPORT_WIDTH, nw);
    const h = Math.max(1, Math.round((w * nh) / nw));
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported on this device.');
    if (withLines) {
      renderScene(ctx, w, h, img, linesRef.current, null);
    } else {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
    }
    return canvasToJpeg(off, withLines ? 0.88 : 0.9);
  };

  useImperativeHandle(
    ref,
    () => ({
      hasImage: () => Boolean(imgRef.current),
      exportCompositedBlob: () => renderOffscreen(true),
      exportCleanBlob: () => renderOffscreen(false),
      getLatestLines: () => ({ red: latestOf(linesRef.current, 'red'), blue: latestOf(linesRef.current, 'blue') }),
    }),
    []
  );

  /* ----- render */
  const hiddenInputs = (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          loadFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          loadFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </>
  );

  if (!image) {
    return (
      <div>
        {hiddenInputs}
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`relative overflow-hidden rounded-lg border-2 border-dashed p-4 transition sm:p-5 ${
            dragOver ? 'border-emerald-400 bg-emerald-500/10' : 'border-zinc-700 bg-zinc-900/60'
          }`}
        >
          <div className="pointer-events-none absolute inset-0 broadcast-grid opacity-60" />
          <div className="relative">
            <button
              type="button"
              disabled={disabled || loading}
              onClick={() => fileInputRef.current?.click()}
              className="group flex w-full flex-col items-center justify-center gap-2 rounded-md border border-purple-500/40 bg-zinc-950/70 px-4 py-6 text-center transition hover:border-purple-400 hover:bg-purple-500/10 active:scale-[0.99] disabled:opacity-60"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full border border-purple-500/50 bg-purple-500/15 text-purple-300 transition group-hover:scale-105">
                <ImagePlus className="h-6 w-6" />
              </span>
              <span className="font-broadcast text-2xl font-extrabold uppercase italic leading-none text-white">
                {loading ? 'Loading frame…' : 'Upload the incident'}
              </span>
              <span className="text-xs text-zinc-400">Tap to choose a photo · or drag & drop it here</span>
            </button>

            <button
              type="button"
              disabled={disabled || loading}
              onClick={() => cameraInputRef.current?.click()}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 font-telemetry text-xs font-bold uppercase tracking-wider text-emerald-300 transition hover:bg-emerald-500/20 active:scale-[0.99] sm:hidden"
            >
              <Camera className="h-4 w-4" /> Snap with camera
            </button>

            <div className="mt-4">
              <p className="font-telemetry mb-2 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                Or 1-tap sample incident
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SAMPLE_INCIDENTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={disabled || loading}
                    onClick={() => loadSample(s.src, s.id)}
                    className="flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-950/80 px-3 py-2.5 text-left text-sm font-semibold text-zinc-200 transition hover:border-emerald-500/60 hover:bg-emerald-500/10 hover:text-white active:scale-[0.98] disabled:opacity-60 sm:flex-col sm:items-start sm:gap-1"
                  >
                    <span className="font-telemetry bg-[#37003c] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#00ff85]">{s.tag}</span>
                    <span className="leading-tight">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
            {error && (
              <p className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {hiddenInputs}
      {/* Tool switcher */}
      <div className="mb-2 grid grid-cols-2 gap-2">
        {(['red', 'blue'] as const).map((t) => {
          const active = tool === t;
          const isRed = t === 'red';
          return (
            <button
              key={t}
              type="button"
              disabled={disabled}
              onClick={() => setTool(t)}
              aria-pressed={active}
              className={`flex items-center justify-center gap-2 rounded-md border px-2 py-2.5 font-broadcast text-base font-bold uppercase tracking-wide transition active:scale-[0.98] ${
                active
                  ? isRed
                    ? 'border-red-500 bg-red-500/20 text-white shadow-[0_0_16px_rgba(239,68,68,0.45)]'
                    : 'border-blue-500 bg-blue-500/20 text-white shadow-[0_0_16px_rgba(59,130,246,0.45)]'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span className={`h-1.5 w-6 rounded-full ${isRed ? 'bg-red-500' : 'bg-blue-500'}`} />
              {isRed ? 'Red Line · ATT' : 'Blue Line · DEF'}
            </button>
          );
        })}
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="relative w-full"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <div
          className={`relative mx-auto overflow-hidden rounded-md border bg-black ${
            dragOver ? 'border-emerald-400' : 'border-zinc-700'
          }`}
          style={cssSize ? { width: cssSize.w, height: cssSize.h } : { aspectRatio: '16 / 9' }}
        >
          <canvas
            ref={canvasRef}
            className={`block h-full w-full ${disabled ? 'cursor-not-allowed' : 'cursor-crosshair'}`}
            style={{ touchAction: 'none' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => finishPointer(e, false)}
            onPointerCancel={(e) => finishPointer(e, true)}
            onContextMenu={(e) => e.preventDefault()}
          />
          {/* VAR monitor brackets */}
          <span className="pointer-events-none absolute left-1.5 top-1.5 h-4 w-4 border-l-2 border-t-2 border-purple-400/80" />
          <span className="pointer-events-none absolute right-1.5 top-1.5 h-4 w-4 border-r-2 border-t-2 border-purple-400/80" />
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-4 w-4 border-b-2 border-l-2 border-emerald-400/80" />
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-4 w-4 border-b-2 border-r-2 border-emerald-400/80" />
          {lines.length === 0 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center px-3">
              <span className="animate-ticker-pulse rounded-full border border-white/20 bg-black/70 px-3 py-1.5 text-center font-telemetry text-[11px] font-bold uppercase tracking-wider text-white">
                ✍️ Drag on the frame to draw a {tool === 'red' ? 'red' : 'blue'} line
              </span>
            </div>
          )}
          {loading && (
            <div className="absolute inset-0 grid place-items-center bg-black/60 font-telemetry text-xs uppercase tracking-widest text-emerald-300">
              Loading frame…
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="font-telemetry rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider">
          <span className="text-red-400">{redCount} RED</span>
          <span className="text-zinc-600"> · </span>
          <span className="text-blue-400">{blueCount} BLUE</span>
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || lines.length === 0}
            onClick={() => setLines((prev) => prev.slice(0, -1))}
            className="flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-telemetry text-[11px] font-bold uppercase text-zinc-300 transition hover:text-white active:scale-95 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </button>
          <button
            type="button"
            disabled={disabled || lines.length === 0}
            onClick={() => setLines([])}
            className="flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 font-telemetry text-[11px] font-bold uppercase text-zinc-300 transition hover:text-white active:scale-95 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 rounded-md border border-purple-500/50 bg-purple-500/10 px-2.5 py-1.5 font-telemetry text-[11px] font-bold uppercase text-purple-200 transition hover:bg-purple-500/20 active:scale-95 disabled:opacity-40"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Replace
          </button>
        </div>
      </div>

      {/* Compact sample switcher */}
      <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
        {SAMPLE_INCIDENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={disabled || loading}
            onClick={() => loadSample(s.src, s.id)}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 disabled:opacity-40 ${
              activeSample === s.id
                ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-200'
                : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="font-telemetry mr-1 text-[9px] font-bold text-[#00ff85]">{s.tag}</span>
            {s.label}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => cameraInputRef.current?.click()}
          className="flex shrink-0 items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-400 transition hover:text-zinc-200 active:scale-95 disabled:opacity-40 sm:hidden"
        >
          <Camera className="h-3 w-3" /> Camera
        </button>
      </div>
      {error && <p className="mt-2 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>}
    </div>
  );
});

export default OffsideCanvas;
