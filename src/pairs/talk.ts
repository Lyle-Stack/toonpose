import type { Pose } from "../core/pose";
import { arms, on, phone, swing } from "../motions/entry";
import { FRONT, STEP, WIDE, fist, hold, once, open, round, tidy, to } from "./entry";

const LISTEN: Pose = { head: { nod: 2, tilt: 6 }, left: { bend: 8 }, right: { bend: 14, lift: 8 } };
const NOD: Pose = { ...LISTEN, head: { nod: 16, tilt: 4 } };
/** Talks with its hands: one is up, then the other one. */
const say = (i: number, more: Pose = {}): Pose => ({
  head: { nod: i % 2 ? 4 : -4, tilt: i % 2 ? 4 : -4 }, left: open(i % 2 ? 30 : 46, 60, i % 2 ? 70 : 88, { roll: -50 }), right: open(i % 2 ? 48 : 28, 62, i % 2 ? 84 : 72, { roll: -50 }), torso: { lean: 3, turn: i % 2 ? 6 : -4 }, ...more,
});
const shout = (i: number): Pose => ({ ...STEP, head: { nod: -6 + (i % 2) * 10 }, left: fist(24, -30, 40), right: { bend: i % 2 ? 40 : 66, hand: "point", lift: 74 + (i % 2) * 8, roll: 70, toward: 74 }, torso: { lean: 12, turn: 16 } });
const bristle = (i: number): Pose => ({ ...STEP, head: { nod: 4 }, ...arms(fist(28 + (i % 2) * 4, -40, 50)), torso: { lean: i % 2 ? 2 : -4 } });
const SHIELD = on("right", "mouth", [16, 0, 6], { fingers: [-0.1, 0.9, 0.35], hand: "open", palm: [-0.9, 0, -0.3] });
const secret = (nod: number): Pose => ({ facing: -18, head: { nod, tilt: -4 }, left: { bend: 14, lift: 8 }, right: SHIELD, torso: { lean: 9 } });
const ear = (i: number): Pose => ({ ...FRONT.b, head: { nod: i ? 6 : 0, tilt: -14, turn: 8 }, left: { bend: 10 }, right: { bend: 10 }, torso: { side: -8 } });
const scolds = (i: number): Pose => ({ head: { nod: 6 + (i % 2) * 6 }, left: on("left", "leftHip"), right: { bend: i % 2 ? 50 : 76, hand: "point", lift: 62, roll: 30, toward: 76 }, torso: { lean: i % 2 ? 14 : 8, turn: 10 } });
const ashamed = (p: number): Pose => ({ ...arms(on("left", "belly", [6, -26, 12], { fingers: [-0.7, -0.6, 0.2] }), on("right", "belly", [6, -26, 9], { fingers: [-0.7, -0.6, 0.2] })), head: { nod: 30, tilt: swing(p) * 3 }, torso: { lean: 10 } });
/** Wants to go on, away from who holds it. */
const rage = (i: number): Pose => ({
  facing: 180, head: { nod: -8, tilt: i % 2 ? 6 : -6 }, left: fist(i % 2 ? 100 : 70, 70, i % 2 ? 12 : 70, { roll: 60 }), right: fist(i % 2 ? 64 : 104, 70, i % 2 ? 76 : 10, { roll: 60 }), torso: { lean: 16, turn: i % 2 ? -12 : 12 },
  leftLeg: { bend: i % 2 ? 40 : 10, lift: i % 2 ? 40 : 14, toward: i % 2 ? 90 : -90 }, rightLeg: { bend: i % 2 ? 10 : 40, lift: i % 2 ? 14 : 40, toward: i % 2 ? -90 : 90 },
});
const holdsBack = (i: number): Pose => ({ head: { nod: 6, tilt: 10 }, left: hold("belly", [-8, 8, 3], [1, 0.1, 0.1], [0, 0, -1]), right: hold("belly", [8, 2, 5], [-1, 0.1, 0.1], [0, 0, -1]), leftLeg: { bend: 30, lift: 38, toward: 70 }, rightLeg: { bend: 24, lift: 8, toward: 60 }, torso: { lean: -6 - (i % 2) * 5 } });
const laugh = (i: number, arm: Pose): Pose => ({ head: { nod: i % 2 ? -14 : 2, tilt: i % 2 ? 4 : 8 }, leftLeg: { bend: i % 2 ? 34 : 24, lift: i % 2 ? 22 : 15, toward: 74 }, rightLeg: { bend: i % 2 ? 34 : 24, lift: i % 2 ? 22 : 15, toward: 74 }, torso: { lean: i % 2 ? 4 : 13 }, ...arm });
const BELLY = on("left", "belly", [0, 0, 4]);
const photo = (tilt: number): { a: Pose; b: Pose } => ({
  a: { ...FRONT.a, ...WIDE, head: { nod: -6, tilt: 10 + tilt }, left: hold("leftShoulder", [2, 4, 8], [0.5, -0.5, 0.6], [0, -1, -0.2]), right: { bend: 10, hand: "relaxed", lift: 104, reach: 0.4, roll: 80, toward: 62 }, torso: { side: 5 } },
  b: { ...FRONT.b, ...WIDE, head: { nod: -4, tilt: -10 + tilt }, left: { bend: 112, hand: "peace", lift: 74, roll: -80, toward: 34 }, right: { bend: 10 }, torso: { side: -5 } },
});

