import type { Camera } from "../draw/view";
import { viewOf } from "../draw/view";
import type { Body } from "./body";
import { tallOf } from "./body";
import type { Vec } from "./math";
import { RAD, add, back, clamp, mul, rotate, sub } from "./math";
import type { Arm, Leg, Pose } from "./pose";
import { LIMITS, legLift } from "./pose";
import type { Bones } from "./solve";
import { HAND, solve } from "./solve";

/** Where a figure can be held. */
export const HANDLES = [
  "head", "face", "chest", "hips",
  "leftElbow", "rightElbow", "leftHand", "rightHand",
  "leftKnee", "rightKnee", "leftFoot", "rightFoot",
] as const;
export type Handle = (typeof HANDLES)[number];

const isLeft = (handle: Handle) => handle.startsWith("left");
export function handleAt(bones: Bones, body: Body, handle: Handle): Vec {
  const inHead = (v: Vec) => add(bones.head.at, rotate(bones.head.turn, v));
  const arm = isLeft(handle) ? bones.left : bones.right;
  const leg = isLeft(handle) ? bones.leftLeg : bones.rightLeg;
  if (handle === "head") return inHead([0, body.head.height, 0]);
  if (handle === "face") return inHead([0, body.head.height * 0.36, body.head.depth * 0.5]);
  if (handle === "chest") return add(bones.torso.at, rotate(bones.torso.turn, [0, body.torso * 0.72, 0]));
  if (handle === "hips") return bones.pelvis.at;
  if (handle.endsWith("Elbow")) return arm.points[1];
  if (handle.endsWith("Hand")) return add(arm.points[2], mul(arm.fingers, HAND * body.hand * 0.4));
  return handle.endsWith("Knee") ? leg.points[1] : leg.points[2];
}

/** A pose as a row of numbers that can be turned a little, and back. */
interface Knobs {
  read: (pose: Pose) => number[];
  write: (pose: Pose, x: readonly number[]) => Pose;
}
const within = (v: number, [lo, hi]: readonly [number, number]) => clamp(v, lo, hi);
// How far out and how far to the front: unlike "which way" that also works for an arm that hangs.
const outFront = (lift: number, toward: number) => [lift * Math.cos(toward * RAD), lift * Math.sin(toward * RAD)] as const;
function liftToward(out: number, front: number) {
  const lift = Math.hypot(out, front);
  return { lift, toward: lift < 0.05 ? 0 : Math.atan2(front, out) / RAD };
}

const armKnobs = (side: "left" | "right", hasElbow: boolean): Knobs => ({
  read: (pose) => {
    const { bend = 8, lift = 6, toward = 20, twist = 0 } = pose[side] ?? {};
    return [...outFront(lift, toward), ...(hasElbow ? [twist, bend] : [])];
  },
  write: (pose, [out, front, twist, bend]) => {
    const to = liftToward(out!, front!);
    const arm: Arm = { ...pose[side], lift: within(to.lift, LIMITS.arm.lift), toward: within(to.toward, LIMITS.arm.toward) };
    if (hasElbow) Object.assign(arm, { bend: within(bend!, LIMITS.arm.bend), twist: within(twist!, LIMITS.arm.twist) });
    return { ...pose, [side]: arm };
  },
});
const legKnobs = (side: "leftLeg" | "rightLeg", hasKnee: boolean): Knobs => ({
  read: (pose) => {
    const { bend = 0, lift = 3, toward = 0 } = pose[side] ?? {};
    return [...outFront(lift, toward), ...(hasKnee ? [bend] : [])];
  },
  write: (pose, [out, front, bend]) => {
    const to = liftToward(out!, front!);
    const toward = clamp(to.toward, -90, 120);
    const leg: Leg = { ...pose[side], lift: clamp(to.lift, 0, legLift(toward)), toward };
    if (hasKnee) leg.bend = within(bend!, LIMITS.leg.bend);
    return { ...pose, [side]: leg };
  },
});
const headKnobs = (a: "nod" | "tilt" | "turn", b: "nod" | "tilt" | "turn"): Knobs => ({
  read: ({ head = {} }) => [head[a] ?? 0, head[b] ?? 0],
  write: (pose, x) => ({ ...pose, head: { ...pose.head, [a]: within(x[0]!, LIMITS.head[a]), [b]: within(x[1]!, LIMITS.head[b]) } }),
});
const chestKnobs: Knobs = {
  read: ({ torso = {} }) => [torso.lean ?? 0, torso.side ?? 0],
  write: (pose, x) => ({ ...pose, torso: { ...pose.torso, lean: within(x[0]!, LIMITS.torso.lean), side: within(x[1]!, LIMITS.torso.side) } }),
};
const [left, right] = [legKnobs("leftLeg", true), legKnobs("rightLeg", true)];
const hipKnobs: Knobs = {
  read: (pose) => [...left.read(pose), ...right.read(pose)],
  write: (pose, x) => right.write(left.write(pose, x.slice(0, 3)), x.slice(3)),
};
function knobsOf(handle: Handle): Knobs {
  if (handle === "head") return headKnobs("tilt", "nod");
  if (handle === "face") return headKnobs("turn", "nod");
  if (handle === "chest") return chestKnobs;
  if (handle === "hips") return hipKnobs;
  const side = isLeft(handle) ? "left" : "right";
  if (handle.endsWith("Hand") || handle.endsWith("Elbow")) return armKnobs(side, handle.endsWith("Hand"));
  return legKnobs(`${side}Leg`, handle.endsWith("Foot"));
}

