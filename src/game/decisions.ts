// The scheduling buckets stay stable even when two incidents ask different questions.
export type Kind = 'offside' | 'offsideReview' | 'card' | 'goal' | 'penalty';

export const options = {
  offside: ['onside', 'offside'],
  interference: ['interference', 'no interference'],
  deliberatePlay: ['deliberate play', 'deflection'],
  card: ['no card', 'yellow', 'second yellow', 'straight red'],
  foul: ['foul', 'no foul'],
  handball: ['handball offence', 'no offence'],
  penalty: ['penalty', 'no penalty'],
  boundary: ['in play', 'out of play'],
  'goal-line': ['over the line', 'not over the line'],
  restart: ['play on', 'stop play', 'retake'],
} as const;

type Topic = keyof typeof options;
export type Call = typeof options[Topic][number] | 'inconclusive';

type Ruling = {
  [T in Topic]: { topic: T; decision: typeof options[T][number] | 'inconclusive' }
}[Topic];

export type ReviewChallenge = Ruling & {
  id: string;
  kind: Exclude<Kind, 'offside'>;
  name: string;
  minute?: string;
  question: string;
  matchRuling: 'goal' | 'goal allowed' | 'no goal' | 'kick disallowed' | 'penalty' | 'no penalty' |
    'straight red' | 'yellow' | 'no card' | 'no second yellow' | 'second yellow';
  explanation: string;
  match: {
    competition: string;
    date: string;
    score?: string;
    setup: string;
    verdict: string;
    source: string;
  };
};

const questions: Record<Topic, string> = {
  offside: 'Onside or offside?',
  interference: 'Does the attacker interfere?',
  deliberatePlay: 'Did the defender play it deliberately?',
  card: 'Which card would you show?',
  foul: 'Was there a foul?',
  handball: 'Is it a handball offence?',
  penalty: 'Would you give a penalty?',
  boundary: 'Did the whole ball go out?',
  'goal-line': 'Did the whole ball cross the line?',
  restart: 'How should play restart?',
};

const specificQuestions: Record<string, string> = {
  'alvarez-slip-2025': 'Under the rules that night, do you stop the kick?',
  'mazraoui-flag-2024': 'Can play continue after the whistle?',
  'bellingham-words-2025': 'What sanction for the exchange?',
  'kovacic-rice-2023': 'Another booking for the tackle?',
  'gabriel-costa-2015': 'What card does the flick deserve?',
  'motta-busquets-2010': 'What card does the contact deserve?',
  'van-persie-whistle-2011': 'Another booking for shooting?',
};

type ReviewEntry = Ruling & Pick<ReviewChallenge, 'id' | 'kind' | 'name' | 'minute' | 'match' | 'matchRuling'> &
  Partial<Pick<ReviewChallenge, 'explanation'>>;

