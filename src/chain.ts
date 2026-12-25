import { BODIES } from "./core/body";
import type { Key, Motion } from "./core/motion";
import { poseAt } from "./core/motion";
import type { Pose } from "./core/pose";
import type { Prop } from "./core/props";
import { propsAt } from "./core/props";
import { MOTIONS, type MotionName } from "./presets";

export interface Step {
  /** One of the library, or one of your own. */
  motion: MotionName | Motion;
  /** How long a loop goes on. Without it, one round. The others always play once. */
  seconds?: number;
}
export interface Chain {
  motion: Motion;
  /** When each step begins, after the figure got into it. */
  starts: number[];
}
const tidy = (v: number) => Math.round(v * 1e4) / 1e4 + 0;
const rounds = (deg: number) => Math.round(deg / 360) * 360;

/**
 * Several motions as one. Each starts where the one before ended and goes on in that direction, and what stands around
 * or is held is only there in its own step. `over` is how long the figure takes from one to the next: without it a
 * little longer when it has to sit down or get up.
 */
export function chain(steps: readonly Step[], over?: number): Chain {
  const keys: Key[] = [];
  const props: Prop[] = [];
  const starts: number[] = [];
  let end = 0;
  /** Where the last one left it: standing, however it got there. */
  let from = { facing: 0, front: 0, left: 0, side: 0, tip: 0 };
  let before: Pose = {};
  for (const { motion: which, seconds } of steps) {
    const { props: things = [], ...m }: Motion = typeof which === "string" ? MOTIONS[which] : which;
    const first = m.keys[0]?.pose ?? {};
    const isFirst = !keys.length;
    // It goes on to where the figure looks, not to where it looked when it was alone.
    const by = isFirst ? 0 : from.facing - (first.facing ?? 0);
    const [cos, sin] = [Math.cos, Math.sin].map((f) => f((by * Math.PI) / 180)) as [number, number];
    /** The same pose, seen from there. */
    const placed = (pose: Pose = {}): Pose => {
      const { front = 0, left = 0 } = pose.go ?? {};
      const go = { front: tidy(from.front + front * cos - left * sin), left: tidy(from.left + front * sin + left * cos) };
      const facing = tidy(by + (pose.facing ?? 0));
      const { side = 0, tip = 0, ...rest } = pose.whole ?? {};
      const whole = { ...rest, side: from.side + side, tip: from.tip + tip };
      const { facing: _f, go: _g, whole: _w, ...own } = pose;
      return { ...own, ...(facing && { facing }), ...((go.front || go.left) && { go }), ...(Object.values(whole).some(Boolean) && { whole }) };
    };
    const wanted = isFirst ? 0 : (over ?? (isFar(before, placed(first)) ? 0.6 : 0.35));
    // A run-up is already going too. After whole rounds its steps are where the jump needs them.
    const runUp = m.loop ? undefined : m.keys[0]?.loop;
    const round = runUp && (typeof runUp === "string" ? MOTIONS[runUp] : runUp).seconds;
    const change = round ? Math.ceil(tidy(wanted / round)) * round : wanted;
    const start = tidy(end + change);
    // A loop is already going while the figure gets into it.
    const zero = tidy(start - change);
    end = tidy(start + (m.loop ? (seconds ?? m.seconds) : m.seconds));

    let last: Pose;
    if (m.loop) {
      const moved: Motion = { ...m, keys: m.keys.map((k) => ({ ...k, pose: placed(k.pose) })) };
      // By its name it is much shorter as JSON. What a loop says about these itself would be lost, though.
      const isPlain = typeof which === "string" && !m.keys.some(({ pose }) => pose?.facing || pose?.go || pose?.whole);
      keys.push({ at: start, mood: m.keys[0]!.mood, ...(change && { over: change }), ...(isPlain ? { loop: which as Key["loop"], pose: placed() } : { loop: moved }) });
      last = poseAt(moved, end - zero);
      // Somebody who turns or floats to and fro comes back to where it was.
      from = { ...from, facing: tidy(from.facing + rounds((last.facing ?? 0) - from.facing)) };
    } else {
      m.keys.forEach((k, i) => {
        const { pass, over: own, ...rest } = k;
        const time = i ? own : change || undefined;
        keys.push({ ...rest, at: tidy(start + k.at), ...(time !== undefined && { over: time }), ...(pass && i < m.keys.length - 1 && { pass }), pose: placed(k.pose) });
      });
      last = keys.at(-1)!.pose!;
      const { facing = 0, go, whole } = last;
      from = { ...from, facing: tidy(facing + rounds(whole?.spin ?? 0)), front: go?.front ?? 0, left: go?.left ?? 0 };
    }
    // A flip is done and stays. Who lies, hangs head down or leans gets upright again, the short way.
    from = { ...from, side: rounds(last.whole?.side ?? 0), tip: rounds(last.whole?.tip ?? 0) };
    before = last;

    const count = m.loop ? Math.ceil((end - zero) / m.seconds) : 1;
    for (const { by: when, path, ...p } of things) {
      const stops = path && Array.from({ length: count }, (_, r) => path.map((s) => ({ ...s, at: tidy((m.loop ? zero + r * m.seconds : start) + s.at) }))).flat();
      props.push({ ...p, ...(when !== undefined && { by: tidy(Math.min(start + when, end)) }), during: [start, end], ...(stops && { path: stops }) });
    }
    starts.push(start);
  }
  const motion: Motion = { keys, seconds: end };
  return { motion: props.length ? { ...motion, props: joined(motion, props, starts) } : motion, starts };
}

/** From one to the other it has to sit down, lie down, let go or get up. */
function isFar(a: Pose, b: Pose): boolean {
  const tilt = (p: Pose, key: "side" | "tip") => p.whole?.[key] ?? 0;
  return (["fly", "hang", "seat"] as const).some((key) => !a[key] !== !b[key]) || !a.whole?.rest !== !b.whole?.rest || (["side", "tip"] as const).some((key) => Math.abs(tilt(a, key) - tilt(b, key)) > 40);
}

/** The chair of one step is still the chair of the next one, if that has the same one in the same place. */
function joined(motion: Motion, props: readonly Prop[], starts: readonly number[]): Prop[] {
  const places = propsAt({ ...motion, props: props.map(({ during: _, path: __, ...p }) => p) }, BODIES.toon, 0);
  const what = ({ by, during: _, ...p }: Prop) => JSON.stringify([by === undefined, p]);
  const isThere = (i: number, k: number) => {
    const [a, b] = [places[i]!, places[k]!];
    return Math.hypot(...a.at.map((v, n) => v - b.at[n]!)) < 8 && Math.abs(a.turn.reduce((sum, v, n) => sum + v * b.turn[n]!, 0)) > 0.999;
  };
  // It opens at its `by`. One that is open already is not the one that is still shut.
  const isDoor = (p: Prop) => p.is === "door";
  const stepOf = (p: Prop) => starts.indexOf(p.during![0]);
  /** `step` is the last one it is in. */
  const all: { prop: Prop; i: number; step: number }[] = [];
  props.forEach((prop, i) => {
    const step = stepOf(prop);
    const known = prop.path ? undefined : all.find((o) => o.step === step - 1 && (!isDoor(o.prop) || o.prop.by! >= o.prop.during![1]) && what(o.prop) === what(prop) && (prop.by === undefined || isThere(o.i, i)));
    if (known) Object.assign(known, { prop: { ...known.prop, by: isDoor(prop) ? prop.by : known.prop.by, during: [known.prop.during![0], prop.during![1]] }, step });
    else all.push({ i, prop, step });
  });
  return all.map(({ prop }) => prop);
}
