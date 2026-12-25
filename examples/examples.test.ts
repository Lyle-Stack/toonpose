import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import { BODIES, MOTIONS, chain, sample, travel } from "toonpose";
import { catalogue } from "../docs/catalogue";
import { STORY } from "./chain";
import { slower, walkAndWave, withMood } from "./change";
import { pictureAt } from "./draw";
import { frames } from "./frames";
import { withHead } from "./own-head";
import { green, photos, robot, tall } from "./own-look";
import { JSON_TEXT, ownMotion } from "./own-motion";
import { litAt } from "./light";
import { modelOf } from "./model";
import { picture } from "./picture";
import { strip } from "./strip";
import { twoAt } from "./two";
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
  for (const svg of [twoAt("handshake", 1.2), twoAt("piggyback", 5), twoAt("tugOfWar", 0.3)]) isFine(svg);
  for (const time of ["day", "dusk", "night"] as const) isFine(litAt(MOTIONS.wave, 1, { from: 150, time }));
  expect(pictureAt(MOTIONS.wave, 1, { camera: { above: 6, around: 0 }, head: photos })).toContain('href="front.png"');
  const own = withHead(JSON.stringify({ views: { 0: { chin: [50, 100], height: 100, src: "data:image/png;base64,AAAA", top: 0, width: 100 } } }))(MOTIONS.wave, 1.2, -45);
  isFine(own);
  expect(own).toContain("base64,AAAA");
  expect(pictureAt(MOTIONS.sitDown, 2, { withProps: false }).length).toBeLessThan(pictureAt(MOTIONS.sitDown, 2).length);
});
test("frames are the same every time", () => {
  const all = frames(MOTIONS.wave, 10);
  expect(all).toHaveLength(Math.round(MOTIONS.wave.seconds * 10));
  expect(pictureAt(MOTIONS.wave, 0.7)).toBe(all[7]);
});
test("a 3D file of one and of two", () => {
  for (const name of ["wave", "handshake"]) expect(new TextDecoder().decode(modelOf(name).slice(0, 4))).toBe("glTF");
  expect(() => modelOf("nothing")).toThrow("nothing");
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

test("the story is one motion", () => {
  const { motion, starts } = chain(STORY);
  expect(starts).toHaveLength(STORY.length);
  for (const t of [0, ...starts.map((s) => s + 0.4)]) isFine(pictureAt(motion, t));
});
