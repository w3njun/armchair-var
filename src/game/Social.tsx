import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, Users } from 'lucide-react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { LIMIT_MS, MAX_POINTS, type Challenge, type Result } from './challenges';
import { options } from './decisions';
import { roomEnabled, vote } from './room';
import type { Tally } from './contract';

const votes = new WeakMap<Result, Promise<Tally>>();

export function useTally(result: Result | null, club: string | null) {
  const [tally, setTally] = useState<Tally | null | 'failed'>(null);
  useEffect(() => {
    if (!roomEnabled || !result?.choice || club === null) return;
    let active = true;
    const request = votes.get(result) ?? vote(result, club);
    votes.set(result, request);
    request.then(data => { if (active) setTally(data); }, () => { if (active) setTally('failed'); });
    return () => { active = false; };
  }, [result, club]);
  return tally;
}

function comparison(result: Result, tally: Tally) {
  const { total, first } = tally;
  const choices = options[result.challenge.kind ?? 'offside'];
  if (!total) return 'No other calls yet. Challenge a friend!';
  const agreement = result.choice === choices[0] ? first : total - first;
  if (total === 1) return agreement ? 'One other call. You agree.' : 'One other call. You disagree.';
  if (total < 5) return `${agreement} of ${total} other calls match yours.`;
  const verdict = first * 2 === total ? 'Even split' : choices[first * 2 > total ? 0 : 1];
  return <><strong>{verdict}</strong> · {Math.round(100 * agreement / total)}% matched you ({agreement}/{total})</>;
}

export function Crowd({ result, tally, joined, detailed = false }: {
  result: Result; tally: ReturnType<typeof useTally>; joined: boolean; detailed?: boolean;
}) {
  const [left, right] = options[result.challenge.kind ?? 'offside'];
  const status = !result.choice ? 'No vote on a timeout.'
    : !roomEnabled ? 'Crowd voting is offline.'
    : !joined ? 'Solo run. Join the crowd at kickoff.'
    : tally === 'failed' ? 'Crowd unavailable. Your score still counts.'
    : !tally ? 'Checking other calls…' : null;
  return (
    <div className="crowd" aria-live="polite">
      <Users size={17} aria-hidden />
      <div>
        <b className="micro">Wisdom of the crowd</b>
        {status ?? (tally && tally !== 'failed' && comparison(result, tally))}
        {!status && tally && tally !== 'failed' && tally.total >= 5 && <>
          <div className="split"><span style={{ width: `${100 * tally.first / tally.total}%` }} /></div>
          <div className="counts"><span>{left} {tally.first}</span><span>{right} {tally.total - tally.first}</span></div>
          {detailed && tally.groups.length > 0 && <details><summary>By club</summary>
            {tally.groups.map(group => <div key={group.club}>{group.club}: {group.first}/{group.total} {left}</div>)}
          </details>}
        </>}
      </div>
    </div>
  );
}

function challengeUrl(schedule: Challenge[], source: 'x' | 'share') {
  const url = new URL('/', import.meta.env.MODE === 'offline' ? 'https://armchairvar.com' : location.origin);
  url.searchParams.set('incident', schedule[0].id);
  url.searchParams.set('run', schedule.slice(1).map(call => call.id).join('.'));
  url.searchParams.set('via', source);
  return url.href;
}

function CopyLink({ url }: { url: string }) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready');
  return (
    <>
      <button onClick={async () => {
        try { await navigator.clipboard.writeText(url); setStatus('copied'); }
        catch { setStatus('manual'); }
      }}>
        {status === 'copied' ? <><Check /> Copied</> : <><Copy /> Copy link</>}
      </button>
      {status === 'manual' && <input aria-label="Copy challenge link manually" readOnly value={url} onFocus={event => event.target.select()} />}
    </>
  );
}

