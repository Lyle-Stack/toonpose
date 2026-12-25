import { useSyncExternalStore } from "react"
import type { GroupName, HeadFile, Key, MotionName, OutfitName, Pair, PairName, Pose, Scene } from "toonpose"
import { BODIES, LIBRARY, MOTIONS, PAIR_LIBRARY } from "toonpose"
import type { Step } from "./row"
import { isRowOf, rowOf } from "./row"
import { isGoing } from "./shot"
import type { FrameName } from "./shot"

export type Page = "wall" | "scene" | "edit"
export const SPEEDS = [1, 0.5, 0.25] as const
/** The light begins on the left of the picture, a little to the front. */
export const LIGHT_FROM = -60
/** How it is looked at. None of this is in the JSON of the scene. */
export interface View {
  frame: FrameName
  /** The camera stands still while the figure goes past it. */
  isStill: boolean
  speed: (typeof SPEEDS)[number]
}
export interface Entry { name: readonly [string, string]; moment: number; around?: number; motion: Scene["motion"] }
export const ENTRIES = Object.assign({}, ...Object.values(LIBRARY)) as Record<MotionName, Entry>
export interface PairEntry extends Omit<Entry, "motion"> { pair: Pair }
export const PAIR_ENTRIES = Object.assign({}, ...Object.values(PAIR_LIBRARY)) as Record<PairName, PairEntry>
export const GROUP_OF = Object.fromEntries(Object.entries(LIBRARY).flatMap(([group, all]) => Object.keys(all).map((id) => [id, group]))) as Record<MotionName, GroupName>

export type Part = "head" | "torso" | "left" | "right" | "leftLeg" | "rightLeg" | "whole" | "wings"
export interface State {
  page: Page
  group: GroupName | "pairs"
  /** The motion it began with. `null` when it came in a link or as JSON. */
  id: MotionName | null
  /** Two at once. Then `scene.motion` is the one of the first, which has the time for both, and neither is changed by hand. */
  pair: PairName | null
  /** The clothes of the second one. Both have the same body. */
  outfit2: OutfitName
  /** Pictures of a head of their own, and who has it. Never in the scene: what is in there goes into the link. */
  head: HeadFile | null
  ownHeads: readonly [boolean, boolean]
  /** What was put in a row on the wall. It stays there while something else is looked at. */
  steps: readonly Step[]
  view: View
  scene: Scene
  /** Seconds. A loop goes on over the end of its round. */
  time: number
  isPlaying: boolean
  part: Part
  past: readonly Scene[]
  future: readonly Scene[]
}

let state: State = {
  future: [],
  group: "walks",
  head: null,
  id: "walk",
  isPlaying: true,
  outfit2: "jacket",
  ownHeads: [false, false],
  page: "wall",
  pair: null,
  part: "left",
  past: [],
  scene: { body: { from: "toon" }, camera: { above: 6, around: ENTRIES.walk.around ?? 25 }, motion: MOTIONS.walk, outfit: "tee" },
  steps: [],
  time: 0,
  view: { frame: "wide", isStill: false, speed: 1 },
}
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const get = () => state
export function set(change: Partial<State>) {
  state = { ...state, ...change }
  for (const listener of listeners) listener()
}
/** Only what `pick` gives makes a part of the page draw again. */
export const useApp = <T>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(state))

let last = { at: 0, tag: "" }
/** Changes with the same tag that follow each other closely are one step back. */
export function edit(change: Partial<Scene>, tag: string, more: Partial<State> = {}) {
  const now = performance.now()
  const isSame = tag === last.tag && now - last.at < 900
  last = { at: now, tag }
  const scene = { ...state.scene, ...change }
  set({ ...more, future: [], past: isSame ? state.past : [...state.past.slice(-99), state.scene], scene })
}
/** Where the camera is does not count as a step. */
export const look = (camera: Partial<Scene["camera"]>) => set({ scene: { ...state.scene, camera: { ...state.scene.camera, ...camera } } })

export const setView = (view: Partial<View>, more: Partial<State> = {}) => set({ ...more, view: { ...state.view, ...view } })
/** It is still the one from the wall, or `null` when something in it was changed. */
export const ownId = ({ id, scene }: State) => (id && scene.motion === MOTIONS[id] ? id : null)
/** What is shown is the row, or `null` when it is something else or was changed by hand. */
export const ownRow = ({ scene, steps }: State) => (isRowOf(steps, scene.motion) ? steps : null)
/** From where it is seen best. In a row that is from where the first one that goes somewhere is. */
export function bestAround(state: State): number {
  if (state.pair) return PAIR_ENTRIES[state.pair].around ?? 0
  const row = ownRow(state)
  const id = row ? (row.find((s) => isGoing(MOTIONS[s.id], BODIES.toon)) ?? row[0])?.id : ownId(state)
  return (id && ENTRIES[id].around) ?? 25
}
/** Changes the row, and what is shown if that is the row. */
export function setSteps(steps: readonly Step[]) {
  if (state.page === "wall" || !ownRow(state) || !steps.length) return set({ steps })
  const { motion } = rowOf(steps)
  const { camera } = state.scene
  const isBest = camera.around === bestAround(state)
  const next = { ...state, scene: { ...state.scene, motion }, steps }
  if (isBest) next.scene.camera = { ...camera, around: bestAround(next) }
  set({ scene: next.scene, steps, time: Math.min(state.time, motion.seconds - 0.001) })
}

export function undo(way: "past" | "future") {
  const other = way === "past" ? "future" : "past"
  const scene = state[way].at(-1)
  if (!scene) return
  last.tag = ""
  set({ [other]: [...state[other], state.scene], [way]: state[way].slice(0, -1), scene, time: Math.min(state.time, scene.motion.seconds) })
}

/** The key that is exactly at this time, or -1. */
export const activeKey = ({ scene, time }: State) => scene.motion.keys.findIndex((k) => Math.abs(k.at - time) < 0.004)
export function changeKey(i: number, change: Partial<Key>, tag: string, more: Partial<State> = {}) {
  const { motion } = state.scene
  const keys = motion.keys.map((k, n) => (n === i ? (Object.fromEntries(Object.entries({ ...k, ...change }).filter(([, v]) => v !== undefined)) as unknown as Key) : k))
  edit({ motion: { ...motion, keys } }, `${tag}${i}`, more)
}
export const changePose = (i: number, pose: Pose, tag: string) => changeKey(i, { pose }, `pose-${tag}-`)
export const jumpTo = (i: number) => {
  const { keys } = state.scene.motion
  set({ isPlaying: false, time: keys[Math.min(keys.length - 1, Math.max(0, i))]!.at })
}
