import { BODIES } from "./core/body";
import { EASE } from "./core/motion";
import { legLift } from "./core/pose";
import { OUTFITS } from "./draw/outfit";
import { MOTIONS, POSES } from "./presets";
import { HANDS, LONG, LOOPS, MOODS, RANGES, SPOTS, WIDE, writeScene } from "./scene";

const list = (names: readonly string[]) => names.map((n) => `"${n}"`).join(" | ");
const range = ([lo, hi]: readonly [number, number]) => `${lo}..${hi}`;

/** What an AI has to know to write a scene. The numbers and names come from the code, so it is never behind. */
export function aiGuide(): string {
  const { arm, leg, head, torso, pose, camera, size } = RANGES;
  return `# toonpose: write a moving cartoon figure as JSON

Answer with one JSON object and nothing else. No comments in the JSON. Leave out what is at its default.

{
  "body": { "from": ${list(Object.keys(BODIES))}, "long": {...}, "wide": {...} },
  "outfit": ${list(Object.keys(OUTFITS))},
  "camera": { "around": ${range(camera.around)}, "above": ${range(camera.above)} },
  "motion": { "seconds": number, "keys": [Key, ...] }
}

body.long (${LONG.join(", ")}) and body.wide (${WIDE.join(", ")}) are factors: 1 changes nothing, ${range(size)}.
camera.around: 0 is in front, 90 is at the figure's left side, 180 is behind.

## Key
{ "at": seconds, "over": seconds, "pose": Pose, "mood": Mood, "ease": Ease, "loop": Loop }
- The pose is reached at "at", after moving for "over" seconds. Then it is held until the next key starts to move.
- Keys are in order of "at". Start with { "at": 0 }. Keep at - over >= the "at" of the key before.
- mood: ${list(MOODS)}. ease: ${list(Object.keys(EASE))} (default "inOut").
- loop: ${list(LOOPS)}. The figure does this from the key on, until the next key. What is in "pose" replaces that part of the loop: { "at": 0, "loop": "walk", "pose": { "facing": 90 } } walks to its own left.
- "seconds" is the length of all. End with the first pose to repeat without a jump.

## Pose
All angles are in degrees. "left" is the FIGURE's own left, which is on the right of the picture when seen from the front.
{ "facing", "lift", "head", "torso", "left", "right", "leftLeg", "rightLeg" }
- facing ${range(pose.facing)}: 0 looks at the front, 90 to its left.
- lift ${range(pose.lift)}: off the ground, 1 is as high as its legs are long. The lowest foot is put on the ground by itself.
- head: { "nod" ${range(head.nod)} (+ is down), "tilt" ${range(head.tilt)} (+ is to its left), "turn" ${range(head.turn)} (+ is to its left) }
- torso: { "lean" ${range(torso.lean)} (+ is forward), "side" ${range(torso.side)} (+ is to its left), "turn" ${range(torso.turn)} (+ is to its left) }

### Arm: "left" and "right" are written the same way, they mirror by themselves
- lift ${range(arm.lift)}: the upper arm. 0 hangs, 90 is level, 180 is straight up. Default 6.
- toward ${range(arm.toward)}: which way it is lifted. 0 to the side, 90 to the front, over 90 across the body, below 0 to the back. Default 20.
- twist ${range(arm.twist)}: the upper arm turned around itself. With a level arm and a bent elbow, -90 puts the hand up and 90 puts it down.
- bend ${range(arm.bend)}: the elbow. 0 is straight. It only bends the way an elbow can.
- roll ${range(arm.roll)}: the forearm. 90 shows the back of the hand to the front, -90 the palm.
- wrist ${range(arm.wrist)}: + is toward the palm.
- hand: ${list(HANDS)}
- touch: { "at": ${list(SPOTS)}, "offset": [x, y, z] }: puts the fingertips there and works out all the angles. Use it for every contact, do not guess angles. "leftArm" is for the right hand and "rightArm" for the left. offset is to its left, up, front, in units where a hand is 24 long.

### Leg
- lift ${range(leg.lift)}, toward ${range(leg.toward)}: the thigh. toward 90 is to the front, 0 to the side, -90 to the back. To the back it goes ${legLift(-90)} at most.
- bend ${range(leg.bend)}: the knee. foot ${range(leg.foot)}: the sole stays level by itself, + is toes up, - is heel up. twist ${range(leg.twist)}.

## Examples
Sitting: ${writeScene(POSES.sit).replace(/\s+/g, " ")}

Walks in, stops and waves:
${writeScene({ body: { from: "toon" }, camera: { above: 6, around: 20 }, motion: MOTIONS.walkInAndWave, outfit: "sport" })}

## My request
`;
}
