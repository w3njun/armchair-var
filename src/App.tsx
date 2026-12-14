import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, CircleHelp, Clock3, Play, QrCode, Shirt, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './game/room.css';
import { isMuted, setMuted, unlockAudio } from './lib/audio';
import { CALL_POINTS, drills, LIMIT_MS, LINE_PENALTY, LINE_POINTS, lineup, matchday, SPEED_POINTS, type Challenge, type Result } from './game/challenges';
import Leaderboard from './game/Leaderboard';
import { clubs } from './game/contract';
import { forgetVotes, roomEnabled } from './game/room';
import { ShareLink } from './game/Social';
import Match from './game/Match';
import Pitch from './game/Pitch';
import chair from './game/chair.svg';

const requested = new URLSearchParams(window.location.search).get('incident');
const incident = matchday.find(item => item.id === requested);
const warmup = drills.find(item => item.id === requested);
const schedule = lineup(requested);

function Help() {
  return (
    <>
      <h2>How to play</h2>
      <ol className="rules">
        <li><strong>Watch the ringed runner.</strong> The arrow shows the direction of attack. We show the move, then rewind to the start of the pass.</li>
        <li><strong>Draw the line.</strong> Tap or drag through the dot at the second-last opponent’s feet, or the ball if it’s closer to goal. Switch to Cam 2 for a closer angle. Your line stays on the pitch. Use the arrows to fine-tune it. In training, use the marker centres.</li>
        <li><strong>Make your call.</strong> Beyond the line is offside. Level is onside. See the verdict straight away. Pause to study the lines or let the next replay start automatically.</li>
      </ol>
      <p><strong>Scoring:</strong> You have {LIMIT_MS / 1000} seconds once the pass freezes. A correct call earns {CALL_POINTS} points. A perfect line adds {LINE_POINTS}, losing {LINE_PENALTY} for every pitch unit off. The speed bonus starts at {SPEED_POINTS} and drops with both time and line error. No line points means no speed bonus.</p>
      <p>Wrong or late calls earn zero.{roomEnabled && ' Finish all five to post your score to the global leaderboard.'} Practice has no timer, score or vote.</p>
      <p>We redraw real moves, not broadcast frames. Positions and gaps are illustrative. Your call is scored against the reconstructed position, not a mistaken flag. In review, gold marks our reference line and white marks yours.</p>
    </>
  );
}

