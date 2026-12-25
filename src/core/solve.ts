import type { Body } from "./body";
import { armWidth, deskHeight, hipX, legWidth, seatHeight, seatPad, shoulderX, tallOf } from "./body";
import type { Quat, Vec } from "./math";
import {
  NO_TURN, RAD, across, add, angleAround, back, clamp, combine, cross, dot, fromAxes, len, mix, mixVec, mul, rotate, slerp, sub, turn, unit,
} from "./math";
import type { Arm, Hand, HoldSpot, Leg, Pose, Spot, Touch, Wings } from "./pose";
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
  /** How much longer the forearm is than it is. */
  stretch: number;
  /** How much longer all of the arm is. */
  long: number;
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
  long: number;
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
  wings?: Required<Wings>;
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
const shoulderOf = (body: Body, side: number): Vec => [side * shoulderX(body, side), body.torso * (body.isNatural ? 0.94 : 1) - armWidth(body, side)[0] / 2, 0];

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
    long: mix(1, pastHead(body, side), clamp(arm.reach ?? 0, 0, 1)),
    shape: arm.hand ?? "relaxed",
    stretch: 1,
    upper: upperTurn(side, within(lift, L.lift), within(toward, L.toward), within(arm.twist ?? 0, L.twist)),
  };
}

/** How much longer an arm has to be to get past the head: 1 for most, 3 under a very large head. */
function pastHead(body: Body, side: number): number {
  const way = body.torso + body.neck + body.head.height - shoulderOf(body, side)[1] + body.head.height * 0.05;
  return Math.max(1, (way - HAND * body.hand * 0.9) / (body.upperArm + body.foreArm));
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
    best = { bend, hand, long: 1, shape, stretch: b / body.foreArm, upper };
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
    long: Math.max(1, mix(a.long, b.long, p)),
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
/**
 * Between the second and the third of four, out of one with a part of the way from
 * its neighbours, and into the other in the same way. A part of 0 stops there.
 */
export function bezier(four: readonly [Blend, Blend, Blend, Blend], out: number, into: number, p: number): Blend {
  const starts = four.map((_, i) => four.slice(0, i).reduce((n, b) => n + b.poses.length, 0));
  return {
    join: (each, two) => {
      const [a, b, c, d] = four.map((x, i) => x.join(each.slice(starts[i], starts[i]! + x.poses.length), two)) as [(typeof each)[0], (typeof each)[0], (typeof each)[0], (typeof each)[0]];
      // `at` and k times the way from `from` to `to`.
      const pushed = (from: typeof a, at: typeof a, to: typeof a, k: number) => (k ? two(two(from, at, 1 / (1 - k)), to, k) : at);
      const [x, y] = [pushed(a, b, c, out), pushed(d, c, b, into)];
      const [bx, xy, yc] = [two(b, x, p), two(x, y, p), two(y, c, p)];
      return two(two(bx, xy, p), two(xy, yc, p), p);
    },
    poses: four.flatMap((x) => x.poses),
  };
}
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
  const reach = (side: "left" | "right" | "leftLeg" | "rightLeg") => blend.poses.some((x) => x[side]?.reach) ? { reach: clamp(Math.round(numberOf(blend, (x) => x[side]?.reach) * 100) / 100, 0, 1) } : {};
  const arm = (side: "left" | "right"): Arm => ({
    ...swing((x) => x[side], 6, 20),
    bend: num((x) => x[side]?.bend, 8), hand: nearest[side]?.hand ?? "relaxed", roll: num((x) => x[side]?.roll, 15),
    twist: num((x) => x[side]?.twist), wrist: num((x) => x[side]?.wrist, 5),
    ...reach(side),
    ...(nearest[side]?.touch ? { touch: nearest[side].touch } : {}),
  });
  const leg = (side: "leftLeg" | "rightLeg"): Leg => ({
    ...swing((x) => x[side], 3, 0), bend: num((x) => x[side]?.bend), foot: num((x) => x[side]?.foot), twist: num((x) => x[side]?.twist), ...reach(side),
  });
  return {
    facing: num((x) => x.facing),
    head: { nod: num((x) => x.head?.nod), tilt: num((x) => x.head?.tilt), turn: num((x) => x.head?.turn) },
    left: arm("left"), leftLeg: leg("leftLeg"),
    lift: Math.max(0, Math.round(numberOf(blend, (x) => x.lift) * 100) / 100),
    ...extras(blend),
    right: arm("right"), rightLeg: leg("rightLeg"),
    torso: { lean: num((x) => x.torso?.lean), side: num((x) => x.torso?.side), turn: num((x) => x.torso?.turn) },
  };
}

