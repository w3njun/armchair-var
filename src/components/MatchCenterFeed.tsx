import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchCrowdLines, fetchVarRulings, isSupabaseConfigured, supabase, voteVarRuling } from '../lib/supabase';
import { isRiotImminent, type VarLineSubmission, type VarRuling, type VoteType } from '../types/var';
import RulingCard from './RulingCard';

type SortMode = 'latest' | 'controversial';
type RealtimeStatus = 'connecting' | 'live' | 'offline' | 'unconfigured';

export interface MatchCenterFeedHandle {
  upsertRuling(ruling: VarRuling): void;
}

interface MatchCenterFeedProps {
  highlightedId?: string | null;
}

function byLatest(a: VarRuling, b: VarRuling) {
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

function byControversy(a: VarRuling, b: VarRuling) {
  const riotDiff = Number(isRiotImminent(b)) - Number(isRiotImminent(a));
  if (riotDiff) return riotDiff;
  const robDiff = b.votes_robbery - a.votes_robbery;
  if (robDiff) return robDiff;
  const totalDiff = b.votes_robbery + b.votes_fair - (a.votes_robbery + a.votes_fair);
  if (totalDiff) return totalDiff;
  return byLatest(a, b);
}

type CrowdLinesMap = Record<string, VarLineSubmission[]>;

const NO_SUBMISSIONS: VarLineSubmission[] = [];

function addSubmissions(map: CrowdLinesMap, incoming: VarLineSubmission[]): CrowdLinesMap {
  let next: CrowdLinesMap | null = null;
  for (const sub of incoming) {
    if (!sub?.id || !sub.ruling_id) continue;
    const src = (next ?? map)[sub.ruling_id] ?? NO_SUBMISSIONS;
    if (src.some((s) => s.id === sub.id)) continue;
    if (!next) next = { ...map };
    next[sub.ruling_id] = [sub, ...src];
  }
  return next ?? map;
}

function mergeRuling(list: VarRuling[], incoming: VarRuling): VarRuling[] {
  const idx = list.findIndex((r) => r.id === incoming.id);
  if (idx === -1) return [incoming, ...list];
  const next = list.slice();
  next[idx] = { ...list[idx], ...incoming };
  return next;
}

const MatchCenterFeed = forwardRef<MatchCenterFeedHandle, MatchCenterFeedProps>(function MatchCenterFeed(
  { highlightedId },
  ref
) {
  const [rulings, setRulings] = useState<VarRuling[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<RealtimeStatus>(isSupabaseConfigured ? 'connecting' : 'unconfigured');
  const [sort, setSort] = useState<SortMode>('latest');
  const [now, setNow] = useState(() => Date.now());
  const [crowdLines, setCrowdLines] = useState<CrowdLinesMap>({});

  const addCrowdLines = useCallback((incoming: VarLineSubmission[]) => {
    setCrowdLines((prev) => addSubmissions(prev, incoming));
  }, []);
  const handleLinesSubmitted = useCallback((sub: VarLineSubmission) => addCrowdLines([sub]), [addCrowdLines]);

  const upsert = useCallback((incoming: VarRuling) => {
    if (!incoming?.id) return;
    setRulings((prev) => mergeRuling(prev, incoming));
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      upsertRuling: (ruling: VarRuling) => {
        setSort('latest');
        upsert(ruling);
      },
    }),
    [upsert]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, lines] = await Promise.all([
        fetchVarRulings(40),
        fetchCrowdLines().catch((err) => {
          console.warn('[armchair-var] crowd lines unavailable', err);
          return [] as VarLineSubmission[];
        }),
      ]);
      // Oldest first so each ruling's list ends up newest-first after prepend-merge
      addCrowdLines(lines.slice().reverse());
      // Merge so rulings that arrived via Realtime / submit during the fetch aren't lost
      setRulings((prev) => {
        let merged = data;
        for (const r of prev) merged = mergeRuling(merged, r);
        return merged;
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load the Match Center.');
    } finally {
      setLoading(false);
    }
  }, [addCrowdLines]);

  useEffect(() => {
    void load();
  }, [load]);

  // Realtime subscription. Creation is deferred a tick so React StrictMode's
  // mount → unmount → mount doesn't collide with the async channel teardown.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const timer = window.setTimeout(() => {
      channel = supabase
        .channel('var-rulings-live')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'var_rulings' }, (payload) => {
          upsert(payload.new as VarRuling);
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'var_rulings' }, (payload) => {
          upsert(payload.new as VarRuling);
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'var_line_submissions' }, (payload) => {
          addCrowdLines([payload.new as VarLineSubmission]);
        })
        .subscribe((s) => {
          if (s === 'SUBSCRIBED') setStatus('live');
          else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') setStatus('offline');
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [upsert, addCrowdLines]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(t);
  }, []);

  const handleVote = useCallback(async (rulingId: string, voteType: VoteType) => {
    // optimistic bump
    setRulings((prev) =>
      prev.map((r) =>
        r.id === rulingId
          ? {
              ...r,
              votes_robbery: r.votes_robbery + (voteType === 'robbery' ? 1 : 0),
              votes_fair: r.votes_fair + (voteType === 'fair' ? 1 : 0),
            }
          : r
      )
    );
    try {
      const updated = await voteVarRuling(rulingId, voteType);
      if (updated?.id) setRulings((prev) => mergeRuling(prev, updated));
    } catch (err) {
      // rollback
      setRulings((prev) =>
        prev.map((r) =>
          r.id === rulingId
            ? {
                ...r,
                votes_robbery: Math.max(0, r.votes_robbery - (voteType === 'robbery' ? 1 : 0)),
                votes_fair: Math.max(0, r.votes_fair - (voteType === 'fair' ? 1 : 0)),
              }
            : r
        )
      );
      throw err;
    }
  }, []);

  const sorted = useMemo(
    () => rulings.slice().sort(sort === 'latest' ? byLatest : byControversy),
    [rulings, sort]
  );

  const stats = useMemo(() => {
    let riots = 0;
    let votes = 0;
    for (const r of rulings) {
      if (isRiotImminent(r)) riots++;
      votes += r.votes_robbery + r.votes_fair;
    }
    let lines = 0;
    for (const r of rulings) lines += crowdLines[r.id]?.length ?? 0;
    return { total: rulings.length, riots, votes, lines };
  }, [rulings, crowdLines]);

  return (
    <section aria-label="Live Match Center">
      {/* Header strip */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="font-broadcast text-2xl font-extrabold uppercase italic leading-none text-white sm:text-3xl">
          Live <span className="text-emerald-400">Match Center</span>
        </h2>
        <p className="font-telemetry order-last w-full text-[11px] uppercase tracking-wider text-zinc-400">
          ✍️ Drag your own offside lines on any photo below · lock in · see if the crowd agrees
        </p>
        <span
          className={`font-telemetry flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
            status === 'live'
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
              : status === 'connecting'
                ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                : 'border-zinc-700 bg-zinc-900 text-zinc-400'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              status === 'live'
                ? 'animate-ticker-pulse bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                : status === 'connecting'
                  ? 'animate-pulse bg-amber-400'
                  : 'bg-zinc-600'
            }`}
          />
          {status === 'live'
            ? 'Realtime live'
            : status === 'connecting'
              ? 'Connecting...'
              : status === 'offline'
                ? 'Realtime offline'
                : 'Demo // No Supabase'}
        </span>
      </div>

      {/* Stats */}
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: 'Incidents', value: stats.total, cls: 'text-white' },
          { label: 'Lines drawn', value: stats.lines, cls: 'text-cyan-300' },
          { label: 'Rage votes', value: stats.votes, cls: 'text-emerald-300' },
          { label: 'Active riots', value: stats.riots, cls: stats.riots > 0 ? 'text-red-400' : 'text-white' },
        ].map((s) => (
          <div key={s.label} className="rounded-md border border-zinc-800 bg-zinc-900/60 px-3 py-2">
            <div className={`font-broadcast text-2xl font-extrabold leading-none tabular-nums sm:text-3xl ${s.cls}`}>
              {s.value}
            </div>
            <div className="font-telemetry mt-1 text-[9px] uppercase tracking-[0.18em] text-zinc-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Sort */}
      <div className="mb-3 flex items-center gap-1.5">
        {(
          [
            ['latest', 'Latest'],
            ['controversial', 'Most controversial'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSort(id)}
            aria-pressed={sort === id}
            className={`font-telemetry rounded-md border px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition active:scale-95 ${
              sort === id
                ? 'border-purple-500/70 bg-purple-500/20 text-purple-100'
                : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void load()}
          className="ml-auto grid h-8 w-8 place-items-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-500 transition hover:text-zinc-200 active:scale-95"
          aria-label="Refresh feed"
          title="Refresh feed"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loadError && (
        <div className="mb-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          📡 Feed interrupted: {loadError}
        </div>
      )}

      {!isSupabaseConfigured && (
        <div className="mb-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          Supabase isn't configured (missing <code className="font-telemetry">VITE_SUPABASE_URL</code> /{' '}
          <code className="font-telemetry">VITE_SUPABASE_ANON_KEY</code>). The booth still works for drawing, but rulings
          can't be summoned.
        </div>
      )}

      {loading && rulings.length === 0 ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/60">
              <div className="aspect-video animate-pulse bg-zinc-800/60" />
              <div className="space-y-2 p-4">
                <div className="h-3 w-1/3 animate-pulse rounded bg-zinc-800" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-700 bg-zinc-900/40 px-4 py-10 text-center">
          <p className="font-broadcast text-2xl font-extrabold uppercase italic text-zinc-300">No incidents reviewed yet</p>
          <p className="mt-1 text-sm text-zinc-500">Upload a photo and send it to Stockley Park — the crowd is waiting to draw on it.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((r) => (
            <RulingCard
              key={r.id}
              ruling={r}
              onVote={handleVote}
              submissions={crowdLines[r.id] ?? NO_SUBMISSIONS}
              onLinesSubmitted={handleLinesSubmitted}
              now={now}
              highlighted={r.id === highlightedId}
            />
          ))}
        </div>
      )}
    </section>
  );
});

export default MatchCenterFeed;
