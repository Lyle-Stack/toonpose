# 動作目錄

單人 255 個，用法是 `MOTIONS.backflip`。[雙人](#雙人) 40 個，用法是 `PAIRS.handshake`。這個檔案由 `bun run catalogue` 產生，不要手改。

- **播放**：循環會一直重複，一次會停在最後的姿勢。
- **移動**：會離開原地。畫的時候要用 `travel()`，雙人用 `followPair()`，見[使用說明](usage.md#位置和鏡頭)。
- **代表瞬間、角度**：最看得懂的那一秒，和最適合的 `camera.around`。

## 走路跑步 `walks`（25）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `walk` | 走路 | Walk | 循環 | 1.05 | 會 |  | 0.02 | 65 |
| `run` | 跑步 | Run | 循環 | 0.66 | 會 |  | 0.08 | 65 |
| `sprint` | 全力衝刺 | Sprint | 循環 | 0.63 | 會 |  | 0.05 | -65 |
| `jog` | 慢跑 | Jog | 循環 | 0.72 | 會 |  | 0.08 | -60 |
| `runInPlace` | 原地跑 | Run in place | 循環 | 0.64 |  |  | 0.5 | -45 |
| `runSkidStop` | 跑步急剎 | Skid to a stop | 一次 | 3.4 | 會 |  | 1.6 | -65 |
| `runStart` | 起跑 | Start to run | 一次 | 2.8 | 會 |  | 0.72 | -65 |
| `runTurnBack` | 跑到一半回頭跑 | Turn and run back | 一次 | 3.6 | 會 |  | 1.55 | -60 |
| `walkHop` | 走著走著跳起來 | Hop on the way | 一次 | 4 | 會 |  | 1.93 | -65 |
| `skip` | 蹦蹦跳跳走 | Skip | 循環 | 1.2 | 會 |  | 0.3 | -60 |
| `sneak` | 躡手躡腳 | Sneak | 循環 | 1.9 | 會 |  | 0.55 | -55 |
| `tiredWalk` | 累到拖著走 | Dragging along | 循環 | 1.8 | 會 |  | 0.3 | -60 |
| `proudWalk` | 抬頭挺胸大步走 | Proud walk | 循環 | 1.15 | 會 |  | 0.02 | -60 |
| `sadWalk` | 垂頭喪氣走 | Sad walk | 循環 | 1.6 | 會 |  | 0.3 | -60 |
| `walkBackward` | 倒退走 | Walk backward | 循環 | 1.05 | 會 |  | 0.3 | -60 |
| `walkPhone` | 邊走邊看手機 | Walk and look at the phone | 循環 | 1.25 | 會 | phone | 0.3 | -45 |
| `limp` | 一拐一拐走 | Limp | 循環 | 1.35 | 會 |  | 0.9 | -55 |
| `march` | 踏步行進 | March | 循環 | 1.1 | 會 |  | 0.85 | -60 |
| `tiptoe` | 踮腳走 | On tiptoe | 循環 | 1 | 會 |  | 0.3 | -55 |
| `climbStairs` | 爬樓梯 | Up the stairs | 循環 | 1.4 | 會 | stairs | 0.1 | -65 |
| `carryBox` | 抱著箱子走 | Carry a box | 循環 | 1.2 | 會 | box | 0.02 | -50 |
| `pushWall` | 用力推東西 | Push something heavy | 循環 | 1.7 | 會 | block | 0.4 | -65 |
| `pullRope` | 用力拉繩子 | Pull a rope | 循環 | 1.4 |  | rope | 0.3 | -65 |
| `trip` | 絆倒踉蹌 | Trip | 一次 | 3.6 | 會 |  | 1.62 | -65 |
| `slip` | 踩到滑倒 | Slip | 一次 | 3.8 | 會 |  | 1.75 | -65 |

## 跳躍 `jumps`（18）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `jump` | 跳 | Jump | 一次 | 2.5 |  |  | 1.08 | 25 |
| `jumpBack` | 往後跳 | Jump back | 一次 | 2.3 | 會 |  | 0.95 | -65 |
| `startle` | 頓一下被嚇到 | Startled | 一次 | 3.2 |  |  | 0.75 | 25 |
| `startleJump` | 嚇到往後彈開 | Scared off | 一次 | 2.8 | 會 |  | 0.72 | -45 |
| `longJump` | 助跑跳遠 | Long jump | 一次 | 4.1 | 會 | sandpit | 1.7 | -75 |
| `sandLanding` | 跳進沙坑，坐著滑進去 | Slide into the sand | 一次 | 4.5 | 會 | sandpit | 2.75 | -65 |
| `jumpJoy` | 開心跳起來 | Jump for joy | 一次 | 2.8 |  |  | 0.95 | -25 |
| `standingLongJump` | 立定跳遠 | Standing long jump | 一次 | 2.5 | 會 |  | 0.95 | -65 |
| `hurdle` | 跨欄 | Hurdle | 一次 | 3.6 | 會 | hurdle | 1.62 | -60 |
| `leapSplit` | 大跨步飛躍 | Grand leap | 一次 | 3.5 | 會 |  | 1.68 | -75 |
| `hopOneLeg` | 單腳跳 | Hop on one leg | 循環 | 0.58 |  |  | 0.28 | -40 |
| `jumpDown` | 從高處跳下來 | Jump down | 一次 | 2.4 | 會 | block | 0.9 | -60 |
| `jumpOnBox` | 跳上箱子 | Box jump | 一次 | 2.4 | 會 | block | 0.95 | -60 |
| `tuckJump` | 抱膝跳 | Tuck jump | 一次 | 2.3 |  |  | 0.95 | -50 |
| `starJump` | 大字跳 | Star jump | 一次 | 2.3 |  |  | 0.95 | -10 |
| `spinJump` | 跳起來轉一圈 | Spin jump | 一次 | 2.3 |  |  | 0.9 | 25 |
| `jumpRope` | 跳繩 | Jump rope | 循環 | 0.6 |  | jumpRope | 0.3 | -25 |
| `trampoline` | 彈跳床連跳 | Trampoline | 循環 | 1.3 |  | trampoline | 0.66 | -25 |

## 翻滾空翻 `rolls`（22）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `rollForward` | 前滾翻 | Forward roll | 一次 | 2.5 | 會 |  | 0.95 | -75 |
| `rollBackward` | 後滾翻 | Backward roll | 一次 | 2.5 | 會 |  | 1.1 | -75 |
| `rollSide` | 側面翻滾 | Roll sideways | 一次 | 2.7 | 會 |  | 1.15 | -20 |
| `frontflip` | 前空翻 | Front flip | 一次 | 2.4 | 會 |  | 0.95 | -75 |
| `backflip` | 後空翻 | Backflip | 一次 | 2.4 | 會 |  | 0.98 | -75 |
| `sideflip` | 側空翻 | Side flip | 一次 | 2.4 | 會 |  | 0.98 | 0 |
| `cartwheel` | 側手翻 | Cartwheel | 一次 | 2.5 | 會 |  | 1.1 | 0 |
| `aerial` | 無手側翻 | Aerial | 一次 | 2.5 | 會 |  | 1.02 | 0 |
| `rollShoulder` | 從高處落地護身滾 | Land and roll | 一次 | 2.9 | 會 | block | 1.7 | -65 |
| `diveRoll` | 飛撲滾翻 | Dive roll | 一次 | 3.4 | 會 |  | 1.66 | -70 |
| `backflipStretched` | 直體後空翻 | Layout backflip | 一次 | 2.4 | 會 |  | 0.98 | -75 |
| `flipTwist` | 空翻加轉體 | Flip with a twist | 一次 | 2.4 | 會 |  | 1.04 | -60 |
| `doubleBackflip` | 連兩圈後空翻 | Double backflip | 一次 | 2.6 | 會 |  | 1.1 | -75 |
| `roundOff` | 側翻內轉 | Round-off | 一次 | 3.4 | 會 |  | 1.5 | 0 |
| `backHandspring` | 後手翻 | Back handspring | 一次 | 2.9 | 會 |  | 1.25 | -75 |
| `frontHandspring` | 前手翻 | Front handspring | 一次 | 3 | 會 |  | 1.62 | -75 |
| `butterfly` | 旋子（身體打橫飛轉） | Butterfly twist | 一次 | 2.3 | 會 |  | 1 | -20 |
| `corkscrew` | 螺旋空翻 | Corkscrew | 一次 | 2.5 | 會 |  | 1.04 | -40 |
| `kipUp` | 鯉魚打挺 | Kip-up | 一次 | 2.3 | 會 |  | 1.12 | -75 |
| `dodgeRoll` | 閃避翻滾 | Dodge roll | 一次 | 1.9 | 會 |  | 0.7 | -60 |
| `wallFlip` | 踩牆後空翻 | Wall flip | 一次 | 3 | 會 | wall | 1.75 | -65 |
| `slide` | 滑鏟 | Slide | 一次 | 4 | 會 |  | 1.75 | -65 |

## 武術與打鬥 `fights`（30）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `horseStance` | 馬步 | Horse stance | 一次 | 3 |  |  | 0 | -20 |
| `bowStance` | 弓步 | Bow stance | 一次 | 3 |  |  | 0 | -55 |
| `craneStance` | 金雞獨立 | Crane stance | 一次 | 3 |  |  | 0 | -30 |
| `dropStance` | 仆步 | Drop stance | 一次 | 3 |  |  | 0 | 0 |
| `emptyStance` | 虛步 | Empty stance | 一次 | 3 |  |  | 0 | -50 |
| `fightStance` | 備戰小跳步 | Ready to fight | 循環 | 0.72 |  |  | 0 | -50 |
| `salute` | 抱拳行禮 | Fist and palm salute | 一次 | 3 |  |  | 1.2 | -25 |
| `jab` | 直拳 | Jab | 一次 | 1.4 |  |  | 0.55 | -55 |
| `punchCombo` | 左右連打 | One, two, three | 一次 | 2.3 |  |  | 0.66 | -55 |
| `uppercut` | 上鉤拳 | Uppercut | 一次 | 1.7 |  |  | 0.66 | -55 |
| `hook` | 勾拳 | Hook | 一次 | 1.5 |  |  | 0.56 | -45 |
| `elbowStrike` | 肘擊 | Elbow | 一次 | 1.5 |  |  | 0.56 | -50 |
| `kneeStrike` | 膝擊 | Knee | 一次 | 1.6 |  |  | 0.6 | -60 |
| `frontKick` | 前踢 | Front kick | 一次 | 1.7 |  |  | 0.68 | -65 |
| `sideKick` | 側踢 | Side kick | 一次 | 1.9 |  |  | 0.8 | -20 |
| `roundhouse` | 迴旋踢 | Roundhouse kick | 一次 | 1.9 |  |  | 0.76 | -40 |
| `axeKick` | 下壓踢 | Axe kick | 一次 | 1.8 |  |  | 0.74 | -65 |
| `backKick` | 後踢 | Back kick | 一次 | 1.9 |  |  | 0.86 | -65 |
| `sweep` | 掃堂腿 | Leg sweep | 一次 | 2 | 會 |  | 0.85 | -30 |
| `flyingKick` | 飛踢 | Flying kick | 一次 | 3.1 | 會 |  | 1.68 | -65 |
| `tornadoKick` | 旋風踢 | Tornado kick | 一次 | 2.1 | 會 |  | 1 | -40 |
| `kick540` | 轉一圈半空中踢 | 540 kick | 一次 | 2.4 | 會 |  | 1.04 | -40 |
| `block` | 格擋 | Block | 一次 | 1.7 |  |  | 0.55 | -45 |
| `dodge` | 側身閃躲 | Slip aside | 一次 | 1.6 |  |  | 0.5 | -20 |
| `leanBackDodge` | 後仰閃躲 | Lean back and dodge | 一次 | 2.9 |  |  | 1.2 | -75 |
| `taiChi` | 太極 | Tai chi | 循環 | 4 |  |  | 0 | -30 |
| `hitReact` | 被打中後退 | Take a hit | 一次 | 2.2 | 會 |  | 0.42 | -60 |
| `knockdown` | 被打飛倒地 | Knocked down | 一次 | 2.4 | 會 |  | 0.75 | -65 |
| `swordSlash` | 揮劍 | Sword slash | 一次 | 1.9 |  | sword | 0.86 | -40 |
| `drawBow` | 拉弓射箭 | Draw a bow | 一次 | 3 |  | bow, arrow | 1.2 | 0 |

## 遊戲與英雄 `heroes`（18）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `superLanding` | 單膝手撐地落地 | Hero landing | 一次 | 3.3 | 會 |  | 1.3 | -35 |
| `powerUp` | 集氣爆發 | Power up | 循環 | 1.2 |  |  | 0.3 | 15 |
| `energyBlast` | 雙手發波 | Energy blast | 一次 | 3.1 | 會 |  | 1.5 | -50 |
| `castSpell` | 施法 | Cast a spell | 一次 | 3 | 會 |  | 1.36 | -30 |
| `victory` | 勝利姿勢 | Victory pose | 一次 | 3 |  |  | 1 | 20 |
| `defeat` | 戰敗跪地 | Defeated | 一次 | 3.2 |  |  | 1.9 | -50 |
| `wallRun` | 踩牆跑 | Wall run | 一次 | 3.2 | 會 | wall | 1.66 | -30 |
| `vault` | 單手翻越障礙 | Vault over | 一次 | 3.1 | 會 | block | 1.62 | -50 |
| `ledgeHang` | 掛在懸崖邊 | Hang from a ledge | 循環 | 2 |  | block | 0.3 | -125 |
| `climbUp` | 爬上平台 | Climb up | 一次 | 3 | 會 | block | 1.2 | -115 |
| `climbLadder` | 爬梯子 | Climb a ladder | 循環 | 1.6 | 會 | ladder | 0.2 | -115 |
| `climbRope` | 爬繩子 | Climb a rope | 循環 | 1.8 | 會 | rope | 0.5 | -95 |
| `crouchHide` | 蹲著躲起來偷看 | Hide and peek | 循環 | 3.7 |  |  | 1.5 | -35 |
| `crawl` | 匍匐前進 | Crawl | 循環 | 1.4 | 會 |  | 0.35 | -45 |
| `swimFree` | 自由式 | Front crawl | 循環 | 1.4 | 會 |  | 0.3 | -60 |
| `swimFrog` | 蛙式 | Breaststroke | 循環 | 1.7 | 會 |  | 0.75 | -50 |
| `pickItem` | 撿起東西舉高 | Found something | 一次 | 3.3 |  | gem | 2 | -20 |
| `dance` | 開心跳舞 | Dance | 循環 | 2 |  |  | 0.25 | 15 |

## 天空 `sky`（18）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `wingsOpen` | 翅膀張開 | Open the wings | 一次 | 2.6 |  |  | 1.1 | 20 |
| `wingsFold` | 翅膀收起 | Fold the wings | 一次 | 2 |  |  | 0.75 | 20 |
| `takeOff` | 蹲下拍翅起飛 | Take off | 一次 | 2.8 |  |  | 1.5 | -40 |
| `hoverWings` | 拍翅停在空中 | Hover | 循環 | 0.9 |  |  | 0 | 25 |
| `flyWings` | 拍翅往前飛 | Fly | 循環 | 1.1 | 會 |  | 0 | -50 |
| `glideWings` | 張開翅膀滑翔 | Glide | 循環 | 3.2 | 會 |  | 0.8 | -40 |
| `glideArms` | 雙手張開滑行 | Glide on open arms | 循環 | 3.2 | 會 |  | 0.8 | -40 |
| `landWings` | 收翅降落 | Land and fold | 一次 | 3.1 | 會 |  | 1.15 | -45 |
| `softLanding` | 慢慢飄下來落地 | Float down | 一次 | 4.2 |  |  | 1.4 | 25 |
| `diveWings` | 收翅俯衝 | Dive | 一次 | 2.8 | 會 |  | 1.15 | -55 |
| `flyTurn` | 側身轉彎 | Bank and turn | 一次 | 2.5 | 會 |  | 1.1 | -35 |
| `flyLoop` | 空中翻一圈 | Loop the loop | 一次 | 2.8 | 會 |  | 1.2 | -65 |
| `flyHero` | 單手向前飛 | Fly with one fist | 循環 | 2 | 會 |  | 0 | -50 |
| `hoverHero` | 空中抱胸俯看 | Hover with folded arms | 循環 | 3 |  |  | 0 | -20 |
| `skydive` | 跳傘自由落體 | Skydive | 循環 | 1.8 |  |  | 0.2 | -35 |
| `parachute` | 拉開降落傘飄降 | Under a parachute | 循環 | 3.2 |  | parachute | 0 | 20 |
| `fallFlail` | 往下掉手腳亂揮 | Fall and flail | 循環 | 1 |  |  | 0.1 | -50 |
| `floatSpace` | 太空漂浮 | Float in space | 循環 | 6 |  |  | 1.5 | -25 |

## 球類 `balls`（20）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `dribble` | 原地運球 | Dribble | 循環 | 0.62 |  | basketball | 0.3 | -35 |
| `dribbleRun` | 跑著運球 | Dribble on the run | 循環 | 0.66 | 會 | basketball | 0.1 | -65 |
| `crossover` | 左右換手運球 | Crossover | 循環 | 1.2 |  | basketball | 0.28 | -15 |
| `jumpShot` | 跳投 | Jump shot | 一次 | 3.4 | 會 | hoop, basketball | 1.12 | -60 |
| `freeThrow` | 罰球 | Free throw | 一次 | 3.7 |  | hoop, basketball | 1.45 | -60 |
| `layup` | 上籃 | Layup | 一次 | 3.82 | 會 | hoop, basketball | 2.1 | -60 |
| `dunk` | 灌籃 | Dunk | 一次 | 4.22 | 會 | hoop, basketball | 2.18 | -60 |
| `passChest` | 胸前傳球 | Chest pass | 一次 | 1.9 | 會 | basketball | 0.8 | -55 |
| `catchBall` | 接球 | Catch | 一次 | 2.2 | 會 | basketball | 0.86 | -55 |
| `defendSlide` | 防守滑步 | Defensive slide | 循環 | 0.54 | 會 |  | 0.1 | 0 |
| `spinBall` | 手指轉球 | Spin the ball | 循環 | 1 |  | basketball | 0 | 15 |
| `soccerKick` | 踢足球 | Kick a football | 一次 | 2.6 | 會 | football | 1.6 | -60 |
| `header` | 頭槌 | Header | 一次 | 2.4 |  | football | 0.98 | -60 |
| `volleyServe` | 排球發球 | Volleyball serve | 一次 | 2.5 |  | volleyball | 1.3 | -50 |
| `spike` | 排球扣殺 | Volleyball spike | 一次 | 3 | 會 | volleyball | 1.66 | -55 |
| `pitch` | 棒球投球 | Pitch | 一次 | 2.8 | 會 | baseball | 1.44 | -55 |
| `batSwing` | 棒球揮棒 | Swing a bat | 一次 | 2.7 | 會 | bat, baseball | 1.16 | 0 |
| `tennisSwing` | 網球正拍 | Tennis forehand | 一次 | 2.5 | 會 | racket, tennisBall | 1.12 | -40 |
| `golfSwing` | 高爾夫揮桿 | Golf swing | 一次 | 3 | 會 | golfClub, tennisBall | 1.62 | 0 |
| `bowling` | 打保齡球 | Bowling | 一次 | 3.3 | 會 | bowlingBall | 1.86 | -60 |

## 健身體操 `gym`（22）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `jumpingJack` | 開合跳 | Jumping jack | 循環 | 0.82 |  |  | 0.42 | 0 |
| `highKnees` | 高抬腿 | High knees | 循環 | 0.56 |  |  | 0 | -60 |
| `buttKicks` | 後踢腿跑 | Butt kicks | 循環 | 0.56 |  |  | 0 | -60 |
| `squat` | 深蹲 | Squat | 循環 | 2.2 |  |  | 1.1 | -55 |
| `lunge` | 弓箭步蹲 | Lunges | 循環 | 3.6 |  |  | 0.75 | -60 |
| `pushUp` | 伏地挺身 | Push-ups | 循環 | 1.5 |  |  | 0 | -60 |
| `sitUp` | 仰臥起坐 | Sit-ups | 循環 | 2.1 |  |  | 0.9 | -60 |
| `plank` | 棒式 | Plank | 一次 | 3 |  |  | 0 | -60 |
| `mountainClimber` | 登山跑 | Mountain climbers | 循環 | 0.7 |  |  | 0 | -60 |
| `burpee` | 波比跳 | Burpees | 循環 | 3.1 |  |  | 2.55 | -60 |
| `handstand` | 倒立 | Handstand | 一次 | 3 |  |  | 0 | -45 |
| `bridge` | 下腰拱橋 | Bridge | 一次 | 3 |  |  | 0 | -65 |
| `splits` | 劈腿 | Splits | 一次 | 3 |  |  | 0 | 0 |
| `armCircles` | 手臂繞圈 | Arm circles | 循環 | 1.2 |  |  | 0.3 | -20 |
| `sideBend` | 側彎伸展 | Side bends | 循環 | 3.8 |  |  | 0.9 | 0 |
| `toeTouch` | 彎腰摸腳尖 | Toe touches | 循環 | 2.6 |  |  | 1.1 | -70 |
| `quadStretch` | 單腳站拉大腿 | Quad stretch | 一次 | 3 |  |  | 0 | -70 |
| `yogaTree` | 瑜珈樹式 | Tree pose | 一次 | 3 |  |  | 0 | 0 |
| `pullUp` | 引體向上 | Pull-ups | 循環 | 2 |  | bar | 0.9 | -20 |
| `dumbbell` | 啞鈴彎舉 | Dumbbell curls | 循環 | 2 |  | dumbbell | 0.6 | -30 |
| `deadlift` | 硬舉 | Deadlift | 一次 | 3.6 |  | barbell | 2 | -40 |
| `hulaHoop` | 搖呼拉圈 | Hula hoop | 循環 | 0.9 |  | hulaHoop | 0 | 15 |

## 辦公室 `office`（26）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `sitDown` | 走到椅子坐下 | Sit down | 一次 | 3.8 | 會 | chair | 2.55 | 20 |
| `standUp` | 從椅子站起來 | Stand up | 一次 | 2 | 會 | chair | 0.95 | -50 |
| `sitCrossLeg` | 坐著翹腳 | Legs crossed | 一次 | 3 |  | chair | 0 | -5 |
| `shakeLeg` | 坐著抖腳 | Shake a leg | 循環 | 0.2 |  | chair | 0 | 35 |
| `typing` | 打字 | Type | 循環 | 1.25 |  | chair, desk, laptop | 0 | 40 |
| `mouse` | 用滑鼠看螢幕 | Use the mouse | 循環 | 3 |  | chair, desk, laptop, mouse | 0.6 | -35 |
| `thinkAtDesk` | 撐著下巴想事情 | Think at the desk | 一次 | 3 |  | chair, desk | 0 | -30 |
| `sleepAtDesk` | 趴在桌上睡 | Asleep on the desk | 循環 | 3.2 |  | chair, desk | 0 | 50 |
| `nodOff` | 坐著打瞌睡點頭 | Nod off | 循環 | 3.4 |  | chair | 1.6 | 25 |
| `stretchChair` | 坐著伸懶腰 | Stretch in the chair | 一次 | 3 |  | chair | 1.2 | 20 |
| `leanBack` | 雙手抱頭往後靠 | Lean back, hands behind the head | 一次 | 3 |  | chair | 0 | 25 |
| `slideDown` | 癱在椅子上 | Slumped in the chair | 一次 | 3 |  | chair | 0 | -50 |
| `spinChair` | 坐旋轉椅轉圈 | Spin the chair | 循環 | 1.8 |  | chair | 0.1 | 0 |
| `phoneCall` | 講電話 | On the phone | 循環 | 3.6 |  | phone | 0 | 25 |
| `phoneShoulder` | 夾著電話打字 | Phone on the shoulder | 循環 | 0.98 |  | chair, desk, laptop, phone | 0 | -35 |
| `write` | 寫字 | Write | 循環 | 1.6 |  | chair, desk, pen | 0.3 | 40 |
| `readPaper` | 看文件 | Read a paper | 循環 | 3.6 |  | paper | 0 | -30 |
| `drinkCoffee` | 喝咖啡 | Drink coffee | 一次 | 3.2 |  | cup | 1.15 | -30 |
| `present` | 站著簡報指螢幕 | Give a presentation | 循環 | 3.5 |  | board | 0.1 | 15 |
| `raiseHand` | 舉手發言 | Raise a hand | 一次 | 2.8 |  |  | 1 | 20 |
| `nodAgree` | 點頭同意 | Nod | 循環 | 1.7 |  |  | 0.3 | 25 |
| `headDesk` | 頭撞桌子崩潰 | Bang the head on the desk | 循環 | 1.1 |  | chair, desk | 0.5 | 50 |
| `slamDesk` | 拍桌站起來 | Slam the desk | 一次 | 2.8 | 會 | chair, desk | 1.05 | 40 |
| `carryPapers` | 抱著一疊文件走 | Carry a stack of papers | 循環 | 1.05 | 會 | papers | 0.1 | -55 |
| `checkWatch` | 看手錶 | Check the time | 一次 | 2.7 |  |  | 1.1 | 20 |
| `packUp` | 背包包下班 | Pack up and go | 一次 | 4.2 | 會 | bag | 1.15 | -40 |

## 日常生活 `life`（25）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `sleepBed` | 躺著睡覺 | Asleep | 循環 | 3.6 |  |  | 0 | -60 |
| `wakeStretch` | 起床伸懶腰 | Wake up and stretch | 一次 | 3.9 |  |  | 2.1 | -50 |
| `yawn` | 打哈欠 | Yawn | 一次 | 3 |  |  | 1.3 | 20 |
| `brushTeeth` | 刷牙 | Brush the teeth | 循環 | 0.5 |  | toothbrush | 0 | -25 |
| `washFace` | 洗臉 | Wash the face | 循環 | 0.7 |  |  | 0 | -35 |
| `eatNoodles` | 吃麵 | Eat noodles | 循環 | 2.8 |  | chair, desk, bowl, chopsticks | 0.9 | -35 |
| `drink` | 喝水 | Drink | 一次 | 2.8 |  | cup | 1.2 | -30 |
| `cook` | 炒菜 | Cook in a pan | 循環 | 0.9 |  | pan | 0.3 | -30 |
| `sweepFloor` | 掃地 | Sweep the floor | 循環 | 1.4 |  | broom | 0 | 20 |
| `openDoor` | 開門走進去 | Open the door | 一次 | 4.4 | 會 | door | 1.55 | -150 |
| `knock` | 敲門 | Knock on the door | 一次 | 2.6 |  | door | 0.9 | -115 |
| `umbrella` | 撐傘走路 | Walk with an umbrella | 循環 | 1.05 | 會 | umbrella | 0.1 | -50 |
| `selfie` | 自拍 | Take a selfie | 一次 | 2.8 |  | phone | 1.2 | 15 |
| `scrollPhone` | 滑手機 | Scroll on the phone | 循環 | 2.4 |  | phone | 0 | -25 |
| `takePhoto` | 拿相機拍照 | Take a photo | 一次 | 2.6 |  | camera | 1.2 | -35 |
| `sitFloor` | 坐在地上 | Sit on the floor | 一次 | 3 |  |  | 0 | -50 |
| `sitHugKnees` | 抱膝坐 | Hug the knees | 一次 | 3 |  |  | 0 | -45 |
| `crossLegFloor` | 盤腿坐 | Sit cross-legged | 一次 | 3 |  |  | 0 | 15 |
| `kneel` | 跪坐 | Sit on the heels | 一次 | 3 |  |  | 0 | -45 |
| `lieSide` | 側躺撐頭 | Lie on one side | 一次 | 3 |  |  | 0 | 0 |
| `leanWall` | 靠牆站 | Lean on a wall | 一次 | 3 |  | wall | 0 | -50 |
| `wearJacket` | 穿外套 | Put on a jacket | 一次 | 3.3 |  |  | 0.8 | 20 |
| `tieShoe` | 蹲下綁鞋帶 | Tie a shoe | 一次 | 3 | 會 |  | 1.2 | -50 |
| `sneeze` | 打噴嚏 | Sneeze | 一次 | 3.1 |  |  | 1.2 | -35 |
| `ride` | 騎腳踏車 | Ride a bicycle | 循環 | 1 | 會 | bicycle | 0.1 | -65 |

## 情緒手勢 `feelings`（31）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `wave` | 揮手 | Wave | 一次 | 3.9 |  |  | 1 | 25 |
| `touchNose` | 摸鼻子 | Touch nose | 一次 | 3.8 |  |  | 1.2 | 25 |
| `foldArms` | 抱胸 | Fold arms | 一次 | 4.2 |  |  | 1.5 | 25 |
| `walkInAndWave` | 走進來揮手 | Walk in, wave | 一次 | 6 | 會 |  | 3.6 | 25 |
| `thinking` | 摸下巴想 | Thinking | 循環 | 3.2 |  |  | 0 | 25 |
| `idea` | 想到了！ | Got it! | 一次 | 2.7 |  |  | 1.1 | 20 |
| `cheerLoop` | 歡呼 | Cheer | 循環 | 0.8 |  |  | 0.2 | 15 |
| `clap` | 拍手 | Clap | 循環 | 0.7 |  |  | 0 | -25 |
| `laugh` | 笑到彎腰 | Laugh out loud | 循環 | 0.9 |  |  | 0.15 | -30 |
| `cry` | 擦眼淚 | Wipe the tears | 循環 | 1.2 |  |  | 0 | 25 |
| `angryStomp` | 生氣跺腳 | Stomp | 循環 | 0.8 |  |  | 0 | -35 |
| `shrug` | 聳肩攤手 | Shrug | 一次 | 2.95 |  |  | 1 | 15 |
| `facepalm` | 摀臉 | Facepalm | 一次 | 2.95 |  |  | 1.2 | 25 |
| `shakeHead` | 搖頭說不 | Shake the head | 循環 | 1 |  |  | 0.25 | 15 |
| `no` | 雙手打叉 | No way | 一次 | 2.8 |  |  | 1 | 0 |
| `stopHand` | 伸手擋住（停） | Stop | 一次 | 2.8 |  |  | 0.9 | -30 |
| `hush` | 噓 | Hush | 一次 | 2.95 |  |  | 1 | 25 |
| `bow` | 鞠躬 | Bow | 一次 | 2.5 |  |  | 1.1 | -60 |
| `beg` | 雙手合十拜託 | Please! | 循環 | 0.8 |  |  | 0 | -25 |
| `thumbsUp` | 比讚 | Thumbs up | 一次 | 2.85 |  |  | 0.9 | 20 |
| `peace` | 比YA | Peace | 一次 | 2.85 |  |  | 0.9 | 15 |
| `heart` | 比愛心 | Heart | 一次 | 2.95 |  |  | 1.1 | 0 |
| `handsOnHips` | 插腰 | Hands on hips | 一次 | 2.95 |  |  | 1 | 15 |
| `lookAround` | 四處張望 | Look around | 循環 | 3.2 |  |  | 0.7 | 0 |
| `headache` | 抱頭煩惱 | Head in the hands | 循環 | 1.6 |  |  | 0 | 15 |
| `shiver` | 冷到發抖 | Shiver | 循環 | 0.64 |  |  | 0 | 15 |
| `hot` | 熱到搧風 | Too hot | 循環 | 1.2 |  |  | 0.1 | 20 |
| `faint` | 昏倒 | Faint | 一次 | 2.8 | 會 |  | 1.05 | -60 |
| `whisper` | 講悄悄話 | Whisper | 一次 | 3.35 |  |  | 1.1 | -25 |
| `callOver` | 招手叫人過來 | Come here | 循環 | 0.8 |  |  | 0 | -30 |
| `pointUp` | 指向上方 | Point up | 一次 | 2.95 |  |  | 1 | 20 |

## 雙人

兩個人一起做的動作，畫法見[使用說明](usage.md#兩個人)。

### 打招呼 `greet`（8）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `handshake` | 握手 | Handshake | 一次 | 3.8 |  |  | 2 | 0 |
| `highFive` | 擊掌 | High five | 一次 | 2 |  |  | 0.86 | 0 |
| `fistBump` | 碰拳 | Fist bump | 一次 | 2 |  |  | 0.86 | 0 |
| `hug` | 擁抱 | Hug | 一次 | 3.6 |  |  | 2 | -20 |
| `armsAround` | 搭肩 | Arms around shoulders | 循環 | 2.4 |  |  | 0 | 0 |
| `sayGoodbye` | 揮手道別 | Wave goodbye | 一次 | 4.4 |  |  | 1 | 0 |
| `bowing` | 鞠躬回禮 | Bow to each other | 一次 | 4 |  |  | 2.4 | 0 |
| `comfort` | 拍背安慰 | Pat on the back | 循環 | 1.2 |  |  | 0.3 | 0 |

### 對話 `talk`（8）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `chat` | 面對面聊天 | Chat | 循環 | 4.8 |  |  | 0.4 | 0 |
| `argue` | 吵架 | Argue | 循環 | 2.4 |  |  | 0.3 | 0 |
| `tellSecret` | 說悄悄話 | Tell a secret | 一次 | 4 |  |  | 1.4 | 0 |
| `scold` | 指責與低頭 | Scold | 循環 | 2 |  |  | 0.25 | 0 |
| `holdBack` | 勸架拉住 | Hold somebody back | 循環 | 1.2 |  |  | 0.3 | 0 |
| `laughTogether` | 一起大笑 | Laugh together | 循環 | 1.6 |  |  | 0.2 | 0 |
| `explain` | 解釋與點頭 | Explain | 循環 | 3.2 |  |  | 0.5 | 0 |
| `selfieTogether` | 自拍合照 | Selfie together | 一次 | 3.2 |  | phone | 1.4 | 0 |

### 打鬥 `clash`（9）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `punched` | 出拳被打 | Punch and hit | 一次 | 2.6 |  |  | 0.84 | -40 |
| `kickedDown` | 踢中倒地 | Kick to the floor | 一次 | 2.8 |  |  | 0.72 | 0 |
| `blockCounter` | 格擋反擊 | Block and hit back | 一次 | 2.6 |  |  | 0.72 | -25 |
| `dodgePunch` | 閃躲 | Dodge a punch | 一次 | 2.6 |  |  | 0.72 | -25 |
| `shoulderThrow` | 過肩摔 | Shoulder throw | 一次 | 3 |  |  | 1.1 | 0 |
| `shove` | 推開 | Push away | 一次 | 2.4 |  |  | 0.72 | 0 |
| `breakFree` | 掐脖掙脫 | Break free | 一次 | 3.2 |  |  | 0.9 | 0 |
| `swordFight` | 對劍 | Sword fight | 循環 | 2.4 |  | sword | 0.5 | 0 |
| `helpUp` | 擊倒後拉起 | Knock down and help up | 一次 | 4.4 |  |  | 2.3 | 0 |

### 合作 `team`（8）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `handOver` | 遞東西 | Hand something over | 一次 | 3.4 |  | box | 1.35 | 0 |
| `carryTogether` | 一起搬箱子 | Carry a box together | 循環 | 1.05 | 會 | box | 0.3 | 0 |
| `piggyback` | 背人 | Piggyback | 循環 | 1.2 | 會 |  | 0.3 | -20 |
| `bridalCarry` | 公主抱 | Carry in the arms | 循環 | 1.3 | 會 |  | 0.3 | 50 |
| `helpWalk` | 攙扶走路 | Help somebody walk | 循環 | 1.35 | 會 |  | 0.3 | -30 |
| `pullToFeet` | 拉人起來 | Pull somebody up | 一次 | 3.2 |  |  | 1.1 | 0 |
| `atComputer` | 一起看電腦 | Look at the computer together | 循環 | 2.4 |  | chair, desk, laptop | 0.3 | -35 |
| `presentation` | 簡報與聽眾 | Give a presentation | 循環 | 4 |  | board, chair | 0.7 | 20 |

### 運動和玩樂 `play`（7）

| 名稱 | 中文 | English | 播放 | 秒 | 移動 | 物件 | 代表瞬間 | 角度 |
|---|---|---|---|---|---|---|---|---|
| `passBall` | 傳球 | Pass the ball | 循環 | 2.4 |  | basketball | 0.9 | 0 |
| `oneOnOne` | 一對一防守 | One on one | 循環 | 0.6 |  | basketball | 0.2 | 25 |
| `waltz` | 雙人舞 | Dance together | 循環 | 4.8 |  |  | 1 | 0 |
| `handInHand` | 牽手走路 | Walk hand in hand | 循環 | 1.05 | 會 |  | 0.3 | -30 |
| `chase` | 追逐 | Chase | 循環 | 0.66 | 會 |  | 0.1 | 0 |
| `armWrestle` | 比腕力 | Arm wrestling | 循環 | 3.2 |  | desk, chair | 1 | 25 |
| `tugOfWar` | 拔河 | Tug of war | 循環 | 3.2 |  | rope | 0.3 | 0 |