/** What most poses do not have, so it is only there if one of them has it. */
function extras(blend: Blend): Pose {
  const has = (key: keyof Pose) => blend.poses.some((x) => x[key] !== undefined);
  const num = (get: (pose: Pose) => number | undefined, digits = 10) => Math.round(numberOf(blend, get) * digits) / digits;
  // Part of the way into the air or onto a chair is a height too, but only the nearest pose knows which.
  const nearest = blend.join<Pose>(blend.poses, (a, b, p) => (p < 0.5 ? a : b));
  return {
    ...(nearest.fly !== undefined ? { fly: blend.poses.every((x) => x.fly !== undefined) ? num((x) => x.fly, 100) : nearest.fly } : {}),
    ...(nearest.seat !== undefined ? { seat: nearest.seat } : {}),
    ...(nearest.hang !== undefined ? { hang: nearest.hang } : {}),
    ...(has("go") ? { go: { front: num((x) => x.go?.front, 100), left: num((x) => x.go?.left, 100) } } : {}),
    ...(has("whole") ? { whole: { ...(blend.poses.some((x) => x.whole?.rest) ? { rest: num((x) => x.whole?.rest, 100) } : {}), side: num((x) => x.whole?.side), spin: num((x) => x.whole?.spin), tip: num((x) => x.whole?.tip) } } : {}),
    ...(has("wings") ? { wings: { flap: num((x) => x.wings?.flap), open: clamp(num((x) => x.wings?.open, 100), 0, 1), raise: num((x) => x.wings?.raise) } } : {}),
  };
}

/** The figure between two poses. `p` 0 is the first, 1 the second. */
export const solve = (body: Body, a: Pose, b: Pose = a, p = 0): Bones => solveBlend(body, between(only(a), only(b), p));

/** Somebody else: where the parts to hold are, seen from the ground under the hips of who holds. */
export type Other = (at: HoldSpot) => Place;

export function solveBlend(body: Body, blend: Blend, other?: Other): Bones {
  const trunk = trunkOf(body, blend);
  const at: Vec = [0, heightOf(body, blend, trunk), 0];
  const up = <T extends { at: Vec }>(part: T): T => ({ ...part, at: add(part.at, at) });
  const lower = (leg: LegBones): LegBones => ({ ...leg, points: leg.points.map((v) => add(v, at)) as unknown as LegBones["points"] });
  const arm = (side: number): ArmBones => {
    const bones = armOf(body, blend, trunk, side, other && ((spot) => {
      const place = other(spot);
      return { at: sub(place.at, at), turn: place.turn };
    }));
    return { ...bones, points: bones.points.map((v) => add(v, at)) as unknown as ArmBones["points"] };
  };
  const wing = (key: keyof Wings) => numberOf(blend, (x) => x.wings?.[key]);
  return {
    head: up(trunk.head), left: arm(1), leftLeg: lower(trunk.leftLeg), pelvis: up(trunk.pelvis), right: arm(-1), rightLeg: lower(trunk.rightLeg), torso: up(trunk.torso),
    ...(blend.poses.some((x) => x.wings) ? { wings: { flap: wing("flap"), open: clamp(wing("open"), 0, 1), raise: wing("raise") } } : {}),
  };
}

