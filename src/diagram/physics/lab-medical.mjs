/**
 * HKDSE Physics P1 Laboratory Apparatus, Thermal, Medical & Astronomy primitives:
 * - pivot (fulcrum triangle or wall/pin hinge)
 * - springBalance (Newton meter with pointer & hook)
 * - ruler (metre rule / graduated scale)
 * - retortStand (lab stand + bosshead + clamp)
 * - hollowArrow (block outline motion/beam/flow arrow)
 * - thermometer (bulb-stem liquid thermometer, straight or 90° bent)
 * - beaker (open glass beaker with optional liquid & meniscus)
 * - pistonCylinder (trapped gas cylinder + hatched piston + rod)
 * - serpentineCoil (immersion heater / cooling serpentine tube)
 * - eyeCrossSection (Medical Physics eyeball cross-section: cornea, lens, retina)
 * - ultrasoundProbe (Medical Physics transducer + gel + tissue layers)
 * - celestial (Astronomy sun with rays, star, or ringed planet)
 */

import {
  DEG,
  cleanColor,
  cleanStr,
  copyPhysicsMeta,
  emptyParts,
  frameTransform,
  normalizeEndpoints,
  num,
  pushOpenArrowHead,
  reqNum,
  resolveSideSign,
  sampleCubicBezier,
  sampleEllipseArc,
} from "./core.mjs";

// ---------------------------------------------------------------------------
// 1. Pivot (Fulcrum / Hinge)
// ---------------------------------------------------------------------------

export function normalizePivot(raw) {
  const ctx = "addPivot";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const sRaw = String(raw.style || raw.variant || "fulcrum").trim().toLowerCase();
  const style = sRaw === "hinge" || sRaw === "pin" ? "hinge" : "fulcrum";
  const size = Math.max(8, num(raw.size, 18));
  const deg = num(raw.deg != null ? raw.deg : raw.angleDeg, 0);
  const item = {
    kind: "pivot",
    style,
    x,
    y,
    size,
    deg,
    showBase: raw.showBase !== false,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  if (raw.labelSide != null) item.labelSide = raw.labelSide;
  return copyPhysicsMeta(item, raw);
}

export function pivotParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const sz = num(item.size, 18);
  const hw = sz * 0.62;

  if (item.style === "hinge") {
    // Wall bracket + pin circle at (0, 0)
    const r = Math.max(3, sz * 0.24);
    const armL = sz * 0.85;
    parts.polylines.push({
      points: [toW(-armL, -r * 1.15), toW(0, -r * 1.15)],
      closed: false,
      style: "solid",
      strokeMult: 1,
    });
    parts.polylines.push({
      points: [toW(-armL, r * 1.15), toW(0, r * 1.15)],
      closed: false,
      style: "solid",
      strokeMult: 1,
    });
    if (item.showBase !== false) {
      const bH = sz * 0.9;
      const b0 = toW(-armL, -bH);
      const b1 = toW(-armL, bH);
      parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid", strokeMult: 1.05 });
      for (let v = -bH + 3; v <= bH - 1; v += 6) {
        const h0 = toW(-armL, v);
        const h1 = toW(-armL - 5, v + 5);
        parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 0.75 });
      }
    }
    const c = toW(0, 0);
    parts.circles.push({ cx: c.x, cy: c.y, r: r * 1.15, fill: "paper", strokeMult: 1 });
    parts.circles.push({ cx: c.x, cy: c.y, r: Math.max(1.6, r * 0.48), fill: "ink", strokeMult: 0.8 });
  } else {
    // Fulcrum triangle with apex at (0, 0) and base at v = +sz
    parts.polygons.push({
      points: [toW(0, 0), toW(-hw, sz), toW(hw, sz)],
      fill: "paper",
      stroke: "ink",
      strokeMult: 1.05,
    });
    if (item.showBase !== false) {
      const bw = hw * 1.5;
      const b0 = toW(-bw, sz);
      const b1 = toW(bw, sz);
      parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid", strokeMult: 1.05 });
      for (let u = -bw + 3; u <= bw - 1; u += 6) {
        const h0 = toW(u, sz);
        const h1 = toW(u - 5, sz + 5);
        parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 0.75 });
      }
    }
  }

  if (item.label) {
    const lp = item.style === "hinge" ? toW(0, sz * 0.95) : toW(0, sz + 15);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: true });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 2. Spring Balance (Newton Meter)
// ---------------------------------------------------------------------------

