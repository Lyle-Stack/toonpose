import type { Body } from "../core/body";
import type { Quat, Vec } from "../core/math";
import { RAD, add, back as undo, dot, mix, mixVec, rotate } from "../core/math";
import type { Mood } from "../core/motion";
import type { Mark } from "./outfit";
import { INK, drawMarks } from "./outfit";
import type { Ring } from "./shell";
import { Shell } from "./shell";
import type { Dot, View } from "./view";
import { fill, hull, inked, line, smooth, stroke } from "./view";

export interface Look {
  skin: string;
  hair: string;
}
export const LOOK: Look = { hair: "#4a3327", skin: "#f8e4d2" };

/** Height, width, depth, forward: parts of the head's own size. */
const SHAPE: readonly Ring[] = [
  [0, 0.26, 0.24, 0.34], [0.05, 0.5, 0.42, 0.3], [0.15, 0.75, 0.64, 0.2], [0.3, 0.91, 0.84, 0.08], [0.46, 0.97, 0.95, 0.01],
  [0.62, 1, 1, -0.02], [0.78, 0.92, 0.95, -0.03], [0.9, 0.71, 0.75, -0.03], [0.97, 0.42, 0.45, -0.03], [1, 0.03, 0.03, -0.03],
];
/** Where the hair ends, going around from the front. */
const HAIR = [[0, 0.76], [30, 0.75], [50, 0.71], [64, 0.6], [72, 0.47], [82, 0.47], [90, 0.58], [104, 0.52], [116, 0.32], [140, 0.2], [180, 0.17]] as const;
export function hairline(u: number): number {
  const a = Math.abs(((((u + 180) % 360) + 360) % 360) - 180);
  let i = 0;
  while (i < HAIR.length - 2 && a > HAIR[i + 1]![0]) i += 1;
  const [p, q] = [HAIR[i]!, HAIR[i + 1]!];
  const tuft = a < 56 ? 0.05 * (1 - Math.abs((((u + 200) / 22) % 1) * 2 - 1)) - 0.03 : 0;
  return mix(p[1], q[1], (a - p[0]) / (q[0] - p[0])) + tuft;
}

export const headRings = ({ head: { width, depth } }: Body): Ring[] => SHAPE.map(([h, a, b, f = 0]) => [h, (a * width) / 2, (b * depth) / 2, (f * depth) / 2]);
/** An ear is some flat ovals next to each other, from inside to outside. In the head, with its height as the size. */
export function earOval({ head: { width, height, depth } }: Body, side: number, k: number, thick: number): Vec[] {
  const size = height / 180;
  const c: Vec = [(side * width) / 2 * 0.99, height * 0.44, -depth * 0.03];
  return Array.from({ length: 16 }, (_, i) => {
    const t = (i / 16) * Math.PI * 2;
    const back = Math.cos(t) * 13 * size * k;
    return [c[0] + side * (7 * size + back * 0.55 + thick * size), c[1] + Math.sin(t) * 19 * size * k, c[2] - back * 0.85 + thick * size * 0.6];
  });
}
export const EAR = [-5, -4, -2, 0, 2, 4, 5].map((t) => [Math.sqrt(1 - (t / 6) ** 2), t] as const);

