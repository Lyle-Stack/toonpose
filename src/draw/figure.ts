import type { Body } from "../core/body";
import { armWidth, hipX, legWidth } from "../core/body";
import type { Vec } from "../core/math";
import { add, cross, dot, len, mix, mixVec, mul, sub, unit } from "../core/math";
import type { Mood } from "../core/motion";
import type { ArmBones, Bones, LegBones } from "../core/solve";
import { HAND } from "../core/solve";
import type { Head, Look } from "./head";
import { LOOK, drawnHead, seenHead } from "./head";
import type { Outfit } from "./outfit";
import { INK, hemOf, paintTop, sleeveOf } from "./outfit";
import type { Ring } from "./shell";
import { Shell } from "./shell";
import type { Camera, Dot } from "./view";
import { fill, hull, inked, isInside, line, smooth, stroke, viewOf } from "./view";

/** Cloth ends straight. */
const BUTT = 'style="stroke-linecap:butt"';

interface Part {
  /** Only a torso, a head and the hips: is it before this point? */
  hides?: (v: Vec) => number;
  /** The same points as `dots`, in space. */
  bones?: Vec[];
  id: string;
  /** Points on its bones, to find out who is in front. */
  dots: Dot[];
  outline: Dot[];
  svg: (drawn: ReadonlySet<string>) => string;
}
export interface FigureOptions {
  body: Body;
  outfit: Outfit;
  camera: Camera;
  mood?: Mood;
  blink?: number;
  /** Colours of the skin and the hair. */
  look?: Look;
  /** Another head than the one that comes with it. */
  head?: Head;
  /** Thickness of the ink. */
  ink?: number;
}

