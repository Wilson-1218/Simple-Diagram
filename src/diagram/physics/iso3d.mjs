/**
 * Unified Lightweight 3D Isometric / Oblique Projection Module (`iso3d.mjs` v14.1.0).
 * HKEAA Flat Exam-Ink default (restrained matte grayscale; optional gradient:true):
 * - isoBox / addIsoBox: 3-face shaded cuboid/slab with optional dashed hidden edges
 * - isoCylinder / addIsoCylinder: 3D cylinder / hollow drum (flat matte HKEAA default)
 * - isoHelix / addIsoHelix: 96-sample smooth 3D parametric coil with non-crossing right exit
 * - isoFiberBundle / addIsoFiberBundle: true curved 90° (or straight) 3D coherent fiber bundle
 */

import {
  DEG,
  cleanColor,
  cleanStr,
  copyPhysicsMeta,
  emptyParts,
  num,
  pushFilledArrowHead,
  reqNum,
  sampleCubicBezier,
  sampleEllipseArc,
} from "./core.mjs";

/**
 * Standard oblique-isometric projection: +x right, +y down, +z recedes along (depthDeg, depthRatio).
 */
export function makeIsoProjector(ox, oy, depthDeg = -35, depthRatio = 0.52) {
  const rad = depthDeg * DEG;
  const zx = Math.cos(rad) * depthRatio;
  const zy = Math.sin(rad) * depthRatio;
  return (x, y, z) => ({
    x: ox + x + z * zx,
    y: oy + y + z * zy,
  });
}

// ---------------------------------------------------------------------------
// 1. isoBox / addIsoBox
// ---------------------------------------------------------------------------

export function normalizeIsoBox(raw) {
  const ctx = "addIsoBox";
  const item = {
    kind: "isoBox",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    width: Math.max(8, num(raw.width != null ? raw.width : raw.w, 60)),
    height: Math.max(8, num(raw.height != null ? raw.height : raw.h, 36)),
    depth: Math.max(6, num(raw.depth != null ? raw.depth : raw.d, 40)),
    depthDeg: num(raw.depthDeg, -35),
    depthRatio: Math.max(0.15, Math.min(1, num(raw.depthRatio, 0.52))),
    hiddenEdges: raw.hiddenEdges === true,
  };
  const fillFront = cleanColor(raw.fillFront != null ? raw.fillFront : raw.fill);
  const fillTop = cleanColor(raw.fillTop);
  const fillSide = cleanColor(raw.fillSide);
  if (fillFront) item.fillFront = fillFront;
  if (fillTop) item.fillTop = fillTop;
  if (fillSide) item.fillSide = fillSide;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  const topLabel = cleanStr(raw.topLabel);
  if (topLabel) item.topLabel = topLabel;
  const sideLabel = cleanStr(raw.sideLabel);
  if (sideLabel) item.sideLabel = sideLabel;
  return copyPhysicsMeta(item, raw);
}

