import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, CircleHelp, Clock3, Flag, Goal, Hand, Play, QrCode, RectangleVertical, Shirt, Trophy, Video, Volume2, VolumeX, X } from 'lucide-react';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './game/room.css';
import { isMuted, setMuted, unlockAudio } from './lib/audio';
import { CALL_POINTS, drills, LIMIT_MS, LINE_PENALTY, LINE_POINTS, lineup, roster, resolveRun, RUN_LENGTH, SPEED_POINTS, type Challenge, type Fixture, type Result } from './game/challenges';
import Leaderboard from './game/Leaderboard';
import { clubs } from './game/contract';
import { forgetVotes, roomEnabled, track } from './game/room';
import { parseRival, rivalParam, sameRun, type Rival } from './game/rival';
import { ShareLink } from './game/Social';
import Match from './game/Match';
import Pitch from './game/Pitch';
import ReviewPitch from './game/ReviewPitch';
import chair from './game/chair.svg';

const params = new URLSearchParams(window.location.search);
const requested = params.get('incident');
const rest = params.get('run');
const shared = rest ? resolveRun([requested, ...rest.split('.')]) : null;
const incident = roster.find(item => item.id === requested);
const warmup = drills.find(item => item.id === requested);
// A challenger's score only applies to the exact five calls it was earned on.
const rival = shared ? parseRival(params.get(rivalParam)) : null;
const landing = shared?.[0] ?? incident;
track('landing', shared ? 'challenge' : incident ? 'incident' : 'home', { incident: landing?.id, value: rival ? 1 : 0 });

function Guide({ onPlay }: { onPlay?: () => void }) {
  return <div className="guide">
    <div className="eyebrow">Before kickoff</div>
    <h2>You're the ref</h2>
    <p>You have <strong>{LIMIT_MS / 1000} seconds</strong> from the freeze. Match the Armchair VAR editor to score.</p>
    <ul>
      <li><Flag /><div><strong>Onside or offside</strong>Beyond both the ball and second-last opponent at the pass? Offside. Level is onside.</div></li>
      <li><Hand /><div><strong>Fouls &amp; penalties</strong>A trip or push in your own box can cost a penalty. For handball, check arm position and movement.</div></li>
      <li><RectangleVertical /><div><strong>Yellow or red</strong>Reckless tackle? Yellow. Excessive force? Red. Two yellows mean dismissal.</div></li>
      <li><Goal /><div><strong>Goal or out of play</strong>Check overhead. The whole ball must cross the line.</div></li>
      <li><Video /><div><strong>Check the angles</strong>Switch cameras or scrub while the clock runs. Use Inconclusive if the views don’t settle it.</div></li>
    </ul>
    <p className="guide-score">Then compare the crowd and match rulings.</p>
    {onPlay && <button className="primary" onClick={onPlay}>Kick off <ArrowRight /></button>}
  </div>;
}

function Help() {
  return <>
    <Guide />
    <details>
      <summary>Scoring &amp; offside lines</summary>
      <p>Each correct review earns {CALL_POINTS + LINE_POINTS} points and up to {SPEED_POINTS} for speed. In the line challenge, the right call earns {CALL_POINTS}. A perfect line adds {LINE_POINTS}, losing {LINE_PENALTY} for every unit off. The speed bonus drops with time and line error.</p>
      <p>Dots mark the leading playable body part, excluding hands and arms. Cam 2 zooms in. Use the arrows to fine-tune. Gold is our reference line, white is yours. Positions are illustrative.</p>
      <p>Wrong and late calls earn zero. Practice has no timer, score or vote. In training, use the marker centres.</p>
    </details>
  </>;
}

function CrowdSettings({ club, onChange }: { club: string | null; onChange: (value: string | null) => void }) {
  const [selection, setSelection] = useState(club ?? '');
  const [removal, setRemoval] = useState<'idle' | 'pending' | 'failed' | 'done'>('idle');
  return (
    <>
      <h2>Crowd voting</h2>
      <p>Everyone sees the crowd result after each timed call. Join to add your vote. Only your first vote counts. Practice and timeouts never cast votes.</p>
      <p>Joining sends your call, line, optional club and link source with a random ID stored in a 30-day cookie. Votes expire after 30 days. Club results need five other votes.</p>
      <select value={selection} aria-label="Club" onChange={event => setSelection(event.target.value)}>
        <option value="">No club selected</option>
        {clubs.map(name => <option key={name}>{name}</option>)}
      </select>
      <button className="primary" disabled={removal === 'pending'} onClick={() => onChange(selection)}>{club === null ? 'Join crowd' : 'Done'} <Check /></button>
      {club !== null && <button className="quiet" onClick={() => onChange(null)}>Stop sharing future calls</button>}
      <details>
        <summary>Remove past votes</summary>
        <p>Only votes linked to this browser’s current cookie can be removed here. This won’t affect your leaderboard score.</p>
        <button className="quiet" disabled={removal === 'pending' || removal === 'done'} onClick={async () => {
          setRemoval('pending');
          try { await forgetVotes(); setRemoval('done'); }
          catch { setRemoval('failed'); }
        }}>Delete linked votes</button>
        {removal === 'done' && <p role="status">No votes remain linked to this cookie.</p>}
        {removal === 'failed' && <p role="alert">Couldn’t confirm removal. Please try again.</p>}
      </details>
    </>
  );
}

