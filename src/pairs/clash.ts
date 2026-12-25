import type { Pose } from "../core/pose";
import { GUARD, arms, gone, leg, legs, on } from "../motions/entry";
import { DOWN, REEL, STEP, fist, hold, once, open, round, still, tidy, to } from "./entry";

const LUNGE: Pose = { leftLeg: leg(38, 44, 0, 6), rightLeg: leg(-26, 12, -34, 10), torso: { lean: 10, turn: 32 } };
const UP = fist(40, 76, 128);
const wind = (go = 0): Pose => gone(go, { ...GUARD, right: fist(48, -46, 108), torso: { lean: 4, turn: -34 } });
const CHEEK = hold("leftCheek", [5, 0, 2], [-0.35, 0, -1], [0, -1, 0], "fist");
const strike = (right: Pose["right"]): Pose => ({ ...LUNGE, head: { nod: 4, turn: -20 }, left: UP, right: right! });
const PAST = strike(fist(114, 104, 4));
const WAIT: Pose = { ...arms(fist(20, 30, 20)), torso: { lean: 4 } };
/** It hits the head: back, and turned away from the fist. */
const HIT: Pose = { ...arms(open(70, 30, 20)), head: { nod: -8, tilt: -18, turn: -36 }, leftLeg: leg(14, 10), rightLeg: leg(-14, 20, -10), torso: { lean: -14, side: -8, turn: -14 } };
const DAZED: Pose = { left: on("left", "leftEar", [0, -8, 10], { hand: "open" }), right: { bend: 30, lift: 16, toward: 40 }, head: { nod: 10, tilt: 8, turn: -8 }, leftLeg: leg(16, 20), rightLeg: leg(-14, 22, -10, 6), torso: { lean: 6 } };
/** Folded around what hit the belly. */
const FOLDED: Pose = { ...arms(open(80, 74, 10)), leftLeg: leg(50, 20, -10), rightLeg: leg(38, 34, -10), head: { nod: 20 }, torso: { lean: 26 } };
/** On the floor with the back up and one knee bent. */
const SITS: Pose = { left: open(34, -56, 6, { wrist: -60 }), leftLeg: leg(84, 4), right: open(34, -56, 6, { wrist: -60 }), rightLeg: { bend: 84, foot: -8, lift: 104, toward: 87 }, whole: { tip: -14 } };

const shove = (front: number): Pose => ({ left: hold("chest", [-10, 4, front], [0, 0.9, -0.3], [0, 0, -1], "open"), right: hold("chest", [10, 4, front], [0, 0.9, -0.3], [0, 0, -1], "open") });
const choke = (i: number): Pose => ({ ...STEP, head: { nod: 6 }, left: hold("neck", [-10, 2, 7], [0.5, 0.2, -0.9], [0.7, 0, -0.7]), right: hold("neck", [10, 2, 7], [-0.5, 0.2, -0.9], [-0.7, 0, -0.7]), torso: { lean: 8 + (i % 2) * 5 } });
const choked = (i: number): Pose => ({ ...arms({ hand: "fist" }), head: { nod: -14, tilt: i % 2 ? 8 : -8 }, left: hold("rightHand", [4, -4, -8], [0.6, 0.5, -0.4], [0, 0.3, -1], "fist"), right: hold("leftHand", [-4, -4, -8], [-0.6, 0.5, -0.4], [0, 0.3, -1], "fist"), leftLeg: leg(18, 26), rightLeg: leg(-12, 20, -16, 8), torso: { lean: -8 - (i % 2) * 5 } });

/** The blade goes to the other one, over 0 also up. */
const sword = (up: number, high: number): Pose => ({ ...LUNGE, head: { nod: 2, turn: -16 }, left: open(60, -40, 40), right: hold("middle", [-5, up, -40], [0, -1, high], [1, 0, 0], "fist"), torso: { lean: 8, turn: 22 } });
const swordBack = (i: number): Pose => ({ ...STEP, head: { turn: 8 }, left: open(60, 40, 40), right: i ? fist(70, -20, 90, { roll: -60 }) : fist(120, -14, 60, { roll: -60 }), torso: { lean: -4, turn: -28 } });
const SWORD = [{ is: "sword", on: "right" }] as const;

