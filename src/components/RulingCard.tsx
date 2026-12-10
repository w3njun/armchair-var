import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Eye, EyeOff, Lock, RotateCcw, Trash2, Users } from 'lucide-react';
import { playVarBeep, unlockAudio } from '../lib/audio';
import { submitCrowdLines } from '../lib/supabase';
import {
  REFEREE_PERSONAS,
  isRiotImminent,
  type CrowdCall,
  type NormalizedLine,
  type VarLineSubmission,
  type VarRuling,
  type VoteType,
} from '../types/var';
import {
  CROWD_COLOR,
  OFFICIAL_COLOR,
  averageLine,
  drawBoldLine,
  drawGhostLine,
  drawOffsideLine,
  isValidLine,
  lineGapMm,
  normalizeTap,
  stripLine,
  suggestCall,
  toDrawable,
  type Team,
} from './lineArt';
import { PERSONA_EMOJI } from './PersonaSelector';
import RefereeAvatar, { OnAirEqualizer } from './RefereeAvatar';
import SpritePlayer from './SpritePlayer';

/* ------------------------------------------------------------ persistence */

const VOTE_STORAGE_PREFIX = 'armchair-var:vote:';
const LINES_STORAGE_PREFIX = 'armchair-var:lines:';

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

interface MyLines {
  red: NormalizedLine | null;
  blue: NormalizedLine | null;
  call: CrowdCall;
  submissionId: string;
  createdAt: string;
  synced: boolean;
}

interface LinesRecord {
  mine: MyLines | null;
  /** Earlier submissions of ours (before a Redraw) — excluded so we don't count ourselves twice. */
  retired: string[];
}

function readLines(rulingId: string): LinesRecord {
  try {
    const raw = window.localStorage.getItem(LINES_STORAGE_PREFIX + rulingId);
    if (!raw) return { mine: null, retired: [] };
    const parsed = JSON.parse(raw) as Partial<LinesRecord>;
    const m = parsed.mine;
    const mine: MyLines | null =
      m && (m.call === 'offside' || m.call === 'onside') && typeof m.submissionId === 'string'
        ? {
            red: isValidLine(m.red) ? m.red : null,
            blue: isValidLine(m.blue) ? m.blue : null,
            call: m.call,
            submissionId: m.submissionId,
            createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
            synced: Boolean(m.synced),
          }
        : null;
    const retired = Array.isArray(parsed.retired) ? parsed.retired.filter((x) => typeof x === 'string') : [];
    return { mine: mine && (mine.red || mine.blue) ? mine : null, retired };
  } catch {
    return { mine: null, retired: [] };
  }
}

function writeLines(rulingId: string, rec: LinesRecord) {
  try {
    if (!rec.mine && rec.retired.length === 0) window.localStorage.removeItem(LINES_STORAGE_PREFIX + rulingId);
    else window.localStorage.setItem(LINES_STORAGE_PREFIX + rulingId, JSON.stringify(rec));
  } catch {
    /* noop */
  }
}

/* ------------------------------------------------------------------ tones */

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

const CALL_LABEL: Record<CrowdCall, string> = { offside: 'OFFSIDE', onside: 'ONSIDE' };

/* -------------------------------------------------------------- component */

interface RulingCardProps {
  ruling: VarRuling;
  onVote: (rulingId: string, voteType: VoteType) => Promise<void>;
  submissions: VarLineSubmission[];
  onLinesSubmitted: (submission: VarLineSubmission) => void;
  now: number;
  highlighted?: boolean;
}

