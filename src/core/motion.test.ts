import { describe, expect, test } from "vitest";
import { BODIES, LIMITS, MOTIONS, poseAt, reshape, sample, solve, travel } from "..";
import type { Vec } from "./math";
import { add, dot, len, mul, sub, unit } from "./math";
import { HAND } from "./solve";
import { all, frames } from "../some";

const { arm: L } = LIMITS;

describe.each(all)("$motion / $name", ({ m, body }) => {
  test("no joint leaves its limits, and no elbow or knee bends the other way", () => {
    for (const t of frames(m.seconds)) {
      const { bones } = sample(m, body, t);
      for (const a of [bones.left, bones.right]) {
        const g = a.angles;
        expect(g.lift).toBeGreaterThanOrEqual(L.lift[0] - 0.01);
        expect(g.lift).toBeLessThanOrEqual(L.lift[1] + 0.01);
        expect(g.twist).toBeGreaterThanOrEqual(L.twist[0] - 0.01);
        expect(g.twist).toBeLessThanOrEqual(L.twist[1] + 0.01);
        expect(g.bend).toBeGreaterThanOrEqual(0);
        expect(g.bend).toBeLessThanOrEqual(L.bend[1] + 0.01);
      }
      for (const limb of [bones.left, bones.right, bones.leftLeg, bones.rightLeg]) {
        const [a, b, c] = limb.points;
        const across = sub(c, add(b, mul(unit(sub(b, a)), dot(sub(c, b), unit(sub(b, a))))));
        expect(dot(across, limb.hinge)).toBeGreaterThan(-0.01);
      }
    }
  });
  test("bones keep their length, only a forearm that reaches gets longer", () => {
    for (const t of frames(m.seconds)) {
      const { bones } = sample(m, body, t);
      for (const a of [bones.left, bones.right]) {
        expect(len(sub(a.points[1], a.points[0]))).toBeCloseTo(body.upperArm, 3);
        expect(len(sub(a.points[2], a.points[1]))).toBeCloseTo(body.foreArm * a.stretch, 3);
      }
      for (const l of [bones.leftLeg, bones.rightLeg]) expect(len(sub(l.points[1], l.points[0]))).toBeCloseTo(body.thigh, 3);
    }
  });
  test("nothing jumps between two frames", () => {
    const spots = (t: number): Vec[] => {
      const { left, right, head, pelvis } = sample(m, body, t).bones;
      // Seen from the hips, or a jump would count as a jump of the hands.
      return [pelvis.at, ...[left.points[1], left.points[2], right.points[1], right.points[2], head.at].map((v) => sub(v, pelvis.at))];
    };
    // Two frames can start anywhere, so not only on the grid of 24 a second.
    for (let t = 0; t + 1 / 24 < m.seconds; t += 1 / 120) {
      const [a, b] = [spots(t), spots(t + 1 / 24)];
      a.forEach((v, i) => expect(len(sub(v, b[i]!)), `${i} at ${t}`).toBeLessThan(i === 0 ? (body.thigh + body.shin) * 0.2 : (body.upperArm + body.foreArm) * 0.45));
    }
  });
});

describe.each(all.filter(({ m }) => m.loop))("in a loop: $motion / $name", ({ m, motion, body }) => {
  const leg = body.thigh + body.shin;
  const N = 60;
  const round = Array.from({ length: N + 1 }, (_, i) => sample(m, body, (i / N) * m.seconds).bones);
  const under = (bones: (typeof round)[number], side: "leftLeg" | "rightLeg") =>
    Math.min(...[-7, 16].map((v) => bones[side].points[2][1] + (bones[side].toes[1] * v + bones[side].sole[1] * 7) * body.foot));
  test("the end is the start", () => {
    for (const part of ["left", "right", "leftLeg", "rightLeg"] as const)
      round[0]![part].points.forEach((v, i) => expect(len(sub(v, round[N]![part].points[i]!))).toBeLessThan(1e-6));
  });
  test("the legs swing under the body, not around it", () => {
    for (const b of round) for (const side of ["leftLeg", "rightLeg"] as const)
      expect(Math.abs(b[side].points[2][0] - b[side].points[0][0])).toBeLessThan(leg * 0.02);
  });
  test("a foot that stands does not slide", () => {
    const speed = travel(m, body, 1)[2];
    expect(speed).toBeGreaterThan(leg);
    // From the middle of the step on, until just before the other one lands.
    const [from, to] = motion === "walk" ? [6, 24] : [4, 16];
    const place = (i: number) => round[i]!.leftLeg.points[2][2] + speed * (i / N) * m.seconds;
    const places = Array.from({ length: to - from }, (_, i) => place(from + i));
    expect(Math.max(...places) - Math.min(...places)).toBeLessThan(leg * 0.1);
  });
  test("walking always has a foot on the ground, running does not", () => {
    const heights = round.map((b) => Math.min(under(b, "leftLeg"), under(b, "rightLeg")));
    expect(Math.min(...heights)).toBeCloseTo(0, 3);
    if (motion === "walk") expect(Math.max(...heights)).toBeCloseTo(0, 3);
    else expect(heights.filter((h) => h > leg * 0.02).length).toBeGreaterThan(N * 0.15);
  });
});

