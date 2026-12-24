// A motion of your own as JSON, like an AI writes it: bun examples/own-motion.ts
import { OUTFITS, readScene, sceneBody } from "toonpose";
import { pictureAt, save } from "./draw";

/** Walks to a desk, sits down and thinks. All fields are in `aiGuide()`. */
export const JSON_TEXT = `{
  "body": { "from": "real" },
  "outfit": "blackSuit",
  "camera": { "around": 35, "above": 8 },
  "motion": {
    "seconds": 5,
    "keys": [
      { "at": 0, "loop": "walk" },
      { "at": 2, "over": 0.4, "pose": {} },
      { "at": 2.8, "over": 0.6, "pose": { "seat": 1, "torso": { "lean": 6 }, "leftLeg": { "lift": 84, "toward": 90, "bend": 86 }, "rightLeg": { "lift": 84, "toward": 90, "bend": 86 } } },
      { "at": 3.6, "over": 0.6, "mood": "doubt", "pose": {
        "seat": 1, "torso": { "lean": 10 }, "head": { "nod": 6, "tilt": -5 },
        "leftLeg": { "lift": 84, "toward": 90, "bend": 86 }, "rightLeg": { "lift": 84, "toward": 90, "bend": 86 },
        "left": { "touch": { "at": "chin" } }, "right": { "touch": { "at": "desk" } }
      } }
    ],
    "props": [{ "is": "chair", "by": 3.6 }, { "is": "desk", "by": 3.6 }]
  }
}`;

export function ownMotion(text: string, time: number): string {
  // What was written wrong is left out or moved back in, and told in `problems`. `scene` is only missing when it is not JSON.
  const { problems, scene } = readScene(text);
  if (!scene) throw new Error(problems.map((p) => `${p.at} ${p.what} ${p.hint ?? ""}`).join("\n"));
  for (const p of problems) console.warn(p.at, p.what, p.hint ?? "");
  return pictureAt(scene.motion, time, { body: sceneBody(scene), camera: scene.camera, outfit: OUTFITS[scene.outfit], withProps: scene.props !== false });
}
if (import.meta.main) save("own-motion.svg", ownMotion(JSON_TEXT, 4.5));
