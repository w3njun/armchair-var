import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Flag, Headset, Images, Pause, Play, Timer, Trophy, Video, X } from 'lucide-react';
import { playRefereeWhistle } from '../lib/audio';
import type { Call } from './decisions';
import ReviewPitch from './ReviewPitch';
import { choicesFor, judge, matchRuling, LIMIT_MS, MAX_POINTS, replayMs, WIDTH, type Challenge, type Result } from './challenges';
import { roomEnabled, track } from './room';
import type { Rival } from './rival';
import { totalScore } from './scores';
import Pitch from './Pitch';
import MatchStill, { hasPhoto } from './MatchStill';
import { Crowd, HeadToHead, Share, useTally } from './Social';

interface MatchProps {
  schedule: Challenge[];
  timed: boolean;
  club: string | null;
  /** True when this timed run is the five-call set from the link that opened the page. */
  challenge: boolean;
  rival: Rival | null;
  onFinish: () => void;
  onReplay: () => void;
  onPractice: (missed: Challenge[]) => void;
  onLeaderboard: (rounds: Result[]) => void;
}

function useDecision(challenge: Challenge, timed: boolean, result: Result | null, onSubmit: (result: Result) => void) {
  const [line, setLine] = useState<number | null>(null);
  const draft = useRef<number | null>(null);
  const [running, setRunning] = useState(true);
  const [remaining, setRemaining] = useState(LIMIT_MS);
  const clock = useRef<{ wall: number; start: number } | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timeout = window.setTimeout(() => setRunning(false), reduced ? 0 : replayMs(challenge));
    return () => window.clearTimeout(timeout);
  }, [challenge]);

  const elapsed = useCallback(() => {
    const time = clock.current;
    return time ? Math.max(Date.now() - time.wall, performance.now() - time.start) : 0;
  }, []);

  const submit = useCallback((choice: Call | null) => {
    if (!clock.current || (choice && !challenge.kind && draft.current === null)) return;
    const outcome = judge(challenge, choice, draft.current, elapsed(), timed);
    clock.current = null;
    onSubmit(outcome);
    playRefereeWhistle();
  }, [challenge, elapsed, timed, onSubmit]);

  const place = useCallback((position: number) => {
    if (!clock.current) return;
    if (timed && elapsed() >= LIMIT_MS) return submit(null);
    draft.current = position;
    setLine(position);
  }, [elapsed, submit, timed]);

  useLayoutEffect(() => {
    if (!running) clock.current = { wall: Date.now(), start: performance.now() };
    return () => { clock.current = null; };
  }, [running]);

  useEffect(() => {
    if (!timed || running || result) return;
    const tick = () => {
      const left = LIMIT_MS - elapsed();
      if (left <= 0) submit(null);
      else setRemaining(left);
    };
    const interval = window.setInterval(tick, 100);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [timed, running, result, elapsed, submit]);

  return { line, place, running, remaining, submit };
}

function useTitleFocus() {
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (!document.querySelector('dialog[open]')) title.current?.focus({ preventScroll: true });
  }, []);
  return title;
}

function Deano({ result }: { result: Result }) {
  const { match } = result.challenge;
  if (!match || !('deano' in match)) return null;
  const reaction = !result.choice ? 'timeout' : result.correct ? 'correct' : 'wrong';
  return (
    <aside className="deano">
      <div><Headset size={16} aria-hidden /><strong>Mikel Deano</strong> · Stockley Park <span>Satire</span></div>
      <p>“{match.deano[reaction]}”</p>
    </aside>
  );
}

