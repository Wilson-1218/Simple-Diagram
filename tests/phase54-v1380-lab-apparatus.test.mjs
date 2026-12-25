/**
 * Phase 54 (v13.8.0): High-Frequency HKDSE Lab Apparatus Primitives & Upgrades
 * 1. solenoid3D upgrade (style: 'bobbin', plugTerminals, metalRing, 100% backwards-compatible default)
 * 2. knifeSwitch / addKnifeSwitch (open/closed, openDeg, flipX, labelSide, scale)
 * 3. meter3D upgrade (showKnob, terminalSide: 'bottom'|'left', style: 'meter'|'psu', 100% backwards-compatible default)
 * 4. humanSilhouette / addHumanSilhouette (pose: 'front'|'side', facing: 'right'|'left', feet anchored at y)
 * 5. analogClock / addAnalogClock (mode: 'clock'|'stopwatch', bezel, minute dots, numerals, hands, marker)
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

test("v13.8.0 registries & catalog: 135 ops, 46 physics kinds, 69 physics ops, APP_VERSION 13.8.0", () => {
  assert.equal(APP_VERSION, "14.0.0");
  assert.equal(OP_NAMES.length, 145);
  assert.equal(PHYSICS_KINDS.size, 56);
  for (const kind of ["knifeSwitch", "humanSilhouette", "analogClock"]) {
    assert.ok(PHYSICS_KINDS.has(kind), `PHYSICS_KINDS missing ${kind}`);
  }
  for (const opName of ["addKnifeSwitch", "addHumanSilhouette", "addAnalogClock"]) {
    assert.ok(OP_NAMES.includes(opName), `OP_NAMES missing ${opName}`);
    assert.ok(OP_CATALOG[opName], `OP_CATALOG missing ${opName}`);
    assert.ok(OP_CATEGORIES.physics.includes(opName), `OP_CATEGORIES.physics missing ${opName}`);
  }
  const phyList = JSON.parse(callTool("list_ops", { category: "physics" }).content[0].text);
  assert.equal(phyList.opCount, 79);
});

test("1. solenoid3D: style:'bobbin' with dense turns, flanges, plugTerminals, metalRing & backwards-compatible default", () => {
  // Backwards compatibility: default style omits style/plugTerminals/metalRing and defaults to 8 turns, flanges:false
  const legacyDoc = applyOps(null, [
    { op: "addSolenoid3D", id: "solDef", x: 120, y: 120, length: 120, coreRadius: 20 },
  ]);
  const solDef = legacyDoc.physics[0];
  assert.equal(solDef.style, undefined);
  assert.equal(solDef.turns, 8);
  assert.equal(solDef.flanges, false);
  assert.equal(solDef.plugTerminals, undefined);
  assert.equal(solDef.metalRing, undefined);

  // Bobbin style: defaults to 16 turns, flanges:true, plugTerminals:true, optional metalRing
  const doc = applyOps(null, [
    {
      op: "addSolenoid3D",
      id: "bobbinV",
      x: 180,
      y: 210,
      length: 76,
      coreRadius: 18,
      orientation: "vertical",
      style: "bobbin",
      metalRing: true,
      label: "coil",
    },
    {
      op: "addSolenoid3D",
      id: "bobbinH",
      x: 380,
      y: 210,
      length: 90,
      coreRadius: 16,
      orientation: "horizontal",
      style: "bobbin",
      plugTerminals: false,
      turns: 14,
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0, v.warnings.join("; "));

  const bV = doc.physics[0];
  assert.equal(bV.style, "bobbin");
  assert.equal(bV.turns, 16);
  assert.equal(bV.flanges, true);
  assert.equal(bV.plugTerminals, true);
  assert.equal(bV.metalRing, true);
  assert.equal(bV.ringFill, "#CFCFCF");
  assert.equal(bV.ringHeight, 8);

  const bH = doc.physics[1];
  assert.equal(bH.plugTerminals, false);
  assert.equal(bH.turns, 14);

  const partsV = physicsItemParts(bV);
  // Dense front turns (16) + back turns (15) + highlight arcs + ring inner rim
  assert.ok(partsV.polylines.length >= 30, `expected dense windings, got ${partsV.polylines.length}`);
  assert.ok(partsV.polygons.some((p) => p.fill === "#CFCFCF"), "metalRing fill missing");
  assert.ok(partsV.polygons.some((p) => p.fill === "#555555"), "plugTerminals dark socket hole missing");

  const bb = physicsItemBounds(bV);
  assert.ok(bb && bb.maxX > bb.minX && bb.maxY > bb.minY);
  const moved = translatePhysicsItem(bV, 30, -20);
  assert.equal(moved.x, bV.x + 30);
  assert.equal(moved.y, bV.y - 20);

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="solenoid3D"/);
  assert.match(svg, /fill="#CFCFCF"/);

  // Invalid style rejected
  assert.throws(() => normalizePhysicsItem({ kind: "solenoid3D", x: 0, y: 0, style: "toroid" }), /unknown style/);
});

test("2. knifeSwitch / addKnifeSwitch: open, closed, flipX, labelSide, scale, bounds, translation & validation", () => {
  const doc = applyOps(null, [
    {
      op: "addKnifeSwitch",
      id: "swOpen",
      x: 140,
      y: 220,
      width: 56,
      baseHeight: 8,
      closed: false,
      openDeg: 24,
      label: "S",
      labelSide: "top",
    },
    {
      op: "addKnifeSwitch",
      id: "swClosed",
      x: 260,
      y: 220,
      closed: true,
      flipX: true,
      label: "K",
      labelSide: "bottom",
      scale: 1.2,
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0, v.warnings.join("; "));

  const swOpen = doc.physics[0];
  const swClosed = doc.physics[1];
  const pOpen = physicsItemParts(swOpen);
  const pClosed = physicsItemParts(swClosed);

  assert.ok(pOpen.polygons.some((p) => p.fill === "#DCDCDC"), "shaded base missing");
  assert.ok(pOpen.polygons.some((p) => p.fill === "#4A4A4A"), "insulated handle missing");
  assert.equal(pOpen.texts[0].text, "S");
  assert.equal(pOpen.texts[0].italicIfPlain, true);

  // Open switch blade extends higher (smaller minY) than closed switch at same y (scaled comparison)
  const bbOpen = physicsItemBounds(swOpen);
  const swClosedSameScale = normalizePhysicsItem({ kind: "knifeSwitch", x: 140, y: 220, closed: true });
  const bbClosedSame = physicsItemBounds(swClosedSameScale);
  assert.ok(bbOpen.minY < bbClosedSame.minY, "open blade should extend higher than closed blade");

  // Bottom label sits below y
  assert.ok(pClosed.texts[0].y > swClosed.y);

  // Translation shifts bounds identically
  const moved = translatePhysicsItem(swOpen, 40, -15);
  const bbMoved = physicsItemBounds(moved);
  assert.ok(Math.abs(bbMoved.minX - (bbOpen.minX + 40)) < 1e-6);
  assert.ok(Math.abs(bbMoved.maxY - (bbOpen.maxY - 15)) < 1e-6);

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="knifeSwitch"/);
  assert.match(svg, />S</);

  assert.throws(() => normalizePhysicsItem({ kind: "knifeSwitch", x: 0, y: 0, labelSide: "left" }), /labelSide/);
});

test("3. meter3D: showKnob, terminalSide:'left', style:'psu' & 100% backwards-compatible default", () => {
  // Backwards compatibility check
  const defDoc = applyOps(null, [
    { op: "addMeter3D", id: "mDef", x: 60, y: 80, title: "Ammeter", dialLabel: "A" },
  ]);
  const mDef = defDoc.physics[0];
  assert.equal(mDef.style, undefined);
  assert.equal(mDef.showKnob, undefined);
  assert.equal(mDef.terminalSide, undefined);
  assert.deepEqual(mDef.terminals, ["+", "−"]);

  // PSU preset & custom knob/left-terminal configuration
  const doc = applyOps(null, [
    {
      op: "addMeter3D",
      id: "psuAuto",
      x: 100,
      y: 120,
      width: 128,
      height: 92,
      style: "psu",
      needleDeg: -14,
      title: "d.c. power supply",
    },
    {
      op: "addMeter3D",
      id: "meterKnob",
      x: 290,
      y: 120,
      width: 120,
      height: 98,
      showKnob: true,
      terminalSide: "bottom",
      terminals: ["+", "-"],
      dialLabel: "V",
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);

  const psu = doc.physics[0];
  assert.equal(psu.style, "psu");
  assert.equal(psu.showKnob, true);
  assert.equal(psu.terminalSide, "left");
  assert.deepEqual(psu.terminals, ["", ""]);

  const psuParts = physicsItemParts(psu);
  // Rotary knob circles + 2 left-stacked binding posts (3 circles each) + pivot boss
  assert.ok(psuParts.circles.length >= 10, `expected knob + left binding posts, got ${psuParts.circles.length}`);
  assert.ok(psuParts.circles.some((c) => c.fill === "#D8D8D8"), "rotary knob outer circle missing");
  // Left binding posts share the same cx near x + width * 0.13
  const leftPosts = psuParts.circles.filter((c) => c.fill === "#D4D4D4");
  assert.equal(leftPosts.length, 2);
  assert.ok(Math.abs(leftPosts[0].cx - leftPosts[1].cx) < 1e-6, "left terminals must stack vertically");
  assert.ok(leftPosts[1].cy > leftPosts[0].cy, "second left terminal must be below first");

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="meter3D"/);
  assert.match(svg, /d\.c\. power supply/);

  assert.throws(() => normalizePhysicsItem({ kind: "meter3D", x: 0, y: 0, style: "digital" }), /unknown style/);
  assert.throws(() => normalizePhysicsItem({ kind: "meter3D", x: 0, y: 0, terminalSide: "top" }), /terminalSide/);
});

test("4. humanSilhouette / addHumanSilhouette: front & side (left/right), feet anchored on y, bounds & translation", () => {
  const doc = applyOps(null, [
    { op: "addHumanSilhouette", id: "hFront", x: 120, y: 260, height: 76, pose: "front", label: "Front" },
    { op: "addHumanSilhouette", id: "hSideR", x: 240, y: 260, height: 76, pose: "side", facing: "right", fill: "#222222" },
    { op: "addHumanSilhouette", id: "hSideL", x: 340, y: 260, height: 76, pose: "side", facing: "left", scale: 1.15 },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);

  for (const item of doc.physics) {
    const parts = physicsItemParts(item);
    assert.equal(parts.polygons.length, 1);
    assert.ok(parts.polygons[0].points.length >= 60, `${item.id}: expected smooth Bezier contour`);
    const polyPts = parts.polygons[0].points;
    const minY = Math.min(...polyPts.map((p) => p.y));
    const maxY = Math.max(...polyPts.map((p) => p.y));
    const expectedH = item.height * item.scale;
    // Feet rest cleanly at item.y; crown at item.y - expectedH
    assert.ok(Math.abs(maxY - item.y) < 1e-4, `${item.id}: feet maxY=${maxY} should rest on y=${item.y}`);
    assert.ok(Math.abs(minY - (item.y - expectedH)) < 1e-4, `${item.id}: crown minY=${minY} should equal y - H`);
  }

  // Side left mirrors side right horizontally around x
  const rPts = physicsItemParts(doc.physics[1]).polygons[0].points;
  const lItemSameScale = normalizePhysicsItem({ kind: "humanSilhouette", x: 240, y: 260, height: 76, pose: "side", facing: "left" });
  const lPts = physicsItemParts(lItemSameScale).polygons[0].points;
  assert.equal(rPts.length, lPts.length);
  for (let i = 0; i < rPts.length; i++) {
    assert.ok(Math.abs(rPts[i].x + lPts[i].x - 480) < 1e-6);
    assert.ok(Math.abs(rPts[i].y - lPts[i].y) < 1e-6);
  }

  const moved = translatePhysicsItem(doc.physics[0], -25, 35);
  assert.equal(moved.x, 95);
  assert.equal(moved.y, 295);

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="humanSilhouette"/);
  assert.match(svg, /fill="#2B2B2B"/);

  assert.throws(() => normalizePhysicsItem({ kind: "humanSilhouette", x: 0, y: 0, pose: "sitting" }), /unknown pose/);
  assert.throws(() => normalizePhysicsItem({ kind: "humanSilhouette", x: 0, y: 0, facing: "up" }), /unknown facing/);
});

test("5. analogClock / addAnalogClock: clock mode (10:10:30 + plasticine marker), stopwatch mode, bounds & validation", () => {
  const doc = applyOps(null, [
    {
      op: "addAnalogClock",
      id: "clk1",
      x: 160,
      y: 160,
      radius: 52,
      hour: 10,
      minute: 10,
      second: 30,
      showSecondHand: true,
      showNumerals: true,
      showMinuteDots: true,
      bezelWidth: 5,
      bezelFill: "#666666",
      mode: "clock",
      marker: { hand: "second", t: 0.72, size: 4, fill: "#333333", label: "Q" },
      label: "Wall clock",
    },
    {
      op: "addAnalogClock",
      id: "sw1",
      x: 340,
      y: 160,
      radius: 46,
      minute: 2,
      second: 18,
      mode: "stopwatch",
      label: "Stopwatch",
    },
  ]);

  const v = validateDiagram(doc);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.equal(v.warnings.length, 0);

  const clk = doc.physics[0];
  const clkParts = physicsItemParts(clk);
  // Bezel + face + 60 minute dots + 2 center pin circles = 64 circles
  assert.equal(clkParts.circles.length, 64);
  // 12 numerals + marker label Q + clock label = 14 texts
  assert.equal(clkParts.texts.length, 14);
  assert.ok(clkParts.texts.some((t) => t.text === "12"));
  // Hour + minute + second + counterweight bar = 4 lines
  assert.equal(clkParts.lines.length, 4);
  // Marker capsule polygon
  assert.equal(clkParts.polygons.length, 1);
  assert.equal(clkParts.polygons[0].fill, "#333333");

  // Stopwatch has top crown polygons (3) + 60 radial tick lines + 60/5/10..55 numerals
  const swParts = physicsItemParts(doc.physics[1]);
  assert.ok(swParts.polygons.length >= 3, "stopwatch crown polygons missing");
  assert.ok(swParts.texts.some((t) => t.text === "60"), "stopwatch 60 numeral missing");
  assert.ok(swParts.texts.some((t) => t.text === "55"), "stopwatch 55 numeral missing");

  const bb = physicsItemBounds(clk);
  assert.ok(bb && bb.maxX - bb.minX >= 100);
  const moved = translatePhysicsItem(clk, 15, -10);
  const bbMoved = physicsItemBounds(moved);
  assert.ok(Math.abs(bbMoved.minX - (bb.minX + 15)) < 1e-6);

  const svg = documentToSvg(doc);
  assert.match(svg, /data-physics-kind="analogClock"/);
  assert.match(svg, /fill="#666666"/);
  assert.match(svg, />12</);
  assert.match(svg, />60</);

  assert.throws(() => normalizePhysicsItem({ kind: "analogClock", x: 0, y: 0, mode: "digital" }), /unknown mode/);
  assert.throws(
    () => normalizePhysicsItem({ kind: "analogClock", x: 0, y: 0, marker: { hand: "millisecond" } }),
    /marker\.hand/
  );
});

test("Standalone & app.js embed parity + summarizeDiagram for v13.8.0 primitives", () => {
  const appJs = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  const standalone = fs.readFileSync(path.join(ROOT, "simple-diagram-standalone.html"), "utf8");
  for (const sym of [
    "knifeSwitchParts",
    "humanSilhouetteParts",
    "analogClockParts",
    "sol3dEmitMetalRing",
    "sol3dEmitPlugTerminals",
    "v14.0.0",
  ]) {
    assert.ok(appJs.includes(sym), `app.js missing ${sym}`);
    assert.ok(standalone.includes(sym), `simple-diagram-standalone.html missing ${sym}`);
  }
  const summary = summarizeDiagram(
    applyOps(null, [
      { op: "addKnifeSwitch", x: 100, y: 100 },
      { op: "addHumanSilhouette", x: 200, y: 100 },
      { op: "addAnalogClock", x: 300, y: 100 },
    ])
  );
  assert.equal(summary.counts.physicsKinds.knifeSwitch, 1);
  assert.equal(summary.counts.physicsKinds.humanSilhouette, 1);
  assert.equal(summary.counts.physicsKinds.analogClock, 1);
});
