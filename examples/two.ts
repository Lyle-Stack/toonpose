// Two people at once: bun examples/two.ts handshake 1.2
import { BODIES, OUTFITS, PAIRS, drawFigures, followPair, framePair, pairAt, viewOf } from "toonpose";
import type { Camera, PairName } from "toonpose";
import { save } from "./draw";

// The hands find each other when both have the same body. The clothes can be anything.
const body = BODIES.toon;
const outfits = [OUTFITS.tee, OUTFITS.jacket] as const;

/** The camera goes along with both. 0 is where they are seen from the side, the first one on the left. */
export function twoAt(name: PairName, time: number, camera: Camera = { above: 6, around: 0 }): string {
  const pair = PAIRS[name];
  const people = pairAt(pair, [body, body], time).map(({ blink, bones, mood, props }, i) => ({ blink, body, bones, mood, outfit: outfits[i]!, props }));
  // They are where they are in space already, so there is no `travel`: only what the camera looks at is taken away.
  const eye = followPair(pair, [body, body], time);
  const [x, y] = viewOf(camera).dot([-eye[0], 0, -eye[2]]);
  const { bottom, left, right, top } = framePair(pair, [body, body], camera);
  const viewBox = [left, top, right - left, bottom - top].map(Math.round).join(" ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${drawFigures(people, camera)}</g></svg>`;
}

if (import.meta.main) {
  const [name = "handshake", time = "1.2"] = process.argv.slice(2);
  save(`${name}.svg`, twoAt(name as PairName, Number(time)));
}
