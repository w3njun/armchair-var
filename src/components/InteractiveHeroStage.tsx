import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { playVarBeep, unlockAudio } from '../lib/audio';
import SpritePlayer from './SpritePlayer';

type CameraMode = 'pitch' | 'microscope' | 'radar';
type PipReaction = 'var' | 'flag' | 'riot';

interface LaserPin {
  id: number;
  xPct: number;
  yPct: number;
  call: 'offside' | 'onside' | 'riot';
  label: string;
}

const PIN_VERDICTS: ReadonlyArray<{ call: LaserPin['call']; label: string }> = [
  { call: 'offside', label: '0.2mm ARMPIT · OFFSIDE!' },
  { call: 'onside', label: '0.1mm SHOELACE · PLAY ON!' },
  { call: 'riot', label: '90+7\' ROBBERY · RIOT!' },
  { call: 'offside', label: '0.4mm EARLOBE · NO GOAL!' },
  { call: 'onside', label: '0.0mm LEVEL · GOAL STANDS!' },
  { call: 'riot', label: 'PGMOL APOLOGY INCOMING!' },
];

const PIP_META: Record<PipReaction, { src: string; badge: string; alt: string; accent: string; fps: number }> = {
  var: {
    src: '/art/sprite-var-signal.jpg',
    badge: 'VAR BOX',
    alt: 'Stop-motion referee drawing the VAR TV screen gesture',
    accent: 'border-[#04f5ff]/70 text-[#04f5ff]',
    fps: 3.6,
  },
  flag: {
    src: '/art/sprite-flag-whip.jpg',
    badge: 'FLAG UP',
    alt: 'Stop-motion linesman snapping the offside flag upright',
    accent: 'border-red-400/80 text-red-300',
    fps: 4.2,
  },
  riot: {
    src: '/art/sprite-riot-meltdown.jpg',
    badge: 'RIOT!',
    alt: 'Stop-motion armchair fan having a full VAR meltdown',
    accent: 'border-[#ff2882]/80 text-[#ff2882]',
    fps: 4.4,
  },
};

const PIP_ORDER: PipReaction[] = ['var', 'flag', 'riot'];

