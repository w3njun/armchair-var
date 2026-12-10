import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import {
  fetchCrowdLines,
  fetchVarRulings,
  isSupabaseConfigured,
  submitCrowdLines,
  supabase,
  voteVarRuling,
} from '../lib/supabase';
import { playRefereeWhistle, unlockAudio } from '../lib/audio';
import {
  REFEREE_PERSONAS,
  isRiotImminent,
  type CrowdCall,
  type NormalizedLine,
  type OfficialVarLines,
  type RefereePersona,
  type VarLineSubmission,
  type VarRuling,
  type VoteType,
} from '../types/var';
import { averageLine, isValidLine, lineGapMm } from './lineArt';
import { PERSONA_EMOJI } from './PersonaSelector';
import { verdictTone } from './RulingCard';
import ScenarioCanvas, { CONSENSUS_PURPLE, OFFICIAL_GOLD, type RevealOverlay } from './ScenarioCanvas';
import { LOCAL_SCENARIOS, buildScenarios, type ChallengeScenario } from './scenarioData';

/* ------------------------------------------------------------------ types */

export interface ShiftRoundResult {
  rulingId: string;
  order: number;
  title: string;
  userCall: CrowdCall;
  crowdMajority: CrowdCall;
  majorityPct: number;
  agreed: boolean;
  proximityPct: number;
  points: number;
}

export interface ShiftRunSummary {
  runId: string;
  playerName: string;
  persona: RefereePersona;
  rounds: ShiftRoundResult[];
  correctCalls: number;
  totalCalls: number;
  accuracyPct: number;
  totalScore: number;
  maxScore: number;
}

interface ScenarioShiftProps {
  playerName: string;
  persona: RefereePersona;
  onFinish: (summary: ShiftRunSummary) => void;
  onQuit: () => void;
  onUpload?: () => void;
}

/* ---------------------------------------------------------------- helpers */

const POINTS_PER_ROUND = 200;
const VOTE_STORAGE_PREFIX = 'armchair-var:vote:';

function readVote(id: string): VoteType | null {
  try {
    const v = window.localStorage.getItem(VOTE_STORAGE_PREFIX + id);
    return v === 'robbery' || v === 'fair' ? v : null;
  } catch {
    return null;
  }
}

function writeVote(id: string, v: VoteType) {
  try {
    window.localStorage.setItem(VOTE_STORAGE_PREFIX + id, v);
  } catch {
    /* noop */
  }
}

const lineOf = (s: VarLineSubmission): NormalizedLine | null =>
  isValidLine(s.red_line) ? s.red_line : isValidLine(s.blue_line) ? s.blue_line : null;

const midX = (l: NormalizedLine) => (l.x1 + l.x2) / 2;

function pickOfficial(o: OfficialVarLines | null | undefined): NormalizedLine | null {
  if (!o) return null;
  const primary = o.call === 'offside' ? o.red : o.blue;
  const secondary = o.call === 'offside' ? o.blue : o.red;
  if (isValidLine(primary)) return primary;
  if (isValidLine(secondary)) return secondary;
  return null;
}

interface CrowdStats {
  total: number;
  offside: number;
  onside: number;
  offsidePct: number;
  onsidePct: number;
  consensus: NormalizedLine | null;
  ghosts: Array<{ line: NormalizedLine; call: CrowdCall }>;
}

function crowdStats(lines: VarLineSubmission[]): CrowdStats {
  const total = lines.length;
  const offside = lines.filter((l) => l.user_call === 'offside').length;
  const onside = total - offside;
  const offsidePct = total ? Math.round((offside / total) * 100) : 0;
  const ghosts: CrowdStats['ghosts'] = [];
  for (const s of lines) {
    const l = lineOf(s);
    if (l) ghosts.push({ line: l, call: s.user_call });
  }
  return {
    total,
    offside,
    onside,
    offsidePct,
    onsidePct: total ? 100 - offsidePct : 0,
    consensus: averageLine(ghosts.map((g) => g.line)),
    ghosts: ghosts.slice(0, 60),
  };
}

