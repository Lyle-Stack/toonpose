import type { Pair } from "../core/pair";
import { clash } from "./clash";
import { greet } from "./greet";
import { play } from "./play";
import { talk } from "./talk";
import { team } from "./team";

/** All motions for two that come with it, in groups: like `LIBRARY`. */
export const PAIR_LIBRARY = { greet, talk, clash, team, play };
export type PairGroupName = keyof typeof PAIR_LIBRARY;
export type PairName = keyof (typeof greet & typeof talk & typeof clash & typeof team & typeof play);
/** The same without the groups, by name: like `MOTIONS`. */
export const PAIRS = Object.fromEntries(Object.values(PAIR_LIBRARY).flatMap((group) => Object.entries(group).map(([name, { pair }]) => [name, pair]))) as Record<PairName, Pair>;
