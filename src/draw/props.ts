import type { Body } from "../core/body";
import type { Vec } from "../core/math";
import { RAD, add, cross, dot, len, mul, rotate, sub, unit } from "../core/math";
import type { Placed } from "../core/props";
import { RUNG, STAIR, ballSize } from "../core/props";
import type { Kit } from "./kit";
import { BLUE, DARK, GREY, RED, WHITE, WOOD, YELLOW, kitOf } from "./kit";
import { INK } from "./outfit";
import type { Part } from "./part";
import type { View } from "./view";
import { hull, inked, line, stroke } from "./view";

/** What is flat on the ground, under everything, and the parts of the others. */
export function propParts(props: readonly Placed[], body: Body, view: View, ink: number): { floor: string; parts: Part[] } {
  const parts: Part[] = [];
  const floor = props.map((prop, n) => {
    const { seen = 1 } = prop;
    const from = parts.length;
    const flat = THINGS[prop.is](kitOf(prop, n, body, view, ink, parts)) ?? "";
    if (seen >= 1) return flat;
    const faded = (svg: string) => svg && `<g opacity="${seen.toFixed(2)}">${svg}</g>`;
    for (const part of parts.slice(from)) {
      const { svg } = part;
      part.svg = (drawn) => faded(svg(drawn));
      part.seen = seen;
    }
    return faded(flat);
  }).join("");
  return { floor, parts };
}

/** Four legs under something. */
const legs = ({ box }: Kit, x: number, z0: number, z1: number, top: number, w: number, color: string) => {
  for (const [i, sx, z] of [[0, -1, z0], [1, 1, z0], [2, -1, z1], [3, 1, z1]] as const) box(`leg${i}`, [sx * x - w, 0, z - w], [sx * x + w, top, z + w], color);
};
const reach = (body: Body) => body.depth + body.belly;
const arms = (body: Body) => body.upperArm + body.foreArm;
const leg = (body: Body) => body.thigh + body.shin;
/** Lines of text on a sheet that looks along z, or along x. */
const text = (w: number, h: number, at: number, along: "x" | "z", rows = 5): Vec[][] => Array.from({ length: rows }, (_, i) => {
  const y = h * (0.7 - (1.4 * i) / (rows - 1));
  return [-w * 0.7, i === rows - 1 ? w * 0.1 : w * 0.7].map((v): Vec => (along === "z" ? [v, y, at] : [at, y, v]));
});
const ICO = [[0, 1, 1.618], [0, 1, -1.618], [0, -1, 1.618], [0, -1, -1.618], [1, 1.618, 0], [1, -1.618, 0], [-1, 1.618, 0], [-1, -1.618, 0], [1.618, 0, 1], [1.618, 0, -1], [-1.618, 0, 1], [-1.618, 0, -1]].map((v) => unit(v as unknown as Vec));

