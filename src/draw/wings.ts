import type { Body } from "../core/body";
import type { Vec } from "../core/math";
import { RAD, add, cross, dot, mix, mixVec, mul, rotate, unit } from "../core/math";
import type { Bones } from "../core/solve";
import { INK } from "./outfit";
import type { Part } from "./part";
import type { Dot, View } from "./view";
import { hull, line, smooth, stroke } from "./view";

const COUNT = 9;
export const [WHITE, EDGE] = ["#ffffff", "#cfd3d6"];

/** A wing: an arm of two bones on the back, with feathers that open like a fan. All in space, and `flat` is the way out of its side. */
export function wingOf(bones: Bones, body: Body, side: 1 | -1): { arm: Vec[]; feathers: [Vec, Vec][]; flat: Vec; width: number } {
  const { open, flap, raise } = bones.wings!;
  const long = (body.torso + body.head.height * 0.45) * 1.05;
  const [f, r] = [flap * RAD, raise * RAD];
  // The way out along the wing, and the way up on it.
  const out: Vec = [side * Math.cos(r) * Math.cos(f), Math.sin(r), Math.cos(r) * Math.sin(f) - 0.12];
  const up: Vec = [-side * Math.sin(r), Math.cos(r), 0];
  const put = (v: Vec) => add(bones.torso.at, rotate(bones.torso.turn, v));
  const root: Vec = [side * 7, body.torso * 0.74, -body.depth - 1];
  const bone = (at: Vec, folded: Vec, spread: Vec, size: number) => add(at, mul(unit(mixVec(folded, spread, open)), long * size));
  const elbow = bone(root, [side * 0.55, 0.75, -0.45], add(out, mul(up, 0.55)), mix(0.24, 0.36, open));
  const wrist = bone(elbow, [side * 0.5, -0.5, -0.1], add(out, mul(up, 0.05)), mix(0.16, 0.36, open));
  const feathers = Array.from({ length: COUNT }, (_, i): [Vec, Vec] => {
    const p = i / (COUNT - 1);
    const base = p < 0.45 ? mixVec(root, elbow, p / 0.45) : mixVec(elbow, wrist, (p - 0.45) / 0.55);
    const angle = mix(mix(0.05, 0.28, p), mix(0.12, 1.42, p ** 1.25), open);
    const way = unit(add(mul(up, -Math.cos(angle)), mul(out, Math.sin(angle))));
    const size = long * mix(mix(0.42, 0.86, p), mix(0.34, 0.6, Math.sin(p * 2.2)), open);
    return [put(base), put(add(base, mul(way, size * 0.82)))];
  });
  return { arm: [root, elbow, wrist].map(put), feathers, flat: rotate(bones.torso.turn, cross(out, up)), width: long * 0.13 };
}

export function wing(bones: Bones, body: Body, side: 1 | -1, ink: number, { dot: dotOf, lamp, near }: View): Part {
  const { arm: spaceArm, feathers, flat, width } = wingOf(bones, body, side);
  const arm = spaceArm.map(dotOf);
  const dots = feathers.map(([a, b]) => [dotOf(a), dotOf(b)] as [Dot, Dot]);
  const round = (p: Dot): Dot[] => Array.from({ length: 8 }, (_, i) => [p[0] + (Math.cos((i / 4) * Math.PI) * width) / 2, p[1] + (Math.sin((i / 4) * Math.PI) * width) / 2, p[2]]);
  // It is flat: the side that is seen is in the light, or it is not.
  const [white, edge] = [WHITE, EDGE].map((c) => lamp?.face(c, unit(mul(flat, Math.sign(dot(flat, near)) || 1))) ?? c) as [string, string];
  return {
    dots: [...arm, ...dots.map(([, b]) => b)],
    flesh: [{ points: [...spaceArm, ...feathers.map(([, b]) => b)], r: width / 2 }],
    id: side > 0 ? "wingLeft" : "wingRight",
    outline: hull(dots.flat().flatMap(round)),
    svg: () =>
      dots.map((d) => stroke(line(d), width + ink, INK)).join("") + stroke(smooth(arm), width * 0.88 + ink, INK) +
      [...dots].reverse().map((d) => stroke(line(d), width + 1.2, edge) + stroke(line(d), width - 2, white)).join("") + stroke(smooth(arm), width * 0.88, white),
  };
}
