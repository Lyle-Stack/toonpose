import type { Pose } from "../core/pose";
import type { Library } from "./entry";
import { GUARD, arm, arms, gone, leg, legs, tidy } from "./entry";

const squat: Pose = { ...arms(arm(80, 88, 10, { hand: "open" })), ...legs(leg(80, 122)), torso: { lean: 40 } };
const ball: Pose = { ...arms(arm(60, 85, 70)), ...legs(leg(112, 138)), head: { nod: 40 }, torso: { lean: 55 } };
const load: Pose = { ...arms(arm(44, -60, 12)), ...legs(leg(52, 84)), torso: { lean: 26 } };
const throwUp: Pose = { ...arms(arm(160, 80, 6, { hand: "open" })), ...legs(leg(4, 2, -36)) };
const tuck: Pose = { ...arms(arm(64, 86, 60)), ...legs(leg(110, 128)), head: { nod: 24 }, torso: { lean: 34 } };
const landing: Pose = { ...arms(arm(76, 60, 16, { hand: "open" })), ...legs(leg(34, 40)), torso: { lean: 16 } };
const deep: Pose = { ...arms(arm(66, 70, 20, { hand: "open" })), ...legs(leg(56, 84)), torso: { lean: 30 } };
const star: Pose = { ...arms(arm(160, 0, 0, { hand: "open", reach: 1, wrist: -50 })), ...legs(leg(0, 0, 0, 44)) };
const turned = (pose: Pose, whole: Pose["whole"], fly?: number): Pose => ({ ...pose, whole, ...(fly === undefined ? {} : { fly }) });

