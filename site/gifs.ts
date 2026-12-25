// Draws a small GIF of every motion for the wall, into public/gif: bun run gifs
// Not in git: `build` makes them again from the motions.
import { spawn } from "node:child_process"
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { availableParallelism } from "node:os"
import { fileURLToPath } from "node:url"
import { BODIES, LIBRARY, OUTFITS, drawFigure, propsAt, sample, travel, viewOf } from "toonpose"
import type { Motion } from "toonpose"
import sharp from "sharp"
import { groundDots, isGoing, shotOf } from "./src/app/shot"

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
  // The dots have to be where they were after one round, or they jump.
  const [gx, , gz] = travel(motion, body, motion.seconds)
  const round = Math.hypot(gx, gz)
  const gap = motion.loop ? round / Math.max(1, Math.round(round / 90)) : 90
  const dots = isGoing(motion, body) && gap > 45 ? `<path d="${groundDots([cam[0], cam[2]], box[2], camera, gap)}" stroke="#b9b9bd" stroke-width="6" stroke-linecap="round"/>` : ""
  const shadow = `<ellipse cy="2" rx="${body.shoulders * 1.9}" ry="${body.shoulders * 0.23}" opacity=".1"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="${box.join(" ")}">${dots}<g transform="translate(${x} ${y})">${shadow}${figure}</g></svg>`
}

async function gif({ around = 25, motion }: { around?: number; motion: Motion }) {
  const count = Math.max(2, Math.round(motion.seconds * FPS))
  const step = motion.seconds / count
  // Stairs and a ladder have nothing below them at the start, so a loop is shown when it is on its way.
  const times = Array.from({ length: motion.loop ? count : count + 1 }, (_, i) => (motion.loop ? UNDER_WAY * motion.seconds + i * step : Math.min(i * step, motion.seconds)))
  const frames = await Promise.all(times.map((time) => sharp(Buffer.from(picture(motion, around, time))).flatten({ background: BACK }).png({ compressionLevel: 1 }).toBuffer()))
  const delay = times.map((_, i) => (!motion.loop && i === times.length - 1 ? REST : Math.round(step * 1000)))
  return sharp(frames, { join: { animated: true } }).gif({ colours: 32, delay, dither: 0, loop: 0 }).toBuffer()
}

const entries = Object.values(LIBRARY).flatMap((group) => Object.entries(group as Record<string, { around?: number; motion: Motion }>))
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
