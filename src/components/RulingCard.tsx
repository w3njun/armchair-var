import { useEffect, useState } from 'react';
import { REFEREE_PERSONAS, isRiotImminent, type VarRuling, type VoteType } from '../types/var';

const VOTE_STORAGE_PREFIX = 'armchair-var:vote:';

export function getStoredVote(rulingId: string): VoteType | null {
  try {
    const v = window.localStorage.getItem(VOTE_STORAGE_PREFIX + rulingId);
    return v === 'robbery' || v === 'fair' ? v : null;
  } catch {
    return null;
  }
}

function storeVote(rulingId: string, vote: VoteType | null) {
  try {
    if (vote) window.localStorage.setItem(VOTE_STORAGE_PREFIX + rulingId, vote);
    else window.localStorage.removeItem(VOTE_STORAGE_PREFIX + rulingId);
  } catch {
    /* noop */
  }
}

type Tone = 'red' | 'green' | 'amber' | 'purple';

export function verdictTone(verdict: string): Tone {
  const v = verdict.toUpperCase();
  if (/NO GOAL|OFFSIDE|RED CARD|DISALLOWED|SENT OFF|NO PENALTY|OVERTURNED|ROBBED/.test(v)) return 'red';
  if (/PENALTY|YELLOW|BOOKING|CAUTION|RETAKE|SPOT KICK/.test(v)) return 'amber';
  if (/GOAL|PLAY ON|FAIR|ONSIDE|LEGAL|ALLOWED|STANDS|CLEAN/.test(v)) return 'green';
  return 'purple';
}

const TONE_STAMP: Record<Tone, string> = {
  red: 'bg-red-600 text-white shadow-[0_0_30px_rgba(220,38,38,0.65)] border-red-300/60',
  green: 'bg-emerald-500 text-zinc-950 shadow-[0_0_30px_rgba(16,185,129,0.6)] border-emerald-200/60',
  amber: 'bg-amber-400 text-zinc-950 shadow-[0_0_30px_rgba(251,191,36,0.55)] border-amber-100/60',
  purple: 'bg-purple-600 text-white shadow-[0_0_30px_rgba(168,85,247,0.6)] border-purple-200/60',
};

const TONE_BORDER: Record<Tone, string> = {
  red: 'border-l-red-500',
  green: 'border-l-emerald-500',
  amber: 'border-l-amber-400',
  purple: 'border-l-purple-500',
};

export function relativeTime(iso: string, now: number): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 45) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

interface RulingCardProps {
  ruling: VarRuling;
  onVote: (rulingId: string, voteType: VoteType) => Promise<void>;
  now: number;
  highlighted?: boolean;
}