function majorityOf(stats: CrowdStats, officialCall: CrowdCall | null, userCall: CrowdCall): CrowdCall {
  if (stats.offsidePct > 50) return 'offside';
  if (stats.offsidePct < 50 && stats.total > 0) return 'onside';
  return officialCall ?? userCall;
}

function commentary(persona: RefereePersona, r: ShiftRoundResult, gapMm: number | null): string {
  const crowd = r.crowdMajority.toUpperCase();
  const gap = gapMm == null ? 'an unmeasurable number of' : gapMm.toLocaleString();
  switch (persona) {
    case 'sunday_league_ref':
      return r.agreed
        ? `Spot on, son. Even through last night's lager I can see that. Your line's ${gap} mm off the pub's — close enough for a Sunday.`
        : `CONTRARIAN?! ${r.majorityPct}% of the room went ${crowd}. Straight red for disagreeing with the pub. Get off my pitch.`;
    case 'club_conspiracy':
      return r.agreed
        ? `For the record: you and the crowd agree (${gap} mm apart). Which is exactly what the cartel wants you to think.`
        : `Exhibit A: you stood alone against ${r.majorityPct}% of the room calling ${crowd}. The dossier grows. They cannot silence us all.`;
    default:
      return r.agreed
        ? `Calibrated. Your line sits ${gap} mm from the crowd's optical plane. Annex 7(c) is satisfied. Proceed.`
        : `Procedurally irregular. ${r.majorityPct}% of Stockley Park drew it ${crowd}. Your line has been referred to the stationery committee.`;
  }
}

/* -------------------------------------------------------------- component */

