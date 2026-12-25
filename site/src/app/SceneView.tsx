import { useEffect, useState } from "react"
import type { BodyName, MotionName, PairName } from "toonpose"
import { LIBRARY, PAIRS } from "toonpose"
import { ArrowDownIcon, ArrowLeftIcon, ArrowUpIcon, BotIcon, BoxIcon, ChevronLeftIcon, ChevronRightIcon, LinkIcon, MinusIcon, PlusIcon, SlidersHorizontalIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Button, buttonVariants } from "@/components/ui/button"
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Slider } from "@/components/ui/slider"
import { goTo, toHash } from "./address"
import { copy } from "./copy"
import { forAi, forAiTwo } from "./forAi"
import { HeadRows } from "./HeadDialog"
import { BODY, FRAME, GROUP, isZh, t } from "./i18n"
import { LightRows, Outfits } from "./LookPanel"
import { downloadModel } from "./model"
import { Choice } from "./Rows"
import type { Step } from "./row"
import { MOST_SECONDS, MOST_STEPS, rowOf, stepOf } from "./row"
import type { FrameName } from "./shot"
import { FRAMES, bodyOf, canStandStill, isGoing, isPairGoing } from "./shot"
import { Stage, shotFor, useShot } from "./Stage"
import { ENTRIES, PAIR_ENTRIES, SPEEDS, bestAround, edit, get, look, ownId, ownRow, set, setSteps, setView, useApp } from "./store"
import { Play } from "./Timeline"

const nameOf = (id: MotionName, isChanged: boolean) => ENTRIES[id].name[isZh ? 0 : 1] + (isChanged ? t("（改過）", " (changed)") : "")
const pairNameOf = (pair: PairName) => PAIR_ENTRIES[pair].name[isZh ? 0 : 1]
const copyForAi = () => {
  const { head, id, outfit2, ownHeads, pair, scene, view } = get()
  const heads = [ownHeads[0], !!pair && ownHeads[1]] as const
  const common = { heads, isZh, scene, shot: shotFor(get()), size: FRAMES[view.frame], speed: view.speed }
  const steps = ownRow(get())
  const row = steps?.map((s, i) => ({ ...s, name: nameOf(s.id, false), start: rowOf(steps).starts[i]! }))
  const text = pair
    ? forAiTwo({ ...common, id: pair, isGoing: isPairGoing(PAIRS[pair], bodyOf(scene)), name: pairNameOf(pair), outfit2 })
    : forAi({ ...common, row, id: ownId(get()), isGoing: isGoing(scene.motion, bodyOf(scene)), name: id ? nameOf(id, !ownId(get())) : "" })
  void copy(text, t("已複製給 AI", "Copied for AI"), head && heads.some(Boolean)
    ? t("自己的頭是另一個檔案：在「修改」裡下載 my-head.json，一起給它。", "Your own head is a file of its own: download my-head.json under \"Change\", and give it that too.")
    : t("貼給做動畫的 AI，裡面有動作、設定和可以執行的程式。", "Paste it to the AI that makes the film. It has the motion, the settings, and code that runs."))
}
export const share = async () => {
  const hash = await toHash(get())
  history.replaceState(null, "", hash)
  await copy(location.href, t("已複製連結", "Copied the link"), (get().ownHeads[0] || (get().pair && get().ownHeads[1])) ? t("動作和設定都在網址裡。自己的頭不在裡面，別人會看到預設的頭。", "The motion and the settings are in the address. Your own head is not: others see the default one.") : t("動作和設定都在網址裡。", "The motion and the settings are in the address."))
}

