import { contact } from './contact.ts';
import { actor, keeper, type Scene } from './scene.ts';

export const handballs: Record<string, Scene> = {
  'rodri-arm-2022': contact('handball', 'Bounce',
    'Track the bounce up beside the body. Check the height of the sleeve and whether the arm moves towards the dropping ball.',
    1.22, [12,4], [[-2,-7,-2,1.6,.6],[-.66,-1.76,-.4,.11,.47],[0,0,0,1.22],[.73,-.25,1.2,.11],[1.4,1,1.6,.11]], [
      actor('defence', [2,-2], [.17,-.36], [.42,1], { part:'elbow', turn:54, hold:.11, freeArm:'low' }, 155),
      actor('attack', [-7,3], [-2,1.5], [-.75,.8]), keeper([12,4]),
    ], 156),
  'maupay-whistle-2020': contact('handball', 'Header',
    'Separate two questions: where the header meets the raised hand and whether the whistle comes before or after that moment.',
    2.01, [4.3,.4], [[-2,4,15,3,1.9],[-.23,-1,.41,2.12],[0,0,0,2.01],[1.4,3,-5,.33,1.25]], [
      actor('defence', [-1,-2], [.35,-.32], [1.3,-.56], { part:'hand', lift:.14, hold:.15, freeArm:'balance' }, 148),
      actor('attack', [-3,2], [-.92,.38], [-.52,.28], { lift:.43, at:-.23 }), keeper([4.3,.4]),
    ], 203, [.8,'Final whistle'], ['Header & hand', -13, 8, 4.35, [-.36,.11,1.63]]),
  'tchouameni-arm-2025': contact('handball', 'Block',
    'Use the reverse view to compare the silhouette before the shot with the position at the block. Check the distance to the shooter.',
    1.05, [9,-3], [[-2,-7.5,2,.12],[-.53,-4,1,.11,.14],[0,0,0,1.05],[1.4,-3,-3,.11,.6]], [
      actor('defence', [2,2],[.12,.36],[-.7,-.18],{ part:'hand', turn:-40, freeArm:'low' },180),
      actor('attack', [-8,2],[-3.5,.94],[-2,.2],{ part:'boot', at:-.53, target:[-4.1,1,.12] }), keeper([9,-3]),
    ], 223, undefined, ['Arm & ball', 19, 9, 3.15, [.12,.07,1.03]]),
  'vinicius-shoulder-2024': contact('handball', 'Upper arm',
    'Track the incoming delivery across the front of the body. Compare the top of the arm with the shoulder as the attacker turns.',
    1.53, [4.8,.2], [[-2,1,-16,1.8,1.2],[0,0,0,1.53],[.91,5.5,.9,.51,.25]], [
      actor('attack', [-4,2],[-.22,.23],[.94,-.25],{ part:'chest', target:[-.04,.18,1.52], turn:76, lift:.09, freeArm:'trailing' },-72),
      actor('defence', [-1,4],[.45,.91],[2,.47],{},-97), keeper([4.8,.2]),
    ], 132, undefined, ['Shoulder', 10, 11, 3.05, [0,0,1.42]]),
  'militao-two-boxes-2021': contact('handball', 'First box',
    'Review the corner and the turning defender first. The break and later penalty appeal at the other end are outside this excerpt.',
    1.84, [6.5,2], [[-2,5,-14,2,2.85],[-.32,-.37,-2.4,2.21],[0,0,0,1.84],[1.4,-5,3,.11,.82]], [
      actor('defence', [-1,2],[.52,.1],[1,-1],{ part:'hand', turn:128, lift:.31, freeArm:'raised' },-143),
      actor('attack', [-2,-3],[-.27,-.7],[1,.6],{ lift:.34 }), keeper([6.5,2]),
    ], 214),
  'felipe-derby-2021': contact('handball', 'Corner',
    'Watch the flight over the first runner. Does the defender move an arm away from the body, or bring it back in?',
    1.21, [7.3,-1.8], [[-2,5.8,16,2.7,1.7],[-.31,-.36,2.1,1.97],[0,0,0,1.21],[.83,1.9,-1,.11],[1.4,3,-2,.12,.38]], [
      actor('defence', [2,-1],[.17,-.45],[.4,.23],{ part:'hand', turn:-27, freeArm:'guard' },103),
      actor('attack', [-3,.84],[-.68,1.46],[.91,2],{ lift:.34, at:-.32 }), keeper([7.3,-1.8]),
    ], 143),
  'livramento-deflection-2023': contact('handball', 'Second touch',
    'Step back from zero to separate the chest deflection from the possible arm contact. Use normal speed for the reaction time.',
    1.03, [8,-6], [[-2,-8,-8,.14],[-.19,-.2,-.38,1.38],[0,0,0,1.03],[.74,-1,1.9,.11],[1.4,-2,2.5,.13,.32]], [
      actor('defence', [2,-3],[.12,-.4],[-.45,.57],{ part:'hand', turn:30, hold:.17, freeArm:'trailing' },198),
      actor('attack', [-8,-8],[-4,-5],[-2,-2]), keeper([8,-6]),
    ], 232, undefined, ['Chest & arm', 196, 9, 4.3, [-.18,-.25,1.02]]),
  'sissoko-cross-2019': contact('handball', 'Pointing arm',
    'Look at the arm before the cross is struck. The reverse view separates a possible first touch near the torso from contact further down the arm.',
    1.36, [12.2,8], [[-2,-5,-5,.11],[-.72,-3,-3,.14],[-.09,-.23,.31,1.52],[0,0,0,1.36],[1.4,-3,2,.12,.35]], [
      actor('defence', [-1,1.6],[.1,.7],[.7,.39],{ part:'hand', hold:.96, freeArm:'low' },192),
      actor('attack', [-5.2,-4.6],[-2.56,-2.6],[-1.8,-2.2],{ part:'boot', target:[-3,-3,.14],at:-.72 }),
    ], 154, undefined, ['Pointing arm', -77, 10, 3.25, [.04,.27,1.16]]),
  'llorente-corner-2019': contact('handball', 'Arm or hip',
    'Use the low close-up to separate the tucked arm and the hip. Compare the sequence with the rule in force that season.',
    .99, [2.9,1.9], [[-2,2,14,2.6,1.7],[0,0,0,.99],[.15,.15,-.22,.88],[.92,3.5,.7,.5,.21]], [
      actor('attack', [-2.2,-1],[-.04,-.29],[1,-.76],{ part:'hand', turn:82, freeArm:'low' },66),
      actor('defence', [-1,2.7],[.58,.88],[.9,-.44],{},100), keeper([2.9,1.9],.65),
    ], 236),
  'pique-anelka-2009': contact('handball', 'Flick',
    'Watch the short flick rather than the later appeal. Check whether the reaching arm changes the route around the defender.',
    1.16, [11,5.5], [[-2,-5.8,1,.11],[-.52,-1.6,.45,.11,.25],[0,0,0,1.16],[1.4,-1.9,-2,.11,.4]], [
      actor('defence', [1.3,-2],[.17,-.56],[-.41,.35],{ part:'hand', turn:-49, freeArm:'balance' },142),
      actor('attack', [-5.4,1],[-1.08,.3],[.2,1.3],{ part:'boot', at:-.52, target:[-1.6,.45,.11] }),
    ], 219, undefined, ['Hand & ball', 41, 10, 3.8, [-.43,-.18,1.05]]),
  'gimenez-fall-2022': contact('handball', 'Support hand',
    'Inspect the space between the trailing hand and the turf as the defender goes down. Compare its direction with the body’s fall.',
    .14, [13.3,-4], [[-2,-5,-2,.12],[-.29,-1,-.2,.12],[0,0,0,.14],[1.4,.9,2,.11,.2]], [
      actor('defence', [2,-2],[-.46,-.28],[-1.15,-.5],{ part:'hand', drop:.57, lean:-.39, hold:.2, fall:true, freeArm:'raised' },177),
      actor('attack', [-6,-2],[-.83,.27],[2,.77]),
    ], 206),
  'suarez-line-2010': contact('handball', 'Line block',
    'Check the header and the line defender’s hands. Review the sanction and restart under the match rules, not a hypothetical automatic goal.',
    1.94, [.34,-.57], [[-2,-1.2,-3,.31,1.7],[-.49,-2.8,-.45,1.94],[0,0,0,1.94],[1.4,-3.6,-1.7,.27,1.22]], [
      actor('defence', [-.2,.5],[.25,0],[.31,-.16],{ part:'hands', lift:.17, hold:.09 },180),
      actor('attack', [-5,-1],[-2.46,-.36],[-1.16,.12],{ lift:.23, at:-.49 }),
      actor('keeper', [-2,1.4],[-1.2,1.4],[-.53,1],{ drop:.59, hold:1 },181),
    ], 248),
  'maradona-opener-1986': contact('handball', 'Aerial duel',
    'Watch the looping ball descend between the raised hand and the challenging keeper. Freeze before the ball changes direction.',
    2.29, [5.7,.4], [[-2,-7,1.4,1.4,2.9],[0,0,0,2.29],[1.27,6.4,.9,.45,.48]], [
      actor('attack', [-7,.56],[-.19,.12],[3,.84],{ part:'hand', lift:.48, lean:.09, freeArm:'balance' }),
      actor('keeper', [4.8,-.49],[.72,-.23],[-.66,-1.5],{ part:'hand', target:[.26,-.11,2.24], lift:.37 }),
      actor('defence', [-6,-4],[-2.94,-2.3],[1,-1.94]),
    ], 153),
  'cucurella-musiala-2024': contact('handball', 'Shot block',
    'Follow the arm from the start of the shot, not just the still frame. Use the reverse view to judge the gap to the torso.',
    .97, [11,-2.4], [[-2,-9,4,.11],[-.83,-7,1,.11,.26],[0,0,0,.97],[1.4,3.6,-6,.12,.4]], [
      actor('defence', [.92,2],[.07,.58],[-.5,-.13],{ part:'hand', turn:39, freeArm:'trailing' },170),
      actor('attack', [-8.7,1.2],[-6.21,.86],[-4.1,1.2],{ part:'boot', at:-.83, target:[-7,1,.11] }), keeper([11,-2.4]),
    ], 214),
  'openda-control-2024': contact('handball', 'First control',
    'Watch the chase down the channel. Look for a change of flight at the attacker’s hand before the ball is brought down and played inside.',
    1.02, [22,20], [[-2,-11,4,1.8,2.2],[0,0,0,1.02],[.54,1.3,-.2,.11],[1.4,5,5,.3,.6]], [
      actor('attack', [-8,-1],[-.38,-.29],[3.6,-.18],{ part:'hand', turn:32, freeArm:'balance' }),
      actor('defence', [-7.5,2.6],[-.72,.62],[2.86,1.26]),
    ], 150, undefined, ['Arm close-up', -151, 18, 3.4]),
  'schweinsteiger-arm-2016': contact('handball', 'Raised hand',
    'Check the delivery and both leaps. Compare the height of the hand with the attacker’s head at the near-post challenge.',
    2.15, [4.1,2.1], [[-2,3,-16,2.5,2.9],[-.13,-.3,-.56,2.08],[0,0,0,2.15],[1.4,1.9,6,.48,1]], [
      actor('defence', [-2.4,2],[.29,.18],[.86,-.2],{ part:'hand', lift:.35, freeArm:'brace' },-112),
      actor('attack', [-4,-2],[-.33,-.51],[.59,-.12],{ lift:.39, at:-.13 }), keeper([4.1,2.1]),
    ], 230),
};
