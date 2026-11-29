/**
 * v13.5.73 — ai.html is the current-syntax guide only.
 * Readable text (tags stripped) stays inside 12,000–15,000 characters so a
 * browser AI share is not truncated. Source may be larger because of markup.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_VERSION, OP_NAMES } from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(resolve(root, "ai.html"), "utf8");

function readableText(source) {
  const body = source.split("<body>", 2)[1].split("</body>", 1)[0];
  const stripped = body.replace(/<[^>]+>/g, "");
  return stripped
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function sliceBetween(source, startMark, endMark) {
  const start = source.indexOf(startMark);
  const end = source.indexOf(endMark, start + startMark.length);
  assert.ok(start > 0 && end > start, startMark);
  return source.slice(start, end);
}

test("APP_VERSION is 13.5.78", () => {
  assert.equal(APP_VERSION, "13.5.78");
});

test("ai.html title is the current guide, with no changelog stack", () => {
  assert.match(html, /<title>Simple Diagram · AI JSON Guide \(v13\.5\.77\)<\/title>/);
  assert.match(html, /<h1>Simple Diagram · AI JSON Guide \(v13\.5\.77\)<\/h1>/);
  assert.match(
    html,
    /給 Gemini／Claude／GPT：讀本頁 → 輸出 ops JSON 陣列 \[{ "op": "\.\.\.", \.\.\. }\] → 使用者在 App 按「貼上 JSON」。/
  );
  for (const gone of ["v13.5.66", "v13.5.67", "v13.5.68", "v13.5.69", "v13.5.70", "v13.5.72", "與 v13.5"]) {
    assert.equal(html.includes(gone), false, gone);
  }
  assert.equal(html.includes('class="en"'), false);
});

test("ai.html keeps the four guide links", () => {
  const head = sliceBetween(html, "<h1>", 'id="s1"');
  assert.match(head, /<a href="\.\/">← Open app<\/a>/);
  assert.match(head, /<a href="\.\/#paste-json">Paste JSON<\/a>/);
  assert.match(head, /href="https:\/\/github\.com\/Wilson-1218\/Simple-Diagram\/blob\/main\/docs\/paper-handoff\.md">試卷 handoff<\/a>/);
  assert.match(head, /href="https:\/\/github\.com\/Wilson-1218\/Simple-Diagram\/blob\/main\/docs\/solver-handoff\.md">解題 handoff<\/a>/);
});

test("ai.html readable text is inside 12,000–15,000 characters", () => {
  const text = readableText(html);
  assert.ok(text.length >= 12000, `readable ${text.length} < 12000`);
  assert.ok(text.length <= 15000, `readable ${text.length} > 15000`);
  // Previous file was 82,215 characters. Source must stay under half of that.
  assert.ok(html.length < 41108, `source ${html.length} is not a 50% cut`);
});

test("ai.html has the rewritten sections and the 64 ops", () => {
  for (const heading of [
    'id="s1">1. 產出格式與 64 個已知 Ops',
    'id="s2">2. 座標系、視窗與全域設定',
    'id="s3">3. 標籤、自由文字與 LaTeX',
    'id="s4">4. 基本幾何',
    'id="s5">5. 宣告式幾何構造',
    'id="s6">6. 圓件與切線',
    'id="s7">7. 幾何記號',
    'id="s71">7.1 統計圖表與點陣',
    'id="s8">8. 區域填色',
    'id="s9">9. 平面／立體圖形與 3D 多面體',
    'id="s10">10. 函數座標圖、可行區域與曲線交點／面積',
    'id="s11">11. 對齊、圖層與 DSE 題庫模板',
    'id="s12">12. 核心規則與精選範例',
  ]) {
    assert.equal(html.includes(heading), true, heading);
  }
  assert.equal(OP_NAMES.length, 64);
  for (const name of OP_NAMES) {
    assert.equal(html.includes(name), true, name);
  }
});

test("math fields and DSE template ids are documented once, internals are gone", () => {
  const math = sliceBetween(html, 'id="s3"', 'id="s4"');
  for (const field of [
    "addLabel",
    "addText",
    "axisLabelX",
    "axisLabelY",
    "addAngleArc.text",
    "addBoxWhisker.ticks[].label",
  ]) {
    assert.equal(math.includes(field), true, field);
  }
  const stats = sliceBetween(html, 'id="s71"', 'id="s8"');
  for (const name of [
    "addPieChart",
    "addBoxWhisker",
    "addBarChart",
    "addCumulativeFrequency",
    "addHistogram",
    "addDotPattern",
    "addStemLeaf",
  ]) {
    assert.equal(stats.includes(name), true, name);
    const later = html.slice(html.indexOf('id="s8"'));
    assert.equal(later.includes(name), false, `${name} repeated after §7.1`);
  }
  const templates = sliceBetween(html, 'id="s11"', 'id="s12"');
  assert.match(templates, /2018-P2-Q41/);
  assert.match(templates, /dse-2018-p2-q41/);
  assert.match(templates, /2017_P1_Q19/);
  assert.match(templates, /insertTemplate/);
  for (const leak of [
    "4096",
    "12_000_000",
    "12,000,000",
    "_autoOffset",
    "ctx.rotate",
    "measureText",
    "baseCy",
    "setLineDash",
    "Sutherland",
    "Hodgman",
    "Newell",
    "1e-7",
    "barCharts",
    'kind:"ogive"',
    "sweep",
  ]) {
    assert.equal(html.includes(leak), false, leak);
  }
});
