/**
 * v13.5.74 — small-span export strokes, collinear dedupe, PNG pixel size.
 * v13.5.75 — geometry stroke-width is 1.5 × spanNorm at every export scale.
 * 2018-P2-Q23 span 156 → 1.5 × 0.4875 = 0.73125, written 0.731.
 * normalizeStroke:false keeps spanNorm at 1, so the same lines are 1.500.
 * autoScaleText false still keeps text at 14 × export scale.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  applyOps,
  documentToSvg,
  findDseTemplate,
  mergeCollinearSegments,
  smallSpanStrokeScale,
  REF_STROKE_SPAN,
  STROKE_SCALE_FLOOR,
} from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function strokeWidths(svg) {
  return [...svg.matchAll(/stroke-width="([0-9.]+)"/g)].map((m) => m[1]);
}

function lineEls(svg) {
  return [...svg.matchAll(/<line\b([^/]*)\/>/g)].map((m) => m[0]);
}

test("APP_VERSION is 13.5.83", () => {
  assert.equal(APP_VERSION, "13.5.83");
});

test("2018-P2-Q23 stroke widths are the measured small-span values", () => {
  const doc = applyOps(null, findDseTemplate("2018-P2-Q23").ops);
  assert.notEqual(doc.autoScaleText, false);
  assert.equal(smallSpanStrokeScale(156), 156 / 320);
  assert.equal(156 / REF_STROKE_SPAN, 0.4875);

  const scaled = documentToSvg(doc, { scale: 2 });
  const raw = documentToSvg(doc, { scale: 2, normalizeStroke: false });
  assert.deepEqual(strokeWidths(scaled), Array(10).fill("0.731"));
  assert.deepEqual(strokeWidths(raw), Array(10).fill("1.500"));
  assert.match(scaled, /viewBox="0 0 360\.00 360\.00"/);
  assert.match(scaled, /width="360" height="360"/);

  const scale1 = documentToSvg(doc, { scale: 1 });
  const scale1Raw = documentToSvg(doc, { scale: 1, normalizeStroke: false });
  assert.deepEqual(strokeWidths(scale1), Array(10).fill("0.731"));
  assert.deepEqual(strokeWidths(scale1Raw), Array(10).fill("1.500"));
  assert.ok(Number(strokeWidths(scale1)[0]) < 1.2);

  const strip = (svg) =>
    svg.replace(/stroke-width="[0-9.]+"/g, 'stroke-width="X"').replace(/stroke-dasharray="[^"]*"/g, "");
  assert.equal(strip(scaled), strip(raw));
  assert.equal(lineEls(scaled).length, 10);
});

test("autoScaleText false keeps text scale 1; stroke stays the spanNorm width", () => {
  const doc = applyOps(null, [
    { op: "setMeta", autoScaleText: false },
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 156, y: 0 },
    { op: "addPoint", id: "C", x: 0, y: 156 },
    { op: "addSegment", id: "AB", a: "A", b: "B" },
    { op: "addLabel", pointId: "A", text: "A", size: 14, ox: 0, oy: -16 },
  ]);
  const svg = documentToSvg(doc, { scale: 2 });
  const one = documentToSvg(doc, { scale: 1 });
  assert.match(svg, /stroke-width="0\.806"/);
  assert.match(one, /stroke-width="0\.806"/);
  assert.equal(svg.includes('stroke-width="2.70"'), false);
  assert.equal(one.includes('stroke-width="1.35"'), false);
  assert.match(svg, /font-size="28\.00"/);
  assert.match(svg, /<text x="32\.40" y="43\.60"/);
  assert.match(one, /font-size="14\.00"/);
});

test("small-span dashed segments scale the dash array with the stroke", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 156, y: 0 },
    { op: "addSegment", id: "AB", a: "A", b: "B", style: "dashed" },
  ]);
  const scaled = documentToSvg(doc, { scale: 2 });
  const raw = documentToSvg(doc, { scale: 2, normalizeStroke: false });
  assert.match(scaled, /stroke-width="0\.731"/);
  assert.match(raw, /stroke-width="1\.500"/);
  assert.match(scaled, /stroke-dasharray="3\.29 2\.47"/);
  assert.match(raw, /stroke-dasharray="6\.75 5\.06"/);
  const scale1 = documentToSvg(doc, { scale: 1 });
  assert.match(scale1, /stroke-width="0\.731"/);
  assert.match(scale1, /stroke-dasharray="3\.29 2\.47"/);
});

test("span at or above 320 does not change export strokes", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 320, y: 0 },
    { op: "addPoint", id: "C", x: 0, y: 240 },
    { op: "addSegment", id: "AB", a: "A", b: "B" },
  ]);
  assert.equal(smallSpanStrokeScale(320), 1);
  assert.equal(smallSpanStrokeScale(400), 1);
  assert.equal(
    documentToSvg(doc, { scale: 2 }),
    documentToSvg(doc, { scale: 2, normalizeStroke: false })
  );
});

test("tiny figures use the 0.48 stroke floor, not 0.45", () => {
  assert.equal(smallSpanStrokeScale(40), STROKE_SCALE_FLOOR);
  assert.equal(STROKE_SCALE_FLOOR, 0.48);
  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 40, y: 0 },
    { op: "addPoint", id: "C", x: 0, y: 40 },
    { op: "addSegment", id: "AB", a: "A", b: "B" },
  ]);
  const scaled = strokeWidths(documentToSvg(doc, { scale: 2 }));
  const raw = strokeWidths(documentToSvg(doc, { scale: 2, normalizeStroke: false }));
  assert.equal(scaled[0], "0.720");
  assert.equal(raw[0], "1.500");
});

test("2018-P2-Q39 drops the overlapping EA stroke and keeps the tangent envelope", () => {
  const doc = applyOps(null, findDseTemplate("2018-P2-Q39").ops);
  assert.equal(doc.autoScaleText, false);
  const segIds = doc.segments.map((s) => s.id);
  assert.deepEqual(segIds, ["tan", "s_0007", "s_0008", "s_0009", "s_0010"]);
  const before = JSON.stringify(doc.segments);
  const svg = documentToSvg(doc, { scale: 2 });
  assert.equal(JSON.stringify(doc.segments), before);
  assert.equal(svg.includes('data-id="s_0007"'), false);
  assert.match(
    svg,
    /<line x1="57\.60" y1="476\.31" x2="487\.42" y2="491\.32" stroke="#111" stroke-width="1\.139" stroke-linecap="round" data-id="tan" \/>/
  );
  const world = doc.segments.map((s) => {
    const a = doc.points.find((p) => p.id === s.a);
    const b = doc.points.find((p) => p.id === s.b);
    return {
      id: s.id,
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      style: s.style || "solid",
      role: s.role || "",
      color: s.color || "",
    };
  });
  const merged = mergeCollinearSegments(world);
  assert.deepEqual(merged.removed, [{ id: "s_0007", keptId: "tan" }]);
  assert.equal(merged.strokes.length, 4);
  const env = merged.strokes.find((s) => s.id === "tan");
  const e = doc.points.find((p) => p.id === "E");
  const t = doc.points.find((p) => p.id === "T");
  assert.equal(env.x1, e.x);
  assert.equal(env.y1, e.y);
  assert.equal(env.x2, t.x);
  assert.equal(env.y2, t.y);
});

test("addMidpoint markEqual removes the two half strokes and keeps AB plus equal ticks", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 200, y: 0 },
    { op: "addSegment", id: "AB", a: "A", b: "B" },
    { op: "addMidpoint", id: "M", segmentId: "AB", markEqual: true },
  ]);
  assert.deepEqual(
    doc.segments.map((s) => s.id),
    ["AB", "s_0001", "s_0002"]
  );
  assert.equal(doc.equalMarks.length, 2);
  const world = doc.segments.map((s) => {
    const a = doc.points.find((p) => p.id === s.a);
    const b = doc.points.find((p) => p.id === s.b);
    return { id: s.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", role: "", color: "" };
  });
  const merged = mergeCollinearSegments(world);
  assert.deepEqual(merged.removed, [
    { id: "s_0001", keptId: "AB" },
    { id: "s_0002", keptId: "AB" },
  ]);
  const svg = documentToSvg(doc, { scale: 2, hidePoints: true });
  const lines = lineEls(svg);
  assert.equal(lines.filter((l) => l.includes('data-id="AB"')).length, 1);
  assert.equal(lines.some((l) => l.includes("s_0001") || l.includes("s_0002")), false);
  assert.equal(doc.segments.length, 3);
  assert.equal(doc.equalMarks.length, 2);
  assert.ok(lines.length >= 3);
});

test("dashed, solution, and endpoint-only strokes are not removed", () => {
  const solid = { id: "S", x1: 0, y1: 0, x2: 100, y2: 0, style: "solid", role: "", color: "" };
  const dashed = { id: "D", x1: 0, y1: 0, x2: 100, y2: 0, style: "dashed", role: "", color: "" };
  const solution = { id: "R", x1: 0, y1: 0, x2: 100, y2: 0, style: "solid", role: "solution", color: "" };
  const left = { id: "L", x1: 0, y1: 0, x2: 40, y2: 0, style: "solid", role: "", color: "" };
  const right = { id: "G", x1: 40, y1: 0, x2: 80, y2: 0, style: "solid", role: "", color: "" };
  const mixed = mergeCollinearSegments([solid, dashed, solution]);
  assert.deepEqual(mixed.removed, []);
  assert.equal(mixed.strokes.length, 3);
  const touch = mergeCollinearSegments([left, right]);
  assert.deepEqual(touch.removed, []);
  assert.equal(touch.strokes.length, 2);
});

test("pixelWidth sets the SVG root size and leaves viewBox and line coordinates", () => {
  const doc = applyOps(null, findDseTemplate("2018-P2-Q23").ops);
  const base = documentToSvg(doc, { scale: 2 });
  const px = documentToSvg(doc, { scale: 2, pixelWidth: 800, pixelHeight: 640 });
  assert.match(px, /width="800" height="640"/);
  assert.equal(
    base.match(/viewBox="[^"]+"/)[0],
    px.match(/viewBox="[^"]+"/)[0]
  );
  assert.equal(lineEls(base).join("\n"), lineEls(px).join("\n"));
});

test("omitted fields keep Q23 vertex ids, coordinates, and segment endpoints", () => {
  const doc = applyOps(null, findDseTemplate("2018-P2-Q23").ops);
  const ids = doc.points.map((p) => p.id).join(",");
  const coords = doc.points.map((p) => `${p.id}:${p.x},${p.y}`).join("|");
  const ends = doc.segments.map((s) => `${s.id}:${s.a}-${s.b}`).join("|");
  documentToSvg(doc, { scale: 2 });
  assert.equal(doc.points.map((p) => p.id).join(","), ids);
  assert.equal(doc.points.map((p) => `${p.id}:${p.x},${p.y}`).join("|"), coords);
  assert.equal(doc.segments.map((s) => `${s.id}:${s.a}-${s.b}`).join("|"), ends);
  assert.equal(doc.segments.length, 10);
});

test("hideExportPoints still draws marker x and not the default dot", () => {
  const doc = applyOps(null, [
    { op: "setMeta", hideExportPoints: true },
    { op: "addPoint", id: "A", x: 0, y: 0, showDot: false },
    { op: "addPoint", id: "B", x: 80, y: 0, showDot: false },
    { op: "addPoint", id: "X", x: 40, y: 30, marker: "x" },
    { op: "addSegment", id: "AB", a: "A", b: "B" },
  ]);
  const svg = documentToSvg(doc, { scale: 2 });
  assert.equal((svg.match(/<circle /g) || []).length, 0);
  assert.match(svg, /data-id="X"/);
  assert.match(svg, /<path d="M/);
});

test("copy and download PNG keep the SVG raster path and set pixel size", () => {
  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const raster = app.slice(app.indexOf("function svgDocumentToPngBlob"), app.indexOf("function downloadPngBlob"));
  assert.match(raster, /documentToSvg\(doc/);
  assert.match(raster, /autoScaleText: doc\.autoScaleText !== false/);
  assert.match(raster, /pixelWidth: w/);
  assert.match(raster, /pixelHeight: h/);
  assert.match(raster, /fillStyle = "#ffffff"/);
  assert.match(raster, /ctx2\.drawImage\(img, 0, 0, w, h\)/);
  assert.match(raster, /off\.width = w/);
  assert.match(raster, /off\.height = h/);
  assert.equal(raster.includes("buildExportCanvas"), false);
  assert.equal(raster.includes("drawBarChart"), false);
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const help = html.slice(html.indexOf('id="shortcutsDialog"'), html.indexOf("</dialog>", html.indexOf('id="shortcutsDialog"')));
  assert.equal(help.includes("v13.5.74"), false);
  assert.equal(help.includes("v13.5.75"), false);
  assert.equal(help.includes("v13.5.76"), false);
  assert.equal(help.includes("更新說明"), false);
});