/**
 * The pose after one part is pulled to a place on the picture (x to the right, y
 * down, from where the figure stands). The other joints turn as little as they
 * can, and none leaves its limits: what cannot be reached is not reached.
 */
export function drag(body: Body, pose: Pose, handle: Handle, to: readonly [number, number], camera: Camera): Pose {
  const view = viewOf(camera);
  const knobs = knobsOf(handle);
  const before = solve(body, pose);
  let now = free(pose, before, handle);
  const isArm = handle.endsWith("Hand") || handle.endsWith("Elbow");
  const leg = body.thigh + body.shin;
  // Up and down on the picture is up and down for the hips, also when seen from above.
  const height = -to[1] / Math.max(0.3, Math.cos(camera.above * RAD));
  // In the air there are no feet to keep in place: all of it goes up and down.
  if (handle === "hips" && now.fly !== undefined) return rounded({ ...now, fly: clamp(now.fly + (height - before.pelvis.at[1]) / tallOf(body), -0.5, 3) });
  if (handle === "hips") {
    const { seat: _, ...free } = now;
    now = { ...free, lift: 0 };
    // From straight legs there is no way down that starts to go down: bend them a little first.
    const bent = ({ bend = 0, lift = 3, toward = 0 }: Leg = {}): Leg => {
      if (bend > 8) return {};
      const [out, front] = outFront(lift, toward);
      return { ...liftToward(out, front + 8), bend: 16 };
    };
    if (height < before.pelvis.at[1] - 1) now = { ...now, leftLeg: { ...now.leftLeg, ...bent(now.leftLeg) }, rightLeg: { ...now.rightLeg, ...bent(now.rightLeg) } };
  }

  const miss = (candidate: Pose): number[] => {
    // An arm that touches something takes long to work out, and here it is not needed.
    const bones = solve(body, { ...candidate, left: { ...candidate.left, touch: undefined }, right: { ...candidate.right, touch: undefined } });
    if (handle === "hips") {
      // The feet stay where they are. Seen from the hips, or bending only one leg would change nothing.
      return (["leftLeg", "rightLeg"] as const).flatMap((k) => {
        const from = sub(bones[k].points[2], bones.pelvis.at);
        return [...sub(from, sub(before[k].points[2], [0, height, 0]))];
      });
    }
    const [x, y] = view.dot(handleAt(bones, body, handle));
    return [x - to[0], y - to[1], ...(isArm ? inside(bones, body, isLeft(handle)) : [])];
  };

  let best = closer(now, knobs, miss);
  // The way there can be blocked, by the body or a limit. Then it starts again with the arm in front.
  const far = (body.upperArm + body.foreArm) * 0.04;
  if (isArm && sum(best.r) > far ** 2) {
    const side = isLeft(handle) ? "left" : "right";
    for (const [lift, toward, twist, bend] of [[45, 90, 0, 60], [70, 100, 20, 90], [80, 60, -40, 100], [40, -40, 0, 40]] as const) {
      const other = closer({ ...now, [side]: { ...now[side], bend, lift, toward, twist } }, knobs, miss);
      if (sum(other.r) < sum(best.r) * 0.5) best = other;
      if (sum(best.r) <= far ** 2) break;
    }
  }
  now = best.pose;
  if (handle === "hips") {
    // Higher than the legs are long is a jump.
    const above = height - solve(body, now).pelvis.at[1];
    now = { ...now, lift: above > 2 ? Math.min(1.5, above / leg) : 0 };
  }
  return rounded(now);
}