export default function RulingCard({
  ruling,
  onVote,
  submissions,
  onLinesSubmitted,
  now,
  highlighted = false,
}: RulingCardProps) {
  /* ----- votes (rage meter) */
  const [myVote, setMyVote] = useState<VoteType | null>(() => getStoredVote(ruling.id));
  const [pending, setPending] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);

  /* ----- line challenge */
  const [record, setRecord] = useState<LinesRecord>(() => readLines(ruling.id));
  const mine = record.mine;
  const locked = Boolean(mine);
  const [red, setRed] = useState<NormalizedLine | null>(() => record.mine?.red ?? null);
  const [blue, setBlue] = useState<NormalizedLine | null>(() => record.mine?.blue ?? null);
  const [tool, setTool] = useState<Team>('red');
  const [pickedCall, setPickedCall] = useState<CrowdCall | null>(null);
  const [locking, setLocking] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showCrowd, setShowCrowd] = useState(true);
  const [showOfficial, setShowOfficial] = useState(true);

  /* ----- photo sizing */
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draftRef = useRef<{ team: Team; line: NormalizedLine } | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const photoUrl = ruling.clean_image_url || ruling.image_url;

  useEffect(() => {
    if (!voteError) return;
    const t = window.setTimeout(() => setVoteError(null), 4000);
    return () => window.clearTimeout(t);
  }, [voteError]);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const compute = () => {
      const aspect = natural ? natural.h / natural.w : 9 / 16;
      const maxW = el.clientWidth;
      if (!maxW) return;
      const maxH = Math.max(240, window.innerHeight * 0.68);
      let w = maxW;
      let h = w * aspect;
      if (h > maxH) {
        h = maxH;
        w = h / aspect;
      }
      const next = { w: Math.round(w), h: Math.round(h) };
      setBox((prev) => (prev && prev.w === next.w && prev.h === next.h ? prev : next));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    window.addEventListener('resize', compute);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, [natural]);

  /* ----- crowd maths */
  const official = useMemo(() => {
    const o = ruling.official_lines;
    if (!o || (o.call !== 'offside' && o.call !== 'onside')) return null;
    const oRed = isValidLine(o.red) ? o.red : null;
    const oBlue = isValidLine(o.blue) ? o.blue : null;
    return { red: oRed, blue: oBlue, call: o.call, label: o.label?.trim() || 'OFFICIAL VAR LINE' };
  }, [ruling.official_lines]);

  const others = useMemo(() => {
    const retired = new Set(record.retired);
    return submissions.filter((s) => s.id !== mine?.submissionId && !retired.has(s.id));
  }, [submissions, record.retired, mine?.submissionId]);

  const everyone = useMemo<VarLineSubmission[]>(() => {
    if (!mine) return others;
    const me: VarLineSubmission = {
      id: mine.submissionId,
      ruling_id: ruling.id,
      red_line: mine.red,
      blue_line: mine.blue,
      user_call: mine.call,
      created_at: mine.createdAt,
    };
    return [me, ...others];
  }, [mine, others, ruling.id]);

  const crowdAvg = useMemo(
    () => ({
      red: averageLine(everyone.map((s) => s.red_line)),
      blue: averageLine(everyone.map((s) => s.blue_line)),
    }),
    [everyone]
  );

  const total = everyone.length;
  const offsideCount = everyone.filter((s) => s.user_call === 'offside').length;
  const crowdOffsidePct = total > 0 ? Math.round((offsideCount / total) * 100) : 50;
  const agreeCount = mine ? everyone.filter((s) => s.user_call === mine.call).length : 0;
  const agreePct = total > 0 ? Math.round((agreeCount / total) * 100) : 0;

  const suggestion = suggestCall(red, blue);
  const fallbackCall: CrowdCall = !red && blue ? 'onside' : 'offside';
  const effectiveCall: CrowdCall = pickedCall ?? suggestion ?? fallbackCall;
  const isAutoCall = pickedCall === null;

  /* ----- drawing */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !box) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(box.w * dpr);
    const ph = Math.round(box.h * dpr);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = box;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (locked) {
      if (showCrowd) {
        for (const s of others.slice(0, 80)) {
          if (isValidLine(s.red_line)) drawGhostLine(ctx, s.red_line, w, h, CROWD_COLOR.red);
          if (isValidLine(s.blue_line)) drawGhostLine(ctx, s.blue_line, w, h, CROWD_COLOR.blue);
        }
        if (total >= 2) {
          if (crowdAvg.red) drawBoldLine(ctx, crowdAvg.red, w, h, CROWD_COLOR.red, 'CROWD AVG · ATT', { labelAt: 0.08 });
          if (crowdAvg.blue) drawBoldLine(ctx, crowdAvg.blue, w, h, CROWD_COLOR.blue, 'CROWD AVG · DEF', { labelAt: 0.3 });
        }
      }
      if (showOfficial && official) {
        if (official.red)
          drawBoldLine(ctx, official.red, w, h, OFFICIAL_COLOR, `${official.label} · ATT`, { dashed: true, labelAt: 0.9 });
        if (official.blue)
          drawBoldLine(ctx, official.blue, w, h, OFFICIAL_COLOR, `${official.label} · DEF`, { dashed: true, labelAt: 0.68 });
      }
    }

    if (red) drawOffsideLine(ctx, toDrawable(red, 'red'), w, h, { tag: locked ? 'YOU · ATT' : 'ATT' });
    if (blue) drawOffsideLine(ctx, toDrawable(blue, 'blue'), w, h, { tag: locked ? 'YOU · DEF' : 'DEF' });
    const d = draftRef.current;
    if (d) drawOffsideLine(ctx, toDrawable(d.line, d.team), w, h, { draft: true });
  }, [box, locked, showCrowd, showOfficial, others, total, crowdAvg, official, red, blue]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!('fonts' in document)) return;
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) draw();
    });
    return () => {
      cancelled = true;
    };
  }, [draw]);

  /* ----- pointer handling */
  const canDraw = !locked && !locking && !imgFailed && Boolean(natural);

  const toNorm = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || activePointerRef.current !== null) return;
    e.preventDefault();
    unlockAudio();
    activePointerRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    const p = toNorm(e);
    draftRef.current = { team: tool, line: { x1: p.x, y1: p.y, x2: p.x, y2: p.y } };
    draw();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerRef.current !== e.pointerId || !draftRef.current) return;
    e.preventDefault();
    const p = toNorm(e);
    draftRef.current = { ...draftRef.current, line: { ...draftRef.current.line, x2: p.x, y2: p.y } };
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
    const aspect = box ? box.h / box.w : 9 / 16;
    const line = stripLine(normalizeTap(d.line, aspect));
    if (d.team === 'red') {
      setRed(line);
      if (!blue) setTool('blue');
    } else {
      setBlue(line);
      if (!red) setTool('red');
    }
  };

  /* ----- actions */
  const persist = useCallback(
    (next: LinesRecord) => {
      setRecord(next);
      writeLines(ruling.id, next);
    },
    [ruling.id]
  );

  const handleLock = async () => {
    if (locked || locking || (!red && !blue)) return;
    unlockAudio();
    playVarBeep();
    const entry: MyLines = {
      red,
      blue,
      call: effectiveCall,
      submissionId: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      synced: false,
    };
    persist({ ...record, mine: entry });
    setSyncError(null);
    setLocking(true);
    try {
      const saved = await submitCrowdLines({
        rulingId: ruling.id,
        redLine: entry.red,
        blueLine: entry.blue,
        userCall: entry.call,
      });
      setRecord((prev) => {
        if (prev.mine?.submissionId !== entry.submissionId) return prev;
        const next: LinesRecord = {
          ...prev,
          mine: { ...entry, submissionId: saved.id, createdAt: saved.created_at || entry.createdAt, synced: true },
        };
        writeLines(ruling.id, next);
        return next;
      });
      onLinesSubmitted(saved);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'unknown error';
      setSyncError(`Saved on this device only — Stockley Park didn't get your lines (${msg}).`);
    } finally {
      setLocking(false);
    }
  };

  const handleRedraw = () => {
    if (locking) return;
    const retired = mine?.synced ? [...record.retired, mine.submissionId].slice(-20) : record.retired;
    persist({ mine: null, retired });
    setRed(null);
    setBlue(null);
    setPickedCall(null);
    setTool('red');
    setSyncError(null);
  };

  const clearDraft = () => {
    setRed(null);
    setBlue(null);
    setPickedCall(null);
    setTool('red');
  };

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

  /* ----- derived display */
  const robbery = Math.max(0, ruling.votes_robbery || 0);
  const fair = Math.max(0, ruling.votes_fair || 0);
  const votes = robbery + fair;
  const robberyPct = votes > 0 ? Math.round((robbery / votes) * 100) : 50;
  const fairPct = votes > 0 ? 100 - robberyPct : 50;
  const riot = isRiotImminent({ votes_robbery: robbery, votes_fair: fair });
  const tone = verdictTone(ruling.verdict || '');
  const persona = REFEREE_PERSONAS.find((p) => p.id === ruling.persona);
  const personaEmoji = persona ? PERSONA_EMOJI[persona.id] : '🧑‍⚖️';
  const rant = ruling.conspiracy_rant?.trim();

  let banner: { text: string; cls: string } | null = null;
  if (mine) {
    const callTxt = CALL_LABEL[mine.call];
    if (total <= 1) {
      banner = {
        text: `🫡 FIRST DRAWER ON THE SCENE — YOUR ${callTxt} CALL IS LOGGED. WAITING FOR THE CROWD…`,
        cls: 'border-purple-400/70 bg-purple-500/15 text-purple-100',
      };
    } else if (agreePct >= 60) {
      banner = {
        text: `🔥 ${agreePct}% OF THE CROWD AGREES WITH YOU (${callTxt} · ${total} DRAWERS)`,
        cls: 'border-emerald-400/80 bg-emerald-500/15 text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.25)]',
      };
    } else if (agreePct <= 40) {
      banner = {
        text: `🚨 UNPOPULAR TAKE — ONLY ${agreePct}% AGREE WITH YOU (${callTxt} · ${total} DRAWERS)`,
        cls: 'border-rose-400/80 bg-rose-500/15 text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.25)]',
      };
    } else {
      banner = {
        text: `⚖️ DEAD SPLIT — ${agreePct}% AGREE WITH YOU (${callTxt} · ${total} DRAWERS)`,
        cls: 'border-amber-400/80 bg-amber-500/15 text-amber-100',
      };
    }
  }

  const officialMatch = mine && official ? mine.call === official.call : null;
  const officialGap =
    mine && official
      ? mine.red && official.red
        ? { team: 'ATT', mm: lineGapMm(mine.red, official.red) }
        : mine.blue && official.blue
          ? { team: 'DEF', mm: lineGapMm(mine.blue, official.blue) }
          : null
      : null;

  const hasAnyLine = Boolean(red || blue);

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
      {/* Line challenge header / toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-950/60 px-3 py-2">
        <span className="font-broadcast text-lg font-extrabold uppercase italic leading-none text-white">
          {locked ? (
            <>
              Crowd <span className="text-cyan-300">Consensus</span>
            </>
          ) : (
            <>
              Line <span className="text-red-400">Challenge</span>
            </>
          )}
        </span>
        {ruling.team_name && (
          <span className="font-telemetry rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-200">
            ⚽ {ruling.team_name}
          </span>
        )}
        <span className="font-telemetry ml-auto flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
          <Users className="h-3 w-3" /> {total} drawer{total === 1 ? '' : 's'}
        </span>
      </div>

      {!locked && (
        <div className="flex items-center gap-1.5 px-3 pt-2.5">
          {(['red', 'blue'] as const).map((t) => {
            const active = tool === t;
            const isRed = t === 'red';
            const done = isRed ? Boolean(red) : Boolean(blue);
            return (
              <button
                key={t}
                type="button"
                disabled={!canDraw}
                onClick={() => setTool(t)}
                aria-pressed={active}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-2 font-broadcast text-sm font-bold uppercase tracking-wide transition active:scale-[0.98] disabled:opacity-50 sm:text-base ${
                  active
                    ? isRed
                      ? 'border-red-500 bg-red-500/20 text-white shadow-[0_0_14px_rgba(239,68,68,0.4)]'
                      : 'border-blue-500 bg-blue-500/20 text-white shadow-[0_0_14px_rgba(59,130,246,0.4)]'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span className={`h-1.5 w-5 rounded-full ${isRed ? 'bg-red-500' : 'bg-blue-500'}`} />
                {isRed ? 'Red Line · ATT' : 'Blue Line · DEF'}
                {done && <span className="text-[11px] text-emerald-300">✓</span>}
              </button>
            );
          })}
          <button
            type="button"
            onClick={clearDraft}
            disabled={!hasAnyLine || !canDraw}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-zinc-700 bg-zinc-900 text-zinc-400 transition hover:text-white active:scale-95 disabled:opacity-40"
            aria-label="Clear my lines"
            title="Clear my lines"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Photo + interactive line canvas */}
      <div ref={wrapRef} className="w-full px-3 pt-2.5">
        <div
          className="relative mx-auto overflow-hidden rounded-md border border-zinc-700 bg-black"
          style={box ? { width: box.w, height: box.h } : { aspectRatio: '16 / 9' }}
        >
          {!imgFailed && photoUrl ? (
            <img
              src={photoUrl}
              alt={`Incident frame: ${ruling.team_name || 'VAR incident'}`}
              loading="lazy"
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight) setNatural({ w: img.naturalWidth, h: img.naturalHeight });
              }}
              onError={() => setImgFailed(true)}
              className="pointer-events-none block h-full w-full select-none object-fill"
            />
          ) : (
            <div className="grid h-full w-full place-items-center broadcast-grid font-telemetry text-xs uppercase tracking-widest text-zinc-600">
              Feed lost // camera 04
            </div>
          )}
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 block h-full w-full ${canDraw ? 'cursor-crosshair' : 'cursor-default'}`}
            style={{ touchAction: canDraw ? 'none' : 'auto' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => finishPointer(e, false)}
            onPointerCancel={(e) => finishPointer(e, true)}
            onContextMenu={(e) => canDraw && e.preventDefault()}
          />

          <span className="pointer-events-none absolute left-1.5 top-1.5 h-4 w-4 border-l-2 border-t-2 border-purple-400/80" />
          <span className="pointer-events-none absolute right-1.5 top-1.5 h-4 w-4 border-r-2 border-t-2 border-purple-400/80" />
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-4 w-4 border-b-2 border-l-2 border-emerald-400/80" />
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-4 w-4 border-b-2 border-r-2 border-emerald-400/80" />

          {highlighted && (
            <span className="font-telemetry pointer-events-none absolute left-3 top-3 rounded-sm bg-purple-600 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_0_14px_rgba(168,85,247,0.8)]">
              ★ Your incident
            </span>
          )}
          {riot && (
            <span className="animate-riot-flash font-broadcast pointer-events-none absolute right-3 top-3 rounded-sm border border-red-200/70 bg-red-600 px-2.5 py-1 text-base font-extrabold uppercase tracking-wide text-white sm:text-lg">
              ⚠️ Riot imminent
            </span>
          )}
          {canDraw && !hasAnyLine && (
            <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center px-3">
              <span className="animate-ticker-pulse rounded-full border border-white/20 bg-black/75 px-3 py-1.5 text-center font-telemetry text-[11px] font-bold uppercase tracking-wider text-white">
                ✍️ Drag or tap the photo to draw your {tool === 'red' ? 'red attacker' : 'blue defender'} line
              </span>
            </div>
          )}
          {locking && (
            <div className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden">
              <div className="h-0.5 w-full animate-pulse bg-gradient-to-r from-purple-500 via-cyan-400 to-emerald-400" />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3 p-3 sm:p-4">
        {!locked ? (
          /* ----- BEFORE LOCK: call pill + primary CTA */
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="font-telemetry shrink-0 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
                Your call
              </span>
              <div className="grid flex-1 grid-cols-2 gap-1.5" role="radiogroup" aria-label="Your call">
                {(['offside', 'onside'] as const).map((c) => {
                  const active = hasAnyLine && effectiveCall === c;
                  const isOff = c === 'offside';
                  return (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={locking}
                      onClick={() => setPickedCall(c)}
                      className={`font-broadcast relative rounded-full border-2 px-3 py-1.5 text-base font-extrabold uppercase italic tracking-wide transition active:scale-95 ${
                        active
                          ? isOff
                            ? 'border-red-400 bg-red-600 text-white shadow-[0_0_16px_rgba(239,68,68,0.5)]'
                            : 'border-emerald-300 bg-emerald-500 text-zinc-950 shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {isOff ? '🚩 Offside' : '✅ Onside'}
                      {active && isAutoCall && (
                        <span className="font-telemetry absolute -top-2 right-2 rounded-sm bg-zinc-950 px-1 text-[8px] font-bold not-italic tracking-wider text-cyan-300 ring-1 ring-cyan-400/60">
                          AUTO
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLock()}
              disabled={!hasAnyLine || !canDraw}
              className={`font-broadcast flex w-full items-center justify-center gap-2 rounded-lg border-2 px-4 py-3 text-xl font-extrabold uppercase italic tracking-wide transition active:scale-[0.98] sm:text-2xl ${
                hasAnyLine && canDraw
                  ? 'border-cyan-300 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 text-white shadow-[0_0_28px_rgba(34,211,238,0.45)] hover:shadow-[0_0_40px_rgba(34,211,238,0.65)]'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-500'
              }`}
            >
              <Lock className="h-5 w-5" /> Lock in my lines & see crowd
            </button>
            <p className="font-telemetry text-center text-[10px] uppercase tracking-widest text-zinc-500">
              {others.length > 0
                ? `👥 ${others.length} drawer${others.length === 1 ? '' : 's'} already locked in — draw yours to see if they agree`
                : '👀 No one has drawn this yet — be the first line on the photo'}
            </p>
          </div>
        ) : (
          /* ----- AFTER LOCK: toggles + consensus banner */
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCrowd((v) => !v)}
                aria-pressed={showCrowd}
                className={`font-telemetry flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition active:scale-95 ${
                  showCrowd
                    ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-500'
                }`}
              >
                {showCrowd ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />} Crowd Lines{' '}
                {showCrowd ? 'ON' : 'OFF'}
              </button>
              {official && (
                <button
                  type="button"
                  onClick={() => setShowOfficial((v) => !v)}
                  aria-pressed={showOfficial}
                  className={`font-telemetry flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition active:scale-95 ${
                    showOfficial
                      ? 'border-amber-400/80 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-500'
                  }`}
                >
                  {showOfficial ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />} Official Line{' '}
                  {showOfficial ? 'ON' : 'OFF'}
                </button>
              )}
              <button
                type="button"
                onClick={handleRedraw}
                disabled={locking}
                className="font-telemetry ml-auto flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 underline decoration-dotted underline-offset-4 transition hover:text-white disabled:opacity-40"
              >
                <RotateCcw className="h-3 w-3" /> Redraw
              </button>
            </div>

            <div className="font-telemetry flex flex-wrap gap-x-3 gap-y-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500">
              <span className="flex items-center gap-1">
                <span className="h-1 w-4 rounded-full bg-gradient-to-r from-red-500 to-blue-500" /> You
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1 w-4 rounded-full bg-gradient-to-r from-purple-400 to-cyan-400" /> Crowd ghosts + avg
              </span>
              {official && (
                <span className="flex items-center gap-1">
                  <span className="h-1 w-4 rounded-full bg-amber-400" /> Official VAR line
                </span>
              )}
            </div>

            {banner && (
              <div className={`rounded-md border-2 px-3 py-2.5 ${banner.cls}`} role="status">
                <p className="font-broadcast text-lg font-extrabold uppercase italic leading-tight sm:text-xl">
                  {banner.text}
                </p>
                {total >= 2 && (
                  <div className="mt-2">
                    <div className="font-telemetry mb-1 flex justify-between text-[10px] font-bold uppercase">
                      <span className="text-red-300">Offside {crowdOffsidePct}%</span>
                      <span className="text-emerald-300">{100 - crowdOffsidePct}% Onside</span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full bg-gradient-to-r from-red-600 to-rose-500 transition-[width] duration-700"
                        style={{ width: `${crowdOffsidePct}%` }}
                      />
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-[width] duration-700"
                        style={{ width: `${100 - crowdOffsidePct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {officialMatch !== null && official && (
              <div
                className={`font-telemetry flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border px-3 py-2 text-[11px] font-bold uppercase tracking-wide ${
                  officialMatch
                    ? 'border-amber-400/80 bg-amber-500/15 text-amber-100'
                    : 'border-rose-500/70 bg-rose-500/10 text-rose-200'
                }`}
              >
                <span className="text-sm">
                  {officialMatch ? '✓ Matched official VAR line' : '✗ Disagreed with official VAR line'}
                </span>
                <span className="opacity-75">· Stockley Park says {CALL_LABEL[official.call]}</span>
                {officialGap && (
                  <span className="opacity-75">
                    · Your {officialGap.team} line was {officialGap.mm}mm off
                  </span>
                )}
              </div>
            )}

            {locking && (
              <p className="font-telemetry text-center text-[10px] uppercase tracking-widest text-cyan-300">
                📡 Beaming your lines to Stockley Park…
              </p>
            )}
            {syncError && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-center text-xs text-amber-200">
                {syncError}
              </p>
            )}
          </div>
        )}

        {/* AI Referee Verdict */}
        <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {persona && <RefereeAvatar persona={persona.id} size="sm" active speaking />}
            <span className="font-telemetry text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
              AI Referee verdict
            </span>
            <span
              className={`font-telemetry flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-bold ${
                persona?.accentClass ?? 'border-zinc-700 bg-zinc-800 text-zinc-300'
              }`}
            >
              {!persona && personaEmoji} {persona ? `${persona.name} · ${persona.styleTitle}` : String(ruling.persona).replace(/_/g, ' ')}
              {persona && <OnAirEqualizer persona={persona.id} />}
            </span>
            <span className="font-telemetry ml-auto text-[11px] text-zinc-500">{relativeTime(ruling.created_at, now)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`font-broadcast max-w-full -rotate-1 truncate border-2 px-3 py-0.5 text-2xl font-extrabold uppercase italic leading-tight tracking-wide sm:text-3xl ${TONE_STAMP[tone]}`}
            >
              {ruling.verdict || 'DECISION PENDING'}
            </div>
            {ruling.millimeter_measurement && (
              <span className="font-telemetry rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                📏 {ruling.millimeter_measurement}
              </span>
            )}
          </div>
          {ruling.official_explanation && (
            <blockquote className="mt-3 border-l-2 border-purple-500 pl-3 text-sm leading-relaxed text-zinc-200">
              <span className="font-telemetry mb-1 block text-[9px] font-bold uppercase tracking-[0.2em] text-purple-400">
                Official PGMOL statement
              </span>
              {ruling.official_explanation}
            </blockquote>
          )}
        </div>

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
        {riot && (
          <div className="flex items-center gap-3 overflow-hidden rounded-lg border-2 border-[#ff2882]/80 bg-gradient-to-r from-rose-950/80 via-zinc-950 to-zinc-950 p-2 shadow-[0_0_24px_rgba(255,40,130,0.3)]">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-white/15 bg-black">
              <SpritePlayer
                src="/art/sprite-riot-meltdown.jpg"
                alt="Stop-motion fan losing his mind over a VAR robbery"
                fps={4.5}
                holdLast={2}
                className="h-full w-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <span className="font-telemetry animate-riot-flash inline-block rounded-sm bg-[#ff2882] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                RIOT IMMINENT · {robberyPct}% ROBBERY
              </span>
              <p className="font-broadcast mt-0.5 truncate text-lg font-extrabold uppercase italic text-white">
                TV remotes flying across living rooms
              </p>
            </div>
          </div>
        )}
        <div>
          <div className="mb-1 flex items-center justify-between font-telemetry text-[11px] font-bold uppercase">
            <span className="text-rose-400">Robbery {votes > 0 ? `${robberyPct}%` : '—'}</span>
            <span className="text-zinc-500">
              Rage meter · {votes} vote{votes === 1 ? '' : 's'}
            </span>
            <span className="text-emerald-400">{votes > 0 ? `${fairPct}%` : '—'} Fair</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full transition-[width] duration-700 ease-out ${
                votes > 0 ? 'bg-gradient-to-r from-red-600 to-rose-500' : 'bg-zinc-700'
              } ${riot ? 'animate-pulse' : ''}`}
              style={{ width: `${robberyPct}%` }}
            />
            <div
              className={`h-full transition-[width] duration-700 ease-out ${
                votes > 0 ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-zinc-700/60'
              }`}
              style={{ width: `${fairPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleVote('robbery')}
            disabled={Boolean(myVote) || pending}
            className={`font-broadcast rounded-md border-2 px-2 py-2.5 text-base font-extrabold uppercase tracking-wide transition active:scale-[0.97] sm:text-lg ${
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
            className={`font-broadcast rounded-md border-2 px-2 py-2.5 text-base font-extrabold uppercase tracking-wide transition active:scale-[0.97] sm:text-lg ${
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
