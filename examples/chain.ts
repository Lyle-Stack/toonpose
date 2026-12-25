// Several motions of the library, one after the other: bun examples/chain.ts
import { BODIES, chain } from "toonpose";
import type { Step } from "toonpose";
import { figureAt, save, viewBoxOf } from "./draw";

/** For a loop say how long it goes on. Each one starts where the one before ended. */
export const STORY: Step[] = [{ motion: "runSkidStop" }, { motion: "backflip" }, { motion: "dribble", seconds: 2 }, { motion: "cheerLoop", seconds: 1.5 }];

if (import.meta.main) {
  // Make it once and keep it. It is a motion like all others, and `starts` says when each step begins.
  const { motion, starts } = chain(STORY);
  console.log(starts);
  const camera = { above: 6, around: -60 };
  const box = viewBoxOf(motion, BODIES.toon, camera);
  const [, , width, height] = box.split(" ").map(Number) as [number, number, number, number];
  const COUNT = 16;
  const row = Array.from({ length: COUNT }, (_, i) => {
    const time = (i / (COUNT - 1)) * motion.seconds;
    return `<svg x="${i * width}" width="${width}" height="${height}" viewBox="${box}">${figureAt(motion, time, { camera })}</svg>`;
  });
  save("chain.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COUNT * width} ${height}">${row.join("")}</svg>`);
}
