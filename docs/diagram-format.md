# Diagram JSON format · 圖檔 JSON 格式

**Simple Diagram** 以 JSON 儲存整份圖稿。人手在編輯器「儲存／開啟」的檔案，與 AI／CLI／MCP 產出的檔案是**同一格式**。

AI 路徑只透過 **JSON document + ops**，不模擬 DOM／點擊。

| 中文 | English |
|---|---|
| 目前 schema：`formatVersion: 1` | Current schema: `formatVersion: 1` |
| 缺省 `formatVersion` 視為 v1（舊檔相容） | Missing `formatVersion` treated as v1 |
| 應用版本欄位 `version`（如 13.2）與格式版分開 | App `version` (e.g. 13.2) is separate from schema |

完整欄位對應 `app.js` 的 `buildProjectData()`／`applyProjectData()`。

---

## 頂層欄位 / Top-level fields

| 欄位 | 型別 | 說明 |
|---|---|---|
| `formatVersion` | number | **Schema 版**；新檔寫 `1`；載入時缺省＝v1 |
| `version` | number \| string | 應用版（如 `13.5.1`），僅資訊用 |
| `app` | string | 固定 `"simple-diagram"` |
| `points` | array | 頂點 |
| `segments` | array | 線段 |
| `texts` | array | 自由文字（`addText`／`addCaption`） |
| `labels` | array | 點標籤 |
| `rightAngles` | array | 直角記號 |
| `angleArcs` | array | 角弧／優角記號 |
| `midTicks` | array | 比例分點記號 |
| `parallelMarks` | array | 平行記號 |
| `equalMarks` | array | 等長記號 |
| `lengthLabels` | array | 長度標註 |
| `circles` | array | 圓（中心＋圓周上一點） |
| `ellipses` | array | 軸對齊橢圓 |
| `sectors` | array | 圓弧／扇形 |
| `fills` | array | 區域填色（封閉多邊形陰影） |
| `coordPlots` | array | 簡易座標圖 |
| `boxWhiskers` | array | 箱形圖（盒鬚圖）專用物件 |
| `barCharts` | array | 棒形／柱狀統計圖專用物件 |
| `physics` | array | HKDSE 物理專用物件（電路、力學、光學／波動、電磁學；舊 Math 檔缺省視為 `[]`） |
| `exportCrop` | object\|null | 匯出裁切 `{minX,minY,maxX,maxY}`；重存時保留既有值，除非用家清除 |
| `sectorMode` | `"arc"`\|`"sector"` | UI 扇弧模式；缺省 `"arc"` |
| `fillMode` | `"polygon"`\|`"sector"`\|`"segment"` | UI 填色模式；缺省 `"polygon"` |
| `shapeMode` | string | UI 圖形工具種類（如 `"square"`｜`"equilateral"`…）；缺省 `"square"` |
| `circlePartMode` | `"chord"`\|`"diameter"`\|`"radius"` | UI 圓件模式；缺省 `"chord"` |
| `nextLetter` | string | 下一個預設標籤字母 |
| `labelFontSize` | number | 預設字級（12–36） |
| `rightAngleSize` | number | 直角／角弧預設尺寸 |
| `activeParallelGroup` | 0\|1 | UI：單／雙平行 |
| `activeEqualGroup` | 0\|1 | UI：單／雙等長 |
| `activeArcGroup` | 0\|1 | UI：單／雙角弧 |
| `layers` | object | 布林：`gridShow`、`gridLock`、`coordsShow`、`coordsLock`、`helpersShow`、`helpersLock`、`solutionShow`（預設 true；false 隱藏 `role:"solution"`。缺鍵視為 true。`gridShow` 與吸附開關聯動；`gridLock` 檔案相容保留） |
| `gridSnap` | boolean | 網格吸附 |
| `gridMode` | `"square"`\|`"triangle"` | 網格種類 |
| `hideExportPoints` | boolean | 匯出隱藏預設圓點；不隱藏 `marker` 為 `"x"`／`"foot"` 的 × |
| `view` | object | 相機 `{x,y,scale}`（螢幕座標平移＋縮放） |
| `savedAt` | number | 儲存時間戳（毫秒） |
| `name` | string | 檔名提示 |

