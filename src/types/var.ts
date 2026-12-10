export type RefereePersona =
  | 'stockley_park_pedant'
  | 'sunday_league_ref'
  | 'club_conspiracy';

export type VoteType = 'robbery' | 'fair';

export interface VarRuling {
  id: string;
  image_url: string;
  team_name: string;
  persona: RefereePersona | string;
  verdict: string;
  millimeter_measurement: string;
  official_explanation: string;
  conspiracy_rant: string | null;
  votes_robbery: number;
  votes_fair: number;
  created_at: string;
}

export interface VarRulingRequest {
  imageUrl: string;
  teamName: string;
  persona: RefereePersona;
}

export interface PersonaOption {
  id: RefereePersona;
  name: string;
  shortLabel: string;
  badge: string;
  tagline: string;
  accentClass: string;
}

export const REFEREE_PERSONAS: PersonaOption[] = [
  {
    id: 'stockley_park_pedant',
    name: 'Stockley Park Pedant',
    shortLabel: 'PEDANT',
    badge: 'PGMOL // SUB-MM',
    tagline: 'Obsessed with 0.2mm shoelace geometry, calibrated pixel tolerances & bureaucratic jargon.',
    accentClass: 'border-purple-500/70 bg-purple-500/10 text-purple-300',
  },
  {
    id: 'sunday_league_ref',
    name: 'Sunday League Ref',
    shortLabel: 'SUNDAY REF',
    badge: 'HUNGOVER // 9AM KO',
    tagline: 'Three pints deep from last night, hates everyone, threatens red cards for breathing loudly.',
    accentClass: 'border-amber-500/70 bg-amber-500/10 text-amber-300',
  },
  {
    id: 'club_conspiracy',
    name: 'Club Conspiracy Mode',
    shortLabel: 'CONSPIRACY',
    badge: 'RIGGED // DOSSIER',
    tagline: 'Writes a dead-serious legal dossier proving the refereeing cartel is out to ruin your club.',
    accentClass: 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300',
  },
];

export function isRiotImminent(ruling: Pick<VarRuling, 'votes_robbery' | 'votes_fair'>): boolean {
  const total = ruling.votes_robbery + ruling.votes_fair;
  if (total < 3) return false;
  return ruling.votes_robbery / total > 0.7;
}
