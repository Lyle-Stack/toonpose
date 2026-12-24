import { readFileSync } from "node:fs";
import { describe, expect, test, vi } from "vitest";
import { BODIES, LIBRARY, MOTIONS, sample, travel } from "toonpose";
import type { MotionName } from "toonpose";
import { catalogue } from "../docs/catalogue";
import { chain, propsOf } from "./chain";
import { slower, walkAndWave, withMood } from "./change";
import { pictureAt } from "./draw";
import { frames } from "./frames";
import { green, photos, robot, tall } from "./own-look";
import { JSON_TEXT, ownMotion } from "./own-motion";
import { picture } from "./picture";
import { strip } from "./strip";
import { walkAcross } from "./walk-across";

const body = BODIES.toon;
const isFine = (svg: string) => {
  expect(svg).toMatch(/^<svg .*<\/svg>$/s);
  expect(svg).not.toMatch(/NaN|undefined|Infinity/);
  expect(svg.match(/<g[ >]/g)?.length ?? 0).toBe(svg.match(/<\/g>/g)?.length ?? 0);
};
test("docs/motions.md is what `bun run catalogue` writes", () => {
  expect(readFileSync("docs/motions.md", "utf8").replaceAll("\r\n", "\n")).toBe(catalogue());
}, 30_000);
test("the pictures are whole", () => {
  for (const svg of [picture("backflip"), picture("typing"), strip("walk"), strip("jumpShot"), walkAcross(0), walkAcross(6)]) isFine(svg);
  isFine(pictureAt(MOTIONS.wave, 1, { body: tall, outfit: green }));
  isFine(pictureAt(MOTIONS.dance, 0.4, { head: robot }));
  expect(pictureAt(MOTIONS.wave, 1, { camera: { above: 6, around: 0 }, head: photos })).toContain('href="front.png"');
  expect(pictureAt(MOTIONS.sitDown, 2, { withProps: false }).length).toBeLessThan(pictureAt(MOTIONS.sitDown, 2).length);
});
test("frames are the same every time", () => {
  const all = frames(MOTIONS.wave, 10);
  expect(all).toHaveLength(Math.round(MOTIONS.wave.seconds * 10));
  expect(pictureAt(MOTIONS.wave, 0.7)).toBe(all[7]);
});
test("the JSON has no mistakes", () => {
  const warn = vi.spyOn(console, "warn");
  isFine(ownMotion(JSON_TEXT, 4.5));
  expect(warn).not.toHaveBeenCalled();
  expect(() => ownMotion("{", 0)).toThrow();
});
test("a motion with a change", () => {
  const [walk, both] = [MOTIONS.walk, walkAndWave].map((m) => travel(m, body, 3)[2]) as [number, number];
  expect(both / walk).toBeGreaterThan(0.9);
  expect(sample(slower(MOTIONS.backflip), body, 2).bones.head.at[1]).toBeCloseTo(sample(MOTIONS.backflip, body, 1).bones.head.at[1], 3);
  expect(sample(withMood(MOTIONS.sitDown, "sad"), body, 1).mood).toBe("sad");
});

describe("chain", () => {
  /** Where its head and feet are in the world. */
  const spots = (motion: Parameters<typeof sample>[0], t: number) => {
    const { bones } = sample(motion, body, t);
    const at = travel(motion, body, t);
    return [bones.head.at, bones.leftLeg.points[2], bones.rightLeg.points[2]].map((p) => p.map((v, i) => v + at[i]!));
  };
  test.each([
    ["runSkidStop", "backflip", "wave"], ["runTurnBack", "jump", "bow"], ["cartwheel", "flipTwist", "kick540", "cheerLoop"],
    ["walk", "sitDown"], ["longJump", "dribble", "jumpShot"], ["faint", "wave"], ["climbUp", "victory"],
  ] as MotionName[][])("%s, %s: no jump between two", (...names) => {
    const { motion, starts } = chain(names.map((name) => ({ name })));
    for (const start of starts.slice(1)) for (const t of [start - 0.35, start]) {
      const [a, b] = [spots(motion, t - 1e-4), spots(motion, t + 1e-4)];
      a.forEach((p, i) => expect(Math.hypot(...p.map((v, k) => v - b[i]![k]!)), `${names} ${t.toFixed(2)}`).toBeLessThan(1.5));
    }
  });
  test("a motion after another one is still the same motion", () => {
    const { motion, starts } = chain([{ name: "runTurnBack" }, { name: "jumpShot" }]);
    const bend = (m: typeof motion, t: number) => sample(m, body, t).bones.left.angles.bend;
    for (const t of [0.5, 1.2, 2]) expect(bend(motion, starts[1]! + t)).toBeCloseTo(bend(MOTIONS.jumpShot, t), 6);
  });
  test("what a hand holds is only there in its own part", () => {
    const all = chain([{ name: "wave" }, { name: "drinkCoffee" }, { name: "wave" }]);
    const count = (t: number) => propsOf(all, body, t).filter((p) => p.is === "cup").length;
    expect([count(0.5), count(all.starts[1]! + 1), count(all.starts[2]! + 0.5)]).toEqual([0, 1, 0]);
  });
  test("every motion can come after another one", () => {
    for (const group of Object.values(LIBRARY)) for (const name of Object.keys(group) as MotionName[]) {
      const { motion, starts } = chain([{ name: "jump" }, { name }]);
      for (const p of spots(motion, starts[1]! + 0.3)) for (const v of p) expect(Number.isFinite(v), name).toBe(true);
    }
  }, 30_000);
});
