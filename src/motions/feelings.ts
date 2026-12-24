import type { Key, Mood } from "../core/motion";
import type { Arm, Pose } from "../core/pose";
import { folded, nose, wave } from "../poses";
import type { Library } from "./entry";
import { arm, arms, evenly, leg, legs, on, palms, swing, tidy } from "./entry";

const open = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "open", ...more });
const fist = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "fist", roll: 0, ...more });
/** Goes into a pose, moves a little in it, and comes back. */
const show = (pose: Pose, mood: Mood, { stay = 1.4, also = {}, over = 0.45, from = {} }: { stay?: number; also?: Pose; over?: number; from?: Pose } = {}): { keys: Key[]; seconds: number } => ({
  keys: [{ at: 0, pose: from }, { at: 0.2 + over, mood, over, pose }, { at: 0.2 + over + stay * 0.5, mood, over: 0.4, pose: { ...pose, ...also } }, { at: 0.2 + over + stay, mood, over: 0.4, pose }, { at: 0.8 + over + stay, over: 0.5, pose: {} }],
  seconds: 1.1 + over + stay,
});
const ON_HIPS = arms(on("left", "leftHip", [2, 0, -4]), on("right", "rightHip", [2, 0, -4]));
/** Knees and elbows of somebody who shivers. */
const COLD: Pose = { ...arms(on("left", "rightArm", [-2, 6, 4]), on("right", "leftArm", [-2, -4, 0])), ...legs(leg(16, 28, 0, 1)), head: { nod: 12 }, torso: { lean: 14 } };
const HEART: Pose = arms(arm(132, 0, 80, { reach: 1, roll: -90, twist: -90, wrist: 60 }));
const CROSSED: Pose = arms(on("left", "chest", [-20, 8, 44], { fingers: [-0.7, 0.7, 0], hand: "fist", palm: [-0.2, -0.2, -0.95] }), on("right", "chest", [-20, 8, 54], { fingers: [-0.7, 0.7, 0], hand: "fist", palm: [-0.2, -0.2, -0.95] }));