function NativeShare({ url, text }: { url: string; text: string }) {
  const [failed, setFailed] = useState(false);
  if (typeof navigator.share !== 'function') return null;
  return (
    <>
      <button onClick={async () => {
        setFailed(false);
        try { await navigator.share({ title: 'Armchair VAR', text, url }); }
        catch (error) { if (!(error instanceof Error && error.name === 'AbortError')) setFailed(true); }
      }}><Share2 /> Share</button>
      {failed && <p role="alert">Sharing unavailable. Try copying the link.</p>}
    </>
  );
}

export function ShareLink({ schedule }: { schedule: Challenge[] }) {
  const url = challengeUrl(schedule, 'share');
  return (
    <div className="qr">
      <h2>Challenge a friend</h2>
      <p>Play the same five calls in the same order, each on your own time. Share your final scores to see who wins.</p>
      <QRCodeSVG value={url} size={216} marginSize={4} title="Scan to play this challenge" />
      <div className="actions"><CopyLink url={url} /><NativeShare url={url} text="Five VAR calls. Can you beat me?" /></div>
    </div>
  );
}

interface Score {
  correct: number;
  score: number;
  total: number;
}

async function saveCard(score: Score, qr: HTMLCanvasElement) {
  await document.fonts.ready;
  const card = document.createElement('canvas');
  card.width = 1200;
  card.height = 630;
  const context = card.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.fillStyle = '#101119';
  context.fillRect(0, 0, 1200, 630);
  context.fillStyle = '#19352f';
  context.fillRect(786, 0, 414, 630);
  context.strokeStyle = '#356456';
  context.lineWidth = 4;
  context.strokeRect(824, 40, 338, 550);
  context.beginPath();
  context.arc(993, 315, 176, 0, 2 * Math.PI);
  context.stroke();
  context.drawImage(qr, 858, 180, 270, 270);
  context.fillStyle = '#c2fb58';
  context.font = 'italic 800 60px "Barlow Condensed", sans-serif';
  context.fillText('ARMCHAIR VAR', 62, 92);
  context.font = 'bold 28px sans-serif';
  context.fillText('SCAN TO PLAY', 887, 526);
  context.fillStyle = '#ffffff';
  context.fillText('FIVE REAL MATCHES · THE VAR CHALLENGE', 64, 190, 672);
  context.font = 'italic 800 146px "Barlow Condensed", sans-serif';
  context.fillText(`${score.correct}/${score.total} CORRECT`, 54, 350, 680);
  context.font = 'bold 42px sans-serif';
  context.fillText(`${score.score} / ${MAX_POINTS * score.total} pts`, 64, 432);
  context.fillStyle = '#c2fb58';
  context.font = 'bold 30px sans-serif';
  context.fillText(`${LIMIT_MS / 1000} seconds per call. Can you beat me?`, 64, 554, 660);
  const download = document.createElement('a');
  download.download = 'armchair-var-challenge.png';
  download.href = card.toDataURL('image/png');
  download.click();
}

export function Share({ schedule, summary: score }: { schedule: Challenge[]; summary: Score }) {
  const qr = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const url = challengeUrl(schedule, 'share');
  const intent = new URL('https://twitter.com/intent/tweet');
  const text = `I scored ${score.score}/${MAX_POINTS * score.total} on Armchair VAR. ${score.total} real matches. ${LIMIT_MS / 1000} seconds per call. Can you beat me?`;
  intent.searchParams.set('text', text);
  intent.searchParams.set('url', challengeUrl(schedule, 'x'));
  return (
    <div className="share">
      <div className="actions">
        <a href={intent.href} target="_blank" rel="noopener noreferrer">Post on X</a>
        <NativeShare url={url} text={text} />
        <CopyLink url={url} />
        <button onClick={() => { if (qr.current) void saveCard(score, qr.current).catch(() => setFailed(true)); }}>
          <Download /> Save PNG
        </button>
      </div>
      <div hidden><QRCodeCanvas value={url} size={270} marginSize={4} ref={qr} /></div>
      {failed && <p role="alert">Couldn’t save the image. You can still copy the link.</p>}
    </div>
  );
}
