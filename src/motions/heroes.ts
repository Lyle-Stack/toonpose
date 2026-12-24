import type { Key, Motion } from "../core/motion";
import type { Arm, Pose } from "../core/pose";
import { RUNG } from "../core/props";
import type { Library } from "./entry";
import { arm, arms, evenly, gone, leg, legTo, legs, on, swing, tidy } from "./entry";

const fist = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "fist", roll: 0, ...more });
const open = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "open", ...more });
/** On its right knee, the left foot in front. */
const KNEEL = { leftLeg: leg(92, 104, 0, 8), rightLeg: leg(-16, 108, -40, 4) };
const LANDED: Pose = { ...KNEEL, left: open(74, -46, 14), right: { hand: "fist", touch: { at: "floor", fingers: [0.2, -1, 0.2], offset: [-8, 0, 34], palm: [0.2, 0, -1] } }, head: { nod: -10 }, torso: { lean: 54, side: -10 } };
/** Both knees on the ground, on its heels. */
const ON_KNEES = legs(leg(48, 138, -40, 6));

// ── holding on to something over the head ──
const OVER = 1.25;
const holds = (lift = 168, bend = 8): Arm => arm(lift, -24, bend, { hand: "fist", reach: 1, roll: 90 });
/** A step as high as this, and the hands that push down on it. */
const STEP = 0.6;
const PRESS = open(34, 84, 6, { wrist: -56 });
const ledge = (pose: Pose): Pose => ({ ...arms(holds()), hang: OVER, ...pose });

/** One hand and one foot go up two rungs while the others hold on, and then the others. */
const UP_LADDER = 1.6;
const ladder: Motion = {
  climb: (2 * RUNG) / UP_LADDER,
  keys: evenly(12, UP_LADDER, (p) => {
    // How high a foot is over its first rung.
    const foot = (q: number) => {
      const s = Math.max(0, q * 2 - 1);
      return { front: 0.5 - Math.sin(s * Math.PI) * 0.18, up: s * s * (3 - 2 * s) * 2 * RUNG };
    };
    const hips = 0.66 + p * 2 * RUNG;
    const [a, b] = [foot(p), foot((p + 0.5) % 1)];
    const right = b.up + (p < 0.5 ? -RUNG : RUNG);
    const hand = (q: number) => {
      const s = q < 0.5 ? 1 - q * 2 : (q - 0.5) * 2;
      return arm(66 + s * 72, 84, 84 - s * 50, { hand: "fist", reach: 0.5, roll: 80 });
    };
    return { left: hand(p), leftLeg: legTo(a.front, a.up - hips), lift: Math.max(0, Math.min(a.up, right) - p * 2 * RUNG + RUNG), right: hand((p + 0.5) % 1), rightLeg: legTo(b.front, right - hips), head: { nod: -14 }, torso: { lean: 6, side: swing(p, 0.25) * 4 } };
  }),
  loop: true, props: [{ by: 0, is: "ladder", on: "hands" }], seconds: UP_LADDER, speed: 0,
};

/** On the way through the water: the arm that is `p` of its round further. */
const crawlArm = (p: number): Arm => {
  const ways = [[174, 20, 4], [120, 84, 30], [60, 86, 50], [16, -40, 14], [62, -60, 80], [122, -30, 80]] as const;
  const at = p * ways.length;
  const [a, b] = [ways[Math.floor(at) % ways.length]!, ways[(Math.floor(at) + 1) % ways.length]!];
  const mix = (k: 0 | 1 | 2) => a[k] + (b[k] - a[k]) * (at % 1);
  return open(mix(0), mix(1), mix(2), { reach: 0.6 });
};
const lying = (tip: number): Pose => ({ whole: { tip } });

