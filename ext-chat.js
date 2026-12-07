/* TASKOO Task Management — Chat (task-wise threads + direct messages, WhatsApp style) and user-wise permissions.
 * Loaded after ext-plus.js. Messages live in appData.chat and sync to the "TASKOO - Chat" Sheet file. */
(function () {
  'use strict';
  const E = escapeHtml;
  const S = () => appData.settings;
  const me = () => getCurrentUser();
  const P = window.ambikaPlus;
  const local = window.localState;
  appData.chat = appData.chat || [];

  ICONS.chat = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 10h8M8 14h5M4 20l1.4-4.2A8 8 0 1 1 8.6 19.2L4 20z"/></svg>';
  ICONS.shield = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/></svg>';
  window.registerMenuItem({ id: 'chats', label: 'Chats', icon: 'chat' }, 'notifications');

  const css = document.createElement('style');
  css.textContent = `
  .wa{display:flex;flex-direction:column;gap:8px}
  .wa-search{display:flex;align-items:center;gap:8px;background:var(--bg-input);border:1px solid var(--border);border-radius:22px;padding:7px 12px}
  .wa-search input{flex:1;background:transparent;border:0;outline:0;color:inherit;font-size:13px}
  .wa-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
  .wa-tabs button{flex-shrink:0;padding:5px 12px;border-radius:999px;border:0;background:var(--bg-input);color:var(--text-muted);font-size:12px;font-weight:700;cursor:pointer}
  .wa-tabs button.on{background:rgba(37,211,102,.18);color:#25D366}
  .wa-list{display:flex;flex-direction:column}
  .wa-item{display:flex;align-items:center;gap:11px;padding:9px 4px;border:0;border-bottom:1px solid var(--border-subtle);background:transparent;color:inherit;text-align:left;cursor:pointer;width:100%}
  .wa-av{width:44px;height:44px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;color:#fff}
  .wa-av.sm{width:32px;height:32px;font-size:11px}
  .wa-mid{flex:1;min-width:0}
  .wa-name{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .wa-last{font-size:12px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
  .wa-right{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0}
  .wa-time{font-size:10.5px;color:var(--text-muted)}
  .wa-item.unread .wa-time{color:#25D366;font-weight:700}
  .wa-badge{min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#25D366;color:#fff;font-size:10.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}
  .wa-fab{position:sticky;bottom:6px;align-self:flex-end;width:52px;height:52px;border-radius:16px;border:0;background:#25D366;color:#fff;font-size:22px;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer}
  .screen-scroll.wa-screen{padding:0!important;display:flex;flex-direction:column}
  .wa-thread{display:flex;flex-direction:column;min-height:100%;flex:1;background-color:#0B141A;background-image:radial-gradient(rgba(255,255,255,.035) 1px,transparent 1px);background-size:18px 18px}
  .wa-thread.light{background-color:#EFE7DD;background-image:radial-gradient(rgba(0,0,0,.05) 1px,transparent 1px)}
  .wa-msgs{flex:1;padding:10px 10px 6px;display:flex;flex-direction:column;gap:2px}
  .wa-day{display:flex;justify-content:center;margin:8px 0}
  .wa-day span{background:#182229;color:#8696A0;font-size:11px;padding:4px 10px;border-radius:8px;box-shadow:0 1px 1px rgba(0,0,0,.2)}
  .light .wa-day span{background:#fff;color:#54656F}
  .wa-note{align-self:center;max-width:90%;text-align:center;background:#182229;color:#FFD279;font-size:11px;padding:6px 10px;border-radius:8px;margin:4px 0 8px}
  .light .wa-note{background:#FFF5C4;color:#54656F}
  .wa-row{display:flex;margin-top:6px}
  .wa-row.grp{margin-top:1px}
  .wa-row.me{justify-content:flex-end}
  .wa-b{position:relative;max-width:82%;padding:6px 8px 4px;border-radius:9px;font-size:13.5px;line-height:1.35;color:#E9EDEF;background:#202C33;box-shadow:0 1px 1px rgba(0,0,0,.25);cursor:pointer;word-wrap:break-word;overflow-wrap:anywhere}
  .wa-b.me{background:#005C4B}
  .light .wa-b{background:#fff;color:#111B21}
  .light .wa-b.me{background:#D9FDD3}
  .wa-row:not(.grp) .wa-b.them{border-top-left-radius:2px}
  .wa-row:not(.grp) .wa-b.me{border-top-right-radius:2px}
  .wa-b.del{font-style:italic;opacity:.75}
  .wa-b.flash{outline:2px solid #25D366}
  .wa-from{font-size:12px;font-weight:800;margin-bottom:1px}
  .wa-text{display:inline}
  .wa-text a{color:#53BDEB}
  .wa-at{color:#53BDEB;font-weight:700}
  .light .wa-at,.light .wa-text a{color:#027EB5}
  .wa-meta{float:right;margin:6px 0 -3px 10px;font-size:10px;color:rgba(233,237,239,.6);white-space:nowrap}
  .light .wa-meta{color:#667781}
  .wa-tick{margin-left:3px;letter-spacing:-3px;font-weight:700}
  .wa-tick.read{color:#53BDEB}
  .wa-quote{border-left:4px solid #25D366;background:rgba(0,0,0,.18);border-radius:6px;padding:4px 8px;margin-bottom:4px;font-size:12px;cursor:pointer}
  .light .wa-quote{background:rgba(0,0,0,.05)}
  .wa-quote div{opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px}
  .wa-img{display:block;max-width:230px;max-height:230px;border-radius:7px;margin-bottom:3px;object-fit:cover;cursor:pointer}
  .wa-file{display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.18);border-radius:7px;padding:7px 9px;margin-bottom:3px;min-width:180px}
  .light .wa-file{background:rgba(0,0,0,.05)}
  .wa-file b{font-size:12px;display:block;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wa-compose{position:sticky;bottom:0;padding:6px 6px 8px;display:flex;flex-direction:column;gap:5px;background:linear-gradient(transparent,rgba(0,0,0,.08) 30%)}
  .wa-inbar{display:flex;align-items:flex-end;gap:6px}
  .apk-frame .wa-compose{padding-bottom:16px}
  .wa-hdr-hide{display:none!important}
  .wa-field{flex:1;display:flex;align-items:flex-end;gap:4px;background:#202C33;border-radius:22px;padding:5px 8px}
  .light .wa-field{background:#fff}
  .wa-field textarea{flex:1;resize:none;border:0;outline:0;background:transparent;color:#E9EDEF;font:inherit;font-size:14px;line-height:1.35;max-height:110px;padding:5px 2px}
  .light .wa-field textarea{color:#111B21}
  .wa-ico{border:0;background:transparent;font-size:19px;cursor:pointer;padding:3px 4px;color:#8696A0;line-height:1}
  .wa-send{width:44px;height:44px;border-radius:50%;border:0;background:#00A884;color:#fff;font-size:18px;cursor:pointer;flex-shrink:0}
  .wa-send:disabled{opacity:.5}
  .wa-pill{display:flex;align-items:center;gap:8px;background:#1F2C34;color:#E9EDEF;border-radius:10px;padding:6px 10px;font-size:12px}
  .light .wa-pill{background:#fff;color:#111B21}
  .wa-pill .x{margin-left:auto;cursor:pointer;opacity:.7;border:0;background:none;color:inherit;font-size:14px}
  .wa-mention{display:flex;flex-direction:column;background:#1F2C34;border-radius:10px;overflow:hidden}
  .light .wa-mention{background:#fff}
  .wa-mention:empty{display:none}
  .wa-mention button{display:flex;align-items:center;gap:8px;border:0;background:transparent;color:inherit;padding:7px 10px;cursor:pointer;font-size:13px;text-align:left}
  .wa-emoji{display:flex;flex-wrap:wrap;gap:2px;background:#1F2C34;border-radius:10px;padding:6px}
  .light .wa-emoji{background:#fff}
  .wa-emoji button{border:0;background:transparent;font-size:22px;cursor:pointer;padding:2px 4px}
  .wa-h{display:flex;align-items:center;gap:8px;min-width:0}
  .wa-h .t{font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:230px}
  .wa-h .s{font-size:10.5px;color:var(--text-muted);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:230px}
  .chat-dot{position:absolute;top:-4px;right:-4px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#25D366;color:#fff;font-size:9.5px;font-weight:800;display:flex;align-items:center;justify-content:center}
  .drawer-item .chat-dot{position:static;margin-left:auto}
  .perm-group{border:1px solid var(--border-subtle);border-radius:10px;padding:8px 10px}
  .perm-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px}
  .perm-item{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px}
  .perm-page{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0}
  .perm-user{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-subtle)}
  `;
  document.head.appendChild(css);

  /* =========================================================================
     1. USER-WISE PERMISSIONS
     ========================================================================= */
  const PERM_GROUPS = [
    ['📋 Tasks', [['ADD', 'Add task'], ['EDIT', 'Edit task'], ['DELETE', 'Delete task'], ['PRINT', 'Print'], ['DEADLINE_CHANGE', 'Change deadline'], ['SEND_REMINDER', 'Send reminder'], ['UPLOAD_FILES', 'Upload files']]],
    ['📊 Reports', [['REPORT_VIEW', 'View reports'], ['REPORT_EXPORT', 'Export reports'], ['REPORT_CONFIG', 'Report settings']]],
    ['💬 Chat', [['CHAT_VIEW', 'See chats'], ['CHAT_SEND', 'Send messages'], ['CHAT_DM', 'Direct messages'], ['CHAT_FILES', 'Send files'], ['CHAT_DELETE_ANY', "Delete others' messages"]]]
  ];
  const ALL_PERMS = PERM_GROUPS.flatMap(g => g[1].map(x => x[0]));
  const newDefaults = u => ({
    DEADLINE_CHANGE: !!(u.perms || {}).EDIT, SEND_REMINDER: true, UPLOAD_FILES: true,
    CHAT_VIEW: true, CHAT_SEND: true, CHAT_DM: true, CHAT_FILES: true, CHAT_DELETE_ANY: u.role === 'Admin' || u.role === 'Developer'
  });
  function normalizePerms() {
    let changed = false;
    appData.users.forEach(u => {
      u.perms = u.perms || {};
      const d = newDefaults(u);
      Object.keys(d).forEach(k => { if (u.perms[k] === undefined) { u.perms[k] = d[k]; changed = true; } });
    });
    return changed;
  }
  normalizePerms();
  const can = k => { const u = me(); return !!(u && u.perms && u.perms[k]); };
  window.canDo = can;
  const block = (e, msg) => { e.preventDefault(); e.stopImmediatePropagation(); showToast(msg, 'error'); };

  // guards run before every other handler (window, capture phase)
  window.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-action="send-reminder"]');
    if (el && !can('SEND_REMINDER')) block(e, 'You do not have permission to send reminders.');
  }, true);
  window.addEventListener('change', e => {
    const el = e.target; if (!el || el.type !== 'file') return;
    if (el.id === 'chat-file') { if (!can('CHAT_FILES')) { el.value = ''; block(e, 'You do not have permission to send files in chat.'); } return; }
    if (['task-file-upload', 'add-task-files', 'proof-photo'].includes(el.id) && !can('UPLOAD_FILES')) { el.value = ''; block(e, 'You do not have permission to upload files.'); }
  }, true);
  window.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'deadline-form' && !can('DEADLINE_CHANGE')) { block(e, 'You do not have permission to change deadlines.'); return; }
    if (f.id === 'task-details-form' && !can('DEADLINE_CHANGE') && f.dataset.due0) {
      const d = f.querySelector('[name="TIMELINE"]'), tm = f.querySelector('[name="DUE_TIME"]');
      const now = (d ? d.value : '') + '|' + (d && d.value ? (tm && tm.value ? tm.value : S().defaultDueTime) : '');
      if (f.dataset.due0.split('|')[0] && now !== f.dataset.due0) block(e, 'You do not have permission to change the deadline.');
    }
  }, true);

  function canEditPermsOf(u) { const m = me(); return isFullAccess(m) && (u.role !== 'Developer' || m.role === 'Developer'); }
  function permModalHtml(u) {
    const ed = canEditPermsOf(u); const dis = ed ? '' : 'disabled';
    const pages = P.pages().filter(p => p.id !== 'my-settings');
    const onCount = ALL_PERMS.filter(k => u.perms[k]).length;
    const customPages = Object.keys(u.pageAccess || {}).length;
    const segBtn = (pid, val, cur, lbl) => {
      const on = cur === val;
      const bg = on ? (val === 'allow' ? 'rgba(16,185,129,.22)' : val === 'deny' ? 'rgba(239,68,68,.22)' : 'rgba(59,130,246,.22)') : 'transparent';
      const clr = on ? (val === 'allow' ? '#34D399' : val === 'deny' ? '#F87171' : 'var(--text)') : 'var(--text-muted)';
      return `<button type="button" data-action="upage-set" data-id="${E(u.id)}" data-page="${E(pid)}" data-val="${val}" ${dis} style="border:none;background:${bg};color:${clr};font-size:10.5px;font-weight:${on ? 700 : 500};padding:3px 7px;border-radius:6px;cursor:pointer;">${lbl}</button>`;
    };
    return `<div class="stack-sm" data-perm-modal="${E(u.id)}" style="gap:8px;">
      <div class="row-between" style="padding:2px 0;">
        <div><b style="font-size:13px;">Permissions</b> <span class="hint">${onCount}/${ALL_PERMS.length}</span></div>
        ${ed ? `<span class="row" style="gap:4px;"><button type="button" class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;" data-action="perm-all" data-id="${E(u.id)}" data-val="1">All on</button><button type="button" class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;" data-action="perm-all" data-id="${E(u.id)}" data-val="0">All off</button></span>` : '<span class="hint">🔒 View only</span>'}
      </div>
      ${PERM_GROUPS.map(([g, items], idx) => {
        const cnt = items.filter(([k]) => u.perms[k]).length;
        return `<details ${idx === 0 ? 'open' : ''} style="border:1px solid var(--border-subtle);border-radius:10px;padding:7px 10px;">
          <summary class="row-between" style="cursor:pointer;list-style:none;font-size:12px;font-weight:700;"><span>${g}</span><span class="hint" style="font-weight:600;">${cnt}/${items.length}</span></summary>
          <div class="perm-grid" style="margin-top:8px;">${items.map(([k, l]) => `<label class="perm-item" style="padding:4px 0;"><span style="font-size:12px;">${E(l)}</span><label class="sw"><input type="checkbox" data-uperm="${k}" data-uid="${E(u.id)}" ${u.perms[k] ? 'checked' : ''} ${dis}/><span></span></label></label>`).join('')}</div>
        </details>`;
      }).join('')}
      <details style="border:1px solid var(--border-subtle);border-radius:10px;padding:7px 10px;">
        <summary class="row-between" style="cursor:pointer;list-style:none;font-size:12px;font-weight:700;"><span>📱 Pages</span><span class="hint" style="font-weight:600;">${u.role === 'Developer' ? 'All' : (customPages ? customPages + ' custom' : 'Role default')}</span></summary>
        <div style="margin-top:6px;">
          ${u.role === 'Developer' ? '<div class="hint" style="padding:4px 0;">Developer always sees every page.</div>' : pages.map(p => {
            const v = (u.pageAccess || {})[p.id] || '';
            const roleOk = (() => { const save = u.pageAccess; u.pageAccess = {}; const r = window.canSeePage(p.id, u); u.pageAccess = save; return r; })();
            return `<div class="row-between" style="padding:5px 0;border-bottom:1px solid var(--border-subtle);gap:6px;">
              <span style="font-size:12px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(p.label)}</span>
              <span style="display:inline-flex;gap:2px;background:var(--bg-input);padding:2px;border-radius:8px;flex:none;">${segBtn(p.id, '', v, roleOk ? 'Auto ✓' : 'Auto ✕')}${segBtn(p.id, 'allow', v, 'Show')}${segBtn(p.id, 'deny', v, 'Hide')}</span>
            </div>`;
          }).join('')}
        </div>
      </details>
    </div>`;
  }
  window.permPanelHtml = u => permModalHtml(u);
  function openPermModal(uid) {
    const u = appData.users.find(x => x.id === uid); if (!u) return;
    openModal('🔐 Permissions · ' + u.fullName, permModalHtml(u));
  }
  function refreshPermModal() {
    const el = document.querySelector('#modal-root [data-perm-modal]'); if (!el) return;
    const u = appData.users.find(x => x.id === el.dataset.permModal); if (u) el.outerHTML = permModalHtml(u);
  }
  function permsCard() {
    if (!isFullAccess()) return '';
    return `<div class="card stack-sm">
      <div class="row-between"><div><b>🔐 Permissions (user-wise)</b><div class="hint">Tasks, reports, chat and page access for each user.</div></div></div>
      ${appData.users.map(u => `<div class="perm-user"><div class="wa-av sm" style="background:${colorOf(u.id)}">${E(initials(u.fullName))}</div>
        <div style="flex:1;min-width:0;"><div style="font-weight:700;font-size:12.5px;">${E(u.fullName)} ${u.disabled ? '<span class="badge badge-gray">Disabled</span>' : ''}</div><div class="hint">${E(u.role)} · ${ALL_PERMS.filter(k => u.perms[k]).length}/${ALL_PERMS.length} permissions${Object.keys(u.pageAccess || {}).length ? ' · ' + Object.keys(u.pageAccess).length + ' page override(s)' : ''}</div></div>
        <button class="btn btn-ghost" style="padding:5px 10px;font-size:11px;" data-action="open-perms" data-id="${E(u.id)}">${ICONS.shield} Edit</button></div>`).join('')}
    </div>`;
  }
  const _usersPage = window.renderPageUsers;
  window.renderPageUsers = function () {
    const h = _usersPage();
    const i = h.indexOf('<div class="stack">');
    return i >= 0 ? h.slice(0, i + 19) + permsCard() + h.slice(i + 19) : permsCard() + h;
  };

  /* =========================================================================
     2. CHAT DATA
     ========================================================================= */
  const PALETTE = ['#25D366', '#34B7F1', '#FF8A65', '#BA68C8', '#4DB6AC', '#F06292', '#FFB74D', '#7986CB', '#9CCC65', '#E57373', '#4FC3F7', '#A1887F'];
  function colorOf(s) { let h = 0; String(s || '').split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return PALETTE[h % PALETTE.length]; }
  function initials(n) { return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'; }
  const dmThread = (a, b) => 'D:' + [a, b].sort().join('|');
  const isLight = () => { const t = P.themes.find(x => x.id === state.theme); return !!(t && t.light); };

  function lastSeenOf(u) {
    const ls = Math.max(0, ...(appData.devices || []).filter(d => d.userId === u.id).map(d => Number(d.lastSeen) || 0));
    if (!ls) return u.role;
    if (Date.now() - ls < 3 * 60000) return 'online';
    return 'last seen ' + (istYmd(ls) === istYmd(Date.now()) ? 'today at ' + fmtISTTime(ls) : fmtISTShort(ls));
  }
  function threadInfo(th) {
    const u = me(); if (!u || !th) return null;
    if (th.startsWith('T:')) {
      const t = appData.tasks.find(x => x.TASK_ID === th.slice(2)); if (!t) return null;
      return { kind: 'task', task: t, title: `${t.TASK_} · ${t.TASK || 'Untitled'}`, sub: `${t.STATUS || ''} · 👤 ${t.ASSIGN_TO || '-'} · ${t.GROUP || ''}`, avatar: String(t.TASK_ || 'T').replace(/^[A-Z]+-/, '#'), color: colorOf(t.TASK_) };
    }
    if (th.startsWith('D:')) {
      const ids = th.slice(2).split('|'); if (!ids.includes(u.id)) return null;
      const other = appData.users.find(x => x.id === ids.find(i => i !== u.id)) || { id: '', fullName: 'Unknown user', role: '' };
      return { kind: 'dm', other, title: other.fullName, sub: lastSeenOf(other), avatar: initials(other.fullName), color: colorOf(other.id) };
    }
    return null;
  }
  function chatAllowed() { return can('CHAT_VIEW') && window.canSeePage('chats'); }
  function canSeeThread(th) {
    if (!chatAllowed()) return false;
    const i = threadInfo(th); if (!i) return false;
    return i.kind === 'task' ? canSeeTask(i.task, me()) : true;
  }
  const msgsOf = th => appData.chat.filter(m => m.thread === th).sort((a, b) => a.at - b.at);
  const readMap = u => ((u && u.prefs) || {}).chatRead || {};
  function unreadOf(th, u) {
    u = u || me(); if (!u) return 0;
    const r = readMap(u)[th] || 0;
    return appData.chat.filter(m => m.thread === th && m.from !== u.id && !m.deleted && m.at > r).length;
  }
  function participants(th) {
    const i = threadInfo(th); if (!i) return [];
    if (i.kind === 'dm') return [me(), i.other].filter(x => x && x.id);
    const t = i.task; const set = new Map();
    appData.users.forEach(u => { if (!u.disabled && (assigneeMatches(t, u) || u.fullName === t.CREATE_BY)) set.set(u.id, u); });
    msgsOf(th).forEach(m => { const u = appData.users.find(x => x.id === m.from); if (u) set.set(u.id, u); });
    return [...set.values()];
  }
  function mentionable(th) {
    const i = threadInfo(th); if (!i) return [];
    if (i.kind === 'dm') return [i.other];
    return appData.users.filter(u => !u.disabled && u.id !== me().id && canSeeTask(i.task, u));
  }
  function totalUnread() {
    if (!me() || !chatAllowed()) return 0;
    return [...new Set(appData.chat.map(m => m.thread))].filter(canSeeThread).reduce((n, th) => n + unreadOf(th), 0);
  }
  window.chatUnread = th => (canSeeThread(th) ? unreadOf(th) : 0);
  window.chatCount = th => appData.chat.filter(m => m.thread === th && !m.deleted).length;

  function markRead(th) {
    const u = me(); if (!u) return false;
    const last = msgsOf(th).filter(m => m.from !== u.id).pop(); if (!last) return false;
    const r = readMap(u); if ((r[th] || 0) >= last.at) return false;
    appData.notifications.forEach(n => { if (n.thread === th && n.forUser === u.fullName) n.read = true; });
    P.setPrefs({ chatRead: Object.assign({}, r, { [th]: last.at }) });
    return true;
  }

  function notifyFor(m, i) {
    const targets = new Map();
    if (i.kind === 'dm') targets.set(i.other.id, i.other);
    else participants(m.thread).forEach(u => targets.set(u.id, u));
    appData.users.filter(u => (m.mentions || []).includes(u.fullName)).forEach(u => targets.set(u.id, u));
    targets.delete(m.from);
    targets.forEach(u => {
      if (!u || u.disabled || (i.kind === 'task' && !canSeeTask(i.task, u))) return;
      const mention = (m.mentions || []).includes(u.fullName);
      const title = (mention ? '@ Mention · ' : '💬 ') + (i.kind === 'dm' ? m.fromName : `${i.task.TASK_} · ${m.fromName}`);
      const body = m.text ? m.text.slice(0, 140) : '📎 ' + (m.attName || 'File');
      const at = new Date(m.at).toISOString();
      const n = !mention && appData.notifications.find(x => x.kind === 'chat' && x.thread === m.thread && x.forUser === u.fullName && !x.read);
      if (n) { n.title = title; n.message = body; n.createdAt = at; n.count = (n.count || 1) + 1; }
      else appData.notifications.unshift({ id: 'NT-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind: mention ? 'mention' : 'chat', thread: m.thread, taskId: m.taskId || '', forUser: u.fullName, title, message: body, createdAt: at, read: false });
    });
  }

  function sendMessage(th, text, extra) {
    const i = threadInfo(th); const u = me();
    if (!i || !canSeeThread(th)) return false;
    if (!can('CHAT_SEND')) { showToast('You do not have permission to send messages.', 'error'); return false; }
    if (i.kind === 'dm' && !can('CHAT_DM')) { showToast('You do not have permission for direct messages.', 'error'); return false; }
    text = String(text || '').replace(/\s+$/, '').replace(/^\s+/, '');
    if (!text && !(extra && extra.attId)) return false;
    const mentions = appData.users.filter(x => text.includes('@' + x.fullName)).map(x => x.fullName);
    const reply = state.chatReply && state.chatReply.th === th ? state.chatReply.id : '';
    const m = Object.assign({
      id: 'CM-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), thread: th,
      taskId: i.kind === 'task' ? i.task.TASK_ID : '', taskCode: i.kind === 'task' ? i.task.TASK_ : '',
      from: u.id, fromName: u.fullName, toName: i.kind === 'dm' ? i.other.fullName : '',
      text: text.slice(0, 4000), at: Date.now(), mentions, replyTo: reply
    }, extra || {});
    appData.chat.push(m);
    state.chatReply = null; state.chatStick = true;
    notifyFor(m, i);
    const r = readMap(u);
    u.prefs = Object.assign({}, u.prefs || {}, { chatRead: Object.assign({}, r, { [th]: m.at }) });
    saveData();
    if (isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow(), 400);
    return m;
  }

  /* =========================================================================
     3. CHAT UI
     ========================================================================= */
  const EMOJI = ['😀', '😂', '😊', '😍', '👍', '🙏', '👌', '✅', '❌', '🔥', '🎉', '❤️', '😢', '😡', '🤔', '⏰', '📦', '🚚', '🧵', '💰', '📞', '👀', '💯', '⚠️'];
  function timeLabel(ms) {
    if (!ms) return '';
    const today = istYmd(Date.now()), d = istYmd(ms);
    if (d === today) return fmtISTTime(ms);
    if (d === istYmd(Date.now() - 86400000)) return 'Yesterday';
    return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4);
  }
  function dayLabel(ms) {
    const d = istYmd(ms);
    if (d === istYmd(Date.now())) return 'Today';
    if (d === istYmd(Date.now() - 86400000)) return 'Yesterday';
    return fmtISTDay(ms);
  }
  function preview(m, u) {
    if (!m) return '';
    if (m.deleted) return '🚫 Message deleted';
    const who = m.from === u.id ? 'You: ' : '';
    return who + (m.attId && !m.text ? '📎 ' + (m.attName || 'File') : (m.attId ? '📎 ' : '') + m.text);
  }
  function tickHtml(m, th) {
    const others = participants(th).filter(x => x.id !== me().id);
    const read = others.length && others.every(o => (readMap(o)[th] || 0) >= m.at);
    const someRead = others.some(o => (readMap(o)[th] || 0) >= m.at);
    if (!isSyncConfigured()) return `<span class="wa-tick ${read ? 'read' : ''}">✓${someRead ? '✓' : ''}</span>`;
    if (!local.lastSync || local.lastSync < m.at) return '<span class="wa-tick" title="Waiting to sync">🕓</span>';
    return `<span class="wa-tick ${read ? 'read' : ''}" title="${read ? 'Read' : 'Delivered'}">✓✓</span>`;
  }
  function fmtText(t) {
    let h = E(t);
    h = h.replace(/(https?:\/\/[^\s<]+)/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
    appData.users.forEach(x => { const k = '@' + E(x.fullName); if (h.includes(k)) h = h.split(k).join(`<span class="wa-at">${k}</span>`); });
    return h.replace(/\n/g, '<br>');
  }
  function attHtml(m) {
    const a = appData.attachments.find(x => x.id === m.attId);
    if (!a) return `<div class="wa-file">📎<div><b>${E(m.attName || 'File')}</b><span class="hint">Not available on this device</span></div></div>`;
    const link = window.attachmentLink ? window.attachmentLink(a) : (a.url || '');
    const isImg = /^image\//.test(a.mime || '') || /\.(jpe?g|png|webp|gif)$/i.test(a.title || '');
    const thumb = a.localPreview || (isImg && a.driveFileId ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(a.driveFileId) + '&sz=w400' : '');
    if (thumb) return `<img class="wa-img" src="${E(thumb)}" alt="" referrerpolicy="no-referrer" data-action="preview-file" data-id="${E(a.id)}"/>`;
    return `<div class="wa-file"><span style="font-size:22px;">${/\.pdf$/i.test(a.title) ? '📄' : /\.(xlsx?|csv)$/i.test(a.title) ? '📊' : '📎'}</span><div style="min-width:0;flex:1;"><b>${E(a.title)}</b>
      <span class="hint">${a.pendingUpload ? 'Uploading…' : `<a href="${E(link)}" target="_blank" rel="noopener" data-action="preview-file" data-id="${E(a.id)}">Open</a>`}</span></div></div>`;
  }
  function quoteHtml(id) {
    const r = appData.chat.find(x => x.id === id); if (!r) return '';
    return `<div class="wa-quote" data-action="chat-jump" data-id="${E(r.id)}"><b style="color:${colorOf(r.from)}">${E(r.from === me().id ? 'You' : r.fromName)}</b><div>${E(r.deleted ? 'Message deleted' : (r.text || '📎 ' + (r.attName || 'File')))}</div></div>`;
  }
  function bubble(m, mine, i, grouped, th) {
    const time = E(fmtISTTime(m.at));
    if (m.deleted) return `<div class="wa-row ${mine ? 'me' : ''} ${grouped ? 'grp' : ''}" id="msg-${E(m.id)}"><div class="wa-b ${mine ? 'me' : 'them'} del">🚫 This message was deleted<span class="wa-meta">${time}</span></div></div>`;
    const name = !mine && i.kind === 'task' && !grouped ? `<div class="wa-from" style="color:${colorOf(m.from)}">${E(m.fromName)}</div>` : '';
    return `<div class="wa-row ${mine ? 'me' : ''} ${grouped ? 'grp' : ''}" id="msg-${E(m.id)}"><div class="wa-b ${mine ? 'me' : 'them'}" data-action="chat-msg" data-id="${E(m.id)}">${name}${m.replyTo ? quoteHtml(m.replyTo) : ''}${m.attId ? attHtml(m) : ''}${m.text ? `<div class="wa-text">${fmtText(m.text)}</div>` : ''}<span class="wa-meta">${m.editedAt ? 'edited · ' : ''}${time}${mine ? tickHtml(m, th) : ''}</span></div></div>`;
  }

  function renderThread() {
    const th = state.chatThread; const i = threadInfo(th);
    if (!i || !canSeeThread(th)) return `<div style="padding:14px;"><div class="card hint">This chat is not available for you.</div></div>`;
    const u = me(); const ms = msgsOf(th);
    let lastDay = '';
    const rows = ms.map((m, idx) => {
      const day = istYmd(m.at); let sep = '';
      if (day !== lastDay) { lastDay = day; sep = `<div class="wa-day"><span>${E(dayLabel(m.at))}</span></div>`; }
      const prev = ms[idx - 1];
      const grouped = !sep && prev && prev.from === m.from && m.at - prev.at < 5 * 60000;
      return sep + bubble(m, m.from === u.id, i, grouped, th);
    }).join('');
    const note = i.kind === 'task'
      ? `<div class="wa-note">🔒 Task chat · only people who can see <b>${E(i.task.TASK_)}</b> can read it. <a href="#" data-action="open-task" data-id="${E(i.task.TASK_ID)}" style="color:inherit;text-decoration:underline;">Open task</a></div>`
      : `<div class="wa-note">🔒 Direct chat between you and ${E(i.other.fullName)}.</div>`;
    const canSend = can('CHAT_SEND') && (i.kind === 'task' || can('CHAT_DM'));
    const draft = (state.chatDraft || {})[th] || '';
    const rep = state.chatReply && state.chatReply.th === th ? appData.chat.find(x => x.id === state.chatReply.id) : null;
    return `<div class="wa-thread ${isLight() ? 'light' : ''}">
      <div class="wa-msgs" id="wa-msgs">${note}${rows || '<div class="wa-note" style="color:inherit;opacity:.7;">No messages yet. Say hello 👋</div>'}</div>
      <div class="wa-compose">
        ${rep ? `<div class="wa-pill"><div style="border-left:3px solid ${colorOf(rep.from)};padding-left:7px;min-width:0;"><b style="color:${colorOf(rep.from)}">${E(rep.from === u.id ? 'You' : rep.fromName)}</b><div style="opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;">${E(rep.text || '📎 ' + (rep.attName || 'File'))}</div></div><button class="x" data-action="chat-reply-cancel">✕</button></div>` : ''}
        <div id="wa-mention" class="wa-mention"></div>
        ${state.chatEmoji ? `<div class="wa-emoji">${EMOJI.map(x => `<button type="button" data-action="chat-emoji-pick" data-val="${x}">${x}</button>`).join('')}</div>` : ''}
        ${canSend ? `<div class="wa-inbar">
          <div class="wa-field">
            <button type="button" class="wa-ico" data-action="chat-emoji" title="Emoji">😊</button>
            <textarea id="chat-input" rows="1" placeholder="Message${i.kind === 'task' ? ' · type @ to mention' : ''}">${E(draft)}</textarea>
            ${can('CHAT_FILES') ? '<label class="wa-ico" title="Attach">📎<input type="file" id="chat-file" style="display:none"/></label>' : ''}
          </div>
          <button type="button" class="wa-send" data-action="chat-send" title="Send">➤</button>
        </div>` : '<div class="wa-pill">🔒 You can read this chat but cannot send messages.</div>'}
      </div>
    </div>`;
  }

  function renderChats() {
    if (!chatAllowed()) return '<div class="card hint">🔒 Chat is turned off for your user.</div>';
    const u = me(); const tab = state.chatTab || 'all'; const q = String(state.chatSearch || '').toLowerCase();
    let rows = [];
    if (tab === 'tasks') {
      rows = getVisibleTasks().map(t => { const th = 'T:' + t.TASK_ID; const ms = msgsOf(th); return { th, last: ms[ms.length - 1], at: ms.length ? ms[ms.length - 1].at : (t.createdAt || 0) - 1e13 }; });
    } else if (tab === 'direct') {
      rows = can('CHAT_DM') ? appData.users.filter(x => x.id !== u.id && !x.disabled).map(x => { const th = dmThread(u.id, x.id); const ms = msgsOf(th); return { th, last: ms[ms.length - 1], at: ms.length ? ms[ms.length - 1].at : -1 }; }) : [];
    } else {
      rows = [...new Set(appData.chat.map(m => m.thread))].filter(canSeeThread).map(th => { const ms = msgsOf(th); return { th, last: ms[ms.length - 1], at: ms[ms.length - 1].at }; });
      if (tab === 'unread') rows = rows.filter(r => unreadOf(r.th) > 0);
    }
    rows = rows.map(r => Object.assign(r, { info: threadInfo(r.th), unread: unreadOf(r.th) })).filter(r => r.info && canSeeThread(r.th));
    if (q) rows = rows.filter(r => (r.info.title + ' ' + (r.last ? r.last.text : '')).toLowerCase().includes(q));
    rows.sort((a, b) => b.at - a.at);
    const tabs = [['all', 'All'], ['unread', 'Unread'], ['tasks', 'Tasks'], ['direct', 'Direct']].filter(x => x[0] !== 'direct' || can('CHAT_DM'));
    return `<div class="wa">
      <div class="wa-search">${ICONS.search}<input id="chat-search" placeholder="Search chats or tasks…" value="${E(state.chatSearch || '')}"/></div>
      <div class="wa-tabs">${tabs.map(([k, l]) => `<button data-action="chat-tab" data-val="${k}" class="${tab === k ? 'on' : ''}">${l}${k === 'unread' && totalUnread() ? ' ' + totalUnread() : ''}</button>`).join('')}</div>
      <div class="wa-list">${rows.slice(0, 150).map(r => `<button class="wa-item ${r.unread ? 'unread' : ''}" data-action="open-chat" data-val="${E(r.th)}">
          <div class="wa-av" style="background:${r.info.color}">${E(r.info.avatar)}</div>
          <div class="wa-mid"><div class="wa-name">${E(r.info.title)}</div><div class="wa-last">${r.last ? (r.last.from === u.id && !r.last.deleted ? tickHtml(r.last, r.th) + ' ' : '') + E(preview(r.last, u)) : `<span class="hint">${E(r.info.sub)}</span>`}</div></div>
          <div class="wa-right"><span class="wa-time">${E(r.last ? timeLabel(r.last.at) : '')}</span>${r.unread ? `<span class="wa-badge">${r.unread}</span>` : ''}</div>
        </button>`).join('') || `<div class="hint" style="text-align:center;padding:24px 8px;">${tab === 'all' || tab === 'unread' ? 'No chats yet. Open a task and tap 💬 Chat, or start a direct chat with ✎.' : 'Nothing found.'}</div>`}</div>
      ${can('CHAT_DM') ? '<button class="wa-fab" data-action="chat-new" title="New chat">✎</button>' : ''}
    </div>`;
  }

  function openNewChat() {
    const u = me();
    openModal('✎ New chat', `<div class="stack-sm">
      <div class="hint">Direct message to a user. For a task discussion open the task and tap 💬 Chat.</div>
      <div class="wa-list">${appData.users.filter(x => x.id !== u.id && !x.disabled).map(x => `<button class="wa-item" data-action="open-chat" data-val="${E(dmThread(u.id, x.id))}"><div class="wa-av sm" style="background:${colorOf(x.id)}">${E(initials(x.fullName))}</div><div class="wa-mid"><div class="wa-name" style="font-size:13px;">${E(x.fullName)}</div><div class="wa-last">${E(x.role)} · ${E(x.group)} · ${E(lastSeenOf(x))}</div></div></button>`).join('')}</div></div>`);
  }
  function openMsgMenu(id) {
    const m = appData.chat.find(x => x.id === id); if (!m || m.deleted) return;
    const u = me(); const mine = m.from === u.id;
    const others = participants(m.thread).filter(x => x.id !== m.from);
    const canDel = (mine || can('CHAT_DELETE_ANY'));
    openModal('Message', `<div class="stack-sm">
      <div class="hint">${E(m.fromName)} · ${E(fmtIST(m.at))} IST</div>
      <div class="card" style="padding:8px 10px;font-size:13px;white-space:pre-wrap;">${E(m.text || '📎 ' + (m.attName || 'File'))}</div>
      <div class="grid-2">
        <button class="btn btn-ghost" data-action="chat-reply" data-id="${E(m.id)}">↩ Reply</button>
        <button class="btn btn-ghost" data-action="chat-copy" data-id="${E(m.id)}">📋 Copy</button>
        ${canDel ? `<button class="btn btn-danger" data-action="chat-delete" data-id="${E(m.id)}">🗑 Delete</button>` : ''}
      </div>
      ${mine && others.length ? `<div class="label" style="margin-top:6px;">Read by</div>${others.map(o => { const r = (readMap(o)[m.thread] || 0) >= m.at; return `<div class="pl-row"><span>${E(o.fullName)}</span><span class="hint">${r ? '<span style="color:#53BDEB;">✓✓ Read</span>' : '✓ Not read yet'}</span></div>`; }).join('')}` : ''}
    </div>`);
  }

  function openChat(th) {
    if (!canSeeThread(th)) { showToast('This chat is not available for you.', 'error'); return; }
    if (state.screen !== 'chat') state.chatBack = state.screen === 'details' ? 'details' : 'chats';
    state.chatThread = th; state.chatStick = true; state.chatEmoji = false; state.screen = 'chat'; state.drawerOpen = false;
    closeModal(); render();
  }
  window.openTaskChat = id => openChat('T:' + id);

  function showMentions(inp) {
    const box = document.getElementById('wa-mention'); if (!box) return;
    const before = inp.value.slice(0, inp.selectionStart || inp.value.length);
    const mt = before.match(/@([^\s@]{0,20})$/);
    if (!mt) { box.innerHTML = ''; return; }
    const q = mt[1].toLowerCase();
    const list = mentionable(state.chatThread).filter(x => x.fullName.toLowerCase().includes(q) || x.username.toLowerCase().includes(q)).slice(0, 6);
    box.innerHTML = list.map(x => `<button type="button" data-action="chat-mention" data-val="${E(x.fullName)}"><span class="wa-av sm" style="background:${colorOf(x.id)};width:26px;height:26px;font-size:10px;">${E(initials(x.fullName))}</span>${E(x.fullName)} <span class="hint">${E(x.role)}</span></button>`).join('');
  }
  function autoSize(inp) { inp.style.height = 'auto'; inp.style.height = Math.min(110, inp.scrollHeight) + 'px'; }
  function doSend() {
    const inp = document.getElementById('chat-input'); const th = state.chatThread;
    const text = inp ? inp.value : '';
    if (sendMessage(th, text)) { (state.chatDraft = state.chatDraft || {})[th] = ''; state.chatEmoji = false; render(); setTimeout(() => { const n = document.getElementById('chat-input'); if (n) n.focus(); }, 0); }
  }

  /* screens, titles, header */
  const _active = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'chats' && me()) return renderChats();
    if (state.screen === 'chat' && me()) return renderThread();
    return _active();
  };
  const _title = window.getScreenTitle;
  window.getScreenTitle = function () {
    if (state.screen === 'chats') return 'Chats';
    if (state.screen === 'chat') { const i = threadInfo(state.chatThread); return i ? i.title : 'Chat'; }
    return _title();
  };
  let permSaveQueued = false;
  const _render = window.render;
  window.render = function () {
    if (normalizePerms() && !permSaveQueued) { permSaveQueued = true; setTimeout(() => { permSaveQueued = false; saveData(); }, 0); }
    _render();
    if (!me() || state.screen === 'login') return;
    const unread = totalUnread();
    // header chat button with unread count
    const right = document.querySelector('.app-header-right');
    if (right && chatAllowed() && !right.querySelector('[data-chat-btn]')) {
      right.insertAdjacentHTML('afterbegin', `<button data-chat-btn data-action="go-screen" data-screen="chats" class="btn-icon" style="position:relative;" title="Chats">${ICONS.chat}${unread ? `<span class="chat-dot">${unread > 99 ? '99+' : unread}</span>` : ''}</button>`);
    }
    const di = document.querySelector('.drawer-item[data-screen="chats"]');
    if (di && unread) di.insertAdjacentHTML('beforeend', `<span class="chat-dot">${unread}</span>`);
    const bb = document.querySelector('.bottom-bar button[data-screen="chats"]');
    if (bb && unread) { bb.style.position = 'relative'; bb.insertAdjacentHTML('beforeend', `<span class="chat-dot" style="right:18%;">${unread}</span>`); }
    const sc = document.querySelector('.screen-scroll');
    if (state.screen === 'chat') {
      const i = threadInfo(state.chatThread);
      if (sc) sc.classList.add('wa-screen');
      const title = document.querySelector('.app-header-title');
      if (title && i) title.innerHTML = `<div class="wa-h"><span class="wa-av sm" style="background:${i.color}">${E(i.avatar)}</span><div style="min-width:0;"><div class="t">${E(i.title)}</div><div class="s">${E(i.sub)}</div></div></div>`;
      document.querySelectorAll('.app-header-right > *').forEach(x => { if (!x.matches('.bell')) x.classList.add('wa-hdr-hide'); });
      const left = document.querySelector('.app-header-left [data-action="open-drawer"]');
      if (left) left.outerHTML = `<button data-action="chat-back" class="btn-icon">${ICONS.back}</button>`;
      const inp = document.getElementById('chat-input'); if (inp) autoSize(inp);
      if (sc && state.chatStick !== false) sc.scrollTop = sc.scrollHeight;
      if (document.visibilityState !== 'hidden' && canSeeThread(state.chatThread) && unreadOf(state.chatThread) > 0) setTimeout(() => { if (markRead(state.chatThread)) render(); }, 300);
    }
    if (state.screen === 'details' && state.selectedTaskId) {
      const tools = document.querySelector('.kd-tools');
      if (tools && chatAllowed() && !tools.querySelector('[data-action="open-chat"]')) {
        const th = 'T:' + state.selectedTaskId; const n = window.chatCount(th), un = unreadOf(th);
        tools.style.gridTemplateColumns = 'repeat(6,minmax(0,1fr))';
        tools.insertAdjacentHTML('beforeend', `<button type="button" data-action="open-chat" data-val="${E(th)}"><i>💬</i>Chat<b ${un ? 'style="background:#25D366;color:#fff;"' : ''}>${un || n}</b></button>`);
      }
    }
    if (state.screen === 'tasks' && chatAllowed()) {
      document.querySelectorAll('.task-card.mini[data-id]').forEach(c => {
        const un = unreadOf('T:' + c.dataset.id);
        if (un) { const meta = c.querySelector('.mini-meta'); if (meta) meta.insertAdjacentHTML('beforeend', `<span class="wa-badge" style="height:16px;min-width:16px;font-size:9.5px;">💬 ${un}</span>`); }
      });
    }
    if (state.screen === 'details' && window.applyDetailsLayout) window.applyDetailsLayout();
    refreshPermModal();
  };

  /* events */
  document.addEventListener('scroll', e => {
    const sc = e.target; if (!sc.classList || !sc.classList.contains('screen-scroll') || state.screen !== 'chat') return;
    state.chatStick = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 80;
  }, true);
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'chat-input') { (state.chatDraft = state.chatDraft || {})[state.chatThread] = el.value; autoSize(el); showMentions(el); return; }
    if (el.id === 'chat-search') { state.chatSearch = el.value; render(); }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.target.id === 'chat-input' && e.key === 'Enter' && !e.shiftKey && !e.isComposing && !/Android/i.test(navigator.userAgent)) { e.preventDefault(); doSend(); }
  }, true);
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'chat-file' && el.files && el.files[0]) {
      const th = state.chatThread; const i = threadInfo(th); const file = el.files[0]; el.value = '';
      if (!i) return;
      const task = i.kind === 'task' ? i.task : { TASK_ID: '', TASK_: 'CHAT-' + initials(me().fullName) + '-' + initials(i.other.fullName), GROUP: '' };
      window.attachFileToTask(task, file, 'Chat', i.kind === 'task' ? 'Task Attachments' : 'Chat Files').then(a => {
        const draft = (state.chatDraft || {})[th] || '';
        if (sendMessage(th, draft, { attId: a.id, attName: a.title })) { state.chatDraft[th] = ''; render(); }
      }).catch(err => showToast(err.message, 'error'));
      return;
    }
    const uid = el.dataset.uid;
    if (uid && (el.dataset.uperm || el.dataset.upage)) {
      const u = appData.users.find(x => x.id === uid); if (!u || !canEditPermsOf(u)) return;
      if (el.dataset.uperm) { u.perms[el.dataset.uperm] = el.checked; addLog('SETTINGS', `Set ${el.dataset.uperm}=${el.checked ? 'ON' : 'OFF'} for ${u.fullName}`); }
      else { u.pageAccess = Object.assign({}, u.pageAccess || {}); if (el.value) u.pageAccess[el.dataset.upage] = el.value; else delete u.pageAccess[el.dataset.upage]; addLog('SETTINGS', `Page ${el.dataset.upage} = ${el.value || 'role default'} for ${u.fullName}`); }
      u.updatedAt = Date.now(); saveData(); render();
    }
  }, true);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]'); if (!el) return;
    const a = el.dataset.action, id = el.dataset.id, val = el.dataset.val;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    switch (a) {
      case 'open-chat': stop(); openChat(val); return;
      case 'chat-tab': stop(); state.chatTab = val; render(); return;
      case 'chat-new': stop(); openNewChat(); return;
      case 'chat-back': stop(); state.screen = state.chatBack === 'details' ? 'details' : 'chats'; render(); return;
      case 'chat-send': stop(); doSend(); return;
      case 'chat-emoji': stop(); state.chatEmoji = !state.chatEmoji; render(); return;
      case 'chat-emoji-pick': stop(); { const th = state.chatThread; (state.chatDraft = state.chatDraft || {})[th] = ((state.chatDraft[th] || '') + val); render(); const n = document.getElementById('chat-input'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } return;
      case 'chat-mention': stop(); {
        const inp = document.getElementById('chat-input'); if (!inp) return;
        const pos = inp.selectionStart || inp.value.length; const before = inp.value.slice(0, pos).replace(/@([^\s@]{0,20})$/, '@' + val + ' ');
        inp.value = before + inp.value.slice(pos); state.chatDraft[state.chatThread] = inp.value;
        document.getElementById('wa-mention').innerHTML = ''; inp.focus(); inp.setSelectionRange(before.length, before.length);
      } return;
      case 'chat-msg': if (e.target.closest('a,[data-action="preview-file"],[data-action="chat-jump"]')) return; stop(); openMsgMenu(id); return;
      case 'chat-reply': stop(); { const m = appData.chat.find(x => x.id === id); if (m) state.chatReply = { th: m.thread, id }; closeModal(); render(); const n = document.getElementById('chat-input'); if (n) n.focus(); } return;
      case 'chat-reply-cancel': stop(); state.chatReply = null; render(); return;
      case 'chat-copy': stop(); { const m = appData.chat.find(x => x.id === id); try { navigator.clipboard.writeText(m ? m.text : ''); } catch (er) {} closeModal(); showToast('Message copied', 'info'); } return;
      case 'chat-delete': stop(); {
        const m = appData.chat.find(x => x.id === id); if (!m) return;
        if (m.from !== me().id && !can('CHAT_DELETE_ANY')) { showToast('You can delete only your own messages.', 'error'); return; }
        m.deleted = true; m.text = ''; m.deletedAt = Date.now(); m.deletedBy = me().fullName;
        addLog('DELETED', `Chat message deleted in ${m.taskCode || 'direct chat'}`); saveData(); closeModal(); render();
      } return;
      case 'chat-jump': stop(); { const row = document.getElementById('msg-' + id); if (row) { row.scrollIntoView({ block: 'center', behavior: 'smooth' }); const b = row.querySelector('.wa-b'); if (b) { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 1200); } } } return;
      case 'open-perms': stop(); openPermModal(id); return;
      case 'upage-set': stop(); {
        const u = appData.users.find(x => x.id === id); if (!u || !canEditPermsOf(u)) return;
        const pid = el.dataset.page; if (!pid) return;
        u.pageAccess = u.pageAccess || {};
        if (!val) delete u.pageAccess[pid]; else u.pageAccess[pid] = val;
        u.updatedAt = Date.now(); addLog('SETTINGS', `${u.fullName} page ${pid} = ${val || 'role default'}`); saveData(); refreshPermModal(); render();
      } return;
      case 'perm-all': stop(); {
        const u = appData.users.find(x => x.id === id); if (!u || !canEditPermsOf(u)) return;
        ALL_PERMS.forEach(k => { u.perms[k] = val === '1'; });
        u.updatedAt = Date.now(); addLog('SETTINGS', `All permissions ${val === '1' ? 'ON' : 'OFF'} for ${u.fullName}`); saveData(); render();
      } return;
    }
  });
  // notification tap on a chat notification opens the chat
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-notif-thread]'); if (el) { e.preventDefault(); openChat(el.dataset.notifThread); }
  });

  // near real-time: while a chat screen is open, sync only Chat + Notifications every 20 s
  setInterval(() => {
    if (!me() || !['chat', 'chats'].includes(state.screen) || !isSyncConfigured() || !navigator.onLine) return;
    if (window.syncState && window.syncState.status === 'syncing') return;
    if (document.visibilityState === 'hidden') return;
    window.syncNow && window.syncNow({ onlyTables: ['Chat', 'Notifications'] });
  }, 20000);
})();
