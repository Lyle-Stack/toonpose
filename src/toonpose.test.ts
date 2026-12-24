import { describe, expect, test } from "vitest";
import type { SeenHead } from ".";
import {
  BODIES, HANDLES, LIMITS, LOOPS, MOTIONS, OUTFITS, POSES, aiGuide, drag, drawFigure, handleAt, headOfViews, picture, poseAt, readScene, reshape, sample, solve, travel, viewOf, writeScene,
} from ".";
import type { Vec } from "./core/math";
import { add, dot, len, mul, sub, unit } from "./core/math";
import { HAND } from "./core/solve";

const all = Object.entries(MOTIONS).flatMap(([motion, m]) => Object.entries(BODIES).map(([name, body]) => ({ body, m, motion, name })));
const frames = (seconds: number) => Array.from({ length: Math.ceil(seconds * 30) }, (_, i) => i / 30);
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

describe.each(all.filter(({ m }) => "loop" in m))("in a loop: $motion / $name", ({ m, motion, body }) => {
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

test("the same moment is the same picture, in any order", () => {
  const draw = (t: number) => {
    const { bones, mood, blink } = sample(MOTIONS.foldArms, BODIES.toon, t);
    return drawFigure(bones, { blink, body: BODIES.toon, camera: { above: 6, around: 40 }, mood, outfit: OUTFITS.blackSuit });
  };
  const [first] = [draw(1.1), draw(3), draw(0)];
  expect(draw(1.1)).toBe(first);
});

test.each(Object.entries(OUTFITS))("every drawing has only real numbers: %s", (_, outfit) => {
  for (const { m, body } of all) for (let around = 0; around < 360; around += 45) {
    const { bones, mood, blink } = sample(m, body, 1.1);
    expect(drawFigure(bones, { blink, body, camera: { above: 10, around }, mood, outfit })).not.toMatch(/NaN|undefined|Infinity/);
  }
});

/** How large the shirt is on the picture. */
const shirt = (motion: Parameters<typeof sample>[0], body: typeof BODIES.toon, around: number, above: number, t: number) => {
  const svg = drawFigure(sample(motion, body, t).bones, { body, camera: { above, around }, outfit: OUTFITS.tee });
  const d = new RegExp(`d="([^"]+Z)" fill="${OUTFITS.tee.top.color}"`).exec(svg)![1]!;
  const p = d.slice(1, -1).split("C").map((part) => part.trim().split(" ").slice(-2).map(Number));
  return Math.abs(p.reduce((sum, [x, y], i) => sum + x! * p[(i + 1) % p.length]![1]! - p[(i + 1) % p.length]![0]! * y!, 0)) / 2;
};
test("the shirt keeps all its corners, also exactly from the side", () => {
  // Close together: it is one short moment where the outline has few points.
  for (let t = 0; t < 1.05; t += 1.05 / 64) expect(shirt(MOTIONS.walk, BODIES.toon, 90, 0, t) / shirt(MOTIONS.walk, BODIES.toon, 82, 0, t), `at ${t}`).toBeGreaterThan(0.9);
});
test("the outline of the shirt does not flicker", () => {
  for (const body of Object.values(BODIES)) for (const [around, above] of [[40, 0], [25, 6], [90, 0]] as const) {
    let before = 0;
    for (let t = 0; t < 1; t += 1 / 60) {
      const now = shirt(MOTIONS.touchNose, body, around, above, t);
      if (before) expect(Math.abs(now / before - 1), `${around} ${t}`).toBeLessThan(0.02);
      before = now;
    }
  }
});

const wides = { fat: { wide: { all: 2.5 } }, thin: { wide: { all: 0.4 } }, belly: { wide: { belly: 2.5 } }, oneArm: { wide: { leftArm: 2.5, rightLeg: 0.4 } } };
test.each(Object.entries(wides))("a body that is %s is drawn, and nothing else about it changes", (_, change) => {
  for (const body of Object.values(BODIES)) {
    const other = reshape(body, change);
    expect([other.upperArm, other.foreArm, other.thigh, other.shin, other.torso]).toEqual([body.upperArm, body.foreArm, body.thigh, body.shin, body.torso]);
    for (const m of Object.values(MOTIONS)) for (let around = 0; around < 360; around += 60) {
      const { bones, mood } = sample(m, other, 1.1);
      const svg = drawFigure(bones, { body: other, camera: { above: 10, around }, mood, outfit: OUTFITS.sport });
      expect(svg).not.toMatch(/NaN|undefined|Infinity|stroke-width="-/);
    }
  }
});
test("reshape with nothing in it changes nothing", () => {
  for (const body of Object.values(BODIES)) expect(reshape(body, {})).toMatchObject(body);
});
test("arms hang outside of a wide waist", () => {
  const body = reshape(BODIES.toon, { wide: { belly: 2.5 } });
  const { bones } = sample(MOTIONS.foldArms, body, 0);
  expect(bones.left.points[1][0]).toBeGreaterThan(BODIES.toon.shoulders + 10);
  expect(bones.right.points[1][0]).toBeLessThan(-BODIES.toon.shoulders - 10);
});

describe("a head of your own", () => {
  const seen: SeenHead[] = [];
  const shown = (around: number, facing = 0) => {
    const { bones } = sample({ keys: [{ at: 0, over: 0, pose: { facing } }], seconds: 1 }, BODIES.toon, 0);
    const head = headOfViews({ 0: { chin: [0, 100], draw: "FRONT", top: 0 }, [-90]: { chin: [0, 100], draw: "SIDE", top: 0 } }, { otherwise: () => "OTHER", reach: 50 });
    const svg = drawFigure(bones, { body: BODIES.toon, camera: { above: 0, around }, head: (s) => { seen.push(s); return head(s); }, mood: "爆笑", outfit: OUTFITS.tee });
    return { flip: /scale\(-/.test(svg), what: /FRONT|SIDE|OTHER/.exec(svg)?.[0] };
  };
  test("gets the view that is closest, mirrored for the other side", () => {
    expect(shown(10).what).toBe("FRONT");
    expect(shown(-80)).toEqual({ flip: false, what: "SIDE" });
    expect(shown(80)).toEqual({ flip: true, what: "SIDE" });
    expect(shown(180).what).toBe("OTHER");
  });
  test("turning the figure is the same as going around it, and any mood goes through", () => {
    expect(shown(0, 90)).toEqual(shown(-90));
    expect(seen.at(-1)!.around).toBeCloseTo(-90, 3);
    expect(seen.at(-1)!.mood).toBe("爆笑");
  });
  test("a picture's address cannot break out of the SVG", () => {
    expect(picture('a"><script>', { chin: [0, 1], height: 1, top: 0, width: 1 }).draw).toBe('<image href="a&quot;>&lt;script>" width="1" height="1"/>'.replace("&quot;>", "&quot;>"));
  });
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
    for (const name of LOOPS) for (const t of [0.1, 0.31, 0.5]) {
      const [real, made] = [sample(MOTIONS[name], body, t).bones, solve(body, poseAt(MOTIONS[name], t))];
      for (const part of ["left", "right", "leftLeg", "rightLeg"] as const) expect(len(sub(real[part].points[2], made[part].points[2])), `${name} ${t} ${part}`).toBeLessThan(6);
    }
  });
});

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

describe("a scene as text", () => {
  test("all motions and poses that come with it are read as they are", () => {
    for (const motion of Object.values(MOTIONS)) expect(readScene(writeScene({ motion }))).toMatchObject({ problems: [], scene: { motion } });
    for (const pose of Object.values(POSES)) expect(readScene(writeScene({ pose }))).toMatchObject({ problems: [], scene: { motion: { keys: [{ pose }] } } });
  });
  test("reading what was written gives the same again", () => {
    const { scene } = readScene(JSON.stringify({ body: { from: "real", long: { legs: 1.2 }, wide: { belly: 2 } }, camera: { above: 3, around: -40 }, motion: MOTIONS.walkInAndWave, outfit: "tee" }));
    expect(readScene(writeScene(scene)).scene).toEqual(scene);
  });
  test("mistakes are told with where they are, and the rest is used", () => {
    const { scene, problems } = readScene('Here:\n```json\n{"seconds":2,"keys":[{"at":0,"mood":"happy","pose":{"left":{"bend":400,"elbow":1,"lift":"x"}}},{"at":0}]}\n```');
    expect(problems.map((p) => `${p.at} ${p.what}`).sort()).toEqual(["keys[0].mood choice", "keys[0].pose.left.bend range", "keys[0].pose.left.elbow unknown", "keys[0].pose.left.lift number", "keys[1].at order"]);
    expect(scene!.motion.keys[0]!.pose).toEqual({ left: { bend: 150 } });
  });
  test("a scene from a stranger can not bring anything into the page", () => {
    const bad = '"><img src=x onerror=alert(1)>';
    const texts = [
      { body: { from: "__proto__", long: { head: bad } }, camera: { above: bad, around: "1" }, outfit: "constructor", pose: { facing: bad } },
      { motion: { keys: [{ at: 0, ease: "toString", loop: "wave", mood: bad, pose: { left: { hand: bad, touch: { at: "constructor", offset: [bad, 0, 0] } } } }], loop: bad, seconds: bad } },
      { keys: [{ at: 0, loop: { keys: [{ at: 0 }, { at: 0.2, loop: "walk", mood: bad }], seconds: 0 } }], seconds: 1e999 },
      { keys: [] }, { keys: "x" }, [], null, 3,
    ].map((x) => JSON.stringify(x));
    for (const text of [...texts, "", "{", '{"keys":[{"at":-5},{"at":1e400}]}', '{"__proto__":{"keys":[]}}']) {
      const { scene, problems } = readScene(text);
      if (!scene) { expect(problems.length).toBeGreaterThan(0); continue; }
      expect(JSON.stringify(scene)).not.toMatch(/img|null|__proto__|constructor/);
      for (const t of [0, 0.3, 5]) {
        const { bones, mood } = sample(scene.motion, BODIES[scene.body.from], t);
        expect(drawFigure(bones, { body: BODIES[scene.body.from], camera: scene.camera, mood, outfit: OUTFITS[scene.outfit] })).not.toMatch(/NaN|undefined|Infinity|img/);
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
