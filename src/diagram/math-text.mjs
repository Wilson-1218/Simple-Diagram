/**
 * Light math text for labels.
 *
 * Paired $...$ is inline math; text outside the dollars stays upright and
 * unparsed. With no dollars, a string that contains "_", "^", "√", or "\"
 * is still math (existing JSON). Only a one-letter Latin word is italic.
 *
 *  _5 / _{16} → subscript;  ^2 / ^{n} → superscript.
 *  \sqrt{...} / √{...} strip the braces. √(...) keeps the parentheses.
 *  A radical that has a radicand is one 5-point vector path (hook + bar).
 *  The sign run is an empty slot of width fontPx·scale·0.56 — not U+221A.
 *  Node measures runs with estimateCharWidth. A canvas or a browser uses
 *  ctx.measureText so the bar length matches the glyphs.
 */

const LATEX_SYMBOLS = [
  ["\\varepsilon", "ε"],
  ["\\epsilon", "ε"],
  ["\\rightarrow", "→"],
  ["\\parallel", "∥"],
  ["\\triangle", "△"],
  ["\\approx", "≈"],
  ["\\propto", "∝"],
  ["\\subset", "⊂"],
  ["\\theta", "θ"],
  ["\\alpha", "α"],
  ["\\gamma", "γ"],
  ["\\Gamma", "Γ"],
  ["\\Delta", "Δ"],
  ["\\delta", "δ"],
  ["\\angle", "∠"],
  ["\\times", "×"],
  ["\\infty", "∞"],
  ["\\equiv", "≡"],
  ["\\kappa", "κ"],
  ["\\perp", "⊥"],
  ["\\cong", "≅"],
  ["\\cdot", "·"],
  ["\\circ", "°"],
  ["\\beta", "β"],
  ["\\leq", "≤"],
  ["\\geq", "≥"],
  ["\\neq", "≠"],
  ["\\div", "÷"],
  ["\\sim", "∼"],
  ["\\rho", "ρ"],
  ["\\tau", "τ"],
  ["\\eta", "η"],
  ["\\Phi", "Φ"],
  ["\\Psi", "Ψ"],
  ["\\pi", "π"],
  ["\\varphi", "ϕ"],
  ["\\phi", "φ"],
  ["\\omega", "ω"],
  ["\\Omega", "Ω"],
  ["\\lambda", "λ"],
  ["\\mu", "μ"],
  ["\\nu", "ν"],
  ["\\sigma", "σ"],
  ["\\Sigma", "Σ"],
  ["\\pm", "±"],
  ["\\le", "≤"],
  ["\\ge", "≥"],
  ["\\ne", "≠"],
  ["\\to", "→"],
  ["\\in", "∈"],
];

const LATEX_FUNCS = ["\\tan", "\\sin", "\\cos", "\\log", "\\ln"];

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Serif advance used by SVG export so a vinculum and its tspans share one x. */
export function estimateCharWidth(ch, fontSize, bold = false) {
  const fs = Number(fontSize) || 0;
  const b = bold ? 1.06 : 1;
  if (ch === " ") return fs * 0.25 * b;
  if ("ilI1.,:;|!'`".includes(ch)) return fs * 0.28 * b;
  if ("()[]{}ftj-".includes(ch)) return fs * 0.34 * b;
  if ("rsvxyzacegknopqu".includes(ch)) return fs * 0.46 * b;
  if ("bdfhLPTFZEJS023456789".includes(ch)) return fs * 0.5 * b;
  if ("mwMWAQGODHNRU+=<>~^".includes(ch)) return fs * 0.68 * b;
  if (ch === "√") return fs * 0.56 * b;
  if (ch.charCodeAt(0) > 0x2e80) return fs * 1;
  return fs * 0.5 * b;
}

export function estimateRunWidth(text, fontSize, bold = false) {
  let w = 0;
  for (const ch of String(text || "")) w += estimateCharWidth(ch, fontSize, bold);
  return w;
}

