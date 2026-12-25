import { useEffect } from "react"
import type { BodyName, MotionName } from "toonpose"
import { LIBRARY } from "toonpose"
import { ArrowLeftIcon, BotIcon, ChevronLeftIcon, ChevronRightIcon, LinkIcon, SlidersHorizontalIcon } from "lucide-react"
import { cn } from "cn"
import { Button, buttonVariants } from "@/components/ui/button"
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Slider } from "@/components/ui/slider"
import { goTo, toHash } from "./address"
import { copy } from "./copy"
import { forAi } from "./forAi"
import { BODY, FRAME, GROUP, isZh, t } from "./i18n"
import { Outfits } from "./LookPanel"
import { Choice } from "./Rows"
import type { FrameName } from "./shot"
import { FRAMES, bodyOf, canStandStill, isGoing } from "./shot"
import { Stage, shotFor, useShot } from "./Stage"
import { ENTRIES, SPEEDS, edit, get, look, ownId, set, setView, useApp } from "./store"
import { Play } from "./Timeline"

const nameOf = (id: MotionName, isChanged: boolean) => ENTRIES[id].name[isZh ? 0 : 1] + (isChanged ? t("（改過）", " (changed)") : "")
const copyForAi = () => {
  const { id, scene, view } = get()
  const text = forAi({ id: ownId(get()), isGoing: isGoing(scene.motion, bodyOf(scene)), isZh, name: id ? nameOf(id, !ownId(get())) : "", scene, shot: shotFor(get()), size: FRAMES[view.frame], speed: view.speed })
  void copy(text, t("已複製給 AI", "Copied for AI"), t("貼給做動畫的 AI，裡面有動作、設定和可以執行的程式。", "Paste it to the AI that makes the film. It has the motion, the settings, and code that runs."))
}
export const share = async () => {
  const hash = await toHash(get())
  history.replaceState(null, "", hash)
  await copy(location.href, t("已複製連結", "Copied the link"), t("動作和設定都在網址裡。", "The motion and the settings are in the address."))
}

/** One motion as it is in a film. */
export function SceneView({ canEdit }: { canEdit: boolean }) {
  const group = useApp((s) => s.group)
  const id = useApp((s) => s.id)
  const isOwn = useApp((s) => ownId(s) === null)
  const frame = useApp((s) => s.view.frame)
  const [w, h] = FRAMES[frame]
  const ids = Object.keys(LIBRARY[group]) as MotionName[]
  const next = (by: number) => ids[(ids.indexOf(id!) + by + ids.length) % ids.length]!
  // It can come from far down the wall.
  useEffect(() => {
    // Without the braces it gives React what `scrollTo` gives, which is something in newer browsers.
    window.scrollTo(0, 0)
  }, [id])
  return (
    <main className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center gap-2 p-3">
          <a href={`#${group}`} className={cn(buttonVariants({ variant: "outline" }))}><ArrowLeftIcon data-icon="inline-start" />{GROUP[group]}</a>
          <h2 className="truncate text-sm font-semibold">{id ? nameOf(id, isOwn) : t("自己的動作", "Own motion")}</h2>
          {id && (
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
        </div>
        <Settings />
        {canEdit ? (
          <Button variant="outline" className="self-start" onClick={() => goTo({ page: "edit" })}><SlidersHorizontalIcon data-icon="inline-start" />{t("進階：改姿勢、時間和 JSON", "Advanced: poses, times and JSON")}</Button>
        ) : (
          <p className="text-xs text-muted-foreground">{t("要改姿勢或貼上 JSON，請用電腦打開。", "Open this on a computer to change poses or to paste JSON.")}</p>
        )}
      </aside>
    </main>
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
  const id = useApp(ownId)
  const { around, above } = scene.camera
  const best = id ? (ENTRIES[id].around ?? 25) : 25
  const angles = { best: t("建議", "Best"), ...ANGLES }
  const angle = above !== 6 ? "" : around === best ? "best" : ((Object.keys(AROUND) as (keyof typeof AROUND)[]).find((k) => AROUND[k] === around) ?? "")
  const canStand = canStandStill(scene.motion, bodyOf(scene))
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
      <Outfits outfit={scene.outfit} />
      {!!scene.motion.props?.length && (
        <FieldSet>
          <FieldLegend variant="label">{t("物件", "Things")}</FieldLegend>
          <Choice label={t("物件", "Things")} value={scene.props === false ? "off" : "on"} names={{ on: t("顯示", "Shown"), off: t("不顯示", "Hidden") }} onChange={(v) => edit({ props: v === "off" ? false : undefined }, "props")} />
        </FieldSet>
      )}
    </FieldGroup>
  )
}
