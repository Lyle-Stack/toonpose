import { useEffect } from "react"
import type { MotionName, OutfitName, PairName, Scene } from "toonpose"
import { LIBRARY, MOTIONS, OUTFITS, PAIRS, readScene } from "toonpose"
import { FRAMES, type FrameName } from "./shot"
import { readRow, rowOf, writeRow } from "./row"
import type { State } from "./store"
import { GROUP_OF, LIGHT_FROM, SPEEDS, bestAround, get, ownId, ownRow, set, useApp } from "./store"

const has = <T extends object>(all: T, key: string): key is Extract<keyof T, string> => Object.hasOwn(all, key)

// All of it is in the part of the address after #, which a browser does not send to the server:
//   #jumps                          a kind of motion on the wall
//   #backflip?body=real&frame=tall  a motion that comes with it
//   #handshake?outfit2=sport        one for two people
//   #wave?light=dusk&from=60       in a light
//   #walk*3,backflip,wave           several in a row, a loop with its seconds
//   #<the packed scene>?edit        one that was changed, or written by an AI
const MOST = 400_000

async function pack(scene: Scene): Promise<string> {
  const packed = new Blob([JSON.stringify(scene)]).stream().pipeThrough(new CompressionStream("deflate-raw"))
  const bytes = new Uint8Array(await new Response(packed).arrayBuffer())
  let text = ""
  for (const b of bytes) text += String.fromCharCode(b)
  return btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
}
/** `null` when it is not one of ours. What is in it is checked like anything that is pasted. */
async function unpack(packed: string): Promise<Scene | null> {
  try {
    const bytes = Uint8Array.from(atob(packed.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0))
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).pipeThrough(new TextDecoderStream()).getReader()
    let text = ""
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      text += value
      // A few letters can unpack to very much.
      if (text.length > MOST) {
        void reader.cancel()
        return null
      }
    }
    return readScene(text).scene
  } catch {
    return null
  }
}

export async function toHash(state: State): Promise<string> {
  const { group, outfit2, page, pair, scene, view } = state
  if (page === "wall") return `#${group}`
  const more = new URLSearchParams()
  if (page === "edit") more.set("edit", "1")
  if (view.frame !== "wide") more.set("frame", view.frame)
  if (view.isStill) more.set("still", "1")
  if (view.speed !== 1) more.set("speed", String(view.speed))
  const row = ownRow(state)
  const name = pair ?? (row ? writeRow(row) : ownId(state))
  const isPlain = name && Object.keys(scene.body).every((k) => k === "from" || Object.keys(scene.body[k as "long"] ?? {}).length === 0)
  if (isPlain) {
    const { camera } = scene
    if (scene.body.from !== "toon") more.set("body", scene.body.from)
    if (scene.outfit !== "tee") more.set("outfit", scene.outfit)
    if (pair && outfit2 !== "jacket") more.set("outfit2", outfit2)
    if (camera.around !== bestAround(state)) more.set("around", String(camera.around))
    if (camera.above !== 6) more.set("above", String(camera.above))
    const { light } = scene
    if (light) more.set("light", light.time ?? "day")
    if (light && light.from !== LIGHT_FROM) more.set("from", String(light.from))
    if (light?.above !== undefined) more.set("high", String(light.above))
    if (scene.props === false) more.set("props", "0")
  }
  return `#${isPlain ? name : await pack(scene)}${more.size ? `?${more}` : ""}`
}

