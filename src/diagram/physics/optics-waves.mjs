/**
 * HKDSE Physics Optics & Waves primitives:
 * - lens / mirror (convex outward arrows, concave inward V-notches, plane mirror, principal axis, F/F' ticks)
 * - ray (polyline with mid-segment arrowheads, solid real / dashed virtual extensions)
 * - wave (traveling sinusoidal wave or standing wave with dashed opposite-phase envelope + axis)
 * - slits / grating (single slit, double slit, diffraction grating barrier)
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
  resolveSideSign,
  sampleEllipseArc,
} from "./core.mjs";

const LENS_TYPES = new Set([
  "convex",
  "concave",
  "unknown",
  "biconvex",
  "biconcave",
  "planeMirror",
  "convexMirror",
  "concaveMirror",
]);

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
    showAxis:
      raw.showAxis != null
        ? !!raw.showAxis
        : lensType === "convex" ||
          lensType === "concave" ||
          lensType === "unknown" ||
          lensType === "biconvex" ||
          lensType === "biconcave" ||
          (raw.focalLength != null && Number.isFinite(Number(raw.focalLength)) && Number(raw.focalLength) > 0),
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
  if (raw.style != null) item.style = cleanStyle(raw.style, "solid");
  if (raw.object && typeof raw.object === "object") {
    const u = Number(raw.object.u != null ? raw.object.u : raw.object.dist);
    const h = Number(raw.object.h != null ? raw.object.h : raw.object.height);
    if (Number.isFinite(u) && Number.isFinite(h) && Math.abs(h) > 1e-6) {
      item.object = { u, h, label: cleanStr(raw.object.label) || "O" };
    }
  }
  if (raw.image && typeof raw.image === "object") {
    const v = Number(raw.image.v != null ? raw.image.v : raw.image.dist);
    const h = Number(raw.image.h != null ? raw.image.h : raw.image.height);
    if (Number.isFinite(v) && Number.isFinite(h) && Math.abs(h) > 1e-6) {
      item.image = { v, h, virtual: raw.image.virtual === true, label: cleanStr(raw.image.label) || "I" };
    }
  }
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
  } else if (item.lensType === "unknown") {
    parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: item.style || "solid", strokeMult: 1.05 });
  } else if (item.lensType === "biconvex" || item.lensType === "biconcave") {
    const thick = Math.min(18, hh * 0.28);
    const waist = Math.max(3, thick * 0.35);
    const steps = 16;
    const poly = [];
    for (let i = 0; i <= steps; i++) {
      const s = -1 + (2 * i) / steps;
      const u = item.lensType === "biconvex" ? thick * (1 - s * s) : waist + (thick - waist) * s * s;
      poly.push(tr(u, s * hh));
    }
    for (let i = steps; i >= 0; i--) {
      const s = -1 + (2 * i) / steps;
      const u = item.lensType === "biconvex" ? -thick * (1 - s * s) : -(waist + (thick - waist) * s * s);
      poly.push(tr(u, s * hh));
    }
    parts.polygons.push({ points: poly, fill: "gray", stroke: "ink", style: "solid", strokeMult: 1 });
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

  if (item.object) {
    const ob = item.object;
    const b = tr(-ob.u, 0);
    const t = tr(-ob.u, -ob.h);
    parts.lines.push({ x1: b.x, y1: b.y, x2: t.x, y2: t.y, style: "solid", strokeMult: 1.25 });
    pushFilledArrowHead(parts, t.x, t.y, t.x - b.x, t.y - b.y, 7.5, 3.2);
    if (ob.label) {
      const lp = tr(-ob.u, ob.h >= 0 ? -ob.h - 13 : -ob.h + 13);
      parts.texts.push({ x: lp.x, y: lp.y, text: ob.label, size: 13.5, anchor: "middle", baseline: "middle", italicIfPlain: true });
    }
  }
  if (item.image) {
    const im = item.image;
    const b = tr(im.v, 0);
    const t = tr(im.v, -im.h);
    parts.lines.push({ x1: b.x, y1: b.y, x2: t.x, y2: t.y, style: im.virtual ? "dashed" : "solid", strokeMult: 1.2 });
    pushOpenArrowHead(parts, t.x, t.y, t.x - b.x, t.y - b.y, 7.5, 3.4, 1.1);
    if (im.label) {
      const lp = tr(im.v, im.h >= 0 ? -im.h - 13 : -im.h + 13);
      parts.texts.push({ x: lp.x, y: lp.y, text: im.label, size: 13.5, anchor: "middle", baseline: "middle", italicIfPlain: true });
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
  if (raw.curved === true) item.curved = true;
  if (raw.wavy === true) {
    item.wavy = true;
    item.wavelength = Math.max(4, num(raw.wavelength, 10));
    item.amplitude = Math.max(1.5, num(raw.amplitude, 3.5));
  }
  return item;
}

function sampleRaySpline(pts, subdiv = 14) {
  if (pts.length <= 2) return pts.slice();
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const m1x = 0.5 * (p2.x - p0.x);
    const m1y = 0.5 * (p2.y - p0.y);
    const m2x = 0.5 * (p3.x - p1.x);
    const m2y = 0.5 * (p3.y - p1.y);
    for (let k = 0; k < subdiv; k++) {
      const t = k / subdiv;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      out.push({
        x: h00 * p1.x + h10 * m1x + h01 * p2.x + h11 * m2x,
        y: h00 * p1.y + h10 * m1y + h01 * p2.y + h11 * m2y,
      });
    }
  }
  out.push(pts[n - 1]);
  return out;
}

export function rayParts(item) {
  const parts = emptyParts();
  const pts = item.points || [];
  if (pts.length < 2) return parts;

  if (item.wavy) {
    const wl = num(item.wavelength, 10);
    const amp = num(item.amplitude, 3.5);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 2) continue;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const leadEnd = Math.min(8, len * 0.2);
      const waveLen = Math.max(0, len - leadEnd);
      const steps = Math.max(24, Math.round((waveLen / wl) * 12));
      const wPts = [];
      for (let k = 0; k <= steps; k++) {
        const s = (k / steps) * waveLen;
        const off = Math.sin((s / wl) * Math.PI * 2) * amp * Math.sin(Math.min(1, s / (wl * 0.5)) * (Math.PI / 2));
        wPts.push({ x: a.x + ux * s + nx * off, y: a.y + uy * s + ny * off });
      }
      wPts.push({ x: b.x, y: b.y });
      parts.polylines.push({ points: wPts, closed: false, style: item.style || "solid" });
      if (item.showArrow && i === pts.length - 2) {
        pushFilledArrowHead(parts, b.x, b.y, ux, uy, 8, 3.2);
      }
    }
  } else if (item.curved && pts.length >= 3) {
    const smooth = sampleRaySpline(pts, 14);
    parts.polylines.push({ points: smooth, closed: false, style: item.style || "solid" });
    if (item.showArrow && smooth.length >= 3) {
      const t = num(item.arrowT, 0.5);
      const idx = Math.max(1, Math.min(smooth.length - 2, Math.round(t * (smooth.length - 1))));
      const p = smooth[idx];
      const dx = smooth[idx + 1].x - smooth[idx - 1].x;
      const dy = smooth[idx + 1].y - smooth[idx - 1].y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      if (item.arrowStyle === "filled") {
        pushFilledArrowHead(parts, p.x + ux * 3, p.y + uy * 3, ux, uy, 8, 3.2);
      } else {
        pushOpenArrowHead(parts, p.x + ux * 3, p.y + uy * 3, ux, uy, 7.5, 3.6);
      }
    }
  } else {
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

/** Stylized HKDSE side-profile observer eye icon pointing along `deg` (0° = looking right). */
export function normalizeEye(raw) {
  const ctx = "addEye";
  const item = {
    kind: "eye",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 180),
    scale: Math.max(0.4, num(raw.scale, 1)),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function eyeParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 180) * DEG;
  const sc = num(item.scale, 1);
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const corner = tr(-11 * sc, 0);
  const topLid = tr(9 * sc, -9.5 * sc);
  const botLid = tr(9 * sc, 9.5 * sc);
  parts.lines.push({ x1: corner.x, y1: corner.y, x2: topLid.x, y2: topLid.y, style: "solid" });
  parts.lines.push({ x1: corner.x, y1: corner.y, x2: botLid.x, y2: botLid.y, style: "solid" });
  const arcPts = [];
  for (let i = 0; i <= 12; i++) {
    const ang = -0.78 + (i / 12) * 1.56;
    arcPts.push(tr(-2 * sc + Math.cos(ang) * 9.5 * sc, Math.sin(ang) * 9.5 * sc));
  }
  parts.polylines.push({ points: arcPts, closed: false, style: "solid" });
  const pupilPts = [];
  for (let i = 0; i <= 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    pupilPts.push(tr(5.6 * sc + Math.cos(ang) * 1.8 * sc, Math.sin(ang) * 4.2 * sc));
  }
  parts.polygons.push({ points: pupilPts, fill: "ink", stroke: "none" });
  if (item.label) {
    const lp = tr(-14 * sc, -14 * sc);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}

