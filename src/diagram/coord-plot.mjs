/**
 * Headless coord-plot geometry + SVG helpers (mirrors editor paintCoordPlot).
 * Used by documentToSvg so formal paper export matches the canvas.
 */

import { svgPaintedText } from "./math-text.mjs";

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function positiveOr(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Shared unitPx, or per-axis overrides when xUnitPx / yUnitPx are set. */
export function coordAxisScales(plot) {
  const unit = num(plot && plot.unitPx, 40);
  const base = unit > 0 ? unit : 40;
  const xu = plot && plot.xUnitPx != null ? Number(plot.xUnitPx) : base;
  const yu = plot && plot.yUnitPx != null ? Number(plot.yUnitPx) : base;
  return {
    unitPx: base,
    xUnitPx: xu > 0 ? xu : base,
    yUnitPx: yu > 0 ? yu : base,
  };
}

/** Compute world frame { xLeft, xRight, yTop, yBottom, axisY, axisX, xLog, yLog, xRev, yRev, ... }. */
export function coordPlotFrame(plot) {
  const s = coordAxisScales(plot);
  const ox = num(plot && plot.ox, 0);
  const oy = num(plot && plot.oy, 0);
  const xmin = num(plot && plot.xmin, -2);
  const xmax = num(plot && plot.xmax, 6);
  const ymin = num(plot && plot.ymin, -2);
  const ymax = num(plot && plot.ymax, 6);
  const xLog = !!(plot && plot.xScale === "log" && xmin > 0 && xmax > xmin);
  const yLog = !!(plot && plot.yScale === "log" && ymin > 0 && ymax > ymin);
  const xRev = !!(plot && plot.xReverse === true);
  const yRev = !!(plot && plot.yReverse === true);
  const xLeft = xLog ? ox : ox + xmin * s.xUnitPx;
  const xRight = xLog
    ? ox + (positiveOr(plot && plot.plotW, (Math.log10(xmax) - Math.log10(xmin)) * s.xUnitPx))
    : ox + xmax * s.xUnitPx;
  const yBottom = yLog ? oy : oy - ymin * s.yUnitPx;
  const yTop = yLog
    ? oy - (positiveOr(plot && plot.plotH, (Math.log10(ymax) - Math.log10(ymin)) * s.yUnitPx))
    : oy - ymax * s.yUnitPx;
  const xZeroIn = !xLog && xmin <= 1e-9 && xmax >= -1e-9;
  const yZeroIn = !yLog && ymin <= 1e-9 && ymax >= -1e-9;
  const axisX = xZeroIn
    ? xRev
      ? xLeft + (1 - (0 - xmin) / Math.max(1e-9, xmax - xmin)) * (xRight - xLeft)
      : ox
    : xLeft;
  const axisY =
    plot && plot.xAxisAtBottom === true
      ? yBottom
      : yZeroIn
        ? yRev
          ? yBottom - (1 - (0 - ymin) / Math.max(1e-9, ymax - ymin)) * (yBottom - yTop)
          : oy
        : yBottom;
  return {
    ox,
    oy,
    xmin,
    xmax,
    ymin,
    ymax,
    xLeft,
    xRight,
    yTop,
    yBottom,
    axisX,
    axisY,
    xLog,
    yLog,
    xRev,
    yRev,
    xZeroIn,
    yZeroIn,
    scales: s,
  };
}

/** Map a single math x-value to world X (supports linear, log, reversed). */
export function coordWorldX(plot, u) {
  const f = coordPlotFrame(plot);
  const val = Number(u);
  if (!Number.isFinite(val)) return NaN;
  if (!f.xLog && !f.xRev) return f.ox + val * f.scales.xUnitPx;
  let t;
  if (f.xLog) {
    if (!(val > 0)) return NaN;
    t = (Math.log10(val) - Math.log10(f.xmin)) / Math.max(1e-12, Math.log10(f.xmax) - Math.log10(f.xmin));
  } else {
    t = (val - f.xmin) / Math.max(1e-12, f.xmax - f.xmin);
  }
  if (f.xRev) t = 1 - t;
  return f.xLeft + t * (f.xRight - f.xLeft);
}

/** Map a single math y-value to world Y (supports linear, log, reversed). */
export function coordWorldY(plot, v) {
  const f = coordPlotFrame(plot);
  const val = Number(v);
  if (!Number.isFinite(val)) return NaN;
  if (!f.yLog && !f.yRev) return f.oy - val * f.scales.yUnitPx;
  let t;
  if (f.yLog) {
    if (!(val > 0)) return NaN;
    t = (Math.log10(val) - Math.log10(f.ymin)) / Math.max(1e-12, Math.log10(f.ymax) - Math.log10(f.ymin));
  } else {
    t = (val - f.ymin) / Math.max(1e-12, f.ymax - f.ymin);
  }
  if (f.yRev) t = 1 - t;
  return f.yBottom - t * (f.yBottom - f.yTop);
}

/** World mapping: linear default x = ox + u * xUnitPx, y = oy - v * yUnitPx; generalizes for log/reverse. */
export function coordWorldFromAxis(plot, u, v) {
  return { x: coordWorldX(plot, u), y: coordWorldY(plot, v) };
}

/**
 * Optional pixel nudge for a tick's text. The mark stays on the math position.
 * ox/oy win over the aliases dx/dy. Omitted or non-finite stays 0.
 * @param {object|null|undefined} tick
 */
export function coordTickPixelShift(tick) {
  return {
    x: Number(tick && (tick.ox ?? tick.dx)) || 0,
    y: Number(tick && (tick.oy ?? tick.dy)) || 0,
  };
}

function copyCoordTickOffset(item, t) {
  if (t.ox != null && t.ox !== "" && Number.isFinite(Number(t.ox))) item.ox = Number(t.ox);
  else if (t.dx != null && t.dx !== "" && Number.isFinite(Number(t.dx))) item.dx = Number(t.dx);
  if (t.oy != null && t.oy !== "" && Number.isFinite(Number(t.oy))) item.oy = Number(t.oy);
  else if (t.dy != null && t.dy !== "" && Number.isFinite(Number(t.dy))) item.dy = Number(t.dy);
}

/**
 * Custom ticks: number array, or objects {pos|x|y, label?, ox|dx?, oy|dy?}.
 * Returns null when the field is omitted (caller keeps default integer ticks).
 * @param {unknown} raw
 * @returns {null | Array<{ pos: number, label?: string, ox?: number, oy?: number, dx?: number, dy?: number }>}
 */
export function normalizeCoordTicks(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  for (const t of raw) {
    if (t != null && typeof t === "object" && !Array.isArray(t)) {
      const pos = Number(
        t.pos != null ? t.pos : t.x != null ? t.x : t.y != null ? t.y : NaN
      );
      if (!Number.isFinite(pos)) continue;
      const item = { pos };
      if (t.label != null && String(t.label) !== "") item.label = String(t.label);
      copyCoordTickOffset(item, t);
      out.push(item);
    } else {
      const n = Number(t);
      if (Number.isFinite(n)) out.push({ pos: n });
    }
  }
  return out;
}

export function coordTickText(tick) {
  if (!tick) return "";
  if (tick.label != null && String(tick.label) !== "") return String(tick.label);
  const p = Number(tick.pos);
  if (!Number.isFinite(p)) return "";
  if (Math.abs(p - Math.round(p)) < 1e-8) return String(Math.round(p));
  return String(Math.round(p * 1e6) / 1e6);
}

/**
 * Origin letter O is already drawn. Skip a tick label that would print "0"
 * on top of it. Custom text other than "0" still draws. showOrigin:false
 * still draws "0". The tick mark itself is unchanged.
 * @param {object|null|undefined} plot
 * @param {number} pos
 * @param {string} text
 */
export function coordOriginZeroLabelSuppressed(plot, pos, text) {
  if (!plot || plot.showOrigin === false) return false;
  if (!(Math.abs(Number(pos)) < 1e-9)) return false;
  return String(text) === "0";
}

/**
 * Math positions whose tick labels the axis actually paints.
 * Explicit ticks count even when showTickLabels is false, except a "0"
 * suppressed beside O. Default integer ticks count only while both
 * showTicks and showTickLabels are on (they already omit 0).
 * @param {object|null|undefined} plot
 * @param {"x"|"y"} axis
 * @returns {number[]}
 */
export function coordDisplayedTickPositions(plot, axis) {
  if (!plot || (axis !== "x" && axis !== "y")) return [];
  const explicit = normalizeCoordTicks(axis === "x" ? plot.xTicks : plot.yTicks);
  if (explicit) {
    const out = [];
    for (const t of explicit) {
      const text = coordTickText(t);
      if (!text) continue;
      if (coordOriginZeroLabelSuppressed(plot, t.pos, text)) continue;
      out.push(Number(t.pos));
    }
    return out;
  }
  if (plot.showTicks === false || plot.showTickLabels === false) return [];
  const f = coordPlotFrame(plot);
  const min = axis === "x" ? f.xmin : f.ymin;
  const max = axis === "x" ? f.xmax : f.ymax;
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (axis === "x" && f.xLog) return logGridValues(min, max, false).major;
  if (axis === "y" && f.yLog) return logGridValues(min, max, false).major;
  if (axis === "x" && plot.angleAxisOn) {
    return coordAngleTicks(min, max, coordIsDeg(plot)).map((t) => t.pos);
  }
  const step = axis === "x" ? plot.xStep : plot.yStep;
  return coordIntegerTicks(min, max, step);
}

/** True when a displayed tick label already sits within 1e-3 of `math`. */
export function coordAxisShowsTickLabel(plot, axis, math) {
  const m = Number(math);
  if (!Number.isFinite(m)) return false;
  return coordDisplayedTickPositions(plot, axis).some((pos) => Math.abs(pos - m) < 1e-3);
}

/**
 * When tick labels are on, extend axes past xmax/ymax so the last digit
 * does not collide with the arrow / axis name. Returns px overhangs.
 * Explicit xTicks/yTicks also count (they draw even if showTickLabels is false).
 * @param {object} plot
 * @returns {{ pos: number, neg: number }}
 */
export function coordAxisOverhangPx(plot) {
  if (plot && plot.showArrows === false) return { pos: 0, neg: 0 };
  const unitPx = num(plot && plot.unitPx, 40);
  const showDefault = plot && plot.showTicks !== false && plot.showTickLabels !== false;
  const explicit = !!(plot && (Array.isArray(plot.xTicks) || Array.isArray(plot.yTicks)));
  if (!showDefault && !explicit) return { pos: 0, neg: 0 };
  // ~0.6·unitPx ≈ 24px at unitPx=40; clamp to 24–28
  const pos = Math.max(24, Math.min(28, unitPx * 0.6));
  const neg = 12; // small negative overhang 10–14px
  return { pos, neg };
}

/**
 * Axis name. undefined/null keeps the fallback ("x" / "y").
 * false, "", and whitespace hide the name. They do not fall back.
 */
export function coordAxisLabelText(value, fallback) {
  if (value == null) return fallback;
  if (value === false) return "";
  return String(value).trim();
}

/** Horizontal reach of an open arrow's left wing (same ±0.82π as svgOpenArrow). */
export function coordArrowWingLeft(arrow) {
  const size = Number(arrow);
  const s = Number.isFinite(size) && size > 0 ? size : 7;
  return s * Math.abs(Math.cos(-Math.PI / 2 - 0.82 * Math.PI));
}

/**
 * Y-axis title, in the same pixel space as the arrow tip (SVG user units / screen px).
 * One character (the usual "y") stays at tip+(4, -2), anchor start.
 * Longer titles ("√y", "log_9 y") are right-aligned at least 10px left of the tip
 * and 6px below it, and at least 5px clear of the left wing.
 */
export function coordYAxisNamePlace(text, arrow) {
  const s = text == null ? "" : String(text);
  if (Array.from(s).length <= 1) return { anchor: "start", align: "left", dx: 4, dy: -2 };
  const clear = Math.round((coordArrowWingLeft(arrow) + 5) * 100) / 100;
  const dx = -Math.max(10, clear);
  return { anchor: "end", align: "right", dx, dy: 6 };
}

/** "below" is the historical spot under the +x arrow. "right" sits on the axis. "bottom" centers under the x-axis. */
export function coordXAxisNamePlacement(plot) {
  const raw = plot && plot.axisLabelXPos;
  if (raw == null || raw === "") return "below";
  const v = String(raw).trim().toLowerCase();
  if (v === "right") return "right";
  if (v === "bottom" || v === "center") return "bottom";
  return "below";
}

/** "auto" (legacy tip/left), "top" (centered above y-arrow), or "side" (rotated −90° along left of y-axis). */
export function coordYAxisNamePlacement(plot) {
  const raw = plot && plot.axisLabelYPos;
  if (raw == null || raw === "") return "auto";
  const v = String(raw).trim().toLowerCase();
  if (v === "top") return "top";
  if (v === "side" || v === "rotate" || v === "left-side") return "side";
  return "auto";
}

/** Plain single-variable axis names stay italic; multi-word/SI-unit/CJK titles stay upright. */
function shouldItalicizeAxisLabel(text) {
  const s = String(text || "").trim();
  if (!s) return true;
  if (/[\s/()\u4e00-\u9fff]/.test(s)) return false;
  return true;
}

/** Format log-axis decade ticks cleanly (scientific 10^{n} for |e|>=3 or e<=-2). */
function formatLogTickLabel(v) {
  if (!(v > 0) || !Number.isFinite(v)) return String(v);
  const e = Math.round(Math.log10(v));
  if (Math.abs(v - Math.pow(10, e)) / Math.max(1e-12, Math.abs(v)) < 1e-6) {
    if (e >= 3 || e <= -2) return `10^{${e}}`;
    if (e === -1) return "0.1";
    return String(Math.round(Math.pow(10, e)));
  }
  return String(Math.round(v * 1e6) / 1e6);
}

/** Generate clean π-fraction or degree x-ticks when angleAxisOn is true. */
export function coordAngleTicks(xmin, xmax, isDeg) {
  const out = [];
  if (!Number.isFinite(xmin) || !Number.isFinite(xmax) || !(xmax > xmin)) return out;
  const span = xmax - xmin;
  if (isDeg) {
    const step = span > 540 ? 180 : span > 200 ? 90 : span > 90 ? 45 : 30;
    const k0 = Math.ceil((xmin - 1e-9) / step);
    const k1 = Math.floor((xmax + 1e-9) / step);
    for (let k = k0; k <= k1; k++) {
      const pos = k * step;
      if (Math.abs(pos) < 1e-8) continue;
      out.push({ pos, label: `${pos}°` });
    }
    return out;
  }
  const halfPi = Math.PI / 2;
  const stepDen = span > Math.PI * 5 ? 1 : span > Math.PI * 1.4 ? 2 : 4;
  const step = Math.PI / stepDen;
  const k0 = Math.ceil((xmin - 1e-9) / step);
  const k1 = Math.floor((xmax + 1e-9) / step);
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  for (let k = k0; k <= k1; k++) {
    if (k === 0) continue;
    const pos = k * step;
    const g = gcd(Math.abs(k), stepDen);
    const n = Math.abs(k) / g;
    const d = stepDen / g;
    const sign = k < 0 ? "−" : "";
    const numStr = n === 1 ? "π" : `${n}π`;
    const label = d === 1 ? `${sign}${numStr}` : `${sign}${numStr}/${d}`;
    out.push({ pos, label });
  }
  void halfPi;
  return out;
}

/** Curve samples that enter computeBounds stay inside the axis rectangle ± this. */
export const COORD_CURVE_BOUND_CLIP = 8;
/**
 * Outer SVG margin for a document that contains a coord plot.
 * Inside the packet's 16–20px tight margin. Non-coord figures keep 24.
 */
export const COORD_PLOT_VIEW_PAD = 16;
const COORD_BOUNDS_FONT = 14;

function visibleAxisInk(text) {
  let s = String(text || "");
  s = s.replace(/\$/g, "");
  s = s.replace(/\\sqrt\{([^}]*)\}/g, "√$1");
  s = s.replace(/\\log_\{([^}]*)\}/g, "log$1");
  s = s.replace(/\\log_([0-9a-zA-Z]+)/g, "log$1");
  s = s.replace(/\\[a-zA-Z]+/g, "");
  s = s.replace(/[{}_^\\]/g, "");
  s = s.trim();
  return s || "x";
}

