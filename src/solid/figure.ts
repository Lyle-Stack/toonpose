import type { Body } from "../core/body";
import { armWidth, legWidth } from "../core/body";
import type { Quat, Vec } from "../core/math";
import { NO_TURN, add, cross, dot, fromAxes, len, mixVec, mul, rotate, sub, unit } from "../core/math";
import type { Mood } from "../core/motion";
import type { ArmBones, Bones, LegBones } from "../core/solve";
import { trunkRings } from "../draw/figure";
import type { Look } from "../draw/head";
import { EAR, earOval, faceMarks, hairline, headRings } from "../draw/head";
import { handTubes } from "../draw/limb";
import { armOf, legOf, naturalRings } from "../draw/natural";
import type { Outfit } from "../draw/outfit";
import { INK, sleeveOf, topMarks } from "../draw/outfit";
import type { Ring } from "../draw/shell";
import { Shell } from "../draw/shell";
import { viewOf } from "../draw/view";
import { WHITE, wingOf } from "../draw/wings";
import type { Mesh, Widths } from "./mesh";
import { blend, inkOf, insideOut, loft, markMesh, pipe, shellMesh, sphere, thread } from "./mesh";

/** What something looks like. The same key is the same shape, so it is only made once. */
export interface Shape {
  key: string;
  make: () => Mesh[];
}
/** One stiff part at a moment. When the shape under a name changes, one goes and the other comes. */
export interface Piece {
  id: string;
  shape: Shape;
  at: Vec;
  turn: Quat;
  size: Vec;
}
export const ONE: Vec = [1, 1, 1];
const r2 = (v: number) => Math.round(v * 100) / 100;

/** From `a` to `b`, along y. `front` is where z looks, when that matters. */
export function stick(id: string, a: Vec, b: Vec, shape: Shape, front: Vec = [0, 0, 1]): Piece {
  const long = Math.max(1e-3, len(sub(b, a)));
  const y = unit(sub(b, a));
  const aside = cross(y, front);
  const x = len(aside) > 1e-3 ? unit(aside) : unit(cross(y, [1, 0, 0]));
  return { at: a, id, shape, size: [1, long, 1], turn: fromAxes(x, y, cross(x, y)) };
}
/** A limb without its ends, with ink around it. `more` is how far the ink goes on at both ends, or a joint that bends a little has a gap. */
export const pipeShape = (widths: Widths, color: string, ink: number, more = 0): Shape => ({
  key: `pipe ${widths.map(([p, w]) => `${r2(p)}:${r2(w)}`)} ${color} ${ink} ${more}`,
  make: () => {
    const last = widths.length - 1;
    const around = widths.map(([p, w], i) => [i === 0 ? p - more : i === last ? p + more : p, w + ink] as const);
    return [pipe(widths.map(([p, w]) => [p, Math.max(1.6, w - ink)]), color), ...(ink ? [insideOut(pipe(around, INK))] : [])];
  },
});
const JOINT = 0.08;
/** Where a limb is nearly straight, ink around its joint would only be a ring across it. */
const inkAt = (a: Vec, joint: Vec, b: Vec, ink: number) => (dot(unit(sub(joint, a)), unit(sub(b, joint))) < 0.93 ? ink : 0);
/** The round end of a limb. */
export const ballShape = (width: number, color: string, ink: number, line = ink): Shape => ({
  key: `ball ${r2(width)} ${color} ${ink} ${line}`,
  make: () => [sphere(Math.max(1.6, width - ink) / 2, color), ...(line ? [insideOut(sphere((width + line) / 2, INK))] : [])],
});
export const ball = (id: string, at: Vec, shape: Shape): Piece => ({ at, id, shape, size: ONE, turn: NO_TURN });

export interface FigureLook {
  body: Body;
  outfit: Outfit;
  look: Look;
  mood: Mood;
  blink: number;
  /** Thickness of the ink, 0 is none. */
  ink: number;
}
const FRONT = viewOf({ above: 0, around: 0 });
const shellOf = (rings: readonly Ring[], height: number, grow: number) => new Shell(rings, height, [0, 0, 0], NO_TURN, FRONT, grow);
const inkAround = (mesh: Mesh, ink: number) => (ink ? [mesh, inkOf(mesh, ink)] : [mesh]);
/** Bodies and clothes are never changed, so each one gets a number. */
const numbers = new WeakMap<object, number>();
let next = 0;
const numberOf = (thing: object) => {
  if (!numbers.has(thing)) numbers.set(thing, (next += 1));
  return numbers.get(thing)!;
};

