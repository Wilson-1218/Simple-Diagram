/**
 * Cumulative-frequency (ogive), histogram, dot-pattern, and stem-and-leaf charts.
 * Stored on doc.barCharts with kind "ogive" | "histogram" | "dots" | "stemLeaf"
 * so the 38-key document shape stays put. kind omitted → existing bar chart.
 */

import {
  hatchStrokesInRect,
  normalizeFillPattern,
  isPatternedFill,
  patternPrimitivesInRect,
} from "./hatch.mjs";
import { SOLUTION_INK, elementShown } from "./appearance.mjs";
import { approxTextWidth } from "./length-mark.mjs";

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function numList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map((x) => Number(x)).filter((n) => Number.isFinite(n));
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function svgDataAttrs(el) {
  if (!el || typeof el !== "object") return "";
  const parts = [];
  if (el.id != null && String(el.id) !== "") parts.push(`data-id="${escapeXml(el.id)}"`);
  if (el.role === "solution") parts.push('data-role="solution"');
  const step = Number(el.solutionStep);
  if (Number.isInteger(step) && step > 0) parts.push(`data-step="${step}"`);
  return parts.length ? " " + parts.join(" ") : "";
}

function niceTicks(yMin, yMax, yStep) {
  const step = num(yStep, NaN);
  const ticks = [];
  if (Number.isFinite(step) && step > 0) {
    for (let t = yMin; t <= yMax + 1e-9; t += step) ticks.push(Number(t.toFixed(8)));
    return ticks;
  }
  const span = yMax - yMin;
  const rough = span / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-9))));
  const norm = rough / mag;
  let nice = mag;
  if (norm >= 5) nice = 5 * mag;
  else if (norm >= 2) nice = 2 * mag;
  for (let t = Math.ceil(yMin / nice - 1e-9) * nice; t <= yMax + 1e-9; t += nice) {
    ticks.push(Number(t.toFixed(8)));
  }
  if (!ticks.length) ticks.push(yMin, yMax);
  return ticks;
}

function mapX(chart, u) {
  const span = chart.u1 - chart.u0;
  const t = span === 0 ? 0 : (u - chart.u0) / span;
  return chart.x + t * chart.plotW;
}

function mapY(chart, v) {
  const t = (v - chart.yMin) / (chart.yMax - chart.yMin);
  return chart.y - t * chart.plotH;
}

function inkOf(el, fallback) {
  if (el && el.color != null && String(el.color).trim() !== "") return String(el.color).trim();
  if (el && el.role === "solution") return SOLUTION_INK;
  return fallback || "#111111";
}

function positiveStep(v) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function stampStep(row, source) {
  const step = positiveStep(source && source.solutionStep);
  if (step != null) row.solutionStep = step;
  return row;
}

/**
 * @param {Record<string, unknown>} raw
 */
export function normalizeStatChart(raw) {
  if (!raw || typeof raw !== "object") throw new Error("chart: must be an object");
  const kindRaw = String(raw.kind || "");
  const kind =
    kindRaw === "cumulative" || kindRaw === "ogive"
      ? "ogive"
      : kindRaw === "stemandleaf"
        ? "stemLeaf"
        : kindRaw;
  if (kind !== "ogive" && kind !== "histogram" && kind !== "dots" && kind !== "stemLeaf") {
    throw new Error(`chart: unknown kind ${raw.kind}`);
  }
  const x = num(raw.x, NaN);
  const y = num(raw.y, NaN);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("chart: x,y required");
  const chart = {
    kind,
    x,
    y,
    plotW: Math.max(20, num(raw.plotW != null ? raw.plotW : raw.width, 280)),
    plotH: Math.max(20, num(raw.plotH != null ? raw.plotH : raw.height, 180)),
  };
  if (typeof raw.id === "string" && raw.id) chart.id = raw.id;
  if (raw.role === "solution") chart.role = "solution";
  else if (raw.role === "question") chart.role = "question";
  stampStep(chart, raw);
  if (raw.color != null && String(raw.color).trim() !== "") chart.color = String(raw.color).trim();
  if (kind === "dots") return normalizeDots(chart, raw);
  if (kind === "stemLeaf") return normalizeStemLeaf(chart, raw);
  return kind === "ogive" ? normalizeOgive(chart, raw) : normalizeHistogram(chart, raw);
}

function axisLabels(chart, raw) {
  chart.xLabel = raw.xLabel != null ? String(raw.xLabel) : "";
  chart.yLabel = raw.yLabel != null ? String(raw.yLabel) : "";
  chart.showGrid = raw.showGrid != null ? !!raw.showGrid : true;
  chart.showAxes = raw.showAxes != null ? !!raw.showAxes : true;
}

function normalizeOgive(chart, raw) {
  const boundaries = numList(raw.boundaries != null ? raw.boundaries : raw.x);
  const values = numList(raw.values != null ? raw.values : raw.heights);
  if (boundaries.length < 2) throw new Error("addCumulativeFrequency: boundaries length ≥ 2");
  if (values.length !== boundaries.length) {
    throw new Error("addCumulativeFrequency: values length must match boundaries");
  }
  for (let i = 1; i < boundaries.length; i++) {
    if (!(boundaries[i] > boundaries[i - 1])) {
      throw new Error("addCumulativeFrequency: boundaries must be strictly increasing");
    }
  }
  chart.boundaries = boundaries;
  chart.values = values;
  chart.u0 = boundaries[0];
  chart.u1 = boundaries[boundaries.length - 1];
  chart.yMin = num(raw.yMin, 0);
  const peak = Math.max(chart.yMin, ...values);
  chart.yMax = num(raw.yMax, peak > chart.yMin ? peak : chart.yMin + 1);
  if (!(chart.yMax > chart.yMin)) throw new Error("addCumulativeFrequency: yMax must be > yMin");
  chart.yTicks = niceTicks(chart.yMin, chart.yMax, raw.yStep);
  chart.smooth = raw.smooth === true;
  chart.projections = [];
  if (Array.isArray(raw.projections)) {
    for (const p of raw.projections) {
      if (!p || typeof p !== "object") continue;
      const py = Number(p.y);
      if (!Number.isFinite(py)) continue;
      const row = { y: py };
      if (p.xLabel != null && String(p.xLabel) !== "") row.xLabel = String(p.xLabel);
      if (p.yLabel != null && String(p.yLabel) !== "") row.yLabel = String(p.yLabel);
      if (p.role === "solution") row.role = "solution";
      stampStep(row, p.solutionStep != null ? p : raw);
      chart.projections.push(row);
    }
  }
  axisLabels(chart, raw);
  return chart;
}

