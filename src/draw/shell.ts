import type { Quat, Vec } from "../core/math";
import { RAD, add, back, clamp, dot, mix, mul, rotate, sub } from "../core/math";
import type { Dot, View } from "./view";
import { hull, line } from "./view";

/** Height 0 to 1, half width, half depth, and how far the ring is to the front. */
export type Ring = readonly [height: number, a: number, b: number, front?: number];

/**
 * A round body made of rings: a torso, a head. What is drawn on it (a lapel, an
 * eye) is given as an angle and a height, so it turns with the body and is gone
 * when it is on the far side.
 */
export class Shell {
  readonly outline: Dot[];
  private readonly look: Vec;

  constructor(
    private readonly rings: readonly Ring[],
    private readonly height: number,
    private readonly base: Vec,
    private readonly turn: Quat,
    readonly view: View,
    grow = 0
  ) {
    this.look = rotate(back(turn), view.near);
    this.rings = rings.filter(([h], i) => i === 0 || h > rings[i - 1]![0]);
    if (grow) this.rings = this.rings.map(([h, a, b, f]) => [h, a + grow, b + grow, f]);
    const dots: Dot[] = [];
    const [lo, hi] = [rings[0]![0], rings.at(-1)![0]];
    // Closer together at both ends, where it closes.
    for (let i = 0; i <= 28; i += 1) {
      const h = mix(lo, hi, 0.5 - Math.cos((i / 28) * Math.PI) / 2);
      const ring = this.ring(h);
      for (let u = 0; u < 360; u += 10) dots.push(view.dot(this.on(ring, u, h, 0)));
    }
    this.outline = hull(dots);
  }

  private ring(h: number): readonly [number, number, number] {
    const r = this.rings;
    let i = 0;
    while (i < r.length - 2 && h > r[i + 1]![0]) i += 1;
    const get = (j: number, k: number) => (r[clamp(j, 0, r.length - 1)]![k] as number | undefined) ?? 0;
    const p = clamp((h - get(i, 0)) / (get(i + 1, 0) - get(i, 0)), 0, 1);
    // Through the rings without corners.
    const one = (k: number) => {
      const [a, b, c, d] = [get(i - 1, k), get(i, k), get(i + 1, k), get(i + 2, k)];
      return b + 0.5 * p * (c - a + p * (2 * a - 5 * b + 4 * c - d + p * (3 * (b - c) + d - a)));
    };
    return [Math.max(0.5, one(1)), Math.max(0.5, one(2)), one(3)];
  }
  /** `u` 0 is the front, 90 its left. `out` lifts it off the surface. */
  at(u: number, h: number, out = 0): Vec {
    return this.on(this.ring(h), u, h, out);
  }
  private on([a, b, f]: readonly [number, number, number], u: number, h: number, out: number): Vec {
    return add(this.base, rotate(this.turn, [(a + out) * Math.sin(u * RAD), h * this.height, f + (b + out) * Math.cos(u * RAD)]));
  }
  /** More than 0 is seen. */
  faces(u: number, h: number): number {
    const [a, b] = this.ring(h);
    const n: Vec = [Math.sin(u * RAD) / a, 0, Math.cos(u * RAD) / b];
    return dot(n, this.look) / Math.hypot(n[0], n[2]);
  }
  /**
   * Is it between this point and the camera? 1 is yes, -1 is no. A point that
   * is inside of it gets something between: how deep it is in.
   */
  hides(v: Vec): number {
    const p = rotate(back(this.turn), sub(v, this.base));
    const ringAt = (q: Vec) => {
      const h = q[1] / this.height;
      return h < this.rings[0]![0] || h > this.rings.at(-1)![0] ? null : this.ring(h);
    };
    const inside = (q: Vec) => {
      const r = ringAt(q);
      return r !== null && Math.hypot(q[0] / r[0], (q[2] - r[2]) / r[1]) < 1;
    };
    if (inside(p)) {
      const [, b, f] = ringAt(p)!;
      return clamp((-dot([p[0], 0, p[2] - f], this.look) / b) * 1.5, -1, 1);
    }
    for (let s = 2; s < this.height * 1.6; s += 3) if (inside(add(p, mul(this.look, s)))) return 1;
    return -1;
  }
  /** The angle that looks at the camera. */
  private middle(h: number): number {
    const [a, b] = this.ring(h);
    return Math.atan2(this.look[0] * a, this.look[2] * b) / RAD;
  }
  /** The part of a line that is on this side. */
  curve(points: readonly (readonly [number, number])[], steps = 6): string {
    let d = "";
    let run: Dot[] = [];
    const flush = () => {
      if (run.length > 1) d += line(run);
      run = [];
    };
    for (const [u, h] of dense(points, steps)) {
      if (this.faces(u, h) > 0.16) run.push(this.view.dot(this.at(u, h, 0.3)));
      else flush();
    }
    flush();
    return d;
  }
  /** An area. What goes around the edge stops at the edge. */
  patch(points: readonly (readonly [number, number])[], steps = 6): string {
    let isSeen = false;
    const dots = dense([...points, points[0]!], steps).map(([u, h]) => {
      const m = this.middle(h);
      const from = ((((u - m + 180) % 360) + 360) % 360) - 180;
      if (Math.abs(from) < 80) isSeen = true;
      return this.view.dot(this.at(m + clamp(from, -90, 90), h));
    });
    return isSeen ? `${line(dots)}Z` : "";
  }
}
export function dense(points: readonly (readonly [number, number])[], steps: number): [number, number][] {
  const out: [number, number][] = [];
  points.forEach((p, i) => {
    const q = points[i + 1];
    if (!q) return void out.push([p[0], p[1]]);
    for (let k = 0; k < steps; k += 1) out.push([mix(p[0], q[0], k / steps), mix(p[1], q[1], k / steps)]);
  });
  return out;
}
