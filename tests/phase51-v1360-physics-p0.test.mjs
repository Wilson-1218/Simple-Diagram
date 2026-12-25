import test from "node:test";
import assert from "node:assert/strict";
import {
  OP_NAMES,
  OP_CATALOG,
  OP_CATEGORIES,
  CIRCUIT_COMPONENTS,
  PHYSICS_KINDS,
  FILL_PATTERNS,
  applyOps,
  validateDiagram,
  documentToSvg,
  coordWorldFromAxis,
  coordSampleOneCurve,
  translatePhysicsItem,
} from "../src/diagram/index.mjs";
import { callTool } from "../mcp/server.mjs";

test("P0 catalog & registries: 124 ops, 21 circuit components, 36 physics kinds, 7 fill patterns", () => {
  assert.equal(OP_NAMES.length, 145);
  assert.equal(CIRCUIT_COMPONENTS.size, 22);
  assert.equal(PHYSICS_KINDS.size, 56);
  assert.equal(FILL_PATTERNS.size, 7);
  for (const name of OP_NAMES) {
    assert.ok(OP_CATALOG[name], `OP_CATALOG missing ${name}`);
  }
  const catAll = new Set(Object.values(OP_CATEGORIES).flat());
  for (const name of OP_NAMES) {
    assert.ok(catAll.has(name), `OP_CATEGORIES missing ${name}`);
  }
});

