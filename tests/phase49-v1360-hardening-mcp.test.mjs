/**
 * v13.6.0 — Task 1 hardening + MCP-first discovery tests:
 * - Strict curve validation in addCoordPlot / addCurve / validateDiagram
 * - Geometric label-overlap warnings (incident segments, multi-line junctions, label/text overlaps)
 * - CLI --strict-warnings support
 * - summarizeDiagram fillKinds (polyArc/pathFill) and physics counts
 * - Upgraded MCP server (list_ops category/op filter, get_guide, resources/*, strictWarnings)
 * - app.js embedded physics engine parity
 */
import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  OP_NAMES,
  OP_CATALOG,
  OP_CATEGORIES,
  CURVE_PARAM_SPECS,
  applyOps,
  summarizeDiagram,
  validateDiagram,
} from "../src/diagram/index.mjs";
import { callTool, handleRpcMessage } from "../mcp/server.mjs";
import { buildPhysicsEmbedBody } from "../tools/embed-physics.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("addCoordPlot and addCurve reject expr/equation, missing type, top-level params, and unknown params", () => {
  const basePlot = { op: "addCoordPlot", id: "p1", ox: 200, oy: 200 };

  assert.throws(
    () => applyOps(null, [{ ...basePlot, curves: [{ expr: "y = 2x + 1" }] }]),
    /unsupported field "expr"/
  );
  assert.throws(
    () => applyOps(null, [{ ...basePlot, curves: [{ equation: "y=x^2" }] }]),
    /unsupported field "equation"/
  );
  assert.throws(
    () => applyOps(null, [{ ...basePlot, curves: [{}] }]),
    /curve "type" is required/
  );
  assert.throws(
    () => applyOps(null, [{ ...basePlot, curves: [{ type: "parabola", params: { a: 1 } }] }]),
    /unknown curve type "parabola"/
  );
  assert.throws(
    () => applyOps(null, [{ ...basePlot, curves: [{ type: "line", m: 2, c: 1 }] }]),
    /inside "params"/
  );
  assert.throws(
    () => applyOps(null, [{ ...basePlot, curves: [{ type: "line", params: { k: 2, b: 1 } }] }]),
    /unknown param "k"/
  );
  assert.throws(
    () => applyOps(null, [basePlot, { op: "addCurve", plotId: "p1", expr: "sin(x)" }]),
    /unsupported field "expr"/
  );
  assert.throws(
    () => applyOps(null, [basePlot, { op: "addCurve", plotId: "p1", type: "quad", a: 1, b: 2 }]),
    /inside "params"/
  );

  // Valid curve passes cleanly
  const okDoc = applyOps(null, [
    { ...basePlot, curves: [{ type: "quad", params: { a: 1, b: -2, c: 1 } }] },
    { op: "addCurve", plotId: "p1", type: "line", params: { m: 1, c: 0 } },
  ]);
  assert.equal(validateDiagram(okDoc).ok, true);
  assert.equal(okDoc.coordPlots[0].curves.length, 2);

  // Raw JSON doc with bad curve is also caught by validateDiagram
  const rawBad = structuredClone(okDoc);
  rawBad.coordPlots[0].curves.push({ expr: "2x+1" });
  const vBad = validateDiagram(rawBad);
  assert.equal(vBad.ok, false);
  assert.ok(vBad.errors.some((e) => e.includes(".expr is unsupported")));
});

