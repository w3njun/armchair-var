import { useEffect, useRef, useState } from 'react';

const views = {
  offside: ['Pass & back line', 'Level with the line', 'Find the first touch of the pass. Compare playable body parts with the ball and second-last opponent.'],
  interference: ['Path of the ball', 'Keeper’s sightline', 'Check whether the player affects an opponent’s view or ability to challenge.'],
  penalty: ['Approach & box line', 'Contact close-up', 'Watch the approach at full speed. Slow down to locate the first contact relative to the area and the ball.'],
  handball: ['Ball flight & movement', 'Arm close-up', 'Track any deflection and the arm’s movement at full speed. Use a reverse angle to isolate the point of contact.'],
  card: ['Full-speed incident', 'Reverse close-up', 'Use normal speed for intensity and context. Check contact in slow motion. For words or gestures, seek a separate report.'],
  foul: ['Full-speed challenge', 'Contact close-up', 'Watch both players’ movement before judging the impact. Check the point of contact from the opposite side.'],
  'goal-line': ['Shot & clearance', 'Along the goal line', 'Look for the entire ball beyond the line. Flag perspective uncertainty or missing technology evidence.'],
  boundary: ['Build-up', 'Along the boundary', 'Track the entire ball, including the overhang. A sideline crop alone may be inconclusive.'],
  restart: ['Sequence & signals', 'Ball & first touch', 'Check the timing of the signal, the restart and the order of touches.'],
};

export type Kind = keyof typeof views;

interface AngleProps {
  name: string;
  slot: number;
  setMark: (clip: HTMLVideoElement | null) => void;
}

function Angle({ name, slot, setMark }: AngleProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File>();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [slow, setSlow] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const [mark, setTime] = useState<number>();

  useEffect(() => {
    const player = video.current;
    if (!file || !player) return;
    const url = URL.createObjectURL(file);
    player.src = url;
    return () => {
      player.pause();
      player.removeAttribute('src');
      player.load();
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function change(next?: File) {
    setReady(false);
    setFailed(false);
    setZoom(false);
    setSlow(false);
    setOrigin('50% 50%');
    setTime(undefined);
    setMark(null);
    setFile(next);
  }

  function step(delta: number) {
    const player = video.current!;
    player.pause();
    player.currentTime = Math.max(0, Math.min(player.duration, player.currentTime + delta));
  }

  return <section className="angle-slot">
    <h3>0{slot + 1} · {name}</h3>
    <div className="viewer" hidden={!file || failed}>
      <video controls={!zoom} playsInline muted ref={video} aria-label={name}
        style={{ transform: zoom ? 'scale(2)' : 'none', transformOrigin: origin }}
        onLoadedMetadata={() => setReady(true)} onRateChange={event => setSlow(event.currentTarget.playbackRate === .25)}
        onError={() => { setMark(null); setFailed(true); }} />
      {zoom && <button className="crop" aria-label="Reposition crop" onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        const [left, top] = origin.split(' ').map(parseFloat);
        const adjust = (start: number, offset: number) => Math.min(100, Math.max(0, start + offset * 100));
        setOrigin(`${adjust(left, (event.clientX - rect.left) / rect.width - .5)}% ${adjust(top, (event.clientY - rect.top) / rect.height - .5)}%`);
      }} />}
    </div>
    {failed && <p role="alert">Can’t play this file. Try a browser-compatible MP4 or WebM.</p>}
    {ready && !failed && <>
      <div className="tools">
        <button onClick={() => step(-.04)}>−40 ms</button>
        <button onClick={() => step(.04)}>+40 ms</button>
        <button aria-pressed={slow} onClick={() => { video.current!.playbackRate = slow ? 1 : .25; }}>¼ speed</button>
        <button aria-pressed={zoom} onClick={() => { video.current!.pause(); setZoom(!zoom); }}>2× crop</button>
        <button onClick={() => {
          const player = video.current!;
          player.pause();
          setTime(player.currentTime);
          setMark(player);
        }}>{mark === undefined ? 'Mark moment' : `Marked ${mark.toFixed(2)}s`}</button>
      </div>
      {zoom && <p>Tap to centre the crop. Turn off 2× to resume playback.</p>}
    </>}
    <div className="tools">
      <label className="attach">{file ? 'Replace clip' : '+ Open local clip'}
        <input aria-label={`Choose ${name} video`} type="file" accept="video/*" onChange={event => {
          const selected = event.target.files?.[0];
          event.target.value = '';
          if (selected) change(selected);
        }} />
      </label>
      {file && <button onClick={() => change()}>Remove</button>}
    </div>
  </section>;
}

export function Angles({ kind }: { kind: Kind }) {
  const [wide, detail, guidance] = views[kind];
  const [marks, setMarks] = useState(new Map<number, { player: HTMLVideoElement; time: number }>());
  function compare(offset: number) {
    for (const { player, time } of marks.values()) {
      player.pause();
      player.currentTime = Math.max(0, Math.min(player.duration, time + offset));
    }
  }
  return <>
    <p>{guidance}</p>
    <div className="angles">
      {[wide, detail].map((name, slot) => <Angle key={slot} name={name} slot={slot} setMark={player => {
        const next = new Map(marks);
        if (player) next.set(slot, { player, time: player.currentTime });
        else next.delete(slot);
        setMarks(next);
      }} />)}
    </div>
    {marks.size === 2 && <div className="tools">
      <button onClick={() => compare(-.2)}>Both −0.2s</button>
      <button onClick={() => compare(0)}>Compare marked moments</button>
      <button onClick={() => compare(.2)}>Both +0.2s</button>
    </div>}
    <p className="hint">Use authorised videos. Mark the same moment in both clips to compare. Files stay on this device and disconnect when you close this review.</p>
  </>;
}
