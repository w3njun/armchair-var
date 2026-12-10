import { useEffect, useMemo, useState } from 'react';
import { ImagePlus, QrCode, RotateCcw, Trophy } from 'lucide-react';
import { fetchLeaderboard, isSupabaseConfigured, submitLeaderboardScore, supabase } from '../lib/supabase';
import { REFEREE_PERSONAS, type VarLeaderboardEntry } from '../types/var';
import { PERSONA_EMOJI } from './PersonaSelector';
import type { ShiftRunSummary } from './ScenarioShift';

interface LeaderboardViewProps {
  run: ShiftRunSummary | null;
  onPlayAgain: () => void;
  onUpload: () => void;
  onShareQr: () => void;
}

const TOP_N = 15;

/* One submission per finished run, even across StrictMode remounts / tab switches. */
const submissions = new Map<string, Promise<VarLeaderboardEntry>>();

function submitOnce(run: ShiftRunSummary): Promise<VarLeaderboardEntry> {
  let p = submissions.get(run.runId);
  if (!p) {
    p = submitLeaderboardScore({
      playerName: run.playerName,
      refereePersona: run.persona,
      correctCalls: run.correctCalls,
      totalCalls: run.totalCalls,
      accuracyPct: run.accuracyPct,
      totalScore: run.totalScore,
    });
    p.catch(() => submissions.delete(run.runId));
    submissions.set(run.runId, p);
  }
  return p;
}

function localEntry(run: ShiftRunSummary): VarLeaderboardEntry {
  return {
    id: `local-${run.runId}`,
    player_name: run.playerName || 'Armchair Ref',
    referee_persona: run.persona,
    correct_calls: run.correctCalls,
    total_calls: run.totalCalls,
    accuracy_pct: run.accuracyPct,
    total_score: run.totalScore,
    created_at: new Date().toISOString(),
  };
}

