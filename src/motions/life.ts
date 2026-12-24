import type { Key } from "../core/motion";
import type { Arm, Pose } from "../core/pose";
import type { Library } from "./entry";
import { arm, arms, evenly, leg, legTo, legs, on, phone, sips, stay, swing, tidy } from "./entry";
import { DESK, atDesk } from "./office";
import { walks } from "./walks";

const open = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "open", ...more });
const grip = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "fist", roll: 0, ...more });
/** On its back. `whole.rest` finds out how. */
const LIE: Pose = { ...legs(leg(2, 4, -20, 6)), left: arm(20, 0, 10), whole: { rest: 1, tip: -90 } };
/** Sits on the ground, the legs in front. */
const FLOOR = { ...legs(leg(84, 4, 0, 6)), whole: { tip: -4 } } satisfies Pose;
const walking = walks.walk.motion;
/** Walks with something in its hands. */
const walkWith = (own: Pose): Key[] => walking.keys.map((k) => ({ ...k, pose: { ...k.pose, ...own } }));
/** The middle of the pedals is this far under the hips, in leg lengths. */
const CRANK = { r: 0.16, front: 0.2, up: -0.76 };
const pedal = (p: number) => legTo(CRANK.front + Math.sin(p * 2 * Math.PI) * CRANK.r, CRANK.up + Math.cos(p * 2 * Math.PI) * CRANK.r + 0.06, -8);
/** On the desk, held at its side. */
const BOWL: Arm = { hand: "relaxed", touch: { at: "desk", fingers: [-0.6, 0.1, 0.8], offset: [6, 8, 0], palm: [0, 1, 0] } };
const SELFIE = arm(104, 40, 10, { hand: "relaxed", reach: 0.4, roll: 80 });
const PEACE = arm(40, 30, 128, { hand: "peace", roll: -80 });
const CAMERA = arms(on("left", "eyes", [20, -14, 18], { fingers: [-0.5, 0.8, -0.2], hand: "fist", palm: [-1, 0, 0] }), on("right", "eyes", [20, -14, 18], { fingers: [-0.5, 0.8, -0.2], hand: "fist", palm: [-1, 0, 0] }));
const TIE = { ...arms(arm(46, 96, 14, { hand: "relaxed" })), leftLeg: leg(96, 108, 0, 6), rightLeg: leg(-10, 104, -40, 4), head: { nod: 6 }, torso: { lean: 58 } } satisfies Pose;

