import { radians, type Actor, type Beat, type Scene } from './scene.ts';

export function crossing(moment: string, cue: string, middle: number, ball: Beat[], actors: Actor[], boundary = false, yaw = middle > 20 ? 150 : middle > 0 ? 28 : -28): Scene {
  const [, along, across, height] = ball.find(beat => beat[0] === 0)!;
  const side = Math.cos(radians(yaw)) < 0 ? 180 : 0;
  const focus: Scene['focus'] = [along, across, height];
  return {
    kind: boundary ? 'boundary' : 'goal-line', moment, cue, focus, goal:[0, middle], ball, actors,
    shots: [
      [boundary ? 'Build-up' : 'Goal mouth', yaw, 23, 19, [-3,0,1]],
      ['Along line', side, boundary ? 7 : 6, boundary ? 3.8 : 3.4, [0,0,Math.max(boundary ? .73 : .52,height)]],
      ['Overhead', side, 90, boundary ? 3.6 : 2.6, [0,0,0]],
    ],
  };
}
