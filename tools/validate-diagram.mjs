#!/usr/bin/env node
/**
 * Validate a Simple Diagram JSON file.
 *   node tools/validate-diagram.mjs path/to/diagram.json
 *
 * AI 零返修出圖鐵律（v13.5.36+）: ops must match latest ai.html; see
 * docs/paper-handoff.md / docs/solver-handoff.md (construction ops, hidden:true, checklist).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateDiagram } from "../src/diagram/index.mjs";

const argv = process.argv.slice(2);
let strictWarnings = false;
let path = null;
for (const a of argv) {
  if (a === "--strict-warnings") strictWarnings = true;
  else if (a === "-h" || a === "--help") {
    console.error("Usage: node tools/validate-diagram.mjs [--strict-warnings] <diagram.json>");
    process.exit(0);
  } else if (!path) path = a;
}
if (!path) {
  console.error("Usage: node tools/validate-diagram.mjs [--strict-warnings] <diagram.json>");
  process.exit(2);
}

const doc = JSON.parse(readFileSync(resolve(path), "utf8"));
const result = validateDiagram(doc);
if (result.warnings?.length) {
  for (const w of result.warnings) console.warn("warn:", w);
}
if (!result.ok) {
  for (const e of result.errors) console.error("error:", e);
  console.error("INVALID");
  process.exit(1);
}
if (strictWarnings && result.warnings?.length) {
  console.error(`WARNINGS (${result.warnings.length}) — failing due to --strict-warnings`);
  process.exit(1);
}
console.log("OK");
process.exit(0);