/** The figure in stiff parts. All the sizes are the ones that it is drawn with. */
export function figurePieces(bones: Bones, own: FigureLook): Piece[] {
  const { blink, body, ink, look, mood, outfit } = own;
  const { bottom, top } = outfit;
  const T = body.torso;
  const k = Math.max(0.8, T / 100);
  const natural = !!body.isNatural;
  const who = `${numberOf(body)} ${numberOf(outfit)} ${look.skin} ${look.hair} ${ink}`;
  const rings = natural ? naturalRings(body) : trunkRings(body, top);
  const out: Piece[] = [];

  const chest = (): Shell => shellOf(rings.torso, T, -ink / 2);
  out.push({ at: bones.torso.at, id: "torso", shape: { key: `torso ${who}`, make: () => {
    const shell = chest();
    const span = [rings.torso[0]![0], 1] as const;
    return [...inkAround(shellMesh(shell, span, top.color), ink), ...topMarks(top).map((m, i) => markMesh(shell, m, k, 0.5 + i * 0.12, blend(top.color, m.color, m.solid)))];
  } }, size: ONE, turn: bones.torso.turn });
  out.push({ at: bones.pelvis.at, id: "hips", shape: { key: `hips ${who}`, make: () => {
    // Up to where the shirt begins, or it would come through a thin waist.
    const all: Ring[] = [...rings.pelvis.slice(0, -1), [0.1, Math.min(body.waist, body.hips) * 0.6, body.depth * 0.5]];
    const mesh = shellMesh(shellOf(all, T, -ink / 2 - (natural ? 1.8 : 0)), [all[0]![0], all.at(-1)![0]], bottom.color, 10);
    return natural ? inkAround(mesh, ink) : [mesh];
  } }, size: ONE, turn: bones.pelvis.turn });
  const throat = add(bones.torso.at, rotate(bones.torso.turn, [0, T * 0.94, 0]));
  out.push(stick("neck", throat, add(bones.head.at, mul(sub(bones.head.at, bones.torso.at), 0.1)), pipeShape([[0, body.neckWidth], [1, body.neckWidth]], look.skin, ink)));

  out.push({ at: bones.head.at, id: "head", shape: { key: `head ${who}`, make: () => headMeshes(body, look, ink) }, size: ONE, turn: bones.head.turn });
  const isShut = blink >= 0.5;
  out.push({ at: bones.head.at, id: "face", shape: { key: `face ${mood} ${isShut} ${who}`, make: () => {
    const { height } = body.head;
    const skull = shellOf(headRings(body), height, -ink / 2);
    return faceMarks(mood, isShut ? 1 : 0).map((m, i) => markMesh(skull, m, height / 180, 0.4 + i * 0.05, blend(look.skin, m.color, m.solid)));
  } }, size: ONE, turn: bones.head.turn });

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    out.push(...armPieces(name, bones[name], side, own, k));
    out.push(...legPieces(name, name === "left" ? bones.leftLeg : bones.rightLeg, side, own, k));
    if (natural) {
      const { upper } = armOf(body, outfit, side);
      // The shoulder runs into the shirt.
      const to = add(bones.torso.at, rotate(bones.torso.turn, [side * body.shoulders * 0.55, T * 0.84, 0]));
      const w = Math.max(1.6, upper[0][1] - ink);
      out.push(stick(`${name} shoulder`, bones[name].points[0], to, pipeShape([[0, w], [1, w * 0.8]], top.color, 0)));
    }
    if (bones.wings) {
      const { arm, feathers, flat, width } = wingOf(bones, body, side);
      const feather: Shape = { key: `feather ${r2(width)} ${ink}`, make: () => [featherMesh(width), ...(ink ? [insideOut(featherMesh(width, ink))] : [])] };
      feathers.forEach(([a, b], i) => out.push(stick(`${name} feather ${i + 1}`, a, b, feather, flat)));
      const bone = pipeShape([[0, width * 0.88], [1, width * 0.88]], WHITE, ink);
      out.push(stick(`${name} wing 1`, arm[0]!, arm[1]!, bone), stick(`${name} wing 2`, arm[1]!, arm[2]!, bone), ...arm.map((v, i) => ball(`${name} wing joint ${i + 1}`, v, ballShape(width * 0.88, WHITE, ink))));
    }
  }
  return out;
}

