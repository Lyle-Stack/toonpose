import { describe, expect, test } from "vitest";
import type { Motion, MotionName } from "./index";
import { BODIES, MOTIONS, chain, propsAt, readScene, sample, travel, writeScene } from "./index";
import { rotate } from "./core/math";

const body = BODIES.toon;
const all = Object.keys(MOTIONS) as MotionName[];
const row = (...names: MotionName[]) => chain(names.map((motion) => ({ motion })));
/** How high the parts are: that does not depend on where it stands or where it looks. */
const heights = (motion: Motion, t: number) => {
  const { bones } = sample(motion, body, t);
  return [bones.head.at, bones.pelvis.at, bones.left.points[2], bones.right.points[2], bones.leftLeg.points[2], bones.rightLeg.points[2]].map((p) => p[1]);
};
/** Where its parts are around its hips, and how high. How far it went goes on by itself. */
const parts = (motion: Motion, t: number) => {
  const { bones } = sample(motion, body, t);
  return [bones.head.at, bones.pelvis.at, bones.left.points[2], bones.right.points[2], bones.leftLeg.points[2], bones.rightLeg.points[2]];
};
const last = (m: Motion) => m.keys.at(-1)!.pose;
// The ones that leave something behind, or turn, or lie: these are what can go wrong.
const HARD: MotionName[] = ["backflip", "sideflip", "flipTwist", "runTurnBack", "roundOff", "handstand", "lieSide", "faint", "sitHugKnees", "flyLoop", "diveWings", "climbUp", "jumpOnBox", "sitDown", "crawl", "swimFree", "spinChair", "climbStairs", "pullUp"];

