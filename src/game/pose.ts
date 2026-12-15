import { replayMs, type MatchChallenge, type Point } from './challenges.ts';
import type { Project } from './camera.ts';

export const release = .28;
const playerHeight = 1.9;
const spriteHeight = 47;

export function strideAt(challenge: MatchChallenge, time: number, slot: number) {
  return time * replayMs(challenge) / 110 + slot * 2.3;
}

export function playerPose(stride: number, keeper: boolean) {
  const cycle = Math.sin(stride);
  const bounce = Math.abs(cycle) * 2;
  const hip: Point = [-3, -21 - bounce];
  const shoulder: Point = [1, -36 - bounce];
  const legs = [-1, 1].map(phase => {
    const swing = phase * cycle;
    const lifted = Math.max(0, phase * Math.cos(stride));
    const knee: Point = [hip[0] + 2 + 7 * swing, -12 - lifted * 5];
    const ankle: Point = [keeper ? phase * 8 : 10 * swing - 3 - lifted * 8, -2 - lifted * 7];
    const toe: Point = [ankle[0] + 4, ankle[1] + .6];
    const thigh: Point = [hip[0] + (knee[0] - hip[0]) * .67, hip[1] + (knee[1] - hip[1]) * .67];
    return { phase, knee, ankle, toe, thigh };
  });
  return { cycle, hip, shoulder, legs };
}

function leadingPoint(pose: ReturnType<typeof playerPose>, towardGoal: number) {
  const { hip, legs } = pose;
  const points: Point[] = [
    [hip[0] + 6 + towardGoal * 4.1, hip[1] - 22],
    [hip[0] + 10, hip[1] - 16], [hip[0] - 6, hip[1]],
  ];
  for (const { thigh, knee, ankle, toe } of legs) {
    points.push([thigh[0] + towardGoal * 3.8, thigh[1]], [knee[0] + towardGoal * 2.3, knee[1]],
      [ankle[0] + towardGoal * 2.3, ankle[1]], [toe[0] + towardGoal * 1.6, toe[1]]);
  }
  return points.reduce((best, point) => (point[0] - best[0]) * towardGoal > 0 ? point : best);
}

export function playerScale(project: Project, position: Point, top: number) {
  return Math.max(.64, (top - project(...position, playerHeight)[1]) / spriteHeight);
}

export function passMarkers(challenge: MatchChallenge, project: Project) {
  const { opponents, runner, match } = challenge;
  return [...opponents, runner].map((run, index) => {
    const slot = index + (run === runner ? match.teammates.length + 1 : 0);
    const keeper = index === 0;
    const towardGoal = keeper || (run !== runner && run[2] < 0) ? -1 : 1;
    const facing = towardGoal * match.camera.direction;
    const pose = playerPose(strideAt(challenge, release, slot), keeper);
    const [edge, rise] = leadingPoint(pose, towardGoal);
    const position: Point = [run[0], run[1]];
    const ground = project(...position);
    const scale = playerScale(project, position, ground[1]);
    const [across] = project(...position, -rise * playerHeight / spriteHeight);
    const target: Point = [across, ground[1] + rise * scale];
    const shift = across - ground[0] - facing * edge * scale;
    return { run, ground, target, shift, facing, slot };
  });
}

export function markerAt(challenge: MatchChallenge, project: Project, pointer: Point) {
  const [across, down] = pointer;
  const distance = ([left, top]: Point) => Math.hypot(across - left, down - top);
  const [ball, row] = challenge.ball;
  let nearest = distance(project(ball, row, .16));
  let position = ball;
  for (const { run, ground, target } of passMarkers(challenge, project)) {
    const gap = Math.min(distance(ground), distance(target));
    if (gap < nearest) {
      nearest = gap;
      position = run[0];
    }
  }
  return nearest <= 8 ? position : null;
}