/** One motion as it is in a film. */
export function SceneView({ canEdit }: { canEdit: boolean }) {
  const group = useApp((s) => s.group)
  const id = useApp((s) => s.id)
  const isOwn = useApp((s) => ownId(s) === null)
  const row = useApp(ownRow)
  const pair = useApp((s) => s.pair)
  const frame = useApp((s) => s.view.frame)
  const [w, h] = FRAMES[frame]
  const known = pair ?? id
  const ids = Object.keys(group === "pairs" ? PAIRS : LIBRARY[group])
  const next = (by: number) => ids[(ids.indexOf(known!) + by + ids.length) % ids.length]!
  // It can come from far down the wall.
  useEffect(() => {
    // Without the braces it gives React what `scrollTo` gives, which is something in newer browsers.
    window.scrollTo(0, 0)
  }, [known])
  return (
    <main className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center gap-2 p-3">
          <a href={`#${group}`} className={cn(buttonVariants({ variant: "outline" }))}><ArrowLeftIcon data-icon="inline-start" />{GROUP[group]}</a>
          <h2 className="truncate text-sm font-semibold">{row ? t(`${row.length} 個動作連著播`, `${row.length} motions in a row`) : pair ? pairNameOf(pair) : id ? nameOf(id, isOwn) : t("自己的動作", "Own motion")}</h2>
          {known && (
            <div className="ml-auto flex gap-1">
              <a href={`#${next(-1)}`} aria-label={t("上一個動作", "Previous motion")} className={cn(buttonVariants({ size: "icon", variant: "outline" }))}><ChevronLeftIcon /></a>
              <a href={`#${next(1)}`} aria-label={t("下一個動作", "Next motion")} className={cn(buttonVariants({ size: "icon", variant: "outline" }))}><ChevronRightIcon /></a>
            </div>
          )}
        </div>
        {/* As large as there is room for, and never cut off. */}
        <div className="@container-size flex h-(--high) items-center justify-center bg-foreground/15 lg:h-auto lg:min-h-0 lg:flex-1" style={{ "--high": `min(60svh, 100vw * ${h / w})` } as React.CSSProperties}>
          <div data-frame className="overflow-hidden" style={{ aspectRatio: `${w} / ${h}`, width: `min(100cqw, 100cqh * ${w / h})` }}><Stage /></div>
        </div>
        <Player />
      </div>
      <aside className="flex min-h-0 flex-col gap-5 border-t p-3 lg:overflow-y-auto lg:border-t-0 lg:border-l">
        <div className="flex flex-col gap-2">
          <Button size="lg" onClick={copyForAi}><BotIcon data-icon="inline-start" />{t("複製給 AI", "Copy for AI")}</Button>
          <Button variant="outline" onClick={share}><LinkIcon data-icon="inline-start" />{t("複製連結", "Copy link")}</Button>
          <Model />
          {id && !isOwn && <AddToRow id={id} />}
        </div>
        {row && <Steps steps={row} />}
        <Settings />
        {pair ? null : canEdit ? (
          <Button variant="outline" className="self-start" onClick={() => goTo({ page: "edit" })}><SlidersHorizontalIcon data-icon="inline-start" />{t("進階：改姿勢、時間和 JSON", "Advanced: poses, times and JSON")}</Button>
        ) : (
          <p className="text-xs text-muted-foreground">{t("要改姿勢或貼上 JSON，請用電腦打開。", "Open this on a computer to change poses or to paste JSON.")}</p>
        )}
      </aside>
    </main>
  )
}

/** A long row takes some seconds, and the page stands still for them: first it has to say so. */
function Model() {
  const [isBusy, setBusy] = useState(false)
  const make = () => {
    setBusy(true)
    setTimeout(() => {
      downloadModel()
      setBusy(false)
    }, 50)
  }
  return <Button variant="outline" disabled={isBusy} onClick={make}><BoxIcon data-icon="inline-start" />{isBusy ? t("正在做 3D 檔…", "Making the 3D file…") : t("下載 3D（GLB）", "Download 3D (GLB)")}</Button>
}

