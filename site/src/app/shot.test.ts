import * as toonpose from "toonpose"
import type { HeadFile, MotionName, PairName, Scene } from "toonpose"
import { BODIES, LIBRARY, MOTIONS, PAIRS, follow, frameAt, pairAt, sceneBody, travel, viewOf } from "toonpose"
import { describe, expect, test } from "vitest"
import { forAi, forAiTwo } from "./forAi"
import { MOST_STEPS, readRow, rowOf, stepOf, writeRow } from "./row"
import { FRAMES, canStandStill, isGoing, isPairGoing, shotOf, shotOfPair } from "./shot"
import { drawTwo } from "./two"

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

  test.each([
    ["runTurnBack", "walk", "longJump", "swimFree"], ["walk", "sitDown", "typing", "backflip"], ["climbStairs", "jumpShot", "jumpShot"], ["sprint", "roundOff", "backflip", "flyHero", "landWings"], ["cartwheel", "crawl", "slide", "climbRope"],
  ] as MotionName[][])("all of a row is in the picture: %s, %s", (...ids) => {
    const { motion } = rowOf(ids.map((id) => stepOf(id)))
    const [body, camera] = [BODIES.toon, { above: 6, around: -60 }]
    for (const isStill of [false, true]) {
      const { box, eye } = shotOf(motion, body, camera, { aspect: 16 / 9, isStill, withProps: false })
      for (let time = 0; time < motion.seconds; time += 0.21) {
        const [at, cam] = [travel(motion, body, time), eye(time)]
        const [x, y] = viewOf(camera).dot([at[0] - cam[0], 0, at[2] - cam[2]])
        const { left, right, top, bottom } = frameAt({ ...motion, props: undefined }, body, camera, time)
        const out = Math.max(box[0] - left - x, right + x - box[0] - box[2], box[1] - top - y, bottom + y - box[1] - box[3])
        expect(out, `${isStill} ${time}`).toBeLessThan(8)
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

const FILE: HeadFile = { hair: "#aa3300", views: { 0: { chin: [50, 100], height: 100, src: "data:image/png;base64,AAAA", top: 0, width: 100 } } }
/** Runs the code that is in the text. */
function run(text: string): (seconds: number) => string {
  const code = text.match(/```ts\n([\s\S]*?)```/)![1]!
  const names = code.match(/import \{ (.*) \} from "toonpose"/)![1]!.split(", ")
  for (const name of names) expect(toonpose, name).toHaveProperty(name)
  const body = code.replace(/^import .*$/gm, "").replace("export ", "").replace("(seconds: number): string", "(seconds)").replace(").scene!", ").scene")
  return new Function("file", ...names, `${body}; return pictureAt`)(FILE, ...names.map((name) => toonpose[name as "sample"])) as (seconds: number) => string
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

  test("the light is written out, with what is behind it", () => {
    const text = textOf(sceneOf("wave", { light: { from: 60, time: "night" } }), "wave")
    expect(text).toContain('light: {"from":60,"time":"night"}')
    expect(run(text)(1)).toContain(`fill="${toonpose.TIMES.night.back}"`)
    expect(run(text)(1)).toContain('data-part="shadow"')
    expect(textOf(sceneOf("wave"), "wave")).not.toContain("light:")
  })

  test("a head of their own is a file that comes with it", () => {
    const scene = sceneOf("wave", { camera: { above: 6, around: 0 } })
    const wanted = { id: "wave" as const, isGoing: false, isZh: false, name: "", scene, shot: shotOf(scene.motion, BODIES.toon, scene.camera, { aspect: 1 }), size: FRAMES.square, speed: 1 }
    const text = forAi({ ...wanted, heads: [true, false] })
    expect(text).toContain('import file from "./my-head.json";')
    expect(text).not.toContain("base64")
    expect(run(text)(1)).toContain('<image href="data:image/png;base64,AAAA"')
    expect(forAi(wanted)).not.toContain("my-head.json")
    const two = { ...wanted, id: "handshake" as const, outfit2: "sport" as const, scene: { ...scene, motion: PAIRS.handshake.a }, shot: shotOfPair(PAIRS.handshake, BODIES.toon, scene.camera, { aspect: 1 }) }
    const count = (heads: readonly [boolean, boolean]) => run(forAiTwo({ ...two, heads }))(1).split("<image").length - 1
    expect([count([false, false]), count([true, false]), count([false, true]), count([true, true])]).toEqual([0, 1, 1, 2])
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

  test("a row is made again with the same motions", () => {
    const steps = [stepOf("walk", 3), stepOf("drinkCoffee"), stepOf("wave")]
    const { motion, starts } = rowOf(steps)
    const row = steps.map((s, i) => ({ ...s, name: s.id, start: starts[i]! }))
    const scene = sceneOf("walk", { motion })
    const wanted = { id: null, isGoing: true, isZh: true, name: "", scene, shot: shotOf(motion, BODIES.toon, scene.camera, { aspect: 16 / 9 }), size: FRAMES.wide, speed: 1 }
    const text = forAi({ ...wanted, row })
    expect(text).toContain('{ motion: "walk", seconds: 3 },')
    expect(text).not.toContain("readScene")
    const [picture, own] = [run(text), run(forAi(wanted))]
    for (const time of [0, 1.7, starts[1]! + 1, starts[2]! + 0.5, 99]) {
      expect(picture(time)).toMatch(/^<svg .*<path/)
      expect(picture(time)).not.toMatch(/NaN|undefined/)
      expect(own(time)).toBe(picture(time))
    }
    // The sizes of the body were changed: then it is all written out.
    expect(forAi({ ...wanted, row, scene: { ...scene, body: { from: "toon", wide: { belly: 1.4 } } } })).toContain("readScene")
  })
})

test("a row in the address", () => {
  const steps = [stepOf("walk", 3), stepOf("backflip"), stepOf("wave")]
  expect(writeRow(steps)).toBe("walk*3,backflip,wave")
  expect(readRow("walk*3,backflip,wave")).toEqual(steps)
  expect(readRow(writeRow([stepOf("backflip")]))).toEqual([stepOf("backflip")])
  // Somebody wrote it by hand.
  expect(readRow("walk*999,nobody,backflip*4,,constructor,run*x")).toEqual([stepOf("walk", 10), stepOf("backflip"), stepOf("run")])
  expect(readRow(Array(50).fill("wave").join(","))).toHaveLength(MOST_STEPS)
})

describe("two people", () => {
  const ids = Object.keys(PAIRS) as PairName[]
  const body = BODIES.toon
  test("have names of their own, because the address says only the name", () => {
    for (const id of ids) for (const names of [MOTIONS, LIBRARY, { pairs: 1 }]) expect(Object.hasOwn(names, id), id).toBe(false)
  })

  test.each(Object.entries(FRAMES))("are in the picture, with a camera that goes along and one that stands: %s", (_, [w, h]) => {
    for (const id of ids) {
      const [pair, camera] = [PAIRS[id], { above: 6, around: 20 }]
      for (const isStill of pair.a.loop ? [false] : [false, true]) {
        const { box, eye } = shotOfPair(pair, body, camera, { aspect: w / h, isStill })
        for (const p of [0, 0.3, 0.6, 1]) {
          const time = p * pair.a.seconds
          for (const { bones } of pairAt(pair, [body, body], time))
            for (const at of [bones.head.at, bones.pelvis.at, ...[bones.left, bones.right, bones.leftLeg, bones.rightLeg].map((l) => l.points[2])]) {
              const [x, y] = viewOf(camera).dot(at.map((v, i) => v - (i === 1 ? 0 : eye(time)[i]!)) as [number, number, number])
              const out = Math.max(box[0] - x, x - box[0] - box[2], box[1] - y, y - box[1] - box[3])
              expect(out, `${id} ${isStill} ${time}`).toBeLessThan(0)
            }
        }
      }
    }
  }, 60_000)

  test("who goes on for ever comes in on one side and goes out on the other", () => {
    const [pair, camera] = [PAIRS.chase, { above: 6, around: 0 }]
    const { box, seconds, still } = shotOfPair(pair, body, camera, { aspect: 16 / 9, isStill: true })
    const xs = (time: number) => pairAt(pair, [body, body], time).map(({ at }) => viewOf(camera).dot([at[0] - still![0], 0, at[2] - still![2]])[0])
    expect(Math.max(...xs(0))).toBeLessThan(box[0])
    expect(Math.min(...xs(seconds - 0.01))).toBeGreaterThan(box[0] + box[2])
    expect(ids.filter((id) => isPairGoing(PAIRS[id], body))).toEqual(expect.arrayContaining(["chase", "handInHand", "piggyback", "carryTogether"]))
    expect(isPairGoing(PAIRS.chat, body)).toBe(false)
  })

  test.each([["handshake", {}], ["chase", { isStill: true, speed: 0.5 }], ["tugOfWar", { isZh: false }], ["atComputer", { props: false }], ["sayGoodbye", { isStill: true }]] as const)("the code for an AI draws what is on the page: %s %o", (id, how: { isStill?: boolean; isZh?: boolean; props?: false; speed?: number }) => {
    const { isStill = false, isZh = true, props, speed = 1 } = how
    const pair = PAIRS[id]
    const scene: Scene = { body: { from: "toon" }, camera: { above: 6, around: -20 }, motion: pair.a, outfit: "tee", ...(props === false && { props }) }
    const shot = shotOfPair(pair, body, scene.camera, { aspect: 16 / 9, isStill })
    const text = forAiTwo({ id, isGoing: isPairGoing(pair, body), isZh, name: "", outfit2: "sport", scene, shot, size: FRAMES.wide, speed })
    const picture = run(text)
    // The same figures, whatever stands around them.
    const figures = (svg: string) => svg.slice(svg.indexOf('<g data-part'), svg.lastIndexOf("</g>"))
    for (const seconds of [0, 0.9, 2.2]) {
      const time = pair.a.loop ? (isStill ? (seconds * speed) % shot.seconds : seconds * speed) : Math.min(seconds * speed, pair.a.seconds)
      const own = drawTwo(pair, time, { body, camera: scene.camera, eye: shot.eye(time), outfits: ["tee", "sport"], withProps: props !== false })
      expect(picture(seconds)).not.toMatch(/NaN|undefined/)
      expect(figures(picture(seconds)).length).toBeGreaterThan(1000)
      expect(figures(picture(seconds))).toBe(figures(own))
    }
    expect(text.includes("props")).toBe(props !== false && [pair, pair.a, pair.b].some((x) => x.props?.length))
  })
})
