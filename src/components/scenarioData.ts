import type { CrowdCall, NormalizedLine, OfficialVarLines, VarLineSubmission, VarRuling } from '../types/var';

export interface ChallengeScenario {
  ruling: VarRuling;
  /** Position within this shift (1-based). */
  order: number;
  /** Position within the whole Supabase bank (scenario_order), if known. */
  bankOrder: number;
  minute: string;
  title: string;
  imageSrc: string;
  isLocal: boolean;
  seedLines: VarLineSubmission[];
}

export interface ScenarioDeal {
  scenarios: ChallengeScenario[];
  bankTotal: number;
}

export const SHIFT_SIZE = 6;

/* ------------------------------------------------ seen-scenario tracking */

const SEEN_KEY = 'armchair-var:seen-scenarios';

export function readSeenScenarioIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function markScenarioSeen(id: string) {
  if (!id || id.startsWith('local-')) return;
  try {
    const seen = readSeenScenarioIds();
    if (seen.has(id)) return;
    seen.add(id);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-500)));
  } catch {
    /* storage blocked — dealing just falls back to bank order */
  }
}

/* ------------------------------------------------ local fallback bank */

interface LocalDef {
  order: number;
  title: string;
  team: string;
  persona: string;
  verdict: string;
  mm: string;
  explanation: string;
  rant: string | null;
  official: OfficialVarLines;
  votes: [number, number];
  crowd: Array<[CrowdCall, NormalizedLine]>;
}

const L = (x1: number, y1: number, x2: number, y2: number): NormalizedLine => ({ x1, y1, x2, y2 });