儲存時固定輸出上述 **39** 個頂層鍵（空集合寫 `[]`）；`formatVersion: 1`、`app: "simple-diagram"`、`version` 為應用字串（如 `"13.6.0"`）。舊版 38 鍵 Math 圖檔（缺 `physics`）載入與驗證皆完全向下相容。

---

## 幾何物件 / Geometry objects

### points

```json
{ "id": "A", "x": 100, "y": 200, "marker": "x", "hidden": false }
```

- `marker` 可選：`"x"`｜`"foot"`（垂足等）。點不是 `hidden` 時，畫布與 `documentToSvg` 都畫 ×；`hideExportPoints` 只藏預設小圓點
- `hidden` 可選（預設 false）：`true` 時點仍參與幾何，畫布／SVG／PNG **不**畫點標記（方向輔助點用）

### segments

```json
{ "id": "AB", "a": "A", "b": "B", "style": "solid" }
```

- `style`：`"solid"`｜`"dashed"`｜`"dotted"`｜`"dashdot"`（虛線常用於隱藏邊）

### labels

```json
{ "id": "lA", "pointId": "A", "text": "A", "ox": -12, "oy": -14, "size": 16 }
```

- 每個點通常一個標籤；`ox`/`oy` 為相對點的世界偏移

### texts

```json
{ "id": "t1", "x": 200, "y": 80, "text": "圖一", "size": 16, "align": "center", "bold": false }
```

- 自由文字（不綁點）；`align`：`center`｜`left`｜`right`；`bold` 預設 false
- 可選 `rotate`（度，順時針為正）。省略或 `0` 不寫入，文字保持水平。`rotate:-90` 由下往上，與棒形圖 y 軸標題同一方向。純文字與數學文字都繞 `(x, y)` 旋轉，旋轉後的外框納入自動 viewBox。載入時 normalize 保留非 0 的 `rotate`

### rightAngles

```json
{ "id": "ra1", "vertex": "A", "arm1": "B", "arm2": "C", "size": 10 }
```

### angleArcs

```json
{ "id": "arc1", "vertex": "A", "arm1": "B", "arm2": "C", "size": 10, "group": 0, "text": "", "reflex": false }
```

- `group`：0 單弧、1 雙弧
- `reflex: true`＝優角（>180°）

### parallelMarks / equalMarks

```json
{ "id": "pm1", "segmentId": "AB", "group": 0, "side": 1 }
```

- `group`：0 單、1 雙；`side`：`1` 或 `-1`（翻面）

### lengthLabels

```json
{ "id": "ll1", "segmentId": "AB", "text": "5", "side": 1, "style": "text", "orient": "tilt", "size": 16 }
```

- `style`：`text`（純文字）｜`dim`（尺寸線＋雙箭）｜`arcs`（平行弧括＋中間數值）｜`ends`（端點雙弧記號）；缺省 `text`
- `stroke`（僅 `arcs`）：`solid`｜`dashed`｜`dotted`（缺省 `dotted`，貼近考卷點線）
- `orient`：`tilt`（隨線）｜`horizontal`；缺省 `tilt`
- `size`：字級（約 12–48）

### midTicks

```json
{ "id": "mt1", "segmentId": "AB", "pointId": "P" }
```

### circles

```json
{ "id": "c1", "centerId": "O", "throughId": "A", "style": "solid" }
```

### ellipses

```json
{ "id": "e1", "centerId": "O", "rxId": "Rx", "ryId": "Ry", "style": "solid", "backDashed": true }
```

### sectors

```json
{ "id": "sec1", "centerId": "O", "startId": "A", "endId": "B", "style": "solid", "mode": "arc" }
```

