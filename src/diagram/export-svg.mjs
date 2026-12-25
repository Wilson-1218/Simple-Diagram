/**
 * Headless SVG export for agents (no DOM). White paper, black ink.
 * Covers points, segments, circles, ellipses, sectors (arc strokes),
 * polygon/sector/segment/polyArc/pathFill fills, labels, rightAngles, angleArcs (+ text),
 * lengthLabels (text|dim|arcs), equalMarks (ticks), parallelMarks (chevrons),
 * boxWhiskers (dedicated box-and-whisker plots),
 * barCharts (categories + hatch bars + vertical y-title),
 * coordPlots (axes, arrows, integer ticks, axis names, curves).
 *
 * Ink / marks use a **physical-frame** budget (default 54×40mm): stroke, fonts, and
 * mark geometry are sized in SVG userUnits so that when the viewBox is fitted into
 * that frame, ink stays ~0.4mm / ~8pt. Geometry still follows `scale`; raising
 * `scale` alone does not thicken paper ink (viewBox grows with it).
 */

import {
  normalizeLengthStyle,
  normalizeLengthOrient,
  normalizeLengthStroke,
  lengthStrokeDash,
  lengthOffsetFrame,
  dimMarkParts,
  examDimMarkParts,
  arcsMarkParts,
  endsMarkParts,
  readableEdgeAngle,
} from "./length-mark.mjs";
import {
  normalizeBoxWhisker,
  boxWhiskerParts,
  boxWhiskerDash,
  addBoxWhiskerBounds,
} from "./box-whisker.mjs";
import {
  normalizeBarChart,
  barChartParts,
  addBarChartBounds,
} from "./bar-chart.mjs";
import {
  normalizeFillPattern,
  isPatternedFill,
  patternPrimitivesForPolygon,
  HATCH_INK_PAPER,
} from "./hatch.mjs";
import { fillOutlinePoints, minorArcDelta } from "./path-fill.mjs";
import { addCoordPlotBounds, svgCoordPlot, COORD_PLOT_VIEW_PAD } from "./coord-plot.mjs";
import { parseMathRuns, svgPaintedText } from "./math-text.mjs";
import { arcDraw } from "./angle-arc.mjs";
import { elementShown, elementStroke, resolveFillPaint } from "./appearance.mjs";
import { addStatChartBounds, svgStatChart, svgDataAttrs } from "./stat-charts.mjs";
import { addPhysicsBounds, svgPhysicsItem, STANDARD_SVG_GRADIENTS } from "./physics/index.mjs";
import { shouldItalicizePlainText, weightMultiplier } from "./physics/core.mjs";
import { approxTextWidth } from "./length-mark.mjs";

const PHYSICS_BG_KINDS = new Set(["fieldRegion", "surface", "parallelPlates"]);

/** Exam-figure default embed frame (Paper). */
export const DEFAULT_FRAME_WIDTH_MM = 54;
export const DEFAULT_FRAME_HEIGHT_MM = 40;
export const DEFAULT_MIN_STROKE_MM = 0.4;
export const DEFAULT_LABEL_PT = 8;

const PT_TO_MM = 25.4 / 72;

/** Dash lengths in millimetres (converted via uuPerMm). */
const STYLE_DASH_MM = {
  solid: [],
  dashed: [1.8, 1.35],
  dotted: [0.35, 0.85],
  dashdot: [1.8, 0.75, 0.35, 0.75],
};

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pointMap(doc) {
  const m = new Map();
  for (const p of doc.points || []) m.set(p.id, p);
  return m;
}

function addSectorArcExtrema(sec, pts, add) {
  if (!sec) return;
  const c = pts.get(sec.centerId);
  const s0 = pts.get(sec.startId);
  const s1 = pts.get(sec.endId);
  if (!c || !s0 || !s1) return;
  const r = Math.hypot(s0.x - c.x, s0.y - c.y) || Math.hypot(s1.x - c.x, s1.y - c.y);
  if (!(r > 1e-9)) return;
  const a0 = Math.atan2(s0.y - c.y, s0.x - c.x);
  const a1 = Math.atan2(s1.y - c.y, s1.x - c.x);
  let delta = a1 - a0;
  while (delta <= -Math.PI) delta += Math.PI * 2;
  while (delta > Math.PI) delta -= Math.PI * 2;
  if (sec.reflex && Math.abs(delta) < Math.PI) {
    delta = delta > 0 ? delta - Math.PI * 2 : delta + Math.PI * 2;
  }
  const lo = Math.min(a0, a0 + delta);
  const hi = Math.max(a0, a0 + delta);
  add(c.x + r * Math.cos(a0), c.y + r * Math.sin(a0));
  add(c.x + r * Math.cos(a0 + delta), c.y + r * Math.sin(a0 + delta));
  for (let k = -2; k <= 4; k++) {
    for (const base of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const a = base + k * Math.PI * 2;
      if (a >= lo - 1e-6 && a <= hi + 1e-6) {
        add(c.x + r * Math.cos(a), c.y + r * Math.sin(a));
      }
    }
  }
}

function boundsOf(doc, pad = 24) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const add = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  const pts = pointMap(doc);
  for (const p of pts.values()) add(p.x, p.y);
  for (const lab of doc.labels || []) {
    const p = pts.get(lab.pointId);
    if (!p) continue;
    const x = p.x + (lab.ox || 0);
    const y = p.y + (lab.oy || 0);
    add(x, y);
    // Keep the anchor inside the frame. Extra glyph extent is only added when
    // the caller did not force pad 0 (that path is a pure geometry scale check).
    if (pad > 0) {
      const fs = Number(lab.size) > 0 ? Number(lab.size) : 16;
      const tw = approxTextWidth(lab.text || "", fs);
      const anchor = lab.anchor === "end" ? "end" : lab.anchor === "start" ? "start" : "middle";
      if (anchor === "end") {
        add(x - tw, y - fs * 0.7);
        add(x, y + fs * 0.45);
      } else if (anchor === "start") {
        add(x, y - fs * 0.7);
        add(x + tw, y + fs * 0.45);
      } else {
        add(x - tw / 2, y - fs * 0.7);
        add(x + tw / 2, y + fs * 0.45);
      }
    }
  }
  for (const tx of doc.texts || []) {
    if (!tx || typeof tx !== "object") continue;
    const x = Number(tx.x);
    const y = Number(tx.y);
    add(x, y);
    if (pad > 0) addTextInkBounds(tx, x, y, add);
  }
  for (const sec of doc.sectors || []) addSectorArcExtrema(sec, pts, add);
  for (const f of doc.fills || []) {
    if (!f) continue;
    const outline = fillOutlinePoints(f, (id) => pts.get(id), {
      circle: (id) => (doc.circles || []).find((c) => c.id === id),
    });
    if (outline) for (const p of outline) add(p.x, p.y);
    if (f.kind === "sector" || f.kind === "segment") addSectorArcExtrema(f, pts, add);
  }
  for (const cir of doc.circles || []) {
    const c = pts.get(cir.centerId);
    const t = pts.get(cir.throughId);
    if (!c || !t) continue;
    const r = Math.hypot(t.x - c.x, t.y - c.y);
    add(c.x - r, c.y - r);
    add(c.x + r, c.y + r);
  }
  for (const raw of doc.boxWhiskers || []) {
    if (!elementShown(raw, doc.layers)) continue;
    try {
      addBoxWhiskerBounds(normalizeBoxWhisker(raw), add);
    } catch {
      /* skip corrupt */
    }
  }
  for (const raw of doc.barCharts || []) {
    try {
      if (raw && (raw.kind === "ogive" || raw.kind === "histogram" || raw.kind === "dots" || raw.kind === "stemLeaf")) {
        addStatChartBounds(raw, add);
      } else addBarChartBounds(normalizeBarChart(raw), add);
    } catch {
      /* skip corrupt */
    }
  }
  for (const cp of doc.coordPlots || []) {
    if (!cp || typeof cp !== "object") continue;
    try {
      addCoordPlotBounds(cp, add);
    } catch {
      /* skip corrupt */
    }
  }
  for (const ph of doc.physics || []) {
    if (!ph || typeof ph !== "object") continue;
    try {
      addPhysicsBounds(ph, add);
    } catch {
      /* skip corrupt */
    }
  }
  addLengthLabelBounds(doc, add);
  if (doc.exportCrop) {
    minX = doc.exportCrop.minX;
    minY = doc.exportCrop.minY;
    maxX = doc.exportCrop.maxX;
    maxY = doc.exportCrop.maxY;
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 100;
    maxY = 100;
  }
  return {
    minX: minX - pad,
    minY: minY - pad,
    maxX: maxX + pad,
    maxY: maxY + pad,
  };
}

/**
 * Glyph box used by the auto viewBox. Omit / 0 keeps the historical
 * center-aligned horizontal box. Nonzero rotate (clockwise degrees, y down)
 * turns that box — or the align-aware box — about (x, y).
 */
function addTextInkBounds(tx, x, y, add) {
  const fs = Number(tx.size) > 0 ? Number(tx.size) : 16;
  const tw = approxTextWidth(tx.text || "", fs);
  let align = String(tx.align || "center").toLowerCase();
  if (align === "start") align = "left";
  else if (align === "end") align = "right";
  if (align !== "left" && align !== "right") align = "center";
  let x0;
  let x1;
  if (align === "left") {
    x0 = 0;
    x1 = tw;
  } else if (align === "right") {
    x0 = -tw;
    x1 = 0;
  } else {
    x0 = -tw / 2;
    x1 = tw / 2;
  }
  const y0 = -fs * 0.7;
  const y1 = fs * 0.45;
  const deg = Number(tx.rotate);
  if (!(Number.isFinite(deg) && deg !== 0)) {
    const lx0 = align === "right" ? -tw : -tw / 2;
    const lx1 = align === "left" ? tw : tw / 2;
    add(x + lx0, y + y0);
    add(x + lx1, y + y1);
    return;
  }
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  for (const dx of [x0, x1]) {
    for (const dy of [y0, y1]) {
      add(x + dx * cos - dy * sin, y + dx * sin + dy * cos);
    }
  }
}

function formatRotateDeg(deg) {
  const n = Math.round(Number(deg) * 1000) / 1000;
  return String(n);
}

function hexToRgba(hex, opacity) {
  let h = String(hex || "#666666").replace("#", "");
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = Number.isFinite(Number(opacity)) ? Number(opacity) : 0.2;
  return `rgba(${r},${g},${b},${a})`;
}

