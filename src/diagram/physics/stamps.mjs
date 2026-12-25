/**
 * HKDSE Technical Vector Stamp Library (`stamps.mjs` v14.1.0).
 * 16 curated, publication-grade black-and-white examination textbook technical icons.
 * Every stamp is strictly centered at local (0, 0), uses smooth cubic Bézier contours
 * and HKEAA flat exam ink (no cartoon polygons, no organic human/hand blobs — those
 * remain cleanly routed to Nano Banana).
 */

import {
  DEG,
  cleanColor,
  cleanStr,
  cleanStyle,
  copyPhysicsMeta,
  emptyParts,
  num,
  reqNum,
  sampleCubicBezier,
  sampleEllipseArc,
} from "./core.mjs";

const STAMP_DRAWERS = {
  // 1. Authentic HKEAA side-view observer eye (looking RIGHT by default; flipX:true looks LEFT!)
  eyeSide(parts, T, { style }) {
    // Wide-flared open upper & lower eyelids meeting sharply at left corner (-18, 0)
    const upper = sampleCubicBezier({ x: -18, y: 0 }, { x: -4, y: -6 }, { x: 8, y: -12 }, { x: 20, y: -16 }, 16).map((p) => T(p.x, p.y));
    const lower = sampleCubicBezier({ x: -18, y: 0 }, { x: -4, y: 6 }, { x: 8, y: 12 }, { x: 20, y: 16 }, 16).map((p) => T(p.x, p.y));
    parts.polylines.push({ points: upper, closed: false, style, strokeMult: 1.2, z: 2 });
    parts.polylines.push({ points: lower, closed: false, style, strokeMult: 1.2, z: 2 });
    // Curved anterior cornea arc spanning between eyelids
    const cornea = sampleCubicBezier({ x: 10, y: -11.5 }, { x: 18, y: -5 }, { x: 18, y: 5 }, { x: 10, y: 11.5 }, 16).map((p) => T(p.x, p.y));
    parts.polylines.push({ points: cornea, closed: false, style, strokeMult: 1.05, z: 2 });
    // Sleek vertical black elliptical pupil right behind cornea
    const pupil = sampleEllipseArc(11.5, 0, 2.6, 6.2, 0, Math.PI * 2, 20).map((p) => T(p.x, p.y));
    parts.polygons.push({ points: pupil, fill: "ink", stroke: "none", z: 3 });
  },

  // 2. Authentic side-view physics loudspeaker (magnet housing + flared cone + bezel + terminals)
  loudspeaker(parts, T, { style, fill }) {
    // Rear cylindrical magnet housing
    const mag = [[-26, -10], [-10, -10], [-10, 10], [-26, 10]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: mag, fill: fill || "#e2e2e2", stroke: "ink", style, strokeMult: 1.15, z: 1 });
    // Flared trapezoidal acoustic cone
    const cone = [[-10, -10], [18, -24], [18, 24], [-10, 10]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: cone, fill: "paper", stroke: "ink", style, strokeMult: 1.2, z: 2 });
    // Front thick speaker rim flange
    const rim = [[18, -25], [22, -25], [22, 25], [18, 25]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: rim, fill: "#d4d4d4", stroke: "ink", style, strokeMult: 1.05, z: 3 });
    // Rear wire terminals
    for (const v of [-5, 5]) {
      const a = T(-26, v), b = T(-34, v);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, strokeMult: 1.0, z: 1 });
    }
  },

  // 3. Authentic handheld studio microphone (mesh grille ball + equatorial ring + tapered shaft)
  microphone(parts, T, { style, fill, sc }) {
    // Tapered cylindrical body tilted 45° (centered neatly at 0,0)
    const shaft = [[-3, -2], [3, 4], [24, 21], [19, 26]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: shaft, fill: fill || "#e6e6e6", stroke: "ink", style, strokeMult: 1.1, z: 1 });
    // Collar ring
    const col = [[-5, -4], [4, 5], [1, 8], [-8, -1]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: col, fill: "#555555", stroke: "ink", style, strokeMult: 0.9, z: 2 });
    // Spherical wire-mesh grille head with fine cross-hatched studio mesh + equatorial band
    const c = T(-10, -10);
    parts.circles.push({ cx: c.x, cy: c.y, r: 10.5 * sc, fill: "#f4f4f4", stroke: "ink", style, strokeMult: 1.15, z: 3 });
    for (const d of [-4.2, 4.2]) {
      const m0 = T(-10 + d - 6.2, -10 + d + 6.2), m1 = T(-10 + d + 6.2, -10 + d - 6.2);
      parts.lines.push({ x1: m0.x, y1: m0.y, x2: m1.x, y2: m1.y, style, strokeMult: 0.55, z: 4 });
      const n0 = T(-10 + d - 6.2, -10 - d - 6.2), n1 = T(-10 + d + 6.2, -10 - d + 6.2);
      parts.lines.push({ x1: n0.x, y1: n0.y, x2: n1.x, y2: n1.y, style, strokeMult: 0.55, z: 4 });
    }
    const eq0 = T(-17.4, -2.6), eq1 = T(-2.6, -17.4);
    parts.lines.push({ x1: eq0.x, y1: eq0.y, x2: eq1.x, y2: eq1.y, style, strokeMult: 1.75, z: 5 });
  },

  // 4. Sleek aerodynamic side-profile sedan (smooth cubic Bézier roof & hood)
  car(parts, T, { style, fill, sc }) {
    const roof = sampleCubicBezier({ x: -24, y: -3 }, { x: -16, y: -19 }, { x: 10, y: -19 }, { x: 20, y: -3 }, 16);
    const body = [
      { x: -42, y: 11 }, { x: -42, y: 1 }, { x: -36, y: -3 },
      ...roof,
      { x: 38, y: -1 }, { x: 43, y: 4 }, { x: 43, y: 11 },
    ].map((p) => T(p.x, p.y));
    parts.polygons.push({ points: body, fill: fill || "#ededed", stroke: "ink", style, strokeMult: 1.15, z: 1 });
    // Windshield & side windows
    const winL = [[-19, -3], [-12, -14], [-1, -14], [-1, -3]].map(([u, v]) => T(u, v));
    const winR = [[2, -3], [2, -14], [10, -14], [17, -3]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: winL, fill: "paper", stroke: "ink", style, strokeMult: 0.8, z: 2 });
    parts.polygons.push({ points: winR, fill: "paper", stroke: "ink", style, strokeMult: 0.8, z: 2 });
    // Wheels with clean white fender clearance
    for (const wx of [-23, 24]) {
      const c = T(wx, 11);
      parts.circles.push({ cx: c.x, cy: c.y, r: 9.2 * sc, fill: "#2b2b2b", stroke: "ink", style, strokeMult: 0.9, z: 3 });
      parts.circles.push({ cx: c.x, cy: c.y, r: 4.4 * sc, fill: "paper", stroke: "ink", style, strokeMult: 0.8, z: 4 });
    }
  },

  // 5. Authentic HKDSE lab dynamics trolley (wooden slab + spring plunger/dowel + twin axle wheels)
  trolley(parts, T, { style, fill, sc }) {
    const body = [[-36, -8], [36, -8], [36, 6], [-36, 6]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: body, fill: fill || "#e6e6e6", stroke: "ink", style, strokeMult: 1.2, z: 1 });
    // Front spring plunger pin
    const p0 = T(36, -1), p1 = T(42, -1), p2 = T(42, -5), p3 = T(42, 3);
    parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style, strokeMult: 1.1, z: 1 });
    parts.lines.push({ x1: p2.x, y1: p2.y, x2: p3.x, y2: p3.y, style, strokeMult: 1.25, z: 1 });
    for (const wx of [-21, 21]) {
      const c = T(wx, 9);
      parts.circles.push({ cx: c.x, cy: c.y, r: 7.2 * sc, fill: "paper", stroke: "ink", style, strokeMult: 1.35, z: 2 });
      parts.circles.push({ cx: c.x, cy: c.y, r: 2.2 * sc, fill: "ink", strokeMult: 0, z: 3 });
    }
  },

  // 6. Supermarket shopping trolley (clean wire basket + push handle + undercarriage + casters)
  shoppingTrolley(parts, T, { style, fill, sc }) {
    const basket = [[-26, -22], [34, -16], [26, 4], [-20, 4]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: basket, fill: fill || "paper", stroke: "ink", style, strokeMult: 1.15, z: 1 });
    for (const f of [0.25, 0.5, 0.75]) {
      const p0 = T(-26 + f * 60, -22 + f * 6);
      const p1 = T(-20 + f * 46, 4);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style, strokeMult: 0.6, z: 2 });
    }
    for (const f of [0.35, 0.7]) {
      const a = T(-26 + f * 6, -22 + f * 26);
      const b = T(34 - f * 8, -16 + f * 20);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, strokeMult: 0.6, z: 2 });
    }
    const frame = [[-38, -28], [-26, -22], [-20, 4], [-26, 17], [26, 17]].map(([u, v]) => T(u, v));
    parts.polylines.push({ points: frame, closed: false, style, strokeMult: 1.35, z: 3 });
    for (const wx of [-21, 21]) {
      const c = T(wx, 22);
      parts.circles.push({ cx: c.x, cy: c.y, r: 5.0 * sc, fill: "paper", stroke: "ink", style, strokeMult: 1.15, z: 4 });
      parts.circles.push({ cx: c.x, cy: c.y, r: 1.7 * sc, fill: "ink", strokeMult: 0, z: 5 });
    }
  },

  // 7. Technical quadcopter drone profile
  drone(parts, T, { style, fill }) {
    const body = [[-16, -6], [16, -6], [11, 6], [-11, 6]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: body, fill: fill || "#dcdcdc", stroke: "ink", style, strokeMult: 1.15, z: 2 });
    for (const sx of [-1, 1]) {
      const a0 = T(sx * 14, -2), a1 = T(sx * 34, -2);
      parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style, strokeMult: 1.4, z: 1 });
      const pod = [[sx * 31, -8], [sx * 37, -8], [sx * 37, 2], [sx * 31, 2]].map(([u, v]) => T(u, v));
      parts.polygons.push({ points: pod, fill: "#444444", stroke: "ink", style, strokeMult: 0.9, z: 3 });
      const p0 = T(sx * 20, -10), p1 = T(sx * 46, -10);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style, strokeMult: 1.4, z: 4 });
      const skid = [[sx * 9, 6], [sx * 14, 17], [sx * 22, 17]].map(([u, v]) => T(u, v));
      parts.polylines.push({ points: skid, closed: false, style, strokeMult: 1.05, z: 1 });
    }
  },

  // 8. Architectural house (pitched roof with eaves overhang, chimney, door, mullioned windows)
  house(parts, T, { style, fill }) {
    const chim = [[14, -28], [22, -28], [22, -10], [14, -10]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: chim, fill: "#d8d8d8", stroke: "ink", style, strokeMult: 1.0, z: 1 });
    const wall = [[-26, -3], [26, -3], [26, 28], [-26, 28]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: wall, fill: fill || "paper", stroke: "ink", style, strokeMult: 1.15, z: 1 });
    const roof = [[-35, -3], [0, -29], [35, -3]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: roof, fill: "#dcdcdc", stroke: "ink", style, strokeMult: 1.2, z: 2 });
    const door = [[-5.5, 11], [5.5, 11], [5.5, 28], [-5.5, 28]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: door, fill: "#ececec", stroke: "ink", style, strokeMult: 0.95, z: 3 });
    for (const wx of [-16, 16]) {
      const win = [[wx - 5, 4], [wx + 5, 4], [wx + 5, 14], [wx - 5, 14]].map(([u, v]) => T(u, v));
      parts.polygons.push({ points: win, fill: "paper", stroke: "ink", style, strokeMult: 0.85, z: 3 });
      const m0 = T(wx, 4), m1 = T(wx, 14), h0 = T(wx - 5, 9), h1 = T(wx + 5, 9);
      parts.lines.push({ x1: m0.x, y1: m0.y, x2: m1.x, y2: m1.y, style, strokeMult: 0.6, z: 4 });
      parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style, strokeMult: 0.6, z: 4 });
    }
  },

  // 9. Tilted 4x3 photovoltaic solar panel on twin-strut stand
  solarPanel(parts, T, { style, fill }) {
    const panel = [[-30, -15], [36, -15], [24, 12], [-42, 12]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: panel, fill: fill || "#eaeaea", stroke: "ink", style, strokeMult: 1.25, z: 2 });
    for (let i = 1; i <= 3; i++) {
      const f = i / 4;
      const a = T(-30 + f * 66, -15), b = T(-42 + f * 66, 12);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, strokeMult: 0.7, z: 3 });
    }
    for (const f of [0.33, 0.66]) {
      const a = T(-30 - f * 12, -15 + f * 27), b = T(36 - f * 12, -15 + f * 27);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, strokeMult: 0.7, z: 3 });
    }
    // Sturdy twin support pedestal
    const leg = [[-8, 12], [-2, 12], [-2, 25], [-8, 25]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: leg, fill: "#d4d4d4", stroke: "ink", style, strokeMult: 1.0, z: 1 });
    const base = [[-22, 25], [14, 25], [14, 28], [-22, 28]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: base, fill: "#cccccc", stroke: "ink", style, strokeMult: 1.0, z: 1 });
  },

  // 10. Wind turbine (tapered tubular tower + nacelle + 3 aerodynamic Bezier blades)
  windTurbine(parts, T, { style, fill, sc }) {
    const tower = [[-2.2, -14], [2.2, -14], [5.2, 36], [-5.2, 36]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: tower, fill: fill || "#ebebeb", stroke: "ink", style, strokeMult: 1.05, z: 1 });
    for (const deg of [-90, 30, 150]) {
      const a = deg * DEG;
      const c = Math.cos(a), s = Math.sin(a);
      const blade = [
        [0, 0],
        [c * 11 - s * 3.4, s * 11 + c * 3.4],
        [c * 31, s * 31],
        [c * 11 + s * 2.0, s * 11 - c * 2.0],
      ].map(([u, v]) => T(u, -14 + v));
      parts.polygons.push({ points: blade, fill: "paper", stroke: "ink", style, strokeMult: 1.0, z: 2 });
    }
    const hub = T(0, -14);
    parts.circles.push({ cx: hub.x, cy: hub.y, r: 3.6 * sc, fill: "#333333", stroke: "ink", style, strokeMult: 0.9, z: 3 });
  },

  // 11. Lattice high-voltage electricity pylon
  pylon(parts, T, { style }) {
    const legs = [[-16, 34], [-6, -22], [0, -34], [6, -22], [16, 34]].map(([u, v]) => T(u, v));
    parts.polylines.push({ points: legs, closed: false, style, strokeMult: 1.15, z: 1 });
    for (const [y, hw] of [[-18, 22], [-3, 28]]) {
      const a = T(-hw, y), b = T(hw, y);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, strokeMult: 1.15, z: 2 });
      const topY = y - 6;
      const l0 = T(-hw, y), l1 = T(-6, topY), r0 = T(hw, y), r1 = T(6, topY);
      parts.lines.push({ x1: l0.x, y1: l0.y, x2: l1.x, y2: l1.y, style, strokeMult: 0.85, z: 2 });
      parts.lines.push({ x1: r0.x, y1: r0.y, x2: r1.x, y2: r1.y, style, strokeMult: 0.85, z: 2 });
    }
    for (const [p0, p1] of [[[-7, -12], [9, 6]], [[7, -12], [-9, 6]], [[-9, 6], [14, 28]], [[9, 6], [-14, 28]]]) {
      const a = T(p0[0], p0[1]), b = T(p1[0], p1[1]);
      parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style, strokeMult: 0.75, z: 1 });
    }
  },

  // 12. Cumulus / thundercloud (smooth multi-lobed cubic Bézier)
  cloud(parts, T, { style, fill }) {
    const segs = [
      [[-28, 12], [-42, 12], [-42, -6], [-26, -8]],
      [[-26, -8], [-24, -26], [-2, -28], [4, -14]],
      [[4, -14], [16, -24], [34, -14], [30, -2]],
      [[30, -2], [44, 0], [42, 14], [28, 12]],
    ];
    const pts = [];
    for (const [p0, p1, p2, p3] of segs) {
      pts.push(...sampleCubicBezier(
        { x: p0[0], y: p0[1] }, { x: p1[0], y: p1[1] }, { x: p2[0], y: p2[1] }, { x: p3[0], y: p3[1] }, 12
      ).map((p) => T(p.x, p.y)));
    }
    parts.polygons.push({ points: pts, fill: fill || "#ededed", stroke: "ink", style, strokeMult: 1.15, z: 1 });
  },

  // 13. Angular lightning discharge bolt
  lightning(parts, T, { style, fill }) {
    const pts = [[-4, -32], [11, -32], [0, -4], [13, -4], [-10, 32], [-2, 4], [-13, 4]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: pts, fill: fill || "#dcdcdc", stroke: "ink", style, strokeMult: 1.05, z: 1 });
  },

  // 14. Sun with 8 crisp radial rays
  sun(parts, T, { style, fill, sc }) {
    const c = T(0, 0);
    parts.circles.push({ cx: c.x, cy: c.y, r: 14 * sc, fill: fill || "paper", stroke: "ink", style, strokeMult: 1.2, z: 2 });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const p0 = T(Math.cos(a) * 18, Math.sin(a) * 18);
      const p1 = T(Math.cos(a) * 29, Math.sin(a) * 29);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style, strokeMult: 1.1, z: 1 });
    }
  },

  // 15. Authentic laboratory Bunsen burner (stepped base, air collar + hole, side gas inlet, two-zone flame)
  bunsenBurner(parts, T, { style, fill, sc }) {
    // Stepped heavy base
    const base = [[-17, 28], [17, 28], [14, 21], [-14, 21]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: base, fill: fill || "#cccccc", stroke: "ink", style, strokeMult: 1.1, z: 1 });
    // Side gas inlet nozzle on right (cleanly flush against barrel below collar)
    const inlet = [[4.2, 16.5], [22, 16.5], [22, 20], [4.2, 20]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: inlet, fill: "#e4e4e4", stroke: "ink", style, strokeMult: 0.95, z: 1 });
    // Vertical chimney barrel
    const tube = [[-4.2, 21], [4.2, 21], [4.2, -9], [-4.2, -9]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: tube, fill: "#ebebeb", stroke: "ink", style, strokeMult: 1.05, z: 2 });
    // Air-control collar + air hole
    const collar = [[-5.6, 15], [5.6, 15], [5.6, 8], [-5.6, 8]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: collar, fill: "#d4d4d4", stroke: "ink", style, strokeMult: 0.95, z: 3 });
    const hole = T(0, 11.5);
    parts.circles.push({ cx: hole.x, cy: hole.y, r: 2.2 * sc, fill: "#333333", strokeMult: 0, z: 4 });
    // Two-zone smooth Bézier flame (outer cone + inner blue cone)
    const fOutL = sampleCubicBezier({ x: 0, y: -32 }, { x: -8.5, y: -21 }, { x: -7.5, y: -11 }, { x: -3.2, y: -9 }, 12);
    const fOutR = sampleCubicBezier({ x: 3.2, y: -9 }, { x: 7.5, y: -11 }, { x: 8.5, y: -21 }, { x: 0, y: -32 }, 12);
    parts.polygons.push({ points: [...fOutL, ...fOutR].map((p) => T(p.x, p.y)), fill: "paper", stroke: "ink", style, strokeMult: 1.0, z: 3 });
    const fInL = sampleCubicBezier({ x: 0, y: -21 }, { x: -4.2, y: -15 }, { x: -3.5, y: -10 }, { x: -1.6, y: -9 }, 8);
    const fInR = sampleCubicBezier({ x: 1.6, y: -9 }, { x: 3.5, y: -10 }, { x: 4.2, y: -15 }, { x: 0, y: -21 }, 8);
    parts.polylines.push({ points: [...fInL, ...fInR].map((p) => T(p.x, p.y)), closed: false, style: "dashed", strokeMult: 0.75, z: 4 });
  },

  // 16. Clean side-profile passenger ferry
  ferry(parts, T, { style, fill }) {
    const hull = [[-40, 2], [42, 2], [32, 18], [-34, 18]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: hull, fill: fill || "#d0d0d0", stroke: "ink", style, strokeMult: 1.2, z: 1 });
    const cabin = [[-26, -13], [18, -13], [24, 2], [-28, 2]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: cabin, fill: "paper", stroke: "ink", style, strokeMult: 1.1, z: 2 });
    const funnel = [[-16, -24], [-6, -24], [-4, -13], [-14, -13]].map(([u, v]) => T(u, v));
    parts.polygons.push({ points: funnel, fill: "#666666", stroke: "ink", style, strokeMult: 1.0, z: 1 });
    for (const wx of [-16, -4, 8]) {
      const w = [[wx - 3.5, -8.5], [wx + 3.5, -8.5], [wx + 3.5, -2.5], [wx - 3.5, -2.5]].map(([u, v]) => T(u, v));
      parts.polygons.push({ points: w, fill: "#eaeaea", stroke: "ink", style, strokeMult: 0.75, z: 3 });
    }
  },
};

