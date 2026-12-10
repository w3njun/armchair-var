import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Clapperboard, Copy, QrCode, Volume2, VolumeX, X } from 'lucide-react';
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

const NAV: Array<{ id: AppView; label: string }> = [
  { id: 'shift', label: 'Matchday shift' },
  { id: 'leaderboard', label: 'Leaderboard' },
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
  }, [qrOpen, setQrOpen]);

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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090e]/90 backdrop-blur-md">
        <div className="pl-rule h-[3px] w-full" />
        <div className="mx-auto flex max-w-7xl items-stretch gap-3 px-4 sm:px-6">
          {/* Brand mark + scorebug */}
          <button
            type="button"
            onClick={() => onNavigate('shift')}
            className="flex min-w-0 items-center gap-2.5 py-2 text-left"
            aria-label="Armchair VAR — matchday shift"
          >
            <img src="/brand/armchair-var-logo.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0" />
            <span className="min-w-0">
              <span className="font-broadcast block truncate text-[1.45rem] font-extrabold uppercase leading-none tracking-wide text-white">
                Armchair <span className="text-[#00ff85]">VAR</span>
              </span>
              <span className="font-telemetry mt-1 hidden items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-400 sm:flex">
                <span className="flex items-center gap-1 bg-[#ff2882] px-1 py-px text-white">
                  <span className="h-1 w-1 animate-blink rounded-full bg-white" />
                  Live
                </span>
                Stockley Park · VAR hub
              </span>
            </span>
          </button>

          <nav className="ml-4 hidden items-stretch md:flex" aria-label="Main">
            {NAV.map((n) => {
              const active = view === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onNavigate(n.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`font-broadcast relative whitespace-nowrap px-4 text-lg font-bold uppercase tracking-wide transition ${
                    active ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {n.label}
                  <span
                    className={`absolute inset-x-3 bottom-0 h-[3px] transition ${active ? 'bg-[#00ff85]' : 'bg-transparent'}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              aria-current={view === 'upload' ? 'page' : undefined}
              className={`font-telemetry flex h-9 items-center gap-1.5 border px-2.5 text-[10px] font-bold uppercase tracking-wider transition active:scale-95 ${
                view === 'upload'
                  ? 'border-[#04f5ff]/60 bg-[#04f5ff]/10 text-[#04f5ff]'
                  : 'border-white/10 text-zinc-500 hover:border-white/25 hover:text-zinc-200'
              }`}
              title="Submit your own clip for an AI VAR ruling"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Custom clip</span>
            </button>
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                setQrOpen(true);
              }}
              className="font-telemetry flex h-9 items-center gap-1.5 border border-white/10 px-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300 transition hover:border-white/25 hover:text-white active:scale-95"
              aria-label="Share via QR code"
            >
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">QR</span>
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className={`grid h-9 w-9 place-items-center border transition active:scale-95 ${
                muted ? 'border-white/10 text-zinc-500 hover:text-zinc-300' : 'border-[#00ff85]/40 text-[#00ff85] hover:bg-[#00ff85]/10'
              }`}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Audio muted' : 'Audio on'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <nav className="grid grid-cols-2 border-t border-white/10 md:hidden" aria-label="Main">
          {NAV.map((n) => {
            const active = view === n.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(n.id)}
                aria-current={active ? 'page' : undefined}
                className={`font-broadcast relative py-2 text-base font-bold uppercase tracking-wide transition ${
                  active ? 'text-white' : 'text-zinc-500'
                }`}
              >
                {n.label}
                <span className={`absolute inset-x-6 bottom-0 h-[3px] ${active ? 'bg-[#00ff85]' : 'bg-transparent'}`} aria-hidden="true" />
              </button>
            );
          })}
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
            className="clip-corner relative w-full max-w-sm overflow-hidden border border-white/10 bg-[#0b0d14]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pl-rule h-1 w-full" />
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center border border-white/10 bg-white/5 text-zinc-400 hover:text-white"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="px-5 pb-5 pt-5">
              <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.2em] text-[#00ff85]">
                Second screen // Crowd link
              </p>
              <h2 className="font-broadcast mt-1 text-3xl font-extrabold uppercase leading-none text-white">
                Scan on phone
                <br />
                <span className="text-[#ff2882]">to join the VAR shift</span>
              </h2>

              <div className="mt-4 flex justify-center">
                <div className="bg-white p-3">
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

              <div className="clip-slant-both mt-4 bg-[#37003c] px-3 py-2 text-center font-broadcast text-lg font-bold uppercase tracking-wide text-white">
                Scan · draw · vote live
              </div>

              <div className="mt-3 flex items-stretch gap-2">
                <div className="font-telemetry min-w-0 flex-1 truncate border border-white/10 bg-black/40 px-3 py-2.5 text-xs text-zinc-400">
                  {shareUrl}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`flex shrink-0 items-center gap-1.5 px-3 font-telemetry text-xs font-bold uppercase transition active:scale-95 ${
                    copied ? 'bg-[#00ff85] text-[#07090e]' : 'bg-[#ff2882] text-white hover:brightness-110'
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
