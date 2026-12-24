import type { Key, Motion } from "../core/motion";
import type { Arm, Pose } from "../core/pose";
import type { Stop } from "../core/props";
import type { Library } from "./entry";
import { arm, arms, evenly, gone, leg, legs, on, palms, swing, tidy } from "./entry";
import { walks } from "./walks";

/** The hand over the ball: the forearm is level when it waits, and goes down with the push. */
const over = (down: number, toward = 62): Arm => arm(34 + down * 6, toward, 74 - down * 52, { hand: "open", roll: 88, wrist: -20 + down * 50 });
/** Both hands at the ball, this high. */
const hold = (lift: number, bend: number, reach = 0): Pose => arms(arm(lift, 88, bend, { hand: "open", reach, roll: 0, wrist: 0 }));
/** The ball is gone: one hand points after it, the other one goes down. In front of the face, not over it. */
const shot = (lift: number, bend: number, other: number): Pose => ({ left: arm(other, 80, bend + 6, { hand: "open", reach: 0.6 }), right: arm(lift, 88, bend, { hand: "relaxed", reach: 1, wrist: 62 }) });
/** With the hand on the far side, so the arm goes up behind the head and not over the face. */
const slam = (lift: number, bend: number, other: number): Pose => ({ left: arm(lift, 84, bend, { hand: "open", reach: 1 }), right: arm(other, 30, 50, { hand: "open" }) });
/** It went in. */
const yes: Pose = arms(arm(70, 45, 118, { hand: "fist" }));
const low: Pose = { ...legs(leg(34, 52, 0, 8)), torso: { lean: 20 }, head: { nod: -8 } };
const bounce = (at: number, hand: "left" | "right", next: "left" | "right" = hand): Stop[] => [{ at, on: hand }, { at: at + 0.14, on: hand }, { at: at + 0.3, arc: 0.01, on: "floor" }, { at: at + 0.5, arc: 0.03, on: next }];

const running = walks.run.motion;
/** One bounce for every two steps. */
const dribbling = {
  ...running,
  keys: running.keys.map((k): Key => {
    const p = k.at / running.seconds;
    // Down with the ball at the start of the round, up again to meet it.
    const down = p < 0.2 ? Math.sin((p / 0.2) * (Math.PI / 2)) : p < 0.55 ? 1 : p < 0.85 ? 1 - (p - 0.55) / 0.3 : 0;
    return { ...k, pose: { ...k.pose, right: over(down, 70), torso: { ...k.pose?.torso, turn: (k.pose?.torso?.turn ?? 0) * 0.4 } } };
  }),
} satisfies Motion;
const RUN = running.seconds;
/** Where the ball is while it runs for so many rounds. */
const bounces = (rounds: number): Stop[] =>
  Array.from({ length: rounds }, (_, i): Stop[] => [{ at: i * RUN, on: "right" }, { at: i * RUN + RUN * 0.2, on: "right" }, { at: i * RUN + RUN * 0.5, arc: 0.01, on: "floor" }, { at: i * RUN + RUN * 0.88, arc: 0.03, on: "right" }]).flat();
const START = Math.round(RUN * 2 * 100) / 100;
/** Through the ring, to the floor and once more up. */
const falls = (at: number): Stop[] => [{ at: at + 0.12, on: "hoop", up: -0.12 }, { at: at + 0.5, on: "floor" }, { arc: 0.18, at: at + 1, front: -0.12, on: "floor" }, { arc: 0.06, at: at + 1.3, front: -0.08, on: "floor" }];
const open = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "open", ...more });
/** A hand around a handle. */
const grip = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "fist", roll: 0, ...more });
const BAT: Pose = { left: grip(74, 130, 50), right: grip(60, 30, 116, { roll: -90 }), ...legs(leg(26, 44, 0, 20)), head: { turn: 46 }, torso: { lean: 12, turn: -24 } };
const GOLF: Pose = { left: grip(34, 114, 4), right: grip(34, 114, 8), ...legs(leg(20, 26, 0, 12)), head: { nod: 0 }, torso: { lean: 26 } };
/** Low and wide: how far out each foot is, and which one is off the ground. */
const slide = (left: number, right: number, upLeft: number, upRight: number): Pose => ({
  ...arms(open(76, 14, 30, { roll: 80 })), leftLeg: leg(38 + upLeft * 0.5, 58 + upLeft, 0, left), rightLeg: leg(38 + upRight * 0.5, 58 + upRight, 0, right), head: { nod: -8 }, torso: { lean: 26 },
});

