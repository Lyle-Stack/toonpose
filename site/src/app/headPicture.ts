import type { HeadPicture } from "toonpose"

/** One place on the ring, in degrees. */
export const STEP = 15
/** All of them, from the front around to the back on both sides. */
export const SLOTS = Array.from({ length: 360 / STEP }, (_, i) => i * STEP - 180 + STEP)
/** To the closest place on the ring: above -180, up to 180. */
export const toSlot = (deg: number) => {
  const at = (((Math.round(deg / STEP) * STEP) % 360) + 360) % 360
  return at > 180 ? at - 360 : at
}
const WORDS: readonly (readonly [RegExp, number])[] = [[/front|正面/i, 0], [/back|背面/i, 180], [/left|左/i, 90], [/right|右/i, -90]]
/** The angle that is in the name of a file: `45.png`, `-90.png`, `head_30.png`, `back.png`. `null` when there is none. */
export function angleOf(name: string): number | null {
  const plain = name.replace(/\.[a-z0-9]+$/i, "")
  // `head-45` is most likely not below 0.
  const number = /(?:^|[\s_(])(-\d{1,3})(?!\d)/.exec(plain)?.[1] ?? /(?<!\d)(\d{1,3})(?!\d)/.exec(plain)?.[1]
  // `1.png`, `2.png` are only counted, they say nothing about a side.
  if (number && Math.abs(Number(number)) <= 360 && Number(number) % 5 === 0) return toSlot(Number(number))
  return WORDS.find(([word]) => word.test(plain))?.[1] ?? null
}

/** As it comes out of a canvas: four numbers for each dot. */
export interface Dots { data: Uint8ClampedArray; width: number; height: number }
/** How different a dot has to be from the background. More would eat into a pale face in front of white. */
const FAR = 24

/**
 * Takes away a background of one colour, from the edge up to the head. What has the same colour inside
 * of the head stays. False when there was none, and then nothing is changed.
 */
export function clearBack({ data, width, height }: Dots): boolean {
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((i) => i * 4)
  const back = [0, 1, 2].map((c) => corners.reduce((sum, i) => sum + data[i + c]!, 0) / 4)
  const far = (i: number) => Math.hypot(data[i]! - back[0]!, data[i + 1]! - back[1]!, data[i + 2]! - back[2]!)
  if (corners.some((i) => data[i + 3]! < 250 || far(i) > 16)) return false
  const isBack = new Uint8Array(width * height)
  const next: number[] = []
  const look = (p: number) => { if (!isBack[p] && far(p * 4) < FAR) { isBack[p] = 1; next.push(p) } }
  for (let x = 0; x < width; x += 1) { look(x); look((height - 1) * width + x) }
  for (let y = 0; y < height; y += 1) { look(y * width); look(y * width + width - 1) }
  while (next.length) {
    const p = next.pop()!
    const x = p % width
    if (x > 0) look(p - 1)
    if (x < width - 1) look(p + 1)
    if (p >= width) look(p - width)
    if (p < (height - 1) * width) look(p + width)
  }
  // At the edge a dot is a little of both. How much is told by the strongest one next to it.
  const edge: [number, number][] = []
  for (let p = 0; p < isBack.length; p += 1) {
    if (isBack[p]) continue
    const [x, y] = [p % width, Math.floor(p / width)]
    let [touches, most] = [false, 1]
    for (let dy = -2; dy <= 2; dy += 1)
      for (let dx = -2; dx <= 2; dx += 1) {
        const [nx, ny] = [x + dx, y + dy]
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
        const q = ny * width + nx
        if (!isBack[q]) most = Math.max(most, far(q * 4))
        else if (Math.abs(dx) + Math.abs(dy) === 1) touches = true
      }
    if (touches) edge.push([p * 4, Math.min(1, far(p * 4) / most)])
  }
  for (const [i, much] of edge) {
    for (const c of [0, 1, 2]) data[i + c] = back[c]! + (data[i + c]! - back[c]!) / much
    data[i + 3] = Math.round(much * 255)
  }
  isBack.forEach((is, p) => { if (is) data[p * 4 + 3] = 0 })
  return true
}

export interface Measured { left: number; right: number; top: number; bottom: number; middle: number; hair: string; /** It fills its whole picture, so something is still behind it. */ isFull: boolean }
/** Where the head is in the picture. `null` when there is nothing. */
export function measure({ data, width, height }: Dots): Measured | null {
  let [left, right, top, bottom, sum, count] = [width, -1, height, -1, 0, 0]
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3]! < 60) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = y
      sum += x
      count += 1
    }
  if (right - left < 4 || bottom - top < 4) return null
  const colors: number[][] = [[], [], []]
  for (let y = top; y < top + (bottom - top) * 0.18; y += 1)
    for (let x = left; x <= right; x += 2) {
      const i = (y * width + x) * 4
      if (data[i + 3]! > 220) colors.forEach((list, c) => list.push(data[i + c]!))
    }
  const hair = colors.map((list) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 60)
  return { bottom, hair: `#${hair.map((v) => v.toString(16).padStart(2, "0")).join("")}`, isFull: count > (right - left + 1) * (bottom - top + 1) * 0.97, left, middle: sum / count, right, top }
}

const [LARGE, HIGH] = [1024, 512]
const canvasOf = (width: number, height: number) => {
  const canvas = Object.assign(document.createElement("canvas"), { height: Math.max(1, Math.round(height)), width: Math.max(1, Math.round(width)) })
  return { canvas, pen: canvas.getContext("2d", { willReadFrequently: true })! }
}
async function imageOf(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}
export interface Made { picture: HeadPicture; hair: string; isFull: boolean; /** A background was taken away. */ isCleared: boolean }
/** Makes a picture somebody chose ready: small, without what is behind it, and with a chin and a top. `null` when it is none. */
export async function makePicture(file: Blob, withBack = false): Promise<Made | null> {
  const url = URL.createObjectURL(file)
  try {
    const image = await imageOf(url)
    const [w, h] = [image.naturalWidth || HIGH, image.naturalHeight || HIGH]
    const size = Math.min(1, LARGE / Math.max(w, h))
    const { canvas, pen } = canvasOf(w * size, h * size)
    pen.drawImage(image, 0, 0, canvas.width, canvas.height)
    const dots = pen.getImageData(0, 0, canvas.width, canvas.height)
    const isCleared = !withBack && clearBack(dots)
    if (isCleared) pen.putImageData(dots, 0, 0)
    const found = measure(dots)
    if (!found) return null
    const { left, right, top, bottom, middle, hair, isFull } = found
    const [cw, ch] = [right - left + 1, bottom - top + 1]
    const k = Math.min(1, HIGH / ch)
    const small = canvasOf(cw * k, ch * k)
    small.pen.imageSmoothingQuality = "high"
    small.pen.drawImage(canvas, left, top, cw, ch, 0, 0, small.canvas.width, small.canvas.height)
    const n = (v: number) => Math.round(v * 10) / 10
    const { width, height } = small.canvas
    return { hair, isCleared, isFull, picture: { chin: [n((middle - left) * k), height], height, src: small.canvas.toDataURL("image/png"), top: 0, width } }
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}
/** Looks to the other side. */
export async function mirrored(picture: HeadPicture): Promise<HeadPicture> {
  const { canvas, pen } = canvasOf(picture.width, picture.height)
  pen.scale(-1, 1)
  pen.drawImage(await imageOf(picture.src), -canvas.width, 0)
  return { ...picture, chin: [picture.width - picture.chin[0]!, picture.chin[1]!], src: canvas.toDataURL("image/png") }
}
