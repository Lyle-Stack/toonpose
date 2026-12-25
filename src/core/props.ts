import type { Body } from "./body";
import { deskHeight, hipHeight, seatHeight, seatPad, tallOf } from "./body";
import type { Quat, Vec } from "./math";
import { RAD, across, add, clamp, combine, cross, fromAxes, mixVec, mul, rotate, sub, turn, unit } from "./math";
import type { Motion } from "./motion";
import { EASE, phaseAt, sample, travel } from "./motion";
import type { ArmBones, Bones } from "./solve";
import { HAND } from "./solve";

/**
 * Something simple around the figure. All sizes come from the body, so a chair
 * fits everybody. `left`, `up` and `front` are in heights of the figure.
 */
export interface Prop {
  is: PropName;
  /** It stands where the figure is at this second, and looks the way it does. */
  by?: number;
  /**
   * Where on the figure. With `by` it stands where that is at this second: a ring to
   * hang on, a wall under a foot. Without `by` it goes along: what a hand holds, a
   * chair that turns, a bag on the back.
   */
  on?: Anchor;
  left?: number;
  up?: number;
  front?: number;
  /** Degrees, to the figure's left. */
  turn?: number;
  /** 1 changes nothing. */
  size?: number;
  /** For what is carried and thrown: where it is at these times. */
  path?: readonly Stop[];
  /** Only there from one second to another. It fades in just before, and out just after. */
  during?: readonly [number, number];
}
/** Seconds. */
const FADE = 0.25;
export const PROPS = [
  "chair", "desk", "laptop", "mouse", "board", "door", "wall", "block", "stairs", "hurdle", "bar", "ladder", "trampoline", "sandpit",
  "basketball", "hoop", "football", "volleyball", "baseball", "tennisBall", "bowlingBall",
  "bat", "racket", "golfClub", "dumbbell", "barbell", "hulaHoop", "rope", "jumpRope", "sword", "bow", "arrow", "gem", "parachute",
  "phone", "pen", "paper", "papers", "cup", "box", "bag", "umbrella", "camera", "toothbrush", "bowl", "chopsticks", "pan", "broom", "bicycle",
] as const;
export type PropName = (typeof PROPS)[number];
/** What is round and flies: its size next to a basketball. */
export const BALLS = { baseball: 0.42, basketball: 1, bowlingBall: 0.9, football: 0.92, tennisBall: 0.42, volleyball: 0.88 } as const satisfies Partial<Record<PropName, number>>;
export const ANCHORS = ["left", "right", "hands", "leftFoot", "rightFoot", "hips", "back", "leftEar", "rightEar"] as const;
export type Anchor = (typeof ANCHORS)[number];
/** These stay upright in a hand. */
const LEVEL: readonly PropName[] = ["umbrella", "bag", "box", "papers", "pan", "camera", "mouse", "block", "rope"];

/** A handle lies across the palm, so what is on it leans to where the fingers point: degrees. */
const SLANT: Partial<Record<PropName, number>> = { bat: 40, golfClub: 55, racket: 50, sword: 20 };

/** With the same `on` twice it is carried from one to the other. Otherwise it flies there. */
export interface Stop {
  at: number;
  on?: Holder;
  left?: number;
  up?: number;
  front?: number;
  /** How high it flies on its way here, over the straight line, in heights of the figure. */
  arc?: number;
}
/** `hands` is between both, `hoop` is its ring. `floor` is under the stops around it: a bounce between two hands, or what fell out of the ring. */
export const HOLDERS = [...ANCHORS, "floor", "hoop"] as const;
export type Holder = (typeof HOLDERS)[number];

/** A prop at a moment, seen from under the hips like the bones. */
export interface Placed {
  is: PropName;
  /** On the floor under its middle, or the middle of a ball. */
  at: Vec;
  turn: Quat;
  size: number;
  /** How high the part is that matters: a seat, a desk, the ring. */
  high: number;
  /** Something round that rolls, and what goes around once in a loop: degrees. A door: how far it is open. A bow: 1 is drawn. */
  rolled: number;
  /** What it goes along with. Nothing when it stands or flies. */
  on?: Anchor;
  /** Both hands, for what is between them. */
  hands: readonly [Vec, Vec];
  /** A rope goes through these. */
  through?: readonly Vec[];
  /** Under 1 while it fades in or out. */
  seen?: number;
}

