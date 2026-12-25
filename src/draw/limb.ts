import type { Body } from "../core/body";
import type { Vec } from "../core/math";
import { add, clamp, cross, mix, mixVec, mul } from "../core/math";
import type { ArmBones, LegBones } from "../core/solve";
import { INK } from "./outfit";
import type { Shell } from "./shell";
import type { Dot, View } from "./view";
import { fill, hull, line, stroke } from "./view";

/** Points on a round part. */
export const around = (shell: Shell, heights: readonly number[]) => heights.flatMap((h) => [0, 60, 120, 180, 240, 300].map((u) => shell.at(u, h)));
const STEPS = Array.from({ length: 13 }, (_, i) => i / 12);
export const between = (a: Vec, b: Vec): Vec[] => STEPS.map((p) => mixVec(a, b, p));
export const segment = (a: Dot, b: Dot): Dot[] => STEPS.map((p) => [mix(a[0], b[0], p), mix(a[1], b[1], p), mix(a[2], b[2], p)]);
export function tube(a: Dot, b: Dot, width: number, end = width): Dot[] {
  return hull([a, b].flatMap((p, k) => Array.from({ length: 16 }, (_, i): Dot => {
    const r = (k ? end : width) / 2;
    return [p[0] + Math.cos((i / 8) * Math.PI) * r, p[1] + Math.sin((i / 8) * Math.PI) * r, p[2]];
  })));
}
/** A limb that gets thinner. */
export const cone = (a: Dot, b: Dot, width: number, end: number, color: string) => fill(`${line(tube(a, b, width, end))}Z`, color);

