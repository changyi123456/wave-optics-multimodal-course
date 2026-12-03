/* Presence-only guard for student page navigation. */
(() => {
  'use strict';
  const course=window.COURSE_CONTENT;
  const field=q=>document.querySelector(`[data-qid="${q}"]`);
  const value=q=>{
    const nodes=[...document.querySelectorAll(`[data-qid="${q}"]`)];
    if(nodes[0]?.matches('[type=radio],[type=checkbox]'))return nodes.some(e=>e.checked);
    return Boolean(String(nodes[0]?.value||'').trim());
  };
  const drawingGroups=course.resourceId==='physics-wave-interference-lesson-1'
    ? [['L1_Q01_ROPE_DRAW','L1_Q01_ROPE_DRAW_ALT'],['W_Q1_B_DRAW','W_Q1_B'],['W_Q6_DRAW','W_Q6_ALT']]
    : [['L2_Q01_PATTERN_DRAW','L2_Q01_PATTERN_DRAW_ALT'],['L2_Q02_OBSERVATION_DRAW','L2_Q02_OBSERVATION_DRAW_ALT'],['L_Q3_INITIAL_DRAW','L_Q3_INITIAL'],['L_Q3_REVISION_DRAW','L_Q3_SUPPLEMENT'],['L_Q6_CONCLUSION_DRAW','L_Q7_OWN']];
  function drawn(q){
    const canvas=document.querySelector(`[data-drawing-qid="${q}"]`);
    if(canvas?.dataset.attempted)return canvas.dataset.attempted==='true';
    try{return Boolean(JSON.parse(localStorage.getItem(`${course.resourceId}:${course.schemaVersion}`))?.drawings?.[q]);}catch(_){return false;}
  }
  function issues(page){
    if(!page)return [];
    const stage=page.closest('[data-stage]'),number=stage?.dataset.stage;
    const required=course.validation?.[number]?.required||[];
    const missing=required.filter(q=>{
      const element=field(q);
      return element&&element.type!=='hidden'&&page.contains(element)&&!element.closest('[hidden]')&&!value(q);
    }).map(q=>window.InquiryValidation.issue(q));
    const pages=[...stage.querySelectorAll(':scope > .pg-page')];
    for(const [drawing,alt] of drawingGroups){
      const canvas=document.querySelector(`[data-drawing-qid="${drawing}"]`),text=field(alt);
      if(!canvas||!text||!stage.contains(canvas)||drawn(drawing)||value(alt))continue;
      // A drawing and its alternate text can occupy adjacent pages. Require one
      // answer at the later alternative, so choosing text never creates a trap.
      const entries=[canvas,text].filter(e=>!e.closest('[hidden]:not(.pg-page)'));
      const last=Math.max(...entries.map(e=>pages.indexOf(e.closest('.pg-page'))));
      if(pages.indexOf(page)===last){
        const target=page.contains(text)?text:canvas;
        missing.push({message:'請完成作圖，或填寫替代文字，兩者擇一即可。',selector:target===text?`[data-qid="${alt}"]`:`[data-drawing-qid="${drawing}"]`});
      }
    }
    missing.push(...(window.InquiryInference?.pageIssues(page)||[]));
    return missing;
  }
  const hint=document.createElement('div');hint.className='pg-gate-note';hint.hidden=true;hint.setAttribute('aria-live','polite');document.body.append(hint);
  function note(missing){hint.hidden=!missing.length;hint.textContent=missing.some(i=>i.inference)?'本頁推論尚待修正，請依提示回看觀察證據。':missing.length?`本頁還有 ${missing.length} 項必填未完成。`:'';}
  function allow(page){
    const missing=issues(page);note(missing);
    if(missing.length){
      const first=document.querySelector(missing[0].selector);
      first?.focus({preventScroll:true});return false;
    }
    // Preserve the student's own conclusion before the AI panel opens. A filled
    // conclusion is sufficient; no extra hidden token or correctness check.
    page.querySelectorAll('[data-preserve-own]:not(:disabled)').forEach(button=>{
      if(value(button.dataset.ownQid)||document.querySelector('[data-drawing-qid="L_Q6_CONCLUSION_DRAW"]')?.dataset.attempted==='true')button.click();
    });
    return true;
  }
  window.InquiryPageGate={issues,note,allow};
  const refresh=()=>window.CoursePager?.refresh();
  document.addEventListener('input',refresh);
  document.addEventListener('change',refresh);
  document.addEventListener('pointerup',()=>setTimeout(refresh,0));
  document.addEventListener('click',()=>setTimeout(refresh,0));
  refresh();
})();
