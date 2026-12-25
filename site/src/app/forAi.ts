import type { Camera, MotionName, OutfitName, PairName, Scene } from "toonpose"
import { PAIRS, TIMES, writeScene } from "toonpose"
import type { Shot } from "./shot"

interface Common {
  scene: Scene
  name: string
  shot: Shot
  /** Who has a head of their own. */
  heads?: readonly [boolean, boolean]
  /** Does not stay where it is. */
  isGoing: boolean
  size: readonly [number, number]
  speed: number
  isZh: boolean
}
export interface Wanted extends Common {
  /** `null` when it is not, or not any more, one that comes with it. */
  id: MotionName | null
  /** Several in a row, and when each begins. */
  row?: readonly { id: MotionName; name: string; seconds?: number; start: number }[]
}
export interface WantedTwo extends Common {
  id: PairName
  outfit2: OutfitName
}
const REPO = "https://github.com/Lyle-Stack/toonpose"
const short = (v: number) => Math.round(v * 10) / 10

type Say = (zh: string, en: string) => string
const sayIn = (isZh: boolean): Say => (zh, en) => (isZh ? zh : en)
/** The second of the motion, for a second of the film. */
function clockOf({ scene: { motion }, shot, speed }: Common, length = "motion.seconds"): string {
  const played = speed === 1 ? "seconds" : `seconds * ${speed}`
  return !motion.loop ? `Math.min(${played}, ${length})` : shot.still ? `(${played}) % ${Math.round(shot.seconds * 1e4) / 1e4}` : played
}
const lengthOf = ({ motion }: Scene, t: Say) => `${motion.seconds} ${t("秒", "s")}, ${motion.loop ? t("一直循環", "goes on for ever") : t("播一次，停在最後的姿勢", "plays once and stays on the last pose")}`
/** How it is looked at, the same for one and for two. */
function settings({ heads = [false, false], isGoing, scene: { camera, light }, shot, size, speed }: Common, things: readonly string[], follow: string, t: Say): string {
  return `- ${t("畫面", "Picture")}: ${size.join(" × ")}
- ${t("角度", "Angle")}: around ${camera.around}, above ${camera.above}
- ${t("鏡頭", "Camera")}: ${!isGoing ? t("不動，人物留在原地", "stands still, and so does the figure") : shot.still ? t("不動，人物走過畫面", "stands still, the figure goes past it") : t(`跟著人物，背景要往反方向移動 ${follow}()`, `goes with the figure; move the background the other way by ${follow}()`)}
- ${t("速度", "Speed")}: ${speed}×
- ${t("光線", "Light")}: ${light ? `${light.time ?? "day"}, from ${light.from}${light.above === undefined ? "" : `, above ${light.above}`} ${t("（照畫面算：-90 從左邊，90 從右邊，180 從背後）", "(on the picture: -90 from the left, 90 from the right, 180 from behind)")}` : t("不打光", "none")}
- ${t("頭", "Head")}: ${heads.some(Boolean) ? t("自己的，在另外給你的檔案 my-head.json，放在程式旁邊", "their own, in the file my-head.json that comes with this. Put it next to the code") : t("預設", "default")}
- ${t("物件", "Things")}: ${things.join(", ") || t("沒有", "none")}
- ${t("套件", "Package")}: ${REPO}${t("，先看 docs/usage.md（安裝、鏡頭、改動作）。所有動作在 docs/motions.md，範例在 examples/。", ". Read docs/usage.md first (install, camera, changing a motion). All motions are in docs/motions.md, examples in examples/.")}`
}

/** Written out where it is used, and what is behind the figure in it. */
const lightOf = ({ scene: { light }, shot: { box: [x, y, w, h] } }: Common) =>
  light ? { back: `<rect x="${short(x)}" y="${short(y)}" width="${short(w)}" height="${short(h)}" fill="${TIMES[light.time ?? "day"].back}"/>`, written: JSON.stringify(light) } : { back: "", written: "" }