/** How each thing is made. What it gives back is flat on the ground. In a hand: x is where the palm looks, y goes up through the fist. */
const THINGS: Record<Placed["is"], (kit: Kit) => string | void> = {
  // ── to sit and to work at ──
  chair(kit) {
    const { body, box, k, prop: { high, size } } = kit;
    const x = Math.max(body.hips * 1.2, body.thigh * 0.35) * size;
    const [behind, front, t] = [-body.depth * 1.35, Math.max(body.thigh * 0.62, body.depth), 3 * k];
    box("seat", [-x, high - 2 * t, behind], [x, high, front], WOOD);
    box("back", [-x, high + body.torso * 0.16, behind - 2 * t], [x, high + body.torso * 0.84, behind], WOOD);
    for (const s of [-1, 1]) box(`post${s}`, [s * x * 0.8 - t * 0.7, high - t, behind - 1.7 * t], [s * x * 0.8 + t * 0.7, high + body.torso * 0.2, behind - 0.3 * t], DARK);
    legs(kit, x - t, behind + t, front - t, high - 2 * t, t * 0.8, DARK);
  },
  desk(kit) {
    const { body, box, k, prop: { high, size } } = kit;
    const [x, z0, z1, t] = [body.shoulders * 2.4 * size, reach(body) + 5 * k, reach(body) + arms(body) * 1.15 + 10 * k, 3 * k];
    box("top", [-x, high - 2 * t, z0], [x, high, z1], WOOD);
    legs(kit, x - 2.5 * t, z0 + 2.5 * t, z1 - 2.5 * t, high - 2 * t, t, DARK);
  },
  laptop({ body, box, k, prop: { high, size } }) {
    const S = body.shoulders;
    const [x, z, d] = [S * 0.8 * size, reach(body) + arms(body) * 0.5, S * 0.42 * size];
    box("keys", [-x, high, z - d], [x, high + 2.5 * k, z + d], GREY);
    box("screen", [-x, high + 2.5 * k, z + d], [x, high + 2.5 * k + S * 1.05 * size, z + d + 2.5 * k], GREY, 14);
  },
  mouse({ body: { hand }, box }) {
    box("body", [-5 * hand, -5 * hand, -8 * hand], [5 * hand, 1 * hand, 8 * hand], WHITE);
  },
  board({ box, k, tall, prop: { size } }) {
    const [w, t] = [tall * 0.3 * size, 2 * k];
    for (const s of [-1, 1]) box(`post${s}`, [s * w * 0.8 - t, 0, t], [s * w * 0.8 + t, tall * 0.5, t * 3], DARK);
    const [low, high] = [tall * 0.42, tall * (0.42 + 0.44 * size)];
    const at = (x: number, y: number): Vec => [x * w, low + (high - low) * y, t];
    const bars = [[-0.7, 0.35], [-0.45, 0.5], [-0.2, 0.42], [0.05, 0.7]].flatMap(([x, y]) => [[at(x!, 0.2), at(x!, y!)]]);
    box("board", [-w, low, -t], [w, high, t], WHITE, 0, {
      marks: [
        { color: BLUE, face: 4, lines: bars, width: 6 }, { face: 4, lines: [[at(-0.85, 0.18), at(0.25, 0.18)], [at(0.4, 0.75), at(0.8, 0.75)], [at(0.4, 0.58), at(0.8, 0.58)], [at(0.4, 0.41), at(0.65, 0.41)]], width: 2.4 },
        { color: RED, face: 4, lines: [[at(-0.75, 0.5), at(-0.45, 0.66), at(-0.2, 0.6), at(0.1, 0.88)]], width: 3 },
      ],
    });
  },
  // ── that stands around ──
  door({ body, box, k, own, prop, put, rod, solid, tall }) {
    const [w, h, t] = [Math.max(body.head.width * 0.62, body.shoulders * 1.5), tall * 1.12, 2.5 * k];
    for (const s of [-1, 1]) box(`post${s}`, [s * (w + 2 * t) - 2 * t, 0, -2 * t], [s * (w + 2 * t) + 2 * t, h, 2 * t], DARK);
    box("lintel", [-w - 4 * t, h, -2 * t], [w + 4 * t, h + 4 * t, 2 * t], DARK);
    // It hangs at the figure's left and opens away from it.
    const a = (prop.rolled * Math.PI) / 180;
    const at = (far: number, y: number, z: number): Vec => put([w - Math.cos(a) * far - Math.sin(a) * z, y, Math.sin(a) * far - Math.cos(a) * z]);
    const corners = Array.from({ length: 8 }, (_, i) => at(i & 1 ? 2 * w : 0, i & 2 ? h : 0, i & 4 ? t : -t));
    solid("leaf", corners, [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]].map((own) => ({ own })), WOOD);
    for (const s of [-1, 1]) rod(`knob${s}`, [own(at(2 * w * 0.86, tall * 0.4, s * t)), own(at(2 * w * 0.86, tall * 0.4, s * 4 * t))], 6 * k, YELLOW);
  },
  wall({ box, k, tall, prop: { size } }) {
    box("wall", [-tall * 0.42 * size, 0, 0], [tall * 0.42 * size, tall * 1.3 * size, 8 * k], "#e3d3bb");
  },
  block({ body, box, prop: { high, on, size } }) {
    const w = Math.max(body.shoulders * 1.5, leg(body) * 0.45) * size;
    // Before the hands, or under the feet.
    box("block", [-w, 0, on ? 0 : -w], [w, high, on ? 2 * w : w], WOOD);
  },
  stairs({ body, box, prop: { at, size } }) {
    const [rise, run] = STAIR.map((v) => v * leg(body)) as [number, number];
    const w = body.shoulders * 1.7 * size;
    // Only the ones around it: there is no end to them.
    const now = Math.round(-at[2] / run);
    const base = Math.max(0, now - 2) * rise;
    for (let i = Math.max(1, now - 1); i <= now + 5; i += 1) box(`step${i}`, [-w, base, (i - 0.5) * run], [w, i * rise, (i + 0.5) * run], i % 2 ? "#cfc6b4" : "#d9d1c1");
  },
  hurdle({ body, box, k, prop: { size } }) {
    const [w, h, t] = [body.shoulders * 1.5 * size, leg(body) * 0.62 * size, 2.2 * k];
    for (const s of [-1, 1]) {
      box(`foot${s}`, [s * w - t, 0, -h * 0.5], [s * w + t, 2 * t, t], DARK);
      box(`post${s}`, [s * w - t, 2 * t, -t], [s * w + t, h - 4 * t, t], DARK);
    }
    box("top", [-w - 2 * t, h - 5 * t, -t], [w + 2 * t, h, t], WHITE, 0, { marks: [4, 5].map((face) => ({ color: RED, face, lines: [[[-w * 0.5, h - 2.5 * t, face === 4 ? t : -t], [w * 0.5, h - 2.5 * t, face === 4 ? t : -t]]], width: 5 })) });
  },
  bar({ k, rod, tall, prop: { high, size } }) {
    const w = tall * 0.42 * size;
    for (const s of [-1, 1]) rod(`post${s}`, [[s * w, 0, 0], [s * w, high + 6 * k, 0]], 7 * k, DARK);
    rod("bar", [[-w, high, 0], [w, high, 0]], 5.5 * k, GREY);
  },
  ladder({ body, k, rod, tall, prop: { at } }) {
    const [w, step] = [body.shoulders * 0.95, RUNG * leg(body)];
    const [low, high] = [Math.max(0, -at[1] - tall * 0.35), -at[1] + tall * 1.45];
    for (let i = Math.ceil((low + step * 0.3) / step); i * step < high; i += 1) rod(`rung${i}`, [[-w, i * step, 0], [w, i * step, 0]], 4.5 * k, WOOD);
    for (const s of [-1, 1]) rod(`rail${s}`, [[s * w, low, 0], [s * w, high, 0]], 6.5 * k, WOOD);
  },
  trampoline({ body, drum, rod, k, prop: { size } }) {
    const [r, h] = [Math.max(body.shoulders * 2.2, leg(body) * 0.6) * size, leg(body) * 0.35];
    for (const a of [45, 135, 225, 315].map((d) => (d * Math.PI) / 180)) rod(`leg${a.toFixed(1)}`, [[Math.sin(a) * r * 0.85, 0, Math.cos(a) * r * 0.85], [Math.sin(a) * r * 0.85, h - 4 * k, Math.cos(a) * r * 0.85]], 4 * k, DARK);
    drum("mat", [0, h - 6 * k, 0], [0, h, 0], r, r, BLUE, { ends: [undefined, DARK], sides: 24 });
  },
  sandpit({ ink, k, put, tall, view, prop: { size } }) {
    const [x, z] = [tall * 0.4 * size, tall * 0.75 * size];
    const flat = ([a, b]: readonly [number, number]) => view.dot(put([a, 0, b]));
    const edge = [[-x, -z], [x, -z], [x, z], [-x, z]] as const;
    // The same grains every time.
    const grains = Array.from({ length: 60 }, (_, i) => flat([(((i * 0.618) % 1) * 2 - 1) * x * 0.94, (((i * 0.381 + 0.13 * (i % 7)) % 1) * 2 - 1) * z * 0.94]));
    return inked(`${line(edge.map(flat))}Z`, "#ead6a4", INK, ink * 0.5) + stroke(grains.map((g) => `${line([g])}h.01`).join(""), 3 * k, "#c9ae72");
  },
  // ── sport ──
  hoop: (kit) => hoop(kit),
  basketball: (kit) => kit.ball(round(kit), "#e08a3c", { seams: seams(round(kit) - kit.ink * 0.4) }),
  football: (kit) => kit.ball(round(kit), WHITE, { spots: ICO }),
  volleyball: (kit) => kit.ball(round(kit), "#f6ecc9", { color: BLUE, seams: seams(round(kit) - kit.ink * 0.4) }),
  baseball: (kit) => kit.ball(round(kit), WHITE, { color: RED, seams: seams(round(kit) - kit.ink * 0.4).slice(2) }),
  tennisBall: (kit) => kit.ball(round(kit), "#cfdc5a", { color: "#ffffff", seams: seams(round(kit) - kit.ink * 0.4).slice(2) }),
  bowlingBall: (kit) => kit.ball(round(kit), "#4a5f8f", { size: 0.13, spots: [[0.2, 0.95, 0.2], [-0.2, 0.95, 0.2], [0, 0.95, -0.25]].map((v) => unit(v as unknown as Vec)) }),
  bat({ body, k, rod }) {
    const L = body.shoulders * 2.1;
    rod("bat", [[0, L, 0], [0, -9 * body.hand, 0]], 11 * k, WOOD, 5 * k);
  },
  racket({ body, flat, k, rod }) {
    const S = body.shoulders;
    const [from, r] = [S * 0.75, S * 0.52];
    const at = (a: number, b: number): Vec => [0, from + r * 1.25 + a * r * 1.25, b * r];
    const strings = [-0.6, -0.3, 0, 0.3, 0.6].flatMap((v) => { const w = Math.sqrt(1 - v * v); return [[at(v, -w), at(v, w)], [at(-w, v), at(w, v)]]; });
    rod("grip", [[0, -8 * body.hand, 0], [0, from, 0]], 5.5 * k, DARK);
    flat("head", Array.from({ length: 20 }, (_, i) => at(Math.cos((i / 10) * Math.PI), Math.sin((i / 10) * Math.PI))), RED, { fill: 0.35, lines: strings, width: 5 * k });
  },
  golfClub({ body, box, k, rod }) {
    const L = body.torso * 0.62 + leg(body) * 0.55;
    rod("shaft", [[0, -10 * body.hand, 0], [0, L, 0]], 3.4 * k, GREY);
    box("head", [-2.5 * k, L - 3 * k, -4 * k], [2.5 * k, L + 5 * k, 14 * k], DARK);
  },
  dumbbell({ body: { hand }, drum, rod }) {
    rod("bar", [[0, -9 * hand, 0], [0, 9 * hand, 0]], 4.5 * hand, GREY);
    for (const s of [-1, 1]) drum(`plate${s}`, [0, s * 8 * hand, 0], [0, s * 15 * hand, 0], 8.5 * hand, 8.5 * hand, DARK);
  },
  barbell({ body, drum, k, rod, prop: { hands } }) {
    const half = len(sub(...hands)) / 2 + body.shoulders * 0.9;
    const r = Math.min(leg(body) * 0.2, body.shoulders);
    rod("bar", [[-half - 12 * k, 0, 0], [half + 12 * k, 0, 0]], 4.5 * k, GREY);
    for (const s of [-1, 1]) drum(`plate${s}`, [s * half, 0, 0], [s * (half + 8 * k), 0, 0], r, r, DARK, { sides: 24 });
  },
  hulaHoop({ body, k, ring, prop: { high, rolled } }) {
    const [r, a] = [body.shoulders * 2.3, (rolled * Math.PI) / 180];
    const inside = Math.max(body.hips, body.waist);
    // Its inner side rolls around the waist, and it hangs lower on the other side.
    const middle: Vec = [Math.sin(a) * (r - inside), high + body.torso * 0.22, Math.cos(a) * (r - inside) * 0.8];
    ring("hoop", middle, unit([1, -0.12 * Math.sin(a), 0]), unit([0, -0.12 * Math.cos(a), 1]), r, 6 * k, RED);
  },
  rope({ k, own, rod, tall, prop }) {
    if (prop.through) return rod("rope", prop.through.map(own), 4.5 * k, "#c9a66b");
    // Between two hands it goes on to the front. When it stands, it hangs.
    if (!prop.on) return rod("rope", [[0, Math.max(0, -prop.at[1] - tall * 0.3), 0], [0, -prop.at[1] + tall * 1.6, 0]], 6 * k, "#c9a66b");
    rod("rope", [[0, -tall * 0.16, -tall * 0.13], [0, -tall * 0.03, -tall * 0.09], [0, tall * 0.02, tall * 1.4]], 4.5 * k, "#c9a66b");
  },
  jumpRope({ body, k, own, rod, tall, prop }) {
    const [a, b] = prop.hands.map(own) as [Vec, Vec];
    const phase = (prop.rolled * Math.PI) / 180;
    // Under the feet, then up behind, and down before the face.
    const hand = prop.hands[0][1];
    const [up, front] = [Math.cos(phase), Math.sin(phase)];
    const far = up > 0 ? up * (tall * 1.12 - hand) : up * (hand - 2);
    const wide = Math.max(body.shoulders, body.head.width * (up > 0 ? 0.75 : 0.4));
    rod("rope", Array.from({ length: 13 }, (_, i): Vec => {
      const p = i / 12;
      const out = Math.sin(p * Math.PI) ** 0.55;
      return [a[0] + (b[0] - a[0]) * p + Math.cos(p * Math.PI) * out * wide * 0.7, a[1] + (b[1] - a[1]) * p + far * out, a[2] + (b[2] - a[2]) * p + front * out * tall * 0.42];
    }), 3 * k, RED);
  },
  // ── play ──
  sword({ body, k, rod }) {
    const [L, h] = [body.shoulders * 2.6, body.hand];
    rod("grip", [[0, -11 * h, 0], [0, 8 * h, 0]], 5 * k, DARK);
    rod("guard", [[0, 9 * h, -11 * h], [0, 9 * h, 11 * h]], 5 * k, YELLOW);
    rod("blade", [[0, 11 * h, 0], [0, L, 0]], 8 * k, "#dfe5e6", 3 * k);
  },
  bow({ body, k, own, rod, prop }) {
    const L = body.shoulders * 1.9;
    const other = own(prop.hands[1]);
    // It bends away from the hand that pulls.
    const away = unit([-other[0], 0, -other[2]]);
    const at = (y: number, back: number): Vec => add([0, y * L, 0], mul(away, back * L));
    const pulled: Vec = prop.rolled ? other : at(0, -0.36);
    rod("string", [at(0.95, -0.36), pulled, at(-0.95, -0.36)].flatMap((v, i, all) => (i === 1 ? [v] : [v, ...(i === 0 ? [add(mul(v, 0.02), mul(all[1]!, 0.98))] : [])])), 1.6 * k, GREY);
    rod("bow", [-0.95, -0.7, -0.35, 0, 0.35, 0.7, 0.95].map((y) => at(y, -0.4 * y * y)), 5 * k, "#8a5a34");
  },
  arrow({ body, k, rod }) {
    const L = arms(body) * 1.15;
    rod("shaft", [[0, 0, 0], [0, 0, L]], 2.4 * k, WOOD);
    rod("tip", [[0, 0, L], [0, 0, L + 7 * k]], 6 * k, DARK, 1.5 * k);
    rod("feather", [[0, 0, 0], [0, 0, 7 * k]], 5.5 * k, RED);
  },
  gem({ body, k, put, solid, prop: { size } }) {
    const r = Math.max(body.shoulders * 0.42, 11 * k) * size;
    const ring = Array.from({ length: 6 }, (_, i): Vec => [Math.cos((i / 3) * Math.PI) * r, r * 1.5, Math.sin((i / 3) * Math.PI) * r]);
    solid("gem", [[0, 0, 0] as Vec, ...ring, ...ring.map(([x, y, z]): Vec => [x * 0.6, y + r * 0.45, z * 0.6])].map(put), [
      { own: [7, 8, 9, 10, 11, 12] }, ...[0, 1, 2, 3, 4, 5].flatMap((i) => [{ own: [0, 1 + i, 1 + ((i + 1) % 6)] }, { own: [1 + i, 1 + ((i + 1) % 6), 7 + ((i + 1) % 6), 7 + i] }]),
    ], "#5fc3d4");
  },
  parachute({ body, drum, k, rod, tall }) {
    const [r, low] = [tall * 0.62, body.torso * 0.5 + body.neck + body.head.height + tall * 0.3];
    for (const [i, a] of [30, 90, 150, 210, 270, 330].map((d) => (d * Math.PI) / 180).entries()) rod(`line${i}`, [[Math.sign(Math.cos(a)) * body.shoulders * 0.8, body.torso * 0.42, body.depth], [Math.cos(a) * r * 0.97, low, Math.sin(a) * r * 0.97]], 1.8 * k, GREY);
    drum("low", [0, low, 0], [0, low + tall * 0.17, 0], r, r * 0.82, RED, { sides: 20 });
    drum("high", [0, low + tall * 0.17, 0], [0, low + tall * 0.27, 0], r * 0.82, r * 0.36, WHITE, { sides: 20 });
  },
  // ── in a hand ──
  phone({ body: { hand: h }, box, prop: { on } }) {
    // It stands out over the fingers, or the hand would hide it. In the left hand they are the other way.
    const [lo, hi] = on === "left" ? [-23, 5] : [-5, 23];
    box("phone", [-1.2 * h, -6 * h, lo! * h], [1.6 * h, 9 * h, hi! * h], DARK, 0, { colors: { 0: "#9fc4d6" } });
  },
  pen({ body: { hand: h }, rod }) {
    rod("pen", [[11 * h, 2 * h, 0], [-12 * h, 12 * h, 0]], 3.4 * h, BLUE);
  },
  paper({ body, box, k, prop }) {
    const h = body.hand;
    if (prop.on === "hands") {
      const w = between(prop) * 0.5;
      return void box("paper", [-w, -w * 0.9, -0.6 * k], [w, w * 1.7, 0.6 * k], WHITE, 0, { marks: [{ face: 5, lines: text(w, w * 1.2, -0.6 * k, "z").map((l) => l.map(([x, y, z]): Vec => [x, y + w * 0.4, z])) }] });
    }
    box("paper", [-0.6 * h, -4 * h, -10 * h], [0.6 * h, 24 * h, 10 * h], WHITE, 0, { marks: [{ face: 0, lines: text(10 * h, 11 * h, 0.6 * h, "x").map((l) => l.map(([x, y, z]): Vec => [x, y + 10 * h, z])) }] });
  },
  papers({ body, box, prop }) {
    const [w, h] = [Math.max(body.shoulders * 0.7, between(prop) * 0.46), body.torso * 0.3];
    box("papers", [-w, -h * 0.55, -w * 0.45], [w, h, w * 0.75], WHITE, 0, { marks: [4, 0, 1].map((face) => ({ face, lines: [0.0, 0.25, 0.5, 0.75].map((y): Vec[] => (face === 4 ? [[-w, h * y, w * 0.75], [w, h * y, w * 0.75]] : [[face ? -w : w, h * y, -w * 0.45], [face ? -w : w, h * y, w * 0.75]])) })) });
  },
  cup({ body: { hand: h }, drum }) {
    drum("cup", [0, -9 * h, 0], [0, 10 * h, 0], 5.6 * h, 7.4 * h, WHITE, { ends: [undefined, "#8a5a34"] });
    drum("band", [0, -3 * h, 0], [0, 4 * h, 0], 6.4 * h, 7.1 * h, RED);
  },
  box({ body, box, prop }) {
    const [w, h] = [between(prop) * 0.5 - 2, body.torso * 0.24 * prop.size];
    box("box", [-w, -h, -w * 0.8], [w, h * 1.4, w * 0.8], "#cda06a", 0, { marks: [{ color: "#a87a45", face: 2, lines: [[[0, h * 1.4, -w * 0.8], [0, h * 1.4, w * 0.8]]], width: 5 }, { color: "#a87a45", face: 4, lines: [[[0, h * 1.4, w * 0.8], [0, h * 0.7, w * 0.8]]], width: 5 }] });
  },
  bag({ body, box, k, prop: { size } }) {
    const [w, h, d] = [body.shoulders * 0.72 * size, body.torso * 0.36 * size, Math.max(body.depth * 0.75, 10 * k) * size];
    box("bag", [-w, -h, -2 * d], [w, h, 0], BLUE, 0, { marks: [{ face: 5, lines: [[[-w, h * 0.2, -2 * d], [w, h * 0.2, -2 * d]]], width: 3 }] });
    box("pocket", [-w * 0.65, -h * 0.85, -2.5 * d], [w * 0.65, -h * 0.05, -2 * d], "#7ba0cd");
  },
  umbrella({ body, drum, k, rod, tall, prop: { at } }) {
    const top = Math.max(tall * 1.16 - at[1], body.torso);
    const r = Math.max(body.head.width * 0.82, body.shoulders * 2.3);
    rod("stick", [[0, -8 * body.hand, 0], [0, top, 0]], 4 * k, DARK);
    drum("roof", [0, top - r * 0.12, 0], [0, top + r * 0.42, 0], r, r * 0.08, RED, { ends: ["#a8433a"], sides: 16 });
  },
  camera({ body, box, drum, prop }) {
    const w = Math.max(between(prop) * 0.42, 12 * body.hand);
    box("camera", [-w, -w * 0.55, -w * 0.35], [w, w * 0.6, w * 0.35], DARK);
    box("top", [-w * 0.35, w * 0.6, -w * 0.3], [w * 0.35, w * 0.85, w * 0.3], GREY);
    drum("lens", [0, 0, w * 0.35], [0, 0, w * 0.95], w * 0.45, w * 0.45, GREY, { ends: [undefined, "#9fc4d6"] });
  },
  toothbrush({ body: { hand: h }, box, rod }) {
    rod("brush", [[0, -10 * h, 0], [0, 26 * h, 0]], 3.4 * h, BLUE);
    box("hair", [1 * h, 19 * h, -1.8 * h], [5 * h, 27 * h, 1.8 * h], WHITE);
  },
  bowl({ body: { hand: h }, drum }) {
    drum("bowl", [0, 0, 0], [11 * h, 0, 0], 6 * h, 14 * h, RED, { ends: [undefined, "#f0dca0"], sides: 20 });
  },
  chopsticks({ body: { hand: h }, rod, prop: { size } }) {
    for (const s of [0, 1]) rod(`stick${s}`, [[-3 * h, (6 + s * 2) * h, 0], [24 * h * size, (1 + s * 4) * h, 0]], 2.4 * h, "#8a5a34");
  },
  pan({ body, drum, k, rod, prop: { size } }) {
    const [r, h] = [Math.max(body.shoulders * 0.85, 18 * k) * size, body.hand];
    rod("handle", [[0, 0, -8 * h], [0, 0, 15 * h]], 5 * k, DARK);
    drum("pan", [0, -3 * k, 14 * h + r], [0, 7 * k, 14 * h + r], r * 0.8, r, DARK, { ends: [undefined, "#e8c26a"], sides: 20 });
  },
  broom({ body, drum, k, own, rod, put, prop }) {
    const [a, b] = prop.hands.map(own) as [Vec, Vec];
    // From the upper hand through the lower one, down to the floor.
    const [high, low] = put(a)[1] > put(b)[1] ? [a, b] : [b, a];
    const along = unit(sub(low, high));
    const down = put(add(high, along))[1] - put(high)[1];
    const far = down < -0.15 ? (put(high)[1] - 14 * k) / -down : arms(body) * 1.8;
    rod("stick", [add(high, mul(along, -body.shoulders * 0.5)), add(high, mul(along, far))], 4.4 * k, WOOD);
    drum("hair", add(high, mul(along, far - 2 * k)), add(high, mul(along, far + 13 * k)), 6 * k, 14 * k, YELLOW);
  },
  bicycle: (kit) => bicycle(kit),
};