export const ballSize = (body: Body, is: PropName = "basketball") => tallOf(body) * 0.068 * ((BALLS as Partial<Record<PropName, number>>)[is] ?? 1);
/** A step of the stairs, in leg lengths: how high and how far. */
export const STAIR = [0.3, 0.42] as const;
/** From one rung of a ladder to the next. */
export const RUNG = 0.4;

// Where a chair stands and where a ball is caught is the same in every picture, so it is worked out once.
const stills = new WeakMap<Motion, WeakMap<Body, Map<number, Bones>>>();
function stillAt(motion: Motion, body: Body, time: number): Bones {
  const { loop, seconds } = motion;
  const t = Math.round((loop ? ((time % seconds) + seconds) % seconds : time) * 1e6) / 1e6;
  const bodies = stills.get(motion) ?? new WeakMap<Body, Map<number, Bones>>();
  stills.set(motion, bodies);
  const known = bodies.get(body) ?? new Map<number, Bones>();
  bodies.set(body, known);
  const bones = known.get(t) ?? sample(motion, body, t).bones;
  known.set(t, bones);
  return bones;
}

/** The props of a motion at a moment, for `drawFigure`. `now` are its bones then, if they are known. */
export function propsAt(motion: Motion, body: Body, time: number, bonesNow?: Bones): Placed[] {
  if (!motion.props?.length) return [];
  const { loop, seconds } = motion;
  const seenOf = ({ during }: Prop) => (during ? clamp(1 - Math.max(during[0] - time, time - during[1]) / FADE, 0, 1) : 1);
  const props = motion.props.filter((p) => seenOf(p) > 0);
  if (!props.length) return [];
  /** The one that belongs to this one. When there are several, one after the other, it is the last that is there by then. */
  const other = (is: PropName, { during }: Prop) => {
    const at = during ? clamp(time, during[0], during[1]) : time;
    return motion.props!.findLast((p) => p.is === is && (p.during?.[0] ?? 0) <= at);
  };
  const now = travel(motion, body, time);
  const tall = tallOf(body);
  let own = bonesNow;
  const bonesAt = (t: number) => (t === time ? (own ??= sample(motion, body, t).bones) : stillAt(motion, body, t));
  const facingAt = (t: number) => {
    const [x, , z] = rotate(bonesAt(t).pelvis.turn, [0, 0, 1]);
    return Math.hypot(x, z) < 1e-6 ? 0 : Math.atan2(x, z) / RAD;
  };
  const offset = ({ left = 0, up = 0, front = 0 }: { left?: number; up?: number; front?: number }): Vec => [left * tall, up * tall, front * tall];
  const handsAt = (t: number): [Vec, Vec] => [inHand(bonesAt(t).left, body, 0), inHand(bonesAt(t).right, body, 0)];
  const phase = phaseAt(motion, time);
  const stands = (prop: Prop): Placed => {
    const t = prop.by ?? 0;
    const facing = turn([0, 1, 0], facingAt(t));
    const spot = prop.on ? holderOf(bonesAt(t), body, prop.on, 0) : ([0, 0, 0] as Vec);
    const at = add(add(travel(motion, body, t), [spot[0], 0, spot[2]]), rotate(facing, offset(prop)));
    const rolled = prop.is === "door" ? 100 * EASE.inOut(clamp((time - t) / 0.7, 0, 1)) : 0;
    return { at: sub(at, now), hands: handsAt(time), high: highOf(prop, body, prop.by === undefined ? null : bonesAt(t), spot), is: prop.is, rolled, size: prop.size ?? 1, turn: turn([0, 1, 0], facingAt(t) + (prop.turn ?? 0)) };
  };
  /** Goes along with a part of the figure. */
  const held = (prop: Prop, on: Anchor): Placed => {
    const bones = bonesAt(time);
    const upright = turn([0, 1, 0], facingAt(time) + (prop.turn ?? 0));
    const [left, right] = handsAt(time);
    const own = LEVEL.includes(prop.is) ? upright : combine(axesOf(bones, on, left, right, upright), combine(turn([0, 1, 0], prop.turn ?? 0), turn([1, 0, 0], (SLANT[prop.is] ?? 0) * (on === "left" ? -1 : 1))));
    const spot: Vec = on === "hips" ? [0, -travel(motion, body, time)[1], 0] : holderOf(bones, body, on, 0);
    const arrow = other("arrow", prop)?.path?.findLast((s) => s.on === "right")?.at ?? Infinity;
    // A block is pushed, not carried: it stays on the floor.
    const at: Vec = prop.is === "block" ? [spot[0], 0, spot[2]] : spot;
    return { at: add(at, rotate(own, offset(prop))), hands: [left, right], high: prop.is === "block" ? spot[1] * 1.2 : bones.pelvis.at[1], is: prop.is, on, rolled: prop.is === "bow" ? (time <= arrow ? 1 : 0) : phase * 360, size: prop.size ?? 1, turn: own };
  };
  const placed = (prop: Prop): Placed => {
    if (!prop.path?.length) return prop.on && prop.by === undefined ? held(prop, prop.on) : stands(prop);
    const { path } = prop;
    const hoop = other("hoop", prop);
    const r = prop.is in BALLS ? ballSize(body, prop.is) * (prop.size ?? 1) : 0;
    /** Where a stop is in the world, at that time. */
    const place = (stop: Stop, t: number): Vec => {
      const bones = bonesAt(t);
      const facing = turn([0, 1, 0], facingAt(t));
      const own = rotate(facing, offset(stop));
      if (stop.on === "hoop" && hoop) return add(add(ringOf(stands(hoop)), now), own);
      const from: Vec = stop.on && stop.on !== "floor" && stop.on !== "hoop" ? holderOf(bones, body, stop.on, r) : [0, r, 0];
      return add(add(travel(motion, body, t), from), own);
    };
    const n = path.length;
    const first = path[0]!;
    let i = path.findLastIndex((s) => s.at <= time);
    let [a, b] = [path[Math.max(0, i)]!, path[Math.min(n - 1, i + 1)]!];
    if (loop) {
      const round = Math.floor((time - first.at) / seconds);
      const t = time - round * seconds;
      i = path.findLastIndex((s) => s.at <= t);
      a = { ...path[i]!, at: path[i]!.at + round * seconds };
      b = i + 1 < n ? { ...path[i + 1]!, at: path[i + 1]!.at + round * seconds } : { ...first, at: first.at + (round + 1) * seconds };
    }
    const p = b.at > a.at ? Math.min(1, Math.max(0, (time - a.at) / (b.at - a.at))) : 1;
    const isCarried = a.on === b.on && a.on !== "floor" && a.on !== "hoop" && a.on !== undefined;
    // A bounce is under the hands around it.
    const spot = (stop: Stop): Vec => {
      if (stop.on === "floor") {
        const k = path.findIndex((s) => s.at === stop.at && s.on === stop.on);
        const before = path[k - 1];
        if (before?.on === "hoop" || before?.on === "floor") {
          const [x, , z] = spot(before);
          return add([x, r, z], rotate(turn([0, 1, 0], facingAt(stop.at)), offset(stop)));
        }
      }
      const own = place(stop, stop.at);
      const k = path.findIndex((s) => Math.abs((((s.at - stop.at) % seconds) + seconds) % seconds) < 1e-6 && s.on === stop.on);
      const [x, y] = loop ? [path[(k - 1 + n) % n]!, path[(k + 1) % n]!] : [path[k - 1], path[k + 1]];
      if (stop.on !== "floor" || !x || !y || x.on === "floor" || y.on === "floor" || x.on === "hoop") return own;
      const wrap = (s: Stop, way: 1 | -1) => ({ ...s, at: stop.at + way * ((((way * (s.at - stop.at)) % seconds) + seconds) % seconds) });
      const [from, to] = [wrap(x, -1), wrap(y, 1)].map((s) => place(s, s.at)) as [Vec, Vec];
      const under = mixVec(from, to, 0.5);
      return add([under[0], r, under[2]], rotate(turn([0, 1, 0], facingAt(stop.at)), offset(stop)));
    };
    const at = isCarried ? mixVec(place(a, time), place(b, time), p) : mixVec(spot(a), spot(b), p);
    const arc = isCarried ? 0 : 4 * p * (1 - p) * (b.arc ?? 0) * tall;
    // It turns while it flies.
    const spins = isCarried ? 0 : (p * (b.at - a.at) * 500) % 360;
    return { at: add(sub(at, now), [0, arc, 0]), hands: handsAt(time), high: 0, is: prop.is, rolled: spins, size: prop.size ?? 1, turn: turn([0, 1, 0], facingAt(time) + (prop.turn ?? 0)) };
  };
  return props.map((prop) => {
    const seen = seenOf(prop);
    return seen < 1 ? { ...placed(prop), seen } : placed(prop);
  });
}

