#!/usr/bin/env node
/**
 * Build src/diagram/dse-templates.mjs from question-bank text.
 *
 * Accepts:
 * - .docx (unzipped word/document.xml text)
 * - Markdown / plain text with `### Q12 — title` (or ##) and a JSON array
 * - A Drive read_file JSON wrapper `{ name, content }`
 * - Packet lines `// 2018-P1-Q8: title` followed by a JSON array
 *
 * Markdown escapes \[ \] \_ \# are restored before JSON.parse.
 * A question is kept only when JSON.parse, applyOps, and documentToSvg succeed.
 *
 * Usage:
 *   node scripts/build-dse-templates.mjs --out src/diagram/dse-templates.mjs a.docx b.md
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyOps } from "../src/diagram/ops.mjs";
import { documentToSvg } from "../src/diagram/export-svg.mjs";
import { validateDiagram } from "../src/diagram/validate.mjs";

const YEAR_RE = /\b(201[2-9]|202[01])\b/;
const DSE_ID_RE = "(?:201[2-9]|202[01])-P[12]-Q\\d+[a-zA-Z]?";

function decodeXml(s) {
  return String(s)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export function docxToText(filePath) {
  const xml = execFileSync("unzip", ["-p", filePath, "word/document.xml"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  const paras = xml.split(/<\/w:p>/);
  const lines = [];
  for (const p of paras) {
    const bits = [];
    const re = /<w:t[^>]*>([^<]*)<\/w:t>|<w:br\b[^>]*\/>|<w:tab\b[^>]*\/>/g;
    let m;
    while ((m = re.exec(p))) {
      if (m[0].startsWith("<w:br")) bits.push("\n");
      else if (m[0].startsWith("<w:tab")) bits.push("\t");
      else bits.push(decodeXml(m[1]));
    }
    lines.push(bits.join(""));
  }
  return lines.join("\n");
}

/**
 * Restore markdown escapes before JSON.parse.
 * The packet names \[ \] \_ \#. Drive banks also escape \- \+ \= \< \> \( \).
 */
