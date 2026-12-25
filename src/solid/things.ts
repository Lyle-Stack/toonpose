import type { Body } from "../core/body";
import { tallOf } from "../core/body";
import type { Quat, Vec } from "../core/math";
import { RAD, add, back, combine, cross, dot, fromAxes, mul, rotate, sub, turn, unit } from "../core/math";
import type { Placed } from "../core/props";
import type { Kit, Marks, Side } from "../draw/kit";
import { RED } from "../draw/kit";
import { INK } from "../draw/outfit";
import { THINGS } from "../draw/props";
import type { Piece, Shape } from "./figure";
import { ONE, ball as knob, ballShape, pipeShape, stick } from "./figure";
import type { Mesh } from "./mesh";
import { blend, facing, inkOf, insideOut, loft, sphere, thread } from "./mesh";

const r1 = (v: number) => Math.round(v * 10) / 10;
const keyOf = (points: readonly Vec[]) => points.map((p) => p.map(r1).join()).join(" ");
const CUBE: readonly Vec[] = Array.from({ length: 8 }, (_, i) => [i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5]);
/** Left, right, top, bottom, front, back. */
const FACES = [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]] as const;
const cube = (color: string, colors: Record<number, string> = {}): Mesh[] => {
  const by = new Map<string, number[][]>();
  FACES.forEach((f, i) => { const c = colors[i] ?? color; by.set(c, [...(by.get(c) ?? []), [...f]]); });
  return [...by].map(([c, faces]) => ({ color: c, faces, isFlat: true, points: CUBE }));
};
const circle = (r: number, y: number, sides: number): Vec[] => Array.from({ length: sides }, (_, i) => [Math.cos((i / sides) * 2 * Math.PI) * r, y, Math.sin((i / sides) * 2 * Math.PI) * r]);

/** Everything around the figure, out of the same plans that it is drawn from. */
export const thingPieces = (props: readonly Placed[], body: Body, ink: number): Piece[] => props.flatMap((prop, n) => {
  // A model cannot be half there.
  if ((prop.seen ?? 1) < 0.5) return [];
  const out: Piece[] = [];
  THINGS[prop.is](solidKit(prop, n, body, ink, out));
  return out;
});

