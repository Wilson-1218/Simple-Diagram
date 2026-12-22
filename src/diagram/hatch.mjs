/**
 * Parallel slanted hatch strokes for exam-style bar / region fills.
 * Default slant is "/" (bottom-left → top-right in y-down world).
 */

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Normalize fill pattern: "solid" (default) | "hatch" | "hatch-rev" | "crosshatch" | "stipple" | "water" | "vertical". */
export function normalizeFillPattern(raw) {
  const s = String(raw || "")
    .trim()
    .toLowerCase();
  if (s === "hatch" || s === "hatched" || s === "stripe" || s === "stripes") return "hatch";
  if (s === "hatch-rev" || s === "hatch_rev" || s === "backslash" || s === "reverse") return "hatch-rev";
  if (s === "crosshatch" || s === "cross-hatch" || s === "cross") return "crosshatch";
  if (s === "stipple" || s === "dots" || s === "dotted") return "stipple";
  if (s === "water" || s === "liquid" || s === "waves") return "water";
  if (s === "vertical" || s === "vert") return "vertical";
  return "solid";
}

export function isPatternedFill(raw) {
  return normalizeFillPattern(raw) !== "solid";
}

/** Default hatch ink on white paper / light canvas. */
export const HATCH_INK_PAPER = "#111111";
/** High-contrast hatch on dark screen canvas when stored ink is default-dark. */
export const HATCH_INK_DARK_SCREEN = "#94a3b8";

/**
 * Hatch stroke color for display. Document/export keep paper ink (#111);
 * dark screen remaps unspecified / default-dark (#111/#000) to a light slate.
 * @param {unknown} color
 * @param {{ dark?: boolean }} [opts]
 */
export function hatchInkForDisplay(color, opts = {}) {
  const raw = color == null || color === "" ? "" : String(color).trim().toLowerCase();
  const dark = !!opts.dark;
  const isDefaultDark =
    !raw ||
    raw === "#111" ||
    raw === "#111111" ||
    raw === "#000" ||
    raw === "#000000" ||
    raw === "black";
  if (dark && isDefaultDark) return HATCH_INK_DARK_SCREEN;
  if (!raw) return HATCH_INK_PAPER;
  return String(color).trim();
}

/**
 * Clip an infinite line (point + direction) to an axis-aligned rect.
 * @returns {{x1:number,y1:number,x2:number,y2:number}|null}
 */
export function clipLineToRect(px, py, dx, dy, x, y, w, h) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Parametric: p + t * u; find t entering/leaving AABB via slab method.
  let t0 = -Infinity;
  let t1 = Infinity;
  const xmin = x;
  const xmax = x + w;
  const ymin = y;
  const ymax = y + h;

  const slabs = [
    [ux, px, xmin, xmax],
    [uy, py, ymin, ymax],
  ];
  for (const [u, p, lo, hi] of slabs) {
    if (Math.abs(u) < 1e-12) {
      if (p < lo || p > hi) return null;
      continue;
    }
    let ta = (lo - p) / u;
    let tb = (hi - p) / u;
    if (ta > tb) {
      const tmp = ta;
      ta = tb;
      tb = tmp;
    }
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  if (!Number.isFinite(t0) || !Number.isFinite(t1) || t1 - t0 < 1e-9) return null;
  return {
    x1: px + ux * t0,
    y1: py + uy * t0,
    x2: px + ux * t1,
    y2: py + uy * t1,
  };
}

/**
 * Parallel hatch strokes covering an axis-aligned rectangle.
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {{ spacing?: number, angle?: number }} [opts]
 * @returns {{x1:number,y1:number,x2:number,y2:number}[]}
 */
export function hatchStrokesInRect(x, y, w, h, opts = {}) {
  const rw = Number(w);
  const rh = Number(h);
  if (!(rw > 1e-6) || !(rh > 1e-6)) return [];
  const spacing = Math.max(2, num(opts.spacing, 8));
  // "/" in y-down: direction (1, -1) → angle −π/4
  const angle = num(opts.angle, -Math.PI / 4);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const nx = -dy;
  const ny = dx;

  const corners = [
    [x, y],
    [x + rw, y],
    [x, y + rh],
    [x + rw, y + rh],
  ];
  let minP = Infinity;
  let maxP = -Infinity;
  for (const [cx, cy] of corners) {
    const p = cx * nx + cy * ny;
    if (p < minP) minP = p;
    if (p > maxP) maxP = p;
  }
  const start = minP - spacing;
  const end = maxP + spacing;
  const strokes = [];
  for (let p = start; p <= end + 1e-9; p += spacing) {
    // Unit normal → point on the line x·n = p nearest the origin
    const qx = nx * p;
    const qy = ny * p;
    const seg = clipLineToRect(qx, qy, dx, dy, x, y, rw, rh);
    if (seg) strokes.push(seg);
  }
  return strokes;
}

/**
 * Hatch strokes for a polygon (uses axis-aligned bbox; caller clips to shape).
 * @param {{x:number,y:number}[]} pts
 * @param {{ spacing?: number, angle?: number }} [opts]
 */
