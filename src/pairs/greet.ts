import type { Pose } from "../core/pose";
import { arms, on, swing } from "../motions/entry";
import { wave } from "../poses";
import { FRONT, STEP, WIDE, hold, once, open, round, tidy, to } from "./entry";

/** The right hands are in each other, this much higher. */
const shake = (up: number): Pose => ({ head: { nod: 2 + up * 0.3 }, right: hold("middle", [-5, up, 9], [0.12, 0, 1], [1, 0, 0]), torso: { turn: 18 } });
const shakes = [7, -6, 7, -6, 0].map((up, i) => to(1.78 + i * 0.18, shake(up), "smile", 0.18));
const OPEN: Pose = { ...arms(open(78, 14, 22, { roll: -60 })), head: { nod: -4 } };
const hug = (side: number, pat = 0): Pose => ({
  head: { nod: 4, tilt: 12 },
  // One arm goes over, the other one under.
  left: hold("back", [7, 3, -2], [1, 0.25, 0], [0, 0, 1]),
  right: hold("back", [-7, -12 - pat, -2], [-1, 0.25, 0], [0, 0, 1]),
  torso: { lean: 4, side },
});
/** Both do the same, each with its right hand. */
const FIVE: Pose[] = [
  { ...STEP, head: { nod: -4 }, right: open(128, 20, 66, { roll: -60 }), torso: { lean: -6, turn: -16 } },
  { ...STEP, head: { nod: -8 }, right: hold("middle", [0, 92, 0], [0.05, 1, 0.12], [0, 0, 1], "open"), torso: { lean: 3, turn: 18 } },
];
const BUMP: Pose[] = [
  { right: { bend: 100, hand: "fist", lift: 30, roll: 10, toward: 40 }, torso: { turn: -14 } },
  { head: { nod: 2 }, right: hold("middle", [0, 24, -1], [0, 0.05, 1], [0, -1, 0], "fist"), torso: { lean: 1, turn: 18 } },
];
/** Down at the same time, so not further than the heads allow. */
const bow = (lean: number): Pose => ({ ...arms({ bend: 4, lift: 8, toward: 60 }), head: { nod: lean / 4 }, torso: { lean } });
const beside = (p: number): { a: Pose; b: Pose } => {
  const side = swing(p) * 6;
  return {
    a: { ...FRONT.a, ...WIDE, head: { tilt: 6 + side / 2 }, left: hold("leftShoulder", [2, 4, 8], [0.5, -0.5, 0.6], [0, -1, -0.2]), right: open(20, 20, 20, { hand: "relaxed" }), torso: { side } },
    b: { ...FRONT.b, ...WIDE, head: { tilt: -6 + side / 2 }, left: { bend: 100, hand: "thumb", lift: 30, roll: 0, toward: 50 }, right: open(52, -30, 24), torso: { side } },
  };
};
const pat = (up: number): Pose => ({ ...STEP, head: { nod: 8, tilt: 6 }, left: { lift: 10 }, right: hold("back", [-2, 2 + up, -4 - up * 0.8], [0.1, 0.8, 0.5], [0, 0, 1], "open"), torso: { lean: 6, turn: 12 } });
/** With the hand on the side of the camera. */
/** Half to the camera, with the hand that is next to the other one, so that it is not in front of a face. */
const waves = (who: "a" | "b", twist: number): Pose => {
  const { left, ...pose } = wave(twist);
  const k = who === "a" ? 1 : -1;
  return { ...pose, facing: -74 * k, head: { tilt: 5 * k, turn: 22 * k }, [who === "a" ? "left" : "right"]: left!, torso: { side: 0 } };
};
const weep = (p: number): Pose => ({ ...on3("eyes"), facing: 180, head: { nod: 22, tilt: swing(p) * 3 }, torso: { lean: 14 + swing(p, 0.25) * 3 } });
const on3 = (at: "eyes") => arms(on("left", at, [4, -10, 5], { hand: "relaxed" }), on("right", at, [4, -10, 5], { hand: "relaxed" }));

