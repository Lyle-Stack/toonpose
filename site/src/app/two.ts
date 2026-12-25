import type { Body, Camera, Head, Light, OutfitName, Pair } from "toonpose"
import { OUTFITS, drawFigures, pairAt, viewOf } from "toonpose"

export interface Two {
  body: Body
  camera: Camera
  outfits: readonly [OutfitName, OutfitName]
  /** What the camera looks at, on the ground. */
  eye: readonly [number, number, number]
  light?: Light
  /** Without one it is the head that comes with it. */
  heads?: readonly [Head | undefined, Head | undefined]
  withProps?: boolean
  canBlink?: boolean
}

/** Both at a moment and their shadows, as SVG. In a light the library draws the real ones. */
export function drawTwo(pair: Pair, time: number, { body, camera, outfits, eye, heads, light, withProps = true, canBlink = true }: Two): string {
  const { dot } = viewOf(camera)
  const people = pairAt(pair, [body, body], time)
  const [rx, flat] = [body.shoulders * 1.9, Math.max(0.12, Math.sin((camera.above * Math.PI) / 180))]
  const shadows = light ? [] : people.map(({ at }) => {
    const [x, y] = dot(at)
    return `<ellipse cx="${x.toFixed(1)}" cy="${(y + 2).toFixed(1)}" rx="${rx}" ry="${(rx * flat).toFixed(1)}" opacity=".1"/>`
  })
  const figures = drawFigures(people.map(({ blink, bones, mood, props }, i) => ({ blink: canBlink ? blink : 0, body, bones, head: heads?.[i], mood, outfit: OUTFITS[outfits[i]!], props: withProps ? props : [] })), camera, light)
  const [x, y] = dot([-eye[0], 0, -eye[2]])
  return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})">${shadows.join("")}${figures}</g>`
}
