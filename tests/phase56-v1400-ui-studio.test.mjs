import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CIRCUIT_COMPONENTS, PHYSICS_KINDS, STAMP_NAMES } from "../src/diagram/index.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");
const standalone = fs.readFileSync(path.join(root, "simple-diagram-standalone.html"), "utf8");

test("v14.0 UI Studio: three-pane layout, asset browser, right inspector & exam-dim present in index & standalone", () => {
  const requiredIds = [
    'id="railModeTabs"',
    'id="railGeoPane"',
    'id="railCatalogPane"',
    'id="assetSearchInput"',
    'id="assetCatalogGrid"',
    'id="inspectorRail"',
    'id="physicsInspectorCard"',
    'id="textInspectorCard"',
    'id="wireToolFloat"',
    'id="wireDoubleWall"',
    'id="btnToggleInspector"',
    'id="btnZoomReset"',
    'data-length-style="exam-dim"',
    'id="fillPatternSelect"',
  ];
  for (const needle of requiredIds) {
    assert.ok(html.includes(needle), `index.html missing ${needle}`);
    assert.ok(standalone.includes(needle), `standalone HTML missing ${needle}`);
  }
});

test("v14.0 UI Studio: PHYSICS_ENGINE exposes ports, normalizer, gradients & registries in app.js & standalone", () => {
  const syms = [
    "normalizePhysicsItem",
    "getPhysicsPorts",
    "resolvePortRef",
    "STANDARD_SVG_GRADIENTS",
    "makeCanvasPhysicsGradient",
    "sortedPhysicsLayers",
    "nearestBoxWhiskerHit",
    "nearestBarChartHit",
    "PHYSICS_INSPECTOR_SCHEMA",
    "ASSET_CATALOG",
  ];
  for (const sym of syms) {
    assert.ok(appJs.includes(sym), `app.js missing ${sym}`);
    assert.ok(standalone.includes(sym), `standalone HTML missing ${sym}`);
  }
});

test("v14.0 UI Studio: ASSET_CATALOG & PHYSICS_INSPECTOR_SCHEMA cover all 56 physics kinds, 22 circuit components & 16 stamps", () => {
  const catStart = appJs.indexOf("const ASSET_CATALOG = [");
  const catEnd = appJs.indexOf("const STUDIO_GRADIENTS = [", catStart);
  const catBlock = appJs.slice(catStart, catEnd);
  const schemaStart = appJs.indexOf("const PHYSICS_INSPECTOR_SCHEMA = {");
  const schemaEnd = appJs.indexOf("let studioRailMode =", schemaStart);
  const schemaBlock = appJs.slice(schemaStart, schemaEnd);

  for (const kind of PHYSICS_KINDS) {
    assert.ok(
      catBlock.includes(`kind: "${kind}"`),
      `ASSET_CATALOG missing physics kind "${kind}"`
    );
    assert.ok(
      schemaBlock.includes(`${kind}: [`),
      `PHYSICS_INSPECTOR_SCHEMA missing physics kind "${kind}"`
    );
  }
  for (const comp of CIRCUIT_COMPONENTS) {
    assert.ok(
      catBlock.includes(`component: "${comp}"`),
      `ASSET_CATALOG missing circuitComponent "${comp}"`
    );
  }
  for (const stamp of STAMP_NAMES) {
    assert.ok(
      catBlock.includes(`name: "${stamp}"`),
      `ASSET_CATALOG missing stamp "${stamp}"`
    );
  }
});

test("v14.0 UI Studio: core regression fixes (.mark-group-btn isolation, physics role, no history overwrite)", () => {
  assert.equal(appJs.includes('document.querySelectorAll(".mark-group-btn")'), false);
  assert.ok(appJs.includes('document.querySelectorAll("[data-mark-group]")'));
  assert.equal(appJs.includes("history[histIndex] = snapshot()"), false);
  assert.ok(appJs.includes("physics: physics,"));
});
