import type { Body } from "../core/body";
import { armWidth, legWidth } from "../core/body";
import type { Vec } from "../core/math";
import { add, cross, dot, len, mix, mixVec, mul, sub, unit } from "../core/math";
import type { ArmBones, Bones, LegBones } from "../core/solve";
import { HAND } from "../core/solve";
import type { Bead } from "./limb";
import { between, drawHand, segment, shoeDots, taper, tube } from "./limb";
import type { Outfit } from "./outfit";
import { INK, sleeveOf } from "./outfit";
import type { Part } from "./part";
import type { Ring } from "./shell";
import { Shell } from "./shell";
import type { Dot, View } from "./view";
import { fill, hull, inked, line, smooth, stroke } from "./view";

/**
 * How a body with the proportions of a person is drawn. Limbs get thinner toward
 * their end, and where two parts meet there is no ink between them: the ink of a
 * joint goes under the part it belongs to, and the limb on top runs into it.
 */
export interface Pen {
  body: Body;
  bones: Bones;
  ink: number;
  k: number;
  outfit: Outfit;
  skin: string;
  view: View;
}
type Drawn = ReadonlySet<string>;
const SIDES = [["left", 1], ["right", -1]] as const;
/** The dark side of several along one bone. Where two limbs meet it is drawn once more at the end, or the round end of the other one covers it. */
const dark = (widths: readonly (readonly [number, number])[], a: Vec, b: Vec, view: View, color: string, ink: number, flat?: { start?: boolean; end?: boolean }, goesOn?: "start" | "end"): string =>
  view.lamp?.beads(unit(sub(b, a)), beads(widths, a, b, view), color, -ink, flat, goesOn) ?? "";
/** The limb itself without its ink, and its dark side. */
const flesh = (...limb: Parameters<typeof dark>): string => {
  const [widths, a, b, view, color, ink, flat] = limb;
  return taper(beads(widths, a, b, view), color, -ink, flat) + dark(...limb);
};
/** From here on a limb has ink of its own. */
const OPEN = 0.22;

const inside = (ink: number, width: number) => Math.max(1.6, width - ink);
const beads = (widths: readonly (readonly [number, number])[], a: Vec, b: Vec, view: View): Bead[] => widths.map(([p, w]) => [view.dot(mixVec(a, b, p)), w]);
/** The same limb from `p` on. */
function from(p: number, list: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  const i = list.findIndex(([q]) => q > p);
  const [[p0, w0], [p1, w1]] = [list[i - 1]!, list[i]!];
  return [[p, mix(w0, w1, (p - p0) / (p1 - p0))], ...list.slice(i)];
}
function upTo(p: number, list: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  const i = list.findIndex(([q]) => q >= p);
  const [[p0, w0], [p1, w1]] = [list[i - 1]!, list[i]!];
  return [...list.slice(0, i), [p, mix(w0, w1, (p - p0) / (p1 - p0))]];
}

export function armOf(body: Body, outfit: Outfit, side: number) {
  const [w1, w2] = armWidth(body, side);
  const long = sleeveOf(outfit.top) >= 2;
  const elbow = w1 * (long ? 0.86 : 0.78);
  return {
    fore: [[0, elbow], [0.3, Math.max(w2, elbow * 0.98)], [1, w2 * (long ? 0.86 : 0.68)]] as const,
    upper: [[0, w1 * 1.1], [0.4, w1 * 1.02], [1, elbow]] as const,
  };
}
export function legOf(body: Body, outfit: Outfit, side: number) {
  const [w1, w2] = legWidth(body, side);
  const long = outfit.bottom.cut === "long";
  const knee = w1 * (long ? 0.78 : 0.66);
  return {
    shin: long ? [[0, knee], [0.35, Math.max(w2, knee * 0.94)], [1, w2 * 0.92]] as const : [[0, knee], [0.28, w2], [0.6, w2 * 0.8], [1, w2 * 0.6]] as const,
    thigh: [[0, w1 * 1.04], [0.45, w1 * 0.94], [1, knee]] as const,
  };
}