/**
 * UserUnits per mm when viewBox (viewW×viewH) is fitted into frameWmm×frameHmm
 * with preserveAspectRatio (uniform scale = min of both axes).
 * Ink uu = physicalMm × uuPerMm.
 */
/**
 * When the world span is large, default 14px type and the default right-angle
 * mark (size 10) grow by max(1, max(worldW, worldH) / 340). Spans of 420 or
 * less stay at 1. Explicit sizes are not passed through this helper.
 * @param {number} worldW
 * @param {number} worldH
 */
export function readableInkScale(worldW, worldH) {
  const span = Math.max(Number(worldW) || 0, Number(worldH) || 0);
  if (!(span > 420)) return 1;
  return Math.max(1, span / 340);
}

/** Editor stroke and dot at view.scale 1 (app.js LINE_WIDTH / POINT_R). */
const CANVAS_LINE_PX = 1.35;
const CANVAS_POINT_R = 3.2;

/**
 * 1:1 with the canvas. UserUnits are world pixels times the export scale.
 * No span/340 factor and no physical-frame enlargement.
 * @param {number} exportScale
 */
function canvasMatchInk(exportScale) {
  const s = Number(exportScale) > 0 ? Number(exportScale) : 1;
  const pxPerMm = (CANVAS_LINE_PX / DEFAULT_MIN_STROKE_MM) * s;
  return {
    oneToOne: true,
    stroke: CANVAS_LINE_PX * s,
    markStroke: CANVAS_LINE_PX * 0.95 * s,
    pointRadius: CANVAS_POINT_R * s,
    uuPerMm: pxPerMm,
    fontForSize(size) {
      const n = Number(size);
      const base = Number.isFinite(n) && n > 0 ? n : 16;
      return base * s;
    },
    mm(n) {
      return Number(n) * pxPerMm;
    },
    dash(style) {
      const mm = STYLE_DASH_MM[style] || [];
      return mm.map((d) => d * pxPerMm);
    },
  };
}

/**
 * Explicit true enables span scaling. Omitted and false stay off, so export
 * matches the canvas. Option false and doc.meta false still win. Option true
 * still wins over a document false. setMeta stores the flag on the document,
 * not on doc.meta.
 * @param {object} doc
 * @param {object} [opts]
 */
function autoScaleTextEnabled(doc, opts) {
  if (opts && opts.autoScaleText === false) return false;
  if (doc && doc.meta && doc.meta.autoScaleText === false) return false;
  if (opts && opts.autoScaleText === true) return true;
  if (doc && doc.meta && doc.meta.autoScaleText === true) return true;
  if (doc && doc.autoScaleText === true) return true;
  return false;
}

/**
 * Text multiplier for export. Default (omitted or false) is 1.
 * Explicit autoScaleText true uses min(2.2, span/420) above a span of 420.
 * @param {object} doc
 * @param {number} span
 * @param {object} [opts]
 */
export function computeExportTextScale(doc, span, opts) {
  if (!autoScaleTextEnabled(doc, opts)) return 1;
  if (!Number.isFinite(span) || span <= 420) return 1;
  return Math.min(2.2, Math.max(1, span / 420));
}

/**
 * World-space extent of length labels, including dim extension ticks and
 * the label width, so the auto viewBox does not clip "96 cm".
 * @param {object} doc
 * @param {(x:number,y:number)=>void} add
 */
function addLengthLabelBounds(doc, add) {
  const pts = pointMap(doc);
  const uu = CANVAS_LINE_PX / DEFAULT_MIN_STROKE_MM;
  for (const ll of doc.lengthLabels || []) {
    if (!ll) continue;
    let a = null;
    let b = null;
    if (ll.segmentId) {
      const seg = (doc.segments || []).find((s) => s.id === ll.segmentId);
      if (seg) {
        a = pts.get(seg.a);
        b = pts.get(seg.b);
      }
    } else if (ll.a && ll.b) {
      a = pts.get(ll.a);
      b = pts.get(ll.b);
    } else if (
      Number.isFinite(Number(ll.x1)) &&
      Number.isFinite(Number(ll.y1)) &&
      Number.isFinite(Number(ll.x2)) &&
      Number.isFinite(Number(ll.y2))
    ) {
      a = { x: Number(ll.x1), y: Number(ll.y1) };
      b = { x: Number(ll.x2), y: Number(ll.y2) };
    }
    if (!a || !b) continue;
    add(a.x, a.y);
    add(b.x, b.y);
    const style = normalizeLengthStyle(ll.style);
    const side = ll.side === -1 ? -1 : 1;
    const offMm = style === "text" ? 2.2 : style === "ends" ? 1.6 : 2.8;
    const frame = lengthOffsetFrame(a, b, side, offMm * uu);
    add(frame.p0.x, frame.p0.y);
    add(frame.p1.x, frame.p1.y);
    if (style === "dim") {
      const tick = Math.max(6, 8 * (uu / 0.75));
      const px = -frame.dy;
      const py = frame.dx;
      add(frame.p0.x - px * tick, frame.p0.y - py * tick);
      add(frame.p0.x + px * tick, frame.p0.y + py * tick);
      add(frame.p1.x - px * tick, frame.p1.y - py * tick);
      add(frame.p1.x + px * tick, frame.p1.y + py * tick);
    }
    const fontSize = Number(ll.size) > 0 ? Number(ll.size) : 16;
    const half = (String(ll.text || "").length * fontSize * 0.55) / 2 + 18;
    const horizontal = normalizeLengthOrient(ll.orient) === "horizontal";
    let tx = horizontal ? 1 : frame.dx;
    let ty = horizontal ? 0 : frame.dy;
    const tlen = Math.hypot(tx, ty) || 1;
    tx /= tlen;
    ty /= tlen;
    add(frame.mx - tx * half, frame.my - ty * half);
    add(frame.mx + tx * half, frame.my + ty * half);
    add(frame.mx - ty * fontSize * 0.7, frame.my + tx * fontSize * 0.7);
    add(frame.mx + ty * fontSize * 0.45, frame.my - tx * fontSize * 0.45);
  }
}

function paperTextHalo(fontPx, ink) {
  const fs = Number(fontPx) || 0;
  if (ink && ink.oneToOne) return Math.min(2.4, Math.max(0.9, fs * 0.16));
  return Math.max(3.5, ink.mm(0.35), fs * 0.28);
}

export function inkUserUnitsPerMm(viewW, viewH, frameWmm, frameHmm) {
  const fw = Math.max(1e-6, Number(frameWmm) || DEFAULT_FRAME_WIDTH_MM);
  const fh = Math.max(1e-6, Number(frameHmm) || DEFAULT_FRAME_HEIGHT_MM);
  const vw = Math.max(1e-6, Number(viewW) || 1);
  const vh = Math.max(1e-6, Number(viewH) || 1);
  return Math.max(vw / fw, vh / fh);
}

/**
 * @param {number} viewW
 * @param {number} viewH
 * @param {{ frameWidthMm?: number, frameHeightMm?: number, minStrokeMm?: number, labelPt?: number }} opts
 */
export function resolveInkBudget(viewW, viewH, opts = {}) {
  const frameWmm =
    opts.frameWidthMm != null ? Number(opts.frameWidthMm) : DEFAULT_FRAME_WIDTH_MM;
  const frameHmm =
    opts.frameHeightMm != null ? Number(opts.frameHeightMm) : DEFAULT_FRAME_HEIGHT_MM;
  const strokeMm =
    opts.minStrokeMm != null ? Number(opts.minStrokeMm) : DEFAULT_MIN_STROKE_MM;
  const labelPt = opts.labelPt != null ? Number(opts.labelPt) : DEFAULT_LABEL_PT;
  const uuPerMm = inkUserUnitsPerMm(viewW, viewH, frameWmm, frameHmm);
  const stroke = Math.max(0.05, strokeMm) * uuPerMm;
  const labelFs = Math.max(1, labelPt) * PT_TO_MM * uuPerMm;
  return {
    frameWmm,
    frameHmm,
    strokeMm,
    labelPt,
    uuPerMm,
    stroke,
    markStroke: stroke * 0.95,
    labelFs,
    /** Map doc label size (baseline 16) → font px in userUnits. */
    fontForSize(size) {
      const s = Number(size);
      const base = Number.isFinite(s) && s > 0 ? s : 16;
      return (base / 16) * labelFs;
    },
    mm(n) {
      return n * uuPerMm;
    },
    dash(style) {
      const mm = STYLE_DASH_MM[style] || [];
      return mm.map((d) => d * uuPerMm);
    },
  };
}

/** Layout slots along a segment so equal / parallel don't stack on midpoint (matches editor). */
function markTAlong(doc, kind, segmentId, group) {
  const hasEqual = (doc.equalMarks || []).some((m) => m.segmentId === segmentId);
  const hasParallel = (doc.parallelMarks || []).some((m) => m.segmentId === segmentId);
  let t = kind === "equal" ? 0.35 : kind === "parallel" ? 0.65 : 0.5;
  if (kind === "equal" && !hasParallel) t = 0.38;
  if (kind === "parallel" && !hasEqual) t = 0.62;
  if (kind === "equal" && hasParallel) t = 0.32;
  if (kind === "parallel" && hasEqual) t = 0.68;
  if ((group || 0) === 1) {
    if (kind === "equal") t -= 0.05;
    if (kind === "parallel") t += 0.05;
  }
  return Math.max(0.18, Math.min(0.82, t));
}

function segmentDrawBasis(seg, pts, tAlong, toS) {
  const a = pts.get(seg.a);
  const b = pts.get(seg.b);
  if (!a || !b) return null;
  const t = tAlong != null ? tAlong : 0.5;
  const wx = a.x + (b.x - a.x) * t;
  const wy = a.y + (b.y - a.y) * t;
  const p = toS(wx, wy);
  let wdx = b.x - a.x,
    wdy = b.y - a.y;
  const wlen = Math.hypot(wdx, wdy) || 1;
  wdx /= wlen;
  wdy /= wlen;
  const q = toS(wx + wdx, wy + wdy);
  let dx = q.x - p.x,
    dy = q.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  return { px: p.x, py: p.y, dx, dy, nx: -dy, ny: dx };
}