/** How far the hands are apart. */
const between = ({ hands }: Placed) => len(sub(...hands));
const round = ({ body, prop }: Kit) => ballSize(body, prop.is) * prop.size;

function hoop({ body, box, ink, k, id, parts, prop, put, view }: Kit) {
  const { high } = prop;
  const r = ballSize(body);
  const ring = r * 1.7;
  box("board", [-r * 3.6, high - r * 0.5, ring + r * 0.5], [r * 3.6, high + r * 3.6, ring + r * 0.5 + 4 * k], WHITE);
  // The post is far enough behind to land under the ring.
  const post = ring + r * 5.5;
  box("pole", [-r * 0.4, 0, post], [r * 0.4, high + r * 1.6, post + r * 0.8], DARK);
  box("beam", [-r * 0.25, high + r * 0.9, ring + r * 0.5 + 4 * k], [r * 0.25, high + r * 1.4, post], DARK);
  for (const [name, from] of [["ringA", 0], ["ringB", 180]] as const) {
    // Half a ring goes behind the ball and the other half before it.
    const middle = Math.atan2(dot(view.near, rotate(prop.turn, [1, 0, 0])), dot(view.near, rotate(prop.turn, [0, 0, 1]))) / RAD;
    const around = Array.from({ length: 13 }, (_, i) => (middle + from - 90 + i * 15) * RAD);
    const points = around.map((a) => put([Math.sin(a) * ring, high, Math.cos(a) * ring]));
    const low = around.map((a) => put([Math.sin(a) * ring * 0.62, high - r * 2, Math.cos(a) * ring * 0.62]));
    const [dots, lower] = [points.map(view.dot), low.map(view.dot)];
    const net = [0, 3, 6, 9].map((i) => line([dots[i]!, lower[i + 3]!]) + line([dots[i + 3]!, lower[i]!])).join("");
    parts.push({
      bones: points, dots, flesh: [{ points, r: 2 }], id: id(name), outline: hull([...dots, ...lower]),
      svg: () => stroke(net, 1.8 * k, INK, 'opacity=".45"') + stroke(line(dots), 5 * k + ink * 0.6, INK) + stroke(line(dots), 5 * k - ink * 0.3, RED),
    });
  }
}

