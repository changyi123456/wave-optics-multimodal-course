/* Course pages embedded inside the local navigation shell. Keeps all original form and simulation nodes. */
(()=>{'use strict';const script=document.currentScript||document.querySelector('script[src*="/embed.js"]');const root=new URL('../../',script.src);const embedded=window.parent!==window;const path=decodeURI(location.pathname).slice(decodeURI(root.pathname).length);const localPath=path==='course-home.html'?'index.html':path.replace(/^library\/supplements\/native-/,'library/supplements/');
try{localStorage.removeItem('wave-optics-ui-theme')}catch(_){}
if(!embedded){const route='/course/'+localPath+location.search+location.hash;location.replace(new URL('index.html#'+route,root).href);return;}
document.documentElement.classList.add('embedded');window.lucide?.createIcons();
const post=m=>parent.postMessage(m,'*');
function bookPage(n){const pages=[...document.querySelectorAll('.book-page')];if(!pages.length)return;let i=pages.findIndex(p=>!p.hidden);n=Math.max(0,Math.min(pages.length-1,n));for(let guard=0;guard<15&&i!==n;guard++){document.getElementById(i<n?'book-next':'book-prev')?.click();i=pages.findIndex(p=>!p.hidden);}report();}
// Report only editorial headings and page identifiers. No form values or drawings.
function report() {
  const stage = document.querySelector('.lesson-stage.is-visible');
  const book = document.querySelector('.book-page.is-active');
  const sheet = book?.querySelector('.forest-sheet:not([hidden])');
  const slide = document.querySelector('.slide.is-active');
  const page = (stage || document).querySelector('.pg-page:not([hidden])');
  const section = page?.dataset.pageTitle ||
    page?.querySelector('h2,h3,h4,.inquiry-phase')?.textContent.trim() ||
    slide?.querySelector('h1,h2')?.textContent.trim() || '';
  const title = localPath === 'index.html' ? '教材首頁' :
    (stage && section || stage?.querySelector('h2')?.textContent || document.title).trim();
  const pageId = page?.dataset.readerPage || page?.querySelector('[data-qid]')?.dataset.qid ||
    (slide ? 'slide-'+[...document.querySelectorAll('.slide')].indexOf(slide) : stage?.id || '');
  const position = document.querySelector('.forest-page-count b,.pg-count')?.textContent.trim() || '';
  post({type:'local-course-state',path:'/course/'+localPath+location.search,title,
    section:book ? (sheet?.querySelector('.forest-prose h2,.forest-head h1')?.textContent.trim() || '') : section,
    pageId:book ? (sheet?.querySelector('[data-book-source-item]')?.dataset.bookSourceItem || '') : pageId, position,
    page:book ? [...document.querySelectorAll('.book-page')].indexOf(book) : null});
}
let timer;
const schedule=()=>{clearTimeout(timer);timer=setTimeout(report,45);};
const observer = new MutationObserver(schedule);
document.querySelectorAll('.lesson-stage,.book-page,.slide').forEach(e =>
  observer.observe(e,{attributes:true,attributeFilter:['class','hidden']}));
window.addEventListener('load', () => {
  document.querySelectorAll('.pg-count,.forest-page-count b').forEach(e =>
    observer.observe(e,{childList:true,characterData:true,subtree:true}));
  schedule();
});
document.addEventListener('light-reader-page',schedule);
document.addEventListener('forest-page-changed',schedule);
window.addEventListener('message',e=>{if(e.source!==parent)return;if(e.data?.type==='local-book-page')bookPage(e.data.page);if(e.data?.type==='local-course-load'&&typeof e.data.url==='string'&&e.data.url.startsWith(root.href)&&e.data.url!==location.href)location.replace(e.data.url);});
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.download||a.hasAttribute('data-native-open')||a.getAttribute('href').startsWith('#'))return;const url=new URL(a.href);if(!url.href.startsWith(root.href))return;let rel=decodeURI(url.pathname).slice(decodeURI(root.pathname).length);if(!rel||rel==='course-home.html'||rel==='index.html')rel='index.html';let route='/course/'+rel+url.search+url.hash;if(rel.endsWith('.pdf'))route='/course/pdf.html?src='+rel;if(!rel.endsWith('.html')&&!rel.endsWith('.pdf'))return;e.preventDefault();post({type:'local-course-navigate',route});});
window.addEventListener('load',()=>{const p=Number(new URLSearchParams(location.hash.slice(1)).get('p'));if(location.hash.startsWith('#p='))bookPage(p);else report();});
if(document.readyState==='complete')report();
})();
