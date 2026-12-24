#!/usr/bin/env node
/**
 * MCP server (stdio JSON-RPC) for Simple Diagram (v13.8.0+).
 *
 * Primary AI discovery path for Gemini Chatbot / Claude / Cursor / Codex:
 *   - Tools: create_diagram, apply_ops, validate_diagram, summarize_diagram,
 *            list_ops (supports category & op filters), get_guide,
 *            load_example, list_templates, run_macro, export_svg
 *   - Resources: simple-diagram://guide/overview, simple-diagram://guide/physics,
 *                simple-diagram://guide/coord, simple-diagram://schema/ops-catalog
 *
 * Replaces the legacy static ai.html workflow so agents query live schema & ops directly.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyOps,
  emptyDiagram,
  validateDiagram,
  summarizeDiagram,
  documentToSvg,
  runMacro,
  MACRO_NAMES,
  listBuiltinTemplates,
  BUILTIN_TEMPLATE_IDS,
  OP_NAMES,
  OP_CATALOG,
  OP_CATEGORIES,
  CURVE_PARAM_SPECS,
  CIRCUIT_COMPONENTS,
  PHYSICS_KINDS,
  CURRENT_FORMAT_VERSION,
  APP_VERSION,
} from "../src/diagram/index.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const EXAMPLES_DIR = join(ROOT, "examples");

const SERVER_INFO = {
  name: "simple-diagram",
  version: APP_VERSION,
};

const ZERO_REWORK_RULES = [
  "Use only ops returned by list_ops; never invent op names.",
  "World coords have +y downward (up = smaller y); recommended canvas range x≈100–600, y≈100–500.",
  "Never hand-compute midpoints, ratios, intersections, or perpendicular feet — use addMidpoint, addRatioPoint, addIntersection (+avoidPointId|pick), addFoot.",
  "addCoordPlot.curves / addCurve MUST use {type, params} — never pass expr/equation/fn and never place m/c/a/b at top level.",
  "Use addLabel with omitted ox/oy for automatic outward placement, or check validation.warnings for label-overlap-segment / label-overlap-label.",
  "For HKDSE Physics figures (circuits, mechanics, optics/waves, EM), use the dedicated physics ops (list_ops category:'physics' or get_guide topic:'physics').",
  "Use role:'solution' (or solution:true) for red solution overlays; explicit color wins.",
];

function listExamples() {
  try {
    return readdirSync(EXAMPLES_DIR)
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(/\.json$/, ""))
      .sort();
  } catch {
    return [];
  }
}

function loadExample(name) {
  const safe = String(name || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safe) throw new Error("example name required");
  const path = join(EXAMPLES_DIR, `${safe}.json`);
  return JSON.parse(readFileSync(path, "utf8"));
}

function buildGuideText(topic) {
  const key = String(topic || "overview").trim().toLowerCase();
  if (key === "physics") {
    return [
      `# Simple Diagram Physics Guide (v${APP_VERSION})`,
      "HKDSE print style: thin black ink on white paper, STIX italic math labels, IEC circuit symbols.",
      "",
      "## 1. Circuits (IEC / HKDSE standard — 21 components)",
      `- addCircuitComponent (alias addComponent): component ∈ {${[...CIRCUIT_COMPONENTS].join(", ")}}`,
      "  - Two-terminal: (x1,y1,x2,y2) or (from,to) point ids or (x,y,length,deg). Leads are drawn automatically.",
      "  - Single-terminal (ground, terminal, junction): (x,y) or at.",
      "  - Resistor = IEC hollow rectangle; varResistor = 2-terminal diagonal arrow; rheostat (potentiometer) = 3-terminal perpendicular sliding wiper (wiperPos, wiperSide, wiperLead, wiperLabel); thermistor = IEC hockey-stick; transformer = primary + || iron core + secondary (centerTap, dualSecondary, primaryTurns, secondaryTurns); photocell = circular tube + curved cathode + anode; switch supports ways:1|2|3, position, contacts, ganged:true; ammeter/voltmeter/galvanometer support meterLabel (e.g. 'μA') and polarity:true.",
      "  - Bulb defaults to filament loop (bulbStyle:'cross' for ×); acStyle:'circle'|'terminals'.",
      "- addWire: orthogonal/polyline wire via points:[[x,y],...] or (x1,y1,x2,y2, route:'hv'|'vh'|'direct'). Supports startDot/endDot/dots and currentArrow.",
      "",
      "## 2. Mechanics & Free-Body Diagrams",
      "- addVector (alias addForce): (x1,y1,x2,y2) or (x,y,length,deg) [0=east, -90=up, 90=down]. headStyle: filled|open|double; labelPos: tip|mid|side|start.",
      "- addSurface (alias addGround): solid line + 45° diagonal hatch ticks on hatchSide: below|above|left|right.",
      "- addBlock: (x,y,w,h,deg, anchor:'bottom'|'center', label, wheels?, style?). Use anchor:'bottom' & deg:-30 to seat cleanly on a 30° incline.",
      "- addPulley: (x,y,r, mountDeg?, mountLen?).",
      "- addSpring: (x1,y1,x2,y2, coils?, amplitude?, lead?, label?).",
      "- addRotationArrow: curved CW/CCW arc arrow (x,y,r,startDeg,sweepDeg,dir:'cw'|'ccw', tilt3d:0..0.85 for 3D wrap around axis, label?).",
      "- Straight double-headed dimension arrows (|<--- 1.5 m --->|): use addSegment(hidden endpoints or existing) + addLengthLabel(style:'dim', orient:'horizontal'|'tilt', side:'above'|'below').",
      "",
      "## 3. Optics & Waves",
      "- addLens (alias addMirror): lensType convex|concave|unknown|biconvex|biconcave|planeMirror|convexMirror|concaveMirror, x, y, height, showAxis?, axisLen?, focalLength?, focalLabels?:['F',\"F'\"], axisLabel?, object?:{u,h,label?}, image?:{v,h,virtual?,label?}.",
      "- addRay: points:[[x,y],...] or (x1,y1,x2,y2), mid-segment arrowheads. Supports curved:true (smooth spline w/ mid-arrowhead for projectiles, Rutherford scattering, E/B deflection, field lines) and wavy:true (wavy photon arrow ~~~>).",
      "- addWave: (x,y,length,amplitude,cycles, mode:'traveling'|'standing', showAxis?, showEnvelope?, showDirection?).",
      "- addWavefront (alias addWavefronts): mode:'plane' (parallel lines + propagation arrow) or mode:'circular' (1 or 2 ripple-tank sources with solid crests + dashed troughs + optional legend).",
      "- addParticleWave (alias addLongitudinalWave): 1D longitudinal wave strip with equilibrium vs displaced labeled dots (compressions/rarefactions).",
      "- addSlits (alias addGrating): single|double|grating barrier.",
      "- addSpectrumStrip (alias addFringes): emission|absorption|fringes strip with positioned vertical spectral lines and arrowLabel.",
      "- addEye: stylized HKDSE side-profile observer eye icon (x,y,deg,scale,label).",
      "- addAcoustic / addLoudspeaker / addMicrophone / addVibrator: acoustic & wave lab transducers.",
      "",
      "## 4. Electromagnetism, Atomic & Oscilloscope",
      "- addFieldRegion (alias addMagneticField): (x,y,w,h, fieldType:'into'|'out'|'uniform', rows?, cols?, spacing?, outStyle?:'dot'|'circled', deg?, border?, label?).",
      "- addParallelPlates: (x,y,length,gap,deg?, polarity?:'none'|'+-'|'-+', showFieldLines?, fieldLines?, leadLen?, label?).",
      "- addCoil (alias addSolenoid): (x1,y1,x2,y2, turns?, radius?, leadLen?, core?:'none'|'iron', currentArrow?:'none'|'up'|'down', label?).",
      "- addMagnet (alias addBarMagnet): style:'bar' (N|S), 'pole' (single N/S block), or 'compass' (plotting compass needle).",
      "- addParticle (aliases addCharge, addWireCross): standalone circled '+'/'-' (point charges) or 'in' (⊗) / 'out' (⊙) (wire cross-sections).",
      "- addEnergyLevels: atomic energy levels (levels:[{n,energy,energyText?}], transitions:[{from,to,label?}], showAxis?).",
      "- addCRO (alias addOscilloscope): graticule screen + trace:{kind:'sine'|'harmonic'|'spikes'|'points'}, rounded?:true (for CRO waveforms & ultrasound A-scans).",
      "",
      "## 5. P1 Lab Apparatus, Thermal, Medical Physics & Astronomy",
      "- addPivot (aliases addFulcrum, addHinge): mechanical fulcrum triangle or wall pin hinge.",
      "- addSpringBalance (alias addNewtonMeter): graduated Newton meter with pointer (reading:0..1) & hook.",
      "- addRuler: graduated metre rule (ticks, minorTicks, startVal, step, unit).",
      "- addRetortStand: heavy base + rod + bosshead + clamp jaws (clampY, clampLen, clampSide).",
      "- addHollowArrow: block outline arrow for motion, beam, or heat flow (fill:'paper'|'gray'|'ink').",
      "- addThermometer: bulb + stem + liquid thread (level:0..1, bent:true for 90° soil thermometer).",
      "- addBeaker: glass beaker with pouring lip & liquid meniscus/water ripples (liquidLevel, liquidFill:'water'|'gray'|'none').",
      "- addPistonCylinder (alias addSyringe): trapped gas cylinder + hatched piston head + rod (pistonPos, gasLabel).",
      "- addSerpentineCoil: immersion heater / cooling condenser serpentine tube.",
      "- addEyeCrossSection: Medical Physics eyeball cross-section (cornea, iris, biconvex lens, optic axis, retina, optic nerve).",
      "- addUltrasoundProbe: Medical Physics transducer probe + coupling gel + stacked tissue layers:[{thickness,label?,shaded?}].",
      "- addCelestial (aliases addSun, addStar): Astronomy sun (corona rays), star, or ringed planet.",
      "",
      "## 6. Tier-2 3D Apparatus & Clinical Medical Primitives (v13.7.0–v13.8.0)",
      "- addSolenoid3D: 3D cylindrical soft-iron solenoid with occluded helical windings, optional bobbin flanges, densely wound style:'bobbin' with plugTerminals & concentric 3D metalRing.",
      "- addCommutator3D: 3D isometric motor/generator split-ring commutator (~35° split gaps) or twin slip rings with shaded carbon brushes.",
      "- addLens3D: 3D isometric glass lens (biconvex/biconcave/cylindrical) with opaque white face, curved glass rim & optional slotted wooden holder.",
      "- addUltrasoundSetup: 3D cylindrical ultrasound transducer with Bézier curved cable, gel meniscus, textured tissue stack (skin/fat/muscle/liver/bone/soft) & highlighted interfaceIndex.",
      "- addAScanPlot: clinical ultrasound A-scan waveform plotter with clean axes, baseline & sharp needle-like ringing echo pulses.",
      "- addLabStand3D: 3D isometric retort stand with shaded base, cylindrical rod, bosshead/clamp/ring & part:'full'|'back'|'front' or occludeY:[y1,y2] Z-order occlusion.",
      "- addMeter3D: 3D benchtop analog meter / d.c. power supply housing with scale arc, ticks, pointer needle, optional rotary knob (showKnob), terminalSide:'bottom'|'left' & style:'psu' preset.",
      "- addKnifeSwitch: 3D benchtop laboratory knife switch (closed/openDeg, flipX, shaded base, hinge/jaw binding posts, insulated handle).",
      "- addHumanSilhouette: standing human silhouette anchored bottom-center at feet (pose:'front'|'side', facing:'right'|'left').",
      "- addAnalogClock: publication-grade analog wall clock or stopwatch (mode:'clock'|'stopwatch', bezel, 60 minute dots, numerals, hands & optional hand marker).",
      "",
      "## 7. Multi-Pattern Material Fills & Physics Graphs",
      "- addFill pattern supports: solid, hatch (45° /), hatch-rev (-45° \\), crosshatch, vertical, stipple (dots for soil/glass-wool/fat/steam), water (staggered horizontal liquid dashes).",
      "- Straight double-headed dimension arrows (|<--- 1.5 m --->|): addLengthLabel now accepts standalone (a,b) point IDs or (x1,y1,x2,y2) directly (no dummy segment needed)!",
      "- Physics graphs (v-t/F-t/a-t polylines, Planck blackbody/equal-loudness splines, millimeter graph paper, H-R log/reversed diagrams, A-Z nuclear decay charts): see get_guide('coord').",
      "",
      "## Interop",
      "Physics ops work seamlessly alongside Math ops and support role:'solution', color, solutionStep, and remove(type:'physics').",
    ].join("\n");
  }
  if (key === "coord") {
    const lines = [
      `# Simple Diagram Coordinate Plots & Curves (v${APP_VERSION})`,
      "Math y points UP; world y points DOWN (x = ox + u·xUnitPx, y = oy − v·yUnitPx).",
      "",
      "## Strict Curve Contract (addCoordPlot.curves[] and addCurve)",
      "NEVER pass expr/equation/fn/formula and NEVER put m/c/a/b at top level. Always use {type, params}:",
    ];
    for (const [t, spec] of Object.entries(CURVE_PARAM_SPECS)) {
      if (t === "log10" || t === "none") continue;
      lines.push(`- ${t}: params [${spec.keys.join(", ")}] — e.g. ${spec.example}`);
    }
    lines.push(
      "",
      "## Physics & HKDSE Math Core / M1 / M2 Graph Options on addCoordPlot",
      "- Curve styles: solid | dashed | dotted | dashdot. Curve endpoints: endpoints:['open'|'closed'|'none', 'open'|'closed'|'none'].",
      "- Extended curve types: cubic{a,b,c,d}, poly{coeffs:[c0,c1,...]}, reciprocal{a,h,k,p}, normal{mu,sigma,A?} (M1 bell curve), power{a,p,h,k}, sqrt{a,b,h,k}, abs{a,h,k}, shifted exp{a,b,k,h,d} / log{a,base,c,h,k} / ln{a,c,h,k}, plus polyline{points} & spline{points,tension?}.",
      "- Millimeter graph paper & boxed plots: showGrid:true, minorGrid:5, gridContrast:'exam' (crisp HKDSE exam graph-paper contrast: major #707070 0.9px, minor #BDBDBD 0.55px), showFrame:true, showArrows:false, axisBreak:{x:true,y:true}. For optical ray-diagram graph sheets: showAxes:false, showGrid:true, minorGrid:5, scaleBar:'1 cm representing 10 cm'.",
      "- Axis typography & placement: axisLabelYPos:'auto'|'top'|'side' (rotated -90° for SI titles like 'Speed / m s^{-1}'), axisLabelXPos:'below'|'right'|'bottom', angleAxisOn:true (automatic π/2, π, 3π/2, 2π or degree ticks).",
      "- Log / Reversed / Non-Zero-Origin axes (H-R diagrams, equal-loudness audiograms, A-Z nuclear decay charts): xScale:'log', yScale:'log', xReverse:true, yReverse:true, plotW, plotH.",
      "- Scatter data markers: markers:[{x,y,style:'x'|'+'|'dot'|'open'|'star',label?}].",
      "- Vertical shaded band: vBands:[{from,to,color?,opacity?,label?}] (e.g. visible light band on blackbody spectrum).",
      "",
      "## Related Ops",
      "- addPlotPoint: (u,v or mathX,mathY, projectX?, projectY?, xTickLabel?, yTickLabel?, label?)",
      "- addCurveTangent: (plotId?, curve|curveId, u|x, halfSpan?, domain?, normal?, showPoint?, style?, label?)",
      "- addFeasibleRegion (or addCoordPlot.feasibleRegion / addFill.inequalities): linear inequality strings like 'y <= 2x + 1' or 'x/2 + y/3 <= 1'",
      "- addCurveIntersection (alias addPlotIntersection): curve1, curve2 (supports all function curves + circle×line/circle), ids|id|id2, pick|nearU",
      "- addAreaBetweenCurves (or addFill kind:'betweenCurves'): curve1, curve2?, domain?, pattern:'hatch'|'solid', label?"
    );
    return lines.join("\n");
  }
  if (key === "rules") {
    return [
      `# Simple Diagram Zero-Rework Rules (v${APP_VERSION})`,
      ...ZERO_REWORK_RULES.map((r, i) => `${i + 1}. ${r}`),
      "",
      "## Validation Warnings",
      "validate_diagram returns { ok, errors, warnings }:",
      "- label-overlap-segment: a point label intersects an incident or nearby segment (interior multi-line junctions flagged with degree).",
      "- label-overlap-label / label-overlap-text: overlapping text boxes.",
      "Adjust ox/oy (or offsetDist) whenever overlap warnings appear.",
    ].join("\n");
  }
  if (key === "charts") {
    return [
      `# Simple Diagram Statistical Charts (v${APP_VERSION})`,
      ...OP_CATEGORIES.charts.map((name) => `- ${name}(${OP_CATALOG[name]?.args || ""}): ${OP_CATALOG[name]?.note || ""}`),
    ].join("\n");
  }
  if (key === "geometry") {
    return [
      `# Simple Diagram Geometry & Constructions (v${APP_VERSION})`,
      "## Base Geometry",
      ...OP_CATEGORIES.geometry.map((name) => `- ${name}(${OP_CATALOG[name]?.args || ""})${OP_CATALOG[name]?.note ? ": " + OP_CATALOG[name].note : ""}`),
      "",
      "## Constructions",
      ...OP_CATEGORIES.constructions.map((name) => `- ${name}(${OP_CATALOG[name]?.args || ""})${OP_CATALOG[name]?.note ? ": " + OP_CATALOG[name].note : ""}`),
      "",
      "## Marks & Labels",
      ...OP_CATEGORIES.marks.map((name) => `- ${name}(${OP_CATALOG[name]?.args || ""})${OP_CATALOG[name]?.note ? ": " + OP_CATALOG[name].note : ""}`),
    ].join("\n");
  }
  // overview (default)
  const catSummary = Object.entries(OP_CATEGORIES)
    .map(([cat, names]) => `- **${cat}** (${names.length}): ${names.join(", ")}`)
    .join("\n");
  return [
    `# Simple Diagram MCP Overview (v${APP_VERSION} · formatVersion ${CURRENT_FORMAT_VERSION})`,
    `Total ops: ${OP_NAMES.length}. Build figures via JSON ops → apply_ops (with validate:true) → export_svg.`,
    "",
    "## Op Categories (use list_ops with category or get_guide with topic for details)",
    catSummary,
    "",
    "## Core Rules",
    ...ZERO_REWORK_RULES.map((r, i) => `${i + 1}. ${r}`),
    "",
    "## Recommended Workflow",
    "1. Call list_ops(category) or get_guide(topic) if unsure about an op's parameters.",
    "2. Batch all ops in one apply_ops call (validate=true, summarize=true).",
    "3. Check validation.ok AND validation.warnings (fix any label-overlap-* warnings).",
    "4. Call export_svg to render print-grade SVG.",
  ].join("\n");
}

const RESOURCES = [
  {
    uri: "simple-diagram://guide/overview",
    name: "Simple Diagram Overview & Ops Index",
    description: "Complete op categories, workflow, and zero-rework rules.",
    mimeType: "text/markdown",
  },
  {
    uri: "simple-diagram://guide/physics",
    name: "HKDSE Physics Ops Guide",
    description: "Circuits (IEC), mechanics/FBD, optics/waves, and electromagnetism ops.",
    mimeType: "text/markdown",
  },
  {
    uri: "simple-diagram://guide/coord",
    name: "Coordinate Plots & Curves Guide",
    description: "Strict curve type/params schema, plot points, feasible regions, intersections.",
    mimeType: "text/markdown",
  },
  {
    uri: "simple-diagram://guide/rules",
    name: "Zero-Rework Rules & Validation Warnings",
    description: "Best practices and geometric label-overlap warning checks.",
    mimeType: "text/markdown",
  },
  {
    uri: "simple-diagram://schema/ops-catalog",
    name: "Machine-Readable Ops Catalog (JSON)",
    description: "Full JSON catalog of ops, categories, curve param specs, circuit components, and physics kinds.",
    mimeType: "application/json",
  },
];

function readResource(uri) {
  if (uri === "simple-diagram://guide/overview") {
    return { uri, mimeType: "text/markdown", text: buildGuideText("overview") };
  }
  if (uri === "simple-diagram://guide/physics") {
    return { uri, mimeType: "text/markdown", text: buildGuideText("physics") };
  }
  if (uri === "simple-diagram://guide/coord") {
    return { uri, mimeType: "text/markdown", text: buildGuideText("coord") };
  }
  if (uri === "simple-diagram://guide/rules") {
    return { uri, mimeType: "text/markdown", text: buildGuideText("rules") };
  }
  if (uri === "simple-diagram://schema/ops-catalog") {
    return {
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          formatVersion: CURRENT_FORMAT_VERSION,
          appVersion: APP_VERSION,
          opCount: OP_NAMES.length,
          categories: OP_CATEGORIES,
          catalog: OP_CATALOG,
          curveParamSpecs: CURVE_PARAM_SPECS,
          circuitComponents: [...CIRCUIT_COMPONENTS],
          physicsKinds: [...PHYSICS_KINDS],
          rules: ZERO_REWORK_RULES,
        },
        null,
        2
      ),
    };
  }
  return null;
}

const TOOLS = [
  {
    name: "create_diagram",
    description:
      "Create an empty Simple Diagram JSON (formatVersion 1). " +
      "Prefer calling list_ops or get_guide first if unsure of parameters, then batch ops in apply_ops.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Document name (e.g. physics-q23.json)" },
        view: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
            scale: { type: "number" },
          },
        },
        gridMode: { type: "string", enum: ["square", "triangle"] },
        gridSnap: { type: "boolean" },
      },
    },
  },
  {
    name: "apply_ops",
    description:
      "Apply diagram ops to a document (or empty doc if omitted). Batch many ops in one call. " +
      "Returns { doc, validation?, summary? }. validation.warnings flags label-overlap-segment / label-overlap-label. " +
      "Supports Math geometry, coord plots (strict type+params), stat charts, and HKDSE Physics (circuits, mechanics, optics/waves, EM). " +
      "Call list_ops or get_guide for detailed parameter specs. Known ops (" +
      OP_NAMES.length +
      "): " +
      OP_NAMES.join(", "),
    inputSchema: {
      type: "object",
      properties: {
        doc: { type: "object", description: "Existing diagram JSON (optional)" },
        ops: {
          type: "array",
          description: 'Op objects with "op" field, e.g. {"op":"addPoint","id":"A","x":0,"y":0}',
          items: { type: "object" },
        },
        validate: { type: "boolean", description: "Validate after apply (default true)" },
        strictWarnings: {
          type: "boolean",
          description: "If true, treat validation.warnings (e.g. label overlaps) as isError=true",
        },
        summarize: { type: "boolean", description: "Include compact summary (default true)" },
        returnDoc: { type: "boolean", description: "Include full doc in response (default true)" },
        includeDoc: { type: "boolean", description: "Alias of returnDoc (set false with exportSvg:true to save tokens)" },
        exportSvg: { type: "boolean", description: "Also render and return print-grade SVG in the same response (default false)" },
        svgOptions: { type: "object", description: "Optional documentToSvg options when exportSvg:true (scale, pad, autoScaleText, hidePoints, normalizeStroke)" },
      },
      required: ["ops"],
    },
  },
  {
    name: "validate_diagram",
    description:
      "Validate a Simple Diagram JSON document. Returns { ok, errors, warnings }. " +
      "warnings include geometric layout checks (label-overlap-segment, label-overlap-label, label-overlap-text).",
    inputSchema: {
      type: "object",
      properties: {
        doc: { type: "object", description: "Diagram JSON" },
      },
      required: ["doc"],
    },
  },
  {
    name: "summarize_diagram",
    description:
      "Compact counts + ids for a diagram (points, segments, fills, physics, etc.) without resending full geometry.",
    inputSchema: {
      type: "object",
      properties: {
        doc: { type: "object", description: "Diagram JSON" },
      },
      required: ["doc"],
    },
  },
  {
    name: "list_ops",
    description:
      "Inspect live supported ops, arguments, defaults, curve param specs, circuit component types, and physics kinds. " +
      "Filter by category (geometry|constructions|marks|coord|charts|physics|meta|all) or look up a single op by name.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["all", "geometry", "constructions", "marks", "coord", "charts", "physics", "meta"],
          description: "Optional category filter (default 'all')",
        },
        op: {
          type: "string",
          description: "Optional specific op name to inspect in detail",
        },
      },
    },
  },
  {
    name: "get_guide",
    description:
      "Get concise, live AI drawing guide for Simple Diagram (replaces legacy ai.html). " +
      "Topics: overview, physics, coord, geometry, charts, rules.",
    inputSchema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: ["overview", "physics", "coord", "geometry", "charts", "rules"],
          description: "Guide topic (default 'overview')",
        },
      },
    },
  },
  {
    name: "load_example",
    description:
      "Load a bundled example diagram or ops file by basename (no .json). " +
      "Available: " +
      listExamples().join(", "),
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Example basename, e.g. cube-sketch or ops-circle-tangent",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "list_templates",
    description:
      "List built-in geometry templates. Pass includeAll=true for plane/solid ids (insert with insertTemplate).",
    inputSchema: {
      type: "object",
      properties: {
        includeAll: { type: "boolean", description: "Include ui:false plane/solid ids" },
      },
    },
  },
  {
    name: "run_macro",
    description:
      "Run a high-level draw macro (returns ops + applied doc + validation + summary). Macros: " +
      MACRO_NAMES.join(", "),
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Macro name, e.g. drawFrustum" },
        params: { type: "object", description: "Macro parameters" },
        doc: { type: "object", description: "Optional base document to apply onto" },
      },
      required: ["name"],
    },
  },
  {
    name: "export_svg",
    description:
      "Render a diagram document (Math and/or Physics) to print-grade SVG markup (white paper / black ink).",
    inputSchema: {
      type: "object",
      properties: {
        doc: { type: "object", description: "Diagram JSON" },
        scale: { type: "number", description: "Export geometry scale (default 2)" },
        pad: { type: "number", description: "Outer viewBox padding in world px (default 24, or 16 for coordPlots)" },
        autoScaleText: { type: "boolean", description: "Scale text up for very large-span figures (>420px)" },
        hidePoints: { type: "boolean", description: "Hide default point dots (keeps marker:'x'|'foot' and showDot:true)" },
        normalizeStroke: { type: "boolean", description: "Normalize stroke width to paper ink budget (default false)" },
        frameWidthMm: { type: "number", description: "Target embed width in mm when normalizeStroke:true (default 54)" },
        frameHeightMm: { type: "number", description: "Target embed height in mm when normalizeStroke:true (default 40)" },
        minStrokeMm: { type: "number", description: "Minimum stroke thickness in mm when normalizeStroke:true (default 0.4)" },
        labelPt: { type: "number", description: "Baseline letter size in pt when normalizeStroke:true (default 8)" },
      },
      required: ["doc"],
    },
  },
];

function toolResult(obj, isError = false) {
  return {
    content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }],
    isError: !!isError,
  };
}

export function callTool(name, args) {
  args = args || {};
  switch (name) {
    case "create_diagram": {
      const overrides = {};
      if (args.name) overrides.name = args.name;
      if (args.view) overrides.view = args.view;
      if (args.gridMode === "square" || args.gridMode === "triangle") {
        overrides.gridMode = args.gridMode;
      }
      if (args.gridSnap != null) overrides.gridSnap = !!args.gridSnap;
      return toolResult(emptyDiagram(overrides));
    }
    case "apply_ops": {
      if (!Array.isArray(args.ops)) {
        return toolResult(
          {
            error: "ops must be an array",
            hint: 'Pass ops: [{ "op": "addPoint", "id": "A", "x": 0, "y": 0 }, ...]',
          },
          true
        );
      }
      const wantValidate = args.validate !== false;
      const wantSummary = args.summarize !== false;
      const wantDoc = args.returnDoc !== false && args.includeDoc !== false;
      const wantSvg = args.exportSvg === true;
      try {
        const doc = applyOps(args.doc || null, args.ops);
        const out = {};
        if (wantDoc) out.doc = doc;
        let validation = null;
        if (wantValidate) {
          validation = validateDiagram(doc);
          out.validation = validation;
        }
        if (wantSummary) out.summary = summarizeDiagram(doc);
        if (wantSvg) out.svg = documentToSvg(doc, args.svgOptions || {});
        if (!wantDoc && !wantValidate && !wantSummary && !wantSvg) out.doc = doc;
        const invalidFail = !!(validation && !validation.ok);
        const warnFail = !!(args.strictWarnings && validation && validation.warnings?.length);
        return toolResult(out, invalidFail || warnFail);
      } catch (err) {
        const msg = err.message || String(err);
        let hint = "Call list_ops or get_guide to check exact op names and parameters.";
        const m = /ops\[(\d+)\]/.exec(msg);
        if (m) {
          const i = Number(m[1]);
          const bad = args.ops[i];
          hint += ` Failing op index ${i}: ${JSON.stringify(bad)}`;
        }
        return toolResult({ error: msg, hint }, true);
      }
    }
    case "validate_diagram": {
      if (!args.doc) return toolResult({ error: "doc required" }, true);
      return toolResult(validateDiagram(args.doc));
    }
    case "summarize_diagram": {
      if (!args.doc) return toolResult({ error: "doc required" }, true);
      return toolResult(summarizeDiagram(args.doc));
    }
    case "load_example": {
      try {
        const data = loadExample(args.name);
        const isOps =
          Array.isArray(data) ||
          (data && Array.isArray(data.ops) && !data.points);
        return toolResult({
          kind: isOps ? "ops" : "document",
          data,
          tip: isOps
            ? "Pass data (or data.ops) to apply_ops.ops"
            : "Use as apply_ops.doc or open in the editor",
        });
      } catch (err) {
        return toolResult(
          { error: err.message || String(err), available: listExamples() },
          true
        );
      }
    }
    case "list_ops": {
      if (args.op) {
        const query = String(args.op).trim();
        const exact = OP_NAMES.find((n) => n === query) || OP_NAMES.find((n) => n.toLowerCase() === query.toLowerCase());
        if (!exact) {
          return toolResult({ error: `unknown op "${query}"`, available: OP_NAMES }, true);
        }
        const category = Object.entries(OP_CATEGORIES).find(([, arr]) => arr.includes(exact))?.[0] || "other";
        const detail = {
          op: exact,
          category,
          ...(OP_CATALOG[exact] || {}),
        };
        if (exact === "addCoordPlot" || exact === "addCurve") detail.curveParamSpecs = CURVE_PARAM_SPECS;
        if (exact === "addCircuitComponent" || exact === "addComponent") {
          detail.circuitComponents = [...CIRCUIT_COMPONENTS];
        }
        return toolResult(detail);
      }
      const cat = args.category && args.category !== "all" ? String(args.category).trim().toLowerCase() : "all";
      if (cat !== "all" && !OP_CATEGORIES[cat]) {
        return toolResult(
          { error: `unknown category "${cat}"`, categories: Object.keys(OP_CATEGORIES) },
          true
        );
      }
      const ops = cat === "all" ? OP_NAMES : OP_CATEGORIES[cat];
      const catalog = {};
      for (const opName of ops) {
        if (OP_CATALOG[opName]) catalog[opName] = OP_CATALOG[opName];
      }
      const payload = {
        formatVersion: CURRENT_FORMAT_VERSION,
        appVersion: APP_VERSION,
        category: cat,
        opCount: ops.length,
        totalOps: OP_NAMES.length,
        ops,
        catalog,
        categories: OP_CATEGORIES,
        rules: ZERO_REWORK_RULES,
      };
      if (cat === "all" || cat === "coord") payload.curveParamSpecs = CURVE_PARAM_SPECS;
      if (cat === "all" || cat === "physics") {
        payload.physicsKinds = [...PHYSICS_KINDS];
        payload.circuitComponents = [...CIRCUIT_COMPONENTS];
      }
      if (cat === "all") {
        payload.macros = MACRO_NAMES;
        payload.templates = BUILTIN_TEMPLATE_IDS;
        payload.examples = listExamples();
      }
      return toolResult(payload);
    }
    case "get_guide": {
      return toolResult(buildGuideText(args.topic || "overview"));
    }
    case "list_templates": {
      const includeAll = !!(args && args.includeAll);
      return toolResult({
        templates: listBuiltinTemplates({ uiOnly: !includeAll }),
        tip: includeAll
          ? "Solids/planes: prefer addShape; insertTemplate still accepts these ui:false ids."
          : "Templates ▾ has no builtin combos (saved-only). Pass includeAll:true for plane/solid insertTemplate ids.",
      });
    }
    case "run_macro": {
      try {
        if (!args.name) return toolResult({ error: "name required" }, true);
        const params = { ...(args.params || {}), apply: true };
        if (args.doc) params.applyTo = args.doc;
        const { ops, doc } = runMacro(args.name, params);
        return toolResult({
          ops,
          doc,
          validation: validateDiagram(doc),
          summary: summarizeDiagram(doc),
        });
      } catch (err) {
        return toolResult(
          {
            error: err.message || String(err),
            hint: `Known macros: ${MACRO_NAMES.join(", ")}`,
          },
          true
        );
      }
    }
    case "export_svg": {
      if (!args.doc) return toolResult({ error: "doc required" }, true);
      try {
        const svg = documentToSvg(args.doc, {
          scale: args.scale,
          pad: args.pad,
          autoScaleText: args.autoScaleText,
          hidePoints: args.hidePoints,
          normalizeStroke: args.normalizeStroke,
          frameWidthMm: args.frameWidthMm,
          frameHeightMm: args.frameHeightMm,
          minStrokeMm: args.minStrokeMm,
          labelPt: args.labelPt,
        });
        return toolResult({
          svg,
          summary: summarizeDiagram(args.doc),
          validation: validateDiagram(args.doc),
        });
      } catch (err) {
        return toolResult({ error: err.message || String(err) }, true);
      }
    }
    default:
      return toolResult({ error: `unknown tool: ${name}` }, true);
  }
}

export function handleRpcMessage(msg) {
  if (!msg || typeof msg !== "object") return null;
  if (msg.method === "notifications/initialized" || msg.method === "initialized") {
    return null;
  }
  if (msg.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id: msg.id,
      result: {
        protocolVersion: msg.params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {}, resources: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (msg.method === "tools/list") {
    return { jsonrpc: "2.0", id: msg.id, result: { tools: TOOLS } };
  }
  if (msg.method === "tools/call") {
    const tname = msg.params?.name;
    const targs = msg.params?.arguments || {};
    return { jsonrpc: "2.0", id: msg.id, result: callTool(tname, targs) };
  }
  if (msg.method === "resources/list") {
    return { jsonrpc: "2.0", id: msg.id, result: { resources: RESOURCES } };
  }
  if (msg.method === "resources/read") {
    const uri = msg.params?.uri;
    const res = readResource(uri);
    if (!res) {
      return {
        jsonrpc: "2.0",
        id: msg.id,
        error: { code: -32002, message: `Resource not found: ${uri}` },
      };
    }
    return { jsonrpc: "2.0", id: msg.id, result: { contents: [res] } };
  }
  if (msg.method === "ping") {
    return { jsonrpc: "2.0", id: msg.id, result: {} };
  }
  if (msg.id != null) {
    return {
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32601, message: `Method not found: ${msg.method}` },
    };
  }
  return null;
}

// ——— JSON-RPC over stdio (only when executed directly) ———
const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  let buffer = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buffer += chunk;
    while (true) {
      if (buffer.startsWith("{")) {
        const nl = buffer.indexOf("\n");
        if (nl < 0) break;
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (line) dispatchRaw(line);
        continue;
      }
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd < 0) {
        const alt = buffer.indexOf("\n\n");
        if (alt < 0) break;
        const headers = buffer.slice(0, alt);
        const match = /Content-Length:\s*(\d+)/i.exec(headers);
        if (!match) {
          buffer = buffer.slice(alt + 2);
          continue;
        }
        const len = Number(match[1]);
        const bodyStart = alt + 2;
        if (buffer.length < bodyStart + len) break;
        const body = buffer.slice(bodyStart, bodyStart + len);
        buffer = buffer.slice(bodyStart + len);
        dispatchRaw(body);
        continue;
      }
      const headers = buffer.slice(0, headerEnd);
      const match = /Content-Length:\s*(\d+)/i.exec(headers);
      if (!match) {
        buffer = buffer.slice(headerEnd + 4);
        continue;
      }
      const len = Number(match[1]);
      const bodyStart = headerEnd + 4;
      if (buffer.length < bodyStart + len) break;
      const body = buffer.slice(bodyStart, bodyStart + len);
      buffer = buffer.slice(bodyStart + len);
      dispatchRaw(body);
    }
  });

  function send(msg) {
    const json = JSON.stringify(msg);
    const frame = `Content-Length: ${Buffer.byteLength(json, "utf8")}\r\n\r\n${json}`;
    process.stdout.write(frame);
  }

  function dispatchRaw(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const resp = handleRpcMessage(msg);
    if (resp) send(resp);
  }

  process.stderr.write(
    `[simple-diagram MCP] ready · v${APP_VERSION} · formatVersion ${CURRENT_FORMAT_VERSION} · ${OP_NAMES.length} ops · ${RESOURCES.length} resources\n`
  );
}
