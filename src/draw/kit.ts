import type { Body } from "../core/body";
import { tallOf } from "../core/body";
import type { Vec } from "../core/math";
import { RAD, add, combine, cross, dot, mix, mixVec, mul, rotate, sub, turn, unit } from "../core/math";
import type { Placed } from "../core/props";
import { cone, tube } from "./limb";
import { INK } from "./outfit";
import type { Part } from "./part";
import { plane } from "./part";
import type { Dot, View } from "./view";
import { fill, hull, inked, line, smooth, stroke } from "./view";

export const WOOD = "#d8b07a";
export const GREY = "#aab0b3";
export const DARK = "#4a5257";
export const WHITE = "#fbf9f1";
export const RED = "#d9574a";
export const BLUE = "#5b83b8";
export const YELLOW = "#efc14e";

/** Lighter over 0, darker under it. */
function shade(color: string, by: number): string {
  const v = Number.parseInt(color.slice(1), 16);
  const one = (c: number) => Math.round(mix(c, by > 0 ? 255 : 0, Math.abs(by)));
  return `#${[(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => one(c).toString(16).padStart(2, "0")).join("")}`;
}
/** Lines on one side of a solid: print, a drawing on a board. */
export interface Marks {
  face: number;
  lines: readonly (readonly Vec[])[];
  color?: string;
  width?: number;
}
/** What a thing can be made of. Drawn it is `kitOf`, and as a model it is the kit in `solid/things.ts`. */
export type Kit = ReturnType<typeof kitOf>;
/** One side of a solid: its corners, and what is not simply worked out from them. */
export type Side = { own: readonly number[]; out?: Vec; light?: number; color?: string };

