# 使用說明

給寫程式的人和 AI agent。toonpose 是一個 TypeScript 套件：給它一個動作和一個時間，它回傳那一瞬間的 SVG 字串。沒有其他相依套件。

1. 在[動作目錄](motions.md)找動作，255 個單人和 40 個雙人的都有中英文名稱。
2. 沒看過就先畫出分解圖：`bun examples/strip.ts backflip`。人可以在網站上看，選好後按「複製給 AI」，會得到同樣設定的程式。
3. 照下面的範例接進自己的程式。目錄沒有的動作，照[自己寫動作](#自己寫動作)用 JSON 寫。

## 安裝

有打包工具，或直接用 Bun：先把 repo 下載到自己的專案旁邊，再裝那個資料夾。

```sh
git clone https://github.com/Lyle-Stack/toonpose.git ../toonpose
bun add ../toonpose
```

套件給的是 TypeScript 原始碼，用 Node 直接執行需要先打包。toonpose 更新後要重新執行一次 `bun add ../toonpose`。

一般網頁，沒有打包工具：在 toonpose 資料夾執行 `bun install` 和 `bun run build`，把 `dist/toonpose.js` 複製過去，用 `<script src="toonpose.js">` 載入，全部都在 `toonpose` 裡。

## 最短的例子

```ts
import { BODIES, MOTIONS, OUTFITS, drawFigure, propsAt, sample } from "toonpose";

const motion = MOTIONS.wave;
const body = BODIES.toon; // 或 BODIES.real（真人比例）
const time = 1; // 秒
const camera = { around: 25, above: 6 };

const { bones, mood, blink } = sample(motion, body, time);
const svg = drawFigure(bones, { body, camera, mood, blink, outfit: OUTFITS.tee, props: propsAt(motion, body, time) });
// 放進 <svg viewBox="-200 -400 400 460">
```

同一個時間永遠得到同一張圖，所以可以跳著畫、重畫，也可以逐格輸出影片。

## 範例

都在 [`examples/`](../examples)，可以直接執行，也有測試。

| 要做什麼 | 檔案 |
|---|---|
| 畫一個動作的共用函式，可以整個複製走 | [`draw.ts`](../examples/draw.ts) |
| 一張圖 | [`picture.ts`](../examples/picture.ts) |
| 一個動作的分解圖 | [`strip.ts`](../examples/strip.ts) |
| 逐格輸出 SVG，做影片用 | [`frames.ts`](../examples/frames.ts) |
| 沒有打包工具的網頁，`seek(秒)` 可以接時間軸 | [`page.html`](../examples/page.html) |
| 鏡頭不動，人物走過畫面 | [`walk-across.ts`](../examples/walk-across.ts) |
| 改現成的動作：邊走邊揮手、放慢、換表情 | [`change.ts`](../examples/change.ts) |
| 把幾個動作接成一段 | [`chain.ts`](../examples/chain.ts) |
| 打光：白天、黃昏、夜晚，光從哪邊來 | [`light.ts`](../examples/light.ts) |
| 兩個人一起做的動作 | [`two.ts`](../examples/two.ts) |
| 用 JSON 寫自己的動作，並檢查錯誤 | [`own-motion.ts`](../examples/own-motion.ts) |
| 換身材、衣服顏色、用程式畫的頭 | [`own-look.ts`](../examples/own-look.ts) |
| 用網站做好的頭（`my-head.json`） | [`own-head.ts`](../examples/own-head.ts) |
| 會動的 3D 檔（GLB） | [`model.ts`](../examples/model.ts) |

## 選動作

- `MOTIONS.名稱` 是動作本身。
- `LIBRARY.種類.名稱` 多了 `name`（中英文）、`moment`（最看得懂的那一秒）和 `around`（最適合的角度）。
- `motion.loop` 是 `true` 的會一直重複，`time` 可以超過 `motion.seconds`。其他的播完會停在最後的姿勢。

## 位置和鏡頭

- `drawFigure` 永遠把人物畫在 `0 0`：腳在 `0`，頭在上方（y 是負的）。
- `sample` 不會移動人物。走路、跳遠這類會離開原地的動作，走了多遠在 `travel(motion, body, time)`，單位和身體一樣。要用 `viewOf(camera).dot(...)` 換成畫面上的位置，不然腳會滑。
- 鏡頭跟著人走：人物畫在 `travel` 減 `follow` 的位置，地面和背景往反方向移動 `follow`。見 `draw.ts`。
- 鏡頭不動：人物直接畫在 `travel` 的位置。見 `walk-across.ts`。
- `frameOf(motion, body, camera)` 給放得下整個動作的範圍，拿來當 `viewBox`。它是照跟著走的鏡頭算的。
- `camera.around`：0 是正面，90 是人物的左側，-90 是右側，180 是背後。負的角度人物會朝畫面右邊。
- `camera.above`：從上往下看幾度，6 左右最自然。

## 物件

有些動作帶著椅子、球、手機。`propsAt` 給那一瞬間的物件，放進 `drawFigure` 的 `props`。不放就只畫人。物件會照身材自動縮放。物件寫了 `during: [從, 到]` 就只在那幾秒出現。

## 光線

```ts
import { TIMES } from "toonpose";

const light = { from: -60, time: "dusk" } as const;
drawFigure(bones, { body, camera, mood, outfit, light });
drawFigures(people, camera, light); // 兩個人共用一個光
// 背景底色用 TIMES.dusk.back，墨線在上面才看得清楚
```

- 不寫 `light` 就是平塗，地上也沒有影子。
- `from` 照畫面算，不管人物朝哪裡、鏡頭在哪裡：0 從鏡頭這邊來，-90 從畫面左邊，90 從右邊，180 從背後（背光）。
- `time`：`day`、`dusk`、`night`，不寫是白天。決定整體色調和暗面的深淺。
- `above`：光有多高，12 到 88 度。越低影子越長，不寫就用適合那個時間的高度。
- 有光就會自動畫出地上的影子，不要再自己加橢圓。影子可能比 `frameOf` 的範圍長，超出畫面的部分會被切掉。
- `headOfViews` 的頭和圖片檔也會跟著變暗、變色。自己寫的 `Head` 函式只會變色，要暗面可以用 `seen.view.lamp`。

## 自己的頭

在網站的場景裡選「頭：自己的」，把各個角度的圖片放進去，再按「下載頭的檔案」，會得到 `my-head.json`。圖片都在這個檔案裡。

```ts
import file from "./my-head.json";
import { drawFigure, headOfPictures } from "toonpose";

const head = headOfPictures(file); // 只做一次，不要每一格都做
drawFigure(bones, { body, camera, mood, outfit, head });
```

- 0 是正面，90 是從人物的左耳那邊看（圖片裡的臉朝左），-90 是右耳那邊，180 是背面。
- 只有一邊有圖時，另一邊用鏡射的。兩張圖中間用最近的一張。
- 背面沒有圖時，畫一個同髮色的後腦勺。
- 圖片是固定的，不會換表情，也不會眨眼。需要的話自己寫 `Head` 函式，或給 `headOfViews` 會照 `mood` 畫的函式。
- 一般網頁裡，先把每張圖的 `data:` 換成 `blob:` 網址再給 `headOfPictures`，每一格的 SVG 才不會很大。

自己寫這個檔案：`{ "hair": "#5a3a22", "views": { "0": { "src": "data:image/png;base64,…", "width": 400, "height": 512, "chin": [200, 512], "top": 0 } } }`。`chin` 是下巴在圖片上的位置，x 放在脖子中間；`top` 是頭頂的高度。

## 3D 檔（GLB）

```ts
import { writeFileSync } from "node:fs";
import { MOTIONS, OUTFITS, PAIRS, motionGlb, pairGlb } from "toonpose";

writeFileSync("walk.glb", motionGlb(MOTIONS.walk, { outfit: OUTFITS.sport }));
writeFileSync("handshake.glb", pairGlb(PAIRS.handshake)); // 兩個人：bodies、outfits、looks 各給兩個
```

會動的 glTF 2.0 檔，給 three.js、Blender 這類軟體用。在網站上按「下載 3D（GLB）」會得到同樣的檔案。一個大約 0.7 MB，`chain()` 接的長動作會更大。

- 單位是公尺，人物高 1.7（`height`），y 朝上，臉朝 z。腳踩在 0。
- 表情、眨眼、手形、翅膀和物件都在裡面。動畫只有一段，叫 `motion`，每秒 30 格（`fps`），中間會自動補。
- 循環的動作留在原地，可以一直重複。要真的往前走就用 `isMoving: true`，再用 `seconds` 決定走幾秒。其他動作本來就會移動。
- 墨線是外面一層只看得到背面的殼，材質叫 `ink`。three.js 直接就對。整個人變黑，就是軟體連正面也畫了：Blender 請切到「材質預覽」，或在實體模式的顯示選項打開 Backface Culling。Cycles 算圖沒有這個選項，刪掉 `ink` 材質的部分，或一開始就用 `ink: 0`。
- `isUnlit: true` 讓顏色不受燈光影響，看起來最接近平塗的圖。
- 頭是內建的，`look` 可以換膚色和髮色。`Head` 函式和 `my-head.json` 是平面的，放不進去。`light` 也不在檔案裡，請在那個軟體裡打燈。
- 大頭和長腿的頭很大，手舉過頭時有些動作的手會穿進頭裡（圖是把手畫在前面，3D 沒辦法）。`BODIES.real` 不會。
- 身體是一塊一塊的零件，不是一整張皮加骨架，所以不能套別的骨架動作。

## 改動作

- **循環加上別的動作**：`{ at: 0, loop: "walk", pose: { left: … } }`，`pose` 寫到的部位會取代循環裡的，其他照常。
- **接起來**：用 `chain()`，見下面。不要直接把兩個動作的 `keys` 併在一起，人物會滑回原點或倒著翻回來。

## 幾個動作接成一段

```ts
import { chain } from "toonpose";

const { motion, starts } = chain([
  { motion: "walk", seconds: 3 }, // 循環要寫做幾秒，不寫是一輪
  { motion: "sitDown" },
  { motion: "typing", seconds: 4 },
]);
```

- `motion` 和其他動作一樣用。`starts` 是每個動作從第幾秒開始，可以對旁白或字幕。
- 每個動作從前一個結束的位置和方向接下去，中間會自動花 0.35 到 0.6 秒換姿勢，前面有助跑的會久一點。要自己決定就傳第二個參數，例如 `chain([...], 0.5)`。
- 物件只在自己那一段出現，前後會淡入淡出。前後兩段用同一張椅子時，椅子會留著。
- `motion` 也可以放自己寫的動作。
- 只呼叫一次並留著結果，不要每一格都重新接。

在網站上按動作右上角的 ＋ 可以先試接，再按「複製給 AI」拿到同一段程式。

## 兩個人

```ts
import { BODIES, OUTFITS, PAIRS, drawFigures, followPair, pairAt, viewOf } from "toonpose";

const pair = PAIRS.handshake;
const bodies = [BODIES.toon, BODIES.toon] as const;
const outfits = [OUTFITS.tee, OUTFITS.jacket];
const camera = { around: 0, above: 6 };

const people = pairAt(pair, bodies, time).map(({ bones, mood, blink, props }, i) => ({ body: bodies[i], bones, mood, blink, props, outfit: outfits[i] }));
const eye = followPair(pair, bodies, time);
const [x, y] = viewOf(camera).dot([-eye[0], 0, -eye[2]]);
const svg = `<g transform="translate(${x} ${y})">${drawFigures(people, camera)}</g>`;
```

- 兩個人要一次畫完。分開畫的話，誰的手在誰前面會錯。
- `pairAt` 給的位置已經是兩個人在空間裡的位置，不用再加 `travel`。鏡頭看著 `followPair`，畫面範圍用 `framePair`。
- 第一個人在左邊，臉朝右。`camera.around` 是 0 時，從旁邊看到兩個人面對面。
- 兩個人要用同一種身材，衣服可以不同。身材不同時手可能碰不到對方。
- 秒數和循環看 `pair.a.seconds` 和 `pair.a.loop`，兩個人一樣長。
- `PAIR_LIBRARY.種類.名稱` 有 `name`、`moment` 和 `around`。
- 雙人動作還不能用 `chain()` 接起來，也不能寫在 `readScene()` 的 JSON 裡。要改現成的，看 [`src/pairs/`](../src/pairs) 怎麼寫。

## 自己寫動作

`aiGuide()` 回傳所有欄位、範圍和規則，內容由程式產生，永遠和程式一致：

```sh
bun -e 'import { aiGuide } from "toonpose"; console.log(aiGuide())'
```

照影片或描述做動作時：

1. 先找目錄裡最接近的，從它改比從零寫快。`JSON.stringify(MOTIONS.jab, null, 1)` 看它怎麼寫。
2. 用 `readScene(text)` 讀 JSON。寫錯的欄位會略過或拉回範圍內，並列在 `problems`，要是空的才算對。
3. 用 `pictureAt` 或 `strip` 畫出來，和原本的影片比對。卡通和真人比例都看。

常見的錯：

- 腿往前要寫 `"toward": 90`。預設是 0，會往旁邊張開。
- 手碰到身體或桌子用 `touch`，不要猜角度。
- 每個 `key` 要有 `over`（花幾秒到），不然會瞬間跳過去。前一個 `key` 有 `pass` 時例外。
- `go`、`whole` 和 `wings` 要在後面的每個姿勢重複寫，不然會滑回去、翻回來或消失。

## 注意

- 名稱都是英文 id，拼錯在 TypeScript 會直接報錯。
- 畫一張大約要 5 毫秒。即時播放一個人很順，同時播幾十個會變慢，請先輸出成圖片。
- 每個動作第一次用 `travel` 時要先算一次，最久約 0.1 秒，之後會記住。條件是傳同一個 `motion` 和 `body` 物件，不要每一格都重新產生。