/** Flat, and round at its end. It goes along y from 0 to 1. */
const featherMesh = (width: number, more = 0): Mesh => loft([[0, 0.6], [0.1, 0.9], [0.5, 1], [0.85, 0.95], [0.95, 0.72], [1, 0.4], [1.02, 0.05]].map(([y, w]): Vec[] => Array.from({ length: 12 }, (_, i) => {
  const t = (i / 12) * Math.PI * 2;
  return [(Math.cos(t) * (width * w! + more)) / 2, y! + (y! > 0.9 ? more * 0.01 : 0), Math.sin(t) * (width * w! * 0.13 + more / 4)];
})), WHITE);

function headMeshes(body: Body, look: Look, ink: number): Mesh[] {
  const { height } = body.head;
  const size = height / 180;
  const rings = headRings(body);
  const skull = shellOf(rings, height, -ink / 2);
  const hair = shellOf(rings, height, height / 45 - ink / 2);
  const out = inkAround(shellMesh(skull, [0, 1], look.skin), ink);

  // The hair: from where it ends up to the top, and a little way back in under its edge.
  const ROWS = 10;
  // Every corner of the fringe, and even steps behind it.
  const angles = [...Array.from({ length: 11 }, (_, i) => -57 + i * 11), ...Array.from({ length: 40 }, (_, i) => 59 + i * 6)].filter((u) => u < 303);
  const rows = [angles.map((u) => skull.at(u, hairline(u), -0.5))];
  for (let i = 0; i <= ROWS; i += 1) rows.push(angles.map((u) => { const l = hairline(u); return hair.at(u, l + (1 - l) * Math.sin(((i / ROWS) * Math.PI) / 2)); }));
  const cap = loft(rows, look.hair);
  out.push(cap);
  if (ink) out.push(inkOf(loft(rows.slice(1), look.hair, true), ink));
  if (ink) angles.forEach((u, i) => {
    const v = angles[(i + 1) % angles.length]!;
    out.push(thread([hair.at(u, hairline(u)), hair.at(v, hairline(v))], ink * 0.8, INK, { sides: 6 }));
  });
  for (const u of [-24, -6, 14, 128, 160, -140]) out.push(markMesh(hair, { color: "#ffffff", points: [[u, 0.86], [u + 7, 0.93]], width: 3 }, size, 0.4, blend(look.hair, "#ffffff", 0.28)));

  for (const side of [1, -1]) {
    out.push(...inkAround(loft(EAR.map(([k, thick]) => earOval(body, side, k, thick)), look.skin), ink * 0.6));
    out.push(thread(earOval(body, side, 0.5, 6).slice(9, 16), 3 * size, blend(look.skin, INK, 0.45), { sides: 6 }));
  }

  // The nose stands out, and has a line under it.
  const N_ = 15 * size;
  const front = (h: number, forward: number, x = 0): Vec => add(skull.at(0, h, forward), [x, 0, 0]);
  const nose = [[0.445, 1.5, 0], [0.4, 3, 0.3], [0.36, 5, 0.62], [0.325, 7.6, 0.92], [0.305, 8.4, 0.92], [0.288, 6.8, 0.66], [0.274, 3, 0.1]].map(([h, wide, forward]): Vec[] => {
    const middle = front(h!, -3 * size);
    return Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return add(middle, [Math.cos(t) * wide! * size, 0, Math.sin(t) * (forward! * N_ + 3 * size)]); });
  });
  out.push(...inkAround(loft(nose, look.skin), ink * 0.7));
  out.push(thread([front(0.322, N_ * 0.42, -10 * size), front(0.29, N_ * 0.62, -5.5 * size), front(0.281, N_ * 0.68, 1), front(0.29, N_ * 0.62, 7 * size), front(0.325, N_ * 0.42, 11 * size)], 4 * size, INK, { sides: 6 }));
  return out;
}