test.each(Object.entries(BODIES))("the finger is on the nose: %s", (_, body) => {
  const { bones } = sample(MOTIONS.touchNose, body, 1.1);
  const tip = add(bones.left.points[2], mul(bones.left.fingers, HAND * body.hand));
  const nose = bones.head.at;
  expect(len(sub(tip, add(nose, [0, body.head.height * 0.34, body.head.depth * 0.56])))).toBeLessThan(body.head.height * 0.12);
});

test("reshape with nothing in it changes nothing", () => {
  for (const body of Object.values(BODIES)) expect(reshape(body, {})).toMatchObject(body);
});
test("somebody who lies can touch their own face", () => {
  for (const body of Object.values(BODIES)) {
    const { left, leftLeg } = solve(body, { left: { touch: { at: "nose", fingers: [0, 1, 0], palm: [0, 0, -1] } }, whole: { rest: 1, tip: -90 } });
    for (const n of [...left.points.flat(), ...leftLeg.points.flat()]) expect(Number.isFinite(n)).toBe(true);
  }
});
test("arms hang outside of a wide waist", () => {
  const body = reshape(BODIES.toon, { wide: { belly: 2.5 } });
  const { bones } = sample(MOTIONS.foldArms, body, 0);
  expect(bones.left.points[1][0]).toBeGreaterThan(BODIES.toon.shoulders + 10);
  expect(bones.right.points[1][0]).toBeLessThan(-BODIES.toon.shoulders - 10);
});

describe("a walk as a part of a longer motion", () => {
  const body = BODIES.real;
  const m = MOTIONS.walkInAndWave;
  test("it walks, stops, and the ground stops with it", () => {
    const speed = (t: number) => len(sub(travel(m, body, t + 0.05), travel(m, body, t))) / 0.05;
    expect(speed(1)).toBeGreaterThan(body.thigh + body.shin);
    expect(speed(2.75)).toBeLessThan(speed(1));
    expect(speed(4)).toBeCloseTo(0, 6);
  });
  test("it goes where the figure looks", () => {
    const go = (facing: number) => travel({ keys: [{ at: 0, loop: "walk", pose: { facing } }], seconds: 2 }, body, 1);
    expect(go(90)[0]).toBeCloseTo(go(0)[2], 3);
    expect(go(90)[2]).toBeCloseTo(0, 3);
  });
  test("what is in the pose is used instead of that part of the walk", () => {
    const arm = { bend: 20, lift: 150, toward: 10 };
    const { bones } = sample({ keys: [{ at: 0, loop: "walk", pose: { left: arm } }], seconds: 2 }, body, 0.7);
    expect(bones.left.angles.lift).toBeCloseTo(150, 1);
    expect(bones.left.angles.bend).toBeCloseTo(20, 1);
  });
  test("a key that would start too early waits for the one before", () => {
    const keys = [{ at: 0 }, { at: 1, over: 0.5, pose: { facing: 40 } }, { at: 1.2, over: 1, pose: { facing: 80 } }];
    const at = (t: number) => sample({ keys, seconds: 2 }, body, t).bones.leftLeg.points[0];
    expect(len(sub(at(0.99), at(1.01)))).toBeLessThan(0.5);
  });
  test("a moment between keys can be made a pose", () => {
    for (const name of ["walk", "run"] as const) for (const t of [0.1, 0.31, 0.5]) {
      const [real, made] = [sample(MOTIONS[name], body, t).bones, solve(body, poseAt(MOTIONS[name], t))];
      for (const part of ["left", "right", "leftLeg", "rightLeg"] as const) expect(len(sub(real[part].points[2], made[part].points[2])), `${name} ${t} ${part}`).toBeLessThan(6);
    }
  });
});
