/**
 * Unified HKDSE Physics entry point:
 * - normalizePhysicsItem(raw)
 * - physicsItemParts(item)
 * - physicsItemBounds(item)
 * - addPhysicsBounds(item, add)
 * - translatePhysicsItem(item, dx, dy)
 * - svgPhysicsItem(item, toS, ink, opts)
 */

import { svgPaintedText } from "../math-text.mjs";
import { elementStroke } from "../appearance.mjs";
import { approxTextWidth } from "../length-mark.mjs";
import { svgDataAttrs } from "../stat-charts.mjs";
import {
  CIRCUIT_COMPONENTS,
  canonicalComponentType,
  circuitComponentParts,
  normalizeCircuitComponent,
  normalizeWire,
  wireParts,
} from "./circuits.mjs";
import {
  blockParts,
  normalizeBlock,
  normalizePulley,
  normalizeSpring,
  normalizeSurface,
  normalizeVector,
  pulleyParts,
  springParts,
  surfaceParts,
  vectorParts,
} from "./mechanics.mjs";
import {
  acousticParts,
  eyeParts,
  lens3DParts,
  lensParts,
  normalizeAcoustic,
  normalizeEye,
  normalizeLens,
  normalizeLens3D,
  normalizeParticleWave,
  normalizeRay,
  normalizeSlits,
  normalizeSpectrumStrip,
  normalizeWave,
  normalizeWavefront,
  particleWaveParts,
  rayParts,
  slitsParts,
  spectrumStripParts,
  waveParts,
  wavefrontParts,
} from "./optics-waves.mjs";
import {
  coilParts,
  commutator3DParts,
  fieldRegionParts,
  knifeSwitchParts,
  magnetParts,
  normalizeCoil,
  normalizeCommutator3D,
  normalizeFieldRegion,
  normalizeKnifeSwitch,
  normalizeMagnet,
  normalizeParallelPlates,
  normalizeSolenoid3D,
  parallelPlatesParts,
  solenoid3DParts,
} from "./electromagnetism.mjs";
import {
  analogClockParts,
  croParts,
  energyLevelsParts,
  meter3DParts,
  normalizeAnalogClock,
  normalizeCRO,
  normalizeEnergyLevels,
  normalizeMeter3D,
  normalizeParticle,
  normalizeRotationArrow,
  particleParts,
  rotationArrowParts,
} from "./atomic-lab.mjs";
import {
  aScanPlotParts,
  beakerParts,
  celestialParts,
  eyeCrossSectionParts,
  hollowArrowParts,
  humanSilhouetteParts,
  labStand3DParts,
  normalizeAScanPlot,
  normalizeBeaker,
  normalizeCelestial,
  normalizeEyeCrossSection,
  normalizeHollowArrow,
  normalizeHumanSilhouette,
  normalizeLabStand3D,
  normalizePistonCylinder,
  normalizePivot,
  normalizeRetortStand,
  normalizeRuler,
  normalizeSerpentineCoil,
  normalizeSpringBalance,
  normalizeThermometer,
  normalizeUltrasoundProbe,
  normalizeUltrasoundSetup,
  pistonCylinderParts,
  pivotParts,
  retortStandParts,
  rulerParts,
  serpentineCoilParts,
  springBalanceParts,
  thermometerParts,
  ultrasoundProbeParts,
  ultrasoundSetupParts,
} from "./lab-medical.mjs";
import { shouldItalicizePlainText, weightMultiplier } from "./core.mjs";
import { STAMP_NAMES, canonicalStampName, normalizeStamp, stampParts } from "./stamps.mjs";
import {
  isoBoxParts,
  isoCylinderParts,
  isoFiberBundleParts,
  isoHelixParts,
  normalizeIsoBox,
  normalizeIsoCylinder,
  normalizeIsoFiberBundle,
  normalizeIsoHelix,
} from "./iso3d.mjs";
import {
  calloutParts,
  normalizeCallout,
  normalizePixelGrid,
  normalizeSpline,
  normalizeSubfigure,
  normalizeZoomCallout,
  pixelGridParts,
  splineParts,
  subfigureParts,
  zoomCalloutParts,
} from "./annotations.mjs";
import { getPhysicsPorts, resolvePortRef } from "./ports.mjs";

export { CIRCUIT_COMPONENTS, canonicalComponentType, STAMP_NAMES, canonicalStampName, getPhysicsPorts, resolvePortRef };