function inkWidth(text, fs) {
  const s = visibleAxisInk(text);
  let w = 0;
  for (const ch of s) {
    if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) w += 1.0;
    else if (/[ijlI1|.,:;'!]/.test(ch)) w += 0.35;
    else if (/[mwMW√]/.test(ch)) w += 0.9;
    else w += 0.55;
  }
  return Math.max(fs * 0.55, w * fs);
}

/**
 * Axis rectangle plus arrows, tick/axis/curve labels, and curve samples.
 * Samples are clamped to the axis ± COORD_CURVE_BOUND_CLIP so a steep line
 * cannot inflate the viewBox. The caller adds COORD_PLOT_VIEW_PAD.
 */
export function coordPlotBounds(plot) {
  const f = coordPlotFrame(plot);
  const scales = f.scales;
  const showAxes = plot.showAxes !== false;
  const oh = showAxes ? coordAxisOverhangPx(plot) : { pos: 4, neg: 4 };
  const { ox, oy, xmin, xmax, ymin, ymax, xLeft, xRight, yTop, yBottom, axisX, axisY } = f;
  let minX = xLeft - oh.neg;
  let maxX = xRight + oh.pos;
  let minY = yTop - oh.pos;
  let maxY = yBottom + oh.neg;
  const clipL = xLeft - COORD_CURVE_BOUND_CLIP;
  const clipR = xRight + COORD_CURVE_BOUND_CLIP;
  const clipT = yTop - COORD_CURVE_BOUND_CLIP;
  const clipB = yBottom + COORD_CURVE_BOUND_CLIP;
  const include = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  };
  const includeText = (x, y, text, anchor, baseline) => {
    const fs = COORD_BOUNDS_FONT;
    const tw = inkWidth(text, fs);
    let x0 = x - tw / 2;
    let x1 = x + tw / 2;
    if (anchor === "end") {
      x0 = x - tw;
      x1 = x;
    } else if (anchor === "start") {
      x0 = x;
      x1 = x + tw;
    }
    let y0 = y - fs * 0.8;
    let y1 = y + fs * 0.25;
    if (baseline === "hanging") {
      y0 = y;
      y1 = y + fs * 0.95;
    } else if (baseline === "middle") {
      y0 = y - fs * 0.55;
      y1 = y + fs * 0.5;
    }
    include(x0, y0);
    include(x1, y1);
  };
  const samplePlot = { ...plot, ox, oy, xmin, xmax, ymin, ymax, unitPx: scales.unitPx, xUnitPx: scales.xUnitPx, yUnitPx: scales.yUnitPx };
  for (const curve of plot.curves || []) {
    let samples = [];
    try {
      samples = coordSampleOneCurve(samplePlot, curve);
    } catch {
      samples = [];
    }
    for (const pt of samples) {
      if (!pt) continue;
      include(
        Math.min(clipR, Math.max(clipL, pt.x)),
        Math.min(clipB, Math.max(clipT, pt.y))
      );
    }
    let lab = null;
    try {
      lab = curveLabelWorld(samplePlot, curve);
    } catch {
      lab = null;
    }
    if (lab) includeText(lab.x, lab.y, lab.text, "middle", "middle");
  }
  for (const m of plot.markers || []) {
    if (!m || typeof m !== "object") continue;
    const mp = coordWorldFromAxis(samplePlot, m.x, m.y);
    if (Number.isFinite(mp.x) && Number.isFinite(mp.y)) {
      include(mp.x - 6, mp.y - 6);
      include(mp.x + 6, mp.y + 6);
      if (m.label) includeText(mp.x + num(m.ox, 8), mp.y + num(m.oy, -8), String(m.label), "start", "middle");
    }
  }
  const tickLen = 8;
  const xExplicit = normalizeCoordTicks(plot.xTicks);
  const yExplicit = normalizeCoordTicks(plot.yTicks);
  const showDefaultTicks = showAxes && plot.showTicks !== false && plot.showTickLabels !== false;
  if (showAxes && xExplicit) {
    for (const t of xExplicit) {
      const label = coordTickText(t);
      if (!label || coordOriginZeroLabelSuppressed(plot, t.pos, label)) continue;
      const shift = coordTickPixelShift(t);
      const wx = coordWorldX(samplePlot, t.pos);
      if (Number.isFinite(wx)) includeText(wx + shift.x, axisY + tickLen + 1 + shift.y, label, "middle", "hanging");
    }
  } else if (showDefaultTicks) {
    const xItems = f.xLog
      ? logGridValues(xmin, xmax, false).major.map((u) => ({ pos: u, label: formatLogTickLabel(u) }))
      : plot.angleAxisOn
        ? coordAngleTicks(xmin, xmax, coordIsDeg(plot))
        : coordIntegerTicks(xmin, xmax, plot.xStep).map((u) => ({ pos: u, label: String(u) }));
    for (const t of xItems) {
      const wx = coordWorldX(samplePlot, t.pos);
      if (Number.isFinite(wx)) includeText(wx, axisY + tickLen + 1, t.label, "middle", "hanging");
    }
  }
  if (showAxes && yExplicit) {
    for (const t of yExplicit) {
      const label = coordTickText(t);
      if (!label || coordOriginZeroLabelSuppressed(plot, t.pos, label)) continue;
      const shift = coordTickPixelShift(t);
      const wy = coordWorldY(samplePlot, t.pos);
      if (Number.isFinite(wy)) includeText(axisX - 8 + shift.x, wy + shift.y, label, "end", "middle");
    }
  } else if (showDefaultTicks) {
    const yItems = f.yLog
      ? logGridValues(ymin, ymax, false).major.map((v) => ({ pos: v, label: formatLogTickLabel(v) }))
      : coordIntegerTicks(ymin, ymax, plot.yStep).map((v) => ({ pos: v, label: String(v) }));
    for (const t of yItems) {
      const wy = coordWorldY(samplePlot, t.pos);
      if (Number.isFinite(wy)) includeText(axisX - 8, wy, t.label, "end", "middle");
    }
  }
  const drawOrigin = showAxes && (plot.showOrigin === true || (plot.showOrigin !== false && f.xZeroIn && f.yZeroIn));
  if (drawOrigin) includeText(axisX - 4, axisY + 3, "O", "end", "hanging");
  const lx = showAxes ? coordAxisLabelText(plot.axisLabelX, "x") : "";
  const ly = showAxes ? coordAxisLabelText(plot.axisLabelY, "y") : "";
  if (lx) {
    const xPosMode = coordXAxisNamePlacement(plot);
    if (xPosMode === "right") {
      includeText(xRight + oh.pos + 18, axisY, lx, "start", "middle");
    } else if (xPosMode === "bottom") {
      includeText((xLeft + xRight) / 2, yBottom + 26, lx, "middle", "hanging");
    } else {
      includeText(xRight + oh.pos + 4, axisY + 2, lx, "start", "hanging");
    }
  }
  if (ly) {
    const yPosMode = coordYAxisNamePlacement(plot);
    const tipX = axisX;
    const tipY = yTop - oh.pos;
    if (yPosMode === "top") {
      includeText(tipX, tipY - 6, ly, "middle", "auto");
    } else if (yPosMode === "side") {
      const sideX = xLeft - 42;
      const sideY = (yTop + yBottom) / 2;
      const tw = inkWidth(ly, COORD_BOUNDS_FONT);
      include(sideX - 10, sideY - tw / 2);
      include(sideX + 10, sideY + tw / 2);
    } else {
      const place = coordYAxisNamePlace(ly);
      const anchor = place.anchor === "end" ? "end" : "start";
      includeText(tipX + place.dx, tipY + place.dy, ly, anchor, "auto");
    }
  }
  if (plot.scaleBar) {
    const sbText = typeof plot.scaleBar === "string" ? plot.scaleBar : String(plot.scaleBar.text || "");
    if (sbText) includeText(xRight, yBottom + 18, sbText, "end", "hanging");
  }
  return { minX, minY, maxX, maxY };
}

