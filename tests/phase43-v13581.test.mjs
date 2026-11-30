/**
 * v13.5.81 — dimension arrowheads stay 7.5 × 6.4 world units on export,
 * and a wide multi-template sheet thickens 1.5px strokes without dropping
 * parallel edges.
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  APP_VERSION,
  DSE_TEMPLATES,
  applyOps,
  documentToSvg,
  exportSpanBoost,
  findDseTemplate,
  mergeCollinearSegments,
  DIM_ARROW_HEAD_LEN,
  DIM_ARROW_HEAD_HALF,
  EXPORT_SPAN_BOOST_CAP,
  EXPORT_SPAN_BOOST_REF,
} from "../src/diagram/index.mjs";

test("APP_VERSION is 13.5.82", () => {
  assert.equal(APP_VERSION, "13.5.82");
});

function polygons(svg) {
  return [...svg.matchAll(/<polygon points="([^"]+)"/g)].map((m) => {
    const nums = m[1].trim().split(/[\s,]+/).map(Number);
    const pts = [];
    for (let i = 0; i < nums.length; i += 2) pts.push({ x: nums[i], y: nums[i + 1] });
    return pts;
  });
}

/** Sorted pairwise distances in world units. Shortest is the base (2 × half). */
function worldEdges(pts, scale) {
  const d = [];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      d.push(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) / scale);
    }
  }
  return d.sort((a, b) => a - b);
}

function assertArrow(pts, scale) {
  assert.equal(pts.length, 3);
  const [base, sideA, sideB] = worldEdges(pts, scale);
  const span = Math.max(base, sideA, sideB);
  assert.ok(span <= 12, `vertex span ${span}`);
  assert.ok(Math.abs(base - DIM_ARROW_HEAD_HALF * 2) < 0.02, `base ${base}`);
  const side = Math.hypot(DIM_ARROW_HEAD_LEN, DIM_ARROW_HEAD_HALF);
  assert.ok(Math.abs(sideA - side) < 0.02, `side ${sideA}`);
  assert.ok(Math.abs(sideB - side) < 0.02, `side ${sideB}`);
  assert.equal(DIM_ARROW_HEAD_LEN, 7.5);
  assert.equal(DIM_ARROW_HEAD_HALF * 2, 6.4);
}

test("2013-P1-Q17b dimension arrows stay within 12 world units", () => {
  const doc = applyOps(null, findDseTemplate("2013-P1-Q17b").ops);
  assert.equal(doc.lengthLabels.filter((l) => l.style === "dim").length, 1);
  for (const scale of [1, 2]) {
    const svg = documentToSvg(doc, { scale });
    const heads = polygons(svg);
    assert.equal(heads.length, 2);
    for (const head of heads) assertArrow(head, scale);
    assert.match(svg, />x m</);
  }
  const frozen = documentToSvg(
    { ...doc, autoScaleText: false },
    { scale: 2, autoScaleText: false }
  );
  assert.equal(polygons(frozen).length, 2);
  for (const head of polygons(frozen)) assertArrow(head, 2);
});

test("2014-P1-Q14 dimension arrows keep the 7.5 × 6.4 world ratio", () => {
  const doc = applyOps(null, findDseTemplate("2014-P1-Q14").ops);
  assert.equal(doc.lengthLabels.filter((l) => l.style === "dim").length, 3);
  const svg = documentToSvg(doc, { scale: 2 });
  const heads = polygons(svg);
  assert.equal(heads.length, 6);
  for (const head of heads) assertArrow(head, 2);
  assert.match(svg, />28 cm</);
  assert.match(svg, />60 cm</);
  assert.match(svg, />96 cm</);
});

function strokeOfId(svg, id) {
  const re = new RegExp(`<line\\b[^>]*stroke-width="([0-9.]+)"[^>]*data-id="${id}"|<line\\b[^>]*data-id="${id}"[^>]*stroke-width="([0-9.]+)"`);
  const m = svg.match(re);
  assert.ok(m, id);
  return m[1] || m[2];
}

