/**
 * HKDSE Physics Circuit primitives (IEC / British exam style).
 * - Resistors: hollow rectangle (not US zigzag unless style:"zigzag")
 * - Variable resistor / rheostat: hollow rectangle with piercing diagonal arrow
 * - Bulb / lamp: circle with internal filament arc (default) or cross
 * - Battery / cell: alternating long-thin (+) and short-thick (-) plates
 * - AC supply: circle with vector sine wave (or open terminals o ~ o)
 * - Switch, ammeter, voltmeter, galvanometer, capacitor, diode, fuse, ground, terminal, junction, box
 * - Orthogonal wires with optional junction dots & current arrow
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

export const CIRCUIT_COMPONENTS = new Set([
  "cell",
  "battery",
  "ac",
  "resistor",
  "varResistor",
  "bulb",
  "switch",
  "ammeter",
  "voltmeter",
  "galvanometer",
  "capacitor",
  "diode",
  "fuse",
  "ground",
  "terminal",
  "junction",
  "box",
]);

const COMPONENT_ALIASES = {
  rheostat: "varResistor",
  variableresistor: "varResistor",
  varresistor: "varResistor",
  potentiometer: "varResistor",
  lamp: "bulb",
  lightbulb: "bulb",
  acsource: "ac",
  acsupply: "ac",
  mains: "ac",
  earth: "ground",
  gnd: "ground",
  node: "junction",
  dot: "junction",
  placeholder: "box",
};

const SINGLE_POINT_COMPONENTS = new Set(["ground", "terminal", "junction"]);

export function canonicalComponentType(raw) {
  if (raw == null) return "";
  const s = String(raw).trim();
  if (CIRCUIT_COMPONENTS.has(s)) return s;
  const low = s.toLowerCase().replace(/[\s_-]+/g, "");
  if (COMPONENT_ALIASES[low]) return COMPONENT_ALIASES[low];
  for (const name of CIRCUIT_COMPONENTS) {
    if (name.toLowerCase() === low) return name;
  }
  return s;
}

export function normalizeCircuitComponent(raw) {
  const ctx = "addCircuitComponent";
  const comp = canonicalComponentType(
    raw.component != null ? raw.component : raw.type != null ? raw.type : raw.subtype
  );
  if (!CIRCUIT_COMPONENTS.has(comp)) {
    throw new Error(
      `${ctx}: unknown component "${comp}". Allowed: ${[...CIRCUIT_COMPONENTS].join(", ")}`
    );
  }
  const item = { kind: "circuitComponent", component: comp };
  copyPhysicsMeta(item, raw);

  if (SINGLE_POINT_COMPONENTS.has(comp)) {
    item.x = reqNum(raw.x != null ? raw.x : raw.x1, "x", ctx);
    item.y = reqNum(raw.y != null ? raw.y : raw.y1, "y", ctx);
    if (comp === "ground") item.deg = num(raw.deg, 90);
  } else {
    const ep = normalizeEndpoints(raw, ctx, 64);
    item.x1 = ep.x1;
    item.y1 = ep.y1;
    item.x2 = ep.x2;
    item.y2 = ep.y2;
  }

  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
  if (raw.labelOffset != null && Number.isFinite(Number(raw.labelOffset))) {
    item.labelOffset = Number(raw.labelOffset);
  }
  if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) {
    item.labelSize = Number(raw.labelSize);
  }
  if (raw.style != null) item.style = cleanStyle(raw.style, "solid");
  if (comp === "battery") {
    const cells = Math.max(2, Math.min(6, Math.round(num(raw.cells, 2))));
    item.cells = cells;
  }
  if (comp === "cell" || comp === "battery") {
    if (raw.polarity === true) item.polarity = true;
    if (raw.reverse === true) item.reverse = true;
  }
  if (comp === "bulb") {
    item.bulbStyle = raw.bulbStyle === "cross" ? "cross" : "filament";
  }
  if (comp === "ac") {
    item.acStyle = raw.acStyle === "terminals" ? "terminals" : "circle";
  }
  if (comp === "switch") {
    item.closed = raw.closed === true;
  }
  if (comp === "resistor" && raw.zigzag === true) {
    item.zigzag = true;
  }
  if (comp === "box") {
    item.style = cleanStyle(raw.style, "dashed");
  }
  if (raw.scale != null && Number.isFinite(Number(raw.scale)) && Number(raw.scale) > 0) {
    item.scale = Number(raw.scale);
  }
  return item;
}

export function circuitComponentParts(item) {
  const parts = emptyParts();
  const comp = item.component;
  const sc = num(item.scale, 1);

  if (SINGLE_POINT_COMPONENTS.has(comp)) {
    const x = item.x;
    const y = item.y;
    if (comp === "terminal") {
      parts.circles.push({ cx: x, cy: y, r: 3.3 * sc, fill: "paper", strokeMult: 1 });
      if (item.label) {
        const off = num(item.labelOffset, 14);
        const side = String(item.labelSide || "left").toLowerCase();
        const dx = side === "right" ? off : side === "left" ? -off : 0;
        const dy = side === "above" ? -off : side === "below" ? off : 0;
        parts.texts.push({
          x: x + dx,
          y: y + dy,
          text: item.label,
          size: num(item.labelSize, 14),
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }
    if (comp === "junction") {
      parts.circles.push({ cx: x, cy: y, r: 2.8 * sc, fill: "ink", strokeMult: 0 });
      if (item.label) {
        const off = num(item.labelOffset, 14);
        parts.texts.push({
          x,
          y: y - off,
          text: item.label,
          size: num(item.labelSize, 14),
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }
    // ground / earth symbol
    const rad = num(item.deg, 90) * DEG;
    const tr = frameTransform(x, y, Math.cos(rad), Math.sin(rad));
    const stem = 14 * sc;
    const p0 = tr(0, 0);
    const p1 = tr(stem, 0);
    parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid" });
    const bars = [
      { u: stem, half: 9.5 * sc },
      { u: stem + 4.2 * sc, half: 6.2 * sc },
      { u: stem + 8.4 * sc, half: 3.0 * sc },
    ];
    for (const b of bars) {
      const a = tr(b.u, -b.half);
      const c = tr(b.u, b.half);
      parts.lines.push({ x1: a.x, y1: a.y, x2: c.x, y2: c.y, style: "solid" });
    }
    if (item.label) {
      const lp = tr(stem + 18 * sc, 0);
      parts.texts.push({
        x: lp.x,
        y: lp.y,
        text: item.label,
        size: num(item.labelSize, 13),
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: false,
      });
    }
    return parts;
  }

  // Two-terminal component along (x1,y1) -> (x2,y2)
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const totalLen = Math.hypot(dx, dy) || 1;
  const ux = dx / totalLen;
  const uy = dy / totalLen;
  const mx = (item.x1 + item.x2) / 2;
  const my = (item.y1 + item.y2) / 2;
  const tr = frameTransform(mx, my, ux, uy);

  let bodyHalf = 18 * sc;
  let labelClear = 18 * sc;

  const pushLead = (uStart, uEnd) => {
    if (uEnd - uStart <= 0.25) return;
    const a = tr(uStart, 0);
    const b = tr(uEnd, 0);
    parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid" });
  };

  if (comp === "resistor" || comp === "varResistor" || comp === "fuse" || comp === "box") {
    const bh = 7 * sc;
    bodyHalf = Math.min(totalLen * 0.42, 18 * sc);
    labelClear = bh + 12;
    if (comp === "resistor" && item.zigzag) {
      const n = 6;
      const pts = [tr(-bodyHalf, 0)];
      for (let i = 0; i < n; i++) {
        const u = -bodyHalf + ((i + 0.5) / n) * (2 * bodyHalf);
        const v = (i % 2 === 0 ? -1 : 1) * bh;
        pts.push(tr(u, v));
      }
      pts.push(tr(bodyHalf, 0));
      parts.polylines.push({ points: pts, closed: false, style: "solid" });
    } else {
      const rectStyle = comp === "box" ? item.style || "dashed" : "solid";
      parts.polygons.push({
        points: [
          tr(-bodyHalf, -bh),
          tr(bodyHalf, -bh),
          tr(bodyHalf, bh),
          tr(-bodyHalf, bh),
        ],
        fill: "paper",
        stroke: "ink",
        style: rectStyle,
      });
      if (comp === "fuse") {
        const a = tr(-bodyHalf, 0);
        const b = tr(bodyHalf, 0);
        parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid" });
      }
      if (comp === "varResistor") {
        // Diagonal piercing arrow bottom-left to top-right (HKDSE standard)
        const s0 = tr(-bodyHalf * 0.72, bh + 6 * sc);
        const s1 = tr(bodyHalf * 0.78, -(bh + 6.5 * sc));
        parts.lines.push({ x1: s0.x, y1: s0.y, x2: s1.x, y2: s1.y, style: "solid" });
        pushOpenArrowHead(parts, s1.x, s1.y, s1.x - s0.x, s1.y - s0.y, 6.5 * sc, 3.2 * sc, 1);
        labelClear = bh + 16 * sc;
      }
    }
    pushLead(-totalLen / 2, -bodyHalf);
    pushLead(bodyHalf, totalLen / 2);
  } else if (comp === "cell" || comp === "battery") {
    const count = comp === "battery" ? item.cells || 2 : 1;
    const dir = item.reverse ? -1 : 1;
    const plateGap = 5.5 * sc;
    const pairGap = 7.5 * sc;
    const longH = 13.5 * sc;
    const shortH = 7 * sc;
    const span = count * plateGap + (count - 1) * pairGap;
    bodyHalf = span / 2;
    labelClear = longH + 11;
    for (let i = 0; i < count; i++) {
      const u0 = -bodyHalf + i * (plateGap + pairGap);
      const uLong = dir === 1 ? u0 : u0 + plateGap;
      const uShort = dir === 1 ? u0 + plateGap : u0;
      const la = tr(uLong, -longH);
      const lb = tr(uLong, longH);
      parts.lines.push({ x1: la.x, y1: la.y, x2: lb.x, y2: lb.y, style: "solid", strokeMult: 1 });
      const sa = tr(uShort, -shortH);
      const sb = tr(uShort, shortH);
      parts.lines.push({ x1: sa.x, y1: sa.y, x2: sb.x, y2: sb.y, style: "solid", strokeMult: 2.1, cap: "butt" });
      if (i < count - 1) {
        const ga = tr(u0 + plateGap, 0);
        const gb = tr(u0 + plateGap + pairGap, 0);
        parts.lines.push({ x1: ga.x, y1: ga.y, x2: gb.x, y2: gb.y, style: "dashed", strokeMult: 0.9 });
      }
    }
    if (item.polarity) {
      const plusPos = tr(dir === 1 ? -bodyHalf - 7 * sc : bodyHalf + 7 * sc, -longH + 2);
      const minusPos = tr(dir === 1 ? bodyHalf + 7 * sc : -bodyHalf - 7 * sc, -longH + 2);
      parts.texts.push({ x: plusPos.x, y: plusPos.y, text: "+", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
      parts.texts.push({ x: minusPos.x, y: minusPos.y, text: "−", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
    }
    pushLead(-totalLen / 2, -bodyHalf);
    pushLead(bodyHalf, totalLen / 2);
  } else if (comp === "bulb") {
    const r = 13 * sc;
    bodyHalf = r;
    labelClear = r + 11;
    parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1 });
    if (item.bulbStyle === "cross") {
      const d = r * 0.7071;
      const p1 = tr(-d, -d), p2 = tr(d, d), p3 = tr(d, -d), p4 = tr(-d, d);
      parts.lines.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, style: "solid" });
      parts.lines.push({ x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y, style: "solid" });
    } else {
      // HKDSE standard filament loop inside circle
      const loopR = r * 0.42;
      const a = tr(-r, 0), b = tr(-loopR, 0);
      const c = tr(loopR, 0), d = tr(r, 0);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid" });
      parts.lines.push({ x1: c.x, y1: c.y, x2: d.x, y2: d.y, style: "solid" });
      // Semicircle filament arch in local -v (upward for horizontal bulb)
      const pts = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const theta = Math.PI - (i / steps) * Math.PI;
        pts.push(tr(Math.cos(theta) * loopR, -Math.sin(theta) * loopR));
      }
      parts.polylines.push({ points: pts, closed: false, style: "solid" });
    }
    pushLead(-totalLen / 2, -bodyHalf);
    pushLead(bodyHalf, totalLen / 2);
  } else if (comp === "ammeter" || comp === "voltmeter" || comp === "galvanometer") {
    const r = 13.5 * sc;
    bodyHalf = r;
    labelClear = r + 11;
    parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1 });
    const glyph = comp === "ammeter" ? "A" : comp === "voltmeter" ? "V" : "G";
    parts.texts.push({
      x: mx,
      y: my,
      text: glyph,
      size: 14 * sc,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
    });
    pushLead(-totalLen / 2, -bodyHalf);
    pushLead(bodyHalf, totalLen / 2);
  } else if (comp === "ac") {
    if (item.acStyle === "terminals") {
      bodyHalf = 13 * sc;
      labelClear = 14 * sc;
      const tL = tr(-bodyHalf, 0);
      const tR = tr(bodyHalf, 0);
      parts.circles.push({ cx: tL.x, cy: tL.y, r: 3 * sc, fill: "paper", strokeMult: 1 });
      parts.circles.push({ cx: tR.x, cy: tR.y, r: 3 * sc, fill: "paper", strokeMult: 1 });
      // Sine wave symbol ~ between terminals
      const wavePts = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const u = (t - 0.5) * 11 * sc;
        const v = -Math.sin(t * Math.PI * 2) * 2.8 * sc;
        wavePts.push(tr(u, v));
      }
      parts.polylines.push({ points: wavePts, closed: false, style: "solid" });
      pushLead(-totalLen / 2, -bodyHalf - 3 * sc);
      pushLead(bodyHalf + 3 * sc, totalLen / 2);
    } else {
      const r = 13.5 * sc;
      bodyHalf = r;
      labelClear = r + 11;
      parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1 });
      const wavePts = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const u = (t - 0.5) * r * 1.15;
        const v = -Math.sin(t * Math.PI * 2) * r * 0.28;
        wavePts.push(tr(u, v));
      }
      parts.polylines.push({ points: wavePts, closed: false, style: "solid" });
      pushLead(-totalLen / 2, -bodyHalf);
      pushLead(bodyHalf, totalLen / 2);
    }
  } else if (comp === "switch") {
    bodyHalf = Math.min(totalLen * 0.36, 13 * sc);
    const termR = 2.8 * sc;
    labelClear = 16 * sc;
    const tL = tr(-bodyHalf, 0);
    const tR = tr(bodyHalf, 0);
    if (item.closed) {
      parts.lines.push({ x1: tL.x, y1: tL.y, x2: tR.x, y2: tR.y, style: "solid" });
    } else {
      const leverEnd = tr(bodyHalf * 0.88, -11.5 * sc);
      parts.lines.push({ x1: tL.x, y1: tL.y, x2: leverEnd.x, y2: leverEnd.y, style: "solid" });
    }
    parts.circles.push({ cx: tL.x, cy: tL.y, r: termR, fill: "paper", strokeMult: 1 });
    parts.circles.push({ cx: tR.x, cy: tR.y, r: termR, fill: "paper", strokeMult: 1 });
    pushLead(-totalLen / 2, -bodyHalf - termR);
    pushLead(bodyHalf + termR, totalLen / 2);
  } else if (comp === "capacitor") {
    bodyHalf = 3.5 * sc;
    const hh = 12 * sc;
    labelClear = hh + 11;
    const a1 = tr(-bodyHalf, -hh), a2 = tr(-bodyHalf, hh);
    const b1 = tr(bodyHalf, -hh), b2 = tr(bodyHalf, hh);
    parts.lines.push({ x1: a1.x, y1: a1.y, x2: a2.x, y2: a2.y, style: "solid", strokeMult: 1.25 });
    parts.lines.push({ x1: b1.x, y1: b1.y, x2: b2.x, y2: b2.y, style: "solid", strokeMult: 1.25 });
    pushLead(-totalLen / 2, -bodyHalf);
    pushLead(bodyHalf, totalLen / 2);
  } else if (comp === "diode") {
    bodyHalf = 9 * sc;
    const hh = 9 * sc;
    labelClear = hh + 11;
    parts.polygons.push({
      points: [tr(-bodyHalf, -hh), tr(bodyHalf, 0), tr(-bodyHalf, hh)],
      fill: "paper",
      stroke: "ink",
      style: "solid",
    });
    const b1 = tr(bodyHalf, -hh), b2 = tr(bodyHalf, hh);
    parts.lines.push({ x1: b1.x, y1: b1.y, x2: b2.x, y2: b2.y, style: "solid", strokeMult: 1.2 });
    pushLead(-totalLen / 2, -bodyHalf);
    pushLead(bodyHalf, totalLen / 2);
  }

  if (item.label) {
    const sign = resolveSideSign(item.labelSide, ux, uy, -1);
    const dist = num(item.labelOffset, labelClear);
    const lp = tr(0, sign * dist);
    parts.texts.push({
      x: lp.x,
      y: lp.y,
      text: item.label,
      size: num(item.labelSize, 14),
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: true,
    });
  }
  return parts;
}

export function normalizeWire(raw) {
  const ctx = "addWire";
  let pts = [];
  if (Array.isArray(raw.points) && raw.points.length >= 2) {
    pts = raw.points.map((p, i) => {
      if (Array.isArray(p) && p.length >= 2) {
        return { x: reqNum(p[0], `points[${i}][0]`, ctx), y: reqNum(p[1], `points[${i}][1]`, ctx) };
      }
      if (p && typeof p === "object") {
        return { x: reqNum(p.x, `points[${i}].x`, ctx), y: reqNum(p.y, `points[${i}].y`, ctx) };
      }
      throw new Error(`${ctx}: points[${i}] must be [x,y] or {x,y}`);
    });
  } else if (raw.x1 != null && raw.y1 != null && raw.x2 != null && raw.y2 != null) {
    const x1 = reqNum(raw.x1, "x1", ctx);
    const y1 = reqNum(raw.y1, "y1", ctx);
    const x2 = reqNum(raw.x2, "x2", ctx);
    const y2 = reqNum(raw.y2, "y2", ctx);
    const route = String(raw.route || "direct").toLowerCase();
    if (route === "hv" && Math.abs(x2 - x1) > 1e-6 && Math.abs(y2 - y1) > 1e-6) {
      pts = [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }];
    } else if (route === "vh" && Math.abs(x2 - x1) > 1e-6 && Math.abs(y2 - y1) > 1e-6) {
      pts = [{ x: x1, y: y1 }, { x: x1, y: y2 }, { x: x2, y: y2 }];
    } else {
      pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    }
  } else {
    throw new Error(`${ctx}: provide points:[[x,y],...] (≥2) or (x1,y1,x2,y2)`);
  }

  const item = {
    kind: "wire",
    points: pts,
    style: cleanStyle(raw.style, "solid"),
  };
  copyPhysicsMeta(item, raw);
  if (raw.startDot === true) item.startDot = true;
  if (raw.endDot === true) item.endDot = true;
  if (Array.isArray(raw.dots)) {
    item.dots = raw.dots.map((i) => Number(i)).filter((i) => Number.isInteger(i) && i >= 0 && i < pts.length);
  }
  if (raw.currentArrow != null && raw.currentArrow !== false) {
    if (typeof raw.currentArrow === "object") {
      item.currentArrow = {
        segment: Math.max(0, Math.min(pts.length - 2, Math.floor(num(raw.currentArrow.segment, 0)))),
        t: Math.min(0.9, Math.max(0.1, num(raw.currentArrow.t, 0.5))),
        dir: raw.currentArrow.dir === "reverse" || raw.currentArrow.dir === -1 ? -1 : 1,
        label: cleanStr(raw.currentArrow.label),
        labelSide: raw.currentArrow.labelSide,
      };
    } else {
      const dir = String(raw.currentArrow).toLowerCase() === "reverse" ? -1 : 1;
      item.currentArrow = {
        segment: 0,
        t: 0.5,
        dir,
        label: cleanStr(raw.label),
        labelSide: raw.labelSide,
      };
    }
  }
  return item;
}

export function wireParts(item) {
  const parts = emptyParts();
  const pts = item.points || [];
  if (pts.length < 2) return parts;
  parts.polylines.push({
    points: pts.map((p) => ({ x: p.x, y: p.y })),
    closed: false,
    style: item.style || "solid",
  });
  const dotIdx = new Set(item.dots || []);
  if (item.startDot) dotIdx.add(0);
  if (item.endDot) dotIdx.add(pts.length - 1);
  for (const idx of dotIdx) {
    const p = pts[idx];
    if (p) parts.circles.push({ cx: p.x, cy: p.y, r: 2.8, fill: "ink", strokeMult: 0 });
  }
  if (item.currentArrow) {
    const ca = item.currentArrow;
    const i = Math.max(0, Math.min(pts.length - 2, ca.segment || 0));
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len > 1e-6) {
      const t = ca.t != null ? ca.t : 0.5;
      const mx = a.x + dx * t;
      const my = a.y + dy * t;
      const ux = (dx / len) * (ca.dir === -1 ? -1 : 1);
      const uy = (dy / len) * (ca.dir === -1 ? -1 : 1);
      pushFilledArrowHead(parts, mx + ux * 4, my + uy * 4, ux, uy, 8, 3.2);
      if (ca.label) {
        const sign = resolveSideSign(ca.labelSide, dx / len, dy / len, -1);
        parts.texts.push({
          x: mx + (-dy / len) * sign * 14,
          y: my + (dx / len) * sign * 14,
          text: ca.label,
          size: 14,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
    }
  }
  return parts;
}