export const greet = tidy({
  handshake: {
    moment: 2, name: ["握手", "Handshake"],
    pair: once(3.8,
      [{ at: 0, loop: "walk" }, to(1.1, {}, "smile", 0.35), to(1.6, shake(0), "smile", 0.45), ...shakes, to(3.3, {}, "smile", 0.5)],
      [to(0, {}), to(1.6, shake(0), "smile", 0.5), ...shakes, to(3.3, {}, "smile", 0.5)],
      { arms: 0.6, by: 1.6, heads: 1.27 }),
  },
  highFive: {
    moment: 0.86, name: ["擊掌", "High five"],
    pair: once(2, ...(["a", "b"] as const).map(() => [to(0, {}, "smile"), to(0.55, FIVE[0]!, "smile", 0.4, { pass: true }), to(0.8, FIVE[1]!, "smile", 0.25, { ease: "in" }), to(1, FIVE[1]!, "smile", 0.1), to(1.6, {}, "smile", 0.5)]) as [never, never],
      { arms: 0.72, by: 0.8, heads: 1.4 }),
  },
  fistBump: {
    moment: 0.86, name: ["碰拳", "Fist bump"],
    pair: once(2, ...(["a", "b"] as const).map(() => [to(0, {}), to(0.5, BUMP[0]!, "smile", 0.4, { pass: true }), to(0.75, BUMP[1]!, "smile", 0.25), to(1, BUMP[1]!, "smile", 0.1), to(1.25, { ...BUMP[0]!, right: { bend: 60, hand: "open", lift: 40, roll: 0, toward: 50 } }, "smile", 0.2, { pass: true }), to(1.7, {}, "smile", 0.4)]) as [never, never],
      { arms: 0.66, by: 0.75, heads: 1.27 }),
  },
  hug: {
    around: -20, moment: 2, name: ["擁抱", "Hug"],
    pair: once(3.6,
      [{ at: 0, loop: "walk", mood: "smile", pose: OPEN }, to(1.6, hug(0), "smile", 0.75), to(2.1, hug(4), "smile", 0.4), to(2.7, hug(-4), "smile", 0.5), to(3.2, hug(0), "smile", 0.4)],
      [{ at: 0, loop: "walk", mood: "smile", pose: OPEN }, to(1.6, hug(0), "smile", 0.75), to(1.9, hug(-2, 6), "smile", 0.2), to(2.1, hug(-4), "smile", 0.2), to(2.7, hug(4), "smile", 0.5), to(3.2, hug(0), "smile", 0.4)],
      { aside: 1, by: 1.6, heads: 0.62 }),
  },
  armsAround: {
    moment: 0, name: ["搭肩", "Arms around shoulders"],
    pair: round(2.4, [0, 0.25, 0.5, 0.75].map((p) => to(p * 2.4, beside(p).a, "smile")), [0, 0.25, 0.5, 0.75].map((p) => to(p * 2.4, beside(p).b, "smile")), { aside: 0.3, heads: 0.98, shoulders: 1.05 }),
  },
  sayGoodbye: {
    moment: 1, name: ["揮手道別", "Wave goodbye"],
    pair: once(4.4,
      [to(0, {}, "smile"), ...Array.from({ length: 9 }, (_, i) => to(0.5 + i * 0.4, waves("a", i % 2 ? -52 : -86), "smile", 0.4))],
      [to(0, {}, "smile"), ...[-86, -52, -86, -52].map((x, i) => to(0.5 + i * 0.3, waves("b", x), "smile", 0.3)), to(2, { ...STEP, facing: 90 }, "smile", 0.4, { pass: true }), { at: 2.4, loop: "walk", mood: "calm", over: 0.4, pose: { facing: 180 } }],
      { arms: 1.15, by: 0, heads: 1.85 }),
  },
  bowing: {
    moment: 2.4, name: ["鞠躬回禮", "Bow to each other"],
    pair: once(4,
      [to(0, {}), to(0.9, bow(36), "calm", 0.6), to(1.3, bow(36), "calm", 0.1), to(1.8, {}, "smile", 0.45), to(3.4, bow(8), "smile", 0.4), to(3.8, {}, "smile", 0.35)],
      [to(0, {}), to(1, bow(6), "calm", 0.4), to(2.2, bow(36), "calm", 0.6), to(2.7, bow(36), "calm", 0.1), to(3.3, {}, "smile", 0.5)],
      { arms: 0.95, heads: 2.2 }),
  },
  comfort: {
    moment: 0.3, name: ["拍背安慰", "Pat on the back"],
    pair: round(1.2, [0, 0.3, 0.6, 0.9].map((at, i) => to(at, pat(i % 2 ? 7 : 0), "sad")), [0, 0.25, 0.5, 0.75].map((p) => to(p * 1.2, weep(p), "sad")), { arms: 0.42, heads: 1.02 }),
  },
});