async function open(hash: string) {
  const [what = "", query = ""] = hash.replace(/^#/, "").split("?")
  if (!what || what === "pairs" || has(LIBRARY, what)) return set({ group: (what || get().group) as State["group"], page: "wall" })
  const more = new URLSearchParams(query)
  const now = get()
  // A card says only the name: the body, the clothes and the picture stay as they are. With settings it is all as the link says.
  const base = query ? { ...now, scene: { ...now.scene, body: { from: "toon" as const }, light: undefined, outfit: "tee" as const }, outfit2: "jacket" as const, view: { frame: "wide", isStill: false, speed: 1 } as State["view"] } : now
  let scene: Scene | null
  let id: MotionName | null = null
  const pair: PairName | null = has(PAIRS, what) ? what : null
  let { steps } = now
  // A packed scene has neither of these letters.
  const isRow = /[,*]/.test(what)
  if (isRow) {
    const written = readRow(what)
    if (!written.length) return set({ page: "wall" })
    // Going back to it does not have to work it out again.
    if (writeRow(steps) !== writeRow(written)) steps = written
  }
  if (isRow || pair || has(MOTIONS, what)) {
    if (!isRow && !pair) id = what as MotionName
    const motion: Scene["motion"] = pair ? PAIRS[pair].a : id ? MOTIONS[id] : rowOf(steps).motion
    const best = bestAround({ ...now, id, pair, scene: { ...now.scene, motion }, steps })
    const number = (key: string, or: number) => (more.has(key) ? Number(more.get(key)) : or)
    const said = {
      // Sizes somebody made for one do not fit the hands of two.
      body: more.has("body") ? { from: more.get("body") } : pair ? { from: base.scene.body.from } : base.scene.body,
      camera: { above: number("above", 6), around: number("around", best) },
      light: more.has("light") ? { above: more.has("high") ? Number(more.get("high")) : undefined, from: number("from", LIGHT_FROM), time: more.get("light") } : base.scene.light,
      motion: { keys: [{ at: 0 }], seconds: 1 },
      outfit: more.get("outfit") ?? base.scene.outfit,
      ...(more.get("props") === "0" && { props: false }),
    }
    const read = readScene(JSON.stringify(said)).scene
    scene = read && { ...read, motion }
  } else scene = await unpack(what)
  // While it was unpacked somebody can have gone on.
  if (location.hash !== hash) return
  if (!scene) return set({ page: "wall" })
  const frame = more.get("frame") ?? base.view.frame
  const speed = more.has("speed") ? Number(more.get("speed")) : base.view.speed
  const outfit2 = more.get("outfit2") ?? base.outfit2
  set({
    future: [],
    group: pair ? "pairs" : id ? GROUP_OF[id] : now.group,
    id,
    isPlaying: true,
    outfit2: has(OUTFITS, outfit2) ? (outfit2 as OutfitName) : "jacket",
    page: more.has("edit") && !pair ? "edit" : "scene",
    pair,
    past: [],
    scene,
    steps,
    time: 0,
    view: { frame: has(FRAMES, frame) ? (frame as FrameName) : "wide", isStill: more.has("still") || base.view.isStill, speed: SPEEDS.find((s) => s === speed) ?? 1 },
  })
}

/** Goes to another page, so that the browser can go back from it. */
export async function goTo(change: Partial<State>) {
  set(change)
  const hash = await toHash(get())
  if (hash !== location.hash) history.pushState(null, "", hash)
}

/** The address always says what is on the page, so reloading keeps it, and going back works. */
export function useAddress() {
  const { scene, view, page, group, id, pair, outfit2 } = useApp((s) => s)
  useEffect(() => {
    // The browser would do it before the other page is there. The wall goes to where it was by itself.
    history.scrollRestoration = "manual"
    const read = () => void open(location.hash)
    read()
    window.addEventListener("hashchange", read)
    return () => window.removeEventListener("hashchange", read)
  }, [])
  useEffect(() => {
    if (page === "wall") return
    const from = location.hash
    const wait = setTimeout(async () => {
      const hash = await toHash(get())
      const now = get()
      // Somebody can have clicked on a link just now: then that one counts.
      if (now.scene === scene && now.outfit2 === outfit2 && now.view === view && now.page === page && location.hash === from && hash !== from) history.replaceState(null, "", hash)
    }, 500)
    return () => clearTimeout(wait)
  }, [scene, view, page, group, id, pair, outfit2])
}