export default function ScenarioShift({ playerName, persona, onFinish, onQuit, onUpload }: ScenarioShiftProps) {
  const [scenarios, setScenarios] = useState<ChallengeScenario[]>(LOCAL_SCENARIOS);
  const [source, setSource] = useState<'loading' | 'live' | 'local'>(isSupabaseConfigured ? 'loading' : 'local');
  const lockedRef = useRef(false);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'draw' | 'reveal'>('draw');
  const [call, setCall] = useState<CrowdCall>('offside');
  const [draft, setDraft] = useState<NormalizedLine | null>(null);
  const [crowdLines, setCrowdLines] = useState<VarLineSubmission[]>([]);
  const [results, setResults] = useState<ShiftRoundResult[]>([]);
  const [showOfficial, setShowOfficial] = useState(true);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'offline' | 'error'>('idle');
  const [votes, setVotes] = useState<Record<string, { robbery: number; fair: number }>>({});
  const [myVotes, setMyVotes] = useState<Record<string, VoteType | null>>({});
  const [realtime, setRealtime] = useState<'connecting' | 'live' | 'offline'>(isSupabaseConfigured ? 'connecting' : 'offline');

  const scenario = scenarios[index] ?? scenarios[0] ?? null;
  const total = scenarios.length;
  const ruling = scenario?.ruling ?? null;

  /* ---- load challenge scenarios + crowd lines ---- */
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchVarRulings(100);
        if (cancelled) return;
        const built = buildScenarios(rows);
        const anyRemote = built.some((s) => !s.isLocal);
        if (!lockedRef.current) setScenarios(built);
        setSource(anyRemote ? 'live' : 'local');
        const ids = built.filter((s) => !s.isLocal).map((s) => s.ruling.id);
        if (ids.length > 0) {
          const lines = await fetchCrowdLines(ids);
          if (cancelled) return;
          setCrowdLines((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...lines.filter((l) => !seen.has(l.id))];
          });
        }
      } catch (err) {
        console.warn('[armchair-var] challenge scenarios unavailable, using local fallback', err);
        if (!cancelled) setSource('local');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- realtime crowd lines + rage meter updates ---- */
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const timer = window.setTimeout(() => {
      channel = supabase
        .channel('var-shift-crowd')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'var_line_submissions' }, (payload) => {
          const row = payload.new as VarLineSubmission;
          setCrowdLines((prev) => (prev.some((p) => p.id === row.id) ? prev : [row, ...prev]));
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'var_rulings' }, (payload) => {
          const r = payload.new as VarRuling;
          setVotes((prev) => ({ ...prev, [r.id]: { robbery: r.votes_robbery, fair: r.votes_fair } }));
        })
        .subscribe((s) => {
          if (s === 'SUBSCRIBED') setRealtime('live');
          else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') setRealtime('offline');
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [index]);

  /* ---- derived crowd state for current scenario ---- */
  const scenarioLines = useMemo(() => {
    if (!scenario || !ruling) return [];
    const real = crowdLines.filter((l) => l.ruling_id === ruling.id);
    return scenario.isLocal ? [...real, ...scenario.seedLines] : real;
  }, [crowdLines, ruling, scenario]);

  const stats = useMemo(() => crowdStats(scenarioLines), [scenarioLines]);
  const officialLine = pickOfficial(ruling?.official_lines);
  const officialCall = ruling?.official_lines?.call ?? null;
  const result = ruling ? results.find((r) => r.rulingId === ruling.id) ?? null : null;

  const reveal: RevealOverlay | null =
    phase === 'reveal' && draft && result
      ? {
          user: draft,
          userCall: result.userCall,
          consensus: stats.consensus,
          ghosts: stats.ghosts,
          official: officialLine,
          showOfficial,
        }
      : null;

  const voteCounts = ruling
    ? votes[ruling.id] ?? { robbery: ruling.votes_robbery, fair: ruling.votes_fair }
    : { robbery: 0, fair: 0 };
  const myVote = ruling ? myVotes[ruling.id] ?? readVote(ruling.id) : null;

  /* ---- actions ---- */
  const confirm = useCallback(() => {
    if (!draft || phase !== 'draw' || !scenario || !ruling) return;
    unlockAudio();
    playRefereeWhistle();
    lockedRef.current = true;

    const mine: VarLineSubmission = {
      id: `mine-${ruling.id}-${Date.now()}`,
      ruling_id: ruling.id,
      red_line: call === 'offside' ? draft : null,
      blue_line: call === 'onside' ? draft : null,
      user_call: call,
      created_at: new Date().toISOString(),
    };
    const allLines = [mine, ...scenarioLines];
    const s = crowdStats(allLines);
    const majority = majorityOf(s, officialCall, call);
    const majorityPct = majority === 'offside' ? s.offsidePct : s.onsidePct;
    const agreed = call === majority;
    const proximityPct = s.consensus
      ? Math.max(0, Math.min(100, Math.round(100 - Math.abs(midX(draft) - midX(s.consensus)) * 260)))
      : 100;
    const points = (agreed ? 100 : 0) + proximityPct;

    setResults((prev) => [
      ...prev.filter((r) => r.rulingId !== ruling.id),
      {
        rulingId: ruling.id,
        order: scenario.order,
        title: scenario.title,
        userCall: call,
        crowdMajority: majority,
        majorityPct,
        agreed,
        proximityPct,
        points,
      },
    ]);
    setCrowdLines((prev) => [mine, ...prev]);
    setPhase('reveal');
    setShowOfficial(true);

    if (scenario.isLocal || !isSupabaseConfigured) {
      setSaveState('offline');
      return;
    }
    setSaveState('saving');
    submitCrowdLines({
      rulingId: ruling.id,
      redLine: call === 'offside' ? draft : null,
      blueLine: call === 'onside' ? draft : null,
      userCall: call,
    })
      .then((saved) => {
        setCrowdLines((prev) => {
          const without = prev.filter((p) => p.id !== mine.id);
          return without.some((p) => p.id === saved.id) ? without : [saved, ...without];
        });
        setSaveState('saved');
      })
      .catch((err) => {
        console.warn('[armchair-var] could not save crowd line', err);
        setSaveState('error');
      });
  }, [draft, phase, call, ruling, scenario, scenarioLines, officialCall]);

  const next = () => {
    if (index >= total - 1) {
      const rounds = scenarios
        .map((sc) => results.find((r) => r.rulingId === sc.ruling.id))
        .filter((r): r is ShiftRoundResult => Boolean(r));
      const totalScore = rounds.reduce((a, r) => a + r.points, 0);
      onFinish({
        runId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        playerName,
        persona,
        rounds,
        correctCalls: rounds.filter((r) => r.agreed).length,
        totalCalls: total,
        accuracyPct: rounds.length ? Math.round(rounds.reduce((a, r) => a + r.proximityPct, 0) / rounds.length) : 0,
        totalScore,
        maxScore: total * POINTS_PER_ROUND,
      });
      return;
    }
    setIndex((i) => i + 1);
    setPhase('draw');
    setDraft(null);
    setSaveState('idle');
  };

  const castVote = async (v: VoteType) => {
    if (myVote || !ruling || !scenario) return;
    const id = ruling.id;
    setMyVotes((p) => ({ ...p, [id]: v }));
    writeVote(id, v);
    setVotes((p) => {
      const cur = p[id] ?? { robbery: ruling.votes_robbery, fair: ruling.votes_fair };
      return { ...p, [id]: { robbery: cur.robbery + (v === 'robbery' ? 1 : 0), fair: cur.fair + (v === 'fair' ? 1 : 0) } };
    });
    if (scenario.isLocal || !isSupabaseConfigured) return;
    try {
      const updated = await voteVarRuling(id, v);
      if (updated) setVotes((p) => ({ ...p, [id]: { robbery: updated.votes_robbery, fair: updated.votes_fair } }));
    } catch (err) {
      console.warn('[armchair-var] vote failed', err);
    }
  };

  /* ---- empty / loading state when real offside scenarios are being added ---- */
  if (!scenario || !ruling) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-950/90 p-6 text-center shadow-[0_0_40px_rgba(168,85,247,0.12)] sm:p-10">
        <p className="font-telemetry text-[11px] font-bold uppercase tracking-[0.25em] text-purple-400">
          {source === 'loading' ? 'Connecting to Stockley Park...' : 'VAR Shift // Offside Deck Ready'}
        </p>
        <h2 className="font-broadcast mt-2 text-4xl font-extrabold uppercase italic text-white sm:text-5xl">
          {source === 'loading' ? 'Loading Offside Calls' : 'Real Offside Scenarios Incoming'}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
          {source === 'loading'
            ? 'Syncing live controversial offside scenarios and crowd lines from Supabase...'
            : 'No challenge offside scenarios are active in the deck yet. Drop real offside calls into Supabase (var_rulings with is_challenge = true) — or upload your own photo right now for a live AI VAR ruling!'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onUpload && (
            <button
              type="button"
              onClick={onUpload}
              className="rounded-lg bg-gradient-to-r from-purple-600 to-emerald-500 px-5 py-2.5 font-broadcast text-lg font-extrabold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(168,85,247,0.4)] hover:brightness-110"
            >
              📸 Upload Photo &amp; Summon VAR →
            </button>
          )}
          <button
            type="button"
            onClick={onQuit}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 font-telemetry text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-zinc-500 hover:text-white"
          >
            ← Back to Landing
          </button>
        </div>
      </div>
    );
  }

  /* ---- render ---- */
  const runningScore = results.reduce((a, r) => a + r.points, 0);
  const isLast = index >= total - 1;
  const rulingPersona = REFEREE_PERSONAS.find((p) => p.id === ruling.persona);
  const myPersona = REFEREE_PERSONAS.find((p) => p.id === persona) ?? REFEREE_PERSONAS[0];
  const tone = verdictTone(ruling.verdict || '');
  const voteTotal = voteCounts.robbery + voteCounts.fair;
  const robberyPct = voteTotal ? Math.round((voteCounts.robbery / voteTotal) * 100) : 0;
  const riot = isRiotImminent({ votes_robbery: voteCounts.robbery, votes_fair: voteCounts.fair });
  const gapMm = result && draft && stats.consensus ? lineGapMm(draft, stats.consensus) : null;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Progress header */}
      <div className="mb-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-telemetry text-[11px] font-bold uppercase tracking-[0.25em] text-emerald-400">
                Scenario {index + 1} / {total}
              </span>
              <span
                className={`font-telemetry rounded-sm px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  realtime === 'live'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : source === 'loading'
                      ? 'bg-zinc-800 text-zinc-400'
                      : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {realtime === 'live' ? '● Crowd live' : source === 'loading' ? 'Syncing…' : 'Offline crowd'}
              </span>
            </div>
            <h2 className="font-broadcast mt-0.5 truncate text-2xl font-extrabold uppercase italic leading-none text-white sm:text-3xl">
              <span className="mr-2 rounded bg-red-600 px-1.5 text-xl not-italic sm:text-2xl">{scenario.minute}</span>
              {scenario.title}
            </h2>
          </div>
          <div className="shrink-0 text-right">
            <span className="font-telemetry block text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">Score</span>
            <span key={runningScore} className="font-broadcast animate-pop-in block text-3xl font-extrabold leading-none text-emerald-300 sm:text-4xl">
              {runningScore}
            </span>
          </div>
          <button
            type="button"
            onClick={onQuit}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-zinc-800 text-zinc-500 hover:text-white"
            aria-label="Quit shift"
            title="Quit shift"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 grid gap-1" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {scenarios.map((sc, i) => {
            const r = results.find((x) => x.rulingId === sc.ruling.id);
            return (
              <div
                key={sc.ruling.id}
                className={`h-2 rounded-full transition-all duration-500 ${
                  r
                    ? r.agreed
                      ? 'bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.7)]'
                      : 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)]'
                    : i === index
                      ? 'animate-pulse bg-purple-500'
                      : 'bg-zinc-800'
                }`}
                title={r ? `${r.points} pts` : `Scenario ${i + 1}`}
              />
            );
          })}
        </div>
      </div>

      {/* Phase controls above the photo */}
      {phase === 'draw' ? (
        <div className="mb-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Your call">
          {(['offside', 'onside'] as const).map((c) => {
            const active = call === c;
            const red = c === 'offside';
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setCall(c)}
                className={`font-broadcast rounded-lg border-2 px-2 py-3 text-lg font-extrabold uppercase italic tracking-wide transition active:scale-[0.97] sm:text-2xl ${
                  active
                    ? red
                      ? 'border-red-400 bg-red-600 text-white shadow-[0_0_28px_rgba(239,68,68,0.6)]'
                      : 'border-blue-400 bg-blue-600 text-white shadow-[0_0_28px_rgba(59,130,246,0.6)]'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300'
                }`}
              >
                {red ? '🔴 Red line — Offside' : '🔵 Blue line — Onside'}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Legend color={result?.userCall === 'offside' ? '#ef4444' : '#3b82f6'} label="Your line" dashed />
          <Legend color={CONSENSUS_PURPLE} label={`Crowd consensus · ${stats.total}`} />
          {officialLine ? (
            <button
              type="button"
              onClick={() => setShowOfficial((v) => !v)}
              aria-pressed={showOfficial}
              className={`font-telemetry ml-auto flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition active:scale-95 ${
                showOfficial
                  ? 'border-yellow-300 bg-yellow-400 text-zinc-950 shadow-[0_0_16px_rgba(250,204,21,0.5)]'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-400'
              }`}
            >
              {showOfficial ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Official line {showOfficial ? 'ON' : 'OFF'}
            </button>
          ) : (
            <span className="font-telemetry ml-auto text-[10px] uppercase tracking-wider text-zinc-500">No official line — crowd decides</span>
          )}
        </div>
      )}

      <ScenarioCanvas
        src={scenario.imageSrc}
        alt={`${scenario.minute} ${scenario.title}`}
        mode={phase}
        call={call}
        draft={draft}
        onDraft={setDraft}
        reveal={reveal}
        revealKey={`${ruling.id}:${result?.userCall ?? ''}`}
      />

      {/* Phase A actions */}
      {phase === 'draw' && (
        <div className="mt-3">
          {draft ? (
            <div className="animate-fade-up grid grid-cols-[auto_1fr] gap-2">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="font-broadcast flex items-center gap-1.5 rounded-lg border-2 border-zinc-700 bg-zinc-900 px-4 py-3 text-lg font-extrabold uppercase italic text-zinc-200 transition hover:border-zinc-500 active:scale-95 sm:text-xl"
              >
                <RotateCcw className="h-5 w-5" /> Try again
              </button>
              <button
                type="button"
                onClick={confirm}
                className="font-broadcast animate-cta-glow rounded-lg border-2 border-emerald-300 bg-gradient-to-r from-emerald-500 via-emerald-500 to-purple-600 px-4 py-3 text-xl font-extrabold uppercase italic tracking-wide text-white transition active:scale-[0.98] sm:text-2xl"
              >
                ✓ Confirm call · {call === 'offside' ? 'Offside' : 'Onside'}
              </button>
            </div>
          ) : (
            <p className="font-telemetry text-center text-[11px] uppercase tracking-wider text-zinc-500">
              Pick red or blue, then drag along the key body part — or just tap for a vertical line.
            </p>
          )}
        </div>
      )}

      {/* Phase B reveal panel */}
      {phase === 'reveal' && result && (
        <div className="animate-fade-up mt-3 space-y-3">
          {/* Score callout */}
          <div
            className={`rounded-xl border-2 px-4 py-3 ${
              result.agreed
                ? 'border-emerald-400/70 bg-emerald-500/10 shadow-[0_0_30px_rgba(16,185,129,0.25)]'
                : 'border-amber-400/70 bg-amber-500/10 shadow-[0_0_30px_rgba(251,191,36,0.2)]'
            }`}
          >
            <p className="font-broadcast text-2xl font-extrabold uppercase italic leading-tight text-white sm:text-3xl">
              {result.agreed ? (
                <>
                  🔥 <span className="text-emerald-300">+{result.points} pts</span> · Agreed with crowd ({result.majorityPct}%{' '}
                  {result.crowdMajority.toUpperCase()}) · {result.proximityPct}% line match
                </>
              ) : (
                <>
                  🚨 Contrarian call · <span className="text-amber-300">+{result.points} pts</span> · Crowd went{' '}
                  {result.crowdMajority.toUpperCase()} ({result.majorityPct}%)
                </>
              )}
            </p>
            <p className="font-telemetry mt-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Call {result.agreed ? '+100' : '+0'} · Line proximity +{result.proximityPct} · max {POINTS_PER_ROUND}
              {saveState === 'saving' && ' · saving your line…'}
              {saveState === 'saved' && ' · ✓ line saved to the crowd'}
              {saveState === 'error' && ' · ⚠ couldn’t sync your line'}
              {saveState === 'offline' && ' · offline crowd'}
            </p>
          </div>

          {/* Crowd split */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 sm:p-4">
            <div className="flex items-end justify-between gap-2">
              <span className="font-broadcast text-2xl font-extrabold uppercase italic leading-none text-red-400 sm:text-3xl">
                🔴 {stats.offsidePct}% Offside
              </span>
              <span className="font-broadcast text-2xl font-extrabold uppercase italic leading-none text-blue-400 sm:text-3xl">
                {stats.onsidePct}% Onside 🔵
              </span>
            </div>
            <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full bg-gradient-to-r from-red-700 to-red-500 transition-all duration-700"
                style={{ width: `${stats.offsidePct}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-blue-700 transition-all duration-700"
                style={{ width: `${stats.onsidePct}%` }}
              />
            </div>
            <p className="font-telemetry mt-1.5 flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
              <span>
                Based on {stats.total} Stockley Park ref{stats.total === 1 ? '' : 's'}
              </span>
              {officialCall && (
                <span style={{ color: OFFICIAL_GOLD }}>Official: {officialCall.toUpperCase()}</span>
              )}
            </p>
          </div>

          {/* Verdict + commentary + rage meter */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-broadcast rounded px-2 py-0.5 text-xl font-extrabold uppercase italic ${
                  tone === 'red'
                    ? 'bg-red-600 text-white'
                    : tone === 'green'
                      ? 'bg-emerald-500 text-zinc-950'
                      : tone === 'amber'
                        ? 'bg-amber-400 text-zinc-950'
                        : 'bg-purple-600 text-white'
                }`}
              >
                {ruling.verdict}
              </span>
              {rulingPersona && (
                <span className={`font-telemetry rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${rulingPersona.accentClass}`}>
                  {PERSONA_EMOJI[rulingPersona.id]} {rulingPersona.name}
                </span>
              )}
            </div>
            {ruling.millimeter_measurement && (
              <p className="font-telemetry mt-2 text-xs font-bold text-emerald-300">📏 {ruling.millimeter_measurement}</p>
            )}
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">“{ruling.official_explanation}”</p>
            {ruling.conspiracy_rant && <p className="mt-1.5 text-xs italic leading-relaxed text-emerald-300/80">{ruling.conspiracy_rant}</p>}

            <div className={`mt-3 rounded-lg border p-2.5 ${myPersona.accentClass}`}>
              <p className="font-telemetry text-[9px] font-bold uppercase tracking-[0.2em] opacity-80">
                🎙️ Voice note · {myPersona.name} · {myPersona.styleTitle}
              </p>
              <p className="mt-1 text-sm font-medium leading-snug text-white">{commentary(persona, result, gapMm)}</p>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between">
                <span className="font-telemetry text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Rage meter · {voteTotal} vote{voteTotal === 1 ? '' : 's'}
                </span>
                {riot && (
                  <span className="font-telemetry animate-riot-flash rounded bg-red-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    🚨 Riot imminent
                  </span>
                )}
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['robbery', 'fair'] as const).map((v) => {
                  const mine = myVote === v;
                  const count = v === 'robbery' ? voteCounts.robbery : voteCounts.fair;
                  return (
                    <button
                      key={v}
                      type="button"
                      disabled={Boolean(myVote)}
                      onClick={() => void castVote(v)}
                      className={`font-broadcast flex items-center justify-between rounded-md border px-3 py-2 text-lg font-bold uppercase transition active:scale-95 disabled:cursor-default ${
                        mine
                          ? v === 'robbery'
                            ? 'border-red-400 bg-red-600 text-white'
                            : 'border-emerald-300 bg-emerald-500 text-zinc-950'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 disabled:opacity-60'
                      }`}
                    >
                      <span>{v === 'robbery' ? '🤬 Robbery' : '✅ Fair call'}</span>
                      <span className="font-telemetry text-sm">{count}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-emerald-500/40">
                <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${robberyPct}%` }} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={next}
            className="font-broadcast animate-cta-glow w-full rounded-xl border-2 border-purple-300 bg-gradient-to-r from-purple-600 via-fuchsia-600 to-emerald-600 px-4 py-4 text-2xl font-extrabold uppercase italic tracking-wide text-white transition active:scale-[0.98] sm:text-3xl"
          >
            {isLast ? 'Finish shift & see leaderboard 🏆 →' : `Next scenario (${index + 2} / ${total}) →`}
          </button>
          <p className="font-telemetry text-center text-[10px] uppercase tracking-wider text-zinc-600">
            Playing as {playerName || 'Armchair Ref'}
          </p>
        </div>
      )}
    </div>
  );
}

function Legend({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="font-telemetry flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/80 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-200">
      <span
        className="inline-block h-0 w-5"
        style={{ borderTop: `3px ${dashed ? 'dashed' : 'solid'} ${color}`, boxShadow: `0 0 8px ${color}` }}
      />
      {label}
    </span>
  );
}
