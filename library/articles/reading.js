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
  const articleTitle = dialog.querySelector('strong').textContent;
  for (const btn of document.querySelectorAll('.expand,.photo-focus')) {
    btn.onclick = () => {
      const source = btn.querySelector('img');
      const target = viewport.querySelector('img');
      const heading = btn.closest('.photo-unit')?.querySelector('figcaption strong')?.textContent || articleTitle;
      dialog.querySelector('strong').textContent = heading;
      dialog.setAttribute('aria-label', heading);
      target.width = +source.getAttribute('width');
      target.height = +source.getAttribute('height');
      target.alt = source.alt;
      target.src = source.currentSrc || source.src;
      zoom(false);
      dialog.showModal();
    };
  }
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
