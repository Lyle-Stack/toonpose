import type { Body } from "../core/body";
import { BODIES, tallOf } from "../core/body";
import type { Quat, Vec } from "../core/math";
import { NO_TURN, mul, sub } from "../core/math";
import type { Motion } from "../core/motion";
import { sample, travel } from "../core/motion";
import type { Pair } from "../core/pair";
import { followPair, pairAt } from "../core/pair";
import { propsAt } from "../core/props";
import { follow } from "../draw/frame";
import type { Look } from "../draw/head";
import { LOOK } from "../draw/head";
import type { Outfit } from "../draw/outfit";
import { INK, OUTFITS } from "../draw/outfit";
import type { Piece, Shape } from "./figure";
import { figurePieces } from "./figure";
import type { Mesh } from "./mesh";
import { newell } from "./mesh";
import { thingPieces } from "./things";

export interface ModelOptions {
  body?: Body;
  outfit?: Outfit;
  /** Colours of the skin and the hair. */
  look?: Look;
  /** False leaves out the chair, the ball and so on. */
  withProps?: boolean;
  /** Thickness of the ink, 0 is none. It is a second skin that only shows its far side, for what cannot do that take it away. */
  ink?: number;
  /** Metres, from the floor to the top of the head. */
  height?: number;
  /** Pictures in a second of the motion, also when it is played slower. Between them it is smooth. */
  fps?: number;
  /** 2 is twice as fast. */
  speed?: number;
  /** A loop stays in its place, so that it can go round and round. With this it goes where its steps take it. */
  isMoving?: boolean;
  /** How long it goes on, for a loop that moves. */
  seconds?: number;
  /** Always the plain colour, whatever the light is. */
  isUnlit?: boolean;
}
export interface PairOptions extends Omit<ModelOptions, "body" | "outfit" | "look"> {
  bodies?: readonly [Body, Body];
  outfits?: readonly [Outfit, Outfit];
  looks?: readonly [Look, Look];
}

const floor = ([x, , z]: Vec): Vec => [x, 0, z];
const INK_WIDTH = 5.5;

/** A motion as a 3D file that moves: a `.glb`, for Blender, three.js and all others that read glTF. */
export function motionGlb(motion: Motion, options: ModelOptions = {}): Uint8Array<ArrayBuffer> {
  const { body = BODIES.toon, outfit = OUTFITS.tee, look = LOOK, withProps = true, ink = INK_WIDTH, isMoving = !motion.loop } = options;
  return build(options, body, motion.loop ? options.seconds ?? motion.seconds : motion.seconds, (time) => {
    const { blink, bones, mood } = sample(motion, body, time);
    const gone = travel(motion, body, time);
    const pieces = figurePieces(bones, { blink, body, ink, look, mood, outfit });
    if (withProps) pieces.push(...thingPieces(propsAt(motion, body, time), body, ink));
    return [{ at: floor(isMoving ? gone : sub(gone, follow(motion, body, time))), name: "figure", pieces }];
  });
}

/** Two people as a 3D file that moves. */
export function pairGlb(pair: Pair, options: PairOptions = {}): Uint8Array<ArrayBuffer> {
  const { bodies = [BODIES.toon, BODIES.toon], outfits = [OUTFITS.tee, OUTFITS.jacket], looks = [LOOK, LOOK], withProps = true, ink = INK_WIDTH, isMoving = !pair.a.loop } = options;
  return build(options, bodies[0], pair.a.loop ? options.seconds ?? pair.a.seconds : pair.a.seconds, (time) => {
    const at: Vec = isMoving ? [0, 0, 0] : mul(floor(followPair(pair, bodies, time)), -1);
    return pairAt(pair, bodies, time).map(({ blink, bones, mood, props }, i) => {
      const pieces = figurePieces(bones, { blink, body: bodies[i]!, ink, look: looks[i]!, mood, outfit: outfits[i]! });
      if (withProps) pieces.push(...thingPieces(props, bodies[i]!, ink));
      return { at, name: i ? "second" : "first", pieces };
    });
  });
}

interface Group { name: string; at: Vec; pieces: Piece[] }
/** Where a part is at every time, and which of its shapes is there with what size. The others are `null` then. */
interface Track { at: Vec[]; turn: Quat[]; shapes: Map<string, { shape: Shape; size: (Vec | null)[] }> }