function solidKit(prop: Placed, n: number, body: Body, ink: number, out: Piece[]): Kit {
  const put = (v: Vec): Vec => add(prop.at, rotate(prop.turn, v));
  const own = (v: Vec): Vec => rotate(back(prop.turn), sub(v, prop.at));
  const id = (name: string) => `${prop.is} ${n + 1} ${name}`;
  const k = Math.max(0.8, body.torso / 100);
  const line = ink * 0.45;
  /** Stiff, with its points where the thing itself has them. */
  const stiff = (name: string, key: string, make: () => Mesh[], turned = prop.turn, at = prop.at) => void out.push({ at, id: id(name), shape: { key: `${key} ${ink}`, make }, size: ONE, turn: turned });
  const threads = (lines: readonly (readonly Vec[])[], width: number, color: string) => () => lines.map((l) => thread(l, width, color, { sides: 6 }));

  const box: Kit["box"] = (name, lo, hi, color, lean = 0, more = {}) => {
    const tilt = turn([1, 0, 0], lean);
    const hinge: Vec = [0, lo[1], lo[2]];
    const middle = mul(add(lo, hi), 0.5);
    const at = put(add(hinge, rotate(tilt, sub(middle, hinge))));
    const size = sub(hi, lo);
    const turned = combine(prop.turn, tilt);
    out.push({ at, id: id(name), shape: { key: `cube ${color} ${JSON.stringify(more.colors ?? {})}`, make: () => cube(color, more.colors) }, size, turn: turned });
    if (ink) out.push({ at, id: `${id(name)} ink`, shape: { key: "cube ink", make: () => cube(INK).map(insideOut) }, size: add(size, [line * 2, line * 2, line * 2]), turn: turned });
    (more.marks ?? []).forEach((m: Marks, i) => {
      const all = m.lines.map((l) => [...l]);
      stiff(`${name} print ${i + 1}`, `print ${all.map(keyOf).join("|")} ${m.width} ${m.color}`, threads(all, (m.width ?? 1.6) * k * 0.8, m.color ?? blend(color, INK, 0.55)));
    });
  };
  const drum: Kit["drum"] = (name, a, b, r0, r1_, color, more = {}) => {
    const sides = Math.max(20, more.sides ?? 16);
    const by = (from: number, to: number) => (rings: readonly [number, number][], c: string): Mesh => loft(rings.map(([y, r]) => circle(r ? to / from : 1, y, sides)), c, true);
    const ends = more.ends ?? [];
    const share = r1(r1_ / r0 * 10) / 10;
    const shape: Shape = { key: `drum ${share} ${sides} ${color} ${ends}`, make: () => [
      by(1, share)([[0, 0], [1, 1]], color),
      ...([[0, 1, ends[0]], [1, share, ends[1]]] as const).map(([y, r, c]) => facing({ color: c ?? color, faces: [circle(r, y, sides).map((_, i) => i)], isFlat: true, points: circle(r, y, sides) }, [0, y ? 1 : -1, 0])),
    ] };
    const [from, to] = [put(a), put(b)];
    const main = stick(id(name), from, to, shape);
    out.push({ ...main, size: [r0, main.size[1], r0] });
    if (!ink) return;
    const along = unit(sub(to, from));
    const [i0, i1] = [r0 + line, r1_ + line];
    const s = r1((i1 / i0) * 10) / 10;
    const edge = stick(`${id(name)} ink`, sub(from, mul(along, line)), add(to, mul(along, line)), { key: `drum ink ${s} ${sides}`, make: () => [insideOut(loft([circle(1, 0, sides), circle(s, 1, sides)], INK))] });
    out.push({ ...edge, size: [i0, edge.size[1], i0] });
  };
  const rod: Kit["rod"] = (name, points, width, color, end = width) => {
    // The drawing has its ink outside, a limb has half of it inside.
    const all = points.map(put);
    const [w0, w1] = [width + line, end + line];
    all.forEach((v, i) => {
      if (i) out.push(stick(`${id(name)} ${i}`, all[i - 1]!, v, pipeShape([[0, i === 1 ? w0 : w1], [1, w1]], color, line)));
      out.push(knob(`${id(name)} end ${i}`, v, ballShape(i ? w1 : w0, color, line)));
    });
  };
  const inked = (mesh: Mesh): Mesh[] => (ink ? [mesh, inkOf(mesh, line)] : [mesh]);
  const ring: Kit["ring"] = (name, middle, u, w, r, width, color) => {
    const out_ = unit(cross(w, u));
    const x = unit(u);
    stiff(name, `ring ${r1(r)} ${r1(width)} ${color}`, () => inked(thread(circle(r, 0, 40), width, color, { isClosed: true })), combine(prop.turn, fromAxes(x, out_, cross(x, out_))), put(middle));
  };
  /** Its own axes from three of its corners, for what turns by itself. */
  const frameOf = (corners: readonly Vec[]): { at: Vec; turned: Quat; local: Vec[] } => {
    const [a, b, c] = corners as [Vec, Vec, Vec];
    const x = unit(sub(b, a));
    const z = unit(cross(x, sub(c, a)));
    const turned = fromAxes(x, cross(z, x), z);
    return { at: a, local: corners.map((v) => rotate(back(turned), sub(v, a))), turned };
  };
  const solid: Kit["solid"] = (name, corners, faces, color, more = {}) => {
    const { at, local, turned } = frameOf(corners);
    stiff(name, `solid ${keyOf(local)} ${color}`, () => {
      const middle = mul(local.reduce(add), 1 / local.length);
      const sides = faces.map((f: Side) => {
        const [a, b, c] = f.own.map((i) => local[i]!) as [Vec, Vec, Vec];
        return dot(cross(sub(b, a), sub(c, b)), sub(a, middle)) < 0 ? [...f.own].reverse() : [...f.own];
      });
      return inked({ color, faces: sides, isFlat: !more.isRound, points: local });
    }, turned, at);
  };
  const flat: Kit["flat"] = (name, points, color, more = {}) => {
    const { at, local, turned } = frameOf(points.map(put));
    const width = more.width ?? 3 * k;
    stiff(name, `flat ${keyOf(local)} ${r1(width)} ${color}`, () => inked(thread(local, width, color, { isClosed: true })), turned, at);
    (more.lines ?? []).forEach((l, i) => rodThin(`${name} line ${i + 1}`, l));
  };
  const rodThin = (name: string, l: readonly Vec[]) => void out.push(stick(id(name), put(l[0]!), put(l.at(-1)!), pipeShape([[0, 1.6 * k], [1, 1.6 * k]], blend("#ffffff", INK, 0.5), 0)));
  const ball: Kit["ball"] = (r, color, marks) => {
    const lines = marks.seams ?? [];
    const spots = marks.spots ?? [];
    stiff("ball", `ball ${prop.is} ${r1(r)} ${color}`, () => [
      ...inked(sphere(r - line / 2, color, 24)),
      ...lines.map((c) => thread(c.map((v) => mul(unit(v), r - line / 2)), 2 * k, blend(color, marks.color ?? INK, 0.8), { sides: 6 })),
      ...spots.map((v): Mesh => {
        const u = unit(cross(v, Math.abs(v[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
        const w = cross(v, u);
        const s = marks.size ?? 0.3;
        const rim = Array.from({ length: 12 }, (_, i) => (i / 6) * Math.PI);
        // A small dome, so that the ball does not come through its middle.
        const at = (a: number, size: number) => mul(unit(add(v, add(mul(u, Math.cos(a) * size), mul(w, Math.sin(a) * size)))), r - line / 2 + 0.5);
        const points = [...rim.map((a) => at(a, s)), ...rim.map((a) => at(a, s / 2)), at(0, 0)];
        const faces = rim.flatMap((_, i) => { const j = (i + 1) % 12; return [[i, j, j + 12, i + 12], [i + 12, j + 12, 24]]; });
        return facing({ color: marks.color ?? INK, faces, points }, v);
      }),
    ], combine(prop.turn, turn([1, 0, 0], prop.rolled)));
  };
  const basket: Kit["basket"] = (high, r, deep) => stiff("ring", `basket ${r1(r)} ${r1(deep)}`, () => {
    const at = (deg: number, size: number, y: number): Vec => [Math.sin(deg * RAD) * r * size, y, Math.cos(deg * RAD) * r * size];
    const net = Array.from({ length: 8 }, (_, i) => i * 45).flatMap((a) => [[at(a, 1, 0), at(a + 45, 0.62, -deep)], [at(a, 1, 0), at(a - 45, 0.62, -deep)]]);
    return [...inked(thread(circle(r, 0, 32), 5 * k, RED, { isClosed: true })), ...threads(net, 1.8 * k, blend("#ffffff", INK, 0.45))()];
  }, prop.turn, put([0, high, 0]));
  const pit: Kit["pit"] = (x, z, grains) => {
    box("sand", [-x, -2 * k, -z], [x, 0, z], "#ead6a4");
    stiff("grains", `grains ${r1(x)} ${r1(z)}`, () => grains.map(([a, b]) => { const s = sphere(1.5 * k, "#c9ae72", 6); return { ...s, points: s.points.map((p) => add([p[0], p[1] * 0.4, p[2]], [a, 0, b])) }; }));
    return "";
  };
  return { ball, basket, body, box, drum, flat, ink, k, own, pit, prop, put, ring, rod, solid, tall: tallOf(body) };
}
