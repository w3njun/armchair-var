import type { Point } from '../game/challenges';
import { path, stadiumTextures } from '../game/stadium';
import { ballRadius, camera, clamp, flight, paintWidth, position, type Position, type Reconstruction, type Scene } from './scene';
import { blend, leadingEdge, skeleton } from './rig';
import type { Strip } from './kits';

type Brush = CanvasRenderingContext2D;
type Lens = ReturnType<typeof camera>;
type Surface = ReturnType<typeof stadiumTextures>;
const ink = '#101a2b';

function ellipse(brush: Brush, centre: Point, width: number, height: number, colour: string | CanvasGradient) {
  brush.beginPath();
  brush.ellipse(...centre, width, height, 0, 0, Math.PI * 2);
  brush.fillStyle = colour;
  brush.fill();
}

function pitch(brush: Brush, lens: Lens, [goal, middle]: Point, textures: Surface, wide: boolean, cutaway: boolean) {
  const at = (along: number, across: number, height = 0) => lens.screen([goal + along, middle + across, height]).point;
  brush.fillStyle = textures.stand;
  brush.fillRect(0, 0, 960, 540);
  brush.fillStyle = '#02132677';
  brush.fillRect(0, 0, 960, 540);
  brush.save();
  path(brush, [at(-64,-38), at(6,-38), at(6,38), at(-64,38)], '#14543c');
  brush.clip();
  for (let strip = -12; strip < 1; strip++) {
    const edge = strip * 5.5;
    path(brush, [at(edge,-34), at(Math.min(0,edge+5.5),-34), at(Math.min(0,edge+5.5),34), at(edge,34)], strip % 2 ? '#267b48' : '#338953');
  }
  for (let edge = -34; edge < 34; edge += 11.33) {
    path(brush, [at(-64,edge), at(0,edge), at(0,edge+5.66), at(-64,edge+5.66)], '#e3fcce0a');
  }
  const light = brush.createRadialGradient(470, 225, 60, 480, 270, 570);
  light.addColorStop(0, '#e6ff841c');
  light.addColorStop(1, '#03222c64');
  brush.fillStyle = light;
  brush.fillRect(0, 0, 960, 540);
  brush.fillStyle = textures.grass;
  brush.fillRect(0, 0, 960, 540);
  const chalk = '#faffeadb';
  const line = Math.max(1.8, paintWidth * lens.scale);
  for (const [length, half] of [[5.5, 9.16], [16.5, 20.16]]) {
    path(brush, [at(0,-half), at(-length,-half), at(-length,half), at(0,half)], chalk, line);
  }
  // The coordinates describe the outer edge of the pitch. Put the whole
  // stripe on the playing surface, even at a shallow angle to the line.
  path(brush, [at(-paintWidth,-34), at(0,-34), at(0,34), at(-paintWidth,34)], chalk);
  for (const sign of [-1, 1]) {
    const outer = sign * 34;
    const inner = sign * (34 - paintWidth);
    path(brush, [at(-64,outer), at(0,outer), at(0,inner), at(-64,inner)], chalk);
  }
  path(brush, [at(-52.5,-34), at(-52.5,34)], chalk, line);
  if (goal > 23) {
    path(brush, Array.from({ length: 81 }, (_, index) => {
      const angle = index * Math.PI / 40;
      return at(-52.5 + 9.15 * Math.cos(angle), 9.15 * Math.sin(angle));
    }), chalk, line);
    ellipse(brush, at(-52.5, 0), line, Math.max(1, line * lens.down), chalk);
  }
  for (const sign of [-1, 1]) {
    path(brush, Array.from({ length: 17 }, (_, index) => {
      const theta = index * Math.PI / 32;
      return at(-Math.sin(theta), sign * (34 - Math.cos(theta)));
    }), chalk, line);
    if (!wide) continue;
    const flag = at(0,sign*34,1.63);
    const pole = at(0,sign*34);
    if (pole[0] < -25 || pole[0] > 985 || pole[1] < 0 || pole[1] > 570) continue;
    path(brush, [pole,at(.68,sign*34.5)], '#05152761', line*.45);
    path(brush, [pole,flag], '#fff8c8', Math.max(2, line*.52));
    const length = Math.max(10,lens.scale*.46);
    path(brush, [flag,[flag[0]+length, flag[1]+length*.29],[flag[0],flag[1]+length*.72]], '#ffcd2f');
    path(brush, [flag,[flag[0]+length, flag[1]+length*.29],[flag[0],flag[1]+length*.3]], '#fc402a');
  }
  ellipse(brush, at(-11,0), line, Math.max(1, line * lens.down), chalk);
  path(brush, Array.from({ length: 41 }, (_, index) => {
    const angle = (index / 20 - 1) * Math.acos(5.5 / 9.15);
    return at(-11 - 9.15 * Math.cos(angle), 9.15 * Math.sin(angle));
  }), chalk, line);
  brush.restore();
  // Keep the upright and crossbar from masking the painted edge in the
  // dedicated side-on and top-down line cameras.
  if (cutaway) return;
  const post = -paintWidth / 2;
  const mesh = '#e9fbff70';
  for (let row = 0; row <= 24; row++) {
    const across = (row / 12 - 1) * 3.66;
    path(brush, [at(0,across,2.44), at(1.6,across,2.32), at(2,across)], mesh, 1);
  }
  for (let row = 0; row <= 9; row++) {
    const height = row / 9 * 2.32;
    const back = 2 - row / 9 * .4;
    path(brush, [at(0,-3.66,height), at(back,-3.66,height), at(back,3.66,height), at(0,3.66,height)], mesh, 1);
  }
  const edge = 3.66 + paintWidth / 2;
  const bar = 2.44 + paintWidth / 2;
  path(brush, [at(post,-edge), at(post,-edge,bar), at(post,edge,bar), at(post,edge)], '#f9ffff', Math.max(3, line));
}

