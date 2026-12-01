/* Light inquiry uses observable choices and explicit evidence-return checkpoints. */
(() => {
 'use strict';
 if(window.COURSE_CONTENT?.resourceId!=='light-interference-lesson-2')return;
 const $=s=>document.querySelector(s),field=q=>$('[data-qid="'+q+'"]'),value=q=>{const f=field(q);return f?.type==='radio'?document.querySelector('[data-qid="'+q+'"]:checked')?.value||'':f?.value||'';};
 const expected=COURSE_CONTENT.inferenceExpected;
 const displayValue=q=>{const f=field(q);return f?.tagName==='SELECT'?f.selectedOptions[0]?.textContent||'':value(q);};
 const groups={
  'light-recall':{qids:['L_Q4_RECALL_SAME','L_Q4_RECALL_OPPOSITE'],target:'.light-recall',tip:'回看兩種一維波的完整週期：同時同處的位移相加；振幅取最大偏離量，相消不使兩列波永久消失。'},
  'light-wavepath':{qids:[0,1,2,3].flatMap(i=>['L_Q5_PRED_'+i,'L_Q5_TYPE_'+i,'L_Q5_DELTA_'+i]),target:'#double-slit-sim',tip:'依序點選0、半個、一個及一個半波長，沿著「波程差→干涉類型→光的強度與亮暗」比較；一個波長仍會建設性干涉。'},
  'light-screen':{record:true,qids:['L2_Q02_FEATURES','L_Q2_PHOTO_NAME','L_Q2_COMPARE'],target:'#l-q2',tip:'回看真實屏幕照片，從中央向兩側讀取條紋數量、亮暗變化與對稱性。'},
  'light-plan':{record:true,qids:['L_Q4_PLAN','L_Q5_PLAN_DATA'],target:'#l-q5',tip:'比較位置與暫停時刻時，先保持光源、狹縫與屏幕條件不變。'},
  'light-path-observation':{qids:['L_Q4_B_PATH','L_Q4_D_PATH','L_Q4_B_TIME','L_Q4_D_TIME'],target:'#double-slit-sim',tip:'切換波前模擬，觀察來自兩狹縫的波是否都能到達中央亮紋與相鄰暗紋；比較兩個暫停時刻，分清移動的波面與固定的亮暗位置。'},
  'light-drawing':{qids:[],drawing:true,target:'#double-slit-sim',tip:'回看兩個次波源的位置。由兩條狹縫分別連到中央亮紋，再分別連到相鄰暗紋，共四條直線；圓弧是波面。'},
  'light-pq':{qids:['L_Q4_RECALL_SAME','L_Q4_RECALL_OPPOSITE','L_Q5_P_CHECK','L_Q5_Q_CHECK'],target:'#light-wave-comparison',tip:'回看左側一維波的完整週期與右側實拍標記：建設性干涉對應亮紋，完全破壞性干涉對應理想暗紋。光波疊加的是電場，不以單一瞬間判亮暗。'},
  'light-symmetry':{qids:['L_Q6_SYMMETRY_MODEL'],target:'#huygens-canvas',tip:'標出以中央B為中心的對稱P、P′，比較兩條光路的長短是否互換，以及波程差大小是否相同。'},
  'light-center':{qids:['L_Q6_CENTER_MODEL'],target:'#huygens-canvas',tip:'比較兩條狹縫到中央亮紋的光路長度；再回Q4核對兩列波振動情形相同時的疊加，連結建設性干涉。'},
  'light-alternate':{qids:['L_Q6_ALTERNATE_MODEL'],target:'#double-slit-sim',tip:'比較亮紋與暗紋的位置，再回Q4觀察相互增強與等大反向相消，連結建設性干涉和破壞性干涉。'}
 };
 const pathCanvas=$('#draw-light-paths');let lo=310,hi=548;for(let i=0;i<45;i++){const mid=(lo+hi)/2,delta=Math.abs(Math.hypot(420,mid-220)-Math.hypot(420,mid-400));if(delta<32)lo=mid;else hi=mid;}const darkY=(lo+hi)/2;
 const paths=[220,400].flatMap(y=>[310,darkY].map(end=>({a:{x:355,y},b:{x:775,y:end}})));
 function drawingResult(){const strokes=pathCanvas.inquiryStrokes||[];if(!strokes.length)return{ok:false,reason:'請在底圖畫出由兩狹縫到中央亮紋與相鄰暗紋的四條光路。舊版作圖需重新描畫，才能檢查線段。'};const cover=paths.map(()=>new Set());let bad=0,total=0;
  for(const stroke of strokes)for(let j=1;j<stroke.points.length;j++){const a=stroke.points[j-1],b=stroke.points[j],steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/3));for(let k=0;k<=steps;k++){const p={x:a.x+(b.x-a.x)*k/steps,y:a.y+(b.y-a.y)*k/steps};let best={distance:Infinity};paths.forEach((line,i)=>{const dx=line.b.x-line.a.x,dy=line.b.y-line.a.y,t=((p.x-line.a.x)*dx+(p.y-line.a.y)*dy)/(dx*dx+dy*dy),u=Math.max(0,Math.min(1,t)),distance=Math.hypot(p.x-line.a.x-u*dx,p.y-line.a.y-u*dy);if(distance<best.distance)best={distance,t,i};});total++;if(best.distance>22||best.t<-.05||best.t>1.05||(stroke.color&&stroke.color!=='#183b38'&&stroke.color!==(paths[best.i].b.y===310?'#2b74a5':'#bd5735'))){bad++;continue;}cover[best.i].add(Math.max(0,Math.min(19,Math.floor(best.t*20))));}}
  const missing=cover.filter(s=>s.size<16).length,wrong=total?bad/total:1;return{ok:missing===0&&wrong<.12,missing,wrong,reason:missing?'有光路尚未從狹縫完整連到指定的亮紋或暗紋，請檢查兩個起點與兩個終點，以及亮紋用藍色、暗紋用棕色。':wrong>=.12?'部分線段偏離兩點間的直線，或畫筆顏色與目標位置不符。亮紋用藍色、暗紋用棕色，圓弧是波面。':'四條光路都由正確的狹縫連到中央亮紋與相鄰暗紋，與模型一致。'};
 }
 function result(id){const g=groups[id];if(g.drawing)return drawingResult();const missing=g.qids.filter(q=>!value(q)),wrong=g.qids.filter(q=>Object.prototype.hasOwnProperty.call(expected,q)&&value(q)&&value(q)!==expected[q]);const reveal=false;const visited=id==='light-wavepath'&&![0,.5,1,1.5].every(n=>{try{return JSON.parse(value('L_Q5_VISITED')||'[]').includes(n);}catch{return false;}});return{ok:!missing.length&&!wrong.length&&!reveal&&!visited,missing,wrong,reveal,visited};}
 function returnTrail(target,source){
  document.querySelector('.inference-backtrail')?.remove();
  const page=target.closest('.pg-page');if(!page||!source)return;
  const back=document.createElement('button');back.type='button';back.className='btn btn-light inference-backtrail';back.textContent='觀察後，回到剛剛的推論';
  back.onclick=()=>{back.remove();const st=source.closest('[data-stage]');document.querySelector('[data-nav="'+st.dataset.stage+'"],[data-target-stage="'+st.dataset.stage+'"]')?.click();setTimeout(()=>{window.CoursePager?.reveal(source);const input=source.closest('[data-pg-atomic],.light-inference-card,.question-card')?.querySelector('select,textarea,input:not([type=hidden]),canvas')||source;input.setAttribute('tabindex','0');input.focus({preventScroll:true});},80);document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'returned_to_inference'}}));};
  const host=target.closest("[data-pg-atomic],.question-card,.sim-card,.lab-card,.panel")||page;
  host.prepend(back);window.CoursePager?.reveal(target);
 }
 function difficulty(id,r){
  const noArrival=(r.wrong||[]).some(q=>/沒有.*光|只有一條狹縫/.test(value(q)));
  if(['light-wavepath','light-path-observation'].includes(id)&&noArrival)return{code:'M06',text:'暗紋仍有來自兩狹縫的光波到達。保留暗紋位置的兩條光路，再回一維波比較完全破壞性干涉；不能把暗紋解釋為沒有光。'};
  if(id==='light-wavepath')return{code:'M07',text:'先讀兩條光路長度差，再沿模型下方四步對照連到干涉結果、干涉類型與亮暗。特別比較一個波長與半個波長，不只背亮暗順序。'};
  return{code:'',text:groups[id].tip};
 }
 function go(id){const message=$('[data-light-check="'+id+'"]')?.closest('.inquiry-summary')?.querySelector('.inference-feedback');if(message)message.hidden=true;const g=groups[id],r=result(id),d=difficulty(id,r),target=$(g.target);const stage=target.closest('[data-stage]');if(stage)$('[data-nav="'+stage.dataset.stage+'"]')?.click();setTimeout(()=>{if(stage?.hidden)return;if(g.target==='#double-slit-sim'){
   $('[data-sim-view="model"]')?.click();let ratio=d.code==='M06'?.5:null;
   if(id==='light-wavepath'&&ratio===null){const q=r.wrong[0],match=q?.match(/_([0-3])$/);if(match)ratio=[0,.5,1,1.5][Number(match[1])];}
   if(ratio!==null){const sim=window.LightDoubleSlitSimulation;sim?.selectY(sim.targetY(ratio),false);const sample=[0,.5,1,1.5].indexOf(ratio);if(sample>=0)window.LightWorksheet11?.showSample(sample);}
  }CoursePager?.reveal(target);target.tabIndex=-1;target.focus({preventScroll:true});returnTrail(target,$('[data-light-check="'+id+'"]'));},80);document.dispatchEvent(new CustomEvent('inquiry-return',{detail:{target:g.target,reason:d.text,checkpoint:id,difficulty:d.code}}));}
 function render(button){if(!button)return;const id=button.dataset.lightCheck,g=groups[id],r=result(id),root=button.closest('.inquiry-summary');let p=root.querySelector('.inference-feedback,[data-check-status]');if(!p){p=document.createElement('p');root.append(p);}p.classList.add('inference-feedback');p.hidden=false;p.replaceChildren();p.classList.toggle('is-error',!r.ok);p.classList.toggle('is-correct',r.ok);p.removeAttribute('data-difficulty');
  const addReturn=(text)=>{const b=document.createElement('button');b.type='button';b.className='btn btn-light';b.textContent=text;b.onclick=()=>go(id);p.append(b);};
  if(r.ok)p.textContent=g.record?'已保留自己的觀察或計畫；請以實際資料核對，開放式內容由教師判讀。':g.drawing?r.reason:id==='light-wavepath'?'四個位置的波程差、干涉結果與亮暗判斷一致。請用其中一組波程差觀察說明理由，再進入整體推論。':'推論與觀察證據一致，可以繼續。';
  else if(!g.drawing&&r.missing.length)p.textContent='先完成本組紀錄與判斷，再核對證據。';
  else if(!g.drawing&&r.wrong.length){const d=difficulty(id,r);p.dataset.difficulty=d.code;p.append(document.createTextNode(d.text));addReturn(d.code==='M07'?'回兩條光路與四步對照，再修訂':d.code==='M06'?'回暗紋的兩條光路':'返回觀察證據，再修正');}
  else if(r.visited){p.textContent='先回模型，點選並比較四個指定的波程差位置，依序讀取兩條光路、干涉結果、干涉類型與亮暗。';addReturn('回到雙狹縫點選');}
  else{p.append(document.createTextNode((g.drawing?r.reason+' ':'')+g.tip));addReturn('返回觀察證據，再修正');}
  if(!r.ok){const close=document.createElement('button');close.type='button';close.className='lr-dismiss-feedback';close.textContent='關閉提示';close.onclick=()=>{p.hidden=true;};p.append(close);}
  document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'inference_checked',checkpoint:id,correct:r.ok,wrong:r.wrong,missing:r.missing,difficulty:p.dataset.difficulty||''}}));CoursePager?.refresh();}
 document.querySelectorAll('[data-light-check]').forEach(b=>b.onclick=()=>render(b));
 function review(){document.querySelectorAll('[data-choice-text]').forEach(e=>e.textContent=displayValue(e.dataset.choiceText));document.querySelectorAll('[data-answer-user]').forEach(e=>{const q=e.dataset.answerUser;if(field(q))e.textContent='我的紀錄：'+(displayValue(q)||'未填寫（可能以作圖作答）');else e.textContent='作圖題：對照自己的屏幕圖樣或光路。';});}
 document.addEventListener('change',e=>{review();const q=e.target.dataset.qid;for(const [id,g]of Object.entries(groups))if(g.qids.includes(q)&&g.qids.every(x=>value(x))&&$('[data-light-check="'+id+'"]'))render($('[data-light-check="'+id+'"]'));});document.addEventListener('input',review);review();
 function issue(id){const g=groups[id];return result(id).ok?null:{message:g.drawing?'請完成通往亮紋與暗紋的四條光路。':'本組推論尚未符合證據，請依提示回看後修正。',selector:g.drawing?'#draw-light-paths':'[data-qid="'+g.qids[0]+'"]',inference:true};}
 function refreshFeedback(){for(const [id,g]of Object.entries(groups)){const anchor=$('[data-light-check="'+id+'"]');if(anchor&&(g.drawing?(pathCanvas.inquiryStrokes?.length>=4):g.qids.every(q=>value(q))))render(anchor);}}

 window.InquiryInference={refreshFeedback,groups,result,drawingResult,paths,pageIssues(page){return Object.entries(groups).filter(([id,g])=>{const b=$('[data-light-check="'+id+'"]');return page.contains(b)&&!b.closest('[hidden]')&&(g.drawing||g.qids.every(q=>value(q)));}).map(([id])=>issue(id)).filter(Boolean);},stageIssues(n){return Object.keys(groups).filter(id=>Number($('[data-light-check="'+id+'"]')?.closest('[data-stage]')?.dataset.stage)===n).map(issue).filter(Boolean);}};
 // Reuse the existing wavefront simulator for the final concept explanation.
 const summary=$('#light-summary-sim'),sim=new Lesson2Simulations.DoubleSlitSimulation(summary);sim.setView('model');sim.setLabels(true);document.querySelectorAll('[data-light-summary]').forEach(b=>b.onclick=()=>sim.setPlaying(b.dataset.lightSummary==='play'));
 document.addEventListener('inquiry-drawing-changed',event=>{
  if(event.detail?.qid!=='L_Q4_PATH_DRAW')return;
  const anchor=$('[data-light-check="light-drawing"]');if(!anchor)return;
  if((pathCanvas.inquiryStrokes?.length||0)>=4)render(anchor);
  else{const root=anchor.closest('.inquiry-summary');let p=root.querySelector('.inference-feedback');if(!p){p=document.createElement('p');p.className='inference-feedback';root.append(p);}p.textContent=pathCanvas.inquiryStrokes?.length?'已保留作圖。請完成通往亮紋與暗紋的四條光路。':'';p.classList.remove('is-correct','is-error');}
  window.CoursePager?.refresh();
 });
})();
