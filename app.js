/**
 * Simple Diagram editor (vanilla canvas)
 * Wilson Li — hand-drawn 3D exam geometry sketches
 */
(() => {
  "use strict";

  // ——— DOM ———
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const statusTool = document.getElementById("statusTool");
  const statusSnap = document.getElementById("statusSnap");
  const statusHint = document.getElementById("statusHint");
  const fileInput = document.getElementById("fileInput");
  const labelDialog = document.getElementById("labelDialog");
  const labelInput = document.getElementById("labelInput");
  const labelSizeInput = document.getElementById("labelSizeInput");
  const labelSizeSelect = document.getElementById("labelSizeSelect");
  const rightAngleSizeSelect = document.getElementById("rightAngleSizeSelect");
  const labelForm = document.getElementById("labelForm");
  const labelCancel = document.getElementById("labelCancel");
  const ratioDialog = document.getElementById("ratioDialog");
  const ratioInput = document.getElementById("ratioInput");
  const ratioLabelInput = document.getElementById("ratioLabelInput");
  const ratioForm = document.getElementById("ratioForm");
  const ratioCancel = document.getElementById("ratioCancel");
  const arcLabelDialog = document.getElementById("arcLabelDialog");
  const arcLabelInput = document.getElementById("arcLabelInput");
  const arcLabelForm = document.getElementById("arcLabelForm");
  const arcLabelSkip = document.getElementById("arcLabelSkip");
  const arcLabelCancel = document.getElementById("arcLabelCancel");
  const lengthDialog = document.getElementById("lengthDialog");
  const lengthInput = document.getElementById("lengthInput");
  const lengthForm = document.getElementById("lengthForm");
  const lengthCancel = document.getElementById("lengthCancel");
  const shortcutsDialog = document.getElementById("shortcutsDialog");
  const chkGridSnap = document.getElementById("chkGridSnap");
  const chkHideExportPoints = document.getElementById("chkHideExportPoints");
  const gridModeSelect = document.getElementById("gridModeSelect");
  const templateMenu = document.getElementById("templateMenu");
  const btnTemplateMenu = document.getElementById("btnTemplateMenu");
  const builtinTplList = document.getElementById("builtinTplList");
  const customTplList = document.getElementById("customTplList");
  const customTplEmpty = document.getElementById("customTplEmpty");
  const btnSaveTemplateMenu = document.getElementById("btnSaveTemplateMenu");
  const toolRailEl = document.querySelector(".tool-rail");
  const railResizeEl = document.getElementById("railResize");
  const templateNameDialog = document.getElementById("templateNameDialog");
  const templateNameForm = document.getElementById("templateNameForm");
  const templateNameInput = document.getElementById("templateNameInput");
  const templateNameEnInput = document.getElementById("templateNameEnInput");
  const templateEditId = document.getElementById("templateEditId");
  const templateNameCancel = document.getElementById("templateNameCancel");
  const btnThemeDay = document.getElementById("btnThemeDay");
  const btnThemeNight = document.getElementById("btnThemeNight");
  const lengthSizeSelect = document.getElementById("lengthSizeSelect");
  const btnRecentMenu = document.getElementById("btnRecentMenu");
  const recentMenu = document.getElementById("recentMenu");
  const recentList = document.getElementById("recentList");
  const recentEmpty = document.getElementById("recentEmpty");
  const btnRestoreBackup = document.getElementById("btnRestoreBackup");
  const backupRestoreDialog = document.getElementById("backupRestoreDialog");
  const backupRestoreNote = document.getElementById("backupRestoreNote");
  const backupRestoreCancel = document.getElementById("backupRestoreCancel");
  const shortcutMapList = document.getElementById("shortcutMapList");
  const shortcutConflict = document.getElementById("shortcutConflict");
  const shortcutsReset = document.getElementById("shortcutsReset");

  // ——— Constants ———
  const PERP_MIN_PX = 12;
  const HORIZ_MIN_PX = 12;
  const TANGENT_MIN_PX = 24;
  const GRID_SIZE = 20;
  const SNAP_PX = 14;
  const POINT_R = 3.2;
  const HIT_POINT = 10;
  const HIT_LINE = 8;
  const MID_TICK = 7;
  const LINE_WIDTH = 1.35;
  const EXPORT_PAD = 40;
  const LABEL_SIZE_MIN = 12;
  const LABEL_SIZE_MAX = 36;
  const LABEL_SIZES = [];
  for (let s = LABEL_SIZE_MIN; s <= LABEL_SIZE_MAX; s += 2) LABEL_SIZES.push(s);
  const DEFAULT_LABEL_SIZE = 16;
  const DEFAULT_RA_SIZE = 10;
  /** Angle-arc radius = size × this (was 1.35; ~1.5× larger now). Presets 小/中/大 share this base. */
  const ANGLE_ARC_R = 1.35 * 1.5;
  /** Screen stroke multiplier for angle arcs (thicker than before). */
  const ANGLE_ARC_LW = 1.35;
  /** Export/SVG stroke multiplier for angle arcs. */
  const ANGLE_ARC_LW_EXPORT = 1.05;
  const TOOL_NAMES = {
    select: "選取",
    hand: "手掌",
    point: "點",
    line: "線段",
    horizontal: "水平線",
    circle: "圓／弧",
    ellipse: "橢圓",
    sector: "扇形／弧",
    fill: "填色",
    exportCrop: "框選匯出",
    label: "標籤",
    intersect: "交點",
    rightAngle: "直角",
    angleArc: "角弧",
    midTick: "中點",
    ratio: "比例",
    parallel: "平行記號",
    equal: "等長記號",
    length: "長度標註",
    perpendicular: "垂線",
    foot: "垂足",
    tangent: "切線",
    circlePart: "圓件",
    shape: "圖形",
    reflex: "優角",
    coord: "座標圖",
    center: "三角形心",
    bearing: "方位角",
  };
  // Dashes sized for screen-space strokes (butt caps). Keep gaps obvious vs solid.
  const STYLE_DASH = {
    solid: [],
    dashed: [12, 9],
    dotted: [2.2, 5.5],
    dashdot: [12, 5, 2.2, 5],
  };

  function fillSizeSelect(sel, selected) {
    if (!sel) return;
    sel.innerHTML = "";
    for (const s of LABEL_SIZES) {
      const opt = document.createElement("option");
      opt.value = String(s);
      opt.textContent = String(s);
      if (s === selected) opt.selected = true;
      sel.appendChild(opt);
    }
  }
  fillSizeSelect(labelSizeSelect, DEFAULT_LABEL_SIZE);
  fillSizeSelect(labelSizeInput, DEFAULT_LABEL_SIZE);
  fillSizeSelect(lengthSizeSelect, DEFAULT_LABEL_SIZE);

  // ——— State ———
  const DEFAULT_VIEW_SCALE = 2;
  let view = { x: 0, y: 0, scale: DEFAULT_VIEW_SCALE };
  let tool = "select";
  let lineStyle = "solid";
  let spaceDown = false;
  let panning = false;
  let panLast = null;

  /** @type {{id:string,x:number,y:number,marker?:string,hidden?:boolean}[]} */
  let points = [];
  /** @type {{id:string,a:string,b:string,style:string}[]} */
  let segments = [];
  /** @type {{id:string,pointId:string,text:string,ox:number,oy:number,size:number}[]} */
  let labels = [];
  /** @type {{id:string,x:number,y:number,text:string,size:number,align?:string,bold?:boolean}[]} */
  let texts = [];
  /** @type {{id:string,vertex:string,arm1:string,arm2:string,size:number}[]} */
  let rightAngles = [];
  /** @type {{id:string,vertex:string,arm1:string,arm2:string,size:number,group:number,text?:string}[]} */
  let angleArcs = []; // group 0 = single arc, 1 = double; optional text; optional reflex:true
  /** @type {object[]} Simple coordinate axes + optional curve overlays */
  let coordPlots = [];
  /** @type {object[]} Dedicated box-and-whisker plots (ops / JSON; not rect+segment assemblies) */
  let boxWhiskers = [];
  let barCharts = [];
  /** @type {object[]} HKDSE Physics elements (circuits, mechanics, optics/waves, EM). */
  let physics = [];
  /** @type {{id:string,segmentId:string,pointId?:string}[]} */
  let midTicks = []; // ratio division ticks only (midpoint tool does not use these)
  /** @type {{id:string,segmentId:string,group:number,side?:number}[]} */
  let parallelMarks = []; // group 0 = single chevron, 1 = double; side ±1
  /** @type {{id:string,segmentId:string,group:number,side?:number}[]} */
  let equalMarks = []; // group 0 = single tick, 1 = double; side ±1
  /** @type {{id:string,segmentId:string,text:string,side?:number}[]} */
  let lengthLabels = [];
  /** @type {{id:string,centerId:string,throughId:string,style?:string}[]} */
  let circles = [];
  /** Axis-aligned ellipse: rxId on horizontal axis, ryId on vertical; optional backDashed for 3D rim. */
  /** @type {{id:string,centerId:string,rxId:string,ryId:string,style?:string,backDashed?:boolean}[]} */
  let ellipses = [];
  /** Circular arc / sector pie: startId defines radius+start angle; endId end angle (on same r). */
  /** @type {{id:string,centerId:string,startId:string,endId:string,style?:string,mode?:string}[]} */
  let sectors = [];
  /** Region shade fills: polygon | sector | segment. */
  /** @type {{id:string,kind?:string,pointIds?:string[],circleId?:string,centerId?:string,startId?:string,endId?:string,color:string,opacity:number}[]} */
  let fills = [];
  /** Active fill preset key (see FILL_PRESETS). */
  let activeFillKey = "g20";
  const FILL_PRESETS = [
    { key: "g10", color: "#666666", opacity: 0.1 },
    { key: "g20", color: "#666666", opacity: 0.2 },
    { key: "g35", color: "#666666", opacity: 0.35 },
    { key: "g50", color: "#666666", opacity: 0.5 },
    { key: "bg22", color: "#6b8799", opacity: 0.22 },
    /** Opaque white — paint later fills on top to punch out shaded regions. */
    { key: "white", color: "#ffffff", opacity: 1 },
  ];
  /** @type {"polygon"|"sector"|"segment"|"path"} */
  let fillMode = "polygon";
  const SHAPE_PLANE_MODES = [
    "square",
    "rect",
    "rhombus",
    "parallelogram",
    "trapezoid",
    "kite",
    "equilateral",
    "iso",
    "rightTri",
    "isoRight",
    "pentagon",
    "hexagon",
    "circle",
    "semicircle",
    "hemisphere",
    "sphere",
  ];
  /** Shape-float solids → builtin template id (same key). */
  const SHAPE_SOLID_MODES = [
    "cube",
    "cuboid",
    "rectPrism",
    "frustum",
    "tetra",
    "pyramid",
    "triPrism",
    "cylinder",
    "cone",
  ];
  const SHAPE_MODES = SHAPE_PLANE_MODES.concat(SHAPE_SOLID_MODES);
  let shapeMode = "square";
  let drawRole = "question";
  let diagramMod = null;
  let suspendDrawRole = false;
  let rightAngleDrawMode = "2d";
  let centerKind = "incircle";
  let bearingMode = "acute";
  let bearingFrom = "N";
  let solidRightEdge = false;
  let barPattern = "hatch";
  function isShapeMode(mode) {
    return SHAPE_MODES.indexOf(mode) >= 0;
  }
  function isSolidShapeMode(mode) {
    return SHAPE_SOLID_MODES.indexOf(mode) >= 0;
  }
  /** @type {"chord"|"diameter"|"radius"} */
  let circlePartMode = "chord";
  /** Layer visibility / lock (grid draw vs gridSnap are independent). */
  let layers = {
    gridShow: true,
    gridLock: false,
    coordsShow: true,
    coordsLock: false,
    helpersShow: true,
    /** 記號圖層預設不鎖定：可直接點選、拖曳或刪除角弧／直角等記號 */
    helpersLock: false,
    /** role === "solution" 的幾何。關掉則畫布與匯出都不畫。 */
    solutionShow: true,
  };
  /** @type {"arc"|"sector"} */
  let sectorMode = "arc";
  /** Optional world-space crop for export/preview: {minX,minY,maxX,maxY} */
  let exportCrop = null;
  /** @type {{type:string,id:string}[]} */
  let selection = [];
  let selected = null; // last item in selection (compat)
  let hoverSnap = null;
  /** @type {{x:number,y:number,kind:string,segmentId?:string,circleId?:string,ellipseId?:string,sectorId?:string,aId?:string,bId?:string,centerId?:string,throughId?:string,d:number}|null} */
  let hoverGeomSnap = null;
  let draft = null;
  let drag = null;
  let nextLetter = "A";
  let labelFontSize = DEFAULT_LABEL_SIZE;
  let rightAngleSize = DEFAULT_RA_SIZE;
  /** Length-mark tool defaults (copied onto new lengthLabels). */
  let lengthMarkSize = DEFAULT_LABEL_SIZE;
  /** @type {"tilt"|"horizontal"} */
  let lengthMarkOrient = "tilt";
  /** @type {"text"|"dim"|"arcs"|"ends"} */
  let lengthMarkStyle = "text";
  /** @type {"solid"|"dashed"|"dotted"} arc-bracket stroke default */
  let lengthMarkStroke = "dotted";
  let activeParallelGroup = 0; // 0 or 1
  let activeEqualGroup = 0;
  let activeArcGroup = 0; // 0 = single, 1 = double arc
  /** Document defaults (first load / clear-all). Saved JSON may override. */
  const DEFAULT_GRID_SNAP = true;
  const DEFAULT_HIDE_EXPORT_POINTS = true;
  /** @type {"square"|"triangle"} */
  const DEFAULT_GRID_MODE = "triangle";

  let gridSnap = DEFAULT_GRID_SNAP;
  /** @type {"square"|"triangle"} */
  let gridMode = DEFAULT_GRID_MODE;
  let hideExportPoints = DEFAULT_HIDE_EXPORT_POINTS;
  /** setMeta autoScaleText:true enlarges export text on a wide span. Default false matches the canvas. */
  let autoScaleText = false;
  let pendingLengthSeg = null;

  // Pref keys: simple-diagram-* with one-time fallback from exam-diagram-*.
  const LS_GRID_MODE = "simple-diagram-grid-mode-v13";
  const LS_CUSTOM_TPL = "simple-diagram-custom-templates";
  const LS_DARK = "simple-diagram-dark-canvas";
  const LS_LANG = "simple-diagram-ui-lang";
  const LS_SHORTCUTS = "simple-diagram-shortcuts-v13";
  const LS_RECENT = "simple-diagram-recent-v13";
  const LS_AUTOBACKUP = "simple-diagram-autobackup-v13";
  const LS_RAIL_WIDTH = "simple-diagram-rail-width-v13";
  const LS_LEGACY = {
    [LS_GRID_MODE]: ["exam-diagram-grid-mode-v114"],
    [LS_CUSTOM_TPL]: ["exam-diagram-custom-templates"],
    [LS_DARK]: ["exam-diagram-dark-canvas"],
    [LS_LANG]: ["exam-diagram-ui-lang"],
    [LS_SHORTCUTS]: ["exam-diagram-shortcuts-v12"],
    [LS_RECENT]: ["exam-diagram-recent-v12"],
    [LS_AUTOBACKUP]: ["exam-diagram-autobackup-v12"],
  };
  function lsGet(key) {
    try {
      let v = localStorage.getItem(key);
      if (v != null) return v;
      const olds = LS_LEGACY[key] || [];
      for (const o of olds) {
        v = localStorage.getItem(o);
        if (v != null) {
          try { localStorage.setItem(key, v); } catch (_) {}
          return v;
        }
      }
    } catch (_) {}
    return null;
  }
  function lsSet(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
  }
  const RECENT_MAX = 8;
  const ALIGN_THRESH_PX = 6;
  const EQUAL_LEN_RATIO = 0.04;

  let darkCanvas = false;
  darkCanvas = lsGet(LS_DARK) === "1";
  let uiLang = "zh";
  {
    const lg = lsGet(LS_LANG);
    if (lg === "en" || lg === "zh") uiLang = lg;
  }

  const I18N = {
    zh: {
      tool_select: "選取", tool_hand: "手掌", tool_point: "點", tool_line: "線段",
      tool_horizontal: "水平", tool_circle: "圓弧", tool_ellipse: "橢圓", tool_sector: "扇弧",
      tool_exportCrop: "框選", tool_label: "標籤", tool_intersect: "交點",
      tool_rightAngle: "直角", tool_angleArc: "角弧", tool_midTick: "中點", tool_ratio: "比例",
      tool_parallel: "平行", tool_equal: "等長", tool_length: "長度", tool_perpendicular: "垂線",
      tool_foot: "垂足",
      tool_tangent: "切線", tool_circlePart: "圓件", tool_shape: "圖形",
      tool_reflex: "優角", tool_coord: "座標", tool_fill: "填色",
      tool_center: "心", tool_bearing: "北",
      group_templates: "模板", group_props: "屬性", group_view: "檢視／匯出",
      rail_draw: "繪畫", rail_construct: "構建", rail_marks: "記號",
      rail_draw_title: "繪畫", rail_construct_title: "構建", rail_marks_title: "記號",
      chk_grid: "網格", chk_hide_pts: "匯出隱藏點", chk_dark: "深色畫布",
      tip_theme_day: "淺色畫布（編輯）",
      tip_theme_night: "深色畫布（僅編輯；匯出仍白底）",
      tip_rail_resize: "拖曳調整工具列寬度",
      aria_rail_resize: "調整工具列寬度",
      aria_theme: "畫布明暗",
      length_float_title: "長度",
      tip_length_size: "長度文字大小",
      aria_length_size: "長度文字大小",
      tip_length_orient: "文字方向",
      tip_length_tilt: "隨線段傾斜",
      tip_length_horizontal: "固定水平",
      length_orient_tilt: "隨線",
      length_orient_horizontal: "水平",
      tip_length_style: "長度標註樣式",
      tip_length_style_text: "純文字",
      tip_length_style_dim: "尺寸線（兩端箭頭）",
      tip_length_style_arcs: "弧括號：平行弧＋中間數值",
      tip_length_style_ends: "端點弧：線上雙弧記號",
      tip_length_stroke: "弧括號線型",
      tip_length_stroke_solid: "實線",
      tip_length_stroke_dashed: "虛線",
      tip_length_stroke_dotted: "點線",
      length_style_text: "1 文字",
      length_style_dim: "2 尺寸",
      length_style_arcs: "3 弧括",
      length_style_ends: "4 端點弧",
      length_stroke_solid: "實線",
      length_stroke_dashed: "虛線",
      length_stroke_dotted: "點線",
      btn_layers: "圖層 ▾", layers_title: "圖層", layers_grid: "網格", layers_coords: "座標",
      layers_helpers: "記號", layers_solution: "解答", layers_show: "顯示", layers_lock: "鎖定",
      tip_layers: "圖層：網格開關＋格種；座標／記號顯示與鎖定（記號預設鎖定）",
      tip_shape_bar: "常用圖形",
      tip_shape_square: "正方形：對角拖曳",
      tip_shape_rect: "長方形：自由寬高",
      tip_shape_rhombus: "菱形：對角拖曳",
      tip_shape_parallelogram: "平行四邊形：底×高",
      tip_shape_trapezoid: "等腰梯形：底×高",
      tip_shape_kite: "鳶形：外接框拖曳",
      tip_shape_equilateral: "等邊三角形：底邊拖曳",
      tip_shape_iso: "等腰三角形：底×高",
      tip_shape_rightTri: "直角三角形：直角在起點",
      tip_shape_isoRight: "等腰直角三角形：直角在起點",
      tip_shape_pentagon: "正五邊形：外接框拖曳",
      tip_shape_hexagon: "正六邊形：外接框拖曳",
      tip_shape_circle: "圓：圓心拖至圓周",
      tip_shape_semicircle: "半圓：直徑拖曳，弧向拖曳側",
      tip_shape_cube: "立方體：外接框拖曳",
      tip_shape_cuboid: "長方體：外接框拖曳",
      tip_shape_rectPrism: "直棱柱：外接框拖曳",
      tip_shape_frustum: "圓台／截錐：外接框拖曳",
      tip_shape_tetra: "四面體：外接框拖曳",
      tip_shape_pyramid: "正方錐：外接框拖曳",
      tip_shape_triPrism: "三棱柱：外接框拖曳",
      tip_shape_cylinder: "圓柱：外接框拖曳",
      tip_shape_cone: "圓錐：外接框拖曳",
      tip_shape_hemisphere: "半球體：圓心拖至圓周（向上為碗，向下為穹）",
      tip_shape_sphere: "球體：圓心拖至球面",
      circlePart_chord: "弦", circlePart_diameter: "直徑", circlePart_radius: "半徑",
      tip_circlePart_bar: "弦／直徑／半徑", tip_circlePart_chord: "弦：圓上兩點",
      tip_circlePart_diameter: "直徑：過圓心", tip_circlePart_radius: "半徑：圓心到圓周",
      fill_mode_polygon: "多邊形", fill_mode_sector: "扇形", fill_mode_segment: "弓形", fill_mode_path: "路徑",
      tip_fill_mode: "填色模式", tip_fill_polygon: "多邊形填色", tip_fill_sector: "扇形填色",
      tip_fill_path: "路徑填色：點既有弧與線段（兩弧＋一邊）",
      tip_fill_segment: "弓形填色",
      align_title: "對齊", align_distH: "橫距", align_distV: "縱距", align_equalLen: "等長",
      tip_align_left: "左對齊", tip_align_center: "水平置中", tip_align_right: "右對齊",
      tip_align_top: "上對齊", tip_align_middle: "垂直置中", tip_align_bottom: "下對齊",
      tip_align_distH: "水平等距", tip_align_distV: "垂直等距", tip_align_equalLen: "等長（≥2 線段）",
      grid_square: "方格", grid_triangle: "三角格",
      btn_ok: "確定", btn_cancel: "取消",
      coord_title: "座標圖／曲線", coord_curve_type: "曲線類型", coord_none: "僅座標軸",
      coord_window: "視窗（軸單位）xmin,xmax,ymin,ymax", coord_axis_labels: "軸標籤 x,y",
      coord_show_tick_labels: "顯示軸上刻度與數值",
      coord_x_unit: "三角參數單位",
      coord_x_unit_rad: "弧度 rad",
      coord_x_unit_deg: "角度 °",
      coord_x_unit_note: "只影響 sin／cos／tan：角度模式下 Bx、C 以「度」計（內部轉弧度）。與下方「角度軸刻度」分開。",
      coord_angle_axis: "角度軸刻度",
      coord_angle_axis_note: "開啟後 x 軸改為 π（弧度）或 °（角度）刻度，並可暫用三角視窗；關閉後還原原本視窗與數字刻度。取消「顯示軸上數值」即隱藏預設整數刻度；自訂刻度仍會畫。",
      role_question: "原題", role_solution: "詳解",
      tip_draw_question: "原題：新圖形不寫 role",
      tip_draw_solution: "詳解：新圖形 role 為 solution，立即紅色",
      aria_draw_role: "原題或詳解",
      tip_tool_center: "三角形心：依序點 A、B、C",
      tip_tool_bearing: "方位角：先點站點，再點方向；Enter 或雙擊只畫北箭",
      btn_charts: "圖表 ▾", tip_charts: "圓餅、盒鬚、棒形、累積頻數、直方圖、點陣",
      center_title: "三角形心", center_incircle: "內切圓", center_circumcircle: "外接圓",
      center_incentre: "內心", center_circumcentre: "外心", center_centroid: "重心", center_orthocentre: "垂心",
      center_touch: "切點",
      bearing_title: "方位角", bearing_text: "角度文字", bearing_acute: "銳角", bearing_cw: "順時針", bearing_cross: "十字",
      role_float_title: "原題／詳解", role_auto_offset: "自動偏移",
      solid_title: "立體", solid_h: "視覺高度 h", solid_base: "底心", solid_height: "點高",
      solid_water: "水位 0–1", solid_apex: "頂點偏移 dx,dy", solid_right_edge: "直角側棱",
      poly_title: "多面體", poly_yaw: "yaw°", poly_pitch: "pitch°", poly_tetra: "四面體", poly_cube: "立方體", poly_advanced: "進階頂點／面",
      ra_mode_2d: "2D", ra_mode_3d: "3D", tip_ra_mode: "直角平面或立體平行四邊形",
      coord_math_hint: "_ 與 ^ 是輕量數學，例如 log_5 x。",
      coord_xticks: "x 刻度（-4, 2.5:a）", coord_yticks: "y 刻度",
      coord_sec_region: "可行區域", coord_ineq: "不等式（每行一條）", coord_boundaries: "畫邊界",
      coord_region_label: "區域標籤", coord_region_hatch: "斜線填色", coord_apply_region: "套用區域",
      coord_sec_point: "數學點", coord_math_uv: "(u, v)", coord_project_x: "投影 x", coord_project_y: "投影 y", coord_add_point: "加點",
      coord_sec_curve_act: "曲線交點／面積", coord_curve1: "曲線 1", coord_curve2: "曲線 2 或軸",
      coord_domain: "區間 a,b（可留空）", coord_intersect: "交點", coord_area: "面積",
      charts_title: "圖表", chart_tab_pie: "圓餅", chart_tab_box: "盒鬚", chart_tab_bar: "棒形",
      chart_tab_ogive: "累積頻數", chart_tab_hist: "直方圖", chart_tab_dots: "點陣",
      ogive_note: "組界與累積頻數等長，第一個頻數通常是 0。smooth 畫成 S 形。",
      ogive_bounds: "組界", ogive_values: "累積頻數", ogive_smooth: "平滑曲線",
      hist_note: "連續組界比頻數多 1，柱與柱相接。勾選則加頻數多邊形。",
      hist_bounds: "組界", hist_values: "頻數", hist_polygon: "頻數多邊形",
      dots_note: "每行一個圖樣：1,3,3 或 triangular:6 或 square:9 或 hexagonal:7。",
      pie_r: "半徑 r", pie_start: "起始角 startDeg",
      pie_slice_note: "每行一片：角度或數值 | 類別 | 角文 | right | hatch。",
      pie_use_value: "第一欄是 value（否則是 angle）",
      box_note: "五數是資料值，插入時映到世界座標。刻度做成 {pos,label}。",
      box_five: "min, q1, median, q3, max", box_ticks: "刻度起,迄,步長", box_axis: "軸標題",
      bar_cats: "類別", bar_heights: "高度（5:k 表示高度 5、標 k）",
      bar_xlabel: "xLabel", bar_ylabel: "yLabel", bar_hatch: "斜線", bar_solid: "實色", charts_insert: "插入",
      hint_center: "依序點三角形三頂點", hint_bearing: "點站點，再點方向；Enter 或雙擊只畫北箭",
      coord_log_base: "底 b",
      coord_curves_note: "可加多條曲線；對數可改底數（例 10、2、e）。",
      coord_add_curve: "＋曲線",
      coord_remove_curve: "刪除",
      coord_no_curves: "尚未加曲線（僅座標軸）",
      coord_circle_general: "一般式 x²+y²+Dx+Ey+F=0",
      coord_circle_standard: "標準式 (x−h)²+(y−k)²=r²",
      coord_circle_center: "圓心＋半徑",
      coord_label_show: "顯示曲線標籤",
      coord_label_formula: "公式",
      coord_label_custom: "自訂",
      coord_label_formula_mode: "公式樣式",
      coord_label_alg: "代數",
      coord_label_num: "數值",
      coord_label_custom_ph: "自訂文字",
      coord_label_t: "沿曲線 t",
      coord_label_n: "線上方偏移 n",
      coord_label_pos_note: "正 n＝螢幕上方（線上方）；可拖曳標籤或改數值。",
      coord_sec_window: "視窗",
      coord_sec_display: "顯示",
      coord_sec_trig: "三角",
      coord_sec_curves: "曲線",
      status_tool: "工具：", status_snap: "吸附：", status_snap_none: "吸附：—",
      snap_point: "點", snap_seg: "線段", snap_circle: "圓／弧", snap_ellipse: "橢圓", snap_sector: "扇形／弧",
      hint_reflex_vertex: "請點選優角的頂點",
      hint_reflex_arms: "請再點兩條邊的端點（優角 >180°）",
      hint_arm_end: "請點選臂端點（高亮候選優先）",
      hint_second_arm: "請再點第二條臂的端點",
      hint_coord_origin: "點選原點位置以放置座標軸",
      hint_coord_placed: "已放置座標軸；雙擊可改曲線／視窗",
      hint_select: "拖曳移動 · Shift 多選 · 空白處框選 · Ctrl+D 複製",
      hint_hand: "拖曳平移畫布（空白鍵／中鍵拖曳亦可）",
      hint_point: "點擊放置頂點；靠近線段／圓／橢圓／弧會吸附",
      hint_line: "兩點連線（線型用工具列／S）；右鍵＝選取",
      hint_horizontal: "點選既有點後左右拖曳定長（實線；放開完成）",
      hint_circle: "先點圓心，再點圓周上的半徑點",
      hint_ellipse: "圓心 → 水平半徑點 → 鉛垂半徑點（線型用工具列／S）；右鍵＝選取",
      hint_sector_arc: "弧段：圓心 → 起點 → 終點（線型用工具列／S）· 工具列弧／扇切換；右鍵＝選取",
      hint_sector_pie: "扇形：圓心 → 起點 → 終點（線型用工具列／S）· 工具列弧／扇切換；右鍵＝選取",
      hint_exportCrop_set: "已設裁切範圍 · 再拖可重設 · Esc 取消拖曳 ·「清除裁切」還原整圖",
      hint_exportCrop: "拖曳框選匯出範圍，放開後開預覽",
      hint_label: "點頂點開對話框；右鍵＝選取",
      hint_intersect: "依序點兩條線段 → 交點",
      hint_rightAngle: "恰兩條邊可一鍵；否則頂點→兩臂端點",
      hint_angleArc: "角弧：恰兩條邊可一鍵；否則頂點→兩臂 · G 切換單／雙弧",
      hint_reflex: "優角（>180°）：恰兩條邊可一鍵；否則頂點→兩臂",
      hint_coord: "點選原點放置座標軸，再選曲線類型與參數",
      hint_midTick: "點選線段：建立中點並加標籤（無短劃）",
      hint_ratio: "點選線段，輸入比例（由第一端→第二端）",
      hint_length: "點選線段，輸入長度文字（例：6）",
      hint_perpendicular: "點選既有點後向下拖曳定長（點線；放開完成）",
      hint_parallel: "點線段加記號（單／雙用工具列或 G）；右鍵＝選取",
      hint_equal: "點線段加記號（單／雙用工具列或 G）；右鍵＝選取",
      hint_fill: "依序點頂點，再點起點完成",
      hint_fill_sector: "點既有扇形，或圓心→起點→終點",
      hint_fill_segment: "在同一圓上點兩點（填次要弓形）",
      hint_fill_path: "點既有弧／扇與線段組成封閉區（兩弧＋一邊）；或先多選再點畫布",
      fill_path_need: "請點弧／扇與線段（至少兩邊）",
      fill_path_open: "邊未封閉，請再點相接的弧或線段",
      hint_shape: "拖曳放置圖形，放開完成",
      hint_circlePart: "在圓上拖曳建立弦／直徑／半徑",
      fill_need_point: "請點選既有頂點",
      fill_need_more: "依序點頂點（≥3），再點起點完成",
      fill_closed: "已填色",
      fill_sector_need: "請點扇形或圓心／起／終點",
      fill_segment_need: "請在同一圓上點兩點",
      tip_fill_g10: "灰影 10%",
      tip_fill_g20: "灰影 20%",
      tip_fill_g35: "灰影 35%",
      tip_fill_g50: "灰影 50%",
      tip_fill_bg: "藍灰影 22%",
      tip_fill_white: "白色（蓋住下方陰影）",
      tip_fill_bar: "填色陰影／白色挖空",
      tip_tool_shape: "常用圖形／立體：圖示選形後拖曳放置 (B)",
      tip_tool_circlePart: "弦／直徑／半徑：在圓上拖曳建立 (T)",
      circlePart_need_circle: "請點選圓或圓周上的點",
      circlePart_too_short: "拖曳太短，已取消",
      shape_too_small: "圖形太小，已取消",
      btn_template: "題庫 ▾", btn_save_tpl: "存成模板", btn_recent: "近期 ▾",
      btn_copy: "複製", btn_delete: "刪", btn_clear: "清",
      btn_json_menu: "JSON ▾", tip_json_menu: "貼上／儲存／開啟 JSON",
      btn_paste_json: "貼上 JSON", btn_save: "儲存", btn_load: "開啟",
      tip_paste_json: "貼上 AI／ops JSON 或完整圖檔",
      link_ai_guide: "AI 說明頁 ai.html",
      ai_guide_hint: " — 在 Chrome 把該頁分享給 Gemini，再回來「貼上 JSON」",
      paste_json_lead: "貼上 JSON",
      paste_json_note: "接受 ops 陣列或完整圖檔。AI 說明：ai.html（本站）",
      paste_json_merge: "追加至現有圖形",
      paste_json_apply: "套用",
      paste_json_apply_png: "套用→PNG",
      btn_paste_png: "貼→PNG",
      tip_paste_png: "從剪貼簿貼上 JSON/ops 並立即複製白底 PNG (Ctrl+Shift+V)",
      btn_paste_json_png: "貼上並複製 PNG (Ctrl+Shift+V)",
      paste_png_ok: "✓ 已貼上 JSON 並複製 PNG！",
      paste_png_retry: "✓ 已貼上（再點一下複製 PNG）",
      btn_copy_json: "複製目前 JSON",
      tip_copy_json: "複製目前圖形 JSON（給 AI 來回修改）",
      copy_json_ok: "已複製目前 JSON",
      copy_json_fail: "複製 JSON 失敗",
      btn_copy_png_clip: "複製白底 PNG",
      tip_copy_png_clip: "複製白底 PNG 到剪貼簿（Ctrl+Shift+C）",
      copy_png_ok: "Copied white-BG PNG to clipboard!",
      copy_png_fail: "複製白底 PNG 失敗",
      paste_json_ok_ops: "已套用 {n} 步 ops",
      paste_json_ok_doc: "已載入圖檔",
      paste_json_err_empty: "請貼上 JSON",
      paste_json_err_parse: "JSON 無法解析",
      paste_json_err_shape: "需要 ops 陣列或完整圖檔物件",
      paste_json_err_ops: "套用 ops 失敗",
      paste_json_err_doc: "圖檔無效",
      paste_json_err_import: "無法載入 ops 引擎（請用網頁伺服器開啟，勿用 file://）",
      btn_export_menu: "匯出 ▾", btn_export_crop: "框選匯出", btn_clear_crop: "清除裁切", btn_preview: "預覽匯出",
      btn_restore_backup: "還原自動備份", menu_recent: "最近開啟", menu_backup: "備份",
      menu_plane: "平面", menu_solid: "立體", menu_combo: "組合起點", menu_custom: "自訂",
      menu_saved: "我的／Saved",
      tpl_dialog_lead: "將目前圖形存成模板",
      tpl_dialog_lead_rename: "重新命名模板",
      tpl_name_zh: "名稱（中文）",
      tpl_name_en: "Name (English)",
      tpl_dialog_note: "儲存於本機瀏覽器（localStorage）。插入時置於畫面中央。給 AI 用請按模板列「匯出」。",
      tpl_dialog_save: "儲存",
      tpl_dialog_cancel: "取消",
      tpl_empty_canvas: "畫布是空的，請先畫圖再存成模板",
      tpl_saved_ok: "已存成模板「{name}」",
      tpl_renamed_ok: "已重新命名「{name}」",
      tip_rename_tpl: "重新命名",
      tip_export_tpl: "匯出 JSON（給 AI／備份）",
      size_s: "小", size_m: "中", size_l: "大", size_xl: "特大",
      mark_single: "單", mark_double: "雙", mark_flip: "翻面", sector_arc: "弧", sector_pie: "扇",
      empty_custom_tpl: "尚無已存模板", empty_recent: "尚無記錄",
      tip_lang_zh: "中文介面",
      tip_lang_en: "English UI",
      tip_templates: "題庫與模板",
      dse_tab_library: "DSE 題庫",
      dse_tab_saved: "自存模板",
      dse_search_ph: "18 p2 41、2017 p1 q19、圓、切線、box",
      dse_search_aria: "搜尋 DSE 題庫",
      dse_empty: "沒有符合的題目",
      dse_append: "+ 追加",
      dse_append_tip: "追加至目前畫布",
      dse_opened: "已載入 {id}",
      dse_appended: "已追加 {id}",
      tip_save_tpl: "將目前整圖存成模板（本機）",
      tip_style_solid: "實線",
      tip_style_dashed: "虛線（隱藏邊）",
      tip_style_dotted: "點線（構造）",
      tip_style_dashdot: "點劃線",
      tip_label_size: "標籤字級",
      tip_mark_size: "直角／角弧大小",
      tip_grid: "開啟網格顯示與格點吸附（預設開啟）",
      tip_grid_mode: "網格樣式",
      tip_dark: "深色畫布（僅編輯；匯出仍為白底黑線）",
      tip_recent: "近期紀錄",
      tip_copy: "複製選取 (Ctrl+D)",
      tip_undo: "復原 (Ctrl+Z)",
      tip_redo: "重做 (Ctrl+Y)",
      tip_delete: "刪除選取 (Del)",
      tip_clear: "清空畫布",
      tip_save: "儲存 JSON",
      tip_load: "開啟 JSON",
      tip_export_menu: "匯出 PNG／SVG",
      tip_export_crop: "自選範圍匯出：拖曳框選裁切範圍",
      tip_clear_crop: "清除自選匯出範圍",
      tip_preview: "預覽匯出效果（若有裁切則只預覽該區）",
      tip_export_png: "匯出 PNG（Chrome／Edge 可選資料夾與檔名）",
      tip_export_svg: "匯出 SVG（Chrome／Edge 可選資料夾與檔名）",
      tip_hide_pts: "匯出 PNG／SVG 時隱藏頂點圓點（預設開啟）",
      tip_shortcuts: "快捷鍵一覽 (?)",
      tip_tool_select: "選取／移動 (V)",
      tip_tool_hand: "手掌：拖曳平移（空白鍵／中鍵拖曳亦可）",
      tip_tool_point: "點 (P)",
      tip_tool_line: "線段 (L)",
      tip_tool_circle: "圓／作圖弧：圓心 → 半徑點 (C)",
      tip_tool_ellipse: "橢圓：圓心 → 水平半徑 → 鉛垂半徑；線型用工具列／S (E)",
      tip_tool_sector: "扇形／弧段：圓心 → 起點 → 終點；工具列切換弧／扇形 (A)",
      tip_tool_label: "標籤：點頂點自訂（右鍵改選取）",
      tip_sector_bar: "弧段僅畫弧；扇形含兩條半徑",
      tip_sector_arc: "只畫圓弧",
      tip_sector_pie: "扇形（弧＋兩半徑）",
      tip_tool_intersect: "兩線交點",
      tip_tool_midTick: "中點：建立中點並加標籤 (M)",
      tip_tool_ratio: "比例分點 (R)",
      tip_tool_horizontal: "水平線：點選一點後左右拖曳定長 (H)",
      tip_tool_perpendicular: "垂線：點選一點後向下拖曳定長",
      tip_tool_foot: "垂足：先點一點，再點線段（正交投影）",
      hint_foot: "先點一點，再點線段以建立垂足",
      foot_need_point: "請先點選既有點",
      foot_need_segment: "請再點選線段",
      foot_on_line: "點已在線上，無需垂足",
      tip_tool_tangent: "圓的切線：點圓周上（或近圓周）後拖曳定長；可再拖端點調整",
      hint_tangent: "點圓周上（或近圓周），拖曳設定切線長度",
      tangent_need_circle: "請點選圓或圓周上的點",
      tangent_too_short: "拖曳太短，已取消",
      tip_tool_coord: "座標軸：點選原點位置；可加曲線",
      tip_tool_rightAngle: "直角記號",
      tip_tool_angleArc: "角弧：非直角的弧線記號",
      tip_tool_reflex: "優角：大於 180° 的角弧記號",
      tip_tool_parallel: "平行記號：點線段（單／雙用工具列或 G）",
      tip_tool_equal: "等長記號：點線段（單／雙用工具列或 G）",
      tip_mark_bar: "單／雙記號與翻面",
      tip_mark_single: "單箭／單劃（G）",
      tip_mark_double: "雙箭／雙劃（G）",
      tip_mark_flip: "記號翻面（選取平行／等長記號後）",
      tip_tool_length: "線段長度標註（例：6）",
      tip_tool_fill: "填色：多邊形／扇形／弓形／路徑；浮層切換模式與色票 (I)",
      tip_preview_crop: "關閉後拖曳框選匯出範圍",
      tip_preview_clear_crop: "改回自動裁切整圖",
      tip_preview_png: "儲存 PNG（Chrome／Edge 可選資料夾與檔名）",
      tip_preview_svg: "儲存 SVG（Chrome／Edge 可選資料夾與檔名）",
      tip_open_recent: "開啟此備份",
      tip_del_tpl: "刪除此模板",
      tip_insert_tpl: "插入「{name}」",
      aria_toolbar_props: "屬性與檔案",
      aria_toolbar_tools: "繪圖工具",
      aria_canvas: "繪圖畫布",
      aria_mark_size: "記號大小",
      aria_label_size: "標籤字級",
      aria_grid_mode: "網格樣式",
      aria_add_curve: "新增曲線類型",
      hint_idle: "右鍵選取⇄上一工具 · 中鍵／空白鍵平移 · 滾輪縮放 · Esc 取消 · ? 快捷鍵",
      title_doc: "Simple Diagram · v13.6.0",
      shortcuts_title: "快捷鍵（可自訂）",
      shortcuts_note: "點「改」後按一個鍵；衝突會以紅色標示。Ctrl／空白／Delete／Esc 等系統鍵固定。",
      shortcuts_pointer_note: "滑鼠：右鍵＝切換選取／上一工具（非選取→選取並取消步驟；已在選取→回到上一工具）；中鍵按住拖曳＝平移（與空白鍵／手掌相同）。畫布上不開瀏覽器右鍵選單。選取時亦可按 +（或 =／數字鍵盤 +）回上一工具。",
      shortcuts_reset: "還原預設",
      btn_close: "關閉",
      whats_new_title: "更新說明",
      attr_credit: "Simple Diagram · Wilson Li · MIT",
      attr_credit_tip: "授權與轉載聲明（開啟 ? 看完整說明）",
      attr_help: "可自由使用、複製及二次開發；轉載或再發佈時請保留來源聲明：Simple Diagram（Wilson Li）及 GitHub 連結。",
    },
    en: {
      tool_select: "Select", tool_hand: "Pan", tool_point: "Point", tool_line: "Line",
      tool_horizontal: "Horiz", tool_circle: "Arc", tool_ellipse: "Ellip", tool_sector: "Sector",
      tool_exportCrop: "Crop", tool_label: "Label", tool_intersect: "Xsect",
      tool_rightAngle: "Right", tool_angleArc: "Angle", tool_midTick: "Mid", tool_ratio: "Ratio",
      tool_parallel: "Par", tool_equal: "Equal", tool_length: "Len", tool_perpendicular: "Perp",
      tool_foot: "Foot",
      tool_tangent: "Tan", tool_circlePart: "Chord", tool_shape: "Shape",
      tool_reflex: "Reflex", tool_coord: "Axes", tool_fill: "Fill",
      tool_center: "Center", tool_bearing: "Bearing",
      group_templates: "Templates", group_props: "Props", group_view: "View / Export",
      rail_draw: "Draw", rail_construct: "Construct", rail_marks: "Marks",
      rail_draw_title: "Draw", rail_construct_title: "Construct", rail_marks_title: "Marks",
      chk_grid: "Grid", chk_hide_pts: "Hide pts", chk_dark: "Dark",
      tip_theme_day: "Light canvas (edit)",
      tip_theme_night: "Dark canvas (edit only; export stays white)",
      tip_rail_resize: "Drag to resize tool rail",
      aria_rail_resize: "Resize tool rail",
      aria_theme: "Canvas theme",
      length_float_title: "Length",
      tip_length_size: "Length text size",
      aria_length_size: "Length text size",
      tip_length_orient: "Text orientation",
      tip_length_tilt: "Follow segment tilt",
      tip_length_horizontal: "Fixed horizontal",
      length_orient_tilt: "Tilt",
      length_orient_horizontal: "Horiz",
      tip_length_style: "Length mark style",
      tip_length_style_text: "Text only",
      tip_length_style_dim: "Dimension line (arrows both ends)",
      tip_length_style_arcs: "Arc bracket: parallel bow with mid gap",
      tip_length_style_ends: "End arcs: dual-arc ticks on the segment",
      tip_length_stroke: "Arc-bracket stroke",
      tip_length_stroke_solid: "Solid",
      tip_length_stroke_dashed: "Dashed",
      tip_length_stroke_dotted: "Dotted",
      length_style_text: "1 Text",
      length_style_dim: "2 Dim",
      length_style_arcs: "3 Arcs",
      length_style_ends: "4 Ends",
      length_stroke_solid: "Solid",
      length_stroke_dashed: "Dashed",
      length_stroke_dotted: "Dotted",
      btn_layers: "Layer ▾", layers_title: "Layers", layers_grid: "Grid", layers_coords: "Axes",
      layers_helpers: "Marks", layers_solution: "Solution", layers_show: "Show", layers_lock: "Lock",
      tip_layers: "Layers: grid on/off + style; axes/marks show & lock (marks default locked)",
      tip_shape_bar: "Common shapes",
      tip_shape_square: "Square: drag from corner",
      tip_shape_rect: "Rectangle: free w×h",
      tip_shape_rhombus: "Rhombus: drag diagonals",
      tip_shape_parallelogram: "Parallelogram: base×height",
      tip_shape_trapezoid: "Isosceles trapezoid: base×height",
      tip_shape_kite: "Kite: drag bounding box",
      tip_shape_equilateral: "Equilateral: drag base",
      tip_shape_iso: "Isosceles: base×height",
      tip_shape_rightTri: "Right triangle: right angle at start",
      tip_shape_isoRight: "Isosceles right triangle: right angle at start",
      tip_shape_pentagon: "Regular pentagon: drag bounds",
      tip_shape_hexagon: "Regular hexagon: drag bounds",
      tip_shape_circle: "Circle: center to rim",
      tip_shape_semicircle: "Semicircle: drag diameter; arc toward drag side",
      tip_shape_cube: "Cube: drag bounds",
      tip_shape_cuboid: "Cuboid: drag bounds",
      tip_shape_rectPrism: "Right prism: drag bounds",
      tip_shape_frustum: "Frustum: drag bounds",
      tip_shape_tetra: "Tetrahedron: drag bounds",
      tip_shape_pyramid: "Square pyramid: drag bounds",
      tip_shape_triPrism: "Triangular prism: drag bounds",
      tip_shape_cylinder: "Cylinder: drag bounds",
      tip_shape_cone: "Cone: drag bounds",
      tip_shape_hemisphere: "Hemisphere: drag from centre to the rim",
      tip_shape_sphere: "Sphere: drag from centre to the surface",
      circlePart_chord: "Chord", circlePart_diameter: "Diam", circlePart_radius: "Rad",
      tip_circlePart_bar: "Chord / diameter / radius", tip_circlePart_chord: "Chord: two points on circle",
      tip_circlePart_diameter: "Diameter through center", tip_circlePart_radius: "Radius: center to rim",
      fill_mode_polygon: "Poly", fill_mode_sector: "Pie", fill_mode_segment: "Seg", fill_mode_path: "Path",
      tip_fill_mode: "Fill mode", tip_fill_polygon: "Polygon fill", tip_fill_sector: "Sector fill",
      tip_fill_path: "Path fill: click existing arcs + a segment (two arcs + chord)",
      tip_fill_segment: "Segment fill",
      align_title: "Align", align_distH: "DistH", align_distV: "DistV", align_equalLen: "EqLen",
      tip_align_left: "Align left", tip_align_center: "Align center", tip_align_right: "Align right",
      tip_align_top: "Align top", tip_align_middle: "Align middle", tip_align_bottom: "Align bottom",
      tip_align_distH: "Distribute horizontally", tip_align_distV: "Distribute vertically",
      tip_align_equalLen: "Equal length (≥2 segments)",
      grid_square: "Square", grid_triangle: "Tri",
      btn_ok: "OK", btn_cancel: "Cancel",
      coord_title: "Axes / curves", coord_curve_type: "Curve type", coord_none: "Axes only",
      coord_window: "Window xmin,xmax,ymin,ymax", coord_axis_labels: "Axis labels x,y",
      coord_show_tick_labels: "Show axis ticks & numbers",
      coord_x_unit: "Trig argument unit",
      coord_x_unit_rad: "Radians",
      coord_x_unit_deg: "Degrees °",
      coord_x_unit_note: "Affects sin/cos/tan only: in degree mode, Bx and C are in degrees (converted internally). Separate from “Angle axis ticks” below.",
      coord_angle_axis: "Angle axis ticks",
      coord_angle_axis_note: "When on, x ticks use π (radians) or ° (degrees) and may use a trig-friendly window; turning off restores the previous window and numeric ticks. Uncheck tick labels to set showTickLabels false (default integers hide; custom ticks stay).",
      role_question: "Question", role_solution: "Solution",
      tip_draw_question: "Question: new geometry omits role",
      tip_draw_solution: "Solution: new geometry gets role solution and draws red",
      aria_draw_role: "Question or solution",
      tip_tool_center: "Triangle centre: click A, then B, then C",
      tip_tool_bearing: "Bearing: click station, then direction; Enter or double-click draws north only",
      btn_charts: "Chart ▾", tip_charts: "Pie, box, bar, cumulative frequency, histogram, and dot patterns",
      center_title: "Centre", center_incircle: "Incircle", center_circumcircle: "Circumcircle",
      center_incentre: "Incentre", center_circumcentre: "Circumcentre", center_centroid: "Centroid", center_orthocentre: "Orthocentre",
      center_touch: "Touch pts",
      bearing_title: "Bearing", bearing_text: "Angle text", bearing_acute: "Acute", bearing_cw: "Clockwise", bearing_cross: "Cross",
      role_float_title: "Question / Solution", role_auto_offset: "Auto offset",
      solid_title: "Solid", solid_h: "Visual height h", solid_base: "Base centre", solid_height: "Height",
      solid_water: "Water 0–1", solid_apex: "Apex offset dx,dy", solid_right_edge: "Right edge",
      poly_title: "Polyhedron", poly_yaw: "yaw°", poly_pitch: "pitch°", poly_tetra: "Tetra", poly_cube: "Cube", poly_advanced: "Vertices / faces",
      ra_mode_2d: "2D", ra_mode_3d: "3D", tip_ra_mode: "Flat mark or 3D parallelogram",
      coord_math_hint: "_ and ^ are light math, e.g. log_5 x.",
      coord_xticks: "x ticks (-4, 2.5:a)", coord_yticks: "y ticks",
      coord_sec_region: "Feasible region", coord_ineq: "Inequalities (one per line)", coord_boundaries: "Draw boundaries",
      coord_region_label: "Region label", coord_region_hatch: "Hatch", coord_apply_region: "Apply region",
      coord_sec_point: "Math point", coord_math_uv: "(u, v)", coord_project_x: "Project x", coord_project_y: "Project y", coord_add_point: "Add point",
      coord_sec_curve_act: "Curve intersection / area", coord_curve1: "Curve 1", coord_curve2: "Curve 2 or axis",
      coord_domain: "Domain a,b (optional)", coord_intersect: "Intersection", coord_area: "Area",
      charts_title: "Charts", chart_tab_pie: "Pie", chart_tab_box: "Box", chart_tab_bar: "Bar",
      chart_tab_ogive: "Ogive", chart_tab_hist: "Histogram", chart_tab_dots: "Dots",
      ogive_note: "Boundaries and cumulative frequencies have the same length. The first frequency is usually 0. Smooth draws an S-curve.",
      ogive_bounds: "Boundaries", ogive_values: "Cumulative frequency", ogive_smooth: "Smooth curve",
      hist_note: "Continuous boundaries are one longer than the frequencies. Bars touch. Optional frequency polygon.",
      hist_bounds: "Boundaries", hist_values: "Frequencies", hist_polygon: "Frequency polygon",
      dots_note: "One pattern per line: 1,3,3 or triangular:6 or square:9 or hexagonal:7.",
      pie_r: "Radius r", pie_start: "startDeg",
      pie_slice_note: "One slice per line: angle or value | category | angle text | right | hatch.",
      pie_use_value: "First field is value (otherwise angle)",
      box_note: "Five numbers are data values, mapped into world coordinates. Ticks become {pos,label}.",
      box_five: "min, q1, median, q3, max", box_ticks: "tick from, to, step", box_axis: "Axis title",
      bar_cats: "Categories", bar_heights: "Heights (5:k means height 5, label k)",
      bar_xlabel: "xLabel", bar_ylabel: "yLabel", bar_hatch: "Hatch", bar_solid: "Solid", charts_insert: "Insert",
      hint_center: "Click the three vertices", hint_bearing: "Click the station, then the direction; Enter or double-click draws north only",
      coord_log_base: "base b",
      coord_curves_note: "Add multiple curves; log base editable (e.g. 10, 2, e).",
      coord_add_curve: "+ Curve",
      coord_remove_curve: "Del",
      coord_no_curves: "No curves yet (axes only)",
      coord_circle_general: "General x²+y²+Dx+Ey+F=0",
      coord_circle_standard: "Standard (x−h)²+(y−k)²=r²",
      coord_circle_center: "Centre + r",
      coord_label_show: "Show curve label",
      coord_label_formula: "Formula",
      coord_label_custom: "Custom",
      coord_label_formula_mode: "Formula style",
      coord_label_alg: "Algebraic",
      coord_label_num: "Numeric",
      coord_label_custom_ph: "Custom text",
      coord_label_t: "Along curve t",
      coord_label_n: "Above-line offset n",
      coord_label_pos_note: "Positive n = above the curve (screen-up). Drag the label or edit values.",
      coord_sec_window: "Window",
      coord_sec_display: "Display",
      coord_sec_trig: "Trig",
      coord_sec_curves: "Curves",
      status_tool: "Tool: ", status_snap: "Snap: ", status_snap_none: "Snap: —",
      snap_point: "point", snap_seg: "segment", snap_circle: "circle", snap_ellipse: "ellipse", snap_sector: "sector",
      hint_reflex_vertex: "Click the reflex-angle vertex",
      hint_reflex_arms: "Click the two arm endpoints (reflex >180°)",
      hint_arm_end: "Click an arm endpoint (highlighted preferred)",
      hint_second_arm: "Click the second arm endpoint",
      hint_coord_origin: "Click to place the axes origin",
      hint_coord_placed: "Axes placed; double-click to edit curve/window",
      hint_select: "Drag to move · Shift multi-select · marquee · Ctrl+D duplicate",
      hint_hand: "Drag to pan (Space or middle-drag also pans)",
      hint_point: "Click to place a vertex; snaps to segments/circles",
      hint_line: "Two points (style via toolbar / S); RMB = Select",
      hint_horizontal: "Pick a point, drag left/right for length",
      hint_circle: "Center, then a radius point",
      hint_ellipse: "Center → horiz → vert radius (style via toolbar / S); RMB = Select",
      hint_sector_arc: "Arc: center → start → end (style via toolbar / S); RMB = Select",
      hint_sector_pie: "Sector: center → start → end (style via toolbar / S); RMB = Select",
      hint_exportCrop_set: "Crop set · drag again to reset · Clear crop for full figure",
      hint_exportCrop: "Drag a crop box, release to preview",
      hint_label: "Click vertex for dialog; RMB = Select",
      hint_intersect: "Click two segments → intersection",
      hint_rightAngle: "Two edges: one click; else vertex → arms",
      hint_angleArc: "Angle arc: two edges one click; else vertex → arms · G toggles",
      hint_reflex: "Reflex (>180°): two edges one click; else vertex → arms",
      hint_coord: "Click origin to place axes, then pick curve + params",
      hint_midTick: "Click a segment: midpoint + label (no tick)",
      hint_ratio: "Click a segment, enter a ratio",
      hint_length: "Click a segment, enter length text",
      hint_perpendicular: "Pick a point, drag down for length (dotted)",
      hint_parallel: "Click segment (single/double via toolbar or G); RMB = Select",
      hint_equal: "Click segment (single/double via toolbar or G); RMB = Select",
      hint_fill: "Click vertices in order, then click the start point to finish",
      hint_fill_sector: "Click an existing sector, or center → start → end",
      hint_fill_segment: "Click two points on the same circle (minor segment)",
      hint_fill_path: "Click existing arcs/sectors and a segment (two arcs + chord); or multi-select then click canvas",
      fill_path_need: "Click arcs/sectors and segments (≥2 edges)",
      fill_path_open: "Edges do not close yet — click a connecting arc or segment",
      hint_shape: "Drag to place a shape, release to commit",
      hint_circlePart: "Drag on a circle to make a chord / diameter / radius",
      fill_need_point: "Click an existing vertex",
      fill_need_more: "Click vertices in order (≥3), then click the start point",
      fill_closed: "Fill added",
      fill_sector_need: "Click a sector or center/start/end points",
      fill_segment_need: "Click two points on the same circle",
      tip_fill_g10: "Gray shade 10%",
      tip_fill_g20: "Gray shade 20%",
      tip_fill_g35: "Gray shade 35%",
      tip_fill_g50: "Gray shade 50%",
      tip_fill_bg: "Blue-gray shade 22%",
      tip_fill_white: "White (covers shade below)",
      tip_fill_bar: "Fill shade / white punch-out",
      tip_tool_shape: "Shapes / solids: pick icon, then drag to place (B)",
      tip_tool_circlePart: "Chord / diameter / radius: drag on a circle (T)",
      circlePart_need_circle: "Click a circle or a point on a circle",
      circlePart_too_short: "Drag too short — cancelled",
      shape_too_small: "Shape too small — cancelled",
      btn_template: "Tpl ▾", btn_save_tpl: "Save as template", btn_recent: "Hist ▾",
      btn_copy: "Dup", btn_delete: "Del", btn_clear: "Clr",
      btn_json_menu: "JSON ▾", tip_json_menu: "Paste / save / open JSON",
      btn_paste_json: "Paste JSON", btn_save: "Save", btn_load: "Open",
      tip_paste_json: "Paste AI / ops JSON or a full diagram document",
      link_ai_guide: "AI guide ai.html",
      ai_guide_hint: " — share that page with Gemini in Chrome, then Paste JSON here",
      paste_json_lead: "Paste JSON",
      paste_json_note: "Ops array or full document. AI guide: ai.html on this site",
      paste_json_merge: "Append to current canvas",
      paste_json_apply: "Apply",
      paste_json_apply_png: "Apply→PNG",
      btn_paste_png: "→PNG",
      tip_paste_png: "Paste JSON/ops from clipboard and copy white-bg PNG (Ctrl+Shift+V)",
      btn_paste_json_png: "Paste & Copy PNG (Ctrl+Shift+V)",
      paste_png_ok: "✓ Pasted JSON & Copied PNG!",
      paste_png_retry: "✓ Pasted (click again to copy PNG)",
      btn_copy_json: "Copy JSON",
      tip_copy_json: "Copy current diagram JSON (for AI round-trips)",
      copy_json_ok: "Copied current JSON",
      copy_json_fail: "Failed to copy JSON",
      btn_copy_png_clip: "Copy PNG (White BG)",
      tip_copy_png_clip: "Copy white-BG PNG to clipboard (Ctrl+Shift+C)",
      copy_png_ok: "Copied white-BG PNG to clipboard!",
      copy_png_fail: "Failed to copy white-BG PNG",
      paste_json_ok_ops: "Applied {n} ops",
      paste_json_ok_doc: "Document loaded",
      paste_json_err_empty: "Paste some JSON first",
      paste_json_err_parse: "Could not parse JSON",
      paste_json_err_shape: "Need an ops array or a full diagram object",
      paste_json_err_ops: "Failed to apply ops",
      paste_json_err_doc: "Invalid diagram document",
      paste_json_err_import: "Could not load ops engine (serve over http, not file://)",
      btn_export_menu: "Out ▾", btn_export_crop: "Crop export", btn_clear_crop: "Clear crop", btn_preview: "Preview",
      btn_restore_backup: "Restore backup", menu_recent: "Recent", menu_backup: "Backup",
      menu_plane: "Plane", menu_solid: "Solid", menu_combo: "Combo starters", menu_custom: "Custom",
      menu_saved: "Saved",
      tpl_dialog_lead: "Save current diagram as template",
      tpl_dialog_lead_rename: "Rename template",
      tpl_name_zh: "Name (Chinese)",
      tpl_name_en: "Name (English)",
      tpl_dialog_note: "Stored in this browser (localStorage). Inserts at view center. Use Export on a row for AI.",
      tpl_dialog_save: "Save",
      tpl_dialog_cancel: "Cancel",
      tpl_empty_canvas: "Canvas is empty — draw something first",
      tpl_saved_ok: "Saved template “{name}”",
      tpl_renamed_ok: "Renamed “{name}”",
      tip_rename_tpl: "Rename",
      tip_export_tpl: "Export JSON (for AI / backup)",
      size_s: "S", size_m: "M", size_l: "L", size_xl: "XL",
      mark_single: "1×", mark_double: "2×", mark_flip: "Flip", sector_arc: "Arc", sector_pie: "Pie",
      empty_custom_tpl: "No saved templates", empty_recent: "No recent files",
      tip_lang_zh: "Chinese UI",
      tip_lang_en: "English UI",
      tip_templates: "DSE Templates",
      dse_tab_library: "DSE Bank",
      dse_tab_saved: "Saved",
      dse_search_ph: "18 p2 41, circle, box, prism",
      dse_search_aria: "Search DSE past papers",
      dse_empty: "No matching questions",
      dse_append: "+ Append",
      dse_append_tip: "Append to canvas",
      dse_opened: "Loaded {id}",
      dse_appended: "Appended {id}",
      tip_save_tpl: "Save the whole diagram as a local template",
      tip_style_solid: "Solid",
      tip_style_dashed: "Dashed (hidden edge)",
      tip_style_dotted: "Dotted (construction)",
      tip_style_dashdot: "Dash-dot",
      tip_label_size: "Label size",
      tip_mark_size: "Right-angle / arc mark size",
      tip_grid: "Show grid and snap to lattice (on by default)",
      tip_grid_mode: "Grid style",
      tip_dark: "Dark canvas (edit only; export stays white)",
      tip_recent: "Recent History",
      tip_copy: "Duplicate selection (Ctrl+D)",
      tip_undo: "Undo (Ctrl+Z)",
      tip_redo: "Redo (Ctrl+Y)",
      tip_delete: "Delete selection (Del)",
      tip_clear: "Clear canvas",
      tip_save: "Save JSON",
      tip_load: "Open JSON",
      tip_export_menu: "Export PNG / SVG",
      tip_export_crop: "Crop export: drag a crop box",
      tip_clear_crop: "Clear crop region",
      tip_preview: "Preview export (crop region if set)",
      tip_export_png: "Export PNG (Chrome/Edge: pick folder & name)",
      tip_export_svg: "Export SVG (Chrome/Edge: pick folder & name)",
      tip_hide_pts: "Hide vertex dots in PNG/SVG export (on by default)",
      tip_shortcuts: "Keyboard shortcuts (?)",
      tip_tool_select: "Select / move (V)",
      tip_tool_hand: "Pan: drag to move (Space or middle-drag also pans)",
      tip_tool_point: "Point (P)",
      tip_tool_line: "Segment (L)",
      tip_tool_circle: "Circle/arc: center → radius point (C)",
      tip_tool_ellipse: "Ellipse: center → horiz → vert radius; style via toolbar / S (E)",
      tip_tool_sector: "Sector/arc: center → start → end; toggle arc/sector in rail (A)",
      tip_tool_label: "Label: click vertex for dialog (RMB = Select)",
      tip_sector_bar: "Arc = arc only; sector = arc + two radii",
      tip_sector_arc: "Draw arc only",
      tip_sector_pie: "Sector (arc + two radii)",
      tip_tool_intersect: "Intersection of two lines",
      tip_tool_midTick: "Midpoint: create midpoint + label (M)",
      tip_tool_ratio: "Ratio point (R)",
      tip_tool_horizontal: "Horizontal: pick a point, drag left/right for length (H)",
      tip_tool_perpendicular: "Perpendicular: pick a point, drag down for length",
      tip_tool_foot: "Foot of perpendicular: point, then line/segment",
      hint_foot: "Click a point, then a segment to drop a perpendicular",
      foot_need_point: "Click an existing point first",
      foot_need_segment: "Now click a segment",
      foot_on_line: "Point is already on the line",
      tip_tool_tangent: "Circle tangent: click on (or near) the circle, then drag for length; drag ends to adjust",
      hint_tangent: "Click on the circle (or near it), drag to set tangent length",
      tangent_need_circle: "Click a circle or a point on a circle",
      tangent_too_short: "Drag too short — cancelled",
      tip_tool_coord: "Axes: click origin; optional curves",
      tip_tool_rightAngle: "Right-angle mark",
      tip_tool_angleArc: "Angle arc mark (non-right angle)",
      tip_tool_reflex: "Reflex angle: arc mark >180°",
      tip_tool_parallel: "Parallel mark: click segment (single/double via toolbar or G)",
      tip_tool_equal: "Equal-length mark: click segment (single/double via toolbar or G)",
      tip_mark_bar: "Single/double marks and flip",
      tip_mark_single: "Single chevron/tick (G)",
      tip_mark_double: "Double chevron/tick (G)",
      tip_mark_flip: "Flip mark (select parallel/equal mark first)",
      tip_tool_length: "Segment length label (e.g. 6)",
      tip_tool_fill: "Fill: polygon / sector / segment / path; float for mode & swatches (I)",
      tip_preview_crop: "Close, then drag a crop box",
      tip_preview_clear_crop: "Back to auto crop of whole figure",
      tip_preview_png: "Save PNG (Chrome/Edge: pick folder & name)",
      tip_preview_svg: "Save SVG (Chrome/Edge: pick folder & name)",
      tip_open_recent: "Open this entry",
      tip_del_tpl: "Delete this template",
      tip_insert_tpl: "Insert “{name}”",
      aria_toolbar_props: "Properties and files",
      aria_toolbar_tools: "Drawing tools",
      aria_canvas: "Drawing canvas",
      aria_mark_size: "Mark size",
      aria_label_size: "Label size",
      aria_grid_mode: "Grid style",
      aria_add_curve: "Add curve type",
      hint_idle: "RMB Select⇄prev tool · middle/Space pan · wheel zoom · Esc cancel · ? shortcuts",
      title_doc: "Simple Diagram · v13.6.0",
      shortcuts_title: "Keyboard shortcuts (editable)",
      shortcuts_note: "Click “Edit”, then press a key. Conflicts show in red. Ctrl / Space / Delete / Esc stay fixed.",
      shortcuts_pointer_note: "Pointer: right-click toggles Select ↔ previous tool (from a tool → Select and cancel draft; already on Select → restore last non-select tool). Middle-drag pans (same as Space / Hand). No browser context menu on the canvas. While Select is active, + (or = / Numpad +) also restores the previous tool.",
      shortcuts_reset: "Reset defaults",
      btn_close: "Close",
      whats_new_title: "What’s new",
      attr_credit: "Simple Diagram · Wilson Li · MIT",
      attr_credit_tip: "License & attribution (open ? for details)",
      attr_help: "Free to use, copy, and modify. Please keep attribution: “Simple Diagram” by Wilson Li — and the GitHub link.",
    },
  };

  function t(key) {
    const pack = I18N[uiLang] || I18N.zh;
    if (pack[key] != null) return pack[key];
    if (I18N.zh[key] != null) return I18N.zh[key];
    return key;
  }

  function syncToolNamesLang() {
    for (const k of Object.keys(TOOL_NAMES)) {
      const ik = "tool_" + k;
      if (I18N.zh[ik] || I18N.en[ik]) TOOL_NAMES[k] = t(ik);
    }
  }

  function applyChromeLang() {
    syncToolNamesLang();
    document.documentElement.lang = uiLang === "en" ? "en" : "zh-Hant";
    document.title = t("title_doc");
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (!k) return;
      const val = t(k);
      if (val && val !== k) el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const k = el.getAttribute("data-i18n-title");
      if (k) el.title = t(k);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const k = el.getAttribute("data-i18n-aria");
      if (k) el.setAttribute("aria-label", t(k));
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const k = el.getAttribute("data-i18n-html");
      if (!k) return;
      const val = t(k);
      if (val && val !== k) el.innerHTML = val;
    });
    const mapId = {
      btnTemplateMenu: "btn_template",
      btnSaveTemplateMenu: "btn_save_tpl",
      btnRecentMenu: "btn_recent",
      btnCopy: "btn_copy",
      btnDelete: "btn_delete",
      btnClearAll: "btn_clear",
      btnJsonMenu: "btn_json_menu",
      btnPasteJson: "btn_paste_json",
      btnCopyJson: "btn_copy_json",
      btnCopyPngClipboard: "btn_copy_png_clip",
      btnSave: "btn_save",
      btnLoad: "btn_load",
      btnExportMenu: "btn_export_menu",
      btnExportCrop: "btn_export_crop",
      btnClearExportCrop: "btn_clear_crop",
      btnExportPreview: "btn_preview",
      btnRestoreBackup: "btn_restore_backup",
    };
    for (const [id, key] of Object.entries(mapId)) {
      const el = document.getElementById(id);
      if (el) el.textContent = t(key);
    }
    const recentTitles = document.querySelectorAll("#recentMenu .menu-section-title");
    if (recentTitles[0]) recentTitles[0].textContent = t("menu_recent");
    if (recentTitles[1]) recentTitles[1].textContent = t("menu_backup");
    const customEmpty = document.getElementById("customTplEmpty");
    if (customEmpty) customEmpty.textContent = t("empty_custom_tpl");
    const recentEmptyEl = document.getElementById("recentEmpty");
    if (recentEmptyEl) recentEmptyEl.textContent = t("empty_recent");
    const raSel = document.getElementById("rightAngleSizeSelect");
    if (raSel && raSel.options.length >= 4) {
      raSel.options[0].textContent = t("size_s");
      raSel.options[1].textContent = t("size_m");
      raSel.options[2].textContent = t("size_l");
      raSel.options[3].textContent = t("size_xl");
    }
    document.querySelectorAll("[data-mark-group='0']").forEach((b) => { b.textContent = t("mark_single"); });
    document.querySelectorAll("[data-mark-group='1']").forEach((b) => { b.textContent = t("mark_double"); });
    const flip = document.getElementById("btnFlipMark");
    if (flip) flip.textContent = t("mark_flip");
    document.querySelectorAll("[data-sector-mode='arc']").forEach((b) => { b.textContent = t("sector_arc"); });
    document.querySelectorAll("[data-sector-mode='sector']").forEach((b) => { b.textContent = t("sector_pie"); });
    const zhBtn = document.getElementById("btnLangZh");
    const enBtn = document.getElementById("btnLangEn");
    if (zhBtn) zhBtn.classList.toggle("active", uiLang === "zh");
    if (enBtn) enBtn.classList.toggle("active", uiLang === "en");
    const dseSearchEl = document.getElementById("dseSearch");
    if (dseSearchEl) dseSearchEl.placeholder = t("dse_search_ph");
    renderDseResults();
    renderRecentMenu();
    refreshBuiltinTemplateMenu();
    refreshCustomTemplateMenu();
    syncPastePngButton();
    syncPasteJsonApplyButton();
    updateStatus();
  }

  function setUiLang(lang) {
    uiLang = lang === "en" ? "en" : "zh";
    try { lsSet(LS_LANG, uiLang); } catch (_) {}
    applyChromeLang();
  }

  /** @type {{kind:string,x?:number,y?:number,x1?:number,y1?:number,x2?:number,y2?:number,label?:string}[]} */
  let alignGuides = [];
  let previousTool = "select";
  /** Last non-select tool (for Select + `+` restore after right-click→select). */
  let lastNonSelectTool = null;
  let currentDocName = "simple-diagram.json";
  let autosaveTimer = null;
  let shortcutListenId = null;
  /** Signature of last explicitly clean doc (save / load / restore / empty boot). */
  let cleanContentSig = "";

  const DEFAULT_SHORTCUTS = {
    tool_select: "v",
    tool_point: "p",
    tool_line: "l",
    tool_horizontal: "h",
    tool_circle: "c",
    tool_ellipse: "e",
    tool_sector: "a",
    tool_fill: "i",
    tool_shape: "b",
    tool_circlePart: "t",
    tool_midTick: "m",
    tool_ratio: "r",
    tool_hand: " ",
    flip_mark: "f",
    cycle_mark: "g",
    cycle_style: "s",
    prev_tool: "q",
    open_shortcuts: "?",
  };
  const SHORTCUT_LABELS = {
    tool_select: "選取工具",
    tool_point: "點工具",
    tool_line: "線段工具",
    tool_horizontal: "水平線工具",
    tool_circle: "圓／弧工具",
    tool_ellipse: "橢圓工具",
    tool_sector: "扇形／弧工具",
    tool_fill: "填色工具",
    tool_shape: "圖形工具",
    tool_circlePart: "圓件（弦／徑）",
    tool_midTick: "中點工具",
    tool_ratio: "比例工具",
    tool_hand: "手掌（空白鍵／中鍵拖曳）",
    flip_mark: "記號翻面",
    cycle_mark: "單／雙記號或弧｜扇",
    cycle_style: "循環線型",
    prev_tool: "上一個工具",
    open_shortcuts: "快捷鍵面板",
  };
  let shortcuts = { ...DEFAULT_SHORTCUTS };
  try {
    const raw = lsGet(LS_SHORTCUTS);
    if (raw) {
      const o = JSON.parse(raw);
      for (const k of Object.keys(DEFAULT_SHORTCUTS)) {
        if (typeof o[k] === "string" && o[k]) shortcuts[k] = o[k].toLowerCase();
      }
    }
  } catch (_) {}

  function edInk(highlight) {
    if (highlight) return darkCanvas ? "#7ec8f0" : "#1a4a6e";
    return darkCanvas ? "#e6e8eb" : "#111";
  }
  /** Solution layer. Omitted role is question and always draws. */
  function solutionShown(el) {
    if (!el || el.role !== "solution") return true;
    if (layers.solutionShow === false) return false;
    const max = Number(layers.solutionMaxStep);
    if (!Number.isInteger(max) || max <= 0) return true;
    const step = Number(el.solutionStep);
    if (!Number.isInteger(step) || step <= 0) return true;
    return step <= max;
  }
  /** Explicit color wins. Solution without a color is red (lighter on a dark canvas). */
  function inkFor(el, highlight) {
    if (el && el.color != null && String(el.color).trim() !== "") return String(el.color).trim();
    if (el && el.role === "solution") return darkCanvas ? "#f87171" : "#dc2626";
    return edInk(highlight);
  }
  /** White SVG/PNG ink. Export stays on paper even when the editor canvas is dark. */
  function paperInk(el) {
    if (el && el.color != null && String(el.color).trim() !== "") return String(el.color).trim();
    if (el && el.role === "solution") return "#dc2626";
    return "#111";
  }
  function normalizeFillPatternLocal(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (s === "hatch" || s === "hatched" || s === "stripe" || s === "stripes") return "hatch";
    if (s === "hatch-rev" || s === "hatch_rev" || s === "backslash" || s === "reverse") return "hatch-rev";
    if (s === "crosshatch" || s === "cross-hatch" || s === "cross") return "crosshatch";
    if (s === "stipple" || s === "dots" || s === "dotted") return "stipple";
    if (s === "water" || s === "liquid" || s === "waves") return "water";
    if (s === "vertical" || s === "vert") return "vertical";
    return "solid";
  }
  function fillPaint(fill, dark) {
    const hatch = normalizeFillPatternLocal(fill && fill.pattern) !== "solid";
    const explicit = fill && fill.color != null && String(fill.color).trim() !== "";
    const opacityGiven =
      fill && fill.opacity != null && fill.opacity !== "" && Number.isFinite(Number(fill.opacity));
    if (explicit) {
      return {
        color: String(fill.color).trim(),
        opacity: opacityGiven ? Number(fill.opacity) : hatch ? 1 : 0.2,
        hatch,
      };
    }
    if (fill && fill.role === "solution") {
      return {
        color: dark ? "#f87171" : "#dc2626",
        opacity: opacityGiven ? Number(fill.opacity) : hatch ? 1 : 0.25,
        hatch,
      };
    }
    return {
      color: hatch ? "#111111" : "#666666",
      opacity: opacityGiven ? Number(fill.opacity) : hatch ? 1 : 0.2,
      hatch,
    };
  }
  function edPaper() {
    return darkCanvas ? "#1e2329" : "#ffffff";
  }
  function edGridStroke() {
    return darkCanvas ? "rgba(255,255,255,0.12)" : "rgba(0, 0, 0, 0.16)";
  }
  function edHalo() {
    return darkCanvas ? "#1e2329" : "#ffffff";
  }
  function applyDarkCanvasClass() {
    document.body.classList.toggle("dark-canvas", !!darkCanvas);
    if (btnThemeDay) {
      btnThemeDay.classList.toggle("active", !darkCanvas);
      btnThemeDay.setAttribute("aria-pressed", darkCanvas ? "false" : "true");
    }
    if (btnThemeNight) {
      btnThemeNight.classList.toggle("active", !!darkCanvas);
      btnThemeNight.setAttribute("aria-pressed", darkCanvas ? "true" : "false");
    }
  }
  applyDarkCanvasClass();

  function setDarkCanvas(on) {
    darkCanvas = !!on;
    try {
      lsSet(LS_DARK, darkCanvas ? "1" : "0");
    } catch (_) {}
    applyDarkCanvasClass();
    draw();
  }

  /** Rail width: narrow → 2 cols, default/wide → 3 cols. Persisted in localStorage. */
  const RAIL_WIDTH_MIN = 108;
  const RAIL_WIDTH_MAX = 240;
  const RAIL_WIDTH_2COL = 138;

  function railColsForWidth(px) {
    return px < RAIL_WIDTH_2COL ? 2 : 3;
  }

  function applyRailWidth(px, persist) {
    if (!toolRailEl) return;
    const tb = 1.2;
    const minPx = Math.round(RAIL_WIDTH_MIN * tb);
    const maxPx = Math.round(RAIL_WIDTH_MAX * tb);
    const w = Math.round(Math.min(maxPx, Math.max(minPx, Number(px) || minPx)));
    const cols = railColsForWidth(w / tb);
    toolRailEl.style.width = w + "px";
    toolRailEl.style.setProperty("--rail-cols", String(cols));
    toolRailEl.dataset.railCols = String(cols);
    if (railResizeEl) {
      railResizeEl.setAttribute("aria-valuenow", String(w));
      railResizeEl.setAttribute("aria-valuemin", String(minPx));
      railResizeEl.setAttribute("aria-valuemax", String(maxPx));
    }
    if (persist) {
      try {
        lsSet(LS_RAIL_WIDTH, String(w));
      } catch (_) {}
    }
  }

  function readRailWidthPref() {
    try {
      const raw = lsGet(LS_RAIL_WIDTH);
      const n = Number(raw);
      if (Number.isFinite(n) && n >= RAIL_WIDTH_MIN) return n;
    } catch (_) {}
    return null;
  }

  function initRailResize() {
    const pref = readRailWidthPref();
    if (pref != null) applyRailWidth(pref, false);
    else if (toolRailEl) {
      const w = toolRailEl.getBoundingClientRect().width || Math.round(180 * 1.2);
      applyRailWidth(w, false);
    }
    if (!railResizeEl || !toolRailEl) return;
    let dragging = false;
    let startX = 0;
    let startW = 0;
    const onMove = (e) => {
      if (!dragging) return;
      const dx = (e.clientX || 0) - startX;
      applyRailWidth(startW + dx, false);
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      railResizeEl.classList.remove("is-dragging");
      document.body.classList.remove("is-rail-resizing");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const w = toolRailEl.getBoundingClientRect().width;
      applyRailWidth(w, true);
    };
    railResizeEl.addEventListener("pointerdown", (e) => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      startX = e.clientX || 0;
      startW = toolRailEl.getBoundingClientRect().width;
      railResizeEl.classList.add("is-dragging");
      document.body.classList.add("is-rail-resizing");
      try {
        railResizeEl.setPointerCapture(e.pointerId);
      } catch (_) {}
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
    railResizeEl.addEventListener("dblclick", () => {
      applyRailWidth(Math.round(156 * 1.2), true);
    });
  }

  function readGridModePref() {
    try {
      const m = lsGet(LS_GRID_MODE);
      if (m === "square" || m === "triangle") return m;
    } catch (_) {}
    return DEFAULT_GRID_MODE;
  }
  function writeGridModePref(mode) {
    try {
      lsSet(LS_GRID_MODE, mode);
    } catch (_) {}
  }
  function syncGridModeUI() {
    if (gridModeSelect) gridModeSelect.value = gridMode;
  }
  function syncViewOptionUI() {
    if (chkGridSnap) chkGridSnap.checked = !!gridSnap;
    if (chkHideExportPoints) chkHideExportPoints.checked = !!hideExportPoints;
    syncGridModeUI();
  }
  /** Reset view/export options to product defaults (not geometry). */
  function applyDocumentViewDefaults() {
    gridSnap = DEFAULT_GRID_SNAP;
    hideExportPoints = DEFAULT_HIDE_EXPORT_POINTS;
    gridMode = DEFAULT_GRID_MODE;
    writeGridModePref(gridMode);
    syncViewOptionUI();
  }
  // First load: product defaults for snap/hide-points; grid mode from pref (default triangle).
  gridMode = readGridModePref();
  writeGridModePref(gridMode);
  syncViewOptionUI();

  let history = [];
  let histIndex = -1;
  const HIST_MAX = 80;

  let pendingLabelPoint = null;
  let pendingRatioSeg = null;
  let pendingArcLabelId = null; // angle arc id awaiting / editing label

  function setSelection(items) {
    selection = items ? items.filter(Boolean) : [];
    selected = selection.length ? selection[selection.length - 1] : null;
    syncToolbarFromSelection();
    syncFillPresetUI();
    syncContextualFloats();
  }
  function isSelected(type, id) {
    return selection.some((s) => s.type === type && s.id === id);
  }
  function toggleSelect(item, additive) {
    if (!item) {
      if (!additive) setSelection([]);
      return;
    }
    if (additive) {
      const idx = selection.findIndex((s) => s.type === item.type && s.id === item.id);
      if (idx >= 0) selection = selection.filter((_, i) => i !== idx);
      else selection = [...selection, item];
      selected = selection.length ? selection[selection.length - 1] : null;
      syncToolbarFromSelection();
      syncFillPresetUI();
      syncContextualFloats();
    } else {
      setSelection([item]);
    }
  }

  /** Reflect primary selection in toolbar controls (no history). */
  function syncToolbarFromSelection() {
    if (!selected) return;
    if (selected.type === "segment") {
      const seg = segmentById(selected.id);
      if (seg) {
        lineStyle = seg.style || "solid";
        document.querySelectorAll(".style-btn").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.style === lineStyle);
        });
      }
    } else if (selected.type === "circle") {
      const cir = circles.find((c) => c.id === selected.id);
      if (cir) {
        lineStyle = circleStyle(cir);
        document.querySelectorAll(".style-btn").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.style === lineStyle);
        });
      }
    } else if (selected.type === "ellipse") {
      const el = ellipses.find((c) => c.id === selected.id);
      if (el) {
        lineStyle = ellipseStyle(el);
        document.querySelectorAll(".style-btn").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.style === lineStyle);
        });
      }
    } else if (selected.type === "sector") {
      const sec = sectors.find((c) => c.id === selected.id);
      if (sec) {
        lineStyle = sectorStyle(sec);
        document.querySelectorAll(".style-btn").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.style === lineStyle);
        });
        sectorMode = sec.mode === "sector" ? "sector" : "arc";
        syncSectorModeUI();
      }
    } else if (selected.type === "label") {
      const lab = labels.find((l) => l.id === selected.id);
      if (lab && labelSizeSelect) {
        labelSizeSelect.value = String(clampLabelSize(lab.size || DEFAULT_LABEL_SIZE));
      }
    } else if (selected.type === "rightAngle") {
      const ra = rightAngles.find((r) => r.id === selected.id);
      if (ra && rightAngleSizeSelect) {
        rightAngleSizeSelect.value = String(ra.size || DEFAULT_RA_SIZE);
      }
      if (ra) {
        rightAngleDrawMode = ra.mode === "3d" || ra.skew === true ? "3d" : "2d";
        document.querySelectorAll("[data-ra-mode]").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.raMode === rightAngleDrawMode);
        });
      }
    } else if (selected.type === "angleArc") {
      const arc = angleArcs.find((a) => a.id === selected.id);
      if (arc && rightAngleSizeSelect) {
        rightAngleSizeSelect.value = String(arc.size || DEFAULT_RA_SIZE);
      }
      if (arc) {
        activeArcGroup = arc.group ? 1 : 0;
        syncMarkGroupUI();
      }
    } else if (selected.type === "parallelMark") {
      const m = parallelMarks.find((x) => x.id === selected.id);
      if (m) {
        activeParallelGroup = m.group ? 1 : 0;
        syncMarkGroupUI();
      }
    } else if (selected.type === "equalMark") {
      const m = equalMarks.find((x) => x.id === selected.id);
      if (m) {
        activeEqualGroup = m.group ? 1 : 0;
        syncMarkGroupUI();
      }
    } else if (selected.type === "lengthLabel") {
      syncLengthFloatUI();
    } else if (selected.type === "fill") {
      const f = fills.find((x) => x.id === selected.id);
      if (f) {
        const match = FILL_PRESETS.find(
          (p) => p.color === f.color && Math.abs(p.opacity - f.opacity) < 0.001
        );
        if (match) activeFillKey = match.key;
        syncFillPresetUI();
      }
    }
  }

  /** Select every object whose id is not in beforeSets. */
  function selectCreatedSince(before) {
    const items = [];
    for (const p of points) {
      if (!before.points.has(p.id)) items.push({ type: "point", id: p.id });
    }
    for (const s of segments) {
      if (!before.segments.has(s.id)) items.push({ type: "segment", id: s.id });
    }
    for (const l of labels) {
      if (!before.labels.has(l.id)) items.push({ type: "label", id: l.id });
    }
    for (const r of rightAngles) {
      if (!before.rightAngles.has(r.id)) items.push({ type: "rightAngle", id: r.id });
    }
    for (const a of angleArcs) {
      if (!before.angleArcs.has(a.id)) items.push({ type: "angleArc", id: a.id });
    }
    for (const m of parallelMarks) {
      if (!before.parallelMarks.has(m.id)) items.push({ type: "parallelMark", id: m.id });
    }
    for (const m of equalMarks) {
      if (!before.equalMarks.has(m.id)) items.push({ type: "equalMark", id: m.id });
    }
    for (const m of lengthLabels) {
      if (!before.lengthLabels.has(m.id)) items.push({ type: "lengthLabel", id: m.id });
    }
    for (const c of circles) {
      if (!before.circles.has(c.id)) items.push({ type: "circle", id: c.id });
    }
    for (const el of ellipses) {
      if (!before.ellipses.has(el.id)) items.push({ type: "ellipse", id: el.id });
    }
    for (const sec of sectors) {
      if (!before.sectors.has(sec.id)) items.push({ type: "sector", id: sec.id });
    }
    for (const f of fills) {
      if (!before.fills.has(f.id)) items.push({ type: "fill", id: f.id });
    }
    setSelection(items);
  }

  function snapshotIdSets() {
    return {
      points: new Set(points.map((p) => p.id)),
      segments: new Set(segments.map((s) => s.id)),
      labels: new Set(labels.map((l) => l.id)),
      rightAngles: new Set(rightAngles.map((r) => r.id)),
      angleArcs: new Set(angleArcs.map((a) => a.id)),
      parallelMarks: new Set(parallelMarks.map((m) => m.id)),
      equalMarks: new Set(equalMarks.map((m) => m.id)),
      lengthLabels: new Set(lengthLabels.map((m) => m.id)),
      circles: new Set(circles.map((c) => c.id)),
      ellipses: new Set(ellipses.map((e) => e.id)),
      sectors: new Set(sectors.map((s) => s.id)),
      fills: new Set(fills.map((f) => f.id)),
    };
  }

  // ——— Utils ———
  const uid = () =>
    "id_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  function clampLabelSize(n) {
    n = Number(n);
    if (!Number.isFinite(n)) return DEFAULT_LABEL_SIZE;
    return Math.min(LABEL_SIZE_MAX, Math.max(LABEL_SIZE_MIN, Math.round(n)));
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function screenToWorld(sx, sy) {
    return { x: (sx - view.x) / view.scale, y: (sy - view.y) / view.scale };
  }

  function worldToScreen(wx, wy) {
    return { x: wx * view.scale + view.x, y: wy * view.scale + view.y };
  }

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function pointById(id) {
    return points.find((p) => p.id === id);
  }

  function segmentById(id) {
    return segments.find((s) => s.id === id);
  }

  /** Snap only to rectangular lattice vertices (cell corners). Never mid-edge / diagonal. */
  function applyGrid(wx, wy) {
    if (!gridSnap) return { x: wx, y: wy };
    const s = GRID_SIZE;
    return {
      x: Math.round(wx / s) * s,
      y: Math.round(wy / s) * s,
    };
  }

  function gridBounds(viewW, viewH) {
    const tl = screenToWorld(0, 0);
    const br = screenToWorld(viewW, viewH);
    const s = GRID_SIZE;
    return {
      s,
      x0: Math.floor(tl.x / s) * s,
      y0: Math.floor(tl.y / s) * s,
      x1: br.x + s,
      y1: br.y + s,
    };
  }

  function strokeGridLattice(viewW, viewH, g) {
    for (let x = g.x0; x <= g.x1; x += g.s) {
      const sx = worldToScreen(x, 0).x;
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, viewH);
    }
    for (let y = g.y0; y <= g.y1; y += g.s) {
      const sy = worldToScreen(0, y).y;
      ctx.moveTo(0, sy);
      ctx.lineTo(viewW, sy);
    }
  }

  /** Plain square / rectangular grid (no diagonals). */
  function drawSquareGrid(viewW, viewH) {
    const g = gridBounds(viewW, viewH);
    ctx.strokeStyle = edGridStroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    strokeGridLattice(viewW, viewH, g);
    ctx.stroke();
  }

  /** Rectangular lattice + BL→TR diagonal in every cell (guide only). */
  function drawTriangleGrid(viewW, viewH) {
    const g = gridBounds(viewW, viewH);
    ctx.strokeStyle = edGridStroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    strokeGridLattice(viewW, viewH, g);
    for (let x = g.x0; x < g.x1; x += g.s) {
      for (let y = g.y0; y < g.y1; y += g.s) {
        const a = worldToScreen(x, y + g.s);
        const b = worldToScreen(x + g.s, y);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
    }
    ctx.stroke();
  }

  function drawActiveGrid(viewW, viewH) {
    // Visibility is layers.gridShow only (snap uses gridSnap independently).
    if (!layers.gridShow) return;
    if (gridMode === "triangle") drawTriangleGrid(viewW, viewH);
    else drawSquareGrid(viewW, viewH);
  }

  function snapWorld(wx, wy, excludeId) {
    const g = applyGrid(wx, wy);
    wx = g.x;
    wy = g.y;
    const thresh = SNAP_PX / view.scale;
    let best = null;
    let bestD = thresh;
    for (const p of points) {
      if (excludeId && p.id === excludeId) continue;
      const d = dist(p, { x: wx, y: wy });
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  /** Project onto nearest segment within snap radius. */
  function snapToSegment(wx, wy) {
    const thresh = SNAP_PX / view.scale;
    let best = null;
    let bestD = thresh;
    for (const seg of segments) {
      const a = pointById(seg.a);
      const b = pointById(seg.b);
      if (!a || !b) continue;
      const proj = projectPointToSegment({ x: wx, y: wy }, a, b);
      const d = dist({ x: wx, y: wy }, proj);
      if (d < bestD) {
        bestD = d;
        best = {
          kind: "segment",
          x: proj.x,
          y: proj.y,
          t: proj.t,
          segmentId: seg.id,
          aId: seg.a,
          bId: seg.b,
          d,
        };
      }
    }
    return best;
  }

  /** Project onto nearest circle circumference within snap radius. */
  function snapToCircle(wx, wy) {
    const thresh = SNAP_PX / view.scale;
    let best = null;
    let bestD = thresh;
    for (const cir of circles) {
      const c = pointById(cir.centerId);
      const thr = pointById(cir.throughId);
      if (!c || !thr) continue;
      const r = dist(c, thr);
      if (r < 1e-9) continue;
      const dx = wx - c.x;
      const dy = wy - c.y;
      const distC = Math.hypot(dx, dy);
      // Distance from click to circumference
      const d = Math.abs(distC - r);
      if (d >= bestD) continue;
      let px, py;
      if (distC < 1e-9) {
        // At center: pick through-point direction
        const ux = thr.x - c.x;
        const uy = thr.y - c.y;
        const len = Math.hypot(ux, uy) || 1;
        px = c.x + (ux / len) * r;
        py = c.y + (uy / len) * r;
      } else {
        px = c.x + (dx / distC) * r;
        py = c.y + (dy / distC) * r;
      }
      bestD = d;
      best = {
        kind: "circle",
        x: px,
        y: py,
        circleId: cir.id,
        centerId: cir.centerId,
        throughId: cir.throughId,
        d,
      };
    }
    return best;
  }

  /** Project onto nearest axis-aligned ellipse rim within snap radius. */
  function snapToEllipse(wx, wy) {
    const thresh = SNAP_PX / view.scale;
    let best = null;
    let bestD = thresh;
    for (const el of ellipses) {
      const dims = ellipseDims(el);
      if (!dims) continue;
      const { c, rx, ry } = dims;
      if (rx < 1e-9 || ry < 1e-9) continue;
      const nx = (wx - c.x) / rx;
      const ny = (wy - c.y) / ry;
      const len = Math.hypot(nx, ny);
      let px, py;
      if (len < 1e-9) {
        px = c.x + rx;
        py = c.y;
      } else {
        px = c.x + (nx / len) * rx;
        py = c.y + (ny / len) * ry;
      }
      const d = Math.hypot(wx - px, wy - py);
      if (d >= bestD) continue;
      bestD = d;
      best = {
        kind: "ellipse",
        x: px,
        y: py,
        ellipseId: el.id,
        centerId: el.centerId,
        d,
      };
    }
    return best;
  }

  /** Project onto nearest sector/arc rim within snap radius. */
  function snapToSector(wx, wy) {
    const thresh = SNAP_PX / view.scale;
    let best = null;
    let bestD = thresh;
    for (const sec of sectors) {
      const g = sectorGeom(sec);
      if (!g) continue;
      const dx = wx - g.c.x;
      const dy = wy - g.c.y;
      const distC = Math.hypot(dx, dy);
      let px, py, ang;
      if (distC < 1e-9) {
        ang = g.a0;
        px = g.c.x + Math.cos(ang) * g.r;
        py = g.c.y + Math.sin(ang) * g.r;
      } else {
        ang = Math.atan2(dy, dx);
        px = g.c.x + (dx / distC) * g.r;
        py = g.c.y + (dy / distC) * g.r;
      }
      if (!angleOnMinorArc(ang, g.a0, g.delta)) continue;
      const d = Math.hypot(wx - px, wy - py);
      if (d >= bestD) continue;
      bestD = d;
      best = {
        kind: "sector",
        x: px,
        y: py,
        sectorId: sec.id,
        centerId: sec.centerId,
        d,
      };
    }
    return best;
  }

  /** Nearest of segment / circle / ellipse / sector snaps (whichever closer). */
  function snapToSegmentOrCircle(wx, wy) {
    const candidates = [
      snapToSegment(wx, wy),
      snapToCircle(wx, wy),
      snapToEllipse(wx, wy),
      snapToSector(wx, wy),
    ].filter(Boolean);
    if (!candidates.length) return null;
    candidates.sort((a, b) => a.d - b.d);
    return candidates[0];
  }

  function ellipseDims(el) {
    const c = pointById(el.centerId);
    const px = pointById(el.rxId);
    const py = pointById(el.ryId);
    if (!c || !px || !py) return null;
    return {
      c,
      rx: Math.abs(px.x - c.x) || Math.hypot(px.x - c.x, px.y - c.y),
      ry: Math.abs(py.y - c.y) || Math.hypot(py.x - c.x, py.y - c.y),
    };
  }

  function ellipseStyle(el) {
    return el.style || "solid";
  }

  function sectorStyle(sec) {
    return sec.style || "solid";
  }

  function syncSectorModeUI() {
    document.querySelectorAll("[data-sector-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.sectorMode === sectorMode);
    });
    syncContextualFloats();
  }

  function setSectorMode(mode) {
    sectorMode = mode === "sector" ? "sector" : "arc";
    syncSectorModeUI();
    if (tool === "sector") updateStatus();
  }

  function fillPresetByKey(key) {
    return FILL_PRESETS.find((p) => p.key === key) || FILL_PRESETS[1];
  }

  function activeFillStyle() {
    const p = fillPresetByKey(activeFillKey);
    return { color: p.color, opacity: p.opacity };
  }

  function mouseFillPreviewColor() {
    if (drawRole === "solution" && !suspendDrawRole) return darkCanvas ? "#f87171" : "#dc2626";
    return activeFillStyle().color;
  }

  function hexToRgba(hex, opacity) {
    const h = String(hex || "#666666").replace("#", "");
    const full =
      h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h.padEnd(6, "0").slice(0, 6);
    const r = parseInt(full.slice(0, 2), 16) || 0;
    const g = parseInt(full.slice(2, 4), 16) || 0;
    const b = parseInt(full.slice(4, 6), 16) || 0;
    const a = Number.isFinite(Number(opacity)) ? Math.min(1, Math.max(0, Number(opacity))) : 0.2;
    return "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }

  function syncFillPresetUI() {
    document.querySelectorAll("[data-fill-key]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.fillKey === activeFillKey);
    });
    syncContextualFloats();
  }

  const STROKE_TOOLS = new Set([
    "line",
    "horizontal",
    "perpendicular",
    "tangent",
    "circlePart",
    "shape",
    "circle",
    "ellipse",
    "sector",
  ]);
  const STROKE_SEL_TYPES = new Set(["segment", "circle", "ellipse", "sector"]);
  const SIZE_TOOLS = new Set(["label", "rightAngle", "angleArc", "reflex"]);
  const SIZE_SEL_TYPES = new Set(["label", "rightAngle", "angleArc"]);

  const SECTOR_TOOLS = new Set(["sector"]);
  const MARK_MODE_TOOLS = new Set(["parallel", "equal", "angleArc"]);
  const MARK_SEL_TYPES = new Set(["parallelMark", "equalMark", "angleArc"]);
  const HELPER_HIT_TYPES = new Set([
    "midTick",
    "parallelMark",
    "equalMark",
    "rightAngle",
    "angleArc",
    "lengthLabel",
  ]);

  function selectionHasAlignableItems() {
    let n = 0;
    for (const s of selection) {
      if (s.type === "point" || s.type === "segment" || s.type === "fill") n++;
      else if (
        s.type === "circle" ||
        s.type === "ellipse" ||
        s.type === "sector" ||
        s.type === "label"
      )
        n++;
      if (n >= 2) return true;
    }
    return false;
  }

  /** Show/hide contextual floats beside the left rail. */
  function syncContextualFloats() {
    const styleFloat = document.getElementById("styleFloat");
    const fillFloat = document.getElementById("fillFloat");
    const sectorFloat = document.getElementById("sectorFloat");
    const markFloat = document.getElementById("markFloat");
    const lengthFloat = document.getElementById("lengthFloat");
    const shapeFloat = document.getElementById("shapeFloat");
    const circlePartFloat = document.getElementById("circlePartFloat");
    const alignFloat = document.getElementById("alignFloat");
    if (styleFloat) {
      const strokeSel = selection.some((s) => STROKE_SEL_TYPES.has(s.type));
      const sizeSel = selection.some((s) => SIZE_SEL_TYPES.has(s.type));
      const showStyle =
        STROKE_TOOLS.has(tool) ||
        SIZE_TOOLS.has(tool) ||
        (tool === "select" && (strokeSel || sizeSel));
      styleFloat.hidden = !showStyle;
    }
    if (fillFloat) {
      fillFloat.hidden = tool !== "fill";
    }
    if (sectorFloat) {
      const selSector = selection.some((s) => s.type === "sector");
      sectorFloat.hidden = !(SECTOR_TOOLS.has(tool) || (tool === "select" && selSector));
    }
    if (markFloat) {
      const selMark = selection.some((s) => MARK_SEL_TYPES.has(s.type));
      markFloat.hidden = !(MARK_MODE_TOOLS.has(tool) || (tool === "select" && selMark));
    }
    if (lengthFloat) {
      const selLen = selection.some((s) => s.type === "lengthLabel");
      lengthFloat.hidden = !(tool === "length" || (tool === "select" && selLen));
      if (!lengthFloat.hidden) syncLengthFloatUI();
    }
    if (shapeFloat) {
      shapeFloat.hidden = tool !== "shape";
    }
    if (circlePartFloat) {
      circlePartFloat.hidden = tool !== "circlePart";
    }
    if (alignFloat) {
      alignFloat.hidden = !(tool === "select" && selectionHasAlignableItems());
    }
    syncParityFloats();
  }

  function syncShapeModeUI() {
    document.querySelectorAll("[data-shape-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.shapeMode === shapeMode);
    });
    syncContextualFloats();
  }

  function setShapeMode(mode) {
    shapeMode = isShapeMode(mode) ? mode : "square";
    syncShapeModeUI();
    if (tool === "shape") updateStatus();
  }

  function syncCirclePartModeUI() {
    document.querySelectorAll("[data-circle-part]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.circlePart === circlePartMode);
    });
    syncContextualFloats();
  }

  function setCirclePartMode(mode) {
    if (mode === "diameter" || mode === "radius") circlePartMode = mode;
    else circlePartMode = "chord";
    syncCirclePartModeUI();
    if (tool === "circlePart") updateStatus();
  }

  function syncFillModeUI() {
    document.querySelectorAll("[data-fill-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.fillMode === fillMode);
    });
    syncContextualFloats();
  }

  function setFillMode(mode) {
    if (mode === "sector" || mode === "segment" || mode === "path") fillMode = mode;
    else fillMode = "polygon";
    draft = null;
    syncFillModeUI();
    if (tool === "fill") updateStatus();
    draw();
  }

  function syncLayersUI() {
    document.querySelectorAll("[data-layer-show]").forEach((el) => {
      const k = el.dataset.layerShow;
      if (k === "coords") el.checked = !!layers.coordsShow;
      else if (k === "helpers") el.checked = !!layers.helpersShow;
      else if (k === "solution") el.checked = layers.solutionShow !== false;
    });
    document.querySelectorAll("[data-layer-lock]").forEach((el) => {
      const k = el.dataset.layerLock;
      if (k === "coords") el.checked = !!layers.coordsLock;
      else if (k === "helpers") el.checked = !!layers.helpersLock;
    });
  }

  function applyLayersPatch(patch) {
    layers = { ...layers, ...patch };
    // Locking／隱藏 記號：取消已選標籤／記號（只能隨點線走，不可單獨拖）
    let nextSel = selection;
    if (layers.helpersLock || !layers.helpersShow) {
      nextSel = nextSel.filter((s) => !isHelpersLayerItem(s.type));
    }
    // Locking／隱藏 座標：取消已選座標圖（鎖定＝不可點選／拖移）
    if (layers.coordsLock || !layers.coordsShow) {
      nextSel = nextSel.filter((s) => s.type !== "coordPlot");
    }
    if (nextSel.length !== selection.length) setSelection(nextSel);
    syncLayersUI();
    draw();
    updateStatus();
  }

  function setFillPreset(key, applyToSelection) {
    const preset = fillPresetByKey(key);
    activeFillKey = preset.key;
    syncFillPresetUI();
    if (applyToSelection) {
      const targets = selection.filter((s) => s.type === "fill");
      if (targets.length) {
        pushHistory();
        for (const t of targets) {
          const f = fills.find((x) => x.id === t.id);
          if (f) {
            f.color = preset.color;
            f.opacity = preset.opacity;
          }
        }
        draw();
      }
    }
    if (tool === "fill") updateStatus();
  }

  function fillKindOf(fill) {
    if (!fill) return "polygon";
    if (
      fill.kind === "sector" ||
      fill.kind === "segment" ||
      fill.kind === "polyArc" ||
      fill.kind === "pathFill"
    ) {
      return fill.kind;
    }
    return "polygon";
  }

  function normalizeFillRecord(f) {
    if (!f || typeof f !== "object") return null;
    const kind = fillKindOf(f);
    const solution = f.role === "solution";
    const explicit = f.color != null && String(f.color).trim() !== "";
    const out = {
      id: typeof f.id === "string" ? f.id : uid(),
      kind,
      opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : solution ? 0.25 : 0.2,
    };
    if (solution) out.role = "solution";
    if (explicit) out.color = String(f.color).trim();
    else if (!solution) out.color = "#666666";
    const pat = normalizeFillPatternLocal(f.pattern);
    if (pat !== "solid") {
      out.pattern = pat;
      if (Number.isFinite(Number(f.hatchSpacing)) && Number(f.hatchSpacing) >= 2) {
        out.hatchSpacing = Number(f.hatchSpacing);
      }
    }
    if (kind === "pathFill") {
      const edges = [];
      if (Array.isArray(f.edges)) {
        for (const e of f.edges) {
          if (!e || typeof e !== "object") continue;
          if (e.type === "line" && e.a && e.b) {
            edges.push({ type: "line", a: String(e.a), b: String(e.b) });
          } else if (e.type === "arc" && e.centerId && e.from && e.to) {
            const edge = {
              type: "arc",
              centerId: String(e.centerId),
              from: String(e.from),
              to: String(e.to),
            };
            if (e.circleId) edge.circleId = String(e.circleId);
            edges.push(edge);
          }
        }
      }
      out.edges = edges;
      return out;
    }
    if (kind === "polygon") {
      out.pointIds = Array.isArray(f.pointIds) ? [...f.pointIds] : [];
      return out;
    }
    if (kind === "polyArc") {
      out.pointIds = Array.isArray(f.pointIds) ? [...f.pointIds] : [];
      if (f.centerId) out.centerId = f.centerId;
      if (f.startId) out.startId = f.startId;
      if (f.endId) out.endId = f.endId;
      if (f.circleId) out.circleId = f.circleId;
      return out;
    }
    if (kind === "sector") {
      if (f.centerId) out.centerId = f.centerId;
      if (f.startId) out.startId = f.startId;
      if (f.endId) out.endId = f.endId;
      if (f.circleId) out.circleId = f.circleId;
      return out;
    }
    // segment (circular): prefer circleId; else keep centerId — never emit circleId: null
    if (f.startId) out.startId = f.startId;
    if (f.endId) out.endId = f.endId;
    if (f.circleId) out.circleId = f.circleId;
    else if (f.centerId) out.centerId = f.centerId;
    return out;
  }

  /** Geometry fingerprint for fill dedupe on save (ignores id). */
  function fillSaveSignature(f) {
    if (!f) return "";
    const kind = fillKindOf(f);
    const base = [
      kind,
      f.role === "solution" ? "solution" : "",
      f.color || "",
      Number(f.opacity),
      f.pattern || "solid",
      f.hatchSpacing || "",
    ];
    if (kind === "pathFill") return JSON.stringify(base.concat([f.edges || []]));
    if (kind === "polygon") return JSON.stringify(base.concat([f.pointIds || []]));
    if (kind === "polyArc") {
      return JSON.stringify(
        base.concat([f.pointIds || [], f.centerId || "", f.startId || "", f.endId || "", f.circleId || ""])
      );
    }
    return JSON.stringify(
      base.concat([f.circleId || "", f.centerId || "", f.startId || "", f.endId || ""])
    );
  }

  /** Persist fills faithfully; drop broken legacy collapses; one fill per region. */
  function sanitizeFillsForSave(list) {
    const out = [];
    const seen = new Set();
    for (const raw of list || []) {
      const f = normalizeFillRecord(raw);
      if (!f) continue;
      const kind = f.kind;
      if (kind === "polygon" && (!Array.isArray(f.pointIds) || f.pointIds.length < 3)) continue;
      if (kind === "pathFill" && (!Array.isArray(f.edges) || f.edges.length < 2)) continue;
      if (kind === "polyArc" && (!Array.isArray(f.pointIds) || f.pointIds.length < 2)) continue;
      if ((kind === "sector" || kind === "segment") && !(f.startId && f.endId)) continue;
      if (kind === "sector" && !f.centerId) continue;
      if (kind === "segment" && !(f.circleId || f.centerId)) continue;
      const sig = fillSaveSignature(f);
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push(f);
    }
    return out;
  }

  function fillWorldPoints(fill) {
    if (!fill || fillKindOf(fill) !== "polygon" || !Array.isArray(fill.pointIds)) return null;
    const pts = [];
    for (const id of fill.pointIds) {
      const p = pointById(id);
      if (!p) return null;
      pts.push(p);
    }
    return pts.length >= 3 ? pts : null;
  }

  function fillSectorGeom(fill) {
    if (!fill || fillKindOf(fill) !== "sector") return null;
    const c = pointById(fill.centerId);
    const s = pointById(fill.startId);
    const e = pointById(fill.endId);
    if (!c || !s || !e) return null;
    const r = dist(c, s);
    if (r < 1e-9) return null;
    const a0 = Math.atan2(s.y - c.y, s.x - c.x);
    const a1 = Math.atan2(e.y - c.y, e.x - c.x);
    let delta = a1 - a0;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    return { c, s, e, r, a0, a1, delta, anticlockwise: delta < 0 };
  }

  function fillSegmentGeom(fill) {
    if (!fill || fillKindOf(fill) !== "segment") return null;
    let c = null;
    let r = 0;
    if (fill.circleId) {
      const cir = circles.find((x) => x.id === fill.circleId);
      const g = circleGeomBasic(cir);
      if (!g) return null;
      c = g.c;
      r = g.r;
    } else if (fill.centerId) {
      c = pointById(fill.centerId);
      const s0 = pointById(fill.startId);
      if (!c || !s0) return null;
      r = dist(c, s0);
    }
    const s = pointById(fill.startId);
    const e = pointById(fill.endId);
    if (!c || !s || !e || r < 1e-9) return null;
    const a0 = Math.atan2(s.y - c.y, s.x - c.x);
    const a1 = Math.atan2(e.y - c.y, e.x - c.x);
    let delta = a1 - a0;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    return { c, s, e, r, a0, a1, delta, anticlockwise: delta < 0 };
  }

  function pointInPolygon(wx, wy, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x;
      const yi = pts[i].y;
      const xj = pts[j].x;
      const yj = pts[j].y;
      const intersect =
        yi > wy !== yj > wy && wx < ((xj - xi) * (wy - yi)) / (yj - yi + 0) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function pointInFillSector(wx, wy, g) {
    if (!g) return false;
    const d = Math.hypot(wx - g.c.x, wy - g.c.y);
    if (d > g.r + 1e-9) return false;
    const ang = Math.atan2(wy - g.c.y, wx - g.c.x);
    return angleOnMinorArc(ang, g.a0, g.delta);
  }

  function pointInFillSegment(wx, wy, g) {
    if (!g) return false;
    const d = Math.hypot(wx - g.c.x, wy - g.c.y);
    if (d > g.r + 1e-9) return false;
    const cross =
      (g.e.x - g.s.x) * (wy - g.s.y) - (g.e.y - g.s.y) * (wx - g.s.x);
    const crossC =
      (g.e.x - g.s.x) * (g.c.y - g.s.y) - (g.e.y - g.s.y) * (g.c.x - g.s.x);
    // Minor segment is on the opposite side of the center relative to the chord
    if (cross * crossC > 0) return false;
    return true;
  }

  function pointInFill(fill, wx, wy) {
    const kind = fillKindOf(fill);
    if (kind === "sector") return pointInFillSector(wx, wy, fillSectorGeom(fill));
    if (kind === "segment") return pointInFillSegment(wx, wy, fillSegmentGeom(fill));
    if (kind === "pathFill" || kind === "polyArc") {
      // Hit-test in world space via a throwaway 2d context (no camera transform).
      try {
        const off = document.createElement("canvas").getContext("2d");
        if (off && buildFillPath(off, fill, (x, y) => ({ x, y }))) {
          return off.isPointInPath(wx, wy);
        }
      } catch (_) {
        /* fall through */
      }
      return false;
    }
    const pts = fillWorldPoints(fill);
    return !!(pts && pointInPolygon(wx, wy, pts));
  }

  function nearestFillHit(wx, wy) {
    for (let i = fills.length - 1; i >= 0; i--) {
      const f = fills[i];
      if (!solutionShown(f)) continue;
      if (pointInFill(f, wx, wy)) return f;
    }
    return null;
  }

  /**
   * Minor-arc samples at hypot(from − center), signed minor sweep.
   * Prefer the module (same function documentToSvg clips with) once it has loaded.
   * The first edge and a clockwise from→to each use their own radius and sweep.
   */
  function sampleMinorArcLocal(center, from, to) {
    if (!center || !from || !to) return null;
    const r = Math.hypot(from.x - center.x, from.y - center.y);
    if (!(r > 1e-9)) return null;
    const a0 = Math.atan2(from.y - center.y, from.x - center.x);
    const a1 = Math.atan2(to.y - center.y, to.x - center.x);
    const twoPi = Math.PI * 2;
    let delta = a1 - a0;
    delta -= twoPi * Math.floor((delta + Math.PI) / twoPi);
    if (delta <= -Math.PI) delta += twoPi;
    if (delta > Math.PI) delta -= twoPi;
    const steps = Math.max(16, Math.ceil((Math.abs(delta) * r) / 4));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (delta * i) / steps;
      pts.push({ x: center.x + r * Math.cos(a), y: center.y + r * Math.sin(a) });
    }
    return pts;
  }

  function minorArcWorldSamples(center, from, to) {
    if (diagramMod && typeof diagramMod.sampleMinorArc === "function") {
      return diagramMod.sampleMinorArc(center, from, to);
    }
    return sampleMinorArcLocal(center, from, to);
  }

  function fillOutlineWorld(fill) {
    if (diagramMod && typeof diagramMod.fillOutlinePoints === "function") {
      return diagramMod.fillOutlinePoints(fill, (id) => pointById(id), {
        circle: (id) => circles.find((c) => c.id === id),
      });
    }
    return null;
  }

  function buildFillPath(ctxOrC, fill, toS) {
    const kind = fillKindOf(fill);
    const begin = typeof ctxOrC.beginPath === "function";
    if (kind === "sector") {
      const g = fillSectorGeom(fill);
      if (!g) return false;
      const sc = toS(g.c.x, g.c.y);
      const ss = toS(g.s.x, g.s.y);
      const rScreen = Math.hypot(ss.x - sc.x, ss.y - sc.y);
      if (begin) ctxOrC.beginPath();
      ctxOrC.moveTo(sc.x, sc.y);
      ctxOrC.lineTo(ss.x, ss.y);
      ctxOrC.arc(sc.x, sc.y, rScreen, g.a0, g.a1, g.anticlockwise);
      ctxOrC.closePath();
      return true;
    }
    if (kind === "segment") {
      const g = fillSegmentGeom(fill);
      if (!g) return false;
      const sc = toS(g.c.x, g.c.y);
      const ss = toS(g.s.x, g.s.y);
      const rScreen = Math.hypot(ss.x - sc.x, ss.y - sc.y);
      if (begin) ctxOrC.beginPath();
      ctxOrC.moveTo(ss.x, ss.y);
      ctxOrC.arc(sc.x, sc.y, rScreen, g.a0, g.a1, g.anticlockwise);
      ctxOrC.closePath();
      return true;
    }
    if (kind === "pathFill" && Array.isArray(fill.edges) && fill.edges.length >= 2) {
      let started = false;
      if (begin) ctxOrC.beginPath();
      for (const e of fill.edges) {
        if (!e) return false;
        if (e.type === "line") {
          const a = pointById(e.a);
          const b = pointById(e.b);
          if (!a || !b) return false;
          const sa = toS(a.x, a.y);
          const sb = toS(b.x, b.y);
          if (!started) {
            ctxOrC.moveTo(sa.x, sa.y);
            started = true;
          }
          ctxOrC.lineTo(sb.x, sb.y);
        } else if (e.type === "arc") {
          const c = pointById(e.centerId);
          const s0 = pointById(e.from);
          const s1 = pointById(e.to);
          if (!c || !s0 || !s1) return false;
          const samples = minorArcWorldSamples(c, s0, s1);
          if (!samples || samples.length < 2) return false;
          let i0 = 0;
          if (!started) {
            const s = toS(samples[0].x, samples[0].y);
            ctxOrC.moveTo(s.x, s.y);
            started = true;
            i0 = 1;
          }
          for (let i = i0; i < samples.length; i++) {
            const s = toS(samples[i].x, samples[i].y);
            ctxOrC.lineTo(s.x, s.y);
          }
        } else {
          return false;
        }
      }
      if (!started) return false;
      ctxOrC.closePath();
      return true;
    }
    if (kind === "polyArc" && Array.isArray(fill.pointIds) && fill.pointIds.length >= 2) {
      const c = pointById(fill.centerId);
      const s0 = pointById(fill.startId);
      const s1 = pointById(fill.endId);
      if (!c || !s0 || !s1) return false;
      if (begin) ctxOrC.beginPath();
      for (let i = 0; i < fill.pointIds.length; i++) {
        const p = pointById(fill.pointIds[i]);
        if (!p) return false;
        const s = toS(p.x, p.y);
        if (i === 0) ctxOrC.moveTo(s.x, s.y);
        else ctxOrC.lineTo(s.x, s.y);
      }
      const a0 = Math.atan2(s0.y - c.y, s0.x - c.x);
      const a1 = Math.atan2(s1.y - c.y, s1.x - c.x);
      let delta = a1 - a0;
      while (delta <= -Math.PI) delta += Math.PI * 2;
      while (delta > Math.PI) delta -= Math.PI * 2;
      const sc = toS(c.x, c.y);
      const ss = toS(s0.x, s0.y);
      const rScreen = Math.hypot(ss.x - sc.x, ss.y - sc.y);
      ctxOrC.arc(sc.x, sc.y, rScreen, a0, a1, delta < 0);
      ctxOrC.closePath();
      return true;
    }
    const pts = fillWorldPoints(fill);
    if (!pts) return false;
    const s0 = toS(pts[0].x, pts[0].y);
    if (begin) ctxOrC.beginPath();
    ctxOrC.moveTo(s0.x, s0.y);
    for (let i = 1; i < pts.length; i++) {
      const s = toS(pts[i].x, pts[i].y);
      ctxOrC.lineTo(s.x, s.y);
    }
    ctxOrC.closePath();
    return true;
  }

  function drawFillShape(fill, selected, toScreenFn) {
    if (!solutionShown(fill)) return;
    const toS = toScreenFn || ((x, y) => worldToScreen(x, y));
    if (!buildFillPath(ctx, fill, toS)) return;
    const paint = fillPaint(fill, darkCanvas);
    const isHatch = paint.hatch;
    if (isHatch) {
      ctx.save();
      ctx.clip();
      const spacing = Math.max(4, (Number(fill.hatchSpacing) || 8) * Math.min(Math.max(view.scale, 0.7), 1.6));
      // Approximate screen bbox from clip via world polygon if available
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const outline = fillOutlineWorld(fill);
      const wpts = outline || fillWorldPoints(fill);
      if (wpts && wpts.length) {
        for (const p of wpts) {
          const s = toS(p.x, p.y);
          minX = Math.min(minX, s.x); minY = Math.min(minY, s.y);
          maxX = Math.max(maxX, s.x); maxY = Math.max(maxY, s.y);
        }
      } else {
        minX = 0; minY = 0; maxX = canvas.width; maxY = canvas.height;
      }
      const pat = normalizeFillPatternLocal(fill && fill.pattern);
      const prims = patternPrimitivesInRectScreen(minX, minY, maxX - minX, maxY - minY, pat, spacing);
      // Dark screen: remap default-dark hatch (#111/#000) to light slate; export stays paper ink
      const inkCol = hatchInkForScreen(paint.color);
      ctx.strokeStyle = inkCol;
      ctx.fillStyle = inkCol;
      ctx.globalAlpha = paint.opacity;
      ctx.lineWidth = Math.max(1, LINE_WIDTH * 0.85);
      ctx.setLineDash([]);
      for (const s of prims.lines) {
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }
      for (const d of prims.dots) {
        ctx.beginPath();
        ctx.arc(d.cx, d.cy, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = hexToRgba(paint.color, paint.opacity);
      ctx.fill();
    }
    if (selected) {
      if (!buildFillPath(ctx, fill, toS)) return;
      ctx.strokeStyle = darkCanvas ? "rgba(126,200,240,0.95)" : "rgba(42,122,176,0.9)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /**
   * Hatch stroke for screen canvas. Document keeps #111; dark mode remaps
   * unspecified / default-dark ink to a readable light slate.
   */
  function hatchInkForScreen(color) {
    const raw = color == null || color === "" ? "" : String(color).trim().toLowerCase();
    const isDefaultDark =
      !raw ||
      raw === "#111" ||
      raw === "#111111" ||
      raw === "#000" ||
      raw === "#000000" ||
      raw === "black";
    if (darkCanvas && isDefaultDark) return "#94a3b8";
    if (!raw) return "#111111";
    return String(color).trim();
  }

  /** Screen-space hatch lines (mirrors src/diagram/hatch.mjs for canvas). */
  function hatchStrokesInRectScreen(x, y, w, h, spacing, angleOpt) {
    const rw = Number(w), rh = Number(h);
    if (!(rw > 1e-6) || !(rh > 1e-6)) return [];
    const sp = Math.max(2, spacing || 8);
    const angle = Number.isFinite(Number(angleOpt)) ? Number(angleOpt) : -Math.PI / 4;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const nx = -dy, ny = dx;
    const corners = [[x, y], [x + rw, y], [x, y + rh], [x + rw, y + rh]];
    let minP = Infinity, maxP = -Infinity;
    for (const [cx, cy] of corners) {
      const p = cx * nx + cy * ny;
      if (p < minP) minP = p;
      if (p > maxP) maxP = p;
    }
    const strokes = [];
    for (let p = minP - sp; p <= maxP + sp + 1e-9; p += sp) {
      const qx = nx * p, qy = ny * p;
      const seg = clipLineToAabb(qx, qy, dx, dy, x, y, rw, rh);
      if (seg) strokes.push(seg);
    }
    return strokes;
  }
  /** Multi-pattern primitives in screen space (mirrors src/diagram/hatch.mjs patternPrimitivesInRect). */
  function patternPrimitivesInRectScreen(x, y, w, h, pattern, spacing) {
    const pat = normalizeFillPatternLocal(pattern);
    const rw = Number(w), rh = Number(h);
    if (!(rw > 1e-6) || !(rh > 1e-6) || pat === "solid") return { lines: [], dots: [] };
    const sp = Math.max(2, spacing || 8);
    if (pat === "hatch") return { lines: hatchStrokesInRectScreen(x, y, rw, rh, sp, -Math.PI / 4), dots: [] };
    if (pat === "hatch-rev") return { lines: hatchStrokesInRectScreen(x, y, rw, rh, sp, Math.PI / 4), dots: [] };
    if (pat === "crosshatch") {
      return {
        lines: hatchStrokesInRectScreen(x, y, rw, rh, sp, -Math.PI / 4).concat(
          hatchStrokesInRectScreen(x, y, rw, rh, sp, Math.PI / 4)
        ),
        dots: [],
      };
    }
    if (pat === "vertical") {
      const lines = [];
      for (let px = x + sp * 0.5; px <= x + rw - 1e-6; px += sp) {
        lines.push({ x1: px, y1: y, x2: px, y2: y + rh });
      }
      return { lines, dots: [] };
    }
    if (pat === "water") {
      const lines = [];
      const rowGap = Math.max(4, sp * 0.85);
      const dashLen = Math.max(4, sp * 1.1);
      const colGap = dashLen * 1.9;
      let row = 0;
      for (let py = y + rowGap * 0.6; py <= y + rh - 1e-6; py += rowGap) {
        const off = (row % 2) * (colGap * 0.5);
        for (let px = x - colGap + off; px <= x + rw; px += colGap) {
          const x1 = Math.max(x, px);
          const x2 = Math.min(x + rw, px + dashLen);
          if (x2 - x1 > 1) lines.push({ x1, y1: py, x2, y2: py });
        }
        row++;
      }
      return { lines, dots: [] };
    }
    if (pat === "stipple") {
      const dots = [];
      const step = Math.max(3.5, sp * 0.85);
      const r = Math.max(0.65, Math.min(1.6, step * 0.13));
      let row = 0;
      for (let py = y + step * 0.45; py <= y + rh - 1e-6; py += step) {
        const off = (row % 2) * (step * 0.5);
        for (let px = x + step * 0.35 + off; px <= x + rw - 1e-6; px += step) {
          dots.push({ cx: px, cy: py, r });
        }
        row++;
      }
      return { lines: [], dots };
    }
    return { lines: [], dots: [] };
  }
  function clipLineToAabb(px, py, dx, dy, x, y, w, h) {
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    let t0 = -Infinity, t1 = Infinity;
    const slabs = [[ux, px, x, x + w], [uy, py, y, y + h]];
    for (const [u, p, lo, hi] of slabs) {
      if (Math.abs(u) < 1e-12) {
        if (p < lo || p > hi) return null;
        continue;
      }
      let ta = (lo - p) / u, tb = (hi - p) / u;
      if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t0 > t1) return null;
    }
    if (!Number.isFinite(t0) || !Number.isFinite(t1) || t1 - t0 < 1e-9) return null;
    return { x1: px + ux * t0, y1: py + uy * t0, x2: px + ux * t1, y2: py + uy * t1 };
  }

  /** SVG path `d` for a fill (polygon / sector / segment / polyArc / pathFill). */
  function fillToSvgPath(fill, toS) {
    const kind = fillKindOf(fill);
    if (kind === "sector") {
      const g = fillSectorGeom(fill);
      if (!g) return null;
      const sc = toS(g.c.x, g.c.y);
      const ss = toS(g.s.x, g.s.y);
      const se = toS(g.e.x, g.e.y);
      const r = Math.hypot(ss.x - sc.x, ss.y - sc.y);
      const large = Math.abs(g.delta) > Math.PI ? 1 : 0;
      const sweep = g.anticlockwise ? 0 : 1;
      return (
        "M" +
        sc.x.toFixed(2) +
        " " +
        sc.y.toFixed(2) +
        " L" +
        ss.x.toFixed(2) +
        " " +
        ss.y.toFixed(2) +
        " A" +
        r.toFixed(2) +
        " " +
        r.toFixed(2) +
        " 0 " +
        large +
        " " +
        sweep +
        " " +
        se.x.toFixed(2) +
        " " +
        se.y.toFixed(2) +
        " Z"
      );
    }
    if (kind === "segment") {
      const g = fillSegmentGeom(fill);
      if (!g) return null;
      const sc = toS(g.c.x, g.c.y);
      const ss = toS(g.s.x, g.s.y);
      const se = toS(g.e.x, g.e.y);
      const r = Math.hypot(ss.x - sc.x, ss.y - sc.y);
      const large = Math.abs(g.delta) > Math.PI ? 1 : 0;
      const sweep = g.anticlockwise ? 0 : 1;
      return (
        "M" +
        ss.x.toFixed(2) +
        " " +
        ss.y.toFixed(2) +
        " A" +
        r.toFixed(2) +
        " " +
        r.toFixed(2) +
        " 0 " +
        large +
        " " +
        sweep +
        " " +
        se.x.toFixed(2) +
        " " +
        se.y.toFixed(2) +
        " Z"
      );
    }
    if (kind === "pathFill" && Array.isArray(fill.edges) && fill.edges.length >= 2) {
      let d = "";
      let started = false;
      for (const e of fill.edges) {
        if (!e) return null;
        if (e.type === "line") {
          const a = pointById(e.a);
          const b = pointById(e.b);
          if (!a || !b) return null;
          const sa = toS(a.x, a.y);
          const sb = toS(b.x, b.y);
          if (!started) {
            d += "M" + sa.x.toFixed(2) + " " + sa.y.toFixed(2);
            started = true;
          }
          d += " L" + sb.x.toFixed(2) + " " + sb.y.toFixed(2);
        } else if (e.type === "arc") {
          const c = pointById(e.centerId);
          const s0 = pointById(e.from);
          const s1 = pointById(e.to);
          if (!c || !s0 || !s1) return null;
          const r = Math.hypot(s0.x - c.x, s0.y - c.y) || Math.hypot(s1.x - c.x, s1.y - c.y);
          const ang0 = Math.atan2(s0.y - c.y, s0.x - c.x);
          const ang1 = Math.atan2(s1.y - c.y, s1.x - c.x);
          const twoPi = Math.PI * 2;
          let delta = ang1 - ang0;
          delta -= twoPi * Math.floor((delta + Math.PI) / twoPi);
          if (delta <= -Math.PI) delta += twoPi;
          if (delta > Math.PI) delta -= twoPi;
          const large = Math.abs(delta) > Math.PI ? 1 : 0;
          const sweep = delta < 0 ? 0 : 1;
          const p0 = toS(s0.x, s0.y);
          const p1 = toS(s1.x, s1.y);
          // Approximate screen radius from center→start in draw space
          const sc = toS(c.x, c.y);
          const sr = Math.hypot(p0.x - sc.x, p0.y - sc.y) || r;
          if (!started) {
            d += "M" + p0.x.toFixed(2) + " " + p0.y.toFixed(2);
            started = true;
          }
          d +=
            " A" +
            sr.toFixed(2) +
            " " +
            sr.toFixed(2) +
            " 0 " +
            large +
            " " +
            sweep +
            " " +
            p1.x.toFixed(2) +
            " " +
            p1.y.toFixed(2);
        } else {
          return null;
        }
      }
      return started ? d + " Z" : null;
    }
    if (kind === "polyArc" && Array.isArray(fill.pointIds) && fill.pointIds.length >= 2) {
      const c = pointById(fill.centerId);
      const s0 = pointById(fill.startId);
      const s1 = pointById(fill.endId);
      if (!c || !s0 || !s1) return null;
      let d = "";
      for (let i = 0; i < fill.pointIds.length; i++) {
        const p = pointById(fill.pointIds[i]);
        if (!p) return null;
        const s = toS(p.x, p.y);
        d += (i === 0 ? "M" : " L") + s.x.toFixed(2) + " " + s.y.toFixed(2);
      }
      const ang0 = Math.atan2(s0.y - c.y, s0.x - c.x);
      const ang1 = Math.atan2(s1.y - c.y, s1.x - c.x);
      let delta = ang1 - ang0;
      while (delta <= -Math.PI) delta += Math.PI * 2;
      while (delta > Math.PI) delta -= Math.PI * 2;
      const large = Math.abs(delta) > Math.PI ? 1 : 0;
      const sweep = delta < 0 ? 0 : 1;
      const sc = toS(c.x, c.y);
      const p0 = toS(s0.x, s0.y);
      const p1 = toS(s1.x, s1.y);
      const sr = Math.hypot(p0.x - sc.x, p0.y - sc.y);
      d +=
        " A" +
        sr.toFixed(2) +
        " " +
        sr.toFixed(2) +
        " 0 " +
        large +
        " " +
        sweep +
        " " +
        p1.x.toFixed(2) +
        " " +
        p1.y.toFixed(2) +
        " Z";
      return d;
    }
    const pts = fillWorldPoints(fill);
    if (!pts) return null;
    return (
      pts
        .map((p, i) => {
          const s = toS(p.x, p.y);
          return (i === 0 ? "M" : "L") + s.x.toFixed(2) + " " + s.y.toFixed(2);
        })
        .join(" ") + " Z"
    );
  }

  function fillReferencedPointIds(fill) {
    const ids = [];
    const kind = fillKindOf(fill);
    if (kind === "polygon" && Array.isArray(fill.pointIds)) {
      for (const id of fill.pointIds) ids.push(id);
    } else if (kind === "pathFill" && Array.isArray(fill.edges)) {
      for (const e of fill.edges) {
        if (!e) continue;
        if (e.type === "line") {
          if (e.a) ids.push(e.a);
          if (e.b) ids.push(e.b);
        } else if (e.type === "arc") {
          if (e.centerId) ids.push(e.centerId);
          if (e.from) ids.push(e.from);
          if (e.to) ids.push(e.to);
        }
      }
    } else if (kind === "polyArc") {
      if (Array.isArray(fill.pointIds)) for (const id of fill.pointIds) ids.push(id);
      if (fill.centerId) ids.push(fill.centerId);
      if (fill.startId) ids.push(fill.startId);
      if (fill.endId) ids.push(fill.endId);
    } else {
      if (fill.centerId) ids.push(fill.centerId);
      if (fill.startId) ids.push(fill.startId);
      if (fill.endId) ids.push(fill.endId);
    }
    return ids;
  }

  /** Swatch color blocks solution ink. Role alone is what paints solution red. */
  function finishMouseFill(f, color, opacity) {
    const style = activeFillStyle();
    f.color = color || style.color;
    f.opacity = opacity != null ? opacity : style.opacity;
    stampDrawRole(f);
    if (f.role === "solution") delete f.color;
    return f;
  }

  function addFillFromPointIds(pointIds, color, opacity, skipHist) {
    if (!pointIds || pointIds.length < 3) return null;
    if (!skipHist) pushHistory();
    const f = finishMouseFill(
      {
        id: uid(),
        kind: "polygon",
        pointIds: [...pointIds],
      },
      color,
      opacity
    );
    fills.push(f);
    return f;
  }

  function addFillSector(centerId, startId, endId, circleId, color, opacity, skipHist) {
    if (!centerId || !startId || !endId) return null;
    if (!skipHist) pushHistory();
    const f = finishMouseFill(
      {
        id: uid(),
        kind: "sector",
        centerId,
        startId,
        endId,
      },
      color,
      opacity
    );
    if (circleId) f.circleId = circleId;
    fills.push(f);
    return f;
  }

  function addFillSegment(startId, endId, circleId, color, opacity, skipHist, centerId) {
    if (!startId || !endId) return null;
    if (!circleId && !centerId) return null;
    if (!skipHist) pushHistory();
    const f = finishMouseFill(
      {
        id: uid(),
        kind: "segment",
        startId,
        endId,
      },
      color,
      opacity
    );
    if (circleId) f.circleId = circleId;
    else if (centerId) f.centerId = centerId;
    fills.push(f);
    return f;
  }

  function pathEdgeFromSector(sec) {
    if (!sec) return null;
    return {
      type: "arc",
      centerId: sec.centerId,
      from: sec.startId,
      to: sec.endId,
    };
  }

  function pathEdgeFromSegment(seg) {
    if (!seg) return null;
    return { type: "line", a: seg.a, b: seg.b };
  }

  function clonePathEdge(e) {
    if (!e) return null;
    if (e.type === "line") return { type: "line", a: e.a, b: e.b };
    if (e.type === "arc") {
      const out = {
        type: "arc",
        centerId: e.centerId,
        from: e.from,
        to: e.to,
      };
      if (e.circleId) out.circleId = e.circleId;
      return out;
    }
    return null;
  }

  function flipPathEdge(e) {
    if (!e) return null;
    if (e.type === "line") return { type: "line", a: e.b, b: e.a };
    if (e.type === "arc") {
      const out = {
        type: "arc",
        centerId: e.centerId,
        from: e.to,
        to: e.from,
      };
      if (e.circleId) out.circleId = e.circleId;
      return out;
    }
    return null;
  }

  function pathEdgeEndpoints(e) {
    if (!e) return null;
    if (e.type === "line") return [e.a, e.b];
    if (e.type === "arc") return [e.from, e.to];
    return null;
  }

  function pathEdgeKey(e) {
    if (!e) return "";
    if (e.type === "line") {
      const a = String(e.a);
      const b = String(e.b);
      return a < b ? `L:${a}|${b}` : `L:${b}|${a}`;
    }
    if (e.type === "arc") {
      const a = String(e.from);
      const b = String(e.to);
      const ends = a < b ? `${a}|${b}` : `${b}|${a}`;
      return `A:${e.centerId}:${ends}`;
    }
    return "";
  }

  /**
   * Orient & order pathFill edges into a closed chain.
   * Used for two arcs + one chord (and general mixed line/arc loops).
   */
  function chainPathFillEdges(rawEdges) {
    if (!Array.isArray(rawEdges) || rawEdges.length < 2) return null;
    const edges = rawEdges.map(clonePathEdge).filter(Boolean);
    if (edges.length < 2) return null;
    for (let si = 0; si < edges.length; si++) {
      for (const startFlip of [false, true]) {
        const pool = edges.filter((_, i) => i !== si).map(clonePathEdge);
        let cur = startFlip ? flipPathEdge(edges[si]) : clonePathEdge(edges[si]);
        if (!cur) continue;
        const ordered = [cur];
        let tip = pathEdgeEndpoints(cur)[1];
        let ok = true;
        while (pool.length) {
          let found = -1;
          let flip = false;
          for (let i = 0; i < pool.length; i++) {
            const ends = pathEdgeEndpoints(pool[i]);
            if (!ends) continue;
            if (ends[0] === tip) {
              found = i;
              flip = false;
              break;
            }
            if (ends[1] === tip) {
              found = i;
              flip = true;
              break;
            }
          }
          if (found < 0) {
            ok = false;
            break;
          }
          const next = flip ? flipPathEdge(pool[found]) : clonePathEdge(pool[found]);
          ordered.push(next);
          tip = pathEdgeEndpoints(next)[1];
          pool.splice(found, 1);
        }
        if (ok && tip === pathEdgeEndpoints(ordered[0])[0]) return ordered;
      }
    }
    return null;
  }

  function addFillPath(edges, color, opacity, skipHist) {
    const chained = chainPathFillEdges(edges);
    if (!chained || chained.length < 2) return null;
    if (!skipHist) pushHistory();
    const f = finishMouseFill(
      {
        id: uid(),
        kind: "pathFill",
        edges: chained,
      },
      color,
      opacity
    );
    fills.push(f);
    return f;
  }

  function pathEdgesFromSelection() {
    const edges = [];
    const seen = new Set();
    for (const sel of selection) {
      let e = null;
      if (sel.type === "sector") {
        e = pathEdgeFromSector(sectors.find((s) => s.id === sel.id));
      } else if (sel.type === "segment") {
        e = pathEdgeFromSegment(segments.find((s) => s.id === sel.id));
      }
      if (!e) continue;
      const key = pathEdgeKey(e);
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push(e);
    }
    return edges;
  }

  function tryCommitPathEdges(edges) {
    const chained = chainPathFillEdges(edges);
    if (!chained) return false;
    const style = activeFillStyle();
    const created = addFillPath(chained, style.color, style.opacity);
    draft = null;
    if (created) {
      setSelection([{ type: "fill", id: created.id }]);
      statusHint.textContent = t("fill_closed");
    }
    updateStatus();
    draw();
    return !!created;
  }

  function commitFillPathDraft() {
    if (!draft || draft.kind !== "fillPath") return false;
    if (!draft.edges || draft.edges.length < 2) {
      statusHint.textContent = t("fill_path_need");
      return false;
    }
    if (!tryCommitPathEdges(draft.edges)) {
      statusHint.textContent = t("fill_path_open");
      return false;
    }
    return true;
  }

  function commitFillDraft() {
    if (draft && draft.kind === "fillPath") return commitFillPathDraft();
    if (!draft || draft.kind !== "fill") return false;
    if (!draft.pointIds || draft.pointIds.length < 3) {
      statusHint.textContent = t("fill_need_more");
      return false;
    }
    const style = activeFillStyle();
    const created = addFillFromPointIds(draft.pointIds, style.color, style.opacity);
    draft = null;
    if (created) {
      setSelection([{ type: "fill", id: created.id }]);
      statusHint.textContent = t("fill_closed");
    }
    updateStatus();
    draw();
    return !!created;
  }

  function handleFillClick(world) {
    if (fillMode === "sector") {
      handleFillSectorClick(world);
      return;
    }
    if (fillMode === "segment") {
      handleFillSegmentClick(world);
      return;
    }
    if (fillMode === "path") {
      handleFillPathClick(world);
      return;
    }
    // Prefer start vertex when closing so nearby last-point doesn't steal the hit
    let sn = null;
    if (draft && draft.kind === "fill" && draft.pointIds && draft.pointIds.length >= 3) {
      const start = pointById(draft.pointIds[0]);
      if (start) {
        const thresh = (HIT_POINT * 1.35) / view.scale;
        if (dist(start, world) <= thresh) sn = start;
      }
    }
    if (!sn) sn = nearestPointHit(world.x, world.y);
    if (!sn || !sn.id) {
      statusHint.textContent = t("fill_need_point");
      return;
    }
    const pid = sn.id;
    if (!draft || draft.kind !== "fill") {
      draft = { kind: "fill", pointIds: [pid], cursor: { x: world.x, y: world.y } };
      statusHint.textContent = t("fill_need_more");
      draw();
      return;
    }
    if (draft.pointIds.length >= 3 && pid === draft.pointIds[0]) {
      commitFillDraft();
      return;
    }
    if (pid === draft.pointIds[draft.pointIds.length - 1]) return;
    if (draft.pointIds.includes(pid) && pid !== draft.pointIds[0]) {
      statusHint.textContent =
        draft.pointIds.length >= 3 ? t("hint_fill") : t("fill_need_more");
      return;
    }
    draft.pointIds.push(pid);
    draft.cursor = { x: world.x, y: world.y };
    statusHint.textContent =
      draft.pointIds.length >= 3 ? t("hint_fill") : t("fill_need_more");
    draw();
  }

  function handleFillSectorClick(world) {
    // Click existing sector entity → fill pie
    const secHit = nearestSectorHit(world.x, world.y);
    if (secHit && (!draft || draft.kind !== "fillSector")) {
      const g = sectorGeom(secHit);
      if (g) {
        const style = activeFillStyle();
        const created = addFillSector(
          secHit.centerId,
          secHit.startId,
          secHit.endId,
          null,
          style.color,
          style.opacity
        );
        draft = null;
        if (created) {
          setSelection([{ type: "fill", id: created.id }]);
          statusHint.textContent = t("fill_closed");
        }
        updateStatus();
        draw();
        return;
      }
    }
    const sn = nearestPointHit(world.x, world.y);
    if (!sn) {
      statusHint.textContent = t("fill_sector_need");
      return;
    }
    if (!draft || draft.kind !== "fillSector") {
      draft = {
        kind: "fillSector",
        centerId: sn.id,
        startId: null,
        cursor: { x: sn.x, y: sn.y },
      };
      statusHint.textContent = t("hint_fill_sector");
      draw();
      return;
    }
    if (!draft.startId) {
      if (sn.id === draft.centerId) return;
      draft.startId = sn.id;
      draft.cursor = { x: sn.x, y: sn.y };
      statusHint.textContent = t("hint_fill_sector");
      draw();
      return;
    }
    if (sn.id === draft.centerId || sn.id === draft.startId) return;
    const style = activeFillStyle();
    const created = addFillSector(
      draft.centerId,
      draft.startId,
      sn.id,
      null,
      style.color,
      style.opacity
    );
    draft = null;
    if (created) {
      setSelection([{ type: "fill", id: created.id }]);
      statusHint.textContent = t("fill_closed");
    }
    updateStatus();
    draw();
  }

  function handleFillPathClick(world) {
    // Prefer multi-select of arcs + segment → one-shot pathFill
    if (!draft || draft.kind !== "fillPath") {
      const fromSel = pathEdgesFromSelection();
      if (fromSel.length >= 2 && chainPathFillEdges(fromSel)) {
        if (tryCommitPathEdges(fromSel)) return;
      }
    }
    const secHit = nearestSectorHit(world.x, world.y);
    const segHit = nearestSegmentHit(world.x, world.y);
    let edge = null;
    let sourceKey = "";
    // Prefer whichever geom snap is closer when both hit
    if (secHit && segHit) {
      const g = sectorGeom(secHit);
      const a = pointById(segHit.a);
      const b = pointById(segHit.b);
      let dSec = Infinity;
      let dSeg = Infinity;
      if (g) {
        const ang = Math.atan2(world.y - g.c.y, world.x - g.c.x);
        const on = {
          x: g.c.x + g.r * Math.cos(ang),
          y: g.c.y + g.r * Math.sin(ang),
        };
        dSec = dist(world, on);
      }
      if (a && b) {
        const t = Math.max(
          0,
          Math.min(
            1,
            ((world.x - a.x) * (b.x - a.x) + (world.y - a.y) * (b.y - a.y)) /
              (Math.hypot(b.x - a.x, b.y - a.y) ** 2 || 1)
          )
        );
        dSeg = dist(world, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
      if (dSec <= dSeg) {
        edge = pathEdgeFromSector(secHit);
        sourceKey = "sector:" + secHit.id;
      } else {
        edge = pathEdgeFromSegment(segHit);
        sourceKey = "segment:" + segHit.id;
      }
    } else if (secHit) {
      edge = pathEdgeFromSector(secHit);
      sourceKey = "sector:" + secHit.id;
    } else if (segHit) {
      edge = pathEdgeFromSegment(segHit);
      sourceKey = "segment:" + segHit.id;
    }
    if (!edge) {
      statusHint.textContent = t("fill_path_need");
      return;
    }
    if (!draft || draft.kind !== "fillPath") {
      draft = { kind: "fillPath", edges: [edge], sourceKeys: [sourceKey] };
      statusHint.textContent = t("hint_fill_path");
      draw();
      return;
    }
    if (draft.sourceKeys && draft.sourceKeys.includes(sourceKey)) return;
    const key = pathEdgeKey(edge);
    if (draft.edges.some((e) => pathEdgeKey(e) === key)) return;
    draft.edges.push(edge);
    if (!draft.sourceKeys) draft.sourceKeys = [];
    draft.sourceKeys.push(sourceKey);
    if (chainPathFillEdges(draft.edges)) {
      tryCommitPathEdges(draft.edges);
      return;
    }
    statusHint.textContent = t("fill_path_open");
    draw();
  }

  function handleFillSegmentClick(world) {
    let cir = null;
    let pid = null;
    let touch = null;
    const pHit = nearestPointHit(world.x, world.y);
    if (pHit) {
      const ons = circlesThroughPoint(pHit);
      if (ons.length) {
        cir = ons[0];
        pid = pHit.id;
        touch = { x: pHit.x, y: pHit.y };
      }
    }
    if (!cir) {
      cir = nearestCircleHit(world.x, world.y);
      if (!cir) {
        statusHint.textContent = t("fill_segment_need");
        return;
      }
      touch = projectOntoCircle(cir, world.x, world.y);
      if (!touch) return;
      const near = nearestPointHit(touch.x, touch.y);
      if (near && pointLiesOnCircle(cir, near, HIT_POINT / view.scale)) {
        pid = near.id;
        touch = { x: near.x, y: near.y };
      }
    }
    if (!pid && touch) {
      // Create rim point once; history folded into fill commit
      pid = addPoint(touch.x, touch.y, true, null, true).id;
    }
    if (!pid) {
      statusHint.textContent = t("fill_segment_need");
      return;
    }
    if (!draft || draft.kind !== "fillSegment") {
      draft = {
        kind: "fillSegment",
        circleId: cir.id,
        startId: pid,
        cursor: pointById(pid) || { x: world.x, y: world.y },
        createdStart: !pHit,
      };
      statusHint.textContent = t("hint_fill_segment");
      draw();
      return;
    }
    if (cir.id !== draft.circleId) {
      statusHint.textContent = t("fill_segment_need");
      return;
    }
    if (pid === draft.startId) return;
    const style = activeFillStyle();
    const created = addFillSegment(
      draft.startId,
      pid,
      draft.circleId,
      style.color,
      style.opacity
    );
    draft = null;
    if (created) {
      setSelection([{ type: "fill", id: created.id }]);
      statusHint.textContent = t("fill_closed");
    }
    updateStatus();
    draw();
  }

  /** Geometry for a sector/arc: radius from center→start; end angle from endId. */
  function sectorGeom(sec) {
    const c = pointById(sec.centerId);
    const s = pointById(sec.startId);
    const e = pointById(sec.endId);
    if (!c || !s || !e) return null;
    const r = dist(c, s);
    if (r < 1e-9) return null;
    const a0 = Math.atan2(s.y - c.y, s.x - c.x);
    const a1 = Math.atan2(e.y - c.y, e.x - c.x);
    let delta = a1 - a0;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    if (sec.reflex && Math.abs(delta) < Math.PI) {
      delta = delta > 0 ? delta - Math.PI * 2 : delta + Math.PI * 2;
    }
    const anticlockwise = delta < 0;
    return { c, s, e, r, a0, a1, delta, anticlockwise, mode: sec.mode === "sector" ? "sector" : "arc" };
  }

  function angleOnMinorArc(ang, a0, delta) {
    let d = ang - a0;
    while (d <= -Math.PI) d += Math.PI * 2;
    while (d > Math.PI) d -= Math.PI * 2;
    if (delta >= 0) return d >= -1e-9 && d <= delta + 1e-9;
    return d <= 1e-9 && d >= delta - 1e-9;
  }

  function syncExportCropUI() {
    const btn = document.getElementById("btnClearExportCrop");
    if (btn) btn.hidden = !exportCrop;
    const previewClear = document.getElementById("btnPreviewClearCrop");
    if (previewClear) previewClear.disabled = !exportCrop;
  }

  function clearExportCrop() {
    exportCrop = null;
    syncExportCropUI();
    updateStatus();
    draw();
  }

  function exportBounds() {
    if (exportCrop) {
      return {
        minX: exportCrop.minX,
        minY: exportCrop.minY,
        maxX: exportCrop.maxX,
        maxY: exportCrop.maxY,
      };
    }
    return boundsWorld();
  }

  function updateStatus() {
    statusTool.textContent =
      t("status_tool") +
      (TOOL_NAMES[tool] || tool) +
      (drawRole === "solution" ? (uiLang === "en" ? " · Solution" : " · 詳解") : "");
    if (hoverSnap) {
      const lab = labels.find((l) => l.pointId === hoverSnap);
      const p = pointById(hoverSnap);
      statusSnap.textContent =
        t("status_snap") + (lab ? lab.text : p ? `(${p.x.toFixed(0)},${p.y.toFixed(0)})` : t("snap_point"));
    } else if (hoverGeomSnap) {
      const kindLabel =
        hoverGeomSnap.kind === "circle"
          ? t("snap_circle")
          : hoverGeomSnap.kind === "ellipse"
            ? t("snap_ellipse")
            : hoverGeomSnap.kind === "sector"
              ? t("snap_sector")
              : t("snap_seg");
      statusSnap.textContent =
        t("status_snap") +
        kindLabel +
        " (" +
        hoverGeomSnap.x.toFixed(0) +
        "," +
        hoverGeomSnap.y.toFixed(0) +
        ")";
    } else {
      statusSnap.textContent = t("status_snap_none");
    }

    if (draft && (draft.kind === "rightAngle" || draft.kind === "angleArc" || draft.kind === "reflex")) {
      statusHint.textContent = draft.arm1 ? t("hint_second_arm") : t("hint_reflex_arms");
      return;
    }
    if (tool === "parallel") {
      statusHint.textContent = t("hint_parallel");
      return;
    }
    if (tool === "equal") {
      statusHint.textContent = t("hint_equal");
      return;
    }
    if (draft && draft.kind === "intersect") {
      statusHint.textContent = draft.seg1
        ? (uiLang === "en" ? "Click the second segment" : "請再點第二條線段")
        : (uiLang === "en" ? "Click the first segment" : "請點第一條線段");
      return;
    }
    if (draft && draft.kind === "foot") {
      statusHint.textContent = t("foot_need_segment");
      return;
    }

    const hints = {
      select: t("hint_select"),
      hand: t("hint_hand"),
      point: t("hint_point") + (gridSnap ? (uiLang === "en" ? " (grid on)" : "（網格吸附開）") : ""),
      line: t("hint_line"),
      horizontal: t("hint_horizontal"),
      circle: t("hint_circle"),
      ellipse: t("hint_ellipse"),
      sector: sectorMode === "sector" ? t("hint_sector_pie") : t("hint_sector_arc"),
      exportCrop: exportCrop ? t("hint_exportCrop_set") : t("hint_exportCrop"),
      label: t("hint_label"),
      intersect: t("hint_intersect"),
      rightAngle: t("hint_rightAngle"),
      angleArc: t("hint_angleArc"),
      reflex: t("hint_reflex"),
      coord: t("hint_coord"),
      center: t("hint_center"),
      bearing: t("hint_bearing"),
      midTick: t("hint_midTick"),
      ratio: t("hint_ratio"),
      length: t("hint_length"),
      perpendicular: t("hint_perpendicular"),
      foot: t("hint_foot"),
      tangent: t("hint_tangent"),
      circlePart: t("hint_circlePart"),
      shape: t("hint_shape"),
      fill:
        fillMode === "sector"
          ? t("hint_fill_sector")
          : fillMode === "segment"
            ? t("hint_fill_segment")
            : fillMode === "path"
              ? t("hint_fill_path")
              : t("hint_fill"),
    };
    statusHint.textContent = hints[tool] || "";
  }

  function syncCanvasPanCursor() {
    canvas.classList.toggle("tool-hand", tool === "hand");
    if (tool === "hand" || spaceDown) canvas.classList.add("space-pan");
    else if (!panning) canvas.classList.remove("space-pan", "panning");
  }

  function setTool(name) {
    if (name && name !== tool) {
      previousTool = tool;
      // Remember the drawing tool we left when entering Select (or switching among tools)
      if (tool && tool !== "select") lastNonSelectTool = tool;
    }
    tool = name;
    draft = null;
    document.querySelectorAll(".tool").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tool === name);
    });
    const cropBtn = document.getElementById("btnExportCrop");
    if (cropBtn) cropBtn.classList.toggle("active", name === "exportCrop");
    syncCanvasPanCursor();
    syncMarkGroupUI();
    syncSectorModeUI();
    syncFillPresetUI();
    syncFillModeUI();
    syncShapeModeUI();
    syncCirclePartModeUI();
    syncContextualFloats();
    updateStatus();
    draw();
  }

  function setLineStyle(style) {
    lineStyle = style;
    document.querySelectorAll(".style-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.style === style);
    });
    const targets = selection.filter(
      (s) =>
        s.type === "segment" ||
        s.type === "circle" ||
        s.type === "ellipse" ||
        s.type === "sector"
    );
    if (!targets.length) return;
    let changed = false;
    for (const t of targets) {
      if (t.type === "segment") {
        const seg = segmentById(t.id);
        if (seg && seg.style !== style) {
          if (!changed) {
            pushHistory();
            changed = true;
          }
          seg.style = style;
        }
      } else if (t.type === "circle") {
        const cir = circles.find((c) => c.id === t.id);
        if (cir && circleStyle(cir) !== style) {
          if (!changed) {
            pushHistory();
            changed = true;
          }
          cir.style = style;
        }
      } else if (t.type === "ellipse") {
        const el = ellipses.find((c) => c.id === t.id);
        if (el && ellipseStyle(el) !== style) {
          if (!changed) {
            pushHistory();
            changed = true;
          }
          el.style = style;
        }
      } else {
        const sec = sectors.find((c) => c.id === t.id);
        if (sec && sectorStyle(sec) !== style) {
          if (!changed) {
            pushHistory();
            changed = true;
          }
          sec.style = style;
        }
      }
    }
    if (changed) draw();
  }

  function bumpLetter() {
    if (nextLetter === "Z") {
      nextLetter = "A";
      return;
    }
    nextLetter = String.fromCharCode(nextLetter.charCodeAt(0) + 1);
  }

  function takeNextLetter() {
    const t = nextLetter;
    bumpLetter();
    return t;
  }

  // ——— History ———
  function snapshot() {
    return JSON.stringify({
      points,
      segments,
      labels,
      texts,
      rightAngles,
      angleArcs,
      midTicks,
      parallelMarks,
      equalMarks,
      lengthLabels,
      circles,
      ellipses,
      sectors,
      fills,
      coordPlots,
      boxWhiskers,
      barCharts,
      physics,
      nextLetter,
      labelFontSize,
      rightAngleSize,
      activeParallelGroup,
      activeEqualGroup,
      activeArcGroup,
      gridSnap,
      gridMode,
      hideExportPoints,
      autoScaleText,
      layers,
      fillMode,
      shapeMode,
      circlePartMode,
    });
  }

  function restore(json) {
    const data = JSON.parse(json);
    points = data.points || [];
    segments = data.segments || [];
    labels = (data.labels || []).map((l) => ({
      ...l,
      size: clampLabelSize(l.size || DEFAULT_LABEL_SIZE),
    }));
    texts = (data.texts || []).map((tx) => normalizeTextRecord(tx)).filter(Boolean);
    rightAngles = (data.rightAngles || []).map((r) => ({
      ...r,
      size: r.size || DEFAULT_RA_SIZE,
    }));
    angleArcs = (data.angleArcs || []).map((a) => ({
      ...a,
      size: a.size || DEFAULT_RA_SIZE,
      group: a.group ? 1 : 0,
      text: a.text || "",
      reflex: !!a.reflex,
    }));
    coordPlots = (data.coordPlots || []).map((p) => normalizeCoordPlot(p) || p);
    boxWhiskers = (data.boxWhiskers || []).map((b) => normalizeBoxWhiskerRecord(b)).filter(Boolean);
    barCharts = (data.barCharts || []).map((b) => normalizeBarChartRecord(b)).filter(Boolean);
    physics = Array.isArray(data.physics) ? structuredClone(data.physics) : [];
    midTicks = data.midTicks || [];
    parallelMarks = (data.parallelMarks || []).map((m) => ({
      ...m,
      side: m.side === -1 ? -1 : 1,
    }));
    equalMarks = (data.equalMarks || []).map((m) => ({
      ...m,
      side: m.side === -1 ? -1 : 1,
    }));
    lengthLabels = (data.lengthLabels || []).map((m) => normalizeLengthLabelRecord(m));
    circles = data.circles || [];
    ellipses = data.ellipses || [];
    sectors = data.sectors || [];
    fills = sanitizeFillsForSave(data.fills || []);
    if (data.activeParallelGroup != null) activeParallelGroup = data.activeParallelGroup ? 1 : 0;
    if (data.activeEqualGroup != null) activeEqualGroup = data.activeEqualGroup ? 1 : 0;
    if (data.activeArcGroup != null) activeArcGroup = data.activeArcGroup ? 1 : 0;
    if (data.gridSnap != null) {
      gridSnap = !!data.gridSnap;
      if (chkGridSnap) chkGridSnap.checked = gridSnap;
    }
    if (data.gridMode === "square" || data.gridMode === "triangle") {
      gridMode = data.gridMode;
      syncGridModeUI();
    }
    if (data.hideExportPoints != null) {
      hideExportPoints = !!data.hideExportPoints;
      if (chkHideExportPoints) chkHideExportPoints.checked = hideExportPoints;
    }
    if ("autoScaleText" in data) autoScaleText = data.autoScaleText === true;
    if (data.layers && typeof data.layers === "object") {
      layers = {
        gridShow: data.layers.gridShow != null ? !!data.layers.gridShow : true,
        gridLock: !!data.layers.gridLock,
        coordsShow: data.layers.coordsShow != null ? !!data.layers.coordsShow : true,
        coordsLock: !!data.layers.coordsLock,
        helpersShow: data.layers.helpersShow != null ? !!data.layers.helpersShow : true,
        helpersLock: data.layers.helpersLock != null ? !!data.layers.helpersLock : false,
        solutionShow: data.layers.solutionShow != null ? !!data.layers.solutionShow : true,
      };
      if (Number.isInteger(Number(data.layers.solutionMaxStep)) && Number(data.layers.solutionMaxStep) > 0) {
        layers.solutionMaxStep = Number(data.layers.solutionMaxStep);
      }
      syncLayersUI();
    }
    if (
      data.fillMode === "sector" ||
      data.fillMode === "segment" ||
      data.fillMode === "polygon" ||
      data.fillMode === "path"
    ) {
      fillMode = data.fillMode;
      syncFillModeUI();
    }
    if (isShapeMode(data.shapeMode)) {
      shapeMode = data.shapeMode;
      syncShapeModeUI();
    }
    if (
      data.circlePartMode === "chord" ||
      data.circlePartMode === "diameter" ||
      data.circlePartMode === "radius"
    ) {
      circlePartMode = data.circlePartMode;
      syncCirclePartModeUI();
    }
    nextLetter = data.nextLetter || "A";
    labelFontSize = clampLabelSize(data.labelFontSize || labelFontSize || DEFAULT_LABEL_SIZE);
    rightAngleSize = data.rightAngleSize || rightAngleSize || DEFAULT_RA_SIZE;
    if (labelSizeSelect) labelSizeSelect.value = String(labelFontSize);
    if (rightAngleSizeSelect) rightAngleSizeSelect.value = String(rightAngleSize);
    setSelection([]);
    draft = null;
    pendingLabelPoint = null;
    pendingRatioSeg = null;
    pendingArcLabelId = null;
    pendingLengthSeg = null;
    draw();
  }

  function pushHistory() {
    history = history.slice(0, histIndex + 1);
    history.push(snapshot());
    if (history.length > HIST_MAX) history.shift();
    histIndex = history.length - 1;
    refreshEditButtons();
  }

  /** Make the history top equal the canvas. Drawing tools often leave the top one step behind. */
  function commitLiveHistory() {
    if (history[histIndex] === snapshot()) return;
    pushHistory();
  }

  function undo() {
    if (histIndex <= 0) return;
    if (histIndex === history.length - 1) {
      const cur = snapshot();
      if (history[histIndex] !== cur) history.push(cur);
    }
    histIndex--;
    restore(history[histIndex]);
    refreshEditButtons();
  }

  function redo() {
    if (histIndex >= history.length - 1) return;
    histIndex++;
    // Drawing tools call pushHistory before they mutate, so the next slot is
    // often a copy of the state undo just restored. Skip those copies and
    // bring back the canvas undo left behind. Undo itself is unchanged.
    while (histIndex < history.length - 1 && history[histIndex] === history[histIndex - 1]) {
      histIndex++;
    }
    restore(history[histIndex]);
    refreshEditButtons();
  }

  function refreshEditButtons() {
    document.getElementById("btnUndo").disabled = histIndex <= 0;
    document.getElementById("btnRedo").disabled = histIndex >= history.length - 1;
  }

  function initHistory() {
    history = [snapshot()];
    histIndex = 0;
    refreshEditButtons();
    markDocClean();
  }

  // ——— Geometry helpers ———
  function nearestPointHit(wx, wy) {
    const thresh = HIT_POINT / view.scale;
    let best = null;
    let bestD = thresh;
    for (const p of points) {
      if (p.hidden === true || !solutionShown(p)) continue;
      const d = dist(p, { x: wx, y: wy });
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function distToSegment(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return dist(p, a);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
  }

  function nearestSegmentHit(wx, wy) {
    const thresh = HIT_LINE / view.scale;
    let best = null;
    let bestD = thresh;
    for (const seg of segments) {
      if (!solutionShown(seg)) continue;
      const a = pointById(seg.a);
      const b = pointById(seg.b);
      if (!a || !b) continue;
      const d = distToSegment({ x: wx, y: wy }, a, b);
      if (d < bestD) {
        bestD = d;
        best = seg;
      }
    }
    return best;
  }

  function nearestLabelHit(wx, wy) {
    const thresh = 14 / view.scale;
    for (const lab of labels) {
      if (!solutionShown(lab)) continue;
      const p = pointById(lab.pointId);
      if (!p) continue;
      if (dist({ x: wx, y: wy }, { x: p.x + lab.ox, y: p.y + lab.oy }) < thresh) return lab;
    }
    return null;
  }

  function normalizeTextRecord(tx) {
    if (!tx || typeof tx !== "object") return null;
    const x = Number(tx.x);
    const y = Number(tx.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    let align = tx.align != null ? String(tx.align).toLowerCase() : "center";
    if (align !== "left" && align !== "right") align = "center";
    const row = {
      id: tx.id || uid(),
      x,
      y,
      text: tx.text != null ? String(tx.text) : "",
      size: clampLabelSize(tx.size || DEFAULT_LABEL_SIZE),
      align,
      bold: !!tx.bold,
    };
    // Keep in sync with addText: omit / 0 stays horizontal and is not stored.
    if (tx.rotate != null && tx.rotate !== "") {
      const deg = Number(tx.rotate);
      if (Number.isFinite(deg) && deg !== 0) row.rotate = deg;
    }
    return row;
  }

  function nearestTextHit(wx, wy) {
    const thresh = 14 / view.scale;
    let best = null;
    let bestD = thresh;
    for (const tx of texts) {
      if (!solutionShown(tx)) continue;
      const d = dist({ x: wx, y: wy }, { x: tx.x, y: tx.y });
      if (d < bestD) {
        bestD = d;
        best = tx;
      }
    }
    return best;
  }

  function nearestRightHit(wx, wy) {
    const thresh = 12 / view.scale;
    for (const ra of rightAngles) {
      if (!solutionShown(ra)) continue;
      const v = pointById(ra.vertex);
      if (!v) continue;
      if (dist({ x: wx, y: wy }, v) < thresh * 1.5) return ra;
    }
    return null;
  }

  function nearestAngleArcHit(wx, wy) {
    const thresh = 14 / view.scale;
    let best = null;
    let bestD = thresh;
    for (const arc of angleArcs) {
      if (!solutionShown(arc)) continue;
      const g = angleArcWorld(arc);
      if (!g) continue;
      const mid = g.ang1 + g.delta / 2;
      const px = g.v.x + Math.cos(mid) * g.effectiveR;
      const py = g.v.y + Math.sin(mid) * g.effectiveR;
      const d = dist({ x: wx, y: wy }, { x: px, y: py });
      if (d < bestD) {
        bestD = d;
        best = arc;
      }
    }
    return best;
  }

  function nearestSegMarkHit(wx, wy, list, type) {
    const thresh = 14 / view.scale;
    let best = null;
    let bestD = thresh;
    for (const m of list) {
      if (!solutionShown(m)) continue;
      const seg = segmentById(m.segmentId);
      if (!seg) continue;
      const a = pointById(seg.a);
      const b = pointById(seg.b);
      if (!a || !b) continue;
      const kind = type === "parallelMark" ? "parallel" : "equal";
      const t = markTAlong(kind, m.segmentId, m.group);
      const pos = {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
      const d = dist({ x: wx, y: wy }, pos);
      if (d < bestD) {
        bestD = d;
        best = { type, id: m.id };
      }
    }
    return best;
  }

  function isHelpersLayerItem(type) {
    return (
      type === "label" ||
      type === "text" ||
      type === "lengthLabel" ||
      type === "rightAngle" ||
      type === "angleArc" ||
      type === "parallelMark" ||
      type === "equalMark" ||
      type === "midTick"
    );
  }

  /** Side of segment AB containing world point (+1 / -1). */
  function segmentSideOfPoint(seg, wx, wy) {
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return 1;
    const cross = (b.x - a.x) * (wy - a.y) - (b.y - a.y) * (wx - a.x);
    return cross < 0 ? -1 : 1;
  }

  function hitTest(wx, wy) {
    const helpersOk = !!layers.helpersShow && !layers.helpersLock;
    const coordsOk = !!layers.coordsShow && !layers.coordsLock;
    const p = nearestPointHit(wx, wy);
    if (p) return { type: "point", id: p.id };
    if (helpersOk) {
      const lab = nearestLabelHit(wx, wy);
      if (lab) return { type: "label", id: lab.id };
      const tx = nearestTextHit(wx, wy);
      if (tx) return { type: "text", id: tx.id };
      const ll = nearestLengthHit(wx, wy);
      if (ll) return { type: "lengthLabel", id: ll.id };
      const ra = nearestRightHit(wx, wy);
      if (ra) return { type: "rightAngle", id: ra.id };
      const aa = nearestAngleArcHit(wx, wy);
      if (aa) return { type: "angleArc", id: aa.id };
      const pm = nearestSegMarkHit(wx, wy, parallelMarks, "parallelMark");
      if (pm) return pm;
      const em = nearestSegMarkHit(wx, wy, equalMarks, "equalMark");
      if (em) return em;
    }
    const cir = nearestCircleHit(wx, wy);
    if (cir) return { type: "circle", id: cir.id };
    const el = nearestEllipseHit(wx, wy);
    if (el) return { type: "ellipse", id: el.id };
    const sec = nearestSectorHit(wx, wy);
    if (sec) return { type: "sector", id: sec.id };
    const seg = nearestSegmentHit(wx, wy);
    if (seg) return { type: "segment", id: seg.id };
    const fillHit = nearestFillHit(wx, wy);
    if (fillHit) return { type: "fill", id: fillHit.id };
    const physHit = nearestPhysicsHit(wx, wy);
    if (physHit) return { type: "physics", id: physHit.id };
    if (coordsOk) {
      const clab = nearestCoordCurveLabelHit(wx, wy);
      if (clab) return { type: "coordPlot", id: clab.plotId, curveId: clab.curveId, label: true };
      const cp = nearestCoordPlotHit(wx, wy);
      if (cp) return { type: "coordPlot", id: cp.id };
    }
    return null;
  }

  function connectedNeighbors(pointId) {
    const ids = new Set();
    for (const seg of segments) {
      if (seg.a === pointId) ids.add(seg.b);
      if (seg.b === pointId) ids.add(seg.a);
    }
    return [...ids];
  }

  function snapRightArm(wx, wy, vertexId, excludeId) {
    const thresh = SNAP_PX / view.scale;
    const candidates = connectedNeighbors(vertexId).filter((id) => id !== excludeId);
    let best = null;
    let bestD = thresh;
    for (const id of candidates) {
      const p = pointById(id);
      if (!p) continue;
      const d = dist(p, { x: wx, y: wy });
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) return best;
    return snapWorld(wx, wy, vertexId);
  }

  function pointOnSegment(seg, t) {
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return null;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function findOrCreatePointAt(x, y, skipHist) {
    const sn = snapWorld(x, y);
    if (sn && dist(sn, { x, y }) < (SNAP_PX * 0.6) / view.scale) return sn;
    return addPoint(x, y, skipHist);
  }

  function parseRatio(str) {
    const s = String(str || "").trim().replace(/\s+/g, "");
    if (!s) return null;
    // a:b
    let m = s.match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/);
    if (m) {
      const a = parseFloat(m[1]);
      const b = parseFloat(m[2]);
      if (a < 0 || b < 0 || a + b === 0) return null;
      return a / (a + b);
    }
    // t=1/3 or 1/3
    m = s.match(/^(?:t=)?(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/i);
    if (m) {
      const num = parseFloat(m[1]);
      const den = parseFloat(m[2]);
      if (den === 0) return null;
      const t = num / den;
      if (t < 0 || t > 1) return null;
      return t;
    }
    // plain decimal 0.5
    m = s.match(/^(?:t=)?(\d+(?:\.\d+)?)$/i);
    if (m) {
      const t = parseFloat(m[1]);
      if (t < 0 || t > 1) return null;
      return t;
    }
    return null;
  }

  function projectPointToSegment(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return { x: a.x, y: a.y, t: 0, onSeg: true };
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
    const clamped = Math.max(0, Math.min(1, t));
    return {
      x: a.x + clamped * dx,
      y: a.y + clamped * dy,
      t: clamped,
      onSeg: t >= -1e-9 && t <= 1 + 1e-9,
      tRaw: t,
    };
  }

  /** Orthogonal projection onto the infinite line through A–B. */
  function projectPointToLine(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-18) return { x: a.x, y: a.y, t: 0, ok: false };
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
    return { x: a.x + t * dx, y: a.y + t * dy, t, ok: true };
  }

  /** Infinite-line intersection of segments AB and CD. */
  function lineIntersection(a, b, c, d) {
    const x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
    const x3 = c.x, y3 = c.y, x4 = d.x, y4 = d.y;
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-9) return null;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1), t };
  }

  function nearestCircleHit(wx, wy) {
    const thresh = HIT_LINE / view.scale;
    let best = null;
    let bestD = thresh;
    for (const cir of circles) {
      if (!solutionShown(cir)) continue;
      const c = pointById(cir.centerId);
      const thr = pointById(cir.throughId);
      if (!c || !thr) continue;
      const r = dist(c, thr);
      const d = Math.abs(dist(c, { x: wx, y: wy }) - r);
      if (d < bestD) {
        bestD = d;
        best = cir;
      }
    }
    return best;
  }

  function circleGeomBasic(cir) {
    if (!cir) return null;
    const c = pointById(cir.centerId);
    const thr = pointById(cir.throughId);
    if (!c || !thr) return null;
    const r = dist(c, thr);
    if (r < 1e-9) return null;
    return { c, r };
  }

  function pointLiesOnCircle(cir, p, eps) {
    const g = circleGeomBasic(cir);
    if (!g || !p) return false;
    const tol = eps != null ? eps : 3 / view.scale;
    return Math.abs(dist(g.c, p) - g.r) <= tol;
  }

  function projectOntoCircle(cir, wx, wy) {
    const g = circleGeomBasic(cir);
    if (!g) return null;
    const dx = wx - g.c.x;
    const dy = wy - g.c.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) return { x: g.c.x + g.r, y: g.c.y };
    return { x: g.c.x + (dx / len) * g.r, y: g.c.y + (dy / len) * g.r };
  }

  /** Unit tangent (±) at point p on circle (perpendicular to radius). */
  function tangentUnitAt(cir, p) {
    const g = circleGeomBasic(cir);
    if (!g || !p) return null;
    const ux = (p.x - g.c.x) / g.r;
    const uy = (p.y - g.c.y) / g.r;
    return { tx: -uy, ty: ux };
  }

  function circlesThroughPoint(p) {
    if (!p) return [];
    const eps = 3 / view.scale;
    return circles.filter((cir) => pointLiesOnCircle(cir, p, eps));
  }

  function nearestEllipseHit(wx, wy) {
    const thresh = HIT_LINE / view.scale;
    let best = null;
    let bestD = thresh;
    for (const el of ellipses) {
      if (!solutionShown(el)) continue;
      const dims = ellipseDims(el);
      if (!dims) continue;
      const { c, rx, ry } = dims;
      if (rx < 1e-9 || ry < 1e-9) continue;
      const nx = (wx - c.x) / rx;
      const ny = (wy - c.y) / ry;
      const len = Math.hypot(nx, ny);
      if (len < 1e-9) continue;
      const px = c.x + (nx / len) * rx;
      const py = c.y + (ny / len) * ry;
      const d = Math.hypot(wx - px, wy - py);
      if (d < bestD) {
        bestD = d;
        best = el;
      }
    }
    return best;
  }

  function nearestSectorHit(wx, wy) {
    const thresh = HIT_LINE / view.scale;
    let best = null;
    let bestD = thresh;
    for (const sec of sectors) {
      if (!solutionShown(sec)) continue;
      const g = sectorGeom(sec);
      if (!g) continue;
      const dx = wx - g.c.x;
      const dy = wy - g.c.y;
      const distC = Math.hypot(dx, dy);
      if (distC < 1e-9) continue;
      const ang = Math.atan2(dy, dx);
      const dArc = Math.abs(distC - g.r);
      let d = Infinity;
      if (angleOnMinorArc(ang, g.a0, g.delta)) d = dArc;
      if (g.mode === "sector") {
        // also hit radii
        const projS = projectPointToSegment({ x: wx, y: wy }, g.c, g.s);
        const projE = projectPointToSegment(
          { x: wx, y: wy },
          g.c,
          { x: g.c.x + Math.cos(g.a1) * g.r, y: g.c.y + Math.sin(g.a1) * g.r }
        );
        d = Math.min(d, dist({ x: wx, y: wy }, projS), dist({ x: wx, y: wy }, projE));
      }
      if (d < bestD) {
        bestD = d;
        best = sec;
      }
    }
    return best;
  }

  function nearestLengthHit(wx, wy) {
    const thresh = 14 / view.scale;
    let best = null;
    let bestD = thresh;
    for (const ll of lengthLabels) {
      if (!solutionShown(ll)) continue;
      const seg = segmentById(ll.segmentId);
      if (!seg) continue;
      const a = pointById(seg.a);
      const b = pointById(seg.b);
      if (!a || !b) continue;
      const side = ll.side === -1 ? -1 : 1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      let dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      const nx = -dy * side, ny = dx * side;
      const pos = { x: mx + nx * 14, y: my + ny * 14 };
      const d = dist({ x: wx, y: wy }, pos);
      if (d < bestD) {
        bestD = d;
        best = ll;
      }
    }
    return best;
  }

  // ——— Mutations ———
  function ensureSolutionVisible() {
    if (layers.solutionShow === false) {
      layers.solutionShow = true;
      if (typeof syncLayersUI === "function") syncLayersUI();
    }
  }

  /** Solution draw mode stamps role on mouse-created geometry. Question mode omits role. */
  function stampDrawRole(el) {
    if (!el || suspendDrawRole) return el;
    if (drawRole === "solution") {
      el.role = "solution";
      ensureSolutionVisible();
    }
    return el;
  }

  function decorateRightAngle(ra) {
    stampDrawRole(ra);
    if (rightAngleDrawMode === "3d") ra.mode = "3d";
    else delete ra.mode;
    return ra;
  }

  function addPoint(x, y, skipHist, marker, skipGrid) {
    const g = skipGrid ? { x, y } : applyGrid(x, y);
    if (!skipHist) pushHistory();
    const p = { id: uid(), x: g.x, y: g.y };
    if (marker) p.marker = marker;
    stampDrawRole(p);
    points.push(p);
    return p;
  }

  function addSegment(aId, bId, style, skipHist) {
    if (aId === bId) return null;
    if (segments.some((s) => (s.a === aId && s.b === bId) || (s.a === bId && s.b === aId))) {
      return null;
    }
    if (!skipHist) pushHistory();
    const seg = { id: uid(), a: aId, b: bId, style: style || lineStyle };
    stampDrawRole(seg);
    segments.push(seg);
    return seg;
  }

  function distPointToSeg2D(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay;
    const len2 = vx * vx + vy * vy || 1;
    let t = ((px - ax) * vx + (py - ay) * vy) / len2;
    t = Math.max(0, Math.min(1, t));
    const qx = ax + t * vx, qy = ay + t * vy;
    return Math.hypot(px - qx, py - qy);
  }

  /** Auto offset so label sits off nearby strokes; used when ox/oy not explicit. */
  function defaultLabelOffset(pointId) {
    const p = pointById(pointId);
    if (!p) return { ox: 0, oy: -14 };
    const nbs = connectedNeighbors(pointId);
    const edgeDirs = [];
    for (const nid of nbs) {
      const q = pointById(nid);
      if (!q) continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      edgeDirs.push({ x: dx / len, y: dy / len });
    }
    const candidates = [
      [0, -1],
      [1, -1],
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
      [0.5, -1],
      [-0.5, -1],
      [1, -0.5],
      [-1, -0.5],
    ];
    const distOffs = [12, 16, 20, 24];
    let best = { ox: 0, oy: -14 };
    let bestScore = -Infinity;
    const fontApprox = clampLabelSize(labelFontSize);
    for (const distOff of distOffs) {
      for (const [dx, dy] of candidates) {
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const ox = ux * distOff;
        const oy = uy * distOff;
        const lx = p.x + ox;
        const ly = p.y + oy;
        let dirScore;
        if (!edgeDirs.length) dirScore = uy < 0 ? 2 : 1;
        else {
          dirScore = Infinity;
          for (const e of edgeDirs) dirScore = Math.min(dirScore, 1 - (ux * e.x + uy * e.y));
        }
        let minStroke = Infinity;
        for (const seg of segments) {
          const a = pointById(seg.a);
          const b = pointById(seg.b);
          if (!a || !b) continue;
          const d = distPointToSeg2D(lx, ly, a.x, a.y, b.x, b.y);
          if (d < minStroke) minStroke = d;
        }
        for (const cir of circles) {
          const cen = pointById(cir.centerId);
          const thr = pointById(cir.throughId);
          if (!cen || !thr) continue;
          const r = Math.hypot(thr.x - cen.x, thr.y - cen.y);
          const d = Math.abs(Math.hypot(lx - cen.x, ly - cen.y) - r);
          if (d < minStroke) minStroke = d;
        }
        // Prefer clearance ≥ ~half glyph; penalize sitting on stroke
        const clear = Math.min(minStroke, fontApprox);
        const score = dirScore * 2 + clear * 0.35 - distOff * 0.02;
        if (score > bestScore) {
          bestScore = score;
          best = { ox, oy };
        }
      }
    }
    return best;
  }

  /** Soft auto-nudge for length label side if the default side sits on clutter — keep side flip only. */
  function preferLengthSide(segId) {
    const seg = segmentById(segId);
    if (!seg) return 1;
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return 1;
    let bestSide = 1;
    let best = -Infinity;
    for (const side of [1, -1]) {
      const place = lengthLabelPlacement(seg, side, (x, y) => ({ x, y }), 14);
      if (!place) continue;
      let minD = Infinity;
      for (const s2 of segments) {
        if (s2.id === segId) continue;
        const p = pointById(s2.a);
        const q = pointById(s2.b);
        if (!p || !q) continue;
        minD = Math.min(minD, distPointToSeg2D(place.x, place.y, p.x, p.y, q.x, q.y));
      }
      if (minD > best) {
        best = minD;
        bestSide = side;
      }
    }
    return bestSide;
  }

  function addLabel(pointId, text, ox, oy, size, skipHist) {
    if (!skipHist) pushHistory();
    labels = labels.filter((l) => l.pointId !== pointId);
    const off = ox != null && oy != null ? { ox, oy } : defaultLabelOffset(pointId);
    const lab = {
      id: uid(),
      pointId,
      text,
      ox: off.ox,
      oy: off.oy,
      size: clampLabelSize(size || labelFontSize),
    };
    stampDrawRole(lab);
    labels.push(lab);
    return lab;
  }

  function openLabelPrompt(pointId, presetText) {
    pendingLabelPoint = pointId;
    labelInput.value = presetText || nextLetter;
    if (labelSizeInput) labelSizeInput.value = String(labelFontSize);
    labelDialog.showModal();
    labelInput.select();
  }

  /** Apply default letter/size with no dialog (right-click). */
  function placeLabelQuick(pointId) {
    const text = nextLetter || "A";
    addLabel(pointId, text, null, null, labelFontSize);
    if (text.length === 1 && text >= "A" && text <= "Z") {
      bumpLetter();
    }
    const labId = labels.find((l) => l.pointId === pointId)?.id;
    setSelection([labId ? { type: "label", id: labId } : { type: "point", id: pointId }]);
    updateStatus();
    draw();
  }

  function handleLabelClick(world, withDialog) {
    const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
    if (!sn) {
      statusHint.textContent = "請先點選一個頂點";
      return;
    }
    if (withDialog) openLabelPrompt(sn.id, nextLetter);
    else placeLabelQuick(sn.id);
  }

  function setLabelFontSize(size) {
    const n = clampLabelSize(size);
    labelFontSize = n;
    if (labelSizeSelect) labelSizeSelect.value = String(n);
    if (labelSizeInput) labelSizeInput.value = String(n);
    const labs = selection
      .filter((s) => s.type === "label")
      .map((s) => labels.find((l) => l.id === s.id))
      .filter(Boolean);
    if (!labs.length) return;
    if (labs.some((l) => l.size !== n)) {
      pushHistory();
      for (const lab of labs) lab.size = n;
      draw();
    }
  }

  function setRightAngleSize(size) {
    const n = Number(size) || DEFAULT_RA_SIZE;
    rightAngleSize = n;
    if (rightAngleSizeSelect) rightAngleSizeSelect.value = String(n);
    const ras = selection
      .filter((s) => s.type === "rightAngle")
      .map((s) => rightAngles.find((r) => r.id === s.id))
      .filter(Boolean);
    const arcs = selection
      .filter((s) => s.type === "angleArc")
      .map((s) => angleArcs.find((r) => r.id === s.id))
      .filter(Boolean);
    if (!ras.length && !arcs.length) return;
    if (ras.some((r) => r.size !== n) || arcs.some((a) => a.size !== n)) {
      pushHistory();
      for (const ra of ras) ra.size = n;
      for (const arc of arcs) arc.size = n;
      draw();
    }
  }


  function clearAll() {
    const empty =
      !points.length &&
      !segments.length &&
      !labels.length &&
      !texts.length &&
      !rightAngles.length &&
      !angleArcs.length &&
      !midTicks.length &&
      !parallelMarks.length &&
      !equalMarks.length &&
      !lengthLabels.length &&
      !circles.length &&
      !ellipses.length &&
      !sectors.length &&
      !fills.length &&
      !coordPlots.length &&
      !boxWhiskers.length &&
      !barCharts.length &&
      !physics.length;
    if (empty) {
      statusHint.textContent = "畫布已是空白";
      return;
    }
    if (!window.confirm("確定清除全部？")) return;
    pushHistory();
    points = [];
    segments = [];
    labels = [];
    texts = [];
    rightAngles = [];
    angleArcs = [];
    midTicks = [];
    parallelMarks = [];
    equalMarks = [];
    lengthLabels = [];
    circles = [];
    ellipses = [];
    sectors = [];
    fills = [];
    coordPlots = [];
    boxWhiskers = [];
    barCharts = [];
    physics = [];
    setSelection([]);
    draft = null;
    hoverSnap = null;
    hoverGeomSnap = null;
    pendingLabelPoint = null;
    pendingRatioSeg = null;
    pendingArcLabelId = null;
    pendingLengthSeg = null;
    pendingCoordEditId = null;
    nextLetter = "A";
    autoScaleText = false;
    // Keep grid/snap/mode (+ export-hide-points) prefs — clear is geometry only.
    fitEmptyView();
    // Tip of history remains the pre-clear snapshot; Ctrl+Z restores it.
    updateStatus();
    draw();
    markDocClean();
  }

  function deleteOne(type, id) {
    if (type === "point") {
      points = points.filter((p) => p.id !== id);
      segments = segments.filter((s) => s.a !== id && s.b !== id);
      labels = labels.filter((l) => l.pointId !== id);
      rightAngles = rightAngles.filter(
        (r) => r.vertex !== id && r.arm1 !== id && r.arm2 !== id
      );
      angleArcs = angleArcs.filter(
        (r) => r.vertex !== id && r.arm1 !== id && r.arm2 !== id
      );
      circles = circles.filter((c) => c.centerId !== id && c.throughId !== id);
      ellipses = ellipses.filter(
        (e) => e.centerId !== id && e.rxId !== id && e.ryId !== id
      );
      sectors = sectors.filter(
        (s) => s.centerId !== id && s.startId !== id && s.endId !== id
      );
      fills = fills.filter((f) => {
        const refs = fillReferencedPointIds(f);
        return !refs.includes(id);
      });
      midTicks = midTicks.filter((m) => m.pointId !== id);
      const segIds = new Set(segments.map((s) => s.id));
      midTicks = midTicks.filter((m) => segIds.has(m.segmentId));
      parallelMarks = parallelMarks.filter((m) => segIds.has(m.segmentId));
      equalMarks = equalMarks.filter((m) => segIds.has(m.segmentId));
      lengthLabels = lengthLabels.filter((m) => segIds.has(m.segmentId));
    } else if (type === "segment") {
      segments = segments.filter((s) => s.id !== id);
      midTicks = midTicks.filter((m) => m.segmentId !== id);
      parallelMarks = parallelMarks.filter((m) => m.segmentId !== id);
      equalMarks = equalMarks.filter((m) => m.segmentId !== id);
      lengthLabels = lengthLabels.filter((m) => m.segmentId !== id);
    } else if (type === "label") {
      labels = labels.filter((l) => l.id !== id);
    } else if (type === "text") {
      texts = texts.filter((tx) => tx.id !== id);
    } else if (type === "rightAngle") {
      rightAngles = rightAngles.filter((r) => r.id !== id);
    } else if (type === "angleArc") {
      angleArcs = angleArcs.filter((r) => r.id !== id);
    } else if (type === "midTick") {
      midTicks = midTicks.filter((m) => m.id !== id);
    } else if (type === "parallelMark") {
      parallelMarks = parallelMarks.filter((m) => m.id !== id);
    } else if (type === "equalMark") {
      equalMarks = equalMarks.filter((m) => m.id !== id);
    } else if (type === "lengthLabel") {
      lengthLabels = lengthLabels.filter((m) => m.id !== id);
    } else if (type === "circle") {
      circles = circles.filter((c) => c.id !== id);
      fills = fills.filter((f) => f.circleId !== id);
    } else if (type === "ellipse") {
      ellipses = ellipses.filter((e) => e.id !== id);
    } else if (type === "sector") {
      sectors = sectors.filter((s) => s.id !== id);
    } else if (type === "fill") {
      fills = fills.filter((f) => f.id !== id);
    } else if (type === "coordPlot") {
      coordPlots = coordPlots.filter((p) => p.id !== id);
    } else if (type === "boxWhisker") {
      boxWhiskers = boxWhiskers.filter((p) => p.id !== id);
    } else if (type === "barChart") {
      barCharts = barCharts.filter((p) => p.id !== id);
    } else if (type === "physics") {
      physics = physics.filter((p) => p.id !== id);
    }
  }

  function deleteSelected() {
    if (!selection.length) return;
    pushHistory();
    const items = [...selection];
    // delete points last so dependent cleanup is simpler — actually delete non-points first
    items.sort((a, b) => (a.type === "point" ? 1 : 0) - (b.type === "point" ? 1 : 0));
    for (const { type, id } of items) deleteOne(type, id);
    setSelection([]);
    updateStatus();
    draw();
  }

  /** Ellipse: center → horizontal radius → vertical radius; style from final click. */
  function handleEllipseClick(world, completeStyle) {
    const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
    if (!draft || draft.kind !== "ellipse") {
      const pid = sn ? sn.id : addPoint(world.x, world.y).id;
      draft = {
        kind: "ellipse",
        centerId: pid,
        rxId: null,
        cursor: { x: world.x, y: world.y },
      };
      statusHint.textContent = "再點水平半徑端點";
      draw();
      return;
    }
    const c = pointById(draft.centerId);
    if (!c) {
      draft = null;
      return;
    }
    if (!draft.rxId) {
      let rxPt;
      if (sn && sn.id !== draft.centerId) {
        // Lock to horizontal: reuse point if same y (or create at (sn.x, c.y))
        if (Math.abs(sn.y - c.y) < 0.5 / view.scale) {
          rxPt = sn;
        } else {
          rxPt = findOrCreatePointAt(sn.x, c.y, true);
        }
      } else {
        const gx = applyGrid(world.x, c.y);
        rxPt = findOrCreatePointAt(gx.x, c.y, true);
      }
      if (Math.abs(rxPt.x - c.x) < 1) {
        statusHint.textContent = "水平半徑太短，請再點";
        return;
      }
      draft.rxId = rxPt.id;
      draft.cursor = { x: c.x, y: world.y };
      statusHint.textContent = "再點鉛垂半徑端點（線型用工具列／S；右鍵＝選取）";
      draw();
      return;
    }
    if (sn && (sn.id === draft.centerId || sn.id === draft.rxId)) return;
    let ryPt;
    if (sn) {
      if (Math.abs(sn.x - c.x) < 0.5 / view.scale) {
        ryPt = sn;
      } else {
        ryPt = findOrCreatePointAt(c.x, sn.y, true);
      }
    } else {
      const gy = applyGrid(c.x, world.y);
      ryPt = findOrCreatePointAt(c.x, gy.y, true);
    }
    if (Math.abs(ryPt.y - c.y) < 1) {
      statusHint.textContent = "鉛垂半徑太短，請再點";
      return;
    }
    const style = completeStyle || "solid";
    pushHistory();
    const ell = {
      id: uid(),
      centerId: draft.centerId,
      rxId: draft.rxId,
      ryId: ryPt.id,
      style,
      backDashed: false,
    };
    stampDrawRole(ell);
    ellipses.push(ell);
    history[histIndex] = snapshot();
    setSelection([{ type: "ellipse", id: ellipses[ellipses.length - 1].id }]);
    draft = null;
    updateStatus();
    draw();
  }

  /** Sector/arc: center → start (radius) → end angle; style from final click. */
  function handleSectorClick(world, completeStyle) {
    const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
    if (!draft || draft.kind !== "sector") {
      const pid = sn ? sn.id : addPoint(world.x, world.y).id;
      draft = {
        kind: "sector",
        centerId: pid,
        startId: null,
        cursor: { x: world.x, y: world.y },
        mode: sectorMode,
      };
      statusHint.textContent = "再點弧起點（定半徑與起始角）";
      draw();
      return;
    }
    const c = pointById(draft.centerId);
    if (!c) {
      draft = null;
      return;
    }
    if (!draft.startId) {
      const start = sn && sn.id !== draft.centerId ? sn : addPoint(world.x, world.y, true);
      if (dist(c, start) < 1) {
        statusHint.textContent = "半徑太短，請再點";
        return;
      }
      draft.startId = start.id;
      draft.cursor = { x: world.x, y: world.y };
      statusHint.textContent =
        (draft.mode === "sector" ? "扇形" : "弧段") + "：再點終點（線型用工具列／S；右鍵＝選取）";
      draw();
      return;
    }
    if (sn && (sn.id === draft.centerId || sn.id === draft.startId)) return;
    const start = pointById(draft.startId);
    if (!start) {
      draft = null;
      return;
    }
    const r = dist(c, start);
    const ang = Math.atan2(
      (sn ? sn.y : world.y) - c.y,
      (sn ? sn.x : world.x) - c.x
    );
    const ex = c.x + Math.cos(ang) * r;
    const ey = c.y + Math.sin(ang) * r;
    let endPt;
    if (sn && Math.abs(dist(c, sn) - r) < (SNAP_PX * 0.8) / view.scale) {
      endPt = sn;
    } else {
      endPt = findOrCreatePointAt(ex, ey, true);
    }
    if (endPt.id === draft.startId) {
      statusHint.textContent = "終點與起點太近，請再點";
      return;
    }
    const style = completeStyle || "solid";
    pushHistory();
    const sec = {
      id: uid(),
      centerId: draft.centerId,
      startId: draft.startId,
      endId: endPt.id,
      style,
      mode: draft.mode === "sector" ? "sector" : "arc",
    };
    stampDrawRole(sec);
    sectors.push(sec);
    history[histIndex] = snapshot();
    setSelection([{ type: "sector", id: sectors[sectors.length - 1].id }]);
    draft = null;
    updateStatus();
    draw();
  }

  function handleLineClick(world, completeStyle) {
    const sn = snapWorld(world.x, world.y);
    if (!draft || draft.kind !== "line") {
      // First click: start point (left or right both OK)
      const pid = sn ? sn.id : addPoint(world.x, world.y).id;
      if (!sn) setSelection([{ type: "point", id: pid }]);
      draft = {
        kind: "line",
        from: pid,
        cursor: { x: world.x, y: world.y },
        previewStyle: completeStyle || "solid",
      };
      updateStatus();
      draw();
      return;
    }
    // Second click: style from mouse button (left solid / right dashed)
    const style = completeStyle || "solid";
    const fromId = draft.from;
    let created = null;
    if (sn) {
      if (sn.id !== fromId) created = addSegment(fromId, sn.id, style);
    } else {
      const p = addPoint(world.x, world.y);
      if (p.id !== fromId) {
        created = addSegment(fromId, p.id, style, true);
        history[histIndex] = snapshot();
      }
    }
    draft = null;
    if (created) {
      setSelection([{ type: "segment", id: created.id }]);
    } else {
      const existing = segments.find(
        (s) =>
          (s.a === fromId && sn && s.b === sn.id) ||
          (s.b === fromId && sn && s.a === sn.id)
      );
      if (existing) setSelection([{ type: "segment", id: existing.id }]);
    }
    updateStatus();
    draw();
  }

  function handleRightAngleClick(world) {
    if (!draft || draft.kind !== "rightAngle") {
      const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
      if (!sn) {
        statusHint.textContent = "請點選直角頂點（corner）";
        return;
      }
      const nbs = connectedNeighbors(sn.id);
      if (nbs.length === 2) {
        pushHistory();
        rightAngles.push(decorateRightAngle({
          id: uid(),
          vertex: sn.id,
          arm1: nbs[0],
          arm2: nbs[1],
          size: rightAngleSize,
        }));
        setSelection([{ type: "rightAngle", id: rightAngles[rightAngles.length - 1].id }]);
        draft = null;
        updateStatus();
        draw();
        return;
      }
      draft = {
        kind: "rightAngle",
        vertex: sn.id,
        arm1: null,
        cursor: { x: world.x, y: world.y },
      };
      statusHint.textContent =
        nbs.length > 2 ? "請再點兩條邊的端點（候選已高亮）" : "請再點兩條邊的端點";
      draw();
      return;
    }

    const sn = snapRightArm(world.x, world.y, draft.vertex, draft.arm1);
    if (!sn) {
      statusHint.textContent = "請點選臂端點（高亮候選優先）";
      return;
    }
    if (!draft.arm1) {
      if (sn.id === draft.vertex) return;
      draft.arm1 = sn.id;
      statusHint.textContent = "請再點第二條臂的端點";
      draw();
      return;
    }
    if (sn.id === draft.vertex || sn.id === draft.arm1) return;
    pushHistory();
    rightAngles.push(decorateRightAngle({
      id: uid(),
      vertex: draft.vertex,
      arm1: draft.arm1,
      arm2: sn.id,
      size: rightAngleSize,
    }));
    setSelection([{ type: "rightAngle", id: rightAngles[rightAngles.length - 1].id }]);
    draft = null;
    updateStatus();
    draw();
  }

  function pushAngleArc(vertex, arm1, arm2, reflex) {
    const arc = {
      id: uid(),
      vertex,
      arm1,
      arm2,
      size: rightAngleSize,
      group: activeArcGroup ? 1 : 0,
      text: "",
      reflex: !!reflex,
    };
    stampDrawRole(arc);
    angleArcs.push(arc);
    return arc;
  }

  function openArcLabelPrompt(arcId, presetText) {
    pendingArcLabelId = arcId;
    if (arcLabelInput) {
      arcLabelInput.value = presetText != null ? String(presetText) : "";
    }
    if (arcLabelDialog) {
      arcLabelDialog.showModal();
      if (arcLabelInput) {
        arcLabelInput.focus();
        arcLabelInput.select();
      }
    }
  }

  function finishAngleArcPlacement(arc) {
    setSelection([{ type: "angleArc", id: arc.id }]);
    draft = null;
    updateStatus();
    draw();
    openArcLabelPrompt(arc.id, "");
  }

  function handleAngleArcClick(world) {
    if (!draft || draft.kind !== "angleArc") {
      const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
      if (!sn) {
        statusHint.textContent = "請點選角的頂點";
        return;
      }
      const nbs = connectedNeighbors(sn.id);
      if (nbs.length === 2) {
        pushHistory();
        const arc = pushAngleArc(sn.id, nbs[0], nbs[1], false);
        finishAngleArcPlacement(arc);
        return;
      }
      draft = {
        kind: "angleArc",
        vertex: sn.id,
        arm1: null,
        cursor: { x: world.x, y: world.y },
      };
      statusHint.textContent =
        nbs.length > 2 ? "請再點兩條邊的端點（候選已高亮）" : "請再點兩條邊的端點";
      draw();
      return;
    }

    const sn = snapRightArm(world.x, world.y, draft.vertex, draft.arm1);
    if (!sn) {
      statusHint.textContent = "請點選臂端點（高亮候選優先）";
      return;
    }
    if (!draft.arm1) {
      if (sn.id === draft.vertex) return;
      draft.arm1 = sn.id;
      statusHint.textContent = "請再點第二條臂的端點";
      draw();
      return;
    }
    if (sn.id === draft.vertex || sn.id === draft.arm1) return;
    pushHistory();
    const arc = pushAngleArc(draft.vertex, draft.arm1, sn.id, false);
    finishAngleArcPlacement(arc);
  }

  function handleReflexClick(world) {
    if (!draft || draft.kind !== "reflex") {
      const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
      if (!sn) {
        statusHint.textContent = t("hint_reflex_vertex");
        return;
      }
      const nbs = connectedNeighbors(sn.id);
      if (nbs.length === 2) {
        pushHistory();
        const arc = pushAngleArc(sn.id, nbs[0], nbs[1], true);
        finishAngleArcPlacement(arc);
        return;
      }
      draft = {
        kind: "reflex",
        vertex: sn.id,
        arm1: null,
        cursor: { x: world.x, y: world.y },
      };
      statusHint.textContent = t("hint_reflex_arms");
      draw();
      return;
    }
    const sn = snapRightArm(world.x, world.y, draft.vertex, draft.arm1);
    if (!sn) {
      statusHint.textContent = t("hint_arm_end");
      return;
    }
    if (!draft.arm1) {
      if (sn.id === draft.vertex) return;
      draft.arm1 = sn.id;
      statusHint.textContent = t("hint_second_arm");
      draw();
      return;
    }
    if (sn.id === draft.vertex || sn.id === draft.arm1) return;
    pushHistory();
    const arc = pushAngleArc(draft.vertex, draft.arm1, sn.id, true);
    finishAngleArcPlacement(arc);
  }

  /** Signed minor delta in (-π, π]; reflex uses the complementary major sweep. */
  function angleSweepDelta(ang1, ang2, reflex) {
    let delta = ang2 - ang1;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    if (reflex) {
      if (delta > 0) delta -= Math.PI * 2;
      else delta += Math.PI * 2;
    }
    return delta;
  }

  /**
   * Compact arc in world units. Keep in sync with src/diagram/angle-arc.mjs.
   * effectiveR = min(size, max(10, minArm * 0.30)) unless clamp === false.
   * Text sits near effectiveR + 11, nudged out when the drawn angle is under 25°.
   */
  function angleArcWorld(arc) {
    const v = pointById(arc.vertex);
    const a1 = pointById(arc.arm1);
    const a2 = pointById(arc.arm2);
    if (!v || !a1 || !a2) return null;
    const arm = Math.min(
      Math.hypot(a1.x - v.x, a1.y - v.y),
      Math.hypot(a2.x - v.x, a2.y - v.y)
    );
    let requested = Number(arc.size);
    if (!(requested > 0)) requested = 18;
    const force = arc.clamp === false;
    const effectiveR = force ? requested : Math.min(requested, Math.max(10, arm * 0.3));
    const ang1 = Math.atan2(a1.y - v.y, a1.x - v.x);
    const ang2 = Math.atan2(a2.y - v.y, a2.x - v.x);
    const delta = angleSweepDelta(ang1, ang2, !!arc.reflex);
    const off =
      arc.textRadiusOffset != null && Number.isFinite(Number(arc.textRadiusOffset))
        ? Number(arc.textRadiusOffset)
        : 0;
    let textR = effectiveR + 11 + off;
    const text = String(arc.text || "").trim();
    if (text) {
      const abs = Math.abs(delta);
      const deg = (abs * 180) / Math.PI;
      if (deg > 0.25 && deg < 25) {
        const sin = Math.sin(abs / 2);
        if (sin > 1e-4) textR = Math.max(textR, 10 / sin);
      }
    }
    return { v, effectiveR, ang1, delta, textR, hasText: !!text };
  }


  // ——— Coordinate plots (simple exam axes + multi-curve overlays) ———
  let pendingCoordEditId = null;
  let coordDialogOpen = false;
  /** Window prefs captured when dialog turns angle-axis ON (before suggest). */
  let pendingAngleAxisSaved = null;
  /** Working copy of curves while dialog is open. */
  let coordDialogCurves = [];

  function defaultCurveParams(type) {
    if (type === "line") return { m: -1, c: 4 };
    if (type === "vline") return { x: 0 };
    if (type === "quad") return { a: 1, b: 0, c: 0 };
    if (type === "log") return { a: 1, base: 10 };
    if (type === "ln") return { a: 1 };
    if (type === "exp") return { a: 1, b: Math.E };
    if (type === "circle") return { h: 0, k: 0, r: 2, r2: 4, D: 0, E: 0, F: -4, circleForm: "general" };
    if (type === "sin") return { A: 1, B: 1, C: 0, D: 0 };
    if (type === "cos") return { A: 1, B: 1, C: 0, D: 0 };
    if (type === "tan") return { A: 1, B: 1, C: 0, D: 0 };
    if (type === "log10") return { a: 1, base: 10 };
    return {};
  }

  function defaultCurveLabel() {
    return {
      show: false,
      kind: "formula", // formula | custom
      formulaMode: "algebraic", // algebraic | numeric
      customText: "",
      t: 0.55, // 0–1 along visible curve samples
      n: 0.55, // +n = above curve (screen-up); axis units × unitPx
    };
  }

  function normalizeCurveLabel(lab) {
    const d = defaultCurveLabel();
    if (!lab || typeof lab !== "object") return d;
    let t = Number(lab.t);
    let n = Number(lab.n);
    // migrate legacy free world offsets → default t/n (above line)
    if (!Number.isFinite(t)) t = d.t;
    if (!Number.isFinite(n)) n = d.n;
    t = Math.min(1, Math.max(0, t));
    if (!Number.isFinite(n)) n = d.n;
    n = Math.min(6, Math.max(-6, n));
    const customText =
      lab.customText != null ? String(lab.customText) : lab.text != null ? String(lab.text) : "";
    // Explicit kind:"formula" wins. text / customText without that kind is custom.
    let kind = "formula";
    if (lab.kind === "formula") kind = "formula";
    else if (lab.kind === "custom" || customText.trim() !== "") kind = "custom";
    const show = lab.show != null ? !!lab.show : kind === "custom" && customText.trim() !== "";
    const out = {
      show,
      kind,
      formulaMode: lab.formulaMode === "numeric" ? "numeric" : "algebraic",
      customText,
      n,
    };
    if (lab.t == null || lab.t === "") {
      if (!show) out.t = d.t;
    } else if (Number.isFinite(Number(lab.t))) {
      out.t = Math.min(1, Math.max(0, Number(lab.t)));
    } else if (!show) out.t = d.t;
    return out;
  }

  /**
   * Curve stroke. No color → #111111 on the light canvas / white export,
   * a light stroke on the dark canvas. Never invent white for a missing
   * label or a one-curve plot.
   */
  function coordCurveScreenInk(curve, highlight) {
    if (highlight) return "#1a5fb4";
    const raw = curve && curve.color != null ? String(curve.color).trim() : "";
    if (raw) return raw;
    if (curve && curve.role === "solution") return darkCanvas ? "#f87171" : "#dc2626";
    return darkCanvas ? "#e6e8eb" : "#111111";
  }

  function makeCoordCurve(type, params, label) {
    const t = type === "log10" ? "log" : type || "line";
    return {
      id: uid(),
      type: t,
      params: { ...defaultCurveParams(t), ...(params || {}) },
      label: normalizeCurveLabel(label),
    };
  }

  function coordFmtNum(n) {
    if (!Number.isFinite(n)) return "?";
    if (Math.abs(n) < 1e-12) return "0";
    if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
    const s = (Math.round(n * 1000) / 1000).toString();
    return s;
  }

  function coordFmtBase(base) {
    if (base === Math.E || base === "e" || base === "E") return "e";
    const n = Number(base);
    if (Number.isFinite(n)) return coordFmtNum(n);
    return String(base);
  }

  function coordTerm(coef, sym, first) {
    // algebraic helpers unused; numeric polynomial term
    const c = coef;
    if (!Number.isFinite(c) || Math.abs(c) < 1e-12) return "";
    const abs = Math.abs(c);
    const sign = c < 0 ? "−" : first ? "" : "+";
    const lead = first ? (c < 0 ? "−" : "") : sign;
    const body =
      abs === 1 && sym ? sym : coordFmtNum(abs) + (sym || "");
    if (first) return (c < 0 ? "−" : "") + (abs === 1 && sym ? sym : coordFmtNum(abs) + (sym || ""));
    return (c < 0 ? "−" : "+") + (abs === 1 && sym ? sym : coordFmtNum(abs) + (sym || ""));
  }

  /** Binary +/− with thin spaces for numeric formulaMode (unicode minus). */
  function coordSignedJoin(hasPrev, coef, body) {
    const absBody = body;
    if (!hasPrev) return (coef < 0 ? "−" : "") + absBody;
    return (coef < 0 ? " − " : " + ") + absBody;
  }

  function coordCurveFormulaText(curve, mode, optPlot) {
    const p = curve.params || {};
    const type = curve.type || "line";
    const alg = mode !== "numeric";
    if (type === "vline") {
      if (alg) return "x = k";
      return "x = " + coordFmtNum(p.x ?? 0);
    }
    if (type === "line") {
      if (alg) return "y = mx+c";
      const m = p.m ?? 1;
      const c = p.c ?? 0;
      let s = "y = ";
      if (Math.abs(m) < 1e-12) s += (c < 0 ? "−" : "") + coordFmtNum(Math.abs(c));
      else {
        if (Math.abs(m - 1) < 1e-12) s += "x";
        else if (Math.abs(m + 1) < 1e-12) s += "−x";
        else s += (m < 0 ? "−" : "") + coordFmtNum(Math.abs(m)) + "x";
        if (Math.abs(c) >= 1e-12) s += coordSignedJoin(true, c, coordFmtNum(Math.abs(c)));
      }
      return s;
    }
    if (type === "quad") {
      if (alg) return "y = ax²+bx+c";
      const a = p.a ?? 1;
      const b = p.b ?? 0;
      const c = p.c ?? 0;
      let parts = [];
      if (Math.abs(a) >= 1e-12) {
        if (Math.abs(a - 1) < 1e-12) parts.push("x²");
        else if (Math.abs(a + 1) < 1e-12) parts.push("−x²");
        else parts.push((a < 0 ? "−" : "") + coordFmtNum(Math.abs(a)) + "x²");
      }
      if (Math.abs(b) >= 1e-12) {
        const abs = Math.abs(b);
        const body = abs === 1 ? "x" : coordFmtNum(abs) + "x";
        parts.push(coordSignedJoin(parts.length > 0, b, body));
      }
      if (Math.abs(c) >= 1e-12 || !parts.length) {
        parts.push(coordSignedJoin(parts.length > 0, c, coordFmtNum(Math.abs(c))));
      }
      return "y = " + parts.join("");
    }
    if (type === "log" || type === "log10") {
      if (alg) return "y = a·log_b(x)";
      const a = p.a ?? 1;
      const base = type === "log10" ? 10 : coordLogBase(p);
      const bs = coordFmtBase(base);
      let head = "y = ";
      if (Math.abs(a - 1) < 1e-12) head += "log";
      else if (Math.abs(a + 1) < 1e-12) head += "−log";
      else head += coordFmtNum(a) + "log";
      return head + (bs === "10" ? "₁₀" : "₍" + bs + "₎") + "(x)";
    }
    if (type === "ln") {
      if (alg) return "y = a·ln(x)";
      const a = p.a ?? 1;
      if (Math.abs(a - 1) < 1e-12) return "y = ln(x)";
      if (Math.abs(a + 1) < 1e-12) return "y = −ln(x)";
      return "y = " + coordFmtNum(a) + "ln(x)";
    }
    if (type === "exp") {
      if (alg) return "y = a·bˣ";
      const a = p.a ?? 1;
      const b = p.b ?? Math.E;
      const bs = b === Math.E ? "e" : coordFmtNum(b);
      let head = "y = ";
      if (Math.abs(a - 1) < 1e-12) head += "";
      else if (Math.abs(a + 1) < 1e-12) head += "−";
      else head += coordFmtNum(a) + "·";
      return head + bs + "ˣ";
    }
    if (type === "circle") {
      const form =
        p.circleForm === "center" ? "center" : p.circleForm === "standard" ? "standard" : "general";
      if (alg) {
        if (form === "center") return "centre (h,k), r";
        if (form === "standard") return "(x−h)²+(y−k)²=r²";
        return "x²+y²+Dx+Ey+F=0";
      }
      const h = p.h ?? 0;
      const k = p.k ?? 0;
      const r = coordCircleRadius(p);
      const r2 = Number.isFinite(Number(p.r2)) ? Number(p.r2) : r * r;
      if (form === "center") {
        return "centre (" + coordFmtNum(h) + "," + coordFmtNum(k) + "), r=" + coordFmtNum(r);
      }
      if (form === "standard") {
        const hx = Math.abs(h) < 1e-12 ? "x" : "x" + (h < 0 ? "+" : "−") + coordFmtNum(Math.abs(h));
        const ky = Math.abs(k) < 1e-12 ? "y" : "y" + (k < 0 ? "+" : "−") + coordFmtNum(Math.abs(k));
        return "(" + hx + ")²+(" + ky + ")²=" + coordFmtNum(Math.abs(r2));
      }
      // general numeric: x²+y²+Dx+Ey+F=0
      const D = Number.isFinite(Number(p.D)) ? Number(p.D) : -2 * h;
      const E = Number.isFinite(Number(p.E)) ? Number(p.E) : -2 * k;
      const F = Number.isFinite(Number(p.F)) ? Number(p.F) : h * h + k * k - r2;
      let s = "x²+y²";
      if (Math.abs(D) >= 1e-12) s += coordSignedJoin(true, D, coordFmtNum(Math.abs(D)) + "x");
      if (Math.abs(E) >= 1e-12) s += coordSignedJoin(true, E, coordFmtNum(Math.abs(E)) + "y");
      if (Math.abs(F) >= 1e-12) s += coordSignedJoin(true, F, coordFmtNum(Math.abs(F)));
      return s + " = 0";
    }
    if (type === "sin" || type === "cos" || type === "tan") {
      const fn = type;
      const A = p.A ?? 1;
      const B = p.B ?? 1;
      const C = p.C ?? 0;
      const D = p.D ?? 0;
      const deg = !!optPlot && optPlot.xAngleUnit === "deg";
      if (alg) {
        if (type === "tan") return deg ? "y = A tan((Bx)°)" : "y = A tan(Bx)";
        return deg ? "y = A " + fn + "((Bx+C)°)+D" : "y = A " + fn + "(Bx+C)+D";
      }
      // numeric pretty print
      let s = "y = ";
      const absA = Math.abs(A);
      if (A < 0) s += "−";
      if (absA !== 1) s += coordFmtNum(absA);
      s += fn + "(";
      let arg = "";
      if (Math.abs(B - 1) < 1e-12) arg += "x";
      else if (Math.abs(B + 1) < 1e-12) arg += "−x";
      else arg += (B < 0 ? "−" : "") + coordFmtNum(Math.abs(B)) + "x";
      if (type !== "tan" && Math.abs(C) >= 1e-12) {
        arg += coordSignedJoin(true, C, coordFmtNum(Math.abs(C)));
      }
      s += deg ? "(" + arg + ")°" : arg;
      s += ")";
      if (type !== "tan" && Math.abs(D) >= 1e-12) {
        s += coordSignedJoin(true, D, coordFmtNum(Math.abs(D)));
      }
      return s;
    }
    return "";
  }

  function coordCurveLabelText(curve, plot) {
    const lab = normalizeCurveLabel(curve && curve.label);
    if (!lab.show) return "";
    if (lab.kind === "custom") return (lab.customText || "").trim();
    return coordCurveFormulaText(curve, lab.formulaMode, plot);
  }

  /** Visible sample points for label attachment. */
  function coordCurveLabelSamples(plot, curve) {
    return coordSampleOneCurve(plot, curve).filter(Boolean);
  }

  /**
   * Local tangent + normal at sample index.
   * Normal is oriented so +n is screen-up (world −y) = 「線上方」.
   */
  function coordCurveFrameAt(pts, idx) {
    const i0 = Math.max(0, idx - 1);
    const i1 = Math.min(pts.length - 1, idx + 1);
    let tx = pts[i1].x - pts[i0].x;
    let ty = pts[i1].y - pts[i0].y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    // Rotate +90° in y-down coords, then flip so normal points up (ny ≤ 0)
    let nx = -ty;
    let ny = tx;
    if (ny > 0 || (Math.abs(ny) < 1e-9 && nx < 0)) {
      nx = -nx;
      ny = -ny;
    }
    return { tx, ty, nx, ny };
  }

  /**
   * Place label at fraction t along curve with normal offset n (axis units).
   * +n = above the curve (screen-up). Stays attached when unitPx changes.
   */
  function coordCurveLabelPlacement(plot, curve, t, n) {
    const pts = coordCurveLabelSamples(plot, curve);
    const tt = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0.55));
    const nn = Number.isFinite(n) ? n : 0.55;
    if (!pts.length) {
      const fallback = coordWorldFromAxis(
        plot,
        (plot.xmin + plot.xmax) * 0.55,
        (plot.ymin + plot.ymax) * 0.5
      );
      return {
        pos: {
          x: fallback.x,
          y: fallback.y - nn * (plot.unitPx || 40),
        },
        idx: 0,
        pts,
      };
    }
    const idx = Math.min(pts.length - 1, Math.round(tt * (pts.length - 1)));
    const p = pts[idx];
    const fr = coordCurveFrameAt(pts, idx);
    const off = nn * (plot.unitPx || 40);
    return {
      pos: { x: p.x + fr.nx * off, y: p.y + fr.ny * off },
      idx,
      pts,
      tan: { x: fr.tx, y: fr.ty },
      nor: { x: fr.nx, y: fr.ny },
    };
  }

  function coordAxisClearance(plot, x, y, others) {
    let best = Math.min(Math.abs(x - plot.ox), Math.abs(y - plot.oy));
    for (const q of others) best = Math.min(best, Math.hypot(x - q.x, y - q.y));
    return best;
  }

  function coordCurveLabelAvoid(plot, curve, n) {
    const pts = coordCurveLabelSamples(plot, curve);
    const nn = Number.isFinite(n) ? n : 0.55;
    const unit = plot.unitPx || 40;
    if (!pts.length) return coordCurveLabelPlacement(plot, curve, 0.55, nn).pos;
    const others = [];
    for (const other of plot.curves || []) {
      if (!other || other === curve || (other.id && curve.id && other.id === curve.id)) continue;
      for (const p of coordSampleOneCurve(plot, other)) if (p) others.push(p);
    }
    let best = null;
    let bestScore = -Infinity;
    for (const t of [0.15, 0.3, 0.5, 0.7, 0.85]) {
      const idx = Math.min(pts.length - 1, Math.round(t * (pts.length - 1)));
      const p = pts[idx];
      const score = coordAxisClearance(plot, p.x, p.y, others);
      if (score > bestScore + 1e-6) {
        bestScore = score;
        best = { p, idx };
      }
    }
    if (!best) best = { p: pts[0], idx: 0 };
    const fr = coordCurveFrameAt(pts, best.idx);
    const off = nn * unit;
    const a = { x: best.p.x + fr.nx * off, y: best.p.y + fr.ny * off };
    const b = { x: best.p.x - fr.nx * off, y: best.p.y - fr.ny * off };
    const ca = coordAxisClearance(plot, a.x, a.y, others);
    const cb = coordAxisClearance(plot, b.x, b.y, others);
    return cb > ca + 1e-6 ? b : a;
  }

  function coordCurveLabelWorldPos(plot, curve) {
    if (diagramMod && typeof diagramMod.curveLabelWorld === "function") {
      const hit = diagramMod.curveLabelWorld(plot, curve);
      if (hit) return { x: hit.x, y: hit.y };
    }
    const rawT = curve && curve.label ? curve.label.t : undefined;
    const lab = normalizeCurveLabel(curve && curve.label);
    const explicit =
      rawT != null &&
      rawT !== "" &&
      !(typeof rawT === "string" && String(rawT).trim().toLowerCase() === "auto") &&
      Number.isFinite(Number(rawT));
    if (!explicit) return coordCurveLabelAvoid(plot, curve, lab.n);
    return coordCurveLabelPlacement(plot, curve, Number(rawT), lab.n).pos;
  }

  /** Update label t/n from a world pointer so it slides along the curve. */
  function assignCoordCurveLabelFromWorld(plot, curve, wx, wy) {
    if (!curve.label) curve.label = defaultCurveLabel();
    const lab = normalizeCurveLabel(curve.label);
    const pts = coordCurveLabelSamples(plot, curve);
    if (!pts.length) {
      curve.label = { ...lab, show: true, t: 0.55, n: 0.55 };
      return;
    }
    let bestI = 0;
    let bestD = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = dist({ x: wx, y: wy }, pts[i]);
      if (d < bestD) {
        bestD = d;
        bestI = i;
      }
    }
    const t = pts.length === 1 ? 0.5 : bestI / (pts.length - 1);
    const fr = coordCurveFrameAt(pts, bestI);
    const dx = wx - pts[bestI].x;
    const dy = wy - pts[bestI].y;
    let n = (dx * fr.nx + dy * fr.ny) / (plot.unitPx || 40);
    if (!Number.isFinite(n)) n = 0.55;
    n = Math.min(6, Math.max(-6, n));
    // Mutate the live curve object (must be plot.curves entry, not a copy)
    curve.label = { ...lab, show: true, t, n };
  }

  /**
   * Normalize a coord plot in place (keeps curve object identity).
   * Critical for label drag — writers must mutate live plot.curves[].
   */
  function ensureCoordPlot(plot) {
    if (!plot || typeof plot !== "object") return null;
    if (!Array.isArray(plot.curves)) {
      const curves = [];
      const legacyType = plot.curveType || "none";
      if (legacyType && legacyType !== "none") {
        let t = legacyType;
        let params = { ...(plot.params || {}) };
        if (t === "log10") {
          t = "log";
          if (params.base == null) params.base = 10;
        }
        curves.push(makeCoordCurve(t, params));
      }
      plot.curves = curves;
    } else {
      for (let i = 0; i < plot.curves.length; i++) {
        const c = plot.curves[i];
        if (!c || typeof c !== "object") {
          plot.curves[i] = makeCoordCurve("line");
          continue;
        }
        if (!c.id) c.id = uid();
        let typ = c.type === "log10" ? "log" : c.type || "line";
        c.type = typ;
        c.params = { ...defaultCurveParams(typ), ...(c.params || {}) };
        if (typ === "log" && (c.params.base == null || c.params.base === 0)) {
          c.params.base = 10;
        }
        if (typ === "circle") c.params = syncCircleParams(c.params);
        c.label = normalizeCurveLabel(c.label);
        if (c.color != null && String(c.color).trim() !== "") c.color = String(c.color).trim();
        else delete c.color;
        if (c.style !== "solid" && c.style !== "dashed" && c.style !== "dotted" && c.style !== "dashdot") delete c.style;
        if (!Array.isArray(c.domain) || c.domain.length < 2) delete c.domain;
        else {
          const a = Number(c.domain[0]);
          const b = Number(c.domain[1]);
          if (!Number.isFinite(a) || !Number.isFinite(b)) delete c.domain;
          else c.domain = [a, b];
        }
      }
    }
    if (plot.showTickLabels == null) plot.showTickLabels = true;
    if (plot.showTicks == null) plot.showTicks = true;
    if (plot.showOrigin == null) plot.showOrigin = true;
    plot.xAngleUnit = plot.xAngleUnit === "deg" ? "deg" : "rad";
    plot.angleAxisOn = !!plot.angleAxisOn;
    if (plot.angleAxisSaved && typeof plot.angleAxisSaved === "object") {
      const s = plot.angleAxisSaved;
      plot.angleAxisSaved = {
        xmin: Number(s.xmin),
        xmax: Number(s.xmax),
        ymin: Number(s.ymin),
        ymax: Number(s.ymax),
        showTickLabels: s.showTickLabels !== false,
      };
      if (
        !Number.isFinite(plot.angleAxisSaved.xmin) ||
        !Number.isFinite(plot.angleAxisSaved.xmax) ||
        !Number.isFinite(plot.angleAxisSaved.ymin) ||
        !Number.isFinite(plot.angleAxisSaved.ymax)
      ) {
        delete plot.angleAxisSaved;
      }
    } else if (!plot.angleAxisOn) {
      delete plot.angleAxisSaved;
    }
    if (!Number.isFinite(plot.unitPx) || plot.unitPx <= 0) plot.unitPx = 40;
    delete plot.curveType;
    return plot;
  }

  /** Migrate / clone for load — returns a fresh normalized object. */
  function normalizeCoordPlot(raw) {
    if (!raw || typeof raw !== "object") return null;
    const plot = { ...raw };
    if (Array.isArray(raw.curves)) {
      plot.curves = raw.curves.map((c) => {
        const out = {
          id: (c && c.id) || uid(),
          type: c && c.type,
          params: { ...((c && c.params) || {}) },
          label: c && c.label ? { ...c.label } : undefined,
          style: c && c.style,
          domain: c && c.domain ? c.domain.slice() : undefined,
        };
        if (c && c.color != null && String(c.color).trim() !== "") out.color = String(c.color).trim();
        if (c && (c.role === "solution" || c.role === "question")) out.role = c.role;
        if (c && Number.isInteger(Number(c.solutionStep)) && Number(c.solutionStep) > 0) {
          out.solutionStep = Number(c.solutionStep);
        }
        return out;
      });
    } else {
      delete plot.curves;
    }
    return ensureCoordPlot(plot);
  }

  function defaultCoordPlot(ox, oy) {
    return {
      id: uid(),
      ox,
      oy,
      unitPx: 40,
      xmin: -2,
      xmax: 6,
      ymin: -2,
      ymax: 6,
      axisLabelX: "x",
      axisLabelY: "y",
      showOrigin: true,
      showTicks: true,
      showTickLabels: true,
      xAngleUnit: "rad",
      angleAxisOn: false,
      curves: [],
    };
  }

  function parseCoordWindow(str) {
    const parts = String(str || "")
      .split(/[,;\s]+/)
      .map((x) => parseFloat(x))
      .filter((n) => Number.isFinite(n));
    if (parts.length < 4) return null;
    let [xmin, xmax, ymin, ymax] = parts;
    if (xmin === xmax) xmax = xmin + 1;
    if (ymin === ymax) ymax = ymin + 1;
    if (xmin > xmax) [xmin, xmax] = [xmax, xmin];
    if (ymin > ymax) [ymin, ymax] = [ymax, ymin];
    return { xmin, xmax, ymin, ymax };
  }

  function coordPlotScales(plot) {
    const unit = Number(plot && plot.unitPx);
    const base = Number.isFinite(unit) && unit > 0 ? unit : 40;
    const xu = plot && plot.xUnitPx != null ? Number(plot.xUnitPx) : base;
    const yu = plot && plot.yUnitPx != null ? Number(plot.yUnitPx) : base;
    return {
      unitPx: base,
      xUnitPx: xu > 0 ? xu : base,
      yUnitPx: yu > 0 ? yu : base,
    };
  }

  function coordPlotFrameLocal(plot) {
    if (diagramMod && typeof diagramMod.coordPlotFrame === "function") {
      return diagramMod.coordPlotFrame(plot);
    }
    const s = coordPlotScales(plot);
    const ox = Number(plot && plot.ox) || 0;
    const oy = Number(plot && plot.oy) || 0;
    const xmin = plot && plot.xmin != null ? Number(plot.xmin) : -2;
    const xmax = plot && plot.xmax != null ? Number(plot.xmax) : 6;
    const ymin = plot && plot.ymin != null ? Number(plot.ymin) : -2;
    const ymax = plot && plot.ymax != null ? Number(plot.ymax) : 6;
    const xLog = !!(plot && plot.xScale === "log" && xmin > 0 && xmax > xmin);
    const yLog = !!(plot && plot.yScale === "log" && ymin > 0 && ymax > ymin);
    const xRev = !!(plot && plot.xReverse === true);
    const yRev = !!(plot && plot.yReverse === true);
    const xLeft = xLog ? ox : ox + xmin * s.xUnitPx;
    const xRight = xLog
      ? ox + (Number(plot.plotW) > 0 ? Number(plot.plotW) : (Math.log10(xmax) - Math.log10(xmin)) * s.xUnitPx)
      : ox + xmax * s.xUnitPx;
    const yBottom = yLog ? oy : oy - ymin * s.yUnitPx;
    const yTop = yLog
      ? oy - (Number(plot.plotH) > 0 ? Number(plot.plotH) : (Math.log10(ymax) - Math.log10(ymin)) * s.yUnitPx)
      : oy - ymax * s.yUnitPx;
    const xZeroIn = !xLog && xmin <= 1e-9 && xmax >= -1e-9;
    const yZeroIn = !yLog && ymin <= 1e-9 && ymax >= -1e-9;
    const axisX = xZeroIn
      ? xRev
        ? xLeft + (1 - (0 - xmin) / Math.max(1e-9, xmax - xmin)) * (xRight - xLeft)
        : ox
      : xLeft;
    const axisY = yZeroIn
      ? yRev
        ? yBottom - (1 - (0 - ymin) / Math.max(1e-9, ymax - ymin)) * (yBottom - yTop)
        : oy
      : yBottom;
    return { ox, oy, xmin, xmax, ymin, ymax, xLeft, xRight, yTop, yBottom, axisX, axisY, xLog, yLog, xRev, yRev, xZeroIn, yZeroIn, scales: s };
  }

  function coordWorldFromAxis(plot, u, v) {
    if (diagramMod && typeof diagramMod.coordWorldFromAxis === "function") {
      return diagramMod.coordWorldFromAxis(plot, u, v);
    }
    const f = coordPlotFrameLocal(plot);
    let x;
    if (!f.xLog && !f.xRev) x = f.ox + u * f.scales.xUnitPx;
    else {
      let t = f.xLog
        ? (Math.log10(u) - Math.log10(f.xmin)) / Math.max(1e-12, Math.log10(f.xmax) - Math.log10(f.xmin))
        : (u - f.xmin) / Math.max(1e-12, f.xmax - f.xmin);
      if (f.xRev) t = 1 - t;
      x = f.xLeft + t * (f.xRight - f.xLeft);
    }
    let y;
    if (!f.yLog && !f.yRev) y = f.oy - v * f.scales.yUnitPx;
    else {
      let t = f.yLog
        ? (Math.log10(v) - Math.log10(f.ymin)) / Math.max(1e-12, Math.log10(f.ymax) - Math.log10(f.ymin))
        : (v - f.ymin) / Math.max(1e-12, f.ymax - f.ymin);
      if (f.yRev) t = 1 - t;
      y = f.yBottom - t * (f.yBottom - f.yTop);
    }
    return { x, y };
  }

  function coordAxisOverhangPx(plot) {
    const unitPx = (plot && plot.unitPx) || 40;
    const showDefault = plot && plot.showTicks !== false && plot.showTickLabels !== false;
    const explicit = !!(plot && (Array.isArray(plot.xTicks) || Array.isArray(plot.yTicks)));
    if (!showDefault && !explicit) return { pos: 0, neg: 0 };
    return {
      pos: Math.max(24, Math.min(28, unitPx * 0.6)),
      neg: 12,
    };
  }

  function coordPlotBounds(plot) {
    if (diagramMod && typeof diagramMod.coordPlotBounds === "function") {
      return diagramMod.coordPlotBounds(plot);
    }
    const oh = coordAxisOverhangPx(plot);
    const pad = 16;
    const corners = [
      coordWorldFromAxis(plot, plot.xmin, plot.ymin),
      coordWorldFromAxis(plot, plot.xmax, plot.ymin),
      coordWorldFromAxis(plot, plot.xmin, plot.ymax),
      coordWorldFromAxis(plot, plot.xmax, plot.ymax),
    ];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of corners) {
      if (c.x < minX) minX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.x > maxX) maxX = c.x;
      if (c.y > maxY) maxY = c.y;
    }
    minX -= oh.neg;
    maxX += oh.pos;
    minY -= oh.pos;
    const lyName = coordAxisNameText(plot.axisLabelY, "y");
    const lyPlace = coordYAxisNamePlace(lyName);
    if (lyName && lyPlace.dx < 0) {
      const scales = coordPlotScales(plot);
      const tipX = plot.ox;
      const tipY = plot.oy - plot.ymax * scales.yUnitPx - oh.pos;
      const fs = 16;
      const tw = Math.max(fs, Array.from(lyName).length * fs * 0.62);
      if (tipX + lyPlace.dx - tw < minX) minX = tipX + lyPlace.dx - tw;
      if (tipY + lyPlace.dy - fs < minY) minY = tipY + lyPlace.dy - fs;
      if (tipY + lyPlace.dy + fs * 0.45 > maxY) maxY = tipY + lyPlace.dy + fs * 0.45;
    }
    maxY += oh.neg;
    if (coordXNameOnRight(plot)) {
      const lx = coordAxisNameText(plot.axisLabelX, "x");
      if (lx) {
        const scales = coordPlotScales(plot);
        const tipX = plot.ox + plot.xmax * scales.xUnitPx + oh.pos;
        const fs = 16;
        const tw = Math.max(fs, lx.length * fs * 0.62);
        maxX = Math.max(maxX, tipX + 18 + tw);
        minY = Math.min(minY, plot.oy - fs);
        maxY = Math.max(maxY, plot.oy + fs);
      }
    }
    return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
  }

  /**
   * One-character y titles stay at the arrow tip + (4, -2).
   * Longer titles are right-aligned at ox−9.
   */
  function coordYAxisNamePlace(text, arrow) {
    if (diagramMod && typeof diagramMod.coordYAxisNamePlace === "function") {
      return diagramMod.coordYAxisNamePlace(text, arrow);
    }
    const s = text == null ? "" : String(text);
    if (Array.from(s).length <= 1) return { anchor: "start", align: "left", dx: 4, dy: -2 };
    const size = Number(arrow);
    const arrowPx = Number.isFinite(size) && size > 0 ? size : 7;
    const wing = arrowPx * Math.abs(Math.cos(-Math.PI / 2 - 0.82 * Math.PI));
    const clear = Math.round((wing + 5) * 100) / 100;
    return { anchor: "end", align: "right", dx: -Math.max(10, clear), dy: 6 };
  }

  /** undefined/null → fallback. false, blank, and whitespace hide the name. */
  function coordAxisNameText(value, fallback) {
    if (diagramMod && typeof diagramMod.coordAxisLabelText === "function") {
      return diagramMod.coordAxisLabelText(value, fallback);
    }
    if (value == null) return fallback;
    if (value === false) return "";
    return String(value).trim();
  }

  function coordXNameOnRight(plot) {
    if (diagramMod && typeof diagramMod.coordXAxisNamePlacement === "function") {
      return diagramMod.coordXAxisNamePlacement(plot) === "right";
    }
    return !!(plot && String(plot.axisLabelXPos || "").trim().toLowerCase() === "right");
  }

  function coordLogBase(params) {
    const b = params && params.base;
    if (b === "e" || b === "E") return Math.E;
    const n = Number(b);
    if (Number.isFinite(n) && n > 0 && n !== 1) return n;
    return 10;
  }

  /** Resolve circle radius from synced h/k/r fields. */
  function coordCircleRadius(params) {
    const p = params || {};
    if (Number.isFinite(Number(p.r)) && Number(p.r) > 0) return Number(p.r);
    if (Number.isFinite(Number(p.r2)) && Number(p.r2) > 0) return Math.sqrt(Number(p.r2));
    return 1;
  }

  /**
   * Keep circle params consistent across general / standard / centre forms.
   * General: x²+y²+Dx+Ey+F=0 → h=-D/2, k=-E/2, r²=(D²+E²)/4−F
   */
  function syncCircleParams(params) {
    const p = { ...(params || {}) };
    const form =
      p.circleForm === "center" || p.circleForm === "standard" || p.circleForm === "general"
        ? p.circleForm
        : "general";
    p.circleForm = form;

    if (form === "general") {
      let D = Number(p.D);
      let E = Number(p.E);
      let F = Number(p.F);
      if (!Number.isFinite(D)) D = 0;
      if (!Number.isFinite(E)) E = 0;
      if (!Number.isFinite(F)) F = -4;
      p.D = D;
      p.E = E;
      p.F = F;
      const h = -D / 2;
      const k = -E / 2;
      let r2 = (D * D + E * E) / 4 - F;
      if (!(r2 > 1e-12)) {
        // invalid → fall back to unit circle at origin in general coeffs
        r2 = 1;
        p.D = 0;
        p.E = 0;
        p.F = -1;
      }
      p.h = h;
      p.k = k;
      p.r2 = r2;
      p.r = Math.sqrt(r2);
      return p;
    }

    if (form === "standard") {
      let r2 = Number(p.r2);
      if (!Number.isFinite(r2) || r2 < 0) {
        const r = Math.abs(Number(p.r));
        r2 = Number.isFinite(r) ? r * r : 4;
      }
      if (!(r2 > 1e-12)) r2 = 1;
      const h = Number.isFinite(Number(p.h)) ? Number(p.h) : 0;
      const k = Number.isFinite(Number(p.k)) ? Number(p.k) : 0;
      p.h = h;
      p.k = k;
      p.r2 = r2;
      p.r = Math.sqrt(r2);
    } else {
      // center
      let r = Math.abs(Number(p.r));
      if (!Number.isFinite(r) || r <= 0) r = 2;
      const h = Number.isFinite(Number(p.h)) ? Number(p.h) : 0;
      const k = Number.isFinite(Number(p.k)) ? Number(p.k) : 0;
      p.h = h;
      p.k = k;
      p.r = r;
      p.r2 = r * r;
    }
    // derive general coeffs from centre/radius
    p.D = -2 * p.h;
    p.E = -2 * p.k;
    p.F = p.h * p.h + p.k * p.k - p.r2;
    return p;
  }

  function coordEvalY(curve, x, plot) {
    const p = curve.params || {};
    const type = curve.type || "none";
    if (type === "line") return (p.m ?? 1) * x + (p.c ?? 0);
    if (type === "quad") return (p.a ?? 1) * x * x + (p.b ?? 0) * x + (p.c ?? 0);
    if (type === "cubic") return (p.a ?? 1) * x * x * x + (p.b ?? 0) * x * x + (p.c ?? 0) * x + (p.d ?? 0);
    if (type === "poly") {
      const coeffs = Array.isArray(p.coeffs) ? p.coeffs : [];
      if (!coeffs.length) return NaN;
      let acc = 0;
      for (let i = coeffs.length - 1; i >= 0; i--) acc = acc * x + (Number(coeffs[i]) || 0);
      return acc;
    }
    if (type === "reciprocal") {
      const dx = x - (p.h ?? 0);
      if (Math.abs(dx) < 1e-6) return NaN;
      const denom = Math.pow(dx, p.p ?? 1);
      if (!Number.isFinite(denom) || Math.abs(denom) < 1e-12) return NaN;
      return (p.a ?? 1) / denom + (p.k ?? 0);
    }
    if (type === "normal") {
      const mu = p.mu ?? 0;
      const sigma = p.sigma ?? 1;
      if (!(sigma > 0)) return NaN;
      const A = p.A != null && Number.isFinite(Number(p.A)) ? Number(p.A) : 1 / (sigma * Math.sqrt(2 * Math.PI));
      const z = (x - mu) / sigma;
      return A * Math.exp(-0.5 * z * z);
    }
    if (type === "power") {
      const dx = x - (p.h ?? 0);
      const pow = p.p ?? 2;
      if (dx < 0 && !Number.isInteger(pow)) return NaN;
      return (p.a ?? 1) * Math.pow(dx, pow) + (p.k ?? 0);
    }
    if (type === "sqrt") {
      const inside = (p.b ?? 1) * (x - (p.h ?? 0));
      if (inside < 0) return NaN;
      return (p.a ?? 1) * Math.sqrt(inside) + (p.k ?? 0);
    }
    if (type === "abs") {
      return (p.a ?? 1) * Math.abs(x - (p.h ?? 0)) + (p.k ?? 0);
    }
    if (type === "log" || type === "log10") {
      const arg = (p.c ?? 1) * (x - (p.h ?? 0));
      if (arg <= 0) return NaN;
      const base = type === "log10" ? 10 : coordLogBase(p);
      const denom = Math.log(base);
      if (!Number.isFinite(denom) || Math.abs(denom) < 1e-15) return NaN;
      return (p.a ?? 1) * (Math.log(arg) / denom) + (p.k ?? 0);
    }
    if (type === "ln") {
      const arg = (p.c ?? 1) * (x - (p.h ?? 0));
      if (arg <= 0) return NaN;
      return (p.a ?? 1) * Math.log(arg) + (p.k ?? 0);
    }
    if (type === "exp") {
      const a = p.a ?? 1;
      const b = p.b ?? Math.E;
      if (!(b > 0)) return NaN;
      return a * Math.pow(b, (p.k ?? 1) * (x - (p.h ?? 0))) + (p.d ?? 0);
    }
    if (type === "sin" || type === "cos" || type === "tan") {
      const A = p.A ?? 1;
      const B = p.B ?? 1;
      const C = p.C ?? 0;
      const D = p.D ?? 0;
      // Trig-unit mode only: when deg, treat Bx+C as degrees (axes stay numeric)
      let arg = B * x + C;
      if (coordIsDeg(plot)) arg *= Math.PI / 180;
      if (type === "tan") {
        const c = Math.cos(arg);
        if (Math.abs(c) < 1e-3) return NaN;
        return A * Math.tan(arg) + D;
      }
      if (type === "sin") return A * Math.sin(arg) + D;
      return A * Math.cos(arg) + D;
    }
    return NaN;
  }

  function coordSampleOneCurve(plot, curve) {
    if (diagramMod && typeof diagramMod.coordSampleOneCurve === "function") {
      return diagramMod.coordSampleOneCurve(plot, curve);
    }
    const type = curve.type || "none";
    if (!type || type === "none") return [];
    const pts = [];
    const dom = coordCurveDomainOf(curve);
    if (type === "polyline" || type === "spline") {
      const rawPts = (curve.params && Array.isArray(curve.params.points) ? curve.params.points : null) ||
        (Array.isArray(curve.points) ? curve.points : []);
      const runs = [];
      let cur = [];
      for (const entry of rawPts) {
        if (entry == null) {
          if (cur.length) { runs.push(cur); cur = []; }
          continue;
        }
        const u = Array.isArray(entry) ? Number(entry[0]) : Number(entry.x != null ? entry.x : entry.u);
        const v = Array.isArray(entry) ? Number(entry[1]) : Number(entry.y != null ? entry.y : entry.v);
        if (!Number.isFinite(u) || !Number.isFinite(v)) continue;
        const wp = coordWorldFromAxis(plot, u, v);
        if (Number.isFinite(wp.x) && Number.isFinite(wp.y)) cur.push(wp);
      }
      if (cur.length) runs.push(cur);
      const tension = curve.params && curve.params.tension != null ? Number(curve.params.tension) : 0.5;
      const s = Math.max(0, Math.min(1, Number.isFinite(tension) ? tension : 0.5));
      for (let r = 0; r < runs.length; r++) {
        if (r > 0) pts.push(null);
        const run = runs[r];
        if (type === "spline" && run.length > 2) {
          for (let i = 0; i < run.length - 1; i++) {
            const p0 = run[Math.max(0, i - 1)], p1 = run[i], p2 = run[i + 1], p3 = run[Math.min(run.length - 1, i + 2)];
            const m1x = s * (p2.x - p0.x), m1y = s * (p2.y - p0.y);
            const m2x = s * (p3.x - p1.x), m2y = s * (p3.y - p1.y);
            for (let k = 0; k < 14; k++) {
              const t = k / 14, t2 = t * t, t3 = t2 * t;
              pts.push({
                x: (2 * t3 - 3 * t2 + 1) * p1.x + (t3 - 2 * t2 + t) * m1x + (-2 * t3 + 3 * t2) * p2.x + (t3 - t2) * m2x,
                y: (2 * t3 - 3 * t2 + 1) * p1.y + (t3 - 2 * t2 + t) * m1y + (-2 * t3 + 3 * t2) * p2.y + (t3 - t2) * m2y,
              });
            }
          }
          pts.push(run[run.length - 1]);
        } else {
          for (const wp of run) pts.push(wp);
        }
      }
      return pts;
    }
    if (type === "circle") {
      const p = curve.params || {};
      const h = p.h ?? 0;
      const k = p.k ?? 0;
      const r = coordCircleRadius(p);
      const n = 96;
      for (let i = 0; i <= n; i++) {
        const ang = (i / n) * Math.PI * 2;
        const u = h + r * Math.cos(ang);
        const v = k + r * Math.sin(ang);
        const outsideDom = dom && (u < dom[0] - 1e-9 || u > dom[1] + 1e-9);
        if (outsideDom || u < plot.xmin || u > plot.xmax || v < plot.ymin || v > plot.ymax) {
          pts.push(null);
        } else {
          pts.push(coordWorldFromAxis(plot, u, v));
        }
      }
      return pts;
    }
    if (type === "vline") {
      const x = Number((curve.params || {}).x);
      if (!Number.isFinite(x)) return pts;
      if (dom && (x < dom[0] - 1e-9 || x > dom[1] + 1e-9)) return pts;
      if (x < plot.xmin - 1e-9 || x > plot.xmax + 1e-9) return pts;
      return [coordWorldFromAxis(plot, x, plot.ymin), coordWorldFromAxis(plot, x, plot.ymax)];
    }
    const needsPosX = type === "log" || type === "log10" || type === "ln";
    const isTrig = type === "sin" || type === "cos" || type === "tan";
    const n = isTrig ? 280 : 160;
    let x0 = plot.xmin;
    let x1 = plot.xmax;
    if (dom) {
      x0 = Math.max(x0, dom[0]);
      x1 = Math.min(x1, dom[1]);
    }
    if (needsPosX) x0 = Math.max(x0, 1e-4);
    if (x1 <= x0) return pts;
    let prevU = null;
    let prevV = null;
    let prevIn = false;
    const yLo = plot.ymin;
    const yHi = plot.ymax;
    const clipY = (u0, v0, u1, v1) => {
      const in0 = v0 >= yLo - 1e-9 && v0 <= yHi + 1e-9;
      const outV = in0 ? v1 : v0;
      const bound = outV > yHi ? yHi : outV < yLo ? yLo : null;
      if (bound == null) return null;
      const dy = v1 - v0;
      if (Math.abs(dy) < 1e-15) return null;
      const t = (bound - v0) / dy;
      if (t < -1e-6 || t > 1 + 1e-6) return null;
      const tt = Math.min(1, Math.max(0, t));
      return { u: u0 + tt * (u1 - u0), v: bound };
    };
    const crossWin = (u0, v0, u1, v1) => {
      const dy = v1 - v0;
      if (Math.abs(dy) < 1e-15) return null;
      let t0 = (yLo - v0) / dy;
      let t1 = (yHi - v0) / dy;
      if (t0 > t1) [t0, t1] = [t1, t0];
      const lo = Math.max(0, t0);
      const hi = Math.min(1, t1);
      if (hi - lo < 1e-8) return null;
      return [
        { u: u0 + lo * (u1 - u0), v: v0 + lo * dy },
        { u: u0 + hi * (u1 - u0), v: v0 + hi * dy },
      ];
    };
    for (let i = 0; i <= n; i++) {
      const u = x0 + ((x1 - x0) * i) / n;
      const v = coordEvalY(curve, u, plot);
      const finite = Number.isFinite(v);
      const inside = finite && v >= yLo - 1e-9 && v <= yHi + 1e-9;
      if (prevU != null && finite && Number.isFinite(prevV) && prevIn !== inside) {
        const edge = clipY(prevU, prevV, u, v);
        if (edge) pts.push(coordWorldFromAxis(plot, edge.u, edge.v));
        if (!inside) pts.push(null);
      } else if (prevU != null && !prevIn && !inside && finite && Number.isFinite(prevV)) {
        const span = crossWin(prevU, prevV, u, v);
        if (span) {
          pts.push(coordWorldFromAxis(plot, span[0].u, span[0].v));
          pts.push(coordWorldFromAxis(plot, span[1].u, span[1].v));
          pts.push(null);
        } else pts.push(null);
      } else if (!inside) {
        pts.push(null);
      }
      if (inside) {
        if (type === "tan" && prevIn && Math.abs(v - prevV) > (yHi - yLo) * 0.85) {
          pts.push(null);
        }
        pts.push(coordWorldFromAxis(plot, u, v));
      }
      prevU = u;
      prevV = finite ? v : null;
      prevIn = inside;
    }
    return pts;
  }

  function coordPlotCurves(plot) {
    if (!plot) return [];
    ensureCoordPlot(plot);
    return Array.isArray(plot.curves) ? plot.curves : [];
  }

  function coordCurveDomainOf(curve) {
    const d = curve && curve.domain;
    if (!Array.isArray(d) || d.length < 2) return null;
    const a = Number(d[0]);
    const b = Number(d[1]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    return a <= b ? [a, b] : [b, a];
  }

  function coordCurveStyleOf(curve) {
    const s = curve && (curve.style || curve.lineStyle);
    return s === "dashed" || s === "dotted" || s === "dashdot" || s === "solid" ? s : "solid";
  }

  /** null when omitted; otherwise the ticks to draw (may be empty). */
  function normalizeCoordTicks(raw) {
    if (!Array.isArray(raw)) return null;
    const out = [];
    for (const t of raw) {
      if (t != null && typeof t === "object" && !Array.isArray(t)) {
        const pos = Number(
          t.pos != null ? t.pos : t.x != null ? t.x : t.y != null ? t.y : NaN
        );
        if (!Number.isFinite(pos)) continue;
        const item = { pos };
        if (t.label != null && String(t.label) !== "") item.label = String(t.label);
        if (t.ox != null && t.ox !== "" && Number.isFinite(Number(t.ox))) item.ox = Number(t.ox);
        else if (t.dx != null && t.dx !== "" && Number.isFinite(Number(t.dx))) item.dx = Number(t.dx);
        if (t.oy != null && t.oy !== "" && Number.isFinite(Number(t.oy))) item.oy = Number(t.oy);
        else if (t.dy != null && t.dy !== "" && Number.isFinite(Number(t.dy))) item.dy = Number(t.dy);
        out.push(item);
      } else {
        const n = Number(t);
        if (Number.isFinite(n)) out.push({ pos: n });
      }
    }
    return out;
  }

  function coordTickText(tick) {
    if (!tick) return "";
    if (tick.label != null && String(tick.label) !== "") return String(tick.label);
    const p = Number(tick.pos);
    if (!Number.isFinite(p)) return "";
    if (Math.abs(p - Math.round(p)) < 1e-8) return String(Math.round(p));
    return String(Math.round(p * 1e6) / 1e6);
  }

  function coordPositiveStep(v) {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function coordIntegerTicks(min, max, step) {
    const stepN = coordPositiveStep(step);
    const out = [];
    const k0 = Math.ceil((min - 1e-9) / stepN);
    const k1 = Math.floor((max + 1e-9) / stepN);
    for (let k = k0; k <= k1; k++) {
      let v = k * stepN;
      if (Math.abs(v) < 1e-8) continue;
      if (Math.abs(v - Math.round(v)) < 1e-8) v = Math.round(v);
      else v = Math.round(v * 1e9) / 1e9;
      out.push(v);
    }
    return out;
  }

  /** Trig-only: whether sin/cos/tan treat Bx+C as degrees. */
  function coordIsDeg(plot) {
    return !!(plot && plot.xAngleUnit === "deg");
  }

  function coordAngleAxisOn(plot) {
    return !!(plot && plot.angleAxisOn);
  }

  function coordGcd(a, b) {
    let x = Math.abs(a | 0);
    let y = Math.abs(b | 0);
    while (y) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  /**
   * π tick as single-line text or stacked fraction parts (exam style: −3π over 2).
   * Returns { kind:"text", text } or { kind:"frac", num, den }.
   */
  function formatPiTickParts(u) {
    const n = u / Math.PI;
    if (!Number.isFinite(n) || Math.abs(n) < 1e-9) return { kind: "text", text: "0" };
    const dens = [1, 2, 3, 4, 6];
    for (let di = 0; di < dens.length; di++) {
      const den = dens[di];
      const num = Math.round(n * den);
      if (Math.abs(n * den - num) > 0.02) continue;
      const g = coordGcd(num, den);
      const nR = num / g;
      const dR = den / g;
      const sign = nR < 0 ? "−" : "";
      const a = Math.abs(nR);
      if (dR === 1) {
        return { kind: "text", text: sign + (a === 1 ? "π" : a + "π") };
      }
      return { kind: "frac", num: sign + (a === 1 ? "π" : a + "π"), den: String(dR) };
    }
    return { kind: "text", text: String(Math.round(u * 100) / 100) };
  }

  /** Slash-form fallback (debug / plain string). */
  function formatPiTick(u) {
    const p = formatPiTickParts(u);
    if (p.kind === "frac") return p.num + "/" + p.den;
    return p.text;
  }

  function paintTextHalo(c, text, x, y, fontPx) {
    c.lineJoin = "round";
    c.strokeStyle = edHalo();
    c.lineWidth = Math.max(3.5, fontPx * 0.28);
    c.strokeText(text, x, y);
  }

  /** Canvas: draw plain or stacked-fraction tick label; (x,yTop) = top-center of label. */
  function paintCoordTickLabel(c, parts, x, yTop, fontPx, color) {
    const font = `italic ${fontPx}px "STIX Two Text", "Times New Roman", serif`;
    c.font = font;
    c.fillStyle = color;
    c.textAlign = "center";
    if (!parts || parts.kind !== "frac") {
      c.textBaseline = "top";
      const t = (parts && parts.text) || "";
      paintTextHalo(c, t, x, yTop, fontPx);
      c.fillStyle = color;
      c.fillText(t, x, yTop);
      return;
    }
    const gap = Math.max(1, fontPx * 0.1);
    const barPad = fontPx * 0.18;
    c.textBaseline = "alphabetic";
    const numW = c.measureText(parts.num).width;
    const denW = c.measureText(parts.den).width;
    const barW = Math.max(numW, denW) + barPad * 2;
    const numBaseline = yTop + fontPx * 0.88;
    const barY = yTop + fontPx + gap;
    const denBaseline = barY + gap + fontPx * 0.88;
    paintTextHalo(c, parts.num, x, numBaseline, fontPx);
    c.fillStyle = color;
    c.fillText(parts.num, x, numBaseline);
    const prevCap = c.lineCap;
    const prevW = c.lineWidth;
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = Math.max(1, fontPx * 0.07);
    c.lineCap = "butt";
    c.moveTo(x - barW / 2, barY);
    c.lineTo(x + barW / 2, barY);
    c.stroke();
    c.lineCap = prevCap;
    c.lineWidth = prevW;
    paintTextHalo(c, parts.den, x, denBaseline, fontPx);
    c.fillStyle = color;
    c.fillText(parts.den, x, denBaseline);
  }

  /** SVG markup for plain or stacked-fraction tick label. */
  function svgCoordTickLabel(parts, x, yTop, fontPx, fill) {
    const fs = Number(fontPx);
    const fam = 'font-family="STIX Two Text, Times New Roman, serif" font-style="italic"';
    const halo = Math.max(3.5, fs * 0.28).toFixed(2);
    const haloAttrs = `fill="${fill}" stroke="#ffffff" stroke-width="${halo}" stroke-linejoin="round" paint-order="stroke fill"`;
    if (!parts || parts.kind !== "frac") {
      const t = (parts && parts.text) || "";
      return `<text x="${x.toFixed(2)}" y="${yTop.toFixed(2)}" ${haloAttrs} ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(t)}</text>\n`;
    }
    const gap = Math.max(1, fs * 0.1);
    const barPad = fs * 0.18;
    const charW = fs * 0.52;
    const numW = parts.num.length * charW;
    const denW = parts.den.length * charW;
    const barW = Math.max(numW, denW) + barPad * 2;
    const numY = yTop + fs * 0.88;
    const barY = yTop + fs + gap;
    const denY = barY + gap + fs * 0.88;
    const sw = Math.max(1, fs * 0.07).toFixed(2);
    let out = "";
    out += `<text x="${x.toFixed(2)}" y="${numY.toFixed(2)}" ${haloAttrs} ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="alphabetic">${escapeXml(parts.num)}</text>\n`;
    out += `<line x1="${(x - barW / 2).toFixed(2)}" y1="${barY.toFixed(2)}" x2="${(x + barW / 2).toFixed(2)}" y2="${barY.toFixed(2)}" stroke="${fill}" stroke-width="${sw}" stroke-linecap="butt" />\n`;
    out += `<text x="${x.toFixed(2)}" y="${denY.toFixed(2)}" ${haloAttrs} ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="alphabetic">${escapeXml(parts.den)}</text>\n`;
    return out;
  }

  function coordNearZero(u) {
    return Math.abs(u) < 1e-9;
  }

  /** Skip a default "0" tick label when the origin letter O is already drawn. */
  function coordOriginZeroLabelSuppressed(plot, pos, text) {
    if (!plot || plot.showOrigin === false) return false;
    if (!(Math.abs(Number(pos)) < 1e-9)) return false;
    return String(text) === "0";
  }

  function formatDegAxisTick(u) {
    const n = Math.abs(u - Math.round(u)) < 1e-6 ? Math.round(u) : Math.round(u * 10) / 10;
    return String(n) + "°";
  }

  function coordSteppedTicks(min, max, step, includeZero) {
    const out = [];
    if (!(step > 0) || !(max > min)) return out;
    const start = Math.ceil((min - 1e-9) / step) * step;
    for (let u = start; u <= max + 1e-9; u += step) {
      const v = Math.abs(u) < 1e-12 ? 0 : u;
      if (!includeZero && v === 0) continue;
      out.push(v);
    }
    return out;
  }

  function coordPiTicks(min, max) {
    const span = Math.max(1e-6, max - min);
    let step = Math.PI / 2;
    if (span <= Math.PI * 1.6) step = Math.PI / 4;
    else if (span <= Math.PI * 5) step = Math.PI / 2;
    else step = Math.PI;
    return coordSteppedTicks(min, max, step, true);
  }

  function coordDegAxisTicks(min, max) {
    const span = Math.max(1e-6, max - min);
    let step = 90;
    if (span <= 60) step = 15;
    else if (span <= 120) step = 30;
    else if (span <= 200) step = 45;
    else if (span <= 400) step = 90;
    else step = 180;
    return coordSteppedTicks(min, max, step, true);
  }

  /** X-axis tick values + label parts (plain / π stacked frac / °). */
  function coordXAxisTickEntries(plot) {
    const explicit = normalizeCoordTicks(plot.xTicks);
    if (explicit) {
      return explicit.map((t) => ({
        u: t.pos,
        parts: { kind: "text", text: coordTickText(t) },
        explicit: true,
        ox: Number(t.ox ?? t.dx) || 0,
        oy: Number(t.oy ?? t.dy) || 0,
      }));
    }
    if (!coordAngleAxisOn(plot)) {
      return coordIntegerTicks(plot.xmin, plot.xmax, plot.xStep).map((u) => ({
        u,
        parts: { kind: "text", text: String(u) },
      }));
    }
    if (coordIsDeg(plot)) {
      return coordDegAxisTicks(plot.xmin, plot.xmax).map((u) => ({
        u,
        parts: { kind: "text", text: formatDegAxisTick(u) },
      }));
    }
    return coordPiTicks(plot.xmin, plot.xmax).map((u) => ({
      u,
      parts: formatPiTickParts(u),
    }));
  }

  function snapshotCoordWindowPrefs(plot) {
    return {
      xmin: plot.xmin,
      xmax: plot.xmax,
      ymin: plot.ymin,
      ymax: plot.ymax,
      showTickLabels: plot.showTickLabels !== false,
    };
  }

  function suggestAngleAxisWindow(unit) {
    if (unit === "deg") return { xmin: -180, xmax: 180, ymin: -2, ymax: 2 };
    return { xmin: -2 * Math.PI, xmax: 2 * Math.PI, ymin: -2, ymax: 2 };
  }

  function strokeArrowHead(c, x, y, ang, size) {
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a1) * size, y + Math.sin(a1) * size);
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a2) * size, y + Math.sin(a2) * size);
    c.stroke();
  }

  function strokeCoordPolyline(c, toScreen, pts, style) {
    const prevDash = c.getLineDash();
    const prevCap = c.lineCap;
    if (style === "dashed" || style === "dotted" || style === "dashdot") {
      c.setLineDash(STYLE_DASH[style] || (style === "dashdot" ? [8, 3, 2, 3] : []));
      c.lineCap = "butt";
    } else {
      c.setLineDash([]);
      c.lineCap = "round";
    }
    c.beginPath();
    let pen = false;
    for (const pt of pts) {
      if (!pt) {
        pen = false;
        continue;
      }
      const s = toScreen(pt.x, pt.y);
      if (!pen) {
        c.moveTo(s.x, s.y);
        pen = true;
      } else c.lineTo(s.x, s.y);
    }
    c.stroke();
    c.setLineDash(prevDash);
    c.lineCap = prevCap;
  }

  /** Draw one coord plot. toScreen(wx,wy)->{x,y}; lw in screen px. */
  function paintCoordPlot(c, plot, toScreen, lw, fontPx, ink, highlight) {
    if (!plot) return;
    const f = coordPlotFrameLocal(plot);
    const scales = f.scales;
    const showAxes = plot.showAxes !== false;
    const showArrows = plot.showArrows !== false;
    const color = highlight ? "#1a5fb4" : ink || "#111";
    const o = toScreen(f.axisX, f.axisY);
    const oh = showAxes && showArrows ? coordAxisOverhangPx(plot) : { pos: 0, neg: 0 };
    const sTL = toScreen(f.xLeft, f.yTop);
    const sBR = toScreen(f.xRight, f.yBottom);
    const xNeg = toScreen(f.xLeft - (f.xZeroIn ? oh.neg : 0), f.axisY);
    const xPos = toScreen(f.xRight + oh.pos, f.axisY);
    const yNeg = toScreen(f.axisX, f.yBottom + (f.yZeroIn ? oh.neg : 0));
    const yPos = toScreen(f.axisX, f.yTop - oh.pos);
    const arrow = Math.max(7, lw * 3.2);

    // 1. Vertical shaded bands
    if (Array.isArray(plot.vBands)) {
      c.save();
      for (const band of plot.vBands) {
        if (!band || typeof band !== "object") continue;
        const w1 = coordWorldFromAxis(plot, band.from, f.ymin);
        const w2 = coordWorldFromAxis(plot, band.to, f.ymax);
        if (!Number.isFinite(w1.x) || !Number.isFinite(w2.x)) continue;
        const p1 = toScreen(Math.min(w1.x, w2.x), f.yTop);
        const p2 = toScreen(Math.max(w1.x, w2.x), f.yBottom);
        c.fillStyle = hexToRgba(band.color || "#888888", Number.isFinite(Number(band.opacity)) ? Number(band.opacity) : 0.16);
        c.fillRect(p1.x, p1.y, Math.max(0.5, p2.x - p1.x), Math.max(0.5, p2.y - p1.y));
        if (band.label) {
          paintMathOrPlain(c, String(band.label), (p1.x + p2.x) / 2, p1.y + (p2.y - p1.y) * 0.14, fontPx * 0.85, color, false, "center", "middle", false, true);
        }
      }
      c.restore();
    }

    // 2. Gridlines (major + minorGrid + log grid)
    const minorSub = Number.isInteger(Number(plot.minorGrid)) && Number(plot.minorGrid) >= 2 ? Number(plot.minorGrid) : 0;
    const wantGrid = plot.showGrid === true || minorSub >= 2 || !showAxes;
    const logValsLocal = (min, max, incMinor) => {
      const major = [], minor = [];
      if (!(min > 0 && max > min)) return { major, minor };
      const e0 = Math.floor(Math.log10(min)), e1 = Math.ceil(Math.log10(max));
      for (let e = e0; e <= e1; e++) {
        const base = Math.pow(10, e);
        if (base >= min * (1 - 1e-9) && base <= max * (1 + 1e-9)) major.push(base);
        if (incMinor) {
          for (let m = 2; m <= 9; m++) {
            const v = m * base;
            if (v > min * (1 + 1e-9) && v < max * (1 - 1e-9)) minor.push(v);
          }
        }
      }
      return { major, minor };
    };
    if (wantGrid) {
      c.save();
      c.setLineDash([]);
      const majorCol = darkCanvas ? "rgba(255,255,255,0.22)" : "#b8b8b8";
      const minorCol = darkCanvas ? "rgba(255,255,255,0.10)" : "#e2e2e2";
      const drawVG = (u, maj) => {
        const wp = coordWorldFromAxis(plot, u, f.ymin);
        if (!Number.isFinite(wp.x)) return;
        const sx = toScreen(wp.x, f.yTop).x;
        c.strokeStyle = maj ? majorCol : minorCol;
        c.lineWidth = maj ? Math.max(0.5, lw * 0.55) : Math.max(0.3, lw * 0.32);
        c.beginPath(); c.moveTo(sx, sTL.y); c.lineTo(sx, sBR.y); c.stroke();
      };
      const drawHG = (v, maj) => {
        const wp = coordWorldFromAxis(plot, f.xmin, v);
        if (!Number.isFinite(wp.y)) return;
        const sy = toScreen(f.xLeft, wp.y).y;
        c.strokeStyle = maj ? majorCol : minorCol;
        c.lineWidth = maj ? Math.max(0.5, lw * 0.55) : Math.max(0.3, lw * 0.32);
        c.beginPath(); c.moveTo(sTL.x, sy); c.lineTo(sBR.x, sy); c.stroke();
      };
      if (f.xLog) {
        const lg = logValsLocal(f.xmin, f.xmax, plot.minorGrid !== false);
        for (const u of lg.minor) drawVG(u, false);
        for (const u of lg.major) drawVG(u, true);
      } else {
        const stepX = Number(plot.gridStepX ?? plot.gridStep ?? plot.xStep) > 0 ? Number(plot.gridStepX ?? plot.gridStep ?? plot.xStep) : 1;
        if (minorSub >= 2) {
          const ms = stepX / minorSub;
          for (let k = Math.ceil((f.xmin - 1e-9) / ms); k <= Math.floor((f.xmax + 1e-9) / ms); k++) {
            if (k % minorSub !== 0) drawVG(k * ms, false);
          }
        }
        for (let k = Math.ceil((f.xmin - 1e-9) / stepX); k <= Math.floor((f.xmax + 1e-9) / stepX); k++) drawVG(k * stepX, true);
      }
      if (f.yLog) {
        const lg = logValsLocal(f.ymin, f.ymax, plot.minorGrid !== false);
        for (const v of lg.minor) drawHG(v, false);
        for (const v of lg.major) drawHG(v, true);
      } else {
        const stepY = Number(plot.gridStepY ?? plot.gridStep ?? plot.yStep) > 0 ? Number(plot.gridStepY ?? plot.gridStep ?? plot.yStep) : 1;
        if (minorSub >= 2) {
          const ms = stepY / minorSub;
          for (let k = Math.ceil((f.ymin - 1e-9) / ms); k <= Math.floor((f.ymax + 1e-9) / ms); k++) {
            if (k % minorSub !== 0) drawHG(k * ms, false);
          }
        }
        for (let k = Math.ceil((f.ymin - 1e-9) / stepY); k <= Math.floor((f.ymax + 1e-9) / stepY); k++) drawHG(k * stepY, true);
      }
      c.restore();
    }
    if (!showAxes || plot.showFrame === true) {
      c.save();
      c.strokeStyle = plot.showFrame === true ? color : (darkCanvas ? "#888" : "#888888");
      c.lineWidth = Math.max(0.65, lw * 0.7);
      c.setLineDash([]);
      c.strokeRect(sTL.x, sTL.y, sBR.x - sTL.x, sBR.y - sTL.y);
      c.restore();
    }

    // 3. Axes, arrows, axis breaks, ticks, labels
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = lw;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.setLineDash([]);
    if (showAxes) {
      c.beginPath();
      c.moveTo(xNeg.x, xNeg.y);
      c.lineTo(xPos.x, xPos.y);
      c.moveTo(yNeg.x, yNeg.y);
      c.lineTo(yPos.x, yPos.y);
      c.stroke();
      if (showArrows) {
        strokeArrowHead(c, xPos.x, xPos.y, 0, arrow);
        strokeArrowHead(c, yPos.x, yPos.y, -Math.PI / 2, arrow);
      }
      if (plot.axisBreak && typeof plot.axisBreak === "object") {
        const bs = Math.max(4, lw * 3);
        const drawBreak = (bx, by, horiz) => {
          c.save();
          c.strokeStyle = edPaper();
          c.lineWidth = lw * 2.5;
          c.beginPath();
          if (horiz) { c.moveTo(bx - bs, by); c.lineTo(bx + bs, by); }
          else { c.moveTo(bx, by + bs); c.lineTo(bx, by - bs); }
          c.stroke();
          c.strokeStyle = color;
          c.lineWidth = lw;
          c.beginPath();
          if (horiz) {
            c.moveTo(bx - bs, by); c.lineTo(bx - bs * 0.5, by - bs * 0.7);
            c.lineTo(bx + bs * 0.5, by + bs * 0.7); c.lineTo(bx + bs, by);
          } else {
            c.moveTo(bx, by + bs); c.lineTo(bx - bs * 0.7, by + bs * 0.5);
            c.lineTo(bx + bs * 0.7, by - bs * 0.5); c.lineTo(bx, by - bs);
          }
          c.stroke();
          c.restore();
        };
        if (plot.axisBreak.x) drawBreak(o.x + Math.min(18, (xPos.x - o.x) * 0.12), o.y, true);
        if (plot.axisBreak.y) drawBreak(o.x, o.y - Math.min(18, (o.y - yPos.y) * 0.12), false);
      }

      const tickLen = Math.max(4, lw * 2.2);
      const showDefaultTicks = plot.showTicks !== false && plot.showTickLabels !== false;
      const xExplicit = normalizeCoordTicks(plot.xTicks);
      const yExplicit = normalizeCoordTicks(plot.yTicks);
      if (xExplicit) {
        for (const t of xExplicit) {
          const wp = coordWorldFromAxis(plot, t.pos, f.ymin);
          if (!Number.isFinite(wp.x)) continue;
          const p = toScreen(wp.x, f.axisY);
          c.beginPath(); c.moveTo(p.x, p.y - tickLen); c.lineTo(p.x, p.y + tickLen); c.stroke();
          const tx = coordTickText(t);
          if (tx && !coordOriginZeroLabelSuppressed(plot, t.pos, tx)) {
            const lx = p.x + (Number(t.ox ?? t.dx) || 0);
            const ly = p.y + tickLen + 1 + (Number(t.oy ?? t.dy) || 0);
            paintMathOrPlain(c, tx, lx, ly, fontPx, color, true, "center", "top", false, true);
          }
        }
      } else if (showDefaultTicks) {
        if (f.xLog) {
          for (const u of logValsLocal(f.xmin, f.xmax, false).major) {
            const wp = coordWorldFromAxis(plot, u, f.ymin);
            if (!Number.isFinite(wp.x)) continue;
            const p = toScreen(wp.x, f.axisY);
            c.beginPath(); c.moveTo(p.x, p.y - tickLen); c.lineTo(p.x, p.y + tickLen); c.stroke();
            const e = Math.round(Math.log10(u));
            const lbl = e >= 3 || e <= -2 ? `10^{${e}}` : String(u);
            paintMathOrPlain(c, lbl, p.x, p.y + tickLen + 1, fontPx, color, false, "center", "top", false, true);
          }
        } else {
          const xEntries = coordXAxisTickEntries(plot);
          for (const tick of xEntries) {
            const wp = coordWorldFromAxis(plot, tick.u, f.ymin);
            if (!Number.isFinite(wp.x)) continue;
            const p = toScreen(wp.x, f.axisY);
            c.beginPath(); c.moveTo(p.x, p.y - tickLen); c.lineTo(p.x, p.y + tickLen); c.stroke();
            const plain = tick.parts && tick.parts.kind === "text" ? tick.parts.text : "";
            if (!coordOriginZeroLabelSuppressed(plot, tick.u, plain) && (tick.explicit || !coordNearZero(tick.u) || !f.xZeroIn)) {
              const lx = p.x + (Number(tick.ox) || 0);
              const ly = p.y + tickLen + 1 + (Number(tick.oy) || 0);
              paintCoordTickLabel(c, tick.parts, lx, ly, fontPx, color);
            }
          }
        }
      }
      if (yExplicit) {
        for (const t of yExplicit) {
          const wp = coordWorldFromAxis(plot, f.xmin, t.pos);
          if (!Number.isFinite(wp.y)) continue;
          const p = toScreen(f.axisX, wp.y);
          const labelAt = toScreen(f.axisX - 8, wp.y);
          c.beginPath(); c.moveTo(p.x - tickLen, p.y); c.lineTo(p.x + tickLen, p.y); c.stroke();
          const tx = coordTickText(t);
          if (!tx || coordOriginZeroLabelSuppressed(plot, t.pos, tx)) continue;
          const shiftX = Number(t.ox ?? t.dx) || 0;
          const shiftY = Number(t.oy ?? t.dy) || 0;
          paintMathOrPlain(c, tx, labelAt.x + shiftX, labelAt.y + shiftY, fontPx, color, true, "right", "middle", false, true);
        }
      } else if (showDefaultTicks) {
        const yVals = f.yLog ? logValsLocal(f.ymin, f.ymax, false).major : coordIntegerTicks(f.ymin, f.ymax, plot.yStep);
        for (const v of yVals) {
          const wp = coordWorldFromAxis(plot, f.xmin, v);
          if (!Number.isFinite(wp.y)) continue;
          const p = toScreen(f.axisX, wp.y);
          const labelAt = toScreen(f.axisX - 8, wp.y);
          c.beginPath(); c.moveTo(p.x - tickLen, p.y); c.lineTo(p.x + tickLen, p.y); c.stroke();
          if (f.yLog) {
            const e = Math.round(Math.log10(v));
            const lbl = e >= 3 || e <= -2 ? `10^{${e}}` : String(v);
            paintMathOrPlain(c, lbl, labelAt.x, labelAt.y, fontPx, color, false, "right", "middle", false, true);
          } else if (!coordNearZero(v) || !f.yZeroIn) {
            c.font = `italic ${fontPx}px "STIX Two Text", "Times New Roman", serif`;
            c.textAlign = "right";
            c.textBaseline = "middle";
            const tx = String(v);
            paintTextHalo(c, tx, labelAt.x, labelAt.y, fontPx);
            c.fillStyle = color;
            c.fillText(tx, labelAt.x, labelAt.y);
          }
        }
      }
      const drawOrigin = plot.showOrigin === true || (plot.showOrigin !== false && f.xZeroIn && f.yZeroIn);
      if (drawOrigin) {
        c.font = `italic ${fontPx}px "STIX Two Text", "Times New Roman", serif`;
        c.textAlign = "right";
        c.textBaseline = "top";
        paintTextHalo(c, "O", o.x - 4, o.y + 3, fontPx);
        c.fillStyle = color;
        c.fillText("O", o.x - 4, o.y + 3);
      }
      const lx = coordAxisNameText(plot.axisLabelX, "x");
      const ly = coordAxisNameText(plot.axisLabelY, "y");
      if (lx) {
        const xPosMode = String(plot.axisLabelXPos || "").trim().toLowerCase();
        const lxItalic = !/[\s/()\u4e00-\u9fff]/.test(lx);
        if (xPosMode === "right") {
          paintMathOrPlain(c, lx, xPos.x + 18, xPos.y, fontPx, color, lxItalic, "left", "middle", false, true);
        } else if (xPosMode === "bottom" || xPosMode === "center") {
          const sMid = toScreen((f.xLeft + f.xRight) / 2, f.yBottom);
          paintMathOrPlain(c, lx, sMid.x, sMid.y + Math.max(22, fontPx * 1.75), fontPx, color, lxItalic, "center", "top", false, true);
        } else {
          paintMathOrPlain(c, lx, xPos.x + 4, xPos.y + 2, fontPx, color, lxItalic, "left", "top", false, true);
        }
      }
      if (ly) {
        const yPosMode = String(plot.axisLabelYPos || "").trim().toLowerCase();
        const lyItalic = !/[\s/()\u4e00-\u9fff]/.test(ly);
        if (yPosMode === "top") {
          paintMathOrPlain(c, ly, yPos.x, yPos.y - 6, fontPx, color, lyItalic, "center", "bottom", false, true);
        } else if (yPosMode === "side" || yPosMode === "rotate") {
          const sMid = toScreen(f.xLeft, (f.yTop + f.yBottom) / 2);
          const sideX = sMid.x - Math.max(36, fontPx * 2.6);
          c.save();
          c.translate(sideX, sMid.y);
          c.rotate(-Math.PI / 2);
          paintMathOrPlain(c, ly, 0, 0, fontPx, color, lyItalic, "center", "middle", false, true);
          c.restore();
        } else {
          const place = coordYAxisNamePlace(ly, arrow);
          paintMathOrPlain(c, ly, yPos.x + place.dx, yPos.y + place.dy, fontPx, color, lyItalic, place.align, "bottom", false, true);
        }
      }
    }

    for (const curve of coordPlotCurves(plot)) {
      if (!solutionShown(curve)) continue;
      const strokeCol = coordCurveScreenInk(curve, highlight);
      c.strokeStyle = strokeCol;
      c.lineWidth = lw;
      c.lineJoin = "round";
      const sampled = coordSampleOneCurve(plot, curve);
      strokeCoordPolyline(c, toScreen, sampled, coordCurveStyleOf(curve));
      if (Array.isArray(curve.endpoints)) {
        const valid = sampled.filter(Boolean);
        if (valid.length >= 2) {
          const er = Math.max(3, lw * 2.3);
          const pairs = [[curve.endpoints[0], valid[0]], [curve.endpoints[1], valid[valid.length - 1]]];
          for (const [ek, ep] of pairs) {
            if (ek !== "open" && ek !== "closed") continue;
            const sp = toScreen(ep.x, ep.y);
            c.beginPath();
            c.arc(sp.x, sp.y, er, 0, Math.PI * 2);
            c.fillStyle = ek === "open" ? edPaper() : strokeCol;
            c.fill();
            c.strokeStyle = strokeCol;
            c.lineWidth = lw;
            c.stroke();
          }
        }
      }
    }
    if (Array.isArray(plot.markers)) {
      c.save();
      c.lineWidth = Math.max(1, lw * 0.95);
      for (const m of plot.markers) {
        if (!m || typeof m !== "object") continue;
        const wp = coordWorldFromAxis(plot, m.x, m.y);
        if (!Number.isFinite(wp.x) || !Number.isFinite(wp.y)) continue;
        const sp = toScreen(wp.x, wp.y);
        const mr = Number(m.size) > 0 ? Number(m.size) : Math.max(4, lw * 3);
        const mc = m.color || color;
        const st = String(m.style || "x").toLowerCase();
        c.strokeStyle = mc;
        c.fillStyle = mc;
        c.beginPath();
        if (st === "dot" || st === "circle") {
          c.arc(sp.x, sp.y, mr * 0.75, 0, Math.PI * 2);
          c.fill();
        } else if (st === "open") {
          c.arc(sp.x, sp.y, mr * 0.85, 0, Math.PI * 2);
          c.fillStyle = edPaper();
          c.fill();
          c.stroke();
        } else if (st === "star") {
          for (let i = 0; i < 10; i++) {
            const ang = -Math.PI / 2 + (i * Math.PI) / 5;
            const rad = i % 2 === 0 ? mr * 1.25 : mr * 0.52;
            const px = sp.x + Math.cos(ang) * rad, py = sp.y + Math.sin(ang) * rad;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.closePath();
          c.fillStyle = edPaper();
          c.fill();
          c.stroke();
        } else if (st === "+") {
          c.moveTo(sp.x - mr, sp.y); c.lineTo(sp.x + mr, sp.y);
          c.moveTo(sp.x, sp.y - mr); c.lineTo(sp.x, sp.y + mr);
          c.stroke();
        } else {
          const d = mr * 0.85;
          c.moveTo(sp.x - d, sp.y - d); c.lineTo(sp.x + d, sp.y + d);
          c.moveTo(sp.x + d, sp.y - d); c.lineTo(sp.x - d, sp.y + d);
          c.stroke();
        }
        if (m.label) {
          paintLabelText(c, String(m.label), sp.x + (Number(m.ox) || mr + 5), sp.y + (Number(m.oy) || -mr - 2), fontPx * 0.9, mc, true);
        }
      }
      c.restore();
    }
    if (plot.scaleBar) {
      const sbText = typeof plot.scaleBar === "string" ? plot.scaleBar : String(plot.scaleBar.text || "");
      if (sbText) {
        paintMathOrPlain(c, sbText, sBR.x, sBR.y + Math.max(12, fontPx * 0.9), fontPx * 0.85, color, false, "right", "top", false, true);
      }
    }
    for (const curve of coordPlotCurves(plot)) {
      if (!solutionShown(curve)) continue;
      const text = coordCurveLabelText(curve, plot);
      if (!text) continue;
      const wp = coordCurveLabelWorldPos(plot, curve);
      const sp = toScreen(wp.x, wp.y);
      paintLabelText(c, text, sp.x, sp.y, fontPx, color, true);
    }
  }

  function drawCoordPlot(plot, highlight) {
    const toScreen = (wx, wy) => worldToScreen(wx, wy);
    const lw = LINE_WIDTH * (highlight ? 1.15 : 1);
    const fontPx = clampLabelSize(labelFontSize) * Math.min(Math.max(view.scale, 0.7), 1.4);
    paintCoordPlot(ctx, plot, toScreen, lw, fontPx, edInk(highlight), highlight);
  }

  /** Persist/render box-whisker (mirrors src/diagram/box-whisker.mjs). */
  function normalizeBoxWhiskerTicksLocal(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const t of raw) {
      if (t != null && typeof t === "object" && !Array.isArray(t)) {
        const pos = Number(
          t.pos != null ? t.pos : t.x != null ? t.x : t.y != null ? t.y : NaN
        );
        if (!Number.isFinite(pos)) continue;
        if (t.label != null && String(t.label) !== "") out.push({ pos, label: String(t.label) });
        else out.push(pos);
        continue;
      }
      const n = Number(t);
      if (Number.isFinite(n)) out.push(n);
    }
    return out;
  }
  function boxWhiskerTickPosLocal(t) {
    return typeof t === "object" && t != null ? Number(t.pos) : Number(t);
  }
  function plainBoxWhiskerTickTextLocal(label) {
    const s = String(label);
    const stripped = s.replace(/^\$+|\$+$/g, "");
    if (
      stripped &&
      stripped !== s &&
      !stripped.includes("_") &&
      !stripped.includes("^") &&
      !stripped.includes("\\sqrt") &&
      !stripped.includes("√")
    ) {
      return stripped;
    }
    return s;
  }
  function boxWhiskerTickLabelLocal(t) {
    if (typeof t === "object" && t != null && t.label != null && String(t.label) !== "") {
      return plainBoxWhiskerTickTextLocal(String(t.label));
    }
    return null;
  }
  function normalizeBoxWhiskerRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const orientation =
      raw.orientation === "v" || raw.orientation === "vertical" ? "v" : "h";
    const nums = ["min", "q1", "median", "q3", "max"].map((k) => Number(raw[k]));
    if (nums.some((n) => !Number.isFinite(n))) return null;
    const [min, q1, median, q3, max] = nums;
    if (!(min <= q1 && q1 <= median && median <= q3 && q3 <= max)) return null;
    const boxHeight = Math.max(4, Number(raw.boxHeight) || 36);
    const cap = (function capHalf(rawCap, capHeight, boxH, showCaps) {
      if (showCaps === false) return 0;
      if (capHeight != null && capHeight !== "" && Number.isFinite(Number(capHeight))) {
        const full = Number(capHeight);
        if (!(full > 0)) return 0;
        return Math.max(0.5, full / 2);
      }
      if (rawCap != null && rawCap !== "" && Number.isFinite(Number(rawCap))) return Math.max(2, Number(rawCap));
      return Math.max(0.5, (0.55 * boxH) / 2);
    })(raw.cap, raw.capHeight, boxHeight, raw.showCaps);
    const outliers = Array.isArray(raw.outliers)
      ? raw.outliers.map(Number).filter((n) => Number.isFinite(n))
      : [];
    const ticks = normalizeBoxWhiskerTicksLocal(raw.ticks);
    const showAxis = raw.showAxis != null ? !!raw.showAxis : ticks.length > 0;
    const out = {
      id: typeof raw.id === "string" ? raw.id : "",
      orientation,
      min,
      q1,
      median,
      q3,
      max,
      outliers,
      ticks,
      boxHeight,
      cap,
      showAxis,
    };
    const axisLabel = readBoxAxisLabelLocal(raw);
    if (axisLabel) out.axisLabel = axisLabel;
    if (raw.tickGridStyle != null && raw.tickGridStyle !== "") {
      const g = String(raw.tickGridStyle).trim().toLowerCase();
      out.tickGridStyle = g === "dotted" || g === "dashed" || g === "solid" ? g : "none";
    }
    if (raw.tickGridTop != null && Number.isFinite(Number(raw.tickGridTop))) {
      out.tickGridTop = Number(raw.tickGridTop);
    }
    if (raw.tickGridExtend != null && Number.isFinite(Number(raw.tickGridExtend))) {
      out.tickGridExtend = Number(raw.tickGridExtend);
    }
    if (raw.axisArrows != null && String(raw.axisArrows).trim() !== "") {
      const a = String(raw.axisArrows).trim().toLowerCase();
      out.axisArrows = a === "right" || a === "none" ? a : "both";
    }
    if (raw.guideStyle != null && String(raw.guideStyle).trim() !== "") {
      const g = String(raw.guideStyle).trim().toLowerCase();
      out.guideStyle =
        g === "dotted" || g === "solid" || g === "none" || g === "dashed" ? g : "dashed";
    }
    if (raw.axisMin != null && raw.axisMin !== "" && Number.isFinite(Number(raw.axisMin))) {
      out.axisMin = Number(raw.axisMin);
    }
    if (raw.axisMax != null && raw.axisMax !== "" && Number.isFinite(Number(raw.axisMax))) {
      out.axisMax = Number(raw.axisMax);
    }
    if (raw.capHeight != null && raw.capHeight !== "" && Number.isFinite(Number(raw.capHeight))) {
      out.capHeight = Number(raw.capHeight);
    }
    if (raw.showCaps === false) out.showCaps = false;
    if (orientation === "v") {
      const x = Number(raw.x);
      if (!Number.isFinite(x)) return null;
      out.x = x;
      if (raw.axisX != null && Number.isFinite(Number(raw.axisX))) out.axisX = Number(raw.axisX);
    } else {
      const y = Number(raw.y);
      if (!Number.isFinite(y)) return null;
      out.y = y;
      if (raw.axisY != null && Number.isFinite(Number(raw.axisY))) out.axisY = Number(raw.axisY);
    }
    return out;
  }

  function readBoxAxisLabelLocal(raw) {
    if (!raw || typeof raw !== "object") return "";
    for (const key of ["axisLabel", "xLabel", "yLabel"]) {
      if (raw[key] == null) continue;
      const s = String(raw[key]).trim();
      if (s) return s;
    }
    return "";
  }

  /** Extend a horizontal number line ~18px and place axisLabel outside it. */
  function attachBoxAxisLabelLocal(bw, axis) {
    const text = bw.axisLabel != null ? String(bw.axisLabel).trim() : "";
    if (!text) return { axis, axisLabel: null };
    const h = bw.boxHeight;
    const half = h / 2;
    let ax = axis;
    if (!ax) {
      if (bw.orientation === "v") {
        const axisX = bw.axisX != null ? bw.axisX : bw.x + half + Math.max(10, h * 0.35);
        ax = { x1: axisX, y1: bw.min, x2: axisX, y2: bw.max };
      } else {
        const axisY = bw.axisY != null ? bw.axisY : bw.y + half + Math.max(10, h * 0.35);
        ax = { x1: bw.min, y1: axisY, x2: bw.max, y2: axisY };
      }
    }
    if (bw.orientation === "v") {
      const top = Math.min(ax.y1, ax.y2);
      return {
        axis: ax,
        axisLabel: { x: ax.x1, y: top - 8, text, anchor: "middle", baseline: "auto" },
      };
    }
    const left = Math.min(ax.x1, ax.x2);
    const right = Math.max(ax.x1, ax.x2);
    const y = ax.y1;
    const x2 = right + 18;
    return {
      axis: { x1: left, y1: y, x2, y2: y },
      axisLabel: { x: x2 + 2, y, text, anchor: "start", baseline: "middle" },
    };
  }

  function boxWhiskerGeomParts(bw) {
    if (diagramMod && typeof diagramMod.normalizeBoxWhisker === "function" && typeof diagramMod.boxWhiskerParts === "function") {
      try {
        return diagramMod.boxWhiskerParts(diagramMod.normalizeBoxWhisker(bw, { requireId: false }));
      } catch (_) {
        /* local mirror below */
      }
    }
    const h = bw.boxHeight;
    const half = h / 2;
    const cap = bw.cap;
    const tickLen = Math.max(3, h * 0.22);
    const labelGap = Math.max(3, tickLen * 0.55);
    if (bw.orientation === "v") {
      const x = bw.x;
      const box = { x: x - half, y: bw.q1, w: h, h: bw.q3 - bw.q1 };
      const median = { x1: x - half, y1: bw.median, x2: x + half, y2: bw.median };
      const whiskers = [
        { x1: x, y1: bw.min, x2: x, y2: bw.q1 },
        { x1: x, y1: bw.q3, x2: x, y2: bw.max },
      ];
      const caps = [
        { x1: x - cap, y1: bw.min, x2: x + cap, y2: bw.min },
        { x1: x - cap, y1: bw.max, x2: x + cap, y2: bw.max },
      ];
      const outliers = bw.outliers.map((v) => ({ x, y: v }));
      let axis = null;
      const tickMarks = [];
      const tickLabels = [];
      if (bw.showAxis && bw.ticks.length) {
        const axisX =
          bw.axisX != null ? bw.axisX : x + half + Math.max(10, h * 0.35);
        const ys = bw.ticks
          .map(boxWhiskerTickPosLocal)
          .filter((n) => Number.isFinite(n))
          .sort((a, b) => a - b);
        axis = { x1: axisX, y1: ys[0], x2: axisX, y2: ys[ys.length - 1] };
        for (const t of bw.ticks) {
          const ty = boxWhiskerTickPosLocal(t);
          if (!Number.isFinite(ty)) continue;
          tickMarks.push({
            x1: axisX - tickLen / 2,
            y1: ty,
            x2: axisX + tickLen / 2,
            y2: ty,
          });
          const lab = boxWhiskerTickLabelLocal(t);
          if (lab) {
            tickLabels.push({
              x: axisX - tickLen / 2 - labelGap,
              y: ty,
              text: lab,
              anchor: "end",
              baseline: "middle",
            });
          }
        }
      }
      const labeled = attachBoxAxisLabelLocal(bw, axis);
      return {
        box,
        median,
        whiskers,
        caps,
        outliers,
        axis: labeled.axis,
        tickMarks,
        tickLabels,
        axisLabel: labeled.axisLabel,
      };
    }
    const y = bw.y;
    const box = { x: bw.q1, y: y - half, w: bw.q3 - bw.q1, h };
    const median = { x1: bw.median, y1: y - half, x2: bw.median, y2: y + half };
    const whiskers = [
      { x1: bw.min, y1: y, x2: bw.q1, y2: y },
      { x1: bw.q3, y1: y, x2: bw.max, y2: y },
    ];
    const caps = [
      { x1: bw.min, y1: y - cap, x2: bw.min, y2: y + cap },
      { x1: bw.max, y1: y - cap, x2: bw.max, y2: y + cap },
    ];
    const outliers = bw.outliers.map((v) => ({ x: v, y }));
    let axis = null;
    const tickMarks = [];
    const tickLabels = [];
    if (bw.showAxis && bw.ticks.length) {
      const axisY =
        bw.axisY != null ? bw.axisY : y + half + Math.max(10, h * 0.35);
      const xs = bw.ticks
        .map(boxWhiskerTickPosLocal)
        .filter((n) => Number.isFinite(n))
        .sort((a, b) => a - b);
      axis = { x1: xs[0], y1: axisY, x2: xs[xs.length - 1], y2: axisY };
      for (const t of bw.ticks) {
        const tx = boxWhiskerTickPosLocal(t);
        if (!Number.isFinite(tx)) continue;
        tickMarks.push({
          x1: tx,
          y1: axisY - tickLen / 2,
          x2: tx,
          y2: axisY + tickLen / 2,
        });
        const lab = boxWhiskerTickLabelLocal(t);
        if (lab) {
          tickLabels.push({
            x: tx,
            y: axisY + tickLen / 2 + labelGap,
            text: lab,
            anchor: "middle",
            baseline: "hanging",
          });
        }
      }
    }
    const labeled = attachBoxAxisLabelLocal(bw, axis);
    return {
      box,
      median,
      whiskers,
      caps,
      outliers,
      axis: labeled.axis,
      tickMarks,
      tickLabels,
      axisLabel: labeled.axisLabel,
    };
  }

  function boxWhiskerBounds(bw) {
    if (!bw) return null;
    const p = boxWhiskerGeomParts(bw);
    const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    const add = (x, y) => {
      b.minX = Math.min(b.minX, x);
      b.minY = Math.min(b.minY, y);
      b.maxX = Math.max(b.maxX, x);
      b.maxY = Math.max(b.maxY, y);
    };
    add(p.box.x, p.box.y);
    add(p.box.x + p.box.w, p.box.y + p.box.h);
    for (const s of [...p.whiskers, ...p.caps, p.median, ...p.tickMarks, ...(p.tickGrids || [])]) {
      add(s.x1, s.y1);
      add(s.x2, s.y2);
    }
    if (p.axis) {
      add(p.axis.x1, p.axis.y1);
      add(p.axis.x2, p.axis.y2);
    }
    for (const t of p.tickLabels || []) add(t.x, t.y);
    for (const o of p.outliers) add(o.x, o.y);
    if (p.axisLabel) {
      const font = 16;
      const tw = approxLengthTextWidth(p.axisLabel.text, font) * 1.5;
      const th = font * 1.45;
      const lab = p.axisLabel;
      if (lab.anchor === "start") {
        add(lab.x, lab.y);
        add(lab.x + tw, lab.y);
      } else if (lab.anchor === "end") {
        add(lab.x - tw, lab.y);
        add(lab.x, lab.y);
      } else {
        add(lab.x - tw / 2, lab.y);
        add(lab.x + tw / 2, lab.y);
      }
      if (lab.baseline === "middle") {
        add(lab.x, lab.y - th / 2);
        add(lab.x, lab.y + th / 2);
      } else if (lab.baseline === "hanging") {
        add(lab.x, lab.y + th);
      } else {
        add(lab.x, lab.y - th);
        add(lab.x, lab.y + th * 0.35);
      }
    }
    return b;
  }

  /** Same numbers as boxWhiskerDash: dotted is [2, 2], not a long dash. */
  function boxLineDash(style) {
    if (diagramMod && typeof diagramMod.boxWhiskerDash === "function") {
      return diagramMod.boxWhiskerDash(style);
    }
    if (style === "dotted") return [2, 2];
    if (style === "dashed") return [5, 4];
    return [];
  }

  function paintBoxWhisker(c, bw, toScreen, lw, color) {
    const parts = boxWhiskerGeomParts(bw);
    const strokeLine = (s) => {
      const a = toScreen(s.x1, s.y1);
      const b = toScreen(s.x2, s.y2);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    };
    const strokeStyled = (s, style) => {
      if (style === "none") return;
      const dash = boxLineDash(style);
      c.save();
      c.lineCap = dash.length ? "butt" : "round";
      c.setLineDash(dash);
      strokeLine(s);
      c.restore();
    };
    c.strokeStyle = color;
    c.fillStyle = "transparent";
    c.lineWidth = lw;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.setLineDash([]);
    if (parts.tickGrids && parts.tickGrids.length) {
      for (const s of parts.tickGrids) strokeStyled(s, s.tickGridStyle || "dotted");
    }
    const tl = toScreen(parts.box.x, parts.box.y);
    const br = toScreen(parts.box.x + parts.box.w, parts.box.y + parts.box.h);
    c.beginPath();
    c.rect(
      Math.min(tl.x, br.x),
      Math.min(tl.y, br.y),
      Math.abs(br.x - tl.x),
      Math.abs(br.y - tl.y)
    );
    c.stroke();
    strokeLine(parts.median);
    for (const s of parts.whiskers) strokeLine(s);
    for (const s of parts.caps) strokeLine(s);
    if (parts.guides) {
      for (const s of parts.guides) strokeStyled(s, s.guideStyle || "dashed");
    }
    if (parts.axis) strokeLine(parts.axis);
    if (parts.arrows) for (const s of parts.arrows) strokeLine(s);
    for (const s of parts.tickMarks) strokeLine(s);
    /* ~+2px vs prior floor 11 — closer to BarChart axis tick visual size */
    const fontPx = Math.max(13, lw * 8);
    c.font = `italic ${fontPx}px "STIX Two Text", "Times New Roman", serif`;
    c.fillStyle = color;
    for (const t of parts.tickLabels || []) {
      const p = toScreen(t.x, t.y);
      const align = t.anchor === "end" ? "right" : t.anchor === "start" ? "left" : "center";
      const baseline =
        t.baseline === "hanging" ? "top" : t.baseline === "auto" ? "alphabetic" : "middle";
      if (mathTextHasScript(t.text)) {
        paintMathOrPlain(c, t.text, p.x, p.y, fontPx, color, true, align, baseline, false, true);
      } else {
        c.font = `italic ${fontPx}px "STIX Two Text", "Times New Roman", serif`;
        c.textAlign = align;
        c.textBaseline = baseline;
        paintTextHalo(c, t.text, p.x, p.y, fontPx);
        c.fillStyle = color;
        c.fillText(t.text, p.x, p.y);
      }
    }
    if (parts.axisLabel) {
      const t = parts.axisLabel;
      const p = toScreen(t.x, t.y);
      c.textAlign = t.anchor === "end" ? "right" : t.anchor === "start" ? "left" : "center";
      c.textBaseline =
        t.baseline === "hanging" ? "top" : t.baseline === "middle" ? "middle" : "alphabetic";
      paintTextHalo(c, t.text, p.x, p.y, fontPx);
      c.fillStyle = color;
      c.fillText(t.text, p.x, p.y);
    }
    const r = Math.max(2.5, lw * 1.4);
    for (const o of parts.outliers) {
      const s = toScreen(o.x, o.y);
      c.beginPath();
      c.arc(s.x, s.y, r, 0, Math.PI * 2);
      c.stroke();
    }
  }

  function drawBoxWhisker(bw, highlight) {
    const toScreen = (wx, wy) => worldToScreen(wx, wy);
    const lw = LINE_WIDTH * (highlight ? 1.15 : 1);
    paintBoxWhisker(ctx, bw, toScreen, lw, edInk(highlight));
  }

  function normalizeBarChartRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.kind === "ogive" || raw.kind === "histogram" || raw.kind === "dots" || raw.kind === "stemLeaf") return raw;
    try {
      const categories = Array.isArray(raw.categories)
        ? raw.categories.map((x) => String(x ?? ""))
        : Array.isArray(raw.labels)
          ? raw.labels.map((x) => String(x ?? ""))
          : [];
      const valuesSrc = raw.values != null ? raw.values : raw.heights;
      const values = Array.isArray(valuesSrc)
        ? valuesSrc.map(Number).filter((n) => Number.isFinite(n))
        : [];
      if (!categories.length || values.length !== categories.length) return null;
      const x = Number(raw.x), y = Number(raw.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      const plotW = Math.max(20, Number(raw.plotW != null ? raw.plotW : raw.width) || 280);
      const plotH = Math.max(20, Number(raw.plotH != null ? raw.plotH : raw.height) || 180);
      let yMin = Number.isFinite(Number(raw.yMin)) ? Number(raw.yMin) : 0;
      let yMax = Number(raw.yMax);
      if (!Number.isFinite(yMax)) yMax = Math.max(1, ...values, 0);
      if (!(yMax > yMin)) return null;
      let yTicks;
      if (Array.isArray(raw.yTicks)) {
        yTicks = raw.yTicks.map(Number).filter((n) => Number.isFinite(n));
      } else if (raw.yTicks == null) {
        yTicks = [];
        const step = Number(raw.yStep);
        if (Number.isFinite(step) && step > 0) {
          for (let t = yMin; t <= yMax + 1e-9; t += step) yTicks.push(Number(t.toFixed(8)));
        } else {
          yTicks = [yMin, yMax];
        }
      } else {
        yTicks = [];
      }
      const pat = String(raw.barPattern != null ? raw.barPattern : raw.pattern || "hatch").toLowerCase();
      return {
        id: typeof raw.id === "string" ? raw.id : "",
        x, y, plotW, plotH, categories, values, yMin, yMax, yTicks,
        barGap: Math.min(0.7, Math.max(0, Number(raw.barGap) || 0.28)),
        barPattern: pat === "solid" || pat === "none" ? "solid" : "hatch",
        hatchSpacing: Math.max(2, Number(raw.hatchSpacing) || 7),
        showGrid: raw.showGrid != null ? !!raw.showGrid : true,
        showAxes: raw.showAxes != null ? !!raw.showAxes : true,
        xLabel: raw.xLabel != null ? String(raw.xLabel) : "",
        yLabel: raw.yLabel != null ? String(raw.yLabel) : "",
        yLabelMode: raw.yLabelMode === "stack" || raw.yLabelMode === "vertical" ? "stack" : "rotate",
        ...(raw.title != null && String(raw.title).trim() !== "" ? { title: String(raw.title).trim() } : {}),
        ...(raw.boxed === true || raw.boxed === "true" || raw.boxed === 1 ? { boxed: true } : {}),
      };
    } catch {
      return null;
    }
  }

  function barChartGeomParts(bc) {
    const n = bc.categories.length;
    const slot = bc.plotW / n;
    const gap = slot * bc.barGap;
    const barW = Math.max(2, slot - gap);
    const bars = [];
    const hatch = [];
    const valY = (v) => bc.y - ((v - bc.yMin) / (bc.yMax - bc.yMin)) * bc.plotH;
    for (let i = 0; i < n; i++) {
      const val = bc.values[i];
      const bx = bc.x + i * slot + gap / 2;
      const topY = valY(val);
      const bar = { x: bx, y: topY, w: barW, h: Math.max(0, bc.y - topY), label: bc.categories[i] };
      bars.push(bar);
      if (bc.barPattern === "hatch" && bar.h > 1e-6) {
        const worldStrokes = hatchStrokesInRectScreen(bar.x, bar.y, bar.w, bar.h, bc.hatchSpacing);
        for (const s of worldStrokes) hatch.push(s);
      }
    }
    const topY = bc.y - bc.plotH;
    const grid = [], tickMarks = [], tickLabels = [], catLabels = [];
    const tickLen = Math.max(3, Math.min(8, bc.plotW * 0.02));
    for (const t of bc.yTicks) {
      if (t < bc.yMin - 1e-9 || t > bc.yMax + 1e-9) continue;
      const wy = valY(t);
      if (bc.showGrid && Math.abs(t - bc.yMin) > 1e-9) grid.push({ x1: bc.x, y1: wy, x2: bc.x + bc.plotW, y2: wy });
      tickMarks.push({ x1: bc.x - tickLen, y1: wy, x2: bc.x, y2: wy });
      tickLabels.push({ x: bc.x - tickLen - 2, y: wy, text: String(t) });
    }
    for (let i = 0; i < n; i++) {
      catLabels.push({ x: bc.x + i * slot + slot / 2, y: bc.y + Math.max(12, bc.plotH * 0.06), text: bc.categories[i] });
    }
    return {
      frame: { x: bc.x, y: topY, w: bc.plotW, h: bc.plotH },
      bars, grid, hatch, tickMarks, tickLabels, catLabels,
      axisX: { x1: bc.x, y1: bc.y, x2: bc.x + bc.plotW, y2: bc.y },
      axisY: { x1: bc.x, y1: bc.y, x2: bc.x, y2: topY },
      xLabel: bc.xLabel
        ? {
            x: bc.x + bc.plotW / 2,
            y:
              bc.y +
              Math.max(12, bc.plotH * 0.06) +
              Math.max(16, Math.min(22, bc.plotH * 0.08)) +
              9,
            text: bc.xLabel,
          }
        : null,
      yLabel: bc.yLabel ? { x: bc.x - Math.max(36, bc.plotW * 0.12), y: topY + bc.plotH / 2, text: bc.yLabel, mode: bc.yLabelMode } : null,
      title:
        bc.title != null && String(bc.title).trim() !== ""
          ? { x: bc.x + bc.plotW / 2, y: bc.y - bc.plotH - 26, text: String(bc.title).trim() }
          : null,
      frameSides:
        bc.boxed === true
          ? [
              { x1: bc.x, y1: topY, x2: bc.x + bc.plotW, y2: topY },
              { x1: bc.x + bc.plotW, y1: topY, x2: bc.x + bc.plotW, y2: bc.y },
            ]
          : [],
    };
  }

  function barChartBounds(bc) {
    if (!bc) return null;
    if (bc.kind === "ogive" || bc.kind === "histogram" || bc.kind === "dots" || bc.kind === "stemLeaf") {
      if (!diagramMod || typeof diagramMod.addStatChartBounds !== "function") return null;
      const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      const add = (x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        b.minX = Math.min(b.minX, x);
        b.minY = Math.min(b.minY, y);
        b.maxX = Math.max(b.maxX, x);
        b.maxY = Math.max(b.maxY, y);
      };
      try {
        diagramMod.addStatChartBounds(bc, add);
      } catch (_) {
        return null;
      }
      if (!Number.isFinite(b.minX)) return null;
      return b;
    }
    const p = barChartGeomParts(bc);
    const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    const add = (x, y) => { b.minX = Math.min(b.minX, x); b.minY = Math.min(b.minY, y); b.maxX = Math.max(b.maxX, x); b.maxY = Math.max(b.maxY, y); };
    add(p.frame.x, p.frame.y); add(p.frame.x + p.frame.w, p.frame.y + p.frame.h);
    for (const c of p.catLabels) add(c.x, c.y + 4);
    if (p.xLabel) add(p.xLabel.x, p.xLabel.y + 4);
    if (p.title) {
      add(p.title.x, p.title.y - 12);
      add(p.title.x, p.title.y + 12);
    }
    for (const s of p.frameSides || []) {
      add(s.x1, s.y1);
      add(s.x2, s.y2);
    }
    if (p.yLabel) { add(p.yLabel.x - 8, p.yLabel.y); add(p.yLabel.x + 8, p.yLabel.y); }
    return b;
  }

  function paintBarChart(c, bc, toScreen, lw, fontPx, color) {
    const parts = barChartGeomParts(bc);
    const strokeLine = (s, dash) => {
      const a = toScreen(s.x1, s.y1), b = toScreen(s.x2, s.y2);
      c.beginPath();
      if (dash) c.setLineDash([Math.max(2, lw * 1.2), Math.max(2, lw * 1.6)]);
      else c.setLineDash([]);
      c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      c.setLineDash([]);
    };
    c.strokeStyle = color; c.fillStyle = color; c.lineWidth = lw; c.lineCap = "butt"; c.lineJoin = "round";
    for (const g of parts.grid) strokeLine(g, true);
    for (const bar of parts.bars) {
      const tl = toScreen(bar.x, bar.y), br = toScreen(bar.x + bar.w, bar.y + bar.h);
      c.beginPath();
      c.rect(Math.min(tl.x, br.x), Math.min(tl.y, br.y), Math.abs(br.x - tl.x), Math.abs(br.y - tl.y));
      c.stroke();
    }
    for (const s of parts.hatch) strokeLine(s, false);
    if (bc.showAxes) { strokeLine(parts.axisX, false); strokeLine(parts.axisY, false); }
    for (const s of parts.frameSides || []) strokeLine(s, false);
    for (const s of parts.tickMarks) strokeLine(s, false);
    c.font = `italic ${fontPx}px "STIX Two Text", "Times New Roman", serif`;
    c.textBaseline = "middle";
    for (const t of parts.tickLabels) {
      const p = toScreen(t.x, t.y);
      c.textAlign = "right";
      c.fillText(t.text, p.x, p.y);
    }
    c.textBaseline = "top";
    c.textAlign = "center";
    for (const cat of parts.catLabels) {
      const p = toScreen(cat.x, cat.y);
      c.fillText(cat.text, p.x, p.y);
    }
    if (parts.xLabel) {
      const p = toScreen(parts.xLabel.x, parts.xLabel.y);
      c.fillText(parts.xLabel.text, p.x, p.y);
    }
    if (parts.title) {
      const p = toScreen(parts.title.x, parts.title.y);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(parts.title.text, p.x, p.y);
    }
    if (parts.yLabel) {
      const p = toScreen(parts.yLabel.x, parts.yLabel.y);
      if (parts.yLabel.mode === "stack") {
        const glyphs = Array.from(parts.yLabel.text);
        const step = fontPx * 1.05;
        const startY = p.y - ((glyphs.length - 1) * step) / 2;
        c.textBaseline = "middle";
        for (let i = 0; i < glyphs.length; i++) c.fillText(glyphs[i], p.x, startY + i * step);
      } else {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(-Math.PI / 2);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(parts.yLabel.text, 0, 0);
        c.restore();
      }
    }
  }

  function screenInk(color) {
    if (darkCanvas && String(color).toLowerCase() === "#dc2626") return "#f87171";
    return color || (darkCanvas ? "#e6e8eb" : "#111");
  }

  function isStatChart(bc) {
    return !!(
      bc &&
      (bc.kind === "ogive" || bc.kind === "histogram" || bc.kind === "dots" || bc.kind === "stemLeaf")
    );
  }

  /**
   * Draw ogive / histogram / dots / stem-leaf.
   * Screen calls omit toScreen (uses worldToScreen). PNG export passes the
   * export mapper and scale so these charts are not sent through bar geometry.
   */
  function paintStatChart(c, chart, toScreen, exportScale) {
    if (!diagramMod || typeof diagramMod.statChartParts !== "function") return;
    let parts;
    try {
      parts = diagramMod.statChartParts(chart);
    } catch {
      return;
    }
    const map = typeof toScreen === "function" ? toScreen : (x, y) => worldToScreen(x, y);
    const exporting = Number(exportScale) > 0;
    const unit = exporting ? Number(exportScale) : view.scale;
    const lw = exporting ? LINE_WIDTH * unit * 0.75 : LINE_WIDTH;
    c.save();
    c.lineJoin = "round";
    c.lineWidth = lw;
    const drawLine = (s) => {
      const a = map(s.x1, s.y1);
      const b = map(s.x2, s.y2);
      c.beginPath();
      c.strokeStyle = screenInk(s.color);
      c.lineWidth = s.grid ? lw * 0.42 : lw;
      const dash = s.dash ? (s.grid ? [2, 2] : [4, 3]) : [];
      c.setLineDash(exporting ? dash.map((d) => d * unit * 0.75) : dash);
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    };
    for (const s of parts.lines) if (solutionShown(s)) drawLine(s);
    c.setLineDash([]);
    for (const poly of parts.polygons || []) {
      if (!solutionShown(poly) || !poly.points || poly.points.length < 3) continue;
      c.beginPath();
      poly.points.forEach((p, i) => {
        const s = map(p.x, p.y);
        if (i === 0) c.moveTo(s.x, s.y);
        else c.lineTo(s.x, s.y);
      });
      c.closePath();
      c.setLineDash([]);
      if (poly.fill && poly.fill !== "none") {
        c.fillStyle = screenInk(poly.fill);
        c.fill();
      }
      c.strokeStyle = screenInk(poly.color || "#111");
      if (exporting) c.lineWidth = lw;
      c.stroke();
    }
    for (const poly of parts.polylines) {
      if (!solutionShown(poly) || !poly.points || poly.points.length < 2) continue;
      c.beginPath();
      c.strokeStyle = screenInk(poly.color);
      if (exporting) c.lineWidth = lw;
      poly.points.forEach((p, i) => {
        const s = map(p.x, p.y);
        if (i === 0) c.moveTo(s.x, s.y);
        else c.lineTo(s.x, s.y);
      });
      c.stroke();
    }
    for (const r of parts.rects) {
      if (!solutionShown(r)) continue;
      const tl = map(r.x, r.y);
      const br = map(r.x + r.w, r.y + r.h);
      const x = Math.min(tl.x, br.x);
      const y = Math.min(tl.y, br.y);
      const w = Math.abs(br.x - tl.x);
      const h = Math.abs(br.y - tl.y);
      if (r.pattern === "solid") {
        c.fillStyle = darkCanvas ? "#2a2e33" : "#f4f4f4";
        c.fillRect(x, y, w, h);
      }
      c.strokeStyle = screenInk(r.color);
      if (exporting) c.lineWidth = lw;
      c.strokeRect(x, y, w, h);
    }
    for (const d of parts.dots) {
      if (!solutionShown(d)) continue;
      const s = map(d.x, d.y);
      const rad = exporting ? Math.max(0.8, d.r * unit) : Math.max(1.2, d.r * view.scale);
      c.beginPath();
      c.fillStyle = screenInk(d.fill || d.color);
      c.arc(s.x, s.y, rad, 0, Math.PI * 2);
      c.fill();
      if (d.stroke) {
        c.strokeStyle = screenInk(d.stroke);
        c.lineWidth = exporting ? Math.max(0.8, lw * 0.7) : Math.max(1, LINE_WIDTH);
        c.stroke();
      }
    }
    for (const t of parts.texts) {
      if (!solutionShown(t)) continue;
      const fs = exporting
        ? t.size != null && Number(t.size) > 0
          ? Number(t.size) * unit
          : 12 * unit
        : t.size != null && Number(t.size) > 0
          ? Math.max(8, Number(t.size) * Math.min(view.scale, 1.6))
          : Math.max(11, 13 * Math.min(view.scale, 1.6));
      // Explicit italic:true (a one-letter stem-leaf unknown) is italic on screen
      // and on export. italic:false stays roman. Unset stays roman on screen.
      const fontStyle = t.italic === true || (exporting && t.italic !== false) ? "italic " : "";
      c.font = `${fontStyle}${fs}px "STIX Two Text", "Times New Roman", serif`;
      const s = map(t.x, t.y);
      c.save();
      c.fillStyle = screenInk(t.color || (darkCanvas ? "#e6e8eb" : "#111"));
      c.textAlign = t.anchor === "end" ? "right" : t.anchor === "start" ? "left" : "center";
      c.textBaseline = t.baseline === "middle" ? "middle" : t.baseline === "auto" ? "alphabetic" : "top";
      if (t.rotate != null && Number.isFinite(Number(t.rotate))) {
        c.translate(s.x, s.y);
        c.rotate((Number(t.rotate) * Math.PI) / 180);
        c.fillText(String(t.text || ""), 0, 0);
      } else {
        c.fillText(String(t.text || ""), s.x, s.y);
      }
      c.restore();
    }
    c.restore();
  }

  function drawBarChart(bc, highlight) {
    if (bc && (bc.kind === "ogive" || bc.kind === "histogram" || bc.kind === "dots" || bc.kind === "stemLeaf")) {
      if (solutionShown(bc)) paintStatChart(ctx, bc);
      return;
    }
    const toScreen = (wx, wy) => worldToScreen(wx, wy);
    const lw = LINE_WIDTH * (highlight ? 1.15 : 1);
    const fontPx = clampLabelSize(labelFontSize) * Math.min(Math.max(view.scale, 0.7), 1.4);
    paintBarChart(ctx, bc, toScreen, lw, fontPx, edInk(highlight));
  }

  function svgBarChart(bc, toS, scale) {
    if (bc && (bc.kind === "ogive" || bc.kind === "histogram" || bc.kind === "dots" || bc.kind === "stemLeaf")) {
      if (diagramMod && typeof diagramMod.svgStatChart === "function") {
        const ink = {
          dash: () => [4, 3],
          stroke: LINE_WIDTH * scale * 0.75,
          scale,
        };
        return diagramMod.svgStatChart(bc, toS, ink);
      }
      return "";
    }
    const parts = barChartGeomParts(bc);
    const lw = (LINE_WIDTH * scale * 0.75).toFixed(2);
    const fontPx = (clampLabelSize(labelFontSize) * scale * 0.75).toFixed(1);
    const fam = 'font-family="STIX Two Text, Times New Roman, serif" font-style="italic"';
    let out = "";
    const line = (s, dash) => {
      const a = toS(s.x1, s.y1), b = toS(s.x2, s.y2);
      const da = dash ? ` stroke-dasharray="${(2 * scale * 0.75).toFixed(2)} ${(2.5 * scale * 0.75).toFixed(2)}"` : "";
      return `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="butt"${da} />\n`;
    };
    for (const g of parts.grid) out += line(g, true);
    for (const bar of parts.bars) {
      const tl = toS(bar.x, bar.y), br = toS(bar.x + bar.w, bar.y + bar.h);
      out += `<rect x="${Math.min(tl.x, br.x).toFixed(2)}" y="${Math.min(tl.y, br.y).toFixed(2)}" width="${Math.abs(br.x - tl.x).toFixed(2)}" height="${Math.abs(br.y - tl.y).toFixed(2)}" fill="none" stroke="#111" stroke-width="${lw}" />\n`;
    }
    for (const s of parts.hatch) out += line(s, false);
    if (bc.showAxes) { out += line(parts.axisX, false); out += line(parts.axisY, false); }
    for (const s of parts.frameSides || []) out += line(s, false);
    for (const s of parts.tickMarks) out += line(s, false);
    for (const t of parts.tickLabels) {
      const p = toS(t.x, t.y);
      out += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fontPx}" text-anchor="end" dominant-baseline="middle">${escapeXml(t.text)}</text>\n`;
    }
    for (const cat of parts.catLabels) {
      const p = toS(cat.x, cat.y);
      out += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(cat.text)}</text>\n`;
    }
    if (parts.xLabel) {
      const p = toS(parts.xLabel.x, parts.xLabel.y);
      out += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="hanging">${escapeXml(parts.xLabel.text)}</text>\n`;
    }
    if (parts.title) {
      const p = toS(parts.title.x, parts.title.y);
      out += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="middle">${escapeXml(parts.title.text)}</text>\n`;
    }
    if (parts.yLabel) {
      const p = toS(parts.yLabel.x, parts.yLabel.y);
      if (parts.yLabel.mode === "stack") {
        const glyphs = Array.from(parts.yLabel.text);
        const fs = Number(fontPx);
        const step = fs * 1.05;
        const startY = p.y - ((glyphs.length - 1) * step) / 2;
        for (let i = 0; i < glyphs.length; i++) {
          out += `<text x="${p.x.toFixed(2)}" y="${(startY + i * step).toFixed(2)}" fill="#111" ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="middle">${escapeXml(glyphs[i])}</text>\n`;
        }
      } else {
        out += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" ${fam} font-size="${fontPx}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${p.x.toFixed(2)} ${p.y.toFixed(2)})">${escapeXml(parts.yLabel.text)}</text>\n`;
      }
    }
    return out;
  }


  function svgBoxWhisker(bw, toS, scale) {
    const parts = boxWhiskerGeomParts(bw);
    const lw = (LINE_WIDTH * scale * 0.75).toFixed(2);
    let out = "";
    const line = (s) => {
      const a = toS(s.x1, s.y1);
      const b = toS(s.x2, s.y2);
      return `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" />\n`;
    };
    const tl = toS(parts.box.x, parts.box.y);
    const br = toS(parts.box.x + parts.box.w, parts.box.y + parts.box.h);
    const dashAttr = (style) => {
      const dash = boxLineDash(style);
      return dash.length ? ` stroke-dasharray="${dash.join(" ")}"` : "";
    };
    for (const s of parts.tickGrids || []) {
      const style = s.tickGridStyle || "dotted";
      const a = toS(s.x1, s.y1);
      const b = toS(s.x2, s.y2);
      out += `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="butt"${dashAttr(style)} />\n`;
    }
    out += `<rect x="${Math.min(tl.x, br.x).toFixed(2)}" y="${Math.min(tl.y, br.y).toFixed(2)}" width="${Math.abs(br.x - tl.x).toFixed(2)}" height="${Math.abs(br.y - tl.y).toFixed(2)}" fill="none" stroke="#111" stroke-width="${lw}" />\n`;
    out += line(parts.median);
    for (const s of parts.whiskers) out += line(s);
    for (const s of parts.caps) out += line(s);
    for (const s of parts.guides || []) {
      const style = s.guideStyle || "dashed";
      if (style === "none") continue;
      const a = toS(s.x1, s.y1), b = toS(s.x2, s.y2);
      out += `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="butt"${dashAttr(style)} />\n`;
    }
    if (parts.axis) out += line(parts.axis);
    for (const s of parts.arrows || []) out += line(s);
    for (const s of parts.tickMarks) out += line(s);
    const fontPx = (Math.max(13, LINE_WIDTH * 8) * scale * 0.75).toFixed(1);
    const halo = Math.max(3.5, Number(fontPx) * 0.28).toFixed(2);
    const fam = 'font-family="STIX Two Text, Times New Roman, serif" font-style="italic"';
    for (const t of parts.tickLabels || []) {
      const p = toS(t.x, t.y);
      const anchor = t.anchor === "end" ? "end" : t.anchor === "start" ? "start" : "middle";
      const baseline =
        t.baseline === "hanging" ? "hanging" : t.baseline === "auto" ? "auto" : "middle";
      out += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" stroke="#ffffff" stroke-width="${halo}" stroke-linejoin="round" paint-order="stroke fill" ${fam} font-size="${fontPx}" text-anchor="${anchor}" dominant-baseline="${baseline}">${escapeXml(t.text)}</text>\n`;
    }
    if (parts.axisLabel) {
      const t = parts.axisLabel;
      const p = toS(t.x, t.y);
      const anchor = t.anchor === "end" ? "end" : t.anchor === "start" ? "start" : "middle";
      const baseline =
        t.baseline === "hanging" ? "hanging" : t.baseline === "middle" ? "middle" : "auto";
      out += `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" fill="#111" stroke="#ffffff" stroke-width="${halo}" stroke-linejoin="round" paint-order="stroke fill" ${fam} font-size="${fontPx}" text-anchor="${anchor}" dominant-baseline="${baseline}">${escapeXml(t.text)}</text>\n`;
    }
    const or = Math.max(2.5, LINE_WIDTH * scale * 0.75 * 1.4);
    for (const o of parts.outliers) {
      const s = toS(o.x, o.y);
      out += `<circle cx="${s.x.toFixed(2)}" cy="${s.y.toFixed(2)}" r="${or.toFixed(2)}" fill="none" stroke="#111" stroke-width="${lw}" />\n`;
    }
    return out;
  }

  /** Corner + edge handles of the plot window frame (axis units → world). */
  function coordPlotResizeHandles(plot) {
    const uMid = (plot.xmin + plot.xmax) / 2;
    const vMid = (plot.ymin + plot.ymax) / 2;
    const specs = [
      { id: "sw", u: plot.xmin, v: plot.ymin },
      { id: "se", u: plot.xmax, v: plot.ymin },
      { id: "nw", u: plot.xmin, v: plot.ymax },
      { id: "ne", u: plot.xmax, v: plot.ymax },
      { id: "e", u: plot.xmax, v: vMid },
      { id: "w", u: plot.xmin, v: vMid },
      { id: "n", u: uMid, v: plot.ymax },
      { id: "s", u: uMid, v: plot.ymin },
    ];
    return specs.map((s) => {
      const w = coordWorldFromAxis(plot, s.u, s.v);
      return { id: s.id, u: s.u, v: s.v, x: w.x, y: w.y };
    });
  }

  function drawCoordPlotResizeHandles(plot) {
    const hs = coordPlotResizeHandles(plot);
    const r = 5;
    ctx.save();
    for (const h of hs) {
      const s = worldToScreen(h.x, h.y);
      ctx.beginPath();
      ctx.rect(s.x - r, s.y - r, r * 2, r * 2);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1a5fb4";
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
    }
    // light frame (respects xUnitPx / yUnitPx)
    const sw = coordWorldFromAxis(plot, plot.xmin, plot.ymin);
    const se = coordWorldFromAxis(plot, plot.xmax, plot.ymin);
    const ne = coordWorldFromAxis(plot, plot.xmax, plot.ymax);
    const nw = coordWorldFromAxis(plot, plot.xmin, plot.ymax);
    const a = worldToScreen(sw.x, sw.y);
    const b = worldToScreen(se.x, se.y);
    const c = worldToScreen(ne.x, ne.y);
    const d = worldToScreen(nw.x, nw.y);
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = "rgba(26,95,180,0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function nearestCoordResizeHandle(wx, wy) {
    if (!layers.coordsShow || layers.coordsLock) return null;
    const thresh = 12 / view.scale;
    let best = null;
    let bestD = thresh;
    for (const plot of coordPlots) {
      if (!isSelected("coordPlot", plot.id)) continue;
      for (const h of coordPlotResizeHandles(plot)) {
        const d = dist({ x: wx, y: wy }, { x: h.x, y: h.y });
        if (d < bestD) {
          bestD = d;
          best = {
            plotId: plot.id,
            handleId: h.id,
            u: h.u,
            v: h.v,
            unit0: plot.unitPx || 40,
          };
        }
      }
    }
    return best;
  }

  function applyCoordResizeFromPointer(plot, drag, wx, wy) {
    if (plot.xUnitPx != null || plot.yUnitPx != null) {
      const sc = coordPlotScales(plot);
      const au = drag.u;
      const av = drag.v;
      let nextX = sc.xUnitPx;
      let nextY = sc.yUnitPx;
      if (Math.abs(au) > 1e-6 && Math.abs(av) < 1e-6) nextX = (wx - plot.ox) / au;
      else if (Math.abs(av) > 1e-6 && Math.abs(au) < 1e-6) nextY = (plot.oy - wy) / av;
      else {
        if (Math.abs(au) > 1e-6) nextX = (wx - plot.ox) / au;
        if (Math.abs(av) > 1e-6) nextY = (plot.oy - wy) / av;
      }
      const clampU = (n) => Math.min(220, Math.max(10, n));
      if (Number.isFinite(nextX) && nextX > 0) plot.xUnitPx = clampU(nextX);
      if (Number.isFinite(nextY) && nextY > 0) plot.yUnitPx = clampU(nextY);
      return;
    }
    const u0 = drag.unit0 || plot.unitPx || 40;
    const au = drag.u;
    const av = drag.v;
    const oldLen = Math.hypot(au * u0, av * u0);
    if (oldLen < 1e-6) return;
    const newLen = Math.hypot(wx - plot.ox, plot.oy - wy);
    let unit = u0 * (newLen / oldLen);
    // Prefer axis-aligned estimate when handle is on an axis edge mid
    if (Math.abs(au) > 1e-6 && Math.abs(av) < 1e-6) {
      unit = (wx - plot.ox) / au;
    } else if (Math.abs(av) > 1e-6 && Math.abs(au) < 1e-6) {
      unit = (plot.oy - wy) / av;
    } else {
      const cands = [];
      if (Math.abs(au) > 1e-6) cands.push((wx - plot.ox) / au);
      if (Math.abs(av) > 1e-6) cands.push((plot.oy - wy) / av);
      const pos = cands.filter((x) => Number.isFinite(x) && x > 0);
      if (pos.length) unit = pos.reduce((a, b) => a + b, 0) / pos.length;
    }
    if (!Number.isFinite(unit) || unit <= 0) return;
    plot.unitPx = Math.min(220, Math.max(10, unit));
  }

  function nearestCoordPlotHit(wx, wy) {
    if (!layers.coordsShow || layers.coordsLock) return null;
    const thresh = 12 / view.scale;
    let best = null;
    let bestD = thresh;
    for (const plot of coordPlots) {
      const f = coordPlotFrameLocal(plot);
      let d = dist({ x: wx, y: wy }, { x: f.axisX, y: f.axisY });
      if (d < bestD) {
        bestD = d;
        best = plot;
      }
      const dX = distToSegment({ x: wx, y: wy }, { x: f.xLeft, y: f.axisY }, { x: f.xRight, y: f.axisY });
      const dY = distToSegment({ x: wx, y: wy }, { x: f.axisX, y: f.yBottom }, { x: f.axisX, y: f.yTop });
      if (dX < bestD) { bestD = dX; best = plot; }
      if (dY < bestD) { bestD = dY; best = plot; }
      if (plot.showAxes === false || plot.showFrame === true) {
        const dTop = distToSegment({ x: wx, y: wy }, { x: f.xLeft, y: f.yTop }, { x: f.xRight, y: f.yTop });
        const dRight = distToSegment({ x: wx, y: wy }, { x: f.xRight, y: f.yTop }, { x: f.xRight, y: f.yBottom });
        if (dTop < bestD) { bestD = dTop; best = plot; }
        if (dRight < bestD) { bestD = dRight; best = plot; }
      }
      for (const curve of coordPlotCurves(plot)) {
        for (const pt of coordSampleOneCurve(plot, curve)) {
          if (!pt) continue;
          d = dist({ x: wx, y: wy }, pt);
          if (d < bestD) {
            bestD = d;
            best = plot;
          }
        }
      }
    }
    return best;
  }


  function nearestCoordCurveLabelHit(wx, wy) {
    if (!layers.coordsShow || layers.coordsLock) return null;
    const fontW = (clampLabelSize(labelFontSize) * 0.55) / view.scale;
    let best = null;
    let bestD = Infinity;
    for (const plot of coordPlots) {
      ensureCoordPlot(plot);
      for (const curve of plot.curves || []) {
        const text = coordCurveLabelText(curve, plot);
        if (!text) continue;
        const pos = coordCurveLabelWorldPos(plot, curve);
        const halfW = Math.max(18 / view.scale, text.length * fontW * 0.5);
        const halfH = Math.max(14 / view.scale, (clampLabelSize(labelFontSize) * 0.65) / view.scale);
        const dx = Math.abs(wx - pos.x);
        const dy = Math.abs(wy - pos.y);
        if (dx > halfW || dy > halfH) continue;
        const d = dist({ x: wx, y: wy }, pos);
        if (d < bestD) {
          bestD = d;
          best = { plotId: plot.id, curveId: curve.id, plot, curve };
        }
      }
    }
    return best;
  }

  function coordParamFieldsForType(type, params) {
    if (type === "line") return [["m", "m"], ["c", "c"]];
    if (type === "vline") return [["x", "x"]];
    if (type === "quad") return [["a", "a"], ["b", "b"], ["c", "c"]];
    if (type === "log" || type === "log10") return [["a", "a"], ["base", t("coord_log_base")]];
    if (type === "ln") return [["a", "a"]];
    if (type === "exp") return [["a", "a"], ["b", "b"]];
    if (type === "sin" || type === "cos") {
      return [["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"]];
    }
    if (type === "tan") return [["A", "A"], ["B", "B"]];
    if (type === "circle") {
      const form =
        params && params.circleForm === "center"
          ? "center"
          : params && params.circleForm === "standard"
            ? "standard"
            : "general";
      if (form === "center") return [["h", "h"], ["k", "k"], ["r", "r"]];
      if (form === "standard") return [["h", "h"], ["k", "k"], ["r2", "r²"]];
      return [["D", "D"], ["E", "E"], ["F", "F"]];
    }
    return [];
  }

  function coordTypeOptionsHtml(selected) {
    const opts = [
      ["line", "y = mx + c"],
      ["vline", "x = k"],
      ["quad", "y = ax² + bx + c"],
      ["cubic", "y = ax³ + bx² + cx + d"],
      ["poly", "y = P(x) (poly)"],
      ["reciprocal", "y = a/(x−h)^p + k"],
      ["normal", "Normal N(μ, σ²)"],
      ["power", "y = a(x−h)^p + k"],
      ["sqrt", "y = a√(b(x−h)) + k"],
      ["abs", "y = a|x−h| + k"],
      ["log", "y = a·log_b(x)"],
      ["ln", "y = a·ln(x)"],
      ["exp", "y = a·bˣ"],
      ["sin", "y = A sin(Bx+C)+D"],
      ["cos", "y = A cos(Bx+C)+D"],
      ["tan", "y = A tan(Bx)"],
      ["circle", "(x−h)²+(y−k)²=r²"],
      ["polyline", "Polyline (points)"],
      ["spline", "Smooth Spline (points)"],
    ];
    if (selected && !opts.some(([v]) => v === selected)) {
      opts.push([selected, selected]);
    }
    return opts
      .map(
        ([v, lab]) =>
          `<option value="${v}"${v === selected ? " selected" : ""}>${lab}</option>`
      )
      .join("");
  }

  const COORD_LABEL_PRESETS = ["L1", "L2", "L3", "y=f(x)", "y=g(x)", "C1", "C2"];

  function renderCoordCurveParams(container, curve) {
    container.innerHTML = "";
    if (curve.type === "circle") {
      const formRow = document.createElement("div");
      formRow.className = "coord-form-toggle";
      const form =
        curve.params && curve.params.circleForm === "center"
          ? "center"
          : curve.params && curve.params.circleForm === "standard"
            ? "standard"
            : "general";
      formRow.innerHTML =
        `<label><input type="radio" name="cform-${curve.id}" data-circle-form="general" ${form === "general" ? "checked" : ""}/> ${t("coord_circle_general")}</label>` +
        `<label><input type="radio" name="cform-${curve.id}" data-circle-form="standard" ${form === "standard" ? "checked" : ""}/> ${t("coord_circle_standard")}</label>` +
        `<label><input type="radio" name="cform-${curve.id}" data-circle-form="center" ${form === "center" ? "checked" : ""}/> ${t("coord_circle_center")}</label>`;
      formRow.querySelectorAll("input[data-circle-form]").forEach((inp) => {
        inp.addEventListener("change", () => {
          if (!inp.checked) return;
          syncCoordDialogCurvesFromDOM();
          const c = coordDialogCurves.find((x) => x.id === curve.id);
          if (!c) return;
          c.params = syncCircleParams({ ...(c.params || {}), circleForm: inp.dataset.circleForm });
          renderCoordCurvesList();
        });
      });
      container.appendChild(formRow);
    }
    const fields = coordParamFieldsForType(curve.type, curve.params);
    for (const [key, lab] of fields) {
      const label = document.createElement("label");
      label.textContent = lab;
      const input = document.createElement("input");
      input.type = key === "base" ? "text" : "number";
      input.step = "any";
      input.dataset.param = key;
      const v = curve.params && curve.params[key];
      if (key === "base") {
        if (v === Math.E || v === "e" || v === "E") input.value = "e";
        else input.value = v != null ? String(v) : "10";
      } else {
        input.value = v != null && Number.isFinite(Number(v)) ? String(v) : "";
      }
      label.appendChild(input);
      container.appendChild(label);
    }
    if (curve.type === "log" || curve.type === "log10") {
      const chips = document.createElement("div");
      chips.className = "coord-base-chips";
      for (const b of ["10", "e", "2"]) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = b;
        btn.addEventListener("click", () => {
          const inp = container.querySelector('input[data-param="base"]');
          if (inp) inp.value = b;
        });
        chips.appendChild(btn);
      }
      container.appendChild(chips);
    }
  }

  function readCurveParamsFromRow(row, type) {
    let out = { ...defaultCurveParams(type) };
    if (type === "circle") {
      const formInp = row.querySelector("input[data-circle-form]:checked");
      {
        const f = formInp && formInp.dataset.circleForm;
        out.circleForm = f === "center" || f === "standard" || f === "general" ? f : "general";
      }
    }
    row.querySelectorAll("input[data-param]").forEach((inp) => {
      const key = inp.dataset.param;
      if (key === "base") {
        const raw = String(inp.value || "").trim();
        if (raw.toLowerCase() === "e") out.base = Math.E;
        else {
          const n = parseFloat(raw);
          if (Number.isFinite(n)) out.base = n;
        }
      } else {
        const n = parseFloat(inp.value);
        if (Number.isFinite(n)) out[key] = n;
      }
    });
    if (type === "circle") out = syncCircleParams(out);
    return out;
  }

  function readCurveLabelFromRow(row, prev) {
    const lab = normalizeCurveLabel(prev);
    const show = row.querySelector("[data-label-show]");
    lab.show = !!(show && show.checked);
    const kind = row.querySelector("[data-label-kind]:checked");
    lab.kind = kind && kind.value === "custom" ? "custom" : "formula";
    const mode = row.querySelector("[data-label-formula-mode]");
    lab.formulaMode = mode && mode.value === "numeric" ? "numeric" : "algebraic";
    const custom = row.querySelector("[data-label-custom]");
    lab.customText = custom ? String(custom.value || "") : lab.customText;
    const tInp = row.querySelector("[data-label-t]");
    const nInp = row.querySelector("[data-label-n]");
    if (tInp) {
      const raw = String(tInp.value || "").trim();
      if (!raw) {
        if (lab.show) delete lab.t;
        else lab.t = 0.55;
      } else {
        const t = parseFloat(raw);
        if (Number.isFinite(t)) lab.t = Math.min(1, Math.max(0, t));
      }
    }
    if (nInp) {
      const n = parseFloat(nInp.value);
      if (Number.isFinite(n)) lab.n = Math.min(6, Math.max(-6, n));
    }
    return lab;
  }

  function renderCoordCurveLabelUI(row, curve) {
    const lab = normalizeCurveLabel(curve.label);
    const box = document.createElement("div");
    box.className = "coord-label-box";
    const showLab = document.createElement("label");
    showLab.className = "check-opt";
    showLab.innerHTML = `<input type="checkbox" data-label-show ${lab.show ? "checked" : ""}/> <span>${t("coord_label_show")}</span>`;
    box.appendChild(showLab);

    const kindRow = document.createElement("div");
    kindRow.className = "coord-label-kinds";
    kindRow.innerHTML =
      `<label><input type="radio" name="lkind-${curve.id}" data-label-kind value="formula" ${lab.kind === "formula" ? "checked" : ""}/> ${t("coord_label_formula")}</label>` +
      `<label><input type="radio" name="lkind-${curve.id}" data-label-kind value="custom" ${lab.kind === "custom" ? "checked" : ""}/> ${t("coord_label_custom")}</label>`;
    box.appendChild(kindRow);

    const formulaRow = document.createElement("div");
    formulaRow.className = "coord-label-formula-row";
    formulaRow.innerHTML =
      `<label>${t("coord_label_formula_mode")} <select data-label-formula-mode>` +
      `<option value="algebraic"${lab.formulaMode === "algebraic" ? " selected" : ""}>${t("coord_label_alg")}</option>` +
      `<option value="numeric"${lab.formulaMode === "numeric" ? " selected" : ""}>${t("coord_label_num")}</option>` +
      `</select></label>` +
      `<span class="coord-label-preview">${coordCurveFormulaText({ ...curve, label: { ...lab, show: true, kind: "formula" } }, lab.formulaMode, coordDialogUnitPlot())}</span>`;
    box.appendChild(formulaRow);

    const customRow = document.createElement("div");
    customRow.className = "coord-label-custom-row";
    const customInp = document.createElement("input");
    customInp.type = "text";
    customInp.maxLength = 24;
    customInp.dataset.labelCustom = "1";
    customInp.placeholder = t("coord_label_custom_ph");
    customInp.value = lab.customText || "";
    customRow.appendChild(customInp);
    const chips = document.createElement("div");
    chips.className = "coord-label-presets";
    for (const p of COORD_LABEL_PRESETS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = p;
      btn.addEventListener("click", () => {
        customInp.value = p;
        const kindCustom = row.querySelector('input[data-label-kind][value="custom"]');
        if (kindCustom) kindCustom.checked = true;
        const show = row.querySelector("[data-label-show]");
        if (show) show.checked = true;
      });
      chips.appendChild(btn);
    }
    customRow.appendChild(chips);
    box.appendChild(customRow);

    const posRow = document.createElement("div");
    posRow.className = "coord-label-pos-row";
    posRow.innerHTML =
      `<label>${t("coord_label_t")} <input type="number" data-label-t min="0" max="1" step="0.05" value="${lab.t == null ? "" : lab.t}" /></label>` +
      `<label>${t("coord_label_n")} <input type="number" data-label-n min="-6" max="6" step="0.05" value="${lab.n}" /></label>`;
    box.appendChild(posRow);
    const posNote = document.createElement("p");
    posNote.className = "dialog-note";
    posNote.textContent = t("coord_label_pos_note");
    box.appendChild(posNote);

    const syncVis = () => {
      const isCustom = !!(box.querySelector('input[data-label-kind][value="custom"]:checked'));
      formulaRow.style.display = isCustom ? "none" : "";
      customRow.style.display = isCustom ? "" : "none";
    };
    box.querySelectorAll("[data-label-kind]").forEach((el) => el.addEventListener("change", syncVis));
    const modeSel = formulaRow.querySelector("[data-label-formula-mode]");
    if (modeSel) {
      modeSel.addEventListener("change", () => {
        const prev = formulaRow.querySelector(".coord-label-preview");
        if (prev) {
          prev.textContent = coordCurveFormulaText(
            curve,
            modeSel.value === "numeric" ? "numeric" : "algebraic",
            coordDialogUnitPlot()
          );
        }
      });
    }
    syncVis();
    row.appendChild(box);
  }

  function syncCoordDialogCurvesFromDOM() {
    const list = document.getElementById("coordCurvesList");
    if (!list) return;
    const next = [];
    list.querySelectorAll(".coord-curve-row").forEach((row) => {
      const id = row.dataset.curveId || uid();
      const sel = row.querySelector("select[data-curve-type]");
      const type = (sel && sel.value) || "line";
      const prev = coordDialogCurves.find((c) => c.id === id);
      const parsedParams = readCurveParamsFromRow(row, type);
      const mergedParams =
        prev && prev.type === type && prev.params ? { ...prev.params, ...parsedParams } : parsedParams;
      const rowCurve = {
        id,
        type,
        params: mergedParams,
        label: readCurveLabelFromRow(row, prev && prev.label),
      };
      if (prev && (prev.style === "solid" || prev.style === "dashed" || prev.style === "dotted" || prev.style === "dashdot")) {
        rowCurve.style = prev.style;
      }
      if (prev && prev.color != null && String(prev.color).trim() !== "") rowCurve.color = prev.color;
      if (prev && prev.role) rowCurve.role = prev.role;
      if (prev && prev.solutionStep != null) rowCurve.solutionStep = prev.solutionStep;
      if (prev && Array.isArray(prev.domain)) rowCurve.domain = prev.domain.slice();
      if (prev && Array.isArray(prev.endpoints)) rowCurve.endpoints = prev.endpoints.slice();
      next.push(rowCurve);
    });
    coordDialogCurves = next;
  }

  function renderCoordCurvesList() {
    fillCurveActionSelects();
    const list = document.getElementById("coordCurvesList");
    if (!list) return;
    list.innerHTML = "";
    // Scroll only when many curves; 1–3 fit without a Curves scrollbar
    list.classList.toggle("coord-curves-list--scroll", coordDialogCurves.length > 3);
    if (!coordDialogCurves.length) {
      const empty = document.createElement("p");
      empty.className = "dialog-note";
      empty.textContent = t("coord_no_curves");
      list.appendChild(empty);
      return;
    }
    coordDialogCurves.forEach((curve, idx) => {
      const row = document.createElement("div");
      row.className = "coord-curve-row";
      row.dataset.curveId = curve.id;
      const head = document.createElement("div");
      head.className = "coord-curve-head";
      const sel = document.createElement("select");
      sel.dataset.curveType = "1";
      sel.innerHTML = coordTypeOptionsHtml(curve.type);
      sel.addEventListener("change", () => {
        syncCoordDialogCurvesFromDOM();
        const c = coordDialogCurves.find((x) => x.id === curve.id);
        if (c) {
          c.type = sel.value;
          c.params = { ...defaultCurveParams(c.type), ...c.params };
          if (c.type === "circle") c.params = syncCircleParams(c.params);
          if (c.type === "log" && (c.params.base == null || c.params.base === 0)) {
            c.params.base = 10;
          }
          c.label = normalizeCurveLabel(c.label);
        }
        renderCoordCurvesList();
      });
      const del = document.createElement("button");
      del.type = "button";
      del.className = "coord-curve-del";
      del.textContent = t("coord_remove_curve");
      del.addEventListener("click", () => {
        syncCoordDialogCurvesFromDOM();
        coordDialogCurves = coordDialogCurves.filter((x) => x.id !== curve.id);
        renderCoordCurvesList();
      });
      const title = document.createElement("span");
      title.textContent = String(idx + 1) + ".";
      title.style.color = "var(--muted)";
      title.style.fontSize = "12px";
      head.appendChild(title);
      head.appendChild(sel);
      head.appendChild(del);
      const paramsBox = document.createElement("div");
      paramsBox.className = "coord-params";
      renderCoordCurveParams(paramsBox, curve);
      row.appendChild(head);
      row.appendChild(paramsBox);
      renderCoordCurveLabelUI(row, curve);
      list.appendChild(row);
    });
  }

  function syncCoordWindowInputFromPlot(plot) {
    const winInp = document.getElementById("coordWindow");
    if (winInp && plot) {
      winInp.value = [plot.xmin, plot.xmax, plot.ymin, plot.ymax].join(",");
    }
  }

  function writeCoordWindowInput(win) {
    const winInp = document.getElementById("coordWindow");
    if (!winInp || !win) return;
    winInp.value = [win.xmin, win.xmax, win.ymin, win.ymax].join(",");
  }

  /** Dialog preview context: current trig-unit select. */
  function coordDialogUnitPlot() {
    const angSel = document.getElementById("coordXAngleUnit");
    return { xAngleUnit: angSel && angSel.value === "deg" ? "deg" : "rad" };
  }

  function handleCoordAngleAxisCheckboxChange() {
    const chk = document.getElementById("coordAngleAxis");
    const angSel = document.getElementById("coordXAngleUnit");
    const tickChk = document.getElementById("coordShowTickLabels");
    const winInp = document.getElementById("coordWindow");
    if (!chk) return;
    if (chk.checked) {
      const cur = parseCoordWindow(winInp ? winInp.value : "");
      // Capture original window only once per dialog session (before suggest)
      if (!pendingAngleAxisSaved) {
        pendingAngleAxisSaved = cur
          ? {
              xmin: cur.xmin,
              xmax: cur.xmax,
              ymin: cur.ymin,
              ymax: cur.ymax,
              showTickLabels: !tickChk || !!tickChk.checked,
            }
          : null;
      }
      const unit = angSel && angSel.value === "deg" ? "deg" : "rad";
      const sug = suggestAngleAxisWindow(unit);
      const ySrc = pendingAngleAxisSaved || cur;
      if (ySrc) {
        sug.ymin = ySrc.ymin;
        sug.ymax = ySrc.ymax;
      }
      writeCoordWindowInput(sug);
    } else if (pendingAngleAxisSaved) {
      writeCoordWindowInput(pendingAngleAxisSaved);
      if (tickChk) tickChk.checked = pendingAngleAxisSaved.showTickLabels !== false;
    } else {
      const plot = coordPlots.find((p) => p.id === pendingCoordEditId);
      if (plot && plot.angleAxisSaved) {
        writeCoordWindowInput(plot.angleAxisSaved);
        if (tickChk) tickChk.checked = plot.angleAxisSaved.showTickLabels !== false;
      }
    }
  }

  function openCoordDialog(plotId) {
    const plot = coordPlots.find((p) => p.id === plotId);
    if (!plot) return;
    ensureCoordPlot(plot);
    pendingCoordEditId = plotId;
    pendingAngleAxisSaved = plot.angleAxisSaved
      ? { ...plot.angleAxisSaved }
      : null;
    const labInp = document.getElementById("coordAxisLabels");
    const tickChk = document.getElementById("coordShowTickLabels");
    const angSel = document.getElementById("coordXAngleUnit");
    const axisChk = document.getElementById("coordAngleAxis");
    syncCoordWindowInputFromPlot(plot);
    if (labInp) {
      const lxShow = plot.axisLabelX == null ? "x" : String(plot.axisLabelX);
      const lyShow = plot.axisLabelY == null ? "y" : String(plot.axisLabelY);
      labInp.value = lxShow + "," + lyShow;
    }
    if (tickChk) tickChk.checked = plot.showTickLabels !== false;
    const xTickInp = document.getElementById("coordXTicks");
    const yTickInp = document.getElementById("coordYTicks");
    if (xTickInp) xTickInp.value = formatTickSpec(plot.xTicks);
    if (yTickInp) yTickInp.value = formatTickSpec(plot.yTicks);
    if (angSel) angSel.value = plot.xAngleUnit === "deg" ? "deg" : "rad";
    if (axisChk) axisChk.checked = !!plot.angleAxisOn;
    coordDialogCurves = coordPlotCurves(plot).map((c) => ({
      id: c.id || uid(),
      type: c.type,
      params: c.type === "circle"
        ? syncCircleParams({ ...defaultCurveParams(c.type), ...(c.params || {}) })
        : { ...defaultCurveParams(c.type), ...(c.params || {}) },
      label: normalizeCurveLabel(c.label),
      style: c.style,
      color: c.color,
      role: c.role,
      solutionStep: c.solutionStep,
      domain: Array.isArray(c.domain) ? c.domain.slice() : undefined,
      endpoints: Array.isArray(c.endpoints) ? c.endpoints.slice() : undefined,
    }));
    renderCoordCurvesList();
    const dlg = document.getElementById("coordDialog");
    if (dlg && typeof dlg.showModal === "function") {
      coordDialogOpen = true;
      dlg.showModal();
    }
  }

  function applyCoordDialog() {
    const plot = coordPlots.find((p) => p.id === pendingCoordEditId);
    if (!plot) return false;
    syncCoordDialogCurvesFromDOM();
    const winInp = document.getElementById("coordWindow");
    const labInp = document.getElementById("coordAxisLabels");
    const tickChk = document.getElementById("coordShowTickLabels");
    const angSel = document.getElementById("coordXAngleUnit");
    const axisChk = document.getElementById("coordAngleAxis");
    let win = parseCoordWindow(winInp ? winInp.value : "");
    const labs = String(labInp ? labInp.value : "x,y")
      .split(",")
      .map((s) => s.trim());
    const xSpec = parseTickSpec(document.getElementById("coordXTicks") && document.getElementById("coordXTicks").value);
    const ySpec = parseTickSpec(document.getElementById("coordYTicks") && document.getElementById("coordYTicks").value);
    if (xSpec && xSpec.error) {
      statusHint.textContent = (uiLang === "en" ? "Bad x tick: " : "x 刻度無法解析：") + xSpec.error;
      return false;
    }
    if (ySpec && ySpec.error) {
      statusHint.textContent = (uiLang === "en" ? "Bad y tick: " : "y 刻度無法解析：") + ySpec.error;
      return false;
    }
    pushHistory();
    const nextUnit = angSel && angSel.value === "deg" ? "deg" : "rad";
    const wantOn = !!(axisChk && axisChk.checked);
    const wasOn = !!plot.angleAxisOn;
    plot.xAngleUnit = nextUnit;

    if (wantOn && !wasOn) {
      // Snapshot pre-angle window (dialog capture, else live plot)
      plot.angleAxisSaved =
        pendingAngleAxisSaved || snapshotCoordWindowPrefs(plot);
      if (win) {
        plot.xmin = win.xmin;
        plot.xmax = win.xmax;
        plot.ymin = win.ymin;
        plot.ymax = win.ymax;
      } else {
        const sug = suggestAngleAxisWindow(nextUnit);
        plot.xmin = sug.xmin;
        plot.xmax = sug.xmax;
        plot.ymin = sug.ymin;
        plot.ymax = sug.ymax;
      }
      plot.showTickLabels = !tickChk || !!tickChk.checked;
    } else if (!wantOn && wasOn) {
      const saved = pendingAngleAxisSaved || plot.angleAxisSaved;
      if (saved) {
        plot.xmin = saved.xmin;
        plot.xmax = saved.xmax;
        plot.ymin = saved.ymin;
        plot.ymax = saved.ymax;
        plot.showTickLabels = saved.showTickLabels !== false;
      } else if (win) {
        plot.xmin = win.xmin;
        plot.xmax = win.xmax;
        plot.ymin = win.ymin;
        plot.ymax = win.ymax;
        plot.showTickLabels = !tickChk || !!tickChk.checked;
      }
      delete plot.angleAxisSaved;
      pendingAngleAxisSaved = null;
    } else {
      // Stay on or stay off: apply form window as edited
      if (win) {
        plot.xmin = win.xmin;
        plot.xmax = win.xmax;
        plot.ymin = win.ymin;
        plot.ymax = win.ymax;
      }
      plot.showTickLabels = !tickChk || !!tickChk.checked;
      if (wantOn && pendingAngleAxisSaved && !plot.angleAxisSaved) {
        plot.angleAxisSaved = { ...pendingAngleAxisSaved };
      }
    }

    plot.angleAxisOn = wantOn;
    plot.axisLabelX = labs[0] != null ? String(labs[0]).trim() : "x";
    plot.axisLabelY = labs[1] != null ? String(labs[1]).trim() : "y";
    if (xSpec && xSpec.ticks) plot.xTicks = xSpec.ticks;
    else delete plot.xTicks;
    if (ySpec && ySpec.ticks) plot.yTicks = ySpec.ticks;
    else delete plot.yTicks;
    // One checkbox: numbers + tick marks together (axes / O unchanged)
    plot.showTickLabels = !tickChk || !!tickChk.checked;
    plot.showTicks = plot.showTickLabels;
    plot.curves = coordDialogCurves.map((c) => {
      const row = {
        id: c.id || uid(),
        type: c.type,
        params: c.type === "circle" ? syncCircleParams({ ...c.params }) : { ...c.params },
        label: normalizeCurveLabel(c.label),
      };
      if (c.style === "solid" || c.style === "dashed" || c.style === "dotted" || c.style === "dashdot") row.style = c.style;
      if (c.color != null && String(c.color).trim() !== "") row.color = String(c.color).trim();
      if (c.role) row.role = c.role;
      if (c.solutionStep != null) row.solutionStep = c.solutionStep;
      if (Array.isArray(c.domain) && c.domain.length >= 2) row.domain = c.domain.slice();
      if (Array.isArray(c.endpoints) && c.endpoints.length >= 2) row.endpoints = c.endpoints.slice();
      return row;
    });
    ensureCoordPlot(plot);
    delete plot.curveType;
    history[histIndex] = snapshot();
    setSelection([{ type: "coordPlot", id: plot.id }]);
    statusHint.textContent = t("hint_coord_placed");
    return true;
  }

  function handleCoordClick(world) {
    const sn = snapWorld(world.x, world.y);
    const x = sn ? sn.x : world.x;
    const y = sn ? sn.y : world.y;
    pushHistory();
    const plot = defaultCoordPlot(x, y);
    // Start with one editable line so the dialog feels useful
    const firstCurve = makeCoordCurve("line");
    stampDrawRole(firstCurve);
    plot.curves = [firstCurve];
    coordPlots.push(plot);
    history[histIndex] = snapshot();
    setSelection([{ type: "coordPlot", id: plot.id }]);
    updateStatus();
    draw();
    openCoordDialog(plot.id);
  }

  function svgCoordPlot(plot, toS, scale) {
    if (diagramMod && typeof diagramMod.svgCoordPlot === "function") {
      return diagramMod.svgCoordPlot(plot, toS, {
        stroke: LINE_WIDTH * scale * 0.75,
        fontPx: clampLabelSize(labelFontSize) * scale * 0.75,
      });
    }
    let body = "";
    const lwNum = LINE_WIDTH * scale * 0.75;
    const lw = lwNum.toFixed(2);
    const f = coordPlotFrameLocal(plot);
    const showAxes = plot.showAxes !== false;
    const showArrows = plot.showArrows !== false;
    const o = toS(f.axisX, f.axisY);
    const oh = showAxes && showArrows ? coordAxisOverhangPx(plot) : { pos: 0, neg: 0 };
    const sTL = toS(f.xLeft, f.yTop);
    const sBR = toS(f.xRight, f.yBottom);
    const fontPx = (clampLabelSize(labelFontSize) * scale * 0.75).toFixed(1);
    const fsNum = Number(fontPx);
    const halo = Math.max(3.5, fsNum * 0.28).toFixed(2);
    const haloAttrs = `fill="#111" stroke="#ffffff" stroke-width="${halo}" stroke-linejoin="round" paint-order="stroke fill"`;
    if (Array.isArray(plot.vBands)) {
      for (const band of plot.vBands) {
        if (!band || typeof band !== "object") continue;
        const w1 = coordWorldFromAxis(plot, band.from, f.ymin);
        const w2 = coordWorldFromAxis(plot, band.to, f.ymax);
        if (!Number.isFinite(w1.x) || !Number.isFinite(w2.x)) continue;
        const p1 = toS(Math.min(w1.x, w2.x), f.yTop);
        const p2 = toS(Math.max(w1.x, w2.x), f.yBottom);
        const op = Number.isFinite(Number(band.opacity)) ? Number(band.opacity) : 0.16;
        body += `<rect x="${p1.x.toFixed(2)}" y="${p1.y.toFixed(2)}" width="${Math.max(0.5, p2.x - p1.x).toFixed(2)}" height="${Math.max(0.5, p2.y - p1.y).toFixed(2)}" fill="${escapeXml(band.color || "#888888")}" fill-opacity="${op}" stroke="none" />\n`;
      }
    }
    if (!showAxes || plot.showFrame === true) {
      body += `<rect x="${sTL.x.toFixed(2)}" y="${sTL.y.toFixed(2)}" width="${(sBR.x - sTL.x).toFixed(2)}" height="${(sBR.y - sTL.y).toFixed(2)}" fill="none" stroke="${plot.showFrame === true ? "#111" : "#888888"}" stroke-width="${Math.max(0.65, lwNum * 0.7).toFixed(2)}" />\n`;
    }
    const arrow = Math.max(7, LINE_WIDTH * scale * 2.4);
    function arrowPath(x, y, ang) {
      const a1 = ang + Math.PI * 0.82;
      const a2 = ang - Math.PI * 0.82;
      const x1 = x + Math.cos(a1) * arrow;
      const y1 = y + Math.sin(a1) * arrow;
      const x2 = x + Math.cos(a2) * arrow;
      const y2 = y + Math.sin(a2) * arrow;
      return `<path d="M${x.toFixed(2)},${y.toFixed(2)} L${x1.toFixed(2)},${y1.toFixed(2)} M${x.toFixed(2)},${y.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" fill="none" />\n`;
    }
    if (showAxes) {
      const xNeg = toS(f.xLeft - (f.xZeroIn ? oh.neg : 0), f.axisY);
      const xPos = toS(f.xRight + oh.pos, f.axisY);
      const yNeg = toS(f.axisX, f.yBottom + (f.yZeroIn ? oh.neg : 0));
      const yPos = toS(f.axisX, f.yTop - oh.pos);
      body += `<line x1="${xNeg.x.toFixed(2)}" y1="${xNeg.y.toFixed(2)}" x2="${xPos.x.toFixed(2)}" y2="${xPos.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" />\n`;
      body += `<line x1="${yNeg.x.toFixed(2)}" y1="${yNeg.y.toFixed(2)}" x2="${yPos.x.toFixed(2)}" y2="${yPos.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" />\n`;
      if (showArrows) {
        body += arrowPath(xPos.x, xPos.y, 0);
        body += arrowPath(yPos.x, yPos.y, -Math.PI / 2);
      }
      const tickLen = Math.max(4, LINE_WIDTH * scale * 1.6);
      const showDefaultTicks = plot.showTicks !== false && plot.showTickLabels !== false;
      const xEntries = coordXAxisTickEntries(plot);
      const yExplicit = normalizeCoordTicks(plot.yTicks);
      const drawX = xEntries.length && (xEntries[0].explicit || showDefaultTicks);
      if (drawX) {
        for (const tick of xEntries) {
          const wp = coordWorldFromAxis(plot, tick.u, f.ymin);
          if (!Number.isFinite(wp.x)) continue;
          const p = toS(wp.x, f.axisY);
          body += `<line x1="${p.x.toFixed(2)}" y1="${(p.y - tickLen).toFixed(2)}" x2="${p.x.toFixed(2)}" y2="${(p.y + tickLen).toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          const plain = tick.parts && tick.parts.kind === "text" ? tick.parts.text : "";
          if (!coordOriginZeroLabelSuppressed(plot, tick.u, plain) && (tick.explicit || !coordNearZero(tick.u) || !f.xZeroIn)) {
            const lx = p.x + (Number(tick.ox) || 0);
            const ly = p.y + tickLen + 1 + (Number(tick.oy) || 0);
            if (tick.explicit && tick.parts && mathTextHasScript(tick.parts.text || "")) {
              body += svgMathTextTag(tick.parts.text, lx, ly, fontPx, haloAttrs, "middle", "hanging", true);
            } else {
              body += svgCoordTickLabel(tick.parts, lx, ly, fontPx, "#111");
            }
          }
        }
      }
      if (yExplicit) {
        for (const t of yExplicit) {
          const wp = coordWorldFromAxis(plot, f.xmin, t.pos);
          if (!Number.isFinite(wp.y)) continue;
          const p = toS(f.axisX, wp.y);
          const labelX = toS(f.axisX - 8, wp.y).x;
          body += `<line x1="${(p.x - tickLen).toFixed(2)}" y1="${p.y.toFixed(2)}" x2="${(p.x + tickLen).toFixed(2)}" y2="${p.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          const tx = coordTickText(t);
          if (!tx || coordOriginZeroLabelSuppressed(plot, t.pos, tx)) continue;
          const shiftX = Number(t.ox ?? t.dx) || 0;
          const shiftY = Number(t.oy ?? t.dy) || 0;
          body += svgMathTextTag(tx, labelX + shiftX, p.y + shiftY, fontPx, haloAttrs, "end", "middle", true);
        }
      } else if (showDefaultTicks) {
        for (const v of coordIntegerTicks(f.ymin, f.ymax, plot.yStep)) {
          const wp = coordWorldFromAxis(plot, f.xmin, v);
          if (!Number.isFinite(wp.y)) continue;
          const p = toS(f.axisX, wp.y);
          const labelX = toS(f.axisX - 8, wp.y).x;
          body += `<line x1="${(p.x - tickLen).toFixed(2)}" y1="${p.y.toFixed(2)}" x2="${(p.x + tickLen).toFixed(2)}" y2="${p.y.toFixed(2)}" stroke="#111" stroke-width="${lw}" />\n`;
          if (!coordNearZero(v) || !f.yZeroIn) {
            body += `<text x="${labelX.toFixed(2)}" y="${p.y.toFixed(2)}" ${haloAttrs} font-family="STIX Two Text, Times New Roman, serif" font-style="italic" font-size="${fontPx}" text-anchor="end" dominant-baseline="middle">${escapeXml(String(v))}</text>\n`;
          }
        }
      }
      if (plot.showOrigin === true || (plot.showOrigin !== false && f.xZeroIn && f.yZeroIn)) {
        body += `<text x="${(o.x - 4).toFixed(2)}" y="${(o.y + 3).toFixed(2)}" ${haloAttrs} font-family="STIX Two Text, Times New Roman, serif" font-style="italic" font-size="${fontPx}" text-anchor="end" dominant-baseline="hanging">O</text>\n`;
      }
      const lx = coordAxisNameText(plot.axisLabelX, "x");
      const ly = coordAxisNameText(plot.axisLabelY, "y");
      if (lx) {
        const xPosMode = String(plot.axisLabelXPos || "").trim().toLowerCase();
        const lxItalic = !/[\s/()\u4e00-\u9fff]/.test(lx);
        if (xPosMode === "right") {
          body += svgMathTextTag(lx, xPos.x + 18, xPos.y, fontPx, haloAttrs, "start", "middle", lxItalic);
        } else if (xPosMode === "bottom" || xPosMode === "center") {
          const sMid = toS((f.xLeft + f.xRight) / 2, f.yBottom);
          body += svgMathTextTag(lx, sMid.x, sMid.y + Math.max(22, fsNum * 1.75), fontPx, haloAttrs, "middle", "hanging", lxItalic);
        } else {
          body += svgMathTextTag(lx, xPos.x + 4, xPos.y + 2, fontPx, haloAttrs, "start", "hanging", lxItalic);
        }
      }
      if (ly) {
        const yPosMode = String(plot.axisLabelYPos || "").trim().toLowerCase();
        const lyItalic = !/[\s/()\u4e00-\u9fff]/.test(ly);
        if (yPosMode === "top") {
          body += svgMathTextTag(ly, yPos.x, yPos.y - 6, fontPx, haloAttrs, "middle", "auto", lyItalic);
        } else if (yPosMode === "side" || yPosMode === "rotate") {
          const sMid = toS(f.xLeft, (f.yTop + f.yBottom) / 2);
          const sideX = sMid.x - Math.max(36, fsNum * 2.6);
          body += svgMathTextTag(ly, sideX, sMid.y, fontPx, `transform="rotate(-90 ${sideX.toFixed(2)} ${sMid.y.toFixed(2)})" ${haloAttrs}`, "middle", "middle", lyItalic);
        } else {
          const place = coordYAxisNamePlace(ly, arrow);
          body += svgMathTextTag(ly, yPos.x + place.dx, yPos.y + place.dy, fontPx, haloAttrs, place.anchor, "auto", lyItalic);
        }
      }
    }
    for (const curve of coordPlotCurves(plot)) {
      if (!solutionShown(curve)) continue;
      let d = "";
      let pen = false;
      let firstS = null;
      let lastS = null;
      for (const pt of coordSampleOneCurve(plot, curve)) {
        if (!pt) {
          pen = false;
          continue;
        }
        const s = toS(pt.x, pt.y);
        if (!firstS) firstS = s;
        lastS = s;
        if (!pen) {
          d += `M${s.x.toFixed(2)},${s.y.toFixed(2)}`;
          pen = true;
        } else d += `L${s.x.toFixed(2)},${s.y.toFixed(2)}`;
      }
      if (d) {
        const st = coordCurveStyleOf(curve);
        let dashAttr = ` stroke-linecap="round"`;
        if (st === "dashed" || st === "dotted" || st === "dashdot") {
          const baseDash = STYLE_DASH[st] || (st === "dashdot" ? [8, 3, 2, 3] : []);
          const dash = baseDash.map((n) => (n * scale * 0.75).toFixed(2)).join(" ");
          dashAttr = ` stroke-linecap="butt" stroke-dasharray="${dash}"`;
        }
        const explicit = curve && curve.color != null ? String(curve.color).trim() : "";
        const ink = explicit || (curve && curve.role === "solution" ? "#dc2626" : "#111111");
        body += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${lw}" stroke-linejoin="round"${dashAttr} />\n`;
        if (Array.isArray(curve.endpoints) && firstS && lastS) {
          const er = Math.max(3, lwNum * 2.3).toFixed(2);
          for (const [ek, sp] of [[curve.endpoints[0], firstS], [curve.endpoints[1], lastS]]) {
            if (ek === "open") body += `<circle cx="${sp.x.toFixed(2)}" cy="${sp.y.toFixed(2)}" r="${er}" fill="#ffffff" stroke="${ink}" stroke-width="${lw}" />\n`;
            else if (ek === "closed") body += `<circle cx="${sp.x.toFixed(2)}" cy="${sp.y.toFixed(2)}" r="${er}" fill="${ink}" stroke="${ink}" stroke-width="${lw}" />\n`;
          }
        }
      }
    }
    for (const curve of coordPlotCurves(plot)) {
      if (!solutionShown(curve)) continue;
      const text = coordCurveLabelText(curve, plot);
      if (!text) continue;
      const wp = coordCurveLabelWorldPos(plot, curve);
      const sp = toS(wp.x, wp.y);
      const fs = clampLabelSize(labelFontSize) * scale * 0.75;
      const haloLab = Math.max(3.5, fs * 0.28);
      const haloAttrsLab = `fill="#111" stroke="#ffffff" stroke-width="${haloLab.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill"`;
      body += svgMathTextTag(text, sp.x, sp.y, fs.toFixed(1), haloAttrsLab, "middle", "middle", true);
    }
    return body;
  }

  /** Screen-space mid-angle label position just outside the arc. */
  function angleArcLabelScreenPos(arc) {
    const g = angleArcWorld(arc);
    if (!g) return null;
    const sv = worldToScreen(g.v.x, g.v.y);
    const mid = g.ang1 + g.delta / 2;
    const labelR = g.textR * view.scale;
    const ox =
      arc.textOx != null && Number.isFinite(Number(arc.textOx))
        ? Number(arc.textOx) * view.scale
        : 0;
    const oy =
      arc.textOy != null && Number.isFinite(Number(arc.textOy))
        ? Number(arc.textOy) * view.scale
        : 0;
    return {
      x: sv.x + Math.cos(mid) * labelR + ox,
      y: sv.y + Math.sin(mid) * labelR + oy,
    };
  }

  function placeDivisionOnSegment(seg, t, withTick, labelText) {
    const pos = pointOnSegment(seg, t);
    if (!pos) return null;
    pushHistory();
    const pt = findOrCreatePointAt(pos.x, pos.y, true);
    if (
      Math.abs(t - 0.5) < 1e-9 &&
      pt &&
      pt.id !== seg.a &&
      pt.id !== seg.b &&
      !pt.construction
    ) {
      pt.construction = { kind: "midpoint", a: seg.a, b: seg.b };
    }
    if (withTick && !midTicks.some((m) => m.segmentId === seg.id && m.pointId === pt.id)) {
      midTicks.push(stampDrawRole({ id: uid(), segmentId: seg.id, pointId: pt.id }));
    }
    history[histIndex] = snapshot();
    setSelection([{ type: "point", id: pt.id }]);
    openLabelPrompt(pt.id, labelText || takeNextLetter());
    return pt;
  }

  // ——— Draw ———
  function applyStrokeStyle(style, width, el) {
    const ink = inkFor(el, false);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = width;
    // Round caps close dash gaps and make dashed look almost solid — use butt for non-solid.
    ctx.lineCap = style === "solid" || !style ? "round" : "butt";
    ctx.lineJoin = "round";
    const dash = STYLE_DASH[style] || [];
    ctx.setLineDash(dash.map((d) => d));
  }

  function drawSegment(seg, highlight) {
    if (!solutionShown(seg)) return;
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return;
    drawWorldSegment(seg, a.x, a.y, b.x, b.y, highlight);
  }

  function drawWorldSegment(seg, x1, y1, x2, y2, highlight) {
    const sa = worldToScreen(x1, y1);
    const sb = worldToScreen(x2, y2);
    const w = (seg.style === "solid" ? LINE_WIDTH : LINE_WIDTH * 0.92) * Math.min(view.scale, 1.8);
    applyStrokeStyle(seg.style, w, seg);
    if (highlight && !(seg.color || seg.role === "solution")) {
      ctx.strokeStyle = "#1a4a6e";
      ctx.lineWidth = w + 1.2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(sa.x, sa.y);
      ctx.lineTo(sb.x, sb.y);
      ctx.stroke();
      applyStrokeStyle(seg.style, w, seg);
    }
    ctx.beginPath();
    ctx.moveTo(sa.x, sa.y);
    ctx.lineTo(sb.x, sb.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /**
   * Same rule as mergeCollinearSegments: same style/role/color, distance and
   * overlap longer than 0.5 world units. Screen line width stays LINE_WIDTH.
   */
  function collinearSegOverlap(a, b, eps) {
    const adx = a.x2 - a.x1;
    const ady = a.y2 - a.y1;
    const alen = Math.hypot(adx, ady);
    const bdx = b.x2 - b.x1;
    const bdy = b.y2 - b.y1;
    const blen = Math.hypot(bdx, bdy);
    if (alen < 1e-9 || blen < 1e-9) return false;
    const aux = adx / alen;
    const auy = ady / alen;
    const sin = Math.abs(aux * (bdy / blen) - auy * (bdx / blen));
    if (sin > 0.02) return false;
    const dist = (px, py) => Math.abs((px - a.x1) * -auy + (py - a.y1) * aux);
    if (dist(b.x1, b.y1) > eps || dist(b.x2, b.y2) > eps) return false;
    const proj = (px, py) => (px - a.x1) * aux + (py - a.y1) * auy;
    const b0 = Math.min(proj(b.x1, b.y1), proj(b.x2, b.y2));
    const b1 = Math.max(proj(b.x1, b.y1), proj(b.x2, b.y2));
    return Math.min(alen, b1) - Math.max(0, b0) > eps;
  }

  function drawDedupedSegments() {
    const items = [];
    for (const seg of segments) {
      if (!solutionShown(seg) || seg.hidden === true) continue;
      const a = pointById(seg.a);
      const b = pointById(seg.b);
      if (!a || !b) continue;
      items.push({
        id: seg.id,
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        style: seg.style || "solid",
        role: seg.role || "",
        color: seg.color || "",
        seg,
      });
    }
    const n = items.length;
    const parent = items.map((_, i) => i);
    const find = (i) => {
      while (parent[i] !== i) {
        parent[i] = parent[parent[i]];
        i = parent[i];
      }
      return i;
    };
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = items[i];
        const b = items[j];
        if (a.style !== b.style || a.role !== b.role || a.color !== b.color) continue;
        if (collinearSegOverlap(a, b, 0.5)) {
          const ra = find(i);
          const rb = find(j);
          if (ra !== rb) parent[rb] = ra;
        }
      }
    }
    const clusters = new Map();
    for (let i = 0; i < n; i++) {
      const root = find(i);
      if (!clusters.has(root)) clusters.set(root, []);
      clusters.get(root).push(items[i]);
    }
    const drawn = new Set();
    for (let i = 0; i < n; i++) {
      const root = find(i);
      if (drawn.has(root)) continue;
      drawn.add(root);
      const group = clusters.get(root);
      let x1 = group[0].x1;
      let y1 = group[0].y1;
      let x2 = group[0].x2;
      let y2 = group[0].y2;
      let keeper = group[0];
      if (group.length > 1) {
        let axis = group[0];
        const lenOf = (s) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
        for (const s of group) if (lenOf(s) > lenOf(axis)) axis = s;
        keeper = axis;
        const dx = axis.x2 - axis.x1;
        const dy = axis.y2 - axis.y1;
        const len = lenOf(axis) || 1;
        const ux = dx / len;
        const uy = dy / len;
        let minT = Infinity;
        let maxT = -Infinity;
        let minP = null;
        let maxP = null;
        for (const s of group) {
          for (const p of [
            { x: s.x1, y: s.y1 },
            { x: s.x2, y: s.y2 },
          ]) {
            const t = (p.x - axis.x1) * ux + (p.y - axis.y1) * uy;
            if (t < minT) {
              minT = t;
              minP = p;
            }
            if (t > maxT) {
              maxT = t;
              maxP = p;
            }
          }
        }
        x1 = minP.x;
        y1 = minP.y;
        x2 = maxP.x;
        y2 = maxP.y;
      }
      const highlighted = group.some((s) => isSelected("segment", s.seg.id));
      drawWorldSegment(keeper.seg, x1, y1, x2, y2, highlighted);
    }
  }

  function pointSkipsMarker(p) {
    return !!(p && (p.showDot === false || p.marker === "none"));
  }

  function drawPoint(p, highlight) {
    if (p.hidden === true || pointSkipsMarker(p) || !solutionShown(p)) return;
    const s = worldToScreen(p.x, p.y);
    const ink = inkFor(p, highlight);
    if (p.marker === "x" || p.marker === "foot") {
      const r = 5 * Math.min(view.scale, 1.5);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(s.x - r, s.y - r);
      ctx.lineTo(s.x + r, s.y + r);
      ctx.moveTo(s.x + r, s.y - r);
      ctx.lineTo(s.x - r, s.y + r);
      ctx.stroke();
      return;
    }
    const r = POINT_R * Math.min(view.scale, 1.6);
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.setLineDash([]);
    ctx.fill();
  }

  function labelScreenSize(lab) {
    const base = clampLabelSize(lab.size || labelFontSize);
    return base * Math.min(Math.max(view.scale, 0.7), 1.5);
  }

  // Keep in sync with src/diagram/math-text.mjs (app.js is not a module).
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
    ["\\varphi", "ϕ"],
    ["\\phi", "φ"],
    ["\\omega", "ω"],
    ["\\Omega", "Ω"],
    ["\\lambda", "λ"],
    ["\\mu", "μ"],
    ["\\sigma", "σ"],
    ["\\Sigma", "Σ"],
    ["\\pm", "±"],
    ["\\le", "≤"],
    ["\\ge", "≥"],
    ["\\ne", "≠"],
  ];
  const LATEX_FUNCS = ["\\tan", "\\sin", "\\cos", "\\log", "\\ln"];

  function mathTextHasScript(text) {
    const s = text == null ? "" : String(text);
    let dollars = 0;
    for (const ch of s) if (ch === "$") dollars += 1;
    if (dollars >= 2) return true;
    return s.includes("_") || s.includes("^") || s.includes("√") || s.includes("\\");
  }

  function estimateCharWidth(ch, fontSize, bold = false) {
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

  function estimateRunWidth(text, fontSize, bold = false) {
    let w = 0;
    for (const ch of String(text || "")) w += estimateCharWidth(ch, fontSize, bold);
    return w;
  }

  function mathShiftOf(dyEm) {
    if (dyEm < -1e-9) return "sup";
    if (dyEm > 1e-9) return "sub";
    return null;
  }

  function mathMakeRun(text, scale, dyEm, italic) {
    const em = Number(dyEm) || 0;
    return { text: String(text), italic: !!italic, shift: mathShiftOf(em), scale, dyEm: em };
  }

  function mathCanMerge(a, b) {
    if (!a || !b || !b.text) return false;
    if (a.isRadicalSign || b.isRadicalSign) return false;
    if (a.italic !== b.italic || a.shift !== b.shift) return false;
    if (a.scale !== b.scale || a.dyEm !== b.dyEm) return false;
    if (a.radicandOf !== b.radicandOf) return false;
    if (!!a.fromOutside !== !!b.fromOutside) return false;
    return true;
  }

  function mathPushRun(runs, run) {
    if (!run || (!run.text && !run.isRadicalSign)) return;
    const prev = runs[runs.length - 1];
    if (mathCanMerge(prev, run)) {
      prev.text += run.text;
      return;
    }
    runs.push(run);
  }

  function mathStampRadicand(run, id) {
    if (run.radicandOf == null) run.radicandOf = id;
    else if (run.radicandOf !== id) {
      if (!run.radicandIds) run.radicandIds = [run.radicandOf];
      if (!run.radicandIds.includes(id)) run.radicandIds.push(id);
    }
  }

  function mathReadDelimited(s, i, open, close) {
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

  function expandLatexMath(s) {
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

  function mathTakeScript(s, i, scale, dyEm, nextId) {
    const kind = s[i];
    i += 1;
    let inner = "";
    if (s[i] === "{") {
      const g = mathReadDelimited(s, i, "{", "}");
      inner = g.inner;
      i = g.next;
    } else if (i < s.length) {
      inner = s[i];
      i += 1;
    }
    const runs = [];
    const childId = mathTokenizeInto(runs, inner, scale * 0.72, dyEm + (kind === "^" ? -0.42 : 0.32), nextId);
    return { runs, next: i, nextId: childId };
  }

  function mathTokenizeInto(runs, s, scale, dyEm, nextId) {
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === "_" || ch === "^") {
        const taken = mathTakeScript(s, i, scale, dyEm, nextId);
        for (const r of taken.runs) mathPushRun(runs, r);
        nextId = taken.nextId;
        i = taken.next;
        continue;
      }
      if (ch === "√") {
        const id = nextId++;
        mathPushRun(runs, {
          ...mathMakeRun("", scale, dyEm, false),
          isRadicalSign: true,
          radicalId: id,
        });
        i += 1;
        while (s[i] === " ") i += 1;
        if (s[i] === "{") {
          const g = mathReadDelimited(s, i, "{", "}");
          const inner = [];
          nextId = mathTokenizeInto(inner, g.inner, scale, dyEm, nextId);
          for (const r of inner) {
            mathStampRadicand(r, id);
            mathPushRun(runs, r);
          }
          i = g.next;
          continue;
        }
        if (s[i] === "(") {
          const g = mathReadDelimited(s, i, "(", ")");
          const open = mathMakeRun("(", scale, dyEm, false);
          mathStampRadicand(open, id);
          mathPushRun(runs, open);
          const inner = [];
          nextId = mathTokenizeInto(inner, g.inner, scale, dyEm, nextId);
          for (const r of inner) {
            mathStampRadicand(r, id);
            mathPushRun(runs, r);
          }
          if (g.closed) {
            const close = mathMakeRun(")", scale, dyEm, false);
            mathStampRadicand(close, id);
            mathPushRun(runs, close);
          }
          i = g.next;
          continue;
        }
        if (s[i] && /[0-9]/.test(s[i])) {
          let j = i + 1;
          while (j < s.length && /[0-9]/.test(s[j])) j += 1;
          const r = mathMakeRun(s.slice(i, j), scale, dyEm, false);
          mathStampRadicand(r, id);
          mathPushRun(runs, r);
          i = j;
          continue;
        }
        if (s[i] && /[A-Za-z]/.test(s[i])) {
          const r = mathMakeRun(s[i], scale, dyEm, true);
          mathStampRadicand(r, id);
          mathPushRun(runs, r);
          i += 1;
          while (s[i] === "_" || s[i] === "^") {
            const taken = mathTakeScript(s, i, scale, dyEm, nextId);
            for (const sr of taken.runs) {
              mathStampRadicand(sr, id);
              mathPushRun(runs, sr);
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
        mathPushRun(runs, mathMakeRun(word, scale, dyEm, word.length === 1));
        i = j;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < s.length && /[0-9]/.test(s[j])) j += 1;
        mathPushRun(runs, mathMakeRun(s.slice(i, j), scale, dyEm, false));
        i = j;
        continue;
      }
      mathPushRun(runs, mathMakeRun(ch, scale, dyEm, false));
      i += 1;
    }
    return nextId;
  }

  function mathSplitSegments(s) {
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

  function parseMathRuns(text) {
    const s = text == null ? "" : String(text);
    const parts = mathSplitSegments(s);
    if (!parts) return null;
    const runs = [];
    let nextId = 1;
    for (const part of parts) {
      if (!part.text) continue;
      if (!part.inMath) {
        const plain = mathMakeRun(part.text, 1, 0, false);
        plain.fromOutside = true;
        mathPushRun(runs, plain);
        continue;
      }
      nextId = mathTokenizeInto(runs, expandLatexMath(part.text), 1, 0, nextId);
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
      const bits = [`x="${r.x.toFixed(2)}"`, `y="${(anchorY + (r.dy || 0)).toFixed(2)}"`];
      const scale = Number(r.scale) > 0 ? Number(r.scale) : 1;
      if (Math.abs(scale - 1) > 0.001) bits.push(`font-size="${(fs * scale).toFixed(2)}"`);
      bits.push(`font-style="${r.italic ? "italic" : "normal"}"`);
      out += `<tspan ${bits.join(" ")}>${escapeXml(r.text)}</tspan>`;
    }
    return out;
  }

  function mathIsRadicand(run, id) {
    return run.radicandOf === id || (run.radicandIds && run.radicandIds.includes(id));
  }

  let mathMeasureCanvas = null;

  function mathMeasureWidth(text, fontSize, bold, italic, ctx) {
    const fs = Number(fontSize) || 0;
    let source = ctx && typeof ctx.measureText === "function" ? ctx : null;
    if (!source && typeof document !== "undefined") {
      if (!mathMeasureCanvas) mathMeasureCanvas = document.createElement("canvas");
      source = mathMeasureCanvas.getContext("2d");
    }
    if (source) {
      const weight = bold ? "bold " : "";
      const ital = italic ? "italic " : "";
      source.font = `${weight}${ital}${fs}px "STIX Two Text", "Times New Roman", serif`;
      return source.measureText(String(text || "")).width;
    }
    return estimateRunWidth(text, fs, !!bold);
  }

  function mathTextMiddleY(anchorY, fontPx, baseline) {
    const ay = Number(anchorY) || 0;
    const fs = Number(fontPx) || 0;
    if (baseline === "top") return ay + fs * 0.5;
    if (baseline === "hanging") return ay + fs * 0.4;
    if (baseline === "bottom" || baseline === "auto" || baseline === "alphabetic") return ay - fs * 0.35;
    return ay;
  }

  function mathRadicalPath(sign, body, fontPx, middleY) {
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
      baseCy,
    };
  }

  function layoutMathRuns(runs, anchorX, anchorY, fontPx, anchor, baseline, bold, ctx) {
    const fs = Number(fontPx) || 0;
    const ax = Number(anchorX) || 0;
    const ay = Number(anchorY) || 0;
    for (const run of runs) {
      const scale = Number(run.scale) > 0 ? Number(run.scale) : 1;
      if (run.isRadicalSign) run.width = fs * scale * 0.56;
      else run.width = mathMeasureWidth(run.text, fs * scale, !!bold, !!run.italic, ctx);
      run.dy = (Number(run.dyEm) || 0) * fs;
    }
    const total = runs.reduce((sum, run) => sum + run.width, 0);
    const mode = anchor === "end" || anchor === "right" ? "end" : anchor === "start" || anchor === "left" ? "start" : "middle";
    let cursor = ax;
    if (mode === "end") cursor = ax - total;
    else if (mode === "middle") cursor = ax - total / 2;
    for (const run of runs) {
      run.x = cursor;
      cursor += run.width;
    }
    const middleY = mathTextMiddleY(ay, fs, baseline);
    const paths = [];
    const ids = [];
    for (const run of runs) {
      if (run.isRadicalSign && !ids.includes(run.radicalId)) ids.push(run.radicalId);
    }
    for (const id of ids) {
      const sign = runs.find((r) => r.isRadicalSign && r.radicalId === id);
      const body = runs.filter((r) => mathIsRadicand(r, id));
      if (!sign || !body.length) continue;
      paths.push(mathRadicalPath(sign, body, fs, middleY));
    }
    return { total, paths };
  }

  function svgMathTextTag(text, x, y, fontPx, extraAttrs, anchor, baseline, italicIfPlain) {
    const runs = parseMathRuns(text);
    const style = runs ? "normal" : italicIfPlain ? "italic" : "normal";
    const xx = Number(x);
    const yy = Number(y);
    const fs = Number(fontPx) || 0;
    const raw = String(extraAttrs || "");
    const bold = /font-weight="bold"/.test(raw);
    let useAnchor = anchor;
    let inner = runs ? svgMathRuns(runs) : escapeXml(text == null ? "" : String(text));
    let paths = [];
    let space = "";
    if (runs) {
      const placed = runs.map((r) => ({ ...r }));
      const laid = layoutMathRuns(placed, xx, yy, fs, anchor, baseline, bold);
      paths = laid.paths;
      if (paths.length) {
        inner = svgLockedRuns(placed, yy, fs);
        useAnchor = "start";
        space = ' xml:space="preserve"';
      }
    }
    const fontSizeAttr = typeof fontPx === "string" && fontPx ? fontPx : fs.toFixed(2);
    const common =
      `x="${xx.toFixed(2)}" y="${yy.toFixed(2)}" font-family="STIX Two Text, Times New Roman, serif" font-style="${style}" font-size="${fontSizeAttr}"${space} text-anchor="${useAnchor}" dominant-baseline="${baseline}"`;
    if (!runs) {
      const extra = extraAttrs ? String(extraAttrs).trim() + " " : "";
      return `<text ${common} ${extra}>${inner}</text>\n`.replace("  ", " ");
    }
    const sw = (raw.match(/stroke-width="([^"]+)"/) || [])[1] || "3.5";
    const fill = (raw.match(/\bfill="([^"]+)"/) || [])[1] || "#111";
    const stroke = (raw.match(/\bstroke="([^"]+)"/) || [])[1] || "#ffffff";
    const rest = raw
      .replace(/\s*\bfill="[^"]*"/g, "")
      .replace(/\s*\bstroke="[^"]*"/g, "")
      .replace(/\s*stroke-width="[^"]*"/g, "")
      .replace(/\s*paint-order="[^"]*"/g, "")
      .trim();
    const tail = rest ? " " + rest : "";
    const radical = (color, widthOf, join, cap) => {
      const extra = join === "miter" ? ' stroke-miterlimit="4"' : "";
      return paths
        .map((p) => {
          const d = p.pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`).join(" ");
          return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${Number(widthOf(p)).toFixed(2)}" stroke-linejoin="${join}" stroke-linecap="${cap}"${extra} />\n`;
        })
        .join("");
    };
    let out = `<text ${common}${tail} fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round">${inner}</text>\n`;
    out += radical(stroke, () => Number(sw), "round", "round");
    out += `<text ${common}${tail} fill="${fill}" stroke="none">${inner}</text>\n`;
    out += radical(fill, (p) => p.strokeWidth, "miter", "butt");
    return out;
  }

  function strokeRadicalPath(c, path, color, width, join, cap) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = join;
    c.lineCap = cap;
    if (join === "miter") c.miterLimit = 4;
    c.moveTo(path.pts[0].x, path.pts[0].y);
    for (let i = 1; i < path.pts.length; i++) c.lineTo(path.pts[i].x, path.pts[i].y);
    c.stroke();
  }

  function paintMathRuns(c, runs, x, y, fontPx, fill, withHalo, align, baseline, bold) {
    if (!runs || !runs.length) return;
    const placed = runs.map((r) => ({ ...r }));
    const laid = layoutMathRuns(placed, x, y, fontPx, align, baseline, !!bold, c);
    const middleY = mathTextMiddleY(y, fontPx, baseline);
    const glyphs = placed.filter((r) => r.text && !r.isRadicalSign);
    const setFont = (r) => {
      const size = fontPx * (Number(r.scale) > 0 ? Number(r.scale) : 1);
      const ital = r.italic ? "italic " : "";
      const weight = bold ? "bold " : "";
      c.font = `${weight}${ital}${size}px "STIX Two Text", "Times New Roman", serif`;
      c.textAlign = "left";
      c.textBaseline = "middle";
    };
    const haloW = Math.max(3.5, fontPx * 0.28);
    if (withHalo) {
      c.lineJoin = "round";
      c.strokeStyle = edHalo();
      for (const r of glyphs) {
        setFont(r);
        c.lineWidth = Math.max(3.5, fontPx * (Number(r.scale) > 0 ? Number(r.scale) : 1) * 0.28);
        c.strokeText(r.text, r.x, middleY + (r.dy || 0));
      }
      for (const p of laid.paths) strokeRadicalPath(c, p, edHalo(), haloW, "round", "round");
    }
    c.fillStyle = fill;
    for (const r of glyphs) {
      setFont(r);
      c.fillText(r.text, r.x, middleY + (r.dy || 0));
    }
    for (const p of laid.paths) strokeRadicalPath(c, p, fill, p.strokeWidth, "miter", "butt");
  }

  /**
   * Plain strings keep the historical single fillText (italic or not).
   * Strings with _ or ^ are drawn as upright functions + italic variables + scripts.
   */
  function paintMathOrPlain(c, text, x, y, fontPx, fill, withHalo, align, baseline, bold, italicIfPlain) {
    const runs = parseMathRuns(text);
    if (!runs) {
      const weight = bold ? "bold " : "";
      const ital = italicIfPlain ? "italic " : "";
      c.font = `${weight}${ital}${fontPx}px "STIX Two Text", "Times New Roman", serif`;
      c.textAlign = align || "center";
      c.textBaseline = baseline || "middle";
      const t = text == null ? "" : String(text);
      if (withHalo) {
        c.lineJoin = "round";
        c.strokeStyle = edHalo();
        c.lineWidth = Math.max(3.5, fontPx * 0.28);
        c.strokeText(t, x, y);
      }
      c.fillStyle = fill;
      c.fillText(t, x, y);
      return;
    }
    paintMathRuns(c, runs, x, y, fontPx, fill, withHalo, align || "center", baseline || "middle", !!bold);
  }

  function paintLabelText(c, text, x, y, fontPx, fill, withHalo, angleRad, align) {
    const textAlign = align === "right" || align === "end" ? "right" : align === "left" || align === "start" ? "left" : "center";
    c.save();
    c.translate(x, y);
    if (angleRad) c.rotate(angleRad);
    if (!mathTextHasScript(text)) {
      c.font = `italic ${fontPx}px "STIX Two Text", "Times New Roman", serif`;
      c.textBaseline = "middle";
      c.textAlign = textAlign;
      if (withHalo) {
        c.lineJoin = "round";
        c.strokeStyle = edHalo();
        c.lineWidth = Math.max(3.5, fontPx * 0.28);
        c.strokeText(text, 0, 0);
      }
      c.fillStyle = fill;
      c.fillText(text, 0, 0);
    } else {
      paintMathRuns(c, parseMathRuns(text), 0, 0, fontPx, fill, withHalo, textAlign, "middle", false);
    }
    c.restore();
  }

  /** Free-floating caption: align + optional bold; white halo like labels. */
  function paintFloatingText(c, tx, x, y, fontPx, fill, withHalo) {
    c.save();
    c.translate(x, y);
    const deg = Number(tx && tx.rotate);
    // Same rotated frame for the plain fillText branch and the math-run branch.
    if (Number.isFinite(deg) && deg !== 0) c.rotate((deg * Math.PI) / 180);
    const weight = tx.bold ? "bold " : "";
    c.font = `${weight}${fontPx}px "STIX Two Text", "Times New Roman", serif`;
    c.textBaseline = "middle";
    let align = String(tx.align || "center").toLowerCase();
    if (align !== "left" && align !== "right") align = "center";
    c.textAlign = align;
    const text = tx.text != null ? String(tx.text) : "";
    if (!mathTextHasScript(text)) {
      if (withHalo) {
        c.lineJoin = "round";
        c.strokeStyle = edHalo();
        c.lineWidth = Math.max(3.5, fontPx * 0.28);
        c.strokeText(text, 0, 0);
      }
      c.fillStyle = fill;
      c.fillText(text, 0, 0);
    } else {
      paintMathRuns(c, parseMathRuns(text), 0, 0, fontPx, fill, withHalo, align, "middle", !!tx.bold);
    }
    c.restore();
  }

  function drawText(tx, highlight) {
    if (!tx || !solutionShown(tx)) return;
    const s = worldToScreen(tx.x, tx.y);
    const fontPx = labelScreenSize(tx);
    paintFloatingText(ctx, tx, s.x, s.y, fontPx, inkFor(tx, highlight), true);
  }

  /** Keep length text readable (not upside-down) while parallel to the edge. */
  function readableEdgeAngle(dx, dy) {
    let ang = Math.atan2(dy, dx);
    if (ang > Math.PI / 2 || ang <= -Math.PI / 2) ang += Math.PI;
    return ang;
  }

  /**
   * Midpoint + normal offset + readable tilt for a length annotation.
   * `toS` maps world → draw/export screen pixels; `offPx` is offset in those pixels.
   */
  function lengthLabelPlacement(seg, side, toS, offPx) {
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return null;
    const s = side === -1 ? -1 : 1;
    const sa = toS(a.x, a.y);
    const sb = toS(b.x, b.y);
    const mx = (sa.x + sb.x) / 2;
    const my = (sa.y + sb.y) / 2;
    let dx = sb.x - sa.x,
      dy = sb.y - sa.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = -dy * s,
      ny = dx * s;
    return {
      x: mx + nx * offPx,
      y: my + ny * offPx,
      angle: readableEdgeAngle(dx, dy),
      dx,
      dy,
      nx,
      ny,
    };
  }

  function drawLabel(lab, highlight) {
    if (!solutionShown(lab)) return;
    const p = pointById(lab.pointId);
    if (!p) return;
    const s = worldToScreen(p.x + lab.ox, p.y + lab.oy);
    const align = lab.anchor === "end" ? "right" : lab.anchor === "start" ? "left" : "center";
    paintLabelText(ctx, lab.text, s.x, s.y, labelScreenSize(lab), inkFor(lab, highlight), true, 0, align);
  }

  function rightAngleIs3d(ra) {
    return !!(ra && (ra.mode === "3d" || ra.skew === true));
  }

  /** World-space parallelogram corners for a 3D right-angle mark. */
  function rightAngleWorldCorners(v, a1, a2, size) {
    let u1x = a1.x - v.x;
    let u1y = a1.y - v.y;
    let u2x = a2.x - v.x;
    let u2y = a2.y - v.y;
    const n1 = Math.hypot(u1x, u1y) || 1;
    const n2 = Math.hypot(u2x, u2y) || 1;
    u1x /= n1;
    u1y /= n1;
    u2x /= n2;
    u2y /= n2;
    const s = size;
    return [
      { x: v.x + u1x * s, y: v.y + u1y * s },
      { x: v.x + u1x * s + u2x * s, y: v.y + u1y * s + u2y * s },
      { x: v.x + u2x * s, y: v.y + u2y * s },
    ];
  }

  function drawRightAngle(ra, highlight) {
    if (!solutionShown(ra)) return;
    const v = pointById(ra.vertex);
    const a1 = pointById(ra.arm1);
    const a2 = pointById(ra.arm2);
    if (!v || !a1 || !a2) return;
    let p1;
    let p2;
    let p3;
    if (rightAngleIs3d(ra)) {
      const size = ra.size || rightAngleSize || DEFAULT_RA_SIZE;
      const corners = rightAngleWorldCorners(v, a1, a2, size);
      p1 = worldToScreen(corners[0].x, corners[0].y);
      p2 = worldToScreen(corners[1].x, corners[1].y);
      p3 = worldToScreen(corners[2].x, corners[2].y);
    } else {
      const sv = worldToScreen(v.x, v.y);
      const s1 = worldToScreen(a1.x, a1.y);
      const s2 = worldToScreen(a2.x, a2.y);
      let ux = s1.x - sv.x,
        uy = s1.y - sv.y;
      let vx = s2.x - sv.x,
        vy = s2.y - sv.y;
      const lu = Math.hypot(ux, uy) || 1;
      const lv = Math.hypot(vx, vy) || 1;
      ux /= lu;
      uy /= lu;
      vx /= lv;
      vy /= lv;
      const size = (ra.size || rightAngleSize || DEFAULT_RA_SIZE) * Math.min(Math.max(view.scale, 0.6), 1.4);
      p1 = { x: sv.x + ux * size, y: sv.y + uy * size };
      p2 = { x: sv.x + ux * size + vx * size, y: sv.y + uy * size + vy * size };
      p3 = { x: sv.x + vx * size, y: sv.y + vy * size };
    }
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.strokeStyle = inkFor(ra, highlight);
    ctx.lineWidth = LINE_WIDTH * 0.9;
    ctx.setLineDash([]);
    ctx.stroke();
  }

  /** Circular arc spanning the smaller angle between two arms (exam style). */
  function drawAngleArc(arc, highlight) {
    if (!solutionShown(arc)) return;
    const g = angleArcWorld(arc);
    if (!g) return;
    const sv = worldToScreen(g.v.x, g.v.y);
    const baseR = g.effectiveR * view.scale;
    const count = (arc.group || 0) === 0 ? 1 : 2;
    ctx.strokeStyle = inkFor(arc, highlight);
    ctx.lineWidth = LINE_WIDTH * ANGLE_ARC_LW;
    ctx.lineCap = "round";
    ctx.setLineDash([]);
    for (let i = 0; i < count; i++) {
      const r = baseR + i * 5 * view.scale;
      ctx.beginPath();
      ctx.arc(sv.x, sv.y, r, g.ang1, g.ang1 + g.delta, g.delta < 0);
      ctx.stroke();
    }
    if (g.hasText) {
      const pos = angleArcLabelScreenPos(arc);
      if (pos) {
        const fontPx = clampLabelSize(labelFontSize) * Math.min(Math.max(view.scale, 0.7), 1.5);
        paintLabelText(ctx, (arc.text || "").trim(), pos.x, pos.y, fontPx, inkFor(arc, highlight), true);
      }
    }
  }

  /**
   * Frame for marks on a segment.
   * @param {number} [tAlong=0.5] position along segment 0..1
   * @param {string} [atPointId] override world position (ratio ticks)
   */
  /**
   * Screen-space frame at a point along a segment.
   * dx,dy = unit tangent (segment direction); nx,ny = unit normal (perpendicular).
   * Built from world endpoints so marks stay aligned on diagonals under pan/zoom.
   */
  function segmentScreenFrame(seg, atPointId, tAlong) {
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return null;
    let mx;
    let my;
    if (atPointId) {
      const p = pointById(atPointId);
      if (p) {
        mx = p.x;
        my = p.y;
      }
    }
    if (mx == null) {
      const t = tAlong != null ? tAlong : 0.5;
      mx = a.x + (b.x - a.x) * t;
      my = a.y + (b.y - a.y) * t;
    }
    // Unit direction from world space, then mapped through view (uniform scale → same angle)
    let wdx = b.x - a.x,
      wdy = b.y - a.y;
    const wlen = Math.hypot(wdx, wdy) || 1;
    wdx /= wlen;
    wdy /= wlen;
    const sm = worldToScreen(mx, my);
    const sDir = worldToScreen(mx + wdx, my + wdy);
    let dx = sDir.x - sm.x,
      dy = sDir.y - sm.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    return {
      sm,
      dx,
      dy,
      nx: -dy,
      ny: dx,
      scale: Math.min(Math.max(view.scale, 0.6), 1.4),
    };
  }

  /**
   * Mark basis in the SAME draw space as the segment stroke.
   * `project` maps world → draw (worldToScreen on canvas, toS on export).
   * d = unit tangent in draw space; n = (-d.y, d.x). Uniform scale ⇒ angles preserved.
   */
  function segmentDrawBasis(seg, tAlong, project) {
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return null;
    const t = tAlong != null ? tAlong : 0.5;
    const wx = a.x + (b.x - a.x) * t;
    const wy = a.y + (b.y - a.y) * t;
    const p = project(wx, wy);
    let wdx = b.x - a.x,
      wdy = b.y - a.y;
    const wlen = Math.hypot(wdx, wdy) || 1;
    wdx /= wlen;
    wdy /= wlen;
    // One world-unit along the segment → draw-space direction (handles view.scale)
    const q = project(wx + wdx, wy + wdy);
    let dx = q.x - p.x,
      dy = q.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    return {
      px: p.x,
      py: p.y,
      dx,
      dy,
      nx: -dy,
      ny: dx,
      angle: Math.atan2(dy, dx),
    };
  }

  /** @deprecated alias — older call sites / mental model name */
  function segmentWorldBasis(seg, tAlong) {
    return segmentDrawBasis(seg, tAlong, worldToScreen);
  }

  /**
   * Equal-tick strokes in DRAW space: each tick is p ± n*(len/2) (⊥ segment).
   * Lengths/gaps are already in draw pixels (not world).
   */
  function equalMarkDrawStrokes(basis, group, side, halfLen, gap) {
    const count = (group || 0) === 0 ? 1 : 2;
    const start = count === 1 ? 0 : -gap / 2;
    const sideBias = side === -1 ? -gap * 0.25 : 0;
    const strokes = [];
    for (let i = 0; i < count; i++) {
      const along = start + i * gap;
      const cx = basis.px + basis.dx * along + basis.nx * sideBias;
      const cy = basis.py + basis.dy * along + basis.ny * sideBias;
      strokes.push({
        x1: cx - basis.nx * halfLen,
        y1: cy - basis.ny * halfLen,
        x2: cx + basis.nx * halfLen,
        y2: cy + basis.ny * halfLen,
      });
    }
    return strokes;
  }

  /**
   * Textbook parallel marks (圖2): open V / ">" chevrons centered ON the segment.
   * Local +x = segment tangent d, +y = normal n.
   * - Tip points along ±d (side flip reverses tip direction)
   * - Single = one chevron; double = two nested along d (like ">>"), NOT side-by-side on n
   * - Arms symmetric about the segment axis; no normal offset
   */
  function parallelMarkDrawChevrons(basis, group, side, size, gap) {
    const count = (group || 0) === 0 ? 1 : 2;
    // Flip tip direction along the segment (not a lateral offset)
    const dir = side === -1 ? -1 : 1;
    const dx = basis.dx * dir;
    const dy = basis.dy * dir;
    const nx = basis.nx;
    const ny = basis.ny;
    // Open ">" : tip forward, wings back — classic exam // mark
    const tipX = size * 0.52;
    const backX = -size * 0.42;
    const wingY = size * 0.58;
    const chevrons = [];
    for (let i = 0; i < count; i++) {
      // Space along tangent: … -gap/2, +gap/2 …  →  ">>"
      const along = count === 1 ? 0 : (i - (count - 1) / 2) * gap;
      const ox = basis.px + dx * along;
      const oy = basis.py + dy * along;
      const local = [
        { lx: backX, ly: wingY },
        { lx: tipX, ly: 0 },
        { lx: backX, ly: -wingY },
      ];
      chevrons.push(
        local.map(({ lx, ly }) => ({
          x: ox + dx * lx + nx * ly,
          y: oy + dy * lx + ny * ly,
        }))
      );
    }
    return chevrons;
  }

  /** Keep mark pixel size readable under zoom (draw-space unit). */
  function markScreenUnit() {
    return Math.min(Math.max(view.scale, 0.6), 1.4);
  }

  // Back-compat names used by any leftover references
  const equalMarkWorldStrokes = equalMarkDrawStrokes;
  const parallelMarkWorldChevrons = parallelMarkDrawChevrons;

  /** Layout slots along a segment so equal / parallel don't stack on midpoint. */
  function markTAlong(kind, segmentId, group) {
    const hasEqual = equalMarks.some((m) => m.segmentId === segmentId);
    const hasParallel = parallelMarks.some((m) => m.segmentId === segmentId);
    // Keep t=0.5 clear for midpoint point/label
    let t = kind === "equal" ? 0.35 : kind === "parallel" ? 0.65 : 0.5;
    if (kind === "equal" && !hasParallel) t = 0.38;
    if (kind === "parallel" && !hasEqual) t = 0.62;
    if (kind === "equal" && hasParallel) t = 0.32;
    if (kind === "parallel" && hasEqual) t = 0.68;
    // Double-mark groups: nudge further from midpoint
    if ((group || 0) === 1) {
      if (kind === "equal") t -= 0.05;
      if (kind === "parallel") t += 0.05;
    }
    if (kind === "ratio") {
      if (hasEqual && hasParallel) t = 0.5;
      else if (hasEqual) t = 0.55;
      else if (hasParallel) t = 0.45;
      else t = 0.5;
    }
    return Math.max(0.18, Math.min(0.82, t));
  }

  function currentMarkGroupForTool() {
    if (selected) {
      if (selected.type === "parallelMark") {
        const m = parallelMarks.find((x) => x.id === selected.id);
        if (m) return m.group ? 1 : 0;
      }
      if (selected.type === "equalMark") {
        const m = equalMarks.find((x) => x.id === selected.id);
        if (m) return m.group ? 1 : 0;
      }
      if (selected.type === "angleArc") {
        const a = angleArcs.find((x) => x.id === selected.id);
        if (a) return a.group ? 1 : 0;
      }
    }
    if (tool === "parallel") return activeParallelGroup;
    if (tool === "equal") return activeEqualGroup;
    if (tool === "angleArc") return activeArcGroup;
    return activeParallelGroup;
  }

  function setActiveMarkGroup(group) {
    const g = group ? 1 : 0;
    if (tool === "parallel") activeParallelGroup = g;
    else if (tool === "equal") activeEqualGroup = g;
    else if (tool === "angleArc") activeArcGroup = g;
    else {
      activeParallelGroup = g;
      activeEqualGroup = g;
    }
    const markSels = selection.filter(
      (s) =>
        s.type === "parallelMark" ||
        s.type === "equalMark" ||
        s.type === "angleArc"
    );
    if (markSels.length) {
      let changed = false;
      for (const sel of markSels) {
        if (sel.type === "parallelMark") {
          const m = parallelMarks.find((x) => x.id === sel.id);
          if (m && m.group !== g) {
            if (!changed) {
              pushHistory();
              changed = true;
            }
            m.group = g;
            activeParallelGroup = g;
          }
        } else if (sel.type === "equalMark") {
          const m = equalMarks.find((x) => x.id === sel.id);
          if (m && m.group !== g) {
            if (!changed) {
              pushHistory();
              changed = true;
            }
            m.group = g;
            activeEqualGroup = g;
          }
        } else if (sel.type === "angleArc") {
          const a = angleArcs.find((x) => x.id === sel.id);
          if (a && (a.group ? 1 : 0) !== g) {
            if (!changed) {
              pushHistory();
              changed = true;
            }
            a.group = g;
            activeArcGroup = g;
          }
        }
      }
      if (changed) draw();
    }
    syncMarkGroupUI();
    updateStatus();
  }

  function syncMarkGroupUI() {
    const g = currentMarkGroupForTool();
    document.querySelectorAll("[data-mark-group]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.markGroup) === g);
    });
    syncContextualFloats();
  }

  function drawMidTick(mt) {
    if (!solutionShown(mt)) return;
    // Ratio division ticks only (midpoint tool has no tick)
    const seg = segmentById(mt.segmentId);
    if (!seg) return;
    const tAlong = mt.pointId ? null : markTAlong("ratio", mt.segmentId, 0);
    const f = segmentScreenFrame(seg, mt.pointId, tAlong == null ? undefined : tAlong);
    if (!f) return;
    const tick = MID_TICK * 1.15 * f.scale;
    ctx.beginPath();
    ctx.moveTo(f.sm.x - f.nx * tick, f.sm.y - f.ny * tick);
    ctx.lineTo(f.sm.x + f.nx * tick, f.sm.y + f.ny * tick);
    ctx.strokeStyle = inkFor(mt, false);
    ctx.lineWidth = LINE_WIDTH * 1.15;
    ctx.setLineDash([]);
    ctx.stroke();
  }

  /** Parallel chevron(s) — axis along segment in draw space. */
  function drawParallelMark(mark, highlight) {
    if (!solutionShown(mark)) return;
    const seg = segmentById(mark.segmentId);
    if (!seg) return;
    const tAlong = markTAlong("parallel", mark.segmentId, mark.group);
    const basis = segmentDrawBasis(seg, tAlong, worldToScreen);
    if (!basis) return;
    const unit = markScreenUnit();
    // size = chevron arm scale; gap = spacing along segment for ">>"
    const size = 11 * unit;
    const gap = 9 * unit;
    const chevrons = parallelMarkDrawChevrons(
      basis,
      mark.group,
      mark.side === -1 ? -1 : 1,
      size,
      gap
    );
    ctx.strokeStyle = inkFor(mark, highlight);
    ctx.lineWidth = LINE_WIDTH * 1.55;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash([]);
    for (const pts of chevrons) {
      // Open V: wing → tip → wing (stroke only, never filled)
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.stroke();
    }
  }

  /** Congruent length ticks — ⊥ segment in draw space: p ± n*(len/2). */
  function drawEqualMark(mark, highlight) {
    if (!solutionShown(mark)) return;
    const seg = segmentById(mark.segmentId);
    if (!seg) return;
    const tAlong = markTAlong("equal", mark.segmentId, mark.group);
    const basis = segmentDrawBasis(seg, tAlong, worldToScreen);
    if (!basis) return;
    const unit = markScreenUnit();
    const halfLen = MID_TICK * 2.35 * unit; // slightly longer so ⊥ reads on steep diagonals
    const gap = 7 * unit;
    const strokes = equalMarkDrawStrokes(
      basis,
      mark.group,
      mark.side === -1 ? -1 : 1,
      halfLen,
      gap
    );
    ctx.strokeStyle = inkFor(mark, highlight);
    ctx.lineWidth = LINE_WIDTH * 1.55;
    ctx.lineCap = "round";
    ctx.setLineDash([]);
    for (const s of strokes) {
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
  }

  function addOrToggleSegMark(listName, segmentId, group) {
    const list = listName === "parallel" ? parallelMarks : equalMarks;
    const existing = list.find((m) => m.segmentId === segmentId);
    pushHistory();
    if (existing) {
      if (existing.group === group) {
        // toggle off
        if (listName === "parallel") {
          parallelMarks = parallelMarks.filter((m) => m.id !== existing.id);
        } else {
          equalMarks = equalMarks.filter((m) => m.id !== existing.id);
        }
      } else {
        existing.group = group;
      }
    } else {
      const mark = { id: uid(), segmentId, group, side: 1 };
      if (listName === "parallel") parallelMarks.push(mark);
      else equalMarks.push(mark);
    }
  }

  function flipSelectedMarks() {
    const marks = selection.filter(
      (s) => s.type === "parallelMark" || s.type === "equalMark" || s.type === "lengthLabel"
    );
    if (!marks.length) {
      statusHint.textContent = "請先選取平行／等長／長度記號再翻面";
      return;
    }
    pushHistory();
    for (const sel of marks) {
      if (sel.type === "parallelMark") {
        const m = parallelMarks.find((x) => x.id === sel.id);
        if (m) m.side = m.side === -1 ? 1 : -1;
      } else if (sel.type === "equalMark") {
        const m = equalMarks.find((x) => x.id === sel.id);
        if (m) m.side = m.side === -1 ? 1 : -1;
      } else if (sel.type === "lengthLabel") {
        const m = lengthLabels.find((x) => x.id === sel.id);
        if (m) m.side = m.side === -1 ? 1 : -1;
      }
    }
    draw();
  }

  /** Place parallel/equal mark; group 0 = single, 1 = double. Mirrors toolbar. */
  function placeSegMarkAt(world, markTool, group) {
    const g = group ? 1 : 0;
    const seg = nearestSegmentHit(world.x, world.y);
    if (!seg) {
      statusHint.textContent =
        markTool === "parallel"
          ? "請點選要加平行記號的線段"
          : "請點選要加等長記號的線段";
      return;
    }
    if (markTool === "parallel") {
      activeParallelGroup = g;
      addOrToggleSegMark("parallel", seg.id, g);
      const mark = parallelMarks.find((m) => m.segmentId === seg.id);
      setSelection(mark ? [{ type: "parallelMark", id: mark.id }] : []);
    } else {
      activeEqualGroup = g;
      addOrToggleSegMark("equal", seg.id, g);
      const mark = equalMarks.find((m) => m.segmentId === seg.id);
      setSelection(mark ? [{ type: "equalMark", id: mark.id }] : []);
    }
    syncMarkGroupUI();
    updateStatus();
    draw();
  }

  function normalizeLengthStyle(v) {
    if (v === "dim" || v === 2 || v === "2") return "dim";
    if (v === "arcs" || v === 3 || v === "3") return "arcs";
    if (v === "ends" || v === "endArcs" || v === 4 || v === "4") return "ends";
    return "text";
  }
  function normalizeLengthOrient(v) {
    if (v === "horizontal" || v === "h" || v === "fixed") return "horizontal";
    return "tilt";
  }
  function normalizeLengthStroke(v) {
    if (v === "solid" || v === "dashed" || v === "dotted") return v;
    return "dotted";
  }
  function lengthStrokeDash(stroke, scaleMul) {
    const st = normalizeLengthStroke(stroke);
    if (st === "solid") return [];
    if (st === "dashed") return [Math.max(5, 7 * scaleMul), Math.max(4, 5 * scaleMul)];
    return [Math.max(1.4, 1.8 * scaleMul), Math.max(3.2, 4 * scaleMul)];
  }
  function normalizeLengthSideLocal(side, segmentId) {
    if (side === -1 || side === "-1") return -1;
    if (side === 1 || side === "1" || side == null || side === "") return 1;
    const key = String(side).trim().toLowerCase();
    if (key !== "above" && key !== "below" && key !== "left" && key !== "right") {
      return 1;
    }
    const seg = segmentById(segmentId);
    if (!seg) return 1;
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return 1;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const nx = -dy;
    const ny = dx;
    let wx = 0;
    let wy = 0;
    if (key === "above") wy = -1;
    else if (key === "below") wy = 1;
    else if (key === "left") wx = -1;
    else wx = 1;
    return nx * wx + ny * wy >= 0 ? 1 : -1;
  }
  function normalizeLengthLabelRecord(m) {
    if (!m) return m;
    const style = normalizeLengthStyle(m.style);
    const row = {
      ...m,
      side: normalizeLengthSideLocal(m.side, m.segmentId),
      text: m.text != null ? String(m.text) : "",
      size: clampLabelSize(m.size != null ? m.size : DEFAULT_LABEL_SIZE),
      orient: normalizeLengthOrient(m.orient),
      style,
    };
    if (style === "arcs") row.stroke = normalizeLengthStroke(m.stroke);
    else delete row.stroke;
    return row;
  }
  function lengthLabelFontPx(ll, scaleMul) {
    const base = clampLabelSize(ll && ll.size != null ? ll.size : lengthMarkSize);
    return base * scaleMul;
  }
  function lengthOffsetPx(ll, scaleMul) {
    const style = normalizeLengthStyle(ll && ll.style);
    // ends: ticks on segment (small lift); arcs/dim: parallel offset
    const base = style === "text" ? 14 : style === "ends" ? 10 : 18;
    return base * scaleMul;
  }
  function approxLengthTextWidth(text, fontPx) {
    const t = String(text || "");
    let w = 0;
    for (const ch of t) {
      w += /[ijlI1|.,:;'!]/.test(ch) ? 0.35 : /[mwMW]/.test(ch) ? 0.85 : 0.55;
    }
    return Math.max(fontPx * 0.6, w * fontPx);
  }
  function paintArrowHead(c, tipX, tipY, dirX, dirY, size, fill) {
    const len = Math.hypot(dirX, dirY) || 1;
    const ux = dirX / len;
    const uy = dirY / len;
    const px = -uy;
    const py = ux;
    const back = size;
    const half = size * 0.45;
    c.beginPath();
    c.moveTo(tipX, tipY);
    c.lineTo(tipX - ux * back + px * half, tipY - uy * back + py * half);
    c.lineTo(tipX - ux * back - px * half, tipY - uy * back - py * half);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  function lengthLabelAngle(ll, place) {
    return normalizeLengthOrient(ll.orient) === "horizontal" ? 0 : place.angle;
  }
  function lengthLabelEndpoints(ll) {
    if (!ll) return null;
    if (ll.segmentId) {
      const seg = segmentById(ll.segmentId);
      if (!seg) return null;
      const a = pointById(seg.a);
      const b = pointById(seg.b);
      return a && b ? { a, b } : null;
    }
    if (ll.a && ll.b) {
      const a = pointById(ll.a);
      const b = pointById(ll.b);
      return a && b ? { a, b } : null;
    }
    if (Number.isFinite(Number(ll.x1)) && Number.isFinite(Number(ll.y1)) && Number.isFinite(Number(ll.x2)) && Number.isFinite(Number(ll.y2))) {
      return { a: { x: Number(ll.x1), y: Number(ll.y1) }, b: { x: Number(ll.x2), y: Number(ll.y2) } };
    }
    return null;
  }
  /** Unified length mark paint for edit canvas + PNG export. */
  function paintLengthLabelOn(c, ll, toS, scaleMul, ink, withHalo) {
    const ep = lengthLabelEndpoints(ll);
    if (!ep) return;
    const a = ep.a;
    const b = ep.b;
    const off = lengthOffsetPx(ll, scaleMul);
    const sa = toS(a.x, a.y);
    const sb = toS(b.x, b.y);
    const side = ll.side === -1 ? -1 : 1;
    let dx = sb.x - sa.x;
    let dy = sb.y - sa.y;
    const seglen = Math.hypot(dx, dy) || 1;
    dx /= seglen;
    dy /= seglen;
    const nx = -dy * side;
    const ny = dx * side;
    let angle = Math.atan2(dy, dx);
    if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
    const place = { x: (sa.x + sb.x) / 2 + nx * off, y: (sa.y + sb.y) / 2 + ny * off, angle };
    const fontPx = lengthLabelFontPx(ll, scaleMul);
    const style = normalizeLengthStyle(ll.style);
    const ang = lengthLabelAngle(ll, place);
    const p0 = { x: sa.x + nx * off, y: sa.y + ny * off };
    const p1 = { x: sb.x + nx * off, y: sb.y + ny * off };
    const mx = (p0.x + p1.x) / 2;
    const my = (p0.y + p1.y) / 2;
    const lw = Math.max(1.1, LINE_WIDTH * 0.85 * Math.min(scaleMul, 1.2));

    if (style === "dim") {
      const tick = Math.max(6, 8 * scaleMul);
      const arrow = Math.max(5, 7 * scaleMul);
      const pad = Math.max(4, fontPx * 0.35);
      const gap = approxLengthTextWidth(ll.text, fontPx) + pad * 2;
      const halfGap = gap / 2;
      const px = -dy;
      const py = dx;
      c.save();
      c.strokeStyle = ink;
      c.fillStyle = ink;
      c.lineWidth = lw;
      c.lineCap = "butt";
      c.setLineDash([]);
      // extension ticks
      c.beginPath();
      c.moveTo(p0.x - px * tick, p0.y - py * tick);
      c.lineTo(p0.x + px * tick, p0.y + py * tick);
      c.moveTo(p1.x - px * tick, p1.y - py * tick);
      c.lineTo(p1.x + px * tick, p1.y + py * tick);
      c.stroke();
      const along0 = { x: p0.x + dx * arrow, y: p0.y + dy * arrow };
      const along1 = { x: p1.x - dx * arrow, y: p1.y - dy * arrow };
      const g0 = { x: mx - dx * halfGap, y: my - dy * halfGap };
      const g1 = { x: mx + dx * halfGap, y: my + dy * halfGap };
      c.beginPath();
      c.moveTo(along0.x, along0.y);
      c.lineTo(g0.x, g0.y);
      c.moveTo(g1.x, g1.y);
      c.lineTo(along1.x, along1.y);
      c.stroke();
      paintArrowHead(c, p0.x, p0.y, -dx, -dy, arrow, ink);
      paintArrowHead(c, p1.x, p1.y, dx, dy, arrow, ink);
      c.restore();
      paintLabelText(c, ll.text, mx, my, fontPx, ink, withHalo, ang);
      return;
    }

    if (style === "arcs") {
      // Parallel bow beside segment with mid gap for the value
      const pad = Math.max(4, fontPx * 0.35);
      const gap = approxLengthTextWidth(ll.text, fontPx) + pad * 2;
      const halfGap = gap / 2;
      const bulge = Math.max(7, 9.5 * scaleMul);
      const g0 = { x: mx - dx * halfGap, y: my - dy * halfGap };
      const g1 = { x: mx + dx * halfGap, y: my + dy * halfGap };
      const mA = {
        x: (p0.x + g0.x) / 2 + nx * bulge,
        y: (p0.y + g0.y) / 2 + ny * bulge,
      };
      const mB = {
        x: (g1.x + p1.x) / 2 + nx * bulge,
        y: (g1.y + p1.y) / 2 + ny * bulge,
      };
      c.save();
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.setLineDash(lengthStrokeDash(ll.stroke, scaleMul));
      c.beginPath();
      c.moveTo(p0.x, p0.y);
      c.quadraticCurveTo(mA.x, mA.y, g0.x, g0.y);
      c.moveTo(g1.x, g1.y);
      c.quadraticCurveTo(mB.x, mB.y, p1.x, p1.y);
      c.stroke();
      c.setLineDash([]);
      c.restore();
      paintLabelText(c, ll.text, mx, my, fontPx, ink, withHalo, ang);
      return;
    }

    if (style === "ends") {
      // Dual-arc end ticks on the segment; value just above midline
      const lift = Math.max(fontPx * 0.55, 8 * scaleMul);
      const w = Math.max(4.2, 5.2 * scaleMul);
      const h = Math.max(5.2, 6.8 * scaleMul);
      const lx = (sa.x + sb.x) / 2 + nx * lift;
      const ly = (sa.y + sb.y) / 2 + ny * lift;
      const strokeEndMark = (tip) => {
        const endL = { x: tip.x - dx * w + nx * h, y: tip.y - dy * w + ny * h };
        const endR = { x: tip.x + dx * w + nx * h, y: tip.y + dy * w + ny * h };
        const cL = {
          x: tip.x - dx * w * 1.05 + nx * h * 0.22,
          y: tip.y - dy * w * 1.05 + ny * h * 0.22,
        };
        const cR = {
          x: tip.x + dx * w * 1.05 + nx * h * 0.22,
          y: tip.y + dy * w * 1.05 + ny * h * 0.22,
        };
        c.moveTo(tip.x, tip.y);
        c.quadraticCurveTo(cL.x, cL.y, endL.x, endL.y);
        c.moveTo(tip.x, tip.y);
        c.quadraticCurveTo(cR.x, cR.y, endR.x, endR.y);
      };
      c.save();
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.setLineDash([]);
      c.beginPath();
      strokeEndMark(sa);
      strokeEndMark(sb);
      c.stroke();
      c.restore();
      paintLabelText(c, ll.text, lx, ly, fontPx, ink, withHalo, ang);
      return;
    }

    // style text
    paintLabelText(c, ll.text, place.x, place.y, fontPx, ink, withHalo, ang);
  }

  function svgArrowHead(tipX, tipY, dirX, dirY, size) {
    const len = Math.hypot(dirX, dirY) || 1;
    const ux = dirX / len;
    const uy = dirY / len;
    const px = -uy;
    const py = ux;
    const back = size;
    const half = size * 0.45;
    const x1 = tipX - ux * back + px * half;
    const y1 = tipY - uy * back + py * half;
    const x2 = tipX - ux * back - px * half;
    const y2 = tipY - uy * back - py * half;
    const fillHex = arguments.length >= 6 && arguments[5] ? arguments[5] : "#111";
    return `<path d="M${tipX.toFixed(2)},${tipY.toFixed(2)} L${x1.toFixed(2)},${y1.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)} Z" fill="${fillHex}" stroke="none"/>\n`;
  }

  function svgLengthLabel(ll, toS, scaleMul) {
    const ep = lengthLabelEndpoints(ll);
    if (!ep) return "";
    const a = ep.a;
    const b = ep.b;
    const off = lengthOffsetPx(ll, scaleMul);
    const sa = toS(a.x, a.y);
    const sb = toS(b.x, b.y);
    const side = ll.side === -1 ? -1 : 1;
    let dx = sb.x - sa.x;
    let dy = sb.y - sa.y;
    const seglen = Math.hypot(dx, dy) || 1;
    dx /= seglen;
    dy /= seglen;
    const nx = -dy * side;
    const ny = dx * side;
    let angle = Math.atan2(dy, dx);
    if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
    const place = { x: (sa.x + sb.x) / 2 + nx * off, y: (sa.y + sb.y) / 2 + ny * off, angle };
    const fontPx = lengthLabelFontPx(ll, scaleMul);
    const style = normalizeLengthStyle(ll.style);
    const ang = lengthLabelAngle(ll, place);
    const inkHex = paperInk(ll);
    const p0 = { x: sa.x + nx * off, y: sa.y + ny * off };
    const p1 = { x: sb.x + nx * off, y: sb.y + ny * off };
    const mx = (p0.x + p1.x) / 2;
    const my = (p0.y + p1.y) / 2;
    const lw = Math.max(1.1, LINE_WIDTH * 0.85 * Math.min(scaleMul, 1.2)).toFixed(2);
    let out = "";
    const labelX = style === "text" ? place.x : mx;
    const labelY = style === "text" ? place.y : my;
    if (style === "dim") {
      const tick = Math.max(6, 8 * scaleMul);
      const arrow = Math.max(5, 7 * scaleMul);
      const pad = Math.max(4, fontPx * 0.35);
      const gap = approxLengthTextWidth(ll.text, fontPx) + pad * 2;
      const halfGap = gap / 2;
      const px = -dy;
      const py = dx;
      out += `<line x1="${(p0.x - px * tick).toFixed(2)}" y1="${(p0.y - py * tick).toFixed(2)}" x2="${(p0.x + px * tick).toFixed(2)}" y2="${(p0.y + py * tick).toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
      out += `<line x1="${(p1.x - px * tick).toFixed(2)}" y1="${(p1.y - py * tick).toFixed(2)}" x2="${(p1.x + px * tick).toFixed(2)}" y2="${(p1.y + py * tick).toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
      const along0 = { x: p0.x + dx * arrow, y: p0.y + dy * arrow };
      const along1 = { x: p1.x - dx * arrow, y: p1.y - dy * arrow };
      const g0 = { x: mx - dx * halfGap, y: my - dy * halfGap };
      const g1 = { x: mx + dx * halfGap, y: my + dy * halfGap };
      out += `<line x1="${along0.x.toFixed(2)}" y1="${along0.y.toFixed(2)}" x2="${g0.x.toFixed(2)}" y2="${g0.y.toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
      out += `<line x1="${g1.x.toFixed(2)}" y1="${g1.y.toFixed(2)}" x2="${along1.x.toFixed(2)}" y2="${along1.y.toFixed(2)}" stroke="${inkHex}" stroke-width="${lw}"/>\n`;
      out += svgArrowHead(p0.x, p0.y, -dx, -dy, arrow, inkHex);
      out += svgArrowHead(p1.x, p1.y, dx, dy, arrow, inkHex);
    } else if (style === "arcs") {
      const pad = Math.max(4, fontPx * 0.35);
      const gap = approxLengthTextWidth(ll.text, fontPx) + pad * 2;
      const halfGap = gap / 2;
      const bulge = Math.max(7, 9.5 * scaleMul);
      const g0 = { x: mx - dx * halfGap, y: my - dy * halfGap };
      const g1 = { x: mx + dx * halfGap, y: my + dy * halfGap };
      const mA = { x: (p0.x + g0.x) / 2 + nx * bulge, y: (p0.y + g0.y) / 2 + ny * bulge };
      const mB = { x: (g1.x + p1.x) / 2 + nx * bulge, y: (g1.y + p1.y) / 2 + ny * bulge };
      const dash = lengthStrokeDash(ll.stroke, scaleMul);
      const dashAttr = dash.length ? ` stroke-dasharray="${dash.map((n) => n.toFixed(2)).join(" ")}"` : "";
      out += `<path d="M${p0.x.toFixed(2)},${p0.y.toFixed(2)} Q${mA.x.toFixed(2)},${mA.y.toFixed(2)} ${g0.x.toFixed(2)},${g0.y.toFixed(2)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round"${dashAttr}/>\n`;
      out += `<path d="M${g1.x.toFixed(2)},${g1.y.toFixed(2)} Q${mB.x.toFixed(2)},${mB.y.toFixed(2)} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round"${dashAttr}/>\n`;
    } else if (style === "ends") {
      const w = Math.max(4.2, 5.2 * scaleMul);
      const h = Math.max(5.2, 6.8 * scaleMul);
      const markPath = (tip) => {
        const endL = { x: tip.x - dx * w + nx * h, y: tip.y - dy * w + ny * h };
        const endR = { x: tip.x + dx * w + nx * h, y: tip.y + dy * w + ny * h };
        const cL = { x: tip.x - dx * w * 1.05 + nx * h * 0.22, y: tip.y - dy * w * 1.05 + ny * h * 0.22 };
        const cR = { x: tip.x + dx * w * 1.05 + nx * h * 0.22, y: tip.y + dy * w * 1.05 + ny * h * 0.22 };
        return (
          `M${tip.x.toFixed(2)},${tip.y.toFixed(2)} Q${cL.x.toFixed(2)},${cL.y.toFixed(2)} ${endL.x.toFixed(2)},${endL.y.toFixed(2)} ` +
          `M${tip.x.toFixed(2)},${tip.y.toFixed(2)} Q${cR.x.toFixed(2)},${cR.y.toFixed(2)} ${endR.x.toFixed(2)},${endR.y.toFixed(2)}`
        );
      };
      out += `<path d="${markPath(sa)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
      out += `<path d="${markPath(sb)}" fill="none" stroke="${inkHex}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
    }
    const deg = (ang * 180) / Math.PI;
    const halo = Math.max(3.5, fontPx * 0.28);
    let lx = labelX;
    let ly = labelY;
    if (style === "ends") {
      const lift = Math.max(fontPx * 0.55, 8 * scaleMul);
      lx = (sa.x + sb.x) / 2 + nx * lift;
      ly = (sa.y + sb.y) / 2 + ny * lift;
    }
    const tf = Math.abs(deg) > 1e-3 ? `transform="rotate(${deg.toFixed(2)} ${lx.toFixed(2)} ${ly.toFixed(2)})" ` : "";
    const attrs = `${tf}fill="${inkHex}" stroke="#ffffff" stroke-width="${halo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill"`;
    out += svgMathTextTag(ll.text || "", lx, ly, fontPx.toFixed(1), attrs, "middle", "middle", true);
    return out;
  }

  function drawLengthLabel(ll, highlight) {
    if (!solutionShown(ll)) return;
    const scaleMul = Math.min(Math.max(view.scale, 0.6), 1.4);
    paintLengthLabelOn(ctx, ll, worldToScreen, scaleMul, inkFor(ll, highlight), true);
  }

  function syncLengthFloatUI() {
    const sel = selection
      .filter((s) => s.type === "lengthLabel")
      .map((s) => lengthLabels.find((l) => l.id === s.id))
      .filter(Boolean);
    const src = sel[0] || {
      size: lengthMarkSize,
      orient: lengthMarkOrient,
      style: lengthMarkStyle,
      stroke: lengthMarkStroke,
    };
    if (lengthSizeSelect) {
      lengthSizeSelect.value = String(clampLabelSize(src.size != null ? src.size : lengthMarkSize));
    }
    document.querySelectorAll("[data-length-orient]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lengthOrient === normalizeLengthOrient(src.orient));
    });
    const style = normalizeLengthStyle(src.style);
    document.querySelectorAll("[data-length-style]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lengthStyle === style);
    });
    const strokeBar = document.getElementById("lengthStrokeBar");
    if (strokeBar) strokeBar.hidden = style !== "arcs";
    const stroke = normalizeLengthStroke(src.stroke != null ? src.stroke : lengthMarkStroke);
    document.querySelectorAll("[data-length-stroke]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lengthStroke === stroke);
    });
  }

  function selectedLengthLabels() {
    return selection
      .filter((s) => s.type === "lengthLabel")
      .map((s) => lengthLabels.find((l) => l.id === s.id))
      .filter(Boolean);
  }

  function setLengthMarkSize(size) {
    const n = clampLabelSize(size);
    lengthMarkSize = n;
    if (lengthSizeSelect) lengthSizeSelect.value = String(n);
    const labs = selectedLengthLabels();
    if (!labs.length) return;
    if (labs.some((l) => clampLabelSize(l.size) !== n)) {
      pushHistory();
      for (const l of labs) l.size = n;
      draw();
    }
  }

  function setLengthMarkOrient(orient) {
    const o = normalizeLengthOrient(orient);
    lengthMarkOrient = o;
    document.querySelectorAll("[data-length-orient]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lengthOrient === o);
    });
    const labs = selectedLengthLabels();
    if (!labs.length) return;
    if (labs.some((l) => normalizeLengthOrient(l.orient) !== o)) {
      pushHistory();
      for (const l of labs) l.orient = o;
      draw();
    }
  }

  function setLengthMarkStyle(style) {
    const st = normalizeLengthStyle(style);
    lengthMarkStyle = st;
    document.querySelectorAll("[data-length-style]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lengthStyle === st);
    });
    const strokeBar = document.getElementById("lengthStrokeBar");
    if (strokeBar) strokeBar.hidden = st !== "arcs";
    const labs = selectedLengthLabels();
    if (!labs.length) {
      syncLengthFloatUI();
      return;
    }
    const need =
      labs.some((l) => normalizeLengthStyle(l.style) !== st) ||
      (st === "arcs" &&
        labs.some((l) => normalizeLengthStroke(l.stroke) !== normalizeLengthStroke(lengthMarkStroke)));
    if (need) {
      pushHistory();
      for (const l of labs) {
        l.style = st;
        if (st === "arcs") l.stroke = normalizeLengthStroke(l.stroke || lengthMarkStroke);
        else delete l.stroke;
      }
      draw();
    }
    syncLengthFloatUI();
  }

  function setLengthMarkStroke(stroke) {
    const st = normalizeLengthStroke(stroke);
    lengthMarkStroke = st;
    document.querySelectorAll("[data-length-stroke]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lengthStroke === st);
    });
    const labs = selectedLengthLabels().filter((l) => normalizeLengthStyle(l.style) === "arcs");
    if (!labs.length) return;
    if (labs.some((l) => normalizeLengthStroke(l.stroke) !== st)) {
      pushHistory();
      for (const l of labs) l.stroke = st;
      draw();
    }
  }

  function circleStyle(cir) {
    return cir.style || "solid";
  }

  function drawCircle(cir, highlight) {
    if (!solutionShown(cir)) return;
    const c = pointById(cir.centerId);
    const thr = pointById(cir.throughId);
    if (!c || !thr) return;
    const sc = worldToScreen(c.x, c.y);
    const st = worldToScreen(thr.x, thr.y);
    const r = Math.hypot(st.x - sc.x, st.y - sc.y);
    const style = circleStyle(cir);
    ctx.beginPath();
    ctx.arc(sc.x, sc.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = inkFor(cir, highlight);
    ctx.lineWidth = LINE_WIDTH * 0.95;
    const dash = STYLE_DASH[style] || [];
    ctx.setLineDash(dash.map((d) => d));
    ctx.lineCap = style === "solid" || !style ? "round" : "butt";
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** Stroke an axis-aligned ellipse; with backDashed, far (upper) half is dashed. */
  function strokeEllipsePath(c2d, scx, scy, srx, sry, style, backDashed, color, lw) {
    const dash = STYLE_DASH[style] || [];
    const dashArr = dash.map((d) => d);
    const backDash = STYLE_DASH.dashed.map((d) => d);
    c2d.strokeStyle = color;
    c2d.lineWidth = lw;
    if (backDashed && (style === "solid" || !style)) {
      // Front = lower half (t 0..π, +sin = down in canvas)
      c2d.beginPath();
      c2d.ellipse(scx, scy, srx, sry, 0, 0, Math.PI, false);
      c2d.setLineDash([]);
      c2d.lineCap = "round";
      c2d.stroke();
      c2d.beginPath();
      c2d.ellipse(scx, scy, srx, sry, 0, Math.PI, Math.PI * 2, false);
      c2d.setLineDash(backDash);
      c2d.lineCap = "butt";
      c2d.stroke();
      c2d.setLineDash([]);
    } else {
      c2d.beginPath();
      c2d.ellipse(scx, scy, srx, sry, 0, 0, Math.PI * 2);
      c2d.setLineDash(dashArr);
      c2d.lineCap = style === "solid" || !style ? "round" : "butt";
      c2d.stroke();
      c2d.setLineDash([]);
    }
  }

  function drawEllipse(el, highlight) {
    if (!solutionShown(el)) return;
    const dims = ellipseDims(el);
    if (!dims) return;
    const { c, rx, ry } = dims;
    if (rx < 0.5 || ry < 0.5) return;
    const sc = worldToScreen(c.x, c.y);
    const srx = rx * view.scale;
    const sry = ry * view.scale;
    strokeEllipsePath(
      ctx,
      sc.x,
      sc.y,
      srx,
      sry,
      ellipseStyle(el),
      !!el.backDashed,
      inkFor(el, highlight),
      LINE_WIDTH * 0.95
    );
  }

  function drawSector(sec, highlight) {
    if (!solutionShown(sec)) return;
    const g = sectorGeom(sec);
    if (!g) return;
    const sc = worldToScreen(g.c.x, g.c.y);
    const sr = g.r * view.scale;
    if (sr < 0.5) return;
    const style = sectorStyle(sec);
    const color = inkFor(sec, highlight);
    const dash = STYLE_DASH[style] || [];
    ctx.strokeStyle = color;
    ctx.lineWidth = LINE_WIDTH * 0.95;
    ctx.setLineDash(dash.map((d) => d));
    ctx.lineCap = style === "solid" || !style ? "round" : "butt";
    if (g.mode === "sector") {
      const s0 = worldToScreen(g.s.x, g.s.y);
      const s1 = worldToScreen(
        g.c.x + Math.cos(g.a1) * g.r,
        g.c.y + Math.sin(g.a1) * g.r
      );
      ctx.beginPath();
      ctx.moveTo(sc.x, sc.y);
      ctx.lineTo(s0.x, s0.y);
      ctx.moveTo(sc.x, sc.y);
      ctx.lineTo(s1.x, s1.y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(sc.x, sc.y, sr, g.a0, g.a1, g.anticlockwise);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawExportCropOverlay() {
    if (!exportCrop && !(draft && draft.kind === "exportCrop")) return;
    let minX, minY, maxX, maxY;
    if (draft && draft.kind === "exportCrop") {
      minX = Math.min(draft.x0, draft.x1);
      minY = Math.min(draft.y0, draft.y1);
      maxX = Math.max(draft.x0, draft.x1);
      maxY = Math.max(draft.y0, draft.y1);
    } else {
      minX = exportCrop.minX;
      minY = exportCrop.minY;
      maxX = exportCrop.maxX;
      maxY = exportCrop.maxY;
    }
    const a = worldToScreen(minX, minY);
    const b = worldToScreen(maxX, maxY);
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    ctx.save();
    ctx.fillStyle = "rgba(26,74,110,0.06)";
    ctx.strokeStyle = "rgba(26,74,110,0.85)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(26,74,110,0.9)";
    ctx.font = "12px " + (getComputedStyle(document.body).fontFamily || "serif");
    ctx.fillText("匯出範圍", x + 6, y + 16);
    ctx.restore();
  }

  function clearAlignGuides() {
    alignGuides = [];
  }

  function updateAlignGuidesForPoint(wx, wy, excludeIds) {
    alignGuides = [];
    const ex = excludeIds instanceof Set ? excludeIds : new Set(excludeIds || []);
    const thresh = ALIGN_THRESH_PX / view.scale;
    let bestDx = thresh + 1;
    let bestDy = thresh + 1;
    let guideX = null;
    let guideY = null;
    for (const p of points) {
      if (ex.has(p.id)) continue;
      const dx = Math.abs(p.x - wx);
      const dy = Math.abs(p.y - wy);
      if (dx < bestDx) {
        bestDx = dx;
        guideX = p.x;
      }
      if (dy < bestDy) {
        bestDy = dy;
        guideY = p.y;
      }
    }
    if (guideX != null && bestDx <= thresh) {
      alignGuides.push({ kind: "v", x: guideX });
    }
    if (guideY != null && bestDy <= thresh) {
      alignGuides.push({ kind: "h", y: guideY });
    }
    return {
      x: guideX != null && bestDx <= thresh ? guideX : wx,
      y: guideY != null && bestDy <= thresh ? guideY : wy,
    };
  }

  function maybeEqualLengthGuide(a, b) {
    if (!a || !b) return;
    const len = dist(a, b);
    if (len < 1e-6) return;
    let best = null;
    let bestRel = EQUAL_LEN_RATIO;
    for (const seg of segments) {
      const p = pointById(seg.a);
      const q = pointById(seg.b);
      if (!p || !q) continue;
      const L = dist(p, q);
      if (L < 1e-6) continue;
      const rel = Math.abs(L - len) / L;
      if (rel < bestRel) {
        bestRel = rel;
        best = { p, q, L };
      }
    }
    if (best) {
      alignGuides.push({
        kind: "equal",
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        label: "≈等長",
      });
    }
  }

  function drawAlignGuidesOverlay() {
    if (!alignGuides.length) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.save();
    for (const g of alignGuides) {
      if (g.kind === "v") {
        const sx = worldToScreen(g.x, 0).x;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.strokeStyle = "rgba(42,122,176,0.55)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
      } else if (g.kind === "h") {
        const sy = worldToScreen(0, g.y).y;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.strokeStyle = "rgba(42,122,176,0.55)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
      } else if (g.kind === "equal") {
        const s0 = worldToScreen(g.x1, g.y1);
        const s1 = worldToScreen(g.x2, g.y2);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.strokeStyle = "rgba(42,160,120,0.65)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(42,160,120,0.95)";
        ctx.font = "11px " + (getComputedStyle(document.body).fontFamily || "sans-serif");
        ctx.fillText(g.label || "≈等長", (s0.x + s1.x) / 2 + 6, (s0.y + s1.y) / 2 - 6);
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawGuides() {
    drawAlignGuidesOverlay();
    if (!draft) return;
    ctx.save();
    if ((draft.kind === "perpendicular" || draft.kind === "horizontal") && draft.from) {
      const from = pointById(draft.from);
      if (from && draft.cursor) {
        const s0 = worldToScreen(from.x, from.y);
        const s1 = worldToScreen(draft.cursor.x, draft.cursor.y);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.strokeStyle = "rgba(42,122,176,0.7)";
        ctx.lineWidth = LINE_WIDTH;
        ctx.setLineDash(
          draft.kind === "perpendicular"
            ? STYLE_DASH.dotted.map((v) => v * Math.max(1, view.scale * 0.85))
            : [4, 4]
        );
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(s1.x, s1.y, POINT_R + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(42,122,176,0.85)";
        ctx.fill();
      }
    }
    if (draft.kind === "foot" && draft.pointId) {
      const from = pointById(draft.pointId);
      if (from) {
        const sf = worldToScreen(from.x, from.y);
        ctx.beginPath();
        ctx.arc(sf.x, sf.y, 7, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(42,122,176,0.85)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.stroke();
        if (draft.preview) {
          const sp = worldToScreen(draft.preview.x, draft.preview.y);
          ctx.beginPath();
          ctx.moveTo(sf.x, sf.y);
          ctx.lineTo(sp.x, sp.y);
          ctx.strokeStyle = "rgba(42,122,176,0.7)";
          ctx.lineWidth = LINE_WIDTH;
          ctx.setLineDash([5, 4]);
          ctx.lineCap = "round";
          ctx.stroke();
          ctx.setLineDash([]);
          const r = 5;
          ctx.beginPath();
          ctx.moveTo(sp.x - r, sp.y - r);
          ctx.lineTo(sp.x + r, sp.y + r);
          ctx.moveTo(sp.x + r, sp.y - r);
          ctx.lineTo(sp.x - r, sp.y + r);
          ctx.strokeStyle = "rgba(42,122,176,0.9)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
    if (draft.kind === "tangent" && draft.touch) {
      const p = draft.pointId ? pointById(draft.pointId) : draft.touch;
      const cir = circles.find((c) => c.id === draft.circleId);
      const tan = p && cir ? tangentUnitAt(cir, p) : null;
      const half = Math.abs(Number(draft.halfLen) || 0);
      if (p && tan) {
        const a = { x: p.x - half * tan.tx, y: p.y - half * tan.ty };
        const b = { x: p.x + half * tan.tx, y: p.y + half * tan.ty };
        const s0 = worldToScreen(a.x, a.y);
        const s1 = worldToScreen(b.x, b.y);
        const sp = worldToScreen(p.x, p.y);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.strokeStyle = "rgba(42,122,176,0.75)";
        ctx.lineWidth = LINE_WIDTH;
        ctx.setLineDash([5, 4]);
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, POINT_R + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(42,122,176,0.9)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s0.x, s0.y, POINT_R + 0.5, 0, Math.PI * 2);
        ctx.arc(s1.x, s1.y, POINT_R + 0.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(42,122,176,0.7)";
        ctx.fill();
      }
    }
    if (draft.kind === "circlePart" && draft.touch) {
      const cir = circles.find((c) => c.id === draft.circleId);
      const g = circleGeomBasic(cir);
      const mode = draft.mode || circlePartMode;
      ctx.strokeStyle = "rgba(42,122,176,0.75)";
      ctx.lineWidth = LINE_WIDTH;
      ctx.setLineDash([5, 4]);
      ctx.lineCap = "round";
      if (mode === "chord" && draft.endTouch) {
        const s0 = worldToScreen(draft.touch.x, draft.touch.y);
        const s1 = worldToScreen(draft.endTouch.x, draft.endTouch.y);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();
      } else if (mode === "diameter" && g) {
        const end = draft.endTouch || draft.touch;
        const dx = end.x - g.c.x;
        const dy = end.y - g.c.y;
        const L = Math.hypot(dx, dy) || 1;
        const a = { x: g.c.x - g.r * (dx / L), y: g.c.y - g.r * (dy / L) };
        const b = { x: g.c.x + g.r * (dx / L), y: g.c.y + g.r * (dy / L) };
        const s0 = worldToScreen(a.x, a.y);
        const s1 = worldToScreen(b.x, b.y);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();
      } else if (mode === "radius" && g) {
        const end = draft.endTouch || draft.touch;
        const s0 = worldToScreen(g.c.x, g.c.y);
        const s1 = worldToScreen(end.x, end.y);
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    if (draft.kind === "shape" && draft.x0 != null) {
      const geom = shapeGeometryFromDrag(
        draft.mode || shapeMode,
        draft.x0,
        draft.y0,
        draft.x1,
        draft.y1
      );
      if (geom) {
        ctx.strokeStyle = "rgba(42,122,176,0.7)";
        ctx.lineWidth = LINE_WIDTH;
        ctx.setLineDash([5, 4]);
        if (geom.type === "circle") {
          const sc = worldToScreen(geom.center.x, geom.center.y);
          const st = worldToScreen(geom.through.x, geom.through.y);
          const r = Math.hypot(st.x - sc.x, st.y - sc.y);
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (geom.type === "round3d") {
          const sc = worldToScreen(geom.x, geom.y);
          const edge = worldToScreen(geom.x + geom.w, geom.y);
          const r = Math.abs(edge.x - sc.x);
          const ry = r * 0.25;
          ctx.beginPath();
          if (geom.kind === "sphere") ctx.arc(sc.x, sc.y, r, 0, Math.PI * 2);
          else if (geom.opening === "down") ctx.arc(sc.x, sc.y, r, Math.PI, 0, true);
          else ctx.arc(sc.x, sc.y, r, 0, Math.PI, false);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(sc.x, sc.y, r, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (geom.type === "semicircle") {
          const sc = worldToScreen(geom.center.x, geom.center.y);
          const sa = worldToScreen(geom.a.x, geom.a.y);
          const sb = worldToScreen(geom.b.x, geom.b.y);
          const r = Math.hypot(sa.x - sc.x, sa.y - sc.y);
          const a0 = Math.atan2(sa.y - sc.y, sa.x - sc.x);
          const a1 = Math.atan2(sb.y - sc.y, sb.x - sc.x);
          let delta = a1 - a0;
          while (delta <= -Math.PI) delta += Math.PI * 2;
          while (delta > Math.PI) delta -= Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(sa.x, sa.y);
          ctx.lineTo(sb.x, sb.y);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, r, a0, a1, delta < 0);
          ctx.stroke();
        } else if (geom.type === "solid" && geom.pts && geom.spec) {
          for (const row of geom.spec.segs || []) {
            const a = geom.pts[row[0]];
            const b = geom.pts[row[1]];
            if (!a || !b) continue;
            const s0 = worldToScreen(a.x, a.y);
            const s1 = worldToScreen(b.x, b.y);
            ctx.beginPath();
            ctx.moveTo(s0.x, s0.y);
            ctx.lineTo(s1.x, s1.y);
            ctx.stroke();
          }
          for (const row of geom.spec.ellipses || []) {
            const c = geom.pts[row[0]];
            const rx = geom.pts[row[1]];
            const ry = geom.pts[row[2]];
            if (!c || !rx || !ry) continue;
            const sc = worldToScreen(c.x, c.y);
            const srx = worldToScreen(rx.x, rx.y);
            const sry = worldToScreen(ry.x, ry.y);
            const rxLen = Math.hypot(srx.x - sc.x, srx.y - sc.y);
            const ryLen = Math.hypot(sry.x - sc.x, sry.y - sc.y);
            ctx.beginPath();
            ctx.ellipse(sc.x, sc.y, Math.max(1, rxLen), Math.max(1, ryLen), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (geom.corners && geom.corners.length) {
          ctx.beginPath();
          const s0 = worldToScreen(geom.corners[0].x, geom.corners[0].y);
          ctx.moveTo(s0.x, s0.y);
          for (let i = 1; i < geom.corners.length; i++) {
            const s = worldToScreen(geom.corners[i].x, geom.corners[i].y);
            ctx.lineTo(s.x, s.y);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
    }
    if (draft.kind === "circle" && draft.centerId && draft.cursor) {
      const c = pointById(draft.centerId);
      if (c) {
        const sc = worldToScreen(c.x, c.y);
        const st = worldToScreen(draft.cursor.x, draft.cursor.y);
        const r = Math.hypot(st.x - sc.x, st.y - sc.y);
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(42,122,176,0.6)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (draft.kind === "ellipse" && draft.centerId && draft.cursor) {
      const c = pointById(draft.centerId);
      if (c) {
        const sc = worldToScreen(c.x, c.y);
        ctx.strokeStyle = "rgba(42,122,176,0.6)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        if (draft.rxId) {
          const rxP = pointById(draft.rxId);
          const rx = rxP ? Math.abs(rxP.x - c.x) : Math.abs(draft.cursor.x - c.x);
          const ry = Math.abs(draft.cursor.y - c.y);
          if (rx > 0.5 && ry > 0.5) {
            ctx.beginPath();
            ctx.ellipse(sc.x, sc.y, rx * view.scale, ry * view.scale, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          const rx = Math.abs(draft.cursor.x - c.x);
          if (rx > 0.5) {
            ctx.beginPath();
            ctx.ellipse(sc.x, sc.y, rx * view.scale, rx * view.scale * 0.45, 0, 0, Math.PI * 2);
            ctx.stroke();
            const s1 = worldToScreen(draft.cursor.x, c.y);
            ctx.beginPath();
            ctx.moveTo(sc.x, sc.y);
            ctx.lineTo(s1.x, s1.y);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      }
    }
    if (draft.kind === "sector" && draft.centerId && draft.cursor) {
      const c = pointById(draft.centerId);
      if (c) {
        const sc = worldToScreen(c.x, c.y);
        ctx.strokeStyle = "rgba(42,122,176,0.6)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        if (!draft.startId) {
          const s1 = worldToScreen(draft.cursor.x, draft.cursor.y);
          ctx.beginPath();
          ctx.moveTo(sc.x, sc.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.stroke();
        } else {
          const start = pointById(draft.startId);
          if (start) {
            const r = dist(c, start);
            const a0 = Math.atan2(start.y - c.y, start.x - c.x);
            const a1 = Math.atan2(draft.cursor.y - c.y, draft.cursor.x - c.x);
            let delta = a1 - a0;
            while (delta <= -Math.PI) delta += Math.PI * 2;
            while (delta > Math.PI) delta -= Math.PI * 2;
            const anticlockwise = delta < 0;
            if (draft.mode === "sector") {
              const s0 = worldToScreen(start.x, start.y);
              const s1 = worldToScreen(
                c.x + Math.cos(a1) * r,
                c.y + Math.sin(a1) * r
              );
              ctx.beginPath();
              ctx.moveTo(sc.x, sc.y);
              ctx.lineTo(s0.x, s0.y);
              ctx.moveTo(sc.x, sc.y);
              ctx.lineTo(s1.x, s1.y);
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(sc.x, sc.y, r * view.scale, a0, a1, anticlockwise);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      }
    }
    if (draft.kind === "boxSelect" && draft.x0 != null) {
      const a = worldToScreen(draft.x0, draft.y0);
      const b = worldToScreen(draft.x1, draft.y1);
      const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
      const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
      ctx.fillStyle = "rgba(26,74,110,0.08)";
      ctx.strokeStyle = "rgba(26,74,110,0.7)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
    }
    if (draft.kind === "line" && draft.from) {
      const from = pointById(draft.from);
      if (from) {
        const s0 = worldToScreen(from.x, from.y);
        const s1 = draft.cursor ? worldToScreen(draft.cursor.x, draft.cursor.y) : s0;
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.strokeStyle = "rgba(42,122,176,0.55)";
        ctx.lineWidth = 1;
        // Guide only; final style set by 2nd click (left=solid / right=dashed)
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (draft.kind === "fill" && draft.pointIds && draft.pointIds.length) {
      const style = activeFillStyle();
      const pts = [];
      for (const id of draft.pointIds) {
        const p = pointById(id);
        if (p) pts.push(p);
      }
      if (pts.length) {
        ctx.beginPath();
        const s0 = worldToScreen(pts[0].x, pts[0].y);
        ctx.moveTo(s0.x, s0.y);
        for (let i = 1; i < pts.length; i++) {
          const s = worldToScreen(pts[i].x, pts[i].y);
          ctx.lineTo(s.x, s.y);
        }
        if (draft.cursor) {
          const sc = worldToScreen(draft.cursor.x, draft.cursor.y);
          ctx.lineTo(sc.x, sc.y);
        }
        if (pts.length >= 3) {
          ctx.closePath();
          ctx.fillStyle = hexToRgba(mouseFillPreviewColor(), Math.min(0.35, style.opacity));
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(42,122,176,0.7)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const p of pts) {
          const s = worldToScreen(p.x, p.y);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(42,122,176,0.9)";
          ctx.fill();
        }
      }
    }
    if (draft.kind === "fillPath" && Array.isArray(draft.edges) && draft.edges.length) {
      const style = activeFillStyle();
      const chained = chainPathFillEdges(draft.edges);
      const preview = {
        kind: "pathFill",
        edges: chained || draft.edges,
        color: mouseFillPreviewColor(),
        opacity: Math.min(0.35, style.opacity),
      };
      if (chained && buildFillPath(ctx, preview, (x, y) => worldToScreen(x, y))) {
        ctx.fillStyle = hexToRgba(mouseFillPreviewColor(), Math.min(0.35, style.opacity));
        ctx.fill();
        ctx.strokeStyle = "rgba(42,122,176,0.7)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Open draft: stroke each picked edge
        ctx.strokeStyle = "rgba(42,122,176,0.75)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        for (const e of draft.edges) {
          if (!e) continue;
          if (e.type === "line") {
            const a = pointById(e.a);
            const b = pointById(e.b);
            if (!a || !b) continue;
            const sa = worldToScreen(a.x, a.y);
            const sb = worldToScreen(b.x, b.y);
            ctx.beginPath();
            ctx.moveTo(sa.x, sa.y);
            ctx.lineTo(sb.x, sb.y);
            ctx.stroke();
          } else if (e.type === "arc") {
            const c = pointById(e.centerId);
            const s0 = pointById(e.from);
            const s1 = pointById(e.to);
            if (!c || !s0 || !s1) continue;
            const a0 = Math.atan2(s0.y - c.y, s0.x - c.x);
            const a1 = Math.atan2(s1.y - c.y, s1.x - c.x);
            let delta = a1 - a0;
            while (delta <= -Math.PI) delta += Math.PI * 2;
            while (delta > Math.PI) delta -= Math.PI * 2;
            const sc = worldToScreen(c.x, c.y);
            const ss = worldToScreen(s0.x, s0.y);
            const rScreen = Math.hypot(ss.x - sc.x, ss.y - sc.y);
            ctx.beginPath();
            ctx.arc(sc.x, sc.y, rScreen, a0, a1, delta < 0);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      }
    }
    if ((draft.kind === "rightAngle" || draft.kind === "angleArc") && draft.vertex) {
      const v = pointById(draft.vertex);
      if (v) {
        const sv = worldToScreen(v.x, v.y);
        ctx.beginPath();
        ctx.arc(sv.x, sv.y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(26,74,110,0.9)";
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.stroke();
        const candidates = connectedNeighbors(draft.vertex).filter((id) => id !== draft.arm1);
        for (const id of candidates) {
          const p = pointById(id);
          if (!p) continue;
          const s = worldToScreen(p.x, p.y);
          ctx.beginPath();
          ctx.moveTo(sv.x, sv.y);
          ctx.lineTo(s.x, s.y);
          ctx.strokeStyle = "rgba(42,122,176,0.45)";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 9, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(42,122,176,0.85)";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        if (draft.arm1) {
          const a1 = pointById(draft.arm1);
          if (a1) {
            const s1 = worldToScreen(a1.x, a1.y);
            ctx.beginPath();
            ctx.moveTo(sv.x, sv.y);
            ctx.lineTo(s1.x, s1.y);
            ctx.strokeStyle = "rgba(26,74,110,0.85)";
            ctx.lineWidth = 2.4;
            ctx.setLineDash([]);
            ctx.stroke();
          }
        }
      }
    }
    ctx.restore();
  }

  function drawSnapHalo() {
    if (hoverSnap) {
      const p = pointById(hoverSnap);
      if (!p) return;
      const s = worldToScreen(p.x, p.y);
      ctx.beginPath();
      ctx.arc(s.x, s.y, SNAP_PX * 0.7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(42,122,176,0.55)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([]);
      ctx.stroke();
      return;
    }
    if (hoverGeomSnap) {
      if (hoverGeomSnap.kind === "segment" && hoverGeomSnap.segmentId) {
        const seg = segmentById(hoverGeomSnap.segmentId);
        if (seg) {
          const a = pointById(seg.a);
          const b = pointById(seg.b);
          if (a && b) {
            const sa = worldToScreen(a.x, a.y);
            const sb = worldToScreen(b.x, b.y);
            ctx.beginPath();
            ctx.moveTo(sa.x, sa.y);
            ctx.lineTo(sb.x, sb.y);
            ctx.strokeStyle = "rgba(42,122,176,0.55)";
            ctx.lineWidth = LINE_WIDTH + 2.2;
            ctx.setLineDash([]);
            ctx.lineCap = "round";
            ctx.stroke();
          }
        }
      } else if (hoverGeomSnap.kind === "circle" && hoverGeomSnap.circleId) {
        const cir = circles.find((c) => c.id === hoverGeomSnap.circleId);
        if (cir) {
          const c = pointById(cir.centerId);
          const thr = pointById(cir.throughId);
          if (c && thr) {
            const sc = worldToScreen(c.x, c.y);
            const st = worldToScreen(thr.x, thr.y);
            const r = Math.hypot(st.x - sc.x, st.y - sc.y);
            ctx.beginPath();
            ctx.arc(sc.x, sc.y, r, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(42,122,176,0.55)";
            ctx.lineWidth = LINE_WIDTH + 2.2;
            ctx.setLineDash([]);
            ctx.lineCap = "round";
            ctx.stroke();
          }
        }
      } else if (hoverGeomSnap.kind === "ellipse" && hoverGeomSnap.ellipseId) {
        const el = ellipses.find((c) => c.id === hoverGeomSnap.ellipseId);
        if (el) {
          const dims = ellipseDims(el);
          if (dims) {
            const sc = worldToScreen(dims.c.x, dims.c.y);
            ctx.beginPath();
            ctx.ellipse(
              sc.x,
              sc.y,
              dims.rx * view.scale,
              dims.ry * view.scale,
              0,
              0,
              Math.PI * 2
            );
            ctx.strokeStyle = "rgba(42,122,176,0.55)";
            ctx.lineWidth = LINE_WIDTH + 2.2;
            ctx.setLineDash([]);
            ctx.lineCap = "round";
            ctx.stroke();
          }
        }
      } else if (hoverGeomSnap.kind === "sector" && hoverGeomSnap.sectorId) {
        const sec = sectors.find((c) => c.id === hoverGeomSnap.sectorId);
        if (sec) drawSector(sec, true);
      }
      const s = worldToScreen(hoverGeomSnap.x, hoverGeomSnap.y);
      ctx.beginPath();
      ctx.arc(s.x, s.y, SNAP_PX * 0.7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(42,122,176,0.7)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([]);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s.x, s.y, POINT_R + 1, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(42,122,176,0.85)";
      ctx.fill();
    }
  }


  /* @@PHYSICS_ENGINE_BEGIN@@ */
  const PHYSICS_ENGINE = (() => {
    // --- core.mjs ---
    /**
     * Shared math, primitive builders, bounding box, translation, and SVG emission
     * for HKDSE Physics diagram elements.
     *
     * Every Physics element expands via physicsItemParts(item) into pure world-space
     * primitives so Node SVG export and Browser Canvas rendering stay 100% identical.
     */
    
    const DEG = Math.PI / 180;
    
    function num(v, fallback) {
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    }
    
    function reqNum(v, name, ctx) {
      const n = Number(v);
      if (!Number.isFinite(n)) throw new Error(`${ctx}: ${name} must be a finite number`);
      return n;
    }
    
    function cleanStyle(s, fallback = "solid") {
      if (s === "solid" || s === "dashed" || s === "dotted" || s === "dashdot") return s;
      return fallback;
    }
    
    function cleanStr(v) {
      return v != null && String(v).trim() !== "" ? String(v).trim() : "";
    }
    
    /** Local (u along axis, v perpendicular right-hand in y-down) -> world {x, y}. */
    function frameTransform(ox, oy, cos, sin) {
      return (u, v) => ({
        x: ox + u * cos - v * sin,
        y: oy + u * sin + v * cos,
      });
    }
    
    /** Empty primitive container. */
    function emptyParts() {
      return {
        lines: [],
        polylines: [],
        circles: [],
        arcs: [],
        polygons: [],
        texts: [],
      };
    }
    
    /** Merge src parts into dst parts. */
    function mergeParts(dst, src) {
      if (!src) return dst;
      for (const k of ["lines", "polylines", "circles", "arcs", "polygons", "texts"]) {
        if (src[k] && src[k].length) dst[k].push(...src[k]);
      }
      return dst;
    }
    
    /**
     * Push a filled triangular arrowhead pointing along (ux, uy) with tip at (tipX, tipY).
     */
    function pushFilledArrowHead(parts, tipX, tipY, ux, uy, len = 8.5, halfW = 3.4) {
      const l = Math.hypot(ux, uy) || 1;
      const dx = ux / l;
      const dy = uy / l;
      const px = -dy;
      const py = dx;
      const bx = tipX - dx * len;
      const by = tipY - dy * len;
      parts.polygons.push({
        points: [
          { x: tipX, y: tipY },
          { x: bx + px * halfW, y: by + py * halfW },
          { x: bx - px * halfW, y: by - py * halfW },
        ],
        fill: "ink",
        stroke: "none",
      });
    }
    
    /**
     * Push an open V-chevron arrowhead pointing along (ux, uy) with tip at (tipX, tipY).
     */
    function pushOpenArrowHead(parts, tipX, tipY, ux, uy, len = 7.5, halfW = 3.8, strokeMult = 1) {
      const l = Math.hypot(ux, uy) || 1;
      const dx = ux / l;
      const dy = uy / l;
      const px = -dy;
      const py = dx;
      const bx = tipX - dx * len;
      const by = tipY - dy * len;
      parts.polylines.push({
        points: [
          { x: bx + px * halfW, y: by + py * halfW },
          { x: tipX, y: tipY },
          { x: bx - px * halfW, y: by - py * halfW },
        ],
        closed: false,
        style: "solid",
        strokeMult,
      });
    }
    
    /**
     * Resolve semantic side ("above"|"below"|"left"|"right"|1|-1) into ±1
     * relative to the perpendicular normal (-uy, ux) of unit vector (ux, uy).
     * In canvas y-down, (ux=1, uy=0) has normal (0, 1) = downward ("below").
     */
    function resolveSideSign(side, ux, uy, defaultSign = -1) {
      if (side === 1 || side === "1") return 1;
      if (side === -1 || side === "-1") return -1;
      if (typeof side !== "string" || !side.trim()) return defaultSign;
      const s = side.trim().toLowerCase();
      const nx = -uy;
      const ny = ux;
      if (s === "above" || s === "top" || s === "up") return ny < -1e-6 ? 1 : ny > 1e-6 ? -1 : defaultSign;
      if (s === "below" || s === "bottom" || s === "down") return ny > 1e-6 ? 1 : ny < -1e-6 ? -1 : defaultSign;
      if (s === "right") return nx > 1e-6 ? 1 : nx < -1e-6 ? -1 : defaultSign;
      if (s === "left") return nx < -1e-6 ? 1 : nx > 1e-6 ? -1 : defaultSign;
      return defaultSign;
    }
    
    /**
     * Resolve two-endpoint geometry from (x1,y1,x2,y2) OR (x,y,length,deg).
     */
    function normalizeEndpoints(raw, ctx, defaultLen = 64) {
      if (raw.x1 != null && raw.y1 != null && raw.x2 != null && raw.y2 != null) {
        const x1 = reqNum(raw.x1, "x1", ctx);
        const y1 = reqNum(raw.y1, "y1", ctx);
        const x2 = reqNum(raw.x2, "x2", ctx);
        const y2 = reqNum(raw.y2, "y2", ctx);
        if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) {
          throw new Error(`${ctx}: endpoints (x1,y1) and (x2,y2) must differ`);
        }
        return { x1, y1, x2, y2 };
      }
      if (raw.x != null && raw.y != null) {
        const x = reqNum(raw.x, "x", ctx);
        const y = reqNum(raw.y, "y", ctx);
        const length = num(raw.length, defaultLen);
        if (!(length > 1e-6)) throw new Error(`${ctx}: length must be > 0`);
        const deg = num(raw.deg != null ? raw.deg : raw.angleDeg, 0);
        const rad = deg * DEG;
        const half = length / 2;
        return {
          x1: x - Math.cos(rad) * half,
          y1: y - Math.sin(rad) * half,
          x2: x + Math.cos(rad) * half,
          y2: y + Math.sin(rad) * half,
        };
      }
      throw new Error(`${ctx}: provide (x1,y1,x2,y2) or (x,y,length?,deg?)`);
    }
    
    /**
     * Copy optional appearance fields onto a normalized physics item.
     */
    function copyPhysicsMeta(dst, raw) {
      if (typeof raw.id === "string" && raw.id) dst.id = raw.id;
      if (raw.role === "solution") dst.role = "solution";
      else if (raw.role === "question") dst.role = "question";
      if (raw.color != null && String(raw.color).trim() !== "") dst.color = String(raw.color).trim();
      const step = Number(raw.solutionStep);
      if (Number.isInteger(step) && step > 0) dst.solutionStep = step;
      return dst;
    }

    // --- circuits.mjs ---
    /**
     * HKDSE Physics Circuit primitives (IEC / British exam style).
     * - Resistors: hollow rectangle (not US zigzag unless style:"zigzag")
     * - Variable resistor / rheostat: hollow rectangle with piercing diagonal arrow
     * - Bulb / lamp: circle with internal filament arc (default) or cross
     * - Battery / cell: alternating long-thin (+) and short-thick (-) plates
     * - AC supply: circle with vector sine wave (or open terminals o ~ o)
     * - Switch, ammeter, voltmeter, galvanometer, capacitor, diode, fuse, ground, terminal, junction, box
     * - Orthogonal wires with optional junction dots & current arrow
     */
    
    
    const CIRCUIT_COMPONENTS = new Set([
      "cell",
      "battery",
      "ac",
      "resistor",
      "varResistor",
      "rheostat",
      "thermistor",
      "bulb",
      "switch",
      "ammeter",
      "voltmeter",
      "galvanometer",
      "capacitor",
      "diode",
      "fuse",
      "transformer",
      "photocell",
      "ground",
      "terminal",
      "junction",
      "box",
    ]);
    
    const COMPONENT_ALIASES = {
      variableresistor: "varResistor",
      varresistor: "varResistor",
      potentiometer: "rheostat",
      slidingrheostat: "rheostat",
      potdivider: "rheostat",
      phototube: "photocell",
      photoelectriccell: "photocell",
      lamp: "bulb",
      lightbulb: "bulb",
      acsource: "ac",
      acsupply: "ac",
      mains: "ac",
      earth: "ground",
      gnd: "ground",
      node: "junction",
      dot: "junction",
      placeholder: "box",
    };
    
    const SINGLE_POINT_COMPONENTS = new Set(["ground", "terminal", "junction"]);
    
    function canonicalComponentType(raw) {
      if (raw == null) return "";
      const s = String(raw).trim();
      if (CIRCUIT_COMPONENTS.has(s)) return s;
      const low = s.toLowerCase().replace(/[\s_-]+/g, "");
      if (COMPONENT_ALIASES[low]) return COMPONENT_ALIASES[low];
      for (const name of CIRCUIT_COMPONENTS) {
        if (name.toLowerCase() === low) return name;
      }
      return s;
    }
    
    function normalizeCircuitComponent(raw) {
      const ctx = "addCircuitComponent";
      const comp = canonicalComponentType(
        raw.component != null ? raw.component : raw.type != null ? raw.type : raw.subtype
      );
      if (!CIRCUIT_COMPONENTS.has(comp)) {
        throw new Error(
          `${ctx}: unknown component "${comp}". Allowed: ${[...CIRCUIT_COMPONENTS].join(", ")}`
        );
      }
      const item = { kind: "circuitComponent", component: comp };
      copyPhysicsMeta(item, raw);
    
      if (SINGLE_POINT_COMPONENTS.has(comp)) {
        item.x = reqNum(raw.x != null ? raw.x : raw.x1, "x", ctx);
        item.y = reqNum(raw.y != null ? raw.y : raw.y1, "y", ctx);
        if (comp === "ground") item.deg = num(raw.deg, 90);
      } else {
        const ep = normalizeEndpoints(raw, ctx, 64);
        item.x1 = ep.x1;
        item.y1 = ep.y1;
        item.x2 = ep.x2;
        item.y2 = ep.y2;
      }
    
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
      if (raw.labelOffset != null && Number.isFinite(Number(raw.labelOffset))) {
        item.labelOffset = Number(raw.labelOffset);
      }
      if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) {
        item.labelSize = Number(raw.labelSize);
      }
      if (raw.style != null) item.style = cleanStyle(raw.style, "solid");
      if (comp === "battery") {
        const cells = Math.max(2, Math.min(6, Math.round(num(raw.cells, 2))));
        item.cells = cells;
      }
      if (comp === "cell" || comp === "battery") {
        if (raw.polarity === true) item.polarity = true;
        if (raw.reverse === true) item.reverse = true;
      }
      if (comp === "bulb") {
        item.bulbStyle = raw.bulbStyle === "cross" ? "cross" : "filament";
      }
      if (comp === "ac") {
        item.acStyle = raw.acStyle === "terminals" ? "terminals" : "circle";
      }
      if (comp === "switch") {
        item.closed = raw.closed === true;
        const ways = Math.round(num(raw.ways, 1));
        if (ways === 2 || ways === 3) {
          item.ways = ways;
          item.position = Math.max(0, Math.min(ways - 1, Math.round(num(raw.position, 0))));
          if (Array.isArray(raw.contacts)) item.contacts = raw.contacts.map((c) => String(c));
        }
        if (raw.ganged === true) item.ganged = true;
      }
      if (comp === "rheostat") {
        item.wiperPos = Math.min(0.85, Math.max(0.15, num(raw.wiperPos, 0.5)));
        item.wiperSide = raw.wiperSide === "below" ? "below" : "above";
        item.wiperLead = Math.max(8, num(raw.wiperLead, 18));
        const wl = cleanStr(raw.wiperLabel);
        if (wl) item.wiperLabel = wl;
      }
      if (comp === "ammeter" || comp === "voltmeter" || comp === "galvanometer") {
        const ml = cleanStr(raw.meterLabel);
        if (ml) item.meterLabel = ml;
        if (raw.polarity === true) item.polarity = true;
        if (raw.reverse === true) item.reverse = true;
      }
      if (comp === "transformer") {
        item.primaryTurns = Math.max(2, Math.min(8, Math.round(num(raw.primaryTurns, 4))));
        item.secondaryTurns = Math.max(2, Math.min(8, Math.round(num(raw.secondaryTurns, 4))));
        if (raw.centerTap === true) item.centerTap = true;
        if (raw.dualSecondary === true) item.dualSecondary = true;
        const pl = cleanStr(raw.primaryLabel);
        const sl = cleanStr(raw.secondaryLabel);
        if (pl) item.primaryLabel = pl;
        if (sl) item.secondaryLabel = sl;
      }
      if (comp === "photocell") {
        if (raw.reverse === true) item.reverse = true;
        const cl = cleanStr(raw.cathodeLabel);
        const al = cleanStr(raw.anodeLabel);
        if (cl) item.cathodeLabel = cl;
        if (al) item.anodeLabel = al;
      }
      if (comp === "resistor" && raw.zigzag === true) {
        item.zigzag = true;
      }
      if (comp === "box") {
        item.style = cleanStyle(raw.style, "dashed");
      }
      if (raw.scale != null && Number.isFinite(Number(raw.scale)) && Number(raw.scale) > 0) {
        item.scale = Number(raw.scale);
      }
      return item;
    }
    
    function circuitComponentParts(item) {
      const parts = emptyParts();
      const comp = item.component;
      const sc = num(item.scale, 1);
    
      if (SINGLE_POINT_COMPONENTS.has(comp)) {
        const x = item.x;
        const y = item.y;
        if (comp === "terminal") {
          parts.circles.push({ cx: x, cy: y, r: 3.3 * sc, fill: "paper", strokeMult: 1 });
          if (item.label) {
            const off = num(item.labelOffset, 14);
            const side = String(item.labelSide || "left").toLowerCase();
            const dx = side === "right" ? off : side === "left" ? -off : 0;
            const dy = side === "above" ? -off : side === "below" ? off : 0;
            parts.texts.push({
              x: x + dx,
              y: y + dy,
              text: item.label,
              size: num(item.labelSize, 14),
              anchor: "middle",
              baseline: "middle",
              italicIfPlain: true,
            });
          }
          return parts;
        }
        if (comp === "junction") {
          parts.circles.push({ cx: x, cy: y, r: 2.8 * sc, fill: "ink", strokeMult: 0 });
          if (item.label) {
            const off = num(item.labelOffset, 14);
            parts.texts.push({
              x,
              y: y - off,
              text: item.label,
              size: num(item.labelSize, 14),
              anchor: "middle",
              baseline: "middle",
              italicIfPlain: true,
            });
          }
          return parts;
        }
        // ground / earth symbol
        const rad = num(item.deg, 90) * DEG;
        const tr = frameTransform(x, y, Math.cos(rad), Math.sin(rad));
        const stem = 14 * sc;
        const p0 = tr(0, 0);
        const p1 = tr(stem, 0);
        parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid" });
        const bars = [
          { u: stem, half: 9.5 * sc },
          { u: stem + 4.2 * sc, half: 6.2 * sc },
          { u: stem + 8.4 * sc, half: 3.0 * sc },
        ];
        for (const b of bars) {
          const a = tr(b.u, -b.half);
          const c = tr(b.u, b.half);
          parts.lines.push({ x1: a.x, y1: a.y, x2: c.x, y2: c.y, style: "solid" });
        }
        if (item.label) {
          const lp = tr(stem + 18 * sc, 0);
          parts.texts.push({
            x: lp.x,
            y: lp.y,
            text: item.label,
            size: num(item.labelSize, 13),
            anchor: "middle",
            baseline: "middle",
            italicIfPlain: false,
          });
        }
        return parts;
      }
    
      // Two-terminal component along (x1,y1) -> (x2,y2)
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const totalLen = Math.hypot(dx, dy) || 1;
      const ux = dx / totalLen;
      const uy = dy / totalLen;
      const mx = (item.x1 + item.x2) / 2;
      const my = (item.y1 + item.y2) / 2;
      const tr = frameTransform(mx, my, ux, uy);
    
      let bodyHalf = 18 * sc;
      let labelClear = 18 * sc;
    
      const pushLead = (uStart, uEnd) => {
        if (uEnd - uStart <= 0.25) return;
        const a = tr(uStart, 0);
        const b = tr(uEnd, 0);
        parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid" });
      };
    
      if (
        comp === "resistor" ||
        comp === "varResistor" ||
        comp === "rheostat" ||
        comp === "thermistor" ||
        comp === "fuse" ||
        comp === "box"
      ) {
        const bh = 7 * sc;
        bodyHalf = Math.min(totalLen * 0.42, 18 * sc);
        labelClear = bh + 12;
        if (comp === "resistor" && item.zigzag) {
          const n = 6;
          const pts = [tr(-bodyHalf, 0)];
          for (let i = 0; i < n; i++) {
            const u = -bodyHalf + ((i + 0.5) / n) * (2 * bodyHalf);
            const v = (i % 2 === 0 ? -1 : 1) * bh;
            pts.push(tr(u, v));
          }
          pts.push(tr(bodyHalf, 0));
          parts.polylines.push({ points: pts, closed: false, style: "solid" });
        } else {
          const rectStyle = comp === "box" ? item.style || "dashed" : "solid";
          parts.polygons.push({
            points: [
              tr(-bodyHalf, -bh),
              tr(bodyHalf, -bh),
              tr(bodyHalf, bh),
              tr(-bodyHalf, bh),
            ],
            fill: "paper",
            stroke: "ink",
            style: rectStyle,
          });
          if (comp === "fuse") {
            const a = tr(-bodyHalf, 0);
            const b = tr(bodyHalf, 0);
            parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid" });
          }
          if (comp === "varResistor") {
            // Diagonal piercing arrow bottom-left to top-right (HKDSE standard)
            const s0 = tr(-bodyHalf * 0.72, bh + 6 * sc);
            const s1 = tr(bodyHalf * 0.78, -(bh + 6.5 * sc));
            parts.lines.push({ x1: s0.x, y1: s0.y, x2: s1.x, y2: s1.y, style: "solid" });
            pushOpenArrowHead(parts, s1.x, s1.y, s1.x - s0.x, s1.y - s0.y, 6.5 * sc, 3.2 * sc, 1);
            labelClear = bh + 16 * sc;
          }
          if (comp === "thermistor") {
            // IEC hockey-stick line crossing resistor body
            const p0 = tr(-bodyHalf * 0.85, bh + 5 * sc);
            const p1 = tr(-bodyHalf * 0.45, bh + 5 * sc);
            const p2 = tr(bodyHalf * 0.65, -(bh + 5 * sc));
            parts.polylines.push({ points: [p0, p1, p2], closed: false, style: "solid" });
            labelClear = bh + 15 * sc;
          }
          if (comp === "rheostat") {
            // 3-terminal sliding wiper perpendicular to resistor body
            const wPos = -bodyHalf + num(item.wiperPos, 0.5) * (2 * bodyHalf);
            const wSign = item.wiperSide === "below" ? 1 : -1;
            const wLen = num(item.wiperLead, 18) * sc;
            const tip = tr(wPos, wSign * bh);
            const stemEnd = tr(wPos, wSign * (bh + wLen));
            parts.lines.push({ x1: stemEnd.x, y1: stemEnd.y, x2: tip.x, y2: tip.y, style: "solid" });
            pushFilledArrowHead(parts, tip.x, tip.y, tip.x - stemEnd.x, tip.y - stemEnd.y, 6.5 * sc, 3 * sc);
            if (item.wiperLabel) {
              const wl = tr(wPos + 9 * sc, wSign * (bh + wLen * 0.55));
              parts.texts.push({ x: wl.x, y: wl.y, text: item.wiperLabel, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: true });
            }
            labelClear = bh + (wSign === -1 ? 14 : 12) * sc;
          }
        }
        pushLead(-totalLen / 2, -bodyHalf);
        pushLead(bodyHalf, totalLen / 2);
      } else if (comp === "cell" || comp === "battery") {
        const count = comp === "battery" ? item.cells || 2 : 1;
        const dir = item.reverse ? -1 : 1;
        const plateGap = 5.5 * sc;
        const pairGap = 7.5 * sc;
        const longH = 13.5 * sc;
        const shortH = 7 * sc;
        const span = count * plateGap + (count - 1) * pairGap;
        bodyHalf = span / 2;
        labelClear = longH + 11;
        for (let i = 0; i < count; i++) {
          const u0 = -bodyHalf + i * (plateGap + pairGap);
          const uLong = dir === 1 ? u0 : u0 + plateGap;
          const uShort = dir === 1 ? u0 + plateGap : u0;
          const la = tr(uLong, -longH);
          const lb = tr(uLong, longH);
          parts.lines.push({ x1: la.x, y1: la.y, x2: lb.x, y2: lb.y, style: "solid", strokeMult: 1 });
          const sa = tr(uShort, -shortH);
          const sb = tr(uShort, shortH);
          parts.lines.push({ x1: sa.x, y1: sa.y, x2: sb.x, y2: sb.y, style: "solid", strokeMult: 2.1, cap: "butt" });
          if (i < count - 1) {
            const ga = tr(u0 + plateGap, 0);
            const gb = tr(u0 + plateGap + pairGap, 0);
            parts.lines.push({ x1: ga.x, y1: ga.y, x2: gb.x, y2: gb.y, style: "dashed", strokeMult: 0.9 });
          }
        }
        if (item.polarity) {
          const plusPos = tr(dir === 1 ? -bodyHalf - 7 * sc : bodyHalf + 7 * sc, -longH + 2);
          const minusPos = tr(dir === 1 ? bodyHalf + 7 * sc : -bodyHalf - 7 * sc, -longH + 2);
          parts.texts.push({ x: plusPos.x, y: plusPos.y, text: "+", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
          parts.texts.push({ x: minusPos.x, y: minusPos.y, text: "−", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
        }
        pushLead(-totalLen / 2, -bodyHalf);
        pushLead(bodyHalf, totalLen / 2);
      } else if (comp === "bulb") {
        const r = 13 * sc;
        bodyHalf = r;
        labelClear = r + 11;
        parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1 });
        if (item.bulbStyle === "cross") {
          const d = r * 0.7071;
          const p1 = tr(-d, -d), p2 = tr(d, d), p3 = tr(d, -d), p4 = tr(-d, d);
          parts.lines.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, style: "solid" });
          parts.lines.push({ x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y, style: "solid" });
        } else {
          // HKDSE standard filament loop inside circle
          const loopR = r * 0.42;
          const a = tr(-r, 0), b = tr(-loopR, 0);
          const c = tr(loopR, 0), d = tr(r, 0);
          parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid" });
          parts.lines.push({ x1: c.x, y1: c.y, x2: d.x, y2: d.y, style: "solid" });
          // Semicircle filament arch in local -v (upward for horizontal bulb)
          const pts = [];
          const steps = 16;
          for (let i = 0; i <= steps; i++) {
            const theta = Math.PI - (i / steps) * Math.PI;
            pts.push(tr(Math.cos(theta) * loopR, -Math.sin(theta) * loopR));
          }
          parts.polylines.push({ points: pts, closed: false, style: "solid" });
        }
        pushLead(-totalLen / 2, -bodyHalf);
        pushLead(bodyHalf, totalLen / 2);
      } else if (comp === "ammeter" || comp === "voltmeter" || comp === "galvanometer") {
        const r = 13.5 * sc;
        bodyHalf = r;
        labelClear = r + 11;
        parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1 });
        const glyph = item.meterLabel || (comp === "ammeter" ? "A" : comp === "voltmeter" ? "V" : "G");
        parts.texts.push({
          x: mx,
          y: my,
          text: glyph,
          size: (glyph.length > 1 ? 11.5 : 14) * sc,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
        });
        if (item.polarity) {
          const dir = item.reverse ? -1 : 1;
          const pPos = tr(dir === 1 ? -r - 7 * sc : r + 7 * sc, -9 * sc);
          const mPos = tr(dir === 1 ? r + 7 * sc : -r - 7 * sc, -9 * sc);
          parts.texts.push({ x: pPos.x, y: pPos.y, text: "+", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
          parts.texts.push({ x: mPos.x, y: mPos.y, text: "−", size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
        }
        pushLead(-totalLen / 2, -bodyHalf);
        pushLead(bodyHalf, totalLen / 2);
      } else if (comp === "ac") {
        if (item.acStyle === "terminals") {
          bodyHalf = 13 * sc;
          labelClear = 14 * sc;
          const tL = tr(-bodyHalf, 0);
          const tR = tr(bodyHalf, 0);
          parts.circles.push({ cx: tL.x, cy: tL.y, r: 3 * sc, fill: "paper", strokeMult: 1 });
          parts.circles.push({ cx: tR.x, cy: tR.y, r: 3 * sc, fill: "paper", strokeMult: 1 });
          // Sine wave symbol ~ between terminals
          const wavePts = [];
          for (let i = 0; i <= 16; i++) {
            const t = i / 16;
            const u = (t - 0.5) * 11 * sc;
            const v = -Math.sin(t * Math.PI * 2) * 2.8 * sc;
            wavePts.push(tr(u, v));
          }
          parts.polylines.push({ points: wavePts, closed: false, style: "solid" });
          pushLead(-totalLen / 2, -bodyHalf - 3 * sc);
          pushLead(bodyHalf + 3 * sc, totalLen / 2);
        } else {
          const r = 13.5 * sc;
          bodyHalf = r;
          labelClear = r + 11;
          parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1 });
          const wavePts = [];
          for (let i = 0; i <= 16; i++) {
            const t = i / 16;
            const u = (t - 0.5) * r * 1.15;
            const v = -Math.sin(t * Math.PI * 2) * r * 0.28;
            wavePts.push(tr(u, v));
          }
          parts.polylines.push({ points: wavePts, closed: false, style: "solid" });
          pushLead(-totalLen / 2, -bodyHalf);
          pushLead(bodyHalf, totalLen / 2);
        }
      } else if (comp === "switch") {
        bodyHalf = Math.min(totalLen * 0.36, 14 * sc);
        const termR = 2.8 * sc;
        const ways = item.ways === 2 || item.ways === 3 ? item.ways : 1;
        labelClear = (ways > 1 ? 22 : 16) * sc;
        const drawPole = (vShift) => {
          const tL = tr(-bodyHalf, vShift);
          if (ways === 1) {
            const tR = tr(bodyHalf, vShift);
            if (item.closed) {
              parts.lines.push({ x1: tL.x, y1: tL.y, x2: tR.x, y2: tR.y, style: "solid" });
            } else {
              const leverEnd = tr(bodyHalf * 0.88, vShift - 11.5 * sc);
              parts.lines.push({ x1: tL.x, y1: tL.y, x2: leverEnd.x, y2: leverEnd.y, style: "solid" });
            }
            parts.circles.push({ cx: tL.x, cy: tL.y, r: termR, fill: "paper", strokeMult: 1 });
            parts.circles.push({ cx: tR.x, cy: tR.y, r: termR, fill: "paper", strokeMult: 1 });
            if (vShift === 0) {
              pushLead(-totalLen / 2, -bodyHalf - termR);
              pushLead(bodyHalf + termR, totalLen / 2);
            }
          } else {
            const yOffsets = ways === 2 ? [-10 * sc, 10 * sc] : [-12 * sc, 0, 12 * sc];
            const pos = Math.max(0, Math.min(ways - 1, item.position || 0));
            const target = tr(bodyHalf, vShift + yOffsets[pos]);
            parts.lines.push({ x1: tL.x, y1: tL.y, x2: target.x, y2: target.y, style: "solid" });
            parts.circles.push({ cx: tL.x, cy: tL.y, r: termR, fill: "paper", strokeMult: 1 });
            for (let i = 0; i < yOffsets.length; i++) {
              const ct = tr(bodyHalf, vShift + yOffsets[i]);
              parts.circles.push({ cx: ct.x, cy: ct.y, r: termR, fill: "paper", strokeMult: 1 });
              const leadOut = tr(totalLen / 2, vShift + yOffsets[i]);
              if (totalLen / 2 - (bodyHalf + termR) > 1) {
                const leadIn = tr(bodyHalf + termR, vShift + yOffsets[i]);
                parts.lines.push({ x1: leadIn.x, y1: leadIn.y, x2: leadOut.x, y2: leadOut.y, style: "solid" });
              }
              if (vShift === 0 && Array.isArray(item.contacts) && item.contacts[i]) {
                const cl = tr(bodyHalf + 10 * sc, vShift + yOffsets[i] - 7 * sc);
                parts.texts.push({ x: cl.x, y: cl.y, text: item.contacts[i], size: 11.5, anchor: "middle", baseline: "middle", italicIfPlain: false });
              }
            }
            if (vShift === 0) pushLead(-totalLen / 2, -bodyHalf - termR);
          }
        };
        drawPole(0);
        if (item.ganged) {
          const gap = (ways > 1 ? 30 : 20) * sc;
          drawPole(gap);
          const g0 = tr(0, -4 * sc);
          const g1 = tr(0, gap - 4 * sc);
          parts.lines.push({ x1: g0.x, y1: g0.y, x2: g1.x, y2: g1.y, style: "dashed", strokeMult: 0.85 });
        }
      } else if (comp === "transformer") {
        // Primary coil on -u side, vertical laminated iron core || in center, secondary coil(s) on +u side
        const hh = 24 * sc;
        const coreGap = 3.2 * sc;
        const coilOffset = 7.5 * sc;
        const coilR = 5.5 * sc;
        bodyHalf = coilOffset + coilR + 4 * sc;
        labelClear = hh + 14;
    
        // Laminated iron core bars (||)
        for (const uCore of [-coreGap / 2, coreGap / 2]) {
          const a = tr(uCore, -hh);
          const b = tr(uCore, hh);
          parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 1.25 });
        }
    
        const drawWinding = (sideSign, vTop, vBot, turns) => {
          const uEdge = sideSign * coilOffset;
          const step = (vBot - vTop) / turns;
          const rArc = Math.min(coilR, step * 0.55);
          for (let i = 0; i < turns; i++) {
            const vc = vTop + (i + 0.5) * step;
            const pts = [];
            for (let k = 0; k <= 10; k++) {
              const ang = -Math.PI / 2 + (k / 10) * Math.PI;
              const u = uEdge - sideSign * Math.cos(ang) * rArc;
              const v = vc + Math.sin(ang) * (step * 0.5);
              pts.push(tr(u, v));
            }
            parts.polylines.push({ points: pts, closed: false, style: "solid" });
          }
          // Top & bottom horizontal leads out to ±totalLen/2
          const uOut = sideSign * (totalLen / 2);
          const t0 = tr(uEdge, vTop), t1 = tr(uOut, vTop);
          const b0 = tr(uEdge, vBot), b1 = tr(uOut, vBot);
          parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid" });
          parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid" });
        };
    
        drawWinding(-1, -hh * 0.85, hh * 0.85, item.primaryTurns || 4);
        if (item.dualSecondary) {
          drawWinding(1, -hh * 0.9, -hh * 0.12, Math.max(2, Math.round((item.secondaryTurns || 4) / 2)));
          drawWinding(1, hh * 0.12, hh * 0.9, Math.max(2, Math.round((item.secondaryTurns || 4) / 2)));
        } else {
          drawWinding(1, -hh * 0.85, hh * 0.85, item.secondaryTurns || 4);
          if (item.centerTap) {
            const c0 = tr(coilOffset, 0);
            const c1 = tr(totalLen / 2, 0);
            parts.lines.push({ x1: c0.x, y1: c0.y, x2: c1.x, y2: c1.y, style: "solid" });
            parts.circles.push({ cx: c0.x, cy: c0.y, r: 2.2 * sc, fill: "ink", strokeMult: 0 });
          }
        }
        if (item.primaryLabel) {
          const lp = tr(-coilOffset - 12 * sc, 0);
          parts.texts.push({ x: lp.x, y: lp.y, text: item.primaryLabel, size: 12.5, anchor: "end", baseline: "middle", italicIfPlain: true });
        }
        if (item.secondaryLabel) {
          const lp = tr(coilOffset + 12 * sc, 0);
          parts.texts.push({ x: lp.x, y: lp.y, text: item.secondaryLabel, size: 12.5, anchor: "start", baseline: "middle", italicIfPlain: true });
        }
      } else if (comp === "photocell") {
        const r = 16 * sc;
        const dir = item.reverse ? -1 : 1;
        bodyHalf = r;
        labelClear = r + 12;
        parts.circles.push({ cx: mx, cy: my, r, fill: "paper", strokeMult: 1 });
        // Curved photocathode arc on -dir side
        const cathPts = [];
        const cathR = r * 0.62;
        for (let i = 0; i <= 14; i++) {
          const ang = -Math.PI * 0.36 + (i / 14) * Math.PI * 0.72;
          const u = -dir * Math.cos(ang) * cathR - dir * r * 0.08;
          const v = Math.sin(ang) * cathR;
          cathPts.push(tr(u, v));
        }
        parts.polylines.push({ points: cathPts, closed: false, style: "solid", strokeMult: 1.5 });
        const cLead0 = tr(-dir * r, 0);
        const cLead1 = tr(-dir * (cathR + r * 0.08), 0);
        parts.lines.push({ x1: cLead0.x, y1: cLead0.y, x2: cLead1.x, y2: cLead1.y, style: "solid" });
        // Anode rod/pin on +dir side
        const aLead0 = tr(dir * r, 0);
        const aLead1 = tr(dir * r * 0.32, 0);
        parts.lines.push({ x1: aLead0.x, y1: aLead0.y, x2: aLead1.x, y2: aLead1.y, style: "solid" });
        const aBar0 = tr(dir * r * 0.32, -r * 0.32);
        const aBar1 = tr(dir * r * 0.32, r * 0.32);
        parts.lines.push({ x1: aBar0.x, y1: aBar0.y, x2: aBar1.x, y2: aBar1.y, style: "solid", strokeMult: 1.4 });
        if (item.cathodeLabel) {
          const cl = tr(-dir * r * 0.48, -r * 0.72);
          parts.texts.push({ x: cl.x, y: cl.y, text: item.cathodeLabel, size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
        }
        if (item.anodeLabel) {
          const al = tr(dir * r * 0.45, -r * 0.72);
          parts.texts.push({ x: al.x, y: al.y, text: item.anodeLabel, size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
        }
        pushLead(-totalLen / 2, -bodyHalf);
        pushLead(bodyHalf, totalLen / 2);
      } else if (comp === "capacitor") {
        bodyHalf = 3.5 * sc;
        const hh = 12 * sc;
        labelClear = hh + 11;
        const a1 = tr(-bodyHalf, -hh), a2 = tr(-bodyHalf, hh);
        const b1 = tr(bodyHalf, -hh), b2 = tr(bodyHalf, hh);
        parts.lines.push({ x1: a1.x, y1: a1.y, x2: a2.x, y2: a2.y, style: "solid", strokeMult: 1.25 });
        parts.lines.push({ x1: b1.x, y1: b1.y, x2: b2.x, y2: b2.y, style: "solid", strokeMult: 1.25 });
        pushLead(-totalLen / 2, -bodyHalf);
        pushLead(bodyHalf, totalLen / 2);
      } else if (comp === "diode") {
        bodyHalf = 9 * sc;
        const hh = 9 * sc;
        labelClear = hh + 11;
        parts.polygons.push({
          points: [tr(-bodyHalf, -hh), tr(bodyHalf, 0), tr(-bodyHalf, hh)],
          fill: "paper",
          stroke: "ink",
          style: "solid",
        });
        const b1 = tr(bodyHalf, -hh), b2 = tr(bodyHalf, hh);
        parts.lines.push({ x1: b1.x, y1: b1.y, x2: b2.x, y2: b2.y, style: "solid", strokeMult: 1.2 });
        pushLead(-totalLen / 2, -bodyHalf);
        pushLead(bodyHalf, totalLen / 2);
      }
    
      if (item.label) {
        const sign = resolveSideSign(item.labelSide, ux, uy, -1);
        const dist = num(item.labelOffset, labelClear);
        const lp = tr(0, sign * dist);
        parts.texts.push({
          x: lp.x,
          y: lp.y,
          text: item.label,
          size: num(item.labelSize, 14),
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }
    
    function normalizeWire(raw) {
      const ctx = "addWire";
      let pts = [];
      if (Array.isArray(raw.points) && raw.points.length >= 2) {
        pts = raw.points.map((p, i) => {
          if (Array.isArray(p) && p.length >= 2) {
            return { x: reqNum(p[0], `points[${i}][0]`, ctx), y: reqNum(p[1], `points[${i}][1]`, ctx) };
          }
          if (p && typeof p === "object") {
            return { x: reqNum(p.x, `points[${i}].x`, ctx), y: reqNum(p.y, `points[${i}].y`, ctx) };
          }
          throw new Error(`${ctx}: points[${i}] must be [x,y] or {x,y}`);
        });
      } else if (raw.x1 != null && raw.y1 != null && raw.x2 != null && raw.y2 != null) {
        const x1 = reqNum(raw.x1, "x1", ctx);
        const y1 = reqNum(raw.y1, "y1", ctx);
        const x2 = reqNum(raw.x2, "x2", ctx);
        const y2 = reqNum(raw.y2, "y2", ctx);
        const route = String(raw.route || "direct").toLowerCase();
        if (route === "hv" && Math.abs(x2 - x1) > 1e-6 && Math.abs(y2 - y1) > 1e-6) {
          pts = [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }];
        } else if (route === "vh" && Math.abs(x2 - x1) > 1e-6 && Math.abs(y2 - y1) > 1e-6) {
          pts = [{ x: x1, y: y1 }, { x: x1, y: y2 }, { x: x2, y: y2 }];
        } else {
          pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
        }
      } else {
        throw new Error(`${ctx}: provide points:[[x,y],...] (≥2) or (x1,y1,x2,y2)`);
      }
    
      const item = {
        kind: "wire",
        points: pts,
        style: cleanStyle(raw.style, "solid"),
      };
      copyPhysicsMeta(item, raw);
      if (raw.startDot === true) item.startDot = true;
      if (raw.endDot === true) item.endDot = true;
      if (Array.isArray(raw.dots)) {
        item.dots = raw.dots.map((i) => Number(i)).filter((i) => Number.isInteger(i) && i >= 0 && i < pts.length);
      }
      if (raw.currentArrow != null && raw.currentArrow !== false) {
        if (typeof raw.currentArrow === "object") {
          item.currentArrow = {
            segment: Math.max(0, Math.min(pts.length - 2, Math.floor(num(raw.currentArrow.segment, 0)))),
            t: Math.min(0.9, Math.max(0.1, num(raw.currentArrow.t, 0.5))),
            dir: raw.currentArrow.dir === "reverse" || raw.currentArrow.dir === -1 ? -1 : 1,
            label: cleanStr(raw.currentArrow.label),
            labelSide: raw.currentArrow.labelSide,
          };
        } else {
          const dir = String(raw.currentArrow).toLowerCase() === "reverse" ? -1 : 1;
          item.currentArrow = {
            segment: 0,
            t: 0.5,
            dir,
            label: cleanStr(raw.label),
            labelSide: raw.labelSide,
          };
        }
      }
      return item;
    }
    
    function wireParts(item) {
      const parts = emptyParts();
      const pts = item.points || [];
      if (pts.length < 2) return parts;
      parts.polylines.push({
        points: pts.map((p) => ({ x: p.x, y: p.y })),
        closed: false,
        style: item.style || "solid",
      });
      const dotIdx = new Set(item.dots || []);
      if (item.startDot) dotIdx.add(0);
      if (item.endDot) dotIdx.add(pts.length - 1);
      for (const idx of dotIdx) {
        const p = pts[idx];
        if (p) parts.circles.push({ cx: p.x, cy: p.y, r: 2.8, fill: "ink", strokeMult: 0 });
      }
      if (item.currentArrow) {
        const ca = item.currentArrow;
        const i = Math.max(0, Math.min(pts.length - 2, ca.segment || 0));
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len > 1e-6) {
          const t = ca.t != null ? ca.t : 0.5;
          const mx = a.x + dx * t;
          const my = a.y + dy * t;
          const ux = (dx / len) * (ca.dir === -1 ? -1 : 1);
          const uy = (dy / len) * (ca.dir === -1 ? -1 : 1);
          pushFilledArrowHead(parts, mx + ux * 4, my + uy * 4, ux, uy, 8, 3.2);
          if (ca.label) {
            const sign = resolveSideSign(ca.labelSide, dx / len, dy / len, -1);
            parts.texts.push({
              x: mx + (-dy / len) * sign * 14,
              y: my + (dx / len) * sign * 14,
              text: ca.label,
              size: 14,
              anchor: "middle",
              baseline: "middle",
              italicIfPlain: true,
            });
          }
        }
      }
      return parts;
    }

    // --- mechanics.mjs ---
    /**
     * HKDSE Physics Mechanics & Free-Body Diagram primitives:
     * - vector (force / velocity / acceleration arrows with math labels)
     * - surface (ground / wall / ceiling / inclined plane with 45° diagonal hatch)
     * - block (horizontal or tilted on incline, optional wheels for cart)
     * - pulley (wheel + axle + optional mount bracket)
     * - spring (zigzag or helical coils with lead stubs)
     */
    
    
    function normalizeVector(raw) {
      const ctx = "addVector";
      let x1;
      let y1;
      let x2;
      let y2;
      if (raw.x1 != null && raw.y1 != null && raw.x2 != null && raw.y2 != null) {
        x1 = reqNum(raw.x1, "x1", ctx);
        y1 = reqNum(raw.y1, "y1", ctx);
        x2 = reqNum(raw.x2, "x2", ctx);
        y2 = reqNum(raw.y2, "y2", ctx);
      } else if (raw.x != null && raw.y != null) {
        x1 = reqNum(raw.x, "x", ctx);
        y1 = reqNum(raw.y, "y", ctx);
        if (raw.dx != null || raw.dy != null) {
          x2 = x1 + num(raw.dx, 0);
          y2 = y1 + num(raw.dy, 0);
        } else {
          const length = reqNum(raw.length != null ? raw.length : 60, "length", ctx);
          if (!(length > 1e-6)) throw new Error(`${ctx}: length must be > 0`);
          const deg = num(raw.deg != null ? raw.deg : raw.angleDeg, 0);
          x2 = x1 + Math.cos(deg * DEG) * length;
          y2 = y1 + Math.sin(deg * DEG) * length;
        }
      } else {
        throw new Error(`${ctx}: provide (x1,y1,x2,y2) or (x,y,length,deg)`);
      }
      if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) {
        throw new Error(`${ctx}: vector length must be > 0`);
      }
      const item = {
        kind: "vector",
        x1,
        y1,
        x2,
        y2,
        style: cleanStyle(raw.style, "solid"),
        headStyle:
          raw.headStyle === "open" || raw.headStyle === "double" ? raw.headStyle : "filled",
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.labelPos === "mid" || raw.labelPos === "side" || raw.labelPos === "tip" || raw.labelPos === "start") {
        item.labelPos = raw.labelPos;
      }
      if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
      if (raw.labelOx != null && Number.isFinite(Number(raw.labelOx))) item.labelOx = Number(raw.labelOx);
      if (raw.labelOy != null && Number.isFinite(Number(raw.labelOy))) item.labelOy = Number(raw.labelOy);
      if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
      if (raw.headSize != null && Number.isFinite(Number(raw.headSize))) item.headSize = Number(raw.headSize);
      if (raw.rotateLabel === true) item.rotateLabel = true;
      return item;
    }
    
    function vectorParts(item) {
      const parts = emptyParts();
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const headLen = num(item.headSize, 9);
      const headHalf = headLen * 0.4;
    
      if (item.headStyle === "open") {
        parts.lines.push({ x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2, style: item.style });
        pushOpenArrowHead(parts, item.x2, item.y2, ux, uy, headLen, headHalf * 1.1);
      } else if (item.headStyle === "double") {
        // Double arrowhead near tip (acceleration / velocity convention)
        const trim = Math.min(headLen * 0.7, len * 0.4);
        parts.lines.push({
          x1: item.x1,
          y1: item.y1,
          x2: item.x2 - ux * trim,
          y2: item.y2 - uy * trim,
          style: item.style,
        });
        pushFilledArrowHead(parts, item.x2, item.y2, ux, uy, headLen, headHalf);
        if (len > headLen * 2.2) {
          pushFilledArrowHead(parts, item.x2 - ux * (headLen * 0.85), item.y2 - uy * (headLen * 0.85), ux, uy, headLen, headHalf);
        }
      } else {
        const trim = Math.min(headLen * 0.72, len * 0.45);
        parts.lines.push({
          x1: item.x1,
          y1: item.y1,
          x2: item.x2 - ux * trim,
          y2: item.y2 - uy * trim,
          style: item.style,
        });
        pushFilledArrowHead(parts, item.x2, item.y2, ux, uy, headLen, headHalf);
      }
    
      if (item.label) {
        const pos = item.labelPos || "tip";
        let lx;
        let ly;
        if (pos === "mid" || pos === "side") {
          const sign = resolveSideSign(item.labelSide, ux, uy, -1);
          lx = (item.x1 + item.x2) / 2 + (-uy) * sign * 14;
          ly = (item.y1 + item.y2) / 2 + ux * sign * 14;
        } else if (pos === "start") {
          lx = item.x1 - ux * 14;
          ly = item.y1 - uy * 14;
        } else {
          // tip: extend past tip along arrow direction
          lx = item.x2 + ux * 14;
          ly = item.y2 + uy * 14;
        }
        if (item.labelOx != null) lx += item.labelOx;
        if (item.labelOy != null) ly += item.labelOy;
        let rotate = 0;
        if (item.rotateLabel) {
          let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
          if (deg > 90) deg -= 180;
          if (deg < -90) deg += 180;
          rotate = deg;
        }
        parts.texts.push({
          x: lx,
          y: ly,
          text: item.label,
          size: num(item.labelSize, 14),
          anchor: "middle",
          baseline: "middle",
          rotate,
          italicIfPlain: true,
        });
      }
      return parts;
    }
    
    function normalizeSurface(raw) {
      const ctx = "addSurface";
      const ep = normalizeEndpoints(raw, ctx, 180);
      const item = {
        kind: "surface",
        x1: ep.x1,
        y1: ep.y1,
        x2: ep.x2,
        y2: ep.y2,
        hatchSide: raw.hatchSide != null ? raw.hatchSide : "below",
        hatchSpacing: Math.max(3, num(raw.hatchSpacing, 8)),
        hatchLen: Math.max(2, num(raw.hatchLen, 7)),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
      if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
      return item;
    }
    
    function surfaceParts(item) {
      const parts = emptyParts();
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      parts.lines.push({ x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2, style: "solid", strokeMult: 1.15 });
    
      const sign = resolveSideSign(item.hatchSide, ux, uy, 1);
      const nx = -uy * sign;
      const ny = ux * sign;
      const spacing = num(item.hatchSpacing, 8);
      const hLen = num(item.hatchLen, 7);
      // 45° slanted ticks into the solid backing
      const hx = (nx - ux) * 0.7071 * hLen;
      const hy = (ny - uy) * 0.7071 * hLen;
      for (let d = spacing * 0.6; d <= len - 1; d += spacing) {
        const px = item.x1 + ux * d;
        const py = item.y1 + uy * d;
        parts.lines.push({
          x1: px,
          y1: py,
          x2: px + hx,
          y2: py + hy,
          style: "solid",
          strokeMult: 0.72,
        });
      }
      if (item.label) {
        const lSign = resolveSideSign(item.labelSide, ux, uy, sign);
        const lOff = lSign === sign ? hLen + 12 : 14;
        parts.texts.push({
          x: (item.x1 + item.x2) / 2 + (-uy) * lSign * lOff,
          y: (item.y1 + item.y2) / 2 + ux * lSign * lOff,
          text: item.label,
          size: num(item.labelSize, 13),
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
        });
      }
      return parts;
    }
    
    function normalizeBlock(raw) {
      const ctx = "addBlock";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const w = Math.max(4, num(raw.w != null ? raw.w : raw.width, 48));
      const h = Math.max(4, num(raw.h != null ? raw.h : raw.height, 32));
      const item = {
        kind: "block",
        x,
        y,
        w,
        h,
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        anchor: raw.anchor === "bottom" ? "bottom" : "center",
        fill: raw.fill === "gray" || raw.fill === "none" ? raw.fill : "paper",
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
      if (raw.rotateLabel === false) item.rotateLabel = false;
      if (raw.wheels === true) item.wheels = true;
      if (raw.style != null) item.style = cleanStyle(raw.style, "solid");
      return item;
    }
    
    function blockParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const hw = item.w / 2;
      const hh = item.h / 2;
      const cyOff = item.anchor === "bottom" ? -hh : 0;
      const tr = frameTransform(item.x, item.y, cos, sin);
    
      const corners = [
        tr(-hw, cyOff - hh),
        tr(hw, cyOff - hh),
        tr(hw, cyOff + hh),
        tr(-hw, cyOff + hh),
      ];
      parts.polygons.push({
        points: corners,
        fill: item.fill || "paper",
        stroke: "ink",
        style: item.style || "solid",
      });
    
      if (item.wheels) {
        const wr = Math.min(8, Math.max(4.5, item.h * 0.28));
        const wx = hw * 0.58;
        const wy = cyOff + hh + wr;
        const wl = tr(-wx, wy);
        const wrp = tr(wx, wy);
        parts.circles.push({ cx: wl.x, cy: wl.y, r: wr, fill: "paper", strokeMult: 1 });
        parts.circles.push({ cx: wrp.x, cy: wrp.y, r: wr, fill: "paper", strokeMult: 1 });
      }
    
      if (item.label) {
        const c = tr(0, cyOff);
        let rot = item.rotateLabel === false ? 0 : num(item.deg, 0);
        if (rot > 90) rot -= 180;
        if (rot < -90) rot += 180;
        parts.texts.push({
          x: c.x,
          y: c.y,
          text: item.label,
          size: num(item.labelSize, 13),
          anchor: "middle",
          baseline: "middle",
          rotate: rot,
          italicIfPlain: false,
        });
      }
      return parts;
    }
    
    function normalizePulley(raw) {
      const ctx = "addPulley";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const r = Math.max(4, num(raw.r != null ? raw.r : raw.radius, 16));
      const item = { kind: "pulley", x, y, r };
      copyPhysicsMeta(item, raw);
      if (raw.mountDeg != null && Number.isFinite(Number(raw.mountDeg))) {
        item.mountDeg = Number(raw.mountDeg);
        item.mountLen = Math.max(r + 4, num(raw.mountLen, r * 1.9));
      }
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function pulleyParts(item) {
      const parts = emptyParts();
      const { x, y, r } = item;
      if (item.mountDeg != null) {
        const rad = item.mountDeg * DEG;
        const mLen = num(item.mountLen, r * 1.9);
        const mx = x + Math.cos(rad) * mLen;
        const my = y + Math.sin(rad) * mLen;
        parts.lines.push({ x1: x, y1: y, x2: mx, y2: my, style: "solid", strokeMult: 1.3 });
      }
      parts.circles.push({ cx: x, cy: y, r, fill: "paper", strokeMult: 1 });
      parts.circles.push({ cx: x, cy: y, r: Math.max(2, r * 0.16), fill: "ink", strokeMult: 0 });
      if (item.label) {
        parts.texts.push({
          x,
          y: y - r - 12,
          text: item.label,
          size: 13,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }
    
    function normalizeSpring(raw) {
      const ctx = "addSpring";
      const ep = normalizeEndpoints(raw, ctx, 96);
      const item = {
        kind: "spring",
        x1: ep.x1,
        y1: ep.y1,
        x2: ep.x2,
        y2: ep.y2,
        coils: Math.max(2, Math.min(20, Math.round(num(raw.coils, 7)))),
        amplitude: Math.max(2, num(raw.amplitude, 8)),
        lead: Math.max(0, num(raw.lead, 12)),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = raw.labelSide;
      return item;
    }
    
    function springParts(item) {
      const parts = emptyParts();
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const tr = frameTransform(item.x1, item.y1, ux, uy);
      const lead = Math.min(item.lead, len * 0.25);
      const bodyLen = len - 2 * lead;
      const coils = item.coils || 7;
      const amp = item.amplitude || 8;
      const pts = [tr(0, 0), tr(lead, 0)];
      const peaks = coils * 2;
      for (let i = 0; i < peaks; i++) {
        const u = lead + ((i + 0.5) / peaks) * bodyLen;
        const v = (i % 2 === 0 ? -1 : 1) * amp;
        pts.push(tr(u, v));
      }
      pts.push(tr(len - lead, 0), tr(len, 0));
      parts.polylines.push({ points: pts, closed: false, style: "solid" });
      if (item.label) {
        const sign = resolveSideSign(item.labelSide, ux, uy, -1);
        const lp = tr(len / 2, sign * (amp + 13));
        parts.texts.push({
          x: lp.x,
          y: lp.y,
          text: item.label,
          size: 14,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }

    // --- optics-waves.mjs ---
    /**
     * HKDSE Physics Optics & Waves primitives:
     * - lens / mirror (convex outward arrows, concave inward V-notches, plane mirror, principal axis, F/F' ticks)
     * - ray (polyline with mid-segment arrowheads, solid real / dashed virtual extensions)
     * - wave (traveling sinusoidal wave or standing wave with dashed opposite-phase envelope + axis)
     * - slits / grating (single slit, double slit, diffraction grating barrier)
     */
    
    
    const LENS_TYPES = new Set([
      "convex",
      "concave",
      "unknown",
      "biconvex",
      "biconcave",
      "planeMirror",
      "convexMirror",
      "concaveMirror",
    ]);
    
    function normalizeLens(raw) {
      const ctx = "addLens";
      const lensType = String(raw.lensType || raw.type || raw.subtype || "convex").trim();
      if (!LENS_TYPES.has(lensType)) {
        throw new Error(`${ctx}: unknown lensType "${lensType}". Allowed: ${[...LENS_TYPES].join(", ")}`);
      }
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const height = Math.max(24, num(raw.height != null ? raw.height : raw.h, 120));
      const item = {
        kind: "lens",
        lensType,
        x,
        y,
        height,
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        showAxis:
          raw.showAxis != null
            ? !!raw.showAxis
            : lensType === "convex" ||
              lensType === "concave" ||
              lensType === "unknown" ||
              lensType === "biconvex" ||
              lensType === "biconcave" ||
              (raw.focalLength != null && Number.isFinite(Number(raw.focalLength)) && Number(raw.focalLength) > 0),
        axisLen: Math.max(40, num(raw.axisLen, 260)),
      };
      copyPhysicsMeta(item, raw);
      if (raw.focalLength != null && Number.isFinite(Number(raw.focalLength)) && Number(raw.focalLength) > 0) {
        item.focalLength = Number(raw.focalLength);
      }
      if (Array.isArray(raw.focalLabels) && raw.focalLabels.length >= 2) {
        item.focalLabels = [String(raw.focalLabels[0]), String(raw.focalLabels[1])];
      } else if (raw.focalLabel != null && String(raw.focalLabel) !== "") {
        item.focalLabels = [String(raw.focalLabel), `${raw.focalLabel}'`];
      }
      if (raw.showFocalLabels === false) item.showFocalLabels = false;
      const axisLabel = cleanStr(raw.axisLabel);
      if (axisLabel) item.axisLabel = axisLabel;
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.mirrorSide === "left" || raw.mirrorSide === "right") item.mirrorSide = raw.mirrorSide;
      if (raw.style != null) item.style = cleanStyle(raw.style, "solid");
      if (raw.object && typeof raw.object === "object") {
        const u = Number(raw.object.u != null ? raw.object.u : raw.object.dist);
        const h = Number(raw.object.h != null ? raw.object.h : raw.object.height);
        if (Number.isFinite(u) && Number.isFinite(h) && Math.abs(h) > 1e-6) {
          item.object = { u, h, label: cleanStr(raw.object.label) || "O" };
        }
      }
      if (raw.image && typeof raw.image === "object") {
        const v = Number(raw.image.v != null ? raw.image.v : raw.image.dist);
        const h = Number(raw.image.h != null ? raw.image.h : raw.image.height);
        if (Number.isFinite(v) && Number.isFinite(h) && Math.abs(h) > 1e-6) {
          item.image = { v, h, virtual: raw.image.virtual === true, label: cleanStr(raw.image.label) || "I" };
        }
      }
      return item;
    }
    
    function lensParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      // Local u = along principal axis (rightward for deg=0), v = along lens (downward for deg=0)
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const hh = item.height / 2;
    
      if (item.showAxis) {
        const halfAxis = item.axisLen / 2;
        const aL = tr(-halfAxis, 0);
        const aR = tr(halfAxis, 0);
        parts.lines.push({ x1: aL.x, y1: aL.y, x2: aR.x, y2: aR.y, style: "solid", strokeMult: 0.85 });
        if (item.axisLabel) {
          const lp = tr(halfAxis + 22, 0);
          parts.texts.push({
            x: lp.x,
            y: lp.y,
            text: item.axisLabel,
            size: 13,
            anchor: "start",
            baseline: "middle",
            italicIfPlain: false,
          });
        }
        if (item.focalLength) {
          const f = item.focalLength;
          const labels = item.focalLabels || ["F", "F'"];
          for (const [sign, text] of [[-1, labels[0]], [1, labels[1]]]) {
            const t0 = tr(sign * f, -4);
            const t1 = tr(sign * f, 4);
            parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid", strokeMult: 0.9 });
            if (item.showFocalLabels !== false && text) {
              const fp = tr(sign * f, 15);
              parts.texts.push({
                x: fp.x,
                y: fp.y,
                text,
                size: 14,
                anchor: "middle",
                baseline: "middle",
                italicIfPlain: true,
              });
            }
          }
        }
      }
    
      const top = tr(0, -hh);
      const bot = tr(0, hh);
      if (item.lensType === "convex") {
        parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: "solid", strokeMult: 1.05 });
        // Outward open arrowheads at top & bottom (exact HKDSE standard)
        const upDir = tr(0, -1);
        const dnDir = tr(0, 1);
        pushOpenArrowHead(parts, top.x, top.y, upDir.x - item.x, upDir.y - item.y, 9, 5.5, 1.05);
        pushOpenArrowHead(parts, bot.x, bot.y, dnDir.x - item.x, dnDir.y - item.y, 9, 5.5, 1.05);
      } else if (item.lensType === "concave") {
        parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: "solid", strokeMult: 1.05 });
        // Inward open V-notches at top & bottom (exact HKDSE standard)
        const dnDir = tr(0, 1);
        const upDir = tr(0, -1);
        pushOpenArrowHead(parts, top.x, top.y, dnDir.x - item.x, dnDir.y - item.y, 9, 5.5, 1.05);
        pushOpenArrowHead(parts, bot.x, bot.y, upDir.x - item.x, upDir.y - item.y, 9, 5.5, 1.05);
      } else if (item.lensType === "unknown") {
        parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: item.style || "solid", strokeMult: 1.05 });
      } else if (item.lensType === "biconvex" || item.lensType === "biconcave") {
        const thick = Math.min(18, hh * 0.28);
        const waist = Math.max(3, thick * 0.35);
        const steps = 16;
        const poly = [];
        for (let i = 0; i <= steps; i++) {
          const s = -1 + (2 * i) / steps;
          const u = item.lensType === "biconvex" ? thick * (1 - s * s) : waist + (thick - waist) * s * s;
          poly.push(tr(u, s * hh));
        }
        for (let i = steps; i >= 0; i--) {
          const s = -1 + (2 * i) / steps;
          const u = item.lensType === "biconvex" ? -thick * (1 - s * s) : -(waist + (thick - waist) * s * s);
          poly.push(tr(u, s * hh));
        }
        parts.polygons.push({ points: poly, fill: "gray", stroke: "ink", style: "solid", strokeMult: 1 });
      } else if (item.lensType === "planeMirror") {
        parts.lines.push({ x1: top.x, y1: top.y, x2: bot.x, y2: bot.y, style: "solid", strokeMult: 1.15 });
        const side = item.mirrorSide === "left" ? -1 : 1;
        for (let v = -hh + 5; v <= hh - 3; v += 8) {
          const a = tr(0, v);
          const b = tr(side * 6, v + 5);
          parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.72 });
        }
      } else {
        // convexMirror or concaveMirror: curved reflective arc + back hatch
        const bulge = (item.lensType === "convexMirror" ? -1 : 1) * Math.min(18, hh * 0.22);
        const pts = [];
        const steps = 20;
        for (let i = 0; i <= steps; i++) {
          const s = -1 + (2 * i) / steps;
          const u = bulge * (1 - s * s);
          pts.push(tr(u, s * hh));
        }
        parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.15 });
        const side = item.mirrorSide === "left" ? -1 : 1;
        for (let i = 1; i < steps; i += 2) {
          const p = pts[i];
          const b = { x: p.x + Math.cos(rad) * side * 6 - Math.sin(rad) * 4, y: p.y + Math.sin(rad) * side * 6 + Math.cos(rad) * 4 };
          parts.lines.push({ x1: p.x, y1: p.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.72 });
        }
      }
    
      if (item.object) {
        const ob = item.object;
        const b = tr(-ob.u, 0);
        const t = tr(-ob.u, -ob.h);
        parts.lines.push({ x1: b.x, y1: b.y, x2: t.x, y2: t.y, style: "solid", strokeMult: 1.25 });
        pushFilledArrowHead(parts, t.x, t.y, t.x - b.x, t.y - b.y, 7.5, 3.2);
        if (ob.label) {
          const lp = tr(-ob.u, ob.h >= 0 ? -ob.h - 13 : -ob.h + 13);
          parts.texts.push({ x: lp.x, y: lp.y, text: ob.label, size: 13.5, anchor: "middle", baseline: "middle", italicIfPlain: true });
        }
      }
      if (item.image) {
        const im = item.image;
        const b = tr(im.v, 0);
        const t = tr(im.v, -im.h);
        parts.lines.push({ x1: b.x, y1: b.y, x2: t.x, y2: t.y, style: im.virtual ? "dashed" : "solid", strokeMult: 1.2 });
        pushOpenArrowHead(parts, t.x, t.y, t.x - b.x, t.y - b.y, 7.5, 3.4, 1.1);
        if (im.label) {
          const lp = tr(im.v, im.h >= 0 ? -im.h - 13 : -im.h + 13);
          parts.texts.push({ x: lp.x, y: lp.y, text: im.label, size: 13.5, anchor: "middle", baseline: "middle", italicIfPlain: true });
        }
      }
    
      if (item.label) {
        const lp = tr(0, -hh - 14);
        parts.texts.push({
          x: lp.x,
          y: lp.y,
          text: item.label,
          size: 13,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
        });
      }
      return parts;
    }
    
    function normalizeRay(raw) {
      const ctx = "addRay";
      let pts = [];
      if (Array.isArray(raw.points) && raw.points.length >= 2) {
        pts = raw.points.map((p, i) => {
          if (Array.isArray(p) && p.length >= 2) {
            return { x: reqNum(p[0], `points[${i}][0]`, ctx), y: reqNum(p[1], `points[${i}][1]`, ctx) };
          }
          if (p && typeof p === "object") {
            return { x: reqNum(p.x, `points[${i}].x`, ctx), y: reqNum(p.y, `points[${i}].y`, ctx) };
          }
          throw new Error(`${ctx}: points[${i}] must be [x,y] or {x,y}`);
        });
      } else if (raw.x1 != null && raw.y1 != null && raw.x2 != null && raw.y2 != null) {
        pts = [
          { x: reqNum(raw.x1, "x1", ctx), y: reqNum(raw.y1, "y1", ctx) },
          { x: reqNum(raw.x2, "x2", ctx), y: reqNum(raw.y2, "y2", ctx) },
        ];
      } else {
        throw new Error(`${ctx}: provide points:[[x,y],...] (≥2) or (x1,y1,x2,y2)`);
      }
      const style = cleanStyle(raw.style, "solid");
      const showArrow = raw.showArrow != null ? !!raw.showArrow : style === "solid";
      const item = {
        kind: "ray",
        points: pts,
        style,
        showArrow,
        arrowT: Math.min(0.92, Math.max(0.08, num(raw.arrowT, 0.5))),
        arrowCount: raw.arrowCount === 2 ? 2 : 1,
        arrowStyle: raw.arrowStyle === "filled" ? "filled" : "open",
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.labelPos === "start" || raw.labelPos === "mid" || raw.labelPos === "end") {
        item.labelPos = raw.labelPos;
      }
      if (raw.labelOx != null && Number.isFinite(Number(raw.labelOx))) item.labelOx = Number(raw.labelOx);
      if (raw.labelOy != null && Number.isFinite(Number(raw.labelOy))) item.labelOy = Number(raw.labelOy);
      if (raw.labelSize != null && Number.isFinite(Number(raw.labelSize))) item.labelSize = Number(raw.labelSize);
      if (raw.curved === true) item.curved = true;
      if (raw.wavy === true) {
        item.wavy = true;
        item.wavelength = Math.max(4, num(raw.wavelength, 10));
        item.amplitude = Math.max(1.5, num(raw.amplitude, 3.5));
      }
      return item;
    }
    
    function sampleRaySpline(pts, subdiv = 14) {
      if (pts.length <= 2) return pts.slice();
      const out = [];
      const n = pts.length;
      for (let i = 0; i < n - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(n - 1, i + 2)];
        const m1x = 0.5 * (p2.x - p0.x);
        const m1y = 0.5 * (p2.y - p0.y);
        const m2x = 0.5 * (p3.x - p1.x);
        const m2y = 0.5 * (p3.y - p1.y);
        for (let k = 0; k < subdiv; k++) {
          const t = k / subdiv;
          const t2 = t * t;
          const t3 = t2 * t;
          const h00 = 2 * t3 - 3 * t2 + 1;
          const h10 = t3 - 2 * t2 + t;
          const h01 = -2 * t3 + 3 * t2;
          const h11 = t3 - t2;
          out.push({
            x: h00 * p1.x + h10 * m1x + h01 * p2.x + h11 * m2x,
            y: h00 * p1.y + h10 * m1y + h01 * p2.y + h11 * m2y,
          });
        }
      }
      out.push(pts[n - 1]);
      return out;
    }
    
    function rayParts(item) {
      const parts = emptyParts();
      const pts = item.points || [];
      if (pts.length < 2) return parts;
    
      if (item.wavy) {
        const wl = num(item.wavelength, 10);
        const amp = num(item.amplitude, 3.5);
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy);
          if (len < 2) continue;
          const ux = dx / len;
          const uy = dy / len;
          const nx = -uy;
          const ny = ux;
          const leadEnd = Math.min(8, len * 0.2);
          const waveLen = Math.max(0, len - leadEnd);
          const steps = Math.max(24, Math.round((waveLen / wl) * 12));
          const wPts = [];
          for (let k = 0; k <= steps; k++) {
            const s = (k / steps) * waveLen;
            const off = Math.sin((s / wl) * Math.PI * 2) * amp * Math.sin(Math.min(1, s / (wl * 0.5)) * (Math.PI / 2));
            wPts.push({ x: a.x + ux * s + nx * off, y: a.y + uy * s + ny * off });
          }
          wPts.push({ x: b.x, y: b.y });
          parts.polylines.push({ points: wPts, closed: false, style: item.style || "solid" });
          if (item.showArrow && i === pts.length - 2) {
            pushFilledArrowHead(parts, b.x, b.y, ux, uy, 8, 3.2);
          }
        }
      } else if (item.curved && pts.length >= 3) {
        const smooth = sampleRaySpline(pts, 14);
        parts.polylines.push({ points: smooth, closed: false, style: item.style || "solid" });
        if (item.showArrow && smooth.length >= 3) {
          const t = num(item.arrowT, 0.5);
          const idx = Math.max(1, Math.min(smooth.length - 2, Math.round(t * (smooth.length - 1))));
          const p = smooth[idx];
          const dx = smooth[idx + 1].x - smooth[idx - 1].x;
          const dy = smooth[idx + 1].y - smooth[idx - 1].y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          if (item.arrowStyle === "filled") {
            pushFilledArrowHead(parts, p.x + ux * 3, p.y + uy * 3, ux, uy, 8, 3.2);
          } else {
            pushOpenArrowHead(parts, p.x + ux * 3, p.y + uy * 3, ux, uy, 7.5, 3.6);
          }
        }
      } else {
        parts.polylines.push({
          points: pts.map((p) => ({ x: p.x, y: p.y })),
          closed: false,
          style: item.style || "solid",
        });
    
        if (item.showArrow) {
          const t = num(item.arrowT, 0.5);
          const count = item.arrowCount === 2 ? 2 : 1;
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i];
            const b = pts[i + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy);
            if (len < 10) continue;
            const ux = dx / len;
            const uy = dy / len;
            const offsets = count === 2 ? [-3.5, 3.5] : [0];
            for (const off of offsets) {
              const tx = a.x + dx * t + ux * off;
              const ty = a.y + dy * t + uy * off;
              if (item.arrowStyle === "filled") {
                pushFilledArrowHead(parts, tx + ux * 3, ty + uy * 3, ux, uy, 8, 3.2);
              } else {
                pushOpenArrowHead(parts, tx + ux * 3, ty + uy * 3, ux, uy, 7.5, 3.6);
              }
            }
          }
        }
      }
    
      if (item.label) {
        const pos = item.labelPos || "end";
        let lx;
        let ly;
        if (pos === "start") {
          const a = pts[0], b = pts[1];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          lx = a.x - ((b.x - a.x) / len) * 14;
          ly = a.y - ((b.y - a.y) / len) * 14;
        } else if (pos === "mid") {
          const m = Math.floor((pts.length - 1) / 2);
          const a = pts[m], b = pts[m + 1];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          lx = (a.x + b.x) / 2 + (-(b.y - a.y) / len) * -14;
          ly = (a.y + b.y) / 2 + ((b.x - a.x) / len) * -14;
        } else {
          const a = pts[pts.length - 2], b = pts[pts.length - 1];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          lx = b.x + ((b.x - a.x) / len) * 14;
          ly = b.y + ((b.y - a.y) / len) * 14;
        }
        if (item.labelOx != null) lx += item.labelOx;
        if (item.labelOy != null) ly += item.labelOy;
        parts.texts.push({
          x: lx,
          y: ly,
          text: item.label,
          size: num(item.labelSize, 14),
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }
    
    function normalizeWave(raw) {
      const ctx = "addWave";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const length = Math.max(16, num(raw.length, 180));
      const amplitude = Math.max(2, num(raw.amplitude, 22));
      const cycles = Math.max(0.25, num(raw.cycles, 1.5));
      const item = {
        kind: "wave",
        x,
        y,
        length,
        amplitude,
        cycles,
        phaseDeg: num(raw.phaseDeg, 0),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        mode: raw.mode === "standing" ? "standing" : "traveling",
        showAxis: raw.showAxis !== false,
        showEnvelope: raw.showEnvelope !== false,
        style: cleanStyle(raw.style, "solid"),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.showDirection === true) item.showDirection = true;
      return item;
    }
    
    function waveParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const { length, amplitude, cycles } = item;
      const phase = num(item.phaseDeg, 0) * DEG;
    
      if (item.showAxis) {
        const a = tr(0, 0);
        const b = tr(length, 0);
        parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "dashed", strokeMult: 0.78 });
      }
    
      const samples = Math.max(48, Math.round(cycles * 40));
      const pts1 = [];
      const pts2 = [];
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const u = t * length;
        const ang = t * cycles * Math.PI * 2 + phase;
        const v = -Math.sin(ang) * amplitude;
        pts1.push(tr(u, v));
        if (item.mode === "standing" && item.showEnvelope) {
          pts2.push(tr(u, -v));
        }
      }
      parts.polylines.push({ points: pts1, closed: false, style: item.style || "solid" });
      if (pts2.length) {
        parts.polylines.push({ points: pts2, closed: false, style: "dashed", strokeMult: 0.85 });
      }
    
      if (item.showDirection) {
        const d0 = tr(length * 0.35, -amplitude - 14);
        const d1 = tr(length * 0.65, -amplitude - 14);
        parts.lines.push({ x1: d0.x, y1: d0.y, x2: d1.x, y2: d1.y, style: "solid" });
        pushFilledArrowHead(parts, d1.x, d1.y, d1.x - d0.x, d1.y - d0.y, 7.5, 3);
      }
    
      if (item.label) {
        const lp = tr(length / 2, -amplitude - (item.showDirection ? 26 : 14));
        parts.texts.push({
          x: lp.x,
          y: lp.y,
          text: item.label,
          size: 13,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
        });
      }
      return parts;
    }
    
    function normalizeSlits(raw) {
      const ctx = "addSlits";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const slitType =
        raw.slitType === "single" || raw.slitType === "grating" || raw.slitType === "double"
          ? raw.slitType
          : raw.type === "single" || raw.type === "grating" || raw.type === "double"
            ? raw.type
            : "double";
      const item = {
        kind: "slits",
        slitType,
        x,
        y,
        height: Math.max(24, num(raw.height != null ? raw.height : raw.h, 90)),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        slitWidth: Math.max(2, num(raw.slitWidth, slitType === "grating" ? 3 : 8)),
        slitGap: Math.max(4, num(raw.slitGap, slitType === "grating" ? 6 : 22)),
        slitCount: Math.max(3, Math.min(25, Math.round(num(raw.slitCount, 9)))),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (Array.isArray(raw.slitLabels)) item.slitLabels = raw.slitLabels.map((s) => String(s));
      return item;
    }
    
    function slitsParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const hh = item.height / 2;
      const sw = item.slitWidth;
    
      let openings = [];
      if (item.slitType === "single") {
        openings = [[-sw / 2, sw / 2]];
      } else if (item.slitType === "double") {
        const c = item.slitGap / 2;
        openings = [
          [-c - sw / 2, -c + sw / 2],
          [c - sw / 2, c + sw / 2],
        ];
      } else {
        // diffraction grating: dense vertical dashes along barrier
        const n = item.slitCount || 9;
        const pitch = item.height / (n + 1);
        const halfOpen = Math.min(sw / 2, pitch * 0.35);
        for (let i = 1; i <= n; i++) {
          const center = -hh + i * pitch;
          openings.push([center - halfOpen, center + halfOpen]);
        }
      }
    
      // Emit opaque barrier segments between [-hh, hh] excluding openings
      let cur = -hh;
      for (const [o0, o1] of openings) {
        const a = Math.max(-hh, Math.min(hh, o0));
        const b = Math.max(-hh, Math.min(hh, o1));
        if (a - cur > 0.5) {
          const p0 = tr(0, cur);
          const p1 = tr(0, a);
          parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 1.8, cap: "butt" });
        }
        cur = Math.max(cur, b);
      }
      if (hh - cur > 0.5) {
        const p0 = tr(0, cur);
        const p1 = tr(0, hh);
        parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 1.8, cap: "butt" });
      }
    
      if (Array.isArray(item.slitLabels)) {
        for (let i = 0; i < Math.min(openings.length, item.slitLabels.length); i++) {
          const mid = (openings[i][0] + openings[i][1]) / 2;
          const lp = tr(-16, mid);
          parts.texts.push({
            x: lp.x,
            y: lp.y,
            text: item.slitLabels[i],
            size: 13,
            anchor: "middle",
            baseline: "middle",
            italicIfPlain: true,
          });
        }
      }
      if (item.label) {
        const lp = tr(0, hh + 16);
        parts.texts.push({
          x: lp.x,
          y: lp.y,
          text: item.label,
          size: 13,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
        });
      }
      return parts;
    }
    
    /** Stylized HKDSE side-profile observer eye icon pointing along `deg` (0° = looking right). */
    function normalizeEye(raw) {
      const ctx = "addEye";
      const item = {
        kind: "eye",
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 180),
        scale: Math.max(0.4, num(raw.scale, 1)),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function eyeParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 180) * DEG;
      const sc = num(item.scale, 1);
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const corner = tr(-11 * sc, 0);
      const topLid = tr(9 * sc, -9.5 * sc);
      const botLid = tr(9 * sc, 9.5 * sc);
      parts.lines.push({ x1: corner.x, y1: corner.y, x2: topLid.x, y2: topLid.y, style: "solid" });
      parts.lines.push({ x1: corner.x, y1: corner.y, x2: botLid.x, y2: botLid.y, style: "solid" });
      const arcPts = [];
      for (let i = 0; i <= 12; i++) {
        const ang = -0.78 + (i / 12) * 1.56;
        arcPts.push(tr(-2 * sc + Math.cos(ang) * 9.5 * sc, Math.sin(ang) * 9.5 * sc));
      }
      parts.polylines.push({ points: arcPts, closed: false, style: "solid" });
      const pupilPts = [];
      for (let i = 0; i <= 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        pupilPts.push(tr(5.6 * sc + Math.cos(ang) * 1.8 * sc, Math.sin(ang) * 4.2 * sc));
      }
      parts.polygons.push({ points: pupilPts, fill: "ink", stroke: "none" });
      if (item.label) {
        const lp = tr(-14 * sc, -14 * sc);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }
    
    /** Emission / absorption optical line spectrum or interference fringe strip. */
    function normalizeSpectrumStrip(raw) {
      const ctx = "addSpectrumStrip";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const width = Math.max(40, num(raw.width != null ? raw.width : raw.w, 220));
      const height = Math.max(12, num(raw.height != null ? raw.height : raw.h, 28));
      const mode =
        raw.mode === "absorption" || raw.mode === "fringes" || raw.mode === "emission"
          ? raw.mode
          : "emission";
      const rawLines = Array.isArray(raw.lines) ? raw.lines : [0.18, 0.35, 0.58, 0.82];
      const lines = rawLines.map((l, i) => {
        if (typeof l === "number" && Number.isFinite(l)) {
          return { pos: Math.min(1, Math.max(0, l)), width: 1.5, style: "solid" };
        }
        if (l && typeof l === "object") {
          const pos = reqNum(l.pos != null ? l.pos : l.x, `lines[${i}].pos`, ctx);
          const out = {
            pos: Math.min(1, Math.max(0, pos)),
            width: Math.max(0.6, num(l.width, mode === "fringes" ? 4 : 1.6)),
            style: cleanStyle(l.style, "solid"),
          };
          const lab = cleanStr(l.label);
          if (lab) out.label = lab;
          return out;
        }
        throw new Error(`${ctx}: lines[${i}] must be a number in [0,1] or {pos,label?,width?}`);
      });
      const item = { kind: "spectrumStrip", x, y, width, height, mode, lines };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      const leftLabel = cleanStr(raw.leftLabel);
      const rightLabel = cleanStr(raw.rightLabel);
      const arrowLabel = cleanStr(raw.arrowLabel);
      if (leftLabel) item.leftLabel = leftLabel;
      if (rightLabel) item.rightLabel = rightLabel;
      if (arrowLabel) item.arrowLabel = arrowLabel;
      return item;
    }
    
    function spectrumStripParts(item) {
      const parts = emptyParts();
      const { x, y, width, height, mode } = item;
      parts.polygons.push({
        points: [
          { x, y },
          { x: x + width, y },
          { x: x + width, y: y + height },
          { x, y: y + height },
        ],
        fill: mode === "absorption" ? "gray" : "paper",
        stroke: "ink",
        style: "solid",
      });
      for (const ln of item.lines || []) {
        const lx = x + ln.pos * width;
        if (ln.width >= 3) {
          const hw = ln.width / 2;
          parts.polygons.push({
            points: [
              { x: lx - hw, y },
              { x: lx + hw, y },
              { x: lx + hw, y: y + height },
              { x: lx - hw, y: y + height },
            ],
            fill: "ink",
            stroke: "none",
          });
        } else {
          parts.lines.push({
            x1: lx,
            y1: y,
            x2: lx,
            y2: y + height,
            style: ln.style || "solid",
            strokeMult: Math.max(0.8, ln.width),
            cap: "butt",
          });
        }
        if (ln.label) {
          parts.texts.push({
            x: lx,
            y: y - 10,
            text: ln.label,
            size: 12,
            anchor: "middle",
            baseline: "middle",
            italicIfPlain: true,
          });
        }
      }
      if (item.label) {
        parts.texts.push({ x: x - 10, y: y + height / 2, text: item.label, size: 13, anchor: "end", baseline: "middle", italicIfPlain: false });
      }
      if (item.leftLabel) {
        parts.texts.push({ x, y: y + height + 13, text: item.leftLabel, size: 12, anchor: "start", baseline: "middle", italicIfPlain: false });
      }
      if (item.rightLabel) {
        parts.texts.push({ x: x + width, y: y + height + 13, text: item.rightLabel, size: 12, anchor: "end", baseline: "middle", italicIfPlain: false });
      }
      if (item.arrowLabel) {
        const ay = y + height + 22;
        const ax0 = x + width * 0.18;
        const ax1 = x + width * 0.82;
        parts.lines.push({ x1: ax0, y1: ay, x2: ax1, y2: ay, style: "solid", strokeMult: 0.9 });
        pushFilledArrowHead(parts, ax1, ay, 1, 0, 7, 2.8);
        parts.texts.push({ x: (ax0 + ax1) / 2, y: ay + 12, text: item.arrowLabel, size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }
    
    /** 2D Wavefronts: mode "plane" (parallel lines) or "circular" (1 or 2 ripple-tank sources). */
    function normalizeWavefront(raw) {
      const ctx = "addWavefront";
      const mode = raw.mode === "circular" ? "circular" : "plane";
      if (mode === "circular") {
        let sources = [];
        if (Array.isArray(raw.sources) && raw.sources.length >= 1) {
          sources = raw.sources.map((s, i) => ({
            x: reqNum(s.x, `sources[${i}].x`, ctx),
            y: reqNum(s.y, `sources[${i}].y`, ctx),
            label: cleanStr(s.label),
          }));
        } else {
          sources = [{ x: reqNum(raw.x, "x", ctx), y: reqNum(raw.y, "y", ctx), label: cleanStr(raw.sourceLabel) }];
        }
        const item = {
          kind: "wavefront",
          mode: "circular",
          sources,
          wavelength: Math.max(6, num(raw.wavelength != null ? raw.wavelength : raw.spacing, 22)),
          count: Math.max(1, Math.min(12, Math.round(num(raw.count, 5)))),
          alternateCrestTrough: raw.alternateCrestTrough !== false,
          startDeg: num(raw.startDeg, -90),
          endDeg: num(raw.endDeg, 90),
          showLegend: raw.showLegend === true,
        };
        copyPhysicsMeta(item, raw);
        const label = cleanStr(raw.label != null ? raw.label : raw.text);
        if (label) item.label = label;
        return item;
      }
      const item = {
        kind: "wavefront",
        mode: "plane",
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        width: Math.max(20, num(raw.width != null ? raw.width : raw.w, 100)),
        count: Math.max(2, Math.min(20, Math.round(num(raw.count, 5)))),
        spacing: Math.max(6, num(raw.spacing != null ? raw.spacing : raw.wavelength, 18)),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        style: cleanStyle(raw.style, "solid"),
        showArrow: raw.showArrow !== false,
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function wavefrontParts(item) {
      const parts = emptyParts();
      if (item.mode === "circular") {
        const wl = num(item.wavelength, 22);
        const count = item.count || 5;
        const a0 = num(item.startDeg, -90) * DEG;
        const a1 = num(item.endDeg, 90) * DEG;
        const full = Math.abs(a1 - a0) >= Math.PI * 1.999;
        let maxX = -Infinity;
        let minY = Infinity;
        for (const src of item.sources || []) {
          parts.circles.push({ cx: src.x, cy: src.y, r: 2.6, fill: "ink", strokeMult: 0 });
          if (src.label) {
            parts.texts.push({ x: src.x - 12, y: src.y, text: src.label, size: 13, anchor: "end", baseline: "middle", italicIfPlain: true });
          }
          const maxR = count * wl;
          maxX = Math.max(maxX, src.x + maxR);
          minY = Math.min(minY, src.y - maxR);
          for (let i = 1; i <= count; i++) {
            const rCrest = i * wl;
            if (full) {
              parts.circles.push({ cx: src.x, cy: src.y, r: rCrest, fill: "none", style: "solid", strokeMult: 0.95 });
            } else {
              parts.arcs.push({ cx: src.x, cy: src.y, r: rCrest, a0, a1, ccw: a1 < a0, style: "solid", strokeMult: 0.95 });
            }
            if (item.alternateCrestTrough) {
              const rTrough = (i - 0.5) * wl;
              if (full) {
                parts.circles.push({ cx: src.x, cy: src.y, r: rTrough, fill: "none", style: "dashed", strokeMult: 0.78 });
              } else {
                parts.arcs.push({ cx: src.x, cy: src.y, r: rTrough, a0, a1, ccw: a1 < a0, style: "dashed", strokeMult: 0.78 });
              }
            }
          }
        }
        if (item.showLegend && Number.isFinite(maxX)) {
          const lx = maxX + 16;
          const ly = minY + 12;
          parts.lines.push({ x1: lx, y1: ly, x2: lx + 20, y2: ly, style: "solid" });
          parts.texts.push({ x: lx + 25, y: ly, text: "crest", size: 12, anchor: "start", baseline: "middle", italicIfPlain: false });
          parts.lines.push({ x1: lx, y1: ly + 16, x2: lx + 20, y2: ly + 16, style: "dashed" });
          parts.texts.push({ x: lx + 25, y: ly + 16, text: "trough", size: 12, anchor: "start", baseline: "middle", italicIfPlain: false });
        }
        if (item.label && Number.isFinite(minY)) {
          const s0 = item.sources[0];
          parts.texts.push({ x: s0.x, y: minY - 14, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
        }
        return parts;
      }
    
      const rad = num(item.deg, 0) * DEG;
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const hw = item.width / 2;
      const count = item.count || 5;
      const sp = item.spacing || 18;
      for (let i = 0; i < count; i++) {
        const u = i * sp;
        const p0 = tr(u, -hw);
        const p1 = tr(u, hw);
        parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: item.style || "solid" });
      }
      if (item.showArrow) {
        const a0 = tr(-sp * 0.4, 0);
        const a1 = tr((count - 1) * sp + sp * 0.85, 0);
        parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "solid", strokeMult: 0.9 });
        pushFilledArrowHead(parts, a1.x, a1.y, a1.x - a0.x, a1.y - a0.y, 8, 3.2);
      }
      if (item.label) {
        const lp = tr(((count - 1) * sp) / 2, -hw - 14);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }
    
    /** 1D Longitudinal wave particle-position strip (equilibrium vs displaced compressions & rarefactions). */
    function normalizeParticleWave(raw) {
      const ctx = "addParticleWave";
      const count = Math.max(5, Math.min(26, Math.round(num(raw.count, 11))));
      const width = Math.max(60, num(raw.width != null ? raw.width : raw.w, 220));
      const item = {
        kind: "particleWave",
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        width,
        count,
        wavelength: Math.max(20, num(raw.wavelength, width * 0.8)),
        amplitude: Math.max(1, num(raw.amplitude, (width / (count - 1)) * 0.45)),
        phaseDeg: num(raw.phaseDeg, 0),
        showEquilibrium: raw.showEquilibrium !== false,
        showGrid: raw.showGrid !== false,
        rowGap: Math.max(20, num(raw.rowGap, 32)),
      };
      copyPhysicsMeta(item, raw);
      if (Array.isArray(raw.labels)) {
        item.labels = raw.labels.map((s) => String(s));
      } else if (typeof raw.labels === "string" && raw.labels.length === 1) {
        const code = raw.labels.charCodeAt(0);
        item.labels = Array.from({ length: count }, (_, i) => String.fromCharCode(code + i));
      } else if (raw.labels !== false) {
        item.labels = Array.from({ length: count }, (_, i) => String.fromCharCode(97 + i));
      }
      if (raw.dirArrow === "right" || raw.dirArrow === "left") item.dirArrow = raw.dirArrow;
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function particleWaveParts(item) {
      const parts = emptyParts();
      const { x, y, width, count, wavelength, amplitude, rowGap } = item;
      const step = width / (count - 1);
      const phase = num(item.phaseDeg, 0) * DEG;
      const yEq = y;
      const yDisp = item.showEquilibrium ? y + rowGap : y;
      const topY = yEq - 12;
      const botY = yDisp + 14;
    
      if (item.showGrid) {
        for (let i = 0; i < count; i++) {
          const gx = x + i * step;
          parts.lines.push({ x1: gx, y1: topY, x2: gx, y2: botY, style: "dotted", strokeMult: 0.55 });
        }
      }
      if (item.showEquilibrium) {
        parts.lines.push({ x1: x - 6, y1: yEq, x2: x + width + 6, y2: yEq, style: "dashed", strokeMult: 0.6 });
      }
      parts.lines.push({ x1: x - 6, y1: yDisp, x2: x + width + 6, y2: yDisp, style: "dashed", strokeMult: 0.6 });
    
      for (let i = 0; i < count; i++) {
        const x0 = x + i * step;
        const dx = Math.sin(((i * step) / wavelength) * Math.PI * 2 + phase) * amplitude;
        if (item.showEquilibrium) {
          parts.circles.push({ cx: x0, cy: yEq, r: 2.6, fill: "ink", strokeMult: 0 });
          if (Array.isArray(item.labels) && item.labels[i]) {
            parts.texts.push({ x: x0, y: yEq - 14, text: item.labels[i], size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
          }
        }
        parts.circles.push({ cx: x0 + dx, cy: yDisp, r: 2.8, fill: "ink", strokeMult: 0 });
        if (Array.isArray(item.labels) && item.labels[i]) {
          parts.texts.push({ x: x0 + dx, y: yDisp + 15, text: item.labels[i], size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
        }
      }
      if (item.dirArrow) {
        const ay = topY - 12;
        const a0 = item.dirArrow === "left" ? x + width * 0.65 : x + width * 0.35;
        const a1 = item.dirArrow === "left" ? x + width * 0.35 : x + width * 0.65;
        parts.lines.push({ x1: a0, y1: ay, x2: a1, y2: ay, style: "solid" });
        pushFilledArrowHead(parts, a1, ay, a1 - a0, 0, 7.5, 3);
      }
      if (item.label) {
        parts.texts.push({ x: x - 12, y: yDisp, text: item.label, size: 12.5, anchor: "end", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }
    
    /** Acoustic & wave lab transducers: loudspeaker, microphone, vibrator. */
    function normalizeAcoustic(raw) {
      const ctx = "addAcoustic";
      const dev = String(raw.device || raw.type || raw.subtype || "loudspeaker").trim().toLowerCase();
      const device =
        dev === "mic" || dev === "microphone"
          ? "microphone"
          : dev === "vibrator" || dev === "oscillator" || dev === "dipper"
            ? "vibrator"
            : "loudspeaker";
      const item = {
        kind: "acoustic",
        device,
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        scale: Math.max(0.4, num(raw.scale, 1)),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function acousticParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const sc = num(item.scale, 1);
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
    
      if (item.device === "loudspeaker") {
        parts.polygons.push({
          points: [tr(-12 * sc, -7 * sc), tr(-3 * sc, -7 * sc), tr(-3 * sc, 7 * sc), tr(-12 * sc, 7 * sc)],
          fill: "paper",
          stroke: "ink",
          style: "solid",
        });
        parts.polygons.push({
          points: [tr(-3 * sc, -7 * sc), tr(10 * sc, -15 * sc), tr(10 * sc, 15 * sc), tr(-3 * sc, 7 * sc)],
          fill: "paper",
          stroke: "ink",
          style: "solid",
        });
      } else if (item.device === "microphone") {
        parts.circles.push({ cx: tr(4 * sc, 0).x, cy: tr(4 * sc, 0).y, r: 7 * sc, fill: "paper", strokeMult: 1 });
        const g0 = tr(4 * sc, -7 * sc), g1 = tr(4 * sc, 7 * sc);
        parts.lines.push({ x1: g0.x, y1: g0.y, x2: g1.x, y2: g1.y, style: "solid", strokeMult: 0.9 });
        parts.polygons.push({
          points: [tr(-14 * sc, -2.5 * sc), tr(-3 * sc, -4.5 * sc), tr(-3 * sc, 4.5 * sc), tr(-14 * sc, 2.5 * sc)],
          fill: "paper",
          stroke: "ink",
          style: "solid",
        });
      } else {
        parts.polygons.push({
          points: [tr(-16 * sc, -11 * sc), tr(16 * sc, -11 * sc), tr(16 * sc, 11 * sc), tr(-16 * sc, 11 * sc)],
          fill: "paper",
          stroke: "ink",
          style: "solid",
        });
        const r0 = tr(0, -11 * sc), r1 = tr(0, -23 * sc);
        parts.lines.push({ x1: r0.x, y1: r0.y, x2: r1.x, y2: r1.y, style: "solid", strokeMult: 1.3 });
        const a0 = tr(9 * sc, -13 * sc), a1 = tr(9 * sc, -23 * sc);
        parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "solid", strokeMult: 0.85 });
        pushOpenArrowHead(parts, a1.x, a1.y, a1.x - a0.x, a1.y - a0.y, 4.5 * sc, 2.5 * sc, 0.85);
        pushOpenArrowHead(parts, a0.x, a0.y, a0.x - a1.x, a0.y - a1.y, 4.5 * sc, 2.5 * sc, 0.85);
      }
    
      if (item.label) {
        const lp = tr(0, 22 * sc);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }

    // --- electromagnetism.mjs ---
    /**
     * HKDSE Physics Electromagnetism primitives:
     * - fieldRegion: uniform magnetic field into page (× grid), out of page (• / ⊙ grid),
     *                or uniform parallel field lines with mid-segment open arrowheads
     * - parallelPlates: parallel metal plates with optional polarity, E-field lines, and leads
     * - coil / solenoid: helical loops with optional iron core and current direction arrows
     */
    
    
    const FIELD_TYPES = new Set(["into", "out", "uniform"]);
    
    function normalizeFieldRegion(raw) {
      const ctx = "addFieldRegion";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const w = Math.max(16, reqNum(raw.w != null ? raw.w : raw.width, "w", ctx));
      const h = Math.max(16, reqNum(raw.h != null ? raw.h : raw.height, "h", ctx));
      const rawType = String(raw.fieldType || raw.type || raw.direction || "into").trim().toLowerCase();
      const fieldType =
        rawType === "in" || rawType === "cross" || rawType === "x" || rawType === "into"
          ? "into"
          : rawType === "dot" || rawType === "out" || rawType === "outofpage"
            ? "out"
            : rawType === "uniform" || rawType === "lines" || rawType === "parallel"
              ? "uniform"
              : rawType;
      if (!FIELD_TYPES.has(fieldType)) {
        throw new Error(`${ctx}: unknown fieldType "${fieldType}". Allowed: into, out, uniform`);
      }
      const item = {
        kind: "fieldRegion",
        fieldType,
        x,
        y,
        w,
        h,
        border: raw.border === "solid" || raw.border === "dashed" ? raw.border : "none",
        symbolSize: Math.max(2, num(raw.symbolSize, 4.5)),
        outStyle: raw.outStyle === "circled" ? "circled" : "dot",
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
      };
      copyPhysicsMeta(item, raw);
      if (raw.rows != null && Number.isFinite(Number(raw.rows))) {
        item.rows = Math.max(1, Math.min(20, Math.round(Number(raw.rows))));
      }
      if (raw.cols != null && Number.isFinite(Number(raw.cols))) {
        item.cols = Math.max(1, Math.min(20, Math.round(Number(raw.cols))));
      }
      if (raw.spacing != null && Number.isFinite(Number(raw.spacing)) && Number(raw.spacing) > 4) {
        item.spacing = Number(raw.spacing);
      }
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function fieldRegionParts(item) {
      const parts = emptyParts();
      const { x, y, w, h, fieldType } = item;
    
      if (item.border === "solid" || item.border === "dashed") {
        parts.polygons.push({
          points: [
            { x, y },
            { x: x + w, y },
            { x: x + w, y: y + h },
            { x, y: y + h },
          ],
          fill: "none",
          stroke: "ink",
          style: item.border,
          strokeMult: 0.85,
        });
      }
    
      if (fieldType === "uniform") {
        const rows = item.rows || Math.max(3, Math.round(h / num(item.spacing, 22)) + 1);
        const rad = num(item.deg, 0) * DEG;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const tr = frameTransform(cx, cy, Math.cos(rad), Math.sin(rad));
        for (let i = 0; i < rows; i++) {
          const v = rows === 1 ? 0 : -h / 2 + (i / (rows - 1)) * h;
          const p0 = tr(-w / 2, v);
          const p1 = tr(w / 2, v);
          parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 0.78 });
          const mid = tr(w * 0.35, v);
          pushOpenArrowHead(parts, mid.x, mid.y, p1.x - p0.x, p1.y - p0.y, 7.5, 3.6, 0.82);
        }
      } else {
        const sp = num(item.spacing, 32);
        const cols = item.cols || Math.max(2, Math.round(w / sp) + 1);
        const rows = item.rows || Math.max(2, Math.round(h / sp) + 1);
        const r = num(item.symbolSize, 4.5);
        const padX = cols > 1 ? Math.min(12, w * 0.08) : w / 2;
        const padY = rows > 1 ? Math.min(12, h * 0.08) : h / 2;
        const dx = cols > 1 ? (w - 2 * padX) / (cols - 1) : 0;
        const dy = rows > 1 ? (h - 2 * padY) / (rows - 1) : 0;
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const px = x + padX + col * dx;
            const py = y + padY + row * dy;
            if (fieldType === "into") {
              parts.lines.push({ x1: px - r, y1: py - r, x2: px + r, y2: py + r, style: "solid", strokeMult: 0.9 });
              parts.lines.push({ x1: px + r, y1: py - r, x2: px - r, y2: py + r, style: "solid", strokeMult: 0.9 });
            } else {
              parts.circles.push({ cx: px, cy: py, r: Math.max(1.8, r * 0.42), fill: "ink", strokeMult: 0 });
              if (item.outStyle === "circled") {
                parts.circles.push({ cx: px, cy: py, r: r * 1.15, fill: "none", strokeMult: 0.8 });
              }
            }
          }
        }
      }
    
      if (item.label) {
        parts.texts.push({
          x: x + w + 14,
          y: y + 10,
          text: item.label,
          size: 14,
          anchor: "start",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }
    
    function normalizeParallelPlates(raw) {
      const ctx = "addParallelPlates";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const length = Math.max(24, num(raw.length, 120));
      const gap = Math.max(16, num(raw.gap, 56));
      const item = {
        kind: "parallelPlates",
        x,
        y,
        length,
        gap,
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        plateThickness: Math.max(1.5, num(raw.plateThickness, 4)),
        polarity: raw.polarity === "+-" || raw.polarity === "-+" ? raw.polarity : "none",
        showFieldLines: raw.showFieldLines === true,
        fieldLines: Math.max(2, Math.min(12, Math.round(num(raw.fieldLines, 5)))),
        leadLen: Math.max(0, num(raw.leadLen, 0)),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function parallelPlatesParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const hl = item.length / 2;
      const hg = item.gap / 2;
      const th = item.plateThickness;
    
      // Top plate (-hg - th .. -hg) and bottom plate (+hg .. +hg + th)
      for (const [v0, v1] of [[-hg - th, -hg], [hg, hg + th]]) {
        parts.polygons.push({
          points: [tr(-hl, v0), tr(hl, v0), tr(hl, v1), tr(-hl, v1)],
          fill: "paper",
          stroke: "ink",
          style: "solid",
        });
      }
    
      if (item.leadLen > 0) {
        const t0 = tr(0, -hg - th), t1 = tr(0, -hg - th - item.leadLen);
        const b0 = tr(0, hg + th), b1 = tr(0, hg + th + item.leadLen);
        parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid" });
        parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid" });
      }
    
      if (item.polarity !== "none") {
        const topSign = item.polarity === "+-" ? "+" : "−";
        const botSign = item.polarity === "+-" ? "−" : "+";
        for (const u of [-hl * 0.65, 0, hl * 0.65]) {
          const tp = tr(u, -hg - th - 10);
          const bp = tr(u, hg + th + 10);
          parts.texts.push({ x: tp.x, y: tp.y, text: topSign, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
          parts.texts.push({ x: bp.x, y: bp.y, text: botSign, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
        }
      }
    
      if (item.showFieldLines) {
        const n = item.fieldLines || 5;
        const downward = item.polarity !== "-+";
        for (let i = 0; i < n; i++) {
          const u = -hl * 0.78 + (n > 1 ? (i / (n - 1)) * (hl * 1.56) : hl * 0.78);
          const a = tr(u, downward ? -hg + 2 : hg - 2);
          const b = tr(u, downward ? hg - 2 : -hg + 2);
          parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.78 });
          const mid = tr(u, 0);
          pushOpenArrowHead(parts, mid.x, mid.y, b.x - a.x, b.y - a.y, 6.5, 3, 0.8);
        }
      }
    
      if (item.label) {
        const lp = tr(hl + 14, 0);
        parts.texts.push({
          x: lp.x,
          y: lp.y,
          text: item.label,
          size: 13,
          anchor: "start",
          baseline: "middle",
          italicIfPlain: false,
        });
      }
      return parts;
    }
    
    function normalizeCoil(raw) {
      const ctx = "addCoil";
      const ep = normalizeEndpoints(raw, ctx, 120);
      const item = {
        kind: "coil",
        x1: ep.x1,
        y1: ep.y1,
        x2: ep.x2,
        y2: ep.y2,
        turns: Math.max(2, Math.min(16, Math.round(num(raw.turns, 5)))),
        radius: Math.max(6, num(raw.radius, 18)),
        leadLen: Math.max(0, num(raw.leadLen, 16)),
        core: raw.core === "iron" ? "iron" : "none",
        currentArrow: raw.currentArrow === "up" || raw.currentArrow === "down" ? raw.currentArrow : "none",
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function coilParts(item) {
      const parts = emptyParts();
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const tr = frameTransform(item.x1, item.y1, ux, uy);
      const lead = Math.min(item.leadLen, len * 0.25);
      const bodyLen = len - 2 * lead;
      const turns = item.turns || 5;
      const r = item.radius || 18;
      const pitch = bodyLen / turns;
    
      if (item.core === "iron") {
        const coreH = r * 0.68;
        const ext = Math.min(12, lead * 0.7);
        parts.polygons.push({
          points: [
            tr(lead - ext, -coreH),
            tr(len - lead + ext, -coreH),
            tr(len - lead + ext, coreH),
            tr(lead - ext, coreH),
          ],
          fill: "paper",
          stroke: "ink",
          style: "solid",
          strokeMult: 0.9,
        });
      }
    
      // Lead wires from terminals down to bottom of first & last loop
      const l0a = tr(0, 0), l0b = tr(lead, 0), l0c = tr(lead, r);
      parts.polylines.push({ points: [l0a, l0b, l0c], closed: false, style: "solid" });
      const l1a = tr(len - lead, r), l1b = tr(len - lead, 0), l1c = tr(len, 0);
      parts.polylines.push({ points: [l1a, l1b, l1c], closed: false, style: "solid" });
    
      // Helical windings: back half (dashed if core) + front slanted loop (solid)
      const rx = pitch * 0.36;
      for (let i = 0; i < turns; i++) {
        const u0 = lead + i * pitch;
        const uMid = u0 + pitch * 0.5;
        const u1 = u0 + pitch;
        // Back loop: from (u0, r) curving up behind to (uMid, -r)
        const backPts = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          const ang = Math.PI / 2 - t * Math.PI;
          const u = u0 + t * (pitch * 0.45) - Math.cos(ang) * rx * 0.55;
          const v = Math.sin(ang) * r;
          backPts.push(tr(u, v));
        }
        parts.polylines.push({
          points: backPts,
          closed: false,
          style: item.core === "iron" ? "dashed" : "solid",
          strokeMult: 0.88,
        });
    
        // Front loop: from (uMid, -r) curving down in front to (u1, r)
        const frontPts = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          const ang = -Math.PI / 2 + t * Math.PI;
          const u = u0 + pitch * 0.45 + t * (pitch * 0.55) + Math.cos(ang) * rx * 0.55;
          const v = Math.sin(ang) * r;
          frontPts.push(tr(u, v));
        }
        parts.polylines.push({ points: frontPts, closed: false, style: "solid", strokeMult: 1.08 });
    
        if (item.currentArrow !== "none" && i === Math.floor(turns / 2)) {
          const m = frontPts[6];
          const prev = frontPts[5];
          const next = frontPts[7];
          const d = item.currentArrow === "up"
            ? { x: prev.x - next.x, y: prev.y - next.y }
            : { x: next.x - prev.x, y: next.y - prev.y };
          pushFilledArrowHead(parts, m.x, m.y, d.x, d.y, 7.5, 3);
        }
      }
    
      if (item.label) {
        const lp = tr(len / 2, -r - 14);
        parts.texts.push({
          x: lp.x,
          y: lp.y,
          text: item.label,
          size: 13,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: false,
        });
      }
      return parts;
    }
    
    /** Bar magnet (N|S), single magnet pole block, or plotting compass. */
    function normalizeMagnet(raw) {
      const ctx = "addMagnet";
      const st = String(raw.style || raw.magnetStyle || "bar").trim().toLowerCase();
      const style = st === "pole" ? "pole" : st === "compass" ? "compass" : "bar";
      const item = {
        kind: "magnet",
        style,
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        width: Math.max(16, num(raw.width != null ? raw.width : raw.w, style === "bar" ? 76 : style === "pole" ? 36 : 24)),
        height: Math.max(12, num(raw.height != null ? raw.height : raw.h, style === "bar" ? 26 : style === "pole" ? 36 : 24)),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
      };
      copyPhysicsMeta(item, raw);
      if (raw.reverse === true) item.reverse = true;
      if (raw.shadeNorth === false) item.shadeNorth = false;
      if (style === "pole") item.pole = String(raw.pole || "N").toUpperCase() === "S" ? "S" : "N";
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function magnetParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
    
      if (item.style === "compass") {
        const r = Math.max(8, item.width / 2);
        parts.circles.push({ cx: item.x, cy: item.y, r, fill: "paper", strokeMult: 1 });
        // Pointed N (filled black) toward +u, S (white) toward -u
        const nLen = r * 0.78;
        const hw = r * 0.28;
        parts.polygons.push({
          points: [tr(0, -hw), tr(nLen, 0), tr(0, hw)],
          fill: "ink",
          stroke: "ink",
          style: "solid",
          strokeMult: 0.8,
        });
        parts.polygons.push({
          points: [tr(0, -hw), tr(-nLen, 0), tr(0, hw)],
          fill: "paper",
          stroke: "ink",
          style: "solid",
          strokeMult: 0.8,
        });
        if (item.label) {
          parts.texts.push({ x: item.x, y: item.y - r - 12, text: item.label, size: 12.5, anchor: "middle", baseline: "middle", italicIfPlain: false });
        }
        return parts;
      }
    
      const hw = item.width / 2;
      const hh = item.height / 2;
      if (item.style === "pole") {
        parts.polygons.push({
          points: [tr(-hw, -hh), tr(hw, -hh), tr(hw, hh), tr(-hw, hh)],
          fill: item.pole === "N" && item.shadeNorth !== false ? "gray" : "paper",
          stroke: "ink",
          style: "solid",
        });
        parts.texts.push({ x: item.x, y: item.y, text: item.pole || "N", size: 15, bold: true, anchor: "middle", baseline: "middle", italicIfPlain: false });
      } else {
        const leftPole = item.reverse ? "S" : "N";
        const rightPole = item.reverse ? "N" : "S";
        const shadeL = leftPole === "N" && item.shadeNorth !== false;
        const shadeR = rightPole === "N" && item.shadeNorth !== false;
        parts.polygons.push({
          points: [tr(-hw, -hh), tr(0, -hh), tr(0, hh), tr(-hw, hh)],
          fill: shadeL ? "gray" : "paper",
          stroke: "ink",
          style: "solid",
        });
        parts.polygons.push({
          points: [tr(0, -hh), tr(hw, -hh), tr(hw, hh), tr(0, hh)],
          fill: shadeR ? "gray" : "paper",
          stroke: "ink",
          style: "solid",
        });
        const lp = tr(-hw / 2, 0);
        const rp = tr(hw / 2, 0);
        parts.texts.push({ x: lp.x, y: lp.y, text: leftPole, size: 14, bold: true, anchor: "middle", baseline: "middle", italicIfPlain: false });
        parts.texts.push({ x: rp.x, y: rp.y, text: rightPole, size: 14, bold: true, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      if (item.label) {
        const lp = tr(0, -hh - 13);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }

    // --- atomic-lab.mjs ---
    /**
     * HKDSE Physics Atomic, Particle, Rotation & Oscilloscope primitives:
     * - rotationArrow: curved CW/CCW arc arrow (2D or 3D elliptical wrap around axis)
     * - particle: standalone circled symbol (+, -, in ×, out •, neutral, dot)
     * - energyLevels: atomic energy level diagram with scaled bars + transition arrows
     * - cro: oscilloscope / ultrasound A-scan screen with graticule grid + trace
     */
    
    
    function normalizeRotationArrow(raw) {
      const ctx = "addRotationArrow";
      const dir = String(raw.dir || raw.direction || "cw").trim().toLowerCase() === "ccw" ? "ccw" : "cw";
      const item = {
        kind: "rotationArrow",
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        r: Math.max(6, num(raw.r != null ? raw.r : raw.radius, 24)),
        startDeg: num(raw.startDeg, -60),
        sweepDeg: Math.max(20, Math.min(340, num(raw.sweepDeg, 220))),
        dir,
        tilt3d: Math.max(0, Math.min(0.85, num(raw.tilt3d, 0))),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        style: cleanStyle(raw.style, "solid"),
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function rotationArrowParts(item) {
      const parts = emptyParts();
      const r = item.r;
      const ry = item.tilt3d > 0 ? r * (1 - item.tilt3d) : r;
      const a0 = num(item.startDeg, -60) * DEG;
      const sweep = num(item.sweepDeg, 220) * DEG * (item.dir === "ccw" ? -1 : 1);
      const rad = num(item.deg, 0) * DEG;
      const tr = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const steps = Math.max(20, Math.round(Math.abs(sweep) / (6 * DEG)));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const ang = a0 + (i / steps) * sweep;
        pts.push(tr(Math.cos(ang) * r, Math.sin(ang) * ry));
      }
      parts.polylines.push({ points: pts, closed: false, style: item.style || "solid" });
      const tip = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      pushFilledArrowHead(parts, tip.x, tip.y, tip.x - prev.x, tip.y - prev.y, 7.5, 3.2);
      if (item.label) {
        const mid = pts[Math.floor(pts.length / 2)];
        const dx = mid.x - item.x;
        const dy = mid.y - item.y;
        const len = Math.hypot(dx, dy) || 1;
        parts.texts.push({
          x: mid.x + (dx / len) * 14,
          y: mid.y + (dy / len) * 14,
          text: item.label,
          size: 13.5,
          anchor: "middle",
          baseline: "middle",
          italicIfPlain: true,
        });
      }
      return parts;
    }
    
    const PARTICLE_SYMBOLS = new Set(["+", "-", "in", "out", "neutral", "dot"]);
    
    function normalizeParticle(raw) {
      const ctx = "addParticle";
      const rawSym = String(raw.symbol != null ? raw.symbol : raw.charge != null ? raw.charge : "+").trim().toLowerCase();
      const symbol =
        rawSym === "+" || rawSym === "pos" || rawSym === "positive"
          ? "+"
          : rawSym === "-" || rawSym === "−" || rawSym === "neg" || rawSym === "negative"
            ? "-"
            : rawSym === "in" || rawSym === "into" || rawSym === "x" || rawSym === "cross"
              ? "in"
              : rawSym === "out" || rawSym === "outofpage"
                ? "out"
                : rawSym === "dot"
                  ? "dot"
                  : rawSym === "neutral" || rawSym === "0" || rawSym === "empty"
                    ? "neutral"
                    : rawSym;
      if (!PARTICLE_SYMBOLS.has(symbol)) {
        throw new Error(`${ctx}: unknown symbol "${symbol}". Allowed: +, -, in, out, neutral, dot`);
      }
      const item = {
        kind: "particle",
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        r: Math.max(3.5, num(raw.r != null ? raw.r : raw.radius, 9)),
        symbol,
      };
      copyPhysicsMeta(item, raw);
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      if (raw.labelSide != null && raw.labelSide !== "") item.labelSide = String(raw.labelSide);
      return item;
    }
    
    function particleParts(item) {
      const parts = emptyParts();
      const { x, y, r, symbol } = item;
      if (symbol === "dot") {
        parts.circles.push({ cx: x, cy: y, r: Math.max(2.8, r * 0.42), fill: "ink", strokeMult: 0 });
      } else {
        parts.circles.push({ cx: x, cy: y, r, fill: "paper", strokeMult: 1 });
        if (symbol === "+" || symbol === "-") {
          const s = r * 0.52;
          parts.lines.push({ x1: x - s, y1: y, x2: x + s, y2: y, style: "solid", strokeMult: 1.1 });
          if (symbol === "+") {
            parts.lines.push({ x1: x, y1: y - s, x2: x, y2: y + s, style: "solid", strokeMult: 1.1 });
          }
        } else if (symbol === "in") {
          const s = r * 0.62;
          parts.lines.push({ x1: x - s, y1: y - s, x2: x + s, y2: y + s, style: "solid", strokeMult: 1.05 });
          parts.lines.push({ x1: x + s, y1: y - s, x2: x - s, y2: y + s, style: "solid", strokeMult: 1.05 });
        } else if (symbol === "out") {
          parts.circles.push({ cx: x, cy: y, r: Math.max(2.2, r * 0.34), fill: "ink", strokeMult: 0 });
        }
      }
      if (item.label) {
        const side = String(item.labelSide || "above").toLowerCase();
        const off = r + 11;
        const lx = side === "left" ? x - off : side === "right" ? x + off : x;
        const ly = side === "below" ? y + off : side === "above" ? y - off : y;
        parts.texts.push({ x: lx, y: ly, text: item.label, size: 13.5, anchor: "middle", baseline: "middle", italicIfPlain: true });
      }
      return parts;
    }
    
    function normalizeEnergyLevels(raw) {
      const ctx = "addEnergyLevels";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const width = Math.max(60, num(raw.width != null ? raw.width : raw.w, 160));
      const height = Math.max(50, num(raw.height != null ? raw.height : raw.h, 150));
      if (!Array.isArray(raw.levels) || raw.levels.length < 2) {
        throw new Error(`${ctx}: levels must be an array of ≥2 level objects`);
      }
      const levels = raw.levels.map((lv, i) => {
        if (!lv || typeof lv !== "object") throw new Error(`${ctx}: levels[${i}] must be an object`);
        const out = {};
        if (lv.n != null) out.n = String(lv.n);
        if (lv.energy != null && Number.isFinite(Number(lv.energy))) out.energy = Number(lv.energy);
        if (lv.energyText != null) out.energyText = String(lv.energyText);
        if (lv.label != null) out.label = String(lv.label);
        if (lv.yFrac != null && Number.isFinite(Number(lv.yFrac))) out.yFrac = Math.min(1, Math.max(0, Number(lv.yFrac)));
        if (lv.style != null) out.style = cleanStyle(lv.style, "solid");
        return out;
      });
      const transitions = [];
      if (Array.isArray(raw.transitions)) {
        for (let i = 0; i < raw.transitions.length; i++) {
          const tr = raw.transitions[i];
          if (!tr || typeof tr !== "object") continue;
          if (tr.from == null || tr.to == null) continue;
          const row = {
            from: typeof tr.from === "string" ? tr.from.trim() : Number(tr.from),
            to: typeof tr.to === "string" ? tr.to.trim() : Number(tr.to),
            xFrac: tr.xFrac != null && Number.isFinite(Number(tr.xFrac)) ? Math.min(0.92, Math.max(0.08, Number(tr.xFrac))) : null,
            style: cleanStyle(tr.style, "solid"),
          };
          const lab = cleanStr(tr.label);
          if (lab) row.label = lab;
          transitions.push(row);
        }
      }
      const item = {
        kind: "energyLevels",
        x,
        y,
        width,
        height,
        levels,
        transitions,
        showAxis: raw.showAxis === true,
      };
      copyPhysicsMeta(item, raw);
      const axisLabel = cleanStr(raw.axisLabel);
      if (axisLabel) item.axisLabel = axisLabel;
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      return item;
    }
    
    function energyLevelsParts(item) {
      const parts = emptyParts();
      const { x, y, width, height, levels, transitions } = item;
      const energies = levels.map((l) => (Number.isFinite(l.energy) ? l.energy : null));
      const finiteE = energies.filter((e) => e != null);
      const eMin = finiteE.length >= 2 ? Math.min(...finiteE) : 0;
      const eMax = finiteE.length >= 2 ? Math.max(...finiteE) : 1;
      const span = Math.max(1e-9, eMax - eMin);
    
      const yPos = levels.map((lv, i) => {
        if (lv.yFrac != null) return y + height * (1 - lv.yFrac);
        if (lv.energy != null && finiteE.length >= 2) {
          return y + height * (1 - (lv.energy - eMin) / span);
        }
        return y + height * (1 - i / Math.max(1, levels.length - 1));
      });
    
      if (item.showAxis) {
        const maxNLen = levels.reduce((m, l) => Math.max(m, String(l.n || "").length), 0);
        const ax = x - Math.max(38, maxNLen * 7.5 + 18);
        parts.lines.push({ x1: ax, y1: y + height + 8, x2: ax, y2: y - 16, style: "solid" });
        pushOpenArrowHead(parts, ax, y - 16, 0, -1, 7, 3.5);
        if (item.axisLabel) {
          parts.texts.push({ x: ax, y: y - 28, text: item.axisLabel, size: 12.5, anchor: "middle", baseline: "middle", italicIfPlain: false });
        }
      }
    
      for (let i = 0; i < levels.length; i++) {
        const lv = levels[i];
        const ly = yPos[i];
        parts.lines.push({ x1: x, y1: ly, x2: x + width, y2: ly, style: lv.style || "solid", strokeMult: 1.05 });
        if (lv.n != null) {
          parts.texts.push({ x: x - 8, y: ly, text: lv.n, size: 12.5, anchor: "end", baseline: "middle", italicIfPlain: true });
        }
        const rightTxt = lv.energyText || lv.label || (lv.energy != null ? String(lv.energy) : "");
        if (rightTxt) {
          parts.texts.push({ x: x + width + 8, y: ly, text: rightTxt, size: 12.5, anchor: "start", baseline: "middle", italicIfPlain: false });
        }
      }
    
      const resolveLevelIdx = (ref) => {
        if (typeof ref === "number" && Number.isInteger(ref)) {
          if (ref >= 0 && ref < levels.length) return ref;
          // Fallback: match quantum number n (e.g. from: 3 when levels have n:"n=3" or n:"3")
          const byNum = levels.findIndex((lv) => {
            const s = String(lv.n || "").replace(/^n\s*=\s*/i, "").trim();
            return s !== "" && Number(s) === ref;
          });
          return byNum;
        }
        const s = String(ref || "").trim();
        if (!s) return -1;
        const byExact = levels.findIndex((lv) => String(lv.n || "").trim() === s);
        if (byExact >= 0) return byExact;
        const clean = s.replace(/^n\s*=\s*/i, "").trim();
        const byClean = levels.findIndex((lv) => String(lv.n || "").replace(/^n\s*=\s*/i, "").trim() === clean);
        if (byClean >= 0) return byClean;
        const idx = Number(s);
        return Number.isInteger(idx) && idx >= 0 && idx < levels.length ? idx : -1;
      };
    
      const tCount = transitions.length;
      for (let i = 0; i < tCount; i++) {
        const tr = transitions[i];
        const iFrom = resolveLevelIdx(tr.from);
        const iTo = resolveLevelIdx(tr.to);
        const y0 = yPos[iFrom];
        const y1 = yPos[iTo];
        if (y0 == null || y1 == null || Math.abs(y1 - y0) < 2) continue;
        const frac = tr.xFrac != null ? tr.xFrac : (i + 1) / (tCount + 1);
        const tx = x + width * frac;
        parts.lines.push({ x1: tx, y1: y0, x2: tx, y2: y1, style: tr.style || "solid", strokeMult: 1 });
        pushFilledArrowHead(parts, tx, y1, 0, y1 - y0, 7, 2.8);
        if (tr.label) {
          parts.texts.push({ x: tx + 10, y: (y0 + y1) / 2, text: tr.label, size: 12.5, anchor: "start", baseline: "middle", italicIfPlain: true });
        }
      }
    
      if (item.label) {
        parts.texts.push({ x: x + width / 2, y: y - 22, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }
    
    function normalizeCRO(raw) {
      const ctx = "addCRO";
      const item = {
        kind: "cro",
        x: reqNum(raw.x, "x", ctx),
        y: reqNum(raw.y, "y", ctx),
        width: Math.max(48, num(raw.width != null ? raw.width : raw.w, 160)),
        height: Math.max(36, num(raw.height != null ? raw.height : raw.h, 100)),
        cols: Math.max(2, Math.min(16, Math.round(num(raw.cols, 8)))),
        rows: Math.max(2, Math.min(12, Math.round(num(raw.rows, 4)))),
        rounded: raw.rounded === true,
      };
      copyPhysicsMeta(item, raw);
      if (raw.trace && typeof raw.trace === "object") {
        item.trace = structuredClone(raw.trace);
      }
      const label = cleanStr(raw.label != null ? raw.label : raw.text);
      if (label) item.label = label;
      const xLabel = cleanStr(raw.xLabel);
      const yLabel = cleanStr(raw.yLabel);
      if (xLabel) item.xLabel = xLabel;
      if (yLabel) item.yLabel = yLabel;
      return item;
    }
    
    function croParts(item) {
      const parts = emptyParts();
      const { x, y, width, height, cols, rows } = item;
      // Screen frame (sharp rectangle or rounded CRT bezel)
      if (item.rounded) {
        const r = Math.min(12, width * 0.12, height * 0.15);
        const framePts = [];
        const corners = [
          { cx: x + width - r, cy: y + r, a0: -Math.PI / 2, a1: 0 },
          { cx: x + width - r, cy: y + height - r, a0: 0, a1: Math.PI / 2 },
          { cx: x + r, cy: y + height - r, a0: Math.PI / 2, a1: Math.PI },
          { cx: x + r, cy: y + r, a0: Math.PI, a1: Math.PI * 1.5 },
        ];
        for (const c of corners) {
          for (let k = 0; k <= 5; k++) {
            const ang = c.a0 + (k / 5) * (c.a1 - c.a0);
            framePts.push({ x: c.cx + Math.cos(ang) * r, y: c.cy + Math.sin(ang) * r });
          }
        }
        parts.polygons.push({ points: framePts, fill: "paper", stroke: "ink", style: "solid", strokeMult: 1.25 });
      } else {
        parts.polygons.push({
          points: [
            { x, y },
            { x: x + width, y },
            { x: x + width, y: y + height },
            { x, y: y + height },
          ],
          fill: "paper",
          stroke: "ink",
          style: "solid",
          strokeMult: 1.25,
        });
      }
      // Graticule grid
      for (let c = 1; c < cols; c++) {
        const gx = x + (c / cols) * width;
        const isMid = cols % 2 === 0 && c === cols / 2;
        parts.lines.push({ x1: gx, y1: y, x2: gx, y2: y + height, style: isMid ? "solid" : "dotted", strokeMult: isMid ? 0.65 : 0.45 });
      }
      for (let r = 1; r < rows; r++) {
        const gy = y + (r / rows) * height;
        const isMid = rows % 2 === 0 && r === rows / 2;
        parts.lines.push({ x1: x, y1: gy, x2: x + width, y2: gy, style: isMid ? "solid" : "dotted", strokeMult: isMid ? 0.65 : 0.45 });
      }
      // Optional trace
      const tr = item.trace;
      if (tr && typeof tr === "object") {
        const kind = String(tr.kind || "sine").toLowerCase();
        const cy = y + height / 2;
        if (kind === "spikes") {
          // Ultrasound A-scan baseline + vertical spikes [{ pos: 0..1, height: 0..1, label? }]
          const baseY = y + height * 0.85;
          const pts = [{ x, y: baseY }];
          const spikes = Array.isArray(tr.spikes) ? [...tr.spikes].sort((a, b) => Number(a.pos) - Number(b.pos)) : [];
          const halfW = Math.max(1.5, width * 0.014);
          for (const sp of spikes) {
            const sx = x + Math.min(0.97, Math.max(0.03, num(sp.pos, 0.5))) * width;
            const sh = Math.min(0.8, Math.max(0.05, num(sp.height, 0.5))) * height;
            pts.push({ x: sx - halfW, y: baseY }, { x: sx, y: baseY - sh }, { x: sx + halfW, y: baseY });
            if (sp.label) {
              parts.texts.push({ x: sx, y: baseY - sh - 10, text: String(sp.label), size: 12, anchor: "middle", baseline: "middle", italicIfPlain: true });
            }
          }
          pts.push({ x: x + width, y: baseY });
          parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
        } else if (kind === "points" && Array.isArray(tr.points) && tr.points.length >= 2) {
          const pts = tr.points.map((p) => ({
            x: x + Math.min(1, Math.max(0, Number(p[0]))) * width,
            y: y + (1 - Math.min(1, Math.max(0, Number(p[1])))) * height,
          }));
          parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
        } else {
          // sine or harmonic sum
          const cycles = num(tr.cycles, 2);
          const amp = num(tr.amplitude, 0.35) * height;
          const phase = num(tr.phaseDeg, 0) * DEG;
          const harmonics = Array.isArray(tr.harmonics) ? tr.harmonics : [{ n: 1, a: 1 }];
          const samples = 96;
          const pts = [];
          for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            let val = 0;
            for (const h of harmonics) {
              val += num(h.a, 1) * Math.sin(t * cycles * Math.PI * 2 * num(h.n, 1) + num(h.phaseDeg, 0) * DEG + phase);
            }
            pts.push({ x: x + t * width, y: Math.max(y + 1, Math.min(y + height - 1, cy - val * amp)) });
          }
          parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
        }
      }
      if (item.label) {
        parts.texts.push({ x: x + width / 2, y: y - 12, text: item.label, size: 13, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      if (item.xLabel) {
        parts.texts.push({ x: x + width / 2, y: y + height + 14, text: item.xLabel, size: 12, anchor: "middle", baseline: "middle", italicIfPlain: false });
      }
      if (item.yLabel) {
        parts.texts.push({ x: x - 12, y: y + height / 2, text: item.yLabel, size: 12, anchor: "end", baseline: "middle", italicIfPlain: false });
      }
      return parts;
    }

    // --- lab-medical.mjs ---
    /**
     * HKDSE Physics P1 Laboratory Apparatus, Thermal, Medical & Astronomy primitives:
     * - pivot (fulcrum triangle or wall/pin hinge)
     * - springBalance (Newton meter with pointer & hook)
     * - ruler (metre rule / graduated scale)
     * - retortStand (lab stand + bosshead + clamp)
     * - hollowArrow (block outline motion/beam/flow arrow)
     * - thermometer (bulb-stem liquid thermometer, straight or 90° bent)
     * - beaker (open glass beaker with optional liquid & meniscus)
     * - pistonCylinder (trapped gas cylinder + hatched piston + rod)
     * - serpentineCoil (immersion heater / cooling serpentine tube)
     * - eyeCrossSection (Medical Physics eyeball cross-section: cornea, lens, retina)
     * - ultrasoundProbe (Medical Physics transducer + gel + tissue layers)
     * - celestial (Astronomy sun with rays, star, or ringed planet)
     */
    
    
    // ---------------------------------------------------------------------------
    // 1. Pivot (Fulcrum / Hinge)
    // ---------------------------------------------------------------------------
    
    function normalizePivot(raw) {
      const ctx = "addPivot";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const sRaw = String(raw.style || raw.variant || "fulcrum").trim().toLowerCase();
      const style = sRaw === "hinge" || sRaw === "pin" ? "hinge" : "fulcrum";
      const size = Math.max(8, num(raw.size, 18));
      const deg = num(raw.deg != null ? raw.deg : raw.angleDeg, 0);
      const item = {
        kind: "pivot",
        style,
        x,
        y,
        size,
        deg,
        showBase: raw.showBase !== false,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      if (raw.labelSide != null) item.labelSide = raw.labelSide;
      return copyPhysicsMeta(item, raw);
    }
    
    function pivotParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const sz = num(item.size, 18);
      const hw = sz * 0.62;
    
      if (item.style === "hinge") {
        // Wall bracket + pin circle at (0, 0)
        const r = Math.max(3, sz * 0.24);
        const armL = sz * 0.85;
        parts.polylines.push({
          points: [toW(-armL, -r * 1.15), toW(0, -r * 1.15)],
          closed: false,
          style: "solid",
          strokeMult: 1,
        });
        parts.polylines.push({
          points: [toW(-armL, r * 1.15), toW(0, r * 1.15)],
          closed: false,
          style: "solid",
          strokeMult: 1,
        });
        if (item.showBase !== false) {
          const bH = sz * 0.9;
          const b0 = toW(-armL, -bH);
          const b1 = toW(-armL, bH);
          parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid", strokeMult: 1.05 });
          for (let v = -bH + 3; v <= bH - 1; v += 6) {
            const h0 = toW(-armL, v);
            const h1 = toW(-armL - 5, v + 5);
            parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 0.75 });
          }
        }
        const c = toW(0, 0);
        parts.circles.push({ cx: c.x, cy: c.y, r: r * 1.15, fill: "paper", strokeMult: 1 });
        parts.circles.push({ cx: c.x, cy: c.y, r: Math.max(1.6, r * 0.48), fill: "ink", strokeMult: 0.8 });
      } else {
        // Fulcrum triangle with apex at (0, 0) and base at v = +sz
        parts.polygons.push({
          points: [toW(0, 0), toW(-hw, sz), toW(hw, sz)],
          fill: "paper",
          stroke: "ink",
          strokeMult: 1.05,
        });
        if (item.showBase !== false) {
          const bw = hw * 1.5;
          const b0 = toW(-bw, sz);
          const b1 = toW(bw, sz);
          parts.lines.push({ x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, style: "solid", strokeMult: 1.05 });
          for (let u = -bw + 3; u <= bw - 1; u += 6) {
            const h0 = toW(u, sz);
            const h1 = toW(u - 5, sz + 5);
            parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 0.75 });
          }
        }
      }
    
      if (item.label) {
        const lp = item.style === "hinge" ? toW(0, sz * 0.95) : toW(0, sz + 15);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: true });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 2. Spring Balance (Newton Meter)
    // ---------------------------------------------------------------------------
    
    function normalizeSpringBalance(raw) {
      const ctx = "addSpringBalance";
      const ep = normalizeEndpoints(
        raw.x != null && raw.y != null && raw.x1 == null && raw.deg == null && raw.angleDeg == null
          ? { ...raw, deg: 90, length: num(raw.length, 84) }
          : raw,
        ctx,
        84
      );
      const reading = Math.min(1, Math.max(0, num(raw.reading, 0.5)));
      const width = Math.max(10, num(raw.width, 18));
      const item = {
        kind: "springBalance",
        x1: ep.x1,
        y1: ep.y1,
        x2: ep.x2,
        y2: ep.y2,
        reading,
        width,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      if (raw.labelSide != null) item.labelSide = raw.labelSide;
      return copyPhysicsMeta(item, raw);
    }
    
    function springBalanceParts(item) {
      const parts = emptyParts();
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const L = Math.hypot(dx, dy) || 1;
      const ux = dx / L;
      const uy = dy / L;
      const toW = frameTransform(item.x1, item.y1, ux, uy);
      const hw = num(item.width, 18) / 2;
    
      // Hanging ring at u = 0..ringR*2
      const ringR = Math.min(5.5, hw * 0.62);
      const ringC = toW(ringR, 0);
      parts.circles.push({ cx: ringC.x, cy: ringC.y, r: ringR, fill: "none", strokeMult: 1 });
    
      // Housing body
      const body0 = ringR * 2 + 2;
      const body1 = Math.max(body0 + 24, L - 18);
      const bodyLen = body1 - body0;
      parts.polygons.push({
        points: [toW(body0, -hw), toW(body1, -hw), toW(body1, hw), toW(body0, hw)],
        fill: "paper",
        stroke: "ink",
        strokeMult: 1.05,
      });
    
      // Scale slot & ticks
      const slot0 = body0 + bodyLen * 0.14;
      const slot1 = body1 - bodyLen * 0.14;
      const sA = toW(slot0, 0);
      const sB = toW(slot1, 0);
      parts.lines.push({ x1: sA.x, y1: sA.y, x2: sB.x, y2: sB.y, style: "solid", strokeMult: 0.7 });
      const nTicks = 6;
      for (let i = 0; i <= nTicks; i++) {
        const u = slot0 + ((slot1 - slot0) * i) / nTicks;
        const tL = i % 2 === 0 ? hw * 0.68 : hw * 0.42;
        const a = toW(u, -tL);
        const b = toW(u, tL);
        parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.7 });
      }
    
      // Pointer bar at reading
      const pU = slot0 + (slot1 - slot0) * num(item.reading, 0.5);
      const p0 = toW(pU, -hw * 0.85);
      const p1 = toW(pU, hw * 0.85);
      parts.lines.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, style: "solid", strokeMult: 1.7 });
    
      // Lower rod + hook to u = L
      const rod0 = toW(body1, 0);
      const hookStart = Math.max(body1 + 2, L - 9);
      const rod1 = toW(hookStart, 0);
      parts.lines.push({ x1: rod0.x, y1: rod0.y, x2: rod1.x, y2: rod1.y, style: "solid", strokeMult: 1 });
      const hR = Math.min(4.5, (L - hookStart) * 0.55);
      const hc = toW(L - hR, 0);
      const baseAng = Math.atan2(uy, ux);
      parts.arcs.push({
        cx: hc.x,
        cy: hc.y,
        r: hR,
        a0: baseAng - Math.PI * 0.5,
        a1: baseAng + Math.PI * 0.85,
        ccw: false,
        strokeMult: 1,
      });
    
      if (item.label) {
        const side = resolveSideSign(item.labelSide, ux, uy, -1);
        const lp = toW((body0 + body1) / 2, side * (hw + 14));
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 3. Ruler (Graduated Scale / Metre Rule)
    // ---------------------------------------------------------------------------
    
    function normalizeRuler(raw) {
      const ctx = "addRuler";
      const ep = normalizeEndpoints(raw, ctx, 160);
      const item = {
        kind: "ruler",
        x1: ep.x1,
        y1: ep.y1,
        x2: ep.x2,
        y2: ep.y2,
        width: Math.max(10, num(raw.width, 18)),
        ticks: Math.max(1, Math.min(40, Math.round(num(raw.ticks, 5)))),
        minorTicks: Math.max(0, Math.min(10, Math.round(num(raw.minorTicks, 5)))),
        startVal: num(raw.startVal, 0),
        step: num(raw.step, 1),
        showNumbers: raw.showNumbers !== false,
      };
      const unit = cleanStr(raw.unit);
      if (unit) item.unit = unit;
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function rulerParts(item) {
      const parts = emptyParts();
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const L = Math.hypot(dx, dy) || 1;
      const ux = dx / L;
      const uy = dy / L;
      const toW = frameTransform(item.x1, item.y1, ux, uy);
      const w = num(item.width, 18);
    
      // Ruler rectangle: graduated edge along v = 0, body extending to v = +w
      parts.polygons.push({
        points: [toW(0, 0), toW(L, 0), toW(L, w), toW(0, w)],
        fill: "paper",
        stroke: "ink",
        strokeMult: 1,
      });
    
      const pad = Math.min(10, L * 0.06);
      const span = Math.max(1, L - 2 * pad);
      const majorN = Math.max(1, item.ticks || 5);
      const minorN = Math.max(0, item.minorTicks || 0);
      const majLen = w * 0.42;
      const medLen = w * 0.30;
      const minLen = w * 0.20;
    
      for (let i = 0; i <= majorN; i++) {
        const u = pad + (span * i) / majorN;
        const a = toW(u, 0);
        const b = toW(u, majLen);
        parts.lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: "solid", strokeMult: 0.9 });
        if (item.showNumbers !== false) {
          const val = Math.round((item.startVal + i * item.step) * 1e6) / 1e6;
          const txt = i === majorN && item.unit ? `${val} ${item.unit}` : String(val);
          const tp = toW(u, w * 0.72);
          parts.texts.push({ x: tp.x, y: tp.y, text: txt, size: 10, anchor: "middle", italic: false });
        }
        if (i < majorN && minorN >= 2) {
          for (let m = 1; m < minorN; m++) {
            const um = u + (span / majorN) * (m / minorN);
            const tLen = minorN % 2 === 0 && m === minorN / 2 ? medLen : minLen;
            const ma = toW(um, 0);
            const mb = toW(um, tLen);
            parts.lines.push({ x1: ma.x, y1: ma.y, x2: mb.x, y2: mb.y, style: "solid", strokeMult: 0.65 });
          }
        }
      }
    
      if (item.label) {
        const lp = toW(L / 2, w + 14);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 4. Retort Stand (Base + Rod + Bosshead + Clamp)
    // ---------------------------------------------------------------------------
    
    function normalizeRetortStand(raw) {
      const ctx = "addRetortStand";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const side = String(raw.clampSide || "right").trim().toLowerCase() === "left" ? "left" : "right";
      const item = {
        kind: "retortStand",
        x,
        y,
        height: Math.max(40, num(raw.height, 140)),
        baseWidth: Math.max(24, num(raw.baseWidth, 64)),
        clampY: Math.min(0.95, Math.max(0.15, num(raw.clampY, 0.72))),
        clampLen: Math.max(12, num(raw.clampLen, 44)),
        clampSide: side,
        showClamp: raw.showClamp !== false,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function retortStandParts(item) {
      const parts = emptyParts();
      const x = item.x;
      const y = item.y;
      const H = num(item.height, 140);
      const bw = num(item.baseWidth, 64);
      const dir = item.clampSide === "left" ? -1 : 1;
      const baseH = 7;
    
      // Heavy base plate (extends toward clampSide so stand balances)
      const bL = dir > 0 ? x - bw * 0.28 : x - bw * 0.72;
      const bR = bL + bw;
      parts.polygons.push({
        points: [
          { x: bL, y: y - baseH },
          { x: bR, y: y - baseH },
          { x: bR, y },
          { x: bL, y },
        ],
        fill: "ink",
        stroke: "ink",
        strokeMult: 1,
      });
    
      // Vertical rod
      const rodW = 3.6;
      parts.polygons.push({
        points: [
          { x: x - rodW / 2, y: y - H },
          { x: x + rodW / 2, y: y - H },
          { x: x + rodW / 2, y: y - baseH },
          { x: x - rodW / 2, y: y - baseH },
        ],
        fill: "paper",
        stroke: "ink",
        strokeMult: 1,
      });
    
      if (item.showClamp !== false) {
        const cy = y - baseH - (H - baseH) * num(item.clampY, 0.72);
        const cLen = num(item.clampLen, 44);
        // Bosshead block
        parts.polygons.push({
          points: [
            { x: x - 5, y: cy - 5 },
            { x: x + 5, y: cy - 5 },
            { x: x + 5, y: cy + 5 },
            { x: x - 5, y: cy + 5 },
          ],
          fill: "paper",
          stroke: "ink",
          strokeMult: 1,
        });
        // Clamp arm
        const tipX = x + dir * cLen;
        parts.lines.push({ x1: x + dir * 5, y1: cy, x2: tipX - dir * 8, y2: cy, style: "solid", strokeMult: 1.25 });
        // Clamp jaws
        parts.polylines.push({
          points: [
            { x: tipX - dir * 8, y: cy },
            { x: tipX - dir * 2, y: cy - 6 },
            { x: tipX + dir * 4, y: cy - 4 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1,
        });
        parts.polylines.push({
          points: [
            { x: tipX - dir * 8, y: cy },
            { x: tipX - dir * 2, y: cy + 6 },
            { x: tipX + dir * 4, y: cy + 4 },
          ],
          closed: false,
          style: "solid",
          strokeMult: 1,
        });
      }
    
      if (item.label) {
        parts.texts.push({ x: (bL + bR) / 2, y: y + 14, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 5. Hollow Arrow (Block Outline Arrow for Motion / Light / Heat Flow)
    // ---------------------------------------------------------------------------
    
    function normalizeHollowArrow(raw) {
      const ctx = "addHollowArrow";
      const ep = normalizeEndpoints(raw, ctx, 46);
      const fRaw = String(raw.fill || "paper").trim().toLowerCase();
      const fill = fRaw === "ink" || fRaw === "black" ? "ink" : fRaw === "gray" || fRaw === "grey" ? "gray" : "paper";
      const item = {
        kind: "hollowArrow",
        x1: ep.x1,
        y1: ep.y1,
        x2: ep.x2,
        y2: ep.y2,
        shaftWidth: Math.max(3, num(raw.shaftWidth, 7)),
        headWidth: Math.max(8, num(raw.headWidth, 16)),
        headLen: Math.max(6, num(raw.headLen, 14)),
        fill,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      if (raw.labelSide != null) item.labelSide = raw.labelSide;
      return copyPhysicsMeta(item, raw);
    }
    
    function hollowArrowParts(item) {
      const parts = emptyParts();
      const dx = item.x2 - item.x1;
      const dy = item.y2 - item.y1;
      const L = Math.hypot(dx, dy) || 1;
      const ux = dx / L;
      const uy = dy / L;
      const toW = frameTransform(item.x1, item.y1, ux, uy);
      const sw = num(item.shaftWidth, 7) / 2;
      const hw = num(item.headWidth, 16) / 2;
      const hl = Math.min(L * 0.65, num(item.headLen, 14));
      const neck = Math.max(0, L - hl);
    
      parts.polygons.push({
        points: [
          toW(0, -sw),
          toW(neck, -sw),
          toW(neck, -hw),
          toW(L, 0),
          toW(neck, hw),
          toW(neck, sw),
          toW(0, sw),
        ],
        fill: item.fill || "paper",
        stroke: "ink",
        strokeMult: 1.05,
      });
    
      if (item.label) {
        const side = resolveSideSign(item.labelSide, ux, uy, -1);
        const lp = toW(L * 0.45, side * (hw + 11));
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 6. Thermometer (Straight or 90° Bent)
    // ---------------------------------------------------------------------------
    
    function normalizeThermometer(raw) {
      const ctx = "addThermometer";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const item = {
        kind: "thermometer",
        x,
        y,
        length: Math.max(36, num(raw.length, 96)),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, -90),
        bulbR: Math.max(4, num(raw.bulbR, 7)),
        stemWidth: Math.max(4, num(raw.stemWidth, 6)),
        level: Math.min(0.92, Math.max(0.05, num(raw.level, 0.55))),
        ticks: Math.max(0, Math.min(20, Math.round(num(raw.ticks, 6)))),
        bent: raw.bent === true,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function thermometerParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, -90) * DEG;
      const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const L = num(item.length, 96);
      const r = num(item.bulbR, 7);
      const hw = num(item.stemWidth, 6) / 2;
      const lvl = num(item.level, 0.55);
    
      if (item.bent) {
        // 90° bent thermometer: short stem along +u then turns perpendicular along -v
        const bendU = L * 0.34;
        const armV = L * 0.66;
        parts.polygons.push({
          points: [
            toW(r * 0.7, -hw),
            toW(bendU - hw, -hw),
            toW(bendU - hw, -armV),
            toW(bendU + hw, -armV),
            toW(bendU + hw, hw),
            toW(r * 0.7, hw),
          ],
          fill: "paper",
          stroke: "ink",
          strokeMult: 1,
        });
        // Liquid column
        const p0 = toW(0, 0);
        const p1 = toW(bendU, 0);
        const p2 = toW(bendU, -armV * lvl);
        parts.polylines.push({ points: [p0, p1, p2], closed: false, style: "solid", strokeMult: 2 });
        for (let i = 1; i <= (item.ticks || 6); i++) {
          const v = -(armV * 0.15 + (armV * 0.75 * i) / (item.ticks || 6));
          const t0 = toW(bendU + hw, v);
          const t1 = toW(bendU + hw + 3.5, v);
          parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid", strokeMult: 0.7 });
        }
      } else {
        // Straight thermometer: bulb at (0,0), stem from r*0.7 to L
        parts.polygons.push({
          points: [toW(r * 0.65, -hw), toW(L, -hw), toW(L, hw), toW(r * 0.65, hw)],
          fill: "paper",
          stroke: "ink",
          strokeMult: 1,
        });
        // Rounded top cap
        const topC = toW(L, 0);
        parts.arcs.push({ cx: topC.x, cy: topC.y, r: hw, a0: rad - Math.PI / 2, a1: rad + Math.PI / 2, ccw: false, strokeMult: 1 });
        // Liquid thread
        const colEnd = r + (L - r - 6) * lvl;
        const l0 = toW(0, 0);
        const l1 = toW(colEnd, 0);
        parts.lines.push({ x1: l0.x, y1: l0.y, x2: l1.x, y2: l1.y, style: "solid", strokeMult: 2.1 });
        // Graduation ticks
        const nt = item.ticks || 0;
        for (let i = 1; i <= nt; i++) {
          const u = r + 8 + ((L - r - 16) * i) / Math.max(1, nt);
          const t0 = toW(u, hw);
          const t1 = toW(u, hw + 3.5);
          parts.lines.push({ x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y, style: "solid", strokeMult: 0.7 });
        }
      }
    
      // Filled bulb
      parts.circles.push({ cx: item.x, cy: item.y, r, fill: "ink", strokeMult: 1 });
    
      if (item.label) {
        const lp = toW(L * 0.55, -(hw + 14));
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 7. Beaker (Open Glass Vessel + Optional Liquid)
    // ---------------------------------------------------------------------------
    
    function normalizeBeaker(raw) {
      const ctx = "addBeaker";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const lf = String(raw.liquidFill || "water").trim().toLowerCase();
      const liquidFill = lf === "none" ? "none" : lf === "gray" || lf === "grey" ? "gray" : "water";
      const item = {
        kind: "beaker",
        x,
        y,
        width: Math.max(24, num(raw.width, 64)),
        height: Math.max(24, num(raw.height, 78)),
        liquidLevel: Math.min(0.95, Math.max(0, num(raw.liquidLevel, 0.6))),
        liquidFill,
        spout: raw.spout !== false,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      const liquidLabel = cleanStr(raw.liquidLabel);
      if (liquidLabel) item.liquidLabel = liquidLabel;
      return copyPhysicsMeta(item, raw);
    }
    
    function beakerParts(item) {
      const parts = emptyParts();
      const hw = num(item.width, 64) / 2;
      const h = num(item.height, 78);
      const x0 = item.x - hw;
      const x1 = item.x + hw;
      const yTop = item.y - h;
      const yBot = item.y;
    
      // Liquid fill / water lines
      const lvl = num(item.liquidLevel, 0.6);
      if (lvl > 0.02 && item.liquidFill !== "none") {
        const yLiq = yBot - h * lvl;
        if (item.liquidFill === "gray") {
          parts.polygons.push({
            points: [
              { x: x0 + 1, y: yLiq },
              { x: x1 - 1, y: yLiq },
              { x: x1 - 1, y: yBot - 1 },
              { x: x0 + 1, y: yBot - 1 },
            ],
            fill: "gray",
            stroke: "none",
          });
        } else {
          // Staggered horizontal water-ripple dashes
          const rowGap = 7;
          const dashLen = Math.max(6, hw * 0.34);
          const colGap = dashLen * 1.85;
          let row = 0;
          for (let py = yLiq + 5; py < yBot - 3; py += rowGap) {
            const off = (row % 2) * (colGap * 0.5);
            for (let px = x0 + 3 + off; px < x1 - 4; px += colGap) {
              const ex = Math.min(x1 - 3, px + dashLen);
              if (ex - px > 2) {
                parts.lines.push({ x1: px, y1: py, x2: ex, y2: py, style: "solid", strokeMult: 0.65 });
              }
            }
            row++;
          }
        }
        // Meniscus surface line
        parts.lines.push({ x1: x0, y1: yLiq, x2: x1, y2: yLiq, style: "solid", strokeMult: 0.95 });
        if (item.liquidLabel) {
          parts.texts.push({ x: item.x, y: (yLiq + yBot) / 2, text: item.liquidLabel, size: 12, anchor: "middle", italic: false });
        }
      }
    
      // Open U-shaped beaker glass outline with optional pouring spout lip
      const pts = [];
      if (item.spout !== false) pts.push({ x: x0 - 4, y: yTop - 3 });
      pts.push({ x: x0, y: yTop }, { x: x0, y: yBot }, { x: x1, y: yBot }, { x: x1, y: yTop });
      if (item.spout !== false) pts.push({ x: x1 + 4, y: yTop - 3 });
      parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.2 });
    
      if (item.label) {
        parts.texts.push({ x: item.x, y: yBot + 15, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 8. Piston-Cylinder / Syringe
    // ---------------------------------------------------------------------------
    
    function normalizePistonCylinder(raw) {
      const ctx = "addPistonCylinder";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const item = {
        kind: "pistonCylinder",
        x,
        y,
        width: Math.max(18, num(raw.width, 40)),
        height: Math.max(36, num(raw.height != null ? raw.height : raw.length, 88)),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        pistonPos: Math.min(0.85, Math.max(0.15, num(raw.pistonPos, 0.55))),
        showRod: raw.showRod !== false,
      };
      const gasLabel = cleanStr(raw.gasLabel);
      if (gasLabel) item.gasLabel = gasLabel;
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function pistonCylinderParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const hw = num(item.width, 40) / 2;
      const L = num(item.height, 88);
      const wall = 3.5;
    
      // Cylinder walls (closed at u = 0, open at u = L)
      parts.polylines.push({
        points: [toW(L, -hw), toW(0, -hw), toW(0, hw), toW(L, hw)],
        closed: false,
        style: "solid",
        strokeMult: 1.35,
      });
      // Outer wall lip accents
      parts.polylines.push({
        points: [toW(L, -hw - wall), toW(-wall, -hw - wall), toW(-wall, hw + wall), toW(L, hw + wall)],
        closed: false,
        style: "solid",
        strokeMult: 0.85,
      });
      const lipT0 = toW(L, -hw);
      const lipT1 = toW(L, -hw - wall);
      const lipB0 = toW(L, hw);
      const lipB1 = toW(L, hw + wall);
      parts.lines.push({ x1: lipT0.x, y1: lipT0.y, x2: lipT1.x, y2: lipT1.y, style: "solid", strokeMult: 1 });
      parts.lines.push({ x1: lipB0.x, y1: lipB0.y, x2: lipB1.x, y2: lipB1.y, style: "solid", strokeMult: 1 });
    
      // Piston head at u = pU..pU+pThick
      const pThick = Math.max(7, L * 0.11);
      const pU = L * num(item.pistonPos, 0.55);
      parts.polygons.push({
        points: [toW(pU, -hw + 0.5), toW(pU + pThick, -hw + 0.5), toW(pU + pThick, hw - 0.5), toW(pU, hw - 0.5)],
        fill: "gray",
        stroke: "ink",
        strokeMult: 1.05,
      });
      // Diagonal hatch strokes across piston head
      for (let v = -hw + 5; v <= hw - 4; v += 6) {
        const h0 = toW(pU + 1, v - 2);
        const h1 = toW(pU + pThick - 1, v + 3);
        parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 0.7 });
      }
    
      // Piston rod + handle
      if (item.showRod !== false) {
        const rodEnd = L + Math.max(18, L * 0.28);
        const rw = Math.max(2.2, hw * 0.14);
        parts.polygons.push({
          points: [toW(pU + pThick, -rw), toW(rodEnd, -rw), toW(rodEnd, rw), toW(pU + pThick, rw)],
          fill: "paper",
          stroke: "ink",
          strokeMult: 0.95,
        });
        const h0 = toW(rodEnd, -hw * 0.55);
        const h1 = toW(rodEnd, hw * 0.55);
        parts.lines.push({ x1: h0.x, y1: h0.y, x2: h1.x, y2: h1.y, style: "solid", strokeMult: 1.7 });
      }
    
      if (item.gasLabel) {
        const gp = toW(pU * 0.5, 0);
        parts.texts.push({ x: gp.x, y: gp.y, text: item.gasLabel, size: 12, anchor: "middle", italic: false });
      }
      if (item.label) {
        const lp = toW(L * 0.5, hw + wall + 14);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 9. Serpentine Coil (Immersion Heater / Cooling Tube)
    // ---------------------------------------------------------------------------
    
    function normalizeSerpentineCoil(raw) {
      const ctx = "addSerpentineCoil";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const item = {
        kind: "serpentineCoil",
        x,
        y,
        width: Math.max(16, num(raw.width, 40)),
        height: Math.max(24, num(raw.height, 64)),
        loops: Math.max(2, Math.min(12, Math.round(num(raw.loops, 4)))),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        leads: raw.leads !== false,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function serpentineCoilParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const hw = num(item.width, 40) / 2;
      const hh = num(item.height, 64) / 2;
      const loops = Math.max(2, item.loops || 4);
      const dy = (2 * hh) / loops;
      const r = Math.min(hw * 0.35, dy * 0.48);
    
      const pts = [];
      if (item.leads !== false) pts.push(toW(-hw, -hh - 14));
      pts.push(toW(-hw, -hh));
      for (let i = 0; i < loops; i++) {
        const y0 = -hh + i * dy;
        const y1 = y0 + dy;
        const goRight = i % 2 === 0;
        const xEnd = goRight ? hw : -hw;
        const xCorner = goRight ? hw - r : -hw + r;
        pts.push(toW(xCorner, y0));
        // Smooth 180° semicircular bend at end of each horizontal pass
        const cy = (y0 + y1) / 2;
        const segs = 6;
        for (let k = 1; k < segs; k++) {
          const t = k / segs;
          const ang = goRight ? -Math.PI / 2 + t * Math.PI : Math.PI / 2 - t * Math.PI;
          pts.push(toW(xCorner + Math.cos(ang) * r, cy + Math.sin(ang) * (dy / 2)));
        }
        pts.push(toW(xCorner, y1));
        void xEnd;
      }
      const endX = loops % 2 === 1 ? hw : -hw;
      pts.push(toW(endX, hh));
      if (item.leads !== false) pts.push(toW(endX, hh + 14));
    
      parts.polylines.push({ points: pts, closed: false, style: "solid", strokeMult: 1.25 });
      if (item.label) {
        const lp = toW(0, hh + (item.leads !== false ? 26 : 15));
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 10. Eye Cross-Section (Medical Physics Eyeball: Cornea, Lens, Retina)
    // ---------------------------------------------------------------------------
    
    function normalizeEyeCrossSection(raw) {
      const ctx = "addEyeCrossSection";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const item = {
        kind: "eyeCrossSection",
        x,
        y,
        r: Math.max(18, num(raw.r != null ? raw.r : raw.radius, 34)),
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 0),
        showLens: raw.showLens !== false,
        showAxis: raw.showAxis !== false,
        showRetina: raw.showRetina !== false,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function eyeCrossSectionParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 0) * DEG;
      const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const R = num(item.r, 34);
    
      // Main eyeball sclera arc (cornea faces -u by default so light enters from left)
      const corneaSpan = 0.42; // radians half-opening on left (-π)
      parts.arcs.push({
        cx: item.x,
        cy: item.y,
        r: R,
        a0: rad - Math.PI + corneaSpan,
        a1: rad + Math.PI - corneaSpan,
        ccw: false,
        strokeMult: 1.15,
      });
    
      // Cornea bulge curve on the left (-u side)
      const corneaPts = [];
      const steps = 16;
      const uBase = -R * Math.cos(corneaSpan);
      const vMax = R * Math.sin(corneaSpan);
      for (let i = 0; i <= steps; i++) {
        const t = -1 + (2 * i) / steps;
        const v = t * vMax;
        const bulge = Math.sqrt(Math.max(0, 1 - t * t)) * R * 0.28;
        corneaPts.push(toW(uBase - bulge, v));
      }
      parts.polylines.push({ points: corneaPts, closed: false, style: "solid", strokeMult: 1.1 });
    
      // Iris diaphragms (top & bottom)
      const irisU = uBase + R * 0.14;
      const irisGap = vMax * 0.46;
      const iT0 = toW(irisU, -vMax * 0.96);
      const iT1 = toW(irisU, -irisGap);
      const iB0 = toW(irisU, vMax * 0.96);
      const iB1 = toW(irisU, irisGap);
      parts.lines.push({ x1: iT0.x, y1: iT0.y, x2: iT1.x, y2: iT1.y, style: "solid", strokeMult: 1.3 });
      parts.lines.push({ x1: iB0.x, y1: iB0.y, x2: iB1.x, y2: iB1.y, style: "solid", strokeMult: 1.3 });
    
      // Crystalline biconvex lens
      if (item.showLens !== false) {
        const lensU = irisU + R * 0.18;
        const lensH = vMax * 0.85;
        const lensT = R * 0.14;
        const lensPts = [];
        for (let i = 0; i <= 12; i++) {
          const t = -1 + (2 * i) / 12;
          const v = t * lensH;
          lensPts.push(toW(lensU - Math.sqrt(Math.max(0, 1 - t * t)) * lensT, v));
        }
        for (let i = 12; i >= 0; i--) {
          const t = -1 + (2 * i) / 12;
          const v = t * lensH;
          lensPts.push(toW(lensU + Math.sqrt(Math.max(0, 1 - t * t)) * lensT, v));
        }
        parts.polygons.push({ points: lensPts, fill: "paper", stroke: "ink", strokeMult: 0.95 });
      }
    
      // Inner retina highlight arc on right (+u side)
      if (item.showRetina !== false) {
        parts.arcs.push({
          cx: item.x,
          cy: item.y,
          r: R * 0.9,
          a0: rad - 0.95,
          a1: rad + 0.95,
          ccw: false,
          strokeMult: 0.7,
        });
      }
    
      // Optic nerve stub on back-lower right
      const on0 = toW(R * 0.94, R * 0.24);
      const on1 = toW(R * 1.28, R * 0.34);
      const on2 = toW(R * 0.98, R * 0.04);
      const on3 = toW(R * 1.30, R * 0.14);
      parts.lines.push({ x1: on0.x, y1: on0.y, x2: on1.x, y2: on1.y, style: "solid", strokeMult: 1 });
      parts.lines.push({ x1: on2.x, y1: on2.y, x2: on3.x, y2: on3.y, style: "solid", strokeMult: 1 });
    
      // Dashed optical axis
      if (item.showAxis !== false) {
        const a0 = toW(-R * 1.55, 0);
        const a1 = toW(R * 1.12, 0);
        parts.lines.push({ x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, style: "dashed", strokeMult: 0.75 });
      }
    
      if (item.label) {
        const lp = toW(0, R + 15);
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 11. Ultrasound Probe + Gel + Layered Tissue (Medical Physics)
    // ---------------------------------------------------------------------------
    
    function normalizeUltrasoundProbe(raw) {
      const ctx = "addUltrasoundProbe";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const layers = Array.isArray(raw.layers)
        ? raw.layers
            .filter((l) => l && typeof l === "object" && Number(l.thickness) > 0)
            .map((l) => ({
              thickness: Math.max(8, Number(l.thickness)),
              label: cleanStr(l.label),
              shaded: l.shaded === true,
            }))
        : [];
      const item = {
        kind: "ultrasoundProbe",
        x,
        y,
        deg: num(raw.deg != null ? raw.deg : raw.angleDeg, 90),
        scale: Math.max(0.5, num(raw.scale, 1)),
        showGel: raw.showGel !== false,
        layerWidth: Math.max(40, num(raw.layerWidth, 110)),
        layers,
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function ultrasoundProbeParts(item) {
      const parts = emptyParts();
      const rad = num(item.deg, 90) * DEG;
      // +u is the scanning beam direction into tissue (deg=90 -> downward +y)
      const toW = frameTransform(item.x, item.y, Math.cos(rad), Math.sin(rad));
      const sc = num(item.scale, 1);
    
      // Transducer housing (extends along -u behind contact face u = 0)
      const faceW = 14 * sc;
      const bodyW = 9 * sc;
      const neckL = 12 * sc;
      const bodyL = 42 * sc;
      parts.polygons.push({
        points: [
          toW(0, -faceW),
          toW(0, faceW),
          toW(-neckL, bodyW),
          toW(-bodyL, bodyW),
          toW(-bodyL, -bodyW),
          toW(-neckL, -bodyW),
        ],
        fill: "paper",
        stroke: "ink",
        strokeMult: 1.15,
      });
      // Piezo crystal plate line near contact face
      const pz0 = toW(-3.5 * sc, -faceW * 0.88);
      const pz1 = toW(-3.5 * sc, faceW * 0.88);
      parts.lines.push({ x1: pz0.x, y1: pz0.y, x2: pz1.x, y2: pz1.y, style: "solid", strokeMult: 1.4 });
      // Cable exiting rear
      const cb0 = toW(-bodyL, 0);
      const cb1 = toW(-bodyL - 16 * sc, 0);
      parts.lines.push({ x1: cb0.x, y1: cb0.y, x2: cb1.x, y2: cb1.y, style: "solid", strokeMult: 1.1 });
    
      // Coupling gel meniscus between probe face and tissue
      let uCur = 0;
      if (item.showGel !== false) {
        const gelT = 4.5 * sc;
        parts.polygons.push({
          points: [
            toW(0, -faceW * 0.92),
            toW(gelT, -faceW * 1.15),
            toW(gelT, faceW * 1.15),
            toW(0, faceW * 0.92),
          ],
          fill: "gray",
          stroke: "ink",
          strokeMult: 0.75,
        });
        uCur = gelT;
      }
    
      // Layered tissue stack along +u
      const lwHalf = num(item.layerWidth, 110) / 2;
      for (const lay of item.layers || []) {
        const uNext = uCur + lay.thickness;
        parts.polygons.push({
          points: [toW(uCur, -lwHalf), toW(uNext, -lwHalf), toW(uNext, lwHalf), toW(uCur, lwHalf)],
          fill: lay.shaded ? "gray" : "paper",
          stroke: "ink",
          strokeMult: 0.95,
        });
        if (lay.label) {
          const tp = toW((uCur + uNext) / 2, 0);
          parts.texts.push({ x: tp.x, y: tp.y, text: lay.label, size: 12, anchor: "middle", italic: false });
        }
        uCur = uNext;
      }
    
      if (item.label) {
        const lp = toW(-bodyL * 0.55, -(bodyW + 18));
        parts.texts.push({ x: lp.x, y: lp.y, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }
    
    // ---------------------------------------------------------------------------
    // 12. Celestial Body (Sun / Star / Ringed Planet for Astronomy)
    // ---------------------------------------------------------------------------
    
    function normalizeCelestial(raw) {
      const ctx = "addCelestial";
      const x = reqNum(raw.x, "x", ctx);
      const y = reqNum(raw.y, "y", ctx);
      const bRaw = String(raw.body || raw.variant || "sun").trim().toLowerCase();
      const body = bRaw === "star" ? "star" : bRaw === "planet" ? "planet" : "sun";
      const item = {
        kind: "celestial",
        body,
        x,
        y,
        r: Math.max(5, num(raw.r != null ? raw.r : raw.radius, 14)),
        rays: Math.max(6, Math.min(24, Math.round(num(raw.rays, 12)))),
      };
      const label = cleanStr(raw.label);
      if (label) item.label = label;
      return copyPhysicsMeta(item, raw);
    }
    
    function celestialParts(item) {
      const parts = emptyParts();
      const R = num(item.r, 14);
    
      if (item.body === "star") {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? R : R * 0.42;
          pts.push({ x: item.x + Math.cos(ang) * rad, y: item.y + Math.sin(ang) * rad });
        }
        parts.polygons.push({ points: pts, fill: "paper", stroke: "ink", strokeMult: 1.05 });
      } else if (item.body === "planet") {
        parts.circles.push({ cx: item.x, cy: item.y, r: R * 0.72, fill: "paper", strokeMult: 1.1 });
        // Tilted ring ellipse polyline
        const ringPts = [];
        const tilt = -0.32;
        const rx = R * 1.45;
        const ry = R * 0.4;
        for (let i = 0; i <= 24; i++) {
          const t = (i / 24) * Math.PI * 2;
          const lx = Math.cos(t) * rx;
          const ly = Math.sin(t) * ry;
          ringPts.push({
            x: item.x + lx * Math.cos(tilt) - ly * Math.sin(tilt),
            y: item.y + lx * Math.sin(tilt) + ly * Math.cos(tilt),
          });
        }
        parts.polylines.push({ points: ringPts, closed: true, style: "solid", strokeMult: 0.9 });
      } else {
        // Sun: central disk + radiating corona rays
        parts.circles.push({ cx: item.x, cy: item.y, r: R * 0.65, fill: "paper", strokeMult: 1.15 });
        const n = item.rays || 12;
        for (let i = 0; i < n; i++) {
          const ang = (i * Math.PI * 2) / n;
          const r0 = R * 0.82;
          const r1 = i % 2 === 0 ? R * 1.28 : R * 1.08;
          parts.lines.push({
            x1: item.x + Math.cos(ang) * r0,
            y1: item.y + Math.sin(ang) * r0,
            x2: item.x + Math.cos(ang) * r1,
            y2: item.y + Math.sin(ang) * r1,
            style: "solid",
            strokeMult: 0.95,
          });
        }
      }
    
      if (item.label) {
        parts.texts.push({ x: item.x, y: item.y + R * 1.45 + 9, text: item.label, size: 13, anchor: "middle", italic: false });
      }
      return parts;
    }

    function physicsItemParts(item) {
      if (!item || typeof item !== "object") return emptyParts();
      switch (item.kind) {
        case "circuitComponent": return circuitComponentParts(item);
        case "wire": return wireParts(item);
        case "vector": return vectorParts(item);
        case "surface": return surfaceParts(item);
        case "block": return blockParts(item);
        case "pulley": return pulleyParts(item);
        case "spring": return springParts(item);
        case "lens": return lensParts(item);
        case "ray": return rayParts(item);
        case "wave": return waveParts(item);
        case "slits": return slitsParts(item);
        case "eye": return eyeParts(item);
        case "spectrumStrip": return spectrumStripParts(item);
        case "wavefront": return wavefrontParts(item);
        case "particleWave": return particleWaveParts(item);
        case "acoustic": return acousticParts(item);
        case "fieldRegion": return fieldRegionParts(item);
        case "parallelPlates": return parallelPlatesParts(item);
        case "coil": return coilParts(item);
        case "magnet": return magnetParts(item);
        case "rotationArrow": return rotationArrowParts(item);
        case "particle": return particleParts(item);
        case "energyLevels": return energyLevelsParts(item);
        case "cro": return croParts(item);
        case "pivot": return pivotParts(item);
        case "springBalance": return springBalanceParts(item);
        case "ruler": return rulerParts(item);
        case "retortStand": return retortStandParts(item);
        case "hollowArrow": return hollowArrowParts(item);
        case "thermometer": return thermometerParts(item);
        case "beaker": return beakerParts(item);
        case "pistonCylinder": return pistonCylinderParts(item);
        case "serpentineCoil": return serpentineCoilParts(item);
        case "eyeCrossSection": return eyeCrossSectionParts(item);
        case "ultrasoundProbe": return ultrasoundProbeParts(item);
        case "celestial": return celestialParts(item);
        default: return emptyParts();
      }
    }
    function physicsItemBounds(item) {
      const parts = physicsItemParts(item);
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const add = (x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      };
      for (const l of parts.lines) { add(l.x1, l.y1); add(l.x2, l.y2); }
      for (const pl of parts.polylines) { for (const p of pl.points || []) add(p.x, p.y); }
      for (const pg of parts.polygons) { for (const p of pg.points || []) add(p.x, p.y); }
      for (const c of parts.circles) { add(c.cx - c.r, c.cy - c.r); add(c.cx + c.r, c.cy + c.r); }
      for (const a of parts.arcs) {
        add(a.cx + Math.cos(a.a0) * a.r, a.cy + Math.sin(a.a0) * a.r);
        add(a.cx + Math.cos(a.a1) * a.r, a.cy + Math.sin(a.a1) * a.r);
        let sweep = a.ccw ? a.a0 - a.a1 : a.a1 - a.a0;
        while (sweep < 0) sweep += Math.PI * 2;
        if (sweep > Math.PI * 2) sweep = Math.PI * 2;
        for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
          let diff = a.ccw ? a.a0 - ang : ang - a.a0;
          while (diff < 0) diff += Math.PI * 2;
          if (diff <= sweep + 1e-6) add(a.cx + Math.cos(ang) * a.r, a.cy + Math.sin(ang) * a.r);
        }
      }
      for (const t of parts.texts) {
        const fs = Number(t.size) > 0 ? Number(t.size) : 14;
        const tw = Math.max(fs * 0.6, String(t.text || "").length * fs * 0.56);
        const anchor = t.anchor || "middle";
        if (anchor === "start") { add(t.x, t.y - fs * 0.65); add(t.x + tw, t.y + fs * 0.5); }
        else if (anchor === "end") { add(t.x - tw, t.y - fs * 0.65); add(t.x, t.y + fs * 0.5); }
        else { add(t.x - tw / 2, t.y - fs * 0.65); add(t.x + tw / 2, t.y + fs * 0.5); }
      }
      return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
    }
    function translatePhysicsItem(item, dx, dy) {
      const out = structuredClone(item);
      if (Number.isFinite(Number(out.x))) out.x = Number(out.x) + dx;
      if (Number.isFinite(Number(out.y))) out.y = Number(out.y) + dy;
      if (Number.isFinite(Number(out.x1))) out.x1 = Number(out.x1) + dx;
      if (Number.isFinite(Number(out.y1))) out.y1 = Number(out.y1) + dy;
      if (Number.isFinite(Number(out.x2))) out.x2 = Number(out.x2) + dx;
      if (Number.isFinite(Number(out.y2))) out.y2 = Number(out.y2) + dy;
      if (Array.isArray(out.points)) {
        out.points = out.points.map((p) =>
          Array.isArray(p)
            ? [Number(p[0]) + dx, Number(p[1]) + dy]
            : { ...p, x: Number(p.x) + dx, y: Number(p.y) + dy }
        );
      }
      if (Array.isArray(out.sources)) {
        out.sources = out.sources.map((s) =>
          s && typeof s === "object" ? { ...s, x: Number(s.x) + dx, y: Number(s.y) + dy } : s
        );
      }
      return out;
    }
    return { physicsItemParts, physicsItemBounds, translatePhysicsItem };
  })();
  /* @@PHYSICS_ENGINE_END@@ */

  const PHYSICS_BG_KINDS = new Set(["fieldRegion", "surface", "parallelPlates"]);

  function physicsPartsOf(item) {
    if (diagramMod && typeof diagramMod.physicsItemParts === "function") {
      return diagramMod.physicsItemParts(item);
    }
    return PHYSICS_ENGINE.physicsItemParts(item);
  }

  function physicsBoundsOf(item) {
    if (diagramMod && typeof diagramMod.physicsItemBounds === "function") {
      return diagramMod.physicsItemBounds(item);
    }
    return PHYSICS_ENGINE.physicsItemBounds(item);
  }

  function translatePhysicsRecord(item, dx, dy) {
    if (diagramMod && typeof diagramMod.translatePhysicsItem === "function") {
      return diagramMod.translatePhysicsItem(item, dx, dy);
    }
    return PHYSICS_ENGINE.translatePhysicsItem(item, dx, dy);
  }

  function nearestPhysicsHit(wx, wy) {
    const pad = 6 / view.scale;
    const lineTol = 9 / view.scale;
    const LINEAR_KINDS = new Set(["wire", "ray", "vector", "wavefront"]);
    let best = null;
    let bestScore = Infinity;
    for (let i = physics.length - 1; i >= 0; i--) {
      const item = physics[i];
      if (!item || !solutionShown(item)) continue;
      const bb = physicsBoundsOf(item);
      if (!bb) continue;
      if (wx < bb.minX - pad || wx > bb.maxX + pad || wy < bb.minY - pad || wy > bb.maxY + pad) continue;
      if (LINEAR_KINDS.has(item.kind)) {
        const parts = physicsPartsOf(item);
        let minD = Infinity;
        for (const l of parts.lines || []) {
          minD = Math.min(minD, distToSegment({ x: wx, y: wy }, { x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }));
        }
        for (const pl of parts.polylines || []) {
          const pts = pl.points || [];
          for (let k = 0; k < pts.length - 1; k++) {
            minD = Math.min(minD, distToSegment({ x: wx, y: wy }, pts[k], pts[k + 1]));
          }
        }
        for (const a of parts.arcs || []) {
          const dr = Math.abs(Math.hypot(wx - a.cx, wy - a.cy) - a.r);
          minD = Math.min(minD, dr);
        }
        if (minD > lineTol) continue;
        const score = minD * 20;
        if (score < bestScore) {
          bestScore = score;
          best = item;
        }
        continue;
      }
      const area = Math.max(1, (bb.maxX - bb.minX) * (bb.maxY - bb.minY));
      const score = PHYSICS_BG_KINDS.has(item.kind) ? area * 100 : area;
      if (score < bestScore) {
        bestScore = score;
        best = item;
      }
    }
    return best;
  }

  function paintPhysicsItem(c, item, toScreen, baseLw, worldScale, inkHex, paperHex, highlight) {
    if (!item || !solutionShown(item)) return;
    const parts = physicsPartsOf(item);
    const fillOf = (fk) => {
      if (fk === "ink") return inkHex;
      if (fk === "paper") return paperHex;
      if (fk === "gray") return darkCanvas && paperHex !== "#ffffff" ? "rgba(255,255,255,0.16)" : "rgba(102,102,102,0.2)";
      return null;
    };
    const dashFor = (style) => {
      const d = STYLE_DASH[style];
      return d && d.length ? d.map((v) => v * (worldScale * 0.5)) : [];
    };

    c.save();
    for (const pg of parts.polygons || []) {
      const pts = pg.points || [];
      if (pts.length < 3) continue;
      c.beginPath();
      const s0 = toScreen(pts[0].x, pts[0].y);
      c.moveTo(s0.x, s0.y);
      for (let i = 1; i < pts.length; i++) {
        const si = toScreen(pts[i].x, pts[i].y);
        c.lineTo(si.x, si.y);
      }
      c.closePath();
      const fill = fillOf(pg.fill);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (pg.stroke !== "none") {
        c.strokeStyle = inkHex;
        c.lineWidth = baseLw * (pg.strokeMult != null ? pg.strokeMult : 1);
        c.lineJoin = "round";
        c.setLineDash(dashFor(pg.style));
        c.stroke();
      }
    }
    for (const l of parts.lines || []) {
      const a = toScreen(l.x1, l.y1);
      const b = toScreen(l.x2, l.y2);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.strokeStyle = inkHex;
      c.lineWidth = baseLw * (l.strokeMult != null ? l.strokeMult : 1);
      c.lineCap = l.cap || (l.style && l.style !== "solid" ? "butt" : "round");
      c.setLineDash(dashFor(l.style));
      c.stroke();
    }
    for (const pl of parts.polylines || []) {
      const pts = pl.points || [];
      if (pts.length < 2) continue;
      c.beginPath();
      const s0 = toScreen(pts[0].x, pts[0].y);
      c.moveTo(s0.x, s0.y);
      for (let i = 1; i < pts.length; i++) {
        const si = toScreen(pts[i].x, pts[i].y);
        c.lineTo(si.x, si.y);
      }
      if (pl.closed) c.closePath();
      const fill = fillOf(pl.fill);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      c.strokeStyle = inkHex;
      c.lineWidth = baseLw * (pl.strokeMult != null ? pl.strokeMult : 1);
      c.lineCap = pl.style && pl.style !== "solid" ? "butt" : "round";
      c.lineJoin = "round";
      c.setLineDash(dashFor(pl.style));
      c.stroke();
    }
    for (const cir of parts.circles || []) {
      const sc = toScreen(cir.cx, cir.cy);
      const sr = cir.r * worldScale;
      c.beginPath();
      c.arc(sc.x, sc.y, sr, 0, Math.PI * 2);
      const fill = fillOf(cir.fill);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      const sm = cir.strokeMult != null ? cir.strokeMult : 1;
      if (sm > 0) {
        c.strokeStyle = inkHex;
        c.lineWidth = baseLw * sm;
        c.setLineDash(dashFor(cir.style));
        c.stroke();
      }
    }
    for (const arc of parts.arcs || []) {
      const sc = toScreen(arc.cx, arc.cy);
      const sr = arc.r * worldScale;
      c.beginPath();
      c.arc(sc.x, sc.y, sr, arc.a0, arc.a1, !!arc.ccw);
      c.strokeStyle = inkHex;
      c.lineWidth = baseLw * (arc.strokeMult != null ? arc.strokeMult : 1);
      c.lineCap = "round";
      c.setLineDash(dashFor(arc.style));
      c.stroke();
    }
    c.setLineDash([]);
    for (const tx of parts.texts || []) {
      const sp = toScreen(tx.x, tx.y);
      const fs = (Number(tx.size) > 0 ? Number(tx.size) : 14) * (worldScale * 0.75);
      const align = tx.anchor === "start" ? "left" : tx.anchor === "end" ? "right" : "center";
      const deg = Number(tx.rotate);
      if (Number.isFinite(deg) && deg !== 0) {
        c.save();
        c.translate(sp.x, sp.y);
        c.rotate((deg * Math.PI) / 180);
        paintMathOrPlain(c, tx.text || "", 0, 0, fs, inkHex, true, align, "middle", !!tx.bold, tx.italicIfPlain !== false);
        c.restore();
      } else {
        paintMathOrPlain(c, tx.text || "", sp.x, sp.y, fs, inkHex, true, align, "middle", !!tx.bold, tx.italicIfPlain !== false);
      }
    }
    if (highlight) {
      const bb = physicsBoundsOf(item);
      if (bb) {
        const p0 = toScreen(bb.minX - 4, bb.minY - 4);
        const p1 = toScreen(bb.maxX + 4, bb.maxY + 4);
        c.strokeStyle = darkCanvas ? "#7ec8f0" : "#1a4a6e";
        c.lineWidth = 1.2;
        c.setLineDash([4, 3]);
        c.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      }
    }
    c.restore();
  }

  function drawPhysicsItem(item, highlight) {
    paintPhysicsItem(
      ctx,
      item,
      worldToScreen,
      LINE_WIDTH,
      view.scale,
      inkFor(item, highlight),
      edPaper(),
      highlight
    );
  }

  function svgPhysicsFallback(item, toS, scale) {
    if (!item || !solutionShown(item)) return "";
    const parts = physicsPartsOf(item);
    const inkHex = paperInk(item);
    const baseSw = LINE_WIDTH * scale * 0.75;
    const fillOf = (fk) => (fk === "ink" ? inkHex : fk === "paper" ? "#ffffff" : fk === "gray" ? "rgba(102,102,102,0.2)" : "none");
    const dashAttr = (style) => {
      const d = STYLE_DASH[style];
      return d && d.length ? ` stroke-dasharray="${d.map((x) => (x * scale * 0.75).toFixed(2)).join(" ")}"` : "";
    };
    let out = "";
    for (const pg of parts.polygons || []) {
      const pts = (pg.points || []).map((p) => { const s = toS(p.x, p.y); return `${s.x.toFixed(2)},${s.y.toFixed(2)}`; });
      if (pts.length < 3) continue;
      const stroke = pg.stroke === "none" ? "none" : inkHex;
      const sw = (baseSw * (pg.strokeMult != null ? pg.strokeMult : 1)).toFixed(2);
      out += `<polygon points="${pts.join(" ")}" fill="${fillOf(pg.fill)}" stroke="${stroke}"${stroke !== "none" ? ` stroke-width="${sw}" stroke-linejoin="round"` : ""}${dashAttr(pg.style)} />\n`;
    }
    for (const l of parts.lines || []) {
      const a = toS(l.x1, l.y1), b = toS(l.x2, l.y2);
      const sw = (baseSw * (l.strokeMult != null ? l.strokeMult : 1)).toFixed(2);
      const cap = l.cap || (l.style && l.style !== "solid" ? "butt" : "round");
      out += `<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="${inkHex}" stroke-width="${sw}" stroke-linecap="${cap}"${dashAttr(l.style)} />\n`;
    }
    for (const pl of parts.polylines || []) {
      const pts = (pl.points || []).map((p) => { const s = toS(p.x, p.y); return `${s.x.toFixed(2)},${s.y.toFixed(2)}`; });
      if (pts.length < 2) continue;
      const sw = (baseSw * (pl.strokeMult != null ? pl.strokeMult : 1)).toFixed(2);
      const tag = pl.closed ? "polygon" : "polyline";
      out += `<${tag} points="${pts.join(" ")}" fill="${fillOf(pl.fill)}" stroke="${inkHex}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dashAttr(pl.style)} />\n`;
    }
    for (const cir of parts.circles || []) {
      const sc = toS(cir.cx, cir.cy);
      const sr = cir.r * scale;
      const sm = cir.strokeMult != null ? cir.strokeMult : 1;
      out += `<circle cx="${sc.x.toFixed(2)}" cy="${sc.y.toFixed(2)}" r="${sr.toFixed(2)}" fill="${fillOf(cir.fill)}" stroke="${sm > 0 ? inkHex : "none"}"${sm > 0 ? ` stroke-width="${(baseSw * sm).toFixed(2)}"` : ""}${dashAttr(cir.style)} />\n`;
    }
    for (const arc of parts.arcs || []) {
      const sc = toS(arc.cx, arc.cy);
      const sr = arc.r * scale;
      const p0x = sc.x + Math.cos(arc.a0) * sr;
      const p0y = sc.y + Math.sin(arc.a0) * sr;
      const p1x = sc.x + Math.cos(arc.a1) * sr;
      const p1y = sc.y + Math.sin(arc.a1) * sr;
      let sweepSpan = arc.ccw ? arc.a0 - arc.a1 : arc.a1 - arc.a0;
      while (sweepSpan < 0) sweepSpan += Math.PI * 2;
      while (sweepSpan > Math.PI * 2 + 1e-6) sweepSpan -= Math.PI * 2;
      const large = sweepSpan > Math.PI ? 1 : 0;
      const sweep = arc.ccw ? 0 : 1;
      const sw = (baseSw * (arc.strokeMult != null ? arc.strokeMult : 1)).toFixed(2);
      out += `<path d="M${p0x.toFixed(2)},${p0y.toFixed(2)} A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${p1x.toFixed(2)},${p1y.toFixed(2)}" fill="none" stroke="${inkHex}" stroke-width="${sw}" stroke-linecap="round"${dashAttr(arc.style)} />\n`;
    }
    for (const tx of parts.texts || []) {
      const sp = toS(tx.x, tx.y);
      const fs = (Number(tx.size) > 0 ? Number(tx.size) : 14) * scale * 0.75;
      const halo = Math.max(3.5, fs * 0.28);
      const deg = Number(tx.rotate);
      const rot = Number.isFinite(deg) && deg !== 0 ? `transform="rotate(${formatRotateDeg(deg)}, ${sp.x.toFixed(2)}, ${sp.y.toFixed(2)})" ` : "";
      const bold = tx.bold ? 'font-weight="bold" ' : "";
      const attrs = `${rot}${bold}fill="${inkHex}" stroke="#ffffff" stroke-width="${halo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill"`;
      out += svgMathTextTag(tx.text || "", sp.x, sp.y, fs.toFixed(1), attrs, tx.anchor || "middle", "middle", tx.italicIfPlain !== false);
    }
    return out;
  }

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.save();
    ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = edPaper();
    ctx.fillRect(0, 0, w, h);

    if (layers.gridShow) drawActiveGrid(w, h);

    if (points.length === 0 && physics.length === 0 && !draft) {
      const o = worldToScreen(0, 0);
      ctx.strokeStyle = darkCanvas ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(o.x - 20, o.y);
      ctx.lineTo(o.x + 20, o.y);
      ctx.moveTo(o.x, o.y - 20);
      ctx.lineTo(o.x, o.y + 20);
      ctx.stroke();
    }

    for (const f of fills) {
      drawFillShape(f, isSelected("fill", f.id));
    }

    for (const cir of circles) {
      drawCircle(cir, isSelected("circle", cir.id));
    }
    for (const el of ellipses) {
      drawEllipse(el, isSelected("ellipse", el.id));
    }
    for (const sec of sectors) {
      drawSector(sec, isSelected("sector", sec.id));
    }
    for (const ph of physics) {
      if (ph && PHYSICS_BG_KINDS.has(ph.kind)) drawPhysicsItem(ph, isSelected("physics", ph.id));
    }
    drawDedupedSegments();
    for (const ph of physics) {
      if (ph && !PHYSICS_BG_KINDS.has(ph.kind)) drawPhysicsItem(ph, isSelected("physics", ph.id));
    }
    if (layers.helpersShow) {
      for (const mt of midTicks) drawMidTick(mt);
      for (const pm of parallelMarks) {
        drawParallelMark(pm, isSelected("parallelMark", pm.id));
      }
      for (const em of equalMarks) {
        drawEqualMark(em, isSelected("equalMark", em.id));
      }
      for (const ll of lengthLabels) {
        drawLengthLabel(ll, isSelected("lengthLabel", ll.id));
      }
      for (const ra of rightAngles) {
        drawRightAngle(ra, isSelected("rightAngle", ra.id));
      }
      for (const arc of angleArcs) {
        drawAngleArc(arc, isSelected("angleArc", arc.id));
      }
    }
    if (layers.coordsShow) {
      for (const cp of coordPlots) {
        drawCoordPlot(cp, isSelected("coordPlot", cp.id));
      }
      for (const cp of coordPlots) {
        if (isSelected("coordPlot", cp.id)) drawCoordPlotResizeHandles(cp);
      }
    }
    for (const bw of boxWhiskers) {
      drawBoxWhisker(bw, isSelected("boxWhisker", bw.id));
    }
    for (const bc of barCharts) {
      drawBarChart(bc, isSelected("barChart", bc.id));
    }
    for (const p of points) {
      drawPoint(p, isSelected("point", p.id));
    }
    if (layers.helpersShow) {
      for (const lab of labels) {
        drawLabel(lab, isSelected("label", lab.id));
      }
      for (const tx of texts) {
        drawText(tx, isSelected("text", tx.id));
      }
    }

    drawGuides();
    drawExportCropOverlay();
    drawSnapHalo();
    ctx.restore();
  }

  // ——— Interaction ———
  function updateHoverSnap(wx, wy) {
    if (
      tool === "select" ||
      tool === "hand" ||
      tool === "midTick" ||
      tool === "ratio" ||
      tool === "parallel" ||
      tool === "equal" ||
      tool === "length" ||
      tool === "intersect" ||
      (tool === "foot" && draft && draft.kind === "foot")
    ) {
      hoverSnap = null;
      hoverGeomSnap = null;
      updateStatus();
      return;
    }
    let p = null;
    hoverGeomSnap = null;
    if (
      (tool === "rightAngle" || tool === "angleArc") &&
      draft &&
      (draft.kind === "rightAngle" || draft.kind === "angleArc") &&
      draft.vertex
    ) {
      p = snapRightArm(wx, wy, draft.vertex, draft.arm1);
    } else {
      p = snapWorld(wx, wy);
    }
    hoverSnap = p ? p.id : null;
    if (!hoverSnap && tool === "point") {
      hoverGeomSnap = snapToSegmentOrCircle(wx, wy);
    }
    updateStatus();
  }

  function onPointerDown(e) {
    canvas.focus();
    const pos = canvasPos(e);
    const world = screenToWorld(pos.x, pos.y);

    // Middle-button drag = pan (same path as Space / hand tool)
    if (e.button === 1 || (e.button === 0 && (spaceDown || tool === "hand"))) {
      panning = true;
      panLast = pos;
      canvas.classList.add("panning", "active", "space-pan");
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      return;
    }

    // Right-click toggle: non-select → Select (cancel draft); Select → last non-select tool
    if (e.button === 2) {
      e.preventDefault();
      if (tool === "select") {
        if (lastNonSelectTool && lastNonSelectTool !== "select") {
          setTool(lastNonSelectTool);
        }
      } else {
        setTool("select");
      }
      return;
    }

    // Line / ellipse / sector: LMB uses current toolbar line style (S to cycle)
    if (tool === "line" && e.button === 0) {
      e.preventDefault();
      handleLineClick(world, lineStyle || "solid");
      return;
    }
    if (tool === "ellipse" && e.button === 0) {
      e.preventDefault();
      handleEllipseClick(world, lineStyle || "solid");
      return;
    }
    if (tool === "sector" && e.button === 0) {
      e.preventDefault();
      handleSectorClick(world, lineStyle || "solid");
      return;
    }

    // Parallel / equal: LMB uses active mark group (toolbar / G)
    if ((tool === "parallel" || tool === "equal") && e.button === 0) {
      e.preventDefault();
      const group = tool === "parallel" ? activeParallelGroup : activeEqualGroup;
      placeSegMarkAt(world, tool, group);
      return;
    }

    // Label: left = dialog
    if (tool === "label" && e.button === 0) {
      e.preventDefault();
      handleLabelClick(world, true);
      return;
    }

    // Fill: click existing vertices to define a closed polygon
    if (tool === "fill" && e.button === 0) {
      e.preventDefault();
      handleFillClick(world);
      return;
    }

    if (tool === "center" && e.button === 0) {
      e.preventDefault();
      handleCenterClick(world);
      return;
    }

    if (tool === "bearing" && e.button === 0) {
      e.preventDefault();
      handleBearingClick(world);
      return;
    }

    if (e.button !== 0) return;

    if (tool === "exportCrop") {
      draft = {
        kind: "exportCrop",
        x0: world.x,
        y0: world.y,
        x1: world.x,
        y1: world.y,
      };
      statusHint.textContent = "拖曳框選匯出範圍，放開完成";
      draw();
      return;
    }

    if (tool === "select") {
      // Curve labels win over resize handles / plot drag
      const labHit0 = nearestCoordCurveLabelHit(world.x, world.y);
      if (labHit0) {
        setSelection([
          {
            type: "coordPlot",
            id: labHit0.plotId,
            curveId: labHit0.curveId,
            label: true,
          },
        ]);
        drag = {
          kind: "coordCurveLabel",
          plotId: labHit0.plotId,
          curveId: labHit0.curveId,
          startWx: world.x,
          startWy: world.y,
          moved: false,
        };
        canvas.style.cursor = "move";
        draw();
        return;
      }
      const rh = nearestCoordResizeHandle(world.x, world.y);
      if (rh) {
        setSelection([{ type: "coordPlot", id: rh.plotId }]);
        drag = {
          kind: "coordResize",
          plotId: rh.plotId,
          handleId: rh.handleId,
          u: rh.u,
          v: rh.v,
          unit0: rh.unit0,
          startWx: world.x,
          startWy: world.y,
          moved: false,
        };
        draw();
        return;
      }
      const hit = hitTest(world.x, world.y);
      const additive = e.shiftKey;
      if (hit) {
        if (additive) toggleSelect(hit, true);
        else if (!isSelected(hit.type, hit.id)) setSelection([hit]);
        else selected = hit; // keep multi, set primary
        if (hit.type === "label") {
          const lab = labels.find((l) => l.id === hit.id);
          if (lab && labelSizeSelect) labelSizeSelect.value = String(lab.size || DEFAULT_LABEL_SIZE);
        }
        if (hit.type === "rightAngle") {
          const ra = rightAngles.find((r) => r.id === hit.id);
          if (ra && rightAngleSizeSelect) {
            rightAngleSizeSelect.value = String(ra.size || DEFAULT_RA_SIZE);
          }
        }
        if (hit.type === "angleArc") {
          const arc = angleArcs.find((r) => r.id === hit.id);
          if (arc && rightAngleSizeSelect) {
            rightAngleSizeSelect.value = String(arc.size || DEFAULT_RA_SIZE);
          }
        }
        // Multi-drag points / geometry. Labels & marks are helpers-layer:
        // when unlocked, drag their own offsets/sides — do not drag host points.
        const pointIds = new Set();
        for (const s of selection) {
          if (isHelpersLayerItem(s.type)) continue;
          if (s.type === "point") pointIds.add(s.id);
          else if (s.type === "segment") {
            const seg = segmentById(s.id);
            if (seg) { pointIds.add(seg.a); pointIds.add(seg.b); }
          } else if (s.type === "circle") {
            const cir = circles.find((c) => c.id === s.id);
            if (cir) { pointIds.add(cir.centerId); pointIds.add(cir.throughId); }
          } else if (s.type === "ellipse") {
            const el = ellipses.find((c) => c.id === s.id);
            if (el) {
              pointIds.add(el.centerId);
              pointIds.add(el.rxId);
              pointIds.add(el.ryId);
            }
          } else if (s.type === "sector") {
            const sec = sectors.find((c) => c.id === s.id);
            if (sec) {
              pointIds.add(sec.centerId);
              pointIds.add(sec.startId);
              pointIds.add(sec.endId);
            }
          } else if (s.type === "fill") {
            const f = fills.find((x) => x.id === s.id);
            if (f) {
              for (const pid of fillReferencedPointIds(f)) pointIds.add(pid);
            }
          }
        }
        if (pointIds.size) {
          const origins = {};
          for (const id of pointIds) {
            const p = pointById(id);
            if (p) origins[id] = { x: p.x, y: p.y };
          }
          drag = {
            kind: "multi",
            startWx: world.x,
            startWy: world.y,
            origins,
            moved: false,
          };
        } else if (hit.type === "label") {
          const items = selection
            .filter((s) => s.type === "label")
            .map((s) => {
              const lab = labels.find((l) => l.id === s.id);
              return lab
                ? { id: lab.id, ox0: lab.ox || 0, oy0: lab.oy || 0 }
                : null;
            })
            .filter(Boolean);
          if (!items.length) {
            const lab = labels.find((l) => l.id === hit.id);
            if (lab) items.push({ id: lab.id, ox0: lab.ox || 0, oy0: lab.oy || 0 });
          }
          drag = {
            kind: "labels",
            items,
            startWx: world.x,
            startWy: world.y,
            moved: false,
          };
        } else if (hit.type === "text") {
          const items = selection
            .filter((s) => s.type === "text")
            .map((s) => {
              const tx = texts.find((x) => x.id === s.id);
              return tx ? { id: tx.id, x0: tx.x, y0: tx.y } : null;
            })
            .filter(Boolean);
          if (!items.length) {
            const tx = texts.find((x) => x.id === hit.id);
            if (tx) items.push({ id: tx.id, x0: tx.x, y0: tx.y });
          }
          drag = {
            kind: "texts",
            items,
            startWx: world.x,
            startWy: world.y,
            moved: false,
          };
        } else if (
          hit.type === "lengthLabel" ||
          hit.type === "parallelMark" ||
          hit.type === "equalMark"
        ) {
          drag = {
            kind: "markSide",
            type: hit.type,
            id: hit.id,
            moved: false,
          };
        } else if (hit.type === "rightAngle" || hit.type === "angleArc") {
          drag = {
            kind: "markSize",
            type: hit.type,
            id: hit.id,
            moved: false,
          };
        } else if (hit.type === "physics") {
          const physSel = selection.filter((s) => s.type === "physics").map((s) => s.id);
          const ids = physSel.length ? physSel : [hit.id];
          const items = ids
            .map((id) => {
              const ph = physics.find((x) => x.id === id);
              return ph ? { id, orig: structuredClone(ph) } : null;
            })
            .filter(Boolean);
          drag = items.length
            ? {
                kind: "physics",
                items,
                startWx: world.x,
                startWy: world.y,
                moved: false,
              }
            : null;
        } else if (hit.type === "coordPlot") {
          const labHit =
            hit.label || hit.curveId
              ? nearestCoordCurveLabelHit(world.x, world.y)
              : nearestCoordCurveLabelHit(world.x, world.y);
          if (labHit && labHit.plotId === hit.id) {
            drag = {
              kind: "coordCurveLabel",
              plotId: labHit.plotId,
              curveId: labHit.curveId,
              startWx: world.x,
              startWy: world.y,
              moved: false,
            };
          } else {
            const plot = coordPlots.find((p) => p.id === hit.id);
            if (plot) {
              drag = {
                kind: "coordPlot",
                id: hit.id,
                startWx: world.x,
                startWy: world.y,
                ox0: plot.ox,
                oy0: plot.oy,
                moved: false,
              };
            } else drag = null;
          }
        } else {
          drag = null;
        }
      } else {
        if (!additive) setSelection([]);
        draft = {
          kind: "boxSelect",
          x0: world.x,
          y0: world.y,
          x1: world.x,
          y1: world.y,
          additive,
          pointerId: e.pointerId,
        };
        drag = null;
      }
      draw();
      return;
    }

    if (tool === "point") {
      const sn = snapWorld(world.x, world.y);
      if (sn) {
        setSelection([{ type: "point", id: sn.id }]);
      } else {
        const geom = snapToSegmentOrCircle(world.x, world.y);
        if (geom) {
          const endThresh = (SNAP_PX * 0.5) / view.scale;
          let p = null;
          if (geom.kind === "segment") {
            const endA = pointById(geom.aId);
            const endB = pointById(geom.bId);
            if (endA && dist(endA, geom) <= endThresh) p = endA;
            else if (endB && dist(endB, geom) <= endThresh) p = endB;
          } else if (geom.kind === "circle") {
            const thr = pointById(geom.throughId);
            const cen = pointById(geom.centerId);
            if (thr && dist(thr, geom) <= endThresh) p = thr;
            else if (cen && dist(cen, geom) <= endThresh) p = cen;
          }
          if (!p) p = findOrCreatePointAt(geom.x, geom.y);
          setSelection([{ type: "point", id: p.id }]);
        } else {
          const p = addPoint(world.x, world.y);
          setSelection([{ type: "point", id: p.id }]);
        }
      }
      hoverGeomSnap = null;
      draw();
      return;
    }

    if (tool === "rightAngle") {
      handleRightAngleClick(world);
      return;
    }

    if (tool === "angleArc") {
      handleAngleArcClick(world);
      return;
    }

    if (tool === "reflex") {
      handleReflexClick(world);
      return;
    }

    if (tool === "coord") {
      handleCoordClick(world);
      return;
    }

    if (tool === "midTick") {
      const seg = nearestSegmentHit(world.x, world.y);
      if (!seg) {
        statusHint.textContent = "請點選一條線段";
        return;
      }
      // Midpoint point + label only — no short tick stroke
      placeDivisionOnSegment(seg, 0.5, false, nextLetter);
      draw();
      return;
    }

    if (tool === "ratio") {
      const seg = nearestSegmentHit(world.x, world.y);
      if (!seg) {
        statusHint.textContent = "請點選一條線段";
        return;
      }
      pendingRatioSeg = seg.id;
      ratioInput.value = "1:1";
      ratioLabelInput.value = nextLetter;
      ratioDialog.showModal();
      ratioInput.select();
      return;
    }

    if (tool === "perpendicular") {
      const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
      if (!sn) {
        statusHint.textContent = "請點選既有點後向下拖曳定長";
        return;
      }
      draft = {
        kind: "perpendicular",
        from: sn.id,
        cursor: { x: sn.x, y: sn.y },
        pointerId: e.pointerId,
        button: e.button,
      };
      statusHint.textContent = "向下拖曳設定垂線長度，放開完成";
      draw();
      return;
    }

    if (tool === "foot") {
      if (!draft || draft.kind !== "foot") {
        const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
        if (!sn) {
          statusHint.textContent = t("foot_need_point");
          return;
        }
        draft = { kind: "foot", pointId: sn.id, preview: null };
        statusHint.textContent = t("foot_need_segment");
        setSelection([{ type: "point", id: sn.id }]);
        draw();
        return;
      }
      const seg = nearestSegmentHit(world.x, world.y);
      if (!seg) {
        statusHint.textContent = t("foot_need_segment");
        return;
      }
      const fromId = draft.pointId;
      draft = null;
      finishFootDrop(fromId, seg.id);
      return;
    }

    if (tool === "horizontal") {
      const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
      if (!sn) {
        statusHint.textContent = "請點選既有點後左右拖曳定長";
        return;
      }
      draft = {
        kind: "horizontal",
        from: sn.id,
        cursor: { x: sn.x, y: sn.y },
        pointerId: e.pointerId,
        button: e.button,
      };
      statusHint.textContent = "左右拖曳設定水平線長度，放開完成";
      draw();
      return;
    }

    if (tool === "tangent") {
      e.preventDefault();
      let cir = null;
      let pid = null;
      let touch = null;
      const pHit = nearestPointHit(world.x, world.y);
      if (pHit) {
        const ons = circlesThroughPoint(pHit);
        if (ons.length) {
          cir = ons[0];
          pid = pHit.id;
          touch = { x: pHit.x, y: pHit.y };
        }
      }
      if (!cir) {
        cir = nearestCircleHit(world.x, world.y);
        if (!cir) {
          statusHint.textContent = t("tangent_need_circle");
          return;
        }
        touch = projectOntoCircle(cir, world.x, world.y);
        if (!touch) {
          statusHint.textContent = t("tangent_need_circle");
          return;
        }
        const near = nearestPointHit(touch.x, touch.y);
        if (near && pointLiesOnCircle(cir, near, HIT_POINT / view.scale)) {
          pid = near.id;
          touch = { x: near.x, y: near.y };
        }
      }
      draft = {
        kind: "tangent",
        circleId: cir.id,
        pointId: pid,
        touch,
        halfLen: 0,
        cursor: { x: touch.x, y: touch.y },
        pointerId: e.pointerId,
        button: e.button,
      };
      statusHint.textContent = t("hint_tangent");
      draw();
      return;
    }

    if (tool === "circlePart") {
      e.preventDefault();
      const picked = pickCircleTouch(world);
      if (!picked) {
        statusHint.textContent = t("circlePart_need_circle");
        return;
      }
      const { cir, pid, touch } = picked;
      const g = circleGeomBasic(cir);
      draft = {
        kind: "circlePart",
        mode: circlePartMode,
        circleId: cir.id,
        pointId: pid,
        touch,
        endTouch: { x: touch.x, y: touch.y },
        endPointId: pid,
        len: g ? g.r : 0,
        cursor: { x: touch.x, y: touch.y },
        pointerId: e.pointerId,
        button: e.button,
      };
      statusHint.textContent = t("hint_circlePart");
      draw();
      return;
    }

    if (tool === "shape") {
      e.preventDefault();
      const sn = snapWorld(world.x, world.y);
      const x0 = sn ? sn.x : applyGrid(world.x, world.y).x;
      const y0 = sn ? sn.y : applyGrid(world.x, world.y).y;
      draft = {
        kind: "shape",
        mode: shapeMode,
        x0,
        y0,
        x1: x0,
        y1: y0,
        pointerId: e.pointerId,
        button: e.button,
      };
      statusHint.textContent = t("hint_shape");
      draw();
      return;
    }

    if (tool === "circle") {
      const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
      if (!draft || draft.kind !== "circle") {
        const pid = sn ? sn.id : addPoint(world.x, world.y).id;
        draft = { kind: "circle", centerId: pid, cursor: { x: world.x, y: world.y } };
        statusHint.textContent = "再點圓周上一點（半徑點）";
        draw();
        return;
      }
      const through = sn ? sn : addPoint(world.x, world.y);
      if (through.id === draft.centerId) return;
      pushHistory();
      const cir = {
        id: uid(),
        centerId: draft.centerId,
        throughId: through.id,
        style: "solid",
      };
      stampDrawRole(cir);
      circles.push(cir);
      setSelection([{ type: "circle", id: circles[circles.length - 1].id }]);
      draft = null;
      updateStatus();
      draw();
      return;
    }

    if (tool === "intersect") {
      const seg = nearestSegmentHit(world.x, world.y);
      if (!seg) {
        statusHint.textContent = "請點選線段";
        return;
      }
      if (!draft || draft.kind !== "intersect") {
        draft = { kind: "intersect", seg1: seg.id };
        statusHint.textContent = "請再點第二條線段";
        draw();
        return;
      }
      if (seg.id === draft.seg1) return;
      const s1 = segmentById(draft.seg1);
      const s2 = seg;
      draft = null;
      if (!s1 || !s2) return;
      const a = pointById(s1.a), b = pointById(s1.b);
      const c = pointById(s2.a), d = pointById(s2.b);
      if (!a || !b || !c || !d) return;
      const hit = lineIntersection(a, b, c, d);
      if (!hit) {
        statusHint.textContent = "兩線平行，無交點";
        updateStatus();
        draw();
        return;
      }
      pushHistory();
      const pt = findOrCreatePointAt(hit.x, hit.y, true);
      if (
        pt &&
        !pt.construction &&
        pt.id !== a.id &&
        pt.id !== b.id &&
        pt.id !== c.id &&
        pt.id !== d.id
      ) {
        pt.construction = {
          kind: "intersection",
          of1: { kind: "ref", id: s1.id },
          of2: { kind: "ref", id: s2.id },
          extendLines: true,
        };
      }
      history[histIndex] = snapshot();
      setSelection([{ type: "point", id: pt.id }]);
      openLabelPrompt(pt.id, nextLetter);
      updateStatus();
      draw();
      return;
    }

    if (tool === "length") {
      const seg = nearestSegmentHit(world.x, world.y);
      if (!seg) {
        statusHint.textContent = "請點選要標註長度的線段";
        return;
      }
      pendingLengthSeg = seg.id;
      if (lengthInput) lengthInput.value = "6";
      if (lengthDialog) {
        lengthDialog.showModal();
        if (lengthInput) lengthInput.select();
      }
      return;
    }

  }

  /** Drop foot of perpendicular from point onto the line through a segment. */
  function finishFootDrop(pointId, segmentId) {
    const from = pointById(pointId);
    const seg = segmentById(segmentId);
    if (!from || !seg) return;
    const a = pointById(seg.a);
    const b = pointById(seg.b);
    if (!a || !b) return;
    const proj = projectPointToLine(from, a, b);
    if (!proj.ok) {
      statusHint.textContent = t("foot_need_segment");
      updateStatus();
      draw();
      return;
    }
    if (Math.hypot(from.x - proj.x, from.y - proj.y) < 1e-6) {
      statusHint.textContent = t("foot_on_line");
      updateStatus();
      draw();
      return;
    }
    pushHistory();
    let footPt = null;
    const near = snapWorld(proj.x, proj.y);
    if (near && dist(near, { x: proj.x, y: proj.y }) < (SNAP_PX * 0.6) / view.scale) {
      footPt = near;
      if (footPt.marker !== "foot" && footPt.marker !== "x") footPt.marker = "foot";
    } else {
      footPt = addPoint(proj.x, proj.y, true, "foot", true);
    }
    const style = lineStyle || "solid";
    if (footPt && footPt.id !== a.id && footPt.id !== b.id && !footPt.construction) {
      footPt.construction = { kind: "foot", from: from.id, a: a.id, b: b.id };
    }
    const altitude = addSegment(from.id, footPt.id, style, true);
    history[histIndex] = snapshot();
    const sel = [{ type: "point", id: footPt.id }];
    if (altitude) sel.unshift({ type: "segment", id: altitude.id });
    setSelection(sel);
    openLabelPrompt(footPt.id, nextLetter);
    updateStatus();
    draw();
  }

  /**
   * Screen-vertical foot: lock x to origin, only allow downward (+y).
   * Snap only if an existing point lies nearly on that vertical (≤1.5px),
   * otherwise a side snap would create a non-vertical segment.
   */
  function perpFootFromCursor(from, world) {
    const y = Math.max(from.y, world.y);
    const colinearPx = 1.5 / view.scale;
    const alongThresh = SNAP_PX / view.scale;
    const sn = snapWorld(from.x, y, from.id);
    if (
      sn &&
      Math.abs(sn.x - from.x) <= colinearPx &&
      sn.y >= from.y + colinearPx &&
      Math.abs(sn.y - y) <= alongThresh
    ) {
      return { x: from.x, y: sn.y, snapId: sn.id };
    }
    return { x: from.x, y, snapId: null };
  }

  function horizEndFromCursor(from, world) {
    const x = world.x;
    const colinearPx = 1.5 / view.scale;
    const alongThresh = SNAP_PX / view.scale;
    const sn = snapWorld(x, from.y, from.id);
    if (
      sn &&
      Math.abs(sn.y - from.y) <= colinearPx &&
      Math.abs(sn.x - x) <= alongThresh
    ) {
      return { x: sn.x, y: from.y, snapId: sn.id };
    }
    return { x, y: from.y, snapId: null };
  }

  function finishHorizontal() {
    if (!draft || draft.kind !== "horizontal") return;
    const from = pointById(draft.from);
    const cursor = draft.cursor;
    draft = null;
    if (!from || !cursor) {
      updateStatus();
      draw();
      return;
    }
    const minLen = HORIZ_MIN_PX / view.scale;
    const end = horizEndFromCursor(from, cursor);
    if (Math.abs(end.x - from.x) < minLen) {
      statusHint.textContent = "拖曳太短，已取消";
      updateStatus();
      draw();
      return;
    }
    pushHistory();
    let endId = end.snapId;
    if (endId) {
      const existing = pointById(endId);
      if (!existing || Math.abs(existing.y - from.y) > 1.5 / view.scale) endId = null;
    }
    if (!endId) endId = addPoint(end.x, from.y, true).id;
    const seg = addSegment(from.id, endId, "solid", true);
    history[histIndex] = snapshot();
    setSelection(
      seg ? [{ type: "segment", id: seg.id }] : [{ type: "point", id: endId }]
    );
    updateStatus();
    draw();
  }

  function finishTangent() {
    if (!draft || draft.kind !== "tangent") return;
    const cir = circles.find((c) => c.id === draft.circleId);
    const touch = draft.touch ? { x: draft.touch.x, y: draft.touch.y } : null;
    const existingPid = draft.pointId || null;
    const halfLen = Math.abs(Number(draft.halfLen) || 0);
    const style = lineStyle || "solid";
    draft = null;
    if (!cir || !touch) {
      updateStatus();
      draw();
      return;
    }
    const minHalf = TANGENT_MIN_PX / view.scale / 2;
    if (halfLen < minHalf) {
      statusHint.textContent = t("tangent_too_short");
      updateStatus();
      draw();
      return;
    }
    const tan = tangentUnitAt(cir, touch);
    if (!tan) {
      statusHint.textContent = t("tangent_need_circle");
      updateStatus();
      draw();
      return;
    }
    pushHistory();
    let pid = existingPid;
    if (pid && !pointById(pid)) pid = null;
    if (!pid) {
      const eps = HIT_POINT / view.scale;
      const near = nearestPointHit(touch.x, touch.y);
      if (near && pointLiesOnCircle(cir, near, eps)) pid = near.id;
      else pid = addPoint(touch.x, touch.y, true, null, true).id;
    }
    const p = pointById(pid) || touch;
    const aId = addPoint(p.x - halfLen * tan.tx, p.y - halfLen * tan.ty, true, null, true).id;
    const bId = addPoint(p.x + halfLen * tan.tx, p.y + halfLen * tan.ty, true, null, true).id;
    const tangentRec = {
      kind: "tangent",
      circleId: cir.id,
      touchId: pid,
      halfLen,
      order: "ccw",
    };
    const aPt = pointById(aId);
    const bPt = pointById(bId);
    if (aPt && !aPt.construction) aPt.construction = { ...tangentRec, end: "a" };
    if (bPt && !bPt.construction) bPt.construction = { ...tangentRec, end: "b" };
    const seg = addSegment(aId, bId, style, true);
    history[histIndex] = snapshot();
    setSelection(seg ? [{ type: "segment", id: seg.id }] : [{ type: "point", id: aId }]);
    updateStatus();
    draw();
  }

  function regularPolygonCorners(n, cx, cy, r, startAng) {
    const pts = [];
    const a0 = startAng != null ? startAng : -Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i * 2 * Math.PI) / n;
      pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
    return pts;
  }

  /** Fit a builtin template cell-spec into a world drag rect (uniform scale, centered). */
  function solidTemplateLayout(spec, x0, y0, x1, y1) {
    if (!spec || !spec.pts || !spec.pts.length) return null;
    const minSize = 8 / view.scale;
    if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
    let minC = Infinity;
    let maxC = -Infinity;
    let minR = Infinity;
    let maxR = -Infinity;
    for (const row of spec.pts) {
      minC = Math.min(minC, row[0]);
      maxC = Math.max(maxC, row[0]);
      minR = Math.min(minR, row[1]);
      maxR = Math.max(maxR, row[1]);
    }
    const cellW = Math.max(1e-6, maxC - minC);
    const cellH = Math.max(1e-6, maxR - minR);
    const left = Math.min(x0, x1);
    const right = Math.max(x0, x1);
    const top = Math.min(y0, y1);
    const bot = Math.max(y0, y1);
    const boxW = right - left;
    const boxH = bot - top;
    const scale = Math.min(boxW / (cellW * GRID_SIZE), boxH / (cellH * GRID_SIZE));
    if (!(scale > 1e-9)) return null;
    const worldW = cellW * GRID_SIZE * scale;
    const worldH = cellH * GRID_SIZE * scale;
    const ox = left + (boxW - worldW) / 2 - minC * GRID_SIZE * scale;
    const oy = top + (boxH - worldH) / 2 - minR * GRID_SIZE * scale;
    const pts = spec.pts.map((row) => {
      let x = row[0] * GRID_SIZE * scale + ox;
      let y = row[1] * GRID_SIZE * scale + oy;
      if (gridSnap) {
        const g = latticeSnap(x, y);
        x = g.x;
        y = g.y;
      }
      return { x, y, lab: row[2], ox: row[3], oy: row[4], marker: row[5] };
    });
    return { type: "solid", spec, pts, scale, originX: ox, originY: oy, worldW, worldH };
  }

  /** @returns {null|{type:"poly",corners:Array}|{type:"circle",center,through}|{type:"semicircle",a,b,center}|{type:"solid",spec,pts}} */
  function shapeGeometryFromDrag(mode, x0, y0, x1, y1) {
    const minSize = 8 / view.scale;
    if (isSolidShapeMode(mode)) {
      const spec = BUILTIN_TEMPLATES[mode];
      return solidTemplateLayout(spec, x0, y0, x1, y1);
    }
    if (mode === "circle") {
      const r = Math.hypot(x1 - x0, y1 - y0);
      if (r < minSize) return null;
      return { type: "circle", center: { x: x0, y: y0 }, through: { x: x1, y: y1 } };
    }
    if (mode === "hemisphere" || mode === "sphere") {
      const r = Math.hypot(x1 - x0, y1 - y0);
      if (r < minSize) return null;
      return {
        type: "round3d",
        kind: mode,
        x: x0,
        y: y0,
        w: r,
        opening: mode === "hemisphere" && y1 < y0 ? "down" : "up",
      };
    }
    if (mode === "semicircle") {
      const dx = x1 - x0;
      if (Math.abs(dx) < minSize) return null;
      const left = x0 <= x1 ? x0 : x1;
      const right = x0 <= x1 ? x1 : x0;
      const yBase = y0;
      const r = (right - left) / 2;
      const cx = (left + right) / 2;
      const preferUp = y1 < y0;
      // Order endpoints so minor semicircle bulges toward drag side (see sectorGeom).
      const a = preferUp ? { x: right, y: yBase } : { x: left, y: yBase };
      const b = preferUp ? { x: left, y: yBase } : { x: right, y: yBase };
      return { type: "semicircle", a, b, center: { x: cx, y: yBase }, r };
    }
    if (mode === "square") {
      const s = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      if (s < minSize) return null;
      const sx = x1 >= x0 ? 1 : -1;
      const sy = y1 >= y0 ? 1 : -1;
      return {
        type: "poly",
        corners: [
          { x: x0, y: y0 },
          { x: x0 + sx * s, y: y0 },
          { x: x0 + sx * s, y: y0 + sy * s },
          { x: x0, y: y0 + sy * s },
        ],
      };
    }
    if (mode === "rect") {
      if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
      return {
        type: "poly",
        corners: [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: x1, y: y1 },
          { x: x0, y: y1 },
        ],
      };
    }
    if (mode === "rhombus") {
      if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      return {
        type: "poly",
        corners: [
          { x: cx, y: y0 },
          { x: x1, y: cy },
          { x: cx, y: y1 },
          { x: x0, y: cy },
        ],
      };
    }
    if (mode === "parallelogram") {
      if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
      const shear = (x1 - x0) * 0.35;
      return {
        type: "poly",
        corners: [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: x1 + shear, y: y1 },
          { x: x0 + shear, y: y1 },
        ],
      };
    }
    if (mode === "trapezoid") {
      if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
      const left = Math.min(x0, x1);
      const right = Math.max(x0, x1);
      const w = right - left;
      const inset = w * 0.22;
      return {
        type: "poly",
        corners: [
          { x: left, y: y0 },
          { x: right, y: y0 },
          { x: right - inset, y: y1 },
          { x: left + inset, y: y1 },
        ],
      };
    }
    if (mode === "kite") {
      if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
      const left = Math.min(x0, x1);
      const right = Math.max(x0, x1);
      const top = Math.min(y0, y1);
      const bot = Math.max(y0, y1);
      const cx = (left + right) / 2;
      const midY = top + (bot - top) * 0.38;
      return {
        type: "poly",
        corners: [
          { x: cx, y: top },
          { x: right, y: midY },
          { x: cx, y: bot },
          { x: left, y: midY },
        ],
      };
    }
    if (mode === "equilateral") {
      const base = x1 - x0;
      if (Math.abs(base) < minSize) return null;
      const h = (Math.abs(base) * Math.sqrt(3)) / 2;
      const midX = (x0 + x1) / 2;
      const preferUp = y1 < y0;
      return {
        type: "poly",
        corners: [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: midX, y: preferUp ? y0 - h : y0 + h },
        ],
      };
    }
    if (mode === "iso") {
      if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
      return {
        type: "poly",
        corners: [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: (x0 + x1) / 2, y: y1 },
        ],
      };
    }
    if (mode === "rightTri") {
      if (Math.abs(x1 - x0) < minSize || Math.abs(y1 - y0) < minSize) return null;
      return {
        type: "poly",
        corners: [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: x0, y: y1 },
        ],
      };
    }
    if (mode === "isoRight") {
      const s = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      if (s < minSize) return null;
      const sx = x1 >= x0 ? 1 : -1;
      const sy = y1 >= y0 ? 1 : -1;
      return {
        type: "poly",
        corners: [
          { x: x0, y: y0 },
          { x: x0 + sx * s, y: y0 },
          { x: x0, y: y0 + sy * s },
        ],
      };
    }
    if (mode === "pentagon" || mode === "hexagon") {
      const w = Math.abs(x1 - x0);
      const h = Math.abs(y1 - y0);
      const s = Math.max(w, h);
      if (s < minSize) return null;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const r = s / 2;
      const n = mode === "pentagon" ? 5 : 6;
      return { type: "poly", corners: regularPolygonCorners(n, cx, cy, r) };
    }
    return null;
  }

  /** Back-compat helper for preview/callers that expect corner arrays. */
  function shapeCornersFromDrag(mode, x0, y0, x1, y1) {
    const g = shapeGeometryFromDrag(mode, x0, y0, x1, y1);
    return g && g.type === "poly" ? g.corners : null;
  }

  /** Commit a solid template layout from the shape tool (stay on shape tool). */
  function commitSolidShapeLayout(geom) {
    const spec = geom.spec;
    const before = snapshotIdSets();
    const pts = geom.pts.map((row) => {
      const p = addPoint(row.x, row.y, true, row.marker || null, true);
      if (row.lab) {
        addLabel(
          p.id,
          row.lab,
          row.ox != null ? row.ox : 0,
          row.oy != null ? row.oy : -14,
          labelFontSize,
          true
        );
      }
      return p;
    });
    for (const row of spec.segs || []) {
      const [i, j, st] = row;
      if (!pts[i] || !pts[j]) continue;
      addSegment(pts[i].id, pts[j].id, st || "solid", true);
    }
    for (const row of spec.circles || []) {
      const [ci, ti, st] = row;
      if (!pts[ci] || !pts[ti]) continue;
      circles.push({
        id: uid(),
        centerId: pts[ci].id,
        throughId: pts[ti].id,
        style: st || "solid",
      });
    }
    for (const row of spec.ellipses || []) {
      const [ci, rxi, ryi, st, back] = row;
      if (!pts[ci] || !pts[rxi] || !pts[ryi]) continue;
      ellipses.push({
        id: uid(),
        centerId: pts[ci].id,
        rxId: pts[rxi].id,
        ryId: pts[ryi].id,
        style: st || "solid",
        backDashed: !!back,
      });
    }
    for (const row of spec.rightAngles || []) {
      const [v, a1, a2] = row;
      if (!pts[v] || !pts[a1] || !pts[a2]) continue;
      rightAngles.push({
        id: uid(),
        vertex: pts[v].id,
        arm1: pts[a1].id,
        arm2: pts[a2].id,
        size: rightAngleSize,
      });
    }
    if (spec.nextLetter) nextLetter = spec.nextLetter;
    history[histIndex] = snapshot();
    selectCreatedSince(before);
    updateStatus();
    draw();
  }

  function finishShape() {
    if (!draft || draft.kind !== "shape") return;
    const mode = draft.mode || shapeMode;
    const x0 = draft.x0;
    const y0 = draft.y0;
    const x1 = draft.x1;
    const y1 = draft.y1;
    const style = lineStyle || "solid";
    draft = null;
    const geom = shapeGeometryFromDrag(mode, x0, y0, x1, y1);
    if (!geom) {
      statusHint.textContent = t("shape_too_small");
      updateStatus();
      draw();
      return;
    }
    if (geom.type === "round3d") {
      const op = { op: "addShape", kind: geom.kind, x: geom.x, y: geom.y, w: geom.w, style };
      if (geom.kind === "hemisphere") op.opening = geom.opening;
      runEditorOps([op]).then((res) => {
        if (!res) {
          statusHint.textContent = t("shape_too_small");
          updateStatus();
          draw();
        }
      });
      return;
    }
    if (geom.type === "solid" && solidExtrasActive()) {
      commitSolidViaOps(geom, mode);
      return;
    }
    pushHistory();
    if (geom.type === "solid") {
      commitSolidShapeLayout(geom);
      return;
    }
    if (geom.type === "circle") {
      const cId = addPoint(geom.center.x, geom.center.y, true, null, true).id;
      const tId = addPoint(geom.through.x, geom.through.y, true, null, true).id;
      const cir = { id: uid(), centerId: cId, throughId: tId, style };
      stampDrawRole(cir);
      circles.push(cir);
      history[histIndex] = snapshot();
      setSelection([{ type: "circle", id: cir.id }]);
      updateStatus();
      draw();
      return;
    }
    if (geom.type === "semicircle") {
      const aId = addPoint(geom.a.x, geom.a.y, true, null, true).id;
      const bId = addPoint(geom.b.x, geom.b.y, true, null, true).id;
      const cId = addPoint(geom.center.x, geom.center.y, true, null, true).id;
      const seg = addSegment(aId, bId, style, true);
      const sec = {
        id: uid(),
        centerId: cId,
        startId: aId,
        endId: bId,
        style,
        mode: "arc",
      };
      stampDrawRole(sec);
      sectors.push(sec);
      history[histIndex] = snapshot();
      const sel = [{ type: "sector", id: sec.id }];
      if (seg) sel.push({ type: "segment", id: seg.id });
      setSelection(sel);
      updateStatus();
      draw();
      return;
    }
    const corners = geom.corners;
    // Equilateral helpers: unlabeled id_… points + dotted construction edges; keep named labels elsewhere.
    if (mode === "equilateral") shapeMode = "equilateral";
    const edgeStyle = mode === "equilateral" ? "dotted" : style;
    const ids = corners.map((p) => addPoint(p.x, p.y, true, null, true).id);
    const newSegs = [];
    for (let i = 0; i < ids.length; i++) {
      const a = ids[i];
      const b = ids[(i + 1) % ids.length];
      const seg = addSegment(a, b, edgeStyle, true);
      if (seg) newSegs.push({ type: "segment", id: seg.id });
    }
    history[histIndex] = snapshot();
    setSelection(newSegs.length ? newSegs : ids.map((id) => ({ type: "point", id })));
    updateStatus();
    draw();
  }

  function pickCircleTouch(world) {
    let cir = null;
    let pid = null;
    let touch = null;
    const pHit = nearestPointHit(world.x, world.y);
    if (pHit) {
      const ons = circlesThroughPoint(pHit);
      if (ons.length) {
        cir = ons[0];
        pid = pHit.id;
        touch = { x: pHit.x, y: pHit.y };
      }
    }
    if (!cir) {
      cir = nearestCircleHit(world.x, world.y);
      if (!cir) return null;
      touch = projectOntoCircle(cir, world.x, world.y);
      if (!touch) return null;
      const near = nearestPointHit(touch.x, touch.y);
      if (near && pointLiesOnCircle(cir, near, HIT_POINT / view.scale)) {
        pid = near.id;
        touch = { x: near.x, y: near.y };
      }
    }
    return { cir, pid, touch };
  }

  function finishCirclePart() {
    if (!draft || draft.kind !== "circlePart") return;
    const mode = draft.mode || circlePartMode;
    const cir = circles.find((c) => c.id === draft.circleId);
    const style = lineStyle || "solid";
    const g = circleGeomBasic(cir);
    const startTouch = draft.touch ? { x: draft.touch.x, y: draft.touch.y } : null;
    const startPid = draft.pointId || null;
    const endTouch = draft.endTouch ? { x: draft.endTouch.x, y: draft.endTouch.y } : null;
    const endPid = draft.endPointId || null;
    draft = null;
    if (!cir || !g || !startTouch) {
      updateStatus();
      draw();
      return;
    }
    const minLen = TANGENT_MIN_PX / view.scale;
    if (mode === "chord") {
      if (!endTouch || dist(startTouch, endTouch) < minLen) {
        statusHint.textContent = t("circlePart_too_short");
        updateStatus();
        draw();
        return;
      }
      pushHistory();
      let aId = startPid;
      let bId = endPid;
      if (!aId || !pointById(aId)) {
        aId = addPoint(startTouch.x, startTouch.y, true, null, true).id;
      }
      if (!bId || !pointById(bId)) {
        bId = addPoint(endTouch.x, endTouch.y, true, null, true).id;
      }
      const seg = addSegment(aId, bId, style, true);
      history[histIndex] = snapshot();
      setSelection(seg ? [{ type: "segment", id: seg.id }] : [{ type: "point", id: aId }]);
      updateStatus();
      draw();
      return;
    }
    if (mode === "diameter") {
      const dx = endTouch ? endTouch.x - g.c.x : startTouch.x - g.c.x;
      const dy = endTouch ? endTouch.y - g.c.y : startTouch.y - g.c.y;
      const L = Math.hypot(dx, dy) || 1;
      if (L < minLen / 4) {
        statusHint.textContent = t("circlePart_too_short");
        updateStatus();
        draw();
        return;
      }
      const ux = dx / L;
      const uy = dy / L;
      const a = { x: g.c.x - g.r * ux, y: g.c.y - g.r * uy };
      const b = { x: g.c.x + g.r * ux, y: g.c.y + g.r * uy };
      pushHistory();
      const aId = addPoint(a.x, a.y, true, null, true).id;
      const bId = addPoint(b.x, b.y, true, null, true).id;
      const seg = addSegment(aId, bId, style, true);
      history[histIndex] = snapshot();
      setSelection(seg ? [{ type: "segment", id: seg.id }] : [{ type: "point", id: aId }]);
      updateStatus();
      draw();
      return;
    }
    // radius: center → rim point along drag direction
    let rim = endTouch || startTouch;
    if (endTouch) {
      const dx = endTouch.x - g.c.x;
      const dy = endTouch.y - g.c.y;
      const L = Math.hypot(dx, dy) || 1;
      const useR = Math.min(g.r, Math.max(minLen, L));
      rim = { x: g.c.x + (dx / L) * useR, y: g.c.y + (dy / L) * useR };
    } else {
      rim = projectOntoCircle(cir, startTouch.x, startTouch.y) || startTouch;
    }
    if (dist(g.c, rim) < minLen) {
      statusHint.textContent = t("circlePart_too_short");
      updateStatus();
      draw();
      return;
    }
    pushHistory();
    let cId = cir.centerId;
    if (!pointById(cId)) cId = addPoint(g.c.x, g.c.y, true, null, true).id;
    let rId = endPid || startPid;
    const existing = rId ? pointById(rId) : null;
    if (!existing || dist(existing, rim) > HIT_POINT / view.scale) {
      rId = addPoint(rim.x, rim.y, true, null, true).id;
    }
    const seg = addSegment(cId, rId, style, true);
    history[histIndex] = snapshot();
    setSelection(seg ? [{ type: "segment", id: seg.id }] : [{ type: "point", id: rId }]);
    updateStatus();
    draw();
  }

  /** Collect movable point centers from current selection for align/distribute. */
  function alignablePointEntries() {
    const map = new Map();
    function addPid(id) {
      const p = pointById(id);
      if (p && !map.has(id)) map.set(id, p);
    }
    for (const s of selection) {
      if (s.type === "point") addPid(s.id);
      else if (s.type === "segment") {
        const seg = segmentById(s.id);
        if (seg) {
          addPid(seg.a);
          addPid(seg.b);
        }
      } else if (s.type === "circle") {
        const cir = circles.find((c) => c.id === s.id);
        if (cir) {
          addPid(cir.centerId);
          addPid(cir.throughId);
        }
      } else if (s.type === "ellipse") {
        const el = ellipses.find((c) => c.id === s.id);
        if (el) {
          addPid(el.centerId);
          addPid(el.rxId);
          addPid(el.ryId);
        }
      } else if (s.type === "sector") {
        const sec = sectors.find((c) => c.id === s.id);
        if (sec) {
          addPid(sec.centerId);
          addPid(sec.startId);
          addPid(sec.endId);
        }
      } else if (s.type === "fill") {
        const f = fills.find((x) => x.id === s.id);
        if (f) for (const pid of fillReferencedPointIds(f)) addPid(pid);
      } else if (s.type === "label") {
        const lab = labels.find((l) => l.id === s.id);
        if (lab) addPid(lab.pointId);
      }
    }
    return [...map.values()];
  }

  function selectedSegmentsForAlign() {
    const segs = [];
    for (const s of selection) {
      if (s.type === "segment") {
        const seg = segmentById(s.id);
        if (seg) segs.push(seg);
      }
    }
    return segs;
  }

  function runAlignAction(action) {
    if (action === "equalLen") {
      const segs = selectedSegmentsForAlign();
      if (segs.length < 2) {
        statusHint.textContent = t("tip_align_equalLen");
        return;
      }
      pushHistory();
      const lens = segs.map((seg) => {
        const a = pointById(seg.a);
        const b = pointById(seg.b);
        return a && b ? dist(a, b) : 0;
      });
      const target = lens.reduce((s, v) => s + v, 0) / lens.length;
      for (const seg of segs) {
        const a = pointById(seg.a);
        const b = pointById(seg.b);
        if (!a || !b) continue;
        const cur = dist(a, b);
        if (cur < 1e-9) continue;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const ux = (b.x - a.x) / cur;
        const uy = (b.y - a.y) / cur;
        const half = target / 2;
        a.x = mx - ux * half;
        a.y = my - uy * half;
        b.x = mx + ux * half;
        b.y = my + uy * half;
      }
      draw();
      return;
    }
    const pts = alignablePointEntries();
    if (pts.length < 2) return;
    if ((action === "distH" || action === "distV") && pts.length < 3) {
      statusHint.textContent =
        action === "distH" ? t("tip_align_distH") : t("tip_align_distV");
      return;
    }
    pushHistory();
    if (action === "left") {
      const x = Math.min(...pts.map((p) => p.x));
      for (const p of pts) p.x = x;
    } else if (action === "right") {
      const x = Math.max(...pts.map((p) => p.x));
      for (const p of pts) p.x = x;
    } else if (action === "center") {
      const x = (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2;
      for (const p of pts) p.x = x;
    } else if (action === "top") {
      const y = Math.min(...pts.map((p) => p.y));
      for (const p of pts) p.y = y;
    } else if (action === "bottom") {
      const y = Math.max(...pts.map((p) => p.y));
      for (const p of pts) p.y = y;
    } else if (action === "middle") {
      const y = (Math.min(...pts.map((p) => p.y)) + Math.max(...pts.map((p) => p.y))) / 2;
      for (const p of pts) p.y = y;
    } else if (action === "distH" || action === "distV") {
      const sorted = [...pts].sort((a, b) =>
        action === "distH" ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x
      );
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      for (let i = 1; i < sorted.length - 1; i++) {
        const tt = i / (sorted.length - 1);
        if (action === "distH") sorted[i].x = first.x + (last.x - first.x) * tt;
        else sorted[i].y = first.y + (last.y - first.y) * tt;
      }
    }
    draw();
  }

  function finishPerpendicular() {
    if (!draft || draft.kind !== "perpendicular") return;
    const from = pointById(draft.from);
    const cursor = draft.cursor;
    draft = null;
    if (!from || !cursor) {
      updateStatus();
      draw();
      return;
    }
    const minLen = PERP_MIN_PX / view.scale;
    const len = cursor.y - from.y;
    if (len < minLen) {
      statusHint.textContent = "拖曳太短，已取消";
      updateStatus();
      draw();
      return;
    }
    const foot = perpFootFromCursor(from, cursor);
    if (foot.y - from.y < minLen) {
      statusHint.textContent = "拖曳太短，已取消";
      updateStatus();
      draw();
      return;
    }
    pushHistory();
    let footId = foot.snapId;
    if (footId) {
      const existing = pointById(footId);
      // Keep geometry vertical: only reuse point if it already sits on the drop line
      if (!existing || Math.abs(existing.x - from.x) > 1.5 / view.scale) {
        footId = null;
      }
    }
    if (!footId) {
      footId = addPoint(from.x, foot.y, true).id;
    }
    const seg = addSegment(from.id, footId, "dotted", true);
    history[histIndex] = snapshot();
    setSelection(
      seg ? [{ type: "segment", id: seg.id }] : [{ type: "point", id: footId }]
    );
    updateStatus();
    draw();
  }

  function finishBoxSelect() {
    if (!draft || draft.kind !== "boxSelect") return;
    const x0 = Math.min(draft.x0, draft.x1);
    const x1 = Math.max(draft.x0, draft.x1);
    const y0 = Math.min(draft.y0, draft.y1);
    const y1 = Math.max(draft.y0, draft.y1);
    const additive = draft.additive;
    draft = null;
    const hits = [];
    for (const p of points) {
      if (p.hidden === true) continue;
      if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) {
        hits.push({ type: "point", id: p.id });
      }
    }
    for (const seg of segments) {
      const a = pointById(seg.a);
      const b = pointById(seg.b);
      if (!a || !b) continue;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) {
        hits.push({ type: "segment", id: seg.id });
      }
    }
    for (const cir of circles) {
      const c = pointById(cir.centerId);
      if (c && c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1) {
        hits.push({ type: "circle", id: cir.id });
      }
    }
    for (const el of ellipses) {
      const c = pointById(el.centerId);
      if (c && c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1) {
        hits.push({ type: "ellipse", id: el.id });
      }
    }
    for (const sec of sectors) {
      const c = pointById(sec.centerId);
      if (c && c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1) {
        hits.push({ type: "sector", id: sec.id });
      }
    }
    for (const f of fills) {
      const pts = fillWorldPoints(f);
      if (!pts) continue;
      let sx = 0, sy = 0;
      for (const p of pts) { sx += p.x; sy += p.y; }
      const mx = sx / pts.length, my = sy / pts.length;
      if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) {
        hits.push({ type: "fill", id: f.id });
      }
    }
    if (layers.helpersShow && !layers.helpersLock) {
      for (const tx of texts) {
        if (tx.x >= x0 && tx.x <= x1 && tx.y >= y0 && tx.y <= y1) {
          hits.push({ type: "text", id: tx.id });
        }
      }
    }
    if (layers.coordsShow && !layers.coordsLock) {
      for (const cp of coordPlots) {
        const f = coordPlotFrameLocal(cp);
        const mx = (f.xLeft + f.xRight) / 2, my = (f.yTop + f.yBottom) / 2;
        if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) {
          hits.push({ type: "coordPlot", id: cp.id });
        }
      }
    }
    for (const ph of physics) {
      if (!ph || !solutionShown(ph)) continue;
      const bb = physicsBoundsOf(ph);
      if (!bb) continue;
      const mx = (bb.minX + bb.maxX) / 2, my = (bb.minY + bb.maxY) / 2;
      if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) {
        hits.push({ type: "physics", id: ph.id });
      }
    }
    if (additive) {
      const map = new Map(selection.map((s) => [s.type + ":" + s.id, s]));
      for (const h of hits) map.set(h.type + ":" + h.id, h);
      setSelection([...map.values()]);
    } else {
      setSelection(hits);
    }
    updateStatus();
    draw();
  }

  function onPointerMove(e) {
    const pos = canvasPos(e);
    const world = screenToWorld(pos.x, pos.y);

    if (panning && panLast) {
      view.x += pos.x - panLast.x;
      view.y += pos.y - panLast.y;
      panLast = pos;
      draw();
      return;
    }

    updateHoverSnap(world.x, world.y);

    if (drag && drag.kind === "multi") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      let dx = world.x - drag.startWx;
      let dy = world.y - drag.startWy;
      if (gridSnap) {
        dx = Math.round(dx / GRID_SIZE) * GRID_SIZE;
        dy = Math.round(dy / GRID_SIZE) * GRID_SIZE;
      }
      const ids = Object.keys(drag.origins);
      for (const id of ids) {
        const p = pointById(id);
        const o = drag.origins[id];
        if (p && o) {
          p.x = o.x + dx;
          p.y = o.y + dy;
        }
      }
      // Alignment guides from primary selected point
      const primaryId =
        (selected && selected.type === "point" && selected.id) ||
        ids[0];
      const primary = pointById(primaryId);
      if (primary) {
        const snapped = updateAlignGuidesForPoint(primary.x, primary.y, new Set(ids));
        const adx = snapped.x - primary.x;
        const ady = snapped.y - primary.y;
        if (adx || ady) {
          for (const id of ids) {
            const p = pointById(id);
            if (p) {
              p.x += adx;
              p.y += ady;
            }
          }
        }
      }
      if (diagramMod && typeof diagramMod.recomputeConstructions === "function") {
        diagramMod.recomputeConstructions(buildProjectData(), ids);
      }
      draw();
      return;
    }

    if (drag && drag.kind === "labels") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      const dx = world.x - drag.startWx;
      const dy = world.y - drag.startWy;
      for (const item of drag.items || []) {
        const lab = labels.find((l) => l.id === item.id);
        if (lab) {
          lab.ox = item.ox0 + dx;
          lab.oy = item.oy0 + dy;
        }
      }
      draw();
      return;
    }

    if (drag && drag.kind === "physics") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      const dx = world.x - drag.startWx;
      const dy = world.y - drag.startWy;
      for (const entry of drag.items || []) {
        const idx = physics.findIndex((x) => x.id === entry.id);
        if (idx >= 0) {
          physics[idx] = translatePhysicsRecord(entry.orig, dx, dy);
        }
      }
      draw();
      return;
    }

    if (drag && drag.kind === "texts") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      const dx = world.x - drag.startWx;
      const dy = world.y - drag.startWy;
      for (const item of drag.items || []) {
        const tx = texts.find((x) => x.id === item.id);
        if (tx) {
          tx.x = item.x0 + dx;
          tx.y = item.y0 + dy;
        }
      }
      draw();
      return;
    }

    if (drag && drag.kind === "markSide") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      let mark = null;
      let seg = null;
      if (drag.type === "lengthLabel") {
        mark = lengthLabels.find((x) => x.id === drag.id);
        if (mark) seg = segmentById(mark.segmentId);
      } else if (drag.type === "parallelMark") {
        mark = parallelMarks.find((x) => x.id === drag.id);
        if (mark) seg = segmentById(mark.segmentId);
      } else if (drag.type === "equalMark") {
        mark = equalMarks.find((x) => x.id === drag.id);
        if (mark) seg = segmentById(mark.segmentId);
      }
      if (mark && seg) {
        mark.side = segmentSideOfPoint(seg, world.x, world.y);
      }
      draw();
      return;
    }

    if (drag && drag.kind === "markSize") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      const mark =
        drag.type === "rightAngle"
          ? rightAngles.find((x) => x.id === drag.id)
          : angleArcs.find((x) => x.id === drag.id);
      if (mark) {
        const v = pointById(mark.vertex);
        if (v) {
          const dScreen = dist(worldToScreen(v.x, v.y), worldToScreen(world.x, world.y));
          const next = Math.round(
            Math.max(6, Math.min(36, dScreen / Math.min(Math.max(view.scale, 0.6), 1.4)))
          );
          mark.size = next;
          if (rightAngleSizeSelect) rightAngleSizeSelect.value = String(next);
        }
      }
      draw();
      return;
    }

    if (drag && drag.kind === "coordResize") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      const plot = coordPlots.find((p) => p.id === drag.plotId);
      if (plot) applyCoordResizeFromPointer(plot, drag, world.x, world.y);
      canvas.style.cursor = "nwse-resize";
      draw();
      return;
    }

    if (drag && drag.kind === "coordPlot") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      const plot = coordPlots.find((p) => p.id === drag.id);
      if (plot) {
        let dx = world.x - drag.startWx;
        let dy = world.y - drag.startWy;
        if (gridSnap) {
          dx = Math.round(dx / GRID_SIZE) * GRID_SIZE;
          dy = Math.round(dy / GRID_SIZE) * GRID_SIZE;
        }
        plot.ox = drag.ox0 + dx;
        plot.oy = drag.oy0 + dy;
      }
      draw();
      return;
    }

    if (drag && drag.kind === "coordCurveLabel") {
      if (!drag.moved) {
        pushHistory();
        drag.moved = true;
      }
      const plot = coordPlots.find((p) => p.id === drag.plotId);
      if (plot) {
        ensureCoordPlot(plot);
        const curve = (plot.curves || []).find((c) => c.id === drag.curveId);
        if (curve) assignCoordCurveLabelFromWorld(plot, curve, world.x, world.y);
      }
      canvas.style.cursor = "move";
      draw();
      return;
    }

    if (draft && draft.kind === "boxSelect") {
      draft.x1 = world.x;
      draft.y1 = world.y;
      draw();
      return;
    }

    if (draft && draft.kind === "perpendicular" && draft.from) {
      const from = pointById(draft.from);
      if (from) {
        const foot = perpFootFromCursor(from, world);
        draft.cursor = { x: foot.x, y: foot.y };
      }
      draw();
      return;
    }

    if (draft && draft.kind === "horizontal" && draft.from) {
      const from = pointById(draft.from);
      if (from) {
        const end = horizEndFromCursor(from, world);
        draft.cursor = { x: end.x, y: end.y };
      }
      draw();
      return;
    }

    if (draft && draft.kind === "tangent" && draft.touch) {
      const p = draft.pointId ? pointById(draft.pointId) : draft.touch;
      const cir = circles.find((c) => c.id === draft.circleId);
      const tan = p && cir ? tangentUnitAt(cir, p) : null;
      if (p && tan) {
        const vx = world.x - p.x;
        const vy = world.y - p.y;
        const half = vx * tan.tx + vy * tan.ty;
        draft.halfLen = half;
        draft.cursor = { x: p.x + half * tan.tx, y: p.y + half * tan.ty };
      }
      draw();
      return;
    }

    if (draft && draft.kind === "circlePart" && draft.touch) {
      const cir = circles.find((c) => c.id === draft.circleId);
      const g = circleGeomBasic(cir);
      const mode = draft.mode || circlePartMode;
      if (mode === "chord" && cir) {
        const touch = projectOntoCircle(cir, world.x, world.y);
        if (touch) {
          draft.endTouch = touch;
          const near = nearestPointHit(touch.x, touch.y);
          if (near && pointLiesOnCircle(cir, near, HIT_POINT / view.scale)) {
            draft.endPointId = near.id;
            draft.endTouch = { x: near.x, y: near.y };
          } else draft.endPointId = null;
          draft.cursor = { x: draft.endTouch.x, y: draft.endTouch.y };
        }
      } else if (mode === "diameter" && g) {
        const dx = world.x - g.c.x;
        const dy = world.y - g.c.y;
        const L = Math.hypot(dx, dy) || 1;
        draft.endTouch = { x: g.c.x + (dx / L) * g.r, y: g.c.y + (dy / L) * g.r };
        draft.cursor = { ...draft.endTouch };
        draft.len = g.r * 2;
      } else if (mode === "radius" && g) {
        const dx = world.x - g.c.x;
        const dy = world.y - g.c.y;
        const L = Math.hypot(dx, dy) || 1;
        const useR = Math.min(g.r, L);
        draft.endTouch = { x: g.c.x + (dx / L) * useR, y: g.c.y + (dy / L) * useR };
        draft.len = useR;
        draft.cursor = { ...draft.endTouch };
        const near = nearestPointHit(draft.endTouch.x, draft.endTouch.y);
        if (near && pointLiesOnCircle(cir, near, HIT_POINT / view.scale)) {
          draft.endPointId = near.id;
        } else draft.endPointId = null;
      }
      draw();
      return;
    }

    if (draft && draft.kind === "shape") {
      const sn = snapWorld(world.x, world.y);
      const cur = sn ? { x: sn.x, y: sn.y } : applyGrid(world.x, world.y);
      draft.x1 = cur.x;
      draft.y1 = cur.y;
      draw();
      return;
    }

    if (draft && draft.kind === "foot" && draft.pointId) {
      const from = pointById(draft.pointId);
      const seg = nearestSegmentHit(world.x, world.y);
      if (from && seg) {
        const a = pointById(seg.a);
        const b = pointById(seg.b);
        if (a && b) {
          const proj = projectPointToLine(from, a, b);
          draft.preview = proj.ok ? { x: proj.x, y: proj.y, segId: seg.id } : null;
        } else draft.preview = null;
      } else draft.preview = null;
      draw();
      return;
    }

    if (draft && draft.kind === "exportCrop") {
      draft.x1 = world.x;
      draft.y1 = world.y;
      draw();
      return;
    }

    if (draft && draft.kind === "ellipse" && draft.centerId) {
      const c = pointById(draft.centerId);
      if (c) {
        const sn = snapWorld(world.x, world.y);
        if (!draft.rxId) {
          const x = sn ? sn.x : applyGrid(world.x, c.y).x;
          draft.cursor = { x, y: c.y };
        } else {
          const y = sn ? sn.y : applyGrid(c.x, world.y).y;
          draft.cursor = { x: c.x, y };
        }
      }
      draw();
      return;
    }

    if (draft && draft.kind === "sector" && draft.centerId) {
      const sn = snapWorld(world.x, world.y);
      draft.cursor = sn ? { x: sn.x, y: sn.y } : applyGrid(world.x, world.y);
      draw();
      return;
    }

    if (draft && draft.kind === "fill") {
      const sn = snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
      draft.cursor = sn ? { x: sn.x, y: sn.y } : { x: world.x, y: world.y };
      draw();
      return;
    }

    if (
      draft &&
      (draft.kind === "line" ||
        draft.kind === "rightAngle" ||
        draft.kind === "angleArc" ||
        draft.kind === "reflex" ||
        draft.kind === "circle")
    ) {
      const sn =
        (draft.kind === "rightAngle" || draft.kind === "angleArc" || draft.kind === "reflex") && draft.vertex
          ? snapRightArm(world.x, world.y, draft.vertex, draft.arm1)
          : snapWorld(world.x, world.y);
      let cur = sn ? { x: sn.x, y: sn.y } : applyGrid(world.x, world.y);
      if (draft.kind === "line" && draft.from) {
        const from = pointById(draft.from);
        const snapped = updateAlignGuidesForPoint(cur.x, cur.y, from ? new Set([from.id]) : new Set());
        cur = { x: snapped.x, y: snapped.y };
        if (from) maybeEqualLengthGuide(from, cur);
      } else {
        clearAlignGuides();
      }
      draft.cursor = cur;
      draw();
      return;
    }

    if (!drag) {
      clearAlignGuides();
      if (tool === "select") {
        const lh = nearestCoordCurveLabelHit(world.x, world.y);
        const rh = !lh ? nearestCoordResizeHandle(world.x, world.y) : null;
        canvas.style.cursor = lh ? "move" : rh ? "nwse-resize" : "";
      } else {
        canvas.style.cursor = "";
      }
    }
    draw();
  }

  function onPointerUp(e) {
    if (
      drag &&
      (drag.kind === "coordResize" ||
        drag.kind === "coordPlot" ||
        drag.kind === "coordCurveLabel")
    ) {
      canvas.style.cursor = "";
    }
    if (panning) {
      panning = false;
      panLast = null;
      canvas.classList.remove("active");
      if (!spaceDown && tool !== "hand") {
        canvas.classList.remove("panning", "space-pan");
      } else {
        canvas.classList.remove("panning");
        if (tool === "hand" || spaceDown) canvas.classList.add("space-pan");
      }
    }
    if (draft && draft.kind === "perpendicular") {
      if (e) {
        if (draft.pointerId != null && e.pointerId !== draft.pointerId) return;
        if (draft.button != null && e.button !== draft.button) return;
      }
      finishPerpendicular();
      return;
    }
    if (draft && draft.kind === "horizontal") {
      if (e) {
        if (draft.pointerId != null && e.pointerId !== draft.pointerId) return;
        if (draft.button != null && e.button !== draft.button) return;
      }
      finishHorizontal();
      return;
    }
    if (draft && draft.kind === "tangent") {
      if (e) {
        if (draft.pointerId != null && e.pointerId !== draft.pointerId) return;
        if (draft.button != null && e.button !== draft.button) return;
      }
      finishTangent();
      return;
    }
    if (draft && draft.kind === "circlePart") {
      if (e) {
        if (draft.pointerId != null && e.pointerId !== draft.pointerId) return;
        if (draft.button != null && e.button !== draft.button) return;
      }
      finishCirclePart();
      return;
    }
    if (draft && draft.kind === "shape") {
      if (e) {
        if (draft.pointerId != null && e.pointerId !== draft.pointerId) return;
        if (draft.button != null && e.button !== draft.button) return;
      }
      finishShape();
      return;
    }
    if (draft && draft.kind === "boxSelect") {
      finishBoxSelect();
      return;
    }
    if (draft && draft.kind === "exportCrop") {
      finishExportCrop();
      return;
    }
    if (drag && drag.moved) history[histIndex] = snapshot();
    drag = null;
    clearAlignGuides();
    draw();
  }

  function finishExportCrop() {
    if (!draft || draft.kind !== "exportCrop") return;
    const minX = Math.min(draft.x0, draft.x1);
    const maxX = Math.max(draft.x0, draft.x1);
    const minY = Math.min(draft.y0, draft.y1);
    const maxY = Math.max(draft.y0, draft.y1);
    draft = null;
    if (maxX - minX < 8 / view.scale || maxY - minY < 8 / view.scale) {
      statusHint.textContent = "框選太小，已取消";
      updateStatus();
      draw();
      return;
    }
    exportCrop = { minX, minY, maxX, maxY };
    syncExportCropUI();
    setTool("select");
    statusHint.textContent = "已設定匯出裁切範圍";
    openExportPreview();
    draw();
  }

  function onWheel(e) {
    e.preventDefault();
    const pos = canvasPos(e);
    const before = screenToWorld(pos.x, pos.y);
    const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    view.scale = Math.min(8, Math.max(0.15, view.scale * factor));
    view.x = pos.x - before.x * view.scale;
    view.y = pos.y - before.y * view.scale;
    draw();
  }

  // ——— Export ———
  function expandBounds(b, x, y) {
    b.minX = Math.min(b.minX, x);
    b.minY = Math.min(b.minY, y);
    b.maxX = Math.max(b.maxX, x);
    b.maxY = Math.max(b.maxY, y);
  }

  /**
   * World AABB for export/preview. Must include circle/ellipse extents —
   * not only control points — or a circle OA with A above O clips to a
   * tall thin strip and looks like a broken arc with O on the edge.
   */
  function boundsWorld() {
    const empty =
      !points.length &&
      !circles.length &&
      !ellipses.length &&
      !sectors.length &&
      !fills.length &&
      !segments.length &&
      !coordPlots.length &&
      !boxWhiskers.length &&
      !barCharts.length &&
      !physics.length &&
      !texts.length;
    if (empty) return { minX: -100, minY: -100, maxX: 100, maxY: 100 };
    const b = {
      minX: Infinity,
      minY: Infinity,
      maxX: -Infinity,
      maxY: -Infinity,
    };
    for (const p of points) expandBounds(b, p.x, p.y);
    for (const lab of labels) {
      const p = pointById(lab.pointId);
      if (!p) continue;
      expandBounds(b, p.x + lab.ox - 8, p.y + lab.oy - 8);
      expandBounds(b, p.x + lab.ox + 8, p.y + lab.oy + 8);
    }
    for (const tx of texts) expandCaptionBounds(b, tx);
    for (const cir of circles) {
      const c = pointById(cir.centerId);
      const thr = pointById(cir.throughId);
      if (!c || !thr) continue;
      const r = dist(c, thr);
      if (r < 1e-9) continue;
      expandBounds(b, c.x - r, c.y - r);
      expandBounds(b, c.x + r, c.y + r);
    }
    for (const el of ellipses) {
      const dims = ellipseDims(el);
      if (!dims) continue;
      const { c, rx, ry } = dims;
      expandBounds(b, c.x - rx, c.y - ry);
      expandBounds(b, c.x + rx, c.y + ry);
    }
    for (const sec of sectors) {
      const g = sectorGeom(sec);
      if (!g) continue;
      // Conservative AABB of the circle (covers any minor arc/sector)
      expandBounds(b, g.c.x - g.r, g.c.y - g.r);
      expandBounds(b, g.c.x + g.r, g.c.y + g.r);
    }
    for (const f of fills) {
      const outline = fillOutlineWorld(f);
      if (outline) {
        for (const p of outline) expandBounds(b, p.x, p.y);
        continue;
      }
      const pts = fillWorldPoints(f);
      if (!pts) continue;
      for (const p of pts) expandBounds(b, p.x, p.y);
    }
    for (const cp of coordPlots) {
      const bb = coordPlotBounds(cp);
      expandBounds(b, bb.minX, bb.minY);
      expandBounds(b, bb.maxX, bb.maxY);
    }
    for (const bw of boxWhiskers) {
      const bb = boxWhiskerBounds(bw);
      if (!bb) continue;
      expandBounds(b, bb.minX, bb.minY);
      expandBounds(b, bb.maxX, bb.maxY);
    }
    for (const bc of barCharts) {
      const bb = barChartBounds(bc);
      if (!bb) continue;
      expandBounds(b, bb.minX, bb.minY);
      expandBounds(b, bb.maxX, bb.maxY);
    }
    for (const ph of physics) {
      const bb = physicsBoundsOf(ph);
      if (!bb) continue;
      expandBounds(b, bb.minX, bb.minY);
      expandBounds(b, bb.maxX, bb.maxY);
    }
    if (!Number.isFinite(b.minX)) {
      return { minX: -100, minY: -100, maxX: 100, maxY: 100 };
    }
    return b;
  }

  /**
   * Keep in sync with src/diagram/length-mark.mjs approxTextWidth.
   * Used only so a rotated caption's ink stays inside the PNG/SVG crop.
   */
  function approxCaptionWidth(text, fontPx) {
    const t = String(text || "");
    let w = 0;
    for (const ch of t) {
      w += /[ijlI1|.,:;'!]/.test(ch) ? 0.35 : /[mwMW]/.test(ch) ? 0.85 : 0.55;
    }
    return Math.max(fontPx * 0.6, w * fontPx);
  }

  /** Omit / 0 keeps the historical ±8 box. Nonzero rotate expands the turned glyph box. */
  function expandCaptionBounds(b, tx) {
    const x = Number(tx.x);
    const y = Number(tx.y);
    const deg = Number(tx.rotate);
    if (!(Number.isFinite(deg) && deg !== 0)) {
      expandBounds(b, x - 8, y - 8);
      expandBounds(b, x + 8, y + 8);
      return;
    }
    const fs = clampLabelSize(tx.size || DEFAULT_LABEL_SIZE);
    const tw = approxCaptionWidth(tx.text || "", fs);
    let align = String(tx.align || "center").toLowerCase();
    if (align !== "left" && align !== "right") align = "center";
    let x0;
    let x1;
    if (align === "left") {
      x0 = 0;
      x1 = tw;
    } else if (align === "right") {
      x0 = -tw;
      x1 = 0;
    } else {
      x0 = -tw / 2;
      x1 = tw / 2;
    }
    const y0 = -fs * 0.7;
    const y1 = fs * 0.45;
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    for (const dx of [x0, x1]) {
      for (const dy of [y0, y1]) {
        expandBounds(b, x + dx * cos - dy * sin, y + dx * sin + dy * cos);
      }
    }
  }

  /**
   * PNG offscreen cap. Keep in sync with src/diagram/png-limit.mjs.
   * SVG export calls exportLayout directly and does not use this.
   */
  const MAX_PNG_DIM = 4096;
  const MAX_PNG_AREA = 12_000_000;

  function pngTargetPixels(scale, worldW, worldH, pad) {
    const w = Math.ceil(Math.max(40, worldW * scale + pad * 2));
    const h = Math.ceil(Math.max(40, worldH * scale + pad * 2));
    return { w, h };
  }

  function cappedPngScale(requestedScale, worldW, worldH, pad) {
    const s0 = Number(requestedScale);
    const scale0 = Number.isFinite(s0) && s0 > 0 ? s0 : 1;
    const fits = (s) => {
      const { w, h } = pngTargetPixels(s, worldW, worldH, pad);
      return w <= MAX_PNG_DIM && h <= MAX_PNG_DIM && w * h <= MAX_PNG_AREA;
    };
    if (fits(scale0)) return scale0;
    let s = scale0;
    for (let i = 0; i < 8; i++) {
      const { w, h } = pngTargetPixels(s, worldW, worldH, pad);
      if (w <= MAX_PNG_DIM && h <= MAX_PNG_DIM && w * h <= MAX_PNG_AREA) return s;
      const k = Math.min(MAX_PNG_DIM / w, MAX_PNG_DIM / h, Math.sqrt(MAX_PNG_AREA / (w * h)));
      if (!(k > 0) || !(k < 1)) break;
      s *= k;
    }
    return s;
  }

  /** Shared export metrics so preview / PNG / SVG use identical crop + padding. */
  function exportLayout(scale) {
    if (scale == null) scale = 2;
    const b = exportBounds();
    // Pad is in *output pixels* (same for cropped and auto bounds).
    const pad = exportCrop ? 12 : EXPORT_PAD;
    const w = Math.max(40, (b.maxX - b.minX) * scale + pad * 2);
    const h = Math.max(40, (b.maxY - b.minY) * scale + pad * 2);
    const toS = (wx, wy) => ({
      x: (wx - b.minX) * scale + pad,
      y: (wy - b.minY) * scale + pad,
    });
    return { b, pad, scale, w, h, toS };
  }

  let lastPreviewPngBlob = null;

  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("PNG blob failed"));
      }, "image/png");
    });
  }

  /** Chromium File System Access API; fallback to download (+ optional filename prompt). */
  async function saveBlobAs(blob, suggestedName, mime, extList) {
    if (typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName,
          types: [
            {
              description: suggestedName.endsWith(".svg") ? "SVG" : "PNG",
              accept: { [mime]: extList },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        statusHint.textContent = "已儲存：" + (handle.name || suggestedName);
        return true;
      } catch (err) {
        if (err && (err.name === "AbortError" || err.name === "Abort")) return false;
        // Fall through on unsupported / permission errors (e.g. file://).
      }
    }
    let name = suggestedName;
    try {
      const typed = window.prompt("儲存檔名（瀏覽器可能只下載到預設資料夾）", suggestedName);
      if (typed == null) return false;
      name = String(typed).trim() || suggestedName;
    } catch (_) {
      /* prompt blocked */
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    statusHint.textContent =
      "已觸發下載：" + name + "（Chrome／Edge 可選資料夾；此環境改用下載）";
    return true;
  }

  function buildExportCanvas(scale) {
    if (scale == null) scale = 2;
    const raw = exportBounds();
    const padPx = exportCrop ? 12 : EXPORT_PAD;
    scale = cappedPngScale(scale, raw.maxX - raw.minX, raw.maxY - raw.minY, padPx);
    const { w, h, toS, scale: sc } = exportLayout(scale);
    scale = sc;
    const off = document.createElement("canvas");
    off.width = Math.ceil(w);
    off.height = Math.ceil(h);
    const c = off.getContext("2d");
    const prevDark = darkCanvas;
    darkCanvas = false; // export always light paper / black ink
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, off.width, off.height);

    for (const f of fills) {
      if (!solutionShown(f)) continue;
      if (!buildFillPath(c, f, toS)) continue;
      const pat = normalizeFillPatternLocal(f && f.pattern);
      if (pat !== "solid") {
        c.save();
        c.clip();
        const spacing = Math.max(3, (Number(f.hatchSpacing) || 8) * scale * 0.75);
        let minX = 0, minY = 0, maxX = off.width, maxY = off.height;
        const wpts = fillOutlineWorld(f) || fillWorldPoints(f);
        if (wpts && wpts.length) {
          minX = Infinity; minY = Infinity; maxX = -Infinity; maxY = -Infinity;
          for (const p of wpts) {
            const s = toS(p.x, p.y);
            minX = Math.min(minX, s.x); minY = Math.min(minY, s.y);
            maxX = Math.max(maxX, s.x); maxY = Math.max(maxY, s.y);
          }
        }
        const prims = patternPrimitivesInRectScreen(minX, minY, maxX - minX, maxY - minY, pat, spacing);
        const paint = fillPaint(f, false);
        c.strokeStyle = paint.color;
        c.fillStyle = paint.color;
        c.globalAlpha = paint.opacity;
        c.lineWidth = Math.max(1, LINE_WIDTH * scale * 0.75 * 0.85);
        c.setLineDash([]);
        for (const s of prims.lines) {
          c.beginPath();
          c.moveTo(s.x1, s.y1);
          c.lineTo(s.x2, s.y2);
          c.stroke();
        }
        for (const d of prims.dots) {
          c.beginPath();
          c.arc(d.cx, d.cy, d.r, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      } else {
        const paint = fillPaint(f, false);
        c.fillStyle = hexToRgba(paint.color, paint.opacity);
        c.fill();
      }
    }
    for (const ph of physics) {
      if (!ph || !solutionShown(ph) || !PHYSICS_BG_KINDS.has(ph.kind)) continue;
      paintPhysicsItem(c, ph, toS, LINE_WIDTH * scale * 0.75, scale, paperInk(ph), "#ffffff", false);
    }

    for (const seg of segments) {
      if (!solutionShown(seg) || seg.hidden === true) continue;
      const a = pointById(seg.a);
      const bp = pointById(seg.b);
      if (!a || !bp) continue;
      const sa = toS(a.x, a.y);
      const sb = toS(bp.x, bp.y);
      c.beginPath();
      c.moveTo(sa.x, sa.y);
      c.lineTo(sb.x, sb.y);
      c.strokeStyle = paperInk(seg);
      c.lineWidth = (seg.style === "solid" ? LINE_WIDTH : LINE_WIDTH * 0.92) * scale * 0.75;
      c.lineCap = seg.style === "solid" || !seg.style ? "round" : "butt";
      const dash = STYLE_DASH[seg.style] || [];
      c.setLineDash(dash.map((d) => d * scale * 0.75));
      c.stroke();
      c.setLineDash([]);
    }

    if (layers.helpersShow) {
      for (const mt of midTicks) {
        const seg = segmentById(mt.segmentId);
        if (!seg) continue;
        const a = pointById(seg.a);
        const bp = pointById(seg.b);
        if (!a || !bp) continue;
        let mx, my;
        if (mt.pointId && pointById(mt.pointId)) {
          mx = pointById(mt.pointId).x;
          my = pointById(mt.pointId).y;
        } else {
          mx = (a.x + bp.x) / 2;
          my = (a.y + bp.y) / 2;
        }
        const sa = toS(a.x, a.y);
        const sb = toS(bp.x, bp.y);
        const sm = toS(mx, my);
        let dx = sb.x - sa.x,
          dy = sb.y - sa.y;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
        const nx = -dy,
          ny = dx;
        const t = MID_TICK * scale * 0.75;
        c.beginPath();
        c.moveTo(sm.x - nx * t, sm.y - ny * t);
        c.lineTo(sm.x + nx * t, sm.y + ny * t);
        c.strokeStyle = "#111";
        c.lineWidth = LINE_WIDTH * scale * 0.75;
        c.stroke();
      }

      {
        const unit = scale * 0.75;
        const markLw = LINE_WIDTH * 1.55 * unit;
        for (const pm of parallelMarks) {
          const seg = segmentById(pm.segmentId);
          if (!seg) continue;
          const basis = segmentDrawBasis(
            seg,
            markTAlong("parallel", pm.segmentId, pm.group),
            toS
          );
          if (!basis) continue;
          const chevrons = parallelMarkDrawChevrons(
            basis,
            pm.group,
            pm.side === -1 ? -1 : 1,
            11 * unit,
            9 * unit
          );
          c.strokeStyle = "#111";
          c.lineWidth = markLw;
          c.lineCap = "round";
          c.lineJoin = "round";
          for (const pts of chevrons) {
            c.beginPath();
            c.moveTo(pts[0].x, pts[0].y);
            c.lineTo(pts[1].x, pts[1].y);
            c.lineTo(pts[2].x, pts[2].y);
            c.stroke();
          }
        }
        for (const em of equalMarks) {
          const seg = segmentById(em.segmentId);
          if (!seg) continue;
          const basis = segmentDrawBasis(
            seg,
            markTAlong("equal", em.segmentId, em.group),
            toS
          );
          if (!basis) continue;
          const strokes = equalMarkDrawStrokes(
            basis,
            em.group,
            em.side === -1 ? -1 : 1,
            MID_TICK * 2.35 * unit,
            7 * unit
          );
          c.strokeStyle = "#111";
          c.lineWidth = markLw;
          c.lineCap = "round";
          for (const s of strokes) {
            c.beginPath();
            c.moveTo(s.x1, s.y1);
            c.lineTo(s.x2, s.y2);
            c.stroke();
          }
        }
      }

      for (const ra of rightAngles) {
        const v = pointById(ra.vertex);
        const a1 = pointById(ra.arm1);
        const a2 = pointById(ra.arm2);
        if (!v || !a1 || !a2) continue;
        let p1;
        let p2;
        let p3;
        if (rightAngleIs3d(ra)) {
          const corners = rightAngleWorldCorners(v, a1, a2, ra.size || DEFAULT_RA_SIZE);
          p1 = toS(corners[0].x, corners[0].y);
          p2 = toS(corners[1].x, corners[1].y);
          p3 = toS(corners[2].x, corners[2].y);
        } else {
          const sv = toS(v.x, v.y);
          const s1 = toS(a1.x, a1.y);
          const s2 = toS(a2.x, a2.y);
          let ux = s1.x - sv.x,
            uy = s1.y - sv.y;
          let vx = s2.x - sv.x,
            vy = s2.y - sv.y;
          const lu = Math.hypot(ux, uy) || 1;
          const lv = Math.hypot(vx, vy) || 1;
          ux /= lu;
          uy /= lu;
          vx /= lv;
          vy /= lv;
          const size = (ra.size || DEFAULT_RA_SIZE) * scale * 0.75;
          p1 = { x: sv.x + ux * size, y: sv.y + uy * size };
          p2 = { x: sv.x + ux * size + vx * size, y: sv.y + uy * size + vy * size };
          p3 = { x: sv.x + vx * size, y: sv.y + vy * size };
        }
        c.beginPath();
        c.moveTo(p1.x, p1.y);
        c.lineTo(p2.x, p2.y);
        c.lineTo(p3.x, p3.y);
        c.strokeStyle = "#111";
        c.lineWidth = LINE_WIDTH * scale * 0.7;
        c.stroke();
      }

      for (const arc of angleArcs) {
        if (!solutionShown(arc)) continue;
        const g = angleArcWorld(arc);
        if (!g) continue;
        const sv = toS(g.v.x, g.v.y);
        const baseR = g.effectiveR * scale;
        const count = (arc.group || 0) === 0 ? 1 : 2;
        c.strokeStyle = paperInk(arc);
        c.lineWidth = LINE_WIDTH * ANGLE_ARC_LW_EXPORT * scale;
        c.lineCap = "round";
        for (let i = 0; i < count; i++) {
          c.beginPath();
          c.arc(sv.x, sv.y, baseR + i * 5 * scale, g.ang1, g.ang1 + g.delta, g.delta < 0);
          c.stroke();
        }
        if (g.hasText) {
          const mid = g.ang1 + g.delta / 2;
          const ox = arc.textOx != null && Number.isFinite(Number(arc.textOx)) ? Number(arc.textOx) * scale : 0;
          const oy = arc.textOy != null && Number.isFinite(Number(arc.textOy)) ? Number(arc.textOy) * scale : 0;
          const lx = sv.x + Math.cos(mid) * g.textR * scale + ox;
          const ly = sv.y + Math.sin(mid) * g.textR * scale + oy;
          const fontPx = clampLabelSize(labelFontSize) * scale * 0.75;
          paintLabelText(c, (arc.text || "").trim(), lx, ly, fontPx, paperInk(arc), true);
        }
      }
    }

    if (layers.coordsShow) {
      for (const cp of coordPlots) {
        const fontPx = clampLabelSize(labelFontSize) * scale * 0.75;
        paintCoordPlot(c, cp, toS, LINE_WIDTH * scale * 0.75, fontPx, "#111", false);
      }
    }

    for (const bw of boxWhiskers) {
      paintBoxWhisker(c, bw, toS, LINE_WIDTH * scale * 0.75, "#111");
    }
    for (const bc of barCharts) {
      if (isStatChart(bc)) {
        if (solutionShown(bc)) paintStatChart(c, bc, toS, scale);
        continue;
      }
      const fontPx = clampLabelSize(labelFontSize) * scale * 0.75;
      paintBarChart(c, bc, toS, LINE_WIDTH * scale * 0.75, fontPx, "#111");
    }
    for (const ph of physics) {
      if (!ph || !solutionShown(ph) || PHYSICS_BG_KINDS.has(ph.kind)) continue;
      paintPhysicsItem(c, ph, toS, LINE_WIDTH * scale * 0.75, scale, paperInk(ph), "#ffffff", false);
    }

    for (const cir of circles) {
      const cen = pointById(cir.centerId);
      const thr = pointById(cir.throughId);
      if (!cen || !thr) continue;
      const sc = toS(cen.x, cen.y);
      const st = toS(thr.x, thr.y);
      const r = Math.hypot(st.x - sc.x, st.y - sc.y);
      const style = circleStyle(cir);
      c.beginPath();
      c.arc(sc.x, sc.y, r, 0, Math.PI * 2);
      c.strokeStyle = "#111";
      c.lineWidth = LINE_WIDTH * 0.95 * scale * 0.75;
      c.lineCap = style === "solid" || !style ? "round" : "butt";
      const dash = STYLE_DASH[style] || [];
      c.setLineDash(dash.map((d) => d * scale * 0.75));
      c.stroke();
      c.setLineDash([]);
    }

    for (const el of ellipses) {
      const dims = ellipseDims(el);
      if (!dims) continue;
      const { c: cen, rx, ry } = dims;
      if (rx < 0.5 || ry < 0.5) continue;
      const sc = toS(cen.x, cen.y);
      const srx = rx * scale;
      const sry = ry * scale;
      const style = ellipseStyle(el);
      const lw = LINE_WIDTH * 0.95 * scale * 0.75;
      if (el.backDashed && (style === "solid" || !style)) {
        c.beginPath();
        c.ellipse(sc.x, sc.y, srx, sry, 0, 0, Math.PI, false);
        c.strokeStyle = "#111";
        c.lineWidth = lw;
        c.setLineDash([]);
        c.lineCap = "round";
        c.stroke();
        c.beginPath();
        c.ellipse(sc.x, sc.y, srx, sry, 0, Math.PI, Math.PI * 2, false);
        c.setLineDash(STYLE_DASH.dashed.map((d) => d * scale * 0.75));
        c.lineCap = "butt";
        c.stroke();
        c.setLineDash([]);
      } else {
        c.beginPath();
        c.ellipse(sc.x, sc.y, srx, sry, 0, 0, Math.PI * 2);
        c.strokeStyle = "#111";
        c.lineWidth = lw;
        c.lineCap = style === "solid" || !style ? "round" : "butt";
        const dash = STYLE_DASH[style] || [];
        c.setLineDash(dash.map((d) => d * scale * 0.75));
        c.stroke();
        c.setLineDash([]);
      }
    }

    for (const sec of sectors) {
      const g = sectorGeom(sec);
      if (!g) continue;
      const sc = toS(g.c.x, g.c.y);
      const sr = g.r * scale;
      const style = sectorStyle(sec);
      const lw = LINE_WIDTH * 0.95 * scale * 0.75;
      const dash = STYLE_DASH[style] || [];
      c.strokeStyle = "#111";
      c.lineWidth = lw;
      c.lineCap = style === "solid" || !style ? "round" : "butt";
      c.setLineDash(dash.map((d) => d * scale * 0.75));
      if (g.mode === "sector") {
        const s0 = toS(g.s.x, g.s.y);
        const s1 = toS(g.c.x + Math.cos(g.a1) * g.r, g.c.y + Math.sin(g.a1) * g.r);
        c.beginPath();
        c.moveTo(sc.x, sc.y);
        c.lineTo(s0.x, s0.y);
        c.moveTo(sc.x, sc.y);
        c.lineTo(s1.x, s1.y);
        c.stroke();
      }
      c.beginPath();
      c.arc(sc.x, sc.y, sr, g.a0, g.a1, g.anticlockwise);
      c.stroke();
      c.setLineDash([]);
    }

    for (const p of points) {
      if (p.hidden === true || pointSkipsMarker(p)) continue;
      const s = toS(p.x, p.y);
      if (p.marker === "x" || p.marker === "foot") {
        const r = 5 * scale * 0.7;
        c.beginPath();
        c.moveTo(s.x - r, s.y - r);
        c.lineTo(s.x + r, s.y + r);
        c.moveTo(s.x + r, s.y - r);
        c.lineTo(s.x - r, s.y + r);
        c.strokeStyle = "#111";
        c.lineWidth = 1.2 * scale * 0.7;
        c.stroke();
      } else if (p.showDot === true || !hideExportPoints) {
        c.beginPath();
        c.arc(s.x, s.y, POINT_R * scale * 0.7, 0, Math.PI * 2);
        c.fillStyle = "#111";
        c.fill();
      }
    }

    if (layers.helpersShow) {
      for (const ll of lengthLabels) {
        paintLengthLabelOn(c, ll, toS, scale * 0.75, "#111", true);
      }
      for (const lab of labels) {
        const p = pointById(lab.pointId);
        if (!p) continue;
        const s = toS(p.x + lab.ox, p.y + lab.oy);
        const fontPx = clampLabelSize(lab.size || DEFAULT_LABEL_SIZE) * scale * 0.75;
        const align = lab.anchor === "end" ? "right" : lab.anchor === "start" ? "left" : "center";
        paintLabelText(c, lab.text, s.x, s.y, fontPx, "#111", true, 0, align);
      }
      for (const tx of texts) {
        const s = toS(tx.x, tx.y);
        const fontPx = clampLabelSize(tx.size || DEFAULT_LABEL_SIZE) * scale * 0.75;
        // Export always light paper; force white halo
        const prev = darkCanvas;
        darkCanvas = false;
        paintFloatingText(c, tx, s.x, s.y, fontPx, "#111", true);
        darkCanvas = prev;
      }
    }

    darkCanvas = prevDark;
    return off;
  }

  async function exportPng(opts) {
    const preferCached = opts && opts.fromPreview && lastPreviewPngBlob;
    try {
      const blob = preferCached ? lastPreviewPngBlob : await svgDocumentToPngBlob();
      await saveBlobAs(blob, "simple-diagram.png", "image/png", [".png"]);
    } catch (err) {
      console.error(err);
      statusHint.textContent = "PNG 匯出失敗";
    }
  }

  function svgViewBoxSize(svg) {
    const m = String(svg).match(/viewBox="0 0 ([0-9.]+) ([0-9.]+)"/);
    const w = m ? Number(m[1]) : 1;
    const h = m ? Number(m[2]) : 1;
    return {
      w: Number.isFinite(w) && w > 0 ? w : 1,
      h: Number.isFinite(h) && h > 0 ? h : 1,
    };
  }

  /** documentToSvg → blob URL → Image → canvas PNG. Resolves to a PNG Blob. */
  function svgDocumentToPngBlob() {
    return loadDiagramModule().then((mod) => {
      const doc = buildDocSnapshotForOps();
      const svgOpts = {
        scale: 2,
        autoScaleText: doc.autoScaleText === true,
      };
      let svg = mod.documentToSvg(doc, svgOpts);
      const vb = svgViewBoxSize(svg);
      const fitted = mod.pngRasterPixels(vb.w, vb.h);
      let w = fitted.w;
      let h = fitted.h;
      // pngRasterPixels already honours both caps. Keep the check here so a
      // stale module cannot hand the canvas a bitmap past MAX_PNG_DIM or MAX_PNG_AREA.
      if (w > MAX_PNG_DIM || h > MAX_PNG_DIM || w * h > MAX_PNG_AREA) {
        const k = Math.min(MAX_PNG_DIM / w, MAX_PNG_DIM / h, Math.sqrt(MAX_PNG_AREA / (w * h)));
        w = Math.max(1, Math.floor(w * k));
        h = Math.max(1, Math.floor(h * k));
      }
      // Intrinsic SVG pixels match the offscreen canvas so the browser rasterizes
      // at the final size. viewBox stays in the scaled user units.
      svg = mod.documentToSvg(doc, {
        ...svgOpts,
        pixelWidth: w,
        pixelHeight: h,
      });
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
        const img = new Image();
        const fail = (err) => {
          URL.revokeObjectURL(url);
          reject(err instanceof Error ? err : new Error("SVG image failed"));
        };
        img.onload = () => {
          try {
            const off = document.createElement("canvas");
            off.width = w;
            off.height = h;
            const ctx2 = off.getContext("2d");
            ctx2.fillStyle = "#ffffff";
            ctx2.fillRect(0, 0, w, h);
            ctx2.drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            off.toBlob((blob) => {
              if (blob) resolve(blob);
              else reject(new Error("PNG blob failed"));
            }, "image/png");
          } catch (err) {
            fail(err);
          }
        };
        img.onerror = () => fail(new Error("SVG image failed"));
        img.src = url;
      });
    });
  }

  function downloadPngBlob(blob) {
    return saveBlobAs(blob, "simple-diagram.png", "image/png", [".png"]);
  }

  /**
   * clipboard.write must run in the click turn. The PNG blob is a Promise
   * inside ClipboardItem so a slow SVG does not drop the user gesture.
   * If write rejects, download the PNG. Never fail silently.
   * copyPngNotify lets the paste→PNG retry skip the download.
   */
  let copyPngNotify = null;
  function copyWhiteBgPngToClipboard() {
    const notify = copyPngNotify;
    copyPngNotify = null;
    const pngPromise = svgDocumentToPngBlob();
    const fallback = (err) => {
      console.error(err);
      pngPromise
        .then(async (blob) => {
          const saved = await downloadPngBlob(blob);
          if (!saved) statusHint.textContent = t("copy_png_fail");
        })
        .catch((err2) => {
          console.error(err2);
          statusHint.textContent = t("copy_png_fail");
        });
    };
    const fail = (err) => {
      if (notify && notify.downloadOnFail === false) {
        console.error(err);
        if (notify.onFail) notify.onFail(err);
        return;
      }
      fallback(err);
    };
    try {
      if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
        fail(new Error("clipboard unsupported"));
        return;
      }
      navigator.clipboard
        .write([new ClipboardItem({ "image/png": pngPromise })])
        .then(() => {
          if (notify && notify.onOk) notify.onOk();
          else statusHint.textContent = t("copy_png_ok");
        })
        .catch(fail);
    } catch (err) {
      fail(err);
    }
  }

  async function copyCurrentJsonToClipboard() {
    try {
      const json = JSON.stringify(buildProjectData(), null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(json);
      } else {
        throw new Error("clipboard unsupported");
      }
      statusHint.textContent = t("copy_json_ok");
    } catch (err) {
      console.error(err);
      statusHint.textContent = t("copy_json_fail");
    }
  }

  async function openExportPreview() {
    const dlg = document.getElementById("exportPreviewDialog");
    const img = document.getElementById("exportPreviewImg");
    const note = document.getElementById("exportPreviewNote");
    const sizeEl = document.getElementById("exportPreviewSize");
    if (!dlg || !img) return;
    let blob;
    try {
      blob = await svgDocumentToPngBlob();
    } catch (err) {
      console.error(err);
      statusHint.textContent = "PNG 匯出失敗";
      return;
    }
    lastPreviewPngBlob = blob;
    if (img._previewUrl) URL.revokeObjectURL(img._previewUrl);
    img._previewUrl = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("PNG preview failed"));
        img.src = img._previewUrl;
      });
    } catch (err) {
      console.error(err);
      statusHint.textContent = "PNG 匯出失敗";
      return;
    }
    const pw = img.naturalWidth || 0;
    const ph = img.naturalHeight || 0;
    img.alt = "匯出預覽 " + pw + "×" + ph;
    img.removeAttribute("width");
    img.removeAttribute("height");
    if (sizeEl) {
      sizeEl.textContent =
        pw +
        " × " +
        ph +
        " px" +
        (exportCrop ? " · 自選裁切" : " · 自動裁切") +
        " · SVG 光柵";
    }
    if (note) {
      let t = hideExportPoints
        ? "預覽＝實際 PNG 匯出（已隱藏頂點圓點，× 仍保留）"
        : "預覽＝實際 PNG 匯出（白底、無選取框）";
      if (exportCrop) t += " · 裁切範圍與畫布藍框相同";
      note.textContent = t;
    }
    syncExportCropUI();
    if (typeof dlg.showModal === "function") dlg.showModal();
  }

  function closeExportPreview() {
    const dlg = document.getElementById("exportPreviewDialog");
    if (dlg && dlg.open) dlg.close();
  }

  function escapeXml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatRotateDeg(deg) {
    return String(Math.round(Number(deg) * 1000) / 1000);
  }

  async function exportSvg() {
    try {
      await loadDiagramModule();
    } catch {
      // Offline standalone (file://) falls back to inline SVG export below.
    }
    if (diagramMod && typeof diagramMod.documentToSvg === "function") {
      try {
        const svg = diagramMod.documentToSvg(buildDocSnapshotForOps(), {
          scale: 2,
          autoScaleText: autoScaleText === true,
        });
        const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
        await saveBlobAs(blob, "simple-diagram.svg", "image/svg+xml", [".svg"]);
        return;
      } catch (err) {
        console.error(err);
      }
    }
    const { w, h, toS, scale, pad } = exportLayout(1.5);
    void pad;
    const dashAttr = (style) => {
      const d = STYLE_DASH[style];
      if (!d || !d.length) return "";
      return ` stroke-dasharray="${d.map((x) => x * scale * 0.75).join(" ")}"`;
    };

    let body = "";
    let hatchClipSeq = 0;
    for (const f of fills) {
      if (!solutionShown(f)) continue;
      const d = fillToSvgPath(f, toS);
      if (!d) continue;
      const pat = normalizeFillPatternLocal(f && f.pattern);
      if (pat !== "solid") {
        const clipId = "uihatch" + hatchClipSeq++;
        const spacing = Math.max(3, (Number(f.hatchSpacing) || 8) * scale * 0.75);
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const outline = fillOutlineWorld(f);
        const wpts = outline || fillWorldPoints(f);
        let clipD = d;
        if (wpts && wpts.length) {
          const screenPts = [];
          for (const p of wpts) {
            const s = toS(p.x, p.y);
            screenPts.push(s);
            minX = Math.min(minX, s.x); minY = Math.min(minY, s.y);
            maxX = Math.max(maxX, s.x); maxY = Math.max(maxY, s.y);
          }
          if (outline && outline.length >= 3 && fillKindOf(f) !== "polygon") {
            let pd = "M" + screenPts[0].x.toFixed(2) + " " + screenPts[0].y.toFixed(2);
            for (let i = 1; i < screenPts.length; i++) {
              pd += " L" + screenPts[i].x.toFixed(2) + " " + screenPts[i].y.toFixed(2);
            }
            clipD = pd + " Z";
          }
        }
        const prims = patternPrimitivesInRectScreen(minX, minY, maxX - minX, maxY - minY, pat, spacing);
        const lw = (LINE_WIDTH * scale * 0.75 * 0.85).toFixed(2);
        const paint = fillPaint(f, false);
        const opAttr = paint.opacity < 0.999 ? ` opacity="${paint.opacity.toFixed(3)}"` : "";
        body += `<clipPath id="${clipId}"><path d="${clipD}" /></clipPath>\n`;
        body += `<g clip-path="url(#${clipId})"${opAttr}>\n`;
        for (const s of prims.lines) {
          body += `<line x1="${s.x1.toFixed(2)}" y1="${s.y1.toFixed(2)}" x2="${s.x2.toFixed(2)}" y2="${s.y2.toFixed(2)}" stroke="${paint.color}" stroke-width="${lw}" stroke-linecap="butt" />\n`;
        }
        for (const pt of prims.dots) {
          body += `<circle cx="${pt.cx.toFixed(2)}" cy="${pt.cy.toFixed(2)}" r="${pt.r.toFixed(2)}" fill="${paint.color}" />\n`;
        }
        body += `</g>\n`;
      } else {
        const paint = fillPaint(f, false);
        body += `<path d="${d}" fill="${hexToRgba(paint.color, paint.opacity)}" stroke="none" />\n`;
      }
    }
    for (const ph of physics) {
      if (ph && PHYSICS_BG_KINDS.has(ph.kind)) body += svgPhysicsFallback(ph, toS, scale);
    }
    for (const seg of segments) {
      if (!solutionShown(seg) || seg.hidden === true) continue;
      const a = pointById(seg.a);
      const bp = pointById(seg.b);
      if (!a || !bp) continue;
      const sa = toS(a.x, a.y);
      const sb = toS(bp.x, bp.y);
      const lw = (seg.style === "solid" ? LINE_WIDTH : LINE_WIDTH * 0.92) * scale * 0.75;
      const cap = seg.style === "solid" || !seg.style ? "round" : "butt";
      body += `<line x1="${sa.x.toFixed(2)}" y1="${sa.y.toFixed(2)}" x2="${sb.x.toFixed(2)}" y2="${sb.y.toFixed(2)}" stroke="${paperInk(seg)}" stroke-width="${lw.toFixed(2)}" stroke-linecap="${cap}"${dashAttr(seg.style)} />\n`;
    }

    if (layers.helpersShow) for (const mt of midTicks) {
      const seg = segmentById(mt.segmentId);
      if (!seg) continue;
      const a = pointById(seg.a);
      const bp = pointById(seg.b);
      if (!a || !bp) continue;
      let mx, my;
      if (mt.pointId && pointById(mt.pointId)) {
        mx = pointById(mt.pointId).x;
        my = pointById(mt.pointId).y;
      } else {
        mx = (a.x + bp.x) / 2;
        my = (a.y + bp.y) / 2;
      }
      const sa = toS(a.x, a.y);
      const sb = toS(bp.x, bp.y);
      const sm = toS(mx, my);
      let dx = sb.x - sa.x,
        dy = sb.y - sa.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const nx = -dy,
        ny = dx;
      const t = MID_TICK * scale * 0.75;
      body += `<line x1="${(sm.x - nx * t).toFixed(2)}" y1="${(sm.y - ny * t).toFixed(2)}" x2="${(sm.x + nx * t).toFixed(2)}" y2="${(sm.y + ny * t).toFixed(2)}" stroke="#111" stroke-width="${(LINE_WIDTH * scale * 0.75).toFixed(2)}" stroke-linecap="round" />\n`;
    }

    if (layers.helpersShow) {
      const unit = scale * 0.75;
      const lw = (LINE_WIDTH * 1.55 * unit).toFixed(2);
      for (const pm of parallelMarks) {
        const seg = segmentById(pm.segmentId);
        if (!seg) continue;
        const basis = segmentDrawBasis(
          seg,
          markTAlong("parallel", pm.segmentId, pm.group),
          toS
        );
        if (!basis) continue;
        const chevrons = parallelMarkDrawChevrons(
          basis,
          pm.group,
          pm.side === -1 ? -1 : 1,
          11 * unit,
          9 * unit
        );
        for (const pts of chevrons) {
          body += `<polyline points="${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)} ${pts[1].x.toFixed(2)},${pts[1].y.toFixed(2)} ${pts[2].x.toFixed(2)},${pts[2].y.toFixed(2)}" fill="none" stroke="#111" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round" />\n`;
        }
      }
      for (const em of equalMarks) {
        const seg = segmentById(em.segmentId);
        if (!seg) continue;
        const basis = segmentDrawBasis(
          seg,
          markTAlong("equal", em.segmentId, em.group),
          toS
        );
        if (!basis) continue;
        const strokes = equalMarkDrawStrokes(
          basis,
          em.group,
          em.side === -1 ? -1 : 1,
          MID_TICK * 2.35 * unit,
          7 * unit
        );
        for (const s of strokes) {
          body += `<line x1="${s.x1.toFixed(2)}" y1="${s.y1.toFixed(2)}" x2="${s.x2.toFixed(2)}" y2="${s.y2.toFixed(2)}" stroke="#111" stroke-width="${lw}" stroke-linecap="round" />\n`;
        }
      }
    }

    if (layers.helpersShow) for (const ra of rightAngles) {
      const v = pointById(ra.vertex);
      const a1 = pointById(ra.arm1);
      const a2 = pointById(ra.arm2);
      if (!v || !a1 || !a2) continue;
      let p1;
      let p2;
      let p3;
      if (rightAngleIs3d(ra)) {
        const corners = rightAngleWorldCorners(v, a1, a2, ra.size || DEFAULT_RA_SIZE);
        p1 = toS(corners[0].x, corners[0].y);
        p2 = toS(corners[1].x, corners[1].y);
        p3 = toS(corners[2].x, corners[2].y);
      } else {
        const sv = toS(v.x, v.y);
        const s1 = toS(a1.x, a1.y);
        const s2 = toS(a2.x, a2.y);
        let ux = s1.x - sv.x,
          uy = s1.y - sv.y;
        let vx = s2.x - sv.x,
          vy = s2.y - sv.y;
        const lu = Math.hypot(ux, uy) || 1;
        const lv = Math.hypot(vx, vy) || 1;
        ux /= lu;
        uy /= lu;
        vx /= lv;
        vy /= lv;
        const size = (ra.size || DEFAULT_RA_SIZE) * scale * 0.75;
        p1 = { x: sv.x + ux * size, y: sv.y + uy * size };
        p2 = { x: sv.x + ux * size + vx * size, y: sv.y + uy * size + vy * size };
        p3 = { x: sv.x + vx * size, y: sv.y + vy * size };
      }
      body += `<polyline points="${p1.x.toFixed(2)},${p1.y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)} ${p3.x.toFixed(2)},${p3.y.toFixed(2)}" fill="none" stroke="#111" stroke-width="${(LINE_WIDTH * scale * 0.7).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" />\n`;
    }

    if (layers.helpersShow) for (const arc of angleArcs) {
      if (!solutionShown(arc)) continue;
      const g = angleArcWorld(arc);
      if (!g) continue;
      const sv = toS(g.v.x, g.v.y);
      const baseR = g.effectiveR * scale;
      const count = (arc.group || 0) === 0 ? 1 : 2;
      const lw = (LINE_WIDTH * ANGLE_ARC_LW_EXPORT * scale).toFixed(2);
      const arcInk = paperInk(arc);
      for (let i = 0; i < count; i++) {
        const r = baseR + i * 5 * scale;
        const x0 = sv.x + Math.cos(g.ang1) * r;
        const y0 = sv.y + Math.sin(g.ang1) * r;
        const x1 = sv.x + Math.cos(g.ang1 + g.delta) * r;
        const y1 = sv.y + Math.sin(g.ang1 + g.delta) * r;
        const large = Math.abs(g.delta) > Math.PI ? 1 : 0;
        const sweep = g.delta > 0 ? 1 : 0;
        body += `<path d="M${x0.toFixed(2)},${y0.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 ${large} ${sweep} ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${arcInk}" stroke-width="${lw}" stroke-linecap="round" />\n`;
      }
      const text = (arc.text || "").trim();
      if (text) {
        const mid = g.ang1 + g.delta / 2;
        const labelR = g.textR * scale;
        const ox =
          arc.textOx != null && Number.isFinite(Number(arc.textOx))
            ? Number(arc.textOx) * scale
            : 0;
        const oy =
          arc.textOy != null && Number.isFinite(Number(arc.textOy))
            ? Number(arc.textOy) * scale
            : 0;
        const lx = sv.x + Math.cos(mid) * labelR + ox;
        const ly = sv.y + Math.sin(mid) * labelR + oy;
        const fs = clampLabelSize(labelFontSize) * scale * 0.75;
        const halo = Math.max(3.5, fs * 0.28);
        body += `<text x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" fill="${arcInk}" stroke="#ffffff" stroke-width="${halo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill" font-family="STIX Two Text, Times New Roman, serif" font-style="italic" font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${escapeXml(text)}</text>\n`;
      }
    }

    if (layers.coordsShow) {
      for (const cp of coordPlots) {
        body += svgCoordPlot(cp, toS, scale);
      }
    }

    for (const bw of boxWhiskers) {
      body += svgBoxWhisker(bw, toS, scale);
    }
    for (const bc of barCharts) {
      body += svgBarChart(bc, toS, scale);
    }
    for (const ph of physics) {
      if (ph && !PHYSICS_BG_KINDS.has(ph.kind)) body += svgPhysicsFallback(ph, toS, scale);
    }

    for (const cir of circles) {
      if (!solutionShown(cir)) continue;
      const cen = pointById(cir.centerId);
      const thr = pointById(cir.throughId);
      if (!cen || !thr) continue;
      const sc = toS(cen.x, cen.y);
      const st = toS(thr.x, thr.y);
      const r = Math.hypot(st.x - sc.x, st.y - sc.y);
      const style = circleStyle(cir);
      const dash = STYLE_DASH[style] || [];
      const dashAttr =
        dash.length > 0
          ? ` stroke-dasharray="${dash.map((d) => (d * scale * 0.75).toFixed(2)).join(" ")}"`
          : "";
      const cap = style === "solid" || !style ? "round" : "butt";
      body += `<circle cx="${sc.x.toFixed(2)}" cy="${sc.y.toFixed(2)}" r="${r.toFixed(2)}" fill="none" stroke="${paperInk(cir)}" stroke-width="${(LINE_WIDTH * 0.95 * scale * 0.75).toFixed(2)}" stroke-linecap="${cap}"${dashAttr} />\n`;
    }

    for (const el of ellipses) {
      if (!solutionShown(el)) continue;
      const dims = ellipseDims(el);
      if (!dims) continue;
      const { c: cen, rx, ry } = dims;
      if (rx < 0.5 || ry < 0.5) continue;
      const sc = toS(cen.x, cen.y);
      const srx = rx * scale;
      const sry = ry * scale;
      const style = ellipseStyle(el);
      const lw = (LINE_WIDTH * 0.95 * scale * 0.75).toFixed(2);
      const dashedArr = STYLE_DASH.dashed.map((d) => (d * scale * 0.75).toFixed(2)).join(" ");
      const elInk = paperInk(el);
      if (el.backDashed && (style === "solid" || !style)) {
        // Approximate halves with two elliptical arcs (front lower, back upper)
        const x0 = (sc.x + srx).toFixed(2),
          y0 = sc.y.toFixed(2);
        const x1 = (sc.x - srx).toFixed(2),
          y1 = sc.y.toFixed(2);
        body += `<path d="M${x0},${y0} A${srx.toFixed(2)},${sry.toFixed(2)} 0 0 1 ${x1},${y1}" fill="none" stroke="${elInk}" stroke-width="${lw}" stroke-linecap="round" />\n`;
        body += `<path d="M${x1},${y1} A${srx.toFixed(2)},${sry.toFixed(2)} 0 0 1 ${x0},${y0}" fill="none" stroke="${elInk}" stroke-width="${lw}" stroke-linecap="butt" stroke-dasharray="${dashedArr}" />\n`;
      } else {
        const dash = STYLE_DASH[style] || [];
        const dashAttr =
          dash.length > 0
            ? ` stroke-dasharray="${dash.map((d) => (d * scale * 0.75).toFixed(2)).join(" ")}"`
            : "";
        const cap = style === "solid" || !style ? "round" : "butt";
        body += `<ellipse cx="${sc.x.toFixed(2)}" cy="${sc.y.toFixed(2)}" rx="${srx.toFixed(2)}" ry="${sry.toFixed(2)}" fill="none" stroke="${elInk}" stroke-width="${lw}" stroke-linecap="${cap}"${dashAttr} />\n`;
      }
    }

    for (const sec of sectors) {
      if (!solutionShown(sec)) continue;
      const g = sectorGeom(sec);
      if (!g) continue;
      const sc = toS(g.c.x, g.c.y);
      const sr = g.r * scale;
      const style = sectorStyle(sec);
      const lw = (LINE_WIDTH * 0.95 * scale * 0.75).toFixed(2);
      const dash = STYLE_DASH[style] || [];
      const dashAttr =
        dash.length > 0
          ? ` stroke-dasharray="${dash.map((d) => (d * scale * 0.75).toFixed(2)).join(" ")}"`
          : "";
      const cap = style === "solid" || !style ? "round" : "butt";
      const secInk = paperInk(sec);
      if (g.mode === "sector") {
        const s0 = toS(g.s.x, g.s.y);
        const s1 = toS(g.c.x + Math.cos(g.a1) * g.r, g.c.y + Math.sin(g.a1) * g.r);
        body += `<line x1="${sc.x.toFixed(2)}" y1="${sc.y.toFixed(2)}" x2="${s0.x.toFixed(2)}" y2="${s0.y.toFixed(2)}" stroke="${secInk}" stroke-width="${lw}" stroke-linecap="${cap}"${dashAttr} />\n`;
        body += `<line x1="${sc.x.toFixed(2)}" y1="${sc.y.toFixed(2)}" x2="${s1.x.toFixed(2)}" y2="${s1.y.toFixed(2)}" stroke="${secInk}" stroke-width="${lw}" stroke-linecap="${cap}"${dashAttr} />\n`;
      }
      const x0 = sc.x + Math.cos(g.a0) * sr;
      const y0 = sc.y + Math.sin(g.a0) * sr;
      const x1 = sc.x + Math.cos(g.a1) * sr;
      const y1 = sc.y + Math.sin(g.a1) * sr;
      const large = Math.abs(g.delta) > Math.PI ? 1 : 0;
      // SVG sweep-flag 1 = clockwise (matches canvas y-down + our atan2)
      const sweep = g.anticlockwise ? 0 : 1;
      body += `<path d="M${x0.toFixed(2)},${y0.toFixed(2)} A${sr.toFixed(2)},${sr.toFixed(2)} 0 ${large} ${sweep} ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${secInk}" stroke-width="${lw}" stroke-linecap="${cap}"${dashAttr} />\n`;
    }

    if (layers.helpersShow) for (const ll of lengthLabels) {
      if (!solutionShown(ll)) continue;
      body += svgLengthLabel(ll, toS, scale * 0.75);
    }

    for (const p of points) {
      if (p.hidden === true || !solutionShown(p) || pointSkipsMarker(p)) continue;
      const s = toS(p.x, p.y);
      const pInk = paperInk(p);
      if (p.marker === "x" || p.marker === "foot") {
        const r = 5 * scale * 0.7;
        body += `<path d="M${(s.x - r).toFixed(2)},${(s.y - r).toFixed(2)} L${(s.x + r).toFixed(2)},${(s.y + r).toFixed(2)} M${(s.x + r).toFixed(2)},${(s.y - r).toFixed(2)} L${(s.x - r).toFixed(2)},${(s.y + r).toFixed(2)}" stroke="${pInk}" stroke-width="${(1.2 * scale * 0.7).toFixed(2)}" fill="none"/>\n`;
      } else if (p.showDot === true || !hideExportPoints) {
        body += `<circle cx="${s.x.toFixed(2)}" cy="${s.y.toFixed(2)}" r="${(POINT_R * scale * 0.7).toFixed(2)}" fill="${pInk}" />\n`;
      }
    }

    if (layers.helpersShow) {
      for (const lab of labels) {
        if (!solutionShown(lab)) continue;
        const p = pointById(lab.pointId);
        if (!p) continue;
        const s = toS(p.x + lab.ox, p.y + lab.oy);
        const fs = clampLabelSize(lab.size || DEFAULT_LABEL_SIZE) * scale * 0.75;
        const halo = Math.max(3.5, fs * 0.28);
        const haloAttrsLab = `fill="${paperInk(lab)}" stroke="#ffffff" stroke-width="${halo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill"`;
        const anchor = lab.anchor === "end" ? "end" : lab.anchor === "start" ? "start" : "middle";
        body += svgMathTextTag(lab.text, s.x, s.y, fs.toFixed(1), haloAttrsLab, anchor, "middle", true);
      }
      for (const tx of texts) {
        if (!solutionShown(tx)) continue;
        const s = toS(tx.x, tx.y);
        const fs = clampLabelSize(tx.size || DEFAULT_LABEL_SIZE) * scale * 0.75;
        const halo = Math.max(3.5, fs * 0.28);
        let align = String(tx.align || "center").toLowerCase();
        if (align !== "left" && align !== "right") align = "center";
        const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
        const weight = tx.bold ? ' font-weight="bold"' : "";
        const deg = Number(tx.rotate);
        const rot =
          Number.isFinite(deg) && deg !== 0
            ? `transform="rotate(${formatRotateDeg(deg)}, ${s.x.toFixed(2)}, ${s.y.toFixed(2)})" `
            : "";
        const haloAttrsTx = `${rot}fill="${paperInk(tx)}" stroke="#ffffff" stroke-width="${halo.toFixed(2)}" stroke-linejoin="round" paint-order="stroke fill"${weight}`;
        body += svgMathTextTag(tx.text || "", s.x, s.y, fs.toFixed(1), haloAttrsTx, anchor, "middle", false);
      }
    }

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(0)}" height="${h.toFixed(0)}" viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}">
<rect width="100%" height="100%" fill="#ffffff"/>
${body}</svg>`;

    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    await saveBlobAs(blob, "simple-diagram.svg", "image/svg+xml", [".svg"]);
  }

  // ——— Save / Load / Recent / Autosave ———
  /** Schema version for JSON documents (independent of app UI version). */
  const FORMAT_VERSION = 1;

  function buildProjectData() {
    // Stable 39-key top-level save shape (empty collections as []).
    return {
      formatVersion: FORMAT_VERSION,
      version: "13.6.0",
      app: "simple-diagram",
      points: points || [],
      segments: segments || [],
      labels: labels || [],
      texts: texts || [],
      rightAngles: rightAngles || [],
      angleArcs: angleArcs || [],
      midTicks: midTicks || [],
      parallelMarks: parallelMarks || [],
      equalMarks: equalMarks || [],
      lengthLabels: lengthLabels || [],
      circles: circles || [],
      ellipses: ellipses || [],
      sectors: sectors || [],
      fills: sanitizeFillsForSave(fills),
      coordPlots: coordPlots || [],
      boxWhiskers: boxWhiskers || [],
      barCharts: barCharts || [],
      physics: physics || [],
      exportCrop: exportCrop || null,
      sectorMode,
      fillMode,
      shapeMode,
      circlePartMode,
      layers: {
        gridShow: !!layers.gridShow,
        gridLock: !!layers.gridLock,
        coordsShow: !!layers.coordsShow,
        coordsLock: !!layers.coordsLock,
        helpersShow: !!layers.helpersShow,
        helpersLock: !!layers.helpersLock,
        solutionShow: layers.solutionShow !== false,
        ...(Number.isInteger(Number(layers.solutionMaxStep)) && Number(layers.solutionMaxStep) > 0
          ? { solutionMaxStep: Number(layers.solutionMaxStep) }
          : {}),
      },
      nextLetter,
      labelFontSize,
      rightAngleSize,
      activeParallelGroup,
      activeEqualGroup,
      activeArcGroup,
      gridSnap,
      gridMode,
      hideExportPoints,
      ...(autoScaleText === true ? { autoScaleText: true } : {}),
      ...(autoScaleText === false ? { autoScaleText: false } : {}),
      view: view && typeof view === "object"
        ? { x: view.x, y: view.y, scale: view.scale }
        : { x: 400, y: 300, scale: 2 },
      savedAt: Date.now(),
      name: currentDocName,
    };
  }

  /**
   * Light validation for load path: reject clearly corrupt files;
   * missing formatVersion = v1 (legacy OK). Does not break good old saves.
   * @returns {{ ok: boolean, errors: string[], warnings: string[] }}
   */
  function lightValidateProject(data) {
    const errors = [];
    const warnings = [];
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { ok: false, errors: ["檔案不是有效的 JSON 物件"], warnings };
    }
    if (data.formatVersion == null || data.formatVersion === "") {
      warnings.push("formatVersion 缺省（視為 v1）");
    } else {
      const fv = Number(data.formatVersion);
      if (!Number.isFinite(fv) || fv < 1) {
        errors.push("formatVersion 無效");
      } else if (fv > FORMAT_VERSION) {
        errors.push("不支援的 formatVersion " + fv + "（目前支援 ≤ " + FORMAT_VERSION + "）");
      }
    }
    const arrayKeys = [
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
    for (const k of arrayKeys) {
      if (data[k] != null && !Array.isArray(data[k])) {
        errors.push(k + " 必須是陣列");
      }
    }
    if (Array.isArray(data.points)) {
      for (let i = 0; i < data.points.length; i++) {
        const p = data.points[i];
        if (!p || typeof p !== "object" || typeof p.id !== "string") {
          errors.push("points[" + i + "] 缺少 id");
          break;
        }
        if (!Number.isFinite(Number(p.x)) || !Number.isFinite(Number(p.y))) {
          errors.push("points[" + i + "] 座標無效");
          break;
        }
      }
    }
    if (Array.isArray(data.segments) && Array.isArray(data.points)) {
      const ids = new Set(data.points.map((p) => p && p.id).filter(Boolean));
      for (let i = 0; i < Math.min(data.segments.length, 50); i++) {
        const s = data.segments[i];
        if (!s || typeof s !== "object") {
          errors.push("segments[" + i + "] 無效");
          break;
        }
        if (s.a && !ids.has(s.a)) {
          errors.push("線段參照不存在的點：" + s.a);
          break;
        }
        if (s.b && !ids.has(s.b)) {
          errors.push("線段參照不存在的點：" + s.b);
          break;
        }
      }
    }
    return { ok: errors.length === 0, errors, warnings };
  }

  function readRecentList() {
    try {
      const raw = lsGet(LS_RECENT);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function writeRecentList(list) {
    try {
      lsSet(LS_RECENT, JSON.stringify(list.slice(0, RECENT_MAX)));
    } catch (_) {}
  }

  function pushRecentEntry(name, data) {
    const entry = {
      id: uid(),
      name: name || "simple-diagram.json",
      savedAt: Date.now(),
      data,
    };
    const list = readRecentList().filter((r) => r.name !== entry.name);
    list.unshift(entry);
    writeRecentList(list);
    currentDocName = entry.name;
    renderRecentMenu();
  }

  function writeAutosave() {
    try {
      const data = buildProjectData();
      lsSet(
        LS_AUTOBACKUP,
        JSON.stringify({ savedAt: Date.now(), name: currentDocName, data })
      );
    } catch (_) {}
  }

  function readAutosave() {
    try {
      const raw = lsGet(LS_AUTOBACKUP);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function documentIsEmpty() {
    return (
      !points.length &&
      !segments.length &&
      !labels.length &&
      !texts.length &&
      !circles.length &&
      !ellipses.length &&
      !sectors.length &&
      !fills.length &&
      !coordPlots.length &&
      !boxWhiskers.length &&
      !barCharts.length &&
      !physics.length &&
      !angleArcs.length
    );
  }

  /** Geometry/content fingerprint (excludes view pan/zoom & savedAt). */
  function contentSignature() {
    return snapshot();
  }

  function markDocClean() {
    cleanContentSig = contentSignature();
  }

  function isDocDirty() {
    return contentSignature() !== cleanContentSig;
  }

  /** Leave-site dialog only when content differs from last clean (save/load/restore/empty). */
  function onBeforeUnloadWarn(e) {
    if (!isDocDirty()) return;
    e.preventDefault();
    e.returnValue = "";
  }

  function renderRecentMenu() {
    if (!recentList) return;
    const list = readRecentList();
    recentList.innerHTML = "";
    if (recentEmpty) recentEmpty.hidden = list.length > 0;
    for (const row of list) {
      const wrap = document.createElement("div");
      wrap.className = "custom-tpl-row";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tpl-insert";
      const when = row.savedAt ? new Date(row.savedAt).toLocaleString() : "";
      btn.textContent = (row.name || "未命名") + (when ? " · " + when : "");
      btn.title = t("tip_open_recent");
      btn.addEventListener("click", () => {
        if (recentMenu) recentMenu.hidden = true;
        if (!row.data) return;
        applyProjectData(row.data, { fromRecent: true, name: row.name });
        statusHint.textContent = "已開啟：" + (row.name || "最近檔案");
      });
      wrap.appendChild(btn);
      recentList.appendChild(wrap);
    }
  }

  function applyProjectData(data, opts) {
    opts = opts || {};
    // Mouse tools leave the latest snapshot one step behind the canvas.
    // Catch up before pushHistory so undo returns to this picture, not the one before it.
    if (history[histIndex] !== snapshot()) pushHistory();
    pushHistory();
    points = data.points || [];
    segments = data.segments || [];
    labels = (data.labels || []).map((l) => ({
      ...l,
      size: clampLabelSize(l.size || data.labelFontSize || DEFAULT_LABEL_SIZE),
    }));
    texts = (data.texts || []).map((tx) => normalizeTextRecord(tx)).filter(Boolean);
    rightAngles = (data.rightAngles || []).map((r) => ({
      ...r,
      size: r.size || data.rightAngleSize || DEFAULT_RA_SIZE,
    }));
    angleArcs = (data.angleArcs || []).map((a) => ({
      ...a,
      size: a.size || data.rightAngleSize || DEFAULT_RA_SIZE,
      group: a.group ? 1 : 0,
      text: a.text || "",
      reflex: !!a.reflex,
    }));
    coordPlots = (data.coordPlots || []).map((p) => normalizeCoordPlot(p) || p);
    boxWhiskers = (data.boxWhiskers || []).map((b) => normalizeBoxWhiskerRecord(b)).filter(Boolean);
    barCharts = (data.barCharts || []).map((b) => normalizeBarChartRecord(b)).filter(Boolean);
    physics = Array.isArray(data.physics) ? structuredClone(data.physics) : [];
    midTicks = data.midTicks || [];
    parallelMarks = (data.parallelMarks || []).map((m) => ({
      ...m,
      side: m.side === -1 ? -1 : 1,
    }));
    equalMarks = (data.equalMarks || []).map((m) => ({
      ...m,
      side: m.side === -1 ? -1 : 1,
    }));
    lengthLabels = (data.lengthLabels || []).map((m) => normalizeLengthLabelRecord(m));
    circles = data.circles || [];
    ellipses = data.ellipses || [];
    sectors = data.sectors || [];
    fills = sanitizeFillsForSave(data.fills || []);
    // Always read exportCrop from the payload (null if absent). Re-save preserves it via
    // buildProjectData + buildDocSnapshotForOps (merge-ops used to drop the key and wipe crop).
    exportCrop = data.exportCrop || null;
    if (data.sectorMode === "sector" || data.sectorMode === "arc") sectorMode = data.sectorMode;
    if (
      data.fillMode === "sector" ||
      data.fillMode === "segment" ||
      data.fillMode === "polygon" ||
      data.fillMode === "path"
    ) {
      fillMode = data.fillMode;
    }
    if (isShapeMode(data.shapeMode)) {
      shapeMode = data.shapeMode;
    }
    if (
      data.circlePartMode === "chord" ||
      data.circlePartMode === "diameter" ||
      data.circlePartMode === "radius"
    ) {
      circlePartMode = data.circlePartMode;
    }
    if (data.layers && typeof data.layers === "object") {
      layers = {
        gridShow: data.layers.gridShow != null ? !!data.layers.gridShow : true,
        gridLock: !!data.layers.gridLock,
        coordsShow: data.layers.coordsShow != null ? !!data.layers.coordsShow : true,
        coordsLock: !!data.layers.coordsLock,
        helpersShow: data.layers.helpersShow != null ? !!data.layers.helpersShow : true,
        helpersLock: data.layers.helpersLock != null ? !!data.layers.helpersLock : false,
        solutionShow: data.layers.solutionShow != null ? !!data.layers.solutionShow : true,
      };
      if (Number.isInteger(Number(data.layers.solutionMaxStep)) && Number(data.layers.solutionMaxStep) > 0) {
        layers.solutionMaxStep = Number(data.layers.solutionMaxStep);
      }
    }
    nextLetter = data.nextLetter || "A";
    labelFontSize = clampLabelSize(data.labelFontSize || DEFAULT_LABEL_SIZE);
    rightAngleSize = data.rightAngleSize || DEFAULT_RA_SIZE;
    activeParallelGroup = data.activeParallelGroup ? 1 : 0;
    activeEqualGroup = data.activeEqualGroup ? 1 : 0;
    activeArcGroup = data.activeArcGroup ? 1 : 0;
    if (data.gridSnap != null) gridSnap = !!data.gridSnap;
    if (data.gridMode === "square" || data.gridMode === "triangle") {
      gridMode = data.gridMode;
      writeGridModePref(gridMode);
    }
    if (data.hideExportPoints != null) hideExportPoints = !!data.hideExportPoints;
    autoScaleText = data.autoScaleText === true;
    syncViewOptionUI();
    syncLayersUI();
    if (labelSizeSelect) labelSizeSelect.value = String(labelFontSize);
    if (rightAngleSizeSelect) rightAngleSizeSelect.value = String(rightAngleSize);
    applyLoadedView(data.view);
    if (opts.name) currentDocName = opts.name;
    else if (data.name) currentDocName = data.name;
    setSelection([]);
    draft = null;
    pendingLabelPoint = null;
    pendingRatioSeg = null;
    pendingArcLabelId = null;
    pendingLengthSeg = null;
    history[histIndex] = snapshot();
    syncSectorModeUI();
    syncFillPresetUI();
    syncFillModeUI();
    syncShapeModeUI();
    syncCirclePartModeUI();
    syncExportCropUI();
    syncMarkGroupUI();
    updateStatus();
    draw();
    writeAutosave();
    // Load / recent / autosave restore → clean until the user edits again.
    // Editor ops pass keepDirty so an insert stays an unsaved edit.
    if (!opts.keepDirty) markDocClean();
  }

  async function saveProject() {
    const data = buildProjectData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const ok = await saveBlobAs(blob, currentDocName || "simple-diagram.json", "application/json", [".json"]);
    if (ok) {
      pushRecentEntry(currentDocName || "simple-diagram.json", data);
      writeAutosave();
      markDocClean();
    }
  }

  function loadProject(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        const name = (file && file.name) || (data && data.name) || "simple-diagram.json";
        const result = await openDiagramPayload(data, { name, merge: false });
        pushRecentEntry(name, buildProjectData());
        let msg = "已開啟：" + name;
        if (result.kind === "ops") {
          msg += " · ops ×" + result.count;
        } else if (data && data.formatVersion != null) {
          msg += " · format v" + data.formatVersion;
        } else if (result.warnings && result.warnings.length) {
          msg += " · 舊檔（視為 v1）";
        }
        statusHint.textContent = msg;
      } catch (err) {
        alert("無法讀取專案檔：" + (err && err.message ? err.message : String(err)));
      }
    };
    reader.readAsText(file);
  }

  /** True when clipboard text is a Simple Diagram ops payload (fences allowed). */
  function isDirectDiagramPaste(raw) {
    let text = String(raw || "").trim();
    const fence = /^```(?:json|JSON)?\s*\n?([\s\S]*?)\n?```$/;
    const m = text.match(fence);
    if (m) text = m[1].trim();
    else if (text.startsWith("```")) {
      text = text.replace(/^```(?:json|JSON)?\s*\n?/, "").replace(/\n?```\s*$/, "").trim();
    }
    if (!text || (text[0] !== "[" && text[0] !== "{")) return false;
    if (!text.includes('"op"') && !text.includes('"ops"')) return false;
    try {
      JSON.parse(text);
      return true;
    } catch {
      return false;
    }
  }

  /** Strip optional markdown fences from AI paste. */
  function stripJsonFences(raw) {
    let s = String(raw || "").trim();
    if (!s) return s;
    const fence = /^```(?:json|JSON)?\s*\n?([\s\S]*?)\n?```$/;
    const m = s.match(fence);
    if (m) return m[1].trim();
    if (s.startsWith("```")) {
      s = s.replace(/^```(?:json|JSON)?\s*\n?/, "").replace(/\n?```\s*$/, "");
    }
    return s.trim();
  }

  function showPasteJsonError(msg) {
    const el = document.getElementById("pasteJsonError");
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = msg;
  }

  function openPasteJsonDialog(opts) {
    opts = opts || {};
    pasteJsonCopyPng = !!opts.copyPng;
    pastePngDirectOnPaste = !!opts.directOnPaste;
    const dlg = document.getElementById("pasteJsonDialog");
    const input = document.getElementById("pasteJsonInput");
    showPasteJsonError("");
    if (input) {
      if (opts.text) input.value = opts.text;
      else if (!input.value) input.value = "";
    }
    syncPasteJsonApplyButton();
    if (dlg && typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
      if (input) {
        input.focus();
        if (!opts.text) input.select();
      }
    }
  }

  function buildDocSnapshotForOps() {
    // Keep exportCrop / UI modes so merge-ops and re-save do not wipe them.
    return {
      formatVersion: FORMAT_VERSION,
      version: buildProjectData().version,
      app: "simple-diagram",
      points: structuredClone(points),
      segments: structuredClone(segments),
      labels: structuredClone(labels),
      texts: structuredClone(texts),
      rightAngles: structuredClone(rightAngles),
      angleArcs: structuredClone(angleArcs),
      midTicks: structuredClone(midTicks),
      parallelMarks: structuredClone(parallelMarks),
      equalMarks: structuredClone(equalMarks),
      lengthLabels: structuredClone(lengthLabels),
      circles: structuredClone(circles),
      ellipses: structuredClone(ellipses),
      sectors: structuredClone(sectors),
      fills: structuredClone(fills),
      coordPlots: structuredClone(coordPlots),
      boxWhiskers: structuredClone(boxWhiskers),
      barCharts: structuredClone(barCharts),
      physics: structuredClone(physics),
      exportCrop: exportCrop ? { ...exportCrop } : null,
      sectorMode,
      fillMode,
      shapeMode,
      circlePartMode,
      layers: { ...layers },
      nextLetter,
      labelFontSize,
      rightAngleSize,
      activeParallelGroup,
      activeEqualGroup,
      activeArcGroup,
      gridSnap,
      gridMode,
      hideExportPoints,
      ...(autoScaleText === true ? { autoScaleText: true } : {}),
      ...(autoScaleText === false ? { autoScaleText: false } : {}),
      view: { ...view },
      name: currentDocName,
    };
  }

  /**
   * Open a JSON payload: full document, top-level ops array, or `{ ops: [...] }`.
   * Same rules as paste-JSON; used by File → 開啟 and paste dialog.
   */
  async function openDiagramPayload(data, opts) {
    opts = opts || {};
    const merge = !!opts.merge;
    const nameHint = opts.name;

    let ops = null;
    if (Array.isArray(data)) {
      ops = data;
    } else if (
      data &&
      typeof data === "object" &&
      Array.isArray(data.ops) &&
      !Array.isArray(data.points)
    ) {
      ops = data.ops;
    }

    if (ops) {
      let mod;
      try {
        mod = await loadDiagramModule();
      } catch (err) {
        throw new Error(
          t("paste_json_err_import") + (err && err.message ? " — " + err.message : "")
        );
      }
      try {
        const base = merge ? buildDocSnapshotForOps() : null;
        const doc = mod.applyOps(base, ops);
        const v = mod.validateDiagram(doc);
        if (!v.ok) {
          throw new Error(
            t("paste_json_err_ops") + "\n" + (v.errors || []).slice(0, 6).join("\n")
          );
        }
        applyProjectData(doc, {
          name: nameHint || doc.name || "ops.json",
        });
        return { kind: "ops", count: ops.length };
      } catch (err) {
        if (err && String(err.message || "").startsWith(t("paste_json_err_ops"))) throw err;
        throw new Error(
          t("paste_json_err_ops") + " — " + (err && err.message ? err.message : String(err))
        );
      }
    }

    if (data && typeof data === "object" && !Array.isArray(data)) {
      const check = lightValidateProject(data);
      if (!check.ok) {
        throw new Error(
          t("paste_json_err_doc") + "\n" + (check.errors || []).join("\n")
        );
      }
      applyProjectData(data, { name: nameHint || data.name || "diagram.json" });
      return { kind: "doc", warnings: check.warnings || [] };
    }

    throw new Error(t("paste_json_err_shape"));
  }

  function loadDiagramModule() {
    if (diagramMod) return Promise.resolve(diagramMod);
    return import(new URL("./src/diagram/index.mjs", window.location.href).href).then((mod) => {
      diagramMod = mod;
      return mod;
    });
  }

  /**
   * Run existing ops against the current canvas document.
   * Geometry stays in applyOps — the UI only collects arguments.
   */
  async function runEditorOps(ops) {
    let mod;
    try {
      mod = await loadDiagramModule();
    } catch (err) {
      statusHint.textContent = t("paste_json_err_import");
      return null;
    }
    try {
      const base = buildDocSnapshotForOps();
      let list = ops;
      if (drawRole === "solution") {
        base.layers = { ...(base.layers || {}), solutionShow: true };
        list = ops.map((op) => (op && op.role ? op : { ...op, role: "solution" }));
      }
      const doc = mod.applyOps(base, list);
      const v = mod.validateDiagram(doc);
      if (!v.ok) {
        statusHint.textContent = (v.errors || []).slice(0, 4).join(" · ");
        return null;
      }
      applyProjectData(doc, { name: currentDocName, keepDirty: true });
      return { doc, mod };
    } catch (err) {
      statusHint.textContent = err && err.message ? err.message : String(err);
      return null;
    }
  }

  /**
   * Paste ops array or full document. Undoable via applyProjectData → pushHistory.
   * @returns {Promise<{ ok: boolean, message?: string }>}
   */
  async function applyPastedJsonText(raw, mergeOntoCurrent) {
    const text = stripJsonFences(raw);
    if (!text) return { ok: false, message: t("paste_json_err_empty") };
    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      return {
        ok: false,
        message: t("paste_json_err_parse") + (err && err.message ? " — " + err.message : ""),
      };
    }
    try {
      const result = await openDiagramPayload(data, {
        merge: !!mergeOntoCurrent,
        name:
          (data && !Array.isArray(data) && data.name) ||
          (Array.isArray(data) || (data && data.ops) ? "pasted-ops.json" : "pasted.json"),
      });
      if (result.kind === "ops") {
        return {
          ok: true,
          message: t("paste_json_ok_ops").replace("{n}", String(result.count)),
        };
      }
      return { ok: true, message: t("paste_json_ok_doc") };
    } catch (err) {
      return { ok: false, message: err && err.message ? err.message : String(err) };
    }
  }

  let pasteJsonCopyPng = false;
  let pastePngDirectOnPaste = false;
  let pastePngRetry = false;
  let pastePngShowingOk = false;
  let pastePngFlashTimer = 0;

  /** True when the payload names a camera. Ops need setView; a saved document may carry view. */
  function pastedPayloadHasSetView(data) {
    if (Array.isArray(data)) return data.some((op) => op && op.op === "setView");
    if (
      data &&
      typeof data === "object" &&
      Array.isArray(data.ops) &&
      !Array.isArray(data.points)
    ) {
      return data.ops.some((op) => op && op.op === "setView");
    }
    return !!(data && data.view && typeof data.view === "object");
  }

  function syncPasteJsonApplyButton() {
    const btn = document.getElementById("pasteJsonApply");
    if (!btn) return;
    btn.textContent = t(pasteJsonCopyPng ? "paste_json_apply_png" : "paste_json_apply");
    btn.classList.toggle("paste-json-apply-png", pasteJsonCopyPng);
  }

  function syncPastePngButton() {
    const btn = document.getElementById("btnPasteAndCopyPng");
    if (!btn) return;
    const key = pastePngRetry ? "paste_png_retry" : pastePngShowingOk ? "paste_png_ok" : "btn_paste_png";
    btn.textContent = t(key);
    btn.classList.toggle("paste-png-retry", pastePngRetry);
  }

  function flashPastePngOk() {
    pastePngRetry = false;
    pastePngShowingOk = true;
    statusHint.textContent = t("paste_png_ok");
    syncPastePngButton();
    clearTimeout(pastePngFlashTimer);
    pastePngFlashTimer = setTimeout(() => {
      pastePngShowingOk = false;
      syncPastePngButton();
    }, 1800);
  }

  function showPastePngRetry() {
    pastePngRetry = true;
    pastePngShowingOk = false;
    clearTimeout(pastePngFlashTimer);
    statusHint.textContent = t("paste_png_retry");
    syncPastePngButton();
  }

  /** Native paste already has the text. Load the canvas and write a white-bg PNG. */
  function commitJsonTextToWhitePng(raw) {
    const text = stripJsonFences(raw);
    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      statusHint.textContent = err && err.message ? err.message : String(err);
      return;
    }
    const pngPromise = (async () => {
      const result = await applyPastedJsonText(text, false);
      if (!result.ok) throw new Error(result.message || "paste failed");
      if (!pastedPayloadHasSetView(data)) fitViewToContent();
      return svgDocumentToPngBlob();
    })();
    pngPromise.catch((err) => {
      statusHint.textContent = err && err.message ? err.message : String(err);
    });
    const clipboard = navigator.clipboard;
    const canWrite = !!(
      clipboard &&
      typeof clipboard.write === "function" &&
      typeof ClipboardItem !== "undefined"
    );
    if (!canWrite) {
      pngPromise.then(() => showPastePngRetry()).catch(() => {});
      return;
    }
    try {
      clipboard
        .write([new ClipboardItem({ "image/png": pngPromise })])
        .then(() => flashPastePngOk())
        .catch(() => {
          pngPromise.then(() => showPastePngRetry()).catch(() => {});
        });
    } catch (err) {
      console.error(err);
      pngPromise.then(() => showPastePngRetry()).catch(() => {});
    }
  }

  /**
   * Read JSON/ops, replace the canvas, then write a white-bg PNG.
   * clipboard.write runs in this turn; the PNG blob is a Promise so a slow
   * readText does not drop the user gesture. Invalid clipboard opens the
   * paste dialog with Apply & Copy PNG. A rejected write leaves the button
   * ready for one more click.
   */
  function pasteJsonAndCopyPng() {
    if (pastePngRetry) {
      pastePngRetry = false;
      syncPastePngButton();
      copyPngNotify = {
        downloadOnFail: false,
        onOk: () => flashPastePngOk(),
        onFail: () => showPastePngRetry(),
      };
      copyWhiteBgPngToClipboard();
      return;
    }
    const clipboard = navigator.clipboard;
    const canRead = !!(clipboard && typeof clipboard.readText === "function");
    const canWrite = !!(
      clipboard &&
      typeof clipboard.write === "function" &&
      typeof ClipboardItem !== "undefined"
    );
    if (!canRead) {
      openPasteJsonDialog({ copyPng: true, directOnPaste: true });
      return;
    }
    let outcome = "pending";
    let rawText = "";
    let readDenied = false;
    const textPromise = clipboard.readText().then((raw) => {
      rawText = String(raw || "");
      return rawText;
    }).catch((err) => {
      readDenied = true;
      outcome = "invalid";
      throw err;
    });
    const pngPromise = textPromise.then(async (raw) => {
      const text = stripJsonFences(raw);
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        outcome = "invalid";
        throw err;
      }
      const result = await applyPastedJsonText(text, false);
      if (!result.ok) {
        outcome = "invalid";
        throw new Error(result.message || "paste failed");
      }
      if (!pastedPayloadHasSetView(data)) fitViewToContent();
      outcome = "applied";
      return svgDocumentToPngBlob();
    });
    pngPromise.catch(() => {});
    const openFallback = () => {
      if (outcome === "applied") {
        showPastePngRetry();
        return;
      }
      openPasteJsonDialog({ copyPng: true, text: rawText, directOnPaste: readDenied });
    };
    if (!canWrite) {
      pngPromise.then(() => showPastePngRetry()).catch(() => openFallback());
      return;
    }
    try {
      clipboard
        .write([new ClipboardItem({ "image/png": pngPromise })])
        .then(() => flashPastePngOk())
        .catch(() => {
          pngPromise.then(() => showPastePngRetry()).catch(() => openFallback());
        });
    } catch (err) {
      console.error(err);
      pngPromise.then(() => showPastePngRetry()).catch(() => openFallback());
    }
  }


  // ——— v13.5.49 editor UI: calls existing ops, no second geometry engine ———
  const POLY_PRESETS = {
    tetra: {
      vertices: { A: [0, 0, 0], B: [2, 0, 0], C: [1, 0, 2], V: [0, 2, 0] },
      faces: [
        ["A", "B", "C"],
        ["A", "B", "V"],
        ["B", "C", "V"],
        ["C", "A", "V"],
      ],
    },
    cube: {
      vertices: {
        A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0],
        E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1],
      },
      faces: [
        ["A", "B", "C", "D"],
        ["H", "G", "F", "E"],
        ["A", "B", "F", "E"],
        ["B", "C", "G", "F"],
        ["C", "D", "H", "G"],
        ["D", "A", "E", "H"],
      ],
    },
  };

  function syncDrawRoleUI() {
    document.querySelectorAll("#drawRoleCapsule [data-draw-role]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.drawRole === drawRole);
    });
  }

  function setDrawRole(role) {
    drawRole = role === "solution" ? "solution" : "question";
    if (drawRole === "solution") ensureSolutionVisible();
    syncDrawRoleUI();
    updateStatus();
  }

  function selectionRecords() {
    const table = {
      point: points,
      segment: segments,
      circle: circles,
      ellipse: ellipses,
      sector: sectors,
      fill: fills,
      label: labels,
      text: texts,
      rightAngle: rightAngles,
      angleArc: angleArcs,
      lengthLabel: lengthLabels,
      parallelMark: parallelMarks,
      equalMark: equalMarks,
      midTick: midTicks,
      boxWhisker: boxWhiskers,
      barChart: barCharts,
    };
    const out = [];
    for (const sel of selection) {
      if (!sel) continue;
      if (sel.type === "coordPlot") {
        const plot = coordPlots.find((p) => p.id === sel.id);
        if (!plot) continue;
        if (sel.curveId) {
          const curve = (plot.curves || []).find((c) => c.id === sel.curveId);
          if (curve) out.push(curve);
        } else out.push(plot);
        continue;
      }
      const arr = table[sel.type];
      if (!arr) continue;
      const el = arr.find((x) => x.id === sel.id);
      if (el) out.push(el);
    }
    return out;
  }

  function setSelectionRole(role) {
    const els = selectionRecords();
    if (!els.length) {
      statusHint.textContent = uiLang === "en" ? "Nothing selected" : "沒有選取";
      return;
    }
    const next = role === "solution" ? "solution" : "question";
    commitLiveHistory();
    for (const el of els) el.role = next;
    if (next === "solution") ensureSolutionVisible();
    commitLiveHistory();
    updateStatus();
    draw();
  }

  function toggleSelectionRole() {
    const els = selectionRecords();
    if (!els.length) return;
    setSelectionRole(els.every((el) => el.role === "solution") ? "question" : "solution");
  }

  async function setSelectionAutoOffset() {
    const ids = selection.filter((s) => s.type === "label").map((s) => s.id);
    if (!ids.length) {
      statusHint.textContent = uiLang === "en" ? "Select a label" : "請選取標籤";
      return;
    }
    let mod;
    try {
      mod = await loadDiagramModule();
    } catch (err) {
      statusHint.textContent = t("paste_json_err_import");
      return;
    }
    const base = buildDocSnapshotForOps();
    let n = 0;
    for (const lab of base.labels || []) {
      if (ids.indexOf(lab.id) >= 0) {
        lab.autoOffset = true;
        n++;
      }
    }
    if (!n) return;
    try {
      const doc = mod.applyOps(base, []);
      const v = mod.validateDiagram(doc);
      if (!v.ok) {
        statusHint.textContent = (v.errors || []).slice(0, 4).join(" · ");
        return;
      }
      applyProjectData(doc, { name: currentDocName, keepDirty: true });
      statusHint.textContent = uiLang === "en" ? "Label auto-offset" : "標籤已自動偏移";
    } catch (err) {
      statusHint.textContent = err && err.message ? err.message : String(err);
    }
  }

  function pointHitForConstruct(world) {
    return snapWorld(world.x, world.y) || nearestPointHit(world.x, world.y);
  }

  function centerOp(a, b, c) {
    if (centerKind === "incircle") {
      const op = { op: "addIncircle", a, b, c };
      const touch = document.getElementById("centerMarkTouch");
      if (touch && touch.checked) op.markTouchPoints = true;
      return op;
    }
    if (centerKind === "circumcircle") return { op: "addCircumcircle", a, b, c };
    return { op: "addTriangleCenter", kind: centerKind, a, b, c, drawCircle: false };
  }

  function handleCenterClick(world) {
    const sn = pointHitForConstruct(world);
    if (!sn) {
      statusHint.textContent = uiLang === "en" ? "Click a vertex" : "請點頂點";
      return;
    }
    if (!draft || draft.kind !== "center") {
      draft = { kind: "center", ids: [sn.id] };
      statusHint.textContent = uiLang === "en" ? "Click the second vertex" : "再點第二頂點";
      draw();
      return;
    }
    if (draft.ids.indexOf(sn.id) >= 0) return;
    draft.ids.push(sn.id);
    if (draft.ids.length < 3) {
      statusHint.textContent = uiLang === "en" ? "Click the third vertex" : "再點第三頂點";
      draw();
      return;
    }
    const ids = draft.ids.slice();
    draft = null;
    runEditorOps([centerOp(ids[0], ids[1], ids[2])]).then((res) => {
      if (res) statusHint.textContent = uiLang === "en" ? "Centre placed" : "已放置三角形心";
    });
  }

  function bearingOp(at, to) {
    const textEl = document.getElementById("bearingText");
    const cross = document.getElementById("bearingShowCross");
    const op = {
      op: "addBearing",
      at,
      text: textEl ? String(textEl.value || "") : "",
      mode: bearingMode === "cw" ? "cw" : "acute",
      from: bearingFrom,
    };
    if (to) op.to = to;
    if (cross && cross.checked) op.showCross = true;
    return op;
  }

  function handleBearingClick(world) {
    const sn = pointHitForConstruct(world);
    if (!sn) {
      statusHint.textContent = uiLang === "en" ? "Click a point" : "請點一點";
      return;
    }
    if (!draft || draft.kind !== "bearing") {
      draft = { kind: "bearing", at: sn.id };
      statusHint.textContent =
        uiLang === "en" ? "Click the direction, or Enter for north only" : "再點方向；Enter 或雙擊只畫北箭";
      draw();
      return;
    }
    if (sn.id === draft.at) return;
    const at = draft.at;
    const to = sn.id;
    draft = null;
    runEditorOps([bearingOp(at, to)]).then((res) => {
      if (res) statusHint.textContent = uiLang === "en" ? "Bearing placed" : "已放置方位角";
    });
  }

  function commitBearingNorthOnly() {
    if (tool !== "bearing" || !draft || draft.kind !== "bearing" || !draft.at) return false;
    const at = draft.at;
    draft = null;
    runEditorOps([bearingOp(at, null)]).then((res) => {
      if (res) statusHint.textContent = uiLang === "en" ? "North arrow" : "已畫北箭";
    });
    return true;
  }

  function readNumInput(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    const n = Number(String(el.value || "").trim());
    return Number.isFinite(n) ? n : null;
  }

  function parsePair(text) {
    const parts = String(text || "")
      .split(/[, ]+/)
      .map((x) => Number(x))
      .filter((n) => Number.isFinite(n));
    if (parts.length < 2) return null;
    return [parts[0], parts[1]];
  }

  function solidExtrasActive() {
    const h = readNumInput("solidH");
    const water = readNumInput("solidWater");
    const apex = parsePair(document.getElementById("solidApex") && document.getElementById("solidApex").value);
    const base = document.getElementById("solidBaseCenter");
    const dh = document.getElementById("solidDrawHeight");
    return !!(
      (h != null && h > 0) ||
      (water != null && water > 0 && water < 1) ||
      apex ||
      (base && base.checked) ||
      (dh && dh.checked) ||
      solidRightEdge
    );
  }

  function rightEdgeOffset(mode, scale) {
    const spec = BUILTIN_TEMPLATES[mode];
    if (!spec || (mode !== "pyramid" && mode !== "cone")) return null;
    const v = (spec.pts || []).find((r) => r[2] === "V");
    const bases = (spec.pts || []).filter((r) => r[2] !== "V");
    if (!v || !bases.length) return null;
    const right = bases.reduce((a, b) => (a[0] >= b[0] ? a : b));
    return [(right[0] - v[0]) * GRID_SIZE * scale, 0];
  }

  function commitSolidViaOps(geom, mode) {
    const op = { op: "addShape", kind: mode, x: geom.originX, y: geom.originY, w: geom.worldW };
    const h = readNumInput("solidH");
    if (h != null && h > 0) op.h = h;
    if (document.getElementById("solidBaseCenter") && document.getElementById("solidBaseCenter").checked) {
      op.includeBaseCenter = true;
    }
    if (document.getElementById("solidDrawHeight") && document.getElementById("solidDrawHeight").checked) {
      op.drawHeight = true;
    }
    const water = readNumInput("solidWater");
    if ((mode === "cylinder" || mode === "cone") && water != null && water > 0 && water < 1) {
      op.waterLevel = water;
    }
    if ((mode === "pyramid" || mode === "cone") && solidRightEdge) {
      const off = rightEdgeOffset(mode, geom.scale);
      if (off) op.apexOffset = off;
    } else if (mode === "pyramid" || mode === "cone") {
      const apex = parsePair(document.getElementById("solidApex") && document.getElementById("solidApex").value);
      if (apex) op.apexOffset = apex;
    }
    runEditorOps([op]).then((res) => {
      if (res) statusHint.textContent = uiLang === "en" ? "Solid inserted" : "已插入立體";
    });
  }

  function syncSolidRows() {
    const water = document.getElementById("solidWaterRow");
    const apex = document.getElementById("solidApexRow");
    const edge = document.getElementById("btnSolidRightEdge");
    const coneLike = shapeMode === "cylinder" || shapeMode === "cone";
    const apexLike = shapeMode === "pyramid" || shapeMode === "cone";
    if (water) water.hidden = !coneLike;
    if (apex) apex.hidden = !apexLike;
    if (edge) {
      edge.hidden = shapeMode !== "pyramid";
      edge.classList.toggle("active", solidRightEdge);
    }
  }

  function insertPolyhedron(preset) {
    const raw = (document.getElementById("polyAdvanced") && document.getElementById("polyAdvanced").value || "").trim();
    let vertices;
    let faces;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        vertices = parsed.vertices;
        faces = parsed.faces;
      } catch (err) {
        statusHint.textContent = err && err.message ? err.message : String(err);
        return;
      }
    } else {
      const spec = POLY_PRESETS[preset] || POLY_PRESETS.tetra;
      vertices = spec.vertices;
      faces = spec.faces;
    }
    if (!vertices || !faces) {
      statusHint.textContent = uiLang === "en" ? "Need vertices and faces" : "需要 vertices 與 faces";
      return;
    }
    const c = viewCenterWorld();
    const op = {
      op: "add3DPolyhedron",
      origin: [c.x, c.y],
      scale: 36,
      vertices,
      faces,
    };
    const yaw = readNumInput("polyYaw");
    const pitch = readNumInput("polyPitch");
    if (yaw != null) op.yawDeg = yaw;
    if (pitch != null) op.pitchDeg = pitch;
    runEditorOps([op]).then((res) => {
      if (res) statusHint.textContent = uiLang === "en" ? "Polyhedron inserted" : "已插入多面體";
    });
  }

  function parseTickSpec(text) {
    const s = String(text || "").trim();
    if (!s) return null;
    const ticks = [];
    for (const part of s.split(",")) {
      const bit = part.trim();
      if (!bit) continue;
      const m = bit.match(/^(-?\d+(?:\.\d+)?)\s*:\s*(.+)$/);
      if (m) ticks.push({ pos: Number(m[1]), label: m[2].trim() });
      else {
        const n = Number(bit);
        if (!Number.isFinite(n)) return { error: bit };
        ticks.push(n);
      }
    }
    return ticks.length ? { ticks } : null;
  }

  function formatTickSpec(ticks) {
    if (!Array.isArray(ticks) || !ticks.length) return "";
    return ticks
      .map((t) => {
        if (t != null && typeof t === "object") {
          const pos = t.pos != null ? t.pos : t.x != null ? t.x : t.y;
          return t.label ? String(pos) + ":" + t.label : String(pos);
        }
        return String(t);
      })
      .join(", ");
  }

  function readDomain(text) {
    const s = String(text || "").trim();
    if (!s) return undefined;
    const parts = s.split(/[, ]+/).map(Number);
    if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return { error: true };
    return [parts[0], parts[1]];
  }

  function fillCurveActionSelects() {
    const c1 = document.getElementById("coordCurve1");
    const c2 = document.getElementById("coordCurve2");
    const card = document.getElementById("coordCurveActionCard");
    if (!c1 || !c2) return;
    const curves = coordDialogCurves || [];
    if (card) card.hidden = curves.length < 1;
    const curveOpts = curves
      .map((c, i) => `<option value="${c.id}">${i + 1}. ${c.type}</option>`)
      .join("");
    c1.innerHTML = curveOpts || `<option value="">—</option>`;
    c2.innerHTML = curveOpts + `<option value="xAxis">x</option><option value="yAxis">y</option>`;
    if (curves.length === 1) c2.value = "xAxis";
    else if (curves[1]) c2.value = curves[1].id;
  }

  async function applyCoordSideOp(build) {
    if (!applyCoordDialog()) return;
    const plotId = pendingCoordEditId;
    const op = build(plotId);
    if (!op) return;
    const res = await runEditorOps([op]);
    if (res) statusHint.textContent = uiLang === "en" ? "Applied" : "已套用";
  }

  function parsePieSlices(text, useValue) {
    const lines = String(text || "")
      .split(/\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const slices = [];
    for (const line of lines) {
      const parts = line.split("|").map((s) => s.trim());
      const raw = (parts[0] || "").replace(/°$/, "");
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error(parts[0] || line);
      const slice = useValue ? { value: n } : { angle: n };
      if (parts[1]) slice.label = parts[1];
      if (parts[2]) slice.angleText = parts[2];
      const flags = (parts.slice(3).join(" ") || "").toLowerCase();
      if (/right|直角/.test(flags)) slice.rightAngle = true;
      if (/hatch|斜/.test(flags)) slice.pattern = "hatch";
      slices.push(slice);
    }
    if (slices.length < 2) throw new Error("need at least 2 slices");
    return slices;
  }

  function parseBarHeights(text) {
    const parts = String(text || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const values = [];
    const topLabels = [];
    for (const part of parts) {
      const bits = part.split(":").map((s) => s.trim());
      if (bits.length === 1) {
        const n = Number(bits[0]);
        if (!Number.isFinite(n)) return null;
        values.push(n);
        topLabels.push("");
      } else {
        const a = Number(bits[0]);
        const b = Number(bits[1]);
        if (Number.isFinite(a) && !Number.isFinite(b)) {
          values.push(a);
          topLabels.push(bits[1]);
        } else if (!Number.isFinite(a) && Number.isFinite(b)) {
          values.push(b);
          topLabels.push(bits[0]);
        } else return null;
      }
    }
    return { values, topLabels };
  }

  async function insertChart(tab) {
    const c = viewCenterWorld();
    try {
      if (tab === "pie") {
        const useValue = !!(document.getElementById("pieUseValue") && document.getElementById("pieUseValue").checked);
        const slices = parsePieSlices(document.getElementById("pieSlices").value, useValue);
        const r = readNumInput("pieRadius");
        const start = readNumInput("pieStart");
        const op = {
          op: "addPieChart",
          x: c.x,
          y: c.y,
          r: r != null && r > 0 ? r : 95,
          startDeg: start != null ? start : -90,
          slices,
        };
        const res = await runEditorOps([op]);
        if (res) statusHint.textContent = uiLang === "en" ? "Pie inserted" : "已插入圓餅";
        return !!res;
      }
      if (tab === "box") {
        const five = String(document.getElementById("boxFive").value || "")
          .split(/[, ]+/)
          .map(Number)
          .filter((n) => Number.isFinite(n));
        if (five.length !== 5) throw new Error(uiLang === "en" ? "Need five numbers" : "需要五個數");
        const [min, q1, median, q3, max] = five;
        if (!(min <= q1 && q1 <= median && median <= q3 && q3 <= max)) {
          throw new Error("min≤q1≤median≤q3≤max");
        }
        const tickBits = String(document.getElementById("boxTicks").value || "")
          .split(/[, ]+/)
          .map(Number)
          .filter((n) => Number.isFinite(n));
        const from = tickBits.length ? tickBits[0] : min;
        const to = tickBits.length > 1 ? tickBits[1] : max;
        const step = tickBits.length > 2 && tickBits[2] > 0 ? tickBits[2] : Math.max((to - from) / 4, 1e-6);
        if (!(to > from) || !(step > 0)) throw new Error(uiLang === "en" ? "Bad tick range" : "刻度範圍不對");
        const world0 = c.x - 120;
        const world1 = c.x + 120;
        const map = (v) => world0 + ((v - from) / (to - from)) * (world1 - world0);
        const ticks = [];
        for (let t = from; t <= to + step * 1e-6; t += step) {
          const rounded = Math.abs(t - Math.round(t)) < 1e-6 ? Math.round(t) : Math.round(t * 1000) / 1000;
          ticks.push({ pos: map(t), label: String(rounded) });
          if (ticks.length > 40) break;
        }
        const op = {
          op: "addBoxWhisker",
          y: c.y,
          min: map(min),
          q1: map(q1),
          median: map(median),
          q3: map(q3),
          max: map(max),
          ticks,
        };
        const axis = (document.getElementById("boxAxisLabel").value || "").trim();
        if (axis) op.axisLabel = axis;
        const res = await runEditorOps([op]);
        if (res) statusHint.textContent = uiLang === "en" ? "Box plot inserted" : "已插入盒鬚圖";
        return !!res;
      }
      if (tab === "ogive" || tab === "hist" || tab === "dots") {
        const origin = { x: c.x - 140, y: c.y + 80 };
        let op;
        if (tab === "ogive") {
          const boundaries = String(document.getElementById("ogiveBounds").value || "")
            .split(/[, ]+/)
            .map(Number)
            .filter((n) => Number.isFinite(n));
          const values = String(document.getElementById("ogiveValues").value || "")
            .split(/[, ]+/)
            .map(Number)
            .filter((n) => Number.isFinite(n));
          op = {
            op: "addCumulativeFrequency",
            x: origin.x,
            y: origin.y,
            boundaries,
            values,
            smooth: !!(document.getElementById("ogiveSmooth") && document.getElementById("ogiveSmooth").checked),
          };
        } else if (tab === "hist") {
          const boundaries = String(document.getElementById("histBounds").value || "")
            .split(/[, ]+/)
            .map(Number)
            .filter((n) => Number.isFinite(n));
          const values = String(document.getElementById("histValues").value || "")
            .split(/[, ]+/)
            .map(Number)
            .filter((n) => Number.isFinite(n));
          op = {
            op: "addHistogram",
            x: origin.x,
            y: origin.y,
            boundaries,
            values,
            showFrequencyPolygon: !!(
              document.getElementById("histPolygon") && document.getElementById("histPolygon").checked
            ),
          };
        } else {
          const patterns = String(document.getElementById("dotsPatterns").value || "")
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
              const named = /^(triangular|square|hexagonal)\s*:\s*(\d+)$/i.exec(line);
              if (named) return { kind: named[1].toLowerCase(), count: Number(named[2]) };
              const rows = line.split(/[, ]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0);
              return { rows, align: "center" };
            });
          op = { op: "addDotPattern", x: origin.x, y: origin.y, patterns };
        }
        const res = await runEditorOps([op]);
        if (res) {
          statusHint.textContent =
            tab === "ogive"
              ? uiLang === "en" ? "Cumulative frequency inserted" : "已插入累積頻數"
              : tab === "hist"
                ? uiLang === "en" ? "Histogram inserted" : "已插入直方圖"
                : uiLang === "en" ? "Dot pattern inserted" : "已插入點陣";
        }
        return !!res;
      }
      const cats = String(document.getElementById("barCats").value || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const parsed = parseBarHeights(document.getElementById("barHeights").value);
      if (!parsed || parsed.values.length !== cats.length) {
        throw new Error(uiLang === "en" ? "Heights must match categories" : "高度數目要與類別相同");
      }
      const mod = await loadDiagramModule();
      const chart = {
        id: "preview",
        x: c.x - 140,
        y: c.y + 80,
        plotW: 280,
        plotH: 160,
        categories: cats,
        values: parsed.values,
        yMin: 0,
        barPattern: barPattern === "solid" ? "solid" : "hatch",
        xLabel: (document.getElementById("barXLabel").value || "").trim(),
        yLabel: (document.getElementById("barYLabel").value || "").trim(),
      };
      const norm = mod.normalizeBarChart(chart);
      const parts = mod.barChartParts(norm);
      const op = { op: "addBarChart" };
      for (const key of ["x", "y", "plotW", "plotH", "categories", "values", "yMin", "barPattern", "xLabel", "yLabel"]) {
        op[key] = chart[key];
      }
      const ops = [op];
      parsed.topLabels.forEach((lab, i) => {
        if (!lab || !parts.bars[i]) return;
        const bar = parts.bars[i];
        ops.push({
          op: "addText",
          x: bar.x + bar.w / 2,
          y: bar.y - 14,
          text: lab,
          align: "center",
        });
      });
      const res = await runEditorOps(ops);
      if (res) statusHint.textContent = uiLang === "en" ? "Bar chart inserted" : "已插入棒形圖";
      return !!res;
    } catch (err) {
      statusHint.textContent = err && err.message ? err.message : String(err);
      return false;
    }
  }

  function setRightAngleDrawMode(mode) {
    rightAngleDrawMode = mode === "3d" ? "3d" : "2d";
    document.querySelectorAll("[data-ra-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.raMode === rightAngleDrawMode);
    });
    const ras = selection
      .filter((s) => s.type === "rightAngle")
      .map((s) => rightAngles.find((r) => r.id === s.id))
      .filter(Boolean);
    if (!ras.length) {
      updateStatus();
      return;
    }
    commitLiveHistory();
    for (const ra of ras) {
      if (rightAngleDrawMode === "3d") ra.mode = "3d";
      else delete ra.mode;
    }
    commitLiveHistory();
    draw();
  }

  function syncParityFloats() {
    const centerFloat = document.getElementById("centerFloat");
    const bearingFloat = document.getElementById("bearingFloat");
    const roleFloat = document.getElementById("roleFloat");
    const solidFloat = document.getElementById("solidOptsFloat");
    const raBar = document.getElementById("rightAngleModeBar");
    if (centerFloat) centerFloat.hidden = tool !== "center";
    if (bearingFloat) bearingFloat.hidden = tool !== "bearing";
    if (roleFloat) roleFloat.hidden = !(tool === "select" && selection.length > 0);
    if (solidFloat) {
      const show = tool === "shape" && isSolidShapeMode(shapeMode);
      solidFloat.hidden = !show;
      if (show) syncSolidRows();
    }
    if (raBar) {
      raBar.hidden = !(tool === "rightAngle" || selection.some((s) => s.type === "rightAngle"));
    }
  }

  function wireParityControls() {
    document.querySelectorAll("#drawRoleCapsule [data-draw-role]").forEach((btn) => {
      btn.addEventListener("click", () => setDrawRole(btn.dataset.drawRole));
    });
    const qBtn = document.getElementById("btnSelQuestion");
    const sBtn = document.getElementById("btnSelSolution");
    const autoBtn = document.getElementById("btnSelAutoOffset");
    if (qBtn) qBtn.addEventListener("click", () => setSelectionRole("question"));
    if (sBtn) sBtn.addEventListener("click", () => setSelectionRole("solution"));
    if (autoBtn) autoBtn.addEventListener("click", () => setSelectionAutoOffset());
    document.querySelectorAll("[data-center-kind]").forEach((btn) => {
      btn.addEventListener("click", () => {
        centerKind = btn.dataset.centerKind || "incircle";
        document.querySelectorAll("[data-center-kind]").forEach((b) => {
          b.classList.toggle("active", b.dataset.centerKind === centerKind);
        });
      });
    });
    document.querySelectorAll("[data-bearing-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        bearingMode = btn.dataset.bearingMode === "cw" ? "cw" : "acute";
        document.querySelectorAll("[data-bearing-mode]").forEach((b) => {
          b.classList.toggle("active", b.dataset.bearingMode === bearingMode);
        });
      });
    });
    document.querySelectorAll("[data-bearing-from]").forEach((btn) => {
      btn.addEventListener("click", () => {
        bearingFrom = btn.dataset.bearingFrom || "N";
        document.querySelectorAll("[data-bearing-from]").forEach((b) => {
          b.classList.toggle("active", b.dataset.bearingFrom === bearingFrom);
        });
      });
    });
    document.querySelectorAll("[data-ra-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setRightAngleDrawMode(btn.dataset.raMode));
    });
    const edgeBtn = document.getElementById("btnSolidRightEdge");
    if (edgeBtn) {
      edgeBtn.addEventListener("click", () => {
        solidRightEdge = !solidRightEdge;
        edgeBtn.classList.toggle("active", solidRightEdge);
      });
    }
    const tetraBtn = document.getElementById("btnPolyTetra");
    const cubeBtn = document.getElementById("btnPolyCube");
    if (tetraBtn) tetraBtn.addEventListener("click", () => insertPolyhedron("tetra"));
    if (cubeBtn) cubeBtn.addEventListener("click", () => insertPolyhedron("cube"));
    const chartsBtn = document.getElementById("btnChartsMenu");
    const chartsDlg = document.getElementById("chartsDialog");
    if (chartsBtn && chartsDlg) {
      chartsBtn.addEventListener("click", () => {
        if (typeof chartsDlg.showModal === "function") chartsDlg.showModal();
      });
    }
    let chartTab = "pie";
    document.querySelectorAll("[data-chart-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chartTab = btn.dataset.chartTab || "pie";
        document.querySelectorAll("[data-chart-tab]").forEach((b) => {
          b.classList.toggle("active", b.dataset.chartTab === chartTab);
        });
        document.querySelectorAll("[data-chart-pane]").forEach((pane) => {
          pane.hidden = pane.dataset.chartPane !== chartTab;
        });
      });
    });
    document.querySelectorAll("[data-bar-pattern]").forEach((btn) => {
      btn.addEventListener("click", () => {
        barPattern = btn.dataset.barPattern === "solid" ? "solid" : "hatch";
        document.querySelectorAll("[data-bar-pattern]").forEach((b) => {
          b.classList.toggle("active", b.dataset.barPattern === barPattern);
        });
      });
    });
    const chartsInsert = document.getElementById("chartsInsert");
    const chartsClose = document.getElementById("chartsClose");
    if (chartsInsert) {
      chartsInsert.addEventListener("click", () => {
        insertChart(chartTab).then((ok) => {
          if (ok && chartsDlg && chartsDlg.open) chartsDlg.close();
        });
      });
    }
    if (chartsClose && chartsDlg) chartsClose.addEventListener("click", () => chartsDlg.close());
    const chartsForm = document.getElementById("chartsForm");
    if (chartsForm) {
      chartsForm.addEventListener("submit", (e) => {
        e.preventDefault();
      });
    }
    const regionBtn = document.getElementById("coordApplyRegion");
    if (regionBtn) {
      regionBtn.addEventListener("click", () => {
        const lines = String(document.getElementById("coordInequalities").value || "")
          .split(/\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (!lines.length) {
          statusHint.textContent = uiLang === "en" ? "Add an inequality" : "請輸入不等式";
          return;
        }
        applyCoordSideOp((plotId) => {
          const op = {
            op: "addFeasibleRegion",
            plotId,
            inequalities: lines,
            label: (document.getElementById("coordRegionLabel").value || "").trim(),
            pattern: document.getElementById("coordRegionHatch").checked ? "hatch" : "solid",
          };
          if (document.getElementById("coordDrawBoundaries").checked) op.drawBoundaries = true;
          if (!op.label) delete op.label;
          return op;
        });
      });
    }
    const mathBtn = document.getElementById("coordAddMathPoint");
    if (mathBtn) {
      mathBtn.addEventListener("click", () => {
        const m = String(document.getElementById("coordMathUV").value || "").match(
          /(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/
        );
        if (!m) {
          statusHint.textContent = uiLang === "en" ? "Use (u, v)" : "請用 u, v";
          return;
        }
        applyCoordSideOp((plotId) => ({
          op: "addPlotPoint",
          plotId,
          u: Number(m[1]),
          v: Number(m[2]),
          projectX: !!document.getElementById("coordProjectX").checked,
          projectY: !!document.getElementById("coordProjectY").checked,
        }));
      });
    }
    function curveAction(kind) {
      const curves = coordDialogCurves || [];
      if (!curves.length) {
        statusHint.textContent = uiLang === "en" ? "Add a curve first" : "請先加一條曲線";
        return;
      }
      const domain = readDomain(document.getElementById("coordCurveDomain").value);
      if (domain && domain.error) {
        statusHint.textContent = uiLang === "en" ? "Domain is a,b" : "區間請用 a,b";
        return;
      }
      const c1 = document.getElementById("coordCurve1").value || curves[0].id;
      const c2 = document.getElementById("coordCurve2").value || "xAxis";
      applyCoordSideOp((plotId) => {
        const op = {
          op: kind === "area" ? "addAreaBetweenCurves" : "addCurveIntersection",
          plotId,
          curve1: c1,
          curve2: c2,
        };
        if (domain) op.domain = domain;
        return op;
      });
    }
    const ixBtn = document.getElementById("coordBtnIntersect");
    const areaBtn = document.getElementById("coordBtnArea");
    if (ixBtn) ixBtn.addEventListener("click", () => curveAction("intersect"));
    if (areaBtn) areaBtn.addEventListener("click", () => curveAction("area"));
    syncDrawRoleUI();
  }

  wireParityControls();

  // ——— Templates ———
  function viewCenterWorld() {
    return screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2);
  }

  /** Always snap to lattice vertices (ignores grid on/off). */
  function latticeSnap(wx, wy) {
    const s = GRID_SIZE;
    return { x: Math.round(wx / s) * s, y: Math.round(wy / s) * s };
  }

  /** Insert origin: view center; when grid on, snapped to a lattice vertex. */
  function templateAnchor() {
    const c = viewCenterWorld();
    return gridSnap ? latticeSnap(c.x, c.y) : c;
  }

  /**
   * World position for a template point.
   * Built-ins pass cell offsets (ci,cj); custom pass world deltas (rx,ry).
   * When grid on → final coords snapped to lattice; when off → free placement.
   */
  function templateWorldPos(dx, dy, fromCells) {
    const o = templateAnchor();
    let x = o.x + (fromCells ? dx * GRID_SIZE : dx);
    let y = o.y + (fromCells ? dy * GRID_SIZE : dy);
    if (gridSnap) {
      const g = latticeSnap(x, y);
      x = g.x;
      y = g.y;
    }
    return { x, y };
  }

  function finishTemplateInsert(before, letterAfter) {
    if (letterAfter) nextLetter = letterAfter;
    history[histIndex] = snapshot();
    selectCreatedSince(before);
    setTool("select");
    draw();
  }

  /**
   * Insert a built-in template.
   * pts use integer CELL offsets: [ci, cj, label?, ox?, oy?, marker?]
   * (world = anchor + ci/cj × GRID_SIZE). Grid ON → all vertices on lattice.
   */
  function insertBuiltinTemplate(spec) {
    pushHistory();
    const before = snapshotIdSets();
    const pts = (spec.pts || []).map((row) => {
      const [ci, cj, lab, ox, oy, marker] = row;
      const pos = templateWorldPos(ci, cj, true);
      const p = addPoint(pos.x, pos.y, true, marker, true);
      if (lab) addLabel(p.id, lab, ox != null ? ox : 0, oy != null ? oy : -14, labelFontSize, true);
      return p;
    });
    for (const row of spec.segs || []) {
      const [i, j, st] = row;
      if (!pts[i] || !pts[j]) continue;
      addSegment(pts[i].id, pts[j].id, st || "solid", true);
    }
    for (const row of spec.circles || []) {
      const [ci, ti, st] = row;
      if (!pts[ci] || !pts[ti]) continue;
      circles.push({
        id: uid(),
        centerId: pts[ci].id,
        throughId: pts[ti].id,
        style: st || "solid",
      });
    }
    // ellipses: [centerIdx, rxIdx, ryIdx, style?, backDashed?]
    for (const row of spec.ellipses || []) {
      const [ci, rxi, ryi, st, back] = row;
      if (!pts[ci] || !pts[rxi] || !pts[ryi]) continue;
      ellipses.push({
        id: uid(),
        centerId: pts[ci].id,
        rxId: pts[rxi].id,
        ryId: pts[ryi].id,
        style: st || "solid",
        backDashed: !!back,
      });
    }
    for (const row of spec.rightAngles || []) {
      const [v, a1, a2] = row;
      if (!pts[v] || !pts[a1] || !pts[a2]) continue;
      rightAngles.push({
        id: uid(),
        vertex: pts[v].id,
        arm1: pts[a1].id,
        arm2: pts[a2].id,
        size: rightAngleSize,
      });
    }
    finishTemplateInsert(before, spec.nextLetter || null);
  }


  /* @@TEMPLATE_CATALOG_BEGIN@@ */
  const TEMPLATE_CATALOG = [
    {
      "id": "rightTri",
      "group": "plane",
      "ui": false,
      "labelZh": "直角三角形",
      "labelEn": "Right triangle"
    },
    {
      "id": "isoTri",
      "group": "plane",
      "ui": false,
      "labelZh": "等腰三角形",
      "labelEn": "Isosceles triangle"
    },
    {
      "id": "genTri",
      "group": "plane",
      "ui": false,
      "labelZh": "一般三角形",
      "labelEn": "Scalene triangle"
    },
    {
      "id": "parallelogram",
      "group": "plane",
      "ui": false,
      "labelZh": "平行四邊形",
      "labelEn": "Parallelogram"
    },
    {
      "id": "trapezoid",
      "group": "plane",
      "ui": false,
      "labelZh": "梯形",
      "labelEn": "Trapezoid"
    },
    {
      "id": "pentagon",
      "group": "plane",
      "ui": false,
      "labelZh": "五邊形",
      "labelEn": "Pentagon"
    },
    {
      "id": "cube",
      "group": "solid",
      "ui": false,
      "labelZh": "立方體",
      "labelEn": "Cube"
    },
    {
      "id": "cuboid",
      "group": "solid",
      "ui": false,
      "labelZh": "長方體",
      "labelEn": "Cuboid"
    },
    {
      "id": "rectPrism",
      "group": "solid",
      "ui": false,
      "labelZh": "直方體",
      "labelEn": "Rectangular prism"
    },
    {
      "id": "frustum",
      "group": "solid",
      "ui": false,
      "labelZh": "棱台",
      "labelEn": "Frustum"
    },
    {
      "id": "tetra",
      "group": "solid",
      "ui": false,
      "labelZh": "四面體",
      "labelEn": "Tetrahedron"
    },
    {
      "id": "pyramid",
      "group": "solid",
      "ui": false,
      "labelZh": "角錐",
      "labelEn": "Pyramid"
    },
    {
      "id": "triPrism",
      "group": "solid",
      "ui": false,
      "labelZh": "三棱柱",
      "labelEn": "Triangular prism"
    },
    {
      "id": "cylinder",
      "group": "solid",
      "ui": false,
      "labelZh": "圓柱",
      "labelEn": "Cylinder"
    },
    {
      "id": "cone",
      "group": "solid",
      "ui": false,
      "labelZh": "圓錐",
      "labelEn": "Cone"
    }
  ];
  /* @@TEMPLATE_CATALOG_END@@ */

  /* @@BUILTIN_TEMPLATES_BEGIN@@ */
  /**
   * Built-in templates in GRID CELLS (integer). Edges are 2–5 cells so both
   * 方格 and 三角格 lattice vertices line up when grid is on.
   * Embedded from src/diagram/templates.mjs — do not edit by hand; run
   * `node tools/embed-templates.mjs`.
   */
  const BUILTIN_TEMPLATES = {
    "rightTri": {
      "nextLetter": "D",
      "pts": [
        [
          -4,
          3,
          "A",
          -14,
          10
        ],
        [
          4,
          3,
          "B",
          14,
          10
        ],
        [
          -4,
          -4,
          "C",
          -14,
          -14
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ]
      ],
      "rightAngles": [
        [
          0,
          1,
          2
        ]
      ]
    },
    "isoTri": {
      "nextLetter": "D",
      "pts": [
        [
          0,
          -4,
          "A",
          0,
          -18
        ],
        [
          -4,
          3,
          "B",
          -14,
          10
        ],
        [
          4,
          3,
          "C",
          14,
          10
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ]
      ]
    },
    "parallelogram": {
      "nextLetter": "E",
      "pts": [
        [
          -4,
          2,
          "A",
          -14,
          10
        ],
        [
          3,
          2,
          "B",
          14,
          10
        ],
        [
          5,
          -2,
          "C",
          14,
          -10
        ],
        [
          -2,
          -2,
          "D",
          -14,
          -10
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3
        ],
        [
          3,
          0
        ]
      ]
    },
    "trapezoid": {
      "nextLetter": "E",
      "pts": [
        [
          -5,
          3,
          "A",
          -14,
          10
        ],
        [
          5,
          3,
          "B",
          14,
          10
        ],
        [
          3,
          -2,
          "C",
          14,
          -10
        ],
        [
          -3,
          -2,
          "D",
          -14,
          -10
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3
        ],
        [
          3,
          0
        ]
      ]
    },
    "pentagon": {
      "nextLetter": "F",
      "pts": [
        [
          0,
          -4,
          "A",
          0,
          -18
        ],
        [
          4,
          -1,
          "B",
          14,
          -6
        ],
        [
          2,
          3,
          "C",
          12,
          10
        ],
        [
          -2,
          3,
          "D",
          -12,
          10
        ],
        [
          -4,
          -1,
          "E",
          -14,
          -6
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3
        ],
        [
          3,
          4
        ],
        [
          4,
          0
        ]
      ]
    },
    "genTri": {
      "nextLetter": "D",
      "pts": [
        [
          -5,
          3,
          "A",
          -14,
          10
        ],
        [
          4,
          2,
          "B",
          14,
          10
        ],
        [
          -1,
          -3,
          "C",
          0,
          -16
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ]
      ]
    },
    "rectPrism": {
      "nextLetter": "G",
      "pts": [
        [
          -4,
          2,
          "A",
          -14,
          10
        ],
        [
          2,
          3,
          "B",
          14,
          10
        ],
        [
          4,
          0,
          "C",
          16,
          0
        ],
        [
          -2,
          -1,
          "D",
          -16,
          -6
        ],
        [
          -4,
          -2,
          "E",
          -14,
          -12
        ],
        [
          2,
          -1,
          "F",
          14,
          -12
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3,
          "dashed"
        ],
        [
          3,
          0
        ],
        [
          0,
          4
        ],
        [
          1,
          5
        ],
        [
          4,
          5
        ],
        [
          2,
          5
        ],
        [
          3,
          4,
          "dashed"
        ]
      ]
    },
    "frustum": {
      "nextLetter": "I",
      "pts": [
        [
          -5,
          3,
          "A",
          -16,
          10
        ],
        [
          5,
          3,
          "B",
          16,
          10
        ],
        [
          3,
          -1,
          "C",
          14,
          -6
        ],
        [
          -3,
          -1,
          "D",
          -14,
          -6
        ],
        [
          -3,
          -3,
          "E",
          -14,
          -14
        ],
        [
          3,
          -3,
          "F",
          14,
          -14
        ],
        [
          2,
          -5,
          "G",
          12,
          -18
        ],
        [
          -2,
          -5,
          "H",
          -12,
          -18
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3,
          "dashed"
        ],
        [
          3,
          0
        ],
        [
          4,
          5
        ],
        [
          5,
          6
        ],
        [
          6,
          7,
          "dashed"
        ],
        [
          7,
          4
        ],
        [
          0,
          4
        ],
        [
          1,
          5
        ],
        [
          2,
          6
        ],
        [
          3,
          7,
          "dashed"
        ]
      ]
    },
    "tetra": {
      "nextLetter": "E",
      "pts": [
        [
          0,
          -4,
          "A",
          0,
          -18
        ],
        [
          -4,
          1,
          "B",
          -16,
          4
        ],
        [
          0,
          4,
          "C",
          0,
          18
        ],
        [
          4,
          1,
          "D",
          16,
          4
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          0,
          2
        ],
        [
          0,
          3
        ],
        [
          1,
          2
        ],
        [
          2,
          3
        ],
        [
          1,
          3,
          "dashed"
        ]
      ]
    },
    "pyramid": {
      "nextLetter": "E",
      "pts": [
        [
          -3,
          3,
          "A",
          -14,
          10
        ],
        [
          2,
          3,
          "B",
          14,
          10
        ],
        [
          4,
          0,
          "C",
          16,
          0
        ],
        [
          -1,
          0,
          "D",
          -16,
          -6
        ],
        [
          0,
          -4,
          "V",
          0,
          -18
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3,
          "dashed"
        ],
        [
          3,
          0
        ],
        [
          4,
          0
        ],
        [
          4,
          1
        ],
        [
          4,
          2
        ],
        [
          4,
          3,
          "dashed"
        ]
      ]
    },
    "triPrism": {
      "nextLetter": "G",
      "pts": [
        [
          -4,
          2,
          "A",
          -14,
          10
        ],
        [
          2,
          3,
          "B",
          14,
          10
        ],
        [
          -1,
          -1,
          "C",
          -10,
          -14
        ],
        [
          -2,
          0,
          "D",
          -16,
          -8
        ],
        [
          4,
          1,
          "E",
          16,
          0
        ],
        [
          1,
          -3,
          "F",
          10,
          -16
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ],
        [
          3,
          4
        ],
        [
          4,
          5
        ],
        [
          5,
          3,
          "dashed"
        ],
        [
          0,
          3
        ],
        [
          1,
          4
        ],
        [
          2,
          5,
          "dashed"
        ]
      ]
    },
    "cuboid": {
      "nextLetter": "I",
      "pts": [
        [
          -4,
          2,
          "A",
          -14,
          10
        ],
        [
          1,
          3,
          "B",
          14,
          10
        ],
        [
          4,
          1,
          "C",
          16,
          0
        ],
        [
          -1,
          0,
          "D",
          -16,
          -6
        ],
        [
          -4,
          -1,
          "E",
          -14,
          -10
        ],
        [
          1,
          0,
          "F",
          14,
          -10
        ],
        [
          4,
          -2,
          "G",
          16,
          -12
        ],
        [
          -1,
          -3,
          "H",
          -16,
          -14
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3,
          "dashed"
        ],
        [
          3,
          0
        ],
        [
          4,
          5
        ],
        [
          5,
          6
        ],
        [
          6,
          7,
          "dashed"
        ],
        [
          7,
          4
        ],
        [
          0,
          4
        ],
        [
          1,
          5
        ],
        [
          2,
          6
        ],
        [
          3,
          7,
          "dashed"
        ]
      ]
    },
    "cube": {
      "nextLetter": "I",
      "pts": [
        [
          -3,
          2,
          "A",
          -14,
          10
        ],
        [
          2,
          3,
          "B",
          14,
          10
        ],
        [
          4,
          0,
          "C",
          16,
          0
        ],
        [
          -1,
          -1,
          "D",
          -16,
          -6
        ],
        [
          -3,
          -2,
          "E",
          -14,
          -12
        ],
        [
          2,
          -1,
          "F",
          14,
          -12
        ],
        [
          4,
          -4,
          "G",
          16,
          -14
        ],
        [
          -1,
          -5,
          "H",
          -16,
          -16
        ]
      ],
      "segs": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3,
          "dashed"
        ],
        [
          3,
          0
        ],
        [
          4,
          5
        ],
        [
          5,
          6
        ],
        [
          6,
          7,
          "dashed"
        ],
        [
          7,
          4
        ],
        [
          0,
          4
        ],
        [
          1,
          5
        ],
        [
          2,
          6
        ],
        [
          3,
          7,
          "dashed"
        ]
      ]
    },
    "cylinder": {
      "nextLetter": "C",
      "pts": [
        [
          0,
          3,
          "O",
          12,
          6
        ],
        [
          4,
          3
        ],
        [
          0,
          4
        ],
        [
          -4,
          3
        ],
        [
          0,
          -3,
          "O′",
          12,
          -14
        ],
        [
          4,
          -3
        ],
        [
          0,
          -2
        ],
        [
          -4,
          -3
        ]
      ],
      "segs": [
        [
          1,
          5
        ],
        [
          3,
          7
        ],
        [
          0,
          4,
          "dotted"
        ]
      ],
      "ellipses": [
        [
          0,
          1,
          2,
          "solid",
          true
        ],
        [
          4,
          5,
          6,
          "solid",
          true
        ]
      ]
    },
    "cone": {
      "nextLetter": "C",
      "pts": [
        [
          0,
          3,
          "O",
          12,
          6
        ],
        [
          4,
          3
        ],
        [
          0,
          4
        ],
        [
          -4,
          3
        ],
        [
          0,
          -4,
          "V",
          0,
          -18
        ]
      ],
      "segs": [
        [
          4,
          1
        ],
        [
          4,
          3
        ],
        [
          4,
          0,
          "dotted"
        ]
      ],
      "ellipses": [
        [
          0,
          1,
          2,
          "solid",
          true
        ]
      ]
    }
  };
  /* @@BUILTIN_TEMPLATES_END@@ */

  function insertBuiltinById(id) {
    const spec = BUILTIN_TEMPLATES[id];
    if (!spec) {
      statusHint.textContent = "未知模板";
      return;
    }
    insertBuiltinTemplate(spec);
  }

  function loadCustomTemplates() {
    try {
      const raw = lsGet(LS_CUSTOM_TPL);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustomTemplates(list) {
    try {
      lsSet(LS_CUSTOM_TPL, JSON.stringify(list));
    } catch (err) {
      alert("無法儲存自訂模板：" + (err && err.message ? err.message : err));
    }
  }

  /** Build Templates ▾ combo list from shared TEMPLATE_CATALOG (ui:true). Empty = saved-only. */
  function refreshBuiltinTemplateMenu() {
    if (!builtinTplList || typeof TEMPLATE_CATALOG === "undefined") return;
    builtinTplList.innerHTML = "";
    let n = 0;
    for (const entry of TEMPLATE_CATALOG) {
      if (!entry || !entry.ui) continue;
      n += 1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.tpl = entry.id;
      btn.textContent = uiLang === "en" ? entry.labelEn : entry.labelZh;
      const tipBits = [
        entry.id,
        entry.preview || "",
        uiLang === "en" ? "insertTemplate" : "AI：insertTemplate",
      ].filter(Boolean);
      btn.title = tipBits.join(" · ");
      btn.addEventListener("click", () => {
        closeTemplateMenu();
        insertBuiltinById(entry.id);
      });
      builtinTplList.appendChild(btn);
    }
    const title = document.getElementById("builtinTplTitle");
    if (title) {
      if (n) title.removeAttribute("hidden");
      else title.setAttribute("hidden", "");
    }
  }

  function customTemplateDisplayName(tpl) {
    if (!tpl) return uiLang === "en" ? "Untitled" : "未命名";
    if (uiLang === "en") {
      return (tpl.nameEn || tpl.name || tpl.nameZh || "Untitled").trim() || "Untitled";
    }
    return (tpl.nameZh || tpl.name || tpl.nameEn || "未命名").trim() || "未命名";
  }

  function exportCustomTemplate(tpl) {
    if (!tpl) return;
    const payload = {
      kind: "simple-diagram-user-template",
      formatVersion: FORMAT_VERSION,
      exportedAt: Date.now(),
      template: tpl,
      note:
        "Browser-local saved template. Open in editor via insert, or apply geometry with a local tool. Node MCP does not read localStorage.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    const base = customTemplateDisplayName(tpl).replace(/[^\w\u4e00-\u9fff\-]+/g, "_") || "template";
    a.href = URL.createObjectURL(blob);
    a.download = base + ".template.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    statusHint.textContent =
      uiLang === "en" ? "Exported template JSON" : "已匯出模板 JSON";
  }

  function refreshCustomTemplateMenu() {
    if (!customTplList) return;
    const list = loadCustomTemplates();
    customTplList.innerHTML = "";
    if (customTplEmpty) customTplEmpty.hidden = list.length > 0;
    for (const tpl of list) {
      const label = customTemplateDisplayName(tpl);
      const card = document.createElement("div");
      card.className = "dse-thumb-card custom-tpl-card";
      card.dataset.customId = tpl.id || "";
      const preview = document.createElement("div");
      preview.className = "dse-thumb-preview";
      preview.appendChild(
        thumbImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(savedTemplateThumbSvg(tpl)), label)
      );
      const title = document.createElement("div");
      title.className = "dse-thumb-title";
      title.textContent = label;
      title.title = t("tip_insert_tpl").replace("{name}", label);
      const append = document.createElement("button");
      append.type = "button";
      append.className = "dse-thumb-append";
      append.textContent = "+";
      append.title = t("dse_append_tip");
      append.addEventListener("click", (e) => {
        e.stopPropagation();
        closeTemplateMenu();
        insertCustomTemplate(tpl);
      });
      card.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        closeTemplateMenu();
        insertCustomTemplate(tpl);
      });
      const tools = document.createElement("span");
      tools.className = "dse-thumb-tools";
      const ren = document.createElement("button");
      ren.type = "button";
      ren.className = "tpl-ren";
      ren.textContent = "✎";
      ren.title = t("tip_rename_tpl");
      ren.addEventListener("click", (e) => {
        e.stopPropagation();
        openRenameTemplateDialog(tpl.id);
      });
      const exp = document.createElement("button");
      exp.type = "button";
      exp.className = "tpl-export";
      exp.textContent = "↥";
      exp.title = t("tip_export_tpl");
      exp.addEventListener("click", (e) => {
        e.stopPropagation();
        exportCustomTemplate(tpl);
      });
      const del = document.createElement("button");
      del.type = "button";
      del.className = "tpl-del";
      del.textContent = "×";
      del.title = t("tip_del_tpl");
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        const nm = customTemplateDisplayName(tpl);
        if (!confirm((uiLang === "en" ? "Delete template “" : "刪除模板「") + nm + (uiLang === "en" ? "”?" : "」？"))) return;
        const next = loadCustomTemplates().filter((x) => x.id !== tpl.id);
        saveCustomTemplates(next);
        refreshCustomTemplateMenu();
      });
      tools.appendChild(ren);
      tools.appendChild(exp);
      tools.appendChild(del);
      card.appendChild(preview);
      card.appendChild(title);
      card.appendChild(append);
      card.appendChild(tools);
      customTplList.appendChild(card);
    }
  }

  let dsePane = "library";
  let dseYearFilter = "ALL";
  let dsePaperFilter = "ALL";
  const dseThumbSvgCache = new Map();
  const savedThumbSvgCache = new Map();

  function dseRowLabel(tpl) {
    if (diagramMod && typeof diagramMod.dseRowLabel === "function") return diagramMod.dseRowLabel(tpl);
    return [tpl.year, tpl.paper, tpl.q].filter((part) => part != null && String(part) !== "").join(" ");
  }

  function syncDseChrome() {
    const onLib = dsePane !== "saved";
    const lib = document.getElementById("dseTabLibrary");
    const saved = document.getElementById("dseTabSaved");
    const libPane = document.getElementById("dseLibraryPane");
    const savedPane = document.getElementById("dseSavedPane");
    if (lib) {
      lib.classList.toggle("active", onLib);
      lib.setAttribute("aria-selected", onLib ? "true" : "false");
    }
    if (saved) {
      saved.classList.toggle("active", !onLib);
      saved.setAttribute("aria-selected", !onLib ? "true" : "false");
    }
    if (libPane) libPane.hidden = !onLib;
    if (savedPane) savedPane.hidden = onLib;
    document.querySelectorAll("[data-dse-year]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.dseYear === dseYearFilter);
    });
    document.querySelectorAll("[data-dse-paper]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.dsePaper === dsePaperFilter);
    });
  }

  function setDsePane(pane) {
    dsePane = pane === "saved" ? "saved" : "library";
    syncDseChrome();
    if (dsePane === "saved") {
      refreshBuiltinTemplateMenu();
      refreshCustomTemplateMenu();
    } else {
      renderDseResults();
    }
  }

  function renderTemplateThumbnailSvg(ops) {
    if (!diagramMod || typeof diagramMod.renderTemplateThumbnailSvg !== "function") return "";
    return diagramMod.renderTemplateThumbnailSvg(ops);
  }

  function dseThumbSrc(tpl) {
    let svg = dseThumbSvgCache.get(tpl.id);
    if (!svg) {
      svg = renderTemplateThumbnailSvg(tpl.ops);
      if (svg) dseThumbSvgCache.set(tpl.id, svg);
    }
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg || "");
  }

  function thumbImg(src, alt) {
    const img = document.createElement("img");
    img.alt = alt || "";
    img.loading = "lazy";
    img.draggable = false;
    img.src = src;
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "contain";
    img.style.display = "block";
    return img;
  }

  function renderDseResults() {
    const list = document.getElementById("dseResultList");
    const empty = document.getElementById("dseResultEmpty");
    const search = document.getElementById("dseSearch");
    if (search) search.placeholder = t("dse_search_ph");
    if (empty) empty.textContent = t("dse_empty");
    syncDseChrome();
    if (!list || !diagramMod || typeof diagramMod.searchDseTemplates !== "function") return;
    const hits = diagramMod.searchDseTemplates({
      query: search ? search.value : "",
      year: dseYearFilter,
      paper: dsePaperFilter,
    });
    list.innerHTML = "";
    if (empty) empty.hidden = hits.length > 0;
    for (const tpl of hits) {
      const label = dseRowLabel(tpl);
      const card = document.createElement("div");
      card.className = "dse-thumb-card";
      card.dataset.dseId = tpl.id;
      card.title = tpl.id;
      const preview = document.createElement("div");
      preview.className = "dse-thumb-preview";
      preview.appendChild(thumbImg(dseThumbSrc(tpl), label));
      const title = document.createElement("div");
      title.className = "dse-thumb-title";
      title.textContent = label;
      const append = document.createElement("button");
      append.type = "button";
      append.className = "dse-thumb-append";
      append.textContent = "+";
      append.title = t("dse_append_tip");
      append.addEventListener("click", (e) => {
        e.stopPropagation();
        loadDseTemplate(tpl.id, "append");
      });
      card.appendChild(preview);
      card.appendChild(title);
      card.appendChild(append);
      list.appendChild(card);
    }
  }

  function savedTemplateThumbSvg(tpl) {
    const key = tpl && tpl.id ? tpl.id : "";
    const cached = key && savedThumbSvgCache.get(key);
    if (cached) return cached;
    const pts = (tpl && tpl.points) || [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const add = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    };
    for (const p of pts) add(p.rx, p.ry);
    for (const cir of tpl.circles || []) {
      const o = pts[cir.center];
      const through = pts[cir.through];
      if (!o || !through) continue;
      const r = Math.hypot(through.rx - o.rx, through.ry - o.ry);
      add(o.rx - r, o.ry - r);
      add(o.rx + r, o.ry + r);
    }
    if (!Number.isFinite(minX)) {
      minX = 0;
      minY = 0;
      maxX = 40;
      maxY = 40;
    }
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    const padX = w * 0.12;
    const padY = h * 0.12;
    const vb = `${(minX - padX).toFixed(2)} ${(minY - padY).toFixed(2)} ${(w + padX * 2).toFixed(2)} ${(h + padY * 2).toFixed(2)}`;
    let body = "";
    for (const s of tpl.segments || []) {
      const a = pts[s.a];
      const b = pts[s.b];
      if (!a || !b) continue;
      const dash = s.style === "dashed" ? ' stroke-dasharray="4 3"' : s.style === "dotted" ? ' stroke-dasharray="1.2 2.4"' : "";
      body += `<line x1="${a.rx}" y1="${a.ry}" x2="${b.rx}" y2="${b.ry}" stroke="#111111" stroke-width="1.5" fill="none"${dash}/>`;
    }
    for (const cir of tpl.circles || []) {
      const o = pts[cir.center];
      const through = pts[cir.through];
      if (!o || !through) continue;
      const r = Math.hypot(through.rx - o.rx, through.ry - o.ry);
      body += `<circle cx="${o.rx}" cy="${o.ry}" r="${r.toFixed(2)}" stroke="#111111" stroke-width="1.5" fill="none"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" pointer-events="none"><rect width="100%" height="100%" fill="#ffffff"/>${body}</svg>`;
    if (key) savedThumbSvgCache.set(key, svg);
    return svg;
  }

  /** Center and scale the camera on the current geometry. */
  function fitViewToContent() {
    const b = boundsWorld();
    const pad = 48;
    const cw = canvas.clientWidth || 800;
    const ch = canvas.clientHeight || 600;
    const w = Math.max(1, b.maxX - b.minX);
    const h = Math.max(1, b.maxY - b.minY);
    let scale = Math.min((cw - pad * 2) / w, (ch - pad * 2) / h);
    if (!Number.isFinite(scale) || scale <= 0) scale = DEFAULT_VIEW_SCALE;
    view.scale = Math.min(8, Math.max(0.15, scale));
    view.x = (cw - (b.minX + b.maxX) * view.scale) / 2;
    view.y = (ch - (b.minY + b.maxY) * view.scale) / 2;
    draw();
  }

  async function loadDseTemplate(id, mode) {
    let mod;
    try {
      mod = await loadDiagramModule();
    } catch (err) {
      statusHint.textContent = t("paste_json_err_import");
      return;
    }
    const tpl = mod.findDseTemplate(id);
    if (!tpl) {
      statusHint.textContent = uiLang === "en" ? "Unknown question" : "找不到題目";
      return;
    }
    try {
      const base = mode === "append" ? buildDocSnapshotForOps() : null;
      const doc = mod.applyOps(base, [{ op: "insertTemplate", id: tpl.id }]);
      const v = mod.validateDiagram(doc);
      if (!v.ok) {
        statusHint.textContent = (v.errors || []).slice(0, 3).join(" · ");
        return;
      }
      applyProjectData(doc, { name: tpl.id + ".json", keepDirty: true });
      if (mode !== "append") {
        fitViewToContent();
        closeTemplateMenu();
      }
      statusHint.textContent = t(mode === "append" ? "dse_appended" : "dse_opened").replace("{id}", tpl.id);
    } catch (err) {
      statusHint.textContent = err && err.message ? err.message : String(err);
    }
  }

  function closeTemplateMenu() {
    if (!templateMenu || !btnTemplateMenu) return;
    templateMenu.setAttribute("hidden", "");
    btnTemplateMenu.setAttribute("aria-expanded", "false");
  }

  function openTemplateMenu() {
    if (!templateMenu || !btnTemplateMenu) return;
    if (typeof closeExportMenu === "function") closeExportMenu();
    if (typeof closeJsonMenu === "function") closeJsonMenu();
    closeRecentMenu();
    const layersMenuEl = document.getElementById("layersMenu");
    const btnLayers = document.getElementById("btnLayersMenu");
    if (layersMenuEl) layersMenuEl.setAttribute("hidden", "");
    if (btnLayers) btnLayers.setAttribute("aria-expanded", "false");
    refreshBuiltinTemplateMenu();
    refreshCustomTemplateMenu();
    templateMenu.removeAttribute("hidden");
    btnTemplateMenu.setAttribute("aria-expanded", "true");
    const search = document.getElementById("dseSearch");
    loadDiagramModule()
      .then(() => {
        renderDseResults();
        if (dsePane !== "saved" && search) search.focus();
      })
      .catch(() => {});
  }

  const btnJsonMenu = document.getElementById("btnJsonMenu");
  const jsonMenu = document.getElementById("jsonMenu");

  function closeJsonMenu() {
    if (!jsonMenu || !btnJsonMenu) return;
    jsonMenu.setAttribute("hidden", "");
    btnJsonMenu.setAttribute("aria-expanded", "false");
  }

  function openJsonMenu() {
    if (!jsonMenu || !btnJsonMenu) return;
    closeTemplateMenu();
    if (typeof closeExportMenu === "function") closeExportMenu();
    closeRecentMenu();
    const layersMenuEl = document.getElementById("layersMenu");
    const btnLayers = document.getElementById("btnLayersMenu");
    if (layersMenuEl) layersMenuEl.setAttribute("hidden", "");
    if (btnLayers) btnLayers.setAttribute("aria-expanded", "false");
    jsonMenu.removeAttribute("hidden");
    btnJsonMenu.setAttribute("aria-expanded", "true");
  }

  const btnExportMenu = document.getElementById("btnExportMenu");
  const exportMenu = document.getElementById("exportMenu");

  function closeExportMenu() {
    if (!exportMenu || !btnExportMenu) return;
    exportMenu.setAttribute("hidden", "");
    btnExportMenu.setAttribute("aria-expanded", "false");
  }

  function openExportMenu() {
    if (!exportMenu || !btnExportMenu) return;
    closeTemplateMenu();
    if (typeof closeJsonMenu === "function") closeJsonMenu();
    const recentMenuEl = document.getElementById("recentMenu");
    const btnRecent = document.getElementById("btnRecentMenu");
    if (recentMenuEl) recentMenuEl.setAttribute("hidden", "");
    if (btnRecent) btnRecent.setAttribute("aria-expanded", "false");
    exportMenu.removeAttribute("hidden");
    btnExportMenu.setAttribute("aria-expanded", "true");
  }

  /**
   * Save the current diagram (all geometry) as a relative custom template.
   * Stores ZH/EN names + geometry snapshot in localStorage via saveCustomTemplates.
   */
  function captureDiagramAsTemplate(nameZh, nameEn, existingId) {
    const pointIds = new Set(points.map((p) => p.id));
    if (!pointIds.size) {
      statusHint.textContent = t("tpl_empty_canvas");
      return null;
    }
    const segIds = new Set(segments.map((s) => s.id));
    const circleIds = new Set(circles.map((c) => c.id));
    const ellipseIds = new Set(ellipses.map((e) => e.id));
    const sectorIds = new Set(sectors.map((s) => s.id));
    const fillIds = new Set(fills.map((f) => f.id));
    const raIds = new Set(rightAngles.map((r) => r.id));
    const arcIds = new Set(angleArcs.map((a) => a.id));
    const mtIds = new Set(midTicks.map((m) => m.id));
    const pmIds = new Set(parallelMarks.map((m) => m.id));
    const emIds = new Set(equalMarks.map((m) => m.id));
    const llIds = new Set(lengthLabels.map((m) => m.id));

    // Ensure fill/sector referenced points are included
    for (const f of fills) {
      for (const pid of fillReferencedPointIds(f)) pointIds.add(pid);
    }
    for (const sec of sectors) {
      pointIds.add(sec.centerId);
      pointIds.add(sec.startId);
      pointIds.add(sec.endId);
    }
    for (const ra of rightAngles) {
      pointIds.add(ra.vertex);
      pointIds.add(ra.arm1);
      pointIds.add(ra.arm2);
    }
    for (const a of angleArcs) {
      pointIds.add(a.vertex);
      pointIds.add(a.arm1);
      pointIds.add(a.arm2);
    }

    const idList = [...pointIds].filter((id) => pointById(id));
    const idx = {};
    idList.forEach((id, i) => {
      idx[id] = i;
    });
    let cx = 0,
      cy = 0;
    for (const id of idList) {
      const p = pointById(id);
      cx += p.x;
      cy += p.y;
    }
    cx /= idList.length;
    cy /= idList.length;

    const pts = idList.map((id) => {
      const p = pointById(id);
      const lab = labels.find((l) => l.pointId === id);
      return {
        rx: p.x - cx,
        ry: p.y - cy,
        marker: p.marker || null,
        label: lab ? lab.text : null,
        ox: lab ? lab.ox : null,
        oy: lab ? lab.oy : null,
        size: lab ? lab.size : null,
      };
    });

    const segs = [];
    const segIndex = {};
    for (const id of segIds) {
      const seg = segmentById(id);
      if (!seg || idx[seg.a] == null || idx[seg.b] == null) continue;
      segIndex[id] = segs.length;
      segs.push({ a: idx[seg.a], b: idx[seg.b], style: seg.style || "solid" });
    }

    const cirs = [];
    const circleIndex = {};
    for (const id of circleIds) {
      const cir = circles.find((c) => c.id === id);
      if (!cir || idx[cir.centerId] == null || idx[cir.throughId] == null) continue;
      circleIndex[id] = cirs.length;
      cirs.push({
        center: idx[cir.centerId],
        through: idx[cir.throughId],
        style: cir.style || "solid",
      });
    }

    const ells = [];
    for (const id of ellipseIds) {
      const el = ellipses.find((c) => c.id === id);
      if (!el || idx[el.centerId] == null || idx[el.rxId] == null || idx[el.ryId] == null) continue;
      ells.push({
        center: idx[el.centerId],
        rx: idx[el.rxId],
        ry: idx[el.ryId],
        style: el.style || "solid",
        backDashed: !!el.backDashed,
      });
    }

    const secs = [];
    for (const id of sectorIds) {
      const sec = sectors.find((c) => c.id === id);
      if (!sec || idx[sec.centerId] == null || idx[sec.startId] == null || idx[sec.endId] == null) continue;
      secs.push({
        center: idx[sec.centerId],
        start: idx[sec.startId],
        end: idx[sec.endId],
        style: sec.style || "solid",
        mode: sec.mode === "sector" ? "sector" : "arc",
      });
    }

    const fillRows = [];
    for (const id of fillIds) {
      const f = fills.find((c) => c.id === id);
      if (!f) continue;
      const kind = fillKindOf(f);
      if (kind === "sector") {
        if (idx[f.centerId] == null || idx[f.startId] == null || idx[f.endId] == null) continue;
        fillRows.push({
          kind: "sector",
          center: idx[f.centerId],
          start: idx[f.startId],
          end: idx[f.endId],
          circle: f.circleId && circleIndex[f.circleId] != null ? circleIndex[f.circleId] : null,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        });
      } else if (kind === "segment") {
        if (idx[f.startId] == null || idx[f.endId] == null) continue;
        fillRows.push({
          kind: "segment",
          start: idx[f.startId],
          end: idx[f.endId],
          circle: f.circleId && circleIndex[f.circleId] != null ? circleIndex[f.circleId] : null,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        });
      } else {
        const mapped = (f.pointIds || []).map((pid) => idx[pid]).filter((i) => i != null);
        if (mapped.length < 3) continue;
        fillRows.push({
          kind: "polygon",
          pointIds: mapped,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        });
      }
    }

    const ras = [];
    for (const id of raIds) {
      const ra = rightAngles.find((r) => r.id === id);
      if (!ra || idx[ra.vertex] == null || idx[ra.arm1] == null || idx[ra.arm2] == null) continue;
      ras.push({ vertex: idx[ra.vertex], arm1: idx[ra.arm1], arm2: idx[ra.arm2] });
    }

    const arcs = [];
    for (const id of arcIds) {
      const a = angleArcs.find((r) => r.id === id);
      if (!a || idx[a.vertex] == null || idx[a.arm1] == null || idx[a.arm2] == null) continue;
      arcs.push({
        vertex: idx[a.vertex],
        arm1: idx[a.arm1],
        arm2: idx[a.arm2],
        group: a.group ? 1 : 0,
        text: a.text || "",
        reflex: !!a.reflex,
      });
    }

    const mts = [];
    for (const id of mtIds) {
      const m = midTicks.find((x) => x.id === id);
      if (!m || segIndex[m.segmentId] == null || idx[m.pointId] == null) continue;
      mts.push({ segment: segIndex[m.segmentId], point: idx[m.pointId] });
    }

    const pms = [];
    for (const id of pmIds) {
      const m = parallelMarks.find((x) => x.id === id);
      if (!m || segIndex[m.segmentId] == null) continue;
      pms.push({
        segment: segIndex[m.segmentId],
        group: m.group ? 1 : 0,
        side: m.side === -1 ? -1 : 1,
      });
    }
    const ems = [];
    for (const id of emIds) {
      const m = equalMarks.find((x) => x.id === id);
      if (!m || segIndex[m.segmentId] == null) continue;
      ems.push({
        segment: segIndex[m.segmentId],
        group: m.group ? 1 : 0,
        side: m.side === -1 ? -1 : 1,
      });
    }
    const lls = [];
    for (const id of llIds) {
      const ll = lengthLabels.find((x) => x.id === id);
      if (!ll || segIndex[ll.segmentId] == null) continue;
      const st = normalizeLengthStyle(ll.style);
      /** @type {Record<string, unknown>} */
      const row = {
        segment: segIndex[ll.segmentId],
        text: ll.text || "6",
        side: ll.side === -1 ? -1 : 1,
        size: clampLabelSize(ll.size != null ? ll.size : DEFAULT_LABEL_SIZE),
        orient: normalizeLengthOrient(ll.orient),
        style: st,
      };
      if (st === "arcs") row.stroke = normalizeLengthStroke(ll.stroke);
      lls.push(row);
    }

    const zh = (nameZh || "").trim() || (uiLang === "en" ? "My template" : "我的模板");
    const en = (nameEn || "").trim() || zh;
    return {
      id: existingId || uid(),
      kind: "diagram",
      name: zh,
      nameZh: zh,
      nameEn: en,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      points: pts,
      segments: segs,
      circles: cirs,
      ellipses: ells,
      sectors: secs,
      fills: fillRows,
      rightAngles: ras,
      angleArcs: arcs,
      midTicks: mts,
      parallelMarks: pms,
      equalMarks: ems,
      lengthLabels: lls,
    };
  }

  /** @deprecated alias — selection-based save replaced by whole-diagram capture */
  function captureSelectionAsTemplate(name) {
    return captureDiagramAsTemplate(name, name, null);
  }

  function insertCustomTemplate(tpl) {
    if (!tpl || !tpl.points || !tpl.points.length) return;
    pushHistory();
    const before = snapshotIdSets();
    const pts = tpl.points.map((row) => {
      const pos = templateWorldPos(row.rx, row.ry, false);
      const p = addPoint(pos.x, pos.y, true, row.marker || undefined, true);
      if (row.label) {
        addLabel(
          p.id,
          row.label,
          row.ox != null ? row.ox : 0,
          row.oy != null ? row.oy : -14,
          row.size != null ? row.size : labelFontSize,
          true
        );
      }
      return p;
    });
    const segIds = [];
    for (const s of tpl.segments || []) {
      if (!pts[s.a] || !pts[s.b]) {
        segIds.push(null);
        continue;
      }
      const ns = addSegment(pts[s.a].id, pts[s.b].id, s.style || "solid", true);
      segIds.push(ns ? ns.id : null);
    }
    const newCircleIds = [];
    for (const cir of tpl.circles || []) {
      if (!pts[cir.center] || !pts[cir.through]) {
        newCircleIds.push(null);
        continue;
      }
      const id = uid();
      circles.push({
        id,
        centerId: pts[cir.center].id,
        throughId: pts[cir.through].id,
        style: cir.style || "solid",
      });
      newCircleIds.push(id);
    }
    for (const el of tpl.ellipses || []) {
      if (!pts[el.center] || !pts[el.rx] || !pts[el.ry]) continue;
      ellipses.push({
        id: uid(),
        centerId: pts[el.center].id,
        rxId: pts[el.rx].id,
        ryId: pts[el.ry].id,
        style: el.style || "solid",
        backDashed: !!el.backDashed,
      });
    }
    for (const sec of tpl.sectors || []) {
      if (!pts[sec.center] || !pts[sec.start] || !pts[sec.end]) continue;
      sectors.push({
        id: uid(),
        centerId: pts[sec.center].id,
        startId: pts[sec.start].id,
        endId: pts[sec.end].id,
        style: sec.style || "solid",
        mode: sec.mode === "sector" ? "sector" : "arc",
      });
    }
    for (const f of tpl.fills || []) {
      const kind = f.kind || "polygon";
      if (kind === "sector") {
        if (!pts[f.center] || !pts[f.start] || !pts[f.end]) continue;
        fills.push({
          id: uid(),
          kind: "sector",
          circleId: f.circle != null ? newCircleIds[f.circle] || null : null,
          centerId: pts[f.center].id,
          startId: pts[f.start].id,
          endId: pts[f.end].id,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        });
      } else if (kind === "segment") {
        if (!pts[f.start] || !pts[f.end]) continue;
        fills.push({
          id: uid(),
          kind: "segment",
          circleId: f.circle != null ? newCircleIds[f.circle] || null : null,
          startId: pts[f.start].id,
          endId: pts[f.end].id,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        });
      } else {
        const mapped = (f.pointIds || []).map((i) => pts[i] && pts[i].id).filter(Boolean);
        if (mapped.length < 3) continue;
        fills.push({
          id: uid(),
          kind: "polygon",
          pointIds: mapped,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        });
      }
    }
    for (const ra of tpl.rightAngles || []) {
      if (!pts[ra.vertex] || !pts[ra.arm1] || !pts[ra.arm2]) continue;
      rightAngles.push({
        id: uid(),
        vertex: pts[ra.vertex].id,
        arm1: pts[ra.arm1].id,
        arm2: pts[ra.arm2].id,
        size: rightAngleSize,
      });
    }
    for (const a of tpl.angleArcs || []) {
      if (!pts[a.vertex] || !pts[a.arm1] || !pts[a.arm2]) continue;
      angleArcs.push({
        id: uid(),
        vertex: pts[a.vertex].id,
        arm1: pts[a.arm1].id,
        arm2: pts[a.arm2].id,
        size: rightAngleSize,
        group: a.group ? 1 : 0,
        text: a.text || "",
        reflex: !!a.reflex,
      });
    }
    for (const m of tpl.midTicks || []) {
      const sid = segIds[m.segment];
      if (!sid || !pts[m.point]) continue;
      midTicks.push({ id: uid(), segmentId: sid, pointId: pts[m.point].id });
    }
    for (const m of tpl.parallelMarks || []) {
      const sid = segIds[m.segment];
      if (!sid) continue;
      parallelMarks.push({
        id: uid(),
        segmentId: sid,
        group: m.group ? 1 : 0,
        side: m.side === -1 ? -1 : 1,
      });
    }
    for (const m of tpl.equalMarks || []) {
      const sid = segIds[m.segment];
      if (!sid) continue;
      equalMarks.push({
        id: uid(),
        segmentId: sid,
        group: m.group ? 1 : 0,
        side: m.side === -1 ? -1 : 1,
      });
    }
    for (const ll of tpl.lengthLabels || []) {
      const sid = segIds[ll.segment];
      if (!sid) continue;
      lengthLabels.push(
        normalizeLengthLabelRecord({
          id: uid(),
          segmentId: sid,
          text: ll.text || "6",
          side: ll.side === -1 ? -1 : 1,
          size: ll.size,
          orient: ll.orient,
          style: ll.style,
          stroke: ll.stroke,
        })
      );
    }
    finishTemplateInsert(before, null);
  }

  function syncTemplateNameDialogLead(isRename) {
    const lead = document.getElementById("templateNameLead");
    if (lead) lead.textContent = t(isRename ? "tpl_dialog_lead_rename" : "tpl_dialog_lead");
  }

  function openSaveTemplateDialog() {
    if (!points.length) {
      statusHint.textContent = t("tpl_empty_canvas");
      return;
    }
    if (templateEditId) templateEditId.value = "";
    syncTemplateNameDialogLead(false);
    if (templateNameInput) templateNameInput.value = uiLang === "en" ? "My template" : "我的模板";
    if (templateNameEnInput) templateNameEnInput.value = "My template";
    if (templateNameDialog && typeof templateNameDialog.showModal === "function") {
      templateNameDialog.showModal();
      if (templateNameInput) templateNameInput.select();
    }
  }

  function openRenameTemplateDialog(id) {
    const tpl = loadCustomTemplates().find((x) => x.id === id);
    if (!tpl) return;
    if (templateEditId) templateEditId.value = id;
    syncTemplateNameDialogLead(true);
    if (templateNameInput) templateNameInput.value = tpl.nameZh || tpl.name || "";
    if (templateNameEnInput) templateNameEnInput.value = tpl.nameEn || tpl.name || "";
    if (templateNameDialog && typeof templateNameDialog.showModal === "function") {
      templateNameDialog.showModal();
      if (templateNameInput) templateNameInput.select();
    }
  }

  function copySelection() {
    if (!selection.length) {
      statusHint.textContent = "沒有可複製的選取";
      return;
    }
    const offset = 24;
    // Collect related point ids
    const pointIds = new Set();
    const segIds = new Set();
    const circleIds = new Set();
    const ellipseIds = new Set();
    const sectorIds = new Set();
    const fillIds = new Set();
    const physicsIds = new Set();
    for (const s of selection) {
      if (s.type === "point") pointIds.add(s.id);
      else if (s.type === "segment") {
        segIds.add(s.id);
        const seg = segmentById(s.id);
        if (seg) { pointIds.add(seg.a); pointIds.add(seg.b); }
      } else if (s.type === "circle") {
        circleIds.add(s.id);
        const cir = circles.find((c) => c.id === s.id);
        if (cir) { pointIds.add(cir.centerId); pointIds.add(cir.throughId); }
      } else if (s.type === "ellipse") {
        ellipseIds.add(s.id);
        const el = ellipses.find((c) => c.id === s.id);
        if (el) {
          pointIds.add(el.centerId);
          pointIds.add(el.rxId);
          pointIds.add(el.ryId);
        }
      } else if (s.type === "sector") {
        sectorIds.add(s.id);
        const sec = sectors.find((c) => c.id === s.id);
        if (sec) {
          pointIds.add(sec.centerId);
          pointIds.add(sec.startId);
          pointIds.add(sec.endId);
        }
      } else if (s.type === "fill") {
        fillIds.add(s.id);
        const f = fills.find((c) => c.id === s.id);
        if (f) {
          for (const pid of fillReferencedPointIds(f)) pointIds.add(pid);
        }
      } else if (s.type === "label") {
        const lab = labels.find((l) => l.id === s.id);
        if (lab) pointIds.add(lab.pointId);
      } else if (s.type === "physics") {
        physicsIds.add(s.id);
      }
    }
    if (!pointIds.size && !segIds.size && !circleIds.size && !ellipseIds.size && !sectorIds.size && !fillIds.size && !physicsIds.size) {
      statusHint.textContent = "目前選取無法複製（請選點／線／圓／橢圓／弧／填色）";
      return;
    }
    pushHistory();
    suspendDrawRole = true;
    const idMap = {};
    for (const id of pointIds) {
      const p = pointById(id);
      if (!p) continue;
      const np = addPoint(p.x + offset, p.y + offset, true, p.marker);
      if (p.role === "solution" || p.role === "question") np.role = p.role;
      if (p.color) np.color = p.color;
      idMap[id] = np.id;
    }
    const newSel = [];
    for (const id of segIds) {
      const seg = segmentById(id);
      if (!seg) continue;
      const a = idMap[seg.a], b = idMap[seg.b];
      if (!a || !b) continue;
      const ns = addSegment(a, b, seg.style, true);
      if (ns) {
        if (seg.role === "solution" || seg.role === "question") ns.role = seg.role;
        if (seg.color) ns.color = seg.color;
        newSel.push({ type: "segment", id: ns.id });
      }
    }
    for (const id of circleIds) {
      const cir = circles.find((c) => c.id === id);
      if (!cir) continue;
      const c = idMap[cir.centerId], t = idMap[cir.throughId];
      if (!c || !t) continue;
      const nc = {
        id: uid(),
        centerId: c,
        throughId: t,
        style: cir.style || "solid",
      };
      circles.push(nc);
      newSel.push({ type: "circle", id: nc.id });
    }
    for (const id of ellipseIds) {
      const el = ellipses.find((c) => c.id === id);
      if (!el) continue;
      const c = idMap[el.centerId],
        rx = idMap[el.rxId],
        ry = idMap[el.ryId];
      if (!c || !rx || !ry) continue;
      const ne = {
        id: uid(),
        centerId: c,
        rxId: rx,
        ryId: ry,
        style: el.style || "solid",
        backDashed: !!el.backDashed,
      };
      ellipses.push(ne);
      newSel.push({ type: "ellipse", id: ne.id });
    }
    for (const id of sectorIds) {
      const sec = sectors.find((c) => c.id === id);
      if (!sec) continue;
      const c = idMap[sec.centerId],
        s = idMap[sec.startId],
        e = idMap[sec.endId];
      if (!c || !s || !e) continue;
      const ns = {
        id: uid(),
        centerId: c,
        startId: s,
        endId: e,
        style: sec.style || "solid",
        mode: sec.mode === "sector" ? "sector" : "arc",
      };
      sectors.push(ns);
      newSel.push({ type: "sector", id: ns.id });
    }
    for (const id of fillIds) {
      const f = fills.find((c) => c.id === id);
      if (!f) continue;
      const kind = fillKindOf(f);
      let nf = null;
      if (kind === "sector") {
        const cId = idMap[f.centerId];
        const sId = idMap[f.startId];
        const eId = idMap[f.endId];
        if (!cId || !sId || !eId) continue;
        nf = {
          id: uid(),
          kind: "sector",
          circleId: f.circleId || null,
          centerId: cId,
          startId: sId,
          endId: eId,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        };
      } else if (kind === "segment") {
        const sId = idMap[f.startId];
        const eId = idMap[f.endId];
        if (!sId || !eId || !f.circleId) continue;
        nf = {
          id: uid(),
          kind: "segment",
          circleId: f.circleId,
          startId: sId,
          endId: eId,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        };
      } else {
        const mapped = (f.pointIds || []).map((pid) => idMap[pid]).filter(Boolean);
        if (mapped.length < 3) continue;
        nf = {
          id: uid(),
          kind: "polygon",
          pointIds: mapped,
          color: f.color || "#666666",
          opacity: Number.isFinite(Number(f.opacity)) ? Number(f.opacity) : 0.2,
        };
      }
      fills.push(nf);
      newSel.push({ type: "fill", id: nf.id });
    }
    for (const id of pointIds) {
      const lab = labels.find((l) => l.pointId === id);
      if (lab && idMap[id]) {
        addLabel(idMap[id], lab.text, lab.ox, lab.oy, lab.size, true);
      }
      if (idMap[id]) newSel.push({ type: "point", id: idMap[id] });
    }
    for (const id of physicsIds) {
      const ph = physics.find((x) => x.id === id);
      if (!ph) continue;
      const cloned = translatePhysicsRecord(ph, offset, offset);
      cloned.id = uid();
      physics.push(cloned);
      newSel.push({ type: "physics", id: cloned.id });
    }
    history[histIndex] = snapshot();
    suspendDrawRole = false;
    setSelection(newSel);
    updateStatus();
    draw();
  }

  function shortcutDisplay(key) {
    if (key === " ") return "Space";
    if (key === "?") return "?";
    return String(key || "").toUpperCase();
  }

  function shortcutConflicts() {
    const map = {};
    for (const [id, key] of Object.entries(shortcuts)) {
      const k = (key || "").toLowerCase();
      if (!k) continue;
      if (!map[k]) map[k] = [];
      map[k].push(id);
    }
    return Object.entries(map).filter(([, ids]) => ids.length > 1);
  }

  function persistShortcuts() {
    try {
      lsSet(LS_SHORTCUTS, JSON.stringify(shortcuts));
    } catch (_) {}
  }

  function renderShortcutMap() {
    if (!shortcutMapList) return;
    const conflicts = new Set();
    for (const [, ids] of shortcutConflicts()) ids.forEach((id) => conflicts.add(id));
    if (shortcutConflict) {
      const rows = shortcutConflicts();
      if (rows.length) {
        shortcutConflict.hidden = false;
        shortcutConflict.textContent =
          "衝突：" +
          rows
            .map(([k, ids]) => shortcutDisplay(k) + " → " + ids.map((id) => SHORTCUT_LABELS[id] || id).join("／"))
            .join("；");
      } else {
        shortcutConflict.hidden = true;
        shortcutConflict.textContent = "";
      }
    }
    shortcutMapList.innerHTML = "";
    for (const id of Object.keys(DEFAULT_SHORTCUTS)) {
      const row = document.createElement("div");
      row.className = "shortcut-row" + (conflicts.has(id) ? " is-conflict" : "");
      if (shortcutListenId === id) row.classList.add("is-listening");
      const name = document.createElement("span");
      name.textContent = SHORTCUT_LABELS[id] || id;
      const keyEl = document.createElement("span");
      keyEl.className = "sk-key";
      keyEl.textContent = shortcutListenId === id ? "…" : shortcutDisplay(shortcuts[id]);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = shortcutListenId === id ? "按鍵…" : "改";
      btn.addEventListener("click", () => {
        shortcutListenId = id;
        renderShortcutMap();
      });
      row.appendChild(name);
      row.appendChild(keyEl);
      row.appendChild(btn);
      shortcutMapList.appendChild(row);
    }
  }

  function openShortcuts() {
    shortcutListenId = null;
    renderShortcutMap();
    if (shortcutsDialog && typeof shortcutsDialog.showModal === "function") {
      shortcutsDialog.showModal();
    }
  }

  function cycleLineStyle() {
    const order = ["solid", "dashed", "dotted", "dashdot"];
    const i = order.indexOf(lineStyle);
    setLineStyle(order[(i + 1) % order.length]);
  }

  function runShortcutAction(id) {
    if (id === "tool_select") setTool("select");
    else if (id === "tool_point") setTool("point");
    else if (id === "tool_line") setTool("line");
    else if (id === "tool_horizontal") setTool("horizontal");
    else if (id === "tool_circle") setTool("circle");
    else if (id === "tool_ellipse") setTool("ellipse");
    else if (id === "tool_sector") setTool("sector");
    else if (id === "tool_fill") setTool("fill");
    else if (id === "tool_shape") setTool("shape");
    else if (id === "tool_circlePart") setTool("circlePart");
    else if (id === "tool_midTick") setTool("midTick");
    else if (id === "tool_ratio") setTool("ratio");
    else if (id === "tool_foot") setTool("foot");
    else if (id === "tool_hand") setTool("hand");
    else if (id === "flip_mark") flipSelectedMarks();
    else if (id === "cycle_mark") {
      if (tool === "sector") setSectorMode(sectorMode === "arc" ? "sector" : "arc");
      else if (tool === "fill") {
        const order = ["polygon", "sector", "segment", "path"];
        setFillMode(order[(order.indexOf(fillMode) + 1) % order.length]);
      } else if (tool === "shape") {
        const order = SHAPE_MODES;
        const idx = order.indexOf(shapeMode);
        setShapeMode(order[((idx >= 0 ? idx : 0) + 1) % order.length]);
      } else if (tool === "circlePart") {
        const order = ["chord", "diameter", "radius"];
        setCirclePartMode(order[(order.indexOf(circlePartMode) + 1) % order.length]);
      } else if (tool === "parallel") setActiveMarkGroup(activeParallelGroup ? 0 : 1);
      else if (tool === "equal") setActiveMarkGroup(activeEqualGroup ? 0 : 1);
      else if (tool === "angleArc") setActiveMarkGroup(activeArcGroup ? 0 : 1);
      else setActiveMarkGroup(activeParallelGroup ? 0 : 1);
    } else if (id === "cycle_style") cycleLineStyle();
    else if (id === "prev_tool") setTool(previousTool || "select");
    else if (id === "open_shortcuts") openShortcuts();
  }

  // ——— Keyboard ———
  function onKeyDown(e) {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (shortcutListenId && shortcutsDialog && shortcutsDialog.open) {
      e.preventDefault();
      if (e.key === "Escape") {
        shortcutListenId = null;
        renderShortcutMap();
        return;
      }
      let k = e.key.length === 1 ? e.key.toLowerCase() : "";
      if (e.code === "Space") k = " ";
      if (e.key === "?" || (e.shiftKey && e.key === "/")) k = "?";
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === "delete" || e.key === "Backspace") return;
      shortcuts[shortcutListenId] = k;
      shortcutListenId = null;
      persistShortcuts();
      renderShortcutMap();
      return;
    }

    if (e.code === "Space") {
      // Still allow temporary pan; also fires tool_hand if remapped away from space
      spaceDown = true;
      canvas.classList.add("space-pan", "panning");
      e.preventDefault();
      return;
    }
    // Select + `+` / `=` / NumpadAdd → restore previous non-select tool
    if (
      tool === "select" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      (e.key === "y" || e.key === "Y")
    ) {
      e.preventDefault();
      toggleSelectionRole();
      return;
    }
    if (
      tool === "select" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      (e.key === "+" || e.key === "=" || e.code === "NumpadAdd" || e.code === "Equal")
    ) {
      if (lastNonSelectTool && lastNonSelectTool !== "select") {
        e.preventDefault();
        setTool(lastNonSelectTool);
        return;
      }
    }
    if (e.key === "Enter") {
      if (commitBearingNorthOnly()) {
        e.preventDefault();
        return;
      }
      if (draft && (draft.kind === "fill" || draft.kind === "fillPath")) {
        e.preventDefault();
        commitFillDraft();
        return;
      }
      if (tool === "fill" && fillMode === "path" && (!draft || draft.kind !== "fillPath")) {
        const fromSel = pathEdgesFromSelection();
        if (fromSel.length >= 2) {
          e.preventDefault();
          if (!tryCommitPathEdges(fromSel)) {
            statusHint.textContent = t("fill_path_open");
          }
          return;
        }
      }
    }
    if (e.key === "Escape") {
      const openDlg = document.querySelector("dialog[open]");
      if (openDlg) {
        return;
      }
      if (draft && draft.kind === "exportCrop") {
        draft = null;
        statusHint.textContent = "已取消框選";
        updateStatus();
        draw();
        return;
      }
      draft = null;
      setSelection([]);
      updateStatus();
      draw();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
      e.preventDefault();
      undo();
      return;
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))
    ) {
      e.preventDefault();
      redo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
      e.preventDefault();
      copySelection();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      copyWhiteBgPngToClipboard();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "v" && !e.repeat) {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      pasteJsonAndCopyPng();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "/") {
      e.preventDefault();
      openShortcuts();
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      if (selection.length) {
        e.preventDefault();
        deleteSelected();
      }
      return;
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      let k = e.key.length === 1 ? e.key.toLowerCase() : "";
      if (e.key === "?" || (e.shiftKey && e.key === "/")) k = "?";
      if (!k) return;
      for (const [id, key] of Object.entries(shortcuts)) {
        if ((key || "").toLowerCase() === k) {
          e.preventDefault();
          runShortcutAction(id);
          return;
        }
      }
    }
  }

  function onKeyUp(e) {
    if (e.code === "Space") {
      spaceDown = false;
      if (!panning) {
        if (tool === "hand") {
          canvas.classList.remove("panning", "active");
          canvas.classList.add("space-pan", "tool-hand");
        } else {
          canvas.classList.remove("space-pan", "panning");
        }
      }
    }
  }

  // ——— Wire UI ———
  // Delegate tool switching on top bar + left rail. Do not preventDefault on pointerdown —
  // that suppresses click and can make tools appear "dead" under some input paths.
  function toolButtonFromEvent(e) {
    const t = e.target;
    if (!t || !t.closest) return null;
    return t.closest("button.tool[data-tool]");
  }
  function activateToolButton(btn) {
    if (!btn || btn.disabled) return;
    const name = btn.dataset.tool;
    if (!name) return;
    setTool(name);
  }
  const toolClickRoots = [
    document.querySelector(".toolbar"),
    document.querySelector(".tool-rail"),
  ].filter(Boolean);
  if (toolClickRoots.length) {
    for (const root of toolClickRoots) {
      root.addEventListener("click", (e) => {
        activateToolButton(toolButtonFromEvent(e));
      });
    }
  } else {
    document.querySelectorAll(".tool").forEach((btn) => {
      btn.addEventListener("click", () => activateToolButton(btn));
    });
  }
  document.querySelectorAll(".mark-group-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.sectorMode) {
        setSectorMode(btn.dataset.sectorMode);
        if (tool !== "sector") setTool("sector");
        return;
      }
      setActiveMarkGroup(Number(btn.dataset.markGroup) || 0);
    });
  });
  if (btnJsonMenu && jsonMenu) {
    btnJsonMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      if (jsonMenu.hasAttribute("hidden")) openJsonMenu();
      else closeJsonMenu();
    });
    jsonMenu.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", () => closeJsonMenu());
  }
  if (btnExportMenu && exportMenu) {
    btnExportMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = exportMenu.hasAttribute("hidden");
      if (open) openExportMenu();
      else closeExportMenu();
    });
    exportMenu.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", () => closeExportMenu());
  }
  const btnExportCrop = document.getElementById("btnExportCrop");
  if (btnExportCrop) {
    btnExportCrop.addEventListener("click", () => {
      closeExportMenu();
      setTool("exportCrop");
    });
  }
  const btnClearExportCrop = document.getElementById("btnClearExportCrop");
  if (btnClearExportCrop) {
    btnClearExportCrop.addEventListener("click", () => {
      clearExportCrop();
      closeExportMenu();
      statusHint.textContent = uiLang === "en" ? "Export crop cleared" : "已清除匯出裁切範圍";
    });
  }
  const btnPreviewSetCrop = document.getElementById("btnPreviewSetCrop");
  if (btnPreviewSetCrop) {
    btnPreviewSetCrop.addEventListener("click", () => {
      closeExportPreview();
      setTool("exportCrop");
    });
  }
  const btnPreviewClearCrop = document.getElementById("btnPreviewClearCrop");
  if (btnPreviewClearCrop) {
    btnPreviewClearCrop.addEventListener("click", () => {
      clearExportCrop();
      openExportPreview();
    });
  }
  document.querySelectorAll(".style-btn").forEach((btn) => {
    btn.addEventListener("click", () => setLineStyle(btn.dataset.style));
  });
  document.getElementById("btnUndo").addEventListener("click", undo);
  document.getElementById("btnRedo").addEventListener("click", redo);
  document.getElementById("btnDelete").addEventListener("click", deleteSelected);
  document.getElementById("btnClearAll").addEventListener("click", clearAll);
  document.getElementById("btnSave").addEventListener("click", () => {
    closeJsonMenu();
    saveProject();
  });
  document.getElementById("btnLoad").addEventListener("click", () => {
    closeJsonMenu();
    fileInput.click();
  });
  const btnPasteJson = document.getElementById("btnPasteJson");
  const pasteJsonDialog = document.getElementById("pasteJsonDialog");
  const pasteJsonForm = document.getElementById("pasteJsonForm");
  const pasteJsonInput = document.getElementById("pasteJsonInput");
  const pasteJsonCancel = document.getElementById("pasteJsonCancel");
  const pasteJsonMerge = document.getElementById("pasteJsonMerge");
  if (btnPasteJson) {
    btnPasteJson.addEventListener("click", () => {
      closeJsonMenu();
      openPasteJsonDialog();
    });
  }
  const btnPasteJsonCopyPng = document.getElementById("btnPasteJsonCopyPng");
  if (btnPasteJsonCopyPng) {
    btnPasteJsonCopyPng.addEventListener("click", () => {
      closeJsonMenu();
      pasteJsonAndCopyPng();
    });
  }
  const btnPasteAndCopyPng = document.getElementById("btnPasteAndCopyPng");
  if (btnPasteAndCopyPng) {
    btnPasteAndCopyPng.addEventListener("click", () => {
      closeJsonMenu();
      if (typeof closeExportMenu === "function") closeExportMenu();
      pasteJsonAndCopyPng();
    });
  }
  const btnCopyJson = document.getElementById("btnCopyJson");
  if (btnCopyJson) {
    btnCopyJson.addEventListener("click", () => {
      closeJsonMenu();
      copyCurrentJsonToClipboard();
    });
  }
  if (pasteJsonCancel) {
    pasteJsonCancel.addEventListener("click", () => {
      if (pasteJsonDialog) pasteJsonDialog.close();
    });
  }
  if (pasteJsonInput) {
    pasteJsonInput.addEventListener("paste", (e) => {
      if (!pasteJsonCopyPng || !pastePngDirectOnPaste) return;
      const data = e.clipboardData;
      if (!data || typeof data.getData !== "function") return;
      const raw = data.getData("text/plain");
      if (!isDirectDiagramPaste(raw)) return;
      e.preventDefault();
      const text = stripJsonFences(raw);
      pasteJsonInput.value = text;
      pastePngDirectOnPaste = false;
      if (pasteJsonDialog && pasteJsonDialog.open) pasteJsonDialog.close();
      commitJsonTextToWhitePng(text);
    });
    pasteJsonInput.addEventListener("keydown", (e) => {
      if (!pasteJsonCopyPng) return;
      if (e.key !== "Enter" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (pasteJsonForm && pasteJsonForm.requestSubmit) pasteJsonForm.requestSubmit();
    });
  }
  if (pasteJsonDialog) {
    pasteJsonDialog.addEventListener("close", () => {
      pasteJsonCopyPng = false;
      pastePngDirectOnPaste = false;
      syncPasteJsonApplyButton();
    });
  }
  if (pasteJsonForm) {
    pasteJsonForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = pasteJsonInput ? pasteJsonInput.value : "";
      const merge = !!(pasteJsonMerge && pasteJsonMerge.checked);
      const copyPng = pasteJsonCopyPng;
      showPasteJsonError("");
      if (!copyPng) {
        void (async () => {
          const result = await applyPastedJsonText(raw, merge);
          if (!result.ok) {
            showPasteJsonError(result.message || t("paste_json_err_shape"));
            return;
          }
          if (pasteJsonDialog) pasteJsonDialog.close();
          if (pasteJsonInput) pasteJsonInput.value = "";
          statusHint.textContent = result.message || "";
        })();
        return;
      }
      const pngPromise = (async () => {
        const result = await applyPastedJsonText(raw, merge);
        if (!result.ok) {
          showPasteJsonError(result.message || t("paste_json_err_shape"));
          throw new Error(result.message || "paste failed");
        }
        let data = null;
        try {
          data = JSON.parse(stripJsonFences(raw));
        } catch (_) {
          data = null;
        }
        if (!data || !pastedPayloadHasSetView(data)) fitViewToContent();
        if (pasteJsonDialog) pasteJsonDialog.close();
        if (pasteJsonInput) pasteJsonInput.value = "";
        return svgDocumentToPngBlob();
      })();
      pngPromise.catch(() => {});
      const canWrite = !!(
        navigator.clipboard &&
        typeof navigator.clipboard.write === "function" &&
        typeof ClipboardItem !== "undefined"
      );
      if (!canWrite) {
        pngPromise.then(() => showPastePngRetry()).catch(() => {});
        return;
      }
      try {
        navigator.clipboard
          .write([new ClipboardItem({ "image/png": pngPromise })])
          .then(() => flashPastePngOk())
          .catch(() => {
            pngPromise.then(() => showPastePngRetry()).catch(() => {});
          });
      } catch (err) {
        console.error(err);
        pngPromise.then(() => showPastePngRetry()).catch(() => {});
      }
    });
  }
  // Deep-link from ai.html → open paste dialog
  if (location.hash === "#paste-json" || location.hash === "#pasteJson") {
    setTimeout(() => openPasteJsonDialog(), 0);
  }
  window.addEventListener("hashchange", () => {
    if (location.hash === "#paste-json" || location.hash === "#pasteJson") {
      openPasteJsonDialog();
    }
  });
  document.getElementById("btnExportPng").addEventListener("click", () => {
    closeExportMenu();
    exportPng();
  });
  const btnCopyPngClipboard = document.getElementById("btnCopyPngClipboard");
  if (btnCopyPngClipboard) {
    btnCopyPngClipboard.addEventListener("click", () => {
      closeExportMenu();
      copyWhiteBgPngToClipboard();
    });
  }
  document.getElementById("btnExportSvg").addEventListener("click", () => {
    closeExportMenu();
    exportSvg();
  });
  const btnExportPreview = document.getElementById("btnExportPreview");
  if (btnExportPreview) {
    btnExportPreview.addEventListener("click", () => {
      closeExportMenu();
      openExportPreview();
    });
  }
  const btnPreviewPng = document.getElementById("btnPreviewDownloadPng");
  if (btnPreviewPng) {
    btnPreviewPng.addEventListener("click", () => {
      exportPng({ fromPreview: true });
    });
  }
  const btnPreviewSvg = document.getElementById("btnPreviewDownloadSvg");
  if (btnPreviewSvg) {
    btnPreviewSvg.addEventListener("click", () => {
      exportSvg();
    });
  }
  const btnPreviewClose = document.getElementById("btnPreviewClose");
  if (btnPreviewClose) btnPreviewClose.addEventListener("click", closeExportPreview);
  const exportPreviewDialog = document.getElementById("exportPreviewDialog");
  if (exportPreviewDialog) {
    exportPreviewDialog.addEventListener("cancel", (e) => {
      // allow default close on Esc
    });
  }
  if (btnTemplateMenu && templateMenu) {
    btnTemplateMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = templateMenu.hasAttribute("hidden");
      if (open) openTemplateMenu();
      else closeTemplateMenu();
    });
    templateMenu.addEventListener("click", (e) => e.stopPropagation());
    refreshBuiltinTemplateMenu();
    const dseTabLibrary = document.getElementById("dseTabLibrary");
    const dseTabSaved = document.getElementById("dseTabSaved");
    if (dseTabLibrary) {
      dseTabLibrary.addEventListener("click", (e) => {
        e.stopPropagation();
        setDsePane("library");
      });
    }
    if (dseTabSaved) {
      dseTabSaved.addEventListener("click", (e) => {
        e.stopPropagation();
        setDsePane("saved");
      });
    }
    const dseSearch = document.getElementById("dseSearch");
    if (dseSearch) dseSearch.addEventListener("input", () => renderDseResults());
    document.querySelectorAll("[data-dse-year]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        dseYearFilter = btn.dataset.dseYear || "ALL";
        renderDseResults();
      });
    });
    document.querySelectorAll("[data-dse-paper]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        dsePaperFilter = btn.dataset.dsePaper || "ALL";
        renderDseResults();
      });
    });
    const dseResultList = document.getElementById("dseResultList");
    if (dseResultList) {
      dseResultList.addEventListener("click", (e) => {
        const row = e.target.closest("[data-dse-id]");
        if (!row) return;
        const mode = e.target.closest(".dse-thumb-append, .dse-append") ? "append" : "replace";
        loadDseTemplate(row.dataset.dseId, mode);
      });
    }
    document.addEventListener("click", () => closeTemplateMenu());
  }
  if (btnSaveTemplateMenu) {
    btnSaveTemplateMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      closeTemplateMenu();
      openSaveTemplateDialog();
    });
  }
  if (templateNameForm) {
    templateNameForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameZh = templateNameInput ? templateNameInput.value : "";
      const nameEn = templateNameEnInput ? templateNameEnInput.value : "";
      const editId = templateEditId && templateEditId.value ? templateEditId.value : "";
      if (templateNameDialog) templateNameDialog.close();
      const list = loadCustomTemplates();
      if (editId) {
        const i = list.findIndex((x) => x.id === editId);
        if (i < 0) return;
        const zh = (nameZh || "").trim() || list[i].nameZh || list[i].name || "我的模板";
        const en = (nameEn || "").trim() || list[i].nameEn || zh;
        list[i] = {
          ...list[i],
          name: zh,
          nameZh: zh,
          nameEn: en,
          updatedAt: Date.now(),
        };
        saveCustomTemplates(list);
        refreshCustomTemplateMenu();
        statusHint.textContent = t("tpl_renamed_ok").replace("{name}", customTemplateDisplayName(list[i]));
        return;
      }
      const tpl = captureDiagramAsTemplate(nameZh, nameEn, null);
      if (!tpl) return;
      list.push(tpl);
      saveCustomTemplates(list);
      refreshCustomTemplateMenu();
      statusHint.textContent = t("tpl_saved_ok").replace("{name}", customTemplateDisplayName(tpl));
    });
  }
  if (templateNameCancel) {
    templateNameCancel.addEventListener("click", () => {
      if (templateEditId) templateEditId.value = "";
      if (templateNameDialog) templateNameDialog.close();
    });
  }
  const btnCopy = document.getElementById("btnCopy");
  if (btnCopy) btnCopy.addEventListener("click", copySelection);
  const btnFlipMark = document.getElementById("btnFlipMark");
  if (btnFlipMark) btnFlipMark.addEventListener("click", flipSelectedMarks);
  const btnShortcuts = document.getElementById("btnShortcuts");
  if (btnShortcuts) btnShortcuts.addEventListener("click", openShortcuts);
  const shortcutsClose = document.getElementById("shortcutsClose");
  if (shortcutsClose) {
    shortcutsClose.addEventListener("click", () => {
      shortcutListenId = null;
      if (shortcutsDialog) shortcutsDialog.close();
    });
  }
  if (shortcutsReset) {
    shortcutsReset.addEventListener("click", () => {
      shortcuts = { ...DEFAULT_SHORTCUTS };
      persistShortcuts();
      shortcutListenId = null;
      renderShortcutMap();
    });
  }
  if (btnThemeDay) {
    btnThemeDay.addEventListener("click", () => setDarkCanvas(false));
  }
  if (btnThemeNight) {
    btnThemeNight.addEventListener("click", () => setDarkCanvas(true));
  }
  function closeRecentMenu() {
    if (recentMenu) recentMenu.hidden = true;
    if (btnRecentMenu) btnRecentMenu.setAttribute("aria-expanded", "false");
  }
  function openRecentMenu() {
    if (typeof closeExportMenu === "function") closeExportMenu();
    if (typeof closeJsonMenu === "function") closeJsonMenu();
    closeTemplateMenu();
    renderRecentMenu();
    if (recentMenu) recentMenu.hidden = false;
    if (btnRecentMenu) btnRecentMenu.setAttribute("aria-expanded", "true");
  }
  if (btnRecentMenu && recentMenu) {
    btnRecentMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      if (recentMenu.hidden) openRecentMenu();
      else closeRecentMenu();
    });
    recentMenu.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", () => closeRecentMenu());
  }
  if (btnRestoreBackup) {
    btnRestoreBackup.addEventListener("click", () => {
      closeRecentMenu();
      const bak = readAutosave();
      if (!bak || !bak.data) {
        statusHint.textContent = "沒有自動備份";
        return;
      }
      applyProjectData(bak.data, { name: bak.name || currentDocName });
      statusHint.textContent = "已還原自動備份";
    });
  }
  if (backupRestoreCancel && backupRestoreDialog) {
    backupRestoreCancel.addEventListener("click", () => backupRestoreDialog.close());
  }
  const backupRestoreForm = document.getElementById("backupRestoreForm");
  if (backupRestoreForm && backupRestoreDialog) {
    backupRestoreForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const bak = readAutosave();
      if (bak && bak.data) {
        applyProjectData(bak.data, { name: bak.name || currentDocName });
        statusHint.textContent = "已還原自動備份";
      }
      backupRestoreDialog.close();
    });
  }
  if (chkGridSnap) {
    chkGridSnap.addEventListener("change", () => {
      // Primary「網格」control: snap + visibility (matches tip_grid / pre-v13.4 UX).
      // Layers「顯示」can still hide without touching snap.
      gridSnap = !!chkGridSnap.checked;
      applyLayersPatch({ gridShow: gridSnap });
    });
  }
  if (gridModeSelect) {
    syncGridModeUI();
    gridModeSelect.addEventListener("change", () => {
      const v = gridModeSelect.value === "triangle" ? "triangle" : "square";
      gridMode = v;
      writeGridModePref(gridMode);
      draw();
      updateStatus();
    });
  }
  if (chkHideExportPoints) {
    chkHideExportPoints.addEventListener("change", () => {
      hideExportPoints = !!chkHideExportPoints.checked;
    });
  }
  if (lengthForm) {
    lengthForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (lengthInput && lengthInput.value ? lengthInput.value : "").trim() || "6";
      const segId = pendingLengthSeg;
      pendingLengthSeg = null;
      if (lengthDialog) lengthDialog.close();
      if (!segId) return;
      pushHistory();
      const existing = lengthLabels.find((l) => l.segmentId === segId);
      if (existing) {
        existing.text = text;
        existing.size = clampLabelSize(existing.size != null ? existing.size : lengthMarkSize);
        existing.orient = normalizeLengthOrient(existing.orient || lengthMarkOrient);
        existing.style = normalizeLengthStyle(existing.style || lengthMarkStyle);
        if (existing.style === "arcs") {
          existing.stroke = normalizeLengthStroke(existing.stroke || lengthMarkStroke);
        } else delete existing.stroke;
      } else
        lengthLabels.push(
          stampDrawRole(normalizeLengthLabelRecord({
            id: uid(),
            segmentId: segId,
            text,
            side: preferLengthSide(segId),
            size: lengthMarkSize,
            orient: lengthMarkOrient,
            style: lengthMarkStyle,
            stroke: lengthMarkStyle === "arcs" ? lengthMarkStroke : undefined,
          }))
        );
      history[histIndex] = snapshot();
      const ll = lengthLabels.find((l) => l.segmentId === segId);
      if (ll) setSelection([{ type: "lengthLabel", id: ll.id }]);
      draw();
    });
  }
  if (lengthCancel) {
    lengthCancel.addEventListener("click", () => {
      pendingLengthSeg = null;
      if (lengthDialog) lengthDialog.close();
    });
  }
  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) {
      loadProject(fileInput.files[0]);
      fileInput.value = "";
    }
  });

  labelForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = (labelInput.value || "").trim() || "A";
    const size = clampLabelSize((labelSizeInput && labelSizeInput.value) || labelFontSize);
    if (pendingLabelPoint) {
      labelFontSize = size;
      if (labelSizeSelect) labelSizeSelect.value = String(labelFontSize);
      const pointId = pendingLabelPoint;
      addLabel(pointId, text, null, null, labelFontSize);
      if (text.length === 1 && text >= "A" && text <= "Z") {
        nextLetter = text;
        bumpLetter();
      }
      const lab = labels.find((l) => l.pointId === pointId);
      setSelection([lab ? { type: "label", id: lab.id } : { type: "point", id: pointId }]);
      pendingLabelPoint = null;
    }
    labelDialog.close();
    draw();
  });
  labelCancel.addEventListener("click", () => {
    pendingLabelPoint = null;
    labelDialog.close();
  });

  function applyArcLabelText(text, { undoable } = { undoable: false }) {
    if (!pendingArcLabelId) return;
    const arcId = pendingArcLabelId;
    const arc = angleArcs.find((a) => a.id === arcId);
    if (arc) {
      const next = String(text || "").trim();
      if ((arc.text || "") !== next) {
        if (undoable) pushHistory();
        arc.text = next;
      }
      setSelection([{ type: "angleArc", id: arcId }]);
    }
    pendingArcLabelId = null;
  }

  let arcLabelEditMode = false; // true when editing an existing arc via double-click

  if (arcLabelForm) {
    arcLabelForm.addEventListener("submit", (e) => {
      e.preventDefault();
      applyArcLabelText(arcLabelInput ? arcLabelInput.value : "", {
        undoable: arcLabelEditMode,
      });
      arcLabelEditMode = false;
      if (arcLabelDialog) arcLabelDialog.close();
      draw();
    });
  }
  if (arcLabelSkip) {
    arcLabelSkip.addEventListener("click", () => {
      applyArcLabelText("", { undoable: arcLabelEditMode });
      arcLabelEditMode = false;
      if (arcLabelDialog) arcLabelDialog.close();
      draw();
    });
  }
  if (arcLabelCancel) {
    arcLabelCancel.addEventListener("click", () => {
      pendingArcLabelId = null;
      arcLabelEditMode = false;
      if (arcLabelDialog) arcLabelDialog.close();
      draw();
    });
  }
  document.querySelectorAll("#greekPicks .greek-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!arcLabelInput) return;
      arcLabelInput.value = btn.dataset.greek || btn.textContent || "";
      arcLabelInput.focus();
    });
  });

  ratioForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = parseRatio(ratioInput.value);
    if (t == null) {
      alert("無法解析比例。請用 1:2、1/3 或 0.5（由第一端點 → 第二端點）。");
      return;
    }
    const seg = segmentById(pendingRatioSeg);
    const labText = (ratioLabelInput.value || "").trim() || nextLetter;
    pendingRatioSeg = null;
    ratioDialog.close();
    if (!seg) return;
    const pos = pointOnSegment(seg, t);
    if (!pos) return;
    pushHistory();
    const pt = findOrCreatePointAt(pos.x, pos.y, true);
    if (pt && pt.id !== seg.a && pt.id !== seg.b && !pt.construction) {
      pt.construction = { kind: "ratio", a: seg.a, b: seg.b, t };
    }
    if (!midTicks.some((m) => m.segmentId === seg.id && m.pointId === pt.id)) {
      midTicks.push(stampDrawRole({ id: uid(), segmentId: seg.id, pointId: pt.id }));
    }
    addLabel(pt.id, labText, null, null, labelFontSize, true);
    if (labText.length === 1 && labText >= "A" && labText <= "Z") {
      nextLetter = labText;
      bumpLetter();
    }
    history[histIndex] = snapshot();
    setSelection([{ type: "point", id: pt.id }]);
    draw();
  });

  ratioCancel.addEventListener("click", () => {
    pendingRatioSeg = null;
    ratioDialog.close();
  });

  if (labelSizeSelect) {
    labelSizeSelect.addEventListener("change", () => setLabelFontSize(labelSizeSelect.value));
  }
  if (rightAngleSizeSelect) {
    rightAngleSizeSelect.addEventListener("change", () =>
      setRightAngleSize(rightAngleSizeSelect.value)
    );
  }
  if (lengthSizeSelect) {
    lengthSizeSelect.addEventListener("change", () => setLengthMarkSize(lengthSizeSelect.value));
  }
  document.querySelectorAll("[data-length-orient]").forEach((btn) => {
    btn.addEventListener("click", () => setLengthMarkOrient(btn.dataset.lengthOrient));
  });
  document.querySelectorAll("[data-length-style]").forEach((btn) => {
    btn.addEventListener("click", () => setLengthMarkStyle(btn.dataset.lengthStyle));
  });
  document.querySelectorAll("[data-length-stroke]").forEach((btn) => {
    btn.addEventListener("click", () => setLengthMarkStroke(btn.dataset.lengthStroke));
  });

  /* Keep wheel zoom off scrollable floats so bottom icon rows stay reachable */
  const floatStackEl = document.getElementById("floatStack");
  if (floatStackEl) {
    floatStackEl.addEventListener(
      "wheel",
      (e) => {
        const scrollable =
          e.target && e.target.closest
            ? e.target.closest(".shape-icon-grid, .float-panel")
            : null;
        if (scrollable) e.stopPropagation();
      },
      { passive: true }
    );
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("dblclick", (e) => {
    if (tool === "bearing" && commitBearingNorthOnly()) {
      e.preventDefault();
      return;
    }
    if (tool === "fill" && draft && draft.kind === "fill") {
      e.preventDefault();
      commitFillDraft();
      return;
    }
    const pos = canvasPos(e);
    const world = screenToWorld(pos.x, pos.y);
    const hit = hitTest(world.x, world.y);
    if (hit && hit.type === "angleArc") {
      const arc = angleArcs.find((a) => a.id === hit.id);
      if (!arc) return;
      setSelection([hit]);
      arcLabelEditMode = true;
      openArcLabelPrompt(arc.id, arc.text || "");
      e.preventDefault();
      return;
    }
    if (hit && hit.type === "coordPlot") {
      setSelection([hit]);
      openCoordDialog(hit.id);
      e.preventDefault();
    }
  });
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("paste", (e) => {
    if (e.shiftKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const data = e.clipboardData;
    if (!data || typeof data.getData !== "function") return;
    const raw = data.getData("text/plain");
    if (!isDirectDiagramPaste(raw)) return;
    e.preventDefault();
    commitJsonTextToWhitePng(raw);
  });
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", resize);
  canvas.addEventListener("auxclick", (e) => {
    if (e.button === 1) e.preventDefault();
  });

  // Language toggle
  const btnLangZh = document.getElementById("btnLangZh");
  const btnLangEn = document.getElementById("btnLangEn");
  if (btnLangZh) btnLangZh.addEventListener("click", () => setUiLang("zh"));
  if (btnLangEn) btnLangEn.addEventListener("click", () => setUiLang("en"));

  // Coordinate plot dialog
  const coordDialog = document.getElementById("coordDialog");
  const coordForm = document.getElementById("coordForm");
  const coordCancel = document.getElementById("coordCancel");
  const coordAddCurve = document.getElementById("coordAddCurve");
  const coordAddCurveType = document.getElementById("coordAddCurveType");
  if (coordAddCurve) {
    coordAddCurve.addEventListener("click", () => {
      syncCoordDialogCurvesFromDOM();
      const type = (coordAddCurveType && coordAddCurveType.value) || "line";
      coordDialogCurves.push(makeCoordCurve(type));
      renderCoordCurvesList();
    });
  }
  const coordXAngleUnitEl = document.getElementById("coordXAngleUnit");
  if (coordXAngleUnitEl) {
    coordXAngleUnitEl.addEventListener("change", () => {
      // Refresh formula previews; tick style (π vs °) follows unit on apply/draw
      if (coordDialogOpen) {
        syncCoordDialogCurvesFromDOM();
        renderCoordCurvesList();
      }
    });
  }
  const coordAngleAxisEl = document.getElementById("coordAngleAxis");
  if (coordAngleAxisEl) {
    coordAngleAxisEl.addEventListener("change", () => {
      if (coordDialogOpen) handleCoordAngleAxisCheckboxChange();
    });
  }
  if (coordForm) {
    coordForm.addEventListener("submit", (e) => {
      e.preventDefault();
      applyCoordDialog();
      coordDialogOpen = false;
      pendingAngleAxisSaved = null;
      if (coordDialog) coordDialog.close();
      draw();
    });
  }
  if (coordCancel) {
    coordCancel.addEventListener("click", () => {
      pendingCoordEditId = null;
      pendingAngleAxisSaved = null;
      coordDialogCurves = [];
      coordDialogOpen = false;
      if (coordDialog) coordDialog.close();
      draw();
    });
  }

  // ——— Boot ———
  function fitEmptyView() {
    view = {
      x: canvas.clientWidth / 2,
      y: canvas.clientHeight / 2,
      scale: DEFAULT_VIEW_SCALE,
    };
  }

  /** Restore camera from project JSON, or default 2× centered view when missing. */
  function applyLoadedView(saved) {
    if (saved && (saved.scale != null || saved.x != null || saved.y != null)) {
      view = {
        x: saved.x != null ? saved.x : canvas.clientWidth / 2,
        y: saved.y != null ? saved.y : canvas.clientHeight / 2,
        scale: saved.scale != null ? saved.scale : DEFAULT_VIEW_SCALE,
      };
    } else {
      fitEmptyView();
    }
  }

  resize();
  fitEmptyView();
  initHistory();
  syncMarkGroupUI();
  syncSectorModeUI();
  syncFillPresetUI();
  syncFillModeUI();
  syncShapeModeUI();
  syncCirclePartModeUI();
  syncLayersUI();
  document.querySelectorAll("[data-fill-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setFillPreset(btn.dataset.fillKey, true);
    });
  });
  document.querySelectorAll("[data-fill-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setFillMode(btn.dataset.fillMode));
  });
  document.querySelectorAll("[data-shape-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setShapeMode(btn.dataset.shapeMode));
  });
  document.querySelectorAll("[data-circle-part]").forEach((btn) => {
    btn.addEventListener("click", () => setCirclePartMode(btn.dataset.circlePart));
  });
  document.querySelectorAll("[data-align]").forEach((btn) => {
    btn.addEventListener("click", () => runAlignAction(btn.dataset.align));
  });
  document.querySelectorAll("[data-layer-show]").forEach((el) => {
    el.addEventListener("change", () => {
      const k = el.dataset.layerShow;
      if (k === "coords") applyLayersPatch({ coordsShow: !!el.checked });
      else if (k === "helpers") applyLayersPatch({ helpersShow: !!el.checked });
      else if (k === "solution") applyLayersPatch({ solutionShow: !!el.checked });
    });
  });
  document.querySelectorAll("[data-layer-lock]").forEach((el) => {
    el.addEventListener("change", () => {
      const k = el.dataset.layerLock;
      if (k === "coords") applyLayersPatch({ coordsLock: !!el.checked });
      else if (k === "helpers") applyLayersPatch({ helpersLock: !!el.checked });
    });
  });
  const btnLayersMenu = document.getElementById("btnLayersMenu");
  const layersMenu = document.getElementById("layersMenu");
  function closeLayersMenu() {
    if (layersMenu) layersMenu.setAttribute("hidden", "");
    if (btnLayersMenu) btnLayersMenu.setAttribute("aria-expanded", "false");
  }
  function openLayersMenu() {
    if (!layersMenu || !btnLayersMenu) return;
    if (typeof closeExportMenu === "function") closeExportMenu();
    if (typeof closeJsonMenu === "function") closeJsonMenu();
    if (typeof closeTemplateMenu === "function") closeTemplateMenu();
    if (typeof closeRecentMenu === "function") closeRecentMenu();
    syncLayersUI();
    layersMenu.removeAttribute("hidden");
    btnLayersMenu.setAttribute("aria-expanded", "true");
  }
  if (btnLayersMenu && layersMenu) {
    btnLayersMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      if (layersMenu.hasAttribute("hidden")) openLayersMenu();
      else closeLayersMenu();
    });
    layersMenu.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", () => closeLayersMenu());
  }
  syncExportCropUI();
  renderRecentMenu();
  applyDarkCanvasClass();
  applyChromeLang();
  initRailResize();
  updateStatus();
  draw();
  loadDiagramModule().then(() => draw()).catch(() => {});

  // Autosave every 20s + on hide (never triggers leave-site dialog by itself).
  function maybeAutosave() {
    if (!documentIsEmpty()) writeAutosave();
  }
  autosaveTimer = setInterval(maybeAutosave, 20000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") maybeAutosave();
  });
  window.addEventListener("pagehide", maybeAutosave);
  window.addEventListener("beforeunload", onBeforeUnloadWarn);

  // Offer restore if backup exists and canvas empty
  (function offerBackupRestore() {
    const bak = readAutosave();
    if (!bak || !bak.data || !documentIsEmpty()) return;
    const hasGeom =
      (bak.data.points && bak.data.points.length) ||
      (bak.data.segments && bak.data.segments.length) ||
      (bak.data.circles && bak.data.circles.length);
    if (!hasGeom) return;
    if (backupRestoreNote) {
      const when = bak.savedAt ? new Date(bak.savedAt).toLocaleString() : "";
      backupRestoreNote.textContent =
        "偵測到自動備份" + (when ? "（" + when + "）" : "") + "，是否還原？";
    }
    if (backupRestoreDialog && typeof backupRestoreDialog.showModal === "function") {
      backupRestoreDialog.showModal();
    }
  })();

  // Test/debug hooks (headless capture + fixture load)
  window.__examDiagram = {
    loadData(data) {
      loadProject(new File([JSON.stringify(data)], "f.json", { type: "application/json" }));
    },
    applyData(data) {
      applyProjectData(data, { name: (data && data.name) || currentDocName });
    },
    buildExportCanvas,
    boundsWorld,
    exportBounds,
    clearExportCrop,
    markTAlong,
    segmentDrawBasis,
    insertBuiltinById,
    isDocDirty,
    markDocClean,
    getView: () => ({ ...view }),
    getGrid: () => ({ gridSnap, gridMode }),
    getPoints: () => points.map((p) => ({ id: p.id, x: p.x, y: p.y })),
    getCircles: () => circles.map((c) => ({ ...c })),
  };
})();
