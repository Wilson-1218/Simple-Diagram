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
  "rheostat",
  "thermistor",
  "bulb",
  "switch",
  "ammeter",
  "voltmeter",
  "galvanometer",
  "capacitor",
  "diode",
  "fuse",
  "transformer",
  "photocell",
  "xrayTube",
  "ground",
  "terminal",
  "junction",
  "box",
]);

const COMPONENT_ALIASES = {
  variableresistor: "varResistor",
  varresistor: "varResistor",
  potentiometer: "rheostat",
  slidingrheostat: "rheostat",
  potdivider: "rheostat",
  phototube: "photocell",
  photoelectriccell: "photocell",
  xray: "xrayTube",
  xraytube: "xrayTube",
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
    const ways = Math.round(num(raw.ways, 1));
    if (ways === 2 || ways === 3) {
      item.ways = ways;
      item.position = Math.max(0, Math.min(ways - 1, Math.round(num(raw.position, 0))));
      if (Array.isArray(raw.contacts)) item.contacts = raw.contacts.map((c) => String(c));
    }
    if (raw.ganged === true) item.ganged = true;
  }
  if (comp === "rheostat") {
    item.wiperPos = Math.min(0.85, Math.max(0.15, num(raw.wiperPos, 0.5)));
    item.wiperSide = raw.wiperSide === "below" ? "below" : "above";
    item.wiperLead = Math.max(8, num(raw.wiperLead, 18));
    const wl = cleanStr(raw.wiperLabel);
    if (wl) item.wiperLabel = wl;
  }
  if (comp === "ammeter" || comp === "voltmeter" || comp === "galvanometer") {
    const ml = cleanStr(raw.meterLabel);
    if (ml) item.meterLabel = ml;
    if (raw.polarity === true) item.polarity = true;
    if (raw.reverse === true) item.reverse = true;
  }
  if (comp === "transformer") {
    item.primaryTurns = Math.max(2, Math.min(8, Math.round(num(raw.primaryTurns, 4))));
    item.secondaryTurns = Math.max(2, Math.min(8, Math.round(num(raw.secondaryTurns, 4))));
    if (raw.centerTap === true) item.centerTap = true;
    if (raw.dualSecondary === true) item.dualSecondary = true;
    const pl = cleanStr(raw.primaryLabel);
    const sl = cleanStr(raw.secondaryLabel);
    if (pl) item.primaryLabel = pl;
    if (sl) item.secondaryLabel = sl;
  }
  if (comp === "photocell" || comp === "xrayTube") {
    if (raw.reverse === true) item.reverse = true;
    const cl = cleanStr(raw.cathodeLabel);
    const al = cleanStr(raw.anodeLabel);
    if (cl) item.cathodeLabel = cl;
    if (al) item.anodeLabel = al;
    if (comp === "photocell") {
      if (raw.lightArrow === true) item.lightArrow = true;
      const ll = cleanStr(raw.lightLabel);
      if (ll) item.lightLabel = ll;
    }
  }
  if (comp === "switch" && raw.switchStyle === "exam") {
    item.switchStyle = "exam";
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

  if (
    comp === "resistor" ||
    comp === "varResistor" ||
    comp === "rheostat" ||
    comp === "thermistor" ||
    comp === "fuse" ||
    comp === "box"
  ) {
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
      if (comp === "thermistor") {
        // IEC hockey-stick line crossing resistor body
        const p0 = tr(-bodyHalf * 0.85, bh + 5 * sc);
        const p1 = tr(-bodyHalf * 0.45, bh + 5 * sc);
        const p2 = tr(bodyHalf * 0.65, -(bh + 5 * sc));
        parts.polylines.push({ points: [p0, p1, p2], closed: false, style: "solid" });
        labelClear = bh + 15 * sc;
      }
      if (comp === "rheostat") {
        // 3-terminal sliding wiper perpendicular to resistor body
        const wPos = -bodyHalf + num(item.wiperPos, 0.5) * (2 * bodyHalf);
        const wSign = item.wiperSide === "below" ? 1 : -1;
        const wLen = num(item.wiperLead, 18) * sc;
        const tip = tr(wPos, wSign * bh);
        const stemEnd = tr(wPos, wSign * (bh + wLen));
        parts.lines.push({ x1: stemEnd.x, y1: stemEnd.y, x2: tip.x, y2: tip.y, style: "solid" });
        pushFilledArrowHead(parts, tip.x, tip.y, tip.x - stemEnd.x, tip.y - stemEnd.y, 6.5 * sc, 3 * sc);
        if (item.wiperLabel) {
          const wl = tr(wPos + 9 * sc, wSign * (bh + wLen * 0.55));
          parts.texts.push({ x: wl.x, y: wl.y, text: item.wiperLabel, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: true });
        }
        labelClear = bh + (wSign === -1 ? 14 : 12) * sc;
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
    const glyph = item.meterLabel || (comp === "ammeter" ? "A" : comp === "voltmeter" ? "V" : "G");
    parts.texts.push({
      x: mx,
      y: my,
      text: glyph,
      size: (glyph.length > 1 ? 11.5 : 14) * sc,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
    });
    if (item.polarity) {
      const dir = item.reverse ? -1 : 1;
      const pPos = tr(dir === 1 ? -r - 7 * sc : r + 7 * sc, -9 * sc);
      const mPos = tr(dir === 1 ? r + 7 * sc : -r - 7 * sc, -9 * sc);
      parts.texts.push({ x: pPos.x, y: pPos.y, text: "+", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
      parts.texts.push({ x: mPos.x, y: mPos.y, text: "−", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
    }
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
    bodyHalf = Math.min(totalLen * 0.36, 14 * sc);
    const termR = 2.8 * sc;
    const ways = item.ways === 2 || item.ways === 3 ? item.ways : 1;
    labelClear = (ways > 1 ? 22 : 16) * sc;
    const drawPole = (vShift) => {
      const tL = tr(-bodyHalf, vShift);
      if (ways === 1) {
        const tR = tr(bodyHalf, vShift);
        if (item.closed) {
          if (item.switchStyle === "exam") {
            // HKEAA exam closed switch: blade rests cleanly beside the two hollow terminal circles
            const b0 = tr(-bodyHalf, vShift - termR * 1.15);
            const b1 = tr(bodyHalf, vShift - termR * 1.15);
            parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid", strokeMult: 1.15 });
          } else {
            parts.lines.push({ x1: tL.x, y1: tL.y, x2: tR.x, y2: tR.y, style: "solid" });
          }
        } else {
          const leverEnd = tr(bodyHalf * 0.88, vShift - 11.5 * sc);
          parts.lines.push({ x1: tL.x, y1: tL.y, x2: leverEnd.x, y2: leverEnd.y, style: "solid" });
        }
        parts.circles.push({ cx: tL.x, cy: tL.y, r: termR, fill: "paper", strokeMult: 1 });
        parts.circles.push({ cx: tR.x, cy: tR.y, r: termR, fill: "paper", strokeMult: 1 });
        if (vShift === 0) {
          pushLead(-totalLen / 2, -bodyHalf - termR);
          pushLead(bodyHalf + termR, totalLen / 2);
        }
      } else {
        const yOffsets = ways === 2 ? [-10 * sc, 10 * sc] : [-12 * sc, 0, 12 * sc];
        const pos = Math.max(0, Math.min(ways - 1, item.position || 0));
        const target = tr(bodyHalf, vShift + yOffsets[pos]);
        parts.lines.push({ x1: tL.x, y1: tL.y, x2: target.x, y2: target.y, style: "solid" });
        parts.circles.push({ cx: tL.x, cy: tL.y, r: termR, fill: "paper", strokeMult: 1 });
        for (let i = 0; i < yOffsets.length; i++) {
          const ct = tr(bodyHalf, vShift + yOffsets[i]);
          parts.circles.push({ cx: ct.x, cy: ct.y, r: termR, fill: "paper", strokeMult: 1 });
          const leadOut = tr(totalLen / 2, vShift + yOffsets[i]);
          if (totalLen / 2 - (bodyHalf + termR) > 1) {
            const leadIn = tr(bodyHalf + termR, vShift + yOffsets[i]);
            parts.lines.push({ x1: leadIn.x, y1: leadIn.y, x2: leadOut.x, y2: leadOut.y, style: "solid" });
          }
          if (vShift === 0 && Array.isArray(item.contacts) && item.contacts[i]) {
            const cl = tr(bodyHalf + 10 * sc, vShift + yOffsets[i] - 7 * sc);
            parts.texts.push({ x: cl.x, y: cl.y, text: item.contacts[i], size: 11.5, anchor: "middle", baseline: "middle", italicIfPlain: false });
          }
        }
        if (vShift === 0) pushLead(-totalLen / 2, -bodyHalf - termR);
      }
    };
    drawPole(0);
    if (item.ganged) {
      const gap = (ways > 1 ? 30 : 20) * sc;
      drawPole(gap);
      const g0 = tr(0, -4 * sc);
      const g1 = tr(0, gap - 4 * sc);
      parts.lines.push({ x1: g0.x, y1: g0.y, x2: g1.x, y2: g1.y, style: "dashed", strokeMult: 0.85 });
    }
  } else if (comp === "transformer") {
    // Primary coil on -u side, vertical laminated iron core || in center, secondary coil(s) on +u side
    const hh = 24 * sc;
    const coreGap = 3.2 * sc;
    const coilOffset = 7.5 * sc;
    const coilR = 5.5 * sc;
    bodyHalf = coilOffset + coilR + 4 * sc;
    labelClear = hh + 14;

    // Laminated iron core bars (||)
    for (const uCore of [-coreGap / 2, coreGap / 2]) {
      const a = tr(uCore, -hh);
      const b = tr(uCore, hh);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 1.25 });
    }

    const drawWinding = (sideSign, vTop, vBot, turns) => {
      const uEdge = sideSign * coilOffset;
      const step = (vBot - vTop) / turns;
      const rArc = Math.min(coilR, step * 0.55);
      for (let i = 0; i < turns; i++) {
        const vc = vTop + (i + 0.5) * step;
        const pts = [];
        for (let k = 0; k <= 10; k++) {
          const ang = -Math.PI / 2 + (k / 10) * Math.PI;
          const u = uEdge - sideSign * Math.cos(ang) * rArc;
          const v = vc + Math.sin(ang) * (step * 0.5);
          pts.push(tr(u, v));
        }
        parts.polylines.push({ points: pts, closed: false, style: "solid" });
      }
      // Top & bottom horizontal leads out to ±totalLen/2
      const uOut = sideSign * (totalLen / 2);
      const t0 = tr(uEdge, vTop), t1 = tr(uOut, vTop);
      const b0 = tr(uEdge, vBot), b1 = tr(uOut, vBot);
      parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid" });
      parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid" });
    };

    drawWinding(-1, -hh * 0.85, hh * 0.85, item.primaryTurns || 4);
    if (item.dualSecondary) {
      drawWinding(1, -hh * 0.9, -hh * 0.12, Math.max(2, Math.round((item.secondaryTurns || 4) / 2)));
      drawWinding(1, hh * 0.12, hh * 0.9, Math.max(2, Math.round((item.secondaryTurns || 4) / 2)));
    } else {
      drawWinding(1, -hh * 0.85, hh * 0.85, item.secondaryTurns || 4);
      if (item.centerTap) {
        const c0 = tr(coilOffset, 0);
        const c1 = tr(totalLen / 2, 0);
        parts.lines.push({ x1: c0.x, y1: c0.y, x2: c1.x, y2: c1.y, style: "solid" });
        parts.circles.push({ cx: c0.x, cy: c0.y, r: 2.2 * sc, fill: "ink", strokeMult: 0 });
      }
    }
    if (item.primaryLabel) {
      const lp = tr(-coilOffset - 12 * sc, 0);
      parts.texts.push({ x: lp.x, y: lp.y, text: item.primaryLabel, size: 12.5, anchor: "end", baseline: "middle", italicIfPlain: true });
    }
    if (item.secondaryLabel) {
      const lp = tr(coilOffset + 12 * sc, 0);
      parts.texts.push({ x: lp.x, y: lp.y, text: item.secondaryLabel, size: 12.5, anchor: "start", baseline: "middle", italicIfPlain: true });
    }
  } else if (comp === "photocell") {
    const r = 20 * sc;
    const dir = item.reverse ? -1 : 1;
    bodyHalf = r;
    labelClear = r + 13;
    parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1.15, z: 1 });
    // Bold HKEAA curved photocathode arc well inside the -dir side
    const cathPts = [];
    const cathR = r * 0.48;
    for (let i = 0; i <= 20; i++) {
      const ang = -Math.PI * 0.36 + (i / 20) * Math.PI * 0.72;
      const u = -dir * Math.cos(ang) * cathR - dir * r * 0.06;
      const v = Math.sin(ang) * cathR;
      cathPts.push(tr(u, v));
    }
    parts.polylines.push({ points: cathPts, closed: false, style: "solid", strokeMult: 2.35, z: 3 });
    const cLead0 = tr(-dir * r, 0);
    const cLead1 = tr(-dir * (cathR + r * 0.06), 0);
    parts.lines.push({ x1: cLead0.x, y1: cLead0.y, x2: cLead1.x, y2: cLead1.y, style: "solid", strokeMult: 1.1, z: 2 });
    // Crisp small hollow circular anode ring on +dir side (authentic HKDSE symbol)
    const anodeU = dir * r * 0.34;
    const anodeR = 2.8 * sc;
    const aLead0 = tr(dir * r, 0);
    const aLead1 = tr(anodeU + dir * anodeR, 0);
    parts.lines.push({ x1: aLead0.x, y1: aLead0.y, x2: aLead1.x, y2: aLead1.y, style: "solid", strokeMult: 1.1, z: 2 });
    const ac = tr(anodeU, 0);
    parts.circles.push({ cx: ac.x, cy: ac.y, r: anodeR, fill: "paper", stroke: "ink", strokeMult: 1.3, z: 4 });
    // Interior labels C and A with ample breathing room from both glass rim and electrodes
    if (item.cathodeLabel) {
      const cl = tr(-dir * r * 0.24, -r * 0.57);
      parts.texts.push({ x: cl.x, y: cl.y, text: item.cathodeLabel, size: 11.5, anchor: "middle", baseline: "middle", italic: true, z: 10 });
    }
    if (item.anodeLabel) {
      const al = tr(dir * r * 0.34, r * 0.48);
      parts.texts.push({ x: al.x, y: al.y, text: item.anodeLabel, size: 11.5, anchor: "middle", baseline: "middle", italic: true, z: 10 });
    }
    if (item.lightArrow) {
      // Crisp 2-cycle wavy photon arrow terminating cleanly OUTSIDE the glass rim (never slashing labels!)
      const wPts = [];
      const wStartU = dir * r * 2.15;
      const wStartV = -r * 1.45;
      const wEndU = dir * r * 0.82;
      const wEndV = -r * 0.78;
      const wDx = wEndU - wStartU;
      const wDy = wEndV - wStartV;
      const wLen = Math.hypot(wDx, wDy) || 1;
      const wNx = -wDy / wLen;
      const wNy = wDx / wLen;
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const amp = t > 0.06 && t < 0.82 ? Math.sin(((t - 0.06) / 0.76) * Math.PI * 4) * 2.6 * sc : 0;
        wPts.push(tr(wStartU + wDx * t + wNx * amp, wStartV + wDy * t + wNy * amp));
      }
      parts.polylines.push({ points: wPts, closed: false, style: "solid", strokeMult: 1.15, z: 5 });
      const wt = wPts[wPts.length - 1];
      const wp = wPts[wPts.length - 3];
      pushFilledArrowHead(parts, wt.x, wt.y, wt.x - wp.x, wt.y - wp.y, 7.5 * sc, 2.8 * sc);
      if (item.lightLabel) {
        const ll = tr(wStartU + dir * 4 * sc, wStartV - 10 * sc);
        parts.texts.push({ x: ll.x, y: ll.y, text: item.lightLabel, size: 12, anchor: "middle", baseline: "middle", italic: false, z: 10 });
      }
    }
    pushLead(-totalLen / 2, -bodyHalf);
    pushLead(bodyHalf, totalLen / 2);
  } else if (comp === "xrayTube") {
    // Authentic HKDSE X-ray tube (2012 P1A Q34 style):
    // Rounded-rectangle (stadium) evacuated bulb, dual-wire heated cathode filament F + focusing cup,
    // internal beveled copper anode block + distinct angled tungsten target T.
    const hw = 31 * sc;
    const hh = 19.5 * sc;
    const cr = 14 * sc;
    bodyHalf = hw;
    labelClear = hh + 14;
    // Stadium rounded-rectangle glass envelope
    const envPts = [];
    const arcPts = (cx0, cy0, r0, a0, a1, n0) => {
      for (let i = 0; i <= n0; i++) {
        const a = a0 + ((a1 - a0) * i) / n0;
        envPts.push(tr(cx0 + Math.cos(a) * r0, cy0 + Math.sin(a) * r0));
      }
    };
    arcPts(hw - cr, -hh + cr, cr, -Math.PI / 2, 0, 8);
    arcPts(hw - cr, hh - cr, cr, 0, Math.PI / 2, 8);
    arcPts(-hw + cr, hh - cr, cr, Math.PI / 2, Math.PI, 8);
    arcPts(-hw + cr, -hh + cr, cr, Math.PI, Math.PI * 1.5, 8);
    parts.polygons.push({ points: envPts, fill: "paper", stroke: "ink", strokeMult: 1.2, z: 1 });

    // Dual parallel heater leads exiting left with crisp hollow AC terminal circles (2012 Q34 style)
    const leadV = 4.2 * sc;
    const cupX = -hw * 0.44;
    const acTermR = 2.1 * sc;
    for (const sv of [-1, 1]) {
      const p0 = tr(-totalLen / 2 + acTermR, sv * leadV);
      const p1 = tr(cupX - 1.5 * sc, sv * leadV);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 1.05, z: 2 });
      const tc = tr(-totalLen / 2, sv * leadV);
      parts.circles.push({ cx: tc.x, cy: tc.y, r: acTermR, fill: "paper", stroke: "ink", strokeMult: 1.05, z: 4 });
    }
    // Coiled cathode filament F bridging the two heater leads
    const filPts = [
      tr(cupX - 1.5 * sc, -leadV),
      tr(cupX + 2.5 * sc, -leadV * 0.55),
      tr(cupX - 0.5 * sc, 0),
      tr(cupX + 2.5 * sc, leadV * 0.55),
      tr(cupX - 1.5 * sc, leadV),
    ];
    parts.polylines.push({ points: filPts, closed: false, style: "solid", strokeMult: 1.1, z: 3 });
    // Concave U-shaped focusing cup around filament
    const cupPts = [
      tr(cupX + 5.5 * sc, -leadV * 1.65),
      tr(cupX - 4.0 * sc, -leadV * 1.65),
      tr(cupX - 4.0 * sc, leadV * 1.65),
      tr(cupX + 5.5 * sc, leadV * 1.65),
    ];
    parts.polylines.push({ points: cupPts, closed: false, style: "solid", strokeMult: 1.35, z: 3 });

    // Internal beveled copper anode block (strictly inside glass wall) + right stem
    const axL = hw * 0.16;
    const axR = hw * 0.72;
    const ah = 6.2 * sc;
    parts.polygons.push({
      points: [
        tr(axL, -ah),
        tr(axR, -ah),
        tr(axR, ah),
        tr(axL + 2 * ah, ah),
      ],
      fill: "#dcdcdc",
      stroke: "ink",
      strokeMult: 1.1,
      z: 2,
    });
    // Recessed tungsten target slug T embedded flush along the middle 72% of the 45° bevel face (inward into copper, 0px overhang!)
    const invS2 = Math.SQRT1_2;
    const bLen = 2 * ah * Math.SQRT2;
    const u0 = bLen * 0.16;
    const u1 = bLen * 0.84;
    const tIn = 2.4 * sc; // thickness strictly inward along (+1/√2, -1/√2)
    const bevelPt = (sAlong, sInward) =>
      tr(axL + (sAlong + sInward) * invS2, -ah + (sAlong - sInward) * invS2);
    parts.polygons.push({
      points: [
        bevelPt(u0, 0),
        bevelPt(u1, 0),
        bevelPt(u1, tIn),
        bevelPt(u0, tIn),
      ],
      fill: "#262626",
      stroke: "ink",
      strokeMult: 0.75,
      z: 3,
    });
    // Anode rod extending cleanly from block center out to right terminal
    const ar0 = tr(axR, 0), ar1 = tr(totalLen / 2, 0);
    parts.lines.push({ x1: ar0.x, y1: ar0.y, x2: ar1.x, y2: ar1.y, style: "solid", strokeMult: 1.25, z: 2 });

    if (item.cathodeLabel) {
      const fl = tr(cupX + 1 * sc, -hh * 0.62);
      parts.texts.push({ x: fl.x, y: fl.y, text: item.cathodeLabel, size: 12.5, anchor: "middle", baseline: "middle", italic: true, z: 10 });
    }
    if (item.anodeLabel) {
      const tl = tr(axL + ah * 0.35, ah + 5.2 * sc);
      parts.texts.push({ x: tl.x, y: tl.y, text: item.anodeLabel, size: 12.5, anchor: "middle", baseline: "middle", italic: true, z: 10 });
    }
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
    if (route === "outerleft" || route === "outer-left") {
      const ox = Math.min(x1, x2) - Math.max(8, num(raw.outerOffset, 18));
      pts = [{ x: x1, y: y1 }, { x: ox, y: y1 }, { x: ox, y: y2 }, { x: x2, y: y2 }];
    } else if (route === "outerright" || route === "outer-right") {
      const ox = Math.max(x1, x2) + Math.max(8, num(raw.outerOffset, 18));
      pts = [{ x: x1, y: y1 }, { x: ox, y: y1 }, { x: ox, y: y2 }, { x: x2, y: y2 }];
    } else if (route === "hv" && Math.abs(x2 - x1) > 1e-6 && Math.abs(y2 - y1) > 1e-6) {
      pts = [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }];
    } else if (route === "vh" && Math.abs(x2 - x1) > 1e-6 && Math.abs(y2 - y1) > 1e-6) {
      pts = [{ x: x1, y: y1 }, { x: x1, y: y2 }, { x: x2, y: y2 }];
    } else if (route === "curved" || route === "arc") {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const off = num(raw.curveOffset, Math.min(36, len * 0.22));
      const cx = mx + (-dy / len) * off;
      const cy = my + (dx / len) * off;
      const steps = 16;
      pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        pts.push({
          x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
          y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
        });
      }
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
  if (raw.doubleWall === true) {
    item.doubleWall = true;
    item.tubeWidth = Math.max(2.5, num(raw.tubeWidth, 4.8));
  }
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
  if (item.doubleWall) {
    const tw = num(item.tubeWidth, 4.8);
    parts.polylines.push({
      points: pts.map((p) => ({ x: p.x, y: p.y })),
      closed: false,
      style: "solid",
      stroke: "ink",
      linecap: "butt",
      strokeMult: Math.max(2.8, tw * 0.72),
      z: 1,
    });
    parts.polylines.push({
      points: pts.map((p) => ({ x: p.x, y: p.y })),
      closed: false,
      style: "solid",
      stroke: "#ffffff",
      linecap: "square",
      strokeMult: Math.max(1.5, tw * 0.42),
      z: 2,
    });
  } else {
    parts.polylines.push({
      points: pts.map((p) => ({ x: p.x, y: p.y })),
      closed: false,
      style: item.style || "solid",
      halo: item.halo === true,
    });
  }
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
