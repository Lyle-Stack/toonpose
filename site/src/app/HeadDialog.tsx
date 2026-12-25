import { useRef, useState } from "react"
import type { HeadPicture } from "toonpose"
import { OUTFITS, drawFigure, frameAt, readHead, sample } from "toonpose"
import { DownloadIcon, FlipHorizontal2Icon, FolderOpenIcon, ImagePlusIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Toggle } from "@/components/ui/toggle"
import { headOf, setHead, wearHead } from "./head"
import { SLOTS, angleOf, makePicture, mirrored } from "./headPicture"
import { t } from "./i18n"
import { Choice } from "./Rows"
import { bodyOf } from "./shot"
import { get, useApp } from "./store"

const FILE = "my-head.json"
const NAMES: Record<number, string> = { 0: t("正面", "Front"), 90: t("左耳那邊", "Its left ear"), 180: t("背面", "Back"), [-90]: t("右耳那邊", "Its right ear") }
const nameOf = (at: number) => (NAMES[at] ? `${NAMES[at]} ${at}°` : `${at}°`)
const STILL = { keys: [{ at: 0 }], seconds: 1 }

/** Which head somebody has. The pictures are made ready in a window of its own. */
export function HeadRows({ who = 0, label = t("頭", "Head") }: { who?: 0 | 1; label?: string }) {
  const hasHead = useApp((s) => s.head !== null)
  const isOwn = useApp((s) => s.ownHeads[who])
  const [isOpen, setIsOpen] = useState(false)
  return (
    <FieldSet>
      <FieldLegend variant="label">{label}</FieldLegend>
      <div className="flex flex-wrap items-center gap-1">
        <Choice className="w-auto" label={label} value={isOwn ? "own" : "plain"} names={{ plain: t("預設", "Default"), own: t("自己的", "Your own") }} onChange={(v) => (v === "own" && !hasHead ? setIsOpen(true) : wearHead(who, v === "own"))} />
        {hasHead && <Button variant="ghost" size="sm" onClick={() => setIsOpen(true)}>{t("修改", "Change")}</Button>}
      </div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-3xl"><HeadPanel who={who} /></DialogContent>
      </Dialog>
    </FieldSet>
  )
}

