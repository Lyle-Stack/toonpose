// Every frame of a motion as a file, for a film: bun examples/frames.ts backflip 30
import { mkdirSync, writeFileSync } from "node:fs";
import { MOTIONS } from "toonpose";
import type { Motion, MotionName } from "toonpose";
import type { Look } from "./draw";
import { pictureAt } from "./draw";

/** Only the time decides what is drawn: frames can be made in any order, and again, and are always the same. */
export const frames = (motion: Motion, fps: number, look?: Look): string[] =>
  Array.from({ length: Math.round(motion.seconds * fps) }, (_, i) => pictureAt(motion, i / fps, look));

if (import.meta.main) {
  const [name = "backflip", fps = "30"] = process.argv.slice(2);
  mkdirSync("frames", { recursive: true });
  const all = frames(MOTIONS[name as MotionName], Number(fps));
  all.forEach((svg, i) => writeFileSync(`frames/${String(i).padStart(4, "0")}.svg`, svg));
  console.log(`frames/ has ${all.length} pictures`);
}
