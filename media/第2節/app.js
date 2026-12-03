(function () {
  "use strict";

  const COURSE = window.COURSE_CONTENT;
  const STORAGE_KEY = `${COURSE.resourceId}:${COURSE.schemaVersion}`;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const nowIso = () => new Date().toISOString();
  const safeId = () => (crypto.randomUUID ? crypto.randomUUID() : `session-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function blankState() {
    return {
      schemaVersion: COURSE.schemaVersion,
      resourceId: COURSE.resourceId,
      resourceVersion: COURSE.resourceVersion,
      sessionId: safeId(),
      startedAt: null,
      updatedAt: nowIso(),
      completedAt: null,
      currentStage: 0,
      unlockedStage: 0,
      completedStages: [],
      predictionLocked: false,
      responses: {},
      drawings: {},
      simulation: { view: "screen", labels: false, playing: true },
      activitySubmissions: [],
      actionLog: []
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || saved.schemaVersion !== COURSE.schemaVersion) return blankState();
      if(saved.resourceVersion!==COURSE.resourceVersion){saved.completedStages=(saved.completedStages||[]).filter(n=>n<2);saved.completedAt=null;saved.currentStage=Math.min(saved.currentStage||0,2);saved.unlockedStage=Math.min(saved.unlockedStage||0,2);saved.resourceVersion=COURSE.resourceVersion;}
      return {
        ...blankState(),
        ...saved,
        responses: saved.responses || {},
        drawings: saved.drawings || {},
        simulation: { view: "screen", labels: false, playing: true, ...(saved.simulation || {}) },
        completedStages: Array.isArray(saved.completedStages) ? saved.completedStages : [],
        activitySubmissions: Array.isArray(saved.activitySubmissions)
          ? saved.activitySubmissions
          : (Array.isArray(saved.stageSubmissions) ? saved.stageSubmissions : []),
        actionLog: Array.isArray(saved.actionLog) ? saved.actionLog : []
      };
    } catch (error) {
      return blankState();
    }
  }

  let state = loadState();
  let saveTimer = null;
  let toastTimer = null;
  let lastResponseSnapshot = { ...state.responses };

  function logEvent(type, details = {}) {
    state.actionLog.push({
      eventId: `EV-${String(state.actionLog.length + 1).padStart(5, "0")}`,
      timestamp: nowIso(),
      elapsedSeconds: state.startedAt ? Math.max(0, Math.round((Date.now() - Date.parse(state.startedAt)) / 1000)) : 0,
      stage: state.currentStage,
      activity: COURSE.stages[state.currentStage]?.title || "開始上課",
      type,
      details
    });
    if (state.actionLog.length > 3500) state.actionLog = state.actionLog.slice(-3500);
    scheduleSave();
  }

  document.addEventListener("inquiry-return", e => {logEvent("inquiry_return",e.detail);scheduleSave();});
  document.addEventListener("inquiry-checkpoint", e => {logEvent("inquiry_checkpoint",e.detail);scheduleSave();});
  function scheduleSave() {
    state.updatedAt = nowIso();
    const indicator = $("#save-state");
    indicator?.classList.remove("is-saved");
    if (indicator) indicator.lastChild.textContent = " 儲存中…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 180);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const indicator = $("#save-state");
      indicator?.classList.add("is-saved");
      if (indicator) indicator.lastChild.textContent = " 已儲存在本機";
    } catch (error) {
      showToast("本機儲存空間不足，請立即下載目前紀錄。", true);
    }
  }

  function showToast(message, isError = false) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.style.background = isError ? "#8d3434" : "#0b403d";
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3000);
  }

  function response(qid) {
    return state.responses[qid] == null ? "" : String(state.responses[qid]).trim();
  }

  function setResponse(qid, value, source = "form") {
    state.responses[qid] = value;
    if (lastResponseSnapshot[qid] !== value) {
      logEvent("answer_saved", {
        qid,
        source,
        length: String(value).length,
        value: source === "select" || source === "radio" ? value : undefined
      });
      lastResponseSnapshot[qid] = value;
    }
    scheduleSave();
  }

  function restoreFormValues() {
    $$('[data-qid]').forEach((element) => {
      const qid = element.dataset.qid;
      const value = state.responses[qid];
      if (value == null) return;
      if (element.type === "radio") element.checked = element.value === value;
      else {
        let restored=value;
        if(element.tagName==="SELECT" && ![...element.options].some(o=>o.value===String(value))) {
          state.legacyResponses ||= {};state.legacyResponses[qid] ??= value;restored="";state.responses[qid]="";
        }
        element.value=restored;
      }
    });
  }

  function bindFormPersistence() {
    const delayed = new Map();
    $$('[data-qid]').forEach((element) => {
      const save = () => {
        if (element.type === "radio" && !element.checked) return;
        const source = element.type === "radio" ? "radio" : (element.tagName === "SELECT" ? "select" : "form");
        setResponse(element.dataset.qid, element.value, source);
      };
      if (element.type === "radio" || element.tagName === "SELECT") element.addEventListener("change", save);
      else {
        element.addEventListener("input", () => {
          state.responses[element.dataset.qid] = element.value;
          scheduleSave();
          clearTimeout(delayed.get(element));
          delayed.set(element, setTimeout(save, 700));
        });
        element.addEventListener("blur", save);
      }
    });
  }

  class DrawingPad {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.qid = canvas.dataset.drawingQid;
      this.drawing = false;
      this.penColor = this.canvas.id === "draw-light-paths" ? "#2b74a5" : "#183b38";
      this.last = null;
      this.strokes=state.drawingStrokes?.[this.qid]||[];this.canvas.inquiryStrokes=this.strokes;
      this.hasStudentStroke = Boolean(state.drawings[this.qid]);
      this.canvas.dataset.attempted = String(this.hasStudentStroke);
      this.locked = this.qid === "L2_Q01_PATTERN_DRAW" && state.predictionLocked;
      this.drawBase();
      if (state.drawings[this.qid]) this.restore(state.drawings[this.qid]);
      this.bind();
      this.updateLockedStyle();
    }

    drawBase() {
      const ctx = this.ctx;
      if(this.canvas.classList.contains("lr-free-draw")){ctx.fillStyle="#fbfcfa";ctx.fillRect(0,0,this.canvas.width,this.canvas.height);return;}
      const W = this.canvas.width;
      const H = this.canvas.height;
      if(this.canvas.classList.contains("inquiry-path-pad")){new window.Lesson2Simulations.HuygensCanvas(this.canvas);return;}
      ctx.fillStyle = "#fbfcfa";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(112,143,135,.14)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = "#7e9992";
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 54, W - 48, H - 84);
      ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.moveTo(W / 2, 54); ctx.lineTo(W / 2, H - 30); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#526965";
      ctx.font = "800 17px system-ui, sans-serif";
      ctx.fillText("左側", 35, 36);
      ctx.fillText("中央", W / 2 - 22, 36);
      ctx.fillText("右側", W - 78, 36);
    }

    restore(dataUrl) {
      const image = new Image();
      image.onload = () => this.ctx.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
      image.src = dataUrl;
    }

    point(event) {
      return window.InquiryCanvasGeometry.point(this.canvas,event);
    }

    bind() {
      this.canvas.addEventListener("pointerdown", (event) => {
        if (this.locked) return;
        const start=this.point(event);if(!start)return;
        event.preventDefault();
        this.canvas.setPointerCapture(event.pointerId);
        this.drawing = true;
        this.last = start;
        this.currentStroke={color:this.penColor,points:[this.last]};this.strokes.push(this.currentStroke);
      });
      this.canvas.addEventListener("pointermove", (event) => {
        if (!this.drawing || this.locked) return;
        const next = this.point(event);if(!next)return;
        this.ctx.beginPath();
        this.ctx.moveTo(this.last.x, this.last.y);
        this.ctx.lineTo(next.x, next.y);
        this.ctx.strokeStyle = this.penColor;
        this.ctx.lineWidth = 6;
        this.ctx.lineCap = "round";
        this.ctx.lineJoin = "round";
        this.ctx.stroke();
        this.last = next;this.currentStroke?.points.push(next);
        this.hasStudentStroke = true;
        this.canvas.dataset.attempted = "true";
      });
      const finish = () => {
        if (!this.drawing) return;
        this.drawing = false;
        if (this.hasStudentStroke) this.save();
      };
      this.canvas.addEventListener("pointerup", finish);
      this.canvas.addEventListener("pointercancel", finish);
      this.canvas.addEventListener("pointerleave", finish);
    }

    save() {
      state.drawings[this.qid] = this.canvas.toDataURL("image/png");
      state.drawingStrokes ||= {};state.drawingStrokes[this.qid]=this.strokes;
      document.dispatchEvent(new CustomEvent("inquiry-drawing-changed",{detail:{qid:this.qid}}));
      logEvent("drawing_saved", { qid: this.qid, embeddedPng: true });
      scheduleSave();
    }

    undo() {
      if(this.locked || !this.strokes.length)return;
      this.strokes.pop();this.drawBase();
      for(const stroke of this.strokes){
        if(!stroke.points.length)continue;
        this.ctx.beginPath();this.ctx.moveTo(stroke.points[0].x,stroke.points[0].y);
        for(const p of stroke.points.slice(1))this.ctx.lineTo(p.x,p.y);
        this.ctx.strokeStyle=stroke.color||"#183b38";this.ctx.lineWidth=5;this.ctx.lineCap="round";this.ctx.lineJoin="round";this.ctx.stroke();
      }
      this.hasStudentStroke=this.strokes.some(s=>s.points.length>1);this.canvas.dataset.attempted=String(this.hasStudentStroke);
      state.drawingStrokes ||= {};state.drawingStrokes[this.qid]=this.strokes;
      document.dispatchEvent(new CustomEvent("inquiry-drawing-changed",{detail:{qid:this.qid}}));
      if(this.hasStudentStroke)state.drawings[this.qid]=this.canvas.toDataURL("image/png");else delete state.drawings[this.qid];
      logEvent("drawing_undo",{qid:this.qid});scheduleSave();
      document.dispatchEvent(new CustomEvent("inquiry-drawing-changed",{detail:{qid:this.qid}}));
    }

    clear() {
      if (this.locked) return;
      this.hasStudentStroke = false;
      this.canvas.dataset.attempted = "false";
      delete state.drawings[this.qid];this.strokes.length=0;if(state.drawingStrokes)delete state.drawingStrokes[this.qid];
      this.drawBase();
      document.dispatchEvent(new CustomEvent("inquiry-drawing-changed",{detail:{qid:this.qid}}));
      logEvent("drawing_cleared", { qid: this.qid });
      scheduleSave();
    }

    setLocked(locked) {
      this.locked = locked;
      this.updateLockedStyle();
    }

    updateLockedStyle() {
      this.canvas.classList.toggle("is-locked", this.locked);
      this.canvas.setAttribute("aria-disabled", String(this.locked));
    }
  }

  const drawingPads = {};
  $$('[data-drawing-qid]').forEach((canvas) => { drawingPads[canvas.id] = new DrawingPad(canvas); });
  $$('[data-light-pen]').forEach(button=>button.addEventListener('click',()=>{
    const pad=drawingPads['draw-light-paths'];if(!pad)return;pad.penColor=button.dataset.lightPen;
    $$('[data-light-pen]').forEach(b=>{b.classList.toggle('is-active',b===button);b.setAttribute('aria-pressed',String(b===button));});
  }));
  $$('[data-clear-canvas]').forEach((button) => button.addEventListener("click", () => drawingPads[button.dataset.clearCanvas]?.clear()));
  $$('[data-undo-canvas]').forEach(button=>button.addEventListener("click",()=>drawingPads[button.dataset.undoCanvas]?.undo()));


  function preserveConclusionDrawing(){
    const locked=Boolean(response("L_AI_OWN_LOCK"));
    drawingPads["conclusion-pad"]?.setLocked(locked);
    const clear=document.querySelector('[data-clear-canvas="conclusion-pad"]');if(clear)clear.disabled=locked;
  }
  document.addEventListener("inquiry-checkpoint",e=>{if(e.detail?.kind==="independent_conclusion_preserved")preserveConclusionDrawing();});
  preserveConclusionDrawing();
  const sim = new window.Lesson2Simulations.DoubleSlitSimulation($("#double-slit-sim"));
  window.LightDoubleSlitSimulation=sim;
  new window.Lesson2Simulations.HuygensIntroCanvas($("#huygens-intro-canvas"));


  function setSimulationView(view, shouldLog = true) {
    state.simulation.view = view;
    sim.setView(view);
    $$('[data-sim-view]').forEach((button) => {
      const active = button.dataset.simView === view;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $("#view-readout").textContent = view === "screen" ? "屏幕亮暗分布" : "兩個次波源模型";
    $("#focus-readout").textContent = view === "screen" ? "中央亮紋與左右交替的亮暗紋" : "兩列次波在屏幕各位置重疊";
    if (shouldLog) logEvent("simulation_view_changed", { view });
    scheduleSave();
  }

  $$('[data-sim-view]').forEach((button) => button.addEventListener("click", () => setSimulationView(button.dataset.simView)));
  $("#sim-play").addEventListener("click", () => { sim.setPlaying(true); state.simulation.playing = true; logEvent("simulation_played"); });
  $("#sim-pause").addEventListener("click", () => { sim.setPlaying(false); state.simulation.playing = false; logEvent("simulation_paused"); });
  $("#sim-labels").addEventListener("click", (event) => {
    state.simulation.labels = !state.simulation.labels;
    sim.setLabels(state.simulation.labels);
    event.currentTarget.setAttribute("aria-pressed", String(state.simulation.labels));
    event.currentTarget.textContent = state.simulation.labels ? "隱藏亮紋與暗紋標示" : "標示中央亮紋與相鄰暗紋";
    logEvent("simulation_labels_toggled", { visible: state.simulation.labels });
  });

  function showStage(stage, options = {}) {
    if (stage > state.unlockedStage) {
      showToast("請先完成目前的大活動。", true);
      return;
    }
    state.currentStage = stage;
    $$('.lesson-stage').forEach((section) => {
      const visible = Number(section.dataset.stage) === stage;
      section.hidden = !visible;
      section.classList.toggle("is-visible", visible);
    });
    $$('.nav-item').forEach((button) => {
      const target = Number(button.dataset.nav);
      button.disabled = target > state.unlockedStage;
      button.classList.toggle("is-current", target === stage);
    });
    $("#progress-fill").style.width = `${stage / 3 * 100}%`;
    $("#lesson-nav").classList.remove("is-open");
    $("#menu-button").setAttribute("aria-expanded", "false");
    scheduleSave();
    if (!options.silent) {
      logEvent("activity_opened", { stage, title: COURSE.stages[stage].title });
      $("#lesson-main").focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function unlockStage(stage) {
    state.unlockedStage = Math.max(state.unlockedStage, stage);
    $$('.nav-item').forEach((button) => { button.disabled = Number(button.dataset.nav) > state.unlockedStage; });
    scheduleSave();
  }

  function recordSubmission(stage, label, logCompletion = true) {
    const responseIds = Object.keys(COURSE.questions).filter(qid => COURSE.questionMeta[qid]?.stage === stage && !COURSE.questionMeta[qid]?.retired);
    state.activitySubmissions.push({
      stage,
      title: COURSE.stages[stage].title,
      label,
      submittedAt: nowIso(),
      responseIds,
      responseSnapshot: Object.fromEntries(responseIds.map((qid) => [qid, state.responses[qid] ?? (state.drawings[qid] ? "[drawing stored]" : "")]))
    });
    if (!state.completedStages.includes(stage)) state.completedStages.push(stage);
    if (logCompletion) logEvent("activity_completed", { stage, title: COURSE.stages[stage].title, label });
  }

  function missing(qids) {
    return qids.filter((qid) => !response(qid));
  }

  function validateDrawingOrText(drawingQid, altQid) {
    return Boolean(state.drawings[drawingQid] || response(altQid));
  }

  $("#start-course").addEventListener("click", () => {
    const studentCode = response("META_STUDENT_CODE");
    if (!studentCode) {
      window.InquiryValidation.show($("#validation-0"), [window.InquiryValidation.issue("META_STUDENT_CODE", "請先填寫學生代碼。")]);
      logEvent("activity_check_failed", { stage: 0, errors: ["META_STUDENT_CODE"] });
      $('[data-qid="META_STUDENT_CODE"]').focus();
      return;
    }
    $("#validation-0").textContent = "";
    if (!state.startedAt) state.startedAt = nowIso();
    recordSubmission(0, "基本資料完成", false);
    unlockStage(1);
    logEvent("lesson_started", { studentCodeProvided: true });
    showStage(1);
  });

  $("#lock-prediction").addEventListener("click", () => {
    const missingFields = missing(COURSE.validation[1].required);
    const hasDrawing = validateDrawingOrText("L2_Q01_PATTERN_DRAW", "L2_Q01_PATTERN_DRAW_ALT");
    if (missingFields.length || !hasDrawing) {
      window.InquiryValidation.show($("#validation-1"), [...window.InquiryValidation.fromQids(missingFields), ...(!hasDrawing ? [window.InquiryValidation.issue("L2_Q01_PATTERN_DRAW_ALT", "Q1：請完成預測作圖，或填寫替代文字。")] : [])]);
      logEvent("prediction_check_failed", { stage: 1, missingFields, drawingOrTextMissing: !hasDrawing });
      return;
    }
    $("#validation-1").textContent = "";
    state.predictionLocked = true;
    drawingPads["prediction-pad"].setLocked(true);
    $$('[data-qid^="L2_Q01_"]').forEach((element) => { element.disabled = true; });
    $('[data-clear-canvas="prediction-pad"]').disabled = true;
    recordSubmission(1, "Q1 預測已保留");
    logEvent("prediction_saved_and_simulation_opened", { stage: 1, prediction: "doubleSlit" });
    unlockStage(2);
    showToast("Q1 已保留，現在請觀察屏幕。")
    showStage(2);
  });

  $("#complete-observation").addEventListener("click", () => {
    const required = COURSE.validation[2].required;
    const hasDrawing = validateDrawingOrText("L2_Q02_OBSERVATION_DRAW", "L2_Q02_OBSERVATION_DRAW_ALT");
    const inferenceIssues=window.InquiryInference?.stageIssues(2)||[];
    if(!validateDrawingOrText("L_Q3_INITIAL_DRAW","L_Q3_INITIAL"))inferenceIssues.push(window.InquiryValidation.issue("L_Q3_INITIAL","Q3：請用圖或文字保留初步解釋。"));
    if(!validateDrawingOrText("L_Q3_REVISION_DRAW","L_Q3_SUPPLEMENT"))inferenceIssues.push(window.InquiryValidation.issue("L_Q3_SUPPLEMENT","請用圖或文字修正Q3的初步解釋。"));
    if (missing(required).length || !hasDrawing || inferenceIssues.length) {
      window.InquiryValidation.show($("#validation-2"), [...inferenceIssues,...window.InquiryValidation.fromQids(missing(required)), ...(!hasDrawing ? [window.InquiryValidation.issue("L2_Q02_OBSERVATION_DRAW_ALT", "Q2：請完成觀察圖，或填寫替代文字。")] : [])]);
      logEvent("activity_check_failed", { stage: 2, missingFields: missing(required), drawingOrTextMissing: !hasDrawing });
      return;
    }
    $("#validation-2").textContent = "";
    recordSubmission(2, "Q2–Q4與Q3修正完成");
    unlockStage(3);
    showStage(3);
  });

  $("#complete-course").addEventListener("click", () => {
    const required = COURSE.validation[3].required;
    const writtenRequired = required.filter(qid => document.querySelector(`[data-qid="${qid}"]`)?.type !== "hidden");
    const inferenceIssues=window.InquiryInference?.stageIssues(3)||[];
    if(!validateDrawingOrText("L_Q6_CONCLUSION_DRAW","L_Q7_OWN"))inferenceIssues.push(window.InquiryValidation.issue("L_Q7_OWN","Q6：請用圖或文字形成結論。"));
    if (missing(required).length || inferenceIssues.length) {
      window.InquiryValidation.show($("#validation-3"), [...inferenceIssues,...window.InquiryValidation.fromQids(missing(required))]);
      logEvent("activity_check_failed", { stage: 3, missingFields: missing(required) });
      return;
    }
    if(!window.LightConceptCheck?.hasFirst()){
      $("#validation-3").textContent="請先提交課末四題單選概念檢核；作答後即可完成，不以全對為完成條件。";
      window.CoursePager?.reveal(document.querySelector('[data-concept-submit]'));return;
    }
    $("#validation-3").textContent = "";
    state.completedAt = nowIso();
    recordSubmission(3, "Q5–Q7分析、結論、查核與反思完成");
    $("#download-panel").hidden = false;
    $("#light-answer-key").hidden = false;
    $("#progress-fill").style.width = "100%";
    showToast("本節完成，請下載完整學習紀錄。")
    setTimeout(()=>window.CoursePager?.reveal($("#light-answer-key")),180);
    saveState();
  });

  function safeFilenamePart(value) {
    return String(value || "student").trim().replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 40) || "student";
  }

  function buildFilename(extension) {
    const code = safeFilenamePart(response("META_STUDENT_CODE"));
    const stamp = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    return `${code}_光的雙狹縫干涉_${stamp}.${extension}`;
  }

  function downloadBlob(content, mime, filename) {
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  const drawingQuestionIds = new Set(["L2_Q01_PATTERN_DRAW", "L2_Q02_OBSERVATION_DRAW", "L_Q4_PATH_DRAW","L_Q3_INITIAL_DRAW","L_Q3_REVISION_DRAW","L_Q6_CONCLUSION_DRAW"]);

  function worksheetFor(qid) {
    if (qid.startsWith("META_")) return "基本資料";
    if(COURSE.questionMeta?.[qid])return COURSE.questionMeta[qid].worksheet;
    const number = qid.match(/_Q(\d{2})_/)?.[1];
    return number ? `Q${Number(number)}` : "網頁操作";
  }

  function exportPayload() {
    state.updatedAt = nowIso();
    return {
      exportFormat: "physics-lesson-logfile",
      exportVersion: "4.0.0",
      exportedAt: nowIso(),
      course: {
        schemaVersion: COURSE.schemaVersion,
        resourceId: COURSE.resourceId,
        resourceVersion: COURSE.resourceVersion,
        title: COURSE.title,
        durationMinutes: COURSE.durationMinutes,
        activities: clone(COURSE.stages), inquiryFramework: COURSE.inquiryFramework
      },
      learner: {
        class: response("META_CLASS"),
        seat: response("META_SEAT"),
        studentCode: response("META_STUDENT_CODE"),
        name: response("META_NAME")
      },
      session: {
        sessionId: state.sessionId,
        startedAt: state.startedAt,
        updatedAt: state.updatedAt,
        completedAt: state.completedAt,
        completedActivities: clone(state.completedStages),
        predictionsSaved: { doubleSlit: state.predictionLocked }
      },
      answers: Object.fromEntries(Object.entries(COURSE.questions).filter(([qid])=>!COURSE.questionMeta[qid]?.retired||response(qid)).map(([qid, label]) => [qid, {
        label: COURSE.questionMeta[qid]?.retired ? "[舊版紀錄] "+label : label,
        ...(COURSE.questionMeta[qid]?.retired ? {retired:true} : {}),
        worksheet: worksheetFor(qid),
        displayValue: displayResponse(qid, state.responses[qid] ?? ""),
        value: drawingQuestionIds.has(qid)
          ? (state.drawings[qid] ? "[PNG drawing stored in drawings]" : "")
          : (state.responses[qid] ?? "")
      }])),
      drawings: clone(state.drawings),
      drawingStrokes: clone(state.drawingStrokes||{}),
      legacyResponses: clone(state.legacyResponses||{}),
      savedFrames: {},
      selectedWaterPositions: [],
      simulationState: { doubleSlit: clone(state.simulation) },
      conceptCheck: window.LightConceptCheck?.record() || null,
      activitySubmissions: clone(state.activitySubmissions),
      actionLog: clone(state.actionLog),
      modelNotes: [
        "The screen view is an idealized qualitative brightness model and does not reproduce every apparatus error or the full diffraction envelope.",
        "Wavefront arcs represent equal-phase wavefronts used for reasoning; they are not visible light paths."
      ]
    };
  }

  function displayResponse(qid, raw) {
    if(qid==='L_CONCEPT_RECORD'){
      try{const r=JSON.parse(raw),first=r.first,last=r.revisions?.at(-1);if(!first)return '尚未提交課末四題檢核。';return '首次作答 '+first.points+'/4分（'+Object.entries(first.answers).map(([n,a])=>'第'+n+'題'+a).join('、')+'）'+(last?'；最近修訂 '+last.points+'/4分（'+Object.entries(last.answers).map(([n,a])=>'第'+n+'題'+a).join('、')+'）':'');}catch{return '尚未提交課末四題檢核。';}
    }
    const select=document.querySelector('select[data-qid="'+qid+'"]');
    const option=select&&Array.from(select.options).find(o=>o.value===String(raw));
    return option?option.textContent.trim():raw;
  }

  function csvEscape(value) {
    const text = value == null ? "" : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  }

  function exportCsv() {
    const rows = [["record_type", "timestamp", "activity", "id", "label", "value_or_details"]];
    Object.entries(COURSE.questions).forEach(([qid, label]) => {
      if(COURSE.questionMeta[qid]?.retired&&!response(qid))return;
      const number = qid.match(/_Q(\d{2})_/)?.[1];
      const stage = COURSE.questionMeta[qid]?.stage ?? 0;
      const value = drawingQuestionIds.has(qid) ? (state.drawings[qid] ? "[PNG drawing in JSON logfile]" : "") : displayResponse(qid,response(qid));
      rows.push(["answer", state.updatedAt, COURSE.stages[stage].title, qid, COURSE.questionMeta[qid]?.retired ? "[舊版紀錄] "+label : label, value]);
    });
    state.actionLog.forEach((event) => rows.push(["action", event.timestamp, event.activity, event.eventId, event.type, JSON.stringify(event.details)]));
    return "\ufeff" + rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
  }

  function htmlEscape(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
  }

  function exportHtml() {
    const answerRows = Object.entries(COURSE.questions).filter(([qid])=>!COURSE.questionMeta[qid]?.retired||response(qid)).map(([qid, label]) => `<tr><th>${htmlEscape(label)}</th><td>${htmlEscape(displayResponse(qid,response(qid))).replaceAll("\n", "<br>") || "—"}</td></tr>`).join("");
    const drawings = [
      ["L2_Q01_PATTERN_DRAW", "Q1 屏幕圖樣預測"],
      ["L2_Q02_OBSERVATION_DRAW", "Q2 屏幕亮暗分布觀察紀錄"],
      ["L_Q4_PATH_DRAW", "學習困難回看作圖"], ["L_Q3_INITIAL_DRAW", "Q3初步原理假設"], ["L_Q3_REVISION_DRAW", "Q3修正"], ["L_Q6_CONCLUSION_DRAW", "Q6結論"]
    ].map(([qid, label]) => state.drawings[qid] ? `<section><h2>${label}</h2><img src="${state.drawings[qid]}" alt="${label}"></section>` : "").join("");
    return `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>${htmlEscape(COURSE.title)}學習紀錄</title><style>body{max-width:900px;margin:36px auto;padding:0 24px;color:#183b38;font-family:system-ui,sans-serif;line-height:1.6}h1{border-bottom:5px solid #246e68;padding-bottom:12px}table{width:100%;border-collapse:collapse}th,td{padding:9px 12px;border:1px solid #b9cbc6;vertical-align:top;text-align:left}th{width:34%;background:#e8f3ef}img{max-width:100%;border:1px solid #b9cbc6}small{color:#5d6f6b}@media print{body{margin:0}}</style></head><body><h1>${htmlEscape(COURSE.title)}｜學習紀錄</h1><p><b>學生代碼：</b>${htmlEscape(response("META_STUDENT_CODE"))}　<b>班級：</b>${htmlEscape(response("META_CLASS"))}　<b>座號：</b>${htmlEscape(response("META_SEAT"))}　<b>姓名：</b>${htmlEscape(response("META_NAME"))}</p><small>匯出時間：${htmlEscape(nowIso())}｜Session：${htmlEscape(state.sessionId)}</small><h2>回答</h2><table>${answerRows}</table>${drawings}<h2>完成資訊</h2><p>開始：${htmlEscape(state.startedAt)}<br>完成：${htmlEscape(state.completedAt || "尚未完成")}<br>操作事件：${state.actionLog.length} 筆</p></body></html>`;
  }

  function exportFile(type) {
    if (type === "csv") downloadBlob(exportCsv(), "text/csv;charset=utf-8", buildFilename("csv"));
    else if (type === "html") downloadBlob(exportHtml(), "text/html;charset=utf-8", buildFilename("html"));
    else downloadBlob(JSON.stringify(exportPayload(), null, 2), "application/json;charset=utf-8", buildFilename("json"));
    logEvent("file_downloaded", { format: type });
    showToast(`${type.toUpperCase()} 已下載。`);
  }

  $$('[data-export]').forEach((button) => button.addEventListener("click", () => exportFile(button.dataset.export)));
  $("#quick-download").addEventListener("click", () => exportFile("json"));
  $$('.nav-item').forEach((button) => button.addEventListener("click", () => showStage(Number(button.dataset.nav))));

  $("#menu-button").addEventListener("click", (event) => {
    const open = $("#lesson-nav").classList.toggle("is-open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
  });

  $("#reset-course").addEventListener("click", () => {
    if (!window.confirm("確定清除這台裝置上的第 2 節作答與繪圖嗎？此動作無法復原。")) return;
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  });

  function restoreLockedPrediction() {
    if (!state.predictionLocked) return;
    drawingPads["prediction-pad"].setLocked(true);
    $$('[data-qid^="L2_Q01_"]').forEach((element) => { element.disabled = true; });
    $('[data-clear-canvas="prediction-pad"]').disabled = true;
  }

  function initialize() {
    restoreFormValues();
    restoreLockedPrediction();
    setSimulationView(state.simulation.view || "screen", false);
    sim.setPlaying(state.simulation.playing !== false);
    sim.setLabels(Boolean(state.simulation.labels));
    $("#sim-labels").setAttribute("aria-pressed", String(Boolean(state.simulation.labels)));
    if (state.simulation.labels) $("#sim-labels").textContent = "隱藏亮紋與暗紋標示";
    if (state.completedAt) {$("#download-panel").hidden = false;$("#light-answer-key").hidden=false;}
    showStage(Math.min(state.currentStage, state.unlockedStage), { silent: true });
    if (state.startedAt) {
      $("#save-state").classList.add("is-saved");
      $("#save-state").lastChild.textContent = " 已儲存在本機";
    }
    bindFormPersistence();
    window.addEventListener("beforeunload", saveState);
  }

  initialize();
})();