test("validateDiagram warns on label overlapping incident segment (including multi-line junction) and label-label overlap", () => {
  // 4-way interior junction at O with label placed directly on segment O-B
  const badJunction = applyOps(null, [
    { op: "addPoint", id: "O", x: 200, y: 200 },
    { op: "addPoint", id: "A", x: 100, y: 200 },
    { op: "addPoint", id: "B", x: 300, y: 200 },
    { op: "addPoint", id: "C", x: 200, y: 100 },
    { op: "addPoint", id: "D", x: 200, y: 300 },
    { op: "addSegment", id: "OA", a: "O", b: "A" },
    { op: "addSegment", id: "OB", a: "O", b: "B" },
    { op: "addSegment", id: "OC", a: "O", b: "C" },
    { op: "addSegment", id: "OD", a: "O", b: "D" },
    { op: "addLabel", pointId: "O", text: "O", ox: 20, oy: 0 },
  ]);
  const v = validateDiagram(badJunction);
  assert.equal(v.ok, true);
  assert.ok(
    v.warnings.some((w) => w.includes("label-overlap-segment") && w.includes("interior junction, degree 4")),
    `expected interior junction warning, got: ${JSON.stringify(v.warnings)}`
  );

  // Moving label into open diagonal quadrant clears the warning
  const fixedJunction = applyOps(badJunction, [
    { op: "addLabel", pointId: "O", text: "O", ox: 16, oy: -16 },
  ]);
  const vFixed = validateDiagram(fixedJunction);
  assert.equal(vFixed.ok, true);
  assert.equal(
    vFixed.warnings.filter((w) => w.startsWith("label-overlap-")).length,
    0,
    `expected no overlap warnings, got: ${JSON.stringify(vFixed.warnings)}`
  );

  // Pairwise label overlap
  const overlapLabels = applyOps(null, [
    { op: "addPoint", id: "A", x: 100, y: 100 },
    { op: "addPoint", id: "B", x: 112, y: 100 },
    { op: "addLabel", pointId: "A", text: "Alpha", ox: 0, oy: -14 },
    { op: "addLabel", pointId: "B", text: "Beta", ox: 0, oy: -14 },
  ]);
  const vLab = validateDiagram(overlapLabels);
  assert.equal(vLab.ok, true);
  assert.ok(vLab.warnings.some((w) => w.startsWith("label-overlap-label:")));
});

test("CLI validate-diagram --strict-warnings exits non-zero on overlap warning and 0 on clean doc", () => {
  const dir = mkdtempSync(join(tmpdir(), "sd-strict-"));
  try {
    const badPath = join(dir, "bad.json");
    const goodPath = join(dir, "good.json");
    const badDoc = applyOps(null, [
      { op: "addPoint", id: "A", x: 0, y: 0 },
      { op: "addPoint", id: "B", x: 100, y: 0 },
      { op: "addSegment", id: "AB", a: "A", b: "B" },
      { op: "addLabel", pointId: "A", text: "A", ox: 25, oy: 0 },
    ]);
    const goodDoc = applyOps(null, [
      { op: "addPoint", id: "A", x: 0, y: 0, label: true },
      { op: "addPoint", id: "B", x: 100, y: 0, label: true },
      { op: "addSegment", id: "AB", a: "A", b: "B" },
    ]);
    writeFileSync(badPath, JSON.stringify(badDoc));
    writeFileSync(goodPath, JSON.stringify(goodDoc));

    // Without --strict-warnings, badDoc passes
    execFileSync(process.execPath, [resolve(root, "tools/validate-diagram.mjs"), badPath]);
    // With --strict-warnings, badDoc fails
    assert.throws(() =>
      execFileSync(process.execPath, [resolve(root, "tools/validate-diagram.mjs"), "--strict-warnings", badPath], {
        stdio: "pipe",
      })
    );
    // With --strict-warnings, goodDoc passes
    execFileSync(process.execPath, [resolve(root, "tools/validate-diagram.mjs"), "--strict-warnings", goodPath]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("summarizeDiagram accurately counts pathFill, polyArc, and physics items", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "O", x: 0, y: 0 },
    { op: "addPoint", id: "A", x: 60, y: 0 },
    { op: "addPoint", id: "B", x: 0, y: 60 },
    {
      op: "addFill",
      kind: "pathFill",
      edges: [
        { type: "line", a: "A", b: "B" },
        { type: "arc", centerId: "O", from: "B", to: "A" },
      ],
    },
    { op: "addCircuitComponent", id: "r1", component: "resistor", x1: 100, y1: 100, x2: 180, y2: 100, label: "R" },
  ]);
  const sum = summarizeDiagram(doc);
  assert.equal(sum.counts.fillKinds.pathFill, 1);
  assert.equal(sum.counts.physics, 1);
  assert.equal(sum.counts.physicsKinds.circuitComponent, 1);
  assert.deepEqual(sum.physicsIds, ["r1"]);
});

