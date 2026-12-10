import { REFEREE_PERSONAS, type RefereePersona } from '../types/var';
import RefereeAvatar from './RefereeAvatar';

export const PERSONA_EMOJI: Record<RefereePersona, string> = {
  stockley_park_pedant: '📐',
  sunday_league_ref: '🍺',
  club_conspiracy: '🕵️',
};

const TEAM_CHIPS = ['Arsenal', 'Real Madrid', 'Man Utd', 'Office Pantry FC', 'My Sanity FC'];

interface PersonaSelectorProps {
  persona: RefereePersona;
  onPersonaChange: (persona: RefereePersona) => void;
  teamName: string;
  onTeamNameChange: (name: string) => void;
  disabled?: boolean;
}

export default function PersonaSelector({
  persona,
  onPersonaChange,
  teamName,
  onTeamNameChange,
  disabled = false,
}: PersonaSelectorProps) {
  return (
    <div className="space-y-4">
      <div>
        <p className="font-telemetry mb-2 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          Pick your AI referee
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="AI referee">
          {REFEREE_PERSONAS.map((p) => {
            const active = p.id === persona;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => onPersonaChange(p.id)}
                className={`relative flex items-start gap-2.5 rounded-md border p-2.5 text-left transition active:scale-[0.98] disabled:opacity-60 sm:flex-col sm:gap-1.5 ${
                  active
                    ? `${p.accentClass} shadow-[0_0_18px_rgba(168,85,247,0.2)]`
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                <RefereeAvatar persona={p.id} size="md" active={active} speaking={active} />
                <span className="min-w-0 flex-1">
                  <span
                    className={`font-broadcast block text-lg font-bold uppercase leading-none ${
                      active ? 'text-white' : ''
                    }`}
                  >
                    {p.name}
                  </span>
                  <span className="mt-0.5 block text-[12px] font-semibold italic leading-tight opacity-90">
                    {p.styleTitle}
                  </span>
                  <span className="font-telemetry mt-1 block text-[9px] font-bold uppercase tracking-wider opacity-70">
                    {p.badge}
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-zinc-400 sm:line-clamp-3">{p.tagline}</span>
                </span>
                {active && (
                  <span className="font-telemetry absolute right-2 top-2 rounded-sm bg-white/90 px-1 text-[9px] font-bold text-zinc-950">
                    ON
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="team-name"
          className="font-telemetry mb-2 block text-[10px] uppercase tracking-[0.2em] text-zinc-500"
        >
          Victim club / team name
        </label>
        <input
          id="team-name"
          type="text"
          value={teamName}
          maxLength={40}
          disabled={disabled}
          onChange={(e) => onTeamNameChange(e.target.value)}
          placeholder="Who got robbed?"
          className="font-broadcast w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xl font-bold uppercase tracking-wide text-white placeholder:text-zinc-600 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/30 disabled:opacity-60"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TEAM_CHIPS.map((chip) => {
            const active = teamName.trim().toLowerCase() === chip.toLowerCase();
            return (
              <button
                key={chip}
                type="button"
                disabled={disabled}
                onClick={() => onTeamNameChange(chip)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 disabled:opacity-60 ${
                  active
                    ? 'border-purple-500/70 bg-purple-500/20 text-purple-100'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