export function unescapeBankText(s) {
  return String(s || "").replace(/\\([\[\]_#\-+<>=().*])/g, "$1");
}

function extractBalanced(s, start) {
  if (s[start] !== "[") return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === "\\") {
        esc = true;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === "[") depth += 1;
    else if (ch === "]") {
      depth -= 1;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

function parseOpsArray(raw) {
  const text = unescapeBankText(String(raw || "").trim());
  if (!text.startsWith("[")) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(data) || !data.length) return null;
  if (!data.every((op) => op && typeof op === "object" && typeof op.op === "string")) return null;
  return data;
}

function jsonFromText(raw) {
  const text = unescapeBankText(raw);
  const i = text.indexOf("[");
  if (i < 0) return null;
  return parseOpsArray(extractBalanced(text, i));
}

function jsonArrayAfter(section) {
  const fence = section.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (fence) {
    const ops = jsonFromText(fence[1]);
    if (ops) return ops;
  }
  const spans = [...section.matchAll(/`([^`]*)`/g)].map((m) => m[1]);
  if (spans.length >= 2) {
    const ops = jsonFromText(spans.join("\n"));
    if (ops) return ops;
  }
  return jsonFromText(section);
}

export function cleanBankTitle(raw) {
  let s = unescapeBankText(String(raw || ""));
  s = s.replace(/\*\*/g, "").replace(/`/g, "");
  s = s.replace(/\s*\[(?:V\d+|精修版|精修|定稿|FINAL)[^\]]*\]\s*$/i, "");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

export function questionSuffix(num, paren, letter) {
  const n = String(num);
  const extra = (paren || letter || "").toLowerCase();
  return extra ? `${n}${extra}` : n;
}

export function sectionFor(paper, q) {
  const n = parseInt(String(q).replace(/\D/g, ""), 10);
  if (!Number.isFinite(n)) return "A";
  if (String(paper).toUpperCase() === "P2") return n <= 30 ? "A" : "B";
  return n <= 14 ? "A" : "B";
}

function detectMeta(filename, head) {
  const blob = `${filename}\n${head}`;
  const yearM = blob.match(YEAR_RE);
  let paper = null;
  if (/Paper\s*2|\bP2\b/i.test(blob)) paper = "P2";
  else if (/Paper\s*1|\bP1\b/i.test(blob)) paper = "P1";
  return {
    year: yearM ? Number(yearM[1]) : null,
    paper,
  };
}

function pushTemplate(out, seen, row, problems) {
  if (!row || !row.id || !row.ops) return;
  if (seen.has(row.id)) return;
  try {
    const doc = applyOps(null, row.ops);
    const v = validateDiagram(doc);
    if (!v.ok) {
      problems.push({ id: row.id, error: (v.errors || []).slice(0, 3).join("; ") });
      return;
    }
    documentToSvg(doc);
  } catch (err) {
    problems.push({ id: row.id, error: err && err.message ? err.message : String(err) });
    return;
  }
  seen.add(row.id);
  out.push(row);
}

/** Skip an optional `(Section …)` note, including nested parentheses. */
function skipSectionNote(chunk) {
  let i = 0;
  while (chunk[i] === " " || chunk[i] === "\t") i += 1;
  if (chunk[i] !== "(") return chunk;
  let depth = 0;
  for (; i < chunk.length; i += 1) {
    if (chunk[i] === "(") depth += 1;
    else if (chunk[i] === ")") {
      depth -= 1;
      if (depth === 0) return chunk.slice(i + 1);
    }
  }
  return chunk;
}

function parseCommentBlocks(text, out, seen, problems) {
  const re = new RegExp(`\\/\\/\\s*(${DSE_ID_RE})\\b`, "g");
  const marks = [];
  let m;
  while ((m = re.exec(text))) marks.push({ index: m.index, id: m[1], end: m.index + m[0].length });
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i];
    const stop = i + 1 < marks.length ? marks[i + 1].index : text.length;
    let chunk = skipSectionNote(text.slice(mark.end, stop));
    chunk = chunk.replace(/^\s*:\s*/, "");
    const bracket = chunk.indexOf("[");
    if (bracket < 0) {
      problems.push({ id: mark.id, error: "no JSON array" });
      continue;
    }
    const title = cleanBankTitle(chunk.slice(0, bracket).replace(/\s+/g, " "));
    const ops = parseOpsArray(extractBalanced(chunk, bracket));
    if (!ops) {
      problems.push({ id: mark.id, error: "JSON.parse failed" });
      continue;
    }
    const parts = mark.id.match(/^(201[2-9]|202[01])-(P[12])-Q(\d+)([a-zA-Z])?$/i);
    if (!parts) continue;
    const q = `Q${parts[3]}${parts[4] ? parts[4].toLowerCase() : ""}`;
    const id = `${parts[1]}-${parts[2].toUpperCase()}-${q}`;
    pushTemplate(
      out,
      seen,
      {
        id,
        year: Number(parts[1]),
        paper: parts[2].toUpperCase(),
        q,
        section: sectionFor(parts[2], q),
        title,
        ops,
      },
      problems
    );
  }
}

function parseHeadingBlocks(text, meta, out, seen, problems) {
  if (!meta.year || !meta.paper) return;
  const re =
    /^#{1,6}\s+\**\s*Q(\d+)(?:\(([a-zA-Z])\)|([a-zA-Z]))?\s*[—–-]\s*([^\n]*)$/gm;
  const marks = [];
  let m;
  while ((m = re.exec(text))) {
    marks.push({
      index: m.index,
      end: m.index + m[0].length,
      q: `Q${questionSuffix(m[1], m[2], m[3])}`,
      title: cleanBankTitle(m[4]),
    });
  }
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i];
    const stop = i + 1 < marks.length ? marks[i + 1].index : text.length;
    const id = `${meta.year}-${meta.paper}-${mark.q}`;
    const ops = jsonArrayAfter(text.slice(mark.end, stop));
    if (!ops) {
      problems.push({ id, error: "JSON.parse failed" });
      continue;
    }
    pushTemplate(
      out,
      seen,
      {
        id,
        year: meta.year,
        paper: meta.paper,
        q: mark.q,
        section: sectionFor(meta.paper, mark.q),
        title: mark.title,
        ops,
      },
      problems
    );
  }
}

/**
 * @param {string} text
 * @param {{ filename?: string, year?: number, paper?: string }} [meta]
 * @returns {{ templates: object[], problems: {id:string,error:string}[] }}
 */
export function parseDseSource(text, meta = {}) {
  const raw = String(text || "");
  const detected = detectMeta(meta.filename || "", raw.slice(0, 800));
  const info = {
    year: meta.year || detected.year,
    paper: meta.paper || detected.paper,
  };
  const templates = [];
  const problems = [];
  const seen = new Set();
  parseCommentBlocks(raw, templates, seen, problems);
  parseHeadingBlocks(raw, info, templates, seen, problems);
  return { templates, problems, meta: info };
}

