/* Navigate to real missing work without changing or clearing student responses. */
(() => {
  'use strict';
  const special = {
    W_AI_OWN_LOCK: {selector:'[data-preserve-own="W_AI"]', label:'Q7a：先按「保留我的結論，進入AI查核」'},
    L_AI_OWN_LOCK: {selector:'[data-preserve-own="L_AI"]', label:'Q6：先保留自己的結論，再進入Q7查核'},
    L_AI_MODE: {selector:'#worksheet-ai-mode', label:'Q7b：請記錄至少一種實際使用方式'},
    L_Q5_REVEALED: {selector:'[data-reveal-pq]', label:'Q5：先保留P、Q的預測，再查看合成結果'}
  };
  function issue(qid, message) {
    const shortcut = special[qid];
    const element = document.querySelector(`[data-qid="${qid}"], [data-drawing-qid="${qid}"]`);
    const meta = window.COURSE_CONTENT?.questionMeta?.[qid] || window.COURSE_CONTENT?.questions?.[qid];
    const label = element?.closest('label');
    const caption = label?.querySelector(':scope > span')?.textContent || label?.textContent || meta?.label || qid;
    const name = caption.replace(/\s+/g, ' ').trim().slice(0, 95);
    return {
      message: message || shortcut?.label || `${meta?.worksheet ? meta.worksheet+'：' : ''}${name}尚未完成`,
      selector: shortcut?.selector || (element?.hasAttribute('data-drawing-qid') ? `[data-drawing-qid="${qid}"]` : `[data-qid="${qid}"]`)
    };
  }
  function focus(selector) {
    const element = document.querySelector(selector);
    if (!element) return;
    const stage = element.closest('.lesson-stage');
    if (stage?.hidden) {
      const n = stage.dataset.stage;
      const button = document.querySelector(`[data-target-stage="${n}"], [data-nav="${n}"]`);
      if (button && !button.disabled) button.click();
    }
    setTimeout(() => {
      window.CoursePager?.reveal(element);
      element.scrollIntoView({block:'center', inline:'nearest', behavior:'auto'});
      element.focus({preventScroll:true});
    }, 160);
  }
  function clear(container) {
    if (container) { container.replaceChildren(); container.classList.remove('is-ready'); }
    document.querySelectorAll('[data-inquiry-invalid]').forEach(element => {
      element.removeAttribute('aria-invalid');
      element.removeAttribute('data-inquiry-invalid');
    });
    document.querySelectorAll('.inquiry-field-error').forEach(element => element.remove());
  }
  function show(container, issues) {
    clear(container);
    const heading = document.createElement('p');
    heading.textContent = `還有${issues.length}項尚未完成；點選下列項目可回到對應位置。`;
    const list = document.createElement('ul');
    for (const item of issues) {
      const entry = typeof item === 'string' ? {message:item} : item;
      const li = document.createElement('li');
      if (entry.selector && document.querySelector(entry.selector)) {
        li.dataset.validationSelector = entry.selector;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'inquiry-validation-link';
        button.textContent = entry.message;
        button.addEventListener('click', () => focus(entry.selector));
        li.append(button);
        const field = document.querySelector(entry.selector);
        field.setAttribute('aria-invalid', 'true');
        field.dataset.inquiryInvalid = 'true';
        if (field.matches('input:not([type=hidden]),textarea,select')) {
          const note = document.createElement('span');
          note.className = 'inquiry-field-error';
          note.textContent = '請先完成此欄位；填寫自己的初步想法即可。';
          field.insertAdjacentElement('afterend', note);
        }
      } else {
        li.textContent = entry.message;
      }
      list.append(li);
    }
    container.append(heading, list);
    container.setAttribute('aria-live', 'polite');
    const first = issues.find(item => item.selector);
    if (first) focus(first.selector);
  }
  function updateFeedback(event) {
    const field = event.target;
    if (!field.matches('input,textarea,select')) return;
    document.querySelectorAll('.validation.is-ready').forEach(container => { container.replaceChildren(); container.classList.remove('is-ready'); });
    if (!String(field.value || '').trim()) return;
    const containers = new Set();
    document.querySelectorAll('.validation li[data-validation-selector]').forEach(row => {
      const selector = row.dataset.validationSelector;
      if (!field.matches(selector)) return;
      if (field.matches('[type=radio],[type=checkbox]') && !field.checked) return;
      containers.add(row.closest('.validation'));
      document.querySelectorAll(selector).forEach(element => {
        element.removeAttribute('aria-invalid');
        element.removeAttribute('data-inquiry-invalid');
        if (element.nextElementSibling?.classList.contains('inquiry-field-error')) element.nextElementSibling.remove();
      });
      row.remove();
    });
    containers.forEach(container => {
      const count = container.querySelectorAll('li').length;
      if (count) container.querySelector('p').textContent = `還有${count}項尚未完成；點選可回到對應位置。`;
      else {
        container.replaceChildren();
        container.classList.add('is-ready');
        container.textContent = '已補齊這些欄位，請再按一次繼續。';
      }
    });
  }
  document.addEventListener('input', updateFeedback);
  document.addEventListener('change', updateFeedback);
  window.InquiryValidation = {issue, focus, show, clear, fromQids: qids => qids.map(qid => issue(qid))};
})();
