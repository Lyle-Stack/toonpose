import type { Vec } from "../core/math";
import { add, cross, dot, len, mix, mixVec, mul, sub, unit } from "../core/math";
import type { Mark } from "../draw/outfit";
import { INK } from "../draw/outfit";
import type { Shell } from "../draw/shell";
import { dense } from "../draw/shell";

/** A surface of one colour. Seen from outside, the corners of a face go around against the clock. */
export interface Mesh {
  color: string;
  points: readonly Vec[];
  faces: readonly (readonly number[])[];
  /** With hard edges, like a box. */
  isFlat?: boolean;
  /** The ink around something: only its far side is seen. */
  isOutline?: boolean;
}
/** Width along something: where, from 0 to 1, and how wide. */
export type Widths = readonly (readonly [at: number, width: number])[];

const TAU = Math.PI * 2;
/** Without its first index, for all corners of a fan. */
const fan = (ring: readonly number[]) => ring.slice(1, -1).map((_, i) => [ring[0]!, ring[i + 1]!, ring[i + 2]!]);
/** Turned inside out when it has to be. Only for what goes all around. */
function outward(mesh: Mesh): Mesh {
  const middle = mul(mesh.points.reduce(add), 1 / mesh.points.length);
  let volume = 0;
  for (const face of mesh.faces) for (const [a, b, c] of fan(face)) {
    const [p, q, r] = [a, b, c].map((i) => sub(mesh.points[i!]!, middle)) as [Vec, Vec, Vec];
    volume += dot(p, cross(q, r));
  }
  return volume < 0 ? { ...mesh, faces: mesh.faces.map((f) => [...f].reverse()) } : mesh;
}
/** A skin over rings that all have the same number of points. */
export function loft(rings: readonly (readonly Vec[])[], color: string, isOpen = false): Mesh {
  const n = rings[0]!.length;
  const faces: number[][] = [];
  for (let r = 0; r + 1 < rings.length; r += 1)
    for (let i = 0; i < n; i += 1) faces.push([r * n + i, r * n + ((i + 1) % n), (r + 1) * n + ((i + 1) % n), (r + 1) * n + i]);
  const points = rings.flat();
  if (!isOpen) for (const [r, way] of [[0, -1], [rings.length - 1, 1]] as const) {
    // Points of their own: the end is flat, and the light must not go around its edge.
    const from = points.length;
    points.push(...rings[r]!);
    const all = Array.from({ length: n }, (_, i) => from + i);
    faces.push(way > 0 ? all : all.reverse());
  }
  return outward({ color, faces, points });
}
const ringAt = (y: number, r: number, sides: number): Vec[] => Array.from({ length: sides }, (_, i) => [Math.cos((i / sides) * TAU) * r, y, Math.sin((i / sides) * TAU) * r]);
/** Along y from 0 to 1, open at both ends: it is made as long as it has to be later. */
export const pipe = (widths: Widths, color: string, sides = 16): Mesh => loft(widths.map(([p, w]) => ringAt(p, w / 2, sides)), color, true);
export const sphere = (r: number, color: string, sides = 16): Mesh => loft(Array.from({ length: sides / 2 + 1 }, (_, i) => ringAt(-Math.cos((i / (sides / 2)) * Math.PI) * r, Math.max(1e-3, Math.sin((i / (sides / 2)) * Math.PI)) * r, sides)), color, true);

