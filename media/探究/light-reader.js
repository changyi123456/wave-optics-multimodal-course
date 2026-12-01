/* Task-based reader for the light activity. Original inputs/canvases are never cloned. */
(() => {
 'use strict';
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const stages=all('.lesson-stage'),positions=new Map();let activePage=null,booted=false;
 const bar=document.createElement('nav');bar.className='pg-bar lr-reader-bar';bar.setAttribute('aria-label','學習活動翻頁');bar.innerHTML='<button type="button" class="pg-prev" aria-label="上一頁">‹</button><div class="pg-status"><span class="pg-title"></span><select class="lr-page-select" aria-label="跳到本階段頁面"></select><b class="pg-count"></b><span class="lr-ready"></span></div><button type="button" class="pg-next" aria-label="下一頁">›</button>';
 const previous=bar.querySelector('.pg-prev'),nextButton=bar.querySelector('.pg-next'),jump=bar.querySelector('select');
 function stage(){return stages.find(s=>!s.hidden);}
 function available(s){return [...s.querySelectorAll('.lr-page')].filter(p=>{if(p.dataset.readerFeedback)return !$('[data-concept-feedback="'+p.dataset.readerFeedback+'"]').hidden;if(p.closest('#light-answer-key'))return !$('#light-answer-key').hidden;return true;});}
 function layout(){const h=Math.max(240,innerHeight-$('#lesson-main').getBoundingClientRect().top-parseFloat(getComputedStyle($('#lesson-main')).paddingTop)-68);document.documentElement.style.setProperty('--lr-page-height',h+'px');}
 function requiredIssues(page){
   if(page.dataset.readerFeedback||page.closest('#light-answer-key'))return [];
   const base=window.InquiryPageGate?.issues(page)||[];
   if(page.dataset.readerPage==='q7'&&!document.querySelector('[data-qid="L_AI_OWN_LOCK"]').value)base.push({message:'請先保留個人結論，再完成查核計畫。',selector:'[data-preserve-own="L_AI"]'});
   if(page.dataset.readerPage==='q5-paths'&&!window.InquiryInference?.result('light-path-observation').ok)base.push({message:'請完成亮紋B與暗紋D的比較。',selector:'[data-path-tab="D"]'});
   if(page.dataset.readerPage==='q5'){
     const result=window.InquiryInference?.result('light-wavepath');
     if(result&&!result.ok)base.push({message:'請先完成四個波程差的預測與觀察。',selector:'[data-q5-work="compare"]'});
   }
   return base;
 }
 function update(){if(!booted)return;layout();const s=stage();if(!s)return;const pages=available(s);s.__pgPages=pages;let i=pages.indexOf(activePage);if(i<0){i=Math.min(positions.get(s)||0,pages.length-1);activePage=pages[Math.max(0,i)];}
   s.__pgIndex=Math.max(0,i);s.__pgReady=true;
   for(const st of stages)for(const p of st.querySelectorAll('.lr-page')){p.classList.add('pg-page');p.hidden=st!==s||p!==activePage;}
   const hasFields=!!activePage?.querySelector('input:not([type=hidden]),select,textarea');bar.querySelector('.lr-ready').textContent=hasFields&&!requiredIssues(activePage).length?'紀錄完成':'';positions.set(s,s.__pgIndex);if(window.parent!==window&&activePage)window.parent.postMessage({type:'local-course-state',title:activePage.dataset.pageTitle,page:null},'*');previous.disabled=s.__pgIndex===0;nextButton.disabled=s.__pgIndex===pages.length-1;
   bar.querySelector('.pg-count').textContent=(s.__pgIndex+1)+' / '+pages.length;
   bar.querySelector('.pg-title').textContent=activePage?.dataset.pageTitle||'';
   const signature=pages.map(p=>p.dataset.readerPage).join('|');if(jump.dataset.signature!==signature){jump.replaceChildren(...pages.map((p,j)=>{const o=document.createElement('option');o.value=String(j);o.textContent=(j+1)+'　'+p.dataset.pageTitle;return o;}));jump.dataset.signature=signature;}jump.value=String(s.__pgIndex);
   document.dispatchEvent(new CustomEvent('light-reader-page',{detail:{id:activePage?.dataset.readerPage,index:s.__pgIndex,count:pages.length}}));
 }
 function show(page){if(!page)return false;all('dialog[open]').forEach(d=>d.close());activePage=page;update();page.scrollTop=0;return true;}
 function next(){const s=stage(),pages=available(s),i=pages.indexOf(activePage),issues=requiredIssues(activePage);if(issues.length){window.InquiryValidation?.show(activePage.querySelector('.lr-page-validation')||makeValidation(activePage),issues);if(activePage.dataset.readerPage==='q5')window.LightWorksheet11?.showFirstIncomplete();if(activePage.dataset.readerPage==='q5-paths')window.LightWorksheet11?.showFirstIncompletePath();return false;}window.InquiryPageGate?.allow(activePage);return show(pages[i+1]);}
 function makeValidation(page){const e=document.createElement('div');e.className='validation lr-page-validation';e.setAttribute('role','alert');page.append(e);return e;}
 function prev(){const s=stage(),pages=available(s);return show(pages[pages.indexOf(activePage)-1]);}
 function reveal(target){if(!target)return false;const dialog=target.closest('dialog');if(dialog){if(!dialog.open)dialog.showModal();return true;}all('dialog[open]').forEach(d=>d.close());const details=target.closest('details');if(details)details.open=true;const path=target.closest('[data-path-case]');if(path)window.LightWorksheet11?.showPath(path.dataset.pathCase);const sample=target.closest('[data-sample-answer]');if(sample)window.LightWorksheet11?.showSample(Number(sample.dataset.sampleAnswer));const work=target.closest('[data-q5-panel]');if(work)window.LightWorksheet11?.showWork(work.dataset.q5Panel);const page=target.closest('.lr-page')||target.querySelector?.('.lr-page');return show(page);}
 previous.onclick=prev;nextButton.onclick=next;jump.onchange=()=>show(available(stage())[Number(jump.value)]);
 window.CoursePager={next,prev,reveal,refresh:update,info:()=>{const s=stage();return s?{index:s.__pgIndex||0,count:available(s).length,mode:'lesson'}:null;},pages:()=>available(stage()).map(p=>({id:p.dataset.readerPage,title:p.dataset.pageTitle}))};
 document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,canvas,dialog'))return;if(['ArrowRight','PageDown'].includes(e.key)){e.preventDefault();next();}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();prev();}});
 function boot(){if(booted)return;booted=true;document.documentElement.classList.add('pg-on','pg-lesson','lr-on');document.body.append(bar);for(const st of stages)new MutationObserver(()=>{if(!st.hidden){activePage=null;update();}}).observe(st,{attributes:true,attributeFilter:['hidden']});
   document.addEventListener('change',()=>requestAnimationFrame(update));document.addEventListener('input',()=>requestAnimationFrame(update));document.addEventListener('inquiry-checkpoint',()=>requestAnimationFrame(update));window.addEventListener('resize',update);
   new MutationObserver(records=>{if(records.some(r=>r.target.matches?.('[data-concept-feedback],#light-answer-key,#download-panel')))requestAnimationFrame(update);}).observe($('#lesson-main'),{attributes:true,attributeFilter:['hidden'],subtree:true});
   all('[data-open-note]').forEach(b=>b.onclick=()=>{const d=document.getElementById(b.dataset.openNote);if(d&&!d.open)d.showModal();});all('[data-close-note]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
   const menu=$('#menu-toggle');if(menu)menu.hidden=true;update();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
