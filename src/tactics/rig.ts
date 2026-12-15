import { clamp, mix, position, radians, type Actor, type ArmPose, type Gesture, type Position } from './scene.ts';

const armPoses: Record<NonNullable<Gesture['freeArm']>, ArmPose> = {
  balance: [[-.07,.45,-.12],[-.02,.72,-.25]],
  brace: [[.12,.36,-.23],[.39,.28,-.1]],
  low: [[-.04,.24,-.31],[.06,.28,-.61]],
  guard: [[.08,.32,-.24],[.26,.16,-.04]],
  raised: [[.04,.46,.1],[.13,.56,.38]],
  trailing: [[-.2,.3,-.19],[-.29,.37,-.47]],
};

export function blend(from: Position, to: Position, progress: number): Position {
  return [mix(from[0], to[0], progress), mix(from[1], to[1], progress), mix(from[2], to[2], progress)];
}

function joint(start: Position, end: Position, direction: Position, length: number): Position {
  const centre = blend(start, end, .5);
  const delta = end.map((value, axis) => value - start[axis]);
  const span = Math.max(.001, Math.hypot(...delta));
  const dot = delta.reduce((sum, value, axis) => sum + value * direction[axis], 0) / (span * span);
  const normal = direction.map((value, axis) => value - dot * delta[axis]);
  const bend = Math.sqrt(Math.max(0, length * length - span * span / 4)) / Math.max(.1, Math.hypot(...normal));
  return [centre[0] + bend * normal[0], centre[1] + bend * normal[1], centre[2] + bend * normal[2]];
}