/** Emission / absorption optical line spectrum or interference fringe strip. */
export function normalizeSpectrumStrip(raw) {
  const ctx = "addSpectrumStrip";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const width = Math.max(40, num(raw.width != null ? raw.width : raw.w, 220));
  const height = Math.max(12, num(raw.height != null ? raw.height : raw.h, 28));
  const mode =
    raw.mode === "absorption" || raw.mode === "fringes" || raw.mode === "emission"
      ? raw.mode
      : "emission";
  const rawLines = Array.isArray(raw.lines) ? raw.lines : [0.18, 0.35, 0.58, 0.82];
  const lines = rawLines.map((l, i) => {
    if (typeof l === "number" && Number.isFinite(l)) {
      return { pos: Math.min(1, Math.max(0, l)), width: 1.5, style: "solid" };
    }
    if (l && typeof l === "object") {
      const pos = reqNum(l.pos != null ? l.pos : l.x, `lines[${i}].pos`, ctx);
      const out = {
        pos: Math.min(1, Math.max(0, pos)),
        width: Math.max(0.6, num(l.width, mode === "fringes" ? 4 : 1.6)),
        style: cleanStyle(l.style, "solid"),
      };
      const lab = cleanStr(l.label);
      if (lab) out.label = lab;
      return out;
    }
    throw new Error(`${ctx}: lines[${i}] must be a number in [0,1] or {pos,label?,width?}`);
  });
  const item = { kind: "spectrumStrip", x, y, width, height, mode, lines };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  const leftLabel = cleanStr(raw.leftLabel);
  const rightLabel = cleanStr(raw.rightLabel);
  const arrowLabel = cleanStr(raw.arrowLabel);
  if (leftLabel) item.leftLabel = leftLabel;
  if (rightLabel) item.rightLabel = rightLabel;
  if (arrowLabel) item.arrowLabel = arrowLabel;
  return item;
}