export default function RulingCard({ ruling, onVote, now, highlighted = false }: RulingCardProps) {
  const [myVote, setMyVote] = useState<VoteType | null>(() => getStoredVote(ruling.id));
  const [pending, setPending] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setMyVote(getStoredVote(ruling.id));
  }, [ruling.id]);

  useEffect(() => {
    if (!voteError) return;
    const t = window.setTimeout(() => setVoteError(null), 4000);
    return () => window.clearTimeout(t);
  }, [voteError]);

  const robbery = Math.max(0, ruling.votes_robbery || 0);
  const fair = Math.max(0, ruling.votes_fair || 0);
  const total = robbery + fair;
  const robberyPct = total > 0 ? Math.round((robbery / total) * 100) : 50;
  const fairPct = total > 0 ? 100 - robberyPct : 50;
  const riot = isRiotImminent({ votes_robbery: robbery, votes_fair: fair });
  const tone = verdictTone(ruling.verdict || '');
  const persona = REFEREE_PERSONAS.find((p) => p.id === ruling.persona);
  const rant = ruling.conspiracy_rant?.trim();

  const handleVote = async (type: VoteType) => {
    if (myVote || pending) return;
    setPending(true);
    setVoteError(null);
    setMyVote(type);
    storeVote(ruling.id, type);
    try {
      await onVote(ruling.id, type);
    } catch (err) {
      setMyVote(null);
      storeVote(ruling.id, null);
      setVoteError(err instanceof Error ? err.message : 'Vote failed. Try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <article
      id={`ruling-${ruling.id}`}
      className={`scroll-mt-24 overflow-hidden rounded-lg border border-l-4 bg-zinc-900/70 transition-shadow duration-500 ${
        TONE_BORDER[tone]
      } ${
        highlighted
          ? 'border-purple-500/80 shadow-[0_0_0_2px_rgba(168,85,247,0.6),0_0_40px_rgba(168,85,247,0.35)]'
          : riot
            ? 'border-red-500/60 shadow-[0_0_24px_rgba(239,68,68,0.25)]'
            : 'border-zinc-800'
      }`}
    >
      {/* Frame */}
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {!imgFailed && ruling.image_url ? (
          <img
            src={ruling.image_url}
            alt={`VAR frame: ${ruling.verdict}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="grid h-full w-full place-items-center broadcast-grid font-telemetry text-xs uppercase tracking-widest text-zinc-600">
            Feed lost // camera 04
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

        {highlighted && (
          <span className="font-telemetry absolute left-3 top-3 rounded-sm bg-purple-600 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_0_14px_rgba(168,85,247,0.8)]">
            ★ Your incident
          </span>
        )}

        {riot && (
          <span className="animate-riot-flash font-broadcast absolute right-3 top-3 rounded-sm border border-red-200/70 bg-red-600 px-2.5 py-1 text-base font-extrabold uppercase tracking-wide text-white sm:text-lg">
            ⚠️ Riot imminent
          </span>
        )}

        <div className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3 sm:pb-4">
          <div
            className={`font-broadcast max-w-full -rotate-2 truncate border-2 px-4 py-1 text-3xl font-extrabold uppercase italic leading-tight tracking-wide sm:text-5xl ${TONE_STAMP[tone]}`}
          >
            {ruling.verdict || 'DECISION PENDING'}
          </div>
        </div>
      </div>

      <div className="space-y-3 p-3 sm:p-4">
        {/* Telemetry pills */}
        <div className="flex flex-wrap gap-1.5">
          {ruling.millimeter_measurement && (
            <span className="font-telemetry rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
              📏 {ruling.millimeter_measurement}
            </span>
          )}
          <span
            className={`font-telemetry rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${
              persona?.accentClass ?? 'border-zinc-700 bg-zinc-800 text-zinc-300'
            }`}
          >
            {persona?.shortLabel ?? String(ruling.persona).replace(/_/g, ' ')}
          </span>
          {ruling.team_name && (
            <span className="font-telemetry rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[11px] font-bold uppercase text-zinc-200">
              ⚽ {ruling.team_name}
            </span>
          )}
          <span className="font-telemetry ml-auto rounded border border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-500">
            {relativeTime(ruling.created_at, now)}
          </span>
        </div>

        {/* Explanation */}
        {ruling.official_explanation && (
          <blockquote className="border-l-2 border-purple-500 pl-3 text-sm leading-relaxed text-zinc-200">
            <span className="font-telemetry mb-1 block text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400">
              Official PGMOL statement
            </span>
            {ruling.official_explanation}
          </blockquote>
        )}

        {/* Conspiracy dossier */}
        {rant && (
          <div className="relative overflow-hidden rounded-md border border-amber-500/50 bg-gradient-to-br from-red-950/80 via-zinc-950 to-amber-950/50 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-broadcast text-sm font-extrabold uppercase tracking-wider text-amber-300">
                🗂️ Classified PGMOL Conspiracy Dossier
              </span>
              <span className="font-telemetry -rotate-3 rounded-sm border border-red-500 px-1.5 text-[9px] font-bold uppercase text-red-400">
                Top secret // eyes only
              </span>
            </div>
            <p className="font-telemetry text-[12px] leading-relaxed text-amber-100/90">{rant}</p>
            <div className="mt-2 flex gap-1.5" aria-hidden="true">
              <span className="h-2 w-16 bg-zinc-950" />
              <span className="h-2 w-8 bg-zinc-950" />
              <span className="h-2 w-20 bg-zinc-950" />
            </div>
          </div>
        )}

        {/* Rage meter */}
        <div>
          <div className="mb-1 flex items-center justify-between font-telemetry text-[11px] font-bold uppercase">
            <span className="text-rose-400">Robbery {total > 0 ? `${robberyPct}%` : '—'}</span>
            <span className="text-zinc-500">
              Rage meter · {total} vote{total === 1 ? '' : 's'}
            </span>
            <span className="text-emerald-400">{total > 0 ? `${fairPct}%` : '—'} Fair</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full transition-[width] duration-700 ease-out ${
                total > 0 ? 'bg-gradient-to-r from-red-600 to-rose-500' : 'bg-zinc-700'
              } ${riot ? 'animate-pulse' : ''}`}
              style={{ width: `${robberyPct}%` }}
            />
            <div
              className={`h-full transition-[width] duration-700 ease-out ${
                total > 0 ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-zinc-700/60'
              }`}
              style={{ width: `${fairPct}%` }}
            />
          </div>
        </div>

        {/* Vote buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleVote('robbery')}
            disabled={Boolean(myVote) || pending}
            className={`font-broadcast rounded-md border-2 px-2 py-3 text-base font-extrabold uppercase tracking-wide transition active:scale-[0.97] sm:text-lg ${
              myVote === 'robbery'
                ? 'border-rose-400 bg-rose-600 text-white shadow-[0_0_20px_rgba(244,63,94,0.5)]'
                : myVote
                  ? 'border-zinc-800 bg-zinc-900 text-zinc-600'
                  : 'border-rose-500/60 bg-rose-500/10 text-rose-200 hover:bg-rose-500/25'
            }`}
          >
            🤬 Absolute Robbery ({robbery})
          </button>
          <button
            type="button"
            onClick={() => void handleVote('fair')}
            disabled={Boolean(myVote) || pending}
            className={`font-broadcast rounded-md border-2 px-2 py-3 text-base font-extrabold uppercase tracking-wide transition active:scale-[0.97] sm:text-lg ${
              myVote === 'fair'
                ? 'border-emerald-300 bg-emerald-500 text-zinc-950 shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                : myVote
                  ? 'border-zinc-800 bg-zinc-900 text-zinc-600'
                  : 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/25'
            }`}
          >
            ✅ Fair Call ({fair})
          </button>
        </div>
        {myVote && !voteError && (
          <p className="font-telemetry text-center text-[10px] uppercase tracking-widest text-zinc-500">
            ✓ Your call logged: {myVote === 'robbery' ? 'Absolute Robbery' : 'Fair Call'}
          </p>
        )}
        {voteError && (
          <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-center text-xs text-red-300">
            {voteError}
          </p>
        )}
      </div>
    </article>
  );
}