function offsideMarkers(brush: Brush, lens: Lens, scene: Scene, sideOn: boolean) {
  const opponents = scene.actors.filter(person => person.team === 'defence' || person.team === 'keeper')
    .map(leadingEdge).sort((first, second) => second[0] - first[0]);
  if (sideOn) {
    const ball = flight(scene.ball, 0)!;
    const limit = Math.max(opponents[1][0], ball[0] + ballRadius);
    const x = lens.screen([limit, 0, 0]).point[0];
    const left = lens.screen([...scene.goal, 0]).point[0] < x;
    brush.save();
    brush.setLineDash([10, 9]);
    path(brush, [[x,0],[x,540]], '#101a2b9c', 5);
    path(brush, [[x,0],[x,540]], '#ffffffec', 2.5);
    brush.fillStyle = '#101a2bea';
    brush.fillRect(left ? 16 : 808, 16, 136, 48);
    brush.fillStyle = '#fff';
    brush.font = 'bold 30px system-ui';
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.fillText(left ? '← Goal' : 'Goal →', left ? 84 : 876, 40);
    brush.restore();
  }
  for (const [index, edge] of [opponents[1], leadingEdge(scene.actors[0])].entries()) {
    const colour = index ? '#d3ff75' : '#fff';
    const { point } = lens.screen(edge);
    const foot = lens.screen([edge[0], edge[1], 0]).point;
    if (Math.abs(foot[1] - point[1]) > 8) {
      path(brush, [point, foot], ink, 4);
      brush.setLineDash([4, 4]);
      path(brush, [point, foot], colour, 2.5);
      brush.setLineDash([]);
      ellipse(brush, foot, 5.5, 3.5, ink);
      ellipse(brush, foot, 4, 2, colour);
    }
    const radius = Math.min(6.5, Math.max(2.6, lens.scale * .12));
    if (lens.down > .97) {
      brush.beginPath();
      brush.arc(...point, radius + 10, 0, 2 * Math.PI);
      brush.strokeStyle = '#071324a6';
      brush.lineWidth = 4;
      brush.stroke();
      brush.strokeStyle = colour;
      brush.lineWidth = 2;
      brush.stroke();
    }
    ellipse(brush, point, radius + 1.6, radius + 1.6, ink);
    ellipse(brush, point, radius, radius, colour);
  }
}

