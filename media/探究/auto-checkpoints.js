/* Manual check actions become non-interactive anchors; automatic inference and gating remain. */
(() => {
 'use strict';
 for(const button of document.querySelectorAll('button[data-inference-check],button[data-light-check]')){
  const anchor=document.createElement('span');
  for(const attr of button.attributes)if(attr.name.startsWith('data-')||attr.name==='id'||attr.name==='hidden')anchor.setAttribute(attr.name,attr.value);
  anchor.className='auto-check-anchor';anchor.setAttribute('aria-hidden','true');button.replaceWith(anchor);
  anchor.closest('.inquiry-summary,.inference-drawing-check')?.classList.add('auto-check-feedback');
 }
 // Keep feedback on the page containing the inference, never on a separate page.
 const pathAnchor=document.querySelector('[data-light-check="light-path-observation"]');
 const observation=document.querySelector('.light-observation-task');
 if(pathAnchor&&observation)observation.append(pathAnchor.closest('.inquiry-summary'));
 for(const root of document.querySelectorAll('.auto-check-feedback')){
  if(root.closest('[data-pg-atomic]'))continue;
  const previous=root.previousElementSibling;
  if(previous?.matches('label,.inquiry-fields,.table-wrap,.table-scroll')){
   const group=document.createElement('section');group.setAttribute('data-pg-atomic','');
   previous.before(group);group.append(previous,root);
  }
 }
 // Keep a prediction, its drawing and its answer on the same page.
 const rope=document.querySelector('#draw-rope-q1')?.closest('.prediction-block');
 if(rope){
  const a=document.createElement('section');a.className='rope-prediction-case rope-case-a';a.setAttribute('data-pg-atomic','');
  const first=rope.querySelector('.step-heading');first.before(a);
  for(const selector of ['.step-heading','.teacher-prompt','.scenario-response','.response-grid']){const el=rope.querySelector(selector);if(el)a.append(el);}
  const prompt=a.querySelector('.teacher-prompt');if(prompt){const detail=document.createElement('details');detail.className='teacher-prompt';const summary=document.createElement('summary');summary.textContent='觀察提示';detail.append(summary);while(prompt.firstChild)detail.append(prompt.firstChild);prompt.replaceWith(detail);}
  const bCanvas=document.querySelector('#draw-rope-b-q1'),b=bCanvas.closest('.response-block'),alt=b.nextElementSibling,submit=rope.querySelector('.q1-submit-check');
  const page=document.createElement('section');page.className='rope-prediction-case rope-case-b';page.setAttribute('data-pg-atomic','');b.before(page);page.append(b);if(alt?.matches('.inquiry-fields'))page.append(alt);if(submit)page.append(submit);
  // The source wave, direction choice and text alternative share the left column.
  // Keep the drawing in the right column instead of reserving a blank lower-left area.
  const scene=a.querySelector('.prediction-scene'),answer=a.querySelector('.compact-response');
  const direction=a.querySelector('.response-grid');
  if(scene&&direction)scene.append(direction);
  const aText=document.querySelector('[data-qid="L1_Q01_ROPE_DRAW_ALT"]')?.closest('label');
  if(answer&&aText)answer.append(aText);
  const aToolbar=document.createElement('div');aToolbar.className='rope-drawing-toolbar';
  const aHelp=answer?.querySelector('p'),aClear=answer?.querySelector('[data-canvas-target]');
  if(aHelp) aToolbar.append(aHelp);if(aClear)aToolbar.append(aClear);
  if(answer){a.querySelector('#draw-rope-q1').before(aToolbar);answer.querySelector('.draw-toolbar')?.remove();}
  // Case B uses the same two-column work area. Both written fields stay beside the drawing.
  const visuals=document.createElement('div');visuals.className='rope-case-b-visuals';
  const left=document.createElement('div'),right=document.createElement('div');left.className='rope-case-b-records';right.className='rope-case-b-drawing';
  b.querySelector('svg').before(visuals);visuals.append(left,right);left.append(b.querySelector('svg'));
  const altLabel=alt?.querySelector('label');if(altLabel)left.append(altLabel);
  const reason=submit?.querySelector('.q1-reason-field');if(reason)right.append(reason);
  const bClear=b.querySelector('[data-canvas-target]');if(bClear)right.prepend(bClear);if(reason)reason.before(bCanvas);else right.append(bCanvas);
  if(alt&&!alt.querySelector('textarea,input,select'))alt.remove();
  if(submit)submit.classList.add('q1-completion-footer');

 }
 const prediction=document.querySelector('#prediction-pad')?.closest('.question-card');
 if(prediction){prediction.setAttribute('data-pg-atomic','');prediction.classList.add('light-prediction-complete');}
 const pq=document.querySelector('#l-q5:not(:has(#wavepath-record))');
 if(pq){const visual=document.createElement('section');visual.className='light-pq-intro';visual.setAttribute('data-pg-atomic','');pq.prepend(visual);for(const child of [...pq.children]){if(child===visual)continue;if(child.matches('.light-pq-response'))break;visual.append(child);}}
 const waterDone=document.querySelector('[data-complete-stage="2"]')?.closest('.stage-actions');
 const waterFinal=document.querySelector('.water-final-summary');
 if(waterFinal&&waterDone)waterFinal.append(waterDone);
 const lightDone=document.querySelector('#complete-observation')?.closest('.stage-actions,.card-actions');
 const lightDrawing=document.querySelector('#l-q4 .light-pq-response')||document.querySelector('.light-path-drawing');
 if(lightDone&&lightDrawing)lightDrawing.append(lightDone);

 // An observation status is part of its simulator, not an independent reading page.
 const ropeLab=document.querySelector('.rope-lab'),seen=document.querySelector('#rope-observation-status');
 if(ropeLab&&seen){ropeLab.setAttribute('data-pg-atomic','');ropeLab.setAttribute('data-pg-break-before','');seen.setAttribute('aria-label','繩波模擬觀察進度');ropeLab.append(seen);}
 window.InquiryInference?.refreshFeedback();
})();
