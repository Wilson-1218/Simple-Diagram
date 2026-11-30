/**
 * v13.5.85 — box-whisker $m$ ticks, stem-leaf italic unknowns, coord tick ox/oy.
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
  coordTickPixelShift,
  documentToSvg,
  findDseTemplate,
  plainBoxWhiskerTickText,
} from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("APP_VERSION is 13.5.85", () => {
  assert.equal(APP_VERSION, "13.5.85");
  assert.equal(DSE_TEMPLATES.length, 260);
});

function textNodes(svg) {
  const out = [];
  for (const m of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const attrs = m[1];
    const inner = m[2].replace(/<[^>]+>/g, "");
    out.push({
      attrs,
      inner,
      x: Number((attrs.match(/\bx="(-?[0-9.]+)"/) || [])[1]),
      y: Number((attrs.match(/\by="(-?[0-9.]+)"/) || [])[1]),
      italic: /font-style="italic"/.test(attrs),
      normal: /font-style="normal"/.test(attrs),
    });
  }
  return out;
}

function shortVerticalLines(svg) {
  const out = [];
  for (const m of svg.matchAll(
    /<line x1="(-?[0-9.]+)" y1="(-?[0-9.]+)" x2="(-?[0-9.]+)" y2="(-?[0-9.]+)"/g
  )) {
    const x1 = Number(m[1]);
    const y1 = Number(m[2]);
    const x2 = Number(m[3]);
    const y2 = Number(m[4]);
    const span = Math.abs(y2 - y1);
    if (Math.abs(x1 - x2) < 0.02 && span > 0.5 && span < 40) out.push({ x: x1, y1, y2 });
  }
  return out;
}

function nearestTick(lines, x) {
  let best = null;
  let bestD = Infinity;
  for (const line of lines) {
    const d = Math.abs(line.x - x);
    if (d < bestD) {
      best = line;
      bestD = d;
    }
  }
  return best;
}

test("plain box-whisker labels drop wrapping dollars and keep scripts", () => {
  assert.equal(plainBoxWhiskerTickText("$m$"), "m");
  assert.equal(plainBoxWhiskerTickText("m"), "m");
  assert.equal(plainBoxWhiskerTickText("$136$"), "136");
  assert.equal(plainBoxWhiskerTickText("$m_1$"), "$m_1$");
  assert.equal(plainBoxWhiskerTickText("$\\sqrt{2}$"), "$\\sqrt{2}$");
  assert.equal(coordTickPixelShift({ ox: -11 }).x, -11);
  assert.equal(coordTickPixelShift({ dx: 13 }).x, 13);
  assert.equal(coordTickPixelShift({ ox: 4, dx: 9 }).x, 4);
  assert.equal(coordTickPixelShift({ oy: -6 }).y, -6);
  assert.equal(coordTickPixelShift({ dy: 3 }).y, 3);
  assert.equal(coordTickPixelShift({}).x, 0);
  assert.equal(coordTickPixelShift({}).y, 0);
});

test("2024-P2-Q29 exports m and all five tick labels", () => {
  const tpl = findDseTemplate("2024-P2-Q29");
  const ticks = tpl.ops.find((op) => op.op === "addBoxWhisker").ticks;
  assert.deepEqual(
    ticks.map((t) => t.label),
    ["136", "163", "224", "m", "472"]
  );
  const svg = documentToSvg(applyOps(null, tpl.ops), { scale: 1 });
  const nodes = textNodes(svg);
  for (const label of ["136", "163", "224", "m", "472"]) {
    const hit = nodes.find((n) => n.inner === label);
    assert.ok(hit, label);
    assert.equal(hit.italic, true, label);
    assert.ok(Number.isFinite(hit.x) && Number.isFinite(hit.y), label);
  }
});

test("addBoxWhisker draws $m$ and m, and still places script labels", () => {
  const doc = applyOps(null, [
    {
      op: "addBoxWhisker",
      y: 80,
      min: 10,
      q1: 20,
      median: 30,
      q3: 40,
      max: 50,
      ticks: [
        { pos: 10, label: "$m$" },
        { pos: 20, label: "m" },
        { pos: 30, label: "136" },
        { pos: 40, label: "$m_1$" },
        { pos: 50, label: "$\\sqrt{2}$" },
      ],
    },
  ]);
  const svg = documentToSvg(doc, { scale: 1 });
  const nodes = textNodes(svg);
  const plainM = nodes.filter((n) => n.inner === "m");
  assert.ok(plainM.length >= 2, `plain m count ${plainM.length}`);
  for (const n of plainM) assert.equal(n.italic, true);
  assert.ok(nodes.some((n) => n.inner === "136" && n.italic));
  const script = nodes.find((n) => n.inner.includes("m") && n.inner.includes("1") && n.inner !== "m");
  assert.ok(script, "m_1");
  assert.ok(Number.isFinite(script.x) && Number.isFinite(script.y));
  assert.match(script.attrs, /font-size="/);
  assert.match(svg, /<path /);
  const radical = nodes.find((n) => n.inner.includes("2") && n.inner !== "136");
  assert.ok(radical, "sqrt radicand");
  assert.ok(Number.isFinite(radical.x) && Number.isFinite(radical.y));
  assert.equal(svg.includes(">$m$<"), false);
});

test("stem-leaf single letters are italic and digits stay roman", () => {
  for (const [id, letters] of [
    ["2014-P2-Q30", ["h", "k"]],
    ["2025-P1-Q12a", ["w"]],
  ]) {
    const svg = documentToSvg(applyOps(null, findDseTemplate(id).ops), { scale: 1 });
    const nodes = textNodes(svg);
    for (const letter of letters) {
      const hits = nodes.filter((n) => n.inner === letter);
      assert.ok(hits.length >= 1, `${id} ${letter}`);
      for (const hit of hits) assert.equal(hit.italic, true, `${id} ${letter}`);
    }
    const digits = nodes.filter((n) => /^[0-9]$/.test(n.inner));
    assert.ok(digits.length >= 1, `${id} digits`);
    for (const digit of digits) {
      assert.equal(digit.italic, false, `${id} ${digit.inner}`);
      assert.equal(digit.normal, true, `${id} ${digit.inner}`);
    }
  }
  const doc = applyOps(null, [
    {
      op: "addStemLeaf",
      x: 40,
      y: 40,
      rows: [{ stem: "1", leaves: ["$h$", 4, "k", "9"] }],
    },
  ]);
  const nodes = textNodes(documentToSvg(doc, { scale: 1 }));
  const h = nodes.find((n) => n.inner === "h");
  const k = nodes.find((n) => n.inner === "k");
  assert.ok(h && h.italic);
  assert.ok(k && k.italic);
  for (const digit of ["4", "9", "1"]) {
    const hit = nodes.find((n) => n.inner === digit);
    assert.ok(hit, digit);
    assert.equal(hit.italic, false, digit);
  }
});

function xTickDelta(doc, label) {
  const svg = documentToSvg(doc, { scale: 1 });
  const node = textNodes(svg).find((n) => n.inner === label);
  assert.ok(node, label);
  const tick = nearestTick(shortVerticalLines(svg), node.x);
  assert.ok(tick, label);
  return { dx: node.x - tick.x, dy: node.y, x: node.x, tickX: tick.x };
}

test("2015-P2-Q39 shifts 75 by -11 and 165 by 13 without moving the marks", () => {
  const tpl = findDseTemplate("2015-P2-Q39");
  const ticks = tpl.ops.find((op) => op.op === "addCoordPlot").xTicks;
  assert.deepEqual(ticks, [
    { pos: 75, label: "75", ox: -11 },
    { pos: 165, label: "165", ox: 13 },
  ]);
  const doc = applyOps(null, tpl.ops);
  assert.equal(doc.coordPlots[0].xTicks[0].ox, -11);
  assert.equal(doc.coordPlots[0].xTicks[1].ox, 13);
  for (const scale of [1, 2]) {
    const svg = documentToSvg(doc, { scale });
    const nodes = textNodes(svg);
    const lines = shortVerticalLines(svg);
    const a = nodes.find((n) => n.inner === "75");
    const b = nodes.find((n) => n.inner === "165");
    assert.ok(a && b);
    const ta = nearestTick(lines, a.x);
    const tb = nearestTick(lines, b.x);
    assert.ok(Math.abs(a.x - ta.x - -11) < 0.02, `${scale} 75 ${a.x - ta.x}`);
    assert.ok(Math.abs(b.x - tb.x - 13) < 0.02, `${scale} 165 ${b.x - tb.x}`);
  }
});

test("omitted ox/oy leave tick text on the mark, and aliases are kept", () => {
  const plain = applyOps(null, [
    {
      op: "addCoordPlot",
      ox: 100,
      oy: 200,
      unitPx: 40,
      xmin: -1,
      xmax: 4,
      ymin: -1,
      ymax: 3,
      showTicks: false,
      xTicks: [{ pos: 1, label: "A" }],
      yTicks: [{ pos: 1, label: "B" }],
    },
  ]);
  const nudged = applyOps(null, [
    {
      op: "addCoordPlot",
      ox: 100,
      oy: 200,
      unitPx: 40,
      xmin: -1,
      xmax: 4,
      ymin: -1,
      ymax: 3,
      showTicks: false,
      xTicks: [{ pos: 1, label: "A", dx: -11, oy: 5 }],
      yTicks: [{ pos: 1, label: "B", dy: -6 }],
    },
  ]);
  assert.equal(plain.coordPlots[0].xTicks[0].ox, undefined);
  assert.equal(plain.coordPlots[0].xTicks[0].dx, undefined);
  assert.equal(nudged.coordPlots[0].xTicks[0].dx, -11);
  assert.equal(nudged.coordPlots[0].xTicks[0].oy, 5);
  assert.equal(nudged.coordPlots[0].xTicks[0].ox, undefined);
  assert.equal(nudged.coordPlots[0].yTicks[0].dy, -6);
  const svg0 = documentToSvg(plain, { scale: 2 });
  const svg1 = documentToSvg(nudged, { scale: 2 });
  const a0 = textNodes(svg0).find((n) => n.inner === "A");
  const a1 = textNodes(svg1).find((n) => n.inner === "A");
  const b0 = textNodes(svg0).find((n) => n.inner === "B");
  const b1 = textNodes(svg1).find((n) => n.inner === "B");
  const mark0 = nearestTick(shortVerticalLines(svg0), a0.x);
  const mark1 = nearestTick(shortVerticalLines(svg1), a1.x);
  assert.ok(Math.abs(a0.x - mark0.x) < 0.02, a0.x - mark0.x);
  assert.equal(mark0.x, mark1.x);
  assert.ok(Math.abs(a1.x - a0.x - -11) < 0.02, a1.x - a0.x);
  assert.ok(Math.abs(a1.y - a0.y - 5) < 0.02, a1.y - a0.y);
  assert.ok(Math.abs(b1.x - b0.x) < 0.02, b1.x - b0.x);
  assert.ok(Math.abs(b1.y - b0.y - -6) < 0.02, b1.y - b0.y);
});

test("ai.html is v13.5.85 and §10 names ox and oy", () => {
  const html = readFileSync(resolve(root, "ai.html"), "utf8");
  assert.match(html, /<title>Simple Diagram · AI JSON Guide \(v13\.5\.85\)<\/title>/);
  assert.match(html, /<h1>Simple Diagram · AI JSON Guide \(v13\.5\.85\)<\/h1>/);
  const section = html.slice(html.indexOf('id="s10"'), html.indexOf('id="s11"'));
  assert.match(section, /ox（別名 dx）/);
  assert.match(section, /oy（別名 dy）/);
  const bank = html.slice(html.indexOf('id="s11"'), html.indexOf('id="s12"'));
  assert.match(bank, /2012–2026 DSE 題號（260 題）/);
});
