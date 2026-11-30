/**
 * v13.5.66 — uncropped export stays tight; tangent ends omit the dot;
 * multi-character axisLabelY clears the y-arrow.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  applyOps,
  coordArrowWingLeft,
  coordYAxisNamePlace,
  documentToSvg,
} from "../src/diagram/index.mjs";

test("APP_VERSION is 13.5.86", () => {
  assert.equal(APP_VERSION, "13.5.86");
});

/** 2017 P2 batch 2, the figure that used to export as a blank sheet. */
const BATCH = [
  { op: "setMeta", autoScaleText: false, hideExportPoints: true },
  { op: "addText", x: 230, y: 35, text: "Q23", bold: true, size: 16 },
  {
    op: "addCoordPlot",
    id: "plot23",
    ox: 265,
    oy: 135,
    unitPx: 38,
    xmin: -3.2,
    xmax: 2.2,
    ymin: -3.6,
    ymax: 1.3,
    showTicks: false,
    showTickLabels: false,
    yTicks: [{ pos: -1, label: "-1" }],
    axisLabelX: "x",
    axisLabelY: "y",
    curves: [
      { id: "c23_1", type: "line", params: { m: 0.85, c: -1 }, domain: [-2.7, 1.85] },
      { id: "c23_2", type: "line", params: { m: 3.6, c: 3.8 }, domain: [-1.98, -0.82] },
    ],
  },
  { op: "addText", x: 152, y: 245, text: "L_1", size: 14 },
  { op: "addText", x: 208, y: 262, text: "L_2", size: 14 },
  { op: "addText", x: 645, y: 35, text: "Q28 (Bar Chart)", bold: true, size: 16 },
  {
    op: "addBarChart",
    x: 480,
    y: 265,
    plotW: 330,
    plotH: 155,
    categories: ["3", "4", "5", "6", "7"],
    values: [5, 20, 15, 10, 10],
    yMin: 0,
    yMax: 22.5,
    yTicks: [0, 5, 10, 15, 20],
    xLabel: "Number of tokens got",
    yLabel: "Number of children",
    barPattern: "hatch",
    showGrid: true,
  },
  { op: "addPoint", id: "Q28_RT", x: 810, y: 110, hidden: true },
  { op: "addPoint", id: "Q28_RB", x: 810, y: 265, hidden: true },
  { op: "addSegment", a: "Q28_RT", b: "Q28_RB" },
  { op: "addText", x: 1120, y: 35, text: "Q29 (Box-and-whisker Diagram)", bold: true, size: 16 },
  {
    op: "addBoxWhisker",
    y: 185,
    boxHeight: 42,
    capHeight: 0,
    showCaps: false,
    min: 964,
    q1: 1012,
    median: 1036,
    q3: 1132,
    max: 1204,
    showAxis: true,
    axisY: 245,
    axisMin: 925,
    axisMax: 1248,
    axisArrows: "none",
    guideStyle: "none",
    tickGridStyle: "dotted",
    axisLabel: "Number of online hours",
    ticks: [
      { pos: 940, label: "0" },
      964,
      { pos: 988, label: "10" },
      1012,
      { pos: 1036, label: "20" },
      1060,
      { pos: 1084, label: "30" },
      1108,
      { pos: 1132, label: "40" },
      1156,
      { pos: 1180, label: "50" },
      1204,
      { pos: 1228, label: "60" },
    ],
  },
  { op: "addText", x: 340, y: 355, text: "Q31 (Prompt + Options A-D)", bold: true, size: 16 },
  {
    op: "addCoordPlot",
    id: "plot31_0",
    ox: 370,
    oy: 485,
    unitPx: 26,
    xmin: -3.8,
    xmax: 2.2,
    ymin: -1.6,
    ymax: 3.2,
    showTicks: false,
    showTickLabels: false,
    xTicks: [
      { pos: -3, label: "-12" },
      { pos: 1, label: "4" },
    ],
    yTicks: [{ pos: 2, label: "10" }],
    axisLabelX: "x",
    axisLabelY: "y",
    curves: [
      {
        id: "c31_0",
        type: "quad",
        params: { a: -0.6667, b: -1.3333, c: 2 },
        domain: [-3.45, 1.45],
      },
    ],
  },
  { op: "addText", x: 780, y: 355, text: "Q33 (√y vs x)", bold: true, size: 16 },
  {
    op: "addCoordPlot",
    id: "plot33",
    ox: 715,
    oy: 565,
    unitPx: 34,
    xmin: -0.8,
    xmax: 4.6,
    ymin: -0.8,
    ymax: 4.8,
    showTicks: false,
    showTickLabels: false,
    xTicks: [{ pos: 3.2, label: "4" }],
    yTicks: [{ pos: 3.6, label: "8" }],
    axisLabelX: "x",
    axisLabelY: "√y",
    curves: [{ id: "c33", type: "line", params: { m: -1.125, c: 3.6 }, domain: [-0.42, 3.2] }],
  },
  { op: "addText", x: 1230, y: 680, text: "Q40 (Circle ABC with Tangent DE)", bold: true, size: 16 },
  { op: "addPoint", id: "Q40_O", x: 1230, y: 820, showDot: false, label: "O", labelOx: -12, labelOy: -4 },
  { op: "addPoint", id: "Q40_R", x: 1325, y: 820, hidden: true },
  { op: "addCircle", id: "Q40_c", centerId: "Q40_O", throughId: "Q40_R" },
  { op: "addPoint", id: "Q40_A", onCircle: "Q40_c", deg: 90, showDot: false, label: "A", labelOx: 0, labelOy: 16 },
  { op: "addPoint", id: "Q40_B", onCircle: "Q40_c", deg: -134, showDot: false, label: "B", labelOx: -12, labelOy: -6 },
  { op: "addPoint", id: "Q40_C", onCircle: "Q40_c", deg: -12, showDot: false, label: "C", labelOx: 12, labelOy: -2 },
  { op: "addTangent", id: "Q40_tanA", circleId: "Q40_c", touchId: "Q40_A", halfLen: 115, aId: "Q40_D", bId: "Q40_E" },
  { op: "addLabel", pointId: "Q40_D", text: "D", ox: -12, oy: 2 },
  { op: "addLabel", pointId: "Q40_E", text: "E", ox: 12, oy: 2 },
  { op: "addSegment", a: "Q40_O", b: "Q40_A" },
  { op: "addSegment", a: "Q40_O", b: "Q40_C" },
  { op: "addSegment", a: "Q40_A", b: "Q40_B" },
  { op: "addSegment", a: "Q40_B", b: "Q40_C" },
  { op: "addAngleArc", vertex: "Q40_B", arm1: "Q40_A", arm2: "Q40_C", size: 22 },
  { op: "setView", x: 740, y: 500, scale: 0.56 },
];

