/**
 * v13.5.77 — scope internal ids when a later insertTemplate would collide,
 * and accept a direct paste of ops JSON as Paste→PNG.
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
  isDirectDiagramPaste,
  remapTemplateOpsIds,
  validateDiagram,
} from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const FOUR = [
  { op: "insertTemplate", id: "2019-P1-Q8", dx: 0, dy: 0 },
  { op: "insertTemplate", id: "2019-P2-Q38", dx: 500, dy: -10 },
  { op: "insertTemplate", id: "2020-P1-Q19", dx: -20, dy: 360 },
  { op: "insertTemplate", id: "2020-P2-Q39", dx: 520, dy: 360 },
];

function point(doc, id) {
  return doc.points.find((p) => p.id === id);
}

test("APP_VERSION is 13.5.82", () => {
  assert.equal(APP_VERSION, "13.5.82");
});

test("one insertTemplate with no clash keeps v13.5.76 ids and coordinates", () => {
  assert.equal(DSE_TEMPLATES.length, 249);
  for (const id of ["2018-P2-Q41", "2019-P1-Q8", "2019-P2-Q38", "2020-P1-Q19", "2020-P2-Q39"]) {
    const via = applyOps(null, [{ op: "insertTemplate", id }]);
    const direct = applyOps(null, findDseTemplate(id).ops);
    assert.deepEqual(
      via.points.map((p) => [p.id, p.x, p.y]),
      direct.points.map((p) => [p.id, p.x, p.y]),
      id
    );
    assert.deepEqual(
      via.labels.map((l) => [l.text, l.pointId, l.ox, l.oy]),
      direct.labels.map((l) => [l.text, l.pointId, l.ox, l.oy]),
      id
    );
    assert.equal(via.segments.length, direct.segments.length, id);
  }
  const a = point(applyOps(null, [{ op: "insertTemplate", id: "2018-P2-Q41" }]), "A");
  assert.equal(a.x, 185);
  assert.equal(a.y, 385);
  const tri = applyOps(null, [{ op: "insertTemplate", id: "rightTri" }]);
  assert.deepEqual(
    tri.points.map((p) => [p.id, p.x, p.y]),
    [
      ["p_0001", -80, 60],
      ["p_0003", 80, 60],
      ["p_0005", -80, -80],
    ]
  );
});

test("four insertTemplate ops apply and export with scoped ids", () => {
  const doc = applyOps(null, FOUR);
  const v = validateDiagram(doc);
  assert.equal(v.ok, true, (v.errors || []).join("; "));
  const svg = documentToSvg(doc);
  assert.equal(svg.includes("<svg"), true);
  assert.equal(svg.includes("NaN"), false);

  assert.equal(point(doc, "p_0001").x, 280);
  assert.equal(point(doc, "p_0001").y, 195);
  const deg = doc.texts.find((t) => t.text === "144°");
  assert.equal(deg.x, 244);
  assert.equal(deg.y, 186);

  assert.equal(point(doc, "O").x, 710);
  assert.equal(point(doc, "O").y, 325);
  assert.equal(point(doc, "R").x, 930);
  assert.equal(point(doc, "R").y, 325);
  assert.equal(point(doc, "R__t1").x, 475);
  assert.equal(point(doc, "R__t1").y, 685);
  assert.equal(doc.labels.find((l) => l.pointId === "R__t1").text, "R");
  assert.equal(doc.labels.find((l) => l.pointId === "A").text, "A");
  assert.equal(doc.labels.find((l) => l.pointId === "A__t1").text, "A");
  assert.equal(doc.labels.find((l) => l.pointId === "C__t1").text, "C");
  assert.ok(doc.circles.some((c) => c.id === "c1"));
  assert.ok(doc.circles.some((c) => c.id === "c2"));
  assert.equal(doc.circles.some((c) => c.id === "c"), false);
});

test("a second copy renames only collisions and remove still drops that copy's circle", () => {
  const doc = applyOps(null, [
    { op: "insertTemplate", id: "2019-P2-Q38" },
    { op: "insertTemplate", id: "2019-P2-Q38", dx: 40, dy: 20 },
  ]);
  assert.equal(point(doc, "O").x, 210);
  assert.equal(point(doc, "O").y, 335);
  assert.equal(point(doc, "O__t1").x, 250);
  assert.equal(point(doc, "O__t1").y, 355);
  assert.equal(point(doc, "R__t1").x, 470);
  assert.equal(point(doc, "R__t1").y, 355);
  for (const letter of ["O", "A", "B", "C", "D"]) {
    assert.equal(doc.labels.find((l) => l.pointId === letter).text, letter);
    assert.equal(doc.labels.find((l) => l.pointId === letter + "__t1").text, letter);
  }
  assert.equal(doc.circles.length, 0);
});

test("idPrefix renames every internal id; a taken prefix falls back to oldId__tN", () => {
  const once = applyOps(null, [{ op: "insertTemplate", id: "2019-P2-Q38", idPrefix: "q" }]);
  assert.equal(point(once, "q_O").x, 210);
  assert.equal(point(once, "q_O").y, 335);
  assert.equal(once.labels.find((l) => l.pointId === "q_O").text, "O");
  assert.equal(point(once, "O"), undefined);

  const twice = applyOps(null, [
    { op: "insertTemplate", id: "2019-P2-Q38", idPrefix: "q" },
    { op: "insertTemplate", id: "2019-P2-Q38", idPrefix: "q", dx: 15, dy: -5 },
  ]);
  assert.equal(point(twice, "O__t2").x, 225);
  assert.equal(point(twice, "O__t2").y, 330);
  assert.equal(point(twice, "R__t3").x, 445);
  assert.equal(point(twice, "A__t5").x, 445);
  assert.equal(point(twice, "A__t5").y, 330);
  assert.equal(twice.labels.find((l) => l.pointId === "O__t2").text, "O");
  assert.equal(twice.circles.length, 0);

  const locked = remapTemplateOpsIds(
    [{ op: "addPoint", id: "A", x: 1, y: 2, label: true }, { op: "remove", type: "point", id: "A" }],
    new Set(["A"]),
    ""
  );
  assert.equal(locked[0].label, "A");
  assert.equal(locked[0].id, "A__t1");
  assert.equal(locked[0].x, 1);
  assert.equal(locked[0].y, 2);
  assert.equal(locked[1].id, "A__t1");

  const fallback = remapTemplateOpsIds(
    [{ op: "addPoint", id: "A", x: 3, y: 4, label: true }],
    new Set(["q_A"]),
    "q"
  );
  assert.equal(fallback[0].id, "A__t2");
  assert.equal(fallback[0].label, "A");

  const same = [{ op: "addPoint", id: "A", x: 185, y: 385, label: "A" }];
  const untouched = remapTemplateOpsIds(same, new Set(), "");
  assert.deepEqual(untouched, same);
  assert.equal(same[0].id, "A");
});

test("a second ellipse template rewrites rxId and ryId with the centre", () => {
  const doc = applyOps(null, [
    { op: "insertTemplate", id: "2015-P2-Q16" },
    { op: "insertTemplate", id: "2014-P1-Q14", dx: 400 },
  ]);
  assert.equal(validateDiagram(doc).ok, true);
  assert.ok(doc.ellipses.length >= 2);
  for (const ellipse of doc.ellipses) {
    assert.ok(point(doc, ellipse.centerId), ellipse.centerId);
    assert.ok(point(doc, ellipse.rxId), ellipse.rxId);
    assert.ok(point(doc, ellipse.ryId), ellipse.ryId);
  }
  assert.ok(doc.ellipses.some((e) => e.centerId === "O1" && e.rxId === "R1" && e.ryId === "Ry1"));
  assert.ok(doc.ellipses.some((e) => e.centerId === "O1__t1" && e.rxId === "R1__t1" && e.ryId === "Ry1__t1"));
});

test("direct paste accepts ops JSON and ignores other clipboard text", () => {
  const ops = '[{ "op": "insertTemplate", "id": "2019-P1-Q8", "dx": 0, "dy": 0 }]';
  assert.equal(isDirectDiagramPaste(ops), true);
  assert.equal(isDirectDiagramPaste('{ "ops": [{ "op": "addPoint", "id": "A", "x": 1, "y": 2 }] }'), true);
  assert.equal(isDirectDiagramPaste("```json\n" + ops + "\n```"), true);
  assert.equal(isDirectDiagramPaste('{"points":[]}'), false);
  assert.equal(isDirectDiagramPaste("hello"), false);
  assert.equal(isDirectDiagramPaste("{"), false);
  assert.equal(isDirectDiagramPaste('{"op":'), false);

  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const mod = readFileSync(resolve(root, "src/diagram/template-scope.mjs"), "utf8");
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const appFn = app.slice(
    app.indexOf("function isDirectDiagramPaste"),
    app.indexOf("/** Strip optional markdown fences")
  );
  const modFn = mod.slice(mod.indexOf("function isDirectDiagramPaste"));
  assert.equal(norm(appFn), norm(modFn));
  assert.match(app, /window\.addEventListener\("paste"/);
  assert.match(app, /if \(e\.shiftKey\) return;/);
  assert.match(app, /tag === "INPUT" \|\| tag === "TEXTAREA"/);
  assert.match(app, /getData\("text\/plain"\)/);
  assert.match(app, /pastePngDirectOnPaste/);
  assert.match(app, /directOnPaste: true/);
  assert.match(app, /directOnPaste: readDenied/);
  assert.match(app, /commitJsonTextToWhitePng\(text\)/);
  assert.match(app, /commitJsonTextToWhitePng\(raw\)/);
  assert.match(app, /e\.shiftKey && e\.key\.toLowerCase\(\) === "v"/);
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const dialog = html.slice(html.indexOf('id="shortcutsDialog"'), html.indexOf("</dialog>", html.indexOf('id="shortcutsDialog"')));
  assert.equal(dialog.includes("v13.5.77"), false);
  assert.equal(dialog.includes("更新說明"), false);
});