test("22-up keeps every axis-aligned edge of Q14 and Q20 and boosts stroke to 3.60", () => {
  const must = ["2018-P2-Q14", "2018-P2-Q20", "2017-P2-Q19", "2016-P2-Q17", "2013-P2-Q20"];
  const rest = DSE_TEMPLATES.map((t) => t.id).filter((id) => !must.includes(id));
  const ids = [...must, ...rest.slice(0, 17)];
  assert.equal(ids.length, 22);
  const cols = 6;
  const ops = ids.map((id, i) => ({
    op: "insertTemplate",
    id,
    dx: (i % cols) * 600,
    dy: Math.floor(i / cols) * 520,
    idPrefix: `g${i}_`,
  }));
  const doc = applyOps(null, ops);
  const before = doc.segments.map((s) => s.id).join(",");
  const svg2 = documentToSvg(doc, { scale: 2 });
  const svg1 = documentToSvg(doc, { scale: 1 });
  assert.equal(doc.segments.map((s) => s.id).join(","), before);

  const vb = svg2.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
  const worldW = Number(vb[1]) / 2;
  const worldH = Number(vb[2]) / 2;
  assert.ok(Math.max(worldW, worldH) > EXPORT_SPAN_BOOST_REF);
  assert.equal(exportSpanBoost(worldW, worldH), EXPORT_SPAN_BOOST_CAP);
  assert.equal(+(1.5 * EXPORT_SPAN_BOOST_CAP).toFixed(2), 3.6);

  const pts = new Map(doc.points.map((p) => [p.id, p]));
  const owned = (prefix) =>
    doc.segments.filter((s) => s.a.startsWith(prefix)).map((s) => {
      const a = pts.get(s.a);
      const b = pts.get(s.b);
      return {
        id: s.id,
        axis: Math.abs(a.x - b.x) < 0.5 || Math.abs(a.y - b.y) < 0.5,
      };
    });

  const q14 = owned("g0_");
  const q20 = owned("g1_");
  assert.equal(q14.length, 8);
  assert.equal(q14.filter((s) => s.axis).length, 8);
  assert.equal(q20.filter((s) => s.axis).length, 4);
  for (const s of [...q14, ...q20.filter((s) => s.axis)]) {
    assert.equal(strokeOfId(svg2, s.id), "3.60");
    assert.equal(strokeOfId(svg1, s.id), "3.60");
  }

  const q19 = owned("g2_").filter((s) => s.axis);
  const q17 = owned("g3_").filter((s) => s.axis);
  assert.equal(q19.length, 7);
  assert.ok(q17.length >= 1);
  for (const s of [...q19, ...q17]) {
    assert.equal(strokeOfId(svg2, s.id), "3.60");
  }

  const world = doc.segments.map((s) => {
    const a = pts.get(s.a);
    const b = pts.get(s.b);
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
  const kept = new Set(q14.map((s) => s.id).concat(q20.map((s) => s.id)));
  assert.equal(merged.removed.some((r) => kept.has(r.id)), false);
});

test("parallel horizontal and vertical edges are not treated as one stroke", () => {
  const hTop = { id: "top", x1: 0, y1: 0, x2: 200, y2: 0, style: "solid", role: "", color: "" };
  const hBot = { id: "bot", x1: 0, y1: 80, x2: 200, y2: 80, style: "solid", role: "", color: "" };
  const vLeft = { id: "left", x1: 0, y1: 0, x2: 0, y2: 80, style: "solid", role: "", color: "" };
  const vRight = { id: "right", x1: 200, y1: 0, x2: 200, y2: 80, style: "solid", role: "", color: "" };
  const square = mergeCollinearSegments([hTop, hBot, vLeft, vRight]);
  assert.deepEqual(square.removed, []);
  assert.equal(square.strokes.length, 4);

  const near = mergeCollinearSegments([
    hTop,
    { id: "near", x1: 0, y1: 0.6, x2: 200, y2: 0.6, style: "solid", role: "", color: "" },
  ]);
  assert.deepEqual(near.removed, []);
});

test("a single figure and a 4-up sheet stay at spanBoost 1", () => {
  assert.equal(exportSpanBoost(1400, 800), 1);
  assert.equal(exportSpanBoost(1399, 1399), 1);
  assert.equal(exportSpanBoost(3600, 1600), EXPORT_SPAN_BOOST_CAP);
  const one = documentToSvg(applyOps(null, findDseTemplate("2013-P1-Q17b").ops), { scale: 2 });
  assert.match(one, /stroke-width="1\.500"/);
  const four = ["2018-P2-Q14", "2018-P2-Q20", "2018-P2-Q15", "2018-P2-Q16"].map((id, i) => ({
    op: "insertTemplate",
    id,
    dx: (i % 2) * 700,
    dy: Math.floor(i / 2) * 500,
    idPrefix: `f${i}_`,
  }));
  const svg = documentToSvg(applyOps(null, four), { scale: 2 });
  const vb = svg.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
  const span = Math.max(Number(vb[1]) / 2, Number(vb[2]) / 2);
  assert.ok(span <= EXPORT_SPAN_BOOST_REF, `4-up span ${span}`);
  assert.equal(exportSpanBoost(Number(vb[1]) / 2, Number(vb[2]) / 2), 1);
  assert.match(svg, /stroke-width="1\.500"/);
  assert.equal(svg.includes('stroke-width="3.60"'), false);
});

test("2013-P2-Q20 still draws North axes when curves are omitted", () => {
  const doc = applyOps(null, [
    { op: "insertTemplate", id: "2013-P2-Q20", idPrefix: "n_" },
    { op: "insertTemplate", id: "2018-P2-Q14", dx: 900, idPrefix: "o_" },
  ]);
  assert.deepEqual(doc.coordPlots[0].curves, []);
  assert.equal(doc.coordPlots[0].axisLabelY, "North");
  const withEmpty = documentToSvg(doc, { scale: 2 });
  assert.match(withEmpty, /North/);
  const linesEmpty = (withEmpty.match(/<line /g) || []).length;
  assert.ok(linesEmpty >= 2);

  delete doc.coordPlots[0].curves;
  const omitted = documentToSvg(doc, { scale: 2 });
  assert.match(omitted, /North/);
  assert.equal((omitted.match(/<line /g) || []).length, linesEmpty);

  const explicit = applyOps(null, [
    {
      op: "addCoordPlot",
      id: "p",
      ox: 100,
      oy: 200,
      xmin: -1,
      xmax: 2,
      ymin: -1,
      ymax: 2,
      showTicks: false,
      showTickLabels: false,
      axisLabelX: " ",
      axisLabelY: "North",
      curves: [],
    },
  ]);
  const svg = documentToSvg(explicit, { scale: 2 });
  assert.match(svg, /North/);
  assert.ok((svg.match(/<line /g) || []).length >= 2);
});