function sortEntries(list: VarLeaderboardEntry[]) {
  return list
    .slice()
    .sort(
      (a, b) =>
        b.total_score - a.total_score ||
        b.accuracy_pct - a.accuracy_pct ||
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
}

export function rankTitle(score: number, max = 1200): { title: string; tone: string; blurb: string } {
  const pct = max > 0 ? score / max : 0;
  if (pct >= 0.83)
    return { title: 'PGMOL Elite', tone: 'from-yellow-300 via-amber-400 to-yellow-500 text-zinc-950', blurb: 'Hired on the spot. Report to Stockley Park at 6am.' };
  if (pct >= 0.66)
    return { title: 'Stockley Park Pedant', tone: 'from-purple-500 via-fuchsia-500 to-purple-600 text-white', blurb: 'You measure armpits for fun. The committee approves.' };
  if (pct >= 0.42)
    return { title: 'Armchair Pundit', tone: 'from-emerald-400 via-emerald-500 to-teal-500 text-zinc-950', blurb: 'Loud on the sofa, mostly right. Mostly.' };
  return { title: 'Sunday League Chaos', tone: 'from-red-500 via-orange-500 to-red-600 text-white', blurb: 'Three pints deep and flagging everything. Iconic.' };
}

const MEDAL = ['🥇', '🥈', '🥉'];
const MEDAL_RING = [
  'border-yellow-400/70 bg-yellow-400/10',
  'border-zinc-300/60 bg-zinc-300/10',
  'border-amber-700/70 bg-amber-700/15',
];

export default function LeaderboardView({ run, onPlayAgain, onUpload, onShareQr }: LeaderboardViewProps) {
  const [entries, setEntries] = useState<VarLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [myEntry, setMyEntry] = useState<VarLeaderboardEntry | null>(null);
  const [submitState, setSubmitState] = useState<'idle' | 'posting' | 'posted' | 'offline' | 'error'>('idle');
  const [live, setLive] = useState(false);
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());

  const merge = (rows: VarLeaderboardEntry[]) =>
    setEntries((prev) => {
      const map = new Map(prev.map((e) => [e.id, e]));
      for (const r of rows) map.set(r.id, r);
      return sortEntries([...map.values()]);
    });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    fetchLeaderboard(TOP_N)
      .then((rows) => !cancelled && merge(rows))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Leaderboard unavailable'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const timer = window.setTimeout(() => {
      channel = supabase
        .channel('var-leaderboard-live')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'var_leaderboard' }, (payload) => {
          const row = payload.new as VarLeaderboardEntry;
          merge([row]);
          setFreshIds((prev) => new Set(prev).add(row.id));
        })
        .subscribe((s) => setLive(s === 'SUBSCRIBED'));
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!run) return;
    if (!isSupabaseConfigured) {
      const e = localEntry(run);
      setMyEntry(e);
      merge([e]);
      setSubmitState('offline');
      return;
    }
    let cancelled = false;
    setSubmitState('posting');
    submitOnce(run)
      .then((saved) => {
        if (cancelled) return;
        setMyEntry(saved);
        merge([saved]);
        setSubmitState('posted');
      })
      .catch((err) => {
        console.warn('[armchair-var] leaderboard submit failed', err);
        if (cancelled) return;
        const e = localEntry(run);
        setMyEntry(e);
        merge([e]);
        setSubmitState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [run]);

  const top = useMemo(() => entries.slice(0, TOP_N), [entries]);
  const myRank = myEntry ? entries.findIndex((e) => e.id === myEntry.id) + 1 : 0;
  const inTop = myEntry ? top.some((e) => e.id === myEntry.id) : false;
  const rank = run ? rankTitle(run.totalScore, run.maxScore) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {run && rank && (
        <section className="animate-fade-up relative overflow-hidden rounded-2xl border border-emerald-400/50 bg-zinc-950 p-4 shadow-[0_0_50px_rgba(16,185,129,0.2)] sm:p-6">
          <div className="pointer-events-none absolute inset-0 broadcast-grid opacity-60" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-purple-600/25 blur-3xl" />
          <div className="relative">
            <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-400">
              Stockley Park performance card · {run.playerName || 'Armchair Ref'}
            </p>
            <div className={`font-broadcast animate-pop-in mt-2 inline-block rounded-lg bg-gradient-to-r px-3 py-1 text-3xl font-extrabold uppercase italic sm:text-5xl ${rank.tone}`}>
              {rank.title}
            </div>
            <p className="mt-1.5 text-sm text-zinc-400">{rank.blurb}</p>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              <Stat label="Calls matched" value={`${run.correctCalls} / ${run.totalCalls}`} accent="text-emerald-300" />
              <Stat label="Line accuracy" value={`${run.accuracyPct}%`} accent="text-purple-300" />
              <Stat label="Total score" value={`${run.totalScore}`} sub={`/ ${run.maxScore}`} accent="text-yellow-300" />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {run.rounds.map((r) => (
                <span
                  key={r.rulingId}
                  className={`font-telemetry rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    r.agreed ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                  }`}
                  title={r.title}
                >
                  #{r.order} {r.userCall === 'offside' ? '🔴' : '🔵'} {r.points}
                </span>
              ))}
            </div>
            <p className="font-telemetry mt-3 text-[10px] uppercase tracking-wider text-zinc-500">
              {submitState === 'posting' && 'Posting your shift to the leaderboard…'}
              {submitState === 'posted' && (myRank ? `✓ Posted · you're #${myRank} in the room` : '✓ Posted to the leaderboard')}
              {submitState === 'offline' && 'Offline mode · score kept on this device'}
              {submitState === 'error' && '⚠ Could not post to Supabase · showing your score locally'}
            </p>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-zinc-800 bg-zinc-950/85">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <h2 className="font-broadcast flex items-center gap-2 text-2xl font-extrabold uppercase italic text-white sm:text-3xl">
            <Trophy className="h-6 w-6 text-yellow-400" /> Mini <span className="text-purple-400">Leaderboard</span>
          </h2>
          <span
            className={`font-telemetry flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              live ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-500'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${live ? 'animate-blink bg-emerald-400' : 'bg-zinc-600'}`} />
            {live ? 'Live' : isSupabaseConfigured ? 'Connecting' : 'Offline'}
          </span>
        </div>

        {loading && top.length === 0 ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-zinc-900" />
            ))}
          </div>
        ) : top.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-broadcast text-2xl font-bold uppercase italic text-zinc-300">No refs on the board yet</p>
            <p className="mt-1 text-sm text-zinc-500">{error ?? 'Finish a 6-call VAR Shift to claim the top spot.'}</p>
          </div>
        ) : (
          <ol className="divide-y divide-zinc-900">
            <li className="font-telemetry hidden grid-cols-[3rem_1fr_9rem_5rem_5rem_5rem] gap-2 px-4 py-2 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600 sm:grid">
              <span>#</span>
              <span>Referee</span>
              <span>Commentator</span>
              <span className="text-right">Calls</span>
              <span className="text-right">Acc.</span>
              <span className="text-right">Score</span>
            </li>
            {top.map((e, i) => (
              <Row key={e.id} entry={e} rank={i + 1} mine={e.id === myEntry?.id} fresh={freshIds.has(e.id)} />
            ))}
            {myEntry && !inTop && myRank > 0 && <Row entry={myEntry} rank={myRank} mine fresh={false} />}
          </ol>
        )}
      </section>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={onPlayAgain}
          className="font-broadcast animate-cta-glow flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-500 to-purple-600 px-4 py-3 text-xl font-extrabold uppercase italic text-white transition active:scale-[0.98]"
        >
          <RotateCcw className="h-5 w-5" /> Play again
        </button>
        <button
          type="button"
          onClick={onUpload}
          className="font-broadcast flex items-center justify-center gap-2 rounded-xl border-2 border-purple-500/60 bg-purple-500/10 px-4 py-3 text-xl font-extrabold uppercase italic text-purple-100 transition hover:bg-purple-500/20 active:scale-[0.98]"
        >
          <ImagePlus className="h-5 w-5" /> Upload your own incident
        </button>
        <button
          type="button"
          onClick={onShareQr}
          className="font-broadcast flex items-center justify-center gap-2 rounded-xl border-2 border-red-500/60 bg-red-500/10 px-4 py-3 text-xl font-extrabold uppercase italic text-red-100 transition hover:bg-red-500/20 active:scale-[0.98]"
        >
          <QrCode className="h-5 w-5" /> Challenge the room (QR)
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent: string }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 sm:p-3">
      <span className="font-telemetry block text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">{label}</span>
      <span className={`font-broadcast block text-3xl font-extrabold leading-none sm:text-4xl ${accent}`}>
        {value}
        {sub && <span className="ml-1 text-base text-zinc-500">{sub}</span>}
      </span>
    </div>
  );
}

