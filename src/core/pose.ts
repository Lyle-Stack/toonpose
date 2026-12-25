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
  /** All of it turned, as one piece. Plain numbers: from 0 to 360 it goes once around. */
  whole?: Whole;
  /**
   * In the air: the middle of the body this much higher than when it stands, in
   * heights of the figure: 0.2 is a good jump. Unlike `lift` it does not matter what the legs do, so a flip goes
   * up and down on one line. Never through the ground.
   */
  fly?: number;
  /** Sits: 1 is as high as a chair for this body. The feet do not carry it then. */
  seat?: number;
  /** Hangs from its hands: they hold on to something this high, in heights of the figure. 1.25 is well over the head. */
  hang?: number;
  /** Jumped or slid this far by then, in leg lengths, on top of what its steps do. */
  go?: { left?: number; front?: number };
  wings?: Wings;
  /** Only for one of two, see `Pair`: this far on the way to where the other one stands. 1 is there, 2 as far behind it. */
  cross?: number;
  /** Only for one of two: its hips are on the other one, who carries it. */
  ride?: Ride;
}
/** Seen from that part of the other one: left, up and front, in sizes of the hand. */
export interface Ride {
  at: Exclude<HoldSpot, "middle">;
  offset?: Vec;
  /** The same in sizes of the head, for what a large head needs more. */
  heads?: Vec;
}
export interface Whole {
  /** Head over heels, forward. */
  tip?: number;
  /** Over to its left, like a cartwheel. */
  side?: number;
  /** Around its own length, to its left. */
  spin?: number;
  /** 1 lies down: it leans until both its ends are on the ground, however large the head is. */
  rest?: number;
}
export interface Wings {
  /** 0 is folded on the back, 1 is spread. */
  open?: number;
  /** To the front, or down when it lies in the air. Below 0 to the back. */
  flap?: number;
  /** Toward the head. */
  raise?: number;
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
  /** The same on somebody else. Only for one of two, see `Pair`. */
  hold?: Hold;
  /** 1 makes the arm long enough to get past the head. Nothing happens if it already is. */
  reach?: number;
}
export type Hand = "relaxed" | "open" | "fist" | "point" | "thumb" | "peace";
export interface Touch {
  at: Spot;
  /** Out of the body's left, up and front, from that spot. On a desk or the floor: up is really up. */
  offset?: Vec;
  /** Where the fingers point, the same way. */
  fingers: Vec;
  /** Where the palm looks. */
  palm: Vec;
}
/** Seen from the other one: `offset`, `fingers` and `palm` are out of the left, up and front of that part. */
export interface Hold extends Omit<Touch, "at"> {
  at: HoldSpot;
}
export type HoldSpot =
  | "leftCheek" | "rightCheek" | "crown" | "neck" | "chest" | "belly" | "back" | "leftShoulder" | "rightShoulder"
  | "leftArm" | "rightArm" | "leftHand" | "rightHand" | "leftKnee" | "rightKnee"
  /** Half way between the two, as high as the belly. Here front is to the other one, wherever it looks. */
  | "middle";
export type Spot =
  | "nose" | "mouth" | "chin" | "eyes" | "crown" | "leftEar" | "rightEar"
  | "chest" | "belly" | "leftArm" | "rightArm" | "leftHip" | "rightHip" | "leftKnee" | "rightKnee"
  /** In front of the hand's own shoulder: on a desk, or on the floor under it. */
  | "desk" | "floor";

export interface Leg {
  lift?: number;
  toward?: number;
  twist?: number;
  /** The knee. */
  bend?: number;
  /** The foot stays level by itself. Positive is toes up, negative is heel up. */
  foot?: number;
  /** 1 makes it long enough to lie over the other knee, 0 leaves it as long as it is. */
  reach?: number;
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
  leg: { ankle: [-40, 50], bend: [0, 150], twist: [-130, 40] },
  torso: { lean: [-25, 80], side: [-35, 35], turn: [-45, 45] },
} as const satisfies Record<string, Record<string, Range>>;

/** How far a leg goes depends on the way: far to the front, less to the side, least to the back. */
export const legLift = (toward: number): number => 90 + 30 * Math.sin((toward * Math.PI) / 180);