export function addCoordPlotBounds(plot, add) {
  const b = coordPlotBounds(plot);
  add(b.minX, b.minY);
  add(b.maxX, b.maxY);
}

/** Integer (or stepped) ticks in [min, max], skipping 0. step defaults to 1. Capped at 500 to prevent OOM on huge ranges. */
export function coordIntegerTicks(min, max, step) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || !(max >= min)) return [];
  let stepN = positiveOr(step, 1);
  const span = max - min;
  if (span / stepN > 500) {
    const rough = span / 10;
    const mag = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-9))));
    const norm = rough / mag;
    stepN = norm >= 5 ? 5 * mag : norm >= 2 ? 2 * mag : mag;
  }
  const out = [];
  const k0 = Math.ceil((min - 1e-9) / stepN);
  const k1 = Math.floor((max + 1e-9) / stepN);
  for (let k = k0; k <= k1 && out.length < 500; k++) {
    let v = k * stepN;
    if (Math.abs(v) < 1e-8) continue;
    if (Math.abs(v - Math.round(v)) < 1e-8) v = Math.round(v);
    else v = Math.round(v * 1e9) / 1e9;
    out.push(v);
  }
  return out;
}

function coordNearZero(u) {
  return Math.abs(u) < 1e-9;
}

function coordLogBase(params) {
  const b = params && params.base;
  if (b === "e" || b === "E") return Math.E;
  const n = Number(b);
  if (Number.isFinite(n) && n > 0 && n !== 1) return n;
  return 10;
}

function coordCircleRadius(params) {
  const p = params || {};
  if (Number.isFinite(Number(p.r)) && Number(p.r) > 0) return Number(p.r);
  if (Number.isFinite(Number(p.r2)) && Number(p.r2) > 0) return Math.sqrt(Number(p.r2));
  return 1;
}

function coordIsDeg(plot) {
  return !!(plot && plot.xAngleUnit === "deg");
}

