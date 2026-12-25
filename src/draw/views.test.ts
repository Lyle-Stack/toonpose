import { describe, expect, test } from "vitest";
import { BODIES, OUTFITS, drawFigure, headOfPictures, readHead, sample } from "..";

const src = (name: string) => `data:image/png;base64,${name}`;
const view = (name: string, more = {}) => ({ chin: [30, 100], height: 110, src: src(name), top: 0, width: 80, ...more });
const at = (views: Record<string, unknown>, around: number, more = {}) =>
  drawFigure(sample({ keys: [{ at: 0 }], seconds: 1 }, BODIES.toon, 0).bones, { body: BODIES.toon, camera: { above: 0, around }, head: headOfPictures({ views, ...more }), outfit: OUTFITS.tee });
/** Which picture it is, and if it is mirrored. */
const seen = (svg: string) => {
  const g = /scale\((-?)[\d.]+ [\d.]+\) translate\([^)]*\)"><image href="data:image\/png;base64,(\w+)"/.exec(svg);
  return g && `${g[1]}${g[2]}`;
};

describe("headOfPictures", () => {
  test("the closest picture, mirrored for the other side, and an own one wins", () => {
    const one = { 0: view("front"), 90: view("left") };
    expect([0, 30, 60, 90, -60, -90].map((a) => seen(at(one, a)))).toEqual(["front", "front", "left", "left", "-left", "-left"]);
    expect(seen(at({ ...one, [-90]: view("right") }, -90))).toBe("right");
    expect(seen(at({ ...one, 270: view("right") }, -90))).toBe("right");
  });

  test("from behind it is a plain back with the same hair, and not a face", () => {
    const one = { 0: view("front"), 90: view("left") };
    expect(seen(at(one, 180, { hair: "#aa3311" }))).toBeNull();
    expect(at(one, 180, { hair: "#aa3311" })).toContain("#aa3311");
    expect(seen(at({ ...one, 180: view("back") }, 180))).toBe("back");
    expect(seen(at({ ...one, 180: view("back") }, -150))).toMatch(/back$/);
  });
});

describe("readHead", () => {
  test("goes through a file and back", () => {
    const file = { hair: "#aa3311", views: { "-90": view("right"), 0: view("front") } };
    expect(readHead(JSON.stringify(file))).toEqual(file);
    expect(readHead(file)).toEqual(file);
  });

  test("only takes pictures, and nothing that is somewhere else", () => {
    const bad = {
      5: view("x", { src: "https://example.com/a.png" }), 10: view("x", { src: 'data:image/png;base64,AA"/><script>' }), 15: view("x", { src: "data:image/svg+xml;base64,AAAA" }),
      20: view("x", { width: Number.NaN }), 25: view("x", { height: -4 }), 30: view("x", { chin: [4] }), 35: view("x", { top: 100 }), 40: view("x", { width: "9" }), 45: null, 50: "x", banana: view("x"),
    };
    expect(readHead({ views: bad })).toBeNull();
    expect(readHead({ hair: "red;}", views: { ...bad, 0: view("front", { more: 1 }) } })).toEqual({ views: { 0: view("front") } });
    for (const other of [null, undefined, 3, [], {}, "", "{", "[]", '{"views":[]}', { views: "x" }]) expect(readHead(other)).toBeNull();
    expect(() => headOfPictures({})).toThrow("no picture");
  });
});
