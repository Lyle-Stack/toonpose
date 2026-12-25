import type { Body } from "./body";
import { armWidth, deskHeight, shoulderX, tallOf } from "./body";
import type { Quat, Vec } from "./math";
import { NO_TURN, add, back, clamp, combine, len, mix, mixVec, mul, rotate, sub, turn, unit } from "./math";
import type { Mood, Motion } from "./motion";
import { blendAt, sample, travel } from "./motion";
import type { HoldSpot, Pose } from "./pose";
import type { Anchor, Placed, PropName } from "./props";
import { BALLS, ballSize, holderOf, propsAt } from "./props";
import type { Bones, Limb, Other, Place } from "./solve";
import { HAND } from "./solve";

/** Two at once. Each one's front is where the other one is. */
export interface Pair {
  a: Motion;
  b: Motion;
  near: Near;
  /** Things that belong to both. What only one of them has is in its own motion. */
  props?: readonly Shared[];
  /** Both together go around the middle between them: degrees, from the start to the end. */
  turn?: number;
}
/** How far apart they are. The largest of these counts, so it is right for a long arm and for a large head. */
export interface Near {
  /** 1 is as far as both arms together can reach. */
  arms?: number;
  /** 1 is as far as a leg of the first one reaches. */
  legs?: number;
  /** 1 is with the faces touching. */
  heads?: number;
  /** For two side by side: 1 is with the shoulders touching. */
  shoulders?: number;
  /** How far each one stands to its own left, 1 is half a head. */
  aside?: number;
  /** The second at which they are this near. Before and after that they go where their steps take them. */
  by?: number;
}
export type Who = "a" | "b";
/** One of: it goes from one to the other, both hold it, it stands between them. */
export interface Shared {
  is: PropName;
  size?: number;
  /** Who has it when. From one to the other it flies. */
  path?: readonly Pass[];
  /** Goes along with both. A rope goes from the one to the other. */
  between?: Anchor;
}
export interface Pass {
  at: number;
  who: Who;
  /** `floor` is a bounce on the way between the ones before and after it. */
  on: Anchor | "floor";
  /** How high it flies on its way here, in heights of the figure. */
  arc?: number;
}
export interface Person {
  /** Where it is in the world, not from its hips as in `sample`. */
  bones: Bones;
  mood: Mood;
  blink: number;
  /** On the ground under its hips. */
  at: Vec;
  /** Its own things, and with the first one also those of both. In the world too. */
  props: Placed[];
}
type Bodies = readonly [Body, Body];

const armOf = (body: Body) => body.upperArm + body.foreArm + HAND * body.hand;
const sideOf = (body: Body) => shoulderX(body, 1) + armWidth(body, 1)[0] / 2;
function gapOf([a, b]: Bodies, { arms = 0, heads = 0, legs = 0, shoulders = 0 }: Near): number {
  return Math.max(
    arms * (armOf(a) + armOf(b)), (heads * (a.head.depth + b.head.depth)) / 2, legs * (a.thigh + a.shin + a.foot * 7 + b.depth),
    shoulders * (sideOf(a) + sideOf(b)), a.depth + a.belly + b.depth + b.belly
  );
}
const numberOf = (motion: Motion, time: number, get: (pose: Pose) => number | undefined) => {
  const { join, poses } = blendAt(motion, time);
  return join(poses.map((x) => get(x) ?? 0), mix);
};
const baseOf = (i: number) => turn([0, 1, 0], i ? -90 : 90);
/** From the middle between them to where this one is, without what the hips do on the other one. */
function groundOf({ a, b, near }: Pair, bodies: Bodies, i: number, time: number, gone: Vec): Vec {
  const gap = gapOf(bodies, near);
  const motion = i ? b : a;
  const front = numberOf(motion, time, (x) => x.cross) * gap;
  const stands: Vec = [((near.aside ?? 0) * bodies[i]!.head.width) / 4, 0, front];
  return add([(i ? gap : -gap) / 2, 0, 0], rotate(baseOf(i), add(stands, [gone[0], 0, gone[2]])));
}

