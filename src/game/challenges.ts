import { options, reviews, type Call, type Kind, type ReviewChallenge } from './decisions.ts';

export const WIDTH = 720;
export const HEIGHT = 450;
export const RUN_LENGTH = 5;
export const LIMIT_MS = 15_000;
export const CALL_POINTS = 40;
export const LINE_POINTS = 100;
export const SPEED_POINTS = 60;
export const LINE_PENALTY = 5;
export const MAX_POINTS = CALL_POINTS + LINE_POINTS + SPEED_POINTS;

export type Run = [across: number, down: number, travel: number, drift: number];
export type Point = [across: number, down: number];
export type Kit = [shirt: string, shorts: string, socks: string];

interface Shot {
  focus: Point;
  yaw: number;
  elevation: number;
  distance: number;
  lens: number;
}

export interface Camera extends Shot {
  direction: 1 | -1;
  closeUp: Shot;
}

interface Incident {
  date: string;
  competition: string;
  score: string;
  attack: string;
  subject: string;
  setup: string;
  verdict: string;
  deano: { correct: string; wrong: string; timeout: string };
  source: string;
  receive: Point;
  carry?: Point;
  support?: { run: Run; finish: Point };
  goalY: number;
  camera: Camera;
  attackingKit: Kit;
  defendingKit: Kit;
  teammates: Run[];
  emptyStands?: boolean;
  chip?: boolean;
}

export interface OffsideChallenge {
  kind?: never;
  id: string;
  name: string;
  minute: string;
  runner: Run;
  ball: Run;
  opponents: [keeper: Run, centreBack: Run, fullBack: Run, midfielder: Run, ...Run[]];
  explanation: string;
  match?: Incident;
}

const red: Kit = ['#ef1f3b', '#cd102c', '#ec203a'];
const redWhite: Kit = ['#e61c34', '#f8f9fb', '#151b2a'];
export type MatchChallenge = OffsideChallenge & { match: Incident };
export type Challenge = OffsideChallenge | ReviewChallenge;
export type Fixture = MatchChallenge | ReviewChallenge;

