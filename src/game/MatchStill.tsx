import { useRef, useState } from 'react';
import { ArrowUpRight, Images, Maximize2, X } from 'lucide-react';
import { matchStills, type IncidentStill } from './stills';

declare const __MATCH_STILLS__: Record<string, string>;
const photos: Record<string, string> = import.meta.env.MODE === 'offline'
  ? JSON.parse(document.getElementById('match-photos')?.textContent ?? '{}')
  : import.meta.env.MODE === 'release' ? __MATCH_STILLS__ : {};

export function hasPhoto(id: string) {
  return !!photos[id];
}

interface Props {
  id: string;
  still?: IncidentStill;
  onLeave?: () => void;
}

export default function MatchStill({ id, still = matchStills[id], onLeave }: Props) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [missing, setMissing] = useState(false);
  if (!still) return null;
  const photo = missing ? null : photos[id];
  const credit = still.credit ? `${still.credit} via ${still.publisher}` : still.publisher;
  const source = <a href={still.source} target="_blank" rel="noopener noreferrer" onClick={onLeave}>
    {photo ? credit : `View on ${still.publisher}`} <ArrowUpRight size={16} aria-hidden />
  </a>;

  return <div className="match-still">
    {photo ? <button className="still-thumb" onClick={() => viewer.current?.showModal()}
      aria-label={`Enlarge ${still.kind} · ${still.caption}`} aria-haspopup="dialog">
      <img alt={still.caption} src={photo} decoding="async" onError={() => setMissing(true)} />
      <Maximize2 size={20} aria-hidden />
    </button> : <Images size={23} aria-hidden />}
    <div className="still-info">
      <strong>{photo ? 'Match still' : 'Actual incident'} · {still.kind}</strong>
      <span>{still.caption}</span>
      {source}
    </div>
    {photo && <dialog ref={viewer} className="still-viewer" aria-label={still.kind}>
      <div>
        <strong>{still.kind}</strong>
        <button className="icon" aria-label="Close still" onClick={() => viewer.current?.close()}><X /></button>
      </div>
      <img src={photo} alt={still.caption} />
      <div><span>{still.caption}</span>{source}</div>
    </dialog>}
  </div>;
}
