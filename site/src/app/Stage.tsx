import { useEffect, useMemo, useRef, useState } from "react"
import type { Handle } from "toonpose"
import { HANDLES, OUTFITS, PAIRS, TIMES, drag, drawFigure, handleAt, propsAt, sample, travel, viewOf } from "toonpose"
import { headOf } from "./head"
import { HANDLE, t } from "./i18n"
import type { Shot } from "./shot"
import { FRAMES, bodyOf, groundDots, isGoing, shotOf, shotOfPair } from "./shot"
import type { Part, State } from "./store"
import { activeKey, changePose, get, look, set, useApp } from "./store"
import { drawTwo } from "./two"

const PART: Record<Handle, Part> = {
  chest: "torso", face: "head", head: "head", hips: "whole", leftElbow: "left", leftFoot: "leftLeg", leftHand: "left", leftKnee: "leftLeg",
  rightElbow: "right", rightFoot: "rightLeg", rightHand: "right", rightKnee: "rightLeg",
}
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180

/** The time runs here, and nowhere else. */
function useClock() {
  const isPlaying = useApp((s) => s.isPlaying)
  useEffect(() => {
    if (!isPlaying) return
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const { page, scene, time, view } = get()
      const next = time + Math.min(0.1, (now - last) / 1000) * (page === "scene" ? view.speed : 1)
      last = now
      // A loop has no end: the ground has to go on without a jump.
      set({ time: scene.motion.loop ? next : next % scene.motion.seconds })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [isPlaying])
}

/** The picture as it is on the page now: the size of the film in the scene, and simply large where it is changed. */
export function useShot(isHeld = false) {
  const page = useApp((s) => s.page)
  const view = useApp((s) => s.view)
  const scene = useApp((s) => s.scene)
  const pair = useApp((s) => s.pair)
  const last = useRef<Shot | null>(null)
  const shot = useMemo(() => (isHeld && last.current ? last.current : shotFor({ page, pair, scene, view })), [isHeld, page, pair, scene, view])
  last.current = shot
  return shot
}
export function shotFor({ page, pair, scene, view }: Pick<State, "page" | "pair" | "scene" | "view">): Shot {
  const [w, h] = page === "scene" ? FRAMES[view.frame] : [600, 530]
  const how = { aspect: w / h, isStill: page === "scene" && view.isStill, withProps: scene.props !== false }
  return pair ? shotOfPair(PAIRS[pair], bodyOf(scene), scene.camera, how) : shotOf(scene.motion, bodyOf(scene), scene.camera, how)
}

export function Stage({ canEdit = false }: { canEdit?: boolean }) {
  const isScene = useApp((s) => s.page === "scene")
  useClock()
  const state = useApp((s) => s)
  const { scene, time, isPlaying, pair, outfit2 } = state
  const { motion, camera, light, outfit } = scene
  const svg = useRef<SVGSVGElement>(null)
  const inner = useRef<SVGGElement>(null)
  const orbit = useRef<{ x: number; y: number; around: number; above: number } | null>(null)
  const [held, setHeld] = useState<Handle | null>(null)

  const body = bodyOf(scene)
  const shot = useShot(held !== null)
  // One that crosses the picture begins again when it is out of it.
  const at = shot.still && motion.loop ? time % shot.seconds : time
  const { bones, mood, blink } = sample(motion, body, at)
  const withProps = scene.props !== false
  const figure = pair
    ? drawTwo(PAIRS[pair], at, { body, camera, canBlink: isPlaying, eye: shot.eye(at), heads: [headOf(state, 0), headOf(state, 1)], light, outfits: [outfit, outfit2], withProps })
    : drawFigure(bones, { blink: isPlaying ? blink : 0, body, camera, head: headOf(state, 0), light, mood, outfit: OUTFITS[outfit], props: withProps ? propsAt(motion, body, at) : [] })
  const view = viewOf(camera)

  // While something is held the picture does not move under the hand.
  const frozen = useRef<{ box: Shot["box"]; cam: readonly [number, number, number]; gone: readonly [number, number, number] } | null>(null)
  const now = held && frozen.current ? frozen.current : { box: shot.box, cam: shot.eye(at), gone: travel(motion, body, at) }
  frozen.current = now
  const { box, cam, gone } = now
  const [fx, fy] = view.dot([gone[0] - cam[0], 0, gone[2] - cam[2]])
  const hasGround = isScene || isGoing(motion, body) || motion.keys.some((key) => key.loop)
  /** One dot on the screen, about. */
  const dot = box[3] / 530

  const key = activeKey(get())
  const canHold = canEdit && !isPlaying && key >= 0 && !motion.keys[key]!.loop

  const pull = (handle: Handle, to: readonly [number, number]) => {
    const pose = get().scene.motion.keys[key]?.pose ?? {}
    changePose(key, drag(body, pose, handle, to, camera), handle)
  }
  const place = (e: React.PointerEvent): [number, number] => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inner.current!.getScreenCTM()!.inverse())
    return [p.x, p.y]
  }

  return (
    <svg
      ref={svg}
      viewBox={box.join(" ")}
      className="size-full cursor-grab touch-pan-y bg-stage select-none active:cursor-grabbing"
      style={light && { backgroundColor: TIMES[light.time ?? "day"].back }}
      role="group"
      aria-label={pair ? t("兩個人物，左右拖曳可以轉動", "Two figures. Drag to go around them") : t("人物，左右拖曳可以轉動", "The figure. Drag to go around it")}
      onPointerDown={(e) => {
        orbit.current = { ...camera, x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const from = orbit.current
        if (from) look({ above: Math.round(Math.min(35, Math.max(-10, from.above + (e.clientY - from.y) * 0.2))), around: Math.round(wrap(from.around - (e.clientX - from.x) * 0.6)) })
      }}
      onPointerUp={() => (orbit.current = null)}
      onPointerCancel={() => (orbit.current = null)}
    >
      {hasGround && <path d={groundDots([cam[0], cam[2]], box[2] + Math.abs(box[0]), camera)} stroke="black" strokeOpacity=".25" strokeWidth={6} strokeLinecap="round" />}
      {pair && <g data-figure dangerouslySetInnerHTML={{ __html: figure }} />}
      {!pair && <g ref={inner} transform={`translate(${fx} ${fy})`}>
        {!light && <ellipse cy="2" rx={body.shoulders * 1.9} ry={body.shoulders * 1.9 * Math.max(0.12, Math.sin((camera.above * Math.PI) / 180))} fill="black" opacity=".1" />}
        <g data-figure dangerouslySetInnerHTML={{ __html: figure }} />
        {canHold &&
          HANDLES.map((handle) => {
            const [cx, cy] = view.dot(handleAt(bones, body, handle))
            const isMain = handle.endsWith("Hand") || handle.endsWith("Foot") || handle === "face" || handle === "hips"
            return (
              <circle
                key={handle}
                data-handle={handle}
                role="button"
                tabIndex={0}
                aria-label={HANDLE[handle]}
                cx={cx}
                cy={cy}
                r={(isMain ? 9 : 6) * dot}
                strokeWidth={2 * dot}
                className="cursor-move touch-none fill-handle/80 stroke-white outline-none hover:fill-handle focus-visible:stroke-black data-held:fill-handle"
                data-held={held === handle || undefined}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  e.currentTarget.setPointerCapture(e.pointerId)
                  setHeld(handle)
                  set({ part: PART[handle] })
                }}
                onPointerMove={(e) => held === handle && pull(handle, place(e))}
                onPointerUp={() => setHeld(null)}
                onPointerCancel={() => setHeld(null)}
                onKeyDown={(e) => {
                  const way = { ArrowDown: [0, 4], ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4] }[e.key]
                  if (!way) return
                  e.preventDefault()
                  pull(handle, [cx + way[0]!, cy + way[1]!])
                }}
              >
                <title>{HANDLE[handle]}</title>
              </circle>
            )
          })}
      </g>}
    </svg>
  )
}