const SERIF_FONT = '"STIX Two Text", "Times New Roman", serif';

let measureCanvas = null;

function browserMeasureCtx() {
  if (typeof document === "undefined") return null;
  if (!measureCanvas) measureCanvas = document.createElement("canvas");
  return measureCanvas.getContext("2d");
}

/**
 * Real glyph advance when a canvas exists. Node (no document) keeps the
 * v13.5.68 estimate so run x positions stay put.
 */
export function measureRunWidth(text, fontSize, bold = false, italic = false, ctx = null) {
  const fs = Number(fontSize) || 0;
  const source = ctx && typeof ctx.measureText === "function" ? ctx : browserMeasureCtx();
  if (source) {
    const weight = bold ? "bold " : "";
    const ital = italic ? "italic " : "";
    source.font = `${weight}${ital}${fs}px ${SERIF_FONT}`;
    return source.measureText(String(text || "")).width;
  }
  return estimateRunWidth(text, fs, !!bold);
}

function shiftOf(dyEm) {
  if (dyEm < -1e-9) return "sup";
  if (dyEm > 1e-9) return "sub";
  return null;
}

function makeRun(text, scale, dyEm, italic) {
  const em = Number(dyEm) || 0;
  return {
    text: String(text),
    italic: !!italic,
    shift: shiftOf(em),
    scale,
    dyEm: em,
  };
}

function canMerge(a, b) {
  if (!a || !b || !b.text) return false;
  if (a.isRadicalSign || b.isRadicalSign) return false;
  if (a.italic !== b.italic || a.shift !== b.shift) return false;
  if (a.scale !== b.scale || a.dyEm !== b.dyEm) return false;
  if (a.radicandOf !== b.radicandOf) return false;
  if (!!a.fromOutside !== !!b.fromOutside) return false;
  return true;
}

function pushRun(runs, run) {
  if (!run || (!run.text && !run.isRadicalSign)) return;
  const prev = runs[runs.length - 1];
  if (canMerge(prev, run)) {
    prev.text += run.text;
    return;
  }
  runs.push(run);
}

function stampRadicand(run, id) {
  if (run.radicandOf == null) run.radicandOf = id;
  else if (run.radicandOf !== id) {
    if (!run.radicandIds) run.radicandIds = [run.radicandOf];
    if (!run.radicandIds.includes(id)) run.radicandIds.push(id);
  }
}

function readDelimited(s, i, open, close) {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === open) depth += 1;
    else if (s[j] === close) {
      depth -= 1;
      if (depth === 0) return { inner: s.slice(i + 1, j), next: j + 1, closed: true };
    }
  }
  return { inner: s.slice(i + 1), next: s.length, closed: false };
}

/**
 * Macros inside one math segment: symbols, function names, then \sqrt.
 * @param {string} s
 */
export function expandLatexMath(s) {
  let out = "";
  let i = 0;
  const src = String(s || "");
  while (i < src.length) {
    if (src[i] !== "\\") {
      out += src[i];
      i += 1;
      continue;
    }
    if (src.startsWith("\\sqrt", i)) {
      i += 5;
      if (src[i] === " ") i += 1;
      out += "√";
      continue;
    }
    if (src.startsWith("\\frac", i)) {
      let j = i + 5;
      while (src[j] === " ") j += 1;
      if (src[j] === "{") {
        const numG = readDelimited(src, j, "{", "}");
        j = numG.next;
        while (src[j] === " ") j += 1;
        if (src[j] === "{") {
          const denG = readDelimited(src, j, "{", "}");
          const numExp = expandLatexMath(numG.inner).trim();
          const denExp = expandLatexMath(denG.inner).trim();
          const numStr = /[+\-\s]/.test(numExp) ? `(${numExp})` : numExp;
          const denStr = /[+\-\s*/]/.test(denExp) ? `(${denExp})` : denExp;
          out += `${numStr}/${denStr}`;
          i = denG.next;
          continue;
        }
      }
    }
    let symbol = null;
    let symbolLen = 0;
    for (const [cmd, glyph] of LATEX_SYMBOLS) {
      if (cmd.length > symbolLen && src.startsWith(cmd, i)) {
        symbol = glyph;
        symbolLen = cmd.length;
      }
    }
    if (symbol) {
      out += symbol;
      i += symbolLen;
      continue;
    }
    let fn = null;
    for (const cmd of LATEX_FUNCS) {
      if (!src.startsWith(cmd, i)) continue;
      const next = src[i + cmd.length];
      if (next && /[A-Za-z]/.test(next)) continue;
      fn = cmd.slice(1);
      i += cmd.length;
      break;
    }
    if (fn) {
      out += fn;
      continue;
    }
    out += src[i];
    i += 1;
  }
  return out;
}