export const matchday: MatchChallenge[] = [
  {
    id: 'spurs-liverpool-2023', name: 'Spurs v Liverpool', minute: '34′',
    runner: [338, 166, 117, -17], ball: [223, 292, 73, -32],
    opponents: [[630, 220, -29, 0], [350, 125, 82, 13], [307, 241, 65, 25], [246, 310, 34, 21], [172, 169, 50, 24], [102, 267, 83, -7], [-26, 361, 55, -2], [-132, 155, 67, -11]],
    match: {
      date: '30 Sep 2023', competition: 'Premier League', score: '0–0', attack: 'Liverpool',
      subject: 'Díaz',
      setup: 'Liverpool are down to ten. Mohamed Salah sends Luis Díaz through the Spurs back line.',
      verdict: 'PGMOL confirmed Díaz was onside. The goal never counted.',
      deano: {
        correct: 'You saw it. I saw it. Now, which button tells the ref?',
        wrong: 'We’ve agreed on the wrong answer. Lovely teamwork, terrible outcome.',
        timeout: 'You were on mute. I’ve put it down to a communications issue.',
      },
      camera: {
        direction: 1, focus: [95, 249], yaw: -23.9, elevation: 15.5, distance: 71.5, lens: 1150,
        closeUp: { focus: [337, 150], yaw: 18, elevation: 23, distance: 62, lens: 3050 },
      },
      attackingKit: red, defendingKit: ['#ffffff', '#f2f3fc', '#fff'],
      teammates: [[198, 119, 85, 14], [123, 337, 71, -15], [83, 203, 22, -22], [-119, 291, 60, 4], [-163, 236, 40, 0]],
      receive: [524, 145], goalY: 241,
      source: 'https://www.premierleague.com/en/news/3718057',
    },
    explanation: 'Luis Díaz was onside. The flag went up and a VAR mix-up cost Liverpool the goal. PGMOL later confirmed the error.',
  },
  {
    id: 'arsenal-united-2023', name: 'Arsenal v Man Utd', minute: '88′',
    runner: [111, 174, 95, 39], ball: [38, 202, 59, -16],
    opponents: [[600, 227, -45, -14], [103, 253, -34, -32], [95, 127, 45, -11], [52, 296, 78, 23], [67, 187, -4, 33], [15, 245, 61, 7], [-72, 226, 61, -13], [-117, 128, 25, 13]],
    match: {
      date: '3 Sep 2023', competition: 'Premier League', score: '1–1', attack: 'Man Utd',
      subject: 'Garnacho',
      setup: 'Two minutes left. Casemiro slips the ball through to Alejandro Garnacho.',
      verdict: 'Garnacho was just beyond the line when Casemiro passed.',
      deano: {
        correct: 'Lovely spot. The away end would like a word. I’d take the stairs.',
        wrong: 'You’ve given United the winner. The Emirates is requesting your postcode.',
        timeout: 'Two minutes left in the match. You seem to have taken both.',
      },
      camera: {
        direction: 1, focus: [17, 195], yaw: 1, elevation: 13.2, distance: 54.5, lens: 1858,
        closeUp: { focus: [99, 201], yaw: -18, elevation: 17, distance: 69, lens: 3100 },
      },
      attackingKit: ['#273348', '#1a2337', '#c4cfd0'], defendingKit: ['#fa2034', '#fafafa', '#f9f7f8'],
      teammates: [[27, 335, 94, 26], [10, 281, 53, 2], [-74, 155, 55, -18], [-131, 292, 42, 21]],
      receive: [244, 196], carry: [482, 213], goalY: 241,
      source: 'https://www.premierleague.com/en/news/3668313',
    },
    explanation: 'Alejandro Garnacho beat the keeper, but VAR judged him just beyond the line when Casemiro passed. Arsenal went on to win 3–1.',
  },
  {
    id: 'everton-liverpool-2020', name: 'Everton v Liverpool', minute: '90+2′',
    runner: [479, 323, 85, -26], ball: [168, 338, 54, 9],
    opponents: [[617, 241, -8, -19], [470, 212, 37, 31], [459, 285, -13, -16], [357, 318, 48, -12], [296, 203, -36, 25], [360, 161, 46, 14], [428, 107, 71, 7]],
    match: {
      date: '17 Oct 2020', competition: 'Premier League', score: '2–2', attack: 'Liverpool',
      subject: 'Mané',
      setup: 'Thiago Alcântara finds Sadio Mané. Judge that pass, not the cutback to Jordan Henderson.',
      verdict: 'Mané was offside one pass before Henderson’s finish.',
      deano: {
        correct: 'That’s a derby decided by a shirt seam. Get the kit man on the line.',
        wrong: 'You’ve started a party on the red half of Merseyside. Now go and stop it.',
        timeout: 'I asked for a line, not a full survey of Goodison Park.',
      },
      camera: {
        direction: -1, focus: [329, 287], yaw: 20.4, elevation: 9.6, distance: 34.7, lens: 703,
        closeUp: { focus: [470, 271], yaw: -10, elevation: 13, distance: 45, lens: 1900 },
      },
      attackingKit: red, defendingKit: ['#1662f8', '#fbfbff', '#2350d7'], emptyStands: true,
      teammates: [[234, 381, 44, -13], [458, 130, 54, 10], [302, 117, 61, 12], [133, 226, 56, 10]],
      receive: [580, 292], support: { run: [359, 213, 77, -5], finish: [520, 222] }, goalY: 231,
      source: 'https://www.premierleague.com/en/news/1872689',
    },
    explanation: 'Jordan Henderson scored from Sadio Mané’s cutback. VAR ruled Mané narrowly offside on the earlier pass from Thiago, so the derby finished level.',
  },
  {
    id: 'united-arsenal-2019', name: 'Man Utd v Arsenal', minute: '58′',
    runner: [461, 245, 63, -56], ball: [365, 123, 40, 39],
    opponents: [[604, 231, -49, 8], [431, 167, -48, -36], [502, 319, 97, 44], [302, 288, -43, 21], [378, 235, 40, -12], [252, 167, -9, -3]],
    match: {
      date: '30 Sep 2019', competition: 'Premier League', score: '1–0', attack: 'Arsenal',
      subject: 'Aubameyang',
      setup: 'Bukayo Saka picks up a loose ball and plays in Pierre-Emerick Aubameyang.',
      verdict: 'A deeper defender kept Aubameyang onside. Goal given.',
      deano: {
        correct: 'Flag up, goal given. That’s two celebrations for the price of one.',
        wrong: 'You and the assistant agree. Normally that’s a good sign.',
        timeout: 'By the time you’d spelt Aubameyang, he’d chipped the keeper.',
      },
      camera: {
        direction: 1, focus: [466, 213], yaw: 25, elevation: 16, distance: 62, lens: 1400,
        closeUp: { focus: [487, 268], yaw: -5, elevation: 19, distance: 63, lens: 3100 },
      },
      attackingKit: ['#ffd32c', '#ffbf16', '#ffcc18'], defendingKit: redWhite, chip: true,
      teammates: [[285, 335, 75, 18], [307, 187, 58, -24]],
      receive: [542, 222], goalY: 213,
      source: 'https://www.premierleague.com/en/news/1356087',
    },
    explanation: 'The assistant flagged Pierre-Emerick Aubameyang, but a deeper defender kept him onside on Bukayo Saka’s pass. VAR awarded the equaliser.',
  },
  {
    id: 'coventry-united-2024', name: 'Coventry v Man Utd', minute: '120+1′',
    runner: [451, 121, 91, 14], ball: [278, 177, 51, -54],
    opponents: [[646, 210, -18, -14], [424, 159, 55, 18], [444, 299, 86, -25], [330, 139, 61, -12], [370, 209, 76, 2], [297, 318, 12, -24]],
    match: {
      date: '21 Apr 2024', competition: 'FA Cup semi-final', score: '3–3', attack: 'Coventry',
      subject: 'Wright',
      setup: 'All square at Wembley. Check Haji Wright’s run before he crosses for Victor Torp.',
      verdict: 'Wright was offside before crossing for Torp. No goal.',
      deano: {
        correct: 'Correct. I’ll let you explain it to the sky-blue half of Wembley.',
        wrong: 'I wanted the fairy tale too. Next time, half a size down on the boots.',
        timeout: 'We’ve gone to penalties. You’re still looking at the cross.',
      },
      camera: {
        direction: 1, focus: [406, 201], yaw: -11, elevation: 20, distance: 62, lens: 1450,
        closeUp: { focus: [440, 213], yaw: 10, elevation: 13, distance: 76, lens: 3050 },
      },
      attackingKit: ['#91e2ff', '#f9fdff', '#90d8ff'], defendingKit: redWhite,
      teammates: [[211, 227, 59, -13], [256, 97, 70, 22]],
      receive: [604, 115], support: { run: [383, 275, 124, -36], finish: [607, 212] }, goalY: 208,
      source: 'https://www.thefa.com/news/2024/apr/21/emirates-fa-cup-semi-final-report-20240421',
    },
    explanation: 'Victor Torp turned in Haji Wright’s cross. VAR judged Wright offside in the build-up. United survived and won the shootout.',
  },
];

