/**
 * DSE bank thumbnail: real documentToSvg, then a tight viewBox plus 12% padding
 * on each side. pad must be > 0 so glyph boxes are included; 0.001 user units
 * is the tight frame, and the 12% is applied afterwards.
 */
import { applyOps } from "./ops.mjs";
import { documentToSvg } from "./export-svg.mjs";

export const THUMB_PAD_RATIO = 0.12;

export function renderTemplateThumbnailSvg(ops) {
  const doc = applyOps(null, ops);
  const svg = documentToSvg(doc, { scale: 1, pad: 0.001 });
  return fitThumbnailViewBox(svg, THUMB_PAD_RATIO);
}

export function fitThumbnailViewBox(svg, ratio = THUMB_PAD_RATIO) {
  const src = String(svg || "");
  const m = src.match(
    /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="[^"]+" height="[^"]+" viewBox="([0-9eE.+\-]+) ([0-9eE.+\-]+) ([0-9eE.+\-]+) ([0-9eE.+\-]+)">/
  );
  if (!m) return src;
  const x = Number(m[1]);
  const y = Number(m[2]);
  const w = Number(m[3]);
  const h = Number(m[4]);
  const padX = w * ratio;
  const padY = h * ratio;
  const vb = `${(x - padX).toFixed(2)} ${(y - padY).toFixed(2)} ${(w + padX * 2).toFixed(2)} ${(h + padY * 2).toFixed(2)}`;
  return src.replace(
    /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="[^"]+" height="[^"]+" viewBox="[^"]+">/,
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" pointer-events="none">`
  );
}

export function thumbnailDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg || "")}`;
}