/** What all things are made of. Every one of these is a part that is put in order by itself. */
export function kitOf(prop: Placed, n: number, body: Body, view: View, ink: number, parts: Part[]) {
  const put = (v: Vec): Vec => add(prop.at, rotate(prop.turn, v));
  /** The other way: from a place next to the figure to where that is in the thing. */
  const own = (v: Vec): Vec => rotate([-prop.turn[0], -prop.turn[1], -prop.turn[2], prop.turn[3]], sub(v, prop.at));
  const id = (name: string) => `${prop.is}${n}-${name}`;
  const k = Math.max(0.8, body.torso / 100);

  /** Anything without a dent. `isRound` has no lines between its small sides. */
  const solid = (name: string, corners: readonly Vec[], faces: readonly Side[], color: string, more: { isRound?: boolean; marks?: readonly Marks[] } = {}) => {
    const dots = corners.map(view.dot);
    const middle = mul(corners.reduce(add), 1 / corners.length);
    const sides = faces.map((f) => {
      const [a, b, c] = [corners[f.own[0]!]!, corners[f.own[1]!]!, corners[f.own[2]!]!];
      const plain = f.out ?? unit(cross(sub(b, a), sub(c, b)));
      const out = !f.out && dot(plain, sub(a, middle)) < 0 ? mul(plain, -1) : plain;
      // The light comes from above, a little from the camera's left.
      return { ...plane(out, a), isPlain: !!more.isRound && f.own.length < 5, light: f.light ?? out[1] * 0.16, own: f.own, tone: f.color ?? color };
    });
    const outline = hull(dots);
    parts.push({
      box: { faces: sides, near: view.near },
      dots,
      flesh: [{ points: [...corners], r: 0 }],
      id: id(name),
      outline,
      svg: () =>
        inked(`${line(outline)}Z`, color, INK, ink * 0.85) +
        sides.map((f, i) => {
          if (dot(f.out, view.near) <= 0.02) return "";
          const tone = view.lamp ? view.lamp.face(f.tone, f.out) : shade(f.tone, f.light);
          const drawn = (more.marks ?? []).filter((m) => m.face === i).flatMap((m) => m.lines.map((l) => stroke(line(l.map((v) => view.dot(put(v)))), (m.width ?? 1.6) * k, m.color ?? INK, m.color ? "" : 'opacity=".55"'))).join("");
          return `<path d="${line(f.own.map((j) => dots[j]!))}Z" fill="${tone}" stroke="${f.isPlain ? tone : INK}" stroke-width="${f.isPlain ? 0.8 : ink * 0.3}" stroke-linejoin="round"/>${drawn}`;
        }).join(""),
    });
  };
  /** From one corner to the other, leaning back around its lower front edge. Sides: left, right, top, bottom, front, back. */
  const box = (name: string, lo: Vec, hi: Vec, color: string, lean = 0, more: { colors?: Record<number, string>; marks?: readonly Marks[] } = {}) => {
    const tilt = turn([1, 0, 0], lean);
    const hinge: Vec = [0, lo[1], lo[2]];
    const at = ([x, y, z]: Vec) => put(lean ? add(hinge, rotate(tilt, [x, y - hinge[1], z - hinge[2]])) : [x, y, z]);
    const corner = (i: number): Vec => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]];
    const whole = combine(prop.turn, tilt);
    const faces = ([[[1, 0, 0], [1, 3, 7, 5]], [[-1, 0, 0], [0, 4, 6, 2]], [[0, 1, 0], [2, 6, 7, 3]], [[0, -1, 0], [0, 1, 5, 4]], [[0, 0, 1], [4, 5, 7, 6]], [[0, 0, -1], [0, 2, 3, 1]]] as const)
      .map(([out, own], i): Side => ({ color: more.colors?.[i], light: out[1] > 0 ? 0.18 : out[1] < 0 ? -0.3 : out[0] ? -0.12 : 0, out: rotate(whole, out), own }));
    solid(name, Array.from({ length: 8 }, (_, i) => at(corner(i))), faces, color, { marks: more.marks });
  };
  /** Round, from `a` to `b`, this wide at each end: a cup, a wheel, the roof of an umbrella. */
  const drum = (name: string, a: Vec, b: Vec, r0: number, r1: number, color: string, more: { ends?: readonly [string?, string?]; sides?: number } = {}) => {
    const N = more.sides ?? 16;
    const along = unit(sub(b, a));
    const u = unit(cross(along, Math.abs(along[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]));
    const w = cross(along, u);
    const ring = (at: Vec, r: number) => Array.from({ length: N }, (_, i) => put(add(at, add(mul(u, Math.cos((i / N) * 2 * Math.PI) * r), mul(w, Math.sin((i / N) * 2 * Math.PI) * r)))));
    const all = Array.from({ length: N }, (_, i) => i);
    solid(name, [...ring(a, r0), ...ring(b, r1)], [{ color: more.ends?.[0], own: all }, { color: more.ends?.[1], own: all.map((i) => i + N) }, ...all.map((i) => ({ own: [i, (i + 1) % N, ((i + 1) % N) + N, i + N] }))], color, { isRound: true });
  };
  /** A stick, or a rope through many points. Thinner at one end if that is given. */
  const rod = (name: string, points: readonly Vec[], width: number, color: string, end = width) => {
    // In short pieces, so that it can be told where it is in front.
    const all = points.flatMap((v, i) => (i ? [1, 2, 3, 4].map((j) => put(mixVec(points[i - 1]!, v, j / 4))) : [put(v)]));
    const dots = all.map(view.dot);
    const [first, last] = [dots[0]!, dots.at(-1)!];
    const along = unit(sub(all.at(-1)!, all[0]!));
    parts.push({
      bones: all, dots, flesh: [{ points: all, r: width / 2 }], id: id(name),
      outline: points.length > 2 ? hull(dots.flatMap((d, i) => (i ? tube(dots[i - 1]!, d, width) : []))) : hull([...tube(first, last, width)]),
      svg: () => end !== width ? cone(first, last, width + ink * 0.9, end + ink * 0.9, INK) + cone(first, last, width - ink * 0.1, end - ink * 0.1, color) + (view.lamp?.beads(along, [[first, width], [last, end]], color, -ink * 0.1) ?? "")
        : stroke(points.length > 2 ? smooth(dots) : line([first, last]), width + ink * 0.9, INK) + stroke(points.length > 2 ? smooth(dots) : line([first, last]), Math.max(1.2, width - ink * 0.1), color) + (points.length > 2 ? "" : view.lamp?.strip(along, [first, last], Math.max(1.2, width - ink * 0.1), color) ?? ""),
    });
  };
  /** A ring around something: half of it is behind and the other half before it. `flat` goes around it, both of length 1. */
  const ring = (name: string, middle: Vec, u: Vec, w: Vec, r: number, width: number, color: string) => {
    const from = Math.atan2(dot(view.near, rotate(prop.turn, w)), dot(view.near, rotate(prop.turn, u))) / RAD;
    for (const [half, by] of [["A", 0], ["B", 180]] as const)
      rod(name + half, Array.from({ length: 9 }, (_, i) => (from + by - 90 + i * 22.5) * RAD).map((a) => add(middle, add(mul(u, Math.cos(a) * r), mul(w, Math.sin(a) * r)))), width, color);
  };
  /** Flat and thin, any shape: strings, a wheel. */
  const flat = (name: string, points: readonly Vec[], color: string, more: { fill?: number; lines?: readonly (readonly Vec[])[]; width?: number } = {}) => {
    const all = points.map(put);
    const dots = all.map(view.dot);
    const width = more.width ?? 3 * k;
    parts.push({
      bones: all, dots, flesh: [{ points: all, r: width / 2 }], id: id(name), outline: hull(dots),
      svg: () => {
        const d = smooth(dots, true);
        return (more.fill === undefined ? "" : fill(d, WHITE, `opacity="${more.fill}"`)) + (more.lines ?? []).map((l) => stroke(line(l.map((v) => view.dot(put(v)))), 1.2 * k, INK, 'opacity=".5"')).join("") + stroke(d, width + ink * 0.8, INK) + stroke(d, width - ink * 0.1, color);
      },
    });
  };
  /** Always round, with spots or lines on it that turn with it. */
  const ball = (r: number, color: string, marks: { spots?: readonly Vec[]; seams?: readonly (readonly Vec[])[]; color?: string; size?: number }) => {
    const [cx, cy, z] = view.dot(prop.at);
    const around = Array.from({ length: 24 }, (_, i): Dot => [cx + Math.cos((i / 12) * Math.PI) * r, cy + Math.sin((i / 12) * Math.PI) * r, z]);
    const turned = combine(prop.turn, turn([1, 0, 0], prop.rolled));
    parts.push({
      bones: [prop.at], dots: [[cx, cy, z]], flesh: [{ points: [prop.at], r }], id: id("ball"), outline: around,
      svg: () => inked(`${smooth(around, true)}`, color, INK, ink * 0.85) +
        (marks.seams ?? []).map((c) => stroke(seenPart(c.map((v) => rotate(turned, v)), prop.at, view), 2.2 * k, marks.color ?? INK, 'opacity=".8"')).join("") +
        (marks.spots ?? []).map((v) => {
          const at = rotate(turned, v);
          // A spot is a small ring on the ball: round in the middle, narrow at the edge.
          if (dot(at, view.near) < 0.12) return "";
          const u = unit(cross(at, Math.abs(at[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
          const w = cross(at, u);
          const s = marks.size ?? 0.3;
          return fill(`${line(Array.from({ length: 10 }, (_, i) => view.dot(add(prop.at, mul(unit(add(at, add(mul(u, Math.cos((i / 5) * Math.PI) * s), mul(w, Math.sin((i / 5) * Math.PI) * s)))), (r - ink * 0.4) * 0.985)))))}Z`, marks.color ?? INK);
        }).join("") + (view.lamp?.veil(around) ?? ""),
    });
  };
  /** The ring of a hoop with its net, that goes down by `deep`. */
  const basket = (high: number, r: number, deep: number) => {
    for (const [name, from] of [["ringA", 0], ["ringB", 180]] as const) {
      // Half a ring goes behind the ball and the other half before it.
      const middle = Math.atan2(dot(view.near, rotate(prop.turn, [1, 0, 0])), dot(view.near, rotate(prop.turn, [0, 0, 1]))) / RAD;
      const around = Array.from({ length: 13 }, (_, i) => (middle + from - 90 + i * 15) * RAD);
      const points = around.map((a) => put([Math.sin(a) * r, high, Math.cos(a) * r]));
      const low = around.map((a) => put([Math.sin(a) * r * 0.62, high - deep, Math.cos(a) * r * 0.62]));
      const [dots, lower] = [points.map(view.dot), low.map(view.dot)];
      const net = [0, 3, 6, 9].map((i) => line([dots[i]!, lower[i + 3]!]) + line([dots[i + 3]!, lower[i]!])).join("");
      parts.push({
        bones: points, dots, flesh: [{ points, r: 2 }], id: id(name), outline: hull([...dots, ...lower]),
        svg: () => stroke(net, 1.8 * k, INK, 'opacity=".45"') + stroke(line(dots), 5 * k + ink * 0.6, INK) + stroke(line(dots), 5 * k - ink * 0.3, RED),
      });
    }
  };
  /** Sand, flat on the ground. This gives back the drawing, because nothing is ever under it. */
  const pit = (x: number, z: number, grains: readonly (readonly [number, number])[]): string => {
    const flat = ([a, b]: readonly [number, number]) => view.dot(put([a, 0, b]));
    return inked(`${line(([[-x, -z], [x, -z], [x, z], [-x, z]] as const).map(flat))}Z`, "#ead6a4", INK, ink * 0.5) + stroke(grains.map((g) => `${line([flat(g)])}h.01`).join(""), 3 * k, "#c9ae72");
  };
  return { ball, basket, body, box, drum, flat, ink, k, own, pit, prop, put, ring, rod, solid, tall: tallOf(body) };
}

/** Only what is on this side of the ball. */
function seenPart(points: readonly Vec[], at: Vec, view: View): string {
  let d = "";
  let run: Dot[] = [];
  for (const v of [...points, null]) {
    if (v && dot(v, view.near) > 0) run.push(view.dot(add(at, v)));
    else {
      if (run.length > 1) d += line(run);
      run = [];
    }
  }
  return d;
}