const LOCAL_DEFS: LocalDef[] = [
  {
    order: 1,
    title: `34' · Luis Díaz "Check Complete" (TOT vs LIV)`,
    team: 'Liverpool FC',
    persona: 'stockley_park_pedant',
    verdict: 'ONSIDE - GOAL SHOULD STAND',
    mm: "142 mm ONSIDE — Cristian Romero's trailing boot clearly plays Díaz onside.",
    explanation:
      'Michael Olivar here. Per Stockley Park Audio Annex 12(a), the attacker is unmistakably onside by a full boot length. Unfortunately, the booth uttered "Check complete, good process" while staring at the wrong on-field decision.',
    rant: null,
    official: { red: L(0.685, 0.35, 0.51, 0.85), blue: L(0.695, 0.35, 0.52, 0.85), call: 'onside', label: 'OFFICIAL VAR LINE (ONSIDE)' },
    votes: [19, 2],
    crowd: [
      ['onside', L(0.698, 0.35, 0.522, 0.85)],
      ['onside', L(0.692, 0.35, 0.517, 0.85)],
      ['onside', L(0.703, 0.35, 0.528, 0.85)],
      ['onside', L(0.688, 0.35, 0.514, 0.85)],
      ['onside', L(0.696, 0.35, 0.521, 0.85)],
      ['offside', L(0.682, 0.35, 0.506, 0.85)],
    ],
  },
  {
    order: 2,
    title: `17' · Bamford's Pointing Sleeve (CRY vs LEE)`,
    team: 'Leeds United',
    persona: 'club_conspiracy',
    verdict: 'OFFSIDE - NO GOAL',
    mm: "1.4 mm OFFSIDE — Patrick Bamford's pointing shirt sleeve crosses the plane.",
    explanation:
      'Anthony Tailor reporting for the record. The striker had the audacity to point where he wanted the pass, which the calibrated ruler has reclassified as an illegal scoring appendage. Goal chalked off.',
    rant: 'Exhibit A: a man gesturing like a traffic warden. Exhibit B: Stockley Park measuring from the hem of his sleeve while ignoring both feet.',
    official: { red: L(0.408, 0.34, 0.011, 0.52), blue: L(0.442, 0.34, 0.044, 0.52), call: 'offside', label: 'OFFICIAL VAR LINE (OFFSIDE)' },
    votes: [16, 3],
    crowd: [
      ['offside', L(0.412, 0.34, 0.015, 0.52)],
      ['offside', L(0.404, 0.34, 0.008, 0.52)],
      ['offside', L(0.418, 0.34, 0.022, 0.52)],
      ['offside', L(0.409, 0.34, 0.012, 0.52)],
      ['onside', L(0.436, 0.34, 0.039, 0.52)],
      ['onside', L(0.445, 0.34, 0.048, 0.52)],
      ['onside', L(0.428, 0.34, 0.031, 0.52)],
    ],
  },
  {
    order: 3,
    title: `90+2' · Mané's Merseyside Sleeve (EVE vs LIV)`,
    team: 'Liverpool FC',
    persona: 'stockley_park_pedant',
    verdict: 'OFFSIDE - NO GOAL',
    mm: "0.8 mm OFFSIDE — Sadio Mané's shoulder-sleeve edges past the 18-yard plane.",
    explanation:
      "Michael Olivar. Jordan Henderson's stoppage-time derby winner has been referred to the sub-millimetre audit desk. Under Law 11, Mané's upper sleeve protrudes 0.8 mm beyond the Everton defender. No goal.",
    rant: null,
    official: { red: L(0.218, 0.39, 0.274, 0.72), blue: L(0.226, 0.39, 0.282, 0.72), call: 'offside', label: 'OFFICIAL VAR LINE (OFFSIDE)' },
    votes: [14, 5],
    crowd: [
      ['offside', L(0.217, 0.39, 0.273, 0.72)],
      ['offside', L(0.221, 0.39, 0.277, 0.72)],
      ['offside', L(0.214, 0.39, 0.27, 0.72)],
      ['offside', L(0.22, 0.39, 0.276, 0.72)],
      ['onside', L(0.227, 0.39, 0.283, 0.72)],
      ['onside', L(0.224, 0.39, 0.28, 0.72)],
      ['onside', L(0.23, 0.39, 0.286, 0.72)],
    ],
  },
  {
    order: 4,
    title: `30' · Harry Kane Micro-Margin (LEE vs TOT)`,
    team: 'Tottenham Hotspur',
    persona: 'sunday_league_ref',
    verdict: 'OFFSIDE - FLAG UP',
    mm: "2.1 mm OFFSIDE — Kane's leaning shoulder pips the last Leeds defender.",
    explanation:
      "Mike Deano. Lovely ball through and Harry's dinked the keeper, only for some bloke in Uxbridge with a protractor to spot half a nostril past the mowing stripe. Flag's up, stop moaning.",
    rant: null,
    official: { red: L(0.319, 0.24, 0.409, 0.65), blue: L(0.327, 0.24, 0.417, 0.65), call: 'offside', label: 'OFFICIAL VAR LINE (OFFSIDE)' },
    votes: [11, 7],
    crowd: [
      ['offside', L(0.317, 0.24, 0.407, 0.65)],
      ['offside', L(0.322, 0.24, 0.412, 0.65)],
      ['offside', L(0.315, 0.24, 0.405, 0.65)],
      ['offside', L(0.32, 0.24, 0.41, 0.65)],
      ['onside', L(0.329, 0.24, 0.419, 0.65)],
      ['onside', L(0.326, 0.24, 0.416, 0.65)],
    ],
  },
  {
    order: 5,
    title: `90+3' · Agüero / Sterling UCL Heartbreak (MCI vs TOT)`,
    team: 'Manchester City',
    persona: 'club_conspiracy',
    verdict: 'OFFSIDE - NO GOAL',
    mm: "34 mm OFFSIDE — Agüero ahead on Bernardo Silva's deflected touch.",
    explanation:
      'Anthony Tailor. Ninety-third minute of a Champions League quarter-final. The Etihad is in orbit, Pep is sprinting down the touchline, and the booth has spotted a shin-deflection. Goal disallowed.',
    rant: "One tiny deflection off a shin and Spurs go through on away goals. Tell me that wasn't scripted in Nyon.",
    official: { red: L(0.166, 0.2, 0.14, 0.75), blue: L(0.203, 0.2, 0.177, 0.75), call: 'offside', label: 'OFFICIAL VAR LINE (OFFSIDE)' },
    votes: [10, 9],
    crowd: [
      ['offside', L(0.165, 0.2, 0.139, 0.75)],
      ['offside', L(0.17, 0.2, 0.144, 0.75)],
      ['offside', L(0.162, 0.2, 0.136, 0.75)],
      ['offside', L(0.168, 0.2, 0.142, 0.75)],
      ['offside', L(0.173, 0.2, 0.147, 0.75)],
      ['onside', L(0.2, 0.2, 0.174, 0.75)],
    ],
  },
  {
    order: 6,
    title: `80' · Mbappé Nations League Final (ESP vs FRA)`,
    team: 'France NT',
    persona: 'stockley_park_pedant',
    verdict: 'ONSIDE - GOAL STANDS',
    mm: "DELIBERATE PLAY RESET — Eric García's stretched touch plays Mbappé onside.",
    explanation:
      "Michael Olivar. Although Mbappé begins marginally beyond the plane when the pass is released, Spain's defender stretches intentionally to intercept, creating a new phase of play under IFAB Law 11.2. Goal stands.",
    rant: null,
    official: { red: L(0.742, 0.15, 0.613, 0.8), blue: L(0.734, 0.15, 0.605, 0.8), call: 'onside', label: 'OFFICIAL UEFA VAR LINE (ONSIDE)' },
    votes: [18, 4],
    crowd: [
      ['onside', L(0.735, 0.15, 0.606, 0.8)],
      ['onside', L(0.731, 0.15, 0.602, 0.8)],
      ['onside', L(0.738, 0.15, 0.609, 0.8)],
      ['onside', L(0.733, 0.15, 0.604, 0.8)],
      ['offside', L(0.744, 0.15, 0.615, 0.8)],
      ['offside', L(0.74, 0.15, 0.611, 0.8)],
      ['offside', L(0.747, 0.15, 0.618, 0.8)],
    ],
  },
];

