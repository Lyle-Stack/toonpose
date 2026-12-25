import { describe, expect, test } from "vitest";
import type { Body } from "../core/body";
import { BODIES, tallOf } from "../core/body";
import type { Vec } from "../core/math";
import { add, len, mixVec, mul, rotate, sub, turn } from "../core/math";
import { travel } from "../core/motion";
import type { Person } from "../core/pair";
import { pairAt, spotOn } from "../core/pair";
import type { Arm } from "../core/pose";
import { HAND } from "../core/solve";
import { drawFigures } from "../draw/figure";
import { framePair } from "../draw/frame";
import { OUTFITS } from "../draw/outfit";
import { PAIRS } from ".";
import type { PairEntry } from "./entry";

const bodies = Object.entries({ real: BODIES.real, toon: BODIES.toon });
const SIDES = ["left", "right"] as const;
const tipOf = ({ bones }: Person, side: "left" | "right", body: Body) => {
  const { points, fingers, shape } = bones[side];
  return add(points[2], mul(fingers, HAND * body.hand * (shape === "fist" ? 0.6 : 1)));
};
/** Where a hand should be: worked out from the picture, not from what the hand did. */
function goalOf({ hold }: Arm, people: readonly Person[], i: number, body: Body, around: number): Vec {
  const { at, offset = [0, 0, 0] } = hold!;
  if (at !== "middle") {
    const spot = spotOn(people[1 - i]!.bones, body, at);
    return add(spot.at, rotate(spot.turn, mul(offset, body.hand)));
  }
  const [a, b] = people.map(({ bones }) => add(bones.torso.at, rotate(bones.torso.turn, [0, body.torso * 0.4, 0]))) as [Vec, Vec];
  return add(mixVec(a, b, 0.5), rotate(turn([0, 1, 0], (i ? -90 : 90) + around), mul(offset, body.hand)));
}

/** What everything with two has to do. One file for each group, so that they are tested side by side. */
export function checkPairs(group: keyof typeof PAIRS) {
  describe.each(Object.entries(PAIRS[group] as Record<string, PairEntry>))("%s", (name, { pair, moment, around = 0 }) => {
    const motions = [pair.a, pair.b] as const;
    const { seconds, loop } = pair.a;
    test("is as long for both, and easy to read", () => {
      expect(!!pair.b.loop).toBe(!!loop);
      expect(pair.b.seconds).toBe(seconds);
      expect(moment).toBeLessThanOrEqual(seconds);
      for (const { keys } of motions) {
        expect(keys.at(-1)!.at).toBeLessThanOrEqual(seconds);
        keys.forEach((k, i) => i && expect(k.at).toBeGreaterThan(keys[i - 1]!.at));
      }
      expect(JSON.stringify(pair)).not.toMatch(/\.\d{5}|null/);
    });
    describe.each(bodies)("%s", (_, body) => {
      const both = [body, body] as const;
      const tall = tallOf(body);
      test("the hands are where they should be", () => {
        for (const [i, { keys }] of motions.entries()) for (const { at, pose } of keys) for (const side of SIDES) {
          const arm = pose?.[side];
          if (!arm?.hold) continue;
          const people = pairAt(pair, both, at);
          const far = len(sub(tipOf(people[i]!, side, body), goalOf(arm, people, i, body, ((pair.turn ?? 0) * at) / seconds)));
          // The joints of the wrist have an end, so the tips can be a little beside it.
          expect(far, `${name} ${"ab"[i]} ${side} on ${arm.hold.at} at ${at}`).toBeLessThan(14 * body.hand);
        }
      });
      test("moves like two people", () => {
        let before: { points: Vec[] }[] | null = null;
        for (let t = 0; t <= seconds + 1e-6; t += 1 / 60) {
          const now = pairAt(pair, both, t).map(({ bones, at }) => {
            const legs = [bones.leftLeg, bones.rightLeg].flatMap((l) => l.points);
            const middle = add(bones.head.at, rotate(bones.head.turn, [0, body.head.height / 2, 0]));
            const when = `${name} at ${t.toFixed(2)}`;
            expect(Math.min(...legs.map((v) => v[1]), bones.pelvis.at[1]), `legs ${when}`).toBeGreaterThan(-tall * 0.01);
            expect(middle[1] - body.head.width / 2, `head ${when}`).toBeGreaterThan(-tall * 0.03);
            return { points: [at, bones.pelvis.at, middle, ...legs] };
          });
          now.forEach(({ points }, i) => points.forEach((v, k) => before && expect(len(sub(v, before[i]!.points[k]!)), `${"ab"[i]} ${k} jumps, ${name} at ${t.toFixed(2)}`).toBeLessThan(tall * 0.13)));
          before = now;
        }
      });
      if (loop) test("goes on, and nobody is left behind", () => {
        const [first, next] = [pairAt(pair, both, 0), pairAt(pair, both, seconds)];
        const by = sub(next[0].at, first[0].at);
        first.forEach((one, i) => {
          for (const side of [...SIDES, "leftLeg", "rightLeg"] as const) one.bones[side].points.forEach((v, k) => expect(len(sub(add(v, by), next[i]!.bones[side].points[k]!)), `${name} ${"ab"[i]} ${side}`).toBeLessThan(tall * 0.004));
        });
        first.flatMap((one) => one.props).forEach((p, k) => p.at.forEach((v, j) => expect(v + by[j]!).toBeCloseTo(next.flatMap((one) => one.props)[k]!.at[j]!, 0)));
      });
      test("is drawn from all around", () => {
        for (const x of [0, 65, 130, 180, 245, 300, around]) {
          const camera = { above: 6, around: x };
          const people = pairAt(pair, both, moment);
          const svg = drawFigures(people.map(({ bones, mood, props }) => ({ body, bones, mood, outfit: OUTFITS.tee, props })), camera);
          expect(svg).not.toMatch(/NaN|undefined|Infinity/);
          expect(svg.match(/data-part="head"/g)).toHaveLength(2);
        }
        const { left, right, top, bottom } = framePair(pair, both, { above: 6, around });
        expect(right - left).toBeLessThan(tall * 3);
        expect(bottom - top).toBeLessThan(tall * 1.8);
      });
    });
    test("does not hold somebody who is alone", () => {
      for (const motion of motions) expect(travel(motion, BODIES.toon, seconds).every(Number.isFinite)).toBe(true);
    });
  });
}
