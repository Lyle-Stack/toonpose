// A motion that is there, but a little different: bun examples/change.ts
import { MOTIONS } from "toonpose";
import type { Motion } from "toonpose";
import { pictureAt, save } from "./draw";

/** Walks and waves: what is in `pose` is used instead of that part of the loop. The legs go on. */
export const walkAndWave: Motion = {
  keys: [
    { at: 0, loop: "walk", mood: "smile" },
    { at: 1.4, over: 0.4, loop: "walk", mood: "smile", pose: { left: { lift: 98, toward: 22, bend: 50, twist: -78, roll: 70, hand: "open" } } },
  ],
  seconds: 4,
};
/** Twice as slow. */
export const slower = (motion: Motion, by = 2): Motion => ({
  ...motion,
  keys: motion.keys.map((k) => ({ ...k, at: k.at * by, ...(k.over !== undefined && { over: k.over * by }) })),
  props: motion.props?.map((p) => ({ ...p, ...(p.by !== undefined && { by: p.by * by }), ...(p.path && { path: p.path.map((s) => ({ ...s, at: s.at * by })) }) })),
  seconds: motion.seconds * by,
});
/** Another face all the way through. */
export const withMood = (motion: Motion, mood: string): Motion => ({ ...motion, keys: motion.keys.map((k) => ({ ...k, mood })) });

if (import.meta.main) {
  save("walk-and-wave.svg", pictureAt(walkAndWave, 2.4));
  save("slow-flip.svg", pictureAt(slower(MOTIONS.backflip), 2.2, { camera: { above: 6, around: -70 } }));
  save("sad-sit.svg", pictureAt(withMood(MOTIONS.sitDown, "sad"), MOTIONS.sitDown.seconds));
}
