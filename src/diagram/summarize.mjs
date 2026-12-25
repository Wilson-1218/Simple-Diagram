/**
 * Compact summary of a diagram for agents (counts + ids).
 * @param {object} doc
 * @returns {object}
 */
export function summarizeDiagram(doc) {
  if (!doc || typeof doc !== "object") {
    return { error: "document must be an object" };
  }
  const count = (arr) => (Array.isArray(arr) ? arr.length : 0);
  const ids = (arr) =>
    Array.isArray(arr) ? arr.map((x) => x && x.id).filter(Boolean) : [];
  const fillKinds = {};
  if (Array.isArray(doc.fills)) {
    for (const f of doc.fills) {
      const k =
        f && (f.kind === "sector" || f.kind === "segment" || f.kind === "polyArc" || f.kind === "pathFill")
          ? f.kind
          : "polygon";
      fillKinds[k] = (fillKinds[k] || 0) + 1;
    }
  }
  const physicsKinds = {};
  if (Array.isArray(doc.physics)) {
    for (const item of doc.physics) {
      const k = item && item.kind ? String(item.kind) : "unknown";
      physicsKinds[k] = (physicsKinds[k] || 0) + 1;
    }
  }
  return {
    name: doc.name || null,
    formatVersion: doc.formatVersion ?? null,
    version: doc.version ?? null,
    counts: {
      points: count(doc.points),
      segments: count(doc.segments),
      labels: count(doc.labels),
      texts: count(doc.texts),
      circles: count(doc.circles),
      ellipses: count(doc.ellipses),
      sectors: count(doc.sectors),
      fills: count(doc.fills),
      fillKinds,
      rightAngles: count(doc.rightAngles),
      angleArcs: count(doc.angleArcs),
      coordPlots: count(doc.coordPlots),
      boxWhiskers: count(doc.boxWhiskers),
      barCharts: count(doc.barCharts),
      physics: count(doc.physics),
      physicsKinds,
      lengthLabels: count(doc.lengthLabels),
      parallelMarks: count(doc.parallelMarks),
      equalMarks: count(doc.equalMarks),
    },
    pointIds: ids(doc.points),
    segmentIds: ids(doc.segments),
    circleIds: ids(doc.circles),
    physicsIds: ids(doc.physics),
    layers: doc.layers || null,
    view: doc.view || null,
    gridSnap: doc.gridSnap,
    gridMode: doc.gridMode,
  };
}

