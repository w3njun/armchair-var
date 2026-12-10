import type { RefereePersona } from '../types/var';

export const PERSONA_AVATAR: Record<RefereePersona, string> = {
  stockley_park_pedant: '/art/ref-olivar.jpg',
  sunday_league_ref: '/art/ref-deano.jpg',
  club_conspiracy: '/art/ref-tailor.jpg',
};

const PERSONA_RING: Record<RefereePersona, string> = {
  stockley_park_pedant: 'border-purple-400/80 shadow-[0_0_16px_rgba(168,85,247,0.5)]',
  sunday_league_ref: 'border-amber-400/80 shadow-[0_0_16px_rgba(245,158,11,0.5)]',
  club_conspiracy: 'border-emerald-400/80 shadow-[0_0_16px_rgba(16,185,129,0.5)]',
};

const PERSONA_BAR: Record<RefereePersona, string> = {
  stockley_park_pedant: 'bg-purple-400',
  sunday_league_ref: 'bg-amber-400',
  club_conspiracy: 'bg-emerald-400',
};

interface RefereeAvatarProps {
  persona: RefereePersona;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  active?: boolean;
  speaking?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-6 w-6 rounded',
  sm: 'h-9 w-9 rounded-md',
  md: 'h-12 w-12 rounded-lg',
  lg: 'h-16 w-16 rounded-xl',
} as const;

export default function RefereeAvatar({
  persona,
  size = 'md',
  active = false,
  speaking = false,
  className = '',
}: RefereeAvatarProps) {
  const src = PERSONA_AVATAR[persona];
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden border bg-zinc-950 transition-transform duration-300 ${
        SIZE_MAP[size]
      } ${active ? `${PERSONA_RING[persona]} scale-[1.04]` : 'border-zinc-700/80'} ${className}`}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        className="h-full w-full object-cover object-top"
      />
      {/* Holographic Panini foil shimmer when active */}
      {active && (
        <span
          aria-hidden="true"
          className="animate-foil-glint pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
        />
      )}
      {/* Live audio waveform indicator when speaking / ON AIR */}
      {speaking && (
        <span
          aria-hidden="true"
          className="absolute bottom-0.5 right-0.5 flex items-end gap-[2px] rounded-sm bg-zinc-950/85 px-1 py-0.5"
        >
          {[0, 140, 280, 90].map((delay, idx) => (
            <span
              key={idx}
              className={`animate-eq-bar w-[2px] rounded-full ${PERSONA_BAR[persona]}`}
              style={{ height: idx % 2 === 0 ? '9px' : '6px', animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      )}
    </span>
  );
}

/** Standalone live-mic audio waveform pill for commentary boxes */
export function OnAirEqualizer({ persona }: { persona: RefereePersona }) {
  return (
    <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
      {[0, 160, 320, 80, 240].map((delay, idx) => (
        <span
          key={idx}
          className={`animate-eq-bar w-[2.5px] rounded-full ${PERSONA_BAR[persona]}`}
          style={{ height: idx % 2 === 0 ? '11px' : '7px', animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}