export function holderOf(bones: Bones, body: Body, on: Anchor, r: number): Vec {
  switch (on) {
    case "hands": return mul(add(inHand(bones.left, body, r), inHand(bones.right, body, r)), 0.5);
    case "left": case "right": return inHand(bones[on], body, r);
    // Under the sole.
    case "leftFoot": case "rightFoot": {
      const { points, sole, toes } = bones[on === "leftFoot" ? "leftLeg" : "rightLeg"];
      return add(points[2], add(mul(sole, 7 * body.foot + r), mul(toes, 5 * body.foot)));
    }
    case "leftEar": case "rightEar": {
      const { width, height } = body.head;
      return add(bones.head.at, rotate(bones.head.turn, [(on === "leftEar" ? 1 : -1) * (width / 2 + 4 * body.hand), height * 0.36, 0]));
    }
    case "hips": return bones.pelvis.at;
    case "back": return add(bones.torso.at, rotate(bones.torso.turn, [0, body.torso * 0.5, -body.depth]));
  }
}
/** In a hand: x is where the palm looks, y goes up through the fist. Between two hands: x goes from the right one to the left one. */
function axesOf(bones: Bones, on: Anchor, left: Vec, right: Vec, upright: Quat): Quat {
  if (on === "back") return bones.torso.turn;
  if (on === "leftEar" || on === "rightEar") return bones.head.turn;
  if (on === "left" || on === "right") return fromAxes(bones[on].palm, bones[on].thumb, cross(bones[on].palm, bones[on].thumb));
  if (on !== "hands") return upright;
  const x = unit(sub(left, right));
  const y = unit(across(Math.abs(x[1]) > 0.9 ? rotate(upright, [0, 0, 1]) : [0, 1, 0], x));
  return fromAxes(x, y, cross(x, y));
}
/** The middle of a ball that lies in the hand. */
function inHand(arm: ArmBones, body: Body, r: number): Vec {
  return add(arm.points[2], add(mul(arm.fingers, HAND * body.hand * 0.5), mul(arm.palm, r + 3 * body.hand)));
}
function highOf(prop: Prop, body: Body, bones: Bones | null, spot: Vec): number {
  const size = prop.size ?? 1;
  switch (prop.is) {
    // As high as it sits at that moment.
    case "chair": return bones ? Math.max(hipHeight(body) * 0.2, bones.pelvis.at[1] - seatPad(body)) : seatHeight(body);
    case "desk": case "laptop": return deskHeight(body);
    // Over the head, and not lower than the hand that puts the ball in.
    case "hoop": return Math.max(tallOf(body) * 1.12, bones ? Math.max(bones.left.points[2][1], bones.right.points[2][1]) : 0) * size;
    case "bar": case "ladder": case "rope": return spot[1] || tallOf(body) * 1.25;
    // As high as what holds on to it, or good to jump on.
    case "block": return prop.on ? spot[1] : (body.thigh + body.shin) * 0.6 * size;
    default: return 0;
  }
}
/** The middle of the ring: in front of the board. */
export function ringOf(hoop: Placed): Vec {
  return add(hoop.at, [0, hoop.high, 0]);
}