export function replayMs(challenge: Challenge) {
  if (challenge.kind) return 3400;
  if (!challenge.match) return 1600;
  return challenge.match.carry ? 7300 : 5400;
}

export const drills: OffsideChallenge[] = [
  {
    id: 'channel-run', name: 'Into the channel', minute: '08:17',
    runner: [374, 142, 133, 34], ball: [238, 318, 74, -26],
    opponents: [[631, 238, -28, 14], [443, 267, 23, 39], [330, 85, -27, 26], [196, 215, 42, 21]],
    explanation: 'No. 4 is closer to goal than the runner. The keeper makes two opponents between No. 9 and the goal.',
  },
  {
    id: 'high-press', name: 'The high press', minute: '21:08',
    runner: [431, 303, 151, -36], ball: [204, 121, 76, 35],
    opponents: [[583, 221, -51, -13], [375, 166, -67, -39], [321, 364, 70, 38], [255, 243, -51, 17]],
    explanation: 'The back line steps out before the pass. No. 9 is beyond both the ball and No. 4 when the pass starts.',
  },
  {
    id: 'far-post', name: 'The far post', minute: '42:36',
    runner: [506, 146, 129, -17], ball: [322, 314, 101, 32],
    opponents: [[640, 248, -11, 22], [458, 215, 26, 47], [522, 353, 134, 29], [296, 85, 51, -32]],
    explanation: 'Look at No. 2 on the far side. That deeper run keeps No. 9 onside even though No. 4 has stepped up.',
  },
  {
    id: 'cutback', name: 'The cutback', minute: '59:04',
    runner: [538, 269, 123, -58], ball: [574, 95, 140, -28],
    opponents: [[642, 202, -17, -28], [482, 166, 48, -35], [435, 353, 62, 28], [258, 250, 69, -10]],
    explanation: 'The ball sets the line this time. No. 9 is behind it at the touch, even with only the keeper ahead.',
  },
  {
    id: 'sweeper', name: 'Out of the box', minute: '76:51',
    runner: [409, 137, 78, -38], ball: [271, 327, 105, 43],
    opponents: [[376, 225, -169, -19], [555, 258, 114, 29], [349, 363, 64, -9], [212, 110, -20, 23]],
    explanation: 'The goalkeeper has rushed out. No. 4 is now the last opponent and the keeper is second-last. No. 9 is beyond the keeper.',
  },
  {
    id: 'stoppage-time', name: 'One last chance', minute: '90+4′',
    runner: [469, 316, 153, 46], ball: [250, 127, 99, -20],
    opponents: [[612, 205, -33, 24], [460, 163, -65, 37], [395, 240, -30, -36], [271, 379, 79, 16]],
    explanation: 'A fraction too early. At first contact with the ball, the centre of No. 9 is just beyond No. 4.',
  },
];