export function naturalRings(body: Body): { torso: Ring[]; pelvis: Ring[] } {
  const [S, W, D] = [body.shoulders, body.hips, body.depth];
  const [low, out] = [(D * 0.5 + W * 0.3), body.belly / 2];
  const waist = Math.min(body.waist, Math.max(W, S) * 1.6);
  const hem = Math.max(W, waist * 0.9);
  // The shoulders go down from the neck, they are not a shelf.
  const torso: Ring[] = [
    [-0.1, hem * 1.03, low * 1.08 + out * 0.4, out * 0.4], [0.02, hem * 1.0, low * 1.02 + out * 0.6, out * 0.6], [0.18, mix(hem, waist, 0.7), low * 0.96 + out, out],
    [0.36, waist, D * 0.86 + out, out], [0.58, mix(waist, S, 0.7), D * 0.97 + out * 0.5, out * 0.5], [0.78, S * 1.02, D], [0.88, S * 1.0, D * 0.92], [0.945, S * 0.9, D * 0.76], [1, S * 0.5, D * 0.56],
  ];
  const thick = legWidth(body, 1)[0] / 2;
  return { pelvis: [[-0.2, W * 0.8, thick * 0.95], [-0.1, W * 0.98, thick * 1.12, -1], [0.02, W, thick * 1.1, -1], [0.16, W * 0.9, thick]], torso };
}

export function naturalTrunk({ body, bones, ink, outfit, view }: Pen) {
  const [S, T] = [body.shoulders, body.torso];
  const rings = naturalRings(body);
  const chest = new Shell(rings.torso, T, bones.torso.at, bones.torso.turn, view);
  const pelvis = new Shell(rings.pelvis, T, bones.pelvis.at, bones.pelvis.turn, view);
  const round = smooth(pelvis.outline.filter((_, i) => i % 2 === 0), true);

  const cap = (name: "left" | "right", side: number) => {
    const [s, e] = bones[name].points;
    return taper(beads(upTo(OPEN + 0.06, armOf(body, outfit, side).upper), s, e, view), INK, ink);
  };
  return {
    chest, pelvis,
    /** Ink around the shoulders, for the arms that come later. */
    caps: (drawn: Drawn) => SIDES.filter(([name]) => !drawn.has(`${name}Upper`)).map(([name, side]) => cap(name, side)).join(""),
    /** Over the shirt: an arm that was there before runs into it, if its shoulder can be seen. */
    joins: (drawn: Drawn) => SIDES.filter(([name]) => drawn.has(`${name}Upper`) && chest.hides(bones[name].points[0]) < 0.45).map(([name, side]) => {
      const { upper } = armOf(body, outfit, side);
      const s = bones[name].points[0];
      const to = chest.at(side * 90, 0.84, -S * 0.4);
      return taper([[view.dot(s), inside(ink, upper[0][1])], [view.dot(to), inside(ink, upper[0][1]) * 0.8]], outfit.top.color);
    }).join(""),
    // Under the shirt it is dark.
    hips: () => fill(round, view.lamp?.tone(outfit.bottom.color) ?? outfit.bottom.color),
    hipsInk: () => stroke(round, ink, INK),
    cap,
  };
}

export function naturalLimbs(pen: Pen, trunk: ReturnType<typeof naturalTrunk>): Part[] {
  return SIDES.flatMap(([name, side]) => [...armParts(pen, trunk, name, bonesOf(pen.bones, name), side), legPart(pen, trunk, name, name === "left" ? pen.bones.leftLeg : pen.bones.rightLeg, side)]);
}
const bonesOf = (bones: Bones, name: "left" | "right") => bones[name];

