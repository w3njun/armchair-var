import { contact } from './contact.ts';
import { actor, keeper, type Gesture, type Scene } from './scene.ts';

const spread: Gesture['arms'] = {
  left:[[.04,.46,.04],[.11,.75,.11]],
  right:[[.02,.46,-.04],[.07,.76,-.11]],
};
const raised: Gesture['arms'] = {
  left:[[.05,.43,.14],[.12,.57,.43]],
  right:[[.06,.44,.14],[.14,.57,.43]],
};

export const challenges: Record<string, Scene> = {
  'onana-wolves-2023': contact('penalty', 'Aerial collision',
    'Follow the ball past the first aerial challenge. Compare the goalkeeper’s reach with the path of the next attacker after the ball passes.',
    2.03,[4.9,-1.4], [[-2,1,-16,2.3,2.7],[-.34,-.56,-1.56,2.33,.12],[0,.12,1.17,2.12,.55],[.94,2,8,.11,.22],[1.4,2.9,10,.12]], [
      actor('keeper', [4.51,-1.3],[.53,-.12],[-.94,-.22],{ part:'hands', approach:[-.22,.82,-.16,2.29], lift:.4, lean:.15 }),
      actor('attack', [-3,2],[-.33,.16],[-.06,.74],{ part:'head', target:[-.17,.05,2], lift:.3, fall:'back', freeArm:'brace' }),
      actor('attack', [-4,-3],[.02,-1.47],[1.3,-.72],{ part:'head', target:[-.55,-1.59,2.1], lift:.42, at:-.34, freeArm:'brace' }),
      actor('defence', [-3,-4],[.82,-2.32],[2,-1.35]),
    ], 22, undefined, ['Cross & collision', 195, 9, 4.62, [.12,.08,1.42]]),
  'lamela-contact-2018': contact('penalty', 'Clearance',
    'Watch the attacker step across the clearance. Check whether the swinging boot reaches the back of the leg or is withdrawn in time.',
    .57,[8.2,4.8], [[-2,-8,3,2.4,.42],[-.32,-1.2,.53,1.81],[0,-.32,.19,1.19],[.39,.64,-.21,.11,.43],[1.4,3,-1.2,.12]], [
      actor('defence', [2,-1],[.63,-.28],[.61,.69],{ part:'boot', approach:[-.21,.65,-.1,.27], lean:-.16, turn:32, arms:{
        left:[[.09,.31,-.23],[.36,.35,-.41]], right:[[.08,.41,.16],[.37,.34,.29]],
      }, plant:[.56,-.54,.07] },126),
      actor('attack', [-1.32,4],[-.11,.18],[-.55,-1],{ part:'knee', fall:true, freeArm:'balance', plant:[-.49,.17,.07] },-88), keeper([8.2,4.8]),
    ], 206, undefined, ['Contact', 174, 7, 4.1, [.21,0,.89]]),
  'garcia-rodrygo-2022': contact('penalty', 'Feet',
    'Isolate the defender’s step and the attacker’s planted foot after the change of direction, not the later fall.',
    .14,[11.6,8.3], [[-2,-7,-2,.13],[-.5,-1.39,-.59,.11],[0,-.26,-.17,.11],[1.4,3.7,4.3,.12]], [
      actor('attack', [-7,-3],[-.19,-.09],[1.73,1.4],{ via:[[-.47,-1.54,-.82]], part:'boot', target:[0,0,.075], turn:38, drop:.09, plant:[-.15,-.32,.07], fall:true },3),
      actor('defence', [-3,2.8],[.31,.72],[.45,2.13],{ part:'boot', approach:[-.19,-.16,.28,.22], drop:.21, plant:[.22,1.13,.07], freeArm:'balance' },-169),
      actor('defence', [1,5],[2.51,3],[3.7,2.35]),
    ], 169, undefined, ['Boots', 48, 11, 3.36, [.08,.23,.67]]),
  'lenglet-shirt-2020': contact('penalty', 'Shirt hold',
    'Watch the far-side run from the start of the delivery. Compare the duration of the hold and the direction the attacker goes down.',
    1.18,[6.25,-2.2], [[-2,-12,-8,.21,3.7],[0,-.67,-1.6,2.7,.55],[1.4,5,2,1.12]], [
      actor('defence', [-2.8,1.3],[.69,.17],[1.03,.31],{ part:'hand', approach:[-.38,-.64,.12,1.26], hold:.13, lean:.21, drop:.17, freeArm:'trailing' },-153),
      actor('attack', [-3.67,.91],[-.4,-.05],[.39,-1.12],{ shirtHeldBy:0, fall:'back', hold:.13, turn:54, arms:spread },-147),
      actor('defence', [-2,-3],[1,-2],[1.9,-2.3]), keeper([6.25,-2.2]),
    ], 229, undefined, ['Shirt pull', 13, 14, 4.3, [0,0,1.02]]),
  'benatia-vazquez-2018': contact('penalty', 'Challenge from behind',
    'The ball drops from a header across goal. Look for the defender reaching around the receiver and compare the ball and body contact.',
    1.08,[5.4,.3], [[-2,-2,10,2,1.2],[-.88,-.31,4.96,2.21,.37],[0,.08,-.06,1.22],[.82,1.45,-3.4,.11,.27],[1.4,2.12,-5.4,.13]], [
      actor('defence', [-6,-2],[-.73,-.39],[.7,-.51],{ part:'boot', approach:[-.22,-1.03,-.37,.46], lift:.29, lean:.13, freeArm:'balance' },19),
      actor('attack', [-2,2],[-.16,.34],[1.26,.29],{ fall:true, lean:.22, arms:spread },60),
      actor('attack', [-3,6],[1.49,4.24],[2.6,4],{ part:'head', target:[-.4,4.99,1.99], lift:.34, at:-.88 },-36), keeper([5.4,.3]),
    ], 147, undefined, ['Reaching boot', 211, 8, 4.57, [-.21,0,1.1]]),
  'suarez-marquinhos-2017': contact('penalty', 'Pursuit',
    'Follow both runners under the lofted pass. Check the position of the chasing arm relative to the shoulder; the fall alone cannot establish a foul.',
    1.46,[8,1], [[-2,-12,3,2.16,2.5],[0,.85,.11,2.16,.21],[.78,4.48,-.09,1.76],[1.4,4.17,-.13,1.76]], [
      actor('attack', [-8,1],[.09,.12],[2.8,.13],{ via:[[-.65,-2.75,.57]], fall:true, freeArm:'balance' }),
      actor('defence', [-9,-1],[-.54,-.31],[1.76,-.47],{ part:'hand', target:[.08,-.04,1.45], lean:.14, freeArm:'raised' }),
      actor('keeper', [7.48,.78],[5.38,.01],[4.68,-.08],{ part:'hands', target:[4.48,-.09,1.76], at:.78, hold:.62 },185),
    ], 234),
  'di-maria-final-2022': contact('penalty', 'Trailing foot',
    'Track the inside cut and the chasing runner. Slow the last stride to check whether the attacker’s trailing foot is clipped.',
    .19,[9.9,8.3], [[-2,-6,-5,.13],[-.72,-1.5,-1.3,.12],[0,.84,.93,.11],[1.4,3.9,5,.12]], [
      actor('attack', [-6,-5],[.24,.29],[1.41,2.58],{ via:[[-.81,-1.64,-2.01]], part:'boot', target:[.06,.05,.22], lean:.21, fall:true, turn:17, plant:[.49,.61,.07], freeArm:'balance' }),
      actor('defence', [-7,-4],[-.46,-.19],[1.62,1.35],{ part:'boot', target:[-.04,-.02,.15], lean:-.09, freeArm:'trailing' },11),
    ], 202, undefined, ['Trailing foot', 51, 9, 3.86, [.19,.24,.85]]),
  'alvarez-livakovic-2022': contact('penalty', 'After the chip',
    'Start with the keeper coming out. Compare the chip, the goalkeeper’s planted leg and the runner’s route after the ball has gone.',
    .49,[12,.2], [[-2,-10,-1,.11],[-.33,-1.55,-.18,.12,1.31],[.65,6.2,.86,.11,.27],[1.27,9.02,1.17,.21],[1.4,8.36,2.4,.49]], [
      actor('attack', [-11,-1.2],[-.27,-.14],[1.82,-.67],{ part:'knee', drop:.11, lean:.31, fall:true, freeArm:'brace' }),
      actor('keeper', [9,1],[.36,.28],[.46,.67],{ part:'knee', drop:.28, lean:-.18, hold:.21, plant:[.68,.93,.07], freeArm:'low' },182),
      actor('defence', [-5,-3],[-.43,-1.27],[9.82,1.39],{ part:'boot', at:1.27, target:[8.95,1.03,.21], turn:44 }),
    ], 139, undefined, ['After the chip', 193, 8, 4.77, [.46,.04,1.02]]),
  'robben-marquez-2014': contact('penalty', 'Plant and turn',
    'Follow the cut away from the byline. Compare both boots before assessing whether the subsequent fall matches the challenge.',
    .12,[4.5,7.8], [[-2,-3,-6,.11],[-.52,.46,-1.4,.12],[0,-.35,.68,.11],[1.4,-2.2,4,.11]], [
      actor('attack', [-4,-6],[.1,-.33],[-1.56,1.69],{ via:[[-.56,.21,-1.87]], part:'boot', turn:58, lean:.12, arms:spread, fall:true },73),
      actor('defence', [1.2,2],[-.5,.49],[-.26,1.33],{ part:'boot', drop:.2, plant:[-.67,.97,.07], arms:spread },-28),
      actor('defence', [1.23,3.9],[1.6,1.17],[.37,2.71],{ lean:-.09 },-121), keeper([4.5,7.8],-1),
    ], 131, undefined, ['Inside cut', -18, 13, 4.3, [-.11,.28,.94]]),
  'fred-lovren-2014': contact('penalty', 'Shoulder',
    'The receiver has his back to goal. Compare the defender’s arm during the turn with the direction and timing of the fall.',
    1.39,[8.1,-.7], [[-2,-11,4,.11,.6],[0,-.47,.21,.24,.18],[.48,-.67,-.16,.49],[1.4,-1.4,-1.2,.11]], [
      actor('attack', [-1,1],[-.15,.05],[.09,.83],{ fall:'back', turn:66, freeArm:'raised' },157),
      actor('defence', [1,1],[.45,-.24],[.83,.04],{ part:'hand', target:[-.15,-.09,1.42], hold:.06, freeArm:'raised' },168), keeper([8.1,-.7]),
    ], 227, undefined, ['Hand & shoulder', -18, 10, 3.97, [0,0,.98]]),
  'kane-dumfries-2024': contact('penalty', 'Follow-through',
    'Scrub back until the ball leaves the striker’s foot. Then check the opposing boot and the point at which the two paths converge.',
    .89,[14.4,-3], [[-2,-3,1,1.24],[-.69,-.89,.15,1.23],[-.12,-.23,.03,.7,.03],[0,1.62,-.36,1.17,1.12],[1.4,16,-3.5,3.78]], [
      actor('attack', [-4,1],[-.89,-.11],[.26,-.7],{ part:'boot', approach:[-.12,-.36,.05,.68], turn:22, lean:-.14, arms:spread, plant:[-.61,-.31,.07], fall:true },-10),
      actor('defence', [4,1],[.92,.13],[.69,1.28],{ part:'boot', approach:[-.12,.66,.12,.57], lean:-.27, arms:raised, plant:[1.01,.41,.07] },182), keeper([14.4,-3]),
    ], 146, undefined, ['Follow-through', 186, 8, 4.63, [.05,0,.99]]),
  'armstrong-orban-2024': contact('penalty', 'Crossing paths',
    'Check how the forward moves between the chasing defender and the loose ball. Watch upper-body movement as well as the knees.',
    .53,[10.4,-6.2], [[-2,-8,-2,.16],[-.63,-1,.48,.22],[0,.85,.12,.11],[1.4,5,-1,.12]], [
      actor('attack', [-7,2],[.21,.16],[1.53,-.56],{ via:[[-.6,-1.97,1.07]], part:'knee', turn:-29, fall:true, drop:.12, lean:.18, arms:{
        left:[[-.23,.35,.12],[-.32,.46,-.19]], right:[[.01,.32,-.26],[.23,.3,-.49]],
      } }),
      actor('defence', [-7.7,-1],[-.21,-.26],[1.21,-1.2],{ part:'knee', lean:.17, fall:true, hold:.11, freeArm:'brace' }),
    ], 152, undefined, ['Arm & knee', 220, 8, 3.84, [.07,.01,.96]]),
  'sterling-maehle-2021': contact('penalty', 'Inside turn',
    'Keep both defenders in the wide view as the winger changes direction. Use the reverse to isolate the first challenge from the second.',
    .29,[7.9,-9.1], [[-2,-7.3,3,.11],[-.43,-.23,0,.12],[0,.61,-.76,.11],[1.4,2,-4,.11]], [
      actor('attack', [-7.7,3.2],[-.1,.18],[.87,-1.57],{ via:[[-.53,-1.06,.65]], part:'boot', turn:-48, lean:.2, freeArm:'brace', fall:true }),
      actor('defence', [-4,-3],[.39,-.39],[1.47,-.52],{ part:'boot', target:[.05,0,.24], arms:raised, hold:.12 },140),
      actor('defence', [2,-6],[.76,-1.45],[1.64,-2.41],{ arms:spread, at:.32, hold:.28 },146),
    ], 173, undefined, ['First challenge', -44, 16, 4.33, [.2,-.28,.87]]),
  'lloris-punch-2021': contact('penalty', 'Punch',
    'Follow the keeper’s fist and the incoming header. Step backwards to separate any touch of the ball from contact with the challenger.',
    1.97,[5.9,-1.6], [[-2,-12,-9,2.61,2.17],[-.1,.25,-.2,2.27,.08],[0,-.34,.21,2.48,1.03],[1.4,-7,5,.28]], [
      actor('keeper', [5.4,-1.5],[.56,.14],[-.78,.66],{ part:'hand', approach:[-.1,.41,-.18,2.22], lift:.36, lean:.14, freeArm:'balance' }),
      actor('attack', [-5,1],[-.29,-.11],[.57,-.49],{ part:'head', target:[-.17,-.04,1.96], lift:.29, fall:'back' }),
      actor('defence', [-3,3],[1.03,1.33],[1.75,1.11]),
    ], 24, undefined, ['Glove & head', 171, 9, 3.72, [.1,0,1.69]]),
  'kovacic-rice-2023': contact('card', 'Second challenge',
    'This is the later tackle, not the earlier booking. Compare the arrival of the ball with the reaching leg and the ankle.',
    .23,[32,-7], [[-2,-6,2,.11],[-.24,-.46,-.38,.11],[0,1.11,-1.04,.12],[1.4,5,-3,.11]], [
      actor('defence', [4.2,4],[.73,.49],[-.67,.02],{ part:'boot', approach:[-.25,.72,.34,.15], drop:.61, stretch:'slide', hold:.42, freeArm:'balance' }),
      actor('attack', [-6,1],[-.22,-.19],[1.16,-1.48],{ part:'boot', target:[.03,-.08,.18], fall:true, lean:-.12, freeArm:'balance' }),
    ], 146, undefined, ['Ankle', 10, 18, 4.04, [.29,.04,.83]]),
  'gabriel-costa-2015': contact('card', 'Backward flick',
    'Look at the heel as the players move away from the referee. Check the direction of the flick separately from the preceding exchange.',
    .36,[24,2], [], [
      actor('defence', [-.71,-.27],[.48,-.12],[1.52,.16],{ part:'boot', target:[.21,.01,.32], approach:[-.19,.47,-.03,.12], plant:[.69,-.29,.07], lean:.09 },4),
      actor('attack', [-1.53,.24],[-.23,.05],[.33,.25],{ part:'knee', target:[-.085,0,.47] },4),
      actor('referee', [-1.2,2],[-.89,1.74],[.17,1.45],{},-76),
    ], 202, undefined, ['Heel', -6, 10, 3.36, [.17,0,.66]]),
  'bellingham-words-2025': contact('card', 'Exchange',
    'Context only. A silent animation cannot establish the words used, tone or intent. Compare the accounts in the reports; no dialogue is invented here.',
    1.54,[34,4], [], [
      actor('attack', [-4.7,1.2],[-.59,.18],[.74,1.3],{ arms:{
        left:[[.05,.29,-.25],[.31,.05,-.22]], right:[[.04,.3,-.27],[.36,.12,-.11]],
      }, turn:50 },-15),
      actor('referee', [1.53,-1],[.69,-.22],[.75,.12],{ turn:-38 },161),
    ], 152, [0,'Exchange · no audio']),
  'raphinha-elbow-2023': contact('card', 'Off the ball',
    'Keep the marking duel in view while play runs elsewhere. Check the elbow’s path and the height of the challenge.',
    1.59,[44,-19], [[-2,-10,-11,.11],[1.4,9,-13,.11]], [
      actor('attack', [-4.7,-.43],[.04,-.46],[1.8,-.31],{ part:'elbow', approach:[-.22,-.51,-.17,1.16], turn:55, freeArm:'trailing' }),
      actor('defence', [-4,1],[-.16,.08],[.77,.39],{ fall:true, drop:.07 }),
      actor('attack', [-4.15,-1.54],[-1.17,-1.72],[1.59,-1.94]),
    ], 132, undefined, ['Elbow', 82, 9, 3.35, [0,-.14,1.36]]),
  'roberto-marcelo-2018': contact('card', 'Retaliation',
    'Watch the runners converge and then the second movement of the arm. Separate the earlier jostling from the response.',
    1.49,[29,27], [], [
      actor('defence', [-5,-1.14],[-.29,-.42],[1.47,-.89],{ part:'hand', approach:[-.28,-1.04,-.19,1.02], turn:59, freeArm:'trailing' }),
      actor('attack', [-4,.58],[-.03,.17],[.51,.64],{ turn:-32, fall:'back', freeArm:'brace' }),
    ], 237, undefined, ['Arm movement', 58, 10, 3.54, [0,0,1.26]]),
  'pepe-alves-2011': contact('card', 'High challenge',
    'Compare the opposing boots with the moving ball. Judge the risk at normal speed; a drawing cannot resolve a disputed gap between boots.',
    .56,[33,18], [[-2,-6,4,2.35,.9],[-.12,-.23,.14,.69],[0,-.06,.02,.49],[1.4,5,3,1.52,1.3]], [
      actor('defence', [5,1],[.99,.24],[-.54,-.61],{ part:'boot', target:[.09,0,.57], approach:[-.21,.64,.41,.34], lean:-.15, freeArm:'balance' }),
      actor('attack', [-4,1],[-.94,-.05],[-.23,.64],{ part:'boot', target:[-.24,-.02,.42], lean:-.08, fall:'back' }),
    ], 212, undefined, ['High challenge', 8, 12, 3.83, [0,0,.83]]),
  'van-persie-whistle-2011': contact('card', 'Shot',
    'Compare the reported whistle and the strike. The interval is schematic, not synchronized audio, and does not show whether the player heard it.',
    .14,[15,-7], [[-2,-9,-1,.12,.34],[0,0,0,.14],[1.4,16,-2,1.21,.53]], [
      actor('attack', [-9,1],[-.43,-.1],[2.7,-.43],{ part:'boot', target:[-.14,.01,.11], approach:[-.19,-1.64,.11,.26], plant:[-.01,-.27,.07], arms:spread, turn:-22 }),
      actor('defence', [-9.8,.27],[-.86,-.81],[-.19,-1.09],{ freeArm:'balance' }), keeper([15,-7]),
    ], 154, [-.65,'Whistle · illustrative timing'], ['Strike', 22, 8, 4.21, [-.13,0,.91]]),
  'motta-busquets-2010': contact('card', 'Shielding arm',
    'Start with the player shielding possession. Use the opposite side to see how the arm travels towards the chasing player’s face.',
    1.62,[28,7], [[-2,-5,1,.12],[-.28,.25,-.43,.12,.18],[0,1.36,-.42,.45],[.59,2.78,-.09,.11,.13],[1.4,4,.23,.11]], [
      actor('attack', [-5,1],[.54,-.27],[2,-.5],{ part:'hand', approach:[-.24,-.38,.03,1.23], turn:36, freeArm:'trailing' }),
      actor('defence', [-6,2],[-.21,.06],[-.35,.64],{ drop:.05, fall:'back', arms:{
        left:[[.21,.25,-.13],[.17,.07,.15]], right:[[.21,.25,-.13],[.17,.07,.15]],
      }, at:.13 }),
    ], 197, undefined, ['Shielding arm', -11, 7, 4.28, [.39,0,1.04]]),
  'zidane-final-2006': contact('card', 'Off-ball incident',
    'The ball is elsewhere. Check the turn back towards the opponent and the contact point; no dialogue or motive is inferred.',
    1.36,[26,1], [], [
      actor('attack', [-1.53,.13],[-.69,-.03],[-1.08,.11],{ via:[[-.75,-2.04,.19],[-.43,-1.83,.08]], part:'head', target:[-.14,0,1.37], lean:.33, drop:.05, turn:112, freeArm:'guard', plant:[-.35,.12,.07] },-56),
      actor('defence', [.97,-.19],[.19,.03],[1.24,.37],{ part:'chest', target:[.09,0,1.36], fall:'back', freeArm:'low' },183),
    ], 204, undefined, ['Contact', 4, 8, 3.93, [-.21,0,.92]]),
  'danielson-follow-through-2021': contact('card', 'Follow-through',
    'Scrub back to the clearance and then advance through the follow-through. Check the straightened leg relative to the opponent’s knee.',
    .48,[31,-16], [[-2,-7,3,1.18,.9],[-.16,.37,0,.5],[1.4,-13,-4,2.45,2.11]], [
      actor('defence', [6,1],[1.04,-.16],[-.31,.55],{ part:'boot', approach:[-.16,.52,-.02,.46], drop:.56, lean:-.36, hold:.24, fall:'back', arms:{
        left:[[.12,.36,-.16],[.39,.34,.03]], right:[[-.12,.34,-.22],[-.19,.43,-.53]],
      } },179),
      actor('attack', [-5,-.56],[-.24,-.01],[.13,-.94],{ part:'knee', fall:true, plant:[.17,.2,.07] }),
    ], 153, undefined, ['Follow-through', 178, 6, 4.22, [.42,0,.89]]),
  'lopy-break-2024': contact('foul', 'Turnover',
    'Focus on the arm while possession changes, before the counterattack. Compare the arm’s path with the opponent’s face.',
    1.57,[36,-9], [[-2,-3,4,.14],[0,.54,.44,.11],[1.4,8,1.92,.11]], [
      actor('attack', [-3,3],[.19,.47],[5,1.49],{ part:'hand', approach:[-.21,-.23,.32,1.13], turn:55, lean:.09, freeArm:'brace' }),
      actor('defence', [-2,-1],[-.24,-.09],[-.82,-.14],{ drop:.1, lean:.12, fall:'back', freeArm:'guard' }),
    ], 211, undefined, ['Arm & face', 32, 8, 3.36, [0,0,1.29]]),
  'suarez-varane-2018': contact('foul', 'Chase',
    'Watch the tackle from behind before the ball is squared. Compare the attacker’s reaching boot with the defender’s next step.',
    .22,[18,21.4], [[-2,-7,-1,.11],[0,.48,-.21,.11],[.77,2.53,.47,.11],[1.4,4.31,6.91,.11]], [
      actor('attack', [-9,1],[-.53,.31],[4.03,.82],{ part:'boot', approach:[-.2,-1.16,.29,.22], lean:.18, arms:spread },-35),
      actor('defence', [-7,-1],[.16,-.24],[1.08,-.82],{ part:'boot', target:[.04,.02,.29], lean:.13, fall:true, freeArm:'brace' },-14),
    ], 206, undefined, ['Side view', 151, 8, 4.01, [0,0,.91]]),
};
