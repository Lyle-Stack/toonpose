import type { Chain, Motion, MotionName } from "toonpose"
import { MOTIONS, chain } from "toonpose"

/** One of several motions in a row. Only a loop has seconds: the others play once. */
export interface Step { id: MotionName; seconds?: number }
/** So many still make one motion that can be written down and shared. */
export const MOST_STEPS = 10
export const MOST_SECONDS = 10
export function stepOf(id: MotionName, seconds?: number): Step {
  const motion: Motion = MOTIONS[id]
  // One step of a walk is too short to see it.
  return motion.loop ? { id, seconds: Math.min(MOST_SECONDS, Math.max(1, seconds ?? Math.max(2, Math.round(motion.seconds)))) } : { id }
}
const rows = new WeakMap<readonly Step[], Chain>()
/** Takes a moment to work out, so it is done once, and not before somebody wants to see it. */
export function rowOf(steps: readonly Step[]): Chain {
  const row = rows.get(steps) ?? chain(steps.map(({ id, seconds }) => ({ motion: id, seconds })))
  rows.set(steps, row)
  return row
}
/** Without working it out. */
export const isRowOf = (steps: readonly Step[], motion: Motion) => rows.get(steps)?.motion === motion

// One alone gets a comma too: without it, it is that motion and not a row.
export const writeRow = (steps: readonly Step[]) => steps.map(({ id, seconds }) => id + (seconds ? `*${seconds}` : "")).join(",") + (steps.length === 1 ? "," : "")
/** Somebody can have written it by hand: what is not known is left out. */
export const readRow = (text: string): Step[] =>
  text.split(",").flatMap((part) => {
    const [id = "", seconds] = part.split("*")
    return Object.hasOwn(MOTIONS, id) ? [stepOf(id as MotionName, Number(seconds) || undefined)] : []
  }).slice(0, MOST_STEPS)
