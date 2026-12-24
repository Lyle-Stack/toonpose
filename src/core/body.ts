import { clamp } from "./math";

/** How long and how thick everything is. A pose never depends on these. */
export interface Body {
  head: { width: number; height: number; depth: number };
  neck: number;
  neckWidth: number;
  torso: number;
  /** Half of the width, like the two after it. */
  shoulders: number;
  waist: number;
  hips: number;
  /** Half of the chest, from front to back. */
  depth: number;
  /** How far the belly stands out in front of that. */
  belly: number;
  upperArm: number;
  foreArm: number;
  /** The upper arm and the forearm, all the way through. */
  armWidth: readonly [number, number];
  /** Size, 1 is a hand of 24. */
  hand: number;
  thigh: number;
  shin: number;
  legWidth: readonly [number, number];
  foot: number;
  /** One arm or leg that is thicker or thinner than the other: 1 is the same. */
  only?: Partial<Record<LimbName, number>>;
  /** Drawn like a person: limbs get thinner, and run into the trunk without a line between. */
  isNatural?: boolean;
}
export type LimbName = "leftArm" | "rightArm" | "leftLeg" | "rightLeg";

const toon: Body = {
  armWidth: [12, 11],
  belly: 0,
  depth: 19.2,
  foot: 0.95,
  foreArm: 28,
  hand: 1,
  head: { depth: 146, height: 180, width: 142 },
  hips: 26,
  legWidth: [16, 14],
  neck: 6,
  neckWidth: 18.5,
  shin: 27,
  shoulders: 30,
  thigh: 31,
  torso: 80,
  upperArm: 30,
  waist: 27.4,
};

export const BODIES = {
  toon: toon,
  longLegs: { ...toon, legWidth: [14, 12], shin: 86, thigh: 90 },
  real: {
    armWidth: [22, 18],
    belly: 0,
    depth: 26,
    foot: 1.7,
    foreArm: 64,
    hand: 1.45,
    head: { depth: 58, height: 66, width: 50 },
    hips: 35,
    isNatural: true,
    legWidth: [34, 23],
    neck: 14,
    neckWidth: 23,
    shin: 104,
    shoulders: 38,
    thigh: 108,
    torso: 128,
    upperArm: 74,
    waist: 29,
  },
} satisfies Record<string, Body>;

const both = ([a, b]: readonly [number, number], k = 1): readonly [number, number] => [a * k, b * k];
/** `side` is 1 for its left, -1 for its right. */
export const armWidth = (body: Body, side: number) => both(body.armWidth, body.only?.[side > 0 ? "leftArm" : "rightArm"]);
export const legWidth = (body: Body, side: number) => both(body.legWidth, body.only?.[side > 0 ? "leftLeg" : "rightLeg"]);
export const shoulderX = (body: Body, side: number) => body.shoulders + armWidth(body, side)[0] / 2 - 4;
/** Thick thighs stand further apart. */
export const hipX = (body: Body, side: number) => Math.max(body.hips * 0.5, legWidth(body, side)[0] * 0.5);

/** From the hip to the floor when it stands. */
export const hipHeight = (body: Body) => body.thigh + body.shin + body.foot * 7;
/** From the floor to the top of the head. */
export const tallOf = (body: Body) => hipHeight(body) + body.torso + body.neck + body.head.height;
/** The top of a chair that fits, and how far above it the hips are. */
export const seatHeight = (body: Body) => body.shin + body.foot * 7 - seatPad(body);
export const seatPad = (body: Body) => Math.max(body.legWidth[0] * 0.5, body.torso * 0.1);
/** The top of a desk that fits to that chair. */
export const deskHeight = (body: Body) => seatHeight(body) + body.torso * 0.5;

/** All of these are times: 1 changes nothing, 2 is twice as much. */
export interface Change {
  long?: Partial<Record<"head" | "neck" | "torso" | "arms" | "hands" | "legs" | "feet", number>>;
  wide?: Partial<Record<"all" | "neck" | "torso" | "belly" | "arms" | "legs" | LimbName, number>>;
}
/** The same body, longer, shorter, thicker or thinner. */
export function reshape(body: Body, { long = {}, wide = {} }: Change): Body {
  const { head = 1, neck = 1, torso = 1, arms = 1, hands = 1, legs = 1, feet = 1 } = long;
  const all = wide.all ?? 1;
  const trunk = all * (wide.torso ?? 1);
  const belly = trunk * (wide.belly ?? 1);
  const armsWide = all * (wide.arms ?? 1);
  const only = (name: LimbName) => (body.only?.[name] ?? 1) * (wide[name] ?? 1);
  return {
    armWidth: both(body.armWidth, armsWide),
    belly: Math.max(0, body.belly + body.depth * 0.7 * (belly - 1)),
    depth: body.depth * trunk,
    foot: body.foot * feet,
    foreArm: body.foreArm * arms,
    // A thick arm with a tiny hand looks like a stump.
    hand: body.hand * hands * armsWide ** 0.3,
    head: { depth: body.head.depth * head, height: body.head.height * head, width: body.head.width * head },
    hips: body.hips * trunk,
    isNatural: body.isNatural,
    legWidth: both(body.legWidth, all * (wide.legs ?? 1)),
    // A little more than nothing, or 1.5 times nothing is still nothing.
    neck: Math.max(0, body.neck * neck + (neck - 1) * 12),
    neckWidth: body.neckWidth * clamp(all, 0.6, 2) * (wide.neck ?? 1),
    only: { leftArm: only("leftArm"), leftLeg: only("leftLeg"), rightArm: only("rightArm"), rightLeg: only("rightLeg") },
    shin: body.shin * legs,
    // The bones of the shoulders grow less than what is on them.
    shoulders: body.shoulders * Math.sqrt(trunk),
    thigh: body.thigh * legs,
    torso: body.torso * torso,
    upperArm: body.upperArm * arms,
    waist: body.waist * belly,
  };
}
