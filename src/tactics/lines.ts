import { actor, type Scene } from './scene.ts';
import { crossing } from './crossing.ts';

export const lines: Record<string, Scene> = {
  'nyland-goal-line-2020': crossing('Carry',
    'Start with the catch and follow the ball rather than the keeper’s feet. Check where the ball ends up against the near post.',
    3.17, [[-2,-9,10,2.86,1.38],[-.93,-1.12,.31,1.87],[-.52,-.48,.16,1.2],[0,.46,0,1.18],[1.4,-1.28,.84,1.09]], [
      actor('keeper',[-2.5,1.2],[.79,.08],[-.99,.88],{ part:'hands', target:[.46,0,1.18], drop:.09 },179),
      actor('defence',[-3,-1.1],[-.24,.18],[-.54,1.4],{ lean:.21 }),
      actor('attack',[-6,1.4],[-1.65,1],[-.91,1.14]),
    ]),
  'yamal-flick-2024': crossing('Near-post save',
    'Follow the flick and the keeper’s glove from the line. This is an illustrative borderline position; it cannot resolve the inconclusive camera evidence.',
    2.77, [[-2,-1.9,-14,2.14,1.53],[-.61,-1.82,-1.2,.54],[0,.16,0,.48],[1.4,-4,3,.19,.85]], [
      actor('keeper',[-1,2.5],[.04,.62],[-.61,.24],{ part:'hand', target:[.21,.08,.47], drop:.61, lean:.49 },-90),
      actor('attack',[-5,-3],[-1.02,-.72],[-.44,-.23],{ part:'boot', at:-.61, target:[-1.82,-1.2,.54] }),
    ]),
  'messi-neto-2017': crossing('Spill',
    'Track the ball through the initial save, the bounce behind the keeper and the recovery. Align with the line before judging the crossing.',
    -.9, [[-2,-17,-3,.12,.74],[-.87,-1.58,-.28,.59],[-.18,.37,-.07,.11],[0,.56,0,.34],[1.4,-3.6,3,.27,.74]], [
      actor('keeper',[-2,-.48],[.22,-.18],[-.41,-.17],{ part:'hand', target:[.63,0,.34], drop:.65, lean:.3, turn:131 },-90),
      actor('defence',[-7,4],[-2.44,1.74],[-1.46,1.06]),
    ]),
  'garcia-anfield-2005': crossing('Clearance',
    'Look at the attempted clearance. The crossing remains disputed. Keep the earlier keeper challenge separate; this drawing cannot decide that alternative sanction.',
    1.53, [[-2,-7,1,.44,1.32],[-.97,-3.2,-.36,.66,.25],[0,.16,0,.29],[1.4,-7,5,1.16,2.25]], [
      actor('defence',[-4,4],[-.18,.54],[.63,-.17],{ part:'boot', target:[.19,.05,.26], lean:-.18 },-79),
      actor('attack',[-6,-1],[-1.2,.1],[-.12,-.64],{ part:'boot', at:-.97, target:[-3.2,-.36,.66] }),
      actor('keeper',[-4,3],[-5.64,2.61],[-5.61,2.3],{ drop:.65, hold:1.6 },180),
    ]),
  'lampard-bounce-2010': crossing('Bounce',
    'Scrub back to the crossbar, then locate the first bounce. Do not mistake the route back onto the field for the deepest point.',
    -.57, [[-2,-21,5,.16,2.8],[-.41,-.11,-.16,2.31],[0,.74,0,.11],[.63,-.23,.16,2.06,1.27],[1.4,-2.7,.51,.56]], [
      actor('keeper',[-3.2,-.62],[-1.17,.21],[-2.46,.52],{ part:'hand', target:[-1.2,.28,1.96], at:-.51, turn:144 },-175),
      actor('defence',[-11,-4],[-7,-3],[-5,-2.73]),
    ]),
  'hurst-wembley-1966': crossing('Crossbar bounce',
    'The ball comes down from the bar and away. Compare the two views, but do not use this guessed landing point to settle the disputed goal.',
    1.01, [[-2,-9,-2,.62],[-1.36,-7,-1.54,.24,.78],[-.44,-.09,-.15,2.32],[0,.16,0,.11],[1.4,-2.52,1.5,1.85,1.04]], [
      actor('keeper',[-1.94,1.65],[-1.31,.68],[-1.78,.34],{ drop:.51, lean:.45 },-94),
      actor('defence',[-6,4],[-2.81,2.4],[-2.61,1.66],{ lift:.24, at:1.37 },-32),
      actor('attack',[-8.32,-1.83],[-6,-1.4],[-3,-1],{ part:'boot', at:-1.36, target:[-7,-1.54,.24] }),
    ]),
  'devic-clearance-2012': crossing('Recovery',
    'This isolates the shot, the keeper’s touch and the recovering defender’s clearance. Review the earlier offside separately in the report.',
    -1.8, [[-2,-9,4,.18,.28],[-1.09,-4,.8,.53,1.18],[0,.36,0,.74],[1.4,-7,-2,1.07,2.3]], [
      actor('defence',[-8,-3],[.53,-.32],[.97,.86],{ part:'boot', target:[.43,-.04,.74], lean:-.17 },153),
      actor('keeper',[-1,-1.4],[-5.6,1.34],[-5,.64],{ drop:.47, at:-1.09, fall:true }),
      actor('attack',[-9,4],[-3.4,2.8],[-1.9,1.2]),
    ]),
};