/** Textbook parallel chevrons — same geometry as editor drawParallelMark. */
function parallelMarkDrawChevrons(basis, group, side, size, gap) {
  const count = (group || 0) === 0 ? 1 : 2;
  const dir = side === -1 ? -1 : 1;
  const dx = basis.dx * dir;
  const dy = basis.dy * dir;
  const nx = basis.nx;
  const ny = basis.ny;
  const tipX = size * 0.52;
  const backX = -size * 0.42;
  const wingY = size * 0.58;
  const chevrons = [];
  for (let i = 0; i < count; i++) {
    const along = count === 1 ? 0 : (i - (count - 1) / 2) * gap;
    const ox = basis.px + dx * along;
    const oy = basis.py + dy * along;
    const local = [
      { lx: backX, ly: wingY },
      { lx: tipX, ly: 0 },
      { lx: backX, ly: -wingY },
    ];
    chevrons.push(
      local.map(({ lx, ly }) => ({
        x: ox + dx * lx + nx * ly,
        y: oy + dy * lx + ny * ly,
      }))
    );
  }
  return chevrons;
}

/** Equal-length ticks in SVG space (absolute size/gap). */
function equalMarkDrawStrokes(basis, group, side, halfLen, gap) {
  const count = (group || 0) === 0 ? 1 : 2;
  const dir = side === -1 ? -1 : 1;
  const strokes = [];
  for (let i = 0; i < count; i++) {
    const along = count === 1 ? 0 : (i - (count - 1) / 2) * gap;
    const cx = basis.px + basis.dx * along * dir;
    const cy = basis.py + basis.dy * along * dir;
    strokes.push({
      x0: cx - basis.nx * halfLen,
      y0: cy - basis.ny * halfLen,
      x1: cx + basis.nx * halfLen,
      y1: cy + basis.ny * halfLen,
    });
  }
  return strokes;
}

function svgArrowHead(tipX, tipY, dirX, dirY, size, halfW, fillHex = "#111") {
  const len = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / len;
  const uy = dirY / len;
  const px = -uy;
  const py = ux;
  const back = size;
  const half = halfW != null ? halfW : size * 0.45;
  const x1 = tipX - ux * back + px * half;
  const y1 = tipY - uy * back + py * half;
  const x2 = tipX - ux * back - px * half;
  const y2 = tipY - uy * back - py * half;
  return `<polygon points="${tipX.toFixed(2)},${tipY.toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)} ${x2.toFixed(2)},${y2.toFixed(2)}" fill="${fillHex}" stroke="none"/>\n`;
}

/**
 * Angle-number radius: prefer ~0.55× arc; when the arc is tiny vs font, sit outside.
 * @param {number} rad arc radius in userUnits
 * @param {number} fontPx
 * @returns {number}
 */
export function angleLabelRadius(rad, fontPx) {
  const r = Math.max(0, Number(rad) || 0);
  const fs = Math.max(1, Number(fontPx) || 1);
  const prefer = r * 0.55;
  // Half-glyph from prefer reaches/crosses the arc → sit outside (tiny arcs).
  if (prefer + fs * 0.5 >= r) return r + fs * 0.55;
  return prefer;
}

/**
 * @param {object} ll
 * @param {object} doc
 * @param {Map<string, object>} pts
 * @param {(x:number,y:number)=>{x:number,y:number}} toS
 * @param {ReturnType<typeof resolveInkBudget>} ink
 */
function svgLengthLabel(ll, doc, pts, toS, ink, inkHex = "#111", coordScale = 1) {
  let aw = null;
  let bw = null;
  if (ll.segmentId) {
    const seg = (doc.segments || []).find((s) => s.id === ll.segmentId);
    if (seg) {
      aw = pts.get(seg.a);
      bw = pts.get(seg.b);
    }
  } else if (ll.a && ll.b) {
    aw = pts.get(ll.a);
    bw = pts.get(ll.b);
  } else if (
    Number.isFinite(Number(ll.x1)) &&
    Number.isFinite(Number(ll.y1)) &&
    Number.isFinite(Number(ll.x2)) &&
    Number.isFinite(Number(ll.y2))
  ) {
    aw = { x: Number(ll.x1), y: Number(ll.y1) };
    bw = { x: Number(ll.x2), y: Number(ll.y2) };
  }
  if (!aw || !bw) return "";
  const a = toS(aw.x, aw.y);
  const b = toS(bw.x, bw.y);
  const style = normalizeLengthStyle(ll.style);
  const orient = normalizeLengthOrient(ll.orient);
  const fontPx = ink.fontForSize(ll.size);
  const side = ll.side === -1 ? -1 : 1;
  // Prefer explicit mm offsets for readability on paper.
  const offMm = style === "text" ? 2.2 : style === "ends" ? 1.6 : 2.8;
  const frame = lengthOffsetFrame(a, b, side, ink.mm(offMm));
  const ang = orient === "horizontal" ? 0 : frame.angle || readableEdgeAngle(frame.dx, frame.dy);
  const lw = Number(ink.markStroke).toFixed(3);
  let out = "";
  let lx = frame.mx;
  let ly = frame.my;
  // dim/arcs/ends helpers size ticks relative to `sc` (old scale*0.75); 1 design unit ≈ 1mm.
  const designSc = ink.mm(1) / 0.75;
  if (style === "dim") {
    const parts = dimMarkParts(frame, fontPx, ll.text || "", designSc);
    const { tick0, tick1, lineA, lineB, arrow0, arrow1 } = parts;
    // Fixed world size. coordScale only maps into toS user units.
    // Do not multiply by textScale, designSc, uuPerMm, or exportScale.
    const headLen = DIM_ARROW_HEAD_LEN * coordScale;
    const headHalf = DIM_ARROW_HEAD_HALF * coordScale;
    const shaft0x = frame.p0.x + frame.dx * headLen;
    const shaft0y = frame.p0.y + frame.dy * headLen;
    const shaft1x = frame.p1.x - frame.dx * headLen;
    const shaft1y = frame.p1.y - frame.dy * headLen;
    out += `<line x1="${tick0.x0.toFixed(2)}" y1="${tick0.y0.toFixed(2)}" x2="${tick0.x1.toFixed(2)}" y2="${tick0.y1.toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
    out += `<line x1="${tick1.x0.toFixed(2)}" y1="${tick1.y0.toFixed(2)}" x2="${tick1.x1.toFixed(2)}" y2="${tick1.y1.toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
    out += `<line x1="${shaft0x.toFixed(2)}" y1="${shaft0y.toFixed(2)}" x2="${lineA.x1.toFixed(2)}" y2="${lineA.y1.toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
    out += `<line x1="${lineB.x0.toFixed(2)}" y1="${lineB.y0.toFixed(2)}" x2="${shaft1x.toFixed(2)}" y2="${shaft1y.toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
    out += svgArrowHead(arrow0.tip.x, arrow0.tip.y, arrow0.dir.x, arrow0.dir.y, headLen, headHalf, inkHex);
    out += svgArrowHead(arrow1.tip.x, arrow1.tip.y, arrow1.dir.x, arrow1.dir.y, headLen, headHalf, inkHex);
    lx = parts.label.x;
    ly = parts.label.y;
  } else if (style === "exam-dim") {
    const parts = examDimMarkParts(frame, fontPx, ll.text || "", designSc);
    const { tick0, tick1, lineA, lineB, arrow0, arrow1 } = parts;
    const fineLw = (Number(ink.markStroke) * 0.85).toFixed(3);
    const headLen = Math.max(5.5, DIM_ARROW_HEAD_LEN * 0.95 * coordScale);
    const headHalf = Math.max(2.0, DIM_ARROW_HEAD_HALF * 0.72 * coordScale);
    // Compact symmetric end ticks (max ~5mm total, never stilt-like)
    const maxTick = ink.mm(2.2);
    const clampTick = (tk) => {
      const mx = (tk.x0 + tk.x1) / 2, my = (tk.y0 + tk.y1) / 2;
      const hx = (tk.x1 - tk.x0) / 2, hy = (tk.y1 - tk.y0) / 2;
      const l = Math.hypot(hx, hy) || 1;
      const k = Math.min(1, maxTick / l);
      return { x0: mx - hx * k, y0: my - hy * k, x1: mx + hx * k, y1: my + hy * k };
    };
    const t0 = clampTick(tick0);
    const t1 = clampTick(tick1);
    const a0StartX = arrow0.tip.x - arrow0.dir.x * (headLen * 0.85);
    const a0StartY = arrow0.tip.y - arrow0.dir.y * (headLen * 0.85);
    const a1EndX = arrow1.tip.x - arrow1.dir.x * (headLen * 0.85);
    const a1EndY = arrow1.tip.y - arrow1.dir.y * (headLen * 0.85);
    out += `<line x1="${t0.x0.toFixed(2)}" y1="${t0.y0.toFixed(2)}" x2="${t0.x1.toFixed(2)}" y2="${t0.y1.toFixed(2)}" stroke="${inkHex}" stroke-width="${fineLw}"/>\n`;
    out += `<line x1="${t1.x0.toFixed(2)}" y1="${t1.y0.toFixed(2)}" x2="${t1.x1.toFixed(2)}" y2="${t1.y1.toFixed(2)}" stroke="${inkHex}" stroke-width="${fineLw}"/>\n`;
    out += `<line x1="${a0StartX.toFixed(2)}" y1="${a0StartY.toFixed(2)}" x2="${lineA.x1.toFixed(2)}" y2="${lineA.y1.toFixed(2)}" stroke="${inkHex}" stroke-width="${fineLw}"/>\n`;
    out += `<line x1="${lineB.x0.toFixed(2)}" y1="${lineB.y0.toFixed(2)}" x2="${a1EndX.toFixed(2)}" y2="${a1EndY.toFixed(2)}" stroke="${inkHex}" stroke-width="${fineLw}"/>\n`;
    out += svgArrowHead(arrow0.tip.x, arrow0.tip.y, arrow0.dir.x, arrow0.dir.y, headLen, headHalf, inkHex);
    out += svgArrowHead(arrow1.tip.x, arrow1.tip.y, arrow1.dir.x, arrow1.dir.y, headLen, headHalf, inkHex);
    lx = parts.label.x;
    ly = parts.label.y;
  } else if (style === "arcs") {
    const parts = arcsMarkParts(frame, fontPx, ll.text || "", designSc);
    const dash = lengthStrokeDash(normalizeLengthStroke(ll.stroke), designSc);
    const dashAttr = dash.length
      ? ` stroke-dasharray="${dash.map((n) => n.toFixed(2)).join(" ")}"`
      : "";
    const qPath = (q) =>
      `M${q.x0.toFixed(2)},${q.y0.toFixed(2)} Q${q.cx.toFixed(2)},${q.cy.toFixed(2)} ${q.x1.toFixed(2)},${q.y1.toFixed(2)}`;
    out += `<path d="${qPath(parts.arcA)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round"${dashAttr}/>\n`;
    out += `<path d="${qPath(parts.arcB)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round"${dashAttr}/>\n`;
    lx = parts.label.x;
    ly = parts.label.y;
  } else if (style === "ends") {
    const onSeg = lengthOffsetFrame(a, b, side, 0);
    const parts = endsMarkParts(onSeg, fontPx, ll.text || "", designSc);
    const qPath = (q) =>
      `M${q.x0.toFixed(2)},${q.y0.toFixed(2)} Q${q.cx.toFixed(2)},${q.cy.toFixed(2)} ${q.x1.toFixed(2)},${q.y1.toFixed(2)}`;
    for (const mark of [parts.mark0, parts.mark1]) {
      out += `<path d="${qPath(mark.left)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round"/>\n`;
      out += `<path d="${qPath(mark.right)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round"/>\n`;
    }
    lx = parts.label.x;
    ly = parts.label.y;
  }
  const deg = (ang * 180) / Math.PI;
  const halo = paperTextHalo(fontPx, ink);
  const rawText = ll.text || "";
  const italicPlain = style === "exam-dim" ? shouldItalicizePlainText(rawText) : true;
  if (parseMathRuns(rawText)) {
    const tf = `translate(${lx.toFixed(2)} ${ly.toFixed(2)}) rotate(${deg.toFixed(2)})`;
    out += `<g transform="${tf}">\n`;
    out += svgPaintedText({
      text: rawText,
      x: 0,
      y: 0,
      fontPx,
      italicIfPlain: italicPlain,
      anchor: "middle",
      baseline: "middle",
      fill: inkHex,
      halo,
    });
    out += `</g>\n`;
  } else {
    const tf = `translate(${lx.toFixed(2)} ${ly.toFixed(2)}) rotate(${deg.toFixed(2)})`;
    const common =
      `transform="${tf}" text-anchor="middle" dominant-baseline="middle" ` +
      `font-family="STIX Two Text, Times New Roman, serif" font-style="${italicPlain ? "italic" : "normal"}" font-size="${fontPx.toFixed(1)}"`;
    out += `<text ${common} fill="${inkHex}" stroke="#ffffff" stroke-width="${halo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill">${escapeXml(rawText)}</text>\n`;
  }
  const attrs = svgDataAttrs(ll);
  return attrs ? `<g${attrs}>\n${out}</g>\n` : out;
}

