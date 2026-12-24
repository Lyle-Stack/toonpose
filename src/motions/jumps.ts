import type { Key } from "../core/motion";
import { cheer, crouch } from "../poses";
import type { Pose } from "../core/pose";
import type { Library } from "./entry";
import { arm, arms, gone, leg, legs, tidy } from "./entry";

// Down, leaving the ground, coming down on it, and giving way.
const ready = { bend: 76, lift: 44, toward: 80 };
const back = { bend: 30, lift: 25, toward: -40 };
const reach = { bend: 40, lift: 70, toward: 40 };
const sink = { bend: 30, hand: "open", lift: 100, toward: 20 } as const;
const balance = { bend: 40, lift: 62, toward: 30 };
const toes = { foot: -30 };
const soft = { bend: 16, lift: 8, toward: 80 };
const landed = { bend: 60, lift: 34, toward: 80 };
/** Down, with the arms behind, and what gives way when it comes back to the ground. */
const LOAD: Pose = { ...arms(arm(46, -60, 14)), ...legs(leg(56, 86)), head: { nod: -8 }, torso: { lean: 30 } };
const LAND: Pose = { ...arms(arm(70, 40, 20, { hand: "open" })), ...legs(leg(46, 68, 0, 5)), torso: { lean: 22 } };


const shock: Pose = { ...arms(arm(78, 40, 118, { hand: "open", roll: -40, twist: -70 })), head: { nod: -6 } };
const runUp = [
  { at: 0, loop: "run" },
  // The last step: one knee goes up, the other leg pushes.
  { at: 1.4, over: 0.14, pass: true, pose: gone(0.15, { left: arm(60, -50, 60), right: arm(110, 70, 60), ...legs(leg(74, 88), leg(-22, 4, -36)), torso: { lean: 4 } }) },
  { at: 1.66, mood: "smile", pass: true, pose: gone(1.6, { ...arms(arm(150, 50, 14, { hand: "open" })), ...legs(leg(30, 62), leg(-12, 70, -20)), fly: 0.14, torso: { lean: -8 }, whole: { tip: -6 } }) },
  { at: 1.94, mood: "smile", pass: true, pose: gone(3.1, { ...arms(arm(110, 82, 8, { hand: "open" })), ...legs(leg(86, 26, 12)), fly: 0.11, torso: { lean: 34 }, whole: { tip: -8 } }) },
] satisfies Key[];