/** All but the arms, with the hips at 0. */
type Trunk = Omit<Bones, "left" | "right" | "wings"> & { headInTorso: { at: Vec; turn: Quat } };
function trunkOf(body: Body, blend: Blend): Trunk {
  const plain = trunkAt(body, blend, NO_TURN);
  const rest = clamp(numberOf(blend, (x) => x.whole?.rest), 0, 1);
  const along = rotate(plain.pelvis.turn, Y);
  if (rest === 0 || Math.hypot(along[0], along[2]) < 0.05) return plain;
  // Down at one end and up at the other, until both are as low.
  const axis = cross(Y, unit([along[0], 0, along[2]]));
  let [lean, before, step] = [0, 0, 8];
  const highEnd = (deg: number) => {
    const all = supports(body, blend, trunkAt(body, blend, turn(axis, deg)));
    const low = (end: Support["end"]) => Math.min(...all.filter((s) => s.end === end).map((s) => s.at[1]));
    return low("top") - low("feet");
  };
  let [high, highBefore] = [highEnd(0), 0];
  for (let i = 0; i < 8 && Math.abs(high) > 0.05; i += 1) {
    if (i > 0 && Math.abs(high - highBefore) > 1e-6) step = clamp((-high * (lean - before)) / (high - highBefore), -40, 40);
    else step = high > 0 ? 8 : -8;
    [before, highBefore] = [lean, high];
    lean = clamp(lean + step, -80, 80);
    high = highEnd(lean);
  }
  return trunkAt(body, blend, turn(axis, lean * rest));
}
function trunkAt(body: Body, blend: Blend, lean: Quat): Trunk {
  const num = (get: (pose: Pose) => number | undefined, rest = 0) => numberOf(blend, get, rest);
  const L = LIMITS;
  const own = combine(turn(Y, num((x) => x.facing)), combine(combine(turn(X, num((x) => x.whole?.tip)), turn(Z, -num((x) => x.whole?.side))), turn(Y, num((x) => x.whole?.spin))));
  const pelvisTurn = lean === NO_TURN ? own : combine(lean, own);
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
  const leg = (side: number) => legBones(side, body, pelvisTurn, [0, 0, 0], legAt(side, blend));
  return {
    head: { at: rotate(torsoTurn, headInTorso.at), turn: combine(torsoTurn, headInTorso.turn) }, headInTorso,
    leftLeg: leg(1), pelvis: { at: [0, 0, 0], turn: pelvisTurn }, rightLeg: leg(-1), torso: { at: [0, 0, 0], turn: torsoTurn },
  };
}

