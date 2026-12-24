/**
 * HKDSE Physics Electromagnetism primitives:
 * - fieldRegion: uniform magnetic field into page (× grid), out of page (• / ⊙ grid),
 *                or uniform parallel field lines with mid-segment open arrowheads
 * - parallelPlates: parallel metal plates with optional polarity, E-field lines, and leads
 * - coil / solenoid: helical loops with optional iron core and current direction arrows
 */

import {
  DEG,
  cleanColor,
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
  sampleEllipseArc,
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

// ---------------------------------------------------------------------------
// 3D Cylindrical Solenoid (solenoid3D) — true painter's Z-order occlusion
// ---------------------------------------------------------------------------

const SOL3D_PRESETS = new Set([
  "top-right",
  "bottom",
  "left",
  "right",
  "top",
  "bottom-left",
  "bottom-right",
]);

function sol3dNormalizeTerminals(rawTerm) {
  if (rawTerm == null || rawTerm === false) return null;
  if (rawTerm === true) return ["bottom"];
  const arr = Array.isArray(rawTerm) ? rawTerm : [rawTerm];
  const out = [];
  for (const t of arr) {
    if (typeof t === "string") {
      const s = t.trim().toLowerCase();
      if (SOL3D_PRESETS.has(s)) out.push(s);
    } else if (t && typeof t === "object" && Number.isFinite(Number(t.x)) && Number.isFinite(Number(t.y))) {
      const row = { x: Number(t.x), y: Number(t.y) };
      const lab = cleanStr(t.label);
      if (lab) row.label = lab;
      out.push(row);
    }
  }
  return out.length ? out : null;
}

export function normalizeSolenoid3D(raw) {
  const ctx = "addSolenoid3D";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const orientRaw = String(raw.orientation || "horizontal").trim().toLowerCase();
  const orientation = orientRaw === "vertical" || orientRaw === "v" ? "vertical" : "horizontal";
  const styleRaw = String(raw.style || "default").trim().toLowerCase();
  if (styleRaw !== "default" && styleRaw !== "bobbin") {
    throw new Error(`${ctx}: unknown style "${styleRaw}". Allowed: default, bobbin`);
  }
  const isBobbin = styleRaw === "bobbin";
  const coreRadius = Math.max(8, num(raw.coreRadius != null ? raw.coreRadius : raw.radius != null ? raw.radius : raw.r, 20));
  const length = Math.max(30, num(raw.length != null ? raw.length : raw.coilLength, 120));
  const coreExtend = Math.max(0, num(raw.coreExtend, isBobbin ? 0 : Math.round(coreRadius * 0.9)));
  const turns = Math.max(2, Math.min(isBobbin ? 36 : 24, Math.round(num(raw.turns, isBobbin ? 16 : 8))));
  const wsRaw = String(raw.wireStyle || "solid").trim().toLowerCase();
  const wireStyle = wsRaw === "thick" || wsRaw === "dashed" || wsRaw === "double" ? wsRaw : "solid";
  const coreFill = cleanColor(raw.coreFill, "#E2E2E2");
  const metalRing = raw.metalRing === true;
  const flanges = isBobbin ? raw.flanges !== false : raw.flanges === true;
  const defaultFlangeR = isBobbin
    ? Math.round(coreRadius * (metalRing ? 2.1 : 1.95))
    : Math.round(coreRadius * 1.65);
  const item = {
    kind: "solenoid3D",
    x,
    y,
    length,
    coreRadius,
    coreExtend,
    coreFill,
    orientation,
    turns,
    wireStyle,
    flanges,
    flangeRadius: Math.max(coreRadius + 5, num(raw.flangeRadius, defaultFlangeR)),
    flangeThickness: Math.max(2.5, num(raw.flangeThickness, isBobbin ? 4.5 : 6)),
    currentArrow:
      raw.currentArrow === "up" ||
      raw.currentArrow === "down" ||
      raw.currentArrow === "left" ||
      raw.currentArrow === "right"
        ? raw.currentArrow
        : "none",
  };
  if (isBobbin) item.style = "bobbin";
  const plugTerminals = isBobbin ? raw.plugTerminals !== false : raw.plugTerminals === true;
  if (plugTerminals) item.plugTerminals = true;
  else if (isBobbin && raw.plugTerminals === false) item.plugTerminals = false;
  if (metalRing) {
    item.metalRing = true;
    item.ringFill = cleanColor(raw.ringFill, "#CFCFCF");
    item.ringHeight = Math.max(3, num(raw.ringHeight, 8));
    item.ringRadius = Math.max(4, num(raw.ringRadius, Math.round(coreRadius * 1.15)));
  }
  const terminals = sol3dNormalizeTerminals(raw.terminals);
  if (terminals) item.terminals = terminals;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

function sol3dCylinderBody(tr, u0, u1, r, rx, fill, zBase, drawNearCap) {
  const polys = [];
  const lines = [];
  const steps = 14;
  // Silhouette polygon: far semi-ellipse (curving toward -u) + top edge + near semi-ellipse (curving toward +u) + bottom edge
  const bodyPts = [];
  // Far end-cap visible arc: phi from -pi/2 to +pi/2 -> u = u0 - rx*cos(phi), v = r*sin(phi)
  for (let i = 0; i <= steps; i++) {
    const phi = -Math.PI / 2 + (i / steps) * Math.PI;
    bodyPts.push(tr(u0 - rx * Math.cos(phi), r * Math.sin(phi)));
  }
  // Bottom edge (v = +r) from u0 to u1, then near end-cap outer arc (+pi/2 back to -pi/2 on +u side)
  for (let i = 0; i <= steps; i++) {
    const phi = Math.PI / 2 - (i / steps) * Math.PI;
    bodyPts.push(tr(u1 + rx * Math.cos(phi), r * Math.sin(phi)));
  }
  polys.push({
    points: bodyPts,
    fill,
    stroke: "ink",
    style: "solid",
    strokeMult: 1.05,
    z: zBase,
  });

  // Subtle upper cylindrical highlight sheen band (no stroke)
  if (fill !== "none") {
    const hPts = [
      tr(u0 - rx * 0.72, -r * 0.56),
      tr(u1 - rx * 0.72, -r * 0.56),
      tr(u1 - rx * 0.88, -r * 0.24),
      tr(u0 - rx * 0.88, -r * 0.24),
    ];
    polys.push({
      points: hPts,
      fill: "#F6F6F6",
      stroke: "none",
      z: zBase + 1,
    });
    // Subtle lower cylindrical shadow strip
    const sPts = [
      tr(u0 - rx * 0.72, r * 0.42),
      tr(u1 - rx * 0.72, r * 0.42),
      tr(u1 - rx * 0.45, r * 0.76),
      tr(u0 - rx * 0.45, r * 0.76),
    ];
    polys.push({
      points: sPts,
      fill: "#CFCFCF",
      stroke: "none",
      z: zBase + 1,
    });
    // Re-stroke top and bottom longitudinal edges cleanly above sheen strips
    const topA = tr(u0, -r), topB = tr(u1, -r);
    const botA = tr(u0, r), botB = tr(u1, r);
    lines.push({ x1: topA.x, y1: topA.y, x2: topB.x, y2: topB.y, style: "solid", strokeMult: 1.05, z: zBase + 2 });
    lines.push({ x1: botA.x, y1: botA.y, x2: botB.x, y2: botB.y, style: "solid", strokeMult: 1.05, z: zBase + 2 });
  }

  // Full elliptical near end-cap at u1
  if (drawNearCap) {
    const capPts = [];
    const capSteps = 24;
    for (let i = 0; i < capSteps; i++) {
      const a = (i / capSteps) * Math.PI * 2;
      capPts.push(tr(u1 - rx * Math.cos(a), r * Math.sin(a)));
    }
    polys.push({
      points: capPts,
      fill: fill === "none" ? "none" : "#F0F0F0",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: zBase + 3,
    });
  }
  return { polys, lines };
}

function sol3dEmitBobbinFlange(parts, tr, u0, u1, Rf, rxF, zBase) {
  const steps = 18;
  // Smooth thin circular bobbin flange rim + elliptical top face
  const bodyPts = [];
  for (let i = 0; i <= steps; i++) {
    const phi = -Math.PI / 2 + (i / steps) * Math.PI;
    bodyPts.push(tr(u0 - rxF * Math.cos(phi), Rf * Math.sin(phi)));
  }
  for (let i = 0; i <= steps; i++) {
    const phi = Math.PI / 2 - (i / steps) * Math.PI;
    bodyPts.push(tr(u1 + rxF * Math.cos(phi), Rf * Math.sin(phi)));
  }
  parts.polygons.push({
    points: bodyPts,
    fill: "#D4D4D4",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: zBase,
  });
  // Left-side subtle highlight on flange rim
  const rimHi = [];
  for (let i = 0; i <= 6; i++) {
    const phi = -Math.PI * 0.42 + (i / 6) * (Math.PI * 0.36);
    rimHi.push(tr(u0 - rxF * Math.cos(phi), Rf * Math.sin(phi)));
  }
  for (let i = 6; i >= 0; i--) {
    const phi = -Math.PI * 0.42 + (i / 6) * (Math.PI * 0.36);
    rimHi.push(tr(u1 - rxF * Math.cos(phi), Rf * Math.sin(phi)));
  }
  parts.polygons.push({
    points: rimHi,
    fill: "#E8E8E8",
    stroke: "none",
    z: zBase + 1,
  });
  // Smooth elliptical upper face at u1
  const capPts = [];
  const capSteps = 28;
  for (let i = 0; i < capSteps; i++) {
    const a = (i / capSteps) * Math.PI * 2;
    capPts.push(tr(u1 - rxF * Math.cos(a), Rf * Math.sin(a)));
  }
  parts.polygons.push({
    points: capPts,
    fill: "#F4F4F4",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: zBase + 2,
  });
}

function sol3dEmitMetalRing(parts, tr, uBase, rh, Rr, ringFill, zBase) {
  const rxR = Rr * 0.28;
  const Rri = Rr * 0.56;
  const rxRi = Rri * 0.28;
  const steps = 16;

  // 3D cylindrical outer wall of metallic ring
  const wallPts = [];
  for (let i = 0; i <= steps; i++) {
    const phi = -Math.PI / 2 + (i / steps) * Math.PI;
    wallPts.push(tr(uBase - rxR * Math.cos(phi), Rr * Math.sin(phi)));
  }
  for (let i = 0; i <= steps; i++) {
    const phi = Math.PI / 2 - (i / steps) * Math.PI;
    wallPts.push(tr(uBase + rh + rxR * Math.cos(phi), Rr * Math.sin(phi)));
  }
  parts.polygons.push({
    points: wallPts,
    fill: ringFill,
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: zBase,
  });

  // Left-of-center cylindrical specular highlight + right shadow
  parts.polygons.push({
    points: [
      tr(uBase - rxR * 0.72, -Rr * 0.62),
      tr(uBase + rh - rxR * 0.72, -Rr * 0.62),
      tr(uBase + rh - rxR * 0.95, -Rr * 0.22),
      tr(uBase - rxR * 0.95, -Rr * 0.22),
    ],
    fill: "#EAEAEA",
    stroke: "none",
    z: zBase + 1,
  });
  parts.polygons.push({
    points: [
      tr(uBase - rxR * 0.65, Rr * 0.42),
      tr(uBase + rh - rxR * 0.65, Rr * 0.42),
      tr(uBase + rh - rxR * 0.25, Rr * 0.84),
      tr(uBase - rxR * 0.25, Rr * 0.84),
    ],
    fill: "#A6A6A6",
    stroke: "none",
    z: zBase + 1,
  });
  // Re-stroke left/right vertical ring edges cleanly
  const lA = tr(uBase, -Rr), lB = tr(uBase + rh, -Rr);
  const rA = tr(uBase, Rr), rB = tr(uBase + rh, Rr);
  parts.lines.push({ x1: lA.x, y1: lA.y, x2: lB.x, y2: lB.y, style: "solid", strokeMult: 1.0, z: zBase + 2 });
  parts.lines.push({ x1: rA.x, y1: rA.y, x2: rB.x, y2: rB.y, style: "solid", strokeMult: 1.0, z: zBase + 2 });

  // Top annular face (outer ellipse)
  const capSteps = 26;
  const outCap = [];
  for (let i = 0; i < capSteps; i++) {
    const a = (i / capSteps) * Math.PI * 2;
    outCap.push(tr(uBase + rh - rxR * Math.cos(a), Rr * Math.sin(a)));
  }
  parts.polygons.push({
    points: outCap,
    fill: "#E8E8E8",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: zBase + 3,
  });

  // Inner concentric opening ellipse (visible hollow bore)
  const inCap = [];
  for (let i = 0; i < capSteps; i++) {
    const a = (i / capSteps) * Math.PI * 2;
    inCap.push(tr(uBase + rh - rxRi * Math.cos(a), Rri * Math.sin(a)));
  }
  parts.polygons.push({
    points: inCap,
    fill: "#B8B8B8",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.9,
    z: zBase + 4,
  });
  // Lower inner opening highlight/clear bore crescent so ring clearly reads as hollow
  const borePts = [];
  for (let i = 0; i <= 12; i++) {
    const phi = -Math.PI / 2 + (i / 12) * Math.PI;
    borePts.push(tr(uBase + rh - rxRi * Math.cos(phi), Rri * Math.sin(phi)));
  }
  for (let i = 12; i >= 0; i--) {
    const phi = -Math.PI / 2 + (i / 12) * Math.PI;
    borePts.push(tr(uBase + rh - rxRi * 0.22 * Math.cos(phi), Rri * 0.85 * Math.sin(phi)));
  }
  parts.polygons.push({
    points: borePts,
    fill: "#FFFFFF",
    stroke: "none",
    z: zBase + 4.5,
  });
  parts.polylines.push({
    points: inCap,
    closed: true,
    style: "solid",
    strokeMult: 0.9,
    z: zBase + 5,
  });
}

function sol3dEmitPlugTerminals(parts, tr, uBase, Rf, Rr, hasRing, zBase) {
  const pr = 3.1;
  const ph = 11.5;
  const prx = pr * 0.34;
  const vMin = hasRing ? Math.max(Rr + 5.2, Rf * 0.54) : Rf * 0.48;
  const v1 = Math.min(vMin, Rf - 13.5);
  const v2 = Math.min(v1 + 8.0, Rf - 5.5);
  const uPos = uBase - 1.2;
  const sockets = [
    { u: uPos + 0.6, v: v1 },
    { u: uPos - 0.8, v: v2 },
  ];

  for (let idx = 0; idx < sockets.length; idx++) {
    const { u, v } = sockets[idx];
    const z0 = zBase + idx * 0.5;
    // Small base collar ring on flange surface
    const baseRing = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      baseRing.push(tr(u - prx * 1.25 * Math.cos(a), v + pr * 1.25 * Math.sin(a)));
    }
    parts.polygons.push({
      points: baseRing,
      fill: "#C8C8C8",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.75,
      z: z0,
    });
    // Cylindrical banana-plug socket body
    const bodyPts = [];
    for (let i = 0; i <= 8; i++) {
      const phi = -Math.PI / 2 + (i / 8) * Math.PI;
      bodyPts.push(tr(u - prx * Math.cos(phi), v + pr * Math.sin(phi)));
    }
    for (let i = 0; i <= 8; i++) {
      const phi = Math.PI / 2 - (i / 8) * Math.PI;
      bodyPts.push(tr(u + ph + prx * Math.cos(phi), v + pr * Math.sin(phi)));
    }
    parts.polygons.push({
      points: bodyPts,
      fill: "#DEDEDE",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
      z: z0 + 0.1,
    });
    // Vertical specular sheen on socket
    const hiA = tr(u, v - pr * 0.35), hiB = tr(u + ph, v - pr * 0.35);
    parts.lines.push({ x1: hiA.x, y1: hiA.y, x2: hiB.x, y2: hiB.y, style: "solid", stroke: "#F8F8F8", strokeMult: 0.65, z: z0 + 0.15 });
    // Top cap ellipse + dark socket hole
    const topCap = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      topCap.push(tr(u + ph - prx * Math.cos(a), v + pr * Math.sin(a)));
    }
    parts.polygons.push({
      points: topCap,
      fill: "#EEEEEE",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.85,
      z: z0 + 0.2,
    });
    const hole = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      hole.push(tr(u + ph - prx * 0.55 * Math.cos(a), v + pr * 0.55 * Math.sin(a)));
    }
    parts.polygons.push({
      points: hole,
      fill: "#555555",
      stroke: "none",
      z: z0 + 0.25,
    });
  }
}

