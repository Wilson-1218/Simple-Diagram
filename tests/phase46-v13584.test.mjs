/**
 * v13.5.84 — omitted autoScaleText stays canvas 1:1.
 * Explicit true uses min(2.2, span/420) above 420.
 * Statistical charts and the inverted-cone dimension text stay inside the viewBox.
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
  computeExportTextScale,
  documentToSvg,
  findDseTemplate,
} from "../src/diagram/index.mjs";
import { approxTextWidth } from "../src/diagram/length-mark.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("APP_VERSION is 13.5.84", () => {
  assert.equal(APP_VERSION, "13.5.84");
});

test("computeExportTextScale is 1 unless autoScaleText is explicitly true", () => {
  assert.equal(computeExportTextScale({}, 900), 1);
  assert.equal(computeExportTextScale({ autoScaleText: false }, 900), 1);
  assert.equal(computeExportTextScale({ meta: { autoScaleText: false } }, 900), 1);
  assert.equal(computeExportTextScale({ autoScaleText: true }, 420), 1);
  assert.equal(computeExportTextScale({ autoScaleText: true }, 419), 1);
  assert.equal(computeExportTextScale({ autoScaleText: true }, Number.NaN), 1);
  assert.ok(Math.abs(computeExportTextScale({ autoScaleText: true }, 840) - 2) < 1e-12);
  assert.equal(computeExportTextScale({ autoScaleText: true }, 2000), 2.2);
  assert.equal(computeExportTextScale({ meta: { autoScaleText: true } }, 840), 2);
  assert.equal(
    computeExportTextScale({ autoScaleText: true }, 840, { autoScaleText: false }),
    1
  );
  assert.equal(
    computeExportTextScale({ meta: { autoScaleText: false }, autoScaleText: true }, 840),
    1
  );
  assert.equal(computeExportTextScale({ autoScaleText: false }, 840, { autoScaleText: true }), 2);
});

function fontsOf(svg) {
  return [...svg.matchAll(/font-size="([0-9.]+)"/g)].map((m) => Number(m[1]));
}

function viewBox(svg) {
  const m = svg.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
  assert.ok(m, "viewBox");
  return [Number(m[1]), Number(m[2])];
}

function textBoxes(svg) {
  const out = [];
  for (const m of svg.matchAll(/<text\b([^>]*)>([^<]*)</g)) {
    const attrs = m[1];
    const tr = attrs.match(/translate\(([0-9.]+) ([0-9.]+)\)/);
    const x = tr ? Number(tr[1]) : Number((attrs.match(/\bx="([0-9.]+)"/) || [])[1]);
    const y = tr ? Number(tr[2]) : Number((attrs.match(/\by="([0-9.]+)"/) || [])[1]);
    const fs = Number((attrs.match(/font-size="([0-9.]+)"/) || [])[1]);
    const anchor = (attrs.match(/text-anchor="([^"]+)"/) || [])[1] || "middle";
    const rotM = attrs.match(/rotate\((-?[0-9.]+)/);
    const rot = rotM ? Number(rotM[1]) : 0;
    const w = approxTextWidth(m[2], fs);
    let x0;
    let x1;
    if (anchor === "end") {
      x0 = x - w;
      x1 = x;
    } else if (anchor === "start") {
      x0 = x;
      x1 = x + w;
    } else {
      x0 = x - w / 2;
      x1 = x + w / 2;
    }
    const y0 = y - fs * 0.7;
    const y1 = y + fs * 0.45;
    let minX = x0;
    let maxX = x1;
    let minY = y0;
    let maxY = y1;
    if (rot) {
      const rad = (rot * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      const xs = [];
      const ys = [];
      for (const dx of [x0 - x, x1 - x]) {
        for (const dy of [y0 - y, y1 - y]) {
          xs.push(x + dx * c - dy * s);
          ys.push(y + dx * s + dy * c);
        }
      }
      minX = Math.min(...xs);
      maxX = Math.max(...xs);
      minY = Math.min(...ys);
      maxY = Math.max(...ys);
    }
    out.push({ text: m[2], fs, minX, maxX, minY, maxY });
  }
  return out;
}

/** Packet names that are not library ids, and the figure that actually matches. */
const FIGURES = [
  { id: "2013-P1-Q9", maxScale1: 14 },
  { id: "2015-P2-Q28", maxScale1: 14 },
  { id: "2012-P2-Q29", maxScale1: 14 },
  { id: "2016-P1-Q12", maxScale1: 14 },
  { id: "2013-P2-Q30", maxScale1: 13 },
  { id: "2014-P1-Q11", maxScale1: 14 },
  { id: "2014-P1-Q14", maxScale1: 16 },
  { id: "2015-P2-Q39", maxScale1: 14 },
];

