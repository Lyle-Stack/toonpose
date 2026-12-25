import { useRef } from "react"
import type { GroupName, Key, LoopName, Mood } from "toonpose"
import { LIBRARY } from "toonpose"
import { PauseIcon, PlayIcon, PlusIcon, SkipBackIcon, SkipForwardIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Toggle } from "@/components/ui/toggle"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { GROUP, LOOP, MOOD, t } from "./i18n"
import { addHere } from "./PosePanel"
import { activeKey, changeKey, edit, get, jumpTo, set, useApp } from "./store"

const r2 = (v: number) => Math.round(v * 100) / 100
const percent = (v: number) => `${(v * 100).toFixed(3)}%`

export function Play() {
  const isPlaying = useApp((s) => s.isPlaying)
  return (
    <Button size="icon" aria-label={isPlaying ? t("暫停", "Pause") : t("播放", "Play")} onClick={() => set({ isPlaying: !isPlaying })}>
      {isPlaying ? <PauseIcon /> : <PlayIcon />}
    </Button>
  )
}
function IconButton({ label, children, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" size="icon" aria-label={label} {...props} />}>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function Timeline() {
  const motion = useApp((s) => s.scene.motion)
  const time = useApp((s) => s.time)
  const key = useApp(activeKey)
  const { keys, seconds } = motion
  const now = motion.loop ? time % seconds : Math.min(time, seconds)
  const track = useRef<HTMLDivElement>(null)
  const isScrubbing = useRef(false)

  const at = (e: React.PointerEvent) => {
    const box = track.current!.getBoundingClientRect()
    return Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * seconds
  }
  const go = (way: 1 | -1) => {
    const next = way > 0 ? keys.findIndex((k) => k.at > now + 0.004) : keys.findLastIndex((k) => k.at < now - 0.004)
    jumpTo(next < 0 ? (way > 0 ? 0 : keys.length - 1) : next)
  }
  const every = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20].find((step) => seconds / step <= 10) ?? 20

  return (
    <div className="flex flex-col gap-3 border-t p-3">
      <div className="flex items-center gap-2">
        <Play />
        <IconButton label={t("上一個姿勢", "Previous pose")} onClick={() => go(-1)}><SkipBackIcon /></IconButton>
        <IconButton label={t("下一個姿勢", "Next pose")} onClick={() => go(1)}><SkipForwardIcon /></IconButton>
        <Button variant="outline" onClick={addHere} disabled={key >= 0}><PlusIcon data-icon="inline-start" />{t("加姿勢", "Add pose")}</Button>
        <output className="ml-auto text-xs text-muted-foreground tabular-nums">{now.toFixed(2)} / {seconds.toFixed(2)} {t("秒", "s")}</output>
      </div>
      <div className="px-2">
        <div
          ref={track}
          data-track
          className="relative h-12 cursor-pointer touch-none select-none"
          onPointerDown={(e) => {
            isScrubbing.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            set({ isPlaying: false, time: at(e) })
          }}
          onPointerMove={(e) => isScrubbing.current && set({ time: at(e) })}
          onPointerUp={() => (isScrubbing.current = false)}
          onPointerCancel={() => (isScrubbing.current = false)}
        >
          {Array.from({ length: Math.floor(seconds / every + 1e-6) + 1 }, (_, i) => (
            <span key={i} className="absolute top-0 -translate-x-1/2 text-[10px] text-muted-foreground tabular-nums" style={{ left: percent((i * every) / seconds) }}>{r2(i * every)}</span>
          ))}
          <div className="absolute inset-x-0 top-5 h-5 bg-muted" />
          {keys.map((k, i) => <Segment key={i} from={k} i={i} keys={keys} seconds={seconds} isLoop={!!motion.loop} />)}
          <div className="pointer-events-none absolute top-4 h-7 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: percent(now / seconds) }} />
          {keys.map((k, i) => <Marker key={i} k={k} i={i} isActive={i === key} at={at} />)}
        </div>
      </div>
      <KeyFields index={key} />
    </div>
  )
}

