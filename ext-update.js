/* TASKOO v9.0.5 — ext-update.js
   Windows desktop: download the published TASKOO-Setup .exe (Google Drive link), verify SHA-256,
   install silently and restart. The update itself is published by the Developer in App Update. */
(function () {
  'use strict';
  const api = window.electronAPI;
  if (!api || !api.downloadUpdate) return; // only in the desktop app
  const E = escapeHtml;
  let busy = false;
  let lastPct = -1;

  function paint(html) {
    const box = document.getElementById('taskoo-upd-box');
    if (box) box.innerHTML = html;
  }
  function progressHtml(p) {
    const pct = p.total ? Math.floor(p.received * 100 / p.total) : null;
    const mb = n => (n / 1048576).toFixed(1);
    return `<div class="hint">Downloading… ${p.total ? `${mb(p.received)} / ${mb(p.total)} MB` : mb(p.received) + ' MB'}</div>
      <div style="height:9px;border-radius:99px;background:var(--bg-input);overflow:hidden;border:1px solid var(--border);">
        <div style="height:100%;width:${pct === null ? 30 : pct}%;background:#10B981;transition:width .2s;"></div></div>
      <div class="hint" style="text-align:right;">${pct === null ? '' : pct + '%'}</div>`;
  }

  if (api.onUpdateProgress) {
    api.onUpdateProgress(p => {
      const pct = p.total ? Math.floor(p.received * 100 / p.total) : Math.floor(p.received / 1048576);
      if (pct === lastPct) return; lastPct = pct;
      paint(progressHtml(p));
    });
  }

  async function start(up) {
    if (busy) return;
    busy = true; lastPct = -1;
    openModal('⬇ Updating TASKOO to v' + E(up.version), `<div class="stack-sm" id="taskoo-upd-box">${progressHtml({ received: 0, total: 0 })}</div>`);
    try {
      const res = await api.downloadUpdate({ url: up.url, sha256: up.sha256 || '', version: up.version });
      if (!res || !res.ok) throw new Error((res && res.error) || 'Download failed');
      paint(`<div class="card" style="padding:10px;border-color:rgba(16,185,129,.45);background:rgba(16,185,129,.08);">
          <b style="color:#10B981;">✓ v${E(up.version)} downloaded &amp; verified</b>
          <div class="hint" style="margin-top:4px;">TASKOO will close, install the update and open again. Windows will ask for permission (click <b>Yes</b>).</div></div>
        <button type="button" class="btn btn-primary" data-action="desk-run-update" style="width:100%;justify-content:center;padding:10px;background:#10B981;">🚀 Install now &amp; restart</button>
        <button type="button" class="btn btn-ghost" data-action="close-modal" style="width:100%;justify-content:center;">Later (install on next click)</button>`);
      if (typeof addLog === 'function') addLog('SETTINGS', 'Desktop update v' + up.version + ' downloaded on this PC');
    } catch (err) {
      const link = safeUrl(up.url);
      paint(`<div class="card" style="padding:10px;border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.08);">
          <b style="color:var(--red);">⚠ Update could not be downloaded</b>
          <div class="hint" style="margin-top:4px;white-space:pre-line;">${E(err.message || String(err))}</div></div>
        ${link ? `<a href="${E(link)}" target="_blank" rel="noopener" class="btn btn-ghost" style="width:100%;justify-content:center;text-decoration:none;">Open download link in browser</a>` : ''}
        <button type="button" class="btn btn-ghost" data-action="close-modal" style="width:100%;justify-content:center;">Close</button>`);
    } finally {
      busy = false;
    }
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-action="desk-install-update"],[data-action="desk-run-update"]');
    if (!btn) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const up = window.getAvailableUpdate && window.getAvailableUpdate();
    if (btn.dataset.action === 'desk-run-update') {
      api.installUpdate().then(r => { if (r && !r.ok) showToast(r.error || 'Could not start the installer', 'error'); });
      return;
    }
    if (!up || up.platform !== 'windows') { showToast('You are on the latest version (v' + window.APP_VERSION + ') ✓', 'success'); return; }
    start(up);
  }, true);
})();