function textNodes(svg) {
  return [...svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)].map((m) => ({
    attrs: m[1],
    text: m[2].replace(/<[^>]+>/g, ""),
  }));
}

function attrNum(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}="([^"]+)"`));
  assert.ok(m, name);
  return Number(m[1]);
}

/** Top of the vertical axis nearest a label (the y-arrow tip). */
function yArrowTipNear(svg, x, y) {
  let best = null;
  for (const m of svg.matchAll(/<line\b([^>]*)\/>/g)) {
    const a = m[1];
    const num = (name) => Number((a.match(new RegExp(`\\b${name}="([^"]+)"`)) || [])[1]);
    const x1 = num("x1");
    const x2 = num("x2");
    if (Math.abs(x1 - x2) > 0.05) continue;
    if (Math.abs(x1 - x) > 40) continue;
    const top = Math.min(num("y1"), num("y2"));
    if (top > y + 20) continue;
    if (!best || top < best.y) best = { x: x1, y: top };
  }
  assert.ok(best, "y arrow");
  return best;
}

test("uncropped 8-in-1 export viewBox stays finite and tight", () => {
  const doc = applyOps(null, BATCH);
  const svg = documentToSvg(doc);
  const vb = svg.match(/viewBox="([^"]+)"/);
  assert.ok(vb);
  assert.equal(vb[1], "0 0 2667.20 1860.80");
  const width = Number(svg.match(/\bwidth="([^"]+)"/)[1]);
  const height = Number(svg.match(/\bheight="([^"]+)"/)[1]);
  assert.equal(width, 2668);
  assert.equal(height, 1861);
  assert.ok(width < 4096 && height < 4096);
  assert.ok(width * height < 12_000_000);
  assert.equal(svg.includes("NaN"), false);

  const circle = svg.match(/<circle\b([^>]*data-id="Q40_c"[^>]*)\/>/);
  assert.ok(circle, "circle Q40");
  assert.equal(attrNum(circle[1], "cx"), 2213.2);
  assert.equal(attrNum(circle[1], "cy"), 1608.4);
  assert.equal(attrNum(circle[1], "r"), 190);
  assert.match(circle[1], /fill="none"/);

  const filled = [...svg.matchAll(/<circle\b([^>]*)\/>/g)].filter((m) => !/fill="none"/.test(m[1]));
  assert.equal(filled.length, 0, "hideExportPoints drops default dots");
  assert.equal(svg.includes('data-id="Q40_D"'), false);
  assert.equal(svg.includes('data-id="Q40_E"'), false);

  let outside = 0;
  for (const m of svg.matchAll(/\b(?:x1|y1|x2|y2|cx|cy|x|y)="(-?[0-9.]+)"/g)) {
    const v = Number(m[1]);
    const horiz = /x/.test(m[0]);
    if (horiz ? v < -1 || v > width + 1 : v < -1 || v > height + 1) outside += 1;
  }
  assert.equal(outside, 0);
});