/** The time a key takes to be reached, or a walk that goes on until the next one. */
function Segment({ from: k, i, keys, seconds, isLoop }: { from: Key; i: number; keys: readonly Key[]; seconds: number; isLoop: boolean }) {
  if (isLoop) return null
  const start = i === 0 ? k.at : keys[i - 1]!.pass ? keys[i - 1]!.at : Math.max(k.at - (k.over ?? 0), keys[i - 1]!.at)
  const next = keys[i + 1]
  const end = next ? (k.pass ? k.at : Math.max(next.at - (next.over ?? 0), k.at)) : seconds
  return (
    <>
      {k.at > start && <div className="absolute top-5 h-5 bg-foreground/15" style={{ left: percent(start / seconds), width: percent((k.at - start) / seconds) }} />}
      {k.loop && (
        <div className="absolute top-5 flex h-5 items-center overflow-hidden bg-foreground/30 pl-3 text-[10px]" style={{ left: percent(k.at / seconds), width: percent((end - k.at) / seconds) }}>
          {typeof k.loop === "string" ? LOOP[k.loop] : t("循環", "Loop")}
        </div>
      )}
    </>
  )
}

function Marker({ k, i, isActive, at }: { k: Key; i: number; isActive: boolean; at: (e: React.PointerEvent) => number }) {
  const from = useRef<{ x: number; isMoving: boolean } | null>(null)
  const { seconds } = get().scene.motion
  const move = (to: number) => {
    const { keys } = get().scene.motion
    // Never past its neighbours. The first one stays where it is.
    const time = r2(Math.min((keys[i + 1]?.at ?? seconds + 0.02) - 0.02, Math.max(keys[i - 1]!.at + 0.02, to)))
    changeKey(i, { at: time }, "at", { time })
  }
  return (
    <button
      type="button"
      data-key={i}
      aria-label={t(`第 ${i + 1} 個姿勢，${k.at} 秒`, `Pose ${i + 1}, ${k.at} s`)}
      aria-pressed={isActive}
      className="absolute top-7.5 size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-foreground bg-background outline-none after:absolute after:-inset-1.5 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-foreground"
      style={{ left: percent(k.at / seconds) }}
      onPointerDown={(e) => {
        e.stopPropagation()
        jumpTo(i)
        if (i === 0) return
        from.current = { isMoving: false, x: e.clientX }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!from.current) return
        if (Math.abs(e.clientX - from.current.x) > 3) from.current.isMoving = true
        if (from.current.isMoving) move(at(e))
      }}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") jumpTo(i)
        const way = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key]
        if (!way) return
        e.preventDefault()
        if (i > 0) move(k.at + way)
      }}
    />
  )
}

/** Takes what is typed when it is done, so that "1" on the way to "1.5" changes nothing. */
function Seconds({ label, value, min, max, disabled, onChange }: { label: string; value: number; min: number; max: number; disabled?: boolean; onChange: (v: number) => void }) {
  const put = (input: HTMLInputElement) => {
    const v = input.valueAsNumber
    const ok = Number.isFinite(v) ? r2(Math.min(max, Math.max(min, v))) : value
    input.value = String(ok)
    if (ok !== value) onChange(ok)
  }
  return (
    <Field orientation="horizontal" className="w-auto gap-1.5" data-disabled={disabled}>
      <FieldLabel className="font-normal whitespace-nowrap">
        {label}
        <Input key={value} type="number" step={0.05} className="h-7 w-16 px-1.5 text-right tabular-nums" defaultValue={r2(value)} disabled={disabled} onBlur={(e) => put(e.currentTarget)} onKeyDown={(e) => e.key === "Enter" && put(e.currentTarget)} />
      </FieldLabel>
    </Field>
  )
}
const LOOP_GROUPS = (Object.keys(LIBRARY) as GroupName[]).map((group) => ({ ids: Object.keys(LIBRARY[group]).filter((id): id is LoopName => id in LOOP), label: GROUP[group] })).filter(({ ids }) => ids.length > 0)
function Pick<K extends string>({ label, value, names, groups = [], onChange }: { label: string; value: K; names: Record<K, string>; groups?: readonly { label: string; ids: readonly K[] }[]; onChange: (v: K) => void }) {
  const grouped = new Set(groups.flatMap(({ ids }) => ids))
  const item = (id: K) => <SelectItem key={id} value={id}>{names[id]}</SelectItem>
  return (
    <Select items={names} value={value} onValueChange={(v) => onChange(v as K)}>
      <SelectTrigger size="sm" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectGroup>{(Object.keys(names) as K[]).filter((id) => !grouped.has(id)).map(item)}</SelectGroup>
        {groups.map((group) => <SelectGroup key={group.label}><SelectLabel>{group.label}</SelectLabel>{group.ids.map(item)}</SelectGroup>)}
      </SelectContent>
    </Select>
  )
}

