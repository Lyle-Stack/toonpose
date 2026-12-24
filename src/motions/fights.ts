import type { Key, Mood } from "../core/motion";
import type { Arm, Pose } from "../core/pose";
import type { Library } from "./entry";
import { GUARD, arm, arms, gone, leg, legs, on, stay, tidy } from "./entry";

const fist = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "fist", roll: 0, ...more });
/** At the ribs, ready to go. */
const AT_SIDE = fist(34, -58, 92, { roll: -80 });
const UP = fist(40, 76, 128);
const { left: LEAD, right: REAR } = GUARD as Required<Pose>;
/** One hit: gets ready, hits without a stop, stays there for a moment, and goes back. */
function hit(at: number, ready: Pose, out: Pose, more: { mood?: Mood; back?: number; from?: Pose; stay?: number } = {}): Key[] {
  const { mood = "angry", from = GUARD, stay = 0.18, back = 0.3 } = more;
  return [{ at: 0, mood, pose: from }, { at: at - 0.12, mood, over: 0.26, pass: true, pose: ready }, { at, ease: "out", mood, pose: out }, { at: at + stay + back, mood, over: back, pose: from }];
}
/** A straight punch with the hand of this side: that shoulder goes along. */
const punch = (side: "left" | "right", lift = 90): Pose => side === "left"
  ? { ...GUARD, left: fist(lift, 54, 2, { roll: 80 }), right: UP, leftLeg: leg(34, 36, 0, 6), rightLeg: leg(-22, 14, -20, 10), head: { nod: 6, turn: 26 }, torso: { lean: 12, turn: -36 } }
  : { ...GUARD, left: UP, right: fist(lift, 62, 2, { roll: 80 }), leftLeg: leg(36, 42, 0, 6), rightLeg: leg(-26, 12, -34, 10), head: { nod: 6, turn: -22 }, torso: { lean: 14, turn: 34 } };
