import type { Body } from "./body";
import type { Pose } from "./pose";
import type { Vec } from "./math";
import { add, mixVec, mul, sub } from "./math";
import type { Blend, Bones } from "./solve";
import { MOTIONS } from "../presets";
import { between, feet, only, poseOf, solveBlend, through } from "./solve";

/** The head that comes with it knows these four. A head of your own can know others. */
export type Mood = "calm" | "smile" | "surprised" | "doubt" | (string & {});
/** The pose is reached at `at`, after moving for `over` seconds, and held until the next key starts. */
export interface Key {
  at: number;
  /** In a motion that is a loop itself only `at` counts. */
  over?: number;
  pose?: Pose;
  /**
   * From here on it does this, until the next key: a loop of `MOTIONS`, or one of
   * your own. What is in `pose` is used instead of that part of it, so a walk with
   * a `left` arm is a walk that waves.
   */
  loop?: LoopName | Motion;
  mood?: Mood;
  ease?: keyof typeof EASE;
}
export type LoopName = "walk" | "run";
export interface Motion {
  seconds: number;
  keys: readonly Key[];
  /** For a walk: goes through the keys without stopping, and from the last one on to the first. */
  loop?: boolean;
}

export const EASE = {
  in: (p: number) => p ** 3,
  inOut: (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  out: (p: number) => 1 - (1 - p) ** 3,
};

/** The loop of a key, with the key's own pose over it. */
function loopOf({ loop, pose = {} }: Key): Motion | null {
  if (!loop) return null;
  const motion: Motion = typeof loop === "string" ? MOTIONS[loop] : loop;
  return { ...motion, keys: motion.keys.map((k) => ({ ...k, pose: { ...k.pose, ...pose } })), loop: true };
}
/** When it starts to move to a key: never before it got to the one before. */
const startOf = (keys: readonly Key[], i: number) => (i === 0 ? keys[0]!.at : Math.max(keys[i]!.at - (keys[i]!.over ?? 0), keys[i - 1]!.at));
const easeOf = (keys: readonly Key[], i: number, time: number) => {
  const start = startOf(keys, i);
  return EASE[keys[i]!.ease ?? "inOut"](i === 0 ? 1 : Math.min(1, Math.max(0, (time - start) / (keys[i]!.at - start || 1e-6))));
};

/** What is between which poses at a time. */
function moment({ keys, loop, seconds }: Motion, time: number): { blend: Blend; from: Key; to: Key; p: number } {
  if (loop && keys.length > 1) {
    const n = keys.length;
    const t = ((time % seconds) + seconds) % seconds;
    // Keys before the first and after the last come from the round before and the next one.
    const key = (k: number) => ({ ...keys[(k + n) % n]!, at: keys[(k + n) % n]!.at + Math.floor(k / n) * seconds });
    const i = keys.findLastIndex((k) => k.at <= t);
    const four = [key(i - 1), key(i), key(i + 1), key(i + 2)] as const;
    const [a, b, c, d] = four;
    return { blend: through([a.pose ?? {}, b.pose ?? {}, c.pose ?? {}, d.pose ?? {}], [a.at, b.at, c.at, d.at], t), from: b, p: (t - b.at) / (c.at - b.at), to: c };
  }
  let i = 0;
  while (i + 1 < keys.length && time >= startOf(keys, i + 1)) i += 1;
  const blendOf = (k: number): Blend => {
    const inner = loopOf(keys[k]!);
    return inner ? moment(inner, time - startOf(keys, k)).blend : only(keys[k]!.pose ?? {});
  };
  const from = Math.max(0, i - 1);
  const p = easeOf(keys, i, time);
  return { blend: between(blendOf(from), blendOf(i), p), from: keys[from]!, p, to: keys[i]! };
}

/** One moment. Only the time decides, so frames can be asked for in any order. */
export function sample(motion: Motion, body: Body, time: number): { bones: Bones; mood: Mood; blink: number } {
  const { blend, from, to, p } = moment(motion, time);
  const inBlink = (time % 3.1) - 2.4;
  return {
    blink: inBlink > 0 && inBlink < 0.16 ? Math.sin((inBlink / 0.16) * Math.PI) : 0,
    bones: solveBlend(body, blend),
    mood: (p < 0.5 ? from.mood : to.mood) ?? "calm",
  };
}

/** The angles of a moment between keys, to make a key of it. */
export function poseAt(motion: Motion, time: number): Pose {
  return poseOf(moment(motion, time).blend);
}

/**
 * How far the walks and runs have gone by then. `sample` keeps the figure in one
 * place: move it by this, or the ground by the opposite, and its feet do not
 * slide. The speed is the one of the foot that stands, so a longer leg goes further.
 */
export function travel(motion: Motion, body: Body, time: number): Vec {
  if (motion.loop) return mul(speedOf(motion, body), time);
  const { keys } = motion;
  if (!keys.some((k) => k.loop)) return [0, 0, 0];
  const speeds = keys.map((k): Vec => {
    const inner = loopOf(k);
    return inner ? speedOf(inner, body) : [0, 0, 0];
  });
  let gone: Vec = [0, 0, 0];
  keys.forEach((key, i) => {
    const start = startOf(keys, i);
    const end = Math.min(time, i + 1 < keys.length ? startOf(keys, i + 1) : Infinity);
    if (end <= start) return;
    // While it changes, a part of one speed and a part of the other.
    const changed = Math.min(end, key.at);
    const STEPS = 24;
    for (let k = 0; k < STEPS && changed > start; k += 1) {
      const dt = (changed - start) / STEPS;
      gone = add(gone, mul(mixVec(speeds[Math.max(0, i - 1)]!, speeds[i]!, easeOf(keys, i, start + (k + 0.5) * dt)), dt));
    }
    gone = add(gone, mul(speeds[i]!, Math.max(0, end - Math.max(start, changed))));
  });
  return gone;
}
/** Of a loop, in a second. */
function speedOf(motion: Motion, body: Body): Vec {
  const COUNT = 60;
  const dt = motion.seconds / COUNT;
  const all = Array.from({ length: COUNT + 1 }, (_, i) => feet(body, moment(motion, i * dt).blend));
  let gone: Vec = [0, 0, 0];
  let standing = 0;
  for (let i = 0; i < COUNT; i += 1) {
    const [a, b] = [all[i]!, all[i + 1]!];
    if (a.isInAir || b.isInAir) continue;
    const height = (k: number) => a.soles[k]![1] + b.soles[k]![1];
    const planted = a.soles.reduce((best, _, k) => (height(k) < height(best) ? k : best), 0);
    const [x, , z] = sub(a.soles[planted]!, b.soles[planted]!);
    gone = add(gone, [x, 0, z]);
    standing += dt;
  }
  return mul(gone, 1 / (standing || 1));
}
