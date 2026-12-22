/* TASKOO v9.6.0 — ext-sec.js
   Security: device approval (checked by the Apps Script server with an Admin PIN), a secret per device,
   Drive sharing setting for new uploads, and a notice when this device is waiting for approval / blocked. */
(function () {
  'use strict';
  const E = escapeHtml;
  const S = () => appData.settings;
  const stopEv = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  const canAdmin = () => { try { return window.isFullAccess && state.currentUserId && isFullAccess(); } catch (e) { return false; } };

  /* ---- secret of this device (never in the Device code, backups or the Sheet) ---- */
  const DK = 'taskoo_devkey';
  function devKey() {
    let k = ''; try { k = localStorage.getItem(DK) || ''; } catch (e) {}
    if (k.length < 32) {
      const a = new Uint8Array(24); crypto.getRandomValues(a);
      k = Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
      try { localStorage.setItem(DK, k); } catch (e) {}
    }
    return k;
  }
  window.taskooDevKey = devKey;

  /* ---- what the server said about this device ---- */
  let gate = '', devState = null, list = null, listErr = '', lastToast = 0, busy = false;
  const GATE_TXT = {
    DEVICE_PENDING: '⏳ This device is waiting for Admin approval. Data will sync after the Admin approves it.',
    DEVICE_BLOCKED: '⛔ This device was blocked by the Admin. Data does not sync.',
    DEVICE_KEY_CHANGED: '🔑 This device was set up again. Ask the Admin to press "Reset" for it, then approve it.',
    DEVICE_UNKNOWN: '⚠ Please update the TASKOO app on this device.'
  };
  window.taskooDeviceGate = function (err, device) {
    if (device) devState = device;
    const was = gate; gate = /^DEVICE_[A-Z_]+/.test(err || '') ? err.match(/^DEVICE_[A-Z_]+/)[0] : '';
    if (gate && Date.now() - lastToast > 5 * 60000) { lastToast = Date.now(); showToast(GATE_TXT[gate] || err, 'error'); }
    if (was !== gate && state.screen === 'app-settings') render();
  };

  const ago = ms => { if (!ms) return '—'; const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const badge = s => s === 'approved' ? '<span class="badge badge-emerald">Approved</span>' : s === 'blocked' ? '<span class="badge" style="background:rgba(239,68,68,.15);color:#ef4444;">Blocked</span>' : '<span class="badge" style="background:rgba(245,158,11,.15);color:#f59e0b;">Waiting</span>';

  function refresh() {
    if (busy || !window.isSyncConfigured || !isSyncConfigured()) return Promise.resolve();
    busy = true; listErr = '';
    return window.callScript({ action: 'devlist' })
      .then(j => { list = j; })
      .catch(err => { listErr = /Unknown action/i.test(err.message) ? 'Update Code.gs in Apps Script to v9.6.0 (Deploy → Manage deployments → New version) to use device approval.' : err.message; })
      .finally(() => { busy = false; if (state.screen === 'app-settings') render(); });
  }

  /* ---- Admin PIN prompt ---- */
  let pinCache = { pin: '', at: 0 }, pending = null;
  function askPin(title, mode, cb) { // mode: 'pin' | 'new' (set the first PIN) | 'change'
    if (mode === 'pin' && pinCache.pin && Date.now() - pinCache.at < 10 * 60000) return cb(pinCache.pin);
    pending = { cb, mode };
    openModal(title, `<form id="sec-pin-form" class="stack">
        ${mode !== 'new' ? '<div><label class="label">Admin PIN</label><input name="pin" type="password" class="input" required autocomplete="off"/></div>' : ''}
        ${mode !== 'pin' ? `<div class="hint">The Admin PIN is checked on the Google server. Keep it private: whoever knows it can approve devices. 6–32 characters.</div>
          <div class="grid-2"><input name="newPin" type="password" class="input" placeholder="New Admin PIN" minlength="6" maxlength="32" required autocomplete="new-password"/>
          <input name="confirm" type="password" class="input" placeholder="Confirm PIN" minlength="6" maxlength="32" required autocomplete="new-password"/></div>` : ''}
        <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">OK</button></div>
      </form>`);
  }
  document.addEventListener('submit', e => {
    if (!e.target || e.target.id !== 'sec-pin-form' || !pending) return;
    stopEv(e);
    const fd = new FormData(e.target); const pin = String(fd.get('pin') || ''), np = String(fd.get('newPin') || ''), cf = String(fd.get('confirm') || '');
    if (pending.mode !== 'pin') { if (!/^\S{6,32}$/.test(np)) return showToast('Admin PIN: 6 to 32 characters, no spaces.', 'error'); if (np !== cf) return showToast('PINs do not match.', 'error'); }
    const p = pending; pending = null; closeModal(); p.cb(pin, np);
  }, true);

  function admin(op, extra, okMsg) {
    const run = (pin, newPin) => window.callScript(Object.assign({ action: 'devadmin', op, pin, newPin }, extra || {}))
      .then(j => { if (pin) pinCache = { pin, at: Date.now() }; if (newPin) pinCache = { pin: newPin, at: Date.now() }; list = j; addLog('SETTINGS', `Device approval: ${op}${extra && extra.id ? ' ' + extra.id : ''}`); showToast(okMsg || 'Done ✓', 'success'); render(); window.syncNow && setTimeout(() => window.syncNow(), 500); })
      .catch(err => { if (/PIN/i.test(err.message)) pinCache = { pin: '', at: 0 }; showToast(err.message, 'error'); });
    if (op === 'lockon' && list && !list.pin) return askPin('🔒 Turn on device approval · set Admin PIN', 'new', run);
    if (op === 'setpin') return askPin('🔑 Change Admin PIN', 'change', run);
    askPin('🔒 Admin PIN', 'pin', pin => run(pin));
  }

  /* ---- Settings › Google Sheet card ---- */
  window.taskooSecCard = function (can) {
    if (!canAdmin()) return gate ? `<div class="card" style="border-color:#f59e0b;">${E(GATE_TXT[gate] || gate)}</div>` : '';
    if (list === null && !busy && !listErr && window.isSyncConfigured && isSyncConfigured()) setTimeout(refresh, 0);
    const me = (window.deviceIdentity && deviceIdentity().id) || '';
    const on = list && list.lock;
    const dis = can ? '' : 'disabled';
    const rows = (list && list.devices || []).map(d => `<tr>
        <td style="min-width:0;"><b>${E(d.name || d.id)}</b>${d.id === me ? ' <span class="badge badge-gray">this device</span>' : ''}<div class="hint mono" style="font-size:10px;">${E(d.id)}${d.hasKey ? '' : ' · old app'}</div></td>
        <td class="hint">${E(d.by || '—')}<div style="font-size:10px;">${E(ago(d.last))}</div></td>
        <td>${badge(d.status)}</td>
        <td style="white-space:nowrap;text-align:right;">
          ${d.status !== 'approved' ? `<button class="btn btn-primary" style="padding:3px 8px;font-size:10.5px;" data-sec-op="approve" data-id="${E(d.id)}" ${dis}>✓ Approve</button>` : ''}
          ${d.status !== 'blocked' && d.id !== me ? `<button class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;color:#ef4444;" data-sec-op="block" data-id="${E(d.id)}" ${dis}>⛔ Block</button>` : ''}
          <button class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;" data-sec-op="reset" data-id="${E(d.id)}" title="Forget this device's secret: it must be approved again" ${dis}>↺</button>
          ${d.id !== me ? `<button class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;" data-sec-op="remove" data-id="${E(d.id)}" title="Remove from the list" ${dis}>🗑</button>` : ''}
        </td></tr>`).join('');
    return `<div class="card stack-sm" data-sec-card>
      <div class="row-between"><div><b>🔒 Device approval</b> ${list ? (on ? '<span class="badge badge-emerald">ON</span>' : '<span class="badge badge-gray">OFF</span>') : ''}
        <div class="hint">When ON, a new phone or PC (even with the Device code) cannot read or change data until you approve it here. A lost phone can be blocked. Checked on the Google server with your Admin PIN.</div></div>
        <button class="btn btn-ghost" style="padding:4px 10px;font-size:11px;" data-sec-op="refresh">${busy ? '…' : '↻'}</button></div>
      ${gate ? `<div class="hint" style="color:#f59e0b;font-weight:700;">${E(GATE_TXT[gate] || gate)}</div>` : ''}
      ${listErr ? `<div class="hint" style="color:#ef4444;">⚠ ${E(listErr)}</div>` : ''}
      ${list ? `<div class="row" style="gap:6px;flex-wrap:wrap;">
          ${on ? `<button class="btn btn-ghost" data-sec-op="lockoff" ${dis}>Turn OFF</button>` : `<button class="btn btn-primary" data-sec-op="lockon" ${dis}>🔒 Turn ON</button>`}
          ${list.pin ? `<button class="btn btn-ghost" data-sec-op="setpin" ${dis}>🔑 Change Admin PIN</button>` : ''}
        </div>
        ${on ? '' : '<div class="hint">Turning ON keeps every device used in the last 30 days approved; older ones must be approved again.</div>'}
        <table class="tbl" style="font-size:11.5px;">${rows || '<tr><td class="hint">No devices yet.</td></tr>'}</table>` : (busy ? '<div class="hint">Loading devices…</div>' : '')}
      <div class="set-row"><span>📎 New uploaded files on Google Drive</span><select class="select" data-sec-share style="width:auto;padding:4px 8px;" ${dis}>
        <option value="link" ${S().driveShare !== 'private' ? 'selected' : ''}>Anyone with the link can view</option>
        <option value="private" ${S().driveShare === 'private' ? 'selected' : ''}>Private (only via TASKOO / Drive owner)</option></select></div>
      <div class="hint">Private is safer, but a Drive link sent on WhatsApp will not open for people outside your Google account. Files already uploaded keep their sharing.</div>
    </div>
    ${speedCard(can)}`;
  };
  /* ---- ⚡ Speed: archive old closed tasks (kept in the Google Sheet) ---- */
  function speedCard(can) {
    const dis = can ? '' : 'disabled'; const A = window.taskooArchive; const st = window.taskooStorageInfo ? taskooStorageInfo() : {};
    const days = Number(S().archiveDays || 0);
    return `<div class="card stack-sm">
      <b>⚡ Speed · archive old tasks</b>
      <div class="hint">Completed / cancelled tasks older than the days below (with their history and files list) are kept only in the Google Sheet, not on every phone. The app stays fast with many years of tasks. A task that someone reopens comes back by itself. Notifications and alerts older than 60 days are archived too.</div>
      <div class="set-row"><span>Archive closed tasks older than</span><select class="select" data-sec-arch style="width:auto;padding:4px 8px;" ${dis}>
        ${[[0, 'Off (keep all)'], [30, '30 days'], [60, '60 days'], [90, '90 days'], [180, '180 days'], [365, '1 year']].map(([d, l]) => `<option value="${d}" ${days === d ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="row" style="gap:6px;flex-wrap:wrap;">
        <button class="btn btn-ghost" data-sec-op="archnow" ${days && can ? '' : 'disabled'}>🗄 Archive now</button>
        <button class="btn btn-ghost" data-sec-op="archback" ${A && A.count() ? '' : 'disabled'}>↩ Bring back archived (${A ? A.count() : 0})</button>
      </div>
      <div class="hint">On this device: ${appData.tasks.length} tasks · storage: ${st.coldMode ? 'IndexedDB (no size limit) + ' + (st.hotKB || 0) + ' KB' : (st.hotKB || 0) + ' KB (moves to IndexedDB by itself when large)'}</div>
      <button class="btn btn-ghost" data-sec-op="speedtest" style="align-self:flex-start;">⏱ Speed test on this device</button>
      ${speedResult ? `<div class="card" style="font-size:11.5px;line-height:1.6;" data-speed-result>${speedResult}</div>` : ''}
    </div>`;
  }
  /* ---- ⏱ speed test: fake tasks in memory only (nothing is saved or synced), then everything is put back ---- */
  let speedResult = '';
  async function speedTest() {
    const real = appData.tasks, realScreen = state.screen, saveFn = window.saveData, persistFn = window.safePersistAppData;
    const rows = []; const ms = t0 => Math.round(performance.now() - t0);
    window.saveData = () => {}; window.safePersistAppData = () => true; window.__speedTest = true;
    try {
      let t0 = performance.now(); pbkdf2Hex('Speed-test-1', new Uint8Array(16), 100000); rows.push(['Password check (PBKDF2)', ms(t0) + ' ms']);
      const base = real.length ? real : [{ TASK_ID: 'S', TASK_: 'LPT-1', TASK: 'Sample task', STATUS: 'Pending', PRIORITY: 'Medium', GROUP: 'ALL', TIMELINE: istYmd(Date.now()), createdAt: Date.now() }];
      for (const n of [1000, 5000, 20000]) {
        appData.tasks = Array.from({ length: n }, (_, i) => Object.assign({}, base[i % base.length], { TASK_ID: 'SPEED' + i, TASK_: 'LPT-' + (900000 + i), recurrenceId: '' }));
        state.screen = 'tasks'; t0 = performance.now(); render(); const list = ms(t0);
        state.screen = 'myday'; t0 = performance.now(); render(); const day = ms(t0);
        t0 = performance.now(); const json = JSON.stringify(appData); const ser = ms(t0);
        rows.push([n.toLocaleString('en-IN') + ' tasks', `list ${list} ms · My Day ${day} ms · save ${ser} ms · ${(json.length / 1048576).toFixed(1)} MB`]);
      }
    } catch (e) { rows.push(['Error', e.message]); }
    appData.tasks = real; state.screen = realScreen; window.saveData = saveFn; window.safePersistAppData = persistFn; window.__speedTest = false;
    try { // IndexedDB available + speed (5 MB)
      const big = { a: 'x'.repeat(5 * 1048576) }; let t0 = performance.now();
      await window.taskooKV.putMany({ __speedtest: big }); const w = ms(t0); t0 = performance.now(); await window.taskooKV.get('__speedtest'); const r = ms(t0);
      await window.taskooKV.putMany({ __speedtest: null }); rows.push(['IndexedDB (5 MB)', `✓ works · write ${w} ms · read ${r} ms`]);
    } catch (e) { rows.push(['IndexedDB', '✗ not available here: ' + (e && e.message || e) + ' (data stays in normal storage, up to ~5 MB)']); }
    let ls = 0; try { for (const k of Object.keys(localStorage)) ls += (localStorage.getItem(k) || '').length; } catch (e) {}
    rows.push(['Normal storage used', Math.round(ls / 1024) + ' KB']);
    speedResult = `<b>⏱ Speed test · ${E(navigator.userAgent.match(/\(([^)]+)\)/) ? navigator.userAgent.match(/\(([^)]+)\)/)[1].slice(0, 60) : 'this device')}</b><br>` + rows.map(r => `${E(r[0])}: <b>${E(r[1])}</b>`).join('<br>') + '<div class="hint">Under ~300 ms feels instant. Nothing was saved or synced.</div>';
    render(); setTimeout(() => { const el = document.querySelector('[data-speed-result]'); if (el) el.scrollIntoView({ block: 'center' }); }, 50);
  }

  /* ---- 🔐 v9.6.6: dynamic master password (Users > Password) ----
     Admin / Developer makes a random code that signs in without the user's own password, until it expires.
     Only a salted PBKDF2 hash is saved and synced; the code itself is shown once and kept in memory only.
     scope 'user': one user, works once.  scope 'all': any User / HOD / Main Group account (never Admin / Developer). */
  const MC_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 characters, so % 32 below is unbiased; no I, O, 0, 1
  const MC_MINS = [[10, '10 minutes'], [60, '1 hour'], [480, '8 hours'], [1440, '24 hours']];
  let mcShown = null; // { key, code } of the code just made on this device
  const OTP_LEN = 6, OTP_MIN = 10;
  const mcNorm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const mcLive = m => !!(m && m.hash && Number(m.exp) > Date.now() && Number(m.at) < Date.now() + 10 * 60000);
  const isTop = u => u.role === 'Admin' || u.role === 'Developer';
  const mcCan = u => { const m = canAdmin() && appData.users.find(x => x.id === state.currentUserId); return !!m && !!u && u.id !== m.id && (u.role !== 'Developer' || m.role === 'Developer'); };
  /** null, or 'user' / 'all': which live master password `code` is for user u */
  function mcCheck(u, code) {
    const c = mcNorm(code); if (!u || u.disabled || (c.length !== 10 && c.length !== OTP_LEN)) return null;
    if (mcLive(u.masterCode) && c.length === (u.masterCode.otp ? OTP_LEN : 10) && verifyPassword({ passHash: u.masterCode.hash }, c)) return 'user';
    if (c.length === 10 && !isTop(u) && mcLive(S().masterCode) && verifyPassword({ passHash: S().masterCode.hash }, c)) return 'all';
    return null;
  }
  /** after a sign-in with it: a one-user code is used up; the maker gets a notice */
  function mcUsed(u, kind) {
    const m = kind === 'user' ? u.masterCode : S().masterCode; const by = m && m.by; const nm = m && m.otp ? 'OTP' : 'Master password';
    if (kind === 'user') { u.masterCode = null; u.updatedAt = Date.now(); }
    addLog('LOGIN', `${nm} used to sign in as ${u.fullName}`);
    if (by && typeof notifyUser === 'function') notifyUser(by, `🔐 ${nm} used`, `Sign-in as ${u.fullName} (@${u.username})`);
    saveData();
  }
  function mcCard(u) {
    if (!mcCan(u)) return '';
    const mine = u.masterCode, all = S().masterCode; const show = mcShown && (mcShown.key === u.id || mcShown.key === 'ALL') ? mcShown : null;
    const line = (m, key, label) => mcLive(m) ? `<div class="row-between" style="font-size:12px;"><span>✓ ${label}: active till <b>${E(fmtISTShort(m.exp))}</b> · by ${E(m.by || '')}</span><button type="button" class="btn btn-danger" style="padding:4px 9px;font-size:11px;" data-sec-op="mcstop" data-id="${E(key)}">Stop</button></div>` : '';
    const mob = otpMobile(u); const otpOn = mcLive(mine) && mine.otp;
    return `<div class="card stack-sm">
      <div class="label" style="margin:0;">📲 OTP on WhatsApp (forgot password)</div>
      <div class="hint">Makes a one-time password and opens WhatsApp to ${mob ? `<b>${E(mob)}</b>` : 'a contact you choose (no mobile number is saved for this user)'}. Press Send there. ${E(u.fullName)} types it in Login › Reset password, is signed in and can set a new password.</div>
      ${otpOn ? `<div class="row-between" style="font-size:12px;"><span>✓ OTP active till <b>${E(fmtISTShort(mine.exp))}</b></span><button type="button" class="btn btn-danger" style="padding:4px 9px;font-size:11px;" data-sec-op="mcstop" data-id="${E(u.id)}">Stop</button></div>` : ''}
      <button type="button" class="btn btn-emerald" data-sec-op="otpsend" data-id="${E(u.id)}">📲 ${otpOn ? 'Send a new OTP' : 'Send OTP'} on WhatsApp</button></div>
    <div class="card stack-sm" data-mc-card="${E(u.id)}">
      <div class="label" style="margin:0;">🔐 Master password (dynamic)</div>
      <div class="hint">Makes a new random password for signing in without the user's own password. It stops by itself after the time below.</div>
      ${line(mine && mine.otp ? null : mine, u.id, 'For ' + E(u.fullName))}${line(all, 'ALL', 'For all users')}
      ${show ? `<div style="text-align:center;font-size:22px;font-weight:800;letter-spacing:2px;padding:10px;border-radius:10px;background:var(--bg-input);user-select:all;" class="mono" data-mc-code>${E(show.code)}</div>
        <div class="hint" style="font-weight:700;">Shown only now, on this device. Share it privately. Other devices accept it after they sync.</div>
        <div class="row" style="gap:6px;"><button type="button" class="btn btn-ghost" data-sec-op="mccopy">📋 Copy</button><button type="button" class="btn btn-ghost" data-sec-op="mchide">Hide</button></div>` : ''}
      <div class="grid-2">
        <div><label class="label">Works for</label><select class="select" data-mc-scope><option value="user">Only ${E(u.fullName)} · one sign-in</option>${isTop(u) ? '' : '<option value="all">All users (not Admin / Developer)</option>'}</select></div>
        <div><label class="label">Valid for</label><select class="select" data-mc-mins>${MC_MINS.map(([m, l]) => `<option value="${m}">${l}</option>`).join('')}</select></div></div>
      <button type="button" class="btn btn-primary" data-sec-op="mcnew" data-id="${E(u.id)}">🔐 Make master password</button></div>`;
  }
  function mcNew(b) {
    const u = appData.users.find(x => x.id === b.dataset.id); if (!mcCan(u)) return;
    const card = b.closest('[data-mc-card]'); const all = card.querySelector('[data-mc-scope]').value === 'all' && !isTop(u);
    const mins = MC_MINS.some(([m]) => m === Number(card.querySelector('[data-mc-mins]').value)) ? Number(card.querySelector('[data-mc-mins]').value) : 10;
    const a = new Uint8Array(10); crypto.getRandomValues(a); const c = Array.from(a, x => MC_CHARS[x % 32]).join('');
    const by = appData.users.find(x => x.id === state.currentUserId).fullName; const now = Date.now();
    const rec = { hash: makePassHash(c), at: now, exp: now + mins * 60000, by };
    if (all) S().masterCode = rec; else { u.masterCode = rec; u.updatedAt = now; }
    mcShown = { key: all ? 'ALL' : u.id, code: c.slice(0, 5) + '-' + c.slice(5) };
    addLog('SETTINGS', `Master password made for ${all ? 'all users' : u.fullName} (valid ${mins} min)`); saveData(); render();
  }
  function otpMobile(u) { const d = (appData.devices || []).find(x => x.userId === u.id && x.mobile); return String(u.mobile || (d && d.mobile) || '').trim(); }
  /** v9.7.0: the OTP is made on the Admin's device and goes to the user's own number, so only that person gets it */
  function otpSend(uid) {
    const u = appData.users.find(x => x.id === uid); if (!mcCan(u)) return;
    const a = new Uint8Array(OTP_LEN); crypto.getRandomValues(a); const c = Array.from(a, x => MC_CHARS[x % 32]).join('');
    const now = Date.now(); const exp = now + OTP_MIN * 60000;
    u.masterCode = { hash: makePassHash(c), at: now, exp, by: appData.users.find(x => x.id === state.currentUserId).fullName, otp: true }; u.updatedAt = now;
    if (mcShown && mcShown.key === u.id) mcShown = null;
    addLog('SETTINGS', `OTP made for ${u.fullName} (valid ${OTP_MIN} min)`); saveData();
    if (window.isSyncConfigured && isSyncConfigured() && window.syncNow) window.syncNow({ onlyTables: ['Users'] });
    let num = otpMobile(u).replace(/[^0-9]/g, ''); if (num.length === 11 && num[0] === '0') num = num.slice(1); if (num.length === 10) num = '91' + num; if (num.length < 11) num = '';
    const text = ['*TASKOO OTP: ' + c + '*', '', 'Name: ' + u.fullName, 'Username: ' + u.username, 'Valid till: ' + fmtIST(exp) + ' IST (' + OTP_MIN + ' minutes, one time)', '', 'TASKOO login page > Reset password > type this OTP, then set your new password.', 'Do not share this OTP with anyone.'].join(String.fromCharCode(10));
    const l = document.createElement('a'); l.href = window.taskooWaHref(num, text); l.target = '_blank'; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove();
    render(); showToast(num ? `WhatsApp opened for ${u.fullName}. Press Send there.` : 'WhatsApp opened. Choose the person and press Send.', 'success');
  }
  function mcStop(key) {
    const u = key === 'ALL' ? null : appData.users.find(x => x.id === key);
    if (key === 'ALL') S().masterCode = null; else { if (!mcCan(u)) return; u.masterCode = null; u.updatedAt = Date.now(); }
    if (mcShown && mcShown.key === key) mcShown = null;
    addLog('SETTINGS', `Master password stopped for ${u ? u.fullName : 'all users'}`); saveData(); render(); showToast('Master password stopped', 'success');
  }
  window.taskooMaster = { check: mcCheck, used: mcUsed, card: mcCard };

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-sec-op]'); if (!b) return;
    stopEv(e); if (!canAdmin()) return;
    const op = b.dataset.secOp, id = b.dataset.id;
    if (op === 'refresh') return refresh();
    if (op === 'mcnew') return mcNew(b);
    if (op === 'mcstop') return mcStop(id);
    if (op === 'otpsend') return otpSend(id);
    if (op === 'mchide') { mcShown = null; return render(); }
    if (op === 'mccopy') { if (mcShown) navigator.clipboard.writeText(mcShown.code).then(() => showToast('Copied ✓', 'success'), () => showToast('Copy failed. Select the password and copy it.', 'error')); return; }
    if (op === 'speedtest') { showToast('Running speed test…', 'info'); setTimeout(speedTest, 50); return; }
    if (op === 'archnow') { const n = window.taskooArchive.run(true); showToast(n ? `Archived ${n} task${n > 1 ? 's' : ''} ✓ (kept in the Google Sheet)` : 'Nothing to archive (only closed tasks already saved in the Sheet).', n ? 'success' : 'info'); render(); return; }
    if (op === 'archback') { showToast('Bringing back archived tasks…', 'info'); window.taskooArchive.restore().then(() => render()); return; }
    const ask = { remove: 'Remove this device from the list? If it is used again it shows up again (waiting for approval).', lockoff: 'Turn device approval OFF? Every device with the Device code can then use the data.' }[op];
    if (ask && !b.dataset.ok) {
      return openModal('Please confirm', `<div class="stack"><div>${E(ask)}</div><div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="button" class="btn btn-primary" data-sec-op="${E(op)}" ${id ? `data-id="${E(id)}"` : ''} data-ok="1">Yes</button></div></div>`);
    }
    if (b.dataset.ok) closeModal();
    const msg = { approve: 'Device approved ✓', block: 'Device blocked ⛔', reset: 'Device reset: it must be approved again', remove: 'Device removed', lockon: 'Device approval is ON 🔒', lockoff: 'Device approval is OFF', setpin: 'Admin PIN changed ✓' }[op];
    admin(op, id ? { id } : null, msg);
  }, true);
  document.addEventListener('change', e => {
    const el = e.target; if (!el || !el.matches || !el.matches('[data-sec-arch]') || !canAdmin()) return;
    S().archiveDays = Number(el.value) || 0; addLog('SETTINGS', `Archive closed tasks older than: ${S().archiveDays || 'off'}`); saveData(); render();
  }, true);
  document.addEventListener('change', e => {
    const el = e.target; if (!el || !el.matches || !el.matches('[data-sec-share]')) return;
    if (!canAdmin()) return;
    S().driveShare = el.value === 'private' ? 'private' : 'link';
    addLog('SETTINGS', `Drive sharing for new files: ${S().driveShare}`); saveData(); showToast('Saved ✓', 'success');
  }, true);
})();
