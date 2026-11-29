/**
 * Light math text for labels.
 *
 * Paired $...$ is inline math; text outside the dollars stays upright and
 * unparsed. With no dollars, a string that contains "_", "^", "√", or "\"
 * is still math (existing JSON). Only a one-letter Latin word is italic.
 *
 *  _5 / _{16} → subscript;  ^2 / ^{n} → superscript.
 *  \sqrt{...} / √{...} strip the braces. √(...) keeps the parentheses.
 *  The vinculum is the laid-out radicand span, not the raw source width.
 */

const LATEX_SYMBOLS = [
  ["\\parallel", "∥"],
  ["\\triangle", "△"],
  ["\\approx", "≈"],
  ["\\theta", "θ"],
  ["\\alpha", "α"],
  ["\\gamma", "γ"],
  ["\\Delta", "Δ"],
  ["\\angle", "∠"],
  ["\\times", "×"],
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
  ["\\pi", "π"],
  ["\\pm", "±"],
  ["\\le", "≤"],
  ["\\ge", "≥"],
  ["\\ne", "≠"],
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
  if (!run || !run.text) return;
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
        ...makeRun("√", scale, dyEm, false),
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
 * Place runs and build vincula from those positions.
 * middle baseline: y = anchorY − fontPx·0.44.
 * Otherwise (alphabetic / auto): y = anchorY − fontPx·0.78.
 * x0 joins the top-right of √ (0.85·width). x1 is the last radicand run plus 0.04·fontPx.
 */
export function layoutMathRuns(runs, anchorX, anchorY, fontPx, anchor, baseline, bold) {
  const fs = Number(fontPx) || 0;
  const ax = Number(anchorX) || 0;
  const ay = Number(anchorY) || 0;
  for (const run of runs) {
    const scale = Number(run.scale) > 0 ? Number(run.scale) : 1;
    run.width = estimateRunWidth(run.text, fs * scale, !!bold);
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
  const y = baseline === "middle" ? ay - fs * 0.44 : ay - fs * 0.78;
  const sw = Math.max(1, fs * 0.075);
  const bars = [];
  const ids = [];
  for (const run of runs) {
    if (run.isRadicalSign && !ids.includes(run.radicalId)) ids.push(run.radicalId);
  }
  for (const id of ids) {
    const sign = runs.find((r) => r.isRadicalSign && r.radicalId === id);
    const body = runs.filter((r) => isRadicand(r, id));
    if (!sign || !body.length) continue;
    const last = body[body.length - 1];
    bars.push({
      x0: sign.x + sign.width * 0.85,
      x1: last.x + last.width + fs * 0.04,
      y,
      sw,
      radicalId: id,
    });
  }
  return { total, bars };
}

/**
 * @returns {{x0:number,x1:number,y:number,sw:number,radicalId:number}[]}
 */
export function vinculumSegments(text, anchorX, anchorY, fontPx, anchor, baseline, bold) {
  const runs = parseMathRuns(text);
  if (!runs || !(Number(fontPx) > 0)) return [];
  const copy = runs.map((r) => ({ ...r }));
  return layoutMathRuns(copy, anchorX, anchorY, fontPx, anchor, baseline, !!bold).bars;
}

function fmt(n) {
  return (Math.round(Number(n) * 100) / 100).toFixed(2);
}

/**
 * Multi-run math: every run's white halo, then the vinculum halo, then every
 * run's fill, then the black vinculum. A later run's stroke cannot cover √.
 * A radical string locks each tspan to the same x the bar was measured from.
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
  const bars = [];
  let inner = rich.inner;
  let space = "";
  if (rich.math) {
    const placed = rich.runs.map((r) => ({ ...r }));
    const laid = layoutMathRuns(placed, opts.x, opts.y, fs, anchor, baseline, !!opts.bold);
    bars.push(...laid.bars);
    if (bars.length) {
      inner = svgLockedRuns(placed, Number(opts.y) || 0, fs);
      anchor = "start";
      space = ' xml:space="preserve"';
    }
  }
  const head =
    `x="${fmt(opts.x)}" y="${fmt(opts.y)}" font-family="STIX Two Text, Times New Roman, serif" font-style="${rich.fontStyle}"${weight} font-size="${fmt(fs)}"${space}${extra}`;
  const tail = ` text-anchor="${anchor}" dominant-baseline="${baseline}"`;
  if (!rich.math) {
    return `<text ${head} fill="${fill}" stroke="#ffffff" stroke-width="${fmt(haloW)}" stroke-linejoin="round" paint-order="stroke fill"${tail}>${inner}</text>\n`;
  }
  const bar = (stroke, width) =>
    bars
      .map(
        (b) =>
          `<line x1="${fmt(b.x0)}" y1="${fmt(b.y)}" x2="${fmt(b.x1)}" y2="${fmt(b.y)}" stroke="${stroke}" stroke-width="${fmt(width)}" stroke-linecap="butt" />\n`
      )
      .join("");
  let out = `<text ${head} fill="none" stroke="#ffffff" stroke-width="${fmt(haloW)}" stroke-linejoin="round"${tail}>${inner}</text>\n`;
  out += bar("#ffffff", haloW);
  out += `<text ${head} fill="${fill}" stroke="none"${tail}>${inner}</text>\n`;
  out += bar(fill, bars.length ? bars[0].sw : 1);
  return out;
}