function Kickoff({ schedule, rival, onStart, club, onCrowd, onRules }: {
  schedule: Fixture[]; rival: Rival | null;
  onStart: (timed: boolean, calls?: Challenge[]) => void; club: string | null; onCrowd: () => void; onRules: () => void;
}) {
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <>
      {requested && !incident && <p role="status" className="notice">{warmup ? `${warmup.name} is now an untimed warm-up.` : 'That incident isn’t available. Try this five-call set instead.'}</p>}
      {incident && rest !== null && !shared && <p role="status" className="notice">That full challenge isn’t available. This run still starts with the same call.</p>}
      <section className="hero">
        <div className="intro">
          <div className="eyebrow">Real matches · VAR challenge</div>
          <h1>Five calls.<br /><em>One run.</em></h1>
          <p>Five real matches, shuffled every run. Draw the line, judge contact and decide what should stand.{roomEnabled && ' Can you top the global leaderboard?'}</p>
        </div>
        <div className="showcase">
          <div className="fixture"><span className="micro">Up first</span> {schedule[0].name} <small>{schedule[0].match.date}</small></div>
          {schedule[0].kind
            ? <ReviewPitch key={schedule[0].id} challenge={schedule[0]} phase="preview" paused={paused} togglePause={() => setPaused(!paused)} />
            : <Pitch challenge={schedule[0]} phase="preview" paused={paused} togglePause={() => setPaused(!paused)} />}
        </div>
        <div className="kickoff">
          <div className="facts micro">
            <span><Play size={15} /> {schedule.length} calls</span>
            <span><Clock3 size={15} /> {LIMIT_MS / 1000}s per call</span>
          </div>
          {rival && <div className="rival-callout">
            <span className="micro">You’ve been challenged</span>
            <strong>Beat {rival.score} pts</strong>
            <small>{rival.marks.filter(mark => mark === 'y').length}/{RUN_LENGTH} correct · Same five calls, same order</small>
          </div>}
          <button className="primary" onClick={() => onStart(true)}>{rival ? 'Take the challenge' : 'Start five calls'} <ArrowRight /></button>
          {roomEnabled && <button className="quiet crowd-toggle" onClick={onCrowd}>
            <Shirt size={17} /> {club === null ? 'Join crowd voting' : `Crowd on · ${club || 'No club'}`}
          </button>}
          <button className="quiet" onClick={() => onStart(false, warmup ? [warmup] : drills)}>{warmup ? `Practice: ${warmup.name}` : 'Practice with untimed training drills'}</button>
        </div>
      </section>
      <section className="how-it-works" aria-labelledby="how-it-works-title">
        <div className="guide-heading">
          <h2 id="how-it-works-title">How it works</h2>
          <button onClick={onRules}><CircleHelp size={16} aria-hidden="true" /> Rules &amp; scoring</button>
        </div>
        <ol>
          <li>
            <strong>Watch the replay</strong>
            <p>Follow the play. Your {LIMIT_MS / 1000} seconds start when the replay freezes.</p>
          </li>
          <li>
            <strong>Check the angles</strong>
            <p>Switch cameras to check contact or the byline. In the line challenge, tap a dot or drag to mark your line.</p>
          </li>
          <li>
            <strong>Make the call</strong>
            <p>Match the Armchair VAR editor for points. Then see the crowd vote and what the referee gave.</p>
          </li>
        </ol>
      </section>
      {roomEnabled && <p className="privacy">No sign-up. Posting your score and voting with the crowd are optional. We count anonymous game steps, such as runs started and finished, without cookies or IDs.</p>}
    </>
  );
}