/** Brief catalog of ops for MCP list_ops / agents. */
export const OP_CATALOG = {
  addPoint: {
    args: "id?, x, y | circleId|onCircle + deg|angle, marker?, showDot?, hidden?, label?",
    note: "World coords; y down. circleId/onCircle places the point at center + r·(cos θ, sin θ); 0° east, positive clockwise. Missing circle warns and skips. showDot:false or marker:none draws no dot but is not hidden. hidden:true with a non-empty label string still creates the label",
  },
  addSegment: { args: "id?, a, b, style?, hidden?", note: "style: solid|dashed|dotted|dashdot; hidden:true keeps topology for marks/bounds without stroking" },
  addLabel: { args: "pointId, text, ox?, oy?, size?", note: "One label per point" },
  addText: {
    args: "x, y, text, id?, size?, align?, bold?, rotate?",
    note: "Free-floating caption (not bound to point); align center|left|right (default center); bold default false; rotate degrees clockwise (omit or 0 stays horizontal and is not stored; -90 is bottom-to-top). Plain text and math text both rotate about (x, y); the turned box is included in the auto viewBox. Alias addCaption",
  },
  addCaption: {
    args: "x, y, text, id?, size?, align?, bold?, rotate?",
    note: "Alias of addText",
  },
  addRightAngle: {
    args: "vertex, arm1, arm2, size?, mode?, skew?",
    note: 'mode "2d" (default) paper-sized square; mode "3d" or skew:true draws a parallelogram of side `size` along the two arms',
  },
  addAngleArc: {
    args: "vertex, arm1, arm2, group?, text?, reflex?",
    note: "text with $...$, _, ^, √, or \\ uses the same math renderer as addText. A plain string stays one italic label. Alias addArc",
  },
  addArc: { args: "same as addAngleArc", note: "Alias of addAngleArc" },
  addReflex: { args: "same as addAngleArc", note: "Forces reflex:true" },
  addParallelMark: { args: "segmentId, group?, side?", note: "Alias addParallel" },
  addParallel: { args: "same as addParallelMark", note: "Alias of addParallelMark" },
  addEqualMark: { args: "segmentId, group?, side?", note: "Alias addEqual" },
  addEqual: { args: "same as addEqualMark", note: "Alias of addEqualMark" },
  addBoxWhisker: {
    args: "y|x, min, q1, median, q3, max, outliers?, ticks?, boxHeight?, cap?, capHeight?, showCaps?, axisArrows?, guideStyle?, orientation?, showAxis?, axisLabel?|xLabel?|yLabel?",
    note: "Dedicated boxplot. cap is half-length; capHeight is full length (0 draws no caps, does not fall back to 0.55×boxHeight). showCaps:false wins. axisArrows both|right|none. guideStyle dashed|dotted|solid|none, downward only. tickGridStyle none|dotted|dashed|solid (none default, no extra lines). tickGridTop or tickGridExtend; default from y-boxHeight*0.95 down to axisY, behind the box. A tick label whose only dollars wrap a plain letter or number is drawn italic without the dollars. Labels with _, ^, √, or \\sqrt keep the math renderer and their (x,y) plus font size. alias addBoxPlot",
  },
  addBoxPlot: { args: "same as addBoxWhisker", note: "Alias of addBoxWhisker" },
  addBarChart: {
    args: "x, y, categories, values|heights, plotW?, plotH?, yMin?, yMax?, yTicks?, yStep?, xLabel?, yLabel?, yLabelMode?, barPattern?, showGrid?, title?, boxed?",
    note: "Dedicated bar chart; yLabel along axis (rotate|stack); barPattern hatch|solid. yTicks: an array is kept as given, including [] (no ticks, no numbers). Only null/undefined builds ticks from yMin/yMax/yStep. title omitted or blank draws nothing; otherwise centered at (x+plotW/2, y-plotH-26). boxed false (default) keeps the L axes; true adds the top and right sides. alias addBar. Stored on doc.barCharts",
  },
  addBar: { args: "same as addBarChart", note: "Alias of addBarChart" },
  addCumulativeFrequency: {
    args: "x, y, boundaries, values, plotW?, plotH?, yMax?, yStep?, xLabel?, yLabel?, smooth?, showGrid?, projections?",
    note: "Ogive. (x,y) lower-left like addBarChart. boundaries and values same length (first value usually 0). smooth false = polyline, true = monotone cubic. projections[{y,xLabel?,yLabel?,role?}]. Alias addOgive. Stored as barCharts kind ogive",
  },
  addOgive: { args: "same as addCumulativeFrequency", note: "Alias of addCumulativeFrequency" },
  addHistogram: {
    args: "x, y, boundaries|centers, values|heights, plotW?, plotH?, yMax?, yStep?, xLabel?, yLabel?, showGrid?, showFrequencyPolygon?, showBars?, barPattern?",
    note: "Touching bars (zero gap). boundaries length is values+1, or centers when length matches values. barPattern supports all 7 fill patterns; set showBars:false + showFrequencyPolygon:true for standalone frequency polygon. Stored as barCharts kind histogram",
  },
  addDotPattern: {
    args: "x, y, patterns, dotGap?, patternGap?, dotRadius?, showArrows?, labels?, verticalAlign?, centerRows?, arrowAlign?, arrowGap?, arrowWidth?, arrowYOffset?, trailingArrow?, arrowStyle?, dotFill?, dotStroke?",
    note: "patterns: [[col,row]|[col,row,role]] or {rows,align} or {kind:triangular|square|hexagonal,count,solution?}. rows[0] is the top row of that group. verticalAlign bottom|center|top|middle. Omit or center keeps v13.5.62 top-row align and midY arrows; equal-row center does not move. middle shifts each group's first row down by (maxRows-groupRows)/2 so centers, arrows, and the ellipsis share midY. centerRows:true does that shift when verticalAlign is center. bottom arrowY = baseY - 0.25*dotGap unless arrowAlign middle. arrowGap default 20 (ink pad each side, at least 18). arrowWidth default 27. trailingArrow default true (arrow before the ellipsis only). arrowStyle line|block. Stored as barCharts kind dots",
  },
  addStemLeaf: {
    args: "x, y, rows[{stem,leaves}], stemHeader?, leafHeader?, rowGap?, leafGap?, fontSize?",
    note: "Stem-and-leaf table. Stored as barCharts kind stemLeaf. Alias addStemAndLeaf. Headers, underlines, vertical divider; stems right-aligned; leaves on a leafGap grid. A leaf that is one Latin letter after stripping $ is italic; digit leaves stay roman",
  },
  addStemAndLeaf: {
    args: "same as addStemLeaf",
    note: "Alias of addStemLeaf",
  },
  addFill: {
    args: "kind?, pattern?, pointIds? | centerId+startId+endId | polyArc | pathFill edges | inequalities+plotId? | betweenCurves, color?, opacity?, hatchSpacing?",
    note: "kind polygon|sector|segment|polyArc|pathFill|betweenCurves; pattern solid|hatch|hatch-rev|crosshatch|vertical|stipple|water. inequalities → feasible region (default hatch), same as addFeasibleRegion; betweenCurves → addAreaBetweenCurves; mathPoints and feasible-region corners are hidden points",
  },
  addLengthLabel: {
    args: "segmentId | (a, b) | (x1, y1, x2, y2), text?, side?, style?(text|dim|arcs|ends), stroke?(dotted|dashed|solid), orient?(tilt|horizontal), size?",
    note: "Dimension/length mark along a segment, two point IDs, or standalone world coordinates (no visible segment required). Supports math text ($...$, _, ^, \\sqrt). Alias addLength",
  },
  addLength: { args: "same as addLengthLabel", note: "Alias of addLengthLabel" },
  addMidTick: { args: "segmentId, pointId?" },
  addFoot: {
    args: "pointId, segmentId | a+b, footId?, drawSegment?, style?, label?, labelText?, labelOx?, labelOy?, ox?, oy?, marker?",
    note: "orthogonal projection onto line; marker foot; altitude segment by default. label true, a non-empty string, or labelText creates one addLabel. labelOx/labelOy (aliases ox/oy): one numeric axis freezes the other (missing ox→0, oy→-14) and is not recomputed. Neither offset places the label distance 16 past the foot, from pointId through footId, on the other side of the base from the altitude",
  },
  addTriangleCenter: {
    args: "a, b, c, kind, id?, hidden?, label?, ox?, oy?, drawCircle?, circleId?, circleStyle?, markTouchPoints?, touchIds?, marker?, showDot?",
    note: "kind incentre|incenter|circumcentre|circumcenter|centroid|orthocentre|orthocenter. Letter aliases from addShape resolve. Degenerate triangle warns and skips. drawCircle default false. marker x|foot|none and showDot are written on the center point only; omit keeps the dot. Coordinates do not move",
  },
  addIncircle: {
    args: "same as addTriangleCenter",
    note: "Alias; kind defaults to incentre and drawCircle defaults to true. Radius is the distance from I to side AB",
  },
  addCircumcircle: {
    args: "same as addTriangleCenter",
    note: "Alias; kind defaults to circumcentre and drawCircle defaults to true. Circle passes through vertex a",
  },
  addBearing: {
    args: "at|pointId, northLen?, northLabel?, showCross?, to?, from?, text?, mode?, arcSize?",
    note: "Hidden north tip, solid north segment plus arrow, label N. mode acute (default) or cw|true (clockwise from north; reflex if >180). Alias addCompass",
  },
  addCompass: {
    args: "same as addBearing",
    note: "Alias of addBearing",
  },
  addPieChart: {
    args: "x,y|centerId, slices (≥2), r?, startDeg?, clockwise?, idPrefix?, labelRadiusRatio?, pattern?, opacity?",
    note: "angle degrees or value normalized to 360. label via addText; angleText (alias angleLabel) via addAngleArc; rightAngle via addRightAngle. Both texts and no labelRadiusRatio: category at 0.68r (1.16r and side anchor if the slice is under 45°), angle text near 0.36r. Explicit labelRadiusRatio still places the category. subLabel or a newline in label is two lines on the bisector at labelRadiusRatio (gap 18) and is not pushed outside. keepLabelsInside:true keeps every category label inside. slice arcSize overrides the pie arcSize. staggerArcs:true uses arcSize on even slices and arcSize+5 on odd slices; a slice under 50° then places angleText at 0.38r–0.42r. idPrefix adds aliases {prefix}O and {prefix}0..{n-1} when those ids are free. Alias addPie",
  },
  addPie: {
    args: "same as addPieChart",
    note: "Alias of addPieChart",
  },
  addMidpoint: {
    args: "a+b | segmentId, id?, markEqual?, equalGroup?, marker?, style?, hidden?",
    note: "midpoint; markEqual creates/marks subsegments (a,M)+(M,b) with equal marks; hidden skips draw",
  },
  addRatioPoint: {
    args: "a+b | segmentId, id?, t? | m+n, marker?, hidden?",
    note: "P=A+t(B−A); or P=(nA+mB)/(m+n); t wins over m:n; default t=0.5; hidden skips draw",
  },
  addIntersection: {
    args: "of1, of2, id?, id2?, extendLines?, avoidPointId?, nearPointId?, pick?, marker?, hidden?",
    note: "of = segment|circle id or {type:line,a,b}; line×line|line×circle|circle×circle; no throw if missing; hidden skips draw",
  },
  addCircle: { args: "centerId, throughId, style?" },
  addEllipse: {
    args: "centerId, rxId, ryId, style?, backDashed?",
    note: "style solid|dashed|dotted strokes the whole ellipse. backDashed with solid (or omitted style) keeps the 3D front-solid/back-dashed rim",
  },
  addSector: { args: "centerId, startId, endId, mode?, style?, reflex?", note: "mode arc|sector; reflex:true draws the major (>180°) arc/sector" },
  addShape: {
    args: "kind, x, y, w, h?, style?, label?, labels?, idPrefix?, apexOffset?, includeBaseCenter?, drawHeight?, waterLevel?",
    note: "kind square|rect|…|circle|semicircle|hemisphere|sphere|cube|cuboid|rectPrism|frustum|tetra|pyramid|triPrism|cylinder|cone. hemisphere/sphere radius is w (same as circle), centre (x,y), rim/equator ry = w/4. hemisphere opening up (default) is a bowl, down is a dome; waterLevel in (0,1) from the bottom; includeBaseCenter → O or {prefix}O. sphere backDashed defaults true. Solids: h is visual height (omit = today's proportions); pyramid/cone apexOffset [dx,dy], includeBaseCenter → O or {prefix}O, drawHeight dotted OV; cylinder/cone waterLevel in (0,1) splits an ellipse; idPrefix → vertices prefix0… and segments prefixs0…; labels:false or label:false skips vertex letters; letter aliases: KC and, if no point C exists, bare C resolve to the vertex labeled C (pyramid V is K4). hemisphere and sphere stamp role, color, and solutionStep onto the visible centre, rim, water line, and letter; other addShape kinds still do not",
  },
  add3DPolyhedron: {
    args: "vertices, faces, origin?, scale?, yawDeg?, pitchDeg?, idPrefix?, labels?",
    note: "vertices {A:[x,y,z]}; either face winding (normal flipped outward via (Fc-G)·n); front edges (and silhouette) solid, back-only edges dashed; idPrefix K + A → KA",
  },
  addTangent: {
    args: "circleId, touchId|angle|deg, halfLen|length, style?, showDot?, marker?, hidden?",
    note: "aId/bId omit showDot and marker → marker none (no black dot). showDot:true draws the dot even when hideExportPoints is on. marker x|foot still draws ×. Coordinates of a/b are unchanged",
  },
  addRadius: { args: "circleId, throughId|angle|deg, style?" },
  addDiameter: { args: "circleId, throughId|angle|deg, style?" },
  addChord: { args: "circleId, startId+endId | deg0+deg1 | angle0+angle1, style?" },
  addCoordPlot: {
    args: "ox, oy, unitPx?, xUnitPx?, yUnitPx?, xStep?, yStep?, xTicks?, yTicks?, xmin?, xmax?, ymin?, ymax?, curves?, showGrid?, minorGrid?, gridContrast?:default|exam, showAxes?, showArrows?, showFrame?, angleAxisOn?, xAngleUnit?:rad|deg, xScale?:linear|log, yScale?:linear|log, xReverse?, yReverse?, plotW?, plotH?, axisBreak?:{x?,y?}, markers?, vBands?, scaleBar?, feasibleRegion? | feasibleRegions?, axisLabelX?, axisLabelY?, axisLabelXPos?:below|right|bottom, axisLabelYPos?:auto|top|side",
    note: "curves[] MUST use {type, params} (NEVER expr/equation/fn and NEVER put params outside params). Valid curve types: line{m,c}, vline{x}, quad{a,b,c}, cubic{a,b,c,d}, poly{coeffs:[c0,c1,...]}, reciprocal{a,h,k,p}, normal{mu,sigma,A?}, power{a,p,h,k}, sqrt{a,b,h,k}, abs{a,h,k}, log{a,base,c?,h?,k?}, ln{a,c?,h?,k?}, exp{a,b,k?,h?,d?}, circle{circleForm,h,k,r,r2,D,E,F}, sin/cos/tan{A,B,C,D}, polyline{points:[[x,y]|null,...]}, spline{points:[[x,y]|null,...],tension?}. style: solid|dashed|dotted|dashdot; endpoints?:['open'|'closed'|'none','open'|'closed'|'none']. Physics & M1/M2 features: minorGrid:5, gridContrast:'exam' (HKDSE exam graph-paper contrast: major #707070 0.9px, minor #BDBDBD 0.55px), showAxes:false, showArrows:false, showFrame:true, xScale/yScale:'log', xReverse/yReverse:true, axisLabelYPos:'side'|'top', angleAxisOn:true, markers, vBands, scaleBar. Alias addCoordPlane.",
  },
  addCoordPlane: {
    args: "same as addCoordPlot",
    note: "Alias of addCoordPlot",
  },
  addCurve: {
    args: "plotId, type, params?, label?, domain?, endpoints?, style?, color?",
    note: "type REQUIRED (line|vline|quad|cubic|poly|reciprocal|normal|power|sqrt|abs|log|ln|exp|circle|sin|cos|tan|polyline|spline). Put parameters inside params:{...}. endpoints:['open'|'closed'|'none', ...].",
  },
  addCurveTangent: {
    args: "plotId?, curve|curveId?, u|x, halfSpan?, domain?, normal?, showPoint?, pointId?, pointLabel?, style?, color?, label?",
    note: "Computes and draws tangent (or normal:true) line to a coord-plot curve at x=u, with optional touch point.",
  },
  addCurveIntersection: {
    args: "curve1|of1, curve2|of2, plotId?, id?, id2?, ids?, pick?, nearU?, domain?, label?, role?, color?",
    note: "roots become addPlotPoint in u order (v breaks a 1e-4 u tie). Supports all function curves (including cubic, poly, reciprocal, normal, polyline, spline) plus circle×line/vline/circle/function. missing plot or no roots warns and skips. alias addPlotIntersection",
  },
  addPlotIntersection: {
    args: "same as addCurveIntersection",
    note: "Alias of addCurveIntersection",
  },
  addAreaBetweenCurves: {
    args: "curve1|of1, curve2|of2?, plotId?, domain?, pattern?, hatchSpacing?, label?, role?, color?",
    note: "hatch polygon between graphs (default spacing 8). domain samples that interval; omitted domain uses intersection intervals. curve2 defaults to xAxis; a number is y=that number. vertices hidden. alias addFill kind betweenCurves",
  },
  addFeasibleRegion: {
    args: "inequalities, plotId?, pattern?, hatchSpacing?, color?, opacity?, label?, drawBoundaries?, domainClip?",
    note: "half-planes → hatch polygon (default) on the last coord plot; generated corners are hidden; missing plot warns and skips; strict < > is a dashed boundary",
  },
  addPlotPoint: {
    args: "plotId?, u|mathX, v|mathY, label?, ox?, oy?, projectX?, projectY?, projectStyle?, xTickLabel?, yTickLabel?, forceTickLabel?",
    note: "world x=ox+u*xUnitPx, y=oy-v*yUnitPx; missing plot warns and skips; projections persist as segments; tick text is omitted when that axis already shows a label within 1e-3 unless forceTickLabel",
  },
  alignPoints: { args: "pointIds, axis", note: "left|center|right|top|middle|bottom" },
  distributePoints: { args: "pointIds (≥3), axis x|y" },
  equalizeSegments: { args: "segmentIds (≥2), length?" },
  setView: { args: "x?, y?, scale?" },
  setMeta: { args: "gridSnap?, gridMode?, layers?, name?, autoScaleText?, …", note: "autoScaleText:true enables large-span text scale min(2.2, span/420) above 420. Omitted or false stays canvas 1:1" },
  setLayers: { args: "gridShow?, coordsShow?, helpersShow?, *Lock?" },
  movePoint: { args: "id, x, y" },
  remove: { args: "type, id", note: "type: point|segment|label|text|rightAngle|angleArc|midTick|parallelMark|equalMark|lengthLabel|circle|ellipse|sector|fill|coordPlot|boxWhisker|barChart|physics" },
  insertTemplate: {
    args: "id, dx?, dy?, scale?, idPrefix?",
    note: "Builtin geometry: rightTri|isoTri|genTri|…|frustum|cuboid|cylinder|cone. Also a DSE id such as 2018-P2-Q41 (case and _/- ignored, optional dse- prefix). dx/dy shift that question's world points, text, and chart origins. A later DSE insert renames only internal ids that already exist, to oldId__tN. idPrefix renames every internal id to prefix_oldId. label:true is locked to the original letter. No clash and no idPrefix keeps the same ids. alias addTemplate",
  },
  addTemplate: {
    args: "id, dx?, dy?, scale?, idPrefix?",
    note: "Alias of insertTemplate",
  },
  addCircuitComponent: {
    args: "component, (x1,y1,x2,y2 | from,to | x,y,length?,deg?), label?, labelSide?, labelOffset?, cells?, polarity?, reverse?, bulbStyle?, acStyle?, closed?, ways?:1|2|3, position?, contacts?, ganged?, wiperPos?, wiperSide?, wiperLead?, wiperLabel?, meterLabel?, primaryTurns?, secondaryTurns?, centerTap?, dualSecondary?, primaryLabel?, secondaryLabel?, cathodeLabel?, anodeLabel?, zigzag?, style?, scale?",
    note: "HKDSE IEC circuit component (21 kinds): cell|battery|ac|resistor|varResistor|rheostat(potentiometer, 3-terminal wiper)|thermistor|bulb(lamp)|switch(1/2/3-way, ganged)|ammeter|voltmeter|galvanometer(custom meterLabel e.g. μA, polarity)|capacitor|diode|fuse|transformer(centerTap/dualSecondary)|photocell(phototube)|ground(earth)|terminal|junction|box. Alias addComponent",
  },
  addComponent: {
    args: "same as addCircuitComponent",
    note: "Alias of addCircuitComponent",
  },
  addWire: {
    args: "points:[[x,y]|pointId,...] | (x1,y1,x2,y2 | from,to, route?:direct|hv|vh), startDot?, endDot?, dots?, currentArrow?, label?, labelSide?, style?",
    note: "Orthogonal/polyline circuit wire. route:hv (horizontal then vertical) or vh (vertical then horizontal). currentArrow: forward|reverse|{segment?,t?,dir?,label?,labelSide?}",
  },
  addVector: {
    args: "(x1,y1,x2,y2 | from,to | x,y,length,deg | x,y,dx,dy), headStyle?:filled|open|double, style?, label?, labelPos?:tip|mid|side|start, labelSide?, labelOx?, labelOy?, rotateLabel?, headSize?",
    note: "Force/velocity/acceleration arrow. deg: 0 east, -90 up, 90 down, 180 west. Alias addForce",
  },
  addForce: {
    args: "same as addVector",
    note: "Alias of addVector",
  },
  addSurface: {
    args: "(x1,y1,x2,y2 | from,to | x,y,length?,deg?), hatchSide?:below|above|left|right|1|-1, hatchSpacing?, hatchLen?, label?, labelSide?",
    note: "Ground, wall, ceiling, or inclined surface with 45° diagonal hatch ticks. Alias addGround",
  },
  addGround: {
    args: "same as addSurface",
    note: "Alias of addSurface",
  },
  addBlock: {
    args: "x, y, w?, h?, deg?, anchor?:center|bottom, fill?:paper|gray|none, label?, rotateLabel?, wheels?, style?",
    note: "Horizontal or tilted block on an incline (anchor:'bottom' rests bottom-center at (x,y); deg:-30 tilts up-right along a 30° incline). wheels:true adds cart wheels",
  },
  addPulley: {
    args: "x, y, r?, mountDeg?, mountLen?, label?",
    note: "Pulley wheel with axle dot and optional mount bracket at mountDeg",
  },
  addSpring: {
    args: "(x1,y1,x2,y2 | from,to | x,y,length?,deg?), coils?, amplitude?, lead?, label?, labelSide?",
    note: "Spring with straight lead stubs and zigzag coils",
  },
  addLens: {
    args: "x, y, lensType?:convex|concave|unknown|biconvex|biconcave|planeMirror|convexMirror|concaveMirror, height?, deg?, showAxis?, axisLen?, focalLength?, focalLabels?, showFocalLabels?, axisLabel?, mirrorSide?, style?, object?:{u,h,label?}, image?:{v,h,virtual?,label?}, label?",
    note: "HKDSE thin lens/thick lens/mirror symbol (convex: outward arrows; concave: inward V-notches; unknown: plain line L; biconvex/biconcave: shaded thick glass body). Optional principal axis, F/F' ticks, and object/image vertical arrows. Alias addMirror",
  },
  addMirror: {
    args: "same as addLens",
    note: "Alias of addLens",
  },
  addRay: {
    args: "points:[[x,y]|pointId,...] | (x1,y1,x2,y2 | from,to), style?:solid|dashed, curved?, wavy?, wavelength?, amplitude?, showArrow?, arrowT?, arrowCount?:1|2, arrowStyle?:open|filled, label?, labelPos?:end|start|mid, labelOx?, labelOy?",
    note: "Optical ray, curved trajectory (curved:true smooth spline w/ mid-arrowhead for projectiles/Rutherford scattering/E-B deflection/field lines), or wavy photon arrow (wavy:true ~~~>)",
  },
  addWave: {
    args: "x, y, length?, amplitude?, cycles?, phaseDeg?, deg?, mode?:traveling|standing, showAxis?, showEnvelope?, showDirection?, style?, label?",
    note: "Sinusoidal traveling wave or standing wave (solid curve + dashed opposite-phase envelope + dashed equilibrium axis)",
  },
  addSlits: {
    args: "x, y, slitType?:single|double|grating, height?, deg?, slitWidth?, slitGap?, slitCount?, slitLabels?, label?",
    note: "Single slit, double slit, or diffraction grating barrier. Alias addGrating",
  },
  addGrating: {
    args: "same as addSlits",
    note: "Alias of addSlits",
  },
  addFieldRegion: {
    args: "x, y, w, h, fieldType?:into|out|uniform, rows?, cols?, spacing?, symbolSize?, outStyle?:dot|circled, deg?, border?:none|dashed|solid, label?",
    note: "Uniform magnetic/electric field region: into (× grid), out (• or ⊙ grid), or uniform (parallel lines with mid-arrowheads at deg). Alias addMagneticField",
  },
  addMagneticField: {
    args: "same as addFieldRegion",
    note: "Alias of addFieldRegion",
  },
  addParallelPlates: {
    args: "x, y, length?, gap?, deg?, plateThickness?, polarity?:none|+-|-+, showFieldLines?, fieldLines?, leadLen?, label?",
    note: "Parallel metal plates with optional +/- polarity, internal E-field lines, and center leads",
  },
  addCoil: {
    args: "(x1,y1,x2,y2 | from,to | x,y,length?,deg?), turns?, radius?, leadLen?, core?:none|iron, currentArrow?:none|up|down, label?",
    note: "Solenoid/coil windings with optional iron core and current direction arrow. Alias addSolenoid",
  },
  addSolenoid: {
    args: "same as addCoil",
    note: "Alias of addCoil",
  },
  addEye: {
    args: "x, y, deg?, scale?, label?",
    note: "HKDSE side-profile observer eye icon pointing along deg (0=right, 180=left)",
  },
  addSpectrumStrip: {
    args: "x, y, width?, height?, mode?:emission|absorption|fringes, lines:[pos|{pos,width?,style?,label?}], label?, leftLabel?, rightLabel?, arrowLabel?",
    note: "Optical emission/absorption line spectrum or double-slit/grating interference fringe strip. Alias addFringes",
  },
  addFringes: {
    args: "same as addSpectrumStrip",
    note: "Alias of addSpectrumStrip",
  },
  addWavefront: {
    args: "mode?:plane|circular, (plane: x,y,width?,count?,spacing?,deg?,style?,showArrow?) | (circular: sources:[{x,y,label?}]|x,y, wavelength?, count?, alternateCrestTrough?, startDeg?, endDeg?, showLegend?), label?",
    note: "2D plane parallel wavefronts or 1/2-source concentric circular ripple-tank wavefront interference (solid crests + dashed troughs). Alias addWavefronts",
  },
  addWavefronts: {
    args: "same as addWavefront",
    note: "Alias of addWavefront",
  },
  addParticleWave: {
    args: "x, y, width?, count?, wavelength?, amplitude?, phaseDeg?, showEquilibrium?, showGrid?, rowGap?, labels?, dirArrow?:right|left, label?",
    note: "1D longitudinal wave particle-position strip showing equilibrium vs displaced compressions & rarefactions. Alias addLongitudinalWave",
  },
  addLongitudinalWave: {
    args: "same as addParticleWave",
    note: "Alias of addParticleWave",
  },
  addAcoustic: {
    args: "device?:loudspeaker|microphone|vibrator, x, y, deg?, scale?, label?",
    note: "Acoustic/wave lab transducer symbol. Aliases: addLoudspeaker, addMicrophone, addVibrator",
  },
  addLoudspeaker: {
    args: "x, y, deg?, scale?, label?",
    note: "Alias of addAcoustic(device:'loudspeaker')",
  },
  addMicrophone: {
    args: "x, y, deg?, scale?, label?",
    note: "Alias of addAcoustic(device:'microphone')",
  },
  addVibrator: {
    args: "x, y, deg?, scale?, label?",
    note: "Alias of addAcoustic(device:'vibrator')",
  },
  addMagnet: {
    args: "x, y, style?:bar|pole|compass, width?, height?, deg?, pole?:N|S, reverse?, shadeNorth?, label?",
    note: "Bar magnet (N|S), single magnet pole block, or plotting compass needle. Alias addBarMagnet",
  },
  addBarMagnet: {
    args: "same as addMagnet",
    note: "Alias of addMagnet",
  },
  addRotationArrow: {
    args: "x, y, r?, startDeg?, sweepDeg?, dir?:cw|ccw, tilt3d?:0..0.85, deg?, style?, label?",
    note: "Curved CW/CCW rotation arc arrow (set tilt3d e.g. 0.55 for 3D perspective wrap-around axis arrow)",
  },
  addParticle: {
    args: "x, y, r?, symbol?:+|-|in|out|neutral|dot, label?, labelSide?",
    note: "Standalone circled point charge (⊕/⊖) or current-carrying wire cross-section (⊗/⊙). Aliases: addCharge, addWireCross",
  },
  addCharge: {
    args: "same as addParticle",
    note: "Alias of addParticle",
  },
  addWireCross: {
    args: "same as addParticle",
    note: "Alias of addParticle",
  },
  addEnergyLevels: {
    args: "x, y, width?, height?, levels:[{n?,energy?,energyText?,label?,yFrac?,style?}], transitions?:[{from,to,label?,xFrac?,style?}], showAxis?, axisLabel?, label?",
    note: "Atomic energy level diagram with energy-scaled horizontal bars and vertical absorption/emission transition arrows",
  },
  addCRO: {
    args: "x, y, width?, height?, cols?, rows?, rounded?, trace?:{kind:'sine'|'harmonic'|'spikes'|'points', amplitude?, cycles?, phaseDeg?, harmonics?, spikes?, points?}, label?, xLabel?, yLabel?",
    note: "CRO oscilloscope screen or ultrasound A-scan echo-spike display with graticule grid. rounded:true draws rounded bezel corners. Alias addOscilloscope",
  },
  addOscilloscope: {
    args: "same as addCRO",
    note: "Alias of addCRO",
  },
  addPivot: {
    args: "x, y, style?:fulcrum|hinge, size?, deg?, showBase?, label?",
    note: "Mechanical fulcrum triangle (under a lever/beam) or wall pin hinge. Aliases: addFulcrum, addHinge",
  },
  addFulcrum: { args: "same as addPivot", note: "Alias of addPivot(style:'fulcrum')" },
  addHinge: { args: "same as addPivot", note: "Alias of addPivot(style:'hinge')" },
  addSpringBalance: {
    args: "(x1,y1,x2,y2 | from,to | x,y,length?,deg?), reading?:0..1, width?, label?, labelSide?",
    note: "Spring balance (Newton meter) with hanging ring, graduated scale, pointer bar & hook. Alias addNewtonMeter",
  },
  addNewtonMeter: { args: "same as addSpringBalance", note: "Alias of addSpringBalance" },
  addRuler: {
    args: "(x1,y1,x2,y2 | from,to | x,y,length?,deg?), width?, ticks?, minorTicks?, startVal?, step?, unit?, showNumbers?, label?",
    note: "Graduated metre rule / linear scale bar",
  },
  addRetortStand: {
    args: "x, y, height?, baseWidth?, clampY?:0..1, clampLen?, clampSide?:right|left, showClamp?, label?",
    note: "Lab retort stand with heavy base, vertical rod, bosshead and clamp jaws",
  },
  addHollowArrow: {
    args: "(x1,y1,x2,y2 | from,to | x,y,length?,deg?), shaftWidth?, headWidth?, headLen?, fill?:paper|gray|ink, label?, labelSide?",
    note: "Block outline arrow for motion, light beam, heat flow, or radiation direction",
  },
  addThermometer: {
    args: "x, y, length?, deg?, bulbR?, stemWidth?, level?:0..1, ticks?, bent?, label?",
    note: "Liquid-in-glass thermometer (straight or bent:true 90° soil thermometer)",
  },
  addBeaker: {
    args: "x, y, width?, height?, liquidLevel?:0..1, liquidFill?:water|gray|none, spout?, liquidLabel?, label?",
    note: "Open glass beaker with pouring lip, liquid meniscus and staggered water ripples",
  },
  addPistonCylinder: {
    args: "x, y, width?, height?, deg?, pistonPos?:0.15..0.85, showRod?, gasLabel?, label?",
    note: "Trapped-gas piston cylinder / syringe with hatched piston head & rod. Alias addSyringe",
  },
  addSyringe: { args: "same as addPistonCylinder", note: "Alias of addPistonCylinder" },
  addSerpentineCoil: {
    args: "x, y, width?, height?, loops?, deg?, leads?, label?",
    note: "Serpentine immersion heater or cooling condenser coil",
  },
  addEyeCrossSection: {
    args: "x, y, r?, deg?, showLens?, showAxis?, showRetina?, label?",
    note: "Medical Physics eyeball cross-section (cornea, iris, biconvex lens, optic axis, retina, optic nerve)",
  },
  addUltrasoundProbe: {
    args: "x, y, deg?, scale?, showGel?, layerWidth?, layers?:[{thickness,label?,shaded?}], label?",
    note: "Medical Physics ultrasound transducer probe with coupling gel and stacked tissue layers",
  },
  addCelestial: {
    args: "x, y, body?:sun|star|planet, r?, rays?, label?",
    note: "Astronomy sun (corona rays), 5-point star, or ringed planet icon. Aliases: addSun, addStar",
  },
  addSun: { args: "same as addCelestial", note: "Alias of addCelestial(body:'sun')" },
  addStar: { args: "same as addCelestial", note: "Alias of addCelestial(body:'star')" },
  addSolenoid3D: {
    args: "x, y, length?, coreRadius?, coreExtend?, coreFill?, orientation?:horizontal|vertical, style?:default|bobbin, turns?, wireStyle?:solid|thick|dashed, flanges?, flangeRadius?, flangeThickness?, plugTerminals?, metalRing?, ringFill?, ringHeight?, ringRadius?, terminals?:[{x,y}|'top-right'|'bottom'|...], currentArrow?, label?",
    note: "3D cylindrical soft-iron solenoid with occluded front/back helical windings, optional bobbin flanges, densely wound 'bobbin' spool style with banana-plug terminals & concentric 3D metal ring",
  },
  addCommutator3D: {
    args: "x, y, mode?:split|slip, radius?, depth?, angle?, showAxis?, showBrushes?, brushLabels?:[left,right], showLeads?, label?",
    note: "3D isometric motor/generator shaft assembly: double-walled split-ring commutator (~35° split gaps) or axially separated twin slip rings with shaded carbon brushes",
  },
  addLens3D: {
    args: "x, y, shape?:biconvex|biconcave|cylindrical-concave|cylindrical-convex, width?, height?, thickness?, tiltDeg?, glassFill?, rimFill?, holder?, label?",
    note: "3D isometric glass lens with curved glass rim thickness walls, opaque white glassFill (blocks background bleed-through) & optional wooden slotted holder with clamping jaws",
  },
  addUltrasoundSetup: {
    args: "x, y, deg?, scale?, showGel?, showCable?, layerWidth?, layers?:[{label?,thickness,texture?:skin|fat|muscle|liver|bone|soft,fill?}], interfaceIndex?, interfaceLabel?, label?",
    note: "Clinical 3D cylindrical ultrasound transducer with Bézier curved cable, coupling gel meniscus, anatomically textured tissue stack & crisp highlighted interface boundary",
  },
  addAScanPlot: {
    args: "x, y, width?, height?, xMax?, xStep?, xTicks?, xLabel?, yLabel?, bipolar?, showGrid?, showBox?, pulses:[{t,amp,label?,rings?,width?}], label?",
    note: "Clinical ultrasound A-scan waveform plotter with clean time/distance axis, baseline & realistic sharp needle-like ringing echo pulses",
  },
  addLabStand3D: {
    args: "x, y, height?, baseWidth?, baseDepth?, baseThickness?, rodRadius?, clampSide?:right|left, showClamp?, clampType?:clamp|ring, clampY?, clampLen?, ringRadius?, part?:full|back|front, occludeY?:[y1,y2], label?",
    note: "3D isometric retort stand with shaded base, cylindrical rod, bosshead/clamp/ring & front/back or occludeY rod occlusion for realistic Z-order around coils/rings/funnels",
  },
  addMeter3D: {
    args: "x, y, width?, height?, depth?, style?:meter|psu, showKnob?, terminalSide?:bottom|left, title?, dialLabel?, needleDeg?, showScale?, scaleLabels?, terminals?:['+','−'], label?",
    note: "3D benchtop analog meter / d.c. power supply housing with scale arc, ticks, needle, optional rotary control knob (showKnob) & bottom or left-stacked binding posts (style:'psu' presets PSU layout)",
  },
  addKnifeSwitch: {
    args: "x, y, width?, baseHeight?, closed?, openDeg?, flipX?, label?, labelSide?:top|bottom, scale?",
    note: "3D benchtop laboratory knife switch with shaded insulating base, hinge & contact jaw posts, pivoting conductive blade with insulated handle tip & optional label",
  },
  addHumanSilhouette: {
    args: "x, y, height?, pose?:front|side, facing?:right|left, fill?, scale?, label?",
    note: "Standing human silhouette anchored bottom-center at feet (x, y); front-view or side-profile (facing right/left) for elevator, mirror, optics & acoustics figures",
  },
  addAnalogClock: {
    args: "x, y, radius?, hour?, minute?, second?, showSecondHand?, showNumerals?, showMinuteDots?, bezelWidth?, bezelFill?, mode?:clock|stopwatch, marker?:{hand?,t?,size?,fill?,label?}, scale?, label?",
    note: "Publication-grade analog wall clock or stopwatch (top crown + 0–60 dial) with shaded bezel, 60 minute dots/ticks, numerals, distinct hands & optional hand-attached marker (e.g. plasticine lump)",
  },
  addStamp: {
    args: "name, x, y, scale?, deg?, flipX?, style?:solid|dashed, fill?, zIndex?, weight?, label?, labelSide?",
    note: "Curated HKDSE technical vector stamp library (16 crisp Bezier icons: eyeSide, loudspeaker, microphone, car, trolley, shoppingTrolley, drone, house, solarPanel, windTurbine, pylon, cloud, lightning, sun, bunsenBurner, ferry)",
  },
  addIsoBox: {
    args: "x, y, width?, height?, depth?, depthDeg?, depthRatio?, hiddenEdges?, fillFront?, fillTop?, fillSide?, label?, topLabel?, sideLabel?, zIndex?",
    note: "3D shaded oblique/isometric cuboid or slab with consistent perspective and optional dashed hidden back edges",
  },
  addIsoCylinder: {
    args: "x, y, rx?, ry?, height?, orientation?:vertical|horizontal, hollow?, showHiddenBack?, gradient?, fill?, label?, zIndex?",
    note: "3D shaded cylinder or hollow drum with optional gradient shading and dashed back rim",
  },
  addIsoHelix: {
    args: "x, y, rx?, ry?, height?, turns?, winding?:cw|ccw, leadDir?:down|up, leadLength?, terminals?, currentArrow?, currentLabel?, halo?, label?, zIndex?",
    note: "Continuous 3D parametric helical coil with front/back depth sorting, white-halo over-under entry lead & current arrows",
  },
  addIsoFiberBundle: {
    args: "x, y, size?, length?, rows?, cols?, depthDeg?, depthRatio?, label?, zIndex?",
    note: "3D coherent optical fiber bundle with front grid face, extruded strand lines & dashed hidden edges",
  },
  addSpline: {
    args: "points:[[x,y],...], tension?, closed?, style?, fill?, weight?, halo?, arrowStart?, arrowEnd?, midArrow?, arrowStyle?:filled|open, label?, zIndex?",
    note: "Standalone world-space smooth Catmull-Rom curve passing through control points with optional halo, fill & arrowheads",
  },
  addPixelGrid: {
    args: "x, y, rows?, cols?, cellSize?, mode?:pixels|atoms, cells?:[[0|1,...]], gridStyle?, outerBorder?, fillColor?, dimX?, dimY?, label?, zIndex?",
    note: "Exact pixel matrix (optical resolution / display panel) or STM atomic sphere array (mode:'atoms')",
  },
  addCallout: {
    args: "target:[tx,ty]|'id.port', x, y, text, arrow?, dot?, elbow?, style?, size?, align?, halo?, zIndex?",
    note: "Exam-grade leader line annotation with optional elbow bend, arrowhead/dot & haloed label (supports port references)",
  },
  addSubfigure: {
    args: "x, y, width?, height?, frame?, style?, caption?, captionPos?:bottom|top, zIndex?",
    note: "Multi-panel subfigure frame with auto-centered caption (e.g. 'Figure 4.1(a)')",
  },
  addZoomCallout: {
    args: "src:{x,y,w,h}, dst:{x,y,w,h}, dstFrame?, style?, label?, zIndex?",
    note: "Dashed zoom selection box connected to a magnified inset panel by matching corner rays",
  },
};

