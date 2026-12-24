import type { Body } from "./body";
import { armWidth, hipX, shoulderX } from "./body";
import type { Quat, Vec } from "./math";
import {
  RAD, across, add, angleAround, back, clamp, combine, cross, dot, fromAxes, len, mix, mul, rotate, slerp, sub, turn, unit,
} from "./math";
import type { Arm, Hand, Leg, Pose, Spot, Touch } from "./pose";
import { LIMITS, legLift } from "./pose";

const X: Vec = [1, 0, 0];
const Y: Vec = [0, 1, 0];
const Z: Vec = [0, 0, 1];
export const HAND = 24;

/** An arm as turns inside the torso. Between two of these there is always a way. */
interface ArmState {
  /** Takes "hanging, elbow opens to the front" to where the upper arm is. */
  upper: Quat;
  bend: number;
  /** The hand inside the forearm. */
  hand: Quat;
  /** How much longer than it is. */
  stretch: number;
  shape: Hand;
}

export interface Limb {
  /** Shoulder, elbow, wrist, or hip, knee, ankle. */
  points: readonly [Vec, Vec, Vec];
  /** The way it bends, at the elbow or the knee. */
  hinge: Vec;
}
export interface ArmBones extends Limb {
  fingers: Vec;
  palm: Vec;
  thumb: Vec;
  shape: Hand;
  stretch: number;
  /** What the joints ended up at. */
  angles: { lift: number; toward: number; twist: number; bend: number };
}
export interface LegBones extends Limb {
  toes: Vec;
  sole: Vec;
}
export interface Bones {
  pelvis: { at: Vec; turn: Quat };
  torso: { at: Vec; turn: Quat };
  /** `at` is under the chin. */
  head: { at: Vec; turn: Quat };
  left: ArmBones;
  right: ArmBones;
  leftLeg: LegBones;
  rightLeg: LegBones;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => clamp(v, lo, hi);

// ── arms, inside the torso ──

function upperTurn(side: number, lift: number, toward: number, twist: number): Quat {
  const way: Vec = [Math.cos(toward * RAD) * side, 0, Math.sin(toward * RAD)];
  const swing = turn(cross([0, -1, 0], way), lift);
  return combine(turn(rotate(swing, [0, -1, 0]), side * twist), swing);
}
function upperAngles(side: number, q: Quat) {
  const along = rotate(q, [0, -1, 0]);
  const lift = Math.acos(clamp(-along[1], -1, 1)) / RAD;
  // Hanging or straight up it has no direction. Then the turn is all twist.
  const toward = Math.hypot(along[0], along[2]) < 1e-4 ? 0 : Math.atan2(along[2], along[0] * side) / RAD;
  const plain = upperTurn(side, lift, toward, 0);
  return { lift, toward, twist: side * angleAround(along, rotate(plain, Z), rotate(q, Z)) };
}
function limitUpper(side: number, q: Quat): Quat {
  const { lift, toward, twist } = upperAngles(side, q);
  const L = LIMITS.arm;
  const ok = [within(lift, L.lift), within(toward, L.toward), within(twist, L.twist)] as const;
  return Math.abs(ok[0] - lift) + Math.abs(ok[1] - toward) + Math.abs(ok[2] - twist) < 1e-6 ? q : upperTurn(side, ...ok);
}

/** The forearm's own axes: y back to the elbow, z where the thumb is when the hand is not rolled. */
function foreTurn(upper: Quat, bend: number): Quat {
  return combine(upper, turn(X, -bend));
}
function handTurn(side: number, roll: number, wrist: number, wristSide: number): Quat {
  // Rolled around the forearm, then toward the palm, which looks inward.
  return combine(combine(turn(Y, -side * roll), turn(Z, -side * wrist)), turn(X, wristSide));
}
function limitHand(side: number, q: Quat): Quat {
  const along = rotate(q, [0, -1, 0]);
  const thumb = rotate(q, Z);
  // The roll is what is left of the thumb around the forearm.
  const flat = unit(across(thumb, Y));
  const roll = within(-side * angleAround(Y, Z, flat), LIMITS.arm.roll);
  const inside = rotate(back(turn(Y, -side * roll)), along);
  const wristSide = within(Math.asin(clamp(-inside[2], -1, 1)) / RAD, LIMITS.arm.wristSide);
  const wrist = within(Math.atan2(-inside[0] * side, -inside[1]) / RAD, LIMITS.arm.wrist);
  return handTurn(side, roll, wrist, wristSide);
}

/** Where the shoulder is, inside the torso. */
const shoulderOf = (body: Body, side: number): Vec => [side * shoulderX(body, side), body.torso - armWidth(body, side)[0] / 2, 0];

/** An arm that hangs goes around a wide waist, not through it. */
function clearOf(body: Body, side: number, lift: number, toward: number): readonly [number, number] {
  const need = Math.max(body.waist, body.hips) + armWidth(body, side)[1] / 2 - 3 - shoulderX(body, side);
  if (need <= 0 || lift > 80) return [lift, toward];
  const least = Math.asin(Math.min(0.9, need / (body.upperArm + body.foreArm * 0.3))) / RAD;
  const out = Math.max(lift * Math.cos(toward * RAD), least);
  const front = lift * Math.sin(toward * RAD);
  return [Math.hypot(out, front), Math.atan2(front, out) / RAD];
}

function plainArm(side: number, body: Body, arm: Arm): ArmState {
  const L = LIMITS.arm;
  const [lift, toward] = clearOf(body, side, arm.lift ?? 6, arm.toward ?? 20);
  return {
    bend: within(arm.bend ?? 8, L.bend),
    hand: handTurn(side, within(arm.roll ?? 15, L.roll), within(arm.wrist ?? 5, L.wrist), 0),
    shape: arm.hand ?? "relaxed",
    stretch: 1,
    upper: upperTurn(side, within(lift, L.lift), within(toward, L.toward), within(arm.twist ?? 0, L.twist)),
  };
}

/**
 * The arm that brings the fingertips to `tip`. The elbow can be anywhere on a
 * circle; it goes where a person would have it: low, a little out, inside the
 * limits. What is too far is reached with a longer forearm.
 */
function reachArm(side: number, body: Body, tip: Vec, touch: Touch, shape: Hand, head: { at: Vec; turn: Quat }): ArmState {
  const from = shoulderOf(body, side);
  const handLength = HAND * body.hand * (shape === "fist" ? 0.6 : 1);
  let fingers = unit(touch.fingers);
  let best: ArmState | null = null;
  for (let round = 0; round < 4; round += 1) {
    const wrist = sub(tip, mul(fingers, handLength));
    const way = sub(wrist, from);
    const far = Math.max(len(way), 1);
    const a = body.upperArm;
    // Not quite straight: a straight arm has no elbow.
    // Across the chest needs a forearm that is longer than half the shoulders.
    const isAcross = touch.at === (side > 0 ? "rightArm" : "leftArm");
    let b = isAcross ? Math.max(body.foreArm, shoulderX(body, side) * 1.45) : body.foreArm;
    if (far > (a + b) * 0.985) b = far / 0.985 - a;
    if (far < Math.abs(a - b) * 1.05) b = Math.abs(a - far * 0.95);
    const d = unit(way);
    const x = (far * far + a * a - b * b) / (2 * far);
    const r = Math.sqrt(Math.max(0, a * a - x * x));
    const down = unit(across(Math.abs(d[1]) > 0.98 ? [side * 0.3, 0, -1] : [0, -1, 0], d));
    const aside = cross(d, down);
    const at = (deg: number) => {
      const elbow = add(add(from, mul(d, x)), add(mul(down, r * Math.cos(deg * RAD)), mul(aside, r * Math.sin(deg * RAD))));
      const along = unit(sub(elbow, from));
      const fore = unit(sub(wrist, elbow));
      const open = unit(across(fore, along));
      const upper = fromAxes(cross(mul(along, -1), open), mul(along, -1), open);
      const g = upperAngles(side, upper);
      const L = LIMITS.arm;
      const over = Math.abs(g.lift - within(g.lift, L.lift)) + Math.abs(g.toward - within(g.toward, L.toward)) * Math.min(1, Math.sin(g.lift * RAD) * 2) + Math.abs(g.twist - within(g.twist, L.twist));
      // Low is good, inside the body or the head is bad.
      const inTorso = Math.max(0, 1 - Math.hypot(elbow[0] / (body.shoulders + 6), elbow[2] / (body.depth + 6))) * (elbow[1] < body.torso ? 1 : 0);
      const h = rotate(back(head.turn), sub(elbow, head.at));
      const inHead = Math.max(0, 1 - Math.hypot(h[0] / (body.head.width / 2), (h[1] - body.head.height / 2) / (body.head.height / 2), h[2] / (body.head.depth / 2)));
      return { cost: over * 3 + (elbow[1] - from[1]) / a * 14 - (elbow[0] * side - from[0] * side) / a * 9 + inTorso * 160 + inHead * 160, elbow, fore, upper };
    };
    let deg = 0;
    let cost = Infinity;
    for (let i = -180; i < 180; i += 10) {
      const c = at(i).cost;
      if (c < cost) [cost, deg] = [c, i];
    }
    // Between the steps, or a slow move would shake.
    let lo = deg - 10;
    let hi = deg + 10;
    for (let i = 0; i < 26; i += 1) {
      const m1 = lo + (hi - lo) / 3;
      const m2 = hi - (hi - lo) / 3;
      if (at(m1).cost < at(m2).cost) hi = m2;
      else lo = m1;
    }
    const found = at((lo + hi) / 2);
    const upper = limitUpper(side, found.upper);
    const bend = within(Math.acos(clamp(dot(found.fore, unit(sub(found.elbow, from))), -1, 1)) / RAD, LIMITS.arm.bend);
    const fore = foreTurn(upper, bend);
    const y = mul(unit(touch.fingers), -1);
    const inward = unit(across(touch.palm, y));
    // The palm looks along -side * x, the thumb along z.
    const xAxis = mul(inward, -side);
    const wanted = fromAxes(xAxis, y, cross(xAxis, y));
    const hand = limitHand(side, combine(back(fore), wanted));
    fingers = rotate(combine(fore, hand), [0, -1, 0]);
    best = { bend, hand, shape, stretch: b / body.foreArm, upper };
  }
  return best!;
}

function mixArm(side: number, a: ArmState, b: ArmState, p: number): ArmState {
  // Longer only at the end of the way, and shorter at its start: a long arm
  // that is still on its way would sweep across the whole picture.
  const q = clamp(p, 0, 1);
  const late = b.stretch >= a.stretch ? q ** 3 : 1 - (1 - q) ** 3;
  return {
    bend: mix(a.bend, b.bend, p),
    hand: limitHand(side, slerp(a.hand, b.hand, p)),
    shape: p < 0.5 ? a.shape : b.shape,
    stretch: mix(a.stretch, b.stretch, late),
    upper: limitUpper(side, slerp(a.upper, b.upper, p)),
  };
}

// ── the whole figure ──

/** Some poses, and how one of anything is made out of what each of them has. */
export interface Blend {
  poses: readonly Pose[];
  join: <T>(each: readonly T[], two: (a: T, b: T, p: number) => T) => T;
}
export const only = (pose: Pose): Blend => ({ join: ([x]) => x!, poses: [pose] });
export function between(a: Blend, b: Blend, p: number): Blend {
  if (p <= 0) return a;
  if (p >= 1) return b;
  const n = a.poses.length;
  return { join: (each, two) => two(a.join(each.slice(0, n), two), b.join(each.slice(n), two), p), poses: [...a.poses, ...b.poses] };
}
/** On a curve through four poses, between the second and the third, without a stop at either (Catmull-Rom). */
export const through = (poses: readonly [Pose, Pose, Pose, Pose], [t0, t1, t2, t3]: readonly [number, number, number, number], t: number): Blend => ({
  join: ([a, b, c, d], two) => {
    const part = (from: number, to: number) => (t - from) / (to - from);
    const [ab, bc, cd] = [two(a!, b!, part(t0, t1)), two(b!, c!, part(t1, t2)), two(c!, d!, part(t2, t3))];
    return two(two(ab, bc, part(t0, t2)), two(bc, cd, part(t1, t3)), part(t1, t2));
  },
  poses,
});
const numberOf = ({ poses, join }: Blend, get: (pose: Pose) => number | undefined, rest = 0) => join(poses.map((x) => get(x) ?? rest), mix);

/** One pose that is close to a blend. What touches something still does, if the nearest pose does. */
export function poseOf(blend: Blend): Pose {
  if (blend.poses.length === 1) return blend.poses[0]!;
  const num = (get: (pose: Pose) => number | undefined, rest = 0) => Math.round(numberOf(blend, get, rest) * 10) / 10;
  const nearest = blend.join<Pose>(blend.poses, (a, b, p) => (p < 0.5 ? a : b));
  const swing = (get: (pose: Pose) => { lift?: number; toward?: number } | undefined, lift: number, toward: number) => {
    const [out, front] = [Math.cos, Math.sin].map((f) => numberOf(blend, (x) => (get(x)?.lift ?? lift) * f((get(x)?.toward ?? toward) * RAD))) as [number, number];
    return { lift: Math.round(Math.hypot(out, front) * 10) / 10, toward: Math.round((Math.atan2(front, out) / RAD) * 10) / 10 };
  };
  const arm = (side: "left" | "right"): Arm => ({
    ...swing((x) => x[side], 6, 20),
    bend: num((x) => x[side]?.bend, 8), hand: nearest[side]?.hand ?? "relaxed", roll: num((x) => x[side]?.roll, 15),
    twist: num((x) => x[side]?.twist), wrist: num((x) => x[side]?.wrist, 5),
    ...(nearest[side]?.touch ? { touch: nearest[side].touch } : {}),
  });
  const leg = (side: "leftLeg" | "rightLeg"): Leg => ({
    ...swing((x) => x[side], 3, 0), bend: num((x) => x[side]?.bend), foot: num((x) => x[side]?.foot), twist: num((x) => x[side]?.twist),
  });
  return {
    facing: num((x) => x.facing),
    head: { nod: num((x) => x.head?.nod), tilt: num((x) => x.head?.tilt), turn: num((x) => x.head?.turn) },
    left: arm("left"), leftLeg: leg("leftLeg"),
    lift: Math.max(0, Math.round(numberOf(blend, (x) => x.lift) * 100) / 100),
    right: arm("right"), rightLeg: leg("rightLeg"),
    torso: { lean: num((x) => x.torso?.lean), side: num((x) => x.torso?.side), turn: num((x) => x.torso?.turn) },
  };
}

/** The figure between two poses. `p` 0 is the first, 1 the second. */
export const solve = (body: Body, a: Pose, b: Pose = a, p = 0): Bones => solveBlend(body, between(only(a), only(b), p));

export function solveBlend(body: Body, blend: Blend): Bones {
  const num = (get: (pose: Pose) => number | undefined, rest = 0) => numberOf(blend, get, rest);
  const L = LIMITS;
  const { at, legs, pelvisTurn } = stand(body, blend);
  const torsoTurn = combine(
    combine(pelvisTurn, turn(Y, within(num((x) => x.torso?.turn), L.torso.turn))),
    combine(turn(X, within(num((x) => x.torso?.lean), L.torso.lean)), turn(Z, -within(num((x) => x.torso?.side), L.torso.side)))
  );
  const headInTorso = {
    at: [0, body.torso + body.neck, 0] as Vec,
    turn: combine(
      combine(turn(Y, within(num((x) => x.head?.turn), L.head.turn)), turn(X, within(num((x) => x.head?.nod), L.head.nod))),
      turn(Z, -within(num((x) => x.head?.tilt), L.head.tilt))
    ),
  };

  const armState = (side: number, pose: Pose): ArmState => {
    const arm = (side > 0 ? pose.left : pose.right) ?? {};
    if (!arm.touch) return plainArm(side, body, arm);
    const tip = add(spotOf(arm.touch.at, body, headInTorso), arm.touch.offset ?? [0, 0, 0]);
    return reachArm(side, body, tip, arm.touch, arm.hand ?? "relaxed", headInTorso);
  };

  const lower = (leg: LegBones): LegBones => ({ ...leg, points: leg.points.map((v) => add(v, at)) as unknown as LegBones["points"] });

  const arm = (side: number): ArmBones => {
    const s = blend.join(blend.poses.map((pose) => armState(side, pose)), (a, b, p) => mixArm(side, a, b, p));
    const shoulder = shoulderOf(body, side);
    const fore = foreTurn(s.upper, s.bend);
    const elbow = add(shoulder, mul(rotate(s.upper, [0, -1, 0]), body.upperArm));
    const wrist = add(elbow, mul(rotate(fore, [0, -1, 0]), body.foreArm * s.stretch));
    const hand = combine(fore, s.hand);
    const out = (v: Vec) => add(at, rotate(torsoTurn, v));
    const way = (v: Vec) => rotate(torsoTurn, rotate(hand, v));
    return {
      angles: { ...upperAngles(side, s.upper), bend: s.bend },
      fingers: way([0, -1, 0]),
      hinge: rotate(torsoTurn, rotate(s.upper, Z)),
      palm: way([-side, 0, 0]),
      points: [out(shoulder), out(elbow), out(wrist)],
      shape: s.shape,
      stretch: s.stretch,
      thumb: way(Z),
    };
  };
  return {
    head: { at: add(at, rotate(torsoTurn, headInTorso.at)), turn: combine(torsoTurn, headInTorso.turn) },
    left: arm(1),
    leftLeg: lower(legs[0]),
    pelvis: { at, turn: pelvisTurn },
    right: arm(-1),
    rightLeg: lower(legs[1]),
    torso: { at, turn: torsoTurn },
  };
}

function spotOf(spot: Spot, body: Body, head: { at: Vec; turn: Quat }): Vec {
  const { width, height, depth } = body.head;
  const onHead = (v: Vec) => add(head.at, rotate(head.turn, v));
  switch (spot) {
    case "nose": return onHead([0, height * 0.34, depth * 0.56]);
    case "chin": return onHead([width * 0.05, height * 0.04, depth * 0.42]);
    case "chest": return [0, body.torso * 0.7, body.depth];
    case "belly": return [0, body.torso * 0.35, body.depth + body.belly];
    case "leftArm": return [shoulderX(body, 1), body.torso - body.upperArm * 0.95, body.depth + body.belly * 0.5];
    case "rightArm": return [-shoulderX(body, -1), body.torso - body.upperArm * 0.95, body.depth + body.belly * 0.5];
  }
}

/** The legs with the pelvis at 0, and `at`: where the pelvis is, because the feet decide how high the rest is. */
function stand(body: Body, blend: Blend) {
  const pelvisTurn = turn(Y, numberOf(blend, (x) => x.facing));
  const leg = (side: number) => legBones(side, body, pelvisTurn, [0, 0, 0], legAt(side, blend));
  const legs = [leg(1), leg(-1)] as const;
  const low = Math.min(...legs.flatMap((l) => solePoints(body, l).map((v) => v[1])));
  const lift = Math.max(0, numberOf(blend, (x) => x.lift)) * (body.thigh + body.shin);
  return { at: [0, lift - low, 0] as Vec, legs, lift, pelvisTurn };
}
/** Under the heel and under the ball of the foot. */
const solePoints = (body: Body, { points, sole, toes }: LegBones): [Vec, Vec] => {
  const under = (along: number) => add(points[2], mul(add(mul(toes, along), mul(sole, 7)), body.foot));
  return [under(-7), under(16)];
};
/** What can touch the ground, seen from the pelvis, and if the figure is in the air. */
export function feet(body: Body, blend: Blend): { soles: Vec[]; isInAir: boolean } {
  const { legs, lift } = stand(body, blend);
  return { isInAir: lift > 0.5, soles: legs.flatMap((l) => solePoints(body, l)) };
}

function legAt(side: number, { poses, join }: Blend): Required<Leg> {
  const legs = poses.map((pose) => (side > 0 ? pose.leftLeg : pose.rightLeg) ?? {});
  const one = (key: keyof Leg, rest: number) => join(legs.map((l) => l[key] ?? rest), mix);
  // Out and front, not the way and how far: from the front to the back a leg
  // goes under the body, and not around it.
  const [out, front] = [Math.cos, Math.sin].map((f) => join(legs.map((l) => (l.lift ?? 3) * f((l.toward ?? 0) * RAD)), mix)) as [number, number];
  const toward = clamp(Math.atan2(front, out) / RAD, -90, 120);
  return {
    bend: within(one("bend", 0), LIMITS.leg.bend),
    foot: one("foot", 0),
    lift: clamp(Math.hypot(out, front), 0, legLift(toward)),
    toward,
    twist: within(one("twist", 0), LIMITS.leg.twist),
  };
}

function legBones(side: number, body: Body, pelvis: Quat, at: Vec, leg: Required<Leg>): LegBones {
  const upper = combine(pelvis, upperTurn(side, leg.lift, leg.toward, leg.twist));
  const lower = combine(upper, turn(X, leg.bend));
  const hip = add(at, rotate(pelvis, [side * hipX(body, side), 0, 0]));
  const knee = add(hip, mul(rotate(upper, [0, -1, 0]), body.thigh));
  const ankle = add(knee, mul(rotate(lower, [0, -1, 0]), body.shin));
  // The foot stays level as far as the ankle lets it.
  const straight = rotate(lower, Z);
  const pitch = within(clamp(Math.asin(clamp(straight[1], -1, 1)) / RAD, -40, 30) - leg.foot, LIMITS.leg.ankle);
  const toes = rotate(combine(lower, turn(X, pitch)), Z);
  return { hinge: mul(rotate(upper, Z), -1), points: [hip, knee, ankle], sole: rotate(combine(lower, turn(X, pitch)), [0, -1, 0]), toes };
}
