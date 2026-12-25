import { expect, test } from "vitest";
import type { Vec } from "../core/math";
import { add, mul } from "../core/math";
import { PAIRS } from "../pairs";
import { MOTIONS } from "../presets";
import { motionGlb, pairGlb } from "./glb";

interface Node { name: string; children?: number[]; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[] }
interface Json {
  accessors: { bufferView: number; componentType: number; count: number; type: "SCALAR" | "VEC3" | "VEC4"; min?: number[]; max?: number[] }[];
  animations?: { channels: { sampler: number; target: { node: number; path: "translation" | "rotation" | "scale" } }[]; samplers: { input: number; output: number; interpolation: string }[] }[];
  bufferViews: { byteLength: number; byteOffset: number }[];
  buffers: { byteLength: number }[];
  materials: { name: string; extensions?: object }[];
  meshes: { primitives: { attributes: { NORMAL: number; POSITION: number }; indices: number; material: number }[] }[];
  nodes: Node[];
}
const WIDTH = { SCALAR: 1, VEC3: 3, VEC4: 4 };

/** Reads the file the way a program would that has never heard of toonpose. Only for tests. */
export function read(file: Uint8Array<ArrayBuffer>) {
  const view = new DataView(file.buffer);
  const long = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(file.slice(20, 20 + long))) as Json;
  const start = 28 + long;
  const numbers = (i: number): number[][] => {
    const { bufferView, componentType, count, type } = json.accessors[i]!;
    const { byteLength, byteOffset } = json.bufferViews[bufferView]!;
    const Kind = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[componentType]!;
    if (count * WIDTH[type] * Kind.BYTES_PER_ELEMENT !== byteLength) throw new Error(`accessor ${i} has the wrong length`);
    const all = new Kind(file.buffer, start + byteOffset, count * WIDTH[type]);
    return Array.from({ length: count }, (_, n) => [...all.slice(n * WIDTH[type], (n + 1) * WIDTH[type])]);
  };
  const { channels = [], samplers = [] } = json.animations?.[0] ?? {};
  const times = samplers[0] ? numbers(samplers[0].input).map(([t]) => t!) : [0];
  /** All the values of a node, one for every time. */
  const track = (node: number, path: "translation" | "rotation" | "scale"): number[][] => {
    const channel = channels.find((c) => c.target.node === node && c.target.path === path);
    const rest = json.nodes[node]![path] ?? { rotation: [0, 0, 0, 1], scale: [1, 1, 1], translation: [0, 0, 0] }[path];
    return channel ? numbers(samplers[channel.sampler]!.output) : times.map(() => rest);
  };
  const named = (name: string, from = 0): number[] => {
    const { children = [] } = json.nodes[from]!;
    return children.flatMap((c) => [...(json.nodes[c]!.name === name ? [c] : []), ...named(name, c)]);
  };
  /** Where a part is in the world, in metres. */
  const placeOf = (part: string, group: string) => {
    const [g] = named(group) as [number];
    const [at, of] = [track(named(part, g)[0]!, "translation"), track(g, "translation")];
    return times.map((_, i) => mul(add(at[i] as unknown as Vec, of[i] as unknown as Vec), json.nodes[0]!.scale![0]!));
  };
  return { channels, json, long, named, numbers, placeOf, samplers, times, track, view };
}

/** Every so many of all the motions: two files with tests run at the same time, one does not. */
export const filesAreFine = (part: number, parts: number) => test(`motions have a file that is not too large, part ${part} of ${parts}`, () => {
  const makers = [...Object.entries(MOTIONS).map(([name, m]) => [name, () => motionGlb(m, { fps: 2 })] as const), ...Object.entries(PAIRS).map(([name, p]) => [name, () => pairGlb(p, { fps: 2 })] as const)];
  for (const [name, make] of makers.filter((_, i) => i % parts === part - 1)) {
    const { json, numbers, samplers } = read(make());
    expect(json.nodes.length, name).toBeLessThan(200);
    expect(json.meshes.length, name).toBeLessThan(120);
    for (const { input, output } of samplers) {
      // Two parts with the same name would be in each other's way.
      expect(json.accessors[output]!.count, name).toBe(json.accessors[input]!.count);
      expect(numbers(output).flat().every(Number.isFinite), name).toBe(true);
    }
  }
}, 120_000);
