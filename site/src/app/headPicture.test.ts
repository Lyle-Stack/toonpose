import { expect, test } from "vitest"
import type { Dots } from "./headPicture"
import { SLOTS, angleOf, clearBack, measure, toSlot } from "./headPicture"

/** A picture out of letters: `.` nothing, `w` white, `r` red, `k` black, `s` pale skin. */
const COLORS: Record<string, number[]> = { ".": [0, 0, 0, 0], k: [20, 20, 20, 255], r: [200, 40, 30, 255], s: [253, 238, 228, 255], w: [255, 255, 255, 255] }
const dots = (...rows: string[]): Dots => ({ data: new Uint8ClampedArray(rows.flatMap((row) => [...row].flatMap((c) => COLORS[c]!))), height: rows.length, width: rows[0]!.length })
const seen = ({ data, width }: Dots) => {
  const alpha = Array.from({ length: data.length / 4 }, (_, i) => (data[i * 4 + 3]! > 127 ? "#" : "."))
  return Array.from({ length: alpha.length / width }, (_, y) => alpha.slice(y * width, (y + 1) * width).join(""))
}

test("the angle is in the name of the file", () => {
  const names = { "-45.png": -45, "0.png": 0, "270.png": -90, "44.png": null, "45.png": 45, "IMG_2031.png": null, "back.webp": 180, "head -30.png": -30, "head_-90.png": -90, "head_90.png": 90, "me 3.png": null, "right.png": -90, "正面.png": 0, "背面2.png": 180 }
  for (const [name, at] of Object.entries(names)) expect(angleOf(name), name).toBe(at)
  expect(SLOTS).toHaveLength(24)
  expect([toSlot(-180), toSlot(200), toSlot(353), toSlot(-8)]).toEqual([180, -165, 0, -15])
  for (const slot of SLOTS) expect(toSlot(slot)).toBe(slot)
})

test("a plain background goes, and the same colour inside of the head stays", () => {
  const face = dots("wwwwwwwww", "wwkkkkkww", "wwkwwwkww", "wwkwwwkww", "wwkkkkkww", "wwwwwwwww")
  expect(clearBack(face)).toBe(true)
  expect(seen(face)).toEqual([".........", "..#####..", "..#####..", "..#####..", "..#####..", "........."])
})

test("a pale face in front of white stays", () => {
  const face = dots("wwwwwww", "wwsssww", "wwsssww", "wwsssww", "wwwwwww")
  expect(clearBack(face)).toBe(true)
  expect(seen(face)).toEqual([".......", "..###..", "..###..", "..###..", "......."])
})

test("a background that is already gone, or that has many colours, is left alone", () => {
  for (const rows of [["....", ".kk.", ".kk.", "...."], ["wwkk", "wrrk", "wrrk", "wwkk"]]) {
    const [before, after] = [dots(...rows), dots(...rows)]
    expect(clearBack(after)).toBe(false)
    expect(after.data).toEqual(before.data)
  }
})

test("the top, the chin and the colour of the hair", () => {
  const found = measure(dots("..........", "..rrrrrr..", "..rrrrrr..", "..wwwwwwww", "..wwwwww..", "..wwwwww..", "...wwww...", ".........."))!
  expect(found).toMatchObject({ bottom: 6, hair: "#c8281e", isFull: false, left: 2, right: 9, top: 1 })
  expect(found.middle).toBeGreaterThan(4)
  expect(found.middle).toBeLessThan(5.5)
  expect(measure(dots("....", "....", "...."))).toBeNull()
  expect(measure(dots("rrrrrr", "rrrrrr", "rrrrrr", "rrrrrr", "rrrrrr", "rrrrrr"))!.isFull).toBe(true)
})
