import type { Point } from '../game/challenges.ts';
import { actor, keeper, type Actor, type Beat, type Scene, type Shot } from './scene.ts';

interface Run {
  cue: string;
  moment: string;
  goal: Point;
  runner: Actor;
  marker: Actor;
  ball: Beat[];
  passer?: Actor;
  goalkeeper?: Actor;
  support?: Actor[];
  reverse?: boolean;
  detail?: Shot;
}

function line({ cue, moment, goal, runner, marker, ball, passer, goalkeeper, support = [], reverse, detail }: Run): Scene {
  const [, pass, row, height] = ball.find(beat => beat[0] === 0)!;
  const [, receive, channel] = ball.find(beat => beat[0] > 0)!;
  const header = height > 1.55;
  const heading = Math.atan2(channel-row,receive-pass);
  const dx = Math.cos(heading), dy = Math.sin(heading);
  // Offset the forehead or boot from the centre of the ball at first contact.
  const reach = header ? .32 : .49;
  const contact = header ? .21 : .14;
  const release = passer ?? actor('attack',[pass-2.16,row*1.27],[pass-reach*dx,row-reach*dy],[pass+.94,row*.79],
    { part:header ? 'head' : 'boot', lift:Math.max(0,height-1.71), target:[pass-contact*dx,row-contact*dy,height] },heading*180/Math.PI);
  const side = reverse ? 180 : 0;
  const angle = side + (row > 0 ? 13 : -13);
  const span = Math.max(17, Math.abs(pass)*1.55 + Math.abs(row)*.84 + 9);
  // Lower the sight line for widely separated players to keep the boots readable.
  const gap = Math.abs(marker.mark[1]-runner.mark[1]);
  const elevation = Math.min(21, Math.atan2(1.2,gap)*180/Math.PI);
  const lineWidth = Math.max(5.4, 5.2 + gap*.19, Math.abs(runner.mark[0]-marker.mark[0])*3);
  const mid = (axis: 0 | 1) => (runner.mark[axis]+marker.mark[axis])/2;
  return {
    kind:'offside', cue, moment, goal, ball, focus:[...runner.mark,.91],
    shots:[
      ['Pass & line', angle, 23, span, [pass*.38,row*.36,.85]],
      detail ?? ['Along line', side, elevation, lineWidth, [mid(0)+.25,mid(1),.93]],
      ['Overhead', side, 87, Math.max(span,Math.abs(row)*2.6+7), [pass*.35,row*.4,.3]],
    ],
    actors:[runner, marker, release, goalkeeper ?? keeper(goal), ...support],
  };
}

