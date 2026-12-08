/* TASKOO v9.5.0 — ext-quote.js
   Rate Quote page: RATE_QUOTE_ID (auto), DATE_TIME, SALES PERSON (username), VALID DATE (default
   +25 days, editable), NOTES, PURPOSE, TAG and a ready WhatsApp share link.
   Data lives in appData.quotes and syncs to the "RateQuotes" Sheet tab. */
(function () {
  'use strict';
  const E = escapeHtml;
  const S = () => appData.settings;
  const me = () => getCurrentUser();
  const stopEv = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  appData.quotes = appData.quotes || [];

  ICONS.quote = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M9 13h6M9 17h4M12 9.5v.01"/></svg>';
  window.registerMenuItem({ id: 'rate-quote', label: 'Rate Quote', icon: 'quote', roles: ['User', 'HOD', 'Main Group', 'Admin', 'Developer'], place: 'side' }, 'mom');

  /* ---------- helpers ---------- */
  const pad = n => String(n).padStart(2, '0');
  const lc = s => String(s || '').trim().toLowerCase();
  const isFull = u => { u = u || me(); return !!u && (u.role === 'Admin' || u.role === 'Developer'); };
  const validDays = () => Math.max(0, Number(S().quoteValidDays ?? 25) || 0);
  const DAY = 86400000;
  function nowLocal() {
    const ms = Date.now();
    const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(ms)).replace(/^24:/, '00:');
    return istYmd(ms) + 'T' + t;
  }
  const ymdOf = v => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : istYmd(Date.now()));
  function addDays(ymd, n) { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / DAY); }
  const dmy = ymd => (/^\d{4}-\d{2}-\d{2}/.test(ymd || '') ? `${ymd.slice(8, 10)}-${ymd.slice(5, 7)}-${ymd.slice(0, 4)}` : '');
  function dmyTime(v) {
    v = String(v || ''); if (!/^\d{4}-\d{2}-\d{2}/.test(v)) return '';
    const m = v.slice(11).match(/^(\d{2}):(\d{2})(?::(\d{2}))?/); if (!m) return dmy(v.slice(0, 10));
    let h = +m[1]; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return `${dmy(v.slice(0, 10))} ${pad(h)}:${m[2]}:${m[3] || '00'} ${ap}`;
  }
  const users = () => appData.users.filter(u => !u.disabled && u.username).sort((a, b) => lc(a.username).localeCompare(lc(b.username)));
  const userById = id => appData.users.find(u => u.id === id);
  /** live username (survives a username rename because the user id is stored too) */
  const salesName = q => { const u = q.salesUserId && userById(q.salesUserId); return (u && u.username) || q.salesPerson || ''; };
  const salesFull = q => { const u = q.salesUserId && userById(q.salesUserId); return (u && u.fullName) || ''; };
  function nextNo() {
    let n = Number(S().lastQuoteSeq || 0);
    appData.quotes.forEach(q => { n = Math.max(n, Number(q.no) || 0); });
    return n + 1;
  }
  const mine = (q, u) => { u = u || me(); return !!u && (q.salesUserId === u.id || lc(q.createdBy) === lc(u.fullName)); };
  const canSee = q => isFull() || me().role === 'HOD' || mine(q);
  const canEdit = q => isFull() || mine(q);
  const today = () => istYmd(Date.now());
  function validity(q) {
    if (!q.validDate) return { k: 'none', t: 'No valid date', c: 'badge-amber' };
    const d = daysBetween(today(), q.validDate);
    if (d < 0) return { k: 'exp', t: `Expired ${dmy(q.validDate)}`, c: 'badge-red' };
    if (d === 0) return { k: 'ok', t: 'Valid till today', c: 'badge-amber' };
    return { k: 'ok', t: `Valid · ${d} day${d === 1 ? '' : 's'} left`, c: d <= 3 ? 'badge-amber' : 'badge-emerald' };
  }
  function waText(q) {
    const L = [`*RATE QUOTE #${q.no}*`, `Date: ${dmyTime(q.dateTime)}`, `Sales person: ${salesName(q)}`];
    if (q.purpose) L.push(`Purpose: ${q.purpose}`);
    if (q.notes) L.push(`Notes: ${q.notes}`);
    if (q.tag) L.push(`Tag: ${q.tag}`);
    if (q.validDate) L.push(`Valid till: ${dmy(q.validDate)}`);
    return L.join('\n');
  }
  const waLink = q => 'https://api.whatsapp.com/send?phone=&text=' + encodeURIComponent(waText(q));
  const visible = () => appData.quotes.filter(canSee).sort((a, b) => (Number(b.no) || 0) - (Number(a.no) || 0));

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .rq-wrap{container-type:inline-size}
  .rq-form{display:flex;flex-direction:column;gap:12px}
  .rq-f{display:grid;grid-template-columns:1fr;gap:5px}
  .rq-f>label{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--text-muted)}
  .rq-f>label b{color:#ef4444;margin-left:2px}
  .rq-f .input{width:100%;box-sizing:border-box;min-height:40px}
  .rq-f .input[readonly]{opacity:.65;cursor:default}
  .rq-valid{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .rq-valid .input[type=date]{flex:1 1 170px;width:auto}
  .rq-days{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted)}
  .rq-days input{width:72px !important;min-height:40px;text-align:center}
  .rq-chips{display:flex;gap:5px;flex-wrap:wrap}
  .rq-chips button{border:1px solid var(--border);background:var(--bg-input);color:inherit;border-radius:999px;font-size:11.5px;padding:4px 10px;cursor:pointer}
  .rq-chips button.on{background:var(--primary,#3b82f6);border-color:var(--primary,#3b82f6);color:#fff}
  .rq-wa{display:flex;gap:8px;align-items:center}
  .rq-wa .input{flex:1;min-width:0;font-size:12px}
  .rq-wa a{white-space:nowrap;background:#25D366;color:#fff;border-radius:10px;padding:9px 12px;font-size:12.5px;font-weight:700;text-decoration:none}
  .rq-card{cursor:pointer}
  .rq-no{display:inline-flex;min-width:30px;height:30px;padding:0 6px;border-radius:9px;background:var(--primary,#3b82f6);color:#fff;font-weight:800;font-size:13px;align-items:center;justify-content:center}
  @container (min-width: 600px){
    .rq-f{grid-template-columns:170px 1fr;align-items:center;gap:12px}
    .rq-f.top{align-items:start}
    .rq-f.top>label{padding-top:12px}
  }`;
  document.head.appendChild(css);

  /* ---------- draft ---------- */
  function newDraft() {
    const u = me(); const dt = nowLocal();
    return { no: nextNo(), dateTime: dt, salesUserId: u.id, salesPerson: u.username, notes: '', purpose: '', tag: '', validDate: addDays(ymdOf(dt), validDays()), validAuto: true };
  }
  const toDraft = q => Object.assign({}, q, { validAuto: false });
  function syncFromDom() {
    const d = state.quoteDraft; const f = document.getElementById('rq-form'); if (!d || !f) return;
    f.querySelectorAll('[data-rq]').forEach(el => {
      const k = el.dataset.rq;
      if (k === 'salesUserId') { d.salesUserId = el.value; const u = userById(el.value); d.salesPerson = u ? u.username : ''; return; }
      if (k === 'days') return;
      d[k] = el.value;
    });
  }
  function refreshDerived() {
    const d = state.quoteDraft; if (!d) return;
    const days = document.querySelector('[data-rq="days"]');
    if (days) days.value = d.validDate ? String(daysBetween(ymdOf(d.dateTime), d.validDate)) : '';
    document.querySelectorAll('.rq-chips [data-rq-plus]').forEach(b => b.classList.toggle('on', !!d.validDate && daysBetween(ymdOf(d.dateTime), d.validDate) === +b.dataset.rqPlus));
    const wa = document.getElementById('rq-wa-link'); const a = document.getElementById('rq-wa-go');
    if (wa) wa.value = waLink(d); if (a) a.href = waLink(d);
  }

  /* ---------- screens ---------- */
  function renderList() {
    const tab = state.quoteTab || 'ALL';
    const all = visible();
    const list = all.filter(q => tab === 'ALL' || (tab === 'VALID' ? validity(q).k === 'ok' : validity(q).k === 'exp'));
    const nValid = all.filter(q => validity(q).k === 'ok').length;
    return `<div class="stack">
      <div class="card row-between" style="gap:8px;flex-wrap:wrap;">
        <div><b style="font-size:15px;">🧾 Rate Quote</b><div class="hint">${all.length} quote(s) · ${nValid} valid · default validity ${validDays()} days</div></div>
        <div class="row" style="gap:6px;">
          ${isFull() ? '<button type="button" class="btn btn-ghost" data-action="rq-days-set" style="padding:6px 10px;font-size:11.5px;" title="Default valid days for new quotes">⚙ Valid days</button>' : ''}
          <button type="button" class="btn btn-primary" data-action="rq-new" style="padding:7px 12px;">＋ New Rate Quote</button>
        </div>
      </div>
      <input class="input" id="rq-search" placeholder="🔍 Search ID, sales person, purpose, tag, notes…" value="${E(state.quoteQ || '')}"/>
      <div class="tm-tabs">
        ${[['ALL', 'All'], ['VALID', 'Valid'], ['EXP', 'Expired']].map(([v, l]) => `<button type="button" data-action="rq-tab" data-val="${v}" class="${tab === v ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      <div class="stack-sm" id="rq-list">
      ${list.map(q => {
        const v = validity(q);
        const hay = ['#' + q.no, q.no, salesName(q), salesFull(q), q.purpose, q.tag, q.notes].join(' ').toLowerCase();
        return `<div class="card rq-card anim-card" data-action="rq-open" data-id="${E(q.id)}" data-hay="${E(hay)}" style="border-left:3px solid ${v.k === 'exp' ? '#EF4444' : '#10B981'};">
          <div class="row-between" style="gap:8px;">
            <span class="row" style="gap:8px;min-width:0;"><span class="rq-no">${E(q.no)}</span><span style="min-width:0;"><b style="font-size:13.5px;">${E(q.purpose || 'Rate quote')}</b><div class="hint" style="font-size:11.5px;">👤 ${E(salesName(q))} · 📅 ${E(dmyTime(q.dateTime))}</div></span></span>
            <span class="badge ${v.c}" style="white-space:nowrap;">${E(v.t)}</span>
          </div>
          ${q.notes || q.tag ? `<div class="hint" style="font-size:11.5px;margin-top:5px;">${q.tag ? `<span class="badge badge-blue">🏷 ${E(q.tag)}</span> ` : ''}${E(q.notes || '')}</div>` : ''}
        </div>`;
      }).join('') || `<div class="card hint" style="text-align:center;padding:26px;">No rate quotes yet. Tap “＋ New Rate Quote”.</div>`}
      </div>
    </div>`;
  }

  function renderEditor(d) {
    const ro = d.id && !canEdit(appData.quotes.find(x => x.id === d.id) || d);
    const dis = ro ? 'disabled' : '';
    const us = users(); const cur = userById(d.salesUserId);
    const tags = [...new Set(appData.quotes.map(q => q.tag).filter(Boolean))].slice(0, 80);
    const purposes = [...new Set(appData.quotes.map(q => q.purpose).filter(Boolean))].slice(0, 80);
    const days = d.validDate ? daysBetween(ymdOf(d.dateTime), d.validDate) : '';
    return `<div class="stack rq-wrap">
      <div class="card row-between" style="gap:8px;">
        <button type="button" class="btn btn-ghost" data-action="rq-cancel" style="padding:6px 10px;">‹ ${ro ? 'Back' : 'Cancel'}</button>
        <b style="font-size:14px;">🧾 ${d.id ? 'Rate Quote #' + E(d.no) : 'New Rate Quote'}</b>
        ${ro ? '<span></span>' : '<button type="button" class="btn btn-primary" data-action="rq-save" style="padding:7px 14px;">Save</button>'}
      </div>
      <form id="rq-form" class="card rq-form" autocomplete="off" onsubmit="return false">
        <div class="rq-f"><label>Rate_quote_id<b>*</b></label><input class="input" value="${E(d.no)}" readonly tabindex="-1"/></div>
        <div class="rq-f"><label>Date_time</label><input class="input" type="datetime-local" step="1" data-rq="dateTime" value="${E(String(d.dateTime || '').slice(0, 19))}" ${dis}/></div>
        <div class="rq-f"><label>Sales person<b>*</b></label><select class="input" data-rq="salesUserId" ${dis}>
          <option value="">— Select username —</option>
          ${us.map(u => `<option value="${E(u.id)}" ${u.id === d.salesUserId ? 'selected' : ''}>${E(u.username)}</option>`).join('')}
          ${d.salesUserId && !cur ? `<option value="${E(d.salesUserId)}" selected>${E(d.salesPerson || '?')}</option>` : ''}
        </select></div>
        <div class="rq-f top"><label>Valid date</label><div>
          <div class="rq-valid"><input class="input" type="date" data-rq="validDate" value="${E(d.validDate || '')}" ${dis}/>
            <span class="rq-days">= <input class="input" type="number" min="0" max="3650" data-rq="days" value="${E(days)}" ${dis}/> days</span></div>
          ${ro ? '' : `<div class="rq-chips" style="margin-top:6px;">${[7, 15, 25, 30, 45, 60].map(n => `<button type="button" data-rq-plus="${n}" class="${days === n ? 'on' : ''}">+${n} days</button>`).join('')}</div>`}
        </div></div>
        <div class="rq-f top"><label>Notes</label><textarea class="input" rows="2" data-rq="notes" style="resize:vertical;" ${dis}>${E(d.notes || '')}</textarea></div>
        <div class="rq-f"><label>Purpose</label><input class="input" list="rq-purposes" data-rq="purpose" value="${E(d.purpose || '')}" ${dis}/></div>
        <div class="rq-f"><label>Tag</label><input class="input" list="rq-tags" data-rq="tag" value="${E(d.tag || '')}" ${dis}/></div>
        <div class="rq-f"><label>WhatsApp</label><div class="rq-wa"><input class="input" id="rq-wa-link" value="${E(waLink(d))}" readonly tabindex="-1"/><a id="rq-wa-go" href="${E(waLink(d))}" target="_blank" rel="noopener" data-rq-wa="1">📤 Share</a></div></div>
        ${d.id && !ro && canEdit(d) ? '<div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="rq-delete" style="color:#ef4444;padding:6px 10px;font-size:12px;">🗑 Delete quote</button></div>' : ''}
      </form>
      <datalist id="rq-tags">${tags.map(n => `<option value="${E(n)}"></option>`).join('')}</datalist>
      <datalist id="rq-purposes">${purposes.map(n => `<option value="${E(n)}"></option>`).join('')}</datalist>
    </div>`;
  }

  function renderQuote() {
    if (state.quoteDraft) return renderEditor(state.quoteDraft);
    return renderList();
  }
  const _active = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'rate-quote' && me() && (!window.canSeePage || window.canSeePage('rate-quote'))) return renderQuote();
    return _active();
  };
  const _title = window.getScreenTitle;
  window.getScreenTitle = function () {
    if (state.screen === 'rate-quote') return state.quoteDraft ? (state.quoteDraft.id ? 'Rate Quote #' + state.quoteDraft.no : 'New Rate Quote') : 'Rate Quote';
    return _title();
  };
  const _render = window.render;
  window.render = function () {
    _render();
    if (state.screen === 'rate-quote' && state.quoteQ && !state.quoteDraft) filterList();
  };
  function filterList() {
    const q = lc(state.quoteQ);
    document.querySelectorAll('#rq-list [data-hay]').forEach(c => { c.style.display = !q || c.dataset.hay.includes(q) ? '' : 'none'; });
  }

  /* ---------- save / delete ---------- */
  function save() {
    syncFromDom();
    const d = state.quoteDraft; const u = me(); const now = Date.now();
    if (!d.salesUserId) { showToast('Select the sales person.', 'error'); return; }
    if (!d.dateTime) { showToast('Enter the date & time.', 'error'); return; }
    const data = { dateTime: String(d.dateTime).slice(0, 19), salesUserId: d.salesUserId, salesPerson: d.salesPerson, notes: String(d.notes || '').trim(), purpose: String(d.purpose || '').trim(), tag: String(d.tag || '').trim().toUpperCase(), validDate: d.validDate || '' };
    let q = d.id && appData.quotes.find(x => x.id === d.id);
    if (q) {
      if (!canEdit(q)) { showToast('Only the creator, sales person or Admin can edit this quote.', 'error'); return; }
      Object.assign(q, data, { updatedAt: now, updatedBy: u.fullName });
      addLog('EDITED', `Updated Rate Quote #${q.no}`);
    } else {
      const no = nextNo();
      q = Object.assign({ id: 'RQ-' + now.toString(36) + Math.random().toString(36).slice(2, 6), no, createdBy: u.fullName, createdAt: now, updatedAt: now }, data);
      S().lastQuoteSeq = no;
      appData.quotes.unshift(q);
      addLog('ADDED', `Added Rate Quote #${no} (${salesName(q)})`);
    }
    q.whatsapp = waLink(q);
    state.quoteDraft = null;
    window.saveData(); render();
    showToast(`✅ Rate Quote #${q.no} saved`, 'success');
  }

  /* ---------- events ---------- */
  document.addEventListener('input', e => {
    if (e.target.id === 'rq-search') { state.quoteQ = e.target.value; filterList(); return; }
    const k = e.target.dataset && e.target.dataset.rq; const d = state.quoteDraft;
    if (!k || !d || !e.target.closest('#rq-form')) return;
    if (k === 'days') {
      const n = parseInt(e.target.value, 10);
      if (!isNaN(n) && n >= 0) { d.validDate = addDays(ymdOf(d.dateTime), n); d.validAuto = false; const vd = document.querySelector('[data-rq="validDate"]'); if (vd) vd.value = d.validDate; }
      refreshDerived(); return;
    }
    const before = ymdOf(d.dateTime);
    syncFromDom();
    if (k === 'validDate') d.validAuto = false;
    if (k === 'dateTime' && d.validAuto && ymdOf(d.dateTime) !== before) {
      d.validDate = addDays(ymdOf(d.dateTime), validDays());
      const vd = document.querySelector('[data-rq="validDate"]'); if (vd) vd.value = d.validDate;
    }
    refreshDerived();
  }, true);
  document.addEventListener('change', e => {
    if (e.target.dataset && e.target.dataset.rq === 'salesUserId' && state.quoteDraft) { syncFromDom(); refreshDerived(); }
  }, true);

  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const plus = e.target.closest('[data-rq-plus]');
    if (plus && state.quoteDraft) {
      stopEv(e); syncFromDom();
      const d = state.quoteDraft; d.validDate = addDays(ymdOf(d.dateTime), +plus.dataset.rqPlus); d.validAuto = false;
      const vd = document.querySelector('[data-rq="validDate"]'); if (vd) vd.value = d.validDate;
      refreshDerived(); return;
    }
    if (e.target.closest('a[data-rq-wa]')) { const d = state.quoteDraft; if (d) addLog('WHATSAPP', `Rate Quote #${d.no} shared on WhatsApp`); return; }
    const btn = e.target.closest('[data-action^="rq-"]');
    if (!btn) return;
    stopEv(e);
    const q = btn.dataset.id ? appData.quotes.find(x => x.id === btn.dataset.id) : null;
    switch (btn.dataset.action) {
      case 'rq-tab': state.quoteTab = btn.dataset.val; render(); return;
      case 'rq-new': state.quoteDraft = newDraft(); render(); return;
      case 'rq-open': if (q && canSee(q)) { state.quoteDraft = toDraft(q); render(); } return;
      case 'rq-save': save(); return;
      case 'rq-cancel': {
        const d = state.quoteDraft; const orig = d && d.id && appData.quotes.find(x => x.id === d.id);
        const ro = orig && !canEdit(orig);
        if (ro) { state.quoteDraft = null; render(); return; }
        openConfirm('Discard changes?', 'Unsaved changes in this rate quote will be lost.', 'Discard', () => { state.quoteDraft = null; closeModal(); render(); });
        return;
      }
      case 'rq-delete': {
        const d = state.quoteDraft; const x = d && appData.quotes.find(y => y.id === d.id);
        if (!x || !canEdit(x)) return;
        openConfirm('Delete rate quote?', `Rate Quote #${x.no} will be deleted.`, 'Delete', () => {
          appData.quotes = appData.quotes.filter(y => y.id !== x.id);
          addLog('DELETED', `Deleted Rate Quote #${x.no}`);
          state.quoteDraft = null; closeModal(); window.saveData(); render();
          showToast(`Rate Quote #${x.no} deleted`, 'success');
        });
        return;
      }
      case 'rq-days-set':
        if (isFull()) openModal('Rate Quote valid days', `<form id="rq-days-form" class="stack"><input class="input" type="number" name="days" min="0" max="3650" value="${validDays()}" required/><div class="hint">New quotes get VALID DATE = DATE_TIME + these days. Each quote can still be changed.</div><div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div></form>`);
        return;
    }
  }, true);

  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'rq-form') { stopEv(e); return; }
    if (f.id !== 'rq-days-form') return;
    stopEv(e); if (!isFull()) return;
    const n = parseInt(new FormData(f).get('days'), 10);
    if (isNaN(n) || n < 0 || n > 3650) { showToast('Enter a number of days (0–3650).', 'error'); return; }
    S().quoteValidDays = n; addLog('SETTINGS', `Rate Quote default validity set to ${n} days`); window.saveData(); closeModal(); render();
  }, true);

  window.taskooQuote = { waText, waLink, validity, salesName, salesFull, dmyTime };
})();
