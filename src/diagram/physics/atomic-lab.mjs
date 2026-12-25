/**
 * HKDSE Physics Atomic, Particle, Rotation & Oscilloscope primitives:
 * - rotationArrow: curved CW/CCW arc arrow (2D or 3D elliptical wrap around axis)
 * - particle: standalone circled symbol (+, -, in ×, out •, neutral, dot)
 * - energyLevels: atomic energy level diagram with scaled bars + transition arrows
 * - cro: oscilloscope / ultrasound A-scan screen with graticule grid + trace
 */

import {
  DEG,
  cleanColor,
  cleanStr,
  cleanStyle,
  copyPhysicsMeta,
  emptyParts,
  frameTransform,
  num,
  pushFilledArrowHead,
  pushOpenArrowHead,
  reqNum,
} from "./core.mjs";

export function normalizeRotationArrow(raw) {
  const ctx = "addRotationArrow";
  const dir = String(raw.dir || raw.direction || "cw").trim().toLowerCase() === "ccw" ? "ccw" : "cw";
  const rawVar = String(raw.variant != null ? raw.variant : raw.style === "ribbon3d" ? "ribbon3d" : "").trim().toLowerCase();
  const isRibbon = rawVar === "ribbon3d" || rawVar === "ribbon" || rawVar === "3d";
  const item = {
    kind: "rotationArrow",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    r: Math.max(6, num(raw.r != null ? raw.r : raw.radius, 24)),
    startDeg: num(raw.startDeg, -60),
    sweepDeg: Math.max(20, Math.min(340, num(raw.sweepDeg, 220))),
    dir,
    tilt3d: Math.max(0, Math.min(0.85, num(raw.tilt3d, 0))),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    style: isRibbon ? "solid" : cleanStyle(raw.style, "solid"),
  };
  if (isRibbon) {
    item.variant = "ribbon3d";
    if (raw.ribbonWidth != null && Number.isFinite(Number(raw.ribbonWidth))) {
      item.ribbonWidth = Math.max(3, Number(raw.ribbonWidth));
    }
    if (raw.showAxis === true) item.showAxis = true;
  }
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function rotationArrowParts(item) {
  const parts = emptyParts();
  const r = item.r;
  const rad = num(item.deg, 0) * DEG;
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));

  if (item.variant === "ribbon3d") {
    // Compact HKEAA 2019-Q9 style 3D cylindrical ribbon wrapping around horizontal axis
    const rx = r * 0.42;
    const ry = r * 0.78;
    const rw = num(item.ribbonWidth, Math.max(4.0, r * 0.24));
    const sgn = item.dir === "ccw" ? -1 : 1;
    if (item.showAxis) {
      const a0 = tr(-r * 1.15, 0), a1 = tr(r * 1.15, 0);
      parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "dashed", strokeMult: 0.9, z: 1 });
    }
    // Back shaded half-arch (behind the axis, z: -2)
    const backOuter = [];
    const backInner = [];
    const bSteps = 16;
    for (let i = 0; i <= bSteps; i++) {
      const a = Math.PI * 0.68 + (i / bSteps) * Math.PI * 0.82;
      backOuter.push(tr(Math.cos(a) * rx - rw * 0.45, Math.sin(a) * ry * sgn));
      backInner.push(tr(Math.cos(a) * rx + rw * 0.45, Math.sin(a) * ry * sgn));
    }
    parts.polygons.push({
      points: [...backOuter, ...backInner.reverse()],
      fill: "#cccccc",
      stroke: "ink",
      strokeMult: 0.9,
      z: -2,
    });
    // Front bright white curved sweep passing in front of the axis (z: 4) with sharp dart arrowhead
    const fSteps = 18;
    const frontLeft = [];
    const frontRight = [];
    const aEnd = Math.PI * 0.18;
    const aTip = Math.PI * 0.44;
    for (let i = 0; i <= fSteps; i++) {
      const a = -Math.PI * 0.5 + (i / fSteps) * (aEnd + Math.PI * 0.5);
      frontLeft.push(tr(Math.cos(a) * rx - rw * 0.46, Math.sin(a) * ry * sgn));
      frontRight.push(tr(Math.cos(a) * rx + rw * 0.46, Math.sin(a) * ry * sgn));
    }
    const headBaseL = tr(Math.cos(aEnd) * rx - rw * 1.05, Math.sin(aEnd) * ry * sgn);
    const headBaseR = tr(Math.cos(aEnd) * rx + rw * 1.05, Math.sin(aEnd) * ry * sgn);
    const tip = tr(Math.cos(aTip) * rx, Math.sin(aTip) * ry * sgn);
    parts.polygons.push({
      points: [...frontLeft, headBaseL, tip, headBaseR, ...frontRight.reverse()],
      fill: "paper",
      stroke: "ink",
      strokeMult: 1.0,
      z: 4,
    });
    if (item.label) {
      const lp = tr(0, (ry + 15) * sgn);
      parts.texts.push({
        x: lp.x,
        y: lp.y,
        text: item.label,
        size: 13.5,
        anchor: "middle",
        baseline: "middle",
        italic: false,
        z: 10,
      });
    }
    return parts;
  }

  const ry = item.tilt3d > 0 ? r * (1 - item.tilt3d) : r;
  const a0 = num(item.startDeg, -60) * DEG;
  const sweep = num(item.sweepDeg, 220) * DEG * (item.dir === "ccw" ? -1 : 1);
  const steps = Math.max(20, Math.round(Math.abs(sweep) / (6 * DEG)));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const ang = a0 + (i / steps) * sweep;
    pts.push(tr(Math.cos(ang) * r, Math.sin(ang) * ry));
  }
  parts.polylines.push({ points: pts, closed: false, style: item.style || "solid" });
  const tip = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  pushFilledArrowHead(parts, tip.x, tip.y, tip.x - prev.x, tip.y - prev.y, 7.5, 3.2);
  if (item.label) {
    const mid = pts[Math.floor(pts.length / 2)];
    const dx = mid.x - item.x;
    const dy = mid.y - item.y;
    const len = Math.hypot(dx, dy) || 1;
    parts.texts.push({
      x: mid.x + (dx / len) * 14,
      y: mid.y + (dy / len) * 14,
      text: item.label,
      size: 13.5,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: true,
    });
  }
  return parts;
}