function centersToEdges(centers) {
  const n = centers.length;
  if (n === 1) {
    const w = 1;
    return [centers[0] - w / 2, centers[0] + w / 2];
  }
  const edges = new Array(n + 1);
  edges[0] = centers[0] - (centers[1] - centers[0]) / 2;
  for (let i = 1; i < n; i++) edges[i] = (centers[i - 1] + centers[i]) / 2;
  edges[n] = centers[n - 1] + (centers[n - 1] - centers[n - 2]) / 2;
  return edges;
}

function normalizeHistogram(chart, raw) {
  const values = numList(raw.values != null ? raw.values : raw.heights);
  if (!values.length) throw new Error("addHistogram: values required");
  for (const v of values) {
    if (v < 0) throw new Error("addHistogram: values must be ≥ 0");
  }
  let edges = null;
  const stored = numList(raw.edges);
  const boundaries = numList(raw.boundaries);
  const centers = numList(raw.centers);
  if (stored.length === values.length + 1) edges = stored;
  else if (boundaries.length === values.length + 1) edges = boundaries;
  else if (centers.length === values.length) edges = centersToEdges(centers);
  else if (boundaries.length === values.length) edges = centersToEdges(boundaries);
  else throw new Error("addHistogram: boundaries (n+1) or centers (n) must match values");
  for (let i = 1; i < edges.length; i++) {
    if (!(edges[i] > edges[i - 1] - 1e-9)) {
      throw new Error("addHistogram: boundaries must increase");
    }
  }
  chart.edges = edges;
  chart.values = values;
  chart.u0 = edges[0];
  chart.u1 = edges[edges.length - 1];
  chart.yMin = num(raw.yMin, 0);
  const peak = Math.max(chart.yMin, ...values);
  chart.yMax = num(raw.yMax, peak > chart.yMin ? peak : chart.yMin + 1);
  if (!(chart.yMax > chart.yMin)) throw new Error("addHistogram: yMax must be > yMin");
  chart.yTicks = niceTicks(chart.yMin, chart.yMax, raw.yStep);
  chart.barPattern = normalizeFillPattern(
    raw.barPattern != null ? raw.barPattern : raw.pattern != null ? raw.pattern : "hatch"
  );
  chart.hatchSpacing = Math.max(2, num(raw.hatchSpacing, 7));
  chart.showFrequencyPolygon = raw.showFrequencyPolygon === true;
  if (raw.showBars === false) chart.showBars = false;
  axisLabels(chart, raw);
  return chart;
}

function dotRole(entry) {
  if (!entry) return null;
  if (Array.isArray(entry) && entry[2] === "solution") return "solution";
  if (entry.role === "solution") return "solution";
  return null;
}

function markIndex(pattern, index) {
  if (!pattern || typeof pattern !== "object" || Array.isArray(pattern)) return false;
  if (pattern.role === "solution") return true;
  const list = pattern.solution != null ? pattern.solution : pattern.solutionDots;
  if (!Array.isArray(list)) return false;
  return list.some((n) => Number(n) === index);
}

function rowsToDots(rows, align, pattern) {
  const dots = [];
  rows.forEach((count, row) => {
    const n = Number(count);
    if (!Number.isFinite(n) || n < 0) return;
    const shift = align === "left" ? 0 : (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      const role = markIndex(pattern, dots.length) ? "solution" : null;
      dots.push({ col: i - shift, row, role, hex: false });
    }
  });
  return dots;
}

function triangularDots(count, pattern) {
  const dots = [];
  let row = 0;
  let left = count;
  while (left > 0) {
    const n = Math.min(row + 1, left);
    const shift = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      dots.push({
        col: i - shift,
        row,
        role: markIndex(pattern, dots.length) ? "solution" : null,
        hex: false,
      });
    }
    left -= n;
    row += 1;
    if (row > 64) break;
  }
  return dots;
}

function squareDots(count, pattern) {
  const side = Math.max(1, Math.ceil(Math.sqrt(count)));
  const dots = [];
  for (let i = 0; i < count; i++) {
    const col = i % side;
    const row = Math.floor(i / side);
    dots.push({
      col: col - (side - 1) / 2,
      row,
      role: markIndex(pattern, i) ? "solution" : null,
      hex: false,
    });
  }
  return dots;
}

function hexagonalDots(count, pattern) {
  const dots = [];
  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [0, -1],
    [1, -1],
  ];
  const push = (q, r) => {
    if (dots.length >= count) return;
    dots.push({
      col: q + r / 2,
      row: (r * Math.sqrt(3)) / 2,
      role: markIndex(pattern, dots.length) ? "solution" : null,
      hex: true,
    });
  };
  push(0, 0);
  let ring = 1;
  while (dots.length < count && ring < 32) {
    let q = dirs[4][0] * ring;
    let r = dirs[4][1] * ring;
    for (let side = 0; side < 6 && dots.length < count; side++) {
      for (let step = 0; step < ring && dots.length < count; step++) {
        push(q, r);
        q += dirs[side][0];
        r += dirs[side][1];
      }
    }
    ring += 1;
  }
  return dots;
}

