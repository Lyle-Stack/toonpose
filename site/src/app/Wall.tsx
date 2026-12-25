import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import type { GroupName } from "toonpose"
import { BODIES, LIBRARY, OUTFITS, drawFigure, propsAt, sample, travel, viewOf } from "toonpose"
import { cn } from "cn"
import { buttonVariants } from "@/components/ui/button"
import { GROUP, isZh, t } from "./i18n"
import { shotOf } from "./shot"
import type { Entry } from "./store"
import { get, useApp } from "./store"

const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
const useIsCalm = () => useSyncExternalStore((on) => (calm.addEventListener("change", on), () => calm.removeEventListener("change", on)), () => calm.matches)
const body = BODIES.toon

/** Every kind of motion, and all motions of one kind as small moving pictures. */
export function Wall() {
  const group = useApp((s) => s.group)
  const nav = useRef<HTMLElement>(null)
  // On a phone the kinds are wider than the page. Only the row moves, not the page.
  useEffect(() => {
    const now = nav.current?.querySelector<HTMLElement>("[aria-current]")
    if (now) nav.current!.scrollLeft = now.offsetLeft - 12
  }, [group])
  return (
    <main className="flex flex-col gap-4 p-3 sm:p-4">
      <nav ref={nav} aria-label={t("種類", "Kinds")} className="sticky top-0 z-10 -mx-3 flex gap-1 overflow-x-auto bg-background px-3 py-2 sm:-mx-4 sm:flex-wrap sm:px-4">
        {(Object.keys(LIBRARY) as GroupName[]).map((name) => (
          <a key={name} href={`#${name}`} aria-current={name === group ? "page" : undefined} className={cn(buttonVariants({ size: "sm", variant: name === group ? "default" : "outline" }), "gap-1.5")}>
            {GROUP[name]}
            <span className="tabular-nums opacity-60">{Object.keys(LIBRARY[name]).length}</span>
          </a>
        ))}
      </nav>
      <ul key={group} className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
        {Object.entries(LIBRARY[group] as Record<string, Entry>).map(([id, entry]) => <Card key={id} id={id} entry={entry} />)}
      </ul>
    </main>
  )
}

const Card = memo(function Card({ id, entry }: { id: string; entry: Entry }) {
  const isCalm = useIsCalm()
  const [isMissing, setIsMissing] = useState(false)
  const link = useRef<HTMLAnchorElement>(null)
  // Back from the scene: the wall is where it was.
  useEffect(() => {
    if (get().id === id && get().past.length + get().time > 0) link.current?.scrollIntoView({ block: "center" })
  }, [id])
  return (
    <li>
      <a ref={link} href={`#${id}`} className="group block border bg-stage text-zinc-900 outline-none hover:border-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring">
        {isCalm || isMissing ? (
          <Still {...entry} />
        ) : (
          <img src={`./gif/${id}.gif`} alt="" width={200} height={200} loading="lazy" decoding="async" className="aspect-square w-full" onError={() => setIsMissing(true)} />
        )}
        <span className="block truncate px-2 pb-2 text-center text-xs font-medium">{entry.name[isZh ? 0 : 1]}</span>
      </a>
    </li>
  )
})

/** The moment that shows best what it is, for who does not want things to move. */
function Still({ motion, moment, around = 25 }: Entry) {
  const [box, html] = useMemo(() => {
    const camera = { above: 6, around }
    const { box, eye } = shotOf(motion, body, camera, { aspect: 1 })
    const [at, cam] = [travel(motion, body, moment), eye(moment)]
    const [x, y] = viewOf(camera).dot([at[0] - cam[0], 0, at[2] - cam[2]])
    const { bones, mood } = sample(motion, body, moment)
    return [box.join(" "), `<g transform="translate(${x} ${y})">${drawFigure(bones, { body, camera, mood, outfit: OUTFITS.tee, props: propsAt(motion, body, moment) })}</g>`]
  }, [motion, moment, around])
  return <svg viewBox={box} className="aspect-square w-full" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
}
