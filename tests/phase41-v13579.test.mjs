/**
 * v13.5.79 — SVG thumbnail grid, 2021 DSE templates, tool icons, helpersLock false.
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
  dseRowLabel,
  documentToSvg,
  emptyDiagram,
  expandLatexMath,
  findDseTemplate,
  renderTemplateThumbnailSvg,
  searchDseTemplates,
  thumbnailDataUrl,
} from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ADDED = [
  "2021-P1-Q8", "2021-P1-Q9", "2021-P1-Q18",
  "2021-P2-Q13", "2021-P2-Q18", "2021-P2-Q19", "2021-P2-Q20", "2021-P2-Q22",
  "2021-P2-Q24", "2021-P2-Q28", "2021-P2-Q29", "2021-P2-Q34", "2021-P2-Q38",
  "2021-P2-Q39",
];

function sliceBetween(src, start, end) {
  const i = src.indexOf(start);
  const j = src.indexOf(end, i + start.length);
  assert.ok(i >= 0 && j > i, start);
  return src.slice(i, j);
}

function viewBox(svg) {
  const m = svg.match(/viewBox="([^"]+)"/);
  assert.ok(m, svg.slice(0, 180));
  return m[1].split(/\s+/).map(Number);
}

test("APP_VERSION is 13.5.84 and the bank is 260 with 14 new 2021 ids", () => {
  assert.equal(APP_VERSION, "13.5.84");
  assert.equal(DSE_TEMPLATES.length, 260);
  assert.equal(DSE_TEMPLATES.filter((t) => t.year === 2021).length, 14);
  assert.equal(searchDseTemplates({ year: "2021", paper: "P1" }).length, 3);
  assert.equal(searchDseTemplates({ year: "2021", paper: "P2" }).length, 11);
  assert.deepEqual(
    DSE_TEMPLATES.filter((t) => t.year === 2021).map((t) => t.id),
    ADDED
  );
  assert.equal(dseRowLabel(findDseTemplate("2021-P2-Q39")), "2021 P2 Q39");
  assert.equal(findDseTemplate("2018-P2-Q41").ops.find((op) => op.id === "A").x, 185);
  assert.equal(findDseTemplate("2018-P2-Q41").ops.find((op) => op.id === "A").y, 385);
});

test("2021 packet coordinates and phi text survive applyOps", () => {
  const q8 = findDseTemplate("2021-P1-Q8");
  assert.equal(q8.section, "A");
  assert.equal(q8.ops.find((op) => op.id === "C").x, 115);
  assert.equal(q8.ops.find((op) => op.id === "C").y, 295);
  assert.equal(q8.ops.find((op) => op.id === "E").x, 515);
  const via = applyOps(null, [{ op: "insertTemplate", id: "2021-P1-Q8" }]);
  const direct = applyOps(null, q8.ops);
  const point = (doc, id) => doc.points.find((p) => p.id === id);
  assert.equal(point(via, "C").x, point(direct, "C").x);
  assert.equal(point(via, "E").y, point(direct, "E").y);
  assert.equal(via.segments.length, direct.segments.length);

  const bar = findDseTemplate("2021-P1-Q9").ops.find((op) => op.op === "addBarChart");
  assert.deepEqual(bar.values, [12, 29, 16, 9, 11, 4]);
  assert.equal(bar.x, 160);
  assert.equal(bar.plotW, 380);
  assert.equal(bar.barPattern, "hatch");

  const q24 = findDseTemplate("2021-P2-Q24");
  assert.equal(q24.ops.find((op) => op.text === "$\\phi$").text, "$\\phi$");
  const svg = documentToSvg(applyOps(null, q24.ops), { scale: 1 });
  assert.ok(svg.includes("φ"), svg);
  assert.equal(svg.includes("\\phi"), false);

  const dots = findDseTemplate("2021-P2-Q13").ops[0];
  assert.equal(dots.op, "addDotPattern");
  assert.equal(dots.patterns[0].length, 3);
  assert.equal(dots.patterns[1].length, 8);
  assert.equal(dots.patterns[2].length, 15);
});

test("thumbnail viewBox adds 12% padding on each side and isolates the svg", () => {
  const ops = findDseTemplate("2021-P2-Q39").ops;
  const raw = documentToSvg(applyOps(null, ops), { scale: 1, pad: 0.001 });
  const [, , rawW, rawH] = viewBox(raw);
  const thumb = renderTemplateThumbnailSvg(ops);
  const [x, y, w, h] = viewBox(thumb);
  assert.ok(Math.abs(w - rawW * 1.24) < 0.02, `${w} vs ${rawW}`);
  assert.ok(Math.abs(h - rawH * 1.24) < 0.02, `${h} vs ${rawH}`);
  assert.ok(Math.abs(x - -rawW * 0.12) < 0.02);
  assert.ok(Math.abs(y - -rawH * 0.12) < 0.02);
  assert.match(thumb, /width="100%"/);
  assert.match(thumb, /height="100%"/);
  assert.match(thumb, /preserveAspectRatio="xMidYMid meet"/);
  assert.match(thumb, /pointer-events="none"/);
  const url = thumbnailDataUrl(thumb);
  assert.equal(url.startsWith("data:image/svg+xml;charset=utf-8,"), true);
  assert.equal(url.includes("2021-P2-Q39"), false);
  assert.equal(url.includes(encodeURIComponent("<svg")), true);
  assert.equal(renderTemplateThumbnailSvg(ops), thumb);
});

test("helpersLock defaults false and omitted layers stay unlocked", () => {
  const doc = emptyDiagram();
  assert.equal(doc.layers.helpersLock, false);
  assert.equal(doc.layers.helpersShow, true);
  assert.equal(doc.layers.coordsLock, false);
  const drawn = applyOps(null, [
    { op: "addPoint", id: "A", x: 10, y: 20, label: "A" },
    { op: "addPoint", id: "B", x: 40, y: 20 },
    { op: "addSegment", a: "A", b: "B" },
  ]);
  assert.equal(drawn.layers.helpersLock, false);
  assert.equal(drawn.points.find((p) => p.id === "A").x, 10);
  assert.equal(drawn.points.find((p) => p.id === "A").y, 20);
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const row = sliceBetween(html, 'data-layer="helpers"', 'data-layer="solution"');
  assert.match(row, /data-layer-show="helpers" checked/);
  assert.equal(/data-layer-lock="helpers"[^>]*checked/.test(row), false);
  const app = readFileSync(resolve(root, "app.js"), "utf8");
  assert.match(app, /helpersLock: false/);
  assert.equal(app.includes("helpersLock: true"), false);
});

test("latex symbols phi varphi omega lambda mu and the extra greek pair", () => {
  assert.equal(expandLatexMath("\\phi"), "φ");
  assert.equal(expandLatexMath("\\varphi"), "ϕ");
  assert.equal(expandLatexMath("\\omega"), "ω");
  assert.equal(expandLatexMath("\\Omega"), "Ω");
  assert.equal(expandLatexMath("\\lambda"), "λ");
  assert.equal(expandLatexMath("\\mu"), "μ");
  assert.equal(expandLatexMath("\\sigma"), "σ");
  assert.equal(expandLatexMath("\\Sigma"), "Σ");
  assert.equal(expandLatexMath("$\\phi$").includes("φ") || expandLatexMath("\\phi") === "φ", true);
});

test("thumbnail grid, tool icons, and cache are in the desktop UI", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const css = readFileSync(resolve(root, "styles.css"), "utf8");
  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const years = [...sliceBetween(html, 'id="dseYearPills"', 'id="dsePaperPills"').matchAll(/data-dse-year="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(years, ["ALL", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012"]);
  assert.match(css, /\.menu-panel-dse \{[^}]*width: 420px;[^}]*max-height: 520px;/);
  assert.match(css, /#dseResultList,\s*#customTplList \{[^}]*display: grid;[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);[^}]*gap: 8px;[^}]*padding: 6px 4px;[^}]*max-height: 360px;[^}]*overflow-y: auto;/);
  assert.match(css, /\.dse-thumb-card \{[^}]*height: 108px;[^}]*border: 1px solid #e2e8f0;[^}]*border-radius: 8px;[^}]*background: #ffffff;/);
  assert.match(css, /\.dse-thumb-preview \{[^}]*height: 82px;/);
  assert.match(css, /\.dse-thumb-title \{[^}]*height: 24px;[^}]*font-size: 11px;[^}]*font-weight: 600;[^}]*color: #334155;[^}]*background: #f8fafc;[^}]*border-top: 1px solid #f1f5f9;[^}]*line-height: 24px;/);
  assert.match(css, /#templateMenu \.dse-thumb-append \{[^}]*top: 4px;[^}]*right: 4px;[^}]*width: 20px;[^}]*height: 20px;[^}]*border-radius: 5px;[^}]*font-size: 13px;[^}]*font-weight: 700;/);
  assert.match(app, /const dseThumbSvgCache = new Map\(\)/);
  assert.match(app, /function renderTemplateThumbnailSvg\(ops\)/);
  assert.match(app, /dseThumbSvgCache\.get\(tpl\.id\)/);
  assert.match(app, /data:image\/svg\+xml;charset=utf-8,/);
  assert.match(app, /loading = "lazy"/);
  assert.match(app, /className = "dse-thumb-card"/);
  assert.match(app, /className = "dse-thumb-append"/);
  assert.match(app, /e\.stopPropagation\(\)/);
  assert.match(app, /dse_append_tip: "追加至目前畫布"/);
  assert.match(app, /dse_append_tip: "Append to canvas"/);
  const hand = sliceBetween(html, 'data-tool="hand"', 'data-tool="point"');
  const angle = sliceBetween(html, 'data-tool="angleArc"', 'data-tool="reflex"');
  const reflex = sliceBetween(html, 'data-tool="reflex"', 'data-tool="parallel"');
  assert.match(hand, /viewBox="0 0 16 16"[^>]*stroke-width="1\.5"[^>]*>\s*<path d="M8 2v12M2 8h12M6 4l2-2 2 2M6 12l2 2 2-2M4 6L2 8l2 2M12 6l2 2-2 2"/);
  assert.match(angle, /stroke-width="1\.6"[^>]*>\s*<path d="M13 13H3L11 4"\/><path d="M8\.5 13A5\.5 5\.5 0 0 0 6\.8 8\.7"/);
  assert.match(reflex, /stroke-width="1\.5"[^>]*>\s*<path d="M13 10H7L12 4"\/><path d="M10\.2 6\.2A4\.2 4\.2 0 1 0 11\.2 10"/);
  assert.equal(html.includes("✋"), false);
  assert.equal(html.includes("⌒"), false);
  assert.equal(html.includes("◡"), false);
  const help = sliceBetween(html, 'id="shortcutsDialog"', "</dialog>");
  assert.equal(help.includes("v13.5.79"), false);
  assert.equal(help.includes("更新說明"), false);
});