function patternDots(pattern) {
  if (Array.isArray(pattern)) {
    return pattern
      .map((entry) => {
        if (Array.isArray(entry)) {
          return {
            col: Number(entry[0]),
            row: Number(entry[1]),
            role: dotRole(entry),
            hex: false,
          };
        }
        if (entry && typeof entry === "object") {
          return {
            col: Number(entry.col != null ? entry.col : entry.c),
            row: Number(entry.row != null ? entry.row : entry.r),
            role: dotRole(entry),
            hex: false,
          };
        }
        return null;
      })
      .filter((d) => d && Number.isFinite(d.col) && Number.isFinite(d.row));
  }
  if (!pattern || typeof pattern !== "object") return [];
  if (Array.isArray(pattern.rows)) {
    const align = pattern.align === "left" ? "left" : "center";
    return rowsToDots(pattern.rows, align, pattern);
  }
  const kind = String(pattern.kind || "").toLowerCase();
  const count = Math.max(0, Math.floor(Number(pattern.count)));
  if (!count) return [];
  if (kind === "square") return squareDots(count, pattern);
  if (kind === "hexagonal" || kind === "hex") return hexagonalDots(count, pattern);
  if (kind === "triangular" || kind === "triangle") return triangularDots(count, pattern);
  return [];
}

function normalizeDots(chart, raw) {
  if (!Array.isArray(raw.patterns) || !raw.patterns.length) {
    throw new Error("addDotPattern: patterns required");
  }
  chart.patterns = raw.patterns;
  chart.dotGap = num(raw.dotGap, 16);
  chart.patternGap = num(raw.patternGap, 64);
  chart.dotRadius = num(raw.dotRadius, 4.5);
  chart.showArrows = raw.showArrows != null ? !!raw.showArrows : true;
  chart.labels = Array.isArray(raw.labels) ? raw.labels.map((s) => (s == null ? "" : String(s))) : [];
  const align = raw.verticalAlign != null ? String(raw.verticalAlign).trim().toLowerCase() : "";
  if (align === "bottom" || align === "top" || align === "center" || align === "middle") {
    chart.verticalAlign = align;
  }
  if (raw.centerRows === true) chart.centerRows = true;
  const arrow = raw.arrowStyle != null ? String(raw.arrowStyle).trim().toLowerCase() : "";
  if (arrow === "block" || arrow === "line") chart.arrowStyle = arrow;
  const arrowAlign = raw.arrowAlign != null ? String(raw.arrowAlign).trim().toLowerCase() : "";
  if (arrowAlign === "bottom" || arrowAlign === "middle") chart.arrowAlign = arrowAlign;
  if (raw.arrowGap != null && Number.isFinite(Number(raw.arrowGap))) chart.arrowGap = Number(raw.arrowGap);
  if (raw.arrowWidth != null && Number.isFinite(Number(raw.arrowWidth))) chart.arrowWidth = Number(raw.arrowWidth);
  if (raw.arrowYOffset != null && Number.isFinite(Number(raw.arrowYOffset))) {
    chart.arrowYOffset = Number(raw.arrowYOffset);
  }
  if (raw.trailingArrow === false) chart.trailingArrow = false;
  else if (raw.trailingArrow === true) chart.trailingArrow = true;
  if (raw.dotFill != null && String(raw.dotFill).trim() !== "") chart.dotFill = String(raw.dotFill).trim();
  if (raw.dotStroke != null && String(raw.dotStroke).trim() !== "") chart.dotStroke = String(raw.dotStroke).trim();
  return chart;
}

function readStemLeaves(raw) {
  if (raw == null || raw === false) return [];
  if (Array.isArray(raw)) return raw.map((v) => String(v));
  if (typeof raw === "string") {
    const s = raw.trim();
    if (!s) return [];
    if (/\s/.test(s)) return s.split(/\s+/);
    return [...s];
  }
  return [String(raw)];
}

function normalizeStemLeaf(chart, raw) {
  if (!Array.isArray(raw.rows)) throw new Error("addStemLeaf: rows required");
  chart.stemHeader =
    raw.stemHeader != null && String(raw.stemHeader) !== "" ? String(raw.stemHeader) : "Stem (tens)";
  chart.leafHeader =
    raw.leafHeader != null && String(raw.leafHeader) !== "" ? String(raw.leafHeader) : "Leaf (units)";
  chart.rowGap =
    raw.rowGap != null && Number.isFinite(Number(raw.rowGap)) ? Math.max(0, Number(raw.rowGap)) : 32;
  chart.leafGap =
    raw.leafGap != null && Number.isFinite(Number(raw.leafGap)) ? Math.max(0, Number(raw.leafGap)) : 26;
  chart.fontSize =
    raw.fontSize != null && Number(raw.fontSize) > 0 ? Number(raw.fontSize) : 14;
  chart.rows = raw.rows.map((row) => ({
    stem: row && row.stem != null ? String(row.stem) : "",
    leaves: readStemLeaves(row && row.leaves),
  }));
  return chart;
}

function emptyParts(chart) {
  return {
    kind: chart.kind,
    id: chart.id,
    role: chart.role,
    solutionStep: chart.solutionStep,
    color: chart.color,
    lines: [],
    polylines: [],
    polygons: [],
    rects: [],
    dots: [],
    texts: [],
  };
}

function axisChrome(chart, parts) {
  const top = chart.y - chart.plotH;
  if (chart.showAxes !== false) {
    parts.lines.push({ x1: chart.x, y1: chart.y, x2: chart.x + chart.plotW, y2: chart.y, color: "#111111" });
    parts.lines.push({ x1: chart.x, y1: chart.y, x2: chart.x, y2: top, color: "#111111" });
  }
  const tickLen = Math.max(3, Math.min(8, chart.plotW * 0.02));
  for (const t of chart.yTicks || []) {
    if (t < chart.yMin - 1e-9 || t > chart.yMax + 1e-9) continue;
    const wy = mapY(chart, t);
    if (chart.showGrid && Math.abs(t - chart.yMin) > 1e-9) {
      parts.lines.push({
        x1: chart.x,
        y1: wy,
        x2: chart.x + chart.plotW,
        y2: wy,
        dash: true,
        grid: true,
        color: "#111111",
      });
    }
    parts.lines.push({
      x1: chart.x - tickLen,
      y1: wy,
      x2: chart.x,
      y2: wy,
      color: "#111111",
    });
    parts.texts.push({
      x: chart.x - tickLen - 2,
      y: wy,
      text: String(t),
      anchor: "end",
      baseline: "middle",
    });
  }
  if (chart.xLabel) {
    parts.texts.push({
      x: chart.x + chart.plotW / 2,
      y: chart.y + 36,
      text: chart.xLabel,
      anchor: "middle",
      baseline: "hanging",
    });
  }
  if (chart.yLabel) {
    parts.texts.push({
      x: chart.x - Math.max(36, chart.plotW * 0.12),
      y: top + chart.plotH / 2,
      text: chart.yLabel,
      anchor: "middle",
      baseline: "middle",
      rotate: -90,
    });
  }
}

