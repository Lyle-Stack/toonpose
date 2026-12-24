import type { Motion } from "toonpose"
import { MOTIONS, poseAt } from "toonpose"
import { Button } from "@/components/ui/button"
import { MOTION, t } from "./i18n"
import { PICTURE_BUTTON, Picture } from "./PosePanel"
import { edit } from "./store"

// A moment of each that shows what it is.
const MOMENT: Record<string, number> = { foldArms: 1.5, jump: 1.08, run: 0.08, touchNose: 1.2, walk: 0.02, walkInAndWave: 3.6, wave: 1 }
const pictures = Object.entries(MOTIONS as Record<string, Motion>).map(([name, motion]) => ({ motion, name, pose: { ...poseAt(motion, MOMENT[name] ?? 0), ...(motion.loop ? { facing: -45 } : {}), lift: name === "jump" ? 0.12 : 0 } }))

export function MotionPanel({ columns = "grid-cols-3" }: { columns?: string }) {
  return (
    <div className={`grid gap-1.5 ${columns}`} role="group" aria-label={t("動作", "Motions")}>
      {pictures.map(({ name, motion, pose }) => (
        <Button key={name} variant="outline" className={PICTURE_BUTTON} onClick={() => edit({ motion }, `motion-${name}`, { isPlaying: true, time: 0 })}>
          <Picture pose={pose} />
          {MOTION[name]}
        </Button>
      ))}
    </div>
  )
}
