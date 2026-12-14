import { ACROSS, ALONG, FAR, FRAME_HEIGHT, FRAME_WIDTH, GOAL, MID, NEAR, type Project } from './camera';
import type { Point } from './challenges';

type Brush = CanvasRenderingContext2D;

export function path(brush: Brush, points: Point[], colour: string, width = 0) {
  brush.beginPath();
  brush.moveTo(...points[0]);
  for (let index = 1; index < points.length; index++) brush.lineTo(...points[index]);
  if (width) {
    brush.strokeStyle = colour;
    brush.lineWidth = width;
    brush.stroke();
  } else {
    brush.fillStyle = colour;
    brush.fill();
  }
}

function texture(width: number, height: number, paint: (brush: Brush) => void) {
  const tile = document.createElement('canvas');
  tile.width = width;
  tile.height = height;
  const brush = tile.getContext('2d')!;
  paint(brush);
  return brush.createPattern(tile, 'repeat')!;
}

export function stadiumTextures(empty: boolean) {
  let seed = 247;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const grass = texture(192, 128, brush => {
    for (let blade = 0; blade < 13500; blade++) {
      brush.fillStyle = random() < .5 ? '#f3ffac12' : '#00240c1c';
      brush.fillRect(random() * 192, random() * 128, random() * 2 + .3, .7);
    }
  });
  const stand = texture(480, 132, brush => {
    const coats = ['#223046', '#414154', '#d7cfbf', '#f5f3e3', '#171e29', '#2b3443', '#c63846', '#8992a0'];
    brush.fillStyle = '#152331';
    brush.fillRect(0, 0, 480, 132);
    for (let row = 0; row < 18; row++) {
      const top = 4 + row * 7;
      for (let seat = 0; seat < 80; seat++) {
        const left = seat * 6;
        if (seat % 40 < 3) {
          brush.fillStyle = '#667079';
          brush.fillRect(left, top, 6, 5);
        } else if (empty) {
          brush.fillStyle = '#26548a';
          brush.fillRect(left, top, 5, 6);
          brush.fillStyle = '#668cb6';
          brush.fillRect(left, top, 5, .8);
        } else {
          const head = top + random() * 3;
          brush.fillStyle = coats[Math.floor(random() * coats.length)];
          brush.fillRect(left + random(), head, 4.8, 6);
          brush.fillStyle = random() < .48 ? '#c39780' : '#594843';
          brush.fillRect(left + 1.4, head - 2.8, 2.6, 3);
        }
      }
    }
    brush.fillStyle = '#111826';
    brush.fillRect(0, 0, 480, 18);
    brush.fillStyle = empty ? '#264e83' : '#704255';
    brush.fillRect(0, 2, 480, 8);
    brush.fillStyle = '#efede998';
    brush.fillRect(0, 10, 480, 1);
    for (let left = 0; left < 480; left += 40) {
      brush.fillStyle = '#ffffee';
      brush.fillRect(left, 14, 5, 2);
    }
    for (const left of [92, 332]) {
      brush.fillStyle = '#717986';
      brush.fillRect(left, 71, 44, 28);
      brush.fillStyle = '#101627';
      brush.fillRect(left + 3, 73, 38, 26);
    }
  });
  return { grass, stand };
}

function boards(brush: Brush, start: Point, end: Point) {
  if (start[0] >= FRAME_WIDTH || end[0] <= 0 || end[0] - start[0] < 1) return;
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  brush.save();
  brush.transform((end[0] - start[0]) / length, (end[1] - start[1]) / length, 0, 1, ...start);
  brush.beginPath();
  brush.rect(0, -19, length, 19);
  brush.clip();
  brush.fillStyle = '#10182c';
  brush.fillRect(0, -19, length, 19);
  brush.font = 'italic 900 11px sans-serif';
  for (let left = 0; left < length; left += 260) {
    brush.fillStyle = '#caf482';
    brush.fillRect(left, -17, 130, 16);
    brush.fillStyle = '#10202e';
    brush.fillText('ARMCHAIR VAR', left + 14, -6);
    brush.fillStyle = '#edf5ff';
    brush.fillText('///   MAKE THE CALL', left + 138, -6);
  }
  brush.restore();
}

function net(brush: Brush, project: Project) {
  const back = GOAL + ALONG * 1.8;
  const post = 3.66 * ACROSS;
  const far = MID - post;
  const near = MID + post;
  const mesh = '#f2f8ff8c';
  for (let index = 0; index <= 22; index++) {
    const row = far + 2 * post * index / 22;
    path(brush, [project(GOAL, row, 2.44), project(back, row, 2.3), project(back, row)], mesh, .7);
  }
  for (let index = 0; index <= 8; index++) {
    const height = index * 2.3 / 8;
    path(brush, [project(GOAL, far, height), project(back, far, height), project(back, near, height), project(GOAL, near, height)], mesh, .8);
  }
  path(brush, [project(GOAL, far), project(GOAL, far, 2.44), project(GOAL, near, 2.44), project(GOAL, near)], '#fff', 3.4);
}

