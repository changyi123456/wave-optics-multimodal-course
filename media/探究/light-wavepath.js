/* One displacement/electric-field comparison and one geometry for paths, phase and intensity. */
(() => {
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const fld=q=>$('[data-qid="'+q+'"]');
const set=(q,v)=>{const f=fld(q);if(!f)return;f.value=String(v);f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));};
const math=s=>'<math xmlns="http://www.w3.org/1998/Math/MathML">'+s+'</math>';
const num=n=>Math.abs(n)<1e-8?'0':n.toFixed(3);
let waveCase='same';
function wavePlot(opposite,electric,reveal,t){
 const x0=35,w=380,base=100,amp=31;
 const curve=a=>'M'+Array.from({length:161},(_,i)=>`${(x0+i*w/160).toFixed(2)},${(base-a*amp*Math.sin(2*Math.PI*i/160)).toFixed(2)}`).join(' L');
 let body='';for(let i=-2;i<=2;i++)body+=`<path d="M35 ${base-i*amp}H415" stroke="#dbe5de"/><text x="24" y="${base-i*amp+4}" text-anchor="end" font-size="16">${i}</text>`;
 body+=`<path d="${curve(1)}" fill="none" stroke="#2b74a5" stroke-width="3"/><path d="${curve(opposite?-1:1)}" fill="none" stroke="#bd5735" stroke-width="3" stroke-dasharray="7 5"/>`;
 if(reveal)body+=`<path d="${curve(opposite?0:2)}" fill="none" stroke="#173f38" stroke-width="3.5" stroke-dasharray="3 4"/>`;
 body+=`<path d="M${x0+w*t} 25V165" stroke="#bf9a44" stroke-width="2"/><text x="35" y="17" font-size="17">${electric?'相對電場':'相對位移'}</text><text x="415" y="190" text-anchor="end" font-size="17">一個週期 →</text><text x="35" y="184" font-size="16">0</text><text x="225" y="184" text-anchor="middle" font-size="16">半週期</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 200" role="img" aria-label="${opposite?'破壞性干涉':'建設性干涉'}的位移完整週期，藍色波1，棕色波2${reveal?'，深色為合成':''}">${body}</svg>`;
}
function renderComparison(){
 const t=Number($('#comparison-time')?.value||0)/100,opposite=waveCase==='opposite';
 const recalled=['L_Q4_RECALL_SAME','L_Q4_RECALL_OPPOSITE'].every(q=>fld(q)?.value);
 all('[data-wave-plot]').forEach(el=>{const kind=el.dataset.wavePlot;const opp=kind==='rope-opposite'||(kind.includes('current')&&opposite);el.innerHTML=wavePlot(opp,false,kind.includes('current')?true:recalled,t);});
 const heading=$('#comparison-screen');if(!heading)return;
 heading.textContent=opposite?'破壞性干涉 → 暗紋':'建設性干涉 → 亮紋';
 $('#photo-target').style.left=opposite?'56.8%':'50.4%';$('#photo-target').setAttribute('data-phenomenon',opposite?'dark':'bright');
 $('#comparison-light-result').textContent=opposite?'破壞性干涉使光的強度減小，形成暗紋；理想完全相消時，光的強度為零。':'建設性干涉使光的強度增加，形成亮紋。';
 $('[data-rope-result]').textContent=opposite?'合成振幅：0（完全相消）':'合成振幅：每列的2倍';
 $('#comparison-time-label').innerHTML=math('<mi>t</mi><mo>/</mo><mi>T</mi><mo>=</mo><mn>'+t.toFixed(2)+'</mn>');
 all('[data-wave-case]').forEach(b=>{const active=b.dataset.waveCase===waveCase;b.setAttribute('aria-pressed',String(active));b.classList.toggle('btn-primary',active);b.classList.toggle('btn-light',!active);});
}
all('[data-wave-case]').forEach(b=>b.addEventListener('click',()=>{waveCase=b.dataset.waveCase;renderComparison();}));
$('#comparison-time')?.addEventListener('input',renderComparison);
document.addEventListener('change',e=>{if(e.target.matches('[data-qid="L_Q5_REVEALED"],[data-qid^="L_Q4_RECALL"]'))renderComparison();});
function describePathDifference(ratio){
 const nearest=Math.round(ratio*2)/2,exact=Math.abs(ratio-nearest)<.003,opposite=Math.round(nearest*2)%2===1;
 const cycles={0:'兩光源至觀察位置的波程相等：到達同一點時振動對齊。',0.5:'相差半個波長：到達同一點時振動相反。',1:'相差一個完整波長：振動重新對齊，不是「不等長就一定暗」。',1.5:'相差一個半波長：扣除一個完整波長後仍差半個波長，因此反相。'};
 return {ratio,exact,relation:exact?(opposite?'反相':'同相'):'介於同相與反相之間',type:exact?(opposite?'完全破壞性干涉':'建設性干涉'):'未達完全增強或完全相消',phenomenon:exact?(opposite?'理想暗紋':'亮紋'):'介於亮、暗極值之間',cycle:exact?(cycles[nearest]||(opposite?'半波長奇數倍：振動反相。':'整數倍波長：振動同相。')):'此位置並非整數或半整數倍波長；先用四個按鈕比較典型位置。'};
}
const Base=window.Lesson2Simulations.DoubleSlitSimulation;
class PathDifferenceSimulation extends Base {
 constructor(canvas){
  super(canvas);this.selectionY=canvas.height/2;this.interactive=canvas.id==='double-slit-sim';this.screenCache=null;
  if(this.interactive){
   canvas.addEventListener('click',e=>{// Map the pointer to the visible, aspect-fitted canvas, excluding its letterbox.
     const point = window.InquiryCanvasGeometry.point(canvas, e);
     if (!point) return;
     const {x, y} = point;
     if(this.view==='model'&&Math.abs(x-this.geometry().screenX)>75)return;let yy=this.view==='model'?y:this.fromFrontX(x);yy=Math.max(85,Math.min(canvas.height-85,yy));const nearest=Math.round(this.read(yy).ratio*2)/2;if(Math.abs(this.read(yy).ratio-nearest)<.065&&nearest<=1.5)yy=this.targetY(nearest,yy<canvas.height/2?-1:1);this.selectY(yy,true);});
   canvas.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const direction=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1;this.selectY(Math.max(85,Math.min(canvas.height-85,this.selectionY+direction*5)),true);});
   all('[data-wavepath-sample]').forEach(b=>b.addEventListener('click',()=>{document.querySelector('[data-sim-view="model"]')?.click();this.selectY(this.targetY(Number(b.dataset.wavepathSample)),true);}));
   setTimeout(()=>{const saved=Number(fld('L_Q5_SELECTED_MODEL')?.value);if(saved>=85&&saved<=canvas.height-85)this.selectionY=saved;this.updateReadout();this.draw();renderComparison();},0);
  }
 }
 geometry(){return{sourceX:452,sourceYs:[this.canvas.height*.38,this.canvas.height*.62],screenX:this.canvas.width-82,lambda:28,center:this.canvas.height/2};}
 read(y){const g=this.geometry(),r1=Math.hypot(g.screenX-g.sourceX,y-g.sourceYs[0]),r2=Math.hypot(g.screenX-g.sourceX,y-g.sourceYs[1]),delta=Math.abs(r2-r1),ratio=delta/g.lambda;return{r1,r2,delta,ratio,intensity:4*Math.cos(Math.PI*ratio)**2};}
 targetY(ratio,side=1){const g=this.geometry();if(ratio===0)return g.center;let lo=g.center,hi=this.canvas.height-85;if(this.read(hi).ratio<ratio)throw new RangeError('Requested path difference outside this screen');for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(this.read(mid).ratio<ratio)lo=mid;else hi=mid;}const y=(lo+hi)/2;return side<0?2*g.center-y:y;}
 fromFrontX(x){return 85+(x-20)/(this.canvas.width-40)*(this.canvas.height-170);}
 toFrontX(y){return 20+(y-85)/(this.canvas.height-170)*(this.canvas.width-40);}
 selectY(y,record=false){this.selectionY=y;if(record){set('L_Q5_SELECTED_MODEL',y);const n=Math.round(this.read(y).ratio*2)/2;if(n>=0&&n<=1.5&&Math.abs(n-this.read(y).ratio)<.003){let visits=[];try{visits=JSON.parse(fld('L_Q5_VISITED')?.value||'[]');}catch{}if(!visits.includes(n))visits.push(n);set('L_Q5_VISITED',JSON.stringify(visits.sort((a,b)=>a-b)));}document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'wavepath_position_selected',...this.read(y),screenY:y}}));}this.updateReadout();this.draw();}
 updateReadout(){if(!this.interactive)return;const r=this.read(this.selectionY),g=this.geometry();this.canvas.dataset.pathDifference=String(r.delta);this.canvas.dataset.modelWavelength=String(g.lambda);this.canvas.dataset.selectedY=String(this.selectionY);
  const m=(name,value)=>math(name+'<mo>=</mo><mn>'+num(value)+'</mn>');
  const rs=i=>'<msub><mi>r</mi><mn>'+i+'</mn></msub><mo>/</mo><mi>λ</mi>';
  const nearest=Math.round(r.ratio*2)/2,exact=Math.abs(r.ratio-nearest)<.003,kind=exact?(Math.round(nearest*2)%2?'破壞性干涉 → 暗紋':'建設性干涉 → 亮紋'):'介於明暗極值之間';
  $('#wavepath-readout').innerHTML='<span>'+m(rs(1),r.r1/g.lambda)+'</span><span>'+m(rs(2),r.r2/g.lambda)+'</span><span>'+m('<mi>Δr</mi><mo>/</mo><mi>λ</mi>',r.ratio)+'</span><strong>'+kind+'</strong>';
  const relation=describePathDifference(r.ratio),bridge=$('#wavepath-concept-link');
  if(bridge){const values={relation:relation.relation,type:relation.type,phenomenon:relation.phenomenon};for(const [name,text]of Object.entries(values))bridge.querySelector('[data-phase-step="'+name+'"]').textContent=text;bridge.querySelector('[data-phase-step="delta"]').innerHTML=m('<mi>Δr</mi><mo>/</mo><mi>λ</mi>',r.ratio);bridge.querySelector('[data-phase-cycle]').textContent=relation.cycle;bridge.dataset.interference=relation.exact?(Math.round(r.ratio*2)%2?'destructive':'constructive'):'intermediate';}
  let visits=[];try{visits=JSON.parse(fld('L_Q5_VISITED')?.value||'[]');}catch{}$('#wavepath-visit-status').textContent='已比較 '+visits.length+'／4 個指定波程差位置。';all('[data-wavepath-sample]').forEach(b=>{const n=Number(b.dataset.wavepathSample);b.classList.toggle('is-visited',visits.includes(n));b.setAttribute('aria-pressed',String(exact&&nearest===n));});
 }
 drawScreenView(){const W=this.canvas.width,H=this.canvas.height,ctx=this.ctx;if(!this.screenCache){const image=ctx.createImageData(W,H);for(let x=0;x<W;x++){const strength=this.read(this.fromFrontX(x)).intensity/4;for(let y=0;y<H;y++){const a=strength*Math.exp(-Math.pow((y-H/2)/(H*.4),6)),i=(y*W+x)*4;image.data[i]=Math.round(250*a);image.data[i+1]=Math.round(87*a);image.data[i+2]=Math.round(52*a);image.data[i+3]=255;}}this.screenCache=image;}ctx.putImageData(this.screenCache,0,0);ctx.fillStyle='white';ctx.font='700 22px system-ui';ctx.fillText('屏幕正面：光的強度分布',30,40);if(this.interactive){ctx.strokeStyle='#fff5b8';ctx.lineWidth=3;ctx.strokeRect(this.toFrontX(this.selectionY)-5,85,10,H-170);}}
 drawModelView(){const original=this.ctx.fillText;this.ctx.fillText=()=>{};try{super.drawModelView();}finally{this.ctx.fillText=original;}const g=this.geometry(),ctx=this.ctx,H=this.canvas.height;ctx.font='700 45px system-ui';ctx.fillStyle='#173f38';ctx.fillText('S₁',g.sourceX-90,g.sourceYs[0]-15);ctx.fillText('S₂',g.sourceX-90,g.sourceYs[1]+42);ctx.fillText('屏幕',g.screenX-100,48);for(let y=85;y<H-85;y+=2){const a=this.read(y).intensity/4;ctx.fillStyle=`rgb(${Math.round(250*a)},${Math.round(87*a)},${Math.round(52*a)})`;ctx.fillRect(g.screenX-20,y,40,2);}if(!this.interactive)return;const y=this.selectionY;for(const [i,sy]of g.sourceYs.entries()){ctx.beginPath();ctx.moveTo(g.sourceX,sy);ctx.lineTo(g.screenX,y);ctx.strokeStyle=i?'#8a3cac':'#216bb1';ctx.lineWidth=3;ctx.stroke();ctx.save();ctx.font='italic 29px system-ui';const lx=g.sourceX+(g.screenX-g.sourceX)*.52,ly=sy+(y-sy)*.52+(i?34:-18);ctx.fillStyle='#fffffff0';ctx.fillRect(lx-7,ly-28,53,36);ctx.fillStyle=i?'#8a3cac':'#216bb1';ctx.fillText(i?'r₂':'r₁',lx,ly);ctx.restore();ctx.beginPath();ctx.arc(g.sourceX,sy,5,0,Math.PI*2);ctx.fillStyle=i?'#8a3cac':'#216bb1';ctx.fill();}ctx.beginPath();ctx.arc(g.screenX,y,9,0,Math.PI*2);ctx.fillStyle='#fff6b9';ctx.fill();ctx.strokeStyle='#173f38';ctx.lineWidth=2;ctx.stroke();ctx.font='700 32px system-ui';ctx.fillStyle='#173f38';ctx.fillText('比較兩光源的波程',590,77);}
}
window.Lesson2Simulations.DoubleSlitSimulation=PathDifferenceSimulation;
window.LightWavepathMath={describePathDifference,geometry:{sourceX:452,sourceYs:[235.6,384.4],screenX:1118,lambda:28},field:(phase,t)=>Math.sin(t)+Math.sin(t+phase)};
renderComparison();
})();
