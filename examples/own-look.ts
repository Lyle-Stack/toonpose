// Another body, other clothes and a head of your own: bun examples/own-look.ts
import { BODIES, MOTIONS, OUTFITS, headOfViews, picture, reshape } from "toonpose";
import type { Outfit } from "toonpose";
import { pictureAt, save } from "./draw";

/** All are times: 1 changes nothing. The motion stays the same, the feet still stand. */
export const tall = reshape(BODIES.toon, { long: { legs: 1.6, head: 0.8 }, wide: { belly: 1.3 } });
/** Clothes that are there, in other colours. */
export const green: Outfit = { ...OUTFITS.sport, top: { ...OUTFITS.sport.top, color: "#3f7d58" }, bottom: { ...OUTFITS.sport.bottom, color: "#2c4a3b" } };

/**
 * A head as flat drawings, one for each side it is seen from: 0 is the front, 90 its left ear. The closest one is used,
 * and mirrored for the other side. `chin` is the point on the neck, `top` the top of the head, both in the drawing.
 */
export const robot = headOfViews({
  0: { chin: [50, 100], draw: '<rect width="100" height="100" rx="12" fill="#b9c4c9" stroke="#1e231f" stroke-width="5"/><circle cx="30" cy="45" r="9"/><circle cx="70" cy="45" r="9"/><path d="M30 75H70" stroke="#1e231f" stroke-width="5"/>', top: 0 },
  90: { chin: [50, 100], draw: '<rect width="100" height="100" rx="12" fill="#b9c4c9" stroke="#1e231f" stroke-width="5"/><circle cx="16" cy="45" r="9"/><path d="M5 75H32" stroke="#1e231f" stroke-width="5"/>', top: 0 },
  180: { chin: [50, 100], draw: '<rect width="100" height="100" rx="12" fill="#b9c4c9" stroke="#1e231f" stroke-width="5"/>', top: 0 },
});
/** The same with picture files. The sizes are in pixels of the file. */
export const photos = headOfViews({ 0: picture("front.png", { chin: [256, 480], height: 512, top: 20, width: 512 }) });

if (import.meta.main) {
  save("own-body.svg", pictureAt(MOTIONS.wave, 1.2, { body: tall, outfit: green }));
  save("own-head.svg", pictureAt(MOTIONS.dance, 0.4, { head: robot, look: { hair: "#222222", skin: "#c98f6b" } }));
}