export function drawStadium(brush: Brush, project: Project, textures: ReturnType<typeof stadiumTextures>) {
  const far = FAR - 10;
  const edge = GOAL + 6 * ALONG;
  const backLeft = project(-edge, far);
  const backRight = project(edge, far);
  const frontLeft = project(-edge, NEAR + 15);
  const frontRight = project(edge, NEAR + 15);
  const mirrored = backLeft[0] > backRight[0];
  const farStart = mirrored ? backRight : backLeft;
  const farEnd = mirrored ? backLeft : backRight;
  const nearStart = mirrored ? frontRight : frontLeft;
  const nearEnd = mirrored ? frontLeft : frontRight;
  const corner = project(GOAL, FAR);
  brush.save();
  brush.translate(corner[0] % 480, corner[1] % 132);
  brush.fillStyle = textures.stand;
  brush.fillRect(-480, -132, FRAME_WIDTH + 960, FRAME_HEIGHT + 264);
  brush.restore();
  const shade = brush.createLinearGradient(0, 0, 0, 230);
  shade.addColorStop(0, '#07132599');
  shade.addColorStop(1, '#08142333');
  brush.fillStyle = shade;
  brush.fillRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
  boards(brush, farStart, farEnd);
  boards(brush, nearStart, farStart);
  boards(brush, farEnd, nearEnd);
  path(brush, [nearStart, nearEnd, [nearEnd[0], FRAME_HEIGHT], [nearStart[0], FRAME_HEIGHT]], '#303f45');
  brush.save();
  path(brush, [backLeft, backRight, frontRight, frontLeft], '#428038');
  brush.clip();
  for (let band = -10; band < 10; band++) {
    const start = band * GOAL / 10;
    const end = start + GOAL / 10;
    path(brush, [project(start, far), project(end, far), project(end, NEAR + 15), project(start, NEAR + 15)], band % 2 ? '#548d39' : '#649e40');
  }
  for (let band = 0; band < 10; band += 2) {
    const row = FAR + band * (NEAR - FAR) / 10;
    const next = row + (NEAR - FAR) / 10;
    path(brush, [project(-edge, row), project(edge, row), project(edge, next), project(-edge, next)], '#a2c47313');
  }
  const light = brush.createRadialGradient(555, 150, 55, 555, 150, 590);
  light.addColorStop(0, '#e1ec7e24');
  light.addColorStop(1, '#002a2875');
  brush.fillStyle = light;
  brush.fillRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
  brush.fillStyle = textures.grass;
  brush.fillRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
  brush.restore();

  const chalk = '#fdfff0d6';
  const area = (length: number, width: number) => {
    const start = GOAL - length * ALONG;
    const half = width * ACROSS / 2;
    path(brush, [project(GOAL, MID - half), project(start, MID - half), project(start, MID + half), project(GOAL, MID + half)], chalk, 2.1);
  };
  path(brush, [project(-GOAL, FAR), corner, project(GOAL, NEAR), project(-GOAL, NEAR), project(-GOAL, FAR)], chalk, 2.3);
  for (const side of [-1, 1]) {
    const inner = side * ALONG * 4;
    const outer = side * ALONG * 17;
    path(brush, [project(inner, NEAR + 22), project(inner, NEAR + 8), project(outer, NEAR + 8), project(outer, NEAR + 22)], '#eeeeeeaa', 2);
  }
  path(brush, [project(0, FAR), project(0, NEAR)], chalk, 2);
  area(16.5, 40.32);
  area(5.5, 18.32);
  for (const spot of [0, GOAL - 11 * ALONG]) {
    const arc = spot ? Math.acos(5.5 / 9.15) : Math.PI;
    const curve = Array.from({ length: 65 }, (_, index) => {
      const angle = (index / 32 - 1) * arc;
      return project(spot - 9.15 * ALONG * Math.cos(angle), MID + 9.15 * ACROSS * Math.sin(angle));
    });
    path(brush, curve, chalk, 2);
    brush.fillStyle = 'white';
    brush.beginPath();
    brush.ellipse(...project(spot, MID), 3.4, 1.7, 0, 0, 2 * Math.PI);
    brush.fill();
  }
  for (const row of [FAR, NEAR]) {
    const top = project(GOAL, row, 1.5);
    path(brush, [project(GOAL, row), top], chalk, 1.7);
    path(brush, [top, [top[0] + 9, top[1] + 3], [top[0], top[1] + 7]], '#ffb538');
  }
  net(brush, project);
}