/** Two ways across `along`, both of length 1. */
function acrossOf(along: Vec): [Vec, Vec] {
  const u = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  return [u, cross(along, u)];
}
/** A round line through points. Its ends are round, unless it is closed. */
export function thread(points: readonly Vec[], width: number, color: string, { isClosed = false, sides = 8 } = {}): Mesh {
  const all = points.filter((p, i) => i === 0 || len(sub(p, points[i - 1]!)) > 1e-4);
  const n = all.length;
  const r = width / 2;
  const at = (i: number) => all[isClosed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]!;
  let [u] = acrossOf(unit(sub(at(1), at(0))));
  const rings: Vec[][] = [];
  const put = (middle: Vec, along: Vec, size: number) => {
    // The same side stays up all the way, or it would be wrung.
    u = unit(sub(u, mul(along, dot(u, along))));
    const w = cross(along, u);
    rings.push(Array.from({ length: sides }, (_, k) => add(middle, add(mul(u, Math.cos((k / sides) * TAU) * size), mul(w, Math.sin((k / sides) * TAU) * size)))));
  };
  const caps = [0.02, 0.5, 0.87];
  const first = unit(sub(at(1), at(0)));
  if (!isClosed) for (const c of caps) put(sub(at(0), mul(first, Math.sqrt(1 - c * c) * r)), first, c * r);
  for (let i = 0; i < n; i += 1) put(at(i), unit(sub(at(i + 1), at(i - 1))), r);
  const last = unit(sub(at(n - 1), at(n - 2)));
  if (!isClosed) for (const c of [...caps].reverse()) put(add(at(n - 1), mul(last, Math.sqrt(1 - c * c) * r)), last, c * r);
  if (!isClosed) return loft(rings, color, true);
  const mesh = loft(rings, color, true);
  const back = (n - 1) * sides;
  const join = Array.from({ length: sides }, (_, i) => [back + i, back + ((i + 1) % sides), (i + 1) % sides, i]);
  // The same way around as the others, whichever that is.
  const isTurned = mesh.faces[0]![0]! !== 0 || mesh.faces[0]![1]! !== 1;
  return { ...mesh, faces: [...mesh.faces, ...(isTurned ? join.map((f) => f.reverse()) : join)] };
}

/** The way out at every point, of all faces that meet in that place. At a hard corner it is longer, so that every side moves out by 1. */
function waysOut({ faces, isFlat, points }: Mesh): Vec[] {
  const keyOf = (v: Vec) => v.map((c) => Math.round(c * 1e3)).join();
  const sides = new Map<string, Vec[]>();
  for (const face of faces) {
    const n = newell(face.map((i) => points[i]!));
    for (const i of face) {
      const key = keyOf(points[i]!);
      sides.set(key, [...(sides.get(key) ?? []), isFlat ? unit(n) : n]);
    }
  }
  const outs = new Map([...sides].map(([key, all]) => {
    const out = unit(all.reduce(add));
    return [key, isFlat ? mul(out, 1 / Math.max(0.5, Math.min(...all.map((n) => dot(n, out))))) : out] as const;
  }));
  return points.map((p) => outs.get(keyOf(p)) ?? [0, 0, 0]);
}
/** The way out of a face. It is as long as the face is large. */
export const newell = (corners: readonly Vec[]): Vec => corners.reduce((sum: Vec, a, i) => add(sum, cross(a, corners[(i + 1) % corners.length]!)), [0, 0, 0]);
/**
 * The ink around something: a little larger, and inside out. Only its far side is seen, so what is
 * left of it is a line around the edge.
 */
export function inkOf(mesh: Mesh, width: number): Mesh {
  const out = waysOut(mesh);
  return { color: INK, faces: mesh.faces.map((f) => [...f].reverse()), isOutline: true, points: mesh.points.map((p, i) => add(p, mul(out[i]!, width))) };
}
export const insideOut = (mesh: Mesh): Mesh => ({ ...mesh, color: INK, faces: mesh.faces.map((f) => [...f].reverse()), isOutline: true });

