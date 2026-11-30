/**
 * v13.5.86 — coord-plot viewBox stays on the axis, not on unclipped samples.
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  APP_VERSION,
  DSE_TEMPLATES,
  applyOps,
  coordAxisScales,
  coordPlotBounds,
  coordSampleOneCurve,
  documentToSvg,
  findDseTemplate,
  COORD_CURVE_BOUND_CLIP,
  COORD_PLOT_VIEW_PAD,
} from "../src/diagram/index.mjs";

test("APP_VERSION is 13.5.86 and the bank is still 260", () => {
  assert.equal(APP_VERSION, "13.5.86");
  assert.equal(DSE_TEMPLATES.length, 260);
  assert.equal(COORD_CURVE_BOUND_CLIP, 8);
  assert.equal(COORD_PLOT_VIEW_PAD, 16);
  const kept = findDseTemplate("2018-P2-Q41");
  assert.equal(kept.ops.find((item) => item.id === "A").x, 185);
  assert.equal(kept.ops.find((item) => item.id === "A").y, 385);
});

function viewBox(svg) {
  const m = svg.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
  assert.ok(m, "viewBox");
  return [Number(m[1]), Number(m[2])];
}

function plainTexts(svg) {
  return [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) =>
    m[1].replace(/<[^>]+>/g, "")
  );
}

function axisSpan(plot) {
  const s = coordAxisScales(plot);
  return {
    aw: (plot.xmax - plot.xmin) * s.xUnitPx,
    ah: (plot.ymax - plot.ymin) * s.yUnitPx,
  };
}

/** Four-option sheets. Two axes cannot share a 380px frame. */
const MULTI = new Set([
  "2017-P2-Q31",
  "2016-P2-Q9",
  "2014-P2-Q38",
  "2013-P2-Q32",
  "2012-P2-Q38",
]);

/**
 * Extra over the axis that is the title or caption itself, not curve padding.
 * Ceiling is the measured scale-1 extra, rounded up.
 */
const TITLE_EXTRA = {
  "2024-P2-Q34": 100,
  "2021-P2-Q34": 125,
  "2018-P2-Q33": 120,
  "2015-P2-Q32": 140,
  "2014-P1-Q15": 130,
  "2014-P2-Q25": 100,
  "2012-P2-Q6": 110,
};

test("2025-P2-Q14 uses the packet axis and keeps the published intercepts", () => {
  const tpl = findDseTemplate("2025-P2-Q14");
  const plot = tpl.ops.find((op) => op.op === "addCoordPlot");
  assert.equal(plot.ox, 230);
  assert.equal(plot.oy, 280);
  assert.equal(plot.unitPx, 115);
  assert.equal(plot.xmin, -0.35);
  assert.equal(plot.xmax, 1.65);
  assert.equal(plot.ymin, -0.35);
  assert.equal(plot.ymax, 1.55);
  assert.equal(plot.axisLabelX, "x");
  assert.equal(plot.axisLabelY, "y");
  assert.deepEqual(plot.xTicks, [{ pos: 1, label: "1" }]);
  assert.deepEqual(plot.yTicks, [{ pos: 1, label: "1" }]);
  assert.equal(plot.curves.length, 1);
  const { m, c } = plot.curves[0].params;
  const xInt = -c / m;
  assert.ok(xInt > 0 && xInt < 1, xInt);
  assert.ok(c > 1, c);
  const { aw, ah } = axisSpan(plot);
  assert.ok(Math.abs(aw - 230) < 0.05, aw);
  assert.ok(Math.abs(ah - 218.5) < 0.05, ah);
  const svg = documentToSvg(applyOps(null, tpl.ops), { scale: 1 });
  const [w, h] = viewBox(svg);
  assert.ok(w <= 380 && h <= 360, `${w}x${h}`);
  assert.ok(w <= aw + 90 && h <= ah + 90, `${w}x${h} vs ${aw}x${ah}`);
  const texts = plainTexts(svg);
  for (const label of ["x", "y", "O", "1", "L"]) {
    assert.ok(texts.includes(label), label);
  }
  assert.equal(texts.includes("L1"), false);
});

