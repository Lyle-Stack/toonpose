// One picture of a motion, at the moment that shows it best: bun examples/picture.ts backflip
import { LIBRARY } from "toonpose";
import type { Motion } from "toonpose";
import { pictureAt, save } from "./draw";

/** `moment` and `around` are a good second and a good side to see it from. `MOTIONS` has only the motions. */
export interface Entry { name: readonly [string, string]; moment: number; around?: number; motion: Motion }
export const ENTRIES = Object.assign({}, ...Object.values(LIBRARY)) as Record<string, Entry>;

export function picture(name: string): string {
  const { around = 25, moment, motion } = ENTRIES[name]!;
  return pictureAt(motion, moment, { camera: { above: 6, around } });
}
if (import.meta.main) save("picture.svg", picture(process.argv[2] ?? "backflip"));