function jersey(brush: Brush, top: Point, bottom: Point, width: number, strip: Strip) {
  const height = Math.max(width * .35, Math.hypot(bottom[0] - top[0], bottom[1] - top[1]));
  brush.save();
  brush.translate(...top);
  brush.rotate(Math.atan2(bottom[1] - top[1], bottom[0] - top[0]) - Math.PI / 2);
  brush.scale(width, height);
  brush.beginPath();
  brush.moveTo(-.53,.13);
  brush.quadraticCurveTo(-.46,-.15,0,-.135);
  brush.quadraticCurveTo(.46,-.15,.53,.13);
  brush.lineTo(.434,.8);
  brush.lineTo(.47,1);
  brush.quadraticCurveTo(0,1.08,-.47,1);
  brush.lineTo(-.434,.8);
  brush.closePath();
  brush.strokeStyle = '#091728a3';
  brush.lineWidth = 1.9 / width;
  brush.stroke();
  brush.clip();
  brush.fillStyle = strip.shirt;
  brush.fillRect(-.6,-.2,1.2,1.4);
  if (strip.stripe) {
    brush.fillStyle = strip.stripe;
    if (strip.pattern === 'halves') brush.fillRect(0,-.2,.6,1.4);
    else if (strip.pattern === 'diagonal') path(brush, [[-.6,.93],[.6,.04],[.6,1.2],[-.6,1.2]], strip.stripe);
    else if (strip.pattern === 'panel') brush.fillRect(-.12,-.2,.24,1.4);
    else if (strip.pattern === 'hoops') {
      for (let row = 0; row < 4; row++) brush.fillRect(-.6,.1 + row * .19,1.2,.094);
    } else if (strip.pattern === 'checks') {
      for (let row = 0; row < 6; row++) {
        for (let column = row % 2; column < 6; column += 2) brush.fillRect(-.6 + column * .2,-.14 + row * .2,.2,.2);
      }
    } else {
      for (const offset of [-.36,0,.36]) brush.fillRect(offset - .09,-.2,.18,1.4);
    }
  }
  const fabric = brush.createLinearGradient(-.52,0,.52,0);
  fabric.addColorStop(0,'#09132069');
  fabric.addColorStop(.26,'#ffffff21');
  fabric.addColorStop(.56,'#ffffff0a');
  fabric.addColorStop(1,'#0715316b');
  brush.fillStyle = fabric;
  brush.fillRect(-.6,-.2,1.2,1.4);
  path(brush, [[-.48,.85],[.18,.74],[-.42,.92]], '#08152723');
  path(brush, [[.49,.56],[-.05,.51],[.46,.63]], '#09122125');
  path(brush, [[-.5,.96],[0,.993],[.5,.96]], '#ffffff48', .025);
  path(brush, [[-.23,-.075],[0,.07],[.23,-.075]], '#10182d85', .057);
  brush.restore();
}

function hairLock(brush: Brush, root: Point, grip: Point, end: Point, size: number, colour: string) {
  const side = Math.sign(grip[0] - root[0]) || 1;
  const bend = size * .055;
  const middle = (root[0] + grip[0]) * .5;
  brush.save();
  brush.beginPath();
  brush.moveTo(root[0], root[1] - size * .085);
  brush.quadraticCurveTo(middle, grip[1] - bend, grip[0], grip[1] - bend);
  brush.bezierCurveTo(grip[0]+side*bend*2, grip[1], end[0]-side*bend, end[1]-bend, end[0], end[1]);
  brush.quadraticCurveTo(grip[0]-side*bend*1.3, end[1]-bend, grip[0]-side*bend, grip[1]+bend);
  brush.quadraticCurveTo(middle, grip[1]+bend*2.3, root[0], root[1]+size*.092);
  brush.closePath();
  brush.fillStyle = colour;
  brush.fill();
  brush.strokeStyle = '#0c102477';
  brush.lineWidth = Math.max(1, size*.009);
  brush.stroke();
  brush.clip();
  brush.strokeStyle = '#ffeed52e';
  for (const offset of [-.05, .03]) {
    brush.beginPath();
    brush.moveTo(root[0], root[1]+size*offset);
    brush.quadraticCurveTo(middle, grip[1]+size*offset, grip[0], grip[1]);
    brush.quadraticCurveTo(grip[0]-size*offset, end[1]-bend, end[0], end[1]);
    brush.stroke();
  }
  brush.restore();
}

