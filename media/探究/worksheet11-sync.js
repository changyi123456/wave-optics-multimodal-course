/* Paper 11 is the activity authority. Open answers are records, not auto-graded claims. */
(() => {
 'use strict';
 if(window.COURSE_CONTENT?.resourceId!=='light-interference-lesson-2')return;
 const $=s=>document.querySelector(s),field=q=>$('[data-qid="'+q+'"]'),value=q=>field(q)?.value||'';
 const set=(q,v)=>{const f=field(q);if(!f)return;f.value=String(v);f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));};
 const ratios=[0,.5,1,1.5];
 let records={};try{records=JSON.parse(value('L_Q5_DATA_RECORD')||'{}');}catch{}
 function lockPrediction(i){const f=field('L_Q5_PRED_'+i);if(f&&records[i]){f.disabled=true;$('[data-record-status="'+i+'"]').textContent='點選前預測已保留；請依實際觀察填後兩欄。';}}
 function record(i){
  const prediction=value('L_Q5_PRED_'+i),status=$('[data-record-status="'+i+'"]'),sim=window.LightDoubleSlitSimulation;
  if(!prediction){status.textContent='先留下這個位置的亮暗預測，再記錄模型。';field('L_Q5_PRED_'+i).focus();return false;}
  const reading=sim?.read(sim.selectionY),lambda=sim?.geometry().lambda;
  if(!reading||Math.abs(reading.ratio-ratios[i])>.003){status.textContent='先回模型點選此列的波程差位置，再按記錄。';return false;}
  const first=records[i]?.firstPrediction||prediction;
  records[i]={ratio:ratios[i],firstPrediction:first,r1:reading.r1/lambda,r2:reading.r2/lambda,screenY:sim.selectionY,recordedAt:new Date().toISOString()};
  set('L_Q5_R1_'+i,records[i].r1.toFixed(3));set('L_Q5_R2_'+i,records[i].r2.toFixed(3));set('L_Q5_DATA_RECORD',JSON.stringify(records));lockPrediction(i);
  document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'worksheet_model_recorded',sample:i,...records[i]}}));return true;
 }
 document.querySelectorAll('[data-record-wavepath]').forEach(b=>b.addEventListener('click',()=>record(Number(b.dataset.recordWavepath))));ratios.forEach((_,i)=>lockPrediction(i));
 const modeBoxes=[...document.querySelectorAll('[data-worksheet-ai-mode]')];for(const box of modeBoxes){box.checked=value('L_AI_MODE').includes(box.dataset.worksheetAiMode);box.addEventListener('change',()=>set('L_AI_MODE',modeBoxes.filter(b=>b.checked).map(b=>b.dataset.worksheetAiMode).join('；')));}
 function reviewState(){const locked=Boolean(value('L_AI_OWN_LOCK'));$('[data-worksheet-review-locked]').hidden=locked;$('.worksheet-summary-review').hidden=!locked;window.CoursePager?.refresh?.();}
 document.addEventListener('inquiry-checkpoint',e=>{if(e.detail?.kind==='independent_conclusion_preserved')reviewState();});reviewState();
 window.LightWorksheet11={record,snapshot:()=>JSON.parse(JSON.stringify(records))};
})();
