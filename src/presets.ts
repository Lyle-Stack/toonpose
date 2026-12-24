import type { Motion } from "./core/motion";
import type { Pose, Spot, Touch } from "./core/pose";

/** How a hand comes to each spot when nothing else is said, for the left one. */
export const TOUCH: Record<Spot, Omit<Touch, "at">> = {
  belly: { fingers: [-1, 0, 0.1], palm: [0, 0, -1] },
  chest: { fingers: [-0.9, 0.3, 0], palm: [0, 0, -1] },
  chin: { fingers: [-0.5, 0.8, -0.1], palm: [-0.4, 0.2, -0.9] },
  leftArm: { fingers: [1, 0.1, -0.2], palm: [0, 0, -1] },
  nose: { fingers: [-0.45, 0.85, -0.2], palm: [-0.5, -0.2, -0.8] },
  rightArm: { fingers: [-1, 0.15, 0], palm: [0, 0, -1] },
};

const stand: Pose = {};
const wave = (twist: number): Pose => ({
  head: { tilt: 6 },
  left: { bend: 50, hand: "open", lift: 98, roll: 70, toward: 22, twist, wrist: 0 },
  torso: { side: -3 },
});
const nose: Pose = {
  head: { nod: 4, tilt: -5 },
  left: { hand: "point", touch: { at: "nose", ...TOUCH.nose } },
};
const folded: Pose = {
  head: { nod: 3, tilt: 5 },
  // The left one lies on the other arm, the right hand is tucked in behind.
  left: { hand: "relaxed", touch: { at: "rightArm", fingers: [-1, 0.15, 0], offset: [-1, 0, 8], palm: [0, 0, -1] } },
  right: { hand: "relaxed", touch: { at: "leftArm", fingers: [1, 0.1, -0.2], offset: [-2, -9, -9], palm: [0, 0, -1] } },
};
const crouch: Pose = {
  left: { bend: 30, lift: 30, toward: -50 },
  leftLeg: { bend: 95, lift: 55, toward: 80 },
  right: { bend: 30, lift: 30, toward: -50 },
  rightLeg: { bend: 95, lift: 55, toward: 80 },
  torso: { lean: 28 },
};
const up = { bend: 20, hand: "open", lift: 150, roll: 0, toward: 10 } as const;
const cheer: Pose = { head: { nod: -8 }, left: up, right: up };
// Down, leaving the ground, coming down on it, and giving way.
const ready = { bend: 76, lift: 44, toward: 80 };
const back = { bend: 30, lift: 25, toward: -40 };
const reach = { bend: 40, lift: 70, toward: 40 };
const sink = { bend: 30, hand: "open", lift: 100, toward: 20 } as const;
const balance = { bend: 40, lift: 62, toward: 30 };
const toes = { foot: -30 };
const soft = { bend: 16, lift: 8, toward: 80 };
const landed = { bend: 60, lift: 34, toward: 80 };

export const POSES = {
  stand,
  wave: wave(-78),
  point: { head: { turn: 20 }, left: { bend: 6, hand: "point", lift: 88, roll: 40, toward: 30 }, torso: { turn: 8 } },
  foldArms: folded,
  touchNose: nose,
  think: { head: { nod: 6, tilt: 6 }, left: { hand: "point", touch: { at: "chin", ...TOUCH.chin } }, right: { hand: "relaxed", touch: { at: "leftArm", ...TOUCH.leftArm, offset: [-8, -14, -4] } } },
  cheer,
  sit: { left: { bend: 70, lift: 30, toward: 85 }, leftLeg: { bend: 90, lift: 88, toward: 82 }, right: { bend: 70, lift: 30, toward: 85 }, rightLeg: { bend: 90, lift: 88, toward: 82 } },
  crouch,
  kick: { left: { bend: 40, hand: "fist", lift: 45, toward: -30 }, leftLeg: { bend: 8, foot: 20, lift: 75, toward: 90 }, right: { bend: 70, hand: "fist", lift: 45, toward: 70 }, rightLeg: { bend: 12 }, torso: { lean: -14 } },
} satisfies Record<string, Pose>;