function players(brush: Brush, lens: Lens, scene: Reconstruction, time: number, isolated: boolean) {
  const { screen } = lens;
  const parts: { depth: number; draw: () => void }[] = [];
  const people = isolated ? scene.actors : [...scene.actors, ...scene.support];
  function segment(start: Position, end: Position, diameter: number, colour: string, bias = 0) {
    const from = screen(start);
    const to = screen(end);
    const width = Math.max(1.35, (from.size + to.size) * .5 * diameter);
    const points = [from.point,to.point];
    parts.push({ depth:(from.range + to.range) / 2 - bias, draw() {
      path(brush, points, '#0b172070', width + 1.15);
      path(brush, points, colour, width);
      if (width < 5) return;
      brush.save();
      brush.translate(-width * .08, -width * .06);
      path(brush, points, '#ffffff1d', width * .67);
      brush.translate(width * .26, width * .24);
      path(brush, points, '#11163024', width * .46);
      brush.restore();
    } });
  }
  for (const [index, person] of people.entries()) {
    const ground = screen([...position(person, time), 0]);
    const scale = ground.size;
    if (ground.point[0] < -scale || ground.point[0] > 960 + scale || ground.point[1] < -scale || ground.point[1] > 540 + scale * 2.7) continue;
    const support = index >= scene.actors.length;
    const strip = scene.kits[person.team];
    const { pulledBy, shirtHeldBy } = person.gesture;
    const grip = pulledBy === undefined ? undefined : skeleton(scene.actors[pulledBy], time).activeHand;
    const { hip, shoulder, head, nape, hair, limbs } = skeleton(person, time, grip);
    const skin = support ? ['#bd8b69','#a87152','#cda982','#d2a282'][index % 4] : '#cda982';
    const boot = ['#121a2b','#ebf5fa','#ff9036','#101827'][index % 4];
    const shadow = screen([hip[0] + .22, hip[1] + .11, 0]).point;
    ellipse(brush, shadow, scale * .58, scale * .28 * lens.down + .8, '#06191d47');
    if (lens.down > .97 && scale < 45) {
      const radius = Math.max(7, scale * .31);
      ellipse(brush, ground.point, radius + 1, radius + 1, '#101a2bcc');
      ellipse(brush, ground.point, radius, radius, strip.shirt);
    }
    for (const { thigh, knee, heel, foot, sleeve, elbow, hand } of limbs) {
      const floor = screen([foot[0],foot[1],0]);
      ellipse(brush, floor.point, scale*.17, scale*.095*lens.down + .6, foot[2] < .15 ? '#021c2870' : '#0917212a');
      segment(thigh, knee, .133, skin);
      segment(thigh, blend(thigh, knee, .51), .184, strip.shorts, .035);
      segment(knee, heel, .098, skin);
      segment(blend(knee, heel, .2), heel, .11, strip.socks, .012);
      segment(blend(knee, heel, .21), blend(knee, heel, .26), .114, strip.socks, .023);
      segment(heel, foot, .116, boot, .022);
      segment(sleeve, elbow, .092, skin);
      segment(sleeve, blend(sleeve, elbow, .48), .154, strip.sleeves ?? strip.shirt, .042);
      segment(elbow, hand, .084, skin);
      const glove = person.team === 'keeper';
      segment(blend(elbow, hand, .91), hand, glove ? .143 : .105, glove ? '#f9fbf4' : skin, .033);
    }
    segment(hip, blend(hip, shoulder, .088), .305, strip.shorts);
    const collar = screen(shoulder);
    const waist = screen(blend(hip, shoulder, .135));
    const left = screen(limbs[0].sleeve).point;
    const right = screen(limbs[1].sleeve).point;
    const breadth = Math.hypot(left[0]-right[0], left[1]-right[1]);
    const width = Math.max(collar.size*.315, breadth + collar.size*.086);
    if (shirtHeldBy !== undefined) {
      const holder = scene.actors[shirtHeldBy];
      const { at = 0, approach, hold = 0 } = holder.gesture;
      const tension = clamp(1 - Math.max((approach?.[0] ?? at) - time, time - at - hold) / .12);
      if (tension) {
        const mid = blend(hip, shoulder, .5);
        const tip = screen(blend(mid, skeleton(holder, time).activeHand, tension));
        const top = screen(blend(hip, shoulder, .83)).point;
        const bottom = screen(blend(hip, shoulder, .18)).point;
        parts.push({ depth:(tip.range + collar.range) * .5, draw() {
          path(brush, [top, tip.point, bottom], strip.shirt);
          path(brush, [screen(mid).point, tip.point, bottom], '#08152731');
        } });
      }
    }
    parts.push({ depth:(collar.range+waist.range)*.5 - .048, draw:() => jersey(brush, collar.point, waist.point, width, strip) });
    segment(blend(shoulder, head, .13), blend(shoulder, head, .67), .134, skin, .04);
    const { point, size, range } = screen(head);
    const radius = size * .132;
    const back = screen(nape);
    const cap = ['#282730','#392f29','#212232','#48372d'][index % 4];
    if (grip) {
      const tip = screen([hair[0] + (hair[0]-head[0])*.24, hair[1] + (hair[1]-head[1])*.24, hair[2]-.17]);
      const lock = screen(hair);
      parts.push({ depth:lock.range + .046, draw:() => hairLock(brush, back.point, lock.point, tip.point, size, cap) });
    }
    parts.push({ depth:range - .045, draw() {
      const shade = brush.createRadialGradient(point[0] - radius*.32, point[1] - radius*.38, 0, ...point, radius*1.12);
      shade.addColorStop(0, '#edd4ab');
      shade.addColorStop(.6, skin);
      shade.addColorStop(1, '#875d48');
      ellipse(brush, point, radius+.7, radius*1.12+.7, ink);
      ellipse(brush, point, radius, radius*1.12, shade);
      const facing = clamp(.5 + (range - back.range) * 3.9 + lens.down * .42);
      brush.save();
      brush.translate(...point);
      brush.scale(radius, radius * 1.12);
      brush.beginPath();
      brush.arc(0,0,1,0,Math.PI*2);
      brush.clip();
      const side = (back.point[0] - point[0]) / radius;
      brush.rotate(-side * .77);
      const edge = -.56 + facing * 1.45;
      path(brush, [[-1.1,-1.1],[1.1,-1.1],[1.1,edge+.34],[.76,edge+.31],[.66,edge],[-.32,edge-.13],[-.72,edge-.02],[-1.1,edge+.33]], cap);
      ellipse(brush, [-.32,-.74], .48,.16,'#ffffff1d');
      brush.restore();
    } });
  }
  for (const part of parts.sort((first, second) => second.depth - first.depth)) part.draw();
}

