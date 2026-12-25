import type { Body, Camera, Motion, Scene } from "toonpose"
import { follow, frameOf, sceneBody, travel, viewOf } from "toonpose"

/** How wide and how high the picture is. */
export const FRAMES = { wide: [1920, 1080], tall: [1080, 1920], square: [1080, 1080] } as const
export type FrameName = keyof typeof FRAMES
type Vec = readonly [number, number, number]

export interface Shot {
  /** x, y, width and height of the picture, for a figure that stands on 0 0. */
  box: readonly [number, number, number, number]
  /** What the camera looks at, on the ground. */
  eye: (time: number) => Vec
  /** The camera stands still: this is what it looks at, all the time. */
  still: Vec | null
  /** After this it starts again. */
  seconds: number
}

const bodies = new WeakMap<Scene["body"], Body>()
/** The library remembers what it worked out for a body, so the same sizes have to be the same object. */
export function bodyOf(scene: Scene): Body {
  const body = bodies.get(scene.body) ?? sceneBody(scene)
  bodies.set(scene.body, body)
  return body
}

const tallOf = (b: Body) => b.head.height + b.neck + b.torso + b.thigh + b.shin + b.foot * 7
const floor = ([x, , z]: Vec): Vec => [x, 0, z]
/** Does not stay where it is, on the ground. */
export const isGoing = (motion: Motion, body: Body) =>
  [0.25, 0.5, 0.75, 1].some((p) => Math.hypot(...floor(travel(motion, body, motion.seconds * p))) > tallOf(body) * 0.05)
/** What climbs has its ladder with it, so for that the camera always goes along. */
const isClimbing = (motion: Motion, body: Body) => !!motion.loop && Math.abs(travel(motion, body, motion.seconds)[1]) > 1
export const canStandStill = (motion: Motion, body: Body) => isGoing(motion, body) && !isClimbing(motion, body)

/** Where the camera is and how much it sees. Everything the figure does fits in it. */
export function shotOf(motion: Motion, body: Body, camera: Camera, { aspect, isStill = false, withProps = true }: { aspect: number; isStill?: boolean; withProps?: boolean }): Shot {
  const { dot } = viewOf(camera)
  const tall = tallOf(body)
  let { left, right, top, bottom } = frameOf(motion, body, camera, withProps)
  const stands = isStill && canStandStill(motion, body)
  let still: Vec | null = null
  if (stands && !motion.loop) {
    const eyes = Array.from({ length: 25 }, (_, i) => follow(motion, body, (i / 24) * motion.seconds))
    const middle = (k: 0 | 2) => (Math.min(...eyes.map((e) => e[k])) + Math.max(...eyes.map((e) => e[k]))) / 2
    still = [middle(0), 0, middle(2)]
    const dots = eyes.map((e) => dot([e[0] - still![0], 0, e[2] - still![2]]))
    const [xs, ys] = [dots.map((d) => d[0]), dots.map((d) => d[1])]
    left += Math.min(...xs)
    right += Math.max(...xs)
    top += Math.min(...ys)
    bottom += Math.max(...ys)
  }
  // The ground is always there, and nobody is larger than somebody who stands.
  bottom = Math.max(bottom, 0)
  const height = Math.max(tall / 0.74, (Math.max(bottom - top, tall) + tall * 0.06) / 0.94, (right - left) / 0.94 / aspect)
  const width = height * aspect
  const middle = left < -width * 0.47 || right > width * 0.47 ? (left + right) / 2 : 0
  const box = [middle - width / 2, (Math.min(top, -tall) + bottom - height) / 2, width, height] as const

  if (!stands || !motion.loop) return { box, eye: still ? () => still! : (time) => follow(motion, body, time), seconds: motion.seconds, still }
  // One that goes on for ever comes in on one side, goes out on the other, and starts again.
  const round = travel(motion, body, motion.seconds)
  const [x, y] = dot(floor(round)).map((v) => Math.abs(v) / motion.seconds) as [number, number]
  const across = Math.min((width + right - left) / x, (height * 0.25) / y, 40)
  // Whole rounds, so that the step goes on where it was.
  const rounds = Math.max(1, Math.ceil(across / motion.seconds))
  still = [(round[0] * rounds) / 2, 0, (round[2] * rounds) / 2]
  return { box, eye: () => still!, seconds: rounds * motion.seconds, still }
}

/** Dots on the ground that go by: the figure itself stays in the middle. `gone` is where the camera is. */
export function groundDots([gx, gz]: readonly [number, number], reach: number, camera: Camera, gap = 110): string {
  const { dot } = viewOf(camera)
  const rest = (v: number) => ((v % gap) + gap) % gap
  // Across the view it is wide, away from it only a few rows deep.
  const isTurned = Math.abs(Math.sin((camera.around * Math.PI) / 180)) > 0.7
  const wide = Math.ceil(reach / gap) * gap
  let d = ""
  for (let x = -wide; x <= wide; x += gap)
    for (let z = -gap * 2; z <= gap * 2; z += gap) {
      const [px, pz] = isTurned ? [z, x] : [x, z]
      const [dx, dy] = dot([px - rest(gx), 0, pz - rest(gz)])
      d += `M${dx.toFixed(1)} ${dy.toFixed(1)}h.01`
    }
  return d
}
