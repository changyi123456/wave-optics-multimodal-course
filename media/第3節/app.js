(() => {
  "use strict";

  const COURSE = {
    schemaVersion: "4.0.0",
    resourceId: "interference-diffraction-lesson-3",
    resourceVersion: "2026.11.26-inquiry-v4.0",
    title: "第3節｜光的繞射與生活應用",
    subject: "高中物理",
    durationMinutes: 50,
    stages: [
      { id: 0, phase: "setup", title: "開始上課", minutes: "約 3 分" },
      { id: 1, phase: "diffraction", title: "活動一：單狹縫繞射", minutes: "3–25 分" },
      { id: 2, phase: "thin-film", title: "活動二：薄膜干涉", minutes: "25–38 分" },
      { id: 3, phase: "world", title: "活動三：生活應用與統整", minutes: "38–50 分" }
    ],
    questions: {
  "META_CLASS": {
    "label": "班級",
    "stage": 0,
    "worksheet": "基本資料"
  },
  "META_SEAT": {
    "label": "座號",
    "stage": 0,
    "worksheet": "基本資料"
  },
  "META_STUDENT_CODE": {
    "label": "學生代碼 必填",
    "stage": 0,
    "worksheet": "基本資料"
  },
  "META_NAME": {
    "label": "姓名（可留白）",
    "stage": 0,
    "worksheet": "基本資料"
  },
  "D_Q1_NOTICE": {
    "label": "遮住下方整理文字，先描述中央及兩側亮紋各一項特徵",
    "stage": 1,
    "worksheet": "Q1"
  },
  "D_Q1_QUESTION": {
    "label": "由觀察訂定問題：一條窄縫為何形成超出幾何直線投影、且有明暗變化的圖樣？你要追問哪一點？",
    "stage": 1,
    "worksheet": "Q1"
  },
  "D_Q2_PLAN": {
    "label": "比較單狹縫與雙狹縫代表圖樣時，要看哪些特徵？要固定什麼比較方式？",
    "stage": 1,
    "worksheet": "Q2a"
  },
  "D_Q2_COMPARE": {
    "label": "我的觀察",
    "stage": 1,
    "worksheet": "Q2b"
  },
  "D_Q3_MODEL": {
    "label": "從連續次波源分布與疊加，說明不同方向可增強或減弱；引用Q2一項具體圖樣特徵",
    "stage": 1,
    "worksheet": "Q3"
  },
  "D_Q3_LIMIT": {
    "label": "我對Q1問題的結論；目前固定圖樣尚不能驗證的條件或趨勢",
    "stage": 1,
    "worksheet": "Q3"
  },
  "D_Q4_INTERFERENCE": {
    "label": "從前兩節課我已經知道：兩列波在同一位置重疊時，會發生什麼現象？",
    "stage": 2,
    "worksheet": "Q4"
  },
  "D_Q4_SURFACES": {
    "label": "從示意圖可知，白光照到薄膜後，會形成來自哪兩個表面的反射光？",
    "stage": 2,
    "worksheet": "Q4"
  },
  "D_Q4_RESULT": {
    "label": "因此，肥皂膜上的色彩可理解為不同波長受到哪些不同影響的結果？",
    "stage": 2,
    "worksheet": "Q4"
  },
  "D_Q4_LIMIT": {
    "label": "單看肥皂膜照片，能否確定膜厚與材料？哪些是直接觀察、哪些要靠兩束反射光模型推論？",
    "stage": 2,
    "worksheet": "Q4"
  },
  "D_Q5_WAVE_EVIDENCE": {
    "label": "① 干涉與繞射都顯示＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿，因此能支持光具有波動性。",
    "stage": 3,
    "worksheet": "Q5"
  },
  "D_Q5_REFLECTION": {
    "label": "② 三節課中，哪一個觀察或模擬最改變你的想法？原本我以為＿＿＿＿；現在我知道＿＿＿＿。",
    "stage": 3,
    "worksheet": "Q5"
  },
  "D_Q5_PEER": {
    "label": "同學的一項質疑（獨學時，自己提出一項反問）；我回到哪張照片／模型，保留或修訂什麼？",
    "stage": 3,
    "worksheet": "Q5"
  }
}
  };
  const STORAGE_KEY = `${COURSE.resourceId}:${COURSE.schemaVersion}`;
  const LESSON_ID = COURSE.resourceId;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const nowIso = () => new Date().toISOString();
  const safeId = () => (crypto.randomUUID ? crypto.randomUUID() : `session-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const clone = (value) => JSON.parse(JSON.stringify(value));

  const blankState = () => {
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
      responses: {},
      drawings: {},
      simulations: {
        pattern: { mode: "single" },
        thinFilm: { playing: false, labels: true }
      },
      activitySubmissions: [],
      actionLog: []
    };
  };

  let state = blankState();
  let saveTimer = 0;
  let toastTimer = 0;
  let lastResponseSnapshot = {};

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.resourceId === LESSON_ID && saved.schemaVersion === COURSE.schemaVersion) {
        state = {
          ...blankState(),
          ...saved,
          completedStages: Array.isArray(saved.completedStages) ? saved.completedStages : [],
          responses: saved.responses || {},
          drawings: saved.drawings || {},
          simulations: {
            pattern: { mode: "single", ...(saved.simulations?.pattern || {}) },
            thinFilm: { playing: false, labels: true, ...(saved.simulations?.thinFilm || {}) }
          },
          activitySubmissions: Array.isArray(saved.activitySubmissions) ? saved.activitySubmissions : [],
          actionLog: Array.isArray(saved.actionLog) ? saved.actionLog : []
        };
      }
    } catch (_) {
      state = blankState();
    }
    lastResponseSnapshot = { ...state.responses };
  }

  function logEvent(type, details = {}) {
    const event = {
      eventId: `EV-${String(state.actionLog.length + 1).padStart(5, "0")}`,
      timestamp: nowIso(),
      elapsedSeconds: state.startedAt ? Math.max(0, Math.round((Date.now() - Date.parse(state.startedAt)) / 1000)) : 0,
      stage: state.currentStage,
      activity: COURSE.stages[state.currentStage]?.title || "開始上課",
      type,
      details
    };
    state.actionLog.push(event);
    if (state.actionLog.length > 4000) state.actionLog = state.actionLog.slice(-4000);
    return event;
  }

  document.addEventListener("inquiry-return",e=>{logEvent("inquiry_return",e.detail);saveState();});
  function saveState(immediate = false) {
    clearTimeout(saveTimer);
    const save = () => {
      state.updatedAt = nowIso();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        const indicator = $("#save-state");
        indicator.classList.add("is-saved");
        indicator.lastChild.textContent = "已儲存於本機";
      } catch (_) {
        showToast("本機儲存空間不足，請立即下載目前紀錄。", true);
      }
    };
    if (immediate) save(); else saveTimer = window.setTimeout(save, 260);
  }

  function showToast(message, isError = false) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.style.background = isError ? "#8f3737" : "#0b403d";
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  function setAnswer(qid, value, source = "form") {
    state.responses[qid] = value;
    if (JSON.stringify(lastResponseSnapshot[qid]) !== JSON.stringify(value)) {
      logEvent("answer_saved", {
        qid,
        source,
        length: Array.isArray(value) ? value.length : String(value).length,
        value: source === "select" || source === "radio" || source === "checkbox" ? value : undefined
      });
      lastResponseSnapshot[qid] = clone(value);
    }
    saveState();
  }

  function restoreInputs() {
    $$('[data-qid]').forEach((input) => {
      const qid = input.dataset.qid;
      const value = state.responses[qid];
      if (value === undefined) return;
      if (input.type === "radio" || input.type === "checkbox") input.checked = input.value === value || (Array.isArray(value) && value.includes(input.value));
      else input.value = value;
    });
  }

  function bindInputs() {
    const delayed = new Map();
    $$('[data-qid]').forEach((input) => {
      const commit = () => {
        const qid = input.dataset.qid;
        if (input.type === "radio") {
          if (input.checked) setAnswer(qid, input.value, "radio");
        }
        else if (input.type === "checkbox") {
          const checked = $$(`[data-qid="${qid}"]:checked`).map((item) => item.value);
          setAnswer(qid, checked, "checkbox");
        } else setAnswer(qid, input.value, input.tagName === "SELECT" ? "select" : "form");
      };
      if (input.tagName === "SELECT" || input.type === "radio" || input.type === "checkbox") input.addEventListener("change", commit);
      else {
        input.addEventListener("input", () => {
          state.responses[input.dataset.qid] = input.value;
          saveState();
          clearTimeout(delayed.get(input));
          delayed.set(input, window.setTimeout(commit, 700));
        });
        input.addEventListener("blur", commit);
      }
    });
  }

  function showStage(index, record = true) {
    if (index > state.unlockedStage) return;
    $$(".lesson-stage").forEach((stage, i) => {
      const visible = i === index;
      stage.hidden = !visible;
      stage.classList.toggle("is-visible", visible);
    });
    $$(".nav-item").forEach((button, i) => button.classList.toggle("is-current", i === index));
    state.currentStage = index;
    $("#progress-fill").style.width = `${Math.max(4, (index / 3) * 100)}%`;
    $("#lesson-nav").classList.remove("is-open");
    $("#menu-button").setAttribute("aria-expanded", "false");
    if (record) {
      logEvent("activity_opened", { stage: index, title: COURSE.stages[index].title });
      saveState(true);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    $("#lesson-main").focus({ preventScroll: true });
  }

  function unlockStage(index) {
    state.unlockedStage = Math.max(state.unlockedStage, index);
    $$(".nav-item").forEach((button, i) => { button.disabled = i > state.unlockedStage; });
    saveState(true);
  }

  function answerValue(qid) {
    const value = state.responses[qid];
    return typeof value === "string" ? value.trim() : value;
  }

  function recordSubmission(stage) {
    const qids = Object.keys(COURSE.questions).filter((qid) => COURSE.questions[qid].stage === stage);
    state.activitySubmissions.push({
      stage,
      title: COURSE.stages[stage].title,
      submittedAt: nowIso(),
      responseIds: qids,
      responseSnapshot: Object.fromEntries(qids.map((qid) => [qid, state.responses[qid] ?? ""]))
    });
    if (!state.completedStages.includes(stage)) state.completedStages.push(stage);
  }

  function requireAnswers(qids, validationId, message) {
    const missing = qids.some((qid) => {
      const value = answerValue(qid);
      return value === undefined || value === "" || (Array.isArray(value) && value.length === 0);
    });
    const target = $(validationId);
    target.textContent = missing ? message : "";
    return !missing;
  }

  function bindNavigation() {
    $$(".nav-item").forEach((button) => button.addEventListener("click", () => showStage(Number(button.dataset.nav))));
    $("#menu-button").addEventListener("click", () => {
      const nav = $("#lesson-nav");
      const open = nav.classList.toggle("is-open");
      $("#menu-button").setAttribute("aria-expanded", String(open));
    });

    $("#start-course").addEventListener("click", () => {
      if (!answerValue("META_STUDENT_CODE")) {
        $("#validation-0").textContent = "請先填寫學生代碼，再開始活動。";
        logEvent("activity_check_failed", { stage: 0, errors: ["META_STUDENT_CODE"] });
        $('[data-qid="META_STUDENT_CODE"]').focus();
        return;
      }
      $("#validation-0").textContent = "";
      state.startedAt ||= nowIso();
      recordSubmission(0);
      unlockStage(1);
      logEvent("lesson_started", { studentCodeProvided: true });
      showStage(1);
    });

    $("#complete-diffraction").addEventListener("click", () => {
      if (!requireAnswers(["D_Q1_NOTICE", "D_Q1_QUESTION", "D_Q2_PLAN", "D_Q2_COMPARE", "D_Q3_MODEL", "D_Q3_LIMIT"], "#validation-1", "請完成Q1–Q3的觀察、規劃、比較與結論。")) {
        logEvent("activity_check_failed", { stage: 1, missingFields: ["D_Q1_NOTICE", "D_Q1_QUESTION", "D_Q2_PLAN", "D_Q2_COMPARE", "D_Q3_MODEL", "D_Q3_LIMIT"] });
        saveState(true);
        return;
      }
      recordSubmission(1);
      unlockStage(2);
      logEvent("activity_completed", { stage: 1, title: COURSE.stages[1].title });
      showStage(2);
    });

    $("#complete-film").addEventListener("click", () => {
      const qids = ["D_Q4_INTERFERENCE", "D_Q4_SURFACES", "D_Q4_RESULT", "D_Q4_LIMIT"];
      if (!requireAnswers(qids, "#validation-2", "請完成Q4的薄膜模型推論與資料限制。")) {
        logEvent("activity_check_failed", { stage: 2, missingFields: qids.filter((qid) => !answerValue(qid)) });
        saveState(true);
        return;
      }
      recordSubmission(2);
      unlockStage(3);
      logEvent("activity_completed", { stage: 2, title: COURSE.stages[2].title });
      showStage(3);
    });

    $("#complete-course").addEventListener("click", () => {
      const required = ["D_Q5_WAVE_EVIDENCE", "D_Q5_REFLECTION", "D_Q5_PEER"];
      if (!requireAnswers(required, "#validation-3", "請先完成 Q5 的物理統整與三節課反思。")) {
        logEvent("activity_check_failed", { stage: 3, missingFields: required.filter((qid) => !answerValue(qid)) });
        saveState(true);
        return;
      }
      state.completedAt = nowIso();
      recordSubmission(3);
      logEvent("activity_completed", { stage: 3, title: COURSE.stages[3].title });
      saveState(true);
      $("#download-panel").hidden = false;
      $("#download-panel").scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("第三節完成，請下載完整學習紀錄。")
    });
  }

  function safeFilePart(value) {
    return String(value || "student").trim().replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 36) || "student";
  }

  function downloadBlob(filename, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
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
        activities: clone(COURSE.stages)
      },
      learner: {
        class: answerValue("META_CLASS") || "",
        seat: answerValue("META_SEAT") || "",
        studentCode: answerValue("META_STUDENT_CODE") || "",
        name: answerValue("META_NAME") || ""
      },
      session: {
        sessionId: state.sessionId,
        startedAt: state.startedAt,
        updatedAt: state.updatedAt,
        completedAt: state.completedAt,
        completedActivities: clone(state.completedStages),
        predictionsSaved: {}
      },
      answers: Object.fromEntries(Object.entries(COURSE.questions).map(([qid, meta]) => [qid, {
        label: meta.label,
        worksheet: meta.worksheet,
        value: state.responses[qid] ?? ""
      }])),
      drawings: {},
      savedFrames: {},
      selectedWaterPositions: [],
      simulationState: clone(state.simulations),
      activitySubmissions: clone(state.activitySubmissions),
      actionLog: clone(state.actionLog),
      modelNotes: [
        "The single-slit and double-slit pattern graphics are idealized qualitative displays, not direct measurements of intensity.",
        "The Huygens and thin-film animations are explanatory models; drawn arrows and wavelets are not directly visible light paths."
      ]
    };
  }

  function csvEscape(value) {
    const text = Array.isArray(value) ? value.join("；") : String(value ?? "");
    return `"${text.replaceAll('"', '""')}"`;
  }

  function exportJSON() {
    const id = safeFilePart(state.responses.META_STUDENT_CODE);
    downloadBlob(`第3節_光的繞射與生活應用_${id}.json`, JSON.stringify(exportPayload(), null, 2), "application/json;charset=utf-8");
  }

  function exportCSV() {
    const id = safeFilePart(state.responses.META_STUDENT_CODE);
    const rows = [["record_type", "timestamp", "activity", "id", "label", "value_or_details"]];
    Object.entries(COURSE.questions).forEach(([qid, meta]) => rows.push(["answer", state.updatedAt, COURSE.stages[meta.stage].title, qid, meta.label, state.responses[qid] ?? ""]));
    state.actionLog.forEach((event) => rows.push(["action", event.timestamp, event.activity, event.eventId, event.type, JSON.stringify(event.details)]));
    const csv = "\ufeff" + rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    downloadBlob(`第3節_回答_${id}.csv`, csv, "text/csv;charset=utf-8");
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function exportHTML() {
    const id = safeFilePart(state.responses.META_STUDENT_CODE);
    const answerRows = Object.entries(COURSE.questions).map(([qid, meta]) => `<tr><th>${escapeHTML(meta.worksheet)}｜${escapeHTML(meta.label)}</th><td>${escapeHTML(Array.isArray(state.responses[qid]) ? state.responses[qid].join("；") : (state.responses[qid] ?? "")).replaceAll("\n", "<br>")}</td></tr>`).join("");
    const html = `<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8"><title>第三節學習紀錄</title><style>body{max-width:900px;margin:36px auto;padding:0 24px;color:#17312e;font:16px/1.65 system-ui,sans-serif}h1{border-bottom:5px solid #df6b4f;padding-bottom:12px}table{width:100%;border-collapse:collapse}th,td{padding:10px;border:1px solid #b9cec7;text-align:left;vertical-align:top}th{width:34%;background:#e7f2ee}small{color:#60736f}</style><h1>第3節｜光的繞射與生活應用</h1><p><small>匯出時間：${escapeHTML(new Date().toLocaleString("zh-TW"))}</small></p><table>${answerRows}</table></html>`;
    downloadBlob(`第3節_列印紀錄_${id}.html`, html, "text/html;charset=utf-8");
  }

  function bindExports() {
    const download = (type) => {
      if (type === "json") exportJSON();
      if (type === "csv") exportCSV();
      if (type === "html") exportHTML();
      logEvent("file_downloaded", { format: type });
      saveState(true);
      showToast(`${type.toUpperCase()} 已下載。`);
    };
    $("#quick-download").addEventListener("click", () => download("json"));
    $$('[data-export]').forEach((button) => button.addEventListener("click", () => download(button.dataset.export)));
  }

  function bindReset() {
    $("#reset-course").addEventListener("click", () => {
      if (!window.confirm("確定要清除第三節在本機的全部回答並重新開始嗎？")) return;
      localStorage.removeItem(STORAGE_KEY);
      window.location.reload();
    });
  }

  function bindLightbox() {
    const lightbox = $("#lightbox");
    const image = $("#lightbox-image");
    const caption = $("#lightbox-caption");
    const close = () => { lightbox.hidden = true; image.removeAttribute("src"); document.body.style.overflow = ""; };
    $$('[data-lightbox]').forEach((figure) => {
      figure.tabIndex = 0;
      const open = () => {
        image.src = figure.dataset.lightbox;
        image.alt = $("img", figure)?.alt || "放大照片";
        caption.textContent = $("figcaption", figure)?.textContent?.replace("點圖放大", "").trim() || "";
        lightbox.hidden = false;
        document.body.style.overflow = "hidden";
        $("#lightbox-close").focus();
      };
      figure.addEventListener("click", open);
      figure.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } });
    });
    $("#lightbox-close").addEventListener("click", close);
    lightbox.addEventListener("click", (event) => { if (event.target === lightbox) close(); });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !lightbox.hidden) close(); });
  }

  function fitCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    return { ctx: canvas.getContext("2d"), W: canvas.width, H: canvas.height, scaleX: canvas.width / Math.max(rect.width, 1) };
  }

  class PatternCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.mode = "single";
      this.draw();
    }

    intensity(dx) {
      const envelopeArg = dx / 46;
      const envelope = Math.abs(envelopeArg) < 0.001 ? 1 : Math.pow(Math.sin(envelopeArg) / envelopeArg, 2);
      if (this.mode === "single") return envelope;
      return envelope * Math.pow(Math.cos(dx * .071), 2);
    }

    setMode(mode) {
      this.mode = mode;
      this.draw();
    }

    draw() {
      const { ctx } = this;
      const W = this.canvas.width;
      const H = this.canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#071513";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#b7d4ce";
      ctx.font = "700 22px sans-serif";
      ctx.fillText("面向屏幕看到的理想化明暗圖樣", 42, 42);
      const left = 56;
      const right = W - 56;
      const center = (left + right) / 2;
      const stripTop = 78;
      const stripHeight = 185;
      ctx.fillStyle = "#020605";
      ctx.fillRect(left, stripTop, right - left, stripHeight);
      for (let x = left; x <= right; x += 2) {
        const I = this.intensity(x - center);
        const hue = this.mode === "single" ? "78,137,255" : "255,99,73";
        ctx.fillStyle = `rgba(${hue},${Math.min(.98, .04 + I * .96)})`;
        const height = 62 + I * 110;
        ctx.fillRect(x, stripTop + (stripHeight - height) / 2, 2.4, height);
      }
      ctx.fillStyle = "#b7d4ce";
      ctx.font = "18px sans-serif";
      ctx.fillText("中央", center - 22, H - 20);
    }
  }

  class HuygensCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.phase = 0;
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.animate = this.animate.bind(this);
      requestAnimationFrame(this.animate);
    }

    panel(x, y, w, h, title, mode) {
      const c = this.ctx;
      c.save();
      c.beginPath(); c.roundRect(x, y, w, h, 18); c.clip();
      c.fillStyle = "#f8fbfa"; c.fillRect(x, y, w, h);
      c.strokeStyle = "#bdd1ca"; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      c.fillStyle = "#173c38"; c.font = "800 24px sans-serif"; c.fillText(title, x + 24, y + 38);
      const wallX = x + 154;
      const centerY = y + h / 2 + 18;
      c.fillStyle = "#174e48";
      c.fillRect(wallX - 12, y + 66, 24, h - 102);
      const sources = mode === "double" ? [centerY - 58, centerY + 58] : Array.from({ length: 9 }, (_, i) => centerY - 76 + i * 19);
      c.clearRect(wallX - 14, centerY - (mode === "double" ? 76 : 91), 28, mode === "double" ? 152 : 182);
      sources.forEach((sy) => {
        c.fillStyle = "#df6b4f"; c.beginPath(); c.arc(wallX, sy, 5.5, 0, Math.PI * 2); c.fill();
        for (let ring = 0; ring < 5; ring += 1) {
          const radius = 30 + ring * 48 + (this.phase % 48);
          c.strokeStyle = `rgba(223,107,79,${.42 - ring * .045})`;
          c.lineWidth = 2;
          c.beginPath(); c.arc(wallX, sy, radius, -Math.PI / 2, Math.PI / 2); c.stroke();
        }
      });
      c.fillStyle = "#365d57"; c.font = "700 18px sans-serif";
      c.fillText(mode === "double" ? "兩個分立次波源" : "狹縫內連續分布的次波源", x + 36, y + h - 30);
      c.restore();
    }

    draw() {
      const c = this.ctx; const W = this.canvas.width; const H = this.canvas.height;
      c.clearRect(0, 0, W, H); c.fillStyle = "#edf4f1"; c.fillRect(0, 0, W, H);
      this.panel(24, 24, W / 2 - 36, H - 48, "雙狹縫", "double");
      this.panel(W / 2 + 12, 24, W / 2 - 36, H - 48, "單狹縫", "single");
    }

    animate() {
      if (!this.reduced) this.phase = (this.phase + .55) % 48;
      this.draw();
      requestAnimationFrame(this.animate);
    }
  }

  class ThinFilmCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.time = 0;
      this.playing = false;
      this.labels = true;
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.animate = this.animate.bind(this);
      requestAnimationFrame(this.animate);
    }

    drawArrow(points, color, width = 6) {
      const c = this.ctx;
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath(); c.moveTo(points[0][0], points[0][1]); points.slice(1).forEach(([x,y]) => c.lineTo(x,y)); c.stroke();
      const [x2,y2] = points.at(-1); const [x1,y1] = points.at(-2); const a = Math.atan2(y2-y1,x2-x1);
      c.fillStyle = color; c.beginPath(); c.moveTo(x2,y2); c.lineTo(x2-18*Math.cos(a-.52),y2-18*Math.sin(a-.52)); c.lineTo(x2-18*Math.cos(a+.52),y2-18*Math.sin(a+.52)); c.closePath(); c.fill();
    }

    movingDot(points, progress, color) {
      const segments = [];
      let total = 0;
      for (let i=0;i<points.length-1;i+=1){const d=Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1]);segments.push(d);total+=d;}
      let target = (progress % 1) * total;
      for (let i=0;i<segments.length;i+=1){if(target<=segments[i]){const t=target/segments[i];const x=points[i][0]+(points[i+1][0]-points[i][0])*t;const y=points[i][1]+(points[i+1][1]-points[i][1])*t;this.ctx.fillStyle=color;this.ctx.beginPath();this.ctx.arc(x,y,10,0,Math.PI*2);this.ctx.fill();return;}target-=segments[i];}
    }

    draw() {
      const c = this.ctx; const W = this.canvas.width; const H = this.canvas.height;
      c.clearRect(0,0,W,H); c.fillStyle="#eef5f4"; c.fillRect(0,0,W,H);
      c.fillStyle="#dceae6"; c.fillRect(0,0,W,270);
      c.fillStyle="#c6ded7"; c.beginPath(); c.moveTo(0,300); c.lineTo(W,270); c.lineTo(W,470); c.lineTo(0,390); c.closePath(); c.fill();
      c.strokeStyle="#2b756b"; c.lineWidth=5; c.beginPath(); c.moveTo(0,300); c.lineTo(W,270); c.stroke(); c.beginPath(); c.moveTo(0,390); c.lineTo(W,470); c.stroke();
      const spectrum=c.createLinearGradient(120,0,W-120,0); [0,45,90,150,210,270,330].forEach((h,i)=>spectrum.addColorStop(i/6,`hsla(${h},82%,57%,.78)`));
      c.fillStyle=spectrum; c.fillRect(70,H-108,W-140,44);
      c.fillStyle="#365d57"; c.font="700 18px sans-serif"; c.fillText("來自上、下表面的兩束反射光在觀察方向重疊",70,H-28);
      const incident=[[260,70],[450,288]]; const reflected1=[[450,288],[690,78]]; const inside=[[450,288],[540,414],[625,284],[860,78]];
      this.drawArrow(incident,"#f5c04f",7); this.drawArrow(reflected1,"#df6b4f",6); this.drawArrow(inside,"#286b98",6);
      if(this.playing&&!this.reduced){this.movingDot(incident,this.time*.18,"#fff3a0");this.movingDot(reflected1,this.time*.18-.36,"#ff9a7e");this.movingDot(inside,this.time*.14-.18,"#88c8f3");}
      if(this.labels){
        c.font="800 21px sans-serif"; c.fillStyle="#173c38"; c.fillText("入射白光",178,58); c.fillText("第一束反射光",650,66); c.fillText("第二束反射光",842,68);
        c.font="700 19px sans-serif"; c.fillStyle="#286b98"; c.fillText("薄膜",70,348); c.fillStyle="#365d57"; c.fillText("空氣",70,240); c.fillText("另一側介質",70,450);
        c.fillStyle="#df6b4f"; c.fillText("上表面反射",462,260); c.fillStyle="#286b98"; c.fillText("下表面反射",520,446);
      }
    }

    animate() { if(this.playing&&!this.reduced)this.time+=.03; this.draw(); requestAnimationFrame(this.animate); }
  }

  function bindSimulations() {
    const pattern = new PatternCanvas($("#pattern-canvas"));
    pattern.setMode(state.simulations.pattern.mode || "single");
    $$('[data-pattern]').forEach((button) => {
      const active = button.dataset.pattern === state.simulations.pattern.mode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $$('[data-pattern]').forEach((button) => button.addEventListener("click", () => {
      $$('[data-pattern]').forEach((item) => { const active = item === button; item.classList.toggle("is-active", active); item.setAttribute("aria-selected", String(active)); });
      pattern.setMode(button.dataset.pattern);
      state.simulations.pattern.mode = button.dataset.pattern;
      const single = button.dataset.pattern === "single";
      $("#pattern-name").textContent = single ? "單狹縫繞射" : "雙狹縫干涉";
      $("#pattern-focus").textContent = single ? "中央亮紋較寬，旁側亮紋逐漸變弱" : "在整體亮度包絡內，較密集的亮暗紋近似規律排列";
      logEvent("pattern_view_changed", { mode: button.dataset.pattern }); saveState();
    }));
    new HuygensCanvas($("#huygens-canvas"));
    const film = new ThinFilmCanvas($("#thin-film-canvas"));
    film.playing = Boolean(state.simulations.thinFilm.playing);
    film.labels = state.simulations.thinFilm.labels !== false;
    $("#film-labels").textContent = film.labels ? "隱藏標示" : "顯示標示";
    $("#film-labels").setAttribute("aria-pressed", String(film.labels));
    $("#film-play").addEventListener("click", () => {
      film.playing = true;
      state.simulations.thinFilm.playing = true;
      logEvent("thin_film_played");
      saveState();
    });
    $("#film-pause").addEventListener("click", () => {
      film.playing = false;
      state.simulations.thinFilm.playing = false;
      logEvent("thin_film_paused");
      saveState();
    });
    $("#film-labels").addEventListener("click", (event) => {
      film.labels = !film.labels;
      state.simulations.thinFilm.labels = film.labels;
      event.currentTarget.textContent = film.labels ? "隱藏標示" : "顯示標示";
      event.currentTarget.setAttribute("aria-pressed", String(film.labels));
      logEvent("thin_film_labels_toggled", { visible: film.labels }); saveState();
    });
  }

  function restoreProgress() {
    unlockStage(state.unlockedStage);
    $("#download-panel").hidden = !state.completedAt;
    showStage(Math.min(state.currentStage, state.unlockedStage), false);
    if (state.startedAt) {
      const indicator = $("#save-state");
      indicator.classList.add("is-saved");
      indicator.lastChild.textContent = "已載入本機紀錄";
    }
  }

  loadState();
  restoreInputs();
  bindInputs();
  bindNavigation();
  bindExports();
  bindReset();
  bindLightbox();
  bindSimulations();
  restoreProgress();
})();
