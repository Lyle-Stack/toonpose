import { BODIES } from "./core/body";
import { EASE } from "./core/motion";
import { legLift } from "./core/pose";
import { TIMES } from "./draw/light";
import { OUTFITS } from "./draw/outfit";
import { LOOPS } from "./motions/loops";
import { POSES } from "./poses";
import { MOTIONS } from "./presets";
import { ANCHORS, HOLDERS, PROPS } from "./core/props";
import { HANDS, LONG, MOODS, RANGES, SPOTS, WIDE, writeScene } from "./scene";

const list = (names: readonly string[]) => names.map((n) => `"${n}"`).join(" | ");
const range = ([lo, hi]: readonly [number, number]) => `${lo}..${hi}`;

/** What an AI has to know to write a scene. The numbers and names come from the code, so it is never behind. */
export function aiGuide(): string {
  const { arm, leg, head, torso, pose, camera, light, size, whole, wings, go } = RANGES;
  return `# toonpose: write a moving cartoon figure as JSON

Answer with one JSON object and nothing else. No comments in the JSON. Leave out what is at its default.

{
  "body": { "from": ${list(Object.keys(BODIES))}, "long": {...}, "wide": {...} },
  "outfit": ${list(Object.keys(OUTFITS))},
  "camera": { "around": ${range(camera.around)}, "above": ${range(camera.above)} },
  "light": { "from": ${range(light.from)}, "above": ${range(light.above)}, "time": ${list(Object.keys(TIMES))} },
  "motion": { "seconds": number, "keys": [Key, ...], "props": [Prop, ...] }
}

body.long (${LONG.join(", ")}) and body.wide (${WIDE.join(", ")}) are factors: 1 changes nothing, ${range(size)}.
camera.around: 0 is in front, 90 is at the figure's left side, 180 is behind.
light gives everything a dark side and a real shadow on the ground. Leave it out for flat colours. from is seen on the picture: 0 is from the camera, -90 from the left, 90 from the right, 180 from behind. above is how high it stands, lower makes a longer shadow, and without it there is what fits the time.

## Key
{ "at": seconds, "over": seconds, "pose": Pose, "mood": Mood, "ease": Ease, "pass": true, "loop": Loop }
- The pose is reached at "at", after moving for "over" seconds. Then it is held until the next key starts to move.
- Keys are in order of "at". Start with { "at": 0 }. Keep at - over >= the "at" of the key before.
- mood: ${list(MOODS)}. ease: ${list(Object.keys(EASE))} (default "inOut").
- pass: goes through this pose without stopping. Use it for every key in the middle of a jump, a flip, a kick or a throw.
- loop: ${list(LOOPS)}. The figure does this from the key on, until the next key. What is in "pose" replaces that part of the loop: { "at": 0, "loop": "walk", "pose": { "facing": 90 } } walks to its own left. A loop brings no props: add them yourself.
- "seconds" is the length of all. End with the first pose to repeat without a jump.

## Pose
All angles are in degrees. "left" is the FIGURE's own left, which is on the right of the picture when seen from the front.
{ "facing", "lift", "fly", "seat", "hang", "whole", "go", "wings", "head", "torso", "left", "right", "leftLeg", "rightLeg" }
- facing ${range(pose.facing)}: 0 looks at the front, 90 to its left.
- lift ${range(pose.lift)}: off the ground, 1 is as high as its legs are long. The lowest foot is put on the ground by itself.
- fly ${range(pose.fly)}: in the air, in heights of the figure. 0.15 is a jump, 0.25 is enough for a flip. The legs do not matter then. Leave it out in every pose that is on the ground.
- seat ${range(pose.seat)}: sits, 1 is a chair. With legs like in the example of sitting.
- hang ${range(pose.hang)}: hangs by its hands, that many heights of the figure over the ground, 1.25 is a bar just out of reach. Its arms reach up to hold on. Put it in every pose while it hangs.
- whole: { "tip" ${range(whole.tip)} (+ is head over heels forward), "side" (+ is over to its left), "spin" (around its own length), "rest" 0..1 }. Counts on: a backflip goes from 0 to -360 and stays at -360. rest 1 is for somebody who lies: it leans until head and feet are both on the ground.
- go: { "front" ${range(go.front)}, "left" }: how far it jumped or slid by then, in leg lengths, always to the front and the left of the world. Steps on the ground are worked out by themselves. Repeat the last one in every pose after it.
- wings: { "open" 0..1, "flap" ${range(wings.flap)} (+ is to the front, or down when it lies in the air), "raise" ${range(wings.raise)} }. Put them in every pose, or they are gone.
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
- reach 0..1: 1 makes a short arm long enough to get past the head, for a handstand or a throw.
- touch: { "at": ${list(SPOTS)}, "offset": [x, y, z] }: puts the fingertips there and works out all the angles. Use it for every contact, do not guess angles. "leftArm" is for the right hand and "rightArm" for the left. offset is to its left, up, front, in units where a hand is 24 long. "leftHip", "leftKnee" and "leftEar" are for the left hand, the ones with "right" for the right hand, "desk" and "floor" are in front of or under the shoulder.

### Leg
- lift ${range(leg.lift)}, toward ${range(leg.toward)}: the thigh. toward 90 is to the front, 0 to the side, -90 to the back. The default is 0: write "toward": 90 for every leg that steps, sits or kicks to the front. To the back it goes ${legLift(-90)} at most.
- bend ${range(leg.bend)}: the knee. foot ${range(leg.foot)}: the sole stays level by itself, + is toes up, - is heel up. twist ${range(leg.twist)}: turns the thigh, so a bent shin swings to the other leg below 0. More than -40 only when the thigh is out to the side: { "lift": 96, "toward": 52, "bend": 94, "twist": -104 } puts an ankle on the other knee, and "reach": 1 makes a short leg long enough for that.

## Prop
Simple things around the figure: { "is": Name, "by": seconds, "on": Anchor, "left", "front", "up", "turn", "size", "path": [Stop, ...], "during": [from, to] }
- Name: ${list(PROPS)}. Anchor: ${list(ANCHORS)}.
- With "by" it stands where the figure is at that second. left, front and up are in heights of the figure. A chair, a desk and a laptop with the same "by" fit together. A door opens at its "by".
- With "on" and no "by" it goes along with that part: a cup or a bat in "left", a bag on "back", a bicycle under "hips". What is held fits the hand by itself, use left, front and up only for small corrections.
- With "on" and "by" it stands where that part is at that second: a bar at "hands" for somebody who hangs.
- A ball needs a path: { "at": seconds, "on": ${list(HOLDERS)}, "arc": number }. With the same "on" twice it is carried, otherwise it flies there, "arc" higher than the straight line.
- With "during" it is only there from one second to another. Without it, all the time.

## Examples
Sitting: ${writeScene(POSES.sit).replace(/\s+/g, " ")}

Walks in, stops and waves:
${writeScene({ body: { from: "toon" }, camera: { above: 6, around: 20 }, motion: MOTIONS.walkInAndWave, outfit: "sport" })}

## My request
`;
}
