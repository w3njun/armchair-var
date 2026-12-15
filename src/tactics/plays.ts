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
    kind:'interference', moment:'Converging runs', goal:[16,2], focus:[0,0,.33],
    cue:'Track the runner alongside the ball and the second attacker coming through. Check whether the first runner affects the defender’s ability to challenge, even without a touch.',
    shots:[['Through ball',-18,21,29],['View across play',-16,16,6.55,[-.42,.16,.89]],['Overhead',0,88,21]],
    ball:[[-2,-13,2,.12,.22],[0,0,0,.11],[.57,3.4,-.12,.11,.41],[1.4,17,4,.54]],
    actors:[
      actor('attack',[-10,-.61],[-.14,-.39],[4.1,-1.03]),
      actor('attack',[-14,5],[-1.14,.88],[8.7,-1.03],{ part:'boot', at:.57, target:[3.38,-.1,.12] }),
      actor('defence',[-13,-2],[-2.48,-1.14],[5.24,-1]),
      actor('defence',[-14,7],[-3.32,4.69],[3,2.84]), keeper([16,2]),
      actor('attack',[-13.53,2.1],[-10,2.45],[-8,.93],{ part:'boot', target:[-13,2,.12], at:-2 }),
    ],
  },
  'benzema-loose-ball-2022': {
    kind:'interference', moment:'Last deflection', goal:[7.7,2.8], focus:[0,0,.22],
    cue:'Separate the attacking touch from the defender’s leg and the ball returning to the striker. The direction of a ricochet alone cannot establish deliberate play.',
    shots:[['Scramble',-25,28,16],['Legs',27,10,4.5],['Reverse',214,24,9]],
    ball:[[-2,2.8,3.7,.19],[-.78,-1.42,-.66,.12],[-.24,-.44,-.49,.11],[0,0,0,.22],[1.21,3.4,3.6,.11],[1.4,5,3,.15]],
    actors:[
      actor('defence',[1.4,3],[.38,.12],[-.67,-.62],{ part:'boot',target:[.03,.04,.18],drop:.49,fall:true }),
      actor('attack',[-5,-2],[-.14,-.69],[1.13,-.27],{ part:'boot',target:[-.44,-.46,.13],at:-.24,fall:true }),
      actor('keeper',[4,2.6],[.63,-1.18],[.42,.56],{ drop:.61,hold:.74 },147),
      actor('defence',[.48,5],[5,2],[5.7,2.58],{},176),
      actor('attack',[2.6,3.7],[3.42,4.12],[3.6,3.4],{ turn:80,at:1.16 },-138),
    ],
  },
  'dumfries-sightline-2024': {
    kind:'interference', moment:'Shot', goal:[1.67,1.2], focus:[0,0,.92],
    cue:'At the shot, compare the keeper’s route to the ball with the nearby attacker’s position. The view from behind goal illustrates space, not the keeper’s actual vision.',
    shots:[['Shot lane',-26,24,28,[-5,1,.81]],['Behind goal',-90,11,8,[0,0,.8]],['Overhead',0,87,12]],
    ball:[[-2,-3,2.2,.18,.51],[0,-14,1,.14],[1.29,2.1,-1.33,.33,.18]],
    actors:[
      actor('attack',[-1.7,-1.9],[0,-.16],[.27,-.6],{},171),
      actor('keeper',[-.4,2],[.18,.65],[.19,.28],{ drop:.24,hold:.62 },183),
      actor('attack',[-16,1],[-14.48,1],[-12.51,.81],{ part:'boot',target:[-14,1,.14] }),
      actor('defence',[-6,-3],[-4,-1.63],[-2,-.63]),actor('defence',[-8,4],[-6,2],[-4,1.8]),
    ],
  },
  'alvarez-slip-2025': {
    kind:'restart', moment:'Plant foot', goal:[11,0], focus:[0,0,.12],
    cue:'Step through the plant and the strike. This illustrates the reported two-touch interpretation, not measured separation. Apply the shootout rule used on the night.',
    shots:[['Run-up',-26,21,22,[3,0,.68]],['Plant foot',145,14,3.45,[0,0,.58]],['Overhead',0,88,4.6]],
    ball:[[-2,0,0,.11],[0,0,0,.11],[.08,.05,-.08,.11],[1.04,11.6,-2.13,1.64,.3]],
    actors:[
      actor('attack',[-6,-1],[-.33,.01],[.57,.92],{ part:'boot', target:[-.04,-.11,.11], plant:[-.03,.12,.08], at:.08, drop:.33, turn:31, fall:true }),
      actor('keeper',[10.94,0],[10.9,.04],[10.63,2],{ lean:.49, drop:.67,at:.87 },91),
    ],
  },
  'mazraoui-flag-2024': {
    kind:'restart', moment:'Whistle', goal:[10,2], focus:[.16,.12,1.81],
    cue:'Watch when the flag and whistle interrupt the aerial contest. The later finish happens after the stop. This cannot tell us how the defence would have reacted without it.',
    shots:[['Delivery',-17,22,26,[-2,0,1]],['Aerial duel',156,14,6.5],['Back line',0,34,15]],
    signal:[0,'Whistle · play stopped'],
    ball:[[-2,-15,-5,2.3,3.7],[.08,.14,.16,1.88,.52],[.91,1.1,3.2,.13],[1.4,10.74,3.7,.98]],
    actors:[
      actor('attack',[-6,-.3],[-.02,.01],[.9,.52],{ lift:.27 }),
      actor('defence',[-3,1.2],[.14,.59],[.29,.71],{ lift:.28 },169),
      actor('attack',[-6,5],[-1.43,3.62],[1.92,3.23],{ part:'boot',at:.91,target:[1.1,3.2,.14] }),
      actor('defence',[-1.4,6],[-.3,5.1],[-.21,5.14],{},180),keeper([10,2]),
    ],
  },

  'doku-high-boot-2024': contact('penalty', 'Raised boot',
    'Step back from the chest to the dropping ball. Compare the order of touches, then replay at normal speed for the challenge itself.',
    1.35,[10,-4], [[-2,-3,-4,2,1.6],[-.12,.28,-.05,1.42],[0,.38,-.15,1.67],[1.4,-5,-2,.12,.79]], [
      actor('defence', [4,1],[.94,.07],[.68,1.1],{ part:'boot', approach:[-.12,.35,-.03,1.29], lean:-.23, freeArm:'balance' },184),
      actor('attack', [-4,-1],[-.21,-.04],[-.8,-.46],{ part:'chest', target:[-.16,0,1.35], fall:'back', freeArm:'brace' }), keeper([10,-4]),
    ], -18, undefined, ['Boot & chest', 215, 12, 3.22, [.35,0,1.07]]),
  'romero-corner-2022': contact('card', 'Off-ball pull',
    'Watch the marking pair away from the delivery. Follow the hand to the back of the head, then check when the hair is pulled relative to the fall. The next corner is a separate play.',
    1.62,[4.9,-2], [[-2,4.4,31.2,.21,4.3],[0,1,3,3.2],[1.4,-2,-7,1.21]], [
      actor('attack', [-2,2],[-.52,-.18],[-.48,-.89],{ part:'hand', hold:.13 },-8),
      actor('defence', [-1,1],[.18,.02],[-.28,-.33],{ pulledBy:0, fall:'back', hold:.13 },7), keeper([4.9,-2]),
    ], -15, undefined, ['Off-ball pull', 200, 6, 2.42, [-.18,0,1.43]]),
  'araujo-barcola-2024': contact('card', 'Breakaway',
    'Start wide for cover, distance and direction towards goal. Then use the reverse to check the challenge near the edge of the area.',
    1.42,[17,7], [[-2,-9,-2,.11],[-.7,-1.64,-.13,.11],[0,1.12,.49,.13],[1.4,8,2,.11]], [
      actor('attack', [-10,-2],[.14,-.08],[2,.39],{ fall:true }),
      actor('defence', [-7,1],[-.41,.41],[2.43,1.1],{ part:'hand', lean:.13 }),
      actor('defence', [-4,12],[1.67,9.4],[5.9,6.3]), keeper([17,7],-1),
    ], 145, undefined, ['Challenge', -17, 4, 4.25, [.27,.17,1.05]]),
  'de-jong-boot-2010': contact('card', 'Chest height',
    'Follow the high ball and the raised sole. Check the height of the leading foot, then play at speed to assess the challenge.',
    1.42,[35,2], [[-2,-5,-6,2.7,1.7],[0,-.96,.21,2.08],[1.4,3,6,.12]], [
      actor('defence', [5,-.6],[.89,.12],[-.37,.37],{ part:'boot', lean:-.38, lift:.17 }),
      actor('attack', [-5,1],[-.15,-.03],[-.87,-.11],{ part:'chest', fall:true }),
    ], 155, undefined, ['High boot', 4, 4, 2.9, [.25,.05,1.44]]),
  'campbell-header-2004': contact('foul', 'Rebound',
    'Follow the rebound to the second header. Switch to the reverse to inspect the other attacker’s position relative to the goalkeeper’s route.',
    1.71,[1.56,.81], [[-2,-5,-2,2.18,1.26],[-1,1.52,.82,2.36,.66],[0,-.93,.86,2.06],[.85,2.12,.11,1.12]], [
      actor('attack', [-3,-1],[-.23,-.06],[.36,.12],{ part:'elbow', lift:.19 }),
      actor('keeper', [1.34,.55],[.25,.14],[.34,.55],{ part:'hand', lift:.26 },171),
      actor('attack', [-4,2],[-1.02,.91],[-.19,.81],{ lift:.39 }),
      actor('defence', [-1,-3],[.49,-1.2],[.81,-.47]),
    ], 223, undefined, ['Behind goal', -69, 6, 4.45, [-.21,.45,1.45]]),
  'gyokeres-arm-2026': contact('handball', 'Header & arm',
    'Both forearms lift across the chest. Step back from the header and check the gap at each elbow. The accounts differ on which arm the ball hits; this is one possible pose.',
    1.69, [5.6, -1], [[-2,4.8,-33.8,.34,4.8],[-.21,-1.42,-.58,2.07],[0,0,0,1.69],[.65,-1,2,.12],[1.4,-2,4,.45]], [
      actor('defence', [-1.2,1.1], [.45,.13], [.96,.64], {
        lift:.25, turn:24, hold:.12, arms:{
          right:[[.165,.4,-.105],[.305,.066,.03]],
          left:[[.11,.325,-.145],[.207,.056,-.044]],
        },
      }, 177),
      actor('attack', [-4,-2], [-1.18,-.48], [-.34,-.28], { part:'head', at:-.21, target:[-1.51,-.58,2.04], lift:.4 }),
      actor('defence', [-4,-3], [-1.8,-1.2], [-1,-.5]), keeper([5.6,-1]),
    ], 69, undefined, ['Arm close-up', 150, 5, 2.86, [-.29,-.11,1.59]]),
  'kimpembe-turn-2019': contact('handball', 'Turning block',
    'Watch the jump from behind the defender and then in reverse. Compare the arm position on take-off with its position during the turn.',
    1.38, [14,-3], [[-2,-10,-1,.14],[-.84,-8,-.8,.12,.11],[0,0,0,1.38],[1.35,8,8,1.3,1.6]], [
      actor('defence', [2,-1],[.06,-.34],[-1.18,-.84],{ part:'elbow', target:[-.03,-.13,1.45], lift:.22, turn:151, freeArm:'guard' },174),
      actor('attack', [-10.5,-1],[-6.8,-.61],[-4,-.2],{ part:'boot', at:-.84, target:[-8,-.8,.12] }),
    ], 155, undefined, ['Turning block', -16, 6, 3.55, [.41,-.21,1.23]]),
  'willock-byline-2023': crossing('Rescue',
    'Follow the wayward shot towards the corner flag, then check the whole ball from along the line and above it. The exact gap is unknown. The later cross, contact and offside are separate questions.',
    31.65, [[-2,-10.4,41,.14,1.68],[-.53,-1.9,7.4,.11,.31],[0,.114,0,.25],[.44,-.8,-.85,.11,.12],[1.4,-2.05,.71,.13]], [
      actor('attack',[-8,4.1],[-.63,-.24],[-1.7,.34],{ part:'boot', target:[.12,-.1,.22], lean:.25, turn:72 },-20),
      actor('defence',[-6,10],[-3.75,5.2],[-2.83,2.92]),
      actor('attack',[-10.66,41.41],[-7.4,37.9],[-6.8,36.6],{ part:'boot', target:[-10.4,41,.14], at:-2 },-74),
      actor('keeper',[-1.4,33.45],[-1.05,30.35],[-1.38,29.92],{ turn:55 },192),
    ], true),
  'mitoma-byline-2022': crossing('Cutback',
    'Switch from the side to directly overhead. Check the outer edge of the ball relative to the whole painted line as the sliding boot hooks it back.',
    5.6, [[-2,-4,12,.2,.72],[-.67,-.84,3.7,.12,.19],[0,.12,0,.15],[.92,-1.6,5.77,.68,.39],[1.4,.4,5.41,.48]], [
      actor('attack',[-8,-1.3],[-.76,-.14],[.74,-.53],{ part:'boot', target:[.19,-.08,.12], drop:.57, lean:-.33, fall:true }),
      actor('attack',[-5,6.6],[-2.81,6.32],[-1.07,5.43]),
      actor('keeper',[-.61,7],[-1,5.9],[-1.3,4],{ drop:.32, at:.92 },180),
    ], true),
};

export function reconstruct(scene: Scene, formation: Shape, kits: Kits): Reconstruction {
  const support = supportingPlay(formation, scene);
  const shots: Scene['shots'] = [framePlay(scene, support, 0), scene.shots[1], framePlay(scene, support, 2)];
  return { ...scene, support, kits, shots };
}

export function gameScene(id: string) {
  return reconstruct(plays[id], gameShapes[id], gameKits[id]);
}
