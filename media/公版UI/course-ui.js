(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// One fixed course palette; discard theme choices saved by earlier versions.
try{document.documentElement.removeAttribute("data-theme");localStorage.removeItem("wave-optics-ui-theme")}catch(_){}
window.lucide?.createIcons();if(!window.lucide)document.addEventListener('DOMContentLoaded',()=>window.lucide?.createIcons());
if(document.body.classList.contains('ui-portal')){
 const root=$('#guide-content');const pager=new window.PageFlow(root,(i,n)=>{$('#guide-prev').disabled=i===0;$('#guide-next').disabled=i===n-1;$('#guide-count').textContent=`${i+1} / ${n}`;});pager.set([...root.children]);
 $('#guide-prev').onclick=()=>pager.step(-1);$('#guide-next').onclick=()=>pager.step(1);$('#guide-jump').onchange=e=>pager.goTo(e.target.value);
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();pager.goTo(a.getAttribute('href').slice(1));}});
 document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,button'))return;if(e.key==='ArrowRight')pager.step(1);if(e.key==='ArrowLeft')pager.step(-1);});return;
}
const shell=$('#shell');if(!shell)return;
function sidebar(){if(innerWidth<=1050)shell.classList.toggle('sidebar-open');else shell.classList.toggle('sidebar-hidden');setTimeout(()=>window.dispatchEvent(new Event('resize')),30);}
$$('[data-ui-sidebar]').forEach(b=>b.addEventListener('click',sidebar));
$$('[data-ui-help]').forEach(b=>b.addEventListener('click',()=>{const p=$('#ui-help');p.hidden=!p.hidden;$$('[data-ui-help]').forEach(x=>x.setAttribute('aria-expanded',String(!p.hidden)));setTimeout(()=>window.dispatchEvent(new Event('resize')),30);}));
$('#ui-topic')?.addEventListener('change',e=>{if(document.body.dataset.uiKind!=='book'){const filename=document.body.dataset.uiKind==='resource'?location.pathname.split('/').pop():'student.html';location.href='../lesson-'+e.target.value+'/'+filename}});
$('#ui-tree')?.addEventListener('click',()=>{if(innerWidth<=1050)shell.classList.remove('sidebar-open');});
const isBook=document.body.dataset.uiKind==='book';
let originalPrev=null,originalNext=null;
if(isBook){
 originalPrev=$('#book-prev');originalNext=$('#book-next');
 const prev=originalPrev.cloneNode(true),next=originalNext.cloneNode(true);prev.id='ui-prev';next.id='ui-next';
 originalPrev.replaceWith(prev);originalNext.replaceWith(next);const park=document.createElement('div');park.hidden=true;park.append(originalPrev,originalNext);document.body.append(park);
 const count=document.createElement('span');count.id='ui-count';count.className='page-count';$('#page-status').after(count);
 $('#ui-topic').addEventListener('change',e=>{$(`[data-page-go="${({1:1,2:5,3:9})[e.target.value]}"]`)?.click()});
}
const root=$('#lesson-main')||$('#resource-main')||$('#book-main'), reader=$('#ui-reader');if(!root)return;
let pageIndex=0,pageCount=1,currentStage=null,stepSize=1,frame=0;
function stage(){return isBook?$('.book-page.is-active',root):$('.lesson-stage.is-visible',root)||$('.ui-resource-content',root);}
function fitMedia(el,H,W){
 $$('img,svg,canvas',el).forEach(m=>{
  if(m.classList.contains('lucide')||m.closest('.water-3d-host')||m.closest('button')||m.closest('.brand-mark'))return;
  const w=Number(m.getAttribute('width'))||m.naturalWidth||m.viewBox?.baseVal?.width,h=Number(m.getAttribute('height'))||m.naturalHeight||m.viewBox?.baseVal?.height;
  if(w&&h){const best=Math.max(100,(H-135)*w/h);m.style.maxWidth='100%';m.style.width=`min(100%, ${best}px)`;m.style.height='auto';}
 });
}
function update(reset=false){
 const el=stage();if(!el)return;
 const rect=reader.getBoundingClientRect(),style=getComputedStyle(reader);const W=Math.min(900,rect.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)),H=rect.height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
 root.style.height=H+'px';root.style.width=W+'px';root.style.marginInline='auto';root.style.setProperty('--flow-width',W+'px');root.style.setProperty('--flow-height',H+'px');stepSize=W+48;
 if(el!==currentStage){pageIndex=0;currentStage=el;reset=true;}
 if(!el.classList.contains('cover-page'))fitMedia(el,H,W);
 pageCount=Math.max(1,Math.ceil((el.scrollWidth+48)/stepSize));pageIndex=Math.min(pageIndex,pageCount-1);
 if(reset)root.scrollLeft=0;
 $('#ui-prev').disabled=pageIndex===0&&(!isBook||originalPrev.disabled);$('#ui-next').disabled=pageIndex>=pageCount-1&&(!isBook||originalNext.disabled);
 $('#ui-count').textContent=`${pageIndex+1} / ${pageCount}`;
 const h=el.querySelector('h2,h1');if(h)$('#ui-crumb').textContent=h.textContent;
 if(isBook){const n=Number(el.dataset.section||1);$('#ui-topic').value=String(n);$$('[data-page-go]').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.pageGo)<=Number(el.dataset.page)&&Number(b.dataset.pageEnd)>=Number(el.dataset.page)?'page':'false'));}
 const number=el.dataset.stage;$('#ui-context').textContent=number===undefined?'依左側章節閱讀。活動任務、時間與學生頁對齊。':number==='0'?'自主學習：先留下自己的想法，再比較資料與解釋。':'目前活動：'+(h?.textContent||'')+'。先完成本頁紀錄，再看自我檢核或回返提示。';
 $$('[data-nav],[data-target-stage]').forEach(b=>b.setAttribute('aria-current',b.classList.contains('is-current')||b.classList.contains('is-active')?'page':'false'));
}
function schedule(reset=false){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>update(reset));}
function step(d){
 update();
 if(isBook&&d>0&&pageIndex>=pageCount-1&&!originalNext.disabled){originalNext.click();setTimeout(()=>update(true),50);return;}
 if(isBook&&d<0&&pageIndex===0&&!originalPrev.disabled){originalPrev.click();setTimeout(()=>{update(true);pageIndex=pageCount-1;root.scrollLeft=pageIndex*stepSize;update();},70);return;}
 pageIndex=Math.max(0,Math.min(pageCount-1,pageIndex+d));root.scrollTo({left:pageIndex*stepSize,behavior:'auto'});update();
}
$('#ui-prev').onclick=()=>step(-1);$('#ui-next').onclick=()=>step(1);
root.addEventListener('scroll',()=>{pageIndex=Math.max(0,Math.min(pageCount-1,Math.round(root.scrollLeft/stepSize)));$('#ui-prev').disabled=pageIndex===0&&(!isBook||originalPrev.disabled);$('#ui-next').disabled=pageIndex>=pageCount-1&&(!isBook||originalNext.disabled);$('#ui-count').textContent=`${pageIndex+1} / ${pageCount}`;});
$$('.lesson-stage,.book-page',root).forEach(el=>new MutationObserver(()=>schedule()).observe(el,{attributes:true,attributeFilter:['hidden','class']}));
$$('details',root).forEach(e=>e.addEventListener('toggle',()=>schedule()));root.addEventListener('load',()=>schedule(),true);root.addEventListener('input',()=>schedule());root.addEventListener('click',()=>setTimeout(()=>schedule(),80));
$$('[data-ui-anchor]').forEach(b=>b.addEventListener('click',()=>{const target=$(b.dataset.uiAnchor);target?.scrollIntoView({block:'start',inline:'start',behavior:'auto'});schedule();}));
window.addEventListener('resize',()=>{schedule();setTimeout(()=>{root.scrollLeft=pageIndex*stepSize},50)});new ResizeObserver(()=>schedule()).observe(reader);document.fonts?.ready.then(()=>schedule());
let down=null;root.addEventListener('pointerdown',e=>{if(!e.target.closest('canvas,input,textarea,select,button,a'))down={x:e.clientX,y:e.clientY}});root.addEventListener('pointerup',e=>{if(down){const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)>70&&Math.abs(dy)<50)step(dx<0?1:-1);down=null}});
window.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,canvas'))return;if(['ArrowRight','ArrowLeft','PageDown','PageUp'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();step(e.key==='ArrowRight'||e.key==='PageDown'?1:-1)}},true);
schedule();window.CourseReader={refresh:()=>schedule(),step,info:()=>({pageIndex,pageCount,width:stepSize-48,height:root.clientHeight})};
})();