(() => {
  const dialog = document.querySelector('dialog');
  if (!dialog) return;
  const viewport = dialog.querySelector('.viewport');
  const size = dialog.querySelector('.size');
  function zoom(on) {
    viewport.classList.toggle('large', on);
    size.setAttribute('aria-pressed', String(on));
    size.setAttribute('aria-label', on ? '縮小' : '放大');
    viewport.scrollTo(0, 0);
  }
  document.querySelector('.expand').onclick = () => {zoom(false);dialog.showModal()};
  dialog.querySelector('.close').onclick = () => dialog.close();
  size.onclick = () => zoom(!viewport.classList.contains('large'));
  viewport.querySelector('img').onclick = e => {
    const rect = e.target.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
    const on = !viewport.classList.contains('large');
    zoom(on);
    if(on) viewport.scrollTo(x*viewport.scrollWidth - viewport.clientWidth/2, y*viewport.scrollHeight - viewport.clientHeight/2);
  };
  document.addEventListener('keydown', e => {
    if (document.querySelector("dialog[open]") || e.target.closest("input,button,select,textarea,[contenteditable]") || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const rel = {ArrowLeft:'prev',ArrowRight:'next'}[e.key];
    if (rel) document.querySelector('a[rel="'+rel+'"]')?.click();
  });
})();
