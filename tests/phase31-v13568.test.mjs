/**
 * v13.5.68 — $...$ inline math, \sqrt{...}, single-letter italic,
 * vinculum taken from laid-out runs (0 drift vs tspan x).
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
  estimateCharWidth,
  layoutMathRuns,
  parseMathRuns,
} from "../src/diagram/index.mjs";

test("APP_VERSION is 13.5.68", () => {
  assert.equal(APP_VERSION, "13.5.68");
});

test("dollars scope math, and only a single letter is italic", () => {
  assert.equal(parseMathRuns("y"), null);
  assert.equal(parseMathRuns("Extended"), null);
  const title = parseMathRuns("Q33 ($\\sqrt{y}$ vs x — LaTeX Math & Vinculum)");
  assert.deepEqual(
    title.map((r) => r.text),
    ["Q33 (", "√", "y", " vs x — LaTeX Math & Vinculum)"]
  );
  assert.equal(title.find((r) => r.text.includes("Vinculum")).italic, false);
  assert.equal(title.find((r) => r.text.includes("Vinculum")).fromOutside, true);
  assert.equal(title.find((r) => r.text === "y").italic, true);
  assert.equal(title.some((r) => r.text === "x"), false);

  const extended = parseMathRuns("Q23 (Extended $x$ & $y$)");
  assert.equal(extended.find((r) => r.text.includes("Extended")).italic, false);
  assert.equal(extended.find((r) => r.text === "x").italic, true);
  assert.equal(extended.find((r) => r.text === "y").italic, true);

  const words = parseMathRuns("x^2 cm vs y");
  assert.equal(words.find((r) => r.text === "x").italic, true);
  assert.equal(words.find((r) => r.text === "y").italic, true);
  assert.equal(words.find((r) => r.text.includes("cm")).italic, false);
  assert.equal(words.find((r) => r.text.includes("vs")).italic, false);
});

test("\\\\sqrt{...} strips braces and keeps scripts off the caret", () => {
  const braced = parseMathRuns("$\\sqrt{x^2 + 1}$");
  assert.deepEqual(
    braced.map((r) => r.text),
    ["√", "x", "2", " + 1"]
  );
  assert.equal(braced.some((r) => r.text.includes("^") || r.text.includes("{")), false);
  assert.equal(braced.find((r) => r.text === "2").shift, "sup");
  assert.equal(braced.find((r) => r.text === "2").scale, 0.72);
  assert.equal(braced.filter((r) => r.radicandOf === 1).map((r) => r.text).join(""), "x2 + 1");

  const legacy = parseMathRuns("√(x^2 + 1)");
  assert.equal(legacy.some((r) => r.text.includes("^")), false);
  assert.equal(legacy.filter((r) => r.radicandOf === 1).map((r) => r.text).join(""), "(x2 + 1)");

  const bare = parseMathRuns("\\sqrt y");
  assert.equal(bare[0].text, "√");
  assert.equal(bare[1].text, "y");
  assert.equal(bare[1].italic, true);
  assert.equal(bare[1].radicandOf, 1);

  const sym = parseMathRuns("$\\sin \\alpha\\le\\pi$");
  assert.equal(sym.map((r) => r.text).join(""), "sin α≤π");
  assert.equal(sym.every((r) => r.italic === false), true);
  assert.ok(Math.abs(estimateCharWidth("√", 20, false) - 11.2) < 1e-9);
  assert.ok(Math.abs(estimateCharWidth("√", 20, true) - 11.872) < 1e-9);
});

function num(attrs, name) {
  return Number((attrs.match(new RegExp(`\\b${name}="([^"]+)"`)) || [])[1]);
}

function fillTexts(svg) {
  return [...svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)]
    .filter((m) => m[1].includes('fill="#111"'))
    .map((m) => ({
      attrs: m[1],
      spans: [...m[2].matchAll(/<tspan\b([^>]*)>([\s\S]*?)<\/tspan>/g)].map((s) => ({
        attrs: s[1],
        text: s[2],
      })),
    }));
}

function blackBars(svg) {
  return [...svg.matchAll(/<line\b([^>]*)\/>/g)]
    .map((m) => m[1])
    .filter((a) => a.includes('stroke="#111"') && a.includes("stroke-linecap"));
}

test("acceptance figure locks vinculum to tspan x with measured bars", () => {
  const doc = applyOps(null, [
    { op: "setMeta", autoScaleText: false, hideExportPoints: true },
    { op: "addText", x: 420, y: 40, text: "Q33 ($\\sqrt{y}$ vs x — LaTeX Math & Vinculum)", bold: true, size: 16 },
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
      axisLabelX: "x",
      axisLabelY: "$\\sqrt{y}$",
      curves: [{ id: "c33", type: "line", params: { m: -1.125, c: 3.6 }, domain: [-0.42, 3.2] }],
    },
  ]);
  assert.equal(doc.points.length, 0);
  const svg = documentToSvg(doc);
  const fills = fillTexts(svg);
  const byId = (id) => fills.find((t) => t.attrs.includes(`data-id="${id}"`));
  const title = byId("txt_0001");
  const latex = byId("txt_0002");
  const legacy = byId("txt_0003");
  assert.ok(title && latex && legacy);

  assert.equal(num(title.attrs, "x"), 599.25);
  assert.equal(num(title.attrs, "y"), 46.4);
  assert.equal(num(title.attrs, "font-size"), 32);
  assert.match(title.attrs, /font-weight="bold"/);
  assert.match(title.attrs, /text-anchor="start"/);
  assert.equal(title.spans.find((s) => s.text === "y").attrs.includes('font-style="italic"'), true);
  assert.equal(title.spans.some((s) => s.attrs.includes('font-style="italic"') && s.text !== "y"), false);
  assert.match(title.spans.find((s) => s.text.includes("Vinculum")).text, /LaTeX Math/);

  assert.equal(num(latex.attrs, "x"), 599.25);
  assert.equal(num(latex.attrs, "y"), 136.4);
  assert.equal(num(latex.attrs, "font-size"), 30);
  assert.equal(latex.spans.find((s) => s.text.includes("LaTeX")).attrs.includes('font-style="italic"'), false);
  const sup = latex.spans.find((s) => s.text === "2");
  assert.equal(num(sup.attrs, "font-size"), 21.6);
  assert.equal(num(sup.attrs, "y"), 123.8);
  assert.equal(latex.spans.some((s) => s.text.includes("^")), false);

  assert.equal(num(legacy.attrs, "y"), 216.4);
  assert.equal(legacy.spans.find((s) => s.text.includes("Legacy")).attrs.includes('font-style="italic"'), false);
  assert.equal(legacy.spans.filter((s) => s.text === "(" || s.text === "x" || s.text.includes("1)")).length >= 2, true);

  const bars = blackBars(svg);
  const at = (y, x1) => bars.find((a) => a.includes(`y1="${y}"`) && a.includes(`x1="${x1}"`));
  const expectBar = (y, x1, x2, sw) => {
    const a = at(y, x1);
    assert.ok(a, `missing bar ${x1},${y}`);
    assert.equal(num(a, "x2"), x2);
    assert.equal(num(a, "y1"), Number(y));
    assert.equal(num(a, "stroke-width"), sw);
  };
  expectBar("32.32", "425.44", 445.18, 2.4);
  expectBar("123.20", "538.23", 555.75, 2.25);
  expectBar("123.20", "607.23", 640.95, 2.25);
  expectBar("123.20", "677.43", 726.15, 2.25);
  expectBar("123.20", "762.63", 834.75, 2.25);
  expectBar("203.20", "533.73", 551.25, 2.25);
  expectBar("203.20", "602.73", 636.45, 2.25);
  expectBar("203.20", "672.93", 721.65, 2.25);
  expectBar("203.20", "758.13", 850.65, 2.25);

  const axis = fills.find((t) => t.spans.some((s) => s.text === "√") && !t.attrs.includes("data-id"));
  assert.ok(axis);
  assert.equal(num(axis.attrs, "x"), 429.25);
  assert.equal(num(axis.attrs, "y"), 238);
  assert.equal(num(axis.attrs, "font-size"), 28);
  assert.match(axis.attrs, /text-anchor="start"/);
  const axisY = axis.spans.find((s) => s.text === "y");
  assert.equal(num(axisY.attrs, "x"), 416.37);
  assert.equal(Math.round((416.37 + 28 * 0.46) * 100) / 100, 429.25);
  expectBar("216.16", "414.02", 430.37, 2.1);

  for (const block of [title, latex, legacy, axis]) {
    const fs = num(block.attrs, "font-size");
    const bold = /font-weight="bold"/.test(block.attrs);
    const anchor = /text-anchor="end"/.test(block.attrs)
      ? "end"
      : /text-anchor="start"/.test(block.attrs)
        ? "start"
        : "middle";
    // Parent x/y is still the placement anchor. Locked tspans use start,
    // so re-lay out from that anchor with the alignment the label was given.
    const align = block === axis || block === title || block === latex || block === legacy
      ? block === axis
        ? "end"
        : "middle"
      : anchor;
    const runs = layoutMathRuns(
      parseMathRuns(
        block === title
          ? "Q33 ($\\sqrt{y}$ vs x — LaTeX Math & Vinculum)"
          : block === latex
            ? "LaTeX mode: $\\sqrt{y}$ , $3\\sqrt{65}$ , $\\sqrt{697}$ , $\\sqrt{x^2 + 1}$"
            : block === legacy
              ? "Legacy mode: √y , 3√65 , √697 , √(x^2 + 1)"
              : "$\\sqrt{y}$"
      ).map((r) => ({ ...r })),
      num(block.attrs, "x"),
      num(block.attrs, "y"),
      fs,
      align,
      /dominant-baseline="middle"/.test(block.attrs) ? "middle" : "auto",
      bold
    );
    const placed = parseMathRuns(
      block === title
        ? "Q33 ($\\sqrt{y}$ vs x — LaTeX Math & Vinculum)"
        : block === latex
          ? "LaTeX mode: $\\sqrt{y}$ , $3\\sqrt{65}$ , $\\sqrt{697}$ , $\\sqrt{x^2 + 1}$"
          : block === legacy
            ? "Legacy mode: √y , 3√65 , √697 , √(x^2 + 1)"
            : "$\\sqrt{y}$"
    ).map((r) => ({ ...r }));
    const laid = layoutMathRuns(
      placed,
      num(block.attrs, "x"),
      num(block.attrs, "y"),
      fs,
      align,
      /dominant-baseline="middle"/.test(block.attrs) ? "middle" : "auto",
      bold
    );
    void runs;
    for (const run of placed) {
      if (!run.isRadicalSign) continue;
      const span = block.spans.find((s) => s.text === "√" && num(s.attrs, "x") === Math.round(run.x * 100) / 100);
      assert.ok(span, `tspan x ${run.x}`);
      const body = placed.filter((r) => r.radicandOf === run.radicalId || (r.radicandIds && r.radicandIds.includes(run.radicalId)));
      const last = body[body.length - 1];
      const x1 = run.x + run.width * 0.85;
      const x2 = last.x + last.width + fs * 0.04;
      const bar = laid.bars.find((b) => b.radicalId === run.radicalId);
      assert.equal(Math.round(bar.x0 * 100) / 100, Math.round(x1 * 100) / 100);
      assert.equal(Math.round(bar.x1 * 100) / 100, Math.round(x2 * 100) / 100);
      const line = bars.find(
        (a) =>
          a.includes(`x1="${(Math.round(x1 * 100) / 100).toFixed(2)}"`) &&
          a.includes(`y1="${(Math.round(bar.y * 100) / 100).toFixed(2)}"`)
      );
      assert.ok(line, `svg bar ${x1}`);
      assert.equal(num(line, "x1"), Math.round(x1 * 100) / 100);
      assert.equal(num(line, "x2"), Math.round(x2 * 100) / 100);
      assert.equal(num(span.attrs, "x"), Math.round(run.x * 100) / 100);
    }
  }
});

test("editor canvas uses the same radicand bar as the SVG table", () => {
  const app = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../app.js"), "utf8");
  const start = app.indexOf("function mathIsRadicand");
  const end = app.indexOf("function paintMathOrPlain");
  const fn = app.slice(start, end);
  assert.match(fn, /sign\.w \* 0\.85/);
  assert.match(fn, /fontPx \* 0\.04/);
  assert.match(fn, /radicandOf/);
  assert.ok(fn.indexOf("c.strokeText(") < fn.indexOf("c.fillText("));
});
