import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, QrCode, Volume2, VolumeX, X } from 'lucide-react';
import { isMuted, setMuted, subscribeMute, unlockAudio } from '../lib/audio';

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export type AppView = 'shift' | 'upload' | 'leaderboard';

const NAV: Array<{ id: AppView; label: string; short: string }> = [
  { id: 'shift', label: '🎮 VAR Shift', short: '🎮 Shift' },
  { id: 'upload', label: '📸 Upload Photo & Feed', short: '📸 Upload' },
  { id: 'leaderboard', label: '🏆 Leaderboard', short: '🏆 Board' },
];

interface HeaderProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  qrOpen: boolean;
  onQrOpenChange: (open: boolean) => void;
}

export default function Header({ view, onNavigate, qrOpen, onQrOpenChange: setQrOpen }: HeaderProps) {
  const [muted, setMutedState] = useState<boolean>(isMuted());
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => subscribeMute(setMutedState), []);

  useEffect(() => {
    if (!qrOpen) return;
    setShareUrl(`${window.location.origin}${window.location.pathname}`);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrOpen]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const toggleMute = () => {
    unlockAudio();
    setMuted(!muted);
  };

  const handleCopy = async () => {
    const ok = await copyText(shareUrl || window.location.href);
    setCopied(ok);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="h-[3px] w-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-emerald-500" />
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
          {/* Crest */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-md border border-purple-500/60 bg-gradient-to-br from-purple-600/40 to-emerald-600/30 shadow-[0_0_18px_rgba(168,85,247,0.35)]">
              <span className="font-broadcast text-lg font-extrabold leading-none text-white">VAR</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-broadcast truncate text-xl font-extrabold uppercase italic leading-none tracking-wide text-white sm:text-2xl">
                  Armchair <span className="text-purple-400">VAR</span>
                </h1>
                <span className="flex items-center gap-1 rounded-sm bg-red-600 px-1.5 py-0.5 font-telemetry text-[10px] font-bold leading-none text-white shadow-[0_0_12px_rgba(220,38,38,0.6)]">
                  <span className="h-1.5 w-1.5 animate-ticker-pulse rounded-full bg-white" />
                  LIVE
                </span>
              </div>
              <p className="font-telemetry mt-0.5 hidden truncate text-[10px] uppercase tracking-widest text-emerald-400/80 sm:block">
                Stockley Park // Match Center
              </p>
            </div>
          </div>

          <nav className="ml-4 hidden items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/60 p-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(n.id)}
                aria-current={view === n.id ? 'page' : undefined}
                className={`font-telemetry whitespace-nowrap rounded-md px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition active:scale-95 ${
                  view === n.id
                    ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-[0_0_16px_rgba(168,85,247,0.45)]'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                {n.label}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                setQrOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-md border border-purple-500/50 bg-purple-500/10 px-2.5 py-2 font-telemetry text-[11px] font-bold uppercase tracking-wider text-purple-200 transition hover:border-purple-400 hover:bg-purple-500/20 active:scale-95"
              aria-label="Share via QR code"
            >
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">📱 QR Share</span>
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className={`grid h-9 w-9 place-items-center rounded-md border transition active:scale-95 ${
                muted
                  ? 'border-zinc-700 bg-zinc-900 text-zinc-500 hover:text-zinc-300'
                  : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              }`}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Audio muted' : 'Audio on'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <nav className="grid grid-cols-3 gap-1 border-t border-zinc-800/80 px-2 py-1.5 md:hidden" aria-label="Main">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onNavigate(n.id)}
              aria-current={view === n.id ? 'page' : undefined}
              className={`font-telemetry truncate rounded-md px-1 py-1.5 text-[11px] font-bold uppercase tracking-wide transition active:scale-95 ${
                view === n.id ? 'bg-purple-600 text-white shadow-[0_0_14px_rgba(168,85,247,0.45)]' : 'text-zinc-400'
              }`}
            >
              {n.short}
            </button>
          ))}
        </nav>
      </header>

      {qrOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setQrOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Share Armchair VAR"
        >
          <div
            className="relative w-full max-w-sm overflow-hidden rounded-xl border border-purple-500/40 bg-zinc-950 shadow-[0_0_60px_rgba(168,85,247,0.25)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 w-full bg-gradient-to-r from-purple-500 to-emerald-500" />
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="px-5 pb-5 pt-5">
              <p className="font-telemetry text-[10px] uppercase tracking-[0.2em] text-emerald-400">
                Second screen // Crowd link
              </p>
              <h2 className="font-broadcast mt-1 text-3xl font-extrabold uppercase italic leading-none text-white">
                Scan on phone
                <br />
                <span className="text-purple-400">to join the VAR Shift</span>
              </h2>

              <div className="mt-4 flex justify-center">
                <div className="rounded-lg bg-white p-3 shadow-[0_0_30px_rgba(16,185,129,0.25)]">
                  <QRCodeSVG
                    value={shareUrl || 'https://armchair-var.local'}
                    size={208}
                    level="M"
                    marginSize={1}
                    bgColor="#ffffff"
                    fgColor="#09090b"
                  />
                </div>
              </div>

              <div className="mt-4 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-center font-broadcast text-lg font-bold uppercase tracking-wide text-red-300">
                📱 Scan on phone to vote live
              </div>

              <div className="mt-3 flex items-stretch gap-2">
                <div className="font-telemetry min-w-0 flex-1 truncate rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-zinc-400">
                  {shareUrl}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 font-telemetry text-xs font-bold uppercase transition active:scale-95 ${
                    copied ? 'bg-emerald-500 text-zinc-950' : 'bg-purple-600 text-white hover:bg-purple-500'
                  }`}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
