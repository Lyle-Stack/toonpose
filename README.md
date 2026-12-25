# toonpose

用 JSON 寫卡通人物的姿勢和動作。比例可以誇張，但關節只會彎到真人做得到的角度。

*[English below](#english)*

## 網站

**<https://lyle-stack.github.io/toonpose/>**

255 個單人動作和 40 個雙人動作，用會動的小圖分類瀏覽。

1. 點一個動作，在場景裡看它：角度、畫面比例、鏡頭、速度、身材、衣服、頭和光線都可以換。頭可以用自己的圖片。
2. 按 ＋ 選好幾個單人動作，就能接起來連著播，順序和循環的秒數都能調。
3. 按「複製給 AI」，貼給做動畫的 AI。裡面有動作、設定，和一段可以直接執行的程式。
4. 沒有想要的動作，就按「寫新動作」：把說明複製給 AI，再貼回它寫的 JSON。要微調也可以用滑鼠拖關節。
5. 按「下載 3D（GLB）」，得到會動的 3D 檔，給 three.js、Blender 這類軟體用。

動作和設定都存在連結裡，不會傳到伺服器。自己的頭只存在你的瀏覽器裡，不在連結裡。手機上可以看、複製和分享，改姿勢要用電腦。

在自己的電腦上執行：

```sh
bun install
bun install --cwd site
bun run --cwd site gifs   # 產生小圖，約半分鐘，改了動作才要再跑
bun run dev
```

## 場景

```json
{
  "body": { "from": "toon", "wide": { "belly": 1.2 } },
  "outfit": "tee",
  "camera": { "around": 25, "above": 6 },
  "light": { "from": -60, "time": "dusk" },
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
import { BODIES, MOTIONS, OUTFITS, drawFigure, propsAt, sample } from "toonpose";

const { bones, mood, blink } = sample(MOTIONS.wave, BODIES.toon, 1); // 第 1 秒
const props = propsAt(MOTIONS.wave, BODIES.toon, 1); // 椅子、籃球這類物件
const svg = drawFigure(bones, { body: BODIES.toon, camera: { around: 25, above: 6 }, mood, blink, outfit: OUTFITS.tee, props });
```

- **[使用說明](docs/usage.md)**：安裝、位置和鏡頭、改動作、自己寫動作。寫程式的人和 AI agent 從這裡開始。
- **[動作目錄](docs/motions.md)**：所有動作的名稱、長度、物件和最適合的角度。
- **[範例](examples)**：每個都能直接執行，例如 `bun examples/strip.ts backflip`。

## 資料夾

| | |
|---|---|
| `src/core` | 骨架、關節限制、動作、拖曳 |
| `src/draw` | 把骨架畫成 SVG |
| `src/solid` | 把骨架做成 3D 檔（GLB） |
| `src/motions` | 現成的動作，一個種類一個檔案 |
| `src/pairs` | 兩個人一起做的動作 |
| `src/poses.ts` | 現成的姿勢 |
| `src/scene.ts` | 讀寫場景的 JSON |
| `docs` | 使用說明和動作目錄 |
| `examples` | 範例 |
| `site` | 網站（React、shadcn/ui），`gifs.ts` 產生小圖 |

檢查：`bun run test`、`bun run typecheck`。改了動作之後執行 `bun run catalogue` 更新目錄。

## 致謝

toonpose 參考了這些作品的想法，沒有使用它們的程式、模型或圖片：

- [mannequin.js](https://github.com/boytchev/mannequin.js)：用角度和文字描述人偶的姿勢
- [SetPose](https://setpose.com/)：擺姿勢網站該有哪些功能
- [Shisei 姿勢](https://github.com/wquguru/shisei)：公開的姿勢圖庫
- [Spine Animation AI](https://github.com/GenielabsOpenSource/spine-animation-ai)：骨架階層、圖層和外皮的概念
- [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html)、[Mixamo](https://www.mixamo.com/)、[NTU RGB+D](https://rose1.ntu.edu.sg/dataset/actionRecognition/)：該有哪些動作。動作本身都是自己寫的

網站的介面使用 [shadcn/ui](https://ui.shadcn.com/)、[Base UI](https://base-ui.com/)、[Lucide](https://lucide.dev/) 和 [Inter](https://rsms.me/inter/)。

## English

Poses and motions of a cartoon figure, written as JSON. The proportions can be silly, but the joints only bend as far as a person's do.

- **[Site](https://lyle-stack.github.io/toonpose/):** browse the motions as small moving pictures, open one to see it in a scene, or put several for one person in a row with ＋, and press "Copy for AI" to get the motion, the settings and code that runs. For a new motion, copy the guide for an AI and paste back the JSON it writes. Everything is in the link and is never sent to a server. A head can be made of your own pictures: they stay in your browser, and a file of it goes into `headOfPictures` (see `examples/own-head.ts`). To run it yourself, use the four commands above.
- **Library:** `readScene` checks the JSON, `sample` gives the figure at a time, and `drawFigure` returns SVG. The same time always gives the same picture, so it can be rendered frame by frame. `chain` makes one motion out of several. See the example above, and `examples/` for more.
- **Motions:** there are 255 for one person and 40 for two, listed in [docs/motions.md](docs/motions.md). `LIBRARY` has them in groups and `MOTIONS` by name, for example `MOTIONS.backflip`. `PAIRS` has the ones for two, drawn with `pairAt` and `drawFigures`: see `examples/two.ts`. Some come with things around the figure, such as a chair or a hoop. `propsAt` gives them, and `"props": false` in the scene hides them all.
- **Light:** `light: { from: -60, time: "dusk" }` in `drawFigure` or in the scene gives everything a dark side and a real shadow on the ground, for day, dusk or night. See `examples/light.ts`.
- **3D:** `motionGlb(MOTIONS.walk)` gives a `.glb` that moves, for three.js, Blender and the like, and `pairGlb` one with two people. On the site it is "Download 3D (GLB)". The figure is made of stiff parts, not of one skin with a skeleton, and has the built-in head. The black lines are a second skin that only shows its far side: if the figure is all black in Blender, use Material Preview, and for Cycles `ink: 0`. See `examples/model.ts`.
- **All fields and ranges:** `aiGuide()`.

### Thanks

toonpose took ideas, but no code, models or pictures, from [mannequin.js](https://github.com/boytchev/mannequin.js), [SetPose](https://setpose.com/), [Shisei](https://github.com/wquguru/shisei) and [Spine Animation AI](https://github.com/GenielabsOpenSource/spine-animation-ai). Lists of what people do came from [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), [Mixamo](https://www.mixamo.com/) and [NTU RGB+D](https://rose1.ntu.edu.sg/dataset/actionRecognition/); the motions themselves are written here. The site is made with [shadcn/ui](https://ui.shadcn.com/), [Base UI](https://base-ui.com/), [Lucide](https://lucide.dev/) and [Inter](https://rsms.me/inter/).

## License

[MIT](LICENSE). See [third-party notices](THIRD-PARTY-NOTICES.md).