const ON_HEAD: readonly Spot[] = ["nose", "mouth", "eyes", "crown", "leftEar", "rightEar", "chin"];
export type Place = { at: Vec; turn: Quat };
const isSame = (a: Place, b: Place) => a.at.every((v, i) => v === b.at[i]) && a.turn.every((v, i) => v === b.turn[i]);
// An arm that touches something takes long to work out, and between two frames often nothing it depends on changes.
const reached = new WeakMap<Arm, { body: Body; pose: Pose; side: number; head: Place; state: ArmState }>();
function armOf(body: Body, blend: Blend, { headInTorso, torso }: Trunk, side: number, other?: Other): ArmBones {
  const inTorso = back(torso.turn);
  /** The hand on somebody else. Both move, so it is worked out for where they are now, and never kept. */
  const held = (arms: readonly Arm[], join: Blend["join"]): ArmState => {
    const ways = arms.map(({ hold }) => {
      const { at, turn: turned } = other!(hold!.at);
      const out = (v: Vec) => rotate(turned, v);
      return { fingers: out(hold!.fingers), palm: out(hold!.palm), tip: add(at, out(mul(hold!.offset ?? [0, 0, 0], body.hand))) };
    });
    const [tip, fingers, palm] = (["tip", "fingers", "palm"] as const).map((key) => rotate(inTorso, join(ways.map((w) => w[key]), mixVec))) as [Vec, Vec, Vec];
    const shape = join(arms.map((a) => a.hand ?? "relaxed"), (a, b, p) => (p < 0.5 ? a : b));
    return reachArm(side, body, tip, { at: "chest", fingers, palm }, shape, headInTorso);
  };
  const state = (pose: Pose): ArmState => {
    const arm = (side > 0 ? pose.left : pose.right) ?? {};
    if (arm.hold && other) return held([arm], ([x]) => x!);
    if (!arm.touch) return plainArm(side, body, arm);
    const onHead = ON_HEAD.includes(arm.touch.at);
    const known = reached.get(arm);
    if (known && known.body === body && known.pose === pose && known.side === side && (!onHead || isSame(known.head, headInTorso))) return known.state;
    // The head is where it is now, so a finger stays on a nose that moves. The rest belongs to this pose.
    const alone = trunkOf(body, only(pose));
    const own = onHead ? { ...alone, headInTorso } : alone;
    const place = spotOf(arm.touch.at, side, body, pose, own);
    const [offset, fingers, palm] = [arm.touch.offset ?? [0, 0, 0], arm.touch.fingers, arm.touch.palm].map((v) => rotate(place.turn, v as Vec)) as [Vec, Vec, Vec];
    const found = reachArm(side, body, add(place.at, offset), { ...arm.touch, fingers, palm }, arm.hand ?? "relaxed", own.headInTorso);
    reached.set(arm, { body, head: headInTorso, pose, side, state: found });
    return found;
  };
  const arms = blend.poses.map((pose) => (side > 0 ? pose.left : pose.right) ?? {});
  // From one place on the other to the next the hand stays on the way between them.
  const s = other && arms.every((a) => a.hold) ? held(arms, blend.join) : blend.join(blend.poses.map(state), (a, b, p) => mixArm(side, a, b, p));
  const shoulder = shoulderOf(body, side);
  const fore = foreTurn(s.upper, s.bend);
  const elbow = add(shoulder, mul(rotate(s.upper, [0, -1, 0]), body.upperArm * s.long));
  const wrist = add(elbow, mul(rotate(fore, [0, -1, 0]), body.foreArm * s.stretch * s.long));
  const hand = combine(fore, s.hand);
  const out = (v: Vec) => add(torso.at, rotate(torso.turn, v));
  const way = (v: Vec) => rotate(torso.turn, rotate(hand, v));
  return {
    angles: { ...upperAngles(side, s.upper), bend: s.bend },
    fingers: way([0, -1, 0]),
    hinge: rotate(torso.turn, rotate(s.upper, Z)),
    long: s.long,
    palm: way([-side, 0, 0]),
    points: [out(shoulder), out(elbow), out(wrist)],
    shape: s.shape,
    stretch: s.stretch * s.long,
    thumb: way(Z),
  };
}

/** A spot inside the torso, and how what is said about it is turned. */
function spotOf(spot: Spot, side: number, body: Body, pose: Pose, trunk: Trunk): { at: Vec; turn: Quat } {
  const { width, height, depth } = body.head;
  const head = trunk.headInTorso;
  const onHead = (v: Vec) => ({ at: add(head.at, rotate(head.turn, v)), turn: NO_TURN });
  const onBody = (v: Vec) => ({ at: v, turn: NO_TURN });
  // What is outside of the body, seen from the hips.
  const outside = (v: Vec, turned: Quat) => ({ at: rotate(back(trunk.torso.turn), v), turn: combine(back(trunk.torso.turn), turned) });
  const facing = turn(Y, pose.facing ?? 0);
  switch (spot) {
    case "nose": return onHead([0, height * 0.34, depth * 0.56]);
    case "mouth": return onHead([0, height * 0.17, depth * 0.5]);
    case "eyes": return onHead([side * width * 0.2, height * 0.42, depth * 0.5]);
    case "crown": return onHead([side * width * 0.12, height * 1.01, 0]);
    case "leftEar": return onHead([width * 0.53, height * 0.36, depth * 0.02]);
    case "rightEar": return onHead([-width * 0.53, height * 0.36, depth * 0.02]);
    case "chin": return onHead([width * 0.05, height * 0.04, depth * 0.42]);
    case "chest": return onBody([0, body.torso * 0.7, body.depth]);
    case "belly": return onBody([0, body.torso * 0.35, body.depth + body.belly]);
    case "leftArm": return onBody([shoulderX(body, 1), body.torso - body.upperArm * 0.95, body.depth + body.belly * 0.5]);
    case "rightArm": return onBody([-shoulderX(body, -1), body.torso - body.upperArm * 0.95, body.depth + body.belly * 0.5]);
    case "leftHip": return onBody([body.hips + 4, body.torso * 0.12, body.depth * 0.3]);
    case "rightHip": return onBody([-body.hips - 4, body.torso * 0.12, body.depth * 0.3]);
    case "leftKnee": case "rightKnee": {
      const [, knee] = (spot === "leftKnee" ? trunk.leftLeg : trunk.rightLeg).points;
      return outside(add(knee, rotate(facing, [0, legWidth(body, spot === "leftKnee" ? 1 : -1)[1] * 0.6, 0])), facing);
    }
    case "desk": case "floor": {
      const hips = heightOf(body, only(pose), trunk);
      if (spot === "desk") return outside(add([0, deskHeight(body) - hips, 0], rotate(facing, [side * body.shoulders * 0.55, 0, body.depth + body.belly + (body.upperArm + body.foreArm) * 0.5])), facing);
      const [x, , z] = rotate(trunk.torso.turn, shoulderOf(body, side));
      return outside([x, -hips, z], facing);
    }
  }
}