/** The figure as SVG, standing on 0 0. The same bones give the same text. */
export function drawFigure(bones: Bones, options: FigureOptions): string {
  const { body, outfit, look = LOOK, mood = "calm", blink = 0, head = drawnHead } = options;
  const view = viewOf(options.camera);
  const ink = options.ink ?? 5.5;
  /** What is left inside the ink. A very thin limb still has some colour. */
  const inside = (width: number) => Math.max(1.6, width - ink);
  const k = Math.max(0.8, body.torso / 100);
  const { top, bottom, shoes } = outfit;
  const parts: Part[] = [];
  const sleeve = sleeveOf(top);

  const T = body.torso;
  const [S, W] = [body.shoulders, body.hips];
  const D = body.depth;
  // From front to back it is as deep at the hips as it is wide there.
  const low = (D * W) / S;
  const full = (D * body.waist) / S;
  const out = body.belly / 2;
  // Over a belly the shirt is wide at the bottom too.
  const hem = Math.max(W, mix(W, body.waist, 0.45));
  const torsoRings: Ring[] = [
    [-hemOf(top), hem * 1.06, low * 1.08 + out * 0.4, out * 0.4], [0, hem * 1.02, low * 1.04 + out * 0.5, out * 0.5],
    // Three rings make it round, with one it would be a point.
    [0.16, mix(hem, body.waist, 0.8), mix(low, full, 0.8) + out * 0.9, out * 0.9], [0.35, body.waist, full + out, out],
    [0.52, mix(body.waist, S, 0.28), mix(full, D, 0.28) + out * 0.8, out * 0.8], [0.7, mix(body.waist, S, 0.72), mix(full, D, 0.72) + out * 0.35, out * 0.35],
    [0.9, S * 0.97, D * 0.95], [0.97, S * 0.8, D * 0.75], [1, S * 0.5, D * 0.5],
  ];
  const legs = [1, -1].map((side) => legWidth(body, side)[0] / 2);
  const seat = Math.max(W, ...[1, -1].map((side) => hipX(body, side) + legWidth(body, side)[0] / 2 - 2));
  // Not further to the back than the legs, there is no line around it.
  const back = Math.min(low, Math.max(...legs) + 4);
  const chest = new Shell(torsoRings, T, bones.torso.at, bones.torso.turn, view);
  const pelvis = new Shell([[-0.14, seat * 0.86, back * 0.9], [0, seat * 0.97, back], [0.14, W * 0.9, back]], T, bones.pelvis.at, bones.pelvis.turn, view);
  const neck = [mixVec(chest.at(0, 0.96, -99), chest.at(180, 0.96, -99), 0.5), add(bones.head.at, mul(sub(bones.head.at, bones.torso.at), 0.1))].map(view.dot);
  const { neckWidth } = body;
  parts.push({
    dots: [0.1, 0.35, 0.6, 0.85].map((h) => view.dot(mixVec(bones.torso.at, bones.head.at, h))),
    hides: (v) => chest.hides(v),
    id: "torso",
    outline: chest.outline,
    svg: () =>
      stroke(line(neck), neckWidth + ink, INK) + stroke(line(neck), inside(neckWidth), look.skin) +
      inked(smooth(evenly(chest.outline, 4 * k), true), top.color, INK, ink) + paintTop(top, chest, k),
  });

  const seen = seenHead({ blink, body, ink, look, mood }, bones.head, view);
  parts.push({ dots: [seen.middle], hides: (v) => seen.skull.hides(v), id: "head", outline: seen.outline, svg: () => head(seen) });

  // ── arms ──
  const arm = (name: string, a: ArmBones, side: number) => {
    const [s, e, w] = a.points;
    const [w1, w2] = armWidth(body, side);
    const upperColor = top.color;
    const foreColor = sleeve >= 2 ? top.color : look.skin;
    const [ds, de, dw] = [s, e, w].map(view.dot) as [Dot, Dot, Dot];
    const near = (from: Dot, to: Dot, most: number): Dot[] => {
      const l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      const p = Math.min(1, most / l);
      return [from, [mix(from[0], to[0], p), mix(from[1], to[1], p), 0]];
    };
    const upperSkin = sleeve < 1;
    // Which side of the arm the stripe is on: away from the way it bends.
    const stripe = (from: Vec, to: Vec, width: number) => {
      if (top.cut !== "sport") return "";
      const along = unit(sub(to, from));
      const out = unit(cross(along, a.hinge));
      const o = dot(out, view.near) * side >= -0.15 ? mul(out, (side * width) / 2) : null;
      return o ? stroke(line([view.dot(add(from, o)), view.dot(add(to, o))]), 2.6 * k, top.accent!) : "";
    };
    parts.push({
      bones: between(s, e),
      dots: segment(ds, de),
      id: `${name}Upper`,
      outline: tube(ds, de, w1),
      svg: (drawn) => {
        let out = stroke(line([ds, de]), w1 + ink, INK);
        if (drawn.has(`${name}Fore`)) out += stroke(line(near(de, dw, w2 * 0.55)), inside(w2), foreColor);
        if (!upperSkin) return out + stroke(line([ds, de]), inside(w1), upperColor) + stripe(s, e, w1);
        const cut = view.dot(mixVec(s, e, sleeve));
        return out + stroke(line([ds, de]), inside(w1), look.skin) + stroke(line([ds, cut]), w1 + ink + 1, INK, BUTT) +
          stroke(line([ds, ds]), inside(w1) + 1, upperColor) + stroke(line([ds, view.dot(mixVec(s, e, sleeve - (ink * 0.8) / body.upperArm))]), inside(w1) + 1, upperColor, BUTT);
      },
    });
    const hand = drawHand(a, body, look.skin, ink, view.dot);
    const tip = add(w, mul(a.fingers, HAND * body.hand * 0.6));
    parts.push({
      bones: [...between(e, w), tip],
      dots: [...segment(de, dw), view.dot(tip)],
      id: `${name}Fore`,
      outline: hull([...tube(de, dw, w2), ...hand.dots]),
      svg: (drawn) => {
        const cuff = view.dot(mixVec(e, w, 1 - 3 / Math.max(6, len(sub(w, e)))));
        let out = hand.outline + stroke(line([de, dw]), w2 + ink, INK);
        if (drawn.has(`${name}Upper`)) out += stroke(line(near(de, ds, w1 * 0.55)), inside(w1), upperSkin ? look.skin : upperColor);
        if (sleeve >= 2) return out + stroke(line([de, cuff]), inside(w2), foreColor) + stripe(e, w, w2) + hand.outline + hand.fill + (top.cut === "suit" ? stroke(line([cuff, dw]), inside(w2) + 1, top.inner!) : "");
        return out + stroke(line([de, dw]), inside(w2), foreColor) + hand.fill;
      },
    });
  };
  arm("left", bones.left, 1);
  arm("right", bones.right, -1);

  // ── legs ──
  const leg = (name: string, l: LegBones, side: number) => {
    const [h, n, f] = l.points;
    const [w1, w2] = legWidth(body, side);
    const [dh, dn, df] = [h, n, f].map(view.dot) as [Dot, Dot, Dot];
    // The trousers end above the shoe.
    const cuff = view.dot(mixVec(n, f, 1 - Math.min(0.6, Math.max(4 * body.foot, w2 / 2 - 2.5 * body.foot) / len(sub(f, n)))));
    const isShort = bottom.cut === "short";
    const shin = isShort ? look.skin : bottom.color;
    const shoe = shoeDots(l, body, w2).map(view.dot);
    const sole = shoeDots(l, body, w2, true).map(view.dot);
    const hem = view.dot(mixVec(h, n, 0.68 + (ink * 0.8) / body.thigh));
    parts.push({
      bones: between(h, n).slice(1),
      dots: segment(dh, dn).slice(1),
      id: `${name}Leg`,
      outline: hull([...tube(dh, dn, w1), ...tube(dn, df, w2), ...shoe]),
      svg: () => {
        const out: string[] = [];
        const lower = () => out.push(inked(smooth(hull([...shoe, ...sole]), true), shoes.sole, INK, ink * 0.9), fill(smooth(hull(shoe), true), shoes.color));
        // Toes that come at the camera are in front of the leg.
        const isToward = dot(l.toes, view.near) > -0.2;
        if (!isToward) lower();
        out.push(cone(dh, dn, w1 + ink, w2 + ink, INK), stroke(line([dn, cuff]), w2 + ink, INK), stroke(line([dn, cuff]), inside(w2), shin), cone(dh, dn, inside(w1), inside(w2), isShort ? look.skin : bottom.color));
        // Shorts: straight at the end, and wider than the leg.
        if (isShort) out.push(stroke(line([dh, hem]), w1 + ink + 3, INK, BUTT), stroke(line([dh, view.dot(mixVec(h, n, 0.68))]), inside(w1) + 3, bottom.color, BUTT));
        if (bottom.stripe) {
          const o = mul(unit(cross(unit(sub(n, h)), l.hinge)), (-side * w1) / 2.4);
          if (dot(o, view.near) > -1) out.push(stroke(line([h, n, mixVec(n, f, 0.92)].map((v) => view.dot(add(v, o)))), 2.8 * k, bottom.stripe));
        }
        if (isToward) lower();
        return out.join("");
      },
    });
  };
  leg("left", bones.leftLeg, 1);
  leg("right", bones.rightLeg, -1);
  parts.push({
    dots: [view.dot(bones.pelvis.at)],
    hides: (v) => pelvis.hides(v),
    id: "pelvis",
    outline: pelvis.outline,
    svg: () => fill(smooth(pelvis.outline.filter((_, i) => i % 2 === 0), true), bottom.color, `stroke="${bottom.color}" stroke-width="1"`),
  });

  const drawn = new Set<string>();
  return inOrder(parts).map((part) => {
    const svg = part.svg(drawn);
    drawn.add(part.id);
    return `<g data-part="${part.id}">${svg}</g>`;
  }).join("");
}