export const roster: Fixture[] = [...matchday, ...reviews];
export const mix = { offside: 1, offsideReview: 1, card: 1, goal: 1, penalty: 1 } satisfies Record<Kind, number>;

function fixtureKey(call: Fixture) {
  return [call.name, call.match.date].join('|');
}

export function resolveRun(ids: unknown[]) {
  if (ids.length !== RUN_LENGTH || new Set(ids).size !== RUN_LENGTH) return null;
  const calls = ids.map(id => roster.find(item => item.id === id));
  if (!calls.every((item): item is Fixture => !!item)) return null;
  if (new Set(calls.map(fixtureKey)).size !== RUN_LENGTH) return null;
  return Object.entries(mix).every(([kind, count]) =>
    calls.filter(call => (call.kind ?? 'offside') === kind).length === count) ? calls : null;
}

function shuffle<T>(items: T[]) {
  for (let end = items.length - 1; end > 0; end--) {
    const pick = Math.floor(Math.random() * (end + 1));
    [items[end], items[pick]] = [items[pick], items[end]];
  }
  return items;
}

export function lineup(first?: string | null, previous: Challenge[] = []) {
  const pinned = roster.find(item => item.id === first);
  const recent = new Set(previous.map(item => item.id));
  const selected: Fixture[] = [];
  const fixtures = new Set(pinned ? [fixtureKey(pinned)] : []);
  for (const [kind, count] of Object.entries(mix)) {
    const pool = shuffle(roster.filter(call => (call.kind ?? 'offside') === kind && !fixtures.has(fixtureKey(call))));
    pool.sort((left, right) => Number(recent.has(left.id)) - Number(recent.has(right.id)));
    const slots = pinned && (pinned.kind ?? 'offside') === kind ? count - 1 : count;
    for (const call of pool.slice(0, slots)) {
      fixtures.add(fixtureKey(call));
      selected.push(call);
    }
  }
  shuffle(selected);
  return pinned ? [pinned, ...selected] : selected;
}

