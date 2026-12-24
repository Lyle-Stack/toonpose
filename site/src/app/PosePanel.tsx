import { memo, useMemo } from "react"
import type { Arm, Leg, Pose, Spot } from "toonpose"
import { BODIES, HANDS, OUTFITS, POSES, RANGES, SPOTS, drawFigure, poseAt, solve, touchOf } from "toonpose"
import { PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { HAND, POSE, SPOT, t } from "./i18n"
import { Choice, NumberRow } from "./Rows"
import type { Part } from "./store"
import { activeKey, changePose, edit, get, jumpTo, set, useApp } from "./store"

const PARTS: Record<Part, string> = {
  head: t("頭", "Head"), torso: t("身體", "Torso"), left: t("左手", "Left arm"), right: t("右手", "Right arm"),
  leftLeg: t("左腿", "Left leg"), rightLeg: t("右腿", "Right leg"), whole: t("整個人", "Whole"), wings: t("翅膀", "Wings"),
}
const ARM = { lift: t("抬高", "Lift"), toward: t("往前／往旁", "Front / side"), bend: t("手肘", "Elbow"), twist: t("上臂轉", "Upper twist"), roll: t("前臂轉", "Forearm roll"), wrist: t("手腕", "Wrist") }
const LEG = { lift: t("抬高", "Lift"), toward: t("往前／往後", "Front / back"), bend: t("膝蓋", "Knee"), foot: t("腳尖", "Toes"), twist: t("轉", "Twist") }
const HEAD = { turn: t("轉", "Turn"), nod: t("低頭", "Nod"), tilt: t("歪", "Tilt") }
const TORSO = { lean: t("往前彎", "Lean"), side: t("側彎", "Side"), turn: t("轉", "Turn") }
const WHOLE = { tip: t("前後翻", "Head over heels"), side: t("往旁翻", "Over sideways"), spin: t("原地轉", "Spin") }
const GO = { front: t("往前移", "Go forward"), left: t("往左移", "Go left") }
const WINGS = { open: t("張開", "Open"), flap: t("前後拍", "Flap"), raise: t("抬高", "Raise") }
const REST = { arm: { bend: 8, lift: 6, roll: 15, toward: 20, twist: 0, wrist: 5 }, leg: { bend: 0, foot: 0, lift: 3, toward: 0, twist: 0 } }

const pictureOf = (pose: Pose) => drawFigure(solve(BODIES.toon, pose), { body: BODIES.toon, camera: { above: 6, around: 25 }, outfit: OUTFITS.tee })
export const Picture = memo(function Picture({ pose }: { pose: Pose }) {
  const html = useMemo(() => pictureOf(pose), [pose])
  return <svg viewBox="-95 -345 190 355" className="size-20 max-w-full" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
})
export const PICTURE_BUTTON = "h-auto flex-col gap-0.5 bg-stage px-0 pt-1 pb-1 text-zinc-900 hover:text-zinc-900 hover:brightness-95 dark:bg-stage dark:hover:bg-stage"

export function PosePanel() {
  const key = useApp(activeKey)
  const motion = useApp((s) => s.scene.motion)
  if (key < 0) return <NoKey />
  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend variant="label">{t("套用姿勢", "Use a pose")}</FieldLegend>
        <div className="grid grid-cols-4 gap-1.5">
          {Object.entries(POSES).map(([name, pose]) => (
            <Button key={name} variant="outline" className={PICTURE_BUTTON} onClick={() => changePose(key, { ...pose, facing: get().scene.motion.keys[key]?.pose?.facing } as Pose, name)}>
              <Picture pose={pose} />
              {POSE[name]}
            </Button>
          ))}
        </div>
      </FieldSet>
      <Details pose={motion.keys[key]!.pose ?? {}} index={key} isLoop={!!motion.keys[key]!.loop} />
    </FieldGroup>
  )
}

