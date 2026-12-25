import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import type { MotionName, PairGroupName } from "toonpose"
import { BODIES, LIBRARY, OUTFITS, PAIR_LIBRARY, drawFigure, propsAt, sample, travel, viewOf } from "toonpose"
import { cn } from "cn"
import { PlayIcon, PlusIcon, XIcon } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { GROUP, PAIR_GROUP, isZh, t } from "./i18n"
import { MOST_STEPS, stepOf, writeRow } from "./row"
import { shotOf, shotOfPair } from "./shot"
import type { Entry, PairEntry } from "./store"
import { ENTRIES, PAIR_ENTRIES, get, setSteps, useApp } from "./store"
import { drawTwo } from "./two"

const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
const useIsCalm = () => useSyncExternalStore((on) => (calm.addEventListener("change", on), () => calm.removeEventListener("change", on)), () => calm.matches)
const body = BODIES.toon
const KINDS = Object.entries({ ...LIBRARY, pairs: PAIR_ENTRIES }).map(([name, all]) => [name as keyof typeof GROUP, Object.keys(all).length] as const)

/** Every kind of motion, and all motions of one kind as small moving pictures. */
export function Wall() {
  const group = useApp((s) => s.group)
  const hasSteps = useApp((s) => s.steps.length > 0)
  const nav = useRef<HTMLElement>(null)
  // On a phone the kinds are wider than the page. Only the row moves, not the page.
  useEffect(() => {
    const now = nav.current?.querySelector<HTMLElement>("[aria-current]")
    if (now) nav.current!.scrollLeft = now.offsetLeft - 12
  }, [group])
  return (
    <main className={cn("flex flex-col gap-4 p-3 sm:p-4", hasSteps && "pb-32 sm:pb-24")}>
      <nav ref={nav} aria-label={t("種類", "Kinds")} className="sticky top-0 z-10 -mx-3 flex gap-1 overflow-x-auto bg-background px-3 py-2 sm:-mx-4 sm:flex-wrap sm:px-4">
        {KINDS.map(([name, count]) => (
          <a key={name} href={`#${name}`} aria-current={name === group ? "page" : undefined} className={cn(buttonVariants({ size: "sm", variant: name === group ? "default" : "outline" }), "gap-1.5")}>
            {GROUP[name]}
            <span className="tabular-nums opacity-60">{count}</span>
          </a>
        ))}
      </nav>
      {group !== "pairs" ? <Cards key={group} all={LIBRARY[group]} /> : (Object.keys(PAIR_LIBRARY) as PairGroupName[]).map((name) => (
        <section key={name} aria-labelledby={`pairs-${name}`} className="flex flex-col gap-2">
          <h2 id={`pairs-${name}`} className="text-sm font-medium">{PAIR_GROUP[name]}</h2>
          <Cards all={PAIR_LIBRARY[name]} />
        </section>
      ))}
      {hasSteps && <Row />}
    </main>
  )
}

const Cards = ({ all }: { all: Record<string, Entry | PairEntry> }) => (
  <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
    {Object.entries(all).map(([id, entry]) => <Card key={id} id={id} entry={entry} />)}
  </ul>
)

