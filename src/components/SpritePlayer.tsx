import { useEffect, useState } from 'react';

export interface SpritePlayerProps {
  /** Path to a 2x2 (4-frame) square sprite sheet in /art/ */
  src: string;
  alt: string;
  /** Frames per second (3.5–5 gives tactile Aardman stop-motion energy) */
  fps?: number;
  /** How many extra beats to hold the final punchline frame before looping */
  holdLast?: number;
  /** Playback mode */
  mode?: 'loop' | 'oneshot' | 'pingpong';
  /** Trigger key to replay a oneshot animation */
  playKey?: string | number;
  /** Whether animation is actively playing */
  playing?: boolean;
  /** Optional blend mode for pure-black backgrounds */
  blendLighten?: boolean;
  /** Adds subtle handcrafted stop-motion pop on each frame change */
  tactilePop?: boolean;
  className?: string;
}

const FRAME_POSITIONS: ReadonlyArray<readonly [string, string]> = [
  ['0%', '0%'],
  ['100%', '0%'],
  ['0%', '100%'],
  ['100%', '100%'],
];

/**
 * Plays a 2x2 Nano Banana stop-motion sprite sheet with authentic
 * frame-hold timing and optional tactile micro-bounce.
 */
export default function SpritePlayer({
  src,
  alt,
  fps = 4,
  holdLast = 2,
  mode = 'loop',
  playKey = 0,
  playing = true,
  blendLighten = false,
  tactilePop = true,
  className = '',
}: SpritePlayerProps) {
  const [step, setStep] = useState(0);

  // Build frame timeline: e.g. [0, 1, 2, 3, 3, 3]
  const timeline: number[] =
    mode === 'pingpong'
      ? [0, 1, 2, ...Array.from({ length: holdLast + 1 }, () => 3), 2, 1]
      : [0, 1, 2, ...Array.from({ length: holdLast + 1 }, () => 3)];

  useEffect(() => {
    setStep(0);
  }, [playKey, src]);

  useEffect(() => {
    if (!playing) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStep(timeline.length - 1);
      return;
    }

    const ms = Math.max(80, Math.round(1000 / fps));
    const id = window.setInterval(() => {
      setStep((prev) => {
        if (mode === 'oneshot') {
          return prev < timeline.length - 1 ? prev + 1 : prev;
        }
        return (prev + 1) % timeline.length;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [fps, mode, playing, timeline.length]);

  const frameIndex = timeline[Math.min(step, timeline.length - 1)] ?? 0;
  const [posX, posY] = FRAME_POSITIONS[frameIndex];

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative overflow-hidden select-none ${blendLighten ? 'mix-blend-lighten' : ''} ${className}`}
    >
      <div
        key={tactilePop ? `${playKey}-${frameIndex}` : undefined}
        className={`h-full w-full bg-no-repeat ${tactilePop ? 'animate-sprite-tick' : ''}`}
        style={{
          backgroundImage: `url(${src})`,
          backgroundSize: '200% 200%',
          backgroundPosition: `${posX} ${posY}`,
        }}
      />
    </div>
  );
}
