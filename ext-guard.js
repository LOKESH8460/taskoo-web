/* TASKOO v9.7.0 — ext-guard.js
   Text being typed in any form is never lost when a background sync refreshes the screen.
   Every background refresh asks window.isTyping() first; it is now also true while a form on the page
   has unsaved input (not only while the cursor is in a field). Loaded after the other modules. */
(function () {
  'use strict';
  const STAGE = '#main-stage';
  const FIELD = 'input,textarea,select,[contenteditable="true"]';
  let lastTap = 0, lastSave = 0;
  /** search boxes, list filters and instant settings keep their value in state: they do not hold a refresh back */
  function skip(el) {
    const d = el.dataset || {};
    return el.type === 'search' || /search|filter/i.test(el.id || '') || el.type === 'hidden' || el.readOnly || el.disabled ||
      'rqf' in d || 'rqSort' in d || 'rqDdq' in d || 'setting' in d || 'settingSelect' in d || 'settingInput' in d || 'pref' in d || 'prefSelect' in d || 'themeLock' in d || !!(el.closest && el.closest('[data-no-guard]'));
  }
  function changed(el) {
    if (el.type === 'file') return !!(el.files && el.files.length);
    if (el.type === 'checkbox' || el.type === 'radio') return el.checked !== el.defaultChecked;
    if (el.tagName === 'SELECT') { const o = [...el.options]; const def = o.findIndex(x => x.defaultSelected); return el.selectedIndex !== (def < 0 ? 0 : def); }
    if (el.isContentEditable) return true;
    return el.value !== el.defaultValue;
  }
  const mark = e => { const el = e.target; if (el && el.matches && el.matches(FIELD) && el.closest(STAGE + ',#modal-root') && !skip(el)) el.__edited = true; };
  window.addEventListener('input', mark, true);
  window.addEventListener('change', mark, true);
  window.addEventListener('pointerdown', () => { lastTap = Date.now(); }, true);
  window.addEventListener('click', e => {
    lastTap = Date.now();
    const b = e.target && e.target.closest && e.target.closest('button,[data-action]');
    if (b && (b.type === 'submit' || /save|send|submit|add-point/i.test(b.dataset.action || ''))) lastSave = Date.now();
  }, true);
  window.addEventListener('submit', () => { lastTap = lastSave = Date.now(); }, true);

  const edited = () => [...document.querySelectorAll(STAGE + ' ' + FIELD.split(',').join(',' + STAGE + ' '))].filter(el => el.__edited && !skip(el) && changed(el));
  /** a form on this page has input that is not saved yet */
  function editing() {
    if (state.screen === 'rate-quote' && state.quoteDraft && !state.quoteDraft.locked) return true;
    if (state.screen === 'mom' && state.momDraft) return true;
    if (document.querySelector(STAGE + ' form details[open]')) return true; // a people / options list is open
    return edited().length > 0;
  }
  window.taskooEditing = editing;
  /** a form inside an open task panel (popup) has unsaved text and this refresh did not come from a tap */
  window.taskooPanelEditing = () => Date.now() - lastTap > 1500 && [...document.querySelectorAll('#modal-root ' + FIELD.split(',').join(',#modal-root '))].some(el => el.__edited && (el === document.activeElement || changed(el)));
  const base = window.isTyping;
  window.isTyping = function () { try { return !!(base && base()) || editing(); } catch (e) { return !!(base && base()); } };

  /* Safety net: any other refresh of the same screen without a tap (for example new chat messages) puts the text back. */
  const keyOf = (el, i) => [el.form ? el.form.id : '', el.id || '', el.name || '', (el.dataset && (el.dataset.rq || el.dataset.mf || el.dataset.key)) || '', el.type === 'checkbox' || el.type === 'radio' ? el.value : '', el.id || el.name ? '' : i].join('|');
  const all = () => [...document.querySelectorAll(STAGE + ' ' + FIELD.split(',').join(',' + STAGE + ' '))];
  const where = () => [state.screen, state.selectedTaskId || '', state.chatThread || '', state.settingsTab || '', state.tmUser || '', state.currentUserId || ''].join('|');
  let lastWhere = '';
  const _render = window.render;
  window.render = function () {
    const at = where(); const now = Date.now(); let keep = null, focus = null;
    if (at === lastWhere && now - lastTap > 1500 && now - lastSave > 60000) {
      keep = {}; all().forEach((el, i) => {
        const k = keyOf(el, i);
        if (el === document.activeElement) { focus = { k, s: null, e: null }; try { focus.s = el.selectionStart; focus.e = el.selectionEnd; } catch (x) {} }
        if (el.type !== 'file' && el.__edited && !skip(el) && changed(el)) keep[k] = el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.isContentEditable ? el.innerHTML : el.value;
      });
    }
    const r = _render.apply(this, arguments); lastWhere = at;
    if (keep && (focus || Object.keys(keep).length)) {
      all().forEach((el, i) => {
        const k = keyOf(el, i);
        if (k in keep) { if (el.type === 'checkbox' || el.type === 'radio') el.checked = keep[k]; else if (el.isContentEditable) el.innerHTML = keep[k]; else el.value = keep[k]; el.__edited = true; }
        if (focus && focus.k === k && document.activeElement !== el) { try { el.focus({ preventScroll: true }); if (focus.s !== null) el.setSelectionRange(focus.s, focus.e); } catch (x) {} }
      });
    }
    return r;
  };
})();