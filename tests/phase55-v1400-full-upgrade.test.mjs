/**
 * Phase 55 (v14.0.0): Full Upgrade Verification (Phase 1 + Phase 2 + Phase 3)
 * - Phase 1: cross-item zIndex, halo white casing, semantic weight, SVG gradients,
 *            exam-dim length mark, ribbon3d rotationArrow, doubleWall serpentineCoil,
 *            organic eyeCrossSection, exam switch, photocell lightArrow, xrayTube
 * - Phase 2: 28 vector stamps (addStamp), 3D iso module (addIsoBox, addIsoCylinder,
 *            addIsoHelix, addIsoFiberBundle), addSpline, addPixelGrid, addCallout
 * - Phase 3: component ports registry (getPhysicsPorts / resolvePortRef),
 *            port-to-port addWire (direct/hv/vh/curved) / addVector / addCallout,
 *            addSubfigure & addZoomCallout
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  OP_NAMES,
  OP_CATALOG,
  OP_CATEGORIES,
  PHYSICS_KINDS,
  CIRCUIT_COMPONENTS,
  STAMP_NAMES,
  STANDARD_SVG_GRADIENTS,
  applyOps,
  validateDiagram,
  documentToSvg,
  getPhysicsPorts,
  resolvePortRef,
  translatePhysicsItem,
} from "../src/diagram/index.mjs";
import { callTool } from "../mcp/server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("v14.0.0 registries & catalog: 145 ops, 56 physics kinds, 79 physics ops, 16 technical stamps", () => {
  assert.equal(APP_VERSION, "14.0.0");
  assert.equal(OP_NAMES.length, 145);
  assert.equal(PHYSICS_KINDS.size, 56);
  assert.equal(STAMP_NAMES.length, 16);
  assert.ok(CIRCUIT_COMPONENTS.has("xrayTube"));
  const newOps = [
    "addStamp",
    "addIsoBox",
    "addIsoCylinder",
    "addIsoHelix",
    "addIsoFiberBundle",
    "addSpline",
    "addPixelGrid",
    "addCallout",
    "addSubfigure",
    "addZoomCallout",
  ];
  for (const op of newOps) {
    assert.ok(OP_NAMES.includes(op), `OP_NAMES missing ${op}`);
    assert.ok(OP_CATALOG[op], `OP_CATALOG missing ${op}`);
    assert.ok(OP_CATEGORIES.physics.includes(op), `OP_CATEGORIES.physics missing ${op}`);
  }
  const phyList = JSON.parse(callTool("list_ops", { category: "physics" }).content[0].text);
  assert.equal(phyList.opCount, 79);
});

test("Phase 1: cross-item zIndex, halo casing, semantic weight, gradients & 5 reworked ops", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "P1", x: 40, y: 40 },
    { op: "addPoint", id: "P2", x: 180, y: 40 },
    { op: "addSegment", id: "s1", a: "P1", b: "P2", weight: "bold", halo: true },
    { op: "addLengthLabel", segmentId: "s1", text: "1.5 m", style: "exam-dim", orient: "horizontal", side: "above" },
    { op: "addRotationArrow", id: "rot1", x: 100, y: 120, r: 22, style: "ribbon3d", label: "180°", zIndex: 5 },
    { op: "addSerpentineCoil", id: "sc1", x: 220, y: 120, width: 44, height: 66, loops: 4, style: "doubleWall", zIndex: 2 },
    { op: "addEyeCrossSection", id: "eye1", x: 340, y: 120, r: 34, style: "organic", zIndex: 1 },
    { op: "addCircuitComponent", id: "sw1", component: "switch", x: 80, y: 220, closed: true, switchStyle: "exam" },
    { op: "addCircuitComponent", id: "pc1", component: "photocell", x: 200, y: 220, cathodeLabel: "C", anodeLabel: "A", lightArrow: true, lightLabel: "5 eV" },
    { op: "addCircuitComponent", id: "xr1", component: "xrayTube", x: 330, y: 220, cathodeLabel: "F", anodeLabel: "T" },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0, v.warnings.join("; "));

  const svg = documentToSvg(doc);
  assert.ok(svg.includes('stroke="#ffffff"'), "expected halo white casing");
  assert.ok(svg.includes('font-style="normal"'), "expected upright Roman exam typography for units/words");
  // zIndex ordering: eye1 (zIndex 1) must appear before sc1 (zIndex 2) and rot1 (zIndex 5)
  assert.ok(svg.indexOf('data-physics-kind="eyeCrossSection"') < svg.indexOf('data-physics-kind="serpentineCoil"'));
  assert.ok(svg.indexOf('data-physics-kind="serpentineCoil"') < svg.indexOf('data-physics-kind="rotationArrow"'));
  assert.ok(Object.keys(STANDARD_SVG_GRADIENTS).length >= 8);
});

test("Phase 2: 28 vector stamps, iso3d suite, spline, pixelGrid (pixels & atoms), callout", () => {
  // Verify every single one of the 28 stamps renders & validates cleanly
  const stampOps = STAMP_NAMES.map((name, i) => ({
    op: "addStamp",
    id: `stp_${name}`,
    name,
    x: 60 + (i % 7) * 95,
    y: 60 + Math.floor(i / 7) * 95,
    scale: 0.75,
    style: i % 5 === 0 ? "dashed" : "solid",
    flipX: i % 3 === 0,
  }));
  const stampDoc = applyOps(null, stampOps);
  const vs = validateDiagram(stampDoc);
  assert.equal(vs.ok, true, vs.errors.join("; "));
  assert.equal(vs.warnings.length, 0, vs.warnings.join("; "));
  const stampSvg = documentToSvg(stampDoc);
  assert.ok(stampSvg.includes('data-physics-kind="stamp"'));

  // Iso3D + Spline + PixelGrid + Callout
  const doc = applyOps(null, [
    { op: "addIsoBox", id: "b1", x: 100, y: 100, width: 64, height: 36, depth: 36, hiddenEdges: true, label: "N" },
    { op: "addIsoCylinder", id: "c1", x: 240, y: 100, rx: 30, ry: 11, height: 64, hollow: true, gradient: true, label: "drum" },
    { op: "addIsoHelix", id: "hx1", x: 380, y: 100, rx: 42, ry: 13, height: 24, turns: 3, winding: "cw", currentLabel: "I", halo: true },
    { op: "addIsoFiberBundle", id: "fb1", x: 520, y: 100, size: 38, length: 72, rows: 6, cols: 6, label: "coherent bundle" },
    { op: "addSpline", id: "sp1", points: [[60, 220], [120, 190], [180, 240], [240, 200]], arrowEnd: true, halo: true, weight: "medium" },
    { op: "addPixelGrid", id: "pg1", x: 340, y: 220, rows: 3, cols: 3, cellSize: 16, cells: [[0,1,0],[1,0,1],[1,0,1]], dimX: "r", dimY: "r" },
    { op: "addPixelGrid", id: "at1", x: 470, y: 220, mode: "atoms", rows: 2, cols: 6, cellSize: 12, label: "sample surface" },
    { op: "addCallout", id: "cal1", target: "b1.top", x: 140, y: 50, text: "magnet block", elbow: true },
  ]);
  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0, v.warnings.join("; "));
  const svg = documentToSvg(doc);
  assert.ok(svg.includes("sd-grad-cylinderH"), "explicit gradient:true emits cylinder gradient def");
  assert.ok(svg.includes('data-physics-kind="isoHelix"'));
  assert.ok(svg.includes('data-physics-kind="pixelGrid"'));
});

test("Phase 3: declarative component ports, auto-routing wires, forces, subfigures & zoomCallout", () => {
  const doc = applyOps(null, [
    { op: "addSubfigure", id: "sf1", x: 160, y: 130, width: 260, height: 180, caption: "Figure 1(a)" },
    { op: "addCircuitComponent", id: "bat", component: "battery", x: 90, y: 130, length: 56, deg: 90, label: "12 V" },
    { op: "addKnifeSwitch", id: "sw", x: 180, y: 195, closed: false, label: "S" },
    { op: "addIsoHelix", id: "coil", x: 220, y: 95, rx: 32, ry: 10, height: 20, turns: 3, leadLength: 18 },
    { op: "addWire", id: "w1", from: "bat.top", to: "coil.in", route: "hv", halo: true },
    { op: "addWire", id: "w2", from: "coil.out", to: "sw.right", route: "curved", curveOffset: 24 },
    { op: "addWire", id: "w3", from: "sw.left", to: "bat.bottom", route: "hv" },
    { op: "addBlock", id: "blk", x: 390, y: 140, width: 44, height: 30, label: "P" },
    { op: "addVector", id: "fN", from: "blk.bottom", dx: 0, dy: -54, label: "N" },
    { op: "addZoomCallout", id: "zm1", src: { x: 220, y: 95, w: 30, h: 24 }, dst: { x: 420, y: 260, w: 110, h: 76 }, label: "enlarged view" },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0, v.warnings.join("; "));

  // Verify port resolver directly
  const pCoil = resolvePortRef(doc, "coil.in");
  assert.ok(pCoil && Number.isFinite(pCoil.x) && Number.isFinite(pCoil.y));
  const blkPorts = getPhysicsPorts(doc.physics.find((p) => p.id === "blk"));
  assert.equal(blkPorts.bottom.x, 390);
  assert.equal(blkPorts.bottom.y, 155);

  // Verify translatePhysicsItem handles new coordinate fields (tx/ty, sx/sy/dx/dy)
  const zm = doc.physics.find((p) => p.id === "zm1");
  const movedZm = translatePhysicsItem(zm, 25, -15);
  assert.equal(movedZm.sx, zm.sx + 25);
  assert.equal(movedZm.dy, zm.dy - 15);

  const svg = documentToSvg(doc);
  assert.ok(svg.includes("Figure 1(a)"));
  assert.ok(svg.includes("enlarged view"));
});

test("Standalone & app.js embed parity for v14.0.0", () => {
  const appJs = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  const standalone = fs.readFileSync(path.join(ROOT, "simple-diagram-standalone.html"), "utf8");
  assert.ok(appJs.includes("isoHelixParts"), "app.js missing embedded iso3d.mjs");
  assert.ok(appJs.includes("stampParts"), "app.js missing embedded stamps.mjs");
  assert.ok(appJs.includes("zoomCalloutParts"), "app.js missing embedded annotations.mjs");
  assert.ok(standalone.includes("v14.0.0"), "standalone HTML missing v14.0.0");
});
