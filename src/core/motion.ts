import type { Body } from "./body";
import type { Pose } from "./pose";
import type { Vec } from "./math";
import { RAD, add, mix, mixVec, mul, sub } from "./math";
import type { LOOPS } from "../motions/loops";
import type { Prop } from "./props";
import type { Blend, Bones, Other, Stance } from "./solve";
import { MOTIONS } from "../presets";
import { between, bezier, only, poseOf, solveBlend, stanceOf, stepOf, through } from "./solve";

/** The head that comes with it knows these. A head of your own can know others. */
export type Mood = "calm" | "smile" | "surprised" | "doubt" | "sad" | "angry" | "sleep" | (string & {});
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
  /** Goes through this pose without stopping. The next key then starts from here, whatever its `over` is. */
  pass?: boolean;
}
/** Everything in `MOTIONS` that is a loop. */
export type LoopName = (typeof LOOPS)[number];
export interface Motion {
  seconds: number;
  keys: readonly Key[];
  /** For a walk: goes through the keys without stopping, and from the last one on to the first. */
  loop?: boolean;
  /**
   * How fast a loop goes to where it looks, in leg lengths a second. Without it the
   * foot that stands decides. 0 stays in its place: then only `go` moves it, also
   * when it is not a loop. Good for who falls, or is thrown.
   */
  speed?: number;
  /** How fast a loop goes up, in leg lengths a second: stairs, a ladder, a rope. */
  climb?: number;
  /** Things to show what it is about: a chair, a ball. Leave them out of the drawing and nothing else changes. */
  props?: readonly Prop[];
}

