import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { RUN_LENGTH, type Result } from './challenges';
import { removeScore, sharedScores, track } from './room';
import { boardSize, compareScores, totalScore, type Standing } from './scores';

function Rankings({ rows }: { rows: Standing[] }) {
  if (!rows.length) return <p className="empty-board">No scores posted yet.</p>;
  return (
    <table aria-label="Global scores">
      <thead><tr><th>#</th><th>Ref</th><th>Calls</th><th>Time</th><th>Pts</th></tr></thead>
      <tbody>{rows.map(row => (
        <tr key={row.rank} className={row.mine ? 'good' : undefined}>
          <td>{row.rank}</td>
          <th scope="row">{row.ref}{row.mine && <small>You</small>}</th>
          <td>{row.correct}/{RUN_LENGTH}</td>
          <td>{(row.elapsedMs / 1000).toFixed(2)}s</td>
          <td><strong>{row.score}</strong></td>
        </tr>
      ))}</tbody>
    </table>
  );
}

export default function Leaderboard({ rounds }: { rounds?: Result[] }) {
  const [rows, setRows] = useState<Standing[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState('');
  const mine = rows?.find(row => row.mine);
  const result = rounds && totalScore(rounds);
  const canPost = rows && result && (!mine || compareScores(result, mine) < 0);

  useEffect(() => { void update('read'); }, []);

  async function update(action: 'read' | 'post' | 'remove') {
    setBusy(true);
    notify('');
    try {
      if (action === 'remove') {
        await removeScore();
        setRows(null);
      }
      const scores = await sharedScores(action === 'post' ? rounds : undefined);
      setRows(scores);
      if (action === 'post') {
        notify('Score posted. Only your best run counts.');
        track('board', 'post');
      }
      if (action === 'remove') notify('Score removed.');
    } catch {
      notify(action === 'read' ? 'Couldn’t load global scores. Try again in a moment.' : 'Couldn’t confirm the change. Refresh to check your score.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="leaderboard">
      <h2>Global leaderboard</h2>
      <p>Top {boardSize} · Last 30 days. One best run per browser. Ties go to more correct calls, then faster decisions.</p>
      {mine && <p className="good">Your global best: #{mine.rank} · {mine.score} pts · Ref {mine.ref}</p>}
      {!rounds && rows && !mine && <p>Finish five timed calls, then choose whether to post your score.</p>}
      {canPost && <>
        <p>Posting sends your calls, lines and times. A separate 30-day cookie links your score to this browser. Only your random ref code, points, correct count and time are public.</p>
        <button className="primary" disabled={busy} onClick={() => update('post')}>Post {result.score} pts <Trophy size={19} /></button>
      </>}
      {busy && <p role="status">Updating standings…</p>}
      {message && <p role="status">{message}</p>}
      {rows && <Rankings rows={rows} />}
      <button className="quiet" disabled={busy} onClick={() => update('read')}>{rows ? 'Refresh standings' : 'Load standings'}</button>
      {mine && <details>
        <summary>Remove my score</summary>
        <button className="quiet" disabled={busy} onClick={() => update('remove')}>Remove all scores linked to this cookie</button>
      </details>}
    </div>
  );
}
