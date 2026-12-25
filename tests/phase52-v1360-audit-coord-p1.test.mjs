/**
 * Phase 52 (v13.6.0):
 * - All-system P0 bug fixes & Canvas/SVG parity
 * - Coordinate system complete HKDSE upgrade (Math Core + M1/M2 + Physics)
 * - Physics P1 12 laboratory, thermal, medical physics & astronomy primitives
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
  CURVE_TYPES,
  applyOps,
  documentToSvg,
  validateDiagram,
  summarizeDiagram,
  coordIntegerTicks,
  coordEvalY,
  coordSampleOneCurve,
  coordDisplayedTickPositions,
  coordAngleTicks,
  physicsItemParts,
  physicsItemBounds,
} from "../src/diagram/index.mjs";
import { callTool } from "../mcp/server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("Batch 1 P0 fixes: single physics SVG emission, >180° arcs, standalone lengthLabel math+red arrows, hidden segments, reflex sector, multi-pattern charts", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 100, y: 120 },
    { op: "addPoint", id: "B", x: 240, y: 120 },
    { op: "addSegment", id: "sH", a: "A", b: "B", hidden: true },
    // Standalone length label with math text & solution red arrows
    { op: "addLengthLabel", x1: 100, y1: 160, x2: 240, y2: 160, text: "$\\sqrt{2}\\,L_0$", style: "dim", role: "solution" },
    // Reflex sector (>180°)
    { op: "addPoint", id: "O", x: 360, y: 140 },
    { op: "addPoint", id: "S0", x: 400, y: 140 },
    { op: "addPoint", id: "S1", x: 360, y: 100 },
    { op: "addSector", centerId: "O", startId: "S0", endId: "S1", mode: "arc", reflex: true },
    // Single foreground physics item (must NOT be emitted twice in SVG!)
    { op: "addBlock", id: "blk1", x: 180, y: 240, w: 44, h: 28, label: "$m$" },
    // Circular wavefront > 180° sweep + label
    { op: "addWavefront", mode: "circular", x: 340, y: 260, wavelength: 16, count: 2, startDeg: -120, endDeg: 120, label: "$S_1$" },
    // CRO with rounded bezel
    { op: "addCRO", x: 120, y: 340, width: 100, height: 70, rounded: true },
    // Energy levels matching by n label
    {
      op: "addEnergyLevels",
      x: 280,
      y: 340,
      width: 110,
      height: 100,
      levels: [
        { n: 1, energy: -13.6, energyText: "-13.6 eV" },
        { n: 2, energy: -3.4, energyText: "-3.4 eV" },
        { n: 3, energy: -1.5, energyText: "-1.5 eV" },
      ],
      transitions: [{ from: 3, to: 1, label: "$\\gamma$" }],
    },
    // Multi-pattern bar chart & standalone frequency polygon histogram
    { op: "addBarChart", x: 480, y: 220, plotW: 120, plotH: 90, categories: ["A", "B"], values: [4, 7], barPattern: "stipple" },
    { op: "addHistogram", x: 480, y: 380, plotW: 120, plotH: 90, boundaries: [0, 10, 20], values: [3, 6], barPattern: "crosshatch", showBars: false, showFrequencyPolygon: true },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  const svg = documentToSvg(doc);

  // Foreground physics block emitted ONCE (not duplicated)
  const blkMatches = svg.match(/data-id="blk1"/g) || [];
  assert.equal(blkMatches.length, 1, `expected blk1 once in SVG, got ${blkMatches.length}`);

  // Hidden segment sH is NOT stroked
  assert.equal(svg.includes('data-id="sH"'), false);

  // Solution lengthLabel has red arrowheads and rendered radical path
  assert.match(svg, /fill="#dc2626" stroke="none"/);
  assert.match(svg, /<tspan/);

  // >180° wavefront arc has large-arc-flag=1 and label S_1
  assert.match(svg, /A\d+\.\d+,\d+\.\d+ 0 1 [01]/);
  assert.match(svg, /S/);

  // Multi-pattern stipple bar chart emitted dots
  assert.ok((svg.match(/<circle /g) || []).length >= 5);
});

test("Batch 1 P0 fixes: validate.mjs text-only overlap, LaTeX width accuracy, MCP isError & one-shot exportSvg", () => {
  // Two colliding standalone texts with zero point labels must warn!
  const doc = applyOps(null, [
    { op: "addText", id: "t1", x: 100, y: 100, text: "Alpha" },
    { op: "addText", id: "t2", x: 105, y: 100, text: "Beta" },
  ]);
  const v = validateDiagram(doc);
  assert.equal(v.ok, true);
  assert.ok(v.warnings.some((w) => w.startsWith("text-overlap-text:")), `expected text-overlap-text warning: ${v.warnings}`);

  // MCP apply_ops with exportSvg:true & includeDoc:false returns SVG in one round-trip
  const mcpOk = callTool("apply_ops", {
    ops: [{ op: "addPivot", x: 100, y: 120, label: "$O$" }],
    exportSvg: true,
    includeDoc: false,
  });
  assert.equal(mcpOk.isError, false);
  const parsed = JSON.parse(mcpOk.content[0].text);
  assert.equal(parsed.doc, undefined);
  assert.ok(typeof parsed.svg === "string" && parsed.svg.includes("<svg") && parsed.svg.includes("</svg>"));

  // MCP apply_ops sets isError:true when validation fails on a corrupt doc
  const corruptDoc = { formatVersion: 99, points: [] };
  const mcpBad = callTool("apply_ops", { doc: corruptDoc, ops: [] });
  assert.equal(mcpBad.isError, true);
});

test("Batch 2 Coord System: OOM guard, log/non-zero-origin addPlotPoint, showFrame without grid, new curve types, circle intersections, addCurveTangent, feasible fractions", () => {
  // OOM guard on huge range (1000..1000000) must not hang or blow up memory
  const bigTicks = coordIntegerTicks(1000, 1000000, 1);
  assert.ok(bigTicks.length > 0 && bigTicks.length <= 500);

  // Log-scale H-R diagram: addPlotPoint with projectX/projectY must NOT hang or produce NaN!
  const hrDoc = applyOps(null, [
    {
      op: "addCoordPlot",
      id: "hr",
      ox: 80,
      oy: 300,
      xmin: 1000,
      xmax: 100000,
      ymin: 0.01,
      ymax: 10000,
      xScale: "log",
      yScale: "log",
      xReverse: true,
      plotW: 240,
      plotH: 180,
      showFrame: true,
      showArrows: false,
      axisLabelX: "Temperature / K",
      axisLabelY: "Luminosity / $L_\\odot$",
      axisLabelXPos: "bottom",
      axisLabelYPos: "side",
      curves: [
        { type: "power", params: { a: 1, p: 1 }, style: "solid" },
      ],
    },
    { op: "addPlotPoint", plotId: "hr", id: "S", u: 6000, v: 1, projectX: true, projectY: true, label: "Sun" },
  ]);
  assert.equal(validateDiagram(hrDoc).ok, true);
  const sunPt = hrDoc.points.find((p) => p.id === "S");
  assert.ok(Number.isFinite(sunPt.x) && Number.isFinite(sunPt.y));
  const hrSvg = documentToSvg(hrDoc);
  assert.match(hrSvg, /10/);
  assert.match(hrSvg, /rotate\(-90/);
  assert.match(hrSvg, /<rect /); // showFrame rendered even without showGrid

  // Reject u <= 0 on log x-axis
  assert.throws(() => applyOps(hrDoc, [{ op: "addPlotPoint", plotId: "hr", u: -5, v: 1 }]), /log axis/i);

  // M1/M2 curves: normal bell curve + shaded tail + cubic + reciprocal + poly + sqrt + abs + shifted exp/log + endpoints + addCurveTangent + circle intersection
  const mathDoc = applyOps(null, [
    {
      op: "addCoordPlot",
      id: "m1",
      ox: 200,
      oy: 220,
      unitPx: 30,
      xmin: -4,
      xmax: 4,
      ymin: -3,
      ymax: 4,
      angleAxisOn: false,
      curves: [
        { id: "bell", type: "normal", params: { mu: 0, sigma: 1, A: 2.5 } },
        { id: "cub", type: "cubic", params: { a: 0.25, b: 0, c: -1, d: 0 }, endpoints: ["open", "closed"] },
        { id: "rec", type: "reciprocal", params: { a: 1, h: 1, k: 0, p: 1 } },
        { id: "cir", type: "circle", params: { circleForm: "standard", h: 0, k: 0, r: 2 } },
        { id: "diag", type: "line", params: { m: 1, c: 0 } },
        { id: "polyC", type: "poly", params: { coeffs: [1, -1, 0.2] } },
        { id: "expS", type: "exp", params: { a: 1, b: Math.E, k: -0.5, h: 1, d: 0.5 } },
        { id: "logS", type: "log", params: { a: 1, base: 10, c: 2, h: -2, k: 1 } },
        { id: "sq", type: "sqrt", params: { a: 1, b: 1, h: 0, k: 0 } },
        { id: "ab", type: "abs", params: { a: 1, h: 1, k: -1 } },
      ],
      feasibleRegion: { inequalities: ["x/2 + y/3 <= 1", "x >= 0", "y >= 0"], pattern: "hatch" },
    },
    // Shaded normal tail P(Z >= 1)
    { op: "addAreaBetweenCurves", plotId: "m1", curve1: "bell", domain: [1, 3.5], pattern: "hatch" },
    // Circle × Line analytic intersection (2 roots: ±√2)
    { op: "addCurveIntersection", plotId: "m1", curve1: "cir", curve2: "diag", id: "I1", id2: "I2" },
    // Tangent line to cubic at x = 2 with touch point
    { op: "addCurveTangent", plotId: "m1", curve: "cub", u: 2, halfSpan: 1.5, showPoint: true, pointId: "T", pointLabel: "T" },
  ]);

  assert.equal(validateDiagram(mathDoc).ok, true);
  assert.ok(mathDoc.points.some((p) => p.id === "I1"));
  assert.ok(mathDoc.points.some((p) => p.id === "I2"));
  assert.ok(mathDoc.points.some((p) => p.id === "T"));
  const mathSvg = documentToSvg(mathDoc);
  assert.match(mathSvg, /<circle /); // endpoints open/closed
  assert.ok(mathSvg.includes("<clipPath")); // shaded tail + feasible region

  // angleAxisOn emits π-fraction ticks in headless SVG
  const trigDoc = applyOps(null, [
    {
      op: "addCoordPlot",
      ox: 80,
      oy: 160,
      unitPx: 30,
      xmin: 0,
      xmax: 2 * Math.PI,
      ymin: -1.5,
      ymax: 1.5,
      angleAxisOn: true,
      curves: [{ type: "sin", params: { A: 1, B: 1, C: 0, D: 0 } }],
    },
  ]);
  const trigSvg = documentToSvg(trigDoc);
  assert.match(trigSvg, /π\/2/);
  assert.match(trigSvg, /2π/);
  assert.ok(coordAngleTicks(0, 2 * Math.PI, false).length >= 4);
  assert.ok(coordDisplayedTickPositions(hrDoc.coordPlots[0], "x").length >= 2);
  assert.ok(CURVE_TYPES.has("normal") && CURVE_TYPES.has("reciprocal") && CURVE_TYPES.has("cubic") && CURVE_TYPES.has("poly"));
  assert.ok(Math.abs(coordEvalY({ type: "poly", params: { coeffs: [1, 2, 3] } }, 2) - 17) < 1e-9);
  assert.ok(coordSampleOneCurve(mathDoc.coordPlots[0], mathDoc.coordPlots[0].curves[2]).includes(null)); // reciprocal split at asymptote
});

test("Batch 3 Physics P1: all 12 lab, thermal, medical & astronomy primitives + aliases normalize, bound, validate, and export SVG", () => {
  const doc = applyOps(null, [
    { op: "addPivot", x: 100, y: 120, style: "fulcrum", label: "P" },
    { op: "addHinge", x: 160, y: 120, label: "H" },
    { op: "addSpringBalance", x1: 230, y1: 60, x2: 230, y2: 150, reading: 0.65, label: "3.2 N" },
    { op: "addRuler", x1: 60, y1: 200, x2: 260, y2: 200, ticks: 5, minorTicks: 5, unit: "cm" },
    { op: "addRetortStand", x: 320, y: 200, height: 130, clampY: 0.7, label: "stand" },
    { op: "addHollowArrow", x1: 380, y1: 120, x2: 430, y2: 120, fill: "paper", label: "motion" },
    { op: "addThermometer", x: 480, y: 180, length: 90, level: 0.6, label: "T" },
    { op: "addThermometer", x: 520, y: 180, length: 70, bent: true, deg: 0 },
    { op: "addBeaker", x: 110, y: 340, width: 68, height: 80, liquidLevel: 0.65, liquidLabel: "water", label: "beaker" },
    { op: "addPistonCylinder", x: 200, y: 310, width: 42, height: 90, pistonPos: 0.5, gasLabel: "gas" },
    { op: "addSerpentineCoil", x: 350, y: 310, width: 44, height: 64, loops: 4, label: "heater" },
    { op: "addEyeCrossSection", x: 460, y: 310, r: 34, label: "eye" },
    {
      op: "addUltrasoundProbe",
      x: 570,
      y: 260,
      deg: 90,
      layers: [
        { thickness: 26, label: "fat" },
        { thickness: 36, label: "muscle", shaded: true },
      ],
      label: "probe",
    },
    { op: "addSun", x: 100, y: 440, r: 16, label: "Sun" },
    { op: "addStar", x: 170, y: 440, r: 12, label: "Star X" },
    { op: "addCelestial", x: 240, y: 440, body: "planet", r: 14, label: "Saturn" },
  ]);

  assert.equal(doc.physics.length, 16);
  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  const summary = summarizeDiagram(doc);
  assert.equal(summary.counts.physics, 16);
  for (const item of doc.physics) {
    const parts = physicsItemParts(item);
    const total =
      parts.lines.length + parts.polylines.length + parts.polygons.length + parts.circles.length + parts.arcs.length;
    assert.ok(total > 0, `${item.kind} produced no geometry`);
    const bb = physicsItemBounds(item);
    assert.ok(bb && Number.isFinite(bb.minX) && bb.maxX > bb.minX, `${item.kind} invalid bounds`);
  }
  const svg = documentToSvg(doc);
  assert.ok(svg.includes("<svg") && svg.includes("</svg>"));
  assert.match(svg, /water/);
  assert.match(svg, /muscle/);
  assert.match(svg, /Saturn/);
});

test("Batch 4 Parity: app.js and simple-diagram-standalone.html include multi-pattern fills, physics arcs, and P1 engine", () => {
  const appJs = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  const standalone = fs.readFileSync(path.join(ROOT, "simple-diagram-standalone.html"), "utf8");
  assert.ok(appJs.includes("function patternPrimitivesInRectScreen"), "app.js missing patternPrimitivesInRectScreen");
  assert.ok(appJs.includes("ultrasoundProbeParts"), "app.js missing P1 lab-medical embed");
  assert.ok(appJs.includes("for (const arc of parts.arcs || [])"), "app.js svgPhysicsFallback missing arcs");
  assert.ok(appJs.includes('s === "dashdot"'), "app.js coordCurveStyleOf missing dashdot");
  assert.ok(standalone.includes("ultrasoundProbeParts"), "standalone HTML missing P1 embed");
  assert.ok(standalone.includes("patternPrimitivesInRectScreen"), "standalone HTML missing multi-pattern fills");
  assert.equal(OP_NAMES.length, 145);
  assert.equal(PHYSICS_KINDS.size, 56);
  assert.equal(APP_VERSION, "14.0.0");
  for (const name of OP_NAMES) {
    assert.ok(OP_CATALOG[name], `OP_CATALOG missing ${name}`);
  }
  const allCat = new Set(Object.values(OP_CATEGORIES).flat());
  for (const name of OP_NAMES) {
    assert.ok(allCat.has(name), `OP_CATEGORIES missing ${name}`);
  }
});
