import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, ScanLine } from 'lucide-react';
import { drawReplay } from '../tactics/replay';
import { gameScene } from '../tactics/plays';
import { lead, tail } from '../tactics/scene';
import type { ReviewChallenge } from './decisions';
import { stadiumTextures } from './stadium';

interface Props {
  challenge: ReviewChallenge;
  phase: 'preview' | 'run' | 'draw' | 'reveal';
  paused?: boolean;
  togglePause?: () => void;
}

const titles = { offsideReview: 'Offside check', card: 'Card review', goal: 'Goal check', penalty: 'Penalty check' };
const defaultAngle: Record<string, number> = {
  'estrada-keeper-2022': 2,
  'willock-byline-2023': 2,
  'mitoma-byline-2022': 2,
  'araujo-barcola-2024': 0,
  'lampard-bounce-2010': 2,
  'yamal-flick-2024': 2,
  'devic-clearance-2012': 2,
};

export default memo(function ReviewPitch({ challenge, phase, paused, togglePause }: Props) {
  const scene = useMemo(() => gameScene(challenge.id), [challenge.id]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<ReturnType<typeof stadiumTextures> | null>(null);
  const checking = phase === 'draw' || phase === 'reveal';
  const [selected, select] = useState<number | null>(null);
  const angle = selected ?? (checking ? defaultAngle[challenge.id] ?? 1 : 0);
  const [replay, setReplay] = useState(false);
  const playing = phase === 'run' || (phase === 'preview' && !paused) || replay;
  const elapsed = useRef(0);
  const slider = useRef<HTMLInputElement>(null);
  const [offset, seek] = useState(0);

  useLayoutEffect(() => {
    setReplay(false);
    seek(0);
    elapsed.current = 0;
  }, [phase]);

  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d');
    if (!brush) return;
    const textures = surface.current ??= stadiumTextures(false);
    const isolated = angle === 1 && (scene.kind === 'offside' || scene.shots[1][3] <= 4.5);
    let previous = performance.now();
    let frame = 0;
    const paint = (now: number) => {
      if (playing) elapsed.current += (now - previous) / 1000;
      previous = now;
      if (phase === 'preview') elapsed.current %= lead + tail;
      const finished = elapsed.current >= lead + tail;
      const time = (playing || phase === 'preview' && elapsed.current) && !finished ? elapsed.current - lead : offset;
      if (slider.current) slider.current.value = String(Math.round(time * 1000));
      drawReplay(challenge.id, brush, textures, scene, angle, time, { paused: !playing || finished, isolated, outline: false });
      if (playing && !finished) frame = requestAnimationFrame(paint);
      else if (finished && replay) setReplay(false);
    };
    paint(previous);
    return () => cancelAnimationFrame(frame);
  }, [challenge.id, scene, playing, replay, angle, phase, offset]);

  return <div className="pitch incident check-pitch">
    <div className="pitch-bar micro">
      <span><i />{titles[challenge.kind]}</span>
      <span>{challenge.minute ? [challenge.minute, challenge.match.score].join(' ') : scene.moment}</span>
      <span>{phase === 'preview' ? 'Recreation' : playing ? 'Replay' : phase === 'draw' ? 'Frozen' : 'Review'}</span>
      {togglePause && <button className="pause" onClick={togglePause} aria-label={paused ? 'Play sample' : 'Pause sample'}>
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>}
    </div>
    <div className="field">
      <canvas ref={canvas} width="1440" height="810" role="img" aria-label={`${challenge.name} · ${scene.shots[angle][0]} · ${challenge.match.setup}`} />
    </div>
    <div className="legend">
      {(['attack', 'defence'] as const).map(team => <span key={team}>
        <b style={{ background: scene.kits[team].shirt }} />{scene.kits[team].name}
      </span>)}
    </div>
    {checking && <>
      <div className="shot-switch" role="group" aria-label="Camera angle">
        {scene.shots.map(([label], index) => <button key={label} aria-pressed={index === angle}
          onClick={() => select(index)}><span>{index + 1}</span>{label}</button>)}
        <button aria-label={replay ? 'Freeze at incident' : 'Replay this angle'} onClick={() => {
          elapsed.current = 0;
          seek(0);
          setReplay(!replay);
        }}>{replay ? <Pause size={18} /> : <RotateCcw size={18} />}</button>
      </div>
      <div className="frame-control">
        <input ref={slider} type="range" aria-label="Scrub replay in milliseconds from incident"
          min={-lead * 1000} max={tail * 1000} step={40} defaultValue={0}
          onChange={event => { setReplay(false); seek(event.currentTarget.valueAsNumber / 1000); }} />
        <button aria-label="Return to incident" onClick={() => { setReplay(false); seek(0); }}>
          <ScanLine size={16} /> Key frame
        </button>
      </div>
    </>}
  </div>;
});
