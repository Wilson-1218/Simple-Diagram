/**
 * Shared math, primitive builders, bounding box, translation, and SVG emission
 * for HKDSE Physics diagram elements.
 *
 * Every Physics element expands via physicsItemParts(item) into pure world-space
 * primitives so Node SVG export and Browser Canvas rendering stay 100% identical.
 */

export const DEG = Math.PI / 180;

export function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function reqNum(v, name, ctx) {
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${ctx}: ${name} must be a finite number`);
  return n;
}

export function cleanStyle(s, fallback = "solid") {
  if (s === "solid" || s === "dashed" || s === "dotted" || s === "dashdot") return s;
  return fallback;
}

export function cleanStr(v) {
  return v != null && String(v).trim() !== "" ? String(v).trim() : "";
}

/** Validate an optional CSS hex/rgb color string; returns fallback if empty or invalid. */
export function cleanColor(v, fallback = "") {
  if (v == null || String(v).trim() === "") return fallback;
  const s = String(v).trim();
  if (/^(?:#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)|paper|ink|gray|none)$/.test(s)) {
    return s;
  }
  return fallback;
}

/** Sample points along an axis-aligned ellipse arc (cx, cy, rx, ry) from a0 to a1. */
export function sampleEllipseArc(cx, cy, rx, ry, a0, a1, steps = 16) {
  const n = Math.max(2, Math.round(steps));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return pts;
}

/** Sample points along a cubic Bézier curve P0..P3. */
export function sampleCubicBezier(p0, p1, p2, p3, steps = 20) {
  const n = Math.max(4, Math.round(steps));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    pts.push({
      x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
      y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
    });
  }
  return pts;
}

/** Local (u along axis, v perpendicular right-hand in y-down) -> world {x, y}. */
export function frameTransform(ox, oy, cos, sin) {
  return (u, v) => ({
    x: ox + u * cos - v * sin,
    y: oy + u * sin + v * cos,
  });
}

/** Empty primitive container. */
export function emptyParts() {
  return {
    lines: [],
    polylines: [],
    circles: [],
    arcs: [],
    polygons: [],
    texts: [],
  };
}

/** Merge src parts into dst parts. */
export function mergeParts(dst, src) {
  if (!src) return dst;
  for (const k of ["lines", "polylines", "circles", "arcs", "polygons", "texts"]) {
    if (src[k] && src[k].length) dst[k].push(...src[k]);
  }
  return dst;
}

/**
 * Push a filled triangular arrowhead pointing along (ux, uy) with tip at (tipX, tipY).
 */
export function pushFilledArrowHead(parts, tipX, tipY, ux, uy, len = 8.5, halfW = 3.4) {
  const l = Math.hypot(ux, uy) || 1;
  const dx = ux / l;
  const dy = uy / l;
  const px = -dy;
  const py = dx;
  const bx = tipX - dx * len;
  const by = tipY - dy * len;
  parts.polygons.push({
    points: [
      { x: tipX, y: tipY },
      { x: bx + px * halfW, y: by + py * halfW },
      { x: bx - px * halfW, y: by - py * halfW },
    ],
    fill: "ink",
    stroke: "none",
  });
}

/**
 * Push an open V-chevron arrowhead pointing along (ux, uy) with tip at (tipX, tipY).
 */
export function pushOpenArrowHead(parts, tipX, tipY, ux, uy, len = 7.5, halfW = 3.8, strokeMult = 1) {
  const l = Math.hypot(ux, uy) || 1;
  const dx = ux / l;
  const dy = uy / l;
  const px = -dy;
  const py = dx;
  const bx = tipX - dx * len;
  const by = tipY - dy * len;
  parts.polylines.push({
    points: [
      { x: bx + px * halfW, y: by + py * halfW },
      { x: tipX, y: tipY },
      { x: bx - px * halfW, y: by - py * halfW },
    ],
    closed: false,
    style: "solid",
    strokeMult,
  });
}

/**
 * Resolve semantic side ("above"|"below"|"left"|"right"|1|-1) into ±1
 * relative to the perpendicular normal (-uy, ux) of unit vector (ux, uy).
 * In canvas y-down, (ux=1, uy=0) has normal (0, 1) = downward ("below").
 */
export function resolveSideSign(side, ux, uy, defaultSign = -1) {
  if (side === 1 || side === "1") return 1;
  if (side === -1 || side === "-1") return -1;
  if (typeof side !== "string" || !side.trim()) return defaultSign;
  const s = side.trim().toLowerCase();
  const nx = -uy;
  const ny = ux;
  if (s === "above" || s === "top" || s === "up") return ny < -1e-6 ? 1 : ny > 1e-6 ? -1 : defaultSign;
  if (s === "below" || s === "bottom" || s === "down") return ny > 1e-6 ? 1 : ny < -1e-6 ? -1 : defaultSign;
  if (s === "right") return nx > 1e-6 ? 1 : nx < -1e-6 ? -1 : defaultSign;
  if (s === "left") return nx < -1e-6 ? 1 : nx > 1e-6 ? -1 : defaultSign;
  return defaultSign;
}

/**
 * Resolve two-endpoint geometry from (x1,y1,x2,y2) OR (x,y,length,deg).
 */
export function normalizeEndpoints(raw, ctx, defaultLen = 64) {
  if (raw.x1 != null && raw.y1 != null && raw.x2 != null && raw.y2 != null) {
    const x1 = reqNum(raw.x1, "x1", ctx);
    const y1 = reqNum(raw.y1, "y1", ctx);
    const x2 = reqNum(raw.x2, "x2", ctx);
    const y2 = reqNum(raw.y2, "y2", ctx);
    if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) {
      throw new Error(`${ctx}: endpoints (x1,y1) and (x2,y2) must differ`);
    }
    return { x1, y1, x2, y2 };
  }
  if (raw.x != null && raw.y != null) {
    const x = reqNum(raw.x, "x", ctx);
    const y = reqNum(raw.y, "y", ctx);
    const length = num(raw.length, defaultLen);
    if (!(length > 1e-6)) throw new Error(`${ctx}: length must be > 0`);
    const deg = num(raw.deg != null ? raw.deg : raw.angleDeg, 0);
    const rad = deg * DEG;
    const half = length / 2;
    return {
      x1: x - Math.cos(rad) * half,
      y1: y - Math.sin(rad) * half,
      x2: x + Math.cos(rad) * half,
      y2: y + Math.sin(rad) * half,
    };
  }
  throw new Error(`${ctx}: provide (x1,y1,x2,y2) or (x,y,length?,deg?)`);
}

/**
 * Copy optional appearance fields onto a normalized physics item.
 */
export function copyPhysicsMeta(dst, raw) {
  if (typeof raw.id === "string" && raw.id) dst.id = raw.id;
  if (raw.role === "solution") dst.role = "solution";
  else if (raw.role === "question") dst.role = "question";
  if (raw.color != null && String(raw.color).trim() !== "") dst.color = String(raw.color).trim();
  const step = Number(raw.solutionStep);
  if (Number.isInteger(step) && step > 0) dst.solutionStep = step;
  return dst;
}
