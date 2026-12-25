import { describe, expect, test } from "vitest";
import { BODIES, LIMITS, MOTIONS, OUTFITS, POSES, aiGuide, drawFigure, readScene, sample, writeScene } from ".";
import { SOME } from "./some";

describe("a scene as text", () => {
  test("all motions and poses that come with it are read as they are", () => {
    for (const motion of Object.values(SOME)) expect(readScene(writeScene({ motion }))).toMatchObject({ problems: [], scene: { motion } });
    for (const pose of Object.values(POSES)) expect(readScene(writeScene({ pose }))).toMatchObject({ problems: [], scene: { motion: { keys: [{ pose }] } } });
  });
  test("reading what was written gives the same again", () => {
    const { scene } = readScene(JSON.stringify({ body: { from: "real", long: { legs: 1.2 }, wide: { belly: 2 } }, camera: { above: 3, around: -40 }, light: { from: -60, time: "dusk" }, motion: MOTIONS.walkInAndWave, outfit: "tee" }));
    expect(readScene(writeScene(scene)).scene).toEqual(scene);
    expect(scene!.light).toEqual({ from: -60, time: "dusk" });
  });
  test("only a light that is written as one is on", () => {
    for (const [light, problems] of [[false, 0], [null, 0], ["none", 1], [true, 1]] as const) {
      const read = readScene(JSON.stringify({ light, pose: {} }));
      expect(read.scene).not.toHaveProperty("light");
      expect(read.problems).toHaveLength(problems);
    }
    expect(readScene('{"light":{"time":"night"},"pose":{}}')).toMatchObject({ problems: [], scene: { light: { from: 0, time: "night" } } });
  });
  test("mistakes are told with where they are, and the rest is used", () => {
    const { scene, problems } = readScene('Here:\n```json\n{"seconds":2,"keys":[{"at":0,"mood":"happy","pose":{"left":{"bend":400,"elbow":1,"lift":"x"}}},{"at":0}]}\n```');
    expect(problems.map((p) => `${p.at} ${p.what}`).sort()).toEqual(["keys[0].mood choice", "keys[0].pose.left.bend range", "keys[0].pose.left.elbow unknown", "keys[0].pose.left.lift number", "keys[1].at order"]);
    expect(scene!.motion.keys[0]!.pose).toEqual({ left: { bend: 150 } });
  });
  test("a scene from a stranger can not bring anything into the page", () => {
    const bad = '"><img src=x onerror=alert(1)>';
    const texts = [
      { body: { from: "__proto__", long: { head: bad } }, camera: { above: bad, around: "1" }, light: { above: bad, from: bad, time: "__proto__" }, outfit: "constructor", pose: { facing: bad } },
      { motion: { keys: [{ at: 0, ease: "toString", loop: "nothing", mood: bad, pose: { left: { hand: bad, touch: { at: "constructor", offset: [bad, 0, 0] } } } }], loop: bad, seconds: bad } },
      { keys: [{ at: 0, loop: { keys: [{ at: 0 }, { at: 0.2, loop: "walk", mood: bad }], seconds: 0 } }], seconds: 1e999 },
      { keys: [] }, { keys: "x" }, [], null, 3,
    ].map((x) => JSON.stringify(x));
    for (const text of [...texts, "", "{", '{"keys":[{"at":-5},{"at":1e400}]}', '{"__proto__":{"keys":[]}}']) {
      const { scene, problems } = readScene(text);
      if (!scene) { expect(problems.length).toBeGreaterThan(0); continue; }
      expect(JSON.stringify(scene)).not.toMatch(/img|null|__proto__|constructor/);
      for (const t of [0, 0.3, 5]) {
        const { bones, mood } = sample(scene.motion, BODIES[scene.body.from], t);
        expect(drawFigure(bones, { body: BODIES[scene.body.from], camera: scene.camera, light: scene.light, mood, outfit: OUTFITS[scene.outfit] })).not.toMatch(/NaN|undefined|Infinity|img/);
      }
    }
  });
  test("the example in the guide for an AI is right", () => {
    const example = aiGuide().split("Walks in, stops and waves:")[1]!;
    expect(readScene(example).problems).toEqual([]);
    expect(readScene(example).scene!.motion).toEqual(MOTIONS.walkInAndWave);
    expect(aiGuide()).toContain(`bend ${LIMITS.arm.bend[0]}..${LIMITS.arm.bend[1]}`);
  });
});
