import { memo, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, SwitchCamera } from 'lucide-react';
import { HEIGHT, replayMs, WIDTH, reference, type OffsideChallenge as Challenge, type MatchChallenge, type Run } from './challenges';
import { cameraView, FRAME_HEIGHT, FRAME_WIDTH } from './camera';
import { markerAt } from './pose';
import Broadcast from './Broadcast';

type Phase = 'preview' | 'run' | 'draw' | 'reveal';

interface PitchProps {
  challenge: Challenge;
  phase: Phase;
  line?: number | null;
  median?: number | null;
  onLine?: (position: number) => void;
  paused?: boolean;
  togglePause?: () => void;
  reviewTime?: number;
}

function isMatch(challenge: Challenge): challenge is MatchChallenge {
  return challenge.match !== undefined;
}

function move([, , travel, drift]: Run) {
  return { '--start': `translate(${-travel}px, ${-drift}px)` } as CSSProperties;
}

function Player({ run, number }: { run: Run; number: number }) {
  const runner = number === 9;
  const attacking = runner || number === 8;
  const kit = attacking ? '#c2fb58' : '#ff775d';
  return (
    <g transform={`translate(${run[0]} ${run[1]})`}>
      <g className="move" style={move(run)}>
        <ellipse cy="10" rx="23" ry="18" fill="#041e24" opacity=".35" />
        {runner && <>
          <circle r="33" stroke={kit} strokeWidth="2" opacity=".72" fill="none" />
          <path d="M-10 -52H10L0 -39Z" fill={kit} />
        </>}
        <circle r="22" cy="3" fill="#112328" />
        <circle r="21" fill={kit} stroke="#102125" strokeWidth="3" />
        <circle r="17" stroke="white" strokeOpacity=".4" strokeWidth="1.5" fill="none" />
        <text y="8" fontSize="23" fontWeight="900" textAnchor="middle" fill="#101821">{number}</text>
        <path d="M0 -18v5M0 13v5" stroke="#102125" strokeWidth="2" />
      </g>
    </g>
  );
}

function TrainingPitch({ challenge, phase, line }: Pick<PitchProps, 'challenge' | 'phase' | 'line'>) {
  const prefix = useId();
  const { runner, opponents, ball } = challenge;
  const [ballX, ballY, travel, drift] = ball;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <defs>
        <pattern id={`${prefix}-grass`} width="128" height="450" patternUnits="userSpaceOnUse">
          <rect width="128" height="450" fill="#11634f" />
          <rect width="64" height="450" fill="#167057" />
          <path d="M0 0H128M64 0V450" stroke="#001e29" strokeOpacity=".08" />
        </pattern>
        <pattern id={`${prefix}-net`} width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 7V0H7" fill="none" stroke="white" strokeWidth="1.2" />
        </pattern>
        <radialGradient id={`${prefix}-light`} cx="55%" cy="44%" r="73%">
          <stop stopColor="#82f390" stopOpacity=".16" />
          <stop offset="1" stopColor="#001a24" stopOpacity=".55" />
        </radialGradient>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill={`url(#${prefix}-grass)`} />
      <rect width={WIDTH} height={HEIGHT} fill={`url(#${prefix}-light)`} />
      <g stroke="#dcffef" strokeWidth="2.5" fill="none" opacity=".68">
        <path d="M0 23H676V427H0M676 66H459V384H676M676 141H601V309H676" />
        <path d="M459 149a103 103 0 0 0 0 152M0 100A125 125 0 0 1 0 350M654 23a22 22 0 0 0 22 22M676 405a22 22 0 0 0-22 22" />
        <circle cx="527" cy="225" r="3" fill="white" />
        <path d="M676 179L705 186V264L676 271Z" fill={`url(#${prefix}-net)`} />
      </g>
      <path d="M676 179V271" stroke="white" strokeWidth="6" />
      <g className="at-touch">
        <path d={`M${ballX} ${ballY}L${runner[0]} ${runner[1]}`} stroke="#fff" strokeWidth="3" strokeDasharray="5 10" strokeLinecap="round" opacity=".8" />
        {phase === 'reveal' && <>
          <path d={`M${reference(challenge).boundary} 0V450`} stroke="#ffda59" strokeWidth="5" />
          <path d={`M${runner[0]} 0V450`} stroke="#c2fb58" strokeWidth="3" strokeDasharray="9 7" />
        </>}
      </g>
      {opponents.map((run, index) => <Player key={index} run={run} number={[1, 4, 2, 6][index]} />)}
      <Player run={[ballX - 32, ballY + 6, travel, drift]} number={8} />
      <Player run={runner} number={9} />
      <g transform={`translate(${ballX} ${ballY})`}>
        <g className="move" style={move(ball)}>
          <circle cy="3" r="12" fill="#0e2227" />
          <circle r="11" fill="white" stroke="#102125" strokeWidth="2" />
          <path d="M0 -5L5 -1 3 4H-3L-5 -1Z M-3 -10H3L0 -7ZM-10 0L-7 4H-10ZM10 0L7 4H10Z" fill="#101821" />
        </g>
      </g>
      {line != null && <g transform={`translate(${line} 0)`}>
        <path d="M0 0V450" stroke="#102125" strokeOpacity=".5" strokeWidth="6" />
        <path d="M0 0V450" stroke="white" strokeWidth="3" strokeDasharray={phase === 'draw' ? undefined : '14 6'} />
        <path d="M-11 0H11L0 14ZM-11 450H11L0 436Z" fill="white" />
      </g>}
    </svg>
  );
}

