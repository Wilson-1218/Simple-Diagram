/**
 * v13.5.80 — tickGridTop follows insertTemplate, restored $...$ labels,
 * adaptive PNG raster size from the SVG viewBox.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  DSE_TEMPLATES,
  MAX_PNG_AREA,
  MAX_PNG_DIM,
  applyOps,
  boxWhiskerParts,
  documentToSvg,
  findDseTemplate,
  pngRasterPixels,
} from "../src/diagram/index.mjs";
import { translateDseOp } from "../src/diagram/ops.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function textBodies(svg) {
  const out = [];
  const tspan = /<tspan\b[^>]*>([^<]*)<\/tspan>/g;
  const plain = /<text\b[^>]*>([^<]+)<\/text>/g;
  let m;
  while ((m = tspan.exec(svg))) out.push(m[1]);
  while ((m = plain.exec(svg))) out.push(m[1]);
  return out;
}

function blankText(value) {
  return value == null || String(value).trim() === "";
}

test("APP_VERSION is 13.5.83", () => {
  assert.equal(APP_VERSION, "13.5.83");
  assert.equal(DSE_TEMPLATES.length, 260);
  assert.equal(MAX_PNG_DIM, 4096);
  assert.equal(MAX_PNG_AREA, 12_000_000);
});

test("insertTemplate dy 800 moves 2021-P2-Q29 tickGridTop to 930", () => {
  const shifted = applyOps(null, [
    { op: "insertTemplate", id: "2021-P2-Q29", dx: 0, dy: 800 },
  ]);
  const bw = shifted.boxWhiskers[0];
  assert.equal(bw.tickGridTop, 930);
  assert.equal(bw.y, 1010);
  assert.equal(bw.axisY, 1075);
  assert.equal(bw.min, 146);
  const grids = boxWhiskerParts(bw).tickGrids;
  assert.equal(grids.length, 13);
  assert.ok(grids.every((line) => line.y1 === 930 && line.y2 === 1075));

  const stayed = applyOps(null, [{ op: "insertTemplate", id: "2021-P2-Q29" }]);
  assert.equal(stayed.boxWhiskers[0].tickGridTop, 130);
  assert.equal(stayed.boxWhiskers[0].y, 210);
  assert.equal(stayed.boxWhiskers[0].axisY, 275);

  const dxOnly = applyOps(null, [
    { op: "insertTemplate", id: "2021-P2-Q29", dx: 40, dy: 0 },
  ]);
  assert.equal(dxOnly.boxWhiskers[0].tickGridTop, 130);
  assert.equal(dxOnly.boxWhiskers[0].min, 186);
});

test("vertical tickGridTop and tickGridBottom follow dx, horizontal follow dy", () => {
  const vertical = translateDseOp(
    {
      op: "addBoxWhisker",
      orientation: "v",
      x: 80,
      tickGridTop: 40,
      tickGridBottom: 20,
      min: 1,
      q1: 2,
      median: 3,
      q3: 4,
      max: 5,
    },
    15,
    800
  );
  assert.equal(vertical.tickGridTop, 55);
  assert.equal(vertical.tickGridBottom, 35);

  const alias = translateDseOp(
    {
      op: "addBoxPlot",
      orientation: "vertical",
      x: 80,
      tickGridTop: 40,
      min: 1,
      q1: 2,
      median: 3,
      q3: 4,
      max: 5,
    },
    15,
    800
  );
  assert.equal(alias.tickGridTop, 55);

  const horizontal = translateDseOp(
    {
      op: "addBoxWhisker",
      y: 210,
      tickGridTop: 130,
      tickGridBottom: 200,
      min: 1,
      q1: 2,
      median: 3,
      q3: 4,
      max: 5,
    },
    15,
    800
  );
  assert.equal(horizontal.tickGridTop, 930);
  assert.equal(horizontal.tickGridBottom, 1000);
  assert.equal(horizontal.y, 1010);

  const textTop = translateDseOp(
    {
      op: "addBoxWhisker",
      y: 210,
      tickGridTop: "130",
      min: 1,
      q1: 2,
      median: 3,
      q3: 4,
      max: 5,
    },
    0,
    800
  );
  assert.equal(textTop.tickGridTop, "130");
});

test("restored math labels render L, a, and k text nodes", () => {
  const q8 = findDseTemplate("2020-P2-Q8");
  assert.equal(q8.ops.find((op) => op.x === 376 && op.y === 138).text, "$L_1$");
  assert.equal(q8.ops.find((op) => op.x === 156 && op.y === 188).text, "$L_2$");
  const q8svg = documentToSvg(applyOps(null, q8.ops), { scale: 2 });
  assert.ok(textBodies(q8svg).includes("L"));

  const q33 = findDseTemplate("2020-P2-Q33");
  assert.equal(q33.ops.find((op) => op.x === 140 && op.y === 124).text, "$y=a^x$");
  assert.equal(q33.ops.find((op) => op.x === 420 && op.y === 124).text, "$y=b^x$");
  const q33svg = documentToSvg(applyOps(null, q33.ops), { scale: 2 });
  assert.ok(textBodies(q33svg).includes("a"));

  const q9 = findDseTemplate("2021-P1-Q9");
  assert.equal(q9.ops.find((op) => op.x === 261 && op.y === 122).text, "$k$");
  const q9svg = documentToSvg(applyOps(null, q9.ops), { scale: 2 });
  assert.ok(textBodies(q9svg).includes("k"));
  assert.ok(textBodies(q9svg).includes("12"));

  const moved = applyOps(null, [
    { op: "insertTemplate", id: "2020-P2-Q8", dx: 20, dy: -5 },
  ]);
  const l1 = moved.texts.find((tx) => tx.text === "$L_1$");
  assert.equal(l1.x, 396);
  assert.equal(l1.y, 133);
});

test("260 templates have no blank addText, addLabel, or present angle text", () => {
  const named = {
    "2019-P2-Q22": ["$\\alpha$", "$\\beta$"],
    "2019-P2-Q23": ["$L$"],
    "2020-P2-Q19": ["$u$", "$v$", "$w$"],
    "2020-P2-Q34": ["$x^3$", "$\\sqrt{y}$"],
    "2021-P2-Q24": ["$\\theta$", "$\\phi$"],
    "2021-P2-Q34": ["$\\log_5 x$", "$\\log_5 y$"],
    "2018-P2-Q6": ["$L_1$", "$L_2$"],
    "2018-P2-Q32": ["$A$", "$B$", "$C$"],
    "2018-P2-Q33": ["$L$"],
    "2017-P2-Q33": ["$x$", "$\\sqrt{y}$"],
  };
  // v13.5.82 packet writes text:"" on these ids (13 ops). They draw no label.
  // v13.5.83 packet writes text:"" on 2026-P2-Q14 (2) and 2026-P2-Q22 (3).
  const packetEmptyText = new Set([
    "2025-P2-Q14", "2024-P2-Q19", "2023-P2-Q18", "2022-P2-Q20",
    "2026-P2-Q14", "2026-P2-Q22",
  ]);
  for (const tpl of DSE_TEMPLATES) {
    for (const op of tpl.ops) {
      const name = op.op;
      const packetEmpty = packetEmptyText.has(tpl.id) && op.text === "";
      if (name === "addText" || name === "addLabel") {
        assert.equal(blankText(op.text) && !packetEmpty, false, `${tpl.id} ${name}`);
      }
      if ((name === "addAngleArc" || name === "addReflex") && Object.prototype.hasOwnProperty.call(op, "text")) {
        assert.equal(blankText(op.text) && !packetEmpty, false, `${tpl.id} ${name} text`);
      }
    }
    if (named[tpl.id]) {
      const bits = [];
      for (const op of tpl.ops) {
        if (typeof op.text === "string") bits.push(op.text);
        if (typeof op.axisLabelX === "string") bits.push(op.axisLabelX);
        if (typeof op.axisLabelY === "string") bits.push(op.axisLabelY);
      }
      for (const piece of named[tpl.id]) {
        assert.equal(bits.includes(piece), true, `${tpl.id} ${piece}`);
      }
    }
  }
});

test("png raster uses the viewBox formula and keeps the 4096 and area caps", () => {
  const wide = pngRasterPixels(2800, 1600);
  assert.equal(wide.w, 4096);
  assert.equal(wide.h, 2341);
  assert.ok(wide.w * wide.h <= MAX_PNG_AREA);

  const small = pngRasterPixels(200, 100);
  assert.equal(Math.max(small.w, small.h), 1200);
  assert.equal(small.w, 1200);
  assert.equal(small.h, 600);

  const doubled = pngRasterPixels(800, 600);
  assert.equal(doubled.w, 1600);
  assert.equal(doubled.h, 1200);

  const square = pngRasterPixels(3000, 3000);
  assert.ok(square.w <= MAX_PNG_DIM && square.h <= MAX_PNG_DIM);
  assert.ok(square.w * square.h <= MAX_PNG_AREA);
  assert.ok(square.w < 4096);

  const doc = applyOps(null, [
    { op: "addPoint", id: "A", x: 0, y: 0 },
    { op: "addPoint", id: "B", x: 2800, y: 1600 },
    { op: "addSegment", id: "AB", a: "A", b: "B" },
  ]);
  const base = documentToSvg(doc, { scale: 2, pad: 0 });
  const vb = base.match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
  const px = pngRasterPixels(Number(vb[1]), Number(vb[2]));
  const hi = documentToSvg(doc, { scale: 2, pad: 0, pixelWidth: px.w, pixelHeight: px.h });
  assert.equal(base.match(/viewBox="[^"]+"/)[0], hi.match(/viewBox="[^"]+"/)[0]);
  assert.match(hi, new RegExp(`width="${px.w}" height="${px.h}"`));
  const stroke = (svg) => svg.match(/<line\b[^>]*stroke-width="[^"]+"/)[0];
  assert.equal(stroke(base), stroke(hi));

  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const raster = app.slice(app.indexOf("function svgDocumentToPngBlob"), app.indexOf("function downloadPngBlob"));
  assert.match(raster, /pngRasterPixels\(vb\.w, vb\.h\)/);
  assert.match(raster, /viewBox stays in the scaled user units/);
  assert.match(raster, /pixelWidth: w/);
  assert.match(raster, /MAX_PNG_DIM/);
  assert.match(raster, /MAX_PNG_AREA/);
  assert.equal(raster.includes("drawBarChart"), false);
  assert.equal(raster.includes("buildExportCanvas"), false);
});
