(() => {
 function $(s,r=document){
  const found=r.querySelector(s);if(found||r===document)return found;
  const original=r.__pgOriginal||r;
  if(original!==r){const match=original.querySelector(s);if(match)return match;}
  for(const part of document.querySelectorAll('[data-pg-clone]')){
   if(part.__pgOriginal===original){const match=part.querySelector(s);if(match)return match;}
  }
  return null;
 }
 const $$=(s,r=document)=>[...r.querySelectorAll(s)];
 const val=q=>$(`[data-qid="${q}"]`)?.value||'';
 function set(q,v){const e=$(`[data-qid="${q}"]`);if(!e)return;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}

 const planIds=['W_Q2_FOCUS','W_Q2_RECORD'];
 function syncPlan(){
  if(!planIds.every(id=>val(id).trim()))return;
  const summary=['比較重點：'+val(planIds[0]),'紀錄方式：'+val(planIds[1])].join('\n');
  if(val('W_Q2_PLAN')!==summary)set('W_Q2_PLAN',summary);
 }
 if($('[data-qid="W_Q2_FOCUS"]')){planIds.forEach(id=>$('[data-qid="'+id+'"]').addEventListener('change',syncPlan));syncPlan();}
 $$('[data-inquiry-return]').forEach(b=>b.addEventListener('click',()=>{
  const target=$(b.dataset.inquiryReturn);if(!target)return;
  const stage=target.closest('[data-stage]');if(stage){const n=stage.dataset.stage;const nav=$(`[data-target-stage="${n}"], [data-nav="${n}"]`);if(nav&&!nav.disabled)nav.click();}
  document.dispatchEvent(new CustomEvent('inquiry-return',{detail:{target:b.dataset.inquiryReturn,reason:b.closest('details')?.querySelector('.inquiry-difficulty')?.textContent||b.closest('details')?.querySelector('summary')?.textContent}}));
  setTimeout(()=>{window.CoursePager?.reveal(target);target.scrollIntoView({behavior:'smooth',block:'start'});target.setAttribute('tabindex','-1');target.focus({preventScroll:true});},80);
 }));
 function unlockAI(b){const q=b.dataset.ownQid,p=b.dataset.preserveOwn;const own=$(`[data-qid="${q}"]`);if(!own)return;
  const ready=Boolean(val(p+'_OWN_LOCK'));own.disabled=ready;b.disabled=ready;
  const panel=$('[data-ai-panel]',$('#'+p.toLowerCase()));if(panel)panel.hidden=!ready;
  $('[data-own-status]',b.parentElement).textContent=ready?'原結論已保留。請以課堂資料查核，最後修訂寫在省思欄。':'';
 }
 $$('[data-preserve-own]').forEach(b=>{unlockAI(b);b.addEventListener('click',()=>{
  const q=b.dataset.ownQid,p=b.dataset.preserveOwn;if(!val(q).trim()&&!(p==='L_AI'&&document.querySelector('[data-drawing-qid="L_Q6_CONCLUSION_DRAW"]')?.dataset.attempted==='true')){$('[data-own-status]',b.parentElement).textContent='請先寫出自己的物理解釋。';return;}
  set(p+'_OWN_LOCK',new Date().toISOString());unlockAI(b);
  document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{qid:q,kind:'independent_conclusion_preserved'}}));
 });});
 $$('[data-copy-inquiry-prompt]').forEach(b=>b.addEventListener('click',async()=>{
  const p=b.dataset.copyInquiryPrompt,root=b.closest('[data-ai-panel]');
  const own=val(p==='W_AI'?'W_Q7_OWN':'L_Q7_OWN'),plan=val(p+'_PLAN');
  if(!plan.trim()){$('[data-ai-status]',root).textContent='先填寫查核問題與課堂數值／圖像關係，再複製。';return;}
  const prompt='請只檢查我的物理解釋，最多回覆80字：指出一項有資料支持的說法、一項需補資料或條件的說法。使用高中物理用語，不新增量測數字、不代寫答案。'+(p==='W_AI'?'模型每列波相對振幅1，忽略反射與衰減。':'使用同相、反相、建設性干涉、破壞性干涉及光的強度等高中物理用語。')+'\n我的課堂資料與問題：'+plan+'\n我保留的原結論：'+own;
  $('[data-prompt-template]',root).textContent=prompt;
  try{await navigator.clipboard.writeText(prompt);$('[data-ai-status]',root).textContent='已複製，可貼至教師指定AI。';}catch(_){$('[data-ai-status]',root).textContent='瀏覽器未開放複製，請直接選取上方提示文字。';}
 }));
 $$('[data-ai-fallback]').forEach(b=>b.addEventListener('click',()=>{
  const p=b.dataset.aiFallback,root=b.closest('[data-ai-panel]');set(p+'_MODE','紙本AI文本查核');set(p+'_SOURCE',p==='W_AI'?'W-AI教師查核卡':'L-AI教師查核卡');set(p+'_VERSION','未提供');set(p+'_DATE',new Date().toLocaleDateString('sv-SE'));set(p+'_QUOTE',$('[data-fallback-text]',root).textContent);$('[data-ai-status]',root).textContent='已載入教師查核卡。請回到課堂圖表填寫判斷，這不記為學生實際操作AI。';
 }));
 const pq=$('[data-reveal-pq]');if(pq){const show=()=>{$$('[data-pq-sum]').forEach(e=>e.style.display='');pq.disabled=true;$$('[data-qid="L_Q5_P_PRED"],[data-qid="L_Q5_Q_PRED"]').forEach(e=>e.disabled=true);$('[data-pq-status]').textContent='預測已保留。切換A、B案例，對照合成曲線與屏幕亮暗，再完成核對。';};if(val('L_Q5_REVEALED'))show();pq.addEventListener('click',()=>{if(!val('L_Q5_P_PRED').trim()||!val('L_Q5_Q_PRED').trim()){$('[data-pq-status]').textContent='先填A、B兩類的預測。';return;}set('L_Q5_REVEALED',new Date().toISOString());show();});}

 $$('[data-check-inquiry]').forEach(b=>b.addEventListener('click',()=>{
  if(b.dataset.inferenceCheck)return;
  const root=b.parentElement,status=$('[data-check-status]',root);
  const needed=(b.dataset.attemptQids||'').split(',').filter(Boolean);
  if(needed.some(q=>!val(q).trim())){status.textContent='先留下你自己的紀錄或解釋，再開啟核對。';return;}
  if(b.dataset.attemptDrawing){let drawn=false;const c=$(`[data-drawing-qid="${b.dataset.attemptDrawing}"]`);drawn=c?.dataset.attempted==='true';try{const course=window.COURSE_CONTENT;const st=JSON.parse(localStorage.getItem(course.resourceId+':'+course.schemaVersion));drawn=drawn||Boolean(st?.drawings?.[b.dataset.attemptDrawing]);}catch(_){}if(!drawn&&!val(b.dataset.attemptAlt).trim()){status.textContent='先在底圖作圖，或完成文字替代說明，再核對。';return;}}
  $('[data-check-feedback]',root).hidden=false;status.textContent='核對已開啟。對照後保留原想法，修訂寫出證據及理由。';
  document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'self_check_opened',target:b.dataset.checkInquiry}}));
 }));
})();
