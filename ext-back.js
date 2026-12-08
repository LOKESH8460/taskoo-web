/* TASKOO v9.5.6 — ext-back.js
   A Back button (‹) in the header of every screen.
   Back = close the open window → leave the open item (quote, MoM, person, chat…) → previous screen → My Day.
   The phone's back key uses the same steps. Alt+← works on desktop. */
(function () {
  'use strict';
  const HOME = 'myday';
  const stack = [];
  let last = null, backing = false;

  /* buttons that already leave an open item on a screen */
  const SUB = ['rq-tpl-back', 'rq-cancel', 'mom-back', 'mom-cancel', 'tm-back', 'chat-back'];
  const subBtn = () => {
    const shell = document.getElementById('app-shell') || document;
    for (const a of SUB) { const b = shell.querySelector(`[data-action="${a}"]:not(.tk-back)`); if (b) return b; }
    return null;
  };

  /* remember where the user came from */
  const _render = window.render;
  window.render = function () {
    const cur = state.screen;
    if (cur === 'login') stack.length = 0;
    else if (last && cur !== last && !backing && last !== 'login') {
      if (stack[stack.length - 1] !== last) stack.push(last);
      if (stack.length > 30) stack.shift();
    }
    last = cur;
    _render.apply(this, arguments);
    addButton();
  };

  function hasOwnBack(left) {
    return !!left.querySelector('[data-action="chat-back"], [data-action="go-screen"][data-screen="tasks"]');
  }
  function addButton() {
    if (state.screen === 'login') return;
    while (stack.length && stack[stack.length - 1] === state.screen) stack.pop();
    const show = stack.length || state.screen !== HOME || subBtn();
    document.querySelectorAll('.app-header-left').forEach(left => {
      const old = left.querySelector('.tk-back');
      if (!show || hasOwnBack(left)) { if (old) old.remove(); return; }
      if (old) return;
      left.insertAdjacentHTML('afterbegin', `<button type="button" class="btn-icon tk-back" data-action="tk-back" title="Back (Alt+←)" aria-label="Back">${ICONS.back}</button>`);
    });
  }

  function goBack() {
    const _orig = goBack.orig;
    // windows, the side menu and the upload guard: handled as before
    const upGuard = window.isUploadingNow && window.isUploadingNow() && (state.screen === 'details' || state.screen === 'add-task');
    if (document.querySelector('#modal-root .modal-box') || state.drawerOpen || upGuard) return _orig ? _orig() : false;
    const b = subBtn();
    if (b) { b.click(); return true; }
    while (stack.length && stack[stack.length - 1] === state.screen) stack.pop();
    if (stack.length) {
      backing = true;
      try { state.screen = stack.pop(); render(); } finally { backing = false; }
      return true;
    }
    if (_orig) return _orig();
    if (state.screen !== HOME) { state.screen = HOME; render(); return true; }
    return false;
  }
  goBack.orig = window.__onBack;
  window.__onBack = goBack;

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="tk-back"]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    goBack();
  }, true);
  document.addEventListener('keydown', e => {
    if (e.altKey && e.key === 'ArrowLeft' && state.screen !== 'login') { e.preventDefault(); goBack(); }
  });

  const css = document.createElement('style');
  css.textContent = '.tk-back{flex:none}';
  document.head.appendChild(css);
})();
