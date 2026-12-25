import type { Vec } from "../core/math";
import { RAD } from "../core/math";
import type { Lamp } from "./light";

export interface Camera {
  /** Where it stands: 0 in front, 90 at the world's left of a figure that looks to the front. */
  around: number;
  /** Looks down from this many degrees. */
  above: number;
}
/** On the picture: x to the right, y down, and how near. */
export type Dot = readonly [number, number, number];
export interface View {
  dot: (v: Vec) => Dot;
  /** Toward the camera. */
  near: Vec;
  /** Only when there is a light. */
  lamp?: Lamp;
}
export function viewOf({ around, above }: Camera): View {
  const [s, c] = [Math.sin(around * RAD), Math.cos(around * RAD)];
  const [t, d] = [Math.sin(above * RAD), Math.cos(above * RAD)];
  const near: Vec = [s * d, t, c * d];
  return {
    dot: ([x, y, z]) => [x * c - z * s, -(y * d - (x * s + z * c) * t), x * near[0] + y * near[1] + z * near[2]],
    near,
  };
}

const n1 = (v: number) => Math.round(v * 10) / 10;
export const at = (p: Dot | readonly [number, number]) => `${n1(p[0])} ${n1(p[1])}`;
export const line = (points: readonly Dot[]) => points.map((p, i) => `${i ? "L" : "M"}${at(p)}`).join("");
/** Through the points without corners. */
export function smooth(points: readonly Dot[], isClosed = false): string {
  const n = points.length;
  if (n < 3) return line(points);
  const p = (i: number) => points[isClosed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]!;
  let d = `M${at(p(0))}`;
  for (let i = 0; i < (isClosed ? n : n - 1); i += 1) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    // Next to a long line a short one would be pulled past its own end.
    const most = Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.4;
    const pull = (x: number, y: number) => {
      const k = Math.min(1 / 6, most / (Math.hypot(x, y) || 1));
      return [x * k, y * k] as const;
    };
    const [p1, p2] = [pull(c[0] - a[0], c[1] - a[1]), pull(e[0] - b[0], e[1] - b[1])];
    d += `C${at([b[0] + p1[0], b[1] + p1[1]])} ${at([c[0] - p2[0], c[1] - p2[1]])} ${at(c)}`;
  }
  return isClosed ? `${d}Z` : d;
}
export const stroke = (d: string, width: number, color: string, more = "") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n1(width)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const fill = (d: string, color: string, more = "") => `<path d="${d}" fill="${color}" ${more}/>`;
export const inked = (d: string, color: string, ink: string, width: number) =>
  `<path d="${d}" fill="${color}" stroke="${ink}" stroke-width="${n1(width)}" stroke-linejoin="round" stroke-linecap="round"/>`;

/** The outline around the points. */
export function hull(points: readonly Dot[]): Dot[] {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turnOf = (o: Dot, a: Dot, b: Dot) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: readonly Dot[]) => {
    const out: Dot[] = [];
    for (const p of list) {
      while (out.length > 1 && turnOf(out.at(-2)!, out.at(-1)!, p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half(s.reverse())];
}
export function isInside(p: Dot, shape: readonly Dot[]): boolean {
  let isIn = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i, i += 1) {
    const [a, b] = [shape[i]!, shape[j]!];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) isIn = !isIn;
  }
  return isIn;
}