function build({ fps = 30, height = 1.7, isUnlit = false, speed = 1 }: ModelOptions, body: Body, seconds: number, groupsAt: (time: number) => Group[]): Uint8Array<ArrayBuffer> {
  const count = Math.max(1, Math.round(seconds * fps));
  const times = Array.from({ length: count + 1 }, (_, i) => (i / count) * seconds);
  const groups = new Map<string, { at: Vec[]; tracks: Map<string, Track> }>();
  times.forEach((time, i) => {
    for (const { name, at, pieces } of groupsAt(time)) {
      const group = groups.get(name) ?? { at: [], tracks: new Map<string, Track>() };
      groups.set(name, group);
      group.at.push(at);
      for (const p of pieces) {
        const track: Track = group.tracks.get(p.id) ?? { at: [], shapes: new Map(), turn: [] };
        group.tracks.set(p.id, track);
        // Before it comes it waits where it comes, and while it is away it stays where it was.
        fill(track.at, i, p.at);
        fill(track.turn, i, p.turn);
        const last = track.turn.at(-1);
        const isFar = last && last.reduce((sum, v, c) => sum + v * p.turn[c]!, 0) < 0;
        track.at.push(p.at);
        // The same turn has two ways to be written. Only next to each other are they close.
        track.turn.push(isFar ? (p.turn.map((v) => -v) as unknown as Quat) : p.turn);
        const shape = track.shapes.get(p.shape.key) ?? { shape: p.shape, size: Array<Vec | null>(times.length).fill(null) };
        track.shapes.set(p.shape.key, shape);
        shape.size[i] = p.size;
      }
    }
  });
  const file = new GlbFile(isUnlit);
  const when = file.numbers(times.map((t) => t / speed), 1, true);
  const root = file.node({ children: [], name: "toonpose", scale: Array(3).fill(height / tallOf(body)) });
  for (const [name, { at, tracks }] of groups) {
    const parent = file.node({ children: [], name }, root);
    file.move([parent], when, "translation", at);
    for (const [id, track] of tracks) {
      fill(track.at, times.length, track.at[0]!);
      fill(track.turn, times.length, track.turn[0]!);
      const shapes = [...track.shapes.values()];
      const nodes = shapes.map(({ shape }) => file.node({ mesh: file.mesh(shape), name: id }, parent));
      // All its shapes go the same way, also the ones that are not there: one that waits would be left behind just before it goes.
      file.move(nodes, when, "translation", track.at);
      file.move(nodes, when, "rotation", track.turn);
      shapes.forEach(({ size }, i) => file.move([nodes[i]!], when, "scale", size.map((s) => s ?? [0, 0, 0]), size.includes(null)));
    }
  }
  return file.write(root);
}
/** Goes on with the last one until there are so many. */
function fill<T>(list: T[], long: number, first: T) {
  while (list.length < long) list.push(list.at(-1) ?? first);
}

/** The colour of a screen as an amount of light, which is what the file wants. */
const light = (color: string) => [1, 3, 5].map((i) => {
  const c = Number.parseInt(color.slice(i, i + 2), 16) / 255;
  return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 1e5) / 1e5;
});
type Path = "translation" | "rotation" | "scale";
const REST: Record<Path, readonly number[]> = { rotation: NO_TURN, scale: [1, 1, 1], translation: [0, 0, 0] };
const FLOAT = 5126;
const [VERTICES, INDICES] = [34962, 34963];

/** glTF 2.0 in one file: a piece of JSON, and all the numbers after it. */
class GlbFile {
  private readonly parts: Uint8Array[] = [];
  private size = 0;
  private readonly views: object[] = [];
  private readonly accessors: object[] = [];
  private readonly nodes: Record<string, unknown>[] = [];
  private readonly meshes: object[] = [];
  private readonly materials: object[] = [];
  private readonly samplers: object[] = [];
  private readonly channels: object[] = [];
  private readonly made = new Map<string, number>();
  private readonly painted = new Map<string, number>();

  constructor(private readonly isUnlit: boolean) {}

