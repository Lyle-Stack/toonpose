import { BODIES, MOTIONS } from ".";

// For the tests: the ones that do a little of everything. The others are tested next to where they are written.
const NAMES = ["wave", "touchNose", "foldArms", "walk", "run", "walkInAndWave", "jump"] as const;
export const SOME = Object.fromEntries(NAMES.map((name) => [name, MOTIONS[name]])) as Pick<typeof MOTIONS, (typeof NAMES)[number]>;
export const all = Object.entries(SOME).flatMap(([motion, m]) => Object.entries(BODIES).map(([name, body]) => ({ body, m, motion, name })));
export const frames = (seconds: number) => Array.from({ length: Math.ceil(seconds * 30) }, (_, i) => i / 30);
