# Simple Diagram

手繪風格立體／平面數學圖編輯器 · Hand-drawn math diagram editor（黑線、白底、數學斜體標籤）。靜態站，無需建置。

---

## 目標 / Objective

| 中文 | English |
|---|---|
| **主要目的**：用手繪方式畫簡單的數學考試圖 | **Main purpose**: draw simple math exam diagrams by hand |
| 主要面向 **HKDSE**（香港中學文憑試） | Mainly for **HKDSE** (Hong Kong Diploma of Secondary Education) |
| 更新不定時 | Updates are irregular |

產品名稱：**Simple Diagram**

---

## 注意 / Notice

| 中文 | English |
|---|---|
| **不支援移動設備**（手機／平板） | **Not supported on mobile devices** (phones / tablets) |
| 請用桌上型電腦瀏覽器，或本機開檔 | Use a **desktop** browser, or open the files locally |

---

## 線上使用 / Use online

開啟 GitHub Pages（無需下載）：

**https://wilson-1218.github.io/Simple-Diagram/**

建議 **Chrome／Edge**（桌面版）。
---

## 本機開啟 / Open locally

**方式一：直接開檔**

- 瀏覽器開啟 `index.html`
- 或單檔版 `simple-diagram-standalone.html`（無需其他檔案）

**方式二：本機伺服器（建議）**

```bash
npx --yes serve -l 5173 .
```

然後開啟 http://localhost:5173/

以 `file://` 開啟時，部分 API 可能改為下載行為。

---

## 介面語言 / UI language

左側品牌下方可切換 **中｜EN** 與 **日／夜**畫布（按鈕與工具提示同步；畫布數學標籤不變；匯出仍白底）。

Toggle **中｜EN** and **day／night** canvas under the left-rail brand (export stays white).

---

## 授權／轉載聲明 / License & attribution

