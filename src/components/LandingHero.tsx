import { Dices } from 'lucide-react';
import { REFEREE_PERSONAS, type RefereePersona } from '../types/var';
import { PERSONA_EMOJI } from './PersonaSelector';

const HANDLE_BASES = [
  'StockleyLegend',
  'KopiRef',
  'ArmpitHawk',
  'OffsideOracle',
  'LinoLarry',
  'MillimetreMo',
  'SixYardSage',
  'TeaLadyVAR',
  'FlagUpFiona',
  'PintGlassPGMOL',
  'ShoelaceSniper',
  'KneecapKev',
];

export function randomHandle(): string {
  const base = HANDLE_BASES[Math.floor(Math.random() * HANDLE_BASES.length)];
  return Math.random() < 0.2 ? base : `${base}_${Math.floor(Math.random() * 99) + 1}`;
}

interface LandingHeroProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  persona: RefereePersona;
  onPersonaChange: (persona: RefereePersona) => void;
  onStart: () => void;
  onUpload: () => void;
}

const PILLS = [
  {
    n: '01',
    title: '6 Real Controversial Calls',
    body: 'Step into Stockley Park.',
    cls: 'border-purple-500/50 bg-purple-500/10',
    num: 'text-purple-300',
  },
  {
    n: '02',
    title: 'Draw 🔴 Red (Offside) or 🔵 Blue (Onside)',
    body: 'One line per photo. Try again or confirm.',
    cls: 'border-red-500/40 bg-gradient-to-br from-red-500/10 to-blue-500/10',
    num: 'text-red-300',
  },
  {
    n: '03',
    title: 'Beat the Wisdom of the Crowd',
    body: "See the crowd's consensus line, % Offside vs Onside, the Official VAR Line — and your rank on the live leaderboard.",
    cls: 'border-emerald-500/50 bg-emerald-500/10',
    num: 'text-emerald-300',
  },
];

