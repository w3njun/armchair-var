import { useRef, useState } from 'react';
import { ArrowUpRight, Images, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { matchStills, type IncidentStill } from './stills';

declare const __EVENT_LINKS__: Record<string, [string, string]>;
const links = typeof __EVENT_LINKS__ === 'undefined' ? {} : __EVENT_LINKS__;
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

// Centre the selected detail when possible without panning past the image edges.
const zoom = 2.5;
function zoomOrigin(percent: number) {
  return Math.max(0, Math.min(100, (zoom * percent - 50) / (zoom - 1))) + '%';
}

export default function MatchStill({ id, still = matchStills[id], onLeave }: Props) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [missing, setMissing] = useState(false);
  const [detail, setDetail] = useState<[number, number] | null>(null);
  if (!still) return null;
  const photo = missing ? null : photos[id];
  const title = still.context ? `Match context · ${still.context}` : still.kind;
  const [label, x, y] = still.focus ?? ['', 50, 50];
  const zoomLabel = detail ? 'Full frame' : label ? `Zoom to ${label}` : 'Zoom in';
  const event = links[id];
  const credit = still.credit ? `${still.credit} via ${still.publisher}` : still.publisher;
  const source = <div className="source-links">
    <a href={still.source} target="_blank" rel="noopener noreferrer" onClick={onLeave}>
      {photo ? credit : `View on ${still.publisher}`} <ArrowUpRight size={16} aria-hidden />
    </a>
    {event && <a href={event[1]} target="_blank" rel="noopener noreferrer" onClick={onLeave}>
      {event[0]} <ArrowUpRight size={15} aria-hidden />
    </a>}
  </div>;

  return <div className="match-still">
    {photo ? <button className="still-thumb" onClick={() => viewer.current?.showModal()}
      aria-label={`Enlarge ${title} · ${still.caption}`} aria-haspopup="dialog">
      <img alt={still.caption} src={photo} decoding="async" onError={() => setMissing(true)} />
      <Maximize2 size={20} aria-hidden />
    </button> : <Images size={23} aria-hidden />}
    <div className="still-info">
      <strong>{title}</strong>
      <span>{still.caption}</span>
      {source}
    </div>
    {photo && <dialog ref={viewer} className="still-viewer" aria-label={title} onClose={() => setDetail(null)}>
      <div>
        <strong>{title}</strong>
        <button className="icon" aria-label="Close still" onClick={() => viewer.current?.close()}><X /></button>
      </div>
      <button className="magnify" aria-label={detail ? 'Show entire image' : 'Zoom in at selected point'}
        aria-pressed={!!detail} onClick={event => {
          if (detail) return setDetail(null);
          if (!event.detail) return setDetail([x, y]);
          const rect = event.currentTarget.getBoundingClientRect();
          setDetail([100 * (event.clientX - rect.left) / rect.width, 100 * (event.clientY - rect.top) / rect.height]);
        }}>
        <img src={photo} alt={still.caption} style={detail ? {
          transformOrigin: detail.map(zoomOrigin).join(' '), transform: `scale(${zoom})`,
        } : undefined} />
      </button>
      <button className="zoom-detail" onClick={() => setDetail(detail ? null : [x, y])}>
        {detail ? <ZoomOut size={18} /> : <ZoomIn size={18} />} {zoomLabel}
      </button>
      <div><span>{still.caption}</span>{source}</div>
    </dialog>}
  </div>;
}