/** Both at a moment. The first one is on the left of a camera in front, and looks to the right. */
export function pairAt(pair: Pair, bodies: Bodies, time: number): [Person, Person] {
  const people = peopleAt(pair, bodies, time);
  people[0].props.push(...(pair.props ?? []).map((prop) => sharedAt(prop, pair, bodies, time, people)));
  return people;
}
function peopleAt(pair: Pair, bodies: Bodies, time: number): [Person, Person] {
  const motions = [pair.a, pair.b] as const;
  const { by = 0 } = pair.near;
  const around = pair.turn ? turn([0, 1, 0], (pair.turn * time) / pair.a.seconds) : NO_TURN;
  const places = motions.map((motion, i): Place => {
    const body = bodies[i]!;
    const gone = sub(travel(motion, body, motion.loop ? time : clamp(time, 0, motion.seconds)), travel(motion, body, by));
    return { at: rotate(around, groundOf(pair, bodies, i, time, gone)), turn: combine(around, baseOf(i)) };
  });
  // First everybody alone. Bodies do not depend on hands, so the hands can then go to where the bodies are.
  const alone = motions.map((motion, i) => moved(sample(motion, bodies[i]!, time).bones, places[i]!));
  motions.forEach((motion, i) => {
    const { join, poses } = blendAt(motion, time);
    if (!poses.some((x) => x.ride)) return;
    const hips = alone[i]!.pelvis.at;
    const goal = join(poses.map(({ ride }): Vec => {
      if (!ride) return hips;
      const { at, turn: turned } = spotOn(alone[1 - i]!, bodies[1 - i]!, ride.at);
      const { width, height, depth } = bodies[i]!.head;
      const more = ride.heads ?? [0, 0, 0];
      return add(at, rotate(turned, add(mul(ride.offset ?? [0, 0, 0], bodies[i]!.hand), [more[0] * width, more[1] * height, more[2] * depth])));
    }), mixVec);
    const by = sub(goal, hips);
    places[i] = { ...places[i]!, at: add(places[i]!.at, by) };
    alone[i] = moved(alone[i]!, { at: by, turn: NO_TURN });
  });
  const middles = alone.map((bones, i) => add(bones.torso.at, rotate(bones.torso.turn, [0, bodies[i]!.torso * 0.4, 0])));
  const middle = mixVec(middles[0]!, middles[1]!, 0.5);
  const holding = (all: readonly Bones[]) => motions.map((motion, i) => {
    const place = places[i]!;
    const from = back(place.turn);
    const other: Other = (spot) => {
      if (spot === "middle") return { at: rotate(from, sub(middle, place.at)), turn: NO_TURN };
      const { at, turn: turned } = spotOn(all[1 - i]!, bodies[1 - i]!, spot);
      return { at: rotate(from, sub(at, place.at)), turn: combine(from, turned) };
    };
    return sample(motion, bodies[i]!, time, other);
  });
  let both = holding(alone);
  // Who holds an arm that holds something itself has to look where that went.
  const isOnArm = motions.some((motion) => blendAt(motion, time).poses.some((x) => [x.left, x.right].some((arm) => arm?.hold && /Hand|Arm/.test(arm.hold.at))));
  if (isOnArm) both = holding(both.map(({ bones }, i) => moved(bones, places[i]!)));
  return both.map(({ bones, mood, blink }, i): Person => {
    const place = places[i]!;
    const own = propsAt(motions[i]!, bodies[i]!, time, bones).map((p): Placed => ({ ...p, at: add(place.at, rotate(place.turn, p.at)), hands: p.hands.map((v) => add(place.at, rotate(place.turn, v))) as [Vec, Vec], turn: combine(place.turn, p.turn) }));
    return { at: [place.at[0], 0, place.at[2]], blink, bones: moved(bones, place), mood, props: own };
  }) as [Person, Person];
}

