/**
 * v13.5.68 — math halo is painted for every run before any fill,
 * and √ grows a vinculum over the radicand.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_VERSION, applyOps, documentToSvg, parseMathRuns } from "../src/diagram/index.mjs";

test("APP_VERSION is 13.5.68", () => {
  assert.equal(APP_VERSION, "13.5.68");
});

test("√ is its own upright run and y stays italic", () => {
  assert.equal(parseMathRuns("y"), null);
  assert.equal(parseMathRuns("P"), null);
  assert.deepEqual(parseMathRuns("√y"), [
    { text: "√", italic: false, shift: null, scale: 1, dyEm: 0, isRadicalSign: true, radicalId: 1 },
    { text: "y", italic: true, shift: null, scale: 1, dyEm: 0, radicandOf: 1 },
  ]);
  assert.deepEqual(parseMathRuns("√65"), [
    { text: "√", italic: false, shift: null, scale: 1, dyEm: 0, isRadicalSign: true, radicalId: 1 },
    { text: "65", italic: false, shift: null, scale: 1, dyEm: 0, radicandOf: 1 },
  ]);
});

function lineAttrs(svg) {
  return [...svg.matchAll(/<line\b([^>]*)\/>/g)].map((m) => m[1]);
}

function num(attrs, name) {
  return Number((attrs.match(new RegExp(`\\b${name}="([^"]+)"`)) || [])[1]);
}

test("addText √y and √65 use a halo pass before the fill and a measured vinculum", () => {
  const doc = applyOps(null, [
    { op: "setMeta", autoScaleText: false },
    { op: "addText", x: 80, y: 60, text: "√y", size: 20, align: "left" },
    { op: "addText", x: 80, y: 140, text: "√65", size: 20, align: "left" },
  ]);
  const svg = documentToSvg(doc, { scale: 1, pad: 24 });
  const yGlyphs = '<tspan x="40.50" y="38.00" font-style="normal">√</tspan><tspan x="51.70" y="38.00" font-style="italic">y</tspan>';
  const yHalo = svg.indexOf(yGlyphs);
  assert.ok(yHalo > 0);
  const yFill = svg.indexOf(yGlyphs, yHalo + 10);
  assert.ok(yFill > yHalo);
  const haloText = svg.slice(svg.lastIndexOf("<text", yHalo), yHalo);
  const fillText = svg.slice(svg.lastIndexOf("<text", yFill), yFill);
  assert.match(haloText, /fill="none"/);
  assert.match(haloText, /stroke="#ffffff"/);
  assert.match(fillText, /fill="#111"/);
  assert.match(fillText, /stroke="none"/);
  assert.equal(/stroke="#ffffff"/.test(fillText), false);

  const whiteY = svg.indexOf('x1="50.02" y1="29.20" x2="61.70" y2="29.20" stroke="#ffffff"');
  const blackY = svg.indexOf('x1="50.02" y1="29.20" x2="61.70" y2="29.20" stroke="#111"');
  assert.ok(whiteY > yHalo && whiteY < yFill, "vinculum halo sits under the black glyphs");
  assert.ok(blackY > yFill, "black vinculum is painted after the fill");
  const yLine = lineAttrs(svg).find((a) => a.includes('stroke="#111"') && a.includes('y1="29.20"'));
  assert.equal(num(yLine, "x1"), 50.02);
  assert.equal(num(yLine, "y1"), 29.2);
  assert.equal(num(yLine, "x2"), 61.7);
  assert.equal(num(yLine, "stroke-width"), 1.5);
  // middle baseline: line is fontPx·0.44 above the text anchor.
  const textY = 29.2 + 20 * 0.44;
  assert.ok(Math.abs(textY - 38) < 0.001);

  const sixty = lineAttrs(svg).find((a) => a.includes('stroke="#111"') && a.includes('y1="109.20"'));
  assert.equal(num(sixty, "x1"), 50.02);
  assert.equal(num(sixty, "x2"), 72.5);
  assert.equal(num(sixty, "y1"), 109.2);
  assert.equal(num(sixty, "stroke-width"), 1.5);
});

test("axisLabelY √y vinculum uses the alphabetic offset and stays left of the arrow", () => {
  const doc = applyOps(null, [
    { op: "setMeta", autoScaleText: false },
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
  ]);
  const svg = documentToSvg(doc, { scale: 2 });
  const texts = [...svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)].filter((m) =>
    m[2].includes(">y</tspan>")
  );
  assert.equal(texts.length, 2);
  assert.match(texts[0][1], /fill="none"/);
  assert.match(texts[1][1], /stroke="none"/);
  assert.equal(num(texts[0][1], "x"), 177.8);
  assert.equal(num(texts[0][1], "y"), 135.4);
  const bar = lineAttrs(svg).find((a) => a.includes('y1="113.56"') && a.includes('stroke="#111"'));
  assert.ok(bar);
  assert.equal(num(bar, "x1"), 162.57);
  assert.equal(num(bar, "x2"), 178.92);
  assert.equal(num(bar, "y1"), 113.56);
  assert.equal(num(bar, "stroke-width"), 2.1);
  assert.ok(Math.abs(113.56 - (135.4 - 28 * 0.78)) < 0.001);
  const white = svg.indexOf('y1="113.56" x2="178.92" y2="113.56" stroke="#ffffff"');
  const fill = svg.indexOf('fill="#111" stroke="none" text-anchor="start" dominant-baseline="auto"><tspan x="149.24" y="135.40" font-style="normal">√</tspan>');
  const black = svg.indexOf('y1="113.56" x2="178.92" y2="113.56" stroke="#111"');
  assert.ok(white > 0 && white < fill && fill < black);
});

test("canvas math runs stroke every glyph before filling any of them", () => {
  const app = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../app.js"), "utf8");
  const start = app.indexOf("function paintMathRuns");
  const end = app.indexOf("function paintMathOrPlain");
  const fn = app.slice(start, end);
  const stroke = fn.indexOf("c.strokeText(");
  const fill = fn.indexOf("c.fillText(");
  assert.ok(stroke > 0 && fill > stroke);
  assert.equal(fn.indexOf("c.fillText(", stroke), fill);
  assert.ok(fn.indexOf("c.strokeText(") < fn.lastIndexOf("for (const b of bars)"));
});
