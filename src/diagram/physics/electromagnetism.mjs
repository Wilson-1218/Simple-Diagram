/**
 * HKDSE Physics Electromagnetism primitives:
 * - fieldRegion: uniform magnetic field into page (× grid), out of page (• / ⊙ grid),
 *                or uniform parallel field lines with mid-segment open arrowheads
 * - parallelPlates: parallel metal plates with optional polarity, E-field lines, and leads
 * - coil / solenoid: helical loops with optional iron core and current direction arrows
 */

import {
  DEG,
  cleanStr,
  cleanStyle,
  copyPhysicsMeta,
  emptyParts,
  frameTransform,
  normalizeEndpoints,
  num,
  pushFilledArrowHead,
  pushOpenArrowHead,
  reqNum,
} from "./core.mjs";

const FIELD_TYPES = new Set(["into", "out", "uniform"]);

export function normalizeFieldRegion(raw) {
  const ctx = "addFieldRegion";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const w = Math.max(16, reqNum(raw.w != null ? raw.w : raw.width, "w", ctx));
  const h = Math.max(16, reqNum(raw.h != null ? raw.h : raw.height, "h", ctx));
  const rawType = String(raw.fieldType || raw.type || raw.direction || "into").trim().toLowerCase();
  const fieldType =
    rawType === "in" || rawType === "cross" || rawType === "x" || rawType === "into"
      ? "into"
      : rawType === "dot" || rawType === "out" || rawType === "outofpage"
        ? "out"
        : rawType === "uniform" || rawType === "lines" || rawType === "parallel"
          ? "uniform"
          : rawType;
  if (!FIELD_TYPES.has(fieldType)) {
    throw new Error(`${ctx}: unknown fieldType "${fieldType}". Allowed: into, out, uniform`);
  }
  const item = {
    kind: "fieldRegion",
    fieldType,
    x,
    y,
    w,
    h,
    border: raw.border === "solid" || raw.border === "dashed" ? raw.border : "none",
    symbolSize: Math.max(2, num(raw.symbolSize, 4.5)),
    outStyle: raw.outStyle === "circled" ? "circled" : "dot",
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
  };
  copyPhysicsMeta(item, raw);
  if (raw.rows != null && Number.isFinite(Number(raw.rows))) {
    item.rows = Math.max(1, Math.min(20, Math.round(Number(raw.rows))));
  }
  if (raw.cols != null && Number.isFinite(Number(raw.cols))) {
    item.cols = Math.max(1, Math.min(20, Math.round(Number(raw.cols))));
  }
  if (raw.spacing != null && Number.isFinite(Number(raw.spacing)) && Number(raw.spacing) > 4) {
    item.spacing = Number(raw.spacing);
  }
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function fieldRegionParts(item) {
  const parts = emptyParts();
  const { x, y, w, h, fieldType } = item;

  if (item.border === "solid" || item.border === "dashed") {
    parts.polygons.push({
      points: [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ],
      fill: "none",
      stroke: "ink",
      style: item.border,
      strokeMult: 0.85,
    });
  }

  if (fieldType === "uniform") {
    const rows = item.rows || Math.max(3, Math.round(h / num(item.spacing, 22)) + 1);
    const rad = num(item.deg, 0) * DEG;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const tr = frameTransform(cx, cy, Math.cos(rad), Math.sin(rad));
    for (let i = 0; i < rows; i++) {
      const v = rows === 1 ? 0 : -h / 2 + (i / (rows - 1)) * h;
      const p0 = tr(-w / 2, v);
      const p1 = tr(w / 2, v);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 0.78 });
      const mid = tr(w * 0.35, v);
      pushOpenArrowHead(parts, mid.x, mid.y, p1.x - p0.x, p1.y - p0.y, 7.5, 3.6, 0.82);
    }
  } else {
    const sp = num(item.spacing, 32);
    const cols = item.cols || Math.max(2, Math.round(w / sp) + 1);
    const rows = item.rows || Math.max(2, Math.round(h / sp) + 1);
    const r = num(item.symbolSize, 4.5);
    const padX = cols > 1 ? Math.min(12, w * 0.08) : w / 2;
    const padY = rows > 1 ? Math.min(12, h * 0.08) : h / 2;
    const dx = cols > 1 ? (w - 2 * padX) / (cols - 1) : 0;
    const dy = rows > 1 ? (h - 2 * padY) / (rows - 1) : 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = x + padX + col * dx;
        const py = y + padY + row * dy;
        if (fieldType === "into") {
          parts.lines.push({ x1: px - r, y1: py - r, x2: px + r, y2: py + r, style: "solid", strokeMult: 0.9 });
          parts.lines.push({ x1: px + r, y1: py - r, x2: px - r, y2: py + r, style: "solid", strokeMult: 0.9 });
        } else {
          parts.circles.push({ cx: px, cy: py, r: Math.max(1.8, r * 0.42), fill: "ink", strokeMult: 0 });
          if (item.outStyle === "circled") {
            parts.circles.push({ cx: px, cy: py, r: r * 1.15, fill: "none", strokeMult: 0.8 });
          }
        }
      }
    }
  }

  if (item.label) {
    parts.texts.push({
      x: x + w + 14,
      y: y + 10,
      text: item.label,
      size: 14,
      anchor: "start",
      baseline: "middle",
      italicIfPlain: true,
    });
  }
  return parts;
}