/** Between two keys there is nothing to change yet. */
function NoKey() {
  return (
    <FieldGroup>
      <FieldDescription>{t("現在的時間在兩個姿勢之間。跳到一個姿勢，或把這一刻變成新的姿勢，就可以改。", "This moment is between two poses. Go to a pose, or make a new one of this moment, to change it.")}</FieldDescription>
      <div className="flex gap-2">
        <Button variant="outline" onClick={toNearest}>{t("跳到最近的姿勢", "Go to the nearest")}</Button>
        <Button onClick={addHere}><PlusIcon data-icon="inline-start" />{t("加在這裡", "Add one here")}</Button>
      </div>
    </FieldGroup>
  )
}
export function toNearest() {
  const { scene, time } = get()
  const { keys, loop, seconds } = scene.motion
  const now = loop ? time % seconds : time
  jumpTo(keys.reduce((best, k, i) => (Math.abs(k.at - now) < Math.abs(keys[best]!.at - now) ? i : best), 0))
}
export function addHere() {
  const { scene, time } = get()
  const { motion } = scene
  const at = Math.round((motion.loop ? time % motion.seconds : Math.min(time, motion.seconds)) * 100) / 100
  const i = motion.keys.findIndex((k) => k.at > at)
  const n = i < 0 ? motion.keys.length : i
  const before = motion.keys[n - 1]
  if (before && at - before.at < 0.02) return jumpTo(n - 1)
  const over = Math.round(Math.min(0.5, before ? at - before.at : 0) * 100) / 100
  // The next one keeps its own time to move, but starts after this one.
  const keys = [...motion.keys.slice(0, n), { at, mood: before?.mood ?? "calm", over, pose: poseAt(motion, at) }, ...motion.keys.slice(n)]
  edit({ motion: { ...motion, keys } }, `add${at}`, { isPlaying: false, time: at })
}

function Details({ pose, index, isLoop }: { pose: Pose; index: number; isLoop: boolean }) {
  const part = useApp((s) => s.part)
  const put = (change: Partial<Pose>, tag: string) => changePose(index, { ...pose, ...change }, tag)
  const without = () => {
    const { [part as keyof Pose]: _, ...rest } = pose
    changePose(index, part === "whole" ? (({ facing: _f, lift: _l, fly: _y, seat: _s, whole: _w, go: _g, ...others }) => others)(pose) : rest, `reset-${part}`)
  }
  const other = { left: "right", leftLeg: "rightLeg", right: "left", rightLeg: "leftLeg" }[part as string] as "left" | "right" | "leftLeg" | "rightLeg" | undefined
  const isTouching = (part === "left" || part === "right") && !!pose[part]?.touch
  return (
    <FieldSet>
      <FieldLegend variant="label">{t("微調角度", "Fine-tune")}</FieldLegend>
      {isLoop && <FieldDescription>{t("這一段在循環。這裡改的部位會蓋過它原本的動作。", "This part is a loop. What you change here is used instead of that part of it.")}</FieldDescription>}
      <Choice label={t("部位", "Part")} value={part} names={PARTS} onChange={(p) => set({ part: p })} />
      <FieldGroup className="gap-2">
        {part === "whole" && (
          <>
            <NumberRow label={t("面向", "Facing")} range={[-180, 180]} value={pose.facing ?? 0} onChange={(facing) => put({ facing }, "facing")} />
            <NumberRow label={t("離地", "Off the ground")} range={RANGES.pose.lift} step={0.05} value={pose.lift ?? 0} onChange={(lift) => put({ lift }, "lift")} />
            <NumberRow label={t("騰空高度", "In the air")} range={[0, 1]} step={0.01} value={pose.fly ?? 0} onChange={(fly) => put({ fly: fly || undefined }, "fly")} />
            {Object.entries(WHOLE).map(([k, name]) => <NumberRow key={k} label={name} range={[-360, 360]} value={pose.whole?.[k as keyof typeof WHOLE] ?? 0} onChange={(v) => put({ whole: { ...pose.whole, [k]: v } }, k)} />)}
            {Object.entries(GO).map(([k, name]) => <NumberRow key={k} label={name} range={[-10, 10]} step={0.05} value={pose.go?.[k as keyof typeof GO] ?? 0} onChange={(v) => put({ go: { ...pose.go, [k]: v } }, k)} />)}
          </>
        )}
        {part === "wings" && Object.entries(WINGS).map(([k, name]) => (
          <NumberRow key={k} label={name} range={RANGES.wings[k as keyof typeof WINGS]} step={k === "open" ? 0.05 : 1} value={pose.wings?.[k as keyof typeof WINGS] ?? 0} onChange={(v) => put({ wings: { ...pose.wings, [k]: v } }, `wings${k}`)} />
        ))}
        {part === "head" && Object.entries(HEAD).map(([k, name]) => (
          <NumberRow key={k} label={name} range={RANGES.head[k as keyof typeof HEAD]} value={pose.head?.[k as keyof typeof HEAD] ?? 0} onChange={(v) => put({ head: { ...pose.head, [k]: v } }, `head${k}`)} />
        ))}
        {part === "torso" && Object.entries(TORSO).map(([k, name]) => (
          <NumberRow key={k} label={name} range={RANGES.torso[k as keyof typeof TORSO]} value={pose.torso?.[k as keyof typeof TORSO] ?? 0} onChange={(v) => put({ torso: { ...pose.torso, [k]: v } }, `torso${k}`)} />
        ))}
        {(part === "left" || part === "right") && <ArmRows arm={pose[part] ?? {}} side={part} onChange={(arm, tag) => put({ [part]: arm }, part + tag)} />}
        {(part === "leftLeg" || part === "rightLeg") && Object.entries(LEG).map(([k, name]) => (
          <NumberRow key={k} label={name} range={RANGES.leg[k as keyof typeof LEG]} value={pose[part]?.[k as keyof typeof LEG] ?? REST.leg[k as keyof typeof LEG]} onChange={(v) => put({ [part]: { ...pose[part], [k]: v } as Leg }, part + k)} />
        ))}
      </FieldGroup>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={without}>{t("這個部位還原", "Reset this part")}</Button>
        {other && !isTouching && (
          <Button variant="outline" size="sm" onClick={() => put({ [other]: pose[part as "left"] }, `mirror-${part}`)}>{t("另一邊也一樣", "Same on the other side")}</Button>
        )}
      </div>
    </FieldSet>
  )
}