/** Built-in grayscale & technical SVG gradients referenced via fill: "grad:<name>". */
export const STANDARD_SVG_GRADIENTS = {
  "sd-grad-cylinderH":
    `<linearGradient id="sd-grad-cylinderH" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#c8c8c8"/><stop offset="28%" stop-color="#f7f7f7"/><stop offset="65%" stop-color="#e0e0e0"/><stop offset="100%" stop-color="#b4b4b4"/></linearGradient>`,
  "sd-grad-cylinderV":
    `<linearGradient id="sd-grad-cylinderV" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#c8c8c8"/><stop offset="28%" stop-color="#f7f7f7"/><stop offset="65%" stop-color="#e0e0e0"/><stop offset="100%" stop-color="#b4b4b4"/></linearGradient>`,
  "sd-grad-sphere":
    `<radialGradient id="sd-grad-sphere" cx="35%" cy="32%" r="68%"><stop offset="0%" stop-color="#ffffff"/><stop offset="52%" stop-color="#dcdcdc"/><stop offset="100%" stop-color="#9e9e9e"/></radialGradient>`,
  "sd-grad-metal":
    `<linearGradient id="sd-grad-metal" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f2f2f2"/><stop offset="48%" stop-color="#d4d4d4"/><stop offset="100%" stop-color="#b2b2b2"/></linearGradient>`,
  "sd-grad-glass":
    `<linearGradient id="sd-grad-glass" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#e6eef4"/><stop offset="50%" stop-color="#ffffff"/><stop offset="100%" stop-color="#dce7f0"/></linearGradient>`,
  "sd-grad-water":
    `<linearGradient id="sd-grad-water" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#eef4f8"/><stop offset="100%" stop-color="#d4e2ec"/></linearGradient>`,
  "sd-grad-fadeRight":
    `<linearGradient id="sd-grad-fadeRight" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#666666" stop-opacity="0.72"/><stop offset="100%" stop-color="#666666" stop-opacity="0.02"/></linearGradient>`,
  "sd-grad-fadeLeft":
    `<linearGradient id="sd-grad-fadeLeft" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#666666" stop-opacity="0.72"/><stop offset="100%" stop-color="#666666" stop-opacity="0.02"/></linearGradient>`,
};

export const PHYSICS_KINDS = new Set([
  "circuitComponent",
  "wire",
  "vector",
  "surface",
  "block",
  "pulley",
  "spring",
  "lens",
  "ray",
  "wave",
  "slits",
  "eye",
  "spectrumStrip",
  "wavefront",
  "particleWave",
  "acoustic",
  "fieldRegion",
  "parallelPlates",
  "coil",
  "magnet",
  "rotationArrow",
  "particle",
  "energyLevels",
  "cro",
  "pivot",
  "springBalance",
  "ruler",
  "retortStand",
  "hollowArrow",
  "thermometer",
  "beaker",
  "pistonCylinder",
  "serpentineCoil",
  "eyeCrossSection",
  "ultrasoundProbe",
  "celestial",
  "solenoid3D",
  "commutator3D",
  "lens3D",
  "ultrasoundSetup",
  "aScanPlot",
  "labStand3D",
  "meter3D",
  "knifeSwitch",
  "humanSilhouette",
  "analogClock",
  "stamp",
  "isoBox",
  "isoCylinder",
  "isoHelix",
  "isoFiberBundle",
  "spline",
  "pixelGrid",
  "callout",
  "subfigure",
  "zoomCallout",
]);

