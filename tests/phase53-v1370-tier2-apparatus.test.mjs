/**
 * Phase 53 (v13.7.0): Tier-2 Physics Apparatus & Exam-Grid Primitives
 * 1. solenoid3D / addSolenoid3D
 * 2. commutator3D / addCommutator3D (split & slip modes)
 * 3. lens3D / addLens3D (biconvex, biconcave, cylindrical-convex, cylindrical-concave + holder)
 * 4. ultrasoundSetup / addUltrasoundSetup & aScanPlot / addAScanPlot
 * 5. labStand3D / addLabStand3D (full/back/front & occludeY Z-order splitting)
 * 6. meter3D / addMeter3D
 * 7. gridContrast: 'exam' (addCoordPlot & addCoordPlane)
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
  applyOps,
  validateDiagram,
  documentToSvg,
  summarizeDiagram,
  normalizePhysicsItem,
  physicsItemParts,
  physicsItemBounds,
  translatePhysicsItem,
} from "../src/diagram/index.mjs";
import { callTool } from "../mcp/server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("v13.7.0 registries & catalog: 132 ops, 43 physics kinds, 66 physics ops, APP_VERSION 13.7.0", () => {
  assert.equal(APP_VERSION, "14.0.0");
  assert.equal(OP_NAMES.length, 145);
  assert.equal(PHYSICS_KINDS.size, 56);
  for (const kind of [
    "solenoid3D",
    "commutator3D",
    "lens3D",
    "ultrasoundSetup",
    "aScanPlot",
    "labStand3D",
    "meter3D",
  ]) {
    assert.ok(PHYSICS_KINDS.has(kind), `PHYSICS_KINDS missing ${kind}`);
  }
  for (const name of OP_NAMES) {
    assert.ok(OP_CATALOG[name], `OP_CATALOG missing ${name}`);
  }
  const catAll = new Set(Object.values(OP_CATEGORIES).flat());
  for (const name of OP_NAMES) {
    assert.ok(catAll.has(name), `OP_CATEGORIES missing ${name}`);
  }
  const phyList = JSON.parse(callTool("list_ops", { category: "physics" }).content[0].text);
  assert.equal(phyList.opCount, 79);
});

test("1. solenoid3D: horizontal & vertical orientations, flanges, terminals, Z-order occlusion, translation", () => {
  const doc = applyOps(null, [
    {
      op: "addSolenoid3D",
      id: "solH",
      x: 160,
      y: 120,
      length: 130,
      coreRadius: 20,
      turns: 8,
      orientation: "horizontal",
      coreFill: "#E0E0E0",
      wireStyle: "thick",
      currentArrow: "down",
      terminals: ["bottom"],
      label: "Solenoid",
    },
    {
      op: "addSolenoid3D",
      id: "solV",
      x: 380,
      y: 140,
      length: 100,
      coreRadius: 18,
      turns: 7,
      orientation: "vertical",
      flanges: true,
      terminals: [
        { x: 430, y: 115, label: "A" },
        { x: 430, y: 165, label: "B" },
      ],
      label: "Coil",
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0, v.warnings.join("; "));

  for (const item of doc.physics) {
    const parts = physicsItemParts(item);
    assert.ok(parts.polygons.length >= 2, `${item.id}: missing 3D core/flange polygons`);
    assert.ok(parts.polylines.length >= 10, `${item.id}: missing helical windings`);
    assert.ok(parts.polylines.some((p) => p.z === 10), `${item.id}: back windings missing z=10`);
    assert.ok(parts.polylines.some((p) => p.z === 30), `${item.id}: front windings missing z=30`);
    const bb = physicsItemBounds(item);
    assert.ok(bb && bb.maxX > bb.minX && bb.maxY > bb.minY);
  }

  // Translation shifts explicit terminal coordinates too
  const solV = doc.physics.find((p) => p.id === "solV");
  const moved = translatePhysicsItem(solV, 25, -15);
  assert.equal(moved.x, solV.x + 25);
  assert.equal(moved.terminals[0].x, 455);
  assert.equal(moved.terminals[1].y, 150);

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="solenoid3D"/);
  assert.match(svg, /fill="#E0E0E0"/);
  // Ensure back winding polyline is emitted BEFORE core polygon in Z-sorted SVG
  const solHBlock = svg.slice(svg.indexOf('data-id="solH"'), svg.indexOf('data-id="solV"'));
  const firstPolyLineIdx = solHBlock.indexOf("<polyline ");
  const corePolyIdx = solHBlock.indexOf('fill="#E0E0E0"');
  assert.ok(firstPolyLineIdx > 0 && corePolyIdx > firstPolyLineIdx, "back windings must paint behind core cylinder");
});

test("2. commutator3D: split-ring (~35° gaps + brushes) and slip-ring (axially separated + brushes)", () => {
  const doc = applyOps(null, [
    {
      op: "addCommutator3D",
      id: "splitC",
      mode: "split",
      x: 150,
      y: 130,
      radius: 24,
      depth: 18,
      angle: 0,
      showAxis: true,
      showBrushes: true,
      brushLabels: ["X", "Y"],
      label: "Split-ring commutator",
    },
    {
      op: "addCommutator3D",
      id: "slipC",
      mode: "slip",
      x: 360,
      y: 130,
      radius: 22,
      depth: 16,
      showAxis: true,
      showBrushes: true,
      brushLabels: ["P", "Q"],
      label: "Slip rings",
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);

  for (const item of doc.physics) {
    const parts = physicsItemParts(item);
    assert.ok(parts.polygons.length >= 10, `${item.id}: missing 3D depth/brush faces`);
    const bb = physicsItemBounds(item);
    assert.ok(bb && bb.maxX - bb.minX > 40);
  }

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="commutator3D"/);
  assert.match(svg, />X</);
  assert.match(svg, />Y</);
  assert.match(svg, />P</);
  assert.match(svg, />Q</);
});

test("3. lens3D: all 4 shapes, opaque white glassFill, and wooden slotted holder", () => {
  const doc = applyOps(null, [
    { op: "addLens3D", id: "l1", shape: "biconvex", x: 100, y: 130, width: 46, height: 96, thickness: 14, holder: true, label: "Convex" },
    { op: "addLens3D", id: "l2", shape: "biconcave", x: 240, y: 130, width: 46, height: 96, thickness: 14, holder: true, label: "Concave" },
    { op: "addLens3D", id: "l3", shape: "cylindrical-convex", x: 380, y: 130, width: 42, height: 90, thickness: 16, label: "Cyl. convex" },
    { op: "addLens3D", id: "l4", shape: "cylindrical-concave", x: 510, y: 130, width: 42, height: 90, thickness: 16, glassFill: "#FFFFFF", label: "Cyl. concave" },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);

  const l1Parts = physicsItemParts(doc.physics[0]);
  assert.ok(l1Parts.polygons.some((p) => p.fill === "#FFFFFF" && p.z === 25), "opaque white glassFill missing");
  assert.ok(l1Parts.polygons.some((p) => p.z === 10), "back clamping jaw missing");
  assert.ok(l1Parts.polygons.some((p) => p.z === 40), "front clamping jaw missing");

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="lens3D"/);
  assert.match(svg, /fill="#FFFFFF"/);

  // Unknown shape throws clean error
  assert.throws(() => normalizePhysicsItem({ kind: "lens3D", x: 0, y: 0, shape: "prism" }), /unknown shape/);
});

test("4. ultrasoundSetup & aScanPlot: textures (skin/fat/muscle/liver/bone/soft), interfaceIndex, sharp ringing echo pulses", () => {
  const doc = applyOps(null, [
    {
      op: "addUltrasoundSetup",
      id: "us1",
      x: 150,
      y: 120,
      showGel: true,
      layerWidth: 160,
      interfaceIndex: 2,
      interfaceLabel: "Interface X",
      label: "Transducer",
      layers: [
        { label: "skin", thickness: 16, texture: "skin" },
        { label: "fat", thickness: 24, texture: "fat" },
        { label: "muscle", thickness: 36, texture: "muscle" },
        { label: "liver", thickness: 32, texture: "liver" },
        { label: "bone", thickness: 28, texture: "bone" },
      ],
    },
    {
      op: "addAScanPlot",
      id: "ascan1",
      x: 340,
      y: 100,
      width: 230,
      height: 120,
      xMax: 100,
      xStep: 20,
      xLabel: "time / μs",
      yLabel: "amplitude",
      label: "A-scan display",
      pulses: [
        { t: 8, amp: 0.96, label: "P", rings: 4 },
        { t: 42, amp: 0.68, label: "Q", rings: 3 },
        { t: 76, amp: 0.48, label: "R", rings: 3 },
      ],
    },
    {
      op: "addAScanPlot",
      id: "ascan2",
      x: 340,
      y: 265,
      width: 230,
      height: 100,
      xMax: 80,
      bipolar: true,
      showGrid: true,
      showBox: true,
      pulses: [
        { t: 10, amp: 0.9, rings: 3 },
        { t: 55, amp: 0.55, rings: 4 },
      ],
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);

  const usParts = physicsItemParts(doc.physics[0]);
  assert.ok(usParts.lines.length > 20, "muscle striations + bone cross-hatch lines expected");
  assert.ok(usParts.circles.length > 10, "fat lobules + liver stipple dots expected");
  assert.ok(usParts.lines.some((l) => l.strokeMult === 2.0), "interfaceIndex bold boundary expected");

  const ascanParts = physicsItemParts(doc.physics[1]);
  const trace = ascanParts.polylines.find((pl) => pl.points.length > 15);
  assert.ok(trace, "A-scan ringing waveform polyline expected");

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="ultrasoundSetup"/);
  assert.match(svg, /data-physics-kind="aScanPlot"/);
  assert.match(svg, /Interface X/);
  assert.match(svg, /A-scan display/);
});

test("5. labStand3D: full, back/front Z-order splitting, ring clamp & occludeY rod occlusion", () => {
  const doc = applyOps(null, [
    {
      op: "addLabStand3D",
      id: "standFull",
      x: 120,
      y: 250,
      height: 170,
      clampType: "clamp",
      occludeY: [140, 195],
      label: "Stand (occluded)",
    },
    {
      op: "addLabStand3D",
      id: "standBack",
      x: 300,
      y: 250,
      height: 170,
      clampType: "ring",
      part: "back",
      label: "Ring stand",
    },
    {
      op: "addLabStand3D",
      id: "standFront",
      x: 300,
      y: 250,
      height: 170,
      clampType: "ring",
      part: "front",
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);

  const fullParts = physicsItemParts(doc.physics[0]);
  const backParts = physicsItemParts(doc.physics[1]);
  const frontParts = physicsItemParts(doc.physics[2]);
  assert.ok(fullParts.polygons.length >= 6);
  assert.ok(backParts.polylines.length >= 1, "back ring arc missing");
  assert.ok(frontParts.polylines.length >= 1, "front ring arc missing");

  // translatePhysicsItem shifts occludeY by dy
  const moved = translatePhysicsItem(doc.physics[0], 10, 20);
  assert.deepEqual(moved.occludeY, [160, 215]);

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="labStand3D"/);
});

test("6. meter3D: 3D benchtop analog meter & d.c. power supply housing with Unicode minus terminals", () => {
  const doc = applyOps(null, [
    {
      op: "addMeter3D",
      id: "amm1",
      x: 80,
      y: 100,
      width: 126,
      height: 98,
      depth: 26,
      title: "Ammeter",
      dialLabel: "A",
      needleDeg: 22,
      showScale: true,
      scaleLabels: ["0", "2.5", "5"],
      terminals: ["+", "-"],
    },
    {
      op: "addMeter3D",
      id: "psu1",
      x: 260,
      y: 100,
      width: 134,
      height: 98,
      depth: 26,
      title: "d.c. power supply",
      dialLabel: "12 V",
      showScale: false,
      terminals: ["+", "−"],
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);
  // ASCII '-' normalized to proper Unicode minus '−'
  assert.deepEqual(doc.physics[0].terminals, ["+", "−"]);
  const parts = physicsItemParts(doc.physics[0]);
  assert.ok(parts.arcs.length >= 1, "curved scale arc missing");
  assert.ok(parts.lines.length >= 12, "scale ticks + needle missing");

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="meter3D"/);
  assert.match(svg, /d\.c\. power supply/);
  assert.match(svg, /−/);
});

test("7. gridContrast: 'exam' on addCoordPlot & addCoordPlane (backward-compatible default unchanged)", () => {
  const defaultDoc = applyOps(null, [
    {
      op: "addCoordPlot",
      id: "defPlot",
      ox: 80,
      oy: 220,
      unitPx: 30,
      xmin: 0,
      xmax: 5,
      ymin: 0,
      ymax: 4,
      showGrid: true,
      minorGrid: 5,
    },
  ]);
  assert.equal(defaultDoc.coordPlots[0].gridContrast, undefined, "default omits gridContrast to preserve legacy JSON");
  const defSvg = documentToSvg(defaultDoc);
  assert.match(defSvg, /stroke="#a8a8a8"/);
  assert.match(defSvg, /stroke="#d0d0d0"/);

  const examDoc = applyOps(null, [
    {
      op: "addCoordPlane",
      id: "examPlot",
      ox: 80,
      oy: 220,
      unitPx: 30,
      xmin: 0,
      xmax: 5,
      ymin: 0,
      ymax: 4,
      showGrid: true,
      minorGrid: 5,
      gridContrast: "exam",
      curves: [{ type: "line", params: { m: 0.7, c: 0.5 } }],
    },
  ]);
  const v = validateDiagram(examDoc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);
  assert.equal(examDoc.coordPlots[0].gridContrast, "exam");

  const examSvg = documentToSvg(examDoc);
  assert.match(examSvg, /stroke="#707070" stroke-width="0\.90"/);
  assert.match(examSvg, /stroke="#BDBDBD" stroke-width="0\.55"/);

  // Invalid gridContrast rejected by applyOps and validateDiagram
  assert.throws(
    () => applyOps(null, [{ op: "addCoordPlot", ox: 0, oy: 0, gridContrast: "high" }]),
    /gridContrast/
  );
  const badDoc = structuredClone(examDoc);
  badDoc.coordPlots[0].gridContrast = "neon";
  assert.equal(validateDiagram(badDoc).ok, false);
});

test("Standalone & app.js embed parity for v13.7.0 Tier-2 primitives and gridContrast", () => {
  const appJs = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  const standalone = fs.readFileSync(path.join(ROOT, "simple-diagram-standalone.html"), "utf8");
  for (const sym of [
    "solenoid3DParts",
    "commutator3DParts",
    "lens3DParts",
    "ultrasoundSetupParts",
    "aScanPlotParts",
    "labStand3DParts",
    "meter3DParts",
    'plot.gridContrast === "exam"',
  ]) {
    assert.ok(appJs.includes(sym), `app.js missing ${sym}`);
    assert.ok(standalone.includes(sym), `simple-diagram-standalone.html missing ${sym}`);
  }
  const summary = summarizeDiagram(
    applyOps(null, [{ op: "addSolenoid3D", x: 100, y: 100 }])
  );
  assert.equal(summary.counts.physicsKinds.solenoid3D, 1);
});
