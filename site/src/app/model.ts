import type { Look } from "toonpose"
import { LOOK, OUTFITS, PAIRS, motionGlb, pairGlb } from "toonpose"
import { toast } from "@/components/ui/toast"
import { t } from "./i18n"
import { bodyOf } from "./shot"
import { shotFor } from "./Stage"
import type { State } from "./store"
import { get, ownId } from "./store"

/** What is on the screen as a 3D file. A head of their own is made of flat pictures: only the colour of its hair comes along. */
export function modelOf(state: State) {
  const { head, outfit2, ownHeads, pair, scene, view } = state
  const body = bodyOf(scene)
  const { seconds, still } = shotFor(state)
  const common = { isMoving: still ? true : undefined, seconds, speed: view.speed, withProps: scene.props !== false }
  const [look, look2] = ownHeads.map((isOwn): Look => (isOwn && head?.hair ? { ...LOOK, hair: head.hair } : LOOK)) as [Look, Look]
  const outfit = OUTFITS[scene.outfit]
  return pair
    ? pairGlb(PAIRS[pair], { ...common, bodies: [body, body], looks: [look, look2], outfits: [outfit, OUTFITS[outfit2]] })
    : motionGlb(scene.motion, { ...common, body, look, outfit })
}

export function downloadModel() {
  const state = get()
  const { head, ownHeads, pair, scene } = state
  try {
    const url = URL.createObjectURL(new Blob([modelOf(state)], { type: "model/gltf-binary" }))
    Object.assign(document.createElement("a"), { download: `${pair ?? ownId(state) ?? "toonpose"}.glb`, href: url }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (error) {
    console.error(error)
    toast.add({ description: t("請換一個動作或重新整理再試。", "Try another motion, or load the page again."), title: t("沒有做成 3D 檔", "Could not make the 3D file"), type: "error" })
    return
  }
  const isOwn = !!head && (ownHeads[0] || (!!pair && ownHeads[1]))
  const notes = [
    t("會動的 3D 檔，給 three.js、Blender 這類軟體用。在 Blender 裡請切到「材質預覽」，不然整個人是黑的。", "A 3D file that moves, for three.js, Blender and the like. In Blender use Material Preview, or the figure is all black."),
    isOwn && t("自己的頭是平面圖片，所以裡面是預設的頭，配上你的髮色。", "Your own head is flat pictures, so it has the default head with your colour of hair."),
    scene.light && t("光線不在檔案裡。", "The light is not in it."),
  ]
  toast.add({ description: notes.filter(Boolean).join(t("", " ")), title: t("已下載 3D 檔", "Downloaded the 3D file"), type: "success" })
}
