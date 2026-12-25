import type { Body, Change } from "./core/body";
import { BODIES, reshape } from "./core/body";
import type { Vec } from "./core/math";
import type { Key, Motion } from "./core/motion";
import { EASE } from "./core/motion";
import type { Arm, Hand, Leg, Pose, Spot, Touch } from "./core/pose";
import type { Prop, Stop } from "./core/props";
import { ANCHORS, HOLDERS, PROPS } from "./core/props";
import { LIMITS } from "./core/pose";
import type { Light, TimeOfDay } from "./draw/light";
import { TIMES } from "./draw/light";
import { OUTFITS } from "./draw/outfit";
import type { Camera } from "./draw/view";
import { LOOPS } from "./motions/loops";
import { touchOf } from "./poses";

export type BodyName = keyof typeof BODIES;
export type OutfitName = keyof typeof OUTFITS;
/** Everything of one picture that moves, as it is written down and shared. */
export interface Scene {
  motion: Motion;
  body: { from: BodyName } & Change;
  outfit: OutfitName;
  camera: Camera;
  /** Without it the colours are flat. */
  light?: Light;
  /** `false` leaves out all things around the figure. */
  props?: boolean;
}
export const sceneBody = ({ body: { from, ...change } }: Scene): Body => reshape(BODIES[from], change);

export const MOODS = ["calm", "smile", "surprised", "doubt", "sad", "angry", "sleep"] as const;
export const HANDS = ["relaxed", "open", "fist", "point", "thumb", "peace"] as const satisfies readonly Hand[];
export const SPOTS = [
  "nose", "mouth", "chin", "eyes", "crown", "leftEar", "rightEar", "chest", "belly", "leftArm", "rightArm", "leftHip", "rightHip", "leftKnee", "rightKnee", "desk", "floor",
] as const satisfies readonly Spot[];
export const LONG = ["head", "neck", "torso", "arms", "hands", "legs", "feet"] as const;
export const WIDE = ["all", "neck", "torso", "belly", "arms", "legs", "leftArm", "rightArm", "leftLeg", "rightLeg"] as const;

type Range = readonly [number, number];
/** Several motions in a row can turn many times. */
const TURNS: Range = [-25000, 25000];
/** What each number may be. The guide for an AI and the check of what it writes both come from here. */
export const RANGES = {
  arm: { bend: LIMITS.arm.bend, lift: LIMITS.arm.lift, reach: [0, 1], roll: LIMITS.arm.roll, toward: LIMITS.arm.toward, twist: LIMITS.arm.twist, wrist: LIMITS.arm.wrist },
  camera: { above: [-10, 35], around: [-360, 360] },
  head: LIMITS.head,
  light: { above: [12, 88], from: [-360, 360] },
  leg: { bend: LIMITS.leg.bend, foot: [-90, 90], lift: [0, 120], reach: [0, 1], toward: [-90, 120], twist: LIMITS.leg.twist },
  go: { front: [-200, 200], left: [-200, 200] },
  pose: { facing: TURNS, fly: [-0.5, 3], hang: [0.1, 5], lift: [0, 1.5], seat: [0.1, 3] },
  prop: { by: [0, 120], front: [-10, 10], left: [-10, 10], size: [0.2, 5], turn: [-360, 360], up: [-1, 10] },
  size: [0.2, 4],
  climb: [-5, 5],
  speed: [-10, 10],
  stop: { arc: [-3, 5], at: [0, 120], front: [-10, 10], left: [-10, 10], up: [-1, 10] },
  time: [0, 120],
  torso: LIMITS.torso,
  whole: { rest: [0, 1], side: TURNS, spin: TURNS, tip: TURNS },
  wings: { flap: [-90, 90], open: [0, 1], raise: [-60, 80] },
} as const satisfies Record<string, Range | Record<string, Range>>;
const MOST_KEYS = 200;
const MOST_PROPS = 60;

