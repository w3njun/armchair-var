import { useEffect, useState } from 'react';
import SpritePlayer from './SpritePlayer';

interface BroadcastWipeProps {
  /** Change this number to fire a 680ms Premier League broadcast slash wipe */
  triggerKey: number;
  label?: string;
}

/**
 * Full-screen Premier League TV replay stinger transition with angled
 * plum/crimson/cyan broadcast blades and shutter flash.
 */
export function BroadcastWipe({ triggerKey, label = 'STOCKLEY PARK // LIVE' }: BroadcastWipeProps) {
  const [activeKey, setActiveKey] = useState(0);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setActiveKey(triggerKey);
    const t = window.setTimeout(() => setActiveKey(0), 700);
    return () => window.clearTimeout(t);
  }, [triggerKey]);

  if (activeKey === 0) return null;

  return (
    <div
      key={activeKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      {/* Flash */}
      <div className="animate-wipe-flash absolute inset-0 bg-white/75" />
      {/* Deep plum main blade */}
      <div
        className="animate-wipe-blade absolute -inset-y-8 -left-1/4 w-[150%] bg-gradient-to-r from-[#24002a] via-[#37003c] to-[#07090e] shadow-[0_0_80px_rgba(255,40,130,0.6)]"
      />
      {/* Electric crimson accent slash */}
      <div
        className="animate-wipe-blade absolute -inset-y-8 -left-1/4 w-24 bg-gradient-to-b from-[#ff2882] via-fuchsia-500 to-[#04f5ff]"
        style={{ animationDelay: '45ms' }}
      />
      {/* Electric mint trailing slash */}
      <div
        className="animate-wipe-blade absolute -inset-y-8 -left-1/4 w-8 bg-[#00ff85]"
        style={{ animationDelay: '95ms' }}
      />
      {/* Center broadcast kinetic bug */}
      <div className="animate-wipe-logo absolute inset-0 flex items-center justify-center">
        <div className="clip-slant-both border-2 border-white/80 bg-zinc-950/95 px-8 py-3 shadow-[0_0_50px_rgba(0,255,133,0.45)]">
          <span className="font-broadcast block text-4xl font-extrabold uppercase italic tracking-wider text-white sm:text-6xl">
            ARMCHAIR <span className="text-[#00ff85]">VAR</span>
          </span>
          <span className="font-telemetry mt-0.5 block text-center text-[10px] font-bold uppercase tracking-[0.35em] text-[#04f5ff]">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}

export type ClayReactionKind = 'offside' | 'onside' | 'riot';

interface ClayReactionBadgeProps {
  kind: ClayReactionKind;
  headline: string;
  subline: string;
  playKey?: string | number;
  compact?: boolean;
}

const REACTION_CONFIG: Record<
  ClayReactionKind,
  {
    src: string;
    alt: string;
    tag: string;
    border: string;
    tagCls: string;
    fps: number;
    holdLast: number;
  }
> = {
  offside: {
    src: '/art/sprite-flag-whip.jpg',
    alt: 'Stop-motion linesman whipping up the offside flag',
    tag: 'FLAG UP // OFFSIDE',
    border: 'border-red-500/70 bg-gradient-to-r from-red-950/70 via-zinc-950/95 to-zinc-950 shadow-[0_0_32px_rgba(239,68,68,0.28)]',
    tagCls: 'bg-red-600 text-white',
    fps: 4.2,
    holdLast: 3,
  },
  onside: {
    src: '/art/sprite-var-signal.jpg',
    alt: 'Stop-motion referee drawing the glowing VAR TV box',
    tag: 'VAR CHECK // COMPLETE',
    border: 'border-emerald-400/70 bg-gradient-to-r from-emerald-950/60 via-zinc-950/95 to-zinc-950 shadow-[0_0_32px_rgba(16,185,129,0.25)]',
    tagCls: 'bg-emerald-400 text-zinc-950',
    fps: 3.6,
    holdLast: 3,
  },
  riot: {
    src: '/art/sprite-riot-meltdown.jpg',
    alt: 'Stop-motion armchair pundit losing his mind over a VAR robbery',
    tag: 'RIOT ALERT // MELTDOWN',
    border: 'border-[#ff2882]/80 bg-gradient-to-r from-rose-950/75 via-zinc-950/95 to-zinc-950 shadow-[0_0_36px_rgba(255,40,130,0.35)]',
    tagCls: 'bg-[#ff2882] text-white animate-riot-flash',
    fps: 4.5,
    holdLast: 2,
  },
};

/**
 * Tactile stop-motion claymation broadcast PIP reaction card that slams in
 * with a tilted broadcast stamp when calls are locked or riots erupt.
 */
export function ClayReactionCard({
  kind,
  headline,
  subline,
  playKey = 0,
  compact = false,
}: ClayReactionBadgeProps) {
  const [replayCount, setReplayCount] = useState(0);
  const cfg = REACTION_CONFIG[kind];

  return (
    <div
      key={`${playKey}-${kind}`}
      className={`animate-screen-shake relative flex items-center gap-3 overflow-hidden rounded-xl border-2 p-2.5 sm:gap-4 sm:p-3 ${cfg.border}`}
    >
      {/* Subtle CRT scanlines */}
      <div className="pl-scanlines pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />

      {/* Stop-motion claymation sprite monitor */}
      <button
        type="button"
        onClick={() => setReplayCount((c) => c + 1)}
        title="Tap to replay stop-motion reaction"
        className={`group relative shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black transition hover:border-white/40 active:scale-95 ${
          compact ? 'h-20 w-20 sm:h-24 sm:w-24' : 'h-24 w-24 sm:h-28 sm:w-28'
        }`}
      >
        <SpritePlayer
          src={cfg.src}
          alt={cfg.alt}
          fps={cfg.fps}
          holdLast={cfg.holdLast}
          mode="loop"
          playKey={`${playKey}-${replayCount}`}
          className="h-full w-full"
        />
        <span className="font-telemetry pointer-events-none absolute left-1 top-1 flex items-center gap-1 rounded bg-black/75 px-1 py-0.5 text-[8px] font-bold uppercase text-white/90">
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-red-500" /> CAM
        </span>
      </button>

      {/* Kinetic broadcast stamp & subline */}
      <div className="relative min-w-0 flex-1">
        <span className={`font-telemetry inline-block rounded-sm px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.2em] ${cfg.tagCls}`}>
          {cfg.tag}
        </span>
        <p className="font-broadcast animate-stamp-slam mt-1 text-2xl font-extrabold uppercase italic leading-[0.95] text-white sm:text-3xl">
          {headline}
        </p>
        <p className="font-telemetry mt-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
          {subline}
        </p>
      </div>
    </div>
  );
}