/** Along a limb: where, and how wide it is there. */
export type Bead = readonly [Dot, number];
/** All beads as one shape. An end that is flat has no round cap, so nothing goes around it. */
export function taper(beads: readonly Bead[], color: string, more = 0, flat: { start?: boolean; end?: boolean } = {}): string {
  let d = "";
  for (let i = 0; i + 1 < beads.length; i += 1) {
    const [[a, wa], [b, wb]] = [beads[i]!, beads[i + 1]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [x, y] = long < 0.5 ? [0, 0] : [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    const end = ([p0, p1, z]: Dot, w: number, isFlat?: boolean): Dot[] => {
      const r = Math.max(0.8, (w + more) / 2);
      return isFlat ? [[p0 + x * r, p1 + y * r, z], [p0 - x * r, p1 - y * r, z]] : Array.from({ length: 16 }, (_, k): Dot => [p0 + Math.cos((k / 8) * Math.PI) * r, p1 + Math.sin((k / 8) * Math.PI) * r, z]);
    };
    const shape = hull([...end(a, wa, flat.start && i === 0), ...end(b, wb, flat.end && i === beads.length - 2)]);
    if (shape.length > 2) d += `${line(shape)}Z`;
  }
  return d ? fill(d, color) : "";
}

/** Palm and fingers are tubes in space, so a hand seen from its edge is thin. Each point is along the fingers, across to the thumb, and up from the palm. */
export function handTubes(shape: ArmBones["shape"]): { points: Vec[]; width: number }[] {
  const put = (along: number, across: number, up = 0): Vec => [along, across, up];
  const tubes: { points: Vec[]; width: number }[] = [];
  const lanes = [-5.2, -1.8, 1.8, 5.2];
  for (const c of lanes) tubes.push({ points: [put(1, c * 0.7), put(11, c)], width: 5.4 });
  lanes.forEach((c, i) => {
    const isIndex = i === 3;
    if (shape === "open") tubes.push({ points: [put(11, c), put(23 - Math.abs(c - 1) * 0.5, c * 1.75)], width: 4.4 });
    else if (shape === "relaxed") tubes.push({ points: [put(11, c), put(18, c * 0.95, 2), put(22 - Math.abs(c - 1) * 0.4, c * 0.85, 5)], width: 4.8 });
    else if (shape === "peace" && i > 1) tubes.push({ points: [put(10, c), put(25, c + (isIndex ? 4 : -3))], width: 5 });
    else if (shape === "point" && isIndex) tubes.push({ points: [put(10, c), put(24, c * 0.7)], width: 5 });
    else tubes.push({ points: [put(11, c), put(14, c, 3), put(11, c, 7)], width: 5.2 });
  });
  tubes.push({ points: shape === "thumb" ? [put(3, 5), put(7, 11), put(7, 21)] : isFist(shape) ? [put(4, 6), put(10, 7, 5), put(12, 2, 8)] : [put(4, 5), put(9, 10, 2), put(14, shape === "open" ? 14 : 10.5, 3)], width: 5 });
  return tubes;
}
const isFist = (shape: ArmBones["shape"]) => shape !== "open" && shape !== "relaxed";

export function drawHand(a: ArmBones, body: Body, skin: string, ink: number, { dot: dotOf, lamp }: View) {
  const s = body.hand;
  const wrist = a.points[2];
  const put = (along: number, across: number, up = 0): Vec =>
    add(wrist, add(mul(a.fingers, along * s), add(mul(a.thumb, across * s), mul(a.palm, up * s))));
  const { shape } = a;
  const tubes = handTubes(shape).map(({ points, width }) => ({ points: points.map((p) => put(...p)), width }));
  const paths = tubes.map((t) => ({ d: line(t.points.map(dotOf)), width: t.width * s }));
  // Lines between the fingers.
  const gaps = shape === "open" ? "" : [-3.5, 0, 3.5].map((c) => stroke(line([put(12, c, isFist(shape) ? 4 : 1), put(isFist(shape) ? 14 : 19, c, isFist(shape) ? 4 : 2.5)].map(dotOf)), 1.6 * s, INK, 'opacity=".55"')).join("");
  /** All fingers dark, and over that all of them light and a little to that side: then only the edge of the whole hand is dark. */
  const lit = () => {
    const { off, share } = lamp!.side();
    const thin = Math.min(share, 0.32);
    const by = (thin * s) / (2 * Math.max(0.01, 1 - share));
    const color = lamp!.tone(skin, clamp((share - 0.32) * 2.2, 0, 1));
    return tubes.map(({ points, width }) => stroke(line(points.map(dotOf).map(([x, y, z]): Dot => [x - off[0] * width * by, y - off[1] * width * by, z])), width * s * (1 - thin), color)).join("");
  };
  return {
    dots: tubes.flatMap((t) => t.points.map(dotOf)),
    fill: paths.map((p) => stroke(p.d, p.width, lamp ? lamp.tone(skin) : skin)).join("") + (lamp ? lit() : "") + gaps,
    outline: paths.map((p) => stroke(p.d, p.width + ink * 1.5, INK)).join(""),
  };
}

/**
 * Points at even steps along the outline, and all its corners. Which points the
 * outline itself has changes from one picture to the next, and the line would
 * change with them.
 */
export function evenly(points: readonly Dot[], step: number): Dot[] {
  const out: Dot[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const last = out.at(-1);
    if (!last || Math.hypot(a[0] - last[0], a[1] - last[1]) > step * 0.4 || long > step) out.push(a);
    // Close to both ends of a long line, so that it stays straight up to its corners.
    if (long > step * 2) for (const p of [step / long, 1 - step / long]) out.push([mix(a[0], b[0], p), mix(a[1], b[1], p), mix(a[2], b[2], p)]);
  });
  return out;
}

export function shoeDots(leg: LegBones, body: Body, shin: number, isSole = false): Vec[] {
  const s = body.foot;
  // Under a thick leg the shoe is wider, or it would not be seen.
  const wide = Math.max(1, shin / (14.7 * s));
  const ankle = leg.points[2];
  const aside = cross(leg.toes, leg.sole);
  const out: Vec[] = [];
  // Along the foot, half width, height above the ground.
  const cuts = isSole ? [[-7, 6, 1.6], [17, 7, 1.6]] : [[-7, 6, 5], [2, 7, 9], [11, 8, 6.5], [17, 6.5, 3.6]];
  for (const [x, w, y] of cuts as [number, number, number][])
    for (let i = 0; i < 12; i += 1) {
      const t = (i / 12) * Math.PI * 2;
      const up = isSole ? Math.sin(t) * 1.4 : Math.max(-0.5, Math.sin(t) * y);
      out.push(add(ankle, add(mul(leg.toes, (x * (1 + (wide - 1) * 0.6) + Math.cos(t) * 3) * s), add(mul(aside, Math.cos(t) * w * wide * s), mul(leg.sole, ((isSole ? 6 : 4) - up) * s)))));
    }
  return out;
}
