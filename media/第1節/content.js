(function () {
  "use strict";

  window.COURSE_CONTENT = {
    schemaVersion: "3.0.0",
    resourceId: "physics-wave-interference-lesson-1",
    resourceVersion: "2026.08.31-v3.1",
    title: "干涉與繞射｜第1節：波的疊加與水波干涉",
    subject: "高中物理",
    durationMinutes: 50,
    stages: [
      { id: 0, phase: "setup", title: "開始上課", minutes: "約 2 分" },
      { id: 1, phase: "rope", title: "活動一：繩波脈衝相遇", minutes: "0–22 分" },
      { id: 2, phase: "water", title: "活動二：雙點波源水波", minutes: "22–47 分" },
      { id: 3, phase: "review", title: "本節整理與繳交", minutes: "47–50 分" }
    ],
    questions: {
      META_CLASS: { label: "班級", stage: 0, worksheet: "基本資料" },
      META_SEAT: { label: "座號", stage: 0, worksheet: "基本資料" },
      META_STUDENT_CODE: { label: "學生代碼", stage: 0, worksheet: "基本資料" },
      META_NAME: { label: "姓名（可留白）", stage: 0, worksheet: "基本資料" },

      L1_Q01_ROPE_DRAW: { label: "Q1 完全重疊時的合成波形", stage: 1, worksheet: "Q1", type: "drawing" },
      L1_Q01_ROPE_DRAW_ALT: { label: "Q1 合成波形替代文字", stage: 1, worksheet: "Q1" },
      L1_Q01_ROPE_AFTER: { label: "Q1 通過後的預測", stage: 1, worksheet: "Q1" },
      L1_Q01_ROPE_REASON: { label: "Q1 預測理由", stage: 1, worksheet: "Q1" },
      L1_Q02_ROPE_SAME: { label: "Q2 案例 A 中央合成位移變大或變小", stage: 1, worksheet: "Q2" },
      L1_Q02_ROPE_OPPOSITE: { label: "Q2 案例 B 中央合成位移變大或變小", stage: 1, worksheet: "Q2" },
      L1_Q03_ROPE_ENERGY_COMPARE: { label: "Q3 兩種脈衝重疊時的合成位移關係", stage: 1, worksheet: "Q3" },
      L1_Q03_ROPE_ENERGY_SEEN: { label: "Q3 模擬中看到的現象", stage: 1, worksheet: "Q3" },

      L1_Q04_WATER_DRAW: { label: "Q4 A、B 點的疊加圖", stage: 2, worksheet: "Q4", type: "drawing" },
      L1_Q04_WATER_DRAW_ALT: { label: "Q4 A、B 點疊加圖替代文字", stage: 2, worksheet: "Q4" },
      L1_Q04_WATER_A: { label: "Q4 A 點干涉性質", stage: 2, worksheet: "Q4" },
      L1_Q04_WATER_B: { label: "Q4 B 點干涉性質", stage: 2, worksheet: "Q4" },
      L1_Q04_WATER_REASON: { label: "Q4 A、B 點判斷理由", stage: 2, worksheet: "Q4" },
      L1_Q05_WATER_SPATIAL: { label: "Q5 振幅最大與接近不動位置的分布", stage: 2, worksheet: "Q5" },
      L1_Q06_WATER_ORIGINAL: { label: "Q6 原本的預測", stage: 2, worksheet: "Q6" },
      L1_Q06_WATER_SEEN: { label: "Q6 實際看到的現象", stage: 2, worksheet: "Q6" },
      L1_Q06_WATER_REVISE: { label: "Q6 修正後的想法", stage: 2, worksheet: "Q6" },
      L1_Q07_WATER_LARGE: { label: "Q7 振幅較大位置的說明", stage: 2, worksheet: "Q7" },
      L1_Q07_WATER_LARGE_SEEN: { label: "Q7 振幅較大位置的 3D 與俯視圖觀察", stage: 2, worksheet: "Q7" },
      L1_Q07_WATER_NEAR_ZERO: { label: "Q7 接近不動位置的說明", stage: 2, worksheet: "Q7" },
      L1_Q07_WATER_NEAR_ZERO_SEEN: { label: "Q7 接近不動位置的 3D 與俯視圖觀察", stage: 2, worksheet: "Q7" },

      L1_Q08_ORIGINAL: { label: "Q8 原本認為", stage: 3, worksheet: "Q8" },
      L1_Q08_OBSERVED: { label: "Q8 觀察到", stage: 3, worksheet: "Q8" },
      L1_Q08_NOW: { label: "Q8 現在認為", stage: 3, worksheet: "Q8" },
      L1_Q08_CONFIDENCE: { label: "Q8 解釋水波干涉的信心", stage: 3, worksheet: "Q8" },
      L1_Q08_HELP: { label: "Q8 最需要協助的物理概念", stage: 3, worksheet: "Q8" }
    },
    validation: {
      0: { required: ["META_STUDENT_CODE"] },
      1: {
        required: ["L1_Q01_ROPE_AFTER", "L1_Q01_ROPE_REASON", "L1_Q02_ROPE_SAME", "L1_Q02_ROPE_OPPOSITE", "L1_Q03_ROPE_ENERGY_COMPARE", "L1_Q03_ROPE_ENERGY_SEEN"],
        minLength: { L1_Q01_ROPE_REASON: 6, L1_Q03_ROPE_ENERGY_COMPARE: 6, L1_Q03_ROPE_ENERGY_SEEN: 6 },
        drawingOrText: ["L1_Q01_ROPE_DRAW", "L1_Q01_ROPE_DRAW_ALT"],
        reveal: "rope",
        simulation: "rope"
      },
      2: {
        required: ["L1_Q04_WATER_A", "L1_Q04_WATER_B", "L1_Q04_WATER_REASON", "L1_Q05_WATER_SPATIAL", "L1_Q06_WATER_ORIGINAL", "L1_Q06_WATER_SEEN", "L1_Q06_WATER_REVISE", "L1_Q07_WATER_LARGE", "L1_Q07_WATER_LARGE_SEEN", "L1_Q07_WATER_NEAR_ZERO", "L1_Q07_WATER_NEAR_ZERO_SEEN"],
        minLength: { L1_Q04_WATER_REASON: 6, L1_Q05_WATER_SPATIAL: 8 },
        drawingOrText: ["L1_Q04_WATER_DRAW", "L1_Q04_WATER_DRAW_ALT"],
        reveal: "water",
        simulation: "water"
      },
      3: {
        required: ["L1_Q08_ORIGINAL", "L1_Q08_OBSERVED", "L1_Q08_NOW", "L1_Q08_HELP"]
      }
    }
  };
})();
