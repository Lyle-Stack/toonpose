import type { BodyName, GroupName, Handle, LONG, LoopName, OutfitName, PairGroupName, Problem, TimeOfDay, WIDE } from "toonpose"
import { LIBRARY, LOOPS } from "toonpose"
import type { FrameName } from "./shot"

/** The first language of the browser decides. There are two. */
export const isZh = (navigator.languages[0] ?? navigator.language).toLowerCase().startsWith("zh")
document.documentElement.lang = isZh ? "zh-Hant" : "en"

/** Chinese first, then English. */
export const t = (zh: string, en: string) => (isZh ? zh : en)

type Names<K extends string> = Record<K, string>
export const BODY: Names<BodyName> = { toon: t("大頭", "Toon"), longLegs: t("長腿", "Long legs"), real: t("真人", "Real") }
export const OUTFIT: Names<OutfitName> = {
  jacket: t("外套", "Jacket"), tee: t("短袖", "T-shirt"), longSleeve: t("長袖", "Long sleeve"),
  blackSuit: t("黑西裝", "Black suit"), whiteSuit: t("白西裝", "White suit"), sport: t("運動服", "Sport"),
}
export const TIME: Names<TimeOfDay> = { day: t("白天", "Day"), dusk: t("黃昏", "Dusk"), night: t("夜晚", "Night") }
export const GROUP: Names<GroupName | "pairs"> = {
  walks: t("走路跑步", "Walk, run"), jumps: t("跳躍", "Jump"), rolls: t("翻滾空翻", "Roll, flip"), fights: t("武術與打鬥", "Fight"), heroes: t("遊戲與英雄", "Game, hero"), sky: t("天空", "Sky"),
  balls: t("球類", "Ball"), gym: t("健身體操", "Gym"), office: t("辦公室", "Office"), life: t("日常生活", "Daily life"), feelings: t("情緒手勢", "Feelings"),
  pairs: t("雙人", "Two people"),
}
export const PAIR_GROUP: Names<PairGroupName> = { greet: t("打招呼", "Greet"), talk: t("對話", "Talk"), clash: t("打鬥", "Fight"), team: t("合作", "Work together"), play: t("運動和玩樂", "Sport and play") }
export const FRAME: Names<FrameName> = { wide: t("橫式 16:9", "Wide 16:9"), tall: t("直式 9:16", "Tall 9:16"), square: t("方形 1:1", "Square 1:1") }
export const POSE: Record<string, string> = {
  stand: t("站", "Stand"), wave: t("揮手", "Wave"), point: t("指", "Point"), foldArms: t("抱胸", "Fold arms"), touchNose: t("摸鼻子", "Touch nose"),
  think: t("想", "Think"), cheer: t("歡呼", "Cheer"), sit: t("坐", "Sit"), crouch: t("蹲", "Crouch"), kick: t("踢", "Kick"),
}
export const MOOD: Record<string, string> = { calm: t("平靜", "Calm"), smile: t("笑", "Smile"), surprised: t("驚訝", "Surprised"), doubt: t("懷疑", "Doubt"), sad: t("難過", "Sad"), angry: t("生氣", "Angry"), sleep: t("睡著", "Asleep") }
const entries = Object.values(LIBRARY).flatMap((group) => Object.entries(group as Record<string, { name: readonly [string, string] }>))
export const LOOP = Object.fromEntries(entries.filter(([id]) => (LOOPS as readonly string[]).includes(id)).map(([id, { name }]) => [id, name[isZh ? 0 : 1]])) as Names<LoopName>
export const HAND: Record<string, string> = { relaxed: t("放鬆", "Relaxed"), open: t("張開", "Open"), fist: t("握拳", "Fist"), point: t("指", "Point"), thumb: t("比讚", "Thumbs up"), peace: t("比 YA", "Peace") }
export const SPOT: Record<string, string> = {
  nose: t("鼻子", "Nose"), chin: t("下巴", "Chin"), chest: t("胸口", "Chest"), belly: t("肚子", "Belly"), leftArm: t("左上臂", "Left arm"), rightArm: t("右上臂", "Right arm"),
  mouth: t("嘴巴", "Mouth"), eyes: t("眼睛", "Eyes"), crown: t("頭頂", "Top of the head"), leftEar: t("左耳", "Left ear"), rightEar: t("右耳", "Right ear"),
  leftHip: t("左腰", "Left hip"), rightHip: t("右腰", "Right hip"), leftKnee: t("左膝", "Left knee"), rightKnee: t("右膝", "Right knee"), desk: t("桌面", "Desk"), floor: t("地面", "Floor"),
}
export const LENGTH: Names<(typeof LONG)[number]> = {
  head: t("頭", "Head"), neck: t("脖子", "Neck"), torso: t("身體", "Torso"), arms: t("手臂", "Arms"), hands: t("手掌", "Hands"), legs: t("腿", "Legs"), feet: t("腳掌", "Feet"),
}
export const WIDTH: Names<(typeof WIDE)[number]> = {
  all: t("全身", "All"), neck: t("脖子", "Neck"), torso: t("身體", "Torso"), belly: t("肚子", "Belly"), arms: t("雙手", "Arms"), legs: t("雙腿", "Legs"),
  leftArm: t("左手", "Left arm"), rightArm: t("右手", "Right arm"), leftLeg: t("左腿", "Left leg"), rightLeg: t("右腿", "Right leg"),
}
export const HANDLE: Names<Handle> = {
  head: t("頭頂：左右歪、前後點", "Top of the head: tilt and nod"), face: t("臉：轉頭、抬頭低頭", "Face: turn and nod"), chest: t("胸口：彎腰、側彎", "Chest: lean and bend"), hips: t("腰：蹲下、跳起", "Hips: crouch and jump"),
  leftElbow: t("左手肘", "Left elbow"), rightElbow: t("右手肘", "Right elbow"), leftHand: t("左手", "Left hand"), rightHand: t("右手", "Right hand"),
  leftKnee: t("左膝", "Left knee"), rightKnee: t("右膝", "Right knee"), leftFoot: t("左腳", "Left foot"), rightFoot: t("右腳", "Right foot"),
}

export function problemText({ at, what, hint = "" }: Problem): string {
  const where = at || "JSON"
  switch (what) {
    case "json": return t(`這不是正確的 JSON：${hint}`, `This is not valid JSON: ${hint}`)
    case "object": return t(`${where} 要是 { } 物件`, `${where} has to be an { } object`)
    case "number": return t(`${where} 要是數字（${hint}），先不用它`, `${where} has to be a number (${hint}), left out`)
    case "range": return t(`${where} 超出範圍 ${hint}，已拉回`, `${where} is outside of ${hint}, moved back in`)
    case "choice": return t(`${where} 只能是 ${hint}`, `${where} can only be ${hint}`)
    case "unknown": return t(`${where} 沒有這個欄位，可以用的有 ${hint}`, `${where} is not known here. There is ${hint}`)
    case "keys": return t(`${where} 要有 ${hint} 個姿勢`, `${where} needs ${hint} keys`)
    case "order": return t(`${where} 的時間不對，要 ${hint}，已調整`, `${where} has the wrong time, it has to be ${hint}. Changed`)
  }
}
