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
    { label: "延伸文章", href: C+"library/articles/index.html", icon: "book-open-text", badge: "8" },
    { label: "波的疊加與水波干涉", icon: "waves", children: [
      { label: "室內音響音場與座位差異", href: C+"library/articles/room-acoustics.html", icon: "file-text" },
      { label: "降噪耳機如何減少噪音", href: C+"library/articles/noise-cancellation.html", icon: "file-text" },
      { label: "樂器調音與拍音", href: C+"library/articles/beats.html", icon: "file-text" },
    ] },
    { label: "光的干涉與繞射", icon: "sun", children: [
      { label: "薄膜干涉與鏡片鍍膜", href: C+"library/articles/coating.html", icon: "file-text" },
      { label: "蝴蝶結構色與智慧材料", href: C+"library/articles/structural-color.html", icon: "file-text" },
      { label: "光柵繞射與極光巧克力", href: C+"library/articles/grating.html", icon: "file-text" },
      { label: "全像術與防偽設計", href: C+"library/articles/holography.html", icon: "file-text" },
      { label: "鏡片製造與干涉檢測", href: C+"library/articles/interferometry.html", icon: "file-text" },
    ] },
  ];


let seq=0;const nodes=[];
function render(items,depth=0,parents=[]){const ul=document.createElement('ul');if(depth)ul.className='depth-'+depth;for(const it of items){if(it.group){const label=document.createElement('span');label.className='group-label';label.textContent=it.group;ul.append(label);continue;}it.id='nav-'+seq++;it.parents=parents;nodes.push(it);const li=document.createElement('li'),row=document.createElement(it.href?'a':'button');row.className='row';row.dataset.node=it.id;row.title=it.label;if(it.href)row.href='#'+it.href;else row.type='button';const icon=document.createElement('i');icon.dataset.lucide=it.icon||'file';const label=document.createElement('span');label.className='label';label.textContent=it.label;row.append(icon,label);if(it.badge){const badge=document.createElement('span');badge.className='badge';badge.textContent=it.badge;row.append(badge);}if(it.children){const chev=document.createElement('i');chev.dataset.lucide='chevron-right';chev.className='chev';row.append(chev);row.setAttribute('aria-expanded',String(!!it.open));row.addEventListener('click',()=>{li.classList.toggle('is-open');row.setAttribute('aria-expanded',String(li.classList.contains('is-open')));});}else row.addEventListener('click',e=>{e.preventDefault();navigate(it.href);});li.append(row);if(it.children){li.append(render(it.children,depth+1,parents.concat(it)));if(it.open)li.classList.add('is-open');}ul.append(li);}return ul;}
tree.append(render(NAV));window.lucide?.createIcons();
let current='',position=0,furthest=0,bookSideBefore=null;const narrow=()=>matchMedia('(max-width:980px)').matches;
const compact = matchMedia('(max-width: 1399px)');
const assistant = $('#ai-panel'), toggle = $('#btn-ai'), sidebar = $('#sidebar');
let restoreSidebar = false;

