/**
 * v13.5.70 — DSE template library, search, insertTemplate ids, math tick/arc text.
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  APP_VERSION,
  applyOps,
  documentToSvg,
  validateDiagram,
  DSE_TEMPLATES,
  findDseTemplate,
  normalizeDseId,
  searchDseTemplates,
} from "../src/diagram/index.mjs";
import { parseDseSource } from "../scripts/build-dse-templates.mjs";

test("APP_VERSION is 13.5.86", () => {
  assert.equal(APP_VERSION, "13.5.86");
});

test("DSE library counts and packet ids", () => {
  assert.equal(DSE_TEMPLATES.length, 260);
  const count = (year, paper) =>
    DSE_TEMPLATES.filter((t) => t.year === year && t.paper === paper).length;
  assert.equal(count(2020, "P1"), 4);
  assert.equal(count(2020, "P2"), 14);
  assert.equal(count(2019, "P1"), 5);
  assert.equal(count(2019, "P2"), 12);
  assert.equal(count(2018, "P1"), 5);
  assert.equal(count(2018, "P2"), 17);
  assert.equal(count(2017, "P1"), 4);
  assert.equal(count(2017, "P2"), 17);
  assert.equal(count(2016, "P1"), 3);
  assert.equal(count(2016, "P2"), 16);
  assert.equal(count(2015, "P1"), 4);
  assert.equal(count(2015, "P2"), 14);
  assert.equal(count(2014, "P1"), 9);
  assert.equal(count(2014, "P2"), 14);
  assert.equal(count(2013, "P1"), 7);
  assert.equal(count(2013, "P2"), 14);
  assert.equal(count(2012, "P1"), 7);
  assert.equal(count(2012, "P2"), 18);
  const q41 = findDseTemplate("2018-P2-Q41");
  assert.equal(q41.q, "Q41");
  assert.equal(q41.section, "B");
  assert.equal(q41.title, "長方體 ABCDEFGH 與後側鉛垂棱分點 X (12 cm, 8 cm)");
  assert.equal(q41.ops.find((o) => o.id === "A").x, 185);
  assert.equal(q41.ops.find((o) => o.id === "A").y, 385);
  assert.equal(findDseTemplate("2018-P1-Q17a").q, "Q17a");
  assert.equal(findDseTemplate("2018-P1-Q17b").section, "B");
  assert.equal(findDseTemplate("2018-P2-Q6").section, "A");
});

test("normalizeDseId and findDseTemplate ignore case, dse prefix, and underscores", () => {
  assert.equal(normalizeDseId("dse-2018-p2-q41"), "2018-P2-Q41");
  assert.equal(normalizeDseId("2017_P1_Q19"), "2017-P1-Q19");
  assert.equal(normalizeDseId("  DSE 2018 p2 q41 "), "2018-P2-Q41");
  assert.equal(findDseTemplate("dse-2018-p2-q41").id, "2018-P2-Q41");
  assert.equal(findDseTemplate("2017_P1_Q19").id, "2017-P1-Q19");
  assert.equal(findDseTemplate("no-such-question"), null);
});

test("searchDseTemplates measured hits", () => {
  assert.equal(searchDseTemplates({}).length, 260);
  assert.equal(searchDseTemplates({ query: "   " }).length, 260);
  assert.deepEqual(
    searchDseTemplates({ query: "18 p2 41" }).map((t) => t.id),
    ["2018-P2-Q41"]
  );
  assert.deepEqual(
    searchDseTemplates({ query: "2017 p1 q19" }).map((t) => t.id),
    ["2017-P1-Q19"]
  );
  assert.deepEqual(
    searchDseTemplates({ query: "q33" }).map((t) => t.id),
    ["2020-P2-Q33", "2018-P2-Q33", "2017-P2-Q33"]
  );
  const hits = {
    圓: 48,
    切線: 15,
    扇形: 4,
    盒鬚圖: 11,
    幹葉圖: 16,
    棒形圖: 8,
    點陣: 9,
    立體: 3,
    可行區域: 4,
    log: 8,
    circle: 47,
    box: 12,
    prism: 1,
  };
  for (const [query, n] of Object.entries(hits)) {
    assert.equal(searchDseTemplates({ query }).length, n, query);
  }
  assert.equal(searchDseTemplates({ query: "zzzz-no-hit" }).length, 0);
  assert.equal(searchDseTemplates({ year: "2018", paper: "P1" }).length, 5);
  assert.equal(searchDseTemplates({ year: "2012", paper: "p1" }).length, 7);
  assert.equal(searchDseTemplates({ query: "41", year: "2018", paper: "P2" }).length, 1);
});

test("every DSE template applyOps and documentToSvg succeed", () => {
  for (const tpl of DSE_TEMPLATES) {
    const doc = applyOps(null, tpl.ops);
    const v = validateDiagram(doc);
    assert.equal(v.ok, true, `${tpl.id} ${(v.errors || []).join("; ")}`);
    const svg = documentToSvg(doc);
    assert.equal(typeof svg, "string");
    assert.ok(svg.includes("<svg"), tpl.id);
  }
});

test("insertTemplate expands a DSE id; omitted dx/dy keeps coordinates", () => {
  const rawOps = findDseTemplate("2018-P2-Q41").ops;
  const raw = applyOps(null, rawOps);
  const via = applyOps(null, [{ op: "insertTemplate", id: "2018-P2-Q41" }]);
  const viaAlias = applyOps(null, [{ op: "addTemplate", id: "DSE-2018-P2-Q41" }]);
  const point = (doc, id) => doc.points.find((p) => p.id === id);
  const text = (doc, value) => doc.texts.find((t) => t.text === value);
  for (const doc of [via, viaAlias]) {
    assert.equal(point(doc, "A").x, point(raw, "A").x);
    assert.equal(point(doc, "A").y, point(raw, "A").y);
    assert.equal(point(doc, "X").x, point(raw, "X").x);
    assert.equal(point(doc, "X").y, point(raw, "X").y);
    assert.equal(text(doc, "12 cm").x, text(raw, "12 cm").x);
    assert.equal(text(doc, "12 cm").y, text(raw, "12 cm").y);
    assert.equal(text(doc, "8 cm").x, text(raw, "8 cm").x);
    assert.equal(doc.segments.length, raw.segments.length);
  }
  const label = via.labels.find((l) => l.pointId === "A");
  assert.equal(label.ox, -10);
  assert.equal(label.oy, 10);
});

test("insertTemplate dx/dy shifts world points, text, charts, not label offsets", () => {
  const moved = applyOps(null, [
    { op: "insertTemplate", id: "2018-p2-q41", dx: 10, dy: -5 },
  ]);
  const a = moved.points.find((p) => p.id === "A");
  assert.equal(a.x, 195);
  assert.equal(a.y, 380);
  const cm = moved.texts.find((t) => t.text === "12 cm");
  assert.equal(cm.x, 285);
  assert.equal(cm.y, 397);
  const lab = moved.labels.find((l) => l.pointId === "A");
  assert.equal(lab.ox, -10);
  assert.equal(lab.oy, 10);

  const box = applyOps(null, [{ op: "insertTemplate", id: "2018-P1-Q10", dx: 12, dy: 3 }]);
  const bw = box.boxWhiskers[0];
  assert.equal(bw.y, 198);
  assert.equal(bw.min, 177);
  assert.equal(bw.axisY, 238);
  assert.equal(bw.ticks[0].pos, 177);

  const plot = applyOps(null, [{ op: "insertTemplate", id: "2018-P2-Q6", dx: -8, dy: 4 }]);
  assert.equal(plot.coordPlots[0].ox, 322);
  assert.equal(plot.coordPlots[0].oy, 249);
});

test("plain angle text stays one italic glyph; $theta$ renders without a dollar", () => {
  const plain = documentToSvg(
    applyOps(null, [
      { op: "addPoint", id: "O", x: 0, y: 0 },
      { op: "addPoint", id: "A", x: 80, y: 0 },
      { op: "addPoint", id: "B", x: 0, y: 80 },
      { op: "addAngleArc", vertex: "O", arm1: "A", arm2: "B", text: "x" },
    ])
  );
  assert.match(plain, /font-style="italic"[^>]*>x<\/text>/);
  assert.equal(plain.includes("<tspan"), false);
  assert.equal(plain.includes("$"), false);

  const math = documentToSvg(
    applyOps(null, [
      { op: "addPoint", id: "O", x: 0, y: 0 },
      { op: "addPoint", id: "A", x: 80, y: 0 },
      { op: "addPoint", id: "B", x: 0, y: 80 },
      { op: "addAngleArc", vertex: "O", arm1: "A", arm2: "B", text: "$\\theta$" },
    ])
  );
  assert.ok(math.includes("θ"), math);
  assert.equal(math.includes("$"), false);
  assert.equal(math.includes("\\theta"), false);
});

test("box-whisker tick label $a$ uses math text; a plain tick stays italic", () => {
  const svg = documentToSvg(
    applyOps(null, [
      {
        op: "addBoxWhisker",
        y: 100,
        min: 10,
        q1: 30,
        median: 50,
        q3: 70,
        max: 90,
        ticks: [
          { pos: 10, label: "19" },
          { pos: 90, label: "$a$" },
        ],
      },
    ])
  );
  assert.match(svg, /font-style="italic"[^>]*>19<\/text>/);
  assert.ok(svg.includes(">a</tspan>") || svg.includes(">a</text>"));
  assert.equal(svg.includes("$"), false);
});

test("build-dse-templates parses ### Q headings and markdown escapes", () => {
  const src = [
    "## **Q3 — 圓與切線 \\[V1 定稿\\]**",
    "",
    "\\[",
    '  { "op": "addPoint", "id": "A", "x": 10, "y": \\-2, "label": "A_1" },',
    '  { "op": "addText", "x": 4, "y": 5, "text": "y \\= a \\+ b" }',
    "\\]",
    "",
  ].join("\n");
  const { templates, problems } = parseDseSource(src, {
    filename: "2014 DSE Math CP Paper 1",
    year: 2014,
    paper: "P1",
  });
  assert.deepEqual(problems, []);
  assert.equal(templates.length, 1);
  assert.equal(templates[0].id, "2014-P1-Q3");
  assert.equal(templates[0].section, "A");
  assert.equal(templates[0].title, "圓與切線");
  assert.equal(templates[0].ops[0].y, -2);
  assert.equal(templates[0].ops[0].label, "A_1");
  assert.equal(templates[0].ops[1].text, "y = a + b");
});

test("insertTemplate still builds rightTri", () => {
  const doc = applyOps(null, [{ op: "insertTemplate", id: "rightTri" }]);
  assert.ok(doc.points.length >= 3);
  assert.equal(findDseTemplate("rightTri"), null);
});

test("2012-P2-Q41 places B at the exact intersection of semicircle PBQ and circle ABC", () => {
  const doc = applyOps(null, [{ op: "insertTemplate", id: "2012-P2-Q41" }]);
  const v = validateDiagram(doc);
  assert.equal(v.ok, true, (v.errors || []).join("; "));
  // Helper circle cSemi must be removed after constructing B
  assert.deepEqual(
    doc.circles.map((c) => c.id),
    ["cTop"]
  );
  const pt = (id) => doc.points.find((p) => p.id === id);
  const dist = (u, w) => Math.hypot(u.x - w.x, u.y - w.y);
  const [P, Q, O, K, B, C, A] = ["P", "Q", "O", "K", "B", "C", "A"].map(pt);

  // Semicircle PBQ: OP = OB = OQ = 135
  assert.ok(Math.abs(dist(O, P) - 135) < 1e-9);
  assert.ok(Math.abs(dist(O, Q) - 135) < 1e-9);
  assert.ok(Math.abs(dist(O, B) - dist(O, P)) < 1e-9);

  // Circle ABC tangent to PQ at O: KO = KB = KC = KA = 166
  assert.equal(K.x, O.x);
  assert.ok(Math.abs(dist(K, O) - 166) < 1e-9);
  assert.ok(Math.abs(dist(K, B) - 166) < 1e-9);
  assert.ok(Math.abs(dist(K, C) - 166) < 1e-9);
  assert.ok(Math.abs(dist(K, A) - 166) < 1e-9);

  // Angles match stem: ∠BPQ ≈ 12°, ∠BOQ ≈ 24°, ∠BAC ≈ 36°
  const angleBOQ = (Math.atan2(O.y - B.y, B.x - O.x) * 180) / Math.PI;
  const angleBPQ = (Math.atan2(P.y - B.y, B.x - P.x) * 180) / Math.PI;
  const angleBAC =
    (Math.acos(
      ((C.x - A.x) * (B.x - A.x) + (C.y - A.y) * (B.y - A.y)) / (dist(A, C) * dist(A, B))
    ) *
      180) /
    Math.PI;
  assert.ok(Math.abs(angleBPQ - 12) < 0.05, `angleBPQ=${angleBPQ}`);
  assert.ok(Math.abs(angleBOQ - 24) < 0.05, `angleBOQ=${angleBOQ}`);
  assert.ok(Math.abs(angleBAC - 36) < 0.05, `angleBAC=${angleBAC}`);

  // C lies strictly on segment PB
  const cross = (C.x - P.x) * (B.y - P.y) - (C.y - P.y) * (B.x - P.x);
  assert.ok(Math.abs(cross) < 1e-6, `cross=${cross}`);
  assert.ok(C.x > P.x && C.x < B.x);

  // Scoped second insertion also succeeds and removes its own cSemi
  const twice = applyOps(doc, [{ op: "insertTemplate", id: "2012-P2-Q41", dx: 400 }]);
  assert.equal(validateDiagram(twice).ok, true);
  assert.equal(twice.circles.length, 2);
});

