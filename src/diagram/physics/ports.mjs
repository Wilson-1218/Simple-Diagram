/**
 * Declarative Component Ports Registry (`ports.mjs`).
 * Computes named world-space anchor coordinates `{ x, y }` for any physics item,
 * enabling port-to-port wiring (`from: "bat.pos", to: "sw.left"`) and anchor-attached
 * forces/callouts without manual pixel arithmetic.
 */

import { DEG, num } from "./core.mjs";

/**
 * Return a dictionary of named ports `{ portName: { x, y } }` for one physics item.
 * @param {object} item
 * @returns {Record<string, { x: number, y: number }>}
 */
export function getPhysicsPorts(item) {
  if (!item || typeof item !== "object") return {};
  const k = item.kind;

  if (k === "circuitComponent") {
    if (item.x1 != null && item.y1 != null && item.x2 != null && item.y2 != null) {
      const mx = (item.x1 + item.x2) / 2;
      const my = (item.y1 + item.y2) / 2;
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const pA = { x: item.x1, y: item.y1 };
      const pB = { x: item.x2, y: item.y2 };
      const ports = {
        a: pA,
        b: pB,
        left: item.x1 <= item.x2 ? pA : pB,
        right: item.x1 <= item.x2 ? pB : pA,
        top: item.y1 <= item.y2 ? pA : pB,
        bottom: item.y1 <= item.y2 ? pB : pA,
        center: { x: mx, y: my },
        above: { x: mx + nx * 18, y: my + ny * 18 },
        below: { x: mx - nx * 18, y: my - ny * 18 },
      };
      if (item.component === "cell" || item.component === "battery") {
        ports.pos = item.reverse ? pB : pA;
        ports.neg = item.reverse ? pA : pB;
      } else {
        ports.in = pA;
        ports.out = pB;
      }
      return ports;
    }
    if (item.x != null && item.y != null) {
      return { center: { x: item.x, y: item.y }, pin: { x: item.x, y: item.y } };
    }
  }

  if (k === "knifeSwitch") {
    const sc = num(item.scale, 1);
    const half = 22 * sc;
    return {
      left: { x: item.x - half, y: item.y },
      right: { x: item.x + half, y: item.y },
      center: { x: item.x, y: item.y },
      in: { x: item.x - half, y: item.y },
      out: { x: item.x + half, y: item.y },
    };
  }

  if (k === "meter3D") {
    const w = num(item.width, 64);
    const h = num(item.height, 44);
    const leftP = { x: item.x - w * 0.25, y: item.y + h * 0.36 };
    const rightP = { x: item.x + w * 0.25, y: item.y + h * 0.36 };
    return {
      center: { x: item.x, y: item.y },
      left: leftP,
      right: rightP,
      pos: leftP,
      neg: rightP,
      top: { x: item.x, y: item.y - h / 2 },
      bottom: { x: item.x, y: item.y + h / 2 },
    };
  }

  if (k === "block") {
    const hw = num(item.w != null ? item.w : item.width, 40) / 2;
    const hh = num(item.h != null ? item.h : item.height, 28) / 2;
    const rad = num(item.deg, 0) * DEG;
    const c = Math.cos(rad), s = Math.sin(rad);
    const toW = (u, v) => ({ x: item.x + u * c - v * s, y: item.y + u * s + v * c });
    return {
      center: toW(0, 0),
      top: toW(0, -hh),
      bottom: toW(0, hh),
      left: toW(-hw, 0),
      right: toW(hw, 0),
      topLeft: toW(-hw, -hh),
      topRight: toW(hw, -hh),
      bottomLeft: toW(-hw, hh),
      bottomRight: toW(hw, hh),
    };
  }

  if (k === "isoBox") {
    const hw = num(item.width, 60) / 2;
    const hh = num(item.height, 36) / 2;
    return {
      center: { x: item.x, y: item.y },
      top: { x: item.x, y: item.y - hh },
      bottom: { x: item.x, y: item.y + hh },
      left: { x: item.x - hw, y: item.y },
      right: { x: item.x + hw, y: item.y },
    };
  }

  if (k === "isoHelix") {
    const dirSign = item.leadDir === "up" ? -1 : 1;
    const termY = item.y + dirSign * (item.height / 2 + item.ry + item.leadLength);
    const theta0 = item.winding === "cw" ? 0.58 * Math.PI : 0.42 * Math.PI;
    const entryX = item.x + Math.cos(theta0) * item.rx;
    const exitX = item.x + (item.x - entryX);
    return {
      center: { x: item.x, y: item.y },
      in: { x: entryX, y: termY },
      out: { x: exitX, y: termY },
      left: { x: Math.min(entryX, exitX), y: termY },
      right: { x: Math.max(entryX, exitX), y: termY },
      top: { x: item.x, y: item.y - item.height / 2 - item.ry },
      bottom: { x: item.x, y: item.y + item.height / 2 + item.ry },
    };
  }

  if (k === "solenoid3D") {
    const hl = num(item.length, 90) / 2;
    const r = num(item.coreRadius, 18);
    if (item.orientation === "vertical") {
      return {
        center: { x: item.x, y: item.y },
        top: { x: item.x, y: item.y - hl },
        bottom: { x: item.x, y: item.y + hl },
        left: { x: item.x - r, y: item.y },
        right: { x: item.x + r, y: item.y },
        in: { x: item.x - r, y: item.y - hl * 0.7 },
        out: { x: item.x + r, y: item.y + hl * 0.7 },
      };
    }
    return {
      center: { x: item.x, y: item.y },
      left: { x: item.x - hl, y: item.y },
      right: { x: item.x + hl, y: item.y },
      in: { x: item.x - hl * 0.85, y: item.y + r },
      out: { x: item.x + hl * 0.85, y: item.y + r },
    };
  }

  if (k === "pulley") {
    const r = num(item.r, 14);
    return {
      center: { x: item.x, y: item.y },
      top: { x: item.x, y: item.y - r },
      bottom: { x: item.x, y: item.y + r },
      left: { x: item.x - r, y: item.y },
      right: { x: item.x + r, y: item.y },
    };
  }

  if (k === "stamp" || k === "isoCylinder" || k === "pivot" || k === "particle") {
    const r = k === "stamp" ? 28 * num(item.scale, 1) : k === "isoCylinder" ? num(item.rx, 30) : num(item.r || item.size, 14);
    return {
      center: { x: item.x, y: item.y },
      top: { x: item.x, y: item.y - r },
      bottom: { x: item.x, y: item.y + r },
      left: { x: item.x - r, y: item.y },
      right: { x: item.x + r, y: item.y },
    };
  }

  if (item.x != null && item.y != null) {
    return { center: { x: item.x, y: item.y } };
  }
  return {};
}

/**
 * Resolve a port reference string `"itemId.portName"` (or `"itemId"`, defaulting to `"center"`)
 * against `doc.physics` or `doc.points`. Returns `{ x, y }` or null if not found.
 * @param {object} doc
 * @param {string} ref
 */
export function resolvePortRef(doc, ref) {
  if (typeof ref !== "string" || !ref.trim()) return null;
  const s = ref.trim();
  const dot = s.indexOf(".");
  const id = dot >= 0 ? s.slice(0, dot) : s;
  const portName = dot >= 0 ? s.slice(dot + 1) : "center";
  if (doc && Array.isArray(doc.physics)) {
    const item = doc.physics.find((p) => p && p.id === id);
    if (item) {
      const ports = getPhysicsPorts(item);
      if (ports[portName]) return ports[portName];
      if (ports.center) return ports.center;
    }
  }
  if (doc && Array.isArray(doc.points)) {
    const pt = doc.points.find((p) => p && p.id === id);
    if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
      return { x: pt.x, y: pt.y };
    }
  }
  return null;
}
