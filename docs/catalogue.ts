// Writes docs/motions.md from the motions themselves: bun run catalogue
import { writeFileSync } from "node:fs";
import { BODIES, LIBRARY, travel } from "toonpose";
import type { GroupName, Motion } from "toonpose";

const GROUP: Record<GroupName, string> = {
  walks: "走路跑步", jumps: "跳躍", rolls: "翻滾空翻", fights: "武術與打鬥", heroes: "遊戲與英雄", sky: "天空",
  balls: "球類", gym: "健身體操", office: "辦公室", life: "日常生活", feelings: "情緒手勢",
};
interface Entry { name: readonly [string, string]; moment: number; around?: number; motion: Motion }

/** Does not end where it began. */
const goes = (motion: Motion) => {
  const [a, b] = [travel(motion, BODIES.real, 0), travel(motion, BODIES.real, motion.seconds)];
  const { shin, thigh } = BODIES.real;
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > (shin + thigh) * 0.15;
};

export function catalogue(): string {
  const all = Object.entries(LIBRARY) as [GroupName, Record<string, Entry>][];
  const parts = all.map(([group, motions]) => {
    const rows = Object.entries(motions).map(([id, { around = 25, moment, motion, name }]) => {
      const props = [...new Set(motion.props?.map((p) => p.is))].join(", ");
      return `| \`${id}\` | ${name[0]} | ${name[1]} | ${motion.loop ? "循環" : "一次"} | ${motion.seconds} | ${goes(motion) ? "會" : ""} | ${props} | ${moment} | ${around} |`;
    });
    return `## ${GROUP[group]} \`${group}\`（${rows.length}）\n\n| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |\n|---|---|---|---|---|---|---|---|---|\n${rows.join("\n")}`;
  });
  const count = all.reduce((n, [, motions]) => n + Object.keys(motions).length, 0);
  return `# 動作目錄

共 ${count} 個，用法是 \`MOTIONS.backflip\`。這個檔案由 \`bun run catalogue\` 產生，不要手改。

- **播放**：循環會一直重複，一次會停在最後的姿勢。
- **移動**：會離開原地。畫的時候要用 \`travel()\`，見[使用說明](usage.md#位置和鏡頭)。
- **代表瞬間、角度**：最看得懂的那一秒，和最適合的 \`camera.around\`。

${parts.join("\n\n")}
`;
}
if (import.meta.main) writeFileSync(new URL("./motions.md", import.meta.url), catalogue());
