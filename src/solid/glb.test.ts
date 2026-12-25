import { describe, expect, test } from "vitest";
import { BODIES, tallOf } from "../core/body";
import type { Vec } from "../core/math";
import { add, cross, dot, mul, sub } from "../core/math";
import type { Motion } from "../core/motion";
import { sample, travel } from "../core/motion";
import { followPair, pairAt } from "../core/pair";
import { follow } from "../draw/frame";
import { INK } from "../draw/outfit";
import { PAIRS } from "../pairs";
import { MOTIONS } from "../presets";
import { motionGlb, pairGlb } from "./glb";
import { inkOf, loft, pipe, sphere } from "./mesh";
import { read } from "./testing";

const [body, tall] = [BODIES.toon, tallOf(BODIES.toon)];
const isNear = (a: Vec, b: Vec) => { for (const i of [0, 1, 2] as const) expect(a[i]).toBeCloseTo(b[i], 4); };
const floor = ([x, , z]: Vec): Vec => [x, 0, z];

test("the file is whole", () => {
  const file = motionGlb(MOTIONS.jumpShot);
  const { channels, json, long, numbers, samplers, view } = read(file);
  expect([view.getUint32(0, true), view.getUint32(4, true), view.getUint32(8, true)]).toEqual([0x46546c67, 2, file.length]);
  expect([long % 4, file.length % 4, 28 + long + json.buffers[0]!.byteLength]).toEqual([0, 0, file.length]);
  json.bufferViews.forEach((v) => expect(v.byteOffset % 4).toBe(0));
  json.accessors.forEach((a, i) => {
    const all = numbers(i);
    expect(all.flat().every(Number.isFinite)).toBe(true);
    a.min?.forEach((lo, c) => expect([lo, a.max![c]]).toEqual([Math.min(...all.map((v) => v[c]!)), Math.max(...all.map((v) => v[c]!))]));
  });
  for (const { input, output } of samplers) expect(json.accessors[output]!.count).toBe(json.accessors[input]!.count);
  const times = numbers(samplers[0]!.input).map(([t]) => t!);
  expect(times.every((t, i) => !i || t > times[i - 1]!)).toBe(true);
  expect(times.at(-1)).toBeCloseTo(MOTIONS.jumpShot.seconds, 4);
  // Nothing is moved twice.
  expect(new Set(channels.map((c) => `${c.target.node} ${c.target.path}`)).size).toBe(channels.length);
  for (const { primitives } of json.meshes) for (const { attributes, indices } of primitives) expect(Math.max(...numbers(indices).flat())).toBeLessThan(json.accessors[attributes.POSITION]!.count);
  // A turn that goes the long way around would be a wild spin between two pictures.
  for (const { target, sampler } of channels) if (target.path === "rotation") {
    const all = numbers(samplers[sampler]!.output);
    all.forEach((q, i) => { expect(Math.hypot(...q)).toBeCloseTo(1, 4); if (i) expect(q.reduce((sum, v, c) => sum + v * all[i - 1]![c]!, 0)).toBeGreaterThanOrEqual(0); });
  }
});

describe("everybody is where the drawing has them", () => {
  test.each(["walk", "longJump", "backflip", "sitDown", "climbStairs"] as const)("%s", (name) => {
    const motion: Motion = MOTIONS[name];
    const { placeOf, times } = read(motionGlb(motion));
    const [head, hand, shoe] = ["head", "left hand", "right shoe"].map((part) => placeOf(part, "figure"));
    times.forEach((t, i) => {
      const { bones } = sample(motion, body, t);
      const gone = travel(motion, body, t);
      const at = floor(motion.loop ? sub(gone, follow(motion, body, t)) : gone);
      for (const [part, own] of [[head, bones.head.at], [hand, bones.left.points[2]], [shoe, bones.rightLeg.points[2]]] as const) isNear(part![i]!, mul(add(own, at), 1.7 / tall));
    });
  });
  test("two of them", () => {
    const pair = PAIRS.handshake;
    const { placeOf, times } = read(pairGlb(pair));
    const heads = ["first", "second"].map((who) => placeOf("head", who));
    times.forEach((t, i) => pairAt(pair, [body, body], t).forEach(({ bones }, n) => {
      const eye = pair.a.loop ? floor(followPair(pair, [body, body], t)) : ([0, 0, 0] as Vec);
      isNear(heads[n]![i]!, mul(sub(bones.head.at, eye), 1.7 / tall));
    }));
  });
});

