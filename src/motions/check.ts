import { describe, expect, test } from "vitest";
import { BODIES, LIBRARY, LIMITS, OUTFITS, drawFigure, propsAt, readScene, sample, travel, writeScene, type GroupName } from "..";
import { tallOf } from "../core/body";
import type { Vec } from "../core/math";
import { add, len, mul, rotate, sub } from "../core/math";
import type { Bones } from "../core/solve";
import type { Entry } from "./entry";

// Two bodies that are as different as can be: a huge head on short legs, and a person.
const bodies = { real: BODIES.real, toon: BODIES.toon };
const { arm: L } = LIMITS;
/** Rolling over the head is meant there. Everybody else keeps it off the ground. */
const ON_HEAD = ["rollForward", "rollBackward", "rollSide"];

/** What every motion of a group has to do. One file for each group, so that they are tested side by side. */
export function checkGroup(group: GroupName) {
  const entries = Object.entries(LIBRARY[group] as Record<string, Entry>).map(([name, entry]) => ({ entry, name }));
  describe.each(entries)("$name", ({ name, entry: { motion, moment } }) => {
    test("is read as it is written", () => {
      expect(readScene(writeScene({ motion }))).toMatchObject({ problems: [], scene: { motion } });
      expect(writeScene({ motion })).not.toMatch(/\.\d{5}/);
      expect(moment).toBeLessThanOrEqual(motion.seconds);
      expect(motion.keys.at(-1)!.at).toBeLessThanOrEqual(motion.seconds);
    });
    test.each(Object.entries(bodies))("moves like somebody: %s", (_, body) => {
      const tall = tallOf(body);
      const arm = body.upperArm + body.foreArm;
      const step = 1 / 30;
      let before: { at: Vec; hands: Vec[]; reach: number } | null = null;
      for (let t = 0; t <= motion.seconds + 1e-6; t += step) {
        const { bones } = sample(motion, body, t);
        const when = `${name} at ${t.toFixed(2)}`;
        for (const a of [bones.left, bones.right]) {
          expect(a.angles.lift, when).toBeLessThanOrEqual(L.lift[1] + 0.01);
          expect(Math.abs(a.angles.twist), when).toBeLessThanOrEqual(L.twist[1] + 0.01);
          expect(a.angles.bend, when).toBeLessThanOrEqual(L.bend[1] + 0.01);
        }
        // Nothing goes through the ground.
        const low = Math.min(...[bones.leftLeg, bones.rightLeg].flatMap((l) => l.points.map((v) => v[1])), bones.pelvis.at[1]);
        expect(low, when).toBeGreaterThan(-tall * 0.005);
        const hand = Math.min(bones.left.points[2][1], bones.right.points[2][1]);
        expect(hand, `hand ${when}`).toBeGreaterThan(-tall * 0.02);
        const middle = add(bones.head.at, rotate(bones.head.turn, [0, body.head.height / 2, 0]));
        if (!ON_HEAD.includes(name)) expect(middle[1] - body.head.width / 2, `head ${when}`).toBeGreaterThan(-tall * 0.01);
        // Nothing jumps from one picture to the next, seen from the hips and seen from the ground.
        const at = add(middleOf(bones, body.head.height), travel(motion, body, t));
        const seen = (v: Vec) => sub(v, bones.pelvis.at);
        const now = { at, hands: [bones.left.points[2], bones.right.points[2]].map(seen), reach: Math.max(bones.left.long, bones.right.long) };
        if (before) {
          const [x, y, z] = sub(at, before.at);
          expect(Math.abs(y), `up ${when}`).toBeLessThan(tall * 0.1);
          expect(Math.hypot(x, z), `along ${when}`).toBeLessThan(tall * 0.16);
          // A whole turn in half a second swings the hands around it too.
          now.hands.forEach((v, i) => expect(len(sub(v, before!.hands[i]!)), `hand ${i} ${when}`).toBeLessThan((arm * now.reach + body.torso) * 0.45));
        }
        before = now;
      }
    });
    test("is drawn from all around, with what belongs to it", () => {
      for (const around of [0, 65, 130, 180, 245, 300]) {
        const t = ((around / 360) * motion.seconds + moment) % motion.seconds;
        const { bones, mood } = sample(motion, BODIES.toon, t);
        const svg = drawFigure(bones, { body: BODIES.toon, camera: { above: 8, around }, mood, outfit: OUTFITS.tee, props: propsAt(motion, BODIES.toon, t) });
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      }
    });
  });

  const steps = entries.filter(({ entry }) => !entry.motion.loop && !entry.motion.keys.some((k) => k.pose?.go || k.loop || k.pose?.whole));
  if (steps.length) describe("what stands on the ground stays there", () => {
    // Where a foot is in the world, while it is the lowest thing and hardly moves up or down.
    test.each(steps)("$name", ({ entry: { motion } }) => {
      for (const body of Object.values(bodies)) {
        let slid = 0;
        const ankles = (t: number) => {
          const [{ bones }, by] = [sample(motion, body, t), travel(motion, body, t)];
          return [bones.leftLeg, bones.rightLeg].map((l) => add(l.points[2], by));
        };
        let next = ankles(0);
        for (let t = 0; t + 1 / 30 < motion.seconds; t += 1 / 30) {
          const now = next;
          next = ankles(t + 1 / 30);
          const sides = now.map((a, i) => ({ a, b: next[i]! }));
          const least = Math.min(...sides.map(({ a, b }) => Math.max(a[1], b[1])));
          const down = sides.filter(({ a, b }) => Math.max(a[1], b[1]) < least + 1 && Math.abs(a[1] - b[1]) < 0.5 && a[1] < body.foot * 8.5);
          if (down.length) slid += Math.min(...down.map(({ a, b }) => Math.hypot(a[0] - b[0], a[2] - b[2])));
        }
        expect(slid).toBeLessThan((body.thigh + body.shin) * 0.35);
      }
    });
  });
}
/** Between the top of the head and the feet. */
function middleOf({ head, leftLeg, rightLeg }: Bones, high: number): Vec {
  const crown = add(head.at, rotate(head.turn, [0, high, 0]));
  return add(mul(crown, 0.5), mul(add(leftLeg.points[2], rightLeg.points[2]), 0.25));
}
