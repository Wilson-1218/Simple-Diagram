/** Empty Simple Diagram document (formatVersion 1). */

export const CURRENT_FORMAT_VERSION = 1;
export const APP_VERSION = "13.8.0";

export const LINE_STYLES = new Set(["solid", "dashed", "dotted", "dashdot"]);

export const CURVE_TYPES = new Set([
  "line",
  "vline",
  "quad",
  "poly",
  "cubic",
  "reciprocal",
  "normal",
  "power",
  "sqrt",
  "abs",
  "log",
  "log10",
  "ln",
  "exp",
  "circle",
  "sin",
  "cos",
  "tan",
  "polyline",
  "spline",
  "none",
]);

/** Allowed params and usage hints per coord-plot curve type. */
export const CURVE_PARAM_SPECS = {
  line: { keys: ["m", "c"], example: '{"type":"line","params":{"m":2,"c":1}}' },
  vline: { keys: ["x"], example: '{"type":"vline","params":{"x":3}}' },
  quad: { keys: ["a", "b", "c"], example: '{"type":"quad","params":{"a":1,"b":-2,"c":0}}' },
  poly: { keys: ["coeffs"], example: '{"type":"poly","params":{"coeffs":[0,-3,0,1]}}' },
  cubic: { keys: ["a", "b", "c", "d"], example: '{"type":"cubic","params":{"a":1,"b":0,"c":-3,"d":0}}' },
  reciprocal: { keys: ["a", "h", "k", "p"], example: '{"type":"reciprocal","params":{"a":1,"h":0,"k":0,"p":1}}' },
  normal: { keys: ["mu", "sigma", "A"], example: '{"type":"normal","params":{"mu":0,"sigma":1}}' },
  power: { keys: ["a", "p", "h", "k"], example: '{"type":"power","params":{"a":1,"p":2,"h":0,"k":0}}' },
  sqrt: { keys: ["a", "b", "h", "k"], example: '{"type":"sqrt","params":{"a":1,"b":1,"h":0,"k":0}}' },
  abs: { keys: ["a", "h", "k"], example: '{"type":"abs","params":{"a":1,"h":0,"k":0}}' },
  log: { keys: ["a", "base", "c", "h", "k"], example: '{"type":"log","params":{"a":1,"base":10}}' },
  log10: { keys: ["a", "base", "c", "h", "k"], example: '{"type":"log","params":{"a":1,"base":10}}' },
  ln: { keys: ["a", "c", "h", "k"], example: '{"type":"ln","params":{"a":1}}' },
  exp: { keys: ["a", "b", "k", "h", "d"], example: '{"type":"exp","params":{"a":1,"b":2}}' },
  circle: {
    keys: ["h", "k", "r", "r2", "D", "E", "F", "circleForm"],
    example: '{"type":"circle","params":{"circleForm":"standard","h":1,"k":2,"r":3}}',
  },
  sin: { keys: ["A", "B", "C", "D"], example: '{"type":"sin","params":{"A":2,"B":1,"C":0,"D":0}}' },
  cos: { keys: ["A", "B", "C", "D"], example: '{"type":"cos","params":{"A":1,"B":1,"C":0,"D":0}}' },
  tan: { keys: ["A", "B", "C", "D"], example: '{"type":"tan","params":{"A":1,"B":1,"C":0,"D":0}}' },
  polyline: {
    keys: ["points"],
    example: '{"type":"polyline","params":{"points":[[0,0],[2,4],[5,4],null,[5,1],[8,1]]}}',
  },
  spline: {
    keys: ["points", "tension"],
    example: '{"type":"spline","params":{"points":[[0,0],[1,3],[2,4.5],[4,2],[6,0.5]]}}',
  },
  none: { keys: [], example: '{"type":"none"}' },
};

export const FILL_PATTERNS = new Set([
  "solid",
  "hatch",
  "hatch-rev",
  "crosshatch",
  "stipple",
  "water",
  "vertical",
]);

export const DOC_ARRAY_KEYS = [
  "points",
  "segments",
  "labels",
  "texts",
  "rightAngles",
  "angleArcs",
  "midTicks",
  "parallelMarks",
  "equalMarks",
  "lengthLabels",
  "circles",
  "ellipses",
  "sectors",
  "fills",
  "coordPlots",
  "boxWhiskers",
  "barCharts",
  "physics",
];

export const DEFAULT_LAYERS = {
  gridShow: true,
  gridLock: false,
  coordsShow: true,
  coordsLock: false,
  helpersShow: true,
  /** Marks layer starts unlocked, same as coords: visible, not locked. */
  helpersLock: false,
  /** Solution-role geometry. False hides every role === "solution" element. */
  solutionShow: true,
};

/** Stable top-level save key order (39 keys). Empty collections → []. */
export const STABLE_TOP_LEVEL_KEYS = [
  "formatVersion",
  "version",
  "app",
  "points",
  "segments",
  "labels",
  "texts",
  "rightAngles",
  "angleArcs",
  "midTicks",
  "parallelMarks",
  "equalMarks",
  "lengthLabels",
  "circles",
  "ellipses",
  "sectors",
  "fills",
  "coordPlots",
  "boxWhiskers",
  "barCharts",
  "physics",
  "exportCrop",
  "sectorMode",
  "fillMode",
  "shapeMode",
  "circlePartMode",
  "layers",
  "nextLetter",
  "labelFontSize",
  "rightAngleSize",
  "activeParallelGroup",
  "activeEqualGroup",
  "activeArcGroup",
  "gridSnap",
  "gridMode",
  "hideExportPoints",
  "view",
  "savedAt",
  "name",
];

/**
 * @param {Record<string, unknown>} [overrides]
 */
export function emptyDiagram(overrides = {}) {
  return {
    formatVersion: CURRENT_FORMAT_VERSION,
    version: APP_VERSION,
    app: "simple-diagram",
    points: [],
    segments: [],
    labels: [],
    texts: [],
    rightAngles: [],
    angleArcs: [],
    midTicks: [],
    parallelMarks: [],
    equalMarks: [],
    lengthLabels: [],
    circles: [],
    ellipses: [],
    sectors: [],
    fills: [],
    coordPlots: [],
    boxWhiskers: [],
    barCharts: [],
    physics: [],
    exportCrop: null,
    sectorMode: "arc",
    fillMode: "polygon",
    shapeMode: "square",
    circlePartMode: "chord",
    layers: { ...DEFAULT_LAYERS },
    nextLetter: "A",
    labelFontSize: 16,
    rightAngleSize: 10,
    activeParallelGroup: 0,
    activeEqualGroup: 0,
    activeArcGroup: 0,
    gridSnap: true,
    gridMode: "triangle",
    hideExportPoints: true,
    view: { x: 400, y: 300, scale: 2 },
    name: "simple-diagram.json",
    ...structuredClone(overrides),
  };
}

/** Deep clone a plain JSON-compatible document. */
export function cloneDoc(doc) {
  return structuredClone(doc);
}