export function normalizePhysicsItem(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("physics item must be an object");
  }
  const kind = String(raw.kind || "");
  switch (kind) {
    case "circuitComponent":
      return normalizeCircuitComponent(raw);
    case "wire":
      return normalizeWire(raw);
    case "vector":
      return normalizeVector(raw);
    case "surface":
      return normalizeSurface(raw);
    case "block":
      return normalizeBlock(raw);
    case "pulley":
      return normalizePulley(raw);
    case "spring":
      return normalizeSpring(raw);
    case "lens":
      return normalizeLens(raw);
    case "ray":
      return normalizeRay(raw);
    case "wave":
      return normalizeWave(raw);
    case "slits":
      return normalizeSlits(raw);
    case "eye":
      return normalizeEye(raw);
    case "spectrumStrip":
      return normalizeSpectrumStrip(raw);
    case "wavefront":
      return normalizeWavefront(raw);
    case "particleWave":
      return normalizeParticleWave(raw);
    case "acoustic":
      return normalizeAcoustic(raw);
    case "fieldRegion":
      return normalizeFieldRegion(raw);
    case "parallelPlates":
      return normalizeParallelPlates(raw);
    case "coil":
      return normalizeCoil(raw);
    case "magnet":
      return normalizeMagnet(raw);
    case "rotationArrow":
      return normalizeRotationArrow(raw);
    case "particle":
      return normalizeParticle(raw);
    case "energyLevels":
      return normalizeEnergyLevels(raw);
    case "cro":
      return normalizeCRO(raw);
    case "pivot":
      return normalizePivot(raw);
    case "springBalance":
      return normalizeSpringBalance(raw);
    case "ruler":
      return normalizeRuler(raw);
    case "retortStand":
      return normalizeRetortStand(raw);
    case "hollowArrow":
      return normalizeHollowArrow(raw);
    case "thermometer":
      return normalizeThermometer(raw);
    case "beaker":
      return normalizeBeaker(raw);
    case "pistonCylinder":
      return normalizePistonCylinder(raw);
    case "serpentineCoil":
      return normalizeSerpentineCoil(raw);
    case "eyeCrossSection":
      return normalizeEyeCrossSection(raw);
    case "ultrasoundProbe":
      return normalizeUltrasoundProbe(raw);
    case "celestial":
      return normalizeCelestial(raw);
    case "solenoid3D":
      return normalizeSolenoid3D(raw);
    case "commutator3D":
      return normalizeCommutator3D(raw);
    case "lens3D":
      return normalizeLens3D(raw);
    case "ultrasoundSetup":
      return normalizeUltrasoundSetup(raw);
    case "aScanPlot":
      return normalizeAScanPlot(raw);
    case "labStand3D":
      return normalizeLabStand3D(raw);
    case "meter3D":
      return normalizeMeter3D(raw);
    case "knifeSwitch":
      return normalizeKnifeSwitch(raw);
    case "humanSilhouette":
      return normalizeHumanSilhouette(raw);
    case "analogClock":
      return normalizeAnalogClock(raw);
    case "stamp":
      return normalizeStamp(raw);
    case "isoBox":
      return normalizeIsoBox(raw);
    case "isoCylinder":
      return normalizeIsoCylinder(raw);
    case "isoHelix":
      return normalizeIsoHelix(raw);
    case "isoFiberBundle":
      return normalizeIsoFiberBundle(raw);
    case "spline":
      return normalizeSpline(raw);
    case "pixelGrid":
      return normalizePixelGrid(raw);
    case "callout":
      return normalizeCallout(raw);
    case "subfigure":
      return normalizeSubfigure(raw);
    case "zoomCallout":
      return normalizeZoomCallout(raw);
    default:
      throw new Error(`physics: unknown kind "${kind}"`);
  }
}

export function physicsItemParts(item) {
  if (!item || typeof item !== "object") {
    return { lines: [], polylines: [], circles: [], arcs: [], polygons: [], texts: [] };
  }
  switch (item.kind) {
    case "circuitComponent":
      return circuitComponentParts(item);
    case "wire":
      return wireParts(item);
    case "vector":
      return vectorParts(item);
    case "surface":
      return surfaceParts(item);
    case "block":
      return blockParts(item);
    case "pulley":
      return pulleyParts(item);
    case "spring":
      return springParts(item);
    case "lens":
      return lensParts(item);
    case "ray":
      return rayParts(item);
    case "wave":
      return waveParts(item);
    case "slits":
      return slitsParts(item);
    case "eye":
      return eyeParts(item);
    case "spectrumStrip":
      return spectrumStripParts(item);
    case "wavefront":
      return wavefrontParts(item);
    case "particleWave":
      return particleWaveParts(item);
    case "acoustic":
      return acousticParts(item);
    case "fieldRegion":
      return fieldRegionParts(item);
    case "parallelPlates":
      return parallelPlatesParts(item);
    case "coil":
      return coilParts(item);
    case "magnet":
      return magnetParts(item);
    case "rotationArrow":
      return rotationArrowParts(item);
    case "particle":
      return particleParts(item);
    case "energyLevels":
      return energyLevelsParts(item);
    case "cro":
      return croParts(item);
    case "pivot":
      return pivotParts(item);
    case "springBalance":
      return springBalanceParts(item);
    case "ruler":
      return rulerParts(item);
    case "retortStand":
      return retortStandParts(item);
    case "hollowArrow":
      return hollowArrowParts(item);
    case "thermometer":
      return thermometerParts(item);
    case "beaker":
      return beakerParts(item);
    case "pistonCylinder":
      return pistonCylinderParts(item);
    case "serpentineCoil":
      return serpentineCoilParts(item);
    case "eyeCrossSection":
      return eyeCrossSectionParts(item);
    case "ultrasoundProbe":
      return ultrasoundProbeParts(item);
    case "celestial":
      return celestialParts(item);
    case "solenoid3D":
      return solenoid3DParts(item);
    case "commutator3D":
      return commutator3DParts(item);
    case "lens3D":
      return lens3DParts(item);
    case "ultrasoundSetup":
      return ultrasoundSetupParts(item);
    case "aScanPlot":
      return aScanPlotParts(item);
    case "labStand3D":
      return labStand3DParts(item);
    case "meter3D":
      return meter3DParts(item);
    case "knifeSwitch":
      return knifeSwitchParts(item);
    case "humanSilhouette":
      return humanSilhouetteParts(item);
    case "analogClock":
      return analogClockParts(item);
    case "stamp":
      return stampParts(item);
    case "isoBox":
      return isoBoxParts(item);
    case "isoCylinder":
      return isoCylinderParts(item);
    case "isoHelix":
      return isoHelixParts(item);
    case "isoFiberBundle":
      return isoFiberBundleParts(item);
    case "spline":
      return splineParts(item);
    case "pixelGrid":
      return pixelGridParts(item);
    case "callout":
      return calloutParts(item);
    case "subfigure":
      return subfigureParts(item);
    case "zoomCallout":
      return zoomCalloutParts(item);
    default:
      return { lines: [], polylines: [], circles: [], arcs: [], polygons: [], texts: [] };
  }
}