/** In front of the thrower's back, over it, and down before it. */
const throwArms: Pose = { left: hold("rightArm", [0, 2, 4], [0.42, -0.66, 0.63], [0.23, 0, -0.97], "fist"), right: hold("chest", [6, 8, 2], [-0.6, 0.6, -0.2], [0, 0, -1], "fist") };

export const clash = tidy({
  punched: {
    around: -40, moment: 0.84, name: ["出拳被打", "Punch and hit"],
    pair: once(2.6,
      [to(0, gone(-0.7, GUARD), "angry"), to(0.3, gone(-0.7, GUARD), "angry"), to(0.62, wind(-0.45), "angry", 0.3, { pass: true }), to(0.8, strike(CHEEK), "angry", 0.18, { ease: "out" }), to(0.98, PAST, "angry", 0.16), to(1.5, gone(-0.45, GUARD), "angry", 0.4)],
      [to(0, WAIT, "angry"), to(0.8, { ...arms(open(34, 40, 30)), head: { nod: -4 }, torso: { lean: -2 } }, "surprised", 0.2), to(0.94, gone(-0.12, HIT), "surprised", 0.14, { ease: "out", pass: true }),
        to(1.25, gone(-0.7, { ...REEL, head: { nod: 10, tilt: -14, turn: -26 }, torso: { lean: -8, side: -6, turn: -10 } }), "sad"), to(1.95, gone(-0.95, DAZED), "sad", 0.5)],
      { arms: 0.6, by: 0.8, heads: 1.32 }),
  },
  kickedDown: {
    moment: 0.72, name: ["踢中倒地", "Kick to the floor"],
    pair: still(once(2.8,
      [to(0, { ...GUARD, cross: -0.35 }, "angry"), to(0.46, { ...GUARD, cross: -0.12, leftLeg: leg(4, 14), rightLeg: leg(96, 112, 10), torso: { lean: -6 } }, "angry", 0.4, { pass: true }),
        to(0.66, { left: fist(44, -30, 60), right: fist(40, -40, 40), leftLeg: leg(-6, 16), rightLeg: leg(88, 4, 26), head: { nod: 14 }, torso: { lean: -22 } }, "angry", 0.2, { ease: "out" }),
        to(0.84, { left: fist(44, -30, 60), right: fist(40, -40, 40), leftLeg: leg(-6, 16), rightLeg: leg(88, 4, 26), head: { nod: 14 }, torso: { lean: -22 } }, "angry", 0.1), to(1.4, { ...GUARD, cross: -0.2 }, "angry", 0.5)],
      [to(0, { ...GUARD, cross: -0.1 }, "angry"), to(0.66, { ...arms(open(50, 40, 40)), head: { nod: 4 }, torso: { lean: 2 } }, "surprised", 0.3, { pass: true }), to(0.8, { ...FOLDED, cross: -0.15 }, "surprised", 0.14, { pass: true }),
        to(1, { ...FOLDED, cross: -0.5, fly: 0.02, whole: { tip: -46 } }, "surprised", 0.2, { pass: true }), to(1.24, { ...arms(open(90, 30, 10)), ...legs(leg(46, 20, -10)), cross: -0.7, head: { nod: 20 }, whole: { rest: 1, tip: -86 } }, "sad", 0.24, { pass: true }), to(1.5, { ...DOWN, cross: -0.8 }, "sad", 0.26)],
      { by: 0.66, heads: 0.98, legs: 1.02 }), "b"),
  },
  blockCounter: {
    around: -25, moment: 0.72, name: ["格擋反擊", "Block and hit back"],
    pair: once(2.6,
      [to(0, gone(-0.6, GUARD), "angry"), to(0.5, wind(-0.4), "angry", 0.3, { pass: true }), to(0.68, strike(hold("leftHand", [0, 2, 8], [-0.2, 0, -1], [0, -1, 0], "fist")), "angry", 0.18, { ease: "out" }), to(0.95, strike(hold("leftHand", [0, 2, 8], [-0.2, 0, -1], [0, -1, 0], "fist")), "angry", 0.1),
        to(1.2, { ...FOLDED, cross: -0.06, leftLeg: leg(20, 24), rightLeg: leg(-10, 20, -14, 8), torso: { lean: 14 } }, "surprised", 0.16, { ease: "out" }), to(1.6, gone(-0.8, { ...arms(on("left", "belly"), on("right", "belly", [0, -4, 4])), leftLeg: leg(28, 38), rightLeg: leg(-10, 36, -16, 8), cross: -0.15, head: { nod: 16 }, torso: { lean: 18 } }), "sad", 0.4)],
      [to(0, GUARD, "angry"), to(0.66, { ...GUARD, left: fist(84, 70, 96, { roll: -40 }), torso: { lean: 2, turn: -14 } }, "angry", 0.2), to(0.95, { ...GUARD, left: fist(96, 60, 96, { roll: -40 }), right: fist(40, -50, 100), torso: { lean: 4, turn: -26 } }, "angry", 0.25),
        to(1.16, { ...LUNGE, left: fist(70, 20, 100), right: hold("belly", [0, 4, 3], [0, 0.1, -1], [0, -1, 0], "fist") }, "angry", 0.2, { ease: "out" }), to(1.34, { ...LUNGE, left: fist(70, 20, 100), right: fist(76, 90, 8) }, "angry", 0.1), to(1.8, GUARD, "angry", 0.4)],
      { arms: 0.58, by: 0.68, heads: 1.5 }),
  },
  dodgePunch: {
    around: -25, moment: 0.72, name: ["閃躲", "Dodge a punch"],
    pair: once(2.6,
      [to(0, gone(-0.5, GUARD), "angry"), to(0.5, wind(-0.35), "angry", 0.3, { pass: true }), to(0.7, PAST, "angry", 0.2, { ease: "out" }), to(0.86, PAST, "angry", 0.1), to(1.2, wind(), "angry", 0.3, { pass: true }), to(1.42, PAST, "angry", 0.22, { ease: "out" }), to(1.6, PAST, "surprised", 0.1), to(2.1, gone(-0.5, GUARD), "surprised", 0.4)],
      [to(0, GUARD), to(0.68, { ...GUARD, head: { nod: 10, tilt: -16 }, leftLeg: leg(24, 30, 0, 8), rightLeg: leg(-18, 30, -20, 12), torso: { lean: -20, side: -26 } }, "calm", 0.26), to(1, GUARD, "smile", 0.26), to(1.4, { ...GUARD, head: { nod: -10 }, leftLeg: leg(56, 88, 0, 10), rightLeg: leg(20, 88, -20, 12), torso: { lean: 34, side: -10 } }, "smile", 0.26), to(2, GUARD, "smile", 0.4)],
      { arms: 0.62, by: 0.7, heads: 1.55 }),
  },
  shoulderThrow: {
    moment: 1.1, name: ["過肩摔", "Shoulder throw"],
    pair: still(once(3,
      [to(0, STEP, "angry"), to(0.4, { ...STEP, ...throwArms, cross: 0.1, torso: { lean: 4 } }, "angry", 0.35), to(0.8, { left: fist(70, 84, 40), right: hold("chest", [5, 10, 3], [0.36, -0.07, -0.93], [0.23, 0.13, -0.96], "fist"), ...legs(leg(46, 70, 0, 8)), cross: 0.4, facing: 180, head: { nod: 6 }, torso: { lean: 22 } }, "angry", 0.35),
        to(1.15, { ...legs(leg(48, 50, 0, 8)), cross: 0.4, facing: 180, head: { nod: 14 }, left: fist(76, 90, 30), right: fist(92, 90, 30), torso: { lean: 54 } }, "angry", 0.3), to(1.5, { ...legs(leg(44, 50, 0, 8)), cross: 0.4, facing: 180, head: { nod: 4 }, left: fist(50, 80, 20), right: fist(56, 80, 20), torso: { lean: 48 } }, "angry", 0.3),
        to(2.3, { ...STEP, cross: 0.4, facing: 180, left: fist(20, -20, 30), right: fist(20, -20, 30) }, "calm", 0.6)],
      [to(0, STEP, "angry"), to(0.4, { ...STEP, ...arms(open(50, 60, 30)), torso: { lean: 8 } }, "surprised", 0.3), to(0.8, { ...arms(open(80, 80, 20)), ...legs(leg(-10, 20)), ride: { at: "back", heads: [0, 0, -0.1], offset: [0, -10, -16] }, torso: { lean: 26 }, whole: { tip: 14 } }, "surprised", 0.35),
        to(1.05, { ...arms(open(120, 60, 20)), ...legs(leg(20, 40)), head: { nod: 30 }, ride: { at: "back", heads: [0.2, 1.2, -0.5], offset: [0, 0, -14] }, torso: { lean: 50 }, whole: { tip: 100 } }, "surprised", 0.25, { ease: "even", pass: true }), to(1.27, { ...arms(open(110, 50, 20)), ...legs(leg(40, 50)), cross: 1.5, fly: 0.24, head: { nod: 40 }, torso: { lean: 56 }, whole: { tip: 180 } }, "surprised", 0.2, { ease: "even", pass: true }),
        to(1.5, { ...arms(open(100, 30, 10)), ...legs(leg(50, 40)), cross: 2.2, whole: { rest: 1, tip: 266 } }, "surprised", 0.25, { ease: "even", pass: true }), to(1.7, { ...DOWN, cross: 2.5, whole: { rest: 1, tip: 270 } }, "sad", 0.25)],
      { arms: 0.5, aside: 0.4, heads: 1.25 }), "a", "b"),
  },
  shove: {
    moment: 0.72, name: ["推開", "Push away"],
    pair: once(2.4,
      [to(0, STEP, "angry"), to(0.42, { ...STEP, ...arms(open(50, 70, 118, { roll: 60 })), torso: { lean: -4 } }, "angry", 0.35, { pass: true }), to(0.62, { ...LUNGE, ...shove(2), torso: { lean: 10 } }, "angry", 0.2), to(0.8, { ...LUNGE, ...arms(open(88, 80, 4, { roll: 80, wrist: -50 })), torso: { lean: 18 } }, "angry", 0.18, { ease: "out" }), to(1.5, { ...STEP, ...arms(fist(20, -20, 30)) }, "angry", 0.5)],
      [to(0, {}), to(0.62, { torso: { lean: 0 } }, "surprised", 0.2, { pass: true }), to(0.8, gone(-0.2, { ...arms(open(76, 60, 10)), head: { nod: 14 }, leftLeg: leg(26, 10), rightLeg: leg(-8, 30, -10), torso: { lean: -18 } }), "surprised", 0.18, { pass: true }), to(1.1, gone(-0.4, { cross: -0.2, ...arms(open(100, 10, 20)), head: { nod: 6 }, leftLeg: leg(38, 20), rightLeg: leg(-26, 40, -20, 8), torso: { lean: -14 } }), "surprised", 0.3, { pass: true }), to(1.45, gone(-0.5, { ...REEL, cross: -0.3, torso: { lean: 10 } }), "surprised", 0.35), to(2, gone(-0.5, { cross: -0.3, ...STEP, ...arms(open(24, 40, 50)) }), "angry", 0.4)],
      { arms: 0.44, heads: 1.24 }),
  },
  breakFree: {
    moment: 0.9, name: ["掐脖掙脫", "Break free"],
    pair: once(3.2,
      [to(0, STEP, "angry"), ...[0, 1, 2, 3].map((i) => to(0.4 + i * 0.28, choke(i), "angry", 0.28)), to(1.6, gone(-0.3, { ...STEP, ...arms(open(120, 10, 20)), head: { nod: -10 }, torso: { lean: -12 } }), "surprised", 0.18, { ease: "out" }), to(2, gone(-0.9, { ...REEL, torso: { lean: -4 } }), "surprised", 0.35), to(2.6, gone(-0.9, GUARD), "angry", 0.4)],
      [to(0, {}), ...[0, 1, 2, 3].map((i) => to(0.45 + i * 0.28, choked(i), i ? "sad" : "surprised", 0.28)), to(1.55, { ...STEP, ...arms(fist(116, 14, 30)), head: { nod: -6 }, torso: { lean: 6 } }, "angry", 0.2, { ease: "out" }), to(1.8, { ...STEP, ...arms(fist(100, 6, 20)), torso: { lean: 8 } }, "angry", 0.2), to(2.4, GUARD, "angry", 0.4)],
      { arms: 0.5, heads: 1.24 }),
  },
  swordFight: {
    moment: 0.5, name: ["對劍", "Sword fight"],
    pair: (() => {
      const keys = [to(0, swordBack(0), "angry"), to(0.5, sword(34, 1.3), "angry"), to(0.75, sword(37, 1.1), "angry"), to(1.2, swordBack(1), "angry"), to(1.7, sword(12, 0.15), "angry"), to(1.95, sword(9, 0.25), "angry")];
      const pair = round(2.4, keys, keys, { arms: 0.76, heads: 1.6 });
      return { ...pair, a: { ...pair.a, props: SWORD }, b: { ...pair.b, props: SWORD } };
    })(),
  },
  helpUp: {
    moment: 2.3, name: ["擊倒後拉起", "Knock down and help up"],
    pair: still(once(4.4,
      [to(0, GUARD, "angry"), to(0.34, wind(), "angry", 0.3, { pass: true }), to(0.5, strike(CHEEK), "angry", 0.16, { ease: "out" }), to(0.66, PAST, "angry", 0.12), to(1.2, { ...STEP }, "calm", 0.4), to(2, { ...STEP, cross: 0.2, head: { nod: 14 }, right: hold("middle", [-3, 0, 4], [0.1, -0.1, 1], [1, 0, 0]), torso: { lean: 26, turn: 14 } }, "smile", 0.6),
        to(2.4, { ...STEP, cross: 0.2, head: { nod: 14 }, right: hold("middle", [-3, 0, 6], [0.1, -0.1, 1], [1, 0, 0]), torso: { lean: 26, turn: 14 } }, "smile", 0.3), to(3.2, { ...STEP, cross: -0.1, right: hold("middle", [-3, 10, 6], [0.1, 0, 1], [1, 0, 0]), torso: { lean: -4, turn: 10 } }, "smile", 0.6), to(3.9, {}, "smile", 0.4)],
      [to(0, WAIT, "angry"), to(0.5, { ...arms(open(34, 40, 30)), head: { nod: -4 } }, "surprised", 0.2), to(0.62, HIT, "surprised", 0.12, { ease: "out", pass: true }), to(0.9, { ...arms(open(80, 30, 10)), ...legs(leg(50, 20, -10)), cross: -0.45, head: { nod: 20 }, whole: { rest: 1, tip: -84 } }, "surprised", 0.28, { pass: true }), to(1.1, { ...DOWN, cross: -0.55 }, "sad", 0.2),
        to(1.9, { ...SITS, cross: -0.4 }, "sad", 0.6), to(2.35, { ...SITS, cross: -0.4, right: hold("middle", [-3, 0, 6], [0.1, 0.3, 1], [1, 0, 0]) }, "calm", 0.4), to(3.2, { ...STEP, cross: 0, right: hold("middle", [-3, 10, 6], [0.1, 0, 1], [1, 0, 0]), torso: { lean: 10 } }, "smile", 0.7), to(3.9, {}, "smile", 0.4)],
      { arms: 0.6, by: 0.5, heads: 1.32 }), "b"),
  },
});