function armParts({ body, ink, k, outfit, skin, view }: Pen, trunk: ReturnType<typeof naturalTrunk>, name: "left" | "right", a: ArmBones, side: number): Part[] {
  const { top } = outfit;
  const [s, e, w] = a.points;
  const { upper, fore } = armOf(body, outfit, side);
  const sleeve = sleeveOf(top);
  const isShort = sleeve < 1;
  const foreColor = isShort ? skin : top.color;
  const [ds, de, dw] = [s, e, w].map(view.dot) as [Dot, Dot, Dot];
  const stripe = (a0: Vec, b0: Vec, wide: number, end: number) => {
    if (top.cut !== "sport") return "";
    const o = unit(cross(unit(sub(b0, a0)), a.hinge));
    return dot(o, view.near) * side < -0.15 ? "" : stroke(line([view.dot(add(a0, mul(o, side * wide * 0.4))), view.dot(add(b0, mul(o, side * end * 0.4)))]), 2.6 * k, top.accent!);
  };
  const hand = drawHand(a, body, skin, ink, view);
  const tip = add(w, mul(a.fingers, HAND * body.hand * 0.6));
  return [{
    bones: between(s, e), dots: segment(ds, de), flesh: [{ points: [s, e], r: upper[1][1] / 2 }], id: `${name}Upper`, outline: tube(ds, de, upper[0][1], upper[2][1]),
    svg: (drawn) => {
      // Whoever comes second goes on into the other at the elbow.
      const isOver = drawn.has(`${name}Fore`);
      let out = (drawn.has("torso") ? "" : trunk.cap(name, side)) + taper(beads(from(OPEN, upper), s, e, view), INK, ink, { start: true });
      const own = [upper, s, e, view, isShort ? skin : top.color, ink] as const;
      out += flesh(...own);
      if (isOver) out += flesh(upTo(OPEN, fore), e, w, view, foreColor, ink, {}, "end") + dark(...own);
      if (!isShort) return out + stripe(s, e, upper[0][1], upper[2][1]);
      const [hem, more] = [mixVec(s, e, sleeve), 3];
      const cloth = [[0, upper[0][1]], [1, upper[1][1] + more]] as const;
      return out + taper(beads(from(OPEN / sleeve, cloth), s, hem, view), INK, ink, { end: true, start: true }) + flesh(upTo(1 - (ink * 0.8) / (body.upperArm * sleeve), cloth), s, hem, view, top.color, ink, { end: true });
    },
  }, {
    bones: [...between(e, w), tip], dots: [...segment(de, dw), view.dot(tip)], flesh: [{ points: [mixVec(e, w, 0.5), w, tip], r: fore[1][1] / 2 }], id: `${name}Fore`,
    outline: hull([...tube(de, dw, fore[1][1]), ...hand.dots]),
    svg: (drawn) => {
      const isOver = drawn.has(`${name}Upper`);
      const long = Math.max(6, len(sub(w, e)));
      const joint = isOver ? flesh(from(1 - OPEN, upper), s, e, view, foreColor, ink, {}, "start") : "";
      const shape = taper(beads(fore, e, w, view), INK, ink);
      const skinned = flesh(fore, e, w, view, foreColor, ink) + joint + (joint && dark(fore, e, w, view, foreColor, ink));
      if (isShort) return hand.outline + shape + skinned + hand.fill;
      // The cuff is over the hand.
      const cuff = 1 - 3 / long;
      const sleeved = [upTo(top.cut === "suit" ? cuff - 4 / long : cuff, fore), e, w, view, foreColor, ink, { end: true }] as const;
      return hand.outline + hand.fill + taper(beads(fore, e, w, view), INK, ink, { end: true }) +
        (top.cut === "suit" ? flesh(upTo(cuff, fore), e, w, view, top.inner!, ink, { end: true }) : "") +
        flesh(...sleeved) + joint + (joint && dark(...sleeved)) + stripe(e, w, fore[0][1], fore[2][1]);
    },
  }];
}