export default function LandingHero({
  playerName,
  onPlayerNameChange,
  persona,
  onPersonaChange,
  onStart,
  onUpload,
}: LandingHeroProps) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
        {/* Copy + setup */}
        <div className="order-2 lg:order-1">
          <p className="font-telemetry animate-fade-up flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-400">
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-red-500" /> Live from Stockley Park · Matchday VAR Shift
          </p>
          <h2 className="font-broadcast animate-fade-up mt-2 text-5xl font-extrabold uppercase italic leading-[0.85] text-white sm:text-7xl">
            You're the <span className="bg-gradient-to-r from-red-500 via-fuchsia-500 to-blue-500 bg-clip-text text-transparent">VAR</span>.
            <br />
            <span className="text-purple-400">Draw the line.</span>
          </h2>

          <ol className="mt-5 grid gap-2 sm:grid-cols-3">
            {PILLS.map((p, i) => (
              <li
                key={p.n}
                className={`animate-fade-up rounded-xl border p-3 ${p.cls}`}
                style={{ animationDelay: `${120 + i * 90}ms` }}
              >
                <span className={`font-telemetry text-[10px] font-extrabold tracking-[0.2em] ${p.num}`}>{p.n}</span>
                <span className="font-broadcast mt-0.5 block text-lg font-extrabold uppercase leading-tight text-white">{p.title}</span>
                <span className="mt-0.5 block text-[12px] leading-snug text-zinc-400">{p.body}</span>
              </li>
            ))}
          </ol>

          {/* Quick setup */}
          <div className="animate-fade-up mt-5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3" style={{ animationDelay: '380ms' }}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1">
                <span className="font-telemetry mb-1 block text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                  Referee nickname
                </span>
                <span className="flex gap-1.5">
                  <input
                    type="text"
                    value={playerName}
                    maxLength={32}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    className="font-broadcast min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-xl font-bold tracking-wide text-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                    placeholder="Your ref name"
                  />
                  <button
                    type="button"
                    onClick={() => onPlayerNameChange(randomHandle())}
                    className="grid w-11 shrink-0 place-items-center rounded-md border border-purple-500/50 bg-purple-500/10 text-purple-200 transition hover:bg-purple-500/25 active:rotate-180 active:scale-90"
                    aria-label="Shuffle nickname"
                    title="Shuffle nickname"
                  >
                    <Dices className="h-5 w-5" />
                  </button>
                </span>
              </label>
            </div>
            <div className="mt-3">
              <span className="font-telemetry mb-1 block text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                AI studio commentator
              </span>
              <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="AI studio commentator">
                {REFEREE_PERSONAS.map((p) => {
                  const active = p.id === persona;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onPersonaChange(p.id)}
                      className={`rounded-lg border px-2 py-1.5 text-left transition active:scale-95 ${
                        active ? `${p.accentClass} shadow-[0_0_16px_rgba(168,85,247,0.25)]` : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      <span className="font-broadcast block truncate text-[15px] font-extrabold uppercase leading-tight text-white sm:text-base">
                        {PERSONA_EMOJI[p.id]} {p.name}
                      </span>
                      <span className="block truncate text-[10px] font-semibold italic leading-tight opacity-90 sm:text-[11px]">
                        {p.styleTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="font-broadcast animate-cta-glow group relative mt-4 w-full overflow-hidden rounded-xl border-2 border-purple-300 bg-gradient-to-r from-red-600 via-purple-600 to-blue-600 px-5 py-4 text-2xl font-extrabold uppercase italic tracking-wide text-white transition active:scale-[0.98] sm:text-4xl"
          >
            <span className="animate-shimmer pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
            <span className="relative">Start VAR Shift (6 calls) →</span>
          </button>
          <button
            type="button"
            onClick={onUpload}
            className="mt-2.5 block w-full text-center text-sm text-zinc-400 underline-offset-4 transition hover:text-purple-300 hover:underline"
          >
            Or upload your own photo for an AI VAR ruling →
          </button>
        </div>

        {/* Pitch radar */}
        <div className="order-1 lg:order-2">
          <PitchRadar />
        </div>
      </div>
    </div>
  );
}

function PitchRadar() {
  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-2xl border border-purple-500/40 bg-zinc-950 shadow-[0_0_60px_rgba(168,85,247,0.25)]">
      <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="pitch" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#064e3b" />
            <stop offset="1" stopColor="#022c22" />
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="400" height="300" fill="url(#pitch)" />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={i * 50} y="0" width="25" height="300" fill="#10b981" opacity="0.06" />
        ))}
        <g stroke="#d1fae5" strokeOpacity="0.45" strokeWidth="1.5" fill="none">
          <rect x="12" y="14" width="376" height="272" />
          <rect x="300" y="70" width="88" height="160" />
          <rect x="356" y="112" width="32" height="76" />
          <path d="M300 118 A 34 34 0 0 0 300 182" />
          <circle cx="12" cy="150" r="48" />
          <rect x="388" y="130" width="8" height="40" strokeOpacity="0.8" />
        </g>
        <circle cx="330" cy="150" r="2" fill="#d1fae5" opacity="0.6" />

        {/* Players */}
        <g>
          {[
            [255, 95, 'd'],
            [270, 175, 'd'],
            [240, 225, 'd'],
            [300, 140, 'd'],
            [286, 120, 'a'],
            [262, 205, 'a'],
            [215, 160, 'a'],
          ].map(([x, y, t], i) => (
            <g key={i} className="animate-player-bob" style={{ animationDelay: `${i * 0.35}s` }}>
              <circle cx={x as number} cy={y as number} r="9" fill={t === 'a' ? '#ef4444' : '#e4e4e7'} opacity="0.2" />
              <circle cx={x as number} cy={y as number} r="5.5" fill={t === 'a' ? '#ef4444' : '#f4f4f5'} stroke="#09090b" strokeWidth="1.5" />
            </g>
          ))}
          <circle cx="292" cy="128" r="3" fill="#fff" className="animate-blink" />
        </g>

        {/* Sweeping offside lasers */}
        <g className="animate-laser-red" filter="url(#glow)">
          <line x1="284" y1="14" x2="290" y2="286" stroke="#ef4444" strokeWidth="3" />
          <line x1="284" y1="14" x2="290" y2="286" stroke="#fff" strokeWidth="0.8" opacity="0.8" />
          <rect x="262" y="20" width="48" height="13" rx="3" fill="#ef4444" />
          <text x="286" y="30" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="JetBrains Mono, monospace">
            ATT
          </text>
        </g>
        <g className="animate-laser-blue" filter="url(#glow)">
          <line x1="296" y1="14" x2="302" y2="286" stroke="#3b82f6" strokeWidth="3" />
          <line x1="296" y1="14" x2="302" y2="286" stroke="#fff" strokeWidth="0.8" opacity="0.8" />
          <rect x="276" y="266" width="48" height="13" rx="3" fill="#3b82f6" />
          <text x="300" y="276" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="JetBrains Mono, monospace">
            DEF
          </text>
        </g>
      </svg>

      {/* Radar sweep */}
      <div className="pointer-events-none absolute left-[72%] top-1/2 h-[150%] w-[150%] -translate-x-1/2 -translate-y-1/2">
        <div className="animate-radar h-full w-full rounded-full bg-[conic-gradient(from_0deg,rgba(168,85,247,0.35),rgba(168,85,247,0)_18%,transparent_100%)]" />
      </div>
      <div className="animate-var-scan-slow pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-emerald-400/15 to-transparent" />

      {/* Telemetry chrome */}
      <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded bg-red-600 px-2 py-1 font-telemetry text-[10px] font-extrabold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(239,68,68,0.7)]">
        <span className="h-1.5 w-1.5 animate-blink rounded-full bg-white" /> VAR check in progress
      </div>
      <div className="absolute right-3 top-3 rounded border border-emerald-500/50 bg-zinc-950/80 px-2 py-1 font-telemetry text-[9px] font-bold uppercase tracking-wider text-emerald-300">
        Stockley Park · Live pitch radar
      </div>

      <span className="animate-float-chip font-telemetry absolute left-[14%] top-[30%] rounded-md border border-red-400/70 bg-zinc-950/85 px-2 py-1 text-[11px] font-extrabold text-red-300 shadow-[0_0_18px_rgba(239,68,68,0.45)] sm:text-xs">
        0.2mm ARMPIT!
      </span>
      <span
        className="animate-float-chip font-telemetry absolute left-[22%] top-[62%] rounded-md border border-yellow-300/70 bg-zinc-950/85 px-2 py-1 text-[11px] font-extrabold text-yellow-300 shadow-[0_0_18px_rgba(250,204,21,0.4)] sm:text-xs"
        style={{ animationDelay: '1.1s' }}
      >
        90+7' DRAMA!
      </span>
      <span
        className="animate-float-chip font-telemetry absolute right-[6%] top-[42%] rounded-md border border-blue-400/70 bg-zinc-950/85 px-2 py-1 text-[11px] font-extrabold text-blue-300 shadow-[0_0_18px_rgba(59,130,246,0.45)] sm:text-xs"
        style={{ animationDelay: '2.2s' }}
      >
        CROWD: 71% OFFSIDE
      </span>

      {/* Ticker */}
      <div className="absolute inset-x-0 bottom-0 overflow-hidden border-t border-purple-500/40 bg-zinc-950/90 py-1">
        <div className="animate-marquee font-telemetry flex w-max gap-8 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k} className="flex gap-8">
              <span>CAM 04 · 1/2000s</span>
              <span className="text-emerald-400">Optical axis calibrated</span>
              <span className="text-red-400">Attacker line locked</span>
              <span className="text-blue-400">Defender line locked</span>
              <span className="text-purple-300">Crowd sync live</span>
              <span className="text-yellow-300">Official line pending</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
