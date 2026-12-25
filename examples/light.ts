// In a light: bun examples/light.ts wave 1.2 dusk -60
import { MOTIONS, TIMES } from "toonpose";
import type { Light, Motion, MotionName, TimeOfDay } from "toonpose";
import { figureAt, save, viewBoxOf } from "./draw";

/** `from` is seen on the picture: 0 is from the camera, -90 from the left, 90 from the right, 180 from behind. */
export function litAt(motion: Motion, time: number, light: Light): string {
  const viewBox = viewBoxOf(motion);
  const [x, y, w, h] = viewBox.split(" ");
  // The shadow on the ground comes with the figure. What is behind has a colour that fits the time.
  const { back } = TIMES[light.time ?? "day"];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${back}"/>${figureAt(motion, time, { light })}</svg>`;
}

if (import.meta.main) {
  const [name = "wave", time = "1.2", when = "dusk", from = "-60"] = process.argv.slice(2);
  save(`${name}-${when}.svg`, litAt(MOTIONS[name as MotionName], Number(time), { from: Number(from), time: when as TimeOfDay }));
}