/** [uMin, uMax] or null when the curve has no domain. */
export function coordCurveDomain(curve) {
  const d = curve && curve.domain;
  if (!Array.isArray(d) || d.length < 2) return null;
  const a = Number(d[0]);
  const b = Number(d[1]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return a <= b ? [a, b] : [b, a];
}

export function coordCurveStyle(curve) {
  const s = curve && (curve.style || curve.lineStyle);
  if (s === "dashed" || s === "dotted" || s === "dashdot" || s === "solid") return s;
  return "solid";
}

/** Paper / light-canvas ink. Never a fallback white. */
export const COORD_CURVE_INK_PAPER = "#111111";
/** Dark-canvas ink when the curve has no explicit color. */
export const COORD_CURVE_INK_DARK = "#e6e8eb";

/**
 * Stroke for a curve. Missing color is paper black (or a light stroke on
 * a dark canvas). A missing label or a single curve must not become white.
 * @param {object} curve
 * @param {"paper"|"dark"|undefined} theme
 */
export function coordCurveInk(curve, theme) {
  const raw = curve && curve.color != null ? String(curve.color).trim() : "";
  if (raw) return raw;
  if (curve && curve.role === "solution") return theme === "dark" ? "#f87171" : "#dc2626";
  return theme === "dark" ? COORD_CURVE_INK_DARK : COORD_CURVE_INK_PAPER;
}

function evalPiecewiseCurveY(curve, x) {
  const rawPts =
    (curve.params && Array.isArray(curve.params.points) ? curve.params.points : null) ||
    (Array.isArray(curve.points) ? curve.points : []);
  if (!rawPts.length) return NaN;
  const runs = [];
  let cur = [];
  for (const raw of rawPts) {
    const pt = parseCurvePoint(raw);
    if (!pt) {
      if (cur.length >= 2) runs.push(cur);
      cur = [];
      continue;
    }
    cur.push(pt);
  }
  if (cur.length >= 2) runs.push(cur);
  const isSpline = curve.type === "spline";
  const tension = curve.params && curve.params.tension != null ? Number(curve.params.tension) : 0.5;
  const s = Math.max(0, Math.min(1, Number.isFinite(tension) ? tension : 0.5));
  for (const run of runs) {
    for (let i = 0; i < run.length - 1; i++) {
      const p1 = run[i];
      const p2 = run[i + 1];
      const lo = Math.min(p1.u, p2.u);
      const hi = Math.max(p1.u, p2.u);
      if (x < lo - 1e-9 || x > hi + 1e-9) continue;
      if (Math.abs(p2.u - p1.u) < 1e-12) continue;
      if (!isSpline || run.length <= 2) {
        const t = (x - p1.u) / (p2.u - p1.u);
        return p1.v + t * (p2.v - p1.v);
      }
      // Binary search parameter t on monotonic Hermite x(t) for Catmull-Rom spline
      const p0 = run[Math.max(0, i - 1)];
      const p3 = run[Math.min(run.length - 1, i + 2)];
      const m1u = s * (p2.u - p0.u);
      const m1v = s * (p2.v - p0.v);
      const m2u = s * (p3.u - p1.u);
      const m2v = s * (p3.v - p1.v);
      const evalU = (t) => {
        const t2 = t * t;
        const t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * p1.u + (t3 - 2 * t2 + t) * m1u + (-2 * t3 + 3 * t2) * p2.u + (t3 - t2) * m2u;
      };
      const evalV = (t) => {
        const t2 = t * t;
        const t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * p1.v + (t3 - 2 * t2 + t) * m1v + (-2 * t3 + 3 * t2) * p2.v + (t3 - t2) * m2v;
      };
      const inc = p2.u >= p1.u;
      let a = 0;
      let b = 1;
      for (let k = 0; k < 32; k++) {
        const mid = (a + b) / 2;
        const um = evalU(mid);
        if ((inc && um < x) || (!inc && um > x)) a = mid;
        else b = mid;
      }
      return evalV((a + b) / 2);
    }
  }
  return NaN;
}

export function coordEvalY(curve, x, plot) {
  const p = curve.params || {};
  const type = curve.type || "none";
  if (type === "line") return (p.m ?? 1) * x + (p.c ?? 0);
  if (type === "quad") return (p.a ?? 1) * x * x + (p.b ?? 0) * x + (p.c ?? 0);
  if (type === "cubic") {
    return (p.a ?? 1) * x * x * x + (p.b ?? 0) * x * x + (p.c ?? 0) * x + (p.d ?? 0);
  }
  if (type === "poly") {
    const coeffs = Array.isArray(p.coeffs) ? p.coeffs : [];
    if (!coeffs.length) return NaN;
    let acc = 0;
    for (let i = coeffs.length - 1; i >= 0; i--) {
      acc = acc * x + (Number(coeffs[i]) || 0);
    }
    return acc;
  }
  if (type === "reciprocal") {
    const a = p.a ?? 1;
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const pow = p.p ?? 1;
    const dx = x - h;
    if (Math.abs(dx) < 1e-6) return NaN;
    const denom = Math.pow(dx, pow);
    if (!Number.isFinite(denom) || Math.abs(denom) < 1e-12) return NaN;
    return a / denom + k;
  }
  if (type === "normal") {
    const mu = p.mu ?? 0;
    const sigma = p.sigma ?? 1;
    if (!(sigma > 0)) return NaN;
    const A = p.A != null && Number.isFinite(Number(p.A)) ? Number(p.A) : 1 / (sigma * Math.sqrt(2 * Math.PI));
    const z = (x - mu) / sigma;
    return A * Math.exp(-0.5 * z * z);
  }
  if (type === "power") {
    const a = p.a ?? 1;
    const pow = p.p ?? 2;
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const dx = x - h;
    if (dx < 0 && !Number.isInteger(pow)) return NaN;
    return a * Math.pow(dx, pow) + k;
  }
  if (type === "sqrt") {
    const a = p.a ?? 1;
    const b = p.b ?? 1;
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const inside = b * (x - h);
    if (inside < 0) return NaN;
    return a * Math.sqrt(inside) + k;
  }
  if (type === "abs") {
    const a = p.a ?? 1;
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    return a * Math.abs(x - h) + k;
  }
  if (type === "log" || type === "log10") {
    const c = p.c ?? 1;
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const arg = c * (x - h);
    if (arg <= 0) return NaN;
    const base = type === "log10" ? 10 : coordLogBase(p);
    const denom = Math.log(base);
    if (!Number.isFinite(denom) || Math.abs(denom) < 1e-15) return NaN;
    return (p.a ?? 1) * (Math.log(arg) / denom) + k;
  }
  if (type === "ln") {
    const c = p.c ?? 1;
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const arg = c * (x - h);
    if (arg <= 0) return NaN;
    return (p.a ?? 1) * Math.log(arg) + k;
  }
  if (type === "exp") {
    const a = p.a ?? 1;
    const b = p.b ?? Math.E;
    const k = p.k ?? 1;
    const h = p.h ?? 0;
    const d = p.d ?? 0;
    if (!(b > 0)) return NaN;
    return a * Math.pow(b, k * (x - h)) + d;
  }
  if (type === "sin" || type === "cos" || type === "tan") {
    const A = p.A ?? 1;
    const B = p.B ?? 1;
    const C = p.C ?? 0;
    const D = p.D ?? 0;
    let arg = B * x + C;
    if (coordIsDeg(plot)) arg *= Math.PI / 180;
    if (type === "tan") {
      const c = Math.cos(arg);
      if (Math.abs(c) < 1e-3) return NaN;
      return A * Math.tan(arg) + D;
    }
    if (type === "sin") return A * Math.sin(arg) + D;
    return A * Math.cos(arg) + D;
  }
  if (type === "polyline" || type === "spline") {
    return evalPiecewiseCurveY(curve, x);
  }
  return NaN;
}

function coordFmtNum(n) {
  if (!Number.isFinite(n)) return "?";
  if (Math.abs(n) < 1e-12) return "0";
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  return (Math.round(n * 1000) / 1000).toString();
}

function coordFmtBase(base) {
  if (base === Math.E || base === "e" || base === "E") return "e";
  const n = Number(base);
  if (Number.isFinite(n)) return coordFmtNum(n);
  return String(base);
}

function coordSignedJoin(hasPrev, coef, body) {
  if (!hasPrev) return (coef < 0 ? "−" : "") + body;
  return (coef < 0 ? " − " : " + ") + body;
}

/** Visible curve-label string (custom text, or the algebraic/numeric formula). */
export function coordCurveLabelText(curve, plot) {
  const lab = curve && curve.label;
  if (!lab || !lab.show) return "";
  const custom =
    lab.customText != null && String(lab.customText) !== ""
      ? String(lab.customText)
      : lab.text != null
        ? String(lab.text)
        : "";
  if (lab.kind === "formula") return coordCurveFormulaText(curve, lab.formulaMode, plot);
  if (lab.kind === "custom" || custom.trim() !== "") return custom.trim();
  return coordCurveFormulaText(curve, lab.formulaMode, plot);
}

function coordCurveFormulaText(curve, mode, optPlot) {
  const p = curve.params || {};
  const type = curve.type || "line";
  const alg = mode !== "numeric";
  if (type === "vline") {
    if (alg) return "x = k";
    return "x = " + coordFmtNum(p.x ?? 0);
  }
  if (type === "line") {
    if (alg) return "y = mx+c";
    const m = p.m ?? 1;
    const c = p.c ?? 0;
    let s = "y = ";
    if (Math.abs(m) < 1e-12) s += (c < 0 ? "−" : "") + coordFmtNum(Math.abs(c));
    else {
      if (Math.abs(m - 1) < 1e-12) s += "x";
      else if (Math.abs(m + 1) < 1e-12) s += "−x";
      else s += (m < 0 ? "−" : "") + coordFmtNum(Math.abs(m)) + "x";
      if (Math.abs(c) >= 1e-12) s += coordSignedJoin(true, c, coordFmtNum(Math.abs(c)));
    }
    return s;
  }
  if (type === "quad") {
    if (alg) return "y = ax²+bx+c";
    const a = p.a ?? 1;
    const b = p.b ?? 0;
    const c = p.c ?? 0;
    const parts = [];
    if (Math.abs(a) >= 1e-12) {
      if (Math.abs(a - 1) < 1e-12) parts.push("x²");
      else if (Math.abs(a + 1) < 1e-12) parts.push("−x²");
      else parts.push((a < 0 ? "−" : "") + coordFmtNum(Math.abs(a)) + "x²");
    }
    if (Math.abs(b) >= 1e-12) {
      const abs = Math.abs(b);
      const body = abs === 1 ? "x" : coordFmtNum(abs) + "x";
      parts.push(coordSignedJoin(parts.length > 0, b, body));
    }
    if (Math.abs(c) >= 1e-12 || !parts.length) {
      parts.push(coordSignedJoin(parts.length > 0, c, coordFmtNum(Math.abs(c))));
    }
    return "y = " + parts.join("");
  }
  if (type === "log" || type === "log10") {
    if (alg) return "y = a·log_b(x)";
    const a = p.a ?? 1;
    const base = type === "log10" ? 10 : coordLogBase(p);
    const bs = coordFmtBase(base);
    let head = "y = ";
    if (Math.abs(a - 1) < 1e-12) head += "log";
    else if (Math.abs(a + 1) < 1e-12) head += "−log";
    else head += coordFmtNum(a) + "log";
    return head + (bs === "10" ? "₁₀" : "₍" + bs + "₎") + "(x)";
  }
  if (type === "ln") {
    if (alg) return "y = a·ln(x)";
    const a = p.a ?? 1;
    if (Math.abs(a - 1) < 1e-12) return "y = ln(x)";
    if (Math.abs(a + 1) < 1e-12) return "y = −ln(x)";
    return "y = " + coordFmtNum(a) + "ln(x)";
  }
  if (type === "exp") {
    if (alg) return "y = a·bˣ";
    const a = p.a ?? 1;
    const b = p.b ?? Math.E;
    const bs = b === Math.E ? "e" : coordFmtNum(b);
    let head = "y = ";
    if (Math.abs(a - 1) < 1e-12) head += "";
    else if (Math.abs(a + 1) < 1e-12) head += "−";
    else head += coordFmtNum(a) + "·";
    return head + bs + "ˣ";
  }
  if (type === "circle") {
    const form =
      p.circleForm === "center" ? "center" : p.circleForm === "standard" ? "standard" : "general";
    if (alg) {
      if (form === "center") return "centre (h,k), r";
      if (form === "standard") return "(x−h)²+(y−k)²=r²";
      return "x²+y²+Dx+Ey+F=0";
    }
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const r = coordCircleRadius(p);
    const r2 = Number.isFinite(Number(p.r2)) ? Number(p.r2) : r * r;
    if (form === "center") {
      return "centre (" + coordFmtNum(h) + "," + coordFmtNum(k) + "), r=" + coordFmtNum(r);
    }
    if (form === "standard") {
      const hx = Math.abs(h) < 1e-12 ? "x" : "x" + (h < 0 ? "+" : "−") + coordFmtNum(Math.abs(h));
      const ky = Math.abs(k) < 1e-12 ? "y" : "y" + (k < 0 ? "+" : "−") + coordFmtNum(Math.abs(k));
      return "(" + hx + ")²+(" + ky + ")²=" + coordFmtNum(Math.abs(r2));
    }
    const D = Number.isFinite(Number(p.D)) ? Number(p.D) : -2 * h;
    const E = Number.isFinite(Number(p.E)) ? Number(p.E) : -2 * k;
    const F = Number.isFinite(Number(p.F)) ? Number(p.F) : h * h + k * k - r2;
    let s = "x²+y²";
    if (Math.abs(D) >= 1e-12) s += coordSignedJoin(true, D, coordFmtNum(Math.abs(D)) + "x");
    if (Math.abs(E) >= 1e-12) s += coordSignedJoin(true, E, coordFmtNum(Math.abs(E)) + "y");
    if (Math.abs(F) >= 1e-12) s += coordSignedJoin(true, F, coordFmtNum(Math.abs(F)));
    return s + " = 0";
  }
  if (type === "sin" || type === "cos" || type === "tan") {
    const fn = type;
    const A = p.A ?? 1;
    const B = p.B ?? 1;
    const C = p.C ?? 0;
    const D = p.D ?? 0;
    const deg = !!optPlot && optPlot.xAngleUnit === "deg";
    if (alg) {
      if (type === "tan") return deg ? "y = A tan((Bx)°)" : "y = A tan(Bx)";
      return deg ? "y = A " + fn + "((Bx+C)°)+D" : "y = A " + fn + "(Bx+C)+D";
    }
    let s = "y = ";
    const absA = Math.abs(A);
    if (A < 0) s += "−";
    if (absA !== 1) s += coordFmtNum(absA);
    s += fn + "(";
    let arg = "";
    if (Math.abs(B - 1) < 1e-12) arg += "x";
    else if (Math.abs(B + 1) < 1e-12) arg += "−x";
    else arg += (B < 0 ? "−" : "") + coordFmtNum(Math.abs(B)) + "x";
    if (type !== "tan" && Math.abs(C) >= 1e-12) {
      arg += coordSignedJoin(true, C, coordFmtNum(Math.abs(C)));
    }
    s += deg ? "(" + arg + ")°" : arg;
    s += ")";
    if (type !== "tan" && Math.abs(D) >= 1e-12) {
      s += coordSignedJoin(true, D, coordFmtNum(Math.abs(D)));
    }
    return s;
  }
  if (type === "cubic") {
    if (alg) return "y = ax³+bx²+cx+d";
    return "y = P(x)";
  }
  if (type === "poly") {
    return "y = P(x)";
  }
  if (type === "reciprocal") {
    if (alg) return "y = a/x";
    const a = p.a ?? 1;
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const denom = Math.abs(h) < 1e-12 ? "x" : `(x${h < 0 ? "+" : "−"}${coordFmtNum(Math.abs(h))})`;
    let s = `y = ${coordFmtNum(a)}/${denom}`;
    if (Math.abs(k) >= 1e-12) s += coordSignedJoin(true, k, coordFmtNum(Math.abs(k)));
    return s;
  }
  if (type === "normal") {
    return alg ? "N(μ, σ²)" : `N(${coordFmtNum(p.mu ?? 0)}, ${coordFmtNum(p.sigma ?? 1)}²)`;
  }
  if (type === "power") {
    return alg ? "y = a·x^p" : `y = ${coordFmtNum(p.a ?? 1)}x^${coordFmtNum(p.p ?? 2)}`;
  }
  if (type === "sqrt") {
    return alg ? "y = a√x" : `y = ${coordFmtNum(p.a ?? 1)}√x`;
  }
  if (type === "abs") {
    const h = p.h ?? 0;
    const inside = Math.abs(h) < 1e-12 ? "x" : `x${h < 0 ? "+" : "−"}${coordFmtNum(Math.abs(h))}`;
    return alg ? "y = |x|" : `y = |${inside}|`;
  }
  return "";
}

/** Intersection of the segment with one horizontal window edge. */
function clipYEdge(u0, v0, u1, v1, yLo, yHi) {
  const in0 = v0 >= yLo - 1e-9 && v0 <= yHi + 1e-9;
  const outV = in0 ? v1 : v0;
  const bound = outV > yHi ? yHi : outV < yLo ? yLo : null;
  if (bound == null) return null;
  const dy = v1 - v0;
  if (Math.abs(dy) < 1e-15) return null;
  const t = (bound - v0) / dy;
  if (t < -1e-6 || t > 1 + 1e-6) return null;
  const tt = Math.min(1, Math.max(0, t));
  return { u: u0 + tt * (u1 - u0), v: bound };
}

/** Both ends outside, but the segment still crosses [yLo, yHi]. */
function crossWindow(u0, v0, u1, v1, yLo, yHi) {
  const dy = v1 - v0;
  if (Math.abs(dy) < 1e-15) return null;
  const tAt = (y) => (y - v0) / dy;
  let t0 = tAt(yLo);
  let t1 = tAt(yHi);
  if (t0 > t1) {
    const swap = t0;
    t0 = t1;
    t1 = swap;
  }
  const lo = Math.max(0, t0);
  const hi = Math.min(1, t1);
  if (hi - lo < 1e-8) return null;
  const at = (t) => ({ u: u0 + t * (u1 - u0), v: v0 + t * dy });
  return [at(lo), at(hi)];
}

/** Normalize a point entry [u,v] or {x,y} (null returns null for break). */
function parseCurvePoint(pt) {
  if (pt == null) return null;
  if (Array.isArray(pt) && pt.length >= 2) {
    const u = Number(pt[0]);
    const v = Number(pt[1]);
    return Number.isFinite(u) && Number.isFinite(v) ? { u, v } : null;
  }
  if (typeof pt === "object") {
    const u = Number(pt.x != null ? pt.x : pt.u);
    const v = Number(pt.y != null ? pt.y : pt.v);
    return Number.isFinite(u) && Number.isFinite(v) ? { u, v } : null;
  }
  return null;
}

/** Catmull-Rom spline evaluation in world-point runs. */
function sampleCatmullRomRun(worldPts, subdiv = 14, tension = 0.5) {
  if (worldPts.length <= 2) return worldPts.slice();
  const out = [];
  const n = worldPts.length;
  const s = Math.max(0, Math.min(1, Number.isFinite(Number(tension)) ? Number(tension) : 0.5));
  for (let i = 0; i < n - 1; i++) {
    const p0 = worldPts[Math.max(0, i - 1)];
    const p1 = worldPts[i];
    const p2 = worldPts[i + 1];
    const p3 = worldPts[Math.min(n - 1, i + 2)];
    const m1x = s * (p2.x - p0.x);
    const m1y = s * (p2.y - p0.y);
    const m2x = s * (p3.x - p1.x);
    const m2y = s * (p3.y - p1.y);
    for (let k = 0; k < subdiv; k++) {
      const t = k / subdiv;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      out.push({
        x: h00 * p1.x + h10 * m1x + h01 * p2.x + h11 * m2x,
        y: h00 * p1.y + h10 * m1y + h01 * p2.y + h11 * m2y,
      });
    }
  }
  out.push(worldPts[n - 1]);
  return out;
}

export function coordSampleOneCurve(plot, curve) {
  const type = curve.type || "none";
  if (!type || type === "none") return [];
  const pts = [];
  const dom = coordCurveDomain(curve);
  if (type === "polyline" || type === "spline") {
    const rawPts = (curve.params && Array.isArray(curve.params.points) ? curve.params.points : null) ||
      (Array.isArray(curve.points) ? curve.points : []);
    if (!rawPts.length) return pts;
    const runs = [];
    let cur = [];
    for (const raw of rawPts) {
      const p = parseCurvePoint(raw);
      if (!p) {
        if (cur.length) { runs.push(cur); cur = []; }
        continue;
      }
      if (dom && (p.u < dom[0] - 1e-9 || p.u > dom[1] + 1e-9)) continue;
      const wp = coordWorldFromAxis(plot, p.u, p.v);
      if (Number.isFinite(wp.x) && Number.isFinite(wp.y)) cur.push(wp);
    }
    if (cur.length) runs.push(cur);
    const tension = curve.params && curve.params.tension != null ? Number(curve.params.tension) : 0.5;
    for (let r = 0; r < runs.length; r++) {
      if (r > 0) pts.push(null);
      const sampled = type === "spline" ? sampleCatmullRomRun(runs[r], 14, tension) : runs[r];
      for (const wp of sampled) pts.push(wp);
    }
    return pts;
  }
  if (type === "circle") {
    const p = curve.params || {};
    const h = p.h ?? 0;
    const k = p.k ?? 0;
    const r = coordCircleRadius(p);
    const n = 96;
    for (let i = 0; i <= n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const u = h + r * Math.cos(ang);
      const v = k + r * Math.sin(ang);
      const outsideDom = dom && (u < dom[0] - 1e-9 || u > dom[1] + 1e-9);
      if (outsideDom || u < plot.xmin || u > plot.xmax || v < plot.ymin || v > plot.ymax) {
        pts.push(null);
      } else {
        pts.push(coordWorldFromAxis(plot, u, v));
      }
    }
    return pts;
  }
  if (type === "vline") {
    const x = Number((curve.params || {}).x);
    if (!Number.isFinite(x)) return pts;
    if (dom && (x < dom[0] - 1e-9 || x > dom[1] + 1e-9)) return pts;
    if (x < plot.xmin - 1e-9 || x > plot.xmax + 1e-9) return pts;
    return [coordWorldFromAxis(plot, x, plot.ymin), coordWorldFromAxis(plot, x, plot.ymax)];
  }
  const pObj = curve.params || {};
  const needsPosX =
    (type === "log" || type === "log10" || type === "ln") && (pObj.c ?? 1) > 0 && (pObj.h ?? 0) === 0;
  const isTrig = type === "sin" || type === "cos" || type === "tan";
  const isSpecial = isTrig || type === "reciprocal" || type === "normal" || type === "sqrt";
  const n = isSpecial ? 280 : 160;
  let x0 = plot.xmin;
  let x1 = plot.xmax;
  if (dom) {
    x0 = Math.max(x0, dom[0]);
    x1 = Math.min(x1, dom[1]);
  }
  if (needsPosX) x0 = Math.max(x0, 1e-4);
  if (x1 <= x0) return pts;
  const fSample = coordPlotFrame(plot);
  const useLogX = fSample.xLog && x0 > 0 && x1 > x0;
  const logX0 = useLogX ? Math.log10(x0) : 0;
  const logX1 = useLogX ? Math.log10(x1) : 0;
  const recipH = type === "reciprocal" ? (pObj.h ?? 0) : null;
  let prevU = null;
  let prevV = null;
  let prevIn = false;
  const yLo = plot.ymin;
  const yHi = plot.ymax;
  for (let i = 0; i <= n; i++) {
    const u = useLogX ? Math.pow(10, logX0 + ((logX1 - logX0) * i) / n) : x0 + ((x1 - x0) * i) / n;
    const v = coordEvalY(curve, u, plot);
    const finite = Number.isFinite(v);
    const inside = finite && v >= yLo - 1e-9 && v <= yHi + 1e-9;
    const crossedRecip = recipH != null && prevU != null && prevU < recipH && u > recipH;
    if (crossedRecip) {
      pts.push(null);
      if (inside) pts.push(coordWorldFromAxis(plot, u, v));
      prevU = u;
      prevV = finite ? v : null;
      prevIn = inside;
      continue;
    }
    if (prevU != null && finite && Number.isFinite(prevV) && prevIn !== inside) {
      const edge = clipYEdge(prevU, prevV, u, v, yLo, yHi);
      if (edge) pts.push(coordWorldFromAxis(plot, edge.u, edge.v));
      if (!inside) pts.push(null);
    } else if (prevU != null && !prevIn && !inside && finite && Number.isFinite(prevV)) {
      const span = crossWindow(prevU, prevV, u, v, yLo, yHi);
      if (span) {
        pts.push(coordWorldFromAxis(plot, span[0].u, span[0].v));
        pts.push(coordWorldFromAxis(plot, span[1].u, span[1].v));
        pts.push(null);
      } else pts.push(null);
    } else if (!inside) {
      pts.push(null);
    }
    if (inside) {
      if ((type === "tan" || type === "reciprocal") && prevIn && Math.abs(v - prevV) > (yHi - yLo) * 0.85) {
        pts.push(null);
      }
      pts.push(coordWorldFromAxis(plot, u, v));
    }
    prevU = u;
    prevV = finite ? v : null;
    prevIn = inside;
  }
  return pts;
}

function curveFrameAt(pts, idx) {
  const i0 = Math.max(0, idx - 1);
  const i1 = Math.min(pts.length - 1, idx + 1);
  let tx = pts[i1].x - pts[i0].x;
  let ty = pts[i1].y - pts[i0].y;
  const len = Math.hypot(tx, ty) || 1;
  tx /= len;
  ty /= len;
  let nx = -ty;
  let ny = tx;
  if (ny > 0 || (Math.abs(ny) < 1e-9 && nx < 0)) {
    nx = -nx;
    ny = -ny;
  }
  return { nx, ny };
}

function otherCurveSamples(plot, curve) {
  const out = [];
  for (const other of plot.curves || []) {
    if (!other || other === curve) continue;
    if (other.id && curve.id && other.id === curve.id) continue;
    for (const p of coordSampleOneCurve(plot, other)) {
      if (p) out.push(p);
    }
  }
  return out;
}

/**
 * Only a real number is an explicit fraction along the curve.
 * Omitted t, a blank, and "auto" must not inherit the historical 0.55 default.
 */
export function curveLabelTExplicit(t) {
  if (t == null || t === "") return false;
  if (typeof t === "string" && t.trim().toLowerCase() === "auto") return false;
  return Number.isFinite(Number(t));
}

function labelInkBox(text, x, y) {
  const fs = 14;
  const w = Math.max(14, String(text || "").length * fs * 0.56);
  const h = fs;
  return { x0: x - w / 2, y0: y - h * 0.62, x1: x + w / 2, y1: y + h * 0.48 };
}

function distPointToBox(px, py, box) {
  const dx = Math.max(box.x0 - px, 0, px - box.x1);
  const dy = Math.max(box.y0 - py, 0, py - box.y1);
  return Math.hypot(dx, dy);
}

function distBoxToHLine(box, y) {
  if (y >= box.y0 && y <= box.y1) return 0;
  return Math.min(Math.abs(box.y0 - y), Math.abs(box.y1 - y));
}

function distBoxToVLine(box, x) {
  if (x >= box.x0 && x <= box.x1) return 0;
  return Math.min(Math.abs(box.x0 - x), Math.abs(box.x1 - x));
}

/**
 * Label anchor.
 * An explicit numeric label.t keeps the historical normal offset at that fraction.
 * Omitted t and t:"auto" sample the visible window, then step along the normal
 * until the label box clears the x-axis (|v|≈0), the y-axis (|u|≈0), every
 * curve, and curve intersections. A stored default of 0.55 is not invented here.
 */
export function curveLabelWorld(plot, curve) {
  const text = coordCurveLabelText(curve, plot);
  if (!text) return null;
  const lab = curve.label || {};
  const pts = coordSampleOneCurve(plot, curve).filter(Boolean);
  const explicitT = curveLabelTExplicit(lab.t);
  const nn = Number.isFinite(Number(lab.n)) ? Number(lab.n) : 0.55;
  const scales = coordAxisScales(plot);
  const unit = scales.unitPx;
  if (!pts.length) {
    const fb = coordWorldFromAxis(
      plot,
      ((plot.xmin ?? 0) + (plot.xmax ?? 0)) * 0.55,
      ((plot.ymin ?? 0) + (plot.ymax ?? 0)) * 0.5
    );
    return { text, x: fb.x, y: fb.y - nn * unit };
  }
  const off = nn * unit;
  if (!explicitT) {
    const others = otherCurveSamples(plot, curve);
    const all = pts.concat(others);
    const hitTol = Math.max(8, unit * 0.22);
    const hits = [];
    if (others.length) {
      for (const p of pts) {
        let near = null;
        let best = hitTol;
        for (const q of others) {
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d <= best) {
            best = d;
            near = q;
          }
        }
        if (near) hits.push({ x: (p.x + near.x) / 2, y: (p.y + near.y) / 2 });
      }
    }
    const fLabel = coordPlotFrame(plot);
    const axesVisible = plot.showAxes !== false;
    const gap = Math.max(6, unit * 0.16);
    let best = null;
    let bestScore = -Infinity;
    let fallback = null;
    let fallbackScore = -Infinity;
    for (let i = 2; i < pts.length - 2; i += Math.max(1, Math.round(pts.length / 28))) {
      const fr = curveFrameAt(pts, i);
      for (const sign of [1, -1]) {
        for (const grow of [1, 1.45, 1.9, 2.5, 3.2]) {
          const dist = Math.abs(off) * grow;
          const x = pts[i].x + fr.nx * dist * sign;
          const y = pts[i].y + fr.ny * dist * sign;
          const box = labelInkBox(text, x, y);
          const axisXDist = axesVisible ? distBoxToHLine(box, fLabel.axisY) : Infinity;
          const axisYDist = axesVisible ? distBoxToVLine(box, fLabel.axisX) : Infinity;
          const axis = Math.min(axisXDist, axisYDist);
          let curveClear = Infinity;
          for (const q of all) curveClear = Math.min(curveClear, distPointToBox(q.x, q.y, box));
          let hitClear = Infinity;
          for (const h of hits) hitClear = Math.min(hitClear, distPointToBox(h.x, h.y, box));
          const inside =
            x >= fLabel.xLeft - 14 &&
            x <= fLabel.xRight + 14 &&
            y >= fLabel.yTop - 14 &&
            y <= fLabel.yBottom + 14;
          const clear = Math.min(axis, curveClear, hitClear);
          const score = clear - grow * 4 + (inside ? 8 : 0);
          if (score > fallbackScore) {
            fallbackScore = score;
            fallback = { x, y };
          }
          if (axis < gap || curveClear < gap || hitClear < gap) continue;
          if (axesVisible && (Math.abs(x - fLabel.axisX) < 8 || Math.abs(y - fLabel.axisY) < 8)) continue;
          if (score > bestScore) {
            bestScore = score;
            best = { x, y };
          }
        }
      }
    }
    const pick = best || fallback || pts[Math.round(0.5 * (pts.length - 1))];
    return { text, x: pick.x, y: pick.y };
  }
  const tt = Math.min(1, Math.max(0, Number(lab.t)));
  const idx = Math.min(pts.length - 1, Math.round(tt * (pts.length - 1)));
  const p = pts[idx];
  const fr = curveFrameAt(pts, idx);
  return { text, x: p.x + fr.nx * off, y: p.y + fr.ny * off };
}

