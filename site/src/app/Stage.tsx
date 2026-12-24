import { useEffect, useMemo, useRef, useState } from "react"
import type { Frame, Handle } from "toonpose"
import { HANDLES, OUTFITS, drag, drawFigure, follow, frameOf, handleAt, propsAt, sample, sceneBody, travel, viewOf } from "toonpose"
import { HANDLE, t } from "./i18n"
import type { Part } from "./store"
import { activeKey, changePose, get, look, set, useApp } from "./store"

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
      const { scene, time } = get()
      const next = time + Math.min(0.1, (now - last) / 1000)
      last = now
      // A loop has no end: the ground has to go on without a jump.
      set({ time: scene.motion.loop ? next : next % scene.motion.seconds })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [isPlaying])
}

export function Stage({ canEdit }: { canEdit: boolean }) {
  useClock()
  const { scene, time, isPlaying } = useApp((s) => s)
  const { motion, camera, outfit } = scene
  const svg = useRef<SVGSVGElement>(null)
  const inner = useRef<SVGGElement>(null)
  const orbit = useRef<{ x: number; y: number; around: number; above: number } | null>(null)
  const [held, setHeld] = useState<Handle | null>(null)

  const body = useMemo(() => sceneBody({ ...scene }), [scene.body]) // eslint-disable-line
  const { bones, mood, blink } = sample(motion, body, time)
  const props = scene.props === false ? [] : propsAt(motion, body, time)
  const figure = drawFigure(bones, { blink: isPlaying ? blink : 0, body, camera, mood, outfit: OUTFITS[outfit], props })
  const tall = body.head.height + body.neck + body.torso + body.thigh + body.shin + body.foot * 7
  const view = viewOf(camera)

  // While something is held the picture does not move under the hand.
  const frozen = useRef<{ fit: Fit; cam: readonly [number, number, number]; gone: readonly [number, number, number] } | null>(null)
  const now = held && frozen.current ? frozen.current : { cam: follow(motion, body, time), fit: fitOf(frameOf(motion, body, camera, scene.props !== false), tall), gone: travel(motion, body, time) }
  frozen.current = now
  const { fit: { k, x, y }, cam, gone } = now
  const [fx, fy] = view.dot([gone[0] - cam[0], 0, gone[2] - cam[2]])
  const isGoing = !!motion.loop || Math.hypot(...travel(motion, body, motion.seconds)) > tall * 0.05 || motion.keys.some((key) => key.loop)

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
      viewBox="-300 -480 600 530"
      className="size-full cursor-grab touch-pan-y bg-stage select-none active:cursor-grabbing"
      role="group"
      aria-label={t("人物，左右拖曳可以轉動", "The figure. Drag to go around it")}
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
      <g transform={`translate(${x} ${y}) scale(${k})`}>
        {isGoing && <Ground gone={[cam[0], cam[2]]} reach={(310 + Math.abs(x)) / k} camera={camera} />}
        <g ref={inner} transform={`translate(${fx} ${fy})`}>
        <ellipse cy="2" rx={body.shoulders * 1.9} ry={body.shoulders * 1.9 * Math.max(0.12, Math.sin((camera.above * Math.PI) / 180))} fill="black" opacity=".1" />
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
                r={(isMain ? 9 : 6) / k}
                strokeWidth={2 / k}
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
        </g>
      </g>
    </svg>
  )
}

interface Fit { k: number; x: number; y: number }
/** As large as somebody who stands is, or smaller if there is more to see. */
function fitOf({ left, right, top, bottom }: Frame, tall: number): Fit {
  const k = Math.min(1.35, 430 / tall, 580 / (right - left), 515 / (Math.max(0, bottom) - top))
  const x = left * k < -290 || right * k > 290 ? (-(left + right) / 2) * k : 0
  // It stands on the same line, unless something would be cut off.
  return { k, x, y: Math.min(45 - bottom * k, Math.max(0, -470 - top * k)) }
}

/** Marks on the ground that go by: the figure itself stays in the middle. */
function Ground({ gone: [gx, gz], reach, camera }: { gone: [number, number]; reach: number; camera: { around: number; above: number } }) {
  const view = viewOf(camera)
  const gap = 110
  const rest = (v: number) => ((v % gap) + gap) % gap
  let d = ""
  // A grid of dots goes by well in every direction.
  for (let x = -Math.ceil(reach / gap) * gap; x <= reach; x += gap)
    for (let z = -gap * 2; z <= gap * 2; z += gap) {
      // Across the view it is wide, away from it only a few rows deep.
      const turned = Math.abs(Math.sin((camera.around * Math.PI) / 180)) > 0.7
      const [px, pz] = turned ? [z, x] : [x, z]
      const [dx, dy] = view.dot([px - rest(gx), 0, pz - rest(gz)])
      d += `M${dx.toFixed(1)} ${dy.toFixed(1)}h.01`
    }
  return <path d={d} stroke="black" strokeOpacity=".25" strokeWidth={6} strokeLinecap="round" />
}