function takeScript(s, i, scale, dyEm, nextId) {
  const kind = s[i];
  i += 1;
  let inner = "";
  if (s[i] === "{") {
    const g = readDelimited(s, i, "{", "}");
    inner = g.inner;
    i = g.next;
  } else if (i < s.length) {
    inner = s[i];
    i += 1;
  }
  const runs = [];
  const childId = tokenizeInto(
    runs,
    inner,
    scale * 0.72,
    dyEm + (kind === "^" ? -0.42 : 0.32),
    nextId
  );
  return { runs, next: i, nextId: childId };
}

function tokenizeInto(runs, s, scale, dyEm, nextId) {
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "_" || ch === "^") {
      const taken = takeScript(s, i, scale, dyEm, nextId);
      for (const r of taken.runs) pushRun(runs, r);
      nextId = taken.nextId;
      i = taken.next;
      continue;
    }
    if (ch === "√") {
      const id = nextId++;
      pushRun(runs, {
        ...makeRun("", scale, dyEm, false),
        isRadicalSign: true,
        radicalId: id,
      });
      i += 1;
      while (s[i] === " ") i += 1;
      if (s[i] === "{") {
        const g = readDelimited(s, i, "{", "}");
        const inner = [];
        nextId = tokenizeInto(inner, g.inner, scale, dyEm, nextId);
        for (const r of inner) {
          stampRadicand(r, id);
          pushRun(runs, r);
        }
        i = g.next;
        continue;
      }
      if (s[i] === "(") {
        const g = readDelimited(s, i, "(", ")");
        const open = makeRun("(", scale, dyEm, false);
        stampRadicand(open, id);
        pushRun(runs, open);
        const inner = [];
        nextId = tokenizeInto(inner, g.inner, scale, dyEm, nextId);
        for (const r of inner) {
          stampRadicand(r, id);
          pushRun(runs, r);
        }
        if (g.closed) {
          const close = makeRun(")", scale, dyEm, false);
          stampRadicand(close, id);
          pushRun(runs, close);
        }
        i = g.next;
        continue;
      }
      if (s[i] && /[0-9]/.test(s[i])) {
        let j = i + 1;
        while (j < s.length && /[0-9]/.test(s[j])) j += 1;
        const r = makeRun(s.slice(i, j), scale, dyEm, false);
        stampRadicand(r, id);
        pushRun(runs, r);
        i = j;
        continue;
      }
      if (s[i] && /[A-Za-z]/.test(s[i])) {
        const r = makeRun(s[i], scale, dyEm, true);
        stampRadicand(r, id);
        pushRun(runs, r);
        i += 1;
        while (s[i] === "_" || s[i] === "^") {
          const taken = takeScript(s, i, scale, dyEm, nextId);
          for (const sr of taken.runs) {
            stampRadicand(sr, id);
            pushRun(runs, sr);
          }
          nextId = taken.nextId;
          i = taken.next;
        }
        continue;
      }
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let j = i + 1;
      while (j < s.length && /[A-Za-z]/.test(s[j])) j += 1;
      const word = s.slice(i, j);
      pushRun(runs, makeRun(word, scale, dyEm, word.length === 1));
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < s.length && /[0-9]/.test(s[j])) j += 1;
      pushRun(runs, makeRun(s.slice(i, j), scale, dyEm, false));
      i = j;
      continue;
    }
    pushRun(runs, makeRun(ch, scale, dyEm, false));
    i += 1;
  }
  return nextId;
}