export const STAMP_NAMES = Object.keys(STAMP_DRAWERS);

const STAMP_ALIASES = {};
for (const k of STAMP_NAMES) STAMP_ALIASES[k.toLowerCase()] = k;
Object.assign(STAMP_ALIASES, {
  cart: "trolley",
  shoppingcart: "shoppingTrolley",
  quadcopter: "drone",
  solar: "solarPanel",
  turbine: "windTurbine",
  tower: "pylon",
  thundercloud: "cloud",
  bolt: "lightning",
  eye: "eyeSide",
  burner: "bunsenBurner",
  boat: "ferry",
  ship: "ferry",
  mic: "microphone",
  speaker: "loudspeaker",
});

export function canonicalStampName(raw) {
  const s = String(raw || "").trim();
  if (STAMP_DRAWERS[s]) return s;
  const low = s.toLowerCase().replace(/[\s_-]+/g, "");
  return STAMP_ALIASES[low] || s;
}

export function normalizeStamp(raw) {
  const ctx = "addStamp";
  const name = canonicalStampName(raw.name != null ? raw.name : raw.stamp || raw.icon);
  if (!STAMP_DRAWERS[name]) {
    throw new Error(`${ctx}: unknown stamp "${name}". Allowed: ${STAMP_NAMES.join(", ")}`);
  }
  const item = {
    kind: "stamp",
    name,
    x: reqNum(raw.x, "x", ctx),
    y: reqNum(raw.y, "y", ctx),
    scale: Math.max(0.15, num(raw.scale, 1)),
    deg: num(raw.deg != null ? raw.deg : raw.rotate != null ? raw.rotate : raw.angleDeg, 0),
    style: cleanStyle(raw.style, "solid"),
  };
  if (raw.flipX === true) item.flipX = true;
  const fill = cleanColor(raw.fill);
  if (fill) item.fill = fill;
  const label = cleanStr(raw.label != null ? raw.label : raw.text);
  if (label) item.label = label;
  if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = String(raw.labelSide);
  if (raw.labelOffset != null && Number.isFinite(Number(raw.labelOffset))) item.labelOffset = Number(raw.labelOffset);
  return copyPhysicsMeta(item, raw);
}

export function stampParts(item) {
  const parts = emptyParts();
  const drawer = STAMP_DRAWERS[item.name];
  if (!drawer) return parts;
  const sc = num(item.scale, 1);
  const rad = num(item.deg, 0) * DEG;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const fx = item.flipX ? -1 : 1;
  const T = (u, v) => {
    const lu = u * sc * fx;
    const lv = v * sc;
    return {
      x: item.x + lu * cos - lv * sin,
      y: item.y + lu * sin + lv * cos,
    };
  };
  drawer(parts, T, { style: item.style || "solid", fill: item.fill || "", sc });
  if (item.label) {
    const off = num(item.labelOffset, 32 * sc);
    const side = String(item.labelSide || "below").toLowerCase();
    const dx = side === "right" ? off : side === "left" ? -off : 0;
    const dy = side === "above" || side === "top" ? -off : side === "below" || side === "bottom" ? off : 0;
    parts.texts.push({
      x: item.x + dx,
      y: item.y + dy,
      text: item.label,
      size: 13.5,
      anchor: "middle",
      baseline: "middle",
      italic: false,
      z: 20,
    });
  }
  return parts;
}
