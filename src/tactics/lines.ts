import { actor, ballRadius, type Scene } from './scene.ts';
import { crossing } from './crossing.ts';

// Distances are illustrative. Where the original views cannot resolve a
// crossing, place the trailing edge at the plane instead of inventing daylight.
const borderline = ballRadius;

export const lines: Record<string, Scene> = {
  'nyland-goal-line-2020': crossing('Carry',
    'Follow the catch and the ball in both gloves as the keeper backs into his team-mate at the post.',
    3.45, [[-2,-9,10,2.86,1.38],[-.93,-1.12,.31,1.87],[0,.29,0,1.18],[1.4,-1.28,.84,1.18]], [
      actor('keeper',[-2.5,1.2],[.66,0],[-.91,.84],{
        via:[[-.93,-.75,.31]], part:'hands', approach:[-.93,-1.12,.31,1.87], target:[.29,0,1.18], drop:.12, hold:1.4,
      },180),
      actor('defence',[-3,-1.1],[-.13,.27],[-.51,1.66],{ lean:-.19, freeArm:'brace' },165),
      actor('attack',[-6,1.4],[-.99,.08],[-1.48,.23],{ part:'hand', target:[-.34,.12,1.36], freeArm:'raised' },8),
    ]),
  'yamal-flick-2024': crossing('Near-post save',
    'Follow the flick and the keeper’s reach. The available footage does not establish the exact gap at the line.',
    1.41, [[-2,-1.1,-19,2.35,1.64],[-.52,-1.56,-1.27,.43],[0,borderline,0,.32],[.38,-1.48,1.46,1.16,.42],[1.4,-6.2,5.5,.15]], [
      actor('keeper',[-.89,2.7],[.34,.86],[-.35,.51],{ part:'hand', target:[.24,.04,.35], drop:.56, lean:.39, freeArm:'balance' },-102),
      actor('attack',[-4.7,-2.1],[-.89,-.76],[-.6,-.34],{ part:'boot', at:-.52, target:[-1.68,-1.26,.4], freeArm:'balance' },26),
    ],false,151),
  'messi-neto-2017': crossing('Spill',
    'Watch the shot slip through the gloves and bounce before the keeper turns and reaches back.',
    -.9, [[-2,-18.6,-3,.12,.53],[-1.04,-1.68,-.35,.69,.38],[-.17,.28,-.02,.11,.05],[0,.47,0,.36,.63],[.86,-3.2,2.1,.11,.37],[1.4,-4.9,3.44,.11]], [
      actor('keeper',[-1.4,-.56],[-.57,-.21],[-.43,-.22],{
        part:'hand', approach:[-1.04,-1.57,-.35,.69], target:[.59,.03,.38], via:[[-1.04,-1.12,-.42],[-.68,-1.25,-.51]],
        stretch:'dive', drop:.63, turn:180, freeArm:'brace', fall:true,
      },-180),
      actor('defence',[-7,4],[-2.44,1.74],[-1.46,1.06]),
      actor('attack',[-19,-3.16],[-13,0],[-10,1],{ part:'boot', target:[-18.73,-3,.12], at:-2 }),
    ]),
  'garcia-anfield-2005': crossing('Clearance',
    'Check the clearance at the post. The precise crossing remains disputed. The earlier keeper challenge is a separate decision.',
    2.84, [[-2,-7,1,.44,1.32],[-.97,-3.2,-.36,.66,.25],[0,borderline,0,.29,2.25],[1.4,-7,5,1.16]], [
      actor('defence',[-4,4],[.12,.51],[.42,-.13],{ part:'boot', target:[.23,.07,.26], lean:-.18, freeArm:'balance' },-79),
      actor('attack',[-6,-1],[-1.2,.1],[-.12,-.64],{ part:'boot', at:-.97, target:[-3.34,-.36,.66] }),
      actor('keeper',[-4,3],[-5.64,2.61],[-5.61,2.3],{ drop:.65, hold:1.6, stretch:'dive' },180),
      actor('defence',[-6.8,1.38],[-1.65,1.08],[-.68,.45],{ fall:true, at:-.52 }),
      actor('defence',[-4.6,4.28],[-.78,1.59],[-.18,1.22],{},-63),
    ],false,153),
  'lampard-bounce-2010': crossing('Bounce',
    'Follow the shot off the underside of the crossbar and down to the first bounce. Watch the spin take it back out.',
    -.57, [[-2,-22,5,.16,2.8],[-.39,-.09,-.16,2.33],[0,.66,0,.11,.55],[.69,-.04,.16,2.33,.39],[1.4,-2.7,.51,.56]], [
      actor('keeper',[-3.2,-2.18],[-1.27,-.67],[-1.55,.67],{
        part:'hand', target:[-1.48,.18,1.82], at:-.16, lift:.58, stretch:'dive', turn:30, freeArm:'raised', fall:true,
      },71),
      actor('defence',[-11,-4],[-7,-3],[-5,-2.73]),
      actor('attack',[-22.55,4.9],[-16,3.1],[-12,2.9],{ part:'boot', target:[-22.13,5,.14], at:-2 }),
    ]),
  'hurst-wembley-1966': crossing('Crossbar bounce',
    'Watch the turn, the underside of the bar and the bounce before the headed clearance. The landing position is disputed.',
    1.01, [[-2,-9.9,-2,.62],[-1.74,-9.54,-1.77,.11,.16],[-1.36,-9.02,-1.54,.24,.75],[-.39,-.07,-.15,2.33],
      [0,borderline,0,.11,.77],[.95,-2.46,1.56,2.08,.28],[1.4,.55,2.21,3.16]], [
      actor('keeper',[-1.94,1.65],[-1.31,.68],[-1.78,.34],{ drop:.51, lean:.45, at:-.06, freeArm:'raised' },-94),
      actor('defence',[-5.26,4],[-2.94,2.4],[-2.11,1.16],{ part:'head', target:[-2.66,1.53,2], lift:.32, at:.95 },-32),
      actor('attack',[-10.1,-1.83],[-7.6,-1.4],[-6.1,-1],{ part:'boot', at:-1.36, target:[-9.16,-1.54,.24], turn:148 },-74),
    ]),
  'devic-clearance-2012': crossing('Sliding clearance',
    'Check the keeper’s deflection and follow the looping ball down to the sliding clearance. The earlier offside is a separate question.',
    -1.8, [[-2,-9,4,.18,.28],[-1.09,-4,.8,.53,1.31],[0,.32,0,.64,1.22],[.62,-.88,-.61,2.21,.67],[1.4,-5,-2,.49]], [
      actor('defence',[-8,-3],[-.21,-.26],[.28,.17],{
        part:'boot', approach:[-.27,-.72,-.61,.24], target:[.43,-.04,.62], stretch:'slide', drop:.7, fall:'back', freeArm:'brace',
      },12),
      actor('keeper',[-1,-1.4],[-5.6,1.34],[-5,.64],{
        part:'hand', target:[-3.9,.75,.54], via:[[-1.09,-3.09,.21]], stretch:'dive', drop:.59, at:-1.09, fall:true,
      },152),
      actor('attack',[-9.46,4.16],[-3.4,2.8],[-1.9,1.2],{ part:'boot', target:[-9.14,4.05,.16], at:-2 }),
    ]),
};