function splitMathSegments(s) {
  let dollars = 0;
  for (const ch of s) if (ch === "$") dollars += 1;
  if (dollars >= 2) {
    const parts = [];
    let i = 0;
    while (i < s.length) {
      const d = s.indexOf("$", i);
      if (d < 0) {
        if (i < s.length) parts.push({ inMath: false, text: s.slice(i) });
        break;
      }
      const d2 = s.indexOf("$", d + 1);
      if (d2 < 0) {
        parts.push({ inMath: false, text: s.slice(i) });
        break;
      }
      if (d > i) parts.push({ inMath: false, text: s.slice(i, d) });
      parts.push({ inMath: true, text: s.slice(d + 1, d2) });
      i = d2 + 1;
    }
    return parts;
  }
  if (s.includes("_") || s.includes("^") || s.includes("√") || s.includes("\\")) {
    return [{ inMath: true, text: s }];
  }
  return null;
}

/**
 * @param {string} text
 * @returns {null | Array<object>}
 *   null when the string is not math (caller renders it unchanged).
 */
export function parseMathRuns(text) {
  const s = text == null ? "" : String(text);
  const parts = splitMathSegments(s);
  if (!parts) return null;
  const runs = [];
  let nextId = 1;
  for (const part of parts) {
    if (!part.text) continue;
    if (!part.inMath) {
      const plain = makeRun(part.text, 1, 0, false);
      plain.fromOutside = true;
      pushRun(runs, plain);
      continue;
    }
    nextId = tokenizeInto(runs, expandLatexMath(part.text), 1, 0, nextId);
  }
  return runs.length ? runs : null;
}

function svgMathRuns(runs) {
  let out = "";
  for (const r of runs) {
    if (!r.text || r.isRadicalSign) continue;
    const bits = [];
    if (r.shift === "sub") bits.push('baseline-shift="sub"', 'font-size="72%"');
    else if (r.shift === "sup") bits.push('baseline-shift="super"', 'font-size="72%"');
    bits.push(`font-style="${r.italic ? "italic" : "normal"}"`);
    out += `<tspan ${bits.join(" ")}>${escapeXml(r.text)}</tspan>`;
  }
  return out;
}

function svgLockedRuns(runs, anchorY, fontPx) {
  let out = "";
  const fs = Number(fontPx) || 0;
  for (const r of runs) {
    if (!r.text || r.isRadicalSign) continue;
    const bits = [`x="${fmt(r.x)}"`, `y="${fmt(anchorY + (r.dy || 0))}"`];
    const scale = Number(r.scale) > 0 ? Number(r.scale) : 1;
    if (Math.abs(scale - 1) > 0.001) bits.push(`font-size="${fmt(fs * scale)}"`);
    bits.push(`font-style="${r.italic ? "italic" : "normal"}"`);
    out += `<tspan ${bits.join(" ")}>${escapeXml(r.text)}</tspan>`;
  }
  return out;
}

/**
 * @param {string} text
 * @param {boolean} italicIfPlain
 */
export function svgTextInner(text, italicIfPlain) {
  const s = text == null ? "" : String(text);
  const runs = parseMathRuns(s);
  if (!runs) {
    return {
      fontStyle: italicIfPlain ? "italic" : "normal",
      inner: escapeXml(s),
      math: false,
      runs: null,
    };
  }
  return { fontStyle: "normal", inner: svgMathRuns(runs), math: true, runs };
}

function isRadicand(run, id) {
  return run.radicandOf === id || (run.radicandIds && run.radicandIds.includes(id));
}

/**
 * Glyph middle in the same frame canvas uses for textBaseline.
 * middle → anchorY. bottom / alphabetic / auto → anchorY − 0.35·fontPx
 * (canvas axis names pass "bottom"; SVG axis names pass "auto").
 */
