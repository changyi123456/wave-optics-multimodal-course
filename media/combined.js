(function () {
  "use strict";

  const pages = Array.from(document.querySelectorAll('.book-page'));
  const pageButtons = Array.from(document.querySelectorAll('[data-page-go]'));
  const previousButton = document.getElementById('book-prev');
  const nextButton = document.getElementById('book-next');
  const pageStatus = document.getElementById('page-status');
  const pageProgress = document.getElementById('page-progress');
  const pageNames = ["封面","第 1 頁／波的相遇","第 2 頁／增強與減弱","第 3 頁／水波干涉","第 4 頁／整理與例題","第 5 頁／雙狹縫實驗","第 6 頁／明暗條紋","第 7 頁／條紋成因","第 8 頁／整理與例題","第 9 頁／單狹縫實驗","第 10 頁／繞射圖樣","第 11 頁／理解繞射","第 12 頁／薄膜與生活","第 13 頁／資料來源與授權"];
  let currentPage = 0;
  let screenSim = null;

  const rope = window.RopeSuperpositionSim
    ? new window.RopeSuperpositionSim(document.getElementById("book-rope-canvas"))
    : null;
  const water = window.WaterInterferenceSim
    ? new window.WaterInterferenceSim(
        document.getElementById("book-water-canvas"),
        document.getElementById("book-probe-canvas")
      )
    : null;

  if (water) {
    water.markers = [
      { id: "A", type: "large", studentLabel: "完全建設性代表位置", x: 0.5, y: 0.36 },
      { id: "B", type: "nearZero", studentLabel: "完全破壞性代表位置", x: 0.4, y: 0.335 }
    ];
    water.draw();
  }

  function showPage(nextPage) {
    currentPage = Math.max(0, Math.min(pages.length - 1, nextPage));
    pages.forEach((page, index) => {
      const active = index === currentPage;
      page.hidden = !active;
      page.classList.toggle("is-active", active);
      if (active) page.scrollTop = 0;
    });
    pageButtons.forEach((button) => { const start=Number(button.dataset.pageGo),end=Number(button.dataset.pageEnd||start);button.classList.toggle("is-active",currentPage>=start&&currentPage<=end); });
    pageStatus.textContent = pageNames[currentPage];
    pageProgress.style.width = `${((currentPage + 1) / pages.length) * 100}%`;
    previousButton.disabled = currentPage === 0;
    nextButton.disabled = currentPage === pages.length - 1;
    if (currentPage === 1) rope?.draw();
    if (currentPage === 3) {
      water?.draw();
      water?.drawProbe();
    }
    if (currentPage === 6) screenSim?.draw();
    document.title = `${pageNames[currentPage]}｜干涉與繞射`;
    document.dispatchEvent(new CustomEvent("book-source-changed", { detail: { index: currentPage } }));
  }

  previousButton.addEventListener("click", () => showPage(currentPage - 1));
  nextButton.addEventListener("click", () => showPage(currentPage + 1));
  pageButtons.forEach((button) => button.addEventListener("click", () => showPage(Number(button.dataset.pageGo))));
  document.addEventListener("keydown", (event) => {
    if (window.ForestBookReader || ["INPUT", "BUTTON", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (event.key === "ArrowRight" || event.key === "PageDown") showPage(currentPage + 1);
    if (event.key === "ArrowLeft" || event.key === "PageUp") showPage(currentPage - 1);
  });

  document.querySelectorAll("[data-book-rope-case]").forEach((button) => button.addEventListener("click", () => rope?.setCase(button.dataset.bookRopeCase)));
  document.querySelectorAll("[data-book-rope-moment]").forEach((button) => button.addEventListener("click", () => rope?.setMoment(Number(button.dataset.bookRopeMoment))));
  document.getElementById("book-rope-play").addEventListener("click", () => rope?.play());

  const amplitudeReadout = document.getElementById("amplitude-readout");
  function setWaterPreset(kind) {
    if (!water) return;
    const isZero = kind === "zero";
    water.probe = isZero ? { x: 0.4, y: 0.335 } : { x: 0.5, y: 0.36 };
    water.setViewMode("map");
    water.draw();
    water.drawProbe();
    const data = water.pathData(water.probe.x, water.probe.y);
    amplitudeReadout.innerHTML = isZero
      ? `<b>完全破壞性干涉</b><span>曲線維持在平衡位置；相對振幅 ${data.envelope.toFixed(2)}，在理想模型中視為零。</span>`
      : `<b>建設性干涉</b><span>曲線有明顯上下起伏；相對振幅 ${data.envelope.toFixed(2)}。</span>`;
  }
  document.querySelectorAll("[data-book-water-view]").forEach((button) => button.addEventListener("click", () => water?.setViewMode(button.dataset.bookWaterView)));
  document.querySelectorAll("[data-book-water-preset]").forEach((button) => button.addEventListener("click", () => setWaterPreset(button.dataset.bookWaterPreset)));
  document.getElementById("book-water-play").addEventListener("click", () => water?.play());
  document.getElementById("book-water-pause").addEventListener("click", () => water?.pause());

  function roundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }
  function pulse(x, center, amplitude, width = 54) {
    return amplitude * Math.exp(-Math.pow((x - center) / width, 2));
  }
  function drawWave(ctx, x0, x1, baseline, curves, color, width = 4) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 2) {
      const y = baseline - curves.reduce((sum, curve) => sum + pulse(x, curve.center, curve.amplitude, curve.width), 0);
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  function drawComparison() {
    const canvas = document.getElementById("interference-comparison");
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const columns = [30, 355, 680];
    const columnWidth = 290;
    const rowTops = [105, 430];
    const labels = ["相遇前", "完全重疊", "通過後"];
    ctx.font = "800 18px system-ui";
    ctx.textAlign = "center";
    labels.forEach((label, index) => {
      ctx.fillStyle = "#0b1727";
      ctx.fillText(label, columns[index] + columnWidth / 2, 56);
    });
    ctx.textAlign = "left";
    ctx.fillStyle = "#167c78";
    ctx.font = "900 22px system-ui";
    ctx.fillText("建設性干涉：位移同向，完全重疊時振幅變大", 32, 92);
    ctx.fillStyle = "#e16f50";
    ctx.fillText("破壞性干涉：位移反向，完全重疊時振幅減小", 32, 417);

    rowTops.forEach((top, row) => {
      columns.forEach((left, column) => {
        roundedRect(ctx, left, top, columnWidth, 245, 12);
        ctx.fillStyle = row === 0 ? "#eef7f5" : "#fff2ed";
        ctx.fill();
        ctx.strokeStyle = "#cbd8d3";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const baseline = top + 135;
        ctx.beginPath();
        ctx.moveTo(left + 18, baseline);
        ctx.lineTo(left + columnWidth - 18, baseline);
        ctx.strokeStyle = "#a8b8b4";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const x0 = left + 18;
        const x1 = left + columnWidth - 18;
        if (column === 0 || column === 2) {
          const firstCenter = column === 0 ? left + 78 : left + 212;
          const secondCenter = column === 0 ? left + 212 : left + 78;
          drawWave(ctx, x0, x1, baseline, [{ center: firstCenter, amplitude: 58, width: 31 }], "#167c78", 4);
          drawWave(ctx, x0, x1, baseline, [{ center: secondCenter, amplitude: row === 0 ? 48 : -58, width: 31 }], "#e16f50", 4);
        } else if (row === 0) {
          drawWave(ctx, x0, x1, baseline, [{ center: left + 145, amplitude: 106, width: 38 }], "#2b7fc1", 5);
        } else {
          ctx.beginPath();
          ctx.moveTo(x0, baseline);
          ctx.lineTo(x1, baseline);
          ctx.strokeStyle = "#2b7fc1";
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.fillStyle = "#9d4834";
          ctx.font = "800 15px system-ui";
          ctx.textAlign = "center";
          ctx.fillText("此刻合成位移為零", left + columnWidth / 2, baseline - 26);
          ctx.textAlign = "left";
        }
      });
    });
  }
  drawComparison();

  const explanations1 = {
    q1: "正確答案為 C。完全重疊時，等大反向位移可使繩子暫時平直；查看通過後可見兩個脈衝仍沿原方向傳播，因此不能判斷為反彈、黏合或能量消失。",
    q2: "正確答案為 A。A 點的兩列波位移同向，合成振幅增大；B 點的兩列波等大反向，該處合成位移持續為零，振幅也為零。"
  };
  document.getElementById("s1-exam-form").addEventListener("submit", (event) => {
    event.preventDefault();
    document.querySelectorAll("#s1-exam-form fieldset").forEach((fieldset) => {
      const selected = fieldset.querySelector("input:checked");
      const panel = fieldset.querySelector(".answer-panel");
      const correct = selected && selected.value === fieldset.dataset.answer;
      panel.classList.add("is-visible");
      panel.classList.toggle("is-wrong", !correct);
      panel.innerHTML = selected
        ? `<b>${correct ? "答對了" : "再看一次題幹"}</b>　${explanations1[fieldset.dataset.question]}`
        : `<b>尚未作答</b>　請先選擇一個答案。`;
    });
  });

  document.getElementById("print-book").addEventListener("click", () => window.open("paper-book.pdf", "_blank", "noopener"));
  document.getElementById("fullscreen-book").addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_error) {
      document.getElementById("fullscreen-book").textContent = "瀏覽器不支援";
    }
  });

  window.addEventListener("beforeprint", () => {
    rope?.setMoment(0.5);
    setWaterPreset("large");
  });
  window.addEventListener("afterprint", () => showPage(currentPage));

