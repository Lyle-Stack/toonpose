import type { Key } from "../core/motion";
import type { Arm, Pose } from "../core/pose";
import type { Library } from "./entry";
import { arm, arms, evenly, leg, legs, on, palms, stay, swing, tidy } from "./entry";

const open = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "open", ...more });
const grip = (lift: number, toward: number, bend: number, more: Arm = {}): Arm => arm(lift, toward, bend, { hand: "fist", ...more });
/** On both hands and the toes, face down: `down` is how far the elbows are bent. */
const press = (down: number, more: Pose = {}): Pose => ({ ...arms(open(84 - down * 44, 88 - down * 60, 4 + down * 92, { roll: 90, wrist: -70 })), ...legs(leg(0, 0, 40, 3)), head: { nod: -24 }, whole: { rest: 1, tip: 84 }, ...more });
/** On its back with the knees up: `up` lifts the trunk, and the legs stay where they are. */
const sit = (up: number): Pose => ({ left: on("left", "chest", [4, 14, 6]), right: on("right", "chest", [4, 14, 10]), ...legs(leg(44 + up * 45, 96, -8, 4)), head: { nod: 16 }, torso: { lean: up * 34 }, whole: { rest: 1 - up, tip: -88 + up * 46 } });
/** Both hands at the bar on the floor. */
const LIFT: Pose = { ...arms(grip(52, 86, 2, { roll: 90 })), ...legs(leg(78, 84, 0, 10)), head: { nod: -20 }, torso: { lean: 58 } };

