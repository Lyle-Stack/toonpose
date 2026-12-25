import type { Vec } from "../core/math";
import { RAD, clamp, cross, dot, mix, mul, sub, unit } from "../core/math";
import type { Bead } from "./limb";
import { taper } from "./limb";
import type { Part } from "./part";
import type { Camera, Dot, View } from "./view";
import { fill, hull, line, stroke, viewOf } from "./view";

export type TimeOfDay = "day" | "dusk" | "night";
export interface Light {
  /** Where it comes from on the picture: 0 is from the camera, 90 from the right, -90 from the left, 180 from behind. */
  from: number;
  /** How high it stands, in degrees. Lower makes a longer shadow. Without it, what fits the time. */
  above?: number;
  time?: TimeOfDay;
}
interface Time {
  above: number;
  /** For behind the figure: the ink has to be seen on it. */
  back: string;
  /** What all colours are multiplied by. */
  tint: Vec;
  /** The colour of the dark side, and how much of it. */
  shade: string;
  depth: number;
  /** How dark the shadow on the ground is. */
  ground: number;
}
export const TIMES: Record<TimeOfDay, Time> = {
  day: { above: 50, back: "#f0f0f1", depth: 0.2, ground: 0.2, shade: "#1f2a44", tint: [1, 1, 1] },
  dusk: { above: 30, back: "#f2c6a0", depth: 0.34, ground: 0.28, shade: "#3f2150", tint: [1, 0.88, 0.74] },
  night: { above: 42, back: "#5f6f9c", depth: 0.42, ground: 0.34, shade: "#0f1638", tint: [0.56, 0.64, 0.9] },
};

/** What is dark of something round: how much of its width, and where the middle of that is, from its own middle, in halves of the width. */
export interface Side {
  share: number;
  off: readonly [number, number];
}
/** At this end the limb goes on under what is drawn, and its dark side with it. */
type GoesOn = "start" | "end";
/** The light as the parts use it. */
export interface Lamp {
  /** To where it is, in space. */
  toward: Vec;
  /** The colour on the dark side. `much` is 0 in the light, and 1 all in the dark. */
  tone: (color: string, much?: number) => string;
  /** The colour of something flat that looks this way. */
  face: (color: string, out: Vec) => string;
  /** `along` is the way a limb goes. Without it, it is a ball. */
  side: (along?: Vec) => Side;
  /** The dark side of a limb between two dots: goes right over the limb itself, drawn with the same width. */
  strip: (along: Vec, dots: readonly Dot[], width: number, color: string, more?: string, goesOn?: GoesOn) => string;
  /** The same for a limb that gets thinner. */
  beads: (along: Vec, beads: readonly Bead[], color: string, more: number, flat?: { start?: boolean; end?: boolean }, goesOn?: GoesOn) => string;
  /** The dark side of anything else that is round, over all that is on it. */
  veil: (outline: readonly Dot[]) => string;
  /** The same for a drawing or a picture this wide, of which nobody knows the outline. */
  over: (svg: string, width: number) => string;
}