function HeadPanel({ who }: { who: 0 | 1 }) {
  const head = useApp((s) => s.head)
  const [at, setAt] = useState(0)
  /** The files as they were chosen, to take the background away or not. Only for as long as this window is open. */
  const [raw, setRaw] = useState<Readonly<Record<number, { file: Blob; isCleared: boolean; couldClear: boolean }>>>({})
  /** What went wrong. It is said in the window, because everything behind it is dim. */
  const [note, setNote] = useState("")
  const choose = useRef<HTMLInputElement>(null)
  const open = useRef<HTMLInputElement>(null)
  const views = head?.views ?? {}
  const own = views[at]

  const put = (slot: number, picture: HeadPicture | null, hair?: string) => {
    const now = get().head
    const { [slot]: _, ...rest } = (now?.views ?? {}) as Record<string, HeadPicture>
    const next = picture ? { ...rest, [slot]: picture } : rest
    // The hair for a plain back comes from the first picture, and from the front if there is one.
    setHead(Object.keys(next).length ? { hair: hair && (slot === 0 || !now?.hair) ? hair : now?.hair, views: next } : null)
  }
  const take = async (file: Blob, slot: number, withBack = false) => {
    const made = await makePicture(file, withBack)
    if (!made) return false
    const isFirst = get().head === null
    put(slot, made.picture, made.hair)
    setRaw((r) => ({ ...r, [slot]: { couldClear: made.isCleared || (withBack && !!r[slot]?.couldClear), file, isCleared: made.isCleared } }))
    if (isFirst) wearHead(who, true)
    if (made.isFull && !withBack) setNote(t(`${nameOf(slot)}的圖還有背景：顏色不只一種，沒辦法自動去掉。請用透明背景的 PNG。`, `${nameOf(slot)} still has a background: it has more than one colour, so it cannot be taken away. Use a PNG with nothing behind the head.`))
    return true
  }
  /** One goes where somebody clicked. Of several, each goes where its name says. */
  const takeAll = async (files: readonly File[]) => {
    setNote("")
    const bad: string[] = []
    for (const file of files) {
      const slot = files.length === 1 ? at : angleOf(file.name)
      if (slot === null || !(await take(file, slot))) bad.push(file.name)
    }
    const names = bad.slice(0, 5).join(t("、", ", "))
    if (bad.length) setNote(files.length === 1 ? t(`${names} 打不開，要是圖片。`, `${names} is not a picture that can be opened.`) : t(`有 ${bad.length} 個沒有放進來：${names}。要是圖片，而且一次放很多張時，檔名要寫角度，例如 45.png。`, `${bad.length} not used: ${names}. They have to be pictures, and several at once need the angle in their names, like 45.png.`))
  }
  const openFile = async (file: File | undefined) => {
    const next = file && readHead(await file.text())
    if (!next) return setNote(t("這不是頭的檔案。", "This is not the file of a head."))
    setNote("")
    setRaw({})
    setHead(next)
    wearHead(who, true)
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(get().head)], { type: "application/json" }))
    Object.assign(document.createElement("a"), { download: FILE, href: url }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div
      className="flex min-w-0 flex-col gap-4"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        void takeAll([...e.dataTransfer.files])
      }}
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <DialogTitle>{t("自己的頭", "A head of your own")}</DialogTitle>
          <DialogDescription>{t("從頭頂往下看，臉朝下。點一格，放從那個角度看到的頭。一張就能用，越多角度轉得越順。圖片只留在這個瀏覽器裡，不會上傳。", "Seen from above, with the face down. Click a place and choose the head as it is seen from there. One is enough, and with more it turns better. The pictures stay in this browser and are never sent anywhere.")}</DialogDescription>
        </div>
        <DialogClose render={<Button variant="ghost" size="icon-sm" aria-label={t("關閉", "Close")} />}><XIcon /></DialogClose>
      </div>
      <input ref={choose} type="file" accept="image/*" multiple hidden onChange={(e) => { void takeAll([...(e.target.files ?? [])]); e.target.value = "" }} />
      <input ref={open} type="file" accept=".json,application/json" hidden onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = "" }} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Ring at={at} views={views} onChange={(slot) => { setAt(slot); if (!views[slot]) choose.current?.click() }} />
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">{nameOf(at)}</h3>
          <div className="grid grid-cols-2 gap-2">
            {own ? <Marks key={own.src} picture={own} onChange={(p) => put(at, p)} /> : (
              <button type="button" className="flex h-52 flex-col items-center justify-center gap-2 border border-dashed text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" onClick={() => choose.current?.click()}>
                <ImagePlusIcon className="size-5" />{t("選圖片，或拖進來", "Choose a picture, or drop it")}
              </button>
            )}
            <Preview at={at} who={who} />
          </div>
          {own && (
            <>
              <p className="text-muted-foreground">{t("拖藍點：下面的放在下巴、脖子的中間，上面的放在頭頂。", "Pull the blue dots: the lower one to the chin, in the middle of the neck, and the upper one to the top of the head.")}</p>
              <div className="flex flex-wrap gap-1">
                <Button variant="outline" size="sm" onClick={() => choose.current?.click()}><ImagePlusIcon data-icon="inline-start" />{t("換一張", "Another one")}</Button>
                <Button variant="outline" size="sm" onClick={async () => { put(at, await mirrored(own)); setRaw(({ [at]: _, ...r }) => r) }}><FlipHorizontal2Icon data-icon="inline-start" />{t("左右翻轉", "Mirror")}</Button>
                {raw[at]?.couldClear && <Toggle variant="outline" size="sm" pressed={raw[at].isCleared} onPressedChange={(on) => void take(raw[at]!.file, at, !on)}>{t("去掉背景", "No background")}</Toggle>}
                <Button variant="outline" size="sm" onClick={() => put(at, null)}><Trash2Icon data-icon="inline-start" />{t("移除", "Remove")}</Button>
              </div>
            </>
          )}
          {own && raw[at]?.isCleared && <p className="text-muted-foreground">{t("背景自動去掉了。臉要是也少了一塊，就關掉「去掉背景」，改用透明背景的 PNG。", "The background was taken away. If a part of the face is gone too, turn “No background” off and use a PNG with nothing behind the head.")}</p>}
          <p className="text-muted-foreground">{t("半透明的是自動鏡射的。沒有圖的角度會用最近的一張。背面沒有圖時，用同髮色的後腦勺。", "The pale ones are mirrored by themselves. Between two pictures the closest one is used. Without one of the back there is a plain back of a head with the same hair.")}</p>
        </div>
      </div>
      <p role="status" className="text-destructive empty:hidden">{note}</p>
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button variant="outline" size="sm" disabled={!head} onClick={download}><DownloadIcon data-icon="inline-start" />{t("下載頭的檔案", "Download the head")}</Button>
        <Button variant="outline" size="sm" onClick={() => open.current?.click()}><FolderOpenIcon data-icon="inline-start" />{t("打開頭的檔案", "Open a head")}</Button>
        <DialogClose render={<Button size="sm" className="ml-auto" />}>{t("完成", "Done")}</DialogClose>
      </div>
    </div>
  )
}

