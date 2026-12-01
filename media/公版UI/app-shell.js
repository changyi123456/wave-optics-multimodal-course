/* Same navigation categories and fixed visual shell as the supplied authenticated reference. Local-only: no login, analytics, or AI API calls. */
(()=>{'use strict';
const $=s=>document.querySelector(s), shell=$('#shell'),frame=$('#frame'),tree=$('#tree');
const C='/course/',HOME=C+'index.html',root=new URL('./',location.href);root.hash='';root.search='';
try{localStorage.removeItem('wave-optics-ui-theme')}catch(_){}
  const TEXTBOOK_PAGES = ["封面","波的相遇","增強與減弱","水波干涉","整理與例題","雙狹縫實驗","明暗條紋","條紋成因","整理與例題","單狹縫實驗","繞射圖樣","理解繞射","薄膜與生活","資料來源與授權"];
  const tb = (i) => ({ label: TEXTBOOK_PAGES[i], href: `${C}library/textbook/index.html#p=${i}`, icon: "file-text", kind: "textbook", page: i });
  const lesson = (n, title, periodLabel) => ({
    label: `${periodLabel}　${title}`, icon: "graduation-cap",
    children: [
      { label: "學生操作網頁", href: `${C}library/lesson-${n}/student.html`, icon: "monitor-smartphone", badge: "學生" },
      { label: "紙本學習單", href: `${C}pdf.html?src=library/lesson-${n}/worksheet.pdf`, icon: "file-text", badge: "PDF", kind: "pdf" },
      { label: "教師同步投影", href: `${C}library/lesson-${n}/teacher-projection.html`, icon: "presentation", badge: "教師" },
      { label: "教師教學指引", href: `${C}library/lesson-${n}/teacher-guide.html`, icon: "book-open-text", badge: "教師" },
      { label: "無設備備援", href: `${C}library/lesson-${n}/no-device.html`, icon: "clipboard-list", badge: "教師" },
    ],
  });
  const NAV = [
    { group: "開始" },
    { label: "教材首頁", href: `${C}index.html`, icon: "house" },
    { group: "整合教科書" },
    { label: "干涉與繞射：從水波到光的波動性", icon: "book-open", open: true, children: [
      tb(0),
      { label: "第 1 節　繩波疊加", icon: "activity", children: [tb(1), tb(2)] },
      { label: "第 2 節　水波干涉", icon: "waves", children: [tb(3), tb(4)] },
      { label: "第 3 節　光的雙狹縫干涉", icon: "sun", children: [tb(5), tb(6), tb(7), tb(8)] },
      { label: "第 4 節　光的繞射與生活應用", icon: "rainbow", children: [tb(9), tb(10), tb(11), tb(12)] },
      tb(13),
      { label: "紙本版教科書（13 頁）", href: `${C}pdf.html?src=library/textbook/paper-book.pdf`, icon: "file-text", badge: "PDF", kind: "pdf" },
    ] },
    { group: "三節課" },
    lesson(1, "繩波與水波干涉（多循環）", "第 1–2 節"),
    lesson(2, "光的干涉（單循環）", "第 3 節"),
    { label: "單狹縫與薄膜自主學習指引", href: `${C}library/lesson-2/self-study.html`, icon: "book-open-check" },
    { group: "延伸互動" },
    { label: "波的疊加", href: `${C}library/supplements/wave-superposition.html`, icon: "activity" },
    { label: "水波干涉與繞射", href: `${C}library/supplements/water-interference.html`, icon: "waves" },
    { label: "光的干涉", href: `${C}library/supplements/light-interference.html`, icon: "sun" },
    { label: "薄膜干涉", href: `${C}library/supplements/thin-film.html`, icon: "droplets" },
  ];


let seq=0;const nodes=[];
function render(items,depth=0,parents=[]){const ul=document.createElement('ul');if(depth)ul.className='depth-'+depth;for(const it of items){if(it.group){const label=document.createElement('span');label.className='group-label';label.textContent=it.group;ul.append(label);continue;}it.id='nav-'+seq++;it.parents=parents;nodes.push(it);const li=document.createElement('li'),row=document.createElement(it.href?'a':'button');row.className='row';row.dataset.node=it.id;row.title=it.label;if(it.href)row.href='#'+it.href;else row.type='button';const icon=document.createElement('i');icon.dataset.lucide=it.icon||'file';const label=document.createElement('span');label.className='label';label.textContent=it.label;row.append(icon,label);if(it.badge){const badge=document.createElement('span');badge.className='badge';badge.textContent=it.badge;row.append(badge);}if(it.children){const chev=document.createElement('i');chev.dataset.lucide='chevron-right';chev.className='chev';row.append(chev);row.setAttribute('aria-expanded',String(!!it.open));row.addEventListener('click',()=>{li.classList.toggle('is-open');row.setAttribute('aria-expanded',String(li.classList.contains('is-open')));});}else row.addEventListener('click',e=>{e.preventDefault();navigate(it.href);});li.append(row);if(it.children){li.append(render(it.children,depth+1,parents.concat(it)));if(it.open)li.classList.add('is-open');}ul.append(li);}return ul;}
tree.append(render(NAV));window.lucide?.createIcons();
let current='',position=0,furthest=0,bookSideBefore=null;const narrow=()=>matchMedia('(max-width:980px)').matches;
function side(open){shell.dataset.sidebar=open?'open':'closed';$('#sidebar').inert=!open;$('#sidebar').setAttribute('aria-hidden',String(!open));$('#btn-sidebar').setAttribute('aria-expanded',String(open));}
function ai(open){shell.dataset.ai="closed";}
side(!narrow());matchMedia('(max-width:980px)').addEventListener('change',e=>{side(!e.matches);ai(false);});$('#btn-sidebar').onclick=()=>{const open=shell.dataset.sidebar!=='open';side(open);if(open&&narrow())ai(false);};$('#btn-sidebar-close').onclick=()=>side(false);$('#scrim').onclick=()=>{side(false);ai(false);};document.addEventListener('keydown',e=>{if(e.key==='Escape'){ai(false);if(narrow())side(false);}});
function valid(route){return typeof route==='string'&&route.startsWith(C)&&!route.includes('..')&&!/[\\<>]/.test(route)&&(/index\.html(?:#.*)?$/.test(route)||/^\/course\/library\/(?:lesson-[12]\/(?:student|teacher-guide|teacher-projection|no-device|worksheet|self-study)\.html|textbook\/index\.html|supplements\/(?:wave-superposition|water-interference|light-interference|thin-film)\.html)(?:#.*)?$/.test(route)||/^\/course\/pdf\.html\?src=library\/(?:lesson-[12]\/worksheet|textbook\/paper-book)\.pdf$/.test(route));}
function readRoute(){let r;try{r=decodeURIComponent(location.hash.slice(1));}catch(_){r='';}return valid(r)?r:HOME;}
function source(route){let r=route.slice(C.length);if(r==='index.html')r='course-home.html';return new URL(r,root).href;}
function highlight(route){const node=nodes.find(x=>x.href===route)||nodes.find(x=>x.href?.split('#')[0]===route.split('#')[0]);tree.querySelectorAll('.row').forEach(row=>{row.classList.remove('is-active','is-open-parent');row.removeAttribute('aria-current');});if(!node)return;const row=tree.querySelector('[data-node="'+node.id+'"]');row.classList.add('is-active');row.setAttribute('aria-current','page');for(const p of node.parents){const r=tree.querySelector('[data-node="'+p.id+'"]');r.classList.add('is-open-parent');r.setAttribute('aria-expanded','true');r.parentElement.classList.add('is-open');}$('#crumb').textContent=node.parents.map(x=>x.label).join(' › ');$('#page-title').textContent=node.label;}
function buttons(){$('#btn-back').disabled=position===0;$('#btn-forward').disabled=position>=furthest;}
function show(route){const previous=current;current=route;const book=route.includes('/textbook/');shell.dataset.resource=book?'book':'course';if(book&&!previous.includes('/textbook/')){bookSideBefore=shell.dataset.sidebar==='open';side(false);}else if(!book&&previous.includes('/textbook/')&&bookSideBefore!==null){side(bookSideBefore&&!narrow());bookSideBefore=null;}highlight(route);buttons();if(previous.split('#')[0]===route.split('#')[0]&&route.includes('#p=')){frame.contentWindow.postMessage({type:'local-book-page',page:Number(route.split('#p=')[1])},'*');return;}if(!frame.dataset.started){frame.dataset.started='true';frame.src=source(route);}else frame.contentWindow.postMessage({type:'local-course-load',url:source(route)},'*');}
frame.addEventListener('load',()=>{if(current)frame.contentWindow.postMessage({type:'local-course-load',url:source(current)},'*');});
function navigate(route){if(!valid(route)||route===current)return;position++;furthest=position;history.pushState({localCourse:position},'','#'+route);show(route);if(narrow())side(false);}
$('#btn-home').onclick=()=>navigate(HOME);$('#btn-back').onclick=()=>{if(position>0)history.back();};$('#btn-forward').onclick=()=>{if(position<furthest)history.forward();};$('#btn-fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.();};
document.querySelectorAll('a[href="#/course/index.html"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();navigate(HOME);}));
window.addEventListener('popstate',e=>{position=e.state?.localCourse||0;show(readRoute());});
window.addEventListener('hashchange',()=>{const r=readRoute();if(r!==current)show(r);});
window.addEventListener('message',e=>{if(e.source!==frame.contentWindow)return;const m=e.data||{};if(m.type==='local-course-navigate')navigate(m.route);if(m.type==='local-course-state'){if(m.title){$('#page-title').textContent=m.title;}if(Number.isInteger(m.page)&&current.includes('/textbook/')){current=current.split('#')[0]+'#p='+m.page;history.replaceState({localCourse:position},'','#'+current);highlight(current);}}});
history.replaceState({localCourse:0},'','#'+readRoute());show(readRoute());
})();