export function textMiddleY(anchorY, fontPx, baseline) {
  const ay = Number(anchorY) || 0;
  const fs = Number(fontPx) || 0;
  if (baseline === "top") return ay + fs * 0.5;
  if (baseline === "hanging") return ay + fs * 0.4;
  if (baseline === "bottom" || baseline === "auto" || baseline === "alphabetic") {
    return ay - fs * 0.35;
  }
  return ay;
}

/**
 * One continuous radical: P0 hook → P1 → P2 valley → P3 apex → P4 bar end.
 * yTop lifts to baseCy − fs·0.78 when the radicand has a superscript.
 */
export function radicalVectorPath(sign, body, fontPx, middleY) {
  const scale = Number(sign.scale) > 0 ? Number(sign.scale) : 1;
  const fs = (Number(fontPx) || 0) * scale;
  const baseCy = middleY + (Number(sign.dy) || 0);
  const hasSuperscript = body.some((r) => (Number(r.dy) || 0) < -0.05 * fontPx);
  const hasSubscript = body.some((r) => (Number(r.dy) || 0) > 0.05 * fontPx);
  const yTop = baseCy - (hasSuperscript ? fs * 0.78 : fs * 0.54);
  const yBot = baseCy + (hasSubscript ? fs * 0.50 : fs * 0.40);
  const sx = sign.x;
  const wRad = sign.width;
  const last = body[body.length - 1];
  const xEnd = last.x + last.width + fs * 0.06;
  return {
    pts: [
      { x: sx + wRad * 0.06, y: baseCy + fs * 0.08 },
      { x: sx + wRad * 0.22, y: baseCy - fs * 0.04 },
      { x: sx + wRad * 0.48, y: yBot },
      { x: sx + wRad * 0.96, y: yTop },
      { x: xEnd, y: yTop },
    ],
    strokeWidth: Math.max(1.2, fs * 0.08),
    radicalId: sign.radicalId,
    yTop,
    yBot,
    baseCy,
    hasSuperscript,
    hasSubscript,
  };
}

/**
 * Place runs and build one 5-point path per radical that has a radicand.
 * The sign slot is fontPx·scale·0.56 (no bold 1.06, no U+221A advance).
 * Other runs use measureText when ctx or document is present.
 */
export function layoutMathRuns(runs, anchorX, anchorY, fontPx, anchor, baseline, bold, ctx) {
  const fs = Number(fontPx) || 0;
  const ax = Number(anchorX) || 0;
  const ay = Number(anchorY) || 0;
  for (const run of runs) {
    const scale = Number(run.scale) > 0 ? Number(run.scale) : 1;
    if (run.isRadicalSign) run.width = fs * scale * 0.56;
    else run.width = measureRunWidth(run.text, fs * scale, !!bold, !!run.italic, ctx);
    run.dy = (Number(run.dyEm) || 0) * fs;
  }
  const total = runs.reduce((sum, run) => sum + run.width, 0);
  const mode =
    anchor === "end" || anchor === "right"
      ? "end"
      : anchor === "start" || anchor === "left"
        ? "start"
        : "middle";
  let cursor = ax;
  if (mode === "end") cursor = ax - total;
  else if (mode === "middle") cursor = ax - total / 2;
  for (const run of runs) {
    run.x = cursor;
    cursor += run.width;
  }
  const middleY = textMiddleY(ay, fs, baseline);
  const paths = [];
  const ids = [];
  for (const run of runs) {
    if (run.isRadicalSign && !ids.includes(run.radicalId)) ids.push(run.radicalId);
  }
  for (const id of ids) {
    const sign = runs.find((r) => r.isRadicalSign && r.radicalId === id);
    const body = runs.filter((r) => isRadicand(r, id));
    if (!sign || !body.length) continue;
    paths.push(radicalVectorPath(sign, body, fs, middleY));
  }
  return { total, paths };
}

