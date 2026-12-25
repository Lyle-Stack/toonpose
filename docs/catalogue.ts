// Writes docs/motions.md from the motions themselves: bun run catalogue
import { writeFileSync } from "node:fs";
import { BODIES, LIBRARY, PAIR_LIBRARY, followPair, travel } from "toonpose";
import type { GroupName, Motion, Pair, PairGroupName } from "toonpose";

const GROUP: Record<GroupName, string> = {
  walks: "走路跑步", jumps: "跳躍", rolls: "翻滾空翻", fights: "武術與打鬥", heroes: "遊戲與英雄", sky: "天空",
  balls: "球類", gym: "健身體操", office: "辦公室", life: "日常生活", feelings: "情緒手勢",
};
const PAIR_GROUP: Record<PairGroupName, string> = { greet: "打招呼", talk: "對話", clash: "打鬥", team: "合作", play: "運動和玩樂" };
interface Entry { name: readonly [string, string]; moment: number; around?: number; motion: Motion }

const HEAD = "| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |\n|---|---|---|---|---|---|---|---|---|";

/** Does not end where it began. */
const isFar = (a: readonly number[], b: readonly number[]) => {
  const { shin, thigh } = BODIES.real;
  return Math.hypot(...a.map((v, i) => b[i]! - v)) > (shin + thigh) * 0.15;
};
const goes = (motion: Motion) => isFar(travel(motion, BODIES.real, 0), travel(motion, BODIES.real, motion.seconds));
const bothGo = (pair: Pair) => isFar(followPair(pair, [BODIES.real, BODIES.real], 0), followPair(pair, [BODIES.real, BODIES.real], pair.a.seconds));

export function catalogue(): string {
  const all = Object.entries(LIBRARY) as [GroupName, Record<string, Entry>][];
  const parts = all.map(([group, motions]) => {
    const rows = Object.entries(motions).map(([id, { around = 25, moment, motion, name }]) => {
      const props = [...new Set(motion.props?.map((p) => p.is))].join(", ");
      return `| \`${id}\` | ${name[0]} | ${name[1]} | ${motion.loop ? "循環" : "一次"} | ${motion.seconds} | ${goes(motion) ? "會" : ""} | ${props} | ${moment} | ${around} |`;
    });
    return `## ${GROUP[group]} \`${group}\`（${rows.length}）\n\n${HEAD}\n${rows.join("\n")}`;
  });
  const pairs = (Object.entries(PAIR_LIBRARY) as [PairGroupName, Record<string, Omit<Entry, "motion"> & { pair: Pair }>][]).map(([group, motions]) => {
    const rows = Object.entries(motions).map(([id, { around = 0, moment, name, pair }]) => {
      const props = [...new Set([pair, pair.a, pair.b].flatMap((x) => x.props?.map((p) => p.is) ?? []))].join(", ");
      return `| \`${id}\` | ${name[0]} | ${name[1]} | ${pair.a.loop ? "循環" : "一次"} | ${pair.a.seconds} | ${bothGo(pair) ? "會" : ""} | ${props} | ${moment} | ${around} |`;
    });
    return `### ${PAIR_GROUP[group]} \`${group}\`（${rows.length}）\n\n${HEAD}\n${rows.join("\n")}`;
  });
  const count = (groups: object) => Object.values(groups).reduce((n: number, motions) => n + Object.keys(motions as object).length, 0);
  return `# 動作目錄

單人 ${count(LIBRARY)} 個，用法是 \`MOTIONS.backflip\`。[雙人](#雙人) ${count(PAIR_LIBRARY)} 個，用法是 \`PAIRS.handshake\`。這個檔案由 \`bun run catalogue\` 產生，不要手改。

- **播放**：循環會一直重複，一次會停在最後的姿勢。
- **移動**：會離開原地。畫的時候要用 \`travel()\`，雙人用 \`followPair()\`，見[使用說明](usage.md#位置和鏡頭)。
- **代表瞬間、角度**：最看得懂的那一秒，和最適合的 \`camera.around\`。

${parts.join("\n\n")}

## 雙人

兩個人一起做的動作，畫法見[使用說明](usage.md#兩個人)。

${pairs.join("\n\n")}
`;
}
if (import.meta.main) writeFileSync(new URL("./motions.md", import.meta.url), catalogue());
