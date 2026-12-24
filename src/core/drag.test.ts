import { describe, expect, test } from "vitest";
import { BODIES, HANDLES, POSES, drag, handleAt, readScene, solve, viewOf } from "..";

describe("pulling", () => {
  const camera = { above: 6, around: 25 };
  const on = (body: typeof BODIES.toon, pose: Parameters<typeof drag>[1], handle: (typeof HANDLES)[number], cam = camera) => viewOf(cam).dot(handleAt(solve(body, pose), body, handle));
  test.each(Object.entries(BODIES))("a hand goes to where it is pulled, also in front of the body: %s", (_, body) => {
    const chest = on(body, {}, "chest");
    for (const hand of ["leftHand", "rightHand"] as const) for (const cam of [camera, { above: 0, around: 0 }]) for (const [dx, dy] of [[0, 0], [0.2, 0.3], [-0.2, 0.2]] as const) {
      const to = [chest[0] + dx * body.shoulders, chest[1] + dy * body.torso] as const;
      const got = on(body, drag(body, {}, hand, to, cam), hand, cam);
      expect(Math.hypot(got[0] - to[0], got[1] - to[1]), `${hand} ${dx} ${dy}`).toBeLessThan((body.upperArm + body.foreArm) * 0.09);
    }
  });
  test.each(HANDLES)("nothing leaves its limits, and out of reach is not a broken pose: %s", (handle) => {
    for (const body of Object.values(BODIES)) for (const pose of Object.values(POSES)) for (const to of [[400, -900], [-300, 200], [0, -50]] as const) {
      const text = JSON.stringify(drag(body, pose, handle, to, camera));
      expect(text).not.toMatch(/null/);
      expect(readScene(text).problems).toEqual([]);
    }
  });
  test("the hips go down over the feet, and up into a jump", () => {
    for (const body of Object.values(BODIES)) {
      const [x, y] = on(body, {}, "hips");
      const [low, high] = [0.7, 1.4].map((k) => solve(body, drag(body, {}, "hips", [x, y * k], camera)));
      expect(low!.pelvis.at[1]).toBeLessThan(solve(body, {}).pelvis.at[1] * 0.78);
      for (const k of ["leftLeg", "rightLeg"] as const) expect(Math.abs(low![k].points[2][2] - solve(body, {})[k].points[2][2])).toBeLessThan(2);
      expect(Math.min(high!.leftLeg.points[2][1], high!.rightLeg.points[2][1])).toBeGreaterThan(body.thigh * 0.4);
    }
  });
  test("a hand that touches something can be pulled away", () => {
    expect(drag(BODIES.toon, POSES.touchNose, "leftHand", [90, -80], camera).left).not.toHaveProperty("touch");
  });
});
