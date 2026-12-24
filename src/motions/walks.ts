import type { Key, Mood, Motion } from "../core/motion";
import type { Pose } from "../core/pose";
import { STAIR } from "../core/props";
import { touchOf } from "../poses";
import type { Library } from "./entry";
import { arm, arms, gone, leg, legTo, legs, phone, tidy } from "./entry";

/** Leans back on a straight leg, arms out. */
const SKID: Pose = { left: arm(72, 30, 20, { hand: "open" }), right: arm(78, -20, 26, { hand: "open" }), leftLeg: leg(44, 10, 18), rightLeg: leg(22, 58, 4), head: { nod: 6 } };

/** One leg and the arm on the same side through one round of two steps. The other side does the same, one step later. */
interface Gait {
  /** Lift, toward and elbow. */
  arm: readonly (readonly [number, number, number])[];
  /** Hip to the front, knee, and foot. */
  leg: readonly (readonly [number, number, number])[];
  seconds: number;
  /** The keys of one step, from 0 when the heel lands to 1 when the other one does. */
  step: readonly { at: number; lean: number; lift?: number }[];
  /** The shoulders go against the hips. */
  twist: number;
}
const WALK: Gait = {
  arm: [[24, -60, 14], [20, -60, 14], [6, -10, 16], [16, 75, 24], [25, 85, 32], [21, 85, 30], [6, 40, 22], [16, -55, 16]],
  leg: [[21, 11, 5], [20, 22, -4], [6, 15, -4], [-9, 7, -2], [-15, 9, -10], [-7, 37, -29], [14, 53, -5], [29, 18, 12]],
  seconds: 1.05,
  step: [{ at: 0, lean: 3 }, { at: 0.2, lean: 4 }, { at: 0.5, lean: 3 }, { at: 0.8, lean: 2 }],
  twist: 6,
};
const RUN: Gait = {
  arm: [[48, -60, 95], [42, -60, 95], [20, -20, 92], [24, 70, 88], [33, 80, 84], [36, 80, 82], [31, 75, 84], [12, 40, 90], [30, -55, 92], [44, -60, 95]],
  leg: [[28, 29, 10], [22, 43, 2], [5, 39, -5], [-21, 12, -21], [-20, 28, -50], [-14, 70, -25], [12, 105, -15], [38, 104, -5], [48, 72, 0], [39, 33, 8]],
  seconds: 0.66,
  step: [{ at: 0, lean: 11 }, { at: 0.2, lean: 13 }, { at: 0.45, lean: 13 }, { at: 0.68, lean: 11 }, { at: 0.84, lean: 10, lift: 0.08 }],
  twist: 9,
};
/** Knees up to the hips, straight arms. */
const MARCH: Gait = {
  arm: [[42, -60, 6], [36, -60, 6], [10, -30, 6], [30, 82, 8], [62, 88, 8], [52, 88, 8], [14, 60, 6], [30, -55, 6]],
  leg: [[14, 4, 0], [10, 6, 0], [0, 0, 0], [-9, 2, -8], [-12, 10, -16], [24, 60, -20], [82, 88, -6], [60, 48, 0]],
  seconds: 1.1,
  step: [{ at: 0, lean: 0 }, { at: 0.2, lean: 0 }, { at: 0.5, lean: 0 }, { at: 0.8, lean: 0 }],
  twist: 4,
};
/** Down on soft knees, and each foot goes up high before it is put down on its toes. */
const SNEAK: Gait = {
  arm: [[50, 80, 105], [50, 80, 108], [54, 82, 112], [60, 84, 112], [62, 84, 108], [60, 84, 105], [56, 82, 102], [52, 80, 102]],
  leg: [[42, 34, -22], [40, 46, -8], [30, 48, 0], [14, 42, 0], [4, 40, -12], [36, 92, -28], [70, 100, -26], [62, 62, -28]],
  seconds: 1.9,
  step: [{ at: 0, lean: 22 }, { at: 0.2, lean: 25 }, { at: 0.5, lean: 22 }, { at: 0.8, lean: 19 }],
  twist: 5,
};
interface Change {
  seconds?: number;
  /** Times: how far the legs go, the knees and the arms. */
  hip?: number;
  knee?: number;
  swing?: number;
  /** Degrees more. */
  lean?: number;
  twist?: number;
  mood?: Mood;
  /** Over what the gait does, at each part of the round. */
  more?: Pose | ((part: number) => Pose);
}