export default function App() {
  const [mode, setMode] = useState<'home' | 'timed' | 'practice'>('home');
  const [run, setRun] = useState(0);
  const [schedule, setSchedule] = useState(() => shared ?? lineup(requested));
  const [playlist, setPlaylist] = useState<Challenge[]>(schedule);
  const [finished, setFinished] = useState(false);
  const [muted, mute] = useState(isMuted);
  const [club, setClub] = useState<string | null>(null);
  const [modal, setModal] = useState<'guide' | 'rules' | 'qr' | 'club' | 'quit' | { view: 'leaderboard'; rounds?: Result[] } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const home = mode === 'home';
  const [guided, setGuided] = useState(false);

  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);

  function start(timed: boolean, calls: Challenge[] = schedule) {
    if (timed && !guided && modal !== 'guide') {
      setModal('guide');
      track('guide', 'shown');
      return;
    }
    track('start', !timed ? 'practice' : sameRun(calls, shared) ? 'challenge' : 'timed');
    setModal(null);
    unlockAudio();
    if (timed) setGuided(true);
    setFinished(false);
    setPlaylist(calls);
    setRun(previous => previous + 1);
    setMode(timed ? 'timed' : 'practice');
  }

  function returnHome() {
    if (!incident) setSchedule(lineup());
    setMode('home');
    setModal(null);
  }

  return (
    <div className="room">
      <header>
        <div className="wrap">
          <a className="wordmark" href={import.meta.env.MODE === 'offline' ? location.pathname : '/'} onClick={event => {
            if (!home && !finished) { event.preventDefault(); setModal('quit'); }
          }}><img src={chair} alt="" />Armchair <em>VAR</em></a>
          <nav aria-label="Game controls">
            {home && <>
              {roomEnabled && <button className="nav-item board-link" aria-label="Global leaderboard" onClick={() => { setModal({ view: 'leaderboard' }); track('board', 'open'); }}><Trophy /><span>Leaderboard</span></button>}
              {roomEnabled && <button className="nav-item club-link" aria-label="Choose your club" onClick={() => setModal('club')}><Shirt /><span>{club || 'Your club'}</span></button>}
              <button className="nav-item rules-link" aria-label="How to play" onClick={() => setModal('rules')}><CircleHelp /><span>How to play</span></button>
              <button className="icon" aria-label="Share challenge" onClick={() => setModal('qr')}><QrCode /></button>
            </>}
            <button className="icon" aria-label={muted ? 'Enable sound' : 'Mute sound'} onClick={() => {
              setMuted(!muted); mute(!muted); if (muted) unlockAudio();
            }}>{muted ? <VolumeX /> : <Volume2 />}</button>
            {!home && <button className="icon" aria-label="Leave challenge" onClick={() => finished ? returnHome() : setModal('quit')}><X /></button>}
          </nav>
        </div>
      </header>
      <main className="wrap">
        {home ? <Kickoff schedule={schedule} rival={sameRun(schedule, shared) ? rival : null} onStart={start} club={club}
          onCrowd={() => setModal('club')} onRules={() => setModal('rules')} /> :
          <Match key={run} timed={mode === 'timed'} schedule={playlist} club={club}
            challenge={mode === 'timed' && sameRun(playlist, shared)} rival={mode === 'timed' && sameRun(playlist, shared) ? rival : null}
            onReplay={() => {
              if (mode === 'timed') track('replay', 'shuffle');
              start(true, mode === 'timed' ? lineup(null, playlist) : schedule);
            }}
            onFinish={() => { setFinished(true); setModal(null); }}
            onPractice={missed => { track('replay', 'missed'); start(false, missed); }}
            onLeaderboard={rounds => { setModal({ view: 'leaderboard', rounds }); track('board', 'open'); }} />}
      </main>
      <footer className="wrap"><span>Unofficial · Illustrative positions, not tracking data</span>
        <a href={import.meta.env.MODE === 'offline' ? 'https://armchairvar.com/licences.txt' : '/licences.txt'}>Licences</a>
      </footer>
      <dialog ref={dialog} onCancel={() => setModal(null)} aria-label="Armchair VAR">
        <button className="icon close" aria-label="Close" onClick={() => setModal(null)}><X /></button>
        {modal === 'guide' && <Guide onPlay={() => start(true)} />}
        {modal === 'rules' && <Help />}
        {roomEnabled && modal && typeof modal === 'object' && <Leaderboard rounds={modal.rounds} />}
        {modal === 'qr' && <ShareLink schedule={schedule} />}
        {roomEnabled && modal === 'club' && <CrowdSettings club={club} onChange={value => { setClub(value); setModal(null); }} />}
        {modal === 'quit' && <>
          <h2>Leave challenge?</h2>
          <p>This ends your run. Opening this menu doesn’t pause the clock.</p>
          <button className="primary" onClick={() => setModal(null)}>Keep playing</button>
          <button className="quiet" onClick={returnHome}>End run</button>
        </>}
      </dialog>
    </div>
  );
}
