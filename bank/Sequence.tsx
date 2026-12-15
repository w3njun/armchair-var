import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CircleDashed, Scan, Video } from 'lucide-react';
import { stadiumTextures } from '../src/game/stadium';
import { drawReplay } from '../src/tactics/replay';
import { lead, tail, type Reconstruction } from '../src/tactics/scene';
import type { Strip } from '../src/tactics/kits';

function Key({ strip }: { strip: Strip }) {
  const { shirt, stripe, sleeves, pattern, name } = strip;
  const background = stripe ? `linear-gradient(${pattern === 'hoops' ? 0 : 90}deg, ${shirt} 33%, ${stripe} 33% 67%, ${shirt} 67%)`
    : sleeves ? `linear-gradient(90deg, ${sleeves} 18%, ${shirt} 18% 82%, ${sleeves} 82%)` : shirt;
  return <span><i style={{ background }} />{name}</span>;
}

export function Sequence({ id, scene }: { id: string; scene: Reconstruction }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<ReturnType<typeof stadiumTextures> | null>(null);
  const [angle, setAngle] = useState(0);
  const [isolation, setIsolation] = useState(() => scene.shots.map((shot, index) => index === 1 && shot[3] <= 4.5));
  const isolated = isolation[angle] && scene.support.length > 0;
  const [outline, setOutline] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [clock, setClock] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches
    ? { playing: false, time: 0 } : { playing: true, time: -lead });
  const { time, playing } = clock;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(step);
    function step(now: number) {
      const elapsed = Math.min(100, Math.max(0, now - last)) / 1000 * speed;
      last = now;
      setClock(previous => {
        const next = previous.time + elapsed;
        return next >= tail ? { playing: false, time: 0 } : { playing: true, time: next };
      });
      frame = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d');
    if (brush) drawReplay(id, brush, surface.current ??= stadiumTextures(false), scene, angle, time, { paused: !playing, isolated, outline });
  }, [id, scene, angle, time, playing, isolated, outline]);

  function seek(next: number, resume = false) {
    setClock({ time: Math.min(tail, Math.max(-lead, next)), playing: resume });
  }

  return <section className="sequence" aria-label="Draft animation">
    <div className="sequence-head">
      <h3><Video size={19} aria-hidden="true" /> Camera angles</h3>
      <span>Tactical draft · Not footage</span>
    </div>
    <div className="cameras" role="group" aria-label="Camera angle">
      {scene.shots.map(([label], index) => <button key={label} aria-pressed={angle === index}
        onClick={() => setAngle(index)}><span aria-hidden="true">0{index + 1}</span>{label}</button>)}
    </div>
    <canvas ref={canvas} width="1440" height="810" role="img" aria-label={`${scene.shots[angle][0]} · ${scene.cue}`} />
    <div className="team-key">
      {(['attack','defence','keeper','referee'] as const).map(team =>
        (scene.actors.some(person => person.team === team) || !isolated && scene.support.some(person => person.team === team)) &&
        <Key key={team} strip={scene.kits[team]} />)}
      <div className="overlays">
        {scene.ball.length > 0 && <button aria-pressed={outline} onClick={() => setOutline(!outline)}>
          <CircleDashed size={16} aria-hidden="true" />Ball outline
        </button>}
        {scene.support.length > 0 && <button aria-pressed={isolated} onClick={() =>
          setIsolation(current => current.map((value, index) => index === angle ? !value : value))}>
          <Scan size={16} aria-hidden="true" />{isolated ? 'Show full play' : 'Isolate action'}
        </button>}
      </div>
    </div>
    <div className="timeline">
      <input type="range" aria-label="Seconds from key moment" min={-lead*1000} max={tail*1000} step="1" value={Math.round(time*1000)}
        onChange={event => seek(event.target.valueAsNumber / 1000)} />
      <span>{time > 0 ? '+' : ''}{time.toFixed(2)}s</span>
    </div>
    <div className="tools">
      <button className="playback" onClick={() => seek(!playing && (time === 0 || time === tail) ? -lead : time, !playing)}>
        {playing ? 'Pause' : time === 0 || time === tail ? 'Replay' : 'Resume'}</button>
      <button onClick={() => seek(0)}>Freeze · {scene.moment}</button>
      <button aria-pressed={speed === .25} onClick={() => setSpeed(speed === 1 ? .25 : 1)}>¼ speed</button>
      <button aria-label="Back 40 milliseconds" disabled={time <= -lead} onClick={() => seek(time - .04)}>−40 ms</button>
      <button aria-label="Forward 40 milliseconds" disabled={time >= tail} onClick={() => seek(time + .04)}>+40 ms</button>
    </div>
    <p>{scene.cue}</p>
    <p className="hint">Positions, kit details and timing are estimates, not tracking data. {scene.kind === 'offside'
      ? 'Dots mark the leading playable edges of the runner (lime) and second-last opponent (white).'
      : 'Focus markers are not evidence of contact or a ruling.'} Check the source before signing off.</p>
  </section>;
}