function football(brush: Brush, centre: Point, radius: number, time: number, outline: boolean) {
  brush.save();
  brush.translate(...centre);
  if (outline) {
    brush.beginPath();
    brush.arc(0, 0, radius, 0, Math.PI * 2);
    brush.strokeStyle = ink;
    brush.lineWidth = 4;
    brush.stroke();
    brush.setLineDash([Math.max(2, radius * .24), Math.max(1, radius * .11)]);
    brush.strokeStyle = '#fff';
    brush.lineWidth = 2.5;
    brush.stroke();
    brush.restore();
    return;
  }
  ellipse(brush, [0,0], radius+1.25, radius+1.25, ink);
  const shade = brush.createRadialGradient(-radius*.3,-radius*.4,0,0,0,radius);
  shade.addColorStop(0,'#fff');
  shade.addColorStop(.72,'#f6f7ef');
  shade.addColorStop(1,'#afc3d2');
  ellipse(brush, [0,0], radius, radius, shade);
  brush.clip();
  brush.rotate(time*5);
  brush.scale(radius,radius);
  function panel(size: number, offset: number) {
    path(brush, Array.from({length:5}, (_, index): Point => {
      const angle = index * Math.PI * .4;
      return [offset + size * Math.cos(angle), size * Math.sin(angle)];
    }), ink);
  }
  panel(.36,0);
  for (let index = 0; index < 5; index++) {
    path(brush, [[.32,0],[.94,0]], '#465568', .038);
    panel(.3,1.02);
    brush.rotate(Math.PI*.4);
  }
  brush.restore();
}