/** Category grouping for MCP list_ops / agent discovery. */
export const OP_CATEGORIES = {
  geometry: [
    "addPoint",
    "addSegment",
    "addCircle",
    "addEllipse",
    "addSector",
    "addFill",
    "addShape",
    "add3DPolyhedron",
    "movePoint",
    "remove",
  ],
  constructions: [
    "addMidpoint",
    "addRatioPoint",
    "addIntersection",
    "addFoot",
    "addTangent",
    "addRadius",
    "addDiameter",
    "addChord",
    "addTriangleCenter",
    "addIncircle",
    "addCircumcircle",
    "addBearing",
    "addCompass",
  ],
  marks: [
    "addLabel",
    "addText",
    "addCaption",
    "addRightAngle",
    "addAngleArc",
    "addArc",
    "addReflex",
    "addParallelMark",
    "addParallel",
    "addEqualMark",
    "addEqual",
    "addLengthLabel",
    "addLength",
    "addMidTick",
  ],
  coord: [
    "addCoordPlot",
    "addCoordPlane",
    "addCurve",
    "addCurveTangent",
    "addPlotPoint",
    "addCurveIntersection",
    "addPlotIntersection",
    "addAreaBetweenCurves",
    "addFeasibleRegion",
  ],
  charts: [
    "addPieChart",
    "addPie",
    "addBoxWhisker",
    "addBoxPlot",
    "addBarChart",
    "addBar",
    "addCumulativeFrequency",
    "addOgive",
    "addHistogram",
    "addDotPattern",
    "addStemLeaf",
    "addStemAndLeaf",
  ],
  physics: [
    "addCircuitComponent",
    "addComponent",
    "addWire",
    "addVector",
    "addForce",
    "addSurface",
    "addGround",
    "addBlock",
    "addPulley",
    "addSpring",
    "addLens",
    "addMirror",
    "addRay",
    "addWave",
    "addSlits",
    "addGrating",
    "addFieldRegion",
    "addMagneticField",
    "addParallelPlates",
    "addCoil",
    "addSolenoid",
    "addEye",
    "addSpectrumStrip",
    "addFringes",
    "addWavefront",
    "addWavefronts",
    "addParticleWave",
    "addLongitudinalWave",
    "addAcoustic",
    "addLoudspeaker",
    "addMicrophone",
    "addVibrator",
    "addMagnet",
    "addBarMagnet",
    "addRotationArrow",
    "addParticle",
    "addCharge",
    "addWireCross",
    "addEnergyLevels",
    "addCRO",
    "addOscilloscope",
    "addPivot",
    "addFulcrum",
    "addHinge",
    "addSpringBalance",
    "addNewtonMeter",
    "addRuler",
    "addRetortStand",
    "addHollowArrow",
    "addThermometer",
    "addBeaker",
    "addPistonCylinder",
    "addSyringe",
    "addSerpentineCoil",
    "addEyeCrossSection",
    "addUltrasoundProbe",
    "addCelestial",
    "addSun",
    "addStar",
    "addSolenoid3D",
    "addCommutator3D",
    "addLens3D",
    "addUltrasoundSetup",
    "addAScanPlot",
    "addLabStand3D",
    "addMeter3D",
    "addKnifeSwitch",
    "addHumanSilhouette",
    "addAnalogClock",
    "addStamp",
    "addIsoBox",
    "addIsoCylinder",
    "addIsoHelix",
    "addIsoFiberBundle",
    "addSpline",
    "addPixelGrid",
    "addCallout",
    "addSubfigure",
    "addZoomCallout",
  ],
  meta: [
    "alignPoints",
    "distributePoints",
    "equalizeSegments",
    "insertTemplate",
    "addTemplate",
    "setView",
    "setMeta",
    "setLayers",
  ],
};
