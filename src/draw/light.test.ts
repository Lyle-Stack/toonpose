import { describe, expect, test } from "vitest";
import type { Light, TimeOfDay } from "..";
import { BODIES, MOTIONS, OUTFITS, PAIRS, TIMES, drawFigure, drawFigures, headOfViews, pairAt, picture, propsAt, sample } from "..";
import { SOME } from "../some";
import { litView } from "./light";

const camera = { above: 6, around: 25 };
const draw = (light?: Light, more = {}) => {
  const { bones, mood } = sample(MOTIONS.wave, BODIES.toon, 1);
  return drawFigure(bones, { body: BODIES.toon, camera, light, mood, outfit: OUTFITS.tee, ...more });
};
/** Where the shadow is on the picture: x, and y which goes down. */
const shadow = (svg: string) => {
  const p = [.../data-part="shadow"><path d="([^"]+)"/.exec(svg)![1]!.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
  const [x, y] = [p.map((v) => v[0]), p.map((v) => v[1])];
  return { bottom: Math.max(...y), left: Math.min(...x), right: Math.max(...x), top: Math.min(...y) };
};

test.each(Object.keys(TIMES) as TimeOfDay[])("everything is drawn with real numbers: %s", (time) => {
  for (const body of Object.values(BODIES)) for (const outfit of Object.values(OUTFITS)) for (const [id, m] of Object.entries(SOME)) for (const [around, from] of [[0, 0], [70, -90], [200, 180]] as const) {
    const { bones, mood } = sample(m, body, 1.1);
    expect(drawFigure(bones, { body, camera: { above: 10, around }, light: { from, time }, mood, outfit, props: propsAt(m, body, 1.1) }), id).not.toMatch(/NaN|undefined|Infinity|stroke-width="-/);
  }
}, 60_000);

describe("the shadow", () => {
  test("falls to the other side of the light, as it is seen on the picture", () => {
    const [left, right, front, behind] = [-90, 90, 0, 180].map((from) => shadow(draw({ from })));
    expect(left!.right).toBeGreaterThan(200);
    expect(right!.left).toBeLessThan(-200);
    expect(front!.top).toBeLessThan(-15);
    expect(behind!.bottom).toBeGreaterThan(15);
  });
  test("goes with the picture and not with the figure when the camera goes around", () => {
    for (const around of [0, 90, 200]) expect(shadow(draw({ from: -90 }, { camera: { above: 6, around } })).right).toBeGreaterThan(200);
  });
  test("is longer when the light is lower, and always has an end", () => {
    const [high, low, ground] = [70, 25, 0].map((above) => shadow(draw({ above, from: -90 })).right);
    expect(low!).toBeGreaterThan(high! * 1.5);
    expect(ground!).toBeLessThan(3000);
  });
  test("is one shape for two people, so it is nowhere twice as dark", () => {
    const people = pairAt(PAIRS.hug, [BODIES.toon, BODIES.toon], 1.5).map((p) => ({ ...p, body: BODIES.toon, outfit: OUTFITS.tee }));
    expect(drawFigures(people, camera, { from: -60 }).match(/data-part="shadow"/g)).toHaveLength(1);
  });
});

test("the dark side of a limb never jumps from one edge to the other", () => {
  const { lamp } = litView(camera, { from: -60 });
  const turns = Array.from({ length: 6 }, (_, k) => (k * Math.PI) / 6);
  for (const by of turns) {
    let before: number[] | null = null;
    for (let a = 0; a < 360; a += 0.5) {
      const r = (a * Math.PI) / 180;
      const { off, share } = lamp!.side([Math.sin(r) * Math.cos(by), Math.cos(r), Math.sin(r) * Math.sin(by)]);
      // What is seen of it is its middle, as much as there is of it.
      const now = [share, off[0] * share, off[1] * share];
      if (before) for (const i of [0, 1, 2]) expect(Math.abs(now[i]! - before[i]!)).toBeLessThan(0.1);
      before = now;
    }
  }
});

test("a head of your own gets the light too, also when it is a picture file", () => {
  const head = headOfViews({ 0: picture("front.png", { chin: [50, 100], height: 100, top: 0, width: 100 }) });
  expect(draw({ from: -60, time: "night" }, { head })).toMatch(/<image filter="url\(#toonpose-night\)"/);
  const own = headOfViews({ 0: { chin: [50, 100], draw: '<rect width="100" height="100" fill="#ffffff"/>', top: 0 } });
  expect(draw({ from: -60, time: "night" }, { head: own })).not.toContain('#ffffff"');
  expect(draw(undefined, { head: own })).not.toContain("<filter");
});