test("one shape of a part is there at a time, and all of them go the same way", () => {
  const { json, named, times, track } = read(motionGlb(MOTIONS.eatNoodles));
  const faces = named("face");
  expect(faces.length).toBeGreaterThan(1);
  const sizes = faces.map((n) => track(n, "scale").map((s) => s[0]!));
  times.forEach((_, i) => expect(sizes.map((s) => s[i]).sort()).toEqual([...Array(faces.length - 1).fill(0), 1]));
  // A face that waited where it was would be inside the head in the moment before it goes.
  for (const n of faces) for (const path of ["translation", "rotation"] as const) expect(track(n, path)).toEqual(track(named("head")[0]!, path));
  expect(json.materials.some((m) => m.name === "ink")).toBe(true);
});

test("a loop ends as it begins, and with `isMoving` it goes on", () => {
  const { named, times, track, placeOf } = read(motionGlb(MOTIONS.walk));
  for (const part of ["head", "left hand", "right shoe"]) {
    const all = placeOf(part, "figure");
    isNear(all[0]!, all.at(-1)!);
    const turns = track(named(part)[0]!, "rotation");
    expect(Math.abs(turns[0]!.reduce((sum, v, c) => sum + v * turns.at(-1)![c]!, 0))).toBeCloseTo(1, 4);
  }
  const far = read(motionGlb(MOTIONS.walk, { isMoving: true, seconds: 4 }));
  expect(far.times.at(-1)).toBeCloseTo(4, 4);
  const [from, to] = [far.placeOf("head", "figure")[0]!, far.placeOf("head", "figure").at(-1)!];
  expect(to[2] - from[2]).toBeCloseTo((travel(MOTIONS.walk, body, 4)[2] - travel(MOTIONS.walk, body, 0)[2]) * (1.7 / tall), 1);
  expect(to[2] - from[2]).toBeGreaterThan(1);
  expect(times.at(-1)).toBeCloseTo(MOTIONS.walk.seconds, 4);
});

test("what can be chosen", () => {
  const plain = read(motionGlb(MOTIONS.typing));
  const less = read(motionGlb(MOTIONS.typing, { ink: 0, isUnlit: true, withProps: false }));
  expect(less.json.materials.some((m) => m.name === "ink")).toBe(false);
  // Taking away the ink leaves the eyes.
  expect(less.json.materials.some((m) => m.name === INK)).toBe(true);
  expect(less.json.materials.every((m) => m.extensions)).toBe(true);
  expect(plain.json.nodes.some((n) => n.name.startsWith("laptop"))).toBe(true);
  expect(less.json.nodes.some((n) => n.name.startsWith("laptop"))).toBe(false);
  expect(read(motionGlb(MOTIONS.wave, { speed: 0.5 })).times.at(-1)).toBeCloseTo(MOTIONS.wave.seconds * 2, 4);
  expect(read(motionGlb(MOTIONS.wave, { fps: 10 })).times).toHaveLength(Math.round(MOTIONS.wave.seconds * 10) + 1);
  expect(read(motionGlb(MOTIONS.wave, { height: 3.4 })).json.nodes[0]!.scale![0]).toBeCloseTo(3.4 / tall, 6);
});

test("the outside is outside", () => {
  const volume = ({ faces, points }: { faces: readonly (readonly number[])[]; points: readonly Vec[] }) =>
    faces.reduce((sum, f) => sum + f.slice(2).reduce((s, _, j) => s + dot(points[f[0]!]!, cross(points[f[j + 1]!]!, points[f[j + 2]!]!)) / 6, 0), 0);
  const ball = sphere(10, "#ffffff");
  expect(volume(ball)).toBeGreaterThan(0);
  // Ink is larger and shows its inside.
  expect(volume(inkOf(ball, 2))).toBeLessThan(-volume(ball));
  expect(inkOf(ball, 2).color).toBe(INK);
  expect(volume(pipe([[0, 4], [1, 4]], "#ffffff"))).toBeGreaterThan(0);
  const square = (y: number): Vec[] => [[1, y, 1], [1, y, -1], [-1, y, -1], [-1, y, 1]];
  expect(volume(loft([square(0), square(2)], "#ffffff"))).toBeCloseTo(8, 6);
});
