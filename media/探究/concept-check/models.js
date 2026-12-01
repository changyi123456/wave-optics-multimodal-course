/* Locked two-position assessment model. Lengths use wavelength as the unit. */
(function () {
  'use strict';
  const TAU=2*Math.PI, L=12, d=4;
  function geometry(ratio){
    if(!Number.isFinite(ratio)||ratio<0||ratio>=d)throw new RangeError('Path difference must be smaller than slit separation.');
    const y=ratio/2*Math.sqrt(1+4*L*L/(d*d-ratio*ratio));
    const r1=Math.hypot(L,y+d/2),r2=Math.hypot(L,y-d/2);
    return {ratio,y,r1,r2,L,d};
  }
  function fields(ratio,t){const e1=Math.sin(TAU*t),e2=Math.sin(TAU*(t+ratio));return {e1,e2,sum:e1+e2,intensity:2+2*Math.cos(TAU*ratio)};}
  const physics={geometry,fields};
  if(typeof window==='undefined'){if(typeof module!=='undefined')module.exports=physics;return;}
  const ns='http://www.w3.org/2000/svg', M=s=>'<math xmlns="http://www.w3.org/1998/Math/MathML">'+s+'</math>';
  const ratioMath=r=>M('<mi>Δr</mi><mo>=</mo><mn>'+r+'</mn><mi>λ</mi>');
  const E=n=>M('<msub><mi>E</mi><mn>'+n+'</mn></msub>');
  const hosts=[...document.querySelectorAll('[data-concept-simulation="path-phase"]')], instances=[];
  const line=(a,b,cls)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" class="'+cls+'"/>';
  function make(host){
    let state={point:'甲',phase:0,playing:false,showResult:false},unlocked=false,frame=0,last=0;
    host.classList.add('concept-simulator');
    host.innerHTML='<div class="concept-sim-title"><strong>比較兩處的波程差與到達振動</strong><p>題目設定固定；切換觀察位置，再比較一個完整週期。</p></div><div class="concept-sim-controls" role="group" aria-label="選擇觀察位置"><button type="button" data-model-point="甲">甲　'+ratioMath(2)+'</button><button type="button" data-model-point="乙">乙　'+ratioMath(2.5)+'</button><button type="button" data-model-reset>重設</button></div><div class="concept-sim-grid"><section class="concept-path-evidence"><h4>兩條幾何路徑</h4><svg class="concept-path-chart" viewBox="0 0 520 260" role="img" aria-label="兩狹縫到目前觀察位置的兩條直線路徑"></svg><div class="concept-path-readout"></div><p class="concept-sim-note">幾何示意；長度以波長為單位，不由畫面量長度。兩路在觀察處等振幅。</p></section><section><div class="concept-wave-evidence"><h4 data-model-wave-title></h4><div class="concept-wave-legend"><span class="wave-one">'+E(1)+' 藍實線</span><span class="wave-two">'+E(2)+' 棕虛線</span><span class="wave-sum" hidden>合成電場　綠點線</span></div><svg class="concept-phase-chart" viewBox="0 0 520 240" role="img" aria-label="目前位置的兩列電場隨時間變化一個完整週期"></svg><p class="concept-axis-caption">橫軸：時間（0至一個週期）；縱軸：相對電場</p></div><div class="concept-time-controls"><button type="button" data-model-play aria-pressed="false">播放振動</button><label>時間 <input type="range" min="0" max="100" value="0" step="1" data-model-time aria-label="移動到一個週期內的時刻"></label><output data-model-time-label></output></div><p class="concept-sim-note">動畫慢放；兩列電場的零點只是某一時刻，判斷亮暗須比較完整週期。</p></section></div><div class="concept-model-result"><p data-model-locked>先獨立判斷亮暗；提交四題後，可核對合成電場與屏幕結果。</p><button type="button" data-model-reveal hidden>查看合成電場與屏幕結果</button><div data-model-result hidden aria-live="polite"></div></div>';
    const $=s=>host.querySelector(s),ratio=()=>state.point==='甲'?2:2.5;
    function notify(){host.dispatchEvent(new CustomEvent('light-concept-model-change',{bubbles:true,detail:{kind:'path-phase',...snapshot()}}));}
    function snapshot(){return {point:state.point,phase:state.phase,showResult:state.showResult};}
    function pathSVG(){
      const g=geometry(ratio()),sx=170,x=362,cy=190,scale=16,sy1=cy+32,sy2=cy-32,py=cy-scale*g.y;
      const ya=cy-scale*geometry(2).y,yb=cy-scale*geometry(2.5).y;
      return '<rect x="0" y="0" width="520" height="260" fill="#f3f7f2"/><path d="M170 15V'+(sy2-9)+'M170 '+(sy2+9)+'V'+(sy1-9)+'M170 '+(sy1+9)+'V248" stroke="#264d42" stroke-width="13"/><path d="M362 15V247" stroke="#7b867d" stroke-width="5"/>'+line([sx,sy1],[x,py],'model-ray one')+line([sx,sy2],[x,py],'model-ray two')+'<text x="15" y="39">相干單色光</text><path d="M20 74H126m-12-9 12 9-12 9" stroke="#566e5b" fill="none" stroke-width="3"/><text x="35" y="'+(sy1+6)+'">狹縫1</text><text x="35" y="'+(sy2+6)+'">狹縫2</text><text x="400" y="234">屏幕</text><circle cx="362" cy="'+ya+'" r="7" fill="'+(state.point==='甲'?'#d98831':'#fff')+'" stroke="#263f32" stroke-width="2"/><circle cx="362" cy="'+yb+'" r="7" fill="'+(state.point==='乙'?'#d98831':'#fff')+'" stroke="#263f32" stroke-width="2"/><text x="384" y="'+(ya+7)+'">甲</text><text x="384" y="'+(yb+7)+'">乙</text>';
    }
    function wavePath(fn){let out='';for(let i=0;i<=240;i++){let t=i/240;out+=(i?'L':'M')+(52+t*440).toFixed(2)+' '+(111-fn(t)*39).toFixed(2)+' ';}return out;}
    function phaseSVG(){
      const r=ratio(),v=fields(r,state.phase),x=52+440*state.phase;
      return '<rect width="520" height="240" fill="#fff"/>'+[-2,-1,0,1,2].map(y=>'<line x1="52" x2="492" y1="'+(111-y*39)+'" y2="'+(111-y*39)+'" class="model-grid"/><text x="28" y="'+(118-y*39)+'" text-anchor="end">'+y+'</text>').join('')+'<path d="M52 25V191H492" class="model-axis"/><path d="'+wavePath(t=>fields(r,t).e1)+'" class="model-wave one"/><path d="'+wavePath(t=>fields(r,t).e2)+'" class="model-wave two"/>'+(state.showResult?'<path d="'+wavePath(t=>fields(r,t).sum)+'" class="model-wave sum"/>':'')+'<line x1="'+x+'" x2="'+x+'" y1="27" y2="191" class="model-cursor"/><circle cx="'+x+'" cy="'+(111-v.e1*39)+'" r="6" fill="#216ca0"/><circle cx="'+x+'" cy="'+(111-v.e2*39)+'" r="8" stroke="#b66134" fill="none" stroke-width="3"/><text x="52" y="224" text-anchor="middle">0</text><text x="272" y="224" text-anchor="middle">半週期</text><text x="492" y="224" text-anchor="end">一個週期</text>';
    }
    function draw(){
      const g=geometry(ratio());$('.concept-path-chart').innerHTML=pathSVG();$('.concept-phase-chart').innerHTML=phaseSVG();
      $('[data-model-wave-title]').innerHTML=state.point+'處　'+ratioMath(ratio());
      $('.concept-path-readout').innerHTML=M('<mfrac><msub><mi>r</mi><mn>1</mn></msub><mi>λ</mi></mfrac><mo>=</mo><mn>'+g.r1.toFixed(2)+'</mn>')+'；'+M('<mfrac><msub><mi>r</mi><mn>2</mn></msub><mi>λ</mi></mfrac><mo>=</mo><mn>'+g.r2.toFixed(2)+'</mn>')+'<br>'+ratioMath(ratio());
      for(const b of host.querySelectorAll('[data-model-point]'))b.setAttribute('aria-pressed',String(b.dataset.modelPoint===state.point));
      $('[data-model-time]').value=String(Math.round(state.phase*100));$('[data-model-time-label]').textContent=(state.phase*100).toFixed(0)+'%週期';
      $('[data-model-play]').textContent=state.playing?'暫停振動':'播放振動';$('[data-model-play]').setAttribute('aria-pressed',String(state.playing));
      $('[data-model-locked]').hidden=unlocked;$('[data-model-reveal]').hidden=!unlocked;$('[data-model-reveal]').textContent=state.showResult?'隱藏合成與結果':'查看合成電場與屏幕結果';
      $('.wave-sum').hidden=!state.showResult;const result=$('[data-model-result]');result.hidden=!state.showResult;
      if(state.showResult){const bright=ratio()===2;result.innerHTML='<span class="concept-screen-sample '+(bright?'is-bright':'is-dark')+'" aria-hidden="true"></span><span>'+state.point+'處：'+(bright?'同相，建設性干涉，形成亮紋。合成電場振幅為單一路的2倍。':'反相，等振幅時完全破壞性干涉，形成理想暗紋。合成電場在整個週期為零。')+'屏幕亮暗表示時間平均光強，並不隨慢放瞬時電場閃爍。</span>';}
    }
    function stop(){state.playing=false;cancelAnimationFrame(frame);frame=0;last=0;}
    function tick(now){
      if(!state.playing)return;
      if(!host.getClientRects().length){stop();draw();return;}
      if(last)state.phase=(state.phase+Math.min(60,now-last)/5000)%1;last=now;draw();frame=requestAnimationFrame(tick);
    }
    for(const b of host.querySelectorAll('[data-model-point]'))b.onclick=()=>{state.point=b.dataset.modelPoint;draw();notify();};
    $('[data-model-play]').onclick=()=>{if(state.playing)stop();else{state.playing=true;last=0;frame=requestAnimationFrame(tick);}draw();notify();};
    $('[data-model-time]').oninput=e=>{stop();state.phase=Number(e.target.value)/100;draw();notify();};
    $('[data-model-reset]').onclick=()=>{stop();state={point:'甲',phase:0,playing:false,showResult:false};draw();notify();};
    $('[data-model-reveal]').onclick=()=>{if(!unlocked)return;state.showResult=!state.showResult;draw();notify();};
    const api={snapshot,restore(s){if(!s)return;stop();state.point=s.point==='乙'?'乙':'甲';state.phase=Number.isFinite(s.phase)?Math.max(0,Math.min(1,s.phase)):0;state.showResult=unlocked&&!!s.showResult;draw();},unlock(v){unlocked=!!v;if(!unlocked)state.showResult=false;draw();},select(point){state.point=point==='乙'?'乙':'甲';draw();},seek(t){stop();state.phase=Math.max(0,Math.min(1,t));draw();},destroy(){stop();}};
    draw();return api;
  }
  for(const h of hosts)instances.push(make(h));
  window.LightPathPhasePhysics=physics;
  window.LightConceptModels={snapshot:()=>({pathPhase:instances[0]?.snapshot()||null}),restore:s=>instances[0]?.restore(s?.pathPhase),setAssessmentSubmitted:v=>instances.forEach(x=>x.unlock(v)),select:p=>instances[0]?.select(p),seek:t=>instances[0]?.seek(t)};
  window.addEventListener('pagehide',()=>instances.forEach(x=>x.destroy()));
})();
