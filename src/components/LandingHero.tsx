import { useEffect, useState } from 'react';
import { ArrowRight, Dices } from 'lucide-react';
import { fetchLeaderboard, isSupabaseConfigured, supabase } from '../lib/supabase';
import { REFEREE_PERSONAS, type RefereePersona } from '../types/var';
import InteractiveHeroStage from './InteractiveHeroStage';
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

        {/* Interactive Stockley Park Stage (Nano Banana 3 Diorama + Stop-Motion Sprites + Lab + Radar) */}
        <div className="animate-fade-up lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center" style={{ animationDelay: '120ms' }}>
          <InteractiveHeroStage />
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
