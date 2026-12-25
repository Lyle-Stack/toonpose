import type { BodyName, OutfitName } from "toonpose"
import { LONG, WIDE } from "toonpose"
import { Button } from "@/components/ui/button"
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { BODY, LENGTH, OUTFIT, WIDTH, t } from "./i18n"
import { Choice, NumberRow } from "./Rows"
import { edit, useApp } from "./store"

export function LookPanel() {
  const { body, outfit } = useApp((s) => s.scene)
  const size = (group: "long" | "wide", key: string, value: number) => {
    const { [key]: _, ...rest } = (body[group] ?? {}) as Record<string, number>
    edit({ body: { ...body, [group]: value === 1 ? rest : { ...rest, [key]: value } } }, group + key)
  }
  return (
    <FieldGroup>
      <Outfits outfit={outfit} />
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
export function Outfits({ outfit, label = t("衣服", "Clothes"), onChange = (o) => edit({ outfit: o }, "outfit") }: { outfit: OutfitName; label?: string; onChange?: (outfit: OutfitName) => void }) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{label}</FieldLegend>
      <Choice<OutfitName> label={label} value={outfit} names={OUTFIT} onChange={onChange} />
    </FieldSet>
  )
}