export const life = tidy({
  sleepBed: {
    moment: 0, around: -60, name: ["躺著睡覺", "Asleep"],
    motion: { keys: ([[0, 0], [1.8, 1]] as const).map(([at, up]): Key => ({ at, mood: "sleep", pose: { ...LIE, right: on("right", "belly", [0, 2, 4 + up * 3]), rightLeg: leg(24, 40, -10, 8), head: { nod: 4 + up * 2, tilt: 10, turn: -14 } } })), loop: true, seconds: 3.6, speed: 0 },
  },
  wakeStretch: {
    moment: 2.1, around: -50, name: ["起床伸懶腰", "Wake up and stretch"],
    motion: {
      keys: [
        { at: 0, mood: "sleep", pose: { ...LIE, right: arm(20, 0, 10), head: { nod: 4 } } },
        { at: 0.6, mood: "sleep", over: 0.4, pose: { ...LIE, right: arm(24, 20, 20), head: { nod: 14 } } },
        { at: 1.4, mood: "sleep", over: 0.7, pose: { ...FLOOR, ...arms(arm(20, -20, 14)), ...legs(leg(78, 24, 0, 6)), head: { nod: 12, tilt: 6 }, torso: { lean: 10 } } },
        { at: 2, mood: "sleep", over: 0.5, pose: { ...FLOOR, ...arms(grip(160, 0, 24, { reach: 0.8 })), ...legs(leg(78, 24, 0, 6)), head: { nod: -16, tilt: -6 }, torso: { lean: -6 } } },
        { at: 2.6, mood: "sleep", over: 0.5, pose: { ...FLOOR, ...arms(grip(166, 0, 12, { reach: 0.8 })), ...legs(leg(78, 24, 0, 6)), head: { nod: -18, tilt: 6 }, torso: { lean: -8 } } },
        { at: 3.5, mood: "smile", over: 0.6, pose: { ...FLOOR, ...arms(arm(20, 30, 30)), ...legs(leg(78, 24, 0, 6)), torso: { lean: 6 } } },
      ],
      seconds: 3.9,
    },
  },
  yawn: {
    moment: 1.3, around: 20, name: ["打哈欠", "Yawn"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.9, mood: "sleep", over: 0.7, pose: { left: on("left", "mouth", [4, -8, 10]), right: grip(70, -10, 120), head: { nod: -14, tilt: 4 }, torso: { lean: -8 } } },
        { at: 1.7, mood: "sleep", over: 0.6, pose: { left: on("left", "mouth", [4, -8, 10]), right: grip(84, -10, 110), head: { nod: -20, tilt: -4 }, torso: { lean: -11 } } },
        { at: 2.6, over: 0.6, pose: {} },
      ],
      seconds: 3,
    },
  },
  brushTeeth: {
    moment: 0, around: -25, name: ["刷牙", "Brush the teeth"],
    motion: {
      keys: evenly(4, 0.5, (p) => ({ left: on("left", "mouth", [19 + swing(p) * 6, -1, 7], { fingers: [-0.1, 0.5, -0.9], hand: "fist", palm: [-0.2, 0.9, 0.5] }), right: on("right", "rightHip"), head: { nod: 4, turn: swing(p) * 2 } })),
      loop: true, props: [{ is: "toothbrush", on: "left" }], seconds: 0.5, speed: 0,
    },
  },
  washFace: {
    moment: 0, around: -35, name: ["洗臉", "Wash the face"],
    motion: {
      keys: evenly(4, 0.7, (p) => ({ ...arms(on("left", "eyes", [14, -16 + swing(p) * 12, 6]), on("right", "eyes", [14, -16 + swing(p) * 12, 6])), ...legs(leg(18, 26, 0, 6)), head: { nod: 14 }, torso: { lean: 26 } }), "sleep"),
      loop: true, seconds: 0.7, speed: 0,
    },
  },
  eatNoodles: {
    moment: 0.9, around: -35, name: ["吃麵", "Eat noodles"],
    motion: {
      keys: ([[0, 0], [0.8, 1], [1.2, 1], [1.9, 0], [2.3, 0.1]] as const).map(([at, up]): Key => ({
        at, mood: up === 1 ? "smile" : "calm",
        pose: atDesk({ left: BOWL, right: up === 1 ? on("right", "mouth", [22, -12, 16], { fingers: [-0.8, 0.5, -0.4], hand: "fist", palm: [-0.4, -0.3, -0.8] }) : { hand: "fist", touch: { at: "desk", fingers: [0.7, -0.3, 0.6], offset: [4, 34 + up * 20, -4], palm: [0.5, -0.8, 0] } }, head: { nod: 12 + up * 4 }, torso: { lean: 16 + up * 6 } }),
      })),
      loop: true, props: [...DESK, { is: "bowl", on: "left" }, { is: "chopsticks", on: "right" }], seconds: 2.8, speed: 0,
    },
  },
  drink: { moment: 1.2, around: -30, name: ["喝水", "Drink"], motion: { keys: sips("smile"), props: [{ is: "cup", on: "left" }], seconds: 2.8 } },
  cook: {
    moment: 0.3, around: -30, name: ["炒菜", "Cook in a pan"],
    motion: {
      keys: evenly(6, 0.9, (p) => ({ left: arm(30, 70, 60, { hand: "relaxed" }), right: grip(24 + swing(p) * 7, 84, 72 - swing(p, 0.1) * 10), ...legs(leg(4, 10 + swing(p) * 4, 0, 8)), head: { nod: 14 }, torso: { lean: 6 + swing(p, 0.2) * 2 } }), "smile"),
      loop: true, props: [{ is: "pan", on: "right" }], seconds: 0.9, speed: 0,
    },
  },
  sweepFloor: {
    moment: 0, around: 20, name: ["掃地", "Sweep the floor"],
    motion: {
      keys: evenly(6, 1.4, (p) => ({ left: grip(58, 104, 84 + swing(p) * 6), right: grip(30 + swing(p) * 5, 74 - swing(p) * 20, 20), leftLeg: leg(16, 20, 0, 8), rightLeg: leg(-8, 16, -8, 8), head: { nod: 18, turn: -10 - swing(p) * 6 }, torso: { lean: 16, side: -4, turn: swing(p) * 9 } })),
      loop: true, props: [{ is: "broom", on: "hands" }], seconds: 1.4, speed: 0,
    },
  },
  openDoor: {
    moment: 1.55, around: -150, name: ["開門走進去", "Open the door"],
    motion: {
      keys: [
        { at: 0, loop: "walk" }, { at: 1, over: 0.3, pose: {} },
        { at: 1.4, over: 0.35, pose: { right: open(56, 88, 30), torso: { lean: 4 } } },
        { at: 2, over: 0.5, pose: { right: open(74, 80, 4), leftLeg: leg(14, 10), rightLeg: leg(-10, 12, -14), torso: { lean: 10, turn: 10 } } },
        { at: 2.5, loop: "walk", mood: "smile", over: 0.35 }, { at: 4.2, loop: "walk", mood: "smile", over: 0.1 },
      ],
      props: [{ by: 1.4, front: 0.3, is: "door" }], seconds: 4.4,
    },
  },
  knock: {
    moment: 0.9, around: -115, name: ["敲門", "Knock on the door"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        ...[0.7, 0.85, 1, 1.15, 1.3, 1.45].map((at, i): Key => ({ at, over: i ? 0.13 : 0.45, pose: { right: grip(70 + (i % 2) * 6, 86, 66 - (i % 2) * 22, { roll: 90 }), torso: { lean: 3 } } })),
        { at: 2, over: 0.4, pose: { head: { tilt: 8 } } },
      ],
      props: [{ by: 2.6, front: 0.32, is: "door" }], seconds: 2.6,
    },
  },
  umbrella: { moment: 0.1, around: -50, name: ["撐傘走路", "Walk with an umbrella"], motion: { ...walking, keys: walkWith({ left: grip(34, 44, 112) }), props: [{ is: "umbrella", on: "left" }] } },
  selfie: {
    moment: 1.2, around: 15, name: ["自拍", "Take a selfie"],
    motion: {
      keys: [
        { at: 0, pose: { left: phone("left") } },
        { at: 0.7, mood: "smile", over: 0.5, pose: { left: SELFIE, right: PEACE, head: { nod: -6, tilt: 10, turn: 10 }, torso: { side: -4 } } },
        { at: 1.5, mood: "smile", over: 0.4, pose: { left: SELFIE, right: PEACE, head: { nod: -4, tilt: -8, turn: 12 }, torso: { side: 3 } } },
        { at: 2.4, mood: "smile", over: 0.5, pose: { left: phone("left"), head: { nod: 14 } } },
      ],
      props: [{ is: "phone", on: "left" }], seconds: 2.8,
    },
  },
  scrollPhone: {
    moment: 0, around: -25, name: ["滑手機", "Scroll on the phone"],
    motion: {
      keys: evenly(6, 2.4, (p, i) => ({ left: phone("left"), right: on("right", "chest", [-4, 8 + (i % 2) * 9, 50], { fingers: [-0.7, 0.5, 0.3], hand: "point", palm: [-0.2, -0.3, 0.9] }), ...legs(leg(2, 6, 0, 4)), head: { nod: 18 + swing(p) * 2, turn: 4 }, torso: { lean: 4 } }), "doubt"),
      loop: true, props: [{ is: "phone", on: "left" }], seconds: 2.4, speed: 0,
    },
  },
  takePhoto: {
    moment: 1.2, around: -35, name: ["拿相機拍照", "Take a photo"],
    motion: {
      keys: [
        { at: 0, pose: arms(arm(30, 80, 84, { hand: "relaxed", roll: 0 })) },
        { at: 0.8, over: 0.6, pose: { ...CAMERA, ...legs(leg(10, 18, 0, 8)), torso: { lean: 6 } } },
        { at: 1.4, over: 0.3, pose: { ...CAMERA, ...legs(leg(18, 32, 0, 8)), head: { tilt: 4 }, torso: { lean: 10 } } },
        { at: 2.2, mood: "smile", over: 0.5, pose: { ...arms(arm(30, 80, 84, { hand: "relaxed", roll: 0 })), head: { nod: 10 } } },
      ],
      props: [{ is: "camera", on: "hands" }], seconds: 2.6,
    },
  },
  sitFloor: stay({ ...FLOOR, ...arms(arm(34, -56, 6, { hand: "open", wrist: -60 })), rightLeg: leg(104, 84, -8, 6), torso: { lean: 0 }, whole: { tip: -14 } }, ["坐在地上", "Sit on the floor"], -50, undefined, "smile"),
  sitHugKnees: stay({ left: on("left", "leftKnee", [-10, -14, 26], { fingers: [-0.95, -0.2, 0.2], palm: [0, 0, -1] }), right: on("right", "rightKnee", [-10, -20, 26], { fingers: [-0.95, -0.2, 0.2], palm: [0, 0, -1] }), ...legs(leg(119, 130, 10, 4)), head: { nod: 6 }, torso: { lean: 40 }, whole: { tip: -30 } }, ["抱膝坐", "Hug the knees"], -45, undefined, "sad"),
  crossLegFloor: stay({ left: on("left", "leftKnee", [-6, 4, 0]), right: on("right", "rightKnee", [-6, 4, 0]), leftLeg: { bend: 122, foot: -20, lift: 100, toward: 50, twist: -120 }, rightLeg: { bend: 127, foot: -20, lift: 98, toward: 48, twist: -120 }, torso: { lean: 4 } }, ["盤腿坐", "Sit cross-legged"], 15),
  kneel: stay({ left: on("left", "leftKnee", [0, 2, -14]), right: on("right", "rightKnee", [0, 2, -14]), ...legs(leg(72, 148, -50, 3)), torso: { lean: 4 } }, ["跪坐", "Sit on the heels"], -45),
  lieSide: stay({ left: { ...arm(40, 60, 40) }, right: on("right", "rightEar", [4, 0, 2]), leftLeg: leg(20, 40, -20), rightLeg: leg(4, 14, -20), head: { tilt: 26 }, torso: { side: 24 }, whole: { rest: 1, side: -84 } }, ["側躺撐頭", "Lie on one side"], 0, undefined, "smile"),
  leanWall: stay({ ...arms(arm(20, 60, 60)), leftLeg: leg(22, 6, 14), rightLeg: leg(66, 92, -30), head: { nod: 2, turn: 8 }, torso: { lean: 0 }, whole: { tip: -12 } }, ["靠牆站", "Lean on a wall"], -50, [{ by: 0, front: -0.15, is: "wall", turn: 180 }]),
  wearJacket: {
    moment: 0.8, around: 20, name: ["穿外套", "Put on a jacket"],
    motion: {
      keys: [
        { at: 0, pose: { left: grip(40, 70, 60), right: grip(40, 70, 60), head: { nod: 12 } } },
        { at: 0.5, over: 0.35, pass: true, pose: { left: grip(70, 60, 60), right: open(50, -40, 20), torso: { lean: 2, turn: 14 } } },
        { at: 0.85, pass: true, pose: { left: grip(60, 100, 70), right: open(96, 0, 10), head: { turn: -20 }, torso: { side: -6, turn: 10 } } },
        { at: 1.25, pass: true, pose: { left: open(40, -56, 40), right: grip(60, 100, 90), head: { turn: 20 }, torso: { lean: 4, turn: -16 } } },
        { at: 1.65, pass: true, pose: { left: open(98, 0, 10), right: grip(50, 90, 100), head: { turn: 20 }, torso: { side: 6, turn: -8 } } },
        { at: 2.1, pose: arms(on("left", "chest", [10, 14, 10], { hand: "fist" }), on("right", "chest", [10, 14, 10], { hand: "fist" })) },
        { at: 2.45, mood: "smile", over: 0.3, pose: arms(on("left", "chest", [10, -14, 10], { hand: "fist" }), on("right", "chest", [10, -14, 10], { hand: "fist" })) },
        { at: 3, mood: "smile", over: 0.4, pose: {} },
      ],
      seconds: 3.3,
    },
  },
  tieShoe: {
    moment: 1.2, around: -50, name: ["蹲下綁鞋帶", "Tie a shoe"],
    motion: {
      keys: [
        { at: 0, pose: { head: { nod: 14 } } },
        { at: 0.4, over: 0.35, pass: true, pose: { ...arms(arm(20, 60, 20)), leftLeg: leg(24, 34), rightLeg: leg(-6, 56, -30), head: { nod: 14 }, torso: { lean: 24 } } },
        ...[0.85, 1.05, 1.3, 1.55, 1.8].map((at, i): Key => ({ at, over: i ? 0.22 : 0.65, pose: { ...TIE, left: { ...TIE.left, bend: 14 + (i % 2) * 18 }, right: { ...TIE.right, bend: 14 + (i % 2) * 18 } } })),
        { at: 2.6, mood: "smile", over: 0.6, pose: {} },
      ],
      seconds: 3,
    },
  },
  sneeze: {
    moment: 1.2, around: -35, name: ["打噴嚏", "Sneeze"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.8, mood: "sleep", over: 0.6, pose: { ...arms(open(50, 70, 90)), head: { nod: -24 }, torso: { lean: -10 } } },
        { at: 1.12, ease: "in", mood: "sleep", over: 0.3, pose: { left: on("left", "nose", [4, -6, 10]), right: arm(40, -40, 30), ...legs(leg(18, 30, 0, 4)), head: { nod: 26 }, torso: { lean: 34 } } },
        { at: 1.5, mood: "sleep", over: 0.2, pose: { left: on("left", "nose", [4, -6, 10]), right: arm(34, -30, 30), ...legs(leg(14, 24, 0, 4)), head: { nod: 20 }, torso: { lean: 28 } } },
        { at: 2.2, mood: "doubt", over: 0.5, pose: { left: on("left", "nose", [2, -4, 4]), head: { nod: 4 } } },
        { at: 2.8, over: 0.4, pose: {} },
      ],
      seconds: 3.1,
    },
  },
  ride: {
    moment: 0.1, around: -65, name: ["騎腳踏車", "Ride a bicycle"],
    motion: {
      keys: evenly(8, 1, (p) => ({ ...arms(grip(58, 86, 14, { roll: 80 })), leftLeg: pedal(p), rightLeg: pedal(p + 0.5), seat: 1.36, head: { nod: -14 }, torso: { lean: 26, side: swing(p) * 2 } }), "smile"),
      loop: true, props: [{ is: "bicycle", on: "hips" }], seconds: 1, speed: 3,
    },
  },
} satisfies Library);
