import { useLayoutEffect, useRef } from 'react';
import { cameraView, FAR, FRAME_HEIGHT, FRAME_WIDTH, GOAL, NEAR, type Project } from './camera';
import { reference, replayMs, type Kit, type MatchChallenge, type Point, type Run } from './challenges';
import { passMarkers, playerPose, playerScale, release, strideAt } from './pose';
import { drawStadium, path, stadiumTextures } from './stadium';

interface BroadcastProps {
  challenge: MatchChallenge;
  phase: 'preview' | 'run' | 'draw' | 'reveal';
  paused?: boolean;
  tight: boolean;
  line: number | null;
  median: number | null;
  reviewTime?: number;
}

type Brush = CanvasRenderingContext2D;
const keeperKit: Kit = ['#ffad1d', '#e5800b', '#fda115'];
const lime = '#c2ff54';
const figureTone = '#ffd082';

function range(time: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (time - start) / (end - start)));
}

function ease(amount: number) {
  return amount * amount * (3 - 2 * amount);
}

function between(from: Point, to: Point, progress: number): Point {
  return [from[0] + (to[0] - from[0]) * progress, from[1] + (to[1] - from[1]) * progress];
}

function approach([across, row, travel, drift]: Run, time: number): Point {
  const remaining = 1 - range(time, 0, release);
  return [across - travel * remaining, row - drift * remaining];
}

function oval(brush: Brush, centre: Point, width: number, height: number, colour: string) {
  brush.fillStyle = colour;
  brush.beginPath();
  brush.ellipse(...centre, width, height, 0, 0, Math.PI * 2);
  brush.fill();
}

interface Figure {
  position: Point;
  kit: Kit;
  facing: number;
  shift: number;
  stride: number;
  runner?: boolean;
  dive?: number;
}

function player(brush: Brush, project: Project, figure: Figure) {
  const { position, kit: [shirt, shorts, socks], facing, stride, runner, dive } = figure;
  const keeper = dive !== undefined;
  const [left, top] = project(...position);
  const scale = playerScale(project, position, top);
  const { cycle, hip, shoulder, legs } = playerPose(stride, keeper);
  const ink = '#131c2c';
  brush.save();
  brush.translate(left + figure.shift, top);
  brush.scale(facing * scale, scale);
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  oval(brush, [-5, 1], 14, 3, '#14281858');
  if (dive) brush.rotate(dive);
  if (runner) {
    oval(brush, [0, 0], 20, 6.5, '#c2ff5430');
    brush.strokeStyle = lime;
    brush.lineWidth = 2.5;
    brush.stroke();
    path(brush, [[-6, -65], [8, -65], [1, -55]], ink);
    path(brush, [[-6, -67], [8, -67], [1, -57]], lime);
  }
  for (const { phase, knee, ankle, toe, thigh } of legs) {
    path(brush, [hip, knee, ankle], figureTone, 4.6);
    path(brush, [hip, thigh], shorts, 7.6);
    path(brush, [between(knee, ankle, .26), ankle], socks, 4.3);
    path(brush, [ankle, toe], ink, 3.2);
    if (phase < 0) path(brush, [hip, knee, ankle], '#07153242', 5);
  }
  function arm(phase: number) {
    const swing = phase * cycle;
    const elbow: Point = [shoulder[0] - swing * 9 - 3, shoulder[1] + 7];
    const hand: Point = [elbow[0] + 6 - swing * 3, elbow[1] + swing * 6];
    path(brush, [shoulder, elbow, hand], figureTone, 3.6);
    path(brush, [shoulder, between(shoulder, elbow, .62)], shirt, 5.9);
    if (keeper) oval(brush, hand, 3, 3, '#f3f6ff');
  }
  arm(-1);
  brush.save();
  brush.translate(...hip);
  const fabric = brush.createLinearGradient(-6, 0, 9, 0);
  fabric.addColorStop(0, '#11192c');
  fabric.addColorStop(.34, shirt);
  fabric.addColorStop(.85, shirt);
  fabric.addColorStop(1, '#ffffff');
  brush.fillStyle = fabric;
  brush.beginPath();
  brush.moveTo(-6, 0);
  brush.lineTo(-2, -16);
  brush.quadraticCurveTo(4, -21, 10, -16);
  brush.lineTo(5, 0);
  brush.closePath();
  brush.fill();
  path(brush, [[-2, -16], [4, -18], [8, -16]], '#ffffffac', 1.4);
  oval(brush, [6, -22], 4.1, 5.1, figureTone);
  path(brush, [[2, -20], [1, -25], [4, -28], [9, -27], [11, -25], [5, -24], [4, -21]], ink);
  brush.restore();
  arm(1);
  brush.restore();
}

type Markers = ReturnType<typeof passMarkers>;