function armPieces(name: "left" | "right", a: ArmBones, side: number, { body, ink, look, outfit }: FigureLook, k: number): Piece[] {
  const { top } = outfit;
  const [s, e, w] = a.points;
  const [w1, w2] = armWidth(body, side);
  const { upper, fore }: { upper: Widths; fore: Widths } = body.isNatural ? armOf(body, outfit, side) : { fore: [[0, w2], [1, w2]], upper: [[0, w1], [1, w1]] };
  const sleeve = sleeveOf(top);
  const isShort = sleeve < 1;
  const [upperColor, foreColor] = [isShort ? look.skin : top.color, isShort ? look.skin : top.color];
  const out = [
    ball(`${name} shoulder joint`, s, ballShape(upper[0]![1], isShort ? top.color : upperColor, ink)),
    stick(`${name} upper arm`, s, e, pipeShape(upper, upperColor, ink, JOINT)),
    ball(`${name} elbow`, e, ballShape(Math.max(upper.at(-1)![1], fore[0]![1]), foreColor, ink, inkAt(s, e, w, ink))),
  ];
  if (isShort) {
    const wide = (body.isNatural ? upper[1]![1] + 2 : w1) + 1.5;
    out.push(...cloth(`${name} sleeve`, s, mixVec(s, e, sleeve), [[0, body.isNatural ? upper[0]![1] : wide], [1, wide]], top.color, ink));
  }
  // The end of a sleeve is over the hand.
  const cuff = mixVec(e, w, 1 - 3 / Math.max(6, len(sub(w, e))));
  out.push(stick(`${name} forearm`, e, isShort ? w : cuff, pipeShape(fore, foreColor, ink, isShort ? JOINT : 0)));
  if (isShort) out.push(ball(`${name} wrist`, w, ballShape(fore.at(-1)![1], look.skin, ink, 0)));
  else {
    if (top.cut === "suit") out.push(stick(`${name} cuff`, cuff, w, pipeShape([[0, fore.at(-1)![1] + 1], [1, fore.at(-1)![1] + 1]], top.inner!, ink)));
    if (ink) out.push(stick(`${name} cuff line`, mixVec(cuff, e, 0.03), cuff, pipeShape([[0, fore.at(-1)![1] - ink + 1.6], [1, fore.at(-1)![1] - ink + 1.6]], INK, 0)));
  }
  if (top.cut === "sport") {
    const line = pipeShape([[0, 2.6 * k], [1, 2.6 * k]], top.accent!, 0);
    for (const [part, from, to, widths] of [["upper", s, e, upper], ["fore", e, cuff, fore]] as const) {
      const aside = unit(cross(unit(sub(to, from)), a.hinge));
      const at = (v: Vec, wide: number) => add(v, mul(aside, (side * (wide - ink)) / 2));
      out.push(stick(`${name} ${part} stripe`, at(from, widths[0]![1]), at(to, widths.at(-1)![1]), line));
    }
  }
  // Left and right hands are mirrored: the thumb is on the other side of the same two axes.
  const z = cross(a.fingers, a.palm);
  const mirror = Math.sign(dot(z, a.thumb)) || 1;
  const s_ = body.hand;
  out.push({ at: w, id: `${name} hand`, shape: { key: `hand ${a.shape} ${mirror} ${s_} ${look.skin} ${ink}`, make: () => handTubes(a.shape).flatMap(({ points, width }) =>
    inkAround(thread(points.map(([along, across, up]): Vec => [along * s_, up * s_, across * s_ * mirror]), width * s_, look.skin), ink * 0.6)) }, size: ONE, turn: fromAxes(a.fingers, a.palm, z) });
  return out;
}

/** A sleeve or a leg of shorts: closed at the end, with a line around it. */
function cloth(id: string, a: Vec, b: Vec, widths: Widths, color: string, ink: number): Piece[] {
  const end = widths.at(-1)![1];
  const key = `cloth ${widths.map(([p, w]) => `${r2(p)}:${r2(w)}`)} ${color} ${ink}`;
  const flesh = widths.map(([p, w]) => [p, w - ink] as const);
  return [stick(id, a, b, { key, make: () => [
    pipe([...flesh, [1, 0.01]], color), ...(ink ? [insideOut(pipe([...widths.map(([p, w]) => [p, w + ink] as const), [1, 0.01]], INK)), pipe([[0.93, end - ink + 1.2], [1.005, end - ink + 1.2]], INK)] : []),
  ] })];
}

