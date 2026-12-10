import { useEffect, useState } from 'react';
import { REFEREE_PERSONAS, type RefereePersona } from '../types/var';
import { playVarBeep } from '../lib/audio';

const MAIN_PHASES = ['CHECKING POSSIBLE OFFSIDE...', 'ENHANCING PIXELS...', 'MEASURING ARMPIT HAIR...'];
const EXTRA_PHASES = ['DRAWING BIASED LINES...', 'CONSULTING STOCKLEY PARK...'];
// Phase boundaries (ms): phase 1 → 0, phase 2 → 1000, phase 3 → 2000, overtime from 3200
const PHASE_STARTS = [0, 1000, 2000];
const OVERTIME_START = 3200;
const OVERTIME_STEP = 1100;

function phaseLabelAt(elapsed: number): { label: string; index: number } {
  if (elapsed >= OVERTIME_START) {
    const n = Math.floor((elapsed - OVERTIME_START) / OVERTIME_STEP);
    return { label: EXTRA_PHASES[n % EXTRA_PHASES.length], index: 3 + n };
  }
  let idx = 0;
  for (let i = 0; i < PHASE_STARTS.length; i++) if (elapsed >= PHASE_STARTS[i]) idx = i;
  return { label: MAIN_PHASES[idx], index: idx };
}

interface VarCheckOverlayProps {
  open: boolean;
  persona: RefereePersona;
  teamName?: string;
}

export default function VarCheckOverlay({ open, persona, teamName }: VarCheckOverlayProps) {
  const [elapsed, setElapsed] = useState(0);
  const [mm, setMm] = useState('0.000');

  useEffect(() => {
    if (!open) return;
    const start = performance.now();
    let lastIndex = -1;
    setElapsed(0);
    const tick = window.setInterval(() => {
      const e = performance.now() - start;
      setElapsed(e);
      const { index } = phaseLabelAt(e);
      if (index !== lastIndex) {
        lastIndex = index;
        playVarBeep();
      }
      setMm((Math.random() * 48 + 0.1).toFixed(3));
    }, 70);
    return () => window.clearInterval(tick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const { label, index } = phaseLabelAt(elapsed);
  const personaInfo = REFEREE_PERSONAS.find((p) => p.id === persona);
  const progress = Math.min(100, (elapsed / 3000) * 100);
  const overtime = elapsed >= OVERTIME_START;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-zinc-950/95 backdrop-blur-sm"
      role="alertdialog"
      aria-live="assertive"
      aria-label="VAR check in progress"
    >
      <div className="pointer-events-none absolute inset-0 broadcast-grid opacity-80" />
      {/* scanline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 animate-var-scan bg-gradient-to-b from-transparent via-emerald-400/15 to-transparent" />
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px)',
        }}
      />

      <div className="relative mx-4 w-full max-w-2xl">
        {/* monitor brackets */}
        <span className="absolute -left-2 -top-2 h-10 w-10 border-l-4 border-t-4 border-purple-500" />
        <span className="absolute -right-2 -top-2 h-10 w-10 border-r-4 border-t-4 border-purple-500" />
        <span className="absolute -bottom-2 -left-2 h-10 w-10 border-b-4 border-l-4 border-emerald-500" />
        <span className="absolute -bottom-2 -right-2 h-10 w-10 border-b-4 border-r-4 border-emerald-500" />

        <div className="relative border border-zinc-800 bg-zinc-950/80 px-5 py-8 text-center sm:px-10 sm:py-12">
          <div className="flex items-center justify-center gap-2">
            <span className="h-2.5 w-2.5 animate-ticker-pulse rounded-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]" />
            <span className="font-telemetry text-[11px] font-bold uppercase tracking-[0.3em] text-red-400">
              Stockley Park // Live review
            </span>
          </div>

          <h2 className="font-broadcast mt-4 text-6xl font-extrabold italic uppercase leading-none tracking-tight text-white drop-shadow-[0_0_24px_rgba(168,85,247,0.6)] sm:text-8xl">
            VAR <span className="text-purple-400">Check</span>
          </h2>

          <div className="mt-6 flex min-h-[3.5rem] items-center justify-center">
            <p
              key={index}
              className={`font-broadcast text-2xl font-bold uppercase tracking-wide sm:text-4xl ${
                overtime ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {label}
            </p>
          </div>

          {/* phase pips */}
          <div className="mt-4 flex items-center justify-center gap-2">
            {MAIN_PHASES.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-10 rounded-full transition-colors duration-300 ${
                  index >= i ? 'bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.8)]' : 'bg-zinc-800'
                }`}
              />
            ))}
          </div>

          {/* progress */}
          <div className="mx-auto mt-5 h-1 max-w-md overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full transition-[width] duration-100 ${
                overtime ? 'w-full animate-pulse bg-amber-400' : 'bg-gradient-to-r from-purple-500 to-emerald-400'
              }`}
              style={overtime ? undefined : { width: `${progress}%` }}
            />
          </div>

          {/* telemetry row */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="font-telemetry rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300 tabular-nums">
              Δ {mm} mm
            </span>
            {personaInfo && (
              <span className={`font-telemetry rounded border px-2.5 py-1 text-xs font-bold uppercase ${personaInfo.accentClass}`}>
                {personaInfo.shortLabel} // {personaInfo.badge}
              </span>
            )}
            {teamName && (
              <span className="font-telemetry rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-bold uppercase text-zinc-300">
                {teamName}
              </span>
            )}
            <span className="font-telemetry rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-bold text-zinc-400 tabular-nums">
              T+{(elapsed / 1000).toFixed(1)}s
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
