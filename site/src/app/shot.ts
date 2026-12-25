import type { Body, Camera, Frame, Motion, Pair, Scene } from "toonpose"
import { follow, followPair, frameOf, framePair, sceneBody, travel, viewOf } from "toonpose"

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

/** Both of them together go somewhere. */
export const isPairGoing = (pair: Pair, body: Body) => {
  const [from, ...rest] = [0, 0.25, 0.5, 0.75, 1].map((p) => followPair(pair, [body, body], pair.a.seconds * p)) as [Vec, ...Vec[]]
  return rest.some((at) => Math.hypot(at[0] - from[0], at[2] - from[2]) > tallOf(body) * 0.05)
}

interface How { aspect: number; isStill?: boolean; withProps?: boolean }
/** Where the camera is and how much it sees. Everything the figure does fits in it. */
export const shotOf = (motion: Motion, body: Body, camera: Camera, { isStill = false, withProps = true, ...how }: How): Shot =>
  shotFrom({ camera, eyeAt: (time) => follow(motion, body, time), frame: frameOf(motion, body, camera, withProps), loop: !!motion.loop, seconds: motion.seconds, stands: isStill && canStandStill(motion, body), tall: tallOf(body), ...how })
export const shotOfPair = (pair: Pair, body: Body, camera: Camera, { isStill = false, ...how }: How): Shot => {
  const both = [body, body] as const
  return shotFrom({ camera, eyeAt: (time) => followPair(pair, both, time), frame: framePair(pair, both, camera), loop: !!pair.a.loop, seconds: pair.a.seconds, stands: isStill && isPairGoing(pair, body), tall: tallOf(body), ...how })
}

function shotFrom({ aspect, camera, eyeAt, frame, loop, seconds, stands, tall }: {
  aspect: number
  camera: Camera
  /** Where a camera that goes along looks. */
  eyeAt: (time: number) => Vec
  frame: Frame
  loop: boolean
  seconds: number
  /** The camera stands still, and what it looks at does not. */
  stands: boolean
  tall: number
}): Shot {
  const { dot } = viewOf(camera)
  let { left, right, top, bottom } = frame
  let still: Vec | null = null
  if (stands && !loop) {
    const eyes = Array.from({ length: 25 }, (_, i) => eyeAt((i / 24) * seconds))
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

  if (!stands || !loop) return { box, eye: still ? () => still! : eyeAt, seconds, still }
  // One that goes on for ever comes in on one side, goes out on the other, and starts again.
  const [from, to] = [eyeAt(0), eyeAt(seconds)]
  const round: Vec = [to[0] - from[0], 0, to[2] - from[2]]
  const [x, y] = dot(round).map((v) => Math.abs(v) / seconds) as [number, number]
  const across = Math.min((width + right - left) / x, (height * 0.25) / y, 40)
  // Whole rounds, so that the step goes on where it was.
  const rounds = Math.max(1, Math.ceil(across / seconds))
  still = [from[0] + (round[0] * rounds) / 2, 0, from[2] + (round[2] * rounds) / 2]
  return { box, eye: () => still!, seconds: rounds * seconds, still }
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