function NextCall({ timed, last, advance, paused, toggle }: {
  timed: boolean; last: boolean; advance: () => void; paused: boolean; toggle: () => void;
}) {
  const [seconds, setSeconds] = useState(10);
  const label = !last ? 'Next call' : timed ? 'Full time' : 'See results';
  useEffect(() => {
    if (!timed || paused) return;
    const interval = window.setInterval(() => {
      if (!document.hidden && !document.querySelector('dialog[open]')) setSeconds(left => Math.max(0, left - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timed, paused]);
  useEffect(() => {
    if (!seconds) advance();
  }, [seconds, advance]);
  return (
    <div className="next-call">
      {timed && <button className="icon" aria-label={paused ? 'Resume automatic advance' : 'Pause automatic advance'} onClick={toggle}>
        {paused ? <Play /> : <Pause />}
      </button>}
      <button className="primary" onClick={advance}>
        {label}
        {timed && !paused && <span aria-hidden>in {seconds}s</span>} <ArrowRight />
      </button>
    </div>
  );
}

function Verdicts({ result, tally, detailed = false }: {
  result: Result; tally: ReturnType<typeof useTally>; detailed?: boolean;
}) {
  return <div className="verdicts">
    <div><b>Your call</b><strong>{result.choice ?? 'No call'}</strong></div>
    <div className="editor-call"><b>Armchair VAR</b><strong>{result.decision}</strong></div>
    <Crowd result={result} tally={tally} detailed={detailed} />
    <div><b>In the match</b><strong>{matchRuling(result.challenge)}</strong></div>
  </div>;
}

function Review({ result, timed, last, advance, tally, paused, setPaused }: {
  result: Result; timed: boolean; last: boolean; advance: () => void;
  tally: ReturnType<typeof useTally>; paused: boolean; setPaused: (paused: boolean) => void;
}) {
  const { challenge, choice, correct, decision } = result;
  const title = useTitleFocus();
  const offset = challenge.kind || result.boundary === null || result.line === null ? null : (result.line - result.boundary) * (challenge.match?.camera.direction ?? 1);
  return (
    <div className="review">
      <div role="status">
        <h2 ref={title} tabIndex={-1}>
          <em className={correct ? 'good' : 'miss'}>{!choice ? 'Time’s up' : correct ? 'Correct' : 'Incorrect'}</em>
          {timed ? <span>+{result.points} pts</span> : <span> · {decision}</span>}
        </h2>
        {!timed && <p>{challenge.explanation}</p>}
        {timed && correct && <p className="accuracy">Call +{result.base}{!challenge.kind && ` · Line +${result.precision}`} · Speed +{result.speed}</p>}
        {!timed && offset !== null && <p className="accuracy">{offset === 0 ? 'Your line was spot on.' : `Your line was ${Math.abs(offset)} ${Math.abs(offset) === 1 ? 'unit' : 'units'} ${offset < 0 ? 'left' : 'right'} of the reference.`}</p>}
      </div>
      {challenge.match && (timed
        ? <><Verdicts result={result} tally={tally} /><p className="match-fact">{challenge.match.verdict}</p></>
        : <p className="match-fact">Armchair VAR · {decision} / In the match · {matchRuling(challenge)}</p>)}
      {challenge.match && !hasPhoto(challenge.id) && <MatchStill id={challenge.id} onLeave={() => setPaused(true)} />}
      <Deano result={result} />
      <NextCall timed={timed} last={last} advance={advance} paused={paused} toggle={() => setPaused(!paused)} />
    </div>
  );
}

function Round({ challenge, timed, club, last, result, onSubmit, advance }: {
  challenge: Challenge; timed: boolean; club: string | null; last: boolean;
  result: Result | null; onSubmit: (result: Result) => void; advance: () => void;
}) {
  const { line, place, running, remaining, submit } = useDecision(challenge, timed, result, onSubmit);
  const tally = useTally(timed ? result : null, club);
  const [paused, setPaused] = useState(false);
  const [angles, setAngles] = useState(false);
  const evidence = !!result && hasPhoto(challenge.id);
  const disabled = running || (!challenge.kind && line === null);
  const choices = choicesFor(challenge);
  const { match } = challenge;
  const position = line ?? (!challenge.kind && match ? challenge.runner[0] : WIDTH / 2);
  const nudge = (by: number) => place(Math.min(WIDTH, Math.max(0, position + by * (match && 'camera' in match ? match.camera.direction : 1))));
  return (
    <div className="round">
      <div className="replay-stage">
        {evidence && <>
          <div className="evidence-switch" role="group" aria-label="Compare the incident">
            <button aria-pressed={!angles} onClick={() => setAngles(false)}><Images size={16} /> Match still</button>
            <button aria-pressed={angles} onClick={() => { setAngles(true); setPaused(true); }}>
              <Video size={17} /> {challenge.kind ? 'Replay angles' : 'Compare lines'}
            </button>
          </div>
          <div hidden={angles}>
            <MatchStill id={challenge.id} onLeave={() => setPaused(true)} />
          </div>
        </>}
        <div hidden={evidence && !angles}>
          {challenge.kind ? <ReviewPitch challenge={challenge} phase={result ? 'reveal' : running ? 'run' : 'draw'} />
            : <Pitch challenge={challenge} phase={result ? 'reveal' : running ? 'run' : 'draw'} line={line} onLine={place}
              median={tally && tally !== 'failed' ? tally.median : null} />}
          {!result && !challenge.kind && <div className="controls">
            <button className="icon" aria-label="Nudge line left" disabled={running} onClick={() => nudge(-1)}><ChevronLeft /></button>
            <span aria-live="polite">{running ? 'Watch the ringed runner' :
              line !== null ? 'Drag or use arrows to fine-tune' : match ? 'Tap a dot or drag your line' : 'Tap or drag to draw your line'}</span>
            <button className="icon" aria-label="Nudge line right" disabled={running} onClick={() => nudge(1)}><ChevronRight /></button>
          </div>}
        </div>
      </div>
      {result ? <Review result={result} timed={timed} last={last} advance={advance} tally={tally}
        paused={paused} setPaused={setPaused} /> : (
        <div className="decision">
          {timed && <div className={`timer ${remaining <= 4_000 ? 'urgent' : ''}`}>
            <span className="micro"><Timer size={17} /> {running ? 'Clock starts at the freeze' : 'Time left'}</span>
            <strong role="timer">{(Math.ceil(remaining / 100) / 10).toFixed(1)}s</strong>
            <div><div style={{ width: `${100 * remaining / LIMIT_MS}%` }} /></div>
          </div>}
          {match && <div className="context"><span className="micro">{match.competition} · {match.date}</span><p>{match.setup}</p></div>}
          <h2>{challenge.kind ? challenge.question : <>{challenge.match?.subject ?? 'No. 9'} offside<em>?</em></>}</h2>
          <p>{challenge.kind ? 'Make your own call. Switch angles to check the play.'
            : 'Mark the ball or second-last opponent, whichever is nearer goal. Level is onside.'}</p>
          <div className={`choices ${challenge.kind ? 'review-choices' : ''}`}>
            {choices.map((choice, index) => <button key={choice} data-call={choice} disabled={disabled} onClick={() => submit(choice)}>
              {!challenge.kind && (index === 0 ? <Check /> : <Flag />)}{choice[0].toUpperCase() + choice.slice(1)}
            </button>)}
          </div>
          <span className="hint">{running ? 'Watch the replay.' : disabled ? 'Place your line to unlock the call.' : match && hasPhoto(challenge.id) ? 'Lock in a call to see the match still.' : 'Tap a call to lock it in.'}</span>
        </div>
      )}
    </div>
  );
}

function Report({ round, timed, club }: { round: Result; timed: boolean; club: string | null }) {
  const { challenge, choice, decision, correct, elapsedMs, points, line } = round;
  const tally = useTally(timed ? round : null, club);
  return (
    <li>
      <details>
        <summary>
          {correct ? <Check className="good" aria-label="Correct" /> : <X className="miss" aria-label="Missed" />}
          <span>{challenge.name}<small>{choice ? `You · ${choice}` : 'Timed out'} · {timed ? 'Armchair VAR' : 'Answer'} · {decision}</small></span>
          {timed && <b>+{points}</b>}
        </summary>
        <div className="report">
          {challenge.kind ? <ReviewPitch challenge={challenge} phase="reveal" />
            : <Pitch challenge={challenge} phase="reveal" line={line} median={tally && tally !== 'failed' ? tally.median : null} />}
          {timed && <Verdicts result={round} tally={tally} detailed />}
          {challenge.match && <MatchStill id={challenge.id} />}
          <p>{challenge.explanation}</p>
          {challenge.match && <a href={challenge.match.source} target="_blank" rel="noopener noreferrer">Match source · {challenge.match.date} ↗</a>}
          {timed && <div className="breakdown">
            <span>Decision <b>+{round.base}</b></span>{!challenge.kind && <span>Line <b>+{round.precision}</b></span>}<span>{(elapsedMs / 1000).toFixed(1)}s <b>+{round.speed}</b></span>
          </div>}
          <Deano result={round} />
        </div>
      </details>
    </li>
  );
}

function Summary({ rounds, timed, onReplay, onPractice, club, rival, onLeaderboard }: {
  rounds: Result[]; timed: boolean; onLeaderboard: MatchProps['onLeaderboard'];
  club: string | null; rival: Rival | null;
  onReplay: MatchProps['onReplay']; onPractice: MatchProps['onPractice'];
}) {
  const title = useTitleFocus();
  const missed = rounds.filter(round => !round.correct).map(round => round.challenge);
  const { correct, score, elapsedMs } = totalScore(rounds);
  return (
    <section className="summary">
      <span className="eyebrow">{timed ? 'Full time' : 'Practice complete'}</span>
      <h1 ref={title} tabIndex={-1}>{correct} / {rounds.length} <em>correct</em></h1>
      {timed && <p><strong>{score} / {MAX_POINTS * rounds.length} pts</strong> · {(elapsedMs / 1000).toFixed(2)}s decision time</p>}
      {timed && rival && <HeadToHead rounds={rounds} rival={rival} />}
      {timed && <Share rounds={rounds} rival={rival} />}
      {roomEnabled && timed && <button className="score-rank" onClick={() => onLeaderboard(rounds)}>
        <Trophy size={17} /> Global leaderboard <ChevronRight size={17} />
      </button>}
      <p className="hint">{timed ? 'Scored against Armchair VAR. Open a call to compare the crowd and match rulings.' : 'Open a call to review the play.'}</p>
      <ol>{rounds.map(round => <Report key={round.challenge.id} round={round} timed={timed} club={club} />)}</ol>
      <button className="primary" onClick={onReplay}>{!timed ? 'Play against the clock' : 'Shuffle & play again'} <ArrowRight /></button>
      {missed.length > 0 && <button className="quiet" onClick={() => onPractice(missed)}>Practice {missed.length === 1 ? 'the missed call' : `${missed.length} missed calls`}</button>}
      <a className="quiet" href={import.meta.env.MODE === 'offline' ? location.pathname : '/'}>Back to kickoff</a>
    </section>
  );
}

export default function Match({ schedule, timed, club, challenge, rival, onReplay, onFinish, onPractice, onLeaderboard }: MatchProps) {
  const [rounds, setRounds] = useState<Result[]>([]);
  const [index, setIndex] = useState(0);
  const current = schedule[index];
  const last = index + 1 === schedule.length;
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [index]);
  const advance = useCallback(() => setIndex(index + 1), [index]);
  function submit(result: Result) {
    const played = [...rounds, result];
    setRounds(played);
    if (timed) track('call', result.choice ? 'answered' : 'timeout', { incident: result.challenge.id, value: index + 1 });
    if (last) {
      track('finish', !timed ? 'practice' : challenge ? 'challenge' : 'timed', { value: timed ? totalScore(played).score : 0 });
      onFinish();
    }
  }
  if (!current) return <Summary rounds={rounds} onLeaderboard={onLeaderboard} timed={timed} club={club} rival={timed ? rival : null}
    onReplay={onReplay} onPractice={onPractice} />;
  return (
    <section className="match">
      <div className="scoreline">
        <span className="micro">{timed ? 'Call' : 'Practice'} {index + 1}/{schedule.length}</span>
        <h1>{current.name}</h1>
      </div>
      <div className="progress" aria-hidden="true">
        {schedule.map((drill, position) => <i key={drill.id} className={rounds[position] ? rounds[position].correct ? 'right' : 'wrong' : index === position ? 'active' : ''} />)}
      </div>
      <Round key={current.id} challenge={current} club={club} timed={timed} last={last} result={rounds[index] ?? null}
        onSubmit={submit} advance={advance} />
    </section>
  );
}