const PARTICLE_SYMBOLS = new Set(["+", "-", "in", "out", "neutral", "dot"]);

export function normalizeParticle(raw) {
  const ctx = "addParticle";
  const rawSym = String(raw.symbol != null ? raw.symbol : raw.charge != null ? raw.charge : "+").trim().toLowerCase();
  const symbol =
    rawSym === "+" || rawSym === "pos" || rawSym === "positive"
      ? "+"
      : rawSym === "-" || rawSym === "−" || rawSym === "neg" || rawSym === "negative"
        ? "-"
        : rawSym === "in" || rawSym === "into" || rawSym === "x" || rawSym === "cross"
          ? "in"
          : rawSym === "out" || rawSym === "outofpage"
            ? "out"
            : rawSym === "dot"
              ? "dot"
              : rawSym === "neutral" || rawSym === "0" || rawSym === "empty"
                ? "neutral"
                : rawSym;
  if (!PARTICLE_SYMBOLS.has(symbol)) {
    throw new Error(`${ctx}: unknown symbol "${symbol}". Allowed: +, -, in, out, neutral, dot`);
  }
  const item = {
    kind: "particle",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    r: Math.max(3.5, num(raw.r != null ? raw.r : raw.radius, 9)),
    symbol,
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = String(raw.labelSide);
  return item;
}

export function particleParts(item) {
  const parts = emptyParts();
  const { x, y, r, symbol } = item;
  if (symbol === "dot") {
    parts.circles.push({ cx: x, cy: y, r: Math.max(2.8, r * 0.42), fill: "ink", strokeMult: 0 });
  } else {
    parts.circles.push({ cx: x, cy: y, r, fill: "paper", strokeMult: 1 });
    if (symbol === "+" || symbol === "-") {
      const s = r * 0.52;
      parts.lines.push({ x1: x - s, y1: y, x2: x + s, y2: y, style: "solid", strokeMult: 1.1 });
      if (symbol === "+") {
        parts.lines.push({ x1: x, y1: y - s, x2: x, y2: y + s, style: "solid", strokeMult: 1.1 });
      }
    } else if (symbol === "in") {
      const s = r * 0.62;
      parts.lines.push({ x1: x - s, y1: y - s, x2: x + s, y2: y + s, style: "solid", strokeMult: 1.05 });
      parts.lines.push({ x1: x + s, y1: y - s, x2: x - s, y2: y + s, style: "solid", strokeMult: 1.05 });
    } else if (symbol === "out") {
      parts.circles.push({ cx: x, cy: y, r: Math.max(2.2, r * 0.34), fill: "ink", strokeMult: 0 });
    }
  }
  if (item.label) {
    const side = String(item.labelSide || "above").toLowerCase();
    const off = r + 11;
    const lx = side === "left" ? x - off : side === "right" ? x + off : x;
    const ly = side === "below" ? y + off : side === "above" ? y - off : y;
    parts.texts.push({ x: lx, y: ly, text: item.label, size: 13.5, anchor: "middle", baseline: "middle", italicIfPlain: true });
  }
  return parts;
}

export function normalizeEnergyLevels(raw) {
  const ctx = "addEnergyLevels";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const width = Math.max(60, num(raw.width != null ? raw.width : raw.w, 160));
  const height = Math.max(50, num(raw.height != null ? raw.height : raw.h, 150));
  if (!Array.isArray(raw.levels) || raw.levels.length < 2) {
    throw new Error(`${ctx}: levels must be an array of ≥2 level objects`);
  }
  const levels = raw.levels.map((lv, i) => {
    if (!lv || typeof lv !== "object") throw new Error(`${ctx}: levels[${i}] must be an object`);
    const out = {};
    if (lv.n != null) out.n = String(lv.n);
    if (lv.energy != null && Number.isFinite(Number(lv.energy))) out.energy = Number(lv.energy);
    if (lv.energyText != null) out.energyText = String(lv.energyText);
    if (lv.label != null) out.label = String(lv.label);
    if (lv.yFrac != null && Number.isFinite(Number(lv.yFrac))) out.yFrac = Math.min(1, Math.max(0, Number(lv.yFrac)));
    if (lv.style != null) out.style = cleanStyle(lv.style, "solid");
    return out;
  });
  const transitions = [];
  if (Array.isArray(raw.transitions)) {
    for (let i = 0; i < raw.transitions.length; i++) {
      const tr = raw.transitions[i];
      if (!tr || typeof tr !== "object") continue;
      if (tr.from == null || tr.to == null) continue;
      const row = {
        from: typeof tr.from === "string" ? tr.from.trim() : Number(tr.from),
        to: typeof tr.to === "string" ? tr.to.trim() : Number(tr.to),
        xFrac: tr.xFrac != null && Number.isFinite(Number(tr.xFrac)) ? Math.min(0.92, Math.max(0.08, Number(tr.xFrac))) : null,
        style: cleanStyle(tr.style, "solid"),
      };
      const lab = cleanStr(tr.label);
      if (lab) row.label = lab;
      transitions.push(row);
    }
  }
  const item = {
    kind: "energyLevels",
    x,
    y,
    width,
    height,
    levels,
    transitions,
    showAxis: raw.showAxis === true,
  };
  copyPhysicsMeta(item, raw);
  const axisLabel = cleanStr(raw.axisLabel);
  if (axisLabel) item.axisLabel = axisLabel;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function energyLevelsParts(item) {
  const parts = emptyParts();
  const { x, y, width, height, levels, transitions } = item;
  const energies = levels.map((l) => (Number.isFinite(l.energy) ? l.energy : null));
  const finiteE = energies.filter((e) => e != null);
  const eMin = finiteE.length >= 2 ? Math.min(...finiteE) : 0;
  const eMax = finiteE.length >= 2 ? Math.max(...finiteE) : 1;
  const span = Math.max(1e-9, eMax - eMin);

  const yPos = levels.map((lv, i) => {
    if (lv.yFrac != null) return y + height * (1 - lv.yFrac);
    if (lv.energy != null && finiteE.length >= 2) {
      return y + height * (1 - (lv.energy - eMin) / span);
    }
    return y + height * (1 - i / Math.max(1, levels.length - 1));
  });

  if (item.showAxis) {
    const maxNLen = levels.reduce((m, l) => Math.max(m, String(l.n || "").length), 0);
    const ax = x - Math.max(38, maxNLen * 7.5 + 18);
    parts.lines.push({ x1: ax, y1: y + height + 8, x2: ax, y2: y - 16, style: "solid" });
    pushOpenArrowHead(parts, ax, y - 16, 0, -1, 7, 3.5);
    if (item.axisLabel) {
      parts.texts.push({ x: ax, y: y - 28, text: item.axisLabel, size: 12.5, anchor: "middle", baseline: "middle", italicIfPlain: false });
    }
  }

  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i];
    const ly = yPos[i];
    parts.lines.push({ x1: x, y1: ly, x2: x + width, y2: ly, style: lv.style || "solid", strokeMult: 1.05 });
    if (lv.n != null) {
      parts.texts.push({ x: x - 8, y: ly, text: lv.n, size: 12.5, anchor: "end", baseline: "middle", italicIfPlain: true });
    }
    const rightTxt = lv.energyText || lv.label || (lv.energy != null ? String(lv.energy) : "");
    if (rightTxt) {
      parts.texts.push({ x: x + width + 8, y: ly, text: rightTxt, size: 12.5, anchor: "start", baseline: "middle", italicIfPlain: false });
    }
  }

  const resolveLevelIdx = (ref) => {
    if (typeof ref === "number" && Number.isInteger(ref)) {
      if (ref >= 0 && ref < levels.length) return ref;
      // Fallback: match quantum number n (e.g. from: 3 when levels have n:"n=3" or n:"3")
      const byNum = levels.findIndex((lv) => {
        const s = String(lv.n || "").replace(/^n\s*=\s*/i, "").trim();
        return s !== "" && Number(s) === ref;
      });
      return byNum;
    }
    const s = String(ref || "").trim();
    if (!s) return -1;
    const byExact = levels.findIndex((lv) => String(lv.n || "").trim() === s);
    if (byExact >= 0) return byExact;
    const clean = s.replace(/^n\s*=\s*/i, "").trim();
    const byClean = levels.findIndex((lv) => String(lv.n || "").replace(/^n\s*=\s*/i, "").trim() === clean);
    if (byClean >= 0) return byClean;
    const idx = Number(s);
    return Number.isInteger(idx) && idx >= 0 && idx < levels.length ? idx : -1;
  };

  const tCount = transitions.length;
  for (let i = 0; i < tCount; i++) {
    const tr = transitions[i];
    const iFrom = resolveLevelIdx(tr.from);
    const iTo = resolveLevelIdx(tr.to);
    const y0 = yPos[iFrom];
    const y1 = yPos[iTo];
    if (y0 == null || y1 == null || Math.abs(y1 - y0) < 2) continue;
    const frac = tr.xFrac != null ? tr.xFrac : (i + 1) / (tCount + 1);
    const tx = x + width * frac;
    parts.lines.push({ x1: tx, y1: y0, x2: tx, y2: y1, style: tr.style || "solid", strokeMult: 1 });
    pushFilledArrowHead(parts, tx, y1, 0, y1 - y0, 7, 2.8);
    if (tr.label) {
      parts.texts.push({ x: tx + 10, y: (y0 + y1) / 2, text: tr.label, size: 12.5, anchor: "start", baseline: "middle", italicIfPlain: true });
    }
  }

  if (item.label) {
    parts.texts.push({ x: x + width / 2, y: y - 22, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}

export function normalizeCRO(raw) {
  const ctx = "addCRO";
  const item = {
    kind: "cro",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    width: Math.max(48, num(raw.width != null ? raw.width : raw.w, 160)),
    height: Math.max(36, num(raw.height != null ? raw.height : raw.h, 100)),
    cols: Math.max(2, Math.min(16, Math.round(num(raw.cols, 8)))),
    rows: Math.max(2, Math.min(12, Math.round(num(raw.rows, 4)))),
    rounded: raw.rounded === true,
  };
  copyPhysicsMeta(item, raw);
  if (raw.trace && typeof raw.trace === "object") {
    item.trace = structuredClone(raw.trace);
  }
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  const xLabel = cleanStr(raw.xLabel);
  const yLabel = cleanStr(raw.yLabel);
  if (xLabel) item.xLabel = xLabel;
  if (yLabel) item.yLabel = yLabel;
  return item;
}

export function croParts(item) {
  const parts = emptyParts();
  const { x, y, width, height, cols, rows } = item;
  // Screen frame (sharp rectangle or rounded CRT bezel)
  if (item.rounded) {
    const r = Math.min(12, width * 0.12, height * 0.15);
    const framePts = [];
    const corners = [
      { cx: x + width - r, cy: y + r, a0: -Math.PI / 2, a1: 0 },
      { cx: x + width - r, cy: y + height - r, a0: 0, a1: Math.PI / 2 },
      { cx: x + r, cy: y + height - r, a0: Math.PI / 2, a1: Math.PI },
      { cx: x + r, cy: y + r, a0: Math.PI, a1: Math.PI * 1.5 },
    ];
    for (const c of corners) {
      for (let k = 0; k <= 5; k++) {
        const ang = c.a0 + (k / 5) * (c.a1 - c.a0);
        framePts.push({ x: c.cx + Math.cos(ang) * r, y: c.cy + Math.sin(ang) * r });
      }
    }
    parts.polygons.push({ points: framePts, fill: "paper", stroke: "ink", style: "solid", strokeMult: 1.25 });
  } else {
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
      strokeMult: 1.25,
    });
  }
  // Graticule grid
  for (let c = 1; c < cols; c++) {
    const gx = x + (c / cols) * width;
    const isMid = cols % 2 === 0 && c === cols / 2;
    parts.lines.push({ x1: gx, y1: y, x2: gx, y2: y + height, style: isMid ? "solid" : "dotted", strokeMult: isMid ? 0.65 : 0.45 });
  }
  for (let r = 1; r < rows; r++) {
    const gy = y + (r / rows) * height;
    const isMid = rows % 2 === 0 && r === rows / 2;
    parts.lines.push({ x1: x, y1: gy, x2: x + width, y2: gy, style: isMid ? "solid" : "dotted", strokeMult: isMid ? 0.65 : 0.45 });
  }
  // Optional trace
  const tr = item.trace;
  if (tr && typeof tr === "object") {
    const kind = String(tr.kind || "sine").toLowerCase();
    const cy = y + height / 2;
    if (kind === "spikes") {
      // Ultrasound A-scan baseline + vertical spikes [{ pos: 0..1, height: 0..1, label? }]
      const baseY = y + height * 0.85;
      const pts = [{ x, y: baseY }];
      const spikes = Array.isArray(tr.spikes) ? [...tr.spikes].sort((a, b) => Number(a.pos) - Number(b.pos)) : [];
      const halfW = Math.max(1.5, width * 0.014);
      for (const sp of spikes) {
        const sx = x + Math.min(0.97, Math.max(0.03, num(sp.pos, 0.5))) * width;
        const sh = Math.min(0.8, Math.max(0.05, num(sp.height, 0.5))) * height;
        pts.push({ x: sx - halfW, y: baseY }, { x: sx, y: baseY - sh }, { x: sx + halfW, y: baseY });
        if (sp.label) {
          parts.texts.push({ x: sx, y: baseY - sh - 10, text: String(sp.label), size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
        }
      }
      pts.push({ x: x + width, y: baseY });
      parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
    } else if (kind === "points" && Array.isArray(tr.points) && tr.points.length >= 2) {
      const pts = tr.points.map((p) => ({
        x: x + Math.min(1, Math.max(0, Number(p[0]))) * width,
        y: y + (1 - Math.min(1, Math.max(0, Number(p[1])))) * height,
      }));
      parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
    } else {
      // sine or harmonic sum
      const cycles = num(tr.cycles, 2);
      const amp = num(tr.amplitude, 0.35) * height;
      const phase = num(tr.phaseDeg, 0) * DEG;
      const harmonics = Array.isArray(tr.harmonics) ? tr.harmonics : [{ n: 1, a: 1 }];
      const samples = 96;
      const pts = [];
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        let val = 0;
        for (const h of harmonics) {
          val += num(h.a, 1) * Math.sin(t * cycles * Math.PI * 2 * num(h.n, 1) + num(h.phaseDeg, 0) * DEG + phase);
        }
        pts.push({ x: x + t * width, y: Math.max(y + 1, Math.min(y + height - 1, cy - val * amp)) });
      }
      parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
    }
  }
  if (item.label) {
    parts.texts.push({ x: x + width / 2, y: y - 12, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  if (item.xLabel) {
    parts.texts.push({ x: x + width / 2, y: y + height + 14, text: item.xLabel, size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  if (item.yLabel) {
    parts.texts.push({ x: x - 12, y: y + height / 2, text: item.yLabel, size: 12, anchor: "end", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 3D Benchtop Analog Meter / d.c. Power Supply Housing (meter3D)
// ---------------------------------------------------------------------------

export function normalizeMeter3D(raw) {
  const ctx = "addMeter3D";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const width = Math.max(64, num(raw.width != null ? raw.width : raw.w, 120));
  const height = Math.max(54, num(raw.height != null ? raw.height : raw.h, 94));
  const depth = Math.max(8, num(raw.depth, 26));
  const needleDeg = Math.max(-60, Math.min(60, num(raw.needleDeg, 0)));
  const styleRaw = String(raw.style || "meter").trim().toLowerCase();
  if (styleRaw !== "meter" && styleRaw !== "psu") {
    throw new Error(`${ctx}: unknown style "${raw.style}". Allowed: meter, psu`);
  }
  const isPsu = styleRaw === "psu";
  const defaultTermSide = isPsu ? "left" : "bottom";
  const termSideRaw = String(raw.terminalSide || defaultTermSide).trim().toLowerCase();
  if (termSideRaw !== "bottom" && termSideRaw !== "left") {
    throw new Error(`${ctx}: unknown terminalSide "${raw.terminalSide}". Allowed: bottom, left`);
  }
  const showKnob = isPsu ? raw.showKnob !== false : raw.showKnob === true;
  let terminals = isPsu ? ["", ""] : ["+", "−"];
  if (raw.terminals === false || (Array.isArray(raw.terminals) && raw.terminals.length === 0)) {
    terminals = [];
  } else if (Array.isArray(raw.terminals)) {
    terminals = raw.terminals.map((t) => {
      const s = String(t).trim();
      return s === "-" ? "−" : s;
    });
  }
  const item = {
    kind: "meter3D",
    x,
    y,
    width,
    height,
    depth,
    needleDeg,
    showScale: raw.showScale !== false,
    terminals,
  };
  if (isPsu) item.style = "psu";
  if (showKnob) item.showKnob = true;
  else if (isPsu && raw.showKnob === false) item.showKnob = false;
  if (termSideRaw === "left") item.terminalSide = "left";
  else if (isPsu && raw.terminalSide === "bottom") item.terminalSide = "bottom";
  const title = cleanStr(raw.title);
  if (title) item.title = title;
  const dialLabel = cleanStr(raw.dialLabel);
  if (dialLabel) item.dialLabel = dialLabel;
  if (Array.isArray(raw.scaleLabels) && raw.scaleLabels.length >= 2) {
    item.scaleLabels = raw.scaleLabels.map((s) => String(s).replace(/^-$/, "−"));
  }
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function meter3DParts(item) {
  const parts = emptyParts();
  const { x, y, width, height, depth } = item;
  const ex = depth * 0.78;
  const ey = -depth * 0.45;
  const isPsu = item.style === "psu";
  const showKnob = isPsu ? item.showKnob !== false : item.showKnob === true;
  const terminalSide = item.terminalSide === "left" || (isPsu && item.terminalSide !== "bottom") ? "left" : "bottom";

  // 1. 3D isometric housing faces (top shaded, right side shaded, front light bezel)
  parts.polygons.push({
    points: [
      { x, y },
      { x: x + width, y },
      { x: x + width + ex, y: y + ey },
      { x: x + ex, y: y + ey },
    ],
    fill: "#E2E2E2",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: 10,
  });
  parts.polygons.push({
    points: [
      { x: x + width, y },
      { x: x + width + ex, y: y + ey },
      { x: x + width + ex, y: y + height + ey },
      { x: x + width, y: y + height },
    ],
    fill: "#C4C4C4",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: 10,
  });
  parts.polygons.push({
    points: [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ],
    fill: "#F4F4F4",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.15,
    z: 12,
  });

  // 2. Recessed white analog meter dial window (upper portion of front panel)
  const hasTerms = Array.isArray(item.terminals) && item.terminals.length > 0;
  const padX = Math.max(8, width * 0.085);
  const padTop = Math.max(7, height * 0.09);
  const compactUpperRight = isPsu || terminalSide === "left";
  const dx0 = compactUpperRight ? x + width * 0.34 : x + padX;
  const dialW = compactUpperRight ? width - (dx0 - x) - padX : width - 2 * padX;
  const dy0 = y + padTop;
  const dialH = compactUpperRight
    ? height * (showKnob ? 0.38 : 0.48)
    : showKnob
      ? height * (hasTerms ? 0.40 : 0.46)
      : height * (item.showScale ? (hasTerms ? 0.54 : 0.68) : 0.36);

  if (item.showScale) {
    parts.polygons.push({
      points: [
        { x: dx0, y: dy0 },
        { x: dx0 + dialW, y: dy0 },
        { x: dx0 + dialW, y: dy0 + dialH },
        { x: dx0, y: dy0 + dialH },
      ],
      fill: "#FFFFFF",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.95,
      z: 15,
    });

    // Curved scale arc & radial major/minor ticks
    const cx = dx0 + dialW / 2;
    const pivotY = dy0 + dialH - 3;
    const hasScaleLabels = Array.isArray(item.scaleLabels) && item.scaleLabels.length >= 2;
    const arcR = Math.min(dialW * 0.39, dialH * (hasScaleLabels ? 0.59 : 0.72));
    const spanDeg = 50;
    const aStart = (-90 - spanDeg) * DEG;
    const aEnd = (-90 + spanDeg) * DEG;

    parts.arcs.push({
      cx,
      cy: pivotY,
      r: arcR,
      a0: aStart,
      a1: aEnd,
      ccw: false,
      strokeMult: 0.85,
      z: 18,
    });

    const nTicks = compactUpperRight ? 8 : 10;
    for (let i = 0; i <= nTicks; i++) {
      const ang = aStart + ((aEnd - aStart) * i) / nTicks;
      const isMajor = i % 2 === 0;
      const rIn = arcR - (isMajor ? (compactUpperRight ? 3.8 : 5.0) : (compactUpperRight ? 2.2 : 2.8));
      const rOut = arcR + (isMajor ? 1.2 : 0.4);
      parts.lines.push({
        x1: cx + Math.cos(ang) * rIn,
        y1: pivotY + Math.sin(ang) * rIn,
        x2: cx + Math.cos(ang) * rOut,
        y2: pivotY + Math.sin(ang) * rOut,
        style: "solid",
        strokeMult: isMajor ? 0.85 : 0.6,
        z: 18,
      });
    }

    // Optional scale end/mid labels (kept cleanly inside white dial bezel)
    if (hasScaleLabels) {
      const nLab = item.scaleLabels.length;
      const rLab = arcR + 7.5;
      for (let i = 0; i < nLab; i++) {
        const ang = aStart + ((aEnd - aStart) * i) / (nLab - 1);
        parts.texts.push({
          x: cx + Math.cos(ang) * rLab,
          y: Math.max(dy0 + 7.5, pivotY + Math.sin(ang) * rLab),
          text: item.scaleLabels[i],
          size: 9.0,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
          z: 19,
        });
      }
    }

    // Dial label centered between pivot and arc (behind needle so needle sweeps naturally over dial face)
    if (item.dialLabel) {
      parts.texts.push({
        x: cx,
        y: pivotY - arcR * 0.44,
        text: item.dialLabel,
        size: compactUpperRight ? 10.5 : 12.5,
        bold: true,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: false,
        z: 19,
      });
    }

    // Crisp pointer needle rotated to needleDeg (0 = straight up)
    const nAng = (-90 + num(item.needleDeg, 0)) * DEG;
    const tipR = arcR - 1.5;
    parts.lines.push({
      x1: cx,
      y1: pivotY,
      x2: cx + Math.cos(nAng) * tipR,
      y2: pivotY + Math.sin(nAng) * tipR,
      style: "solid",
      strokeMult: 1.2,
      z: 22,
    });
    // Pivot boss circle
    parts.circles.push({
      cx,
      cy: pivotY,
      r: compactUpperRight ? 2.4 : 3.0,
      fill: "ink",
      strokeMult: 0,
      z: 24,
    });
  } else if (item.dialLabel) {
    // Power supply / digital readout faceplate without analog scale arc
    parts.polygons.push({
      points: [
        { x: dx0, y: dy0 },
        { x: dx0 + dialW, y: dy0 },
        { x: dx0 + dialW, y: dy0 + dialH },
        { x: dx0, y: dy0 + dialH },
      ],
      fill: "#FFFFFF",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
      z: 15,
    });
    parts.texts.push({
      x: dx0 + dialW / 2,
      y: dy0 + dialH / 2,
      text: item.dialLabel,
      size: 13,
      bold: true,
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
      z: 100,
    });
  }

  // 3. Optional 3D circular rotary control knob centered below dial window
  const termBottomY = y + height - Math.max(12, height * 0.14);
  if (showKnob) {
    const kx = compactUpperRight ? dx0 + dialW / 2 : x + width / 2;
    const lowerTop = dy0 + dialH;
    const lowerBot = terminalSide === "bottom" && hasTerms ? termBottomY - 8 : y + height - 4;
    const ky = lowerTop + (lowerBot - lowerTop) * 0.52;
    const kr = Math.min(12.5, Math.max(6.5, (lowerBot - lowerTop) * 0.34, Math.min(width, height) * 0.125));
    // Subtle 3D drop shadow / recessed skirt
    parts.circles.push({ cx: kx + 1.2, cy: ky + 1.4, r: kr, fill: "#B8B8B8", strokeMult: 0, z: 19 });
    // Outer shaded circular dial
    parts.circles.push({ cx: kx, cy: ky, r: kr, fill: "#D8D8D8", strokeMult: 1.0, z: 20 });
    // Inner beveled cap rim
    parts.circles.push({ cx: kx, cy: ky, r: kr * 0.72, fill: "#F0F0F0", strokeMult: 0.75, z: 21 });
    // Pointer tick notch (pointing upper-left ~10:30 o'clock like textbook PSU knob)
    const notchAng = -135 * DEG;
    parts.lines.push({
      x1: kx + Math.cos(notchAng) * (kr * 0.22),
      y1: ky + Math.sin(notchAng) * (kr * 0.22),
      x2: kx + Math.cos(notchAng) * (kr * 0.72),
      y2: ky + Math.sin(notchAng) * (kr * 0.72),
      style: "solid",
      strokeMult: 1.15,
      z: 22,
    });
  }

  // 4. Optional front-panel title (or above top face when PSU / knob+left-terminals fills front panel)
  if (item.title) {
    if (showKnob && compactUpperRight) {
      parts.texts.push({
        x: x + width / 2 + ex * 0.35,
        y: y + ey - 11,
        text: item.title,
        size: 12.5,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: false,
        z: 100,
      });
    } else if (showKnob) {
      parts.texts.push({
        x: x + width / 2 + ex * 0.35,
        y: y + ey - 11,
        text: item.title,
        size: 12,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: false,
        z: 100,
      });
    } else {
      const titleY = hasTerms ? dy0 + dialH + (height - (dy0 - y) - dialH) * 0.30 : dy0 + dialH + (height - (dy0 - y) - dialH) * 0.52;
      parts.texts.push({
        x: x + width / 2,
        y: titleY,
        text: item.title,
        size: 11.5,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: false,
        z: 100,
      });
    }
  }

  // 5. Circular 3D binding post terminals ('bottom' horizontal or 'left' vertically stacked)
  if (hasTerms) {
    const nT = item.terminals.length;
    if (terminalSide === "left") {
      const tx = x + Math.max(13, width * 0.13);
      const yTopT = y + height * 0.56;
      const yBotT = y + height * 0.80;
      const vSpan = Math.max(0, yBotT - yTopT);
      for (let i = 0; i < nT; i++) {
        const ty = nT === 1 ? (yTopT + yBotT) / 2 : yTopT + (vSpan * i) / (nT - 1);
        parts.circles.push({ cx: tx, cy: ty, r: 5.0, fill: "#D4D4D4", strokeMult: 1.0, z: 20 });
        parts.circles.push({ cx: tx, cy: ty, r: 2.2, fill: "paper", strokeMult: 0.9, z: 21 });
        parts.circles.push({ cx: tx, cy: ty, r: 1.0, fill: "ink", strokeMult: 0, z: 22 });
        const tStr = item.terminals[i];
        if (tStr) {
          parts.texts.push({
            x: tx + 10,
            y: ty,
            text: tStr,
            size: 11.5,
            bold: true,
            anchor: "start",
            baseline: "middle",
            italicIfPlain: false,
            z: 100,
          });
        }
      }
    } else {
      const termY = termBottomY;
      const margin = Math.max(20, width * 0.24);
      const span = Math.max(0, width - 2 * margin);
      for (let i = 0; i < nT; i++) {
        const tx = nT === 1 ? x + width / 2 : x + margin + (span * i) / (nT - 1);
        // Outer binding post collar
        parts.circles.push({ cx: tx, cy: termY, r: 5.2, fill: "#D4D4D4", strokeMult: 1.0, z: 20 });
        // Inner socket hole
        parts.circles.push({ cx: tx, cy: termY, r: 2.3, fill: "paper", strokeMult: 0.9, z: 21 });
        const tStr = item.terminals[i];
        if (tStr) {
          // Place '+' / '−' cleanly beside binding post (left for first, right for last, or above if >2)
          const lx = nT === 2 ? (i === 0 ? tx - 11 : tx + 11) : tx;
          const ly = nT === 2 ? termY : termY - 11;
          parts.texts.push({
            x: lx,
            y: ly,
            text: tStr,
            size: 12.5,
            bold: true,
            anchor: "middle",
            baseline: "middle",
            italicIfPlain: false,
            z: 100,
          });
        }
      }
    }
  }

  if (item.label) {
    parts.texts.push({
      x: x + width / 2,
      y: y + height + 15,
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
// Publication-Grade Analog Wall Clock / Stopwatch (analogClock)
// ---------------------------------------------------------------------------

const CLOCK_MARKER_HANDS = new Set(["hour", "minute", "second"]);

export function normalizeAnalogClock(raw) {
  const ctx = "addAnalogClock";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const radius = Math.max(16, num(raw.radius != null ? raw.radius : raw.r, 48));
  const hour = num(raw.hour, 10);
  const minute = num(raw.minute, 10);
  const second = num(raw.second, 30);
  const showSecondHand = raw.showSecondHand !== false;
  const showNumerals = raw.showNumerals !== false;
  const showMinuteDots = raw.showMinuteDots !== false;
  const bezelWidth = Math.max(1, num(raw.bezelWidth, 5));
  const bezelFill = cleanColor(raw.bezelFill, "#666666");
  const modeRaw = String(raw.mode || "clock").trim().toLowerCase();
  if (modeRaw !== "clock" && modeRaw !== "stopwatch") {
    throw new Error(`${ctx}: unknown mode "${raw.mode}". Allowed: clock, stopwatch`);
  }
  const scale = Math.max(0.3, Math.min(4, num(raw.scale, 1)));

  let marker = null;
  if (raw.marker != null) {
    if (typeof raw.marker !== "object" || Array.isArray(raw.marker)) {
      throw new Error(`${ctx}: marker must be an object or null`);
    }
    const handRaw = String(raw.marker.hand || "second").trim().toLowerCase();
    if (!CLOCK_MARKER_HANDS.has(handRaw)) {
      throw new Error(`${ctx}: unknown marker.hand "${raw.marker.hand}". Allowed: hour, minute, second`);
    }
    marker = {
      hand: handRaw,
      t: Math.min(1.0, Math.max(0.1, num(raw.marker.t, 0.72))),
      size: Math.max(1.5, num(raw.marker.size, 4)),
      fill: cleanColor(raw.marker.fill, "#333333"),
    };
    const mLab = cleanStr(raw.marker.label);
    if (mLab) marker.label = mLab;
  }

  const item = {
    kind: "analogClock",
    x,
    y,
    radius,
    hour,
    minute,
    second,
    showSecondHand,
    showNumerals,
    showMinuteDots,
    bezelWidth,
    bezelFill,
    mode: modeRaw,
    marker,
    scale,
  };
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function analogClockParts(item) {
  const parts = emptyParts();
  const s = Math.max(0.3, num(item.scale, 1));
  const cx = item.x;
  const cy = item.y;
  const R = num(item.radius, 48) * s;
  const bw = Math.min(R * 0.25, num(item.bezelWidth, 5) * s);
  const rIn = Math.max(8, R - bw);
  const isStop = item.mode === "stopwatch";

  // 1. Optional stopwatch top crown button & side reset plunger (behind bezel)
  if (isStop) {
    const stemW = Math.max(5, R * 0.16);
    const stemH = Math.max(4, R * 0.13);
    const capW = stemW * 1.65;
    const capH = Math.max(4, R * 0.11);
    const topY = cy - R;
    // Neck stem
    parts.polygons.push({
      points: [
        { x: cx - stemW / 2, y: topY - stemH },
        { x: cx + stemW / 2, y: topY - stemH },
        { x: cx + stemW / 2, y: topY + 2 * s },
        { x: cx - stemW / 2, y: topY + 2 * s },
      ],
      fill: "#C8C8C8",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.95,
      z: 6,
    });
    // Top crown push-button cap
    parts.polygons.push({
      points: [
        { x: cx - capW / 2, y: topY - stemH - capH },
        { x: cx + capW / 2, y: topY - stemH - capH },
        { x: cx + capW / 2, y: topY - stemH },
        { x: cx - capW / 2, y: topY - stemH },
      ],
      fill: "#E2E2E2",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: 7,
    });
    // Small angled side reset button at -55 deg (upper right)
    const sideAng = -55 * DEG;
    const sux = Math.cos(sideAng);
    const suy = Math.sin(sideAng);
    const snx = -suy;
    const sny = sux;
    const b0 = R - 1 * s;
    const b1 = R + stemH * 0.95;
    const sw = stemW * 0.36;
    parts.polygons.push({
      points: [
        { x: cx + sux * b0 + snx * sw, y: cy + suy * b0 + sny * sw },
        { x: cx + sux * b1 + snx * sw, y: cy + suy * b1 + sny * sw },
        { x: cx + sux * b1 - snx * sw, y: cy + suy * b1 - sny * sw },
        { x: cx + sux * b0 - snx * sw, y: cy + suy * b0 - sny * sw },
      ],
      fill: "#D4D4D4",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.9,
      z: 6,
    });
  }

  // 2. Thick shaded circular bezel + crisp white dial face
  parts.circles.push({
    cx,
    cy,
    r: R,
    fill: item.bezelFill || "#666666",
    strokeMult: 1.25,
    z: 10,
  });
  parts.circles.push({
    cx,
    cy,
    r: rIn,
    fill: "#FFFFFF",
    strokeMult: 1.1,
    z: 12,
  });

  // 3. 60 minute dots (bold at 5-min positions) or crisp radial ticks in stopwatch mode
  if (item.showMinuteDots !== false) {
    const rDot = rIn * 0.90;
    for (let i = 0; i < 60; i++) {
      const ang = (-90 + i * 6) * DEG;
      const isFive = i % 5 === 0;
      if (isStop) {
        const r0 = isFive ? rIn * 0.84 : rIn * 0.89;
        const r1 = rIn * 0.95;
        parts.lines.push({
          x1: cx + Math.cos(ang) * r0,
          y1: cy + Math.sin(ang) * r0,
          x2: cx + Math.cos(ang) * r1,
          y2: cy + Math.sin(ang) * r1,
          style: "solid",
          strokeMult: isFive ? 1.15 : 0.6,
          z: 15,
        });
      } else {
        const dotR = isFive ? Math.max(1.2, rIn * 0.036) : Math.max(0.65, rIn * 0.020);
        parts.circles.push({
          cx: cx + Math.cos(ang) * rDot,
          cy: cy + Math.sin(ang) * rDot,
          r: dotR,
          fill: "ink",
          strokeMult: 0,
          z: 15,
        });
      }
    }
  }

  // 4. Clean centered upright numerals (1..12 for clock, 60/5/10..55 for stopwatch)
  if (item.showNumerals !== false) {
    const rNum = rIn * (isStop ? 0.69 : 0.74);
    const numSize = Math.max(7.5, rIn * (isStop ? 0.21 : 0.255));
    for (let k = 1; k <= 12; k++) {
      const ang = (-90 + k * 30) * DEG;
      const txt = isStop ? String(k === 12 ? 60 : k * 5) : String(k);
      parts.texts.push({
        x: cx + Math.cos(ang) * rNum,
        y: cy + Math.sin(ang) * rNum,
        text: txt,
        size: numSize,
        anchor: "middle",
        baseline: "middle",
        italic: false,
        italicIfPlain: false,
        z: 18,
      });
    }
  }

  // 5. Clock hands with distinct stroke widths + counterweight tail on second hand
  const sec = ((num(item.second, 30) % 60) + 60) % 60;
  const min = ((num(item.minute, 10) % 60) + 60) % 60;
  const hr = ((num(item.hour, 10) % 12) + 12) % 12;

  const sAng = (-90 + sec * 6) * DEG;
  const mAng = (-90 + (min + sec / 60) * 6) * DEG;
  const hAng = (-90 + (hr + min / 60 + sec / 3600) * 30) * DEG;

  const hLen = rIn * 0.46;
  const hTail = rIn * 0.14;
  const mLen = rIn * (isStop ? 0.52 : 0.63);
  const mTail = rIn * 0.15;
  const sLen = rIn * 0.74;
  const sTail = rIn * 0.23;

  // Hour hand (clock mode only)
  if (!isStop) {
    parts.lines.push({
      x1: cx - Math.cos(hAng) * hTail,
      y1: cy - Math.sin(hAng) * hTail,
      x2: cx + Math.cos(hAng) * hLen,
      y2: cy + Math.sin(hAng) * hLen,
      style: "solid",
      cap: "butt",
      strokeMult: 2.55,
      z: 22,
    });
  }

  // Minute hand
  parts.lines.push({
    x1: cx - Math.cos(mAng) * mTail,
    y1: cy - Math.sin(mAng) * mTail,
    x2: cx + Math.cos(mAng) * mLen,
    y2: cy + Math.sin(mAng) * mLen,
    style: "solid",
    cap: "butt",
    strokeMult: isStop ? 1.85 : 1.9,
    z: 24,
  });

  // Second hand (thin shaft + counterweight bar tail)
  if (item.showSecondHand !== false) {
    parts.lines.push({
      x1: cx - Math.cos(sAng) * sTail,
      y1: cy - Math.sin(sAng) * sTail,
      x2: cx + Math.cos(sAng) * sLen,
      y2: cy + Math.sin(sAng) * sLen,
      style: "solid",
      cap: "butt",
      strokeMult: 0.95,
      z: 26,
    });
    // Counterweight thicker bar on outer portion of tail
    parts.lines.push({
      x1: cx - Math.cos(sAng) * (sTail * 0.35),
      y1: cy - Math.sin(sAng) * (sTail * 0.35),
      x2: cx - Math.cos(sAng) * sTail,
      y2: cy - Math.sin(sAng) * sTail,
      style: "solid",
      cap: "butt",
      strokeMult: 2.0,
      z: 27,
    });
  }

  // 6. Optional marker attached to a hand (e.g., plasticine lump on second hand)
  if (item.marker && typeof item.marker === "object") {
    const mHand = item.marker.hand || "second";
    const mAngSel = mHand === "hour" ? hAng : mHand === "minute" ? mAng : sAng;
    const mLenSel = mHand === "hour" ? hLen : mHand === "minute" ? mLen : sLen;
    const mt = Math.min(1.0, Math.max(0.1, num(item.marker.t, 0.72)));
    const mSize = Math.max(1.5, num(item.marker.size, 4)) * s;
    const mx = cx + Math.cos(mAngSel) * (mLenSel * mt);
    const my = cy + Math.sin(mAngSel) * (mLenSel * mt);
    const ux = Math.cos(mAngSel);
    const uy = Math.sin(mAngSel);
    const nx = -uy;
    const ny = ux;
    // Rounded capsule polygon aligned along the hand (resembles plasticine lump)
    const halfL = mSize * 1.05;
    const halfW = mSize * 0.68;
    const capPts = [];
    const capSegs = 12;
    for (let i = 0; i < capSegs; i++) {
      const a = (i / capSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Superellipse (squircle) for crisp rounded rectangular lump
      const uLoc = Math.sign(ca) * Math.pow(Math.abs(ca), 0.65) * halfL;
      const vLoc = Math.sign(sa) * Math.pow(Math.abs(sa), 0.65) * halfW;
      capPts.push({
        x: mx + ux * uLoc + nx * vLoc,
        y: my + uy * uLoc + ny * vLoc,
      });
    }
    parts.polygons.push({
      points: capPts,
      fill: item.marker.fill || "#333333",
      stroke: "ink",
      style: "solid",
      strokeMult: 0.85,
      z: 28,
    });
    if (item.marker.label) {
      parts.texts.push({
        x: mx + nx * (halfW + 10 * s),
        y: my + ny * (halfW + 10 * s),
        text: item.marker.label,
        size: 12 * Math.min(1.25, Math.max(0.85, s)),
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: true,
        z: 100,
      });
    }
  }

  // 7. Center pin boss
  parts.circles.push({
    cx,
    cy,
    r: Math.max(2.6, rIn * 0.075),
    fill: "ink",
    strokeMult: 0,
    z: 30,
  });
  parts.circles.push({
    cx,
    cy,
    r: Math.max(1.1, rIn * 0.032),
    fill: "#777777",
    strokeMult: 0,
    z: 31,
  });

  if (item.label) {
    parts.texts.push({
      x: cx,
      y: cy + R + 15 * s,
      text: item.label,
      size: 13 * Math.min(1.25, Math.max(0.85, s)),
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: false,
      z: 100,
    });
  }
  return parts;
}
