import * as toonpose from "toonpose"
import type { MotionName, Scene } from "toonpose"
import { BODIES, MOTIONS, follow, frameAt, sceneBody, travel, viewOf } from "toonpose"
import { describe, expect, test } from "vitest"
import { forAi } from "./forAi"
import { FRAMES, canStandStill, isGoing, shotOf } from "./shot"

const sceneOf = (id: MotionName, more: Partial<Scene> = {}): Scene => ({ body: { from: "toon" }, camera: { above: 6, around: -70 }, motion: MOTIONS[id], outfit: "tee", ...more })
const all = Object.keys(MOTIONS) as MotionName[]

describe("shotOf", () => {
  test.each(Object.entries(FRAMES))("all of every motion is in the picture: %s", (_, [w, h]) => {
    for (const id of all) {
      const [motion, body, camera] = [MOTIONS[id], BODIES.toon, { above: 6, around: 25 }]
      for (const isStill of motion.loop ? [false] : [false, true]) {
        const { box, eye } = shotOf(motion, body, camera, { aspect: w / h, isStill, withProps: false })
        expect(box[2] / box[3]).toBeCloseTo(w / h)
        for (const p of [0, 0.37, 0.6, 0.99]) {
          const time = p * motion.seconds
          const [at, cam] = [travel(motion, body, time), eye(time)]
          const [x, y] = viewOf(camera).dot([at[0] - cam[0], 0, at[2] - cam[2]])
          const { left, right, top, bottom } = frameAt({ ...motion, props: undefined }, body, camera, time)
          expect(left + x, id).toBeGreaterThan(box[0] - 8)
          expect(right + x, id).toBeLessThan(box[0] + box[2] + 8)
          expect(top + y, id).toBeGreaterThan(box[1] - 8)
          expect(bottom + y, id).toBeLessThan(box[1] + box[3] + 8)
        }
      }
    }
  }, 60_000)

  test("one that goes on for ever comes in on one side and goes out on the other", () => {
    const [motion, body, camera] = [MOTIONS.run, BODIES.toon, { above: 6, around: -80 }]
    const { box, seconds, still } = shotOf(motion, body, camera, { aspect: 16 / 9, isStill: true })
    const x = (time: number) => viewOf(camera).dot(travel(motion, body, time).map((v, i) => v - still![i]!) as [number, number, number])[0]
    expect(x(0)).toBeLessThan(box[0])
    expect(x(seconds - 0.01)).toBeGreaterThan(box[0] + box[2])
    // The step goes on where it was.
    expect((seconds / motion.seconds) % 1).toBeCloseTo(0)
  })

  test("only what goes somewhere can go past a camera", () => {
    expect((["walk", "longJump"] as const).map((id) => canStandStill(MOTIONS[id], BODIES.toon))).toEqual([true, true])
    expect((["typing", "climbLadder"] as const).map((id) => canStandStill(MOTIONS[id], BODIES.toon))).toEqual([false, false])
  })
})

/** Runs the code that is in the text. */
function run(text: string): (seconds: number) => string {
  const code = text.match(/```ts\n([\s\S]*?)```/)![1]!
  const names = code.match(/import \{ (.*) \} from "toonpose"/)![1]!.split(", ")
  for (const name of names) expect(toonpose, name).toHaveProperty(name)
  const body = code.replace(/^import .*$/m, "").replace("export ", "").replace("(seconds: number): string", "(seconds)").replace(").scene!", ").scene")
  return new Function(...names, `${body}; return pictureAt`)(...names.map((name) => toonpose[name as "sample"])) as (seconds: number) => string
}
describe("forAi", () => {
  const textOf = (scene: Scene, id: MotionName | null, { isStill = false, speed = 1, isZh = true } = {}) =>
    forAi({ id, isGoing: isGoing(scene.motion, sceneBody(scene)), isZh, name: "", scene, shot: shotOf(scene.motion, sceneBody(scene), scene.camera, { aspect: 16 / 9, isStill, withProps: scene.props !== false }), size: FRAMES.wide, speed })

  test("names a motion that comes with it, and writes out one that was changed", () => {
    expect(textOf(sceneOf("backflip"), "backflip")).toContain("const motion = MOTIONS.backflip;")
    const own = textOf(sceneOf("backflip", { body: { from: "toon", wide: { belly: 1.4 } } }), null)
    expect(own).not.toContain("MOTIONS")
    expect(own).toContain('"belly": 1.4')
  })

  test.each([
    ["walk", {}], ["walk", { isStill: true }], ["walk", { isStill: true, speed: 0.5 }], ["longJump", { isStill: true }], ["jumpShot", { isZh: false, speed: 0.25 }], ["typing", {}],
  ] as const)("the code draws what is on the page: %s %o", (id, how) => {
    const scene = sceneOf(id)
    const picture = run(textOf(scene, id, how))
    const own = run(textOf(scene, null, how))
    for (const seconds of [0, 0.7, 3.1]) {
      expect(picture(seconds)).toMatch(/^<svg .*<path/)
      expect(picture(seconds)).not.toMatch(/NaN|undefined/)
      expect(own(seconds)).toBe(picture(seconds))
    }
    expect(picture(0.7)).not.toBe(picture(0))
  })

  test("half the speed is the same picture at twice the time, and one that ends stays", () => {
    const [fast, slow] = [1, 0.5].map((speed) => run(textOf(sceneOf("backflip"), "backflip", { speed })))
    expect(slow!(1)).toBe(fast!(0.5))
    expect(fast!(99)).toBe(fast!(MOTIONS.backflip.seconds))
  })

  test("the camera that goes along is the one of the library", () => {
    const { eye } = shotOf(MOTIONS.walk, BODIES.toon, { above: 6, around: 0 }, { aspect: 1 })
    expect(eye(1.3)).toEqual(follow(MOTIONS.walk, BODIES.toon, 1.3))
  })

  test("without the things there are none", () => {
    expect(textOf(sceneOf("typing", { props: false }), "typing")).not.toContain("propsAt")
  })
})