const MINUTE_RE = /^\s*(\d{1,3}(?:\+\d{1,2})?')\s*(?:·|-|–|\|)?\s*(.*)$/;

function splitTitle(raw: string, fallbackOrder: number, team: string) {
  const t = raw.trim();
  const m = t.match(MINUTE_RE);
  const minute = m && m[1] ? m[1] : `${60 + fallbackOrder * 5}'`;
  const title = (m && m[1] ? m[2] : t) || team || `Offside Call #${fallbackOrder}`;
  return { minute, title };
}

function localRuling(d: LocalDef): VarRuling {
  return {
    id: `local-scenario-${d.order}`,
    image_url: `/samples/scenario-${d.order}.jpg`,
    clean_image_url: `/samples/scenario-${d.order}.jpg`,
    official_lines: d.official,
    is_challenge: true,
    scenario_order: d.order,
    scenario_title: d.title,
    team_name: d.team,
    persona: d.persona,
    verdict: d.verdict,
    millimeter_measurement: d.mm,
    official_explanation: d.explanation,
    conspiracy_rant: d.rant,
    votes_robbery: d.votes[0],
    votes_fair: d.votes[1],
    created_at: '2026-12-10T00:00:00.000Z',
  };
}

/** The 6 real matchday calls — used only when Supabase has 0 challenge rows (or is offline). */
export const LOCAL_SCENARIOS: ChallengeScenario[] = LOCAL_DEFS.map((d) => {
  const ruling = localRuling(d);
  const { minute, title } = splitTitle(d.title, d.order, d.team);
  return {
    ruling,
    order: d.order,
    bankOrder: d.order,
    minute,
    title,
    imageSrc: ruling.image_url,
    isLocal: true,
    seedLines: d.crowd.map(([call, line], i) => ({
      id: `seed-${d.order}-${i}`,
      ruling_id: ruling.id,
      red_line: call === 'offside' ? line : null,
      blue_line: call === 'onside' ? line : null,
      user_call: call,
      created_at: ruling.created_at,
    })),
  };
});

/* ------------------------------------------------ dealing */

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const bankSort = (a: VarRuling, b: VarRuling) =>
  (a.scenario_order ?? 9999) - (b.scenario_order ?? 9999) ||
  new Date(a.created_at).getTime() - new Date(b.created_at).getTime();

/**
 * Deal a VAR Shift from the Supabase challenge bank.
 *
 * - Picks `min(shiftSize, bank)` scenarios.
 * - When the bank is larger than one shift, unseen scenarios are dealt first
 *   (in bank order, so a first-time player gets the canonical opening calls),
 *   topped up with random previously-seen ones. Once everything has been seen,
 *   the whole bank is reshuffled.
 * - Falls back to the 6 local real-match calls if the bank is empty.
 */
export function buildScenarios(remote: VarRuling[], shiftSize = SHIFT_SIZE, seenIds?: Set<string>): ScenarioDeal {
  const bank = remote.filter((r) => r.is_challenge === true && Boolean(r.clean_image_url || r.image_url)).sort(bankSort);

  if (bank.length === 0) {
    return { scenarios: LOCAL_SCENARIOS.slice(0, shiftSize), bankTotal: LOCAL_SCENARIOS.length };
  }

  let picked: VarRuling[];
  if (bank.length <= shiftSize) {
    picked = bank;
  } else {
    const seen = seenIds ?? new Set<string>();
    const unseen = bank.filter((r) => !seen.has(r.id));
    if (unseen.length === 0) {
      picked = shuffle(bank).slice(0, shiftSize).sort(bankSort);
    } else {
      const fresh = unseen.slice(0, shiftSize);
      const topUp = shuffle(bank.filter((r) => seen.has(r.id))).slice(0, shiftSize - fresh.length);
      picked = [...fresh, ...topUp].sort(bankSort);
    }
  }

  const scenarios = picked.map((r, i) => {
    const bankOrder = r.scenario_order ?? bank.indexOf(r) + 1;
    const { minute, title } = splitTitle(r.scenario_title ?? '', bankOrder, r.team_name);
    return {
      order: i + 1,
      bankOrder,
      minute,
      title,
      imageSrc: r.clean_image_url || r.image_url,
      isLocal: false,
      seedLines: [],
      ruling: r,
    };
  });

  return { scenarios, bankTotal: bank.length };
}