test("omitted autoScaleText keeps chart and dimension fonts at 1:1", () => {
  assert.equal(DSE_TEMPLATES.length, 260);
  for (const missing of ["2012-P1-Q11", "2014-P2-Q28", "2014-P1-Q10b", "2015-P1-Q14", "2019-P2-Q33"]) {
    assert.equal(findDseTemplate(missing), null, missing);
  }
  for (const fig of FIGURES) {
    const tpl = findDseTemplate(fig.id);
    assert.ok(tpl, fig.id);
    assert.equal(
      tpl.ops.some((op) => op.op === "setMeta" && op.autoScaleText === false),
      false,
      fig.id
    );
    const doc = applyOps(null, tpl.ops);
    assert.notEqual(doc.autoScaleText, true);
    const svg = documentToSvg(doc, { scale: 1 });
    const fonts = fontsOf(svg);
    assert.ok(fonts.length > 0, fig.id);
    const max = Math.max(...fonts);
    assert.ok(max <= fig.maxScale1 + 0.05, `${fig.id} font ${max}`);
    const svg2 = documentToSvg(doc, { scale: 2 });
    const max2 = Math.max(...fontsOf(svg2));
    assert.ok(Math.abs(max2 / max - 2) < 0.02, `${fig.id} ${max2} / ${max}`);
    const [w, h] = viewBox(svg);
    for (const box of textBoxes(svg)) {
      assert.ok(box.minX >= -0.5 && box.minY >= -0.5, `${fig.id} ${box.text} origin`);
      assert.ok(box.maxX <= w + 0.5 && box.maxY <= h + 0.5, `${fig.id} clips ${box.text}`);
    }
  }
});

test("2014-P1-Q14 viewBox contains the 96 cm label and its extension", () => {
  const doc = applyOps(null, findDseTemplate("2014-P1-Q14").ops);
  for (const scale of [1, 2]) {
    const svg = documentToSvg(doc, { scale });
    const [w, h] = viewBox(svg);
    const label = textBoxes(svg).find((b) => b.text === "96 cm");
    assert.ok(label, "96 cm");
    assert.ok(Math.abs(label.fs - 16 * scale) < 0.05, label.fs);
    assert.ok(label.maxX <= w && label.maxY <= h && label.minX >= 0 && label.minY >= 0);
    let maxX = 0;
    let maxY = 0;
    for (const m of svg.matchAll(/<line x1="([0-9.]+)" y1="([0-9.]+)" x2="([0-9.]+)" y2="([0-9.]+)"/g)) {
      maxX = Math.max(maxX, Number(m[1]), Number(m[3]));
      maxY = Math.max(maxY, Number(m[2]), Number(m[4]));
    }
    assert.ok(maxX <= w + 0.05, `line ${maxX} > ${w}`);
    assert.ok(maxY <= h + 0.05, `line ${maxY} > ${h}`);
  }
  const pts = new Map(doc.points.map((p) => [p.id, p]));
  let dimRight = 0;
  for (const id of ["S28", "S60", "S96"]) {
    const seg = doc.segments.find((s) => s.id === id);
    dimRight = Math.max(dimRight, pts.get(seg.a).x, pts.get(seg.b).x);
  }
  let dashRight = 0;
  for (const seg of doc.segments) {
    if (seg.style !== "dashed") continue;
    dashRight = Math.max(dashRight, pts.get(seg.a).x, pts.get(seg.b).x);
  }
  assert.ok(dashRight >= dimRight, `${dashRight} < ${dimRight}`);
});

test("2013-P2-Q30 pie titles do not overlap at canvas size", () => {
  const doc = applyOps(null, findDseTemplate("2013-P2-Q30").ops);
  const left = doc.points.find((p) => p.id === "PX_O");
  const right = doc.points.find((p) => p.id === "PY_O");
  assert.ok(right.x - left.x >= 350);
  const svg = documentToSvg(doc, { scale: 1 });
  const titles = textBoxes(svg).filter((b) => b.text.startsWith("Distribution of the profits"));
  assert.equal(titles.length, 2);
  titles.sort((a, b) => a.minX - b.minX);
  assert.ok(titles[0].maxX < titles[1].minX, `${titles[0].maxX} overlaps ${titles[1].minX}`);
});

test("ai.html setMeta says autoScaleText true is opt-in and the bank stays 2012–2026 (260)", () => {
  const html = readFileSync(resolve(root, "ai.html"), "utf8");
  assert.match(html, /<title>Simple Diagram · AI JSON Guide \(v13\.5\.84\)<\/title>/);
  assert.match(html, /autoScaleText:true/);
  assert.match(html, /預設 false，與畫布 1:1 一致/);
  assert.equal(html.includes("省略或 true 則放大"), false);
  const section = html.slice(html.indexOf('id="s11"'), html.indexOf('id="s12"'));
  assert.match(section, /2012–2026 DSE 題號（260 題）/);
});
