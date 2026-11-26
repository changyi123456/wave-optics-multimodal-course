(function () {
  "use strict";

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const phaseDifference = (sourceX, sourceYs, screenX, y) => Math.abs(
    Math.hypot(screenX - sourceX, y - sourceYs[0]) -
    Math.hypot(screenX - sourceX, y - sourceYs[1])
  );
  const firstDarkY = (sourceX, sourceYs, screenX, wavelength, centerY, maxY) => {
    const target = wavelength / 2;
    let low = centerY;
    let high = maxY;
    if (phaseDifference(sourceX, sourceYs, screenX, high) < target) return centerY + wavelength;
    for (let i = 0; i < 42; i += 1) {
      const mid = (low + high) / 2;
      if (phaseDifference(sourceX, sourceYs, screenX, mid) < target) low = mid;
      else high = mid;
    }
    return (low + high) / 2;
  };

  class DoubleSlitSimulation {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.view = "screen";
      this.playing = true;
      this.labels = false;
      this.phase = 0;
      this.last = performance.now();
      this.frame = requestAnimationFrame((t) => this.tick(t));
    }

    setView(view) {
      this.view = view;
      this.draw();
    }

    setPlaying(playing) {
      this.playing = playing;
    }

    setLabels(show) {
      this.labels = show;
      this.draw();
    }

    tick(time) {
      const dt = Math.min(40, time - this.last);
      this.last = time;
      const visible = !document.hidden && !this.canvas.closest("[hidden]") && this.canvas.getClientRects().length > 0;
      if (visible) {
        if (this.playing) this.phase = (this.phase + dt * 0.085) % 100;
        this.draw();
      }
      this.frame = requestAnimationFrame((t) => this.tick(t));
    }

    background(color = "#071513") {
      this.ctx.fillStyle = color;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    drawScreenView() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      this.background("#050a09");
      const vignette = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * .7);
      vignette.addColorStop(0, "rgba(38,63,58,.42)");
      vignette.addColorStop(1, "rgba(0,0,0,.9)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);

      const image = ctx.createImageData(W, H);
      const data = image.data;
      const shimmer = 0; // A fixed coherent source gives a stationary intensity pattern.
      for (let y = 0; y < H; y += 1) {
        const verticalEnvelope = Math.exp(-Math.pow((y - H / 2) / (H * .37), 6));
        for (let x = 0; x < W; x += 1) {
          const u = (x - W / 2) / 54;
          const fringe = Math.pow(Math.cos(Math.PI * u), 2);
          const envelope = Math.exp(-Math.pow((x - W / 2) / (W * .39), 2));
          const intensity = clamp((fringe * .9 + .035) * envelope * verticalEnvelope + shimmer, 0, 1);
          const index = (y * W + x) * 4;
          data[index] = Math.round(18 + 237 * intensity);
          data[index + 1] = Math.round(4 + 70 * intensity);
          data[index + 2] = Math.round(3 + 45 * intensity);
          data[index + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);

      ctx.fillStyle = "rgba(255,255,255,.88)";
      ctx.font = "800 24px system-ui, sans-serif";
      ctx.fillText("屏幕正面：理想化亮度分布重建", 34, 47);
      ctx.font = "600 18px system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,.63)";
      ctx.fillText("中央亮紋較明顯，左右依序出現亮、暗、亮、暗……", 34, 79);
      ctx.strokeStyle = "rgba(255,255,255,.28)";
      ctx.strokeRect(20, 20, W - 40, H - 40);

      if (this.labels) {
        this.labelPoint(W / 2, H * .73, "中央亮紋", "#fff2dc");
        this.labelPoint(W / 2 + 27, H * .32, "相鄰暗紋", "#173b37");
      }
    }

    labelPoint(x, y, text, color) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      ctx.font = "900 20px system-ui, sans-serif";
      const textWidth=ctx.measureText(text).width;
      const textX=x+18+textWidth>this.canvas.width-10?x-18-textWidth:x+18;
      ctx.fillStyle="rgba(15,55,49,.88)";ctx.fillRect(textX-5,y-19,textWidth+10,32);
      ctx.fillStyle = "#fff";
      ctx.fillText(text, textX, y + 7);
    }

    drawModelView() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      this.background("#edf5f2");
      ctx.fillStyle = "#16302d";
      ctx.font = "900 24px system-ui, sans-serif";
      ctx.fillText("次波模型（弧線不是肉眼直接看到的光路）", 32, 44);

      ctx.strokeStyle = "#4c9a91";
      ctx.lineWidth = 4;
      for (let x = 70; x <= 320; x += 62) {
        ctx.beginPath();
        ctx.moveTo(x, 105);
        ctx.lineTo(x, H - 78);
        ctx.stroke();
      }
      ctx.fillStyle = "#246e68";
      ctx.beginPath();
      ctx.moveTo(355, H / 2);
      ctx.lineTo(323, H / 2 - 17);
      ctx.lineTo(323, H / 2 + 17);
      ctx.closePath();
      ctx.fill();

      const slitX = 410;
      const slitYs = [H * .38, H * .62];
      ctx.fillStyle = "#173f3b";
      ctx.fillRect(slitX, 80, 54, H - 160);
      ctx.fillStyle = "#edf5f2";
      for (const y of slitYs) ctx.fillRect(slitX - 3, y - 16, 60, 32);

      ctx.save();
      ctx.beginPath();
      ctx.rect(slitX + 54, 65, W - slitX - 180, H - 110);
      ctx.clip();
      ctx.strokeStyle = "rgba(223,107,79,.46)";
      ctx.lineWidth = 2.2;
      const sourceX = slitX + 42;
      const modelWavelength = 28;
      const drift = (this.phase * .28) % modelWavelength;
      for (const sy of slitYs) {
        for (let r = 18 + drift; r < 850; r += modelWavelength) {
          ctx.beginPath();
          ctx.arc(sourceX, sy, r, -Math.PI * .48, Math.PI * .48);
          ctx.stroke();
        }
      }
      ctx.restore();

      const screenX = W - 110;
      ctx.fillStyle = "#0c2926";
      ctx.fillRect(screenX, 75, 56, H - 130);
      const screenCenterX = screenX + 28;
      for (let y = 86; y < H - 66; y += 3) {
        const delta = phaseDifference(sourceX, slitYs, screenCenterX, y);
        const interference = Math.pow(Math.cos(Math.PI * delta / modelWavelength), 2);
        const envelope = Math.exp(-Math.pow((y - H / 2) / (H * .46), 4));
        ctx.fillStyle = `rgba(255,112,84,${.06 + interference * envelope * .94})`;
        ctx.fillRect(screenX + 8, y, 40, 4);
      }

      ctx.fillStyle = "#526965";
      ctx.font = "800 18px system-ui, sans-serif";
      ctx.fillText("入射波面", 125, H - 42);
      ctx.fillText("兩個狹縫成為次波源", slitX - 52, H - 42);
      ctx.fillText("屏幕亮度", screenX - 22, H - 42);

      if (this.labels) {
        this.labelPoint(screenX + 28, H / 2, "中央亮紋", "#fff2dc");
        const darkY = firstDarkY(sourceX, slitYs, screenCenterX, modelWavelength, H / 2, H - 70);
        this.labelPoint(screenX + 28, darkY, "相鄰暗紋", "#173b37");
      }
    }

    draw() {
      if (this.view === "model") this.drawModelView();
      else this.drawScreenView();
    }
  }

  class HuygensIntroCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.draw();
    }

    arrow(x1, y1, x2, y2) {
      const ctx = this.ctx;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 13 * Math.cos(angle - Math.PI / 6), y2 - 13 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - 13 * Math.cos(angle + Math.PI / 6), y2 - 13 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    }

    draw() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#f7fbf9";
      ctx.fillRect(0, 0, W, H);

      const panel = (x, title) => {
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#cad9d4";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x, 20, 510, 380, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0e4f4a";
        ctx.font = "900 23px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(title, x + 24, 57);
      };
      const circle = (x, y, radius, color, width) => {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      };

      panel(20, "例一｜點波源");
      const pointCx = 205;
      const pointCy = 220;
      const oldRadius = 58;
      const secondaryRadius = 46;
      const newRadius = 104;
      circle(pointCx, pointCy, newRadius, "#0e4f4a", 6);
      circle(pointCx, pointCy, oldRadius, "#236f68", 5);
      const pointAngles = [0, Math.PI / 4, Math.PI / 2, Math.PI * 3 / 4, Math.PI, Math.PI * 5 / 4, Math.PI * 3 / 2, Math.PI * 7 / 4];
      for (const angle of pointAngles) {
        const x = pointCx + Math.cos(angle) * oldRadius;
        const y = pointCy + Math.sin(angle) * oldRadius;
        circle(x, y, secondaryRadius, "rgba(223,107,79,.55)", 2);
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#df6b4f";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(pointCx, pointCy, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#df6b4f";
      ctx.fill();
      ctx.fillStyle = "#526965";
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.fillText("原波面各點發出完整次波", 315, 148);
      ctx.fillText("共同包絡面形成更大的", 315, 204);
      ctx.fillText("完整圓形波面", 315, 234);
      ctx.fillStyle = "#df6b4f";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.fillText("點波源", 128, 363);
      ctx.fillStyle = "#0e4f4a";
      ctx.fillText("新的圓形波面", 245, 363);

      panel(570, "例二｜平面波");
      const waveX = 748;
      const waveletRadius = 48;
      const newWaveX = waveX + waveletRadius;
      const waveTop = 126;
      const waveBottom = 332;
      ctx.strokeStyle = "#236f68";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(waveX, waveTop);
      ctx.lineTo(waveX, waveBottom);
      ctx.stroke();
      for (const y of [145, 199, 253, 307]) {
        circle(waveX, y, waveletRadius, "rgba(223,107,79,.62)", 3);
        ctx.beginPath();
        ctx.arc(waveX, y, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#df6b4f";
        ctx.fill();
      }
      ctx.strokeStyle = "#0e4f4a";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(newWaveX, waveTop);
      ctx.lineTo(newWaveX, waveBottom);
      ctx.stroke();
      ctx.strokeStyle = "#526965";
      ctx.fillStyle = "#526965";
      ctx.lineWidth = 3;
      this.arrow(850, 220, 925, 220);
      ctx.fillStyle = "#526965";
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.fillText("完整次波的共同包絡面", 850, 132);
      ctx.fillText("仍是完整的平面波面", 850, 162);
      ctx.fillStyle = "#236f68";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.fillText("原波面", 700, 363);
      ctx.fillStyle = "#0e4f4a";
      ctx.fillText("新波面", 782, 363);
      ctx.fillStyle = "#526965";
      ctx.fillText("傳播方向", 850, 198);
    }
  }

  class HuygensCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.draw();
    }

    draw() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      const centerY = H / 2;
      const slitX = 305;
      const slitWidth = 50;
      const sourceX = slitX + slitWidth;
      const sourceYs = [220, 400];
      const screenX = 775;
      const modelWavelength = 64;

      // The wavefronts, B/D positions and screen intensity all use this one
      // geometry.  At D the path difference is exactly half a wavelength.
      const darkY = firstDarkY(sourceX, sourceYs, screenX, modelWavelength, centerY, H - 72);
      const upperDistanceAtD = Math.hypot(screenX - sourceX, darkY - sourceYs[0]);
      const crestPhase = ((upperDistanceAtD % modelWavelength) + modelWavelength) % modelWavelength;
      const maxRadius = Math.hypot(screenX - sourceX, H - 42 - sourceYs[0]) + modelWavelength;

      ctx.fillStyle = "#edf5f2";
      ctx.fillRect(0, 0, W, H);

      // Incident plane wave.
      ctx.strokeStyle = "#5ca399";
      ctx.lineWidth = 4;
      for (let x = 55; x < 235; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, H - 70); ctx.stroke();
      }
      ctx.fillStyle = "#246e68";
      ctx.beginPath(); ctx.moveTo(278, centerY); ctx.lineTo(245, centerY - 18); ctx.lineTo(245, centerY + 18); ctx.closePath(); ctx.fill();

      // Barrier and two coherent secondary sources.
      ctx.fillStyle = "#173f3b";
      ctx.fillRect(slitX, 42, slitWidth, H - 84);
      ctx.fillStyle = "#edf5f2";
      sourceYs.forEach(y => ctx.fillRect(slitX - 3, y - 16, slitWidth + 6, 32));
      ctx.fillStyle = "#df6b4f";
      sourceYs.forEach(y => {
        ctx.beginPath();
        ctx.arc(sourceX, y, 5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Redraw every crest from one common phase and one common wavelength.
      // Consecutive arcs from either source are therefore exactly one
      // wavelength apart; D is not hand-positioned relative to these arcs.
      ctx.save();
      ctx.beginPath();
      ctx.rect(sourceX, 40, screenX - sourceX + 1, H - 82);
      ctx.clip();
      ctx.strokeStyle = "rgba(218,82,57,.72)";
      ctx.lineWidth = 2.8;
      sourceYs.forEach(y => {
        for (let r = crestPhase; r <= maxRadius; r += modelWavelength) {
          ctx.beginPath();
          ctx.arc(sourceX, y, r, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        }
      });
      ctx.restore();

      // Screen brightness uses the same slit separation, screen distance and
      // wavelength as the circular wavefronts above.
      const screenBarX = screenX + 12;
      ctx.fillStyle = "#0c2926";
      ctx.fillRect(screenBarX, 50, 38, H - 100);
      const darkRgb = [7, 27, 24];
      const brightRgb = [255, 112, 84];
      for (let y = 58; y < H - 56; y += 2) {
        const delta = phaseDifference(sourceX, sourceYs, screenX, y);
        const interference = Math.pow(Math.cos(Math.PI * delta / modelWavelength), 2);
        const envelope = Math.exp(-Math.pow((y - centerY) / (H * .46), 4));
        const strength = Math.pow(interference, 2.2) * envelope;
        const color = darkRgb.map((base, i) => Math.round(base + (brightRgb[i] - base) * strength));
        ctx.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`;
        ctx.fillRect(screenBarX + 5, y, 28, 3);
      }
      ctx.fillStyle = "#071b18";
      ctx.fillRect(screenBarX + 5, darkY - 4, 28, 8);
      ctx.fillStyle = "#ff7054";
      ctx.fillRect(screenBarX + 5, centerY - 4, 28, 8);

      ctx.fillStyle = "#183b38";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.fillText("入射波面", 58, H - 24);
      ctx.fillText("兩個次波源 S1、S2", 268, H - 24);
      ctx.fillText("屏幕亮暗", screenX - 12, H - 24);
      this.point(screenX, centerY, "中央亮紋", "#fff0d9");
      this.point(screenX, darkY, "相鄰暗紋", "#173b37");
    }

    point(x, y, label, color) {
      const ctx = this.ctx;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#183b38"; ctx.font = "900 18px system-ui, sans-serif";
      const width=ctx.measureText(label).width, left=x+60+width>this.canvas.width-10;
      ctx.strokeStyle = "#174f4a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x+(left?-8:8), y); ctx.lineTo(x+(left?-18:56), y); ctx.stroke();
      const textX=left?x-22-width:x+60;
      ctx.fillStyle="rgba(237,247,242,.94)";ctx.fillRect(textX-4,y-17,width+8,27);
      ctx.fillStyle="#183b38";ctx.fillText(label,textX,y+6);
    }
  }

  window.Lesson2Simulations = { DoubleSlitSimulation, HuygensIntroCanvas, HuygensCanvas };
})();
