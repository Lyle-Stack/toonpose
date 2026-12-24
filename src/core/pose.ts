import type { Vec } from "./math";

/** Everything is in degrees and in words, so that a person or an AI can write it. */
export interface Pose {
  /** Where the whole figure looks: 0 to the front, 90 to its left. */
  facing?: number;
  /** Forward, to its left, and turned to its left. */
  torso?: { lean?: number; side?: number; turn?: number };
  head?: { nod?: number; tilt?: number; turn?: number };
  left?: Arm;
  right?: Arm;
  leftLeg?: Leg;
  rightLeg?: Leg;
  /** Off the ground: 1 is as high as its legs are long. */
  lift?: number;
}

export interface Arm {
  /** Upper arm: 0 hangs, 90 is level, 180 is straight up. */
  lift?: number;
  /** Which way it is lifted: 0 to the side, 90 to the front, over 90 across the body. */
  toward?: number;
  /** Turned around itself: positive is inward, -90 puts the hand up when the arm is level. */
  twist?: number;
  /** The elbow. It has no other direction to go wrong in. */
  bend?: number;
  /** Forearm: 0 thumb up front, 90 back of the hand to the front, -90 palm to the front. */
  roll?: number;
  /** Positive toward the palm. */
  wrist?: number;
  hand?: Hand;
  /** Put the fingertips here instead. The angles are then worked out for the body. */
  touch?: Touch;
}
export type Hand = "relaxed" | "open" | "fist" | "point";
export interface Touch {
  at: Spot;
  /** Out of the body's left, up and front, from that spot. */
  offset?: Vec;
  /** Where the fingers point, the same way. */
  fingers: Vec;
  /** Where the palm looks. */
  palm: Vec;
}
export type Spot = "nose" | "chin" | "chest" | "belly" | "leftArm" | "rightArm";

export interface Leg {
  lift?: number;
  toward?: number;
  twist?: number;
  /** The knee. */
  bend?: number;
  /** The foot stays level by itself. Positive is toes up, negative is heel up. */
  foot?: number;
}

type Range = readonly [number, number];
/** What a person can do. Nothing is drawn outside of it, not even half way between two poses. */
export const LIMITS = {
  arm: {
    bend: [0, 150],
    lift: [0, 175],
    roll: [-90, 90],
    toward: [-60, 135],
    twist: [-95, 95],
    wrist: [-70, 75],
    wristSide: [-30, 20],
  },
  head: { nod: [-45, 45], tilt: [-40, 40], turn: [-75, 75] },
  leg: { ankle: [-40, 50], bend: [0, 150], twist: [-40, 40] },
  torso: { lean: [-25, 80], side: [-35, 35], turn: [-45, 45] },
} as const satisfies Record<string, Record<string, Range>>;

/** How far a leg goes depends on the way: far to the front, hardly to the back. */
export function legLift(toward: number): number {
  const front = Math.sin((toward * Math.PI) / 180);
  return front >= 0 ? 60 + 60 * front : 60 + 25 * front;
}
