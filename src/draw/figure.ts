import type { Body } from "../core/body";
import { armWidth, hipX, legWidth } from "../core/body";
import type { Vec } from "../core/math";
import { add, cross, dot, len, mix, mixVec, mul, rotate, sub, unit } from "../core/math";
import type { Mood } from "../core/motion";
import type { Placed } from "../core/props";
import type { ArmBones, Bones, LegBones } from "../core/solve";
import { HAND } from "../core/solve";
import type { Head, Look } from "./head";
import { LOOK, drawnHead, seenHead } from "./head";
import type { Light } from "./light";
import { litView, shadowOf, tinted } from "./light";
import { around, between, cone, drawHand, evenly, segment, shoeDots, tube } from "./limb";
import { naturalLimbs, naturalTrunk } from "./natural";
import type { Outfit } from "./outfit";
import { INK, hemOf, paintTop, sleeveOf } from "./outfit";
import type { Part } from "./part";
import { beforeBox, overlaps, touches } from "./part";
import { propParts } from "./props";
import type { Ring } from "./shell";
import { Shell } from "./shell";
import type { Camera, Dot, View } from "./view";
import { fill, hull, inked, isInside, line, smooth, stroke } from "./view";
import { wing } from "./wings";

/** Cloth ends straight. */
const BUTT = 'style="stroke-linecap:butt"';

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
  /** What is around it, from `propsAt`. Without it only the figure is drawn. */
  props?: readonly Placed[];
  /** Thickness of the ink. */
  ink?: number;
  /** Without it the colours are flat and there is no shadow on the ground. */
  light?: Light;
}

/** How the trunk is seen: that decides what of the same body is before it. */
interface Seen { isBelow: boolean; isBehind: boolean; isUp: (leg: Part) => boolean }

/** The figure as SVG, standing on 0 0. The same bones give the same text. */
export const drawFigure = (bones: Bones, options: FigureOptions): string => drawFigures([{ ...options, bones }], options.camera, options.light);

/** Several in one picture. An arm of one can go around another one. */
export function drawFigures(people: readonly (Omit<FigureOptions, "camera" | "light"> & { bones: Bones })[], camera: Camera, light?: Light): string {
  const view = litView(camera, light);
  const all = people.map(({ bones, ...options }) => partsOf(bones, options, view));
  if (all.length > 1) all.forEach(({ parts }, who) => parts.forEach((p) => (p.who = who)));
  // A joint is only closed over what is drawn already of the same one.
  const drawn = all.map(() => new Set<string>());
  const floor = all.map((one) => one.floor).join("");
  const figures = inOrder(all.flatMap((one) => one.parts), all.map((one) => one.from), view.dot).map((part) => {
    const own = drawn[part.who ?? 0]!;
    const svg = part.svg(own);
    own.add(part.id);
    return `<g data-part="${part.id}"${part.who === undefined ? "" : ` data-who="${part.who}"`}>${svg}</g>`;
  }).join("");
  return light ? tinted(floor, light) + shadowOf(all.flatMap((one) => one.parts), view, light) + tinted(figures, light) : floor + figures;
}

/** The shape of the shirt and of the hips, in parts of the torso. */
export function trunkRings(body: Body, top: Outfit["top"]): { torso: Ring[]; pelvis: Ring[] } {
  const [S, W] = [body.shoulders, body.hips];
  const D = body.depth;
  // From front to back it is as deep at the hips as it is wide there.
  const low = (D * W) / S;
  const full = (D * body.waist) / S;
  const out = body.belly / 2;
  // Over a belly the shirt is wide at the bottom too.
  const hem = Math.max(W, mix(W, body.waist, 0.45));
  const torso: Ring[] = [
    [-hemOf(top), hem * 1.06, low * 1.08 + out * 0.4, out * 0.4], [0, hem * 1.02, low * 1.04 + out * 0.5, out * 0.5],
    // Three rings make it round, with one it would be a point.
    [0.16, mix(hem, body.waist, 0.8), mix(low, full, 0.8) + out * 0.9, out * 0.9], [0.35, body.waist, full + out, out],
    [0.52, mix(body.waist, S, 0.28), mix(full, D, 0.28) + out * 0.8, out * 0.8], [0.7, mix(body.waist, S, 0.72), mix(full, D, 0.72) + out * 0.35, out * 0.35],
    [0.9, S * 0.97, D * 0.95], [0.97, S * 0.8, D * 0.75], [1, S * 0.5, D * 0.5],
  ];
  const legs = [1, -1].map((side) => legWidth(body, side)[0] / 2);
  const wide = Math.max(W, ...[1, -1].map((side) => hipX(body, side) + legWidth(body, side)[0] / 2 - 2));
  // Not further to the back than the legs, there is no line around it.
  const back = Math.min(low, Math.max(...legs) + 4);
  return { pelvis: [[-0.14, wide * 0.86, back * 0.9], [0, wide * 0.97, back], [0.14, W * 0.9, back]], torso };
}

