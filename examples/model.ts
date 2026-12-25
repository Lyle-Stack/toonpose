// A 3D file that moves, for one or for two: bun examples/model.ts wave
import { writeFileSync } from "node:fs";
import { MOTIONS, OUTFITS, PAIRS, motionGlb, pairGlb } from "toonpose";
import type { MotionName, PairName } from "toonpose";

export function modelOf(name: string) {
  if (Object.hasOwn(PAIRS, name)) return pairGlb(PAIRS[name as PairName]);
  if (Object.hasOwn(MOTIONS, name)) return motionGlb(MOTIONS[name as MotionName], { outfit: OUTFITS.sport });
  throw new Error(`There is no motion "${name}", see docs/motions.md`);
}

if (import.meta.main) {
  const [name = "wave"] = process.argv.slice(2);
  writeFileSync(`${name}.glb`, modelOf(name));
  console.log(`${name}.glb`);
}
