import type { VarLineSubmission, VarRuling } from '../types/var';

export interface ChallengeScenario {
  ruling: VarRuling;
  order: number;
  minute: string;
  title: string;
  imageSrc: string;
  isLocal: boolean;
  seedLines: VarLineSubmission[];
}

/**
 * Intentionally empty — real offside scenarios are loaded dynamically from
 * Supabase (`var_rulings` where `is_challenge = true` ordered by `scenario_order`).
 */
export const LOCAL_SCENARIOS: ChallengeScenario[] = [];

const MINUTE_RE = /^\s*(\d{1,3}(?:\+\d{1,2})?')\s*(?:·|-|–|\|)?\s*(.*)$/;

/** Turn Supabase challenge rows into the VAR Shift deck. */
export function buildScenarios(remote: VarRuling[]): ChallengeScenario[] {
  const challenges = remote
    .filter((r) => r.is_challenge === true)
    .sort((a, b) => (a.scenario_order ?? 99) - (b.scenario_order ?? 99));

  return challenges.map((r, i) => {
    const order = r.scenario_order ?? i + 1;
    const rawTitle = (r.scenario_title ?? '').trim();
    const m = rawTitle.match(MINUTE_RE);
    const minute = m && m[1] ? m[1] : `${60 + order * 5}'`;
    const title = (m && m[1] ? m[2] : rawTitle) || r.team_name || `Offside Call #${order}`;
    return {
      order,
      minute,
      title,
      imageSrc: r.clean_image_url || r.image_url,
      isLocal: false,
      seedLines: [],
      ruling: r,
    };
  });
}