screenSim=new window.Lesson2Simulations.DoubleSlitSimulation(document.getElementById('book-screen-sim'));screenSim.setView('screen');screenSim.setPlaying(false);let labelsOn=false;
      new window.Lesson2Simulations.HuygensIntroCanvas(document.getElementById('book-huygens-intro'));new window.Lesson2Simulations.HuygensCanvas(document.getElementById('book-huygens-model'));
      
document.getElementById('book-sim-play').addEventListener('click',()=>screenSim.setPlaying(true));document.getElementById('book-sim-pause').addEventListener('click',()=>screenSim.setPlaying(false));document.getElementById('book-sim-labels').addEventListener('click',event=>{labelsOn=!labelsOn;screenSim.setLabels(labelsOn);event.currentTarget.textContent=labelsOn?'隱藏 B、D':'顯示 B、D'});
      const bookViewButtons=[...document.querySelectorAll('[data-book-sim-view]')];bookViewButtons.forEach(button=>button.addEventListener('click',()=>{const view=button.dataset.bookSimView;screenSim.setView(view);bookViewButtons.forEach(item=>{const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active))})}));
      const explanations2={q1:'正確答案為 C。雙狹縫圖樣在中央附近有亮紋，左右近似對稱地出現明暗交替，而不是兩條狹縫的簡單投影。',q2:'正確答案為 A。B 點兩列光波同相，產生建設性干涉；D 點兩列光波反相，產生破壞性干涉。'};
      document.getElementById('s2-exam-form')?.addEventListener('submit',event=>{event.preventDefault();document.querySelectorAll('#s2-exam-form fieldset').forEach(fieldset=>{const selected=fieldset.querySelector('input:checked'),panel=fieldset.querySelector('.answer-panel'),correct=selected&&selected.value===fieldset.dataset.answer;panel.classList.add('is-visible');panel.classList.toggle('is-wrong',!correct);panel.innerHTML=selected?`<b>${correct?'答對了':'再看一次題幹'}</b>　${explanations2[fieldset.dataset.question]}`:'<b>尚未作答</b>　請先選擇一個答案。'})});
      
