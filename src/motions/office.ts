import type { Key } from "../core/motion";
import type { Arm, Pose } from "../core/pose";
import type { Prop } from "../core/props";
import { TOUCH, touchOf } from "../poses";
import type { Library } from "./entry";
import { arm, arms, evenly, leg, legs, on, sips, stay, swing, tidy } from "./entry";
import { walks } from "./walks";

const onKnees: Pose = {
  left: { hand: "relaxed", touch: { at: "leftKnee", ...TOUCH.leftKnee, offset: [-2, 2, 6] } },
  right: { hand: "relaxed", touch: { at: "rightKnee", ...TOUCH.rightKnee, offset: [2, 2, 6] } },
};
export const SIT: Pose = { ...legs(leg(86, 86, 0, 8)), ...onKnees, seat: 1 };
/** Hands over the keys. `l` and `r` are how far up they are. */
const typed = (l: number, r: number, more: Pose = {}): Pose => ({
  ...SIT, head: { nod: 12 }, torso: { lean: 8 },
  left: { hand: "relaxed", touch: { at: "desk", ...touchOf("desk", "left"), offset: [-2, 5 + l, 0] } },
  right: { hand: "relaxed", touch: { at: "desk", ...touchOf("desk", "right"), offset: [2, 5 + r, 0] } },
  ...more,
});
const rock = (at: number, up: number): Key => ({ at, pose: { ...SIT, head: { nod: 4, tilt: 5 }, left: { hand: "relaxed", touch: { at: "leftKnee", ...TOUCH.leftKnee, offset: [-2, 2, 6] } }, right: arm(20, 60, 60), rightLeg: leg(86 + up * 6, 88 + up * 2, 0 - up * 26, 10), torso: { lean: -6, side: 3 } } });

export const CHAIR: Prop[] = [{ by: 0, is: "chair" }];
export const DESK: Prop[] = [...CHAIR, { by: 0, is: "desk" }];
export const atDesk = (more: Pose): Pose => ({ ...SIT, head: { nod: 8 }, torso: { lean: 10 }, ...more });
/** An arm that lies on the desk, across the front. */
const DESK_LEFT: Arm = { hand: "relaxed", touch: { at: "desk", fingers: [-0.8, 0, 0.6], offset: [-4, 4, -6], palm: [0, -1, 0] } };
const DESK_RIGHT: Arm = { hand: "relaxed", touch: { at: "desk", fingers: [0.8, 0, 0.6], offset: [4, 4, -10], palm: [0, -1, 0] } };
const SLAM = arms(on("left", "desk", [0, 4, 0], { hand: "open" }), on("right", "desk", [0, 4, 0], { hand: "open" }));
const BEHIND_HEAD = arms(on("left", "leftEar", [0, 10, -24], { fingers: [-0.7, 0.3, -0.6], palm: [-0.6, 0, 0.8] }), on("right", "rightEar", [0, 10, -24], { fingers: [-0.7, 0.3, -0.6], palm: [-0.6, 0, 0.8] }));
const AT_EAR = on("left", "leftEar", [6, -6, 6], { fingers: [-0.1, 0.95, -0.2], palm: [-1, 0, 0] });
const PAPER = arms(arm(24, 80, 76, { hand: "fist", roll: 10 }));
const HAND_UP = arm(166, 0, 6, { hand: "open", reach: 1, roll: 80 });
/** Holds on to the straps. */
const STRAPS = arms(on("left", "chest", [22, 16, 8], { hand: "fist" }), on("right", "chest", [22, 16, 8], { hand: "fist" }));