function gait({ arm, leg, seconds, step, twist }: Gait, { hip = 1, knee = 1, swing = 1, lean = 0, mood = "calm", more = {}, ...other }: Change = {}): Motion {
  const n = step.length;
  const long = other.seconds ?? seconds;
  const legOf = ([h, bend, foot]: readonly [number, number, number]) => ({ bend: bend * knee, foot, lift: Math.abs(h * hip), toward: h < 0 ? -90 : 90 });
  const armOf = ([lift, toward, bend]: readonly [number, number, number]) => ({ bend, hand: "fist" as const, lift: lift * swing, toward });
  return {
    keys: [...step, ...step].map((s, i) => {
      const part = (s.at + (i < n ? 0 : 1)) / 2;
      const turned = -Math.cos(part * 2 * Math.PI) * (other.twist ?? twist);
      const next = (i + n) % (2 * n);
      const own = typeof more === "function" ? more(part) : more;
      const pose: Pose = { left: armOf(arm[i]!), leftLeg: legOf(leg[i]!), lift: s.lift ?? 0, right: armOf(arm[next]!), rightLeg: legOf(leg[next]!), ...own };
      return { at: part * long, mood, pose: { ...pose, head: { turn: -turned, ...own.head }, torso: { lean: s.lean + lean, turn: turned, ...own.torso } } };
    }),
    loop: true,
    seconds: long,
  };
}
const round = (part: number, by = 0) => Math.cos((part + by) * 2 * Math.PI);

const hold: Pose = arms(arm(34, 88, 78, { hand: "open", roll: 0, wrist: 0 }));
const walking = gait(WALK);
/** One foot stays on its step for half of the round, and then goes up two of them. */
const stairs: Motion = {
  climb: (2 * STAIR[0]) / 1.4,
  keys: Array.from({ length: 12 }, (_, i): Key => {
    const p = i / 12;
    // Where a foot is in the world, in leg lengths, if it lands on step 0 at 0.
    const foot = (q: number): [number, number] => {
      if (q < 0.5) return [0, 0];
      const s = (q - 0.5) * 2;
      const far = s * s * (3 - 2 * s);
      return [far * 2 * STAIR[1], Math.min(1, s * 1.45) * 2 * STAIR[0] + Math.sin(Math.min(1, s * 1.1) * Math.PI) * 0.07];
    };
    const [a, b] = [foot(p), p < 0.5 ? foot(p + 0.5).map((v, k) => v - STAIR[1 - k]!) as [number, number] : foot(p - 0.5).map((v, k) => v + STAIR[1 - k]!) as [number, number]];
    const hips = [(p * 2 - 0.3) * STAIR[1], 0.64 + p * 2 * STAIR[0] + Math.sin(p * 4 * Math.PI) * 0.015] as const;
    const at = ([z, y]: [number, number], q: number) => legTo(z - hips[0], y - hips[1], q > 0.38 && q < 0.72 ? -22 : 0);
    return { at: p * 1.4, pose: {
      left: arm(24 - round(p) * 6, round(p) > 0 ? -50 : 80, 50, { hand: "fist" }), leftLeg: at(a, p), lift: Math.max(0, Math.min(a[1], b[1]) - p * 2 * STAIR[0] + STAIR[0]),
      right: arm(24 + round(p) * 6, round(p) > 0 ? 80 : -50, 50, { hand: "fist" }), rightLeg: at(b, (p + 0.5) % 1), torso: { lean: 13, turn: -round(p) * 5 },
    } };
  }),
  loop: true,
  props: [{ by: 0, is: "stairs", on: "rightFoot" }],
  seconds: 1.4,
  speed: (2 * STAIR[1]) / 1.4,
};