interface ViewOptions {
  paused: boolean;
  isolated: boolean;
  outline: boolean;
}

export function draw(brush: Brush, textures: Surface, scene: Reconstruction, angle: number, time: number,
  { paused, isolated, outline }: ViewOptions) {
  const lens = camera(scene, angle, time);
  brush.setTransform(brush.canvas.width / 960, 0, 0, brush.canvas.height / 540, 0, 0);
  brush.lineJoin = brush.lineCap = 'round';
  const checkLine = scene.kind === 'goal-line' || scene.kind === 'boundary';
  pitch(brush, lens, scene.goal, textures, angle === 0, checkLine && angle !== 0);
  const ball = flight(scene.ball, time);
  if (ball) {
    const ground = lens.screen([ball[0], ball[1], 0]);
    ellipse(brush, ground.point, .14 * ground.size, .105 * lens.down * ground.size, '#041a2859');
  }
  players(brush, lens, scene, time, isolated);
  if (checkLine && angle === 1) {
    const [goal] = scene.goal;
    const across = scene.focus[1];
    brush.setLineDash([12, 8]);
    path(brush, [lens.screen([goal,across,0]).point, lens.screen([goal,across,3]).point], '#faffea', 2.5);
    brush.setLineDash([]);
  }
  if (ball) {
    const { point, size } = lens.screen(ball);
    const radius = Math.max(4, ballRadius * size);
    for (let sample = paused || outline ? 0 : 4; sample > 0; sample--) {
      const earlier = flight(scene.ball, time - sample * .018)!;
      ellipse(brush, lens.screen(earlier).point, radius*.8, radius*.8, '#ffffed30');
    }
    football(brush, point, radius, time, outline);
  }
  const atMoment = paused && Math.abs(time) < .001;
  if (atMoment && scene.kind === 'offside') {
    offsideMarkers(brush, lens, scene, angle === 1);
  } else if (atMoment && !scene.actors.some(person => person.team === 'referee' && scene.signal)) {
    const { point, size } = lens.screen(scene.focus);
    brush.beginPath();
    const radius = Math.max(23, size * .368);
    for (let step = 0; step < 4; step++) {
      const start = step * Math.PI / 2 + .42;
      brush.moveTo(point[0]+radius*Math.cos(start),point[1]+radius*Math.sin(start));
      brush.arc(...point, radius, start, start+.73);
    }
    brush.strokeStyle = '#071324a6';
    brush.lineWidth = 6;
    brush.stroke();
    brush.strokeStyle = '#d3ff75';
    brush.lineWidth = 3;
    brush.stroke();
  }
  if (scene.signal && time >= scene.signal[0]) {
    brush.font = 'bold 22px system-ui';
    brush.fillStyle = ink;
    brush.fillRect(18, 18, brush.measureText(scene.signal[1]).width + 32, 44);
    brush.fillStyle = '#fff';
    brush.fillText(scene.signal[1], 34, 48);
  }
}
