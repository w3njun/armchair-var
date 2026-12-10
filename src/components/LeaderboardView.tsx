import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clapperboard, QrCode, RefreshCw, RotateCcw } from 'lucide-react';
import { fetchLeaderboard, isSupabaseConfigured, submitLeaderboardScore, supabase } from '../lib/supabase';
import { REFEREE_PERSONAS, type VarLeaderboardEntry } from '../types/var';
import RefereeAvatar from './RefereeAvatar';
import SpritePlayer from './SpritePlayer';
import type { ShiftRunSummary } from './ScenarioShift';

interface LeaderboardViewProps {
  run: ShiftRunSummary | null;
  onPlayAgain: () => void;
  onUpload: () => void;
  onShareQr: () => void;
}

type Filter = 'all' | 'humans' | 'bots';
type SubmitState = 'idle' | 'posting' | 'posted' | 'offline' | 'error';

const TOP_N = 15;
const FETCH_N = 60;

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'humans', label: 'Humans' },
  { id: 'bots', label: 'Bots' },
];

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
    // Failed saves are forgotten so "Retry save" issues a fresh insert.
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
    is_bot: false,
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
  if (pct >= 0.83) return { title: 'PGMOL Elite', tone: 'bg-[#00ff85] text-[#07090e]', blurb: 'Hired on the spot. Report to Stockley Park at 6am.' };
  if (pct >= 0.66) return { title: 'Stockley Park Pedant', tone: 'bg-[#04f5ff] text-[#07090e]', blurb: 'You measure armpits for fun. The committee approves.' };
  if (pct >= 0.42) return { title: 'Armchair Pundit', tone: 'bg-white text-[#07090e]', blurb: 'Loud on the sofa, mostly right. Mostly.' };
  return { title: 'Sunday League Chaos', tone: 'bg-[#ff2882] text-white', blurb: 'Three pints deep and flagging everything. Iconic.' };
}