export default memo(function Pitch({ challenge, phase, line = null, median = null, onLine, paused, togglePause, reviewTime }: PitchProps) {
  const prefix = useId();
  const [tight, setTight] = useState(false);
  const { runner, opponents, ball, match } = challenge;
  const direction = match?.camera.direction ?? 1;
  const side = direction === 1 ? 'right' : 'left';
  const position = line ?? (match ? runner[0] : WIDTH / 2);
  const preview = phase === 'preview';
  const drawing = phase === 'draw';
  const showAnswer = phase === 'reveal';
  const target = match ? 'Ringed runner' : 'No. 9';
  const field = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (drawing && !document.querySelector('dialog[open]')) field.current?.focus({ preventScroll: true });
  }, [drawing]);
  const update = (value: number) => onLine?.(Math.min(WIDTH, Math.max(0, Math.round(value))));
  const place = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const across = (event.clientX - rect.left) / rect.width;
    const down = (event.clientY - rect.top) / rect.height;
    if (!isMatch(challenge)) return update(across * WIDTH);
    const { project, alongAt } = cameraView(challenge, 0, tight);
    const left = across * FRAME_WIDTH;
    const top = down * FRAME_HEIGHT;
    update(markerAt(challenge, project, [left, top]) ?? alongAt(left, top));
  };

  return (
    <div className={`pitch ${phase}${match ? ' incident' : ''}${paused ? ' paused' : ''}`} style={{ '--replay': `${replayMs(challenge)}ms` } as CSSProperties}>
      <div className="pitch-bar micro">
        <span><i /> {tight ? 'Close-up' : preview ? 'Recreation' : phase === 'run' ? 'Replay' : drawing ? 'Frozen' : 'Review'}</span>
        <span>{challenge.minute} {match?.score}</span>
        <span>{direction === -1 && <ArrowLeft size={16} />}{match?.attack ?? 'Attack'}{direction === 1 && <ArrowRight size={16} />}</span>
        {match && (drawing || showAnswer || reviewTime !== undefined) && <button className="angle" aria-label={tight ? 'Show wide angle' : 'Switch to close-up angle'} onClick={() => setTight(!tight)}>
          <SwitchCamera size={17} /> {tight ? 'Wide' : reviewTime !== undefined ? 'Close-up' : 'Cam 2'}
        </button>}
        {togglePause && <button className="pause" onClick={togglePause} aria-label={paused ? 'Play sample' : 'Pause sample'}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>}
      </div>
      <div ref={field} className="field" role={drawing ? 'slider' : 'img'}
        aria-label={drawing ? 'Place your offside line. Use arrow keys, hold Shift for steps of ten.' : `${target} attacks the goal on the ${side}`}
        aria-describedby={drawing ? `${prefix}-positions` : undefined}
        tabIndex={drawing ? 0 : undefined} aria-valuemin={drawing ? 0 : undefined} aria-valuemax={drawing ? WIDTH : undefined}
        aria-valuenow={drawing ? position : undefined} aria-valuetext={drawing && line === null ? 'Not placed' : undefined}
        onPointerDown={drawing ? (event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          place(event);
        } : undefined}
        onPointerMove={drawing ? (event) => {
          if (event.isPrimary && event.currentTarget.hasPointerCapture(event.pointerId)) place(event);
        } : undefined}
        onKeyDown={drawing ? (event) => {
          const step = event.shiftKey ? 10 : 1;
          const positions: Record<string, number> = { ArrowLeft: position - step * direction, ArrowRight: position + step * direction, ArrowUp: position + step, ArrowDown: position - step, Home: 0, End: WIDTH };
          if (!Object.hasOwn(positions, event.key)) return;
          event.preventDefault();
          update(positions[event.key]);
        } : undefined}>
        {isMatch(challenge)
          ? <Broadcast challenge={challenge} phase={phase} paused={paused} tight={tight} line={line} median={median} reviewTime={reviewTime} />
          : <TrainingPitch challenge={challenge} phase={phase} line={line} />}
      </div>
      {drawing && <span id={`${prefix}-positions`} hidden>Attacking {side}. Pitch coordinates increase toward goal. {match && 'Player positions mark the nearest playable part to goal, excluding arms and hands.'} {target} at {runner[0]}, ball at {ball[0]}, opponents at {opponents.map(([across]) => across).join(', ')}.</span>}
      <div className="legend">
        <span><b /> {match && showAnswer ? 'Runner' : target}</span>
        {!showAnswer && <span><b className="rivals" style={{ background: match?.defendingKit[0] }} /> Opponents</span>}
        {showAnswer && <span><b className="boundary" /> Reference</span>}
        {!preview && (drawing || line !== null) && <span><b className="mine" /> Your line</span>}
        {median !== null && <span><b className="median" /> Crowd</span>}
      </div>
    </div>
  );
});