class HuygensCanvas{constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.phase=0;this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;this.animate=this.animate.bind(this);requestAnimationFrame(this.animate)}panel(x,y,w,h,title,mode){const c=this.c;c.save();c.beginPath();c.roundRect(x,y,w,h,18);c.clip();c.fillStyle='#f8fbfa';c.fillRect(x,y,w,h);c.strokeStyle='#bdd1ca';c.lineWidth=3;c.strokeRect(x+1.5,y+1.5,w-3,h-3);c.fillStyle='#173c38';c.font='800 25px sans-serif';c.fillText(title,x+24,y+40);const wx=x+150,cy=y+h/2+18;c.fillStyle='#174e48';c.fillRect(wx-12,y+70,24,h-112);const sources=mode==='double'?[cy-58,cy+58]:Array.from({length:9},(_,i)=>cy-76+i*19);c.clearRect(wx-14,cy-(mode==='double'?76:91),28,mode==='double'?152:182);sources.forEach(sy=>{c.fillStyle='#df6b4f';c.beginPath();c.arc(wx,sy,5,0,Math.PI*2);c.fill();for(let n=0;n<5;n++){const r=28+n*48+(this.phase%48);c.strokeStyle=`rgba(223,107,79,${.42-n*.045})`;c.lineWidth=2;c.beginPath();c.arc(wx,sy,r,-Math.PI/2,Math.PI/2);c.stroke()}});c.fillStyle='#365d57';c.font='700 18px sans-serif';c.fillText(mode==='double'?'兩個分立次波源':'狹縫內連續分布的許多次波源',x+34,y+h-30);c.restore()}draw(){const c=this.c,W=this.canvas.width,H=this.canvas.height;c.clearRect(0,0,W,H);c.fillStyle='#edf4f1';c.fillRect(0,0,W,H);this.panel(24,24,W/2-36,H-48,'雙狹縫','double');this.panel(W/2+12,24,W/2-36,H-48,'單狹縫','single')}animate(){if(!this.reduced)this.phase=(this.phase+.55)%48;this.draw();requestAnimationFrame(this.animate)}}new HuygensCanvas(document.getElementById('book-huygens'));

      class ThinFilmCanvas{constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.t=0;this.playing=false;this.labels=true;this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;this.animate=this.animate.bind(this);requestAnimationFrame(this.animate)}arrow(points,color,width=6){const c=this.c;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.stroke();const [x2,y2]=points.at(-1),[x1,y1]=points.at(-2),a=Math.atan2(y2-y1,x2-x1);c.fillStyle=color;c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-18*Math.cos(a-.52),y2-18*Math.sin(a-.52));c.lineTo(x2-18*Math.cos(a+.52),y2-18*Math.sin(a+.52));c.closePath();c.fill()}dot(points,p,color){let lengths=[],total=0;for(let i=0;i<points.length-1;i++){const d=Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1]);lengths.push(d);total+=d}let target=((p%1)+1)%1*total;for(let i=0;i<lengths.length;i++){if(target<=lengths[i]){const q=target/lengths[i],x=points[i][0]+(points[i+1][0]-points[i][0])*q,y=points[i][1]+(points[i+1][1]-points[i][1])*q;this.c.fillStyle=color;this.c.beginPath();this.c.arc(x,y,10,0,Math.PI*2);this.c.fill();return}target-=lengths[i]}}draw(){const c=this.c,W=this.canvas.width,H=this.canvas.height;c.clearRect(0,0,W,H);c.fillStyle='#eef5f4';c.fillRect(0,0,W,H);c.fillStyle='#dceae6';c.fillRect(0,0,W,270);c.fillStyle='#c6ded7';c.beginPath();c.moveTo(0,300);c.lineTo(W,270);c.lineTo(W,470);c.lineTo(0,390);c.closePath();c.fill();c.strokeStyle='#2b756b';c.lineWidth=5;c.beginPath();c.moveTo(0,300);c.lineTo(W,270);c.stroke();c.beginPath();c.moveTo(0,390);c.lineTo(W,470);c.stroke();const incident=[[260,70],[450,288]],r1=[[450,288],[690,78]],r2=[[450,288],[540,414],[625,284],[860,78]];this.arrow(incident,'#f5c04f',7);this.arrow(r1,'#df6b4f');this.arrow(r2,'#286b98');if(this.playing&&!this.reduced){this.dot(incident,this.t*.18,'#fff3a0');this.dot(r1,this.t*.18-.36,'#ff9a7e');this.dot(r2,this.t*.14-.18,'#88c8f3')}if(this.labels){c.font='800 21px sans-serif';c.fillStyle='#173c38';c.fillText('入射白光',178,58);c.fillText('第一束反射光',650,66);c.fillText('第二束反射光',842,68);c.font='700 19px sans-serif';c.fillStyle='#286b98';c.fillText('薄膜',70,348);c.fillStyle='#365d57';c.fillText('空氣',70,240);c.fillText('另一側介質',70,450);c.fillStyle='#df6b4f';c.fillText('上表面反射',462,260);c.fillStyle='#286b98';c.fillText('下表面反射',520,446)}}animate(){if(this.playing&&!this.reduced)this.t+=.03;this.draw();requestAnimationFrame(this.animate)}}
      const film=new ThinFilmCanvas(document.getElementById('book-film'));document.getElementById('film-play').addEventListener('click',()=>film.playing=true);document.getElementById('film-pause').addEventListener('click',()=>film.playing=false);document.getElementById('film-labels').addEventListener('click',event=>{film.labels=!film.labels;event.currentTarget.textContent=film.labels?'隱藏標示':'顯示標示'});
      const explanations3={q1:'正確答案為 C。單狹縫圖樣以較寬中央亮紋最明顯，兩側還有較窄且逐漸變弱的亮紋。',q2:'正確答案為 A。雙狹縫與單狹縫的次波源分布不同，所以圖樣不同；但兩者都呈現次波疊加後的增強與減弱。'};document.getElementById('s3-exam-form').addEventListener('submit',event=>{event.preventDefault();document.querySelectorAll('#s3-exam-form fieldset').forEach(fieldset=>{const selected=fieldset.querySelector('input:checked'),panel=fieldset.querySelector('.answer-panel'),correct=selected&&selected.value===fieldset.dataset.answer;panel.classList.add('is-visible');panel.classList.toggle('is-wrong',!correct);panel.innerHTML=selected?`<b>${correct?'答對了':'再看一次題幹'}</b>　${explanations3[fieldset.dataset.question]}`:'<b>尚未作答</b>　請先選擇一個答案。'})});
      

      const lightbox=document.getElementById('lightbox'),lightboxImage=document.getElementById('lightbox-image'),lightboxCaption=document.getElementById('lightbox-caption');
      function closeLightbox(){lightbox.hidden=true;lightboxImage.removeAttribute('src')}
      document.querySelectorAll('[data-lightbox]').forEach(figure=>{figure.tabIndex=0;const open=()=>{const img=figure.querySelector('img');lightboxImage.src=img.src;lightboxImage.alt=img.alt;lightboxCaption.textContent=figure.querySelector('figcaption').textContent;lightbox.hidden=false;document.getElementById('lightbox-close').focus()};figure.addEventListener('click',open);figure.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open()}})});
      document.getElementById('lightbox-close').addEventListener('click',closeLightbox);lightbox.addEventListener('click',event=>{if(event.target===lightbox)closeLightbox()});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!lightbox.hidden)closeLightbox()});

      async function copyAiPrompt(button){
        const card=button.closest('.ai-prompt-card'),text=card?.querySelector('.ai-prompt-text')?.textContent.trim()||'',status=card?.querySelector('.ai-copy-status'),original=button.textContent;
        let copied=false;
        try{
          if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);copied=true}
          else{const area=document.createElement('textarea');area.value=text;area.setAttribute('readonly','');area.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(area);area.select();area.setSelectionRange(0,area.value.length);copied=document.execCommand('copy');area.remove()}
        }catch(_error){copied=false}
        if(copied){button.textContent='已複製';if(status)status.textContent='可以直接貼到 AI 對話框。'}
        else{const prompt=card?.querySelector('.ai-prompt-text');if(prompt){const range=document.createRange(),selection=window.getSelection();range.selectNodeContents(prompt);selection.removeAllRanges();selection.addRange(range)}button.textContent='請手動複製';if(status)status.textContent='已替你選取提示詞。'}
        window.setTimeout(()=>{button.textContent=original;if(status)status.textContent=''},2200)
      }
      document.querySelectorAll('[data-copy-prompt]').forEach(button=>button.addEventListener('click',()=>copyAiPrompt(button)));
window.BookController = { showPage, get index() { return currentPage; } };
showPage(0);
})();
