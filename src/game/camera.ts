import type { Camera, MatchChallenge, Point } from './challenges';

export const FRAME_WIDTH = 960;
export const FRAME_HEIGHT = 540;
export const GOAL = 676;
export const FAR = 23;
export const NEAR = 427;
export const MID = (FAR + NEAR) / 2;
export const ALONG = GOAL / 52.5;
export const ACROSS = (NEAR - FAR) / 68;

const centreX = FRAME_WIDTH / 2;
const centreY = FRAME_HEIGHT / 2;
const degrees = Math.PI / 180;

type Framing = Partial<Camera['closeUp']>;
const framing: Record<string, { wide?: Framing; detail?: Framing }> = {
  'spurs-liverpool-2023': {
    detail: { focus: [393, 139], yaw: -10, elevation: 29, distance: 64, lens: 2400 },
  },
  'arsenal-united-2023': {
    wide: { focus: [1, 220], yaw: 5, elevation: 13.5, distance: 56, lens: 1690 },
    detail: { focus: [87, 206], yaw: 6, elevation: 17, distance: 64, lens: 3250 },
  },
  'everton-liverpool-2020': {
    detail: { focus: [470, 261], yaw: 2, elevation: 16, distance: 50, lens: 3490 },
  },
  'united-arsenal-2019': {
    wide: { focus: [409, 224], yaw: -3, elevation: 24, distance: 67, lens: 1480 },
    detail: { focus: [461, 259], yaw: 0, elevation: 22, distance: 64, lens: 2570 },
  },
  'coventry-united-2024': {
    wide: { focus: [432, 239], yaw: -16, elevation: 20, distance: 68, lens: 1430 },
    detail: { focus: [435, 200], yaw: -11, elevation: 17, distance: 71, lens: 2350 },
  },
};

export function cameraView(challenge: MatchChallenge, follow = 0, tight = false) {
  const { camera } = challenge.match;
  const { direction } = camera;
  const frame = framing[challenge.id];
  const shot = tight ? { ...camera.closeUp, ...frame?.detail } : { ...camera, ...frame?.wide };
  const { focus, lens, yaw, elevation } = shot;
  const aim = focus[0] + follow * (571 - focus[0]);
  const depth = focus[1] + follow * (MID - focus[1]);
  const standHeight = shot.distance * Math.sin(elevation * degrees);
  const ground = shot.distance * Math.cos(elevation * degrees);
  const pan = ground * Math.sin(yaw * degrees) + direction * (aim - focus[0]) / ALONG;
  const reach = ground * Math.cos(yaw * degrees) + (focus[1] - depth) / ACROSS;
  const horizontalDistance = Math.hypot(pan, reach);
  const distance = Math.hypot(standHeight, horizontalDistance);
  const side = pan / horizontalDistance;
  const front = reach / horizontalDistance;
  const down = standHeight / distance;
  const level = horizontalDistance / distance;
  const focal = lens + follow * (distance * 25 - lens);

  function project(across: number, row: number, height = 0): Point {
    const horizontal = direction * (across - aim) / ALONG;
    const vertical = (row - depth) / ACROSS;
    const forward = horizontal * side - vertical * front;
    const scale = focal / Math.max(1, distance + forward * level - height * down);
    return [centreX + scale * (horizontal * front + vertical * side), centreY - scale * (forward * down + height * level)];
  }

  function alongAt(screenX: number, screenY: number) {
    const offset = (screenX - centreX) / focal;
    const rise = (centreY - screenY) / focal;
    const forward = distance * rise / Math.max(.001, down - rise * level);
    const right = offset * (distance + forward * level);
    const row = Math.max((FAR - depth) / ACROSS, Math.min((NEAR - depth) / ACROSS, right * side - forward * front));
    const horizontal = (offset * (distance - row * front * level) - row * side) / (front - offset * side * level);
    return aim + horizontal * direction * ALONG;
  }

  return { project, alongAt };
}

export type Project = ReturnType<typeof cameraView>['project'];