export function choicesFor(challenge: Challenge): readonly Call[] {
  if (!challenge.kind) return options.offside;
  if (challenge.id === 'mazraoui-flag-2024') return ['play on', 'stop play', 'inconclusive'];
  if (challenge.topic === 'card') {
    // A caution is one choice. Only the repeat-booking questions ask for its consequence.
    const repeat = challenge.id === 'kovacic-rice-2023' || challenge.id === 'van-persie-whistle-2011';
    return ['no card', repeat ? 'second yellow' : 'yellow', 'straight red', 'inconclusive'];
  }
  return [...options[challenge.topic], 'inconclusive'];
}

export function isSubmission(challenge: Challenge, choice: unknown, line: unknown, timeout: boolean) {
  if (timeout ? choice !== null : !choicesFor(challenge).some(option => option === choice)) return false;
  if (challenge.kind) return line === null;
  return (timeout && line === null) || (typeof line === 'number' && Number.isInteger(line) && line >= 0 && line <= WIDTH);
}

export function reference(challenge: OffsideChallenge) {
  const secondLast = challenge.opponents.map(([across]) => across).sort((left, right) => right - left)[1];
  const boundary = Math.max(secondLast, challenge.ball[0]);
  const decision: typeof options.offside[number] = challenge.runner[0] > boundary ? 'offside' : 'onside';
  return { boundary, decision };
}

// The editor's five saved line calls agree with the reconstructed geometry.
// Díaz was flagged on the day despite the later confirmation that he was onside.
const reviewedLines: Record<string, typeof options.offside[number]> = {
  'spurs-liverpool-2023': 'onside',
  'arsenal-united-2023': 'offside',
  'everton-liverpool-2020': 'offside',
  'united-arsenal-2019': 'onside',
  'coventry-united-2024': 'offside',
};

export function answerFor(challenge: Challenge) {
  return challenge.kind ? challenge.decision : reviewedLines[challenge.id] ?? reference(challenge).decision;
}

export function matchRuling(challenge: Challenge) {
  if (challenge.kind) return challenge.matchRuling;
  if (!challenge.match) return null;
  return challenge.id === 'united-arsenal-2019' ? 'onside · goal' : 'offside · no goal';
}

export function judge(challenge: Challenge, call: Call | null, line: number | null, elapsed: number, timed: boolean) {
  const boundary = challenge.kind ? null : reference(challenge).boundary;
  const decision = answerFor(challenge);
  const expired = timed && elapsed >= LIMIT_MS;
  const choice = expired ? null : call;
  const correct = choice === decision && isSubmission(challenge, choice, line, false);
  const elapsedMs = Math.max(0, expired ? LIMIT_MS : Math.floor(elapsed));
  const base = timed && correct ? CALL_POINTS + (challenge.kind ? LINE_POINTS : 0) : 0;
  const precision = base && boundary !== null && line !== null ? Math.max(0, LINE_POINTS - LINE_PENALTY * Math.abs(line - boundary)) : 0;
  const timeFactor = Math.min(1, (LIMIT_MS - elapsedMs) / (LIMIT_MS - 1000));
  const speed = base ? Math.round(SPEED_POINTS * (challenge.kind ? 1 : precision / LINE_POINTS) * timeFactor ** 2) : 0;
  return { challenge, choice, decision, boundary, line, correct, elapsedMs, base, precision, speed, points: base + precision + speed };
}

export type Result = ReturnType<typeof judge>;