test("2026-P2-Q14 draws two lines through one positive x-intercept", () => {
  const tpl = findDseTemplate("2026-P2-Q14");
  const plot = tpl.ops.find((op) => op.op === "addCoordPlot");
  assert.equal(plot.curves.length, 2);
  assert.equal(plot.axisLabelX, "x");
  assert.equal(plot.axisLabelY, "y");
  const hits = plot.curves.map((curve) => -curve.params.c / curve.params.m);
  assert.ok(hits[0] > 0 && hits[1] > 0);
  assert.ok(Math.abs(hits[0] - hits[1]) < 1e-9, hits.join(","));
  assert.ok(hits[0] > plot.xmin && hits[0] < plot.xmax);
  const { aw, ah } = axisSpan(plot);
  assert.ok(Math.abs(aw - 220) < 0.05, aw);
  assert.ok(Math.abs(ah - 200) < 0.05, ah);
  const svg = documentToSvg(applyOps(null, tpl.ops), { scale: 1 });
  const [w, h] = viewBox(svg);
  assert.ok(w <= 380 && h <= 360, `${w}x${h}`);
  assert.ok(w <= aw + 90 && h <= ah + 90, `${w}x${h}`);
  const texts = plainTexts(svg);
  for (const label of ["x", "y", "O", "L1", "L2"]) {
    assert.ok(texts.includes(label), label);
  }
});

test("every coord-plot template stays inside the tight scale-1 frame", () => {
  const coord = DSE_TEMPLATES.filter((tpl) => tpl.ops.some((op) => op.op === "addCoordPlot"));
  assert.equal(coord.length, 47);
  for (const tpl of coord) {
    const doc = applyOps(null, tpl.ops);
    const svg = documentToSvg(doc, { scale: 1 });
    const [w, h] = viewBox(svg);
    assert.ok(Number.isFinite(w) && Number.isFinite(h), tpl.id);
    assert.equal(svg.includes("NaN"), false, tpl.id);
    if (MULTI.has(tpl.id)) {
      assert.ok(doc.coordPlots.length >= 2, tpl.id);
      for (const plot of doc.coordPlots) {
        const { aw, ah } = axisSpan(plot);
        const b = coordPlotBounds(plot);
        assert.ok(b.maxX - b.minX <= aw + 90, `${tpl.id} ink w`);
        assert.ok(b.maxY - b.minY <= ah + 90, `${tpl.id} ink h`);
      }
      continue;
    }
    let aw = 0;
    let ah = 0;
    for (const plot of doc.coordPlots) {
      const span = axisSpan(plot);
      aw = Math.max(aw, span.aw);
      ah = Math.max(ah, span.ah);
    }
    if (tpl.id === "2013-P2-Q20") {
      assert.ok(w <= 380 && h <= 360, `${tpl.id} ${w}x${h}`);
      assert.ok(plainTexts(svg).includes("North"), tpl.id);
      continue;
    }
    if (tpl.id === "2014-P1-Q10") {
      assert.ok(w <= 450 && h <= 360, `${tpl.id} ${w}x${h}`);
      assert.ok(Math.abs(aw - 250) < 1, aw);
      assert.ok(plainTexts(svg).includes("Distance from town X (km)"), tpl.id);
      continue;
    }
    assert.ok(w <= 380 && h <= 360, `${tpl.id} ${w}x${h}`);
    const cap = TITLE_EXTRA[tpl.id] || 90;
    assert.ok(w <= aw + cap, `${tpl.id} w ${w} axis ${aw}`);
    assert.ok(h <= ah + cap, `${tpl.id} h ${h} axis ${ah}`);
  }
});

test("a steep line is clipped to the window and cannot inflate the viewBox", () => {
  const doc = applyOps(null, [
    {
      op: "addCoordPlot",
      ox: 80,
      oy: 220,
      unitPx: 80,
      xmin: -0.4,
      xmax: 1.6,
      ymin: -0.4,
      ymax: 1.6,
      curves: [{ type: "line", params: { m: -1.6, c: 1.3 }, domain: [-0.8, 1.8] }],
    },
  ]);
  const plot = doc.coordPlots[0];
  const pts = coordSampleOneCurve(plot, plot.curves[0]).filter(Boolean);
  assert.ok(pts.length > 10);
  for (const p of pts) {
    const u = (p.x - plot.ox) / 80;
    const v = (plot.oy - p.y) / 80;
    assert.ok(v >= plot.ymin - 1e-6 && v <= plot.ymax + 1e-6, `v ${v}`);
    assert.ok(u >= plot.xmin - 1e-6 && u <= plot.xmax + 1e-6, `u ${u}`);
  }
  assert.ok(-1.6 * -0.8 + 1.3 > plot.ymax);
  assert.ok(-1.6 * 1.8 + 1.3 < plot.ymin);
  const [w, h] = viewBox(documentToSvg(doc, { scale: 1 }));
  const aw = 2 * 80;
  const ah = 2 * 80;
  assert.ok(w <= aw + 90 && h <= ah + 90, `${w}x${h}`);
});

test("2014-P1-Q14 scale 2 viewBox stays 1046.90×690.80", () => {
  const svg = documentToSvg(applyOps(null, findDseTemplate("2014-P1-Q14").ops), { scale: 2 });
  assert.match(svg, /viewBox="0 0 1046\.90 690\.80"/);
  assert.match(svg, /font-size="32\.0"[^>]*>96 cm</);
});
