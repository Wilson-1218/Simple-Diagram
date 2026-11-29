/**
 * v13.5.71 — DSE row labels omit the question description, the Templates
 * “how to connect AI” block is gone, and the MIT credit links to ai.html.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION,
  DSE_TEMPLATES,
  dseRowLabel,
  findDseTemplate,
  searchDseTemplates,
} from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("APP_VERSION is 13.5.77", () => {
  assert.equal(APP_VERSION, "13.5.77");
});

test("DSE row label is year, paper, and question number only", () => {
  const q41 = findDseTemplate("2018-P2-Q41");
  assert.equal(dseRowLabel(q41), "2018 P2 Q41");
  assert.equal(dseRowLabel(q41).includes(q41.title), false);
  const q17a = findDseTemplate("2018-P1-Q17a");
  assert.equal(dseRowLabel(q17a), "2018 P1 Q17a");
  assert.equal(dseRowLabel(q17a).includes(q17a.title), false);
  for (const tpl of DSE_TEMPLATES) {
    const label = dseRowLabel(tpl);
    assert.equal(label, `${tpl.year} ${tpl.paper} ${tpl.q}`, tpl.id);
    assert.ok(tpl.title, tpl.id);
    assert.equal(label.includes(tpl.title), false, tpl.id);
  }
  const described = searchDseTemplates({ query: "長方體" });
  assert.ok(described.some((tpl) => tpl.id === "2018-P2-Q41"));
  assert.equal(
    dseRowLabel(described.find((tpl) => tpl.id === "2018-P2-Q41")).includes("長方體"),
    false
  );
});

test("editor row label helper does not append the question description", () => {
  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const start = app.indexOf("function dseRowLabel");
  const end = app.indexOf("function syncDseChrome");
  assert.ok(start > 0 && end > start);
  const fn = app.slice(start, end);
  assert.match(fn, /diagramMod\.dseRowLabel\(tpl\)/);
  assert.equal(fn.includes("title"), false);
  assert.equal(fn.includes("[${"), false);
});

function sliceBetween(html, startMark, endMark) {
  const start = html.indexOf(startMark);
  const end = html.indexOf(endMark, start + startMark.length);
  assert.ok(start > 0 && end > start, startMark);
  return html.slice(start, end);
}

test("Templates UI has no how-to-connect-AI block", () => {
  for (const rel of ["index.html", "simple-diagram-standalone.html", "app.js"]) {
    const text = readFileSync(resolve(root, rel), "utf8");
    assert.equal(text.includes("tpl-ai-help"), false, rel);
    assert.equal(text.includes("tpl_ai_summary"), false, rel);
    assert.equal(text.includes("tpl_ai_body"), false, rel);
    assert.equal(text.includes("如何接入 AI"), false, rel);
    assert.equal(text.includes("How to connect AI"), false, rel);
    assert.equal(text.includes("tpl-ai-body"), false, rel);
  }
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const menu = sliceBetween(html, 'id="templateMenu"', 'id="layersMenu"');
  assert.equal(menu.includes("<details"), false);
  const saved = sliceBetween(html, 'id="dseSavedPane"', 'id="layersMenu"');
  assert.match(saved, /id="customTplEmpty"/);
  assert.equal(saved.includes("ai.html"), false);
});

test("MIT corner link points at ai.html", () => {
  for (const rel of ["index.html", "simple-diagram-standalone.html"]) {
    const html = readFileSync(resolve(root, rel), "utf8");
    const credit = sliceBetween(html, 'id="siteCredit"', "</p>");
    assert.match(credit, /Simple Diagram · Wilson Li · MIT/);
    assert.match(credit, /<a href="ai\.html" id="linkCornerAi" target="_blank" rel="noopener">AI<\/a>/);
    assert.ok(credit.indexOf('href="ai.html"') > credit.indexOf("MIT"), rel);
  }
});

test("shortcut help does not list a version changelog", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const help = sliceBetween(html, 'id="shortcutsDialog"', "</dialog>");
  assert.equal(help.includes("v13.5.73"), false);
  assert.equal(help.includes("whats_new"), false);
  assert.equal(help.includes("更新說明"), false);
});
