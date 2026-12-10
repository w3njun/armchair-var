import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Mic, RotateCcw, Ruler, Siren, X } from 'lucide-react';
import {
  fetchCrowdLines,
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
import { averageLine, isValidLine, lineGapMm, linePerpDistance } from './lineArt';
import { ClayReactionCard } from './BroadcastStinger';
import RefereeAvatar, { OnAirEqualizer } from './RefereeAvatar';
import { verdictTone } from './RulingCard';
import ScenarioCanvas, { CONSENSUS_PURPLE, OFFICIAL_GOLD, type RevealOverlay } from './ScenarioCanvas';
import {
  LOCAL_SCENARIOS,
  SHIFT_SIZE,
  buildScenarios,
  markScenarioSeen,
  readSeenScenarioIds,
  type ScenarioDeal,
} from './scenarioData';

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
const LOAD_TIMEOUT_MS = 4000;

export const OFFSIDE_COLOR = '#ff2882';
export const ONSIDE_COLOR = '#2f8cff';

async function fetchChallengeBank(): Promise<VarRuling[]> {
  const { data, error } = await supabase
    .from('var_rulings')
    .select('*')
    .eq('is_challenge', true)
    .order('scenario_order', { ascending: true, nullsFirst: false })
    .limit(300);
  if (error) throw new Error(error.message);
  return (data as VarRuling[]) ?? [];
}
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
  const [deal, setDeal] = useState<ScenarioDeal>(() =>
    isSupabaseConfigured ? { scenarios: [], bankTotal: 0 } : { scenarios: LOCAL_SCENARIOS, bankTotal: LOCAL_SCENARIOS.length }
  );
  const [source, setSource] = useState<'loading' | 'live' | 'local'>(isSupabaseConfigured ? 'loading' : 'local');
  const resolvedRef = useRef(!isSupabaseConfigured);
  const scenarios = deal.scenarios;

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'draw' | 'reveal'>('draw');
  const [call, setCall] = useState<CrowdCall>('offside');
  const [draft, setDraft] = useState<NormalizedLine | null>(null);
  /** Bumps each time the ref draws another line on the same scenario (replays the reveal). */
  const [attempt, setAttempt] = useState(0);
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

  /* ---- deal the shift from the Supabase challenge bank (fallback: 6 local real calls) ---- */
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    const fallbackToLocal = () => {
      if (cancelled || resolvedRef.current) return;
      resolvedRef.current = true;
      setDeal({ scenarios: LOCAL_SCENARIOS, bankTotal: LOCAL_SCENARIOS.length });
      setSource('local');
    };
    const timer = window.setTimeout(fallbackToLocal, LOAD_TIMEOUT_MS);

    (async () => {
      try {
        const rows = await fetchChallengeBank();
        if (cancelled || resolvedRef.current) return;
        const dealt = buildScenarios(rows, SHIFT_SIZE, readSeenScenarioIds());
        const remote = dealt.scenarios.some((s) => !s.isLocal);
        resolvedRef.current = true;
        window.clearTimeout(timer);
        setDeal(dealt);
        setSource(remote ? 'live' : 'local');
        const ids = dealt.scenarios.filter((s) => !s.isLocal).map((s) => s.ruling.id);
        if (ids.length > 0) {
          const lines = await fetchCrowdLines(ids);
          if (cancelled) return;
          setCrowdLines((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...lines.filter((l) => !seen.has(l.id))];
          });
        }
      } catch (err) {
        console.warn('[armchair-var] challenge bank unavailable, using local real-match calls', err);
        window.clearTimeout(timer);
        fallbackToLocal();
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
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
    markScenarioSeen(ruling.id);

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
      ? Math.max(0, Math.min(100, Math.round(100 - linePerpDistance(draft, s.consensus) * 320)))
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

  /** Stay on this scenario and draw again — previous lines remain in the crowd to build consensus. */
  const drawAnother = () => {
    setPhase('draw');
    setDraft(null);
    setSaveState('idle');
    setAttempt((a) => a + 1);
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

  /* ---- loading state (brief — falls back to the local real-match bank) ---- */
  if (!scenario || !ruling) {
    return (
      <div className="clip-corner mx-auto max-w-2xl border border-white/10 bg-[#0b0d14] p-6 text-center sm:p-10">
        <p className="font-telemetry flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-[#04f5ff]">
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-[#ff2882]" /> Connecting to Stockley Park
        </p>
        <h2 className="font-broadcast mt-2 text-4xl font-extrabold uppercase leading-none text-white sm:text-5xl">
          Dealing your matchday calls
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
          Pulling real offside calls and crowd lines from the live bank…
        </p>
        <div className="mx-auto mt-5 h-1 w-48 overflow-hidden bg-white/10">
          <div className="h-full w-full animate-pulse bg-[#00ff85]" />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onQuit}
            className="font-telemetry border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-white/40 hover:text-white"
          >
            Back to matchday
          </button>
          {onUpload && (
            <button
              type="button"
              onClick={onUpload}
              className="font-telemetry px-2 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-500 hover:text-zinc-200"
            >
              Custom clip instead
            </button>
          )}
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
  const callColor = call === 'offside' ? OFFSIDE_COLOR : ONSIDE_COLOR;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Scorebug / progress */}
      <div className="mb-3 overflow-hidden border border-white/10 bg-[#0b0d14]">
        <div className="flex items-stretch">
          <div className="clip-slant flex shrink-0 flex-col justify-center bg-[#37003c] py-2 pl-3 pr-6 sm:pl-4 sm:pr-8">
            <span className="font-telemetry text-[9px] font-bold uppercase tracking-[0.25em] text-[#00ff85]">Call</span>
            <span className="font-broadcast text-3xl font-extrabold leading-none text-white sm:text-4xl">
              {index + 1}
              <span className="text-lg text-white/50"> / {total}</span>
            </span>
          </div>
          <div className="min-w-0 flex-1 px-3 py-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className={`font-telemetry flex items-center gap-1.5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  realtime === 'live' ? 'bg-[#00ff85]/12 text-[#00ff85]' : 'bg-white/5 text-zinc-400'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${realtime === 'live' ? 'animate-blink bg-[#00ff85]' : 'bg-zinc-500'}`} />
                {realtime === 'live' ? 'Crowd sync live' : source === 'local' ? 'Matchday bank · local' : 'Syncing crowd'}
              </span>
              {deal.bankTotal > SHIFT_SIZE && (
                <span className="font-telemetry bg-[#04f5ff]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#04f5ff]">
                  Bank of {deal.bankTotal}
                </span>
              )}
            </div>
            <h2 className="font-broadcast mt-1 flex min-w-0 items-center gap-2 text-xl font-bold uppercase leading-none text-white sm:text-3xl">
              <span className="clip-slant-both shrink-0 bg-[#ff2882] px-2.5 py-0.5 text-lg text-white sm:text-2xl">{scenario.minute}</span>
              <span className="truncate">{scenario.title}</span>
            </h2>
          </div>
          <div className="flex shrink-0 flex-col items-end justify-center border-l border-white/10 px-3 sm:px-4">
            <span className="font-telemetry text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">Pts</span>
            <span key={runningScore} className="font-broadcast animate-pop-in text-3xl font-extrabold leading-none text-[#00ff85] sm:text-4xl">
              {runningScore}
            </span>
          </div>
          <button
            type="button"
            onClick={onQuit}
            className="grid w-10 shrink-0 place-items-center border-l border-white/10 text-zinc-500 transition hover:bg-white/5 hover:text-white"
            aria-label="Quit shift"
            title="Quit shift"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid gap-[3px] bg-black/40 p-[3px]" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {scenarios.map((sc, i) => {
            const r = results.find((x) => x.rulingId === sc.ruling.id);
            return (
              <div
                key={sc.ruling.id}
                className={`h-1.5 transition-all duration-500 ${
                  r ? (r.agreed ? 'bg-[#00ff85]' : 'bg-[#ff2882]') : i === index ? 'animate-pulse bg-[#04f5ff]' : 'bg-white/10'
                }`}
                title={r ? `${r.points} pts` : `Call ${i + 1}`}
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
            const color = red ? OFFSIDE_COLOR : ONSIDE_COLOR;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setCall(c)}
                className={`relative flex items-center gap-2.5 overflow-hidden border px-3 py-3 text-left transition active:scale-[0.98] ${
                  active ? 'border-transparent text-white' : 'border-white/10 bg-white/[0.03] text-zinc-500 hover:border-white/25 hover:text-zinc-300'
                }`}
                style={active ? { background: `linear-gradient(90deg, ${color}33, ${color}0d)`, boxShadow: `inset 0 0 0 1px ${color}` } : undefined}
              >
                <span className="h-8 w-1.5 shrink-0" style={{ background: active ? color : `${color}66` }} />
                <span className="min-w-0">
                  <span className="font-broadcast block text-lg font-extrabold uppercase leading-none sm:text-2xl">
                    {red ? 'Red line' : 'Blue line'}
                  </span>
                  <span className="font-telemetry block text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: active ? color : undefined }}>
                    {red ? 'Offside' : 'Onside'}
                  </span>
                </span>
                {active && <Check className="ml-auto h-5 w-5 shrink-0" style={{ color }} />}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Legend color={result?.userCall === 'offside' ? OFFSIDE_COLOR : ONSIDE_COLOR} label="Your line" dashed />
          <Legend color={CONSENSUS_PURPLE} label={`Crowd consensus · ${stats.total}`} />
          {officialLine ? (
            <button
              type="button"
              onClick={() => setShowOfficial((v) => !v)}
              aria-pressed={showOfficial}
              className={`font-telemetry ml-auto flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition active:scale-95 ${
                showOfficial ? 'border-[#facc15] bg-[#facc15] text-[#07090e]' : 'border-white/15 bg-white/5 text-zinc-400'
              }`}
            >
              {showOfficial ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Official VAR line {showOfficial ? 'on' : 'off'}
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
        revealKey={`${ruling.id}:${result?.userCall ?? ''}:${attempt}`}
      />

      {/* Phase A actions */}
      {phase === 'draw' && (
        <div className="mt-3">
          {draft ? (
            <div className="animate-fade-up grid grid-cols-[auto_1fr] gap-2">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="font-broadcast flex items-center gap-1.5 border border-white/15 bg-white/5 px-4 py-3 text-lg font-bold uppercase text-zinc-200 transition hover:border-white/40 active:scale-95 sm:text-xl"
              >
                <RotateCcw className="h-5 w-5" /> Try again
              </button>
              <button
                type="button"
                onClick={confirm}
                className="clip-slant font-broadcast group relative flex items-center justify-center gap-2 overflow-hidden px-4 py-3 pr-6 text-xl font-extrabold uppercase tracking-wide text-[#07090e] transition hover:brightness-110 active:scale-[0.99] sm:text-2xl"
                style={{ background: callColor === OFFSIDE_COLOR ? OFFSIDE_COLOR : '#00ff85' }}
              >
                Confirm call · {call === 'offside' ? 'Offside' : 'Onside'}
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
              </button>
            </div>
          ) : (
            <p className="font-telemetry text-center text-[11px] uppercase tracking-wider text-zinc-500">
              Pick red or blue, then drag along the key body part — or tap for a vertical line.
            </p>
          )}
        </div>
      )}

      {/* Phase B reveal panel */}
      {phase === 'reveal' && result && (
        <div className="animate-fade-up mt-3 space-y-3">
          {/* Stop-motion claymation broadcast reaction */}
          <ClayReactionCard
            kind={riot || !result.agreed ? 'riot' : result.userCall === 'offside' ? 'offside' : 'onside'}
            playKey={`${ruling.id}:${result.userCall}:${riot ? 'riot' : 'ok'}:${attempt}`}
            headline={
              riot
                ? 'RIOT IMMINENT · ABSOLUTE ROBBERY!'
                : !result.agreed
                  ? `CONTRARIAN! ${result.majorityPct}% WENT ${result.crowdMajority.toUpperCase()}`
                  : result.userCall === 'offside'
                    ? `FLAG UP! +${result.points} PTS · OFFSIDE`
                    : `PLAY ON! +${result.points} PTS · ONSIDE`
            }
            subline={
              result.agreed
                ? `With the crowd · ${result.proximityPct}% line precision · Tap cam to replay`
                : `Stood alone against ${stats.total} refs · Line match +${result.proximityPct} · Tap cam to replay`
            }
            compact
          />

          {/* Round score lower-third */}
          <div className="flex items-stretch overflow-hidden border border-white/10 bg-[#0b0d14]">
            <div
              className="clip-slant flex shrink-0 flex-col justify-center py-2.5 pl-3 pr-7 text-[#07090e]"
              style={{ background: result.agreed ? '#00ff85' : OFFSIDE_COLOR }}
            >
              <span className="font-telemetry text-[9px] font-bold uppercase tracking-[0.2em]">Round</span>
              <span className="font-broadcast text-3xl font-extrabold leading-none sm:text-4xl">+{result.points}</span>
            </div>
            <div className="min-w-0 flex-1 px-3 py-2.5">
              <p className="font-broadcast text-xl font-bold uppercase leading-tight text-white sm:text-2xl">
                {result.agreed ? 'With the crowd' : 'Contrarian call'} · {result.majorityPct}% went {result.crowdMajority}
              </p>
              <p className="font-telemetry mt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Call {result.agreed ? '+100' : '+0'} · Line match +{result.proximityPct} · Max {POINTS_PER_ROUND}
                {saveState === 'saving' && ' · Syncing your line…'}
                {saveState === 'saved' && ' · Line saved to crowd'}
                {saveState === 'error' && ' · Line sync failed'}
                {saveState === 'offline' && ' · Local crowd'}
              </p>
            </div>
          </div>

          {/* Crowd split */}
          <div className="border border-white/10 bg-[#0b0d14] p-3 sm:p-4">
            <p className="font-telemetry mb-2 text-[9px] font-bold uppercase tracking-[0.25em] text-zinc-500">Wisdom of the crowd</p>
            <div className="flex items-end justify-between gap-2">
              <span className="font-broadcast flex items-center gap-2 text-2xl font-extrabold uppercase leading-none sm:text-3xl" style={{ color: OFFSIDE_COLOR }}>
                <span className="h-5 w-1.5" style={{ background: OFFSIDE_COLOR }} />
                {stats.offsidePct}% Offside
              </span>
              <span className="font-broadcast flex items-center gap-2 text-2xl font-extrabold uppercase leading-none sm:text-3xl" style={{ color: ONSIDE_COLOR }}>
                {stats.onsidePct}% Onside
                <span className="h-5 w-1.5" style={{ background: ONSIDE_COLOR }} />
              </span>
            </div>
            <div className="mt-2 flex h-3 gap-[2px] overflow-hidden bg-white/5">
              <div className="h-full transition-all duration-700" style={{ width: `${stats.offsidePct}%`, background: OFFSIDE_COLOR }} />
              <div className="h-full transition-all duration-700" style={{ width: `${stats.onsidePct}%`, background: ONSIDE_COLOR }} />
            </div>
            <p className="font-telemetry mt-1.5 flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
              <span>
                {stats.total} Stockley Park ref{stats.total === 1 ? '' : 's'}
              </span>
              {officialCall && <span style={{ color: OFFICIAL_GOLD }}>Official: {officialCall}</span>}
            </p>
          </div>

          {/* Verdict + commentary + rage meter */}
          <div className="border border-white/10 bg-[#0b0d14] p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`clip-slant font-broadcast py-0.5 pl-2 pr-5 text-xl font-extrabold uppercase ${
                  tone === 'red'
                    ? 'bg-[#ff2882] text-white'
                    : tone === 'green'
                      ? 'bg-[#00ff85] text-[#07090e]'
                      : tone === 'amber'
                        ? 'bg-amber-400 text-[#07090e]'
                        : 'bg-[#37003c] text-white'
                }`}
              >
                {ruling.verdict}
              </span>
              {rulingPersona && (
                <span className="font-telemetry border border-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-zinc-300">
                  {rulingPersona.shortLabel}
                </span>
              )}
            </div>
            {ruling.millimeter_measurement && (
              <p className="font-telemetry mt-2 flex items-start gap-1.5 text-xs font-bold text-[#04f5ff]">
                <Ruler className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {ruling.millimeter_measurement}
              </p>
            )}
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">“{ruling.official_explanation}”</p>
            {ruling.conspiracy_rant && <p className="mt-1.5 text-xs italic leading-relaxed text-zinc-400">{ruling.conspiracy_rant}</p>}

            <div className="mt-3 flex items-start gap-3 border-l-2 border-[#00ff85] bg-[#37003c]/40 p-2.5">
              <RefereeAvatar persona={myPersona.id} size="md" active speaking />
              <div className="min-w-0 flex-1">
                <p className="font-telemetry flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-[#00ff85]">
                  <Mic className="h-3 w-3" /> Commentary · {myPersona.shortLabel} · {myPersona.styleTitle}
                  <span className="ml-auto">
                    <OnAirEqualizer persona={myPersona.id} />
                  </span>
                </p>
                <p className="mt-1 text-sm font-medium leading-snug text-white">{commentary(persona, result, gapMm)}</p>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between">
                <span className="font-telemetry text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Rage meter · {voteTotal} vote{voteTotal === 1 ? '' : 's'}
                </span>
                {riot && (
                  <span className="font-telemetry animate-riot-flash flex items-center gap-1 bg-[#ff2882] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    <Siren className="h-3 w-3" /> Riot imminent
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
                      className={`font-broadcast flex items-center justify-between border px-3 py-2 text-lg font-bold uppercase transition active:scale-95 disabled:cursor-default ${
                        mine
                          ? v === 'robbery'
                            ? 'border-[#ff2882] bg-[#ff2882] text-white'
                            : 'border-[#00ff85] bg-[#00ff85] text-[#07090e]'
                          : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/30 disabled:opacity-50'
                      }`}
                    >
                      <span>{v === 'robbery' ? 'Robbery' : 'Fair call'}</span>
                      <span className="font-telemetry text-sm">{count}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 h-1 overflow-hidden bg-[#00ff85]/30">
                <div className="h-full bg-[#ff2882] transition-all duration-500" style={{ width: `${robberyPct}%` }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button
              type="button"
              onClick={drawAnother}
              title="Draw another line on this call — every line joins the crowd consensus"
              className="font-broadcast flex items-center gap-1.5 border border-[#a855f7]/50 bg-[#a855f7]/10 px-3 py-4 text-lg font-bold uppercase leading-none text-white transition hover:border-[#a855f7] hover:bg-[#a855f7]/20 active:scale-95 sm:px-4 sm:text-xl"
            >
              <span className="text-[#c084fc]">+</span> Draw another line
            </button>
            <button
              type="button"
              onClick={next}
              className="clip-slant font-broadcast group flex w-full items-center justify-center gap-2 bg-[#00ff85] px-4 py-4 pr-8 text-2xl font-extrabold uppercase tracking-wide text-[#07090e] transition hover:brightness-110 active:scale-[0.99] sm:text-3xl"
            >
              {isLast ? 'Final whistle · see the table' : `Next call · ${index + 2} / ${total}`}
              <ArrowRight className="h-6 w-6 transition group-hover:translate-x-1" />
            </button>
          </div>
          <p className="font-telemetry text-center text-[10px] uppercase tracking-wider text-zinc-600">
            On duty: {playerName || 'Armchair Ref'}
          </p>
        </div>
      )}
    </div>
  );
}

function Legend({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="font-telemetry flex items-center gap-1.5 border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-200">
      <span className="inline-block h-0 w-5" style={{ borderTop: `3px ${dashed ? 'dashed' : 'solid'} ${color}` }} />
      {label}
    </span>
  );
}