export default function LeaderboardView({ run, onPlayAgain, onUpload, onShareQr }: LeaderboardViewProps) {
  const [entries, setEntries] = useState<VarLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [myEntry, setMyEntry] = useState<VarLeaderboardEntry | null>(null);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [live, setLive] = useState(false);
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>('all');

  const merge = (rows: VarLeaderboardEntry[], dropIds: string[] = []) =>
    setEntries((prev) => {
      const map = new Map(prev.map((e) => [e.id, e]));
      for (const id of dropIds) map.delete(id);
      for (const r of rows) map.set(r.id, r);
      return sortEntries([...map.values()]);
    });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    fetchLeaderboard(FETCH_N)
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
    const local = localEntry(run);
    if (!isSupabaseConfigured) {
      setMyEntry(local);
      merge([local]);
      setSubmitState('offline');
      return;
    }
    let cancelled = false;
    setSubmitState('posting');
    setSaveError(null);
    submitOnce(run)
      .then((saved) => {
        if (cancelled) return;
        setMyEntry(saved);
        merge([saved], [local.id]);
        setSubmitState('posted');
      })
      .catch((err) => {
        console.warn('[armchair-var] leaderboard submit failed', err);
        if (cancelled) return;
        setMyEntry(local);
        merge([local]);
        setSaveError(err instanceof Error ? err.message : 'Unknown error');
        setSubmitState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [run, retryNonce]);

  const filtered = useMemo(
    () =>
      entries.filter((e) => (filter === 'all' ? true : filter === 'bots' ? e.is_bot === true : !e.is_bot)),
    [entries, filter]
  );
  const top = filtered.slice(0, TOP_N);
  const myRank = myEntry ? filtered.findIndex((e) => e.id === myEntry.id) + 1 : 0;
  const inTop = myEntry ? top.some((e) => e.id === myEntry.id) : false;
  const rank = run ? rankTitle(run.totalScore, run.maxScore) : null;
  const [displayScore, setDisplayScore] = useState(run?.totalScore ?? 0);

  useEffect(() => {
    if (!run) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplayScore(run.totalScore);
      return;
    }
    const target = run.totalScore;
    const start = performance.now();
    const duration = 900;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(target * eased));
      if (t < 1) raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [run]);

  const rankSprite = run
    ? run.totalScore / Math.max(1, run.maxScore) >= 0.66
      ? { src: '/art/sprite-var-signal.jpg', tag: 'ELITE VAR', alt: 'Stop-motion referee drawing VAR box' }
      : run.totalScore / Math.max(1, run.maxScore) >= 0.42
        ? { src: '/art/sprite-flag-whip.jpg', tag: 'LINO CALL', alt: 'Stop-motion linesman raising offside flag' }
        : { src: '/art/sprite-riot-meltdown.jpg', tag: 'CHAOS!', alt: 'Stop-motion pundit VAR meltdown' }
    : null;
  const counts = useMemo(() => {
    const bots = entries.filter((e) => e.is_bot === true).length;
    return { all: entries.length, bots, humans: entries.length - bots };
  }, [entries]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {run && rank && (
        <section className="animate-fade-up relative overflow-hidden border border-white/10 bg-[#0b0d14]">
          <div className="pl-rule h-[3px] w-full" />
          <div className="flex items-stretch">
            <span className="clip-slant font-telemetry flex items-center bg-[#37003c] py-1 pl-3 pr-6 text-[10px] font-bold uppercase tracking-[0.22em] text-white">
              Full time
            </span>
            <span className="font-telemetry -ml-2 flex min-w-0 items-center truncate py-1 pl-4 pr-3 text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">
              Stockley Park performance card · <span className="ml-1 text-white">{run.playerName || 'Armchair Ref'}</span>
            </span>
          </div>
          <div className="relative p-4 sm:p-5">
            <span
              aria-hidden="true"
              className="animate-foil-glint pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent"
            />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className={`clip-slant font-broadcast animate-stamp-slam inline-block py-1 pl-3 pr-8 text-3xl font-extrabold uppercase leading-none sm:text-5xl ${rank.tone}`}>
                  {rank.title}
                </div>
                <p className="mt-2 text-sm text-zinc-400">{rank.blurb}</p>
              </div>
              {rankSprite && (
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border-2 border-white/15 bg-black shadow-[0_0_30px_rgba(0,255,133,0.2)] sm:h-28 sm:w-28">
                  <SpritePlayer
                    src={rankSprite.src}
                    alt={rankSprite.alt}
                    fps={4}
                    holdLast={3}
                    className="h-full w-full"
                  />
                  <span className="font-telemetry pointer-events-none absolute bottom-1 inset-x-1 rounded bg-black/80 py-0.5 text-center text-[8px] font-bold uppercase tracking-wider text-[#00ff85]">
                    {rankSprite.tag}
                  </span>
                </div>
              )}
            </div>
            <div className="mt-4 grid grid-cols-3 border border-white/10">
              <Stat label="Calls matched" value={`${run.correctCalls} / ${run.totalCalls}`} accent="text-white" />
              <Stat label="Line accuracy" value={`${run.accuracyPct}%`} accent="text-[#04f5ff]" divider />
              <Stat label="Total score" value={`${displayScore}`} sub={`/ ${run.maxScore}`} accent="text-[#00ff85]" divider />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {run.rounds.map((r) => (
                <span
                  key={r.rulingId}
                  className={`font-telemetry flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    r.agreed ? 'border-[#00ff85]/40 text-[#00ff85]' : 'border-[#ff2882]/40 text-[#ff2882]'
                  }`}
                  title={r.title}
                >
                  R{r.order}
                  <span className={`h-1.5 w-1.5 ${r.userCall === 'offside' ? 'bg-[#ff2882]' : 'bg-[#2f8cff]'}`} aria-hidden="true" />
                  {r.userCall === 'offside' ? 'OFF' : 'ON'} · {r.points}
                </span>
              ))}
            </div>

            <SaveStatus
              state={submitState}
              rank={myRank}
              error={saveError}
              onRetry={() => setRetryNonce((n) => n + 1)}
            />
          </div>
        </section>
      )}

      <section className="border border-white/10 bg-[#0b0d14]/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <h2 className="font-broadcast text-3xl font-extrabold uppercase leading-none tracking-wide text-white">
            League <span className="text-[#00ff85]">table</span>
          </h2>
          <div className="flex items-center gap-2">
            <div className="flex border border-white/15" role="tablist" aria-label="Filter leaderboard">
              {FILTERS.map((f, i) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(f.id)}
                    className={`font-telemetry flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] transition ${
                      i > 0 ? 'border-l border-white/15' : ''
                    } ${active ? 'bg-[#37003c] text-white shadow-[inset_0_-2px_0_#00ff85]' : 'text-zinc-500 hover:text-zinc-200'}`}
                  >
                    {f.label}
                    <span className={active ? 'text-[#00ff85]' : 'text-zinc-600'}>{counts[f.id]}</span>
                  </button>
                );
              })}
            </div>
            <span
              className={`font-telemetry flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                live ? 'bg-[#ff2882] text-white' : 'bg-white/5 text-zinc-500'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${live ? 'animate-blink bg-white' : 'bg-zinc-600'}`} />
              {live ? 'Live' : isSupabaseConfigured ? 'Connecting' : 'Offline'}
            </span>
          </div>
        </div>

        {loading && top.length === 0 ? (
          <div className="space-y-1.5 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-11 animate-pulse bg-white/5" />
            ))}
          </div>
        ) : top.length === 0 ? (
          <div className="p-8 text-center">
            <p className="font-broadcast text-2xl font-bold uppercase text-zinc-300">
              {filter === 'bots' ? 'No benchmark bots on the table' : 'No refs on the table yet'}
            </p>
            <p className="mt-1 text-sm text-zinc-500">{error ?? 'Finish a VAR shift to claim the top spot.'}</p>
          </div>
        ) : (
          <ol>
            <li className="font-telemetry hidden grid-cols-[3rem_1fr_8rem_4.5rem_4.5rem_5rem] gap-2 border-b border-white/5 px-4 py-2 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600 sm:grid">
              <span>Pos</span>
              <span>VAR Official</span>
              <span>Referee</span>
              <span className="text-right">Calls</span>
              <span className="text-right">Acc.</span>
              <span className="text-right">Pts</span>
            </li>
            {top.map((e, i) => (
              <Row key={e.id} entry={e} rank={i + 1} mine={e.id === myEntry?.id} fresh={freshIds.has(e.id)} />
            ))}
            {myEntry && !inTop && myRank > 0 && <Row entry={myEntry} rank={myRank} mine fresh={false} />}
          </ol>
        )}
      </section>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <button
          type="button"
          onClick={onPlayAgain}
          className="clip-slant font-broadcast group flex items-center justify-between bg-[#00ff85] py-3 pl-4 pr-8 text-2xl font-extrabold uppercase tracking-wide text-[#07090e] transition hover:brightness-105 active:scale-[0.99]"
        >
          <span className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5" strokeWidth={2.75} /> {run ? 'Play another shift' : 'Kick off VAR shift'}
          </span>
          <ArrowRight className="h-6 w-6 transition group-hover:translate-x-1" strokeWidth={2.75} />
        </button>
        <button
          type="button"
          onClick={onShareQr}
          className="font-broadcast flex items-center justify-center gap-2 border border-white/15 bg-white/[0.03] px-4 py-3 text-xl font-bold uppercase tracking-wide text-zinc-200 transition hover:border-white/30 hover:text-white active:scale-[0.99]"
        >
          <QrCode className="h-5 w-5" /> Challenge the room
        </button>
      </div>

      <button
        type="button"
        onClick={onUpload}
        className={`group flex w-full items-stretch overflow-hidden border text-left transition ${
          run ? 'border-[#04f5ff]/30 bg-[#04f5ff]/[0.04] hover:border-[#04f5ff]/60' : 'border-white/10 bg-white/[0.02] hover:border-white/25'
        }`}
      >
        <span className="grid w-12 shrink-0 place-items-center bg-[#37003c] text-white">
          <Clapperboard className="h-5 w-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <span className="font-telemetry text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Got your own controversial clip?</span>
          <span className="font-broadcast flex items-center gap-1.5 text-xl font-bold uppercase tracking-wide text-[#04f5ff]">
            Open Custom AI VAR Booth
            <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
          </span>
        </span>
      </button>
    </div>
  );
}

