/* Evidence-based return loops for the revised rope/water inquiry. */
(() => {
 'use strict';
 if(window.COURSE_CONTENT?.resourceId!=='physics-wave-interference-lesson-1')return;
 const $=s=>document.querySelector(s),field=q=>$('[data-qid="'+q+'"]'),value=q=>field(q)?.value||'';
 const expected={W_Q2_A_SUM:'＋1.8',W_Q2_B_SUM:'0',W_Q2_A_AFTER:'各沿原方向繼續前進',W_Q2_B_AFTER:'各沿原方向繼續前進',W_Q5A_CONSTRUCTIVE:'A1',W_Q5A_DESTRUCTIVE:'B1',W_Q5A_COMPARE:'A1振幅為2；B1整個週期的合成位移皆為0',W_Q6_ALT:'節線6條，腹線5條',W_Q6_RULE:'左右對稱，腹線與節線交錯排列，彼此不相交'};
 for(const p of ['A1','B1'])for(let i=0;i<4;i++)expected['W_Q5A_'+p+'_'+i]=(p==='A1'?['0','最高','0','最低']:['0','0','0','0'])[i];
 const groups={
  'rope-observation':{qids:['W_Q2_A_SUM','W_Q2_A_AFTER','W_Q2_B_SUM','W_Q2_B_AFTER'],target:'#rope-lab-evidence',tip:'有紀錄與模擬證據不符。回看完全重疊時的兩列位移，再用原顏色追蹤通過後的方向。'},
  'water-points':{qids:[...Object.keys(expected).filter(q=>q.startsWith('W_Q5A_'))],target:'#water-points-animation',tip:'請固定A1、B1，回看四個指定時刻，再沿完整週期判斷。瞬間為0不能直接推成整個週期都不動。'},
  'water-drawing':{qids:[],target:'.water-lines-intro',drawing:true,tip:'回看真實水波的整體紋路，再依同類近、中、遠三點連線；腹線用藍色，節線用棕色。'},
  'water-lines':{qids:['W_Q6_ALT','W_Q6_RULE'],target:'.water-lines-drawing',tip:'回到自己的作圖，分別數兩種顏色的線，檢查中央、左右對稱、交錯排列與是否相交。'}
 };
 const canvas=$('#draw-water-lines');
 function curveX(delta,y){const a=Math.abs(delta)/2;return delta===0?0:Math.sign(delta)*a*Math.sqrt(1+y*y/(9-a*a));}
 const lines=[...[-4,-2,0,2,4].map(d=>({d,color:'#2b74a5'})),...[-5,-3,-1,1,3,5].map(d=>({d,color:'#bd5735'}))];
 // The original measurement-point image is 1800 x 1180, plot x=100..1730, y=60..880.
 function physical(p){const x=p.x/canvas.width*1800,y=p.y/canvas.height*1180;return{x:(x-100)/1630*16-8,y:10-(y-60)/820*9};}
 // Freehand work is checked for the eleven branches, not precise mathematical tracing.
 // One stroke belongs to its closest same-color branch; several strokes may complete one branch.
 function curveDistance(line,p){
  const a=Math.abs(line.d)/2,den=9-a*a,root=Math.sqrt(1+p.y*p.y/den);
  const slope=line.d===0?0:Math.sign(line.d)*a*p.y/(den*root);
  return Math.abs(p.x-curveX(line.d,p.y))/Math.sqrt(1+slope*slope);
 }
 function drawingResult(){
  const strokes=canvas?.inquiryStrokes||[];
  if(!strokes.length)return{ok:false,missing:11,reason:'請用兩種畫筆完成腹線與節線。'};
  const coverage=lines.map(()=>new Set()),total=lines.map(()=>new Set());
  for(let i=0;i<lines.length;i++)for(let k=0;k<24;k++){const y=1+(k+.5)/24*9;if(Math.abs(curveX(lines[i].d,y))<=8)total[i].add(k);}
  let bad=0,count=0;
  for(const stroke of strokes){
   const samples=[];
   for(let j=1;j<stroke.points.length;j++){
    const a=stroke.points[j-1],b=stroke.points[j],steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/3));
    for(let n=0;n<=steps;n++){
     const p=physical({x:a.x+(b.x-a.x)*n/steps,y:a.y+(b.y-a.y)*n/steps});count++;
     if(p.y<.65||p.y>10.35||Math.abs(p.x)>8.4){bad++;continue;}
     samples.push(p);
    }
   }
   if(!samples.length)continue;
   const candidates=lines.map((line,i)=>({line,i})).filter(c=>c.line.color===stroke.color);
   for(const c of candidates)c.error=Math.sqrt(samples.reduce((sum,p)=>sum+Math.min(2,curveDistance(c.line,p))**2,0)/samples.length);
   candidates.sort((a,b)=>a.error-b.error);const best=candidates[0];
   if(!best||best.error>.85){bad+=samples.length;continue;}
   for(const p of samples){
    if(curveDistance(best.line,p)>.95){bad++;continue;}
    if(p.y>=1&&p.y<=10)coverage[best.i].add(Math.max(0,Math.min(23,Math.floor((p.y-1)/9*24))));
   }
  }
  // Roughly two fifths of each visible branch is sufficient; endpoints need not meet the frame.
  const missing=lines.filter((_,i)=>coverage[i].size<Math.max(3,Math.ceil(total[i].size*.38))).length;
  const wrong=count?bad/count:1,ok=missing===0&&wrong<=.40;
  return{ok,missing,wrong,reason:missing?`還有 ${missing} 條線的大致走向或顏色需要確認。請檢查中央及兩側是否齊全；不必精準穿過測點或畫到框邊。`:wrong>.40?'有較多線段遠離同類測點。請依同色測點的大致走向連線，手繪彎曲與少量偏移都可以。':'兩種顏色、線的數量與大致排列符合本模型；手繪偏移不影響通過。'};
 }
 function result(id){const g=groups[id];if(g.drawing)return drawingResult();const missing=g.qids.filter(q=>!value(q));const wrong=g.qids.filter(q=>value(q)&&value(q)!==expected[q]);return{ok:!missing.length&&!wrong.length,missing,wrong};}
 function rootFor(button){return button.closest('.inference-drawing-check,.inquiry-summary')||button.parentElement;}
 function feedback(button){const root=rootFor(button);let p=root.querySelector('.inference-feedback,[data-check-status]');if(!p){p=document.createElement('p');root.append(p);}p.classList.add('inference-feedback');return p;}
 function returnTrail(target,source){
  document.querySelector('.inference-backtrail')?.remove();
  const page=target.closest('.pg-page');if(!page||!source)return;
  const back=document.createElement('button');back.type='button';back.className='btn btn-light inference-backtrail';back.textContent='觀察後，回到剛剛的推論';
  back.onclick=()=>{back.remove();const st=source.closest('[data-stage]');document.querySelector('[data-nav="'+st.dataset.stage+'"],[data-target-stage="'+st.dataset.stage+'"]')?.click();setTimeout(()=>{window.CoursePager?.reveal(source);const input=source.closest('[data-pg-atomic],.light-inference-card,.question-card')?.querySelector('select,textarea,input:not([type=hidden]),canvas')||source;input.setAttribute('tabindex','0');input.focus({preventScroll:true});},80);document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'returned_to_inference'}}));};
  const host=target.closest("[data-pg-atomic],.question-card,.sim-card,.lab-card,.panel")||page;
  host.prepend(back);window.CoursePager?.reveal(target);
 }
 function goBack(id,res){const g=groups[id],target=$(g.target);if(!target)return;const stage=target.closest('[data-stage]');if(stage)$('[data-target-stage="'+stage.dataset.stage+'"]')?.click();window.CoursePager?.reveal(target);
  if(id==='water-points'){
   const q=res.wrong?.[0],match=q?.match(/_([0-3])$/);if(match)window.WaterPointEvidence?.controllers.get('water-points-animation')?.setFraction(Number(match[1])/4);
  }
  if(id==='rope-observation'){
   const q=res.wrong?.[0]||''; $('[data-rope-case="'+(q.includes('_B_')?'destructive':'constructive')+'"]')?.click();$('[data-rope-moment="'+(q.endsWith('_AFTER')?'1':'0.5')+'"]')?.click();
  }
  target.setAttribute('tabindex','-1');target.focus({preventScroll:true});returnTrail(target,$('[data-inference-check="'+id+'"]'));document.dispatchEvent(new CustomEvent('inquiry-return',{detail:{target:g.target,reason:g.tip,checkpoint:id}}));
 }
 function render(button){const id=button.dataset.inferenceCheck,g=groups[id];if(!g)return;const res=result(id),p=feedback(button);p.replaceChildren();p.classList.toggle('is-error',!res.ok);p.classList.toggle('is-correct',res.ok);
  if(res.ok)p.textContent=g.drawing?res.reason:'判斷與觀察證據一致，可以繼續。';
  else if(!g.drawing&&res.missing.length)p.textContent='先完成本頁選擇，再核對證據。';
  else{p.append(document.createTextNode((g.drawing?res.reason+' ':'')+g.tip));const b=document.createElement('button');b.type='button';b.className='btn btn-light';b.textContent='返回觀察證據，再修正';b.addEventListener('click',()=>goBack(id,res));p.append(b);}
  document.dispatchEvent(new CustomEvent('inquiry-checkpoint',{detail:{kind:'inference_checked',checkpoint:id,correct:res.ok,wrong:res.wrong,missing:res.missing}}));window.CoursePager?.refresh();
 }
 document.querySelectorAll('[data-inference-check]').forEach(b=>b.addEventListener('click',()=>render(b)));
 function updateReview(){for(const e of document.querySelectorAll('[data-answer-user]')){const q=e.dataset.answerUser,f=field(q);if(f)e.textContent='我的紀錄：'+(f.value||'未填寫（可能以作圖作答）');else if(q.endsWith('_DRAW'))e.textContent='作圖題：對照自己的波形、方向或連線。';}
  for(const e of document.querySelectorAll('[data-choice-text]'))e.textContent=value(e.dataset.choiceText);}
 function update(event){updateReview();const q=event.target?.dataset.qid;if(q)for(const [id,g] of Object.entries(groups))if(g.qids.includes(q)&&g.qids.every(x=>value(x))){const b=$('[data-inference-check="'+id+'"]');if(b)render(b);}}
 document.addEventListener('change',update);document.addEventListener('input',updateReview);updateReview();
 function groupIssue(id){const g=groups[id],r=result(id);return r.ok?null:{message:g.drawing?'請用兩種顏色完成腹線、節線作圖。':'本頁推論尚未符合觀察證據；請依提示回看後修正。',selector:g.drawing?'#draw-water-lines':'[data-qid="'+g.qids[0]+'"]',inference:true};}
 function refreshFeedback(){for(const [id,g]of Object.entries(groups)){const anchor=$('[data-inference-check="'+id+'"]');if(anchor&&(g.drawing?(canvas?.inquiryStrokes?.length>=11):g.qids.every(q=>value(q))))render(anchor);}}

 window.InquiryInference={refreshFeedback,result,drawingResult,groups,pageIssues(page){return Object.entries(groups).filter(([id,g])=>{const b=$('[data-inference-check="'+id+'"]');return b&&page.contains(b)&&!b.closest('[hidden]')&&(g.drawing||g.qids.every(q=>value(q)));}).map(([id])=>groupIssue(id)).filter(Boolean);},stageIssues(n){return Object.keys(groups).filter(id=>Number($('[data-inference-check="'+id+'"]')?.closest('[data-stage]')?.dataset.stage)===n).map(groupIssue).filter(Boolean);}};
 document.addEventListener('inquiry-drawing-changed',event=>{
  if(event.detail?.qid!=='W_Q6_DRAW')return;
  const anchor=$('[data-inference-check="water-drawing"]');if(!anchor)return;
  if((canvas?.inquiryStrokes?.length||0)>=11)render(anchor);
  else{const p=feedback(anchor);p.textContent=canvas?.inquiryStrokes?.length?'已保留作圖。請繼續完成腹線與節線。':'';p.classList.remove('is-correct','is-error');}
  window.CoursePager?.refresh();
 });
})();
