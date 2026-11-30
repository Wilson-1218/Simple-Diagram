/**
 * v13.5.76 — 2019–2020 DSE templates (35) and one-click Paste JSON → Copy PNG.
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
  dseRowLabel,
  findDseTemplate,
  searchDseTemplates,
  validateDiagram,
} from "../src/diagram/index.mjs";
import { parseDseSource } from "../scripts/build-dse-templates.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ADDED = [
  "2020-P1-Q8", "2020-P1-Q11", "2020-P1-Q18", "2020-P1-Q19",
  "2020-P2-Q8", "2020-P2-Q12", "2020-P2-Q14", "2020-P2-Q17", "2020-P2-Q18",
  "2020-P2-Q19", "2020-P2-Q20", "2020-P2-Q21", "2020-P2-Q22", "2020-P2-Q29",
  "2020-P2-Q33", "2020-P2-Q34", "2020-P2-Q38", "2020-P2-Q39",
  "2019-P1-Q8", "2019-P1-Q12", "2019-P1-Q13", "2019-P1-Q14", "2019-P1-Q18",
  "2019-P2-Q14", "2019-P2-Q16", "2019-P2-Q17", "2019-P2-Q18", "2019-P2-Q19",
  "2019-P2-Q20", "2019-P2-Q21", "2019-P2-Q22", "2019-P2-Q23", "2019-P2-Q38",
  "2019-P2-Q39", "2019-P2-Q40",
];

function sliceBetween(src, start, end) {
  const i = src.indexOf(start);
  const j = src.indexOf(end, i + start.length);
  assert.ok(i >= 0 && j > i, start);
  return src.slice(i, j);
}

test("APP_VERSION is 13.5.86", () => {
  assert.equal(APP_VERSION, "13.5.86");
});

test("library keeps the 35 ids from 2019–2020 and now totals 260", () => {
  assert.equal(DSE_TEMPLATES.length, 260);
  assert.equal(ADDED.length, 35);
  assert.equal(DSE_TEMPLATES.filter((t) => t.year <= 2018).length, 149);
  assert.equal(DSE_TEMPLATES.filter((t) => t.year === 2019 || t.year === 2020).length, 35);
  const ids = new Set(DSE_TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, 260);
  for (const id of ADDED) assert.equal(findDseTemplate(id).id, id);
  assert.equal(findDseTemplate("2018-P2-Q41").ops.find((op) => op.id === "A").x, 185);
  assert.equal(findDseTemplate("2018-P2-Q41").ops.find((op) => op.id === "A").y, 385);
  assert.deepEqual(
    DSE_TEMPLATES.filter((t) => t.year === 2019 || t.year === 2020).map((t) => t.id),
    ADDED
  );
});

test("packet figures keep the published coordinates", () => {
  const pie = findDseTemplate("2019-P1-Q8");
  assert.equal(pie.section, "A");
  assert.equal(dseRowLabel(pie), "2019 P1 Q8");
  const chart = pie.ops.find((op) => op.op === "addPieChart");
  assert.equal(chart.x, 280);
  assert.equal(chart.y, 195);
  assert.equal(chart.r, 110);
  assert.equal(chart.startDeg, -90);
  assert.deepEqual(chart.slices.map((s) => s.angle), [90, 72, 54, 144]);
  assert.equal(pie.ops.find((op) => op.text === "144°").x, 244);
  assert.equal(pie.ops.find((op) => op.text === "144°").y, 186);

  const plot = findDseTemplate("2019-P2-Q23").ops.find((op) => op.op === "addCoordPlot");
  assert.equal(plot.ox, 210);
  assert.equal(plot.oy, 295);
  assert.equal(plot.unitPx, 29.76);
  assert.equal(plot.curves[0].params.m, -0.38);
  assert.equal(plot.curves[0].params.c, 2.25);

  const bar = findDseTemplate("2020-P2-Q29").ops.find((op) => op.op === "addBarChart");
  assert.deepEqual(bar.values, [6, 8, 8, 4, 2]);
  assert.equal(bar.x, 160);
  assert.equal(bar.y, 300);
  assert.equal(bar.plotW, 340);
  assert.equal(bar.plotH, 165);

  const p = findDseTemplate("2020-P2-Q14").ops.find((op) => op.id === "P");
  assert.equal(p.x, 180);
  assert.equal(p.y, 130);
  assert.equal(findDseTemplate("2019-P1-Q18").section, "B");
  assert.equal(findDseTemplate("2020-P2-Q33").section, "B");
  assert.equal(findDseTemplate("2020-P2-Q19").section, "A");

  const e = findDseTemplate("2020-P1-Q8").ops.find((op) => op.id === "E");
  const via = applyOps(null, [{ op: "insertTemplate", id: "2020-P1-Q8" }]);
  const direct = applyOps(null, findDseTemplate("2020-P1-Q8").ops);
  const point = (doc, id) => doc.points.find((pt) => pt.id === id);
  assert.equal(point(via, "E").x, e.x);
  assert.equal(point(via, "E").y, e.y);
  assert.equal(point(via, "E").x, point(direct, "E").x);
  assert.equal(point(via, "A").x, point(direct, "A").x);
  assert.equal(via.segments.length, direct.segments.length);
  assert.deepEqual(
    searchDseTemplates({ query: "2019 p1 q8" }).map((t) => t.id),
    ["2019-P1-Q8"]
  );
  assert.equal(searchDseTemplates({ year: "2020", paper: "P2" }).length, 14);
  assert.equal(searchDseTemplates({ year: "2019", paper: "P1" }).length, 5);
});

test("every built-in DSE template applyOps, validateDiagram, and documentToSvg succeed", () => {
  assert.equal(DSE_TEMPLATES.length, 260);
  for (const tpl of DSE_TEMPLATES) {
    const doc = applyOps(null, tpl.ops);
    const v = validateDiagram(doc);
    assert.equal(v.ok, true, `${tpl.id} ${(v.errors || []).join("; ")}`);
    const svg = documentToSvg(doc);
    assert.equal(svg.includes("<svg"), true, tpl.id);
    assert.equal(svg.includes("NaN"), false, tpl.id);
  }
});

test("comment parser accepts a section note and still reads the old colon form", () => {
  const next = parseDseSource(
    '// 2020-P2-Q12 (Section A): 點陣\n[{ "op": "addPoint", "id": "A", "x": 3, "y": 4, "label": "A" }]'
  );
  assert.deepEqual(next.problems, []);
  assert.equal(next.templates[0].id, "2020-P2-Q12");
  assert.equal(next.templates[0].year, 2020);
  assert.equal(next.templates[0].section, "A");
  assert.equal(next.templates[0].title, "點陣");
  assert.equal(next.templates[0].ops[0].x, 3);
  const old = parseDseSource(
    '// 2018-P1-Q8: 舊格式\n[{ "op": "addPoint", "id": "A", "x": 1, "y": 2 }]'
  );
  assert.deepEqual(old.problems, []);
  assert.equal(old.templates[0].id, "2018-P1-Q8");
  assert.equal(old.templates[0].title, "舊格式");
});

test("year pills run All then 2025 down to 2012", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const pills = sliceBetween(html, 'id="dseYearPills"', 'id="dsePaperPills"');
  const years = [...pills.matchAll(/data-dse-year="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(years, ["ALL", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012"]);
});

test("paste→PNG button, menu item, shortcut, and clipboard promise", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const fileGroup = sliceBetween(html, 'data-group="file"', 'id="floatStack"');
  const jsonMenu = sliceBetween(fileGroup, 'id="jsonMenu"', 'id="btnPasteAndCopyPng"');
  assert.match(jsonMenu, /id="btnPasteJsonCopyPng"/);
  assert.ok(jsonMenu.indexOf("btnPasteJsonCopyPng") < jsonMenu.indexOf('id="btnPasteJson"'));
  assert.match(fileGroup, /id="btnPasteAndCopyPng"/);
  assert.ok(fileGroup.indexOf("btnPasteAndCopyPng") > fileGroup.indexOf('id="jsonMenu"'));
  assert.ok(fileGroup.indexOf("btnPasteAndCopyPng") < fileGroup.indexOf('id="btnExportMenu"'));
  assert.match(html, /id="pasteJsonApply"/);
  assert.match(app, /btn_paste_png: "貼→PNG"/);
  assert.match(app, /btn_paste_png: "→PNG"/);
  assert.match(app, /tip_paste_png: "從剪貼簿貼上 JSON\/ops 並立即複製白底 PNG \(Ctrl\+Shift\+V\)"/);
  assert.match(app, /tip_paste_png: "Paste JSON\/ops from clipboard and copy white-bg PNG \(Ctrl\+Shift\+V\)"/);
  assert.match(app, /btn_paste_json_png: "貼上並複製 PNG \(Ctrl\+Shift\+V\)"/);
  assert.match(app, /btn_paste_json_png: "Paste & Copy PNG \(Ctrl\+Shift\+V\)"/);
  assert.match(app, /paste_png_ok: "✓ 已貼上 JSON 並複製 PNG！"/);
  assert.match(app, /paste_png_ok: "✓ Pasted JSON & Copied PNG!"/);
  assert.match(app, /paste_png_retry: "✓ 已貼上（再點一下複製 PNG）"/);
  assert.match(app, /paste_json_apply_png: "套用→PNG"/);
  assert.match(app, /paste_json_apply_png: "Apply→PNG"/);
  assert.match(app, /1800/);

  const keys = sliceBetween(app, 'e.key.toLowerCase() === "c"', 'e.key === "/"');
  assert.match(keys, /e\.key\.toLowerCase\(\) === "v"/);
  assert.match(keys, /tag === "INPUT" \|\| tag === "TEXTAREA"/);
  assert.match(keys, /pasteJsonAndCopyPng\(\)/);

  const fn = sliceBetween(app, "function pasteJsonAndCopyPng()", "function syncDrawRoleUI");
  assert.match(fn, /clipboard\.readText\(\)/);
  assert.match(fn, /applyPastedJsonText\(text, false\)/);
  assert.match(fn, /if \(!pastedPayloadHasSetView\(data\)\) fitViewToContent\(\)/);
  assert.match(fn, /new ClipboardItem\(\{ "image\/png": pngPromise \}\)/);
  assert.equal(fn.includes("await navigator.clipboard.write"), false);
  assert.equal(fn.includes("await clipboard.write"), false);
  assert.match(fn, /openPasteJsonDialog\(\{ copyPng: true/);
  assert.match(fn, /copyWhiteBgPngToClipboard\(\)/);

  const form = sliceBetween(app, "pasteJsonInput.addEventListener(\"keydown\"", "document.getElementById(\"btnExportPng\")");
  assert.match(form, /new ClipboardItem\(\{ "image\/png": pngPromise \}\)/);
  assert.match(form, /fitViewToContent\(\)/);
  assert.equal(form.includes("await navigator.clipboard.write"), false);
  assert.match(form, /e\.key !== "Enter"/);
  assert.match(form, /pasteJsonCopyPng/);

  const help = sliceBetween(html, 'id="shortcutsDialog"', "</dialog>");
  assert.equal(help.includes("v13.5.76"), false);
  assert.equal(help.includes("更新說明"), false);
  assert.equal(help.includes("whats-new"), false);
});

test("ai.html title is v13.5.85 and §11 names 2012–2026 (260)", () => {
  const html = readFileSync(resolve(root, "ai.html"), "utf8");
  assert.match(html, /<title>Simple Diagram · AI JSON Guide \(v13\.5\.85\)<\/title>/);
  assert.match(html, /<h1>Simple Diagram · AI JSON Guide \(v13\.5\.85\)<\/h1>/);
  const section = sliceBetween(html, 'id="s11"', 'id="s12"');
  assert.match(section, /2012–2026 DSE 題號（260 題）/);
  assert.equal(section.includes("2012–2018"), false);
  assert.equal(section.includes("149 題"), false);
});