function sharedAt(prop: Shared, pair: Pair, bodies: Bodies, time: number, now: readonly Person[]): Placed {
  const { is, size = 1, path, between } = prop;
  const r = is in BALLS ? ballSize(bodies[0], is) * size : 0;
  const on = (people: readonly Person[], who: Who, anchor: Anchor) => holderOf(people[who === "a" ? 0 : 1]!.bones, bodies[who === "a" ? 0 : 1], anchor, r);
  const upright = combine(pair.turn ? turn([0, 1, 0], (pair.turn * time) / pair.a.seconds) : NO_TURN, baseOf(0));
  const handsOf = (who: Who) => [on(now, who, "left"), on(now, who, "right")] as const;
  const plain = { hands: handsOf("a"), high: 0, is, rolled: 0, size, turn: upright };
  if (between) {
    const ends = [on(now, "a", between), on(now, "b", between)] as const;
    // Each has one end of it.
    if (is !== "rope") return { ...plain, at: mixVec(ends[0], ends[1], 0.5), hands: ends, turn: combine(upright, turn([0, 1, 0], 90)) };
    // Through both hands of both, and what is left of it hangs down behind them.
    const tall = tallOf(bodies[0]);
    const way = unit(sub(ends[1], ends[0]));
    const tail = (from: Vec, side: number): Vec[] => [add(from, [way[0] * side * tall * 0.3, -tall * 0.1, way[2] * side * tall * 0.3]), add(from, [way[0] * side * tall * 0.38, -from[1] + 3, way[2] * side * tall * 0.38])];
    return { ...plain, at: mixVec(ends[0], ends[1], 0.5), through: [...tail(ends[0], -1).reverse(), ...ends, ...tail(ends[1], 1)] };
  }
  if (!path?.length) {
    // On the floor in the middle. A desk is made to stand in front of somebody.
    const [body] = bodies;
    const k = Math.max(0.8, body.torso / 100);
    const front = is === "desk" ? body.depth + body.belly + 7.5 * k + ((body.upperArm + body.foreArm) * 1.15) / 2 : 0;
    return { ...plain, at: rotate(upright, [0, 0, -front]), high: is === "desk" ? deskHeight(body) : 0 };
  }
  const t = pair.a.loop ? ((time % pair.a.seconds) + pair.a.seconds) % pair.a.seconds : time;
  // In a loop the way is the same in every round, wherever they are by then.
  const start = time - t;
  const i = clamp(path.findLastIndex((x) => x.at <= t), 0, path.length - 1);
  const [from, to] = [path[i]!, path[Math.min(path.length - 1, i + 1)]!];
  const at = (stop: Pass): Vec => {
    if (stop.on !== "floor") return on(peopleAt(pair, bodies, start + stop.at), stop.who, stop.on);
    const k = path.indexOf(stop);
    const [x, , z] = mixVec(at(path[k - 1]!), at(path[k + 1]!), 0.5);
    return [x, r, z];
  };
  if (from === to || (from.who === to.who && from.on === to.on && from.on !== "floor")) return { ...plain, at: on(now, from.who, from.on as Anchor), hands: handsOf(from.who), on: from.on as Anchor };
  const p = (t - from.at) / (to.at - from.at);
  const arc = 4 * p * (1 - p) * (to.arc ?? 0) * tallOf(bodies[0]);
  return { ...plain, hands: handsOf(p < 0.5 ? from.who : to.who), at: add(mixVec(at(from), at(to), p), [0, arc, 0]), rolled: r ? (p * (to.at - from.at) * 500) % 360 : 0 };
}

