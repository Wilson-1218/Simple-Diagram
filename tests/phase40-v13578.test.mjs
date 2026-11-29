/**
 * v13.5.78 — compact emoji-free top toolbar labels and structure.
 * Ops contract is unchanged; ai.html title stays v13.5.77.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_VERSION, DSE_TEMPLATES } from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function sliceBetween(source, startMark, endMark) {
  const start = source.indexOf(startMark);
  const end = source.indexOf(endMark, start + startMark.length);
  assert.ok(start >= 0 && end > start, startMark);
  return source.slice(start, end);
}

function i18nBlock(source, startMark, endMark) {
  const start = source.indexOf(startMark);
  const end = source.indexOf(endMark, start + startMark.length);
  assert.ok(start > 0 && end > start, startMark);
  return source.slice(start, end);
}

test("APP_VERSION is 13.5.78 and the DSE bank is unchanged", () => {
  assert.equal(APP_VERSION, "13.5.78");
  assert.equal(DSE_TEMPLATES.length, 184);
});

test("top toolbar labels, tooltips, and tabs are the compact pair", () => {
  const app = readFileSync(resolve(root, "app.js"), "utf8");
  const zh = i18nBlock(app, "zh: {", "\n    en: {");
  const en = i18nBlock(app, "\n    en: {", "\n  };");
  const zhLabels = {
    btn_charts: "圖表 ▾",
    btn_template: "題庫 ▾",
    btn_layers: "圖層 ▾",
    btn_recent: "近期 ▾",
    btn_copy: "複製",
    btn_delete: "刪",
    btn_clear: "清",
    btn_json_menu: "JSON ▾",
    btn_paste_png: "貼→PNG",
    btn_export_menu: "匯出 ▾",
    paste_json_apply_png: "套用→PNG",
    btn_paste_json_png: "貼上並複製 PNG (Ctrl+Shift+V)",
    dse_tab_library: "DSE 題庫",
    dse_tab_saved: "自存模板",
    tip_templates: "題庫與模板",
    tip_recent: "近期紀錄",
    tip_delete: "刪除選取 (Del)",
    tip_clear: "清空畫布",
    tip_export_menu: "匯出 PNG／SVG",
  };
  const enLabels = {
    btn_charts: "Chart ▾",
    btn_template: "Tpl ▾",
    btn_layers: "Layer ▾",
    btn_recent: "Hist ▾",
    btn_copy: "Dup",
    btn_delete: "Del",
    btn_clear: "Clr",
    btn_json_menu: "JSON ▾",
    btn_paste_png: "→PNG",
    btn_export_menu: "Out ▾",
    paste_json_apply_png: "Apply→PNG",
    btn_paste_json_png: "Paste & Copy PNG (Ctrl+Shift+V)",
    dse_tab_library: "DSE Bank",
    dse_tab_saved: "Saved",
    tip_templates: "DSE Templates",
    tip_recent: "Recent History",
    tip_delete: "Delete selection (Del)",
    tip_clear: "Clear canvas",
    tip_export_menu: "Export PNG / SVG",
  };
  for (const [key, value] of Object.entries(zhLabels)) {
    assert.match(zh, new RegExp(`${key}: "${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  }
  for (const [key, value] of Object.entries(enLabels)) {
    assert.match(en, new RegExp(`${key}: "${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  }
  for (const banned of ["📊", "⚡", "📚", "⭐", "🧭"]) {
    assert.equal(zh.includes(banned), false, banned);
    assert.equal(en.includes(banned), false, banned);
  }
});

test("toolbar structure, bearing mark, and compact CSS", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const css = readFileSync(resolve(root, "styles.css"), "utf8");
  const bar = sliceBetween(html, 'id="topToolbar"', 'id="floatStack"');
  assert.match(html, /class="chrome-cluster chrome-actions top-toolbar" id="topToolbar"/);
  assert.equal([...bar.matchAll(/class="toolbar-sep"/g)].length, 2);
  const order = [
    'data-group="charts"',
    'data-group="templates"',
    'data-group="view"',
    'class="toolbar-sep"',
    'data-group="edit"',
    'class="toolbar-sep"',
    'data-group="file"',
    'id="btnPasteAndCopyPng"',
    'id="btnExportMenu"',
    'id="btnShortcuts"',
  ];
  let at = -1;
  for (const mark of order) {
    const next = bar.indexOf(mark, at + 1);
    assert.ok(next > at, mark);
    at = next;
  }
  assert.match(html, /data-tool="bearing"[\s\S]*?<span class="icon">N↑<\/span>/);
  assert.equal(html.includes("🧭"), false);
  assert.equal(bar.includes("📊"), false);
  assert.equal(bar.includes("⚡"), false);
  assert.equal(bar.includes("📚"), false);
  assert.equal(bar.includes("⭐"), false);
  assert.match(css, /#topToolbar \{[^}]*gap: 3px;[^}]*padding: 4px 6px;[^}]*border-radius: 10px;/);
  assert.match(css, /\.top-toolbar button[\s\S]*?padding: 3px 7px;[\s\S]*?font-size: 12px;[\s\S]*?line-height: 1\.2;[\s\S]*?height: 26px;[\s\S]*?border-radius: 6px;[\s\S]*?letter-spacing: -0\.01em;/);
  assert.match(css, /\.top-toolbar \.toolbar-sep \{[^}]*width: 1px;[^}]*height: 16px;[^}]*background: #e2e8f0;[^}]*margin: 0 2px;/);
  assert.match(css, /#btnPasteAndCopyPng \{[^}]*background: #f0fdf4;[^}]*border-color: #99f6e4;[^}]*color: #0f766e;/);
  const dialog = sliceBetween(html, 'id="shortcutsDialog"', "</dialog>");
  assert.equal(dialog.includes("v13.5.78"), false);
  assert.equal(dialog.includes("更新說明"), false);
  assert.match(html, /id="linkCornerAi" target="_blank" rel="noopener"/);
});

test("ai.html title stays v13.5.77 and §11 is still 2012–2020 (184)", () => {
  const html = readFileSync(resolve(root, "ai.html"), "utf8");
  assert.match(html, /<title>Simple Diagram · AI JSON Guide \(v13\.5\.77\)<\/title>/);
  assert.match(html, /<h1>Simple Diagram · AI JSON Guide \(v13\.5\.77\)<\/h1>/);
  const section = sliceBetween(html, 'id="s11"', 'id="s12"');
  assert.match(section, /2012–2020 DSE 題號（184 題）/);
});
