// Draws a small GIF of every motion for the wall, into public/gif: bun run gifs
// Not in git: `build` makes them again from the motions.
import { spawn } from "node:child_process"
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { availableParallelism } from "node:os"
import { fileURLToPath } from "node:url"
import { BODIES, LIBRARY, OUTFITS, PAIR_LIBRARY, drawFigure, propsAt, sample, travel, viewOf } from "toonpose"
import type { Camera, Motion, Pair } from "toonpose"
import sharp from "sharp"
import { groundDots, isGoing, isPairGoing, shotOf, shotOfPair } from "./src/app/shot"
import { drawTwo } from "./src/app/two"

const OUT = new URL("./public/gif/", import.meta.url)
const SIZE = 200
const FPS = 10
/** The same as `--color-stage`. */
const BACK = "#f0f0f1"
/** One that ends rests on its last pose before it starts again. */
const REST = 900
/** Rounds. */
const UNDER_WAY = 3
const body = BODIES.toon

function picture(motion: Motion, around: number, time: number): string {
  const camera = { above: 6, around }
  const { box, eye } = shotOf(motion, body, camera, { aspect: 1 })
  const { bones, mood, blink } = sample(motion, body, time)
  const [at, cam] = [travel(motion, body, time), eye(time)]
  const [x, y] = viewOf(camera).dot([at[0] - cam[0], 0, at[2] - cam[2]])
  const figure = drawFigure(bones, { blink, body, camera, mood, outfit: OUTFITS.tee, props: propsAt(motion, body, time) })
  const [gx, , gz] = travel(motion, body, motion.seconds)
  const dots = isGoing(motion, body) ? dotsOf(cam, box[2], camera, motion.loop && Math.hypot(gx, gz)) : ""
  const shadow = `<ellipse cy="2" rx="${body.shoulders * 1.9}" ry="${body.shoulders * 0.23}" opacity=".1"/>`
  return svgOf(box, `${dots}<g transform="translate(${x} ${y})">${shadow}${figure}</g>`)
}
function pictureOfTwo(pair: Pair, around: number, time: number): string {
  const camera = { above: 6, around }
  const { box, eye } = shotOfPair(pair, body, camera, { aspect: 1 })
  const [from, to] = [eye(0), eye(pair.a.seconds)]
  const dots = isPairGoing(pair, body) ? dotsOf(eye(time), box[2], camera, pair.a.loop && Math.hypot(to[0] - from[0], to[2] - from[2])) : ""
  return svgOf(box, dots + drawTwo(pair, time, { body, camera, eye: eye(time), outfits: ["tee", "jacket"] }))
}
const svgOf = (box: readonly number[], inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="${box.join(" ")}">${inside}</svg>`
/** They have to be where they were after one round of a loop, or they jump. */
function dotsOf(cam: readonly [number, number, number], wide: number, camera: Camera, round: number | false | undefined): string {
  const gap = round ? round / Math.max(1, Math.round(round / 90)) : 90
  return gap > 45 ? `<path d="${groundDots([cam[0], cam[2]], wide, camera, gap)}" stroke="#b9b9bd" stroke-width="6" stroke-linecap="round"/>` : ""
}

type Shown = { around?: number } & ({ motion: Motion } | { pair: Pair })
async function gif(shown: Shown) {
  const isTwo = "pair" in shown
  const motion = isTwo ? shown.pair.a : shown.motion
  const draw = (time: number) => (isTwo ? pictureOfTwo(shown.pair, shown.around ?? 0, time) : picture(shown.motion, shown.around ?? 25, time))
  const count = Math.max(2, Math.round(motion.seconds * FPS))
  const step = motion.seconds / count
  // Stairs and a ladder have nothing below them at the start, so a loop is shown when it is on its way.
  const times = Array.from({ length: motion.loop ? count : count + 1 }, (_, i) => (motion.loop ? UNDER_WAY * motion.seconds + i * step : Math.min(i * step, motion.seconds)))
  const frames = await Promise.all(times.map((time) => sharp(Buffer.from(draw(time))).flatten({ background: BACK }).png({ compressionLevel: 1 }).toBuffer()))
  const delay = times.map((_, i) => (!motion.loop && i === times.length - 1 ? REST : Math.round(step * 1000)))
  return sharp(frames, { join: { animated: true } }).gif({ colours: 32, delay, dither: 0, loop: 0 }).toBuffer()
}

const entries = [...Object.values(LIBRARY), ...Object.values(PAIR_LIBRARY)].flatMap((group) => Object.entries(group as Record<string, Shown>))
const [share, of] = process.argv.slice(2).map(Number)
if (share !== undefined && of) {
  for (const [i, [id, entry]] of entries.entries()) if (i % of === share) writeFileSync(new URL(`${id}.gif`, OUT), await gif(entry))
} else {
  rmSync(OUT, { force: true, recursive: true })
  mkdirSync(OUT, { recursive: true })
  // Half of the machine, so that it stays usable.
  const many = Math.min(8, Math.max(1, Math.floor(availableParallelism() / 2)))
  const run = (i: number) => new Promise((done) => spawn(process.execPath, [fileURLToPath(import.meta.url), String(i), String(many)], { stdio: "inherit" }).on("exit", done))
  if ((await Promise.all(Array.from({ length: many }, (_, i) => run(i)))).some((code) => code !== 0)) process.exit(1)
  console.log(`${entries.length} GIFs in site/public/gif`)
}