function SaveStatus({ state, rank, error, onRetry }: { state: SubmitState; rank: number; error: string | null; onRetry: () => void }) {
  if (state === 'idle') return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {state === 'posting' && (
        <span className="font-telemetry flex items-center gap-1.5 border border-white/10 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
          <RefreshCw className="h-3 w-3 animate-spin" /> Saving to table…
        </span>
      )}
      {state === 'posted' && (
        <span className="font-telemetry flex items-center gap-1.5 bg-[#00ff85] px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#07090e]">
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-[#07090e]" /> Live on table{rank ? ` · P${rank}` : ''}
        </span>
      )}
      {state === 'offline' && (
        <span className="font-telemetry border border-white/10 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
          Offline mode · score kept on this device
        </span>
      )}
      {state === 'error' && (
        <>
          <span
            className="font-telemetry border border-[#ff2882]/50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff2882]"
            title={error ?? undefined}
          >
            Save failed · shown locally only
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="font-telemetry flex items-center gap-1.5 bg-[#ff2882] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white transition hover:brightness-110 active:scale-95"
          >
            <RefreshCw className="h-3 w-3" /> Retry save
          </button>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, sub, accent, divider = false }: { label: string; value: string; sub?: string; accent: string; divider?: boolean }) {
  return (
    <div className={`p-2.5 sm:p-3 ${divider ? 'border-l border-white/10' : ''}`}>
      <span className="font-telemetry block text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">{label}</span>
      <span className={`font-broadcast mt-1 block text-3xl font-extrabold leading-none tabular-nums sm:text-4xl ${accent}`}>
        {value}
        {sub && <span className="ml-1 text-base text-zinc-500">{sub}</span>}
      </span>
    </div>
  );
}

function BotTag() {
  return (
    <span className="font-telemetry ml-2 inline-flex shrink-0 items-center border border-amber-400/40 bg-amber-400/10 px-1 py-px align-middle text-[9px] font-bold uppercase tracking-[0.12em] text-amber-300/90">
      Benchmark bot
    </span>
  );
}

function Row({ entry, rank, mine, fresh }: { entry: VarLeaderboardEntry; rank: number; mine: boolean; fresh: boolean }) {
  const persona = REFEREE_PERSONAS.find((p) => p.id === entry.referee_persona);
  const bot = entry.is_bot === true;
  const scoreTone = mine ? 'text-[#00ff85]' : bot ? 'text-zinc-500' : 'text-white';
  return (
    <li
      className={`grid grid-cols-[2.5rem_1fr_auto] items-center gap-2 border-b border-white/5 px-4 py-2.5 last:border-b-0 sm:grid-cols-[3rem_1fr_8rem_4.5rem_4.5rem_5rem] ${
        mine ? 'bg-[#00ff85]/10 shadow-[inset_3px_0_0_#00ff85]' : fresh ? 'animate-fade-up bg-[#04f5ff]/5' : ''
      }`}
    >
      <span
        className={`font-broadcast grid h-8 w-8 place-items-center text-lg font-extrabold tabular-nums ${
          rank === 1 && !bot ? 'bg-[#00ff85] text-[#07090e]' : rank <= 3 ? 'bg-[#37003c] text-white' : 'text-zinc-500'
        }`}
      >
        {rank}
      </span>
      <span className="min-w-0">
        <span className="flex min-w-0 items-center">
          <span
            className={`font-broadcast truncate text-lg font-bold uppercase leading-tight ${
              mine ? 'text-[#00ff85]' : bot ? 'text-zinc-400' : 'text-white'
            }`}
          >
            {entry.player_name}
          </span>
          {bot && <BotTag />}
          {mine && (
            <span className="font-telemetry ml-2 shrink-0 bg-[#00ff85] px-1 py-px text-[9px] font-extrabold text-[#07090e]">YOU</span>
          )}
        </span>
        <span className="font-telemetry block text-[10px] uppercase tracking-wider text-zinc-500 sm:hidden">
          {persona ? persona.shortLabel : entry.referee_persona} · {entry.correct_calls}/{entry.total_calls} · {entry.accuracy_pct}%
        </span>
      </span>
      <span className="font-telemetry hidden items-center gap-1.5 truncate text-[10px] font-bold uppercase tracking-wider text-zinc-400 sm:flex">
        {persona && <RefereeAvatar persona={persona.id} size="xs" active={mine} />}
        <span className="truncate">{persona ? persona.shortLabel : entry.referee_persona}</span>
      </span>
      <span className="font-telemetry hidden text-right text-sm font-bold tabular-nums text-zinc-300 sm:block">
        {entry.correct_calls}/{entry.total_calls}
      </span>
      <span className="font-telemetry hidden text-right text-sm font-bold tabular-nums text-[#04f5ff]/90 sm:block">{entry.accuracy_pct}%</span>
      <span className={`font-broadcast text-right text-2xl font-extrabold leading-none tabular-nums ${scoreTone}`}>{entry.total_score}</span>
    </li>
  );
}
