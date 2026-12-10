import { useEffect, useState } from 'react';
import { ArrowRight, Dices } from 'lucide-react';
import { fetchLeaderboard, isSupabaseConfigured, supabase } from '../lib/supabase';
import { REFEREE_PERSONAS, type RefereePersona } from '../types/var';
import RefereeAvatar from './RefereeAvatar';
import { SHIFT_SIZE } from './scenarioData';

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
}

interface LiveStats {
  bank: number | null;
  topHuman: { name: string; score: number } | null;
  topBot: { name: string; score: number } | null;
  live: boolean;
}

function useLandingStats(): LiveStats {
  const [stats, setStats] = useState<LiveStats>({
    bank: isSupabaseConfigured ? null : SHIFT_SIZE,
    topHuman: null,
    topBot: null,
    live: false,
  });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    (async () => {
      const [bankRes, boardRes] = await Promise.allSettled([
        supabase.from('var_rulings').select('id', { count: 'exact', head: true }).eq('is_challenge', true),
        fetchLeaderboard(60),
      ]);
      if (cancelled) return;
      const bankCount = bankRes.status === 'fulfilled' && !bankRes.value.error ? bankRes.value.count ?? 0 : 0;
      const board = boardRes.status === 'fulfilled' ? boardRes.value : [];
      const human = board.find((e) => !e.is_bot);
      const bot = board.find((e) => e.is_bot);
      setStats({
        bank: bankCount > 0 ? bankCount : SHIFT_SIZE,
        topHuman: human ? { name: human.player_name, score: human.total_score } : null,
        topBot: bot ? { name: bot.player_name, score: bot.total_score } : null,
        live: bankRes.status === 'fulfilled' && !bankRes.value.error,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return stats;
}

export default function LandingHero({
  playerName,
  onPlayerNameChange,
  persona,
  onPersonaChange,
  onStart,
}: LandingHeroProps) {
  const stats = useLandingStats();
  const activePersona = REFEREE_PERSONAS.find((p) => p.id === persona) ?? REFEREE_PERSONAS[0];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-8">
        {/* Headline */}
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <div className="animate-chyron-in flex items-stretch">
            <span className="clip-slant font-telemetry flex items-center gap-2 bg-[#37003c] py-1 pl-2 pr-5 text-[10px] font-bold uppercase tracking-[0.22em] text-white">
              <img src="/brand/armchair-var-logo.png" alt="" className="h-5 w-5" width={20} height={20} />
              Matchday official
            </span>
            <span className="font-telemetry -ml-2 flex items-center bg-white/5 py-1 pl-4 pr-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[#00ff85]">
              // Stockley Park
            </span>
          </div>
          <h2 className="font-broadcast mt-3 text-[3.4rem] font-extrabold uppercase leading-[0.86] tracking-tight text-white sm:text-[5.2rem]">
            <span className="animate-wipe-in block">Draw the line.</span>
            <span className="animate-wipe-in block text-[#ff2882]" style={{ animationDelay: '140ms' }}>
              Make the call.
            </span>
          </h2>
          <p className="animate-fade-up mt-3 max-w-lg text-[15px] leading-snug text-zinc-300" style={{ animationDelay: '220ms' }}>
            {SHIFT_SIZE} real Premier League &amp; European offside calls from our live matchday bank. Draw{' '}
            <span className="font-semibold text-[#ff2882]">red for offside</span> or{' '}
            <span className="font-semibold text-[#2f8cff]">blue for onside</span>, reveal the Wisdom of the Crowd &amp; Official VAR
            Line, and beat the Stockley Park table.
          </p>
        </div>

        {/* Original Live Pitch Radar Animation */}
        <div className="animate-fade-up lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center" style={{ animationDelay: '120ms' }}>
          <PitchRadar />
        </div>

        {/* Matchday pass + CTA */}
        <div className="animate-fade-up lg:col-start-1 lg:row-start-2" style={{ animationDelay: '280ms' }}>
          <div className="border border-white/10 bg-[#0b0d14]/90">
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
              <span className="font-telemetry text-[9px] font-bold uppercase tracking-[0.25em] text-zinc-500">
                Matchday official pass
              </span>
              <span className="font-telemetry text-[9px] font-bold uppercase tracking-[0.25em] text-[#04f5ff]">
                PGMOL // VAR-01
              </span>
            </div>
            <div className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
              <label className="min-w-0">
                <span className="font-telemetry mb-1 block text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                  Callsign
                </span>
                <span className="flex">
                  <input
                    type="text"
                    value={playerName}
                    maxLength={32}
                    onChange={(e) => onPlayerNameChange(e.target.value)}
                    className="font-broadcast min-w-0 flex-1 border border-white/15 bg-black/40 px-2.5 py-1.5 text-xl font-bold uppercase tracking-wide text-white placeholder:text-zinc-600 focus:border-[#00ff85] focus:outline-none"
                    placeholder="Your callsign"
                    aria-label="Callsign"
                  />
                  <button
                    type="button"
                    onClick={() => onPlayerNameChange(randomHandle())}
                    className="grid w-10 shrink-0 place-items-center border border-l-0 border-white/15 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-[#00ff85] active:rotate-90"
                    aria-label="Shuffle callsign"
                    title="Shuffle callsign"
                  >
                    <Dices className="h-4 w-4" />
                  </button>
                </span>
              </label>
              <div className="min-w-0">
                <span className="font-telemetry mb-1 flex items-baseline justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                  <span>Commentary channel</span>
                  <span className="truncate normal-case tracking-normal text-zinc-400">{activePersona.styleTitle}</span>
                </span>
                <div className="grid grid-cols-3 border border-white/15" role="radiogroup" aria-label="Referee commentary channel">
                  {REFEREE_PERSONAS.map((p, i) => {
                    const active = p.id === persona;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        title={`${p.name} — ${p.styleTitle}`}
                        onClick={() => onPersonaChange(p.id)}
                        className={`flex items-center justify-center gap-1.5 px-1.5 py-1.5 transition ${
                          i > 0 ? 'border-l border-white/15' : ''
                        } ${active ? 'bg-[#37003c] text-white shadow-[inset_0_-3px_0_#00ff85]' : 'bg-black/30 text-zinc-500 hover:text-zinc-200'}`}
                      >
                        <RefereeAvatar persona={p.id} size="xs" active={active} />
                        <span className="font-broadcast truncate text-[14px] font-bold uppercase leading-none tracking-wide">
                          {p.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="clip-slant animate-cta-glow font-broadcast group relative mt-3 flex w-full items-center justify-between overflow-hidden bg-[#00ff85] py-3.5 pl-5 pr-9 text-3xl font-extrabold uppercase tracking-wide text-[#07090e] transition hover:brightness-105 active:scale-[0.99] sm:text-4xl"
          >
            <span className="animate-kickoff-sheen pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-white/45" />
            <span className="relative">Kick off VAR shift</span>
            <span className="relative flex items-center gap-2">
              <span className="font-telemetry hidden text-[11px] font-bold tracking-[0.15em] sm:inline">{SHIFT_SIZE} CALLS</span>
              <ArrowRight className="h-8 w-8 transition group-hover:translate-x-1" strokeWidth={2.75} />
            </span>
          </button>
        </div>
      </div>

      {/* Live ticker */}
      <LiveTicker stats={stats} />
    </div>
  );
}

/* ------------------------------------------------------------- ticker */

function LiveTicker({ stats }: { stats: LiveStats }) {
  const items: Array<{ k: string; v: string; tone: string }> = [
    { k: 'Bank', v: stats.bank == null ? '…' : `${stats.bank} real calls`, tone: 'text-white' },
    { k: 'Crowd', v: isSupabaseConfigured ? (stats.live ? 'Live sync' : 'Connecting') : 'Local mode', tone: 'text-[#00ff85]' },
    {
      k: 'Top human',
      v: stats.topHuman ? `${stats.topHuman.name} · ${stats.topHuman.score}` : 'Open — claim it',
      tone: 'text-[#04f5ff]',
    },
    { k: 'Benchmark', v: stats.topBot ? `${stats.topBot.score} pts` : '—', tone: 'text-amber-300' },
    { k: 'Max', v: `${SHIFT_SIZE * 200} pts / shift`, tone: 'text-zinc-300' },
  ];
  return (
    <div className="animate-fade-up mt-6 flex items-stretch overflow-hidden border border-white/10 bg-[#0b0d14]" style={{ animationDelay: '380ms' }}>
      <span className="clip-slant font-telemetry flex shrink-0 items-center gap-1.5 bg-[#ff2882] py-1.5 pl-3 pr-5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white">
        <span className="h-1.5 w-1.5 animate-blink rounded-full bg-white" /> Live
      </span>
      <div className="flex min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none]">
        {items.map((it, i) => (
          <span
            key={it.k}
            className={`font-telemetry flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] ${
              i > 0 ? 'border-l border-white/10' : ''
            }`}
          >
            <span className="text-zinc-500">{it.k}</span>
            <span className={`max-w-[14rem] truncate ${it.tone}`}>{it.v}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------- pitch radar */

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
        90+7&apos; DRAMA!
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
