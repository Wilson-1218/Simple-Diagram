/**
 * v13.6.0 — AI ops discovery moved to MCP (mcp/server.mjs); legacy ai.html is deprecated.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_VERSION, OP_NAMES, OP_CATALOG, OP_CATEGORIES } from "../src/diagram/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(resolve(root, "ai.html"), "utf8");

test("APP_VERSION is 13.6.0", () => {
  assert.equal(APP_VERSION, "13.6.0");
});

test("ai.html cleanly redirects AI clients to MCP server", () => {
  assert.match(html, /Simple Diagram · AI Guide → MCP \(v13\.6\.0\)/);
  assert.match(html, /mcp\/server\.mjs/);
  assert.match(html, /list_ops/);
  assert.match(html, /get_guide/);
  assert.match(html, /<a href="\.\/">← Open app<\/a>/);
  assert.match(html, /<a href="\.\/#paste-json">Paste JSON<\/a>/);
});

test("every op in OP_NAMES is covered by OP_CATALOG and OP_CATEGORIES", () => {
  assert.ok(OP_NAMES.length >= 85, `expected Math + Physics ops, got ${OP_NAMES.length}`);
  const categorized = new Set(Object.values(OP_CATEGORIES).flat());
  for (const name of OP_NAMES) {
    assert.ok(OP_CATALOG[name], `missing OP_CATALOG entry for ${name}`);
    assert.ok(categorized.has(name), `missing OP_CATEGORIES entry for ${name}`);
  }
});
