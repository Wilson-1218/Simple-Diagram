#!/usr/bin/env node
/**
 * Embed pure physics geometry engine (physicsItemParts, physicsItemBounds, translatePhysicsItem)
 * from src/diagram/physics/*.mjs into app.js so standalone HTML works identically offline (file://).
 *
 * Usage: node tools/embed-physics.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const physDir = path.join(root, "src", "diagram", "physics");
const appPath = path.join(root, "app.js");

const BEGIN = "/* @@PHYSICS_ENGINE_BEGIN@@ */";
const END = "/* @@PHYSICS_ENGINE_END@@ */";

const FILES = [
  "core.mjs",
  "circuits.mjs",
  "mechanics.mjs",
  "optics-waves.mjs",
  "electromagnetism.mjs",
  "atomic-lab.mjs",
  "lab-medical.mjs",
  "stamps.mjs",
  "iso3d.mjs",
  "annotations.mjs",
  "ports.mjs",
];

function stripModuleSyntax(src) {
  return src
    .replace(/^import\s+[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^export\s+(?=(?:const|let|var|function)\b)/gm, "")
    .replace(/^export\s*\{[\s\S]*?\};?\s*$/gm, "")
    .trim();
}

export function buildPhysicsEmbedBody() {
  const chunks = FILES.map((file) => {
    const raw = fs.readFileSync(path.join(physDir, file), "utf8");
    return `    // --- ${file} ---\n` + stripModuleSyntax(raw).replace(/^/gm, "    ");
  });

  const dispatcher = `
    function physicsItemParts(item) {
      if (!item || typeof item !== "object") return emptyParts();
      switch (item.kind) {
        case "circuitComponent": return circuitComponentParts(item);
        case "wire": return wireParts(item);
        case "vector": return vectorParts(item);
        case "surface": return surfaceParts(item);
        case "block": return blockParts(item);
        case "pulley": return pulleyParts(item);
        case "spring": return springParts(item);
        case "lens": return lensParts(item);
        case "ray": return rayParts(item);
        case "wave": return waveParts(item);
        case "slits": return slitsParts(item);
        case "eye": return eyeParts(item);
        case "spectrumStrip": return spectrumStripParts(item);
        case "wavefront": return wavefrontParts(item);
        case "particleWave": return particleWaveParts(item);
        case "acoustic": return acousticParts(item);
        case "fieldRegion": return fieldRegionParts(item);
        case "parallelPlates": return parallelPlatesParts(item);
        case "coil": return coilParts(item);
        case "magnet": return magnetParts(item);
        case "rotationArrow": return rotationArrowParts(item);
        case "particle": return particleParts(item);
        case "energyLevels": return energyLevelsParts(item);
        case "cro": return croParts(item);
        case "pivot": return pivotParts(item);
        case "springBalance": return springBalanceParts(item);
        case "ruler": return rulerParts(item);
        case "retortStand": return retortStandParts(item);
        case "hollowArrow": return hollowArrowParts(item);
        case "thermometer": return thermometerParts(item);
        case "beaker": return beakerParts(item);
        case "pistonCylinder": return pistonCylinderParts(item);
        case "serpentineCoil": return serpentineCoilParts(item);
        case "eyeCrossSection": return eyeCrossSectionParts(item);
        case "ultrasoundProbe": return ultrasoundProbeParts(item);
        case "celestial": return celestialParts(item);
        case "solenoid3D": return solenoid3DParts(item);
        case "commutator3D": return commutator3DParts(item);
        case "lens3D": return lens3DParts(item);
        case "ultrasoundSetup": return ultrasoundSetupParts(item);
        case "aScanPlot": return aScanPlotParts(item);
        case "labStand3D": return labStand3DParts(item);
        case "meter3D": return meter3DParts(item);
        case "knifeSwitch": return knifeSwitchParts(item);
        case "humanSilhouette": return humanSilhouetteParts(item);
        case "analogClock": return analogClockParts(item);
        case "stamp": return stampParts(item);
        case "isoBox": return isoBoxParts(item);
        case "isoCylinder": return isoCylinderParts(item);
        case "isoHelix": return isoHelixParts(item);
        case "isoFiberBundle": return isoFiberBundleParts(item);
        case "spline": return splineParts(item);
        case "pixelGrid": return pixelGridParts(item);
        case "callout": return calloutParts(item);
        case "subfigure": return subfigureParts(item);
        case "zoomCallout": return zoomCalloutParts(item);
        default: return emptyParts();
      }
    }
    function physicsItemBounds(item) {
      const parts = physicsItemParts(item);
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const add = (x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      };
      for (const l of parts.lines) { add(l.x1, l.y1); add(l.x2, l.y2); }
      for (const pl of parts.polylines) { for (const p of pl.points || []) add(p.x, p.y); }
      for (const pg of parts.polygons) { for (const p of pg.points || []) add(p.x, p.y); }
      for (const c of parts.circles) { add(c.cx - c.r, c.cy - c.r); add(c.cx + c.r, c.cy + c.r); }
      for (const a of parts.arcs) {
        add(a.cx + Math.cos(a.a0) * a.r, a.cy + Math.sin(a.a0) * a.r);
        add(a.cx + Math.cos(a.a1) * a.r, a.cy + Math.sin(a.a1) * a.r);
        let sweep = a.ccw ? a.a0 - a.a1 : a.a1 - a.a0;
        while (sweep < 0) sweep += Math.PI * 2;
        if (sweep > Math.PI * 2) sweep = Math.PI * 2;
        for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
          let diff = a.ccw ? a.a0 - ang : ang - a.a0;
          while (diff < 0) diff += Math.PI * 2;
          if (diff <= sweep + 1e-6) add(a.cx + Math.cos(ang) * a.r, a.cy + Math.sin(ang) * a.r);
        }
      }
      for (const t of parts.texts) {
        const fs = Number(t.size) > 0 ? Number(t.size) : 14;
        const tw = Math.max(fs * 0.6, String(t.text || "").length * fs * 0.56);
        const anchor = t.anchor || "middle";
        if (anchor === "start") { add(t.x, t.y - fs * 0.65); add(t.x + tw, t.y + fs * 0.5); }
        else if (anchor === "end") { add(t.x - tw, t.y - fs * 0.65); add(t.x, t.y + fs * 0.5); }
        else { add(t.x - tw / 2, t.y - fs * 0.65); add(t.x + tw / 2, t.y + fs * 0.5); }
      }
      return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
    }
    function translatePhysicsItem(item, dx, dy) {
      const out = structuredClone(item);
      if (Number.isFinite(Number(out.x))) out.x = Number(out.x) + dx;
      if (Number.isFinite(Number(out.y))) out.y = Number(out.y) + dy;
      if (Number.isFinite(Number(out.x1))) out.x1 = Number(out.x1) + dx;
      if (Number.isFinite(Number(out.y1))) out.y1 = Number(out.y1) + dy;
      if (Number.isFinite(Number(out.x2))) out.x2 = Number(out.x2) + dx;
      if (Number.isFinite(Number(out.y2))) out.y2 = Number(out.y2) + dy;
      if (Number.isFinite(Number(out.tx))) out.tx = Number(out.tx) + dx;
      if (Number.isFinite(Number(out.ty))) out.ty = Number(out.ty) + dy;
      if (Number.isFinite(Number(out.sx))) out.sx = Number(out.sx) + dx;
      if (Number.isFinite(Number(out.sy))) out.sy = Number(out.sy) + dy;
      if (Number.isFinite(Number(out.dx))) out.dx = Number(out.dx) + dx;
      if (Number.isFinite(Number(out.dy))) out.dy = Number(out.dy) + dy;
      if (Array.isArray(out.points)) {
        out.points = out.points.map((p) =>
          Array.isArray(p)
            ? [Number(p[0]) + dx, Number(p[1]) + dy]
            : { ...p, x: Number(p.x) + dx, y: Number(p.y) + dy }
        );
      }
      if (Array.isArray(out.sources)) {
        out.sources = out.sources.map((s) =>
          s && typeof s === "object" ? { ...s, x: Number(s.x) + dx, y: Number(s.y) + dy } : s
        );
      }
      if (Array.isArray(out.terminals)) {
        out.terminals = out.terminals.map((t) =>
          t && typeof t === "object" && Number.isFinite(Number(t.x)) && Number.isFinite(Number(t.y))
            ? { ...t, x: Number(t.x) + dx, y: Number(t.y) + dy }
            : t
        );
      }
      if (Array.isArray(out.occludeY) && out.occludeY.length >= 2) {
        out.occludeY = [Number(out.occludeY[0]) + dy, Number(out.occludeY[1]) + dy];
      }
      return out;
    }
    return { physicsItemParts, physicsItemBounds, translatePhysicsItem };`;

  return `  const PHYSICS_ENGINE = (() => {\n${chunks.join("\n\n")}\n${dispatcher}\n  })();`;
}

export function embedPhysicsIntoApp() {
  let app = fs.readFileSync(appPath, "utf8");
  const i0 = app.indexOf(BEGIN);
  const i1 = app.indexOf(END);
  if (i0 < 0 || i1 < 0 || i1 < i0) {
    throw new Error(`Missing markers ${BEGIN} … ${END} in app.js`);
  }
  const eol = app.includes("\r\n") ? "\r\n" : "\n";
  const body = buildPhysicsEmbedBody().replace(/\r?\n/g, eol);
  app = app.slice(0, i0) + BEGIN + eol + body + eol + "  " + END + app.slice(i1 + END.length);
  fs.writeFileSync(appPath, app);
  console.log(`embed-physics: embedded ${FILES.length} physics modules → app.js`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  embedPhysicsIntoApp();
}