/** The lines before all others when somebody has a head of their own. The pictures are in the file, which can be large. */
const headFile = (isOwn?: boolean) => (isOwn ? `import file from "./my-head.json";\n\nconst head = headOfPictures(file);\n` : "")
/** What another AI or programmer needs to put exactly this in a film: in words, and as code that runs. */
export function forAi(wanted: Wanted): string {
  const { heads, scene, id, name, row, shot, size, isZh } = wanted
  const t = sayIn(isZh)
  const { motion, outfit, body } = scene
  const light = lightOf(wanted)
  const camera: Camera = { above: scene.camera.above, around: scene.camera.around }
  const hasOwnSizes = [body.long, body.wide].some((sizes) => sizes && Object.keys(sizes).length > 0)
  const isOwn = !(id || row) || hasOwnSizes
  const things = scene.props === false ? [] : [...new Set(motion.props?.map((p) => p.is))]
  const imports = [
    ...(isOwn ? ["OUTFITS"] : ["BODIES", !row && "MOTIONS", "OUTFITS", row && "chain"]), "drawFigure", !shot.still && "follow", heads?.[0] && "headOfPictures", things.length > 0 && "propsAt",
    isOwn && "readScene", "sample", isOwn && "sceneBody", "travel", "viewOf",
  ].filter(Boolean).join(", ")
  const from = isOwn
    ? `const scene = readScene(String.raw\`\n${writeScene(scene)}\n\`).scene!;\nconst { motion } = scene;\nconst body = sceneBody(scene);`
    : `${row ? `const { motion } = chain([\n${row.map((s) => `  { motion: "${s.id}"${s.seconds ? `, seconds: ${s.seconds}` : ""} },`).join("\n")}\n]);` : `const motion = MOTIONS.${id};`}\nconst body = BODIES.${body.from};`
  const eye = shot.still ? `[${shot.still.map(short).join(", ")}]` : "follow(motion, body, time)"

  const all = row?.map((s) => `\n  - ${short(s.start)} ${t("秒", "s")}: \`${s.id}\`${t(`（${s.name}）`, ` (${s.name})`)}`).join("")

  return `${t("用 toonpose 畫這個動作，設定和我在網站上看到的一樣。", "Use toonpose to draw this motion, with the settings I see on its site.")}

- ${t("動作", "Motion")}: ${row ? t(`${row.length} 個連著播`, `${row.length} in a row`) : id ? `\`MOTIONS.${id}\`` : t("自己寫的，在下面的 JSON", "its own, in the JSON below")}${name ? t(`（${name}）`, ` (${name})`) : ""}, ${lengthOf(scene, t)}${all ?? ""}
${settings(wanted, things, "follow", t)}

\`\`\`ts
import { ${imports} } from "toonpose";
${headFile(heads?.[0]) || "\n"}${from}
const camera = { around: ${camera.around}, above: ${camera.above} };

/** ${t("第幾秒的畫面，回傳 SVG。同一秒永遠是同一張圖。", "The picture at a second, as SVG. The same second always gives the same picture.")} */
export function pictureAt(seconds: number): string {
  const time = ${clockOf(wanted)};
  const { bones, mood, blink } = sample(motion, body, time);
  const at = travel(motion, body, time);
  const eye = ${eye};
  const [x, y] = viewOf(camera).dot([at[0] - eye[0], 0, at[2] - eye[2]]);
  const figure = drawFigure(bones, { body, camera, mood, blink${heads?.[0] ? ", head" : ""}, outfit: OUTFITS.${outfit}${things.length ? ", props: propsAt(motion, body, time)" : ""}${light.written && `, light: ${light.written}`} });
  return \`<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="${shot.box.map(short).join(" ")}">${light.back}<g transform="translate(\${x} \${y})">\${figure}</g></svg>\`;
}
\`\`\`
`
}

/** The same for two people. */
export function forAiTwo(wanted: WantedTwo): string {
  const { heads = [false, false], scene, id, name, outfit2, shot, size, isZh } = wanted
  const t = sayIn(isZh)
  const { camera, body, outfit } = scene
  const light = lightOf(wanted)
  const pair = PAIRS[id]
  const hasProps = scene.props !== false
  const things = hasProps ? [...new Set([pair, pair.a, pair.b].flatMap(({ props }) => props?.map((p) => p.is) ?? []))] : []
  return `${t("用 toonpose 畫這個雙人動作，設定和我在網站上看到的一樣。", "Use toonpose to draw this motion for two people, with the settings I see on its site.")}

- ${t("動作", "Motion")}: \`PAIRS.${id}\`${t(`（${name}）`, ` (${name})`)}, ${lengthOf(scene, t)}
${settings(wanted, things, "followPair", t)}

\`\`\`ts
import { BODIES, OUTFITS, PAIRS, drawFigures, ${shot.still ? "" : "followPair, "}${heads.some(Boolean) ? "headOfPictures, " : ""}pairAt, viewOf } from "toonpose";
${headFile(heads.some(Boolean)) || "\n"}const pair = PAIRS.${id};
const body = BODIES.${body.from}; // ${t("兩個人用同一種身材", "both have the same body")}
const camera = { around: ${camera.around}, above: ${camera.above} };

/** ${t("第幾秒的畫面，回傳 SVG。同一秒永遠是同一張圖。", "The picture at a second, as SVG. The same second always gives the same picture.")} */
export function pictureAt(seconds: number): string {
  const time = ${clockOf(wanted, "pair.a.seconds")};
  const people = pairAt(pair, [body, body], time).map(({ bones, mood, blink${things.length ? ", props" : ""} }, i) => ({ body, bones, mood, blink${heads[0] && heads[1] ? ", head" : heads[0] ? ", head: i === 0 ? head : undefined" : heads[1] ? ", head: i === 1 ? head : undefined" : ""}, outfit: i === 0 ? OUTFITS.${outfit} : OUTFITS.${outfit2}${things.length ? ", props" : ""} }));
  const eye = ${shot.still ? `[${shot.still.map(short).join(", ")}]` : "followPair(pair, [body, body], time)"};
  const [x, y] = viewOf(camera).dot([-eye[0], 0, -eye[2]]);
  return \`<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="${shot.box.map(short).join(" ")}">${light.back}<g transform="translate(\${x} \${y})">\${drawFigures(people, camera${light.written && `, ${light.written}`})}</g></svg>\`;
}
\`\`\`
`
}
