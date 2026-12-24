import { writeFileSync } from "node:fs";
import { BODIES, OUTFITS, drawFigure, follow, frameOf, propsAt, sample, travel, viewOf } from "toonpose";
import type { Body, Camera, FigureOptions, Motion } from "toonpose";

export interface Look extends Partial<FigureOptions> {
  /** False leaves out the chair, the ball and so on. */
  withProps?: boolean;
}
export const CAMERA: Camera = { above: 6, around: 25 };

/**
 * The figure at a moment, as SVG to put in a picture of your own. 0 0 is on the ground, where the camera looks.
 * The camera goes along with the figure. For one that stands still see `walk-across.ts`.
 */
export function figureAt(motion: Motion, time: number, look: Look = {}): string {
  const { body = BODIES.toon, camera = CAMERA, outfit = OUTFITS.tee, withProps = true, props = withProps ? propsAt(motion, body, time) : [], ...rest } = look;
  const { blink, bones, mood } = sample(motion, body, time);
  // `sample` keeps the hips over 0 0. How far it has gone is in `travel`, in space, and `dot` puts that on the picture.
  const at = travel(motion, body, time);
  const eye = follow(motion, body, time);
  const [x, y] = viewOf(camera).dot([at[0] - eye[0], 0, at[2] - eye[2]]);
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${drawFigure(bones, { blink, body, camera, mood, outfit, props, ...rest })}</g>`;
}

/** A viewBox with room for all of the motion, so the picture does not jump between two frames. */
export function viewBoxOf(motion: Motion, body: Body = BODIES.toon, camera: Camera = CAMERA, withProps = true): string {
  const { bottom, left, right, top } = frameOf(motion, body, camera, withProps);
  return [left, top, right - left, bottom - top].map(Math.round).join(" ");
}

/** A whole SVG file of one moment. */
export const pictureAt = (motion: Motion, time: number, look: Look = {}): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBoxOf(motion, look.body, look.camera, look.withProps)}">${figureAt(motion, time, look)}</svg>`;

export function save(name: string, svg: string) {
  writeFileSync(name, svg);
  console.log(name);
}
