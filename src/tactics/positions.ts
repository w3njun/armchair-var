import type { Point } from '../game/challenges.ts';
import { actor, keeper, type Actor, type Beat, type Scene } from './scene.ts';

interface Run {
  cue: string;
  moment: string;
  goal: Point;
  margin: number;
  separation: number;
  approach: Point;
  ball: Beat[];
  support?: Actor[];
  keeperOut?: Point;
}

function line({ cue, moment, goal, margin, separation, approach, ball, support = [], keeperOut }: Run): Scene {
  const [, pass, row, height] = ball.find(beat => beat[0] === 0)!;
  const [, receive, channel, high] = ball.find(beat => beat[0] > 0)!;
  const header = height > 1.55;
  const angle = row > 0 ? 13 : -13;
  const span = Math.max(17, Math.abs(pass)*1.55 + Math.abs(row)*.84 + 9);
  // Keep the level camera on the two leading players, with room for head and boots.
  const lineWidth = Math.max(5.4, 4.1 + Math.abs(separation) * .88, Math.abs(margin) * 3);
  const goalKeeper = keeperOut
    ? actor('keeper', [goal[0]-.51,goal[1]], keeperOut, [keeperOut[0]-.55,keeperOut[1]+.37], { lift:.16 },180)
    : keeper(goal);
  return {
    kind:'offside', cue, moment, goal, ball, focus:[margin,0,.91],
    shots:[
      ['Pass & line', angle, 23, span, [pass*.38,row*.36,.85]],
      ['Along line', 0, 21, lineWidth, [margin/2,separation/2,.93]],
      ['Overhead', 0, 87, Math.max(span,Math.abs(row)*2.6+7), [pass*.35,row*.4,.3]],
    ],
    actors:[
      actor('attack',approach,[margin,0],[receive-.19,channel],high > 1.71 ? { lift:high-1.68, at:1.3 } : {},0),
      actor('defence',[-1.35,separation*1.26],[0,separation],[Math.min(goal[0]-.32,receive-.62),separation*.67],{},0),
      actor('attack',[pass-2.16,row*1.27],[pass-(header?.08:.45),row+.12],[pass+.94,row*.79],
        { part:header ? 'head' : 'boot', lift:Math.max(0,height-1.71), target:[pass-.09,row,height] },Math.atan2(-row,-pass)*180/Math.PI),
      goalKeeper,
      actor('defence',[-3.24,-separation*1.4],[-1.67,-separation*.94],[.3,-separation*.51],{},5),
      ...support,
    ],
  };
}