function CrowdSettings({ club, onChange }: { club: string | null; onChange: (value: string | null) => void }) {
  const [selection, setSelection] = useState(club ?? '');
  const [removal, setRemoval] = useState<'idle' | 'pending' | 'failed' | 'done'>('idle');
  return (
    <>
      <h2>Crowd voting</h2>
      <p>See how others voted after each timed call. Only your first vote per incident counts. Practice and timeouts stay private.</p>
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

function Kickoff({ onStart, club, onCrowd, onRules }: {
  onStart: (timed: boolean, calls?: Challenge[]) => void; club: string | null; onCrowd: () => void; onRules: () => void;
}) {
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <>
      {requested && !incident && <p role="status" className="notice">{warmup ? `${warmup.name} is now an untimed warm-up.` : 'That incident isn’t available. Try this five-call set instead.'}</p>}
      <section className="hero">
        <div className="intro">
          <div className="eyebrow">Real matches · Offside challenge</div>
          <h1>Five calls.<br /><em>One run.</em></h1>
          <p>Watch five real controversies rebuilt in motion. Draw your line and get the verdict on every call.{roomEnabled && ' Can you top the global leaderboard?'}</p>
        </div>
        <div className="showcase">
          <div className="fixture"><span className="micro">Up first</span> {schedule[0].name} <small>{schedule[0].match.date}</small></div>
          <Pitch challenge={schedule[0]} phase="preview" paused={paused} togglePause={() => setPaused(!paused)} />
        </div>
        <div className="kickoff">
          <div className="facts micro">
            <span><Play size={15} /> {schedule.length} calls</span>
            <span><Clock3 size={15} /> {LIMIT_MS / 1000}s per call</span>
          </div>
          <button className="primary" onClick={() => onStart(true)}>Start five calls <ArrowRight /></button>
          {roomEnabled && <button className="quiet crowd-toggle" onClick={onCrowd}>
            <Shirt size={17} /> {club === null ? 'Compare with the crowd' : `Crowd on · ${club || 'No club'}`}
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
            <p>Follow the ringed runner. Your {LIMIT_MS / 1000} seconds start when the replay freezes at the pass.</p>
          </li>
          <li>
            <strong>Draw your line</strong>
            <p>Tap or drag through the second-last opponent’s foot dot, or the ball if it’s closer to goal.</p>
          </li>
          <li>
            <strong>Make the call</strong>
            <p>Beyond the line? Offside. Level or behind? Onside. You’ll see the verdict straight away.</p>
          </li>
        </ol>
      </section>
      {roomEnabled && <p className="privacy">No sign-up. Posting your score and voting with the crowd are optional.</p>}
    </>
  );
}

export default function App() {
  const [mode, setMode] = useState<'home' | 'timed' | 'practice'>('home');
  const [run, setRun] = useState(0);
  const [playlist, setPlaylist] = useState<Challenge[]>(schedule);
  const [finished, setFinished] = useState(false);
  const [muted, mute] = useState(isMuted);
  const [club, setClub] = useState<string | null>(null);
  const [modal, setModal] = useState<'rules' | 'qr' | 'club' | 'quit' | { view: 'leaderboard'; rounds?: Result[] } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const home = mode === 'home';

  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);

  function start(timed: boolean, calls: Challenge[] = schedule) {
    unlockAudio();
    setFinished(false);
    setPlaylist(calls);
    setRun(previous => previous + 1);
    setMode(timed ? 'timed' : 'practice');
  }

  return (
    <div className="room">
      <header>
        <div className="wrap">
          <a className="wordmark" href="/" onClick={event => {
            if (!home && !finished) { event.preventDefault(); setModal('quit'); }
          }}><img src={chair} alt="" />Armchair <em>VAR</em></a>
          <nav aria-label="Game controls">
            {home && <>
              {roomEnabled && <button className="nav-item board-link" aria-label="Global leaderboard" onClick={() => setModal({ view: 'leaderboard' })}><Trophy /><span>Leaderboard</span></button>}
              {roomEnabled && <button className="nav-item club-link" aria-label="Choose your club" onClick={() => setModal('club')}><Shirt /><span>{club || 'Your club'}</span></button>}
              <button className="nav-item rules-link" aria-label="How to play" onClick={() => setModal('rules')}><CircleHelp /><span>How to play</span></button>
              <button className="icon" aria-label="Share challenge" onClick={() => setModal('qr')}><QrCode /></button>
            </>}
            <button className="icon" aria-label={muted ? 'Enable sound' : 'Mute sound'} onClick={() => {
              setMuted(!muted); mute(!muted); if (muted) unlockAudio();
            }}>{muted ? <VolumeX /> : <Volume2 />}</button>
            {!home && <button className="icon" aria-label="Leave challenge" onClick={() => finished ? setMode('home') : setModal('quit')}><X /></button>}
          </nav>
        </div>
      </header>
      <main className="wrap">
        {home ? <Kickoff onStart={start} club={club} onCrowd={() => setModal('club')} onRules={() => setModal('rules')} /> :
          <Match key={run} timed={mode === 'timed'} schedule={playlist} club={club} onReplay={() => start(true)}
            onFinish={() => { setFinished(true); setModal(null); }} onPractice={missed => start(false, missed)}
            onLeaderboard={rounds => setModal({ view: 'leaderboard', rounds })} />}
      </main>
      <footer className="wrap"><span>Unofficial · Illustrative positions, not tracking data</span><a href="/licences.txt">Licences</a></footer>
      <dialog ref={dialog} onCancel={() => setModal(null)} aria-label="Armchair VAR">
        <button className="icon close" aria-label="Close" onClick={() => setModal(null)}><X /></button>
        {modal === 'rules' && <Help />}
        {roomEnabled && modal && typeof modal === 'object' && <Leaderboard rounds={modal.rounds} />}
        {modal === 'qr' && <ShareLink incident={incident?.id} />}
        {roomEnabled && modal === 'club' && <CrowdSettings club={club} onChange={value => { setClub(value); setModal(null); }} />}
        {modal === 'quit' && <>
          <h2>Leave challenge?</h2>
          <p>This ends your run. Opening this menu doesn’t pause the clock.</p>
          <button className="primary" onClick={() => setModal(null)}>Keep playing</button>
          <button className="quiet" onClick={() => { setMode('home'); setModal(null); }}>End run</button>
        </>}
      </dialog>
    </div>
  );
}