const SIDES = 32;
/** A round body as a surface. */
export function shellMesh(shell: Shell, [lo, hi]: readonly [number, number], color: string, rows = 22): Mesh {
  return loft(Array.from({ length: rows + 1 }, (_, i) => {
    const h = mix(lo, hi, 0.5 - Math.cos((i / rows) * Math.PI) / 2);
    return Array.from({ length: SIDES }, (_, k) => shell.at((k / SIDES) * 360, h));
  }), color);
}
/** The way out of a shell at a place on it. */
function outOf(shell: Shell, u: number, h: number): Vec {
  const n = unit(cross(sub(shell.at(u, Math.min(1, h + 0.01)), shell.at(u, Math.min(1, h + 0.01) - 0.02)), sub(shell.at(u + 2, h), shell.at(u - 2, h))));
  const middle = mixVec(shell.at(0, h), shell.at(180, h), 0.5);
  return dot(n, sub(shell.at(u, h), middle)) < 0 ? mul(n, -1) : n;
}
/** What is drawn on a shell, as a thin surface just over it. `lift` keeps one over the other. */
export function markMesh(shell: Shell, mark: Mark, k: number, lift: number, color: string): Mesh {
  if (mark.width !== undefined) {
    const line = dense(mark.points, mark.steps ?? 6);
    const isAround = Math.abs(line.at(-1)![0] - line[0]![0]) >= 359 && line.at(-1)![1] === line[0]![1];
    const half = (mark.width * k) / 2;
    const outs = line.map(([u, h]) => outOf(shell, u, h));
    const at = line.map(([u, h], i) => add(shell.at(u, h), mul(outs[i]!, lift)));
    const points: Vec[] = [];
    const faces: number[][] = [];
    const along = at.map((_, i) => unit(sub(at[Math.min(at.length - 1, i + 1)]!, at[Math.max(0, i - 1)]!)));
    at.forEach((p, i) => {
      const side = mul(unit(cross(along[i]!, outs[i]!)), half);
      points.push(add(p, side), sub(p, side));
      if (i) faces.push([i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 1]);
    });
    // Round ends.
    if (!isAround) for (const [i, way] of [[0, -1], [at.length - 1, 1]] as const) {
      const from = points.length;
      const side = unit(cross(along[i]!, outs[i]!));
      for (let j = 0; j <= 6; j += 1) points.push(add(at[i]!, add(mul(side, Math.cos((j / 6) * Math.PI) * half), mul(along[i]!, way * Math.sin((j / 6) * Math.PI) * half))));
      const cap = Array.from({ length: 7 }, (_, j) => from + j);
      faces.push(way > 0 ? cap : cap.reverse());
    }
    return facing({ color, faces, points }, outs[0]!);
  }
  // Rings that get smaller toward the middle, so that it bends with what is under it.
  const edge = dense([...mark.points, mark.points[0]!], mark.steps ?? 6).slice(0, -1);
  const middle = [0, 1].map((c) => mark.points.reduce((sum, p) => sum + p[c]!, 0) / mark.points.length) as [number, number];
  const ROWS = 6;
  const points: Vec[] = [];
  const place = (u: number, h: number) => points.push(add(shell.at(u, h), mul(outOf(shell, u, h), lift)));
  for (let r = ROWS; r > 0; r -= 1) for (const [u, h] of edge) place(mix(middle[0], u, r / ROWS), mix(middle[1], h, r / ROWS));
  place(...middle);
  const n = edge.length;
  const faces: number[][] = [];
  for (let r = 0; r < ROWS; r += 1) for (let i = 0; i < n; i += 1) {
    const [a, b] = [r * n + i, r * n + ((i + 1) % n)];
    faces.push(r === ROWS - 1 ? [a, b, ROWS * n] : [a, b, b + n, a + n]);
  }
  return facing({ color, faces, points }, outOf(shell, ...middle));
}
/** A thin surface has to look the way it is seen from. */
export function facing(mesh: Mesh, out: Vec): Mesh {
  const large = mesh.faces.slice(0, 1).map((f) => newell(f.map((i) => mesh.points[i]!)))[0]!;
  return dot(large, out) < 0 ? { ...mesh, faces: mesh.faces.map((f) => [...f].reverse()) } : mesh;
}

/** `over` on top of `under`, when `solid` of it is not see-through. A model has no use for thin paint. */
export function blend(under: string, over: string, solid = 1): string {
  const [a, b] = [under, over].map((c) => Number.parseInt(c.slice(1), 16)) as [number, number];
  return `#${[16, 8, 0].map((s) => Math.round(mix((a >> s) & 255, (b >> s) & 255, solid)).toString(16).padStart(2, "0")).join("")}`;
}