**MIT License** · Copyright © 2026 **Wilson Li**（[Wilson-1218](https://github.com/Wilson-1218)）· 見 [`LICENSE`](LICENSE)。

| 中文 | English |
|---|---|
| 可自由使用、複製及二次開發 | Free to use, copy, and modify |
| 轉載或再發佈時請保留來源聲明：**Simple Diagram**（Wilson Li）及下列連結 | When redistributing or republishing, please keep attribution: **“Simple Diagram”** by Wilson Li — and the link below |

**https://github.com/Wilson-1218/Simple-Diagram**

網頁右下角與 `?` 快捷鍵面板亦有簡短聲明。

---

## 目前版本 / Current version（v13.5.78 · 穩定）

靜態編輯器；左欄 **繪畫／構建／記號**（EN Draw／Construct／Marks）＋頂部選單／情境浮層。預設：網格開、三角格、縮放 **2×**。桌面瀏覽器（建議 Chrome／Edge）；**不支援手機**。

**Stable snapshot** — left rail Draw／Construct／Marks; layers／length／pointer UX as below. Prefer desktop Chrome／Edge.

### 更新說明（精簡）
- **v13.5.78** — 頂欄收成單行膠囊：圖表 ▾、題庫 ▾、圖層 ▾、近期 ▾、複製、↩、↪、刪、清、JSON ▾、貼→PNG、匯出 ▾（英文 Chart／Tpl／Layer／Hist、Dup／Del／Clr、→PNG、Out ▾）。按鈕高 26px、內距 3px 7px、間距 3px。去掉 📊、⚡、📚、⭐；方位角圖示改為 N↑。貼上視窗確認鍵為 套用→PNG。ops、座標與匯出不變
- **v13.5.77** — 連續 `insertTemplate` 或 [+ 追加] 時，只有會撞上的內部 id 改成 `oldId__tN`（可選 `idPrefix` 則為 `prefix_oldId`），畫面上的字母不變。沒有衝突的單次插入，id 與座標與 v13.5.76 相同。焦點不在輸入框時 Ctrl+V／Cmd+V 貼上合法 ops 會直接載入並複製白底 PNG；⚡ 貼上→PNG 因 `readText()` 被拒而打開的視窗，在文字框貼上合法 JSON 會立刻套用並關閉
- **v13.5.76** — DSE 題庫加入 2019–2020 共 35 題（合計 184 題；年份篩選 All、2020–2012）。頂欄 ⚡ 貼上→PNG（Ctrl+Shift+V）從剪貼簿讀 JSON/ops、載入畫布，並把白底 PNG 寫回剪貼簿。沒有 setView 時自動縮放置中。ai.html 標題仍是 v13.5.73，§11 題庫範圍改為 2012–2020（184 題）
- **v13.5.75** — 2014 P2 Q41 的 × 改畫在內心 I 上，並刪除偏移的假點 Ix；切線 RS 改由切線與 PQ 的交點作出。匯出線段 stroke-width 不再乘 opts.scale：跨度 ≥ 320 時為 1.500（scale 1、2、4 相同），較小圖為 1.5 × max(0.48, 跨度／320)。虛線 dasharray 同樣不乘 scale。ai.html 的 ops 契約不變
- **v13.5.74** — 幾何跨度小於 320 時，匯出線寬按跨度／320 縮細（2018 P2 Q23、scale 2 的線寬由 3.60 變為 1.75）。`autoScaleText:false` 的文字與筆畫縮放仍是 1。共線重疊的同色線段只畫一筆（2018 P2 Q39 去掉與切線重疊的 EA）。複製／下載 PNG 的 SVG 寬高對齊離屏畫布。省略欄位的頂點、座標、線段與文字位置與 v13.5.73 相同
- **v13.5.73** — ai.html 改為只描述目前 ops 的精簡指南：刪除頂部更新日誌、歷史對照與引擎內部細節，統計圖集中在 §7.1。省略欄位與座標與 v13.5.72 相同
- **v13.5.72** — 右下角 MIT 聲明旁的「AI」改為開新分頁（`target="_blank"`、`rel="noopener"`）。文字仍是 AI，網址仍是 ai.html，位置仍在 MIT 旁。省略欄位與座標與 v13.5.71 相同
- **v13.5.71** — DSE 題庫列只顯示年份、卷別與題號（例 2018 P2 Q41）。模板選單移除「如何接入 AI」。右下角 MIT 聲明旁加連到 ai.html 的「AI」。搜尋仍可比對題幹。省略欄位與座標與 v13.5.70 相同
- **v13.5.69** — 有被開方項的根號改成一筆 5 點向量（勾與頂線相連），不再印字型 √。被開方項含上標時頂線抬到 `baseCy − fs×0.78`。瀏覽器用 `measureText` 量字寬。沒有根號、上下標或 `\` 的文字位置不變
- **v13.5.68** — `$...$` 只把美元符號裡面當數學；`\sqrt{...}` 與 `√{...}` 畫根號橫線。多字母單字（Legacy、cm、sin）保持正體，只有單字母斜體。含根號的 SVG 每個字鎖定 `x`，橫線跟被開方項同一座標。沒有 `$`／`_`／`^`／`√`／`\` 的文字位置不變
- **v13.5.67** — 數學文字先畫完全部白邊再畫黑字；`√y`、`√65`、`√(...)` 在根號後畫橫線。多於一個字的 `axisLabelY` 在 y 箭尖左側 10px、下方 6px。單字 `y` 與不含 `√`／`_`／`^` 的文字位置不變
- **v13.5.66** — 不框選的 Copy PNG 用緊密 viewBox（長盒鬚軸名不再把邊界放大成空白圖）。`addTangent` 的 aId/bId 省略 `showDot` 時不畫黑點；`showDot:true` 或 `marker:"x"`/`"foot"` 仍畫。多於一個字的 `axisLabelY`（如 `√y`）右對齊在 y 箭尖左側，與左翼至少距 5px。單字 `y` 位置不變
- **v13.5.65** — `pathFill` 反向內弧沿有號劣弧取樣（圓心留在原側、0° 中點不翻到弦外）。`addBarChart` 的 `yTicks:[]` 保持空白，不補預設刻度。座標圖 y 刻度（預設整數、明確 `yTicks`、`yTickLabel`）右對齊在 `ox−8`，白底光暈，不壓軸
- **v13.5.64** — 同心圓環帶 `pathFill` 的每條弧（含第一條、順時針 from→to）按該邊自己的半徑取劣弧，畫布與 SVG 斜線都蓋到外弧，不再停在弦上。扇形／弓形／polyArc／pathFill 的斜線 clip 跟著弧走，後畫的實心蓋在較早的斜線上面
- **v13.5.63** — `addFoot` 的 `labelOx`／`labelOy`（別名 `ox`／`oy`）傳給附帶標籤；兩邊都省略時，字母放在垂足外側、離高線的一側（距離 16）。`addDotPattern` 的 `verticalAlign:"middle"`（或 `center` 加 `centerRows:true`）讓各組垂直中心、箭頭與省略號落在同一條 `midY`。省略這些欄位時，既有點與列數相同的 `center` 座標不變
- **v13.5.62** — `autoScaleText:false`（`setMeta`、`doc.meta` 或 `documentToSvg` 選項）時，文字與筆畫的縮放都是 1，對齊畫布 1:1。線寬、點的大小、箭頭與莖葉圖表頭不再乘跨度／340；明確 `size:14` 也不放大。省略或 `true` 仍只放大預設字 14、刻度字與省略尺寸的直角標記
- **v13.5.61** — 複製白底 PNG 與下載 PNG 都把 `documentToSvg` 畫成白底圖，不再用畫布重繪莖葉圖與點陣。`autoScaleText:false` 時字級與線寬維持 v13.5.59 的 SVG 粗細。剪貼簿仍在點擊當下寫入 Promise PNG，拒絕時改下載
- **v13.5.60** — 含 `addStemLeaf` 或 `addDotPattern` 的圖可以匯出 PNG。複製白底 PNG 在點擊當下呼叫 `clipboard.write`，PNG 以 Promise 放進 `ClipboardItem`；剪貼簿拒絕時改下載
- **v13.5.59** — `hideExportPoints` 仍藏預設圓點，但 `marker:"x"`／`"foot"` 的 × 在畫布與 `documentToSvg` 都保留。`addText` 的 `rotate` 載入時不再被拿掉；純文字與數學文字都繞錨點旋轉，旋轉後的外框進入自動 viewBox。省略或 `0` 仍是水平字
- **v13.5.58** — PNG 離屏畫布超過 4096 或 12,000,000 像素時按比例縮小後仍可複製；三角形中心可選 `marker`／`showDot`；`addText` 可選 `rotate`（順時針為正，`-90` 由下往上）。省略新欄位時圖與 v13.5.57 相同
- **v13.5.57** — 盒鬚 `axisArrows:"none"` 兩端都不畫箭，`guideStyle:"none"` 不畫五數導引；`tickGridStyle:"dotted"` 在畫布與 SVG 都是緊密點線 `[2, 2]`。省略欄位時圖與 v13.5.56 相同
- **v13.5.56** — 圓餅可加副標、別名與交錯圓心弧；盒鬚可加刻度背景線；棒形圖可加標題與外框；座標軸名可留空，x 軸名可改到箭尖右側。省略新欄位時圖與 v13.5.55 相同
- **v13.5.55** — 點陣箭兩側留白預設 20（至少 18）、箭寬 27；最後一組與省略號之間預設再畫一隻箭。`verticalAlign:"bottom"` 時箭與省略號改在底列上方 `baseY − 0.25 × dotGap`
- **v13.5.54** — 圓周點用 `addPoint` 的 `circleId`+`deg`（0° 朝東、正角順時針）。`showDot:false` 不畫點但仍可標籤；`hidden` 配非空字串標籤只藏點。盒鬚 `capHeight:0`、`axisArrows`、`guideStyle`。點陣 `verticalAlign`、塊箭、灰點。`addStemLeaf`。`autoScaleText:false` 不再放大預設字與直角標記
- **v13.5.53** — 圖表文字與點半徑跟隨匯出比例；累積頻數格線更細、投影不再疊兩個刻度。點陣箭頭同一中線。橢圓 `style` 可畫整圈。圓餅類別與角文內外分開。盒鬚導引只向下、端帽與 viewBox 含整條數線。世界大圖的預設字與直角標記放大
- **v13.5.52** — 省略的曲線標籤 `t` 不再當成 0.55；標籤避開軸與交點。半球／球接受 `role:"solution"`。複合 op 的 SVG 帶 `data-role`／`data-step`／`data-id`，`solutionMaxStep` 會藏起較後的步驟
- **v13.5.51** — 半球／球、累積頻數／直方圖／點陣圖、`solutionStep` 與 `data-step`、曲線標籤避軸、拖曳時重算中點等構造
- **v13.5.50** — 詳解填色寫入 `role: "solution"` 並用詳解紅；單點復原後重做會把該點加回來
- **v13.5.49** — 編輯器：原題／詳解繪圖、三角形心、方位角、圖表、座標刻度與可行區域、立體附加與 3D 直角（皆呼叫既有 ops）
- **v13.5.48** — 原點 `O` 不再與刻度 `0` 疊成「O0」；投影刻度若與軸上已顯示的數字同位置則略過（`forceTickLabel` 可強制）；盒鬚圖 `axisLabel`
- **v13.5.47** — 座標曲線交點 `addCurveIntersection`／`addPlotIntersection`；兩曲線間面積 `addAreaBetweenCurves`（`addFill` `kind:"betweenCurves"`）
- **v13.5.46** — 角弧預設更緊（`size` 18，依臂長夾限）；圓餅角文與類別標分開；`role`／`solution`／`color` 與圖層 `solutionShow`
- **v13.5.45** — `addLabel` 省略 ox／oy 時依角隙向外放；`addPoint` 等可帶 `label`
- **v13.5.44** — `addTriangleCenter`／`addIncircle`／`addCircumcircle`；`addBearing`／`addCompass`；`addPieChart`／`addPie`
- **v13.5.43** — `addShape` 頂點字母別名（`KC`、裸 `C`）；`add3DPolyhedron` 順／逆時針都翻成朝外法線；可行區域與 `mathPoints` 的自動頂點預設隱藏
- **v13.5.42** — 線性規劃可行區域：`addFeasibleRegion`、`addCoordPlot.feasibleRegion`、`addFill` 的 `inequalities`（半平面裁剪、斜線填色、形心標籤、邊界直線）
- **v13.5.41** — 座標曲線預設 `#111111`；`label.text` 自訂上下標；立體 `h`／`apexOffset`／底心與點高／水位橢圓；`add3DPolyhedron`；3D 直角平行四邊形
- **v13.5.40** — 座標圖：自訂刻度、`xStep`／不等比例、`addPlotPoint` 投影、曲線 domain／虛線、輕量上下標、`mathPoints` 填色
- **v13.5.39** — `addShape` 立體套用 `idPrefix`（頂點 `K0`…、線段 `Ks0`…）；`labels:false`／`label:false` 略過頂點字母
- **v13.5.38** — 匯出複製白底 PNG；貼上 JSON 追加模式；`addText`／`addCaption`；Json「複製目前 JSON」；存檔 38 鍵
- **v13.5.37** — 點可選 `hidden:true`（幾何保留、不畫／不匯出標記）；Paper／Solver handoff＋MCP／CLI「AI 零返修出圖鐵律」
- **v13.5.36** — 宣告式構造 ops：`addMidpoint`／`addRatioPoint`／`addIntersection`；ai.html §5 更新
- **v13.5.35** — EN 左欄 tool 水平 padding 覆蓋修正（Sector／Shape 不再省略）；盒鬚刻度字級略增＋光暈
- **v13.5.34** — 點標／座標刻度光暈；座標軸正向外伸；盒鬚 `ticks` 可帶 label；棒圖 xLabel 間距；EN 左欄加寬；ai.html §8/§9
- **v13.5.33** — `addTangent` 預設 aId 左／bId 右；暗色 hatch 對比；`side` above/below/left/right；角／長度標光暈；左欄略加寬
- **v13.5.32** — 棒形圖 `addBarChart`／斜線填色 `pattern:"hatch"`；`documentToSvg` 匯出 `coordPlots`；存檔 37 鍵
- **v13.5.31** — 專用盒鬚圖 op `addBoxWhisker`／`addBoxPlot`（`boxWhiskers[]`；刻度由呼叫端提供）
- **v13.5.30** — 兩弧＋一邊真實填色（`pathFill`／UI「路徑」）；勿再用白蓋遮罩
- **v13.5.29** — SVG 匯出保留完整圓：同圓心同半徑弧不再省略 `<circle>`
- **v13.5.28** — 試卷小框 SVG：墨水／記號依實體框（約 54×40mm）絕對 userUnits，不隨幾何 scale 變淡
- **v13.5.27** — Paper bridge：開啟 ops、fill 保真、SVG 平行記號、35 鍵存檔
- **v13.5.25** — 左欄標題：繪畫／構建／記號
- **v13.5.24** — 長度平行弧括（實／虛／點）＋端點弧；右鍵選取⇄上一工具；選取時 +／=
- **v13.5.23** — 中鍵拖曳平移；右鍵進選取
- *更早…* Json／模板／填色／座標圖／AI `ai.html`／MIT — 見 git history

| 位置 | 內容 |
|---|---|
| **左頂：品牌** | Logo、Simple Diagram、版本號、**中｜EN**、**日／夜**（工具列預設 3 直行，可拖邊調寬） |
| **左：繪畫** | 選取、手掌、點、線段、圓弧、橢圓、扇弧、**填色**、**圖形**、標籤 |
| **左：構建** | 交點、中點、比例、水平、垂線、**垂足**、**切線**、**圓件**、座標 |
| **左：記號** | 直角、角弧、優角、平行、等長、長度 |
| **浮層：線型** | 線段／弧／橢圓／扇等工具，或選取邊時顯示 |
| **浮層：弧／扇** | 扇弧工具（或選取扇／弧）時顯示 |
| **浮層：單／雙／翻面** | 平行／等長／角弧工具（或選取對應記號）時顯示 |
| **浮層：長度** | 字級、隨線｜水平；樣式 1 文字／2 尺寸／3 弧括（平行弧＋實｜虛｜點）／4 端點弧 |
| **浮層：填色** | 填色工具：模式（多邊形／扇形／弓形）＋色票 |
| **浮層：圖形／圓件／對齊** | 圖形＝平面＋立體投影圖示；對齊於選取≥2 時 |
| **頂 overlay** | **題庫 ▾**、**圖層 ▾**（網格開關＋類型；座標／記號顯示＋鎖定）／近期、複製／↩／↪／刪／清、**JSON ▾**、貼→PNG、「匯出 ▾」、`?`（快捷鍵，**無**長版更新列表） |

畫布：右鍵＝選取⇄上一工具；中鍵／空白鍵平移；選取時 `+`／`=` 亦可回上一工具。快捷鍵預設可於 `?` 改：V／P／L／H／C／E／A／I／B／T／M／R；Ctrl+Z／Y、Ctrl+D。

更多說明：[`docs/simple-diagram-features.md`](docs/simple-diagram-features.md) · 視覺風格：[`docs/simple-diagram-style.md`](docs/simple-diagram-style.md) · JSON 格式：[`docs/diagram-format.md`](docs/diagram-format.md)

---

## For exam PDF digitization / Simple Paper

| 中文 | English |
|---|---|
| 試卷 PDF 還原／電子試卷（**Simple Paper**）請讀 [`docs/paper-handoff.md`](docs/paper-handoff.md)：OCR／layout、paper schema、題圖以 Diagram ops 重繪；含 **AI 零返修出圖鐵律（v13.5.36+）**。 | Exam PDF digitization（**Simple Paper**）: see [`docs/paper-handoff.md`](docs/paper-handoff.md) for OCR／layout, paper schema, redrawing figures via Diagram ops, and **AI zero-rework iron rules (v13.5.36+)**. |

---

## For solution agents / Simple Solution

| 中文 | English |
|---|---|
| 解題／上層 agent（如 **Simple Solution**，**產品暫緩**）請讀 [`docs/solver-handoff.md`](docs/solver-handoff.md)：角色分工、出圖管線、勿依賴 Agent Store；同含 **AI 零返修出圖鐵律（v13.5.36+）**。 | Solution／upper agents (e.g. **Simple Solution** — **solver product paused**): see [`docs/solver-handoff.md`](docs/solver-handoff.md) for role split, figure pipeline, “don’t scrape Agent Store”, and **AI zero-rework iron rules (v13.5.36+)**. |

---

## AI / Automation（JSON + ops）

**路徑（Pages）**：開啟 [`ai.html`](https://wilson-1218.github.io/Simple-Diagram/ai.html)（或本機 `ai.html`）→ 在 Chrome **分享分頁給 Gemini** → AI 產出 ops／圖檔 JSON → App **JSON ▾ → 貼上 JSON**。頁內**沒有**原生聊天；只作說明與 schema。

**Path**: [`ai.html`](https://wilson-1218.github.io/Simple-Diagram/ai.html) → share tab with Gemini → paste JSON in the app. No in-page chat.

> **Training packs**（考試「對著畫」評測等）留在 Agent Store／Context，**不上 GitHub**。Core AI layer（ops、MCP、macros、shared catalog）仍在本 repo。

| 中文 | English |
|---|---|
| AI **不**模擬滑鼠／DOM；只產生或修改 **JSON 圖檔** | AI does **not** click the UI; it edits the **JSON document** |
| Templates 選單與 MCP `list_templates` 同源目錄 | Shared `TEMPLATE_CATALOG` in `src/diagram/templates.mjs` |
| 人手「開啟」／「貼上 JSON」可載入 AI 產出 | Human **Open**／**Paste JSON** loads AI output |
| Schema：`formatVersion: 1`（缺省視為 v1） | Schema: `formatVersion: 1` (missing ⇒ v1) |

### CLI

```bash
# 空檔
node tools/apply-ops.mjs --create --out empty.json

# 套用 ops
node tools/apply-ops.mjs --ops examples/ops-cube.json --out cube.json --validate

# 驗證
node tools/validate-diagram.mjs examples/cube-sketch.json

# 匯出 SVG（PNG 需 playwright）
node tools/export-diagram.mjs --macro drawFrustum --out /tmp/frustum.svg --validate

# 測試
npm test
```

模組入口：`src/diagram/`（`applyOps`、`validateDiagram`、`emptyDiagram`、`summarizeDiagram`）。  
格式說明：[`docs/diagram-format.md`](docs/diagram-format.md)。  
Agent 手冊：[`docs/agent-draw-playbook.md`](docs/agent-draw-playbook.md)。  
範例 ops：`examples/ops-*.json`、`frustum-square-ops.json`。

### MCP（Cursor 等）

無額外 npm 依賴。在 Cursor MCP 設定加入：

```json
{
  "mcpServers": {
    "simple-diagram": {
      "command": "node",
      "args": ["mcp/server.mjs"],
      "cwd": "/absolute/path/to/Simple-Diagram"
    }
  }
}
```

| Tool | 用途 |
|---|---|
| `create_diagram` | 建立空文件 |
| `apply_ops` | 對文件套用 ops 陣列 |
| `validate_diagram` | 驗證文件 |
| `load_example` | 載入 `examples/` 內建範例 |
| `list_ops` | 列出支援的 op 名稱 |
| `list_templates` | 列出 Templates ▾ 組合目錄（與 UI 同源；`includeAll` 含 AI-only） |
| `run_macro` / `export_svg` | 高階繪圖巨集／匯出 SVG |

啟動：`npm run mcp` 或 `node mcp/server.mjs`（stdio）。

### Ops 覆蓋（HKDSE 立體＋座標 MVP）

`addPoint` · `addSegment`（含 style）· `addLabel` · `addRightAngle` · `addAngleArc`／`addReflex` · `addParallelMark`／`addEqualMark` · `addLengthLabel` · `addMidTick` · `addCircle` · `addEllipse` · `addSector` · `addCoordPlot` · `addCurve` · `setView` · `setMeta` · `movePoint` · `remove`

---

## 檔案 / Files

| 檔案 | 說明 |
|---|---|
| `LICENSE` | MIT（Copyright © 2026 Wilson Li） |
| `index.html` | 主頁（搭配 `styles.css`、`app.js`） |
| `styles.css` | 樣式 |
| `app.js` | 應用邏輯 |
| `simple-diagram-standalone.html` | 單檔可攜版 |
| `src/diagram/` | Ops／驗證（Node ESM，亦可於支援 ESM 的環境引用） |
| `tools/` | CLI：`apply-ops.mjs`、`validate-diagram.mjs` |
| `mcp/server.mjs` | MCP stdio 伺服器 |
| `examples/` | 範例 JSON／ops |
| `tests/` | `node --test` 測試 |