/** Reference geometry span. Smaller figures thin export ink by span/320. */
export const REF_STROKE_SPAN = 320;
/** Floor so a tiny figure does not disappear. Packet code sample, not the 0.45 table cell. */
export const STROKE_SCALE_FLOOR = 0.48;
/** World-unit collinear distance and minimum overlap. Touching endpoints do not merge. */
export const COLLINEAR_EPS = 0.5;
/** Dimension arrow, world units. Width is 2 × half. Not scaled by text or export. */
export const DIM_ARROW_HEAD_LEN = 7.5;
export const DIM_ARROW_HEAD_HALF = 3.2;
/** Large-sheet stroke boost: viewBox span above this (world units) thickens 1.5px ink. */
export const EXPORT_SPAN_BOOST_REF = 1400;
export const EXPORT_SPAN_BOOST_CAP = 2.4;

/**
 * 1 below the reference span. Above it, min(cap, span/ref).
 * Pass the viewBox in world units (SVG viewBox ÷ opts.scale).
 * @param {number} vbW
 * @param {number} vbH
 */
export function exportSpanBoost(vbW, vbH) {
  const span = Math.max(Number(vbW) || 0, Number(vbH) || 0);
  if (!(span > EXPORT_SPAN_BOOST_REF)) return 1;
  return Math.min(EXPORT_SPAN_BOOST_CAP, span / EXPORT_SPAN_BOOST_REF);
}

/**
 * Scale applied to export stroke widths when the tight geometry span is under 320.
 * Span >= 320 (or an empty figure) stays 1. Does not touch text scale.
 * @param {number} geomSpan
 */
export function smallSpanStrokeScale(geomSpan) {
  const span = Number(geomSpan);
  if (!Number.isFinite(span) || span >= REF_STROKE_SPAN) return 1;
  return Math.max(STROKE_SCALE_FLOOR, Math.max(span, 1) / REF_STROKE_SPAN);
}

function geometrySpan(doc) {
  const tight = boundsOf(doc, 0);
  const w = tight.maxX - tight.minX;
  const h = tight.maxY - tight.minY;
  if (!Number.isFinite(w) || !Number.isFinite(h)) return REF_STROKE_SPAN;
  return Math.max(w, h, 1);
}

function sameSegmentInk(a, b) {
  return (a.style || "solid") === (b.style || "solid") && (a.role || "") === (b.role || "") && (a.color || "") === (b.color || "");
}

function segmentLength(s) {
  return Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
}

function endpointsWithin(a, b, eps) {
  const near = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2) < eps;
  const forward = near(a.x1, a.y1, b.x1, b.y1) && near(a.x2, a.y2, b.x2, b.y2);
  const reverse = near(a.x1, a.y1, b.x2, b.y2) && near(a.x2, a.y2, b.x1, b.y1);
  return forward || reverse;
}

/**
 * Merge only when all four endpoints match within eps (either direction),
 * or the segments are strictly collinear and their projections overlap.
 * Collinear means the cross product and both perpendicular distances are
 * within eps. Equal slope alone never merges a parallel edge.
 * A shared endpoint alone is not overlap.
 */
function segmentsCollinearOverlap(a, b, eps) {
  if (endpointsWithin(a, b, eps)) return true;
  const adx = a.x2 - a.x1;
  const ady = a.y2 - a.y1;
  const alen = Math.hypot(adx, ady);
  const bdx = b.x2 - b.x1;
  const bdy = b.y2 - b.y1;
  const blen = Math.hypot(bdx, bdy);
  if (alen < 1e-9 || blen < 1e-9) return false;
  // |a × b| / |a| is |b|·|sin θ| in the same units as the coordinates.
  const crossPx = Math.abs(adx * bdy - ady * bdx) / alen;
  if (crossPx > eps) return false;
  const aux = adx / alen;
  const auy = ady / alen;
  const dist = (px, py) => Math.abs((px - a.x1) * -auy + (py - a.y1) * aux);
  if (dist(b.x1, b.y1) > eps || dist(b.x2, b.y2) > eps) return false;
  const proj = (px, py) => (px - a.x1) * aux + (py - a.y1) * auy;
  const b0 = Math.min(proj(b.x1, b.y1), proj(b.x2, b.y2));
  const b1 = Math.max(proj(b.x1, b.y1), proj(b.x2, b.y2));
  const lo = Math.max(0, b0);
  const hi = Math.min(alen, b1);
  return hi - lo > eps;
}

function segmentEnvelope(items) {
  let axis = items[0];
  for (const s of items) if (segmentLength(s) > segmentLength(axis)) axis = s;
  const dx = axis.x2 - axis.x1;
  const dy = axis.y2 - axis.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  let minT = Infinity;
  let maxT = -Infinity;
  let minP = null;
  let maxP = null;
  for (const s of items) {
    for (const p of [
      { x: s.x1, y: s.y1 },
      { x: s.x2, y: s.y2 },
    ]) {
      const t = (p.x - axis.x1) * ux + (p.y - axis.y1) * uy;
      if (t < minT) {
        minT = t;
        minP = p;
      }
      if (t > maxT) {
        maxT = t;
        maxP = p;
      }
    }
  }
  return { x1: minP.x, y1: minP.y, x2: maxP.x, y2: maxP.y };
}

/**
 * Draw-only union of collinear overlapping strokes. Does not mutate inputs.
 * Same style, role, and color only. Chains (AB covering AM and MB) become one envelope.
 * @param {Array<{id?: string, x1: number, y1: number, x2: number, y2: number, style?: string, role?: string, color?: string}>} strokes
 * @param {number} [eps]
 * @returns {{ strokes: object[], removed: Array<{id?: string, keptId?: string}> }}
 */
export function mergeCollinearSegments(strokes, eps = COLLINEAR_EPS) {
  const list = strokes || [];
  const n = list.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const unite = (i, j) => {
    const a = find(i);
    const b = find(j);
    if (a !== b) parent[b] = a;
  };
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (!sameSegmentInk(list[i], list[j])) continue;
      if (segmentsCollinearOverlap(list[i], list[j], eps)) unite(i, j);
    }
  }
  const clusters = new Map();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    if (!clusters.has(root)) clusters.set(root, []);
    clusters.get(root).push(i);
  }
  const emitted = new Set();
  const out = [];
  const removed = [];
  for (let i = 0; i < n; i++) {
    const root = find(i);
    if (emitted.has(root)) continue;
    emitted.add(root);
    const items = clusters.get(root).map((k) => list[k]);
    if (items.length === 1) {
      out.push({ ...items[0], sourceIds: [items[0].id].filter((id) => id != null) });
      continue;
    }
    const env = segmentEnvelope(items);
    let keeper = items[0];
    for (const s of items) if (segmentLength(s) > segmentLength(keeper) + 1e-9) keeper = s;
    for (const s of items) {
      if (s === keeper) continue;
      removed.push({ id: s.id, keptId: keeper.id });
    }
    out.push({
      ...keeper,
      x1: env.x1,
      y1: env.y1,
      x2: env.x2,
      y2: env.y2,
      sourceIds: items.map((s) => s.id).filter((id) => id != null),
      removedIds: items.filter((s) => s !== keeper).map((s) => s.id),
    });
  }
  return { strokes: out, removed };
}

/**
 * @param {object} doc
 * @param {{
 *   scale?: number,
 *   pad?: number,
 *   hidePoints?: boolean,
 *   frameWidthMm?: number,
 *   frameHeightMm?: number,
 *   minStrokeMm?: number,
 *   labelPt?: number,
 *   autoScaleText?: boolean,
 *   normalizeStroke?: boolean,
 *   pixelWidth?: number,
 *   pixelHeight?: number,
 * }} [opts]
 * @returns {string} SVG markup
 */
