import type { Actor, Beat, Scene } from './scene.ts';

export function crossing(moment: string, cue: string, middle: number, ball: Beat[], actors: Actor[], boundary = false): Scene {
  const [, along, across, height] = ball.find(beat => beat[0] === 0)!;
  const focus: Scene['focus'] = [along, across, height];
  return {
    kind: boundary ? 'boundary' : 'goal-line', moment, cue, focus, goal:[0, middle], ball, actors,
    shots: [
      [boundary ? 'Build-up' : 'Goal mouth', middle > 20 ? 150 : middle > 0 ? 28 : -28, 23, 19, [-3,0,1]],
      boundary ? ['Along line', 180, 7, 3.8, [0,0,Math.max(.73,height)]]
        : ['Along line', 0, 6, 3.4, [0,0,Math.max(.52,height)]],
      ['Overhead', 0, 90, boundary ? 3.4 : 2.6, boundary ? [-.32,-.41,0] : [0,0,0]],
    ],
  };
}