function action(brush: Brush, project: Project, challenge: MatchChallenge, time: number, frozen: boolean, markers: Markers) {
  const { match, runner, ball, opponents } = challenge;
  const { camera, receive, carry, support, attackingKit, defendingKit } = match;
  const { direction } = camera;
  const firstTouch = carry ? .43 : .51;
  const finish = support || carry ? .63 : .56;
  const pass = range(time, release, firstTouch);
  const delivery = range(time, firstTouch, finish);
  const shot = range(time, finish, .76);
  const chase = range(time, release, .76);
  const target: Point = [GOAL + 8, match.goalY];
  const figures: Figure[] = [];
  function add(position: Point, kit: Kit, marker?: Markers[number]) {
    const keeper = marker?.run === opponents[0];
    const facing = marker && (keeper || !pass) ? marker.facing : direction;
    const shift = (marker?.shift ?? 0) * (1 - pass);
    const dive = keeper ? ease(range(shot, 0, .8)) * 1.26 : undefined;
    const stride = strideAt(challenge, time, marker?.slot ?? figures.length);
    figures.push({ position, kit, facing, shift, runner: marker?.run === runner, dive, stride });
  }
  opponents.forEach((run, index) => {
    const keeper = index === 0;
    const start = approach(run, time);
    const end: Point = keeper ? [run[0] - 22, match.goalY] : [Math.min(GOAL - 41, run[0] + (GOAL - run[0]) * .72), (run[1] + match.goalY) / 2];
    add(between(start, end, keeper ? chase : chase * .72), keeper ? keeperKit : defendingKit, markers[index]);
  });
  for (const run of match.teammates) {
    add(between(approach(run, time), [run[0] + 142, run[1]], chase), attackingKit);
  }
  const start = approach(ball, time);
  add([start[0] - 7 + chase * 86, start[1] - 1], attackingKit);
  const runTo = carry ? between(receive, carry, delivery) : receive;
  const run = between(approach(runner, time), [runTo[0] - 7, runTo[1]], pass);
  add([run[0] + shot * 30, run[1]], attackingKit, markers[opponents.length]);
  if (support) add(between(approach(support.run, time), [support.finish[0] - 7, support.finish[1]], range(time, release, finish)), attackingKit);
  figures.sort((first, second) => project(...first.position)[1] - project(...second.position)[1]);
  for (const figure of figures) {
    const [left, top] = project(...figure.position);
    const tail = project(figure.position[0] - 22 * direction, figure.position[1] + 4);
    path(brush, [[left + figure.shift, top], tail], '#00241439', 7);
    oval(brush, tail, 3.5, 3.5, '#00241424');
  }
  for (const figure of figures) player(brush, project, figure);
  if (frozen) {
    for (const marker of markers) {
      const { ground, target } = marker;
      const colour = marker.run === runner ? lime : '#fff';
      if (ground[1] - target[1] > 7) {
        path(brush, [target, ground], '#131c2cbb', 3.5);
        brush.setLineDash([4, 3]);
        path(brush, [target, ground], colour, 2);
        brush.setLineDash([]);
        oval(brush, ground, 5, 2.5, '#131c2c');
        oval(brush, ground, 3.8, 1.5, colour);
      }
      oval(brush, target, 6, 6, '#131c2c');
      oval(brush, target, 4, 4, colour);
    }
  }
  const firstPass = between(start, runTo, pass);
  const position = between(support ? between(firstPass, support.finish, delivery) : firstPass, target, shot);
  const bounce = carry ? Math.abs(Math.sin(delivery * Math.PI * 3)) * .2 : 0;
  const height = .16 + Math.sin(pass * Math.PI) * .45 + bounce + Math.sin(shot * Math.PI) * (match.chip ? 3.2 : 1.25);
  const centre = project(...position, height);
  oval(brush, project(...position), 6, 2.7, '#112913aa');
  oval(brush, centre, 5.6, 5.6, '#12241c');
  oval(brush, centre, 4.8, 4.8, '#fff');
  oval(brush, centre, 1.9, 1.9, '#161c29');
}

export default function Broadcast({ challenge, phase, paused, tight, line, median, reviewTime }: BroadcastProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  const textures = useRef<ReturnType<typeof stadiumTextures> | null>(null);
  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d');
    if (!brush) return;
    const { emptyStands } = challenge.match;
    const scene = textures.current ??= stadiumTextures(!!emptyStands);
    const preview = phase === 'preview';
    const frozen = phase === 'draw' || phase === 'reveal';
    const markers = passMarkers(challenge, cameraView(challenge, 0, tight).project);
    const duration = replayMs(challenge);
    let start = performance.now();
    let request = 0;
    const draw = (now: number) => {
      elapsed.current += Math.max(0, now - start);
      start = now;
      const progress = preview ? (elapsed.current % (duration + 1500)) / (duration + 500) : elapsed.current / duration;
      const playhead = progress < .78 ? progress : .78 - (.78 - release) * ease(range(progress, .78, .96));
      const time = frozen || (paused && !elapsed.current) ? release : reviewTime ?? playhead;
      const { project } = cameraView(challenge, ease(range(time, release, .69)), tight);
      const mark = (across: number, colour: string, width: number) => {
        path(brush, [project(across, FAR), project(across, NEAR)], colour, width);
      };
      brush.setTransform(1.5, 0, 0, 1.5, 0, 0);
      drawStadium(brush, project, scene);
      if (phase === 'reveal') {
        mark(reference(challenge).boundary, '#ffda59', 5);
        mark(challenge.runner[0], lime, 2.5);
      }
      if (median !== null) mark(median, '#80dfff', 3);
      if (line !== null) {
        brush.setLineDash(phase === 'reveal' ? [13, 7] : []);
        mark(line, '#13291c9c', 6);
        mark(line, 'white', 3);
        brush.setLineDash([]);
      }
      action(brush, project, challenge, time, frozen, markers);
      if (reviewTime === undefined && !paused && !frozen) request = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(request);
  }, [challenge, phase, paused, tight, line, median, reviewTime]);
  return <canvas ref={canvas} width={FRAME_WIDTH * 1.5} height={FRAME_HEIGHT * 1.5} aria-hidden="true" />;
}
