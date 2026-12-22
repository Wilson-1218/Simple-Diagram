# Agent draw playbook · AI 繪圖手冊

**Simple Diagram** agents build figures via **JSON document + ops** only — never by clicking the UI.

| 中文 | English |
|---|---|
| 產物＝可「開啟」的 `.json` | Output = editor-openable `.json` |
| 一次 `apply_ops` 塞多步 | Batch many ops in one `apply_ops` |
| 先點／線／圓，再記號／填色 | Points → edges → circles → marks/fills |
| 出錯讀 `hint` 改該步 op | On error, fix the op named in `hint` |

Schema: [`diagram-format.md`](diagram-format.md) · Module: `src/diagram/` · MCP: `mcp/server.mjs`

**AI discovery (MCP first · v13.6.0+):** Connect `mcp/server.mjs` (supported by Gemini Chatbot, Claude, Cursor, Codex). Call `list_ops` (with `category` or `op`), `get_guide` (`overview`\|`physics`\|`coord`\|`geometry`\|`charts`\|`rules`), or read MCP Resources `simple-diagram://guide/*`. Legacy static `ai.html` is deprecated. Schema detail: [`diagram-format.md`](diagram-format.md).

---

## Recommended loop / 建議流程

1. `create_diagram` (or start from `null` doc in `apply_ops`)
2. One `apply_ops` with the full construction list; keep **`validate` + `summarize` on** (MCP defaults)
3. If `validation.ok` is false → fix refs / kinds → re-apply from last good doc (or rebuild)
4. Write file: `node tools/apply-ops.mjs --ops … --out … --validate`
5. Human opens the JSON in the editor / Pages

CLI:

```bash
node tools/apply-ops.mjs --ops examples/ops-right-triangle.json --out /tmp/tri.json --validate --strict-warnings
node tools/validate-diagram.mjs --strict-warnings /tmp/tri.json
```

---

## Coordinate tips / 座標

- World coords; **+y is down** (canvas). Place “up” with smaller `y`.
- Prefer explicit point `id`s (`A`,`B`,`O`) so later ops stay readable.
- Hidden 3D edges: `style: "dashed"`; construction: `"dotted"`.

---

## High-value ops (v13.4.2+)

| Need | Op |
|---|---|
| Common exam shapes | `addShape` (plane kinds + solids `cube`\|`cuboid`\|`rectPrism`\|`frustum`\|`tetra`\|`pyramid`\|`triPrism`\|`cylinder`\|`cone`) |
| Foot of perpendicular | `addFoot` (`pointId` + `segmentId` or `a`/`b`) |
| Circle tangent / radius / diameter / chord | `addTangent` · `addRadius` · `addDiameter` · `addChord` |
| Polygon / sector / segment shade | `addFill` with `kind` |
| Hatch (slanted bar shade) | `addFill` + `pattern:"hatch"`；or `addBarChart` `barPattern:"hatch"` |
| Bar / column chart + vertical y-title | `addBarChart` / `addBar` |
| Layer show/lock | `setLayers` / `setMeta.layers` |
| Align / distribute / equal length | `alignPoints` · `distributePoints` · `equalizeSegments` |
| Templates | Load `examples/*` or copy ops fixtures (`ops-*.json`, `frustum-square-ops.json`) |

UI-only (no dedicated op — approximate with points/segments/movePoint): live multi-select drag, keyboard shortcuts, export crop painting.

---

## Fill kinds

```json
{ "op": "addFill", "kind": "polygon", "pointIds": ["A","B","C"], "opacity": 0.2 }
{ "op": "addFill", "kind": "sector", "centerId": "O", "startId": "A", "endId": "B", "opacity": 0.2 }
{ "op": "addFill", "kind": "segment", "circleId": "c1", "startId": "P", "endId": "Q", "opacity": 0.2 }
{ "op": "addFill", "kind": "pathFill", "edges": [
  { "type": "line", "a": "A", "b": "C" },
  { "type": "arc", "centerId": "O2", "from": "C", "to": "B" },
  { "type": "arc", "centerId": "O1", "from": "B", "to": "A" }
], "opacity": 0.2 }
{ "op": "addFill", "kind": "polygon", "pointIds": ["D","E","F"], "color": "#ffffff", "opacity": 1 }
{ "op": "addFill", "kind": "polygon", "pointIds": ["A","B","C","D"], "pattern": "hatch", "hatchSpacing": 7 }
{ "op": "addBarChart", "x": 120, "y": 320, "categories": ["P","Q"], "values": [4,7], "yMax": 8,
  "yLabel": "Number of teachers", "barPattern": "hatch" }
```