function monotoneSlopes(xs, ys) {
  const n = xs.length;
  const d = [];
  for (let i = 0; i < n - 1; i++) {
    const h = xs[i + 1] - xs[i];
    d.push(h === 0 ? 0 : (ys[i + 1] - ys[i]) / h);
  }
  const m = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-12) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return m;
}

function hermite(xs, ys, m, x) {
  let i = 0;
  while (i < xs.length - 2 && x > xs[i + 1]) i += 1;
  const h = xs[i + 1] - xs[i];
  const t = h === 0 ? 0 : (x - xs[i]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] +
    (t3 - 2 * t2 + t) * h * m[i] +
    (-2 * t3 + 3 * t2) * ys[i + 1] +
    (t3 - t2) * h * m[i + 1]
  );
}

function ogivePoints(chart) {
  const xs = chart.boundaries;
  const ys = chart.values;
  if (!chart.smooth || xs.length < 3) {
    return xs.map((u, i) => ({ u, v: ys[i] }));
  }
  const m = monotoneSlopes(xs, ys);
  const pts = [];
  const steps = 8;
  for (let i = 0; i < xs.length - 1; i++) {
    for (let s = 0; s < steps; s++) {
      const u = xs[i] + ((xs[i + 1] - xs[i]) * s) / steps;
      pts.push({ u, v: hermite(xs, ys, m, u) });
    }
  }
  pts.push({ u: xs[xs.length - 1], v: ys[ys.length - 1] });
  return pts;
}

function invertOgive(chart, yValue) {
  const pts = ogivePoints(chart);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const lo = Math.min(a.v, b.v);
    const hi = Math.max(a.v, b.v);
    if (yValue < lo - 1e-9 || yValue > hi + 1e-9) continue;
    const span = b.v - a.v;
    const t = Math.abs(span) < 1e-12 ? 0 : (yValue - a.v) / span;
    return a.u + (b.u - a.u) * Math.min(1, Math.max(0, t));
  }
  if (yValue <= pts[0].v) return pts[0].u;
  return pts[pts.length - 1].u;
}

function yTickAt(chart, yValue) {
  const y = Number(yValue);
  if (!Number.isFinite(y)) return null;
  const tol = 1e-4 * Math.max(1, Math.abs(y));
  for (const t of chart.yTicks || []) {
    if (Math.abs(t - y) <= tol) return t;
  }
  return null;
}

/** Solution projection that lands on a tick recolors that tick instead of stacking a second number. */
function recolorYTick(parts, chart, tick, look) {
  const wy = mapY(chart, tick);
  const label = String(tick);
  for (const t of parts.texts) {
    if (t.anchor !== "end" || t.baseline !== "middle") continue;
    if (Math.abs(t.y - wy) > 0.51) continue;
    if (String(t.text) !== label) continue;
    t.color = SOLUTION_INK;
    t.role = "solution";
    if (look.solutionStep != null) t.solutionStep = look.solutionStep;
    if (chart.id) t.id = chart.id;
    return;
  }
}

function ogiveParts(chart) {
  const parts = emptyParts(chart);
  axisChrome(chart, parts);
  const samples = ogivePoints(chart).map((p) => ({ x: mapX(chart, p.u), y: mapY(chart, p.v) }));
  parts.polylines.push({
    points: samples,
    color: inkOf(chart, "#111111"),
    role: chart.role,
    solutionStep: chart.solutionStep,
    id: chart.id,
  });
  for (let i = 0; i < chart.boundaries.length; i++) {
    const wx = mapX(chart, chart.boundaries[i]);
    parts.texts.push({
      x: wx,
      y: chart.y + 14,
      text: String(chart.boundaries[i]),
      anchor: "middle",
      baseline: "hanging",
    });
  }
  for (const proj of chart.projections) {
    const u = invertOgive(chart, proj.y);
    const cx = mapX(chart, u);
    const cy = mapY(chart, proj.y);
    const look = {
      role: proj.role,
      solutionStep: proj.solutionStep != null ? proj.solutionStep : chart.solutionStep,
      color: proj.role === "solution" ? undefined : chart.color,
    };
    if (proj.role === "solution" && chart.color && chart.role === "solution") look.color = chart.color;
    const color = inkOf(look, "#111111");
    parts.lines.push({
      x1: chart.x,
      y1: cy,
      x2: cx,
      y2: cy,
      dash: true,
      color,
      id: chart.id,
      role: look.role,
      solutionStep: look.solutionStep,
    });
    parts.lines.push({
      x1: cx,
      y1: cy,
      x2: cx,
      y2: chart.y,
      dash: true,
      color,
      id: chart.id,
      role: look.role,
      solutionStep: look.solutionStep,
    });
    if (proj.yLabel) {
      const tick = yTickAt(chart, proj.y);
      if (tick != null) {
        if (proj.role === "solution") recolorYTick(parts, chart, tick, look);
      } else {
        parts.texts.push({
          x: chart.x - 8,
          y: cy,
          text: proj.yLabel,
          anchor: "end",
          baseline: "middle",
          color,
          id: chart.id,
          role: look.role,
          solutionStep: look.solutionStep,
        });
      }
    } else if (proj.role === "solution") {
      const tick = yTickAt(chart, proj.y);
      if (tick != null) recolorYTick(parts, chart, tick, look);
    }
    if (proj.xLabel) {
      parts.texts.push({
        x: cx,
        y: chart.y + 14,
        text: proj.xLabel,
        anchor: "middle",
        baseline: "hanging",
        color,
        id: chart.id,
        role: look.role,
        solutionStep: look.solutionStep,
      });
    }
  }
  return parts;
}

