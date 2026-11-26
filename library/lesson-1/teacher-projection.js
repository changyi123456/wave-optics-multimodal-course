(function () {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide"));
  const railItems = Array.from(document.querySelectorAll("#slide-list li"));
  const studentAction = document.getElementById("student-action");
  const teacherLine = document.getElementById("teacher-line");
  const previousButton = document.getElementById("prev-slide");
  const nextButton = document.getElementById("next-slide");
  const revealButton = document.getElementById("reveal-toggle");
  const ropeLab = document.getElementById("rope-lab");
  const waterLab = document.getElementById("water-lab");
  let current = 0;

  const rope = window.RopeSuperpositionSim
    ? new window.RopeSuperpositionSim(document.getElementById("teacher-rope-canvas"), {
        onUpdate(state) {
          document.getElementById("rope-status").textContent = `${state.caseName === "constructive" ? "案例 A" : "案例 B"} · ${state.moment}`;
        }
      })
    : null;

  const water = window.WaterInterferenceSim
    ? new window.WaterInterferenceSim(
        document.getElementById("teacher-water-canvas"),
        document.getElementById("teacher-probe-canvas"),
        {
          onUpdate(state) {
            const mode = state.viewMode === "3d" ? "3D 水面" : "俯視圖";
            const motion = state.playing ? "播放中" : "已暫停";
            document.getElementById("water-status").textContent = `${mode} · ${motion}`;
          }
        }
      )
    : null;

  function mixColor(from, to, amount) {
    return from.map((value, index) => Math.round(value + (to[index] - value) * amount));
  }

  function drawAmplitudePattern() {
    const canvas = document.getElementById("teacher-amplitude-map");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const sources = [{ x: 0.39, y: 0.79 }, { x: 0.61, y: 0.79 }];
    const wavelength = 0.22 / 3;
    const low = [222, 105, 76];
    const middle = [237, 243, 239];
    const high = [18, 101, 108];
    const image = ctx.createImageData(width, height);
    for (let py = 0; py < height; py += 1) {
      const y = py / (height - 1);
      for (let px = 0; px < width; px += 1) {
        const x = px / (width - 1);
        const r1 = Math.hypot(x - sources[0].x, y - sources[0].y);
        const r2 = Math.hypot(x - sources[1].x, y - sources[1].y);
        const amplitude = Math.abs(Math.cos(Math.PI * (r1 - r2) / wavelength));
        let color;
        if (amplitude < 0.22) color = mixColor(low, middle, amplitude / 0.22);
        else if (amplitude > 0.78) color = mixColor(middle, high, (amplitude - 0.78) / 0.22);
        else color = middle;
        const index = (py * width + px) * 4;
        image.data[index] = color[0];
        image.data[index + 1] = color[1];
        image.data[index + 2] = color[2];
        image.data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    ctx.save();
    ctx.strokeStyle = "rgba(11,23,39,.18)";
    ctx.setLineDash([9, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2, 58);
    ctx.lineTo(width / 2, height - 18);
    ctx.stroke();
    ctx.setLineDash([]);
    sources.forEach((source, index) => {
      const x = source.x * width;
      const y = source.y * height;
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.fillStyle = "#d49a3a";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = "#152629";
      ctx.font = "900 16px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(`S${index + 1}`, x, y + 6);
    });
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.fillRect(18, 16, 408, 42);
    ctx.fillStyle = "#183b38";
    ctx.textAlign = "left";
    ctx.font = "850 17px system-ui";
    ctx.fillText("兩點波源振動情形相同：一週期內的相對振幅分布", 34, 43);
    ctx.restore();
  }
  drawAmplitudePattern();

  function setWaterPreset(kind) {
    if (!water) return;
    const point = kind === "zero" ? { x: 0.4, y: 0.335 } : { x: 0.5, y: 0.36 };
    water.probe = point;
    water.setViewMode("map");
    water.draw();
    water.drawProbe();
    water.emitUpdate();
  }

  function placeSharedLabs(slideIndex) {
    const slide = slides[slideIndex];
    const ropeSlot = slide.querySelector('[data-sim-slot="rope"]');
    const waterSlot = slide.querySelector('[data-sim-slot="water"]');
    ropeLab.hidden = !ropeSlot;
    waterLab.hidden = !waterSlot;
    if (ropeSlot) {
      ropeSlot.appendChild(ropeLab);
      ropeLab.hidden = false;
      if (slideIndex === 3) rope?.setCase("constructive");
      if (slideIndex === 4) rope?.setCase("destructive");
    }
    if (waterSlot) {
      waterSlot.appendChild(waterLab);
      waterLab.hidden = false;
      if (slideIndex === 7) {
        water?.setViewMode("3d");
        water?.play();
      } else if (slideIndex === 8) {
        setWaterPreset("large");
      } else if (slideIndex === 9) {
        setWaterPreset("large");
      }
    }
  }

  function showSlide(nextIndex) {
    current = Math.max(0, Math.min(slides.length - 1, nextIndex));
    slides.forEach((slide, index) => {
      const active = index === current;
      slide.hidden = !active;
      slide.classList.toggle("is-active", active);
      if (!active) slide.classList.remove("is-revealed");
    });
    railItems.forEach((item, index) => item.classList.toggle("is-active", index === current));
    const activeSlide = slides[current];
    studentAction.textContent = activeSlide.dataset.student || "";
    teacherLine.textContent = activeSlide.dataset.say || "";
    revealButton.textContent = "顯示教師提示";
    revealButton.setAttribute("aria-pressed", "false");
    previousButton.disabled = current === 0;
    nextButton.disabled = current === slides.length - 1;
    placeSharedLabs(current);
    activeSlide.focus({ preventScroll: true });
  }

  function toggleReveal() {
    const activeSlide = slides[current];
    const visible = activeSlide.classList.toggle("is-revealed");
    revealButton.textContent = visible ? "隱藏教師提示" : "顯示教師提示";
    revealButton.setAttribute("aria-pressed", String(visible));
  }

  previousButton.addEventListener("click", () => showSlide(current - 1));
  nextButton.addEventListener("click", () => showSlide(current + 1));
  revealButton.addEventListener("click", toggleReveal);
  document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => showSlide(Number(button.dataset.go))));

  document.addEventListener("keydown", (event) => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (event.key === "ArrowRight" || event.key === "PageDown") showSlide(current + 1);
    if (event.key === "ArrowLeft" || event.key === "PageUp") showSlide(current - 1);
    if (event.key === " ") {
      event.preventDefault();
      toggleReveal();
    }
  });

  document.querySelectorAll("[data-rope-case]").forEach((button) => button.addEventListener("click", () => rope?.setCase(button.dataset.ropeCase)));
  document.querySelectorAll("[data-rope-moment]").forEach((button) => button.addEventListener("click", () => rope?.setMoment(Number(button.dataset.ropeMoment))));
  document.getElementById("rope-play").addEventListener("click", () => rope?.play());
  document.querySelectorAll("[data-water-view]").forEach((button) => button.addEventListener("click", () => water?.setViewMode(button.dataset.waterView)));
  document.querySelectorAll("[data-water-preset]").forEach((button) => button.addEventListener("click", () => setWaterPreset(button.dataset.waterPreset)));
  document.getElementById("water-play").addEventListener("click", () => water?.play());
  document.getElementById("water-pause").addEventListener("click", () => water?.pause());

  const timerButton = document.getElementById("timer-toggle");
  const timerOutput = document.getElementById("timer-output");
  let timerRunning = false;
  let timerStartedAt = 0;
  let timerElapsed = 0;
  let timerFrame = 0;
  function drawTimer() {
    const total = timerElapsed + (timerRunning ? performance.now() - timerStartedAt : 0);
    const seconds = Math.floor(total / 1000);
    timerOutput.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    if (timerRunning) timerFrame = requestAnimationFrame(drawTimer);
  }
  timerButton.addEventListener("click", () => {
    if (timerRunning) {
      timerElapsed += performance.now() - timerStartedAt;
      timerRunning = false;
      cancelAnimationFrame(timerFrame);
      timerButton.textContent = "繼續計時";
    } else {
      timerStartedAt = performance.now();
      timerRunning = true;
      timerButton.textContent = "暫停計時";
      drawTimer();
    }
  });

  document.getElementById("fullscreen-toggle").addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_error) {
      document.getElementById("fullscreen-toggle").textContent = "瀏覽器不支援";
    }
  });

  showSlide(0);
})();