export const jumps = tidy({
  jump: { moment: 1.08, around: 25, motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.4, over: 0.4, pose: { ...crouch, left: back, leftLeg: ready, right: back, rightLeg: ready } },
        { at: 0.8, ease: "in", mood: "smile", over: 0.4, pose: { left: reach, leftLeg: toes, right: reach, rightLeg: toes } },
        { at: 1.08, ease: "out", mood: "smile", over: 0.28, pose: { ...cheer, leftLeg: toes, lift: 0.4, rightLeg: { bend: 40, lift: 15, toward: 80 } } },
        { at: 1.4, ease: "in", mood: "smile", over: 0.32, pose: { left: sink, leftLeg: soft, right: sink, rightLeg: soft } },
        { at: 1.62, ease: "out", over: 0.22, pose: { left: balance, leftLeg: landed, right: balance, rightLeg: landed, torso: { lean: 15 } } },
        { at: 2.14, over: 0.45, pose: {} },
      ],
      seconds: 2.5,
    }, name: ["跳", "Jump"] },
  jumpBack: {
    moment: 0.95, around: -65, name: ["往後跳", "Jump back"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.42, over: 0.36, pose: { ...arms(arm(46, 84, 40)), ...legs(leg(52, 82)), torso: { lean: 30 } } },
        { at: 0.7, over: 0.22, pass: true, pose: gone(-0.25, { ...arms(arm(70, -30, 20)), ...legs(leg(26, 6, -30)), torso: { lean: 6 }, whole: { tip: -8 } }) },
        { at: 0.92, mood: "surprised", pass: true, pose: gone(-1.3, { ...arms(arm(88, 30, 24, { hand: "open" })), ...legs(leg(58, 64)), fly: 0.09, torso: { lean: 18 }, whole: { tip: -6 } }) },
        { at: 1.14, pass: true, pose: gone(-2.35, { ...arms(arm(76, 50, 20, { hand: "open" })), ...legs(leg(18, 14, -16)), torso: { lean: 14 } }) },
        { at: 1.34, pose: gone(-2.5, { ...arms(arm(58, 70, 30, { hand: "open" })), ...legs(leg(56, 84)), torso: { lean: 34 } }) },
        { at: 1.95, over: 0.5, pose: gone(-2.5) },
      ],
      seconds: 2.3,
    },
  },
  startle: {
    moment: 0.75, around: 25, name: ["頓一下被嚇到", "Startled"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.58, over: 0.13, mood: "surprised", pose: { ...arms(arm(20, 60, 70, { hand: "open" })), ...legs(leg(14, 22)), head: { nod: 10 }, torso: { lean: 8 } } },
        { at: 0.72, over: 0.12, ease: "out", mood: "surprised", pose: { ...shock, fly: 0.04, ...legs(leg(4, 10, -30, 8)) } },
        { at: 0.86, over: 0.12, ease: "in", mood: "surprised", pose: { ...shock, ...legs(leg(18, 30)), torso: { lean: -6 } } },
        { at: 1.02, over: 0.14, mood: "surprised", pose: { ...shock, ...legs(leg(8, 12)), torso: { lean: -10 } } },
        ...[1.14, 1.24, 1.34, 1.44].map((at, i): Key => ({ at, mood: "surprised", over: 0.1, pose: { ...shock, ...legs(leg(8, 12)), head: { nod: -6, turn: i % 2 ? -3 : 3 }, torso: { lean: -10, turn: i % 2 ? 2 : -2 } } })),
        // Breathes out.
        { at: 2.3, mood: "calm", over: 0.6, pose: { ...arms(arm(8, 60, 14)), head: { nod: 14 }, torso: { lean: 8 } } },
        { at: 2.9, over: 0.5, pose: {} },
      ],
      seconds: 3.2,
    },
  },
  startleJump: {
    moment: 0.72, around: -45, name: ["嚇到往後彈開", "Scared off"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.5, over: 0.12, mood: "surprised", pass: true, pose: { ...arms(arm(30, 60, 80, { hand: "open" })), ...legs(leg(26, 44)), torso: { lean: 10 } } },
        { at: 0.7, mood: "surprised", pass: true, pose: gone(-0.9, { left: arm(120, 40, 60, { hand: "open" }), right: arm(100, 20, 70, { hand: "open" }), leftLeg: leg(66, 60, 10, 14), rightLeg: leg(30, 70, -10, 14), fly: 0.11, head: { nod: -10 }, torso: { lean: -8 }, whole: { tip: -12 } }) },
        { at: 0.92, mood: "surprised", pass: true, pose: gone(-1.9, { left: arm(96, 50, 60, { hand: "open" }), right: arm(80, 10, 40, { hand: "open" }), leftLeg: leg(44, 26, 10), rightLeg: leg(4, 20, -14), torso: { lean: -4 }, whole: { tip: -10 } }) },
        { at: 1.12, mood: "surprised", pose: gone(-2.15, { left: arm(82, 70, 90, { hand: "open", twist: -60 }), right: arm(74, 40, 100, { hand: "open", twist: -60 }), leftLeg: leg(48, 34, 8), rightLeg: leg(6, 62), head: { turn: 14 }, torso: { lean: -8, turn: -14 } }) },
        ...[1.26, 1.38, 1.5, 1.62].map((at, i): Key => ({ at, mood: "surprised", over: 0.12, pose: gone(-2.15, { left: arm(82, 70, 90 + (i % 2) * 8, { hand: "open", twist: -60 }), right: arm(74, 40, 108 - (i % 2) * 8, { hand: "open", twist: -60 }), leftLeg: leg(48, 34, 8), rightLeg: leg(6, 62), head: { turn: 14 }, torso: { lean: -8 - (i % 2) * 3, turn: -14 } }) })),
        { at: 2.4, over: 0.6, pose: gone(-2.15) },
      ],
      seconds: 2.8,
    },
  },
  longJump: {
    moment: 1.7, around: -75, name: ["助跑跳遠", "Long jump"],
    motion: {
      keys: [
        ...runUp,
        { at: 2.2, pass: true, pose: gone(4.3, { ...arms(arm(80, 88, 10, { hand: "open" })), ...legs(leg(66, 34, 10)), torso: { lean: 38 }, whole: { tip: -14 } }) },
        { at: 2.42, mood: "calm", pose: gone(4.5, { ...arms(arm(66, 86, 20, { hand: "open" })), ...legs(leg(84, 118)), torso: { lean: 42 } }) },
        { at: 2.95, mood: "smile", over: 0.45, pose: gone(4.5, cheer) },
        { at: 3.8, over: 0.5, pose: gone(4.5) },
      ],
      props: [{ by: 2.42, front: 0.05, is: "sandpit" }],
      seconds: 4.1,
    },
  },
  sandLanding: {
    moment: 2.75, around: -65, name: ["跳進沙坑，坐著滑進去", "Slide into the sand"],
    motion: {
      keys: [
        ...runUp,
        { at: 2.18, mood: "surprised", pass: true, pose: gone(4.2, { ...arms(arm(86, 80, 10, { hand: "open" })), ...legs(leg(84, 16, 14)), fly: -0.06, torso: { lean: 20 }, whole: { tip: -10 } }) },
        { at: 2.36, mood: "surprised", pass: true, pose: gone(4.9, { ...arms(arm(54, -50, 10, { hand: "open" })), ...legs(leg(92, 14, 10, 10)), torso: { lean: 6 }, whole: { tip: -8 } }) },
        { at: 2.8, mood: "surprised", pose: gone(5.7, { ...arms(arm(46, -56, 12, { hand: "open" })), ...legs(leg(88, 26, 10, 12)), torso: { lean: 8 }, whole: { tip: -4 } }) },
        { at: 3.35, mood: "smile", over: 0.4, pose: gone(5.7, { ...arms(arm(138, 20, 24, { hand: "open" })), ...legs(leg(88, 26, 10, 14)), head: { nod: -8 } }) },
        ...[3.55, 3.75, 3.95].map((at, i): Key => ({ at, mood: "smile", over: 0.2, pose: gone(5.7, { ...arms(arm(i % 2 ? 138 : 118, 20, 24, { hand: "open" })), ...legs(leg(88, 26, 10, 14)), head: { nod: -8, tilt: i % 2 ? 4 : -4 } }) })),
      ],
      props: [{ by: 2.6, is: "sandpit" }],
      seconds: 4.5,
    },
  },
  jumpJoy: {
    moment: 0.95, around: -25, name: ["開心跳起來", "Jump for joy"],
    motion: {
      keys: [
        { at: 0, mood: "smile", pose: {} },
        { at: 0.45, mood: "smile", over: 0.4, pass: true, pose: LOAD },
        { at: 0.68, mood: "smile", pass: true, pose: { ...arms(arm(120, 30, 20, { hand: "fist" })), ...legs(leg(0, 2, -36)), head: { nod: -10 } } },
        { at: 0.95, mood: "smile", pass: true, pose: { left: arm(150, 0, 14, { hand: "fist", reach: 0.8 }), right: arm(140, 0, 20, { hand: "fist", reach: 0.8 }), leftLeg: leg(-16, 96, -30, 10), rightLeg: leg(-8, 84, -30, 12), fly: 0.17, head: { nod: -12 }, torso: { lean: -8 } } },
        { at: 1.22, mood: "smile", pass: true, pose: { ...arms(arm(120, 20, 20, { hand: "open" })), ...legs(leg(8, 10, -26, 5)) } },
        { at: 1.4, mood: "smile", pose: LAND },
        { at: 1.8, mood: "smile", over: 0.35, pose: arms(arm(142, 0, 14, { hand: "open", reach: 0.8 })) },
        { at: 2.5, mood: "smile", over: 0.5, pose: {} },
      ],
      seconds: 2.8,
    },
  },
  standingLongJump: {
    moment: 0.95, around: -65, name: ["立定跳遠", "Standing long jump"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.35, over: 0.3, pass: true, pose: { ...arms(arm(120, 84, 10, { hand: "open" })), ...legs(leg(0, 0, -20)) } },
        { at: 0.62, over: 0.25, pass: true, pose: { ...arms(arm(52, -60, 8)), ...legs(leg(66, 92)), torso: { lean: 38 } } },
        { at: 0.82, mood: "smile", pass: true, pose: gone(0.4, { ...arms(arm(130, 80, 8, { hand: "open" })), ...legs(leg(-6, 2, -40)), torso: { lean: 6 }, whole: { tip: 22 } }) },
        { at: 1.05, mood: "smile", pass: true, pose: gone(1.6, { ...arms(arm(150, 80, 8, { hand: "open" })), ...legs(leg(50, 80)), fly: 0.12, torso: { lean: 14 }, whole: { tip: 6 } }) },
        { at: 1.28, mood: "smile", pass: true, pose: gone(2.6, { ...arms(arm(90, 86, 8, { hand: "open" })), ...legs(leg(78, 30, 10)), torso: { lean: 32 }, whole: { tip: -10 } }) },
        { at: 1.5, mood: "smile", pose: gone(2.8, { ...arms(arm(80, 88, 10, { hand: "open" })), ...legs(leg(84, 116)), torso: { lean: 40 } }) },
        { at: 2.1, mood: "smile", over: 0.5, pose: gone(2.8) },
      ],
      seconds: 2.5,
    },
  },
  hurdle: {
    moment: 1.62, around: -60, name: ["跨欄", "Hurdle"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.4, over: 0.14, pass: true, pose: gone(0.2, { left: arm(50, -50, 60, { hand: "fist" }), right: arm(90, 80, 30, { hand: "fist" }), leftLeg: leg(82, 92), rightLeg: leg(-22, 4, -36), torso: { lean: 18 } }) },
        { at: 1.62, pass: true, pose: gone(1.3, { left: arm(40, -40, 60, { hand: "fist" }), right: arm(92, 84, 8, { hand: "fist" }), leftLeg: leg(96, 8, 20), rightLeg: leg(-10, 104, -20, 74), fly: 0.13, torso: { lean: 36 } }) },
        { at: 1.84, pass: true, pose: gone(2.5, { left: arm(60, 60, 50, { hand: "fist" }), right: arm(50, -30, 60, { hand: "fist" }), leftLeg: leg(16, 8, -10), rightLeg: leg(60, 104, -10, 40), fly: 0.03, torso: { lean: 24 } }) },
        { at: 2.02, pass: true, pose: gone(2.9, { left: arm(46, 80, 84, { hand: "fist" }), right: arm(44, -60, 90, { hand: "fist" }), leftLeg: leg(-14, 20, -24), rightLeg: leg(60, 86), torso: { lean: 16 } }) },
        { at: 2.2, loop: "run", pose: { go: { front: 2.9 } } },
      ],
      props: [{ by: 1.62, is: "hurdle" }],
      seconds: 3.6,
    },
  },
  leapSplit: {
    moment: 1.68, around: -75, name: ["大跨步飛躍", "Grand leap"],
    motion: {
      keys: [
        { at: 0, loop: "run", mood: "smile" },
        { at: 1.4, mood: "smile", over: 0.14, pass: true, pose: gone(0.2, { ...arms(arm(60, 20, 20, { hand: "open" })), leftLeg: leg(76, 60), rightLeg: leg(-22, 4, -40), torso: { lean: 4 } }) },
        { at: 1.68, mood: "smile", pass: true, pose: gone(1.7, { left: arm(100, 80, 6, { hand: "open" }), right: arm(96, -20, 6, { hand: "open" }), leftLeg: leg(100, 2, -40), rightLeg: leg(-60, 4, -40), fly: 0.2, head: { nod: -10 }, torso: { lean: -16 }, whole: { tip: 12 } }) },
        { at: 1.98, mood: "smile", pass: true, pose: gone(3.3, { ...arms(arm(86, 20, 14, { hand: "open" })), leftLeg: leg(26, 16, -10), rightLeg: leg(-44, 24, -40), torso: { lean: 6 } }) },
        { at: 2.2, mood: "smile", pass: true, pose: gone(3.6, { ...arms(arm(70, 10, 20, { hand: "open" })), leftLeg: leg(20, 52), rightLeg: leg(-10, 60, -20), torso: { lean: 10 } }) },
        { at: 2.6, mood: "smile", pose: gone(3.6, { ...arms(arm(98, 6, 10, { hand: "open" })), head: { nod: -8 } }) },
        { at: 3.2, mood: "smile", over: 0.45, pose: gone(3.6) },
      ],
      seconds: 3.5,
    },
  },
  hopOneLeg: {
    moment: 0.28, around: -40, name: ["單腳跳", "Hop on one leg"],
    motion: {
      keys: ([[0, 26, 42, 0, 50, 0], [0.14, 4, 6, -30, 64, 0.04], [0.28, 6, 10, -34, 78, 0.34], [0.44, 10, 16, -14, 66, 0.02]] as const).map(([at, hip, knee, foot, up, lift]): Key => ({
        at, mood: "smile", pose: { left: arm(up, 10, 30, { hand: "open" }), right: arm(up + 6, 10, 30, { hand: "open" }), leftLeg: leg(20, 104, -10), rightLeg: leg(hip, knee, foot), lift, torso: { lean: 6, side: -5 } },
      })),
      loop: true,
      seconds: 0.58,
      speed: 0,
    },
  },
  jumpDown: {
    moment: 0.9, around: -60, name: ["從高處跳下來", "Jump down"],
    motion: {
      keys: [
        { at: 0, pose: { lift: 0.9 } },
        { at: 0.45, over: 0.4, pass: true, pose: { ...arms(arm(46, -50, 16)), ...legs(leg(54, 84)), lift: 0.9, torso: { lean: 28 } } },
        { at: 0.68, pass: true, pose: gone(0.4, { ...arms(arm(90, 50, 14, { hand: "open" })), ...legs(leg(14, 10, -34)), lift: 1, whole: { tip: 8 } }) },
        { at: 0.9, mood: "surprised", pass: true, pose: gone(1.4, { ...arms(arm(128, 20, 16, { hand: "open" })), leftLeg: leg(50, 60), rightLeg: leg(26, 58, -10), lift: 0.95 }) },
        { at: 1.18, ease: "in", mood: "surprised", pass: true, pose: gone(2, { ...arms(arm(104, 20, 16, { hand: "open" })), ...legs(leg(20, 18, -10, 5)) }) },
        { at: 1.36, pose: gone(2.05, { ...arms(arm(66, 60, 20, { hand: "open" })), ...legs(leg(76, 112, 0, 8)), torso: { lean: 40 } }) },
        { at: 2, mood: "smile", over: 0.5, pose: gone(2.05) },
      ],
      props: [{ by: 0, is: "block", size: 1.5 }],
      seconds: 2.4,
    },
  },
  jumpOnBox: {
    moment: 0.95, around: -60, name: ["跳上箱子", "Box jump"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: LOAD },
        { at: 0.66, pass: true, pose: gone(0.2, { ...arms(arm(120, 70, 14, { hand: "open" })), ...legs(leg(0, 2, -38)), whole: { tip: 8 } }) },
        { at: 0.9, pass: true, pose: gone(0.9, { ...arms(arm(100, 80, 20, { hand: "open" })), ...legs(leg(98, 116)), lift: 0.86, torso: { lean: 24 } }) },
        { at: 1.12, pass: true, pose: gone(1.45, { ...arms(arm(80, 86, 14, { hand: "open" })), ...legs(leg(82, 104)), lift: 0.6, torso: { lean: 34 } }) },
        { at: 1.26, pose: gone(1.45, { ...arms(arm(70, 86, 14, { hand: "open" })), ...legs(leg(84, 116)), lift: 0.6, torso: { lean: 40 } }) },
        { at: 1.85, mood: "smile", over: 0.5, pose: gone(1.45, { lift: 0.6 }) },
      ],
      props: [{ by: 1.9, is: "block" }],
      seconds: 2.4,
    },
  },
  tuckJump: {
    moment: 0.95, around: -50, name: ["抱膝跳", "Tuck jump"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: LOAD },
        { at: 0.68, pass: true, pose: { ...arms(arm(120, 60, 14, { hand: "open" })), ...legs(leg(0, 2, -36)) } },
        { at: 0.95, mood: "smile", pass: true, pose: { ...arms(arm(62, 80, 70)), ...legs(leg(114, 128)), fly: 0.18, head: { nod: 10 }, torso: { lean: 16 } } },
        { at: 1.22, mood: "smile", pass: true, pose: { ...arms(arm(80, 40, 20, { hand: "open" })), ...legs(leg(12, 12, -24)) } },
        { at: 1.42, mood: "smile", pose: LAND },
        { at: 1.95, over: 0.45, pose: {} },
      ],
      seconds: 2.3,
    },
  },
  starJump: {
    moment: 0.95, around: -10, name: ["大字跳", "Star jump"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: { ...LOAD, ...arms(arm(50, 80, 60)) } },
        { at: 0.68, mood: "smile", pass: true, pose: { ...arms(arm(80, 20, 20, { hand: "open" })), ...legs(leg(0, 2, -36)) } },
        { at: 0.95, mood: "smile", pass: true, pose: { ...arms(arm(134, 0, 4, { hand: "open" })), ...legs(leg(0, 0, -30, 52)), fly: 0.16, head: { nod: -8 } } },
        { at: 1.22, mood: "smile", pass: true, pose: { ...arms(arm(80, 20, 20, { hand: "open" })), ...legs(leg(10, 12, -24, 8)) } },
        { at: 1.42, mood: "smile", pose: LAND },
        { at: 1.95, mood: "smile", over: 0.45, pose: {} },
      ],
      seconds: 2.3,
    },
  },
  spinJump: {
    moment: 0.9, around: 25, name: ["跳起來轉一圈", "Spin jump"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: { ...LOAD, left: arm(50, 80, 30), right: arm(50, -50, 30), torso: { lean: 24, turn: -34 } } },
        { at: 0.68, mood: "smile", pass: true, pose: { ...arms(arm(76, 40, 60)), ...legs(leg(0, 2, -36)), torso: { turn: 20 }, whole: { spin: 50 } } },
        { at: 0.95, mood: "smile", pass: true, pose: { ...arms(arm(50, 80, 116)), ...legs(leg(0, 6, -36)), fly: 0.17, whole: { spin: 200 } } },
        { at: 1.22, mood: "smile", pass: true, pose: { ...arms(arm(78, 20, 30, { hand: "open" })), ...legs(leg(10, 12, -24, 5)), whole: { spin: 340 } } },
        { at: 1.42, mood: "smile", pose: { ...LAND, whole: { spin: 360 } } },
        { at: 1.95, mood: "smile", over: 0.45, pose: { whole: { spin: 360 } } },
      ],
      seconds: 2.3,
    },
  },
  jumpRope: {
    moment: 0.3, around: -25, name: ["跳繩", "Jump rope"],
    motion: {
      // The rope is over the head at the start of a round, and under the feet in the middle of it.
      keys: ([[0, 10, 18, 0, 0], [0.13, 24, 40, 0, 0], [0.3, 4, 8, -34, 0.26], [0.46, 12, 20, -16, 0.02]] as const).map(([at, hip, knee, foot, lift], i): Key => ({
        at, mood: "smile", pose: { ...arms(arm(26 + (i % 2) * 3, 10, 62, { hand: "fist", roll: 60, twist: -40 })), ...legs(leg(hip, knee, foot)), lift },
      })),
      loop: true,
      props: [{ is: "jumpRope", on: "hands" }],
      seconds: 0.6,
      speed: 0,
    },
  },
  trampoline: {
    moment: 0.66, around: -25, name: ["彈跳床連跳", "Trampoline"],
    motion: {
      keys: [
        { at: 0, mood: "smile", pose: { ...arms(arm(40, 20, 30, { hand: "open" })), ...legs(leg(30, 48)), lift: 0.35 } },
        { at: 0.16, mood: "smile", pose: { ...arms(arm(80, 30, 20, { hand: "open" })), ...legs(leg(2, 2, -20)), lift: 0.4 } },
        { at: 0.42, mood: "smile", pose: { ...arms(arm(130, 0, 14, { hand: "open", reach: 0.7 })), ...legs(leg(0, 4, -30, 18)), fly: 0.3 } },
        { at: 0.66, mood: "smile", pose: { ...arms(arm(142, 0, 14, { hand: "open", reach: 0.8 })), ...legs(leg(20, 30, -20, 34)), fly: 0.36, head: { nod: -8 } } },
        { at: 0.9, mood: "smile", pose: { ...arms(arm(118, 0, 14, { hand: "open", reach: 0.5 })), ...legs(leg(4, 6, -20, 8)), fly: 0.27 } },
        { at: 1.14, mood: "smile", pose: { ...arms(arm(80, 10, 20, { hand: "open" })), ...legs(leg(4, 4, -6)), lift: 0.4 } },
      ],
      loop: true,
      props: [{ by: 0, is: "trampoline" }],
      seconds: 1.3,
      speed: 0,
    },
  },
} satisfies Library);