/** The middle between the top of the head and the feet, seen from the hips. In the air it all turns around it. */
function middleOf(body: Body, { head, leftLeg, rightLeg }: Trunk): Vec {
  const crown = add(head.at, rotate(head.turn, [0, body.head.height, 0]));
  const feet = [leftLeg, rightLeg].map((l) => add(l.points[2], mul(l.sole, 7 * body.foot))) as [Vec, Vec];
  return add(mul(crown, 0.5), mul(add(...feet), 0.25));
}

/** Where the hands hold on, seen from the hips. The upper one says how high it is. */
function gripOf(body: Body, blend: Blend, trunk: Trunk): Vec {
  const [a, b] = [1, -1].map((side) => {
    const { points, fingers } = armOf(body, blend, trunk, side);
    return add(points[2], mul(fingers, HAND * body.hand * 0.5));
  }) as [Vec, Vec];
  return [(a[0] + b[0]) / 2, Math.max(a[1], b[1]), (a[2] + b[2]) / 2];
}

/** How high the hips are. The lowest part decides, or how far up it says it is. */
function heightOf(body: Body, blend: Blend, trunk: Trunk): number {
  const leg = body.thigh + body.shin;
  const low = Math.min(...supports(body, blend, trunk).map((c) => c.at[1]));
  if (blend.poses.every((x) => x.hang !== undefined)) return numberOf(blend, (x) => x.hang) * tallOf(body) - gripOf(body, blend, trunk)[1];
  if (!blend.poses.some((x) => x.fly !== undefined || x.seat !== undefined || x.hang !== undefined)) return Math.max(0, numberOf(blend, (x) => x.lift)) * leg - low;
  const middles = blend.poses.map((pose) => {
    if (pose.fly !== undefined) return tallOf(body) * (0.5 + pose.fly);
    const own = trunkOf(body, only(pose));
    const hips = pose.seat !== undefined ? seatHeight(body) * pose.seat + seatPad(body) : heightOf(body, only(pose), own);
    return hips + middleOf(body, own)[1];
  });
  return Math.max(blend.join(middles, mix) - middleOf(body, trunk)[1], -low);
}

