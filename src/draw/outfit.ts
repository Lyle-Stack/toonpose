import type { Shell } from "./shell";
import { fill, stroke } from "./view";

export const INK = "#1e231f";
export const PAPER = "#fbf9f1";

export interface Outfit {
  top: Top;
  bottom: Bottom;
  shoes: { color: string; sole: string };
}
interface Top {
  cut: "tee" | "shirt" | "jacket" | "suit" | "sport";
  color: string;
  /** Of what shows inside: a shirt under a suit. */
  inner?: string;
  accent?: string;
}
interface Bottom {
  cut: "long" | "short";
  color: string;
  stripe?: string;
}

const suit = (color: string, accent: string): Outfit => ({
  bottom: { color, cut: "long" },
  shoes: { color: color === "#2d322f" ? "#1e231f" : "#a5693f", sole: "#1e231f" },
  top: { accent, color, cut: "suit", inner: "#fbf9f1" },
});
export const OUTFITS = {
  jacket: { bottom: { color: "#686e69", cut: "long" }, shoes: { color: "#fbf9f1", sole: "#d8d5c6" }, top: { color: "#3a413c", cut: "jacket", inner: "#b9bcb4" } },
  tee: { bottom: { color: "#5b7391", cut: "short" }, shoes: { color: "#fbf9f1", sole: "#d8d5c6" }, top: { color: "#e2a03f", cut: "tee" } },
  longSleeve: { bottom: { color: "#5b7391", cut: "long" }, shoes: { color: "#c65b45", sole: "#fbf9f1" }, top: { accent: "#c65b45", color: "#f3ead4", cut: "shirt" } },
  blackSuit: suit("#2d322f", "#b5443a"),
  whiteSuit: suit("#f6f2e6", "#40618a"),
  sport: { bottom: { color: "#2f5d8c", cut: "long", stripe: "#fbf9f1" }, shoes: { color: "#fbf9f1", sole: "#d9574a" }, top: { accent: "#fbf9f1", color: "#2f5d8c", cut: "sport" } },
} satisfies Record<string, Outfit>;

/** How much of the arm is in the sleeve: 1 is to the elbow, 2 to the wrist. */
export const sleeveOf = (top: Top) => (top.cut === "tee" ? 0.62 : 2);
/** How far it hangs below the hips, as a part of the torso. */
export const hemOf = (top: Top) => ({ jacket: 0.02, shirt: 0, sport: 0, suit: 0.12, tee: 0 })[top.cut];

const isDark = (color: string) => {
  const v = Number.parseInt(color.slice(1), 16);
  return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.6 + (v & 255) * 0.1 < 110;
};
/** Lines inside a dark cloth are light. */
export const detail = (color: string) => (isDark(color) ? { color: PAPER, more: 'opacity=".5"' } : { color: INK, more: 'opacity=".75"' });

/** Something drawn on a round part: a line of some width, or an area. Points are an angle and a height. */
export interface Mark {
  points: readonly (readonly [number, number])[];
  color: string;
  /** Without it, it is an area. */
  width?: number;
  /** Under 1 what is below shines through. */
  solid?: number;
  /** More for a long line. */
  steps?: number;
}
/** All that is on the shirt, one over the other. */
export function topMarks(top: Top): Mark[] {
  const plain = isDark(top.color) ? { color: PAPER, solid: 0.5 } : { color: INK, solid: 0.75 };
  const put = (points: Mark["points"], width: number, more: Partial<Mark> = plain): Mark => ({ color: INK, points, width, ...more });
  const area = (points: Mark["points"], color: string): Mark => ({ color, points });
  const collar: Mark["points"] = [[-42, 0.99], [-20, 0.92], [0, 0.9], [20, 0.92], [42, 0.99]];
  const accent = { color: top.accent };
  const hem = -hemOf(top);
  switch (top.cut) {
    case "tee":
      return [put(collar, 2.6)];
    case "shirt":
      return [...[0.24, 0.4, 0.56, 0.72].map((h) => put([[-180, h], [180, h]], 5, { ...accent, steps: 40 })), put(collar, 2.6)];
    case "jacket":
      return [
        area([[-34, 1], [0, 0.74], [34, 1]], top.inner!), put([[-34, 1], [0, 0.74], [34, 1]], 3.4, {}), put([[0, 0.74], [0, hem]], 2.6),
        put([[-62, 0.34], [-34, 0.22]], 2.4), put([[62, 0.34], [34, 0.22]], 2.4), put([[-180, 0.07], [180, 0.07]], 2.4, { ...plain, steps: 40 }),
      ];
    case "sport":
      return [put([[0, 0.97], [0, 0]], 2.6, accent), put([[-180, 0.62], [180, 0.62]], 6, { ...accent, steps: 40 }), put([[-60, 0.97], [0, 0.93], [60, 0.97]], 4.5, accent)];
    case "suit":
      return [
        area([[-32, 1], [0, 0.42], [32, 1]], top.inner!), area([[-8, 0.96], [8, 0.96], [5, 0.86], [9, 0.56], [0, 0.45], [-9, 0.56], [-5, 0.86]], top.accent!),
        put([[-32, 1], [0, 0.42], [32, 1]], 3, {}),
        put([[-32, 1], [-56, 0.82], [-42, 0.77], [-50, 0.7], [0, 0.42]], 2.6), put([[32, 1], [56, 0.82], [42, 0.77], [50, 0.7], [0, 0.42]], 2.6),
        put([[0, 0.42], [4, 0.2], [14, hem]], 2.6), put([[10, 0.36], [11, 0.355]], 5), put([[12, 0.22], [13, 0.215]], 5),
        put([[-66, 0.2], [-34, 0.2]], 2.6), put([[66, 0.2], [34, 0.2]], 2.6), put([[40, 0.66], [58, 0.67]], 4, { color: top.inner }), put([[180, 0.28], [180, hem]], 2.6),
      ];
  }
}

const more = ({ solid }: Mark) => (solid === undefined ? "" : `opacity="${String(solid).replace(/^0/, "")}"`);
/** The marks that are seen, as SVG. `k` is how wide a line of 1 is. */
export const drawMarks = (marks: readonly Mark[], on: Shell, k: number): string => marks.map((m) => {
  const d = m.width === undefined ? on.patch(m.points, m.steps) : on.curve(m.points, m.steps);
  if (!d) return "";
  return m.width === undefined ? fill(d, m.color, more(m)) : stroke(d, m.width * k, m.color, more(m));
}).join("");
export const paintTop = (top: Top, on: Shell, k: number): string => drawMarks(topMarks(top), on, k);
