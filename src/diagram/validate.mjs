import {
  CURRENT_FORMAT_VERSION,
  LINE_STYLES,
  CURVE_TYPES,
  CURVE_PARAM_SPECS,
  FILL_PATTERNS,
  DOC_ARRAY_KEYS,
} from "./empty-doc.mjs";
import { normalizeBoxWhisker } from "./box-whisker.mjs";
import { normalizeBarChart } from "./bar-chart.mjs";
import { normalizeStatChart } from "./stat-charts.mjs";
import { normalizePhysicsItem } from "./physics/index.mjs";
import { approxTextWidth } from "./length-mark.mjs";
import { expandLatexMath } from "./math-text.mjs";

const MARKERS = new Set(["x", "foot", "none"]);
const GRID_MODES = new Set(["square", "triangle"]);
const CURVE_EXPR_MISTAKE_KEYS = ["expr", "expression", "equation", "formula", "fn", "func"];

/**
 * @typedef {{ ok: boolean, errors: string[], warnings?: string[] }} ValidateResult
 */

/**
 * Validate a Simple Diagram JSON document.
 * Missing formatVersion is treated as v1 (legacy saves).
 * @param {unknown} doc
 * @returns {ValidateResult}
 */
export function validateDiagram(doc) {
  const errors = [];
  const warnings = [];

  if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
    return { ok: false, errors: ["document must be a plain object"], warnings };
  }

  const d = /** @type {Record<string, unknown>} */ (doc);

  let formatVersion = CURRENT_FORMAT_VERSION;
  if (d.formatVersion == null || d.formatVersion === "") {
    warnings.push("formatVersion missing — treating as 1 (legacy)");
    formatVersion = 1;
  } else {
    const fv = Number(d.formatVersion);
    if (!Number.isFinite(fv) || fv < 1) {
      errors.push(`invalid formatVersion: ${JSON.stringify(d.formatVersion)}`);
    } else if (fv > CURRENT_FORMAT_VERSION) {
      errors.push(
        `unsupported formatVersion ${fv} (this tool supports ≤ ${CURRENT_FORMAT_VERSION})`
      );
    } else {
      formatVersion = fv;
    }
  }

  for (const key of DOC_ARRAY_KEYS) {
    if (d[key] != null && !Array.isArray(d[key])) {
      errors.push(`${key} must be an array`);
    }
  }

  /** @type {Map<string, object>} */
  const points = new Map();
  if (Array.isArray(d.points)) {
    for (let i = 0; i < d.points.length; i++) {
      const p = d.points[i];
      const path = `points[${i}]`;
      if (!p || typeof p !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      if (typeof p.id !== "string" || !p.id) {
        errors.push(`${path}.id must be a non-empty string`);
      } else if (points.has(p.id)) {
        errors.push(`duplicate point id: ${p.id}`);
      } else {
        points.set(p.id, p);
      }
      if (!Number.isFinite(Number(p.x)) || !Number.isFinite(Number(p.y))) {
        errors.push(`${path} needs finite x,y`);
      }
      if (p.marker != null && !MARKERS.has(p.marker)) {
        warnings.push(`${path}.marker unknown: ${p.marker}`);
      }
    }
  }

  /** @type {Map<string, object>} */
  const segments = new Map();
  if (Array.isArray(d.segments)) {
    for (let i = 0; i < d.segments.length; i++) {
      const s = d.segments[i];
      const path = `segments[${i}]`;
      if (!s || typeof s !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      if (typeof s.id !== "string" || !s.id) errors.push(`${path}.id required`);
      else if (segments.has(s.id)) errors.push(`duplicate segment id: ${s.id}`);
      else segments.set(s.id, s);
      if (!points.has(s.a)) errors.push(`${path}.a missing point ref: ${s.a}`);
      if (!points.has(s.b)) errors.push(`${path}.b missing point ref: ${s.b}`);
      if (s.a === s.b) errors.push(`${path} a and b must differ`);
      if (s.style != null && !LINE_STYLES.has(s.style)) {
        errors.push(`${path}.style invalid: ${s.style}`);
      }
    }
  }

  function needPoint(ref, path) {
    if (typeof ref !== "string" || !ref) {
      errors.push(`${path} missing point id`);
      return;
    }
    if (!points.has(ref)) errors.push(`${path} missing point ref: ${ref}`);
  }

  function needSegment(ref, path) {
    if (typeof ref !== "string" || !ref) {
      errors.push(`${path} missing segment id`);
      return;
    }
    if (!segments.has(ref)) errors.push(`${path} missing segment ref: ${ref}`);
  }

  if (Array.isArray(d.labels)) {
    for (let i = 0; i < d.labels.length; i++) {
      const l = d.labels[i];
      const path = `labels[${i}]`;
      if (!l || typeof l !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      needPoint(l.pointId, `${path}.pointId`);
      if (typeof l.text !== "string") errors.push(`${path}.text must be a string`);
    }
  }

  if (Array.isArray(d.texts)) {
    for (let i = 0; i < d.texts.length; i++) {
      const tx = d.texts[i];
      const path = `texts[${i}]`;
      if (!tx || typeof tx !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      if (typeof tx.text !== "string") errors.push(`${path}.text must be a string`);
      if (!Number.isFinite(Number(tx.x)) || !Number.isFinite(Number(tx.y))) {
        errors.push(`${path}.x/y must be finite numbers`);
      }
      if (tx.align != null) {
        const a = String(tx.align).toLowerCase();
        if (a !== "center" && a !== "left" && a !== "right") {
          errors.push(`${path}.align must be center|left|right`);
        }
      }
    }
  }

  if (Array.isArray(d.rightAngles)) {
    for (let i = 0; i < d.rightAngles.length; i++) {
      const r = d.rightAngles[i];
      const path = `rightAngles[${i}]`;
      if (!r || typeof r !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      needPoint(r.vertex, `${path}.vertex`);
      needPoint(r.arm1, `${path}.arm1`);
      needPoint(r.arm2, `${path}.arm2`);
    }
  }

  if (Array.isArray(d.angleArcs)) {
    for (let i = 0; i < d.angleArcs.length; i++) {
      const a = d.angleArcs[i];
      const path = `angleArcs[${i}]`;
      if (!a || typeof a !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      needPoint(a.vertex, `${path}.vertex`);
      needPoint(a.arm1, `${path}.arm1`);
      needPoint(a.arm2, `${path}.arm2`);
    }
  }

  for (const key of ["parallelMarks", "equalMarks", "lengthLabels", "midTicks"]) {
    if (!Array.isArray(d[key])) continue;
    for (let i = 0; i < d[key].length; i++) {
      const m = d[key][i];
      const path = `${key}[${i}]`;
      if (!m || typeof m !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      if (key === "lengthLabels") {
        if (m.segmentId != null && String(m.segmentId) !== "") {
          needSegment(m.segmentId, `${path}.segmentId`);
        } else if (m.a != null || m.b != null) {
          needPoint(m.a, `${path}.a`);
          needPoint(m.b, `${path}.b`);
        } else if (
          Number.isFinite(Number(m.x1)) &&
          Number.isFinite(Number(m.y1)) &&
          Number.isFinite(Number(m.x2)) &&
          Number.isFinite(Number(m.y2))
        ) {
          // standalone world-coordinate dimension mark
        } else {
          errors.push(`${path} requires segmentId, (a, b), or finite (x1, y1, x2, y2)`);
        }
      } else {
        needSegment(m.segmentId, `${path}.segmentId`);
      }
      if (key === "midTicks" && m.pointId != null) needPoint(m.pointId, `${path}.pointId`);
      if (key === "lengthLabels" && m.text != null && typeof m.text !== "string") {
        errors.push(`${path}.text must be a string`);
      }
    }
  }

  if (Array.isArray(d.circles)) {
    for (let i = 0; i < d.circles.length; i++) {
      const c = d.circles[i];
      const path = `circles[${i}]`;
      if (!c || typeof c !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      needPoint(c.centerId, `${path}.centerId`);
      needPoint(c.throughId, `${path}.throughId`);
      if (c.style != null && !LINE_STYLES.has(c.style)) {
        errors.push(`${path}.style invalid: ${c.style}`);
      }
    }
  }

  if (Array.isArray(d.ellipses)) {
    for (let i = 0; i < d.ellipses.length; i++) {
      const e = d.ellipses[i];
      const path = `ellipses[${i}]`;
      if (!e || typeof e !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      needPoint(e.centerId, `${path}.centerId`);
      needPoint(e.rxId, `${path}.rxId`);
      needPoint(e.ryId, `${path}.ryId`);
    }
  }

  if (Array.isArray(d.sectors)) {
    for (let i = 0; i < d.sectors.length; i++) {
      const s = d.sectors[i];
      const path = `sectors[${i}]`;
      if (!s || typeof s !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      needPoint(s.centerId, `${path}.centerId`);
      needPoint(s.startId, `${path}.startId`);
      needPoint(s.endId, `${path}.endId`);
      if (s.mode != null && s.mode !== "arc" && s.mode !== "sector") {
        errors.push(`${path}.mode must be "arc" or "sector"`);
      }
    }
  }

  if (Array.isArray(d.fills)) {
    for (let i = 0; i < d.fills.length; i++) {
      const f = d.fills[i];
      const path = `fills[${i}]`;
      if (!f || typeof f !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      if (typeof f.id !== "string" || !f.id) errors.push(`${path}.id required`);
      const kind =
        f.kind === "sector" ||
        f.kind === "segment" ||
        f.kind === "polyArc" ||
        f.kind === "pathFill"
          ? f.kind
          : "polygon";
      if (f.kind != null && kind === "polygon" && f.kind !== "polygon") {
        errors.push(`${path}.kind must be polygon|sector|segment|polyArc|pathFill`);
      }
      if (kind === "pathFill") {
        if (!Array.isArray(f.edges) || f.edges.length < 2) {
          errors.push(`${path}.edges must be an array of ≥2 edges`);
        } else {
          for (let j = 0; j < f.edges.length; j++) {
            const e = f.edges[j];
            const ep = `${path}.edges[${j}]`;
            if (!e || typeof e !== "object") {
              errors.push(`${ep} must be an object`);
              continue;
            }
            if (e.type === "line") {
              needPoint(e.a, `${ep}.a`);
              needPoint(e.b, `${ep}.b`);
            } else if (e.type === "arc") {
              needPoint(e.centerId, `${ep}.centerId`);
              needPoint(e.from, `${ep}.from`);
              needPoint(e.to, `${ep}.to`);
            } else {
              errors.push(`${ep}.type must be line|arc`);
            }
          }
        }
      } else if (kind === "polygon") {
        if (!Array.isArray(f.pointIds) || f.pointIds.length < 3) {
          errors.push(`${path}.pointIds must be an array of ≥3 ids`);
        } else {
          for (let j = 0; j < f.pointIds.length; j++) {
            needPoint(f.pointIds[j], `${path}.pointIds[${j}]`);
          }
        }
      } else if (kind === "polyArc") {
        if (!Array.isArray(f.pointIds) || f.pointIds.length < 2) {
          errors.push(`${path}.pointIds must be an array of ≥2 ids`);
        } else {
          for (let j = 0; j < f.pointIds.length; j++) {
            needPoint(f.pointIds[j], `${path}.pointIds[${j}]`);
          }
        }
        needPoint(f.centerId, `${path}.centerId`);
        needPoint(f.startId, `${path}.startId`);
        needPoint(f.endId, `${path}.endId`);
      } else if (kind === "sector") {
        needPoint(f.centerId, `${path}.centerId`);
        needPoint(f.startId, `${path}.startId`);
        needPoint(f.endId, `${path}.endId`);
      } else {
        needPoint(f.startId, `${path}.startId`);
        needPoint(f.endId, `${path}.endId`);
        if (f.circleId != null) {
          if (typeof f.circleId !== "string" || !f.circleId) {
            errors.push(`${path}.circleId invalid`);
          } else if (Array.isArray(d.circles) && !d.circles.some((c) => c.id === f.circleId)) {
            errors.push(`${path}.circleId missing circle ref: ${f.circleId}`);
          }
        } else if (f.centerId != null) {
          needPoint(f.centerId, `${path}.centerId`);
        } else {
          errors.push(`${path} segment fill needs circleId or centerId`);
        }
      }
      if (f.opacity != null && !Number.isFinite(Number(f.opacity))) {
        errors.push(`${path}.opacity must be finite`);
      } else if (f.opacity != null) {
        const o = Number(f.opacity);
        if (o < 0 || o > 1) errors.push(`${path}.opacity must be in [0,1]`);
      }
      if (f.color != null && typeof f.color !== "string") {
        errors.push(`${path}.color must be a string`);
      }
      if (f.pattern != null && !FILL_PATTERNS.has(String(f.pattern).trim().toLowerCase())) {
        warnings.push(`${path}.pattern unknown: ${f.pattern} (expected: ${[...FILL_PATTERNS].join("|")})`);
      }
    }
  }

  if (d.layers != null) {
    if (typeof d.layers !== "object" || Array.isArray(d.layers)) {
      errors.push("layers must be an object");
    } else {
      for (const k of [
        "gridShow",
        "gridLock",
        "coordsShow",
        "coordsLock",
        "helpersShow",
        "helpersLock",
        "solutionShow",
      ]) {
        if (d.layers[k] != null && typeof d.layers[k] !== "boolean") {
          warnings.push(`layers.${k} should be boolean`);
        }
      }
    }
  }

  if (Array.isArray(d.coordPlots)) {
    for (let i = 0; i < d.coordPlots.length; i++) {
      const p = d.coordPlots[i];
      const path = `coordPlots[${i}]`;
      if (!p || typeof p !== "object") {
        errors.push(`${path} must be an object`);
        continue;
      }
      for (const n of [
        "ox",
        "oy",
        "unitPx",
        "xmin",
        "xmax",
        "ymin",
        "ymax",
        "xUnitPx",
        "yUnitPx",
        "xStep",
        "yStep",
      ]) {
        if (p[n] != null && !Number.isFinite(Number(p[n]))) {
          errors.push(`${path}.${n} must be finite`);
        }
      }
      if (p.unitPx != null && Number(p.unitPx) <= 0) {
        errors.push(`${path}.unitPx must be > 0`);
      }
      if (p.xmin != null && p.xmax != null && Number(p.xmin) >= Number(p.xmax)) {
        errors.push(`${path}: xmin must be < xmax`);
      }
      if (p.ymin != null && p.ymax != null && Number(p.ymin) >= Number(p.ymax)) {
        errors.push(`${path}: ymin must be < ymax`);
      }
      if (p.xScale === "log" && !(Number(p.xmin) > 0)) {
        errors.push(`${path}: xScale "log" requires xmin > 0`);
      }
      if (p.yScale === "log" && !(Number(p.ymin) > 0)) {
        errors.push(`${path}: yScale "log" requires ymin > 0`);
      }
      if (p.gridContrast != null && p.gridContrast !== "default" && p.gridContrast !== "exam") {
        errors.push(`${path}.gridContrast must be "default" or "exam"`);
      }
      for (const tickKey of ["xTicks", "yTicks"]) {
        if (p[tickKey] != null && !Array.isArray(p[tickKey])) {
          errors.push(`${path}.${tickKey} must be an array`);
        }
      }
      if (Array.isArray(p.curves)) {
        for (let j = 0; j < p.curves.length; j++) {
          const c = p.curves[j];
          const cp = `${path}.curves[${j}]`;
          if (!c || typeof c !== "object") {
            errors.push(`${cp} must be an object`);
            continue;
          }
          for (const bad of CURVE_EXPR_MISTAKE_KEYS) {
            if (c[bad] !== undefined) {
              errors.push(
                `${cp}.${bad} is unsupported — use "type" + "params" (e.g. {"type":"line","params":{"m":2,"c":1}})`
              );
            }
          }
          if (c.type == null || String(c.type).trim() === "") {
            errors.push(`${cp}.type required`);
          } else if (!CURVE_TYPES.has(c.type)) {
            errors.push(`${cp}.type unknown: ${c.type}`);
          }
          if (c.params != null && (typeof c.params !== "object" || Array.isArray(c.params))) {
            errors.push(`${cp}.params must be an object`);
          } else if (c.params && c.type && CURVE_PARAM_SPECS[c.type]) {
            const allowed = new Set(CURVE_PARAM_SPECS[c.type].keys);
            for (const [pk, pv] of Object.entries(c.params)) {
              if (!allowed.has(pk)) {
                errors.push(
                  `${cp}.params.${pk} unknown for type "${c.type}" (allowed: ${CURVE_PARAM_SPECS[c.type].keys.join(", ")})`
                );
              } else if (pk === "points") {
                if (!Array.isArray(pv) || pv.filter((x) => x != null).length < 2) {
                  errors.push(`${cp}.params.points must be an array with ≥2 [x,y] points`);
                }
              } else if (pk === "coeffs") {
                if (!Array.isArray(pv) || pv.length < 1 || !pv.every((n) => Number.isFinite(Number(n)))) {
                  errors.push(`${cp}.params.coeffs must be a non-empty array of finite numbers`);
                }
              } else if (pk !== "circleForm" && !(pk === "base" && (pv === "e" || pv === "E"))) {
                if (pv != null && !Number.isFinite(Number(pv))) {
                  errors.push(`${cp}.params.${pk} must be finite`);
                }
              }
            }
          }
          if (c.endpoints != null) {
            const validEnd = (v) => v === "open" || v === "closed" || v === "none";
            if (!Array.isArray(c.endpoints) || c.endpoints.length < 2 || !validEnd(c.endpoints[0]) || !validEnd(c.endpoints[1])) {
              errors.push(`${cp}.endpoints must be [left, right] of "open"|"closed"|"none"`);
            }
          }
          if (c.style != null && c.style !== "solid" && c.style !== "dashed" && c.style !== "dotted" && c.style !== "dashdot") {
            errors.push(`${cp}.style must be solid|dashed|dotted|dashdot`);
          }
          if (c.domain != null) {
            const ok =
              Array.isArray(c.domain) &&
              c.domain.length >= 2 &&
              Number.isFinite(Number(c.domain[0])) &&
              Number.isFinite(Number(c.domain[1]));
            if (!ok) errors.push(`${cp}.domain must be [uMin, uMax]`);
          }
        }
      }
    }
  }

  if (Array.isArray(d.boxWhiskers)) {
    for (let i = 0; i < d.boxWhiskers.length; i++) {
      const bw = d.boxWhiskers[i];
      const path = `boxWhiskers[${i}]`;
      try {
        normalizeBoxWhisker(bw, { requireId: true });
      } catch (e) {
        errors.push(`${path}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  if (Array.isArray(d.barCharts)) {
    for (let i = 0; i < d.barCharts.length; i++) {
      const bc = d.barCharts[i];
      const path = `barCharts[${i}]`;
      try {
        if (bc && (bc.kind === "ogive" || bc.kind === "histogram" || bc.kind === "dots" || bc.kind === "stemLeaf")) {
          normalizeStatChart(bc);
        } else normalizeBarChart(bc, { requireId: true });
      } catch (e) {
        errors.push(`${path}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  if (Array.isArray(d.physics)) {
    const physIds = new Set();
    for (let i = 0; i < d.physics.length; i++) {
      const ph = d.physics[i];
      const path = `physics[${i}]`;
      if (!ph || typeof ph !== "object" || Array.isArray(ph)) {
        errors.push(`${path} must be an object`);
        continue;
      }
      if (typeof ph.id !== "string" || !ph.id) {
        errors.push(`${path}.id required`);
      } else if (physIds.has(ph.id)) {
        errors.push(`duplicate physics id: ${ph.id}`);
      } else {
        physIds.add(ph.id);
      }
      try {
        normalizePhysicsItem(ph);
      } catch (e) {
        errors.push(`${path}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  if (d.view != null) {
    if (typeof d.view !== "object" || Array.isArray(d.view)) {
      errors.push("view must be an object");
    } else {
      const v = d.view;
      for (const k of ["x", "y", "scale"]) {
        if (v[k] != null && !Number.isFinite(Number(v[k]))) {
          errors.push(`view.${k} must be finite`);
        }
      }
      if (v.scale != null && Number(v.scale) <= 0) {
        errors.push("view.scale must be > 0");
      }
    }
  }

  if (d.gridMode != null && !GRID_MODES.has(d.gridMode)) {
    errors.push(`gridMode invalid: ${d.gridMode}`);
  }

  if (d.exportCrop != null) {
    if (typeof d.exportCrop !== "object") {
      errors.push("exportCrop must be an object or null");
    } else {
      for (const k of ["minX", "minY", "maxX", "maxY"]) {
        if (!Number.isFinite(Number(d.exportCrop[k]))) {
          errors.push(`exportCrop.${k} must be finite`);
        }
      }
    }
  }

  // Geometric layout checks (warning-only; does not fail ok)
  if (errors.length === 0) {
    checkLabelLayoutWarnings(d, points, warnings);
  }

  // Silence unused in case we expand formatVersion branching later
  void formatVersion;

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Liang-Barsky segment-AABB intersection test.
 * Returns true if segment (ax,ay)-(bx,by) intersects [x0,x1]×[y0,y1].
 */
function segmentIntersectsBox(ax, ay, bx, by, box) {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const checks = [
    [-dx, ax - box.x0],
    [dx, box.x1 - ax],
    [-dy, ay - box.y0],
    [dy, box.y1 - ay],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function boxesOverlap(a, b, pad = 0) {
  return (
    a.x0 - pad < b.x1 &&
    a.x1 + pad > b.x0 &&
    a.y0 - pad < b.y1 &&
    a.y1 + pad > b.y0
  );
}

function visibleTextForBox(raw) {
  let s = String(raw || "");
  s = expandLatexMath(s);
  s = s.replace(/\$/g, "").replace(/[{}_^\\]/g, "");
  return s;
}

function estimateLabelBox(x, y, text, fs, anchor = "middle") {
  const clean = visibleTextForBox(text);
  const tw = Math.max(fs * 0.5, approxTextWidth(clean, fs) * 0.88);
  const hh = fs * 0.42;
  let x0;
  let x1;
  if (anchor === "start") {
    x0 = x;
    x1 = x + tw;
  } else if (anchor === "end") {
    x0 = x - tw;
    x1 = x;
  } else {
    x0 = x - tw / 2;
    x1 = x + tw / 2;
  }
  return { x0, y0: y - hh, x1, y1: y + hh };
}

function checkLabelLayoutWarnings(d, points, warnings) {
  const labels = Array.isArray(d.labels) ? d.labels : [];
  const texts = Array.isArray(d.texts) ? d.texts : [];
  if (!labels.length && !texts.length) return;
  const solVisible = !(d.layers && d.layers.solutionShow === false);
  const isShown = (el) => solVisible || !el || el.role !== "solution";
  const segs = (Array.isArray(d.segments) ? d.segments : []).filter(
    (s) => s && typeof s === "object" && s.hidden !== true && isShown(s)
  );
  const defaultFs = Number(d.labelFontSize) > 0 ? Number(d.labelFontSize) : 16;

  // Incident count per pointId
  const degreeMap = new Map();
  for (const s of segs) {
    degreeMap.set(s.a, (degreeMap.get(s.a) || 0) + 1);
    degreeMap.set(s.b, (degreeMap.get(s.b) || 0) + 1);
  }

  const labelEntries = [];
  for (const lab of labels) {
    if (!lab || typeof lab !== "object" || !isShown(lab) || !String(lab.text || "").trim()) continue;
    const p = points.get(lab.pointId);
    if (!p) continue;
    const x = Number(p.x) + (Number(lab.ox) || 0);
    const y = Number(p.y) + (Number(lab.oy) || 0);
    const fs = Number(lab.size) > 0 ? Number(lab.size) : defaultFs;
    const anchor = lab.anchor === "end" ? "end" : lab.anchor === "start" ? "start" : "middle";
    const box = estimateLabelBox(x, y, lab.text, fs, anchor);
    labelEntries.push({ lab, p, box, degree: degreeMap.get(lab.pointId) || 0 });
  }

  // 1. Label vs segment overlap
  for (const entry of labelEntries) {
    const { lab, box, degree } = entry;
    for (const s of segs) {
      const a = points.get(s.a);
      const b = points.get(s.b);
      if (!a || !b) continue;
      let ax = Number(a.x);
      let ay = Number(a.y);
      let bx = Number(b.x);
      let by = Number(b.y);
      const len = Math.hypot(bx - ax, by - ay);
      if (!(len > 1e-6)) continue;
      const isIncident = s.a === lab.pointId || s.b === lab.pointId;
      if (isIncident) {
        const trim = Math.min(6, len * 0.25) / len;
        if (s.a === lab.pointId) {
          ax = ax + (bx - ax) * trim;
          ay = ay + (by - ay) * trim;
        } else {
          bx = bx + (ax - bx) * trim;
          by = by + (ay - by) * trim;
        }
      }
      if (segmentIntersectsBox(ax, ay, bx, by, box)) {
        const tag = isIncident
          ? degree >= 3
            ? `incident segment ${s.id} (${s.a}-${s.b}) [interior junction, degree ${degree}]`
            : `incident segment ${s.id} (${s.a}-${s.b})`
          : `segment ${s.id} (${s.a}-${s.b})`;
        warnings.push(`label-overlap-segment: label "${lab.text}" (${lab.pointId}) overlaps ${tag}`);
      }
    }
  }

  // 2. Pairwise label vs label overlap
  for (let i = 0; i < labelEntries.length; i++) {
    for (let j = i + 1; j < labelEntries.length; j++) {
      const a = labelEntries[i];
      const b = labelEntries[j];
      if (boxesOverlap(a.box, b.box, 0)) {
        warnings.push(
          `label-overlap-label: label "${a.lab.text}" (${a.lab.pointId}) overlaps label "${b.lab.text}" (${b.lab.pointId})`
        );
      }
    }
  }

  // 3. Non-rotated text boxes: label-vs-text, text-vs-text, and text-vs-segment
  const textEntries = [];
  for (const tx of texts) {
    if (!tx || typeof tx !== "object" || !isShown(tx) || !String(tx.text || "").trim()) continue;
    if (Number.isFinite(Number(tx.rotate)) && Number(tx.rotate) !== 0) continue;
    const fs = Number(tx.size) > 0 ? Number(tx.size) : defaultFs;
    const align = String(tx.align || "center").toLowerCase();
    const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
    const box = estimateLabelBox(Number(tx.x), Number(tx.y), tx.text, fs, anchor);
    textEntries.push({ tx, box });
  }
  for (const tEntry of textEntries) {
    for (const entry of labelEntries) {
      if (boxesOverlap(entry.box, tEntry.box, 0)) {
        warnings.push(
          `label-overlap-text: label "${entry.lab.text}" (${entry.lab.pointId}) overlaps text "${tEntry.tx.text}" (${tEntry.tx.id || "text"})`
        );
      }
    }
  }
  for (let i = 0; i < textEntries.length; i++) {
    for (let j = i + 1; j < textEntries.length; j++) {
      if (boxesOverlap(textEntries[i].box, textEntries[j].box, 0)) {
        warnings.push(
          `text-overlap-text: text "${textEntries[i].tx.text}" (${textEntries[i].tx.id || "text"}) overlaps text "${textEntries[j].tx.text}" (${textEntries[j].tx.id || "text"})`
        );
      }
    }
  }
}