/** On its left leg, the other knee pulled up. */
const chamber: Pose = { left: LEAD, right: UP, leftLeg: leg(4, 14), rightLeg: leg(96, 112, 10), torso: { lean: -4 } };
const kickArms = { left: fist(44, 60, 110), right: fist(40, -20, 60) };
export const fights = tidy({
  horseStance: stay({ ...arms(AT_SIDE), ...legs(leg(56, 88, 0, 50)), torso: { lean: 4 } }, ["馬步", "Horse stance"], -20),
  bowStance: stay({ left: fist(90, 86, 2, { roll: 80 }), right: AT_SIDE, leftLeg: leg(62, 66, 0, 8), rightLeg: leg(-42, 4, 14, 10), torso: { turn: -16 }, head: { turn: 14 } }, ["弓步", "Bow stance"], -55),
  craneStance: stay({ ...arms(arm(118, 6, 56, { hand: "relaxed", reach: 0.3, roll: 60, wrist: 70, twist: -20 })), leftLeg: {}, rightLeg: leg(92, 104, -30), head: { nod: -2 } }, ["金雞獨立", "Crane stance"], -30),
  dropStance: stay({ left: arm(78, 30, 6, { hand: "open" }), right: arm(118, -10, 10, { hand: "relaxed", reach: 0.3, wrist: 60 }), leftLeg: { bend: 2, foot: 0, lift: 76, toward: 6 }, rightLeg: { bend: 138, foot: 0, lift: 106, toward: 46 }, head: { turn: 50 }, torso: { lean: 30, side: 10, turn: 16 } }, ["仆步", "Drop stance"], 0),
  emptyStance: stay({ left: arm(74, 80, 34, { hand: "open", roll: 0 }), right: arm(48, 78, 66, { hand: "open", roll: 0 }), leftLeg: leg(38, 28, -26), rightLeg: leg(44, 80, 0, 14), torso: { turn: -14 }, head: { turn: 14 } }, ["虛步", "Empty stance"], -50),
  fightStance: {
    moment: 0, around: -50, name: ["備戰小跳步", "Ready to fight"],
    motion: {
      keys: [0, 0.18, 0.36, 0.54].map((at, i): Key => ({ at, mood: "angry", pose: { ...GUARD, leftLeg: leg(24 - (i % 2) * 6, 34 - (i % 2) * 20, i % 2 ? -14 : 0, 6), lift: i % 2 ? 0.07 : 0, rightLeg: leg(-14 + (i % 2) * 2, 30 - (i % 2) * 18, -24, 10), left: { ...LEAD, lift: 52 + (i % 2) * 5 }, right: { ...REAR, lift: 34 + (i % 2) * 5 }, torso: { lean: 10, side: i < 2 ? 3 : -3, turn: -24 } } })),
      loop: true, seconds: 0.72, speed: 0,
    },
  },
  salute: {
    moment: 1.2, around: -25, name: ["抱拳行禮", "Fist and palm salute"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        ...([[0.75, 0], [1.35, 24], [2, 0]] as const).map(([at, lean]): Key => ({ at, over: 0.5, pose: { left: on("left", "chest", [2, 8, 34], { fingers: [-0.35, 0.9, 0.1], hand: "open", palm: [-0.9, -0.3, -0.2] }), right: on("right", "chest", [8, 2, 34], { fingers: [-0.9, 0.2, 0.2], hand: "fist", palm: [0, -0.3, -1] }), head: { nod: lean / 2 }, torso: { lean } } })),
        { at: 2.7, over: 0.5, pose: {} },
      ],
      seconds: 3,
    },
  },
  jab: { moment: 0.55, around: -55, name: ["直拳", "Jab"], motion: { keys: hit(0.5, { ...GUARD, torso: { lean: 8, turn: -10 } }, punch("left")), seconds: 1.4 } },
  punchCombo: {
    moment: 0.66, around: -55, name: ["左右連打", "One, two, three"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        ...([[0.4, "left"], [0.66, "right"], [0.92, "left"], [1.18, "right"], [1.44, "left"]] as const).map(([at, side], i): Key => ({ at, mood: "angry", over: 0.2, ...(i < 4 && { pass: true }), pose: punch(side, i > 2 ? 100 : 88) })),
        { at: 1.95, mood: "angry", over: 0.3, pose: GUARD },
      ],
      seconds: 2.3,
    },
  },
  uppercut: {
    moment: 0.66, around: -55, name: ["上鉤拳", "Uppercut"],
    motion: { keys: hit(0.62, { ...GUARD, right: fist(20, 20, 84, { roll: -60 }), ...legs(leg(48, 70, 0, 6), leg(10, 62, -20, 10)), torso: { lean: 26, side: -10, turn: -26 } }, { ...GUARD, left: UP, right: fist(84, 70, 92, { reach: 0.5, roll: -70 }), leftLeg: leg(16, 12, 0, 6), rightLeg: leg(-10, 6, -40, 8), head: { nod: -10 }, torso: { lean: -6, turn: 34 } }, { back: 0.36, stay: 0.25 }), seconds: 1.7 },
  },
  hook: {
    moment: 0.56, around: -45, name: ["勾拳", "Hook"],
    motion: { keys: hit(0.52, { ...GUARD, left: fist(70, 0, 80, { twist: 0 }), torso: { lean: 10, turn: 26 } }, { ...GUARD, left: fist(88, 34, 84, { roll: 40, twist: 0 }), right: UP, leftLeg: leg(20, 30, -20, 6), rightLeg: leg(-16, 20, -10, 10), head: { nod: 6, turn: 26 }, torso: { lean: 12, turn: -44 } }), seconds: 1.5 },
  },
  elbowStrike: {
    moment: 0.56, around: -50, name: ["肘擊", "Elbow"],
    motion: { keys: hit(0.52, { ...GUARD, right: fist(60, -20, 120), torso: { lean: 8, turn: -34 } }, { ...GUARD, left: UP, right: fist(88, 58, 140, { roll: 60, twist: 16 }), leftLeg: leg(40, 46, 0, 6), rightLeg: leg(-24, 12, -30, 8), head: { nod: 6, turn: -24 }, torso: { lean: 14, turn: 42 } }), seconds: 1.5 },
  },
  kneeStrike: {
    moment: 0.6, around: -60, name: ["膝擊", "Knee"],
    motion: { keys: hit(0.56, { ...GUARD, ...arms(fist(92, 80, 40)), rightLeg: leg(-24, 30, -30) }, { ...arms(fist(40, 70, 90)), leftLeg: leg(-6, 4, -30), rightLeg: leg(112, 128, -30), torso: { lean: 10 }, whole: { tip: -8 } }), seconds: 1.6 },
  },
  frontKick: {
    moment: 0.68, around: -65, name: ["前踢", "Front kick"],
    motion: { keys: [{ at: 0, mood: "angry", pose: GUARD }, { at: 0.42, mood: "angry", over: 0.3, pass: true, pose: chamber }, { at: 0.62, ease: "out", mood: "angry", pose: { ...kickArms, leftLeg: leg(12, 8), rightLeg: leg(104, 2, 20), torso: { lean: 4 }, whole: { tip: -14 } } }, { at: 0.98, mood: "angry", over: 0.2, pass: true, pose: chamber }, { at: 1.3, mood: "angry", pose: GUARD }], seconds: 1.7 },
  },
  sideKick: {
    moment: 0.8, around: -20, name: ["側踢", "Side kick"],
    motion: {
      // It kicks to its own left.
      keys: [
        { at: 0, mood: "angry", pose: { ...arms(UP), ...legs(leg(16, 26, 0, 14)), head: { turn: 50 } } },
        { at: 0.5, mood: "angry", over: 0.36, pass: true, pose: { ...arms(UP), leftLeg: leg(84, 124, 0, 30), rightLeg: leg(4, 16), head: { turn: 60 }, torso: { side: -14 } } },
        { at: 0.74, ease: "out", mood: "angry", pose: { left: fist(50, 10, 60), right: fist(50, 70, 110), leftLeg: { bend: 0, foot: 20, lift: 88, toward: 4 }, rightLeg: leg(0, 6, 0, 14), head: { tilt: 14, turn: 66 }, torso: { side: -22 }, whole: { side: -18 } } },
        { at: 1.14, mood: "angry", over: 0.24, pass: true, pose: { ...arms(UP), leftLeg: leg(84, 120, 0, 30), rightLeg: leg(4, 16), head: { turn: 60 }, torso: { side: -12 } } },
        { at: 1.5, mood: "angry", pose: { ...arms(UP), ...legs(leg(16, 26, 0, 14)), head: { turn: 50 } } },
      ],
      seconds: 1.9,
    },
  },
  roundhouse: {
    moment: 0.76, around: -40, name: ["迴旋踢", "Roundhouse kick"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.5, mood: "angry", over: 0.34, pass: true, pose: { left: UP, right: fist(50, 10, 60), facing: 46, leftLeg: leg(4, 16), rightLeg: leg(60, 112, -30, 56), head: { turn: -30 }, torso: { side: 10, turn: -20 } } },
        { at: 0.72, ease: "out", mood: "angry", pose: { left: UP, right: fist(60, -30, 30), facing: 86, leftLeg: leg(0, 6, 0, 12), rightLeg: { bend: 6, foot: -30, lift: 90, toward: 6 }, head: { tilt: -10, turn: -66 }, torso: { side: 16 }, whole: { side: 18 } } },
        { at: 1.1, mood: "angry", over: 0.26, pass: true, pose: { left: UP, right: UP, facing: 56, leftLeg: leg(4, 16), rightLeg: leg(60, 104, -20, 50), head: { turn: -40 } } },
        { at: 1.46, mood: "angry", pose: GUARD },
      ],
      seconds: 1.9,
    },
  },
  axeKick: {
    moment: 0.74, around: -65, name: ["下壓踢", "Axe kick"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.46, mood: "angry", over: 0.32, pass: true, pose: { ...kickArms, leftLeg: leg(4, 10), rightLeg: leg(80, 40, 0), whole: { tip: -4 } } },
        { at: 0.72, mood: "angry", pass: true, pose: { ...kickArms, leftLeg: leg(16, 4, -24), rightLeg: leg(118, 2, 10), torso: { lean: 10 }, whole: { tip: -26 } } },
        { at: 0.94, ease: "in", mood: "angry", pose: { ...arms(fist(40, 40, 80)), leftLeg: leg(-14, 14, -20), rightLeg: leg(36, 20, 0), torso: { lean: 20 } } },
        { at: 1.4, mood: "angry", over: 0.32, pose: GUARD },
      ],
      seconds: 1.8,
    },
  },
  backKick: {
    moment: 0.86, around: -65, name: ["後踢", "Back kick"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.4, mood: "angry", over: 0.28, pass: true, pose: { ...arms(UP), facing: 110, leftLeg: leg(14, 26), rightLeg: leg(-6, 40, -20), head: { turn: 40 }, torso: { lean: 10 } } },
        { at: 0.62, mood: "angry", pass: true, pose: { ...arms(UP), facing: 180, leftLeg: leg(20, 30), rightLeg: leg(70, 116), head: { turn: -50 }, torso: { lean: 26 } } },
        { at: 0.82, ease: "out", mood: "angry", pose: { ...arms(fist(44, 60, 100)), facing: 180, leftLeg: leg(42, 10), rightLeg: leg(-52, 2, 40), head: { nod: -20, turn: -56 }, torso: { lean: 20 }, whole: { tip: 36 } } },
        { at: 1.2, mood: "angry", over: 0.26, pass: true, pose: { ...arms(UP), facing: 230, leftLeg: leg(16, 26), rightLeg: leg(50, 100), head: { turn: 20 }, torso: { lean: 16 } } },
        { at: 1.55, mood: "angry", pose: { ...GUARD, facing: 360 } },
      ],
      seconds: 1.9,
    },
  },
  sweep: {
    moment: 0.85, around: -30, name: ["掃堂腿", "Leg sweep"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.45, mood: "angry", over: 0.36, pass: true, pose: { ...arms(arm(60, 60, 40, { hand: "open" })), leftLeg: { bend: 136, lift: 104, toward: 60 }, rightLeg: { bend: 60, lift: 70, toward: 30 }, torso: { lean: 40 } } },
        ...[45, 90, 135, 180, 225, 270, 315, 360].map((facing, i): Key => ({ at: 0.62 + i * 0.085, ease: "even", mood: "angry", pass: true, pose: { left: arm(70, 80, 10, { hand: "open" }), right: arm(70, 20, 20, { hand: "open" }), facing, leftLeg: { bend: 138, foot: -10, lift: 106, toward: 60 }, rightLeg: { bend: 2, foot: 10, lift: 82, toward: 10 }, torso: { lean: 46, side: 10 } } })),
        { at: 1.36, mood: "angry", pass: true, pose: { ...arms(arm(60, 60, 60)), facing: 360, leftLeg: { bend: 120, lift: 94, toward: 60 }, rightLeg: { bend: 80, lift: 60, toward: 20 }, torso: { lean: 36 } } },
        { at: 1.75, mood: "angry", pose: { ...GUARD, facing: 360 } },
      ],
      seconds: 2,
    },
  },
  flyingKick: {
    moment: 1.68, around: -65, name: ["飛踢", "Flying kick"],
    motion: {
      keys: [
        { at: 0, loop: "run", mood: "angry" },
        { at: 1.4, mood: "angry", over: 0.14, pass: true, pose: gone(0.2, { ...arms(fist(60, 60, 80)), leftLeg: leg(80, 96), rightLeg: leg(-20, 4, -36), torso: { lean: 4 } }) },
        { at: 1.66, mood: "angry", pass: true, pose: gone(1.8, { left: fist(44, -30, 80), right: fist(60, 80, 100), leftLeg: leg(70, 124, -20), rightLeg: leg(100, 2, 20), fly: 0.17, torso: { lean: 10 }, whole: { tip: -18 } }) },
        { at: 1.84, mood: "angry", pass: true, pose: gone(2.9, { left: fist(50, -30, 70), right: fist(60, 70, 90), leftLeg: leg(66, 120, -20), rightLeg: leg(96, 4, 20), fly: 0.13, torso: { lean: 12 }, whole: { tip: -14 } }) },
        { at: 2.06, mood: "angry", pass: true, pose: gone(3.9, { ...arms(arm(70, 20, 40, { hand: "open" })), leftLeg: leg(10, 50, -20), rightLeg: leg(34, 26), torso: { lean: 10 } }) },
        { at: 2.26, mood: "angry", pose: gone(4.1, { ...arms(arm(60, 40, 50, { hand: "open" })), leftLeg: leg(10, 84, -30), rightLeg: leg(66, 84), torso: { lean: 26 } }) },
        { at: 2.75, mood: "angry", over: 0.4, pose: gone(4.1, GUARD) },
      ],
      seconds: 3.1,
    },
  },
  tornadoKick: {
    moment: 1, around: -40, name: ["旋風踢", "Tornado kick"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.36, mood: "angry", over: 0.28, pass: true, pose: { left: arm(70, 0, 30), right: arm(70, 60, 60), facing: 60, leftLeg: leg(30, 50), rightLeg: leg(-10, 40, -20), torso: { lean: 16, turn: 20 } } },
        { at: 0.64, mood: "angry", pass: true, pose: gone(0.5, { ...arms(arm(80, 30, 50)), facing: 170, leftLeg: leg(86, 96), rightLeg: leg(-8, 6, -36), torso: { lean: 6 } }) },
        { at: 0.84, mood: "angry", pass: true, pose: gone(0.9, { ...arms(arm(80, 20, 40)), facing: 280, leftLeg: leg(50, 100, -20), rightLeg: leg(50, 40, -10, 50), fly: 0.13, torso: { side: 8 } }) },
        { at: 1.02, mood: "angry", pass: true, pose: gone(1.2, { left: fist(50, 60, 100), right: fist(70, -20, 30), facing: 400, leftLeg: leg(20, 80, -20), rightLeg: { bend: 6, foot: 10, lift: 92, toward: 30 }, fly: 0.12, torso: { side: 14 }, whole: { side: 10 } }) },
        { at: 1.28, mood: "angry", pass: true, pose: gone(1.4, { ...arms(arm(70, 20, 40, { hand: "open" })), facing: 470, leftLeg: leg(20, 34, 0, 8), rightLeg: leg(30, 30, 0, 30), torso: { lean: 10 } }) },
        { at: 1.7, mood: "angry", pose: gone(1.4, { ...GUARD, facing: 360 }) },
      ],
      seconds: 2.1,
    },
  },
  kick540: {
    moment: 1.04, around: -40, name: ["轉一圈半空中踢", "540 kick"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.4, mood: "angry", over: 0.32, pass: true, pose: { left: arm(70, -10, 30), right: arm(80, 80, 40), facing: 90, leftLeg: leg(50, 80), rightLeg: leg(20, 74, -20), torso: { lean: 30, turn: 20 } } },
        { at: 0.64, mood: "angry", pass: true, pose: gone(0.2, { ...arms(arm(120, 30, 30, { hand: "open" })), facing: 200, leftLeg: leg(-6, 4, -36), rightLeg: leg(76, 60), head: { nod: -8 } }) },
        { at: 0.86, mood: "angry", pass: true, pose: gone(0.5, { ...arms(arm(80, 40, 80)), facing: 350, leftLeg: leg(50, 90, -20, 10), rightLeg: leg(70, 80, -20, 20), fly: 0.2, whole: { side: 24 } }) },
        { at: 1.06, mood: "angry", pass: true, pose: gone(0.8, { left: fist(50, 60, 100), right: fist(80, -20, 20), facing: 480, leftLeg: leg(10, 60, -20), rightLeg: { bend: 4, foot: -20, lift: 100, toward: 40 }, fly: 0.2, whole: { side: 34 } }) },
        { at: 1.3, mood: "angry", pass: true, pose: gone(1, { ...arms(arm(80, 20, 40, { hand: "open" })), facing: 570, leftLeg: leg(50, 70), rightLeg: leg(10, 14, -16), fly: 0.02, whole: { side: 6 } }) },
        { at: 1.5, mood: "angry", pose: gone(1, { ...arms(arm(66, 40, 50, { hand: "open" })), facing: 590, ...legs(leg(50, 76, 0, 10)), torso: { lean: 26 } }) },
        { at: 2.05, mood: "angry", over: 0.45, pose: gone(1, { ...GUARD, facing: 720 }) },
      ],
      seconds: 2.4,
    },
  },
  block: {
    moment: 0.55, around: -45, name: ["格擋", "Block"],
    motion: { keys: hit(0.48, { ...GUARD, left: fist(30, 60, 60) }, { ...GUARD, left: fist(100, 72, 100, { reach: 0.4, roll: 30, twist: -40 }), right: fist(84, 86, 116, { twist: -30 }), leftLeg: leg(20, 36, 0, 8), rightLeg: leg(-24, 40, -20, 10), head: { nod: 14 }, torso: { lean: 14, turn: -14 } }, { mood: "doubt", stay: 0.5 }), seconds: 1.7 },
  },
  dodge: {
    moment: 0.5, around: -20, name: ["側身閃躲", "Slip aside"],
    motion: { keys: hit(0.42, { ...GUARD, torso: { lean: 10, side: 8, turn: -20 } }, { ...GUARD, leftLeg: leg(20, 34, 0, 14), rightLeg: leg(10, 66, 0, 24), head: { nod: 8, tilt: -12, turn: 20 }, torso: { lean: 16, side: -34, turn: -10 }, whole: { side: -10 } }, { back: 0.4, mood: "surprised", stay: 0.35 }), seconds: 1.6 },
  },
  leanBackDodge: {
    moment: 1.2, around: -75, name: ["後仰閃躲", "Lean back and dodge"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.8, mood: "surprised", over: 0.45, pose: { left: arm(110, -20, 14, { hand: "open" }), right: arm(96, -20, 14, { hand: "open" }), ...legs(leg(-4, 72, 0, 10)), head: { nod: 10 }, torso: { lean: -18 }, whole: { tip: -58 } } },
        ...[1.05, 1.3, 1.55, 1.8].map((at, i): Key => ({ at, ease: "even", mood: "surprised", over: 0.25, ...(i < 3 && { pass: true }), pose: { left: arm(110 + (i % 2) * 14, -20 + i * 12, 14, { hand: "open" }), right: arm(96 + (i % 2) * 10, 16 - i * 12, 14, { hand: "open" }), ...legs(leg(-4, 72 + (i % 2) * 4, 0, 10)), head: { nod: 10, turn: i % 2 ? 14 : -14 }, torso: { lean: -18, side: i % 2 ? 6 : -6 }, whole: { tip: -58 - (i % 2) * 4 } } })),
        { at: 2.5, mood: "calm", over: 0.6, pose: {} },
      ],
      seconds: 2.9,
    },
  },
  taiChi: {
    moment: 0, around: -30, name: ["太極", "Tai chi"],
    motion: {
      keys: ([[0, 74, 60, 40, 60, 24, 12], [1, 60, 46, 64, 80, 34, -6], [2, 40, 60, 74, 46, -4, -18], [3, 58, 80, 60, 60, 8, 0]] as const).map(([at, l, lb, r, rb, turned], i): Key => ({
        at, pose: {
          left: arm(l, 76, lb, { hand: "open", roll: 40, wrist: i % 2 ? 20 : -20 }), right: arm(r, 76, rb, { hand: "open", roll: 40, wrist: i % 2 ? -20 : 20 }),
          leftLeg: leg([46, 38, 24, 34][i]!, [60, 48, 26, 40][i]!, 0, 16), rightLeg: leg([-20, 4, 30, 4][i]!, [12, 40, 66, 44][i]!, 0, 16), head: { turn: turned * 0.6 }, torso: { turn: turned },
        },
      })),
      loop: true, seconds: 4, speed: 0,
    },
  },
  hitReact: {
    moment: 0.42, around: -60, name: ["被打中後退", "Take a hit"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.4, ease: "out", mood: "surprised", over: 0.24, pose: { ...arms(arm(60, 10, 40, { hand: "open" })), leftLeg: leg(20, 14, 10), rightLeg: leg(-16, 26, -20), head: { nod: -34, tilt: 14 }, torso: { lean: -20, turn: 14 } } },
        { at: 0.66, mood: "surprised", over: 0.24, pass: true, pose: gone(-0.5, { ...arms(arm(70, 30, 30, { hand: "open" })), leftLeg: leg(40, 34, 10), rightLeg: leg(-20, 30, -20), head: { nod: -10 }, torso: { lean: -6 } }) },
        { at: 0.9, mood: "sad", pose: gone(-1, { left: arm(40, 70, 60, { hand: "open" }), right: on("right", "chin"), leftLeg: leg(34, 40), rightLeg: leg(-6, 50, -20), head: { nod: 18, tilt: -8 }, torso: { lean: 26 } }) },
        { at: 1.8, mood: "angry", over: 0.5, pose: gone(-1, GUARD) },
      ],
      seconds: 2.2,
    },
  },
  knockdown: {
    moment: 0.75, around: -65, name: ["被打飛倒地", "Knocked down"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: GUARD },
        { at: 0.4, mood: "surprised", over: 0.24, pass: true, pose: { ...arms(arm(60, 40, 30, { hand: "open" })), ...legs(leg(10, 14, -10, 5)), head: { nod: -36 }, torso: { lean: -16 }, whole: { tip: -10 } } },
        { at: 0.68, mood: "surprised", pass: true, pose: gone(-1.2, { ...arms(arm(90, 70, 10, { hand: "open" })), leftLeg: leg(60, 20, -10), rightLeg: leg(44, 34, -10), fly: 0.02, head: { nod: 20 }, torso: { lean: 10 }, whole: { tip: -48 } }) },
        { at: 0.94, mood: "surprised", pass: true, pose: gone(-2.4, { ...arms(arm(90, 30, 10, { hand: "open" })), leftLeg: leg(50, 20, -10), rightLeg: leg(30, 30, -10), head: { nod: 20 }, whole: { rest: 1, tip: -86 } }) },
        { at: 1.2, mood: "sad", pose: gone(-3, { left: arm(80, 0, 20, { hand: "open" }), right: arm(100, 0, 40, { hand: "open" }), leftLeg: leg(4, 6, -20, 10), rightLeg: leg(30, 56, 0, 10), head: { tilt: 14 }, whole: { rest: 1, tip: -90 } }) },
      ],
      seconds: 2.4,
    },
  },
  swordSlash: {
    moment: 0.86, around: -40, name: ["揮劍", "Sword slash"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: { left: arm(40, 40, 60, { hand: "fist" }), right: fist(48, 80, 50), leftLeg: leg(24, 30, 0, 6), rightLeg: leg(-14, 24, -20, 10), torso: { lean: 8 } } },
        { at: 0.5, mood: "angry", over: 0.4, pass: true, pose: { left: arm(70, 60, 30, { hand: "open" }), right: fist(128, -14, 40, { roll: -60 }), leftLeg: leg(30, 24, 0, 6), rightLeg: leg(-10, 50, -10, 12), head: { turn: 10 }, torso: { lean: -6, turn: -34 } } },
        { at: 0.68, mood: "angry", pass: true, pose: { left: arm(60, 0, 30, { hand: "open" }), right: fist(96, 86, 6), leftLeg: leg(50, 60, 0, 6), rightLeg: leg(-26, 14, -30, 10), torso: { lean: 18, turn: 10 } } },
        { at: 0.84, ease: "out", mood: "angry", pose: { left: arm(60, -40, 40, { hand: "open" }), right: fist(48, 126, 14), leftLeg: leg(56, 70, 0, 6), rightLeg: leg(-28, 14, -36, 10), torso: { lean: 28, turn: 34 } } },
        { at: 1.6, mood: "angry", over: 0.45, pose: { left: arm(40, 40, 60, { hand: "fist" }), right: fist(48, 80, 50), leftLeg: leg(24, 30, 0, 6), rightLeg: leg(-14, 24, -20, 10), torso: { lean: 8 } } },
      ],
      props: [{ is: "sword", on: "right" }],
      seconds: 1.9,
    },
  },
  drawBow: {
    moment: 1.2, around: 0, name: ["拉弓射箭", "Draw a bow"],
    motion: {
      keys: [
        { at: 0, pose: { left: fist(50, 30, 10, { twist: -60 }), right: fist(50, 90, 60), ...legs(leg(4, 4, 0, 12)), head: { turn: 40 } } },
        { at: 0.6, over: 0.45, pose: { left: fist(90, 6, 0, { twist: -90 }), right: fist(88, 128, 40), ...legs(leg(4, 4, 0, 14)), head: { turn: 66 } } },
        { at: 1.15, mood: "angry", over: 0.5, pose: { left: fist(90, 0, 0, { twist: -90 }), right: fist(88, 34, 140, { twist: 0 }), ...legs(leg(4, 4, 0, 14)), head: { turn: 72 }, torso: { side: -3 } } },
        { at: 1.72, ease: "out", mood: "angry", over: 0.1, pose: { left: fist(88, 0, 0, { twist: -90 }), right: fist(86, 10, 110, { hand: "open" }), ...legs(leg(4, 4, 0, 14)), head: { turn: 72 }, torso: { side: -5 } } },
        { at: 2.7, mood: "smile", over: 0.5, pose: { left: fist(50, 30, 10, { twist: -60 }), right: arm(14, 30, 20), ...legs(leg(4, 4, 0, 12)), head: { turn: 50 } } },
      ],
      props: [{ is: "bow", on: "left" }, { is: "arrow", path: [{ at: 0.4, on: "right" }, { at: 1.64, on: "right" }, { at: 2.1, left: 4, up: 0.8 }], turn: 90 }],
      seconds: 3,
    },
  },
} satisfies Library);
