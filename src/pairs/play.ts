import type { Pose } from "../core/pose";
import { arms, leg, legs, on, swing } from "../motions/entry";
import { FRONT, SIT, fist, going, has, hold, open, round, tidy, to } from "./entry";

const READY: Pose = { ...arms(open(50, 76, 70, { roll: 60 })), ...legs(leg(34, 52, 0, 8)), head: { nod: -8 }, torso: { lean: 20 } };
const CHEST: Pose = { ...legs(leg(30, 50, 0, 8)), ...arms(open(40, 88, 118, { roll: 0, wrist: 0 })), head: { nod: -6 }, torso: { lean: 10 } };
const PASS: Pose = { ...arms(open(84, 84, 2, { roll: 80 })), head: { nod: -4 }, leftLeg: leg(44, 46, 0, 6), rightLeg: leg(-26, 12, -28, 6), torso: { lean: 16 } };
const CATCH: Pose = { ...legs(leg(34, 52, 0, 8)), ...arms(open(78, 88, 16, { roll: 0, wrist: 0 })), head: { nod: -8 }, torso: { lean: 20 } };
/** Gets it, has it, and gives it back, all in one round of 2.4. */
const throws = (at: number) => [to(at, CATCH, "smile"), to(at + 0.3, CHEST, "smile"), to(at + 0.6, CHEST), to(at + 0.8, PASS), to(at + 1, PASS), to(at + 1.3, READY), to(at + 1.8, READY)].map((k) => ({ ...k, at: Math.round((k.at % 2.4) * 100) / 100 })).sort((a, b) => a.at - b.at);

const foot = (p: number, by: number): Pose["leftLeg"] => { const s = swing(p, by); return leg(Math.round(s * 14), Math.round(12 + Math.max(0, -swing(p, by + 0.25)) * 24), 0, 3); };
const leads = (p: number): Pose => ({ head: { nod: 2, tilt: -6 }, left: hold("middle", [76, 40, 0], [0.5, 0.6, 0.5], [-0.2, 0, 1]), leftLeg: foot(p * 4, 0)!, right: hold("back", [-4, 2, -2], [-0.9, 0.2, 0], [0, 0, 1]), rightLeg: foot(p * 4, 0.5)!, torso: { side: swing(p, 0) * 5, turn: 4 } });
const follows = (p: number): Pose => ({ head: { nod: -4, tilt: 10 }, left: hold("rightShoulder", [0, 4, 5], [0.36, -0.45, -0.82], [0.1, -0.99, -0.06]), leftLeg: foot(p * 4, 0)!, right: hold("middle", [-76, 40, 0], [-0.5, 0.6, 0.5], [0.2, 0, 1]), rightLeg: foot(p * 4, 0.5)!, torso: { lean: -4, side: -swing(p, 0) * 5 } });

/** Both elbows on the desk, and the hands go to one side: over 0 the first one wins. */
const wrestle = (side: number, i: number, who: 1 | -1): Pose => ({ ...SIT, head: { nod: 8 + (i % 2) * 3, tilt: side * who * -0.5 }, left: on("left", "desk", [-4, 4, -6]), right: hold("middle", [side * who, 24 - Math.abs(side) * 0.6, 2], [0.1, 1, 0.25], [0.7, 0, 0.7], "fist"), torso: { lean: 9, side: side * who * 0.4 } });
const tug = (i: number, cross: number): Pose => ({ cross, head: { nod: 12 }, left: fist(i % 2 ? 54 : 60, 86, i % 2 ? 40 : 24), leftLeg: leg(26 - (i % 2) * 6, 8 + (i % 2) * 12, 14, 4), right: fist(i % 2 ? 46 : 52, 88, i % 2 ? 72 : 58), rightLeg: leg(16, 52, 0, 6), torso: { lean: 4 }, whole: { tip: -18 - (i % 2) * 6 } });
/** Looks back at who comes after it. */
const flee: Pose = { facing: 180, head: { nod: -4, turn: -48 } };

export const play = tidy({
  passBall: {
    moment: 0.9, name: ["傳球", "Pass the ball"],
    pair: round(2.4, throws(0), throws(1.2), { arms: 1.6, heads: 2.5 }, { props: [{ is: "basketball", path: [has(0, "a", "hands"), has(0.72, "a", "hands"), has(1.2, "b", "hands", 0.06), has(1.92, "b", "hands"), has(2.4, "a", "hands", 0.06)] }] }),
  },
  oneOnOne: {
    around: 25, moment: 0.2, name: ["一對一防守", "One on one"],
    pair: { a: { ...going("dribble", {}, { seconds: 0.6 }), speed: 0 }, b: { ...going("defendSlide", {}, { seconds: 0.6 }), speed: 0 }, near: { arms: 0.8, heads: 2.15 } },
  },
  waltz: {
    moment: 1, name: ["雙人舞", "Dance together"],
    pair: round(4.8, Array.from({ length: 16 }, (_, i) => to((i / 16) * 4.8, leads(i / 16), "smile")), Array.from({ length: 16 }, (_, i) => to((i / 16) * 4.8, follows(i / 16), "smile")), { arms: 0.36, heads: 1.08 }, { turn: 360 }),
  },
  handInHand: {
    around: -30, moment: 0.3, name: ["牽手走路", "Walk hand in hand"],
    pair: { a: going("walk", { ...FRONT.a, head: { tilt: 4, turn: 16 }, left: open(17, 14, 8, { hand: "relaxed" }) }, { mood: "smile" }), b: going("walk", { ...FRONT.b, head: { tilt: -4, turn: -16 }, right: hold("leftHand", [3, -7, 0], [-0.3, -1, 0.1], [-0.9, 0, 0.2]) }, { mood: "smile" }), near: { heads: 1.1, shoulders: 1.25 } },
  },
  chase: {
    moment: 0.1, name: ["追逐", "Chase"],
    pair: { a: going("run", { right: open(88, 84, 6), head: { nod: -4 } }, { mood: "angry" }), b: going("run", flee, { mood: "surprised" }), near: { arms: 0.8, heads: 1.7 } },
  },
  armWrestle: {
    around: 25, moment: 1, name: ["比腕力", "Arm wrestling"],
    pair: (() => {
      const pair = round(3.2, [0, 4, -5, 6, -8, -3, 5, 2].map((side, i) => to(i * 0.4, wrestle(side, i, 1), "angry")), [0, 4, -5, 6, -8, -3, 5, 2].map((side, i) => to(i * 0.4, wrestle(side, i + 1, -1), "angry")), { arms: 0.66, heads: 1.6 }, { props: [{ is: "desk", size: 0.8 }] });
      return { ...pair, a: { ...pair.a, props: [{ by: 0, is: "chair" as const }] }, b: { ...pair.b, props: [{ by: 0, is: "chair" as const }] } };
    })(),
  },
  tugOfWar: {
    moment: 0.3, name: ["拔河", "Tug of war"],
    pair: round(3.2, [0, 0.05, 0.02, -0.05, -0.1, -0.05, -0.08, -0.02].map((c, i) => to(i * 0.4, tug(i, c), "angry")), [0, -0.05, -0.02, 0.05, 0.1, 0.05, 0.08, 0.02].map((c, i) => to(i * 0.4, tug(i + 1, c), "angry")), { arms: 1.6, heads: 2.2 }, { props: [{ between: "hands", is: "rope" }] }),
  },
});