export function documentToSvg(doc, opts = {}) {
  const scale = opts.scale != null ? Number(opts.scale) : 2;
  const hasCoord = Array.isArray(doc.coordPlots) && doc.coordPlots.some((p) => p && typeof p === "object");
  // Coord plots use the tight 16px margin (packet 16–20). Every other figure keeps 24.
  const pad = opts.pad != null ? Number(opts.pad) : hasCoord ? COORD_PLOT_VIEW_PAD : 24;
  const hidePoints =
    opts.hidePoints != null ? !!opts.hidePoints : doc.hideExportPoints !== false;
  const b = boundsOf(doc, pad / scale);
  const worldW = b.maxX - b.minX;
  const worldH = b.maxY - b.minY;
  // Omitted autoScaleText is canvas 1:1. Explicit true multiplies every
  // font by computeExportTextScale (span/420, cap 2.2). Strokes stay on spanNorm.
  const textScale = computeExportTextScale(doc, Math.max(worldW, worldH), opts);
  const defaultFont = 14;
  const w = Math.max(40, worldW * scale);
  const h = Math.max(40, worldH * scale);
  const toS = (x, y) => ({
    x: (x - b.minX) * scale,
    y: (y - b.minY) * scale,
  });
  // opts.scale enlarges coordinates, the viewBox, and the outer width/height.
  // Geometry stroke-width and stroke-dasharray stay free of opts.scale:
  // main 1.5 × spanNorm × spanBoost, aux 1.2 × spanNorm.
  // spanNorm is max(0.48, span/320) below 320 and 1 otherwise, including
  // when autoScaleText is false. spanBoost uses the world viewBox
  // (SVG viewBox ÷ opts.scale) and stays 1 until that span exceeds 1400.
  // Fonts, point radius, and millimetre offsets still follow the ink budget.
  let ink = canvasMatchInk(scale);
  if (textScale !== 1) {
    const inner = ink.fontForSize.bind(ink);
    ink = {
      ...ink,
      fontForSize(size) {
        return inner(size) * textScale;
      },
    };
  }
  const spanNorm = opts.normalizeStroke !== false ? smallSpanStrokeScale(geometrySpan(doc)) : 1;
  const spanBoost = exportSpanBoost(worldW, worldH);
  const mainStrokeW =
    spanBoost > 1
      ? +((1.5 * spanNorm * spanBoost).toFixed(2))
      : +((1.5 * spanNorm).toFixed(3));
  const auxStrokeW = +(1.2 * spanNorm).toFixed(3);
  const dashUnit = mainStrokeW / DEFAULT_MIN_STROKE_MM;
  ink = {
    ...ink,
    stroke: mainStrokeW,
    markStroke: auxStrokeW,
    dash(style) {
      const mm = STYLE_DASH_MM[style] || [];
      return mm.map((d) => d * dashUnit);
    },
  };
  const pts = pointMap(doc);
  const layers = doc.layers || {};
  const helpersShow = layers.helpersShow !== false;
  const shown = (el) => elementShown(el, layers);
  const strokeOf = (el, fallback = "#111") => elementStroke(el, { fallback });
  const sw = spanBoost > 1 ? ink.stroke.toFixed(2) : ink.stroke.toFixed(3);
  const markLw = ink.markStroke.toFixed(3);

  let body = "";
  let defs = "";
  let hatchClipSeq = 0;

  const polylinePath = (screenPts) => {
    if (!screenPts || screenPts.length < 2) return "";
    let d = `M${screenPts[0].x.toFixed(2)},${screenPts[0].y.toFixed(2)}`;
    for (let i = 1; i < screenPts.length; i++) {
      d += ` L${screenPts[i].x.toFixed(2)},${screenPts[i].y.toFixed(2)}`;
    }
    return `${d} Z`;
  };

  /**
   * Solid fills are painted in document order, after any earlier hatch group.
   * Clip paths live in defs so they cannot paint over a later solid sector.
   */
  const emitFillPath = (f, d, screenPts) => {
    if (!d || !shown(f)) return;
    const paint = resolveFillPaint(f, { dark: false });
    const pattern = normalizeFillPattern(f.pattern);
    if (pattern !== "solid") {
      const clipId = `hatchclip${hatchClipSeq++}`;
      const spacing = Math.max(2, Number(f.hatchSpacing) || 8) * scale;
      const prims = patternPrimitivesForPolygon(screenPts, pattern, { spacing });
      const strokeCol = paint.color || HATCH_INK_PAPER;
      const opAttr = paint.opacity < 0.999 ? ` opacity="${paint.opacity.toFixed(3)}"` : "";
      const patSw = (Number(sw) * 0.85).toFixed(3);
      defs += `<clipPath id="${clipId}"><path d="${d}" /></clipPath>\n`;
      body += `<g clip-path="url(#${clipId})"${opAttr}${svgDataAttrs(f)}>\n`;
      for (const s of prims.lines) {
        body += `<line x1="${s.x1.toFixed(2)}" y1="${s.y1.toFixed(2)}" x2="${s.x2.toFixed(2)}" y2="${s.y2.toFixed(2)}" stroke="${strokeCol}" stroke-width="${patSw}" stroke-linecap="butt" />\n`;
      }
      for (const dot of prims.dots) {
        body += `<circle cx="${dot.cx.toFixed(2)}" cy="${dot.cy.toFixed(2)}" r="${dot.r.toFixed(2)}" fill="${strokeCol}" stroke="none" />\n`;
      }
      body += `</g>\n`;
    } else {
      const fill = hexToRgba(paint.color, paint.opacity);
      body += `<path d="${d}" fill="${fill}" stroke="none"${svgDataAttrs(f)} />\n`;
    }
  };

  const circleOf = (id) => (doc.circles || []).find((c) => c.id === id);

  for (const f of doc.fills || []) {
    const kind =
      f.kind === "sector" ||
      f.kind === "segment" ||
      f.kind === "polyArc" ||
      f.kind === "pathFill"
        ? f.kind
        : "polygon";
    const hatchWanted = isPatternedFill(f.pattern);
    if (hatchWanted && kind !== "polygon") {
      const outline = fillOutlinePoints(f, (id) => pts.get(id), { circle: circleOf });
      if (outline && outline.length >= 3) {
        const screenPts = outline.map((p) => toS(p.x, p.y));
        emitFillPath(f, polylinePath(screenPts), screenPts);
        continue;
      }
    }
    if (kind === "pathFill" && Array.isArray(f.edges) && f.edges.length >= 2) {
      let d = "";
      let ok = true;
      let started = false;
      const screenPts = [];
      for (const e of f.edges) {
        if (!e) {
          ok = false;
          break;
        }
        if (e.type === "line") {
          const a = pts.get(e.a);
          const bpt = pts.get(e.b);
          if (!a || !bpt) {
            ok = false;
            break;
          }
          const sa = toS(a.x, a.y);
          const sb = toS(bpt.x, bpt.y);
          screenPts.push(sa, sb);
          if (!started) {
            d += `M${sa.x.toFixed(2)},${sa.y.toFixed(2)}`;
            started = true;
          }
          d += ` L${sb.x.toFixed(2)},${sb.y.toFixed(2)}`;
        } else if (e.type === "arc") {
          const c = pts.get(e.centerId);
          const s0 = pts.get(e.from);
          const s1 = pts.get(e.to);
          if (!c || !s0 || !s1) {
            ok = false;
            break;
          }
          const r = Math.hypot(s0.x - c.x, s0.y - c.y) || Math.hypot(s1.x - c.x, s1.y - c.y);
          const ang0 = Math.atan2(s0.y - c.y, s0.x - c.x);
          const ang1 = Math.atan2(s1.y - c.y, s1.x - c.x);
          const delta = minorArcDelta(ang0, ang1);
          const large = Math.abs(delta) > Math.PI ? 1 : 0;
          // dTheta < 0 → counterclockwise about the given center (sweep 0).
          // sweep 1 would pick the center mirrored across the chord.
          const sweep = delta < 0 ? 0 : 1;
          const p0 = toS(s0.x, s0.y);
          const p1 = toS(s1.x, s1.y);
          screenPts.push(p0, p1);
          const sr = r * scale;
          if (!started) {
            d += `M${p0.x.toFixed(2)},${p0.y.toFixed(2)}`;
            started = true;
          }
          d += ` A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}`;
        } else {
          ok = false;
          break;
        }
      }
      if (ok && started) emitFillPath(f, `${d} Z`, screenPts);
    } else if (kind === "polygon" && Array.isArray(f.pointIds) && f.pointIds.length >= 3) {
      const screenPts = [];
      let ok = true;
      let d = "";
      for (let i = 0; i < f.pointIds.length; i++) {
        const p = pts.get(f.pointIds[i]);
        if (!p) {
          ok = false;
          break;
        }
        const s = toS(p.x, p.y);
        screenPts.push(s);
        d += i === 0 ? `M${s.x.toFixed(2)},${s.y.toFixed(2)}` : ` L${s.x.toFixed(2)},${s.y.toFixed(2)}`;
      }
      if (ok) emitFillPath(f, `${d} Z`, screenPts);
    } else if (kind === "polyArc" && Array.isArray(f.pointIds) && f.pointIds.length >= 2) {
      const c = pts.get(f.centerId) || (f.circleId
        ? (() => {
            const cir = (doc.circles || []).find((x) => x.id === f.circleId);
            return cir ? pts.get(cir.centerId) : null;
          })()
        : null);
      const s0 = pts.get(f.startId);
      const s1 = pts.get(f.endId);
      if (c && s0 && s1) {
        const r = Math.hypot(s0.x - c.x, s0.y - c.y) || Math.hypot(s1.x - c.x, s1.y - c.y);
        const ang0 = Math.atan2(s0.y - c.y, s0.x - c.x);
        const ang1 = Math.atan2(s1.y - c.y, s1.x - c.x);
        let delta = ang1 - ang0;
        while (delta <= -Math.PI) delta += Math.PI * 2;
        while (delta > Math.PI) delta -= Math.PI * 2;
        const large = Math.abs(delta) > Math.PI ? 1 : 0;
        const sweep = delta < 0 ? 0 : 1;
        const sr = r * scale;
        let d = "";
        let ok = true;
        const screenPts = [];
        for (let i = 0; i < f.pointIds.length; i++) {
          const p = pts.get(f.pointIds[i]);
          if (!p) {
            ok = false;
            break;
          }
          const s = toS(p.x, p.y);
          screenPts.push(s);
          d += i === 0 ? `M${s.x.toFixed(2)},${s.y.toFixed(2)}` : ` L${s.x.toFixed(2)},${s.y.toFixed(2)}`;
        }
        if (ok) {
          const a1 = toS(s1.x, s1.y);
          screenPts.push(a1);
          d += ` A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${a1.x.toFixed(2)},${a1.y.toFixed(2)} Z`;
          emitFillPath(f, d, screenPts);
        }
      }
    } else if (kind === "sector" || kind === "segment") {
      const c = pts.get(f.centerId) || (f.circleId
        ? (() => {
            const cir = (doc.circles || []).find((x) => x.id === f.circleId);
            return cir ? pts.get(cir.centerId) : null;
          })()
        : null);
      const s0 = pts.get(f.startId);
      const s1 = pts.get(f.endId);
      if (c && s0 && s1) {
        const r = Math.hypot(s0.x - c.x, s0.y - c.y) || Math.hypot(s1.x - c.x, s1.y - c.y);
        const sc = toS(c.x, c.y);
        const a0 = toS(s0.x, s0.y);
        const a1 = toS(s1.x, s1.y);
        const sr = r * scale;
        const ang0 = Math.atan2(s0.y - c.y, s0.x - c.x);
        const ang1 = Math.atan2(s1.y - c.y, s1.x - c.x);
        let delta = ang1 - ang0;
        while (delta <= -Math.PI) delta += Math.PI * 2;
        while (delta > Math.PI) delta -= Math.PI * 2;
        const large = Math.abs(delta) > Math.PI ? 1 : 0;
        const sweep = delta < 0 ? 0 : 1;
        if (kind === "sector") {
          emitFillPath(
            f,
            `M${sc.x.toFixed(2)},${sc.y.toFixed(2)} L${a0.x.toFixed(2)},${a0.y.toFixed(2)} A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${a1.x.toFixed(2)},${a1.y.toFixed(2)} Z`,
            [sc, a0, a1]
          );
        } else {
          emitFillPath(
            f,
            `M${a0.x.toFixed(2)},${a0.y.toFixed(2)} A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${a1.x.toFixed(2)},${a1.y.toFixed(2)} L${a0.x.toFixed(2)},${a0.y.toFixed(2)} Z`,
            [a0, a1]
          );
        }
      }
    }
  }

  // Full circles — always emit when present. Same-centre/same-radius arcs are additive
  // (e.g. Part B Q2: three full circles + arcs between intersection points).
  for (const cir of doc.circles || []) {
    if (!shown(cir)) continue;
    const c = pts.get(cir.centerId);
    const t = pts.get(cir.throughId);
    if (!c || !t) continue;
    const r = Math.hypot(t.x - c.x, t.y - c.y);
    const sc = toS(c.x, c.y);
    const rs = r * scale;
    const dash = ink.dash(cir.style);
    const da = dash.length
      ? ` stroke-dasharray="${dash.map((d) => d.toFixed(2)).join(" ")}"`
      : "";
    body += `<circle cx="${sc.x.toFixed(2)}" cy="${sc.y.toFixed(2)}" r="${rs.toFixed(2)}" fill="none" stroke="${strokeOf(cir)}" stroke-width="${sw}"${da}${svgDataAttrs(cir)} />\n`;
  }

  for (const sec of doc.sectors || []) {
    if (!shown(sec)) continue;
    const c = pts.get(sec.centerId);
    const s0 = pts.get(sec.startId);
    const s1 = pts.get(sec.endId);
    if (!c || !s0 || !s1) continue;
    const r = Math.hypot(s0.x - c.x, s0.y - c.y) || Math.hypot(s1.x - c.x, s1.y - c.y);
    const a0 = Math.atan2(s0.y - c.y, s0.x - c.x);
    const a1 = Math.atan2(s1.y - c.y, s1.x - c.x);
    let delta = a1 - a0;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    // Prefer the shorter arc unless reflex
    if (sec.reflex) {
      if (Math.abs(delta) < Math.PI) delta = delta > 0 ? delta - Math.PI * 2 : delta + Math.PI * 2;
    }
    const large = Math.abs(delta) > Math.PI ? 1 : 0;
    const sweep = delta < 0 ? 0 : 1;
    const p0 = toS(s0.x, s0.y);
    const p1 = toS(s1.x, s1.y);
    const sr = r * scale;
    const dash = ink.dash(sec.style);
    const da = dash.length
      ? ` stroke-dasharray="${dash.map((d) => d.toFixed(2)).join(" ")}"`
      : "";
    if (sec.mode === "sector") {
      const sc = toS(c.x, c.y);
      body += `<path d="M${sc.x.toFixed(2)},${sc.y.toFixed(2)} L${p0.x.toFixed(2)},${p0.y.toFixed(2)} A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${p1.x.toFixed(2)},${p1.y.toFixed(2)} Z" fill="none" stroke="${strokeOf(sec)}" stroke-width="${sw}"${da}${svgDataAttrs(sec)} />\n`;
    } else {
      body += `<path d="M${p0.x.toFixed(2)},${p0.y.toFixed(2)} A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}" fill="none" stroke="${strokeOf(sec)}" stroke-width="${sw}" stroke-linecap="round"${da}${svgDataAttrs(sec)} />\n`;
    }
  }

  for (const el of doc.ellipses || []) {
    if (!shown(el)) continue;
    const c = pts.get(el.centerId);
    const rxP = pts.get(el.rxId);
    const ryP = pts.get(el.ryId);
    if (!c || !rxP || !ryP) continue;
    const sc = toS(c.x, c.y);
    const rx = Math.abs(rxP.x - c.x) * scale;
    const ry = Math.abs(ryP.y - c.y) * scale;
    const style = el.style === "dashed" || el.style === "dotted" || el.style === "dashdot" ? el.style : "solid";
    const splitRim = !!el.backDashed && style === "solid";
    const xR = (sc.x + rx).toFixed(2);
    const xL = (sc.x - rx).toFixed(2);
    const yMid = sc.y.toFixed(2);
    const rxA = rx.toFixed(2);
    const ryA = ry.toFixed(2);
    if (splitRim) {
      // Front = lower half (solid); back = upper half (dashed). Canvas y grows down.
      const dash = ink.dash("dashed").map((d) => d.toFixed(2)).join(" ");
      body += `<path d="M${xR},${yMid} A${rxA},${ryA} 0 0 1 ${xL},${yMid}" fill="none" stroke="${strokeOf(el)}" stroke-width="${sw}" stroke-linecap="round"${svgDataAttrs(el)} />\n`;
      body += `<path d="M${xL},${yMid} A${rxA},${ryA} 0 0 1 ${xR},${yMid}" fill="none" stroke="${strokeOf(el)}" stroke-width="${sw}" stroke-linecap="butt" stroke-dasharray="${dash}"${svgDataAttrs(el)} />\n`;
    } else {
      // style solid | dashed | dotted strokes the whole ring (front and back).
      const dash = ink.dash(style);
      const da = dash.length
        ? ` stroke-dasharray="${dash.map((d) => d.toFixed(2)).join(" ")}"`
        : "";
      const cap = style === "solid" ? "round" : "butt";
      body += `<path d="M${xR},${yMid} A${rxA},${ryA} 0 0 1 ${xL},${yMid}" fill="none" stroke="${strokeOf(el)}" stroke-width="${sw}" stroke-linecap="${cap}"${da}${svgDataAttrs(el)} />\n`;
      body += `<path d="M${xL},${yMid} A${rxA},${ryA} 0 0 1 ${xR},${yMid}" fill="none" stroke="${strokeOf(el)}" stroke-width="${sw}" stroke-linecap="${cap}"${da}${svgDataAttrs(el)} />\n`;
    }
  }

  // Background physics elements (field regions, hatched surfaces, parallel plates, or explicit negative zIndex)
  const bgPhysics = [];
  const fgPhysics = [];
  (doc.physics || []).forEach((ph, idx) => {
    if (!ph || !shown(ph)) return;
    const isBg = ph.zIndex != null ? Number(ph.zIndex) < 0 : PHYSICS_BG_KINDS.has(ph.kind);
    const z = ph.zIndex != null ? Number(ph.zIndex) : isBg ? -10 : 0;
    (isBg ? bgPhysics : fgPhysics).push({ ph, z, idx });
  });
  bgPhysics.sort((a, b) => a.z - b.z || a.idx - b.idx);
  fgPhysics.sort((a, b) => a.z - b.z || a.idx - b.idx);

  for (const { ph } of bgPhysics) {
    try {
      body += svgPhysicsItem(ph, toS, ink, scale);
    } catch {
      /* skip corrupt */
    }
  }

  const drawableSegs = [];
  for (const seg of doc.segments || []) {
    if (!shown(seg) || seg.hidden === true) continue;
    const a = pts.get(seg.a);
    const bpt = pts.get(seg.b);
    if (!a || !bpt) continue;
    drawableSegs.push({
      id: seg.id,
      x1: a.x,
      y1: a.y,
      x2: bpt.x,
      y2: bpt.y,
      style: seg.style || "solid",
      role: seg.role || "",
      color: seg.color || "",
      seg,
    });
  }
  // Draw-only. doc.segments stays intact so equal marks and hit-testing keep their ids.
  const mergedSegs = mergeCollinearSegments(drawableSegs);
  for (const s of mergedSegs.strokes) {
    const sa = toS(s.x1, s.y1);
    const sb = toS(s.x2, s.y2);
    const dash = ink.dash(s.style);
    const da = dash.length
      ? ` stroke-dasharray="${dash.map((d) => d.toFixed(2)).join(" ")}"`
      : "";
    const wMult = weightMultiplier(s.seg && s.seg.weight, 1);
    const segSw = wMult !== 1 ? (Number(ink.stroke) * wMult).toFixed(3) : sw;
    if (s.seg && s.seg.halo === true) {
      const haloSw = (Number(segSw) * 2.6).toFixed(3);
      body += `<line x1="${sa.x.toFixed(2)}" y1="${sa.y.toFixed(2)}" x2="${sb.x.toFixed(2)}" y2="${sb.y.toFixed(2)}" stroke="#ffffff" stroke-width="${haloSw}" stroke-linecap="round" />\n`;
    }
    body += `<line x1="${sa.x.toFixed(2)}" y1="${sa.y.toFixed(2)}" x2="${sb.x.toFixed(2)}" y2="${sb.y.toFixed(2)}" stroke="${strokeOf(s.seg)}" stroke-width="${segSw}" stroke-linecap="round"${da}${svgDataAttrs(s.seg)} />\n`;
  }

  for (const raw of doc.boxWhiskers || []) {
    if (!shown(raw)) continue;
    let bw;
    try {
      bw = normalizeBoxWhisker(raw);
    } catch {
      continue;
    }
    const parts = boxWhiskerParts(bw);
    const line = (s) => {
      const a = toS(s.x1, s.y1);
      const b = toS(s.x2, s.y2);
      return `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${sw}" stroke-linecap="round" />\n`;
    };
    const tl = toS(parts.box.x, parts.box.y);
    const br = toS(parts.box.x + parts.box.w, parts.box.y + parts.box.h);
    const rx = Math.min(tl.x, br.x);
    const ry = Math.min(tl.y, br.y);
    const rw = Math.abs(br.x - tl.x);
    const rh = Math.abs(br.y - tl.y);
    const boxDashAttr = (style) => {
      const dash = boxWhiskerDash(style);
      return dash.length ? ` stroke-dasharray="${dash.join(" ")}"` : "";
    };
    for (const s of parts.tickGrids || []) {
      const style = s.tickGridStyle || "dotted";
      const a = toS(s.x1, s.y1);
      const b = toS(s.x2, s.y2);
      body += `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${sw}" stroke-linecap="butt"${boxDashAttr(style)} />\n`;
    }
    body += `<rect x="${rx.toFixed(2)}" y="${ry.toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" fill="none" stroke="#111" stroke-width="${sw}" />\n`;
    body += line(parts.median);
    for (const s of parts.whiskers) body += line(s);
    for (const s of parts.caps) body += line(s);
    for (const s of parts.guides || []) {
      const style = s.guideStyle || "dashed";
      if (style === "none") continue;
      const a = toS(s.x1, s.y1);
      const b = toS(s.x2, s.y2);
      // Guide dash is its own style. A dotted tick grid must not clear it to solid.
      body += `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${sw}" stroke-linecap="butt"${boxDashAttr(style)} />\n`;
    }
    if (parts.axis) body += line(parts.axis);
    for (const s of parts.arrows || []) body += line(s);
    for (const s of parts.tickMarks) body += line(s);
    /* Match BarChart tick size (14) + white paper halo */
    const tickFs = ink.fontForSize(defaultFont);
    const tickHalo = paperTextHalo(tickFs, ink);
    const tickFam =
      'font-family="STIX Two Text, Times New Roman, serif" font-style="italic"';
    for (const t of parts.tickLabels || []) {
      const p = toS(t.x, t.y);
      const anchor = t.anchor === "end" ? "end" : t.anchor === "start" ? "start" : "middle";
      const baseline =
        t.baseline === "hanging"
          ? "hanging"
          : t.baseline === "auto"
            ? "auto"
            : "middle";
      if (parseMathRuns(t.text)) {
        body += svgPaintedText({
          text: t.text,
          x: p.x,
          y: p.y,
          fontPx: tickFs,
          italicIfPlain: true,
          anchor,
          baseline,
          fill: "#111",
          halo: tickHalo,
        });
      } else {
        body += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" stroke="#ffffff" stroke-width="${tickHalo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill" ${tickFam} font-size="${tickFs.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="${baseline}">${escapeXml(t.text)}</text>\n`;
      }
    }
    if (parts.axisLabel) {
      const t = parts.axisLabel;
      const p = toS(t.x, t.y);
      const anchor = t.anchor === "end" ? "end" : t.anchor === "start" ? "start" : "middle";
      const baseline =
        t.baseline === "hanging" ? "hanging" : t.baseline === "middle" ? "middle" : "auto";
      body += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" stroke="#ffffff" stroke-width="${tickHalo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill" ${tickFam} font-size="${tickFs.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="${baseline}">${escapeXml(t.text)}</text>\n`;
    }
    const or = ink.oneToOne ? ink.pointRadius : ink.mm(0.55);
    for (const o of parts.outliers) {
      const s = toS(o.x, o.y);
      body += `<circle cx="${s.x.toFixed(2)}" cy="${s.y.toFixed(2)}" r="${or.toFixed(2)}" fill="none" stroke="#111" stroke-width="${sw}" />\n`;
    }
  }

  for (const raw of doc.barCharts || []) {
    if (!shown(raw)) continue;
    if (raw && (raw.kind === "ogive" || raw.kind === "histogram" || raw.kind === "dots" || raw.kind === "stemLeaf")) {
      try {
        body += svgStatChart(raw, toS, { stroke: ink.stroke, layers, scale });
      } catch {
        /* skip corrupt */
      }
      continue;
    }
    let bc;
    try {
      bc = normalizeBarChart(raw);
    } catch {
      continue;
    }
    const parts = barChartParts(bc);
    const line = (s, dash) => {
      const a = toS(s.x1, s.y1);
      const b = toS(s.x2, s.y2);
      const da = dash ? ` stroke-dasharray="${ink.dash("dotted").map((d) => d.toFixed(2)).join(" ")}"` : "";
      return `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${sw}" stroke-linecap="butt"${da} />\n`;
    };
    for (const g of parts.grid) body += line(g, true);
    for (const bar of parts.bars) {
      const tl = toS(bar.x, bar.y);
      const br = toS(bar.x + bar.w, bar.y + bar.h);
      const rx = Math.min(tl.x, br.x);
      const ry = Math.min(tl.y, br.y);
      const rw = Math.abs(br.x - tl.x);
      const rh = Math.abs(br.y - tl.y);
      body += `<rect x="${rx.toFixed(2)}" y="${ry.toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" fill="none" stroke="#111" stroke-width="${sw}" />\n`;
    }
    for (const s of parts.hatch) {
      const a = toS(s.x1, s.y1);
      const b = toS(s.x2, s.y2);
      body += `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${sw}" stroke-linecap="butt" />\n`;
    }
    for (const d of parts.stippleDots || []) {
      const c = toS(d.cx, d.cy);
      body += `<circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="${Math.max(0.6, d.r * scale).toFixed(2)}" fill="#111" />\n`;
    }
    if (bc.showAxes) {
      body += line(parts.axisX, false);
      body += line(parts.axisY, false);
    }
    for (const s of parts.frameSides || []) body += line(s, false);
    for (const s of parts.tickMarks) body += line(s, false);
    const fs = ink.fontForSize(defaultFont);
    const fam =
      'font-family="STIX Two Text, Times New Roman, serif" font-style="italic"';
    for (const t of parts.tickLabels) {
      const p = toS(t.x, t.y);
      body += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fs.toFixed(1)}" text-anchor="end" dominant-baseline="middle">${escapeXml(t.text)}</text>\n`;
    }
    for (const c of parts.catLabels) {
      const p = toS(c.x, c.y);
      body += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(c.text)}</text>\n`;
    }
    if (parts.xLabel) {
      const p = toS(parts.xLabel.x, parts.xLabel.y);
      body += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(parts.xLabel.text)}</text>\n`;
    }
    if (parts.title) {
      const p = toS(parts.title.x, parts.title.y);
      body += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${escapeXml(parts.title.text)}</text>\n`;
    }
    if (parts.yLabel) {
      const p = toS(parts.yLabel.x, parts.yLabel.y);
      if (parts.yLabel.mode === "stack") {
        const glyphs = Array.from(parts.yLabel.text);
        const step = fs * 1.05;
        const startY = p.y - ((glyphs.length - 1) * step) / 2;
        for (let i = 0; i < glyphs.length; i++) {
          body += `<text x="${p.x.toFixed(2)}" y="${(startY + i * step).toFixed(2)}" fill="#111" ${fam} font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${escapeXml(glyphs[i])}</text>\n`;
        }
      } else {
        // Along the axis, reading upward (−90° in SVG y-down).
        body += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${p.x.toFixed(2)} ${p.y.toFixed(2)})">${escapeXml(parts.yLabel.text)}</text>\n`;
      }
    }
  }

  const coordsShow = !doc.layers || doc.layers.coordsShow !== false;
  if (coordsShow) for (const cp of doc.coordPlots || []) {
    if (!cp || typeof cp !== "object") continue;
    // Omitted curves still draw both axes, their open arrows, and axis names.
    const rawCurves = Array.isArray(cp.curves) ? cp.curves : [];
    const curves = rawCurves.filter((c) => shown(c));
    const plot = !Array.isArray(cp.curves)
      ? { ...cp, curves: [] }
      : curves.length === rawCurves.length
        ? cp
        : { ...cp, curves };
    body += svgCoordPlot(plot, toS, {
      stroke: ink.stroke,
      fontPx: ink.fontForSize(defaultFont),
      markStroke: ink.markStroke,
      oneToOne: !!ink.oneToOne,
    });
  }

  if (helpersShow) {
    for (const ra of doc.rightAngles || []) {
      if (!shown(ra)) continue;
      const v = pts.get(ra.vertex);
      const a1 = pts.get(ra.arm1);
      const a2 = pts.get(ra.arm2);
      if (!v || !a1 || !a2) continue;
      const sv = toS(v.x, v.y);
      let p1;
      let p2;
      let p3;
      const mode3d = ra.mode === "3d" || ra.skew === true;
      if (mode3d) {
        // World-unit parallelogram along the two arms (not the paper-mm square).
        const size =
          ra.size != null && Number.isFinite(Number(ra.size)) ? Number(ra.size) : 10 * textScale;
        let u1x = a1.x - v.x;
        let u1y = a1.y - v.y;
        let u2x = a2.x - v.x;
        let u2y = a2.y - v.y;
        const n1 = Math.hypot(u1x, u1y) || 1;
        const n2 = Math.hypot(u2x, u2y) || 1;
        u1x /= n1;
        u1y /= n1;
        u2x /= n2;
        u2y /= n2;
        p1 = toS(v.x + size * u1x, v.y + size * u1y);
        p2 = toS(v.x + size * u1x + size * u2x, v.y + size * u1y + size * u2y);
        p3 = toS(v.x + size * u2x, v.y + size * u2y);
      } else {
        let u1x = a1.x - v.x,
          u1y = a1.y - v.y;
        let u2x = a2.x - v.x,
          u2y = a2.y - v.y;
        // Direction in SVG space (scale cancels for axis-aligned; general via toS delta).
        const s1 = toS(v.x + u1x, v.y + u1y);
        const s2 = toS(v.x + u2x, v.y + u2y);
        let dx1 = s1.x - sv.x,
          dy1 = s1.y - sv.y;
        let dx2 = s2.x - sv.x,
          dy2 = s2.y - sv.y;
        const n1 = Math.hypot(dx1, dy1) || 1;
        const n2 = Math.hypot(dx2, dy2) || 1;
        dx1 /= n1;
        dy1 /= n1;
        dx2 /= n2;
        dy2 /= n2;
        // Canvas pixels. Omitted size is 10, times textScale only when autoScaleText is true.
        const sizeAttr =
          ra.size != null && Number.isFinite(Number(ra.size)) ? Number(ra.size) : 10 * textScale;
        const sizeUu = sizeAttr * scale;
        p1 = { x: sv.x + dx1 * sizeUu, y: sv.y + dy1 * sizeUu };
        p2 = {
          x: sv.x + dx1 * sizeUu + dx2 * sizeUu,
          y: sv.y + dy1 * sizeUu + dy2 * sizeUu,
        };
        p3 = { x: sv.x + dx2 * sizeUu, y: sv.y + dy2 * sizeUu };
      }
      const raInk = strokeOf(ra);
      body += `<polyline points="${p1.x.toFixed(2)},${p1.y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)} ${p3.x.toFixed(2)},${p3.y.toFixed(2)}" fill="none" stroke="${raInk}" stroke-width="${markLw}"${svgDataAttrs(ra)} />\n`;
    }
    for (const aa of doc.angleArcs || []) {
      if (!shown(aa)) continue;
      const v = pts.get(aa.vertex);
      const a1 = pts.get(aa.arm1);
      const a2 = pts.get(aa.arm2);
      if (!v || !a1 || !a2) continue;
      const geom = arcDraw(aa, v, a1, a2);
      const count = aa.group ? 2 : 1;
      const arcInk = strokeOf(aa);
      const sv = toS(v.x, v.y);
      const arcAttrs = svgDataAttrs(aa);
      if (arcAttrs) body += `<g${arcAttrs}>\n`;
      for (let i = 0; i < count; i++) {
        const rad = (geom.effectiveR + i * 5) * scale;
        const t0 = geom.a0;
        const t1 = geom.a0 + geom.delta;
        const large = Math.abs(geom.delta) > Math.PI ? 1 : 0;
        const sweep = geom.delta < 0 ? 0 : 1;
        const p0 = {
          x: sv.x + Math.cos(t0) * rad,
          y: sv.y + Math.sin(t0) * rad,
        };
        const p1 = {
          x: sv.x + Math.cos(t1) * rad,
          y: sv.y + Math.sin(t1) * rad,
        };
        body += `<path d="M${p0.x.toFixed(2)},${p0.y.toFixed(2)} A${rad.toFixed(2)},${rad.toFixed(2)} 0 ${large} ${sweep} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}" fill="none" stroke="${arcInk}" stroke-width="${markLw}" />\n`;
      }
      if (geom.hasText) {
        const mid = geom.a0 + geom.delta / 2;
        const fs = ink.fontForSize(13);
        const tr = geom.textR * scale;
        const ox =
          aa.textOx != null && Number.isFinite(Number(aa.textOx))
            ? Number(aa.textOx) * scale
            : 0;
        const oy =
          aa.textOy != null && Number.isFinite(Number(aa.textOy))
            ? Number(aa.textOy) * scale
            : 0;
        const tx = sv.x + Math.cos(mid) * tr + ox;
        const ty = sv.y + Math.sin(mid) * tr + oy;
        const halo = paperTextHalo(fs, ink);
        if (parseMathRuns(aa.text)) {
          body += svgPaintedText({
            text: aa.text,
            x: tx,
            y: ty,
            fontPx: fs,
            italicIfPlain: true,
            anchor: "middle",
            baseline: "middle",
            fill: arcInk,
            halo,
          });
        } else {
          const common =
            `x="${tx.toFixed(2)}" y="${ty.toFixed(2)}" font-family="STIX Two Text, Times New Roman, serif" font-style="italic" font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="middle"`;
          body += `<text ${common} fill="${arcInk}" stroke="#ffffff" stroke-width="${halo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill">${escapeXml(aa.text)}</text>\n`;
        }
      }
      if (arcAttrs) body += `</g>\n`;
    }
    for (const pm of doc.parallelMarks || []) {
      if (!shown(pm)) continue;
      const seg = (doc.segments || []).find((s) => s.id === pm.segmentId);
      if (!seg) continue;
      const basis = segmentDrawBasis(
        seg,
        pts,
        markTAlong(doc, "parallel", pm.segmentId, pm.group),
        toS
      );
      if (!basis) continue;
      const chevrons = parallelMarkDrawChevrons(
        basis,
        pm.group,
        pm.side === -1 ? -1 : 1,
        ink.mm(2.2),
        ink.mm(1.8)
      );
      for (const tri of chevrons) {
        body += `<polyline points="${tri[0].x.toFixed(2)},${tri[0].y.toFixed(2)} ${tri[1].x.toFixed(2)},${tri[1].y.toFixed(2)} ${tri[2].x.toFixed(2)},${tri[2].y.toFixed(2)}" fill="none" stroke="${strokeOf(pm)}" stroke-width="${markLw}" stroke-linecap="round" stroke-linejoin="round" />\n`;
      }
    }
    for (const em of doc.equalMarks || []) {
      if (!shown(em)) continue;
      const seg = (doc.segments || []).find((s) => s.id === em.segmentId);
      if (!seg) continue;
      const basis = segmentDrawBasis(
        seg,
        pts,
        markTAlong(doc, "equal", em.segmentId, em.group),
        toS
      );
      if (!basis) continue;
      const strokes = equalMarkDrawStrokes(
        basis,
        em.group,
        em.side === -1 ? -1 : 1,
        ink.mm(1.6),
        ink.mm(0.95)
      );
      for (const s of strokes) {
        body += `<line x1="${s.x0.toFixed(2)}" y1="${s.y0.toFixed(2)}" x2="${s.x1.toFixed(2)}" y2="${s.y1.toFixed(2)}" stroke="${strokeOf(em)}" stroke-width="${markLw}" stroke-linecap="round" />\n`;
      }
    }
    for (const ll of doc.lengthLabels || []) {
      if (!shown(ll)) continue;
      body += svgLengthLabel(ll, doc, pts, toS, ink, strokeOf(ll), scale);
    }
  }

  for (const p of pts.values()) {
    if (p.hidden === true || !shown(p)) continue;
    // hideExportPoints / hidePoints drops the default dot only.
    // A visible point with marker "x" or "foot" still draws the cross.
    const cross = p.marker === "x" || p.marker === "foot";
    // showDot:true is an explicit dot and survives hideExportPoints.
    const explicitDot = p.showDot === true;
    if (!cross && !explicitDot && (hidePoints || p.showDot === false || p.marker === "none")) continue;
    const s = toS(p.x, p.y);
    if (cross) {
      const r = 5 * scale * 0.7;
      const swx = Number(ink.markStroke).toFixed(3);
      body += `<path d="M${(s.x - r).toFixed(2)},${(s.y - r).toFixed(2)} L${(s.x + r).toFixed(2)},${(s.y + r).toFixed(2)} M${(s.x + r).toFixed(2)},${(s.y - r).toFixed(2)} L${(s.x - r).toFixed(2)},${(s.y + r).toFixed(2)}" fill="none" stroke="${strokeOf(p)}" stroke-width="${swx}"${svgDataAttrs(p)} />\n`;
    } else {
      const pr = (ink.oneToOne ? ink.pointRadius : ink.mm(0.55)).toFixed(2);
      body += `<circle cx="${s.x.toFixed(2)}" cy="${s.y.toFixed(2)}" r="${pr}" fill="${strokeOf(p)}"${svgDataAttrs(p)} />\n`;
    }
  }

  // Foreground physics elements sorted stably by zIndex
  for (const { ph } of fgPhysics) {
    try {
      body += svgPhysicsItem(ph, toS, ink, scale);
    } catch {
      /* skip corrupt */
    }
  }

  if (helpersShow) {
    for (const lab of doc.labels || []) {
      if (!shown(lab)) continue;
      const p = pts.get(lab.pointId);
      if (!p) continue;
      const s = toS(p.x + (lab.ox || 0), p.y + (lab.oy || 0));
      const fs = ink.fontForSize(lab.size);
      const halo = paperTextHalo(fs, ink);
      const anchor = lab.anchor === "end" ? "end" : lab.anchor === "start" ? "start" : "middle";
      body += svgPaintedText({
        text: lab.text,
        x: s.x,
        y: s.y,
        fontPx: fs,
        italicIfPlain: true,
        anchor,
        baseline: "middle",
        fill: strokeOf(lab),
        halo,
        extra: svgDataAttrs(lab).trim(),
      });
    }
    for (const tx of doc.texts || []) {
      if (!tx || typeof tx !== "object" || !shown(tx)) continue;
      const s = toS(Number(tx.x), Number(tx.y));
      const fs = ink.fontForSize(tx.size);
      const halo = paperTextHalo(fs, ink);
      let align = String(tx.align || "center").toLowerCase();
      if (align !== "left" && align !== "right") align = "center";
      const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
      // One transform covers both the plain string and every math run.
      const deg = Number(tx.rotate);
      const rotAttr =
        Number.isFinite(deg) && deg !== 0
          ? `transform="rotate(${formatRotateDeg(deg)}, ${s.x.toFixed(2)}, ${s.y.toFixed(2)})"`
          : "";
      const extra = [rotAttr, svgDataAttrs(tx).trim()].filter(Boolean).join(" ");
      body += svgPaintedText({
        text: tx.text || "",
        x: s.x,
        y: s.y,
        fontPx: fs,
        italicIfPlain: false,
        bold: !!tx.bold,
        anchor,
        baseline: "middle",
        fill: strokeOf(tx),
        halo,
        extra,
      });
    }
  }

  // Inject only those built-in SVG gradients actually referenced in body
  for (const [gId, gMarkup] of Object.entries(STANDARD_SVG_GRADIENTS)) {
    if (body.includes(`url(#${gId})`)) {
      defs += gMarkup + "\n";
    }
  }

  const pixelW = finitePixel(opts.pixelWidth, w);
  const pixelH = finitePixel(opts.pixelHeight, h);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${pixelW}" height="${pixelH}" viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}">
<rect width="100%" height="100%" fill="#ffffff"/>
${defs ? `<defs>\n${defs}</defs>\n` : ""}${body}</svg>
`;
}

function finitePixel(value, fallback) {
  const n = Number(value);
  if (Number.isFinite(n) && n > 0) return Math.ceil(n);
  return Math.ceil(fallback);
}
