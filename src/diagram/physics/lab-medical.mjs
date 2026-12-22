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
  cleanStr,
  copyPhysicsMeta,
  emptyParts,
  frameTransform,
  normalizeEndpoints,
  num,
  reqNum,
  resolveSideSign,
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
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function serpentineCoilParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const hw = num(item.width, 40) / 2;
  const hh = num(item.height, 64) / 2;
  const loops = Math.max(2, item.loops || 4);
  const dy = (2 * hh) / loops;
  const r = Math.min(hw * 0.35, dy * 0.48);

  const pts = [];
  if (item.leads !== false) pts.push(toW(-hw, -hh - 14));
  pts.push(toW(-hw, -hh));
  for (let i = 0; i < loops; i++) {
    const y0 = -hh + i * dy;
    const y1 = y0 + dy;
    const goRight = i % 2 === 0;
    const xEnd = goRight ? hw : -hw;
    const xCorner = goRight ? hw - r : -hw + r;
    pts.push(toW(xCorner, y0));
    // Smooth 180° semicircular bend at end of each horizontal pass
    const cy = (y0 + y1) / 2;
    const segs = 6;
    for (let k = 1; k < segs; k++) {
      const t = k / segs;
      const ang = goRight ? -Math.PI / 2 + t * Math.PI : Math.PI / 2 - t * Math.PI;
      pts.push(toW(xCorner + Math.cos(ang) * r, cy + Math.sin(ang) * (dy / 2)));
    }
    pts.push(toW(xCorner, y1));
    void xEnd;
  }
  const endX = loops % 2 === 1 ? hw : -hw;
  pts.push(toW(endX, hh));
  if (item.leads !== false) pts.push(toW(endX, hh + 14));

  parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
  if (item.label) {
    const lp = toW(0, hh + (item.leads !== false ? 26 : 15));
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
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
  const item = {
    kind: "eyeCrossSection",
    x,
    y,
    r: Math.max(18, num(raw.r != null ? raw.r : raw.radius, 34)),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    showLens: raw.showLens !== false,
    showAxis: raw.showAxis !== false,
    showRetina: raw.showRetina !== false,
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function eyeCrossSectionParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const R = num(item.r, 34);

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
  const on0 = toW(R * 0.94, R * 0.24);
  const on1 = toW(R * 1.28, R * 0.34);
  const on2 = toW(R * 0.98, R * 0.04);
  const on3 = toW(R * 1.30, R * 0.14);
  parts.lines.push({ x1: on0.x, y1: on0.y, x2: on1.x, y2: on1.y, style: "solid", strokeMult: 1 });
  parts.lines.push({ x1: on2.x, y1: on2.y, x2: on3.x, y2: on3.y, style: "solid", strokeMult: 1 });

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
    const lp = toW(-bodyL * 0.55, -(bodyW + 18));
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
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
