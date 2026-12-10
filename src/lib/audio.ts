// Pure Web Audio API synthesis — zero external audio files.

type AudioContextCtor = typeof AudioContext;

const MUTE_STORAGE_KEY = 'armchair-var:muted';

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = readStoredMute();
const muteListeners = new Set<(muted: boolean) => void>();

function readStoredMute(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function getCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = getCtor();
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

/**
 * Create / resume the singleton AudioContext. Must be called synchronously
 * inside a user gesture (click / touchend) for iOS Safari & mobile Chrome.
 */
export function unlockAudio(): void {
  const ac = getContext();
  if (!ac) return;
  if (ac.state === 'suspended') {
    void ac.resume().catch(() => undefined);
  }
  // iOS sometimes needs an actual (silent) buffer played inside the gesture.
  try {
    const buffer = ac.createBuffer(1, 1, 22050);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.connect(ac.destination);
    src.start(0);
  } catch {
    /* noop */
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
  } catch {
    /* noop */
  }
  muteListeners.forEach((fn) => fn(next));
}

export function subscribeMute(fn: (muted: boolean) => void): () => void {
  muteListeners.add(fn);
  return () => {
    muteListeners.delete(fn);
  };
}

function getReadyContext(): AudioContext | null {
  if (muted) return null;
  const ac = getContext();
  if (!ac) return null;
  if (ac.state === 'suspended') {
    void ac.resume().catch(() => undefined);
  }
  return ac;
}

function getNoiseBuffer(ac: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
  const length = Math.floor(ac.sampleRate * 1);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buffer;
  return buffer;
}

/** Crisp ~0.55s referee pea-whistle blast. */
export function playRefereeWhistle(): void {
  const ac = getReadyContext();
  if (!ac) return;

  const t0 = ac.currentTime + 0.02;
  const duration = 0.55;
  const tEnd = t0 + duration;

  // Master envelope
  const master = ac.createGain();
  master.gain.setValueAtTime(0.0001, t0);
  master.gain.exponentialRampToValueAtTime(0.32, t0 + 0.018);
  master.gain.setValueAtTime(0.32, t0 + 0.07);
  master.gain.linearRampToValueAtTime(0.26, tEnd - 0.12);
  master.gain.exponentialRampToValueAtTime(0.0001, tEnd);

  // Gentle presence shaping so it cuts through phone speakers without harshness
  const shelf = ac.createBiquadFilter();
  shelf.type = 'highshelf';
  shelf.frequency.value = 5000;
  shelf.gain.value = -6;

  const compressor = ac.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.ratio.value = 4;

  master.connect(shelf);
  shelf.connect(compressor);
  compressor.connect(ac.destination);

  // Pea-trill amplitude modulation stage (~36Hz)
  const am = ac.createGain();
  am.gain.value = 0.68;
  am.connect(master);

  const lfo = ac.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(36, t0);
  lfo.frequency.linearRampToValueAtTime(33, tEnd);

  const lfoAmDepth = ac.createGain();
  lfoAmDepth.gain.value = 0.32;
  lfo.connect(lfoAmDepth);
  lfoAmDepth.connect(am.gain);

  // Dual high oscillators with pea-trill FM
  const freqs: Array<[number, number, number]> = [
    [2720, 0.55, 70],
    [3080, 0.4, 80],
  ];
  const oscs: OscillatorNode[] = [];
  for (const [freq, level, fmDepth] of freqs) {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    // Slight pitch scoop on attack like a real blast
    osc.frequency.setValueAtTime(freq * 0.96, t0);
    osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.04);
    osc.frequency.setValueAtTime(freq, tEnd - 0.1);
    osc.frequency.linearRampToValueAtTime(freq * 0.985, tEnd);

    const fm = ac.createGain();
    fm.gain.value = fmDepth;
    lfo.connect(fm);
    fm.connect(osc.frequency);

    const g = ac.createGain();
    g.gain.value = level;
    osc.connect(g);
    g.connect(am);
    oscs.push(osc);
  }

  // Subtle filtered air-breath noise
  const noise = ac.createBufferSource();
  noise.buffer = getNoiseBuffer(ac);
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 3200;
  bp.Q.value = 0.9;
  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0.0001, t0);
  noiseGain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.012);
  noiseGain.gain.exponentialRampToValueAtTime(0.035, t0 + 0.09);
  noiseGain.gain.setValueAtTime(0.035, tEnd - 0.1);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);
  noise.connect(bp);
  bp.connect(noiseGain);
  noiseGain.connect(master);

  lfo.start(t0);
  noise.start(t0);
  oscs.forEach((o) => o.start(t0));
  const stopAt = tEnd + 0.05;
  lfo.stop(stopAt);
  noise.stop(stopAt);
  oscs.forEach((o) => o.stop(stopAt));
}

/** Subtle high-tech Stockley Park telemetry chirp. */
export function playVarBeep(): void {
  const ac = getReadyContext();
  if (!ac) return;

  const t0 = ac.currentTime + 0.01;
  const out = ac.createGain();
  out.gain.value = 0.11;

  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 4200;
  out.connect(lp);
  lp.connect(ac.destination);

  const notes: Array<[number, number]> = [
    [1568, 0],
    [2349, 0.07],
  ];
  for (const [freq, offset] of notes) {
    const osc = ac.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t0 + offset);
    const g = ac.createGain();
    const s = t0 + offset;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.5, s + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.065);
    osc.connect(g);
    g.connect(out);
    osc.start(s);
    osc.stop(s + 0.08);
  }
}