test("addTangent endpoints keep coordinates and omit the black dot", () => {
  const doc = applyOps(null, BATCH);
  const d = doc.points.find((p) => p.id === "Q40_D");
  const e = doc.points.find((p) => p.id === "Q40_E");
  assert.equal(d.x, 1115);
  assert.equal(d.y, 915);
  assert.equal(e.x, 1345);
  assert.equal(e.y, 915);
  assert.equal(d.marker, "none");
  assert.equal(e.marker, "none");
  assert.equal(d.hidden, undefined);
  assert.ok(doc.segments.some((s) => s.a === "Q40_D" && s.b === "Q40_E"));

  const bare = applyOps(null, [
    { op: "addPoint", id: "O", x: 0, y: 0 },
    { op: "addPoint", id: "A", x: 50, y: 0 },
    { op: "addCircle", id: "c", centerId: "O", throughId: "A" },
    { op: "addTangent", circleId: "c", touchId: "A", halfLen: 20, aId: "D", bId: "E" },
  ]);
  const shown = documentToSvg(bare, { hidePoints: false, scale: 1 });
  const dots = [...shown.matchAll(/<circle\b([^>]*)\/>/g)].filter((m) => /data-id="[DE]"/.test(m[1]));
  assert.equal(dots.length, 0, "omitted showDot stays undotted even if hideExportPoints is off");

  const forced = applyOps(null, [
    { op: "setMeta", hideExportPoints: true },
    { op: "addPoint", id: "O", x: 0, y: 0, showDot: false },
    { op: "addPoint", id: "A", x: 40, y: 0, showDot: false },
    { op: "addCircle", id: "c", centerId: "O", throughId: "A" },
    { op: "addTangent", circleId: "c", touchId: "A", halfLen: 20, aId: "D", bId: "E", showDot: true },
  ]);
  assert.equal(forced.points.find((p) => p.id === "D").x, 40);
  assert.equal(forced.points.find((p) => p.id === "D").y, -20);
  assert.equal(forced.points.find((p) => p.id === "E").y, 20);
  assert.equal(forced.points.find((p) => p.id === "D").showDot, true);
  const fsvg = documentToSvg(forced);
  assert.match(fsvg, /data-id="D"[^>]*\/>|<circle\b[^>]*data-id="D"/);
  const dCircle = fsvg.match(/<circle\b([^>]*data-id="D"[^>]*)\/>/);
  assert.ok(dCircle);
  assert.equal(attrNum(dCircle[1], "cx"), 184);
  assert.equal(attrNum(dCircle[1], "cy"), 64);
  assert.equal(attrNum(dCircle[1], "r"), 6.4);
  assert.match(dCircle[1], /fill="#111"/);

  const crossed = applyOps(null, [
    { op: "setMeta", hideExportPoints: true },
    { op: "addPoint", id: "O", x: 0, y: 0 },
    { op: "addPoint", id: "A", x: 40, y: 0 },
    { op: "addCircle", id: "c", centerId: "O", throughId: "A" },
    { op: "addTangent", circleId: "c", touchId: "A", halfLen: 20, aId: "D", bId: "E", marker: "x" },
  ]);
  assert.equal(crossed.points.find((p) => p.id === "D").marker, "x");
  assert.match(documentToSvg(crossed), /data-id="D"/);

  const radius = applyOps(null, [
    { op: "addPoint", id: "O", x: 0, y: 0 },
    { op: "addPoint", id: "A", x: 30, y: 0 },
    { op: "addCircle", id: "c", centerId: "O", throughId: "A" },
    { op: "addRadius", circleId: "c", deg: 90, throughPointId: "R" },
  ]);
  assert.equal(radius.points.find((p) => p.id === "R").marker, undefined);
});

