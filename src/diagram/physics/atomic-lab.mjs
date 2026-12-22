/**
 * HKDSE Physics Atomic, Particle, Rotation & Oscilloscope primitives:
 * - rotationArrow: curved CW/CCW arc arrow (2D or 3D elliptical wrap around axis)
 * - particle: standalone circled symbol (+, -, in ×, out •, neutral, dot)
 * - energyLevels: atomic energy level diagram with scaled bars + transition arrows
 * - cro: oscilloscope / ultrasound A-scan screen with graticule grid + trace
 */

import {
  DEG,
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
    style: cleanStyle(raw.style, "solid"),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function rotationArrowParts(item) {
  const parts = emptyParts();
  const r = item.r;
  const ry = item.tilt3d > 0 ? r * (1 - item.tilt3d) : r;
  const a0 = num(item.startDeg, -60) * DEG;
  const sweep = num(item.sweepDeg, 220) * DEG * (item.dir === "ccw" ? -1 : 1);
  const rad = num(item.deg, 0) * DEG;
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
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
