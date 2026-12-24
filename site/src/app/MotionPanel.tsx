import { memo, useMemo, useState } from "react"
import type { GroupName, Motion } from "toonpose"
import { BODIES, LIBRARY, OUTFITS, drawFigure, frameAt, propsAt, sample } from "toonpose"
import { Button } from "@/components/ui/button"
import { GROUP, isZh, t } from "./i18n"
import { PICTURE_BUTTON } from "./PosePanel"
import { Choice } from "./Rows"
import { edit, get } from "./store"

interface Entry { name: readonly [string, string]; moment: number; around?: number; motion: Motion }
const body = BODIES.toon

/** The moment that shows best what it is, as large as it fits. */
const MotionPicture = memo(function MotionPicture({ motion, moment, around = 25 }: Entry) {
  const [box, html] = useMemo(() => {
    const camera = { above: 6, around }
    const { left, right, top, bottom } = frameAt(motion, body, camera, moment)
    // Never larger than somebody who stands, or a crouch would be a giant.
    const size = Math.max(355, right - left, bottom - top)
    const { bones, mood } = sample(motion, body, moment)
    return [
      `${(left + right - size) / 2} ${bottom - size} ${size} ${size}`,
      drawFigure(bones, { body, camera, mood, outfit: OUTFITS.tee, props: propsAt(motion, body, moment) }),
    ]
  }, [motion, moment, around])
  return <svg viewBox={box} className="size-20 max-w-full" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
})

export function MotionPanel({ columns = "grid-cols-3" }: { columns?: string }) {
  const [group, setGroup] = useState<GroupName>("walks")
  // Only one group is drawn at a time: all of them would take too long.
  return (
    <div className="flex flex-col gap-3">
      <Choice<GroupName> label={t("種類", "Kind")} value={group} names={GROUP} onChange={setGroup} />
      <div className={`grid gap-1.5 ${columns}`} role="group" aria-label={t("動作", "Motions")}>
        {Object.entries(LIBRARY[group] as Record<string, Entry>).map(([id, entry]) => (
          <Button
            key={id}
            variant="outline"
            className={`${PICTURE_BUTTON} whitespace-normal`}
            onClick={() => edit({ camera: { ...get().scene.camera, around: entry.around ?? 25 }, motion: entry.motion }, `motion-${id}`, { isPlaying: true, time: 0 })}
          >
            <MotionPicture {...entry} />
            <span className="px-1 leading-tight">{entry.name[isZh ? 0 : 1]}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}
