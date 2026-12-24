import type { Key } from "../core/motion";
import type { Pose, Wings } from "../core/pose";
import { folded } from "../poses";
import type { Library } from "./entry";
import { arm, arms, evenly, gone, leg, legs, swing, tidy } from "./entry";

const wings = (open: number, flap = 0, raise = 0): { wings: Wings } => ({ wings: { flap, open, raise } });
const FOLDED = wings(0);
const spread = arms(arm(84, -10, 14, { hand: "open" }));
/** Lies in the air, looking where it goes. */
const prone: Pose = { head: { nod: -42 }, leftLeg: leg(-6, 8, -50, 3), rightLeg: leg(-14, 18, -50, 3), torso: { lean: -6 }, whole: { tip: 78 } };
const hanging: Pose = { leftLeg: leg(6, 16, -34), rightLeg: leg(20, 46, -30) };
/** Head first, as thin as can be. */
const STREAM: Pose = { ...arms(arm(8, -30, 4)), ...legs(leg(-4, 4, -50)), head: { nod: -26 } };
const load: Pose = { ...arms(arm(46, -60, 16)), ...legs(leg(58, 92)), head: { nod: -8 }, torso: { lean: 32 } };
/** Up, down through the air, and up again with the wing half folded. */
const beats = (seconds: number, pose: (up: number, i: number) => Pose, size = 1): Key[] =>
  ([[0, 1, -52, 24], [0.2, 1, -14, 20], [0.45, 1, 48, 6], [0.62, 0.82, 34, 4], [0.82, 0.72, -20, 26]] as const).map(([at, open, flap, raise], i) => ({
    at: Math.round(at * seconds * 1000) / 1000, mood: "smile", pose: { ...pose([0, 0.35, 1, 0.8, 0.3][i]!, i), ...wings(open, flap * size, raise) },
  }));

