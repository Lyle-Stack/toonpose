import type { Pose } from "../core/pose";
import { arms, leg, legs, on, swing } from "../motions/entry";
import { FRONT, SIT, STEP, WIDE, going, has, hold, once, open, round, still, tidy, to } from "./entry";

/** Both hands at the sides of something in the middle. */
const lift = (up: number, wide: number, front = 6): Pose => arms(hold("middle", [wide, up, front], [-0.1, -0.1, 1], [-1, 0, 0], "open"), hold("middle", [-wide, up, front], [0.1, -0.1, 1], [1, 0, 0], "open"));
const HOLDS: Pose = arms(open(34, 88, 78, { roll: 0, wrist: 0 }));
/** Legs around who carries it. */
const onBack = (p: number): Pose => ({
  facing: 180, head: { nod: 4, tilt: 10 + swing(p) * 2 }, left: hold("chest", [-6, 8, 4], [-0.7, -0.7, 0], [0, 0, -1]), leftLeg: { bend: 92, foot: -10, lift: 74, toward: 58 }, ride: { at: "back", heads: [0, 0.16, -0.12], offset: [0, -30, -16] },
  right: hold("chest", [6, 6, 6], [0.7, -0.7, 0], [0, 0, -1]), rightLeg: { bend: 92, foot: -10, lift: 74, toward: 58 }, torso: { lean: 16 },
});
const UNDER: Pose = { left: hold("leftKnee", [4, -8, 2], [-0.26, 0.84, 0.49], [0.43, 0.9, -0.06]), right: hold("rightKnee", [-4, -8, 2], [0.26, 0.84, 0.49], [-0.43, 0.9, -0.06]), torso: { lean: 24 }, head: { nod: -14 } };
/** Lies across the arms: the head to the left of who carries it. */
const across = (p: number): Pose => ({
  facing: 90, head: { nod: 20, tilt: 6 }, left: on("left", "belly"), leftLeg: { bend: 78, foot: -20, lift: 58 + swing(p) * 3, toward: 86 }, ride: { at: "belly", heads: [-0.1, 0, 0.12], offset: [-16, 6, 22] },
  right: hold("rightShoulder", [4, 5, -4], [0.2, 0.21, -0.96], [-0.09, -0.99, -0.14]), rightLeg: { bend: 84, foot: -20, lift: 64 - swing(p) * 3, toward: 86 }, torso: { lean: 14 }, whole: { tip: -54 },
});
const CARRIES: Pose = { left: hold("back", [0, 4, -4], [0.9, 0.2, 0], [0, 0, 1]), right: hold("rightKnee", [-8, -4, -4], [0.85, 0.53, 0.04], [-0.45, 0.63, 0.64]), torso: { lean: -8 }, head: { nod: 10, turn: 16 } };
const PULL = (up: number, front: number) => hold("middle", [-3, up, front], [0.1, 0, 1], [1, 0, 0]);
const FLOOR: Pose = { left: open(34, -56, 6, { wrist: -60 }), leftLeg: { bend: 70, foot: -8, lift: 100, toward: 87 }, right: { bend: 30, lift: 40, toward: 60 }, rightLeg: { bend: 84, foot: -8, lift: 104, toward: 87 }, whole: { tip: -14 } };
const type = (i: number): Pose => ({ ...FRONT.b, ...SIT, head: { nod: 10 }, left: on("left", "desk", [-2, i % 2 ? 5 : 10, 0]), right: on("right", "desk", [-2, i % 2 ? 10 : 5, 0]), torso: { lean: 8 } });
const looks = (i: number): Pose => ({ ...FRONT.a, ...WIDE, head: { nod: 8 + (i % 2) * 4, turn: 24 }, left: { bend: 30, hand: "point", lift: 62, roll: 40, toward: 60 + (i % 2) * 6 }, right: on("right", "rightHip"), torso: { lean: 16, side: 4, turn: 14 } });
const shows = (i: number): Pose => ({ facing: -40, head: { nod: i % 2 ? 4 : -2, turn: i === 1 ? -30 : 22 }, left: open(i % 2 ? 40 : 54, 60, 70, { roll: -50 }), leftLeg: leg(2, 4, 0, 6), right: { bend: 4, hand: "point", lift: i % 2 ? 100 : 88, toward: -14 }, rightLeg: leg(2, 4, 0, 6), torso: { side: -2 } });
const audience = (i: number): Pose => ({ ...SIT, head: { nod: i % 2 ? 16 : -4 }, left: on("left", "leftKnee"), right: i < 4 ? on("right", "rightKnee") : on("right", "chin", [0, 0, 0], { hand: "point" }), torso: { lean: 4 } });
const LAP = [{ by: 0, is: "chair" }] as const;