const STEPS = Array.from({ length: 13 }, (_, i) => i / 12);
const between = (a: Vec, b: Vec): Vec[] => STEPS.map((p) => mixVec(a, b, p));
const segment = (a: Dot, b: Dot): Dot[] => STEPS.map((p) => [mix(a[0], b[0], p), mix(a[1], b[1], p), mix(a[2], b[2], p)]);
function tube(a: Dot, b: Dot, width: number, end = width): Dot[] {
  return hull([a, b].flatMap((p, k) => Array.from({ length: 16 }, (_, i): Dot => {
    const r = (k ? end : width) / 2;
    return [p[0] + Math.cos((i / 8) * Math.PI) * r, p[1] + Math.sin((i / 8) * Math.PI) * r, p[2]];
  })));
}
/** A limb that gets thinner. */
const cone = (a: Dot, b: Dot, width: number, end: number, color: string) => fill(`${line(tube(a, b, width, end))}Z`, color);

/** Palm and fingers are tubes in space, so a hand seen from its edge is thin. */
function drawHand(a: ArmBones, body: Body, skin: string, ink: number, dotOf: (v: Vec) => Dot) {
  const s = body.hand;
  const wrist = a.points[2];
  const put = (along: number, across: number, up = 0): Vec =>
    add(wrist, add(mul(a.fingers, along * s), add(mul(a.thumb, across * s), mul(a.palm, up * s))));
  type Tube = { points: Vec[]; width: number };
  const tubes: Tube[] = [];
  const lanes = [-5.2, -1.8, 1.8, 5.2];
  for (const c of lanes) tubes.push({ points: [put(1, c * 0.7), put(11, c)], width: 5.4 });
  const { shape } = a;
  lanes.forEach((c, i) => {
    const isIndex = i === 3;
    if (shape === "open") tubes.push({ points: [put(11, c), put(23 - Math.abs(c - 1) * 0.5, c * 1.75)], width: 4.4 });
    else if (shape === "relaxed") tubes.push({ points: [put(11, c), put(18, c * 0.95, 2), put(22 - Math.abs(c - 1) * 0.4, c * 0.85, 5)], width: 4.8 });
    else if (shape === "point" && isIndex) tubes.push({ points: [put(10, c), put(24, c * 0.7)], width: 5 });
    else tubes.push({ points: [put(11, c), put(14, c, 3), put(11, c, 7)], width: 5.2 });
  });
  const isFist = shape === "fist" || shape === "point";
  tubes.push({ points: isFist ? [put(4, 6), put(10, 7, 5), put(12, 2, 8)] : [put(4, 5), put(9, 10, 2), put(14, shape === "open" ? 14 : 10.5, 3)], width: 5 });
  const paths = tubes.map((t) => ({ d: line(t.points.map(dotOf)), width: t.width * s }));
  // Lines between the fingers.
  const gaps = shape === "open" ? "" : [-3.5, 0, 3.5].map((c) => stroke(line([put(12, c, isFist ? 4 : 1), put(isFist ? 14 : 19, c, isFist ? 4 : 2.5)].map(dotOf)), 1.6 * s, INK, 'opacity=".55"')).join("");
  return {
    dots: tubes.flatMap((t) => t.points.map(dotOf)),
    fill: paths.map((p) => stroke(p.d, p.width, skin)).join("") + gaps,
    outline: paths.map((p) => stroke(p.d, p.width + ink * 1.5, INK)).join(""),
  };
}