/** A point that can be on the ground, seen from the hips, and what it is a part of if that can roll. */
interface Support {
  at: Vec;
  on?: "pelvis" | "torso" | "head";
  /** At which end of somebody who lies. */
  end?: "top" | "feet";
}
function supports(body: Body, blend: Blend, trunk: Trunk): Support[] {
  const out: Support[] = [];
  const under = (v: Vec, r: number): Vec => [v[0], v[1] - r, v[2]];
  for (const [leg, side] of [[trunk.leftLeg, 1], [trunk.rightLeg, -1]] as const) {
    for (const at of solePoints(body, leg)) out.push({ at, end: "feet" });
    out.push({ at: under(leg.points[1], legWidth(body, side)[1] * 0.5) });
  }
  // An egg, and rings: the lowest point of each.
  const lowOn = (turned: Quat, [a, b, c]: Vec): Vec => {
    const d = rotate(back(turned), [0, -1, 0]);
    const n = Math.hypot(d[0] * a, d[1] * b, d[2] * c) || 1;
    return [(a * a * d[0]) / n, (b * b * d[1]) / n, (c * c * d[2]) / n];
  };
  const T = body.torso;
  const { width, height, depth } = body.head;
  const hipDepth = (body.depth * body.hips) / body.shoulders;
  const rings = [["pelvis", -0.13, body.hips * 0.8, hipDepth * 0.8], ["torso", 0.02, body.hips, hipDepth], ["torso", 0.35, body.waist, (body.depth * body.waist) / body.shoulders + body.belly], ["torso", 0.9, body.shoulders, body.depth]] as const;
  for (const [on, h, a, b] of rings) out.push({ at: rotate(trunk[on].turn, add([0, T * h, 0], lowOn(trunk[on].turn, [a, 0, b]))), on });
  out.push({ at: add(trunk.head.at, rotate(trunk.head.turn, add([0, height / 2, 0], lowOn(trunk.head.turn, [width / 2, height / 2, depth / 2])))), end: "top", on: "head" });
  // Hands only carry somebody who is not upright: hanging arms do not lift the feet.
  const [hips, chest] = [trunk.pelvis.turn, trunk.torso.turn].map((q) => rotate(q, Y)[1]) as [number, number];
  const isOver = clamp((1 - hips) / 0.05, 0, 1) * clamp((0.94 - Math.min(hips, chest)) / 0.2, 0, 1);
  if (isOver > 0) for (const side of [1, -1]) {
    // A hand on the floor comes after the body. So does one on somebody who lies: how that one lies has to be known first.
    const isLater = (x: Pose) => { const to = (side > 0 ? x.left : x.right)?.touch; return !!to && (to.at === "floor" || !!x.whole?.rest); };
    const hand = blend.poses.some(isLater) ? null : armOf(body, blend, trunk, side);
    if (!hand) continue;
    const up = (1 - isOver) * tallOf(body);
    const tip = add(hand.points[2], mul(hand.fingers, HAND * body.hand * (hand.shape === "fist" ? 0.45 : 0.85)));
    for (const v of [hand.points[2], tip]) out.push({ at: [v[0], v[1] - 3 + up, v[2]], end: "top" });
  }
  return out;
}
/** Under the heel and under the ball of the foot. */
const solePoints = (body: Body, { points, sole, toes }: LegBones): [Vec, Vec] => {
  const under = (along: number) => add(points[2], mul(add(mul(toes, along), mul(sole, 7)), body.foot));
  return [under(-7), under(16)];
};

/** What it stands on at a moment, to find out how far it has gone at the next one. */
export interface Stance {
  supports: Support[];
  trunk: Trunk;
  hips: number;
  middle: Vec;
  /** Where its hands hold on, if it hangs. */
  grip: Vec | null;
  /** How much of it sits. Then the feet do not push it. */
  sits: number;
}
export function stanceOf(body: Body, blend: Blend): Stance {
  const trunk = trunkOf(body, blend);
  const grip = blend.poses.every((x) => x.hang !== undefined) ? gripOf(body, blend, trunk) : null;
  return { grip, hips: heightOf(body, blend, trunk), middle: middleOf(body, trunk), sits: numberOf(blend, (x) => (x.seat === undefined ? 0 : 1)), supports: supports(body, blend, trunk), trunk };
}
/**
 * How far the hips went from one moment to the next, if what is on the ground
 * stays where it is. What rolls does not slide either. In the air it is the
 * middle of the body that goes straight on. `isUp`: nothing is on the ground.
 */