function legPieces(name: "left" | "right", l: LegBones, side: number, { body, ink, look, outfit }: FigureLook, k: number): Piece[] {
  const { bottom, shoes } = outfit;
  const [h, n, f] = l.points;
  const [w1, w2] = legWidth(body, side);
  const { shin, thigh }: { shin: Widths; thigh: Widths } = body.isNatural ? legOf(body, outfit, side) : { shin: [[0, w2], [1, w2]], thigh: [[0, w1], [1, w2]] };
  const isShort = bottom.cut === "short";
  const color = isShort ? look.skin : bottom.color;
  const out = [
    ball(`${name} hip`, h, ballShape(thigh[0]![1] * 0.94, bottom.color, ink, 0)), stick(`${name} thigh`, h, n, pipeShape(thigh, color, ink, JOINT)),
    ball(`${name} knee`, n, ballShape(Math.max(thigh.at(-1)![1], shin[0]![1]), color, ink, inkAt(h, n, f, ink))), stick(`${name} shin`, n, f, pipeShape(shin, color, ink, JOINT)),
  ];
  if (isShort) out.push(...cloth(`${name} shorts`, h, mixVec(h, n, body.isNatural ? 0.62 : 0.68), body.isNatural ? [[0, w1 * 1.04], [1, w1 * 0.98 + 3]] : [[0, w1 + 3], [1, w1 + 3]], bottom.color, ink));
  if (bottom.stripe) {
    const aside = mul(unit(cross(unit(sub(n, h)), l.hinge)), -side);
    const line = pipeShape([[0, 2.8 * k], [1, 2.8 * k]], bottom.stripe, 0);
    const at = (v: Vec, wide: number) => add(v, mul(aside, (wide - ink) / 2));
    out.push(stick(`${name} thigh stripe`, at(h, thigh[0]![1]), at(n, thigh.at(-1)![1]), line), stick(`${name} shin stripe`, at(n, shin[0]![1]), at(mixVec(n, f, 0.9), shin.at(-1)![1]), line));
  }
  const wide = Math.max(1, (body.isNatural ? w2 * 0.7 : w2) / (14.7 * body.foot));
  const up = mul(l.sole, -1);
  const aside = unit(cross(l.toes, up));
  out.push({ at: f, id: `${name} shoe`, shape: { key: `shoe ${body.foot} ${r2(wide)} ${shoes.color} ${shoes.sole} ${ink}`, make: () => shoeMeshes(body.foot, wide, shoes, ink) }, size: ONE, turn: fromAxes(l.toes, unit(cross(aside, l.toes)), aside) });
  return out;
}
/** x to the toes, y up, from the ankle. */
function shoeMeshes(s: number, wide: number, { color, sole }: Outfit["shoes"], ink: number): Mesh[] {
  // Along the foot, half width, height above the sole.
  const cuts = [[-10, 2.5, 3], [-9, 4.8, 4.6], [-6, 6.2, 6.4], [2, 7, 9], [8, 7.8, 7.6], [13, 7.7, 5.6], [17, 6.6, 3.9], [19.4, 4, 2.6], [20.2, 1.6, 1.2]] as const;
  const put = (at: number, y: number, z: number): Vec => [at * (1 + (wide - 1) * 0.6) * s, y * s, z * wide * s];
  const upper = loft(cuts.map(([at, w, y]) => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return put(at, Math.max(-0.5, Math.sin(t) * y) - 4, Math.cos(t) * w); })), color);
  const under = loft([-7.2, -4.4].map((y) => [...cuts.map(([at, w]) => put(at * 1.02, y, w * 1.04)), ...[...cuts].reverse().map(([at, w]) => put(at * 1.02, y, -w * 1.04))]), sole);
  return [...inkAround(upper, ink * 0.55), ...inkAround({ ...under, isFlat: true }, ink * 0.55)];
}