export const EASE = {
  in: (p: number) => p ** 3,
  /** The same speed all the way. */
  even: (p: number) => p,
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
const startOf = (keys: readonly Key[], i: number) => (i === 0 ? keys[0]!.at : keys[i - 1]!.pass ? keys[i - 1]!.at : Math.max(keys[i]!.at - (keys[i]!.over ?? 0), keys[i - 1]!.at));
const easeOf = (keys: readonly Key[], i: number, time: number) => {
  const start = startOf(keys, i);
  return EASE[keys[i]!.ease ?? "inOut"](i === 0 ? 1 : Math.min(1, Math.max(0, (time - start) / (keys[i]!.at - start || 1e-6))));
};

/** How far a loop is in its round, from 0 to 1: this motion, or the one that a key of it has going. */
export function phaseAt({ keys, loop, seconds }: Motion, time: number): number {
  const part = (t: number, of: number) => (((t % of) + of) % of) / of;
  if (loop) return part(time, seconds);
  let i = keys.length - 1;
  while (i > 0 && time < startOf(keys, i)) i -= 1;
  // While it gets out of one that one still goes on.
  const k = keys[i]!.loop ? i : i - 1;
  const inner = keys[k] && loopOf(keys[k]);
  return inner ? part(time - startOf(keys, k), inner.seconds) : 0;
}

/** What is between which poses at a time. */
function moment({ keys, loop, seconds }: Motion, time: number): { blend: Blend; from: Key; to: Key; p: number } {
  if (loop && keys.length > 1) {
    const n = keys.length;
    const t = ((time % seconds) + seconds) % seconds;
    // Who turns on and on is a turn further every round, and does not turn back for the next one.
    const back = (keys[n - 1]!.pose?.facing ?? 0) - (keys[0]!.pose?.facing ?? 0);
    const turned = Math.abs(back) > 180 ? Math.sign(back) * 360 : 0;
    const round = Math.floor(time / seconds);
    // Keys before the first and after the last come from the round before and the next one.
    const key = (k: number): Key => {
      const own = keys[(k + n) % n]!;
      const more = Math.floor(k / n);
      return { ...own, at: own.at + more * seconds, ...(turned && { pose: { ...own.pose, facing: (own.pose?.facing ?? 0) + (round + more) * turned } }) };
    };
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
  const [a, b] = [keys[from]!, keys[i]!];
  const isThrough = (k: number) => !!keys[k]!.pass && k > 0 && k + 1 < keys.length;
  if (i === 0 || time >= b.at || !(isThrough(from) || isThrough(i))) return { blend: between(blendOf(from), blendOf(i), p), from: a, p, to: b };
  // Out of one pose and into the next with the speed that the ones around them give.
  const start = startOf(keys, i);
  const third = (b.at - start) / 3;
  const line = (time - start) / (b.at - start);
  return {
    blend: bezier(
      [blendOf(Math.max(0, from - 1)), blendOf(from), blendOf(i), blendOf(Math.min(keys.length - 1, i + 1))],
      isThrough(from) ? third / (b.at - keys[from - 1]!.at) : 0,
      isThrough(i) ? third / (keys[i + 1]!.at - start) : 0,
      line
    ),
    from: a, p: line, to: b,
  };
}

/** One moment. Only the time decides, so frames can be asked for in any order. */
export function sample(motion: Motion, body: Body, time: number, other?: Other): { bones: Bones; mood: Mood; blink: number } {
  const { blend, from, to, p } = moment(motion, time);
  const inBlink = (time % 3.1) - 2.4;
  return {
    blink: inBlink > 0 && inBlink < 0.16 ? Math.sin((inBlink / 0.16) * Math.PI) : 0,
    bones: solveBlend(body, blend, other),
    mood: (p < 0.5 ? from.mood : to.mood) ?? "calm",
  };
}

/** What is between which poses at a time, for what is not in the bones. */
export const blendAt = (motion: Motion, time: number): Blend => moment(motion, time).blend;

/** The angles of a moment between keys, to make a key of it. */
export function poseAt(motion: Motion, time: number): Pose {
  return poseOf(moment(motion, time).blend);
}

/**
 * How far it has gone by then. `sample` keeps the hips in one place: move the
 * figure by this, or the ground by the opposite, and nothing that is on the
 * ground slides. It comes from the feet, so a longer leg goes further, and from
 * `go` for what a jump or a slide adds.
 */
export function travel(motion: Motion, body: Body, time: number): Vec {
  const { table, round } = wayOf(motion, body);
  const { seconds, loop } = motion;
  const rounds = loop ? Math.floor(time / seconds) : 0;
  const at = Math.min(table.length - 1, Math.max(0, ((time - rounds * seconds) / seconds) * (table.length - 1)));
  const i = Math.min(table.length - 2, Math.floor(at));
  return add(mul(round, rounds), mixVec(table[i]!, table[i + 1]!, at - i));
}

interface Way {
  /** Where it is, at even steps from the start to the end. */
  table: Vec[];
  /** How much further it is after every round. */
  round: Vec;
}
// Working this out takes some time, and it is asked for every frame. A motion and
// a body are never changed, a change makes a new one.
const ways = new WeakMap<Motion, WeakMap<Body, Way>>();
function wayOf(motion: Motion, body: Body): Way {
  const known = ways.get(motion) ?? new WeakMap<Body, Way>();
  ways.set(motion, known);
  const way = known.get(body) ?? (motion.loop && motion.keys.length > 1 ? upward(motion, body, wayOfLoop(motion, body)) : wayOfOnce(motion, body));
  known.set(body, way);
  return way;
}
function upward({ climb, seconds }: Motion, body: Body, way: Way): Way {
  if (!climb) return way;
  const up = climb * seconds * (body.thigh + body.shin);
  return { round: add(way.round, [0, up, 0]), table: way.table.map((v, i) => add(v, [0, (up * i) / (way.table.length - 1), 0])) };
}
function wayOfLoop(motion: Motion, body: Body): Way {
  const { seconds, speed } = motion;
  const round = mul(speed ? frontOf(moment(motion, 0).blend, speed * (body.thigh + body.shin)) : speed === 0 ? [0, 0, 0] : speedOf(motion, body), seconds);
  if (speed !== 0) return { round, table: [[0, 0, 0], round] };
  // In its place it can still go to and fro, but it always comes back.
  const COUNT = Math.max(24, Math.ceil(seconds * 60));
  const all = Array.from({ length: COUNT + 1 }, (_, i) => stanceOf(body, moment(motion, (i / COUNT) * seconds).blend));
  let gone: Vec = [0, 0, 0];
  const raw = all.map((stance, i) => (gone = i ? add(gone, stepOf(body, all[i - 1]!, stance).by) : gone));
  return { round, table: raw.map((v, i) => sub(v, mul(gone, i / COUNT))) };
}
function wayOfOnce(motion: Motion, body: Body): Way {
  const { keys, seconds } = motion;
  const COUNT = Math.max(1, Math.ceil(seconds * 60));
  const speeds = keys.map((k): Vec | null => {
    const inner = loopOf(k);
    return inner && mul(travel(inner, body, inner.seconds), 1 / inner.seconds);
  });
  const dt = seconds / COUNT;
  let gone: Vec = [0, 0, 0];
  let before: Stance | null = null;
  const table = Array.from({ length: COUNT + 1 }, (_, n): Vec => {
    const { blend, from, to, p } = moment(motion, n * dt);
    // Nobody stands on the ground of a loop alone: that has its own speed.
    const isLoopOnly = !!to.loop && (p >= 1 || !!from.loop);
    const stance = isLoopOnly ? null : stanceOf(body, blend);
    const steps: Vec = stance && before && motion.speed !== 0 ? stepOf(body, before, stance).by : [0, 0, 0];
    if (n > 0) {
      const [a, b] = [from, to].map((k) => speeds[keys.indexOf(k)] ?? null) as [Vec | null, Vec | null];
      gone = add(gone, mixVec(a ? mul(a, dt) : steps, b ? mul(b, dt) : steps, Math.min(1, Math.max(0, p))));
    }
    before = stance;
    const leg = body.thigh + body.shin;
    const [left, front] = [(x: Pose) => x.go?.left ?? 0, (x: Pose) => x.go?.front ?? 0].map((get) => blend.join(blend.poses.map(get), mix) * leg) as [number, number];
    return add(gone, [left, 0, front]);
  });
  return { round: [0, 0, 0], table };
}
/** To where it looks. */
function frontOf(blend: Blend, far: number): Vec {
  const facing = blend.join(blend.poses.map((x) => x.facing ?? 0), mix) * RAD;
  return [Math.sin(facing) * far, 0, Math.cos(facing) * far];
}
/** Of a loop, in a second: as fast as what stands on the ground goes back. */
function speedOf(motion: Motion, body: Body): Vec {
  const COUNT = 60;
  const dt = motion.seconds / COUNT;
  const all = Array.from({ length: COUNT + 1 }, (_, i) => stanceOf(body, moment(motion, i * dt).blend));
  let gone: Vec = [0, 0, 0];
  let standing = 0;
  for (let i = 0; i < COUNT; i += 1) {
    const { by, isUp } = stepOf(body, all[i]!, all[i + 1]!);
    if (isUp) continue;
    gone = add(gone, by);
    standing += dt;
  }
  return mul(gone, 1 / (standing || 1));
}