export const rolls = tidy({
  rollForward: {
    moment: 0.95, around: -75, name: ["前滾翻", "Forward roll"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: squat },
        { at: 0.72, pass: true, pose: turned({ ...squat, head: { nod: 45 }, torso: { lean: 70 } }, { tip: 46 }) },
        { at: 0.95, pass: true, pose: turned(ball, { tip: 125 }) },
        { at: 1.17, pass: true, pose: turned(ball, { tip: 215 }) },
        { at: 1.4, pass: true, pose: turned(ball, { tip: 300 }) },
        { at: 1.62, pass: true, pose: turned(squat, { tip: 354 }) },
        { at: 2.05, mood: "smile", pose: turned({}, { tip: 360 }) },
      ],
      seconds: 2.5,
    },
  },
  rollBackward: {
    moment: 1.1, around: -75, name: ["後滾翻", "Backward roll"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: { ...ball, head: { nod: 30 }, torso: { lean: 44 } } },
        { at: 0.7, pass: true, pose: turned(ball, { tip: -50 }) },
        { at: 0.92, pass: true, pose: turned(ball, { tip: -135 }) },
        { at: 1.14, pass: true, pose: turned(ball, { tip: -225 }) },
        { at: 1.38, pass: true, pose: turned({ ...ball, torso: { lean: 60 } }, { tip: -310 }) },
        { at: 1.62, pass: true, pose: turned(squat, { tip: -358 }) },
        { at: 2.05, mood: "smile", pose: turned({}, { tip: -360 }) },
      ],
      seconds: 2.5,
    },
  },
  rollSide: {
    moment: 1.15, around: -20, name: ["側面翻滾", "Roll sideways"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.4, over: 0.36, pass: true, pose: { ...arms(arm(60, 80, 80)), ...legs(leg(84, 118)), torso: { lean: 30 } } },
        { at: 0.75, pass: true, pose: turned({ ...arms(arm(70, 88, 110)), ...legs(leg(60, 96)), head: { nod: 14 }, torso: { lean: 24 } }, { rest: 1, side: 84 }) },
        ...[1, 1.25, 1.5].map((at, i) => ({ at, pass: true, pose: turned({ ...arms(arm(70, 88, 110)), ...legs(leg(56, 92)), head: { nod: 14 }, torso: { lean: 20 } }, { rest: 1, side: 84, spin: -(i + 1) * 120 }) })),
        { at: 1.9, pass: true, pose: turned({ ...arms(arm(60, 80, 60)), ...legs(leg(84, 118)), torso: { lean: 30 } }, { side: 0, spin: -360 }) },
        { at: 2.35, mood: "smile", pose: turned({}, { spin: -360 }) },
      ],
      seconds: 2.7,
    },
  },
  frontflip: {
    moment: 0.95, around: -75, name: ["前空翻", "Front flip"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: load },
        { at: 0.66, pass: true, pose: turned({ ...throwUp, go: { front: 0.2 } }, { tip: 8 }) },
        { at: 0.86, mood: "smile", pass: true, pose: gone(0.75, turned(tuck, { tip: 100 }, 0.19)) },
        { at: 1.02, mood: "smile", pass: true, pose: gone(1.2, turned(tuck, { tip: 200 }, 0.21)) },
        { at: 1.18, mood: "smile", pass: true, pose: gone(1.65, turned(tuck, { tip: 292 }, 0.15)) },
        { at: 1.36, mood: "smile", pass: true, pose: gone(2.1, turned(landing, { tip: 352 })) },
        { at: 1.56, mood: "smile", pose: gone(2.2, turned(deep, { tip: 360 })) },
        { at: 2.05, mood: "smile", over: 0.42, pose: gone(2.2, turned({}, { tip: 360 })) },
      ],
      seconds: 2.4,
    },
  },
  backflip: {
    moment: 0.98, around: -75, name: ["後空翻", "Backflip"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: load },
        { at: 0.66, pass: true, pose: turned(throwUp, { tip: -8 }) },
        { at: 0.86, mood: "smile", pass: true, pose: gone(-0.3, turned(tuck, { tip: -96 }, 0.19)) },
        { at: 1.02, mood: "smile", pass: true, pose: gone(-0.5, turned(tuck, { tip: -196 }, 0.21)) },
        { at: 1.18, mood: "smile", pass: true, pose: gone(-0.7, turned(tuck, { tip: -288 }, 0.15)) },
        { at: 1.36, mood: "smile", pass: true, pose: gone(-0.9, turned(landing, { tip: -350 })) },
        { at: 1.56, mood: "smile", pose: gone(-0.95, turned(deep, { tip: -360 })) },
        { at: 2.05, mood: "smile", over: 0.42, pose: gone(-0.95, turned({}, { tip: -360 })) },
      ],
      seconds: 2.4,
    },
  },
  sideflip: {
    moment: 0.98, around: 0, name: ["側空翻", "Side flip"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: { ...load, torso: { lean: 22, side: 8 } } },
        { at: 0.66, pass: true, pose: gone(0, turned(throwUp, { side: 10 }), 0.2) },
        { at: 0.86, mood: "smile", pass: true, pose: gone(0, turned(tuck, { side: 100 }, 0.19), 0.75) },
        { at: 1.02, mood: "smile", pass: true, pose: gone(0, turned(tuck, { side: 196 }, 0.21), 1.2) },
        { at: 1.18, mood: "smile", pass: true, pose: gone(0, turned(tuck, { side: 290 }, 0.15), 1.65) },
        { at: 1.36, mood: "smile", pass: true, pose: gone(0, turned(landing, { side: 352 }), 2.1) },
        { at: 1.56, mood: "smile", pose: gone(0, turned(deep, { side: 360 }), 2.2) },
        { at: 2.05, mood: "smile", over: 0.42, pose: gone(0, turned({}, { side: 360 }), 2.2) },
      ],
      seconds: 2.4,
    },
  },
  cartwheel: {
    moment: 1.1, around: 0, name: ["側手翻", "Cartwheel"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.5, mood: "smile", over: 0.42, pass: true, pose: { ...star, leftLeg: leg(0, 40, 0, 52), rightLeg: leg(0, 0, 0, 10), torso: { side: 6 } } },
        { at: 0.82, mood: "smile", pass: true, pose: turned(star, { side: 82 }) },
        { at: 1.1, mood: "smile", pass: true, pose: turned(star, { side: 180 }) },
        { at: 1.38, mood: "smile", pass: true, pose: turned(star, { side: 278 }) },
        { at: 1.7, mood: "smile", pass: true, pose: turned({ ...star, rightLeg: leg(0, 30, 0, 44) }, { side: 352 }) },
        { at: 2.2, mood: "smile", pose: turned({}, { side: 360 }) },
      ],
      seconds: 2.5,
    },
  },
  aerial: {
    moment: 1.02, around: 0, name: ["無手側翻", "Aerial"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: { left: arm(110, 20, 20, { hand: "open" }), right: arm(110, 20, 20, { hand: "open" }), leftLeg: leg(20, 60, 0, 48), rightLeg: leg(0, 0, 0, 14), torso: { side: 10 } } },
        { at: 0.7, pass: true, pose: gone(0, turned({ left: arm(40, 60, 60), right: arm(70, 10, 20, { hand: "open" }), leftLeg: leg(0, 8, -20), rightLeg: leg(0, 0, -30, 56), torso: { side: 10 } }, { side: 48 }), 0.15) },
        { at: 0.88, mood: "smile", pass: true, pose: gone(0, turned({ left: arm(56, 40, 70), right: arm(70, 20, 60), leftLeg: leg(0, 6, -30, 50), rightLeg: leg(0, 0, -30, 58) }, { side: 118 }, 0.17), 0.7) },
        { at: 1.04, mood: "smile", pass: true, pose: gone(0, turned({ left: arm(60, 30, 70), right: arm(60, 30, 70), ...legs(leg(0, 4, -30, 58)) }, { side: 196 }, 0.21), 1.15) },
        { at: 1.22, mood: "smile", pass: true, pose: gone(0, turned({ left: arm(80, 20, 30, { hand: "open" }), right: arm(60, 30, 60, { hand: "open" }), leftLeg: leg(0, 6, -30, 56), rightLeg: leg(0, 10, -10, 40) }, { side: 286 }, 0.14), 1.6) },
        { at: 1.42, mood: "smile", pass: true, pose: gone(0, turned({ ...arms(arm(98, 10, 14, { hand: "open" })), leftLeg: leg(0, 0, -20, 40), rightLeg: leg(16, 26, 0, 14) }, { side: 344 }), 1.95) },
        { at: 1.66, mood: "smile", pose: gone(0, turned({ ...arms(arm(98, 0, 10, { hand: "open" })), leftLeg: leg(0, 0, 0, 34), rightLeg: leg(20, 48, 0, 34) }, { side: 360 }), 2) },
        { at: 2.2, mood: "smile", over: 0.45, pose: gone(0, turned({}, { side: 360 }), 2) },
      ],
      seconds: 2.5,
    },
  },
  rollShoulder: {
    moment: 1.7, around: -65, name: ["從高處落地護身滾", "Land and roll"],
    motion: {
      keys: [
        { at: 0, pose: { lift: 0.9 } },
        { at: 0.4, over: 0.35, pass: true, pose: { ...load, lift: 0.9 } },
        { at: 0.62, pass: true, pose: gone(0.5, { ...arms(arm(90, 50, 14, { hand: "open" })), ...legs(leg(20, 14, -34)), lift: 1, whole: { tip: 10 } }) },
        { at: 1.12, pass: true, pose: gone(1.6, { ...arms(arm(90, 70, 20, { hand: "open" })), ...legs(leg(34, 34, -6)), torso: { lean: 16 }, whole: { tip: 14 } }) },
        { at: 1.3, pass: true, pose: gone(1.8, turned({ ...squat, torso: { lean: 34 } }, { tip: 18 })) },
        { at: 1.46, pass: true, pose: gone(1.8, turned({ ...squat, head: { nod: 40, tilt: 20 }, torso: { lean: 60 } }, { side: 8, tip: 56 })) },
        ...[130, 215, 300].map((tip, i) => ({ at: 1.62 + i * 0.18, pass: true, pose: gone(1.8, turned({ ...ball, head: { nod: 40, tilt: 20 } }, { side: 16 - i * 6, tip })) })),
        { at: 2.18, pass: true, pose: gone(1.8, turned({ ...arms(arm(50, 60, 40)), leftLeg: leg(80, 104), rightLeg: leg(30, 80, -20), torso: { lean: 34 } }, { tip: 356 })) },
        { at: 2.6, mood: "smile", pose: gone(1.8, turned({}, { tip: 360 })) },
      ],
      props: [{ by: 0, is: "block", size: 1.5 }],
      seconds: 2.9,
    },
  },
  diveRoll: {
    moment: 1.66, around: -70, name: ["飛撲滾翻", "Dive roll"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.4, over: 0.14, pass: true, pose: gone(0.2, turned({ ...arms(arm(120, 80, 14, { hand: "open" })), leftLeg: leg(10, 30, -20), rightLeg: leg(-16, 8, -40), torso: { lean: 22 } }, { tip: 26 })) },
        { at: 1.66, mood: "smile", pass: true, pose: gone(1.7, turned({ ...arms(arm(160, 80, 6, { hand: "open", reach: 0.7 })), ...legs(leg(-8, 14, -40)), head: { nod: -20 } }, { tip: 84 }, 0.02)) },
        { at: 1.94, pass: true, pose: gone(2.6, turned({ ...arms(arm(130, 84, 40, { hand: "open" })), ...legs(leg(20, 24, -30)), head: { nod: 45 }, torso: { lean: 40 } }, { tip: 120 })) },
        ...[205, 295].map((tip, i) => ({ at: 2.2 + i * 0.22, pass: true, pose: gone(2.7, turned(ball, { tip })) })),
        { at: 2.66, pass: true, pose: gone(2.7, turned(squat, { tip: 354 })) },
        { at: 3.1, mood: "smile", pose: gone(2.7, turned({}, { tip: 360 })) },
      ],
      seconds: 3.4,
    },
  },
  backflipStretched: {
    moment: 0.98, around: -75, name: ["直體後空翻", "Layout backflip"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: load },
        { at: 0.66, pass: true, pose: turned(throwUp, { tip: -10 }) },
        ...([[0.86, -95, 0.23], [1.04, -190, 0.27], [1.22, -285, 0.18]] as const).map(([at, tip, fly], i) => ({ at, mood: "smile", pass: true, pose: gone(-0.4 - i * 0.35, turned({ ...arms(arm(18, 0, 6)), ...legs(leg(-10, 0, -40)), head: { nod: -20 }, torso: { lean: -16 } }, { tip }, fly)) })),
        { at: 1.4, mood: "smile", pass: true, pose: gone(-1.4, turned(landing, { tip: -350 })) },
        { at: 1.6, mood: "smile", pose: gone(-1.45, turned(deep, { tip: -360 })) },
        { at: 2.1, mood: "smile", over: 0.42, pose: gone(-1.45, turned({}, { tip: -360 })) },
      ],
      seconds: 2.4,
    },
  },
  flipTwist: {
    moment: 1.04, around: -60, name: ["空翻加轉體", "Flip with a twist"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: load },
        { at: 0.66, pass: true, pose: turned(throwUp, { spin: 20, tip: -10 }) },
        ...([[0.86, -90, 110, 0.23], [1.04, -185, 210, 0.27], [1.22, -280, 310, 0.18]] as const).map(([at, tip, spin, fly], i) => ({ at, mood: "smile", pass: true, pose: gone(-0.4 - i * 0.35, turned({ ...arms(arm(50, 82, 116)), ...legs(leg(-4, 0, -40)) }, { spin, tip }, fly)) })),
        { at: 1.4, mood: "smile", pass: true, pose: gone(-1.4, turned(landing, { spin: 356, tip: -350 })) },
        { at: 1.6, mood: "smile", pose: gone(-1.45, turned(deep, { spin: 360, tip: -360 })) },
        { at: 2.1, mood: "smile", over: 0.42, pose: gone(-1.45, turned({}, { spin: 360, tip: -360 })) },
      ],
      seconds: 2.4,
    },
  },
  doubleBackflip: {
    moment: 1.1, around: -75, name: ["連兩圈後空翻", "Double backflip"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: load },
        { at: 0.64, pass: true, pose: turned(throwUp, { tip: -10 }) },
        ...([[0.8, -90, 0.24], [0.94, -210, 0.36], [1.08, -335, 0.4], [1.22, -460, 0.36], [1.36, -580, 0.24]] as const).map(([at, tip, fly], i) => ({ at, mood: "smile", pass: true, pose: gone(-0.3 - i * 0.2, turned(tuck, { tip }, fly)) })),
        { at: 1.52, mood: "smile", pass: true, pose: gone(-1.3, turned(landing, { tip: -702 })) },
        { at: 1.7, mood: "smile", pose: gone(-1.35, turned(deep, { tip: -720 })) },
        { at: 2.2, mood: "smile", over: 0.42, pose: gone(-1.35, turned({}, { tip: -720 })) },
      ],
      seconds: 2.6,
    },
  },
  roundOff: {
    moment: 1.5, around: 0, name: ["側翻內轉", "Round-off"],
    motion: {
      // Goes in looking ahead, and comes out looking back.
      keys: [
        { at: 0, loop: "run", pose: { facing: 90 } },
        { at: 1, mood: "smile", over: 0.2, pass: true, pose: gone(0, { ...star, facing: 20, leftLeg: leg(0, 40, 0, 52), rightLeg: leg(0, 0, 0, 10), torso: { side: 8 } }, 0.3) },
        { at: 1.28, mood: "smile", pass: true, pose: gone(0, turned(star, { side: 88 }), 0.4) },
        { at: 1.55, mood: "smile", pass: true, pose: gone(0, turned({ ...star, ...legs(leg(0, 0, -20, 12)) }, { side: 180 }), 0.4) },
        { at: 1.82, mood: "smile", pass: true, pose: gone(0, turned({ ...star, ...legs(leg(30, 6, -10)), facing: -45 }, { side: 280 }, -0.05), 0.7) },
        { at: 2.06, mood: "smile", pass: true, pose: gone(0, turned({ ...arms(arm(140, 40, 10, { hand: "open", reach: 0.5 })), ...legs(leg(24, 30)), facing: -90, torso: { lean: 14 } }, { side: 356 }), 1.2) },
        { at: 2.3, mood: "smile", pass: true, pose: gone(0, turned({ ...arms(arm(146, 20, 8, { hand: "open", reach: 0.7 })), ...legs(leg(0, 2, -36)), facing: -90 }, { side: 360 }, 0.08), 1.5) },
        { at: 2.55, mood: "smile", pose: gone(0, turned({ ...landing, facing: -90 }, { side: 360 }), 1.7) },
        { at: 3.05, mood: "smile", over: 0.42, pose: gone(0, turned({ facing: -90 }, { side: 360 }), 1.7) },
      ],
      seconds: 3.4,
    },
  },
  backHandspring: {
    moment: 1.25, around: -75, name: ["後手翻", "Back handspring"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        // Sits back until it falls.
        { at: 0.5, over: 0.42, pass: true, pose: turned({ ...arms(arm(40, -60, 8)), ...legs(leg(66, 74)), torso: { lean: 24 } }, { tip: -16 }) },
        { at: 0.82, pass: true, pose: gone(-0.4, turned({ ...arms(arm(150, 60, 6, { hand: "open", reach: 0.7 })), ...legs(leg(-8, 10, -40)), head: { nod: -30 }, torso: { lean: -20 } }, { tip: -62 })) },
        { at: 1.06, pass: true, pose: gone(-1.2, turned({ ...arms(arm(172, 40, 4, { hand: "open", reach: 1, wrist: -50 })), ...legs(leg(-24, 30, -40)), head: { nod: -30 }, torso: { lean: -24 } }, { tip: -128 }, -0.02)) },
        { at: 1.3, pass: true, pose: gone(-1.5, turned({ ...arms(arm(172, 40, 4, { hand: "open", reach: 1, wrist: -50 })), ...legs(leg(-6, 8, -40)), head: { nod: -20 }, torso: { lean: -8 } }, { tip: -190 })) },
        { at: 1.56, mood: "smile", pass: true, pose: gone(-1.8, turned({ ...arms(arm(160, 70, 6, { hand: "open", reach: 0.6 })), ...legs(leg(60, 8, -10)), torso: { lean: 20 } }, { tip: -285 }, -0.05)) },
        { at: 1.8, mood: "smile", pass: true, pose: gone(-2.3, turned({ ...arms(arm(130, 60, 10, { hand: "open" })), ...legs(leg(28, 34)), torso: { lean: 20 } }, { tip: -350 })) },
        { at: 2, mood: "smile", pose: gone(-2.4, turned(deep, { tip: -360 })) },
        { at: 2.5, mood: "smile", over: 0.42, pose: gone(-2.4, turned({}, { tip: -360 })) },
      ],
      seconds: 2.9,
    },
  },
  frontHandspring: {
    moment: 1.62, around: -75, name: ["前手翻", "Front handspring"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1, mood: "smile", over: 0.2, pass: true, pose: gone(0.3, { ...arms(arm(150, 70, 6, { hand: "open", reach: 0.8 })), leftLeg: leg(56, 40), rightLeg: leg(-14, 6, -30), torso: { lean: 10 } }) },
        { at: 1.28, mood: "smile", pass: true, pose: gone(0.6, turned({ ...arms(arm(168, 70, 4, { hand: "open", reach: 1, wrist: -50 })), leftLeg: leg(30, 30), rightLeg: leg(-46, 4, -40), head: { nod: -20 }, torso: { lean: 20 } }, { tip: 82 })) },
        { at: 1.5, mood: "smile", pass: true, pose: gone(0.6, turned({ ...arms(arm(172, 60, 4, { hand: "open", reach: 1, wrist: -50 })), leftLeg: leg(4, 6, -40), rightLeg: leg(-30, 6, -40), head: { nod: -30 }, torso: { lean: -10 } }, { tip: 176 })) },
        { at: 1.7, mood: "smile", pass: true, pose: gone(1.3, turned({ ...arms(arm(166, 50, 4, { hand: "open", reach: 0.8 })), ...legs(leg(-26, 14, -30)), head: { nod: -30 }, torso: { lean: -22 } }, { tip: 262 }, 0)) },
        { at: 1.9, mood: "smile", pass: true, pose: gone(2.3, turned({ ...arms(arm(150, 30, 6, { hand: "open", reach: 0.7 })), ...legs(leg(10, 40)), head: { nod: -20 }, torso: { lean: -16 } }, { tip: 336 })) },
        { at: 2.1, mood: "smile", pose: gone(2.4, turned({ ...arms(arm(140, 10, 10, { hand: "open", reach: 0.7 })), ...legs(leg(24, 36)) }, { tip: 360 })) },
        { at: 2.7, mood: "smile", over: 0.45, pose: gone(2.4, turned({}, { tip: 360 })) },
      ],
      seconds: 3,
    },
  },
  butterfly: {
    moment: 1, around: -20, name: ["旋子（身體打橫飛轉）", "Butterfly twist"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: { left: arm(80, 80, 30, { hand: "open" }), right: arm(80, -30, 20, { hand: "open" }), leftLeg: leg(20, 44, 0, 26), rightLeg: leg(10, 20, 0, 34), torso: { lean: 34, side: 10, turn: -30 } } },
        { at: 0.7, pass: true, pose: gone(0, turned({ ...arms(arm(96, 0, 6, { hand: "open" })), facing: 80, leftLeg: leg(10, 24, -10), rightLeg: leg(-30, 4, -40, 40), head: { nod: -20 }, torso: { lean: 26 } }, { tip: 44 }), 0.4) },
        { at: 0.92, mood: "smile", pass: true, pose: gone(0, turned({ ...arms(arm(94, 0, 4, { hand: "open" })), facing: 180, leftLeg: leg(-20, 6, -40, 40), rightLeg: leg(-20, 6, -40, 54), head: { nod: -30 } }, { tip: 80 }, 0.06), 1.1) },
        { at: 1.14, mood: "smile", pass: true, pose: gone(0, turned({ ...arms(arm(94, 0, 4, { hand: "open" })), facing: 290, leftLeg: leg(-20, 6, -40, 50), rightLeg: leg(-10, 10, -30, 40), head: { nod: -30 } }, { tip: 66 }, 0.03), 1.8) },
        { at: 1.38, mood: "smile", pose: gone(0, turned({ ...arms(arm(80, 10, 14, { hand: "open" })), facing: 360, leftLeg: leg(20, 40, 0, 20), rightLeg: leg(30, 44, 0, 14), torso: { lean: 26 } }, { tip: 0 }), 2.2) },
        { at: 2, mood: "smile", over: 0.5, pose: gone(0, { facing: 360 }, 2.2) },
      ],
      seconds: 2.3,
    },
  },
  corkscrew: {
    moment: 1.04, around: -40, name: ["螺旋空翻", "Corkscrew"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, over: 0.4, pass: true, pose: { ...load, left: arm(60, 80, 30), torso: { lean: 26, turn: -36 } } },
        { at: 0.68, pass: true, pose: gone(-0.1, turned({ left: arm(140, 40, 10, { hand: "open", reach: 0.5 }), right: arm(110, 10, 20, { hand: "open" }), leftLeg: leg(4, 4, -36), rightLeg: leg(60, 30, -10) }, { side: 14, spin: 60, tip: -30 }, 0.03), 0.2) },
        ...([[0.88, -110, 170, 0.2, 40], [1.06, -200, 270, 0.23, 34], [1.24, -290, 340, 0.14, 14]] as const).map(([at, tip, spin, fly, side], i) => ({ at, mood: "smile", pass: true, pose: gone(-0.3 - i * 0.2, turned({ left: arm(70, 60, 90), right: arm(80, 40, 80), leftLeg: leg(20 + i * 10, 70 - i * 10, -30), rightLeg: leg(-14, 30, -40, 20) }, { side, spin, tip }, fly), 0.6 + i * 0.4) })),
        { at: 1.44, mood: "smile", pass: true, pose: gone(-0.8, turned({ ...landing, rightLeg: leg(20, 50, 0, 20) }, { spin: 360, tip: -350 }), 1.7) },
        { at: 1.64, mood: "smile", pose: gone(-0.8, turned(deep, { spin: 360, tip: -360 }), 1.8) },
        { at: 2.15, mood: "smile", over: 0.42, pose: gone(-0.8, turned({}, { spin: 360, tip: -360 }), 1.8) },
      ],
      seconds: 2.5,
    },
  },
  kipUp: {
    moment: 1.12, around: -75, name: ["鯉魚打挺", "Kip-up"],
    motion: {
      keys: [
        { at: 0, pose: turned({ ...arms(arm(30, 0, 10, { hand: "open" })) }, { rest: 1, tip: -90 }) },
        // Rolls onto the shoulders, and whips the legs around.
        { at: 0.6, over: 0.5, pass: true, pose: turned({ ...arms(arm(120, 80, 100, { hand: "open" })), ...legs(leg(112, 34, -20)), head: { nod: 40 }, torso: { lean: 34 } }, { rest: 0, tip: -128 }) },
        { at: 0.84, pass: true, pose: gone(0.2, turned({ ...arms(arm(120, 60, 40, { hand: "open" })), ...legs(leg(40, 20, -30)), head: { nod: 10 }, torso: { lean: 0 } }, { tip: -104 }, -0.22)) },
        { at: 1.04, mood: "smile", pass: true, pose: gone(0.7, turned({ ...arms(arm(120, 30, 14, { hand: "open" })), ...legs(leg(-20, 74, -20)), head: { nod: -20 }, torso: { lean: -22 } }, { tip: -52 }, -0.1)) },
        { at: 1.26, mood: "smile", pass: true, pose: gone(1.1, turned({ ...arms(arm(90, 60, 20, { hand: "open" })), ...legs(leg(50, 96, -10)), torso: { lean: 10 } }, { tip: -10 })) },
        { at: 1.44, mood: "smile", pose: gone(1.1, turned(deep, { tip: 0 })) },
        { at: 1.95, mood: "smile", over: 0.42, pose: gone(1.1) },
      ],
      seconds: 2.3,
    },
  },
  dodgeRoll: {
    moment: 0.7, around: -60, name: ["閃避翻滾", "Dodge roll"],
    motion: {
      keys: [
        { at: 0, pose: GUARD },
        { at: 0.26, mood: "surprised", over: 0.22, pass: true, pose: { ...squat, head: { nod: 20 }, torso: { lean: 50 } } },
        { at: 0.44, pass: true, pose: gone(0.4, turned({ ...ball, head: { nod: 45 }, torso: { lean: 66 } }, { side: 10, tip: 64 })) },
        ...[150, 235, 310].map((tip, i) => ({ at: 0.6 + i * 0.15, pass: true, pose: gone(0.6 + i * 0.1, turned(ball, { side: 10 - i * 4, tip })) })),
        { at: 1.1, pose: gone(1, turned({ left: arm(60, 70, 80, { hand: "fist" }), right: arm(40, 40, 60, { hand: "open" }), leftLeg: leg(84, 96), rightLeg: leg(10, 104, -30), head: { nod: -10 }, torso: { lean: 26 } }, { tip: 360 })) },
        { at: 1.6, over: 0.4, pose: gone(1, { ...GUARD, whole: { tip: 360 } }) },
      ],
      seconds: 1.9,
    },
  },
  wallFlip: {
    moment: 1.75, around: -65, name: ["踩牆後空翻", "Wall flip"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.15, over: 0.14, pass: true, pose: gone(0, turned({ ...arms(arm(70, 60, 40)), leftLeg: leg(70, 70), rightLeg: leg(-16, 4, -40) }, { tip: -18 })) },
        { at: 1.36, pass: true, pose: gone(0.3, turned({ ...arms(arm(120, 60, 20, { hand: "open" })), leftLeg: leg(86, 52, 56), rightLeg: leg(20, 60, -10), torso: { lean: 6 } }, { tip: -30 }, 0.08)) },
        { at: 1.54, mood: "smile", pass: true, pose: gone(0.1, turned({ ...arms(arm(140, 50, 20, { hand: "open", reach: 0.4 })), leftLeg: leg(26, 10, 30), rightLeg: leg(74, 90, 10), head: { nod: -20 } }, { tip: -80 }, 0.18)) },
        { at: 1.72, mood: "smile", pass: true, pose: gone(0, turned(tuck, { tip: -180 }, 0.22)) },
        { at: 1.88, mood: "smile", pass: true, pose: gone(-0.5, turned(tuck, { tip: -278 }, 0.15)) },
        { at: 2.06, mood: "smile", pass: true, pose: gone(-0.9, turned(landing, { tip: -348 })) },
        { at: 2.24, mood: "smile", pose: gone(-1, turned(deep, { tip: -360 })) },
        { at: 2.75, mood: "smile", over: 0.42, pose: gone(-1, turned({}, { tip: -360 })) },
      ],
      props: [{ by: 1.5, front: 0.07, is: "wall", on: "leftFoot" }],
      seconds: 3,
    },
  },
  slide: {
    moment: 1.75, around: -65, name: ["滑鏟", "Slide"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.4, over: 0.16, pass: true, pose: gone(0.3, turned({ left: arm(70, 30, 20, { hand: "open" }), right: arm(50, -40, 20, { hand: "open" }), leftLeg: leg(54, 20, 14), rightLeg: leg(14, 70, -10), torso: { lean: 4 } }, { tip: -22 })) },
        { at: 1.62, pass: true, pose: gone(1.5, turned({ left: arm(80, 40, 20, { hand: "open" }), right: arm(46, -50, 10, { hand: "open" }), leftLeg: leg(60, 8, 20), rightLeg: leg(56, 116, -10, 30), head: { nod: 16 }, torso: { lean: 16 } }, { tip: -56 })) },
        { at: 2.05, ease: "out", pose: gone(4, turned({ left: arm(76, 50, 20, { hand: "open" }), right: arm(46, -50, 10, { hand: "open" }), leftLeg: leg(56, 6, 20), rightLeg: leg(60, 122, -10, 30), head: { nod: 16 }, torso: { lean: 18 } }, { tip: -58 })) },
        { at: 2.4, over: 0.3, pass: true, pose: gone(4.8, turned({ ...arms(arm(60, 60, 50)), leftLeg: leg(80, 90), rightLeg: leg(40, 100, -30), torso: { lean: 34 } }, { tip: -4 })) },
        { at: 2.7, mood: "smile", pass: true, pose: gone(5.2, { left: arm(40, -50, 80, { hand: "fist" }), right: arm(40, 80, 80, { hand: "fist" }), leftLeg: leg(20, 40), rightLeg: leg(-10, 40, -24), torso: { lean: 18 } }) },
        { at: 2.95, loop: "run", mood: "smile", pose: { go: { front: 5.2 } } },
      ],
      seconds: 4,
    },
  },
} satisfies Library);