/** The places around a head that is seen from above. It looks down, so its left is on the right here. */
function Ring({ at, views, onChange }: { at: number; views: Readonly<Record<string, HeadPicture>>; onChange: (at: number) => void }) {
  return (
    <div role="group" aria-label={t("角度", "Angles")} className="relative mx-auto aspect-square w-full max-w-88">
      <svg viewBox="-50 -50 100 100" className="pointer-events-none absolute inset-0 size-full text-muted-foreground" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth=".8">
          <path d="M-3 16L0 21L3 16" /><path d="M-14.6 -2q-4 1 -1 6M14.6 -2q4 1 1 6" /><ellipse rx="15" ry="17" className="fill-muted" />
        </g>
        <g fontSize="4" textAnchor="middle" fill="currentColor"><text y="1.5">{t("頭頂", "Top")}</text><text y="29">{t("正面", "Front")}</text><text y="-25.5">{t("背面", "Back")}</text></g>
      </svg>
      {SLOTS.map((slot) => {
        const [own, other] = [views[slot], views[-slot]]
        const [s, c] = [Math.sin((slot * Math.PI) / 180), Math.cos((slot * Math.PI) / 180)]
        const what = own ? t("有圖", "has a picture") : other ? t("自動鏡射", "mirrored") : t("沒有圖", "empty")
        return (
          <button
            key={slot}
            type="button"
            data-slot-at={slot}
            aria-label={`${nameOf(slot)}，${what}`}
            aria-pressed={slot === at}
            className="absolute flex size-[11%] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border bg-background text-muted-foreground outline-none hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-foreground aria-pressed:ring-2 aria-pressed:ring-foreground"
            style={{ left: `${50 + s * 43.5}%`, top: `${50 + c * 43.5}%` }}
            onClick={() => onChange(slot)}
          >
            {own || other ? <img alt="" draggable={false} src={(own ?? other)!.src} className={cn("size-full object-contain p-[12%]", !own && "-scale-x-100 opacity-35")} /> : <PlusIcon className="size-3 opacity-50" />}
          </button>
        )
      })}
    </div>
  )
}

/** The picture with its chin and its top, that can be pulled. */
function Marks({ picture, onChange }: { picture: HeadPicture; onChange: (picture: HeadPicture) => void }) {
  const { src, width, height, chin: [cx = 0, cy = 0], top } = picture
  const svg = useRef<SVGSVGElement>(null)
  const [held, setHeld] = useState<"chin" | "top" | null>(null)
  const edge = Math.max(width, height) * 0.09
  const least = height * 0.1
  const move = (what: "chin" | "top", x: number, y: number) => {
    const in_ = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)) * 10) / 10
    onChange(what === "chin" ? { ...picture, chin: [in_(x, 0, width), in_(y, top + least, height)] } : { ...picture, top: in_(y, 0, cy - least) })
  }
  const dot = (what: "chin" | "top", x: number, y: number, label: string) => (
    <g>
      <path d={`M0 ${y}H${width}`} className="stroke-handle" strokeWidth={edge * 0.08} strokeDasharray={edge * 0.25} />
      <circle
        data-mark={what}
        role="button"
        tabIndex={0}
        aria-label={label}
        cx={x}
        cy={y}
        r={edge * 0.5}
        strokeWidth={edge * 0.12}
        className="cursor-move touch-none fill-handle/80 stroke-white outline-none hover:fill-handle focus-visible:stroke-black"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setHeld(what) }}
        onPointerMove={(e) => {
          if (held !== what) return
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
          move(what, p.x, p.y)
        }}
        onPointerUp={() => setHeld(null)}
        onPointerCancel={() => setHeld(null)}
        onKeyDown={(e) => {
          const way = { ArrowDown: [0, 2], ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2] }[e.key]
          if (!way) return
          e.preventDefault()
          move(what, x + way[0]!, y + way[1]!)
        }}
      ><title>{label}</title></circle>
    </g>
  )
  return (
    <svg ref={svg} viewBox={`${-edge} ${-edge} ${width + edge * 2} ${height + edge * 2}`} className="h-52 w-full bg-stage select-none" role="group" aria-label={t("圖片", "Picture")}>
      <image href={src} width={width} height={height} />
      {dot("top", cx, top, t("頭頂", "Top of the head"))}
      {dot("chin", cx, cy, t("下巴", "Chin"))}
    </svg>
  )
}

/** How it sits on the body, seen from there. */
function Preview({ at, who }: { at: number; who: 0 | 1 }) {
  const state = useApp((s) => s)
  const body = bodyOf(state.scene)
  const camera = { above: 6, around: at }
  const { bones } = sample(STILL, body, 0)
  const { top } = frameAt(STILL, body, camera, 0)
  const high = body.head.height * 1.75
  const outfit = OUTFITS[who ? state.outfit2 : state.scene.outfit]
  return (
    <svg
      viewBox={`${-high * 0.45} ${top - high * 0.06} ${high * 0.9} ${high}`}
      className="h-52 w-full bg-stage"
      role="img"
      aria-label={t("放在身體上的樣子", "On the body")}
      dangerouslySetInnerHTML={{ __html: drawFigure(bones, { body, camera, head: headOf({ head: state.head, ownHeads: [true, true] }, who), outfit }) }}
    />
  )
}
