/**
 * Light math text for labels that contain "_", "^", or "√".
 * Plain strings are left untouched so callers keep today's font.
 *
 *  _5 / _{16} → subscript;  ^2 / ^{n} → superscript.
 *  log, ln, sin, cos, tan stay upright; single-letter variables are italic.
 */

import { approxTextWidth } from "./length-mark.mjs";

const FUNCS = ["log", "sin", "cos", "tan", "ln"];

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isRadicalRun(run) {
  return !!(run && String(run.text).includes("√"));
}

function mergeRun(runs, run) {
  if (!run.text) return;
  const prev = runs[runs.length - 1];
  // Keep √ as its own run so the next glyph's halo cannot be painted on top of it.
  if (prev && !isRadicalRun(prev) && !isRadicalRun(run) && prev.italic === run.italic && prev.shift === run.shift) {
    prev.text += run.text;
    return;
  }
  runs.push({ text: run.text, italic: !!run.italic, shift: run.shift || null });
}

function pushToken(runs, text, italic, shift) {
  mergeRun(runs, { text, italic, shift: shift || null });
}

/** Tokenize a fragment that is already inside a script (or the base line). */
function appendStyled(runs, fragment, shift) {
  const s = String(fragment);
  let i = 0;
  while (i < s.length) {
    let fn = null;
    for (const name of FUNCS) {
      if (!s.startsWith(name, i)) continue;
      const next = s[i + name.length];
      if (next && /[A-Za-z]/.test(next)) continue;
      fn = name;
      break;
    }
    if (fn) {
      pushToken(runs, fn, false, shift);
      i += fn.length;
      continue;
    }
    const ch = s[i];
    if (/[A-Za-z]/.test(ch)) pushToken(runs, ch, true, shift);
    else pushToken(runs, ch, false, shift);
    i += 1;
  }
}

/**
 * @param {string} text
 * @returns {null | Array<{ text: string, italic: boolean, shift: null | "sub" | "sup" }>}
 *   null when the string has no "_" or "^" (caller renders it unchanged).
 */
export function parseMathRuns(text) {
  const s = text == null ? "" : String(text);
  if (!s.includes("_") && !s.includes("^") && !s.includes("√")) return null;
  const runs = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "_" || ch === "^") {
      const shift = ch === "_" ? "sub" : "sup";
      i += 1;
      let inner = "";
      if (s[i] === "{") {
        const end = s.indexOf("}", i + 1);
        if (end < 0) {
          inner = s.slice(i + 1);
          i = s.length;
        } else {
          inner = s.slice(i + 1, end);
          i = end + 1;
        }
      } else if (i < s.length) {
        inner = s[i];
        i += 1;
      }
      appendStyled(runs, inner, shift);
      continue;
    }
    let fn = null;
    for (const name of FUNCS) {
      if (!s.startsWith(name, i)) continue;
      const next = s[i + name.length];
      if (next && /[A-Za-z]/.test(next)) continue;
      fn = name;
      break;
    }
    if (fn) {
      pushToken(runs, fn, false, null);
      i += fn.length;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) pushToken(runs, ch, true, null);
    else pushToken(runs, ch, false, null);
    i += 1;
  }
  return runs.length ? runs : null;
}

export function svgMathRuns(runs) {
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

/**
 * @param {string} text
 * @param {boolean} italicIfPlain  today's font-style when the string is not math
 * @returns {{ fontStyle: "italic" | "normal", inner: string, math: boolean }}
 */
export function svgTextInner(text, italicIfPlain) {
  const s = text == null ? "" : String(text);
  const runs = parseMathRuns(s);
  if (!runs) {
    return {
      fontStyle: italicIfPlain ? "italic" : "normal",
      inner: escapeXml(s),
      math: false,
    };
  }
  return { fontStyle: "normal", inner: svgMathRuns(runs), math: true };
}

/** Radicand after √: a letter/digit run, or a parenthesized group. */
const RADICAL_BODY = /√(?:\([^)]*\)|[A-Za-z0-9]+)/g;