export const walks = tidy({
  walk: { moment: 0.02, around: 65, motion: walking, name: ["走路", "Walk"] },
  run: { moment: 0.08, around: 65, motion: gait(RUN), name: ["跑步", "Run"] },
  sprint: { moment: 0.05, around: -65, name: ["全力衝刺", "Sprint"], motion: gait(RUN, { hip: 1.28, knee: 1.12, lean: 9, seconds: 0.63, swing: 1.35, twist: 12 }) },
  jog: { moment: 0.08, around: -60, name: ["慢跑", "Jog"], motion: gait(RUN, { hip: 0.62, knee: 0.66, lean: -6, mood: "smile", seconds: 0.72, swing: 0.6, twist: 6 }) },
  runInPlace: { moment: 0.5, around: -45, name: ["原地跑", "Run in place"], motion: { ...gait(RUN, { lean: -8, seconds: 0.64, swing: 0.9 }), speed: 0 } },
  runSkidStop: {
    moment: 1.6, around: -65, name: ["跑步急剎", "Skid to a stop"],
    motion: {
      keys: [
        { at: 0, loop: "run", mood: "calm" },
        { at: 1.4, mood: "surprised", over: 0.16, pass: true, pose: gone(0.25, { ...SKID, torso: { lean: -8 }, whole: { tip: -14 } }) },
        { at: 1.95, ease: "out", mood: "surprised", pose: gone(1.9, { ...SKID, torso: { lean: -4 }, whole: { tip: -18 } }) },
        // The body goes on when the feet do not.
        { at: 2.3, mood: "surprised", over: 0.3, pose: gone(1.95, { ...arms(arm(62, -40, 24, { hand: "open" })), ...legs(leg(16, 26), leg(-4, 12, -24)), head: { nod: -8 }, torso: { lean: 26 } }) },
        { at: 2.9, mood: "calm", over: 0.45, pose: gone(1.95) },
      ],
      seconds: 3.4,
    },
  },
  runStart: {
    moment: 0.72, around: -65, name: ["起跑", "Start to run"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.55, over: 0.45, pose: { left: arm(40, 80, 80, { hand: "fist" }), leftLeg: leg(8, 62, -36), right: arm(50, -60, 80, { hand: "fist" }), rightLeg: leg(52, 66), head: { nod: -18 }, torso: { lean: 36 } } },
        { at: 0.95, over: 0.24, pass: true, pose: gone(0.1, { left: arm(48, -60, 90, { hand: "fist" }), leftLeg: leg(60, 88), right: arm(44, 85, 90, { hand: "fist" }), rightLeg: leg(-24, 10, -34), head: { nod: -14 }, torso: { lean: 34 } }) },
        { at: 1.2, loop: "run", pose: { go: { front: 0.4 } } },
      ],
      seconds: 2.8,
    },
  },
  runTurnBack: {
    moment: 1.55, around: -60, name: ["跑到一半回頭跑", "Turn and run back"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.4, mood: "surprised", over: 0.16, pass: true, pose: gone(0.25, { ...SKID, torso: { lean: -6 }, whole: { tip: -12 } }) },
        { at: 1.7, mood: "surprised", pass: true, pose: gone(1.05, { ...arms(arm(60, 10, 40, { hand: "open" })), ...legs(leg(40, 62), leg(8, 58, -10)), facing: 70, torso: { lean: 14 } }) },
        { at: 1.95, mood: "surprised", pass: true, pose: gone(1.05, { left: arm(48, 80, 90, { hand: "fist" }), leftLeg: leg(-20, 14, -30), right: arm(46, -60, 90, { hand: "fist" }), rightLeg: leg(52, 84), facing: 165, torso: { lean: 24 } }) },
        { at: 2.15, loop: "run", mood: "surprised", pose: { facing: 180, go: { front: 1.05 } } },
      ],
      seconds: 3.6,
    },
  },
  walkHop: {
    moment: 1.93, around: -65, name: ["走著走著跳起來", "Hop on the way"],
    motion: {
      keys: [
        { at: 0, loop: "walk", mood: "smile" },
        { at: 1.55, mood: "smile", over: 0.22, pose: { ...arms(arm(40, -60, 20)), ...legs(leg(48, 78)), torso: { lean: 22 } } },
        { at: 1.75, mood: "smile", over: 0.18, pass: true, pose: gone(0.1, { ...arms(arm(80, 60, 25)), ...legs(leg(-6, 4, -34), leg(40, 60)), fly: 0.03 }) },
        { at: 1.95, mood: "smile", pass: true, pose: gone(0.75, { ...arms(arm(140, 20, 20, { hand: "open" })), ...legs(leg(-14, 78, -20), leg(42, 88)), fly: 0.14, head: { nod: -8 } }) },
        { at: 2.17, mood: "smile", pass: true, pose: gone(1.4, { ...arms(arm(90, 20, 20, { hand: "open" })), ...legs(leg(18, 16, -10), leg(-4, 24, -20)), fly: 0.01 }) },
        { at: 2.32, mood: "smile", pose: gone(1.5, { ...arms(arm(50, 20, 30)), ...legs(leg(44, 62), leg(28, 62)), torso: { lean: 14 } }) },
        { at: 2.75, loop: "walk", mood: "smile", over: 0.35, pose: { go: { front: 1.5 } } },
      ],
      seconds: 4,
    },
  },
  skip: {
    moment: 0.3, around: -60, name: ["蹦蹦跳跳走", "Skip"],
    motion: {
      // Step, hop on the same foot, and the same on the other one.
      keys: [0, 1].flatMap((side) => ([
        [0, leg(20, 14, 4), leg(-14, 30, -30), 40, 34, 0], [0.16, leg(2, 34), leg(36, 80), 20, 20, 0], [0.32, leg(-4, 4, -36), leg(78, 94, -10), 74, 64, 0.2], [0.46, leg(2, 12, -20), leg(66, 70), 60, 50, 0.1],
      ] as const).map(([at, standing, free, near, far, lift]): Key => {
        const [a, b] = [arm(near, 85, 60, { hand: "fist" }), arm(far, -50, 50, { hand: "fist" })];
        return { at: at + side * 0.6, mood: "smile", pose: side ? { ...arms(a, b), ...legs(free, standing), head: { nod: -4, tilt: 6 }, lift } : { ...arms(b, a), ...legs(standing, free), head: { nod: -4, tilt: -6 }, lift } };
      })),
      loop: true,
      seconds: 1.2,
      speed: 2.6,
    },
  },
  sneak: { moment: 0.55, around: -55, name: ["躡手躡腳", "Sneak"], motion: gait(SNEAK, { mood: "doubt", more: (p) => ({ head: { nod: -10, turn: round(p, 0.1) * 22 } }) }) },
  tiredWalk: {
    moment: 0.3, around: -60, name: ["累到拖著走", "Dragging along"],
    motion: gait(WALK, { hip: 0.62, knee: 0.5, lean: 26, mood: "sad", seconds: 1.8, more: (p) => ({ ...arms(arm(34 + round(p) * 7, 88, 4), arm(34 - round(p) * 7, 88, 4)), head: { nod: 26 + round(p * 2) * 4 }, torso: { side: round(p, 0.75) * 6 } }) }),
  },
  proudWalk: { moment: 0.02, around: -60, name: ["抬頭挺胸大步走", "Proud walk"], motion: gait(WALK, { hip: 1.25, knee: 1.15, lean: -9, mood: "smile", more: { head: { nod: -8 } }, seconds: 1.15, swing: 1.7, twist: 9 }) },
  sadWalk: { moment: 0.3, around: -60, name: ["垂頭喪氣走", "Sad walk"], motion: gait(WALK, { hip: 0.66, knee: 0.7, lean: 12, mood: "sad", more: { ...arms(arm(10, 70, 6)), head: { nod: 32 } }, seconds: 1.6 }) },
  walkBackward: {
    moment: 0.3, around: -60, name: ["倒退走", "Walk backward"],
    motion: { ...walking, keys: walking.keys.map((k): Key => ({ ...k, at: k.at ? walking.seconds - k.at : 0, mood: "doubt", pose: { ...k.pose, head: { turn: -36 }, torso: { ...k.pose?.torso, lean: -2 } } })).sort((a, b) => a.at - b.at) },
  },
  walkPhone: {
    moment: 0.3, around: -45, name: ["邊走邊看手機", "Walk and look at the phone"],
    motion: { ...gait(WALK, { hip: 0.8, knee: 0.85, seconds: 1.25, more: { right: phone("right"), head: { nod: 20, turn: -8 } } }), props: [{ is: "phone", on: "right" }] },
  },
  limp: {
    moment: 0.9, around: -55, name: ["一拐一拐走", "Limp"],
    motion: {
      // The left leg stays stiff and only helps for a moment.
      keys: ([
        [0, leg(16, 4), leg(-12, 14, -14), 9, 8], [0.18, leg(4, 2), leg(4, 48, -14), 12, 10], [0.36, leg(-6, 4, -12), leg(24, 18, 6), 4, 6],
        [0.6, leg(-14, 8, -20), leg(14, 26), -3, 14], [0.85, leg(-6, 12, -16, 8), leg(2, 12), -5, 8], [1.1, leg(8, 6, 0, 8), leg(-8, 8), -2, 6],
      ] as const).map(([at, left, right, side, lean]): Key => ({ at, mood: "sad", pose: { ...legs(left, right), left: arm(20, 60, 40), right: arm(26 + lean, 30, 40, { hand: "open" }), head: { nod: 12, tilt: -side }, torso: { lean, side } } })),
      loop: true,
      seconds: 1.35,
    },
  },
  march: { moment: 0.85, around: -60, name: ["踏步行進", "March"], motion: gait(MARCH) },
  tiptoe: {
    moment: 0.3, around: -55, name: ["踮腳走", "On tiptoe"],
    motion: gait({ ...WALK, leg: WALK.leg.map(([h, k]) => [h * 0.6, k * 0.8 + 4, -44]) }, { mood: "doubt", seconds: 1, more: (p) => ({ ...arms(arm(56 + round(p) * 6, 6, 24, { hand: "open" }), arm(56 - round(p) * 6, 6, 24, { hand: "open" })), head: { nod: 8 }, torso: { side: round(p, 0.75) * 3 } }) }),
  },
  climbStairs: { moment: 0.1, around: -65, name: ["爬樓梯", "Up the stairs"], motion: stairs },
  carryBox: {
    moment: 0.02, around: -50, name: ["抱著箱子走", "Carry a box"],
    motion: { ...gait(WALK, { hip: 0.8, lean: -9, seconds: 1.2, more: (p) => ({ ...hold, head: { nod: -2 }, torso: { side: round(p, 0.75) * 3 } }) }), props: [{ is: "box", on: "hands" }] },
  },
  pushWall: {
    moment: 0.4, around: -65, name: ["用力推東西", "Push something heavy"],
    motion: { ...gait(WALK, { hip: 1.1, knee: 1.35, seconds: 1.7, twist: 3, lean: 28, mood: "angry", more: (p) => ({ ...arms(arm(88 + round(p) * 3, 86, 14, { hand: "open", roll: 90, wrist: -60 })), head: { nod: 10 } }) }), props: [{ is: "block", on: "hands", size: 1.1 }] },
  },
  pullRope: {
    moment: 0.3, around: -65, name: ["用力拉繩子", "Pull a rope"],
    motion: {
      keys: ([[0, 88, 6, 60, 80, -14], [0.4, 70, 60, 84, 10, -20], [0.7, 60, 80, 88, 6, -14], [1.1, 84, 10, 70, 60, -20]] as const).map(([at, l, lb, r, rb, tip]): Key => ({
        at, mood: "angry", pose: { left: arm(l, 80, lb, { hand: "fist", roll: 0 }), right: arm(r, 80, rb, { hand: "fist", roll: 0 }), leftLeg: leg(50, 26, 10), rightLeg: leg(22, 60), head: { nod: 10 }, torso: { lean: 6, turn: (r - l) * 0.3 }, whole: { tip } },
      })),
      loop: true,
      props: [{ is: "rope", on: "hands" }],
      seconds: 1.4,
      speed: 0,
    },
  },
  trip: {
    moment: 1.62, around: -65, name: ["絆倒踉蹌", "Trip"],
    motion: {
      keys: [
        { at: 0, loop: "walk" },
        { at: 1.4, mood: "surprised", over: 0.14, pass: true, pose: gone(0.1, { ...arms(arm(60, 60, 20, { hand: "open" })), leftLeg: leg(-26, 34, -40), rightLeg: leg(20, 24), torso: { lean: 24 }, whole: { tip: 10 } }) },
        { at: 1.62, mood: "surprised", pass: true, pose: gone(0.55, { left: arm(104, 60, 14, { hand: "open" }), right: arm(96, 30, 14, { hand: "open" }), leftLeg: leg(-34, 30, -46), rightLeg: leg(10, 30, -20), head: { nod: -14 }, torso: { lean: 30 }, whole: { tip: 24 } }) },
        { at: 1.85, mood: "surprised", pass: true, pose: gone(1.05, { left: arm(80, -20, 20, { hand: "open" }), right: arm(110, 60, 14, { hand: "open" }), leftLeg: leg(66, 58, 6), rightLeg: leg(-20, 24, -36), head: { nod: -12 }, torso: { lean: 28 }, whole: { tip: 16 } }) },
        { at: 2.1, mood: "surprised", pass: true, pose: gone(1.6, { left: arm(100, 50, 14, { hand: "open" }), right: arm(70, -20, 20, { hand: "open" }), leftLeg: leg(-14, 26, -30), rightLeg: leg(58, 62), torso: { lean: 28 }, whole: { tip: 6 } }) },
        { at: 2.4, mood: "surprised", pose: gone(1.9, { ...arms(arm(50, 40, 30, { hand: "open" })), ...legs(leg(34, 50), leg(26, 56)), torso: { lean: 26 } }) },
        { at: 3, mood: "doubt", over: 0.5, pose: gone(1.9, { head: { nod: 12, turn: -50 }, torso: { turn: -24 } }) },
      ],
      seconds: 3.6,
    },
  },
  slip: {
    moment: 1.75, around: -65, name: ["踩到滑倒", "Slip"],
    motion: {
      keys: [
        { at: 0, loop: "walk" },
        { at: 1.4, mood: "surprised", over: 0.14, pass: true, pose: gone(0.3, { ...arms(arm(80, 10, 20, { hand: "open" })), leftLeg: leg(44, 6, 20), rightLeg: leg(8, 34), whole: { tip: -14 } }) },
        { at: 1.62, mood: "surprised", pass: true, pose: gone(0.8, { ...arms(arm(120, 20, 10, { hand: "open" })), leftLeg: leg(80, 10, 20), rightLeg: leg(50, 20, 10), fly: -0.02, head: { nod: 10 }, whole: { tip: -46 } }) },
        { at: 1.85, ease: "in", mood: "surprised", pose: gone(1.1, { ...arms(arm(86, 10, 16, { hand: "open" })), leftLeg: leg(76, 24, 20), rightLeg: leg(56, 40, 10), head: { nod: 24 }, whole: { rest: 1, tip: -82 } }) },
        { at: 2.1, mood: "surprised", over: 0.2, pose: gone(1.15, { ...arms(arm(80, 6, 20, { hand: "open" })), leftLeg: leg(24, 40, 10), rightLeg: leg(16, 30), head: { nod: 8 }, whole: { rest: 1, tip: -88 } }) },
        // Sits up and holds its head.
        { at: 3.1, mood: "sad", over: 0.6, pose: gone(1.15, { ...legs(leg(70, 70, 0, 14)), left: { hand: "relaxed", touch: { at: "crown", ...touchOf("crown", "left"), offset: [6, -4, -14] } }, right: arm(30, -50, 20, { hand: "open" }), head: { nod: 14, tilt: 8 }, torso: { lean: 26 }, whole: { tip: -28 } }) },
      ],
      seconds: 3.8,
    },
  },
} satisfies Library);