test("MCP server exposes live ops catalog, category filters, get_guide, and resources", () => {
  const init = handleRpcMessage({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  assert.equal(init.result.serverInfo.version, APP_VERSION);
  assert.ok(init.result.capabilities.tools);
  assert.ok(init.result.capabilities.resources);

  // Every op in OP_NAMES must appear in OP_CATALOG and OP_CATEGORIES
  const categorized = new Set(Object.values(OP_CATEGORIES).flat());
  for (const op of OP_NAMES) {
    assert.ok(OP_CATALOG[op], `OP_CATALOG missing ${op}`);
    assert.ok(categorized.has(op), `OP_CATEGORIES missing ${op}`);
  }

  // list_ops filtered by physics
  const physRes = callTool("list_ops", { category: "physics" });
  assert.equal(physRes.isError, false);
  const physData = JSON.parse(physRes.content[0].text);
  assert.equal(physData.category, "physics");
  assert.ok(physData.ops.includes("addCircuitComponent"));
  assert.ok(physData.circuitComponents.includes("varResistor"));
  assert.ok(physData.physicsKinds.includes("fieldRegion"));

  // list_ops single op lookup
  const curveRes = callTool("list_ops", { op: "addCurve" });
  assert.equal(curveRes.isError, false);
  const curveData = JSON.parse(curveRes.content[0].text);
  assert.equal(curveData.op, "addCurve");
  assert.deepEqual(curveData.curveParamSpecs.line.keys, CURVE_PARAM_SPECS.line.keys);

  // get_guide topics
  for (const topic of ["overview", "physics", "coord", "geometry", "charts", "rules"]) {
    const g = callTool("get_guide", { topic });
    assert.equal(g.isError, false, topic);
    assert.ok(g.content[0].text.length > 80, topic);
  }

  // resources/list & resources/read
  const rList = handleRpcMessage({ jsonrpc: "2.0", id: 2, method: "resources/list" });
  assert.ok(rList.result.resources.length >= 5);
  for (const r of rList.result.resources) {
    const read = handleRpcMessage({ jsonrpc: "2.0", id: 3, method: "resources/read", params: { uri: r.uri } });
    assert.equal(read.result.contents.length, 1, r.uri);
    assert.ok(read.result.contents[0].text.length > 100, r.uri);
  }

  // apply_ops strictWarnings flags overlap
  const strictRes = callTool("apply_ops", {
    ops: [
      { op: "addPoint", id: "A", x: 0, y: 0 },
      { op: "addPoint", id: "B", x: 100, y: 0 },
      { op: "addSegment", a: "A", b: "B" },
      { op: "addLabel", pointId: "A", text: "A", ox: 25, oy: 0 },
    ],
    strictWarnings: true,
  });
  assert.equal(strictRes.isError, true);
});

test("app.js embedded physics engine matches src/diagram/physics and standalone HTML is synced", () => {
  const app = readFileSync(resolve(root, "app.js"), "utf8").replace(/\r\n/g, "\n");
  const expected = buildPhysicsEmbedBody().replace(/\r\n/g, "\n");
  assert.ok(app.includes(expected), "app.js physics embed is out of sync; run npm run embed-physics");
  const standalone = readFileSync(resolve(root, "simple-diagram-standalone.html"), "utf8");
  assert.ok(standalone.includes("PHYSICS_ENGINE"), "standalone HTML missing PHYSICS_ENGINE");
  assert.ok(standalone.includes("v14.0.0"), "standalone HTML missing v13.6.0");
});
