/* TASKOO v9.0.3 — ext-fixes.js (loaded last)
   1. "Return to Admin" button after an Admin/Developer used "Switch user"
   2. Keyboard shortcuts: Ctrl+N new task · Ctrl+F search tasks · Esc close dialog */
(function () {
  'use strict';
  const local = window.localState;

  /* 1. RETURN TO ADMIN ------------------------------------------------------ */
  function adminOrigin() {
    const s = local && local.session;
    if (!s || !s.asAdmin || s.asAdmin === s.userId) return null;
    const a = (appData.users || []).find(u => u.id === s.asAdmin && !u.disabled);
    return a && (a.role === 'Admin' || a.role === 'Developer') ? a : null;
  }
  function paintReturnButton() {
    let btn = document.getElementById('taskoo-return-admin');
    const a = state.screen !== 'login' ? adminOrigin() : null;
    if (!a) { if (btn) btn.remove(); return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'taskoo-return-admin';
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:9999;font-size:12px;box-shadow:0 6px 18px rgba(0,0,0,.35);';
      btn.addEventListener('click', ev => {
        ev.preventDefault(); ev.stopPropagation();
        const admin = adminOrigin(); if (!admin) return;
        state.currentUserId = admin.id;
        local.session = { userId: admin.id, at: Date.now() };
        window.saveLocal();
        showToast(`Back to ${admin.fullName} (${admin.role})`, 'info');
        render();
      });
      document.body.appendChild(btn);
    }
    btn.textContent = '↩ Return to ' + a.fullName;
  }
  const baseRender = window.render;
  if (typeof baseRender === 'function') {
    window.render = function () {
      const r = baseRender.apply(this, arguments);
      try { paintReturnButton(); } catch (e) {}
      return r;
    };
  }
  window.addEventListener('DOMContentLoaded', () => setTimeout(paintReturnButton, 500));

  /* 1b. FONT SIZE FIX (desktop / web) ---------------------------------------
     Font size (My Settings) is applied with CSS zoom on <html>. Full-height layouts use 100vh,
     which then becomes 120% (etc.) of the window, so the bottom of every screen — e.g. the
     Save / Print / Delete / WhatsApp row in Task Details — was cut off and could not be scrolled to.
     Divide the full-height values by the zoom so the layout fits the window again. */
  const zoomCss = document.createElement('style');
  zoomCss.id = 'taskoo-zoom-fix';
  zoomCss.textContent = `
  html.desk .main-stage,html.webphone .main-stage,html.native .main-stage{min-height:calc(100vh / var(--zk,1))}
  html.desk .apk-frame{height:calc(100vh / var(--zk,1));height:calc(100dvh / var(--zk,1));min-height:calc(100vh / var(--zk,1))}
  html.webphone .apk-frame{height:calc(100vh / var(--zk,1));height:calc(100dvh / var(--zk,1))}
  html.native .apk-frame{height:calc(100vh / var(--zk,1))}
  html.desk .desk-side{height:calc(100vh / var(--zk,1));height:calc(100dvh / var(--zk,1))}`;
  document.head.appendChild(zoomCss);
  function syncZoomVar() {
    const root = document.documentElement;
    const z = parseFloat(root.style.zoom) || 1;
    const cur = root.style.getPropertyValue('--zk');
    if (z === 1) { if (cur) root.style.removeProperty('--zk'); }
    else if (cur !== String(z)) root.style.setProperty('--zk', String(z));
  }
  new MutationObserver(syncZoomVar).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  syncZoomVar();

  /* 2. KEYBOARD SHORTCUTS --------------------------------------------------- */
  function fire(action) {
    let el = document.querySelector(`[data-action="${action}"]:not(.locked)`);
    let temp = false;
    if (!el) { el = document.createElement('button'); el.dataset.action = action; el.style.display = 'none'; document.body.appendChild(el); temp = true; }
    el.click();
    if (temp) el.remove();
  }
  document.addEventListener('keydown', e => {
    if (state.screen === 'login') return;
    const k = (e.key || '').toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey && !e.altKey && k === 'n') {
      e.preventDefault();
      if (typeof hasPerm === 'function' && !hasPerm('ADD')) return;
      fire('go-add-task');
    } else if (mod && !e.shiftKey && !e.altKey && k === 'f') {
      e.preventDefault();
      let inp = document.getElementById('task-search-input');
      if (!inp) { state.screen = 'tasks'; render(); inp = document.getElementById('task-search-input'); }
      if (inp) { inp.focus(); inp.select(); }
    } else if (k === 'escape') {
      const close = document.querySelector('[data-action="close-modal"]');
      if (close && close.offsetParent !== null) close.click();
    }
  });
})();
