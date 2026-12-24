// What happens in a motion, as eight moments next to each other: bun examples/strip.ts backflip
import { figureAt, save, viewBoxOf } from "./draw";
import { ENTRIES } from "./picture";

export function strip(name: string, count = 8): string {
  const { around = 25, motion } = ENTRIES[name]!;
  const camera = { above: 6, around };
  const box = viewBoxOf(motion, undefined, camera);
  const [, , width, height] = box.split(" ").map(Number) as [number, number, number, number];
  const all = Array.from({ length: count }, (_, i) => {
    // The end of a loop is its start. For the others the end is worth seeing.
    const time = (i / (motion.loop ? count : count - 1)) * motion.seconds;
    return `<svg x="${i * width}" width="${width}" height="${height}" viewBox="${box}">${figureAt(motion, time, { camera })}</svg>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${count * width} ${height}">${all.join("")}</svg>`;
}
if (import.meta.main) save("strip.svg", strip(process.argv[2] ?? "backflip"));
