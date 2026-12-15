import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, BookOpenText, CirclePlay } from 'lucide-react';
import { matchday, reference, replayMs, type MatchChallenge } from '../src/game/challenges';
import { release } from '../src/game/pose';
import Pitch from '../src/game/Pitch';
import MatchStill from '../src/game/MatchStill';
import type { IncidentStill } from '../src/game/stills';
import styles from '../src/game/room.css?inline';
import { Angles, type Kind } from './Angles';
import { Sequence } from './Sequence';
import type { Reconstruction } from '../src/tactics/scene';
import { drafts } from './drafts';
import type { Evidence } from './evidence';
import reviewStyles from './review.css?inline';

interface Incident extends Evidence {
  still?: IncidentStill;
  scene?: Reconstruction;
  id: string;
  kind: Kind;
  fixture: string;
  players: string;
  question: string;
  date: string;
  source: string;
  matchRuling: string;
  gameDecision?: string;
  laterReview: string;
}

function Replay({ challenge, revealed, hide }: { challenge: MatchChallenge; revealed: boolean; hide: () => void }) {
  const [clock, setClock] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches
    ? { playing: false, time: release } : { playing: true, time: 0 });
  const [rate, setRate] = useState(1);
  const [line, place] = useState<number | null>(null);
  const duration = replayMs(challenge);
  const playing = !revealed && clock.playing;
  const time = revealed ? release : clock.time;
  const frozen = !playing && time === release;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(advance);
    function advance(now: number) {
      const elapsed = Math.max(0, now - last) * rate / duration;
      last = now;
      setClock(previous => {
        const next = previous.time + elapsed;
        return next >= .78 ? { playing: false, time: release } : { playing: true, time: next };
      });
      frame = requestAnimationFrame(advance);
    }
    return () => cancelAnimationFrame(frame);
  }, [playing, rate, duration]);

  function seek(next: number, play = false) {
    hide();
    setClock({ playing: play, time: next });
  }

  return <>
    <h3>Game reconstruction · Not match footage</h3>
    <Pitch challenge={challenge} phase={revealed ? 'reveal' : frozen ? 'draw' : 'run'} reviewTime={time}
      line={frozen ? line : null} onLine={place} />
    <div className="timeline">
      <input type="range" aria-label="Reconstruction time" min="0" max={duration * .78} step="1" value={Math.round(time * duration)}
        onChange={event => seek(event.target.valueAsNumber / duration)} />
      <span>{(time * duration / 1000).toFixed(2)}s</span>
    </div>
    <div className="tools">
      <button className="playback" onClick={() => seek(frozen || time >= .78 ? 0 : time, !playing)}>
        {playing ? 'Pause' : frozen || time >= .78 ? 'Play move' : 'Resume'}
      </button>
      <button onClick={() => seek(release)}>Freeze at pass</button>
      <button aria-pressed={rate === .25} onClick={() => setRate(rate === 1 ? .25 : 1)}>¼ speed</button>
    </div>
    <p className="hint">{revealed ? `Reference: ${reference(challenge).decision}. ${line === null ? '' : `Line error: ${Math.abs(reference(challenge).boundary - line)} units.`}`
      : frozen ? 'Draw your line here. Change camera to check the same instant.' : 'The move returns to the pass. Switch angle at any point.'}</p>
  </>;
}

function EventLinks({ record }: { record: Incident }) {
  const video = record.videos.length > 0;
  const Icon = video ? CirclePlay : BookOpenText;
  const links = video ? record.videos : [['Read match report', record.source]];
  return <section className="event-links" aria-label="Actual event">
    <div><strong>Actual event</strong><small>{video ? 'Opens on publisher site' : 'Report only · No video'}</small></div>
    {links.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noreferrer">
      <Icon size={20} aria-hidden="true" />{label}<ArrowUpRight size={16} aria-hidden="true" />
    </a>)}
    {record.coverage === 'highlights' && <small>Highlights may not include the incident or the decisive angle.</small>}
  </section>;
}

function Inspector({ record }: { record: Incident }) {
  const challenge = [...matchday, ...drafts].find(item => item.id === record.id);
  const [revealed, setRevealed] = useState(false);
  return <>
    <div className="micro">{record.date} · {record.kind} · {record.players}</div>
    <p className="prompt">{record.question}</p>
    <div className="desk">
      <div className="media">
        <EventLinks record={record} />
        {record.still && <MatchStill id={record.id} still={record.still} />}
        {challenge && <Replay challenge={challenge} revealed={revealed} hide={() => setRevealed(false)} />}
        {record.scene && <Sequence id={record.id} scene={record.scene} />}
        <section className="source">
          <h3>Source notes</h3>
          {!challenge && !record.scene && <p className="hint">Research only · No animation or scored answer.</p>}
          {record.focus && <p>{record.focus}</p>}
          {record.videos.length ? <p className="hint">Access may vary by region or subscription. Titles may reveal the ruling.</p>
            : <p>The written source alone may not settle this call.</p>}
          <div className="links">{record.videos.length > 0 && <a href={record.source} target="_blank" rel="noreferrer">Match report ↗</a>}
            {record.followUp && <a href={record.followUp} target="_blank" rel="noreferrer">Additional coverage ↗</a>}</div>
        </section>
        <details open={!challenge && !record.scene}><summary>Compare local angles</summary><Angles kind={record.kind} /></details>
      </div>
      <aside>
        <h3>Make your assessment</h3>
        <p>Check the law on the match date. If the evidence doesn’t settle it, choose Inconclusive.</p>
        <slot name="editor" />
        <button className="reveal" onClick={() => setRevealed(!revealed)} aria-expanded={revealed}>
          {revealed ? 'Hide findings' : challenge || record.gameDecision ? 'Reveal ruling & game answer' : 'Reveal match ruling'}
        </button>
        {revealed && <div className="findings" role="status">
          {record.gameDecision && <h3>Armchair VAR answer · {record.gameDecision}</h3>}
          <h3>Match ruling</h3><p>{record.matchRuling}</p>
          <h3>Later assessment</h3><p>{record.laterReview === '—' ? 'None recorded in the bank.' : record.laterReview}</p>
          {challenge && <><h3>Illustrative game answer · {reference(challenge).decision}</h3><p>{challenge.explanation}</p></>}
        </div>}
        <div className="reading">
          <a href="https://www.theifab.com/documents/" target="_blank" rel="noreferrer">IFAB laws archive ↗</a>
        </div>
        <p className="hint">Notes save in this browser only. No votes, scores or publishing.</p>
      </aside>
    </div>
  </>;
}

export function mount(container: HTMLElement, record: Incident) {
  const root = createRoot(container.shadowRoot ?? container.attachShadow({ mode: 'open' }));
  root.render(<>
    <style>{styles.replace(':root', ':host')}{reviewStyles}</style>
    <Inspector record={record} />
  </>);
  return () => root.unmount();
}