export function solenoid3DParts(item) {
  const parts = emptyParts();
  const isVert = item.orientation === "vertical";
  const isBobbin = item.style === "bobbin";
  // Local +u points rightward (horizontal) or upward (vertical) so near cap is right (horiz) or top (vert)
  const tr = isVert
    ? frameTransform(item.x, item.y, 0, -1)
    : frameTransform(item.x, item.y, 1, 0);

  const R = num(item.coreRadius, 20);
  const Rw = R * 1.12;
  const L = num(item.length, 120);
  const ext = num(item.coreExtend, isBobbin ? 0 : Math.round(R * 0.9));
  const turns = Math.max(2, Math.round(num(item.turns, isBobbin ? 16 : 8)));
  const rx = R * 0.34;
  const fill = item.coreFill || "#E2E2E2";

  const uStart = -L / 2;
  const uEnd = L / 2;
  const uCoreMin = uStart - ext;
  const uCoreMax = uEnd + ext;

  const pushCyl = (c) => {
    parts.polygons.push(...c.polys);
    parts.lines.push(...c.lines);
  };

  let firstStartPt = null;
  let lastEndPt = null;
  const midTurn = Math.floor(turns / 2);

  if (isBobbin) {
    const Rf = num(item.flangeRadius, Math.round(R * (item.metalRing ? 2.1 : 1.95)));
    const ft = num(item.flangeThickness, 4.5);
    const rxF = Rf * 0.26;
    const rxW = Rw * 0.26;

    if (item.flanges) {
      if (ext > 1) {
        pushCyl(sol3dCylinderBody(tr, uCoreMin, uStart - ft * 0.4, R, rx, fill, 2, false));
      }
      // Lower bobbin flange
      sol3dEmitBobbinFlange(parts, tr, uStart - ft, uStart, Rf, rxF, 6);
    }

    // Densely wound cylindrical coil barrel backdrop with subtle left-to-right cylindrical gradient bands
    const barrelSteps = 16;
    const barrelPts = [];
    for (let i = 0; i <= barrelSteps; i++) {
      const phi = -Math.PI / 2 + (i / barrelSteps) * Math.PI;
      barrelPts.push(tr(uStart - rxW * Math.cos(phi), Rw * Math.sin(phi)));
    }
    for (let i = 0; i <= barrelSteps; i++) {
      const phi = Math.PI / 2 - (i / barrelSteps) * Math.PI;
      barrelPts.push(tr(uEnd + rxW * Math.cos(phi), Rw * Math.sin(phi)));
    }
    parts.polygons.push({
      points: barrelPts,
      fill: "#C4C4C4",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: 20,
    });
    // Cylindrical sheen & shadow strips along coil spool
    parts.polygons.push({
      points: [
        tr(uStart - rxW * 0.72, -Rw * 0.64),
        tr(uEnd - rxW * 0.72, -Rw * 0.64),
        tr(uEnd - rxW * 0.96, -Rw * 0.18),
        tr(uStart - rxW * 0.96, -Rw * 0.18),
      ],
      fill: "#EAEAEA",
      stroke: "none",
      z: 21,
    });
    parts.polygons.push({
      points: [
        tr(uStart - rxW * 0.96, -Rw * 0.18),
        tr(uEnd - rxW * 0.96, -Rw * 0.18),
        tr(uEnd - rxW * 0.84, Rw * 0.28),
        tr(uStart - rxW * 0.84, Rw * 0.28),
      ],
      fill: "#D4D4D4",
      stroke: "none",
      z: 21,
    });
    parts.polygons.push({
      points: [
        tr(uStart - rxW * 0.68, Rw * 0.46),
        tr(uEnd - rxW * 0.68, Rw * 0.46),
        tr(uEnd - rxW * 0.20, Rw * 0.92),
        tr(uStart - rxW * 0.20, Rw * 0.92),
      ],
      fill: "#9C9C9C",
      stroke: "none",
      z: 21,
    });
    // Crisp left/right outer silhouette walls of spool
    const sLA = tr(uStart, -Rw), sLB = tr(uEnd, -Rw);
    const sRA = tr(uStart, Rw), sRB = tr(uEnd, Rw);
    parts.lines.push({ x1: sLA.x, y1: sLA.y, x2: sLB.x, y2: sLB.y, style: "solid", strokeMult: 1.05, z: 22 });
    parts.lines.push({ x1: sRA.x, y1: sRA.y, x2: sRB.x, y2: sRB.y, style: "solid", strokeMult: 1.05, z: 22 });

    // Densely packed parallel helical wire turns filling the full spool barrel
    const pitch = L / turns;
    const wireStrokeMult = item.wireStyle === "thick" ? 1.25 : item.wireStyle === "double" ? 1.15 : 0.95;
    const wireDash = item.wireStyle === "dashed" ? "dashed" : "solid";
    const segs = 16;

    for (let i = 0; i < turns; i++) {
      const u0 = uStart + (i + 0.35) * pitch;
      const frontPts = [];
      const hiPts = [];
      const slant = pitch * 0.22;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const phi = -Math.PI / 2 + t * Math.PI;
        const u = u0 + (t - 0.5) * slant - rxW * Math.cos(phi);
        const v = Rw * Math.sin(phi);
        frontPts.push(tr(u, v));
        if (k >= 2 && k <= segs - 3) {
          hiPts.push(tr(u + Math.min(1.4, pitch * 0.26), v));
        }
      }
      if (i === 0) firstStartPt = frontPts[0];
      if (i === turns - 1) lastEndPt = frontPts[frontPts.length - 1];

      // Subtle upper-wire specular highlight line
      if (hiPts.length >= 2) {
        parts.polylines.push({
          points: hiPts,
          closed: false,
          style: "solid",
          stroke: "#F4F4F4",
          strokeMult: 0.45,
          z: 28,
        });
      }
      // Crisp individual wire wrap groove/edge
      parts.polylines.push({
        points: frontPts,
        closed: false,
        style: wireDash,
        strokeMult: wireStrokeMult,
        z: 30,
      });

      if (item.currentArrow !== "none" && i === midTurn) {
        const m = frontPts[Math.floor(segs / 2)];
        const prev = frontPts[Math.floor(segs / 2) - 1];
        const next = frontPts[Math.floor(segs / 2) + 1];
        const fwdX = next.x - prev.x;
        const fwdY = next.y - prev.y;
        let flip = false;
        if (item.currentArrow === "up" && fwdY > 0) flip = true;
        if (item.currentArrow === "down" && fwdY < 0) flip = true;
        if (item.currentArrow === "left" && fwdX > 0) flip = true;
        if (item.currentArrow === "right" && fwdX < 0) flip = true;
        pushFilledArrowHead(parts, m.x, m.y, flip ? -fwdX : fwdX, flip ? -fwdY : fwdY, 7.2, 3.0);
        parts.polygons[parts.polygons.length - 1].z = 32;
      }

      // Back turn arcs at z=10 (occluded behind spool barrel)
      if (i < turns - 1) {
        const backPts = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          const phi = Math.PI / 2 + t * Math.PI;
          const u = u0 + pitch * 0.5 - rxW * Math.cos(phi);
          const v = Rw * Math.sin(phi);
          backPts.push(tr(u, v));
        }
        parts.polylines.push({
          points: backPts,
          closed: false,
          style: wireDash,
          strokeMult: wireStrokeMult * 0.9,
          z: 10,
        });
      }
    }

    if (item.flanges) {
      // Upper bobbin flange
      sol3dEmitBobbinFlange(parts, tr, uEnd, uEnd + ft, Rf, rxF, 35);
      if (ext > 1) {
        pushCyl(sol3dCylinderBody(tr, uEnd + ft * 0.35, uCoreMax, R, rx, fill, 42, true));
      }
    } else if (ext > 1) {
      pushCyl(sol3dCylinderBody(tr, uEnd, uCoreMax, R, rx, fill, 42, true));
    }

    const uTop = item.flanges ? uEnd + ft : uEnd;
    const Rr = num(item.ringRadius, Math.round(R * 1.15));
    if (item.metalRing) {
      sol3dEmitMetalRing(parts, tr, uTop, num(item.ringHeight, 8), Rr, item.ringFill || "#CFCFCF", 44);
    }
    if (item.plugTerminals) {
      sol3dEmitPlugTerminals(parts, tr, uTop, Rf, Rr, item.metalRing === true, 50);
    }
  } else {
    if (item.flanges) {
      const Rf = num(item.flangeRadius, Math.round(R * 1.65));
      const ft = num(item.flangeThickness, 6);
      const rxF = Rf * 0.34;
      // Far protruding core behind far flange
      if (ext > 1) {
        pushCyl(sol3dCylinderBody(tr, uCoreMin, uStart - ft * 0.4, R, rx, fill, 2, false));
      }
      // Far bobbin flange at uStart
      pushCyl(sol3dCylinderBody(tr, uStart - ft, uStart, Rf, rxF, "#DCDCDC", 6, true));
      // Core inside coil span (between flanges)
      pushCyl(sol3dCylinderBody(tr, uStart, uEnd, R, rx, fill, 20, false));
      // Near bobbin flange at uEnd
      pushCyl(sol3dCylinderBody(tr, uEnd, uEnd + ft, Rf, rxF, "#DCDCDC", 35, true));
      // Near protruding core emerging out of near flange
      if (ext > 1) {
        pushCyl(sol3dCylinderBody(tr, uEnd + ft * 0.35, uCoreMax, R, rx, fill, 42, true));
      } else {
        // Flush core cap flush with near flange face
        const capPts = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          capPts.push(tr(uEnd + ft - rx * Math.cos(a), R * Math.sin(a)));
        }
        parts.polygons.push({
          points: capPts,
          fill: fill === "none" ? "none" : "#EFEFEF",
          stroke: "ink",
          style: "solid",
          strokeMult: 1.0,
          z: 42,
        });
      }
    } else {
      // Continuous 3D iron core cylinder
      pushCyl(sol3dCylinderBody(tr, uCoreMin, uCoreMax, R, rx, fill, 20, true));
    }

    // Continuous helical windings: front arcs at z=30 (in front of core), back arcs at z=10 (occluded behind core)
    const rxW = rx * 1.12;
    const pitch = L / turns;
    const wireStrokeMult = item.wireStyle === "thick" ? 1.48 : item.wireStyle === "double" ? 1.32 : 1.15;
    const wireDash = item.wireStyle === "dashed" ? "dashed" : "solid";
    const segs = 16;

    for (let i = 0; i < turns; i++) {
      const u0 = uStart + i * pitch;
      // Front arc: phi from -pi/2 (v = -Rw) across front (phi = 0, u shifted -rxW) to +pi/2 (v = +Rw)
      const frontPts = [];
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const phi = -Math.PI / 2 + t * Math.PI;
        const u = u0 + t * (pitch * 0.5) - rxW * Math.cos(phi);
        const v = Rw * Math.sin(phi);
        frontPts.push(tr(u, v));
      }
      if (i === 0) firstStartPt = frontPts[0];
      if (i === turns - 1) lastEndPt = frontPts[frontPts.length - 1];

      parts.polylines.push({
        points: frontPts,
        closed: false,
        style: wireDash,
        strokeMult: wireStrokeMult,
        z: 30,
      });

      // Current arrow on middle front turn if requested
      if (item.currentArrow !== "none" && i === midTurn) {
        const m = frontPts[Math.floor(segs / 2)];
        const prev = frontPts[Math.floor(segs / 2) - 1];
        const next = frontPts[Math.floor(segs / 2) + 1];
        const fwdX = next.x - prev.x;
        const fwdY = next.y - prev.y;
        let flip = false;
        if (item.currentArrow === "up" && fwdY > 0) flip = true;
        if (item.currentArrow === "down" && fwdY < 0) flip = true;
        if (item.currentArrow === "left" && fwdX > 0) flip = true;
        if (item.currentArrow === "right" && fwdX < 0) flip = true;
        pushFilledArrowHead(parts, m.x, m.y, flip ? -fwdX : fwdX, flip ? -fwdY : fwdY, 7.2, 3.0);
        parts.polygons[parts.polygons.length - 1].z = 32;
      }

      // Back arc connecting turn i end (u0 + 0.5*pitch, +Rw) behind cylinder to turn i+1 start (u0 + pitch, -Rw)
      if (i < turns - 1) {
        const backPts = [];
        for (let k = 0; k <= segs; k++) {
          const t = k / segs;
          const phi = Math.PI / 2 + t * Math.PI;
          const u = u0 + pitch * 0.5 + t * (pitch * 0.5) - rxW * Math.cos(phi);
          const v = Rw * Math.sin(phi);
          backPts.push(tr(u, v));
        }
        parts.polylines.push({
          points: backPts,
          closed: false,
          style: wireDash,
          strokeMult: wireStrokeMult * 0.95,
          z: 10,
        });
      }
    }

    // Optional metalRing / plugTerminals if explicitly requested on default style too
    const Rf = num(item.flangeRadius, Math.round(R * 1.65));
    const uTop = item.flanges ? uEnd + num(item.flangeThickness, 6) : uEnd;
    const Rr = num(item.ringRadius, Math.round(R * 1.15));
    if (item.metalRing) {
      sol3dEmitMetalRing(parts, tr, uTop, num(item.ringHeight, 8), Rr, item.ringFill || "#CFCFCF", 44);
    }
    if (item.plugTerminals) {
      sol3dEmitPlugTerminals(parts, tr, uTop, Rf, Rr, item.metalRing === true, 50);
    }
  }

  // Optional clean terminals & continuous lead wires (ZERO dangling stubs)
  if (Array.isArray(item.terminals) && item.terminals.length && firstStartPt && lastEndPt) {
    const resolvedTerms = [];
    for (const t of item.terminals) {
      if (typeof t === "string") {
        const halfSpan = isVert ? Math.max(R, 18) : Math.max(L * 0.34, 24);
        const outDist = (item.flanges ? num(item.flangeRadius, R * 1.65) : Rw) + 22;
        if (t === "bottom") {
          if (isVert) {
            resolvedTerms.push(
              { x: item.x - 14, y: item.y + L / 2 + ext + 18 },
              { x: item.x + 14, y: item.y + L / 2 + ext + 18 }
            );
          } else {
            resolvedTerms.push(
              { x: item.x - halfSpan, y: item.y + outDist },
              { x: item.x + halfSpan, y: item.y + outDist }
            );
          }
        } else if (t === "top-right") {
          if (isVert) {
            resolvedTerms.push(
              { x: item.x + outDist, y: item.y - L * 0.25 },
              { x: item.x + outDist, y: item.y + L * 0.25 }
            );
          } else {
            resolvedTerms.push(
              { x: item.x + L * 0.22, y: item.y - outDist },
              { x: item.x + L * 0.45, y: item.y - outDist }
            );
          }
        } else if (t === "top") {
          resolvedTerms.push(
            { x: item.x - halfSpan, y: item.y - outDist },
            { x: item.x + halfSpan, y: item.y - outDist }
          );
        } else if (t === "right") {
          resolvedTerms.push(
            { x: item.x + outDist + (isVert ? 0 : L * 0.4), y: item.y - 14 },
            { x: item.x + outDist + (isVert ? 0 : L * 0.4), y: item.y + 14 }
          );
        } else if (t === "left") {
          resolvedTerms.push(
            { x: item.x - outDist - (isVert ? 0 : L * 0.4), y: item.y - 14 },
            { x: item.x - outDist - (isVert ? 0 : L * 0.4), y: item.y + 14 }
          );
        } else if (t === "bottom-left") {
          resolvedTerms.push(
            { x: item.x - outDist, y: item.y + L * 0.22 },
            { x: item.x - outDist, y: item.y + L * 0.42 }
          );
        } else if (t === "bottom-right") {
          resolvedTerms.push(
            { x: item.x + outDist, y: item.y + L * 0.22 },
            { x: item.x + outDist, y: item.y + L * 0.42 }
          );
        }
      } else if (t && typeof t === "object") {
        resolvedTerms.push(t);
      }
    }

    const anchors = [firstStartPt, lastEndPt];
    for (let ti = 0; ti < Math.min(2, resolvedTerms.length); ti++) {
      const term = resolvedTerms[ti];
      const anchor = anchors[ti];
      // Route clean L-bend lead wire from coil end to binding post
      const midPt = isVert
        ? { x: term.x, y: anchor.y }
        : { x: anchor.x, y: term.y };
      // Route terminal leads at z=10 (behind cylinder/flanges) so leads never cut across the front of the core
      parts.polylines.push({
        points: [anchor, midPt, { x: term.x, y: term.y }],
        closed: false,
        style: "solid",
        strokeMult: 1.0,
        z: 10,
      });
      parts.circles.push({
        cx: term.x,
        cy: term.y,
        r: 3.8,
        fill: "paper",
        strokeMult: 1.1,
        z: 48,
      });
      parts.circles.push({
        cx: term.x,
        cy: term.y,
        r: 1.4,
        fill: "ink",
        strokeMult: 0,
        z: 49,
      });
      if (term.label) {
        parts.texts.push({
          x: term.x,
          y: term.y + 12,
          text: term.label,
          size: 12,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
          z: 100,
        });
      }
    }
  }

  if (item.label) {
    const outerR = item.flanges ? num(item.flangeRadius, R * 1.65) : R * 1.12;
    const lp = isVert ? tr(0, outerR + 18) : tr(0, -(outerR + 16));
    parts.texts.push({
      x: lp.x,
      y: lp.y,
      text: item.label,
      size: 13,
      anchor: isVert ? "start" : "middle",
      baseline: "middle",
      italicIfPlain: false,
      z: 100,
    });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 3D Benchtop Laboratory Knife Switch (knifeSwitch)
// ---------------------------------------------------------------------------

export function normalizeKnifeSwitch(raw) {
  const ctx = "addKnifeSwitch";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const width = Math.max(24, num(raw.width != null ? raw.width : raw.w, 56));
  const baseHeight = Math.max(4, num(raw.baseHeight, 8));
  const closed = raw.closed === true;
  const openDeg = Math.max(5, Math.min(75, num(raw.openDeg, 22)));
  const flipX = raw.flipX === true;
  const sideRaw = String(raw.labelSide || "top").trim().toLowerCase();
  const labelSide =
    sideRaw === "top" || sideRaw === "above"
      ? "top"
      : sideRaw === "bottom" || sideRaw === "below"
        ? "bottom"
        : null;
  if (!labelSide) {
    throw new Error(`${ctx}: unknown labelSide "${raw.labelSide}". Allowed: top, bottom`);
  }
  const scale = Math.max(0.3, Math.min(4, num(raw.scale, 1)));
  const item = {
    kind: "knifeSwitch",
    x,
    y,
    width,
    baseHeight,
    closed,
    openDeg,
    flipX,
    labelSide,
    scale,
  };
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function knifeSwitchParts(item) {
  const parts = emptyParts();
  const s = Math.max(0.3, num(item.scale, 1));
  const w = num(item.width, 56) * s;
  const bh = num(item.baseHeight, 8) * s;
  const x = item.x;
  const y = item.y;
  const dir = item.flipX ? -1 : 1;
  const yBase = y - bh;

  // 1. Shaded rectangular insulating base resting at y
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  parts.polygons.push({
    points: [
      { x: x0, y: yBase },
      { x: x1, y: yBase },
      { x: x1, y },
      { x: x0, y },
    ],
    fill: "#DCDCDC",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.05,
    z: 10,
  });
  // Subtle upper bevel highlight & lower shadow on base
  parts.polygons.push({
    points: [
      { x: x0 + 0.8 * s, y: yBase + 0.6 * s },
      { x: x1 - 0.8 * s, y: yBase + 0.6 * s },
      { x: x1 - 0.8 * s, y: yBase + bh * 0.32 },
      { x: x0 + 0.8 * s, y: yBase + bh * 0.32 },
    ],
    fill: "#EDEDED",
    stroke: "none",
    z: 11,
  });
  parts.polygons.push({
    points: [
      { x: x0 + 0.8 * s, y: y - bh * 0.24 },
      { x: x1 - 0.8 * s, y: y - bh * 0.24 },
      { x: x1 - 0.8 * s, y: y - 0.5 * s },
      { x: x0 + 0.8 * s, y: y - 0.5 * s },
    ],
    fill: "#BFBFBF",
    stroke: "none",
    z: 11,
  });
  // Crisp outer base border
  parts.polylines.push({
    points: [
      { x: x0, y: yBase },
      { x: x1, y: yBase },
      { x: x1, y },
      { x: x0, y },
    ],
    closed: true,
    style: "solid",
    strokeMult: 1.05,
    z: 12,
  });

  // 2. Left metallic hinge block & right contact jaw positions
  const hx = x - dir * w * 0.30;
  const jx = x + dir * w * 0.30;
  const postL = x - dir * w * 0.41;
  const postR = x + dir * w * 0.41;
  const pivotY = yBase - 5.0 * s;

  // Small metallic binding posts on outer sides of hinge & jaw
  const postW = 3.2 * s;
  const postH = 4.2 * s;
  for (const px of [postL, postR]) {
    parts.polygons.push({
      points: [
        { x: px - postW / 2, y: yBase - postH },
        { x: px + postW / 2, y: yBase - postH },
        { x: px + postW / 2, y: yBase },
        { x: px - postW / 2, y: yBase },
      ],
      fill: "#C6C6C6",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.85,
      z: 14,
    });
    // Knurled top screw cap
    parts.polygons.push({
      points: [
        { x: px - postW * 0.72, y: yBase - postH - 2.0 * s },
        { x: px + postW * 0.72, y: yBase - postH - 2.0 * s },
        { x: px + postW * 0.72, y: yBase - postH },
        { x: px - postW * 0.72, y: yBase - postH },
      ],
      fill: "#E2E2E2",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.85,
      z: 15,
    });
  }

  // Back cheek of right contact jaw (behind blade)
  const jawW = 6.2 * s;
  const jawH = 8.4 * s;
  parts.polygons.push({
    points: [
      { x: jx - jawW / 2, y: yBase - jawH },
      { x: jx + jawW / 2, y: yBase - jawH },
      { x: jx + jawW / 2, y: yBase },
      { x: jx - jawW / 2, y: yBase },
    ],
    fill: "#B8B8B8",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.9,
    z: 14,
  });

  // 3. Pivoting conductive knife blade + dark insulated handle tip
  const rad = item.closed ? 0 : num(item.openDeg, 22) * DEG;
  const ux = dir * Math.cos(rad);
  const uy = -Math.sin(rad);
  // Perpendicular upward-ish normal for blade thickness
  const nx = -dir * Math.sin(rad);
  const ny = -Math.cos(rad);
  const bladeLen = Math.abs(jx - hx) + 4.5 * s;
  const handleLen = 8.5 * s;
  const halfThick = 1.85 * s;
  const handleHalf = 2.45 * s;

  const bEndX = hx + ux * bladeLen;
  const bEndY = pivotY + uy * bladeLen;
  const hEndX = hx + ux * (bladeLen + handleLen);
  const hEndY = pivotY + uy * (bladeLen + handleLen);

  // Conductive metallic blade bar
  parts.polygons.push({
    points: [
      { x: hx + nx * halfThick, y: pivotY + ny * halfThick },
      { x: bEndX + nx * halfThick, y: bEndY + ny * halfThick },
      { x: bEndX - nx * halfThick, y: bEndY - ny * halfThick },
      { x: hx - nx * halfThick, y: pivotY - ny * halfThick },
    ],
    fill: "#ECECEC",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: 18,
  });
  // Dark insulated handle tip at free end of blade
  parts.polygons.push({
    points: [
      { x: bEndX + nx * handleHalf, y: bEndY + ny * handleHalf },
      { x: hEndX + nx * (handleHalf * 0.92), y: hEndY + ny * (handleHalf * 0.92) },
      { x: hEndX - nx * (handleHalf * 0.92), y: hEndY - ny * (handleHalf * 0.92) },
      { x: bEndX - nx * handleHalf, y: bEndY - ny * handleHalf },
    ],
    fill: "#4A4A4A",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: 19,
  });

  // 4. Front cheek of left metallic hinge block + pivot pin (in front of blade pivot)
  const hingeW = 6.4 * s;
  const hingeH = 8.2 * s;
  parts.polygons.push({
    points: [
      { x: hx - hingeW / 2, y: yBase - hingeH },
      { x: hx + hingeW / 2, y: yBase - hingeH },
      { x: hx + hingeW / 2, y: yBase },
      { x: hx - hingeW / 2, y: yBase },
    ],
    fill: "#D4D4D4",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: 22,
  });
  parts.circles.push({
    cx: hx,
    cy: pivotY,
    r: 1.6 * s,
    fill: "ink",
    strokeMult: 0,
    z: 24,
  });

  // Front cheek of right contact jaw (slightly lower lip so blade seats crisply inside)
  parts.polygons.push({
    points: [
      { x: jx - jawW * 0.44, y: yBase - jawH * 0.72 },
      { x: jx + jawW * 0.44, y: yBase - jawH * 0.72 },
      { x: jx + jawW * 0.44, y: yBase },
      { x: jx - jawW * 0.44, y: yBase },
    ],
    fill: "#D8D8D8",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.9,
    z: 22,
  });

  // 5. Optional label cleanly positioned above or below
  if (item.label) {
    const highestY = Math.min(yBase - hingeH, hEndY - handleHalf);
    const ly = item.labelSide === "bottom" ? y + 14 * s : highestY - 11 * s;
    parts.texts.push({
      x,
      y: ly,
      text: item.label,
      size: 13.5 * Math.min(1.3, Math.max(0.85, s)),
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: true,
      z: 100,
    });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 3D Isometric Commutator / Slip-Ring Assembly (commutator3D)
// ---------------------------------------------------------------------------

export function normalizeCommutator3D(raw) {
  const ctx = "addCommutator3D";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const mRaw = String(raw.mode || "split").trim().toLowerCase();
  const mode = mRaw === "slip" || mRaw === "slipring" || mRaw === "slip-ring" ? "slip" : "split";
  const radius = Math.max(10, num(raw.radius != null ? raw.radius : raw.r, 22));
  const depth = Math.max(6, num(raw.depth, 16));
  const angle = num(raw.angle != null ? raw.angle : raw.deg != null ? raw.deg : raw.angleDeg, 0);
  const item = {
    kind: "commutator3D",
    mode,
    x,
    y,
    radius,
    depth,
    angle,
    showAxis: raw.showAxis !== false,
    showBrushes: raw.showBrushes !== false,
    showLeads: raw.showLeads !== false,
  };
  if (Array.isArray(raw.brushLabels) && raw.brushLabels.length >= 2) {
    item.brushLabels = [String(raw.brushLabels[0]), String(raw.brushLabels[1])];
  }
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

function comm3dDrawBrush(parts, bx, by, bw, bh, ex, ey, side, zBase) {
  // 3D isometric shaded carbon brush prism
  // side === -1 (left brush): right face touches rim at x = bx; side === +1 (right brush): left face touches rim at x = bx
  const x0 = side < 0 ? bx - bw : bx;
  const x1 = side < 0 ? bx : bx + bw;
  const y0 = by - bh / 2;
  const y1 = by + bh / 2;
  // Top face (extruded up-right by ex, ey)
  parts.polygons.push({
    points: [
      { x: x0, y: y0 },
      { x: x1, y: y0 },
      { x: x1 + ex, y: y0 + ey },
      { x: x0 + ex, y: y0 + ey },
    ],
    fill: "#CFCFCF",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.9,
    z: zBase,
  });
  // Right side face (visible from front-right)
  parts.polygons.push({
    points: [
      { x: x1, y: y0 },
      { x: x1 + ex, y: y0 + ey },
      { x: x1 + ex, y: y1 + ey },
      { x: x1, y: y1 },
    ],
    fill: "#969696",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.9,
    z: zBase,
  });
  // Front face
  parts.polygons.push({
    points: [
      { x: x0, y: y0 },
      { x: x1, y: y0 },
      { x: x1, y: y1 },
      { x: x0, y: y1 },
    ],
    fill: "#B4B4B4",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: zBase + 1,
  });
}

function comm3dEmitSectorRing(parts, cx, cy, rxOut, ryOut, rxIn, ryIn, ex, ey, a0, a1, zBase) {
  const steps = 16;
  const fOut = sampleEllipseArc(cx, cy, rxOut, ryOut, a0, a1, steps);
  const fIn = sampleEllipseArc(cx, cy, rxIn, ryIn, a0, a1, steps);
  const bOut = fOut.map((p) => ({ x: p.x + ex, y: p.y + ey }));
  const bIn = fIn.map((p) => ({ x: p.x + ex, y: p.y + ey }));

  // Determine whether this sector faces toward (+ex, +ey) (outer shell visible) or away (inner concave wall visible)
  const midA = (a0 + a1) / 2;
  const facingDot = Math.cos(midA) * ex + Math.sin(midA) * ey;

  if (facingDot <= 0) {
    // Inner curved concave wall visible through the hollow center
    parts.polygons.push({
      points: [...fIn, ...bIn.slice().reverse()],
      fill: "#C0C0C0",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
      z: zBase,
    });
  } else {
    // Outer curved convex cylindrical depth shell visible along receding rim
    parts.polygons.push({
      points: [...fOut, ...bOut.slice().reverse()],
      fill: "#D8D8D8",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.95,
      z: zBase + 4,
    });
  }

  // Two flat end-cap walls at split edges (a0 and a1) so double-walled 35° split is unmistakable
  for (const idx of [0, steps]) {
    parts.polygons.push({
      points: [fIn[idx], fOut[idx], bOut[idx], bIn[idx]],
      fill: "#C8C8C8",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
      z: zBase + 8,
    });
  }

  // Front annular face (light)
  parts.polygons.push({
    points: [...fOut, ...fIn.slice().reverse()],
    fill: "#F5F5F5",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.05,
    z: zBase + 12,
  });
}

function comm3dEmitFullSlipRing(parts, cx, cy, rxOut, ryOut, rxIn, ryIn, ex, ey, zBack, zFront) {
  // Back half outer shell & inner wall (drawn behind shaft / inner wire)
  const steps = 20;
  // Isometric tangent direction along (ex, ey): silhouette angle approx atan2(ey/ry, ex/rx) ± pi/2
  const tanAng = Math.atan2(ey / ryOut, ex / rxOut);
  const aTop = tanAng - Math.PI / 2;
  const aBot = tanAng + Math.PI / 2;

  // Inner curved wall (upper-left visible inside hole)
  const fInInner = sampleEllipseArc(cx, cy, rxIn, ryIn, aBot, aTop + Math.PI * 2, steps);
  const bInInner = fInInner.map((p) => ({ x: p.x + ex, y: p.y + ey }));
  parts.polygons.push({
    points: [...fInInner, ...bInInner.slice().reverse()],
    fill: "#BDBDBD",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.85,
    z: zBack,
  });

  // Outer cylindrical shell on the receding (+ex, +ey) side
  const fOutShell = sampleEllipseArc(cx, cy, rxOut, ryOut, aTop, aBot, steps);
  const bOutShell = fOutShell.map((p) => ({ x: p.x + ex, y: p.y + ey }));
  parts.polygons.push({
    points: [...fOutShell, ...bOutShell.slice().reverse()],
    fill: "#D8D8D8",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: zBack + 1,
  });

  // Hollow front annular face split into 2 seamless stroke-less half-annuli so center stays 100% open!
  const topOut = sampleEllipseArc(cx, cy, rxOut, ryOut, Math.PI, Math.PI * 2, steps);
  const topIn = sampleEllipseArc(cx, cy, rxIn, ryIn, Math.PI, Math.PI * 2, steps);
  parts.polygons.push({
    points: [...topOut, ...topIn.slice().reverse()],
    fill: "#F5F5F5",
    stroke: "none",
    z: zBack + 2,
  });
  const botOut = sampleEllipseArc(cx, cy, rxOut, ryOut, 0, Math.PI, steps);
  const botIn = sampleEllipseArc(cx, cy, rxIn, ryIn, 0, Math.PI, steps);
  parts.polygons.push({
    points: [...botOut, ...botIn.slice().reverse()],
    fill: "#F5F5F5",
    stroke: "none",
    z: zFront,
  });

  // Crisp closed front outer & inner rim strokes
  const fullOut = sampleEllipseArc(cx, cy, rxOut, ryOut, 0, Math.PI * 2, 32);
  const fullIn = sampleEllipseArc(cx, cy, rxIn, ryIn, 0, Math.PI * 2, 28);
  parts.polylines.push({ points: fullOut, closed: true, style: "solid", strokeMult: 1.05, z: zFront + 1 });
  parts.polylines.push({ points: fullIn, closed: true, style: "solid", strokeMult: 0.95, z: zFront + 1 });
}

export function commutator3DParts(item) {
  const parts = emptyParts();
  const { x, y } = item;
  const r = num(item.radius, 22);
  const depth = num(item.depth, 16);
  const rotRad = num(item.angle, 0) * DEG;

  const rxOut = r * 0.86;
  const ryOut = r;
  const rIn = r * 0.65;
  const rxIn = rIn * 0.86;
  const ryIn = rIn;
  const ux = 0.86;
  const uy = -0.44;
  const ex = depth * ux;
  const ey = depth * uy;

  if (item.mode === "split") {
    // 35° unmistakable split gaps at top & bottom (rotated by item.angle)
    const halfGap = 17.5 * DEG;
    const rightA0 = -Math.PI / 2 + halfGap + rotRad;
    const rightA1 = Math.PI / 2 - halfGap + rotRad;
    const leftA0 = Math.PI / 2 + halfGap + rotRad;
    const leftA1 = (Math.PI * 3) / 2 - halfGap + rotRad;

    // Dashed rotation axis behind commutator
    if (item.showAxis) {
      parts.lines.push({
        x1: x + ex * 2.1,
        y1: y + ey * 2.1,
        x2: x + ex * 0.3,
        y2: y + ey * 0.3,
        style: "dashed",
        strokeMult: 0.82,
        z: 4,
      });
    }

    // Back-left half and front-right half
    comm3dEmitSectorRing(parts, x, y, rxOut, ryOut, rxIn, ryIn, ex, ey, leftA0, leftA1, 10);
    comm3dEmitSectorRing(parts, x, y, rxOut, ryOut, rxIn, ryIn, ex, ey, rightA0, rightA1, 12);

    // Front dashed axis emerging from center
    if (item.showAxis) {
      parts.lines.push({
        x1: x,
        y1: y,
        x2: x - ex * 1.45,
        y2: y - ey * 1.45,
        style: "dashed",
        strokeMult: 0.82,
        z: 32,
      });
    }

    // Left & right 3D shaded carbon brushes pressing against outer rims
    if (item.showBrushes) {
      const bw = Math.max(8, r * 0.44);
      const bh = Math.max(12, r * 0.62);
      const bex = ex * 0.65;
      const bey = ey * 0.65;
      const lx = x - rxOut - 0.5;
      const rx = x + rxOut + 0.5;
      comm3dDrawBrush(parts, lx, y, bw, bh, bex, bey, -1, 35);
      comm3dDrawBrush(parts, rx, y, bw, bh, bex, bey, 1, 35);

      if (item.showLeads) {
        parts.polylines.push({
          points: [
            { x: lx - bw, y },
            { x: lx - bw - 14, y },
            { x: lx - bw - 14, y: y + r + 12 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1.0,
          z: 34,
        });
        parts.polylines.push({
          points: [
            { x: rx + bw + bex * 0.5, y: y + bey * 0.5 },
            { x: rx + bw + 14, y: y + bey * 0.5 },
            { x: rx + bw + 14, y: y + r + 12 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1.0,
          z: 34,
        });
      }

      if (Array.isArray(item.brushLabels) && item.brushLabels.length >= 2) {
        parts.texts.push({
          x: lx - bw - 6,
          y: y - bh / 2 - 8,
          text: item.brushLabels[0],
          size: 13,
          anchor: "end",
          baseline: "middle",
          italicIfPlain: true,
          z: 100,
        });
        parts.texts.push({
          x: rx + bw + bex + 6,
          y: y - bh / 2 + bey - 4,
          text: item.brushLabels[1],
          size: 13,
          anchor: "start",
          baseline: "middle",
          italicIfPlain: true,
          z: 100,
        });
      }
    }
  } else {
    // Slip-ring mode: two axially separated 3D shaded rings with proper shaft/wire occlusion
    const ringD = depth * 0.58;
    const rex = ringD * ux;
    const rey = ringD * uy;
    const sep = depth * 1.48;
    const c2x = x + sep * 0.5 * ux; // Back ring (Ring 2)
    const c2y = y + sep * 0.5 * uy;
    const c1x = x - sep * 0.5 * ux; // Front ring (Ring 1)
    const c1y = y - sep * 0.5 * uy;

    // Rear axis entering behind Ring 2
    if (item.showAxis) {
      parts.lines.push({
        x1: c2x + ux * (sep * 1.15),
        y1: c2y + uy * (sep * 1.15),
        x2: c2x + rex * 0.4,
        y2: c2y + rey * 0.4,
        style: "dashed",
        strokeMult: 0.82,
        z: 4,
      });
    }

    // Ring 2 (back): top/back z=10, front/bottom z=20
    comm3dEmitFullSlipRing(parts, c2x, c2y, rxOut, ryOut, rxIn, ryIn, rex, rey, 10, 20);

    // Vertical inner-rim coil contact to Ring 2 (upper inner rim going toward armature)
    parts.polylines.push({
      points: [
        { x: c2x + rxIn * 0.25, y: c2y - ryIn * 0.92 },
        { x: c2x + rxIn * 0.25, y: c2y - ryOut - 14 },
        { x: c2x + ux * (sep * 1.05), y: c2y - ryOut - 14 + uy * (sep * 0.9) },
      ],
      closed: false,
      style: "solid",
      strokeMult: 1.15,
      z: 14,
    });

    // Coil lead to Ring 1 passes cleanly THROUGH the hollow center of Ring 2 (z=16, behind Ring 2 lower rim z=20!)
    parts.polylines.push({
      points: [
        { x: c2x + ux * (sep * 1.05), y: c2y + uy * (sep * 0.9) - 2 },
        { x: c1x, y: c1y + ryIn * 0.15 },
        { x: c1x, y: c1y + ryIn * 0.95 },
      ],
      closed: false,
      style: "solid",
      strokeMult: 1.15,
      z: 16,
    });
    // Contact dot on Ring 1 inner bottom rim
    parts.circles.push({
      cx: c1x,
      cy: c1y + ryIn * 0.92,
      r: 2.2,
      fill: "ink",
      strokeMult: 0,
      z: 29,
    });
    // Contact dot on Ring 2 inner top rim
    parts.circles.push({
      cx: c2x + rxIn * 0.25,
      cy: c2y - ryIn * 0.92,
      r: 2.2,
      fill: "ink",
      strokeMult: 0,
      z: 15,
    });

    // Middle axis between Ring 2 and Ring 1
    if (item.showAxis) {
      parts.lines.push({
        x1: c2x,
        y1: c2y,
        x2: c1x + rex * 0.5,
        y2: c1y + rey * 0.5,
        style: "dashed",
        strokeMult: 0.82,
        z: 22,
      });
    }

    // Ring 1 (front): top/back z=25, front/bottom z=32
    comm3dEmitFullSlipRing(parts, c1x, c1y, rxOut, ryOut, rxIn, ryIn, rex, rey, 25, 32);

    // Front axis emerging from Ring 1
    if (item.showAxis) {
      parts.lines.push({
        x1: c1x,
        y1: c1y,
        x2: c1x - ux * (sep * 0.95),
        y2: c1y - uy * (sep * 0.95),
        style: "dashed",
        strokeMult: 0.82,
        z: 38,
      });
    }

    // Carbon brushes pressing against Ring 1 (left) and Ring 2 (right)
    if (item.showBrushes) {
      const bw = Math.max(8, r * 0.42);
      const bh = Math.max(11, r * 0.56);
      const bex = rex * 0.85;
      const bey = rey * 0.85;
      const lx = c1x - rxOut - 0.5;
      const rx = c2x + rxOut + 0.5;
      comm3dDrawBrush(parts, lx, c1y + 2, bw, bh, bex, bey, -1, 36);
      comm3dDrawBrush(parts, rx, c2y + 2, bw, bh, bex, bey, 1, 24);

      if (item.showLeads) {
        parts.polylines.push({
          points: [
            { x: lx - bw, y: c1y + 2 },
            { x: lx - bw - 12, y: c1y + 2 },
            { x: lx - bw - 12, y: c1y + r + 14 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1.0,
          z: 35,
        });
        parts.polylines.push({
          points: [
            { x: rx + bw + bex * 0.5, y: c2y + 2 + bey * 0.5 },
            { x: rx + bw + 12, y: c2y + 2 + bey * 0.5 },
            { x: rx + bw + 12, y: c1y + r + 14 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1.0,
          z: 23,
        });
      }

      if (Array.isArray(item.brushLabels) && item.brushLabels.length >= 2) {
        parts.texts.push({
          x: lx - bw - 5,
          y: c1y + 2 - bh / 2 - 6,
          text: item.brushLabels[0],
          size: 13,
          anchor: "end",
          baseline: "middle",
          italicIfPlain: true,
          z: 100,
        });
        parts.texts.push({
          x: rx + bw + bex + 6,
          y: c2y + 2 - bh / 2 + bey - 4,
          text: item.brushLabels[1],
          size: 13,
          anchor: "start",
          baseline: "middle",
          italicIfPlain: true,
          z: 100,
        });
      }
    }
  }

  if (item.label) {
    parts.texts.push({
      x,
      y: y + r + 24,
      text: item.label,
      size: 13,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
      z: 100,
    });
  }
  return parts;
}
