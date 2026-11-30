/**
 * v13.5.82 — verified 2022–2025 HKDSE figure templates (51 new, 249 total).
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
  findDseTemplate,
  searchDseTemplates,
  validateDiagram,
} from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ADDED = [
  "2025-P1-Q8", "2025-P1-Q12a", "2025-P1-Q12b",
  "2025-P2-Q14", "2025-P2-Q17", "2025-P2-Q18", "2025-P2-Q19", "2025-P2-Q21",
  "2025-P2-Q22", "2025-P2-Q23", "2025-P2-Q29", "2025-P2-Q38",
  "2024-P1-Q8", "2024-P1-Q11", "2024-P1-Q18",
  "2024-P2-Q17", "2024-P2-Q18", "2024-P2-Q19", "2024-P2-Q21", "2024-P2-Q22",
  "2024-P2-Q23", "2024-P2-Q29", "2024-P2-Q34", "2024-P2-Q38", "2024-P2-Q40",
  "2023-P1-Q7", "2023-P1-Q8", "2023-P1-Q9", "2023-P1-Q17",
  "2023-P2-Q16", "2023-P2-Q17", "2023-P2-Q18", "2023-P2-Q20", "2023-P2-Q21",
  "2023-P2-Q22", "2023-P2-Q23", "2023-P2-Q29", "2023-P2-Q38",
  "2022-P1-Q8", "2022-P1-Q11", "2022-P1-Q18",
  "2022-P2-Q14", "2022-P2-Q17", "2022-P2-Q18", "2022-P2-Q19", "2022-P2-Q20",
  "2022-P2-Q21", "2022-P2-Q22", "2022-P2-Q24", "2022-P2-Q38", "2022-P2-Q40",
];

function point(doc, id) {
  return doc.points.find((p) => p.id === id);
}

test("APP_VERSION is 13.5.83 and the bank is 260 with 51 ids from 2022–2025", () => {
  assert.equal(APP_VERSION, "13.5.83");
  assert.equal(DSE_TEMPLATES.length, 260);
  assert.equal(DSE_TEMPLATES.filter((t) => t.year >= 2022 && t.year <= 2025).length, 51);
  assert.equal(searchDseTemplates({ year: "2022", paper: "P1" }).length, 3);
  assert.equal(searchDseTemplates({ year: "2022", paper: "P2" }).length, 10);
  assert.equal(searchDseTemplates({ year: "2023", paper: "P1" }).length, 4);
  assert.equal(searchDseTemplates({ year: "2023", paper: "P2" }).length, 9);
  assert.equal(searchDseTemplates({ year: "2024", paper: "P1" }).length, 3);
  assert.equal(searchDseTemplates({ year: "2024", paper: "P2" }).length, 10);
  assert.equal(searchDseTemplates({ year: "2025", paper: "P1" }).length, 3);
  assert.equal(searchDseTemplates({ year: "2025", paper: "P2" }).length, 9);
  assert.deepEqual(
    DSE_TEMPLATES.filter((t) => t.year >= 2022 && t.year <= 2025).map((t) => t.id),
    ADDED
  );
  const kept = findDseTemplate("2018-P2-Q41");
  assert.equal(kept.ops.find((op) => op.id === "A").x, 185);
  assert.equal(kept.ops.find((op) => op.id === "A").y, 385);
  const via = applyOps(null, [{ op: "insertTemplate", id: "2018-P2-Q41" }]);
  assert.equal(point(via, "A").x, 185);
  assert.equal(point(via, "A").y, 385);
});

test("packet coordinates for the 2022–2025 samples", () => {
  const q8 = findDseTemplate("2022-P1-Q8");
  assert.equal(q8.ops.find((op) => op.id === "E").x, 110);
  assert.equal(q8.ops.find((op) => op.id === "E").y, 310);
  assert.equal(q8.ops.find((op) => op.id === "A").x, 310);
  assert.equal(q8.ops.find((op) => op.id === "A").y, 215);
  const via8 = applyOps(null, [{ op: "insertTemplate", id: "2022-P1-Q8" }]);
  assert.equal(point(via8, "A").x, 310);
  assert.equal(point(via8, "A").y, 215);
  assert.equal(point(via8, "E").x, 110);

  const leaves = findDseTemplate("2022-P1-Q11").ops.find((op) => op.op === "addStemLeaf");
  assert.equal(leaves.x, 160);
  assert.equal(leaves.y, 115);
  assert.deepEqual(leaves.rows.map((row) => row.stem), ["1", "2", "3", "4"]);

  const dots = findDseTemplate("2022-P2-Q14").ops[0];
  assert.equal(dots.op, "addDotPattern");
  assert.equal(dots.x, 110);
  assert.equal(dots.y, 215);
  assert.deepEqual(dots.patterns.map((group) => group.length), [8, 16, 26]);

  const ratio = findDseTemplate("2022-P2-Q17");
  assert.equal(ratio.ops.find((op) => op.id === "P").x, 195);
  assert.equal(ratio.ops.find((op) => op.id === "P").y, 105);
  const m = ratio.ops.find((op) => op.id === "M");
  const n = ratio.ops.find((op) => op.id === "N");
  assert.equal(m.m, 5);
  assert.equal(m.n, 6);
  assert.equal(n.m, 3);
  assert.equal(n.n, 4);

  const p1 = findDseTemplate("2023-P1-Q8");
  assert.equal(p1.ops.find((op) => op.id === "A").x, 140);
  assert.equal(p1.ops.find((op) => op.id === "A").y, 105);
  assert.equal(p1.ops.find((op) => op.id === "C").x, 385);
  assert.equal(p1.ops.find((op) => op.id === "B").x, 610);
  assert.equal(p1.ops.find((op) => op.id === "B").y, 325);

  const y24 = findDseTemplate("2024-P1-Q8");
  assert.equal(y24.ops.find((op) => op.id === "A").x, 115);
  assert.equal(y24.ops.find((op) => op.id === "A").y, 305);
  assert.equal(y24.ops.find((op) => op.id === "B").x, 505);
  assert.equal(y24.ops.find((op) => op.id === "B").y, 305);
  assert.equal(y24.ops.find((op) => op.id === "C").x, 420);
  assert.equal(y24.ops.find((op) => op.id === "C").y, 125);
  const plot = findDseTemplate("2024-P2-Q34").ops.find((op) => op.op === "addCoordPlot");
  assert.equal(plot.ox, 235);
  assert.equal(plot.oy, 315);

  const stem = findDseTemplate("2025-P1-Q12a").ops.find((op) => op.op === "addStemLeaf");
  assert.equal(stem.x, 180);
  assert.equal(stem.y, 115);
  assert.deepEqual(stem.rows.map((row) => row.stem), ["4", "5", "6", "7", "8"]);
  const t = findDseTemplate("2025-P1-Q8");
  assert.equal(t.ops.find((op) => op.id === "T").x, 140);
  assert.equal(t.ops.find((op) => op.id === "T").y, 355);
  assert.equal(t.ops.find((op) => op.id === "S").x, 480);
  assert.equal(t.ops.find((op) => op.id === "S").y, 95);
  const bar = findDseTemplate("2025-P2-Q29").ops.find((op) => op.op === "addBarChart");
  assert.equal(bar.x, 160);
  assert.equal(bar.y, 305);
  assert.equal(bar.plotW, 340);
  assert.equal(bar.plotH, 175);
  assert.deepEqual(bar.values, [4, 8, 6, 2, 2]);
  assert.equal(bar.barPattern, "hatch");
});

test("all 260 templates insertTemplate and documentToSvg succeed", () => {
  assert.equal(DSE_TEMPLATES.length, 260);
  for (const tpl of DSE_TEMPLATES) {
    const direct = applyOps(null, tpl.ops);
    const via = applyOps(null, [{ op: "insertTemplate", id: tpl.id }]);
    const v = validateDiagram(via);
    assert.equal(v.ok, true, `${tpl.id} ${(v.errors || []).join("; ")}`);
    const svg = documentToSvg(via);
    assert.equal(svg.includes("<svg"), true, tpl.id);
    assert.equal(svg.includes("NaN"), false, tpl.id);
    assert.deepEqual(
      via.points.map((p) => [p.id, p.x, p.y]),
      direct.points.map((p) => [p.id, p.x, p.y]),
      tpl.id
    );
    assert.equal(via.segments.length, direct.segments.length, tpl.id);
  }
});

test("year pills include 2022–2025 and the help dialog stays free of a changelog", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const start = html.indexOf('id="dseYearPills"');
  const end = html.indexOf('id="dsePaperPills"', start);
  const years = [...html.slice(start, end).matchAll(/data-dse-year="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(years, ["ALL", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012"]);
  const helpStart = html.indexOf('id="shortcutsDialog"');
  const helpEnd = html.indexOf("</dialog>", helpStart);
  const help = html.slice(helpStart, helpEnd);
  assert.equal(help.includes("v13.5.83"), false);
  assert.equal(help.includes("更新說明"), false);
});
