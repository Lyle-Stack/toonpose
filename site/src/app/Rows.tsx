import { useId } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { cn } from "cn"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

/** A number that can be pulled or typed. */
export function NumberRow({ label, value, range: [min, max], step = 1, onChange, disabled }: {
  label: string
  value: number
  range: readonly [number, number]
  step?: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  const id = useId()
  const put = (v: number) => Number.isFinite(v) && onChange(Math.min(max, Math.max(min, v)))
  return (
    <Field orientation="horizontal" data-disabled={disabled} className="grid grid-cols-[5.5rem_1fr_3.75rem] items-center gap-2">
      <FieldLabel htmlFor={id} className="font-normal">{label}</FieldLabel>
      <Slider aria-label={label} value={[value]} min={min} max={max} step={step} disabled={disabled} onValueChange={(v) => put(Array.isArray(v) ? v[0]! : (v as number))} />
      <Input id={id} type="number" className="h-7 px-1.5 text-right tabular-nums" value={Math.round(value * 100) / 100} min={min} max={max} step={step} disabled={disabled} onChange={(e) => e.target.value !== "" && put(e.target.valueAsNumber)} />
    </Field>
  )
}

/** One out of a few. */
export function Choice<T extends string>({ className, label, value, names, onChange }: { className?: string; label: string; value: T; names: Partial<Record<T, string>>; onChange: (value: T) => void }) {
  return (
    <ToggleGroup aria-label={label} variant="outline" size="sm" spacing={1} className={cn("w-full flex-wrap", className)} value={[value]} onValueChange={(v) => v[0] && onChange(v[0] as T)}>
      {(Object.entries(names) as [T, string][]).map(([key, name]) => (
        <ToggleGroupItem key={key} value={key}>{name}</ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
