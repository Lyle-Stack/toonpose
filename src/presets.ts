import type { Motion } from "./core/motion";
import { balls } from "./motions/balls";
import { feelings } from "./motions/feelings";
import { fights } from "./motions/fights";
import { gym } from "./motions/gym";
import { heroes } from "./motions/heroes";
import { jumps } from "./motions/jumps";
import { life } from "./motions/life";
import { office } from "./motions/office";
import { rolls } from "./motions/rolls";
import { sky } from "./motions/sky";
import { walks } from "./motions/walks";

/** All motions that come with it, in groups, with their names and a moment that shows each. */
export const LIBRARY = { walks, jumps, rolls, fights, heroes, sky, balls, gym, office, life, feelings };
export type GroupName = keyof typeof LIBRARY;

type All = typeof walks & typeof jumps & typeof rolls & typeof fights & typeof heroes & typeof sky & typeof balls & typeof gym & typeof office & typeof life & typeof feelings;
export type MotionName = keyof All;
/** The same without the groups: only the motions, by name. */
export const MOTIONS = Object.fromEntries(Object.values(LIBRARY).flatMap((group) => Object.entries(group).map(([name, { motion }]) => [name, motion]))) as Record<MotionName, Motion>;