/** Eyes, brows, cheeks and mouth. */
export function faceMarks(mood: Mood, blink: number): Mark[] {
  const out: Mark[] = [];
  const mark = (points: Mark["points"], width: number) => void out.push({ color: INK, points, width });
  const area = (points: Mark["points"], color: string, more: Partial<Mark> = {}) => void out.push({ color, points, ...more });
  /** An oval on the face, in degrees and heights. */
  const oval = (u: number, h: number, ru: number, rh: number, from = 0, to = 360) =>
    Array.from({ length: 21 }, (_, i): [number, number] => {
      const t = (mix(from, to, i / 20) * Math.PI) / 180;
      return [u + Math.cos(t) * ru, h + Math.sin(t) * rh];
    });
  const isOpen = blink < 0.5;
  const look_ = mood === "doubt" ? 4 : 0;
  for (const s of [-1, 1]) {
    area(oval(s * 36, 0.3, 9, 0.032), "#e7a58c", { solid: 0.45, steps: 1 });
    const e = s * 21;
    if (mood === "sleep") mark([[e - 9, 0.44], [e - 5, 0.418], [e, 0.41], [e + 5, 0.418], [e + 9, 0.44]], 5.5);
    else if (mood === "smile") mark([[e - 9, 0.425], [e - 5, 0.452], [e, 0.462], [e + 5, 0.452], [e + 9, 0.425]], 6);
    else if (isOpen) {
      const big = mood === "surprised" ? 1.15 : 1;
      if (mood === "surprised") area(oval(e, 0.44, 9.5, 0.062), "#ffffff", { steps: 1 });
      area(oval(e + look_, 0.435, 4.6 * big, 0.04 * big), INK, { steps: 1 });
      area(oval(e + look_ + 1.6, 0.452, 1.4, 0.011), "#ffffff", { steps: 1 });
      if (mood !== "surprised") mark([[e - 9 * s, 0.455], [e - 3 * s, 0.482], [e + 4 * s, 0.484], [e + 10 * s, 0.462]], 5.5);
    } else mark([[e - 8, 0.435], [e, 0.42], [e + 8, 0.435]], 5.5);
    const up = mood === "surprised" ? 0.05 : mood === "doubt" && s > 0 ? 0.045 : 0;
    // The end near the nose, and the one near the ear.
    const [inner, outer] = [mood === "doubt" && s < 0 ? -0.018 : mood === "sad" ? 0.03 : mood === "angry" ? -0.045 : 0, mood === "sad" ? -0.03 : mood === "angry" ? 0.025 : 0];
    mark([[e - 10 * s, 0.548 + up + inner], [e, 0.566 + up + (mood === "angry" ? -0.01 : 0)], [e + 11 * s, 0.548 + up + outer]], 7);
  }
  switch (mood) {
    case "doubt": mark([[-12, 0.158], [-4, 0.17], [5, 0.162], [13, 0.17]], 4.8); break;
    case "surprised": area(oval(0, 0.155, 9, 0.042), INK, { steps: 1 }); break;
    case "sad": mark([[-12, 0.142], [-6, 0.162], [0, 0.168], [6, 0.162], [12, 0.142]], 4.8); break;
    case "angry": mark([[-13, 0.142], [-7, 0.164], [0, 0.156], [7, 0.166], [13, 0.146]], 5.4); break;
    case "sleep": area(oval(0, 0.158, 5, 0.02), INK, { steps: 1 }); break;
    case "smile":
      area([[-22, 0.2], [0, 0.19], [22, 0.2], [17, 0.13], [8, 0.092], [-8, 0.092], [-17, 0.13]], INK);
      area([[-19, 0.196], [0, 0.187], [19, 0.196], [16, 0.168], [0, 0.16], [-16, 0.168]], "#ffffff");
      break;
    default: mark([[-13, 0.172], [-6, 0.16], [4, 0.16], [14, 0.18]], 4.8);
  }
  return out;
}

/** What a head has to know to be drawn. */
export interface SeenHead {
  /** Where the camera stands, seen from the head: 0 in front of the face, 90 at its left ear, 180 behind. */
  around: number;
  /** The camera looks down on it from this many degrees. */
  above: number;
  /** How far it leans on the picture, in degrees, clockwise. */
  roll: number;
  /** Where it sits on the neck, on the picture. */
  neck: readonly [number, number];
  /** From the chin to the top. */
  height: number;
  mood: Mood;
  /** 0 open, 1 closed. */
  blink: number;
  body: Body;
  look: Look;
  ink: number;
  /** Its shape in space, to draw on. */
  skull: Shell;
  hair: Shell;
  base: Vec;
  turn: Quat;
  view: View;
}
/** A head is a function that gives SVG. */
export type Head = (seen: SeenHead) => string;

export function seenHead(
  given: Pick<SeenHead, "blink" | "body" | "ink" | "look" | "mood">, { at, turn }: { at: Vec; turn: Quat }, view: View
): SeenHead & { outline: Dot[]; middle: Dot } {
  const { height } = given.body.head;
  const rings = headRings(given.body);
  const skull = new Shell(rings, height, at, turn, view);
  const hair = new Shell(rings, height, at, turn, view, height / 45);
  const near = rotate(undo(turn), view.near);
  const [foot, up] = [view.dot(at), view.dot(add(at, rotate(turn, [0, 1, 0])))];
  return {
    ...given,
    above: Math.asin(Math.min(1, Math.max(-1, near[1]))) / RAD,
    around: Math.atan2(near[0], near[2]) / RAD,
    base: at,
    hair,
    height,
    middle: view.dot(add(at, rotate(turn, [0, height / 2, 0]))),
    neck: [foot[0], foot[1]],
    outline: hull([...skull.outline, ...hair.outline]),
    roll: Math.atan2(up[0] - foot[0], foot[1] - up[1]) / RAD,
    skull,
    turn,
    view,
  };
}

