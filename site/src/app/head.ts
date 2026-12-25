import type { Head, HeadFile } from "toonpose"
import { headOfPictures, readHead } from "toonpose"
import { toast } from "@/components/ui/toast"
import { t } from "./i18n"
import type { State } from "./store"
import { get, set } from "./store"

// The pictures are in this browser and nowhere else: not in the link, not in the JSON of the scene, and on no server.
type Kept = Pick<State, "head" | "ownHeads">
const DB = "toonpose"
const KEY = "head"

const done = <T>(request: IDBRequest<T>) => new Promise<T>((ok, no) => {
  request.onsuccess = () => ok(request.result)
  request.onerror = () => no(request.error)
})
async function shelf(mode: IDBTransactionMode): Promise<{ db: IDBDatabase; all: IDBObjectStore }> {
  const request = indexedDB.open(DB, 1)
  request.onupgradeneeded = () => request.result.createObjectStore(DB)
  const db = await done(request)
  return { all: db.transaction(DB, mode).objectStore(DB), db }
}
/** What was there the last time. */
export async function loadHead() {
  try {
    const { all, db } = await shelf("readonly")
    const kept = (await done(all.get(KEY))) as Partial<Kept> | undefined
    db.close()
    const head = readHead(kept?.head)
    if (head) set({ head, ownHeads: [kept?.ownHeads?.[0] === true, kept?.ownHeads?.[1] === true] })
  } catch {
    // Without it there is simply no head of their own.
  }
}
let wait: ReturnType<typeof setTimeout> | undefined
/** A little later: while something is pulled it changes all the time. */
function save() {
  clearTimeout(wait)
  wait = setTimeout(async () => {
    try {
      const { head, ownHeads } = get()
      const { all, db } = await shelf("readwrite")
      await done((head ? all.put({ head, ownHeads } satisfies Kept, KEY) : all.delete(KEY)) as IDBRequest)
      db.close()
    } catch {
      toast.add({ description: t("這個瀏覽器不讓網頁存資料，重新整理後要再放一次。可以先下載頭的檔案。", "This browser does not let the page keep anything. Download the file of the head, or it is gone after a reload."), title: t("頭沒有存起來", "The head was not kept"), type: "error" })
    }
  }, 300)
}
export function setHead(head: HeadFile | null) {
  set({ head, ...(!head && { ownHeads: [false, false] as const }) })
  save()
}
/** Who has it: the first or the second one. */
export function wearHead(who: 0 | 1, isOwn: boolean) {
  const [a, b] = get().ownHeads
  set({ ownHeads: who === 0 ? [isOwn, b] : [a, isOwn] })
  save()
}

// The drawing is made again for every picture, so it only has a short address of the picture in it, and not all of the picture.
const short = new Map<string, { url: string; image: HTMLImageElement }>()
function shortOf(src: string): string {
  const known = short.get(src)
  if (known) return known.url
  const [kind, data] = src.slice(5).split(";base64,") as [string, string]
  const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: kind }))
  // Held on to, so that it is there at once each time.
  const image = new Image()
  image.src = url
  short.set(src, { image, url })
  return url
}
let last: { file: HeadFile; head: Head } | null = null
/** The head of the first or the second one, or nothing for the one that comes with it. */
export function headOf({ head: file, ownHeads }: Pick<State, "head" | "ownHeads">, who: 0 | 1): Head | undefined {
  if (!file || !ownHeads[who]) return undefined
  if (last?.file !== file) {
    const used = new Set(Object.values(file.views).map((v) => v.src))
    for (const [src, { url }] of short) if (!used.has(src)) { URL.revokeObjectURL(url); short.delete(src) }
    last = { file, head: headOfPictures({ ...file, views: Object.fromEntries(Object.entries(file.views).map(([at, v]) => [at, { ...v, src: shortOf(v.src) }])) }) }
  }
  return last.head
}