/** Where the middle of the pedals is under the hips, and how long a crank is, in leg lengths. */
export const PEDALS = { crank: 0.16, front: 0.2, under: 0.76 } as const;
function bicycle({ body, flat, k, own, prop, rod }: Kit) {
  const L = leg(body);
  const { high, hands, rolled } = prop;
  const crank: Vec = [0, high - PEDALS.under * L, PEDALS.front * L];
  const r = crank[1] + PEDALS.crank * L * 0.6;
  const grip = mul(add(own(hands[0]), own(hands[1])), 0.5);
  const back: Vec = [0, r, -r * 1.25];
  const seat: Vec = [0, high - body.legWidth[0] * 0.45, -body.depth * 0.2];
  const head: Vec = [0, grip[1] - 6 * k, grip[2] - 4 * k];
  const front: Vec = [0, r, Math.max(head[2] + r * 0.45, back[2] + r * 2.35)];
  for (const [name, at] of [["back", back], ["front", front]] as const) {
    const on = (a: number): Vec => add(at, [0, Math.cos(a) * r, Math.sin(a) * r]);
    const turned = (rolled * Math.PI) / 180;
    flat(`${name}Wheel`, Array.from({ length: 24 }, (_, i) => on((i / 12) * Math.PI)), DARK, { lines: [0, 1, 2, 3].map((i) => [on(turned + (i / 4) * Math.PI), on(turned + (i / 4 + 1) * Math.PI)]), width: 4.5 * k });
  }
  for (const [i, [a, b]] of ([[back, crank], [back, seat], [crank, seat], [crank, head], [seat, head], [head, front]] as const).entries()) rod(`frame${i}`, [a, b], 5 * k, RED);
  rod("saddle", [add(seat, [0, 0, -7 * k]), add(seat, [0, 0, 7 * k])], 7 * k, DARK);
  rod("bars", [own(hands[0]), head, own(hands[1])], 4 * k, DARK);
  for (const s of [1, -1]) {
    const a = (rolled * Math.PI) / 180 + (s > 0 ? 0 : Math.PI);
    const pedal: Vec = add(crank, [s * body.hips * 0.3, Math.cos(a) * PEDALS.crank * L, Math.sin(a) * PEDALS.crank * L]);
    rod(`crank${s}`, [add(crank, [s * body.hips * 0.3, 0, 0]), pedal], 3 * k, DARK);
  }
}

/** The lines on a basketball. */
function seams(r: number): Vec[][] {
  const circle = (a: Vec, b: Vec, size = 1, out: Vec = [0, 0, 0]) => Array.from({ length: 25 }, (_, i) => add(out, add(mul(a, Math.cos((i / 12) * Math.PI) * r * size), mul(b, Math.sin((i / 12) * Math.PI) * r * size))));
  const side = unit(cross([1, 0, 0], [0, 1, 0]));
  return [circle([1, 0, 0], [0, 1, 0]), circle([0, 1, 0], side), circle([0, 1, 0], side, 0.72, [r * 0.69, 0, 0]), circle([0, 1, 0], side, 0.72, [-r * 0.69, 0, 0])];
}
