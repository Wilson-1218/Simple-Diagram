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

test("APP_VERSION is 13.5.71", () => {
  assert.equal(APP_VERSION, "13.5.71");
});

test("√ is its own upright run and y stays italic", () => {
  assert.equal(parseMathRuns("y"), null);
  assert.equal(parseMathRuns("P"), null);
  assert.deepEqual(parseMathRuns("√y"), [
    { text: "", italic: false, shift: null, scale: 1, dyEm: 0, isRadicalSign: true, radicalId: 1 },
    { text: "y", italic: true, shift: null, scale: 1, dyEm: 0, radicandOf: 1 },
  ]);
  assert.deepEqual(parseMathRuns("√65"), [
    { text: "", italic: false, shift: null, scale: 1, dyEm: 0, isRadicalSign: true, radicalId: 1 },
    { text: "65", italic: false, shift: null, scale: 1, dyEm: 0, radicandOf: 1 },
  ]);
});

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
  const yGlyphs = '<tspan x="51.70" y="38.00" font-style="italic">y</tspan>';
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

  assert.equal(svg.includes("√"), false);
  const yPath = "M41.17 39.60 L42.96 37.20 L45.88 46.00 L51.25 27.20 L62.10 27.20";
  const whiteY = svg.indexOf(`d="${yPath}" fill="none" stroke="#ffffff"`);
  const blackY = svg.indexOf(`d="${yPath}" fill="none" stroke="#111" stroke-width="1.60" stroke-linejoin="miter"`);
  assert.ok(whiteY > yHalo && whiteY < yFill, "radical halo sits under the black glyphs");
  assert.ok(blackY > yFill, "black radical is painted after the fill");
  assert.match(svg, /d="M41\.17 39\.60 L42\.96 37\.20 L45\.88 46\.00 L51\.25 27\.20 L62\.10 27\.20" fill="none" stroke="#111" stroke-width="1\.60" stroke-linejoin="miter" stroke-linecap="butt" stroke-miterlimit="4"/);
  const sixty = "M41.17 119.60 L42.96 117.20 L45.88 126.00 L51.25 107.20 L72.90 107.20";
  assert.ok(svg.includes(`d="${sixty}" fill="none" stroke="#111" stroke-width="1.60"`));
  // y tspan stays on the text anchor; the bar is 0.54·font above that middle.
  assert.equal(27.2, 38 - 20 * 0.54);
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
  const path = "M150.18 127.84 L152.69 124.48 L156.77 136.80 L164.29 110.48 L179.48 110.48";
  const white = svg.indexOf(`d="${path}" fill="none" stroke="#ffffff"`);
  const fill = svg.indexOf('fill="#111" stroke="none" text-anchor="start" dominant-baseline="auto"><tspan x="164.92" y="135.40" font-style="italic">y</tspan>');
  const black = svg.indexOf(`d="${path}" fill="none" stroke="#111" stroke-width="2.24"`);
  assert.ok(white > 0 && white < fill && fill < black);
  assert.equal(svg.includes("√"), false);
  assert.equal(Math.round((164.92 + 28 * 0.46) * 100) / 100, 177.8);
  assert.equal(110.48, Math.round((135.4 - 28 * 0.35 - 28 * 0.54) * 100) / 100);
});

test("canvas math runs stroke every glyph before filling any of them", () => {
  const app = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../app.js"), "utf8");
  const start = app.indexOf("function strokeRadicalPath");
  const end = app.indexOf("function paintMathOrPlain");
  const fn = app.slice(start, end);
  const stroke = fn.indexOf("c.strokeText(");
  const fill = fn.indexOf("c.fillText(");
  assert.ok(stroke > 0 && fill > stroke);
  assert.equal(fn.indexOf("c.fillText(", stroke), fill);
  assert.ok(fn.indexOf("c.strokeText(") < fn.indexOf('strokeRadicalPath(c, p, edHalo()'));
  assert.ok(fn.indexOf("c.fillText(") < fn.lastIndexOf('strokeRadicalPath(c, p, fill'));
  assert.match(fn, /isRadicalSign/);
  assert.match(fn, /miterLimit = 4/);
});
