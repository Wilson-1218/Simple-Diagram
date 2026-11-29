/**
 * v13.5.69 — one 5-point vector radical (no font √), superscript lifts yTop,
 * measureText in a browser and estimateCharWidth in Node.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  applyOps,
  documentToSvg,
  layoutMathRuns,
  parseMathRuns,
} from "../src/diagram/index.mjs";

test("APP_VERSION is 13.5.77", () => {
  assert.equal(APP_VERSION, "13.5.77");
});

function num(attrs, name) {
  return Number((attrs.match(new RegExp(`\\b${name}="([^"]+)"`)) || [])[1]);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

test("a superscript radicand lifts yTop to baseCy − fs·0.78 and a subscript lowers yBot", () => {
  const sup = parseMathRuns("\\sqrt{x^2 + 1}").map((r) => ({ ...r }));
  const laid = layoutMathRuns(sup, 0, 100, 30, "start", "middle", false);
  const two = sup.find((r) => r.text === "2");
  assert.equal(two.scale, 0.72);
  assert.equal(two.dy, -12.6);
  assert.equal(laid.paths.length, 1);
  assert.equal(laid.paths[0].pts.length, 5);
  assert.equal(laid.paths[0].hasSuperscript, true);
  assert.equal(laid.paths[0].baseCy, 100);
  assert.equal(laid.paths[0].yTop, 76.6);
  assert.equal(round2(100 - 30 * 0.78), 76.6);
  assert.equal(laid.paths[0].pts[3].y, laid.paths[0].pts[4].y);
  assert.equal(laid.paths[0].pts[3].y, 76.6);
  assert.equal(laid.paths[0].strokeWidth, 2.4);
  assert.ok(laid.paths[0].yTop < 100 + two.dy, "bar is above the superscript middle");
  const supTop = 100 + two.dy - (30 * two.scale) / 2;
  assert.equal(round2(supTop), 76.6);

  const sub = parseMathRuns("√(x_1)").map((r) => ({ ...r }));
  const subLaid = layoutMathRuns(sub, 0, 100, 20, "start", "middle", false);
  const plain = parseMathRuns("√(x)").map((r) => ({ ...r }));
  const plainLaid = layoutMathRuns(plain, 0, 100, 20, "start", "middle", false);
  assert.equal(sub.find((r) => r.text === "1").dy, 6.4);
  assert.equal(sub.find((r) => r.text === "1").scale, 0.72);
  assert.equal(subLaid.paths[0].hasSubscript, true);
  assert.equal(subLaid.paths[0].yBot, 110);
  assert.equal(plainLaid.paths[0].yBot, 108);
  assert.equal(subLaid.paths[0].yTop, 89.2);
  assert.equal(subLaid.paths[0].strokeWidth, 1.6);
  assert.deepEqual(
    subLaid.paths[0].pts.map((p) => [round2(p.x), round2(p.y)]),
    [
      [0.67, 101.6],
      [2.46, 99.2],
      [5.38, 110],
      [10.75, 89.2],
      [39.23, 89.2],
    ]
  );
});

test("Node keeps estimateCharWidth; a canvas ctx uses measureText except the radical slot", () => {
  const seen = [];
  const ctx = {
    font: "",
    measureText(text) {
      seen.push({ font: this.font, text });
      return { width: [...String(text)].length * 9 };
    },
  };
  const measured = parseMathRuns("$\\sqrt{y}$").map((r) => ({ ...r }));
  layoutMathRuns(measured, 0, 0, 20, "start", "middle", false, ctx);
  assert.equal(measured[0].isRadicalSign, true);
  assert.equal(measured[0].text, "");
  assert.equal(round2(measured[0].width), 11.2);
  assert.equal(measured[1].width, 9);
  assert.equal(round2(measured[1].x), 11.2);
  assert.match(seen[0].font, /italic 20px "STIX Two Text", "Times New Roman", serif/);
  assert.equal(seen.some((s) => s.text === "√"), false);

  const estimated = parseMathRuns("$\\sqrt{y}$").map((r) => ({ ...r }));
  layoutMathRuns(estimated, 0, 0, 20, "start", "middle", false);
  assert.equal(round2(estimated[1].width), 9.2);
  assert.equal(round2(estimated[1].x), 11.2);
});

test("acceptance figure: connected paths, raised superscript bar, unchanged anchors", () => {
  const doc = applyOps(null, [
    { op: "setMeta", autoScaleText: false, hideExportPoints: true },
    { op: "addText", x: 420, y: 40, text: "Q33 ($\\sqrt{y}$ vs  — Connected Vector Radical)", bold: true, size: 16 },
    { op: "addText", x: 420, y: 85, text: "LaTeX mode: $\\sqrt{y}$ , $3\\sqrt{65}$ , $\\sqrt{697}$ , $\\sqrt{x^2 + 1}$", size: 15 },
    { op: "addText", x: 420, y: 125, text: "Legacy mode: √y , 3√65 , √697 , √(x^2 + 1)", size: 15 },
    {
      op: "addCoordPlot",
      id: "plot33",
      ox: 340,
      oy: 320,
      unitPx: 34,
      xmin: -0.8,
      xmax: 4.6,
      ymin: -0.8,
      ymax: 4.8,
      showTicks: false,
      showTickLabels: false,
      xTicks: [{ pos: 3.2, label: "4" }],
      yTicks: [{ pos: 3.6, label: "8" }],
      axisLabelX: "",
      axisLabelY: "$\\sqrt{y}$",
      curves: [{ id: "c33", type: "line", params: { m: -1.125, c: 3.6 }, domain: [-0.42, 3.2] }],
    },
  ]);
  assert.equal(doc.points.length, 0);
  assert.equal(doc.segments.length, 0);
  const svg = documentToSvg(doc);
  assert.equal(svg.includes("√"), false);
  assert.match(svg, /viewBox="0 0 1198\.50 794\.20"/);

  const fills = [...svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)]
    .filter((m) => m[1].includes('fill="#111"'))
    .map((m) => ({
      attrs: m[1],
      spans: [...m[2].matchAll(/<tspan\b([^>]*)>([\s\S]*?)<\/tspan>/g)].map((s) => ({
        attrs: s[1],
        text: s[2],
      })),
    }));
  const byId = (id) => fills.find((t) => t.attrs.includes(`data-id="${id}"`));
  const title = byId("txt_0001");
  const latex = byId("txt_0002");
  const legacy = byId("txt_0003");
  assert.equal(num(title.attrs, "x"), 599.25);
  assert.equal(num(title.attrs, "y"), 46.4);
  assert.equal(num(title.attrs, "font-size"), 32);
  assert.match(title.attrs, /font-weight="bold"/);
  assert.equal(title.spans.find((s) => s.text === "y").attrs.includes('font-style="italic"'), true);
  assert.equal(title.spans.some((s) => s.text.includes("Connected") && s.attrs.includes('font-style="italic"')), false);
  assert.equal(num(title.spans.find((s) => s.text === "y").attrs, "x"), 415.71);

  assert.equal(num(latex.attrs, "x"), 599.25);
  assert.equal(num(latex.attrs, "y"), 136.4);
  assert.equal(num(latex.attrs, "font-size"), 30);
  assert.equal(num(latex.spans.find((s) => s.text === "y").attrs, "x"), 540.75);
  assert.equal(num(latex.spans.find((s) => s.text === "65").attrs, "x"), 609.75);
  const sup = latex.spans.find((s) => s.text === "2");
  assert.equal(num(sup.attrs, "y"), 123.8);
  assert.equal(num(sup.attrs, "font-size"), 21.6);
  assert.equal(num(sup.attrs, "x"), 778.95);

  assert.equal(num(legacy.attrs, "y"), 216.4);
  assert.equal(num(legacy.spans.find((s) => s.text === "2").attrs, "y"), 203.8);
  assert.equal(num(legacy.spans.find((s) => s.text === "2").attrs, "font-size"), 21.6);

  const axis = fills.find(
    (t) => !t.attrs.includes("data-id") && t.spans.some((s) => s.text === "y" && num(s.attrs, "x") === 416.37)
  );
  assert.equal(num(axis.attrs, "x"), 429.25);
  assert.equal(num(axis.attrs, "y"), 238);
  assert.equal(num(axis.attrs, "font-size"), 28);
  assert.equal(round2(416.37 + 28 * 0.46), 429.25);

  const black = [...svg.matchAll(/<path d="([^"]+)" fill="none" stroke="#111" stroke-width="([^"]+)" stroke-linejoin="miter" stroke-linecap="butt" stroke-miterlimit="4"/g)].map(
    (m) => ({ d: m[1], sw: m[2] })
  );
  const expectPath = (d, sw) => {
    const hit = black.find((p) => p.d === d);
    assert.ok(hit, d);
    assert.equal(hit.sw, sw);
    const whiteAt = svg.indexOf(`d="${d}" fill="none" stroke="#ffffff"`);
    const blackAt = svg.indexOf(`d="${d}" fill="none" stroke="#111"`);
    assert.ok(whiteAt > 0 && whiteAt < blackAt, d);
  };
  const raised = "M749.36 138.80 L752.05 135.20 L756.41 148.40 L764.48 113.00 L835.35 113.00";
  const haloSup = svg.indexOf('y="123.80"');
  const fillSup = svg.indexOf('y="123.80"', haloSup + 8);
  assert.ok(haloSup < svg.indexOf(`d="${raised}" fill="none" stroke="#ffffff"`));
  assert.ok(svg.indexOf(`d="${raised}" fill="none" stroke="#ffffff"`) < fillSup);
  assert.ok(fillSup < svg.indexOf(`d="${raised}" fill="none" stroke="#111"`));
  expectPath("M401.63 230.44 L404.14 227.08 L408.22 239.40 L415.74 213.08 L430.93 213.08", "2.24");
  expectPath("M398.87 48.96 L401.74 45.12 L406.40 59.20 L415.00 29.12 L433.24 29.12", "2.56");
  expectPath("M524.96 138.80 L527.65 135.20 L532.01 148.40 L540.08 120.20 L556.35 120.20", "2.40");
  expectPath("M593.96 138.80 L596.65 135.20 L601.01 148.40 L609.08 120.20 L641.55 120.20", "2.40");
  expectPath("M664.16 138.80 L666.85 135.20 L671.21 148.40 L679.28 120.20 L726.75 120.20", "2.40");
  expectPath("M749.36 138.80 L752.05 135.20 L756.41 148.40 L764.48 113.00 L835.35 113.00", "2.40");
  expectPath("M520.46 218.80 L523.15 215.20 L527.51 228.40 L535.58 200.20 L551.85 200.20", "2.40");
  expectPath("M589.46 218.80 L592.15 215.20 L596.51 228.40 L604.58 200.20 L637.05 200.20", "2.40");
  expectPath("M659.66 218.80 L662.35 215.20 L666.71 228.40 L674.78 200.20 L722.25 200.20", "2.40");
  expectPath("M744.86 218.80 L747.55 215.20 L751.91 228.40 L759.98 193.00 L851.25 193.00", "2.40");

  assert.equal(round2(136.4 - 30 * 0.54), 120.2);
  assert.equal(round2(136.4 - 30 * 0.78), 113);
  assert.equal(round2(123.8 - 21.6 / 2), 113);
  assert.equal(round2(46.4 - 32 * 0.54), 29.12);
  assert.equal(round2(Math.max(1.2, 32 * 0.08)), 2.56);
  assert.equal(round2(238 - 28 * 0.35 - 28 * 0.54), 213.08);
});

test("canvas paints the 5-point path and skips the radical glyph", () => {
  const app = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../app.js"), "utf8");
  const start = app.indexOf("function mathRadicalPath");
  const end = app.indexOf("function paintMathOrPlain");
  const fn = app.slice(start, end);
  assert.match(fn, /wRad \* 0\.06/);
  assert.match(fn, /wRad \* 0\.96/);
  assert.match(fn, /fs \* 0\.06/);
  assert.match(fn, /fs \* 0\.78/);
  assert.match(fn, /fs \* 0\.54/);
  assert.match(fn, /fs \* 0\.50/);
  assert.match(fn, /fs \* 0\.40/);
  assert.match(fn, /Math\.max\(1\.2, fs \* 0\.08\)/);
  assert.match(fn, /isRadicalSign/);
  assert.match(fn, /c\.moveTo\(path\.pts\[0\]/);
  assert.match(fn, /c\.lineTo\(path\.pts\[i\]/);
  assert.match(fn, /miterLimit = 4/);
  assert.ok(fn.indexOf("c.strokeText(") < fn.indexOf("c.fillText("));
  assert.ok(fn.indexOf("c.fillText(") < fn.lastIndexOf('strokeRadicalPath(c, p, fill'));
});