function syncPanels() {
  const left = shell.dataset.sidebar === 'open', right = shell.dataset.ai === 'open';
  sidebar.inert = !left;
  assistant.inert = !right;
  sidebar.setAttribute('aria-hidden', String(!left));
  assistant.setAttribute('aria-hidden', String(!right));
  $('#btn-sidebar').setAttribute('aria-expanded', String(left));
  toggle.setAttribute('aria-pressed', String(right));
  toggle.setAttribute('aria-expanded', String(right));
  toggle.setAttribute('aria-label', (right ? '關閉' : '開啟') + ' AI 助教');
  $('.main').inert = narrow() && (left || right);
}
function side(open) {
  if (open && compact.matches && shell.dataset.ai === 'open') {
    shell.dataset.ai = 'closed';
    restoreSidebar = false;
  }
  shell.dataset.sidebar = open ? 'open' : 'closed';
  syncPanels();
}
function ai(open) {
  if (open && compact.matches && shell.dataset.sidebar === 'open') {
    restoreSidebar = !narrow();
    shell.dataset.sidebar = 'closed';
  }
  shell.dataset.ai = open ? 'open' : 'closed';
  if (!open && restoreSidebar) {
    shell.dataset.sidebar = !narrow() && shell.dataset.resource !== 'book' ? 'open' : 'closed';
    restoreSidebar = false;
  }
  syncPanels();
  if (open) {
    if (matchMedia('(pointer:fine)').matches) $('#ai-question').focus({preventScroll:true});
    else $('#ai-close').focus({preventScroll:true});
  } else toggle.focus({preventScroll:true});
}
function dismiss() {
  if (shell.dataset.ai === 'open') ai(false);
  else if (narrow()) {side(false); $('#btn-sidebar').focus();}
}
side(!narrow());
compact.addEventListener('change', e => {
  if (shell.dataset.ai !== 'open') return;
  if (e.matches) { restoreSidebar = shell.dataset.sidebar === 'open'; side(false); }
  else if (restoreSidebar && shell.dataset.resource !== 'book') { restoreSidebar = false; side(true); }
});
matchMedia('(max-width:980px)').addEventListener('change', () => {
  side(!narrow() && shell.dataset.resource !== 'book' && shell.dataset.ai !== 'open');
});
toggle.onclick = () => ai(shell.dataset.ai !== 'open');
$('#ai-close').onclick = () => ai(false);
$('#btn-sidebar').onclick = () => {
  side(shell.dataset.sidebar !== 'open');
  if (narrow()) $('#btn-sidebar-close').focus();
};
$('#btn-sidebar-close').onclick = () => {side(false); $('#btn-sidebar').focus();};
$('#scrim').onclick = dismiss;
document.addEventListener('keydown', e => {if(e.key === 'Escape') dismiss();});
function valid(route){
  if (typeof route === 'string' && route.startsWith(C+'library/articles/')) return nodes.some(item=>item.href===route);
  return typeof route==='string'&&route.startsWith(C)&&!route.includes('..')&&!/[\\<>]/.test(route)&&(/index\.html(?:#.*)?$/.test(route)||/^\/course\/library\/(?:lesson-[12]\/(?:student|teacher-guide|teacher-projection|no-device|worksheet|self-study)\.html|textbook\/index\.html|supplements\/(?:wave-superposition|water-interference|light-interference|thin-film)\.html)(?:#.*)?$/.test(route)||/^\/course\/pdf\.html\?src=library\/(?:lesson-[12]\/worksheet|textbook\/paper-book)\.pdf$/.test(route));}
function readRoute(){let r;try{r=decodeURIComponent(location.hash.slice(1));}catch(_){r='';}return valid(r)?r:HOME;}
const articleVersion = '?v=20261223-licensed';
function source(route){
  let r=route.slice(C.length);
  if(r==='index.html')r='course-home.html';
  if(r.startsWith('library/articles/'))r+=articleVersion;
  return new URL(r,root).href;
}
function highlight(route){const node=nodes.find(x=>x.href===route)||nodes.find(x=>x.href?.split('#')[0]===route.split('#')[0]);tree.querySelectorAll('.row').forEach(row=>{row.classList.remove('is-active','is-open-parent');row.removeAttribute('aria-current');});if(!node)return;const row=tree.querySelector('[data-node="'+node.id+'"]');row.classList.add('is-active');row.setAttribute('aria-current','page');for(const p of node.parents){const r=tree.querySelector('[data-node="'+p.id+'"]');r.classList.add('is-open-parent');r.setAttribute('aria-expanded','true');r.parentElement.classList.add('is-open');}$('#crumb').textContent=node.parents.map(x=>x.label).join(' › ');$('#page-title').textContent=node.label;
  if(route.includes('/articles/')) row.scrollIntoView({block:'nearest'});
}
function buttons(){$('#btn-back').disabled=position===0;$('#btn-forward').disabled=position>=furthest;}
function show(route){const previous=current;current=route;const book=route.includes('/textbook/');shell.dataset.resource=book?'book':'course';if(book&&!previous.includes('/textbook/')){bookSideBefore=shell.dataset.sidebar==='open'||restoreSidebar;side(false);}else if(!book&&previous.includes('/textbook/')&&bookSideBefore!==null){if(compact.matches && shell.dataset.ai==='open')restoreSidebar=bookSideBefore;else side(bookSideBefore&&!narrow());bookSideBefore=null;}highlight(route);buttons();
  publishContext();
  if(previous.split('#')[0]===route.split('#')[0]&&route.includes('#p=')){frame.contentWindow.postMessage({type:'local-book-page',page:Number(route.split('#p=')[1])},'*');return;}if(!frame.dataset.started){frame.dataset.started='true';frame.src=source(route);}else frame.contentWindow.postMessage({type:'local-course-load',url:source(route)},'*');}
frame.addEventListener('load',()=>{if(current)frame.contentWindow.postMessage({type:'local-course-load',url:source(current)},'*');});
function navigate(route){if(!valid(route)||route===current)return;position++;furthest=position;history.pushState({localCourse:position},'','#'+route);show(route);if(narrow())side(false);}
$('#btn-home').onclick=()=>navigate(HOME);$('#btn-back').onclick=()=>{if(position>0)history.back();};$('#btn-forward').onclick=()=>{if(position<furthest)history.forward();};$('#btn-fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.();};
document.querySelectorAll('a[href="#/course/index.html"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();navigate(HOME);}));
window.addEventListener('popstate',e=>{position=e.state?.localCourse||0;show(readRoute());});
window.addEventListener('hashchange',()=>{const r=readRoute();if(r!==current)show(r);});
function publishContext(detail = {}) {
  const node = nodes.find(n => n.href === current);
  const unit = node?.parents.at(-1)?.label || '';
  const title = node?.label || $('#page-title').textContent;
  const page = detail.section || (current.includes('/student.html') ? detail.title : '');
  const label = [title, page === title ? '' : page].filter(Boolean).join(' · ');
  const context = {route:current.split('#')[0], unit, title, section:page || '',
    pageId:detail.pageId || '', bookPage:node?.page ?? null, position:detail.position || '', label};
  window.dispatchEvent(new CustomEvent('course-context', {detail:context}));
}
window.addEventListener('message', e => {
  if(e.source !== frame.contentWindow || (e.origin !== location.origin && !(location.protocol==='file:' && e.origin==='null'))) return;
  const m = e.data || {};
  if(m.type === 'local-course-navigate') navigate(m.route);
  if(m.type !== 'local-course-state') return;
  const routePath = current.split('#')[0];
  if(m.path && m.path !== routePath && !(routePath.startsWith(C+'library/articles/') && m.path===routePath+articleVersion)) return;
  if(Number.isInteger(m.page) && current.includes('/textbook/')) {
    current = current.split('#')[0] + '#p=' + m.page;
    history.replaceState({localCourse:position}, '', '#'+current);
    highlight(current);
  } else if(m.title && !current.includes('/textbook/')) $('#page-title').textContent = m.title;
  publishContext(m);
});
history.replaceState({localCourse:0},'','#'+readRoute());show(readRoute());
})();
