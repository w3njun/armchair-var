import { contact } from './contact.ts';
import { actor, keeper, type Scene } from './scene.ts';

export const handballs: Record<string, Scene> = {
  'rodri-arm-2022': contact('handball', 'Bounce',
    'Track the bounce up beside the body. Check the height of the sleeve and whether the arm moves towards the dropping ball.',
    1.36, [12,4], [[-2,-7,-2,1.6,.6],[-.72,-1.76,-.4,.11,.57],[0,0,0,1.36],[.73,-1.1,.67,.11,.21],[1.4,-1.75,.59,.11]], [
      actor('defence', [2,-2], [.31,.32], [-.6,1], { turn:36, lean:.07, hold:.09, arms:{
        right:[[.08,.38,-.15],[.28,.41,-.38]], left:[[-.05,.25,-.29],[.02,.26,-.6]],
      } }, 162),
      actor('attack', [-7,3], [-2.7,1.5], [-1.05,1.22]), keeper([12,4]),
    ], 202, undefined, ['Sleeve & ball', 108, 7, 3.12, [.18,.19,1.22]]),
  'maupay-whistle-2020': contact('handball', 'Header',
    'Watch the header and the raised hand, then follow the ball to the clearance. When does the final whistle sound?',
    2.01, [4.3,.4], [[-2,4,15,3,1.9],[-.16,-.68,-.07,2.16],[0,0,0,2.01,.61],[.64,4.03,.21,.42,1.1],[1.4,-.4,.93,2.31]], [
      actor('defence', [-1,-2], [.66,.35], [1.3,.17], { lift:.24, turn:34, hold:.09, arms:{
        left:[[-.05,.46,.1],[-.01,.665,.29]], right:[[.03,.41,-.17],[.26,.48,-.35]],
      } }, -82),
      actor('attack', [-3,2], [-.89,-.12], [-.52,.28], { lift:.43, lean:.12, at:-.16 }, -9),
      actor('defence', [4.12,.1], [4.15,.14], [4.23,.09], { part:'boot', target:[4.13,.18,.36], at:.64 }, 184),
      actor('keeper', [3.7,-.68], [3.4,-1.04], [3,-1.6], {}, 180),
    ], 189, [.88,'Final whistle'], ['Header & hand', -9, 8, 4.15, [-.12,.11,1.62]]),
  'tchouameni-arm-2025': contact('handball', 'Block',
    'Follow the rebound from the chest control to the shot. Compare the defender’s arms before the turn and at the block. Check the distance to the shooter.',
    1.19, [9,-3], [[-2,5,-2,1.3,1.12],[-.76,-2.09,-.49,1.36,.07],[-.16,-.92,-.26,.87],[0,0,0,1.19],[.88,-3,-3,.11,.23],[1.4,-4,-4,.17]], [
      actor('defence', [2,2], [.26,-.36], [-.7,-.18], { turn:46, hold:.08, arms:{
        left:[[.09,.35,-.24],[.01,.54,-.48]], right:[[.03,.24,-.29],[.19,.41,-.48]],
      } }, 157),
      actor('attack', [-3.5,-.6], [-1.66,-.52], [-1.18,-.82], { part:'boot', approach:[-.16,-1.02,-.28,.82], target:[-.72,-.33,.91], lean:-.19, freeArm:'guard' }, 7), keeper([9,-3]),
    ], 224, undefined, ['Shot & block', 47, 8, 3.95, [-.57,-.13,1.03]]),
  'vinicius-shoulder-2024': contact('handball', 'Upper arm',
    'Track the incoming delivery across the front of the body. Compare the top of the arm with the shoulder as the attacker turns.',
    1.49, [4.8,.2], [[-2,1,-16,1.8,1.2],[0,0,0,1.49,.37],[.91,5.5,.9,.51]], [
      actor('attack', [-4,2], [-.19,.27], [.94,-.25], { turn:82, lift:.12, lean:.14, arms:{
        right:[[.01,.43,-.15],[.23,.47,-.34]], left:[[-.15,.41,-.09],[-.3,.63,-.23]],
      } }, -156),
      actor('defence', [-1,4],[.45,.91],[2,.47],{},-97), keeper([4.8,.2]),
    ], 32, undefined, ['Shoulder', 167, 6, 3.05, [-.06,.13,1.41]]),
  'militao-two-boxes-2021': contact('handball', 'First box',
    'Follow the corner past the turning defender’s back and out towards the arm. The break and later penalty appeal at the other end are outside this excerpt.',
    1.8, [6.5,2], [[-2,6,-31.45,.18,4.25],[-.08,.38,.014,1.8],[0,0,0,1.8,.4],[1.18,-5,3,.11],[1.4,-5.6,3.4,.38]], [
      actor('defence', [-1,2],[.54,.08],[1,-1],{ turn:134, lift:.33, arms:{
        right:[[.01,.43,-.1],[-.12,.66,.08]], left:[[.04,.45,.04],[.18,.69,.16]],
      } },23),
      actor('attack', [-2,-3],[1.21,-.43],[1.75,.6],{ lift:.34, lean:.12, freeArm:'balance' },145), keeper([6.5,2]),
    ], 193, undefined, ['Turn & arm', -8, 9, 3.95, [.47,0,1.54]]),
  'felipe-derby-2021': contact('handball', 'Corner',
    'Watch the delivery as it reaches the defender in front of the waiting attacker. Check the angle of the arm and where the ball changes direction.',
    1.41, [7.3,-1.8], [[-2,6.8,31.62,.18,4.05],[0,0,0,1.41],[.7,2.2,-2.9,.11,.2],[1.4,3.8,-4.2,.12]], [
      actor('defence', [2,-1],[-.39,.05],[.4,.23],{ turn:-34, lift:.14, arms:{
        left:[[-.04,.4,-.18],[-.17,.61,-.37]], right:[[.05,.37,-.21],[.27,.2,-.08]],
      } },107),
      actor('attack', [-3,.84],[-.5,-.65],[.91,-1.2],{ lift:.31, at:.05, freeArm:'raised' },65), keeper([7.3,-1.8]),
    ], 197, undefined, ['Arm & ball', 31, 9, 3.7, [-.35,0,1.17]]),
  'livramento-deflection-2023': contact('handball', 'Second touch',
    'Step back from zero to separate the chest deflection from the possible arm contact. Use normal speed for the reaction time.',
    1.24, [8,-6], [[-2,-4.8,-5.1,.14],[-.4,-1.94,-1.33,.14,.09],[-.12,.044,-.49,1.16],[0,0,0,1.24],[.74,-.6,2.1,.11,.32],[1.4,-1.1,3,.13]], [
      actor('defence', [2,-3],[.28,-.39],[-.45,.57],{ turn:34, lean:.1, drop:.06, hold:.1, arms:{
        left:[[-.06,.46,-.07],[.17,.24,.03]], right:[[.12,.45,-.07],[.29,.7,-.05]],
      } },173),
      actor('attack', [-5,-4],[-1.8,-1.03],[-.8,-.13],{ part:'boot', at:-.4, target:[-2.02,-1.4,.12] }), keeper([8,-6]),
    ], 246, undefined, ['Chest & arm', 64, 7, 3.45, [.06,-.42,1.13]]),
  'sissoko-cross-2019': contact('handball', 'Pointing arm',
    'Look at the arm before the cross is struck. The reverse view separates a possible first touch near the torso from contact further down the arm.',
    1.32, [12.2,8], [[-2,-5,-5,.11],[-.44,-2.41,-2.21,.14,.12],[-.08,-.48,.015,1.31],[0,0,0,1.32],[.76,2.6,-2.2,.11,.15],[1.4,3.7,-3.3,.14]], [
      actor('defence', [-1,1.6],[-.39,.32],[.7,.39],{ lean:.08, hold:.61, arms:{
        right:[[.04,.47,.022],[.1,.78,-.018]], left:[[-.02,.3,-.28],[.09,.3,-.57]],
      } },255),
      actor('attack', [-5.2,-4.6],[-2.44,-2.09],[-1.8,-1.6],{ part:'boot', approach:[-.44,-2.49,-2.29,.14], target:[-2.12,-1.23,1.02], lean:-.14 }, 55),
    ], 158, undefined, ['Pointing arm', -76, 9, 4.32, [-.46,-.23,1.16]]),
  'llorente-corner-2019': contact('handball', 'Arm or hip',
    'Use the low close-up to separate the tucked arm and the hip. Compare the sequence with the rule in force that season.',
    1.41, [2.9,1.9], [[-2,2.5,35.36,.18,4.5],[0,0,0,1.41],[.08,.13,-.13,1.21,.23],[.92,3.5,.7,1.2]], [
      actor('attack', [-2.2,-1],[.025,-.32],[1,-.76],{ lift:.31, turn:68, lean:.06, arms:{
        right:[[-.07,.23,-.3],[.06,-.02,-.42]], left:[[-.04,.25,-.29],[.16,.19,-.5]],
      } },-19),
      actor('defence', [-1,2.7],[.58,.88],[1.4,-.18],{},100), keeper([2.9,1.9],.65),
    ], 219, undefined, ['Elbow & hip', 77, 5, 3.96, [.05,-.23,1.14]]),
  'pique-anelka-2009': contact('handball', 'Flick',
    'Watch the short flick rather than the later appeal. Check whether the reaching arm changes the route around the defender.',
    1.26, [11,5.5], [[-2,-5.8,1.6,.11],[-.4,-1.63,-.28,.11,.21],[0,0,0,1.26,.08],[.94,.63,-3.2,.11],[1.4,.92,-4.3,.27]], [
      actor('defence', [1.3,-2],[-.54,.52],[-.41,1.35],{ turn:68, arms:{
        right:[[.01,.44,-.16],[.03,.74,-.06]], left:[[-.04,.21,-.3],[.05,.26,-.6]],
      } },204),
      actor('attack', [-6.14,.9],[-1.17,-.45],[.2,-1.3],{ part:'boot', at:-.4, target:[-1.72,-.29,.11] }),
    ], 105, undefined, ['Hand & ball', 13, 10, 3.9, [-.52,.18,1.11]]),
  'gimenez-fall-2022': contact('handball', 'Support hand',
    'Inspect the space between the trailing hand and the turf as the defender goes down. Compare its direction with the body’s fall.',
    .12, [13.3,-4], [[-2,-5,-2.7,.12],[-.32,-1.27,-.06,.12],[0,0,0,.12],[1.4,.9,2,.11,.08]], [
      actor('defence', [2,-3.7],[-.69,-.26],[-1.15,-.5],{ part:'hand', target:[-.1,-.035,.061], drop:.7, lean:-.51, hold:.12, fall:'back', freeArm:'brace' },177),
      actor('attack', [-6,-1.12],[-.58,-.74],[2,-.86],{ part:'boot', at:-.32, target:[-1.35,-.13,.11] }),
    ], 206, undefined, ['Ground level', 4, 6, 3.83, [-.56,-.15,.67]]),
  'suarez-line-2010': contact('handball', 'Line block',
    'Check the header and the line defender’s hands. Review the sanction and restart under the match rules, not a hypothetical automatic goal.',
    1.94, [.67,-.57], [[-2,-1.2,-3,.31,1.7],[-.4,-2.67,-.45,1.97],[0,0,0,1.94,1.22],[1.4,-3.6,-1.7,.27]], [
      actor('defence', [-.2,.5],[.61,0],[.43,-.16],{ lift:.17, hold:.09, arms:{
        right:[[.26,.27,.13],[.5,.13,.33]], left:[[.22,.26,.22],[.48,.1,.36]],
      } },180),
      actor('attack', [-5,-1],[-2.46,-.36],[-1.16,.12],{ lift:.23, at:-.4 }),
      actor('keeper', [-2,1.4],[-1.2,1.4],[-.53,1],{ drop:.59, hold:1 },181),
    ], 267, undefined, ['Both hands', 66, 7, 3.56, [.28,0,1.57]]),
  'maradona-opener-1986': contact('handball', 'Aerial duel',
    'Watch the looping ball descend between the raised hand and the challenging keeper. Freeze before the ball changes direction.',
    2.43, [5.7,.4], [[-2,-7,1.4,1.4,2.9],[0,0,0,2.43,.48],[1.27,6.4,.9,.45]], [
      actor('attack', [-7,.56],[-.26,.16],[3,.84],{ lift:.48, arms:{
        left:[[.2,.3,.21],[.13,.18,.42]], right:[[-.04,.31,-.26],[.24,.28,-.36]],
      } },0),
      actor('keeper', [4.8,-.49],[.88,.21],[-.66,-1.5],{ lift:.39, arms:{
        right:[[.25,.24,.21],[.52,.26,.43]], left:[[.1,.31,-.25],[.33,.15,-.09]],
      } },180),
      actor('defence', [-6,-4],[-2.94,-2.3],[1,-1.94]),
    ], 157, undefined, ['Aerial duel', -18, 5, 3.83, [.22,.03,1.88]]),
  'cucurella-musiala-2024': contact('handball', 'Shot block',
    'Follow the arm from the start of the shot, not just the still frame. Use the reverse view to judge the gap to the torso.',
    .71, [11,-2.4], [[-2,-9,4,.11],[-.76,-7,1,.11,.13],[0,0,0,.71,.4],[1.4,3.6,-6,.12]], [
      actor('defence', [.92,2],[-.25,-.41],[-.5,-.73],{ part:'hand', target:[-.05,-.06,.78], approach:[-.44,.11,.74,.94], turn:28, lean:-.19, drop:.1, freeArm:'trailing' },162),
      actor('attack', [-8.7,1.2],[-6.21,.86],[-4.1,1.2],{ part:'boot', at:-.76, target:[-7,1,.11] }), keeper([11,-2.4]),
    ], 256, undefined, ['Hand & body', 66, 6, 3.59, [-.1,-.34,.93]]),
  'openda-control-2024': contact('handball', 'First control',
    'Watch the chase down the channel. Look for a change of flight at the attacker’s hand before the ball is brought down and played inside.',
    1.29, [22,20], [[-2,-11,4,1.8,1.9],[0,0,0,1.29],[.48,1.36,-.22,.11,.17],[.94,2.6,-.09,.12,.31],[1.4,5,5,.3]], [
      actor('attack', [-8,-1],[-.34,-.34],[3.6,-.18],{ turn:32, lean:-.09, arms:{
        right:[[.06,.41,-.23],[.33,.32,-.045]], left:[[-.03,.43,-.17],[.06,.73,-.21]],
      } },-16),
      actor('defence', [-7.5,2.6],[-.72,.34],[2.86,1.26]),
    ], 165, undefined, ['Arm close-up', -78, 9, 3.83, [-.31,-.27,1.21]]),
  'schweinsteiger-arm-2016': contact('handball', 'Raised hand',
    'Check the delivery and both leaps. Compare the height of each hand with the attacker’s head at the near-post challenge.',
    2.15, [4.1,2.1], [[-2,3.6,-31.32,.18,4.25],[-.08,-.17,-.27,2.19],[0,0,0,2.15,1],[1.4,.4,6,.48]], [
      actor('defence', [-2.4,2],[.28,.38],[.86,-.2],{ lift:.35, turn:24, arms:{
        right:[[.03,.44,.11],[.18,.36,.31]], left:[[.02,.44,.12],[.14,.52,.39]],
      } },178),
      actor('attack', [-4,-2],[-.27,-.39],[.59,-.68],{ lift:.39, at:-.08, lean:.08, freeArm:'low' },26), keeper([4.1,2.1]),
    ], 258, undefined, ['Header & hands', 89, 9, 4.19, [0,.16,1.74]]),
};