export function isoBoxParts(item) {
  const parts = emptyParts();
  const hw = item.width / 2;
  const hh = item.height / 2;
  const d = item.depth;
  const P = makeIsoProjector(item.x, item.y, item.depthDeg, item.depthRatio);

  const fTL = P(-hw, -hh, 0), fTR = P(hw, -hh, 0), fBR = P(hw, hh, 0), fBL = P(-hw, hh, 0);
  const bTL = P(-hw, -hh, d), bTR = P(hw, -hh, d), bBR = P(hw, hh, d), bBL = P(-hw, hh, d);

  const rad = item.depthDeg * DEG;
  const showRight = Math.cos(rad) >= 0;
  const showTop = Math.sin(rad) <= 0;

  // Visible top/bottom face (flat matte HKEAA light gray)
  const topFace = showTop ? [fTL, bTL, bTR, fTR] : [fBL, bBL, bBR, fBR];
  parts.polygons.push({ points: topFace, fill: item.fillTop || "#f0f0f0", stroke: "ink", strokeMult: 1.05, z: 1 });

  // Visible side face (restrained medium-light gray)
  const sideFace = showRight ? [fTR, bTR, bBR, fBR] : [fTL, bTL, bBL, fBL];
  parts.polygons.push({ points: sideFace, fill: item.fillSide || "#dcdcdc", stroke: "ink", strokeMult: 1.05, z: 1 });

  // Front face
  parts.polygons.push({
    points: [fTL, fTR, fBR, fBL],
    fill: item.fillFront || "paper",
    stroke: "ink",
    strokeMult: 1.15,
    z: 2,
  });

  if (item.hiddenEdges) {
    const backV = showRight ? (showTop ? bBL : bTL) : showTop ? bBR : bTR;
    const hTargets = showRight
      ? showTop ? [fBL, bTL, bBR] : [fTL, bBL, bTR]
      : showTop ? [fBR, bTR, bBL] : [fTR, bBR, bTL];
    for (const q of hTargets) {
      parts.lines.push({ x1: backV.x, y1: backV.y, x2: q.x, y2: q.y, style: "dashed", strokeMult: 0.72, z: 3 });
    }
  }

  if (item.label) {
    const c = P(0, 0, 0);
    parts.texts.push({ x: c.x, y: c.y, text: item.label, size: 14, anchor: "middle", baseline: "middle", z: 10 });
  }
  if (item.topLabel) {
    const c = P(0, showTop ? -hh : hh, d * 0.5);
    parts.texts.push({ x: c.x, y: c.y, text: item.topLabel, size: 12.5, anchor: "middle", baseline: "middle", italic: false, z: 10 });
  }
  if (item.sideLabel) {
    const c = P(showRight ? hw : -hw, 0, d * 0.5);
    parts.texts.push({ x: c.x, y: c.y, text: item.sideLabel, size: 12.5, anchor: "middle", baseline: "middle", italic: false, z: 10 });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 2. isoCylinder / addIsoCylinder (Flat matte HKEAA exam ink by default!)
// ---------------------------------------------------------------------------

export function normalizeIsoCylinder(raw) {
  const ctx = "addIsoCylinder";
  const orient = String(raw.orientation || "vertical").trim().toLowerCase() === "horizontal" ? "horizontal" : "vertical";
  const item = {
    kind: "isoCylinder",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    rx: Math.max(8, num(raw.rx != null ? raw.rx : raw.radius, 34)),
    ry: Math.max(4, num(raw.ry, Math.max(8, num(raw.rx != null ? raw.rx : raw.radius, 34)) * 0.32)),
    height: Math.max(12, num(raw.height != null ? raw.height : raw.length, 68)),
    orientation: orient,
    hollow: raw.hollow === true,
    showHiddenBack: raw.showHiddenBack !== false,
    gradient: raw.gradient === true, // HKEAA flat matte default (no PowerPoint sheen unless opted in!)
  };
  const fill = cleanColor(raw.fill);
  if (fill) item.fill = fill;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelPos === "below" || raw.labelPos === "inside") item.labelPos = raw.labelPos;
  return copyPhysicsMeta(item, raw);
}

export function isoCylinderParts(item) {
  const parts = emptyParts();
  const { x, y, rx, ry, height, orientation, hollow, showHiddenBack, gradient } = item;
  const bodyFill = item.fill || (gradient ? (orientation === "vertical" ? "grad:cylinderH" : "grad:cylinderV") : "#f2f2f2");

  if (orientation === "vertical") {
    const hh = height / 2;
    const topY = y - hh;
    const botY = y + hh;
    const botFront = sampleEllipseArc(x, botY, rx, ry, 0, Math.PI, 36);
    const topFront = sampleEllipseArc(x, topY, rx, ry, Math.PI, 0, 36);
    parts.polygons.push({ points: [...botFront, ...topFront], fill: bodyFill, stroke: "none", z: 1 });

    parts.lines.push({ x1: x - rx, y1: topY, x2: x - rx, y2: botY, style: "solid", strokeMult: 1.15, z: 3 });
    parts.lines.push({ x1: x + rx, y1: topY, x2: x + rx, y2: botY, style: "solid", strokeMult: 1.15, z: 3 });

    parts.polylines.push({ points: botFront, closed: false, style: "solid", strokeMult: 1.15, z: 3 });
    if (showHiddenBack) {
      const botBack = sampleEllipseArc(x, botY, rx, ry, Math.PI, Math.PI * 2, 28);
      parts.polylines.push({ points: botBack, closed: false, style: "dashed", strokeMult: 0.78, z: 2 });
    }

    const topRim = sampleEllipseArc(x, topY, rx, ry, 0, Math.PI * 2, 48);
    parts.polygons.push({
      points: topRim,
      fill: hollow ? "#e4e4e4" : "#fafafa",
      stroke: "ink",
      strokeMult: 1.15,
      z: 4,
    });
    if (hollow) {
      const innerRim = sampleEllipseArc(x, topY, rx * 0.85, ry * 0.8, 0, Math.PI * 2, 40);
      parts.polygons.push({ points: innerRim, fill: "#ffffff", stroke: "ink", strokeMult: 0.85, z: 5 });
    }
  } else {
    const hl = height / 2;
    const leftX = x - hl;
    const rightX = x + hl;
    const rVert = rx;
    const rPersp = ry;
    const leftFront = sampleEllipseArc(leftX, y, rPersp, rVert, Math.PI / 2, (3 * Math.PI) / 2, 32);
    const rightBack = sampleEllipseArc(rightX, y, rPersp, rVert, -Math.PI / 2, Math.PI / 2, 32);
    parts.polygons.push({ points: [...leftFront, ...rightBack], fill: bodyFill, stroke: "none", z: 1 });
    parts.lines.push({ x1: leftX, y1: y - rVert, x2: rightX, y2: y - rVert, style: "solid", strokeMult: 1.15, z: 3 });
    parts.lines.push({ x1: leftX, y1: y + rVert, x2: rightX, y2: y + rVert, style: "solid", strokeMult: 1.15, z: 3 });
    parts.polylines.push({ points: leftFront, closed: false, style: "solid", strokeMult: 1.15, z: 3 });
    if (showHiddenBack) {
      const leftBack = sampleEllipseArc(leftX, y, rPersp, rVert, -Math.PI / 2, Math.PI / 2, 24);
      parts.polylines.push({ points: leftBack, closed: false, style: "dashed", strokeMult: 0.78, z: 2 });
    }
    const rightRim = sampleEllipseArc(rightX, y, rPersp, rVert, 0, Math.PI * 2, 44);
    parts.polygons.push({
      points: rightRim,
      fill: hollow ? "#e4e4e4" : "#fafafa",
      stroke: "ink",
      strokeMult: 1.15,
      z: 4,
    });
    if (hollow) {
      const innerRim = sampleEllipseArc(rightX, y, rPersp * 0.8, rVert * 0.85, 0, Math.PI * 2, 36);
      parts.polygons.push({ points: innerRim, fill: "#ffffff", stroke: "ink", strokeMult: 0.85, z: 5 });
    }
  }

  if (item.label) {
    // Auto-place multi-word labels neatly below vertical cylinders so they never crowd cylinder walls
    const wideLabel = item.label.length * 7.2 > rx * 1.55;
    const placeBelow = item.labelPos === "below" || (item.labelPos !== "inside" && orientation === "vertical" && wideLabel);
    const ly = placeBelow ? y + height / 2 + ry + 15 : y;
    parts.texts.push({ x, y: ly, text: item.label, size: 13.5, anchor: "middle", baseline: "middle", italic: false, z: 10 });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 3. isoHelix / addIsoHelix (96-sample smooth 3D coil, non-crossing right exit!)
// ---------------------------------------------------------------------------

export function normalizeIsoHelix(raw) {
  const ctx = "addIsoHelix";
  const orient = String(raw.orientation || "flat").trim().toLowerCase() === "horizontal" ? "horizontal" : "flat";
  const winding = String(raw.winding || "cw").trim().toLowerCase() === "ccw" ? "ccw" : "cw";
  const leadDir = String(raw.leadDir || "down").trim().toLowerCase() === "up" ? "up" : "down";
  const item = {
    kind: "isoHelix",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    rx: Math.max(12, num(raw.rx != null ? raw.rx : raw.radius, 48)),
    ry: Math.max(5, num(raw.ry, 15)),
    height: Math.max(4, num(raw.height != null ? raw.height : raw.length, 26)),
    turns: Math.max(1, Math.min(16, num(raw.turns, 3))),
    orientation: orient,
    winding,
    leadDir,
    leadLength: Math.max(0, num(raw.leadLength, 28)),
    terminals: raw.terminals !== false,
    currentArrow: raw.currentArrow !== false,
    halo: raw.halo !== false,
  };
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  const currentLabel = cleanStr(raw.currentLabel);
  if (currentLabel) item.currentLabel = currentLabel;
  return copyPhysicsMeta(item, raw);
}

export function isoHelixParts(item) {
  const parts = emptyParts();
  const { x, y, rx, ry, height, turns, winding, leadDir, leadLength, terminals, currentArrow, halo } = item;
  const dirSign = leadDir === "up" ? -1 : 1; // +1 = leads go down (+y)
  const yStart = y - dirSign * (height / 2);
  const yEnd = y + dirSign * (height / 2);
  const pitch = height / turns;

  // Authentic 2024-PHY-P1B-Q12-fig1 geometry:
  // Entry lead rises cleanly on front-left (theta0 = 0.58*PI -> x = x - 0.25*rx, front y = +0.97*ry).
  // Winding sweeps smoothly (96 samples/turn!) clockwise-from-above (left -> back -> right -> front),
  // ending cleanly on the bottom-right (tEnd = turns - 0.22 -> theta ≈ 0.14*PI -> right side),
  // then curving smoothly into the symmetric right terminal (x + 0.25*rx) — NEVER crossing left lead!
  const wSign = winding === "cw" ? 1 : -1;
  const theta0 = winding === "cw" ? 0.58 * Math.PI : 0.42 * Math.PI;
  const tEnd = Math.max(0.75, turns - 0.22);
  const totalSteps = Math.max(96, Math.round(tEnd * 96));

  const ptAt = (t) => {
    const th = theta0 + wSign * t * Math.PI * 2;
    return {
      x: x + Math.cos(th) * rx,
      y: yStart + dirSign * t * pitch + Math.sin(th) * ry,
    };
  };

  // Single ultra-smooth continuous helical polyline (merged seamlessly with right exit lead when present!)
  const coilPts = [];
  for (let i = 0; i <= totalSteps; i++) {
    coilPts.push(ptAt((tEnd * i) / totalSteps));
  }

  const pEntry = ptAt(0);
  const pExit = ptAt(tEnd);
  const termY = yEnd + dirSign * (ry + leadLength);

  if (leadLength > 0) {
    // Symmetric left entry & right exit terminal x positions
    const entryX = pEntry.x;
    const exitX = x + (x - entryX);
    const entryEnd = { x: entryX, y: termY };
    const exitKneeY = yEnd + dirSign * (ry + leadLength * 0.34);
    const exitKnee = { x: exitX, y: exitKneeY };
    const exitEnd = { x: exitX, y: termY };

    // Left vertical entry lead: localized white halo ONLY across the lower coil-crossing zone
    // (never cuts top turn corner at pEntry and never slices the lower current arrowhead!)
    if (halo) {
      parts.lines.push({
        x1: entryX,
        y1: pEntry.y + dirSign * 4,
        x2: entryX,
        y2: yEnd + dirSign * (ry + 3),
        style: "solid",
        strokeMult: 1.3,
        halo: true,
        z: 5,
      });
    }
    parts.lines.push({
      x1: entryEnd.x,
      y1: entryEnd.y,
      x2: pEntry.x,
      y2: pEntry.y,
      style: "solid",
      strokeMult: 1.3,
      halo: false,
      z: 6,
    });

    // Smooth C1-tangent right exit lead merged directly into coilPts (100% single continuous path, zero seam!)
    const thEnd = theta0 + wSign * tEnd * Math.PI * 2;
    const tanX = -Math.sin(thEnd) * rx * wSign;
    const tanY = Math.cos(thEnd) * ry * wSign + dirSign * (pitch / (Math.PI * 2));
    const tanLen = Math.hypot(tanX, tanY) || 1;
    const exitSpan = Math.hypot(exitKnee.x - pExit.x, exitKnee.y - pExit.y);
    const exitCurve = sampleCubicBezier(
      pExit,
      { x: pExit.x + (tanX / tanLen) * exitSpan * 0.42, y: pExit.y + (tanY / tanLen) * exitSpan * 0.42 },
      { x: exitX, y: exitKneeY - dirSign * (exitSpan * 0.35) },
      exitKnee,
      24
    );
    coilPts.push(...exitCurve.slice(1), exitEnd);

    if (currentArrow) {
      // Solid black arrowheads strictly at z: 9 (above ALL leads and halos — zero white split!)
      const arrowY = yEnd + dirSign * (ry + leadLength * 0.62);
      pushFilledArrowHead(parts, entryX, arrowY - dirSign * 4.5, 0, -dirSign, 8.2, 3.2, 9);
      pushFilledArrowHead(parts, exitX, arrowY + dirSign * 4.5, 0, dirSign, 8.2, 3.2, 9);
      if (item.currentLabel) {
        parts.texts.push({
          x: entryX - 11,
          y: arrowY,
          text: item.currentLabel,
          size: 14,
          anchor: "end",
          baseline: "middle",
          italic: true,
          z: 10,
        });
      }
    }

    if (terminals) {
      parts.circles.push({ cx: entryEnd.x, cy: entryEnd.y, r: 3.5, fill: "paper", strokeMult: 1.35, z: 8 });
      parts.circles.push({ cx: exitEnd.x, cy: exitEnd.y, r: 3.5, fill: "paper", strokeMult: 1.35, z: 8 });
    }
  }
  parts.polylines.push({
    points: coilPts,
    closed: false,
    style: "solid",
    strokeMult: 1.3,
    z: 2,
  });

  if (item.label) {
    parts.texts.push({
      x: x + rx + 14,
      y,
      text: item.label,
      size: 13.5,
      anchor: "start",
      baseline: "middle",
      italic: false,
      z: 10,
    });
  }
  return parts;
}

// ---------------------------------------------------------------------------
// 4. isoFiberBundle / addIsoFiberBundle (True Curved 90° 3D Optical Fiber Bundle!)
// ---------------------------------------------------------------------------

export function normalizeIsoFiberBundle(raw) {
  const ctx = "addIsoFiberBundle";
  const item = {
    kind: "isoFiberBundle",
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    size: Math.max(20, num(raw.size, 42)),
    length: Math.max(30, num(raw.length, 92)),
    rows: Math.max(2, Math.min(10, Math.round(num(raw.rows, 6)))),
    cols: Math.max(2, Math.min(10, Math.round(num(raw.cols, 6)))),
    bendDeg: Math.max(0, Math.min(120, num(raw.bendDeg, 90))),
    depthDeg: num(raw.depthDeg, -24),
    depthRatio: Math.max(0.2, Math.min(0.9, num(raw.depthRatio, 0.62))),
  };
  const label = cleanStr(raw.label);
  if (label) item.label = label;
  return copyPhysicsMeta(item, raw);
}

export function isoFiberBundleParts(item) {
  const parts = emptyParts();
  const { x, y, size, length, rows, cols, bendDeg, depthDeg, depthRatio } = item;

  if (bendDeg >= 15) {
    // Authentic HKDSE 2012-PHY-P2-Q4.2 curved 90° coherent optical fiber bundle:
    // Sweeps smoothly from a horizontal-facing bottom-left input end around a graceful 90° arch
    // to a crisp 6x6 vertical square exit grid face on the RIGHT (facing directly toward an observer eye on the right!).
    const rIn = Math.max(22, length * 0.33);
    const rOut = rIn + size;
    const radDepth = depthDeg * DEG;
    const dxZ = Math.cos(radDepth) * size * depthRatio;
    const dyZ = Math.sin(radDepth) * size * depthRatio;
    // Center of curvature sits below-right of the input end so the arch sweeps from left (PI) up to top-right (PI/2) or 90° arch
    // Even clearer (matching 2012 Q4.2): input end sits lower-left (angle = 190°..180°), arches up-right to exit face at angle = 0° (vertical right face!)
    // Actually in 2012 Q4.2: the fiber bundle enters from LOWER-LEFT sloping up-right, arches 90°, and exits horizontally at RIGHT facing RIGHT (vertical 6x6 face visible on right!).
    // Center of quarter-circle arc at (cx, cy):
    //   theta = PI   (left horizontal base, facing DOWN-LEFT) -> sweeps clockwise to
    //   theta = 1.5*PI (top vertical exit face, facing RIGHT!)
    const cx = x + rIn * 0.35;
    const cy = y + rIn * 0.65;
    const aStart = Math.PI;       // input face at bottom-left (horizontal slit/grid)
    const aEnd = Math.PI * 1.5;   // exit face at top-right (vertical 6x6 grid facing RIGHT!)
    const steps = 36;

    const arcPt = (radius, a, zFrac = 0) => ({
      x: cx + Math.cos(a) * radius + zFrac * dxZ,
      y: cy + Math.sin(a) * radius + zFrac * dyZ,
    });

    // 1. Curved outer top band (between z=0 and z=1 along r=rOut) — flat light gray #ececec
    const outerF = [], outerB = [];
    for (let i = 0; i <= steps; i++) {
      const a = aStart + ((aEnd - aStart) * i) / steps;
      outerF.push(arcPt(rOut, a, 0));
      outerB.push(arcPt(rOut, a, 1));
    }
    parts.polygons.push({ points: [...outerF, ...outerB.slice().reverse()], fill: "#eeeeee", stroke: "ink", strokeMult: 1.15, z: 1 });

    // Concentric fiber striations along curved outer top band
    for (let c = 1; c < cols; c++) {
      const zf = c / cols;
      const linePts = [];
      for (let i = 0; i <= steps; i++) {
        linePts.push(arcPt(rOut, aStart + ((aEnd - aStart) * i) / steps, zf));
      }
      parts.polylines.push({ points: linePts, closed: false, style: "solid", strokeMult: 0.55, z: 2 });
    }

    // 2. Curved front side face (z=0, between rIn and rOut) — flat paper white with concentric fiber arcs
    const innerF = [];
    for (let i = 0; i <= steps; i++) {
      const a = aStart + ((aEnd - aStart) * i) / steps;
      innerF.push(arcPt(rIn, a, 0));
    }
    parts.polygons.push({ points: [...outerF, ...innerF.slice().reverse()], fill: "paper", stroke: "ink", strokeMult: 1.2, z: 3 });

    for (let r = 1; r < rows; r++) {
      const radR = rIn + (r / rows) * size;
      const arcPts = [];
      for (let i = 0; i <= steps; i++) {
        arcPts.push(arcPt(radR, aStart + ((aEnd - aStart) * i) / steps, 0));
      }
      parts.polylines.push({ points: arcPts, closed: false, style: "solid", strokeMult: 0.55, z: 4 });
    }

    // 3. Visible shaded inner arch soffit (solid architectural underside between z=0 and z=1 along r=rIn)
    const innerB = [];
    for (let i = 0; i <= 28; i++) {
      innerB.push(arcPt(rIn, aStart + ((aEnd - aStart) * i) / 28, 1));
    }
    parts.polygons.push({ points: [...innerF, ...innerB.slice().reverse()], fill: "#e6e6e6", stroke: "none", z: 1 });
    parts.polylines.push({ points: innerB, closed: false, style: "solid", strokeMult: 1.05, z: 2 });

    // 4. Right EXIT 6x6 grid face at a = aEnd (vertical parallelogram facing RIGHT directly toward observer eye!)
    const eTL = arcPt(rOut, aEnd, 0), eTR = arcPt(rOut, aEnd, 1);
    const eBR = arcPt(rIn, aEnd, 1), eBL = arcPt(rIn, aEnd, 0);
    parts.polygons.push({ points: [eTL, eTR, eBR, eBL], fill: "paper", stroke: "ink", strokeMult: 1.25, z: 5 });
    for (let c = 1; c < cols; c++) {
      const f = c / cols;
      const p0 = arcPt(rOut, aEnd, f), p1 = arcPt(rIn, aEnd, f);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 0.6, z: 6 });
    }
    for (let r = 1; r < rows; r++) {
      const radR = rIn + (r / rows) * size;
      const p0 = arcPt(radR, aEnd, 0), p1 = arcPt(radR, aEnd, 1);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 0.6, z: 6 });
    }

    // 5. Bottom-left INPUT rim edges (front solid + visible inner underside edge solid)
    const inL = arcPt(rOut, aStart, 0), inR = arcPt(rIn, aStart, 0);
    const inB = arcPt(rIn, aStart, 1);
    parts.lines.push({ x1: inL.x, y1: inL.y, x2: inR.x, y2: inR.y, style: "solid", strokeMult: 1.2, z: 5 });
    parts.lines.push({ x1: inR.x, y1: inR.y, x2: inB.x, y2: inB.y, style: "solid", strokeMult: 1.05, z: 2 });

    if (item.label) {
      parts.texts.push({ x: cx - rIn * 0.2, y: cy + 20, text: item.label, size: 13, anchor: "middle", baseline: "middle", italic: false, z: 10 });
    }
    return parts;
  }

  // Straight fallback (bendDeg < 15)
  const hs = size / 2;
  const P = makeIsoProjector(x, y, depthDeg, depthRatio);
  const fTL = P(-hs, -hs, 0), fTR = P(hs, -hs, 0), fBR = P(hs, hs, 0), fBL = P(-hs, hs, 0);
  const bTL = P(-hs, -hs, length), bTR = P(hs, -hs, length), bBR = P(hs, hs, length), bBL = P(-hs, hs, length);
  parts.polygons.push({ points: [fTL, bTL, bTR, fTR], fill: "#f0f0f0", stroke: "ink", strokeMult: 1.1, z: 1 });
  parts.polygons.push({ points: [fTR, bTR, bBR, fBR], fill: "#dcdcdc", stroke: "ink", strokeMult: 1.1, z: 1 });
  parts.polygons.push({ points: [fTL, fTR, fBR, fBL], fill: "paper", stroke: "ink", strokeMult: 1.2, z: 3 });
  for (let c = 1; c < cols; c++) {
    const u = -hs + (c / cols) * size;
    const p0 = P(u, -hs, 0), p1 = P(u, hs, 0), pb = P(u, -hs, length);
    parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 0.6, z: 4 });
    parts.lines.push({ x1: p0.x, y1: p0.y, x2: pb.x, y2: pb.y, style: "solid", strokeMult: 0.55, z: 2 });
  }
  for (let r = 1; r < rows; r++) {
    const v = -hs + (r / rows) * size;
    const p0 = P(-hs, v, 0), p1 = P(hs, v, 0), pb = P(hs, v, length);
    parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 0.6, z: 4 });
    parts.lines.push({ x1: p1.x, y1: p1.y, x2: pb.x, y2: pb.y, style: "solid", strokeMult: 0.55, z: 2 });
  }
  if (item.label) {
    parts.texts.push({ x, y: y + hs + 16, text: item.label, size: 13, anchor: "middle", baseline: "middle", italic: false, z: 10 });
  }
  return parts;
}