export const team = tidy({
  handOver: {
    moment: 1.35, name: ["遞東西", "Hand something over"],
    pair: once(3.4,
      [to(0, HOLDS, "smile"), to(0.5, HOLDS, "smile"), to(1.2, { ...lift(16, 17, 4), torso: { lean: 6 } }, "smile", 0.6), to(1.7, { ...lift(16, 17, 4), torso: { lean: 6 } }, "smile", 0.2), to(2.3, {}, "smile", 0.5)],
      [to(0, {}), to(1.2, { ...lift(14, 18, 2), torso: { lean: 6 } }, "smile", 0.7), to(1.7, { ...lift(14, 18, 2), torso: { lean: 6 } }, "smile", 0.2), to(2.4, HOLDS, "smile", 0.6), to(2.9, { ...HOLDS, head: { nod: 14 } }, "smile", 0.3), to(3.2, HOLDS, "smile", 0.3)],
      { arms: 0.62, heads: 1.35 }, { props: [{ is: "box", path: [has(0, "a", "hands"), has(1.45, "a", "hands"), has(1.5, "b", "hands"), has(3.4, "b", "hands")] }] }),
  },
  carryTogether: {
    moment: 0.3, name: ["一起搬箱子", "Carry a box together"],
    pair: { a: going("walk", { ...lift(-8, 15, -24), torso: { lean: 4 }, head: { nod: 4 } }), b: going("walk", { ...lift(-8, 15, -24), torso: { lean: 4 }, head: { nod: 4 } }, { back: true }), near: { arms: 0.66, heads: 1.4 }, props: [{ between: "hands", is: "box", size: 1.3 }] },
  },
  piggyback: {
    around: -20, moment: 0.3, name: ["背人", "Piggyback"],
    pair: { a: going("walk", UNDER, { mood: "smile", seconds: 1.2 }), b: { keys: [0, 0.25, 0.5, 0.75].map((p) => to(p * 1.2, onBack(p), "smile")), loop: true, seconds: 1.2, speed: 0 }, near: { heads: 1 } },
  },
  bridalCarry: {
    around: 50, moment: 0.3, name: ["公主抱", "Carry in the arms"],
    pair: { a: going("walk", CARRIES, { mood: "smile", seconds: 1.3 }), b: { keys: [0, 0.25, 0.5, 0.75].map((p) => to(p * 1.3, across(p), "smile")), loop: true, seconds: 1.3, speed: 0 }, near: { heads: 1 } },
  },
  helpWalk: {
    around: -30, moment: 0.3, name: ["攙扶走路", "Help somebody walk"],
    pair: {
      a: going("limp", { ...FRONT.a, head: { nod: 4, turn: 14 }, left: hold("back", [4, -20, -2], [0.93, 0.16, 0.33], [0.14, 0.18, 0.97]), right: on("right", "belly", [-10, 16, 8]), torso: { lean: 10, side: 4 } }, { mood: "calm" }),
      b: going("limp", { ...FRONT.b, head: { nod: 18, tilt: -8 }, left: { bend: 40, lift: 20, toward: 40 }, right: hold("rightShoulder", [-2, 4, 7], [-0.5, -0.6, 0.5], [0, -1, -0.2]), torso: { lean: 3, side: -6 } }, { mood: "sad" }),
      near: { heads: 0.94, shoulders: 1 },
    },
  },
  pullToFeet: {
    moment: 1.1, name: ["拉人起來", "Pull somebody up"],
    pair: still(once(3.2,
      [to(0, STEP), to(0.8, { ...STEP, cross: 0.1, head: { nod: 14 }, right: PULL(0, 4), torso: { lean: 24, turn: 14 } }, "smile", 0.6), to(1.2, { ...STEP, cross: 0.1, head: { nod: 14 }, right: PULL(0, 6), torso: { lean: 22, turn: 14 } }, "smile", 0.2), to(1.9, { leftLeg: leg(34, 30), rightLeg: leg(-4, 40, -10), cross: -0.1, right: PULL(8, 6), torso: { lean: -14, turn: 10 } }, "smile", 0.6), to(2.6, {}, "smile", 0.4)],
      [to(0, { ...FLOOR, cross: -0.18 }, "sad"), to(0.95, { ...FLOOR, cross: -0.18, head: { nod: -12 }, right: PULL(0, 6) }, "smile", 0.5), to(1.2, { ...FLOOR, cross: -0.18, head: { nod: -8 }, right: PULL(0, 6) }, "smile", 0.2), to(1.6, { ...legs(leg(80, 120, 0, 8)), cross: -0.1, right: PULL(4, 6), torso: { lean: 30 } }, "smile", 0.4, { pass: true }), to(2, { ...STEP, right: PULL(8, 6), torso: { lean: 8 } }, "smile", 0.4), to(2.6, {}, "smile", 0.4)],
      { arms: 0.62, aside: 0.4, heads: 1.32 }), "a", "b"),
  },
  atComputer: {
    around: -35, moment: 0.3, name: ["一起看電腦", "Look at the computer together"],
    pair: (() => {
      const pair = round(2.4, [0, 1, 2, 3].map((i) => to(i * 0.6, looks(i), i > 1 ? "smile" : "calm")), Array.from({ length: 16 }, (_, i) => to(i * 0.15, type(i))), { heads: 1.28, shoulders: 1.25 });
      return { ...pair, b: { ...pair.b, props: [{ by: 0, is: "chair" as const }, { by: 0, is: "desk" as const }, { by: 0, is: "laptop" as const }] } };
    })(),
  },
  presentation: {
    around: 20, moment: 0.7, name: ["簡報與聽眾", "Give a presentation"],
    pair: (() => {
      const pair = round(4, [0, 1, 2, 3, 4].map((i) => to(i * 0.8, shows(i), i % 2 ? "smile" : "calm")), [0, 1, 2, 3, 4, 5, 6, 7].map((i) => to(i * 0.5, audience(i), i % 4 === 1 ? "smile" : "calm")), { arms: 0.85, heads: 1.8 });
      return { ...pair, a: { ...pair.a, props: [{ by: 0, front: -0.12, is: "board" as const, left: -0.64 }] }, b: { ...pair.b, props: LAP } };
    })(),
  },
});