const channels = (color: string): Vec | null => {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1] ?? /^#([0-9a-f]{3})$/i.exec(color)?.[1]?.replace(/./g, "$&$&");
  const v = Number.parseInt(hex ?? "", 16);
  return Number.isNaN(v) ? null : [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
const hexOf = (c: readonly number[]) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("")}`;

function lampOf({ around }: Camera, { dot: dotOf, near }: View, { from, above, time = "day" }: Light): Lamp {
  const { shade, depth, above: own } = TIMES[time];
  // Along the ground a shadow would have no end.
  const [h, a] = [clamp(above ?? own, 12, 88) * RAD, (around + from) * RAD];
  const toward: Vec = [Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)];
  const dark = channels(shade)!;
  const tone = (color: string, much = 1) => {
    const own = channels(color);
    return own ? hexOf(own.map((v, i) => mix(v, dark[i]!, depth * much))) : color;
  };
  const ball = ((): Side => {
    const [x, y, z] = dotOf(toward);
    const flat = Math.hypot(x, y) || 1;
    const share = (1 - z) / 2;
    return { off: [(-x / flat) * (1 - share), (-y / flat) * (1 - share)], share };
  })();
  const side = (along?: Vec): Side => {
    if (!along) return ball;
    // Its two edges are at `aside`, and between them it looks to the camera.
    const flat = Math.sqrt(Math.max(0, 1 - dot(along, near) ** 2));
    const round = clamp((flat - 0.15) / 0.35, 0, 1);
    if (!round) return ball;
    const up = unit(sub(near, mul(along, dot(along, near))));
    const aside = cross(up, along);
    const [x, z] = [dot(toward, aside), dot(toward, up)];
    const far = Math.hypot(x, z);
    const dark = (1 - z / (far || 1)) / 2;
    // The light goes along it: then neither side is dark, or it would jump from one to the other.
    const share = dark * Math.min(1, far / 0.3);
    const [ax, ay] = dotOf(aside);
    const by = x > 0 ? dark - 1 : 1 - dark;
    return { off: [mix(ball.off[0], ax * by, round), mix(ball.off[1], ay * by, round)], share: mix(ball.share, share, round) };
  };
  const moved = ([x, y, z]: Dot, { off }: Side, r: number): Dot => [x + off[0] * r, y + off[1] * r, z];
  /** Longer at one end, as far as the round end of the limb itself covers. */
  const longer = (beads: readonly Bead[], goesOn?: GoesOn): Bead[] => {
    if (!goesOn || beads.length < 2) return [...beads];
    const [[p, w], [q]] = goesOn === "end" ? [beads.at(-1)!, beads.at(-2)!] : [beads[0]!, beads[1]!];
    const [x, y] = [p[0] - q[0], p[1] - q[1]];
    const by = w / 2 / (Math.hypot(x, y) || 1);
    const more: Bead = [[p[0] + x * by, p[1] + y * by, p[2]], w];
    return goesOn === "end" ? [...beads, more] : [more, ...beads];
  };
  return {
    // A circle that touches the edge from inside never comes out of the limb.
    beads: (along, beads, color, more, flat, goesOn) => {
      const own = side(along);
      if (own.share < 0.03) return "";
      const inside = beads.map(([p, w]): Bead => [p, Math.max(1.6, w + more)]);
      return taper(longer(inside, goesOn).map(([p, w]): Bead => [moved(p, own, w / 2), w * own.share]), tone(color), 0, flat);
    },
    face: (color, out) => tone(color, clamp(0.72 - dot(out, toward) * 1.3, 0, 1)),
    over: (svg, width) => {
      const far = Math.hypot(...ball.off) || 1;
      const [x, y] = ball.off.map((v) => Math.round((-v / far) * ball.share * width * 10) / 10);
      // What is not covered when it moves to the light. The name says all that is in it, so it can be on a page many times.
      const id = `toonpose-${time}${x}_${y}`.replaceAll(".", "p");
      return `<filter id="${id}" color-interpolation-filters="sRGB"><feOffset in="SourceAlpha" dx="${x}" dy="${y}" result="a"/><feComposite in="SourceAlpha" in2="a" operator="out" result="b"/><feFlood flood-color="${shade}" flood-opacity="${depth}"/><feComposite in2="b" operator="in" result="c"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="c"/></feMerge></filter><g filter="url(#${id})">${svg}</g>`;
    },
    side,
    strip: (along, dots, width, color, more, goesOn) => {
      const own = side(along);
      return own.share < 0.03 ? "" : stroke(line(longer(dots.map((p): Bead => [p, width]), goesOn).map(([p]) => moved(p, own, width / 2))), width * own.share, tone(color), more);
    },
    tone,
    toward,
    veil: (outline) => {
      const { off, share } = ball;
      const far = Math.hypot(...off) || 1;
      const d = darkSide(outline, 1 - 2 * share, [off[0] / far, off[1] / far]);
      return d && fill(d, shade, `opacity="${depth}"`);
    },
  };
}
export const litView = (camera: Camera, light?: Light): View => {
  const view = viewOf(camera);
  return light ? { ...view, lamp: lampOf(camera, view, light) } : view;
};

/** The edge between light and dark on a ball is half an oval. Here the ball is pulled into the shape of the outline. */
function darkSide(outline: readonly Dot[], front: number, [wx, wy]: readonly [number, number]): string {
  if (outline.length < 3) return "";
  const [xs, ys] = [outline.map((p) => p[0]), outline.map((p) => p[1])];
  const [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  /** How far the outline is from the middle this way. */
  const edge = (x: number, y: number): number => {
    let far = 0;
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length]!;
      const [ax, ay, ex, ey] = [a[0] - cx, a[1] - cy, b[0] - a[0], b[1] - a[1]];
      const by = x * ey - y * ex;
      if (Math.abs(by) < 1e-9) return;
      const [t, s] = [(ax * ey - ay * ex) / by, (ax * y - ay * x) / by];
      if (t > far && s >= -1e-6 && s <= 1 + 1e-6) far = t;
    });
    return far;
  };
  const [px, py] = [-wy, wx];
  // Between the two ends on the outline, so that the corners of a shirt do not show in it.
  const [e0, e1, em] = [edge(-px, -py), edge(px, py), front * edge(wx * Math.sign(front), wy * Math.sign(front))];
  const middle = Array.from({ length: 17 }, (_, i): Dot => {
    const t = (i / 16 - 0.5) * Math.PI;
    const along = (e1 - e0) / 2 + ((e1 + e0) / 2) * Math.sin(t);
    const out = em * Math.cos(t);
    const [x, y] = [px * along + wx * out, py * along + wy * out];
    const long = Math.hypot(x, y) || 1;
    const most = Math.min(1, edge(x / long, y / long) / long);
    return [cx + x * most, cy + y * most, 0];
  });
  // Back along the outline, on the dark side.
  const rest = outline.map((p) => ({ along: (p[0] - cx) * px + (p[1] - cy) * py, out: (p[0] - cx) * wx + (p[1] - cy) * wy, p }))
    .filter(({ out }) => out > 0).sort((a, b) => Math.atan2(a.out, a.along) - Math.atan2(b.out, b.along));
  return `${line([...middle, ...rest.map(({ p }) => p)])}Z`;
}

/** What the light does to all colours: also to a head somebody else made. */
export function tinted(svg: string, { time = "day" }: Light): string {
  const { tint } = TIMES[time];
  if (tint.every((v) => v === 1)) return svg;
  const known = new Map<string, string>();
  const colored = svg.replace(/((?:fill|stroke|stop-color|flood-color)\s*[=:]\s*["']?\s*)(#[0-9a-f]{3,6})\b/gi, (all, name: string, color: string) => {
    let to = known.get(color);
    if (!to) known.set(color, (to = hexOf((channels(color) ?? [0, 0, 0]).map((v, i) => v * tint[i]!))));
    return channels(color) ? name + to : all;
  });
  if (!colored.includes("<image")) return colored;
  // A picture has no colours to change here. The same name always means the same, so it can be on a page many times.
  const rows = tint.map((v, i) => [0, 0, 0, 0, 0].map((_, k) => (k === i ? v : 0)).join(" ")).join(" ");
  return `<filter id="toonpose-${time}" color-interpolation-filters="sRGB"><feColorMatrix values="${rows} 0 0 0 1 0"/></filter>${colored.replaceAll("<image", `<image filter="url(#toonpose-${time})"`)}`;
}

/** The shadow of all parts on the ground, as one shape, so it is nowhere twice as dark. */
export function shadowOf(parts: readonly Part[], { dot: dotOf, lamp }: View, { time = "day" }: Light): string {
  const { toward } = lamp!;
  const u = unit(cross(toward, [0, 1, 0]));
  const w = cross(toward, u);
  const { ground, shade } = TIMES[time];
  const onGround = ([x, y, z]: Vec): Dot => {
    const by = Math.max(0, y) / toward[1];
    return dotOf([x - toward[0] * by, 0, z - toward[2] * by]);
  };
  const ball = (v: Vec, r: number): Dot[] => (r < 0.1 ? [onGround(v)] : Array.from({ length: 12 }, (_, i) => {
    const [c, s] = [Math.cos((i / 6) * Math.PI) * r, Math.sin((i / 6) * Math.PI) * r];
    return onGround([v[0] + u[0] * c + w[0] * s, v[1] + u[1] * c + w[1] * s, v[2] + u[2] * c + w[2] * s]);
  }));
  const paths = new Map<number, string>();
  for (const { bones, flesh, id, seen = 1 } of parts) {
    const shapes = flesh.flatMap(({ points, r }, i): Dot[][] => {
      // What is solid is one shape. A limb, a stick and a rope are one shape for each straight piece.
      if (r === 0 || id.startsWith("wing") || points.length === 1) return [hull(points.flatMap((v) => ball(v, r)))];
      const ends = straight(i === 0 && bones ? bones : points).map((v) => ball(v, r));
      return ends.slice(1).map((end, k) => hull([...ends[k]!, ...end]));
    });
    paths.set(seen, (paths.get(seen) ?? "") + shapes.filter((s) => s.length > 2).map((s) => `${line(s)}Z`).join(""));
  }
  return [...paths].map(([seen, d]) => (d ? `<g data-part="shadow">${fill(d, shade, `opacity="${Math.round(ground * seen * 100) / 100}"`)}</g>` : "")).join("");
}
/** Without the points in the middle of a straight piece. */
const straight = (points: readonly Vec[]): Vec[] => points.filter((v, i) => {
  const [a, b] = [points[i - 1], points[i + 1]];
  return !a || !b || dot(unit(sub(v, a)), unit(sub(b, v))) < 0.9999;
});