export function readBankFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".docx") {
    return { filename: path.basename(filePath), text: docxToText(filePath) };
  }
  const raw = fs.readFileSync(filePath, "utf8");
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.includes('"content"')) {
    try {
      const data = JSON.parse(trimmed);
      if (data && typeof data.content === "string") {
        return { filename: data.name || path.basename(filePath), text: data.content };
      }
    } catch {
      /* plain text */
    }
  }
  return { filename: path.basename(filePath), text: raw };
}

function sortTemplates(list) {
  const qKey = (q) => {
    const m = String(q).match(/^Q(\d+)([a-z])?$/i);
    if (!m) return [999, ""];
    return [Number(m[1]), (m[2] || "").toLowerCase()];
  };
  return list.slice().sort((a, b) => {
    if (a.year !== b.year) return b.year - a.year;
    if (a.paper !== b.paper) return a.paper < b.paper ? -1 : 1;
    const [an, as] = qKey(a.q);
    const [bn, bs] = qKey(b.q);
    if (an !== bn) return an - bn;
    return as < bs ? -1 : as > bs ? 1 : 0;
  });
}

export function renderModule(templates) {
  const body = JSON.stringify(templates, null, 2);
  return `/**
 * Built-in DSE question templates.
 * Generated by scripts/build-dse-templates.mjs — regenerate rather than hand-editing ops.
 */
export const DSE_TEMPLATES = ${body};

export function normalizeDseId(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/^DSE[-_\\s]*/, "")
    .replace(/[_\\s]+/g, "-");
}

export function findDseTemplate(id) {
  const norm = normalizeDseId(id);
  return DSE_TEMPLATES.find((t) => normalizeDseId(t.id) === norm) || null;
}

export function searchDseTemplates({ query = "", year = "ALL", paper = "ALL" } = {}) {
  const tokens = String(query || "")
    .toLowerCase()
    .trim()
    .split(/\\s+/)
    .filter(Boolean);
  return DSE_TEMPLATES.filter((t) => {
    if (year !== "ALL" && String(t.year) !== String(year)) return false;
    if (paper !== "ALL" && t.paper.toUpperCase() !== String(paper).toUpperCase()) return false;
    if (!tokens.length) return true;
    const hay = \`\${t.id} \${t.year} \${t.paper} \${t.q} \${t.title} \${t.ops.map((o) => o.op).join(" ")}\`.toLowerCase();
    return tokens.every((tok) => {
      // Allow shorthand "18" to match "2018"
      if (/^\\d{2}$/.test(tok) && String(t.year) === \`20\${tok}\`) return true;
      // Allow bare number "41" to match "q41"
      if (/^\\d+[ab]?$/.test(tok) && t.q.toLowerCase() === \`q\${tok}\`) return true;
      return hay.includes(tok);
    });
  });
}

/** Visible library row: year, paper, and question number. Title stays searchable only. */
export function dseRowLabel(tpl) {
  if (!tpl) return "";
  return [tpl.year, tpl.paper, tpl.q].filter((part) => part != null && String(part) !== "").join(" ");
}
`;
}

function isMain() {
  const self = fileURLToPath(import.meta.url);
  return process.argv[1] && path.resolve(process.argv[1]) === self;
}

function main() {
  const args = process.argv.slice(2);
  let outPath = "";
  const files = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out") {
      outPath = args[++i];
      continue;
    }
    files.push(args[i]);
  }
  if (!outPath || !files.length) {
    console.error("usage: node scripts/build-dse-templates.mjs --out <file> <sources...>");
    process.exit(1);
  }
  const all = [];
  const seen = new Set();
  const problems = [];
  for (const file of files) {
    const bank = readBankFile(file);
    const parsed = parseDseSource(bank.text, { filename: bank.filename });
    console.log(
      `${path.basename(file)}: ${bank.filename} → ${parsed.templates.length} ok, ${parsed.problems.length} skipped (${parsed.meta.year || "?"} ${parsed.meta.paper || "?"})`
    );
    for (const row of parsed.templates) {
      if (seen.has(row.id)) {
        console.log(`  skip duplicate ${row.id}`);
        continue;
      }
      seen.add(row.id);
      all.push(row);
    }
    for (const p of parsed.problems) {
      problems.push(p);
      console.log(`  skip ${p.id}: ${p.error}`);
    }
  }
  const sorted = sortTemplates(all);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, renderModule(sorted));
  console.log(`wrote ${sorted.length} templates → ${outPath}`);
  if (problems.length) console.log(`skipped ${problems.length}`);
}

if (isMain()) main();
