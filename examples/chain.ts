// Several motions of the library, one after the other: bun examples/chain.ts
import { BODIES, MOTIONS, propsAt } from "toonpose";
import type { Body, Key, Motion, MotionName, Placed, Pose, Prop } from "toonpose";
import { figureAt, save, viewBoxOf } from "./draw";

/** For a loop say how long it goes on. */
export interface Part { name: MotionName; seconds?: number }

/**
 * One motion out of many. Each one starts where the one before ended: it stays where it jumped to, and does not
 * turn back after a flip. `spans` says from when to when each prop belongs to what is going on.
 */
export function chain(parts: readonly Part[], over = 0.35): { motion: Motion; spans: [number, number][]; starts: number[] } {
  const keys: Key[] = [];
  const props: Prop[] = [];
  const spans: [number, number][] = [];
  const starts: number[] = [];
  let end = 0;
  /** Where the last one ended. */
  let last: Pose = {};
  for (const { name, seconds } of parts) {
    const m: Motion = MOTIONS[name];
    const start = keys.length ? end + over : 0;
    const from = last;
    const angle = (((from.facing ?? 0) + (from.whole?.spin ?? 0)) * Math.PI) / 180;
    /** The same pose, seen from there. */
    const moved = (pose: Pose = {}): Pose => {
      const { front = 0, left = 0 } = pose.go ?? {};
      const go = { front: (from.go?.front ?? 0) + front * Math.cos(angle) - left * Math.sin(angle), left: (from.go?.left ?? 0) + front * Math.sin(angle) + left * Math.cos(angle) };
      const facing = (from.facing ?? 0) + (pose.facing ?? 0);
      const [a, b] = [from.whole ?? {}, pose.whole ?? {}];
      const whole = { ...b, side: (a.side ?? 0) + (b.side ?? 0), spin: (a.spin ?? 0) + (b.spin ?? 0), tip: (a.tip ?? 0) + (b.tip ?? 0) };
      return { ...pose, ...(facing && { facing }), ...((go.front || go.left) && { go }), ...((whole.rest || whole.side || whole.spin || whole.tip) && { whole }) };
    };
    if (m.loop) keys.push({ at: start, loop: m, mood: m.keys[0]!.mood, over: start && over, pose: moved() });
    else m.keys.forEach((k, i) => keys.push({ ...k, at: start + k.at, over: i ? k.over : start && over, pass: i < m.keys.length - 1 && k.pass, pose: moved(k.pose) }));
    end = start + (m.loop ? (seconds ?? m.seconds) : m.seconds);
    const { facing, go, whole = {} } = keys.at(-1)!.pose!;
    // Somebody who lies gets up again. A flip and a turn are done, and stay.
    const done = (v = 0) => (whole.rest ? Math.round(v / 360) * 360 : v);
    last = { facing, go, whole: { side: done(whole.side), spin: done(whole.spin), tip: done(whole.tip) } };
    // A loop is already going while the figure gets into it.
    const zero = m.loop && start ? start - over : start;
    const rounds = m.loop ? Math.ceil((end - zero) / m.seconds) : 1;
    for (const p of m.props ?? []) {
      const path = p.path && Array.from({ length: rounds }, (_, r) => p.path!.map((s) => ({ ...s, at: zero + r * m.seconds + s.at }))).flat();
      props.push({ ...p, ...(p.by !== undefined && { by: start + p.by }), ...(path && { path }) });
      // A chair is there all the time. A cup is only there while somebody drinks.
      spans.push(p.by !== undefined ? [0, Infinity] : [start, end]);
    }
    starts.push(start);
  }
  return { motion: { keys, props, seconds: end }, spans, starts };
}

/** Only the props that belong to this moment. */
export const propsOf = ({ motion, spans }: Pick<ReturnType<typeof chain>, "motion" | "spans">, body: Body, time: number): Placed[] =>
  propsAt(motion, body, time).filter((_, i) => spans[i]![0] <= time && time < spans[i]![1]);

export const STORY = [{ name: "runSkidStop" }, { name: "backflip" }, { name: "dribble", seconds: 2 }, { name: "cheerLoop", seconds: 1.5 }] as const satisfies readonly Part[];

if (import.meta.main) {
  const all = chain(STORY);
  const camera = { above: 6, around: -60 };
  const box = viewBoxOf(all.motion, BODIES.toon, camera);
  const [, , width, height] = box.split(" ").map(Number) as [number, number, number, number];
  const COUNT = 16;
  const row = Array.from({ length: COUNT }, (_, i) => {
    const time = (i / (COUNT - 1)) * all.motion.seconds;
    return `<svg x="${i * width}" width="${width}" height="${height}" viewBox="${box}">${figureAt(all.motion, time, { camera, props: propsOf(all, BODIES.toon, time) })}</svg>`;
  });
  save("chain.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COUNT * width} ${height}">${row.join("")}</svg>`);
}
