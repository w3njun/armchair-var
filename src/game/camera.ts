import type { Camera, Point } from './challenges';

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

export function cameraView(camera: Camera, follow = 0, tight = false) {
  const { direction } = camera;
  const shot = tight ? camera.closeUp : camera;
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
