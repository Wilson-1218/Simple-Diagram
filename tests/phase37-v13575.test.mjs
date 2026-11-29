/**
 * v13.5.75 — 2014-P2-Q41 point I sits on segment IR, and SVG stroke-width
 * is not multiplied by opts.scale.
 *
 * Q41: no point Ix. I.marker is "x" and I is the IR endpoint (same coordinates).
 * SR is the tangent at S (distance from the centre equals the radius).
 * Span ≥ 320 segment stroke-width is 1.500 at scale 1, 2, and 4.
 * Dashes keep the 0.4mm ratio to that 1.5 stroke and do not grow with scale.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  DSE_TEMPLATES,
  applyOps,
  documentToSvg,
  findDseTemplate,
} from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function point(doc, id) {
  return doc.points.find((p) => p.id === id);
}

test("APP_VERSION is 13.5.78", () => {
  assert.equal(APP_VERSION, "13.5.78");
});

test("2014-P2-Q41 point I is the x on the IR endpoint and Ix is gone", () => {
  const doc = applyOps(null, findDseTemplate("2014-P2-Q41").ops);
  assert.equal(point(doc, "Ix"), undefined);
  assert.equal(doc.segments.some((s) => s.id === "tanS"), false);
  const I = point(doc, "I");
  const ir = doc.segments.find((s) => (s.a === "I" && s.b === "R") || (s.a === "R" && s.b === "I"));
  assert.ok(ir);
  const end = point(doc, ir.a === "I" ? ir.a : ir.b);
  assert.equal(I.marker, "x");
  assert.equal(I.x, end.x);
  assert.equal(I.y, end.y);
  assert.equal(Math.hypot(I.x - end.x, I.y - end.y), 0);

  const O = point(doc, "O");
  const S = point(doc, "S");
  const R = point(doc, "R");
  const Rad = point(doc, "Rad");
  const radius = Math.hypot(Rad.x - O.x, Rad.y - O.y);
  const len = Math.hypot(R.x - S.x, R.y - S.y);
  const dist = Math.abs((O.x - S.x) * (S.y - R.y) + (O.y - S.y) * (R.x - S.x)) / len;
  assert.ok(Math.abs(dist - radius) < 1e-9, dist);
  assert.ok(Math.abs(Math.hypot(S.x - O.x, S.y - O.y) - radius) < 1e-9);
  assert.equal(point(doc, "T1").hidden, true);
  assert.equal(point(doc, "T2").hidden, true);

  for (const scale of [1, 2, 4]) {
    const svg = documentToSvg(doc, { scale });
    const lines = [...svg.matchAll(/<line\b[^>]*\/>/g)].map((m) => m[0]);
    assert.ok(lines.length >= 5);
    assert.ok(lines.every((line) => line.includes('stroke-width="1.500"')));
    const path = svg.match(/<path d="([^"]+)"[^>]*data-id="I"/);
    assert.ok(path, "x marker");
    const nums = path[1].match(/-?[0-9.]+/g).map(Number);
    const cx = (nums[0] + nums[2] + nums[4] + nums[6]) / 4;
    const cy = (nums[1] + nums[3] + nums[5] + nums[7]) / 4;
    const irLine = lines.find((line) => line.includes('data-id="s_0006"'));
    const ends = irLine.match(/x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/);
    const x1 = Number(ends[1]);
    const y1 = Number(ends[2]);
    assert.equal(cx, x1);
    assert.equal(cy, y1);
    assert.equal((svg.match(/<circle[^>]*data-id="I"/g) || []).length, 0);
    assert.match(path[0], /fill="none"/);
  }
});

test("span at least 320 keeps segment stroke-width 1.5 at scale 1, 2, and 4", () => {
  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 330, y: 0 },
    { op: "addPoint", id: "C", x: 0, y: 330 },
    { op: "addSegment", id: "AB", a: "A", b: "B", style: "dashed" },
  ]);
  const strokes = [];
  const dashes = [];
  for (const scale of [1, 2, 4]) {
    const svg = documentToSvg(doc, { scale });
    const line = svg.match(/<line\b[^>]*data-id="AB"[^>]*\/>/);
    assert.match(line[0], /stroke-width="1\.500"/);
    assert.equal(line[0].includes('stroke-width="2.70"'), false);
    assert.equal(line[0].includes('stroke-width="3.60"'), false);
    const sw = line[0].match(/stroke-width="([^"]+)"/)[1];
    const dash = line[0].match(/stroke-dasharray="([^"]+)"/)[1];
    strokes.push(sw);
    dashes.push(dash);
    assert.equal(dash, "6.75 5.06");
  }
  assert.deepEqual(strokes, ["1.500", "1.500", "1.500"]);
  assert.deepEqual(dashes, ["6.75 5.06", "6.75 5.06", "6.75 5.06"]);
});

test("no other template has an unlabeled x sitting off a real endpoint", () => {
  const src = readFileSync(resolve(root, "src/diagram/dse-templates.mjs"), "utf8");
  assert.equal(src.includes('"id": "Ix"'), false);
  const flags = [];
  for (const t of DSE_TEMPLATES) {
    const doc = applyOps(null, t.ops);
    for (const p of doc.points) {
      if (p.marker !== "x" && p.marker !== "foot") continue;
      const labeled = (doc.labels || []).some((l) => l.pointId === p.id);
      const endpoint = doc.segments.some((s) => s.a === p.id || s.b === p.id);
      if (labeled || endpoint) continue;
      const near = doc.points.find(
        (q) =>
          q.id !== p.id &&
          q.hidden !== true &&
          doc.segments.some((s) => s.a === q.id || s.b === q.id) &&
          Math.hypot(q.x - p.x, q.y - p.y) < 8
      );
      if (near) flags.push(`${t.id}:${p.id}`);
    }
  }
  assert.deepEqual(flags, []);
});

test("canvas and export draw marker x as a cross and not a filled dot", () => {
  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const fn = app.slice(app.indexOf("function drawPoint"), app.indexOf("function labelScreenSize"));
  const cross = fn.indexOf('p.marker === "x" || p.marker === "foot"');
  const ret = fn.indexOf("return;", cross);
  const arc = fn.indexOf("ctx.arc(", cross);
  assert.ok(cross > 0 && ret > cross && arc > ret);

  const doc = applyOps(null, [
    { op: "setMeta", hideExportPoints: true },
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 80, y: 0 },
    { op: "addPoint", id: "X", x: 40, y: 20, marker: "x" },
    { op: "addSegment", id: "AB", a: "A", b: "B" },
  ]);
  const svg = documentToSvg(doc, { scale: 2 });
  assert.match(svg, /<path d="[^"]+" fill="none"[^>]*data-id="X"/);
  assert.equal((svg.match(/<circle[^>]*data-id="X"/g) || []).length, 0);
});
