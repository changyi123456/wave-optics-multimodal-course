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
      reveals: { rope: false, water: false },
      responses: {},
      drawings: {},
      simulations: { rope: {}, water: {} },
      activitySubmissions: [],
      actionLog: []
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || saved.schemaVersion !== COURSE.schemaVersion) return blankState();
      return {
        ...blankState(),
        ...saved,
        reveals: { rope: false, water: false, ...(saved.reveals || {}) },
        responses: saved.responses || {},
        drawings: saved.drawings || {},
        simulations: { rope: {}, water: {}, ...(saved.simulations || {}) },
        activitySubmissions: Array.isArray(saved.activitySubmissions) ? saved.activitySubmissions : [],
        actionLog: Array.isArray(saved.actionLog) ? saved.actionLog : []
      };
    } catch (error) {
      return blankState();
    }
  }

  let state = loadState();
  let saveTimer = null;
  let toastTimer = null;
  let lastLoggedResponses = {};

  function logEvent(type, details = {}) {
    const event = {
      eventId: `EV-${String(state.actionLog.length + 1).padStart(5, "0")}`,
      timestamp: nowIso(),
      elapsedSeconds: state.startedAt ? Math.round((Date.now() - Date.parse(state.startedAt)) / 1000) : 0,
      stage: state.currentStage,
      activity: COURSE.stages[state.currentStage]?.title || "開始上課",
      type,
      details
    };
    state.actionLog.push(event);
    if (state.actionLog.length > 4000) state.actionLog = state.actionLog.slice(-4000);
    scheduleSave();
    return event;
  }

  function valueOf(qid) {
    return state.responses[qid] == null ? "" : String(state.responses[qid]);
  }

  function snapshotSimulations() {
    state.simulations.rope = {
      caseName: ropeSim.caseName,
      progress: ropeSim.progress,
      seen: clone(ropeSim.seen),
      captures: clone(ropeSim.captures)
    };
    state.simulations.water = {
      phase: waterSim.phase,
      playing: waterSim.playing,
      probe: waterSim.probe ? clone(waterSim.probe) : null,
      markers: clone(waterSim.markers),
      captures: clone(waterSim.captures),
      showGuides: waterSim.showGuides,
      viewMode: waterSim.viewMode
    };
  }

  function scheduleSave() {
    state.updatedAt = nowIso();
    const indicator = $("#save-state");
    indicator?.classList.remove("is-saved");
    if (indicator) indicator.lastChild.textContent = " 儲存中…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 220);
  }

  function saveState() {
    snapshotSimulations();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const indicator = $("#save-state");
      indicator?.classList.add("is-saved");
      if (indicator) indicator.lastChild.textContent = " 已儲存在本機";
    } catch (error) {
      const indicator = $("#save-state");
      if (indicator) indicator.lastChild.textContent = " 本機空間不足，請立即下載";
      showToast("本機儲存空間不足，請先下載目前紀錄。", true);
    }
  }

  function showToast(message, isError = false) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.style.background = isError ? "#8c3535" : "#0b403d";
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
  }

  function updateRangeOutput(qid, value) {
    const output = $(`[data-output-for="${qid}"]`);
    if (output) output.textContent = `${value}%`;
  }

  function restoreFormValues() {
    $$("[data-qid]").forEach((element) => {
      const qid = element.dataset.qid;
      if (Object.prototype.hasOwnProperty.call(state.responses, qid)) element.value = state.responses[qid];
      if (element.type === "range" && !Object.prototype.hasOwnProperty.call(state.responses, qid)) state.responses[qid] = element.value;
      updateRangeOutput(qid, element.value);
    });
    lastLoggedResponses = { ...state.responses };
  }

  function syncInputs() {
    $$("[data-qid]").forEach((element) => { state.responses[element.dataset.qid] = element.value; });
  }

  function logResponse(element) {
    const qid = element.dataset.qid;
    const value = element.value;
    state.responses[qid] = value;
    if (lastLoggedResponses[qid] !== value) {
      logEvent("answer_saved", {
        qid,
        length: value.length,
        value: element.tagName === "SELECT" || element.type === "range" ? value : undefined
      });
      lastLoggedResponses[qid] = value;
    }
  }

  function bindFormPersistence() {
    $$("[data-qid]").forEach((element) => {
      element.addEventListener("input", () => {
        state.responses[element.dataset.qid] = element.value;
        updateRangeOutput(element.dataset.qid, element.value);
        scheduleSave();
      });
      element.addEventListener("change", () => logResponse(element));
      element.addEventListener("blur", () => logResponse(element));
    });
  }

  class DrawingPad {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.qid = canvas.dataset.drawingQid;
      this.isWaterAB = canvas.classList.contains("water-ab-pad");
      this.drawing = false;
      this.last = null;
      this.locked = false;
      this.hasStudentStroke = Boolean(state.drawings[this.qid]);
      this.canvas.tabIndex = 0;
      this.bind();
      this.drawBase();
      if (state.drawings[this.qid]) this.restore(state.drawings[this.qid]);
    }

    drawBase() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      ctx.fillStyle = "#fbfcfa";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(118,145,138,.16)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      ctx.fillStyle = "#47645f";
      ctx.strokeStyle = "#8fa69f";
      ctx.lineWidth = 2.2;
      ctx.font = "800 15px system-ui";
      if (this.isWaterAB) {
        ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
        ctx.fillText("A 點作圖區", 18, 26);
        ctx.fillText("B 點作圖區", W / 2 + 18, 26);
        ctx.font = "700 12px system-ui";
        ctx.fillText("畫分波 1、分波 2 與合成位移", 18, 48);
        ctx.fillText("畫分波 1、分波 2 與合成位移", W / 2 + 18, 48);
        for (const start of [0, W / 2]) {
          ctx.beginPath(); ctx.moveTo(start + 18, H / 2); ctx.lineTo(start + W / 2 - 18, H / 2); ctx.stroke();
          ctx.fillText("平衡位置", start + 18, H / 2 - 9);
        }
      } else {
        ctx.beginPath(); ctx.moveTo(18, H / 2); ctx.lineTo(W - 18, H / 2); ctx.stroke();
        ctx.fillText("完全重疊時的合成波", 18, 26);
        ctx.fillText("平衡位置", 18, H / 2 - 10);
      }
    }

    restore(dataUrl) {
      const image = new Image();
      image.onload = () => this.ctx.drawImage(image, 0, 0, this.canvas.width, this.canvas.height);
      image.src = dataUrl;
    }

    bind() {
      const point = (event) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: (event.clientX - rect.left) * this.canvas.width / rect.width,
          y: (event.clientY - rect.top) * this.canvas.height / rect.height
        };
      };
      this.canvas.addEventListener("pointerdown", (event) => {
        if (this.locked) return;
        event.preventDefault();
        this.canvas.setPointerCapture(event.pointerId);
        this.drawing = true;
        this.last = point(event);
      });
      this.canvas.addEventListener("pointermove", (event) => {
        if (!this.drawing || this.locked) return;
        const next = point(event);
        this.ctx.beginPath();
        this.ctx.moveTo(this.last.x, this.last.y);
        this.ctx.lineTo(next.x, next.y);
        this.ctx.strokeStyle = "#16302d";
        this.ctx.lineWidth = 5;
        this.ctx.lineCap = "round";
        this.ctx.lineJoin = "round";
        this.ctx.stroke();
        this.last = next;
        this.hasStudentStroke = true;
      });
      const finish = () => {
        if (!this.drawing) return;
        this.drawing = false;
        state.drawings[this.qid] = this.canvas.toDataURL("image/png");
        logEvent("drawing_saved", { qid: this.qid, embeddedPng: true });
      };
      this.canvas.addEventListener("pointerup", finish);
      this.canvas.addEventListener("pointercancel", finish);
    }

    clear() {
      if (this.locked) return;
      this.hasStudentStroke = false;
      delete state.drawings[this.qid];
      this.drawBase();
      logEvent("drawing_cleared", { qid: this.qid });
    }

    setLocked(locked) {
      this.locked = locked;
      this.canvas.classList.toggle("is-locked", locked);
      this.canvas.setAttribute("aria-disabled", String(locked));
    }
  }

  const drawingPads = {};
  $$(".drawing-pad").forEach((canvas) => { drawingPads[canvas.id] = new DrawingPad(canvas); });
  $$(".clear-drawing").forEach((button) => button.addEventListener("click", () => drawingPads[button.dataset.canvasTarget]?.clear()));

  let ropeUpdate = null;
  let waterUpdate = null;
  const ropeSim = new window.RopeSuperpositionSim($("#rope-sim"), {
    onEvent: (type, details) => logEvent(type, details),
    onUpdate: (update) => { ropeUpdate = update; updateRopeUI(update); }
  });
  const waterSim = new window.WaterInterferenceSim($("#water-sim"), $("#probe-chart"), {
    onEvent: (type, details) => logEvent(type, details),
    onUpdate: (update) => { waterUpdate = update; updateWaterUI(update); }
  });
  ropeSim.restore(state.simulations.rope);
  waterSim.restore(state.simulations.water);
  if (!state.reveals.water) waterSim.pause();

  function updateRopeUI(update) {
    $("#rope-moment-label").textContent = update.moment;
    $$("[data-rope-case]").forEach((button) => {
      const active = button.dataset.ropeCase === update.caseName;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $("#rope-observation-status [data-check='constructive']").classList.toggle("is-done", update.seen.constructive);
    $("#rope-observation-status [data-check='destructive']").classList.toggle("is-done", update.seen.destructive);
    $("#rope-observation-status [data-check='after']").classList.toggle("is-done", update.seen.after);
  }

  function updateWaterUI(update) {
    if (update.probe) {
      $("#probe-coordinate").textContent = `(${update.probe.x.toFixed(3)}, ${update.probe.y.toFixed(3)})`;
      $("#probe-amplitude").textContent = update.probe.envelope.toFixed(3);
      $("#probe-current").textContent = update.probe.field.toFixed(3);
    } else {
      $("#probe-coordinate").textContent = "尚未選點";
      $("#probe-amplitude").textContent = "—";
      $("#probe-current").textContent = "—";
    }
    const hasLarge = update.markers.some((marker) => marker.type === "large");
    const hasNearZero = update.markers.some((marker) => marker.type === "nearZero");
    $("#water-observation-status [data-check='large']").classList.toggle("is-done", hasLarge);
    $("#water-observation-status [data-check='nearZero']").classList.toggle("is-done", hasNearZero);
    $$("[data-water-view]").forEach((button) => {
      const active = button.dataset.waterView === update.viewMode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $("#water-view-hint").textContent = update.viewMode === "3d"
      ? "拖曳可旋轉 3D 水面、滾輪可縮放；切換俯視圖可精確選點。"
      : "俯視圖顯示瞬時垂直位移；請點選位置並看右側一週期變化。";
    renderMarkerList(update.markers);
  }

  function renderMarkerList(markers) {
    const root = $("#marker-list");
    if (!markers.length) {
      root.innerHTML = "<p>尚未記下位置。</p>";
      return;
    }
    root.innerHTML = markers.map((marker) => `
      <div class="marker-item">
        <span><b>${escapeHtml(marker.id)}</b>　${marker.type === "large" ? "振幅最大" : "接近不動"}<small>(${marker.x}, ${marker.y}) · 依一週期曲線判斷</small></span>
        <button type="button" data-remove-marker="${escapeHtml(marker.id)}" aria-label="移除 ${escapeHtml(marker.id)}">×</button>
      </div>`).join("");
    $$("[data-remove-marker]", root).forEach((button) => button.addEventListener("click", () => waterSim.removeMarker(button.dataset.removeMarker)));
  }

  $$("[data-rope-case]").forEach((button) => button.addEventListener("click", () => ropeSim.setCase(button.dataset.ropeCase)));
  $("#rope-play").addEventListener("click", () => ropeSim.play());
  $("#rope-pause").addEventListener("click", () => ropeSim.pause());
  $$("[data-rope-moment]").forEach((button) => button.addEventListener("click", () => ropeSim.setMoment(button.dataset.ropeMoment)));
  $("#capture-rope").addEventListener("click", () => {
    if (ropeSim.captures.length >= 6) return showToast("繩波畫面最多保留 6 筆。", true);
    const item = ropeSim.capture();
    scheduleSave();
    showToast(`已保存 ${item.id}：${item.caseLabel}／${item.moment}`);
  });

  $("#water-play").addEventListener("click", () => waterSim.play());
  $("#water-pause").addEventListener("click", () => waterSim.pause());
  $("#water-step").addEventListener("click", () => waterSim.step());
  $$("[data-water-view]").forEach((button) => button.addEventListener("click", () => waterSim.setViewMode(button.dataset.waterView)));
  $("#mark-large").addEventListener("click", () => {
    const marker = waterSim.addMarker("large");
    if (!marker) return showToast("請先在水面上選一個位置。", true);
    scheduleSave();
    showToast(`已記下 ${marker.id}：振幅最大位置。`);
  });
  $("#mark-near-zero").addEventListener("click", () => {
    const marker = waterSim.addMarker("nearZero");
    if (!marker) return showToast("請先在水面上選一個位置。", true);
    scheduleSave();
    showToast(`已記下 ${marker.id}：接近不動位置。`);
  });
  function validatePrediction(kind) {
    const errors = [];
    if (kind === "rope") {
      if (!drawingPads["draw-rope-q1"].hasStudentStroke && !valueOf("L1_Q01_ROPE_DRAW_ALT").trim()) errors.push("請畫出完全重疊時的合成波，或用文字描述");
      if (!valueOf("L1_Q01_ROPE_AFTER").trim()) errors.push("請選擇通過後的預測");
      if (valueOf("L1_Q01_ROPE_REASON").trim().length < 6) errors.push("請寫出預測理由");
    } else {
      if (!drawingPads["draw-water-q4"].hasStudentStroke && !valueOf("L1_Q04_WATER_DRAW_ALT").trim()) errors.push("請畫出 A、B 點的疊加圖，或用文字描述");
      if (!valueOf("L1_Q04_WATER_A").trim() || !valueOf("L1_Q04_WATER_B").trim()) errors.push("請判斷 A、B 兩點的干涉性質");
      if (valueOf("L1_Q04_WATER_REASON").trim().length < 6) errors.push("請寫出 A、B 點的判斷理由");
    }
    return errors;
  }

  function lockPredictionUI(kind) {
    $$("[data-prediction='" + kind + "']").forEach((element) => { element.disabled = true; });
    const canvasId = kind === "rope" ? "draw-rope-q1" : "draw-water-q4";
    drawingPads[canvasId].setLocked(true);
    const clearButton = $("[data-canvas-target='" + canvasId + "']");
    if (clearButton) clearButton.disabled = true;
    const lockButton = kind === "rope" ? $("#lock-rope-prediction") : $("#lock-water-prediction");
    lockButton.disabled = true;
    lockButton.textContent = "預測已保留";
  }

  function revealActivity(kind, focus = true) {
    syncInputs();
    const errors = validatePrediction(kind);
    const validation = kind === "rope" ? $("#rope-prediction-validation") : $("#water-prediction-validation");
    if (errors.length) {
      validation.textContent = errors.join("；") + "。";
      logEvent("prediction_check_failed", { kind, errors });
      return;
    }
    validation.textContent = "";
    state.reveals[kind] = true;
    lockPredictionUI(kind);
    const reveal = kind === "rope" ? $("#rope-reveal") : $("#water-reveal");
    reveal.hidden = false;
    if (kind === "water") waterSim.play();
    logEvent("prediction_saved_and_simulation_opened", { kind });
    saveState();
    if (focus) reveal.scrollIntoView({ behavior: "smooth", block: "start" });
    showToast(kind === "rope" ? "Q1 已保留，繩波模擬已開啟。" : "Q4 已保留，3D 水波模擬已開啟。");
  }

  $("#lock-rope-prediction").addEventListener("click", () => revealActivity("rope"));
  $("#lock-water-prediction").addEventListener("click", () => revealActivity("water"));

  function validateStage(stageNumber) {
    syncInputs();
    const rule = COURSE.validation[stageNumber] || {};
    const errors = [];
    (rule.required || []).forEach((qid) => {
      const value = valueOf(qid).trim();
      if (!value) errors.push(`「${COURSE.questions[qid]?.label || qid}」尚未完成`);
      const min = rule.minLength?.[qid];
      if (value && min && value.length < min) errors.push(`「${COURSE.questions[qid]?.label || qid}」請再寫清楚一些`);
    });
    if (rule.drawingOrText) {
      const [drawingQid, altQid] = rule.drawingOrText;
      const pad = Object.values(drawingPads).find((item) => item.qid === drawingQid);
      if (!pad?.hasStudentStroke && !valueOf(altQid).trim()) errors.push("畫圖或替代文字尚未完成");
    }
    if (rule.reveal && !state.reveals[rule.reveal]) errors.push("請先保留預測並完成模擬操作");
    if (rule.simulation === "rope") {
      if (!ropeSim.seen.constructive) errors.push("請查看案例 A 的完全重疊");
      if (!ropeSim.seen.destructive) errors.push("請查看案例 B 的完全重疊");
      if (!ropeSim.seen.after) errors.push("請查看脈衝通過後");
    }
    if (rule.simulation === "water") {
      if (!waterSim.markers.some((marker) => marker.type === "large")) errors.push("請記下一個振幅最大的位置");
      if (!waterSim.markers.some((marker) => marker.type === "nearZero")) errors.push("請記下一個接近不動的位置");
    }
    return errors;
  }

  function updateNavigation() {
    $$(".stage-link").forEach((button) => {
      const stage = Number(button.dataset.targetStage);
      const unlocked = stage <= state.unlockedStage;
      button.disabled = !unlocked;
      button.classList.toggle("is-active", stage === state.currentStage);
      button.classList.toggle("is-complete", state.completedStages.includes(stage));
      const lock = $(".lock-icon", button);
      if (lock) lock.textContent = unlocked ? (state.completedStages.includes(stage) ? "✓" : "") : "鎖";
    });
    $$("#progress-dots li").forEach((item) => {
      const stage = Number(item.dataset.progress);
      item.classList.toggle("is-complete", state.completedStages.includes(stage));
      item.classList.toggle("is-current", stage === state.currentStage);
    });
    const progress = state.completedStages.includes(3) ? 100 : Math.min(100, state.currentStage / 3 * 100);
    $("#progress-fill").style.width = `${progress}%`;
  }

  function goToStage(stageNumber) {
    if (stageNumber > state.unlockedStage) return showToast("請先完成前面的活動。", true);
    state.currentStage = stageNumber;
    $$(".lesson-stage").forEach((section) => {
      const visible = Number(section.dataset.stage) === stageNumber;
      section.hidden = !visible;
      section.classList.toggle("is-visible", visible);
    });
    updateNavigation();
    logEvent("activity_opened", { stage: stageNumber, title: COURSE.stages[stageNumber].title });
    scheduleSave();
    $("#lesson-main").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function recordSubmission(stageNumber) {
    const qids = Object.keys(COURSE.questions).filter((qid) => COURSE.questions[qid].stage === stageNumber);
    state.activitySubmissions.push({
      stage: stageNumber,
      title: COURSE.stages[stageNumber].title,
      submittedAt: nowIso(),
      responseIds: qids,
      responseSnapshot: Object.fromEntries(qids.map((qid) => [qid, state.responses[qid] ?? (state.drawings[qid] ? "[drawing stored]" : "")]))
    });
  }

  function completeStage(stageNumber) {
    const errors = validateStage(stageNumber);
    const validation = $("#validation-" + stageNumber);
    if (errors.length) {
      validation.textContent = errors.join("；") + "。";
      logEvent("activity_check_failed", { stage: stageNumber, errors });
      return;
    }
    validation.textContent = "";
    if (!state.completedStages.includes(stageNumber)) state.completedStages.push(stageNumber);
    recordSubmission(stageNumber);
    logEvent("activity_completed", { stage: stageNumber, title: COURSE.stages[stageNumber].title });
    if (stageNumber < 3) {
      state.unlockedStage = Math.max(state.unlockedStage, stageNumber + 1);
      saveState();
      goToStage(stageNumber + 1);
      showToast(`已完成「${COURSE.stages[stageNumber].title}」。`);
    } else {
      state.completedAt = nowIso();
      $("#completion-panel").hidden = false;
      updateExportAudit();
      saveState();
      updateNavigation();
      showToast("第 1 節已完成，請下載繳交檔案。");
    }
  }

  $("#start-course").addEventListener("click", () => {
    const errors = validateStage(0);
    if (errors.length) {
      $("#validation-0").textContent = "請先填寫學生代碼。";
      return;
    }
    $("#validation-0").textContent = "";
    state.startedAt ||= nowIso();
    if (!state.completedStages.includes(0)) state.completedStages.push(0);
    state.unlockedStage = Math.max(state.unlockedStage, 1);
    recordSubmission(0);
    logEvent("lesson_started", { studentCodeProvided: true });
    saveState();
    goToStage(1);
  });
  $$(".complete-stage").forEach((button) => button.addEventListener("click", () => completeStage(Number(button.dataset.completeStage))));
  $$(".stage-link").forEach((button) => button.addEventListener("click", () => goToStage(Number(button.dataset.targetStage))));

  $("#toggle-menu").addEventListener("click", () => {
    const nav = $("#lesson-nav");
    nav.classList.toggle("is-open");
    $("#toggle-menu").setAttribute("aria-expanded", String(nav.classList.contains("is-open")));
  });
  $("#reset-course").addEventListener("click", () => {
    if (!confirm("要清除這台裝置上的第 1 節回答、畫圖與操作紀錄嗎？")) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character]));
  }

  function filenameBase() {
    const className = valueOf("META_CLASS").trim() || "未填班級";
    const code = valueOf("META_STUDENT_CODE").trim() || "未填代碼";
    const date = new Date().toISOString().slice(0, 10);
    return `${date}_${className}_${code}_第1節波的疊加與水波干涉`.replace(/[\\/:*?"<>|\s]+/g, "_");
  }

  function buildPayload() {
    syncInputs();
    snapshotSimulations();
    return {
      exportFormat: "physics-lesson-logfile",
      exportVersion: "3.0.0",
      exportedAt: nowIso(),
      course: {
        schemaVersion: COURSE.schemaVersion,
        resourceId: COURSE.resourceId,
        resourceVersion: COURSE.resourceVersion,
        title: COURSE.title,
        durationMinutes: COURSE.durationMinutes,
        activities: COURSE.stages
      },
      learner: {
        class: valueOf("META_CLASS"),
        seat: valueOf("META_SEAT"),
        studentCode: valueOf("META_STUDENT_CODE"),
        name: valueOf("META_NAME")
      },
      session: {
        sessionId: state.sessionId,
        startedAt: state.startedAt,
        updatedAt: state.updatedAt,
        completedAt: state.completedAt,
        completedActivities: clone(state.completedStages),
        predictionsSaved: clone(state.reveals)
      },
      answers: Object.fromEntries(Object.entries(COURSE.questions).map(([qid, meta]) => [qid, {
        label: meta.label,
        worksheet: meta.worksheet,
        value: meta.type === "drawing" ? (state.drawings[qid] ? "[PNG drawing stored in drawings]" : "") : (state.responses[qid] ?? "")
      }])),
      drawings: clone(state.drawings),
      savedFrames: {
        rope: clone(ropeSim.captures),
        water: clone(waterSim.captures)
      },
      selectedWaterPositions: clone(waterSim.markers),
      simulationState: clone(state.simulations),
      activitySubmissions: clone(state.activitySubmissions),
      actionLog: clone(state.actionLog),
      modelNotes: [
        "Rope simulation represents ideal one-dimensional linear transverse-wave displacement and ignores damping, reflection, dispersion, and end effects.",
        "Water simulation uses equal-amplitude, coherent, in-phase point sources and ignores boundary reflection, damping, geometrical spreading, depth variation, and nonlinear effects.",
        "The 3D water surface and top-down view render the same displacement field. Lighting and colour are visual aids, not measured light intensity."
      ]
    };
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadJson() {
    saveState();
    const payload = buildPayload();
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }), `${filenameBase()}_logfile.json`);
    logEvent("file_downloaded", { format: "json" });
  }

  function csvEscape(value) {
    const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  }

  function downloadCsv() {
    const rows = [["record_type", "timestamp", "activity", "id", "label", "value_or_details"]];
    Object.entries(COURSE.questions).forEach(([qid, meta]) => {
      const value = meta.type === "drawing" ? (state.drawings[qid] ? "[PNG drawing in JSON logfile]" : "") : (state.responses[qid] ?? "");
      rows.push(["answer", state.updatedAt, COURSE.stages[meta.stage].title, qid, meta.label, value]);
    });
    state.actionLog.forEach((event) => rows.push(["action", event.timestamp, event.activity, event.eventId, event.type, event.details]));
    const csv = "\ufeff" + rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${filenameBase()}_回答與操作摘要.csv`);
    logEvent("file_downloaded", { format: "csv" });
  }

  function reportImage(dataUrl, alt) {
    return dataUrl ? `<img src="${dataUrl}" alt="${escapeHtml(alt)}">` : "<p>未作圖</p>";
  }

  function downloadReport() {
    const answers = Object.entries(COURSE.questions).filter(([qid]) => !qid.startsWith("META_")).map(([qid, meta]) => {
      const content = meta.type === "drawing"
        ? reportImage(state.drawings[qid], meta.label)
        : `<p>${escapeHtml(state.responses[qid] || "未作答").replace(/\n/g, "<br>")}</p>`;
      return `<section><h2>${escapeHtml(meta.worksheet)}｜${escapeHtml(meta.label)}</h2>${content}</section>`;
    }).join("");
    const frames = [...ropeSim.captures, ...waterSim.captures].map((item) => `<figure>${reportImage(item.imagePngDataUrl, `${item.id} 保存畫面`)}<figcaption>${escapeHtml(item.id)}｜${escapeHtml(item.caseLabel || item.view || item.source)}｜${escapeHtml(item.capturedAt)}</figcaption></figure>`).join("");
    const html = `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>${escapeHtml(filenameBase())}</title><style>@page{size:A4;margin:16mm}body{font-family:"Noto Sans TC","PingFang TC",sans-serif;color:#17322e;line-height:1.55;max-width:900px;margin:auto}header{border-bottom:4px solid #17675e;margin-bottom:24px}h1{font-size:24px;margin-bottom:4px}h2{font-size:16px;color:#0e4f4a;margin:24px 0 8px}section{break-inside:avoid;border-bottom:1px solid #cddbd6;padding-bottom:12px}img{max-width:100%;border:1px solid #cddbd6;border-radius:8px}figure{break-inside:avoid;margin:18px 0}figcaption{font-size:11px;color:#5b726b}.meta{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;font-size:12px}.note{padding:10px;background:#edf4f1}</style></head><body><header><p>干涉與繞射 · 第1節</p><h1>波的疊加與水波干涉｜個人作答報告</h1><div class="meta"><span>班級：${escapeHtml(valueOf("META_CLASS"))}</span><span>座號：${escapeHtml(valueOf("META_SEAT"))}</span><span>學生代碼：${escapeHtml(valueOf("META_STUDENT_CODE"))}</span><span>姓名：${escapeHtml(valueOf("META_NAME"))}</span><span>開始：${escapeHtml(state.startedAt || "—")}</span><span>完成：${escapeHtml(state.completedAt || "尚未完成")}</span></div></header><p class="note">本報告由離線教材在目前裝置產生；完整操作紀錄請以 JSON logfile 為準。</p>${answers}<h2>保存的模擬畫面</h2>${frames || "<p>尚未保存畫面。</p>"}</body></html>`;
    downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${filenameBase()}_可列印作答報告.html`);
    logEvent("file_downloaded", { format: "html" });
  }

  function updateExportAudit() {
    $("#export-audit").textContent = `資料摘要：Q1–Q8 已完成 · 繩波畫面 ${ropeSim.captures.length} 筆 · 水波標記 ${waterSim.markers.length} 筆 · 操作紀錄 ${state.actionLog.length} 筆。`;
  }

  $("#download-progress").addEventListener("click", downloadJson);
  $("#download-json").addEventListener("click", downloadJson);
  $("#download-csv").addEventListener("click", downloadCsv);
  $("#download-report").addEventListener("click", downloadReport);

  restoreFormValues();
  bindFormPersistence();
  if (state.reveals.rope) revealActivity("rope", false);
  if (state.reveals.water) revealActivity("water", false);
  $$(".lesson-stage").forEach((section) => {
    const visible = Number(section.dataset.stage) === state.currentStage;
    section.hidden = !visible;
    section.classList.toggle("is-visible", visible);
  });
  if (state.completedAt) {
    $("#completion-panel").hidden = false;
    updateExportAudit();
  }
  updateNavigation();
  updateRopeUI(ropeUpdate);
  updateWaterUI(waterUpdate);
  if (state.startedAt) {
    const indicator = $("#save-state");
    indicator.classList.add("is-saved");
    indicator.lastChild.textContent = " 已儲存在本機";
  }
})();