/** What was chosen to play one after the other. It stays while going from one kind to another. */
function Row() {
  const steps = useApp((s) => s.steps)
  const list = useRef<HTMLOListElement>(null)
  // The new one is at the end.
  useEffect(() => {
    if (list.current) list.current.scrollLeft = list.current.scrollWidth
  }, [steps.length])
  return (
    <section aria-label={t("連著播", "In a row")} className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3 border-t bg-background p-3 sm:flex-row sm:items-center sm:px-4">
      <ol ref={list} className="flex min-w-0 gap-1 overflow-x-auto sm:flex-1">
        {steps.map(({ id }, i) => {
          const name = ENTRIES[id].name[isZh ? 0 : 1]
          return (
            <li key={i} className="flex h-8 shrink-0 items-center gap-1.5 border pl-2 text-xs">
              <span className="text-muted-foreground tabular-nums">{i + 1}</span>
              {name}
              <Button variant="ghost" size="icon-sm" aria-label={t(`拿掉第 ${i + 1} 個：${name}`, `Take out ${i + 1}: ${name}`)} onClick={() => setSteps(steps.filter((_, n) => n !== i))}><XIcon /></Button>
            </li>
          )
        })}
      </ol>
      <div className="flex shrink-0 items-center gap-2">
        {steps.length === 1 && <p className="text-xs text-muted-foreground">{t("再加一個動作就能連著播", "Add one more to play them in a row")}</p>}
        {steps.length >= MOST_STEPS && <p className="text-xs text-muted-foreground">{t(`最多 ${MOST_STEPS} 個`, `${MOST_STEPS} at most`)}</p>}
        <Button variant="outline" className="ml-auto" onClick={() => setSteps([])}>{t("全部拿掉", "Take out all")}</Button>
        {steps.length > 1 && <a href={`#${writeRow(steps)}`} className={cn(buttonVariants())}><PlayIcon data-icon="inline-start" />{t("連著播", "Play in a row")}</a>}
      </div>
    </section>
  )
}

const Card = memo(function Card({ id, entry }: { id: string; entry: Entry | PairEntry }) {
  const isCalm = useIsCalm()
  const [isMissing, setIsMissing] = useState(false)
  const link = useRef<HTMLAnchorElement>(null)
  const isFull = useApp((s) => s.steps.length >= MOST_STEPS)
  const name = entry.name[isZh ? 0 : 1]
  // Back from the scene: the wall is where it was.
  useEffect(() => {
    if ((get().pair ?? get().id) === id && get().past.length + get().time > 0) link.current?.scrollIntoView({ block: "center" })
  }, [id])
  return (
    <li className="relative">
      <a ref={link} href={`#${id}`} className="group block border bg-stage text-zinc-900 outline-none hover:border-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring">
        {isCalm || isMissing ? (
          <Still entry={entry} />
        ) : (
          <img src={`./gif/${id}.gif`} alt="" width={200} height={200} loading="lazy" decoding="async" className="aspect-square w-full" onError={() => setIsMissing(true)} />
        )}
        <span className="block truncate px-2 pb-2 text-center text-xs font-medium">{name}</span>
      </a>
      {/* Two cannot go on to the next motion yet. */}
      {"motion" in entry && <Button variant="outline" size="icon-sm" className="absolute top-1 right-1 bg-background dark:bg-background" disabled={isFull} aria-label={t(`加到連著播：${name}`, `Add to the row: ${name}`)} title={t("加到連著播", "Add to the row")} onClick={() => setSteps([...get().steps, stepOf(id as MotionName)])}>
        <PlusIcon />
      </Button>}
    </li>
  )
})

/** The moment that shows best what it is, for who does not want things to move. */
function Still({ entry }: { entry: Entry | PairEntry }) {
  const [box, html] = useMemo(() => {
    const { moment } = entry
    const camera = { above: 6, around: entry.around ?? ("pair" in entry ? 0 : 25) }
    if ("pair" in entry) {
      const { box, eye } = shotOfPair(entry.pair, body, camera, { aspect: 1 })
      return [box.join(" "), drawTwo(entry.pair, moment, { body, camera, eye: eye(moment), outfits: ["tee", "jacket"] })]
    }
    const { motion } = entry
    const { box, eye } = shotOf(motion, body, camera, { aspect: 1 })
    const [at, cam] = [travel(motion, body, moment), eye(moment)]
    const [x, y] = viewOf(camera).dot([at[0] - cam[0], 0, at[2] - cam[2]])
    const { bones, mood } = sample(motion, body, moment)
    return [box.join(" "), `<g transform="translate(${x} ${y})">${drawFigure(bones, { body, camera, mood, outfit: OUTFITS.tee, props: propsAt(motion, body, moment) })}</g>`]
  }, [entry])
  return <svg viewBox={box} className="aspect-square w-full" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
}
