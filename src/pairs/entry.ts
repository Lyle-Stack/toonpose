import type { Vec } from "../core/math";
import type { Key, LoopName, Mood, Motion } from "../core/motion";
import type { Pair, Pass, Who } from "../core/pair";
import type { Arm, Hand, HoldSpot, Pose } from "../core/pose";
import type { Anchor } from "../core/props";
import { arm, leg, rounded } from "../motions/entry";
import { MOTIONS } from "../presets";

/** One with two that comes with it. The first one is on the left and looks to the right. */
export interface PairEntry {
  /** Chinese, then English. */
  name: readonly [string, string];
  /** The second that shows best what it is, and from where: like `camera.around`. */
  moment: number;
  around?: number;
  pair: Pair;
}
export type PairLibrary = Record<string, PairEntry>;
export const tidy = <T extends PairLibrary>(group: T): T => rounded(group);

/** A hand on the other one. Left, up and front are those of the other one. With "middle" front is to the other one. */
export const hold = (at: HoldSpot, offset: Vec, fingers: Vec, palm: Vec, hand: Hand = "relaxed"): Arm => ({ hand, hold: { at, fingers, offset, palm } });
export const fist = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "fist", roll: 0, ...more });
export const open = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "open", ...more });
/** A pose that is reached at this second. */
export const to = (at: number, pose: Pose, mood: Mood = "calm", over = 0.4, more: Partial<Key> = {}): Key => ({ at, mood, over, pose, ...more });
/** One motion for each, as long as each other. */
export const once = (seconds: number, a: readonly Key[], b: readonly Key[], near: Pair["near"], more: Partial<Pair> = {}): Pair => ({ a: { keys: a, seconds }, b: { keys: b, seconds }, near, ...more });
/** Its feet do not move this one: it falls, it is thrown, it is pulled. */
export const still = (pair: Pair, ...who: readonly Who[]): Pair => ({ ...pair, ...Object.fromEntries(who.map((x) => [x, { ...pair[x], speed: 0 }])) });
/** The same without an end, in one place. */
export const round = (seconds: number, a: readonly Key[], b: readonly Key[], near: Pair["near"], more: Partial<Pair> = {}): Pair =>
  ({ a: { keys: a, loop: true, seconds, speed: 0 }, b: { keys: b, loop: true, seconds, speed: 0 }, near, ...more });
/** To the camera in front, for the one on the left and the one on the right. */
export const FRONT = { a: { facing: -90 }, b: { facing: 90 } } as const satisfies Record<Who, Pose>;
/** One of the loops, with this pose over it. In `seconds`, or the other way around. */
export function going(name: LoopName, over: Pose, { back = false, mood, seconds = MOTIONS[name].seconds }: { back?: boolean; mood?: Mood; seconds?: number } = {}): Motion {
  const motion: Motion = MOTIONS[name];
  const k = seconds / motion.seconds;
  const time = (at: number) => at * k;
  const keys = motion.keys.map((key): Key => ({ ...key, at: time(back ? (motion.seconds - key.at) % motion.seconds : key.at), ...(mood && { mood }), pose: { ...key.pose, ...over } }));
  return {
    ...motion, keys: keys.sort((x, y) => x.at - y.at), seconds, ...(motion.speed && { speed: motion.speed / k }),
    ...(motion.props && { props: motion.props.map((p) => ({ ...p, ...(p.path && { path: p.path.map((s) => ({ ...s, at: time(s.at) })) }) })) }),
  };
}
export const has = (at: number, who: Who, on: Anchor | "floor", arc = 0): Pass => ({ at, on, who, ...(arc && { arc }) });

export const SIT: Pose = { leftLeg: leg(88, 88, 0, 6), rightLeg: leg(88, 88, 0, 6), seat: 1 };
export const WIDE: Pose = { leftLeg: leg(8, 8, 0, 12), rightLeg: leg(8, 8, 0, 12) };
/** The left foot in front. */
export const STEP: Pose = { leftLeg: leg(24, 26, 0, 5), rightLeg: leg(-16, 18, -20, 8) };
/** On its back on the floor. */
export const DOWN: Pose = { left: open(80, 0, 20), leftLeg: leg(4, 6, -20, 10), right: open(70, 0, 30), rightLeg: leg(30, 56, 0, 10), whole: { rest: 1, tip: -90 } };
export const REEL: Pose = { left: open(58, 20, 30), leftLeg: leg(30, 24), right: open(50, -10, 30), rightLeg: leg(-22, 34, -16, 8) };
