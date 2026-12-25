import type { Camera, MotionName, Scene } from "toonpose"
import { writeScene } from "toonpose"
import type { Shot } from "./shot"

export interface Wanted {
  scene: Scene
  /** `null` when it is not, or not any more, one that comes with it. */
  id: MotionName | null
  name: string
  /** Several in a row, and when each begins. */
  row?: readonly { id: MotionName; name: string; seconds?: number; start: number }[]
  shot: Shot
  /** Does not stay where it is. */
  isGoing: boolean
  size: readonly [number, number]
  speed: number
  isZh: boolean
}
const REPO = "https://github.com/Lyle-Stack/toonpose"
const short = (v: number) => Math.round(v * 10) / 10

/** What another AI or programmer needs to put exactly this in a film: in words, and as code that runs. */
export function forAi({ scene, id, name, row, shot, isGoing, size, speed, isZh }: Wanted): string {
  const t = (zh: string, en: string) => (isZh ? zh : en)
  const { motion, outfit, body } = scene
  const camera: Camera = { above: scene.camera.above, around: scene.camera.around }
  const hasOwnSizes = [body.long, body.wide].some((sizes) => sizes && Object.keys(sizes).length > 0)
  const isOwn = !(id || row) || hasOwnSizes
  const things = scene.props === false ? [] : [...new Set(motion.props?.map((p) => p.is))]
  const played = speed === 1 ? "seconds" : `seconds * ${speed}`
  const clock = !motion.loop ? `Math.min(${played}, motion.seconds)` : shot.still ? `(${played}) % ${Math.round(shot.seconds * 1e4) / 1e4}` : played
  const imports = [
    ...(isOwn ? ["OUTFITS"] : ["BODIES", !row && "MOTIONS", "OUTFITS", row && "chain"]), "drawFigure", !shot.still && "follow", things.length > 0 && "propsAt",
    isOwn && "readScene", "sample", isOwn && "sceneBody", "travel", "viewOf",
  ].filter(Boolean).join(", ")
  const from = isOwn
    ? `const scene = readScene(String.raw\`\n${writeScene(scene)}\n\`).scene!;\nconst { motion } = scene;\nconst body = sceneBody(scene);`
    : `${row ? `const { motion } = chain([\n${row.map((s) => `  { motion: "${s.id}"${s.seconds ? `, seconds: ${s.seconds}` : ""} },`).join("\n")}\n]);` : `const motion = MOTIONS.${id};`}\nconst body = BODIES.${body.from};`
  const eye = shot.still ? `[${shot.still.map(short).join(", ")}]` : "follow(motion, body, time)"

  const all = row?.map((s) => `\n  - ${short(s.start)} ${t("秒", "s")}: \`${s.id}\`${t(`（${s.name}）`, ` (${s.name})`)}`).join("")

  return `${t("用 toonpose 畫這個動作，設定和我在網站上看到的一樣。", "Use toonpose to draw this motion, with the settings I see on its site.")}

- ${t("動作", "Motion")}: ${row ? t(`${row.length} 個連著播`, `${row.length} in a row`) : id ? `\`MOTIONS.${id}\`` : t("自己寫的，在下面的 JSON", "its own, in the JSON below")}${name ? t(`（${name}）`, ` (${name})`) : ""}, ${motion.seconds} ${t("秒", "s")}, ${motion.loop ? t("一直循環", "goes on for ever") : t("播一次，停在最後的姿勢", "plays once and stays on the last pose")}${all ?? ""}
- ${t("畫面", "Picture")}: ${size.join(" × ")}
- ${t("角度", "Angle")}: around ${camera.around}, above ${camera.above}
- ${t("鏡頭", "Camera")}: ${!isGoing ? t("不動，人物留在原地", "stands still, and so does the figure") : shot.still ? t("不動，人物走過畫面", "stands still, the figure goes past it") : t("跟著人物，背景要往反方向移動 follow()", "goes with the figure; move the background the other way by follow()")}
- ${t("速度", "Speed")}: ${speed}×
- ${t("物件", "Things")}: ${things.join(", ") || t("沒有", "none")}
- ${t("套件", "Package")}: ${REPO}${t("，先看 docs/usage.md（安裝、鏡頭、改動作）。所有動作在 docs/motions.md，範例在 examples/。", ". Read docs/usage.md first (install, camera, changing a motion). All motions are in docs/motions.md, examples in examples/.")}

\`\`\`ts
import { ${imports} } from "toonpose";

${from}
const camera = { around: ${camera.around}, above: ${camera.above} };

/** ${t("第幾秒的畫面，回傳 SVG。同一秒永遠是同一張圖。", "The picture at a second, as SVG. The same second always gives the same picture.")} */
export function pictureAt(seconds: number): string {
  const time = ${clock};
  const { bones, mood, blink } = sample(motion, body, time);
  const at = travel(motion, body, time);
  const eye = ${eye};
  const [x, y] = viewOf(camera).dot([at[0] - eye[0], 0, at[2] - eye[2]]);
  const figure = drawFigure(bones, { body, camera, mood, blink, outfit: OUTFITS.${outfit}${things.length ? ", props: propsAt(motion, body, time)" : ""} });
  return \`<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="${shot.box.map(short).join(" ")}"><g transform="translate(\${x} \${y})">\${figure}</g></svg>\`;
}
\`\`\`
`
}
