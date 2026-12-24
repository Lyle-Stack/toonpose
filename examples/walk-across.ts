// The camera stands still and the figure walks past it: bun examples/walk-across.ts
import { BODIES, MOTIONS, OUTFITS, drawFigure, sample, travel, viewOf } from "toonpose";
import { save } from "./draw";

const WIDE = 1920;
const HIGH = 1080;
/** From the figure's right side: it walks to the right of the picture. */
const camera = { above: 4, around: -75 };

export function walkAcross(time: number): string {
  const body = BODIES.toon;
  const { blink, bones, mood } = sample(MOTIONS.walk, body, time);
  // `travel` is where it is by now. With this the foot that stands does not slide over the ground.
  const [x, y] = viewOf(camera).dot(travel(MOTIONS.walk, body, time));
  const size = 1.6;
  const figure = drawFigure(bones, { blink, body, camera, mood, outfit: OUTFITS.jacket });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${HIGH}"><path d="M0 900H${WIDE}" stroke="#1e231f" stroke-width="6"/><g transform="translate(200 900) scale(${size}) translate(${x.toFixed(1)} ${y.toFixed(1)})">${figure}</g></svg>`;
}
if (import.meta.main) save("walk-across.svg", walkAcross(6));