- `mode`：`"arc"`｜`"sector"`

### fills

```json
{ "id": "f1", "kind": "polygon", "pointIds": ["A", "B", "C", "D"], "color": "#666666", "opacity": 0.2 }
{ "id": "f2", "kind": "sector", "centerId": "O", "startId": "A", "endId": "B", "color": "#666666", "opacity": 0.2 }
{ "id": "f3", "kind": "segment", "circleId": "c1", "startId": "P", "endId": "Q", "opacity": 0.2 }
{ "id": "f4", "kind": "segment", "centerId": "O", "startId": "P", "endId": "Q", "opacity": 0.2 }
{ "id": "f5", "kind": "pathFill", "edges": [{ "type": "line", "a": "A", "b": "C" }, { "type": "arc", "centerId": "O", "from": "C", "to": "A" }], "opacity": 0.2 }
{ "id": "f6", "kind": "pathFill", "edges": [
  { "type": "line", "a": "A", "b": "C" },
  { "type": "arc", "centerId": "O2", "from": "C", "to": "B" },
  { "type": "arc", "centerId": "O1", "from": "B", "to": "A" }
], "opacity": 0.2 }
```

- `kind`：`polygon`（預設）｜`sector`｜`segment`（弓形）｜`polyArc`｜`pathFill`
- 多邊形：依既有頂點順序（≥3）；扇形：圓心＋兩端點；弓形：`circleId` 或僅 `centerId`＋弦兩端（勿寫 `circleId: null`）
- `pathFill`：`edges` 為 `line`／`arc` 混合邊；開檔→存檔須原樣保留，不可塌成空 `polygon`
- **兩弧＋一邊**（lens／slice）：用 `pathFill` 三邊（兩 `arc`＋一 `line`）；`addFill` 會在可封閉時自動接順方向。勿用白蓋扇形遮罩。
- UI 填色模式：多邊形／扇形／弓形／**路徑**（點既有弧＋線段，或先多選再填）
- `opacity` 0–1；繪於線段／標籤之下；同區重複填色存檔時去重
- UI 色票：灰 10／20／35／50%、藍灰約 22%（`#6b8799`）、白蓋（`#ffffff` opacity 1；僅複合挖空，非兩弧區正式做法）

### boxWhiskers

```json
{
  "id": "bw1",
  "orientation": "h",
  "y": 200,
  "min": 50, "q1": 80, "median": 110, "q3": 150, "max": 190,
  "outliers": [40, 210],
  "ticks": [40, 50, 80, 110, 150, 190, 210],
  "boxHeight": 40,
  "cap": 14,
  "showAxis": true
}
```

- 專用盒鬚圖（非 rect／segment 拼裝）；`addBoxWhisker`／別名 `addBoxPlot`
- 水平（預設 `orientation:"h"`）：`y` 為箱中線；`min`…`max` 為世界 **x**
- 垂直 `orientation:"v"`：改用 `x` 為中線；`min`…`max` 為世界 **y**
- 須滿足 `min≤q1≤median≤q3≤max`
- `ticks[]`：**呼叫端提供的刻度位置**；不會自動等分（避免洩漏未知數）
- `showAxis`：有 `ticks` 時預設 true；無 ticks 則不畫軸
- `outliers`：離群點座標（沿數值軸）；畫成空心圓

### barCharts

```json
{
  "id": "bc1",
  "x": 120, "y": 320,
  "plotW": 240, "plotH": 160,
  "categories": ["P", "Q", "R"],
  "values": [4, 7, 5],
  "yMin": 0, "yMax": 8,
  "yTicks": [0, 2, 4, 6, 8],
  "xLabel": "School",
  "yLabel": "Number of teachers",
  "yLabelMode": "rotate",
  "barPattern": "hatch",
  "showGrid": true
}
```

