import type { Vec } from "../core/math";
import { dot } from "../core/math";
import type { Dot } from "./view";
import { hull, isInside } from "./view";

/** One piece of the picture. Pieces are put in order from back to front, and never cut. */
export interface Part {
  /** Only a torso, a head and the hips: is it before this point? */
  hides?: (v: Vec) => number;
  /** The same points as `dots`, in space. */
  bones?: Vec[];
  id: string;
  /** Whose it is, when there are two. */
  who?: number;
  /** Points on its bones, to find out who is in front. */
  dots: Dot[];
  outline: Dot[];
  svg: (drawn: ReadonlySet<string>) => string;
  /** Below 1 while it comes or goes. */
  seen?: number;
  /** Where it is in space, next to a box. A leg is two groups: the thigh lies on a seat, the shin hangs before it. */
  flesh: readonly Flesh[];
  /** It is a box. Then what is on the far side of one of its faces is easy to tell. */
  box?: { faces: readonly { out: Vec; at: number }[]; near: Vec };
}
export interface Flesh {
  points: readonly Vec[];
  r: number;
}

/** More than 0: the other part is in front of the box. The size says how clear it is. */
export function beforeBox({ box, outline }: Part, other: Part, dotOf: (v: Vec) => Dot): number {
  let votes = 0;
  for (const { points, r } of other.flesh) {
    const seen = hull(points.map(dotOf));
    if (!overlaps(outline, seen, r)) continue;
    let [best, sign] = [0, 0];
    for (const { out, at } of box!.faces) {
      const toward = dot(out, box!.near);
      // Something soft sinks in a little.
      const gap = Math.min(...points.map((v) => dot(v, out))) - at - r * 0.5 + 8;
      const clear = Math.min(gap, 40) * Math.abs(toward);
      if (gap > 0 && clear > best) [best, sign] = [clear, Math.sign(toward)];
    }
    votes += best * sign;
  }
  return votes;
}

export const touches = (a: readonly Dot[], b: readonly Dot[]) => a.some((p) => isInside(p, b)) || b.some((p) => isInside(p, a));
export const overlaps = (a: readonly Dot[], b: readonly Dot[], more = 0) => {
  const box = (s: readonly Dot[]) => [Math.min(...s.map((p) => p[0])), Math.max(...s.map((p) => p[0])), Math.min(...s.map((p) => p[1])), Math.max(...s.map((p) => p[1]))] as const;
  const [p, q] = [box(a), box(b)];
  return p[0] < q[1] + more && q[0] - more < p[1] && p[2] < q[3] + more && q[2] - more < p[3];
};
export const plane = (out: Vec, through: Vec) => ({ at: dot(out, through), out });

