/* The shell supplies page metadata. A transport is optional and never configured by default. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const form = $('#ai-form'), input = $('#ai-question'), send = $('.ai-send');
  const clear = $('#ai-clear'), reference = $('#ai-reference'), prompts = $('.ai-suggest');
  const log = $('#ai-log'), pane = $('.ai-messages');
  const threads = new Map();
  let context, thread, transport = null;

  function suggestions({route, pageId, bookPage}) {
    if (route === '/course/index.html') return ['這套教材該從哪裡開始？','三節課的主線是什麼？','干涉和繞射有什麼差別？'];
    if (route.includes('/articles/')) return ['這一頁的重點是什麼？','怎麼看這一頁的圖？','我該留意哪些觀察結果？'];
    if (bookPage != null) return ['這一頁的重點是什麼？','怎麼看這一頁的圖？','這個概念和上一節有什麼關係？'];
    if (route.includes('/supplements/')) return ['這個模擬怎麼操作？','我可以改變哪些條件？','比較兩次結果時要注意什麼？'];
    if (route.includes('/student.html')) {
      if (pageId === 'q1') return ['這個裝置圖怎麼看？','預測圖要畫在哪裡？','怎麼說明我預測的理由？'];
      if (pageId === 'q5') return ['怎麼切換觀察位置？','怎麼比較兩條光路？','波程差要怎麼記錄？'];
      if (pageId.startsWith('quiz-')) return ['這一題在問什麼？','可以先給我一個提示嗎？','我該回看哪一段觀察？'];
      return ['現在這個活動要做什麼？','學習單這一題怎麼下手？','怎麼用觀察結果說明我的想法？'];
    }
    return ['這一頁的重點是什麼？','這個活動該怎麼進行？','我該留意哪些觀察結果？'];
  }

  function buttons() {
    send.disabled = !thread || thread.pending || !input.value.trim();
    clear.disabled = !thread || (!thread.messages.length && !input.value);
    send.title = transport ? '送出' : '暫存提問';
    send.setAttribute('aria-label', send.title);
    $('#ai-note').textContent = transport ? '回答可能有誤，請跟教材與老師的說明對照。'
      : 'AI 尚未連線。提問只暫存在此分頁，重新整理後清除。';
  }
  function draft() {
    if (thread) thread.draft = input.value;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 2 + 'px';
    buttons();
  }
  function renderMessages() {
    log.replaceChildren();
    for (const {role, text} of thread.messages) {
      const row = document.createElement('div');
      row.className = 'msg ' + role;
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = text;
      row.append(bubble);
      log.append(row);
    }
    if (thread.pending || thread.status) {
      const note = document.createElement('p');
      note.className = 'ai-status';
      note.textContent = thread.pending ? '正在回覆…' : thread.status;
      log.append(note);
    }
    pane.scrollTop = thread.messages.length ? pane.scrollHeight : 0;
    buttons();
  }
  function update({detail}) {
    const {route, bookPage, pageId, position, label, unit} = detail;
    if (!label) return;
    const key = JSON.stringify([route, bookPage, pageId, label]);
    context = Object.freeze({...detail});
    const suffix = position && position !== '1 / 1' && route !== '/course/index.html' ? '（' + position + '）' : '';
    let display = label;
    if (unit && !detail.section && route.includes('lesson-')) display = unit + ' · ' + label;
    const caption = '正在參考：' + display + suffix;
    if (reference.textContent !== caption) reference.textContent = caption;
    if (threads.get(key) === thread && thread) return;
    if (!threads.has(key)) threads.set(key, {messages:[], draft:'', pending:false, status:''});
    thread = threads.get(key);
    prompts.replaceChildren(...suggestions(context).map(text => {
      const button = document.createElement('button');
      button.type = 'button';
      const icon = document.createElement('i');
      icon.dataset.lucide = 'message-circle-question-mark';
      button.append(icon, document.createTextNode(text));
      button.onclick = () => {
        input.value = text;
        draft();
        input.focus();
      };
      return button;
    }));
    window.lucide?.createIcons({root:prompts});
    input.value = thread.draft;
    draft();
    renderMessages();
  }
  input.addEventListener('input',draft);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (!send.disabled) form.requestSubmit();
    }
  });
  clear.onclick = () => {
    if (!thread) return;
    thread.request?.abort();
    thread.request = null;
    thread.pending = false;
    thread.messages = [];
    thread.status = '';
    input.value = '';
    draft();
    renderMessages();
    input.focus();
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!thread || thread.pending || !input.value.trim()) return;
    const active = thread, question = input.value.trim(), page = context;
    active.messages.push({role:'user',text:question});
    active.status = transport ? '' : '已暫存，尚未送出。';
    input.value = '';
    draft();
    if (!transport) {renderMessages();return;}
    const request = active.request = new AbortController();
    active.pending = true;
    renderMessages();
    try {
      const reply = await transport({question, context:page, signal:request.signal});
      if (request.signal.aborted) return;
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('empty response');
      active.messages.push({role:'assistant',text:reply});
    } catch {
      if (!request.signal.aborted) {
        active.status = '未取得回覆，請稍後再試。';
        active.messages.pop();
        if (!active.draft) active.draft = question;
        if (active === thread) {input.value = active.draft;draft();}
      }
    } finally {
      if (active.request === request) {
        active.pending = false;
        active.request = null;
        if (active === thread) renderMessages();
      }
    }
  });
  window.CourseAssistant = Object.freeze({
    connect(handler) {
      if (handler !== null && typeof handler !== 'function') throw new TypeError('Expected a function or null');
      transport = handler;
      buttons();
    },
    getContext: () => context
  });
  window.addEventListener('course-context',update);
  // Reflow multi-line drafts after a width change, outside the resize notification.
  let formWidth = 0, resizeFrame;
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (width === formWidth) return;
    formWidth = width;
    cancelAnimationFrame(resizeFrame);
    if (width) resizeFrame = requestAnimationFrame(draft);
  }).observe(form);
  buttons();
})();