export default function InteractiveHeroStage() {
  const [cam, setCam] = useState<CameraMode>('pitch');
  const [glitchKey, setGlitchKey] = useState(0);
  const [pip, setPip] = useState<PipReaction>('var');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [pin, setPin] = useState<LaserPin | null>(null);
  const [microMm, setMicroMm] = useState('0.204');
  const [mag, setMag] = useState(240);
  const pinIdxRef = useRef(0);
  const rainCanvasRef = useRef<HTMLCanvasElement>(null);

  /* Live slanting stadium rain over CAM 01 */
  useEffect(() => {
    if (cam !== 'pitch') return;
    const canvas = rainCanvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const drops = Array.from({ length: 68 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 10 + Math.random() * 18,
      speed: 0.012 + Math.random() * 0.018,
      alpha: 0.14 + Math.random() * 0.28,
    }));

    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.lineCap = 'round';

        for (const d of drops) {
          d.y += d.speed;
          d.x -= d.speed * 0.18;
          if (d.y > 1.05) {
            d.y = -0.08;
            d.x = Math.random() * 1.15;
          }
          if (d.x < -0.05) d.x = 1.05;

          const px = d.x * w;
          const py = d.y * h;
          ctx.strokeStyle = `rgba(215, 240, 255, ${d.alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - d.len * 0.18, py + d.len);
          ctx.stroke();
        }
      }
      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [cam]);

  /* Ticking forensic microscope numbers on CAM 02 */
  useEffect(() => {
    if (cam !== 'microscope') return;
    const id = window.setInterval(() => {
      setMicroMm((0.12 + Math.random() * 0.34).toFixed(3));
      setMag((prev) => (prev >= 400 ? 180 : prev + 15));
    }, 260);
    return () => window.clearInterval(id);
  }, [cam]);

  /* Clear interactive laser pin after 2.6s */
  useEffect(() => {
    if (!pin) return;
    const t = window.setTimeout(() => setPin(null), 2600);
    return () => window.clearTimeout(t);
  }, [pin]);

  const switchCam = (next: CameraMode) => {
    if (next === cam) return;
    setCam(next);
    setGlitchKey((k) => k + 1);
  };

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 5.5, ry: nx * 6.5 });
  };

  const handleStageClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (cam !== 'pitch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(12, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
    const pick = PIN_VERDICTS[pinIdxRef.current % PIN_VERDICTS.length];
    pinIdxRef.current += 1;

    unlockAudio();
    playVarBeep();

    setPin({ id: Date.now(), xPct, yPct, call: pick.call, label: pick.label });
    setPip(pick.call === 'offside' ? 'flag' : pick.call === 'riot' ? 'riot' : 'var');
  };

  const cyclePip = (e: ReactMouseEvent) => {
    e.stopPropagation();
    const next = PIP_ORDER[(PIP_ORDER.indexOf(pip) + 1) % PIP_ORDER.length];
    setPip(next);
  };

  const pipInfo = PIP_META[pip];

  return (
    <div
      className="group relative mx-auto aspect-[4/3] w-full max-w-xl select-none"
      style={{ perspective: '1100px' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      <div
        key={glitchKey}
        onClick={handleStageClick}
        className={`animate-crt-glitch relative h-full w-full overflow-hidden rounded-2xl border border-purple-500/50 bg-zinc-950 shadow-[0_0_70px_rgba(168,85,247,0.28)] transition-transform duration-200 ease-out ${
          cam === 'pitch' ? 'cursor-crosshair' : ''
        }`}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* ================= CAM 01: SURREAL PENALTY-SPOT ARMCHAIR ================= */}
        {cam === 'pitch' && (
          <>
            <img
              src="/art/hero-armchair-pitch.jpg"
              alt="Vintage burgundy armchair on a rain-soaked Premier League penalty spot flanked by red and blue VAR laser tripods"
              draggable={false}
              className="absolute inset-0 h-full w-full scale-[1.03] object-cover object-center transition-transform duration-500"
              style={{
                transform: `scale(1.04) translate(${tilt.ry * -0.9}px, ${tilt.rx * 0.9}px)`,
              }}
            />

            {/* Floodlight atmospheric breathing glow */}
            <div
              aria-hidden="true"
              className="animate-floodlight pointer-events-none absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-purple-400/20 via-cyan-300/10 to-transparent mix-blend-screen"
            />

            {/* Live slanting stadium rain */}
            <canvas
              ref={rainCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Sweeping subtle broadcast offside laser shimmer across the wet pitch */}
            <svg viewBox="0 0 400 300" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <filter id="hero-laser-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="2.5" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <g className="animate-laser-red" filter="url(#hero-laser-glow)" opacity="0.55">
                <line x1="214" y1="150" x2="220" y2="275" stroke="#ff2882" strokeWidth="1.8" strokeDasharray="5 3" />
              </g>
              <g className="animate-laser-blue" filter="url(#hero-laser-glow)" opacity="0.55">
                <line x1="186" y1="150" x2="180" y2="275" stroke="#04f5ff" strokeWidth="1.8" strokeDasharray="5 3" />
              </g>
            </svg>

            {/* Interactive click-to-measure VAR Laser Lock */}
            {pin && (
              <div
                key={pin.id}
                className="pointer-events-none absolute z-20"
                style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
              >
                <span
                  className={`animate-shockwave absolute left-0 top-0 h-14 w-14 rounded-full border-2 ${
                    pin.call === 'offside'
                      ? 'border-red-500 shadow-[0_0_24px_#ef4444]'
                      : pin.call === 'riot'
                        ? 'border-[#ff2882] shadow-[0_0_24px_#ff2882]'
                        : 'border-[#00ff85] shadow-[0_0_24px_#00ff85]'
                  }`}
                />
                {/* Crosshair hairlines */}
                <span className="absolute -left-8 top-0 h-[1.5px] w-16 -translate-y-1/2 bg-white/85 shadow-[0_0_8px_#fff]" />
                <span className="absolute left-0 -top-8 h-16 w-[1.5px] -translate-x-1/2 bg-white/85 shadow-[0_0_8px_#fff]" />
                <span
                  className={`font-telemetry animate-stamp-slam absolute left-3 -top-9 whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shadow-lg ${
                    pin.call === 'offside'
                      ? 'border-red-300 bg-red-600 text-white'
                      : pin.call === 'riot'
                        ? 'border-pink-200 bg-[#ff2882] text-white'
                        : 'border-emerald-200 bg-[#00ff85] text-zinc-950'
                  }`}
                >
                  {pin.label}
                </span>
              </div>
            )}

            {/* Corner Stop-Motion Claymation PIP Monitor (tap to cycle characters!) */}
            <button
              type="button"
              onClick={cyclePip}
              title="Tap to cycle Stockley Park stop-motion reactions"
              className={`absolute bottom-9 right-3 z-20 flex flex-col overflow-hidden rounded-xl border-2 bg-black/95 shadow-[0_8px_30px_rgba(0,0,0,0.85)] transition hover:scale-105 active:scale-95 ${pipInfo.accent}`}
            >
              <div className="relative h-24 w-24 sm:h-28 sm:w-28">
                <SpritePlayer
                  src={pipInfo.src}
                  alt={pipInfo.alt}
                  fps={pipInfo.fps}
                  holdLast={3}
                  playKey={pip}
                  className="h-full w-full"
                />
                <span className="font-telemetry absolute left-1 top-1 flex items-center gap-1 rounded bg-black/80 px-1 py-0.5 text-[8px] font-bold uppercase text-white">
                  <span className="h-1.5 w-1.5 animate-blink rounded-full bg-red-500" />
                  {pipInfo.badge}
                </span>
              </div>
              <span className="font-telemetry border-t border-white/10 bg-zinc-950 px-1.5 py-0.5 text-center text-[8px] font-bold uppercase tracking-wider text-zinc-400">
                Tap to swap ↻
              </span>
            </button>

            {/* Interactive prompt chip */}
            {!pin && (
              <span className="animate-float-chip font-telemetry pointer-events-none absolute bottom-10 left-3 z-10 rounded-md border border-[#00ff85]/60 bg-zinc-950/85 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#00ff85] shadow-[0_0_18px_rgba(0,255,133,0.3)]">
                ✦ Click pitch to fire VAR laser
              </span>
            )}
          </>
        )}

        {/* ================= CAM 02: FORENSIC 0.2MM SHOELACE LAB ================= */}
        {cam === 'microscope' && (
          <>
            <img
              src="/art/var-microscope.jpg"
              alt="Antique brass microscope and digital micrometer firing a green laser at a muddy football boot shoelace aglet"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700"
              style={{ transform: `scale(${1 + (mag - 180) / 900})` }}
            />
            {/* Sweeping cyan vernier caliper overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="animate-caliper-sweep relative h-36 w-36 rounded-full border border-[#00ff85]/60 shadow-[0_0_30px_rgba(0,255,133,0.35)]">
                <span className="absolute inset-x-0 top-1/2 h-[1px] bg-[#00ff85]/70" />
                <span className="absolute inset-y-0 left-1/2 w-[1px] bg-[#ff2882]/80" />
                <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#00ff85]/40" />
              </div>
            </div>
            <div className="font-telemetry pointer-events-none absolute bottom-10 left-3 flex flex-wrap gap-1.5">
              <span className="rounded border border-[#00ff85]/60 bg-zinc-950/90 px-2 py-1 text-[10px] font-bold text-[#00ff85] tabular-nums">
                AGLET Δ {microMm} mm
              </span>
              <span className="rounded border border-cyan-400/60 bg-zinc-950/90 px-2 py-1 text-[10px] font-bold text-cyan-300 tabular-nums">
                OPTICAL {mag}×
              </span>
            </div>
          </>
        )}

        {/* ================= CAM 03: CLASSIC TACTICAL PITCH RADAR ================= */}
        {cam === 'radar' && <ClassicPitchRadar />}

        {/* Global CRT scanlines & slow green scanner sweep */}
        <div className="pl-scanlines pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
        <div className="animate-var-scan-slow pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-emerald-400/15 to-transparent" />

        {/* Broadcast top chrome: LIVE badge + Camera Switcher */}
        <div className="absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded bg-red-600/95 px-2 py-1 font-telemetry text-[10px] font-extrabold uppercase tracking-wider text-white shadow-[0_0_20px_rgba(239,68,68,0.7)]">
          <span className="h-1.5 w-1.5 animate-blink rounded-full bg-white" />
          {cam === 'pitch' ? 'Stockley Park · Live' : cam === 'microscope' ? '0.2mm Lab · Macro' : 'Pitch Radar'}
        </div>

        <div
          className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-md border border-white/15 bg-zinc-950/85 p-0.5 backdrop-blur-sm"
          onClick={(e) => e.stopPropagation()}
        >
          {(
            [
              { id: 'pitch', label: 'CAM 01' },
              { id: 'microscope', label: '0.2mm LAB' },
              { id: 'radar', label: 'RADAR' },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => switchCam(b.id)}
              className={`font-telemetry rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider transition ${
                cam === b.id
                  ? 'bg-purple-600 text-white shadow-[0_0_12px_rgba(168,85,247,0.7)]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Bottom scrolling broadcast telemetry ticker */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 overflow-hidden border-t border-purple-500/40 bg-zinc-950/90 py-1">
          <div className="animate-marquee font-telemetry flex w-max gap-8 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
            {Array.from({ length: 2 }).map((_, k) => (
              <span key={k} className="flex gap-8">
                <span>CAM 04 · 1/2000s</span>
                <span className="text-[#00ff85]">Shoelace aglet calibrated</span>
                <span className="text-[#ff2882]">0.2mm armpit alert</span>
                <span className="text-[#04f5ff]">Tea mug temperature nominal</span>
                <span className="text-purple-300">Crowd sync live</span>
                <span className="text-yellow-300">PGMOL apology queued</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ClassicPitchRadar() {
  return (
    <>
      <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="pitch-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#064e3b" />
            <stop offset="1" stopColor="#022c22" />
          </linearGradient>
          <filter id="radar-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="400" height="300" fill="url(#pitch-bg)" />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={i * 50} y="0" width="25" height="300" fill="#10b981" opacity="0.06" />
        ))}
        <g stroke="#d1fae5" strokeOpacity="0.45" strokeWidth="1.5" fill="none">
          <rect x="12" y="14" width="376" height="272" />
          <rect x="300" y="70" width="88" height="160" />
          <rect x="356" y="112" width="32" height="76" />
          <path d="M300 118 A 34 34 0 0 0 300 182" />
          <circle cx="12" cy="150" r="48" />
          <rect x="388" y="130" width="8" height="40" strokeOpacity="0.8" />
        </g>
        <circle cx="330" cy="150" r="2" fill="#d1fae5" opacity="0.6" />

        <g>
          {[
            [255, 95, 'd'],
            [270, 175, 'd'],
            [240, 225, 'd'],
            [300, 140, 'd'],
            [286, 120, 'a'],
            [262, 205, 'a'],
            [215, 160, 'a'],
          ].map(([x, y, t], i) => (
            <g key={i} className="animate-player-bob" style={{ animationDelay: `${i * 0.35}s` }}>
              <circle cx={x as number} cy={y as number} r="9" fill={t === 'a' ? '#ef4444' : '#e4e4e7'} opacity="0.2" />
              <circle cx={x as number} cy={y as number} r="5.5" fill={t === 'a' ? '#ef4444' : '#f4f4f5'} stroke="#09090b" strokeWidth="1.5" />
            </g>
          ))}
          <circle cx="292" cy="128" r="3" fill="#fff" className="animate-blink" />
        </g>

        <g className="animate-laser-red" filter="url(#radar-glow)">
          <line x1="284" y1="14" x2="290" y2="286" stroke="#ef4444" strokeWidth="3" />
          <line x1="284" y1="14" x2="290" y2="286" stroke="#fff" strokeWidth="0.8" opacity="0.8" />
          <rect x="262" y="20" width="48" height="13" rx="3" fill="#ef4444" />
          <text x="286" y="30" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="JetBrains Mono, monospace">
            ATT
          </text>
        </g>
        <g className="animate-laser-blue" filter="url(#radar-glow)">
          <line x1="296" y1="14" x2="302" y2="286" stroke="#3b82f6" strokeWidth="3" />
          <line x1="296" y1="14" x2="302" y2="286" stroke="#fff" strokeWidth="0.8" opacity="0.8" />
          <rect x="276" y="266" width="48" height="13" rx="3" fill="#3b82f6" />
          <text x="300" y="276" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="JetBrains Mono, monospace">
            DEF
          </text>
        </g>
      </svg>

      <div className="pointer-events-none absolute left-[72%] top-1/2 h-[150%] w-[150%] -translate-x-1/2 -translate-y-1/2">
        <div className="animate-radar h-full w-full rounded-full bg-[conic-gradient(from_0deg,rgba(168,85,247,0.35),rgba(168,85,247,0)_18%,transparent_100%)]" />
      </div>

      <span className="animate-float-chip font-telemetry absolute left-[14%] top-[30%] rounded-md border border-red-400/70 bg-zinc-950/85 px-2 py-1 text-[11px] font-extrabold text-red-300 shadow-[0_0_18px_rgba(239,68,68,0.45)] sm:text-xs">
        0.2mm ARMPIT!
      </span>
      <span
        className="animate-float-chip font-telemetry absolute left-[22%] top-[62%] rounded-md border border-yellow-300/70 bg-zinc-950/85 px-2 py-1 text-[11px] font-extrabold text-yellow-300 shadow-[0_0_18px_rgba(250,204,21,0.4)] sm:text-xs"
        style={{ animationDelay: '1.1s' }}
      >
        90+7' DRAMA!
      </span>
      <span
        className="animate-float-chip font-telemetry absolute right-[6%] top-[42%] rounded-md border border-blue-400/70 bg-zinc-950/85 px-2 py-1 text-[11px] font-extrabold text-blue-300 shadow-[0_0_18px_rgba(59,130,246,0.45)] sm:text-xs"
        style={{ animationDelay: '2.2s' }}
      >
        CROWD: 71% OFFSIDE
      </span>
    </>
  );
}