- 專用棒形圖（非 rect 拼裝）；`addBarChart`／別名 `addBar`
- `(x,y)`＝資料區左下角（橫軸與縱軸交點；世界座標 +y 向下）
- `categories[]` 與 `values[]`／`heights[]` 等長；`barPattern`：`hatch`（預設斜線）｜`solid`
- `yLabel` 沿縱軸直寫：`yLabelMode` `rotate`（−90°，英文題常用）或 `stack`（逐字直排）
- 水平格線與刻度：`yTicks` 或 `yStep`／自動nice；`showGrid` 預設 true

### fills（斜線）

- `pattern`: `"solid"`（預設）｜`"hatch"` — 同向斜短線（考試棒陰影）；可選 `hatchSpacing`
- 斜線可套在 polygon／其他 kind；棒形圖亦可經 `barPattern:"hatch"` 直接畫

### coordPlots

```json
{
  "id": "plot1",
  "ox": 280, "oy": 260, "unitPx": 40,
  "xmin": -2, "xmax": 6, "ymin": -2, "ymax": 6,
  "axisLabelX": "x", "axisLabelY": "y",
  "showOrigin": true, "showTicks": true, "showTickLabels": true,
  "xAngleUnit": "rad",
  "angleAxisOn": false,
  "curves": [
    {
      "id": "sin1",
      "type": "sin",
      "params": { "A": 1, "B": 1, "C": 0, "D": 0 },
      "label": { "show": true, "kind": "formula", "formulaMode": "algebraic", "t": 0.55, "n": 0.55 }
    }
  ]
}
```

- `showTickLabels: false`：繪製／匯出隱藏軸上數字**與**刻度線；軸線、箭頭與原點 `O` 仍可顯示（`showOrigin`）
- `showTicks`：可單獨關閉刻度線；UI「顯示軸上刻度與數值」會同步兩者

**曲線 `type`（必填，嚴格驗證）：** `line`｜`vline`｜`quad`｜`log`｜`ln`｜`exp`｜`circle`｜`sin`｜`cos`｜`tan`。不可傳入 `expr`/`equation`/`fn`，亦不可把參數寫在 `params` 之外（`applyOps` 與 `validateDiagram` 均會直接報錯並提示正確格式）。

| type | 主要 params |
|---|---|
| line | `m`, `c` |
| vline | `x` |
| quad | `a`, `b`, `c` |
| log | `a`, `base` |
| ln / exp | `a`；（exp 另有 `b`） |
| circle | `circleForm`: `general`\|`standard`\|`center`；`D,E,F` 或 `h,k,r` |
| sin/cos/tan | `A`, `B`, `C`, `D`；三角參數單位見 plot 的 `xAngleUnit` |

---

### physics（v13.6.0+ HKDSE Physics 試題圖）

風格與數學題一致（白底黑線、細線、STIX 數學斜體），支援 `role:"solution"`、`color`、`solutionStep` 與 `remove(type:"physics")`；所有 op 均可與數學幾何點位（`from`/`to`/`at`/`points` 點 ID）混用。