export const feelings = tidy({
  wave: { moment: 1, around: 25, motion: {
      keys: [
        { at: 0, mood: "calm", over: 0, pose: {} },
        { at: 0.9, mood: "smile", over: 0.6, pose: wave(-78) },
        { at: 1.2, mood: "smile", over: 0.3, pose: wave(-52) },
        { at: 1.5, mood: "smile", over: 0.3, pose: wave(-92) },
        { at: 1.8, mood: "smile", over: 0.3, pose: wave(-52) },
        { at: 2.1, mood: "smile", over: 0.3, pose: wave(-92) },
        { at: 2.4, mood: "smile", over: 0.3, pose: wave(-70) },
        { at: 3.4, mood: "calm", over: 0.7, pose: {} },
      ],
      seconds: 3.9,
    }, name: ["揮手", "Wave"] },
  touchNose: { moment: 1.2, around: 25, motion: {
      keys: [
        { at: 0, mood: "calm", over: 0, pose: {} },
        { at: 1.1, mood: "doubt", over: 0.8, pose: nose },
        { at: 1.5, mood: "doubt", over: 0.3, pose: { ...nose, head: { nod: 8, tilt: -9 } } },
        { at: 1.9, mood: "doubt", over: 0.3, pose: nose },
        { at: 3.2, mood: "calm", over: 0.7, pose: {} },
      ],
      seconds: 3.8,
    }, name: ["摸鼻子", "Touch nose"] },
  foldArms: { moment: 1.5, around: 25, motion: {
      keys: [
        { at: 0, mood: "calm", over: 0, pose: {} },
        { at: 1.2, mood: "doubt", over: 0.8, pose: folded },
        { at: 2, mood: "doubt", over: 0.6, pose: { ...folded, head: { nod: 5, tilt: -6 } } },
        { at: 3.6, mood: "calm", over: 0.8, pose: {} },
      ],
      seconds: 4.2,
    }, name: ["抱胸", "Fold arms"] },
  walkInAndWave: { moment: 3.6, around: 25, motion: {
      keys: [
        { at: 0, loop: "walk", pose: { facing: 70 } },
        { at: 3, over: 0.5, pose: { facing: 0 } },
        { at: 3.6, mood: "smile", over: 0.55, pose: wave(-78) },
        { at: 3.9, mood: "smile", over: 0.3, pose: wave(-52) },
        { at: 4.2, mood: "smile", over: 0.3, pose: wave(-92) },
        { at: 4.5, mood: "smile", over: 0.3, pose: wave(-70) },
        { at: 5.4, mood: "calm", over: 0.6, pose: {} },
      ],
      seconds: 6,
    }, name: ["走進來揮手", "Walk in, wave"] },
  thinking: {
    moment: 0, around: 25, name: ["摸下巴想", "Thinking"],
    motion: { keys: evenly(4, 3.2, (p) => ({ left: on("left", "chin", [2 + swing(p * 2) * 2, -4, 2]), right: on("right", "leftArm", [-8, -14, -4]), head: { nod: 2 + swing(p) * 4, tilt: 6 + swing(p, 0.25) * 4, turn: swing(p) * 8 } }), "doubt"), loop: true, seconds: 3.2, speed: 0 },
  },
  idea: {
    moment: 1.1, around: 20, name: ["想到了！", "Got it!"],
    motion: {
      keys: [
        { at: 0, mood: "doubt", pose: { left: on("left", "chin", [2, -4, 2]), head: { nod: 6, tilt: 6 } } }, { at: 0.5, mood: "doubt", over: 0.3, pose: { left: on("left", "chin", [2, -4, 2]), head: { nod: 8, tilt: -4 } } },
        { at: 0.85, mood: "surprised", ease: "out", over: 0.25, pose: { left: arm(110, 0, 74, { hand: "point", reach: 0.3, twist: -86 }), ...legs(leg(0, 0, -24)), head: { nod: -10 }, torso: { lean: -4 } } },
        { at: 1.2, mood: "smile", over: 0.25, pose: { left: arm(104, 0, 78, { hand: "point", reach: 0.3, twist: -86 }), head: { nod: -4, tilt: 4 } } }, { at: 2.4, mood: "smile", over: 0.5, pose: {} },
      ],
      seconds: 2.7,
    },
  },
  cheerLoop: {
    moment: 0.2, around: 15, name: ["歡呼", "Cheer"],
    motion: { keys: evenly(4, 0.8, (_, i) => (i % 2 ? { ...arms(fist(148, 0, 14, { reach: 0.7 })), ...legs(leg(4, 10, -34, 5)), head: { nod: -12 }, lift: 0.22, torso: { lean: -4 } } : { ...arms(fist(116, 0, 70, { reach: 0.5, twist: -80 })), ...legs(leg(26, 42, 0, 6)), head: { nod: -4 }, torso: { lean: 8 } }), "smile"), loop: true, seconds: 0.8, speed: 0 },
  },
  clap: {
    moment: 0, around: -25, name: ["拍手", "Clap"],
    motion: { keys: evenly(4, 0.7, (_, i) => (i % 2 ? { ...arms(open(38, 66, 88, { roll: 0 })), head: { tilt: 3 } } : { ...palms(4, 40), head: { nod: 4, tilt: -3 } }), "smile"), loop: true, seconds: 0.7, speed: 0 },
  },
  laugh: {
    moment: 0.15, around: -30, name: ["笑到彎腰", "Laugh out loud"],
    motion: { keys: evenly(6, 0.9, (p, i) => ({ left: on("left", "belly", [0, 0, 4]), right: on("right", "belly", [-2, -4, 6]), ...legs(leg(16 + (i % 2) * 6, 26 + (i % 2) * 10, 0, 5)), head: { nod: -6 + swing(p) * 8 }, torso: { lean: 22 + (i % 2) * 7 } }), "smile"), loop: true, seconds: 0.9, speed: 0 },
  },
  cry: {
    moment: 0, around: 25, name: ["擦眼淚", "Wipe the tears"],
    motion: { keys: evenly(4, 1.2, (p) => ({ left: on("left", "eyes", [12 + swing(p) * 6, -12, 6], { fingers: [-0.8, 0.5, -0.1], hand: "fist" }), right: arm(8, 30, 10), head: { nod: 14, tilt: swing(p) * 3 }, torso: { lean: 10 + swing(p * 2) * 2 } }), "sad"), loop: true, seconds: 1.2, speed: 0 },
  },
  angryStomp: {
    moment: 0, around: -35, name: ["生氣跺腳", "Stomp"],
    motion: { keys: evenly(4, 0.8, (_, i) => { const up = i === 0 || i === 2; const [a, b] = [leg(56, 78, 0, 4), leg(0, 4, 0, 4)]; return { ...arms(fist(24 + (up ? 12 : 0), -20, 30)), leftLeg: i === 0 ? a : b, rightLeg: i === 2 ? a : b, head: { nod: up ? 2 : 14 }, torso: { lean: up ? 0 : 12 } }; }, "angry"), loop: true, seconds: 0.8, speed: 0 },
  },
  shrug: { moment: 1, around: 15, name: ["聳肩攤手", "Shrug"], motion: show({ ...arms(open(30, 26, 104, { roll: -90, wrist: -40 })), head: { nod: -2, tilt: 14 }, torso: { side: 2 } }, "doubt", { also: { ...arms(open(38, 26, 98, { roll: -90, wrist: -40 })), head: { nod: -4, tilt: -10 } } }) },
  facepalm: { moment: 1.2, around: 25, name: ["摀臉", "Facepalm"], motion: show({ left: on("left", "eyes", [4, 0, 5]), head: { nod: 20 }, torso: { lean: 8 } }, "sad", { also: { head: { nod: 22, turn: 12 }, torso: { lean: 10 } } }) },
  shakeHead: {
    moment: 0.25, around: 15, name: ["搖頭說不", "Shake the head"],
    motion: { keys: evenly(4, 1, (p) => ({ head: { nod: 4, turn: swing(p, 0.25) * 32 }, torso: { turn: swing(p, 0.2) * -3 } }), "doubt"), loop: true, seconds: 1, speed: 0 },
  },
  no: { moment: 1, around: 0, name: ["雙手打叉", "No way"], motion: show(CROSSED, "angry", { also: { ...CROSSED, head: { nod: 6 }, torso: { lean: 6 } }, over: 0.3 }) },
  stopHand: { moment: 0.9, around: -30, name: ["伸手擋住（停）", "Stop"], motion: show({ left: open(88, 76, 4, { roll: 90, wrist: -68 }), leftLeg: leg(14, 14, 0, 4), rightLeg: leg(-7, 8, -8, 4), head: { nod: 2 }, torso: { lean: 6, turn: -8 } }, "angry", { over: 0.3 }) },
  hush: { moment: 1, around: 25, name: ["噓", "Hush"], motion: show({ left: on("left", "mouth", [3, 2, 9], { fingers: [-0.15, 0.98, 0], hand: "point", palm: [-0.95, -0.1, -0.1] }), head: { nod: 6, tilt: 6 }, torso: { lean: 8 } }, "doubt", { also: { head: { nod: 8, tilt: -5 } } }) },
  bow: {
    moment: 1.1, around: -60, name: ["鞠躬", "Bow"],
    motion: { keys: [{ at: 0, pose: {} }, { at: 0.8, over: 0.6, pose: { ...arms(arm(8, 60, 4)), ...legs(leg(18, 2)), head: { nod: 10 }, torso: { lean: 40 }, whole: { tip: 16 } } }, { at: 1.5, over: 0.2, pose: { ...arms(arm(8, 60, 4)), ...legs(leg(18, 2)), head: { nod: 12 }, torso: { lean: 42 }, whole: { tip: 16 } } }, { at: 2.2, mood: "smile", over: 0.6, pose: {} }], seconds: 2.5 },
  },
  beg: {
    moment: 0, around: -25, name: ["雙手合十拜託", "Please!"],
    motion: { keys: evenly(4, 0.8, (p) => ({ ...palms(12 + swing(p) * 5, 40), ...legs(leg(14 + swing(p) * 4, 22 + swing(p) * 6, 0, 3)), head: { nod: 6 - swing(p) * 6, tilt: 5 }, torso: { lean: 12 + swing(p) * 3 } }), "sad"), loop: true, seconds: 0.8, speed: 0 },
  },
  thumbsUp: { moment: 0.9, around: 20, name: ["比讚", "Thumbs up"], motion: show({ left: arm(54, 60, 74, { hand: "thumb", roll: 0 }), head: { nod: -2, tilt: 6 }, torso: { lean: 3, side: 2 } }, "smile", { also: { left: arm(62, 62, 56, { hand: "thumb", roll: 0 }), head: { nod: 6, tilt: 6 } }, over: 0.35 }) },
  peace: { moment: 0.9, around: 15, name: ["比YA", "Peace"], motion: show({ left: arm(48, 16, 126, { hand: "peace", roll: -86 }), right: on("right", "rightHip"), head: { tilt: 12 }, torso: { side: 4 } }, "smile", { also: { head: { nod: -4, tilt: -8 }, torso: { side: -2 } }, over: 0.35 }) },
  heart: { moment: 1.1, around: 0, name: ["比愛心", "Heart"], motion: show({ ...HEART, head: { tilt: 6 } }, "smile", { also: { ...HEART, head: { tilt: -6 }, torso: { side: 4 } } }) },
  handsOnHips: { moment: 1, around: 15, name: ["插腰", "Hands on hips"], motion: show({ ...ON_HIPS, ...legs(leg(0, 2, 0, 9)), head: { nod: -4 }, torso: { lean: -3 } }, "smile", { also: { ...ON_HIPS, ...legs(leg(0, 2, 0, 9)), head: { nod: -2, tilt: 8 }, torso: { lean: -3 } } }) },
  lookAround: {
    moment: 0.7, around: 0, name: ["四處張望", "Look around"],
    motion: { keys: ([[0, 0], [0.5, 40], [1.1, 46], [1.6, 0], [2.1, -40], [2.7, -46]] as const).map(([at, turn]): Key => ({ at, mood: "doubt", pose: { left: turn > 0 ? on("left", "eyes", [18, 12, 12], { fingers: [-0.9, 0.3, 0.1], palm: [0, -0.9, -0.3] }) : arm(12, 20, 14), right: turn < 0 ? on("right", "eyes", [18, 12, 12], { fingers: [-0.9, 0.3, 0.1], palm: [0, -0.9, -0.3] }) : arm(12, 20, 14), head: { turn }, torso: { lean: turn ? 6 : 0, turn: turn * 0.35 } } })), loop: true, seconds: 3.2, speed: 0 },
  },
  headache: {
    moment: 0, around: 15, name: ["抱頭煩惱", "Head in the hands"],
    motion: { keys: evenly(4, 1.6, (p) => ({ ...arms(on("left", "leftEar", [2, 18, 4], { fingers: [-0.3, 0.9, 0.1], palm: [-1, 0, 0] }), on("right", "rightEar", [2, 18, 4], { fingers: [-0.3, 0.9, 0.1], palm: [-1, 0, 0] })), ...legs(leg(8, 14, 0, 4)), head: { nod: 14, turn: swing(p) * 14 }, torso: { lean: 14, side: swing(p, 0.1) * 4 } }), "sad"), loop: true, seconds: 1.6, speed: 0 },
  },
  shiver: {
    moment: 0, around: 15, name: ["冷到發抖", "Shiver"],
    motion: { keys: evenly(8, 0.64, (_, i) => ({ ...COLD, ...legs(leg(16 + (i % 2) * 2, 28 + (i % 2) * 4, 0, 1)), head: { nod: 12, turn: i % 2 ? 2.5 : -2.5 }, torso: { lean: 14, side: i % 2 ? 1.4 : -1.4 } }), "sad"), loop: true, seconds: 0.64, speed: 0 },
  },
  hot: {
    moment: 0.1, around: 20, name: ["熱到搧風", "Too hot"],
    motion: { keys: evenly(8, 1.2, (p, i) => ({ left: open(50, 50, 108 + (i % 2) * 18, { roll: 90, wrist: i % 2 ? 40 : -20 }), right: arm(14, 10, 14), ...legs(leg(4, 10, 0, 6)), head: { nod: -10, tilt: 8, turn: 6 }, torso: { lean: -5, side: swing(p) * 2 } }), "sad"), loop: true, seconds: 1.2, speed: 0 },
  },
  faint: {
    moment: 1.05, around: -60, name: ["昏倒", "Faint"],
    motion: {
      keys: [
        { at: 0, mood: "doubt", pose: { left: on("left", "eyes", [2, 18, 4]), head: { nod: -10, tilt: 8 }, torso: { side: 3 } } },
        { at: 0.6, mood: "sleep", over: 0.5, pose: { left: on("left", "eyes", [2, 18, 4]), ...legs(leg(2, 10)), head: { nod: -18, tilt: -8 }, torso: { lean: -8, side: -3 } } },
        { at: 1.1, mood: "sleep", over: 0.42, pass: true, pose: { ...arms(arm(60, 20, 20)), leftLeg: leg(20, 34, -6), rightLeg: leg(10, 26, -6), head: { nod: 6 }, whole: { rest: 0.4, tip: -46 } } },
        { at: 1.5, mood: "sleep", ease: "in", pose: { left: arm(80, 0, 14), right: arm(100, 0, 40), leftLeg: leg(30, 50, 0, 6), rightLeg: leg(4, 6, -20, 10), head: { nod: 10, tilt: 10 }, whole: { rest: 1, tip: -90 } } },
      ],
      seconds: 2.8,
    },
  },
  whisper: { moment: 1.1, around: -25, name: ["講悄悄話", "Whisper"], motion: show({ left: on("left", "mouth", [16, 0, 6], { fingers: [-0.1, 0.9, 0.35], hand: "open", palm: [-0.9, 0, -0.3] }), head: { tilt: -8, turn: -24 }, torso: { lean: 8, side: -12 } }, "doubt", { also: { left: on("left", "mouth", [16, 0, 6], { fingers: [-0.1, 0.9, 0.35], hand: "open", palm: [-0.9, 0, -0.3] }), head: { nod: 6, tilt: -6, turn: -24 }, torso: { lean: 9, side: -13 } }, stay: 1.8 }) },
  callOver: {
    moment: 0, around: -30, name: ["招手叫人過來", "Come here"],
    motion: { keys: evenly(4, 0.8, (p) => ({ left: open(74 - swing(p) * 4, 72, 34 - swing(p) * 26, { roll: -80, wrist: 20 - swing(p) * 34 }), head: { nod: 2 - swing(p) * 5, tilt: 4 }, torso: { lean: 4 - swing(p) * 3 } }), "smile"), loop: true, seconds: 0.8, speed: 0 },
  },
  pointUp: { moment: 1, around: 20, name: ["指向上方", "Point up"], motion: show({ left: arm(152, 0, 4, { hand: "point", reach: 0.9 }), head: { nod: -18, turn: 14 }, torso: { lean: -4 } }, "surprised", { also: { left: arm(146, 0, 10, { hand: "point", reach: 0.9 }), head: { nod: -14, turn: 0 }, torso: { lean: -3 } } }) },
} satisfies Library);
