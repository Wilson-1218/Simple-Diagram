/**
 * HKDSE Physics Optics & Waves primitives:
 * - lens / mirror (convex outward arrows, concave inward V-notches, plane mirror, principal axis, F/F' ticks)
 * - ray (polyline with mid-segment arrowheads, solid real / dashed virtual extensions)
 * - wave (traveling sinusoidal wave or standing wave with dashed opposite-phase envelope + axis)
 * - slits / grating (single slit, double slit, diffraction grating barrier)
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
  resolveSideSign,
} from "./core.mjs";

const LENS_TYPES = new Set(["convex", "concave", "planeMirror", "convexMirror", "concaveMirror"]);

export function normalizeLens(raw) {
  const ctx = "addLens";
  const lensType = String(raw.lensType || raw.type || raw.subtype || "convex").trim();
  if (!LENS_TYPES.has(lensType)) {
    throw new Error(`${ctx}: unknown lensType "${lensType}". Allowed: ${[...LENS_TYPES].join(", ")}`);
  }
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const height = Math.max(24, num(raw.height != null ? raw.height : raw.h, 120));
  const item = {
    kind: "lens",
    lensType,
    x,
    y,
    height,
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    showAxis: raw.showAxis != null ? !!raw.showAxis : lensType === "convex" || lensType === "concave",
    axisLen: Math.max(40, num(raw.axisLen, 260)),
  };
  copyPhysicsMeta(item, raw);
  if (raw.focalLength != null && Number.isFinite(Number(raw.focalLength)) && Number(raw.focalLength) > 0) {
    item.focalLength = Number(raw.focalLength);
  }
  if (Array.isArray(raw.focalLabels) && raw.focalLabels.length >= 2) {
    item.focalLabels = [String(raw.focalLabels[0]), String(raw.focalLabels[1])];
  } else if (raw.focalLabel != null && String(raw.focalLabel) !== "") {
    item.focalLabels = [String(raw.focalLabel), `${raw.focalLabel}'`];
  }
  if (raw.showFocalLabels === false) item.showFocalLabels = false;
  const axisLabel = cleanStr(raw.axisLabel);
  if (axisLabel) item.axisLabel = axisLabel;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.mirrorSide === "left" || raw.mirrorSide === "right") item.mirrorSide = raw.mirrorSide;
  return item;
}

export function lensParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  // Local u = along principal axis (rightward for deg=0), v = along lens (downward for deg=0)
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const hh = item.height / 2;

  if (item.showAxis) {
    const halfAxis = item.axisLen / 2;
    const aL = tr(-halfAxis, 0);
    const aR = tr(halfAxis, 0);
    parts.lines.push({ x1: aL.x, y1: aL.y, x2: aR.x, y2: aR.y, style: "solid", strokeMult: 0.85 });
    if (item.axisLabel) {
      const lp = tr(halfAxis + 22, 0);
      parts.texts.push({
        x: lp.x,
        y: lp.y,
        text: item.axisLabel,
        size: 13,
        anchor: "start",
        baseline: "middle",
        italicIfPlain: false,
      });
    }
    if (item.focalLength) {
      const f = item.focalLength;
      const labels = item.focalLabels || ["F", "F'"];
      for (const [sign, text] of [[-1, labels[0]], [1, labels[1]]]) {
        const t0 = tr(sign * f, -4);
        const t1 = tr(sign * f, 4);
        parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid", strokeMult: 0.9 });
        if (item.showFocalLabels !== false && text) {
          const fp = tr(sign * f, 15);
          parts.texts.push({
            x: fp.x,
            y: fp.y,
            text,
            size: 14,
            anchor: "middle",
            baseline: "middle",
            italicIfPlain: true,
          });
        }
      }
    }
  }

  const top = tr(0, -hh);
  const bot = tr(0, hh);
  if (item.lensType === "convex") {
    parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: "solid", strokeMult: 1.05 });
    // Outward open arrowheads at top & bottom (exact HKDSE standard)
    const upDir = tr(0, -1);
    const dnDir = tr(0, 1);
    pushOpenArrowHead(parts, top.x, top.y, upDir.x - item.x, upDir.y - item.y, 9, 5.5, 1.05);
    pushOpenArrowHead(parts, bot.x, bot.y, dnDir.x - item.x, dnDir.y - item.y, 9, 5.5, 1.05);
  } else if (item.lensType === "concave") {
    parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: "solid", strokeMult: 1.05 });
    // Inward open V-notches at top & bottom (exact HKDSE standard)
    const dnDir = tr(0, 1);
    const upDir = tr(0, -1);
    pushOpenArrowHead(parts, top.x, top.y, dnDir.x - item.x, dnDir.y - item.y, 9, 5.5, 1.05);
    pushOpenArrowHead(parts, bot.x, bot.y, upDir.x - item.x, upDir.y - item.y, 9, 5.5, 1.05);
  } else if (item.lensType === "planeMirror") {
    parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: "solid", strokeMult: 1.15 });
    const side = item.mirrorSide === "left" ? -1 : 1;
    for (let v = -hh + 5; v <= hh - 3; v += 8) {
      const a = tr(0, v);
      const b = tr(side * 6, v + 5);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.72 });
    }
  } else {
    // convexMirror or concaveMirror: curved reflective arc + back hatch
    const bulge = (item.lensType === "convexMirror" ? -1 : 1) * Math.min(18, hh * 0.22);
    const pts = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const s = -1 + (2 * i) / steps;
      const u = bulge * (1 - s * s);
      pts.push(tr(u, s * hh));
    }
    parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.15 });
    const side = item.mirrorSide === "left" ? -1 : 1;
    for (let i = 1; i < steps; i += 2) {
      const p = pts[i];
      const b = { x: p.x + Math.cos(rad) * side * 6 - Math.sin(rad) * 4, y: p.y + Math.sin(rad) * side * 6 + Math.cos(rad) * 4 };
      parts.lines.push({ x1: p.x, y1: p.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.72 });
    }
  }

  if (item.label) {
    const lp = tr(0, -hh - 14);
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

export function normalizeRay(raw) {
  const ctx = "addRay";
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
    pts = [
      { x: reqNum(raw.x1, "x1", ctx), y: reqNum(raw.y1, "y1", ctx) },
      { x: reqNum(raw.x2, "x2", ctx), y: reqNum(raw.y2, "y2", ctx) },
    ];
  } else {
    throw new Error(`${ctx}: provide points:[[x,y],...] (≥2) or (x1,y1,x2,y2)`);
  }
  const style = cleanStyle(raw.style, "solid");
  const showArrow = raw.showArrow != null ? !!raw.showArrow : style === "solid";
  const item = {
    kind: "ray",
    points: pts,
    style,
    showArrow,
    arrowT: Math.min(0.92, Math.max(0.08, num(raw.arrowT, 0.5))),
    arrowCount: raw.arrowCount === 2 ? 2 : 1,
    arrowStyle: raw.arrowStyle === "filled" ? "filled" : "open",
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelPos === "start" || raw.labelPos === "mid" || raw.labelPos === "end") {
    item.labelPos = raw.labelPos;
  }
  if (raw.labelOx != null && Number.isFinite(Number(raw.labelOx))) item.labelOx = Number(raw.labelOx);
  if (raw.labelOy != null && Number.isFinite(Number(raw.labelOy))) item.labelOy = Number(raw.labelOy);
  if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
  return item;
}

export function rayParts(item) {
  const parts = emptyParts();
  const pts = item.points || [];
  if (pts.length < 2) return parts;
  parts.polylines.push({
    points: pts.map((p) => ({ x: p.x, y: p.y })),
    closed: false,
    style: item.style || "solid",
  });

  if (item.showArrow) {
    const t = num(item.arrowT, 0.5);
    const count = item.arrowCount === 2 ? 2 : 1;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 10) continue;
      const ux = dx / len;
      const uy = dy / len;
      const offsets = count === 2 ? [-3.5, 3.5] : [0];
      for (const off of offsets) {
        const tx = a.x + dx * t + ux * off;
        const ty = a.y + dy * t + uy * off;
        if (item.arrowStyle === "filled") {
          pushFilledArrowHead(parts, tx + ux * 3, ty + uy * 3, ux, uy, 8, 3.2);
        } else {
          pushOpenArrowHead(parts, tx + ux * 3, ty + uy * 3, ux, uy, 7.5, 3.6);
        }
      }
    }
  }

  if (item.label) {
    const pos = item.labelPos || "end";
    let lx;
    let ly;
    if (pos === "start") {
      const a = pts[0], b = pts[1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      lx = a.x - ((b.x - a.x) / len) * 14;
      ly = a.y - ((b.y - a.y) / len) * 14;
    } else if (pos === "mid") {
      const m = Math.floor((pts.length - 1) / 2);
      const a = pts[m], b = pts[m + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      lx = (a.x + b.x) / 2 + (-(b.y - a.y) / len) * -14;
      ly = (a.y + b.y) / 2 + ((b.x - a.x) / len) * -14;
    } else {
      const a = pts[pts.length - 2], b = pts[pts.length - 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      lx = b.x + ((b.x - a.x) / len) * 14;
      ly = b.y + ((b.y - a.y) / len) * 14;
    }
    if (item.labelOx != null) lx += item.labelOx;
    if (item.labelOy != null) ly += item.labelOy;
    parts.texts.push({
      x: lx,
      y: ly,
      text: item.label,
      size: num(item.labelSize, 14),
      anchor: "middle",
      baseline: "middle",
      italicIfPlain: true,
    });
  }
  return parts;
}

export function normalizeWave(raw) {
  const ctx = "addWave";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const length = Math.max(16, num(raw.length, 180));
  const amplitude = Math.max(2, num(raw.amplitude, 22));
  const cycles = Math.max(0.25, num(raw.cycles, 1.5));
  const item = {
    kind: "wave",
    x,
    y,
    length,
    amplitude,
    cycles,
    phaseDeg: num(raw.phaseDeg, 0),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    mode: raw.mode === "standing" ? "standing" : "traveling",
    showAxis: raw.showAxis !== false,
    showEnvelope: raw.showEnvelope !== false,
    style: cleanStyle(raw.style, "solid"),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.showDirection === true) item.showDirection = true;
  return item;
}

export function waveParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const { length, amplitude, cycles } = item;
  const phase = num(item.phaseDeg, 0) * DEG;

  if (item.showAxis) {
    const a = tr(0, 0);
    const b = tr(length, 0);
    parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "dashed", strokeMult: 0.78 });
  }

  const samples = Math.max(48, Math.round(cycles * 40));
  const pts1 = [];
  const pts2 = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = t * length;
    const ang = t * cycles * Math.PI * 2 + phase;
    const v = -Math.sin(ang) * amplitude;
    pts1.push(tr(u, v));
    if (item.mode === "standing" && item.showEnvelope) {
      pts2.push(tr(u, -v));
    }
  }
  parts.polylines.push({ points: pts1, closed: false, style: item.style || "solid" });
  if (pts2.length) {
    parts.polylines.push({ points: pts2, closed: false, style: "dashed", strokeMult: 0.85 });
  }

  if (item.showDirection) {
    const d0 = tr(length * 0.35, -amplitude - 14);
    const d1 = tr(length * 0.65, -amplitude - 14);
    parts.lines.push({ x1: d0.x, y1: d0.y, x2: d1.x, y2: d1.y, style: "solid" });
    pushFilledArrowHead(parts, d1.x, d1.y, d1.x - d0.x, d1.y - d0.y, 7.5, 3);
  }

  if (item.label) {
    const lp = tr(length / 2, -amplitude - (item.showDirection ? 26 : 14));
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

export function normalizeSlits(raw) {
  const ctx = "addSlits";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const slitType =
    raw.slitType === "single" || raw.slitType === "grating" || raw.slitType === "double"
      ? raw.slitType
      : raw.type === "single" || raw.type === "grating" || raw.type === "double"
        ? raw.type
        : "double";
  const item = {
    kind: "slits",
    slitType,
    x,
    y,
    height: Math.max(24, num(raw.height != null ? raw.height : raw.h, 90)),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    slitWidth: Math.max(2, num(raw.slitWidth, slitType === "grating" ? 3 : 8)),
    slitGap: Math.max(4, num(raw.slitGap, slitType === "grating" ? 6 : 22)),
    slitCount: Math.max(3, Math.min(25, Math.round(num(raw.slitCount, 9)))),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (Array.isArray(raw.slitLabels)) item.slitLabels = raw.slitLabels.map((s) => String(s));
  return item;
}

export function slitsParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const hh = item.height / 2;
  const sw = item.slitWidth;

  let openings = [];
  if (item.slitType === "single") {
    openings = [[-sw / 2, sw / 2]];
  } else if (item.slitType === "double") {
    const c = item.slitGap / 2;
    openings = [
      [-c - sw / 2, -c + sw / 2],
      [c - sw / 2, c + sw / 2],
    ];
  } else {
    // diffraction grating: dense vertical dashes along barrier
    const n = item.slitCount || 9;
    const pitch = item.height / (n + 1);
    const halfOpen = Math.min(sw / 2, pitch * 0.35);
    for (let i = 1; i <= n; i++) {
      const center = -hh + i * pitch;
      openings.push([center - halfOpen, center + halfOpen]);
    }
  }

  // Emit opaque barrier segments between [-hh, hh] excluding openings
  let cur = -hh;
  for (const [o0, o1] of openings) {
    const a = Math.max(-hh, Math.min(hh, o0));
    const b = Math.max(-hh, Math.min(hh, o1));
    if (a - cur > 0.5) {
      const p0 = tr(0, cur);
      const p1 = tr(0, a);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 1.8, cap: "butt" });
    }
    cur = Math.max(cur, b);
  }
  if (hh - cur > 0.5) {
    const p0 = tr(0, cur);
    const p1 = tr(0, hh);
    parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 1.8, cap: "butt" });
  }

  if (Array.isArray(item.slitLabels)) {
    for (let i = 0; i < Math.min(openings.length, item.slitLabels.length); i++) {
      const mid = (openings[i][0] + openings[i][1]) / 2;
      const lp = tr(-16, mid);
      parts.texts.push({
        x: lp.x,
        y: lp.y,
        text: item.slitLabels[i],
        size: 13,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: true,
      });
    }
  }
  if (item.label) {
    const lp = tr(0, hh + 16);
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