function histogramParts(chart) {
  const parts = emptyParts(chart);
  axisChrome(chart, parts);
  const mids = [];
  for (let i = 0; i < chart.values.length; i++) {
    const x0 = mapX(chart, chart.edges[i]);
    const x1 = mapX(chart, chart.edges[i + 1]);
    const top = mapY(chart, chart.values[i]);
    const rect = {
      x: x0,
      y: top,
      w: x1 - x0,
      h: chart.y - top,
      color: inkOf(chart, "#111111"),
      pattern: chart.barPattern,
    };
    const showBars = chart.showBars !== false;
    if (showBars) {
      parts.rects.push(rect);
      if (isPatternedFill(chart.barPattern) && rect.h > 1e-6 && rect.w > 1e-6) {
        const prims = patternPrimitivesInRect(rect.x, rect.y, rect.w, rect.h, chart.barPattern, {
          spacing: chart.hatchSpacing,
        });
        for (const s of prims.lines) {
          parts.lines.push({ ...s, color: inkOf(chart, "#111111") });
        }
        for (const d of prims.dots) {
          parts.dots.push({ x: d.cx, y: d.cy, r: d.r, color: inkOf(chart, "#111111") });
        }
      }
    }
    const midU = (chart.edges[i] + chart.edges[i + 1]) / 2;
    mids.push({ x: mapX(chart, midU), y: top });
    parts.texts.push({
      x: x0,
      y: chart.y + 14,
      text: String(chart.edges[i]),
      anchor: "middle",
      baseline: "hanging",
    });
  }
  parts.texts.push({
    x: mapX(chart, chart.edges[chart.edges.length - 1]),
    y: chart.y + 14,
    text: String(chart.edges[chart.edges.length - 1]),
    anchor: "middle",
    baseline: "hanging",
  });
  if (chart.showFrequencyPolygon && mids.length) {
    const poly = [
      { x: mapX(chart, chart.edges[0]), y: chart.y },
      ...mids,
      { x: mapX(chart, chart.edges[chart.edges.length - 1]), y: chart.y },
    ];
    parts.polylines.push({
      points: poly,
      color: inkOf(chart, "#111111"),
      role: chart.role,
      solutionStep: chart.solutionStep,
    });
  }
  return parts;
}

function clusterOf(dots, gap) {
  let minC = Infinity;
  let maxC = -Infinity;
  let minR = Infinity;
  let maxR = -Infinity;
  for (const d of dots) {
    minC = Math.min(minC, d.col);
    maxC = Math.max(maxC, d.col);
    minR = Math.min(minR, d.row);
    maxR = Math.max(maxR, d.row);
  }
  if (!dots.length) return { minC: 0, maxC: 0, minR: 0, maxR: 0, w: 0, h: 0 };
  return {
    minC,
    maxC,
    minR,
    maxR,
    w: (maxC - minC) * gap,
    h: (maxR - minR) * gap,
  };
}

/** Ink-to-arrow pad. Default 20; never tighter than 18, even for block arrows. */
const DOT_ARROW_GAP = 20;
const DOT_ARROW_WIDTH = 27;
const DOT_ARROW_CLEARANCE = 18;
const DOT_ELLIPSIS_R = 1.6;
const DOT_ELLIPSIS_STEP = 8;