  private view(data: Float32Array | Uint16Array | Uint32Array, target?: number): number {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    this.views.push({ buffer: 0, byteLength: bytes.length, byteOffset: this.size, ...(target && { target }) });
    this.parts.push(bytes);
    this.size += bytes.length;
    const more = (4 - (this.size % 4)) % 4;
    if (more) this.parts.push(new Uint8Array(more));
    this.size += more;
    return this.views.length - 1;
  }
  numbers(values: readonly number[], width: 1 | 3 | 4, withRange = false, target?: number): number {
    const data = Float32Array.from(values);
    const range = (of: (a: number, b: number) => number) => Array.from({ length: width }, (_, c) => { let v = data[c]!; for (let i = c; i < data.length; i += width) v = of(v, data[i]!); return v; });
    this.accessors.push({ bufferView: this.view(data, target), componentType: FLOAT, count: data.length / width, type: width === 1 ? "SCALAR" : `VEC${width}`, ...(withRange && { max: range(Math.max), min: range(Math.min) }) });
    return this.accessors.length - 1;
  }
  node(node: Record<string, unknown>, parent?: number): number {
    this.nodes.push(node);
    if (parent !== undefined) (this.nodes[parent]!.children as number[]).push(this.nodes.length - 1);
    return this.nodes.length - 1;
  }
  private material(color: string, isOutline: boolean): number {
    const key = `${color} ${isOutline}`;
    const known = this.painted.get(key);
    if (known !== undefined) return known;
    const isInk = color === INK;
    this.materials.push({
      // Eyes are black too, but whoever takes away the ink wants to keep them.
      name: isOutline ? "ink" : color,
      pbrMetallicRoughness: { baseColorFactor: [...light(color), 1], metallicFactor: 0, roughnessFactor: 1 },
      // Ink is as dark in the sun as it is in the shade.
      ...((isInk || this.isUnlit) && { extensions: { KHR_materials_unlit: {} } }),
    });
    this.painted.set(key, this.materials.length - 1);
    return this.materials.length - 1;
  }
  mesh({ key, make }: Shape): number {
    const known = this.made.get(key);
    if (known !== undefined) return known;
    // All of one material together.
    const by = new Map<number, { faces: number[]; normals: number[]; points: number[] }>();
    for (const mesh of make()) {
      const material = this.material(mesh.color, !!mesh.isOutline);
      const all = by.get(material) ?? { faces: [], normals: [], points: [] };
      by.set(material, all);
      const { faces, normals, points } = triangles(mesh);
      const from = all.points.length / 3;
      for (const i of faces) all.faces.push(i + from);
      for (const p of points) all.points.push(...p);
      for (const p of normals) all.normals.push(...p);
    }
    this.meshes.push({ name: key.split(" ")[0], primitives: [...by].map(([material, { faces, normals, points }]) => {
      const data = points.length / 3 > 65_535 ? Uint32Array.from(faces) : Uint16Array.from(faces);
      const attributes = { NORMAL: this.numbers(normals, 3, false, VERTICES), POSITION: this.numbers(points, 3, true, VERTICES) };
      this.accessors.push({ bufferView: this.view(data, INDICES), componentType: data instanceof Uint32Array ? 5125 : 5123, count: data.length, type: "SCALAR" });
      return { attributes, indices: this.accessors.length - 1, material };
    }) });
    this.made.set(key, this.meshes.length - 1);
    return this.meshes.length - 1;
  }
  /** What never changes is written once, on the node itself. */
  move(nodes: readonly number[], when: number, path: Path, values: readonly (readonly number[])[], isSudden = false) {
    const [first] = values as [readonly number[]];
    if (values.every((v) => v.every((c, i) => Math.abs(c - first[i]!) < 1e-4))) {
      if (first.some((c, i) => Math.abs(c - REST[path][i]!) > 1e-6)) for (const node of nodes) this.nodes[node]![path] = [...first];
      return;
    }
    this.samplers.push({ input: when, interpolation: isSudden ? "STEP" : "LINEAR", output: this.numbers(values.flat(), path === "rotation" ? 4 : 3) });
    for (const node of nodes) this.channels.push({ sampler: this.samplers.length - 1, target: { node, path } });
  }
  write(root: number): Uint8Array<ArrayBuffer> {
    const json = new TextEncoder().encode(JSON.stringify({
      accessors: this.accessors,
      ...(this.channels.length && { animations: [{ channels: this.channels, name: "motion", samplers: this.samplers }] }),
      asset: { generator: "toonpose", version: "2.0" },
      bufferViews: this.views, buffers: [{ byteLength: this.size }], extensionsUsed: ["KHR_materials_unlit"],
      materials: this.materials, meshes: this.meshes, nodes: this.nodes, scene: 0, scenes: [{ nodes: [root] }],
    }));
    const long = Math.ceil(json.length / 4) * 4;
    const out = new Uint8Array(12 + 8 + long + 8 + this.size);
    const head = new DataView(out.buffer);
    // "glTF", then "JSON" and "BIN".
    [0x46546c67, 2, out.length, long, 0x4e4f534a].forEach((v, i) => head.setUint32(i * 4, v, true));
    out.fill(0x20, 20, 20 + long);
    out.set(json, 20);
    head.setUint32(20 + long, this.size, true);
    head.setUint32(24 + long, 0x004e4942, true);
    let at = 28 + long;
    for (const part of this.parts) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  }
}

/** Only triangles, each point with its way out. */
function triangles({ faces, isFlat, points }: Mesh): { faces: number[]; normals: Vec[]; points: Vec[] } {
  const out = { faces: [] as number[], normals: [] as Vec[], points: [] as Vec[] };
  const unitOf = (v: Vec): Vec => { const l = Math.hypot(...v); return l > 1e-12 ? mul(v, 1 / l) : [0, 1, 0]; };
  const sums = points.map(() => [0, 0, 0] as [number, number, number]);
  for (const face of faces) {
    const n = newell(face.map((i) => points[i]!));
    const from = out.points.length;
    if (isFlat) for (const i of face) { out.points.push(points[i]!); out.normals.push(unitOf(n)); }
    else for (const i of face) for (const c of [0, 1, 2] as const) sums[i]![c] += n[c];
    const at = (j: number) => (isFlat ? from + j : face[j]!);
    for (let j = 1; j + 1 < face.length; j += 1) out.faces.push(at(0), at(j), at(j + 1));
  }
  return isFlat ? out : { faces: out.faces, normals: sums.map(unitOf), points: [...points] };
}