**Two arcs + one chord:** use `pathFill` (real region). Do **not** stack gray sector + opaque white sector — white covers the grid/ink (mask, not subtract).

**Bar charts:** use `addBarChart` (axes + horizontal grid + vertical `yLabel`). Do not assemble bars from rects or fake a vertical title with horizontal text. Hatch via `barPattern:"hatch"` or fill `pattern:"hatch"`.

**Coord export:** `documentToSvg` / `tools/export-diagram.mjs` render `coordPlots` (axes, arrows, integer ticks, names, curves) — same as the editor.

Later fills paint on top. Opaque white (`#ffffff`, `opacity: 1`) is only for other composite punch-outs, not for two-arc slices.

---

## MCP tools

| Tool | Use |
|---|---|
| `create_diagram` | Empty doc |
| `apply_ops` | Main path; returns `doc` + `validation` + `summary` by default |
| `summarize_diagram` | Counts/ids without full geometry |
| `validate_diagram` | Standalone check |
| `load_example` | Bundled doc or ops array |
| `list_ops` | Live ops + arg catalog (filter by `category` or single `op`), `curveParamSpecs`, `circuitComponents` |
| `get_guide` | Concise topic guide (`overview`\|`physics`\|`coord`\|`geometry`\|`charts`\|`rules`) |
| MCP Resources | `simple-diagram://guide/overview`, `simple-diagram://guide/physics`, `simple-diagram://guide/coord`, `simple-diagram://schema/ops-catalog` |

---

## Fixtures

| File | What |
|---|---|
| `examples/ops-right-triangle.json` | Right △ + fill |
| `examples/ops-circle-tangent.json` | Circle + radius/tangent/chord/diameter |
| `examples/ops-shapes-align.json` | `addShape` + align |
| `examples/frustum-square-ops.json` | Solid frustum projection |
| `examples/ops-cube.json` | Cube wireframe |


## v13.5 — templates, macros, export

| Need | How |
|---|---|
| Templates ▾ | Human menu is **saved-only** (no builtin combos). MCP `list_templates` defaults to empty UI list; use `includeAll:true` for plane/solid ids. |
| Plane / solid single figures | Prefer Shape UI or `{ "op": "addShape", "kind": "frustum", … }`. Or `{ "op": "insertTemplate", "id": "rightTri" }` via `list_templates` with `includeAll:true` |
| User “Saved” templates | Browser `localStorage` only. Node MCP **cannot** see them. User: Templates ▾ → 存成模板 / Export JSON on a row for agents. Agent-produced docs: user opens JSON then clicks **存成模板**. |
| One-shot HKDSE macro | MCP `run_macro` or `node tools/export-diagram.mjs --macro drawFrustum --out out.svg` |
| Macros | `drawRightTriangle`, `drawFrustum`, `drawCircleWithTangent`, `drawCuboid`, `drawCube` |
| Export SVG/PNG | `node tools/export-diagram.mjs --in doc.json --out out.svg` (PNG needs playwright) |
| MCP | `list_templates`, `run_macro`, `export_svg` |
| Catalog source | `src/diagram/templates.mjs` (`TEMPLATE_CATALOG` + specs). Browser embed: `node tools/embed-templates.mjs` |
| Training packs | Stay in Agent Store / Context — **not** on GitHub |

```bash
node tools/export-diagram.mjs --macro drawRightTriangle --params '{"a":160,"b":120}' --out /tmp/tri.svg --validate
node tools/export-diagram.mjs --ops examples/frustum-square-ops.json --out /tmp/fr.svg --validate
npm test   # includes HKDSE eval suite
```

Demo fixtures: `examples/eval-out/demo-right-triangle.*`, `demo-frustum.*`.
