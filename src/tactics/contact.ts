import type { Point } from '../game/challenges.ts';
import type { Actor, Beat, Scene } from './scene.ts';

export function contact(kind: 'penalty' | 'card' | 'foul' | 'handball', moment: string, cue: string,
  height: number, goal: Point, ball: Beat[], actors: Actor[], reverse: number, signal?: Scene['signal'],
  closeUp?: Scene['shots'][1]): Scene {
  const low = height < .62;
  const angle = reverse > 180 ? 19 : -19;
  const focus: Scene['focus'] = [0, 0, height];
  const [along, across] = actors[0].mark;
  const [otherAlong, otherAcross] = kind === 'handball' ? focus : actors[1].mark;
  const axis = Math.atan2(across - otherAcross, along - otherAlong) * 180 / Math.PI;
  const detail = (axis + 270) % 180 - 90;
  for (const { gesture } of actors) {
    if (gesture.part && !gesture.target) gesture.target = focus;
  }
  return {
    kind, moment, cue, goal, focus, actors, ball, signal,
    shots: [
      ['Build-up', angle, 21, kind === 'card' && actors.some(person => person.team === 'keeper') ? 30 : 18, [0, 0, .95]],
      closeUp ?? [low ? kind === 'handball' ? 'Ground level' : 'Boot level' : kind === 'handball' ? 'Arm close-up' : 'Close-up', detail, low ? 12 : 13, low ? 3.4 : 3.8],
      ['Reverse', reverse, low ? 32 : 18, 6.6],
    ],
  };
}
