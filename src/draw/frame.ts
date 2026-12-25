import type { Body } from "../core/body";
import { tallOf } from "../core/body";
import type { Vec } from "../core/math";
import { add, mul, rotate, sub } from "../core/math";
import type { Motion } from "../core/motion";
import { sample, travel } from "../core/motion";
import type { Pair } from "../core/pair";
import { followPair, pairAt } from "../core/pair";
import type { Placed } from "../core/props";
import { propsAt } from "../core/props";
import type { Bones } from "../core/solve";
import { HAND } from "../core/solve";
import { propParts } from "./props";
import type { Camera } from "./view";
import { viewOf } from "./view";

/**
 * Where a camera that goes along is over the ground. Draw the figure at `travel`
 * less this, and what stands on the ground at 0 less this. It is calmer than the
 * figure, and stays in one place when the figure does not go far.
 */
export function follow(motion: Motion, body: Body, time: number): Vec {
  if (motion.loop) return mul(travel(motion, body, motion.seconds), time / motion.seconds);
  const at = (p: number) => travel(motion, body, p * motion.seconds);
  const all = Array.from({ length: 25 }, (_, i) => at(i / 24));
  const [lo, hi] = [Math.min, Math.max].map((f) => [0, 2].map((k) => f(...all.map((v) => v[k]!)))) as [[number, number], [number, number]];
  if (Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) < tallOf(body) * 0.9) return [(lo[0] + hi[0]) / 2, 0, (lo[1] + hi[1]) / 2];
  const near = [-0.5, -0.375, -0.25, -0.125, 0, 0.125, 0.25, 0.375, 0.5].map((d) => travel(motion, body, time + d));
  return mul(near.reduce(add), 1 / near.length);
}

/** A ball has only a middle. */
const AROUND: readonly Vec[] = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
/** A head that leans is wider than from ear to ear, so there are points between the six as well. */
const ROUND: readonly Vec[] = [...AROUND, ...[-0.71, 0.71].flatMap((a) => [-0.71, 0.71].flatMap((b): Vec[] => [[a, b, 0], [a, 0, b], [0, a, b]]))];
/** Points around everything at one moment, seen from under the hips. */
function pointsOf(bones: Bones, body: Body, props: readonly Placed[]): Vec[] {
  const { width, height, depth } = body.head;
  const head = ROUND.map(([x, y, z]) => add(bones.head.at, rotate(bones.head.turn, [(x * width) / 2, ((y + 1) * height) / 2, (z * depth) / 2])));
  const hips = AROUND.map((v) => add(bones.pelvis.at, mul(v, Math.max(body.hips, body.depth))));
  const limbs = [bones.left, bones.right, bones.leftLeg, bones.rightLeg].flatMap((l) => l.points);
  const ends = [...[bones.left, bones.right].map((a) => add(a.points[2], mul(a.fingers, HAND * body.hand))), ...[bones.leftLeg, bones.rightLeg].map((l) => add(l.points[2], mul(l.toes, 20 * body.foot)))];
  const wide = (body.torso + height * 0.45) * 1.1;
  const wings = bones.wings ? [-1, 1].map((s) => add(bones.torso.at, rotate(bones.torso.turn, [s * wide * bones.wings!.open, body.torso * 0.75 + wide * 0.4 * bones.wings!.open, -body.depth]))) : [];
  const things = props.length ? propParts(props, body, viewOf({ above: 0, around: 0 }), 5).parts.flatMap((p) => p.flesh.flatMap(({ points, r }) => (points.length > 1 ? points : AROUND.map((v) => add(points[0]!, mul(v, r)))))) : [];
  return [...head, ...hips, ...limbs, ...ends, ...wings, ...things];
}

export interface Frame {
  /** On the picture, like what `drawFigure` gives: x to the right, y down, 0 0 is where the camera from `follow` looks. */
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const boxOf = (points: readonly Vec[], camera: Camera, more: number): Frame => {
  const dots = points.map(viewOf(camera).dot);
  const [x, y] = [dots.map((d) => d[0]), dots.map((d) => d[1])];
  return { bottom: Math.max(...y) + more, left: Math.min(...x) - more, right: Math.max(...x) + more, top: Math.min(...y) - more };
};
// What is around does not depend on the camera, and the camera is what moves most.
const seen = new WeakMap<Motion, { body: Body; points: Vec[]; things: Vec[] }>();
/** What has to be on the picture to see all of a motion. */
export function frameOf(motion: Motion, body: Body, camera: Camera, withProps = true): Frame {
  let known = seen.get(motion);
  if (known?.body !== body) {
    // Often enough for a long one too.
    const COUNT = Math.min(240, Math.max(20, Math.ceil(motion.seconds * 8)));
    known = { body, points: [], things: [] };
    for (let i = 0; i <= COUNT; i += 1) {
      const t = (i / COUNT) * motion.seconds;
      const { bones } = sample(motion, body, t);
      const by = sub(travel(motion, body, t), follow(motion, body, t));
      const [own, all] = [pointsOf(bones, body, []), pointsOf(bones, body, propsAt(motion, body, t))];
      known.points.push(...own.map((v) => add(v, by)));
      // What it only comes to later does not have to be there from the start.
      known.things.push(...all.slice(own.length).map((v) => add(v, by)).filter((v) => Math.hypot(v[0], v[2]) < tallOf(body) * 1.6));
    }
    seen.set(motion, known);
  }
  return boxOf(withProps ? [...known.points, ...known.things] : known.points, camera, tallOf(body) * 0.04);
}
const both = new WeakMap<Pair, { bodies: readonly [Body, Body]; points: Vec[] }>();
/** The same for two, when the camera goes along as `followPair` does. */
export function framePair(pair: Pair, bodies: readonly [Body, Body], camera: Camera): Frame {
  let known = both.get(pair);
  if (known?.bodies[0] !== bodies[0] || known.bodies[1] !== bodies[1]) {
    const COUNT = Math.min(120, Math.max(16, Math.ceil(pair.a.seconds * 8)));
    known = { bodies, points: Array.from({ length: COUNT + 1 }, (_, i) => (i / COUNT) * pair.a.seconds).flatMap((t) => {
      const eye = followPair(pair, bodies, t);
      return pairAt(pair, bodies, t).flatMap(({ bones, props }, i) => pointsOf(bones, bodies[i]!, props)).map((v) => sub(v, eye));
    }) };
    both.set(pair, known);
  }
  return boxOf(known.points, camera, tallOf(bodies[0]) * 0.04);
}
/** The same for one moment, seen from under the hips. */
export const frameAt = (motion: Motion, body: Body, camera: Camera, time: number): Frame =>
  boxOf(pointsOf(sample(motion, body, time).bones, body, propsAt(motion, body, time)), camera, tallOf(body) * 0.04);
