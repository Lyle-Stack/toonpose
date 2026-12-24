/** Vectors and rotations. x is the figure's left, y is up, z is where it looks. */
export type Vec = readonly [number, number, number];
/** x, y, z, w */
export type Quat = readonly [number, number, number, number];

export const RAD = Math.PI / 180;
export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec): Vec => mul(a, 1 / (len(a) || 1));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const mixVec = (a: Vec, b: Vec, p: number): Vec => add(mul(a, 1 - p), mul(b, p));
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** `a` without what it has along the unit vector `n`. */
export const across = (a: Vec, n: Vec): Vec => sub(a, mul(n, dot(a, n)));

export const NO_TURN: Quat = [0, 0, 0, 1];
export function turn(axis: Vec, degrees: number): Quat {
  const [x, y, z] = mul(unit(axis), Math.sin((degrees * RAD) / 2));
  return [x, y, z, Math.cos((degrees * RAD) / 2)];
}
/** First `b`, then `a`. (Not named `then`: a module with that name in it is waited for like a promise.) */
export const combine = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const back = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];
export function rotate(q: Quat, v: Vec): Vec {
  const u: Vec = [q[0], q[1], q[2]];
  const t = mul(cross(u, v), 2);
  return add(add(v, mul(t, q[3])), cross(u, t));
}
export function slerp(a: Quat, b: Quat, p: number): Quat {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  d *= s;
  let ka = 1 - p;
  let kb = p;
  if (d < 0.9995) {
    const w = Math.acos(d);
    ka = Math.sin(ka * w) / Math.sin(w);
    kb = Math.sin(kb * w) / Math.sin(w);
  }
  const q = [0, 1, 2, 3].map((i) => a[i]! * ka + b[i]! * kb * s) as [number, number, number, number];
  const l = Math.hypot(...q) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
/** The angle from `a` to `b` around `axis`, in degrees, -180 to 180. */
export function angleAround(axis: Vec, a: Vec, b: Vec): number {
  return Math.atan2(dot(cross(a, b), axis), dot(a, b)) / RAD;
}
/** The turn that takes the axes x, y, z to these three. */
export function fromAxes(x: Vec, y: Vec, z: Vec): Quat {
  const t = x[0] + y[1] + z[2];
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2;
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  }
  if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2;
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2;
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}