/** Where a part of somebody is. */
export function spotOn(bones: Bones, body: Body, spot: Exclude<HoldSpot, "middle">): Place {
  const { width, height, depth } = body.head;
  const on = ({ at, turn: turned }: Place, v: Vec): Place => ({ at: add(at, rotate(turned, v)), turn: turned });
  switch (spot) {
    case "leftCheek": case "rightCheek": return on(bones.head, [(spot === "leftCheek" ? 1 : -1) * width * 0.34, height * 0.27, depth * 0.36]);
    case "crown": return on(bones.head, [0, height, 0]);
    case "neck": return on(bones.torso, [0, body.torso + body.neck * 0.4, 0]);
    case "chest": return on(bones.torso, [0, body.torso * 0.7, body.depth]);
    case "belly": return on(bones.torso, [0, body.torso * 0.35, body.depth + body.belly]);
    case "back": return on(bones.torso, [0, body.torso * 0.62, -body.depth]);
    case "leftShoulder": return on(bones.torso, [shoulderX(body, 1), body.torso, 0]);
    case "rightShoulder": return on(bones.torso, [-shoulderX(body, -1), body.torso, 0]);
    case "leftArm": case "rightArm": return { at: bones[spot === "leftArm" ? "left" : "right"].points[1], turn: bones.torso.turn };
    // Under the knee, where it is carried.
    case "leftKnee": case "rightKnee": {
      const [hip, knee] = bones[spot === "leftKnee" ? "leftLeg" : "rightLeg"].points;
      return { at: mixVec(hip, knee, 0.8), turn: bones.pelvis.turn };
    }
    case "leftHand": case "rightHand": {
      const { points, fingers } = bones[spot === "leftHand" ? "left" : "right"];
      return { at: add(points[2], mul(fingers, HAND * body.hand * 0.5)), turn: bones.torso.turn };
    }
  }
}

/** Where a camera that goes along with both looks, on the ground. It stays where it is when they do not go far. */
export function followPair(pair: Pair, bodies: Bodies, time: number): Vec {
  const { by = 0 } = pair.near;
  const motions = [pair.a, pair.b];
  // Who is carried does not go by itself.
  const who = [0, 1].filter((i) => !motions[i]!.keys.every((k) => k.pose?.ride));
  const middle = (t: number): Vec => mul(who.map((i) => {
    const [motion, body] = [motions[i]!, bodies[i]!];
    const gone = sub(travel(motion, body, motion.loop ? t : clamp(t, 0, motion.seconds)), travel(motion, body, by));
    return rotate(baseOf(i), [gone[0], 0, gone[2]]);
  }).reduce(add), 1 / who.length);
  if (pair.a.loop) return add(middle(0), mul(sub(middle(pair.a.seconds), middle(0)), time / pair.a.seconds));
  const far = [0.25, 0.5, 0.75, 1].map((p) => len(sub(middle(p * pair.a.seconds), middle(0))));
  return Math.max(...far) < tallOf(bodies[0]) * 1.2 ? [0, 0, 0] : middle(time);
}

/** The same bones somewhere else. */
function moved(bones: Bones, { at, turn: turned }: Place): Bones {
  const to = (v: Vec) => add(at, rotate(turned, v));
  const way = (v: Vec) => rotate(turned, v);
  const part = (p: { at: Vec; turn: Quat }) => ({ at: to(p.at), turn: combine(turned, p.turn) });
  const limb = <T extends Limb>(l: T): T => ({ ...l, hinge: way(l.hinge), points: l.points.map(to) as unknown as Limb["points"] });
  const arm = (a: Bones["left"]) => ({ ...limb(a), fingers: way(a.fingers), palm: way(a.palm), thumb: way(a.thumb) });
  const leg = (l: Bones["leftLeg"]) => ({ ...limb(l), sole: way(l.sole), toes: way(l.toes) });
  return { ...bones, head: part(bones.head), left: arm(bones.left), leftLeg: leg(bones.leftLeg), pelvis: part(bones.pelvis), right: arm(bones.right), rightLeg: leg(bones.rightLeg), torso: part(bones.torso) };
}