function curveDataAttrs(el) {
  if (!el || typeof el !== "object") return "";
  const parts = [];
  if (el.id != null && String(el.id) !== "") parts.push(`data-id="${escapeXml(el.id)}"`);
  if (el.role === "solution") parts.push('data-role="solution"');
  const step = Number(el.solutionStep);
  if (Number.isInteger(step) && step > 0) parts.push(`data-step="${step}"`);
  return parts.length ? " " + parts.join(" ") : "";
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function svgOpenArrow(tipX, tipY, ang, size, lw) {
  const a1 = ang + Math.PI * 0.82;
  const a2 = ang - Math.PI * 0.82;
  const x1 = tipX + Math.cos(a1) * size;
  const y1 = tipY + Math.sin(a1) * size;
  const x2 = tipX + Math.cos(a2) * size;
  const y2 = tipY + Math.sin(a2) * size;
  return `<path d="M${tipX.toFixed(2)},${tipY.toFixed(2)} L${x1.toFixed(2)},${y1.toFixed(2)} M${tipX.toFixed(2)},${tipY.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" fill="none" />\n`;
}

function curveDashAttr(style, lw) {
  const w = Number(lw) || 1.2;
  if (style === "dashed") {
    return ` stroke-dasharray="${(w * 4).toFixed(2)} ${(w * 2.6).toFixed(2)}" stroke-linecap="butt"`;
  }
  if (style === "dotted") {
    return ` stroke-dasharray="${(w * 0.55).toFixed(2)} ${(w * 1.5).toFixed(2)}" stroke-linecap="butt"`;
  }
  if (style === "dashdot") {
    return ` stroke-dasharray="${(w * 4.5).toFixed(2)} ${(w * 2).toFixed(2)} ${(w * 0.8).toFixed(2)} ${(w * 2).toFixed(2)}" stroke-linecap="butt"`;
  }
  return ` stroke-linecap="round"`;
}

function logGridValues(min, max, includeMinor) {
  const major = [];
  const minor = [];
  if (!(min > 0 && max > min)) return { major, minor };
  const e0 = Math.floor(Math.log10(min));
  const e1 = Math.ceil(Math.log10(max));
  for (let e = e0; e <= e1; e++) {
    const base = Math.pow(10, e);
    if (base >= min * (1 - 1e-9) && base <= max * (1 + 1e-9)) major.push(base);
    if (includeMinor) {
      for (let m = 2; m <= 9; m++) {
        const v = m * base;
        if (v > min * (1 + 1e-9) && v < max * (1 - 1e-9)) minor.push(v);
      }
    }
  }
  return { major, minor };
}

function svgAxisBreak(x, y, horiz, size, lw) {
  const s = size;
  const d = horiz
    ? `M${(x - s).toFixed(2)},${y.toFixed(2)} L${(x - s * 0.5).toFixed(2)},${(y - s * 0.7).toFixed(2)} L${(x + s * 0.5).toFixed(2)},${(y + s * 0.7).toFixed(2)} L${(x + s).toFixed(2)},${y.toFixed(2)}`
    : `M${x.toFixed(2)},${(y + s).toFixed(2)} L${(x - s * 0.7).toFixed(2)},${(y + s * 0.5).toFixed(2)} L${(x + s * 0.7).toFixed(2)},${(y - s * 0.5).toFixed(2)} L${x.toFixed(2)},${(y - s).toFixed(2)}`;
  const bg = horiz
    ? `<line x1="${(x - s).toFixed(2)}" y1="${y.toFixed(2)}" x2="${(x + s).toFixed(2)}" y2="${y.toFixed(2)}" stroke="#ffffff" stroke-width="${(Number(lw) * 2.5).toFixed(2)}" />\n`
    : `<line x1="${x.toFixed(2)}" y1="${(y + s).toFixed(2)}" x2="${x.toFixed(2)}" y2="${(y - s).toFixed(2)}" stroke="#ffffff" stroke-width="${(Number(lw) * 2.5).toFixed(2)}" />\n`;
  return bg + `<path d="${d}" fill="none" stroke="#111" stroke-width="${lw}" stroke-linejoin="round" />\n`;
}

function svgPlotMarker(sx, sy, style, r, color, lw) {
  const st = String(style || "x").toLowerCase();
  const c = escapeXml(color || "#111");
  if (st === "dot" || st === "circle") {
    return `<circle cx="${sx.toFixed(2)}" cy="${sy.toFixed(2)}" r="${(r * 0.75).toFixed(2)}" fill="${c}" />\n`;
  }
  if (st === "open") {
    return `<circle cx="${sx.toFixed(2)}" cy="${sy.toFixed(2)}" r="${(r * 0.85).toFixed(2)}" fill="#ffffff" stroke="${c}" stroke-width="${lw}" />\n`;
  }
  if (st === "+") {
    return `<path d="M${(sx - r).toFixed(2)},${sy.toFixed(2)} L${(sx + r).toFixed(2)},${sy.toFixed(2)} M${sx.toFixed(2)},${(sy - r).toFixed(2)} L${sx.toFixed(2)},${(sy + r).toFixed(2)}" stroke="${c}" stroke-width="${lw}" stroke-linecap="round" fill="none" />\n`;
  }
  if (st === "star") {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r * 1.25 : r * 0.52;
      pts.push(`${(sx + Math.cos(ang) * rad).toFixed(2)},${(sy + Math.sin(ang) * rad).toFixed(2)}`);
    }
    return `<polygon points="${pts.join(" ")}" fill="#ffffff" stroke="${c}" stroke-width="${lw}" stroke-linejoin="round" />\n`;
  }
  // default "x"
  const d = r * 0.85;
  return `<path d="M${(sx - d).toFixed(2)},${(sy - d).toFixed(2)} L${(sx + d).toFixed(2)},${(sy + d).toFixed(2)} M${(sx + d).toFixed(2)},${(sy - d).toFixed(2)} L${(sx - d).toFixed(2)},${(sy + d).toFixed(2)}" stroke="${c}" stroke-width="${lw}" stroke-linecap="round" fill="none" />\n`;
}

