import type { Key, Mood, Motion } from "../core/motion";
import type { Vec } from "../core/math";
import type { Prop } from "../core/props";
import type { Arm, Hand, Leg, Pose, Spot } from "../core/pose";
import { touchOf } from "../poses";

/** A motion that comes with it. */
export interface Entry {
  /** Chinese, then English. */
  name: readonly [string, string];
  /** The second that shows best what it is, and from where: like `camera.around`. */
  moment: number;
  around?: number;
  motion: Motion;
}
export type Library = Record<string, Entry>;

// Short ways to write a limb, both limbs, and a pose that is further on.
export const arm = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => ({ bend, lift, toward, ...more });
/** To the front, or to the back below 0, the knee, and the foot. `out` is to the side. */
export function leg(hip: number, bend = 0, foot = 0, out = 0): Leg {
  const toward = out || !hip ? Math.round(Math.atan2(hip, out || 1e-9) * 57.2958) : hip < 0 ? -90 : 90;
  return { bend, foot, lift: Math.round(Math.hypot(hip, out)), toward: hip || out ? toward : 0 };
}
/** The hip and the knee that bring the ankle here, seen from the hip, in leg lengths. A thigh is a little longer than a shin. */
export function legTo(front: number, up: number, foot = 0): Leg {
  const [a, b] = [0.52, 0.48];
  const d = Math.min(0.998, Math.max(0.15, Math.hypot(front, up)));
  const deg = (cos: number) => (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
  return leg((Math.atan2(front, -up) * 180) / Math.PI + deg((a * a + d * d - b * b) / (2 * a * d)), 180 - deg((a * a + b * b - d * d) / (2 * a * b)), foot);
}
export const arms = (left: Arm, right: Arm = left) => ({ left, right });
export const legs = (left: Leg, right: Leg = left) => ({ leftLeg: left, rightLeg: right });
/** This hand is there. All is written for the left one, the right one does it as in a mirror. */
export function on(side: "left" | "right", at: Spot, offset: Vec = [0, 0, 0], { hand = "relaxed", ...way }: { hand?: Hand; fingers?: Vec; palm?: Vec } = {}): Arm {
  const own = touchOf(at, side);
  const mirror = ([x, y, z]: Vec): Vec => (side === "left" ? [x, y, z] : [0 - x, y, z]);
  return { hand, touch: { at, fingers: way.fingers ? mirror(way.fingers) : own.fingers, offset: mirror(offset), palm: way.palm ? mirror(way.palm) : own.palm } };
}
/** Palm on palm before the chest, or around something small. */
export const palms = (up = 0, front = 34): Pose => arms(on("left", "chest", [8, up, front], { fingers: [-0.3, 0.8, 0.5], hand: "open", palm: [-1, 0, 0] }), on("right", "chest", [8, up, front], { fingers: [-0.3, 0.8, 0.5], hand: "open", palm: [-1, 0, 0] }));
/** A phone in this hand, and looking at it. */
export const phone = (side: "left" | "right") => on(side, "chest", [12, 8, 40], { fingers: [-0.2, 0.8, 0.55], palm: [-0.3, 0.45, -0.85] });
/** Ready to fight: the left side in front, both fists up. */
export const GUARD: Pose = {
  head: { nod: 4, turn: 14 }, left: arm(52, 78, 112, { hand: "fist", roll: 0 }), leftLeg: leg(24, 30, 0, 6), right: arm(34, 70, 132, { hand: "fist", roll: 0 }), rightLeg: leg(-14, 24, -20, 10), torso: { lean: 10, turn: -24 },
};
/** One pose: it only breathes. */
export const stay = (pose: Pose, name: readonly [string, string], around: number, props?: readonly Prop[], mood: Mood = "calm"): Entry => ({ around, moment: 0, motion: { keys: [{ at: 0, mood, pose }], ...(props && { props }), seconds: 3 }, name });
/** Drinks from what the left hand holds. */
export function sips(mood: Mood): Key[] {
  const low = arm(34, 74, 82, { hand: "fist", roll: 0 });
  const up = (tip: number) => on("left", "mouth", [10, -6, 14 + tip * 0.1], { fingers: [-0.8, 0.1 + tip * 0.012, 0.1], hand: "fist", palm: [-0.1, -tip * 0.014, -1] });
  return [
    { at: 0, pose: { left: low } }, { at: 0.8, over: 0.6, pose: { left: up(0), head: { nod: 2 } } }, { at: 1.15, over: 0.3, pose: { left: up(30), head: { nod: -14 }, torso: { lean: -4 } } },
    { at: 1.7, over: 0.3, pose: { left: up(34), head: { nod: -18 }, torso: { lean: -5 } } }, { at: 2.4, mood, over: 0.55, pose: { left: low, head: { nod: -4 } } },
  ];
}
export const gone = (front: number, pose: Pose = {}, left = 0): Pose => ({ ...pose, go: left ? { front, left } : { front } });
/** The keys of a loop, evenly spread: `p` goes from 0 to 1. */
export const evenly = (count: number, seconds: number, pose: (p: number, i: number) => Pose, mood: Mood = "calm"): Key[] =>
  Array.from({ length: count }, (_, i) => ({ at: (i / count) * seconds, mood, pose: pose(i / count, i) }));
/** 1 at the start of the round, -1 half way. `by` starts it later. */
export const swing = (p: number, by = 0) => Math.cos((p + by) * 2 * Math.PI);
/** Numbers that were worked out are long. Four digits are enough, and the JSON stays easy to read. */
export const rounded = <T>(all: T): T => JSON.parse(JSON.stringify(all, (_, v: unknown) => (typeof v === "number" ? Math.round(v * 1e4) / 1e4 : v))) as T;
export const tidy = <T extends Library>(group: T): T => rounded(group);