// decision is the editor's saved call. matchRuling records what happened on the pitch.
const entries: ReviewEntry[] = [
  {
    id: 'araujo-barcola-2024', kind: 'card',
    topic: 'card', decision: 'straight red', matchRuling: 'straight red',
    name: 'Barcelona v Paris Saint-Germain', minute: '29′',
    match: {
      competition: 'Champions League', date: '16 Apr 2024', score: '1–0',
      setup: 'Barcola is through on goal. Araújo challenges just outside the area.',
      verdict: 'Araújo was sent off for denying an obvious goalscoring opportunity.',
      source: 'https://www.theguardian.com/football/2024/apr/16/barcelona-paris-st-germain-champions-league-match-report',
    },
    explanation: 'The referee judged that Barcola was heading for goal with the ball within reach and no covering defender close enough to stop him. Barcelona finished the match with ten.',
  },
  {
    id: 'romero-corner-2022', kind: 'card',
    topic: 'card', decision: 'straight red', matchRuling: 'no card',
    name: 'Chelsea v Spurs', minute: '90+',
    match: {
      competition: 'Premier League', date: '14 Aug 2022', score: '2–1',
      setup: 'Romero pulls Cucurella’s hair as they jostle for position at a corner.',
      verdict: 'Romero stayed on. VAR official Mike Dean later said he should have recommended a review.',
      source: 'https://www.theguardian.com/football/2022/aug/14/chelsea-tottenham-hotspur-premier-league-match-report',
    },
    explanation: 'No red card was shown. Spurs equalised from the next corner. Dean later acknowledged that letting play continue without a review was a mistake.',
  },
  {
    id: 'de-jong-boot-2010', kind: 'card',
    topic: 'card', decision: 'straight red', matchRuling: 'yellow',
    name: 'Netherlands v Spain', minute: '28′',
    match: {
      competition: 'World Cup', date: '11 Jul 2010', score: '0–0',
      setup: 'De Jong’s boot catches Alonso high as they contest a dropping ball in the final.',
      verdict: 'De Jong was booked. Howard Webb later said he would have shown red with a clearer view.',
      source: 'https://www.theguardian.com/football/2010/jul/11/world-cup-final-holland-spain1',
    },
    explanation: 'Webb saw a high challenge but missed the full contact with Alonso’s chest. The yellow card stood and the Netherlands kept eleven players on the pitch at that point.',
  },
  {
    id: 'willock-byline-2023', kind: 'goal',
    topic: 'boundary', decision: 'in play', matchRuling: 'goal',
    name: 'Newcastle v Arsenal', minute: '64′',
    match: {
      competition: 'Premier League', date: '4 Nov 2023', score: '0–0',
      setup: 'Willock chases a shot towards the corner flag. The replay estimates the gap at the byline.',
      verdict: 'The goal stood. VAR found no conclusive evidence that the whole ball had gone out.',
      source: 'https://www.theguardian.com/football/2023/nov/04/newcastle-arsenal-premier-league-match-report',
    },
    explanation: 'The byline was one of three checks before Gordon’s goal was confirmed. The camera angle could not establish that the entire ball had crossed the line. The illustration cannot settle that margin.',
  },
  {
    id: 'mitoma-byline-2022', kind: 'goal',
    topic: 'boundary', decision: 'in play', matchRuling: 'goal',
    name: 'Japan v Spain', minute: '51′',
    match: {
      competition: 'World Cup', date: '1 Dec 2022', score: '1–1',
      setup: 'Mitoma stretches to return the ball across goal for Tanaka. Check the overhang at the byline.',
      verdict: 'Japan’s winner counted. VAR judged that part of the ball was still over the line.',
      source: 'https://www.theguardian.com/football/2022/dec/01/japan-spain-world-cup-group-e-match-report',
    },
    explanation: 'The whole ball has to cross the whole line. A strip of grass visible under a curved ball from the side can be misleading. The initial decision was overturned.',
  },
  {
    id: 'campbell-header-2004', kind: 'goal',
    topic: 'foul', decision: 'no foul', matchRuling: 'no goal',
    name: 'Portugal v England', minute: '90′',
    match: {
      competition: 'Euros', date: '24 Jun 2004', score: '1–1',
      setup: 'Campbell heads in a rebound while Terry and goalkeeper Ricardo compete for space.',
      verdict: 'The referee ruled out the header for a foul on Ricardo.',
      source: 'https://www.theguardian.com/football/2004/jun/24/minutebyminute.sport',
    },
    explanation: 'The referee judged that Terry impeded the goalkeeper as Campbell headed in. The quarter-final went to extra time and Portugal won on penalties.',
  },
  {
    id: 'doku-high-boot-2024', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'no penalty',
    name: 'Liverpool v Man City', minute: '90+',
    match: {
      competition: 'Premier League', date: '10 Mar 2024', score: '1–1',
      setup: 'Doku reaches a dropping ball. His boot catches Mac Allister high in the area.',
      verdict: 'No penalty was given. VAR left the on-field decision in place.',
      source: 'https://www.theguardian.com/football/2024/mar/10/liverpool-manchester-city-premier-league-match-report',
    },
    explanation: 'Liverpool appealed for a penalty. The officials allowed play to continue after reviewing the challenge. Playing the ball first does not automatically make a challenge legal.',
  },
  {
    id: 'gyokeres-arm-2026', kind: 'penalty',
    topic: 'handball', decision: 'handball offence', matchRuling: 'no penalty',
    name: 'Arsenal v Man City', minute: '90+',
    match: {
      competition: 'Premier League', date: '29 Nov 2026', score: '2–2',
      setup: 'Gvardiol’s header strikes Gyökeres near his chest. Check both arms as the ball arrives.',
      verdict: 'City got no penalty. A later independent panel voted 5–0 that one should have been awarded.',
      source: 'https://www.premierleague.com/en/news/4772129',
    },
    explanation: 'VAR described a tucked left hand. The panel identified the right arm as making the body bigger. The score here follows the match decision, and the still alone cannot resolve the whole movement.',
  },
  {
    id: 'kimpembe-turn-2019', kind: 'penalty',
    topic: 'handball', decision: 'handball offence', matchRuling: 'penalty',
    name: 'Paris Saint-Germain v Man Utd', minute: '90+',
    match: {
      competition: 'Champions League', date: '6 Mar 2019', score: '1–2',
      setup: 'Kimpembe jumps and turns away as Dalot shoots from distance. Check the position of the arm.',
      verdict: 'The referee awarded United a penalty after an on-field review.',
      source: 'https://www.theguardian.com/football/2019/mar/06/paris-saint-germain-manchester-united-champions-league-last-16-second-leg-match-report',
    },
    explanation: 'The review judged that Kimpembe’s arm made his body bigger and stopped the shot. Rashford converted the penalty and United advanced on away goals.',
  },
  {
    id: 'kovacic-rice-2023', name: 'Arsenal v Man City', kind: 'card',
    topic: 'card', decision: 'second yellow', matchRuling: 'no second yellow',
    match: {
      competition: 'Premier League', date: '8 Oct 2023',
      setup: 'Kovačić is already on a yellow. He lunges in as Rice carries the ball past him.',
      verdict: 'No second yellow. Kovačić stayed on.',
      source: 'https://www.theguardian.com/football/2023/oct/08/arsenal-manchester-city-premier-league-match-report',
    },
  },
  {
    id: 'onana-wolves-2023', name: 'Man Utd v Wolves', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'no penalty',
    match: {
      competition: 'Premier League', date: '14 Aug 2023',
      setup: 'Onana comes out to punch a cross and collides with Kalajdžić after the ball passes.',
      verdict: 'No penalty was given. Wolves’ manager reported an apology from PGMOL.',
      source: 'https://www.theguardian.com/football/2023/aug/14/wolves-gary-oneil-perplexed-by-non-award-of-penalty-at-manchester-united',
    },
  },
  {
    id: 'norgaard-assist-2023', name: 'Arsenal v Brentford', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'goal allowed',
    match: {
      competition: 'Premier League', date: '11 Feb 2023',
      setup: 'Nørgaard heads back across goal for Toney. Watch his position at the previous flick-on.',
      verdict: 'The equaliser stood. PGMOL acknowledged a review error. Nørgaard was offside.',
      source: 'https://www.theguardian.com/football/2023/feb/12/ivan-toney-receives-racist-messages-after-goal-at-arsenal-as-referees-body-admits-var-errors',
    },
  },
  {
    id: 'estupinan-line-2023', name: 'Crystal Palace v Brighton', kind: 'offsideReview',
    topic: 'offside', decision: 'onside', matchRuling: 'no goal',
    match: {
      competition: 'Premier League', date: '11 Feb 2023',
      setup: 'Estupiñán runs beyond the centre-back and scores. Look for the deepest Palace defender.',
      verdict: 'The Brighton goal was ruled out for offside. PGMOL acknowledged the error. The goal should have stood.',
      source: 'https://www.theguardian.com/football/2023/feb/12/ivan-toney-receives-racist-messages-after-goal-at-arsenal-as-referees-body-admits-var-errors',
    },
  },
  {
    id: 'rashford-run-2023', name: 'Man Utd v Man City', kind: 'offsideReview',
    topic: 'interference', decision: 'interference', matchRuling: 'goal allowed',
    match: {
      competition: 'Premier League', date: '14 Jan 2023',
      setup: 'Rashford follows a through ball without touching it. Fernandes arrives to score. Did the run affect City’s defenders?',
      verdict: 'The officials reversed the flag and allowed the goal.',
      source: 'https://www.theguardian.com/football/2023/jan/14/manchester-united-manchester-city-premier-league-match-report',
    },
  },
  {
    id: 'rodri-arm-2022', name: 'Everton v Man City', kind: 'penalty',
    topic: 'handball', decision: 'handball offence', matchRuling: 'no penalty',
    match: {
      competition: 'Premier League', date: '26 Feb 2022',
      setup: 'The ball bounces up towards Rodri’s arm inside the City box. Watch his movement towards it.',
      verdict: 'No penalty after review. Referees’ chief Mike Riley apologised to Everton.',
      source: 'https://www.theguardian.com/football/2022/mar/01/mike-riley-apologises-to-everton-for-mistake-in-not-spotting-rodri-handball',
    },
  },
  {
    id: 'maupay-whistle-2020', name: 'Brighton v Man Utd', kind: 'penalty',
    topic: 'handball', decision: 'handball offence', matchRuling: 'penalty',
    match: {
      competition: 'Premier League', date: '26 Sep 2020',
      setup: 'Maguire’s header hits Maupay’s raised hand. The referee blows for full time moments later.',
      verdict: 'The referee reviewed it after the whistle and awarded a penalty.',
      source: 'https://www.theguardian.com/football/2020/sep/26/brighton-manchester-united-premier-league-match-report',
    },
  },
  {
    id: 'nyland-goal-line-2020', name: 'Aston Villa v Sheffield United', kind: 'goal',
    topic: 'goal-line', decision: 'over the line', matchRuling: 'no goal',
    match: {
      competition: 'Premier League', date: '17 Jun 2020',
      setup: 'Nyland catches Norwood’s free kick and falls back against the post. Watch the ball in his hands.',
      verdict: 'No goal. The watch gave no signal. Hawk-Eye apologised for the missed goal.',
      source: 'https://www.theguardian.com/football/2020/jun/17/hawk-eye-apologises-goalline-error-sheffield-united-aston-villa',
    },
  },
  {
    id: 'lundstram-toe-2019', name: 'Spurs v Sheffield United', kind: 'offsideReview',
    topic: 'offside', decision: 'onside', matchRuling: 'no goal',
    match: {
      competition: 'Premier League', date: '9 Nov 2019',
      setup: 'Compare Lundstram’s boot with Dier’s shoulder before McGoldrick scores. The margin is disputed.',
      verdict: 'VAR ruled Lundstram offside by a toe. The replay shows the alternative reading that Dier’s shoulder kept him level.',
      source: 'https://www.theguardian.com/football/2019/nov/09/tottenham-hotspur-sheffield-united-premier-league-match-report',
    },
  },
  {
    id: 'lamela-contact-2018', name: 'Liverpool v Spurs', kind: 'penalty',
    topic: 'penalty', decision: 'no penalty', matchRuling: 'penalty',
    match: {
      competition: 'Premier League', date: '4 Feb 2018',
      setup: 'Van Dijk swings to clear the ball in stoppage time. Lamela steps across him in the area.',
      verdict: 'The assistant intervened and Spurs were given a penalty.',
      source: 'https://www.theguardian.com/football/2018/feb/04/liverpool-tottenham-hotspur-premier-league-match-report',
    },
  },
  {
    id: 'gabriel-costa-2015', name: 'Chelsea v Arsenal', kind: 'card',
    topic: 'card', decision: 'yellow', matchRuling: 'straight red',
    match: {
      competition: 'Premier League', date: '19 Sep 2015',
      setup: 'Gabriel flicks his heel back towards Costa after both players have been booked.',
      verdict: 'Gabriel was sent off before half-time. Arsenal won the wrongful dismissal appeal.',
      source: 'https://www.theguardian.com/football/2015/sep/22/arsenal-gabriel-paulista-wins-appeal-red-card-chelsea',
    },
  },
  {
    id: 'tchouameni-arm-2025', name: 'Barcelona v Real Madrid', kind: 'penalty',
    topic: 'handball', decision: 'no offence', matchRuling: 'no penalty',
    match: {
      competition: 'La Liga', date: '11 May 2025',
      setup: 'Barcelona appeal as a late effort hits Tchouaméni near the arm. Watch his silhouette as he turns.',
      verdict: 'Barcelona’s appeal was turned down.',
      source: 'https://www.theguardian.com/football/2025/may/11/barcelona-real-madrid-el-clasico-la-liga-match-report',
    },
  },
  {
    id: 'bellingham-words-2025', name: 'Osasuna v Real Madrid', kind: 'card',
    topic: 'card', decision: 'yellow', matchRuling: 'straight red',
    match: {
      competition: 'La Liga', date: '15 Feb 2025',
      setup: 'Bellingham exchanges words with the referee. The accounts differ over what was said.',
      verdict: 'Bellingham received a straight red. He disputed the interpretation of his words.',
      source: 'https://www.theguardian.com/football/2025/feb/15/european-football-real-madrid-osasuna-jude-bellingham-red-card',
    },
  },
  {
    id: 'yamal-flick-2024', name: 'Real Madrid v Barcelona', kind: 'goal',
    topic: 'goal-line', decision: 'inconclusive', matchRuling: 'no goal',
    match: {
      competition: 'La Liga', date: '21 Apr 2024',
      setup: 'Yamal flicks a corner towards the near post. Lunin reaches back. The gap at the line is an estimate.',
      verdict: 'No goal given. The video review did not establish a full crossing.',
      source: 'https://www.theguardian.com/football/2024/apr/21/bellingham-settles-clasico-with-real-madrids-winner-against-barcelona',
    },
  },
  {
    id: 'vinicius-shoulder-2024', name: 'Real Madrid v Almería', kind: 'goal',
    topic: 'handball', decision: 'handball offence', matchRuling: 'goal',
    match: {
      competition: 'La Liga', date: '21 Jan 2024',
      setup: 'Vinícius turns a cross in from close range. Look at where the ball hits between shoulder and arm.',
      verdict: 'Initially disallowed for handball, the goal was awarded on review.',
      source: 'https://www.theguardian.com/football/2024/jan/21/european-football-bayern-munich-stunned-by-weisers-winner-for-bremen',
    },
  },
  {
    id: 'lopy-break-2024', name: 'Real Madrid v Almería', kind: 'goal',
    topic: 'foul', decision: 'foul', matchRuling: 'no goal',
    match: {
      competition: 'La Liga', date: '21 Jan 2024',
      setup: 'Lopy catches Bellingham high as Almería break away. Arribas finishes the counter at the other end.',
      verdict: 'Arribas’s goal was disallowed after review of the contact.',
      source: 'https://www.theguardian.com/football/2024/jan/21/european-football-bayern-munich-stunned-by-weisers-winner-for-bremen',
    },
  },
  {
    id: 'raphinha-elbow-2023', name: 'Getafe v Barcelona', kind: 'card',
    topic: 'card', decision: 'yellow', matchRuling: 'straight red',
    match: {
      competition: 'La Liga', date: '13 Aug 2023',
      setup: 'Raphinha raises an elbow towards Álvarez while the ball is elsewhere.',
      verdict: 'Raphinha was sent off in the first half.',
      source: 'https://www.theguardian.com/football/2023/aug/13/getafe-barcelona-la-liga-match-report',
    },
  },
  {
    id: 'garcia-rodrygo-2022', name: 'Real Madrid v Barcelona', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'penalty',
    match: {
      competition: 'La Liga', date: '16 Oct 2022',
      setup: 'Rodrygo cuts inside as García steps across him. Watch the contact between their boots.',
      verdict: 'After VAR review Madrid received a penalty and Rodrygo scored.',
      source: 'https://www.theguardian.com/football/2022/oct/16/barcelona-real-madrid-clasico-la-liga-match-report',
    },
  },
  {
    id: 'militao-two-boxes-2021', name: 'Real Madrid v Sevilla', kind: 'penalty',
    topic: 'handball', decision: 'inconclusive', matchRuling: 'penalty',
    match: {
      competition: 'La Liga', date: '9 May 2021',
      setup: 'A corner hits Militão’s arm. Madrid break and Bono brings down Benzema at the other end.',
      verdict: 'The referee reversed Madrid’s penalty and awarded one to Sevilla for the earlier handball.',
      source: 'https://www.theguardian.com/football/2021/may/09/real-madrid-sevilla-la-liga-match-report',
    },
  },
  {
    id: 'felipe-derby-2021', name: 'Atlético Madrid v Real Madrid', kind: 'penalty',
    topic: 'handball', decision: 'no offence', matchRuling: 'no penalty',
    match: {
      competition: 'La Liga', date: '7 Mar 2021',
      setup: 'A cross strikes Felipe’s arm as he turns in the derby. Madrid appeal for handball.',
      verdict: 'The referee reviewed the incident and declined to give a penalty.',
      source: 'https://www.theguardian.com/football/2021/mar/07/atletico-madrid-real-madrid-la-liga-match-report',
    },
  },
  {
    id: 'lenglet-shirt-2020', name: 'Barcelona v Real Madrid', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'penalty',
    match: {
      competition: 'La Liga', date: '24 Oct 2020',
      setup: 'Lenglet grabs Ramos’s shirt as the two compete for a ball into the box at Camp Nou.',
      verdict: 'The referee pointed to the spot after review and Ramos converted.',
      source: 'https://www.theguardian.com/football/2020/oct/24/barcelona-real-madrid-la-liga-match-report',
    },
  },
  {
    id: 'mendy-bale-2019', name: 'Barcelona v Real Madrid', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'no goal',
    match: {
      competition: 'La Liga', date: '18 Dec 2019',
      setup: 'Mendy races down the wing before crossing for Bale to finish. Check the run at the pass.',
      verdict: 'Bale’s goal was disallowed for Mendy’s offside.',
      source: 'https://www.theguardian.com/football/2019/dec/18/barcelona-real-madrid-la-liga-match-report',
    },
  },
  {
    id: 'roberto-marcelo-2018', name: 'Barcelona v Real Madrid', kind: 'card',
    topic: 'card', decision: 'straight red', matchRuling: 'straight red',
    match: {
      competition: 'La Liga', date: '6 May 2018',
      setup: 'Roberto lashes out at Marcelo just before half-time as they run upfield.',
      verdict: 'Roberto was sent off.',
      source: 'https://www.theguardian.com/football/2018/may/06/barcelona-real-madrid-la-liga-match-report',
    },
  },
  {
    id: 'suarez-varane-2018', name: 'Barcelona v Real Madrid', kind: 'goal',
    topic: 'foul', decision: 'foul', matchRuling: 'goal',
    match: {
      competition: 'La Liga', date: '6 May 2018',
      setup: 'Suárez challenges Varane on the touchline and squares for Messi to score. Check the tackle.',
      verdict: 'Play continued and Messi’s second-half goal stood.',
      source: 'https://www.theguardian.com/football/2018/may/06/barcelona-real-madrid-la-liga-match-report',
    },
  },
  {
    id: 'messi-neto-2017', name: 'Valencia v Barcelona', kind: 'goal',
    topic: 'goal-line', decision: 'over the line', matchRuling: 'no goal',
    match: {
      competition: 'La Liga', date: '26 Nov 2017',
      setup: 'Messi’s shot slips through Neto’s gloves. The keeper scrambles back to claw it away.',
      verdict: 'No goal given. Replays reported in the match coverage show the ball over the line.',
      source: 'https://www.theguardian.com/football/2017/nov/26/lionel-messi-has-good-goal-ruled-out-in-barcelonas-draw-in-valencia',
    },
  },
  {
    id: 'messi-title-2014', name: 'Barcelona v Atlético Madrid', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'no goal',
    match: {
      competition: 'La Liga', date: '17 May 2014',
      setup: 'Messi fires in during the title decider. Look for the last touch before the ball reaches him.',
      verdict: 'The flag denied Barcelona the goal. Who made the last touch before Messi received the ball remains disputed.',
      source: 'https://www.theguardian.com/football/2014/may/17/barcelona-atletico-madrid-la-liga',
    },
  },
  {
    id: 'alvarez-slip-2025', name: 'Atlético Madrid v Real Madrid', kind: 'goal',
    topic: 'restart', decision: 'stop play', matchRuling: 'kick disallowed',
    match: {
      competition: 'Champions League', date: '12 Mar 2025',
      setup: 'Álvarez slips taking a shootout penalty. Watch the standing foot as he shoots.',
      verdict: 'The kick was recorded as missed after VAR identified two touches. UEFA said it would seek a review of the double-touch rule.',
      source: 'https://www.theguardian.com/football/2025/mar/13/uefa-to-ask-for-review-of-double-touch-rule-on-penalties-after-alvarez-incident',
    },
  },
  {
    id: 'mazraoui-flag-2024', name: 'Real Madrid v Bayern Munich', kind: 'offsideReview',
    topic: 'restart', decision: 'stop play', matchRuling: 'no goal',
    match: {
      competition: 'Champions League', date: '8 May 2024',
      setup: 'The flag goes up as Mazraoui challenges in the air. De Ligt finishes after the whistle.',
      verdict: 'Play had stopped before the ball went in. No goal.',
      source: 'https://www.theguardian.com/football/article/2024/may/08/disastrous-tuchel-rues-contentious-offside-call-as-bayern-cave-in-madrid',
    },
  },
  {
    id: 'livramento-deflection-2023', name: 'Paris Saint-Germain v Newcastle', kind: 'penalty',
    topic: 'handball', decision: 'no offence', matchRuling: 'penalty',
    match: {
      competition: 'Champions League', date: '28 Nov 2023',
      setup: 'The ball strikes Livramento’s chest and deflects onto his arm in stoppage time.',
      verdict: 'The initial decision to play on became a penalty after review.',
      source: 'https://www.theguardian.com/football/2023/nov/29/var-psg-penalty-newcastle-stood-down-uefa',
    },
  },
  {
    id: 'benzema-loose-ball-2022', name: 'Liverpool v Real Madrid', kind: 'offsideReview',
    topic: 'deliberatePlay', decision: 'inconclusive', matchRuling: 'no goal',
    match: {
      competition: 'Champions League', date: '28 May 2022',
      setup: 'A scramble sends the ball back to Benzema, who scores. Did Liverpool deliberately play it?',
      verdict: 'The offside decision stood after a long VAR check.',
      source: 'https://www.theguardian.com/football/2022/may/28/champions-league-final-match-report-liverpool-real-madrid',
    },
  },
  {
    id: 'sissoko-cross-2019', name: 'Spurs v Liverpool', kind: 'penalty',
    topic: 'handball', decision: 'no offence', matchRuling: 'penalty',
    match: {
      competition: 'Champions League', date: '1 Jun 2019',
      setup: 'Mané hits an early cross towards Sissoko as the midfielder points across the penalty area.',
      verdict: 'Liverpool were awarded a penalty in the opening minute.',
      source: 'https://www.theguardian.com/football/2019/jun/01/tottenham-liverpool-champions-league-final-match-report',
    },
  },
  {
    id: 'aguero-sterling-2019', name: 'Man City v Spurs', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'no goal',
    match: {
      competition: 'Champions League', date: '17 Apr 2019',
      setup: 'A back pass takes a touch on its way to Agüero. He finds Sterling for a stoppage-time finish.',
      verdict: 'VAR ruled Agüero offside and cancelled the goal.',
      source: 'https://www.theguardian.com/football/2019/apr/17/manchester-city-tottenham-hotspur-champions-league-quarter-final-second-leg-match-report',
    },
  },
  {
    id: 'llorente-corner-2019', name: 'Man City v Spurs', kind: 'goal',
    topic: 'handball', decision: 'handball offence', matchRuling: 'goal',
    match: {
      competition: 'Champions League', date: '17 Apr 2019',
      setup: 'Llorente turns a corner in at the near post. Watch the ball as it passes his elbow and hip.',
      verdict: 'After a video check the goal stood.',
      source: 'https://www.theguardian.com/football/2019/apr/17/manchester-city-tottenham-hotspur-champions-league-quarter-final-second-leg-match-report',
    },
  },
  {
    id: 'benatia-vazquez-2018', name: 'Real Madrid v Juventus', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'penalty',
    match: {
      competition: 'Champions League', date: '11 Apr 2018',
      setup: 'Vázquez waits to finish from close range. Benatia stretches around him from behind.',
      verdict: 'Real Madrid received a stoppage-time penalty.',
      source: 'https://www.theguardian.com/football/2018/apr/11/real-madrid-juventus-champions-league-quarter-final-second-leg-match-report',
    },
  },
  {
    id: 'ronaldo-extra-time-2017', name: 'Real Madrid v Bayern Munich', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'goal allowed',
    match: {
      competition: 'Champions League', date: '18 Apr 2017',
      setup: 'Ramos lofts the ball towards Ronaldo for an extra-time finish. Compare the run with Bayern’s back line.',
      verdict: 'No flag. Ronaldo’s goal counted. The match report describes Ronaldo as offside.',
      source: 'https://www.theguardian.com/football/2017/apr/18/real-madrid-bayern-munich-champions-league-quarter-final-match-report',
    },
  },
  {
    id: 'suarez-marquinhos-2017', name: 'Barcelona v Paris Saint-Germain', kind: 'penalty',
    topic: 'penalty', decision: 'inconclusive', matchRuling: 'penalty',
    match: {
      competition: 'Champions League', date: '8 Mar 2017',
      setup: 'Suárez goes down as Marquinhos follows him into the box. Barcelona need two more goals.',
      verdict: 'Neymar converted the awarded penalty to level the aggregate score.',
      source: 'https://www.theguardian.com/football/2017/mar/09/luis-suarez-dive-barcelona-cheating-psg',
    },
  },
  {
    id: 'ramos-milan-2016', name: 'Real Madrid v Atlético Madrid', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'goal allowed',
    match: {
      competition: 'Champions League', date: '28 May 2016',
      setup: 'Bale flicks a free kick on to Ramos in Milan. Freeze at the header before Ramos turns it in.',
      verdict: 'Madrid’s opening goal stood. The report puts Ramos beyond the line at the flick.',
      source: 'https://www.theguardian.com/football/2016/may/28/real-madrid-atletico-madrid-champions-league-final-match-report',
    },
  },
  {
    id: 'santana-winner-2013', name: 'Borussia Dortmund v Málaga', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'goal allowed',
    match: {
      competition: 'Champions League', date: '9 Apr 2013',
      setup: 'Santana pokes the ball home in a crowded goalmouth. Count the defenders at the last Dortmund touch.',
      verdict: 'The officials allowed the goal in added time. The report identifies offside at two points in the move.',
      source: 'https://www.theguardian.com/football/2013/apr/10/malaga-owner-blames-exit-on-racism',
    },
  },
  {
    id: 'pepe-alves-2011', name: 'Real Madrid v Barcelona', kind: 'card',
    topic: 'card', decision: 'straight red', matchRuling: 'straight red',
    match: {
      competition: 'Champions League', date: '27 Apr 2011',
      setup: 'Pepe challenges Alves with his studs up as both players reach for a loose ball.',
      verdict: 'Pepe was shown a straight red in the semi-final.',
      source: 'https://www.theguardian.com/football/2011/apr/27/real-madrid-barcelona-champions-league',
    },
  },
  {
    id: 'van-persie-whistle-2011', name: 'Barcelona v Arsenal', kind: 'card',
    topic: 'card', decision: 'no card', matchRuling: 'second yellow',
    match: {
      competition: 'Champions League', date: '8 Mar 2011',
      setup: 'Van Persie is on a booking. He shoots just after the whistle in a noisy Camp Nou.',
      verdict: 'A second yellow for playing on ended his match.',
      source: 'https://www.theguardian.com/football/2011/mar/08/barcelona-arsenal-champions-league',
    },
  },
  {
    id: 'motta-busquets-2010', name: 'Barcelona v Inter', kind: 'card',
    topic: 'card', decision: 'yellow', matchRuling: 'straight red',
    match: {
      competition: 'Champions League', date: '28 Apr 2010',
      setup: 'Already booked, Motta extends an arm as he shields the ball. Busquets goes down holding his face.',
      verdict: 'Motta was sent off in the first half.',
      source: 'https://www.theguardian.com/football/2010/apr/28/barcelona-internazionale-champions-league',
    },
  },
  {
    id: 'pique-anelka-2009', name: 'Chelsea v Barcelona', kind: 'penalty',
    topic: 'handball', decision: 'handball offence', matchRuling: 'no penalty',
    match: {
      competition: 'Champions League', date: '6 May 2009',
      setup: 'Anelka lifts the ball past Piqué and it strikes the defender’s hand. Chelsea appeal.',
      verdict: 'The referee waved away Chelsea’s appeal.',
      source: 'https://www.theguardian.com/football/2009/may/07/chelsea-barcelona-referee-penalties-hiddink-terry',
    },
  },
  {
    id: 'garcia-anfield-2005', name: 'Liverpool v Chelsea', kind: 'goal',
    topic: 'goal-line', decision: 'not over the line', matchRuling: 'goal',
    match: {
      competition: 'Champions League', date: '3 May 2005',
      setup: 'Gallas hooks García’s shot away at the Kop end. The gap at the line is an estimate.',
      verdict: 'The assistant signalled a goal and Liverpool went through. The assistant stood by the decision. The crossing remains disputed.',
      source: 'https://www.theguardian.com/football/2005/may/04/newsstory.championsleague200405',
    },
  },
  {
    id: 'di-maria-final-2022', name: 'Argentina v France', kind: 'penalty',
    topic: 'penalty', decision: 'inconclusive', matchRuling: 'penalty',
    match: {
      competition: 'World Cup', date: '18 Dec 2022',
      setup: 'Di María beats Dembélé down the left in the final. Check their feet as Dembélé chases back.',
      verdict: 'Argentina were given the opening penalty and Messi scored.',
      source: 'https://www.theguardian.com/football/2022/dec/18/world-cup-final-argentina-france-match-report',
    },
  },
  {
    id: 'alvarez-livakovic-2022', name: 'Argentina v Croatia', kind: 'penalty',
    topic: 'penalty', decision: 'inconclusive', matchRuling: 'penalty',
    match: {
      competition: 'World Cup', date: '13 Dec 2022',
      setup: 'Álvarez lifts the ball past the onrushing Livaković. The pair collide inside the area.',
      verdict: 'Argentina received a penalty in the semi-final.',
      source: 'https://www.theguardian.com/football/2022/dec/13/argentina-croatia-world-cup-semi-final-match-report',
    },
  },
  {
    id: 'gimenez-fall-2022', name: 'Portugal v Uruguay', kind: 'penalty',
    topic: 'handball', decision: 'no offence', matchRuling: 'penalty',
    match: {
      competition: 'World Cup', date: '28 Nov 2022',
      setup: 'Giménez slides to stop Fernandes. The ball strikes his trailing hand as he falls.',
      verdict: 'Portugal won a penalty for handball.',
      source: 'https://www.theguardian.com/football/2022/nov/28/portugal-uruguay-world-cup-group-h-match-report',
    },
  },
  {
    id: 'lautaro-shoulder-2022', name: 'Argentina v Saudi Arabia', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'no goal',
    match: {
      competition: 'World Cup', date: '22 Nov 2022',
      setup: 'De Paul releases Martínez against a high line. Compare the forward’s shoulder with Abdulhamid.',
      verdict: 'The close first-half finish was ruled out for offside.',
      source: 'https://www.theguardian.com/football/2022/nov/22/argentina-saudi-arabia-world-cup-group-c-match-report',
    },
  },
  {
    id: 'estrada-keeper-2022', name: 'Qatar v Ecuador', kind: 'offsideReview', minute: '3′',
    topic: 'offside', decision: 'offside', matchRuling: 'no goal',
    match: {
      competition: 'World Cup', date: '20 Nov 2022', score: '0–0',
      setup: 'Check Estrada’s boot when Torres heads the ball. The goal is to the left. The keeper is in blue.',
      verdict: 'VAR ruled Estrada offside. His boot was beyond Hassan and the keeper in blue. Only one Qatar player was closer to goal.',
      source: 'https://www.theguardian.com/football/2022/nov/20/qatar-ecuador-world-cup-match-report',
    },
    explanation: 'Al-Sheeb touched the free kick before it came off Torres’s head. At that instant the keeper was farther from goal than Hassan, the second-last opponent. Estrada’s right boot was beyond both Hassan and the ball. When he headed it back to Torres, he became involved in play. VAR ruled out Valencia’s goal.',
  },
  {
    id: 'robben-marquez-2014', name: 'Netherlands v Mexico', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'penalty',
    match: {
      competition: 'World Cup', date: '29 Jun 2014',
      setup: 'Robben turns inside Márquez in added time. Watch the defender’s leg as the winger goes down.',
      verdict: 'The Dutch received a late penalty and scored the winner.',
      source: 'https://www.theguardian.com/football/2014/jun/29/holland-mexico-world-cup-2014-last-16-match-report',
    },
  },
  {
    id: 'fred-lovren-2014', name: 'Brazil v Croatia', kind: 'penalty',
    topic: 'penalty', decision: 'no penalty', matchRuling: 'penalty',
    match: {
      competition: 'World Cup', date: '12 Jun 2014',
      setup: 'Lovren puts a hand on Fred’s shoulder as the striker tries to turn in the opening match.',
      verdict: 'The referee gave a penalty and Brazil went ahead.',
      source: 'https://www.theguardian.com/football/2014/jun/12/brazil-croatia-world-cup-2014-group-a-match-report',
    },
  },
  {
    id: 'suarez-line-2010', name: 'Uruguay v Ghana', kind: 'penalty',
    topic: 'handball', decision: 'handball offence', matchRuling: 'penalty',
    match: {
      competition: 'World Cup', date: '2 Jul 2010',
      setup: 'Adiyiah heads towards goal and Suárez reaches up with both hands on the line.',
      verdict: 'Suárez was sent off and Ghana were awarded a penalty rather than a goal.',
      source: 'https://www.theguardian.com/football/2010/jul/02/uruguay-ghana-world-cup-report',
    },
  },
  {
    id: 'tevez-opener-2010', name: 'Argentina v Mexico', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'goal allowed',
    match: {
      competition: 'World Cup', date: '27 Jun 2010',
      setup: 'The keeper is out. Messi chips the loose ball to Tévez, who heads into an empty net.',
      verdict: 'The officials allowed Tévez’s header. The match report identifies an uncalled offside.',
      source: 'https://www.theguardian.com/football/2010/jun/27/argentina-mexico-world-cup-2010',
    },
  },
  {
    id: 'lampard-bounce-2010', name: 'Germany v England', kind: 'goal',
    topic: 'goal-line', decision: 'over the line', matchRuling: 'no goal',
    match: {
      competition: 'World Cup', date: '27 Jun 2010',
      setup: 'Lampard’s shot strikes the underside of the bar, bounces and spins away. Check where it lands.',
      verdict: 'No goal was given and England remained behind. Replays showed the ball across the line.',
      source: 'https://www.theguardian.com/football/2010/jun/27/germany-england-world-cup-2010',
    },
  },
  {
    id: 'zidane-final-2006', name: 'Italy v France', kind: 'card',
    topic: 'card', decision: 'straight red', matchRuling: 'straight red',
    match: {
      competition: 'World Cup', date: '9 Jul 2006',
      setup: 'Zidane turns back towards Materazzi in extra time. The ball is well away from the incident.',
      verdict: 'Zidane received a straight red for a headbutt.',
      source: 'https://www.theguardian.com/football/2006/jul/10/worldcup2006.match1',
    },
  },
  {
    id: 'maradona-opener-1986', name: 'Argentina v England', kind: 'goal',
    topic: 'handball', decision: 'handball offence', matchRuling: 'goal',
    match: {
      competition: 'World Cup', date: '22 Jun 1986',
      setup: 'Maradona jumps alongside Shilton as the ball loops up. Watch how he puts it past the keeper.',
      verdict: 'The referee awarded Argentina the opening goal. Retrospective coverage shows Maradona used his hand.',
      source: 'https://www.theguardian.com/football/2020/apr/26/world-cup-questions-were-england-robbed-by-argentina-at-mexico-86',
    },
  },
  {
    id: 'hurst-wembley-1966', name: 'England v West Germany', kind: 'goal',
    topic: 'goal-line', decision: 'inconclusive', matchRuling: 'goal',
    match: {
      competition: 'World Cup', date: '30 Jul 1966',
      setup: 'Hurst hits the underside of the bar in extra time. The replay estimates where the ball bounced.',
      verdict: 'The referee consulted his assistant and awarded England’s third goal. The crossing remains disputed.',
      source: 'https://www.theguardian.com/football/blog/2014/may/30/world-cup-final-1966-england-west-germany-live',
    },
  },
  {
    id: 'kane-dumfries-2024', name: 'Netherlands v England', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'penalty',
    match: {
      competition: 'Euros', date: '10 Jul 2024',
      setup: 'Kane gets his shot away as Dumfries raises a boot. Watch the contact just after the strike.',
      verdict: 'A VAR review led to an England penalty and Kane equalised.',
      source: 'https://www.theguardian.com/football/article/2024/jul/10/netherlands-england-euro-2024-semi-final-match-report',
    },
  },
  {
    id: 'cucurella-musiala-2024', name: 'Spain v Germany', kind: 'penalty',
    topic: 'handball', decision: 'inconclusive', matchRuling: 'no penalty',
    match: {
      competition: 'Euros', date: '5 Jul 2024',
      setup: 'Musiala shoots in extra time. The ball strikes Cucurella’s hand as he draws his arm in.',
      verdict: 'The appeal was turned down.',
      source: 'https://www.theguardian.com/football/article/2024/jul/05/spain-germany-euro-2024-quarter-final-match-report',
    },
  },
  {
    id: 'delaney-toe-2024', name: 'Germany v Denmark', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'no goal',
    match: {
      competition: 'Euros', date: '29 Jun 2024',
      setup: 'Delaney is involved in a scramble before Andersen fires past Neuer. Look at the position of his boot.',
      verdict: 'VAR found Delaney marginally offside and the Danish goal was ruled out.',
      source: 'https://www.theguardian.com/football/article/2024/jun/29/germany-denmark-euro-2024-match-report',
    },
  },
  {
    id: 'armstrong-orban-2024', name: 'Scotland v Hungary', kind: 'penalty',
    topic: 'penalty', decision: 'no penalty', matchRuling: 'no penalty',
    match: {
      competition: 'Euros', date: '23 Jun 2024',
      setup: 'Armstrong gets between Orbán and the ball. Check the contact as both players go down.',
      verdict: 'Scotland’s penalty appeal was rejected.',
      source: 'https://www.theguardian.com/football/article/2024/jun/23/steve-clarke-scotland-hungary-football-euro-2024',
    },
  },
  {
    id: 'dumfries-sightline-2024', name: 'Netherlands v France', kind: 'offsideReview',
    topic: 'interference', decision: 'interference', matchRuling: 'no goal',
    match: {
      competition: 'Euros', date: '21 Jun 2024',
      setup: 'Simons shoots with Dumfries beside Maignan. Check whether the keeper can move towards the ball.',
      verdict: 'Simons’s finish was ruled out because Dumfries was judged to interfere from an offside position.',
      source: 'https://www.theguardian.com/football/article/2024/jun/21/netherlands-denied-victory-over-france-after-xavi-simons-goal-ruled-out',
    },
  },
  {
    id: 'openda-control-2024', name: 'Belgium v Slovakia', kind: 'goal',
    topic: 'handball', decision: 'handball offence', matchRuling: 'no goal',
    match: {
      competition: 'Euros', date: '17 Jun 2024',
      setup: 'Openda controls a long pass and crosses for Lukaku to score. Check the touch near his hand.',
      verdict: 'VAR identified a handball by Openda and the late equaliser did not stand.',
      source: 'https://www.theguardian.com/football/article/2024/jun/17/belgium-slovakia-reaction-var-domenico-tedesco-lukaku',
    },
  },
  {
    id: 'sterling-maehle-2021', name: 'England v Denmark', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'penalty',
    match: {
      competition: 'Euros', date: '7 Jul 2021',
      setup: 'Sterling cuts in during extra time. Mæhle steps across as the winger squeezes between defenders.',
      verdict: 'The penalty stood after a check. England scored from the rebound.',
      source: 'https://www.theguardian.com/football/2021/jul/07/england-denmark-euro-2020-semi-final-match-report',
    },
  },
  {
    id: 'danielson-follow-through-2021', name: 'Sweden v Ukraine', kind: 'card',
    topic: 'card', decision: 'straight red', matchRuling: 'straight red',
    match: {
      competition: 'Euros', date: '29 Jun 2021',
      setup: 'Danielson plays the ball first. His follow-through catches Besyedin high on the leg.',
      verdict: 'Danielson was sent off in extra time.',
      source: 'https://www.theguardian.com/football/2021/jun/29/sweden-ukraine-euro-2020-last-16-match-report',
    },
  },
  {
    id: 'arnautovic-header-2021', name: 'Italy v Austria', kind: 'offsideReview',
    topic: 'offside', decision: 'offside', matchRuling: 'no goal',
    match: {
      competition: 'Euros', date: '26 Jun 2021',
      setup: 'A header across the box finds Arnautović at the far post. Check his position at the first header.',
      verdict: 'VAR disallowed the Austria header for offside.',
      source: 'https://www.theguardian.com/football/2021/jun/26/italy-austria-euro-2020-match-report',
    },
  },
  {
    id: 'lloris-punch-2021', name: 'Portugal v France', kind: 'penalty',
    topic: 'penalty', decision: 'penalty', matchRuling: 'penalty',
    match: {
      competition: 'Euros', date: '23 Jun 2021',
      setup: 'Lloris charges out to punch a free kick and catches Danilo in the face.',
      verdict: 'Portugal received a first-half penalty.',
      source: 'https://www.theguardian.com/football/2021/jun/23/portugal-france-euro-2020-match-report',
    },
  },
  {
    id: 'schweinsteiger-arm-2016', name: 'Germany v France', kind: 'penalty',
    topic: 'handball', decision: 'inconclusive', matchRuling: 'penalty',
    match: {
      competition: 'Euros', date: '7 Jul 2016',
      setup: 'Schweinsteiger jumps alongside Evra at a corner. Watch the raised arm as the ball arrives.',
      verdict: 'France were awarded a penalty just before the break.',
      source: 'https://www.theguardian.com/football/2016/jul/07/germany-france-euro-2016-match-report',
    },
  },
  {
    id: 'devic-clearance-2012', name: 'England v Ukraine', kind: 'goal',
    topic: 'goal-line', decision: 'over the line', matchRuling: 'no goal',
    match: {
      competition: 'Euros', date: '19 Jun 2012',
      setup: 'Dević’s shot beats Hart. Terry makes a desperate clearance with the ball dropping behind the keeper.',
      verdict: 'No goal was signalled. The report shows a crossing but also notes an earlier missed offside.',
      source: 'https://www.theguardian.com/football/2012/jun/19/euro-2012-england-ukraine-group-d',
    },
  },
];

export const reviews: ReviewChallenge[] = entries.map(entry => ({
  ...entry,
  question: specificQuestions[entry.id] ?? questions[entry.topic],
  explanation: entry.explanation ?? entry.match.verdict,
}));
