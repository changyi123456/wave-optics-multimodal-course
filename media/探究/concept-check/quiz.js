/* One four-item single-choice bank; first attempt and later revisions stay separate. */
(() => {
  'use strict';
  const bank=window.LightConceptCheckBank,root=document.querySelector('[data-concept-context]');
  if(!bank||!root)return;
  const context=root.dataset.conceptContext,record=document.querySelector('[data-qid="L_CONCEPT_RECORD"]');
  const storageKey='wave-optics:concept-check:'+context+':'+bank.version;
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const clone=x=>JSON.parse(JSON.stringify(x));
  let state={version:bank.version,answers:{},first:null,revisions:[],models:null,previousVersions:[]};
  const archive=s=>({version:s.version,answers:s.answers,first:s.first,revisions:s.revisions,models:s.models});
  try{
    const saved=JSON.parse(context==='lesson'?record?.value||'null':localStorage.getItem(storageKey));
    if(saved?.version===bank.version)state={...state,...saved};
    else if(saved?.version)state.previousVersions=[...(saved.previousVersions||[]),archive(saved)].slice(-5);
    else if(context==='book'){
      const prefix='wave-optics:concept-check:book:',previous=[];
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);if(!key?.startsWith(prefix)||key===storageKey)continue;
        try{const older=JSON.parse(localStorage.getItem(key));if(older?.version&&older.version!==bank.version)previous.push(...(older.previousVersions||[]),archive(older));}catch{}
      }
      state.previousVersions=[...new Map(previous.map(s=>[s.version,s])).values()].sort((a,b)=>a.version.localeCompare(b.version)).slice(-5);
    }
  }catch{}
  const answers=()=>Object.fromEntries(bank.items.map(q=>[q.id,$('[data-concept-choice="'+q.id+'"]:checked')?.value||'']));
  function save(){state.answers=answers();state.models=window.LightConceptModels?.snapshot()||null;const json=JSON.stringify(state);if(record){record.value=json;record.dispatchEvent(new Event('input',{bubbles:true}));}else try{localStorage.setItem(storageKey,json);}catch{} }
  function reveal(target){
    const stage=target.closest('[data-stage]');
    if(stage){document.querySelector('[data-nav="'+stage.dataset.stage+'"]')?.click();if(stage.hidden)return false;}
    const details=target.closest('details');if(details)details.open=true;
    setTimeout(()=>{window.CoursePager?.reveal(target);target.tabIndex=-1;target.focus({preventScroll:true});},110);
    return true;
  }
  function review(q){
    const selector=context==='lesson'?q.studentTarget:q.bookTarget,target=$(selector);if(!target)return;
    if(!reveal(target))return;
    setTimeout(()=>{
      if(selector==='#double-slit-sim'){
        $('[data-sim-view="model"]')?.click();const sim=window.LightDoubleSlitSimulation;
        if(sim&&q.reviewRatio!==undefined){sim.selectY(sim.targetY(q.reviewRatio),false);const sample=[0,.5,1,1.5].indexOf(q.reviewRatio);if(sample>=0)window.LightWorksheet11?.showSample(sample);}
      }
      $('.concept-return-trail')?.remove();
      const back=document.createElement('button');back.type='button';back.className='btn btn-light concept-return-trail';back.textContent='觀察後回第'+q.id+'題修訂';
      back.onclick=()=>{back.remove();reveal($('#concept-item-'+q.id));};
      const host=target.closest('figure,.multimodal-figure,.light-observation-simulator,.panel')||target.parentElement;
      host.prepend(back);window.CoursePager?.reveal(target);
      document.dispatchEvent(new CustomEvent('inquiry-return',{detail:{checkpoint:'concept-'+q.id,target:selector,reason:q.review,attempt:'after-first-submission'}}));
    },260);
  }
  function renderFeedback(attempt){
    window.LightConceptModels?.setAssessmentSubmitted(true);
    for(const q of bank.items){
      const panel=$('[data-concept-feedback="'+q.id+'"]'),selected=attempt.answers[q.id],correct=selected===q.correct;
      panel.hidden=false;panel.classList.toggle('is-correct',correct);panel.classList.toggle('is-wrong',!correct);panel.replaceChildren();
      const status=document.createElement('p');status.className='concept-verdict';status.textContent=(correct?'答對了':'需修正')+'｜本次選'+selected+'；正確答案'+q.correct+'。';
      const target=document.createElement('p');target.className='concept-target';target.textContent='檢核重點：'+q.target;
      const explanation=document.createElement('p');explanation.textContent=q.explanation;
      const prompt=document.createElement('p');prompt.textContent=q.review;
      const button=document.createElement('button');button.type='button';button.className='btn btn-light';button.textContent='回看對應證據，再回本題';button.onclick=()=>review(q);
      panel.append(status,target,explanation,prompt,button);
    }
    const score=$('[data-concept-result]');score.hidden=false;
    score.textContent='首次作答：'+state.first.points+'／4分。'+(state.revisions.length?'本次修訂：'+attempt.points+'／4分；首次結果保留。':'完成後可依解析回看並修訂；首次結果會保留。');
    let overview=$('[data-concept-overview]');
    if(!overview){overview=document.createElement('ol');overview.dataset.conceptOverview='';score.after(overview);}
    overview.replaceChildren();
    for(const q of bank.items){const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.className='concept-result-link';button.textContent='第'+q.id+'題：'+(attempt.answers[q.id]===q.correct?'正確':'需修正')+'，查看解析';button.onclick=()=>reveal($('[data-concept-feedback="'+q.id+'"]')||$('#concept-item-'+q.id));li.append(button);overview.append(li);}
    $('[data-concept-submit]').textContent='重新核對修訂答案';window.CoursePager?.refresh?.();
  }
  function submit(){
    const current=answers(),missing=bank.items.filter(q=>!current[q.id]);
    if(missing.length){$('[data-concept-status]').textContent='尚有'+missing.length+'題未選答。先完成四題，再提交。';reveal($('#concept-item-'+missing[0].id));return false;}
    const attempt={version:bank.version,context,submittedAt:new Date().toISOString(),answers:clone(current),points:bank.items.filter(q=>current[q.id]===q.correct).length,models:window.LightConceptModels?.snapshot()||null};
    if(!state.first)state.first=clone(attempt);else{const last=state.revisions.at(-1)||state.first;if(JSON.stringify(last.answers)!==JSON.stringify(current))state.revisions.push(clone(attempt));if(state.revisions.length>20)state.revisions=state.revisions.slice(-20);}
    save();$('[data-concept-status]').textContent='四題已提交；可逐題看解析及回看。';renderFeedback(attempt);
    document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'concept_check_submitted',version:bank.version,firstPoints:state.first.points,currentPoints:attempt.points,answers:current,isRevision:state.revisions.length>0}}));
    return true;
  }
  for(const input of all('[data-concept-choice]')){input.checked=state.answers[input.dataset.conceptChoice]===input.value;input.addEventListener('change',()=>{save();$('[data-concept-status]').textContent=state.first?'答案已修改，請重新核對；首次結果不變。':'已選答'+Object.values(answers()).filter(Boolean).length+'／4題。';});}
  $('[data-concept-submit]').addEventListener('click',submit);
  if(state.first){renderFeedback(state.revisions.at(-1)||state.first);$('[data-concept-status]').textContent='已還原先前作答；首次結果保留。';}
  else if(state.previousVersions.length){$('[data-concept-status]').textContent='題目已更新；舊版作答紀錄保留，本版請重新作答。';}
  window.LightConceptModels?.restore(state.models);
  document.addEventListener('light-concept-model-change',save);
  window.LightConceptCheck={hasFirst:()=>!!state.first,submit,answers,record:()=>clone(state),review};
})();