export const sky = tidy({
  wingsOpen: {
    moment: 1.1, around: 20, name: ["翅膀張開", "Open the wings"],
    motion: {
      keys: [
        { at: 0, pose: FOLDED },
        { at: 0.5, over: 0.4, pose: { ...arms(arm(26, 70, 60)), ...legs(leg(20, 32)), head: { nod: 16 }, torso: { lean: 18 }, ...wings(0, 8) } },
        { at: 0.95, mood: "smile", over: 0.4, pass: true, pose: { ...arms(arm(66, -24, 14, { hand: "open" })), ...legs(leg(0, 0, -14)), head: { nod: -14 }, torso: { lean: -10 }, ...wings(1, -26, 34) } },
        { at: 1.3, mood: "smile", pose: { ...arms(arm(58, -14, 16, { hand: "open" })), head: { nod: -10 }, torso: { lean: -7 }, ...wings(1, -6, 20) } },
        { at: 2.1, mood: "smile", over: 0.8, pose: { ...arms(arm(44, -8, 16, { hand: "open" })), head: { nod: -6 }, torso: { lean: -4 }, ...wings(1, -10, 24) } },
      ],
      seconds: 2.6,
    },
  },
  wingsFold: {
    moment: 0.75, around: 20, name: ["翅膀收起", "Fold the wings"],
    motion: {
      keys: [
        { at: 0, mood: "smile", pose: { ...arms(arm(44, -8, 16, { hand: "open" })), head: { nod: -6 }, torso: { lean: -4 }, ...wings(1, -10, 24) } },
        { at: 0.45, mood: "smile", over: 0.35, pose: { ...arms(arm(54, -14, 16, { hand: "open" })), head: { nod: -12 }, torso: { lean: -8 }, ...wings(1, -30, 36) } },
        { at: 1.15, over: 0.6, pose: { ...arms(arm(12, 40, 16)), ...legs(leg(10, 16)), head: { nod: 10 }, torso: { lean: 8 }, ...wings(0, 10, -4) } },
        { at: 1.6, over: 0.4, pose: FOLDED },
      ],
      seconds: 2,
    },
  },
  takeOff: {
    moment: 1.5, around: -40, name: ["蹲下拍翅起飛", "Take off"],
    motion: {
      keys: [
        { at: 0, pose: FOLDED },
        { at: 0.6, over: 0.5, pose: { ...arms(arm(40, -20, 16)), ...legs(leg(10, 16)), head: { nod: -8 }, ...wings(1, -20, 30) } },
        { at: 1.05, over: 0.4, pass: true, pose: { ...load, ...wings(1, -56, 44) } },
        { at: 1.28, mood: "smile", pass: true, pose: { ...arms(arm(60, -20, 12, { hand: "open" })), ...legs(leg(-4, 4, -36)), head: { nod: -14 }, ...wings(1, 40, 6) } },
        { at: 1.5, mood: "smile", pass: true, pose: { ...spread, ...hanging, fly: 0.15, head: { nod: -14 }, ...wings(0.8, -16, 28) } },
        { at: 1.72, mood: "smile", pass: true, pose: { ...spread, ...hanging, fly: 0.19, ...wings(1, -52, 26) } },
        { at: 1.98, mood: "smile", pass: true, pose: { ...spread, ...hanging, fly: 0.3, ...wings(1, 48, 6) } },
        { at: 2.2, mood: "smile", pass: true, pose: { ...spread, ...hanging, fly: 0.35, ...wings(0.75, -16, 28) } },
        { at: 2.42, mood: "smile", pass: true, pose: { ...spread, ...hanging, fly: 0.35, ...wings(1, -50, 24) } },
        { at: 2.72, mood: "smile", pose: { ...spread, ...hanging, fly: 0.4, ...wings(1, 40, 6) } },
      ],
      seconds: 2.8,
    },
  },
  hoverWings: {
    moment: 0, around: 25, name: ["拍翅停在空中", "Hover"],
    motion: {
      keys: beats(0.9, (up, i) => ({ ...arms(arm(62 - up * 10, 10, 20, { hand: "open" })), leftLeg: leg(8, 20 + up * 8, -34), rightLeg: leg(22, 52 + up * 10, -30), fly: 0.23 + up * 0.05, head: { nod: 4 - i }, whole: { tip: 6 } })),
      loop: true,
      seconds: 0.9,
      speed: 0,
    },
  },
  flyWings: {
    moment: 0, around: -50, name: ["拍翅往前飛", "Fly"],
    motion: {
      keys: beats(1.1, (up) => ({ ...prone, ...arms(arm(20, -40, 8, { hand: "open" })), fly: 0.23 + up * 0.055, whole: { tip: 78 - up * 5 } })),
      loop: true,
      seconds: 1.1,
      speed: 5,
    },
  },
  glideWings: {
    moment: 0.8, around: -40, name: ["張開翅膀滑翔", "Glide"],
    motion: {
      keys: [0, 1, 2, 3].map((i): Key => {
        const sway = [0, 1, 0, -1][i]!;
        return { at: i * 0.8, mood: "smile", pose: { ...prone, ...arms(arm(18, -40, 8)), fly: 0.26 + [0, 0.03, 0.045, 0.02][i]!, go: { left: sway * 0.5 }, head: { nod: -42, tilt: 0 - sway * 6 }, whole: { side: sway * 14, tip: 82 }, ...wings(1, [-6, -2, -8, -2][i], 14) } };
      }),
      loop: true,
      seconds: 3.2,
      speed: 6,
    },
  },
  glideArms: {
    moment: 0.8, around: -40, name: ["雙手張開滑行", "Glide on open arms"],
    motion: {
      keys: [0, 1, 2, 3].map((i): Key => {
        const sway = [0, 1, 0, -1][i]!;
        return { at: i * 0.8, mood: "smile", pose: { ...prone, left: arm(90 - sway * 8, 4, 6, { hand: "open" }), right: arm(90 + sway * 8, 4, 6, { hand: "open" }), fly: 0.26 + [0, 0.03, 0.045, 0.02][i]!, head: { nod: -42, tilt: 0 - sway * 6 }, whole: { side: sway * 16, tip: 82 } } };
      }),
      loop: true,
      seconds: 3.2,
      speed: 6,
    },
  },
  landWings: {
    moment: 1.15, around: -45, name: ["收翅降落", "Land and fold"],
    motion: {
      keys: [
        { at: 0, mood: "smile", pose: { ...prone, ...arms(arm(30, -40, 8)), fly: 0.42, ...wings(1, -10, 14) } },
        { at: 0.55, mood: "smile", over: 0.55, pass: true, pose: gone(2.6, { ...spread, ...hanging, fly: 0.32, head: { nod: -10 }, whole: { tip: 34 }, ...wings(1, -30, 26) }) },
        // Leans back and beats against the air.
        { at: 0.85, pass: true, pose: gone(3.6, { ...spread, leftLeg: leg(34, 30, 6), rightLeg: leg(18, 44, -10), fly: 0.22, whole: { tip: -12 }, ...wings(1, 46, 20) }) },
        { at: 1.1, pass: true, pose: gone(4.1, { ...spread, leftLeg: leg(24, 26, 0), rightLeg: leg(8, 40, -20), fly: 0.13, whole: { tip: -10 }, ...wings(1, -44, 34) }) },
        { at: 1.35, pass: true, pose: gone(4.4, { ...arms(arm(66, 10, 16, { hand: "open" })), ...legs(leg(16, 16, -16), leg(4, 14, -20)), fly: 0.03, whole: { tip: -4 }, ...wings(1, 36, 26) }) },
        { at: 1.6, pose: gone(4.5, { ...arms(arm(52, 30, 20, { hand: "open" })), ...legs(leg(46, 74), leg(38, 70)), torso: { lean: 20 }, ...wings(0.8, -10, 26) }) },
        { at: 2.2, mood: "smile", over: 0.5, pose: gone(4.5, { ...arms(arm(20, 10, 14)), ...wings(0.5, -20, 20) }) },
        { at: 2.75, mood: "smile", over: 0.5, pose: gone(4.5, FOLDED) },
      ],
      seconds: 3.1,
    },
  },
  softLanding: {
    moment: 1.4, around: 25, name: ["慢慢飄下來落地", "Float down"],
    motion: {
      keys: [
        ...[0, 0.6, 1.2, 1.8, 2.4].map((at, i): Key => ({
          at, mood: "smile", pass: true,
          pose: { ...arms(arm(70 - i * 5, 0, 14, { hand: "open" })), leftLeg: leg(4, 10, -36), rightLeg: leg(14 - i * 2, 34 - i * 6, -34), fly: 0.42 - i * 0.097, head: { nod: 8, tilt: i % 2 ? 4 : -4 }, whole: { side: i % 2 ? 4 : -4 }, ...wings(1, i % 2 ? 12 : -30, i % 2 ? 16 : 30) },
        })),
        { at: 2.75, mood: "smile", pass: true, pose: { ...arms(arm(46, 0, 14, { hand: "open" })), ...legs(leg(2, 4, -32)), ...wings(1, -10, 26) } },
        { at: 3.1, mood: "smile", pose: { ...arms(arm(34, 10, 16)), ...legs(leg(20, 34)), torso: { lean: 8 }, ...wings(0.7, -14, 24) } },
        { at: 3.8, mood: "smile", over: 0.6, pose: FOLDED },
      ],
      seconds: 4.2,
    },
  },
  diveWings: {
    moment: 1.15, around: -55, name: ["收翅俯衝", "Dive"],
    motion: {
      keys: [
        { at: 0, mood: "smile", pose: { ...prone, ...arms(arm(20, -40, 8)), fly: 0.5, ...wings(1, -6, 14) } },
        { at: 0.45, mood: "smile", over: 0.4, pass: true, pose: gone(2, { ...prone, ...arms(arm(20, -40, 8)), fly: 0.58, whole: { tip: 70 }, ...wings(1, 40, 20) }) },
        { at: 0.85, pass: true, pose: gone(3.4, { ...STREAM, fly: 0.5, whole: { tip: 122 }, ...wings(0.15, 10, -20) }) },
        { at: 1.3, pass: true, pose: gone(4.6, { ...STREAM, fly: 0.24, whole: { tip: 134 }, ...wings(0.1, 10, -20) }) },
        // Opens them, and up again.
        { at: 1.62, mood: "smile", pass: true, pose: gone(6.2, { ...prone, ...arms(arm(50, -20, 10, { hand: "open" })), fly: 0.13, whole: { tip: 84 }, ...wings(1, -34, 20) }) },
        { at: 2.05, mood: "smile", pass: true, pose: gone(8.6, { ...prone, ...arms(arm(30, -30, 8)), fly: 0.24, whole: { tip: 62 }, ...wings(1, -16, 16) }) },
        { at: 2.6, mood: "smile", pose: gone(11.4, { ...prone, ...arms(arm(20, -40, 8)), fly: 0.42, ...wings(1, -6, 14) }) },
      ],
      seconds: 2.8,
    },
  },
  flyTurn: {
    moment: 1.1, around: -35, name: ["側身轉彎", "Bank and turn"],
    motion: {
      keys: [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4].map((at, i): Key => {
        // Half a circle to its left.
        const a = [0, 8, 40, 90, 140, 172, 180][i]!;
        const bank = [0, 26, 52, 58, 52, 24, 0][i]!;
        const round = (a * Math.PI) / 180;
        const straight = [0, 1.6, 2, 2, 2, 1.6, 0][i]!;
        return { at, mood: "smile", ...(i && i < 6 && { pass: true }), ...(i && { over: 0.4 }), pose: { ...prone, left: arm(60, -10, 8, { hand: "open" }), right: arm(60, -10, 8, { hand: "open" }), facing: a, fly: 0.28, go: { front: straight + Math.sin(round) * 2.6, left: (1 - Math.cos(round)) * 2.6 }, head: { nod: -42, tilt: bank * 0.3 }, whole: { side: bank, tip: 82 }, ...wings(1, -6 - bank * 0.2, 14) } };
      }),
      seconds: 2.5,
    },
  },
  flyLoop: {
    moment: 1.2, around: -65, name: ["空中翻一圈", "Loop the loop"],
    motion: {
      keys: [[0, 80, 0.2, 0, -6], [0.45, 74, 0.2, 2.6, -20], [0.75, 20, 0.3, 3.9, -40], [1.02, -50, 0.5, 4, -30], [1.3, -112, 0.6, 3.1, -20], [1.58, -176, 0.48, 2.2, -10], [1.85, -236, 0.26, 2.4, -20], [2.15, -282, 0.18, 4, -30], [2.65, -280, 0.24, 6.6, -6]].map(([at, tip, fly, front, flap], i): Key => ({
        at: at!, mood: "smile", ...(i && i < 8 && { pass: true }), ...(i && { over: 0.4 }), pose: gone(front!, { ...prone, ...arms(arm(26, -40, 8)), fly: fly!, whole: { tip: tip! }, ...wings(1, flap, 14) }),
      })),
      seconds: 2.8,
    },
  },
  flyHero: {
    moment: 0, around: -50, name: ["單手向前飛", "Fly with one fist"],
    motion: {
      keys: evenly(4, 2, (p) => ({ ...prone, left: arm(172, 30, 2, { hand: "fist", reach: 1 }), right: arm(20, 76, 96, { hand: "fist" }), leftLeg: leg(-4, 6, -50, 3), rightLeg: leg(8, 58 + swing(p) * 6, -50, 3), fly: 0.27 + swing(p) * 0.02, head: { nod: -44, tilt: swing(p, 0.25) * 4 }, whole: { side: swing(p, 0.25) * 8, tip: 80 } }), "smile"),
      loop: true, seconds: 2, speed: 8,
    },
  },
  hoverHero: {
    moment: 0, around: -20, name: ["空中抱胸俯看", "Hover with folded arms"],
    motion: {
      keys: evenly(4, 3, (p) => ({ ...folded, leftLeg: leg(4, 6, -40, 3), rightLeg: leg(16, 40 + swing(p) * 5, -36, 3), fly: 0.3 + swing(p) * 0.022, head: { nod: 20, turn: swing(p, 0.25) * 10 }, torso: { lean: 4 } })),
      loop: true, seconds: 3, speed: 0,
    },
  },
  skydive: {
    moment: 0.2, around: -35, name: ["跳傘自由落體", "Skydive"],
    motion: {
      keys: evenly(6, 1.8, (p, i) => {
        const shake = i % 2 ? 2 : -2;
        return { ...arms(arm(98 + shake, 8, 84, { hand: "open", twist: -82 }), arm(98 - shake, 8, 84, { hand: "open", twist: -82 })), ...legs(leg(4, 56 + shake, -30, 16), leg(4, 56 - shake, -30, 16)), fly: 0.32 + swing(p) * 0.014, head: { nod: -40 }, torso: { lean: -14 }, whole: { side: swing(p, 0.25) * 6, tip: 88 } };
      }, "smile"),
      loop: true, seconds: 1.8, speed: 0,
    },
  },
  parachute: {
    moment: 0, around: 20, name: ["拉開降落傘飄降", "Under a parachute"],
    motion: {
      keys: evenly(4, 3.2, (p) => ({ ...arms(arm(128, 4, 76, { hand: "fist", reach: 0.3 })), leftLeg: leg(16 + swing(p, 0.2) * 8, 26, -26, 4), rightLeg: leg(22 - swing(p, 0.2) * 6, 34, -26, 4), fly: 0.2 + swing(p) * 0.012, head: { nod: 8 }, whole: { side: swing(p) * 7, tip: swing(p, 0.25) * 4 } }), "smile"),
      loop: true, props: [{ is: "parachute", on: "back" }], seconds: 3.2, speed: 0,
    },
  },
  fallFlail: {
    moment: 0.1, around: -50, name: ["往下掉手腳亂揮", "Fall and flail"],
    motion: {
      keys: evenly(8, 1, (p) => ({
        left: arm(110 + swing(p) * 40, 16 + swing(p, 0.25) * 40, 30 + swing(p, 0.4) * 20, { hand: "open" }), right: arm(110 + swing(p, 0.5) * 40, 16 + swing(p, 0.75) * 40, 30 + swing(p, 0.9) * 20, { hand: "open" }),
        leftLeg: leg(50 + swing(p, 0.5) * 34, 60 + swing(p, 0.3) * 30, -20, 6), rightLeg: leg(50 + swing(p) * 34, 60 + swing(p, 0.8) * 30, -20, 6), fly: 0.34 + swing(p, 0.1) * 0.015, head: { nod: 14, turn: swing(p) * 12 }, whole: { side: swing(p, 0.25) * 8, tip: -62 },
      }), "surprised"),
      loop: true, seconds: 1, speed: 0,
    },
  },
  floatSpace: {
    moment: 1.5, around: -25, name: ["太空漂浮", "Float in space"],
    motion: {
      keys: evenly(8, 6, (p) => ({
        left: arm(74 + swing(p) * 14, 26, 40 + swing(p, 0.3) * 14), right: arm(66 + swing(p, 0.4) * 14, 40, 50 + swing(p, 0.7) * 14), leftLeg: leg(26 + swing(p, 0.2) * 8, 50 + swing(p) * 10, -30, 6), rightLeg: leg(12 + swing(p, 0.6) * 10, 36 + swing(p, 0.5) * 12, -30, 8),
        fly: 0.32 + swing(p) * 0.03, head: { nod: -4 + swing(p, 0.3) * 8, tilt: swing(p, 0.1) * 8 }, whole: { side: swing(p, 0.25) * 34, tip: swing(p) * 26 },
      }), "smile"),
      loop: true, seconds: 6, speed: 0,
    },
  },
} satisfies Library);