const sum = (v: readonly number[]) => v.reduce((s, a) => s + a * a, 0);
/** Step by step to where `miss` is the least (damped least squares). */
function closer(start: Pose, knobs: Knobs, miss: (pose: Pose) => number[]): { pose: Pose; r: number[] } {
  let now = start;
  let x = knobs.read(now);
  let r = miss(now);
  let damping = 0.05;
  for (let round = 0; round < 24 && sum(r) > 0.01; round += 1) {
    const slopes = x.map((v, i) => {
      const other = miss(knobs.write(now, x.with(i, v + 0.5)));
      return other.map((m, k) => (m - r[k]!) / 0.5);
    });
    const step = leastSquares(slopes, r, damping);
    const most = Math.max(...step.map(Math.abs));
    const next = knobs.write(now, x.map((v, i) => v - step[i]! * Math.min(1, 20 / (most || 1))));
    const nextMiss = miss(next);
    if (sum(nextMiss) < sum(r)) {
      const isDone = sum(r) - sum(nextMiss) < 1e-4;
      [now, x, r, damping] = [next, knobs.read(next), nextMiss, damping * 0.4];
      if (isDone) break;
    } else if ((damping *= 6) > 1e4) break;
  }
  return { pose: now, r };
}

/** An arm that touches something is turned into its angles first, or it could not be pulled away. */
function free(pose: Pose, bones: Bones, handle: Handle): Pose {
  const side = isLeft(handle) ? "left" : "right";
  if (!(handle.endsWith("Hand") || handle.endsWith("Elbow")) || !pose[side]?.touch) return pose;
  const { touch: _, ...arm } = pose[side]!;
  return { ...pose, [side]: { ...arm, ...bones[side].angles } };
}

/** How deep the elbow and the hand are in the body or in the head. */
function inside(bones: Bones, body: Body, left: boolean): number[] {
  const arm = left ? bones.left : bones.right;
  const size = body.upperArm + body.foreArm;
  return [arm.points[1], arm.points[2]].map((v) => {
    const t = rotate(back(bones.torso.turn), sub(v, bones.torso.at));
    const front = body.belly / 2;
    const inTorso = t[1] > -8 && t[1] < body.torso ? 1 - Math.hypot(t[0] / (body.shoulders + 3), (t[2] - front + 3) / (body.depth + front + 7)) : 0;
    const h = rotate(back(bones.head.turn), sub(v, bones.head.at));
    const { width, height, depth } = body.head;
    const inHead = 1 - Math.hypot(h[0] / (width / 2), (h[1] - height / 2) / (height / 2), (h[2] + 3) / (depth / 2 + 4));
    return Math.max(0, inTorso, inHead) * size * 0.8;
  });
}

/** The smallest step that takes away the most of `r`: (JJ + damping) step = Jr. */
function leastSquares(slopes: readonly (readonly number[])[], r: readonly number[], damping: number): number[] {
  const n = slopes.length;
  const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i]!, 0);
  const m = slopes.map((a, i) => [...slopes.map((b, j) => dot(a, b) + (i === j ? damping : 0)), dot(a, r)]);
  for (let i = 0; i < n; i += 1) {
    for (let k = i + 1; k < n; k += 1) {
      const f = m[k]![i]! / m[i]![i]!;
      for (let j = i; j <= n; j += 1) m[k]![j]! -= f * m[i]![j]!;
    }
  }
  const out = Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) out[i] = (m[i]![n]! - out.reduce((s, v, j) => (j > i ? s + v * m[i]![j]! : s), 0)) / m[i]![i]!;
  return out;
}

/** Small numbers that need a second digit. */
const FINE = ["fly", "seat", "rest", "reach", "open", "front", "left"];
/** One digit is enough, and the JSON stays easy to read. */
export function rounded(pose: Pose): Pose {
  return JSON.parse(JSON.stringify(pose, (key, v: unknown) => {
    if (typeof v !== "number") return v;
    const k = FINE.includes(key) || (key === "lift" && v <= 1.5) ? 100 : 10;
    return Math.round(v * k) / k;
  })) as Pose;
}