/**
 * Vinculum segments in the same space as the text anchor.
 * middle baseline: y = anchorY − fontPx·0.44.
 * Otherwise (alphabetic / auto): y = anchorY − fontPx·0.78.
 * x starts at 0.82·w(√) and runs across the radicand plus 0.18·w(√).
 * @returns {{x0:number,x1:number,y:number,sw:number}[]}
 */
export function vinculumSegments(text, anchorX, anchorY, fontPx, anchor, baseline) {
  const s = text == null ? "" : String(text);
  const fs = Number(fontPx) || 0;
  if (!(fs > 0) || !s.includes("√")) return [];
  const width = (t) => (t ? approxTextWidth(t, fs) : 0);
  const full = width(s);
  let left = Number(anchorX) || 0;
  if (anchor === "end") left -= full;
  else if (anchor === "middle" || anchor == null || anchor === "") left -= full / 2;
  const y =
    baseline === "middle" ? Number(anchorY) - fs * 0.44 : Number(anchorY) - fs * 0.78;
  const sw = Math.max(1, fs * 0.075);
  const out = [];
  const re = new RegExp(RADICAL_BODY.source, "g");
  let m;
  while ((m = re.exec(s))) {
    const body = m[0].slice(1);
    const wRad = width("√");
    const wBody = width(body);
    const x0 = left + width(s.slice(0, m.index)) + wRad * 0.82;
    out.push({ x0, x1: x0 + wBody + wRad * 0.18, y, sw });
  }
  return out;
}

function fmt(n) {
  return (Math.round(Number(n) * 100) / 100).toFixed(2);
}

/**
 * Multi-run math: every run's white halo, then the vinculum halo, then every
 * run's fill, then the black vinculum. A later run's stroke cannot cover √.
 * A single plain run keeps paint-order on one <text>.
 */
export function svgPaintedText(opts) {
  const text = opts.text == null ? "" : String(opts.text);
  const rich = svgTextInner(text, !!opts.italicIfPlain);
  const fs = Number(opts.fontPx) || 0;
  const halo = Number(opts.halo);
  const haloW = Number.isFinite(halo) ? halo : 3.5;
  const fill = opts.fill || "#111";
  const anchor = opts.anchor || "middle";
  const baseline = opts.baseline || "middle";
  const weight = opts.bold ? ' font-weight="bold"' : "";
  const extra = opts.extra ? " " + String(opts.extra).trim() : "";
  const head =
    `x="${fmt(opts.x)}" y="${fmt(opts.y)}" font-family="STIX Two Text, Times New Roman, serif" font-style="${rich.fontStyle}"${weight} font-size="${fmt(fs)}"${extra}`;
  const tail = ` text-anchor="${anchor}" dominant-baseline="${baseline}"`;
  if (!rich.math) {
    return `<text ${head} fill="${fill}" stroke="#ffffff" stroke-width="${fmt(haloW)}" stroke-linejoin="round" paint-order="stroke fill"${tail}>${rich.inner}</text>\n`;
  }
  const bars = vinculumSegments(text, opts.x, opts.y, fs, anchor, baseline);
  const bar = (stroke, width) =>
    bars
      .map(
        (b) =>
          `<line x1="${fmt(b.x0)}" y1="${fmt(b.y)}" x2="${fmt(b.x1)}" y2="${fmt(b.y)}" stroke="${stroke}" stroke-width="${fmt(width)}" stroke-linecap="butt" />\n`
      )
      .join("");
  let out = `<text ${head} fill="none" stroke="#ffffff" stroke-width="${fmt(haloW)}" stroke-linejoin="round"${tail}>${rich.inner}</text>\n`;
  out += bar("#ffffff", haloW);
  out += `<text ${head} fill="${fill}" stroke="none"${tail}>${rich.inner}</text>\n`;
  out += bar(fill, bars.length ? bars[0].sw : 1);
  return out;
}