function AddToRow({ id }: { id: MotionName }) {
  const steps = useApp((s) => s.steps)
  if (steps.length >= MOST_STEPS) return null
  return <Button variant="outline" onClick={() => goTo({ page: "wall", steps: [...steps, stepOf(id)] })}><PlusIcon data-icon="inline-start" />{t("後面再接一個動作", "Add a motion after this one")}</Button>
}

/** The motions of a row: their order, and how long a loop goes on. */
function Steps({ steps }: { steps: readonly Step[] }) {
  const group = useApp((s) => s.group)
  const { starts } = rowOf(steps)
  const now = useApp((s) => Math.max(0, starts.findLastIndex((start) => start <= s.time + 0.01)))
  const change = (i: number, step: Step) => setSteps(steps.map((s, n) => (n === i ? step : s)))
  const swap = (i: number) => setSteps(steps.map((s, n) => (n === i ? steps[i + 1]! : n === i + 1 ? steps[i]! : s)))
  return (
    <FieldSet>
      <FieldLegend variant="label">{t("順序", "Order")}</FieldLegend>
      <ol className="flex flex-col gap-1">
        {steps.map((step, i) => {
          const { id, seconds } = step
          const name = nameOf(id, false)
          return (
            <li key={i} aria-current={i === now || undefined} className="flex flex-wrap items-center gap-1 border p-1 aria-[current]:border-foreground aria-[current]:bg-muted">
              <button type="button" className="flex h-7 min-w-0 flex-1 items-center gap-2 px-1 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => set({ time: starts[i]! })}>
                <span className="text-muted-foreground tabular-nums">{i + 1}</span>
                <span className="truncate">{name}</span>
              </button>
              <Button variant="ghost" size="icon-sm" disabled={i === 0} aria-label={t(`${name} 往前`, `${name} earlier`)} onClick={() => swap(i - 1)}><ArrowUpIcon /></Button>
              <Button variant="ghost" size="icon-sm" disabled={i === steps.length - 1} aria-label={t(`${name} 往後`, `${name} later`)} onClick={() => swap(i)}><ArrowDownIcon /></Button>
              <Button variant="ghost" size="icon-sm" disabled={steps.length === 1} aria-label={t(`拿掉 ${name}`, `Take out ${name}`)} onClick={() => setSteps(steps.filter((_, n) => n !== i))}><XIcon /></Button>
              {seconds !== undefined && (
                <div className="flex w-full items-center gap-1 pl-5 text-xs">
                  <span className="text-muted-foreground">{t("重複", "Goes on for")}</span>
                  <Button variant="outline" size="icon-xs" disabled={seconds <= 1} aria-label={t(`${name} 短一秒`, `${name} one second less`)} onClick={() => change(i, stepOf(id, seconds - 1))}><MinusIcon /></Button>
                  <output className="min-w-8 text-center tabular-nums">{seconds} {t("秒", "s")}</output>
                  <Button variant="outline" size="icon-xs" disabled={seconds >= MOST_SECONDS} aria-label={t(`${name} 長一秒`, `${name} one second more`)} onClick={() => change(i, stepOf(id, seconds + 1))}><PlusIcon /></Button>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {steps.length < MOST_STEPS && <a href={`#${group}`} className={cn(buttonVariants({ size: "sm", variant: "outline" }), "self-start")}><PlusIcon data-icon="inline-start" />{t("加動作", "Add a motion")}</a>}
    </FieldSet>
  )
}

function Player() {
  const { seconds } = useShot()
  const now = useApp((s) => s.time) % seconds
  return (
    <div className="flex items-center gap-3 border-t p-3">
      <Play />
      <Slider aria-label={t("時間", "Time")} value={[now]} min={0} max={seconds} step={0.01} onValueChange={(v) => set({ isPlaying: false, time: Math.min(seconds - 0.001, Array.isArray(v) ? v[0]! : (v as number)) })} />
      <output className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">{now.toFixed(1)} / {seconds.toFixed(1)} {t("秒", "s")}</output>
    </div>
  )
}

const ANGLES = { front: t("正面", "Front"), side: t("側面", "Side"), back: t("背面", "Back") }
const AROUND = { back: 180, front: 0, side: -90 }

function Settings() {
  const scene = useApp((s) => s.scene)
  const view = useApp((s) => s.view)
  const pair = useApp((s) => s.pair)
  const outfit2 = useApp((s) => s.outfit2)
  const { around, above } = scene.camera
  const best = useApp(bestAround)
  const angles = { best: t("建議", "Best"), ...ANGLES }
  const angle = above !== 6 ? "" : around === best ? "best" : ((Object.keys(AROUND) as (keyof typeof AROUND)[]).find((k) => AROUND[k] === around) ?? "")
  const canStand = pair ? isPairGoing(PAIRS[pair], bodyOf(scene)) : canStandStill(scene.motion, bodyOf(scene))
  const two = pair && PAIRS[pair]
  const hasThings = [scene.motion, ...(two ? [two, two.b] : [])].some((x) => x.props?.length)
  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend variant="label">{t("角度", "Angle")}</FieldLegend>
        <Choice label={t("角度", "Angle")} value={angle as keyof typeof angles} names={angles} onChange={(a) => look({ above: 6, around: a === "best" ? best : AROUND[a] })} />
        <p className="text-xs text-muted-foreground">{t("也可以在畫面上拖曳轉動", "Or drag on the picture")}</p>
      </FieldSet>
      <FieldSet>
        <FieldLegend variant="label">{t("畫面", "Picture")}</FieldLegend>
        <Choice<FrameName> label={t("畫面", "Picture")} value={view.frame} names={FRAME} onChange={(frame) => setView({ frame })} />
      </FieldSet>
      {canStand && (
        <FieldSet>
          <FieldLegend variant="label">{t("鏡頭", "Camera")}</FieldLegend>
          <Choice label={t("鏡頭", "Camera")} value={view.isStill ? "still" : "along"} names={{ along: t("跟著人", "Goes along"), still: t("不動", "Stands still") }} onChange={(c) => setView({ isStill: c === "still" }, { time: 0 })} />
        </FieldSet>
      )}
      <FieldSet>
        <FieldLegend variant="label">{t("速度", "Speed")}</FieldLegend>
        <Choice<string> label={t("速度", "Speed")} value={String(view.speed)} names={Object.fromEntries(SPEEDS.map((s) => [s, `${s}×`]))} onChange={(speed) => setView({ speed: SPEEDS.find((s) => String(s) === speed) ?? 1 })} />
      </FieldSet>
      <FieldSet>
        <FieldLegend variant="label">{t("身材", "Body")}</FieldLegend>
        <Choice<BodyName> label={t("身材", "Body")} value={scene.body.from} names={BODY} onChange={(from) => edit({ body: { ...scene.body, from } }, "body")} />
      </FieldSet>
      <HeadRows label={pair ? t("第一個人的頭", "Head of the first one") : undefined} />
      {pair && <HeadRows who={1} label={t("第二個人的頭", "Head of the second one")} />}
      <Outfits outfit={scene.outfit} label={pair ? t("第一個人的衣服", "Clothes of the first one") : undefined} />
      {pair && <Outfits outfit={outfit2} label={t("第二個人的衣服", "Clothes of the second one")} onChange={(o) => set({ outfit2: o })} />}
      <LightRows />
      {hasThings && (
        <FieldSet>
          <FieldLegend variant="label">{t("物件", "Things")}</FieldLegend>
          <Choice label={t("物件", "Things")} value={scene.props === false ? "off" : "on"} names={{ on: t("顯示", "Shown"), off: t("不顯示", "Hidden") }} onChange={(v) => edit({ props: v === "off" ? false : undefined }, "props")} />
        </FieldSet>
      )}
    </FieldGroup>
  )
}