function ArmRows({ arm, side, onChange }: { arm: Arm; side: "left" | "right"; onChange: (arm: Arm, tag: string) => void }) {
  const own = side === "left" ? "leftArm" : "rightArm"
  const spots = SPOTS.filter((s) => s !== own)
  const touch = (at: Spot | "none") => {
    const { touch: _, ...rest } = arm
    if (at === "none") return onChange(rest, "touch")
    onChange({ ...rest, touch: { at, ...touchOf(at, side) } }, "touch")
  }
  const names = { none: t("沒有", "Nothing"), ...Object.fromEntries(spots.map((s) => [s, SPOT[s]!])) }
  return (
    <>
      <Field orientation="horizontal" className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
        <FieldLabel className="font-normal">{t("手指碰到", "Fingers touch")}</FieldLabel>
        <Select items={names} value={arm.touch?.at ?? "none"} onValueChange={(v) => touch(v as Spot | "none")}>
          <SelectTrigger size="sm" className="w-full" aria-label={t("手指碰到", "Fingers touch")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectGroup>{Object.entries(names).map(([k, name]) => <SelectItem key={k} value={k}>{name}</SelectItem>)}</SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      {arm.touch ? (
        <FieldDescription>{t("手臂的角度會自動算出來。拖手或手肘，就會變回一般的角度。", "The angles of the arm are worked out. Pull the hand or the elbow to get plain angles back.")}</FieldDescription>
      ) : (
        (Object.keys(ARM) as (keyof typeof ARM)[]).map((k) => (
          <NumberRow key={k} label={ARM[k]} range={RANGES.arm[k]} value={arm[k] ?? REST.arm[k]} onChange={(v) => onChange({ ...arm, [k]: v }, k)} />
        ))
      )}
      <Choice label={t("手", "Hand")} value={arm.hand ?? "relaxed"} names={Object.fromEntries(HANDS.map((h) => [h, HAND[h]!]))} onChange={(hand) => onChange({ ...arm, hand: hand as Arm["hand"] }, "hand")} />
    </>
  )
}
