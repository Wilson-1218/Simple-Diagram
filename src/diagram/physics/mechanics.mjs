/**
 * HKDSE Physics Mechanics & Free-Body Diagram primitives:
 * - vector (force / velocity / acceleration arrows with math labels)
 * - surface (ground / wall / ceiling / inclined plane with 45° diagonal hatch)
 * - block (horizontal or tilted on incline, optional wheels for cart)
 * - pulley (wheel + axle + optional mount bracket)
 * - spring (zigzag or helical coils with lead stubs)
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
  resolveSideSign,
} from "./core.mjs";

export function normalizeVector(raw) {
  const ctx = "addVector";
  let x1;
  let y1;
  let x2;
  let y2;
  if (raw.x1 != null && raw.y1 != null && raw.x2 != null && raw.y2 != null) {
    x1 = reqNum(raw.x1, "x1", ctx);
    y1 = reqNum(raw.y1, "y1", ctx);
    x2 = reqNum(raw.x2, "x2", ctx);
    y2 = reqNum(raw.y2, "y2", ctx);
  } else if (raw.x != null && raw.y != null) {
    x1 = reqNum(raw.x, "x", ctx);
    y1 = reqNum(raw.y, "y", ctx);
    if (raw.dx != null || raw.dy != null) {
      x2 = x1 + num(raw.dx, 0);
      y2 = y1 + num(raw.dy, 0);
    } else {
      const length = reqNum(raw.length != null ? raw.length : 60, "length", ctx);
      if (!(length > 1e-6)) throw new Error(`${ctx}: length must be > 0`);
      const deg = num(raw.deg != null ? raw.deg : raw.angleDeg, 0);
      x2 = x1 + Math.cos(deg * DEG) * length;
      y2 = y1 + Math.sin(deg * DEG) * length;
    }
  } else {
    throw new Error(`${ctx}: provide (x1,y1,x2,y2) or (x,y,length,deg)`);
  }
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) {
    throw new Error(`${ctx}: vector length must be > 0`);
  }
  const item = {
    kind: "vector",
    x1,
    y1,
    x2,
    y2,
    style: cleanStyle(raw.style, "solid"),
    headStyle:
      raw.headStyle === "open" || raw.headStyle === "double" ? raw.headStyle : "filled",
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelPos === "mid" || raw.labelPos === "side" || raw.labelPos === "tip" || raw.labelPos === "start") {
    item.labelPos = raw.labelPos;
  }
  if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
  if (raw.labelOx != null && Number.isFinite(Number(raw.labelOx))) item.labelOx = Number(raw.labelOx);
  if (raw.labelOy != null && Number.isFinite(Number(raw.labelOy))) item.labelOy = Number(raw.labelOy);
  if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
  if (raw.headSize != null && Number.isFinite(Number(raw.headSize))) item.headSize = Number(raw.headSize);
  if (raw.rotateLabel === true) item.rotateLabel = true;
  return item;
}

export function vectorParts(item) {
  const parts = emptyParts();
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const headLen = num(item.headSize, 9);
  const headHalf = headLen * 0.4;

  if (item.headStyle === "open") {
    parts.lines.push({ x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2, style: item.style });
    pushOpenArrowHead(parts, item.x2, item.y2, ux, uy, headLen, headHalf * 1.1);
  } else if (item.headStyle === "double") {
    // Double arrowhead near tip (acceleration / velocity convention)
    const trim = Math.min(headLen * 0.7, len * 0.4);
    parts.lines.push({
      x1: item.x1,
      y1: item.y1,
      x2: item.x2 - ux * trim,
      y2: item.y2 - uy * trim,
      style: item.style,
    });
    pushFilledArrowHead(parts, item.x2, item.y2, ux, uy, headLen, headHalf);
    if (len > headLen * 2.2) {
      pushFilledArrowHead(parts, item.x2 - ux * (headLen * 0.85), item.y2 - uy * (headLen * 0.85), ux, uy, headLen, headHalf);
    }
  } else {
    const trim = Math.min(headLen * 0.72, len * 0.45);
    parts.lines.push({
      x1: item.x1,
      y1: item.y1,
      x2: item.x2 - ux * trim,
      y2: item.y2 - uy * trim,
      style: item.style,
    });
    pushFilledArrowHead(parts, item.x2, item.y2, ux, uy, headLen, headHalf);
  }

  if (item.label) {
    const pos = item.labelPos || "tip";
    let lx;
    let ly;
    if (pos === "mid" || pos === "side") {
      const sign = resolveSideSign(item.labelSide, ux, uy, -1);
      lx = (item.x1 + item.x2) / 2 + (-uy) * sign * 14;
      ly = (item.y1 + item.y2) / 2 + ux * sign * 14;
    } else if (pos === "start") {
      lx = item.x1 - ux * 14;
      ly = item.y1 - uy * 14;
    } else {
      // tip: extend past tip along arrow direction
      lx = item.x2 + ux * 14;
      ly = item.y2 + uy * 14;
    }
    if (item.labelOx != null) lx += item.labelOx;
    if (item.labelOy != null) ly += item.labelOy;
    let rotate = 0;
    if (item.rotateLabel) {
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg > 90) deg -= 180;
      if (deg < -90) deg += 180;
      rotate = deg;
    }
    parts.texts.push({
      x: lx,
      y: ly,
      text: item.label,
      size: num(item.labelSize, 14),
      anchor: "middle",
      baseline: "middle",
      rotate,
      italicIfPlain: true,
    });
  }
  return parts;
}

export function normalizeSurface(raw) {
  const ctx = "addSurface";
  const ep = normalizeEndpoints(raw, ctx, 180);
  const item = {
    kind: "surface",
    x1: ep.x1,
    y1: ep.y1,
    x2: ep.x2,
    y2: ep.y2,
    hatchSide: raw.hatchSide != null ? raw.hatchSide : "below",
    hatchSpacing: Math.max(3, num(raw.hatchSpacing, 8)),
    hatchLen: Math.max(2, num(raw.hatchLen, 7)),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
  if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
  return item;
}

export function surfaceParts(item) {
  const parts = emptyParts();
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  parts.lines.push({ x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2, style: "solid", strokeMult: 1.15 });

  const sign = resolveSideSign(item.hatchSide, ux, uy, 1);
  const nx = -uy * sign;
  const ny = ux * sign;
  const spacing = num(item.hatchSpacing, 8);
  const hLen = num(item.hatchLen, 7);
  // 45° slanted ticks into the solid backing
  const hx = (nx - ux) * 0.7071 * hLen;
  const hy = (ny - uy) * 0.7071 * hLen;
  for (let d = spacing * 0.6; d <= len - 1; d += spacing) {
    const px = item.x1 + ux * d;
    const py = item.y1 + uy * d;
    parts.lines.push({
      x1: px,
      y1: py,
      x2: px + hx,
      y2: py + hy,
      style: "solid",
      strokeMult: 0.72,
    });
  }
  if (item.label) {
    const lSign = resolveSideSign(item.labelSide, ux, uy, sign);
    const lOff = lSign === sign ? hLen + 12 : 14;
    parts.texts.push({
      x: (item.x1 + item.x2) / 2 + (-uy) * lSign * lOff,
      y: (item.y1 + item.y2) / 2 + ux * lSign * lOff,
      text: item.label,
      size: num(item.labelSize, 13),
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
    });
  }
  return parts;
}

export function normalizeBlock(raw) {
  const ctx = "addBlock";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const w = Math.max(4, num(raw.w != null ? raw.w : raw.width, 48));
  const h = Math.max(4, num(raw.h != null ? raw.h : raw.height, 32));
  const item = {
    kind: "block",
    x,
    y,
    w,
    h,
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    anchor: raw.anchor === "bottom" ? "bottom" : "center",
    fill: raw.fill === "gray" || raw.fill === "none" ? raw.fill : "paper",
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
  if (raw.rotateLabel === false) item.rotateLabel = false;
  if (raw.wheels === true) item.wheels = true;
  if (raw.style != null) item.style = cleanStyle(raw.style, "solid");
  return item;
}

export function blockParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = item.w / 2;
  const hh = item.h / 2;
  const cyOff = item.anchor === "bottom" ? -hh : 0;
  const tr = frameTransform(item.x, item.y, cos, sin);

  const corners = [
    tr(-hw, cyOff - hh),
    tr(hw, cyOff - hh),
    tr(hw, cyOff + hh),
    tr(-hw, cyOff + hh),
  ];
  parts.polygons.push({
    points: corners,
    fill: item.fill || "paper",
    stroke: "ink",
    style: item.style || "solid",
  });

  if (item.wheels) {
    const wr = Math.min(8, Math.max(4.5, item.h * 0.28));
    const wx = hw * 0.58;
    const wy = cyOff + hh + wr;
    const wl = tr(-wx, wy);
    const wrp = tr(wx, wy);
    parts.circles.push({ cx: wl.x, cy: wl.y, r: wr, fill: "paper", strokeMult: 1 });
    parts.circles.push({ cx: wrp.x, cy: wrp.y, r: wr, fill: "paper", strokeMult: 1 });
  }

  if (item.label) {
    const c = tr(0, cyOff);
    let rot = item.rotateLabel === false ? 0 : num(item.deg, 0);
    if (rot > 90) rot -= 180;
    if (rot < -90) rot += 180;
    parts.texts.push({
      x: c.x,
      y: c.y,
      text: item.label,
      size: num(item.labelSize, 13),
      anchor: "middle",
      baseline: "middle",
      rotate: rot,
      italicIfPlain: false,
    });
  }
  return parts;
}

export function normalizePulley(raw) {
  const ctx = "addPulley";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const r = Math.max(4, num(raw.r != null ? raw.r : raw.radius, 16));
  const item = { kind: "pulley", x, y, r };
  copyPhysicsMeta(item, raw);
  if (raw.mountDeg != null && Number.isFinite(Number(raw.mountDeg))) {
    item.mountDeg = Number(raw.mountDeg);
    item.mountLen = Math.max(r + 4, num(raw.mountLen, r * 1.9));
  }
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function pulleyParts(item) {
  const parts = emptyParts();
  const { x, y, r } = item;
  if (item.mountDeg != null) {
    const rad = item.mountDeg * DEG;
    const mLen = num(item.mountLen, r * 1.9);
    const mx = x + Math.cos(rad) * mLen;
    const my = y + Math.sin(rad) * mLen;
    parts.lines.push({ x1: x, y1: y, x2: mx, y2: my, style: "solid", strokeMult: 1.3 });
  }
  parts.circles.push({ cx: x, cy: y, r, fill: "paper", strokeMult: 1 });
  parts.circles.push({ cx: x, cy: y, r: Math.max(2, r * 0.16), fill: "ink", strokeMult: 0 });
  if (item.label) {
    parts.texts.push({
      x,
      y: y - r - 12,
      text: item.label,
      size: 13,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: true,
    });
  }
  return parts;
}

export function normalizeSpring(raw) {
  const ctx = "addSpring";
  const ep = normalizeEndpoints(raw, ctx, 96);
  const item = {
    kind: "spring",
    x1: ep.x1,
    y1: ep.y1,
    x2: ep.x2,
    y2: ep.y2,
    coils: Math.max(2, Math.min(20, Math.round(num(raw.coils, 7)))),
    amplitude: Math.max(2, num(raw.amplitude, 8)),
    lead: Math.max(0, num(raw.lead, 12)),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
  return item;
}

export function springParts(item) {
  const parts = emptyParts();
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tr = frameTransform(item.x1, item.y1, ux, uy);
  const lead = Math.min(item.lead, len * 0.25);
  const bodyLen = len - 2 * lead;
  const coils = item.coils || 7;
  const amp = item.amplitude || 8;
  const pts = [tr(0, 0), tr(lead, 0)];
  const peaks = coils * 2;
  for (let i = 0; i < peaks; i++) {
    const u = lead + ((i + 0.5) / peaks) * bodyLen;
    const v = (i % 2 === 0 ? -1 : 1) * amp;
    pts.push(tr(u, v));
  }
  pts.push(tr(len - lead, 0), tr(len, 0));
  parts.polylines.push({ points: pts, closed: false, style: "solid" });
  if (item.label) {
    const sign = resolveSideSign(item.labelSide, ux, uy, -1);
    const lp = tr(len / 2, sign * (amp + 13));
    parts.texts.push({
      x: lp.x,
      y: lp.y,
      text: item.label,
      size: 14,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: true,
    });
  }
  return parts;
}