export function hatchStrokesForPolygon(pts, opts = {}) {
  if (!Array.isArray(pts) || pts.length < 3) return [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  if (!Number.isFinite(minX)) return [];
  return hatchStrokesInRect(minX, minY, maxX - minX, maxY - minY, opts);
}

/**
 * Pattern primitives inside an axis-aligned rectangle (lines + optional stipple dots).
 * Caller clips to polygon path.
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {string} pattern
 * @param {{ spacing?: number }} [opts]
 * @returns {{ lines: {x1:number,y1:number,x2:number,y2:number}[], dots: {cx:number,cy:number,r:number}[] }}
 */
export function patternPrimitivesInRect(x, y, w, h, pattern, opts = {}) {
  const pat = normalizeFillPattern(pattern);
  const rw = Number(w);
  const rh = Number(h);
  if (!(rw > 1e-6) || !(rh > 1e-6) || pat === "solid") return { lines: [], dots: [] };
  const spacing = Math.max(2, num(opts.spacing, 8));
  if (pat === "hatch") {
    return { lines: hatchStrokesInRect(x, y, rw, rh, { spacing, angle: -Math.PI / 4 }), dots: [] };
  }
  if (pat === "hatch-rev") {
    return { lines: hatchStrokesInRect(x, y, rw, rh, { spacing, angle: Math.PI / 4 }), dots: [] };
  }
  if (pat === "crosshatch") {
    const a = hatchStrokesInRect(x, y, rw, rh, { spacing, angle: -Math.PI / 4 });
    const b = hatchStrokesInRect(x, y, rw, rh, { spacing, angle: Math.PI / 4 });
    return { lines: a.concat(b), dots: [] };
  }
  if (pat === "vertical") {
    const lines = [];
    for (let px = x + spacing * 0.5; px <= x + rw - 1e-6; px += spacing) {
      lines.push({ x1: px, y1: y, x2: px, y2: y + rh });
    }
    return { lines, dots: [] };
  }
  if (pat === "water") {
    const lines = [];
    const rowGap = Math.max(4, spacing * 0.85);
    const dashLen = Math.max(4, spacing * 1.1);
    const colGap = dashLen * 1.9;
    let row = 0;
    for (let py = y + rowGap * 0.6; py <= y + rh - 1e-6; py += rowGap) {
      const offset = (row % 2) * (colGap * 0.5);
      for (let px = x - colGap + offset; px <= x + rw; px += colGap) {
        const x1 = Math.max(x, px);
        const x2 = Math.min(x + rw, px + dashLen);
        if (x2 - x1 > 1) lines.push({ x1, y1: py, x2, y2: py });
      }
      row++;
    }
    return { lines, dots: [] };
  }
  if (pat === "stipple") {
    const dots = [];
    const step = Math.max(3.5, spacing * 0.85);
    const r = Math.max(0.65, Math.min(1.6, step * 0.13));
    let row = 0;
    for (let py = y + step * 0.45; py <= y + rh - 1e-6; py += step) {
      const offset = (row % 2) * (step * 0.5);
      for (let px = x + step * 0.35 + offset; px <= x + rw - 1e-6; px += step) {
        dots.push({ cx: px, cy: py, r });
      }
      row++;
    }
    return { lines: [], dots };
  }
  return { lines: [], dots: [] };
}

export function patternPrimitivesForPolygon(pts, pattern, opts = {}) {
  if (!Array.isArray(pts) || pts.length < 3) return { lines: [], dots: [] };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  if (!Number.isFinite(minX)) return { lines: [], dots: [] };
  return patternPrimitivesInRect(minX, minY, maxX - minX, maxY - minY, pattern, opts);
}

/**
 * SVG fragment: hatch clipped to a path `d` (already closed).
 * @param {string} pathD
 * @param {{x:number,y:number}[]} worldPts for bbox hatch (world or screen — same space as pathD)
 * @param {string} clipId
 * @param {{ spacing?: number, angle?: number, stroke?: string, strokeWidth?: number|string }} [opts]
 */
export function svgHatchClipped(pathD, worldPts, clipId, opts = {}) {
  const stroke = opts.stroke || "#111";
  const sw =
    opts.strokeWidth != null ? String(opts.strokeWidth) : "1";
  const strokes = hatchStrokesForPolygon(worldPts, opts);
  if (!strokes.length || !pathD) return "";
  let out = `<clipPath id="${clipId}"><path d="${pathD}" /></clipPath>\n`;
  out += `<g clip-path="url(#${clipId})">\n`;
  for (const s of strokes) {
    out += `<line x1="${s.x1.toFixed(2)}" y1="${s.y1.toFixed(2)}" x2="${s.x2.toFixed(2)}" y2="${s.y2.toFixed(2)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="butt" />\n`;
  }
  out += `</g>\n`;
  return out;
}

/**
 * SVG hatch inside an axis-aligned rect (no separate clip needed if strokes already clipped).
 */
export function svgHatchInRect(x, y, w, h, opts = {}) {
  const stroke = opts.stroke || "#111";
  const sw = opts.strokeWidth != null ? String(opts.strokeWidth) : "1";
  const strokes = hatchStrokesInRect(x, y, w, h, opts);
  let out = "";
  for (const s of strokes) {
    out += `<line x1="${s.x1.toFixed(2)}" y1="${s.y1.toFixed(2)}" x2="${s.x2.toFixed(2)}" y2="${s.y2.toFixed(2)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="butt" />\n`;
  }
  return out;
}