export const positions: Record<string, Scene> = {
  'norgaard-assist-2023': line({
    moment:'Flick-on', cue:'Freeze the flick-on in the crowd. Follow the runner who heads it back across goal towards the eventual scorer.',
    goal:[6.2,-2.24],
    runner:actor('attack',[-3,1.4],[.32,0],[1.89,.12],{ part:'head', at:1.16, target:[1.56,.16,1.92], lift:.22, turn:-62 },-12),
    marker:actor('defence',[-1.35,-2.8],[0,-1.02],[1.1,-1.25],{},-36),
    ball:[[-2,-8,-7,3,1.6],[0,-2.7,-4.7,1.98,.83],[1.16,1.78,.1,1.98],[1.4,2.28,-2.45,1.84]],
    support:[
      actor('attack',[-4,-6],[-1.3,-3.6],[2.07,-2.52],{ part:'head', at:1.4, target:[2.08,-2.49,1.78], lift:.1 }),
      actor('defence',[-3.24,3.4],[-1.67,2.32],[.3,1.3],{},5),
    ],
  }),
  'estupinan-line-2023': line({
    moment:'Pass', cue:'Compare the runner with the nearby centre-back, then check the full width for the deepest Palace defender.',
    goal:[14,5.2], reverse:true,
    runner:actor('attack',[-7.2,-1.7],[-.77,0],[5.42,1.4],{ part:'boot', at:1.4, target:[5.69,1.4,.1] },12),
    marker:actor('defence',[-1.35,8.1],[0,7.1],[3.6,5.3],{},-25),
    ball:[[-2,-11,8,.11],[0,-5.1,5.2,.12,.19],[1.4,5.84,1.4,.12]],
    support:[actor('defence',[-3.5,.95],[-1.5,.9],[3,1.34])],
  }),
  'lundstram-toe-2019': line({
    moment:'Build-up pass', cue:'Compare the runner’s boot with the defender’s shoulder. The match report disputes the margin, so this view illustrates a level line.',
    goal:[13,-26], reverse:true, detail:['Along line',180,12,8,[.38,-5,.98]],
    runner:actor('attack',[-6.7,2],[-.08,0],[4.51,.1],{ part:'boot', target:[.4,-.13,.08], plant:[-.35,.13,.1] },-4),
    marker:actor('defence',[-1.35,-10.4],[.076,-10.1],[3.65,-8.4],{ lean:.19 },47),
    ball:[[-2,-9,-6,.11],[0,-5,-3.6,.11,.23],[1.4,4.7,.1,.12]],
    support:[actor('defence',[-5.1,-2.2],[-2.4,-2.8],[1.1,-1.4])],
  }),
  'mendy-bale-2019': line({
    moment:'Release', cue:'Focus on the overlap on the left. Compare the wide runner to the Barcelona line before the cross for Bale.',
    goal:[21,17],
    runner:actor('attack',[-10,-1.3],[.08,0],[7.21,1],{ lean:.18, freeArm:'trailing' },13),
    marker:actor('defence',[-1.35,7.5],[0,6.6],[5.5,4.7],{},-28),
    ball:[[-2,-12,12,.13],[0,-6,9,.12,.64],[1.4,7.6,1,.11]],
    support:[actor('attack',[-5.3,9.4],[-2.48,9],[4,8.2])],
  }),
  'messi-title-2014': line({
    moment:'Contested cross', cue:'Watch the challenge for the cross. The flag depended on who touched it last. The replay still shows the later finish.',
    goal:[6.2,-.46], reverse:true, detail:['Along line',180,23,7.25,[-.57,-.79,.96]],
    runner:actor('attack',[-1.6,1],[.69,0],[1.12,.42],{},-28),
    marker:actor('defence',[-1.35,-2.1],[0,-1.6],[.74,-.73],{},14),
    ball:[[-2,-3,10,1.78,.64],[0,-1.91,-2.24,.65],[1.4,1.36,.34,.22]],
    // Keep both legs in the contest. The finish still cannot identify the last touch.
    passer:actor('attack',[-4.07,-1.9],[-2.44,-2.01],[-1.13,-1.15],
      { part:'boot', target:[-2.06,-2.15,.59], lean:.13 },-14),
    support:[
      actor('defence',[-3.7,-4],[-1.56,-2.74],[-.41,-.5],{ part:'boot', target:[-1.82,-2.36,.58] },130),
      actor('defence',[-3.24,2.24],[-1.67,1.5],[.3,.82],{},5),
    ],
  }),
  'aguero-sterling-2019': line({
    moment:'Glancing touch', cue:'Follow the attempted back pass. Freeze as it clips a City player and find the runner who goes on to set up the finish.',
    goal:[27,-7], reverse:true,
    runner:actor('attack',[-2.53,-1.1],[.24,0],[4.02,-.82],{ turn:-67 },-15),
    marker:actor('defence',[-1.35,-5.5],[0,-4.9],[3.48,-2.6],{},12),
    ball:[[-2,-15,7.75,.11],[-.53,-13.4,6.3,.11],[0,-10.34,4.58,.24,.19],[1.4,4.32,-.82,.11]],
    passer:actor('attack',[-12,3.2],[-10.13,4.12],[-8.86,4.31],
      { part:'boot', target:[-10.41,4.45,.2], drop:.28, lean:.19 },135),
    support:[
      actor('defence',[-15.32,6.82],[-13.25,6.04],[-9.16,4.93],
        { part:'boot', at:-.53, target:[-13.53,6.36,.11] },-28),
      actor('attack',[-6,-8],[-3.45,-8],[4.15,-6]),
      actor('defence',[-3.24,4.34],[-1.67,3.1],[.3,1.58],{},5),
    ],
  }),
  'ronaldo-extra-time-2017': line({
    moment:'Lofted pass', cue:'Freeze the chipped pass before the chest control in extra time. Compare the central striker with the retreating line.',
    goal:[14.4,-2.3],
    runner:actor('attack',[-1.92,.65],[1.35,0],[3.47,-.1],
      { part:'chest', at:1.4, target:[3.39,-.12,1.39], freeArm:'balance', turn:50 },146),
    marker:actor('defence',[-1.35,3.02],[0,2.4],[2.67,1.6],{},0),
    ball:[[-2,-19,-9,.11],[0,-14.4,-7.4,.14,2.17],[1.4,3.16,-.16,1.37]],
    support:[actor('defence',[-3.24,-3.36],[-.41,-2.26],[1.38,-1.22],{},5)],
  }),
  'ramos-milan-2016': line({
    moment:'First header', cue:'The set piece has two stages. Compare the near-goal runner at the headed flick, before he stretches a boot to finish.',
    goal:[4.6,1],
    runner:actor('attack',[-5.1,-2],[.19,0],[2.31,.21],
      { part:'boot', at:1.4, target:[2.86,.47,.43], lean:-.15, freeArm:'balance' },17),
    marker:actor('defence',[-1.35,1.98],[0,1.57],[1.75,.89],{},0),
    ball:[[-2,-17,-10,3.33,1.45],[0,-4.49,-2.66,2.14,.33],[1.4,3,.54,.45]],
    support:[
      actor('defence',[-6,-1],[-4.2,-1.98],[-2.9,-1],{ lift:.33 }),
      actor('defence',[-3.24,-2.2],[-1.67,-1.48],[.3,-.8],{},5),
    ],
  }),
  'santana-winner-2013': line({
    moment:'Final touch', cue:'Count opponents between the runner and the goal line as the ball breaks past the grounded keeper. Check the earlier cross separately.',
    goal:[1.79,2.74], detail:['Along line',0,20,6.1,[.09,.29,.87]],
    runner:actor('attack',[-2,-.82],[.63,0],[1.19,.23],
      { part:'boot', at:1.4, target:[1.36,.32,.16] },47),
    marker:actor('defence',[-1.35,-1.76],[0,-1.4],[.84,-.94],{},0),
    ball:[[-2,-6,4,1.1,.69],[0,-.58,1.43,.49],[1.4,1.5,.36,.17]],
    passer:actor('attack',[-2.68,2.1],[-1.19,1.81],[-.84,1.82],
      { part:'boot', target:[-.71,1.5,.46], drop:.52, lean:-.21, hold:.5 },-29),
    goalkeeper:actor('keeper',[1.27,3.08],[-.5,.74],[-.84,.56],{ at:-.66, fall:true },-148),
    support:[actor('defence',[.3,2],[1.42,1.14],[1.44,.96],{ drop:.54, lean:-.19, hold:1.3 },180)],
  }),
  'lautaro-shoulder-2022': line({
    moment:'Through ball', cue:'Check the forward’s shoulder as the ball is released against the high line. The pose illustrates the reported call. The graphic is a press comparison.',
    goal:[34,6.1],
    runner:actor('attack',[-9,-1.9],[.04,0],[8.62,2.06],{ lean:.3, freeArm:'trailing', turn:60 },-87),
    marker:actor('defence',[-1.35,3.72],[0,2.95],[8.19,2.42],{},0),
    ball:[[-2,-18,8,.12],[0,-12.6,6.5,.13,1.32],[1.4,8.81,2.06,.17]],
    support:[actor('defence',[-5,8],[-1.42,7],[4.9,6.1])],
  }),
  // Far side of the area. The keeper, two attackers and the line defender
  // converge under the delivery. The free kick is not the offside snapshot.
  'estrada-keeper-2022': {
    kind:'offside', moment:'First header', goal:[8.45,-12.8], focus:[0,0,1],
    cue:'Follow the glove and then the first attacking header. Freeze there and compare the receiving runner’s boot with the second-last opponent. One defender is deeper.',
    shots:[
      ['Free kick', 176, 14, 31, [-4,-8,1]],
      ['Along line', 180, 21, 5.4, [.17,0,.94]],
      ['Keeper check', 180, 78, 6.35, [.26,-.15,.8]],
    ],
    ball:[
      [-2,-26,-13,2.8,4.68],[-.04,-.67,-.36,2.24],[0,-.77,-.08,2.11,.16],
      [.4,.39,.46,1.81,1.05],[1.4,-1.54,.19,1.57],
    ],
    actors:[
      actor('attack',[-5.04,1.6],[-.12,.19],[1.56,1.04],
        { part:'boot', target:[.42,.04,.09], plant:[-.61,.38,.23], drop:.03, freeArm:'balance' }, 4),
      actor('defence',[-1.14,1.46],[0,.93],[.72,1.25],{},-99),
      actor('defence',[.57,-2.15],[1.76,-1.4],[1.94,-2.46],{},175),
      actor('attack',[-4.9,-1.1],[-.98,-.03],[-1.27,.15],
        { part:'head', target:[-.98,-.05,2.01], lift:.33 },-14),
      actor('keeper',[7.36,-10.92],[-.51,-.68],[-1.95,-.94],
        { part:'hands', target:[-.58,-.49,2.22], lift:.4, at:-.04 },135),
    ],
  },
  'tevez-opener-2010': line({
    moment:'Chip', cue:'Watch the ball come back from the keeper. Count opponents and compare the ball with the waiting attacker when the chip is played, before the header.',
    goal:[5.45,.45], detail:['Along line',0,18,8,[.22,.54,.94]],
    runner:actor('attack',[-1.4,-1.41],[2.33,0],[4.18,.16],
      { via:[[-1.08,-.86,-1.38]], part:'head', at:1.4, target:[4.13,.16,1.8], lift:.14, turn:56 },138),
    marker:actor('defence',[-1.35,1.84],[0,1.46],[2.28,.98],{},0),
    ball:[[-2,-6,-4,.22],[-1.08,-.67,-1.64,.16],[-.81,.04,-1.23,.34],[0,-2.16,-1.56,.14,1.62],[1.4,3.92,.12,1.87]],
    goalkeeper:actor('keeper',[1.48,-.81],[-.65,-2.02],[-1.2,-2.11],
      { part:'hand', target:[.11,-1.31,.43], at:-.81, drop:.46, lean:.21, hold:1.35, freeArm:'balance' },153),
    support:[actor('defence',[-2,5],[.35,3.97],[1.3,2.1])],
  }),
  'delaney-toe-2024': line({
    moment:'Loose ball', cue:'Compare the leading boots at the last Danish touch before the attempted shot. The ball then falls to the eventual scorer.',
    goal:[6.1,1.2], reverse:true,
    runner:actor('attack',[-2,-.62],[-.07,0],[.87,-.2],
      { via:[[1.2,.56,.21]], part:'boot', target:[.36,.13,.08], plant:[-.5,-.16,.08], drop:.05 },71),
    marker:actor('defence',[-1.35,2.63],[0,2.09],[-.17,1.86],
      { part:'boot', target:[.18,2.12,.08], plant:[-.32,1.98,.12] },-148),
    ball:[[-2,-7,7,2.73,.82],[0,-1.84,2.27,.41],[1.4,.99,.42,.13]],
    support:[actor('attack',[-3,3],[-1.18,1.48],[.68,.8],{ part:'boot', at:1.4, target:[.91,.54,.11] },-40)],
  }),
  'arnautovic-header-2021': line({
    moment:'Header across', cue:'Follow the cross from the right to the first header. Compare the far-post runner’s knee with the line before he rises to head at goal.',
    goal:[4.59,-2.42], detail:['Along line',0,37,6.9,[.33,-1.38,.94]],
    runner:actor('attack',[-4,1.2],[.06,0],[2.31,.28],
      { part:'head', at:1.4, target:[2.36,.21,1.91], lift:.23, turn:-72 },-14),
    marker:actor('defence',[-1.35,-3.52],[0,-2.79],[1.61,-1.87],{ part:'boot', target:[.27,-2.91,.09] },0),
    ball:[[-2,-9,12,3,2.12],[0,-1.15,-7.9,2.16,1.1],[1.4,2.22,.04,2]],
    support:[
      actor('defence',[-3.3,-6.2],[-.91,-7.4],[.27,-6.6],{ lift:.21 },135),
      actor('defence',[-3.24,3.9],[-1.67,2.62],[.3,1.42],{},5),
    ],
  }),
};
