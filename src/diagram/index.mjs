export {
  emptyDiagram,
  cloneDoc,
  CURRENT_FORMAT_VERSION,
  APP_VERSION,
  DEFAULT_LAYERS,
  STABLE_TOP_LEVEL_KEYS,
  LINE_STYLES,
  CURVE_TYPES,
  CURVE_PARAM_SPECS,
  FILL_PATTERNS,
  DOC_ARRAY_KEYS,
} from "./empty-doc.mjs";
export { collectIds, createIdFactory } from "./ids.mjs";
export { remapTemplateOpsIds, isDirectDiagramPaste } from "./template-scope.mjs";
export { validateDiagram } from "./validate.mjs";
export { applyOps, OP_NAMES, opHandlers } from "./ops.mjs";
export {
  DEFAULT_ARC_SIZE,
  effectiveArcRadius,
  arcTextRadius,
  arcDraw,
  pieArcSize,
  bearingArcSize,
} from "./angle-arc.mjs";
export {
  SOLUTION_INK,
  SOLUTION_INK_DARK,
  SOLUTION_FILL_OPACITY,
  elementStroke,
  resolveFillPaint,
  readSolutionStep,
} from "./appearance.mjs";
export { summarizeDiagram, OP_CATALOG, OP_CATEGORIES } from "./summarize.mjs";
export {
  BUILTIN_TEMPLATES,
  BUILTIN_TEMPLATE_IDS,
  TEMPLATE_CATALOG,
  TEMPLATE_UI_IDS,
  SHAPE_SOLID_TEMPLATE_IDS,
  TEMPLATE_CELL_SIZE,
  TEMPLATE_CELL_SIZE as TEMPLATE_CELL,
  listBuiltinTemplates,
  applyBuiltinTemplate,
  assertTemplateCatalogIntegrity,
} from "./templates.mjs";
export {
  DSE_TEMPLATES,
  normalizeDseId,
  findDseTemplate,
  searchDseTemplates,
  dseRowLabel,
} from "./dse-templates.mjs";
export {
  THUMB_PAD_RATIO,
  renderTemplateThumbnailSvg,
  fitThumbnailViewBox,
  thumbnailDataUrl,
} from "./thumb-svg.mjs";
export {
  normalizeLengthStyle,
  normalizeLengthOrient,
  normalizeLengthStroke,
  normalizeLengthSide,
  lengthStrokeDash,
  readableEdgeAngle,
  lengthOffsetFrame,
  dimMarkParts,
  arcsMarkParts,
  arcsEndMark,
  endsMarkParts,
  approxTextWidth,
} from "./length-mark.mjs";
export {
  MACRO_NAMES,
  runMacro,
  drawRightTriangle,
  drawFrustum,
  drawCircleWithTangent,
  drawCuboid,
  drawCube,
} from "./macros.mjs";
export {
  documentToSvg,
  computeExportTextScale,
  readableInkScale,
  resolveInkBudget,
  inkUserUnitsPerMm,
  angleLabelRadius,
  smallSpanStrokeScale,
  exportSpanBoost,
  mergeCollinearSegments,
  REF_STROKE_SPAN,
  STROKE_SCALE_FLOOR,
  COLLINEAR_EPS,
  DIM_ARROW_HEAD_LEN,
  DIM_ARROW_HEAD_HALF,
  EXPORT_SPAN_BOOST_REF,
  EXPORT_SPAN_BOOST_CAP,
  DEFAULT_FRAME_WIDTH_MM,
  DEFAULT_FRAME_HEIGHT_MM,
  DEFAULT_MIN_STROKE_MM,
  DEFAULT_LABEL_PT,
} from "./export-svg.mjs";
export { MAX_PNG_DIM, MAX_PNG_AREA, pngTargetPixels, cappedPngScale, pngRasterPixels } from "./png-limit.mjs";
export {
  chainPathFillEdges,
  clonePathEdge,
  flipPathEdge,
  pathEdgeEndpoints,
  minorArcDelta,
  sampleMinorArc,
  fillOutlinePoints,
  pointInPolygon,
} from "./path-fill.mjs";
export {
  normalizeBoxWhisker,
  normalizeBoxWhiskerTicks,
  boxWhiskerTickPos,
  boxWhiskerTickLabel,
  plainBoxWhiskerTickText,
  boxWhiskerParts,
  boxWhiskerDash,
  addBoxWhiskerBounds,
} from "./box-whisker.mjs";
export {
  normalizeBarChart,
  barChartParts,
  addBarChartBounds,
  barValueToWorldY,
} from "./bar-chart.mjs";
export {
  normalizeStatChart,
  statChartParts,
  addStatChartBounds,
  svgStatChart,
  svgDataAttrs,
} from "./stat-charts.mjs";
export { recomputeConstructions, tangentEndpoints, perpendicularFoot } from "./constructions.mjs";
export {
  normalizeFillPattern,
  isPatternedFill,
  patternPrimitivesInRect,
  patternPrimitivesForPolygon,
  hatchInkForDisplay,
  HATCH_INK_PAPER,
  HATCH_INK_DARK_SCREEN,
  hatchStrokesInRect,
  hatchStrokesForPolygon,
  svgHatchInRect,
  svgHatchClipped,
  clipLineToRect,
} from "./hatch.mjs";
export {
  coordPlotBounds,
  addCoordPlotBounds,
  COORD_PLOT_VIEW_PAD,
  COORD_CURVE_BOUND_CLIP,
  coordAxisLabelText,
  coordYAxisNamePlace,
  coordArrowWingLeft,
  coordXAxisNamePlacement,
  coordYAxisNamePlacement,
  coordAngleTicks,
  coordAxisOverhangPx,
  coordAxisScales,
  coordPlotFrame,
  coordWorldX,
  coordWorldY,
  coordIntegerTicks,
  coordSampleOneCurve,
  coordEvalY,
  coordWorldFromAxis,
  coordCurveDomain,
  coordCurveStyle,
  coordCurveInk,
  COORD_CURVE_INK_PAPER,
  COORD_CURVE_INK_DARK,
  coordCurveLabelText,
  curveLabelTExplicit,
  curveLabelWorld,
  normalizeCoordTicks,
  coordTickPixelShift,
  coordTickText,
  coordOriginZeroLabelSuppressed,
  coordDisplayedTickPositions,
  coordAxisShowsTickLabel,
  svgCoordPlot,
} from "./coord-plot.mjs";
export {
  parseInequality,
  clipHalfPlanes,
  solveFeasibleRegion,
  polygonAreaAndCentroid,
  isAxisBoundary,
} from "./feasible-region.mjs";
export {
  intersectCurves,
  sortIntersectionRoots,
  adjacentClosedIntervals,
  curveSearchDomain,
  sampleBetweenRings,
  CURVE_ROOT_SAMPLES,
  CURVE_AREA_STEPS,
} from "./curve-intersect.mjs";
export {
  parseMathRuns,
  svgTextInner,
  svgPaintedText,
  vinculumSegments,
  layoutMathRuns,
  radicalVectorPath,
  textMiddleY,
  estimateCharWidth,
  estimateRunWidth,
  measureRunWidth,
  expandLatexMath,
} from "./math-text.mjs";
export {
  PHYSICS_KINDS,
  CIRCUIT_COMPONENTS,
  canonicalComponentType,
  normalizePhysicsItem,
  physicsItemParts,
  physicsItemBounds,
  addPhysicsBounds,
  translatePhysicsItem,
  svgPhysicsItem,
} from "./physics/index.mjs";