export function normalizeSpringBalance(raw) {
  const ctx = "addSpringBalance";
  const ep = normalizeEndpoints(
    raw.x != null && raw.y != null && raw.x1 == null && raw.deg == null && raw.angleDeg == null
      ? { ...raw, deg: 90, length: num(raw.length, 84) }
      : raw,
    ctx,
    84
  );
  const reading = Math.min(1, Math.max(0, num(raw.reading, 0.5)));
  const width = Math.max(10, num(raw.width, 18));
  const item = {
    kind: "springBalance",
    x1: ep.x1,
    y1: ep.y1,
    x2: ep.x2,
    y2: ep.y2,
    reading,
    width,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  if (raw.labelSide != null) item.labelSide = raw.labelSide;
  return copyPhysicsMeta(item, raw);
}

export function springBalanceParts(item) {
  const parts = emptyParts();
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const toW = frameTransform(item.x1, item.y1, ux, uy);
  const hw = num(item.width, 18) / 2;

  // Hanging ring at u = 0..ringR*2
  const ringR = Math.min(5.5, hw * 0.62);
  const ringC = toW(ringR, 0);
  parts.circles.push({ cx: ringC.x, cy: ringC.y, r: ringR, fill: "none", strokeMult: 1 });

  // Housing body
  const body0 = ringR * 2 + 2;
  const body1 = Math.max(body0 + 24, L - 18);
  const bodyLen = body1 - body0;
  parts.polygons.push({
    points: [toW(body0, -hw), toW(body1, -hw), toW(body1, hw), toW(body0, hw)],
    fill: "paper",
    stroke: "ink",
    strokeMult: 1.05,
  });

  // Scale slot & ticks
  const slot0 = body0 + bodyLen * 0.14;
  const slot1 = body1 - bodyLen * 0.14;
  const sA = toW(slot0, 0);
  const sB = toW(slot1, 0);
  parts.lines.push({ x1: sA.x, y1: sA.y, x2: sB.x, y2: sB.y, style: "solid", strokeMult: 0.7 });
  const nTicks = 6;
  for (let i = 0; i <= nTicks; i++) {
    const u = slot0 + ((slot1 - slot0) * i) / nTicks;
    const tL = i % 2 === 0 ? hw * 0.68 : hw * 0.42;
    const a = toW(u, -tL);
    const b = toW(u, tL);
    parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.7 });
  }

  // Pointer bar at reading
  const pU = slot0 + (slot1 - slot0) * num(item.reading, 0.5);
  const p0 = toW(pU, -hw * 0.85);
  const p1 = toW(pU, hw * 0.85);
  parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 1.7 });

  // Lower rod + hook to u = L
  const rod0 = toW(body1, 0);
  const hookStart = Math.max(body1 + 2, L - 9);
  const rod1 = toW(hookStart, 0);
  parts.lines.push({ x1: rod0.x, y1: rod0.y, x2: rod1.x, y2: rod1.y, style: "solid", strokeMult: 1 });
  const hR = Math.min(4.5, (L - hookStart) * 0.55);
  const hc = toW(L - hR, 0);
  const baseAng = Math.atan2(uy, ux);
  parts.arcs.push({
    cx: hc.x,
    cy: hc.y,
    r: hR,
    a0: baseAng - Math.PI * 0.5,
    a1: baseAng + Math.PI * 0.85,
    ccw: false,
    strokeMult: 1,
  });

  if (item.label) {
    const side = resolveSideSign(item.labelSide, ux, uy, -1);
    const lp = toW((body0 + body1) / 2, side * (hw + 14));
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 3. Ruler (Graduated Scale / Metre Rule)
// ---------------------------------------------------------------------------

export function normalizeRuler(raw) {
  const ctx = "addRuler";
  const ep = normalizeEndpoints(raw, ctx, 160);
  const item = {
    kind: "ruler",
    x1: ep.x1,
    y1: ep.y1,
    x2: ep.x2,
    y2: ep.y2,
    width: Math.max(10, num(raw.width, 18)),
    ticks: Math.max(1, Math.min(40, Math.round(num(raw.ticks, 5)))),
    minorTicks: Math.max(0, Math.min(10, Math.round(num(raw.minorTicks, 5)))),
    startVal: num(raw.startVal, 0),
    step: num(raw.step, 1),
    showNumbers: raw.showNumbers !== false,
  };
  const unit = cleanStr(raw.unit);
  if (unit) item.unit = unit;
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function rulerParts(item) {
  const parts = emptyParts();
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const toW = frameTransform(item.x1, item.y1, ux, uy);
  const w = num(item.width, 18);

  // Ruler rectangle: graduated edge along v = 0, body extending to v = +w
  parts.polygons.push({
    points: [toW(0, 0), toW(L, 0), toW(L, w), toW(0, w)],
    fill: "paper",
    stroke: "ink",
    strokeMult: 1,
  });

  const pad = Math.min(10, L * 0.06);
  const span = Math.max(1, L - 2 * pad);
  const majorN = Math.max(1, item.ticks || 5);
  const minorN = Math.max(0, item.minorTicks || 0);
  const majLen = w * 0.42;
  const medLen = w * 0.30;
  const minLen = w * 0.20;

  for (let i = 0; i <= majorN; i++) {
    const u = pad + (span * i) / majorN;
    const a = toW(u, 0);
    const b = toW(u, majLen);
    parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.9 });
    if (item.showNumbers !== false) {
      const val = Math.round((item.startVal + i * item.step) * 1e6) / 1e6;
      const txt = i === majorN && item.unit ? `${val} ${item.unit}` : String(val);
      const tp = toW(u, w * 0.72);
      parts.texts.push({ x: tp.x, y: tp.y, text: txt, size: 10, anchor: "middle", italic: false });
    }
    if (i < majorN && minorN >= 2) {
      for (let m = 1; m < minorN; m++) {
        const um = u + (span / majorN) * (m / minorN);
        const tLen = minorN % 2 === 0 && m === minorN / 2 ? medLen : minLen;
        const ma = toW(um, 0);
        const mb = toW(um, tLen);
        parts.lines.push({ x1: ma.x, y1: ma.y, x2: mb.x, y2: mb.y, style: "solid", strokeMult: 0.65 });
      }
    }
  }

  if (item.label) {
    const lp = toW(L / 2, w + 14);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 4. Retort Stand (Base + Rod + Bosshead + Clamp)
// ---------------------------------------------------------------------------

export function normalizeRetortStand(raw) {
  const ctx = "addRetortStand";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const side = String(raw.clampSide || "right").trim().toLowerCase() === "left" ? "left" : "right";
  const item = {
    kind: "retortStand",
    x,
    y,
    height: Math.max(40, num(raw.height, 140)),
    baseWidth: Math.max(24, num(raw.baseWidth, 64)),
    clampY: Math.min(0.95, Math.max(0.15, num(raw.clampY, 0.72))),
    clampLen: Math.max(12, num(raw.clampLen, 44)),
    clampSide: side,
    showClamp: raw.showClamp !== false,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function retortStandParts(item) {
  const parts = emptyParts();
  const x = item.x;
  const y = item.y;
  const H = num(item.height, 140);
  const bw = num(item.baseWidth, 64);
  const dir = item.clampSide === "left" ? -1 : 1;
  const baseH = 7;

  // Heavy base plate (extends toward clampSide so stand balances)
  const bL = dir > 0 ? x - bw * 0.28 : x - bw * 0.72;
  const bR = bL + bw;
  parts.polygons.push({
    points: [
      { x: bL, y: y - baseH },
      { x: bR, y: y - baseH },
      { x: bR, y },
      { x: bL, y },
    ],
    fill: "ink",
    stroke: "ink",
    strokeMult: 1,
  });

  // Vertical rod
  const rodW = 3.6;
  parts.polygons.push({
    points: [
      { x: x - rodW / 2, y: y - H },
      { x: x + rodW / 2, y: y - H },
      { x: x + rodW / 2, y: y - baseH },
      { x: x - rodW / 2, y: y - baseH },
    ],
    fill: "paper",
    stroke: "ink",
    strokeMult: 1,
  });

  if (item.showClamp !== false) {
    const cy = y - baseH - (H - baseH) * num(item.clampY, 0.72);
    const cLen = num(item.clampLen, 44);
    // Bosshead block
    parts.polygons.push({
      points: [
        { x: x - 5, y: cy - 5 },
        { x: x + 5, y: cy - 5 },
        { x: x + 5, y: cy + 5 },
        { x: x - 5, y: cy + 5 },
      ],
      fill: "paper",
      stroke: "ink",
      strokeMult: 1,
    });
    // Clamp arm
    const tipX = x + dir * cLen;
    parts.lines.push({ x1: x + dir * 5, y1: cy, x2: tipX - dir * 8, y2: cy, style: "solid", strokeMult: 1.25 });
    // Clamp jaws
    parts.polylines.push({
      points: [
        { x: tipX - dir * 8, y: cy },
        { x: tipX - dir * 2, y: cy - 6 },
        { x: tipX + dir * 4, y: cy - 4 },
      ],
      closed: false,
      style: "solid",
      strokeMult: 1,
    });
    parts.polylines.push({
      points: [
        { x: tipX - dir * 8, y: cy },
        { x: tipX - dir * 2, y: cy + 6 },
        { x: tipX + dir * 4, y: cy + 4 },
      ],
      closed: false,
      style: "solid",
      strokeMult: 1,
    });
  }

  if (item.label) {
    parts.texts.push({ x: (bL + bR) / 2, y: y + 14, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 5. Hollow Arrow (Block Outline Arrow for Motion / Light / Heat Flow)
// ---------------------------------------------------------------------------

export function normalizeHollowArrow(raw) {
  const ctx = "addHollowArrow";
  const ep = normalizeEndpoints(raw, ctx, 46);
  const fRaw = String(raw.fill || "paper").trim().toLowerCase();
  const fill = fRaw === "ink" || fRaw === "black" ? "ink" : fRaw === "gray" || fRaw === "grey" ? "gray" : "paper";
  const item = {
    kind: "hollowArrow",
    x1: ep.x1,
    y1: ep.y1,
    x2: ep.x2,
    y2: ep.y2,
    shaftWidth: Math.max(3, num(raw.shaftWidth, 7)),
    headWidth: Math.max(8, num(raw.headWidth, 16)),
    headLen: Math.max(6, num(raw.headLen, 14)),
    fill,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  if (raw.labelSide != null) item.labelSide = raw.labelSide;
  return copyPhysicsMeta(item, raw);
}

export function hollowArrowParts(item) {
  const parts = emptyParts();
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const toW = frameTransform(item.x1, item.y1, ux, uy);
  const sw = num(item.shaftWidth, 7) / 2;
  const hw = num(item.headWidth, 16) / 2;
  const hl = Math.min(L * 0.65, num(item.headLen, 14));
  const neck = Math.max(0, L - hl);

  parts.polygons.push({
    points: [
      toW(0, -sw),
      toW(neck, -sw),
      toW(neck, -hw),
      toW(L, 0),
      toW(neck, hw),
      toW(neck, sw),
      toW(0, sw),
    ],
    fill: item.fill || "paper",
    stroke: "ink",
    strokeMult: 1.05,
  });

  if (item.label) {
    const side = resolveSideSign(item.labelSide, ux, uy, -1);
    const lp = toW(L * 0.45, side * (hw + 11));
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 6. Thermometer (Straight or 90° Bent)
// ---------------------------------------------------------------------------

export function normalizeThermometer(raw) {
  const ctx = "addThermometer";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const item = {
    kind: "thermometer",
    x,
    y,
    length: Math.max(36, num(raw.length, 96)),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, -90),
    bulbR: Math.max(4, num(raw.bulbR, 7)),
    stemWidth: Math.max(4, num(raw.stemWidth, 6)),
    level: Math.min(0.92, Math.max(0.05, num(raw.level, 0.55))),
    ticks: Math.max(0, Math.min(20, Math.round(num(raw.ticks, 6)))),
    bent: raw.bent === true,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function thermometerParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, -90) * DEG;
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const L = num(item.length, 96);
  const r = num(item.bulbR, 7);
  const hw = num(item.stemWidth, 6) / 2;
  const lvl = num(item.level, 0.55);

  if (item.bent) {
    // 90° bent thermometer: short stem along +u then turns perpendicular along -v
    const bendU = L * 0.34;
    const armV = L * 0.66;
    parts.polygons.push({
      points: [
        toW(r * 0.7, -hw),
        toW(bendU - hw, -hw),
        toW(bendU - hw, -armV),
        toW(bendU + hw, -armV),
        toW(bendU + hw, hw),
        toW(r * 0.7, hw),
      ],
      fill: "paper",
      stroke: "ink",
      strokeMult: 1,
    });
    // Liquid column
    const p0 = toW(0, 0);
    const p1 = toW(bendU, 0);
    const p2 = toW(bendU, -armV * lvl);
    parts.polylines.push({ points: [p0, p1, p2], closed: false, style: "solid", strokeMult: 2 });
    for (let i = 1; i <= (item.ticks || 6); i++) {
      const v = -(armV * 0.15 + (armV * 0.75 * i) / (item.ticks || 6));
      const t0 = toW(bendU + hw, v);
      const t1 = toW(bendU + hw + 3.5, v);
      parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid", strokeMult: 0.7 });
    }
  } else {
    // Straight thermometer: bulb at (0,0), stem from r*0.7 to L
    parts.polygons.push({
      points: [toW(r * 0.65, -hw), toW(L, -hw), toW(L, hw), toW(r * 0.65, hw)],
      fill: "paper",
      stroke: "ink",
      strokeMult: 1,
    });
    // Rounded top cap
    const topC = toW(L, 0);
    parts.arcs.push({ cx: topC.x, cy: topC.y, r: hw, a0: rad - Math.PI / 2, a1: rad + Math.PI / 2, ccw: false, strokeMult: 1 });
    // Liquid thread
    const colEnd = r + (L - r - 6) * lvl;
    const l0 = toW(0, 0);
    const l1 = toW(colEnd, 0);
    parts.lines.push({ x1: l0.x, y1: l0.y, x2: l1.x, y2: l1.y, style: "solid", strokeMult: 2.1 });
    // Graduation ticks
    const nt = item.ticks || 0;
    for (let i = 1; i <= nt; i++) {
      const u = r + 8 + ((L - r - 16) * i) / Math.max(1, nt);
      const t0 = toW(u, hw);
      const t1 = toW(u, hw + 3.5);
      parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid", strokeMult: 0.7 });
    }
  }

  // Filled bulb
  parts.circles.push({ cx: item.x, cy: item.y, r, fill: "ink", strokeMult: 1 });

  if (item.label) {
    const lp = toW(L * 0.55, -(hw + 14));
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 7. Beaker (Open Glass Vessel + Optional Liquid)
// ---------------------------------------------------------------------------

export function normalizeBeaker(raw) {
  const ctx = "addBeaker";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const lf = String(raw.liquidFill || "water").trim().toLowerCase();
  const liquidFill = lf === "none" ? "none" : lf === "gray" || lf === "grey" ? "gray" : "water";
  const item = {
    kind: "beaker",
    x,
    y,
    width: Math.max(24, num(raw.width, 64)),
    height: Math.max(24, num(raw.height, 78)),
    liquidLevel: Math.min(0.95, Math.max(0, num(raw.liquidLevel, 0.6))),
    liquidFill,
    spout: raw.spout !== false,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  const liquidLabel = cleanStr(raw.liquidLabel);
  if (liquidLabel) item.liquidLabel = liquidLabel;
  return copyPhysicsMeta(item, raw);
}

export function beakerParts(item) {
  const parts = emptyParts();
  const hw = num(item.width, 64) / 2;
  const h = num(item.height, 78);
  const x0 = item.x - hw;
  const x1 = item.x + hw;
  const yTop = item.y - h;
  const yBot = item.y;

  // Liquid fill / water lines
  const lvl = num(item.liquidLevel, 0.6);
  if (lvl > 0.02 && item.liquidFill !== "none") {
    const yLiq = yBot - h * lvl;
    if (item.liquidFill === "gray") {
      parts.polygons.push({
        points: [
          { x: x0 + 1, y: yLiq },
          { x: x1 - 1, y: yLiq },
          { x: x1 - 1, y: yBot - 1 },
          { x: x0 + 1, y: yBot - 1 },
        ],
        fill: "gray",
        stroke: "none",
      });
    } else {
      // Staggered horizontal water-ripple dashes
      const rowGap = 7;
      const dashLen = Math.max(6, hw * 0.34);
      const colGap = dashLen * 1.85;
      let row = 0;
      for (let py = yLiq + 5; py < yBot - 3; py += rowGap) {
        const off = (row % 2) * (colGap * 0.5);
        for (let px = x0 + 3 + off; px < x1 - 4; px += colGap) {
          const ex = Math.min(x1 - 3, px + dashLen);
          if (ex - px > 2) {
            parts.lines.push({ x1: px, y1: py, x2: ex, y2: py, style: "solid", strokeMult: 0.65 });
          }
        }
        row++;
      }
    }
    // Meniscus surface line
    parts.lines.push({ x1: x0, y1: yLiq, x2: x1, y2: yLiq, style: "solid", strokeMult: 0.95 });
    if (item.liquidLabel) {
      parts.texts.push({ x: item.x, y: (yLiq + yBot) / 2, text: item.liquidLabel, size: 12, anchor: "middle", italic: false });
    }
  }

  // Open U-shaped beaker glass outline with optional pouring spout lip
  const pts = [];
  if (item.spout !== false) pts.push({ x: x0 - 4, y: yTop - 3 });
  pts.push({ x: x0, y: yTop }, { x: x0, y: yBot }, { x: x1, y: yBot }, { x: x1, y: yTop });
  if (item.spout !== false) pts.push({ x: x1 + 4, y: yTop - 3 });
  parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.2 });

  if (item.label) {
    parts.texts.push({ x: item.x, y: yBot + 15, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 8. Piston-Cylinder / Syringe
// ---------------------------------------------------------------------------

export function normalizePistonCylinder(raw) {
  const ctx = "addPistonCylinder";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const item = {
    kind: "pistonCylinder",
    x,
    y,
    width: Math.max(18, num(raw.width, 40)),
    height: Math.max(36, num(raw.height != null ? raw.height : raw.length, 88)),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    pistonPos: Math.min(0.85, Math.max(0.15, num(raw.pistonPos, 0.55))),
    showRod: raw.showRod !== false,
  };
  const gasLabel = cleanStr(raw.gasLabel);
  if (gasLabel) item.gasLabel = gasLabel;
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function pistonCylinderParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const hw = num(item.width, 40) / 2;
  const L = num(item.height, 88);
  const wall = 3.5;

  // Cylinder walls (closed at u = 0, open at u = L)
  parts.polylines.push({
    points: [toW(L, -hw), toW(0, -hw), toW(0, hw), toW(L, hw)],
    closed: false,
    style: "solid",
    strokeMult: 1.35,
  });
  // Outer wall lip accents
  parts.polylines.push({
    points: [toW(L, -hw - wall), toW(-wall, -hw - wall), toW(-wall, hw + wall), toW(L, hw + wall)],
    closed: false,
    style: "solid",
    strokeMult: 0.85,
  });
  const lipT0 = toW(L, -hw);
  const lipT1 = toW(L, -hw - wall);
  const lipB0 = toW(L, hw);
  const lipB1 = toW(L, hw + wall);
  parts.lines.push({ x1: lipT0.x, y1: lipT0.y, x2: lipT1.x, y2: lipT1.y, style: "solid", strokeMult: 1 });
  parts.lines.push({ x1: lipB0.x, y1: lipB0.y, x2: lipB1.x, y2: lipB1.y, style: "solid", strokeMult: 1 });

  // Piston head at u = pU..pU+pThick
  const pThick = Math.max(7, L * 0.11);
  const pU = L * num(item.pistonPos, 0.55);
  parts.polygons.push({
    points: [toW(pU, -hw + 0.5), toW(pU + pThick, -hw + 0.5), toW(pU + pThick, hw - 0.5), toW(pU, hw - 0.5)],
    fill: "gray",
    stroke: "ink",
    strokeMult: 1.05,
  });
  // Diagonal hatch strokes across piston head
  for (let v = -hw + 5; v <= hw - 4; v += 6) {
    const h0 = toW(pU + 1, v - 2);
    const h1 = toW(pU + pThick - 1, v + 3);
    parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 0.7 });
  }

  // Piston rod + handle
  if (item.showRod !== false) {
    const rodEnd = L + Math.max(18, L * 0.28);
    const rw = Math.max(2.2, hw * 0.14);
    parts.polygons.push({
      points: [toW(pU + pThick, -rw), toW(rodEnd, -rw), toW(rodEnd, rw), toW(pU + pThick, rw)],
      fill: "paper",
      stroke: "ink",
      strokeMult: 0.95,
    });
    const h0 = toW(rodEnd, -hw * 0.55);
    const h1 = toW(rodEnd, hw * 0.55);
    parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 1.7 });
  }

  if (item.gasLabel) {
    const gp = toW(pU * 0.5, 0);
    parts.texts.push({ x: gp.x, y: gp.y, text: item.gasLabel, size: 12, anchor: "middle", italic: false });
  }
  if (item.label) {
    const lp = toW(L * 0.5, hw + wall + 14);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 9. Serpentine Coil (Immersion Heater / Cooling Tube)
// ---------------------------------------------------------------------------

export function normalizeSerpentineCoil(raw) {
  const ctx = "addSerpentineCoil";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const rawVar = String(raw.variant || raw.style || "").trim().toLowerCase();
  const isDouble = rawVar === "doublewall" || rawVar === "double" || rawVar === "tube";
  const item = {
    kind: "serpentineCoil",
    x,
    y,
    width: Math.max(16, num(raw.width, 40)),
    height: Math.max(24, num(raw.height, 64)),
    loops: Math.max(2, Math.min(12, Math.round(num(raw.loops, 4)))),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    leads: raw.leads !== false,
  };
  if (isDouble) {
    item.variant = "doubleWall";
    item.tubeWidth = Math.max(2.5, num(raw.tubeWidth, 4.8));
  }
  const openSide = String(raw.openSide || "").trim().toLowerCase();
  if (openSide === "right" || raw.flipX === true) item.openSide = "right";
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function serpentineCoilParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const toWBase = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const flip = item.openSide === "right" ? -1 : 1;
  const toW = (u, v) => toWBase(u * flip, v);
  const hw = num(item.width, 40) / 2;
  const hh = num(item.height, 64) / 2;
  const loops = Math.max(2, item.loops || 4);
  const dy = (2 * hh) / loops;
  const r = Math.min(hw * 0.42, dy * 0.5);

  const pts = [];
  if (item.leads !== false) pts.push(toW(-hw, -hh - 14));
  pts.push(toW(-hw, -hh));
  for (let i = 0; i < loops; i++) {
    const y0 = -hh + i * dy;
    const y1 = y0 + dy;
    const goRight = i % 2 === 0;
    const xCorner = goRight ? hw - r : -hw + r;
    pts.push(toW(xCorner, y0));
    const cy = (y0 + y1) / 2;
    const segs = 14;
    for (let k = 1; k < segs; k++) {
      const t = k / segs;
      const ang = goRight ? -Math.PI / 2 + t * Math.PI : -Math.PI / 2 - t * Math.PI;
      pts.push(toW(xCorner + Math.cos(ang) * r, cy + Math.sin(ang) * (dy / 2)));
    }
    pts.push(toW(xCorner, y1));
  }
  const endX = loops % 2 === 1 ? -hw : hw;
  pts.push(toW(endX, hh));
  if (item.leads !== false) pts.push(toW(endX, hh + 14));

  if (item.variant === "doubleWall") {
    // True continuous stroke-stacked hollow pipe (butt outer cap + square inner lumen => zero seam at pipe joints!)
    const tw = num(item.tubeWidth, 4.8);
    parts.polylines.push({ points: pts, closed: false, style: "solid", stroke: "ink", linecap: "butt", strokeMult: Math.max(2.8, tw * 0.72), z: 1 });
    parts.polylines.push({ points: pts, closed: false, style: "solid", stroke: "#ffffff", linecap: "square", strokeMult: Math.max(1.5, tw * 0.42), z: 2 });
  } else {
    parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
  }
  if (item.label) {
    const lp = toW(0, hh + (item.leads !== false ? 26 : 16));
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false, z: 10 });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 10. Eye Cross-Section (Medical Physics Eyeball: Cornea, Lens, Retina)
// ---------------------------------------------------------------------------

export function normalizeEyeCrossSection(raw) {
  const ctx = "addEyeCrossSection";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const rawVar = String(raw.variant || raw.style || "").trim().toLowerCase();
  const isOrganic = rawVar === "organic" || rawVar === "anatomical";
  const item = {
    kind: "eyeCrossSection",
    x,
    y,
    r: Math.max(18, num(raw.r != null ? raw.r : raw.radius, 34)),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    showLens: raw.showLens !== false,
    showAxis: raw.showAxis !== false,
    showRetina: raw.showRetina !== false,
    showOpticNerve: raw.showOpticNerve !== false,
  };
  if (isOrganic) item.variant = "organic";
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function eyeCrossSectionParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const R = num(item.r, 34);

  if (item.variant === "organic") {
    // Authentic HKEAA anatomical eyeball cross-section (flat crisp exam ink, smooth C1 cornea, wide pupil, no blue gradient)
    const cSpan = 0.56;
    const uBase = -R * Math.cos(cSpan);
    const vMax = R * 0.96 * Math.sin(cSpan);
    const outerPts = [];
    // Smooth sclera arc from upper cornea clockwise around back to lower cornea
    const scleraArc = sampleEllipseArc(0, 0, R, R * 0.96, -Math.PI + cSpan, Math.PI - cSpan, 44);
    for (const p of scleraArc) outerPts.push(toW(p.x, p.y));
    // C1-smooth protruding cornea dome tangent-blended smoothly into the sclera limbus (zero kink!)
    const tLimbX = -R * Math.sin(cSpan) * 0.24;
    const tLimbY = -R * 0.96 * Math.cos(cSpan) * 0.24;
    const corneaDome = sampleCubicBezier(
      { x: uBase, y: vMax },
      { x: uBase + tLimbX, y: vMax + tLimbY },
      { x: uBase - R * 0.30, y: vMax * 0.38 },
      { x: uBase - R * 0.30, y: 0 },
      16
    );
    const corneaTop = sampleCubicBezier(
      { x: uBase - R * 0.30, y: 0 },
      { x: uBase - R * 0.30, y: -vMax * 0.38 },
      { x: uBase + tLimbX, y: -vMax - tLimbY },
      { x: uBase, y: -vMax },
      16
    );
    for (let i = 1; i < corneaDome.length; i++) outerPts.push(toW(corneaDome[i].x, corneaDome[i].y));
    for (let i = 1; i < corneaTop.length; i++) outerPts.push(toW(corneaTop[i].x, corneaTop[i].y));
    parts.polygons.push({ points: outerPts, fill: "paper", stroke: "ink", strokeMult: 1.35, z: 1 });

    // Inner retina lining curving smoothly around posterior wall
    if (item.showRetina !== false) {
      const innerArc = sampleEllipseArc(0, 0, R * 0.89, R * 0.85, -1.45, 1.45, 30).map((p) => toW(p.x, p.y));
      parts.polylines.push({ points: innerArc, closed: false, style: "solid", stroke: "#444444", strokeMult: 0.75, z: 2 });
    }
    // Crisp dark iris diaphragms with generous central pupil aperture (so rays pass cleanly through pupil!)
    const irisU = uBase + R * 0.08;
    const irisGap = vMax * 0.56;
    parts.polygons.push({
      points: [toW(irisU - R * 0.03, -vMax * 0.94), toW(irisU + R * 0.05, -vMax * 0.9), toW(irisU + R * 0.03, -irisGap), toW(irisU - R * 0.03, -irisGap)],
      fill: "#d4d4d4", stroke: "ink", strokeMult: 0.9, z: 3,
    });
    parts.polygons.push({
      points: [toW(irisU - R * 0.03, vMax * 0.94), toW(irisU + R * 0.05, vMax * 0.9), toW(irisU + R * 0.03, irisGap), toW(irisU - R * 0.03, irisGap)],
      fill: "#d4d4d4", stroke: "ink", strokeMult: 0.9, z: 3,
    });
    // Crystalline biconvex lens (restrained HKEAA flat light gray, NO blue gradient!)
    if (item.showLens !== false) {
      const lensU = irisU + R * 0.19;
      const lensH = vMax * 0.84;
      const lensT = R * 0.15;
      const fCurve = sampleCubicBezier(
        { x: lensU, y: -lensH },
        { x: lensU - lensT * 1.35, y: -lensH * 0.45 },
        { x: lensU - lensT * 1.35, y: lensH * 0.45 },
        { x: lensU, y: lensH },
        16
      );
      const bCurve = sampleCubicBezier(
        { x: lensU, y: lensH },
        { x: lensU + lensT * 1.45, y: lensH * 0.45 },
        { x: lensU + lensT * 1.45, y: -lensH * 0.45 },
        { x: lensU, y: -lensH },
        16
      );
      const lensPts = [...fCurve, ...bCurve.slice(1)].map((p) => toW(p.x, p.y));
      parts.polygons.push({ points: lensPts, fill: "#efefef", stroke: "ink", strokeMult: 1.0, z: 4 });
    }
    if (item.showOpticNerve !== false) {
      const nTop = sampleCubicBezier({ x: R * 0.96, y: R * 0.04 }, { x: R * 1.12, y: R * 0.08 }, { x: R * 1.24, y: R * 0.11 }, { x: R * 1.38, y: R * 0.14 }, 12);
      const nBot = sampleCubicBezier({ x: R * 1.34, y: R * 0.34 }, { x: R * 1.20, y: R * 0.30 }, { x: R * 1.08, y: R * 0.27 }, { x: R * 0.91, y: R * 0.24 }, 12);
      parts.polygons.push({ points: [...nTop, ...nBot].map((p) => toW(p.x, p.y)), fill: "paper", stroke: "ink", strokeMult: 1.15, z: 0 });
    }
    if (item.showAxis !== false) {
      const a0 = toW(-R * 1.55, 0);
      const a1 = toW(R * 1.12, 0);
      parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "dashed", strokeMult: 0.72, z: 5 });
    }
    if (item.label) {
      const lp = toW(0, R + 16);
      parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false, z: 10 });
    }
    return parts;
  }

  // Main eyeball sclera arc (cornea faces -u by default so light enters from left)
  const corneaSpan = 0.42; // radians half-opening on left (-π)
  parts.arcs.push({
    cx: item.x,
    cy: item.y,
    r: R,
    a0: rad - Math.PI + corneaSpan,
    a1: rad + Math.PI - corneaSpan,
    ccw: false,
    strokeMult: 1.15,
  });

  // Cornea bulge curve on the left (-u side)
  const corneaPts = [];
  const steps = 16;
  const uBase = -R * Math.cos(corneaSpan);
  const vMax = R * Math.sin(corneaSpan);
  for (let i = 0; i <= steps; i++) {
    const t = -1 + (2 * i) / steps;
    const v = t * vMax;
    const bulge = Math.sqrt(Math.max(0, 1 - t * t)) * R * 0.28;
    corneaPts.push(toW(uBase - bulge, v));
  }
  parts.polylines.push({ points: corneaPts, closed: false, style: "solid", strokeMult: 1.1 });

  // Iris diaphragms (top & bottom)
  const irisU = uBase + R * 0.14;
  const irisGap = vMax * 0.46;
  const iT0 = toW(irisU, -vMax * 0.96);
  const iT1 = toW(irisU, -irisGap);
  const iB0 = toW(irisU, vMax * 0.96);
  const iB1 = toW(irisU, irisGap);
  parts.lines.push({ x1: iT0.x, y1: iT0.y, x2: iT1.x, y2: iT1.y, style: "solid", strokeMult: 1.3 });
  parts.lines.push({ x1: iB0.x, y1: iB0.y, x2: iB1.x, y2: iB1.y, style: "solid", strokeMult: 1.3 });

  // Crystalline biconvex lens
  if (item.showLens !== false) {
    const lensU = irisU + R * 0.18;
    const lensH = vMax * 0.85;
    const lensT = R * 0.14;
    const lensPts = [];
    for (let i = 0; i <= 12; i++) {
      const t = -1 + (2 * i) / 12;
      const v = t * lensH;
      lensPts.push(toW(lensU - Math.sqrt(Math.max(0, 1 - t * t)) * lensT, v));
    }
    for (let i = 12; i >= 0; i--) {
      const t = -1 + (2 * i) / 12;
      const v = t * lensH;
      lensPts.push(toW(lensU + Math.sqrt(Math.max(0, 1 - t * t)) * lensT, v));
    }
    parts.polygons.push({ points: lensPts, fill: "paper", stroke: "ink", strokeMult: 0.95 });
  }

  // Inner retina highlight arc on right (+u side)
  if (item.showRetina !== false) {
    parts.arcs.push({
      cx: item.x,
      cy: item.y,
      r: R * 0.9,
      a0: rad - 0.95,
      a1: rad + 0.95,
      ccw: false,
      strokeMult: 0.7,
    });
  }

  // Optic nerve stub on back-lower right
  if (item.showOpticNerve !== false) {
    const on0 = toW(R * 0.94, R * 0.24);
    const on1 = toW(R * 1.28, R * 0.34);
    const on2 = toW(R * 0.98, R * 0.04);
    const on3 = toW(R * 1.30, R * 0.14);
    parts.lines.push({ x1: on0.x, y1: on0.y, x2: on1.x, y2: on1.y, style: "solid", strokeMult: 1 });
    parts.lines.push({ x1: on2.x, y1: on2.y, x2: on3.x, y2: on3.y, style: "solid", strokeMult: 1 });
  }

  // Dashed optical axis
  if (item.showAxis !== false) {
    const a0 = toW(-R * 1.55, 0);
    const a1 = toW(R * 1.12, 0);
    parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "dashed", strokeMult: 0.75 });
  }

  if (item.label) {
    const lp = toW(0, R + 15);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 11. Ultrasound Probe + Gel + Layered Tissue (Medical Physics)
// ---------------------------------------------------------------------------

export function normalizeUltrasoundProbe(raw) {
  const ctx = "addUltrasoundProbe";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const layers = Array.isArray(raw.layers)
    ? raw.layers
        .filter((l) => l && typeof l === "object" && Number(l.thickness) > 0)
        .map((l) => ({
          thickness: Math.max(8, Number(l.thickness)),
          label: cleanStr(l.label),
          shaded: l.shaded === true,
        }))
    : [];
  const item = {
    kind: "ultrasoundProbe",
    x,
    y,
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 90),
    scale: Math.max(0.5, num(raw.scale, 1)),
    showGel: raw.showGel !== false,
    layerWidth: Math.max(40, num(raw.layerWidth, 110)),
    layers,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function ultrasoundProbeParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 90) * DEG;
  // +u is the scanning beam direction into tissue (deg=90 -> downward +y)
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const sc = num(item.scale, 1);

  // Transducer housing (extends along -u behind contact face u = 0)
  const faceW = 14 * sc;
  const bodyW = 9 * sc;
  const neckL = 12 * sc;
  const bodyL = 42 * sc;
  parts.polygons.push({
    points: [
      toW(0, -faceW),
      toW(0, faceW),
      toW(-neckL, bodyW),
      toW(-bodyL, bodyW),
      toW(-bodyL, -bodyW),
      toW(-neckL, -bodyW),
    ],
    fill: "paper",
    stroke: "ink",
    strokeMult: 1.15,
  });
  // Piezo crystal plate line near contact face
  const pz0 = toW(-3.5 * sc, -faceW * 0.88);
  const pz1 = toW(-3.5 * sc, faceW * 0.88);
  parts.lines.push({ x1: pz0.x, y1: pz0.y, x2: pz1.x, y2: pz1.y, style: "solid", strokeMult: 1.4 });
  // Cable exiting rear
  const cb0 = toW(-bodyL, 0);
  const cb1 = toW(-bodyL - 16 * sc, 0);
  parts.lines.push({ x1: cb0.x, y1: cb0.y, x2: cb1.x, y2: cb1.y, style: "solid", strokeMult: 1.1 });

  // Coupling gel meniscus between probe face and tissue
  let uCur = 0;
  if (item.showGel !== false) {
    const gelT = 4.5 * sc;
    parts.polygons.push({
      points: [
        toW(0, -faceW * 0.92),
        toW(gelT, -faceW * 1.15),
        toW(gelT, faceW * 1.15),
        toW(0, faceW * 0.92),
      ],
      fill: "gray",
      stroke: "ink",
      strokeMult: 0.75,
    });
    uCur = gelT;
  }

  // Layered tissue stack along +u
  const lwHalf = num(item.layerWidth, 110) / 2;
  for (const lay of item.layers || []) {
    const uNext = uCur + lay.thickness;
    parts.polygons.push({
      points: [toW(uCur, -lwHalf), toW(uNext, -lwHalf), toW(uNext, lwHalf), toW(uCur, lwHalf)],
      fill: lay.shaded ? "gray" : "paper",
      stroke: "ink",
      strokeMult: 0.95,
    });
    if (lay.label) {
      const tp = toW((uCur + uNext) / 2, 0);
      parts.texts.push({ x: tp.x, y: tp.y, text: lay.label, size: 12, anchor: "middle", italic: false });
    }
    uCur = uNext;
  }

  if (item.label) {
    const lp = toW(-bodyL * 0.55, -(bodyW + 10));
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "start", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 12. Celestial Body (Sun / Star / Ringed Planet for Astronomy)
// ---------------------------------------------------------------------------

export function normalizeCelestial(raw) {
  const ctx = "addCelestial";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const bRaw = String(raw.body || raw.variant || "sun").trim().toLowerCase();
  const body = bRaw === "star" ? "star" : bRaw === "planet" ? "planet" : "sun";
  const item = {
    kind: "celestial",
    body,
    x,
    y,
    r: Math.max(5, num(raw.r != null ? raw.r : raw.radius, 14)),
    rays: Math.max(6, Math.min(24, Math.round(num(raw.rays, 12)))),
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function celestialParts(item) {
  const parts = emptyParts();
  const R = num(item.r, 14);

  if (item.body === "star") {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? R : R * 0.42;
      pts.push({ x: item.x + Math.cos(ang) * rad, y: item.y + Math.sin(ang) * rad });
    }
    parts.polygons.push({ points: pts, fill: "paper", stroke: "ink", strokeMult: 1.05 });
  } else if (item.body === "planet") {
    parts.circles.push({ cx: item.x, cy: item.y, r: R * 0.72, fill: "paper", strokeMult: 1.1 });
    // Tilted ring ellipse polyline
    const ringPts = [];
    const tilt = -0.32;
    const rx = R * 1.45;
    const ry = R * 0.4;
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      const lx = Math.cos(t) * rx;
      const ly = Math.sin(t) * ry;
      ringPts.push({
        x: item.x + lx * Math.cos(tilt) - ly * Math.sin(tilt),
        y: item.y + lx * Math.sin(tilt) + ly * Math.cos(tilt),
      });
    }
    parts.polylines.push({ points: ringPts, closed: true, style: "solid", strokeMult: 0.9 });
  } else {
    // Sun: central disk + radiating corona rays
    parts.circles.push({ cx: item.x, cy: item.y, r: R * 0.65, fill: "paper", strokeMult: 1.15 });
    const n = item.rays || 12;
    for (let i = 0; i < n; i++) {
      const ang = (i * Math.PI * 2) / n;
      const r0 = R * 0.82;
      const r1 = i % 2 === 0 ? R * 1.28 : R * 1.08;
      parts.lines.push({
        x1: item.x + Math.cos(ang) * r0,
        y1: item.y + Math.sin(ang) * r0,
        x2: item.x + Math.cos(ang) * r1,
        y2: item.y + Math.sin(ang) * r1,
        style: "solid",
        strokeMult: 0.95,
      });
    }
  }

  if (item.label) {
    parts.texts.push({ x: item.x, y: item.y + R * 1.45 + 9, text: item.label, size: 13, anchor: "middle", italic: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 13. Clinical Ultrasound Setup (ultrasoundSetup) — 3D Probe + Gel + Textured Tissue
// ---------------------------------------------------------------------------

const US_TEXTURES = new Set(["skin", "fat", "muscle", "liver", "bone", "soft"]);

export function normalizeUltrasoundSetup(raw) {
  const ctx = "addUltrasoundSetup";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const defaultLayers = [
    { label: "fat", thickness: 24, texture: "fat" },
    { label: "muscle", thickness: 38, texture: "muscle" },
    { label: "bone", thickness: 28, texture: "bone" },
  ];
  const rawLayers = Array.isArray(raw.layers) && raw.layers.length ? raw.layers : defaultLayers;
  const layers = rawLayers.map((l, i) => {
    if (!l || typeof l !== "object") throw new Error(`${ctx}: layers[${i}] must be an object`);
    const thickness = Math.max(10, num(l.thickness, 28));
    const tRaw = String(l.texture || "soft").trim().toLowerCase();
    const texture = US_TEXTURES.has(tRaw) ? tRaw : "soft";
    const row = { thickness, texture };
    const lab = cleanStr(l.label);
    if (lab) row.label = lab;
    const fill = cleanColor(l.fill, "");
    if (fill) row.fill = fill;
    return row;
  });
  const item = {
    kind: "ultrasoundSetup",
    x,
    y,
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 90),
    scale: Math.max(0.5, num(raw.scale, 1)),
    showGel: raw.showGel !== false,
    showCable: raw.showCable !== false,
    layerWidth: Math.max(60, num(raw.layerWidth != null ? raw.layerWidth : raw.width, 160)),
    layers,
  };
  if (raw.interfaceIndex != null && Number.isInteger(Number(raw.interfaceIndex))) {
    const idx = Number(raw.interfaceIndex);
    if (idx >= 0 && idx <= layers.length) item.interfaceIndex = idx;
  }
  const interfaceLabel = cleanStr(raw.interfaceLabel);
  if (interfaceLabel) item.interfaceLabel = interfaceLabel;
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

function usSetupLayerFill(texture, customFill) {
  if (customFill) return customFill;
  if (texture === "skin") return "#F5F5F5";
  if (texture === "fat") return "#FAFAFA";
  if (texture === "muscle") return "#F1F1F1";
  if (texture === "liver") return "#EAEAEA";
  if (texture === "bone") return "#DCDCDC";
  return "#F6F6F6";
}

function usSetupEmitTexture(parts, toW, u0, u1, halfW, texture, zTex) {
  const th = u1 - u0;
  if (texture === "muscle") {
    // Subtle horizontal fiber striation lines along tissue width
    const gap = Math.max(4.5, Math.min(7, th / 5));
    for (let u = u0 + gap * 0.7; u < u1 - 2.5; u += gap) {
      const a = toW(u, -halfW + 3);
      const b = toW(u, halfW - 3);
      parts.lines.push({
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        style: "solid",
        stroke: "#888888",
        strokeMult: 0.45,
        z: zTex,
      });
    }
  } else if (texture === "liver") {
    // Fine staggered stipple dots
    const du = 6.5;
    const dv = 9.5;
    let row = 0;
    for (let u = u0 + 3.5; u < u1 - 2.5; u += du) {
      const off = (row % 2) * (dv * 0.5);
      for (let v = -halfW + 5 + off; v < halfW - 4; v += dv) {
        const p = toW(u, v);
        parts.circles.push({ cx: p.x, cy: p.y, r: 0.9, fill: "#555555", strokeMult: 0, z: zTex });
      }
      row++;
    }
  } else if (texture === "bone") {
    // Dense 45° and -45° cross-hatch clipped cleanly to [u0, u1] x [-halfW, halfW]
    const sp = 7.5;
    const wFull = halfW * 2;
    const clipDiag = (sign) => {
      for (let s = -th - wFull; s <= th + wFull; s += sp) {
        // Line: (v + halfW) = sign * (u - u0) + s
        const pts = [];
        // Intersect with u = u0, u = u1, v = -halfW, v = +halfW
        const vAtU0 = s - halfW;
        if (vAtU0 >= -halfW - 1e-6 && vAtU0 <= halfW + 1e-6) pts.push({ u: u0, v: vAtU0 });
        const vAtU1 = sign * th + s - halfW;
        if (vAtU1 >= -halfW - 1e-6 && vAtU1 <= halfW + 1e-6) pts.push({ u: u1, v: vAtU1 });
        const uAtVMin = u0 + (-s) / sign;
        if (uAtVMin > u0 + 1e-6 && uAtVMin < u1 - 1e-6) pts.push({ u: uAtVMin, v: -halfW });
        const uAtVMax = u0 + (wFull - s) / sign;
        if (uAtVMax > u0 + 1e-6 && uAtVMax < u1 - 1e-6) pts.push({ u: uAtVMax, v: halfW });
        if (pts.length >= 2) {
          const p0 = toW(pts[0].u, pts[0].v);
          const p1 = toW(pts[1].u, pts[1].v);
          parts.lines.push({
            x1: p0.x,
            y1: p0.y,
            x2: p1.x,
            y2: p1.y,
            style: "solid",
            stroke: "#666666",
            strokeMult: 0.5,
            z: zTex,
          });
        }
      }
    };
    clipDiag(1);
    clipDiag(-1);
  } else if (texture === "fat") {
    // Subtle small adipose circles
    const du = 9;
    const dv = 16;
    let row = 0;
    for (let u = u0 + 5.5; u < u1 - 4.5; u += du) {
      const off = (row % 2) * (dv * 0.5);
      for (let v = -halfW + 8 + off; v < halfW - 7; v += dv) {
        const p = toW(u, v);
        parts.circles.push({
          cx: p.x,
          cy: p.y,
          r: 2.3,
          fill: "none",
          stroke: "#9A9A9A",
          strokeMult: 0.45,
          z: zTex,
        });
      }
      row++;
    }
  } else if (texture === "skin") {
    // Fine short diagonal micro-ticks
    for (let v = -halfW + 6; v < halfW - 6; v += 8) {
      const a = toW(u0 + 2, v);
      const b = toW(Math.min(u1 - 2, u0 + 6.5), v + 3);
      parts.lines.push({
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        style: "solid",
        stroke: "#888888",
        strokeMult: 0.45,
        z: zTex,
      });
    }
  }
}

export function ultrasoundSetupParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 90) * DEG;
  // +u points into the tissue stack (for deg=90: +u is downward +y, +v is leftward -x)
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const sc = num(item.scale, 1);
  const halfW = num(item.layerWidth, 160) / 2;

  // 1. Stacked tissue layers starting at u = gelOffset
  const gelT = item.showGel ? 5 * sc : 0;
  let uCur = gelT;
  const boundaryUs = [uCur];

  for (let i = 0; i < (item.layers || []).length; i++) {
    const lay = item.layers[i];
    const uNext = uCur + lay.thickness;
    const fill = usSetupLayerFill(lay.texture, lay.fill);
    parts.polygons.push({
      points: [toW(uCur, -halfW), toW(uNext, -halfW), toW(uNext, halfW), toW(uCur, halfW)],
      fill,
      stroke: "ink",
      style: "solid",
      strokeMult: 0.95,
      z: 10,
    });
    usSetupEmitTexture(parts, toW, uCur, uNext, halfW, lay.texture, 12);
    if (lay.label) {
      // Place label slightly toward the right side of the layer (clear of probe center beam if needed)
      const tp = toW((uCur + uNext) / 2, 0);
      parts.texts.push({
        x: tp.x,
        y: tp.y,
        text: lay.label,
        size: 12.5,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: false,
        z: 100,
      });
    }
    uCur = uNext;
    boundaryUs.push(uCur);
  }

  // Highlighted interface boundary line (unambiguous interface pointer)
  if (item.interfaceIndex != null && boundaryUs[item.interfaceIndex] != null) {
    const iu = boundaryUs[item.interfaceIndex];
    const pL = toW(iu, -halfW - 4);
    const pR = toW(iu, halfW + 4);
    parts.lines.push({
      x1: pL.x,
      y1: pL.y,
      x2: pR.x,
      y2: pR.y,
      style: "solid",
      strokeMult: 2.0,
      z: 26,
    });
    if (item.interfaceLabel) {
      // Place cleanly outside the tissue block (toward smaller v = right when deg=90)
      const tip = toW(iu, -halfW - 6);
      const tail = toW(iu, -halfW - 22);
      parts.lines.push({ x1: tail.x, y1: tail.y, x2: tip.x, y2: tip.y, style: "solid", strokeMult: 0.9, z: 27 });
      pushOpenArrowHead(parts, tip.x, tip.y, tip.x - tail.x, tip.y - tail.y, 5.5, 2.8, 0.9);
      parts.polylines[parts.polylines.length - 1].z = 27;
      const lp = toW(iu, -halfW - 27);
      parts.texts.push({
        x: lp.x,
        y: lp.y,
        text: item.interfaceLabel,
        size: 12,
        anchor: "start",
        baseline: "middle",
        italicIfPlain: false,
        z: 100,
      });
    }
  }

  // 2. Thin curved coupling gel meniscus hugging acoustic face & skin surface
  const faceW = 16 * sc;
  if (item.showGel) {
    const gelPts = [];
    const gSteps = 12;
    // Upper edge touching curved probe acoustic face
    for (let i = 0; i <= gSteps; i++) {
      const s = -1 + (2 * i) / gSteps;
      const v = s * faceW * 0.95;
      const u = 1.6 * sc * (1 - s * s);
      gelPts.push(toW(u, v));
    }
    // Lower meniscus flaring gently onto skin surface at u = gelT
    gelPts.push(toW(gelT, faceW * 1.24));
    gelPts.push(toW(gelT, -faceW * 1.24));
    parts.polygons.push({
      points: gelPts,
      fill: "#D4D4D4",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.8,
      z: 18,
    });
  }

  // 3. Cylindrical 3D ultrasound transducer probe (tapered acoustic face + grip collar + handle + curved Bézier cable)
  const bodyW = 10.5 * sc;
  const collarW = 12.2 * sc;
  const neckU = -14 * sc;
  const collarU0 = -18 * sc;
  const collarU1 = -23 * sc;
  const topU = -52 * sc;
  const capRx = 3.2 * sc;

  // Tapered acoustic nose cone (from u=0 curved face to neckU)
  const conePts = [];
  for (let i = 0; i <= 10; i++) {
    const s = -1 + (2 * i) / 10;
    conePts.push(toW(1.8 * sc * (1 - s * s), s * faceW));
  }
  conePts.push(toW(neckU, bodyW), toW(neckU, -bodyW));
  parts.polygons.push({
    points: conePts,
    fill: "#EAEAEA",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.1,
    z: 22,
  });

  // Acoustic crystal rim curve
  const rimPts = [];
  for (let i = 0; i <= 10; i++) {
    const s = -1 + (2 * i) / 10;
    rimPts.push(toW(-3.5 * sc + 1.5 * sc * (1 - s * s), s * faceW * 0.9));
  }
  parts.polylines.push({ points: rimPts, closed: false, style: "solid", strokeMult: 1.2, z: 24 });

  // Cylindrical handle body with subtle 3D shading strip
  parts.polygons.push({
    points: [toW(neckU, -bodyW), toW(neckU, bodyW), toW(topU, bodyW), toW(topU, -bodyW)],
    fill: "#E0E0E0",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.1,
    z: 22,
  });
  // Highlight strip along handle
  parts.polygons.push({
    points: [
      toW(neckU - 1, -bodyW * 0.62),
      toW(neckU - 1, -bodyW * 0.25),
      toW(topU + 1, -bodyW * 0.25),
      toW(topU + 1, -bodyW * 0.62),
    ],
    fill: "#F7F7F7",
    stroke: "none",
    z: 23,
  });

  // Raised grip collar ring
  parts.polygons.push({
    points: [
      toW(collarU0, -collarW),
      toW(collarU0, collarW),
      toW(collarU1, collarW),
      toW(collarU1, -collarW),
    ],
    fill: "#CCCCCC",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: 24,
  });

  // Top 3D elliptical dome cap of transducer handle
  const topCapPts = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    topCapPts.push(toW(topU + Math.sin(a) * capRx, Math.cos(a) * bodyW));
  }
  parts.polygons.push({
    points: topCapPts,
    fill: "#EFEFEF",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: 25,
  });

  // Strain-relief ferrule + smooth cubic Bézier curved cable
  if (item.showCable) {
    const fW = 3.2 * sc;
    parts.polygons.push({
      points: [
        toW(topU, -fW),
        toW(topU, fW),
        toW(topU - 7 * sc, fW * 0.72),
        toW(topU - 7 * sc, -fW * 0.72),
      ],
      fill: "#B0B0B0",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
      z: 26,
    });
    const p0 = toW(topU - 7 * sc, 0);
    const p1 = toW(topU - 24 * sc, 0);
    const p2 = toW(topU - 30 * sc, -26 * sc);
    const p3 = toW(topU - 18 * sc, -48 * sc);
    const cablePts = sampleCubicBezier(p0, p1, p2, p3, 20);
    parts.polylines.push({
      points: cablePts,
      closed: false,
      style: "solid",
      strokeMult: 1.5,
      z: 26,
    });
  }

  if (item.label) {
    const lp = toW((neckU + topU) * 0.52, bodyW + 14 * sc);
    parts.texts.push({
      x: lp.x,
      y: lp.y,
      text: item.label,
      size: 13,
      anchor: "end",
      baseline: "middle",
      italicIfPlain: false,
      z: 100,
    });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 14. Clinical Ultrasound A-Scan Plotter (aScanPlot) — Sharp Ringing Echo Pulses
// ---------------------------------------------------------------------------

export function normalizeAScanPlot(raw) {
  const ctx = "addAScanPlot";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const width = Math.max(80, num(raw.width != null ? raw.width : raw.w, 220));
  const height = Math.max(50, num(raw.height != null ? raw.height : raw.h, 110));
  const xMax = Math.max(1e-6, num(raw.xMax, 100));
  const rawPulses = Array.isArray(raw.pulses)
    ? raw.pulses
    : [
        { t: xMax * 0.08, amp: 0.95, label: "P", rings: 3 },
        { t: xMax * 0.42, amp: 0.65, label: "Q", rings: 3 },
        { t: xMax * 0.78, amp: 0.45, label: "R", rings: 3 },
      ];
  const pulses = rawPulses.map((p, i) => {
    if (!p || typeof p !== "object") throw new Error(`${ctx}: pulses[${i}] must be an object`);
    const t = reqNum(p.t != null ? p.t : p.pos, `pulses[${i}].t`, ctx);
    const amp = Math.max(0.05, Math.min(1, num(p.amp != null ? p.amp : p.height, 0.7)));
    const rings = Math.max(1, Math.min(8, Math.round(num(p.rings, 3))));
    const row = { t, amp, rings };
    if (p.width != null && Number.isFinite(Number(p.width)) && Number(p.width) > 0) {
      row.width = Number(p.width);
    }
    const lab = cleanStr(p.label);
    if (lab) row.label = lab;
    if (p.labelOx != null && Number.isFinite(Number(p.labelOx))) row.labelOx = Number(p.labelOx);
    if (p.labelOy != null && Number.isFinite(Number(p.labelOy))) row.labelOy = Number(p.labelOy);
    return row;
  });
  const item = {
    kind: "aScanPlot",
    x,
    y,
    width,
    height,
    xMax,
    pulses,
    bipolar: raw.bipolar === true,
    showGrid: raw.showGrid === true,
    showBox: raw.showBox === true,
    xLabel: raw.xLabel === false ? "" : raw.xLabel != null ? String(raw.xLabel) : "time / μs",
    yLabel: raw.yLabel === false ? "" : raw.yLabel != null ? String(raw.yLabel) : "amplitude",
  };
  if (raw.xStep != null && Number.isFinite(Number(raw.xStep)) && Number(raw.xStep) > 0) {
    item.xStep = Number(raw.xStep);
  }
  if (Array.isArray(raw.xTicks)) {
    item.xTicks = raw.xTicks
      .map((tk) =>
        typeof tk === "object" && tk != null
          ? { pos: Number(tk.pos), label: tk.label != null ? String(tk.label) : String(tk.pos) }
          : { pos: Number(tk), label: String(tk) }
      )
      .filter((tk) => Number.isFinite(tk.pos));
  }
  const label = cleanStr(raw.label != null ? raw.label : raw.title);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function aScanPlotParts(item) {
  const parts = emptyParts();
  const { x, y, width, height, xMax, bipolar } = item;
  const baseY = bipolar ? y + height * 0.56 : y + height * 0.86;
  const maxAmpPx = bipolar ? height * 0.42 : height * 0.74;

  // Optional background box & faint graticule grid
  if (item.showBox) {
    parts.polygons.push({
      points: [
        { x, y },
        { x: x + width, y },
        { x: x + width, y: y + height },
        { x, y: y + height },
      ],
      fill: "paper",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.05,
      z: 5,
    });
  }
  if (item.showGrid) {
    for (let c = 1; c < 10; c++) {
      const gx = x + (c / 10) * width;
      parts.lines.push({ x1: gx, y1: y, x2: gx, y2: y + height, style: "dotted", stroke: "#BDBDBD", strokeMult: 0.45, z: 8 });
    }
    for (let r = 1; r < 5; r++) {
      const gy = y + (r / 5) * height;
      parts.lines.push({ x1: x, y1: gy, x2: x + width, y2: gy, style: "dotted", stroke: "#BDBDBD", strokeMult: 0.45, z: 8 });
    }
  }

  // Clean horizontal time/distance axis + vertical amplitude axis with open arrowheads
  const axRight = x + width + (item.showBox ? 0 : 12);
  const axTop = y - (item.showBox ? 0 : 10);
  parts.lines.push({ x1: x, y1: baseY, x2: axRight, y2: baseY, style: "solid", strokeMult: 0.95, z: 12 });
  parts.lines.push({ x1: x, y1: y + height, x2: x, y2: axTop, style: "solid", strokeMult: 0.95, z: 12 });
  if (!item.showBox) {
    pushOpenArrowHead(parts, axRight, baseY, 1, 0, 6.5, 3.2, 0.95);
    parts.polylines[parts.polylines.length - 1].z = 12;
    pushOpenArrowHead(parts, x, axTop, 0, -1, 6.5, 3.2, 0.95);
    parts.polylines[parts.polylines.length - 1].z = 12;
  }

  // Optional horizontal ticks
  let ticks = item.xTicks;
  if (!ticks && item.xStep) {
    ticks = [];
    for (let v = item.xStep; v <= xMax + 1e-6; v += item.xStep) {
      const cleanV = Math.round(v * 1e6) / 1e6;
      ticks.push({ pos: cleanV, label: String(cleanV) });
    }
  }
  if (Array.isArray(ticks)) {
    const tickY = bipolar ? y + height : baseY;
    for (const tk of ticks) {
      const frac = tk.pos / xMax;
      if (frac < 0 || frac > 1) continue;
      const tx = x + frac * width;
      parts.lines.push({ x1: tx, y1: tickY - 3, x2: tx, y2: tickY + 3, style: "solid", strokeMult: 0.85, z: 14 });
      parts.texts.push({
        x: tx,
        y: tickY + 12,
        text: tk.label,
        size: 11,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: false,
        z: 100,
      });
    }
  }

  // Construct continuous A-scan trace with sharp needle-like ringing echo pulses (ZERO flat-topped trapezoids!)
  const sortedPulses = [...(item.pulses || [])].sort((a, b) => a.t - b.t);
  const tracePts = [{ x, y: baseY }];

  for (const p of sortedPulses) {
    const frac = Math.max(0.02, Math.min(0.96, p.t / xMax));
    const px = x + frac * width;
    const peakH = p.amp * maxAmpPx;
    const rings = Math.max(1, Math.round(num(p.rings, 3)));
    const halfStep = p.width != null ? Math.max(0.9, p.width / (rings * 2.2)) : Math.max(1.3, Math.min(2.6, width * 0.01));

    // Start of pulse at baseline
    const startX = Math.max(tracePts[tracePts.length - 1].x, px - halfStep * 1.1);
    tracePts.push({ x: startX, y: baseY });

    if (bipolar) {
      // Realistic damped RF burst oscillating sharply +/- around baseline
      for (let k = 0; k < rings; k++) {
        const decay = Math.exp(-k * 0.58);
        const hPos = peakH * decay;
        const hNeg = peakH * decay * 0.82;
        const cx = px + k * halfStep * 2.2;
        tracePts.push(
          { x: cx, y: baseY - hPos },
          { x: cx + halfStep * 0.9, y: baseY + hNeg },
          { x: cx + halfStep * 1.8, y: baseY }
        );
      }
    } else {
      // Unipolar rectified clinical A-scan: razor-sharp primary needle peak + damped ringing side-needles
      tracePts.push({ x: px, y: baseY - peakH });
      for (let k = 1; k < rings; k++) {
        const decay = Math.exp(-k * 0.72);
        const rx = px + k * halfStep * 1.55;
        const valley = baseY - peakH * decay * 0.14;
        tracePts.push(
          { x: rx - halfStep * 0.75, y: valley },
          { x: rx, y: baseY - peakH * decay }
        );
      }
      const endX = Math.min(x + width, px + rings * halfStep * 1.55);
      tracePts.push({ x: endX, y: baseY });
    }

    if (p.label) {
      parts.texts.push({
        x: px + num(p.labelOx, 0),
        y: baseY - peakH - 11 + num(p.labelOy, 0),
        text: p.label,
        size: 12.5,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: true,
        z: 100,
      });
    }
  }
  tracePts.push({ x: x + width, y: baseY });

  parts.polylines.push({
    points: tracePts,
    closed: false,
    style: "solid",
    strokeMult: 1.25,
    z: 20,
  });

  if (item.xLabel) {
    parts.texts.push({
      x: x + width / 2,
      y: (bipolar ? y + height : baseY) + (ticks && ticks.length ? 26 : 16),
      text: item.xLabel,
      size: 12.5,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
      z: 100,
    });
  }
  if (item.yLabel) {
    parts.texts.push({
      x: x - 14,
      y: y + height * 0.45,
      text: item.yLabel,
      size: 12.5,
      anchor: "middle",
      baseline: "middle",
      rotate: -90,
      italicIfPlain: false,
      z: 100,
    });
  }
  if (item.label) {
    parts.texts.push({
      x: x + width / 2,
      y: axTop - 12,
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

// ---------------------------------------------------------------------------
// 15. 3D Isometric Retort Stand (labStand3D) with Front/Back & Rod Occlusion
// ---------------------------------------------------------------------------

export function normalizeLabStand3D(raw) {
  const ctx = "addLabStand3D";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const side = String(raw.clampSide || "right").trim().toLowerCase() === "left" ? "left" : "right";
  const cType = String(raw.clampType || "clamp").trim().toLowerCase() === "ring" ? "ring" : "clamp";
  const pRaw = String(raw.part || "full").trim().toLowerCase();
  const part = pRaw === "back" || pRaw === "front" ? pRaw : "full";
  const item = {
    kind: "labStand3D",
    x,
    y,
    height: Math.max(50, num(raw.height != null ? raw.height : raw.h, 160)),
    baseWidth: Math.max(40, num(raw.baseWidth, 96)),
    baseDepth: Math.max(16, num(raw.baseDepth, 34)),
    baseThickness: Math.max(5, num(raw.baseThickness, 10)),
    rodRadius: Math.max(2, num(raw.rodRadius, 3.8)),
    clampSide: side,
    showClamp: raw.showClamp !== false,
    clampType: cType,
    clampY: Math.min(0.95, Math.max(0.15, num(raw.clampY, 0.68))),
    clampLen: Math.max(16, num(raw.clampLen, 52)),
    ringRadius: Math.max(10, num(raw.ringRadius, 24)),
    part,
  };
  if (Array.isArray(raw.occludeY) && raw.occludeY.length >= 2) {
    const a = Number(raw.occludeY[0]);
    const b = Number(raw.occludeY[1]);
    if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(b - a) > 0.5) {
      item.occludeY = [Math.min(a, b), Math.max(a, b)];
    }
  }
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

function stand3dEmitRodSegment(parts, x, yTop, yBot, r, zBase, drawTopCap) {
  if (!(yBot - yTop > 0.5)) return;
  parts.polygons.push({
    points: [
      { x: x - r, y: yTop },
      { x: x + r, y: yTop },
      { x: x + r, y: yBot },
      { x: x - r, y: yBot },
    ],
    fill: "#EAEAEA",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: zBase,
  });
  // Metallic right shadow strip along vertical rod
  parts.polygons.push({
    points: [
      { x: x + r * 0.22, y: yTop + 0.5 },
      { x: x + r - 0.5, y: yTop + 0.5 },
      { x: x + r - 0.5, y: yBot - 0.5 },
      { x: x + r * 0.22, y: yBot - 0.5 },
    ],
    fill: "#C4C4C4",
    stroke: "none",
    z: zBase + 1,
  });
  if (drawTopCap) {
    const cap = sampleEllipseArc(x, yTop, r, r * 0.42, 0, Math.PI * 2, 16);
    parts.polygons.push({
      points: cap,
      fill: "#F4F4F4",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
      z: zBase + 2,
    });
  }
}

export function labStand3DParts(item) {
  const parts = emptyParts();
  const { x, y } = item;
  const H = num(item.height, 160);
  const bw = num(item.baseWidth, 96);
  const bd = num(item.baseDepth, 34);
  const bt = num(item.baseThickness, 10);
  const r = num(item.rodRadius, 3.8);
  const dir = item.clampSide === "left" ? -1 : 1;
  const part = item.part || "full";

  // Isometric base offset
  const dex = bd * 0.72;
  const dey = -bd * 0.44;

  // Base plate (placed in 'full' or 'back')
  if (part === "full" || part === "back") {
    const bL = dir > 0 ? x - bw * 0.26 : x - bw * 0.74;
    const bR = bL + bw;
    // Front-top corners of base shifted slightly down-left from (x, y) so rod sits centered in depth
    const fY = y - dey * 0.5;
    const fL = bL - dex * 0.5;
    const fR = bR - dex * 0.5;

    // Top parallelogram face of base
    parts.polygons.push({
      points: [
        { x: fL, y: fY },
        { x: fR, y: fY },
        { x: fR + dex, y: fY + dey },
        { x: fL + dex, y: fY + dey },
      ],
      fill: "#E4E4E4",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: 10,
    });
    // Right depth face of base
    parts.polygons.push({
      points: [
        { x: fR, y: fY },
        { x: fR + dex, y: fY + dey },
        { x: fR + dex, y: fY + dey + bt },
        { x: fR, y: fY + bt },
      ],
      fill: "#A8A8A8",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: 10,
    });
    // Front face of base
    parts.polygons.push({
      points: [
        { x: fL, y: fY },
        { x: fR, y: fY },
        { x: fR, y: fY + bt },
        { x: fL, y: fY + bt },
      ],
      fill: "#C4C4C4",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.05,
      z: 11,
    });
    // Rod socket collar ellipse at (x, y)
    parts.polygons.push({
      points: sampleEllipseArc(x, y, r * 1.9, r * 0.9, 0, Math.PI * 2, 16),
      fill: "#BDBDBD",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.85,
      z: 12,
    });
  }

  // Vertical cylindrical rod (with occludeY / part front-back splitting!)
  const rodTop = y - H;
  const rodBot = y;
  const occ = Array.isArray(item.occludeY) ? item.occludeY : null;

  if (occ) {
    const oTop = Math.max(rodTop, Math.min(rodBot, occ[0]));
    const oBot = Math.max(rodTop, Math.min(rodBot, occ[1]));
    if (part === "full") {
      stand3dEmitRodSegment(parts, x, oBot, rodBot, r, 16, false);
      stand3dEmitRodSegment(parts, x, rodTop, oTop, r, 16, true);
    } else if (part === "back") {
      // Lower rod segment behind/below occluded region
      stand3dEmitRodSegment(parts, x, oBot, rodBot, r, 16, false);
    } else if (part === "front") {
      // Upper rod segment emerging cleanly above/in front of occluded region
      stand3dEmitRodSegment(parts, x, rodTop, oTop, r, 30, true);
    }
  } else {
    if (part === "full" || part === "back") {
      stand3dEmitRodSegment(parts, x, rodTop, rodBot, r, 16, true);
    } else if (part === "front" && !(item.showClamp && item.clampType === "ring")) {
      // Front-only top portion of rod (upper 35% cap) when no ring clamp is active
      stand3dEmitRodSegment(parts, x, rodTop, y - H * 0.65, r, 30, true);
    }
  }

  // Optional 3D Bosshead & Clamp / Retort Ring
  if (item.showClamp) {
    const cy = y - H * num(item.clampY, 0.68);
    const cLen = num(item.clampLen, 52);

    if (part === "full" || part === "back") {
      // 3D shaded bosshead block around rod
      const bx0 = x - 6.5;
      const bx1 = x + 6.5;
      const by0 = cy - 6.5;
      const by1 = cy + 6.5;
      const bex = 5;
      const bey = -3;
      parts.polygons.push({
        points: [
          { x: bx0, y: by0 },
          { x: bx1, y: by0 },
          { x: bx1 + bex, y: by0 + bey },
          { x: bx0 + bex, y: by0 + bey },
        ],
        fill: "#E4E4E4",
        stroke: "ink",
        style: "solid",
        strokeMult: 0.9,
        z: 22,
      });
      parts.polygons.push({
        points: [
          { x: bx1, y: by0 },
          { x: bx1 + bex, y: by0 + bey },
          { x: bx1 + bex, y: by1 + bey },
          { x: bx1, y: by1 },
        ],
        fill: "#AEAEAE",
        stroke: "ink",
        style: "solid",
        strokeMult: 0.9,
        z: 22,
      });
      parts.polygons.push({
        points: [
          { x: bx0, y: by0 },
          { x: bx1, y: by0 },
          { x: bx1, y: by1 },
          { x: bx0, y: by1 },
        ],
        fill: "#D2D2D2",
        stroke: "ink",
        style: "solid",
        strokeMult: 1.0,
        z: 23,
      });
      // Thumbscrew knob on opposite side of clamp arm
      parts.lines.push({ x1: x - dir * 6.5, y1: cy, x2: x - dir * 13, y2: cy, style: "solid", strokeMult: 1.3, z: 23 });
      parts.lines.push({ x1: x - dir * 13, y1: cy - 4.5, x2: x - dir * 13, y2: cy + 4.5, style: "solid", strokeMult: 1.5, z: 23 });

      if (item.clampType === "ring") {
        const ringR = num(item.ringRadius, 24);
        const rcx = x + dir * (cLen + ringR * 0.4);
        // Arm from bosshead to ring edge
        parts.lines.push({
          x1: x + dir * 6.5,
          y1: cy,
          x2: rcx - dir * ringR,
          y2: cy,
          style: "solid",
          strokeMult: 1.6,
          z: 22,
        });
        // Back half of 3D elliptical retort ring (angles pi..2pi, upper/back arc)
        const backArc = sampleEllipseArc(rcx, cy, ringR, ringR * 0.34, Math.PI, Math.PI * 2, 18);
        parts.polylines.push({ points: backArc, closed: false, style: "solid", strokeMult: 1.65, z: 22 });
      } else {
        // Clamp arm + twin curved jaws
        const tipX = x + dir * cLen;
        parts.lines.push({
          x1: x + dir * 6.5,
          y1: cy,
          x2: tipX - dir * 10,
          y2: cy,
          style: "solid",
          strokeMult: 1.5,
          z: 22,
        });
        parts.polylines.push({
          points: [
            { x: tipX - dir * 10, y: cy },
            { x: tipX - dir * 2, y: cy - 8 },
            { x: tipX + dir * 6, y: cy - 5 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1.25,
          z: 23,
        });
        parts.polylines.push({
          points: [
            { x: tipX - dir * 10, y: cy },
            { x: tipX - dir * 2, y: cy + 8 },
            { x: tipX + dir * 6, y: cy + 5 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1.25,
          z: 23,
        });
      }
    }

    // Front half of 3D elliptical retort ring (emitted in 'full' or 'front' so funnels/beakers nest INSIDE!)
    if (item.clampType === "ring" && (part === "full" || part === "front")) {
      const ringR = num(item.ringRadius, 24);
      const rcx = x + dir * (cLen + ringR * 0.4);
      const frontArc = sampleEllipseArc(rcx, cy, ringR, ringR * 0.34, 0, Math.PI, 18);
      parts.polylines.push({ points: frontArc, closed: false, style: "solid", strokeMult: 1.75, z: 36 });
    }
  }

  if (item.label && (part === "full" || part === "back")) {
    const bCenter = dir > 0 ? x + bw * 0.24 : x - bw * 0.24;
    parts.texts.push({
      x: bCenter,
      y: y - dey * 0.5 + bt + 15,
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

// ---------------------------------------------------------------------------
// Standing Human Silhouette (humanSilhouette) — front & side profiles
// ---------------------------------------------------------------------------

export function normalizeHumanSilhouette(raw) {
  const ctx = "addHumanSilhouette";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const height = Math.max(20, num(raw.height != null ? raw.height : raw.h, 72));
  const poseRaw = String(raw.pose || "front").trim().toLowerCase();
  if (poseRaw !== "front" && poseRaw !== "side") {
    throw new Error(`${ctx}: unknown pose "${raw.pose}". Allowed: front, side`);
  }
  const facingRaw = String(raw.facing || "right").trim().toLowerCase();
  if (facingRaw !== "right" && facingRaw !== "left") {
    throw new Error(`${ctx}: unknown facing "${raw.facing}". Allowed: right, left`);
  }
  const fill = cleanColor(raw.fill, "#2B2B2B");
  const scale = Math.max(0.3, Math.min(4, num(raw.scale, 1)));
  const item = {
    kind: "humanSilhouette",
    x,
    y,
    height,
    pose: poseRaw,
    facing: facingRaw,
    fill,
    scale,
  };
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

function appendBezierChain(out, segments, toWorld) {
  for (let i = 0; i < segments.length; i++) {
    const [p0, p1, p2, p3, steps] = segments[i];
    const sampled = sampleCubicBezier(
      { x: p0[0], y: p0[1] },
      { x: p1[0], y: p1[1] },
      { x: p2[0], y: p2[1] },
      { x: p3[0], y: p3[1] },
      steps || 6
    );
    const startIdx = i === 0 ? 0 : 1;
    for (let k = startIdx; k < sampled.length; k++) {
      out.push(toWorld(sampled[k].x, sampled[k].y));
    }
  }
}

export function humanSilhouetteParts(item) {
  const parts = emptyParts();
  const H = num(item.height, 72) * Math.max(0.3, num(item.scale, 1));
  const x = item.x;
  const y = item.y;
  const fill = item.fill || "#2B2B2B";

  if (item.pose === "side") {
    const dir = item.facing === "left" ? -1 : 1;
    const toW = (nx, ny) => ({ x: x + dir * nx * H, y: y + ny * H });
    // Standing relaxed side-profile human silhouette (feet flat on y, crown at y - H)
    const segs = [
      // Crown -> forehead -> brow -> nose -> mouth -> chin
      [[0.0, -1.0], [0.038, -1.0], [0.056, -0.976], [0.054, -0.948], 5],
      [[0.054, -0.948], [0.058, -0.934], [0.072, -0.924], [0.068, -0.914], 4],
      [[0.068, -0.914], [0.058, -0.908], [0.058, -0.896], [0.054, -0.884], 4],
      [[0.054, -0.884], [0.052, -0.872], [0.044, -0.864], [0.026, -0.860], 4],
      // Throat -> upper chest -> chest/torso -> natural waist -> front thigh
      [[0.026, -0.860], [0.028, -0.838], [0.046, -0.816], [0.076, -0.780], 5],
      [[0.076, -0.780], [0.094, -0.735], [0.092, -0.675], [0.078, -0.615], 6],
      [[0.078, -0.615], [0.068, -0.568], [0.070, -0.520], [0.076, -0.460], 6],
      // Front thigh -> knee -> shin -> ankle -> instep -> toe -> flat sole
      [[0.076, -0.460], [0.078, -0.390], [0.066, -0.315], [0.058, -0.260], 6],
      [[0.058, -0.260], [0.048, -0.200], [0.042, -0.128], [0.038, -0.060], 6],
      [[0.038, -0.060], [0.050, -0.040], [0.084, -0.026], [0.116, -0.014], 5],
      [[0.116, -0.014], [0.122, -0.008], [0.120, 0.0], [0.104, 0.0], 4],
      // Flat sole resting cleanly on y
      [[0.104, 0.0], [0.042, 0.0], [-0.016, 0.0], [-0.052, 0.0], 4],
      // Heel -> Achilles -> calf -> back of knee -> hamstring/glute
      [[-0.052, 0.0], [-0.060, -0.010], [-0.058, -0.034], [-0.044, -0.066], 4],
      [[-0.044, -0.066], [-0.042, -0.115], [-0.068, -0.178], [-0.062, -0.238], 6],
      [[-0.062, -0.238], [-0.054, -0.272], [-0.042, -0.292], [-0.048, -0.328], 5],
      [[-0.048, -0.328], [-0.064, -0.388], [-0.088, -0.440], [-0.084, -0.495], 6],
      // Lower back curve -> shoulder blade -> back of neck -> occiput -> crown
      [[-0.084, -0.495], [-0.076, -0.550], [-0.058, -0.600], [-0.068, -0.668], 6],
      [[-0.068, -0.668], [-0.086, -0.728], [-0.084, -0.788], [-0.048, -0.826], 6],
      [[-0.048, -0.826], [-0.036, -0.844], [-0.036, -0.864], [-0.048, -0.888], 4],
      [[-0.048, -0.888], [-0.066, -0.922], [-0.060, -0.976], [-0.024, -0.996], 6],
      [[-0.024, -0.996], [-0.012, -1.0], [-0.005, -1.0], [0.0, -1.0], 3],
    ];
    const pts = [];
    appendBezierChain(pts, segs, toW);
    parts.polygons.push({
      points: pts,
      fill,
      stroke: "none",
      z: 20,
    });
  } else {
    // Symmetric standing front-view human silhouette (textbook quality, feet resting on y)
    const rightHalf = [
      // Crown -> right temple -> jaw -> neck
      [[0.0, -1.0], [0.028, -1.0], [0.046, -0.976], [0.045, -0.942], 5],
      [[0.045, -0.942], [0.044, -0.908], [0.034, -0.878], [0.024, -0.865], 5],
      [[0.024, -0.865], [0.024, -0.846], [0.028, -0.832], [0.046, -0.818], 4],
      // Shoulder slope -> deltoid -> outer upper arm -> elbow -> forearm -> hand
      [[0.046, -0.818], [0.088, -0.802], [0.126, -0.785], [0.132, -0.742], 6],
      [[0.132, -0.742], [0.138, -0.680], [0.135, -0.610], [0.130, -0.545], 6],
      [[0.130, -0.545], [0.128, -0.505], [0.124, -0.468], [0.114, -0.445], 5],
      // Hand bottom -> inner wrist -> inner arm up to armpit (creates crisp narrow torso gap)
      [[0.114, -0.445], [0.106, -0.442], [0.100, -0.456], [0.098, -0.485], 4],
      [[0.098, -0.485], [0.099, -0.545], [0.100, -0.615], [0.093, -0.688], 6],
      // Armpit -> ribcage/waist -> hip -> outer thigh -> knee -> calf -> ankle
      [[0.093, -0.688], [0.087, -0.640], [0.084, -0.585], [0.088, -0.530], 6],
      [[0.088, -0.530], [0.095, -0.475], [0.093, -0.405], [0.084, -0.325], 6],
      [[0.084, -0.325], [0.076, -0.265], [0.078, -0.200], [0.072, -0.135], 6],
      [[0.072, -0.135], [0.066, -0.085], [0.066, -0.045], [0.084, -0.015], 5],
      // Foot outer edge -> flat sole on y -> inner heel
      [[0.084, -0.015], [0.090, -0.004], [0.086, 0.0], [0.076, 0.0], 3],
      [[0.076, 0.0], [0.060, 0.0], [0.044, 0.0], [0.032, 0.0], 3],
      // Inner ankle -> inner calf -> inner knee -> inner thigh -> crotch
      [[0.032, 0.0], [0.032, -0.035], [0.035, -0.085], [0.032, -0.155], 5],
      [[0.032, -0.155], [0.028, -0.235], [0.026, -0.335], [0.014, -0.432], 6],
      [[0.014, -0.432], [0.008, -0.448], [0.003, -0.452], [0.0, -0.452], 3],
    ];

    const rightPts = [];
    appendBezierChain(rightPts, rightHalf, (nx, ny) => ({ x: x + nx * H, y: y + ny * H }));
    // Mirror rightPts in reverse to form a perfectly symmetric closed contour
    const fullPts = [...rightPts];
    for (let i = rightPts.length - 2; i >= 1; i--) {
      const p = rightPts[i];
      fullPts.push({ x: 2 * x - p.x, y: p.y });
    }
    parts.polygons.push({
      points: fullPts,
      fill,
      stroke: "none",
      z: 20,
    });
  }

  if (item.label) {
    parts.texts.push({
      x,
      y: y - H - 13,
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