describe("chain", () => {
  test("after any motion that leaves something behind every other one is still the same", () => {
    const wrong = new Set<string>();
    for (const [i, name] of all.entries()) {
      const before = HARD[i % HARD.length]!;
      const { motion, starts } = row(before, name);
      const alone: Motion = MOTIONS[name];
      const start = starts[1]!;
      // A loop was already going before.
      const early = alone.loop ? start - chain([{ motion: before }]).motion.seconds : 0;
      for (const p of [0, 0.31, 0.5, 0.8, 1]) {
        const [a, b] = [heights(motion, start + p * alone.seconds), heights(alone, p * alone.seconds + early)];
        if (a.some((v, k) => Math.abs(v - b[k]!) > 0.6)) wrong.add(`${before}, ${name} at ${p}: ${Math.max(...a.map((v, k) => Math.abs(v - b[k]!))).toFixed(1)}`);
      }
    }
    expect([...wrong]).toEqual([]);
  }, 60_000);

  test("it goes from one to the next without a jump", () => {
    const wrong = new Set<string>();
    for (const [i, name] of all.entries()) {
      const { motion, starts } = row(HARD[(i * 7) % HARD.length]!, name, HARD[(i * 5 + 3) % HARD.length]!);
      const ends = [MOTIONS[HARD[(i * 7) % HARD.length]!].seconds, starts[1]! + MOTIONS[name].seconds];
      for (const t of [...ends, ...starts.slice(1)]) {
        const [a, b] = [parts(motion, t - 1e-4), parts(motion, t + 1e-4)];
        const far = Math.max(...a.map((p, k) => Math.hypot(...p.map((v, n) => v - b[k]![n]!))));
        // To a bar it is a little rougher: 2 of 100 of its height.
        const isHanging = [HARD[(i * 7) % HARD.length]!, name, HARD[(i * 5 + 3) % HARD.length]!].some((id) => (MOTIONS[id] as Motion).keys.some((k) => k.pose?.hang));
        if (far > (isHanging ? 8 : 2.5)) wrong.add(`${HARD[(i * 7) % HARD.length]}, ${name}, ${HARD[(i * 5 + 3) % HARD.length]} at ${t}: ${far.toFixed(1)}`);
      }
    }
    expect([...wrong]).toEqual([]);
  }, 60_000);

  test("where it is has no jump either", () => {
    const { motion, starts } = row("runTurnBack", "longJump", "swimFree", "flipTwist", "climbStairs", "slide");
    for (const t of [...starts.slice(1), ...starts.slice(1).map((s) => s - 0.35)]) {
      const [a, b] = [travel(motion, body, t - 1e-3), travel(motion, body, t + 1e-3)];
      expect(Math.hypot(...a.map((v, i) => v - b[i]!)), String(t)).toBeLessThan(3);
    }
  });

  test("it goes on in the direction it had", () => {
    const { motion, starts } = row("runTurnBack", "walk", "sitDown");
    const looks = (t: number) => rotate(sample(motion, body, t).bones.pelvis.turn, [0, 0, 1])[2];
    expect(looks(0)).toBeGreaterThan(0.8);
    for (const start of starts.slice(1)) expect(looks(start)).toBeLessThan(-0.8);
    expect(travel(motion, body, starts[2]!)[2]).toBeLessThan(travel(motion, body, starts[1]!)[2] - 20);
  });

  test("things are only there in their own step", () => {
    const { motion, starts } = row("wave", "drinkCoffee", "wave");
    const seen = (t: number) => propsAt(motion, body, t).map((p) => [p.is, p.seen ?? 1]);
    expect(seen(0.5)).toEqual([]);
    expect(seen(starts[1]! - 0.1)).toEqual([["cup", expect.closeTo(0.6, 1)]]);
    expect(seen(starts[1]! + 1)).toEqual([["cup", 1]]);
    expect(seen(starts[2]! + 0.5)).toEqual([]);
  });
  test("a chair stays for the next one who sits on it, and every throw has its own hoop", () => {
    const desk = row("typing", "thinkAtDesk").motion;
    expect(desk.props!.filter((p) => p.is === "chair")).toHaveLength(1);
    expect(desk.props!.find((p) => p.is === "chair")!.during).toEqual([0, desk.seconds]);
    const { motion, starts } = row("jumpShot", "longJump", "jumpShot");
    const time = starts[2]! + MOTIONS.jumpShot.seconds * 0.8;
    const [mine, alone] = [propsAt(motion, body, time), propsAt(MOTIONS.jumpShot, body, MOTIONS.jumpShot.seconds * 0.8)];
    expect(mine).toHaveLength(alone.length);
    mine.forEach((p, i) => p.at.forEach((v, k) => expect(v).toBeCloseTo(alone[i]!.at[k]!, 0)));
  });
  test("twice the same is twice the same, with all its things", () => {
    const wrong: string[] = [];
    for (const name of all) {
      const alone: Motion = MOTIONS[name];
      if (!alone.props || alone.loop) continue;
      const { motion, starts } = row(name, name);
      for (const p of [0.02, 0.2, 0.4, 0.6, 0.8, 0.97]) {
        const what = (m: Motion, t: number) => propsAt(m, body, t).map((x) => [x.is, Math.hypot(x.at[0], x.at[2]), x.at[1], x.rolled] as const);
        const [mine, own] = [what(motion, starts[1]! + p * alone.seconds), what(alone, p * alone.seconds)];
        const isSame = mine.length === own.length && mine.every(([is, far, high, rolled]) => own.some((o) => o[0] === is && Math.abs(o[1] - far) < 6 && Math.abs(o[2] - high) < 6 && Math.abs(Math.sin(((o[3] - rolled) * Math.PI) / 360)) < 0.05));
        if (!isSame) wrong.push(`${name} at ${p}: ${JSON.stringify(mine)} ${JSON.stringify(own)}`);
      }
    }
    expect(wrong).toEqual([]);
  });
  test("a door that was only knocked on is the one that opens then", () => {
    const { motion, starts } = row("knock", "openDoor");
    const doors = (t: number) => propsAt(motion, body, t).filter((p) => p.is === "door").map((p) => Math.round(p.rolled));
    expect(doors(starts[1]!)).toContain(0);
    expect(doors(motion.seconds).at(-1)).toBe(100);
  });
  test("a rope still goes around", () => {
    const { motion, starts } = chain([{ motion: "wave" }, { motion: "jumpRope", seconds: 2 }]);
    expect(new Set([0, 0.1, 0.2].map((t) => propsAt(motion, body, starts[1]! + t)[0]!.rolled)).size).toBe(3);
  });

  test("a long one can be written down and read again as it was", () => {
    for (const names of [Array<MotionName>(12).fill("doubleBackflip"), Array<MotionName>(12).fill("kick540"), Array<MotionName>(10).fill("spinChair"), Array<MotionName>(10).fill("dribble"), all.filter((_, i) => i % 23 === 0), all.filter((_, i) => i % 21 === 5).slice(0, 12), HARD.slice(0, 12)]) {
      const { motion } = chain(names.map((name) => ({ motion: name, ...(MOTIONS[name].loop && { seconds: 10 }) })));
      const { scene, problems } = readScene(writeScene({ motion }));
      expect(problems, names.join()).toEqual([]);
      expect(heights(scene!.motion, motion.seconds * 0.7)).toEqual(heights(motion, motion.seconds * 0.7));
    }
  });
  test("one alone is what it was, and none is nobody", () => {
    expect(row("backflip").motion.keys.map((k) => k.at)).toEqual(MOTIONS.backflip.keys.map((k) => k.at));
    expect(last(row("backflip").motion)).toMatchObject(last(MOTIONS.backflip)!);
    expect(chain([]).starts).toEqual([]);
  });
});
test("who turns on a chair does not turn back", () => {
  const { seconds } = MOTIONS.spinChair;
  const at = (t: number) => { const [x, , z] = rotate(sample(MOTIONS.spinChair, body, t).bones.pelvis.turn, [0, 0, 1]); return Math.atan2(x, z); };
  for (let i = 0; i < 40; i += 1) {
    const step = at(((i + 1) / 20) * seconds) - at((i / 20) * seconds);
    expect((step + 4 * Math.PI) % (2 * Math.PI)).toBeLessThan(1);
  }
});