| `kind` | 對應 Op（別名） | 說明 |
|---|---|---|
| `circuitComponent` | `addCircuitComponent` (`addComponent`) | IEC 電路元件：`cell`、`battery`、`ac`、`resistor`（矩形）、`varResistor`（斜箭）、`bulb`（燈絲弧／`cross`）、`switch`、`ammeter`、`voltmeter`、`galvanometer`、`capacitor`、`diode`、`fuse`、`ground`、`terminal`、`junction`、`box`；自動補兩端引線 |
| `wire` | `addWire` | 正交／折線接線（`points` 或 `x1,y1,x2,y2`＋`route:"hv"\|"vh"\|"direct"`），可選接點圓點與 `currentArrow` |
| `vector` | `addVector` (`addForce`) | 受力／速度／加速度箭頭（`headStyle: filled\|open\|double`、`labelPos: tip\|mid\|side\|start`） |
| `surface` | `addSurface` (`addGround`) | 地面／牆面／天花板／斜面線＋45° 斜線 hatch |
| `block` | `addBlock` | 水平或斜面方塊（`anchor:"bottom"\|"center"`、`deg` 傾角、`label`、`wheels`） |
| `pulley` | `addPulley` | 滑輪（圓輪＋軸心＋可選支架角度 `mountDeg`） |
| `spring` | `addSpring` | 彈簧（兩端引線＋可調 `coils` 與 `amplitude`） |
| `lens` | `addLens` (`addMirror`) | `convex`（外箭）／`concave`（內缺口）／`planeMirror`／`convexMirror`／`concaveMirror`，可選 `showAxis` 與對稱焦點 `focalLength`（`F`、`F'`） |
| `ray` | `addRay` | 中段帶箭頭的光線（實線預設顯示箭頭、虛線延長線預設隱藏） |
| `wave` | `addWave` | 正弦行波（`traveling`）或駐波（`standing`，含虛線反相包絡與平衡軸） |
| `slits` | `addSlits` (`addGrating`) | 單縫、雙縫、衍射光柵 |
| `fieldRegion` | `addFieldRegion` (`addMagneticField`) | 入紙 `×` 陣列（`into`）、出紙 `•`/`⊙` 陣列（`out`）、平行磁場線（`uniform`） |
| `parallelPlates` | `addParallelPlates` | 平行金屬板（可選 `+-`/`-+` 極性、電場線與引線） |
| `coil` | `addCoil` (`addSolenoid`) | 螺線管／線圈（可選鐵芯 `core:"iron"` 與電流方向箭頭） |

---

## 範例檔 / Examples

| 檔案 | 內容 |
|---|---|
| [`examples/cube-sketch.json`](../examples/cube-sketch.json) | 立方體線框（含虛線隱藏邊） |
| [`examples/right-triangle.json`](../examples/right-triangle.json) | 直角三角形＋長度 |
| [`examples/coord-sin.json`](../examples/coord-sin.json) | 座標軸＋ sin 曲線 |
| [`examples/ops-cube.json`](../examples/ops-cube.json) | 以 ops 重建立方體的指令陣列 |
| [`examples/ops-right-triangle.json`](../examples/ops-right-triangle.json) | 直角三角形＋填色 ops |
| [`examples/ops-circle-tangent.json`](../examples/ops-circle-tangent.json) | 圓＋半徑／切線／弦／直徑／弓形填色 |
| [`examples/ops-shapes-align.json`](../examples/ops-shapes-align.json) | 常用圖形＋對齊 |

驗證：

```bash
node tools/validate-diagram.mjs examples/cube-sketch.json
```

---

## Ops API（摘要）

純函式：`applyOps(doc, ops[]) → doc`（見 `src/diagram/`）。

常用 op：`addPoint`、`addSegment`、`addLabel`、`addRightAngle`、`addAngleArc`／`addReflex`、`addParallelMark`、`addEqualMark`、`addLengthLabel`、`addCircle`、`addEllipse`、`addSector`、`addFill`（polygon｜sector｜segment｜pathFill；`pattern` solid｜hatch）、`addShape`、`addFoot`、`addTangent`／`addRadius`／`addDiameter`／`addChord`、`alignPoints`／`distributePoints`／`equalizeSegments`、`addCoordPlot`、`addCurve`、`addBoxWhisker`／`addBoxPlot`、`addBarChart`／`addBar`、`setView`、`setMeta`／`setLayers`、`movePoint`、`remove`。詳見 [`agent-draw-playbook.md`](agent-draw-playbook.md)。

`documentToSvg`／`tools/export-diagram.mjs` 會畫出 `coordPlots`（軸、箭頭、整數刻度、軸名、曲線）、`barCharts` 與 hatch 填色。

CLI：

```bash
node tools/apply-ops.mjs --ops examples/ops-cube.json --out /tmp/cube.json --validate
```

詳見 README「AI / Automation」與 [`docs/ai-diagram-layer.md`](ai-diagram-layer.md)（Agent Store 同步副本）。
