// With a head that was made on the site: bun examples/own-head.ts my-head.json wave 1.2 -45
import { readFileSync } from "node:fs";
import { MOTIONS, headOfPictures } from "toonpose";
import type { Motion, MotionName } from "toonpose";
import { pictureAt, save } from "./draw";

/** `file` is what is in the file, as text or as an object. Make the head once and keep it. */
export const withHead = (file: unknown) => {
  const head = headOfPictures(file);
  return (motion: Motion, time: number, around: number) => pictureAt(motion, time, { camera: { above: 6, around }, head });
};

if (import.meta.main) {
  const [file = "my-head.json", name = "wave", time = "1.2", around = "25"] = process.argv.slice(2);
  save(`${name}-own-head.svg`, withHead(readFileSync(file, "utf8"))(MOTIONS[name as MotionName], Number(time), Number(around)));
}