export const talk = tidy({
  chat: {
    moment: 0.4, name: ["面對面聊天", "Chat"],
    pair: round(4.8,
      [...[0, 1, 2, 3].map((i) => to(i * 0.6, say(i), "smile")), to(2.6, LISTEN), to(3.1, NOD, "smile"), to(3.5, LISTEN, "smile"), to(3.9, NOD, "smile"), to(4.3, LISTEN, "smile")],
      [to(0.1, LISTEN), to(0.6, NOD, "smile"), to(1, LISTEN), to(1.5, NOD, "smile"), to(1.9, LISTEN, "smile"), ...[0, 1, 2, 3].map((i) => to(2.5 + i * 0.55, say(i), "smile"))],
      { arms: 0.62, heads: 1.45 }),
  },
  argue: {
    moment: 0.3, name: ["吵架", "Argue"],
    pair: round(2.4, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => to(i * 0.3, i < 4 ? shout(i) : bristle(i), "angry")), [0, 1, 2, 3, 4, 5, 6, 7].map((i) => to(i * 0.3, i < 4 ? bristle(i) : shout(i), "angry")), { arms: 0.62, heads: 1.75 }),
  },
  tellSecret: {
    moment: 1.4, name: ["說悄悄話", "Tell a secret"],
    pair: once(4,
      [to(0, FRONT.a), to(0.8, secret(0), "doubt", 0.5), ...[1, 2, 3, 4, 5].map((i) => to(0.8 + i * 0.4, secret(i % 2 ? 5 : 0), "doubt", 0.4)), to(3.4, FRONT.a, "smile", 0.5)],
      [to(0, FRONT.b), to(0.9, ear(0), "calm", 0.5), to(1.7, ear(1), "calm", 0.4), to(2.4, ear(0), "surprised", 0.3), to(3.4, { ...FRONT.b, head: { nod: -4, turn: -14 } }, "smile", 0.5)],
      { heads: 1.2, shoulders: 1.15 }),
  },
  scold: {
    moment: 0.25, name: ["指責與低頭", "Scold"],
    pair: round(2, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => to(i * 0.25, scolds(i), "angry")), [0, 0.25, 0.5, 0.75].map((p) => to(p * 2, ashamed(p), "sad")), { arms: 0.7, heads: 2.05 }),
  },
  holdBack: {
    moment: 0.3, name: ["勸架拉住", "Hold somebody back"],
    pair: round(1.2, [0, 1, 2, 3].map((i) => to(i * 0.3, rage(i), "angry")), [0, 1, 2, 3].map((i) => to(i * 0.3, holdsBack(i), "surprised")), { arms: 0.24, heads: 0.88 }),
  },
  laughTogether: {
    moment: 0.2, name: ["一起大笑", "Laugh together"],
    pair: round(1.6, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => to(i * 0.2, laugh(i, arms(BELLY, on("right", "belly", [2, -4, 6]))), "smile")),
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => to(i * 0.2, laugh(i + 1, { left: hold("rightShoulder", [0, 2 + (i % 4 === 1 ? 14 : 0), 4], [-0.2, -0.3, -0.9], [0, -1, 0], "open"), right: on("right", "belly", [0, 0, 4]) }), "smile")), { arms: 0.46, heads: 1.3 }),
  },
  explain: {
    moment: 0.5, name: ["解釋與點頭", "Explain"],
    pair: round(3.2, [0, 1, 2, 3, 4, 5].map((i) => to(i * 0.53, say(i, i % 3 === 2 ? { left: open(20, 40, 40), right: { bend: 96, hand: "point", lift: 40, roll: 0, toward: 60 } } : {}), i % 3 ? "calm" : "smile")),
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => to(i * 0.4, { head: { nod: i % 2 ? 18 : -2, tilt: 4 }, left: on("left", "belly", [-4, 4, 6]), right: on("right", "chin", [0, 0, 0], { hand: "point" }) }, i < 4 ? "calm" : "smile")), { arms: 0.62, heads: 1.45 }),
  },
  selfieTogether: {
    moment: 1.4, name: ["自拍合照", "Selfie together"],
    pair: (() => {
      const pair = once(3.2, [to(0, { ...FRONT.a, right: phone("right") }), to(0.8, photo(0).a, "smile", 0.5), to(1.6, photo(4).a, "smile", 0.4), to(2.4, photo(-4).a, "smile", 0.4)], [to(0, FRONT.b), to(0.9, photo(0).b, "smile", 0.5), to(1.6, photo(4).b, "smile", 0.4), to(2.4, photo(-4).b, "smile", 0.4)], { heads: 0.94, shoulders: 1.02 });
      return { ...pair, a: { ...pair.a, props: [{ is: "phone" as const, on: "right" as const }] } };
    })(),
  },
});