export const positions: Record<string, Scene> = {
  'norgaard-assist-2023': line({
    moment:'Flick-on', cue:'Freeze the last attacking header before the ball is headed back across goal. Separate that runner from the eventual scorer.',
    goal:[3.8,-2.24], margin:.49, separation:-2.43, approach:[-3,1.4],
    ball:[[-2,-8,-7,3,1.6],[0,-2.7,-4.7,1.98,.83],[1.16,1.5,.1,1.92],[1.4,1.86,-1.34,1.8]],
    support:[actor('attack',[-4,-6],[-1.3,-3.6],[1.8,-2.5])],
  }),
  'estupinan-line-2023': line({
    moment:'Pass', cue:'Use the full width to identify the deepest defender before comparing the runner. Do not anchor the line to the nearer centre-back automatically.',
    goal:[14,5.2], margin:-.77, separation:4.15, approach:[-7.2,-1.7],
    ball:[[-2,-13,8,.11],[0,-8.7,6,.12,.19],[1.4,5.84,1.4,.12]],
    support:[actor('defence',[-3.5,.95],[-1.5,.9],[3,1.34])],
  }),
  'lundstram-toe-2019': line({
    moment:'Build-up pass', cue:'Check the wide runner’s leading boot before the cross. The original decision was extremely tight; the spacing here is illustrative.',
    goal:[18,-13], margin:.12, separation:-2.7, approach:[-6.7,2],
    ball:[[-2,-9,-12,.11],[0,-5,-9,.11,.23],[1.4,4.7,.1,.12]],
  }),
  'mendy-bale-2019': line({
    moment:'Release', cue:'Focus on the overlap on the left, not the player who finishes the eventual cross. Freeze before the wide runner takes possession.',
    goal:[20,15.2], margin:.41, separation:3.2, approach:[-10,-1.3],
    ball:[[-2,-12,12,.13],[0,-6,9,.12,.64],[1.4,7.6,1,.11]],
    support:[actor('attack',[-6,10],[-2.48,9],[4,8.2])],
  }),
  'messi-title-2014': line({
    moment:'Possible touch', cue:'A central delivery breaks through traffic. The source of the last touch matters as well as the receiver’s position; verify both before judging.',
    goal:[6.2,-.46], margin:.69, separation:-1.6, approach:[-1.6,1],
    ball:[[-2,-3,-9,1.78,.64],[0,-1.91,-2.24,.87],[1.4,1.36,.34,.22]],
    support:[actor('defence',[-3.7,-4],[-1.56,-2.74],[-.41,-.5],{},-145)],
  }),
  'aguero-sterling-2019': line({
    moment:'Glancing touch', cue:'Watch the attempted back pass and isolate the glancing touch by an attacker. The relevant runner is the one who later supplies the finish.',
    goal:[15,-7], margin:.66, separation:-3.1, approach:[-2.53,-1.1],
    ball:[[-2,-11,-6,.11],[0,-5.41,-2.82,.24,.19],[1.4,4.12,-.82,.11]],
    support:[actor('defence',[-11,-6],[-7.13,-4],[-4,-3]), actor('attack',[-6,-8],[-3.45,-8],[4.15,-6])],
  }),
  'ronaldo-extra-time-2017': line({
    moment:'Lofted pass', cue:'Freeze the chipped pass before the chest control in extra time. Compare the central striker with the retreating line.',
    goal:[9.7,-2.3], margin:1.35, separation:2.4, approach:[-1.92,.65],
    ball:[[-2,-19,1,.11],[0,-14.4,1.8,.14,2.17],[1.4,3.29,-.12,1.34]],
  }),
  'ramos-milan-2016': line({
    moment:'First header', cue:'The set piece has two stages. Compare the near-goal runner at the headed flick, not when the free kick is taken.',
    goal:[3.4,1], margin:.57, separation:1.57, approach:[-5.1,-2],
    ball:[[-2,-17,-10,3.33,1.45],[0,-4.49,-2.66,2.14,.33],[1.4,2.05,.35,.45]],
    support:[actor('defence',[-6,-1],[-4.2,-1.98],[-2.9,-1],{ lift:.33 })],
  }),
  'santana-winner-2013': line({
    moment:'Final touch', cue:'This isolates the final goalmouth touch. Count opponents between the runner and the line, including the displaced keeper. Check the earlier phase separately.',
    goal:[1.79,.23], margin:.63, separation:-1.4, approach:[-2,-.82], keeperOut:[-1.32,.87],
    ball:[[-2,-6,4,1.1,.69],[0,-.58,1.43,.49],[1.4,1.46,.23,.17]],
    support:[actor('defence',[.3,2],[1.42,1.14],[1.44,.61],{},180)],
  }),
  'lautaro-shoulder-2022': line({
    moment:'Through ball', cue:'Check the forward lean at the release against the high line. The limb positions are not semi-automated tracking measurements.',
    goal:[34,6.1], margin:.19, separation:2.95, approach:[-9,-1.9],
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
    moment:'Chip', cue:'The keeper has come out. Count opponents and compare the ball with the waiting attacker when the chip is played, not at the header.',
    goal:[5.45,.45], margin:2.33, separation:1.46, approach:[-1.4,-2], keeperOut:[-.65,-2.61],
    ball:[[-2,-6,-4,.22],[0,-2.16,-1.56,.14,1.62],[1.4,3.97,.12,1.87]],
    support:[actor('defence',[-2,5],[.35,3.97],[1.3,2.1])],
  }),
  'delaney-toe-2024': line({
    moment:'Loose ball', cue:'Pick out the first receiver in the scramble before the second player finishes. Compare boots at the last attacking touch.',
    goal:[6.1,1.2], margin:.12, separation:2.09, approach:[-2,-.62],
    ball:[[-2,-7,7,2.73,.82],[0,-1.84,2.27,.41],[1.07,1.01,.17,.21],[1.4,.03,1.78,.13]],
    support:[actor('attack',[-3,3],[-1.18,1.48],[-.42,1.92])],
  }),
  'arnautovic-header-2021': line({
    moment:'Header across', cue:'Follow the initial header towards the far post. Freeze that redirection and compare the far-side runner before the diving finish.',
    goal:[4.59,-2.42], margin:.43, separation:-2.79, approach:[-4,1.2],
    ball:[[-2,-9,8,3,2.12],[0,-1.15,-7.9,2.16,1.64],[1.4,2.23,.28,1.61]],
  }),
};