export function stepOf(body: Body, a: Stance, b: Stance): { by: Vec; isUp: boolean } {
  if (a.grip && b.grip) return { by: [a.grip[0] - b.grip[0], 0, a.grip[2] - b.grip[2]], isUp: true };
  const leg = body.thigh + body.shin;
  const heights = a.supports.map((s, i) => s.at[1] + a.hips + (b.supports[i] ?? s).at[1] + b.hips);
  const least = Math.min(...heights);
  let [x, z, sum] = [0, 0, 0];
  a.supports.forEach((s, i) => {
    const other = b.supports[i];
    if (!other) return;
    const w = Math.exp((least - heights[i]!) / (leg * 0.03));
    if (w < 1e-3) return;
    // The same point of the body, wherever it is then.
    const to = s.on ? add(b.trunk[s.on].at, rotate(b.trunk[s.on].turn, rotate(back(a.trunk[s.on].turn), sub(s.at, a.trunk[s.on].at)))) : other.at;
    x += (s.at[0] - to[0]) * w;
    z += (s.at[2] - to[2]) * w;
    sum += w;
  });
  const down = clamp(1.5 - least / (leg * 0.04), 0, 1) * (1 - clamp((a.sits + b.sits) / 2, 0, 1));
  const free = clamp(least / (leg * 0.04) - 0.5, 0, 1);
  const air = sub(a.middle, b.middle);
  return { by: [(x / (sum || 1)) * down + air[0] * free, 0, (z / (sum || 1)) * down + air[2] * free], isUp: least > 1 };
}

function legAt(side: number, { poses, join }: Blend): Required<Leg> {
  const legs = poses.map((pose) => (side > 0 ? pose.leftLeg : pose.rightLeg) ?? {});
  const one = (key: keyof Leg, rest: number) => join(legs.map((l) => l[key] ?? rest), mix);
  // Out and front, not the way and how far: from the front to the back a leg
  // goes under the body, and not around it.
  const [out, front] = [Math.cos, Math.sin].map((f) => join(legs.map((l) => (l.lift ?? 3) * f((l.toward ?? 0) * RAD)), mix)) as [number, number];
  const toward = clamp(Math.atan2(front, out) / RAD, -90, 120);
  const lift = clamp(Math.hypot(out, front), 0, legLift(toward));
  return {
    bend: within(one("bend", 0), LIMITS.leg.bend),
    foot: one("foot", 0),
    reach: clamp(one("reach", 0), 0, 1),
    lift,
    toward,
    // A leg that is lifted to the side has the foot out as well: from there it can come in much further.
    twist: within(one("twist", 0), [Math.max(LIMITS.leg.twist[0], -40 - 1.7 * clamp(90 - toward, 0, 90) * Math.sin(Math.min(90, lift) * RAD)), LIMITS.leg.twist[1]]),
  };
}

function legBones(side: number, body: Body, pelvis: Quat, at: Vec, leg: Required<Leg>): LegBones {
  const upper = combine(pelvis, upperTurn(side, leg.lift, leg.toward, leg.twist));
  const lower = combine(upper, turn(X, leg.bend));
  const hip = add(at, rotate(pelvis, [side * hipX(body, side), 0, 0]));
  const long = mix(1, Math.max(1, (body.hips * 2) / body.shin), leg.reach);
  const knee = add(hip, mul(rotate(upper, [0, -1, 0]), body.thigh * long));
  const ankle = add(knee, mul(rotate(lower, [0, -1, 0]), body.shin * long));
  // The foot stays level as far as the ankle lets it.
  // Level is the ground, or the body itself when it is far from upright.
  const up = rotate(pelvis, Y);
  const level = up[1] > 0.64 ? Y : unit(add(mul(Y, clamp((up[1] - 0.14) / 0.5, 0, 1)), mul(up, clamp((0.64 - up[1]) / 0.5, 0, 1))));
  const straight = dot(rotate(lower, Z), level);
  const pitch = within(clamp(Math.asin(clamp(straight, -1, 1)) / RAD, -40, 30) - leg.foot, LIMITS.leg.ankle);
  const toes = rotate(combine(lower, turn(X, pitch)), Z);
  return { hinge: mul(rotate(upper, Z), -1), points: [hip, knee, ankle], sole: rotate(combine(lower, turn(X, pitch)), [0, -1, 0]), toes };
}
