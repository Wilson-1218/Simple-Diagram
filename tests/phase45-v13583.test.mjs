/**
 * v13.5.83 — verified 2026 HKDSE figure templates (11 new, 260 total).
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

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ADDED = [
  "2026-P1-Q8", "2026-P1-Q10", "2026-P1-Q17",
  "2026-P2-Q14", "2026-P2-Q18", "2026-P2-Q20", "2026-P2-Q22",
  "2026-P2-Q25", "2026-P2-Q38", "2026-P2-Q39", "2026-P2-Q40",
];

function point(doc, id) {
  return doc.points.find((p) => p.id === id);
}

function op(id, pointId) {
  return findDseTemplate(id).ops.find((item) => item.id === pointId);
}

test("APP_VERSION is 13.5.86 and the bank is 260 with 11 new 2026 ids", () => {
  assert.equal(APP_VERSION, "13.5.86");
  assert.equal(DSE_TEMPLATES.length, 260);
  assert.equal(DSE_TEMPLATES.filter((t) => t.year <= 2025).length, 249);
  assert.equal(searchDseTemplates({ year: "2026", paper: "P1" }).length, 3);
  assert.equal(searchDseTemplates({ year: "2026", paper: "P2" }).length, 8);
  assert.deepEqual(
    DSE_TEMPLATES.filter((t) => t.year === 2026).map((t) => t.id),
    ADDED
  );
  assert.equal(DSE_TEMPLATES[0].id, "2026-P1-Q8");
  assert.equal(DSE_TEMPLATES[11].id, "2025-P1-Q8");
  assert.equal(dseRowLabel(findDseTemplate("2026-P1-Q8")), "2026 P1 Q8");
  const kept = findDseTemplate("2018-P2-Q41");
  assert.equal(kept.ops.find((item) => item.id === "A").x, 185);
  assert.equal(kept.ops.find((item) => item.id === "A").y, 385);
  const via = applyOps(null, [{ op: "insertTemplate", id: "2018-P2-Q41" }]);
  assert.equal(point(via, "A").x, 185);
  assert.equal(point(via, "A").y, 385);
});

test("packet coordinates and sections for the 2026 templates", () => {
  const q8 = findDseTemplate("2026-P1-Q8");
  assert.equal(q8.section, "A");
  assert.equal(op("2026-P1-Q8", "C").x, 140);
  assert.equal(op("2026-P1-Q8", "C").y, 315);
  assert.equal(op("2026-P1-Q8", "B").x, 350);
  assert.equal(op("2026-P1-Q8", "B").y, 315);
  assert.equal(op("2026-P1-Q8", "E").x, 455);
  assert.equal(op("2026-P1-Q8", "E").y, 315);
  assert.equal(op("2026-P1-Q8", "A").x, 220);
  assert.equal(op("2026-P1-Q8", "A").y, 105);
  assert.equal(op("2026-P1-Q8", "F").x, 377);
  assert.equal(op("2026-P1-Q8", "F").y, 189);
  const via8 = applyOps(null, [{ op: "insertTemplate", id: "2026-P1-Q8" }]);
  assert.equal(point(via8, "A").x, 220);
  assert.equal(point(via8, "A").y, 105);
  assert.equal(point(via8, "C").x, 140);
  assert.ok(Number.isFinite(point(via8, "D").x));
  assert.ok(Number.isFinite(point(via8, "D").y));

  const leaves = findDseTemplate("2026-P1-Q10").ops.find((item) => item.op === "addStemLeaf");
  assert.equal(findDseTemplate("2026-P1-Q10").section, "A");
  assert.equal(leaves.x, 160);
  assert.equal(leaves.y, 115);
  assert.deepEqual(leaves.rows.map((row) => row.stem), ["2", "3", "4", "5"]);
  assert.deepEqual(leaves.rows[0].leaves, ["5", "6", "9"]);
  assert.deepEqual(leaves.rows[3].leaves, ["w"]);

  const q17 = findDseTemplate("2026-P1-Q17");
  assert.equal(q17.section, "B");
  assert.equal(op("2026-P1-Q17", "D").x, 345);
  assert.equal(op("2026-P1-Q17", "D").y, 100);
  assert.equal(op("2026-P1-Q17", "V").x, 232);
  assert.equal(op("2026-P1-Q17", "V").y, 265);
  assert.equal(op("2026-P1-Q17", "A").x, 402);
  assert.equal(op("2026-P1-Q17", "A").y, 322);
  assert.equal(q17.ops.find((item) => item.a === "G1" && item.b === "G2").style, "dashdot");

  const plot = findDseTemplate("2026-P2-Q14").ops.find((item) => item.op === "addCoordPlot");
  assert.equal(findDseTemplate("2026-P2-Q14").section, "A");
  assert.equal(plot.ox, 180);
  assert.equal(plot.oy, 305);
  assert.equal(plot.unitPx, 50);
  assert.equal(plot.curves[0].params.m, -0.68);
  assert.equal(plot.curves[0].params.c, 2.448);
  assert.equal(plot.curves[1].params.m, -0.42);
  assert.equal(plot.curves[1].params.c, 1.512);
  const blanks = findDseTemplate("2026-P2-Q14").ops.filter((item) => item.op === "addText");
  assert.deepEqual(blanks.map((item) => item.text), ["$L_1$", "$L_2$"]);

  const q18 = findDseTemplate("2026-P2-Q18");
  assert.equal(q18.section, "A");
  assert.equal(op("2026-P2-Q18", "A").x, 225);
  assert.equal(op("2026-P2-Q18", "A").y, 105);
  assert.equal(op("2026-P2-Q18", "F").x, 369);
  assert.equal(op("2026-P2-Q18", "F").y, 195);
  assert.equal(op("2026-P2-Q18", "E").m, 2);
  assert.equal(op("2026-P2-Q18", "E").n, 3);

  const q20 = findDseTemplate("2026-P2-Q20");
  assert.equal(q20.section, "A");
  assert.equal(op("2026-P2-Q20", "D").x, 150);
  assert.equal(op("2026-P2-Q20", "D").y, 335);
  assert.equal(op("2026-P2-Q20", "C").y, 275);
  assert.equal(op("2026-P2-Q20", "B").y, 275);
  assert.equal(op("2026-P2-Q20", "F").x, 470);
  assert.equal(op("2026-P2-Q20", "F").y, 95);
  assert.equal(op("2026-P2-Q20", "E").m, 1);
  assert.equal(op("2026-P2-Q20", "E").n, 3);
  const via20 = applyOps(null, [{ op: "insertTemplate", id: "2026-P2-Q20" }]);
  const d20 = point(via20, "D");
  const c20 = point(via20, "C");
  const b20 = point(via20, "B");
  const e20 = point(via20, "E");
  const f20 = point(via20, "F");
  assert.equal(b20.y - f20.y, 3 * (d20.y - c20.y));
  // D, E, F must be strictly collinear (cross product = 0)
  const cross20 = (e20.x - d20.x) * (f20.y - d20.y) - (e20.y - d20.y) * (f20.x - d20.x);
  assert.equal(cross20, 0);

  assert.equal(findDseTemplate("2026-P2-Q22").section, "A");
  assert.equal(op("2026-P2-Q22", "TL").x, 170);
  assert.equal(op("2026-P2-Q22", "TL").y, 110);
  assert.equal(op("2026-P2-Q22", "BL").x, 170);
  assert.equal(op("2026-P2-Q22", "BL").y, 345);
  const arcs = findDseTemplate("2026-P2-Q22").ops.filter((item) => item.op === "addAngleArc");
  assert.deepEqual(arcs.map((item) => item.text), ["", "", ""]);

  assert.equal(findDseTemplate("2026-P2-Q25").section, "A");
  assert.equal(op("2026-P2-Q25", "O").x, 310);
  assert.equal(op("2026-P2-Q25", "O").y, 235);
  assert.equal(findDseTemplate("2026-P2-Q25").ops.find((item) => item.id === "S").deg, -172);

  const q38 = findDseTemplate("2026-P2-Q38");
  assert.equal(q38.section, "B");
  assert.equal(op("2026-P2-Q38", "O").x, 260);
  assert.equal(op("2026-P2-Q38", "O").y, 235);
  assert.equal(op("2026-P2-Q38", "O").hidden, true);
  assert.equal(q38.ops.find((item) => item.op === "addTangent").touchId, "C");

  const q39 = findDseTemplate("2026-P2-Q39");
  assert.equal(q39.section, "B");
  assert.equal(op("2026-P2-Q39", "T").x, 150);
  assert.equal(op("2026-P2-Q39", "T").y, 115);
  assert.equal(op("2026-P2-Q39", "U").x, 470);
  assert.equal(op("2026-P2-Q39", "U").y, 145);

  const q40 = findDseTemplate("2026-P2-Q40");
  assert.equal(q40.section, "B");
  assert.equal(op("2026-P2-Q40", "C").x, 180);
  assert.equal(op("2026-P2-Q40", "C").y, 115);
  assert.equal(op("2026-P2-Q40", "B").x, 415);
  assert.equal(op("2026-P2-Q40", "B").y, 95);
  assert.equal(op("2026-P2-Q40", "E").x, 320);
  assert.equal(op("2026-P2-Q40", "E").y, 338);
  assert.equal(q40.ops.find((item) => item.a === "D" && item.b === "F").style, "dashed");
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

test("year pills include 2026 and the help dialog stays free of a changelog", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const start = html.indexOf('id="dseYearPills"');
  const end = html.indexOf('id="dsePaperPills"', start);
  const years = [...html.slice(start, end).matchAll(/data-dse-year="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(years[0], "ALL");
  assert.equal(years[1], "2026");
  assert.equal(years.at(-1), "2012");
  const helpStart = html.indexOf('id="shortcutsDialog"');
  const helpEnd = html.indexOf("</dialog>", helpStart);
  const help = html.slice(helpStart, helpEnd);
  assert.equal(help.includes("v13.5.85"), false);
  assert.equal(help.includes("更新說明"), false);
  assert.equal(help.includes("whats_new"), false);

  const guide = readFileSync(resolve(root, "ai.html"), "utf8");
  assert.match(guide, /<title>Simple Diagram · AI JSON Guide \(v13\.5\.85\)<\/title>/);
  assert.match(guide, /<h1>Simple Diagram · AI JSON Guide \(v13\.5\.85\)<\/h1>/);
  const sectionStart = guide.indexOf('id="s11"');
  const sectionEnd = guide.indexOf('id="s12"', sectionStart);
  const section = guide.slice(sectionStart, sectionEnd);
  assert.match(section, /2012–2026 DSE 題號（260 題）/);
});