function partsOf(bones: Bones, options: Omit<FigureOptions, "camera">, view: View): { parts: Part[]; from: Seen; floor: string } {
  const { body, outfit, look = LOOK, mood = "calm", blink = 0, head = drawnHead } = options;
  const { lamp } = view;
  const ink = options.ink ?? 5.5;
  /** What is left inside the ink. A very thin limb still has some colour. */
  const inside = (width: number) => Math.max(1.6, width - ink);
  /** The dark side of a limb from `a` to `b`. Where two meet it is drawn once more at the end, or the round end of the other one covers it. */
  const dark = (a: Vec, b: Vec, dots: readonly Dot[], width: number, color: string, more = "", goesOn?: "end") => lamp?.strip(unit(sub(b, a)), dots, width, color, more, goesOn) ?? "";
  /** The limb itself without its ink, and its dark side. */
  const flesh = (...limb: Parameters<typeof dark>) => stroke(line(limb[2]), limb[3], limb[4], limb[5]) + dark(...limb);
  const k = Math.max(0.8, body.torso / 100);
  const { top, bottom, shoes } = outfit;
  const parts: Part[] = [];
  const sleeve = sleeveOf(top);

  const T = body.torso;
  const rings = trunkRings(body, top);
  const natural = body.isNatural ? naturalTrunk({ body, bones, ink, k, outfit, skin: look.skin, view }) : null;
  const chest = natural?.chest ?? new Shell(rings.torso, T, bones.torso.at, bones.torso.turn, view);
  const pelvis = natural?.pelvis ?? new Shell(rings.pelvis, T, bones.pelvis.at, bones.pelvis.turn, view);
  const neck = [mixVec(chest.at(0, 0.96, -99), chest.at(180, 0.96, -99), 0.5), add(bones.head.at, mul(sub(bones.head.at, bones.torso.at), 0.1))].map(view.dot);
  const { neckWidth } = body;
  parts.push({
    dots: [0.1, 0.35, 0.6, 0.85].map((h) => view.dot(mixVec(bones.torso.at, bones.head.at, h))),
    flesh: [{ points: around(chest, [0, 0.35, 0.7, 1]), r: 0 }],
    hides: (v) => chest.hides(v),
    id: "torso",
    outline: chest.outline,
    svg: (drawn) =>
      (natural?.caps(drawn) ?? "") + stroke(line(neck), neckWidth + ink, INK) + stroke(line(neck), inside(neckWidth), lamp?.tone(look.skin) ?? look.skin) +
      inked(smooth(evenly(chest.outline, 4 * k), true), top.color, INK, ink) + (natural?.joins(drawn) ?? "") + paintTop(top, chest, k) + (lamp?.veil(chest.outline) ?? ""),
  });

  const seen = seenHead({ blink, body, ink, look, mood }, bones.head, view);
  parts.push({ dots: [seen.middle], flesh: [{ points: around(seen.skull, [0.02, 0.2, 0.5, 0.8, 0.98]), r: 0 }], hides: (v) => seen.skull.hides(v), id: "head", outline: seen.outline, svg: () => head(seen) });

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
      flesh: [{ points: [s, e], r: w1 / 2 }],
      id: `${name}Upper`,
      outline: tube(ds, de, w1),
      svg: (drawn) => {
        let out = stroke(line([ds, de]), w1 + ink, INK);
        const other = [e, w, near(de, dw, w2 * 0.55), inside(w2), foreColor, "", "end"] as const;
        const isOver = drawn.has(`${name}Fore`);
        if (isOver) out += flesh(...other);
        out += flesh(s, e, [ds, de], inside(w1), upperSkin ? look.skin : upperColor);
        if (isOver) out += dark(...other);
        if (!upperSkin) return out + stripe(s, e, w1);
        const cut = view.dot(mixVec(s, e, sleeve));
        return out + stroke(line([ds, cut]), w1 + ink + 1, INK, BUTT) +
          flesh(s, e, [ds, ds], inside(w1) + 1, upperColor) + flesh(s, e, [ds, view.dot(mixVec(s, e, sleeve - (ink * 0.8) / body.upperArm))], inside(w1) + 1, upperColor, BUTT);
      },
    });
    const hand = drawHand(a, body, look.skin, ink, view);
    const tip = add(w, mul(a.fingers, HAND * body.hand * 0.6));
    parts.push({
      bones: [...between(e, w), tip],
      dots: [...segment(de, dw), view.dot(tip)],
      flesh: [{ points: [mixVec(e, w, 0.5), w, tip], r: w2 / 2 }],
      id: `${name}Fore`,
      outline: hull([...tube(de, dw, w2), ...hand.dots]),
      svg: (drawn) => {
        const cuff = view.dot(mixVec(e, w, 1 - 3 / Math.max(6, len(sub(w, e)))));
        let out = hand.outline + stroke(line([de, dw]), w2 + ink, INK);
        const other = [s, e, near(de, ds, w1 * 0.55), inside(w1), upperSkin ? look.skin : upperColor, "", "end"] as const;
        const isOver = drawn.has(`${name}Upper`);
        if (isOver) out += flesh(...other);
        const joint = isOver ? dark(...other) : "";
        if (sleeve >= 2) return out + flesh(e, w, [de, cuff], inside(w2), foreColor) + joint + stripe(e, w, w2) + hand.outline + hand.fill + (top.cut === "suit" ? flesh(e, w, [cuff, dw], inside(w2) + 1, top.inner!) : "");
        return out + flesh(e, w, [de, dw], inside(w2), foreColor) + joint + hand.fill;
      },
    });
  };
  if (!natural) { arm("left", bones.left, 1); arm("right", bones.right, -1); }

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
      flesh: [{ points: [h, n], r: w1 / 2 }, { points: [mixVec(n, f, 0.25), f, add(f, mul(l.toes, 14 * body.foot))], r: w2 / 2 }],
      id: `${name}Leg`,
      outline: hull([...tube(dh, dn, w1), ...tube(dn, df, w2), ...shoe]),
      svg: () => {
        const out: string[] = [];
        const lower = () => out.push(inked(smooth(hull([...shoe, ...sole]), true), shoes.sole, INK, ink * 0.9), fill(smooth(hull(shoe), true), shoes.color), lamp?.veil(hull([...shoe, ...sole])) ?? "");
        // Toes that come at the camera are in front of the leg.
        const isToward = dot(l.toes, view.near) > -0.2;
        if (!isToward) lower();
        out.push(cone(dh, dn, w1 + ink, w2 + ink, INK), stroke(line([dn, cuff]), w2 + ink, INK), flesh(n, f, [dn, cuff], inside(w2), shin), cone(dh, dn, inside(w1), inside(w2), isShort ? look.skin : bottom.color), lamp?.beads(unit(sub(n, h)), [[dh, w1], [dn, w2]], isShort ? look.skin : bottom.color, -ink) ?? "", dark(n, f, [dn, cuff], inside(w2), shin));
        // Shorts: straight at the end, and wider than the leg.
        if (isShort) out.push(stroke(line([dh, hem]), w1 + ink + 3, INK, BUTT), flesh(h, n, [dh, view.dot(mixVec(h, n, 0.68))], inside(w1) + 3, bottom.color, BUTT));
        if (bottom.stripe) {
          const o = mul(unit(cross(unit(sub(n, h)), l.hinge)), (-side * w1) / 2.4);
          if (dot(o, view.near) > -1) out.push(stroke(line([h, n, mixVec(n, f, 0.92)].map((v) => view.dot(add(v, o)))), 2.8 * k, bottom.stripe));
        }
        if (isToward) lower();
        return out.join("");
      },
    });
  };
  if (natural) parts.push(...naturalLimbs({ body, bones, ink, k, outfit, skin: look.skin, view }, natural));
  else { leg("left", bones.leftLeg, 1); leg("right", bones.rightLeg, -1); }
  // Under the shirt it is dark.
  const seat = lamp?.tone(bottom.color) ?? bottom.color;
  parts.push({
    dots: [view.dot(bones.pelvis.at)],
    flesh: [{ points: around(pelvis, [-0.1, 0.1]), r: 0 }],
    hides: (v) => pelvis.hides(v),
    id: "pelvis",
    outline: pelvis.outline,
    svg: (drawn) => natural ? (drawn.has("leftLeg") || drawn.has("rightLeg") ? "" : natural.hipsInk()) + natural.hips() : fill(smooth(pelvis.outline.filter((_, i) => i % 2 === 0), true), seat, `stroke="${seat}" stroke-width="1"`),
  });

  if (bones.wings) parts.push(wing(bones, body, 1, ink, view), wing(bones, body, -1, ink, view));
  const things = propParts(options.props ?? [], body, view, ink);
  parts.push(...things.parts);

  const from = {
    // Seen from under the chin the shirt is before the head.
    isBelow: dot(rotate(bones.torso.turn, [0, 1, 0]), view.near) < -0.35,
    isBehind: dot(rotate(bones.torso.turn, [0, 0, -1]), view.near) > 0,
    /** A thigh that is pulled up is before the shirt, one that hangs is under it. */
    isUp: (leg: Part) => !!natural && dot(unit(sub(leg.bones!.at(-1)!, leg.bones![0]!)), rotate(bones.torso.turn, [0, -1, 0])) < 0.3,
  };
  return { floor: things.floor, from, parts };
}

