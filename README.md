# toonpose

用 JSON 寫卡通人物的姿勢和動作。比例可以誇張，但關節只會彎到真人做得到的角度。

*[English below](#english)*

## 網站

打開就能用：把說明複製給 AI，貼回它寫的 JSON，再拖一拖調整。整個場景都存在連結裡，不會傳到伺服器。手機上可以看、播放和分享。

```sh
bun install
bun install --cwd site
bun run dev
```

## 場景

```json
{
  "body": { "from": "toon", "wide": { "belly": 1.2 } },
  "outfit": "tee",
  "camera": { "around": 25, "above": 6 },
  "motion": {
    "seconds": 4,
    "keys": [
      { "at": 0, "loop": "walk" },
      { "at": 2.5, "over": 0.5, "pose": {} },
      { "at": 3.2, "over": 0.6, "mood": "smile", "pose": { "left": { "lift": 98, "toward": 22, "bend": 50, "twist": -78, "roll": 70, "hand": "open" } } }
    ]
  }
}
```

所有欄位和範圍都在 `aiGuide()`，也就是網站上「複製給 AI 的說明」的內容。

## 用在自己的動畫

```ts
import { OUTFITS, drawFigure, readScene, sample, sceneBody } from "toonpose";

const { scene, problems } = readScene(text); // 寫錯的地方在 problems
if (scene) {
  const body = sceneBody(scene);
  const { bones, mood } = sample(scene.motion, body, 1.5); // 第 1.5 秒
  svg.innerHTML = drawFigure(bones, { body, mood, camera: scene.camera, outfit: OUTFITS[scene.outfit] });
}
```

- 同一個時間永遠畫出同一張圖，所以可以逐格輸出影片。
- 人物站在 `0 0`，頭在上方，`viewBox` 要留位置，例如 `-150 -350 300 380`。
- 沒有用打包工具的網頁：`bun run build` 之後用 `<script src="dist/toonpose.js">`，全部都在 `toonpose` 裡。
- 頭可以換成自己畫的（`head`），或用不同角度的圖片（`headOfViews`）。

## 資料夾

| | |
|---|---|
| `src/core` | 骨架、關節限制、動作、拖曳 |
| `src/draw` | 把骨架畫成 SVG |
| `src/presets.ts` | 現成的姿勢和動作 |
| `src/scene.ts` | 讀寫場景的 JSON |
| `site` | 網站（React、shadcn/ui） |

檢查：`bun run test`、`bun run typecheck`。

## 致謝

toonpose 參考了這些作品的想法，沒有使用它們的程式、模型或圖片：

- [mannequin.js](https://github.com/boytchev/mannequin.js)：用角度和文字描述人偶的姿勢
- [SetPose](https://setpose.com/)：擺姿勢網站該有哪些功能
- [Shisei 姿勢](https://github.com/wquguru/shisei)：公開的姿勢圖庫
- [Spine Animation AI](https://github.com/GenielabsOpenSource/spine-animation-ai)：骨架階層、圖層和外皮的概念

網站的介面使用 [shadcn/ui](https://ui.shadcn.com/)、[Base UI](https://base-ui.com/)、[Lucide](https://lucide.dev/) 和 [Inter](https://rsms.me/inter/)。

## English

Poses and motions of a cartoon figure, written as JSON. The proportions can be silly, but the joints only bend as far as a person's do.

- **Site:** copy the guide for an AI, paste the JSON it writes, then drag to adjust. The whole scene is in the link and is never sent to a server. Run it with the three commands above.
- **Library:** `readScene` checks the JSON, `sample` gives the figure at a time, and `drawFigure` returns SVG. The same time always gives the same picture, so it can be rendered frame by frame. See the example above.
- **All fields and ranges:** `aiGuide()`.

### Thanks

toonpose took ideas, but no code, models or pictures, from [mannequin.js](https://github.com/boytchev/mannequin.js), [SetPose](https://setpose.com/), [Shisei](https://github.com/wquguru/shisei) and [Spine Animation AI](https://github.com/GenielabsOpenSource/spine-animation-ai). The site is made with [shadcn/ui](https://ui.shadcn.com/), [Base UI](https://base-ui.com/), [Lucide](https://lucide.dev/) and [Inter](https://rsms.me/inter/).

## License

[MIT](LICENSE). See [third-party notices](THIRD-PARTY-NOTICES.md).