function KeyFields({ index }: { index: number }) {
  const { motion } = useApp((s) => s.scene)
  const { keys, seconds } = motion
  const key = keys[index]
  const least = keys.at(-1)!.at + (motion.loop ? 0.05 : 0)
  const total = <Seconds label={t("全長", "Length")} value={seconds} min={Math.max(0.1, least)} max={120} onChange={(v) => edit({ motion: { ...motion, seconds: v } }, "seconds")} />
  if (!key)
    return (
      <div className="flex h-7 items-center gap-3 text-xs text-muted-foreground">
        <span>{t("點菱形選一個姿勢，拖它可以改時間", "Click a diamond to choose a pose, pull it to change its time")}</span>
        <span className="ml-auto">{total}</span>
      </div>
    )
  const before = keys[index - 1]
  const loops = { none: t("停在這個姿勢", "Hold this pose"), ...(key.loop && typeof key.loop !== "string" ? { own: t("自己的循環", "Own loop") } : {}), ...LOOP }
  const remove = () => {
    const rest = keys.filter((_, i) => i !== index)
    // Something always starts at 0.
    if (index === 0) rest[0] = { ...rest[0]!, at: 0, over: 0 }
    edit({ motion: { ...motion, keys: rest } }, `remove${index}-${keys.length}`)
    jumpTo(Math.max(0, index - 1))
  }
  return (
    <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-2" data-key-fields>
      {!motion.loop && <Seconds label={t("花幾秒到這裡", "Seconds to get here")} value={before?.pass ? r2(key.at - before.at) : key.over ?? 0} min={0} max={before ? r2(key.at - before.at) : 0} disabled={!before || before.pass} onChange={(over) => changeKey(index, { over }, "over")} />}
      <Pick label={t("表情", "Mood")} value={key.mood ?? "calm"} names={MOOD} onChange={(mood) => changeKey(index, { mood: mood as Mood }, "mood")} />
      {!motion.loop && <Pick label={t("到了之後", "And then")} value={key.loop ? (typeof key.loop === "string" ? key.loop : "own") : "none"} names={loops as Record<string, string>} groups={LOOP_GROUPS} onChange={(v) => v !== "own" && changeKey(index, { loop: v === "none" ? undefined : (v as LoopName) }, "loop")} />}
      {!motion.loop && index > 0 && index < keys.length - 1 && <Toggle size="sm" variant="outline" pressed={!!key.pass} onPressedChange={(pass) => changeKey(index, { pass: pass || undefined }, "pass")}>{t("不停頓", "No stop")}</Toggle>}
      <Button variant="outline" size="sm" onClick={remove} disabled={keys.length < (motion.loop ? 3 : 2)}><Trash2Icon data-icon="inline-start" />{t("刪掉", "Delete")}</Button>
      <span className="ml-auto">{total}</span>
    </div>
  )
}