export const balls = tidy({
  dribble: {
    moment: 0.3, around: -35, name: ["原地運球", "Dribble"],
    motion: {
      keys: [
        { at: 0, pose: { ...low, left: arm(40, 60, 60, { hand: "open" }), right: over(0) } },
        { at: 0.14, pose: { ...low, left: arm(38, 60, 58, { hand: "open" }), right: over(0.9), ...legs(leg(36, 56, 0, 8)) } },
        { at: 0.3, pose: { ...low, left: arm(38, 60, 58, { hand: "open" }), right: over(1) } },
        { at: 0.48, pose: { ...low, left: arm(40, 60, 60, { hand: "open" }), right: over(0.15) } },
      ],
      loop: true,
      props: [{ is: "basketball", path: [{ at: 0, on: "right" }, { at: 0.14, on: "right" }, { arc: 0.01, at: 0.3, on: "floor" }, { arc: 0.03, at: 0.5, on: "right" }] }],
      seconds: 0.62,
      speed: 0,
    },
  },
  dribbleRun: {
    moment: 0.1, around: -65, name: ["跑著運球", "Dribble on the run"],
    motion: { ...dribbling, props: [{ is: "basketball", path: bounces(1) }] },
  },
  crossover: {
    moment: 0.28, around: -15, name: ["左右換手運球", "Crossover"],
    motion: {
      keys: [
        { at: 0, pose: { ...low, left: over(0.7, 80), right: over(0, 50), torso: { lean: 26, side: -8, turn: -10 } } },
        { at: 0.16, pose: { ...low, left: over(0.5, 80), right: over(1, 96), torso: { lean: 28, side: -4, turn: -2 } } },
        { at: 0.44, pose: { ...low, left: over(0.1, 74), right: over(0.8, 86), torso: { lean: 26, side: 6, turn: 8 } } },
        { at: 0.6, pose: { ...low, left: over(0, 50), right: over(0.7, 80), torso: { lean: 26, side: 8, turn: 10 } } },
        { at: 0.76, pose: { ...low, left: over(1, 96), right: over(0.5, 80), torso: { lean: 28, side: 4, turn: 2 } } },
        { at: 1.04, pose: { ...low, left: over(0.8, 86), right: over(0.1, 74), torso: { lean: 26, side: -6, turn: -8 } } },
      ],
      loop: true,
      props: [{ is: "basketball", path: [...bounce(0, "right", "left"), ...bounce(0.6, "left", "right")] }],
      seconds: 1.2,
      speed: 0,
    },
  },
  jumpShot: {
    moment: 1.12, around: -60, name: ["跳投", "Jump shot"],
    motion: {
      keys: [
        { at: 0, pose: { ...low, ...hold(38, 70) } },
        { at: 0.5, over: 0.4, pass: true, pose: { ...low, ...hold(44, 78), ...legs(leg(52, 82, 0, 6)), torso: { lean: 26 } } },
        { at: 0.82, pass: true, pose: { ...hold(80, 66, 0.8), ...legs(leg(-2, 4, -36, 4)), head: { nod: -10 }, torso: { lean: 2 } } },
        { at: 1.05, pass: true, pose: { ...hold(92, 70, 1), ...legs(leg(0, 14, -34, 4)), fly: 0.11, head: { nod: -14 }, torso: { lean: -4 } } },
        { at: 1.2, mood: "calm", pass: true, pose: { ...shot(108, 26, 78), ...legs(leg(2, 16, -34, 4)), fly: 0.11, head: { nod: -14 } } },
        { at: 1.45, pass: true, pose: { ...shot(106, 24, 70), ...legs(leg(14, 16, -18, 6)), fly: 0.01, head: { nod: -14 } } },
        { at: 1.65, pose: { ...shot(102, 26, 60), ...legs(leg(36, 52, 0, 6)), head: { nod: -14 }, torso: { lean: 12 } } },
        { at: 2.2, over: 0.4, pose: { ...shot(100, 26, 34), head: { nod: -14 } } },
        { at: 2.75, mood: "smile", over: 0.4, pose: yes },
      ],
      props: [
        { by: 0, front: 0.95, is: "hoop" },
        { is: "basketball", path: [{ at: 0, on: "hands" }, { at: 1.12, on: "hands" }, { arc: 0.4, at: 1.95, on: "hoop" }, ...falls(1.95)] },
      ],
      seconds: 3.4,
    },
  },
  freeThrow: {
    moment: 1.45, around: -60, name: ["罰球", "Free throw"],
    motion: {
      keys: [
        { at: 0, pose: { ...hold(30, 74), head: { nod: 6 } } },
        { at: 0.6, over: 0.5, pose: { ...hold(32, 78), head: { nod: -10 } } },
        { at: 1.05, over: 0.4, pass: true, pose: { ...hold(44, 88), ...legs(leg(32, 50, 0, 3)), head: { nod: -12 }, torso: { lean: 14 } } },
        { at: 1.35, pass: true, pose: { ...hold(88, 68, 0.9), ...legs(leg(4, 6, -20, 3)), head: { nod: -14 } } },
        { at: 1.52, pass: true, pose: { ...shot(108, 26, 78), ...legs(leg(0, 0, -34, 3)), head: { nod: -14 } } },
        { at: 1.85, pose: { ...shot(104, 26, 60), ...legs(leg(0, 0, -30, 3)), head: { nod: -14 } } },
        { at: 2.7, mood: "smile", over: 0.5, pose: {} },
      ],
      props: [
        { by: 0, front: 0.95, is: "hoop" },
        { is: "basketball", path: [{ at: 0, on: "hands" }, { at: 1.45, on: "hands" }, { arc: 0.45, at: 2.35, on: "hoop" }, ...falls(2.35)] },
      ],
      seconds: 3.7,
    },
  },
  layup: {
    moment: START + 0.78, around: -60, name: ["上籃", "Layup"],
    motion: {
      keys: [
        { at: 0, loop: dribbling },
        // Takes the ball in both hands, one long step, another one, and up.
        { at: START + 0.12, over: 0.14, pass: true, pose: gone(0.2, { ...hold(56, 70), leftLeg: leg(-20, 26, -34), rightLeg: leg(34, 28, 6), torso: { lean: 12 } }) },
        { at: START + 0.36, pass: true, pose: gone(0.6, { ...hold(60, 80), leftLeg: leg(36, 32, 4), rightLeg: leg(-14, 40, -34), torso: { lean: 10 } }) },
        { at: START + 0.56, pass: true, pose: gone(0.9, { ...hold(84, 70, 0.7), leftLeg: leg(-8, 4, -38), rightLeg: leg(62, 90), head: { nod: -12 }, torso: { lean: 0 } }) },
        { at: START + 0.78, mood: "smile", pass: true, pose: gone(1.7, { left: arm(158, 35, 6, { hand: "open", reach: 1, wrist: 10 }), right: arm(60, 60, 50, { hand: "open" }), leftLeg: leg(-10, 16, -36), rightLeg: leg(70, 96), fly: 0.15, head: { nod: -18 } }) },
        { at: START + 0.94, mood: "smile", pass: true, pose: gone(2.2, { left: arm(146, 45, 10, { hand: "open", reach: 0.8, wrist: 40 }), right: arm(50, 40, 40, { hand: "open" }), leftLeg: leg(-6, 22, -34), rightLeg: leg(48, 70), fly: 0.12, head: { nod: -20 } }) },
        { at: START + 1.2, mood: "smile", pass: true, pose: gone(2.5, { ...arms(arm(80, 30, 30, { hand: "open" })), ...legs(leg(16, 14, -14, 4)), fly: 0 }) },
        { at: START + 1.4, mood: "smile", pose: gone(2.6, { ...arms(arm(56, 40, 30, { hand: "open" })), ...legs(leg(44, 66, 0, 6)), torso: { lean: 18 } }) },
        { at: START + 1.95, mood: "smile", over: 0.45, pose: gone(2.6) },
      ],
      props: [
        { by: START + 0.88, front: 0.12, is: "hoop", left: 0.06, on: "left" },
        { is: "basketball", path: [...bounces(2), { at: START + 0.08, on: "right" }, { at: START + 0.12, on: "hands" }, { at: START + 0.6, on: "hands" }, { arc: 0, at: START + 0.7, on: "left" }, { at: START + 0.84, on: "left" }, { arc: 0.12, at: START + 1.14, on: "hoop" }, ...falls(START + 1.14)] },
      ],
      seconds: START + 2.5,
    },
  },
  dunk: {
    moment: START + 0.86, around: -60, name: ["灌籃", "Dunk"],
    motion: {
      keys: [
        { at: 0, loop: dribbling },
        { at: START + 0.12, over: 0.14, pass: true, pose: gone(0.2, { ...hold(56, 70), leftLeg: leg(-20, 26, -34), rightLeg: leg(34, 28, 6), torso: { lean: 12 } }) },
        { at: START + 0.38, pass: true, pose: gone(0.6, { ...hold(40, 60), ...legs(leg(52, 74, 0, 4)), torso: { lean: 24 } }) },
        { at: START + 0.58, pass: true, pose: gone(0.9, { ...hold(86, 70, 0.8), ...legs(leg(-8, 6, -38)), head: { nod: -14 } }) },
        { at: START + 0.8, mood: "smile", pass: true, pose: gone(1.6, { ...slam(170, 30, 60), ...legs(leg(-16, 76, -30), leg(-10, 84, -30)), fly: 0.25, head: { nod: -14 }, torso: { lean: -8 } }) },
        { at: START + 0.96, mood: "smile", pass: true, pose: gone(2, { ...slam(140, 6, 36), ...legs(leg(16, 60, -20), leg(10, 70, -20)), fly: 0.24, head: { nod: 4 }, torso: { lean: 12 } }) },
        // Hangs on it for a moment.
        { at: START + 1.3, mood: "smile", pose: gone(2.05, { ...slam(150, 4, 30), ...legs(leg(34, 46, -10), leg(26, 40, -10)), fly: 0.22, head: { nod: 2 } }) },
        { at: START + 1.62, ease: "in", mood: "smile", over: 0.28, pass: true, pose: gone(2.05, { ...arms(arm(110, 50, 20, { hand: "open" })), ...legs(leg(10, 12, -20, 4)), fly: 0 }) },
        { at: START + 1.8, mood: "smile", pose: gone(2.05, { ...arms(arm(66, 40, 24, { hand: "open" })), ...legs(leg(50, 76, 0, 6)), torso: { lean: 22 } }) },
        { at: START + 2.3, mood: "smile", over: 0.4, pose: gone(2.05, yes) },
      ],
      props: [
        { by: START + 1, is: "hoop", on: "left" },
        { is: "basketball", path: [...bounces(2), { at: START + 0.08, on: "right" }, { at: START + 0.12, on: "hands" }, { at: START + 0.58, on: "hands" }, { arc: 0, at: START + 0.7, on: "left" }, { at: START + 0.94, on: "left" }, { at: START + 1.02, on: "hoop" }, ...falls(START + 1.02)] },
      ],
      seconds: START + 2.9,
    },
  },
  passChest: {
    moment: 0.8, around: -55, name: ["胸前傳球", "Chest pass"],
    motion: {
      keys: [
        { at: 0, pose: { ...low, ...hold(34, 96) } },
        { at: 0.5, over: 0.35, pass: true, pose: { ...low, ...hold(40, 118), leftLeg: leg(30, 50, 0, 6), rightLeg: leg(10, 40, 0, 6), torso: { lean: 10 } } },
        { at: 0.76, ease: "out", pose: { ...arms(open(84, 84, 2, { roll: 80 })), leftLeg: leg(44, 46, 0, 6), rightLeg: leg(-26, 12, -28, 6), torso: { lean: 16 } } },
        { at: 1.5, mood: "smile", over: 0.5, pose: { ...arms(open(50, 70, 40)), leftLeg: leg(24, 26, 0, 6), rightLeg: leg(-14, 14, -20, 6) } },
      ],
      props: [{ is: "basketball", path: [{ at: 0, on: "hands" }, { at: 0.72, on: "hands" }, { arc: 0.04, at: 1.4, front: 3.6, up: 0.4 }] }],
      seconds: 1.9,
    },
  },
  catchBall: {
    moment: 0.86, around: -55, name: ["接球", "Catch"],
    motion: {
      keys: [
        { at: 0, pose: { ...low, ...arms(open(50, 76, 70, { roll: 60 })) } },
        { at: 0.6, over: 0.4, pose: { ...low, ...arms(open(78, 86, 14, { roll: 70 })), torso: { lean: 24 } } },
        { at: 0.84, over: 0.2, pass: true, pose: { ...low, ...hold(78, 16), torso: { lean: 20 } } },
        { at: 1.15, mood: "smile", pose: { ...hold(36, 104), leftLeg: leg(20, 30, 0, 8), rightLeg: leg(-6, 26, 0, 8), torso: { lean: 4 } } },
        { at: 1.9, mood: "smile", over: 0.4, pose: { ...hold(34, 92), ...legs(leg(8, 12, 0, 6)) } },
      ],
      props: [{ is: "basketball", path: [{ at: 0, front: 3.4, up: 0.45 }, { arc: 0.05, at: 0.8, on: "hands" }, { at: 2.2, on: "hands" }] }],
      seconds: 2.2,
    },
  },
  defendSlide: {
    moment: 0.1, around: 0, name: ["防守滑步", "Defensive slide"],
    motion: {
      keys: [
        { at: 0, pose: slide(36, 36, 0, 0) }, { at: 0.12, pose: slide(28, 28, 0, 30) }, { at: 0.26, pose: slide(14, 16, 0, 0) },
        { at: 0.38, pose: slide(28, 26, 30, 0) },
      ],
      loop: true, seconds: 0.54,
    },
  },
  spinBall: {
    moment: 0, around: 15, name: ["手指轉球", "Spin the ball"],
    motion: {
      keys: evenly(4, 1, (p) => ({ left: arm(82 + swing(p) * 2, 0, 88, { hand: "point", reach: 0.3, roll: 0, twist: -88 }), right: on("right", "rightHip"), ...legs(leg(4, 8 + swing(p, 0.2) * 3, 0, 8)), head: { nod: -4, turn: 24 }, torso: { side: -3 } }), "smile"),
      loop: true, props: [{ is: "basketball", left: 0.125, on: "left", turn: 90 }], seconds: 1, speed: 0,
    },
  },
  soccerKick: {
    moment: 1.6, around: -60, name: ["踢足球", "Kick a football"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.1, over: 0.14, pass: true, pose: { left: open(70, 30, 20), right: open(50, -40, 30), leftLeg: leg(46, 30), rightLeg: leg(-26, 40, -30), torso: { lean: 4 } } },
        { at: 1.33, pass: true, pose: { left: open(80, 10, 20), right: open(50, -58, 20), leftLeg: leg(14, 26), rightLeg: leg(-42, 96, -40), torso: { lean: 6, turn: -16 } } },
        { at: 1.52, pass: true, pose: { left: open(74, 60, 30), right: open(50, -40, 20), leftLeg: leg(-2, 22), rightLeg: leg(24, 10, -30), torso: { lean: 8 } } },
        { at: 1.72, ease: "out", pose: { left: open(70, 90, 30), right: open(60, -40, 20), leftLeg: leg(-14, 4, -26), rightLeg: leg(84, 4, -10), torso: { lean: 4, turn: 16 }, whole: { tip: -8 } } },
        { at: 2.2, mood: "smile", over: 0.45, pose: { ...arms(arm(30, 40, 30)), leftLeg: leg(-10, 20, -16), rightLeg: leg(16, 18) } },
      ],
      props: [{ is: "football", path: [{ at: 1.52, front: 0.17, left: -0.05 }, { arc: 0.12, at: 2.4, front: 4.4, up: 0.9 }] }],
      seconds: 2.6,
    },
  },
  header: {
    moment: 0.98, around: -60, name: ["頭槌", "Header"],
    motion: {
      keys: [
        { at: 0, pose: { ...low, ...arms(open(46, 30, 50)), head: { nod: -20 } } },
        { at: 0.56, over: 0.4, pass: true, pose: { ...arms(arm(40, -50, 20)), ...legs(leg(48, 78, 0, 6)), head: { nod: -22 }, torso: { lean: 24 } } },
        { at: 0.8, pass: true, pose: { ...arms(open(80, 10, 60)), ...legs(leg(-12, 30, -36, 4)), fly: 0.12, head: { nod: -22 }, torso: { lean: -20 } } },
        { at: 1, pass: true, pose: { ...arms(open(60, -30, 70)), ...legs(leg(18, 30, -34, 4)), fly: 0.13, head: { nod: 8 }, torso: { lean: 18 } } },
        { at: 1.24, pass: true, pose: { ...arms(open(60, 20, 40)), ...legs(leg(14, 20, -20, 6)), fly: 0.01, head: { nod: 4 }, torso: { lean: 18 } } },
        { at: 1.42, pose: { ...arms(open(54, 40, 40)), ...legs(leg(42, 64, 0, 6)), torso: { lean: 24 } } },
        { at: 1.95, mood: "smile", over: 0.4, pose: yes },
      ],
      props: [{ is: "football", path: [{ at: 0, front: 3, up: 0.9 }, { arc: 0.3, at: 0.97, front: 0.14, up: 1.04 }, { arc: 0.06, at: 1.8, front: 4, up: 0.1 }] }],
      seconds: 2.4,
    },
  },
  volleyServe: {
    moment: 1.3, around: -50, name: ["排球發球", "Volleyball serve"],
    motion: {
      keys: [
        { at: 0, pose: { left: open(60, 84, 30, { roll: -90 }), right: arm(40, -30, 50), leftLeg: leg(16, 14), rightLeg: leg(-12, 12, -14) } },
        { at: 0.35, over: 0.25, pass: true, pose: { left: open(46, 84, 30, { roll: -90 }), right: arm(50, -40, 50), leftLeg: leg(24, 30), rightLeg: leg(-8, 26, -14), head: { nod: 4 }, torso: { lean: 10 } } },
        { at: 0.66, pass: true, pose: { left: open(120, 70, 10, { reach: 0.4, roll: -90 }), right: open(80, -30, 90), leftLeg: leg(14, 10), rightLeg: leg(-14, 14, -20), head: { nod: -16 }, torso: { lean: -8, turn: -20 } } },
        { at: 1, pass: true, pose: { left: open(116, 60, 20), right: open(110, -30, 100, { reach: 0.4 }), leftLeg: leg(20, 14), rightLeg: leg(-16, 20, -20), head: { nod: -16 }, torso: { lean: -14, turn: -30 } } },
        { at: 1.24, pass: true, pose: { left: open(50, 60, 50), right: open(150, 66, 10, { reach: 1, roll: 80 }), leftLeg: leg(18, 12), rightLeg: leg(-26, 12, -34), head: { nod: -10 }, torso: { lean: 8, turn: 16 } } },
        { at: 1.5, ease: "out", pose: { left: open(30, -30, 40), right: open(60, 100, 14), leftLeg: leg(38, 36), rightLeg: leg(-30, 20, -36), torso: { lean: 24, turn: 24 } } },
        { at: 2.1, mood: "smile", over: 0.45, pose: { ...arms(arm(26, 40, 40)), leftLeg: leg(16, 18), rightLeg: leg(-10, 16, -14) } },
      ],
      props: [{ is: "volleyball", path: [{ at: 0, on: "left" }, { at: 0.64, on: "left" }, { arc: 0.2, at: 1.22, on: "right" }, { arc: 0.14, at: 2.1, front: 4.6, up: 0.5 }] }],
      seconds: 2.5,
    },
  },
  spike: {
    moment: 1.66, around: -55, name: ["排球扣殺", "Volleyball spike"],
    motion: {
      keys: [
        { at: 0, loop: "run" },
        { at: 1.12, over: 0.16, pass: true, pose: { ...arms(arm(56, -60, 10, { hand: "open" })), ...legs(leg(56, 80, 0, 4), leg(36, 74, -6, 4)), head: { nod: -10 }, torso: { lean: 30 } } },
        { at: 1.36, pass: true, pose: gone(0.5, { left: open(140, 70, 10, { reach: 0.6 }), right: open(110, -20, 90, { reach: 0.4 }), ...legs(leg(-20, 40, -36, 4), leg(-10, 50, -36, 4)), fly: 0.13, head: { nod: -14 }, torso: { lean: -18, turn: -24 } }) },
        { at: 1.52, pass: true, pose: gone(0.9, { left: open(120, 60, 20, { reach: 0.4 }), right: open(124, -20, 104, { reach: 0.6 }), ...legs(leg(-26, 64, -36, 4), leg(-20, 80, -36, 4)), fly: 0.21, head: { nod: -14 }, torso: { lean: -24, turn: -30 } }) },
        { at: 1.68, mood: "angry", pass: true, pose: gone(1.2, { left: open(40, 50, 60), right: open(146, 66, 6, { reach: 1, roll: 80 }), ...legs(leg(18, 30, -34, 4)), fly: 0.2, torso: { lean: 10, turn: 16 } }) },
        { at: 1.96, pass: true, pose: gone(1.6, { left: open(50, -30, 40), right: open(50, 100, 20), ...legs(leg(16, 20, -20, 6)), fly: 0.02, torso: { lean: 22, turn: 20 } }) },
        { at: 2.12, pose: gone(1.7, { ...arms(open(54, 50, 50)), ...legs(leg(46, 70, 0, 6)), torso: { lean: 28 } }) },
        { at: 2.65, mood: "smile", over: 0.42, pose: gone(1.7, yes) },
      ],
      props: [{ is: "volleyball", path: [{ at: 0.8, front: 2, left: 1, up: 1 }, { arc: 0.45, at: 1.66, on: "right" }, { at: 2, front: 1.8 }, { arc: 0.4, at: 2.7, front: 3.4 }] }],
      seconds: 3,
    },
  },
  pitch: {
    moment: 1.44, around: -55, name: ["棒球投球", "Pitch"],
    motion: {
      keys: [
        { at: 0, pose: { ...palms(0), facing: -60, head: { turn: 50 } } },
        { at: 0.7, over: 0.6, pose: { ...palms(8), facing: -64, leftLeg: leg(100, 110, -20), rightLeg: leg(2, 10), head: { turn: 54 }, torso: { lean: -4 } } },
        { at: 1.08, over: 0.32, pass: true, pose: { left: open(86, 30, 10), right: arm(80, -30, 40, { hand: "fist" }), facing: -50, leftLeg: leg(56, 40, 0, 36), rightLeg: leg(10, 50, 0, 10), head: { turn: 44 }, torso: { lean: 4, side: -10 } } },
        { at: 1.3, pass: true, pose: { left: arm(60, 40, 70), right: arm(98, -26, 88, { hand: "fist", twist: -70 }), facing: -14, leftLeg: leg(50, 34), rightLeg: leg(-30, 44, -36), head: { turn: 10 }, torso: { lean: -6, turn: -14 } } },
        { at: 1.46, mood: "angry", pass: true, pose: { left: arm(40, 30, 90), right: arm(116, 60, 14, { hand: "open", roll: 80 }), leftLeg: leg(60, 60), rightLeg: leg(-38, 44, -40), torso: { lean: 24, turn: 20 } } },
        { at: 1.72, ease: "out", pose: { left: arm(40, -30, 70), right: arm(40, 118, 20), leftLeg: leg(64, 56), rightLeg: leg(-50, 56, -40), head: { nod: -24 }, torso: { lean: 50, turn: 26 } } },
        { at: 2.4, mood: "smile", over: 0.5, pose: { ...arms(arm(26, 40, 40)), leftLeg: leg(16, 18), rightLeg: leg(-10, 16, -14) } },
      ],
      props: [{ is: "baseball", path: [{ at: 0, on: "hands" }, { at: 0.9, on: "hands" }, { at: 1, on: "right" }, { at: 1.45, on: "right" }, { arc: 0.02, at: 2, front: 4.6, up: 0.4 }] }],
      seconds: 2.8,
    },
  },
  batSwing: {
    moment: 1.16, around: 0, name: ["棒球揮棒", "Swing a bat"],
    motion: {
      keys: [
        { at: 0, pose: BAT },
        { at: 0.75, over: 0.4, pass: true, pose: { ...BAT, leftLeg: leg(40, 60, -10, 20), rightLeg: leg(16, 40, 0, 16), torso: { lean: 12, turn: -32 } } },
        { at: 1, pass: true, pose: { left: grip(70, 118, 20), right: grip(56, 84, 80, { roll: -20 }), leftLeg: leg(10, 14, 0, 34), rightLeg: leg(20, 50, -16, 12), head: { turn: 30 }, torso: { lean: 14, turn: -10 } } },
        { at: 1.14, mood: "angry", pass: true, pose: { left: grip(66, 78, 10), right: grip(70, 112, 10, { roll: 80 }), leftLeg: leg(6, 8, 0, 34), rightLeg: leg(20, 60, -30, 10), head: { turn: 24 }, torso: { lean: 14, turn: 18 } } },
        { at: 1.4, ease: "out", pose: { left: grip(74, 24, 130), right: grip(84, 122, 50), leftLeg: leg(4, 6, 0, 32), rightLeg: leg(16, 64, -34, 6), head: { nod: -8, turn: 30 }, torso: { lean: 4, turn: 44 } } },
        { at: 2.3, mood: "smile", over: 0.5, pose: { left: grip(74, 24, 130), right: grip(84, 122, 50), leftLeg: leg(4, 6, 0, 26), rightLeg: leg(10, 40, -30, 6), head: { nod: -14, turn: 40 }, torso: { turn: 40 } } },
      ],
      props: [{ is: "bat", on: "right" }, { is: "baseball", path: [{ at: 0.7, front: 0.4, left: 4, up: 0.5 }, { at: 1.14, front: 0.42, left: 0.3, up: 0.52 }, { arc: 0.2, at: 2, front: 0.8, left: 4.5, up: 1.4 }] }],
      seconds: 2.7,
    },
  },
  tennisSwing: {
    moment: 1.12, around: -40, name: ["網球正拍", "Tennis forehand"],
    motion: {
      keys: [
        { at: 0, pose: { left: arm(44, 84, 70), right: grip(44, 80, 60), ...legs(leg(26, 40, 0, 14)), torso: { lean: 14 } } },
        { at: 0.65, over: 0.5, pass: true, pose: { left: open(74, 70, 30), right: grip(66, -34, 40), leftLeg: leg(34, 40, 0, 10), rightLeg: leg(-10, 46, 0, 16), head: { turn: 34 }, torso: { lean: 8, turn: -44 } } },
        { at: 0.92, pass: true, pose: { left: open(70, 40, 40), right: grip(56, -4, 20), leftLeg: leg(44, 46, 0, 8), rightLeg: leg(-20, 30, -20, 14), head: { turn: 20 }, torso: { lean: 10, turn: -24 } } },
        { at: 1.1, mood: "angry", pass: true, pose: { left: open(60, 10, 60), right: grip(64, 22, 8), leftLeg: leg(44, 42, 0, 8), rightLeg: leg(-26, 26, -30, 12), torso: { lean: 10, turn: 8 } } },
        { at: 1.38, ease: "out", pose: { left: open(60, -10, 80), right: grip(104, 116, 70), leftLeg: leg(38, 30, 0, 8), rightLeg: leg(-26, 30, -36, 10), torso: { lean: 4, turn: 40 } } },
        { at: 2.1, mood: "smile", over: 0.5, pose: { left: arm(44, 84, 70), right: grip(44, 80, 60), ...legs(leg(20, 32, 0, 12)), torso: { lean: 10 } } },
      ],
      props: [{ is: "racket", on: "right" }, { is: "tennisBall", path: [{ at: 0.2, front: 4, left: -0.3, up: 0.9 }, { at: 0.8, front: 0.9, left: -0.35 }, { arc: 0.04, at: 1.1, front: 0.08, left: -0.06, on: "right" }, { arc: 0.2, at: 1.9, front: 4.6, up: 0.6 }] }],
      seconds: 2.5,
    },
  },
  golfSwing: {
    moment: 1.62, around: 0, name: ["高爾夫揮桿", "Golf swing"],
    motion: {
      keys: [
        { at: 0, pose: GOLF },
        { at: 0.4, pose: GOLF, over: 0.1 },
        { at: 1.05, over: 0.6, pose: { left: grip(104, 128, 10), right: grip(80, 40, 100), leftLeg: leg(24, 40, -8, 8), rightLeg: leg(14, 18, 0, 14), head: { nod: 4 }, torso: { lean: 18, turn: -44 } } },
        { at: 1.34, ease: "in", over: 0.27, pass: true, pose: { ...GOLF, leftLeg: leg(14, 16, 0, 16), rightLeg: leg(22, 40, -10, 8), torso: { lean: 26, turn: 6 } } },
        { at: 1.62, ease: "out", pose: { left: grip(80, 30, 100), right: grip(110, 122, 14), leftLeg: leg(4, 4, 0, 14), rightLeg: leg(14, 50, -40, 4), head: { nod: 0, turn: 30 }, torso: { lean: 4, turn: 44 } } },
        { at: 2.7, mood: "smile", over: 0.5, pose: { left: grip(76, 30, 104), right: grip(100, 122, 30), leftLeg: leg(4, 4, 0, 14), rightLeg: leg(12, 44, -38, 4), head: { nod: -8, turn: 44 }, torso: { lean: 0, turn: 44 } } },
      ],
      props: [{ is: "golfClub", on: "right" }, { is: "tennisBall", path: [{ at: 1.34, front: 0.4, left: 0.06 }, { arc: 0.5, at: 2.4, front: 0.6, left: 5, up: 0.8 }], size: 0.6 }],
      seconds: 3,
    },
  },
  bowling: {
    moment: 1.86, around: -60, name: ["打保齡球", "Bowling"],
    motion: {
      keys: [
        { at: 0, pose: { ...hold(30, 96), torso: { lean: 6 } } },
        { at: 0.5, over: 0.4, pass: true, pose: { left: open(50, 70, 50), right: arm(44, 86, 40, { hand: "open", roll: -80 }), leftLeg: leg(-10, 16, -16), rightLeg: leg(26, 14, 8), torso: { lean: 10 } } },
        { at: 0.95, pass: true, pose: { left: open(60, 30, 20), right: arm(8, 40, 4, { hand: "open", roll: -80 }), leftLeg: leg(28, 18, 6), rightLeg: leg(-16, 20, -20), torso: { lean: 18 } } },
        { at: 1.35, pass: true, pose: { left: open(74, 10, 14), right: arm(64, -58, 4, { hand: "open", roll: -80 }), leftLeg: leg(-18, 26, -20), rightLeg: leg(34, 36), head: { nod: -14 }, torso: { lean: 34 } } },
        { at: 1.72, pass: true, pose: gone(0.5, { left: open(80, 0, 14), right: arm(20, 80, 4, { hand: "open", roll: -80 }), leftLeg: leg(76, 82), rightLeg: leg(-30, 26, -40, 0), head: { nod: -26 }, torso: { lean: 46 } }) },
        { at: 2.05, ease: "out", pose: gone(0.6, { left: open(80, 0, 14), right: arm(100, 88, 20, { hand: "open", roll: -80 }), leftLeg: leg(72, 78), rightLeg: leg(-34, 30, -40, 0), head: { nod: -22 }, torso: { lean: 38 } }) },
        { at: 2.9, mood: "smile", over: 0.5, pose: gone(0.6, yes) },
      ],
      props: [{ is: "bowlingBall", path: [{ at: 0, on: "hands" }, { at: 0.3, on: "hands" }, { at: 0.5, on: "right" }, { at: 1.76, on: "right" }, { at: 1.92, front: 0.7 }, { at: 3.2, front: 5 }] }],
      seconds: 3.3,
    },
  },
} satisfies Library);
