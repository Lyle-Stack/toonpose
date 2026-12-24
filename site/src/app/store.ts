import { useSyncExternalStore } from "react"
import type { Key, Pose, Scene } from "toonpose"
import { MOTIONS } from "toonpose"

export type Part = "head" | "torso" | "left" | "right" | "leftLeg" | "rightLeg" | "whole" | "wings"
interface State {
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
  isPlaying: true,
  part: "left",
  past: [],
  scene: { body: { from: "toon" }, camera: { above: 6, around: 25 }, motion: MOTIONS.walkInAndWave, outfit: "sport" },
  time: 0,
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