/**
 * Points at even steps along the outline, and all its corners. Which points the
 * outline itself has changes from one picture to the next, and the line would
 * change with them.
 */
function evenly(points: readonly Dot[], step: number): Dot[] {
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

function shoeDots(leg: LegBones, body: Body, shin: number, isSole = false): Vec[] {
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

/**
 * Back to front. Two parts are only compared where one covers the other, and
 * each answer has a weight: how much of it covers, and how clear it is. When
 * the answers go around in a circle, the lightest one is given up.
 */
function inOrder(parts: readonly Part[]): Part[] {
  const mean = (p: Part) => p.dots.reduce((sum, d) => sum + d[2], 0) / p.dots.length;
  const after = new Map<string, Map<string, number>>(parts.map((p) => [p.id, new Map<string, number>()]));
  const isSolid = (p: Part) => p.id === "torso" || p.id === "head" || p.id === "pelvis";
  const isLeg = (p: Part) => p.id.endsWith("Leg");
  const put = (under: Part, over: Part, weight = 100) => after.get(over.id)!.set(under.id, weight);
  for (let i = 0; i < parts.length; i += 1)
    for (let j = i + 1; j < parts.length; j += 1) {
      const [a, b] = [parts[i]!, parts[j]!];
      // Trousers go under the shirt, and the hips close the gap between the legs.
      if (a.id === "torso" && b.id === "pelvis") { put(b, a); continue; }
      if (isLeg(a) && b.id === "pelvis") { put(a, b); continue; }
      if (a.id === "torso" && b.id === "head") { put(a, b); continue; }
      if (isSolid(a) && isSolid(b)) { a.id === "head" ? put(b, a) : put(a, b); continue; }
      if (isSolid(a) || isSolid(b)) {
        const [solid, limb] = isSolid(a) ? [a, b] : [b, a];
        const over = limb.bones!
          // Near the edge it covers little, so there it counts for little. Without
          // this the answer jumps when a point comes over the edge.
          .map((v, k) => ({ isOver: isInside(limb.dots[k]!, solid.outline), share: ((k + 1) / limb.bones!.length) ** 2 * Math.min(1, toEdge(limb.dots[k]!, solid.outline) / 12), v }))
          .filter((x) => x.isOver);
        if (over.length === 0) {
          if (isLeg(limb) || overlaps(solid.outline, limb.outline)) (mean(limb) > mean(solid) && !isLeg(limb) ? put(solid, limb, 0.2) : put(limb, solid, 0.2));
          continue;
        }
        // The far end says more: near the elbow the upper arm covers it anyway.
        const votes = over.reduce((sum, { share, v }) => sum + solid.hides!(v) * share, 0);
        // A leg that hangs is under the shirt also when it is a little in front.
        const isBehind = votes >= 0 || (isLeg(limb) && mean(limb) - mean(solid) < 12);
        const weight = isLeg(limb) ? 20 : 2 * Math.abs(votes);
        isBehind ? put(limb, solid, weight) : put(solid, limb, weight);
        continue;
      }
      if (!overlaps(a.outline, b.outline)) continue;
      // The two halves of one arm meet at the elbow, so there they say nothing.
      const isOneArm = a.id.replace("Upper", "Fore") === b.id;
      if (isOneArm) { mean(b) > mean(a) ? put(a, b, 0.5) : put(b, a, 0.5); continue; }
      const near = closest(a.dots, b.dots);
      const apart = near[0][2] - near[1][2];
      const weight = (touches(a.outline, b.outline) ? 3 : 0.3) * Math.min(1, Math.abs(apart) / 8);
      apart > 0 ? put(b, a, weight) : put(a, b, weight);
    }
  const out: Part[] = [];
  const left = new Set(parts);
  while (left.size > 0) {
    const under = (id: string) => [...after.get(id)!.keys()].filter((x) => [...left].some((q) => q.id === x));
    const free = [...left].filter((p) => under(p.id).length === 0).sort((a, b) => mean(a) - mean(b));
    if (!free[0]) {
      // Follow what is under until something comes twice: that is the circle.
      const path = [[...left][0]!.id];
      while (path.indexOf(path.at(-1)!) === path.length - 1) path.push(under(path.at(-1)!)[0]!);
      const circle = path.slice(path.indexOf(path.at(-1)!));
      let [least, at] = [Infinity, 0];
      for (let i = 0; i < circle.length - 1; i += 1) {
        const weight = after.get(circle[i]!)!.get(circle[i + 1]!)!;
        if (weight < least) [least, at] = [weight, i];
      }
      after.get(circle[at]!)!.delete(circle[at + 1]!);
      continue;
    }
    const next = free[0];
    out.push(next);
    left.delete(next);
  }
  return out;
}
const touches = (a: readonly Dot[], b: readonly Dot[]) => a.some((p) => isInside(p, b)) || b.some((p) => isInside(p, a));
const overlaps = (a: readonly Dot[], b: readonly Dot[]) => touches(a, b) || crosses(a, b);
function crosses(a: readonly Dot[], b: readonly Dot[]): boolean {
  const box = (s: readonly Dot[]) => [Math.min(...s.map((p) => p[0])), Math.max(...s.map((p) => p[0])), Math.min(...s.map((p) => p[1])), Math.max(...s.map((p) => p[1]))] as const;
  const [p, q] = [box(a), box(b)];
  return p[0] < q[1] && q[0] < p[1] && p[2] < q[3] && q[2] < p[3];
}
function toEdge(p: Dot, shape: readonly Dot[]): number {
  let least = Infinity;
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length]!;
    const [x, y] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
    least = Math.min(least, Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t));
  });
  return least;
}
/** Where two bones come closest on the picture. */
function closest(a: readonly Dot[], b: readonly Dot[]): [Dot, Dot] {
  let best: [Dot, Dot] = [a[0]!, b[0]!];
  let least = Infinity;
  for (const p of a) for (const q of b) {
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < least) [least, best] = [d, [p, q]];
  }
  return best;
}
