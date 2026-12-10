export type RefereePersona =
  | 'stockley_park_pedant'
  | 'sunday_league_ref'
  | 'club_conspiracy';

export type VoteType = 'robbery' | 'fair';
export type CrowdCall = 'offside' | 'onside';

export interface NormalizedLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface OfficialVarLines {
  red?: NormalizedLine | null;
  blue?: NormalizedLine | null;
  call: CrowdCall;
  label?: string;
}

export interface VarLineSubmission {
  id: string;
  ruling_id: string;
  red_line: NormalizedLine | null;
  blue_line: NormalizedLine | null;
  user_call: CrowdCall;
  created_at: string;
}

export interface VarLeaderboardEntry {
  id: string;
  player_name: string;
  referee_persona: string;
  correct_calls: number;
  total_calls: number;
  accuracy_pct: number;
  total_score: number;
  is_bot?: boolean;
  created_at: string;
}

export interface VarRuling {
  id: string;
  image_url: string;
  clean_image_url?: string | null;
  official_lines?: OfficialVarLines | null;
  is_challenge?: boolean;
  scenario_order?: number | null;
  scenario_title?: string | null;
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
  cleanImageUrl?: string;
  officialLines?: OfficialVarLines | null;
  teamName: string;
  persona: RefereePersona;
}

export interface PersonaOption {
  id: RefereePersona;
  name: string;
  styleTitle: string;
  shortLabel: string;
  badge: string;
  tagline: string;
  accentClass: string;
}

export const REFEREE_PERSONAS: PersonaOption[] = [
  {
    id: 'stockley_park_pedant',
    name: 'Michael Olivar',
    styleTitle: 'Stockley Park Pedant',
    shortLabel: 'M. OLIVAR',
    badge: 'PGMOL // SUB-MM',
    tagline: 'Obsessed with 0.2mm shoelace geometry, calibrated optical axes & bureaucratic jargon.',
    accentClass: 'border-purple-500/70 bg-purple-500/10 text-purple-300',
  },
  {
    id: 'sunday_league_ref',
    name: 'Mike Deano',
    styleTitle: 'Sunday League Ref',
    shortLabel: 'M. DEANO',
    badge: 'HUNGOVER // 9AM KO',
    tagline: 'Theatrical, three pints deep from last night, threatens no-look red cards for breathing.',
    accentClass: 'border-amber-500/70 bg-amber-500/10 text-amber-300',
  },
  {
    id: 'club_conspiracy',
    name: 'Anthony Tailor',
    styleTitle: 'Club Conspiracy Mode',
    shortLabel: 'A. TAILOR',
    badge: 'RIGGED // DOSSIER',
    tagline: 'Writes a dead-serious legal dossier proving the refereeing cartel is rigged against your club.',
    accentClass: 'border-emerald-500/70 bg-emerald-500/10 text-emerald-300',
  },
];

export function isRiotImminent(ruling: Pick<VarRuling, 'votes_robbery' | 'votes_fair'>): boolean {
  const total = ruling.votes_robbery + ruling.votes_fair;
  if (total < 3) return false;
  return ruling.votes_robbery / total > 0.7;
}
