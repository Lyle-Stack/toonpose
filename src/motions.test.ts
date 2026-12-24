import { expect, test } from "vitest";
import { LIBRARY, LOOPS, MOTIONS } from ".";
import type { Entry } from "./motions/entry";

const entries = Object.values(LIBRARY).flatMap((all) => Object.entries(all as Record<string, Entry>));
test("every name is there once, in two languages, and LOOPS is all loops", () => {
  expect(new Set(entries.map(([name]) => name)).size).toBe(entries.length);
  expect(Object.keys(MOTIONS).sort()).toEqual(entries.map(([name]) => name).sort());
  for (const [, entry] of entries) for (const text of entry.name) expect(text.length).toBeGreaterThan(0);
  expect([...LOOPS].sort()).toEqual(entries.filter(([, entry]) => entry.motion.loop).map(([name]) => name).sort());
});
test("every pose takes some time to get to", () => {
  for (const [name, { motion }] of entries) if (!motion.loop) motion.keys.forEach((k, i) => {
    if (i > 0 && !motion.keys[i - 1]!.pass) expect(k.over ?? 0, `${name} ${k.at}`).toBeGreaterThan(0);
  });
});
