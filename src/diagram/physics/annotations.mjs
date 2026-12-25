/**
 * Publication-Grade Annotation, Curve, Grid & Multi-Panel Primitives (`annotations.mjs` v14.1.0):
 * - spline / addSpline: standalone smooth Catmull-Rom curve with halo/arrows/fill
 * - pixelGrid / addPixelGrid: exact pixel matrix (with single-cell dim arrows) or
 *   true Hexagonal Close-Packed (HCP) STM atomic sphere array (flat HKEAA ink default)
 * - callout / addCallout: exam-grade leader line + elbow + sharp dart arrow/dot + text
 * - subfigure / addSubfigure: clean multi-panel frame + auto-centered caption
 * - zoomCallout / addZoomCallout: dashed zoom selection box + magnified panel + connector rays
 */

import {
  cleanColor,
  cleanStr,
  cleanStyle,
  copyPhysicsMeta,
  emptyParts,
  num,
  pushFilledArrowHead,
  pushOpenArrowHead,
  reqNum,
  sampleCatmullRom,
} from "./core.mjs";

// ---------------------------------------------------------------------------
// 1. spline / addSpline
// ---------------------------------------------------------------------------

export function normalizeSpline(raw) {
  const ctx = "addSpline";
  if (!Array.isArray(raw.points) || raw.points.length < 2) {
    throw new Error(`${ctx}: points must be an array of at least 2 [x,y] or {x,y} coordinates`);
  }
  const pts = raw.points.map((p, i) => {
    if (Array.isArray(p) && p.length >= 2) {
      return { x: reqNum(p[0], `points[${i}][0]`, ctx), y: reqNum(p[1], `points[${i}][1]`, ctx) };
    }
    if (p && typeof p === "object") {
      return { x: reqNum(p.x, `points[${i}].x`, ctx), y: reqNum(p.y, `points[${i}].y`, ctx) };
    }
    throw new Error(`${ctx}: invalid point at index ${i}`);
  });
  const item = {
    kind: "spline",
    points: pts,
    tension: Math.max(0, Math.min(1, num(raw.tension, 0.5))),
    closed: raw.closed === true,
    style: cleanStyle(raw.style, "solid"),
  };
  const fill = cleanColor(raw.fill);
  if (fill) item.fill = fill;
  if (raw.arrowStart === true) item.arrowStart = true;
  if (raw.arrowEnd === true) item.arrowEnd = true;
  if (raw.midArrow === true) item.midArrow = true;
  if (raw.arrowStyle === "open") item.arrowStyle = "open";
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function splineParts(item) {
  const parts = emptyParts();
  const sampled = sampleCatmullRom(item.points, item.tension, 16, item.closed);
  if (sampled.length < 2) return parts;
  if (item.closed && item.fill) {
    parts.polygons.push({
      points: sampled,
      fill: item.fill,
      stroke: "ink",
      style: item.style || "solid",
      strokeMult: 1.0,
      z: 1,
    });
  } else {
    parts.polylines.push({
      points: sampled,
      closed: item.closed === true,
      style: item.style || "solid",
      halo: item.halo === true,
      z: 2,
    });
  }
  const pushHead = (tip, prev) => {
    const dx = tip.x - prev.x;
    const dy = tip.y - prev.y;
    if (item.arrowStyle === "open") pushOpenArrowHead(parts, tip.x, tip.y, dx, dy, 7.5, 3.6);
    else pushFilledArrowHead(parts, tip.x, tip.y, dx, dy, 8.0, 2.8);
  };
  if (item.arrowEnd) pushHead(sampled[sampled.length - 1], sampled[sampled.length - 2]);
  if (item.arrowStart) pushHead(sampled[0], sampled[1]);
  if (item.midArrow) {
    const m = Math.floor(sampled.length / 2);
    pushHead(sampled[m], sampled[Math.max(0, m - 1)]);
  }
  if (item.label) {
    const m = sampled[Math.floor(sampled.length / 2)];
    parts.texts.push({ x: m.x, y: m.y - 12, text: item.label, size: 13.5, anchor: "middle", baseline: "middle", z: 10 });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 2. pixelGrid / addPixelGrid (Pixel Matrices & True HCP STM Atomic Surface)
// ---------------------------------------------------------------------------

export function normalizePixelGrid(raw) {
  const ctx = "addPixelGrid";
  const mode = String(raw.mode || "pixels").trim().toLowerCase() === "atoms" ? "atoms" : "pixels";
  const rows = Math.max(1, Math.min(20, Math.round(num(raw.rows, Array.isArray(raw.cells) ? raw.cells.length : 6))));
  const cols = Math.max(1, Math.min(30, Math.round(num(raw.cols, Array.isArray(raw.cells) && Array.isArray(raw.cells[0]) ? raw.cells[0].length : 6))));
  const item = {
    kind: "pixelGrid",
    mode,
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    rows,
    cols,
    cellSize: Math.max(4, num(raw.cellSize, mode === "atoms" ? 12 : 16)),
    gridStyle: cleanStyle(raw.gridStyle, "solid"),
    outerBorder: raw.outerBorder !== false,
    packing: String(raw.packing || "hcp").toLowerCase() === "square" ? "square" : "hcp",
  };
  if (Array.isArray(raw.cells)) {
    item.cells = raw.cells.map((row) => (Array.isArray(row) ? row.map((v) => (v ? 1 : 0)) : []));
  }
  const fillColor = cleanColor(raw.fillColor != null ? raw.fillColor : raw.fill);
  if (fillColor) item.fillColor = fillColor;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  const dimX = cleanStr(raw.dimX);
  const dimY = cleanStr(raw.dimY);
  if (dimX) item.dimX = dimX;
  if (dimY) item.dimY = dimY;
  return copyPhysicsMeta(item, raw);
}

export function pixelGridParts(item) {
  const parts = emptyParts();
  const { x, y, rows, cols, cellSize, mode, gridStyle, outerBorder, packing } = item;
  const fillCol = item.fillColor || (mode === "atoms" ? "#ededed" : "#8c8c8c");

  if (mode === "atoms") {
    // True Hexagonal Close-Packing (HCP): row vertical pitch = sqrt(3)/2 * d, alternating 0.5*d x-stagger
    const r = cellSize * 0.5;
    const rowDy = packing === "hcp" ? cellSize * 0.8660254 : cellSize;
    const totalH = (rows - 1) * rowDy + cellSize;
    const yTop = y - totalH / 2 + r;
    const W = cols * cellSize;
    const xLeft = x - W / 2 + r;

    for (let rr = 0; rr < rows; rr++) {
      // Bottom row (rr = rows - 1) has 0 stagger; rows above alternate by +0.5*cellSize so every atom
      // nests tangentially inside the exact saddle pocket between two lower atoms!
      const rowFromBot = rows - 1 - rr;
      const xShift = packing === "hcp" && rowFromBot % 2 === 1 ? cellSize * 0.5 : 0;
      for (let cc = 0; cc < cols; cc++) {
        const present = !item.cells || (item.cells[rr] && item.cells[rr][cc]);
        if (!present) continue;
        parts.circles.push({
          cx: xLeft + cc * cellSize + xShift,
          cy: yTop + rr * rowDy,
          r,
          fill: fillCol,
          stroke: "ink",
          strokeMult: 1.0,
          z: 2,
        });
      }
    }
    if (item.label) {
      parts.texts.push({ x, y: y + totalH / 2 + 16, text: item.label, size: 13, anchor: "middle", baseline: "middle", italic: false, z: 10 });
    }
    return parts;
  }

  // Pixel matrix mode
  const W = cols * cellSize;
  const H = rows * cellSize;
  const x0 = x - W / 2;
  const y0 = y - H / 2;
  parts.polygons.push({
    points: [{ x: x0, y: y0 }, { x: x0 + W, y: y0 }, { x: x0 + W, y: y0 + H }, { x: x0, y: y0 + H }],
    fill: "paper",
    stroke: outerBorder ? "ink" : "none",
    strokeMult: 1.15,
    z: 1,
  });
  if (Array.isArray(item.cells)) {
    for (let rr = 0; rr < rows; rr++) {
      for (let cc = 0; cc < cols; cc++) {
        if (item.cells[rr] && item.cells[rr][cc]) {
          const cx0 = x0 + cc * cellSize;
          const cy0 = y0 + rr * cellSize;
          parts.polygons.push({
            points: [{ x: cx0, y: cy0 }, { x: cx0 + cellSize, y: cy0 }, { x: cx0 + cellSize, y: cy0 + cellSize }, { x: cx0, y: cy0 + cellSize }],
            fill: fillCol,
            stroke: "none",
            z: 2,
          });
        }
      }
    }
  }
  for (let c = 1; c < cols; c++) {
    const gx = x0 + c * cellSize;
    parts.lines.push({ x1: gx, y1: y0, x2: gx, y2: y0 + H, style: gridStyle, strokeMult: 0.7, z: 3 });
  }
  for (let r = 1; r < rows; r++) {
    const gy = y0 + r * cellSize;
    parts.lines.push({ x1: x0, y1: gy, x2: x0 + W, y2: gy, style: gridStyle, strokeMult: 0.7, z: 3 });
  }

  // Crisp single-pixel dimension arrows on top-right cell (authentic 2014-PHY-P2-Q4-SQ style!)
  if (item.dimX) {
    const ax0 = x0 + W - cellSize;
    const ax1 = x0 + W;
    const ay = y0 - 9;
    parts.lines.push({ x1: ax0, y1: y0 - 2, x2: ax0, y2: ay - 3, style: "solid", strokeMult: 0.7, z: 4 });
    parts.lines.push({ x1: ax1, y1: y0 - 2, x2: ax1, y2: ay - 3, style: "solid", strokeMult: 0.7, z: 4 });
    parts.lines.push({ x1: ax0 + 3, y1: ay, x2: ax1 - 3, y2: ay, style: "solid", strokeMult: 0.75, z: 4 });
    pushFilledArrowHead(parts, ax0, ay, -1, 0, 4.8, 1.8);
    pushFilledArrowHead(parts, ax1, ay, 1, 0, 4.8, 1.8);
    parts.texts.push({ x: (ax0 + ax1) / 2, y: ay - 9, text: item.dimX, size: 12.5, anchor: "middle", baseline: "middle", z: 10 });
  }
  if (item.dimY) {
    const ay0 = y0;
    const ay1 = y0 + cellSize;
    const ax = x0 + W + 9;
    parts.lines.push({ x1: x0 + W + 2, y1: ay0, x2: ax + 3, y2: ay0, style: "solid", strokeMult: 0.7, z: 4 });
    parts.lines.push({ x1: x0 + W + 2, y1: ay1, x2: ax + 3, y2: ay1, style: "solid", strokeMult: 0.7, z: 4 });
    parts.lines.push({ x1: ax, y1: ay0 + 3, x2: ax, y2: ay1 - 3, style: "solid", strokeMult: 0.75, z: 4 });
    pushFilledArrowHead(parts, ax, ay0, 0, -1, 4.8, 1.8);
    pushFilledArrowHead(parts, ax, ay1, 0, 1, 4.8, 1.8);
    parts.texts.push({ x: ax + 10, y: (ay0 + ay1) / 2, text: item.dimY, size: 12.5, anchor: "start", baseline: "middle", z: 10 });
  }
  if (item.label) {
    parts.texts.push({ x, y: y0 + H + 16, text: item.label, size: 13, anchor: "middle", baseline: "middle", italic: false, z: 10 });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 3. callout / addCallout (Exam Pointer Label with Sharp Dart Arrowhead)
// ---------------------------------------------------------------------------

export function normalizeCallout(raw) {
  const ctx = "addCallout";
  const tx = raw.tx != null ? reqNum(raw.tx, "tx", ctx) : Array.isArray(raw.target) ? reqNum(raw.target[0], "target[0]", ctx) : reqNum(raw.x1, "tx", ctx);
  const ty = raw.ty != null ? reqNum(raw.ty, "ty", ctx) : Array.isArray(raw.target) ? reqNum(raw.target[1], "target[1]", ctx) : reqNum(raw.y1, "ty", ctx);
  const x = reqNum(raw.x != null ? raw.x : raw.x2, "x", ctx);
  const y = reqNum(raw.y != null ? raw.y : raw.y2, "y", ctx);
  const item = {
    kind: "callout",
    tx,
    ty,
    x,
    y,
    text: cleanStr(raw.text != null ? raw.text : raw.label),
    arrow: raw.arrow !== false,
    dot: raw.dot === true,
    elbow: raw.elbow === true,
    style: cleanStyle(raw.style, "solid"),
    size: Math.max(9, num(raw.size, 13)),
  };
  if (raw.align === "left" || raw.align === "right" || raw.align === "center") item.align = raw.align;
  if (raw.italic === true) item.italic = true;
  return copyPhysicsMeta(item, raw);
}

export function calloutParts(item) {
  const parts = emptyParts();
  const { tx, ty, x, y, arrow, dot, elbow, style, text, size } = item;
  const goesRight = x >= tx;
  const anchor = item.align === "left" ? "start" : item.align === "right" ? "end" : item.align === "center" ? "middle" : goesRight ? "start" : "end";
  const elbowLen = elbow ? 12 : 0;
  const lineEndX = x + (goesRight ? -5 : 5);
  const kneeX = lineEndX + (goesRight ? -elbowLen : elbowLen);

  const pts = elbow
    ? [{ x: lineEndX, y }, { x: kneeX, y }, { x: tx, y: ty }]
    : [{ x: lineEndX, y }, { x: tx, y: ty }];

  parts.polylines.push({ points: pts, closed: false, style, strokeMult: 0.88, halo: item.halo === true, z: 4 });
  if (arrow) {
    const prev = pts[pts.length - 2];
    pushFilledArrowHead(parts, tx, ty, tx - prev.x, ty - prev.y, 7.2, 2.5);
  }
  if (dot) {
    parts.circles.push({ cx: tx, cy: ty, r: 2.3, fill: "ink", strokeMult: 0, z: 5 });
  }
  if (text) {
    parts.texts.push({
      x,
      y,
      text,
      size,
      anchor,
      baseline: "middle",
      italic: item.italic === true ? true : false,
      z: 10,
    });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 4. subfigure / addSubfigure (Multi-Panel Frame & Caption)
// ---------------------------------------------------------------------------

export function normalizeSubfigure(raw) {
  const ctx = "addSubfigure";
  const item = {
    kind: "subfigure",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    width: Math.max(20, num(raw.width != null ? raw.width : raw.w, 180)),
    height: Math.max(20, num(raw.height != null ? raw.height : raw.h, 130)),
    frame: raw.frame !== false,
    style: cleanStyle(raw.style, "solid"),
    caption: cleanStr(raw.caption != null ? raw.caption : raw.label || raw.text),
    captionPos: String(raw.captionPos || "bottom").toLowerCase() === "top" ? "top" : "bottom",
  };
  return copyPhysicsMeta(item, raw);
}

export function subfigureParts(item) {
  const parts = emptyParts();
  const { x, y, width, height, frame, style, caption, captionPos } = item;
  const x0 = x - width / 2;
  const y0 = y - height / 2;
  if (frame) {
    parts.polylines.push({
      points: [{ x: x0, y: y0 }, { x: x0 + width, y: y0 }, { x: x0 + width, y: y0 + height }, { x: x0, y: y0 + height }],
      closed: true,
      style,
      strokeMult: 0.88,
      z: -5,
    });
  }
  if (caption) {
    const cy = captionPos === "top" ? y0 - 13 : y0 + height + 16;
    parts.texts.push({
      x,
      y: cy,
      text: caption,
      size: 13.5,
      anchor: "middle",
      baseline: "middle",
      italic: false,
      z: 10,
    });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 5. zoomCallout / addZoomCallout (Dashed Zoom Box + Magnified Panel Rays)
// ---------------------------------------------------------------------------

export function normalizeZoomCallout(raw) {
  const ctx = "addZoomCallout";
  const s = raw.src && typeof raw.src === "object" ? raw.src : {};
  const d = raw.dst && typeof raw.dst === "object" ? raw.dst : {};
  const item = {
    kind: "zoomCallout",
    sx: reqNum(s.x != null ? s.x : raw.sx, "src.x", ctx),
    sy: reqNum(s.y != null ? s.y : raw.sy, "src.y", ctx),
    sw: Math.max(8, num(s.w != null ? s.w : s.width != null ? s.width : raw.sw, 28)),
    sh: Math.max(8, num(s.h != null ? s.h : s.height != null ? s.height : raw.sh, 24)),
    dx: reqNum(d.x != null ? d.x : raw.dx, "dst.x", ctx),
    dy: reqNum(d.y != null ? d.y : raw.dy, "dst.y", ctx),
    dw: Math.max(20, num(d.w != null ? d.w : d.width != null ? d.width : raw.dw, 110)),
    dh: Math.max(20, num(d.h != null ? d.h : d.height != null ? d.height : raw.dh, 85)),
    dstFrame: raw.dstFrame !== false,
    style: cleanStyle(raw.style, "dashed"),
  };
  const label = cleanStr(raw.label != null ? raw.label : raw.caption);
  if (label) item.label = label;
  if (String(raw.labelPos || "").toLowerCase() === "top") item.labelPos = "top";
  return copyPhysicsMeta(item, raw);
}

export function zoomCalloutParts(item) {
  const parts = emptyParts();
  const { sx, sy, sw, sh, dx, dy, dw, dh, dstFrame, style } = item;
  const sx0 = sx - sw / 2, sx1 = sx + sw / 2, sy0 = sy - sh / 2, sy1 = sy + sh / 2;
  const dx0 = dx - dw / 2, dx1 = dx + dw / 2, dy0 = dy - dh / 2, dy1 = dy + dh / 2;

  parts.polylines.push({
    points: [{ x: sx0, y: sy0 }, { x: sx1, y: sy0 }, { x: sx1, y: sy1 }, { x: sx0, y: sy1 }],
    closed: true,
    style,
    strokeMult: 0.9,
    z: 4,
  });
  if (dstFrame) {
    parts.polygons.push({
      points: [{ x: dx0, y: dy0 }, { x: dx1, y: dy0 }, { x: dx1, y: dy1 }, { x: dx0, y: dy1 }],
      fill: "paper",
      stroke: "ink",
      strokeMult: 0.95,
      z: -3,
    });
  }
  const hDiff = dx - sx;
  const vDiff = dy - sy;
  let pairs;
  if (Math.abs(hDiff) >= Math.abs(vDiff)) {
    pairs = hDiff >= 0
      ? [[{ x: sx1, y: sy0 }, { x: dx0, y: dy0 }], [{ x: sx1, y: sy1 }, { x: dx0, y: dy1 }]]
      : [[{ x: sx0, y: sy0 }, { x: dx1, y: dy0 }], [{ x: sx0, y: sy1 }, { x: dx1, y: dy1 }]];
  } else {
    pairs = vDiff >= 0
      ? [[{ x: sx0, y: sy1 }, { x: dx0, y: dy0 }], [{ x: sx1, y: sy1 }, { x: dx1, y: dy0 }]]
      : [[{ x: sx0, y: sy0 }, { x: dx0, y: dy1 }], [{ x: sx1, y: sy0 }, { x: dx1, y: dy1 }]];
  }
  for (const [a, b] of pairs) {
    parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, strokeMult: 0.8, z: 3 });
  }
  if (item.label) {
    const ly = item.labelPos === "top" ? dy0 - 13 : dy1 + 15;
    parts.texts.push({ x: dx, y: ly, text: item.label, size: 13, anchor: "middle", baseline: "middle", italic: false, z: 10 });
  }
  return parts;
}
