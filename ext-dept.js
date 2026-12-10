/* TASKOO v9.2.0 — ext-dept.js
   1. Task forms: Segment → Department (GROUP field) → Assign To. Picking a segment limits the departments to the
      segment's departments (Team › Segments); picking a department limits Assign To to its people.
      The three fields are shown one after the other.
   2. "Group" is shown as "Department" everywhere on screen. Stored data keeps its names (GROUP column,
      u.group, the "Main Group" role) so old data, Sheets and older apps keep working. */
(function () {
  'use strict';
  const SEG = () => window.taskooSegments;

  /* ---------- 1. Department label in the task form (stored form layout, synced) ---------- */
  function migrateLabel() {
    const pf = getPrimaryForm && getPrimaryForm(); if (!pf) return;
    const f = pf.fields.find(x => x.key === 'GROUP');
    if (f && /^group$/i.test(String(f.label || '').trim()) && !appData.settings.deptLabelDone) {
      f.label = 'Department'; appData.settings.deptLabelDone = true;
      try { window.saveData(); } catch (e) {}
    }
  }

  /* ---------- 2. Segment → Department → Assign To ---------- */
  function allowedFor(seg) {
    const S = SEG(); if (!S || !seg) return null;
    const gs = S.formGroups ? S.formGroups(seg) : S.groupsOf(seg); // v9.6.2: falls back to the departments of the segment's people
    return gs.length ? gs : null; // a segment without departments limits nothing
  }
  function filterSelect(sel, allowed, keepAll) {
    if (!sel) return false;
    if (!sel._allOpts) sel._allOpts = [...sel.options].map(o => [o.value, o.textContent]);
    const list = sel._allOpts.filter(([v]) => !allowed || (keepAll && v === 'ALL') || allowed.includes(v) || v === '');
    const prev = sel.value;
    const same = sel.options.length === list.length && list.every(([v], i) => sel.options[i].value === v);
    if (!same) {
      sel.innerHTML = '';
      list.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); });
    }
    const ok = list.some(([v]) => v === prev);
    if (!ok) sel.value = (list.find(([v]) => v && v !== 'ALL') || list[0] || [''])[0];
    else if (!same) sel.value = prev;
    return sel.value !== prev;
  }
  function cascade(form, fromUser) {
    const seg = form.querySelector('select[name="SEGMENT"]'); if (!seg) return;
    const allowed = allowedFor(seg.value);
    const gsel = form.querySelector('select[name="GROUP"]');
    const wrap = form.querySelector('[data-ma-wrap]');
    const mag = wrap && wrap.querySelector('[data-ma-group]');
    const sg = allowed ? allowed.join(',') : '';
    if (wrap && wrap.dataset.segGroups !== sg) wrap.dataset.segGroups = sg;
    const gChanged = gsel && !gsel.disabled ? filterSelect(gsel, allowed, false) : false;
    if (mag && !mag.disabled) {
      filterSelect(mag, allowed, true);
      if (gsel && gsel.value && mag.value !== gsel.value && [...mag.options].some(o => o.value === gsel.value)) mag.value = gsel.value;
    }
    if (gChanged && fromUser) gsel.dispatchEvent(new Event('change', { bubbles: true }));
    if (wrap && window.taskooMaSync) window.taskooMaSync(wrap, seg.value, fromUser); // v9.6.2: Assign To = Segment ∩ Department
  }
  function order(form) {
    const seg = form.querySelector('select[name="SEGMENT"]');
    const g = form.querySelector('select[name="GROUP"]');
    const ma = form.querySelector('[data-ma-wrap]') || (form.querySelector('select[name="ASSIGN_TO"]') || {}).parentElement;
    const segW = seg && seg.parentElement, gW = g && g.parentElement;
    if (!segW || !gW || segW.parentElement !== gW.parentElement) return;
    if (segW.nextElementSibling !== gW) segW.after(gW);
    if (ma && ma.parentElement === gW.parentElement && gW.nextElementSibling !== ma) gW.after(ma);
  }
  function enhanceForms(root) {
    (root || document).querySelectorAll('form').forEach(f => {
      if (!f.querySelector('select[name="SEGMENT"]')) return;
      order(f); cascade(f, false);
    });
  }
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.matches && el.matches('select[name="SEGMENT"]')) { const f = el.closest('form'); if (f) cascade(f, true); }
  }, true);

  /* ---------- 3. Group → Department on screen ---------- */
  const SEL = 'label,.label,button,option,th,.hint,.badge,h1,h2,h3,h4,small,.tm-sub,.modal-head span,.nf-chip,.ma-nm small,.set-row span,.drawer-item,.app-header-title,.screen-title,summary,legend,.tm-kv > span,.kv .k,.ma-dd-txt';
  const WORD = /(^|[^A-Za-z])(Main )?(Groups|groups|Group|group)(?![A-Za-z])/g;
  const MAP = { Groups: 'Departments', groups: 'departments', Group: 'Department', group: 'department' };
  const swap = s => s.replace(WORD, (m, pre, main, w) => (main ? m : pre + MAP[w]));
  function relabelEl(el) {
    if (el.closest && el.closest('[data-nodept]')) return; // e.g. WhatsApp "contact / group"
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && /roup/.test(n.nodeValue)) { const v = swap(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    }
  }
  function relabel(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches(SEL)) relabelEl(root);
    root.querySelectorAll(SEL).forEach(relabelEl);
    root.querySelectorAll('[placeholder*="roup"],[title*="roup"]').forEach(el => {
      if (el.closest('[data-nodept]')) return;
      ['placeholder', 'title'].forEach(a => { const v = el.getAttribute(a); if (v && /roup/.test(v)) el.setAttribute(a, swap(v)); });
    });
  }
  window.taskooDeptLabel = swap;

  let queued = false;
  function sweep() {
    queued = false;
    ['app-shell', 'modal-root', 'toast-root'].forEach(id => relabel(document.getElementById(id)));
    enhanceForms(document);
  }
  const mo = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(sweep); } });
  function start() {
    migrateLabel();
    ['app-shell', 'modal-root', 'toast-root'].forEach(id => { const el = document.getElementById(id); if (el) mo.observe(el, { childList: true, subtree: true }); });
    sweep();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  const _title = window.getScreenTitle;
  if (_title) window.getScreenTitle = function () { return swap(String(_title.apply(this, arguments) || '')); };
})();
