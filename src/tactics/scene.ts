import type { Point } from '../game/challenges.ts';
import type { Kits } from './kits.ts';

export type Kind = 'offside' | 'interference' | 'penalty' | 'handball' | 'card' | 'foul' | 'goal-line' | 'boundary' | 'restart';
export type Position = [along: number, across: number, height: number];
export type Beat = [seconds: number, along: number, across: number, height: number, arcToNext?: number];
export type Shot = [name: string, yaw: number, elevation: number, width: number, centre?: Position];
export type Team = 'attack' | 'defence' | 'keeper' | 'referee';
export type ArmPose = [elbow: Position, wrist: Position];
export type Gesture = {
  // Intermediate positions for a change of direction between start, freeze and end.
  via?: [seconds: number, along: number, across: number][];
  stretch?: 'dive' | 'slide';
  part?: 'hand' | 'hands' | 'elbow' | 'boot' | 'knee' | 'head' | 'chest';
  target?: Position;
  approach?: [seconds: number, ...point: Position];
  arms?: { left: ArmPose; right: ArmPose };
  freeArm?: 'balance' | 'brace' | 'low' | 'guard' | 'raised' | 'trailing';
  pulledBy?: number;
  shirtHeldBy?: number;
  plant?: Position;
  at?: number;
  lift?: number;
  lean?: number;
  drop?: number;
  turn?: number;
  fall?: boolean | 'back';
  hold?: number;
};

export interface Actor {
  team: Team;
  start: Point;
  mark: Point;
  end: Point;
  facing: number;
  gesture: Gesture;
}

export interface Scene {
  kind: Kind;
  moment: string;
  cue: string;
  goal: Point;
  focus: Position;
  shots: [Shot, Shot, Shot];
  ball: Beat[];
  actors: Actor[];
  signal?: [seconds: number, label: string];
}

export interface Reconstruction extends Scene {
  kits: Kits;
  support: Actor[];
}

export const lead = 2;
export const tail = 1.4;
export const ballRadius = .11;
export const paintWidth = .11;
export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;
export const radians = (degrees: number) => degrees * Math.PI / 180;

export function actor(team: Team, start: Point, mark: Point, end: Point, gesture: Gesture = {}, facing?: number): Actor {
  const heading = Math.atan2(mark[1] - start[1], mark[0] - start[0]) * 180 / Math.PI;
  return { team, start, mark, end, gesture, facing: facing ?? heading };
}

export function keeper([along, across]: Point, shift = 0): Actor {
  return actor('keeper', [along - .5, across], [along - .9, across + shift], [along - 1.3, across + shift * 1.4], {}, 180);
}

export function position(person: Actor, time: number): Point {
  let from = time < 0 ? person.start : person.mark;
  let to = time < 0 ? person.mark : person.end;
  let start = time < 0 ? -lead : 0;
  let end = time < 0 ? 0 : tail;
  for (const [at, along, across] of person.gesture.via ?? []) {
    if (at <= start || at >= end) continue;
    if (at >= time) {
      to = [along, across];
      end = at;
    } else {
      from = [along, across];
      start = at;
    }
  }
  const progress = clamp((time - start) / (end - start));
  return [mix(from[0], to[0], progress), mix(from[1], to[1], progress)];
}

export function flight(beats: Beat[], time: number): Position | null {
  if (!beats.length) return null;
  const index = beats.findIndex(beat => beat[0] >= time);
  const next = beats[index < 0 ? beats.length - 1 : index];
  if (index <= 0) return [next[1], next[2], next[3]];
  const prev = beats[index - 1];
  const progress = (time - prev[0]) / (next[0] - prev[0]);
  return [mix(prev[1], next[1], progress), mix(prev[2], next[2], progress),
    mix(prev[3], next[3], progress) + (prev[4] ?? 0) * 4 * progress * (1 - progress)];
}

export function camera(scene: Scene, index: number, time: number) {
  const [, yaw, elevation, span, centre] = scene.shots[index];
  const side = Math.sin(radians(yaw));
  const front = Math.cos(radians(yaw));
  const down = Math.sin(radians(elevation));
  const level = Math.cos(radians(elevation));
  const focus = centre ?? scene.focus;
  const target = position(scene.actors[0], time);
  const ball = index === 0 && flight(scene.ball, time);
  const pullBack = ball ? clamp((Math.hypot(ball[0]-focus[0],ball[1]-focus[1]) - span * .55) / span) : 0;
  const width = span * (1 + .68 * pullBack);
  const distance = Math.max(66, width * 2.4);
  const scale = 960 / width;
  // Orthographic detail cameras keep a given distance from the line at the
  // same screen x regardless of the player's lane or the height of the ball.
  const orthographic = (index === 1 && scene.kind === 'offside') ||
    (index !== 0 && (scene.kind === 'goal-line' || scene.kind === 'boundary'));
  const follow = index === 0 ? .32 : index === 1 && (!centre || ['card','penalty','handball'].includes(scene.kind)) ? .84 * clamp(Math.abs(time) * 2.5) : 0;
  let aim = focus[0] + (target[0] - scene.actors[0].mark[0]) * follow;
  let depth = focus[1] + (target[1] - scene.actors[0].mark[1]) * follow;
  if (ball) {
    const lateral = (ball[0] - aim) * front + (ball[1] - depth) * side;
    const forward = (ball[0] - aim) * side - (ball[1] - depth) * front;
    const rise = ball[2] - focus[2];
    const vertical = forward * down + rise * level;
    const ratio = 1 + (forward * level - rise * down) / distance;
    const excess = (offset: number, limit: number) => Math.sign(offset) * Math.max(0, Math.abs(offset) - limit);
    const tilt = excess(vertical, width * .21 * ratio) / (down - Math.sign(vertical) * width * .21 * level / distance);
    const pan = excess(lateral, width * .39 * (ratio - tilt * level / distance));
    aim += pan * front + tilt * side;
    depth += pan * side - tilt * front;
  }
  function screen([along, across, height]: Position) {
    const right = (along - aim) * front + (across - depth) * side;
    const forward = (along - aim) * side - (across - depth) * front;
    const rise = height - focus[2];
    const range = distance + forward * level - rise * down;
    const size = orthographic ? scale : scale * distance / Math.max(1, range);
    const point: Point = [480 + right * size, 270 - (forward * down + rise * level) * size];
    return { point, size, range };
  }
  return { screen, down, scale };
}