export function normalizeParallelPlates(raw) {
  const ctx = "addParallelPlates";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const length = Math.max(24, num(raw.length, 120));
  const gap = Math.max(16, num(raw.gap, 56));
  const item = {
    kind: "parallelPlates",
    x,
    y,
    length,
    gap,
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    plateThickness: Math.max(1.5, num(raw.plateThickness, 4)),
    polarity: raw.polarity === "+-" || raw.polarity === "-+" ? raw.polarity : "none",
    showFieldLines: raw.showFieldLines === true,
    fieldLines: Math.max(2, Math.min(12, Math.round(num(raw.fieldLines, 5)))),
    leadLen: Math.max(0, num(raw.leadLen, 0)),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function parallelPlatesParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const hl = item.length / 2;
  const hg = item.gap / 2;
  const th = item.plateThickness;

  // Top plate (-hg - th .. -hg) and bottom plate (+hg .. +hg + th)
  for (const [v0, v1] of [[-hg - th, -hg], [hg, hg + th]]) {
    parts.polygons.push({
      points: [tr(-hl, v0), tr(hl, v0), tr(hl, v1), tr(-hl, v1)],
      fill: "paper",
      stroke: "ink",
      style: "solid",
    });
  }

  if (item.leadLen > 0) {
    const t0 = tr(0, -hg - th), t1 = tr(0, -hg - th - item.leadLen);
    const b0 = tr(0, hg + th), b1 = tr(0, hg + th + item.leadLen);
    parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid" });
    parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid" });
  }

  if (item.polarity !== "none") {
    const topSign = item.polarity === "+-" ? "+" : "−";
    const botSign = item.polarity === "+-" ? "−" : "+";
    for (const u of [-hl * 0.65, 0, hl * 0.65]) {
      const tp = tr(u, -hg - th - 10);
      const bp = tr(u, hg + th + 10);
      parts.texts.push({ x: tp.x, y: tp.y, text: topSign, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
      parts.texts.push({ x: bp.x, y: bp.y, text: botSign, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
    }
  }

  if (item.showFieldLines) {
    const n = item.fieldLines || 5;
    const downward = item.polarity !== "-+";
    for (let i = 0; i < n; i++) {
      const u = -hl * 0.78 + (n > 1 ? (i / (n - 1)) * (hl * 1.56) : hl * 0.78);
      const a = tr(u, downward ? -hg + 2 : hg - 2);
      const b = tr(u, downward ? hg - 2 : -hg + 2);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.78 });
      const mid = tr(u, 0);
      pushOpenArrowHead(parts, mid.x, mid.y, b.x - a.x, b.y - a.y, 6.5, 3, 0.8);
    }
  }

  if (item.label) {
    const lp = tr(hl + 14, 0);
    parts.texts.push({
      x: lp.x,
      y: lp.y,
      text: item.label,
      size: 13,
      anchor: "start",
      baseline: "middle",
      italicIfPlain: false,
    });
  }
  return parts;
}

export function normalizeCoil(raw) {
  const ctx = "addCoil";
  const ep = normalizeEndpoints(raw, ctx, 120);
  const item = {
    kind: "coil",
    x1: ep.x1,
    y1: ep.y1,
    x2: ep.x2,
    y2: ep.y2,
    turns: Math.max(2, Math.min(16, Math.round(num(raw.turns, 5)))),
    radius: Math.max(6, num(raw.radius, 18)),
    leadLen: Math.max(0, num(raw.leadLen, 16)),
    core: raw.core === "iron" ? "iron" : "none",
    currentArrow: raw.currentArrow === "up" || raw.currentArrow === "down" ? raw.currentArrow : "none",
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function coilParts(item) {
  const parts = emptyParts();
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tr = frameTransform(item.x1, item.y1, ux, uy);
  const lead = Math.min(item.leadLen, len * 0.25);
  const bodyLen = len - 2 * lead;
  const turns = item.turns || 5;
  const r = item.radius || 18;
  const pitch = bodyLen / turns;

  if (item.core === "iron") {
    const coreH = r * 0.68;
    const ext = Math.min(12, lead * 0.7);
    parts.polygons.push({
      points: [
        tr(lead - ext, -coreH),
        tr(len - lead + ext, -coreH),
        tr(len - lead + ext, coreH),
        tr(lead - ext, coreH),
      ],
      fill: "paper",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
    });
  }

  // Lead wires from terminals down to bottom of first & last loop
  const l0a = tr(0, 0), l0b = tr(lead, 0), l0c = tr(lead, r);
  parts.polylines.push({ points: [l0a, l0b, l0c], closed: false, style: "solid" });
  const l1a = tr(len - lead, r), l1b = tr(len - lead, 0), l1c = tr(len, 0);
  parts.polylines.push({ points: [l1a, l1b, l1c], closed: false, style: "solid" });

  // Helical windings: back half (dashed if core) + front slanted loop (solid)
  const rx = pitch * 0.36;
  for (let i = 0; i < turns; i++) {
    const u0 = lead + i * pitch;
    const uMid = u0 + pitch * 0.5;
    const u1 = u0 + pitch;
    // Back loop: from (u0, r) curving up behind to (uMid, -r)
    const backPts = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const ang = Math.PI / 2 - t * Math.PI;
      const u = u0 + t * (pitch * 0.45) - Math.cos(ang) * rx * 0.55;
      const v = Math.sin(ang) * r;
      backPts.push(tr(u, v));
    }
    parts.polylines.push({
      points: backPts,
      closed: false,
      style: item.core === "iron" ? "dashed" : "solid",
      strokeMult: 0.88,
    });

    // Front loop: from (uMid, -r) curving down in front to (u1, r)
    const frontPts = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const ang = -Math.PI / 2 + t * Math.PI;
      const u = u0 + pitch * 0.45 + t * (pitch * 0.55) + Math.cos(ang) * rx * 0.55;
      const v = Math.sin(ang) * r;
      frontPts.push(tr(u, v));
    }
    parts.polylines.push({ points: frontPts, closed: false, style: "solid", strokeMult: 1.08 });

    if (item.currentArrow !== "none" && i === Math.floor(turns / 2)) {
      const m = frontPts[6];
      const prev = frontPts[5];
      const next = frontPts[7];
      const d = item.currentArrow === "up"
        ? { x: prev.x - next.x, y: prev.y - next.y }
        : { x: next.x - prev.x, y: next.y - prev.y };
      pushFilledArrowHead(parts, m.x, m.y, d.x, d.y, 7.5, 3);
    }
  }

  if (item.label) {
    const lp = tr(len / 2, -r - 14);
    parts.texts.push({
      x: lp.x,
      y: lp.y,
      text: item.label,
      size: 13,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
    });
  }
  return parts;
}

/** Bar magnet (N|S), single magnet pole block, or plotting compass. */
export function normalizeMagnet(raw) {
  const ctx = "addMagnet";
  const st = String(raw.style || raw.magnetStyle || "bar").trim().toLowerCase();
  const style = st === "pole" ? "pole" : st === "compass" ? "compass" : "bar";
  const item = {
    kind: "magnet",
    style,
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    width: Math.max(16, num(raw.width != null ? raw.width : raw.w, style === "bar" ? 76 : style === "pole" ? 36 : 24)),
    height: Math.max(12, num(raw.height != null ? raw.height : raw.h, style === "bar" ? 26 : style === "pole" ? 36 : 24)),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
  };
  copyPhysicsMeta(item, raw);
  if (raw.reverse === true) item.reverse = true;
  if (raw.shadeNorth === false) item.shadeNorth = false;
  if (style === "pole") item.pole = String(raw.pole || "N").toUpperCase() === "S" ? "S" : "N";
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function magnetParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));

  if (item.style === "compass") {
    const r = Math.max(8, item.width / 2);
    parts.circles.push({ cx: item.x, cy: item.y, r, fill: "paper", strokeMult: 1 });
    // Pointed N (filled black) toward +u, S (white) toward -u
    const nLen = r * 0.78;
    const hw = r * 0.28;
    parts.polygons.push({
      points: [tr(0, -hw), tr(nLen, 0), tr(0, hw)],
      fill: "ink",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.8,
    });
    parts.polygons.push({
      points: [tr(0, -hw), tr(-nLen, 0), tr(0, hw)],
      fill: "paper",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.8,
    });
    if (item.label) {
      parts.texts.push({ x: item.x, y: item.y - r - 12, text: item.label, size: 12.5, anchor: "middle", baseline: "middle", italicIfPlain: false });
    }
    return parts;
  }

  const hw = item.width / 2;
  const hh = item.height / 2;
  if (item.style === "pole") {
    parts.polygons.push({
      points: [tr(-hw, -hh), tr(hw, -hh), tr(hw, hh), tr(-hw, hh)],
      fill: item.pole === "N" && item.shadeNorth !== false ? "gray" : "paper",
      stroke: "ink",
      style: "solid",
    });
    parts.texts.push({ x: item.x, y: item.y, text: item.pole || "N", size: 15, bold: true, anchor: "middle", baseline: "middle", italicIfPlain: false });
  } else {
    const leftPole = item.reverse ? "S" : "N";
    const rightPole = item.reverse ? "N" : "S";
    const shadeL = leftPole === "N" && item.shadeNorth !== false;
    const shadeR = rightPole === "N" && item.shadeNorth !== false;
    parts.polygons.push({
      points: [tr(-hw, -hh), tr(0, -hh), tr(0, hh), tr(-hw, hh)],
      fill: shadeL ? "gray" : "paper",
      stroke: "ink",
      style: "solid",
    });
    parts.polygons.push({
      points: [tr(0, -hh), tr(hw, -hh), tr(hw, hh), tr(0, hh)],
      fill: shadeR ? "gray" : "paper",
      stroke: "ink",
      style: "solid",
    });
    const lp = tr(-hw / 2, 0);
    const rp = tr(hw / 2, 0);
    parts.texts.push({ x: lp.x, y: lp.y, text: leftPole, size: 14, bold: true, anchor: "middle", baseline: "middle", italicIfPlain: false });
    parts.texts.push({ x: rp.x, y: rp.y, text: rightPole, size: 14, bold: true, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  if (item.label) {
    const lp = tr(0, -hh - 13);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}
