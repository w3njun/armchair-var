import { challenges } from './challenges.ts';
import { handballs } from './handballs.ts';
import { lines } from './lines.ts';
import { positions } from './positions.ts';
import { actor, keeper, type Reconstruction, type Scene } from './scene.ts';
import { contact } from './contact.ts';
import { crossing } from './crossing.ts';
import { gameKits, type Kits } from './kits.ts';
import { gameShapes, supportingPlay, framePlay, type Shape } from './shape.ts';

export const plays: Record<string, Scene> = {
  ...challenges, ...handballs, ...lines, ...positions,
  'rashford-run-2023': {
    kind:'interference', moment:'Converging runs', goal:[19.1,2], focus:[0,0,.33],
    cue:'Track the runner alongside the ball and the second attacker coming through. Check whether the first runner affects the defender’s ability to challenge, even without a touch.',
    shots:[['Through ball',-18,21,29],['View across play',-27,17,6.65,[-.1,-.16,.89]],['Overhead',0,88,21]],
    ball:[[-2,-13,2,.12,.12],[0,0,0,.11],[.56,3.4,-.12,.11,.34],[1.4,19.6,4,.54]],
    actors:[
      actor('attack',[-8.4,2.13],[-.53,.52],[4.45,1.25]),
      actor('attack',[-14,-4],[-.58,-1.19],[8.32,1.3],{ part:'boot', at:.56, target:[3.25,-.15,.12], freeArm:'balance' }),
      actor('defence',[-11,3],[-1.74,1.02],[5.24,1.88]),
      actor('defence',[-10.6,-5],[.92,-1.79],[6.67,-.75]), keeper([19.1,2]),
      actor('attack',[-13.53,2.1],[-10,2.45],[-8,.93],{ part:'boot', target:[-13,2,.12], at:-2 }),
    ],
  },
  'benzema-loose-ball-2022': {
    kind:'interference', moment:'Last deflection', goal:[7.7,2.8], focus:[0,0,.33],
    cue:'Separate the attacking touch from the defender’s leg and the ball returning to the striker. The direction of a ricochet alone cannot establish deliberate play.',
    shots:[['Scramble',-25,28,16],['Legs',30,21,4.1,[0,0,.72]],['Reverse',202,37,11,[1.73,1.56,.65]]],
    ball:[[-2,2.8,3.7,.14],[-.24,-.44,-.49,.11],[0,0,0,.33,.24],[.92,3.68,3.63,.11,.12],[1.32,8.14,1.49,.36]],
    actors:[
      actor('defence',[1.4,3],[.46,.04],[-.67,-.62],{ part:'knee',target:[.12,-.06,.24],drop:.49,fall:true },173),
      actor('attack',[-5,-2],[-.39,-.69],[1.13,-.27],{ part:'boot',target:[-.57,-.54,.13],at:-.24,fall:true }),
      actor('keeper',[4,2.6],[1.96,1.16],[1.39,1.7],{ drop:.54,hold:.74 },192),
      actor('defence',[.48,5],[5,2],[5.7,2.58],{},176),
      actor('attack',[2.6,3.7],[3.42,4.12],[3.6,3.4],{ part:'boot',target:[3.54,3.7,.12], turn:94,at:.92 },-121),
    ],
  },
  'dumfries-sightline-2024': {
    kind:'interference', moment:'Shot', goal:[1.67,-.48], focus:[0,0,.92],
    cue:'At the shot, compare the keeper’s route to the ball with the nearby attacker’s position. The view from behind goal shows the space to the keeper’s left.',
    shots:[['Shot lane',-26,24,28,[-5,1,.81]],['Behind goal',-90,9,8,[-2,0,.89]],['Overhead',0,87,12]],
    ball:[[-2,-.68,-1.21,.36,.59],[0,-11.13,-.7,.14,.15],[.72,2.1,2.44,.29]],
    actors:[
      actor('attack',[-1.7,1.9],[.2,.86],[.27,1.06],{},185),
      actor('keeper',[-.4,-1.2],[-.11,-.5],[-.15,.16],{ drop:.22,hold:.45 },174),
      actor('attack',[-14,-.3],[-11.61,-.57],[-10.2,-1],{ part:'boot',target:[-11.27,-.75,.14], freeArm:'balance' }),
      actor('defence',[-6,-3],[-4,-1.63],[-2,-.63]),actor('defence',[-8,4],[-6,2],[-4,1.8]),
    ],
  },
  'alvarez-slip-2025': {
    kind:'restart', moment:'Plant foot', goal:[11,0], focus:[0,0,.12],
    cue:'Step through the plant and the strike. This illustrates the reported two touches. The interval is approximate. Apply the shootout rule used on the night.',
    shots:[['Run-up',-26,21,22,[3,0,.68]],['Plant foot',-77,14,2.55,[0,0,.52]],['Overhead',0,90,3.24]],
    ball:[[-2,0,0,.11],[0,0,0,.11],[.08,.04,.045,.11,.24],[.7,11.6,-2.13,1.64]],
    actors:[
      actor('attack',[-6,-1],[-.33,-.03],[.57,.92],{
        part:'boot', approach:[0,-.31,.26,.14], target:[-.09,.13,.11], plant:[-.03,-.15,.08], at:.08, drop:.25, turn:14, fall:true,
        arms:{ left:[[0,.48,.02],[.11,.73,.19]], right:[[-.02,.43,-.16],[-.1,.6,-.39]] },
      },-8),
      actor('keeper',[10.94,0],[10.9,.04],[10.63,2],{ lean:.49, drop:.67,at:.68 },91),
    ],
  },
  'mazraoui-flag-2024': {
    kind:'restart', moment:'Whistle', goal:[10,2], focus:[.16,.12,1.81],
    cue:'Watch when the flag and whistle interrupt the aerial contest. The later finish happens after the stop. This cannot tell us how the defence would have reacted without it.',
    shots:[['Delivery',-17,22,26,[-2,0,1]],['Aerial duel',115,13,5.8,[0,.3,1.42]],['Back line',0,34,15]],
    signal:[0,'Flag and whistle · play stopped'],
    ball:[[-2,-15,-5,2.3,3.7],[.04,.11,.23,2.02,.52],[.88,1.1,3.2,.13,.22],[1.4,10.74,3.7,.98]],
    actors:[
      actor('attack',[-6,-.3],[-.02,.01],[.9,.52],{ lift:.27 }),
      actor('defence',[-3,1.2],[.14,.59],[.29,.71],{ lift:.28 },169),
      actor('attack',[-6,5],[-1.43,3.62],[1.92,3.23],{ part:'boot',at:.88,target:[.95,3.23,.14] }),
      actor('defence',[-1.4,6],[-.3,5.1],[-.21,5.14],{},180),
      actor('keeper',[9.5,2],[9.1,2],[9.1,2],{},180),
    ],
  },

  'doku-high-boot-2024': contact('penalty', 'Raised boot',
    'Step back from the boot against the chest to the dropping ball. Accounts differ on the first touch. Watch the height and follow-through at normal speed.',
    1.17,[15.6,-4], [[-2,-3,-4,2,2.1],[-.08,.16,-.12,1.39],[0,.38,-.18,1.63,.6],[.94,2.94,-3.3,.11,.24],[1.4,4,-4.5,.32]], [
      actor('defence', [4,1],[.76,.12],[.55,1.1],{
        part:'boot', approach:[-.08,.22,-.07,1.24], lean:-.07,
        arms:{ right:[[.16,.32,-.19],[.2,.36,.12]], left:[[-.13,.44,-.08],[-.28,.69,-.18]] },
      },179),
      actor('attack', [-4,-1],[-.11,-.02],[-.8,-.46],{ part:'chest', target:[-.19,-.04,1.39], turn:-96, fall:'back', freeArm:'low' },16), keeper([15.6,-4]),
    ], 14, undefined, ['Boot & chest', 199, 7, 3.34, [.28,0,1.04]]),
  'romero-corner-2022': contact('card', 'Off-ball pull',
    'Watch the marking pair away from the delivery. Follow the hand to the back of the head, then check when the hair is pulled relative to the fall. The next corner is a separate play.',
    1.32,[4.9,-2], [[-2,4.4,31.2,.21,4.3],[0,1,3,3.2],[1.4,-2,-7,1.21]], [
      actor('attack', [-2,2],[-.56,.19],[-.83,-.64],{ part:'hand', approach:[-.16,.12,.02,1.59], hold:.08, freeArm:'balance' },5),
      actor('defence', [-1,1],[.39,.02],[-.04,-.2],{ pulledBy:0, lean:-.18, drop:.16, fall:'back', hold:.08, freeArm:'brace' },7), keeper([4.9,-2]),
    ], 12, undefined, ['Off-ball pull', 209, 14, 2.58, [-.1,0,1.29]]),
  'araujo-barcola-2024': contact('card', 'Breakaway',
    'Start wide for cover, distance and direction towards goal. Then use the reverse to check the challenge near the edge of the area.',
    1.42,[17,7], [[-2,-9,-2,.11],[-.4,-1.17,-.3,.11],[0,1.12,.49,.13],[1.4,8,2.88,.11]], [
      actor('attack', [-10,-2],[.04,-.13],[2,.39],{ part:'boot', approach:[-.4,-1.32,-.35,.11], target:[.38,-.04,.16], fall:true }),
      actor('defence', [-7,1],[-.41,.41],[2.43,1.1],{ part:'hand', target:[.08,.04,1.42], lean:.13 }),
      actor('defence', [-4,12],[1.67,9.4],[5.9,6.3]), keeper([17,7],-1),
    ], 145, undefined, ['Challenge', -33, 11, 4.7, [.27,.17,.94]]),
  'de-jong-boot-2010': contact('card', 'Chest height',
    'Follow the high ball and the raised sole. Check the height of the leading foot, then play at speed to assess the challenge.',
    1.28,[35,2], [[-2,-5,-6,2.7,1.7],[0,-.78,.21,2.04],[1.4,2.17,4.56,.12]], [
      actor('defence', [5,-.6],[.99,.12],[-.37,.37],{
        part:'boot', lean:.08, lift:.21, arms:{
          left:[[.22,.37,-.15],[.44,.31,.08]], right:[[.23,.36,-.07],[.49,.21,.02]],
        },
      }),
      actor('attack', [-5,1],[-.21,-.03],[-.87,-.11],{
        part:'chest', target:[-.14,0,1.44], fall:'back',
        arms:{ left:[[.08,.31,-.22],[.23,.21,.05]], right:[[.04,.36,-.2],[.21,.29,.06]] },
      }),
    ], 155, undefined, ['High boot', 4, 4, 3.32, [.15,.05,1.34]]),
  'campbell-header-2004': contact('foul', 'Rebound',
    'Follow the rebound to the second header. Switch to the reverse to inspect the other attacker’s position relative to the goalkeeper’s route.',
    1.56,[1.56,-2], [[-2,-8,-6,3.2,.43],[-1.4,-2.81,1,1.89,.53],[-.87,1.37,1.13,2.38,.79],[0,-.67,.83,2.12,.14],[.45,2.12,-.47,1.12]], [
      actor('attack', [-3,-1],[-.23,-.06],[.36,.12],{ part:'elbow', target:[.05,.13,1.58], lift:.08 },-8),
      actor('keeper', [1.34,.55],[.19,.28],[.34,.55],{ part:'hand', target:[-.17,.45,1.83], lift:.12 },171),
      actor('attack', [-4,1.1],[-1.02,.91],[-.19,.81],{ part:'head', target:[-.9,.9,2.08], lift:.39 }),
      actor('defence', [-1,-3],[.49,-1.2],[.81,-.47]),
    ], 185, undefined, ['Behind goal', -100, 13, 3.98, [-.23,.44,1.46]]),
  'gyokeres-arm-2026': contact('handball', 'Header & arm',
    'Both forearms lift across the chest. Step back to the header and compare each elbow with the torso. Accounts differ on which arm the ball hits. This shows one possible pose.',
    1.69, [5.6, -1], [[-2,4.8,-33.8,.12,4.8],[-.2,-1.34,.64,2.1],[0,0,0,1.69,.15],[.65,-1,-2,.12,.55],[1.4,-2,-4,.45]], [
      actor('defence', [-1.2,-1.1], [.31,-.43], [.96,.12], {
        lift:.25, turn:24, hold:.08, arms:{
          right:[[.155,.365,-.145],[.36,.16,.058]],
          left:[[.15,.4,-.075],[.22,.055,-.04]],
        },
      }, 158),
      actor('attack', [-4,1.5], [-1.4,.68], [-.34,.35], { part:'head', at:-.2, target:[-1.54,.74,2.04], lift:.4, freeArm:'balance' }),
      actor('defence', [-4,2.4], [-1.85,1.31], [-1,.92], { lift:.22, freeArm:'balance' }), keeper([5.6,-1]),
    ], 179, undefined, ['Arm close-up', 97, 7, 3.28, [-.16,.06,1.57]]),
  'kimpembe-turn-2019': contact('handball', 'Turning block',
    'Watch the jump from behind the defender and then in reverse. Compare the arm position on take-off with its position during the turn.',
    1.43, [14,-3], [[-2,-10,-1,.14],[-.44,-8,-.8,.12,.14],[0,0,0,1.43,1.6],[1.4,14.5,7.8,1.3]], [
      actor('defence', [2,-1],[.27,-.41],[-1.18,-.84],{
        lift:.23, turn:158, arms:{ left:[[-.27,.37,-.2],[-.06,.48,.06]], right:[[.14,.32,-.25],[.36,.22,-.43]] },
      },180),
      actor('attack', [-10.5,-1],[-7.62,-.61],[-4,-.2],{ part:'boot', at:-.44, target:[-8.15,-.82,.12], freeArm:'balance' }),
    ], 155, undefined, ['Turning block', -54, 6, 3.68, [.25,-.19,1.17]]),
  'willock-byline-2023': crossing('Rescue',
    'Follow the shot towards the corner flag. The overhead view illustrates the limit where the ball just touches the line. The match footage could not establish the gap. The cross and finish came later.',
    32.35, [[-2,-10.4,41,.14,1.68],[-.53,-1.9,7.4,.11,.31],[0,.11,0,.15],[.44,-.8,-.85,.11,.12],[1.4,-2.05,.71,.13]], [
      actor('attack',[-5.1,7.4],[-.03,.56],[-1.7,.34],{ part:'boot', target:[.27,-.07,.12], lean:.12, turn:-76, freeArm:'balance' },-43),
      actor('defence',[-6,10],[-3.75,5.2],[-2.83,2.92]),
      actor('attack',[-10.66,41.41],[-7.4,37.9],[-6.8,36.6],{ part:'boot', target:[-10.44,41.15,.14], at:-2 },-74),
      actor('keeper',[-1.4,33.45],[-1.05,30.35],[-1.38,29.92],{ turn:55 },192),
    ], true),
  'mitoma-byline-2022': crossing('Cutback',
    'Switch from the side to directly overhead. Check whether any part of the ball still overhangs the paint as the sliding boot hooks it back. The margin is illustrative.',
    5.6, [[-2,-4,12,.2,.72],[-.67,-.84,3.7,.12,.19],[0,.096,0,.12,.72],[.92,-1.6,5.77,.68,.19],[1.4,.4,5.41,.48]], [
      actor('attack',[-8,-1.3],[-.75,-.31],[.6,-.23],{
        part:'boot', target:[.22,-.11,.12], plant:[-1.17,-.29,.08], drop:.57, lean:-.25, fall:'back',
        arms:{ left:[[-.2,.37,-.06],[-.45,.52,.06]], right:[[.15,.39,-.12],[.42,.38,.04]] },
      },23),
      actor('attack',[-5,6.6],[-2.81,6.32],[-1.07,5.43],{ part:'knee', at:.92, target:[-1.73,5.85,.59], lift:.12 }),
      actor('keeper',[-.61,7],[-1,5.9],[-1.3,4],{ drop:.32, at:.92 },180),
    ], true, -22),
};

export function reconstruct(scene: Scene, formation: Shape, kits: Kits): Reconstruction {
  const support = supportingPlay(formation, scene);
  const shots: Scene['shots'] = [framePlay(scene, support, 0), scene.shots[1], framePlay(scene, support, 2)];
  return { ...scene, support, kits, shots };
}

export function gameScene(id: string) {
  return reconstruct(plays[id], gameShapes[id], gameKits[id]);
}