export function physicsItemBounds(item) {
  const parts = physicsItemParts(item);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const l of parts.lines) {
    add(l.x1, l.y1);
    add(l.x2, l.y2);
  }
  for (const pl of parts.polylines) {
    for (const p of pl.points || []) add(p.x, p.y);
  }
  for (const pg of parts.polygons) {
    for (const p of pg.points || []) add(p.x, p.y);
  }
  for (const c of parts.circles) {
    add(c.cx - c.r, c.cy - c.r);
    add(c.cx + c.r, c.cy + c.r);
  }
  for (const a of parts.arcs) {
    add(a.cx + Math.cos(a.a0) * a.r, a.cy + Math.sin(a.a0) * a.r);
    add(a.cx + Math.cos(a.a1) * a.r, a.cy + Math.sin(a.a1) * a.r);
    // Include cardinal points lying along the arc sweep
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
    const tw = approxTextWidth(t.text || "", fs);
    const anchor = t.anchor || "middle";
    if (anchor === "start") {
      add(t.x, t.y - fs * 0.65);
      add(t.x + tw, t.y + fs * 0.5);
    } else if (anchor === "end") {
      add(t.x - tw, t.y - fs * 0.65);
      add(t.x, t.y + fs * 0.5);
    } else {
      add(t.x - tw / 2, t.y - fs * 0.65);
      add(t.x + tw / 2, t.y + fs * 0.5);
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

export function addPhysicsBounds(item, add) {
  const b = physicsItemBounds(item);
  if (!b) return;
  add(b.minX, b.minY);
  add(b.maxX, b.maxY);
}

/** Mutates a cloned physics item by shifting all world coordinates by (dx, dy). */
export function translatePhysicsItem(item, dx, dy) {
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

function resolveFill(fillKind, inkHex) {
  if (fillKind === "ink") return inkHex;
  if (fillKind === "paper") return "#ffffff";
  if (fillKind === "gray") return "rgba(102,102,102,0.2)";
  if (typeof fillKind === "string" && fillKind.startsWith("grad:")) {
    const gId = `sd-grad-${fillKind.slice(5)}`;
    if (STANDARD_SVG_GRADIENTS[gId]) return `url(#${gId})`;
    return "#dcdcdc";
  }
  if (typeof fillKind === "string" && /^(?:#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\()/.test(fillKind)) {
    return fillKind;
  }
  return "none";
}

function resolveStroke(strokeKind, inkHex) {
  if (strokeKind === "none") return "none";
  if (typeof strokeKind === "string" && /^(?:#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\()/.test(strokeKind)) {
    return strokeKind;
  }
  return inkHex;
}

function dashAttrFor(style, ink) {
  if (!style || style === "solid") return "";
  const arr = ink.dash(style);
  if (!arr || !arr.length) return "";
  return ` stroke-dasharray="${arr.map((d) => d.toFixed(2)).join(" ")}"`;
}

function hasExplicitZ(parts) {
  for (const k of ["polygons", "circles", "lines", "polylines", "arcs", "texts"]) {
    for (const el of parts[k] || []) {
      if (el && el.z != null) return true;
    }
  }
  return false;
}

/**
 * Render one normalized physics item to SVG markup.
 */
export function svgPhysicsItem(item, toS, ink, scale = 2) {
  const parts = physicsItemParts(item);
  const inkHex = elementStroke(item, { fallback: "#111" });
  const baseSw = (Number(ink.stroke) || 1.5) * weightMultiplier(item.weight, 1);
  const itemHalo = item.halo === true;

  const renderPolygon = (pg) => {
    const pts = (pg.points || []).map((p) => {
      const s = toS(p.x, p.y);
      return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
    });
    if (pts.length < 3) return "";
    const fill = resolveFill(pg.fill, inkHex);
    const stroke = resolveStroke(pg.stroke, inkHex);
    const sw = (baseSw * (pg.strokeMult != null ? pg.strokeMult : 1)).toFixed(3);
    const da = stroke === "none" ? "" : dashAttrFor(pg.style, ink);
    return `<polygon points="${pts.join(" ")}" fill="${fill}" stroke="${stroke}"${stroke !== "none" ? ` stroke-width="${sw}" stroke-linejoin="round"` : ""}${da} />\n`;
  };

  const renderCircle = (c) => {
    const sc = toS(c.cx, c.cy);
    const sr = c.r * scale;
    const fill = resolveFill(c.fill, inkHex);
    const strokeMult = c.strokeMult != null ? c.strokeMult : 1;
    const stroke = strokeMult > 0 ? resolveStroke(c.stroke, inkHex) : "none";
    const sw = (baseSw * strokeMult).toFixed(3);
    const da = stroke !== "none" ? dashAttrFor(c.style, ink) : "";
    return `<circle cx="${sc.x.toFixed(2)}" cy="${sc.y.toFixed(2)}" r="${sr.toFixed(2)}" fill="${fill}" stroke="${stroke}"${stroke !== "none" ? ` stroke-width="${sw}"` : ""}${da} />\n`;
  };

  const renderLine = (l) => {
    const a = toS(l.x1, l.y1);
    const b = toS(l.x2, l.y2);
    const swNum = baseSw * (l.strokeMult != null ? l.strokeMult : 1);
    const sw = swNum.toFixed(3);
    const cap = l.cap || (l.style && l.style !== "solid" ? "butt" : "round");
    const da = dashAttrFor(l.style, ink);
    const stroke = resolveStroke(l.stroke, inkHex);
    const useHalo = l.halo === true || (l.halo !== false && itemHalo && l.style === "solid");
    const haloEl = useHalo
      ? `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#ffffff" stroke-width="${(swNum * 2.6).toFixed(3)}" stroke-linecap="round" />\n`
      : "";
    return `${haloEl}<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="${cap}"${da} />\n`;
  };

  const renderPolyline = (pl) => {
    const pts = (pl.points || []).map((p) => {
      const s = toS(p.x, p.y);
      return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
    });
    if (pts.length < 2) return "";
    const swNum = baseSw * (pl.strokeMult != null ? pl.strokeMult : 1);
    const sw = swNum.toFixed(3);
    const cap = pl.linecap || (pl.style && pl.style !== "solid" ? "butt" : "round");
    const da = dashAttrFor(pl.style, ink);
    const tag = pl.closed ? "polygon" : "polyline";
    const fill = pl.fill ? resolveFill(pl.fill, inkHex) : "none";
    const stroke = resolveStroke(pl.stroke, inkHex);
    const useHalo = !pl.closed && (pl.halo === true || (pl.halo !== false && itemHalo));
    const haloEl = useHalo
      ? `<polyline points="${pts.join(" ")}" fill="none" stroke="#ffffff" stroke-width="${(swNum * 2.6).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round" />\n`
      : "";
    return `${haloEl}<${tag} points="${pts.join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="${cap}" stroke-linejoin="round"${da} />\n`;
  };

  const renderArc = (a) => {
    const sr = a.r * scale;
    const p0 = toS(a.cx + Math.cos(a.a0) * a.r, a.cy + Math.sin(a.a0) * a.r);
    const p1 = toS(a.cx + Math.cos(a.a1) * a.r, a.cy + Math.sin(a.a1) * a.r);
    let sweepMag = a.ccw ? a.a0 - a.a1 : a.a1 - a.a0;
    while (sweepMag < 0) sweepMag += Math.PI * 2;
    while (sweepMag > Math.PI * 2 + 1e-9) sweepMag -= Math.PI * 2;
    const large = sweepMag > Math.PI + 1e-9 ? 1 : 0;
    const sweep = a.ccw ? 0 : 1;
    const swNum = baseSw * (a.strokeMult != null ? a.strokeMult : 1);
    const sw = swNum.toFixed(3);
    const da = dashAttrFor(a.style, ink);
    const stroke = resolveStroke(a.stroke, inkHex);
    const dStr = `M${p0.x.toFixed(2)},${p0.y.toFixed(2)} A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}`;
    const useHalo = a.halo === true || (a.halo !== false && itemHalo);
    const haloEl = useHalo
      ? `<path d="${dStr}" fill="none" stroke="#ffffff" stroke-width="${(swNum * 2.6).toFixed(3)}" stroke-linecap="round" />\n`
      : "";
    return `${haloEl}<path d="${dStr}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${da} />\n`;
  };

  const renderText = (t) => {
    const sp = toS(t.x, t.y);
    const fs = ink.fontForSize(t.size || 14);
    const halo = ink.oneToOne
      ? Math.min(2.4, Math.max(0.9, fs * 0.16))
      : Math.max(3.5, fs * 0.28);
    const deg = Number(t.rotate);
    const rotAttr =
      Number.isFinite(deg) && deg !== 0
        ? `transform="rotate(${Math.round(deg * 1000) / 1000}, ${sp.x.toFixed(2)}, ${sp.y.toFixed(2)})"`
        : "";
    const wantItalic =
      t.italic === true
        ? true
        : t.italic === false
          ? false
          : t.italicIfPlain === false
            ? false
            : shouldItalicizePlainText(t.text || "");
    return svgPaintedText({
      text: t.text || "",
      x: sp.x,
      y: sp.y,
      fontPx: fs,
      italicIfPlain: wantItalic,
      bold: !!t.bold,
      anchor: t.anchor || "middle",
      baseline: t.baseline || "middle",
      fill: inkHex,
      halo,
      extra: rotAttr,
    });
  };

  let inner = "";
  if (hasExplicitZ(parts)) {
    const queue = [];
    let seq = 0;
    for (const pg of parts.polygons) queue.push({ k: "pg", el: pg, z: pg.z != null ? pg.z : 0, seq: seq++ });
    for (const c of parts.circles) {
      const defZ = c.fill === "paper" || c.fill === "gray" ? 1 : 4;
      queue.push({ k: "c", el: c, z: c.z != null ? c.z : defZ, seq: seq++ });
    }
    for (const l of parts.lines) queue.push({ k: "l", el: l, z: l.z != null ? l.z : 2, seq: seq++ });
    for (const pl of parts.polylines) queue.push({ k: "pl", el: pl, z: pl.z != null ? pl.z : 3, seq: seq++ });
    for (const a of parts.arcs) queue.push({ k: "a", el: a, z: a.z != null ? a.z : 5, seq: seq++ });
    for (const t of parts.texts) queue.push({ k: "t", el: t, z: t.z != null ? t.z : 100, seq: seq++ });
    queue.sort((a, b) => a.z - b.z || a.seq - b.seq);
    for (const q of queue) {
      if (q.k === "pg") inner += renderPolygon(q.el);
      else if (q.k === "c") inner += renderCircle(q.el);
      else if (q.k === "l") inner += renderLine(q.el);
      else if (q.k === "pl") inner += renderPolyline(q.el);
      else if (q.k === "a") inner += renderArc(q.el);
      else inner += renderText(q.el);
    }
  } else {
    for (const pg of parts.polygons) inner += renderPolygon(pg);
    for (const c of parts.circles) {
      if (c.fill === "paper" || c.fill === "gray") inner += renderCircle(c);
    }
    for (const l of parts.lines) inner += renderLine(l);
    for (const pl of parts.polylines) inner += renderPolyline(pl);
    for (const c of parts.circles) {
      if (c.fill !== "paper" && c.fill !== "gray") inner += renderCircle(c);
    }
    for (const a of parts.arcs) inner += renderArc(a);
    for (const t of parts.texts) inner += renderText(t);
  }

  const attrs = svgDataAttrs(item);
  return `<g data-physics-kind="${item.kind}"${attrs}>\n${inner}</g>\n`;
}