/** The head that comes with it. */
export const drawnHead: Head = ({ base, blink, body, hair, ink, look, mood, skull, turn: q, view }) => {
  const { height } = body.head;
  const size = height / 180;
  const w = (n: number) => n * size;
  const place = (v: Vec) => add(base, rotate(q, v));

  // Ears: a flat oval on each side, a little open to the front.
  const ear = (side: number) => {
    const oval = (k: number, thick: number): Dot[] => earOval(body, side, k, thick).map((v) => view.dot(place(v)));
    const shape = hull(EAR.flatMap(([k, thick]) => oval(k, thick)));
    const isNear = dot(rotate(q, [side, 0, 0.1]), view.near) > 0;
    return { isNear, svg: inked(smooth(shape, true), view.lamp?.face(look.skin, rotate(q, [side, 0, 0])) ?? look.skin, INK, ink) + (dot(rotate(q, [side * 0.8, 0, 0.6]), view.near) > 0.3 ? stroke(smooth(oval(0.5, 4).slice(9, 16)), w(3), INK, 'opacity=".45"') : "") };
  };
  const ears = [ear(1), ear(-1)];
  const veil = view.lamp?.veil(skull.outline) ?? "";

  const face = drawMarks(faceMarks(mood, blink), skull, size);

  // The nose stands out, so from the side it makes the profile.
  const front = (h: number, out: number, x = 0) => {
    const v = skull.at(0, h, out);
    return view.dot(x ? add(v, rotate(q, [x, 0, 0])) : v);
  };
  const N = 15 * size;
  const nose = [front(0.44, -1), front(0.36, N * 0.7), front(0.312, N), front(0.285, N * 0.72), front(0.275, 0)];
  const aside = nose[2]![0] - nose[0]![0];
  let noseSvg = "";
  if (Math.abs(aside) > N * 0.3 && skull.faces(0, 0.3) > -0.55) {
    const root = [front(0.44, -N * 0.7), ...nose, front(0.275, -N * 0.7)];
    noseSvg = fill(smooth(root, true), look.skin) + stroke(smooth(nose), Math.min(ink, w(5)), INK);
  } else if (skull.faces(0, 0.3) > 0) {
    noseSvg = stroke(smooth([front(0.322, N * 0.5, -10 * size), front(0.29, N * 0.8, -5 * size), front(0.284, N * 0.9, 1), front(0.292, N * 0.8, 7 * size), front(0.325, N * 0.5, 11 * size)]), w(4.6), INK);
  }

  // Hair: small pieces of the surface that become one shape.
  let cells = "";
  const [uStep, rows] = [7.5, 8];
  const crown = view.dot(mixVec(hair.at(0, 1), hair.at(180, 1), 0.5));
  // Closer together near the top, where it is round.
  const rise = (from: number, i: number) => mix(from, 1, Math.sin(((i / rows) * Math.PI) / 2));
  for (let u = -180; u < 180; u += uStep) {
    const [l, r] = [hairline(u), hairline(u + uStep)];
    for (let i = 0; i < rows; i += 1) {
      const p = (k: number, h: number) => view.dot(hair.at(k, rise(h, i)));
      const n = (k: number, h: number) => (i + 1 === rows ? crown : view.dot(hair.at(k, rise(h, i + 1))));
      const cell = [p(u, l), p(u + uStep, r), n(u + uStep, r), n(u, l)] as const;
      // Seen from outside its corners go around one way, from inside the other.
      const [a, c, d, e] = cell;
      if ((d[0] - a[0]) * (e[1] - c[1]) - (d[1] - a[1]) * (e[0] - c[0]) > 0) continue;
      cells += `${line(cell)}Z`;
    }
  }
  const shine = [-24, -6, 14, 128, 160, -140].map((u) => stroke(hair.curve([[u, 0.86], [u + 7, 0.93]]), w(3), "#fff", 'opacity=".28"')).join("");
  const hairSvg = `<path d="${cells}" fill="${look.hair}" stroke="${INK}" stroke-width="${ink * 1.5}" stroke-linejoin="round"/><path d="${cells}" fill="${look.hair}" stroke="${look.hair}" stroke-width="1.4" stroke-linejoin="round"/>${shine}`;

  return (
      ears.filter((e) => !e.isNear).map((e) => e.svg).join("") +
      inked(smooth(skull.outline.filter((_, i) => i % 2 === 0), true), look.skin, INK, ink) +
      face + noseSvg + hairSvg + veil +
      ears.filter((e) => e.isNear).map((e) => e.svg).join("")
  );
};
