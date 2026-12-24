/**
 * v13.6.0 — HKDSE Physics support unit + 2026 Past-Paper topology E2E tests.
 * Covers all 14 Physics ops (+ aliases), backward compatibility with Math v1 docs,
 * point-id interop, solution styling, and 5 real 2026 HKDSE Physics 1A topologies.
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  APP_VERSION,
  CIRCUIT_COMPONENTS,
  PHYSICS_KINDS,
  applyOps,
  documentToSvg,
  emptyDiagram,
  physicsItemBounds,
  physicsItemParts,
  translatePhysicsItem,
  validateDiagram,
} from "../src/diagram/index.mjs";

function assertCleanSvg(doc, name) {
  const v = validateDiagram(doc);
  assert.equal(v.ok, true, `${name} validation failed: ${v.errors.join("; ")}`);
  assert.equal(
    (v.warnings || []).filter((w) => w.startsWith("label-overlap-")).length,
    0,
    `${name} overlap warnings: ${(v.warnings || []).join("; ")}`
  );
  const svg = documentToSvg(doc, { scale: 2 });
  assert.ok(svg.includes("<svg"), `${name} missing <svg`);
  assert.equal(svg.includes("NaN"), false, `${name} contains NaN`);
  assert.equal(svg.includes("undefined"), false, `${name} contains undefined`);
  return svg;
}

test("backward compatibility: legacy 38-key Math doc without physics validates and exports cleanly", () => {
  const legacy = emptyDiagram();
  delete legacy.physics;
  legacy.points.push({ id: "A", x: 100, y: 100 }, { id: "B", x: 200, y: 100 });
  legacy.segments.push({ id: "AB", a: "A", b: "B", style: "solid" });
  const v = validateDiagram(legacy);
  assert.equal(v.ok, true, v.errors.join("; "));
  const svg = documentToSvg(legacy);
  assert.ok(svg.includes("<line"));
  assert.equal(APP_VERSION, "13.8.0");
  assert.equal(PHYSICS_KINDS.size, 46);
});

test("all IEC circuit component kinds normalize, generate geometry parts, and render to SVG", () => {
  const ops = [];
  let y = 60;
  for (const comp of CIRCUIT_COMPONENTS) {
    if (comp === "ground" || comp === "terminal" || comp === "junction") {
      ops.push({ op: "addCircuitComponent", component: comp, x: 120, y, label: comp });
    } else {
      ops.push({
        op: "addCircuitComponent",
        component: comp,
        x1: 80,
        y1: y,
        x2: 180,
        y2: y,
        label: comp,
        polarity: comp === "cell" || comp === "battery",
      });
    }
    y += 45;
  }
  // Also test aliases & style variants (bulb cross, ac terminals, resistor zigzag, closed switch)
  ops.push(
    { op: "addComponent", component: "lamp", bulbStyle: "cross", x1: 240, y1: 60, x2: 340, y2: 60, label: "L" },
    { op: "addComponent", component: "ac", acStyle: "terminals", x1: 240, y1: 110, x2: 340, y2: 110, label: "AC" },
    { op: "addComponent", component: "resistor", zigzag: true, x1: 240, y1: 160, x2: 340, y2: 160, label: "R_z" },
    { op: "addComponent", component: "switch", closed: true, x1: 240, y1: 210, x2: 340, y2: 210, label: "S" }
  );
  const doc = applyOps(null, ops);
  assert.equal(doc.physics.length, CIRCUIT_COMPONENTS.size + 4);
  const svg = assertCleanSvg(doc, "all-circuit-components");
  assert.ok(svg.includes('data-physics-kind="circuitComponent"'));
});

test("point-id interop, translatePhysicsItem, remove physics, and role:solution red ink", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "P", x: 100, y: 120, hidden: true },
    { op: "addPoint", id: "Q", x: 220, y: 120, hidden: true },
    { op: "addSpring", id: "spr1", from: "P", to: "Q", coils: 6, label: "k" },
    { op: "addForce", id: "f1", from: "Q", length: 50, deg: 0, label: "F", role: "solution" },
    { op: "addPulley", id: "pul1", x: 260, y: 120, r: 16, mountDeg: -90 },
    { op: "addCoil", id: "c1", x1: 100, y1: 220, x2: 240, y2: 220, core: "iron", currentArrow: "up", label: "N" },
    { op: "addParallelPlates", id: "pl1", x: 360, y: 200, length: 100, gap: 48, polarity: "+-", showFieldLines: true, leadLen: 16 },
    { op: "addSlits", id: "sl1", x: 480, y: 200, slitType: "double", height: 90, slitLabels: ["S_1", "S_2"] },
  ]);
  const svg = assertCleanSvg(doc, "physics-interop");
  assert.ok(svg.includes("#dc2626"), "solution vector should paint red");
  assert.ok(svg.includes('data-role="solution"'));

  const moved = translatePhysicsItem(doc.physics[0], 30, -20);
  assert.equal(moved.x1, 130);
  assert.equal(moved.y1, 100);
  assert.ok(physicsItemBounds(moved));
  assert.ok(physicsItemParts(moved).polylines.length >= 1);

  const removed = applyOps(doc, [{ op: "remove", type: "physics", id: "spr1" }]);
  assert.equal(removed.physics.length, doc.physics.length - 1);
  assert.equal(removed.physics.some((x) => x.id === "spr1"), false);
});

test("E2E 1 (2026 Phy 1A Q6 topology): 30° incline + stacked blocks + force & constant-velocity arrows", () => {
  const rad = (30 * Math.PI) / 180;
  // Base horizontal from A(100,320) to B(360,320), slope from A to C(325, 190)
  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 100, y: 320, hidden: true },
    { op: "addPoint", id: "B", x: 360, y: 320, hidden: true },
    { op: "addPoint", id: "C", x: 100 + 260 * Math.cos(rad), y: 320 - 260 * Math.sin(rad), hidden: true },
    { op: "addSegment", id: "base", a: "A", b: "B" },
    { op: "addSegment", id: "slope", a: "A", b: "C" },
    { op: "addAngleArc", vertex: "A", arm1: "B", arm2: "C", size: 32, text: "30°" },
    // Lower block (2 kg) resting on slope at t=0.48
    {
      op: "addBlock",
      id: "b2",
      x: 100 + 125 * Math.cos(rad),
      y: 320 - 125 * Math.sin(rad),
      w: 50,
      h: 26,
      deg: -30,
      anchor: "bottom",
      label: "2 kg",
    },
    // Upper block (1 kg) stacked directly on top of lower block
    {
      op: "addBlock",
      id: "b1",
      x: 100 + 125 * Math.cos(rad) - 26 * Math.sin(rad),
      y: 320 - 125 * Math.sin(rad) - 26 * Math.cos(rad),
      w: 36,
      h: 20,
      deg: -30,
      anchor: "bottom",
      label: "1 kg",
    },
    // Applied force F pulling upper block up-slope
    {
      op: "addForce",
      id: "vecF",
      x: 100 + 143 * Math.cos(rad) - 36 * Math.sin(rad),
      y: 320 - 143 * Math.sin(rad) - 36 * Math.cos(rad),
      length: 52,
      deg: -30,
      label: "F",
    },
    // Constant velocity arrow parallel above
    {
      op: "addVector",
      id: "vecV",
      x: 170,
      y: 195,
      length: 62,
      deg: -30,
      label: "constant velocity",
      labelPos: "mid",
      labelSide: "above",
      rotateLabel: true,
    },
  ]);
  const svg = assertCleanSvg(doc, "2026-Q6-incline");
  assert.ok(svg.includes("2 kg") && svg.includes("1 kg") && svg.includes("30°"));
});

test("E2E 2 (2026 Phy 1A Q13 topology): 3-loop standing wave + hatched wall + vibrator + length L", () => {
  const doc = applyOps(null, [
    { op: "addBlock", id: "vib", x: 100, y: 218, w: 30, h: 36, label: "" },
    { op: "addText", x: 100, y: 252, text: "vibrator", size: 13 },
    { op: "addWave", id: "w1", x: 115, y: 200, length: 240, amplitude: 24, cycles: 1.5, mode: "standing" },
    { op: "addSurface", id: "wall", x1: 355, y1: 155, x2: 355, y2: 245, hatchSide: "right", label: "wall" },
    { op: "addPoint", id: "L0", x: 115, y: 158, hidden: true },
    { op: "addPoint", id: "L1", x: 355, y: 158, hidden: true },
    { op: "addSegment", id: "spanL", a: "L0", b: "L1", style: "dotted", color: "#ffffff" },
    { op: "addLengthLabel", segmentId: "spanL", text: "L", style: "dim", side: "above" },
  ]);
  const svg = assertCleanSvg(doc, "2026-Q13-standing-wave");
  assert.ok(svg.includes('data-physics-kind="wave"'));
  assert.ok(svg.includes('data-physics-kind="surface"'));
});

test("E2E 3 (2026 Phy 1A Q17 topology): concave lens + principal axis + F, F' + incident & outgoing rays", () => {
  const doc = applyOps(null, [
    {
      op: "addLens",
      id: "lens1",
      lensType: "concave",
      x: 260,
      y: 220,
      height: 140,
      showAxis: true,
      axisLen: 300,
      focalLength: 70,
      focalLabels: ["F", "F'"],
      axisLabel: "principal axis",
    },
    { op: "addRay", id: "rayY", points: [[165, 145], [260, 195]], label: "Y", labelPos: "start" },
    { op: "addRay", id: "rayP", points: [[260, 195], [380, 150]], label: "P" },
    { op: "addRay", id: "rayQ", points: [[260, 195], [380, 190]], label: "Q" },
    { op: "addRay", id: "rayR", points: [[260, 195], [380, 238]], label: "R" },
    { op: "addRay", id: "rayS", points: [[260, 195], [330, 260]], label: "S" },
    { op: "addRay", id: "virt", points: [[260, 195], [190, 220]], style: "dashed" },
  ]);
  const svg = assertCleanSvg(doc, "2026-Q17-concave-lens");
  assert.ok(svg.includes('data-physics-kind="lens"'));
  assert.ok(svg.includes('data-physics-kind="ray"'));
});

test("E2E 4 (2026 Phy 1A Q23 topology): series-parallel circuit with battery, 3 bulbs, rheostat & orthogonal wires", () => {
  const doc = applyOps(null, [
    // Left bulb F
    { op: "addCircuitComponent", id: "bulbF", component: "bulb", x1: 120, y1: 140, x2: 200, y2: 140, label: "F", labelSide: "above" },
    // Parallel branch top: bulb G
    { op: "addWire", points: [[200, 140], [200, 100], [230, 100]], startDot: true },
    { op: "addCircuitComponent", id: "bulbG", component: "bulb", x1: 230, y1: 100, x2: 310, y2: 100, label: "G", labelSide: "above" },
    { op: "addWire", points: [[310, 100], [340, 100], [340, 140]], endDot: true },
    // Parallel branch bottom: bulb H
    { op: "addWire", points: [[200, 140], [200, 180], [230, 180]] },
    { op: "addCircuitComponent", id: "bulbH", component: "bulb", x1: 230, y1: 180, x2: 310, y2: 180, label: "H", labelSide: "below" },
    { op: "addWire", points: [[310, 180], [340, 180], [340, 140]] },
    // Right variable resistor R
    { op: "addCircuitComponent", id: "varR", component: "varResistor", x1: 340, y1: 140, x2: 450, y2: 140, label: "R", labelSide: "above" },
    // Bottom loop with 9 V battery
    { op: "addWire", points: [[450, 140], [450, 260], [330, 260]] },
    { op: "addCircuitComponent", id: "bat", component: "battery", cells: 2, x1: 240, y1: 260, x2: 330, y2: 260, label: "9 V", labelSide: "below" },
    { op: "addWire", points: [[240, 260], [120, 260], [120, 140]] },
  ]);
  const svg = assertCleanSvg(doc, "2026-Q23-circuit");
  assert.ok(svg.includes("9 V") && svg.includes(">F<") && svg.includes(">G<") && svg.includes(">H<"));
});

test("E2E 5 (2026 Phy 1A Q30 topology): uniform × magnetic field + rectangular loop PQRS + velocity vector v", () => {
  const doc = applyOps(null, [
    { op: "addFieldRegion", id: "Bfield", fieldType: "into", x: 140, y: 120, w: 280, h: 140, rows: 4, cols: 7, symbolSize: 4.2 },
    { op: "addPoint", id: "P", x: 205, y: 155, hidden: true },
    { op: "addPoint", id: "Q", x: 305, y: 155, hidden: true },
    { op: "addPoint", id: "R", x: 305, y: 225, hidden: true },
    { op: "addPoint", id: "S", x: 205, y: 225, hidden: true },
    { op: "addSegment", id: "PQ", a: "P", b: "Q" },
    { op: "addSegment", id: "QR", a: "Q", b: "R" },
    { op: "addSegment", id: "RS", a: "R", b: "S" },
    { op: "addSegment", id: "SP", a: "S", b: "P" },
    { op: "addLabel", pointId: "P", text: "P", ox: -12, oy: -12 },
    { op: "addLabel", pointId: "Q", text: "Q", ox: 12, oy: -12 },
    { op: "addLabel", pointId: "R", text: "R", ox: 12, oy: 12 },
    { op: "addLabel", pointId: "S", text: "S", ox: -12, oy: 12 },
    { op: "addLengthLabel", segmentId: "PQ", text: "h", side: "above", style: "text" },
    { op: "addLengthLabel", segmentId: "SP", text: "k", side: "left", style: "text", orient: "horizontal" },
    { op: "addVector", id: "vel", x1: 315, y1: 190, x2: 395, y2: 190, label: "v" },
  ]);
  const svg = assertCleanSvg(doc, "2026-Q30-bfield-loop");
  assert.ok(svg.includes('data-physics-kind="fieldRegion"'));
  assert.ok(svg.includes('data-physics-kind="vector"'));
});