export function skeleton(person: Actor, time: number, grip?: Position) {
  const { gesture, team, start, mark, end } = person;
  const { target, at = 0, turn = 0, hold = 0, approach } = gesture;
  const [along, across] = position(person, time);
  const offset = time - at;
  const reach = clamp(1 - Math.max(0, (approach && time < at ? approach[0] - time : Math.abs(offset)) - hold) / .48);
  const weight = reach * reach * (3 - 2 * reach);
  const fallen = gesture.fall ? clamp((offset - hold) * 1.85) : 0;
  // A spill can start a turn well before the keeper launches after the ball.
  const recovery = gesture.stretch === 'dive' && approach ? clamp((time - approach[0]) / (at - approach[0])) : 1;
  const stretch = gesture.stretch ? Math.max(weight * recovery, fallen) * (gesture.stretch === 'dive' ? 1 : -1) : 0;
  const rotation = gesture.stretch === 'dive' && approach ? recovery : clamp(offset + .5);
  const angle = radians(person.facing + turn * rotation);
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const speed = clamp(Math.hypot(end[0]-start[0], end[1]-start[1]) / 6);
  const stride = time * (7.5 + speed * 3.2) + mark[0] * 1.8 + mark[1];
  const cycle = Math.sin(stride) * speed * (1 - fallen) * (1 - Math.abs(stretch));
  const rise = (gesture.lift ?? 0) * clamp(1 - (offset / .36) ** 2);
  const ready = team === 'keeper' && !gesture.part ? .12 : 0;
  const lowering = (gesture.drop ?? 0) * weight;
  const drop = gesture.stretch && gesture.fall && offset > 0
    ? mix(gesture.drop ?? 0, .7, fallen)
    : Math.max(ready, lowering, fallen * .7);
  const pitch = gesture.fall === 'back' ? -fallen : fallen;
  const bend = (gesture.lean ?? 0) * weight + pitch * .56 + ready + speed * .083 * (1 - weight);
  const hipHeight = Math.max(.18, .91 + Math.abs(cycle) * .04 - drop) + rise;
  const origin: Position = [along, across, 0];
  const move = (base: Position, forward: number, side: number, height: number): Position => [
    base[0] + forward * cosine - side * sine, base[1] + side * cosine + forward * sine, base[2] + height,
  ];
  const [contactAlong, contactAcross] = position(person, at);
  let relativeTarget: Position | undefined = target && [target[0] + along - contactAlong, target[1] + across - contactAcross, target[2]];
  if (approach && relativeTarget && time < at) {
    const [when, forward, lateral, height] = approach;
    const [entryAlong, entryAcross] = position(person, when);
    const entry: Position = [forward + along - entryAlong, lateral + across - entryAcross, height];
    relativeTarget = blend(entry, relativeTarget, clamp((time-when) / (at-when)));
  }
  const aim = (part: Gesture['part'], normal: Position) => relativeTarget && gesture.part === part ? blend(normal, relativeTarget, weight) : normal;
  const hip = move(origin, 0, 0, hipHeight);
  const torso = move(hip, .075 + bend, 0, .53 - Math.abs(bend) * .47 - fallen * .22);
  const shoulder = aim('chest', stretch ? blend(torso, move(hip, Math.sign(stretch) * .52, 0, .12), Math.abs(stretch)) : torso);
  const upright = move(shoulder, .035 + .23 * bend, 0, .24 - .12 * Math.abs(bend) - fallen * .07);
  const head = aim('head', stretch ? blend(upright, move(shoulder, Math.sign(stretch) * .2, 0, .13), Math.abs(stretch)) : upright);
  const nape = move(head, -.11, 0, -.03);
  const tuft = move(head, -.19 + .04 * cycle, .045 * Math.sin(stride), -.23);
  const hair = grip ? blend(tuft, grip, weight ** 4) : tuft;
  const facing = radians(person.facing + turn / 2);
  const activeSide = target && (target[1]-contactAcross)*Math.cos(facing) - (target[0]-contactAlong)*Math.sin(facing) < 0 ? -1 : 1;
  const limbs = [-1, 1].map(side => {
    const active = activeSide === side;
    const swing = cycle * side;
    const thigh = move(hip, 0, side * .095, 0);
    const plant = !active && gesture.part === 'boot' ? 1 - weight : 1;
    const step = Math.max(0, side * Math.cos(stride)) * .19 * speed * (1 - fallen) * plant;
    const feet = move(origin, .115 + .41 * swing - (gesture.stretch ? stretch * .76 : pitch * .64), side * (team === 'keeper' ? .28 : .14),
      .069 + rise + step + Math.max(0, stretch) * (hipHeight - rise - .17));
    let foot = active ? aim('boot', feet) : gesture.plant
      ? blend(feet, gesture.plant, clamp(1 - Math.abs(time) / .27)) : feet;
    if (active && gesture.part === 'knee' && relativeTarget) {
      const planted = move(relativeTarget, .025, .07 * side, -.43);
      planted[2] = Math.max(.069, planted[2]);
      foot = blend(feet, planted, weight);
    }
    const heel = move(foot, -.155, 0, .028);
    const kick = active && gesture.part === 'boot' ? weight : 0;
    const kneeJoint = joint(thigh, heel, [cosine, sine, .24 + 1.35 * kick], .433);
    const knee = active ? aim('knee', kneeJoint) : kneeJoint;
    knee[2] = Math.max(.067, knee[2]);
    const sleeve = move(shoulder, 0, side * .164, 0);
    const resting = move(shoulder, .135 - swing * .36 + ready, side * (team === 'keeper' ? .47 : .285), -.51 - swing * .125 + .105 * speed);
    resting[2] = Math.max(.08, resting[2]);
    let hand = gesture.part === 'hands' && relativeTarget ? blend(resting, move(relativeTarget, 0, .108 * side, 0), weight)
      : active ? aim('hand', resting) : resting;
    const elbowJoint = joint(sleeve, hand, [-cosine - .28 * side * sine, -sine + .28 * side * cosine, -.52], .317);
    let elbow = active ? aim('elbow', elbowJoint) : elbowJoint;
    if (active && gesture.part === 'elbow' && relativeTarget) {
      hand = blend(hand, move(relativeTarget, .22, -.175 * side, .13), weight);
    }
    const pose = gesture.arms?.[side === 1 ? 'right' : 'left'] ?? (!active && gesture.freeArm ? armPoses[gesture.freeArm] : undefined);
    if (pose) {
      const relative = ([forward, lateral, height]: Position) => move(shoulder, forward, side * lateral, height);
      elbow = blend(elbow, relative(pose[0]), weight);
      hand = blend(hand, relative(pose[1]), weight);
    }
    elbow[2] = Math.max(.046, elbow[2]);
    return { thigh, knee, heel, foot, sleeve, elbow, hand };
  });
  const activeHand = limbs[activeSide === 1 ? 1 : 0].hand;
  return { hip, shoulder, head, nape, hair, limbs, activeHand };
}

export function leadingEdge(person: Actor): Position {
  const { hip, head, shoulder, limbs } = skeleton(person, 0);
  const edges: Position[] = [];
  function edge([along, across, height]: Position, radius: number) {
    edges.push([along + radius, across, height]);
  }
  edge(head, .132);
  edge(shoulder, .169);
  edge(hip, .157);
  for (const { knee, foot, heel, thigh, sleeve } of limbs) {
    edge(sleeve, .083);
    edge(thigh, .095);
    edge(knee, .067);
    edge(heel, .06);
    edge(foot, .06);
  }
  return edges.reduce((first, second) => first[0] >= second[0] ? first : second);
}