function Row({ entry, rank, mine, fresh }: { entry: VarLeaderboardEntry; rank: number; mine: boolean; fresh: boolean }) {
  const persona = REFEREE_PERSONAS.find((p) => p.id === entry.referee_persona);
  return (
    <li
      className={`grid grid-cols-[2.5rem_1fr_auto] items-center gap-2 px-4 py-2.5 sm:grid-cols-[3rem_1fr_9rem_5rem_5rem_5rem] ${
        mine
          ? 'bg-emerald-500/15 shadow-[inset_3px_0_0_#10b981,0_0_24px_rgba(16,185,129,0.15)]'
          : fresh
            ? 'animate-fade-up bg-purple-500/10'
            : ''
      }`}
    >
      <span
        className={`font-broadcast grid h-8 w-8 place-items-center rounded-md border text-lg font-extrabold ${
          rank <= 3 ? MEDAL_RING[rank - 1] : 'border-zinc-800 text-zinc-500'
        }`}
      >
        {rank <= 3 ? MEDAL[rank - 1] : rank}
      </span>
      <span className="min-w-0">
        <span className={`font-broadcast block truncate text-lg font-bold uppercase leading-tight ${mine ? 'text-emerald-200' : 'text-white'}`}>
          {entry.player_name}
          {mine && <span className="font-telemetry ml-2 rounded bg-emerald-500 px-1 text-[9px] text-zinc-950">YOU</span>}
        </span>
        <span className="font-telemetry block text-[10px] uppercase tracking-wider text-zinc-500 sm:hidden">
          {persona ? `${PERSONA_EMOJI[persona.id]} ${persona.shortLabel}` : ''} · {entry.correct_calls}/{entry.total_calls} · {entry.accuracy_pct}%
        </span>
      </span>
      <span className="hidden sm:block">
        {persona ? (
          <span className={`font-telemetry inline-block truncate rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${persona.accentClass}`}>
            {PERSONA_EMOJI[persona.id]} {persona.shortLabel}
          </span>
        ) : (
          <span className="font-telemetry text-[10px] uppercase text-zinc-600">{entry.referee_persona}</span>
        )}
      </span>
      <span className="font-telemetry hidden text-right text-sm font-bold text-zinc-300 sm:block">
        {entry.correct_calls}/{entry.total_calls}
      </span>
      <span className="font-telemetry hidden text-right text-sm font-bold text-purple-300 sm:block">{entry.accuracy_pct}%</span>
      <span className={`font-broadcast text-right text-2xl font-extrabold leading-none ${rank === 1 ? 'text-yellow-300' : 'text-emerald-300'}`}>
        {entry.total_score}
      </span>
    </li>
  );
}