function legPart({ body, ink, k, outfit, skin, view }: Pen, trunk: ReturnType<typeof naturalTrunk>, name: "left" | "right", l: LegBones, side: number): Part {
  const { bottom, shoes } = outfit;
  const [h, n, f] = l.points;
  const [w1, w2] = legWidth(body, side);
  const { thigh, shin } = legOf(body, outfit, side);
  const [dh, dn, df] = [h, n, f].map(view.dot) as [Dot, Dot, Dot];
  const isShort = bottom.cut === "short";
  const color = isShort ? skin : bottom.color;
  const shoe = shoeDots(l, body, w2 * 0.7).map(view.dot);
  const sole = shoeDots(l, body, w2 * 0.7, true).map(view.dot);
  // The trousers end above the shoe.
  const cuff = 1 - Math.min(0.5, (3.5 * body.foot) / len(sub(f, n)));
  const thighs = (isOver: boolean, isOut: boolean) => {
    // Before the shirt it comes out from under the hem, with a line across.
    const root = isOut ? 0.24 : 0;
    const flat = { start: isOut };
    const own = [isOut ? from(root, thigh) : thigh, h, n, view, color, ink, flat] as const;
    let out = taper(beads(isOut ? from(root - ink / body.thigh, thigh) : from(OPEN * 0.6, thigh), h, n, view), INK, ink, { start: true }) + flesh(...own);
    if (isOver) out += flesh(upTo(OPEN, shin), n, f, view, color, ink, {}, "end") + dark(...own);
    if (isShort) {
      const cloth = [[0, w1 * 1.04], [1, w1 * 0.98 + 3]] as const;
      const hem = mixVec(h, n, 0.62);
      const [start, end] = [root / 0.62, 1 - (ink * 0.8) / (body.thigh * 0.62)];
      out += taper(beads(from(isOut ? start - ink / (body.thigh * 0.62) : OPEN, cloth), h, hem, view), INK, ink, { end: true, start: true }) + flesh(isOut ? from(start, upTo(end, cloth)) : upTo(end, cloth), h, hem, view, bottom.color, ink, { end: true, ...flat });
    }
    return out;
  };
  const shins = (isOver: boolean) => {
    const own = [isShort ? shin : upTo(cuff - (ink * 0.5) / body.shin, shin), n, f, view, color, ink, { end: !isShort }] as const;
    return taper(beads(isShort ? shin : upTo(cuff, shin), n, f, view), INK, ink, { end: !isShort }) + flesh(...own) +
      (isOver ? flesh(from(1 - OPEN, thigh), h, n, view, color, ink, {}, "start") + dark(...own) : "");
  };
  return {
    bones: between(h, n).slice(1), dots: segment(dh, dn).slice(1),
    flesh: [{ points: [h, n], r: w1 / 2 }, { points: [mixVec(n, f, 0.25), f, add(f, mul(l.toes, 14 * body.foot))], r: w2 / 2 }],
    id: `${name}Leg`, outline: hull([...tube(dh, dn, w1, thigh[2][1]), ...tube(dn, df, w2), ...shoe]),
    svg: (drawn) => {
      const lower = inked(smooth(hull([...shoe, ...sole]), true), shoes.sole, INK, ink * 0.9) + fill(smooth(hull(shoe), true), shoes.color) + (view.lamp?.veil(hull([...shoe, ...sole])) ?? "");
      const isToward = dot(l.toes, view.near) > -0.2;
      // The shin is over the thigh when it is nearer.
      const isShinOver = df[2] >= dh[2] - 6;
      let out = drawn.has("leftLeg") || drawn.has("rightLeg") || drawn.has("pelvis") ? "" : trunk.hipsInk();
      if (!isToward) out += lower;
      const isOut = drawn.has("torso");
      out += isShinOver ? thighs(false, isOut) + shins(true) : shins(false) + thighs(true, isOut);
      if (bottom.stripe) {
        const o = mul(unit(cross(unit(sub(n, h)), l.hinge)), -side * 0.4);
        if (dot(o, view.near) > -0.05) out += stroke(line(([[h, w1], [n, thigh[2][1]], [mixVec(n, f, 0.92), w2 * 0.9]] as const).map(([v, w]) => view.dot(add(v, mul(o, w))))), 2.8 * k, bottom.stripe);
      }
      return isToward ? out + lower : out;
    },
  };
}
