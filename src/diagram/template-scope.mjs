/**
 * Isolate internal ids when a template is expanded into a document that
 * already has some of those ids, or when the caller passes idPrefix.
 * A template with no clash and no idPrefix is returned unchanged (cloned).
 */

const ID_DEF_KEYS = ["id", "id2", "aId", "bId", "footId", "circleId"];
const CIRCLE_ID_DEF_OPS = new Set(["addTriangleCenter", "addIncircle", "addCircumcircle"]);
const REF_KEYS = [
  "id", "id2", "a", "b", "c", "aId", "bId", "footId", "pointId",
  "centerId", "throughId", "onCircle", "circleId", "startId", "endId",
  "touchId", "segmentId", "vertex", "arm1", "arm2",
  "avoidPointId", "nearPointId", "at", "to", "from",
  "plotId", "curve1", "curve2", "of1", "of2",
  // Ellipse radii are point ids. The packet's sample list omitted them;
  // without these, a second ellipse template keeps the old point name.
  "rxId", "ryId",
];

/**
 * @param {object[]} rawOps
 * @param {Set<string>} existingIdsSet mutated: claims ids this template keeps or creates
 * @param {string} [explicitPrefix]
 * @returns {object[]}
 */
export function remapTemplateOpsIds(rawOps, existingIdsSet, explicitPrefix = "") {
  const cloned = JSON.parse(JSON.stringify(rawOps));
  const declared = new Set();
  for (const op of cloned) {
    if (!op || typeof op !== "object") continue;
    if (op.op === "remove" || op.op === "movePoint") continue;
    for (const k of ID_DEF_KEYS) {
      if (typeof op[k] === "string" && op[k].trim()) {
        if (k === "circleId" && !CIRCLE_ID_DEF_OPS.has(op.op)) continue;
        declared.add(op[k].trim());
      }
    }
    if (Array.isArray(op.ids)) op.ids.forEach((x) => typeof x === "string" && declared.add(x));
    if (Array.isArray(op.touchIds)) op.touchIds.forEach((x) => typeof x === "string" && declared.add(x));
  }

  const idMap = new Map();
  let seq = 1;
  for (const oldId of declared) {
    if (explicitPrefix || existingIdsSet.has(oldId)) {
      // Packet prose: ${prefix}_${oldId}. The docx sample wrote `{oldId}`
      // without $, which would give every id the same string.
      let newId = explicitPrefix ? `${explicitPrefix}_${oldId}` : `${oldId}__t${seq}`;
      while (existingIdsSet.has(newId) || (declared.has(newId) && newId !== oldId)) {
        seq++;
        newId = `${oldId}__t${seq}`;
      }
      idMap.set(oldId, newId);
      existingIdsSet.add(newId);
    } else {
      existingIdsSet.add(oldId);
    }
  }
  if (idMap.size === 0) return cloned;

  const mapId = (v) => (typeof v === "string" && idMap.has(v) ? idMap.get(v) : v);
  for (const op of cloned) {
    if (!op || typeof op !== "object") continue;
    if (op.label === true && typeof op.id === "string") {
      op.label = op.id;
    }
    for (const k of REF_KEYS) {
      if (typeof op[k] === "string") {
        op[k] = mapId(op[k]);
      } else if (op[k] && typeof op[k] === "object" && !Array.isArray(op[k])) {
        if (typeof op[k].a === "string") op[k].a = mapId(op[k].a);
        if (typeof op[k].b === "string") op[k].b = mapId(op[k].b);
        if (typeof op[k].id === "string") op[k].id = mapId(op[k].id);
      }
    }
    for (const arrKey of ["pointIds", "segmentIds", "ids", "touchIds"]) {
      if (Array.isArray(op[arrKey])) op[arrKey] = op[arrKey].map(mapId);
    }
    if (Array.isArray(op.edges)) {
      for (const e of op.edges) {
        if (!e || typeof e !== "object") continue;
        for (const ek of ["a", "b", "from", "to", "centerId", "circleId"]) {
          if (typeof e[ek] === "string") e[ek] = mapId(e[ek]);
        }
      }
    }
    if (Array.isArray(op.curves)) {
      for (const cv of op.curves) {
        if (cv && typeof cv.id === "string") cv.id = mapId(cv.id);
      }
    }
  }
  return cloned;
}

/** True when clipboard text is a Simple Diagram ops payload (fences allowed). */
export function isDirectDiagramPaste(raw) {
  let text = String(raw || "").trim();
  const fence = /^```(?:json|JSON)?\s*\n?([\s\S]*?)\n?```$/;
  const m = text.match(fence);
  if (m) text = m[1].trim();
  else if (text.startsWith("```")) {
    text = text.replace(/^```(?:json|JSON)?\s*\n?/, "").replace(/\n?```\s*$/, "").trim();
  }
  if (!text || (text[0] !== "[" && text[0] !== "{")) return false;
  if (!text.includes('"op"') && !text.includes('"ops"')) return false;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}