export const gym = tidy({
  jumpingJack: {
    moment: 0.42, around: 0, name: ["開合跳", "Jumping jack"],
    motion: {
      keys: [
        { at: 0, mood: "smile", pose: { ...arms(arm(12, 0, 10, { hand: "open" })), ...legs(leg(16, 26)) } },
        { at: 0.16, mood: "smile", pose: { ...arms(arm(70, 0, 12, { hand: "open" })), ...legs(leg(0, 4, -30, 14)), lift: 0.16 } },
        { at: 0.4, mood: "smile", pose: { ...arms(arm(160, 0, 14, { hand: "open" })), ...legs(leg(10, 18, 0, 32)) } },
        { at: 0.58, mood: "smile", pose: { ...arms(arm(90, 0, 12, { hand: "open" })), ...legs(leg(0, 4, -30, 16)), lift: 0.16 } },
      ],
      loop: true,
      seconds: 0.82,
      speed: 0,
    },
  },
  highKnees: {
    moment: 0, around: -60, name: ["高抬腿", "High knees"],
    motion: {
      keys: evenly(4, 0.56, (_, i) => {
        const [up, down] = [leg(96, 104, 0), leg(-4, 6, -24)];
        const isLeft = i === 0;
        if (i % 2) return { ...arms(grip(26, 60, 86, { roll: 0 })), ...legs(leg(36, 60, -10), leg(36, 60, -10)), lift: 0.12 };
        return { left: isLeft ? grip(38, -60, 84, { roll: 0 }) : grip(48, 84, 96, { roll: 0 }), right: isLeft ? grip(48, 84, 96, { roll: 0 }) : grip(38, -60, 84, { roll: 0 }), leftLeg: isLeft ? up : down, rightLeg: isLeft ? down : up, torso: { lean: 2, turn: isLeft ? -8 : 8 } };
      }),
      loop: true, seconds: 0.56, speed: 0,
    },
  },
  buttKicks: {
    moment: 0, around: -60, name: ["後踢腿跑", "Butt kicks"],
    motion: {
      keys: evenly(4, 0.56, (_, i) => {
        const [up, down] = [leg(-6, 134, -40), leg(-2, 8, -20)];
        const isLeft = i === 0;
        if (i % 2) return { ...arms(grip(26, 60, 86, { roll: 0 })), ...legs(leg(2, 66, -30)), lift: 0.1 };
        return { left: isLeft ? grip(34, -50, 84, { roll: 0 }) : grip(40, 80, 92, { roll: 0 }), right: isLeft ? grip(40, 80, 92, { roll: 0 }) : grip(34, -50, 84, { roll: 0 }), leftLeg: isLeft ? up : down, rightLeg: isLeft ? down : up, torso: { lean: 8, turn: isLeft ? 6 : -6 } };
      }),
      loop: true, seconds: 0.56, speed: 0,
    },
  },
  squat: {
    moment: 1.1, around: -55, name: ["深蹲", "Squat"],
    motion: {
      keys: ([[0, 0], [0.9, 1], [1.2, 1], [1.8, 0]] as const).map(([at, down]): Key => ({ at, mood: "doubt", pose: { ...arms(open(12 + down * 74, 84, 10, { roll: 60 })), ...legs(leg(4 + down * 92, 8 + down * 106, 0, 12)), head: { nod: -down * 14 }, torso: { lean: 2 + down * 34 } } })),
      loop: true, seconds: 2.2, speed: 0,
    },
  },
  lunge: {
    moment: 0.75, around: -60, name: ["弓箭步蹲", "Lunges"],
    motion: {
      keys: evenly(8, 3.6, (_, i) => {
        const far = i % 4;
        const [front, back] = [leg(74, 80), leg(-14, 82, -36)];
        const hips = arms(grip(30, 40, 84));
        if (far === 0) return { ...hips };
        if (far === 1 || far === 3) return i < 4 ? { ...hips, leftLeg: leg(38, 40, 0), rightLeg: leg(-4, 12, -10) } : { ...hips, leftLeg: leg(-4, 12, -10), rightLeg: leg(38, 40, 0) };
        return i < 4 ? { ...hips, leftLeg: front, rightLeg: back, torso: { lean: 4 } } : { ...hips, leftLeg: back, rightLeg: front, torso: { lean: 4 } };
      }),
      loop: true, seconds: 3.6, speed: 0,
    },
  },
  pushUp: {
    moment: 0, around: -60, name: ["伏地挺身", "Push-ups"],
    motion: { keys: ([[0, 0], [0.65, 1], [0.8, 1], [1.3, 0]] as const).map(([at, down]): Key => ({ at, mood: "doubt", pose: press(down) })), loop: true, seconds: 1.5, speed: 0 },
  },
  sitUp: {
    moment: 0.9, around: -60, name: ["仰臥起坐", "Sit-ups"],
    motion: { keys: ([[0, 0], [0.2, 0], [0.9, 1], [1.1, 1], [1.9, 0]] as const).map(([at, up]): Key => ({ at, mood: "doubt", pose: sit(up) })), loop: true, seconds: 2.1, speed: 0 },
  },
  plank: stay({ ...press(0), ...arms(open(84, 88, 90, { roll: 60, twist: 10 })) }, ["棒式", "Plank"], -60),
  mountainClimber: {
    moment: 0, around: -60, name: ["登山跑", "Mountain climbers"],
    motion: { keys: evenly(4, 0.7, (_, i) => { const [near, far, half] = [leg(108, 136, 10), leg(0, 2, 40), leg(56, 112, 10)]; return press(0, i % 2 ? { leftLeg: half, rightLeg: half } : i ? { leftLeg: far, rightLeg: near } : { leftLeg: near, rightLeg: far }); }, "doubt"), loop: true, seconds: 0.7, speed: 0 },
  },
  burpee: {
    moment: 2.55, around: -60, name: ["波比跳", "Burpees"],
    motion: {
      keys: [
        { at: 0, pose: {} },
        { at: 0.5, pose: { ...arms(open(70, 88, 6, { roll: 90, wrist: -60 })), ...legs(leg(112, 138, -10, 8)), head: { nod: -20 }, torso: { lean: 44 }, whole: { tip: 16 } } },
        { at: 0.9, pose: press(0) }, { at: 1.2, pose: press(0.8) }, { at: 1.5, pose: press(0) },
        { at: 1.9, pose: { ...arms(open(70, 88, 6, { roll: 90, wrist: -60 })), ...legs(leg(112, 138, -10, 8)), head: { nod: -20 }, torso: { lean: 44 }, whole: { tip: 16 } } },
        { at: 2.3, mood: "smile", pose: { ...arms(open(110, 0, 20)), ...legs(leg(0, 2, -36, 4)), head: { nod: -8 } } },
        { at: 2.55, mood: "smile", pose: { ...arms(open(160, 0, 10, { reach: 0.8 })), ...legs(leg(-6, 10, -36, 4)), fly: 0.13, head: { nod: -8 } } },
        { at: 2.8, pose: { ...arms(open(110, 0, 20)), ...legs(leg(14, 26, -10, 6)) } },
      ],
      loop: true, seconds: 3.1, speed: 0,
    },
  },
  handstand: stay({ ...arms(open(174, 40, 0, { reach: 1, roll: 90, wrist: -70 })), leftLeg: leg(-4, 4, -40, 2), rightLeg: leg(4, 4, -40, 2), head: { nod: -14 }, whole: { tip: 180 } }, ["倒立", "Handstand"], -45),
  bridge: stay({ ...arms(open(172, 40, 0, { reach: 1, roll: 90, wrist: -70 })), ...legs(leg(-30, 84, 10, 8)), head: { nod: -30 }, torso: { lean: -25 }, whole: { rest: 1, tip: -110 } }, ["下腰拱橋", "Bridge"], -65),
  splits: stay({ ...arms(open(92, 0, 6)), ...legs({ foot: -20, lift: 89, toward: 4 }), head: { nod: -4 } }, ["劈腿", "Splits"], 0),
  armCircles: {
    moment: 0.3, around: -20, name: ["手臂繞圈", "Arm circles"],
    motion: { keys: evenly(8, 1.2, (p) => ({ ...arms(open(92 + swing(p) * 24, 4 + swing(p, 0.25) * 26, 4)), ...legs(leg(0, 2, 0, 8)) })), loop: true, seconds: 1.2, speed: 0 },
  },
  sideBend: {
    moment: 0.9, around: 0, name: ["側彎伸展", "Side bends"],
    motion: {
      keys: ([[0, 0], [0.7, 1], [1.2, 1], [1.9, 0], [2.6, -1], [3.1, -1]] as const).map(([at, s]): Key => {
        const [up, hip] = [(k: number): Arm => open(20 + k * 146, 0, 12 + k * 26, { reach: 0.8 * k }), 1];
        return { at, pose: { left: up(s < 0 ? hip : 0), right: up(s > 0 ? hip : 0), ...legs(leg(0, 2, 0, 12)), head: { tilt: s * 12 }, torso: { side: s * 32 }, whole: { side: s * 4 } } };
      }),
      loop: true, seconds: 3.8, speed: 0,
    },
  },
  toeTouch: {
    moment: 1.1, around: -70, name: ["彎腰摸腳尖", "Toe touches"],
    motion: {
      keys: ([[0, 0, 160, 0], [0.8, 1, 72, 48], [1.2, 1, 76, 56], [1.9, 0, 164, 0]] as const).map(([at, down, lift, tip]): Key => ({ at, pose: { ...arms(open(lift, 84, 4, { reach: (1 - down) * 0.8 })), ...legs(leg(tip, 4)), head: { nod: down * -16 }, torso: { lean: down * 44 - 2 }, whole: { tip } } })),
      loop: true, seconds: 2.6, speed: 0,
    },
  },
  quadStretch: stay({ left: open(84, 10, 6), right: arm(24, -60, 30, { hand: "fist" }), leftLeg: leg(0, 4), rightLeg: leg(-6, 136, -40), torso: { lean: 4 } }, ["單腳站拉大腿", "Quad stretch"], -70),
  yogaTree: stay({ ...palms(2), leftLeg: leg(0, 0), rightLeg: { bend: 126, foot: -40, lift: 58, toward: 8, twist: -84 } }, ["瑜珈樹式", "Tree pose"], 0),
  pullUp: {
    moment: 0.9, around: -20, name: ["引體向上", "Pull-ups"],
    motion: {
      keys: ([[0, 0], [0.8, 1], [1, 1], [1.7, 0]] as const).map(([at, up]): Key => ({ at, mood: "doubt", pose: { ...arms(grip(166 - up * 96, -6, 6 + up * 118, { reach: 1 - up * 0.5, roll: -80, twist: -up * 88 })), hang: 1.25, leftLeg: leg(-4, 30, -30), rightLeg: leg(-10, 50, -30), head: { nod: -12 }, torso: { lean: -6 } } })),
      loop: true, props: [{ by: 0, is: "bar", on: "hands" }], seconds: 2, speed: 0,
    },
  },
  dumbbell: {
    moment: 0.6, around: -30, name: ["啞鈴彎舉", "Dumbbell curls"],
    motion: {
      keys: evenly(6, 2, (p) => { const curl = (q: number) => grip(12 + (1 - swing(q)) * 6, 76, 12 + (1 - swing(q)) * 60, { roll: -70 }); return { left: curl(p), right: curl(p + 0.5), ...legs(leg(4, 8, 0, 8)), torso: { side: swing(p, 0.25) * 3 } }; }, "doubt"),
      loop: true, props: [{ is: "dumbbell", on: "left" }, { is: "dumbbell", on: "right" }], seconds: 2, speed: 0,
    },
  },
  deadlift: {
    moment: 2, around: -40, name: ["硬舉", "Deadlift"],
    motion: {
      keys: [
        { at: 0, mood: "doubt", pose: LIFT }, { at: 0.4, mood: "doubt", over: 0.1, pose: LIFT },
        { at: 1.4, mood: "angry", over: 0.9, pose: { ...arms(grip(12, 70, 4, { roll: 90 })), ...legs(leg(0, 2, 0, 10)), head: { nod: -8 }, torso: { lean: -5 } } },
        { at: 2.3, mood: "smile", over: 0.2, pose: { ...arms(grip(12, 70, 4, { roll: 90 })), ...legs(leg(0, 2, 0, 10)), head: { nod: -10 }, torso: { lean: -6 } } },
        { at: 3.2, mood: "doubt", over: 0.8, pose: LIFT },
      ],
      props: [{ is: "barbell", on: "hands" }],
      seconds: 3.6,
    },
  },
  hulaHoop: {
    moment: 0, around: 15, name: ["搖呼拉圈", "Hula hoop"],
    motion: {
      keys: evenly(8, 0.9, (p) => ({ ...arms(open(100, 4, 60 + swing(p) * 6, { twist: -80 })), leftLeg: leg(6 + swing(p, 0.25) * 6, 12 - swing(p) * 7, 0, 10 + swing(p) * 3), rightLeg: leg(6 + swing(p, 0.25) * 6, 12 + swing(p) * 7, 0, 10 - swing(p) * 3), head: { tilt: swing(p) * 3 }, torso: { lean: swing(p, 0.25) * 7, side: swing(p) * 9 }, whole: { side: -swing(p) * 3 } }), "smile"),
      loop: true, props: [{ is: "hulaHoop", on: "hips" }], seconds: 0.9, speed: 0,
    },
  },
} satisfies Library);
