/* Revised 02/03: Q1–Q7. Q5 uses four observation columns; earlier records remain preserved. */
(() => {
 'use strict';if(window.COURSE_CONTENT?.resourceId!=='light-interference-lesson-2')return;
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],field=q=>$('[data-qid="'+q+'"]'),value=q=>field(q)?.value||'';
 const set=(q,v)=>{const f=field(q);if(!f)return;f.value=String(v);f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));};
 if(!$('[data-qid="L2_Q02_SOURCE"]:checked')){const f=$('[data-qid="L2_Q02_SOURCE"][value="教師提供的實驗影片或照片"]');if(f){f.checked=true;f.dispatchEvent(new Event('change',{bubbles:true}));}}
 if(!value('L_Q2_PHOTO_NAME'))set('L_Q2_PHOTO_NAME','Patrick Edwin Moran 雙狹縫紅光實拍（CC BY-SA 3.0）');
 const ratios=[0,.5,1,1.5];let records={};try{records=JSON.parse(value('L_Q5_DATA_RECORD')||'{}');}catch{}
 function showWork(){all('[data-q5-panel]').forEach(e=>e.hidden=false);window.CoursePager?.refresh();}
 function showSample(i){const sim=window.LightDoubleSlitSimulation;if(sim)sim.selectY(sim.targetY(ratios[i]),false);showWork();all('[data-sample-answer]').forEach(e=>e.hidden=Number(e.dataset.sampleAnswer)!==i);all('[data-sample-tab]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.sampleTab)===i)));}
 function restoreRecord(i){
  const r=records[i],done=Number.isFinite(r?.r1)&&Number.isFinite(r?.r2)&&Number.isFinite(r?.ratio);
  $('[data-record-status="'+i+'"]').textContent=done?'已記錄所點選位置的波程差與兩光源之波程。':'點選模型中的位置，記錄這一筆資料。';
  $('[data-saved-ratio="'+i+'"]').textContent=done?r.ratio.toFixed(3)+' λ':'尚未記錄';
  for(const n of [1,2]){
   $('[data-saved-r'+n+'="'+i+'"]').textContent=(n===1?'r₁＝':'r₂＝')+(done?r['r'+n].toFixed(3)+' λ':'');
   if(done&&value('L_Q5_R'+n+'_'+i)!==r['r'+n].toFixed(6))set('L_Q5_R'+n+'_'+i,r['r'+n].toFixed(6));
  }
  if(done&&value('L_Q5_RATIO_'+i)!==r.ratio.toFixed(6))set('L_Q5_RATIO_'+i,r.ratio.toFixed(6));
  field('L_Q5_TYPE_'+i).disabled=!done;field('L_Q5_DELTA_'+i).disabled=!done;
 }
 function summaryTable(){
  all('[data-q5-summary]').forEach(el=>{const key=el.dataset.q5Summary,q='L_Q5_'+key,f=field(q);let text=f?.value||'';if(f?.tagName==='SELECT')text=f.value?f.selectedOptions[0].textContent:'';else if(text){text=Number(text).toFixed(3)+' λ';if(key.startsWith('R1_'))text='r₁＝'+text;if(key.startsWith('R2_'))text='r₂＝'+text;}el.textContent=text;});
 }
 document.addEventListener('input',summaryTable);document.addEventListener('change',summaryTable);summaryTable();
 function record(i,reading){
  const sim=window.LightDoubleSlitSimulation;if(!sim)return false;
  const r=reading||sim.read(sim.selectionY);if(Math.abs(r.ratio-ratios[i])>.003)return false;
  const lambda=sim.geometry().lambda,prior=records[i];
  records[i]={...prior,ratio:r.ratio,r1:r.r1/lambda,r2:r.r2/lambda,delta:r.delta/lambda,screenY:reading?.screenY??sim.selectionY,observedAt:prior?.observedAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  set('L_Q5_DATA_RECORD',JSON.stringify(records));restoreRecord(i);return true;
 }
 all('[data-sample-tab]').forEach(b=>b.onclick=()=>showSample(Number(b.dataset.sampleTab)));ratios.forEach((_,i)=>restoreRecord(i));showSample(0);
 document.addEventListener('inquiry-checkpoint',e=>{if(e.detail?.kind==='wavepath_position_selected'){const i=ratios.findIndex(r=>Math.abs(r-e.detail.ratio)<.003);if(i>=0){showSample(i);record(i,e.detail);}}if(e.detail?.kind==='independent_conclusion_preserved'){reviewState();window.CoursePager?.next();}});
 const boxes=all('[data-worksheet-ai-mode]');for(const box of boxes){box.checked=value('L_AI_MODE').includes(box.dataset.worksheetAiMode);box.onchange=()=>set('L_AI_MODE',boxes.filter(b=>b.checked).map(b=>b.dataset.worksheetAiMode).join('；'));}
 function reviewState(){const locked=!!value('L_AI_OWN_LOCK');const button=$('[data-preserve-own]');if(button)button.hidden=locked;const status=$('[data-own-status]');if(status)status.textContent=locked?'Q6回答已保留；Q7再請AI給予回饋。':'';window.CoursePager?.refresh();}reviewState();
 function original(){const p=$('[data-original-hypothesis]');if(p)p.textContent=value('L_Q3_INITIAL')||'初步解釋以圖表示。';const c=$('[data-drawing-qid="L_Q3_INITIAL_DRAW"]'),img=$('[data-original-hypothesis-drawing]');if(c&&img){img.hidden=c.dataset.attempted!=='true';if(!img.hidden)img.src=c.toDataURL('image/png');}}
 document.addEventListener('input',original);document.addEventListener('inquiry-drawing-changed',original);document.addEventListener('light-reader-page',original);original();
 function conclusion(){const text=$('[data-original-conclusion]');if(text)text.textContent=value('L_Q7_OWN')||'我的回答以圖表示。';const c=$('[data-drawing-qid="L_Q6_CONCLUSION_DRAW"]'),img=$('[data-original-conclusion-drawing]');if(c&&img){img.hidden=c.dataset.attempted!=='true';if(!img.hidden)img.src=c.toDataURL('image/png');}}
 document.addEventListener('light-reader-page',conclusion);document.addEventListener('inquiry-drawing-changed',conclusion);conclusion();
 $('[data-copy-q6]')?.addEventListener('click',async()=>{const prompt='請閱讀我對光的干涉現象的解釋，給我回饋：哪些說明正確、哪些需要補充或修正？請使用高中物理用語。\n我的Q6回答：'+(value('L_Q7_OWN')||'請參考我提供的圖像回答。');try{await navigator.clipboard.writeText(prompt);$('[data-q6-copy-status]').textContent=value('L_Q7_OWN')?'已複製，請貼到教師指定的AI。':'已複製回饋請求，請另將Q6圖像提供給AI。';}catch{$('[data-q6-copy-status]').textContent='請將左側Q6回答提供給AI，請它針對正確之處及需補充或修正之處給予回饋。';}});
 $('[data-remedial-q4]')?.addEventListener('click',()=>{$('#paths-note').close();$('[data-wave-case="opposite"]').click();window.CoursePager?.reveal($('#light-wave-comparison'));});
 function overview(){const host=$('#lr-answer-overview');if(!host)return;host.replaceChildren(...[1,2,3,4].map(i=>{const answer=$('[data-concept-choice="'+i+'"]:checked')?.value,row=document.createElement('div');row.className='lr-answer-row';row.innerHTML='<span>第'+i+'題</span><b>'+(answer?'已選 '+answer:'尚未選答')+'</b>';return row;}));}
 document.addEventListener('change',overview);overview();
 window.LightWorksheet11={record,showWork,showSample,showPath(){},showFirstIncompletePath(){},showFirstIncomplete(){showSample(Math.max(0,ratios.findIndex((_,i)=>!Number.isFinite(records[i]?.r1)||!value('L_Q5_RATIO_'+i)||!value('L_Q5_TYPE_'+i)||!value('L_Q5_DELTA_'+i))));},snapshot:()=>JSON.parse(JSON.stringify(records))};
})();