/** What was not used as it was written, and why. */
export interface Problem {
  /** Like `keys[2].left.bend`. */
  at: string;
  what: "json" | "object" | "number" | "range" | "choice" | "unknown" | "keys" | "order";
  /** What would be right. */
  hint?: string;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Reads what a person, an AI or a link brings. Only known names and numbers in
 * their range come through: the rest is left out and told, so nothing in it can
 * break the drawing or the page. `null` is when there is nothing to draw.
 */
export function readScene(text: string): { scene: Scene | null; problems: Problem[] } {
  const problems: Problem[] = [];
  const tell = (at: string, what: Problem["what"], hint?: string) => void problems.push({ at, what, ...(hint ? { hint } : {}) });

  const object = (v: unknown, at: string, known: readonly string[]): Record<string, unknown> => {
    if (v === undefined) return {};
    if (!isObject(v)) return tell(at, "object"), {};
    for (const key of Object.keys(v)) if (!known.includes(key)) tell(join(at, key), "unknown", known.join(", "));
    return Object.fromEntries(known.filter((key) => Object.hasOwn(v, key)).map((key) => [key, v[key]]));
  };
  const number = (v: unknown, at: string, [lo, hi]: Range): number | undefined => {
    if (v === undefined) return undefined;
    if (typeof v !== "number" || !Number.isFinite(v)) return tell(at, "number", `${lo}..${hi}`), undefined;
    if (v < lo || v > hi) tell(at, "range", `${lo}..${hi}`);
    return Math.min(hi, Math.max(lo, v));
  };
  const choice = <T extends string>(v: unknown, at: string, names: readonly T[]): T | undefined => {
    if (v === undefined) return undefined;
    if (names.includes(v as T)) return v as T;
    return tell(at, "choice", names.join(", ")), undefined;
  };
  const yes = (v: unknown, at: string): boolean | undefined => {
    if (v !== undefined && typeof v !== "boolean") tell(at, "choice", "true, false");
    return typeof v === "boolean" ? v : undefined;
  };
  const numbers = <K extends string>(from: Record<string, unknown>, at: string, ranges: Partial<Record<K, Range>>) =>
    clean(Object.fromEntries((Object.entries(ranges) as [K, Range][]).map(([key, range]) => [key, number(from[key], join(at, key), range)])) as Partial<Record<K, number>>);
  const vec = (v: unknown, at: string, most: number): Vec | undefined => {
    if (v === undefined) return undefined;
    if (!Array.isArray(v) || v.length !== 3 || v.some((n) => typeof n !== "number" || !Number.isFinite(n) || Math.abs(n) > most)) return tell(at, "number", "[x, y, z]"), undefined;
    return [v[0], v[1], v[2]] as Vec;
  };

  const touch = (v: unknown, at: string, side: "left" | "right"): Touch | undefined => {
    if (v === undefined) return undefined;
    const o = object(v, at, ["at", "offset", "fingers", "palm"]);
    const spot = choice(o.at, `${at}.at`, SPOTS);
    if (!spot) return o.at === undefined ? (tell(`${at}.at`, "choice", SPOTS.join(", ")), undefined) : undefined;
    const own = touchOf(spot, side);
    const offset = vec(o.offset, `${at}.offset`, 300);
    return { at: spot, fingers: vec(o.fingers, `${at}.fingers`, 10) ?? own.fingers, ...(offset ? { offset } : {}), palm: vec(o.palm, `${at}.palm`, 10) ?? own.palm };
  };
  const arm = (v: unknown, at: string, side: "left" | "right"): Arm | undefined => {
    if (v === undefined) return undefined;
    const o = object(v, at, [...Object.keys(RANGES.arm), "hand", "touch"]);
    return clean({ ...numbers(o, at, RANGES.arm), hand: choice(o.hand, `${at}.hand`, HANDS), touch: touch(o.touch, `${at}.touch`, side) });
  };
  const leg = (v: unknown, at: string): Leg | undefined => (v === undefined ? undefined : numbers(object(v, at, Object.keys(RANGES.leg)), at, RANGES.leg));
  /** A part of a pose that is only numbers. */
  const part = <K extends "go" | "head" | "torso" | "whole" | "wings">(o: Record<string, unknown>, at: string, key: K) => {
    const ranges: Record<string, Range> = RANGES[key];
    return o[key] === undefined ? undefined : numbers(object(o[key], join(at, key), Object.keys(ranges)), join(at, key), ranges);
  };
  const pose = (v: unknown, at: string): Pose => {
    const o = object(v, at, POSE_KEYS);
    return clean({
      ...numbers(o, at, RANGES.pose),
      go: part(o, at, "go"),
      head: part(o, at, "head"),
      left: arm(o.left, join(at, "left"), "left"),
      leftLeg: leg(o.leftLeg, join(at, "leftLeg")),
      right: arm(o.right, join(at, "right"), "right"),
      rightLeg: leg(o.rightLeg, join(at, "rightLeg")),
      torso: part(o, at, "torso"),
      whole: part(o, at, "whole"),
      wings: part(o, at, "wings"),
    });
  };
  const list = <T>(v: unknown, at: string, read: (v: unknown, at: string) => T | undefined): T[] | undefined => {
    if (v === undefined) return undefined;
    if (!Array.isArray(v) || v.length > (at.endsWith("path") ? MOST_KEYS : MOST_PROPS)) return tell(at, "keys", `0..${at.endsWith("path") ? MOST_KEYS : MOST_PROPS}`), undefined;
    return v.map((x: unknown, i) => read(x, `${at}[${i}]`)).filter((x) => x !== undefined);
  };
  const span = (v: unknown, at: string): Prop["during"] => {
    if (v === undefined) return undefined;
    if (!Array.isArray(v) || v.length !== 2) return tell(at, "number", "[from, to]"), undefined;
    const [from, to] = v.map((n, i) => number(n, `${at}[${i}]`, RANGES.time));
    if (from === undefined || to === undefined) return undefined;
    if (to < from) tell(`${at}[1]`, "order", `>= ${from}`);
    return [from, Math.max(from, to)];
  };
  const prop = (v: unknown, at: string): Prop | undefined => {
    const o = object(v, at, ["is", "on", ...Object.keys(RANGES.prop), "path", "during"]);
    const is = choice(o.is, `${at}.is`, PROPS);
    if (!is) return o.is === undefined ? (tell(`${at}.is`, "choice", PROPS.join(", ")), undefined) : undefined;
    let last = 0;
    const path = list(o.path, `${at}.path`, (raw, here): Stop => {
      const stop = object(raw, here, ["on", ...Object.keys(RANGES.stop)]);
      const { at: time = last, ...rest } = numbers(stop, here, RANGES.stop) as Partial<Record<keyof typeof RANGES.stop, number>>;
      if (time < last) tell(`${here}.at`, "order", `>= ${last}`);
      last = Math.max(last, time);
      return clean({ at: last, on: choice(stop.on, `${here}.on`, HOLDERS), ...rest });
    });
    return clean({ is, on: choice(o.on, `${at}.on`, ANCHORS), ...numbers(o, at, RANGES.prop), path: path?.length ? path : undefined, during: span(o.during, `${at}.during`) });
  };
  const motion = (v: unknown, at: string, isInner = false): Motion | null => {
    const o = object(v, at, ["seconds", "keys", "loop", "speed", "climb", "props"]);
    if (!Array.isArray(o.keys) || o.keys.length < (isInner ? 2 : 1) || o.keys.length > MOST_KEYS) return tell(join(at, "keys"), "keys", `${isInner ? 2 : 1}..${MOST_KEYS}`), null;
    const isLoop = o.loop === true && o.keys.length > 1;
    if (o.loop !== undefined) yes(o.loop, join(at, "loop"));
    let last = 0;
    const keys = o.keys.map((raw: unknown, i): Key => {
      const here = `${join(at, "keys")}[${i}]`;
      const k = object(raw, here, ["at", "over", "pose", "loop", "mood", "ease", "pass"]);
      const time = number(k.at, `${here}.at`, RANGES.time) ?? (k.at === undefined && i > 0 ? (tell(`${here}.at`, "number", "0..120"), last + 0.5) : last);
      if (time < last || (i > 0 && time === last)) tell(`${here}.at`, "order", `> ${last}`);
      last = i === 0 ? time : Math.max(time, last + 0.01);
      const loop = k.loop === undefined || isInner || isLoop ? undefined : isObject(k.loop) ? motion(k.loop, `${here}.loop`, true) ?? undefined : choice(k.loop, `${here}.loop`, LOOPS);
      if (k.loop !== undefined && (isInner || isLoop)) tell(`${here}.loop`, "unknown", "at, over, pose, mood, ease");
      return clean({
        at: last,
        ease: choice(k.ease, `${here}.ease`, Object.keys(EASE) as (keyof typeof EASE)[]),
        loop,
        mood: choice(k.mood, `${here}.mood`, MOODS),
        over: number(k.over, `${here}.over`, RANGES.time),
        pass: yes(k.pass, `${here}.pass`) || undefined,
        pose: k.pose === undefined ? undefined : pose(k.pose, `${here}.pose`),
      });
    });
    const seconds = number(o.seconds, join(at, "seconds"), [0.1, 120]) ?? last + 0.5;
    // In a loop the last key goes on to the first one, and that takes time too.
    const least = isLoop || isInner ? last + 0.05 : Math.max(0.1, last);
    if (seconds < least) tell(join(at, "seconds"), "order", `>= ${least}`);
    return clean({ climb: number(o.climb, join(at, "climb"), RANGES.climb), keys, loop: isLoop || undefined, props: list(o.props, join(at, "props"), prop), seconds: Math.max(seconds, least), speed: number(o.speed, join(at, "speed"), RANGES.speed) });
  };

  let raw: unknown;
  try {
    raw = JSON.parse(unfenced(text));
  } catch (error) {
    return { problems: [{ at: "", hint: error instanceof Error ? error.message : undefined, what: "json" }], scene: null };
  }
  if (!isObject(raw)) return { problems: [{ at: "", what: "object" }], scene: null };
  // Only a motion, or only a pose, is fine too.
  const isMotion = Object.hasOwn(raw, "keys");
  const isScene = !isMotion && SCENE_KEYS.some((key) => Object.hasOwn(raw as object, key));
  const o = isScene ? object(raw, "", SCENE_KEYS) : isMotion ? { motion: raw } : { pose: raw };
  const inScene = isScene ? "motion" : "";
  const read: Motion | null = o.motion === undefined ? { keys: [{ at: 0, pose: pose(o.pose, isScene ? "pose" : "") }], seconds: 3 } : motion(o.motion, inScene);
  if (!read) return { problems, scene: null };
  const body = typeof o.body === "string" ? { from: o.body } : object(o.body, "body", ["from", "long", "wide"]);
  // `false` and `null` are a way to say that there is none.
  const lit = !o.light ? undefined : !isObject(o.light) ? void tell("light", "object") : object(o.light, "light", ["from", "above", "time"]);
  const sizes = <K extends string>(names: readonly K[]) => Object.fromEntries(names.map((n) => [n, RANGES.size])) as Record<K, Range>;
  const change = <K extends string>(key: "long" | "wide", names: readonly K[]) =>
    (body as Record<string, unknown>)[key] === undefined ? undefined : numbers(object((body as Record<string, unknown>)[key], `body.${key}`, names), `body.${key}`, sizes(names));
  return {
    problems,
    scene: clean({
      body: clean({ from: choice(body.from, "body.from", Object.keys(BODIES) as BodyName[]) ?? "toon", long: change("long", LONG), wide: change("wide", WIDE) }),
      camera: { above: 6, around: 20, ...numbers(object(o.camera, "camera", ["around", "above"]), "camera", RANGES.camera) },
      light: lit && clean({ from: 0, ...numbers(lit, "light", RANGES.light), time: choice(lit.time, "light.time", Object.keys(TIMES) as TimeOfDay[]) }),
      motion: read,
      outfit: choice(o.outfit, "outfit", Object.keys(OUTFITS) as OutfitName[]) ?? "sport",
      props: yes(o.props, "props"),
    }),
  };
}
const POSE_KEYS = ["facing", "lift", "fly", "seat", "hang", "whole", "go", "wings", "head", "torso", "left", "right", "leftLeg", "rightLeg"];
const SCENE_KEYS = ["motion", "pose", "body", "outfit", "camera", "light", "props"];
const join = (at: string, key: string) => (at ? `${at}.${key}` : key);
/** Without what is not there. */
function clean<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}
/** An AI likes to put ``` around it, or a sentence in front. */
function unfenced(text: string): string {
  const inside = /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text;
  const [from, to] = [inside.indexOf("{"), inside.lastIndexOf("}")];
  return from >= 0 && to > from ? inside.slice(from, to + 1) : inside;
}

/** As text: what is short stays on one line. */
export function writeScene(value: unknown, indent = ""): string {
  const flat = JSON.stringify(value, null, 1).replace(/\n\s*/g, " ");
  if (typeof value !== "object" || value === null || flat.length + indent.length <= 120) return flat;
  const deeper = `${indent}  `;
  if (Array.isArray(value)) return `[\n${value.map((v) => deeper + writeScene(v, deeper)).join(",\n")}\n${indent}]`;
  const lines = Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => `${deeper}${JSON.stringify(k)}: ${writeScene(v, deeper)}`);
  return `{\n${lines.join(",\n")}\n${indent}}`;
}