function finiteOr(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function dotArrowMetrics(chart) {
  return {
    gap: Math.max(DOT_ARROW_CLEARANCE, finiteOr(chart.arrowGap, DOT_ARROW_GAP)),
    width: Math.max(1, finiteOr(chart.arrowWidth, DOT_ARROW_WIDTH)),
    trailing: chart.trailingArrow !== false,
    yOffset: finiteOr(chart.arrowYOffset, 0),
  };
}

/** "bottom" is baseY - 0.25 * pitchY. Omitted + verticalAlign bottom uses that. */
function dotArrowAlign(chart) {
  const raw = chart.arrowAlign != null ? String(chart.arrowAlign).trim().toLowerCase() : "";
  if (raw === "bottom" || raw === "middle") return raw;
  if (chart.verticalAlign === "bottom") return "bottom";
  return "middle";
}

function arrowCenterSpan(chart, metrics) {
  return chart.dotRadius + metrics.gap + metrics.width + metrics.gap + chart.dotRadius;
}

function placeDotStages(chart) {
  const gap = chart.dotGap;
  const metrics = dotArrowMetrics(chart);
  const clusters = chart.patterns.map((pattern) => patternDots(pattern));
  const lastContent = clusters.reduce((acc, dots, index) => (dots.length ? index : acc), -1);
  let cursor = chart.x;
  const stages = [];
  for (let index = 0; index < clusters.length; index++) {
    const dots = clusters[index];
    const box = clusterOf(dots, gap);
    const originX = cursor - box.minC * gap;
    const originY = chart.y - box.minR * gap;
    let maxX = cursor;
    let minY = Infinity;
    let maxY = -Infinity;
    const placed = [];
    for (const d of dots) {
      const x = originX + d.col * gap;
      const y = originY + d.row * gap;
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      placed.push({ ...d, x, y });
    }
    const right = Math.max(maxX, cursor);
    stages.push({
      index,
      dots: placed,
      box,
      originX,
      originY,
      right,
      minY: placed.length ? minY : chart.y,
      maxY: placed.length ? maxY : chart.y,
    });
    const next = clusters[index + 1];
    const nextHasDots = !!(next && next.length);
    const linkArrow = !!chart.showArrows && nextHasDots && index !== lastContent;
    const advance = linkArrow
      ? Math.max(chart.patternGap, arrowCenterSpan(chart, metrics))
      : chart.patternGap;
    cursor = right + advance;
  }
  let midY = chart.y;
  let bestH = -1;
  for (const stage of stages) {
    if (!stage.dots.length) continue;
    const h = stage.maxY - stage.minY;
    if (h >= bestH) {
      bestH = h;
      midY = (stage.minY + stage.maxY) / 2;
    }
  }
  // Omitted and "center" keep the v13.5.54 placement (each stage's top row
  // sits on chart.y). "top" shares that top line. "bottom" drops every
  // stage so its last row shares one baseY. Arrow y is chosen later.
  // "middle", and "center" with centerRows, then drop each group's first
  // row by (maxRows - groupRows) / 2. The tallest group does not move, so
  // the pre-shift midY is the shared center of every group, the arrows,
  // and the trailing ellipsis. Equal-row groups shift 0.
  const mode = chart.verticalAlign === "bottom" || chart.verticalAlign === "top" ? chart.verticalAlign : null;
  if (mode) {
    const live = stages.filter((stage) => stage.dots.length);
    if (live.length) {
      const target =
        mode === "bottom"
          ? Math.max(...live.map((stage) => stage.maxY))
          : Math.min(...live.map((stage) => stage.minY));
      for (const stage of live) {
        const dy = mode === "bottom" ? target - stage.maxY : target - stage.minY;
        if (Math.abs(dy) < 1e-9) continue;
        for (const d of stage.dots) d.y += dy;
        stage.minY += dy;
        stage.maxY += dy;
        stage.originY += dy;
      }
    }
  }
  const centerRows =
    chart.verticalAlign === "middle" || (chart.verticalAlign === "center" && chart.centerRows === true);
  if (centerRows) {
    const live = stages.filter((stage) => stage.dots.length);
    if (live.length) {
      const rowsOf = (stage) => stage.box.maxR - stage.box.minR + 1;
      const maxRows = Math.max(...live.map(rowsOf));
      for (const stage of live) {
        const dy = ((maxRows - rowsOf(stage)) / 2) * gap;
        if (Math.abs(dy) < 1e-9) continue;
        for (const d of stage.dots) d.y += dy;
        stage.minY += dy;
        stage.maxY += dy;
        stage.originY += dy;
      }
    }
  }
  return { stages, midY };
}

/**
 * Arrow y. verticalAlign bottom (and arrowAlign omitted or "bottom") uses
 * baseY - 0.25 * pitchY, with pitchY = dotGap, so the arrow sits just above
 * the shared bottom row. "middle" keeps the pre-shift global midY.
 */
function dotArrowY(chart, stages, midY, metrics) {
  const offset = metrics.yOffset;
  if (dotArrowAlign(chart) !== "bottom") return midY + offset;
  const live = stages.filter((stage) => stage.dots.length);
  const baseY = live.length ? Math.max(...live.map((stage) => stage.maxY)) : chart.y;
  const pitchY = chart.dotGap;
  return baseY - 0.25 * pitchY + offset;
}

/** Fixed-width arrow centered in the ink-to-ink gap. Pads stay >= metrics.gap. */
function arrowBetween(leftCenter, rightCenter, radius, metrics) {
  const leftInk = leftCenter + radius;
  const rightInk = rightCenter - radius;
  const available = rightInk - leftInk;
  let width = metrics.width;
  let pad = metrics.gap;
  if (available >= width + 2 * pad) {
    pad = (available - width) / 2;
  } else if (available >= 2 * pad) {
    width = available - 2 * pad;
  } else {
    pad = Math.max(0, available / 2);
    width = Math.max(0, available - 2 * pad);
  }
  const x1 = leftInk + pad;
  return { x1, tip: x1 + width };
}

function pushArrow(parts, x1, tip, y) {
  const end = tip > x1 ? tip : x1 + 12;
  const span = end - x1;
  const head = Math.min(7, span * 0.45);
  const wing = Math.min(4, head * 0.6);
  parts.lines.push({ x1, y1: y, x2: end, y2: y, color: "#111111" });
  parts.lines.push({ x1: end, y1: y, x2: end - head, y2: y - wing, color: "#111111" });
  parts.lines.push({ x1: end, y1: y, x2: end - head, y2: y + wing, color: "#111111" });
}

/** Seven-vertex hollow block arrow. No fill. The tip is the rightmost vertex. */
function pushBlockArrow(parts, x1, tip, y) {
  const end = tip > x1 ? tip : x1 + 16;
  const span = end - x1;
  const head = Math.min(12, span * 0.5);
  const neck = end - head;
  const shaft = Math.min(3.2, span * 0.2);
  const flare = Math.min(7, Math.max(shaft + 0.4, span * 0.3));
  parts.polygons.push({
    fill: "none",
    color: "#111111",
    points: [
      { x: x1, y: y - shaft },
      { x: neck, y: y - shaft },
      { x: neck, y: y - flare },
      { x: end, y },
      { x: neck, y: y + flare },
      { x: neck, y: y + shaft },
      { x: x1, y: y + shaft },
    ],
  });
}

function drawDotArrow(parts, chart, x1, tip, y) {
  if (!(tip > x1)) return;
  if (chart.arrowStyle === "block") pushBlockArrow(parts, x1, tip, y);
  else pushArrow(parts, x1, tip, y);
}

function pushEllipsis(parts, x, y) {
  for (let k = 0; k < 3; k++) {
    parts.dots.push({
      x: x + k * DOT_ELLIPSIS_STEP,
      y,
      r: DOT_ELLIPSIS_R,
      color: "#111111",
      ellipsis: true,
    });
  }
}

function dotParts(chart) {
  const parts = emptyParts(chart);
  const gap = chart.dotGap;
  const metrics = dotArrowMetrics(chart);
  const { stages, midY } = placeDotStages(chart);
  const arrowY = dotArrowY(chart, stages, midY, metrics);
  const lastContent = stages.reduce((acc, stage) => (stage.dots.length ? stage.index : acc), -1);
  stages.forEach((stage) => {
    const { dots, box, originX, originY, right, index } = stage;
    for (const d of dots) {
      const solution = d.role === "solution" || chart.role === "solution";
      const look = {
        role: solution ? "solution" : undefined,
        color: solution ? chart.color : undefined,
        solutionStep: chart.solutionStep,
      };
      const ink = chart.dotFill || inkOf(look, "#111111");
      parts.dots.push({
        x: d.x,
        y: d.y,
        r: chart.dotRadius,
        color: ink,
        fill: ink,
        stroke: chart.dotStroke || undefined,
        role: look.role,
        solutionStep: chart.solutionStep,
      });
    }
    const label = chart.labels[index];
    if (label) {
      const lx = dots.length ? originX + ((box.minC + box.maxC) / 2) * gap : chart.x;
      const ly = (dots.length ? originY + box.maxR * gap : chart.y) + gap + 8;
      parts.texts.push({
        x: lx,
        y: ly,
        text: label,
        anchor: "middle",
        baseline: "hanging",
      });
    }
    const next = stages[index + 1];
    const nextHasDots = !!(next && next.dots.length);
    if (chart.showArrows && nextHasDots && index !== lastContent) {
      const leftCenter = dots.length ? Math.max(...dots.map((d) => d.x)) : right;
      const rightCenter = Math.min(...next.dots.map((d) => d.x));
      const span = arrowBetween(leftCenter, rightCenter, chart.dotRadius, metrics);
      drawDotArrow(parts, chart, span.x1, span.tip, arrowY);
    }
    if (chart.showArrows && index === lastContent) {
      const leftCenter = dots.length ? Math.max(...dots.map((d) => d.x)) : right;
      if (metrics.trailing && dots.length) {
        const x1 = leftCenter + chart.dotRadius + metrics.gap;
        const tip = x1 + metrics.width;
        drawDotArrow(parts, chart, x1, tip, arrowY);
        pushEllipsis(parts, tip + metrics.gap + DOT_ELLIPSIS_R, arrowY);
      } else {
        pushEllipsis(parts, leftCenter + 18, arrowY);
      }
    }
  });
  return parts;
}

/** A leaf that is one Latin letter, after stripping $, is a math italic. Digits stay roman. */
function stemLeafGlyph(leaf) {
  const raw = leaf == null ? "" : String(leaf);
  const stripped = raw.replace(/\$/g, "");
  if (/^[a-zA-Z]$/.test(stripped)) return { text: stripped, italic: true };
  return { text: raw, italic: false };
}

function stemLeafParts(chart) {
  const parts = emptyParts(chart);
  const fs = chart.fontSize;
  const gap = Math.max(8, fs * 0.55);
  const stemHeaderW = approxTextWidth(chart.stemHeader, fs);
  const leafHeaderW = approxTextWidth(chart.leafHeader, fs);
  let stemCol = Math.max(stemHeaderW, 8);
  for (const row of chart.rows) {
    stemCol = Math.max(stemCol, approxTextWidth(row.stem, fs));
  }
  const x = chart.x;
  const y = chart.y;
  const dividerX = x + stemCol + gap;
  const leafLeft = dividerX + gap;
  const underlineY = y + fs + 3;
  const firstRowY = underlineY + Math.max(chart.rowGap * 0.55, fs * 0.85);
  const ink = "#111111";
  const text = (tx, ty, value, anchor, baseline) => {
    parts.texts.push({
      x: tx,
      y: ty,
      text: value,
      anchor,
      baseline,
      size: fs,
      italic: false,
      color: ink,
    });
  };
  text(dividerX - gap, y, chart.stemHeader, "end", "hanging");
  parts.lines.push({
    x1: dividerX - gap - stemHeaderW,
    y1: underlineY,
    x2: dividerX - gap,
    y2: underlineY,
    color: ink,
  });
  text(leafLeft, y, chart.leafHeader, "start", "hanging");
  parts.lines.push({
    x1: leafLeft,
    y1: underlineY,
    x2: leafLeft + leafHeaderW,
    y2: underlineY,
    color: ink,
  });
  const lastIndex = Math.max(0, chart.rows.length - 1);
  const lastRowY = chart.rows.length ? firstRowY + lastIndex * chart.rowGap : underlineY;
  const dividerBottom = (chart.rows.length ? lastRowY : underlineY) + Math.max(10, chart.rowGap * 0.45);
  parts.lines.push({
    x1: dividerX,
    y1: y,
    x2: dividerX,
    y2: dividerBottom,
    color: ink,
  });
  chart.rows.forEach((row, i) => {
    const ry = firstRowY + i * chart.rowGap;
    text(dividerX - gap, ry, row.stem, "end", "middle");
    row.leaves.forEach((leaf, k) => {
      const shown = stemLeafGlyph(leaf);
      parts.texts.push({
        x: leafLeft + chart.leafGap / 2 + k * chart.leafGap,
        y: ry,
        text: shown.text,
        anchor: "middle",
        baseline: "middle",
        size: fs,
        italic: shown.italic,
        color: ink,
      });
    });
  });
  return parts;
}

function chartReady(raw) {
  if (!raw || typeof raw !== "object") return false;
  if (raw.kind === "ogive") return Array.isArray(raw.boundaries) && raw.u0 != null;
  if (raw.kind === "histogram") return Array.isArray(raw.edges) && Array.isArray(raw.values);
  if (raw.kind === "dots") return Array.isArray(raw.patterns) && raw.dotGap != null;
  if (raw.kind === "stemLeaf") return Array.isArray(raw.rows) && raw.fontSize != null && raw.rowGap != null;
  return false;
}

export function statChartParts(raw) {
  const chart = chartReady(raw) ? raw : normalizeStatChart(raw);
  if (chart.kind === "histogram") return histogramParts(chart);
  if (chart.kind === "dots") return dotParts(chart);
  if (chart.kind === "stemLeaf") return stemLeafParts(chart);
  return ogiveParts(chart);
}

export function addStatChartBounds(raw, add) {
  let parts;
  try {
    parts = statChartParts(raw);
  } catch {
    return;
  }
  const consider = (x, y) => add(x, y);
  for (const line of parts.lines) {
    consider(line.x1, line.y1);
    consider(line.x2, line.y2);
  }
  for (const poly of parts.polylines) {
    for (const p of poly.points) consider(p.x, p.y);
  }
  for (const poly of parts.polygons || []) {
    for (const p of poly.points || []) consider(p.x, p.y);
  }
  for (const r of parts.rects) {
    consider(r.x, r.y);
    consider(r.x + r.w, r.y + r.h);
  }
  for (const d of parts.dots) {
    consider(d.x - d.r, d.y - d.r);
    consider(d.x + d.r, d.y + d.r);
  }
  for (const t of parts.texts) {
    if (Number(t.size) > 0) {
      const fs = Number(t.size);
      const w = approxTextWidth(String(t.text || ""), fs);
      let x0;
      let x1;
      if (t.anchor === "end") {
        x0 = t.x - w;
        x1 = t.x;
      } else if (t.anchor === "start") {
        x0 = t.x;
        x1 = t.x + w;
      } else {
        x0 = t.x - w / 2;
        x1 = t.x + w / 2;
      }
      const y0 = t.baseline === "middle" ? t.y - fs * 0.65 : t.y;
      const y1 = t.baseline === "middle" ? t.y + fs * 0.65 : t.y + fs * 1.15;
      consider(x0, y0);
      consider(x1, y1);
    } else {
      const w = Math.max(12, String(t.text || "").length * 7);
      consider(t.x - w / 2, t.y - 8);
      consider(t.x + w / 2, t.y + 16);
      if (t.rotate) {
        consider(t.x - 16, t.y - w / 2);
        consider(t.x + 16, t.y + w / 2);
      }
    }
  }
}

function lineSvg(line, toS, lw) {
  const a = toS(line.x1, line.y1);
  const b = toS(line.x2, line.y2);
  const axisW = Number(lw);
  const grid = !!line.grid;
  const width = grid ? axisW * 0.42 : axisW;
  const dash = line.dash
    ? grid
      ? ` stroke-dasharray="${(width * 1.6).toFixed(2)} ${(width * 1.35).toFixed(2)}"`
      : ` stroke-dasharray="${(axisW * 4).toFixed(2)} ${(axisW * 2.6).toFixed(2)}"`
    : "";
  const look = { id: line.id, role: line.role, solutionStep: line.solutionStep };
  return `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="${escapeXml(line.color || "#111")}" stroke-width="${width.toFixed(2)}" stroke-linecap="butt"${dash}${svgDataAttrs(look)} />\n`;
}

/**
 * @param {object} raw
 * @param {(x:number,y:number)=>{x:number,y:number}} toS
 * @param {{ stroke?: number, fontPx?: number, scale?: number }} [ink]
 */
export function svgStatChart(raw, toS, ink = {}) {
  let parts;
  try {
    parts = statChartParts(raw);
  } catch {
    return "";
  }
  const layers = ink.layers;
  const keep = (el) => elementShown(el, layers);
  const exportScale = Number(ink.scale);
  const s = Number.isFinite(exportScale) && exportScale > 0 ? exportScale : 1;
  const lw = (ink.stroke != null ? ink.stroke : 1.2).toFixed(2);
  const fontPx = ((ink.fontPx != null ? Number(ink.fontPx) : 12) * s).toFixed(1);
  let body = "";
  const groupLook = { id: parts.id, role: parts.role, solutionStep: parts.solutionStep };
  const open = svgDataAttrs(groupLook);
  if (open) body += `<g${open}>\n`;
  for (const line of parts.lines) if (keep(line)) body += lineSvg(line, toS, lw);
  for (const poly of parts.polygons || []) {
    if (!keep(poly) || !poly.points || poly.points.length < 3) continue;
    const pts = poly.points
      .map((p) => {
        const s = toS(p.x, p.y);
        return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
      })
      .join(" ");
    const fill = poly.fill && poly.fill !== "none" ? escapeXml(poly.fill) : "none";
    body += `<polygon points="${pts}" fill="${fill}" stroke="${escapeXml(poly.color || "#111")}" stroke-width="${lw}" stroke-linejoin="round"${svgDataAttrs(poly)} />\n`;
  }
  for (const poly of parts.polylines) {
    if (!keep(poly) || !poly.points.length) continue;
    let d = "";
    poly.points.forEach((p, i) => {
      const s = toS(p.x, p.y);
      d += i === 0 ? `M${s.x.toFixed(2)},${s.y.toFixed(2)}` : ` L${s.x.toFixed(2)},${s.y.toFixed(2)}`;
    });
    body += `<path d="${d}" fill="none" stroke="${escapeXml(poly.color || "#111")}" stroke-width="${lw}" stroke-linejoin="round" stroke-linecap="round"${svgDataAttrs(poly)} />\n`;
  }
  for (const r of parts.rects) {
    if (!keep(r)) continue;
    const tl = toS(r.x, r.y);
    const br = toS(r.x + r.w, r.y + r.h);
    const x = Math.min(tl.x, br.x);
    const y = Math.min(tl.y, br.y);
    const w = Math.abs(br.x - tl.x);
    const h = Math.abs(br.y - tl.y);
    const fill = r.pattern === "solid" ? ' fill="#f4f4f4"' : ' fill="none"';
    body += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}"${fill} stroke="${escapeXml(r.color || "#111")}" stroke-width="${lw}" />\n`;
  }
  for (const d of parts.dots) {
    if (!keep(d)) continue;
    const p = toS(d.x, d.y);
    const rad = Number(d.r) * s;
    const stroke =
      d.stroke != null && String(d.stroke) !== ""
        ? ` stroke="${escapeXml(d.stroke)}" stroke-width="${Math.max(0.8, Number(lw) * 0.7).toFixed(2)}"`
        : "";
    body += `<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${rad.toFixed(2)}" fill="${escapeXml(d.fill || d.color || "#111")}"${stroke}${svgDataAttrs(d)} />\n`;
  }
  for (const t of parts.texts) {
    if (!keep(t)) continue;
    const spt = toS(t.x, t.y);
    const anchor = t.anchor === "end" ? "end" : t.anchor === "start" ? "start" : "middle";
    const baseline = t.baseline === "middle" ? "middle" : t.baseline === "auto" ? "auto" : "hanging";
    const rot =
      t.rotate != null
        ? ` transform="rotate(${Number(t.rotate).toFixed(1)} ${spt.x.toFixed(2)} ${spt.y.toFixed(2)})"`
        : "";
    const textFs =
      t.size != null && Number(t.size) > 0
        ? (Number(t.size) * s).toFixed(1)
        : fontPx;
    const fontStyle = t.italic === false ? "normal" : "italic";
    body += `<text x="${spt.x.toFixed(2)}" y="${spt.y.toFixed(2)}" fill="${escapeXml(t.color || "#111")}" font-family="STIX Two Text, Times New Roman, serif" font-style="${fontStyle}" font-size="${textFs}" text-anchor="${anchor}" dominant-baseline="${baseline}"${rot}${svgDataAttrs(t)}>${escapeXml(t.text)}</text>\n`;
  }
  if (open) body += `</g>\n`;
  return body;
}
