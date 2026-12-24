import { describe, expect, test } from "vitest";
import type { SeenHead } from "..";
import { BODIES, MOTIONS, OUTFITS, drawFigure, frameAt, headOfViews, picture, reshape, sample, viewOf } from "..";
import { add, rotate } from "../core/math";
import { SOME, all } from "../some";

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
test("the outline of the shirt does not flicker", { timeout: 30_000 }, () => {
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
    for (const m of Object.values(SOME)) for (let around = 0; around < 360; around += 60) {
      const { bones, mood } = sample(m, other, 1.1);
      const svg = drawFigure(bones, { body: other, camera: { above: 10, around }, mood, outfit: OUTFITS.sport });
      expect(svg).not.toMatch(/NaN|undefined|Infinity|stroke-width="-/);
    }
  }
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
test("a head that leans is all in the frame", () => {
  const body = BODIES.toon;
  const camera = { above: 6, around: -75 };
  for (let t = 0; t < MOTIONS.backflip.seconds; t += 0.05) {
    const frame = frameAt(MOTIONS.backflip, body, camera, t);
    const { head } = sample(MOTIONS.backflip, body, t).bones;
    for (let a = 0; a < 360; a += 10) {
      const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      const [x, y] = viewOf(camera).dot(add(head.at, rotate(head.turn, [0, ((c + 1) * body.head.height) / 2, (s * body.head.depth) / 2])));
      expect(x).toBeGreaterThan(frame.left);
      expect(x).toBeLessThan(frame.right);
      expect(y).toBeGreaterThan(frame.top);
      expect(y).toBeLessThan(frame.bottom);
    }
  }
});