export function spectrumStripParts(item) {
  const parts = emptyParts();
  const { x, y, width, height, mode } = item;
  parts.polygons.push({
    points: [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ],
    fill: mode === "absorption" ? "gray" : "paper",
    stroke: "ink",
    style: "solid",
  });
  for (const ln of item.lines || []) {
    const lx = x + ln.pos * width;
    if (ln.width >= 3) {
      const hw = ln.width / 2;
      parts.polygons.push({
        points: [
          { x: lx - hw, y },
          { x: lx + hw, y },
          { x: lx + hw, y: y + height },
          { x: lx - hw, y: y + height },
        ],
        fill: "ink",
        stroke: "none",
      });
    } else {
      parts.lines.push({
        x1: lx,
        y1: y,
        x2: lx,
        y2: y + height,
        style: ln.style || "solid",
        strokeMult: Math.max(0.8, ln.width),
        cap: "butt",
      });
    }
    if (ln.label) {
      parts.texts.push({
        x: lx,
        y: y - 10,
        text: ln.label,
        size: 12,
        anchor: "middle",
        baseline: "middle",
        italicIfPlain: true,
      });
    }
  }
  if (item.label) {
    parts.texts.push({ x: x - 10, y: y + height / 2, text: item.label, size: 13, anchor: "end", baseline: "middle", italicIfPlain: false });
  }
  if (item.leftLabel) {
    parts.texts.push({ x, y: y + height + 13, text: item.leftLabel, size: 12, anchor: "start", baseline: "middle", italicIfPlain: false });
  }
  if (item.rightLabel) {
    parts.texts.push({ x: x + width, y: y + height + 13, text: item.rightLabel, size: 12, anchor: "end", baseline: "middle", italicIfPlain: false });
  }
  if (item.arrowLabel) {
    const ay = y + height + 22;
    const ax0 = x + width * 0.18;
    const ax1 = x + width * 0.82;
    parts.lines.push({ x1: ax0, y1: ay, x2: ax1, y2: ay, style: "solid", strokeMult: 0.9 });
    pushFilledArrowHead(parts, ax1, ay, 1, 0, 7, 2.8);
    parts.texts.push({ x: (ax0 + ax1) / 2, y: ay + 12, text: item.arrowLabel, size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}

/** 2D Wavefronts: mode "plane" (parallel lines) or "circular" (1 or 2 ripple-tank sources). */
export function normalizeWavefront(raw) {
  const ctx = "addWavefront";
  const mode = raw.mode === "circular" ? "circular" : "plane";
  if (mode === "circular") {
    let sources = [];
    if (Array.isArray(raw.sources) && raw.sources.length >= 1) {
      sources = raw.sources.map((s, i) => ({
        x: reqNum(s.x, `sources[${i}].x`, ctx),
        y: reqNum(s.y, `sources[${i}].y`, ctx),
        label: cleanStr(s.label),
      }));
    } else {
      sources = [{ x: reqNum(raw.x, "x", ctx), y: reqNum(raw.y, "y", ctx), label: cleanStr(raw.sourceLabel) }];
    }
    const item = {
      kind: "wavefront",
      mode: "circular",
      sources,
      wavelength: Math.max(6, num(raw.wavelength != null ? raw.wavelength : raw.spacing, 22)),
      count: Math.max(1, Math.min(12, Math.round(num(raw.count, 5)))),
      alternateCrestTrough: raw.alternateCrestTrough !== false,
      startDeg: num(raw.startDeg, -90),
      endDeg: num(raw.endDeg, 90),
      showLegend: raw.showLegend === true,
    };
    copyPhysicsMeta(item, raw);
    const label = cleanStr(raw.label != null ? raw.label : raw.text);
    if (label) item.label = label;
    return item;
  }
  const item = {
    kind: "wavefront",
    mode: "plane",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    width: Math.max(20, num(raw.width != null ? raw.width : raw.w, 100)),
    count: Math.max(2, Math.min(20, Math.round(num(raw.count, 5)))),
    spacing: Math.max(6, num(raw.spacing != null ? raw.spacing : raw.wavelength, 18)),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    style: cleanStyle(raw.style, "solid"),
    showArrow: raw.showArrow !== false,
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function wavefrontParts(item) {
  const parts = emptyParts();
  if (item.mode === "circular") {
    const wl = num(item.wavelength, 22);
    const count = item.count || 5;
    const a0 = num(item.startDeg, -90) * DEG;
    const a1 = num(item.endDeg, 90) * DEG;
    const full = Math.abs(a1 - a0) >= Math.PI * 1.999;
    let maxX = -Infinity;
    let minY = Infinity;
    for (const src of item.sources || []) {
      parts.circles.push({ cx: src.x, cy: src.y, r: 2.6, fill: "ink", strokeMult: 0 });
      if (src.label) {
        parts.texts.push({ x: src.x - 12, y: src.y, text: src.label, size: 13, anchor: "end", baseline: "middle", italicIfPlain: true });
      }
      const maxR = count * wl;
      maxX = Math.max(maxX, src.x + maxR);
      minY = Math.min(minY, src.y - maxR);
      for (let i = 1; i <= count; i++) {
        const rCrest = i * wl;
        if (full) {
          parts.circles.push({ cx: src.x, cy: src.y, r: rCrest, fill: "none", style: "solid", strokeMult: 0.95 });
        } else {
          parts.arcs.push({ cx: src.x, cy: src.y, r: rCrest, a0, a1, ccw: a1 < a0, style: "solid", strokeMult: 0.95 });
        }
        if (item.alternateCrestTrough) {
          const rTrough = (i - 0.5) * wl;
          if (full) {
            parts.circles.push({ cx: src.x, cy: src.y, r: rTrough, fill: "none", style: "dashed", strokeMult: 0.78 });
          } else {
            parts.arcs.push({ cx: src.x, cy: src.y, r: rTrough, a0, a1, ccw: a1 < a0, style: "dashed", strokeMult: 0.78 });
          }
        }
      }
    }
    if (item.showLegend && Number.isFinite(maxX)) {
      const lx = maxX + 16;
      const ly = minY + 12;
      parts.lines.push({ x1: lx, y1: ly, x2: lx + 20, y2: ly, style: "solid" });
      parts.texts.push({ x: lx + 25, y: ly, text: "crest", size: 12, anchor: "start", baseline: "middle", italicIfPlain: false });
      parts.lines.push({ x1: lx, y1: ly + 16, x2: lx + 20, y2: ly + 16, style: "dashed" });
      parts.texts.push({ x: lx + 25, y: ly + 16, text: "trough", size: 12, anchor: "start", baseline: "middle", italicIfPlain: false });
    }
    if (item.label && Number.isFinite(minY)) {
      const s0 = item.sources[0];
      parts.texts.push({ x: s0.x, y: minY - 14, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
    }
    return parts;
  }

  const rad = num(item.deg, 0) * DEG;
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
  const hw = item.width / 2;
  const count = item.count || 5;
  const sp = item.spacing || 18;
  for (let i = 0; i < count; i++) {
    const u = i * sp;
    const p0 = tr(u, -hw);
    const p1 = tr(u, hw);
    parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: item.style || "solid" });
  }
  if (item.showArrow) {
    const a0 = tr(-sp * 0.4, 0);
    const a1 = tr((count - 1) * sp + sp * 0.85, 0);
    parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "solid", strokeMult: 0.9 });
    pushFilledArrowHead(parts, a1.x, a1.y, a1.x - a0.x, a1.y - a0.y, 8, 3.2);
  }
  if (item.label) {
    const lp = tr(((count - 1) * sp) / 2, -hw - 14);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}

/** 1D Longitudinal wave particle-position strip (equilibrium vs displaced compressions & rarefactions). */
export function normalizeParticleWave(raw) {
  const ctx = "addParticleWave";
  const count = Math.max(5, Math.min(26, Math.round(num(raw.count, 11))));
  const width = Math.max(60, num(raw.width != null ? raw.width : raw.w, 220));
  const item = {
    kind: "particleWave",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    width,
    count,
    wavelength: Math.max(20, num(raw.wavelength, width * 0.8)),
    amplitude: Math.max(1, num(raw.amplitude, (width / (count - 1)) * 0.45)),
    phaseDeg: num(raw.phaseDeg, 0),
    showEquilibrium: raw.showEquilibrium !== false,
    showGrid: raw.showGrid !== false,
    rowGap: Math.max(20, num(raw.rowGap, 32)),
  };
  copyPhysicsMeta(item, raw);
  if (Array.isArray(raw.labels)) {
    item.labels = raw.labels.map((s) => String(s));
  } else if (typeof raw.labels === "string" && raw.labels.length === 1) {
    const code = raw.labels.charCodeAt(0);
    item.labels = Array.from({ length: count }, (_, i) => String.fromCharCode(code + i));
  } else if (raw.labels !== false) {
    item.labels = Array.from({ length: count }, (_, i) => String.fromCharCode(97 + i));
  }
  if (raw.dirArrow === "right" || raw.dirArrow === "left") item.dirArrow = raw.dirArrow;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function particleWaveParts(item) {
  const parts = emptyParts();
  const { x, y, width, count, wavelength, amplitude, rowGap } = item;
  const step = width / (count - 1);
  const phase = num(item.phaseDeg, 0) * DEG;
  const yEq = y;
  const yDisp = item.showEquilibrium ? y + rowGap : y;
  const topY = yEq - 12;
  const botY = yDisp + 14;

  if (item.showGrid) {
    for (let i = 0; i < count; i++) {
      const gx = x + i * step;
      parts.lines.push({ x1: gx, y1: topY, x2: gx, y2: botY, style: "dotted", strokeMult: 0.55 });
    }
  }
  if (item.showEquilibrium) {
    parts.lines.push({ x1: x - 6, y1: yEq, x2: x + width + 6, y2: yEq, style: "dashed", strokeMult: 0.6 });
  }
  parts.lines.push({ x1: x - 6, y1: yDisp, x2: x + width + 6, y2: yDisp, style: "dashed", strokeMult: 0.6 });

  for (let i = 0; i < count; i++) {
    const x0 = x + i * step;
    const dx = Math.sin(((i * step) / wavelength) * Math.PI * 2 + phase) * amplitude;
    if (item.showEquilibrium) {
      parts.circles.push({ cx: x0, cy: yEq, r: 2.6, fill: "ink", strokeMult: 0 });
      if (Array.isArray(item.labels) && item.labels[i]) {
        parts.texts.push({ x: x0, y: yEq - 14, text: item.labels[i], size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
      }
    }
    parts.circles.push({ cx: x0 + dx, cy: yDisp, r: 2.8, fill: "ink", strokeMult: 0 });
    if (Array.isArray(item.labels) && item.labels[i]) {
      parts.texts.push({ x: x0 + dx, y: yDisp + 15, text: item.labels[i], size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
    }
  }
  if (item.dirArrow) {
    const ay = topY - 12;
    const a0 = item.dirArrow === "left" ? x + width * 0.65 : x + width * 0.35;
    const a1 = item.dirArrow === "left" ? x + width * 0.35 : x + width * 0.65;
    parts.lines.push({ x1: a0, y1: ay, x2: a1, y2: ay, style: "solid" });
    pushFilledArrowHead(parts, a1, ay, a1 - a0, 0, 7.5, 3);
  }
  if (item.label) {
    parts.texts.push({ x: x - 12, y: yDisp, text: item.label, size: 12.5, anchor: "end", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}

/** Acoustic & wave lab transducers: loudspeaker, microphone, vibrator. */
export function normalizeAcoustic(raw) {
  const ctx = "addAcoustic";
  const dev = String(raw.device || raw.type || raw.subtype || "loudspeaker").trim().toLowerCase();
  const device =
    dev === "mic" || dev === "microphone"
      ? "microphone"
      : dev === "vibrator" || dev === "oscillator" || dev === "dipper"
        ? "vibrator"
        : "loudspeaker";
  const item = {
    kind: "acoustic",
    device,
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
    scale: Math.max(0.4, num(raw.scale, 1)),
  };
  copyPhysicsMeta(item, raw);
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return item;
}

export function acousticParts(item) {
  const parts = emptyParts();
  const rad = num(item.deg, 0) * DEG;
  const sc = num(item.scale, 1);
  const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));

  if (item.device === "loudspeaker") {
    parts.polygons.push({
      points: [tr(-12 * sc, -7 * sc), tr(-3 * sc, -7 * sc), tr(-3 * sc, 7 * sc), tr(-12 * sc, 7 * sc)],
      fill: "paper",
      stroke: "ink",
      style: "solid",
    });
    parts.polygons.push({
      points: [tr(-3 * sc, -7 * sc), tr(10 * sc, -15 * sc), tr(10 * sc, 15 * sc), tr(-3 * sc, 7 * sc)],
      fill: "paper",
      stroke: "ink",
      style: "solid",
    });
  } else if (item.device === "microphone") {
    parts.circles.push({ cx: tr(4 * sc, 0).x, cy: tr(4 * sc, 0).y, r: 7 * sc, fill: "paper", strokeMult: 1 });
    const g0 = tr(4 * sc, -7 * sc), g1 = tr(4 * sc, 7 * sc);
    parts.lines.push({ x1: g0.x, y1: g0.y, x2: g1.x, y2: g1.y, style: "solid", strokeMult: 0.9 });
    parts.polygons.push({
      points: [tr(-14 * sc, -2.5 * sc), tr(-3 * sc, -4.5 * sc), tr(-3 * sc, 4.5 * sc), tr(-14 * sc, 2.5 * sc)],
      fill: "paper",
      stroke: "ink",
      style: "solid",
    });
  } else {
    parts.polygons.push({
      points: [tr(-16 * sc, -11 * sc), tr(16 * sc, -11 * sc), tr(16 * sc, 11 * sc), tr(-16 * sc, 11 * sc)],
      fill: "paper",
      stroke: "ink",
      style: "solid",
    });
    const r0 = tr(0, -11 * sc), r1 = tr(0, -23 * sc);
    parts.lines.push({ x1: r0.x, y1: r0.y, x2: r1.x, y2: r1.y, style: "solid", strokeMult: 1.3 });
    const a0 = tr(9 * sc, -13 * sc), a1 = tr(9 * sc, -23 * sc);
    parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "solid", strokeMult: 0.85 });
    pushOpenArrowHead(parts, a1.x, a1.y, a1.x - a0.x, a1.y - a0.y, 4.5 * sc, 2.5 * sc, 0.85);
    pushOpenArrowHead(parts, a0.x, a0.y, a0.x - a1.x, a0.y - a1.y, 4.5 * sc, 2.5 * sc, 0.85);
  }

  if (item.label) {
    const lp = tr(0, 22 * sc);
    parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 3D Isometric Glass Lens & Optional Slotted Holder (lens3D)
// ---------------------------------------------------------------------------

const LENS3D_SHAPES = new Set([
  "biconvex",
  "biconcave",
  "cylindrical-concave",
  "cylindrical-convex",
]);

export function normalizeLens3D(raw) {
  const ctx = "addLens3D";
  const x = reqNum(raw.x, "x", ctx);
  const y = reqNum(raw.y, "y", ctx);
  const sRaw = String(raw.shape || raw.lensShape || "biconvex").trim().toLowerCase();
  const shape = LENS3D_SHAPES.has(sRaw) ? sRaw : null;
  if (!shape) {
    throw new Error(`${ctx}: unknown shape "${sRaw}". Allowed: ${[...LENS3D_SHAPES].join(", ")}`);
  }
  const width = Math.max(16, num(raw.width != null ? raw.width : raw.w, 46));
  const height = Math.max(28, num(raw.height != null ? raw.height : raw.h, 96));
  const thickness = Math.max(4, num(raw.thickness, 14));
  const tiltDeg = Math.max(-60, Math.min(60, num(raw.tiltDeg != null ? raw.tiltDeg : raw.deg, 20)));
  const glassFill = cleanColor(raw.glassFill, "#FFFFFF");
  const rimFill = cleanColor(raw.rimFill, "#E2E2E2");
  const item = {
    kind: "lens3D",
    shape,
    x,
    y,
    width,
    height,
    thickness,
    tiltDeg,
    glassFill,
    rimFill,
    holder: raw.holder === true,
  };
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

function lens3dDrawHolder(parts, x, yBot, w, ex, ey) {
  // 3D wooden slotted base + back clamping jaw (z=10) + front clamping jaw (z=40)
  const baseW = Math.max(w * 1.45, 56);
  const baseH = 11;
  const jawH = 15;
  const jawTopW = Math.max(w * 0.56, 22);
  const jawBotW = Math.max(w * 0.78, 32);
  const bex = ex * 1.35 + 10;
  const bey = ey * 1.35 - 6;

  // Back clamping jaw (BEHIND glass lens — occluded by opaque white lens face!)
  parts.polygons.push({
    points: [
      { x: x - jawBotW / 2 + ex, y: yBot + ey },
      { x: x - jawTopW / 2 + ex, y: yBot - jawH + ey },
      { x: x + jawTopW / 2 + ex, y: yBot - jawH + ey },
      { x: x + jawBotW / 2 + ex, y: yBot + ey },
    ],
    fill: "#C6C6C6",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.9,
    z: 10,
  });

  // Wooden slotted base slab
  const bx0 = x - baseW / 2 - 4;
  const bx1 = x + baseW / 2 - 4;
  const by0 = yBot;
  const by1 = yBot + baseH;
  // Top face of wooden base
  parts.polygons.push({
    points: [
      { x: bx0, y: by0 },
      { x: bx1, y: by0 },
      { x: bx1 + bex, y: by0 + bey },
      { x: bx0 + bex, y: by0 + bey },
    ],
    fill: "#E8E8E8",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: 12,
  });
  // Right depth face of wooden base
  parts.polygons.push({
    points: [
      { x: bx1, y: by0 },
      { x: bx1 + bex, y: by0 + bey },
      { x: bx1 + bex, y: by1 + bey },
      { x: bx1, y: by1 },
    ],
    fill: "#B6B6B6",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.95,
    z: 12,
  });
  // Front face of wooden base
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
    z: 13,
  });

  // Front trapezoidal clamping jaw (IN FRONT OF bottom of glass lens!)
  const fOffX = -3;
  const fOffY = 2;
  parts.polygons.push({
    points: [
      { x: x - jawBotW / 2 + fOffX, y: yBot + fOffY },
      { x: x - jawTopW / 2 + fOffX, y: yBot - jawH + fOffY },
      { x: x + jawTopW / 2 + fOffX, y: yBot - jawH + fOffY },
      { x: x + jawBotW / 2 + fOffX, y: yBot + fOffY },
    ],
    fill: "#DCDCDC",
    stroke: "ink",
    style: "solid",
    strokeMult: 1.0,
    z: 40,
  });
  // Top bevel edge on front clamping jaw
  parts.polygons.push({
    points: [
      { x: x - jawTopW / 2 + fOffX, y: yBot - jawH + fOffY },
      { x: x + jawTopW / 2 + fOffX, y: yBot - jawH + fOffY },
      { x: x + jawTopW / 2 + fOffX + 3, y: yBot - jawH + fOffY - 2 },
      { x: x - jawTopW / 2 + fOffX + 3, y: yBot - jawH + fOffY - 2 },
    ],
    fill: "#EFEFEF",
    stroke: "ink",
    style: "solid",
    strokeMult: 0.8,
    z: 41,
  });
}

export function lens3DParts(item) {
  const parts = emptyParts();
  const { x, y, shape } = item;
  const w = num(item.width, 46);
  const h = num(item.height, 96);
  const t = num(item.thickness, 14);
  const tiltRad = num(item.tiltDeg, 20) * DEG;
  const glassFill = item.glassFill || "#FFFFFF";
  const rimFill = item.rimFill || "#E2E2E2";

  // Isometric rim depth extrusion vector
  const ex = Math.max(4, t * Math.cos(tiltRad * 0.6));
  const ey = -t * 0.28 * Math.sin(tiltRad);

  if (shape === "biconvex" || shape === "biconcave") {
    const rx = w / 2;
    const ry = h / 2;
    const rimScale = shape === "biconcave" ? 1.15 : 0.72;
    const rex = ex * rimScale;
    const rey = ey * rimScale;
    const steps = 28;

    // 3D curved glass rim thickness wall wrapping right/back silhouette
    const tanAng = Math.atan2(rey / ry, rex / rx);
    const a0 = tanAng - Math.PI / 2;
    const a1 = tanAng + Math.PI / 2;
    const fArc = sampleEllipseArc(x, y, rx, ry, a0, a1, steps);
    const bArc = fArc.map((p) => ({ x: p.x + rex, y: p.y + rey }));

    parts.polygons.push({
      points: [...fArc, ...bArc.slice().reverse()],
      fill: rimFill,
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: 20,
    });

    // Opaque white front glass face (prevents stand/table lines from ever bleeding through!)
    const frontEllipse = sampleEllipseArc(x, y, rx, ry, 0, Math.PI * 2, 36);
    parts.polygons.push({
      points: frontEllipse,
      fill: glassFill,
      stroke: "ink",
      style: "solid",
      strokeMult: 1.1,
      z: 25,
    });

    if (shape === "biconvex") {
      // Subtle convex glass curvature highlight arcs on front face
      const s1 = sampleEllipseArc(x - rx * 0.12, y, rx * 0.62, ry * 0.76, -Math.PI * 0.36, Math.PI * 0.28, 12);
      parts.polylines.push({
        points: s1,
        closed: false,
        style: "solid",
        stroke: "#9A9A9A",
        strokeMult: 0.65,
        z: 28,
      });
      const s2 = sampleEllipseArc(x + rx * 0.14, y, rx * 0.44, ry * 0.56, Math.PI * 0.68, Math.PI * 1.18, 10);
      parts.polylines.push({
        points: s2,
        closed: false,
        style: "solid",
        stroke: "#B0B0B0",
        strokeMult: 0.55,
        z: 28,
      });
    } else {
      // Biconcave: recessed inner rim ellipse + shaded inner concave crescent
      const inRx = rx * 0.76;
      const inRy = ry * 0.84;
      const innerRim = sampleEllipseArc(x, y, inRx, inRy, 0, Math.PI * 2, 32);
      // Shaded recessed crescent along left inner wall showing concave dip
      const cOut = sampleEllipseArc(x, y, inRx, inRy, Math.PI * 0.65, Math.PI * 1.35, 14);
      const cIn = sampleEllipseArc(x + rex * 0.28, y, inRx * 0.78, inRy * 0.92, Math.PI * 1.35, Math.PI * 0.65, 14);
      parts.polygons.push({
        points: [...cOut, ...cIn],
        fill: "#ECECEC",
        stroke: "none",
        z: 26,
      });
      parts.polylines.push({
        points: innerRim,
        closed: false,
        style: "solid",
        stroke: "#7A7A7A",
        strokeMult: 0.75,
        z: 27,
      });
    }

    if (item.holder) {
      lens3dDrawHolder(parts, x, y + ry - 4, w, rex, rey);
    }
  } else {
    // Cylindrical 3D glass lens ('cylindrical-convex' | 'cylindrical-concave')
    const isConvex = shape === "cylindrical-convex";
    const hw = w / 2;
    const hh = h / 2;
    const bulge = isConvex ? Math.min(t * 0.58, hw * 0.42) : -Math.min(t * 0.34, hw * 0.24);
    const depthX = Math.max(9, t * 1.1);
    const depthY = -Math.max(7, t * 0.56);
    const steps = 14;

    // Top cross-section curve (front edge & back edge)
    const topFront = [];
    const topBack = [];
    for (let i = 0; i <= steps; i++) {
      const s = -1 + (2 * i) / steps;
      const vx = x + s * hw;
      const curveOff = bulge * (1 - s * s);
      // Front face curve curves toward viewer (+y in top face projection), back face curves opposite
      topFront.push({ x: vx, y: y - hh + curveOff * 0.65 });
      topBack.push({ x: vx + depthX, y: y - hh + depthY - curveOff * 0.65 });
    }
    const botFront = topFront.map((p) => ({ x: p.x, y: p.y + h }));
    const botBack = topBack.map((p) => ({ x: p.x, y: p.y + h }));

    // Right flat vertical glass rim wall (shaded rimFill)
    parts.polygons.push({
      points: [
        topFront[steps],
        topBack[steps],
        botBack[steps],
        botFront[steps],
      ],
      fill: rimFill,
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: 20,
    });

    // Top curved glass face (shows unmistakable () or )( cylindrical cross-section!)
    parts.polygons.push({
      points: [...topFront, ...topBack.slice().reverse()],
      fill: "#EFEFEF",
      stroke: "ink",
      style: "solid",
      strokeMult: 1.0,
      z: 22,
    });

    // Opaque white front curved cylindrical face
    parts.polygons.push({
      points: [...topFront, ...botFront.slice().reverse()],
      fill: glassFill,
      stroke: "ink",
      style: "solid",
      strokeMult: 1.1,
      z: 25,
    });

    // Subtle vertical glass sheen lines on front cylindrical face
    for (const frac of isConvex ? [-0.32, 0.25] : [-0.45, 0.38]) {
      const lx = x + frac * hw;
      const yOff = bulge * (1 - frac * frac) * 0.65;
      parts.lines.push({
        x1: lx,
        y1: y - hh + yOff + 8,
        x2: lx,
        y2: y + hh + yOff - 8,
        style: "solid",
        stroke: "#B5B5B5",
        strokeMult: 0.6,
        z: 27,
      });
    }

    if (item.holder) {
      lens3dDrawHolder(parts, x, y + hh - 2, w, depthX * 0.65, depthY * 0.65);
    }
  }

  if (item.label) {
    const labelY = item.holder ? y - h / 2 - 15 : y + h / 2 + 16;
    parts.texts.push({
      x,
      y: labelY,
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