export const office = tidy({
  sitDown: {
    moment: 2.55, around: 20, name: ["走到椅子坐下", "Sit down"],
    motion: {
      keys: [
        { at: 0, loop: "walk", pose: { facing: 95 } },
        { at: 1.5, over: 0.3, pass: true, pose: { leftLeg: leg(-6, 8, -14), rightLeg: leg(14, 14), facing: 80, head: { turn: -16 } } },
        { at: 1.75, pass: true, pose: { leftLeg: leg(12, 34), rightLeg: leg(2, 4), facing: 38, head: { turn: -10 } } },
        { at: 2, pose: { facing: 0 } },
        // Looks for the seat with the hips, not with the back.
        { at: 2.4, over: 0.34, pass: true, pose: { ...arms(arm(34, 70, 30)), ...legs(leg(46, 58, 0, 4)), head: { nod: -4 }, torso: { lean: 36 } } },
        { at: 2.75, pose: { ...SIT, head: { nod: -2 }, torso: { lean: 22 } } },
        { at: 3.25, mood: "smile", over: 0.45, pose: { ...SIT, torso: { lean: -4 } } },
      ],
      props: [{ by: 3.25, is: "chair" }],
      seconds: 3.8,
    },
  },
  standUp: {
    moment: 0.95, around: -50, name: ["從椅子站起來", "Stand up"],
    motion: {
      keys: [
        { at: 0, pose: { ...SIT, torso: { lean: -4 } } },
        { at: 0.6, over: 0.45, pass: true, pose: { ...SIT, head: { nod: -4 }, torso: { lean: 38 }, ...legs(leg(86, 98, 0, 8)) } },
        { at: 1, pass: true, pose: { ...arms(arm(30, 60, 24)), ...legs(leg(46, 62, 0, 4)), head: { nod: -4 }, torso: { lean: 34 } } },
        { at: 1.5, pose: {} },
      ],
      props: [{ by: 0, is: "chair" }],
      seconds: 2,
    },
  },
  sitCrossLeg: {
    moment: 0, around: -5, name: ["坐著翹腳", "Legs crossed"],
    motion: {
      keys: [{ at: 0, mood: "smile", pose: {
        seat: 1, head: { tilt: 4, turn: 6 }, torso: { lean: -8, side: 3 },
        leftLeg: leg(86, 84, 0, 4), rightLeg: { bend: 94, lift: 96, reach: 1, toward: 52, twist: -104 },
        ...arms(arm(22, 20, 30)),
      } }],
      props: [{ is: "chair", by: 0 }],
      seconds: 3,
    },
  },
  shakeLeg: {
    moment: 0, around: 35, name: ["坐著抖腳", "Shake a leg"],
    motion: { keys: [rock(0, 0), rock(0.1, 1)], loop: true, props: [{ by: 0, is: "chair" }], seconds: 0.2, speed: 0 },
  },
  typing: {
    moment: 0, around: 40, name: ["打字", "Type"],
    motion: {
      keys: [
        { at: 0, pose: typed(4, 0) },
        { at: 0.15, pose: typed(0, 4) },
        { at: 0.3, pose: typed(5, 0) },
        { at: 0.45, pose: typed(0, 3, { head: { nod: 14, turn: 4 } }) },
        { at: 0.6, pose: typed(3, 0, { head: { nod: 13, turn: 5 } }) },
        { at: 0.75, pose: typed(1, 5, { head: { nod: 12, turn: 3 } }) },
        { at: 0.95, pose: typed(6, 1) },
        { at: 1.1, pose: typed(0, 5) },
      ],
      loop: true,
      props: [{ by: 0, is: "chair" }, { by: 0, is: "desk" }, { by: 0, is: "laptop" }],
      seconds: 1.25,
      speed: 0,
    },
  },
  mouse: {
    moment: 0.6, around: -35, name: ["用滑鼠看螢幕", "Use the mouse"],
    motion: {
      keys: ([[0, 0, 0, 0], [0.6, 8, 6, 5], [1.1, 9, 7, 6], [1.8, -6, 10, -5], [2.3, -7, 9, -6]] as const).map(([at, x, z, look]): Key => ({ at, pose: atDesk({ left: DESK_LEFT, right: { hand: "relaxed", touch: { at: "desk", ...touchOf("desk", "right"), offset: [-14 + x * 0.7, 5, z * 0.7] } }, head: { nod: 6, turn: look } }) })),
      loop: true, props: [...DESK, { is: "laptop", by: 0 }, { is: "mouse", on: "right" }], seconds: 3, speed: 0,
    },
  },
  thinkAtDesk: stay(atDesk({ left: on("left", "chin", [2, -4, 2]), right: DESK_RIGHT, head: { nod: 6, tilt: 8, turn: 8 }, torso: { lean: 18, side: 4 } }), ["撐著下巴想事情", "Think at the desk"], -30, DESK, "doubt"),
  sleepAtDesk: {
    moment: 0, around: 50, name: ["趴在桌上睡", "Asleep on the desk"],
    motion: { keys: ([[0, 0], [1.6, 1]] as const).map(([at, up]): Key => ({ at, mood: "sleep", pose: atDesk({ left: { hand: "relaxed", touch: { at: "desk", fingers: [-0.9, 0, 0.4], offset: [-6, 4, 0], palm: [0, -1, 0] } }, right: { hand: "relaxed", touch: { at: "desk", fingers: [0.9, 0, 0.4], offset: [6, 4, 6], palm: [0, -1, 0] } }, head: { nod: 20, tilt: 10, turn: 24 }, torso: { lean: 46 - up * 2.5 } }) })), loop: true, props: DESK, seconds: 3.2, speed: 0 },
  },
  nodOff: {
    moment: 1.6, around: 25, name: ["坐著打瞌睡點頭", "Nod off"],
    motion: {
      keys: ([[0, 4, 0, "sleep"], [1.6, 30, 12, "sleep"], [1.9, 34, 14, "sleep"], [2.1, -4, -2, "surprised"], [2.5, 0, 0, "surprised"]] as const).map(([at, nod, lean, mood]): Key => ({ at, mood, pose: { ...SIT, head: { nod, tilt: nod * 0.25 }, torso: { lean, side: nod * 0.1 } } })),
      loop: true, props: CHAIR, seconds: 3.4, speed: 0,
    },
  },
  stretchChair: {
    moment: 1.2, around: 20, name: ["坐著伸懶腰", "Stretch in the chair"],
    motion: {
      keys: [
        { at: 0, pose: SIT },
        { at: 1, mood: "sleep", over: 0.8, pose: { ...SIT, ...arms(arm(160, 0, 26, { hand: "fist", reach: 0.8 })), head: { nod: -18, tilt: 6 }, torso: { lean: -16 } } },
        { at: 1.6, mood: "sleep", over: 0.5, pose: { ...SIT, ...arms(arm(166, 0, 14, { hand: "fist", reach: 0.8 })), head: { nod: -22, tilt: -6 }, torso: { lean: -20 } } },
        { at: 2.5, mood: "smile", over: 0.7, pose: SIT },
      ],
      props: CHAIR, seconds: 3,
    },
  },
  leanBack: stay({ ...SIT, ...BEHIND_HEAD, ...legs(leg(82, 60, 0, 10)), head: { nod: -6 }, torso: { lean: -18 } }, ["雙手抱頭往後靠", "Lean back, hands behind the head"], 25, CHAIR, "smile"),
  slideDown: stay({ ...SIT, ...arms(arm(20, 10, 10)), ...legs(leg(66, 44, 10, 14)), head: { nod: 16, tilt: 10 }, torso: { lean: 10 }, whole: { tip: -34 } }, ["癱在椅子上", "Slumped in the chair"], -50, CHAIR, "sad"),
  spinChair: {
    moment: 0.1, around: 0, name: ["坐旋轉椅轉圈", "Spin the chair"],
    motion: { keys: evenly(4, 1.8, (p) => ({ ...SIT, ...arms(arm(70, 10, 20, { hand: "open" })), ...legs(leg(84, 40, 0, 12)), facing: p * 360, head: { nod: -8 }, torso: { lean: -8 } }), "smile"), loop: true, props: [{ is: "chair", on: "hips" }], seconds: 1.8, speed: 0 },
  },
  phoneCall: {
    moment: 0, around: 25, name: ["講電話", "On the phone"],
    motion: {
      keys: evenly(6, 3.6, (p, i) => ({ left: AT_EAR, right: arm(40 + swing(p, 0.2) * 12, 70, 70 + swing(p * 2) * 16, { hand: "open", roll: -40 }), ...legs(leg(2, 6, 0, 5), leg(swing(p) * 3, 8, 0, 5)), head: { nod: i % 2 ? 6 : -2, tilt: 6, turn: swing(p) * 8 }, torso: { side: swing(p) * 3 } }), "smile"),
      loop: true, props: [{ is: "phone", on: "left" }], seconds: 3.6, speed: 0,
    },
  },
  phoneShoulder: {
    moment: 0, around: -35, name: ["夾著電話打字", "Phone on the shoulder"],
    motion: { keys: ([[0, 4, 0], [0.15, 0, 4], [0.3, 5, 0], [0.45, 0, 3], [0.62, 3, 0], [0.8, 0, 5]] as const).map(([at, l, r]): Key => ({ at, mood: "doubt", pose: typed(l, r, { head: { nod: 8, tilt: -22, turn: 6 }, torso: { lean: 8, side: 4 } }) })), loop: true, props: [...DESK, { is: "laptop", by: 0 }, { is: "phone", on: "rightEar" }], seconds: 0.98, speed: 0 },
  },
  write: {
    moment: 0.3, around: 40, name: ["寫字", "Write"],
    motion: {
      keys: evenly(8, 1.6, (p, i) => atDesk({ left: DESK_LEFT, right: { hand: "fist", touch: { at: "desk", fingers: [0.5, -0.1, 0.9], offset: [-10 + p * 12, 6 + (i % 2) * 2.4, 2 + (i % 2) * 2], palm: [0.7, -0.7, 0] } }, head: { nod: 18, tilt: -4, turn: -6 }, torso: { lean: 18 } })),
      loop: true, props: [...DESK, { is: "pen", on: "right" }], seconds: 1.6, speed: 0,
    },
  },
  readPaper: {
    moment: 0, around: -30, name: ["看文件", "Read a paper"],
    motion: { keys: evenly(6, 3.6, (p, i) => ({ ...PAPER, ...legs(leg(2, 6, 0, 5)), head: { nod: 14 + (i % 3) * 3, turn: (i % 2 ? 6 : -6) + 2 }, torso: { lean: 2, side: swing(p) * 1.5 } }), "doubt"), loop: true, props: [{ is: "paper", on: "hands" }], seconds: 3.6, speed: 0 },
  },
  drinkCoffee: {
    moment: 1.15, around: -30, name: ["喝咖啡", "Drink coffee"],
    motion: { keys: sips("smile"), props: [{ is: "cup", on: "left" }], seconds: 3.2 },
  },
  present: {
    moment: 0.1, around: 15, name: ["站著簡報指螢幕", "Give a presentation"],
    motion: {
      keys: ([[0, 96, 2, 20], [0.7, 88, 8, 30], [1.4, 100, 0, -16], [2.1, 92, 4, -22], [2.8, 86, 6, 10]] as const).map(([at, lift, bend, look], i): Key => ({ at, mood: i % 3 ? "smile" : "calm", pose: { left: arm(lift, -16, bend, { hand: "point" }), right: arm(34 + (i % 2) * 14, 66, 74 - (i % 2) * 20, { hand: "open", roll: -50 }), ...legs(leg(2, 4, 0, 6)), head: { nod: (i % 2) * 4, turn: look }, torso: { side: 2, turn: 6 } } })),
      loop: true, props: [{ by: 0, front: -0.12, is: "board", left: 0.72 }], seconds: 3.5, speed: 0,
    },
  },
  raiseHand: {
    moment: 1, around: 20, name: ["舉手發言", "Raise a hand"],
    motion: {
      keys: [
        { at: 0, pose: {} }, { at: 0.7, over: 0.45, pose: { left: HAND_UP, head: { nod: -4 }, torso: { side: -4 } } },
        { at: 1.1, mood: "smile", over: 0.3, pose: { left: HAND_UP, head: { nod: -8 }, torso: { side: -5 }, ...legs(leg(0, 0, -16)) } }, { at: 1.6, mood: "smile", over: 0.3, pose: { left: HAND_UP, head: { nod: -4 }, torso: { side: -4 } } },
        { at: 2.5, over: 0.5, pose: {} },
      ],
      seconds: 2.8,
    },
  },
  nodAgree: {
    moment: 0.3, around: 25, name: ["點頭同意", "Nod"],
    motion: { keys: ([[0, -6], [0.3, 20], [0.6, -4], [0.9, 18], [1.2, -4]] as const).map(([at, nod]): Key => ({ at, mood: "smile", pose: { head: { nod }, torso: { lean: nod * 0.15 } } })), loop: true, seconds: 1.7, speed: 0 },
  },
  headDesk: {
    moment: 0.5, around: 50, name: ["頭撞桌子崩潰", "Bang the head on the desk"],
    motion: { keys: ([[0, 26, -6], [0.3, 41, 26], [0.5, 37, 20], [0.8, 26, -6]] as const).map(([at, lean, nod]): Key => ({ at, mood: "sad", pose: atDesk({ left: DESK_LEFT, right: DESK_RIGHT, head: { nod }, torso: { lean } }) })), loop: true, props: DESK, seconds: 1.1, speed: 0 },
  },
  slamDesk: {
    moment: 1.05, around: 40, name: ["拍桌站起來", "Slam the desk"],
    motion: {
      keys: [
        { at: 0, mood: "doubt", pose: atDesk({ left: DESK_LEFT, right: DESK_RIGHT }) },
        { at: 0.6, mood: "angry", over: 0.4, pass: true, pose: atDesk({ ...arms(arm(80, 70, 80, { hand: "open", roll: 90 })), torso: { lean: 4 } }) },
        { at: 0.86, ease: "in", mood: "angry", pose: { ...SLAM, ...legs(leg(40, 52, 0, 8)), torso: { lean: 34 } } },
        { at: 1.2, mood: "angry", over: 0.3, pose: { ...SLAM, ...legs(leg(18, 14, 0, 8)), torso: { lean: 34 } } },
        { at: 2.4, mood: "angry", over: 0.3, pose: { ...SLAM, ...legs(leg(18, 14, 0, 8)), head: { nod: -14 }, torso: { lean: 38 } } },
      ],
      props: DESK, seconds: 2.8,
    },
  },
  carryPapers: {
    moment: 0.1, around: -55, name: ["抱著一疊文件走", "Carry a stack of papers"],
    motion: { ...walks.walk.motion, keys: walks.walk.motion.keys.map((k): Key => ({ ...k, pose: { ...k.pose, ...arms(arm(26, 84, 78, { hand: "open", roll: -70 })), torso: { ...k.pose?.torso, lean: -5 } } })), props: [{ is: "papers", on: "hands", up: 0.03 }] },
  },
  checkWatch: {
    moment: 1.1, around: 20, name: ["看手錶", "Check the time"],
    motion: {
      keys: [
        { at: 0, pose: {} }, { at: 0.7, over: 0.5, pose: { left: arm(40, 88, 100, { hand: "fist", roll: 90, twist: 40 }), head: { nod: 18, turn: 4 }, torso: { lean: 4 } } },
        { at: 1.5, mood: "surprised", over: 0.3, pose: { left: arm(44, 88, 104, { hand: "fist", roll: 90, twist: 40 }), head: { nod: 22, turn: 4 }, torso: { lean: 8 } } }, { at: 2.4, mood: "doubt", over: 0.5, pose: {} },
      ],
      seconds: 2.7,
    },
  },
  packUp: {
    moment: 1.15, around: -40, name: ["背包包下班", "Pack up and go"],
    motion: {
      keys: [
        { at: 0, pose: { right: arm(20, 60, 30, { hand: "fist" }) } },
        { at: 0.6, over: 0.45, pass: true, pose: { left: arm(30, 60, 70), right: arm(96, 40, 90, { hand: "fist", reach: 0.4 }), head: { nod: 8 }, torso: { lean: 8, turn: -14 } } },
        { at: 1.05, mood: "smile", over: 0.4, pose: { ...STRAPS, torso: { lean: 4 } } },
        { at: 1.5, mood: "smile", over: 0.3, pose: { ...STRAPS, torso: { lean: 2 } } },
        { at: 2, loop: "walk", mood: "smile", over: 0.4, pose: STRAPS },
        { at: 4, loop: "walk", mood: "smile", over: 0.1, pose: STRAPS },
      ],
      props: [{ is: "bag", path: [{ at: 0, on: "right", up: -0.1 }, { at: 0.5, on: "right", up: -0.08 }, { at: 1, on: "back" }, { at: 4, on: "back" }] }],
      seconds: 4.2,
    },
  },
} satisfies Library);