/**
 * SVG markup for one coord plot in the same userUnit space as documentToSvg's toS.
 * @param {object} plot
 * @param {(x:number,y:number)=>{x:number,y:number}} toS
 * @param {{ stroke?: number, fontPx?: number, markStroke?: number }} inkish
 */
export function svgCoordPlot(plot, toS, inkish = {}) {
  if (!plot) return "";
  const lwNum = inkish.stroke != null ? inkish.stroke : 1.2;
  const lw = lwNum.toFixed(2);
  const fontPx = (inkish.fontPx != null ? inkish.fontPx : 12).toFixed(1);
  const f = coordPlotFrame(plot);
  const { ox, oy, xmin, xmax, ymin, ymax, xLeft, xRight, yTop, yBottom, axisX, axisY, scales } = f;
  const showAxes = plot.showAxes !== false;

  const o = toS(axisX, axisY);
  const oh = showAxes ? coordAxisOverhangPx(plot) : { pos: 0, neg: 0 };
  const sTL = toS(xLeft, yTop);
  const sBR = toS(xRight, yBottom);

  let body = "";
  const fsNum = Number(fontPx);
  const halo = (inkish.oneToOne
    ? Math.min(2.4, Math.max(0.9, fsNum * 0.16))
    : Math.max(3.5, fsNum * 0.28)
  ).toFixed(2);
  const fam =
    'font-family="STIX Two Text, Times New Roman, serif" font-style="italic"';
  const haloAttrs = `fill="#111" stroke="#ffffff" stroke-width="${halo}" stroke-linejoin="round" paint-order="stroke fill"`;

  // 1. Vertical shaded bands (e.g. visible light band on Planck blackbody)
  if (Array.isArray(plot.vBands)) {
    for (const band of plot.vBands) {
      if (!band || typeof band !== "object") continue;
      const x1 = coordWorldX(plot, band.from);
      const x2 = coordWorldX(plot, band.to);
      if (!Number.isFinite(x1) || !Number.isFinite(x2)) continue;
      const p1 = toS(Math.min(x1, x2), yTop);
      const p2 = toS(Math.max(x1, x2), yBottom);
      const fillCol = escapeXml(band.color || "#888888");
      const op = Number.isFinite(Number(band.opacity)) ? Number(band.opacity) : 0.16;
      body += `<rect x="${p1.x.toFixed(2)}" y="${p1.y.toFixed(2)}" width="${Math.max(0.5, p2.x - p1.x).toFixed(2)}" height="${Math.max(0.5, p2.y - p1.y).toFixed(2)}" fill="${fillCol}" fill-opacity="${op}" stroke="none" />\n`;
      if (band.label) {
        body += svgPaintedText({
          text: String(band.label),
          x: (p1.x + p2.x) / 2,
          y: p1.y + (p2.y - p1.y) * 0.14,
          fontPx: (fsNum * 0.85).toFixed(1),
          italicIfPlain: false,
          anchor: "middle",
          baseline: "middle",
          halo,
        });
      }
    }
  }

  // 2. Gridlines (major + optional 5x5 / 10x10 millimeter minor grid, or log gridlines)
  const minorSub = Number.isInteger(Number(plot.minorGrid)) && Number(plot.minorGrid) >= 2 ? Number(plot.minorGrid) : 0;
  const wantGrid = plot.showGrid === true || minorSub >= 2 || !showAxes;
  if (wantGrid) {
    const isExamGrid = plot.gridContrast === "exam";
    const majorStroke = isExamGrid ? "#707070" : "#a8a8a8";
    const minorStroke = isExamGrid ? "#BDBDBD" : "#d0d0d0";
    const majorLw = isExamGrid ? "0.90" : Math.max(0.55, lwNum * 0.6).toFixed(2);
    const minorLw = isExamGrid ? "0.55" : Math.max(0.45, lwNum * 0.38).toFixed(2);
    const drawVGrid = (u, isMajor) => {
      const wx = coordWorldX(plot, u);
      if (!Number.isFinite(wx)) return;
      const sx = toS(wx, yTop).x;
      body += `<line x1="${sx.toFixed(2)}" y1="${sTL.y.toFixed(2)}" x2="${sx.toFixed(2)}" y2="${sBR.y.toFixed(2)}" stroke="${isMajor ? majorStroke : minorStroke}" stroke-width="${isMajor ? majorLw : minorLw}" />\n`;
    };
    const drawHGrid = (v, isMajor) => {
      const wy = coordWorldY(plot, v);
      if (!Number.isFinite(wy)) return;
      const sy = toS(xLeft, wy).y;
      body += `<line x1="${sTL.x.toFixed(2)}" y1="${sy.toFixed(2)}" x2="${sBR.x.toFixed(2)}" y2="${sy.toFixed(2)}" stroke="${isMajor ? majorStroke : minorStroke}" stroke-width="${isMajor ? majorLw : minorLw}" />\n`;
    };
    if (f.xLog) {
      const lg = logGridValues(xmin, xmax, plot.minorGrid !== false);
      for (const v of lg.minor) drawVGrid(v, false);
      for (const v of lg.major) drawVGrid(v, true);
    } else {
      const stepX = positiveOr(plot.gridStepX ?? plot.gridStep ?? plot.xStep, 1);
      if (minorSub >= 2) {
        const mStep = stepX / minorSub;
        const k0 = Math.ceil((xmin - 1e-9) / mStep);
        const k1 = Math.floor((xmax + 1e-9) / mStep);
        for (let k = k0; k <= k1; k++) {
          if (k % minorSub !== 0) drawVGrid(k * mStep, false);
        }
      }
      const k0 = Math.ceil((xmin - 1e-9) / stepX);
      const k1 = Math.floor((xmax + 1e-9) / stepX);
      for (let k = k0; k <= k1; k++) drawVGrid(k * stepX, true);
    }
    if (f.yLog) {
      const lg = logGridValues(ymin, ymax, plot.minorGrid !== false);
      for (const v of lg.minor) drawHGrid(v, false);
      for (const v of lg.major) drawHGrid(v, true);
    } else {
      const stepY = positiveOr(plot.gridStepY ?? plot.gridStep ?? plot.yStep, 1);
      if (minorSub >= 2) {
        const mStep = stepY / minorSub;
        const k0 = Math.ceil((ymin - 1e-9) / mStep);
        const k1 = Math.floor((ymax + 1e-9) / mStep);
        for (let k = k0; k <= k1; k++) {
          if (k % minorSub !== 0) drawHGrid(k * mStep, false);
        }
      }
      const k0 = Math.ceil((ymin - 1e-9) / stepY);
      const k1 = Math.floor((ymax + 1e-9) / stepY);
      for (let k = k0; k <= k1; k++) drawHGrid(k * stepY, true);
    }
  }
  if (!showAxes || plot.showFrame === true) {
    body += `<rect x="${sTL.x.toFixed(2)}" y="${sTL.y.toFixed(2)}" width="${(sBR.x - sTL.x).toFixed(2)}" height="${(sBR.y - sTL.y).toFixed(2)}" fill="none" stroke="${plot.showFrame === true ? "#111" : "#888888"}" stroke-width="${Math.max(0.65, lwNum * 0.7).toFixed(2)}" />\n`;
  }

  // 3. Axes, arrows, axis breaks, ticks & axis labels
  const arrow = Math.max(7, lwNum * 3.2);
  const showArrows = plot.showArrows !== false;
  if (showAxes) {
    const xNeg = toS(xLeft - (f.xZeroIn ? oh.neg : 0), axisY);
    const xPos = toS(xRight + oh.pos, axisY);
    const yNeg = toS(axisX, yBottom + (f.yZeroIn ? oh.neg : 0));
    const yPos = toS(axisX, yTop - oh.pos);
    body += `<line x1="${xNeg.x.toFixed(2)}" y1="${xNeg.y.toFixed(2)}" x2="${xPos.x.toFixed(2)}" y2="${xPos.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" />\n`;
    body += `<line x1="${yNeg.x.toFixed(2)}" y1="${yNeg.y.toFixed(2)}" x2="${yPos.x.toFixed(2)}" y2="${yPos.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" />\n`;
    if (showArrows) {
      body += svgOpenArrow(xPos.x, xPos.y, 0, arrow, lw);
      body += svgOpenArrow(yPos.x, yPos.y, -Math.PI / 2, arrow, lw);
    }

    if (plot.axisBreak && typeof plot.axisBreak === "object") {
      const bSize = Math.max(4, lwNum * 3);
      if (plot.axisBreak.x) {
        const bx = o.x + Math.min(18, (xPos.x - o.x) * 0.12);
        body += svgAxisBreak(bx, o.y, true, bSize, lw);
      }
      if (plot.axisBreak.y) {
        const by = o.y - Math.min(18, (o.y - yPos.y) * 0.12);
        body += svgAxisBreak(o.x, by, false, bSize, lw);
      }
    }

    const tickLen = Math.max(4, lwNum * 2.2);
    const showDefault = plot.showTicks !== false && plot.showTickLabels !== false;
    const xExplicit = normalizeCoordTicks(plot.xTicks);
    const yExplicit = normalizeCoordTicks(plot.yTicks);

    if (xExplicit) {
      for (const t of xExplicit) {
        const wx = coordWorldX(plot, t.pos);
        if (!Number.isFinite(wx)) continue;
        const p = toS(wx, axisY);
        body += `<line x1="${p.x.toFixed(2)}" y1="${(p.y - tickLen).toFixed(2)}" x2="${p.x.toFixed(2)}" y2="${(p.y + tickLen).toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
        const label = coordTickText(t);
        if (label && !coordOriginZeroLabelSuppressed(plot, t.pos, label)) {
          const shift = coordTickPixelShift(t);
          body += svgPaintedText({
            text: label,
            x: p.x + shift.x,
            y: p.y + tickLen + 1 + shift.y,
            fontPx,
            italicIfPlain: !/^[+-]?\d+(?:\.\d+)?$/.test(label.trim()),
            anchor: "middle",
            baseline: "hanging",
            halo,
          });
        }
      }
    } else if (showDefault) {
      if (f.xLog) {
        for (const u of logGridValues(xmin, xmax, false).major) {
          const wx = coordWorldX(plot, u);
          if (!Number.isFinite(wx)) continue;
          const p = toS(wx, axisY);
          body += `<line x1="${p.x.toFixed(2)}" y1="${(p.y - tickLen).toFixed(2)}" x2="${p.x.toFixed(2)}" y2="${(p.y + tickLen).toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          body += svgPaintedText({
            text: formatLogTickLabel(u),
            x: p.x,
            y: p.y + tickLen + 1,
            fontPx,
            italicIfPlain: false,
            anchor: "middle",
            baseline: "hanging",
            halo,
          });
        }
      } else if (plot.angleAxisOn) {
        for (const t of coordAngleTicks(xmin, xmax, coordIsDeg(plot))) {
          const wx = coordWorldX(plot, t.pos);
          if (!Number.isFinite(wx)) continue;
          const p = toS(wx, axisY);
          body += `<line x1="${p.x.toFixed(2)}" y1="${(p.y - tickLen).toFixed(2)}" x2="${p.x.toFixed(2)}" y2="${(p.y + tickLen).toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          body += svgPaintedText({
            text: t.label,
            x: p.x,
            y: p.y + tickLen + 1,
            fontPx,
            italicIfPlain: true,
            anchor: "middle",
            baseline: "hanging",
            halo,
          });
        }
      } else {
        for (const u of coordIntegerTicks(xmin, xmax, plot.xStep)) {
          const wx = coordWorldX(plot, u);
          if (!Number.isFinite(wx)) continue;
          const p = toS(wx, axisY);
          body += `<line x1="${p.x.toFixed(2)}" y1="${(p.y - tickLen).toFixed(2)}" x2="${p.x.toFixed(2)}" y2="${(p.y + tickLen).toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          if (!coordNearZero(u) || !f.xZeroIn) {
            body += `<text x="${p.x.toFixed(2)}" y="${(p.y + tickLen + 1).toFixed(2)}" ${haloAttrs} ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(String(u))}</text>\n`;
          }
        }
      }
    }
    if (yExplicit) {
      for (const t of yExplicit) {
        const wy = coordWorldY(plot, t.pos);
        if (!Number.isFinite(wy)) continue;
        const p = toS(axisX, wy);
        const labelX = toS(axisX - 8, wy).x;
        body += `<line x1="${(p.x - tickLen).toFixed(2)}" y1="${p.y.toFixed(2)}" x2="${(p.x + tickLen).toFixed(2)}" y2="${p.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
        const label = coordTickText(t);
        if (label && !coordOriginZeroLabelSuppressed(plot, t.pos, label)) {
          const shift = coordTickPixelShift(t);
          body += svgPaintedText({
            text: label,
            x: labelX + shift.x,
            y: p.y + shift.y,
            fontPx,
            italicIfPlain: !/^[+-]?\d+(?:\.\d+)?$/.test(label.trim()),
            anchor: "end",
            baseline: "middle",
            halo,
          });
        }
      }
    } else if (showDefault) {
      if (f.yLog) {
        for (const v of logGridValues(ymin, ymax, false).major) {
          const wy = coordWorldY(plot, v);
          if (!Number.isFinite(wy)) continue;
          const p = toS(axisX, wy);
          const labelX = toS(axisX - 8, wy).x;
          body += `<line x1="${(p.x - tickLen).toFixed(2)}" y1="${p.y.toFixed(2)}" x2="${(p.x + tickLen).toFixed(2)}" y2="${p.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          body += svgPaintedText({
            text: formatLogTickLabel(v),
            x: labelX,
            y: p.y,
            fontPx,
            italicIfPlain: false,
            anchor: "end",
            baseline: "middle",
            halo,
          });
        }
      } else {
        for (const v of coordIntegerTicks(ymin, ymax, plot.yStep)) {
          const wy = coordWorldY(plot, v);
          if (!Number.isFinite(wy)) continue;
          const p = toS(axisX, wy);
          const labelX = toS(axisX - 8, wy).x;
          body += `<line x1="${(p.x - tickLen).toFixed(2)}" y1="${p.y.toFixed(2)}" x2="${(p.x + tickLen).toFixed(2)}" y2="${p.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          if (!coordNearZero(v) || !f.yZeroIn) {
            body += `<text x="${labelX.toFixed(2)}" y="${p.y.toFixed(2)}" ${haloAttrs} ${fam} font-size="${fontPx}" text-anchor="end" dominant-baseline="middle">${escapeXml(String(v))}</text>\n`;
          }
        }
      }
    }

    const drawOrigin = plot.showOrigin === true || (plot.showOrigin !== false && f.xZeroIn && f.yZeroIn);
    if (drawOrigin) {
      body += `<text x="${(o.x - 4).toFixed(2)}" y="${(o.y + 3).toFixed(2)}" ${haloAttrs} ${fam} font-size="${fontPx}" text-anchor="end" dominant-baseline="hanging">O</text>\n`;
    }

    const lx = coordAxisLabelText(plot.axisLabelX, "x");
    const ly = coordAxisLabelText(plot.axisLabelY, "y");
    if (lx) {
      const xPosMode = coordXAxisNamePlacement(plot);
      const lxItalic = shouldItalicizeAxisLabel(lx);
      if (xPosMode === "right") {
        body += svgPaintedText({
          text: lx,
          x: xPos.x + 18,
          y: xPos.y,
          fontPx,
          italicIfPlain: lxItalic,
          anchor: "start",
          baseline: "middle",
          halo,
        });
      } else if (xPosMode === "bottom") {
        const sMid = toS((xLeft + xRight) / 2, yBottom);
        body += svgPaintedText({
          text: lx,
          x: sMid.x,
          y: sMid.y + Math.max(22, fsNum * 1.75),
          fontPx,
          italicIfPlain: lxItalic,
          anchor: "middle",
          baseline: "hanging",
          halo,
        });
      } else {
        body += svgPaintedText({
          text: lx,
          x: xPos.x + 4,
          y: xPos.y + 2,
          fontPx,
          italicIfPlain: lxItalic,
          anchor: "start",
          baseline: "hanging",
          halo,
        });
      }
    }
    if (ly) {
      const yPosMode = coordYAxisNamePlacement(plot);
      const lyItalic = shouldItalicizeAxisLabel(ly);
      if (yPosMode === "top") {
        body += svgPaintedText({
          text: ly,
          x: yPos.x,
          y: yPos.y - 6,
          fontPx,
          italicIfPlain: lyItalic,
          anchor: "middle",
          baseline: "auto",
          halo,
        });
      } else if (yPosMode === "side") {
        const sMid = toS(xLeft, (yTop + yBottom) / 2);
        const sideX = sMid.x - Math.max(36, fsNum * 2.6);
        body += svgPaintedText({
          text: ly,
          x: sideX,
          y: sMid.y,
          fontPx,
          italicIfPlain: lyItalic,
          anchor: "middle",
          baseline: "middle",
          halo,
          extra: `transform="rotate(-90 ${sideX.toFixed(2)} ${sMid.y.toFixed(2)})"`,
        });
      } else {
        const place = coordYAxisNamePlace(ly, arrow);
        body += svgPaintedText({
          text: ly,
          x: yPos.x + place.dx,
          y: yPos.y + place.dy,
          fontPx,
          italicIfPlain: lyItalic,
          anchor: place.anchor,
          baseline: "auto",
          halo,
        });
      }
    }
  }

  // 4. Curves
  const curves = Array.isArray(plot.curves) ? plot.curves : [];
  const samplePlot = {
    ...plot,
    ox,
    oy,
    unitPx: scales.unitPx,
    xUnitPx: scales.xUnitPx,
    yUnitPx: scales.yUnitPx,
    xmin,
    xmax,
    ymin,
    ymax,
  };
  for (const curve of curves) {
    let d = "";
    let pen = false;
    let firstScreen = null;
    let lastScreen = null;
    for (const pt of coordSampleOneCurve(samplePlot, curve)) {
      if (!pt) {
        pen = false;
        continue;
      }
      const s = toS(pt.x, pt.y);
      if (!firstScreen) firstScreen = s;
      lastScreen = s;
      if (!pen) {
        d += `M${s.x.toFixed(2)},${s.y.toFixed(2)}`;
        pen = true;
      } else d += `L${s.x.toFixed(2)},${s.y.toFixed(2)}`;
    }
    if (d) {
      const dash = curveDashAttr(coordCurveStyle(curve), lw);
      const stroke = escapeXml(coordCurveInk(curve, "paper"));
      body += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${lw}" stroke-linejoin="round"${dash}${curveDataAttrs(curve)} />\n`;
      if (Array.isArray(curve.endpoints) && firstScreen && lastScreen) {
        const er = Math.max(3, lwNum * 2.3).toFixed(2);
        const ends = [
          [curve.endpoints[0], firstScreen],
          [curve.endpoints[1], lastScreen],
        ];
        for (const [kind, sp] of ends) {
          if (kind === "open") {
            body += `<circle cx="${sp.x.toFixed(2)}" cy="${sp.y.toFixed(2)}" r="${er}" fill="#ffffff" stroke="${stroke}" stroke-width="${lw}" />\n`;
          } else if (kind === "closed") {
            body += `<circle cx="${sp.x.toFixed(2)}" cy="${sp.y.toFixed(2)}" r="${er}" fill="${stroke}" stroke="${stroke}" stroke-width="${lw}" />\n`;
          }
        }
      }
    }
  }

  // 5. Experimental scatter markers (×, +, dot, open, star)
  if (Array.isArray(plot.markers)) {
    const mLw = Math.max(1, lwNum * 0.95).toFixed(2);
    for (const m of plot.markers) {
      if (!m || typeof m !== "object") continue;
      const wp = coordWorldFromAxis(samplePlot, m.x, m.y);
      if (!Number.isFinite(wp.x) || !Number.isFinite(wp.y)) continue;
      const sp = toS(wp.x, wp.y);
      const mr = positiveOr(m.size, Math.max(4, lwNum * 3));
      body += svgPlotMarker(sp.x, sp.y, m.style || "x", mr, m.color || "#111", mLw);
      if (m.label) {
        body += svgPaintedText({
          text: String(m.label),
          x: sp.x + num(m.ox, mr + 5),
          y: sp.y + num(m.oy, -mr - 2),
          fontPx: (fsNum * 0.92).toFixed(1),
          italicIfPlain: true,
          anchor: "start",
          baseline: "middle",
          halo,
        });
      }
    }
  }

  // 6. Scale bar text (e.g. "1 cm representing 10 cm")
  if (plot.scaleBar) {
    const sbText = typeof plot.scaleBar === "string" ? plot.scaleBar : String(plot.scaleBar.text || "");
    if (sbText) {
      body += svgPaintedText({
        text: sbText,
        x: sBR.x,
        y: sBR.y + Math.max(12, fsNum * 0.9),
        fontPx: (fsNum * 0.85).toFixed(1),
        italicIfPlain: false,
        anchor: "end",
        baseline: "hanging",
        halo,
      });
    }
  }

  for (const curve of curves) {
    const lab = curveLabelWorld(samplePlot, curve);
    if (!lab) continue;
    const sp = toS(lab.x, lab.y);
    const fs = Number(fontPx);
    const labHalo = inkish.oneToOne
      ? Math.min(2.4, Math.max(0.9, fs * 0.16))
      : Math.max(3.5, fs * 0.28);
    body += svgPaintedText({
      text: lab.text,
      x: sp.x,
      y: sp.y,
      fontPx,
      italicIfPlain: true,
      anchor: "middle",
      baseline: "middle",
      fill: coordCurveInk(curve, "paper"),
      halo: labHalo,
      extra: curveDataAttrs(curve).trim(),
    });
  }
  return body;
}