/**
 * Back to front. Two parts are only compared where one covers the other, and
 * each answer has a weight: how much of it covers, and how clear it is. When
 * the answers go around in a circle, the lightest one is given up.
 */
function inOrder(parts: readonly Part[], seen: readonly Seen[], dotOf: (v: Vec) => Dot): Part[] {
  const keyOf = (p: Part) => (p.who === undefined ? p.id : `${p.who} ${p.id}`);
  const mean = (p: Part) => p.dots.reduce((sum, d) => sum + d[2], 0) / p.dots.length;
  const after = new Map<string, Map<string, number>>(parts.map((p) => [keyOf(p), new Map<string, number>()]));
  const isSolid = (p: Part) => p.id === "torso" || p.id === "head" || p.id === "pelvis";
  const isLeg = (p: Part) => p.id.endsWith("Leg");
  const isWing = (p: Part) => p.id.startsWith("wing");
  const put = (under: Part, over: Part, weight = 100) => after.get(keyOf(over))!.set(keyOf(under), weight);
  for (let i = 0; i < parts.length; i += 1)
    for (let j = i + 1; j < parts.length; j += 1) {
      const [a, b] = [parts[i]!, parts[j]!];
      if (a.box || b.box) {
        if (!overlaps(a.outline, b.outline)) continue;
        // Two boxes: ask both, and take the clearer answer.
        const [x, y] = [a.box ? beforeBox(a, b, dotOf) : 0, b.box ? -beforeBox(b, a, dotOf) : 0];
        const isOver = Math.abs(x) > Math.abs(y) ? x : y;
        const weight = 1 + Math.abs(isOver);
        (isOver || mean(b) - mean(a)) > 0 ? put(a, b, weight) : put(b, a, weight);
        continue;
      }
      if (a.who !== b.who) {
        if (!overlaps(a.outline, b.outline)) continue;
        const isOver = acrossTwo(a, b);
        isOver > 0 ? put(a, b, isOver) : put(b, a, -isOver);
        continue;
      }
      const from = seen[a.who ?? 0]!;
      if (isWing(a) !== isWing(b) && (isSolid(a) || a.id.endsWith("Upper") || isSolid(b))) {
        const [own, other] = isWing(a) ? [a, b] : [b, a];
        from.isBehind ? put(other, own, 60) : put(own, other, 60);
        continue;
      }
      // Trousers go under the shirt, and the hips close the gap between the legs.
      if (a.id === "torso" && b.id === "pelvis") { put(b, a); continue; }
      if (isLeg(a) && b.id === "pelvis") { from.isUp(a) ? put(b, a) : put(a, b); continue; }
      if (a.id === "torso" && b.id === "head") { from.isBelow ? put(b, a) : put(a, b); continue; }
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
        const isBehind = votes >= 0 || (isLeg(limb) && !from.isUp(limb) && mean(limb) - mean(solid) < 12);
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
    const under = (id: string) => [...after.get(id)!.keys()].filter((x) => [...left].some((q) => keyOf(q) === x));
    const free = [...left].filter((p) => under(keyOf(p)).length === 0).sort((a, b) => mean(a) - mean(b));
    if (!free[0]) {
      // Follow what is under until something comes twice: that is the circle.
      const path = [keyOf([...left][0]!)];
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
/** Parts of two different bodies. Over 0: the second one is in front, and the size says how clear it is. */
function acrossTwo(a: Part, b: Part): number {
  const byLimb = (solid: Part, limb: Part): number => {
    const over = limb.bones!.map((v, k) => ({ edge: Math.min(1, toEdge(limb.dots[k]!, solid.outline) / 12), k, v })).filter(({ k }) => isInside(limb.dots[k]!, solid.outline));
    // Behind it is over 0. The end of the arm says most, and what is near the edge little.
    return -over.reduce((sum, { edge, k, v }) => sum + solid.hides!(v) * edge * ((k + 1) / limb.bones!.length) ** 2, 0);
  };
  const [x, y] = [a.hides && b.bones ? byLimb(a, b) : 0, b.hides && a.bones ? -byLimb(b, a) : 0];
  if (x || y) return 3 * (x || y);
  const [p, q] = closest(a.dots, b.dots);
  const apart = q[2] - p[2];
  return (touches(a.outline, b.outline) ? 3 : 0.3) * (Math.sign(apart) || 1) * Math.min(1, Math.max(0.01, Math.abs(apart) / 8));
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