test("multi-character axisLabelY clears the y arrow; a single y does not move", () => {
  assert.deepEqual(coordYAxisNamePlace("y", 7), { anchor: "start", align: "left", dx: 4, dy: -2 });
  assert.equal(coordYAxisNamePlace("√y", 7).dx, -10);
  assert.equal(coordYAxisNamePlace("√y", 7).dy, 6);
  assert.equal(coordYAxisNamePlace("√y", 7).anchor, "end");
  const wing = coordArrowWingLeft(Math.max(7, 2.7 * 3.2));
  assert.ok(Math.abs(wing - 4.63) < 0.01, `wing ${wing}`);
  const placed = coordYAxisNamePlace("√y", Math.max(7, 2.7 * 3.2));
  assert.equal(placed.dx, -10);
  assert.equal(placed.dy, 6);
  assert.ok(-placed.dx - wing >= 5);

  const doc = applyOps(null, BATCH);
  const svg = documentToSvg(doc);
  assert.equal(svg.includes("√"), false);
  const node = textNodes(svg).find((n) => n.text === "y" && n.attrs.includes('xml:space="preserve"'));
  assert.ok(node);
  assert.match(node.attrs, /text-anchor="start"/);
  assert.equal(attrNum(node.attrs, "x"), 1173.2);
  assert.equal(attrNum(node.attrs, "y"), 730);
  const tip = yArrowTipNear(svg, 1173.2, 730);
  assert.equal(tip.x, 1183.2);
  assert.equal(tip.y, 724);
  assert.ok(Math.abs(attrNum(node.attrs, "x") - (tip.x - 10)) < 0.02);
  assert.ok(Math.abs(attrNum(node.attrs, "y") - (tip.y + 6)) < 0.02);

  const single = documentToSvg(
    applyOps(null, [
      {
        op: "addCoordPlot",
        ox: 400,
        oy: 200,
        unitPx: 30,
        xmin: -2,
        xmax: 3,
        ymin: -2,
        ymax: 3,
        showTicks: false,
        showTickLabels: false,
        xTicks: [],
        yTicks: [],
        axisLabelY: "y",
      },
    ]),
    { scale: 2 }
  );
  const yNode = textNodes(single).find((n) => n.text === "y");
  assert.match(yNode.attrs, /text-anchor="start"/);
  const yTip = yArrowTipNear(single, attrNum(yNode.attrs, "x"), attrNum(yNode.attrs, "y"));
  assert.equal(attrNum(yNode.attrs, "x"), 164);
  assert.ok(Math.abs(attrNum(yNode.attrs, "x") - (yTip.x + 4)) < 0.02);
  assert.ok(Math.abs(attrNum(yNode.attrs, "y") - (yTip.y - 2)) < 0.02);
});

test("Copy PNG raster draws the SVG into (0, 0, canvas width, height)", () => {
  const app = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../app.js"), "utf8");
  const raster = app.slice(app.indexOf("function svgDocumentToPngBlob"), app.indexOf("function downloadPngBlob"));
  assert.match(raster, /documentToSvg\(doc/);
  assert.match(raster, /ctx2\.drawImage\(img, 0, 0, w, h\)/);
  assert.match(raster, /off\.width = w/);
  assert.match(raster, /off\.height = h/);
});
