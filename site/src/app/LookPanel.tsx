import type { BodyName, OutfitName, TimeOfDay } from "toonpose"
import { LONG, WIDE } from "toonpose"
import { Button } from "@/components/ui/button"
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { HeadRows } from "./HeadDialog"
import { BODY, LENGTH, OUTFIT, TIME, WIDTH, t } from "./i18n"
import { Choice, NumberRow } from "./Rows"
import { LIGHT_FROM, edit, useApp } from "./store"

export function LookPanel() {
  const { body, outfit } = useApp((s) => s.scene)
  const size = (group: "long" | "wide", key: string, value: number) => {
    const { [key]: _, ...rest } = (body[group] ?? {}) as Record<string, number>
    edit({ body: { ...body, [group]: value === 1 ? rest : { ...rest, [key]: value } } }, group + key)
  }
  return (
    <FieldGroup>
      <HeadRows />
      <Outfits outfit={outfit} />
      <LightRows />
      <FieldSet>
        <FieldLegend variant="label">{t("身材", "Body")}</FieldLegend>
        <Choice<BodyName> label={t("身材", "Body")} value={body.from} names={BODY} onChange={(from) => edit({ body: { ...body, from } }, "body")} />
      </FieldSet>
      <FieldSet>
        <FieldLegend variant="label">{t("長短", "Length")}</FieldLegend>
        <FieldGroup className="gap-2">
          {LONG.map((k) => <NumberRow key={k} label={LENGTH[k]} range={[0.5, 2.5]} step={0.05} value={body.long?.[k] ?? 1} onChange={(v) => size("long", k, v)} />)}
        </FieldGroup>
      </FieldSet>
      <FieldSet>
        <FieldLegend variant="label">{t("胖瘦", "Thickness")}</FieldLegend>
        <FieldGroup className="gap-2">
          {WIDE.map((k) => <NumberRow key={k} label={WIDTH[k]} range={[0.4, 2.5]} step={0.05} value={body.wide?.[k] ?? 1} onChange={(v) => size("wide", k, v)} />)}
        </FieldGroup>
      </FieldSet>
      <Button variant="outline" size="sm" className="self-start" onClick={() => edit({ body: { from: body.from } }, "sizes")}>{t("長短、胖瘦還原", "Reset the sizes")}</Button>
    </FieldGroup>
  )
}
const SIDES = { left: t("左邊", "Left"), front: t("前面", "Front"), right: t("右邊", "Right"), back: t("背後", "Behind") }
const FROM = { back: 160, front: 0, left: LIGHT_FROM, right: -LIGHT_FROM }
export function LightRows() {
  const light = useApp((s) => s.scene.light)
  const side = (Object.keys(FROM) as (keyof typeof FROM)[]).find((k) => FROM[k] === light?.from)
  const names = { off: t("不打光", "None"), ...TIME }
  // One that somebody put higher or lower by hand stays so only as long as it is the same time.
  const change = (to: keyof typeof names) => edit({ light: to === "off" ? undefined : { from: light?.from ?? LIGHT_FROM, time: to satisfies TimeOfDay } }, "light")
  return (
    <>
      <FieldSet>
        <FieldLegend variant="label">{t("光線", "Light")}</FieldLegend>
        <Choice label={t("光線", "Light")} value={light ? (light.time ?? "day") : "off"} names={names} onChange={change} />
      </FieldSet>
      {light && (
        <FieldSet>
          <FieldLegend variant="label">{t("光從哪邊來", "The light comes from")}</FieldLegend>
          <Choice<string> label={t("光從哪邊來", "The light comes from")} value={side ?? ""} names={SIDES} onChange={(to) => edit({ light: { ...light, from: FROM[to as keyof typeof FROM] } }, "light")} />
        </FieldSet>
      )}
    </>
  )
}
export function Outfits({ outfit, label = t("衣服", "Clothes"), onChange = (o) => edit({ outfit: o }, "outfit") }: { outfit: OutfitName; label?: string; onChange?: (outfit: OutfitName) => void }) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{label}</FieldLegend>
      <Choice<OutfitName> label={label} value={outfit} names={OUTFIT} onChange={onChange} />
    </FieldSet>
  )
}
