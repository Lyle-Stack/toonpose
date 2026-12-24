import type { Pose, Spot, Touch } from "./core/pose";

type Way = Omit<Touch, "at">;
const DOWN = [0, -1, 0] as const;
const BACK = [0, 0, -1] as const;
/** How a hand comes to each spot when nothing else is said, for the hand of that side, or the left one. */
export const TOUCH: Record<Spot, Way> = {
  belly: { fingers: [-1, 0, 0.1], palm: BACK },
  chest: { fingers: [-0.9, 0.3, 0], palm: BACK },
  chin: { fingers: [-0.5, 0.8, -0.1], palm: [-0.4, 0.2, -0.9] },
  crown: { fingers: [-1, 0.1, 0], palm: DOWN },
  desk: { fingers: [-0.15, 0, 1], palm: DOWN },
  eyes: { fingers: [-0.3, 0.95, -0.1], palm: BACK },
  floor: { fingers: [0, 0, 1], palm: DOWN },
  leftArm: { fingers: [1, 0.1, -0.2], palm: BACK },
  leftEar: { fingers: [-0.1, 0.95, -0.2], palm: [-1, 0, 0] },
  leftHip: { fingers: [-0.3, -0.5, 0.8], palm: [-1, 0, 0] },
  leftKnee: { fingers: [-0.1, -0.4, 0.9], palm: DOWN },
  mouth: { fingers: [-0.6, 0.6, -0.2], palm: BACK },
  nose: { fingers: [-0.45, 0.85, -0.2], palm: [-0.5, -0.2, -0.8] },
  rightArm: { fingers: [-1, 0.15, 0], palm: BACK },
  rightEar: { fingers: [0.1, 0.95, -0.2], palm: [1, 0, 0] },
  rightHip: { fingers: [0.3, -0.5, 0.8], palm: [1, 0, 0] },
  rightKnee: { fingers: [0.1, -0.4, 0.9], palm: DOWN },
};
const OF_RIGHT: readonly Spot[] = ["leftArm", "rightEar", "rightHip", "rightKnee"];
/** The same for one hand: the other one comes as in a mirror. */
export function touchOf(at: Spot, side: "left" | "right"): Way {
  const { fingers, palm } = TOUCH[at];
  if (OF_RIGHT.includes(at) === (side === "right")) return { fingers, palm };
  return { fingers: [0 - fingers[0], fingers[1], fingers[2]], palm: [0 - palm[0], palm[1], palm[2]] };
}

export const wave = (twist: number): Pose => ({
  head: { tilt: 6 },
  left: { bend: 50, hand: "open", lift: 98, roll: 70, toward: 22, twist, wrist: 0 },
  torso: { side: -3 },
});
export const nose: Pose = {
  head: { nod: 4, tilt: -5 },
  left: { hand: "point", touch: { at: "nose", ...TOUCH.nose } },
};
export const folded: Pose = {
  head: { nod: 3, tilt: 5 },
  // The left one lies on the other arm, the right hand is tucked in behind.
  left: { hand: "relaxed", touch: { at: "rightArm", fingers: [-1, 0.15, 0], offset: [-1, 0, 8], palm: [0, 0, -1] } },
  right: { hand: "relaxed", touch: { at: "leftArm", fingers: [1, 0.1, -0.2], offset: [-2, -9, -9], palm: [0, 0, -1] } },
};
export const crouch: Pose = {
  left: { bend: 30, lift: 30, toward: -50 },
  leftLeg: { bend: 95, lift: 55, toward: 80 },
  right: { bend: 30, lift: 30, toward: -50 },
  rightLeg: { bend: 95, lift: 55, toward: 80 },
  torso: { lean: 28 },
};
const up = { bend: 20, hand: "open", lift: 150, roll: 0, toward: 10 } as const;
export const cheer: Pose = { head: { nod: -8 }, left: up, right: up };

export const POSES = {
  stand: {},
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