/**
 * @returns {Array<{pts:Array<{x:number,y:number}>,strokeWidth:number,radicalId:number,yTop:number}>}
 */
export function vinculumSegments(text, anchorX, anchorY, fontPx, anchor, baseline, bold) {
  const runs = parseMathRuns(text);
  if (!runs || !(Number(fontPx) > 0)) return [];
  const copy = runs.map((r) => ({ ...r }));
  return layoutMathRuns(copy, anchorX, anchorY, fontPx, anchor, baseline, !!bold).paths;
}

function fmt(n) {
  return (Math.round(Number(n) * 100) / 100).toFixed(2);
}

function svgRadicalPaths(paths, stroke, widthOf, join, cap) {
  const extra = join === "miter" ? ' stroke-miterlimit="4"' : "";
  return paths
    .map((p) => {
      const d = p.pts
        .map((pt, i) => `${i === 0 ? "M" : "L"}${fmt(pt.x)} ${fmt(pt.y)}`)
        .join(" ");
      return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${fmt(widthOf(p))}" stroke-linejoin="${join}" stroke-linecap="${cap}"${extra} />\n`;
    })
    .join("");
}

/**
 * Multi-run math: every run's white halo, then the radical halo, then every
 * run's fill, then the black radical. The sign is not a font glyph.
 * A radical string locks each tspan to the same x the path was measured from.
 * A single plain run keeps paint-order on one <text>.
 */
export function svgPaintedText(opts) {
  const text = opts.text == null ? "" : String(opts.text);
  const rich = svgTextInner(text, !!opts.italicIfPlain);
  const fs = Number(opts.fontPx) || 0;
  const halo = Number(opts.halo);
  const haloW = Number.isFinite(halo) ? halo : 3.5;
  const fill = opts.fill || "#111";
  let anchor = opts.anchor || "middle";
  const baseline = opts.baseline || "middle";
  const weight = opts.bold ? ' font-weight="bold"' : "";
  const extra = opts.extra ? " " + String(opts.extra).trim() : "";
  const paths = [];
  let inner = rich.inner;
  let space = "";
  if (rich.math) {
    const placed = rich.runs.map((r) => ({ ...r }));
    const laid = layoutMathRuns(placed, opts.x, opts.y, fs, anchor, baseline, !!opts.bold);
    paths.push(...laid.paths);
    if (paths.length) {
      inner = svgLockedRuns(placed, Number(opts.y) || 0, fs);
      anchor = "start";
      space = ' xml:space="preserve"';
    }
  }
  let groupTransform = "";
  let textExtra = extra;
  if (rich.math && paths.length && extra) {
    const m = extra.match(/\s*transform="([^"]*)"/);
    if (m) {
      groupTransform = m[1];
      textExtra = extra.replace(m[0], "");
    }
  }
  const head =
    `x="${fmt(opts.x)}" y="${fmt(opts.y)}" font-family="STIX Two Text, Times New Roman, serif" font-style="${rich.fontStyle}"${weight} font-size="${fmt(fs)}"${space}${textExtra}`;
  const tail = ` text-anchor="${anchor}" dominant-baseline="${baseline}"`;
  if (!rich.math) {
    return `<text ${head} fill="${fill}" stroke="#ffffff" stroke-width="${fmt(haloW)}" stroke-linejoin="round" paint-order="stroke fill"${tail}>${inner}</text>\n`;
  }
  let out = `<text ${head} fill="none" stroke="#ffffff" stroke-width="${fmt(haloW)}" stroke-linejoin="round"${tail}>${inner}</text>\n`;
  out += svgRadicalPaths(paths, "#ffffff", () => haloW, "round", "round");
  out += `<text ${head} fill="${fill}" stroke="none"${tail}>${inner}</text>\n`;
  out += svgRadicalPaths(paths, fill, (p) => p.strokeWidth, "miter", "butt");
  if (groupTransform) {
    return `<g transform="${groupTransform}">\n${out}</g>\n`;
  }
  return out;
}
