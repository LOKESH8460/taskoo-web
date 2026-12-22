/* TASKOO v9.4.0 — ext-v94.js
   1. Delete queue: after a delete, the next delete waits until the first one is synced (like the upload guard).
   2. Task list: multi-select (☑ Select or long-press) → bulk Edit / bulk Delete.
   3. Users: rename full name (all task / MoM / notification references follow), copy a user's settings to a
      new user, and a People page where everybody can see everybody's profile.
   4. Task form: Enter / ↓ moves to the next field, ↑ to the previous; picking from a list moves on by itself.
   5. My Settings as a menu: Profile · App Update · Alarm & Monitor Rules · Mobile settings (Theme, layout &
      font · Alarm & notifications · Do Not Disturb · Vibration · Animation · Push me when · Phone permissions). */
(function () {
  'use strict';
  const E = escapeHtml;
  const me = () => getCurrentUser();
  const isFull = u => { u = u || me(); return !!u && (u.role === 'Admin' || u.role === 'Developer'); };
  const isDev = () => !!me() && me().role === 'Developer';
  const stopEv = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  const lc = s => String(s || '').trim().toLowerCase();

  const css = document.createElement('style');
  css.textContent = `
  .v94-busy{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:9998;background:var(--bg-card,#1e293b);border:1px solid var(--accent,#3b82f6);border-radius:999px;padding:7px 14px;font-size:12px;font-weight:700;box-shadow:0 6px 24px rgba(0,0,0,.35);display:flex;gap:8px;align-items:center}
  .v94-spin{width:12px;height:12px;border:2px solid var(--accent,#3b82f6);border-right-color:transparent;border-radius:50%;animation:v94s .8s linear infinite}
  @keyframes v94s{to{transform:rotate(360deg)}}
  .sel-mode [data-sel-id]{position:relative;padding-left:38px !important;cursor:pointer}
  .sel-ck{position:absolute;left:10px;top:50%;transform:translateY(-50%);width:20px;height:20px;border-radius:6px;border:2px solid var(--text-muted,#94a3b8);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#fff;background:transparent}
  [data-sel-id].sel-on{outline:2px solid var(--accent,#3b82f6);outline-offset:-2px}
  [data-sel-id].sel-on .sel-ck{background:var(--accent,#3b82f6);border-color:var(--accent,#3b82f6)}
  .sel-bar{position:sticky;bottom:8px;z-index:50;display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:var(--bg-card,#1e293b);border:1px solid var(--accent,#3b82f6);border-radius:14px;padding:8px 10px;box-shadow:0 8px 28px rgba(0,0,0,.35)}
  .sel-bar b{font-size:13px;margin-right:auto}
  .sel-bar .btn{padding:6px 11px;font-size:12px}
  .pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
  .pp-card{display:flex;gap:10px;align-items:center;padding:10px;cursor:pointer;text-align:left;width:100%;background:var(--bg-card);border:1px solid var(--border);border-radius:12px;color:inherit}
  .pp-card:hover{border-color:var(--accent)}
  .pp-av{width:42px;height:42px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;object-fit:cover}
  .ms-menu{display:flex;flex-direction:column;gap:6px}
  .ms-item{display:flex;align-items:center;gap:11px;padding:12px;background:var(--bg-card);border:1px solid var(--border);border-radius:12px;color:inherit;text-align:left;cursor:pointer;width:100%}
  .ms-item:hover{border-color:var(--accent)}
  .ms-ic{font-size:20px;width:30px;text-align:center;flex:none}
  .ms-item b{display:block;font-size:13.5px}
  .ms-item small{color:var(--text-muted);font-size:11.5px}
  .ms-item .ms-go{margin-left:auto;color:var(--text-muted);font-size:16px}
  `;
  document.head.appendChild(css);

  /* =====================================================================================
     1. DELETE QUEUE — one delete finishes (synced) before the next starts
     ===================================================================================== */
  let busy = null, busyEl = null;
  const DEL_RX = /(^|-)(del|delete|remove|trash|purge|empty)(-|$)|bulk-delete/;
  function showBusy() {
    if (!busyEl) { busyEl = document.createElement('div'); busyEl.className = 'v94-busy'; document.body.appendChild(busyEl); }
    busyEl.innerHTML = `<span class="v94-spin"></span>🗑 ${E(busy.label)} — syncing…`;
  }
  function hideBusy() { if (busyEl) { busyEl.remove(); busyEl = null; } }
  function canSync() { return !!(window.isSyncConfigured && window.isSyncConfigured()) && navigator.onLine !== false && !!window.syncNow; }
  function gateRun(label) {
    if (!canSync()) return;
    busy = { label: String(label || 'Deleting').slice(0, 70), at: Date.now() }; showBusy();
    const guard = setTimeout(() => { busy = null; hideBusy(); }, 90000);
    Promise.resolve(window.syncNow()).then(() => {
      // a second pass sends a delete that was made while the first request was in flight
      if (window.syncDirtyCount && window.syncDirtyCount() > 0) return window.syncNow();
    }).catch(() => {}).finally(() => {
      clearTimeout(guard); busy = null; hideBusy();
      showToast('✓ Delete complete', 'success');
    });
  }
  window.taskooDeleteBusy = () => !!busy;
  // every delete writes a DELETED log entry before saveData → start the gate there
  let lastLogId = (appData.logs && appData.logs[0] && appData.logs[0].id) || '';
  const _save = window.saveData;
  window.saveData = function () {
    const r = _save.apply(this, arguments);
    try {
      const l = appData.logs && appData.logs[0];
      if (l && l.id !== lastLogId) { lastLogId = l.id; if (l.action === 'DELETED' && !busy) gateRun(l.detail || 'Deleting'); }
    } catch (e) {}
    return r;
  };
  document.addEventListener('click', e => {
    if (!busy) return;
    const b = e.target.closest && e.target.closest('[data-action]');
    if (!b || !DEL_RX.test(b.dataset.action || '')) return;
    stopEv(e);
    const sec = Math.round((Date.now() - busy.at) / 1000);
    openModal('⏳ Delete chal raha hai', `<div class="stack-sm"><div class="hint" style="font-size:13px;">Pehla delete (<b>${E(busy.label)}</b>) Google Sheet par sync ho raha hai (${sec}s). Uske complete hone ke baad dusra delete karein.</div>
      <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-primary" data-action="close-modal">⏳ OK, wait</button></div></div>`);
  }, true);

  /* =====================================================================================
     2. TASK LIST MULTI-SELECT → bulk edit / delete
     ===================================================================================== */
  state.selIds = state.selIds || [];
  const selSet = () => new Set(state.selIds);
  function itemsInList() {
    const body = document.querySelector('.lv-body'); if (!body) return [];
    const out = [];
    body.querySelectorAll('.lv-row[data-id], .task-card').forEach(el => {
      const id = el.dataset.id || (el.querySelector('[data-action="open-task"][data-id]') || {}).dataset?.id;
      if (id) out.push([el, id]);
    });
    return out;
  }
  function decorateList() {
    if (state.screen !== 'tasks') return;
    const bar = document.querySelector('.lv-bar');
    if (bar && !bar.querySelector('[data-action="sel-mode"]')) {
      bar.insertAdjacentHTML('afterbegin', `<button data-action="sel-mode" class="lv-btn ${state.selMode ? 'on' : ''}" title="Select tasks (or long-press a task)">☑ Select</button>`);
    }
    const body = document.querySelector('.lv-body'); if (!body) return;
    body.classList.toggle('sel-mode', !!state.selMode);
    const ss = selSet();
    itemsInList().forEach(([el, id]) => {
      if (!state.selMode) { el.removeAttribute('data-sel-id'); el.classList.remove('sel-on'); const c = el.querySelector(':scope > .sel-ck'); if (c) c.remove(); return; }
      el.dataset.selId = id;
      if (!el.querySelector(':scope > .sel-ck')) el.insertAdjacentHTML('afterbegin', '<span class="sel-ck"></span>');
      el.classList.toggle('sel-on', ss.has(id));
      el.querySelector(':scope > .sel-ck').textContent = ss.has(id) ? '✓' : '';
    });
    let sb = document.getElementById('sel-bar');
    if (!state.selMode) { if (sb) sb.remove(); return; }
    if (!sb) { sb = document.createElement('div'); sb.id = 'sel-bar'; sb.className = 'sel-bar'; body.after(sb); }
    const n = state.selIds.length;
    sb.innerHTML = `<b>☑ ${n} selected</b>
      <button type="button" class="btn btn-ghost" data-action="sel-all">${n && n === itemsInList().length ? 'None' : 'All'}</button>
      <button type="button" class="btn btn-ghost" data-action="sel-edit" ${n ? '' : 'disabled'}>✏ Edit</button>
      <button type="button" class="btn btn-danger" data-action="sel-bulk-delete" ${n ? '' : 'disabled'}>🗑 Delete</button>
      <button type="button" class="btn btn-ghost" data-action="sel-exit">✕</button>`;
  }
  function exitSel() { state.selMode = false; state.selIds = []; }
  function toggleSel(id) { const s = selSet(); s.has(id) ? s.delete(id) : s.add(id); state.selIds = [...s]; decorateList(); }

  // clicks inside the list while selecting toggle the task instead of opening / deleting it
  document.addEventListener('click', e => {
    if (!state.selMode || state.screen !== 'tasks') return;
    const it = e.target.closest && e.target.closest('[data-sel-id]');
    if (!it || !it.closest('.lv-body')) return;
    stopEv(e); toggleSel(it.dataset.selId);
  }, true);
  // long-press a task to start selecting (phones)
  let lpT = null, lpFired = false;
  document.addEventListener('pointerdown', e => {
    if (state.screen !== 'tasks' || state.selMode || e.button > 0) return;
    const body = e.target.closest && e.target.closest('.lv-body'); if (!body) return;
    const found = itemsInList().find(([el]) => el.contains(e.target)); if (!found) return;
    lpFired = false;
    lpT = setTimeout(() => { lpFired = true; state.selMode = true; state.selIds = [found[1]]; try { navigator.vibrate && navigator.vibrate(25); } catch (x) {} decorateList(); }, 550);
  }, true);
  ['pointerup', 'pointercancel', 'pointermove'].forEach(t => document.addEventListener(t, e => { if (t === 'pointermove' && Math.abs(e.movementX) + Math.abs(e.movementY) < 4) return; clearTimeout(lpT); }, true));
  document.addEventListener('click', e => { if (lpFired) { lpFired = false; stopEv(e); } }, true);

  function canEditTask(t) { const ew = getEditWindowInfo(t); return !!(ew && ew.allowed && ew.timeOk); }
  function bulkEditModal() {
    if (!requirePerm('EDIT')) return;
    const ids = state.selIds.slice();
    const pf = getPrimaryForm();
    const skip = new Set(['TASK_', 'TASK', 'CREATE_BY', 'NOTE', 'ASSIGN_TO']);
    const opts = f => String(f.options || '').split(',').map(x => x.trim()).filter(Boolean);
    const rows = pf.fields.filter(f => !skip.has(f.key) && !f.hidden && (opts(f).length || f.type === 'date')).map(f => {
      const ctl = f.type === 'date' ? `<input type="date" class="input" name="${E(f.key)}"/>`
        : `<select class="select" name="${E(f.key)}"><option value="">— no change —</option>${opts(f).map(o => `<option>${E(o)}</option>`).join('')}</select>`;
      return `<div><label class="label">${E(window.taskooDeptLabel ? taskooDeptLabel(f.label || f.key) : (f.label || f.key))}</label>${ctl}</div>`;
    });
    const users = appData.users.filter(u => !u.disabled).map(u => u.fullName);
    openModal(`✏ Edit ${ids.length} task(s)`, `<form id="sel-edit-form" class="stack-sm">
      <div class="hint">Only the fields you change are updated. Empty = no change. Tasks whose edit time is over are skipped.</div>
      <div class="grid-2" style="gap:8px;">
        <div class="col-span-full"><label class="label">Assign to</label><select class="select" name="ASSIGN_TO"><option value="">— no change —</option>${users.map(n => `<option>${E(n)}</option>`).join('')}</select></div>
        ${rows.join('')}
      </div>
      <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">✓ Update ${ids.length} task(s)</button></div>
    </form>`);
  }
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id !== 'sel-edit-form') return;
    stopEv(e);
    const fd = new FormData(f); const ch = {};
    for (const [k, v] of fd.entries()) if (String(v).trim() !== '') ch[k] = String(v).trim();
    if (!Object.keys(ch).length) return showToast('Nothing changed.', 'info');
    let done = 0, skipped = 0; const codes = [];
    state.selIds.forEach(id => {
      const t = appData.tasks.find(x => x.TASK_ID === id); if (!t) return;
      if (!canEditTask(t)) { skipped++; return; }
      Object.assign(t, ch); t.updatedAt = Date.now(); done++; codes.push(t.TASK_);
    });
    if (!done) return showToast('No task could be edited (edit time over).', 'error');
    addLog('EDITED', `Bulk edit (${Object.keys(ch).join(', ')}): ${codes.join(', ')}`);
    saveData(); closeModal(); exitSel(); render();
    showToast(`✓ ${done} task(s) updated${skipped ? ` · ${skipped} skipped (edit time over)` : ''}`, 'success');
  }, true);
  function bulkDelete() {
    if (!requirePerm('DELETE')) return;
    const list = appData.tasks.filter(t => state.selIds.includes(t.TASK_ID));
    if (!list.length) return;
    openConfirm(`Delete ${list.length} task(s)?`, `${list.slice(0, 8).map(t => t.TASK_).join(', ')}${list.length > 8 ? ' …' : ''} — they go to the Recycle Bin.`, `Delete ${list.length}`, () => {
      const ids = new Set(list.map(t => t.TASK_ID));
      appData.tasks = appData.tasks.filter(t => !ids.has(t.TASK_ID));
      appData.subtasks = appData.subtasks.filter(s => !ids.has(s.taskId));
      addLog('DELETED', `Deleted ${list.length} task(s): ${list.map(t => t.TASK_).join(', ')}`);
      saveData(); closeModal(); exitSel(); render();
      showToast(`Deleted ${list.length} task(s)`, 'info');
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action^="sel-"]'); if (!b) return;
    const a = b.dataset.action;
    if (!['sel-mode', 'sel-all', 'sel-edit', 'sel-bulk-delete', 'sel-exit'].includes(a)) return;
    stopEv(e);
    if (a === 'sel-mode') { state.selMode ? exitSel() : (state.selMode = true); decorateList(); const m = document.querySelector('[data-action="sel-mode"]'); if (m) m.classList.toggle('on', !!state.selMode); }
    if (a === 'sel-exit') { exitSel(); decorateList(); const m = document.querySelector('[data-action="sel-mode"]'); if (m) m.classList.remove('on'); }
    if (a === 'sel-all') { const all = itemsInList().map(x => x[1]); state.selIds = state.selIds.length === all.length ? [] : all; decorateList(); }
    if (a === 'sel-edit') bulkEditModal();
    if (a === 'sel-bulk-delete') bulkDelete();
  }, true);

  /* =====================================================================================
     3. USERS: full-name rename · copy user · People (profile for everyone)
     ===================================================================================== */
  function swapName(v, oldN, newN) {
    if (typeof v !== 'string' || !v) return v;
    if (v === oldN) return newN;
    if (v.indexOf(',') < 0) return v;
    let hit = false;
    const out = v.split(',').map(x => { if (x.trim() === oldN) { hit = true; return x.replace(oldN, newN); } return x; }).join(',');
    return hit ? out : v;
  }
  const FREE_TEXT = new Set(['TASK', 'NOTE', 'TASK_', '_createdNote']);
  function swapObj(o, oldN, newN) {
    if (!o || typeof o !== 'object') return false;
    let ch = false;
    Object.keys(o).forEach(k => { if (FREE_TEXT.has(k)) return; const v = o[k]; if (typeof v === 'string') { const n = swapName(v, oldN, newN); if (n !== v) { o[k] = n; ch = true; } } });
    if (o.receipts && o.receipts[oldN]) { o.receipts[newN] = o.receipts[oldN]; delete o.receipts[oldN]; ch = true; }
    return ch;
  }
  function renameFullName(u, newN) {
    const oldN = u.fullName; let n = 0;
    (appData.tasks || []).forEach(t => { if (swapObj(t, oldN, newN)) { t.updatedAt = Date.now(); n++; } });
    (appData.trash || []).forEach(r => swapObj(r.task, oldN, newN));
    (appData.recurrences || []).forEach(r => { swapObj(r, oldN, newN); swapObj(r.template, oldN, newN); });
    (appData.mom || []).forEach(m => {
      swapObj(m, oldN, newN);
      ['attendees', 'regarding'].forEach(k => { if (Array.isArray(m[k])) m[k] = m[k].map(x => (x === oldN ? newN : x)); });
      (m.points || []).forEach(p => swapObj(p, oldN, newN));
    });
    (appData.quotes || []).forEach(q => { ['createdBy', 'updatedBy'].forEach(k => { if (q[k] === oldN) q[k] = newN; }); });
    (appData.notifications || []).forEach(x => { if (x.forUser === oldN) x.forUser = newN; });
    (appData.devices || []).forEach(d => { if (d.userId === u.id || d.userName === oldN) { d.userName = newN; d.updatedAt = Date.now(); } });
    u.fullName = newN; u.updatedAt = Date.now();
    addLog('SETTINGS', `Full name renamed: ${oldN} → ${newN} (${n} task(s) updated)`);
    return n;
  }
  function copyUserModal(u) {
    openModal('⧉ Copy user settings · ' + u.fullName, `<form id="v94-copy-user" data-uid="${E(u.id)}" class="stack-sm">
      <div class="hint">New user gets the same role, permissions, segments, departments, menu and phone settings as <b>${E(u.fullName)}</b>. Contact, devices, photo and password are not copied.</div>
      <div class="grid-2" style="gap:8px;">
        <div><label class="label">Full name *</label><input name="fullName" class="input" required maxlength="40"/></div>
        <div><label class="label">Username *</label><input name="username" class="input" required maxlength="24" pattern="[A-Za-z0-9._\\-]{3,24}" autocomplete="off"/></div>
        <div><label class="label">Password * (8+ characters, letter + number)</label><input name="password" type="password" class="input" required minlength="8" autocomplete="new-password"/></div>
        <div><label class="label">Mobile</label><input name="mobile" type="tel" class="input"/></div>
      </div>
      <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">⧉ Create copy</button></div>
    </form>`);
  }
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'v94-rename-name') {
      stopEv(e); if (!isFull()) return;
      const u = appData.users.find(x => x.id === f.dataset.uid); if (!u || (u.role === 'Developer' && !isDev())) return;
      const nn = String(new FormData(f).get('fullName') || '').replace(/\s+/g, ' ').trim();
      if (nn.length < 2 || /[,|]/.test(nn)) return showToast('Full name: at least 2 characters, no comma.', 'error');
      if (nn === u.fullName) return closeModal();
      if (appData.users.some(x => x.id !== u.id && lc(x.fullName) === lc(nn))) return showToast('A user with this full name already exists.', 'error');
      const old = u.fullName; const n = renameFullName(u, nn);
      saveData(); closeModal(); render(); showToast(`${old} → ${nn} ✓ · ${n} task(s) updated`, 'success'); return;
    }
    if (f.id === 'v94-copy-user') {
      stopEv(e); if (!isFull()) return;
      const src = appData.users.find(x => x.id === f.dataset.uid); if (!src) return;
      const fd = new FormData(f);
      const username = String(fd.get('username') || '').trim().toLowerCase();
      const fullName = String(fd.get('fullName') || '').replace(/\s+/g, ' ').trim();
      const pw = String(fd.get('password') || '');
      if (!/^[a-z0-9._-]{3,24}$/.test(username)) return showToast('Username: 3–24 letters, numbers, . _ -', 'error');
      if (appData.users.some(x => lc(x.username) === username)) return showToast('Username already exists.', 'error');
      if (fullName.length < 2 || /[,|]/.test(fullName)) return showToast('Full name: at least 2 characters, no comma.', 'error');
      if (appData.users.some(x => lc(x.fullName) === lc(fullName))) return showToast('A user with this full name already exists.', 'error');
      if (window.isWeakPassword(pw)) return showToast('Choose a stronger password: ' + (window.TASKOO_PW_RULE || 'at least 8 characters, with a letter and a number') + '.', 'error');
      if (src.role === 'Developer' && !isDev()) return showToast('Only a Developer can copy a Developer.', 'error');
      const nu = JSON.parse(JSON.stringify(src));
      ['avatar', 'email', 'pwName', 'pwVer', 'pwWeak', 'pwAt', 'disabled', 'lastLogin', 'lastSeen', 'mustChange', 'masterCode'].forEach(k => delete nu[k]);
      Object.assign(nu, { id: 'U-' + Date.now(), username, fullName, passHash: hashPassword(username, pw), mobile: String(fd.get('mobile') || '').trim(), createdAt: Date.now(), updatedAt: Date.now() });
      appData.users.push(nu);
      addLog('SETTINGS', `Created user ${fullName} as a copy of ${src.fullName}`);
      saveData(); closeModal(); state.screen = 'users'; state.tmTab = 'users'; state.tmUser = nu.id; state.tmDetTab = 'contact';
      showToast(`@${username} created (copy of ${src.fullName})`, 'success'); render(); return;
    }
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action^="v94-"]'); if (!b) return;
    const a = b.dataset.action; const u = b.dataset.uid && appData.users.find(x => x.id === b.dataset.uid);
    if (a === 'v94-rename-name' && u) {
      stopEv(e); if (!isFull() || (u.role === 'Developer' && !isDev())) return;
      openModal('✏ Rename full name', `<form id="v94-rename-name" data-uid="${E(u.id)}" class="stack-sm">
        <div class="hint">Current: <b>${E(u.fullName)}</b>. Tasks (Created by / Assign to), recurring tasks, MoM and notifications are updated to the new name. Logs and history keep the old name.</div>
        <input name="fullName" class="input" required maxlength="40" value="${E(u.fullName)}"/>
        <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">✓ Rename</button></div>
      </form>`); return;
    }
    if (a === 'v94-copy-user' && u) { stopEv(e); if (isFull()) copyUserModal(u); return; }
    if (a === 'v94-profile' && u) { stopEv(e); profileModal(u); return; }
  }, true);

  // add "Rename" + "Copy" to the user detail header (Team page)
  function decorateUserPage() {
    if (state.screen !== 'users' || !state.tmUser || !isFull()) return;
    const u = appData.users.find(x => x.id === state.tmUser); if (!u) return;
    const head = document.querySelector('.tm-mid'); if (!head || head.querySelector('[data-v94-acts]')) return;
    const canRen = u.role !== 'Developer' || isDev();
    head.insertAdjacentHTML('beforeend', `<div class="row" data-v94-acts style="gap:5px;margin-top:6px;flex-wrap:wrap;">
      ${canRen ? `<button type="button" class="btn btn-ghost" data-action="v94-rename-name" data-uid="${E(u.id)}" style="padding:3px 9px;font-size:11px;">✏ Rename name</button>` : ''}
      <button type="button" class="btn btn-ghost" data-action="v94-copy-user" data-uid="${E(u.id)}" style="padding:3px 9px;font-size:11px;">⧉ Copy to new user</button>
    </div>`);
  }

  // People page — every signed-in user can see every active user's profile
  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#6366f1'];
  const colorOf = id => COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  const ini = n => String(n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const avatar = (u, sz) => u.avatar ? `<img class="pp-av" src="${E(u.avatar)}" alt="" style="width:${sz}px;height:${sz}px;"/>` : `<div class="pp-av" style="width:${sz}px;height:${sz}px;background:${colorOf(u.id)}">${E(ini(u.fullName))}</div>`;
  const roleOf = u => (window.roleName ? roleName(u) : u.role);
  const deptsOf = u => (window.memberGroups ? memberGroups(u) : [u.group]).filter(x => x && x !== 'ALL');
  const segsOf = u => (window.taskooSegments ? taskooSegments.userSegments(u) : (u.segments || []));
  function lastSeenOf(u) { const d = (appData.devices || []).filter(x => x.userId === u.id).sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0))[0]; return d && d.lastSeen ? fmtISTShort(d.lastSeen) : ''; }
  function profileModal(u) {
    const open = appData.tasks.filter(t => !isClosed(t) && String(t.ASSIGN_TO || '').split(',').map(x => x.trim()).includes(u.fullName)).length;
    const mob = String(u.mobile || '').replace(/[^\d+]/g, '');
    const wa = mob ? 'https://wa.me/' + (mob.length === 10 ? '91' + mob : mob.replace(/^\+/, '')) : '';
    openModal('👤 ' + u.fullName, `<div class="stack-sm">
      <div class="row" style="gap:12px;">${avatar(u, 64)}<div style="min-width:0;"><div style="font-size:17px;font-weight:800;">${E(u.fullName)}</div><div class="hint">@${E(u.username)}${lastSeenOf(u) ? ' · seen ' + E(lastSeenOf(u)) : ''}</div>
        <div class="row" style="gap:4px;flex-wrap:wrap;margin-top:4px;"><span class="badge badge-blue">${E(roleOf(u))}</span>${segsOf(u).map(s => `<span class="badge badge-purple">🧩 ${E(s)}</span>`).join('')}${deptsOf(u).map(g => `<span class="badge badge-gray">🏷 ${E(g)}</span>`).join('')}</div></div></div>
      <div class="kv2"><span>Mobile</span><b>${u.mobile ? E(u.mobile) : '—'}</b><span>Email</span><b>${u.email ? E(u.email) : '—'}</b><span>Open tasks</span><b>${open}</b></div>
      <div class="row" style="gap:6px;flex-wrap:wrap;">
        ${mob ? `<a class="btn btn-ghost" href="tel:${E(mob)}">📞 Call</a><a class="btn btn-ghost" href="${E(wa)}" target="_blank" rel="noopener" style="color:#25D366;">💬 WhatsApp</a>` : ''}
        ${u.email ? `<a class="btn btn-ghost" href="mailto:${E(u.email)}">✉ Email</a>` : ''}
        ${isFull() ? `<button type="button" class="btn btn-primary" data-action="v94-open-team" data-uid="${E(u.id)}">⚙ Open in Team</button>` : ''}
      </div></div>`);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="v94-open-team"]'); if (!b) return;
    stopEv(e); closeModal(); state.screen = 'users'; state.tmTab = 'users'; state.tmUser = b.dataset.uid; state.tmDetTab = 'contact'; render();
  }, true);
  function renderPeople() {
    const q = lc(state.ppQ);
    const list = appData.users.filter(u => !u.disabled && (u.role !== 'Developer' || isDev()))
      .filter(u => !q || lc([u.fullName, u.username, roleOf(u), deptsOf(u).join(' '), segsOf(u).join(' ')].join(' ')).includes(q))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
    return `<div class="stack">
      <div class="search-wrap">${ICONS.search}<input id="pp-search" class="input" value="${E(state.ppQ || '')}" placeholder="Search name, department, segment…"/></div>
      <div class="hint">${list.length} people · tap a card to see the profile</div>
      <div class="pp-grid">${list.map(u => `<button type="button" class="pp-card" data-action="v94-profile" data-uid="${E(u.id)}">${avatar(u, 42)}<div style="min-width:0;"><b style="font-size:13.5px;">${E(u.fullName)}</b><div class="hint" style="font-size:11px;">${E(roleOf(u))}${deptsOf(u).length ? ' · ' + E(deptsOf(u).join(', ')) : ''}</div>${u.mobile ? `<div class="hint" style="font-size:11px;">📞 ${E(u.mobile)}</div>` : ''}</div></button>`).join('') || '<div class="hint">No one found.</div>'}</div>
    </div>`;
  }
  document.addEventListener('input', e => {
    if (e.target.id !== 'pp-search') return;
    state.ppQ = e.target.value; const pos = e.target.selectionStart;
    render(); const s = document.getElementById('pp-search'); if (s) { s.focus(); try { s.setSelectionRange(pos, pos); } catch (x) {} }
  }, true);
  if (window.registerMenuItem) window.registerMenuItem({ id: 'people', label: 'People', icon: 'users', roles: ['User', 'HOD', 'Main Group', 'Admin', 'Developer'], place: 'side' }, 'chats');
  if (window.ICONS && !ICONS.users) ICONS.users = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a4 4 0 0 0-5-3.87M9 20H2v-2a4 4 0 0 1 5-3.87m6-4a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm6 1a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/></svg>';

  /* =====================================================================================
     4. TASK FORM: Enter / arrows move to the next field; a picked option moves on
     ===================================================================================== */
  const FORM_IDS = new Set(['add-task-page-form', 'task-details-form']);
  function fieldsOf(form) {
    return [...form.querySelectorAll('input, select, textarea, .ma-dd, [data-ma-open]')]
      .filter(el => !el.disabled && el.type !== 'hidden' && el.type !== 'submit' && el.type !== 'button' && el.type !== 'file' && el.type !== 'checkbox' && el.type !== 'radio' && !el.closest('.ma-list') && el.offsetParent !== null);
  }
  function moveFrom(el, dir) {
    const form = el.closest('form'); if (!form) return false;
    const list = fieldsOf(form); const i = list.indexOf(el); const nx = list[i + dir];
    if (!nx) return false;
    nx.focus(); try { nx.scrollIntoView({ block: 'nearest' }); } catch (x) {}
    return true;
  }
  document.addEventListener('keydown', e => {
    const el = e.target; const form = el && el.closest && el.closest('form');
    if (!form || !FORM_IDS.has(form.id) || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = el.tagName;
    if (e.key === 'Enter' && !e.shiftKey && tag !== 'TEXTAREA' && tag !== 'BUTTON') { if (moveFrom(el, 1)) e.preventDefault(); return; }
    if (e.key === 'Enter' && e.shiftKey && tag !== 'TEXTAREA') { if (moveFrom(el, -1)) e.preventDefault(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && tag === 'INPUT' && /^(text|search|tel|email|number|url|)$/.test(el.type || '') && !el.getAttribute('list')) {
      if (el.type === 'number') return;
      if (moveFrom(el, e.key === 'ArrowDown' ? 1 : -1)) e.preventDefault();
    }
  }, true);
  // a value picked with mouse / finger moves focus to the next field
  let lastKey = 0;
  document.addEventListener('keydown', () => { lastKey = Date.now(); }, true);
  document.addEventListener('change', e => {
    const el = e.target; const form = el && el.closest && el.closest('form');
    if (!form || !FORM_IDS.has(form.id) || el.tagName !== 'SELECT' || Date.now() - lastKey < 400) return;
    setTimeout(() => { if (document.activeElement === el || document.activeElement === document.body) moveFrom(el, 1); }, 60);
  }, true);

  /* =====================================================================================
     5. MY SETTINGS AS A MENU
     ===================================================================================== */
  const SECTIONS = [
    { id: 'profile', ic: '👤', t: 'Profile', s: 'Photo, email, mobile, password' },
    { id: 'update', ic: '🚀', t: 'App Update', s: 'Installed version, new update' },
    { id: 'rules', ic: '⏱', t: 'Alarm & Monitor Rules', s: 'Sync, auto-recall, snooze, ring time', full: true },
    { id: 'mobile', ic: '📱', t: 'Mobile settings', s: 'Theme, alarm, Do Not Disturb, vibration…' }
  ];
  const MOBILE = [
    { id: 'look', ic: '🎨', t: 'Theme, layout & font', s: 'Theme, task list layout, text size' },
    { id: 'alarm', ic: '⏰', t: 'Alarm & notifications', s: 'Sound, snooze, what a notification shows' },
    { id: 'dnd', ic: '🌙', t: 'Do Not Disturb', s: 'Silent hours, e.g. 11 PM – 8 AM' },
    { id: 'vib', ic: '📳', t: 'Vibration', s: 'Alarm and tap vibration' },
    { id: 'anim', ic: '✨', t: 'Animation effects', s: 'Off / subtle / smooth' },
    { id: 'push', ic: '🔔', t: 'Push me when', s: 'Assigned, mention, escalation' },
    { id: 'perm', ic: '🔐', t: 'Phone permissions', s: 'Notifications, background, lock screen' }
  ];
  function classify(el) {
    const id = el.id || '';
    const txt = (el.querySelector('.label, b') || el).textContent || '';
    if (id === 'profile-form' || id === 'my-pass-form' || /photo|avatar/i.test(el.innerHTML.slice(0, 600)) && !/Theme/.test(txt)) return 'profile';
    if (id === 'alarm-rules-form' || /Alarm &(amp;)? Monitor Rules/i.test(txt)) return 'rules';
    if (/Publish|App Update|New version|Update v/i.test(txt) || el.querySelector('#publish-update-form')) return 'update';
    if (/Brand|Logo/i.test(txt)) return 'profile';
    if (/Theme|Font size|Desktop app/i.test(txt)) return 'look';
    if (/Due alarm|Notification shows/i.test(txt)) return 'alarm';
    if (/Vibration/i.test(txt)) return 'vib';
    if (/Animation/i.test(txt)) return 'anim';
    if (/Push me when/i.test(txt)) return 'push';
    if (/Phone permissions/i.test(txt)) return 'perm';
    return 'profile';
  }
  function hm(v) { const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function dndCard() {
    const p = (window.ambikaPlus && ambikaPlus.prefsOf) ? ambikaPlus.prefsOf(me()) : (me().prefs || {});
    const on = !!p.dndOn, from = p.dndFrom || '23:00', to = p.dndTo || '08:00';
    return `<div class="card stack-sm">
      <div class="label" style="margin:0;">🌙 Do Not Disturb (this user)</div>
      <div class="set-row"><span>Silent hours<div class="hint">No alarm sound, vibration or full-screen alarm in this time. Alarms that are still open ring when it ends.</div></span><label class="sw"><input type="checkbox" data-pref="dndOn" ${on ? 'checked' : ''}/><span></span></label></div>
      <div class="grid-2" style="gap:8px;">
        <div><label class="label">From</label><input type="time" class="input" data-pref-select="dndFrom" value="${E(from)}" ${on ? '' : 'disabled'}/></div>
        <div><label class="label">To</label><input type="time" class="input" data-pref-select="dndTo" value="${E(to)}" ${on ? '' : 'disabled'}/></div>
      </div>
      <div class="hint">${on ? `Now: <b>${window.taskooInDnd && taskooInDnd() ? '🌙 silent' : '🔔 normal'}</b> · ${E(from)} → ${E(to)} every day (IST)` : 'Off — alarms ring any time.'}</div>
    </div>`;
  }
  function layoutCard() {
    const lp = window.ambikaList && ambikaList.listPrefs ? ambikaList.listPrefs() : null;
    const view = (lp && lp.view) || ((me().prefs || {}).listView) || 'compact';
    return `<div class="card stack-sm"><div class="label" style="margin:0;">📐 Task list layout</div>
      <div class="font-seg" style="width:100%;">${[['cards', '▦ Cards'], ['compact', '▤ Compact'], ['list', '☰ List']].map(([k, l]) => `<button data-action="lv-set" data-key="listView" data-val="${k}" class="${view === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
  }
  function themeToSelect(card) {
    const grid = card.querySelector('.theme-grid'); if (!grid) return;
    const btns = [...grid.querySelectorAll('[data-action="set-theme"]')];
    const cur = btns.find(b => b.classList.contains('on'));
    const dis = btns.length && btns.every(b => b.disabled);
    grid.style.display = 'none';
    grid.insertAdjacentHTML('beforebegin', `<select class="select" data-v94-theme ${dis ? 'disabled' : ''}>${btns.map(b => `<option value="${E(b.dataset.val)}" ${b === cur ? 'selected' : ''}>${E((b.textContent || b.dataset.val).replace(/\s+/g, ' ').replace(/^[✓✔]\s*/, '').trim())}</option>`).join('')}</select>`);
  }
  document.addEventListener('change', e => {
    const s = e.target; if (!s.matches || !s.matches('[data-v94-theme]')) return;
    const b = document.querySelector(`.theme-grid [data-action="set-theme"][data-val="${CSS.escape(s.value)}"]`);
    if (b) { b.disabled = false; b.click(); }
  }, true);
  const crumb = (back, title) => `<div class="card row" style="gap:8px;padding:8px 10px;"><button type="button" class="btn btn-ghost" data-action="ms-go" data-val="${back}" style="padding:4px 10px;font-size:12px;">‹ Back</button><b style="font-size:14px;">${title}</b></div>`;
  const menu = list => `<div class="ms-menu">${list.map(x => `<button type="button" class="ms-item" data-action="ms-go" data-val="${x.id}"><span class="ms-ic">${x.ic}</span><span><b>${E(x.t)}</b><small>${E(x.s)}</small></span><span class="ms-go">›</span></button>`).join('')}</div>`;
  function appUpdateHtml() {
    const prev = state.screen; state.screen = 'app-update';
    try { return window.renderActiveScreen(); } catch (e) { return ''; } finally { state.screen = prev; }
  }
  const _extra = window.renderSettingsExtra;
  window.renderSettingsExtra = function (tab) {
    const html = _extra.apply(this, arguments);
    if (tab && tab !== 'my') return html;
    const sec = state.mySec || '';
    const u = me();
    if (!sec) {
      const top = SECTIONS.filter(x => !x.full || isFull(u));
      return `<div class="card row" style="gap:11px;">${avatar(u, 46)}<div><b style="font-size:15px;">${E(u.fullName)}</b><div class="hint">@${E(u.username)} · ${E(roleOf(u))}</div></div></div>${menu(top)}`;
    }
    if (sec === 'mobile') return crumb('', '📱 Mobile settings') + menu(MOBILE);
    const tpl = document.createElement('template'); tpl.innerHTML = html;
    const groups = {};
    [...tpl.content.children].forEach(el => { const k = classify(el); (groups[k] = groups[k] || []).push(el); });
    const out = els => els.map(el => el.outerHTML).join('');
    const info = SECTIONS.concat(MOBILE).find(x => x.id === sec) || { ic: '', t: sec };
    const back = MOBILE.some(x => x.id === sec) ? 'mobile' : '';
    let body = '';
    if (sec === 'update') {
      const au = appUpdateHtml();
      body = au ? au.replace(/^\s*<div class="stack">|<\/div>\s*$/g, '') : out(groups.update || []);
    } else if (sec === 'rules') {
      body = out(groups.rules || []) + '<button type="button" class="btn btn-ghost" data-action="go-screen" data-screen="monitor" style="width:100%;">📡 Open Live Monitor</button>';
    } else if (sec === 'look') {
      const wrap = document.createElement('div'); (groups.look || []).forEach(el => wrap.appendChild(el.cloneNode(true)));
      const tc = [...wrap.children].find(c => c.querySelector('.theme-grid')); if (tc) themeToSelect(tc);
      body = layoutCard() + wrap.innerHTML;
    } else if (sec === 'dnd') {
      body = dndCard();
    } else {
      body = out(groups[sec] || []) || '<div class="card hint">Nothing here.</div>';
    }
    return crumb(back, info.ic + ' ' + E(info.t)) + body;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="ms-go"]'); if (!b) return;
    stopEv(e); state.mySec = b.dataset.val || ''; render(); try { window.scrollTo(0, 0); const m = document.querySelector('.main-content, main'); if (m) m.scrollTop = 0; } catch (x) {}
  }, true);
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-pref="dndOn"]')) setTimeout(() => render(), 30); });
  // leaving My Settings resets it to the menu
  let lastScreen = state.screen;

  /* v9.4.1: new task → Due date defaults to today + 2 days (user can change it) */
  let dueFormSeen = false;
  function defaultDue() {
    if (state.screen !== 'add-task') { dueFormSeen = false; return; }
    const f = document.getElementById('add-task-page-form'); if (!f) return;
    const d = f.querySelector('input[name="TIMELINE"]'); if (!d || d.disabled) return;
    if (dueFormSeen) return; dueFormSeen = true;
    if (!d.value || d.value === istYmd(Date.now())) { d.value = istYmd(Date.now() + 2 * 86400000); d.dispatchEvent(new Event('input', { bubbles: true })); d.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  /* ---------- render hooks ---------- */
  const _active = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'people' && me()) return renderPeople();
    return _active.apply(this, arguments);
  };
  const _title = window.getScreenTitle;
  window.getScreenTitle = function () { return state.screen === 'people' ? 'People' : _title.apply(this, arguments); };
  const _render = window.render;
  window.render = function () {
    if (state.screen !== lastScreen) { if (lastScreen === 'my-settings') state.mySec = ''; if (lastScreen === 'tasks') { state.selMode = false; state.selIds = []; } lastScreen = state.screen; }
    const r = _render.apply(this, arguments);
    try { decorateList(); decorateUserPage(); defaultDue(); } catch (e) {}
    return r;
  };
})();