export const MOTIONS = {
  wave: {
    keys: [
      { at: 0, mood: "calm", over: 0, pose: stand },
      { at: 0.9, mood: "smile", over: 0.6, pose: wave(-78) },
      { at: 1.2, mood: "smile", over: 0.3, pose: wave(-52) },
      { at: 1.5, mood: "smile", over: 0.3, pose: wave(-92) },
      { at: 1.8, mood: "smile", over: 0.3, pose: wave(-52) },
      { at: 2.1, mood: "smile", over: 0.3, pose: wave(-92) },
      { at: 2.4, mood: "smile", over: 0.3, pose: wave(-70) },
      { at: 3.4, mood: "calm", over: 0.7, pose: stand },
    ],
    seconds: 3.9,
  },
  touchNose: {
    keys: [
      { at: 0, mood: "calm", over: 0, pose: stand },
      { at: 1.1, mood: "doubt", over: 0.8, pose: nose },
      { at: 1.5, mood: "doubt", over: 0.3, pose: { ...nose, head: { nod: 8, tilt: -9 } } },
      { at: 1.9, mood: "doubt", over: 0.3, pose: nose },
      { at: 3.2, mood: "calm", over: 0.7, pose: stand },
    ],
    seconds: 3.8,
  },
  foldArms: {
    keys: [
      { at: 0, mood: "calm", over: 0, pose: stand },
      { at: 1.2, mood: "doubt", over: 0.8, pose: folded },
      { at: 2, mood: "doubt", over: 0.6, pose: { ...folded, head: { nod: 5, tilt: -6 } } },
      { at: 3.6, mood: "calm", over: 0.8, pose: stand },
    ],
    seconds: 4.2,
  },
  walk: gait({
    arm: [[24, -60, 14], [20, -60, 14], [6, -10, 16], [16, 75, 24], [25, 85, 32], [21, 85, 30], [6, 40, 22], [16, -55, 16]],
    leg: [[21, 11, 5], [20, 22, -4], [6, 15, -4], [-9, 7, -2], [-15, 9, -10], [-7, 37, -29], [14, 53, -5], [29, 18, 12]],
    seconds: 1.05,
    step: [{ at: 0, lean: 3 }, { at: 0.2, lean: 4 }, { at: 0.5, lean: 3 }, { at: 0.8, lean: 2 }],
    twist: 6,
  }),
  run: gait({
    arm: [[48, -60, 95], [42, -60, 95], [20, -20, 92], [24, 70, 88], [33, 80, 84], [36, 80, 82], [31, 75, 84], [12, 40, 90], [30, -55, 92], [44, -60, 95]],
    leg: [[28, 29, 10], [22, 43, 2], [5, 39, -5], [-21, 12, -21], [-20, 28, -50], [-14, 70, -25], [12, 105, -15], [38, 104, -5], [48, 72, 0], [39, 33, 8]],
    seconds: 0.66,
    step: [{ at: 0, lean: 11 }, { at: 0.2, lean: 13 }, { at: 0.45, lean: 13 }, { at: 0.68, lean: 11 }, { at: 0.84, lean: 10, lift: 0.08 }],
    twist: 9,
  }),
  walkInAndWave: {
    keys: [
      { at: 0, loop: "walk", pose: { facing: 70 } },
      { at: 3, over: 0.5, pose: { facing: 0 } },
      { at: 3.6, mood: "smile", over: 0.55, pose: wave(-78) },
      { at: 3.9, mood: "smile", over: 0.3, pose: wave(-52) },
      { at: 4.2, mood: "smile", over: 0.3, pose: wave(-92) },
      { at: 4.5, mood: "smile", over: 0.3, pose: wave(-70) },
      { at: 5.4, mood: "calm", over: 0.6, pose: stand },
    ],
    seconds: 6,
  },
  jump: {
    keys: [
      { at: 0, pose: stand },
      { at: 0.4, over: 0.4, pose: { ...crouch, left: back, leftLeg: ready, right: back, rightLeg: ready } },
      { at: 0.8, ease: "in", mood: "smile", over: 0.4, pose: { left: reach, leftLeg: toes, right: reach, rightLeg: toes } },
      { at: 1.08, ease: "out", mood: "smile", over: 0.28, pose: { ...cheer, leftLeg: toes, lift: 0.4, rightLeg: { bend: 40, lift: 15, toward: 80 } } },
      { at: 1.4, ease: "in", mood: "smile", over: 0.32, pose: { left: sink, leftLeg: soft, right: sink, rightLeg: soft } },
      { at: 1.62, ease: "out", over: 0.22, pose: { left: balance, leftLeg: landed, right: balance, rightLeg: landed, torso: { lean: 15 } } },
      { at: 2.14, over: 0.45, pose: stand },
    ],
    seconds: 2.5,
  },
} satisfies Record<string, Motion>;

/**
 * A walk or a run: one leg and the arm on the same side through one round of
 * two steps. The other side does the same, one step later.
 */
function gait({ arm, leg, seconds, step, twist }: {
  /** Lift, toward and elbow. */
  arm: [number, number, number][];
  /** Hip to the front, knee, and foot. */
  leg: [number, number, number][];
  seconds: number;
  /** The keys of one step, from 0 when the heel lands to 1 when the other one does. */
  step: { at: number; lean: number; lift?: number }[];
  /** The shoulders go against the hips. */
  twist: number;
}): Motion {
  const n = step.length;
  const legOf = ([hip, bend, foot]: [number, number, number]) => ({ bend, foot, lift: Math.abs(hip), toward: hip < 0 ? -90 : 90 });
  const armOf = ([lift, toward, bend]: [number, number, number]) => ({ bend, hand: "fist" as const, lift, toward });
  return {
    keys: [...step, ...step].map(({ at, lean, lift = 0 }, i) => {
      const other = (i + n) % (2 * n);
      const turned = -Math.cos(((at + (i < n ? 0 : 1)) * Math.PI)) * twist;
      return {
        at: ((at + (i < n ? 0 : 1)) / 2) * seconds,
        mood: "calm" as const,
        pose: { head: { turn: -turned }, left: armOf(arm[i]!), leftLeg: legOf(leg[i]!), lift, right: armOf(arm[other]!), rightLeg: legOf(leg[other]!), torso: { lean, turn: turned } },
      };
    }),
    loop: true,
    seconds,
  };
}