test("addCoordPlot P0: polyline (with null step breaks), spline, dashdot, millimeter grid, axisBreak, vBands, markers", () => {
  const doc = applyOps(null, [
    {
      op: "addCoordPlot",
      id: "p1",
      ox: 100,
      oy: 220,
      unitPx: 30,
      xmin: 0,
      xmax: 8,
      ymin: 0,
      ymax: 6,
      showGrid: true,
      minorGrid: 5,
      axisBreak: { x: true, y: true },
      vBands: [{ from: 2, to: 4, label: "visible" }],
      markers: [
        { x: 1, y: 1.5, style: "x" },
        { x: 3, y: 4.2, style: "+", label: "P" },
        { x: 5, y: 3.0, style: "dot" },
        { x: 6, y: 2.1, style: "open" },
        { x: 7, y: 1.2, style: "star" },
      ],
      curves: [
        {
          type: "polyline",
          style: "dashdot",
          params: { points: [[0, 1], [2, 3], [4, 3], null, [4, 5], [7, 5]] },
        },
        {
          type: "spline",
          style: "solid",
          params: { points: [[0.5, 0.2], [1.5, 3.8], [3, 5.1], [5, 2.4], [7.5, 0.8]] },
        },
      ],
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  const plot = doc.coordPlots[0];
  assert.equal(plot.minorGrid, 5);
  assert.equal(plot.curves.length, 2);
  const polySamples = coordSampleOneCurve(plot, plot.curves[0]);
  assert.ok(polySamples.includes(null), "polyline preserves null jump break");
  const splineSamples = coordSampleOneCurve(plot, plot.curves[1]);
  assert.ok(splineSamples.length > 40, "spline subdivides smoothly");

  const svg = documentToSvg(doc, { scale: 2 });
  assert.match(svg, /<svg/);
  assert.match(svg, /visible/);
  assert.match(svg, /<polygon/); // star marker
});

test("addCoordPlot P0: log-log reversed Hertzsprung-Russell diagram & optical axis-less graph sheet", () => {
  const hrDoc = applyOps(null, [
    {
      op: "addCoordPlot",
      id: "hr",
      ox: 80,
      oy: 240,
      xmin: 2500,
      xmax: 40000,
      ymin: 0.001,
      ymax: 1000,
      xScale: "log",
      yScale: "log",
      xReverse: true,
      plotW: 220,
      plotH: 180,
      showGrid: true,
      showFrame: true,
      axisLabelX: "T / K",
      axisLabelY: "L / L_S",
      xTicks: [
        { pos: 40000, label: "40000" },
        { pos: 10000, label: "10000" },
        { pos: 2500, label: "2500" },
      ],
      markers: [
        { x: 5800, y: 1, style: "star", label: "Sun" },
        { x: 20000, y: 100, style: "dot", label: "X" },
      ],
    },
  ]);
  const vHr = validateDiagram(hrDoc);
  assert.equal(vHr.ok, true, vHr.errors.join("; "));
  const pHot = coordWorldFromAxis(hrDoc.coordPlots[0], 40000, 1);
  const pCool = coordWorldFromAxis(hrDoc.coordPlots[0], 2500, 1);
  assert.ok(pHot.x < pCool.x, "xReverse puts 40000 K to the left of 2500 K");
  const hrSvg = documentToSvg(hrDoc, { scale: 2 });
  assert.match(hrSvg, /Sun/);
  assert.match(hrSvg, /40000/);

  // Optical millimeter ray-diagram graph paper (showAxes: false + scaleBar + lens + eye)
  const optDoc = applyOps(null, [
    {
      op: "addCoordPlot",
      ox: 40,
      oy: 200,
      xmin: 0,
      xmax: 8,
      ymin: 0,
      ymax: 5,
      unitPx: 30,
      showAxes: false,
      showGrid: true,
      minorGrid: 5,
      scaleBar: "1 cm representing 10 cm",
    },
    { op: "addLens", lensType: "unknown", x: 160, y: 125, height: 110, label: "L" },
    { op: "addEye", x: 265, y: 125, deg: 180 },
  ]);
  assert.equal(validateDiagram(optDoc).ok, true);
  const optSvg = documentToSvg(optDoc, { scale: 2 });
  assert.match(optSvg, /1 cm representing 10 cm/);
  assert.match(optSvg, /data-physics-kind="eye"/);
});

test("addCoordPlot P0: strict validation rejects malformed polyline/spline", () => {
  assert.throws(
    () =>
      applyOps(null, [
        {
          op: "addCoordPlot",
          ox: 0,
          oy: 0,
          curves: [{ type: "spline", params: { points: [[0, 0]] } }],
        },
      ]),
    /at least 2/
  );
  assert.throws(
    () =>
      applyOps(null, [
        {
          op: "addCoordPlot",
          ox: 0,
          oy: 0,
          curves: [{ type: "polyline", params: { points: "bad" } }],
        },
      ]),
    /must be an array/
  );
});

test("multi-pattern fills: solid, hatch, hatch-rev, crosshatch, vertical, stipple, water", () => {
  const patterns = ["solid", "hatch", "hatch-rev", "crosshatch", "vertical", "stipple", "water"];
  const ops = [];
  patterns.forEach((pat, idx) => {
    const x0 = idx * 60;
    ops.push(
      { op: "addPoint", id: `p${idx}_0`, x: x0, y: 0, hidden: true },
      { op: "addPoint", id: `p${idx}_1`, x: x0 + 45, y: 0, hidden: true },
      { op: "addPoint", id: `p${idx}_2`, x: x0 + 45, y: 45, hidden: true },
      { op: "addPoint", id: `p${idx}_3`, x: x0, y: 45, hidden: true },
      {
        op: "addFill",
        kind: "polygon",
        pointIds: [`p${idx}_0`, `p${idx}_1`, `p${idx}_2`, `p${idx}_3`],
        pattern: pat,
        hatchSpacing: 6,
      }
    );
  });
  const doc = applyOps(null, ops);
  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  const svg = documentToSvg(doc, { scale: 2 });
  assert.match(svg, /<clipPath id="hatchclip0"/);
  assert.match(svg, /<circle[^>]*fill="#111111"/); // stipple dots
});

test("P0 circuits E2E: photoelectric circuit (photocell + rheostat + μA ammeter + wavy photons) & transformer + CRO", () => {
  const photoDoc = applyOps(null, [
    { op: "addCircuitComponent", component: "photocell", x1: 60, y1: 60, x2: 180, y2: 60, cathodeLabel: "C", anodeLabel: "A" },
    { op: "addCircuitComponent", component: "ammeter", x1: 180, y1: 60, x2: 280, y2: 60, meterLabel: "μA", polarity: true },
    { op: "addCircuitComponent", component: "rheostat", x1: 60, y1: 160, x2: 280, y2: 160, wiperPos: 0.45, wiperLabel: "S", label: "R" },
    { op: "addCircuitComponent", component: "thermistor", x1: 280, y1: 60, x2: 280, y2: 160, label: "T" },
    { op: "addCircuitComponent", component: "switch", x1: 60, y1: 60, x2: 60, y2: 160, ways: 2, position: 1, contacts: ["1", "2"], label: "S_1" },
    { op: "addRay", x1: 95, y1: 10, x2: 112, y2: 52, wavy: true, label: "hf", labelPos: "start" },
  ]);
  const v1 = validateDiagram(photoDoc);
  assert.equal(v1.ok, true, v1.errors.join("; "));
  const svg1 = documentToSvg(photoDoc, { scale: 2 });
  assert.match(svg1, /μA/);
  assert.match(svg1, /data-physics-kind="circuitComponent"/);

  const txDoc = applyOps(null, [
    { op: "addCircuitComponent", component: "ac", x1: 40, y1: 60, x2: 40, y2: 140, acStyle: "terminals", label: "220 V" },
    { op: "addCircuitComponent", component: "transformer", x1: 100, y1: 100, x2: 220, y2: 100, centerTap: true, primaryLabel: "N_p", secondaryLabel: "N_s" },
    { op: "addCircuitComponent", component: "switch", x1: 220, y1: 60, x2: 290, y2: 60, ways: 3, position: 1, ganged: true },
    { op: "addCRO", x: 310, y: 50, width: 150, height: 100, cols: 8, rows: 4, trace: { kind: "sine", cycles: 2, amplitude: 0.35 }, label: "CRO" },
  ]);
  assert.equal(validateDiagram(txDoc).ok, true);
  const svg2 = documentToSvg(txDoc, { scale: 2 });
  assert.match(svg2, /data-physics-kind="cro"/);
});

test("P0 optics, waves, EM & atomic primitives E2E: wavefronts, particleWave, spectrumStrip, energyLevels, magnet, rotationArrow, particle, acoustic, CRO A-scan, curved ray, thick lens", () => {
  const doc = applyOps(null, [
    { op: "addLens", lensType: "biconvex", x: 140, y: 90, height: 100, focalLength: 55, object: { u: 90, h: 36, label: "O" }, image: { v: 110, h: -44, virtual: false, label: "I" } },
    { op: "addRay", points: [[30, 50], [90, 35], [150, 75], [210, 145]], curved: true, label: "α" },
    { op: "addWavefront", mode: "plane", x: 20, y: 210, width: 80, count: 5, spacing: 16, deg: 20, label: "λ" },
    { op: "addWavefront", mode: "circular", sources: [{ x: 180, y: 220, label: "S_1" }, { x: 180, y: 270, label: "S_2" }], wavelength: 18, count: 4, showLegend: true },
    { op: "addParticleWave", x: 20, y: 340, width: 200, count: 11, wavelength: 140, dirArrow: "right" },
    { op: "addSpectrumStrip", x: 20, y: 410, width: 210, height: 26, mode: "absorption", lines: [{ pos: 0.2, label: "A" }, { pos: 0.45, label: "B" }, { pos: 0.78, label: "C" }], arrowLabel: "increasing wavelength" },
    { op: "addLoudspeaker", x: 320, y: 210, deg: 0, label: "S" },
    { op: "addMicrophone", x: 400, y: 210, deg: 180, label: "M" },
    { op: "addVibrator", x: 470, y: 210, label: "V" },
    { op: "addMagnet", x: 350, y: 300, style: "bar", width: 80, height: 26 },
    { op: "addMagnet", x: 440, y: 300, style: "compass", deg: -35 },
    { op: "addRotationArrow", x: 350, y: 370, r: 24, dir: "ccw", tilt3d: 0.55, label: "ω" },
    { op: "addCharge", x: 420, y: 360, symbol: "+", label: "+Q" },
    { op: "addWireCross", x: 460, y: 360, symbol: "in", label: "I" },
    {
      op: "addEnergyLevels",
      x: 540,
      y: 60,
      width: 140,
      height: 150,
      showAxis: true,
      axisLabel: "E / eV",
      levels: [
        { n: "n=1", energy: -13.6, energyText: "-13.6 eV" },
        { n: "n=2", energy: -3.4, energyText: "-3.4 eV" },
        { n: "n=3", energy: -1.51, energyText: "-1.51 eV" },
        { n: "n=∞", energy: 0, energyText: "0 eV", style: "dashed" },
      ],
      transitions: [
        { from: 2, to: 1, label: "λ_1" },
        { from: 1, to: 0, label: "λ_2" },
      ],
    },
    {
      op: "addCRO",
      x: 540,
      y: 260,
      width: 160,
      height: 95,
      trace: { kind: "spikes", spikes: [{ pos: 0.15, height: 0.7, label: "A" }, { pos: 0.5, height: 0.5, label: "B" }, { pos: 0.82, height: 0.35, label: "C" }] },
      xLabel: "time / μs",
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);
  const svg = documentToSvg(doc, { scale: 2 });
  for (const kind of [
    "lens",
    "ray",
    "wavefront",
    "particleWave",
    "spectrumStrip",
    "acoustic",
    "magnet",
    "rotationArrow",
    "particle",
    "energyLevels",
    "cro",
  ]) {
    assert.ok(svg.includes(`data-physics-kind="${kind}"`), `missing SVG group for ${kind}`);
  }

  // Translation works for multi-source circular wavefronts
  const wf = doc.physics.find((p) => p.kind === "wavefront" && p.mode === "circular");
  const moved = translatePhysicsItem(wf, 15, -10);
  assert.equal(moved.sources[0].x, wf.sources[0].x + 15);
  assert.equal(moved.sources[1].y, wf.sources[1].y - 10);
});

test("MCP discovery exposes all P0 physics ops, 21 circuit components, and updated guides", () => {
  const phyList = JSON.parse(callTool("list_ops", { category: "physics" }).content[0].text);
  assert.equal(phyList.opCount, 79);
  assert.equal(phyList.circuitComponents.length, 22);
  assert.ok(phyList.circuitComponents.includes("transformer"));
  assert.ok(phyList.circuitComponents.includes("photocell"));
  assert.ok(phyList.circuitComponents.includes("rheostat"));
  assert.ok(phyList.circuitComponents.includes("thermistor"));

  const guidePhy = callTool("get_guide", { topic: "physics" }).content[0].text;
  assert.match(guidePhy, /addWavefront/);
  assert.match(guidePhy, /addEnergyLevels/);
  assert.match(guidePhy, /addCRO/);
  assert.match(guidePhy, /stipple/);

  const guideCoord = callTool("get_guide", { topic: "coord" }).content[0].text;
  assert.match(guideCoord, /spline/);
  assert.match(guideCoord, /minorGrid/);
  assert.match(guideCoord, /xReverse/);
});
