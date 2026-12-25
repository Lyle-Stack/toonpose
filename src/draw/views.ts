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

/** One picture of a head as it is written in a file: everything is in pixels of the picture. */
export interface HeadPicture {
  /** The picture itself, as `data:image/png;base64,...`. */
  src: string;
  width: number;
  height: number;
  /** x and y of the chin, or a side view would sit wrong: x is the middle of the neck. */
  chin: readonly number[];
  /** y of the top of the head. */
  top: number;
}
/** A head somebody made of pictures on the site. */
export interface HeadFile {
  /** By the degrees they are seen from: 0 is the front, 90 its left ear. */
  views: Readonly<Record<string, HeadPicture>>;
  /** For the back, when there is no picture of it. */
  hair?: string;
}
// Nothing in a file may fetch something from somewhere, or be anything else than a picture.
const PICTURE = /^(data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+|blob:[a-z0-9:/.%-]+)$/i;
const MOST = 4_000_000;
const MOST_VIEWS = 48;
const isSize = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 10_000;

/** Only what is right in it, or `null` when there is no picture that can be used. */
export function readHead(from: unknown): HeadFile | null {
  let file: unknown = from;
  if (typeof from === "string") {
    try { file = JSON.parse(from); } catch { return null; }
  }
  const { views, hair } = (file ?? {}) as { views?: unknown; hair?: unknown };
  if (typeof views !== "object" || views === null) return null;
  const good: Record<string, HeadPicture> = {};
  for (const [at, view] of Object.entries(views).slice(0, MOST_VIEWS)) {
    const { src, width, height, chin, top } = (view ?? {}) as Record<keyof HeadPicture, unknown>;
    if (!isSize(Number(at)) || typeof src !== "string" || src.length > MOST || !PICTURE.test(src)) continue;
    if (!isSize(width) || !isSize(height) || width <= 0 || height <= 0 || !Array.isArray(chin) || !isSize(chin[0]) || !isSize(chin[1])) continue;
    if (!isSize(top) || chin[1] - top < 1) continue;
    good[String(Number(at))] = { chin: [chin[0], chin[1]], height, src, top, width };
  }
  if (Object.keys(good).length === 0) return null;
  return { ...(typeof hair === "string" && /^#[0-9a-f]{6}$/i.test(hair) && { hair }), views: good };
}

/**
 * The head from such a file. Between two pictures the closest one is used. From behind there is a
 * plain back of a head when there is no picture of it, because a face would be wrong there.
 */
export function headOfPictures(from: unknown): Head {
  const file = readHead(from);
  if (!file) throw new Error("There is no picture in this head that can be used");
  const views = Object.fromEntries(Object.entries(file.views).map(([at, { chin, ...v }]) => [at, picture(v.src, { ...v, chin: [chin[0]!, chin[1]!] })]));
  const plain: Head = (seen) => drawnHead({ ...seen, look: { ...seen.look, hair: file.hair ?? seen.look.hair } });
  const [front, back] = [headOfViews(views), headOfViews(views, { otherwise: plain, reach: 40 })];
  return (seen) => (between(seen.around, 0) > 125 ? back : front)(seen);
}
