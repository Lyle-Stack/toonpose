import type { Head, SeenHead } from "./head";
import { drawnHead } from "./head";

/** One drawing of a head, from one side, in its own coordinates. */
export interface HeadView {
  draw: string | ((seen: SeenHead) => string);
  /** The point that sits on the neck: x in the middle of the neck, y at the chin. */
  chin: readonly [number, number];
  /** y of the top of the head. */
  top: number;
}
export interface ViewsOptions {
  /** Use each view for the other side too, mirrored. */
  isMirrored?: boolean;
  /** A view is used up to this many degrees from its own. */
  reach?: number;
  /** For where there is no view, the back for example. */
  otherwise?: Head;
}

const between = (a: number, b: number) => Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180);

/**
 * A head made of flat views: the one closest to where the camera is gets drawn.
 * The keys are degrees, like `around`: 0 is the front, 90 shows its left ear
 * (it then looks to the left on the picture), -90 or 270 its right ear.
 */
export function headOfViews(views: Readonly<Record<number, HeadView>>, options: ViewsOptions = {}): Head {
  const { isMirrored = true, reach = 180, otherwise = drawnHead } = options;
  const all = Object.entries(views).map(([at, view]) => ({ at: Number(at), flip: 1, view }));
  // The own view of a side comes first, so it wins over a mirrored one.
  if (isMirrored) all.push(...all.map((v) => ({ ...v, at: -v.at, flip: -1 })));
  return (seen) => {
    let best = all[0];
    for (const v of all) if (between(v.at, seen.around) < between(best!.at, seen.around) - 1e-6) best = v;
    if (!best || between(best.at, seen.around) > reach) return otherwise(seen);
    const { chin, draw, top } = best.view;
    const k = seen.height / (chin[1] - top);
    const n = (v: number) => Math.round(v * 1000) / 1000;
    const svg = `<g transform="translate(${n(seen.neck[0])} ${n(seen.neck[1])}) rotate(${n(seen.roll)}) scale(${n(k * best.flip)} ${n(k)}) translate(${n(-chin[0])} ${n(-chin[1])})">${typeof draw === "string" ? draw : draw(seen)}</g>`;
    return seen.view.lamp?.over(svg, seen.body.head.width) ?? svg;
  };
}

/** A picture file as a view. `chin` and `top` are pixels in the picture. */
export function picture(src: string, size: { width: number; height: number; chin: readonly [number, number]; top: number }): HeadView {
  const href = src.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  return { chin: size.chin, draw: `<image href="${href}" width="${size.width}" height="${size.height}"/>`, top: size.top };
}