export const heroes = tidy({
  superLanding: {
    moment: 1.3, around: -35, name: ["單膝手撐地落地", "Hero landing"],
    motion: {
      keys: [
        { at: 0, mood: "angry", pose: { ...arms(open(110, -20, 20)), leftLeg: leg(40, 70, -10), rightLeg: leg(-10, 50, -30), fly: 0.55, head: { nod: 10 }, torso: { lean: 10 } } },
        { at: 0.5, over: 0.5, ease: "in", mood: "angry", pass: true, pose: { ...arms(open(100, -20, 20)), leftLeg: leg(34, 40, -10), rightLeg: leg(0, 40, -30), fly: 0.12, torso: { lean: 16 } } },
        { at: 0.72, ease: "out", mood: "angry", over: 0.18, pose: { ...LANDED, head: { nod: 8 }, torso: { lean: 60, side: -10 } } },
        { at: 1.1, mood: "angry", over: 0.3, pose: LANDED },
        { at: 1.9, mood: "angry", over: 0.5, pose: { ...LANDED, head: { nod: -34 } } },
        { at: 2.9, mood: "angry", over: 0.8, pose: { ...arms(fist(26, 0, 18)), ...legs(leg(0, 2, 0, 10)), head: { nod: -4 }, torso: { lean: -4 } } },
      ],
      seconds: 3.3,
    },
  },
  powerUp: {
    moment: 0.3, around: 15, name: ["集氣爆發", "Power up"],
    motion: {
      keys: evenly(10, 1.2, (p, i) => {
        const shake = i % 2 ? 1 : -1;
        return { ...arms(fist(40 + shake * 2, 24, 86, { roll: -50 })), ...legs(leg(34 + shake, 52 + shake * 2, 0, 28)), head: { nod: -6 + swing(p) * 6, tilt: shake * 1.5 }, torso: { lean: 10 - swing(p) * 6, side: shake * 1.2 } };
      }, "angry"),
      loop: true, seconds: 1.2, speed: 0,
    },
  },
  energyBlast: {
    moment: 1.5, around: -50, name: ["雙手發波", "Energy blast"],
    motion: {
      keys: [
        { at: 0, pose: { ...arms(open(30, 60, 60)), ...legs(leg(10, 16, 0, 10)) } },
        // Both hands gather it at the right hip.
        ...[0.65, 0.95].map((at, i): Key => ({ at, mood: "angry", over: i ? 0.3 : 0.5, pose: { left: on("left", "rightHip", [2, 26, 26], { fingers: [-0.7, 0.2, 0.7], hand: "open", palm: [0, -1, -0.2] }), right: on("right", "rightHip", [-8, 2, 20], { fingers: [-0.2, 0.2, 1], hand: "open", palm: [0, 1, 0] }), ...legs(leg(40, 60, 0, 10), leg(-16, 40, -20, 14)), head: { turn: 34 }, torso: { lean: 12 + i * 4, turn: -40 - i * 4 } } })),
        { at: 1.28, ease: "out", mood: "angry", over: 0.3, pose: { ...arms(open(88, 84, 6, { roll: 90, wrist: -60 })), ...legs(leg(52, 58, 0, 10), leg(-32, 10, -20, 12)), torso: { lean: 16 } } },
        { at: 2.1, ease: "even", mood: "angry", over: 0.7, pose: { ...arms(open(90, 84, 12, { roll: 90, wrist: -60 })), ...legs(leg(48, 54, 0, 10), leg(-30, 10, -20, 12)), torso: { lean: 8 } } },
        { at: 2.8, over: 0.5, pose: {} },
      ],
      seconds: 3.1,
    },
  },
  castSpell: {
    moment: 1.36, around: -30, name: ["施法", "Cast a spell"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.6, over: 0.5, pose: { left: open(120, 20, 40, { reach: 0.4 }), right: open(24, 40, 60), ...legs(leg(4, 10), leg(-4, 10)), head: { nod: -10, turn: 10 }, torso: { lean: -4, side: -6 } } },
        { at: 0.95, over: 0.35, mood: "angry", pass: true, pose: { left: open(150, -10, 50, { reach: 0.6 }), right: open(40, -30, 40), ...legs(leg(14, 30), leg(-8, 20, -10)), head: { nod: -6 }, torso: { lean: -8, turn: 20 } } },
        { at: 1.28, ease: "out", mood: "angry", pose: { left: open(94, 70, 4, { roll: 80, wrist: -60 }), right: open(70, -44, 24), ...legs(leg(38, 46, 0, 8), leg(-24, 10, -20, 10)), head: { nod: 4, turn: 12 }, torso: { lean: 14, turn: -18 } } },
        { at: 1.9, mood: "angry", over: 0.5, pose: { left: open(100, 66, 8, { roll: 80, wrist: -40 }), right: open(74, -40, 24), ...legs(leg(36, 44, 0, 8), leg(-22, 10, -20, 10)), torso: { lean: 10, turn: -14 } } },
        { at: 2.6, mood: "smile", over: 0.5, pose: {} },
      ],
      seconds: 3,
    },
  },
  victory: {
    moment: 1, around: 20, name: ["勝利姿勢", "Victory pose"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.45, mood: "smile", over: 0.35, pass: true, pose: { left: fist(40, 50, 120), right: fist(40, 40, 60), ...legs(leg(26, 44, 0, 8)), head: { nod: 8 }, torso: { lean: 12, turn: -14 } } },
        { at: 0.75, ease: "out", mood: "smile", pose: { left: fist(162, 0, 10, { reach: 0.8 }), right: on("right", "rightHip", [0, 0, 0], { hand: "fist" }), ...legs(leg(0, 0, -12, 14)), head: { nod: -14, tilt: 4 }, torso: { lean: -8, side: -4 } } },
        { at: 1.1, mood: "smile", over: 0.3, pose: { left: fist(156, 0, 16, { reach: 0.8 }), right: on("right", "rightHip", [0, 0, 0], { hand: "fist" }), ...legs(leg(0, 0, 0, 14)), head: { nod: -10, tilt: 4 }, torso: { lean: -5, side: -3 } } },
        { at: 2.5, mood: "smile", over: 0.5, pose: { left: fist(160, 0, 10, { reach: 0.8 }), right: on("right", "rightHip", [0, 0, 0], { hand: "fist" }), ...legs(leg(0, 0, 0, 14)), head: { nod: -12, tilt: 2 }, torso: { lean: -6, side: -3 } } },
      ],
      seconds: 3,
    },
  },
  defeat: {
    moment: 1.9, around: -50, name: ["戰敗跪地", "Defeated"],
    motion: {
      keys: [
        { at: 0, mood: "sad", pose: { ...arms(arm(10, 60, 16)), ...legs(leg(10, 20)), head: { nod: 14 }, torso: { lean: 12 } } },
        { at: 0.75, ease: "in", mood: "sad", over: 0.6, pose: { ...arms(arm(20, 60, 14)), ...ON_KNEES, head: { nod: 8 }, torso: { lean: 8 } } },
        { at: 1.6, mood: "sad", over: 0.65, pose: { ...arms(on("left", "floor", [2, 0, 40])), right: on("right", "floor", [2, 0, 40]), ...legs(leg(66, 128, -40, 6)), head: { nod: 2 }, torso: { lean: 58 } } },
        { at: 2.8, mood: "sad", over: 0.9, pose: { ...arms(on("left", "floor", [2, 0, 40])), right: on("right", "floor", [2, 0, 40]), ...legs(leg(66, 128, -40, 6)), head: { nod: 10 }, torso: { lean: 62 } } },
      ],
      seconds: 3.2,
    },
  },
  wallRun: {
    moment: 1.66, around: -30, name: ["踩牆跑", "Wall run"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.1, over: 0.14, pass: true, pose: gone(0.1, { left: arm(60, 60, 60), right: arm(40, -50, 60), leftLeg: leg(64, 80), rightLeg: leg(-16, 6, -36), torso: { lean: 10 } }) },
        ...[0, 1, 2, 3].map((i): Key => {
          const isLeft = i % 2 === 0;
          const [ahead, back] = [leg(48, 30, 0), leg(-10, 84, -20)];
          return { at: 1.32 + i * 0.2, mood: "smile", pass: true, pose: gone(1 + i * 0.85, { left: arm(66, 10 + (isLeft ? -50 : 40), 40, { hand: "open" }), right: arm(74, 10 + (isLeft ? 50 : -30), 24, { hand: "open" }), leftLeg: isLeft ? ahead : back, rightLeg: isLeft ? back : ahead, fly: [0.13, 0.21, 0.21, 0.13][i]!, head: { tilt: 14 }, torso: { lean: 14, side: 10 }, whole: { side: -[34, 50, 50, 34][i]! } }) };
        }),
        { at: 2.14, pass: true, pose: gone(4.2, { ...arms(open(80, 30, 24)), leftLeg: leg(-4, 30, -20), rightLeg: leg(38, 30), fly: 0.05, whole: { side: -8 } }) },
        { at: 2.32, pose: gone(4.7, { ...arms(open(66, 40, 40)), leftLeg: leg(-16, 60, -30), rightLeg: leg(60, 76), torso: { lean: 26 } }) },
        { at: 2.85, mood: "smile", over: 0.42, pose: gone(4.7) },
      ],
      props: [{ by: 1.62, front: 0, is: "wall", left: 0.03, on: "leftFoot", size: 1.5, turn: 90 }],
      seconds: 3.2,
    },
  },
  vault: {
    moment: 1.62, around: -50, name: ["單手翻越障礙", "Vault over"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.2, over: 0.14, pass: true, pose: gone(0.1, { left: open(70, 80, 10), right: arm(40, -40, 50), leftLeg: leg(-14, 6, -36), rightLeg: leg(56, 70), torso: { lean: 18 } }) },
        { at: 1.42, pass: true, pose: gone(0.7, { left: open(56, 80, 4, { wrist: -50 }), right: open(80, 0, 30), leftLeg: leg(-10, 40, -20), rightLeg: leg(30, 30, 0, 40), fly: 0.12, torso: { lean: 26, side: 10 }, whole: { side: 26 } }) },
        { at: 1.62, mood: "smile", pass: true, pose: gone(1.7, { left: open(40, 40, 2, { wrist: -60 }), right: open(100, 20, 20), leftLeg: leg(50, 60, -10), rightLeg: leg(64, 30, -10, 34), fly: 0.2, head: { tilt: -20 }, torso: { side: 16 }, whole: { side: 44 } }) },
        { at: 1.84, mood: "smile", pass: true, pose: gone(2.8, { left: open(40, -40, 10), right: open(80, 20, 30), leftLeg: leg(40, 40, -10), rightLeg: leg(20, 20, -20), fly: 0.12, torso: { lean: 10 }, whole: { side: 14 } }) },
        { at: 2.02, pass: true, pose: gone(3.4, { ...arms(open(66, 20, 30)), leftLeg: leg(28, 24), rightLeg: leg(-10, 40, -24), torso: { lean: 12 } }) },
        { at: 2.2, pose: gone(3.7, { ...arms(open(56, 40, 40)), leftLeg: leg(52, 66), rightLeg: leg(-14, 60, -30), torso: { lean: 24 } }) },
        { at: 2.75, mood: "smile", over: 0.42, pose: gone(3.7) },
      ],
      props: [{ by: 1.62, is: "block", on: "left" }],
      seconds: 3.1,
    },
  },
  ledgeHang: {
    moment: 0.3, around: -125, name: ["掛在懸崖邊", "Hang from a ledge"],
    motion: {
      keys: evenly(4, 2, (p) => ledge({ leftLeg: leg(6 + swing(p) * 10, 24, -30), rightLeg: leg(6 - swing(p) * 12, 34 + swing(p) * 14, -30), head: { nod: -14, tilt: swing(p) * 3, turn: -40 }, torso: { side: swing(p) * 3 } }), "surprised"),
      loop: true, props: [{ by: 0, is: "block", on: "hands" }], seconds: 2, speed: 0,
    },
  },
  climbUp: {
    moment: 1.2, around: -115, name: ["爬上平台", "Climb up"],
    motion: {
      keys: [
        { at: 0, pose: { ...arms(open(100, 84, 14, { wrist: -10 })), head: { nod: -8 } } },
        { at: 0.45, over: 0.4, pass: true, pose: { ...arms(open(120, 84, 10, { wrist: -20 })), ...legs(leg(42, 72)), head: { nod: -10 }, torso: { lean: 18 } } },
        { at: 0.85, over: 0.32, pose: { ...arms(PRESS), hang: STEP, leftLeg: leg(10, 20, -30), rightLeg: leg(-6, 26, -30), head: { nod: -6 }, torso: { lean: 26 } } },
        { at: 1.35, over: 0.45, pose: { ...arms(PRESS), hang: STEP, leftLeg: leg(-10, 20, -30), rightLeg: leg(96, 118, 0, 24), head: { nod: 4 }, torso: { lean: 44 } } },
        { at: 1.85, over: 0.42, pass: true, pose: gone(-0.05, { ...arms(arm(44, 70, 40)), leftLeg: leg(10, 90, -30), rightLeg: leg(88, 108), fly: STEP - 0.1, torso: { lean: 42 } }) },
        { at: 2.15, pass: true, pose: gone(-0.08, { ...arms(arm(30, 50, 30)), leftLeg: leg(40, 80, -10), rightLeg: leg(50, 74), fly: STEP - 0.05, torso: { lean: 26 } }) },
        { at: 2.65, mood: "smile", over: 0.5, pose: gone(-0.08, { fly: STEP }) },
      ],
      props: [{ by: 0.95, front: -0.03, is: "block", on: "hands" }],
      seconds: 3,
    },
  },
  climbLadder: { moment: 0.2, around: -115, motion: ladder, name: ["爬梯子", "Climb a ladder"] },
  climbRope: {
    moment: 0.5, around: -95, name: ["爬繩子", "Climb a rope"],
    motion: {
      climb: 0.36,
      keys: evenly(8, 1.8, (p) => {
        const hand = (q: number) => arm(98 + swing(q) * 24, 86, 62 - swing(q) * 36, { hand: "fist", reach: 0.5, roll: 0 });
        // The knees come up, hold on, and push.
        const knees = 46 + swing(p * 2) * 24;
        return { left: hand(p), right: hand(p + 0.5), ...legs(leg(knees, knees * 1.5, -10), leg(knees - 6, knees * 1.5, -30)), fly: 0.34 - swing(p * 2) * 0.02, head: { nod: -16 }, torso: { lean: 4, side: swing(p) * 4 } };
      }),
      loop: true, props: [{ by: 0, is: "rope", on: "hands" }], seconds: 1.8, speed: 0,
    },
  },
  crouchHide: {
    moment: 1.5, around: -35, name: ["蹲著躲起來偷看", "Hide and peek"],
    motion: {
      keys: ([[0, 0, 26, 0], [0.55, 0, 28, 0], [1.1, 1, 12, 44], [1.7, 1, 12, 52], [2.2, 0, 28, 0], [2.7, 1, 12, -40], [3.2, 1, 12, -48]] as const).map(([at, up, nod, turn]): Key => ({
        at, mood: up ? "doubt" : "surprised",
        pose: { left: arm(46, 84, 50), right: arm(40, 60, 70), leftLeg: leg(100 - up * 12, 124 - up * 14, 0, 14), rightLeg: leg(50 - up * 8, 132 - up * 14, -34, 6), head: { nod: nod - 16, turn }, torso: { lean: 40 - up * 14, side: Math.sign(turn) * 8 } },
      })),
      loop: true, seconds: 3.7, speed: 0,
    },
  },
  crawl: {
    moment: 0.35, around: -45, name: ["匍匐前進", "Crawl"],
    motion: {
      keys: evenly(6, 1.4, (p) => {
        const reach = (q: number) => arm(118 + swing(q) * 30, 30 + swing(q) * 10, 92 - swing(q) * 50, { hand: "open", twist: 0 });
        const kick = (q: number) => leg(-2 + (1 + swing(q)) * 14, 10 + (1 + swing(q)) * 34, -50, 6 + (1 + swing(q)) * 24);
        return { left: reach(p), right: reach(p + 0.5), leftLeg: kick(p + 0.5), rightLeg: kick(p), head: { nod: -44, turn: swing(p) * 8 }, torso: { lean: -10, side: swing(p) * 8 }, whole: { rest: 1, tip: 88 } };
      }, "doubt"),
      loop: true, seconds: 1.4, speed: 0.7,
    },
  },
  swimFree: {
    moment: 0.3, around: -60, name: ["自由式", "Front crawl"],
    motion: {
      keys: evenly(12, 1.4, (p, i) => ({
        ...lying(84 + swing(p * 2) * 2), left: crawlArm(p), right: crawlArm((p + 0.5) % 1), leftLeg: leg(i % 4 < 2 ? 10 : -14, i % 4 < 2 ? 4 : 18, -50), rightLeg: leg(i % 4 < 2 ? -14 : 10, i % 4 < 2 ? 18 : 4, -50),
        // To breathe it turns to the camera.
        fly: 0.2, head: { nod: -20, turn: -30 - swing(p, 0.35) * 26 }, torso: { turn: swing(p, -0.15) * 16 },
      })),
      loop: true, seconds: 1.4, speed: 2.4,
    },
  },
  swimFrog: {
    moment: 0.75, around: -50, name: ["蛙式", "Breaststroke"],
    motion: {
      keys: ([
        [0, 172, 30, 4, 0, 0, 0, 86, -20], [0.4, 170, 30, 4, 0, 0, 0, 86, -20], [0.7, 112, 30, 24, 4, 20, 6, 78, -34], [0.95, 50, 82, 110, 24, 84, 20, 68, -44], [1.2, 96, 84, 76, 52, 118, 40, 76, -34], [1.4, 160, 60, 16, 14, 30, 46, 84, -22],
      ] as const).map(([at, lift, toward, bend, hip, knee, out, tip, nod]): Key => ({ at, pose: { ...arms(open(lift, toward, bend, { reach: 0.6, roll: 60 })), ...legs(leg(hip, knee, knee > 60 ? 10 : -50, out)), fly: 0.2 + (86 - tip) * 0.002, head: { nod }, whole: { tip } } })),
      loop: true, seconds: 1.7, speed: 1.6,
    },
  },
  pickItem: {
    moment: 2, around: -20, name: ["撿起東西舉高", "Found something"],
    motion: {
      keys: [
        { at: 0, mood: "surprised", pose: { head: { nod: 22 } } },
        ...[0.7, 0.9].map((at, i): Key => ({ at, mood: "surprised", over: i ? 0.2 : 0.6, pose: { left: arm(34, 40, 40), right: on("right", "floor", [16, 12, 60], { fingers: [0, -0.5, 1], palm: [0.3, -1, 0] }), leftLeg: leg(100, 116, 0, 10), rightLeg: leg(36, 122, -34, 6), head: { nod: 16 }, torso: { lean: 34 } } })),
        { at: 1.35, mood: "surprised", over: 0.4, pass: true, pose: { ...arms(arm(50, 84, 70, { hand: "open", roll: -80 })), ...legs(leg(20, 34)), head: { nod: 6 }, torso: { lean: 8 } } },
        { at: 1.75, mood: "smile", ease: "out", pose: { ...arms(open(142, 0, 62, { reach: 1, roll: -90, twist: -90 })), ...legs(leg(0, 0, -16, 6)), head: { nod: -22 }, torso: { lean: -6 } } },
        { at: 2.9, mood: "smile", over: 0.4, pose: { ...arms(open(139, 0, 66, { reach: 1, roll: -90, twist: -90 })), ...legs(leg(0, 0, 0, 6)), head: { nod: -18 }, torso: { lean: -4 } } },
      ],
      props: [{ is: "gem", path: [{ at: 0.89, front: 0.3, left: -0.05 }, { at: 0.9, on: "right" }, { at: 1.2, on: "right" }, { at: 1.4, on: "hands" }, { at: 3, on: "hands" }] }],
      seconds: 3.3,
    },
  },
  dance: {
    moment: 0.25, around: 15, name: ["開心跳舞", "Dance"],
    motion: {
      keys: evenly(8, 2, (_, i) => {
        const side = i % 4 < 2 ? 1 : -1;
        const dip = i % 2;
        const high = open(140 - dip * 14, 0, 40, { reach: 0.6 });
        const low = arm(46, 70, 96 - dip * 20, { hand: "fist" });
        const [step, stay] = [leg(6 + dip * 6, 14 + dip * 26, -14, 16), leg(dip * 14, 6 + dip * 26, 0, 6)];
        return { left: side > 0 ? high : low, right: side > 0 ? low : high, leftLeg: side > 0 ? stay : step, rightLeg: side > 0 ? step : stay, facing: 0, head: { tilt: side * -8, nod: dip * 8 }, torso: { lean: dip * 6, side: side * (10 - dip * 4), turn: side * 14 } };
      }, "smile"),
      loop: true, seconds: 2, speed: 0,
    },
  },
} satisfies Library);
