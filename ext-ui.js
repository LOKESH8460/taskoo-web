/* =============================================================================
   TASKOO Task Management — v8 extension: SCREENS, MODALS & EVENT HANDLERS
   ============================================================================= */
(function () {
  'use strict';
  const local = window.localState;
  const E = escapeHtml;
  const S = () => appData.settings;
  const me = () => getCurrentUser();

  /* ---------------------------------------------------------------------------
     0. STYLES
     --------------------------------------------------------------------------- */
  const css = `
  html.native .top-preview-bar{display:none}
  html.native .main-stage{padding:0;min-height:100vh}
  html.native .apk-frame{max-width:none;height:100vh;min-height:0;border:none;border-radius:0;box-shadow:none}
  html.native .apk-statusbar{display:none}
  html.native body{overscroll-behavior:none}
  .kv-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
  .kv{background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:10px;padding:7px 9px;min-width:0}
  .kv .k{font-size:9.5px;color:var(--text-dim);text-transform:uppercase;letter-spacing:.4px;font-weight:700}
  .kv .v{font-size:12px;font-weight:700;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tl{position:relative;padding-left:20px}
  .tl:before{content:"";position:absolute;left:6px;top:4px;bottom:4px;width:2px;background:var(--border)}
  .ti{position:relative;padding:0 0 12px}
  .ti:before{content:"";position:absolute;left:-19px;top:3px;width:10px;height:10px;border-radius:50%;background:var(--c,var(--primary));box-shadow:0 0 0 3px var(--bg-card)}
  .ti .t{font-size:10.5px;color:var(--text-muted);font-weight:600}
  .ti .h{font-size:12.5px;font-weight:800;margin-top:1px}
  .ti .s{font-size:11px;color:var(--text-muted);margin-top:2px;line-height:1.4}
  .sv-pop{display:flex;flex-direction:column;gap:9px;text-align:center}
  .sv-ok{width:54px;height:54px;border-radius:50%;margin:2px auto 0;background:#10B981;color:#fff;font-size:30px;font-weight:800;display:flex;align-items:center;justify-content:center;animation:svOk .45s cubic-bezier(.2,1.4,.4,1) both}
  @keyframes svOk{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}
  @media (prefers-reduced-motion:reduce){.sv-ok{animation:none}}
  .sv-t{font-size:14.5px;font-weight:700}
  .sv-info{text-align:left;padding:9px 11px;font-size:12px;background:var(--bg-input)}
  .sv-info div{display:flex;justify-content:space-between;gap:12px;padding:2px 0}
  .sv-info span{color:var(--text-muted);white-space:nowrap}
  .sv-info b{text-align:right;overflow-wrap:anywhere;min-width:0}
  .sv-pop .sv-wa{background:#25D366;color:#fff;border:0;padding:12px;font-size:13.5px;font-weight:700}
  .sv-pop .sv-wa2{background:transparent;color:var(--text);border:1px solid #25D366;padding:9px;font-size:12px}
  .sv-q{font-size:12px;color:var(--text-muted);margin-top:2px}
  .hint{font-size:10px;color:var(--text-muted)}
  .ist-note{font-size:9.5px;color:var(--text-dim);font-weight:700;letter-spacing:.3px}
  .seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:var(--bg-input);border-radius:10px;padding:3px;border:1px solid var(--border)}
  .seg label{text-align:center;padding:7px 4px;border-radius:8px;font-weight:700;font-size:11.5px;color:var(--text-muted);cursor:pointer}
  .seg input{display:none}
  .seg label:has(input:checked){background:var(--primary);color:#fff}
  .wd{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
  .wd label{text-align:center;padding:7px 0;border-radius:8px;border:1px solid var(--border);font-weight:800;font-size:11px;color:var(--text-muted);cursor:pointer}
  .wd input{display:none}
  .wd label:has(input:checked){background:rgba(37,99,235,.2);border-color:var(--primary);color:#93C5FD}
  .sw{position:relative;display:inline-block;width:38px;height:22px;flex-shrink:0}
  .sw input{opacity:0;width:0;height:0}
  .sw span{position:absolute;inset:0;background:#334155;border-radius:22px;transition:.2s;cursor:pointer}
  .sw span:before{content:"";position:absolute;height:16px;width:16px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}
  .sw input:checked+span{background:var(--emerald)}
  .sw input:checked+span:before{transform:translateX(16px)}
  .sw input:disabled+span{opacity:.5;cursor:not-allowed}
  .set-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-subtle);font-size:12px}
  .set-row:last-child{border-bottom:none}
  .tabs{display:flex;gap:4px;background:var(--bg-input);border-radius:10px;padding:3px;border:1px solid var(--border)}
  .tabs button{flex:1;text-align:center;padding:7px 2px;border-radius:8px;font-weight:700;font-size:11px;color:var(--text-muted);background:none;border:none;cursor:pointer}
  .tabs button.on{background:var(--bg-card);color:var(--text-main);box-shadow:0 1px 3px rgba(0,0,0,.3)}
  .stat{border-radius:12px;padding:10px 12px;border:1px solid var(--border-subtle);background:var(--bg-card);text-align:left;cursor:pointer;color:var(--text-main)}
  .stat .n{font-size:24px;font-weight:800}.stat .l{font-size:10px;color:var(--text-muted);font-weight:800;letter-spacing:.3px}
  .colchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}
  .mono{font-family:Consolas,Menlo,monospace}
  .tree{font-family:Consolas,Menlo,monospace;font-size:11px;line-height:1.8}
  .sheet-prev{width:100%;border-collapse:collapse;font-size:10px;font-family:Consolas,Menlo,monospace}
  .sheet-prev th{background:#14532d;color:#bbf7d0;text-align:left;padding:4px 6px}
  .sheet-prev td{padding:4px 6px;border-top:1px solid var(--border-subtle);white-space:nowrap;max-width:110px;overflow:hidden;text-overflow:ellipsis}
  .sheet-prev .new{background:rgba(16,185,129,.18)}
  .newtag{background:var(--amber);color:#111;font-size:8.5px;font-weight:800;padding:1px 5px;border-radius:5px;margin-left:4px;vertical-align:middle}
  .rec-body{display:none}.rec-on .rec-body{display:flex}
  .rec-weekly,.rec-monthly{display:none}
  .f-weekly .rec-weekly{display:block}.f-monthly .rec-monthly{display:block}
  .end-date,.end-count{display:none}.e-date .end-date{display:block}.e-count .end-count{display:block}
  .task-card.overdue{border-left-color:var(--red)!important}
  .lv-bar{display:flex;gap:6px;align-items:center}
  .lv-btn{padding:6px 11px;border-radius:9px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-main);font-weight:700;font-size:12px;cursor:pointer}
  .lv-btn.on{border-color:var(--primary);color:var(--primary)}.lv-btn b{background:var(--primary);color:#fff;border-radius:999px;padding:0 6px;font-size:10.5px;margin-left:2px}
  .lv-quick{margin-left:auto;display:flex;gap:4px}.lv-quick button{width:34px;padding:5px 0;border-radius:8px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-main);font-weight:800;cursor:pointer}
  .lv-sel{padding:6px 8px!important;font-size:12px!important;width:100%}.lv-sel.on{border-color:var(--primary)!important;color:var(--primary)}
  .lv-panel{padding:10px}.lv-sec{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--text-muted);margin:8px 0 4px}.lv-sec:first-child{margin-top:0}
  .lv-in{padding:6px 8px!important;font-size:12px!important;width:100%}.lv-in.on{border-color:var(--primary)!important}
  .lv-qd{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px}.lv-qd button{padding:3px 8px;border-radius:999px;border:1px solid var(--border);background:var(--bg-input);color:var(--text-main);font-size:10.5px;font-weight:700;cursor:pointer}.lv-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lv-grid .flt{width:100%}
  .lv-stats{display:flex;gap:5px}.lv-stats i{font-style:normal;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:var(--bg-input)}.lv-stats i.r{color:var(--red)}.lv-stats i.a{color:var(--amber)}
  .lv-list{padding:2px 0}.lv-row{display:flex;align-items:center;gap:9px;padding:9px 12px;border-bottom:1px solid var(--border-subtle);cursor:pointer}.lv-row:last-child{border-bottom:none}
  .lv-row.done{opacity:.6}.lv-row.over .lv-t b{color:var(--red)}.lv-main{flex:1;min-width:0}
  .lv-t{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lv-t b{color:var(--primary);margin-right:4px}
  .lv-s{font-size:11px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lv-dot{width:8px;height:8px;border-radius:50%;background:var(--amber);flex-shrink:0}.lv-dot.status-completed,.lv-dot[class*="complete"]{background:var(--emerald)}.lv-dot[class*="progress"]{background:var(--primary)}.lv-dot[class*="cancel"]{background:var(--text-muted)}
  .bell{position:relative}
  .bell .dot{position:absolute;top:-4px;right:-4px;background:var(--red);color:#fff;border-radius:99px;font-size:9px;font-weight:800;padding:1px 5px;line-height:1.3}
  .tbl{width:100%;border-collapse:collapse;font-size:11px}
  .tbl th{text-align:left;color:var(--text-dim);font-size:9.5px;text-transform:uppercase;letter-spacing:.4px;padding:6px 4px;border-bottom:1px solid var(--border)}
  .tbl td{padding:7px 4px;border-bottom:1px solid var(--border-subtle);vertical-align:top}
  .modal-box{max-height:92vh}
  .stack>.fab{align-self:flex-end}
  .kd-grid{display:flex;gap:4px}
  .kd-grid::-webkit-scrollbar{display:none}
  .kd-grid .kd{flex:1 1 0;min-width:0;padding:4px 2px;text-align:center}
  .kd{background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:9px;padding:5px 7px;min-width:0}
  .kd .k{font-size:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text-dim);text-transform:uppercase;letter-spacing:.4px;font-weight:700}
  .kd .v{font-size:9.5px;font-weight:800;margin-top:1px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.2px}
  .kd .s{font-size:9.5px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .kd-tools{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;padding-top:2px}
  .kd-tools button{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 2px 5px;border-radius:10px;border:1px solid var(--border);background:var(--bg-input);color:var(--text-main,inherit);font-size:9.5px;font-weight:700;cursor:pointer;min-width:0;white-space:nowrap}
  .kd-tools button i{font-style:normal;font-size:15px;line-height:1.1}
  .kd-tools button b{position:absolute;top:2px;right:4px;font-size:8.5px;padding:0 4px;border-radius:999px;background:rgba(37,99,235,.18);color:#60A5FA}
  .act-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;padding-top:4px}
  .act-row .btn{padding:8px 2px!important;font-size:10.5px!important;gap:3px;white-space:nowrap;text-decoration:none;justify-content:center;min-width:0;overflow:hidden}
  .act-row .btn svg{width:12px;height:12px;flex-shrink:0}
  .act-row .btn-wa{background:#10B981;color:#fff;border:0}
  .xtra .x-reason,.xtra .x-complete{display:none}
  .xtra.r .x-reason,.xtra.c .x-complete{display:block}
  .xtra:not(.r):not(.c){display:none!important}
  .pl-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border-subtle);font-size:11.5px}
  .pl-row.dl{border-left:2px solid var(--amber);padding-left:8px}
  [data-panel] table{min-width:420px}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------------------------------------------------------------------------
     1. NAVIGATION
     --------------------------------------------------------------------------- */
  SIDE_TABS.splice(0, SIDE_TABS.length,
    { id: 'myday', label: 'My Day', icon: 'chart' },
    { id: 'tasks', label: 'Task List', icon: 'list' },
    { id: 'recurring', label: 'Recurring Tasks', icon: 'refresh' },
    { id: 'form-entries', label: 'Form Entries', icon: 'edit' },
    { id: 'dashboard', label: 'Dashboard & Reports', icon: 'chart' },
    { id: 'notifications', label: 'Notifications', icon: 'logs' },
    { id: 'logs', label: 'Activity Logs', icon: 'logs' },
    { id: 'attachments', label: 'Attachments', icon: 'paperclip' },
    { id: 'print', label: 'Print Center', icon: 'print' },
    { id: 'users', label: 'Users & Roles', icon: 'users' },
    { id: 'settings', label: 'Form & Field Settings', icon: 'settings', lockedIcon: true },
    { id: 'app-settings', label: 'Settings · Sheet & Drive', icon: 'settings', lockedIcon: true }
  );
  const TITLES = { myday: 'My Day', recurring: 'Recurring Tasks', 'form-entries': 'Form Entries', notifications: 'Notifications', 'app-settings': 'Settings', settings: 'Form & Field Settings', tasks: 'Task List' };
  const _title = window.getScreenTitle;
  window.getScreenTitle = function () { return TITLES[state.screen] || _title(); };
  const _active = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen !== 'login' && !appData.users.some(u => u.id === state.currentUserId)) state.screen = 'login';
    switch (state.screen) {
      case 'myday': return renderMyDay();
      case 'recurring': return renderRecurring();
      case 'form-entries': return renderFormEntries();
      case 'app-settings': return renderAppSettings();
      case 'notifications': return renderNotifications();
      default: return _active();
    }
  };

  const _side = window.renderSideMenuContent;
  window.renderSideMenuContent = function () {
    let h = _side();
    const extra = `<div style="padding:8px 12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <span data-sync-badge>${syncBadgeHtml()}</span>
      <span class="row" style="gap:6px;">
        ${isSyncConfigured() ? `<button data-action="sync-now" class="btn btn-ghost" style="padding:5px 9px;font-size:11px;">${ICONS.refresh} Sync</button>` : ''}
        <button data-action="toggle-theme" class="btn btn-ghost" style="padding:5px 9px;">${state.theme === 'dark' ? ICONS.sun : ICONS.moon}</button>
      </span></div>
      <div data-sync-times style="padding:2px 12px 4px;font-size:10px;color:var(--text-muted);">${window.syncTimesHtml ? window.syncTimesHtml() : ''}</div>
      <div style="padding:2px 12px 7px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10px;">
        <span style="color:var(--text-dim);">App: <b>v${window.APP_VERSION}</b></span>
        ${window.getAvailableUpdate && window.getAvailableUpdate() ? `<button type="button" data-action="go-screen" data-screen="app-update" class="badge badge-emerald" style="border:none;cursor:pointer;font-size:10px;padding:2px 7px;">🚀 New v${E(window.getAvailableUpdate().version)}</button>` : `<span style="color:#10B981;font-weight:700;">✓ Up to date</span>`}
      </div>`;
    if (window.getAvailableUpdate && window.getAvailableUpdate()) {
      const nv = E(window.getAvailableUpdate().version);
      h = h.replace(/(data-screen="app-update"[^>]*>[\s\S]*?<span>App Update<\/span><\/span>)/, `$1<span class="badge badge-emerald" style="font-size:9.5px;padding:2px 6px;">v${nv}</span>`);
    }
    return h.replace('<div class="drawer-footer">', extra + '<div class="drawer-footer">');
  };

  /* ---------------------------------------------------------------------------
     2. RENDER WRAPPER: keep Add-Task draft values, header bell + sync badge
     --------------------------------------------------------------------------- */
  function captureForm(form) {
    const vals = {};
    [...form.elements].forEach(el => {
      if (!el.name || el.type === 'file' || el.type === 'submit' || el.type === 'button') return;
      if (el.type === 'checkbox' || el.type === 'radio') { (vals[el.name] = vals[el.name] || {})[el.value] = el.checked; }
      else vals[el.name] = el.value;
    });
    return vals;
  }
  function restoreForm(form, vals) {
    [...form.elements].forEach(el => {
      if (!el.name || !(el.name in vals) || el.type === 'file') return;
      if (el.type === 'checkbox' || el.type === 'radio') { const m = vals[el.name]; if (m && typeof m === 'object' && el.value in m) el.checked = m[el.value]; }
      else if (typeof vals[el.name] === 'string') el.value = vals[el.name];
    });
  }
  const _render = window.render;
  window.render = function () {
    const f = document.getElementById('add-task-page-form');
    if (state.screen === 'add-task') { if (f) state.addDraft = captureForm(f); }
    else state.addDraft = null;
    const fe = document.getElementById('form-entry-filter');
    _render();
    // original renderer emits pattern="" / min="" / max="" which blocks form validation
    document.querySelectorAll('input[pattern=""],input[min=""],input[max=""]').forEach(el => {
      ['pattern', 'min', 'max'].forEach(a => { if (el.getAttribute(a) === '') el.removeAttribute(a); });
    });
    if (state.screen === 'add-task' && state.addDraft) {
      const nf = document.getElementById('add-task-page-form');
      if (nf) { restoreForm(nf, state.addDraft); syncRecUi(); }
    }
    if (state.screen === 'add-task') syncRecUi();
    if (state.screen === 'details') { try { syncXtra(); refreshPanel(); } catch (er) {} }
    const right = document.querySelector('.app-header-right');
    if (right && state.screen !== 'login') {
      const unread = myNotifications().filter(n => !n.read).length;
      right.insertAdjacentHTML('afterbegin', `<span data-sync-badge>${syncBadgeHtml()}</span>
        <button data-action="go-screen" data-screen="notifications" class="btn-icon bell" title="Notifications">🔔${unread ? `<span class="dot">${unread > 99 ? '99+' : unread}</span>` : ''}</button>`);
    }
    void fe;
  };

  function myNotifications() {
    const n = me().fullName;
    return appData.notifications.filter(x => !x.forUser || x.forUser === n);
  }

  /* ---------------------------------------------------------------------------
     3. SMALL UI HELPERS
     --------------------------------------------------------------------------- */
  const sw = (name, on, extra) => `<label class="sw"><input type="checkbox" ${name ? `name="${name}"` : ''} ${on ? 'checked' : ''} ${extra || ''}/><span></span></label>`;
  const kv = (k, v, style) => `<div class="kv"><div class="k">${E(k)}</div><div class="v" ${style ? `style="${style}"` : ''}>${v}</div></div>`;
  function dueHtml(t) {
    const d = taskDueMs(t);
    if (!d) return '<span class="dim">Not set</span>';
    const col = isOverdue(t) ? 'var(--red)' : (d - Date.now() < 86400000 && !isClosed(t) ? 'var(--amber)' : 'inherit');
    return `<span style="color:${col}">${E(fmtIST(d))}</span>`;
  }
  function overdueBadge(t) {
    if (!isOverdue(t)) return '';
    const h = Math.floor((Date.now() - taskDueMs(t)) / 3600000);
    return `<span class="badge badge-red">Overdue ${h >= 24 ? Math.floor(h / 24) + 'd' : h + 'h'}</span>`;
  }
  function assignOptions(base) {
    const opts = String(base || '').split(',').map(s => s.trim()).filter(Boolean);
    appData.users.forEach(u => { if (!u.disabled && !opts.includes(u.fullName)) opts.push(u.fullName); });
    allGroups().forEach(g => { const t = teamName(g); if (!opts.includes(t)) opts.push(t); });
    return opts.join(',');
  }
  /** Temporarily widens the ASSIGN_TO options (users + teams) while a renderer runs. */
  function withAssignOptions(fn) {
    const f = getPrimaryForm().fields.find(x => x.key === 'ASSIGN_TO');
    if (!f) return fn();
    const orig = f.options;
    f.options = assignOptions(orig);
    try { return fn(); } finally { f.options = orig; }
  }
  window.withAssignOptions = withAssignOptions;

  const HCOLOR = { CREATED: 'var(--primary)', ASSIGNED: 'var(--purple)', STATUS: 'var(--amber)', DEADLINE: 'var(--red)', REMINDER: 'var(--emerald)', COMMENT: 'var(--text-dim)', EDITED: '#60A5FA', ESCALATED: 'var(--red)', DELETED: 'var(--red)' };

  /* ---------------------------------------------------------------------------
     4. TASK LIST (activity summary on every card)
     --------------------------------------------------------------------------- */
  /* View settings are saved per user (prefs); filters stay for this session */
  const LIST_FIELDS = [['created', 'Created'], ['by', 'Created by'], ['assign', 'Assigned to'], ['due', 'Due'], ['reminders', 'Reminders'], ['revised', 'Timeline revised'], ['group', 'Group'], ['type', 'Type'], ['last', 'Last activity'], ['progress', 'Progress'], ['subtasks', 'Sub-tasks + buttons']];
  const LIST_DEFAULT = ['created', 'by', 'assign', 'due', 'reminders', 'revised', 'last', 'progress', 'subtasks'];
  // every other field of the task form can be shown too (Segment, Note, custom fields…)
  const SKIP_FORM = ['TASK', 'TASK_', 'STATUS', 'PRIORITY', 'ASSIGN_TO', 'GROUP', 'TYPE', 'TIMELINE', 'DUE_TIME', 'CREATE_BY'];
  const formFieldList = () => getPrimaryForm().fields.filter(f => !SKIP_FORM.includes(f.key) && f.type !== 'file').map(f => ['f:' + f.key, f.label || f.key]);
  const allListFields = () => LIST_FIELDS.concat([['files', 'Files count'], ['editwin', 'Edit time left']]).concat(formFieldList());
  window.allListFields = allListFields;
  const SORTS = [['due', '⏰ Due date'], ['created', '📅 Created date'], ['taskno', '🔢 Task no'], ['overdue', '🔥 Overdue first'], ['priority', '⚡ Priority'], ['updated', '✏ Last updated'], ['title', '🔤 Task name A–Z'], ['assignee', '👤 Assignee A–Z'], ['status', '📌 Status'], ['reminders', '🔔 Most reminders']];
  const FLAGS = {
    files: t => appData.attachments.some(a => a.taskId === t.TASK_ID), nofiles: t => !appData.attachments.some(a => a.taskId === t.TASK_ID),
    subopen: t => appData.subtasks.some(s => s.taskId === t.TASK_ID && !s.done), subdone: t => { const s = appData.subtasks.filter(x => x.taskId === t.TASK_ID); return s.length > 0 && s.every(x => x.done); },
    reminded: t => Number(t.reminderCount || 0) > 0, revised: t => revisedCount(t) > 0, escalated: t => !!t.escalatedAt, recurring: t => !!t.recurrenceId,
    editopen: t => getEditWindowInfo(t).timeOk, editlocked: t => !getEditWindowInfo(t).timeOk, multi: t => assigneesOf(t).length > 1, mine: t => assigneeMatches(t, me())
  };
  const PRI = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
  function listPrefs() {
    const p = (window.ambikaPlus && me()) ? window.ambikaPlus.prefsOf(me()) : {};
    return { view: p.listView || (state.filters.compact === false ? 'cards' : 'compact'), font: Number(p.listFont) || 100, fields: Array.isArray(p.listFields) ? p.listFields : LIST_DEFAULT, sort: p.listSort || 'due', dir: p.listDir === 'desc' ? 'desc' : 'asc' };
  }
  function setListPrefs(o) { if (window.ambikaPlus) window.ambikaPlus.setPrefs(o); }
  window.ambikaList = { setListPrefs };
  const istDay = ms => istYmd(ms);
  function dueBucket(t) {
    const d = taskDueMs(t); if (!d) return 'nodate';
    const today = istYmd(Date.now()), tom = istYmd(Date.now() + 86400000), day = istDay(d);
    if (isOverdue(t)) return 'overdue';
    if (day === today) return 'today';
    if (day === tom) return 'tomorrow';
    if (d - Date.now() < 7 * 86400000) return 'week';
    return 'later';
  }
  const formSelects = () => getPrimaryForm().fields.filter(f => f.type === 'select' && !['STATUS', 'GROUP', 'PRIORITY', 'ASSIGN_TO'].includes(f.key) && f.show !== false);

  const TASK_PAGE = 150;
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="tasks-more"]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const y = window.scrollY; state.taskPage = (state.taskPage || 1) + 1; render(); window.scrollTo(0, y);
  }, true);
  window.renderPageTasks = function () {
    const u = me();
    const vis = getVisibleTasks();
    const F = state.filters;
    ['taskScope', 'taskStatus', 'taskGroup', 'taskPriority', 'taskAssignee', 'taskCreator', 'taskDue', 'taskFlag', 'taskSegment'].forEach(k => { F[k] = F[k] || 'ALL'; });
    F.rng = F.rng || {};
    F.fx = F.fx || {};
    const LP = listPrefs();
    const q = F.taskSearch.trim().toLowerCase();
    const pf = getPrimaryForm();
    const searchKeys = ['TASK_', 'TASK', 'NOTE', 'ASSIGN_TO', 'GROUP', 'SEGMENT', 'CREATE_BY'].concat(pf.fields.filter(f => f.searchable).map(f => f.key));
    const num = t => Number(String(t.TASK_ || '').replace(/\D/g, '')) || 0;
    const filtered = vis.filter(t => {
      if (F.taskStatus === 'OPEN' ? isClosed(t) : F.taskStatus !== 'ALL' && t.STATUS !== F.taskStatus) return false;
      if (F.taskGroup !== 'ALL' && t.GROUP !== F.taskGroup) return false;
      if (F.taskPriority !== 'ALL' && (t.PRIORITY || '') !== F.taskPriority) return false;
      if (F.taskAssignee !== 'ALL' && !assigneesOf(t).includes(F.taskAssignee)) return false;
      if (F.taskCreator !== 'ALL' && t.CREATE_BY !== F.taskCreator) return false;
      if (F.taskDue !== 'ALL' && dueBucket(t) !== F.taskDue && !(F.taskDue === 'week' && ['today', 'tomorrow'].includes(dueBucket(t)))) return false;
      for (const k in F.fx) if (F.fx[k] && F.fx[k] !== 'ALL' && String(t[k] || '') !== F.fx[k]) return false;
      const R = F.rng, cDay = t.createdAt ? istYmd(t.createdAt) : '', dDay = t.TIMELINE || '', no = num(t);
      if (R.cFrom && (!cDay || cDay < R.cFrom)) return false;
      if (R.cTo && (!cDay || cDay > R.cTo)) return false;
      if (R.dFrom && (!dDay || dDay < R.dFrom)) return false;
      if (R.dTo && (!dDay || dDay > R.dTo)) return false;
      if (R.nFrom && no < Number(R.nFrom)) return false;
      if (R.nTo && no > Number(R.nTo)) return false;
      if (F.taskFlag !== 'ALL' && !FLAGS[F.taskFlag](t)) return false;
      if (F.taskScope === 'ASSIGNED' && !assigneeMatches(t, u)) return false;
      if (F.taskScope === 'CREATED' && t.CREATE_BY !== u.fullName) return false;
      if (F.taskScope === 'OVERDUE' && !isOverdue(t)) return false;
      if (F.taskScope === 'TODAY' && !(t.TIMELINE === istYmd(Date.now()) && !isClosed(t))) return false;
      if (F.taskScope === 'RECURRING' && !t.recurrenceId) return false;
      if (F.taskScope === 'DEPT' && !deptsOf(u).includes(t.GROUP)) return false;
      if (q && !searchKeys.map(k => t[k] || '').join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
    const cmp = {
      due: (a, b) => (taskDueMs(a) || 9e15) - (taskDueMs(b) || 9e15),
      overdue: (a, b) => (isOverdue(b) - isOverdue(a)) || (taskDueMs(a) || 9e15) - (taskDueMs(b) || 9e15),
      newest: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
      oldest: (a, b) => (a.createdAt || 0) - (b.createdAt || 0),
      created: (a, b) => (a.createdAt || 0) - (b.createdAt || 0),
      priority: (a, b) => ((PRI[a.PRIORITY] ?? 9) - (PRI[b.PRIORITY] ?? 9)) || (taskDueMs(a) || 9e15) - (taskDueMs(b) || 9e15),
      updated: (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0),
      taskno: (a, b) => num(a) - num(b),
      title: (a, b) => String(a.TASK || '').localeCompare(String(b.TASK || '')),
      assignee: (a, b) => String(a.ASSIGN_TO || '').localeCompare(String(b.ASSIGN_TO || '')),
      status: (a, b) => String(a.STATUS || '').localeCompare(String(b.STATUS || '')),
      reminders: (a, b) => Number(b.reminderCount || 0) - Number(a.reminderCount || 0)
    }[LP.sort] || ((a, b) => 0);
    const sgn = LP.dir === 'desc' ? -1 : 1;
    filtered.sort((a, b) => (F.closedLast !== false ? ((isClosed(a) ? 1 : 0) - (isClosed(b) ? 1 : 0)) : 0) || sgn * cmp(a, b) || (b.createdAt || 0) - (a.createdAt || 0));

    const groups = ['ALL', ...new Set(allGroups().concat(vis.map(t => t.GROUP)).filter(Boolean))];
    const statuses = ['ALL', 'OPEN', 'In Progress', 'Pending', 'Completed', 'CANCEL'];
    const scopes = [['ALL', 'All'], ['ASSIGNED', 'Assigned to me'], ['CREATED', 'Created by me'], ['OVERDUE', 'Overdue'], ['TODAY', 'Due today'], ['RECURRING', 'Recurring']];
    if (deptsOf(u).length) scopes.splice(3, 0, ['DEPT', 'My departments']);
    const scopeLabel = isFullAccess(u) ? `${u.role} • All tasks` : (deptsOf(u).length ? `${u.role} • ${deptsOf(u).join(', ')}` : 'Created + Assigned');
    const sel = (key, list, allLabel, cur) => `<select class="flt ${cur !== 'ALL' ? 'on' : ''}" data-task-filter="${key}">${list.map(([v, l]) => `<option value="${E(v)}" ${cur === v ? 'selected' : ''}>${v === 'ALL' ? allLabel : E(l)}</option>`).join('')}</select>`;
    const people = [...new Set(vis.flatMap(t => assigneesOf(t)))].sort();
    const creators = [...new Set(vis.map(t => t.CREATE_BY).filter(Boolean))].sort();
    const fxOn = Object.keys(F.fx).filter(k => F.fx[k] && F.fx[k] !== 'ALL').length;
    const moreOn = ['taskPriority', 'taskAssignee', 'taskCreator', 'taskDue', 'taskFlag'].filter(k => F[k] !== 'ALL').length + fxOn + Object.keys(F.rng).filter(k => F.rng[k]).length;
    const rIn = (k, type, ph) => `<input class="input lv-in ${F.rng[k] ? 'on' : ''}" type="${type}" data-task-rng="${k}" value="${E(F.rng[k] || '')}" placeholder="${ph}" ${type === 'number' ? 'min="0" inputmode="numeric"' : ''}/>`;
    const quickDates = [['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This week'], ['month', 'This month'], ['last30', 'Last 30 days']];
    const anyOn = moreOn || F.taskScope !== 'ALL' || F.taskStatus !== 'ALL' || F.taskGroup !== 'ALL' || q;
    const stats = { open: filtered.filter(t => !isClosed(t)).length, over: filtered.filter(isOverdue).length, today: filtered.filter(t => dueBucket(t) === 'today').length, done: filtered.filter(t => t.STATUS === 'Completed').length };
    const dateOn = Object.keys(F.rng).filter(k => F.rng[k]).length;
    const extraOn = (F.taskCreator !== 'ALL' ? 1 : 0) + fxOn;
    const morePanel = state.listMore ? `<div class="card lv-panel stack-sm" style="padding:10px 12px;gap:8px;">
        <div class="row-between">
          <b style="font-size:12px;">Quick Filters</b>
          ${moreOn ? '<button type="button" class="btn btn-ghost" data-action="clear-task-filters" style="padding:2px 8px;font-size:10.5px;">✕ Clear</button>' : '<span class="hint" style="font-size:10.5px;">Tap below for dates &amp; more</span>'}
        </div>
        <div class="lv-grid" style="gap:6px;">
          ${sel('taskAssignee', [['ALL']].concat(people.map(x => [x, x])), '👤 Assigned: Anyone', F.taskAssignee)}
          ${sel('taskPriority', [['ALL']].concat(['Urgent', 'High', 'Medium', 'Low'].map(x => [x, x])), '⚡ Priority: Any', F.taskPriority)}
          ${sel('taskDue', [['ALL'], ['overdue', 'Overdue'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['week', 'Next 7 days'], ['later', 'Later'], ['nodate', 'No due date']], '⏰ Due: Any time', F.taskDue)}
          ${sel('taskFlag', [['ALL'], ['files', '📎 Has files'], ['nofiles', 'No files'], ['subopen', '☑ Sub-tasks pending'], ['subdone', '✅ All sub-tasks done'], ['reminded', '🔔 Reminder sent'], ['revised', '⏱ Deadline changed'], ['escalated', '⚠ Escalated'], ['recurring', '🔁 Recurring'], ['editopen', '✏ Edit open'], ['editlocked', '🔒 Edit locked'], ['multi', '👥 Many assignees'], ['mine', '👤 Assigned to me']], '🏳 Flags: Any', F.taskFlag)}
        </div>
        <details ${dateOn ? 'open' : ''} style="border:1px solid var(--border-subtle);border-radius:9px;padding:6px 9px;">
          <summary class="row-between" style="cursor:pointer;list-style:none;font-size:11.5px;font-weight:700;"><span>📅 Dates &amp; Task No</span><span class="hint">${dateOn ? dateOn + ' active' : 'Optional'}</span></summary>
          <div class="stack-sm" style="margin-top:8px;gap:6px;">
            <div class="hint" style="font-weight:700;">Created date</div>
            <div class="lv-grid">${rIn('cFrom', 'date', 'From')}${rIn('cTo', 'date', 'To')}</div>
            <div class="lv-qd">${quickDates.map(([k, l]) => `<button data-action="lv-qdate" data-key="c" data-val="${k}">${l}</button>`).join('')}</div>
            <div class="hint" style="font-weight:700;">Due date</div>
            <div class="lv-grid">${rIn('dFrom', 'date', 'From')}${rIn('dTo', 'date', 'To')}</div>
            <div class="lv-qd">${quickDates.map(([k, l]) => `<button data-action="lv-qdate" data-key="d" data-val="${k}">${l}</button>`).join('')}</div>
            <div class="hint" style="font-weight:700;">Task no range</div>
            <div class="lv-grid">${rIn('nFrom', 'number', 'From e.g. 300')}${rIn('nTo', 'number', 'To e.g. 320')}</div>
          </div>
        </details>
        <details ${extraOn ? 'open' : ''} style="border:1px solid var(--border-subtle);border-radius:9px;padding:6px 9px;">
          <summary class="row-between" style="cursor:pointer;list-style:none;font-size:11.5px;font-weight:700;"><span>🏷 More Fields</span><span class="hint">${extraOn ? extraOn + ' active' : 'Creator, Segment, Type…'}</span></summary>
          <div class="lv-grid" style="margin-top:8px;gap:6px;">
            ${sel('taskCreator', [['ALL']].concat(creators.map(x => [x, x])), '✍ Creator: Anyone', F.taskCreator)}
            ${formSelects().map(f => { const opts = [...new Set(String(f.options || '').split(',').map(s => s.trim()).filter(Boolean).concat(vis.map(t => t[f.key]).filter(Boolean)))]; const cur = F.fx[f.key] || 'ALL'; return `<select class="flt ${cur !== 'ALL' ? 'on' : ''}" data-task-fx="${E(f.key)}">${['ALL'].concat(opts).map(o => `<option value="${E(o)}" ${cur === o ? 'selected' : ''}>${o === 'ALL' ? E(f.label) + ': Any' : E(o)}</option>`).join('')}</select>`; }).join('')}
          </div>
        </details>
      </div>`.replace(/class="flt /g, 'class="select lv-sel ') : '';
    const viewPanel = state.listView ? `<div class="card lv-panel stack-sm">
        <div class="set-row"><span>Layout</span><div class="font-seg" style="width:auto;">${[['cards', '▦ Cards'], ['compact', '▤ Compact'], ['list', '☰ List']].map(([k, l]) => `<button data-action="lv-set" data-key="listView" data-val="${k}" class="${LP.view === k ? 'on' : ''}" style="padding:5px 9px;">${l}</button>`).join('')}</div></div>
        <div class="set-row"><span>Text size</span><div class="font-seg" style="width:auto;">${[[85, 'A−'], [100, 'A'], [115, 'A+'], [130, 'A++']].map(([k, l]) => `<button data-action="lv-set" data-key="listFont" data-val="${k}" class="${LP.font === k ? 'on' : ''}" style="padding:5px 9px;font-size:${Math.round(11 * k / 100)}px;">${l}</button>`).join('')}</div></div>
        <div class="set-row"><span>Sort by</span><div class="row" style="gap:5px;"><select class="select" data-lv-sort style="width:auto;padding:4px 8px;">${SORTS.map(([k, l]) => `<option value="${k}" ${LP.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button data-action="lv-dir" class="lv-btn on" title="Ascending / descending">${LP.dir === 'desc' ? '⬇ Desc' : '⬆ Asc'}</button></div></div>
        <div class="hint" style="margin-top:-4px;">⬆ Ascending = oldest / smallest / A first · ⬇ Descending = newest / biggest / Z first</div>
        <div class="set-row"><span>Completed / cancelled at the end</span>${sw('', F.closedLast !== false, 'data-lv-closed')}</div>
        ${LP.view !== 'list' ? `<div><label class="label">Show on ${LP.view === 'cards' ? 'cards' : 'compact rows'} <span class="hint">· tap to show / hide</span></label><div class="nf-chips">${allListFields().map(([k, l]) => `<label class="nf-chip ${LP.fields.includes(k) ? 'on' : ''}"><input type="checkbox" data-lv-field="${k}" ${LP.fields.includes(k) ? 'checked' : ''}/>${E(l)}</label>`).join('')}</div></div>` : ''}
        <div class="row" style="justify-content:flex-end;"><button data-action="lv-reset" class="btn btn-ghost" style="padding:4px 10px;font-size:11px;">↺ Default view</button></div>
      </div>` : '';
    // v9.6.0 SPEED: show 150 tasks at a time ("Show more"), so the list opens fast with thousands of tasks
    const pgSig = JSON.stringify([F.taskScope, F.taskStatus, F.taskGroup, F.taskPriority, F.taskAssignee, F.taskCreator, F.taskDue, F.taskFlag, F.taskSegment, F.rng, F.fx, q, LP.sort, LP.dir, LP.view]);
    if (state.taskPageSig !== pgSig) { state.taskPageSig = pgSig; state.taskPage = 1; }
    const shown = filtered.slice(0, TASK_PAGE * (state.taskPage || 1)); const left = filtered.length - shown.length;
    const more = left > 0 ? `<button type="button" class="btn btn-ghost" data-action="tasks-more" style="width:100%;margin-top:8px;">⬇ Show ${Math.min(left, TASK_PAGE)} more · ${left} left</button>` : '';
    const body = filtered.length === 0 ? `<div class="card" style="text-align:center;color:var(--text-muted);font-size:12px;padding:24px;">No tasks match your filters.</div>`
      : (LP.view === 'list' ? `<div class="card lv-list">${shown.map(listRow).join('')}</div>`
      : shown.map(t => taskCard(t, LP.view === 'compact', LP.fields)).join('')) + more;

    return `
      <div class="stack">
        <div class="search-wrap">${ICONS.search}<input id="task-search-input" class="input" value="${E(F.taskSearch)}" placeholder="Search tasks, assignee, note…" /></div>
        <div class="flt-row">
          ${sel('taskScope', scopes, 'All tasks', F.taskScope)}
          ${sel('taskStatus', statuses.map(s => [s, s === 'OPEN' ? 'Open (not done)' : s]), 'Any status', F.taskStatus)}
          ${groups.length > 2 ? sel('taskGroup', groups.map(g => [g, g]), 'All groups', F.taskGroup) : ''}
        </div>
        <div class="lv-bar">
          <button data-action="lv-more" class="lv-btn ${state.listMore ? 'on' : ''}">🔎 Filters${moreOn ? ` <b>${moreOn}</b>` : ''}</button>
          <button data-action="lv-view" class="lv-btn ${state.listView ? 'on' : ''}">⚙ View</button>
          ${(me() && (me().role === 'Admin' || me().role === 'Developer')) ? '<button data-action="open-bulk-import" class="lv-btn">📥 Import</button>' : ''}
          <span class="lv-quick">${[['A−', Math.max(85, LP.font - 15)], ['A+', Math.min(130, LP.font + 15)]].map(([l, v]) => `<button data-action="lv-set" data-key="listFont" data-val="${v}" title="Text size">${l}</button>`).join('')}</span>
        </div>
        ${window.getAvailableUpdate && window.getAvailableUpdate() ? `<div class="card row-between notif-done" data-action="open-app-update" style="padding:8px 10px;cursor:pointer;gap:8px;"><b style="font-size:12px;">🚀 New Update v${E(window.getAvailableUpdate().version)} available</b><span class="badge badge-emerald">Download ›</span></div>` : ''}
        <div class="hint" data-sync-times style="font-size:10.5px;padding:2px 4px;">${window.syncTimesHtml ? window.syncTimesHtml() : ''}</div>
        ${morePanel}${viewPanel}
        <div class="list-meta">
          <span title="${E(scopeLabel)}"><b>${filtered.length}</b> / ${vis.length} tasks${anyOn ? ` · <a href="#" data-action="clear-task-filters">clear</a>` : ''}</span>
          <span class="lv-stats"><i class="o">${stats.open} open</i>${stats.over ? `<i class="r">${stats.over} overdue</i>` : ''}${stats.today ? `<i class="a">${stats.today} today</i>` : ''}</span>
        </div>
        <div class="stack-sm lv-body" style="${LP.font !== 100 ? `zoom:${LP.font / 100};` : ''}">${body}</div>
        <button data-action="go-add-task" class="fab ${hasPerm('ADD') ? '' : 'locked'}">${hasPerm('ADD') ? ICONS.plus : ICONS.lock} Add Task</button>
      </div>`;
  };

  function listRow(t) {
    const id = E(t.TASK_ID);
    return `<div class="lv-row ${isOverdue(t) ? 'over' : ''} ${isClosed(t) ? 'done' : ''}" data-action="open-task" data-id="${id}">
      <span class="lv-dot ${statusCardClass(t.STATUS)}"></span>
      <div class="lv-main"><div class="lv-t"><b>${E(t.TASK_)}</b> ${E(t.TASK || 'Untitled')}</div>
      <div class="lv-s">👤 ${E(t.ASSIGN_TO || '-')} · ⏰ ${dueHtml(t)}${t.PRIORITY ? ` · ${E(t.PRIORITY)}` : ''}</div></div>
      <span class="badge ${statusBadge(t.STATUS)}">${E(t.STATUS)}</span>
    </div>`;
  }

  function taskCard(t, compact, fields) {
    fields = fields || LIST_DEFAULT;
    const has = k => fields.includes(k);
    const ew = getEditWindowInfo(t);
    const subs = appData.subtasks.filter(s => s.taskId === t.TASK_ID);
    const done = subs.filter(s => s.done).length;
    const last = lastActivity(t);
    const pr = taskProgress(t);
    const id = E(t.TASK_ID);
    const head = `
      <div class="row-between" style="align-items:flex-start;">
        <button data-action="open-task" data-id="${id}" style="background:none;border:none;color:inherit;text-align:left;cursor:pointer;padding:0;min-width:0;flex:1;">
          <div class="row" style="gap:5px;flex-wrap:wrap;">
            <span class="badge badge-blue">${E(t.TASK_)}</span>
            <span class="badge ${statusBadge(t.STATUS)}">${E(t.STATUS)}</span>
            ${t.recurrenceId ? '<span class="badge badge-purple">🔁 Recurring</span>' : ''}
            ${overdueBadge(t)}
          </div>
          <div style="font-size:15px;font-weight:800;margin-top:6px;">${E(t.TASK || 'Untitled')}</div>
        </button>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;">
          ${t.PRIORITY ? `<span class="badge ${priorityBadge(t.PRIORITY)}">${E(t.PRIORITY)}</span>` : ''}
          <span data-edit-timer="${id}" data-timer-mode="short" class="badge ${ew.timeOk ? 'badge-emerald' : 'badge-gray'}">${E(ew.short)}</span>
        </div>
      </div>`;
    if (compact) {
      return `<div class="task-card mini ${statusCardClass(t.STATUS)} ${isOverdue(t) ? 'overdue' : ''}" data-action="open-task" data-id="${id}">
        <div class="mini-top"><span class="mini-title">${E(t.TASK || 'Untitled')}</span>${t.PRIORITY ? `<span class="badge ${priorityBadge(t.PRIORITY)}">${E(t.PRIORITY)}</span>` : ''}</div>
        <div class="mini-meta"><span class="badge badge-blue">${E(t.TASK_)}</span><span class="badge ${statusBadge(t.STATUS)}">${E(t.STATUS)}</span>${t.recurrenceId ? '<span>🔁</span>' : ''}${overdueBadge(t)}${has('assign') ? `<span>👤 ${E(t.ASSIGN_TO || '-')}</span>` : ''}${has('due') ? `<span>⏰ ${dueHtml(t)}</span>` : ''}${has('subtasks') && subs.length ? `<span>☑ ${done}/${subs.length}</span>` : ''}${has('created') ? `<span>📅 ${E(fmtISTShort(t.createdAt))}</span>` : ''}${has('by') ? `<span>✍ ${E(t.CREATE_BY || '-')}</span>` : ''}${has('group') && t.GROUP ? `<span>🏷 ${E(t.GROUP)}</span>` : ''}${has('type') && t.TYPE ? `<span>${E(t.TYPE)}</span>` : ''}${has('reminders') && Number(t.reminderCount) ? `<span>🔔 ${Number(t.reminderCount)}</span>` : ''}${has('files') ? (n => n ? `<span>📎 ${n}</span>` : '')(appData.attachments.filter(a => a.taskId === t.TASK_ID).length) : ''}${fields.filter(k => k.indexOf('f:') === 0).map(k => t[k.slice(2)] ? `<span>${E(String(t[k.slice(2)]).slice(0, 40))}</span>` : '').join('')}</div>
        <div class="row" style="gap:5px;margin-top:4px;padding-top:5px;border-top:1px solid var(--border-subtle);flex-wrap:wrap;">
          <button type="button" data-action="open-task" data-id="${id}" class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;">✏ Edit</button>
          <button type="button" data-action="wa-send" data-id="${id}" class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;color:#25D366;border-color:rgba(37,211,102,.35);">💬 WhatsApp</button>
          ${typeof hasPerm === 'function' && hasPerm('DELETE') ? `<button type="button" data-action="delete-task" data-id="${id}" class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;color:#F87171;border-color:rgba(248,113,113,.35);">🗑 Delete</button>` : ''}
        </div>
      </div>`;
    }
    const kvs = [
      has('created') && kv('Created', E(fmtIST(t.createdAt))),
      has('by') && kv('Created by', E(t.CREATE_BY || '-')),
      has('assign') && kv('Assigned to', E(t.ASSIGN_TO || '-')),
      has('due') && kv('Due', dueHtml(t)),
      has('reminders') && kv('Reminder count', '🔔 ' + Number(t.reminderCount || 0)),
      has('revised') && kv('Timeline revised', '⏱ ' + revisedCount(t) + (revisedCount(t) === 1 ? ' time' : ' times')),
      has('group') && kv('Group', E(t.GROUP || '-')),
      has('type') && kv('Type', E(t.TYPE || '-')),
      has('files') && kv('Files', '📎 ' + appData.attachments.filter(a => a.taskId === t.TASK_ID).length),
      has('editwin') && kv('Edit', E(ew.short))
    ].concat(fields.filter(k => k.indexOf('f:') === 0).map(k => { const key = k.slice(2); const f = getPrimaryForm().fields.find(x => x.key === key); return t[key] ? kv(f ? f.label : key, E(t[key])) : ''; })).filter(Boolean);
    return `
      <div class="task-card ${statusCardClass(t.STATUS)} ${isOverdue(t) ? 'overdue' : ''}">
        ${head}
        ${kvs.length ? `<div class="kv-grid">${kvs.join('')}</div>` : ''}
        ${has('last') || has('progress') ? `<div class="row-between" style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${has('last') && last ? `Last: ${E(last.text)} · ${E(istYmd(last.at) === istYmd(Date.now()) ? fmtISTTime(last.at) : fmtISTShort(last.at))} IST` : ''}</span>
          ${has('progress') ? `<span style="flex-shrink:0;">Process ${pr}%</span>` : ''}
        </div>` : ''}
        ${has('progress') ? `<div class="progress-track"><div class="progress-fill" style="width:${pr}%;background:var(--emerald);"></div></div>` : ''}
        <div class="row-between" style="border-top:1px solid var(--border-subtle);padding-top:8px;flex-wrap:wrap;gap:6px;">
          ${has('subtasks') ? `<span style="font-size:11px;color:var(--text-muted);font-weight:600;">Sub-Tasks <strong style="color:var(--text-main);">${done}/${subs.length}</strong></span>` : '<span></span>'}
          <div class="row" style="gap:5px;flex-wrap:wrap;justify-content:flex-end;">
            <button type="button" data-action="open-history" data-id="${id}" class="btn btn-ghost" style="padding:4px 7px;font-size:11px;" title="History">🕘</button>
            <button type="button" data-action="send-reminder" data-id="${id}" class="btn btn-ghost" style="padding:4px 7px;font-size:11px;" title="Remind">🔔</button>
            <button type="button" data-action="wa-send" data-id="${id}" class="btn btn-ghost" style="padding:4px 8px;font-size:11px;color:#25D366;border-color:rgba(37,211,102,.35);" title="Send on WhatsApp">💬 WhatsApp</button>
            ${typeof hasPerm === 'function' && hasPerm('DELETE') ? `<button type="button" data-action="delete-task" data-id="${id}" class="btn btn-ghost" style="padding:4px 8px;font-size:11px;color:#F87171;border-color:rgba(248,113,113,.35);" title="Delete Task">🗑 Delete</button>` : ''}
            <button type="button" data-action="open-task" data-id="${id}" class="btn btn-primary" style="padding:4px 10px;font-size:11px;">✏ Edit</button>
          </div>
        </div>
      </div>`;
  }

  /* ---------------------------------------------------------------------------
     5. TASK HISTORY MODAL
     --------------------------------------------------------------------------- */
  const HFILTERS = [['ALL', 'All'], ['STATUS', 'Status'], ['DEADLINE', 'Deadline'], ['REMINDER', 'Reminders'], ['COMMENT', 'Comments'], ['ASSIGNED', 'Assignment'], ['EDITED', 'Edits']];
  function openHistory(taskId, filter) {
    const t = appData.tasks.find(x => x.TASK_ID === taskId);
    if (!t || !canSeeTask(t)) { showToast('You do not have access to this task.', 'error'); return; }
    filter = filter || 'ALL';
    const all = getVisibleHistory(taskId);
    const items = all.filter(h => filter === 'ALL' || h.type === filter || (filter === 'STATUS' && (h.type === 'CREATED' || h.type === 'ESCALATED')));
    const lastRem = appData.reminderHistory.find(r => r.taskId === taskId);
    openModal(`Task History · ${t.TASK_}`, `
      <div class="stack" style="gap:11px;">
        <div class="row-between"><div><div style="font-size:14px;font-weight:800;">${E(t.TASK || '')}</div><div class="hint">${E(t.ASSIGN_TO || '-')} · ${E(t.GROUP || '-')} · ${all.length} events</div></div>
          <button data-action="export-history" data-id="${E(taskId)}" class="btn btn-ghost" style="padding:5px 9px;">${ICONS.download} Export</button></div>
        <div class="chip-row">${HFILTERS.map(([k, l]) => `<button data-action="history-filter" data-id="${E(taskId)}" data-val="${k}" class="chip ${filter === k ? 'active' : ''}">${l}</button>`).join('')}</div>
        <div class="ist-note">ALL TIMES IN INDIAN STANDARD TIME (IST, UTC+05:30)</div>
        <div class="tl">${items.length ? items.map(h => `
          <div class="ti" style="--c:${HCOLOR[h.type] || 'var(--primary)'}">
            <div class="t">${E(fmtIST(h.at))}</div>
            <div class="h">${h.type === 'COMMENT' ? '💬 ' : ''}${E(h.type === 'COMMENT' ? 'Comment' : h.text)}</div>
            <div class="s">${h.type === 'COMMENT' ? `${E(h.by)}: “${E(h.text)}”` : `by ${E(h.by)}`}
              ${h.oldValue || h.newValue ? `<br>${E(h.oldValue || '—')} → <b style="color:var(--amber)">${E(h.newValue || '—')}</b>` : ''}
              ${h.reason ? `<br>Reason: “${E(h.reason)}”` : ''}${h.note ? `<br>${E(h.note)}` : ''}</div>
          </div>`).join('') : '<div class="hint">No events for this filter.</div>'}</div>
        <div class="card" style="background:var(--bg-input);padding:10px;">
          <div class="label">Key dates (IST)</div>
          <table class="tbl">
            <tr><td class="hint">Created</td><td>${E(fmtISTShort(t.createdAt))}</td><td class="hint">Assigned</td><td>${E(fmtISTShort(t.assignedAt))}</td></tr>
            <tr><td class="hint">Started</td><td>${E(fmtISTShort(t.startedAt))}</td><td class="hint">Completed</td><td>${E(fmtISTShort(t.completedAt))}</td></tr>
            <tr><td class="hint">Due</td><td>${dueHtml(t)}</td><td class="hint">Last remind</td><td>${E(fmtISTShort(t.lastReminderAt || (lastRem && lastRem.sentAt)))}</td></tr>
            <tr><td class="hint">Reminders</td><td>${Number(t.reminderCount || 0)}</td><td class="hint">Revised</td><td>${revisedCount(t)} times</td></tr>
          </table>
        </div>
        <form id="history-comment-form" data-tid="${E(taskId)}" class="row">
          <input name="comment" class="input" maxlength="500" placeholder="Add comment… use @Name to notify" required />
          <button type="submit" class="btn btn-primary">Post</button>
        </form>
      </div>`);
  }
  window.openHistory = openHistory;

  function exportHistory(taskId) {
    const t = appData.tasks.find(x => x.TASK_ID === taskId);
    const rows = [['AT_IST', 'TYPE', 'DETAIL', 'OLD', 'NEW', 'REASON', 'NOTE', 'BY']];
    getVisibleHistory(taskId).forEach(h => rows.push([fmtIST(h.at), h.type, h.text, h.oldValue || '', h.newValue || '', h.reason || '', h.note || '', h.by]));
    downloadFile(`history-${(t && t.TASK_) || taskId}.csv`, rows.map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8;');
  }

  /* ---------------------------------------------------------------------------
     6. ADD TASK: dynamic users/teams + recurrence card
     --------------------------------------------------------------------------- */
  function allowedGroupsForUser(u) {
    u = u || me(); if (!u || isFullAccess(u)) return null;
    const set = new Set([u.group].concat(u.groups || [], u.deptAccess || []).filter(g => g && g !== 'ALL'));
    return [...set];
  }
  function approvalCard() {
    const u = me();
    const active = appData.users.filter(x => !x.disabled && x.id !== (u && u.id));
    const hod = active.find(x => x.role === 'HOD' && x.group === (u && u.group)) || active.find(x => x.role === 'HOD' || x.role === 'Admin') || active[0];
    const ordered = active.slice().sort((a, b) => {
      const rank = r => r === 'HOD' ? 0 : r === 'Main Group' ? 1 : r === 'Admin' ? 2 : r === 'Developer' ? 3 : 4;
      return rank(a.role) - rank(b.role);
    });
    return `<div id="appr-card" class="card stack-sm" style="padding:10px 12px;">
      <div class="row-between"><div><div style="font-size:12px;font-weight:800;">✅ Needs Approval</div><div class="hint">Approver (HOD / Manager) approve karega tab activity aage pass hogi</div></div>${sw('_appr_on', false, 'id="appr-on"')}</div>
      <div id="appr-body" style="display:none;margin-top:4px;">
        <label class="label">Approver (HOD / Manager)</label>
        <select name="_approver" class="select">${ordered.map(x => `<option value="${E(x.fullName)}" ${hod && x.id === hod.id ? 'selected' : ''}>${E(x.fullName)} (${E(x.role)}${x.group && x.group !== 'ALL' ? ' · ' + E(x.group) : ''})</option>`).join('')}</select>
      </div>
    </div>`;
  }
  document.addEventListener('change', e => {
    if (e.target && e.target.id === 'appr-on') {
      const b = document.getElementById('appr-body');
      if (b) b.style.display = e.target.checked ? '' : 'none';
    }
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target;
    if (!f || f.id !== 'add-task-page-form') return;
    const on = document.getElementById('appr-on');
    const apprSel = f.querySelector('[name="_approver"]');
    if (on && on.checked && apprSel && apprSel.value) {
      const apprName = apprSel.value;
      const beforeIds = new Set(appData.tasks.map(x => x.TASK_ID));
      setTimeout(() => {
        const created = appData.tasks.find(x => !beforeIds.has(x.TASK_ID));
        if (!created) return;
        created.APPROVAL_REQ = 'YES';
        created.APPROVER = apprName;
        created.APPROVAL_STATUS = 'Pending Approval';
        created.STATUS = 'Pending Approval';
        created.updatedAt = Date.now();
        // Remove premature assignee notifications and send approval notification to Approver
        appData.notifications = appData.notifications.filter(n => !(n.taskId === created.TASK_ID && n.title === 'New task assigned'));
        if (typeof notifyUser === 'function') notifyUser(apprName, '✅ Approval needed', `By ${me().fullName} · For ${created.ASSIGN_TO || '-'}`, created);
        if (typeof addTaskHistory === 'function') addTaskHistory(created, 'ASSIGNED', `Sent for approval to ${apprName}`, {});
        saveData();
        showToast('Sent to ' + apprName + ' for approval ✓', 'success');
        render();
      }, 30);
    }
  }, true);
  const _addTask = window.renderPageAddTask;
  window.renderPageAddTask = function () {
    const ag = allowedGroupsForUser();
    const pf = getPrimaryForm();
    const gf = pf && pf.fields.find(f => f.key === 'GROUP');
    const savedOpts = gf ? gf.options : null;
    if (ag && ag.length && gf) gf.options = ag.join(',');
    let h;
    try { h = withAssignOptions(_addTask); } finally { if (gf && savedOpts !== null) gf.options = savedOpts; }
    const i = h.lastIndexOf('<button type="submit"');
    if (i > 0) h = h.slice(0, i) + approvalCard() + recurrenceCard() + h.slice(i);
    return h;
  };
  function recurrenceCard() {
    const today = istYmd(Date.now());
    const dow = dowOf(today);
    const names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const order = [1, 2, 3, 4, 5, 6, 0];
    return `
      <div id="rec-card" class="card stack-sm">
        <div class="row-between"><div><div style="font-size:12px;font-weight:800;">🔁 Repeat this task</div><div class="hint">New task is created automatically (IST)</div></div>${sw('_rec_on', false, 'id="rec-on"')}</div>
        <div class="rec-body stack-sm">
          <div><div class="label">Frequency</div><div class="seg">
            <label><input type="radio" name="_rec_freq" value="daily" checked/>Daily</label>
            <label><input type="radio" name="_rec_freq" value="weekly"/>Weekly</label>
            <label><input type="radio" name="_rec_freq" value="monthly"/>Monthly</label></div></div>
          <div class="grid-2">
            <div><label class="label">Start date</label><input type="date" name="_rec_start" value="${today}" class="input"/></div>
            <div><label class="label">Time (IST)</label><input type="time" name="_rec_time" value="09:30" class="input"/></div>
          </div>
          <div class="grid-2">
            <div><label class="label">Repeat every</label><div class="row"><input type="number" min="1" max="60" name="_rec_interval" value="1" class="input" style="width:70px;"/><span id="rec-unit" class="hint" style="font-size:12px;">day(s)</span></div></div>
            <div><label class="label">Due after</label><select name="_rec_due" class="select">${[[1, '1 hour'], [2, '2 hours'], [4, '4 hours'], [8, '8 hours'], [12, '12 hours'], [24, '1 day'], [48, '2 days'], [72, '3 days'], [168, '1 week']].map(([v, l]) => `<option value="${v}" ${v === 8 ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          </div>
          <div class="rec-weekly"><div class="label">On weekdays</div><div class="wd">${order.map(d => `<label><input type="checkbox" name="_rec_wd" value="${d}" ${d === dow ? 'checked' : ''}/>${names[d]}</label>`).join('')}</div></div>
          <div class="rec-monthly"><label class="label">Day of month</label><select name="_rec_mday" class="select">${Array.from({ length: 31 }, (_, k) => `<option value="${k + 1}" ${k + 1 === Number(today.slice(8, 10)) ? 'selected' : ''}>${k + 1}</option>`).join('')}<option value="last">Last day of month</option></select></div>
          <div><div class="label">Ends</div><div class="seg">
            <label><input type="radio" name="_rec_end" value="never" checked/>Never</label>
            <label><input type="radio" name="_rec_end" value="date"/>On date</label>
            <label><input type="radio" name="_rec_end" value="count"/>After N times</label></div>
            <div class="end-date" style="margin-top:6px;"><input type="date" name="_rec_end_date" class="input" value="${fromDayNum(dayNum(today) + 90)}"/></div>
            <div class="end-count" style="margin-top:6px;"><input type="number" min="1" max="999" name="_rec_end_count" class="input" value="10" placeholder="Number of repetitions"/></div>
          </div>
          <div class="row" style="gap:14px;flex-wrap:wrap;font-size:11.5px;">
            <label class="row"><input type="checkbox" name="_rec_skip_sun" ${S().skipSundayDefault !== false ? 'checked' : ''}/> Skip Sunday</label>
            <label class="row"><input type="checkbox" name="_rec_copy_sub" checked/> Copy sub-tasks</label>
          </div>
          <div class="hint">Assign user / group = the <b>Assign To</b> and <b>Group</b> fields above.</div>
          <div class="card" style="background:var(--bg-input);padding:10px;"><div class="label">Next auto-generated tasks</div><div id="rec-preview" class="stack-sm" style="gap:4px;font-size:11.5px;"></div></div>
        </div>
      </div>`;
  }
  function readRecRule(form) {
    const fd = new FormData(form);
    const freq = fd.get('_rec_freq') || 'daily';
    return {
      freq, interval: Math.max(1, Number(fd.get('_rec_interval') || 1)),
      weekdays: fd.getAll('_rec_wd').map(Number), monthDay: fd.get('_rec_mday') || '1',
      startDate: fd.get('_rec_start') || istYmd(Date.now()), time: fd.get('_rec_time') || '09:30',
      endType: fd.get('_rec_end') || 'never', endDate: fd.get('_rec_end_date') || '', endCount: Math.max(1, Number(fd.get('_rec_end_count') || 1)),
      dueAfterHours: Number(fd.get('_rec_due') || 8), skipSunday: fd.get('_rec_skip_sun') === 'on', copySubtasks: fd.get('_rec_copy_sub') === 'on', generated: 0
    };
  }
  function syncRecUi() {
    const card = document.getElementById('rec-card'); const form = document.getElementById('add-task-page-form');
    if (!card || !form) return;
    const r = readRecRule(form);
    const on = form.querySelector('[name="_rec_on"]').checked;
    card.className = `card stack-sm ${on ? 'rec-on' : ''} f-${r.freq} e-${r.endType}`;
    const unit = document.getElementById('rec-unit');
    if (unit) unit.textContent = r.freq === 'daily' ? 'day(s)' : r.freq === 'weekly' ? 'week(s)' : 'month(s)';
    const prev = document.getElementById('rec-preview');
    if (prev) {
      if (r.freq === 'weekly' && !r.weekdays.length) { prev.innerHTML = '<span class="hint">Select at least one weekday.</span>'; return; }
      const occ = previewOccurrences(r, 5);
      prev.innerHTML = occ.length ? occ.map(o => `<div class="row-between"><span>${E(fmtISTDay(o))} · ${E(fmtISTTime(o))}</span><span class="badge badge-gray">Due ${E(fmtISTShort(o + r.dueAfterHours * 3600000))}</span></div>`).join('')
        : '<span class="hint">No occurrences with these settings.</span>';
    }
  }

  /* ---------------------------------------------------------------------------
     7. TASK DETAILS: key dates, deadline reason, completion proof, files
     --------------------------------------------------------------------------- */
  const _details = window.renderPageDetails;
  window.renderPageDetails = function () {
    let h = withAssignOptions(_details);
    const vis = getVisibleTasks();
    const t = vis.find(x => x.TASK_ID === state.selectedTaskId);
    if (!t) return h;
    const ew = getEditWindowInfo(t);
    const can = ew.allowed && ew.timeOk;
    const dis = can ? '' : 'disabled';
    const proofs = appData.attachments.filter(a => a.taskId === t.TASK_ID && a.type === 'Completion Proof');
    // key dates: smart strip (max 2 rows, items chosen by Developer) + panel buttons (History · Files · Sub-tasks · Reminders · Deadline)
    const subs = appData.subtasks.filter(x => x.taskId === t.TASK_ID);
    const atts = appData.attachments.filter(a => a.taskId === t.TASK_ID);
    const rems = appData.reminderHistory.filter(r => r.taskId === t.TASK_ID);
    const kdHtml = keyDateItems(t).map(([k, v, sub, full]) => `<div class="kd" title="${E((full || k) + (sub ? ' · ' + sub : ''))}"><div class="k">${E(k)}</div><div class="v">${v}</div></div>`).join('');
    const keyCard = `
      <div class="card stack-sm kd-card">
        <div class="row-between"><strong style="font-size:12px;">Key Dates (IST)</strong>
          <span class="row" style="gap:5px;">${t.PRIORITY ? `<span class="badge ${priorityBadge(t.PRIORITY)}">${E(t.PRIORITY)}</span>` : ''}${overdueBadge(t)}${t.recurrenceId ? '<span class="badge badge-purple">🔁</span>' : ''}</span></div>
        <div class="kd-grid">${kdHtml}</div>
        <div class="kd-tools">
          <button type="button" data-action="open-history" data-id="${E(t.TASK_ID)}"><i>🕘</i>History</button>
          <button type="button" data-action="open-panel" data-val="files" data-id="${E(t.TASK_ID)}"><i>📎</i>Files<b>${atts.length}</b></button>
          <button type="button" data-action="open-panel" data-val="prog" data-id="${E(t.TASK_ID)}"><i>📈</i>Progress<b>${Number(t.PROGRESS || 0)}%</b></button>
          <button type="button" data-action="open-panel" data-val="subs" data-id="${E(t.TASK_ID)}"><i>☑</i>Sub-tasks<b>${subs.filter(x => x.done || x.status === 'Completed').length}/${subs.length}</b></button>
          <button type="button" data-action="open-panel" data-val="rem" data-id="${E(t.TASK_ID)}"><i>🔔</i>Reminders<b>${Number(t.reminderCount || 0)}</b></button>
          <button type="button" data-action="open-panel" data-val="dl" data-id="${E(t.TASK_ID)}"><i>⏱</i>Deadline<b>${revisedCount(t)}</b></button>
        </div>
      </div>`;
    const formStart = h.indexOf('<!-- Dynamic Task Fields Form -->');
    if (formStart > 0) h = h.slice(0, formStart) + keyCard + h.slice(formStart);
    // reason / completion inputs appear only when needed (due changed · status Completed)
    const extraInputs = `
      <div id="xtra-box" class="card stack-sm xtra" style="background:var(--bg-input);padding:10px;">
        <div class="x-reason"><label class="label">Deadline change reason ${S().requireDeadlineReason ? '<span class="hint">(required — Due Date/Time changed)</span>' : ''}</label>
          <input name="_DEADLINE_REASON" class="input" maxlength="200" placeholder="e.g. Tempo not available" ${dis}/></div>
        <div class="x-complete"><label class="label">Completion remark ${S().requireCompletionRemark ? '<span class="hint">(required)</span>' : ''}</label>
          <textarea name="COMPLETION_REMARK" rows="2" class="textarea" maxlength="500" placeholder="What was done?" ${dis}>${E(t.COMPLETION_REMARK || '')}</textarea></div>
        <div class="x-complete"><label class="label">Completion photo proof ${S().requireCompletionPhoto ? '<span class="hint">(required)</span>' : ''} · <span class="hint">${proofs.length} attached</span></label>
          <input type="file" id="proof-photo" accept="image/*" class="input" ${dis}/></div>
      </div>`;
    const btns = h.indexOf('<div class="grid-3" style="padding-top:6px;">');
    if (btns > 0) h = h.slice(0, btns) + extraInputs + h.slice(btns);
    h = h.replace('<form id="task-details-form"', `<form id="task-details-form" data-due0="${E((t.TIMELINE || '') + '|' + (t.TIMELINE ? (t.DUE_TIME || S().defaultDueTime) : ''))}"`);
    // one action row: Save · Print · Delete · WhatsApp · Link
    h = h.replace('<div class="grid-3" style="padding-top:6px;">', '<div class="act-row">');
    const del = h.indexOf('data-action="delete-task"');
    if (del > 0) {
      const end = h.indexOf('</button>', del) + 9;
      const gd = window.drivePreviewUrl(t.ATT_GOOGLE_LINK) || safeUrl(t.ATT_GOOGLE_LINK);
      h = h.slice(0, end)
        + `<button type="button" class="btn btn-wa" data-action="wa-send" data-id="${E(t.TASK_ID)}" data-act="whatsapp" title="Send on WhatsApp">WhatsApp</button>`
        + (gd ? `<a href="${E(gd)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" data-act="link">🔗 Link</a>` : '<button type="button" class="btn btn-ghost locked" disabled title="No Google Drive link" data-act="link">🔗 Link</button>')
        + h.slice(end);
    }
    // sub-tasks, attachments, reminders and quick links move into side panels
    const sIdx = h.indexOf('<!-- Integrated Sub-Tasks Card -->');
    const aIdx = h.indexOf('Task Attachments</strong>');
    const stackEnd = h.lastIndexOf('</div>');
    if (sIdx > 0 && aIdx > sIdx && stackEnd > aIdx) {
      const subsHtml = h.slice(sIdx, h.lastIndexOf('<div class="card stack-sm">', aIdx));
      h = h.slice(0, sIdx) + h.slice(stackEnd);
      PANEL.parts = { taskId: t.TASK_ID, prog: progressHtml(t), subs: subtasksHtml(t), files: filesCard(t), rem: remindersHtml(t, rems), dl: deadlineHtml(t, can) };
    }
    return h;
  };

  /* Key date items: Developer picks up to 6 in Settings › 🧭 Menu (3 per row → max 2 rows) */
  const KD_ITEMS = [['created', 'Created'], ['assigned', 'Assigned'], ['due', 'Due'], ['started', 'Started'], ['completed', 'Completed'], ['lastReminder', 'Last reminder'], ['reminders', 'Reminders'], ['revised', 'Timeline revised'], ['status', 'Status'], ['group', 'Group'], ['updated', 'Last updated']];
  window.KD_ITEMS = KD_ITEMS;
  const KD_DEFAULT = ['created', 'assigned', 'due', 'started', 'completed', 'reminders'];
  window.KD_DEFAULT = KD_DEFAULT;
  function keyDateItems(t) {
    const sel = (Array.isArray(S().keyDates) && S().keyDates.length ? S().keyDates : KD_DEFAULT).slice(0, 6);
    const sdt = v => fmtISTShort(v).replace(/ 0(\d:)/, ' $1').replace(' AM', 'am').replace(' PM', 'pm');
    // one row: date on line 1, time on line 2
    const two = v => { const x = sdt(v).replace(/([ap])m$/, '$1'), i = x.indexOf(' '); return i > 0 ? E(x.slice(0, i)) + '<br>' + E(x.slice(i + 1)) : E(x); };
    const f = v => v ? two(v) : '';
    const first = n => String(n || '').trim().split(/\s+/)[0];
    const map = {
      created: ['Create', f(t.createdAt), t.CREATE_BY ? 'by ' + t.CREATE_BY : '', 'Created'],
      assigned: ['Assign', t.ASSIGN_TO ? E(first(assigneesOf(t)[0] || '') + (assigneesOf(t).length > 1 ? ' +' + (assigneesOf(t).length - 1) : '')) + (t.assignedAt ? '<br>' + E(sdt(t.assignedAt).split(' ')[0]) : '') : '', (t.ASSIGN_TO || '') + (t.assignedAt ? ' · ' + sdt(t.assignedAt) : ''), 'Assigned to'],
      due: ['Due', t.TIMELINE ? `<span style="color:${isOverdue(t) ? 'var(--red)' : 'inherit'}">${two(taskDueMs(t))}</span>` : '', isOverdue(t) ? 'Overdue' : revisedCount(t) ? 'revised ' + revisedCount(t) + '×' : ''],
      started: ['Start', f(t.startedAt), '', 'Started'],
      completed: ['Done', f(t.completedAt), '', 'Completed'],
      lastReminder: ['Last rem.', f(t.lastReminderAt), '', 'Last reminder'],
      reminders: ['Remind', '🔔 ' + Number(t.reminderCount || 0), t.lastReminderAt ? 'last ' + sdt(t.lastReminderAt) : '', 'Reminders'],
      revised: ['Revised', '⏱ ' + revisedCount(t) + '×', '', 'Timeline revised'],
      status: ['Status', E(t.STATUS || ''), ''],
      group: ['Group', E(t.GROUP || ''), ''],
      updated: ['Updated', f(t.updatedAt), '', 'Last updated']
    };
    return sel.map(k => map[k]).filter(x => x && x[1]);
  }

  /* Side panels (like History): Files · Sub-tasks · Reminders · Deadline. Content refreshes after every render. */
  const PANEL = { parts: {} };
  const PANEL_TITLES = { prog: '📈 Progress & Completion', files: '📎 Files & Attachments', subs: '☑ Sub-Tasks', rem: '🔔 Reminders', dl: '⏱ Deadline Change' };
  function progressHtml(t) {
    const u = me();
    const list = Array.isArray(t.progressUpdates) ? t.progressUpdates : [];
    const curPct = Number(t.PROGRESS || 0);
    const isCreator = u && (t.CREATE_BY === u.fullName || u.role === 'Developer');
    const pendingReview = t.REVIEW_STATUS === 'Pending Review' && t.STATUS !== 'Completed';
    return `<div class="stack-sm">
      <div class="row-between">
        <div><b style="font-size:13px;">Current Progress: ${curPct}%</b><div class="hint">${t.REVIEW_STATUS ? 'Status: ' + E(t.REVIEW_STATUS) : 'Assignee updates progress with type & attachment'}</div></div>
        <span class="badge ${curPct >= 100 ? 'badge-emerald' : curPct >= 50 ? 'badge-blue' : 'badge-amber'}">${curPct}%</span>
      </div>
      <div style="height:6px;border-radius:99px;background:var(--border);overflow:hidden;"><div style="height:100%;width:${Math.min(100, curPct)}%;background:${curPct >= 100 ? '#10B981' : 'var(--accent)'};"></div></div>
      ${pendingReview && isCreator ? `<div class="card stack-sm" style="border-color:rgba(16,185,129,.55);background:rgba(16,185,129,.07);padding:10px;">
        <b style="font-size:12px;color:#10B981;">✅ 100% Progress Submitted — Creator Verification</b>
        <div class="hint">Check karein: sab okay hai to Complete karein, ya query likh kar Sub-Task me bhejein.</div>
        <button type="button" class="btn btn-primary" data-action="creator-verify-ok" data-id="${E(t.TASK_ID)}" style="background:#10B981;">✅ OK · Mark Task Completed</button>
        <div class="row" style="gap:6px;margin-top:4px;">
          <input id="creator-query-in" class="input" placeholder="Query / issue likhein (adds to Sub-Task)…" style="flex:1;padding:6px 8px;font-size:12px;"/>
          <button type="button" class="btn btn-danger" data-action="creator-raise-query" data-id="${E(t.TASK_ID)}" style="padding:6px 10px;font-size:11.5px;">❓ Query</button>
        </div>
      </div>` : ''}
      ${t.STATUS !== 'Completed' ? `<form id="progress-update-form" data-tid="${E(t.TASK_ID)}" class="card stack-sm" style="padding:10px;">
        <div class="label" style="margin:0;">＋ Add Progress Update</div>
        <div class="row" style="gap:5px;flex-wrap:wrap;">
          ${[25, 50, 75, 100].map(v => `<button type="button" class="btn btn-ghost" data-action="prog-quick-pct" data-val="${v}" style="padding:3px 9px;font-size:11px;">${v}%</button>`).join('')}
        </div>
        <div class="grid-2">
          <div><label class="label">Progress % *</label><input type="number" name="pct" id="prog-pct-in" min="0" max="100" value="${curPct}" required class="input"/></div>
          <div><label class="label">Update Type *</label><select name="type" class="select">
            <option value="Work Update">Work Update</option>
            <option value="Sample Ready">Sample Ready</option>
            <option value="Dispatch Ready">Dispatch Ready</option>
            <option value="Issue / Query">Issue / Query</option>
            <option value="Final Completion">Final Completion</option>
          </select></div>
        </div>
        <div><label class="label">Remark / Detail</label><textarea name="note" rows="2" class="textarea" placeholder="Kya kaam hua ya kya query hai…" maxlength="500"></textarea></div>
        <div><label class="label">Attachment (optional)</label><input type="file" id="prog-file" class="input"/></div>
        <button type="submit" class="btn btn-primary">📈 Save Progress Update</button>
      </form>` : '<div class="hint">✅ Task is already Completed.</div>'}
      <div class="label" style="margin-top:4px;">Progress Updates (${list.length})</div>
      ${list.map(p => `<div class="card stack-sm" style="padding:8px 10px;gap:4px;">
        <div class="row-between">
          <span class="row" style="gap:5px;"><span class="badge ${p.pct >= 100 ? 'badge-emerald' : 'badge-blue'}">${Number(p.pct || 0)}%</span><span class="badge badge-gray">${E(p.type || 'Update')}</span></span>
          <span class="hint" style="font-size:10.5px;">${E(fmtISTShort(p.at))}</span>
        </div>
        ${p.note ? `<div style="font-size:12px;">${E(p.note)}</div>` : ''}
        <div class="row-between" style="font-size:10.5px;"><span class="hint">👤 ${E(p.by || '-')}</span>${p.attName ? `<span class="badge badge-gray">📎 ${E(p.attName)}</span>` : ''}</div>
      </div>`).join('') || '<div class="hint">No progress updates yet.</div>'}
    </div>`;
  }
  function subtasksHtml(t) {
    const subs = appData.subtasks.filter(x => x.taskId === t.TASK_ID);
    const done = subs.filter(x => x.done || x.status === 'Completed').length;
    return `<div class="stack-sm">
      <div class="row-between"><strong style="font-size:12.5px;">Sub-Tasks (${done}/${subs.length} done)</strong><span class="hint">${subs.length ? Math.round((done / subs.length) * 100) + '%' : ''}</span></div>
      <form id="clean-subtask-form" data-tid="${E(t.TASK_ID)}" class="card stack-sm" style="padding:10px;">
        <div><label class="label">Sub-Task Title *</label><input name="title" class="input" required maxlength="160" placeholder="Enter sub-task or query…"/></div>
        <div class="grid-2">
          <div><label class="label">Status</label><select name="status" class="select"><option value="Pending">Pending</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select></div>
          <div><label class="label">Target Date</label><input type="date" name="date" class="input" value="${E(t.TIMELINE || istYmd(Date.now()))}"/></div>
        </div>
        <button type="submit" class="btn btn-primary">＋ Add Sub-Task</button>
      </form>
      ${subs.map(s => {
        const isDone = !!(s.done || s.status === 'Completed');
        return `<div class="card row-between" style="padding:8px 10px;gap:8px;">
          <label class="row" style="gap:8px;flex:1;min-width:0;cursor:pointer;">
            <input type="checkbox" data-action="sub-toggle" data-id="${E(s.id)}" ${isDone ? 'checked' : ''}/>
            <div style="min-width:0;flex:1;">
              <div style="font-size:12px;font-weight:600;${isDone ? 'text-decoration:line-through;opacity:.65;' : ''}">${E(s.title)}</div>
              <div class="hint" style="font-size:10.5px;">${E(s.status || (isDone ? 'Completed' : 'Pending'))}${s.date ? ' · 📅 ' + E(s.date) : ''}</div>
            </div>
          </label>
          <button type="button" class="btn btn-ghost" data-action="sub-del" data-id="${E(s.id)}" style="padding:4px 7px;font-size:11px;color:#F87171;" title="Delete">🗑</button>
        </div>`;
      }).join('') || '<div class="hint">No sub-tasks yet.</div>'}
    </div>`;
  }
  function openPanel(kind, taskId) {
    if (state.selectedTaskId !== taskId || !PANEL.parts[kind]) { state.selectedTaskId = taskId; window.renderPageDetails(); }
    const t = appData.tasks.find(x => x.TASK_ID === taskId);
    openModal(`${PANEL_TITLES[kind]} · ${t ? t.TASK_ : ''}`, `<div data-panel="${kind}">${PANEL.parts[kind] || ''}</div>`);
  }
  function refreshPanel() {
    const el = document.querySelector('#modal-root [data-panel]');
    if (!el || state.screen !== 'details' || PANEL.parts.taskId !== state.selectedTaskId || (window.taskooPanelEditing && window.taskooPanelEditing())) return;
    const html = PANEL.parts[el.dataset.panel]; if (html != null) el.innerHTML = html;
  }
  window.refreshTaskPanel = refreshPanel;
  function remindersHtml(t, rems) {
    return `<div class="stack-sm">
      <div class="row-between"><div class="hint">Sent <b>${Number(t.reminderCount || 0)}</b> time(s)${t.lastReminderAt ? ' · last ' + E(fmtIST(t.lastReminderAt)) + ' IST' : ''}</div>
        <button type="button" data-action="send-reminder" data-id="${E(t.TASK_ID)}" class="btn btn-primary" style="padding:6px 11px;">🔔 Send Reminder</button></div>
      ${rems.map(r => `<div class="pl-row"><span>🔔 #${Number(r.count || 0)} ${r.auto ? '<span class="badge badge-gray">Auto</span>' : ''}</span><span class="hint">${E(fmtIST(r.sentAt))} · ${E(r.sentBy || '')}</span></div>`).join('') || '<div class="hint">No reminders sent yet.</div>'}
    </div>`;
  }
  function deadlineHtml(t, can) {
    const changes = appData.timelineHistory.filter(x => x.taskId === t.TASK_ID);
    const req = S().requireDeadlineReason;
    const dis = can && hasPerm('EDIT') ? '' : 'disabled';
    return `<form id="deadline-form" data-id="${E(t.TASK_ID)}" class="stack-sm">
        <div class="row-between"><div class="hint">Current due</div><div style="font-weight:800;">${t.TIMELINE ? dueHtml(t) : '—'}</div></div>
        <div class="grid-2">
          <div><label class="label">New due date</label><input type="date" name="d" class="input" value="${E(t.TIMELINE || istYmd(Date.now()))}" required ${dis}/></div>
          <div><label class="label">New due time (IST)</label><input type="time" name="tm" class="input" value="${E(t.DUE_TIME || S().defaultDueTime || '18:00')}" required ${dis}/></div>
        </div>
        <div><label class="label">Deadline change reason ${req ? '<span class="hint">(required)</span>' : ''}</label>
          <input name="reason" class="input" maxlength="200" placeholder="e.g. Tempo not available" ${req ? 'required' : ''} ${dis}/></div>
        <button type="submit" class="btn btn-primary" ${dis}>⏱ Change deadline</button>
        ${dis ? '<div class="hint">🔒 Editing is locked for this task.</div>' : ''}
      </form>
      <div class="label" style="margin-top:10px;">Deadline changes (${changes.length})</div>
      ${changes.map(x => `<div class="pl-row dl"><div>${E(x.oldDate || '—')} → <b>${E(x.newDate)}</b>${x.reason ? `<div class="hint">“${E(x.reason)}”</div>` : ''}</div><span class="hint">${E(fmtISTShort(x.changedAt))} · ${E(x.changedBy || '')}</span></div>`).join('') || '<div class="hint">No deadline changes recorded.</div>'}`;
  }
  // show the reason box only when due date/time changed, completion inputs only when Status = Completed
  function syncXtra() {
    const f = document.getElementById('task-details-form'); const box = document.getElementById('xtra-box');
    if (!f || !box) return;
    const d = f.querySelector('[name="TIMELINE"]'), tm = f.querySelector('[name="DUE_TIME"]'), st = f.querySelector('[name="STATUS"]');
    const now = (d ? d.value : '') + '|' + (d && d.value ? (tm && tm.value ? tm.value : S().defaultDueTime) : '');
    const due0 = f.dataset.due0 || '';
    box.classList.toggle('r', !!(due0.split('|')[0] && now !== due0));
    box.classList.toggle('c', !!(st && st.value === 'Completed'));
  }
  window.syncTaskXtra = syncXtra;
  document.addEventListener('input', e => { if (e.target.form && e.target.form.id === 'task-details-form') syncXtra(); }, true);
  document.addEventListener('change', e => { if (e.target.form && e.target.form.id === 'task-details-form') syncXtra(); }, true);

  /** One attachment row: thumbnail · name · Preview / Copy link / Open */
  function fileRow(a) {
    const pv = window.drivePreviewUrl(a.driveFileId || a.url);
    const isImg = /^image\//.test(a.mime || '') || /\.(jpe?g|png|webp|gif)$/i.test(a.title || '') || a.type === 'Completion Proof';
    const thumb = a.localPreview ? a.localPreview : (isImg && a.driveFileId ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(a.driveFileId) + '&sz=w120' : '');
    const icon = isImg ? '🖼' : /\.pdf$/i.test(a.title || '') ? '📄' : /\.(xlsx?|csv)$/i.test(a.title || '') ? '📊' : /\.(docx?)$/i.test(a.title || '') ? '📝' : '📎';
    const link = pv || safeUrl(a.url);
    return `<div class="file-row">
        <button type="button" class="file-thumb" ${pv || a.localPreview ? `data-action="preview-file" data-id="${E(a.id)}"` : ''} title="Preview">${thumb ? `<img src="${E(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode('${icon}'))"/>` : icon}</button>
        <div style="min-width:0;flex:1;">
          <div style="font-size:11.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${E(a.title)}">${E(a.label || a.title)}</div>${a.note ? `<div class="hint" style="font-size:10.5px;">📝 ${E(a.note)}</div>` : ''}
          <div class="hint" style="font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><span class="badge ${a.type === 'Completion Proof' ? 'badge-emerald' : 'badge-gray'}" style="margin-right:4px;">${E(a.type)}</span>${E(a.owner || '')} · ${E(fmtISTShort(a.addedAt))}${link ? ` · <a href="${E(link)}" target="_blank" rel="noopener" class="mono">${E(link.replace('https://', ''))}</a>` : ''}</div>
        </div>
        <span class="row file-acts" style="gap:3px;flex-shrink:0;">
          <button type="button" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;" data-action="wa-file" data-id="${E(a.id)}" title="Send on WhatsApp">💬</button>
          ${window.canEditFile && window.canEditFile(a) ? `<button type="button" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;" data-action="att-edit" data-id="${E(a.id)}" title="Edit name / note">✏️</button><button type="button" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;color:#F87171;" data-action="att-del" data-id="${E(a.id)}" title="Delete">🗑</button>` : ''}</span>
        ${a.pendingUpload && window.pendingUploadOf && window.pendingUploadOf(a.id) ? `<span class="row" style="gap:3px;flex-shrink:0;"><span class="badge badge-amber">Uploading…</span><button type="button" class="btn btn-ghost" style="padding:3px 6px;font-size:11px;" data-action="retry-uploads" title="Retry upload now">↻</button></span>` : (a.pendingUpload || (a.uploadError && !link)) ? `<span class="row" style="gap:4px;flex-shrink:0;"><span class="badge badge-red" title="${E(a.uploadError || 'Upload interrupted — re-upload file')}">⚠ ${E((a.uploadError || 'Upload interrupted').slice(0, 22))}</span><label class="btn btn-primary" style="padding:3px 8px;font-size:10.5px;cursor:pointer;">⬆ Re-upload<input type="file" data-reupload-att="${E(a.id)}" style="display:none;"/></label></span>` : link ? `<span class="row" style="gap:3px;flex-shrink:0;">
            ${pv ? `<button type="button" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;" data-action="preview-file" data-id="${E(a.id)}" title="Preview">👁</button>` : ''}
            <button type="button" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;" data-action="copy-file-link" data-id="${E(a.id)}" title="Copy link">🔗</button>
            <a href="${E(link)}" target="_blank" rel="noopener" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;text-decoration:none;" title="Open">${ICONS.external}</a></span>` : '<span class="hint">No link</span>'}
      </div>`;
  }
  window.attachmentLink = a => window.drivePreviewUrl(a.driveFileId || a.url) || safeUrl(a.url) || '';
  function filesCard(t) {
    const atts = appData.attachments.filter(a => a.taskId === t.TASK_ID);
    return `
      <div class="stack-sm">
        <div class="row-between" style="flex-wrap:wrap;gap:6px;"><strong style="font-size:12px;">📎 Files & Attachments (${atts.length})</strong>
          <span class="row" style="gap:5px;flex-wrap:wrap;"><label class="btn btn-primary" style="padding:5px 10px;cursor:pointer;">⬆ Upload files<input type="file" id="task-file-upload" data-tid="${E(t.TASK_ID)}" multiple style="display:none"/></label><button type="button" data-action="open-add-attachment" class="btn btn-ghost" style="padding:5px 9px;">${ICONS.plus} Link</button>${atts.length ? `<button type="button" data-action="wa-files-task" data-id="${E(t.TASK_ID)}" class="btn btn-ghost" style="padding:5px 9px;color:#25D366;">💬 WhatsApp</button>` : ''}</span></div>
        <div class="hint">Photo, PDF, Excel, Word… pick many at once. ✏️ edit name · 🗑 delete · 💬 send on WhatsApp.</div>
        ${atts.map(fileRow).join('') || '<span class="hint">No files yet. Uploads go straight into Google Drive › Task Attachments, named ' + E((t.TASK_ || 'TASK') + '_yyyy-mm-dd_hh-mm-ss') + '</span>'}
      </div>`;
  }

  /* ---------------------------------------------------------------------------
     8. MY DAY
     --------------------------------------------------------------------------- */
  function renderMyDay() {
    const u = me(); const now = Date.now(); const today = istYmd(now);
    const vis = getVisibleTasks();
    const mine = isFullAccess(u) ? vis : vis;
    const overdue = mine.filter(isOverdue);
    const dueToday = mine.filter(t => t.TIMELINE === today && !isClosed(t) && !isOverdue(t));
    const upcoming = mine.filter(t => { const d = taskDueMs(t); return d && !isClosed(t) && d > now && t.TIMELINE !== today && d - now < 7 * 86400000; });
    const doneWeek = mine.filter(t => t.completedAt && now - t.completedAt < 7 * 86400000);
    const escalated = mine.filter(t => t.escalatedAt && !isClosed(t));
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date()));
    const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const admin = isFullAccess(u);
    const list = (arr, empty) => arr.slice(0, 6).map(t => `<div class="row-between" style="padding:6px 0;border-bottom:1px solid var(--border-subtle);font-size:11.5px;">
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><span class="badge badge-blue">${E(t.TASK_)}</span> ${E(t.TASK || '')}</span>
        <span class="row" style="gap:5px;flex-shrink:0;"><span class="hint">${E(fmtISTShort(taskDueMs(t)))}</span><button data-action="open-task" data-id="${E(t.TASK_ID)}" class="btn btn-ghost" style="padding:3px 8px;font-size:11px;">Open</button></span></div>`).join('') || `<div class="hint">${empty}</div>`;
    const pend = window.syncDirtyCount ? syncDirtyCount() : 0;
    const upl = window.pendingUploadCount ? pendingUploadCount() : 0;
    return `
      <div class="stack">
        <div class="hint" style="font-size:11.5px;">${E(fmtISTDay(now))} · ${greet}, ${E(u.fullName.split(' ')[0])}</div>
        <div class="grid-2">
          <button class="stat" data-action="myday-filter" data-val="OVERDUE" style="border-color:rgba(239,68,68,.45)"><div class="n" style="color:var(--red)">${overdue.length}</div><div class="l">OVERDUE</div></button>
          <button class="stat" data-action="myday-filter" data-val="TODAY" style="border-color:rgba(245,158,11,.45)"><div class="n" style="color:var(--amber)">${dueToday.length}</div><div class="l">DUE TODAY</div></button>
          <button class="stat" data-action="myday-filter" data-val="ALL"><div class="n" style="color:#93C5FD">${upcoming.length}</div><div class="l">UPCOMING (7 DAYS)</div></button>
          <button class="stat" data-action="myday-filter" data-val="DONE"><div class="n" style="color:var(--emerald)">${doneWeek.length}</div><div class="l">DONE THIS WEEK</div></button>
        </div>
        ${escalated.length ? `<div class="card stack-sm" style="border-left:3px solid var(--red);">
          <div class="row-between"><strong>⚠ Auto-escalation</strong><span class="badge badge-red">${escalated.length} task${escalated.length > 1 ? 's' : ''}</span></div>
          ${escalated.slice(0, 4).map(t => `<div class="hint" style="font-size:11px;">${E(t.TASK_)} overdue → escalated at ${E(fmtISTShort(t.escalatedAt))} IST</div>`).join('')}</div>` : ''}
        <div class="card stack-sm"><strong style="font-size:12px;">Overdue</strong>${list(overdue, 'Nothing overdue 🎉')}</div>
        <div class="card stack-sm"><strong style="font-size:12px;">Due today</strong>${list(dueToday, 'No tasks due today.')}</div>
        <div class="card stack-sm">
          <div class="row-between"><strong style="font-size:12px;">Auto reminder schedule</strong>${admin ? '' : '<span class="badge badge-gray">Set by Admin</span>'}</div>
          <div class="set-row"><span>1 day before due</span>${sw('', S().remind1Day, `data-setting="remind1Day" ${admin ? '' : 'disabled'}`)}</div>
          <div class="set-row"><span>1 hour before due</span>${sw('', S().remind1Hour, `data-setting="remind1Hour" ${admin ? '' : 'disabled'}`)}</div>
          <div class="set-row"><span>Every 4h after overdue</span>${sw('', S().remindOverdue4h, `data-setting="remindOverdue4h" ${admin ? '' : 'disabled'}`)}</div>
          <div class="set-row"><span>Escalate to HOD after</span><span class="badge badge-amber">${Number(S().escalateHours || 24)} h overdue</span></div>
        </div>
        <div class="card row-between" style="padding:10px 12px;">
          <span style="font-size:12px;">${isOnline() ? '📶 Online' : '📴 Offline'} · ${isSyncConfigured() ? `${pend} change${pend === 1 ? '' : 's'} waiting to sync${upl ? ` · ${upl} file${upl > 1 ? 's' : ''} to upload` : ''}` : 'Google Sheet not connected'}</span>
          <span data-sync-badge>${syncBadgeHtml()}</span>
        </div>
        <button data-action="go-add-task" class="fab ${hasPerm('ADD') ? '' : 'locked'}">${hasPerm('ADD') ? ICONS.plus : ICONS.lock} Add Task</button>
      </div>`;
  }

  /* ---------------------------------------------------------------------------
     9. RECURRING TASKS SCREEN
     --------------------------------------------------------------------------- */
  function renderRecurring() {
    const u = me();
    const rules = appData.recurrences.filter(r => isFullAccess(u) || r.createdBy === u.fullName || assigneeMatches(r.template || {}, u) || deptsOf(u).includes((r.template || {}).GROUP));
    return `
      <div class="stack">
        <div class="card" style="font-size:11.5px;color:var(--text-muted);">Create a recurring task from <b>Add Task → Repeat this task</b>. The app creates each task automatically at the scheduled IST time (the app must be opened, or any synced device running).</div>
        ${rules.length ? rules.map(r => {
          const canEdit = isFullAccess(u) || r.createdBy === u.fullName;
          const status = r.finished ? '<span class="badge badge-gray">Finished</span>' : r.active ? '<span class="badge badge-emerald">Active</span>' : '<span class="badge badge-amber">Paused</span>';
          const tasks = appData.tasks.filter(t => t.recurrenceId === r.id).length;
          return `<div class="card stack-sm">
            <div class="row-between"><div style="min-width:0;"><div style="font-size:14px;font-weight:800;">${E(r.title)}</div><div class="hint">${E(describeRule(r))}</div></div>${status}</div>
            <div class="kv-grid">
              ${kv('Next run', r.nextRunAt && r.active ? E(fmtIST(r.nextRunAt)) : '—')}
              ${kv('Generated', String(r.generated || 0) + ' (' + tasks + ' open in app)')}
              ${kv('Assign to', E((r.template || {}).ASSIGN_TO || '-'))}
              ${kv('Due after', r.dueAfterHours + ' h')}
              ${kv('Created by', E(r.createdBy || '-'))}
              ${kv('Created', E(fmtIST(r.createdAt)))}
            </div>
            <div class="row" style="justify-content:flex-end;gap:6px;">
              <button data-action="rec-view" data-id="${E(r.id)}" class="btn btn-ghost" style="padding:5px 9px;">View tasks</button>
              ${canEdit && !r.finished ? `<button data-action="rec-toggle" data-id="${E(r.id)}" class="btn btn-ghost" style="padding:5px 9px;">${r.active ? '⏸ Pause' : '▶ Resume'}</button>` : ''}
              ${canEdit ? `<button data-action="rec-delete" data-id="${E(r.id)}" class="btn btn-danger" style="padding:5px 9px;">${ICONS.trash}</button>` : ''}
            </div></div>`;
        }).join('') : '<div class="card" style="text-align:center;color:var(--text-muted);padding:24px;">No recurring tasks yet.</div>'}
        <button data-action="go-add-task" class="fab ${hasPerm('ADD') ? '' : 'locked'}">${ICONS.plus} New Recurring Task</button>
      </div>`;
  }

  /* ---------------------------------------------------------------------------
     10. FORM ENTRIES (records for secondary dynamic forms → own Sheet tab)
     --------------------------------------------------------------------------- */
  function fieldInput(f, val, disabled) {
    if (f.show === false) return '';
    const role = me().role;
    if (Array.isArray(f.viewRoles) && f.viewRoles.length && !f.viewRoles.includes(role)) return '';
    const canEdit = !Array.isArray(f.editRoles) || !f.editRoles.length || f.editRoles.includes(role);
    const dis = (disabled || f.readOnly || !canEdit) ? 'disabled' : '';
    const req = f.required ? 'required' : '';
    const name = E(f.key);
    const span = (f.type === 'textarea' || f.width === 'full') ? 'col-span-full' : '';
    const label = `<label class="label">${E(f.label)}${f.required ? ' *' : ''}</label>`;
    const help = f.helpText ? `<div class="hint">${E(f.helpText)}</div>` : '';
    val = val === undefined || val === null ? (f.defaultValue || '') : val;
    const opts = String(f.options || '').split(',').map(s => s.trim()).filter(Boolean);
    if (f.key === 'ASSIGN_TO' && window.multiAssignInput && S().multiAssign !== false) return window.multiAssignInput(f, val, dis, span, label, help);
    if (f.type === 'select') return `<div class="${span}">${label}<select name="${name}" class="select" ${req} ${dis}><option value="">Select...</option>${opts.map(o => `<option ${o === val ? 'selected' : ''}>${E(o)}</option>`).join('')}</select>${help}</div>`;
    if (f.type === 'radio') return `<div class="${span}">${label}<div class="row" style="flex-wrap:wrap;gap:10px;">${opts.map(o => `<label class="row"><input type="radio" name="${name}" value="${E(o)}" ${o === val ? 'checked' : ''} ${req} ${dis}/> ${E(o)}</label>`).join('')}</div>${help}</div>`;
    if (f.type === 'textarea') return `<div class="${span || 'col-span-full'}">${label}<textarea name="${name}" rows="3" class="textarea" maxlength="${Number(f.length || 1000)}" ${req} ${dis}>${E(val)}</textarea>${help}</div>`;
    if (f.type === 'checkbox') return `<div class="${span}"><label class="row"><input type="checkbox" name="${name}" value="Yes" ${val === 'Yes' || val === 'on' || val === true ? 'checked' : ''} ${dis}/> ${E(f.label)}</label>${help}</div>`;
    if (f.type === 'file' || f.type === 'image') return `<div class="${span}">${label}${val ? `<div class="hint">Current: ${safeUrl(val) ? `<a href="${E(safeUrl(val))}" target="_blank">open file</a>` : E(val)}</div>` : ''}<input type="file" data-upload-field="${name}" ${f.type === 'image' ? 'accept="image/*"' : ''} class="input" ${dis}/>${help}</div>`;
    const tp = ['number', 'date', 'time', 'datetime-local', 'url', 'email', 'tel', 'color', 'range'].includes(f.type) ? f.type : 'text';
    return `<div class="${span}">${label}<input type="${tp}" name="${name}" value="${E(val)}" class="input" ${f.min !== null && f.min !== undefined && f.min !== '' ? `min="${E(f.min)}"` : ''} ${f.max !== null && f.max !== undefined && f.max !== '' ? `max="${E(f.max)}"` : ''} ${f.pattern ? `pattern="${E(f.pattern)}"` : ''} ${tp === 'text' ? `maxlength="${Number(f.length || 200)}"` : ''} ${req} ${dis}/>${help}</div>`;
  }
  window.fieldInput = fieldInput;

  function renderFormEntries() {
    const forms = appData.forms.filter(f => !f.isPrimary);
    if (!forms.length) return `<div class="card stack" style="text-align:center;padding:24px;"><div style="color:var(--text-muted);">No secondary forms yet.</div>${isFullAccess() ? '<button data-action="go-screen" data-screen="settings" class="btn btn-primary">Create a form in Form & Field Settings</button>' : ''}</div>`;
    const sel = forms.find(f => f.id === state.entryFormId) || forms[0];
    state.entryFormId = sel.id;
    const u = me();
    const visIds = new Set(getVisibleTasks().map(t => t.TASK_ID));
    const recs = appData.formRecords.filter(r => r.formId === sel.id && (isFullAccess(u) || r.createdBy === u.fullName || (r.taskId && visIds.has(r.taskId))))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const shown = sel.fields.filter(f => f.show !== false).slice(0, 3);
    return `
      <div class="stack">
        <div class="card stack-sm">
          <label class="label" style="margin:0;">Form</label>
          <select id="entry-form-select" class="select">${forms.map(f => `<option value="${E(f.id)}" ${f.id === sel.id ? 'selected' : ''}>${E(f.name)}</option>`).join('')}</select>
          <div class="hint">Sheet tab: <b class="mono">${E(sel.sheetTab || '-')}</b> · ${sel.fields.length} fields → ${sel.fields.length} columns</div>
        </div>
        <div class="stack-sm">${recs.length ? recs.map(r => `
          <div class="card stack-sm" style="padding:11px;">
            <div class="row-between"><span class="badge badge-blue">${E(r.id)}</span><span class="hint">${E(fmtISTShort(r.createdAt))} · ${E(r.createdBy || '')}</span></div>
            ${shown.map(f => `<div class="row-between" style="font-size:12px;"><span class="hint">${E(f.label)}</span><b>${E((r.values || {})[f.key] || '—')}</b></div>`).join('')}
            ${r.taskId ? `<div class="hint">Linked task: ${E((appData.tasks.find(t => t.TASK_ID === r.taskId) || {}).TASK_ || r.taskId)}</div>` : ''}
            <div class="row" style="justify-content:flex-end;gap:6px;"><button data-action="edit-entry" data-id="${E(r.id)}" class="btn btn-ghost" style="padding:4px 10px;">${ICONS.edit} Open</button>${hasPerm('DELETE') && (isFullAccess(u) || r.createdBy === u.fullName) ? `<button data-action="delete-entry" data-id="${E(r.id)}" class="btn btn-danger" style="padding:4px 9px;">${ICONS.trash}</button>` : ''}</div>
          </div>`).join('') : '<div class="card" style="text-align:center;color:var(--text-muted);padding:20px;">No entries yet.</div>'}</div>
        <button data-action="new-entry" class="fab ${hasPerm('ADD') ? '' : 'locked'}">${ICONS.plus} New Entry</button>
      </div>`;
  }
  function openEntryModal(formId, recId) {
    const f = appData.forms.find(x => x.id === formId); if (!f) return;
    const r = recId ? appData.formRecords.find(x => x.id === recId) : null;
    const canEdit = !r || isFullAccess() || (r.createdBy === me().fullName && hasPerm('EDIT'));
    const tasks = getVisibleTasks();
    openModal(r ? `${f.name} · ${r.id}` : `New ${f.name} entry`, `
      <form id="entry-editor" data-fid="${E(f.id)}" data-rid="${E(r ? r.id : '')}" class="stack">
        <div><label class="label">Link to task (optional)</label><select name="__taskId" class="select" ${canEdit ? '' : 'disabled'}><option value="">— none —</option>${tasks.map(t => `<option value="${E(t.TASK_ID)}" ${r && r.taskId === t.TASK_ID ? 'selected' : ''}>${E(t.TASK_)} — ${E(t.TASK || '')}</option>`).join('')}</select></div>
        <div class="grid-2">${f.fields.slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map(x => fieldInput(x, r ? (r.values || {})[x.key] : undefined, !canEdit)).join('')}</div>
        ${r ? `<div class="hint">Created ${E(fmtIST(r.createdAt))} IST by ${E(r.createdBy)}${r.updatedAt ? ' · updated ' + E(fmtIST(r.updatedAt)) : ''}</div>` : ''}
        <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="close-modal">Close</button>${canEdit ? `<button type="submit" class="btn btn-primary">${ICONS.save} Save</button>` : ''}</div>
      </form>`);
  }

  /* ---------------------------------------------------------------------------
     11. NOTIFICATIONS
     --------------------------------------------------------------------------- */
  function renderNotifications() {
    const items = myNotifications().slice(0, 200);
    const overdue = getVisibleTasks().filter(isOverdue);
    const unread = items.filter(n => !n.read).length;
    return `<div class="stack">
      <div class="card stack-sm"><strong>Overdue tasks (${overdue.length})</strong>${overdue.slice(0, 10).map(t => `<div class="row-between"><span style="font-size:11.5px;">${E(t.TASK_)} • ${E(t.TASK || '')}</span><button data-action="open-task" data-id="${E(t.TASK_ID)}" class="badge badge-red" style="cursor:pointer;">Open</button></div>`).join('') || '<span class="hint">No overdue tasks in your scope.</span>'}</div>
      <div class="card stack-sm"><div class="row-between"><strong>Notifications</strong>${unread ? `<button data-action="mark-all-read" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;">Mark ${unread} read</button>` : ''}</div>
      ${items.map(n => {
        const tt = (n.title || '') + ' ' + (n.message || '');
        const isDue = /due|overdue|escalat|reminder/i.test(tt);
        const isAppr = /approv|query/i.test(tt);
        const isDone = /100%|completed|verified/i.test(tt);
        const cls = !n.read ? (isDue ? 'notif-due' : isAppr ? 'notif-appr' : isDone ? 'notif-done' : 'notif-new') : '';
        return `<div data-action="open-notif" data-id="${E(n.id)}" class="notif-item ${cls}" style="padding:9px 8px;margin-bottom:4px;border-bottom:1px solid var(--border-subtle);font-size:11.5px;cursor:pointer;border-radius:8px;${n.read ? 'opacity:.7' : ''}">
          <div class="row-between" style="gap:6px;"><b class="${!n.read && isDue ? 'txt-due-pulse' : ''}">${n.read ? '' : (isDue ? '🔴 ' : isAppr ? '🟠 ' : isDone ? '🟢 ' : '🔵 ')}${E(n.title)}</b><span class="row" style="gap:4px;"><span class="hint">${E(fmtISTShort(n.createdAt))}</span><span class="hint" style="font-size:13px;">›</span></span></div>
          <div style="white-space:pre-line;margin-top:2px;">${E(window.filterNotifText(n.message, window.myNotifKeys ? window.myNotifKeys() : null))}</div></div>`;
      }).join('') || '<span class="hint">No notifications yet.</span>'}</div></div>`;
  }

  /* ---------------------------------------------------------------------------
     12. USERS: visibility rules, department access, password reset
     --------------------------------------------------------------------------- */
  const _users = window.renderPageUsers;
  window.renderPageUsers = function () {
    let h = _users();
    const admin = isFullAccess();
    if (!admin) {
      const a = h.indexOf('<!-- Quick Switch User Bar -->'), b = h.indexOf('<!-- Live Permissions Matrix -->');
      if (a > 0 && b > a) h = h.slice(0, a) + h.slice(b);
    }
    if (admin) {
      const weak = appData.users.filter(x => !x.disabled && isDefaultPw(x));
      if (weak.length) h = `<div class="card" style="border-color:var(--red);background:rgba(239,68,68,.08);"><b style="color:var(--red);">⚠ ${weak.length} user${weak.length > 1 ? 's' : ''} still use the default password 1234</b><div class="hint">${weak.map(x => E(x.fullName)).join(', ')} · reset their passwords below before going live.</div></div>` + h;
    }
    const groups = allGroups();
    const deptUsers = appData.users.filter(u => u.role === 'HOD' || u.role === 'Main Group');
    const prevUser = appData.users.find(u => u.id === state.visPreviewUser) || appData.users.find(u => u.role === 'User') || appData.users[0];
    const seen = appData.tasks.filter(t => canSeeTask(t, prevUser));
    const assigned = seen.filter(t => assigneeMatches(t, prevUser)).length;
    const created = seen.filter(t => t.CREATE_BY === prevUser.fullName).length;
    const card = `
      <div class="card stack-sm">
        <div class="row-between"><span class="label" style="margin:0;">Role-wise task visibility</span><span class="badge badge-amber">Admin / Dev</span></div>
        <table class="tbl"><tr><th>Role</th><th>Can see</th><th>History</th></tr>
          <tr><td><b>Creator</b></td><td>Tasks created by them</td><td><span class="badge badge-emerald">Full</span></td></tr>
          <tr><td><b>Assigned user</b></td><td>Tasks assigned to them (or their team)</td><td><span class="badge badge-emerald">Full</span></td></tr>
          <tr><td><b>HOD / Main Group</b></td><td>Permitted department tasks</td><td><span class="badge badge-emerald">Full</span></td></tr>
          <tr><td><b>Admin</b></td><td>All tasks</td><td><span class="badge badge-emerald">Full</span></td></tr>
          <tr><td><b>Developer</b></td><td>Full access + settings</td><td><span class="badge badge-emerald">Full</span></td></tr></table>
        <div class="hint">Creator and assigned user both open the same task and its history.</div>
      </div>
      ${deptUsers.map(u => `<div class="card stack-sm">
        <div class="row-between"><span class="label" style="margin:0;">${E(u.role)} — department access</span><span class="badge badge-blue">${E(u.fullName)}</span></div>
        ${groups.map(g => `<div class="set-row"><span>${E(g)}</span>${sw('', (u.deptAccess || []).includes(g), `data-action-change="toggle-dept" data-uid="${E(u.id)}" data-group="${E(g)}" ${admin ? '' : 'disabled'}`)}</div>`).join('')}
      </div>`).join('')}
      <div class="card stack-sm">
        <div class="label" style="margin:0;">Preview: what a user sees</div>
        <select id="vis-preview-select" class="select">${appData.users.map(u => `<option value="${E(u.id)}" ${u.id === prevUser.id ? 'selected' : ''}>${E(u.fullName)} (${E(u.role)})</option>`).join('')}</select>
        <div class="row" style="gap:6px;flex-wrap:wrap;"><span class="badge badge-blue">Visible ${seen.length}</span><span class="badge badge-gray">Assigned ${assigned}</span><span class="badge badge-purple">Created ${created}</span><span class="badge badge-gray">🔒 Hidden ${appData.tasks.length - seen.length}</span></div>
        ${seen.slice(0, 6).map(t => `<div class="row-between" style="font-size:11.5px;"><span><span class="badge badge-blue">${E(t.TASK_)}</span> ${E(t.TASK || '')}</span><span class="badge badge-gray">${E(visibilityReason(t, prevUser))}</span></div>`).join('')}
      </div>
      ${admin ? `<div class="card stack-sm"><div class="label" style="margin:0;">Passwords</div>${appData.users.map(u => `<div class="row-between" style="font-size:12px;padding:4px 0;"><span>${E(u.fullName)} <span class="hint">@${E(u.username)}</span></span><button data-action="reset-pass" data-uid="${E(u.id)}" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;">🔑 Reset</button></div>`).join('')}</div>` : ''}`;
    const end = h.lastIndexOf('</div>');
    return h.slice(0, end) + card + h.slice(end);
  };

  /* ---------------------------------------------------------------------------
     13. FORM & FIELD SETTINGS: versions, export/import, Sheet columns
     --------------------------------------------------------------------------- */
  const _settings = window.renderPageSettings;
  window.renderPageSettings = function () {
    let h = _settings();
    const sel = appData.forms.find(f => f.id === state.selectedFormId) || appData.forms[0];
    const can = isFullAccess();
    const i = h.indexOf('Cloud Integrations</strong>');
    const j = h.indexOf('<!-- Dynamic Fields List -->');
    if (i > 0 && j > i) {
      const s0 = h.lastIndexOf('<div class="card stack-sm">', i);
      h = h.slice(0, s0) + sheetMapCard(sel) + h.slice(j);
    }
    const vers = appData.formVersions.filter(v => v.formId === sel.id).sort((a, b) => b.version - a.version);
    const verCard = `
      <div class="card stack-sm">
        <div class="row-between"><strong style="font-size:12px;">Layout versions · ${E(sel.name)}</strong><span class="badge ${driveConfigured() ? 'badge-emerald' : 'badge-amber'}">${driveConfigured() ? '☁ Drive' : 'Local'}</span></div>
        ${vers.slice(0, 8).map((v, k) => `<div style="padding:8px 0;border-bottom:1px solid var(--border-subtle);">
          <div class="row-between"><b>v${v.version}${k === 0 ? ' · Current' : ''}</b>
            ${k === 0 ? '<span class="badge badge-emerald">Live</span>' : `<span class="row" style="gap:4px;"><button data-action="compare-version" data-id="${E(v.id)}" class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;">Compare</button><button data-action="restore-version" data-id="${E(v.id)}" class="btn btn-ghost ${can ? '' : 'locked'}" style="padding:3px 8px;font-size:10.5px;">↺ Restore</button></span>`}</div>
          <div class="hint" style="margin-top:2px;">${E(fmtIST(v.at))} IST · ${E(v.by)}${v.driveUrl ? ` · <a href="${E(safeUrl(v.driveUrl))}" target="_blank">Drive file</a>` : ''}</div>
          <div class="hint">${E(v.note || '')}</div></div>`).join('')}
        ${vers.length > 8 ? `<div class="hint">+ ${vers.length - 8} older versions (in Sheet tab FormVersions)</div>` : ''}
        <div class="grid-2">
          <label class="btn btn-ghost ${can ? '' : 'locked'}" style="cursor:pointer;justify-content:center;">⬆ Import (.json)<input type="file" id="import-form-file" accept=".json,application/json" style="display:none" ${can ? '' : 'disabled'}/></label>
          <button data-action="export-form" data-fid="${E(sel.id)}" class="btn btn-ghost">⬇ Export (.json)</button>
        </div>
      </div>`;
    const k = h.lastIndexOf('<div class="grid-2">');
    if (k > 0) h = h.slice(0, k) + verCard + h.slice(k);
    return h;
  };
  function columnChips(form) {
    const tab = form.isPrimary ? 'Tasks' : form.sheetTab;
    const synced = local.syncedHeaders[tab] || [];
    const sys = form.isPrimary ? ['TASK_ID', 'TASK_'] : ['RECORD_ID', 'TASK_ID', 'TASK_CODE'];
    const sysEnd = form.isPrimary ? ['CREATE_BY', 'CREATED_AT', 'ASSIGNED_AT', 'STARTED_AT', 'COMPLETED_AT', 'DUE_AT', 'REMINDER_COUNT', 'TIMELINE_REVISED', '…'] : ['CREATED_BY', 'CREATED_AT', 'UPDATED_AT'];
    const fieldChips = form.fields.filter(f => !(form.isPrimary && sys.includes(f.key))).map(f => {
      if (f.sheetColumn === false) return `<span class="badge badge-gray" style="text-decoration:line-through;" title="No Sheet column">${E(f.key)}</span>`;
      const isNew = synced.length && !synced.includes(f.key);
      return `<span class="badge ${isNew ? 'badge-emerald' : 'badge-blue'}" title="${E(f.label)}">${E(f.key)}${isNew ? ' •new' : ''}</span>`;
    });
    return `<div class="colchips">${sys.map(c => `<span class="badge badge-gray">${c}</span>`).join('')}${fieldChips.join('')}${sysEnd.map(c => `<span class="badge badge-gray">${c}</span>`).join('')}</div>`;
  }
  window.columnChips = columnChips;
  function sheetMapCard(form) {
    const tab = form.isPrimary ? 'Tasks' : form.sheetTab;
    return `<div class="card stack-sm">
      <div class="row-between"><strong style="font-size:12px;">Google Sheet columns</strong><span data-sync-badge>${syncBadgeHtml()}</span></div>
      <div class="hint">Tab <b class="mono">${E(tab || '—')}</b> · every field = one column · new fields add a column automatically on the next sync.</div>
      ${columnChips(form)}
      <div class="row" style="gap:10px;font-size:10px;flex-wrap:wrap;"><span><span class="badge badge-blue">■</span> Form field</span><span><span class="badge badge-emerald">■</span> New (next sync)</span><span><span class="badge badge-gray">■</span> System / auto (IST)</span></div>
      <button data-action="go-screen" data-screen="app-settings" class="btn btn-ghost">${ICONS.settings} Sheet & Drive Settings</button>
    </div>`;
  }

  function versionDiff(oldForm, newForm) {
    const out = [];
    const om = new Map(oldForm.fields.map(f => [f.id, f])), nm = new Map(newForm.fields.map(f => [f.id, f]));
    newForm.fields.forEach(f => { if (!om.has(f.id)) out.push(['+', `Added ${f.key} (${f.label})`]); });
    oldForm.fields.forEach(f => { if (!nm.has(f.id)) out.push(['−', `Removed ${f.key} (${f.label})`]); });
    newForm.fields.forEach(f => {
      const o = om.get(f.id); if (!o) return;
      const ch = ['key', 'label', 'type', 'required', 'options', 'show', 'readOnly', 'defaultValue'].filter(k => JSON.stringify(o[k] ?? '') !== JSON.stringify(f[k] ?? ''));
      if (ch.length) out.push(['~', `${f.key}: ${ch.map(k => `${k} "${o[k] ?? ''}" → "${f[k] ?? ''}"`).join(', ')}`]);
    });
    const oo = oldForm.fields.map(f => f.id).filter(id => nm.has(id)).join(), no = newForm.fields.map(f => f.id).filter(id => om.has(id)).join();
    if (oo !== no) out.push(['↕', 'Field order changed']);
    if (oldForm.name !== newForm.name) out.push(['~', `Form name "${oldForm.name}" → "${newForm.name}"`]);
    return out;
  }

  /* ---------------------------------------------------------------------------
     14. FIELD EDITOR: Google Sheet column card with live preview
     --------------------------------------------------------------------------- */
  const _fieldModal = window.openFieldModal;
  window.openFieldModal = function (formId, fieldId) {
    _fieldModal(formId, fieldId);
    const ed = document.getElementById('field-editor'); if (!ed) return;
    const form = appData.forms.find(f => f.id === formId);
    const fld = fieldId ? form.fields.find(x => x.id === fieldId) : null;
    const on = !fld || fld.sheetColumn !== false;
    const prev = ed.querySelector('.field-live-preview');
    const card = document.createElement('div');
    card.className = 'card stack-sm';
    card.id = 'sheet-col-card';
    card.style.cssText = 'border:1px solid rgba(16,185,129,.45);padding:12px;';
    card.innerHTML = `
      <div class="row-between"><span class="row" style="gap:7px;font-weight:800;font-size:12.5px;">📗 Google Sheet column</span>${sw('sheetColumn', on)}</div>
      <div class="hint">Is field ka column Google Sheet mein apne aap ban jayega</div>
      <div class="kv-grid">
        ${kv('Sheet tab', E(form.isPrimary ? 'Tasks' : form.sheetTab || makeTabName(form.name, form.id)))}
        <div class="kv"><div class="k">Column header</div><div class="v mono" id="sc-header">${E(fld ? fld.key : 'NEW_FIELD')}</div></div>
        ${kv('Position', fld ? 'Same as field order' : 'After ' + E((form.fields[form.fields.length - 1] || {}).key || 'first column'))}
        ${kv('Old rows fill', 'Blank / default')}
      </div>
      <div class="label" style="margin:4px 0 0;">Sheet preview — ${E(form.isPrimary ? 'Tasks' : form.sheetTab || '')} tab</div>
      <div style="overflow:hidden;border:1px solid var(--border);border-radius:8px;" id="sc-preview"></div>
      <div class="card" style="background:var(--bg-app);padding:9px 11px;font-size:11px;line-height:1.7;">
        <div class="label" style="margin-bottom:2px;">On save the app will</div>
        ✓ Save field to form (new layout version)<br>✓ <span id="sc-step">Add column in Sheet “${E(form.isPrimary ? 'Tasks' : form.sheetTab || '')}”</span><br>✓ Save layout JSON to Drive › Form Layouts<br>✓ Write log with your name + IST time
      </div>
      <div class="hint">Rename key → header renamed · Delete field → column hidden in Sheet (data kept, never deleted)</div>`;
    if (prev) prev.parentNode.insertBefore(card, prev); else ed.appendChild(card);
    updateSheetColPreview();
  };
  function updateSheetColPreview() {
    const ed = document.getElementById('field-editor'); if (!ed) return;
    const form = appData.forms.find(f => f.id === ed.dataset.fid); if (!form) return;
    const key = (ed.querySelector('[name="key"]').value || 'NEW_FIELD').toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const on = ed.querySelector('[name="sheetColumn"]').checked;
    const hEl = document.getElementById('sc-header'); if (hEl) hEl.textContent = key;
    const step = document.getElementById('sc-step'); if (step) step.textContent = on ? `Add/update column ${key} in Sheet “${form.isPrimary ? 'Tasks' : form.sheetTab || ''}”` : 'No Sheet column for this field';
    const fieldId = ed.dataset.fieldId;
    const others = form.fields.filter(f => f.id !== fieldId);
    const before = (fieldId ? form.fields[Math.max(0, form.fields.findIndex(f => f.id === fieldId) - 1)] : others[others.length - 1]) || { key: 'TASK_ID' };
    const rows = form.isPrimary ? appData.tasks.slice(0, 2).map(t => [t[before.key] || '', fieldId ? (t[key] || '') : '', fmtISTShort(t.createdAt)])
      : appData.formRecords.filter(r => r.formId === form.id).slice(0, 2).map(r => [(r.values || {})[before.key] || '', fieldId ? ((r.values || {})[key] || '') : '', fmtISTShort(r.createdAt)]);
    while (rows.length < 2) rows.push(['…', '', '…']);
    const p = document.getElementById('sc-preview');
    if (p) p.innerHTML = `<table class="sheet-prev"><tr><th>${E(before.key)}</th><th class="new">${E(key)}${fieldId ? '' : '<span class="newtag">NEW</span>'}</th><th>CREATED_AT</th></tr>
      ${rows.map(r => `<tr><td>${E(r[0])}</td><td class="new">${on ? E(r[1] || '—') : '<span class="hint">no column</span>'}</td><td>${E(r[2])}</td></tr>`).join('')}</table>`;
  }

  /* ---------------------------------------------------------------------------
     15. SETTINGS · GOOGLE SHEET / GOOGLE DRIVE / GENERAL
     --------------------------------------------------------------------------- */
  function renderAppSettings() {
    const can = isFullAccess();
    const tab = state.settingsTab || (can ? 'sheet' : 'my');
    const personal = tab === 'my' || tab === 'devices' || tab === 'alerts';
    const tabs = [['my', '👤 My Settings'], ['sheet', '📗 Google Sheets'], ['drive', '📁 Drive & Backup'], ['devices', '📱 Devices'], ['alerts', '🔔 Alert Log'], ['wa', '💬 WhatsApp'], ['general', '⚙ General']].concat(me().role === 'Developer' ? [['menu', '🧭 Menu · Icon · Theme']] : []);
    return `<div class="stack">
      ${can || personal ? '' : `<div class="card" style="border-color:rgba(245,158,11,.5);color:#FBBF24;font-size:11.5px;font-weight:700;">${ICONS.lock} View only · Admin & Developer can change settings</div>`}
      <div class="tabs tabs-wrap">${tabs.map(([k, l]) => `<button data-action="settings-tab" data-val="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${tab === 'sheet' ? sheetTab(can) : tab === 'drive' ? driveTab(can) : tab === 'general' ? generalTab(can) : window.renderSettingsExtra(tab, can)}
    </div>`;
  }
  function connStatusCard() {
    const c = local.conn;
    const st = !isSyncConfigured() ? '<span class="badge badge-amber">Not connected</span>' : syncState.status === 'error' ? '<span class="badge badge-red">Error</span>' : '<span class="badge badge-emerald">● Connected</span>';
    return `<div class="card row-between"><div class="row" style="gap:10px;min-width:0;"><span style="font-size:20px;">📗</span><div style="min-width:0;"><b>Google Account</b><div class="hint" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(local.account || (c.scriptUrl ? 'Apps Script set · press Test' : 'Not authorized · saving locally'))}</div></div></div>${st}</div>
      ${syncState.lastError ? `<div class="card" style="border-color:rgba(239,68,68,.5);font-size:11px;color:#FCA5A5;">⚠ ${E(syncState.lastError)}</div>` : ''}`;
  }
  const DEFAULT_FOLDER_URL = '';
  function fileNameOf(tbl) { return 'TASKOO - ' + (/^Form_/.test(tbl) ? 'Form - ' + tbl.replace(/^Form_/, '').replace(/_/g, ' ') : tbl); }
  window.sheetFileName = fileNameOf;
  function sheetTab(can) {
    const c = local.conn; const dis = can ? '' : 'disabled';
    const tables = buildSyncTables();
    const folderUrl = local.folderUrl || DEFAULT_FOLDER_URL;
    return `
      ${connStatusCard()}
      <div class="card" style="padding:8px 10px;font-size:11.5px;" data-sync-times>${window.syncTimesHtml ? window.syncTimesHtml() : ''}</div>
      <form id="conn-form" class="stack-sm">
        <div><label class="label">Apps Script Web App URL</label><input name="scriptUrl" class="input mono" style="font-size:11px;" value="${E(c.scriptUrl)}" placeholder="https://script.google.com/macros/s/…/exec" ${dis}/></div>
        <div><label class="label">API key (saved in Apps Script on first Test)</label><div class="row"><input name="apiKey" class="input mono" style="font-size:11px;" value="${E(c.apiKey)}" placeholder="Press Generate" ${dis}/><button type="button" data-action="gen-key" class="btn btn-ghost" ${dis}>Generate</button></div></div>
        <div class="row" style="gap:6px;flex-wrap:wrap;">
          <button type="submit" class="btn btn-primary" ${dis}>${ICONS.save} Save</button>
          <button type="button" data-action="test-conn" class="btn btn-ghost" ${dis}>🔗 Test</button>
          <button type="button" data-action="setup-google" class="btn btn-ghost" ${dis}>＋ Create files & folders</button>
          <button type="button" data-action="copy-conn-code" class="btn btn-ghost" ${isSyncConfigured() && can ? '' : 'disabled'}>📋 Device code</button>
        </div>
        <details class="card" style="padding:10px;font-size:11.5px;line-height:1.6;"><summary style="font-weight:800;cursor:pointer;">How to connect (one-time, 5 min)</summary>
          <ol style="padding-left:18px;margin:8px 0 0;">
            <li>Open <b>script.google.com</b> → <b>New project</b> → paste the provided <b>Code.gs</b> → Save. (Your Drive folder is already set inside it.)</li>
            <li>Select function <b>authorize</b> → <b>Run</b> → allow access. It creates every Sheet file and sub-folder in your folder.</li>
            <li><b>Deploy → New deployment → Web app</b> · Execute as: <b>Me</b> · Who has access: <b>Anyone</b>. Copy the <span class="mono">/exec</span> URL above.</li>
            <li>Press <b>Generate</b> → <b>Save</b> → <b>Test</b>. The key links itself; nothing to paste in Code.gs.</li>
            <li>Other phones: login screen → <b>Connect device</b> → paste the <b>Device code</b>.</li>
          </ol></details>
      </form>
      ${window.taskooSecCard ? window.taskooSecCard(can) : ''}
      <div class="card row-between"><div class="row" style="gap:10px;min-width:0;"><span style="font-size:20px;">📁</span><div style="min-width:0;"><b>${E(local.folderName || 'TASKOO Drive folder')}</b><div class="hint">All Sheet files + attachments + backups live here · set in Code.gs</div></div></div><a class="btn btn-ghost" style="text-decoration:none;flex-shrink:0;" target="_blank" href="${E(safeUrl(folderUrl))}">↗ Open</a></div>
      <div class="card" style="padding:10px;">
        <div class="row-between"><div class="label" style="margin:0;">Google Sheet files (one per table · auto-created)</div><span class="hint">app · sheet · status</span></div>
        <table class="tbl">${tables.map(tb => {
          const hs = local.hashes[tb.name] || {};
          let pend = 0;
          if (tb.mode === 'merge') { const ids = new Set(); tb.list.forEach(o => { const id = String(o[tb.idKey]); ids.add(id); if (hs[id] !== quickHash(JSON.stringify(o))) pend++; }); Object.keys(hs).forEach(id => { if (!ids.has(id)) pend++; }); }
          const remote = local.tabCounts[tb.name];
          const url = local.files[tb.name];
          return `<tr><td>${url ? `<a href="${E(safeUrl(url))}" target="_blank" style="color:inherit;"><b>📗 ${E(fileNameOf(tb.name))}</b> ↗</a>` : `<b>📗 ${E(fileNameOf(tb.name))}</b>`}${tb.formId ? ' <span class="hint">form</span>' : ''}</td><td class="hint">${tb.list.length}</td><td class="hint">${remote === undefined ? '—' : remote}</td><td>${!isSyncConfigured() ? '<span class="badge badge-gray">local</span>' : !url ? '<span class="badge badge-amber">new</span>' : tb.mode === 'replace' ? '<span class="badge badge-blue">auto</span>' : pend ? `<span class="badge badge-amber">${pend} pending</span>` : '<span class="badge badge-emerald">✓</span>'}</td></tr>`;
        }).join('')}</table>
        <div class="hint" style="margin-top:6px;">Last sync: ${local.lastSync ? E(fmtIST(local.lastSync)) + ' IST' : 'never'} · unchanged files are skipped for speed</div>
      </div>
      <div class="card stack-sm">
        <div class="label" style="margin:0;">Forms ↔ Sheet files · har form ki apni file · har field = ek column</div>
        ${appData.forms.map(f => { const tn = f.isPrimary ? 'Tasks' : f.sheetTab; return `<div style="padding:8px 0;border-bottom:1px solid var(--border-subtle);">
          <div class="row-between"><div><b>${E(f.name)}</b><div class="hint">File: <b class="mono">${E(fileNameOf(tn))}</b> · ${f.fields.length} fields</div></div><span class="badge ${isSyncConfigured() && local.syncedHeaders[tn] ? 'badge-emerald' : 'badge-amber'}">${isSyncConfigured() && local.syncedHeaders[tn] ? '✓ synced' : '⟳ pending'}</span></div>
          ${columnChips(f)}</div>`; }).join('')}
      </div>
      <div class="card stack-sm">
        <div class="set-row"><span>Auto sync</span>${sw('', S().autoSync, `data-setting="autoSync" ${dis}`)}</div>
        <div class="set-row" style="flex-wrap:wrap;gap:6px;">
          <span>Sync timing <span class="hint">(dynamic)</span></span>
          <span class="row" style="gap:6px;flex-wrap:wrap;">
            <select class="select" data-sync-preset style="width:auto;padding:4px 8px;" ${dis}>
              ${[[15,'15 sec'],[30,'30 sec'],[60,'1 min'],[120,'2 min'],[300,'5 min'],[600,'10 min'],[900,'15 min'],[1800,'30 min'],[3600,'60 min']].map(([sec, lbl]) => {
                const cur = Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60));
                return `<option value="${sec}" ${cur === sec ? 'selected' : ''}>Every ${lbl}</option>`;
              }).join('')}
              ${![15,30,60,120,300,600,900,1800,3600].includes(Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60))) ? `<option value="custom" selected>Custom (${Number(S().syncSeconds)}s)</option>` : ''}
            </select>
            <input type="number" min="15" max="86400" step="5" data-sync-custom class="input" style="width:76px;padding:4px 7px;font-size:12px;" value="${Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60))}" title="Custom seconds (min 15)" ${dis}/>
            <span class="hint">sec</span>
          </span>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap;padding:2px 0;">
          <span class="hint" style="font-size:11px;">Quick:</span>
          ${[[15,'⚡ 15 sec'],[30,'⚡ 30 sec'],[60,'⏱ 1 min']].map(([sec, lbl]) => {
            const cur = Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60));
            return `<button type="button" class="chip ${cur === sec ? 'active' : ''}" data-action="sync-quick-sec" data-val="${sec}" ${dis} style="padding:4px 10px;font-size:11px;">${lbl}</button>`;
          }).join('')}
        </div>
        <div class="set-row"><span>Background sync <span class="hint">(app closed ho tab bhi · 30s)</span></span>${sw('', S().bgSync !== false, `data-setting="bgSync" ${dis}`)}</div>
        <div class="set-row"><span>🔔 Mobile notification me sync status dikhe<div class="hint">Notification bar me live Last &amp; Next sync time</div></span>${sw('', S().syncNotifBar !== false, `data-setting="syncNotifBar" ${dis}`)}</div>
        ${window.AndroidBridge ? `<div class="row" style="gap:6px;flex-wrap:wrap;padding:4px 0;">
          <button type="button" class="btn btn-ghost" data-action="open-battery-opt" style="padding:5px 9px;font-size:11px;">🔋 Allow Unrestricted Battery</button>
          <button type="button" class="btn btn-ghost" data-action="open-exact-alarm" style="padding:5px 9px;font-size:11px;">⏰ Allow Exact Alarms</button>
        </div><div class="hint">App band hone par bhi background sync & continuous ring ke liye Battery ko "Unrestricted" rakhein.</div>` : ''}
        <div class="set-row"><span>Sync on every save</span>${sw('', S().syncOnSave, `data-setting="syncOnSave" ${dis}`)}</div>
        <div class="set-row"><span>Auto-create Sheet file for new form</span>${sw('', S().autoTab, `data-setting="autoTab" ${dis}`)}</div>
        <div class="set-row"><span>Auto-add column for new field</span>${sw('', S().autoColumn, `data-setting="autoColumn" ${dis}`)}</div>
        <div class="set-row"><span>Rename column when field key changes</span>${sw('', S().renameHeader, `data-setting="renameHeader" ${dis}`)}</div>
      </div>
      <div class="grid-2">
        <button data-action="sync-full" class="btn btn-ghost" ${can && isSyncConfigured() ? '' : 'disabled'}>⬆ Push all</button>
        <button data-action="sync-now" class="btn btn-primary" ${isSyncConfigured() ? '' : 'disabled'}>⟳ Sync now</button>
      </div>`;
  }
  function driveTab(can) {
    const dis = can ? '' : 'disabled';
    const atts = appData.attachments;
    const folders = [
      ['📗 Sheet files (TASKOO - …)', '', Object.keys(local.files || {}).length, local.folderUrl],
      ['Task Attachments', '(LPT-xxx_date_time.ext)', atts.filter(a => a.type !== 'Completion Proof' && a.driveFileId).length],
      ['Completion Proof Photos', '', atts.filter(a => a.type === 'Completion Proof' && a.driveFileId).length],
      ['Form Layouts', '(v1…vN .json)', appData.formVersions.filter(v => v.driveUrl).length],
      ['Print Slips & Reports', '(HTML)', ''],
      ['Exports', '(CSV / JSON)', ''],
      ['User Photos', '', ''],
      ['Form Uploads', '', ''],
      ['Backups', '(daily ZIP)', '']
    ];
    const upl = pendingUploadCount();
    const bl = state.driveBackups;
    return `
      <div class="card">
        <div class="row-between"><div class="label" style="margin:0;">Drive folder (set in Code.gs)</div>${driveConfigured() ? '<span class="badge badge-emerald">● Connected</span>' : '<span class="badge badge-amber">Not connected</span>'}</div>
        <div class="tree" style="margin-top:6px;">📁 <a href="${E(safeUrl(local.folderUrl || DEFAULT_FOLDER_URL))}" target="_blank" style="color:inherit;"><b>${E(local.folderName || 'TASKOO Drive folder')}</b> ↗</a><br>
          ${folders.map(([n, sub, cnt, url], k) => { const u = url || local.folders[n]; return `&nbsp;${k === folders.length - 1 ? '└' : '├'} ${n.startsWith('📗') ? '' : '📁 '}${u ? `<a href="${E(safeUrl(u))}" target="_blank" style="color:inherit;">${E(n)}</a>` : E(n)} <span class="hint">${E(sub)}</span>${cnt !== '' ? ` <span class="hint">· ${cnt}</span>` : ''}`; }).join('<br>')}
        </div>
        <div class="row" style="gap:6px;margin-top:8px;"><button type="button" data-action="test-conn" class="btn btn-ghost" ${dis}>🔗 Test</button><button type="button" data-action="setup-google" class="btn btn-ghost" ${dis}>＋ Create folders</button></div>
      </div>
      <div class="card stack-sm">
        <div class="row-between"><div><b>🛡 Daily Audit &amp; Auto-Backup</b><div class="hint">${local.lastAudit ? `${E(fmtIST(local.lastAudit.at))} IST · Folder: <span class="mono">${E(local.lastAudit.folder || 'Backups')}</span> · ${local.lastAudit.healthy ? '✓ Healthy' : '⚠ Check'}` : 'Auto-runs daily inside Backups/YYYY-MM-DD_HH-mm-ss/'}</div></div>
        <button type="button" class="btn btn-primary" data-action="run-audit-now" style="padding:5px 10px;font-size:11px;" ${can ? '' : 'disabled'}>🛡 Run Now</button></div>
        ${local.lastAudit ? `<div class="hint">Tasks: <b>${local.lastAudit.totalTasks}</b> · Duplicates: <b>${(local.lastAudit.duplicateTaskNos || []).length}</b> · Recycle Bin: <b>${(appData.trash || []).length}</b> · Seq: <b>LPT-${local.lastAudit.lastTaskSeq || ''}</b></div>` : ''}
      </div>
      ${can ? `<div class="card stack-sm">
        <div class="row-between"><div><b>♻ Developer Recovery (Recycle Bin)</b><div class="hint">${(appData.trash || []).length} deleted task(s) safely stored for 1-click recovery</div></div></div>
        ${(appData.trash || []).slice(0, 15).map(tr => `<div class="row-between" style="padding:5px 0;border-bottom:1px solid var(--border-subtle);gap:6px;">
          <div style="min-width:0;flex:1;"><b style="font-size:12px;">${E((tr.task && tr.task.TASK_) || '')} · ${E((tr.task && tr.task.TASK) || 'Task')}</b><div class="hint" style="font-size:10.5px;">Deleted by ${E(tr.deletedBy || '-')} · ${E(fmtISTShort(tr.deletedAt))}</div></div>
          <button type="button" class="btn btn-ghost" data-action="restore-trash" data-id="${E(tr.id)}" style="padding:4px 9px;font-size:11px;color:#10B981;">↺ Restore</button>
        </div>`).join('') || '<div class="hint">Recycle bin is empty — zero deleted tasks.</div>'}
      </div>` : ''}
      <div class="card stack-sm">
        <div class="row-between"><div class="label" style="margin:0;">🗜 ZIP backups in Drive › Backups</div><button data-action="load-backups" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;" ${driveConfigured() ? '' : 'disabled'}>⟳ Refresh</button></div>
        <div class="hint">Each ZIP = full app data (taskoo-data.json) + a CSV of every Sheet file. Daily automatic + any time with “Backup now”.</div>
        <div class="row-between"><div><b>Last backup</b><div class="hint">${local.lastBackup ? E(fmtIST(local.lastBackup.at)) + ' IST · ' + (local.lastBackup.size / 1048576).toFixed(2) + ' MB' + (local.lastBackup.name ? ' · ' + E(local.lastBackup.name) : '') : 'No backup yet'}</div></div>${local.lastBackup && local.lastBackup.url ? `<a class="btn btn-ghost" style="text-decoration:none;padding:4px 9px;font-size:11px;" target="_blank" href="${E(safeUrl(local.lastBackup.url))}">↗ Open</a>` : ''}</div>
        ${bl === 'loading' ? '<div class="hint">Loading…</div>' : Array.isArray(bl) ? (bl.length ? `<table class="tbl">${bl.slice(0, 15).map(b => `<tr><td style="font-size:11px;"><a href="${E(safeUrl(b.url))}" target="_blank" style="color:inherit;">🗜 ${E(b.name)}</a><div class="hint">${E(fmtISTShort(b.at))} · ${(b.size / 1048576).toFixed(2)} MB</div></td><td>${b.restorable ? `<button data-action="restore-drive-backup" data-id="${E(b.id)}" data-name="${E(b.name)}" class="btn btn-ghost" style="padding:3px 8px;font-size:10.5px;" ${dis}>↺ Restore</button>` : '<span class="hint">CSV only</span>'}</td></tr>`).join('')}</table>` : '<div class="hint">No ZIP backups yet.</div>') : ''}
        <div class="grid-2"><button data-action="backup-now" class="btn btn-primary" ${can ? '' : 'disabled'}>🗜 Backup now (ZIP)</button><button data-action="export-backup" class="btn btn-ghost">⬇ Download JSON</button></div>
        <label class="btn btn-ghost ${can ? '' : 'locked'}" style="cursor:pointer;justify-content:center;">↺ Restore from file (.json)<input type="file" id="restore-file" accept=".json" style="display:none" ${dis}/></label>
      </div>
      <div class="card stack-sm">
        <div class="label" style="margin:0;">Upload & backup rules</div>
        <div class="set-row"><span>Max file size</span><select class="select" data-setting-select="maxFileMB" style="width:auto;padding:4px 8px;" ${dis}>${[5, 10, 25, 50].map(m => `<option value="${m}" ${Number(S().maxFileMB) === m ? 'selected' : ''}>${m} MB</option>`).join('')}</select></div>
        <div class="set-row"><span>Compress photos before upload</span>${sw('', S().compressPhotos, `data-setting="compressPhotos" ${dis}`)}</div>
        <div class="set-row"><span>Auto daily ZIP backup</span><span class="row" style="gap:8px;"><select class="select" data-setting-select="backupHour" style="width:auto;padding:4px 8px;" ${dis}>${[18, 20, 21, 22, 23].map(hh => `<option value="${hh}" ${Number(S().backupHour) === hh ? 'selected' : ''}>${hh > 12 ? hh - 12 : hh}:00 PM IST</option>`).join('')}</select>${sw('', S().autoBackup, `data-setting="autoBackup" ${dis}`)}</span></div>
        <div class="set-row"><span>Keep backups for</span><select class="select" data-setting-select="keepBackupDays" style="width:auto;padding:4px 8px;" ${dis}>${[7, 15, 30, 60, 90].map(d => `<option value="${d}" ${Number(S().keepBackupDays) === d ? 'selected' : ''}>${d} days</option>`).join('')}</select></div>
        <div class="set-row"><span>Upload only on Wi-Fi</span>${sw('', S().wifiOnly, `data-setting="wifiOnly" ${dis}`)}</div>
      </div>
      <div class="card row-between"><span style="font-size:12px;">Upload queue: <b>${upl}</b> file${upl === 1 ? '' : 's'} waiting</span><button data-action="retry-uploads" class="btn btn-ghost" style="padding:5px 9px;" ${upl && driveConfigured() ? '' : 'disabled'}>Retry</button></div>
      <div class="hint">Share the main folder with your team so they can open attachments.</div>`;
  }
  function generalTab(can) {
    const dis = can ? '' : 'disabled';
    return `
      <div class="card stack-sm">
        <div class="label" style="margin:0;">Reminders & escalation</div>
        <div class="set-row"><span>Reminder 1 day before due</span>${sw('', S().remind1Day, `data-setting="remind1Day" ${dis}`)}</div>
        <div class="set-row"><span>Reminder 1 hour before due</span>${sw('', S().remind1Hour, `data-setting="remind1Hour" ${dis}`)}</div>
        <div class="set-row"><span>Auto reminder every 4h when overdue</span>${sw('', S().remindOverdue4h, `data-setting="remindOverdue4h" ${dis}`)}</div>
        <div class="set-row"><span>Escalate to HOD after overdue</span><select class="select" data-setting-select="escalateHours" style="width:auto;padding:4px 8px;" ${dis}>${[4, 8, 12, 24, 48, 72].map(hh => `<option value="${hh}" ${Number(S().escalateHours) === hh ? 'selected' : ''}>${hh} hours</option>`).join('')}</select></div>
        <div class="set-row"><span>Default due time (IST)</span><input type="time" class="input" data-setting-input="defaultDueTime" value="${E(S().defaultDueTime)}" style="width:auto;padding:4px 8px;" ${dis}/></div>
      </div>
      <div class="card stack-sm">
        <div class="label" style="margin:0;">Rules</div>
        <div class="set-row"><span>Reason required when deadline changes</span>${sw('', S().requireDeadlineReason, `data-setting="requireDeadlineReason" ${dis}`)}</div>
        <div class="set-row"><span>Remark required to complete a task</span>${sw('', S().requireCompletionRemark, `data-setting="requireCompletionRemark" ${dis}`)}</div>
        <div class="set-row"><span>Photo proof required to complete</span>${sw('', S().requireCompletionPhoto, `data-setting="requireCompletionPhoto" ${dis}`)}</div>
        <div class="set-row"><span>Demo mode (login chips fill the username; password still needed)</span>${sw('', S().demoMode, `data-setting="demoMode" ${dis}`)}</div>
        <div class="set-row"><span>🔒 Sign out a device after it is not used for</span><select class="select" data-setting-select="sessionDays" style="width:auto;padding:4px 8px;" ${dis}>${[[1, '1 day'], [7, '7 days'], [15, '15 days'], [30, '30 days'], [90, '90 days']].map(([d, l]) => `<option value="${d}" ${Number(S().sessionDays || 30) === d ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="set-row"><span>💬 WhatsApp no. for "Forgot password" requests</span><input type="tel" class="input" data-setting-input="resetWhatsApp" maxlength="16" style="width:150px;padding:4px 8px;" value="${E(S().resetWhatsApp === undefined ? RESET_WA_DEFAULT : S().resetWhatsApp)}" ${dis}/></div>
      </div>
      <form id="change-pass-form" class="card stack-sm">
        <div class="label" style="margin:0;">Change my password · ${E(me().username)}</div>
        <input type="password" name="current" class="input" placeholder="Current password" required/>
        <div class="grid-2"><input type="password" name="next" class="input" placeholder="New password (8+ characters, letter + number)" minlength="8" required/><input type="password" name="confirm" class="input" placeholder="Confirm" minlength="4" required/></div>
        <button type="submit" class="btn btn-primary">${ICONS.save} Update password</button>
      </form>
      <div class="card stack-sm">
        <div class="row-between"><span>Theme, font size, alarm sound</span><button data-action="settings-tab" data-val="my" class="btn btn-ghost">👤 My Settings</button></div>
        <div class="row-between"><span>Export tasks</span><button data-action="export-tasks-csv" class="btn btn-ghost">${ICONS.download} CSV</button></div>
        ${me().role === 'Developer' ? `<div class="row-between"><span>Reset local demo data</span><button data-action="reset-demo" class="btn btn-danger">${ICONS.refresh} Reset</button></div>` : ''}
        <div class="hint">TASKOO Task Management v${window.APP_VERSION} · All times IST (UTC+05:30)</div>
      </div>`;
  }

  /* ---------------------------------------------------------------------------
     16. LOGIN: demo mode, hashed passwords, connect device
     --------------------------------------------------------------------------- */
  const _login = window.renderPageLogin;
  window.renderPageLogin = function () {
    let h = _login();
    // never prefill or show the default password (security)
    h = h.replace(/value="1234"/g, 'value=""').replace('Password (default: 1234)', 'Password');
    if (!S().demoMode) {
      h = h
        .replace('placeholder="user / hod / manager / admin / dev"', 'placeholder="username"');
      const a = h.indexOf('<div style="border-top:1px solid var(--border);padding-top:12px;">');
      if (a > 0) { const b = h.indexOf('</div>\n          </div>\n        </div>', a); if (b > a) h = h.slice(0, a) + h.slice(b + 6); }
    }
    const availUpd = window.getAvailableUpdate ? window.getAvailableUpdate() : null;
    const syncVerStrip = `<div style="padding:7px 9px;border-radius:10px;background:var(--bg-input);border:1px solid var(--border-subtle);font-size:10.5px;display:flex;flex-direction:column;gap:4px;">
      <div data-sync-times style="color:var(--text-muted);">${window.syncTimesHtml ? window.syncTimesHtml() : 'Last sync: — · Next sync: —'}</div>
      <div class="row-between" style="gap:6px;">
        <span style="color:var(--text-dim);">Installed: <b>v${window.APP_VERSION}</b></span>
        ${availUpd ? `<a href="${E(safeUrl(availUpd.url))}" target="_blank" rel="noopener" class="badge badge-emerald" style="text-decoration:none;font-size:10px;padding:2px 7px;">🚀 New v${E(availUpd.version)} Available</a>` : `<span style="color:#10B981;font-weight:700;">✓ Latest version</span>`}
      </div>
    </div>`;
    h = h.replace('<button type="submit" class="btn btn-primary"', syncVerStrip + '<button type="submit" class="btn btn-primary"');
    const conn = `<div style="text-align:center;margin-top:6px;"><button type="button" data-action="connect-device" class="btn btn-ghost" style="font-size:11px;padding:6px 10px;">☁ ${isSyncConfigured() ? 'Connected to Google Sheets · Sync now' : 'Connect device to Google Sheets'}</button></div>`;
    const pwLinks = `<div class="row-between" style="margin-top:8px;gap:8px;"><button type="button" data-action="forgot-pass" class="btn btn-ghost" style="flex:1;font-size:12px;padding:8px 10px;">❓ Forgot password</button><button type="button" data-action="login-reset-pass" class="btn btn-ghost" style="flex:1;font-size:12px;padding:8px 10px;">🔑 Reset password</button></div>`;
    return h.indexOf('</form>') > 0 ? h.replace('</form>', '</form>' + pwLinks + conn) : h + pwLinks + conn;
  };
  /* v9.6.5: Forgot / Reset password on the login page.
     Forgot = a WhatsApp request to the Admin (nobody can change a password without proving who they are).
     Reset  = current (or temporary, given by the Admin) password -> own new password. */
  const RESET_WA_DEFAULT = '';
  function resetWaNumber() {
    const v = S().resetWhatsApp; let d = String(v === undefined || v === null ? RESET_WA_DEFAULT : v).replace(/[^0-9]/g, '');
    if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    return d.length === 10 ? '91' + d : d.length > 10 ? d : '';
  }
  window.taskooResetWa = resetWaNumber;
  // the Admin's device shares the number with the other devices (Settings sync), once the first sync is over
  setTimeout(() => { try { if (RESET_WA_DEFAULT && state.currentUserId && isFullAccess() && S().resetWhatsApp === undefined) { S().resetWhatsApp = RESET_WA_DEFAULT; saveData(); } } catch (e) {} }, 90000);
  const typedLogin = () => { const el = document.querySelector('#login-form [name="username"]'); return el && el.value !== el.defaultValue ? el.value.trim() : ''; }; // not the prefilled name
  function openForgotPass() {
    openModal('❓ Forgot password', `
      <form id="forgot-pass-form" class="stack">
        <div class="hint">This opens WhatsApp with a ready message to the Admin${resetWaNumber() ? ` (+${E(resetWaNumber())})` : ''}. Press <b>Send</b> there. The Admin checks it is you and sends an <b>OTP</b> to your WhatsApp.</div>
        <div><label class="label">Username *</label><input name="username" class="input" required maxlength="60" autocomplete="username" value="${E(typedLogin())}"/></div>
        <div><label class="label">Your name *</label><input name="fullName" class="input" required maxlength="80" autocomplete="name"/></div>
        <div><label class="label">Your mobile no.</label><input name="mobile" type="tel" class="input" maxlength="16" autocomplete="tel"/></div>
        <div class="hint">🔒 Never write a password in the message.</div>
        <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">💬 Send on WhatsApp</button></div>
      </form>`);
  }
  function openLoginReset(name) {
    openModal('🔑 Reset password', `
      <form id="login-reset-form" class="stack">
        <div class="hint">Type the <b>OTP</b> the Admin sent on WhatsApp (valid 10 minutes, one time). You are signed in and can then set a new password. Your current password works here too.</div>
        <div><label class="label">Username *</label><input name="username" class="input" required autocomplete="username" value="${E(name || typedLogin())}"/></div>
        <div><label class="label">OTP or current password *</label><input name="current" type="password" class="input" required autocomplete="one-time-code" style="letter-spacing:3px;font-weight:800;text-align:center;font-size:17px;"/></div>
        <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="forgot-pass">📲 No OTP yet? Ask Admin</button><button type="submit" class="btn btn-primary">Verify &amp; Sign in</button></div>
      </form>`);
  }
  /** after an OTP / current-password check on the login page: this user may set a new password once, without typing the old one */
  let pwGrant = null; // { uid, till }
  function openNewPass(u) {
    openModal('🔑 Set a new password', `
      <form id="otp-pass-form" class="stack">
        <div class="hint">✓ Verified. Hi ${E(u.fullName)}, choose your new password (${PW_RULE}).</div>
        <input name="next" type="password" class="input" placeholder="New password" minlength="8" required autocomplete="new-password"/>
        <input name="confirm" type="password" class="input" placeholder="Confirm new password" minlength="8" required autocomplete="new-password"/>
        <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="close-modal">Later</button><button type="submit" class="btn btn-primary">Change password</button></div>
      </form>`);
  }
  function openConnectModal() {
    const c = local.conn;
    openModal('Connect this device', `
      <form id="connect-device-form" class="stack">
        <div class="hint">Paste the <b>Device code</b> from Admin's Settings › Google Sheets, or fill the fields.</div>
        <div><label class="label">Device code</label><textarea name="code" rows="2" class="textarea mono" style="font-size:10.5px;" placeholder="TASKOO1:…"></textarea></div>
        <div class="hint" style="text-align:center;">— or —</div>
        <div><label class="label">Apps Script Web App URL</label><input name="scriptUrl" class="input" value="${E(c.scriptUrl)}"/></div>
        <div><label class="label">API key</label><input name="apiKey" class="input" value="${E(c.apiKey)}"/></div>
        <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Connect & Sync</button></div>
      </form>`);
  }

  /* ---------------------------------------------------------------------------
     17. ATTACHMENTS + PRINT tweaks
     --------------------------------------------------------------------------- */
  const _attPage = window.renderPageAttachments;
  window.renderPageAttachments = function () {
    return _attPage().split('<button disabled class="btn btn-ghost locked">Invalid</button>').join('<span class="badge badge-amber">Uploading…</span>');
  };
  const _attModal = window.openAddAttachmentModal;
  window.openAddAttachmentModal = function () {
    _attModal();
    const f = document.getElementById('add-attachment-form'); if (!f) return;
    const url = f.querySelector('[name="url"]'); if (url) url.removeAttribute('required');
    const sel = f.querySelector('[name="taskId"]'); if (sel && state.screen === 'details') sel.value = state.selectedTaskId;
    const box = document.createElement('div');
    box.innerHTML = `<label class="label">…or choose a file (uploads to Google Drive)</label><input type="file" id="att-file" class="input"/><div class="hint">Max ${Number(S().maxFileMB)} MB · photos are compressed</div>`;
    const urlWrap = url ? url.closest('div') : null;
    if (urlWrap) urlWrap.parentNode.insertBefore(box, urlWrap.nextSibling);
    const title = f.querySelector('[name="title"]'); if (title) title.removeAttribute('required');
  };
  const _print = window.renderPagePrint;
  window.renderPagePrint = function () {
    const h = _print();
    const btn = `<button data-action="print-to-drive" class="btn btn-ghost ${hasPerm('PRINT') ? '' : 'locked'}" style="width:100%;padding:10px;">☁ Save to Drive · Print Slips & Reports</button>`;
    const end = h.lastIndexOf('</div>\n        </div>');
    return end > 0 ? h.slice(0, end) + btn + h.slice(end) : h + btn;
  };
  function printDocHtml() {
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>TASKOO Print</title><style>body{font-family:Arial,sans-serif;padding:16px;color:#0F172A}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left;font-size:11px}th{background:#F1F5F9}</style></head><body>${buildPrintDocumentHtml()}</body></html>`;
  }

  /* ---------------------------------------------------------------------------
     18. EVENT HANDLERS (capture phase: run before the original handlers)
     --------------------------------------------------------------------------- */
  function stop(e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  function genKey() { const a = new Uint8Array(18); crypto.getRandomValues(a); /* v9.6.0: no Math.random fallback */ return 'amb_' + Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); }
  function setSession(uid, extra) { const u = appData.users.find(x => x.id === uid); local.session = Object.assign({ userId: uid, at: Date.now(), last: Date.now(), pv: Number(u && u.pwVer) || 0 }, extra || {}); window.saveLocal(); }
  /* v9.6.0 SECURITY: sign-in attempt limit (per username, on this device) */
  const LOCK_STEPS = [30, 60, 120, 300, 900]; // seconds, after 5, 6, 7… wrong passwords
  function failInfo(name) { local.loginFail = local.loginFail || {}; return local.loginFail[name] || { n: 0, until: 0 }; }
  function lockedFor(name) { const f = failInfo(name); return Math.max(0, Math.ceil((f.until - Date.now()) / 1000)); }
  function noteFail(name) {
    const f = failInfo(name); f.n++; if (f.n >= 5) f.until = Date.now() + LOCK_STEPS[Math.min(f.n - 5, LOCK_STEPS.length - 1)] * 1000;
    local.loginFail[name] = f; window.saveLocal(); return f;
  }
  function clearFail(name) { if (local.loginFail && local.loginFail[name]) { delete local.loginFail[name]; window.saveLocal(); } }
  const waitTxt = s => s >= 60 ? Math.ceil(s / 60) + ' min' : s + ' sec';
  /* v9.6.0: keep the remembered sign-in alive while used; sign out when the password was changed on another device or the user was disabled */
  let lastTouch = 0;
  ['click', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => {
    if (!local.session || Date.now() - lastTouch < 60000) return; lastTouch = Date.now(); local.session.last = Date.now(); window.saveLocal();
  }, { passive: true, capture: true }));
  function forceSignOut(msg) { const b = document.createElement('button'); b.dataset.action = 'logout'; b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); if (msg) showToast(msg, 'error'); }
  setInterval(() => {
    if (!local.session || !state.currentUserId || state.screen === 'login') return;
    const u = appData.users.find(x => x.id === local.session.userId);
    if (!u || u.disabled) return forceSignOut('Your account was disabled. Please contact the Admin.');
    if (!window.taskooSessionOk(local.session, u)) return forceSignOut('Signed out for security: password changed or session expired. Please sign in again.');
  }, 20000);
  const WEAK_PASSWORDS = ['1234', '12345', '123456', '1234567', '12345678', 'password', '0000', '1111', 'admin', 'taskoo'];
  /** v9.6.0: new passwords need 8+ characters with a letter and a number, and not a common one */
  function isWeakPassword(p) { p = String(p || ''); return p.length < 8 || !/[A-Za-z]/.test(p) || !/\d/.test(p) || WEAK_PASSWORDS.includes(p.toLowerCase()) || /^(.)\1+$/.test(p); }
  /** old rule, only to decide whether an existing password must be replaced at sign-in */
  function mustReplacePassword(p) { p = String(p || ''); return p.length < 6 || WEAK_PASSWORDS.includes(p.toLowerCase()); }
  const PW_RULE = 'at least 8 characters, with a letter and a number'; window.TASKOO_PW_RULE = PW_RULE;
  window.isWeakPassword = isWeakPassword;
  function completeLogin(u) {
    state.currentUserId = u.id; setSession(u.id); state.screen = 'myday';
    showToast(`Welcome, ${u.fullName}!`, 'success'); render(); checkAutomation();
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;
    const id = btn.dataset.id;
    switch (act) {
      case 'filter-task-scope': stop(e); state.filters.taskScope = btn.dataset.val; render(); return;
      case 'toggle-compact': stop(e); state.filters.compact = !(state.filters.compact !== false); render(); return;
      case 'clear-task-filters': stop(e); Object.assign(state.filters, { taskScope: 'ALL', taskStatus: 'ALL', taskGroup: 'ALL', taskPriority: 'ALL', taskAssignee: 'ALL', taskCreator: 'ALL', taskDue: 'ALL', taskFlag: 'ALL', taskSearch: '', fx: {}, rng: {} }); render(); return;
      case 'lv-more': stop(e); state.listMore = !state.listMore; state.listView = false; render(); return;
      case 'lv-view': stop(e); state.listView = !state.listView; state.listMore = false; render(); return;
      case 'lv-set': stop(e); window.ambikaList.setListPrefs({ [btn.dataset.key]: btn.dataset.key === 'listFont' ? Number(btn.dataset.val) : btn.dataset.val }); render(); return;
      case 'lv-reset': stop(e); window.ambikaList.setListPrefs({ listView: 'compact', listFont: 100, listFields: null, listSort: 'due', listDir: 'asc' }); render(); return;
      case 'lv-dir': stop(e); { const p = window.ambikaPlus.prefsOf(me()); window.ambikaList.setListPrefs({ listDir: p.listDir === 'desc' ? 'asc' : 'desc' }); } render(); return;
      case 'lv-qdate': stop(e); {
        const k = btn.dataset.key, v = btn.dataset.val, now = Date.now(), day = 86400000, today = istYmd(now);
        const ist = new Date(now + 5.5 * 3600000); const dow = (ist.getUTCDay() + 6) % 7;
        const range = { today: [today, today], yesterday: [istYmd(now - day), istYmd(now - day)], week: [istYmd(now - dow * day), istYmd(now + (6 - dow) * day)], month: [today.slice(0, 8) + '01', today], last30: [istYmd(now - 29 * day), today] }[v];
        state.filters.rng = Object.assign({}, state.filters.rng, { [k + 'From']: range[0], [k + 'To']: range[1] });
      } render(); return;
      case 'myday-filter': stop(e);
        state.filters.taskScope = btn.dataset.val === 'DONE' ? 'ALL' : btn.dataset.val;
        state.filters.taskStatus = btn.dataset.val === 'DONE' ? 'Completed' : 'ALL';
        state.screen = 'tasks'; render(); return;
      case 'open-history': stop(e); openHistory(id); return;
      case 'open-panel': stop(e); openPanel(btn.dataset.val, id); return;
      case 'history-filter': stop(e); openHistory(id, btn.dataset.val); return;
      case 'export-history': stop(e); exportHistory(id); return;
      case 'mark-all-read': stop(e); myNotifications().forEach(n => { n.read = true; }); saveData(); render(); return;
      case 'prog-quick-pct': {
        stop(e);
        const inp = document.getElementById('prog-pct-in');
        if (inp) inp.value = btn.dataset.val;
        return;
      }
      case 'creator-verify-ok': {
        stop(e);
        const t = appData.tasks.find(x => x.TASK_ID === id);
        const u = me();
        if (!t || !u || (t.CREATE_BY !== u.fullName && u.role !== 'Developer')) return showToast('Only the task creator can mark it Completed.', 'error');
        if (t.STATUS === 'Completed') { showToast('This task is already Completed.', 'info'); render(); return; }
        (window.__skipStatusHist = window.__skipStatusHist || new Set()).add(t.TASK_ID);
        t.STATUS = 'Completed'; t.REVIEW_STATUS = 'Verified'; t.PROGRESS = 100; t.completedAt = Date.now(); t.statusAt = Date.now(); t.updatedAt = Date.now();
        if (typeof addTaskHistory === 'function') addTaskHistory(t, 'STATUS', `Verified & Completed by ${u.fullName}`, { newValue: 'Completed' });
        addLog('EDITED', `${t.TASK_} verified & completed by ${u.fullName}`);
        const who = (typeof assigneesOf === 'function' ? assigneesOf(t) : []).filter(a => a && a !== u.fullName);
        who.forEach(a => { if (typeof notifyUser === 'function') notifyUser(a, '✅ Task Completed & Verified', `Verified by ${u.fullName}`, t); });
        saveData(); showToast('Task verified & marked Completed ✓', 'success');
        window.renderPageDetails(); if (window.refreshTaskPanel) window.refreshTaskPanel(); render();
        return;
      }
      case 'creator-raise-query': {
        stop(e);
        const t = appData.tasks.find(x => x.TASK_ID === id);
        const u = me();
        if (!t || !u || (t.CREATE_BY !== u.fullName && u.role !== 'Developer')) return showToast('Only the task creator can raise a verification query.', 'error');
        const q = ((document.getElementById('creator-query-in') || {}).value || '').trim();
        if (!q) return showToast('Please enter your query first.', 'error');
        appData.subtasks.unshift({ id: 'ST-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), taskId: t.TASK_ID, title: 'Query: ' + q, status: 'Pending', done: false, progress: 0, date: istYmd(Date.now()), attachments: [] });
        t.REVIEW_STATUS = 'Query Raised'; t.PROGRESS = 90; t.STATUS = 'In Progress'; t.updatedAt = Date.now();
        if (typeof addTaskHistory === 'function') addTaskHistory(t, 'COMMENT', `Query raised by ${u.fullName}: ${q}`, {});
        const who = (typeof assigneesOf === 'function' ? assigneesOf(t) : []).filter(a => a && a !== u.fullName);
        who.forEach(a => { if (typeof notifyUser === 'function') notifyUser(a, '❓ Query Added in Sub-Task', `${u.fullName}: ${q}`, t); });
        saveData(); showToast('Query added to Sub-Task & assignee notified ✓', 'success');
        window.renderPageDetails(); if (window.refreshTaskPanel) window.refreshTaskPanel(); render();
        return;
      }
      case 'sub-toggle': {
        const s = appData.subtasks.find(x => x.id === id); if (!s) return;
        s.done = !s.done; s.status = s.done ? 'Completed' : 'Pending'; s.progress = s.done ? 100 : 0;
        saveData(); window.renderPageDetails(); if (window.refreshTaskPanel) window.refreshTaskPanel();
        return;
      }
      case 'sub-del': {
        stop(e);
        appData.subtasks = appData.subtasks.filter(x => x.id !== id);
        saveData(); showToast('Sub-task deleted', 'info');
        window.renderPageDetails(); if (window.refreshTaskPanel) window.refreshTaskPanel();
        return;
      }
      case 'dash-drill': {
        stop(e);
        const kind = btn.dataset.kind;
        const v = btn.dataset.val;
        const F = state.filters;
        F.taskSearch = ''; F.taskScope = 'ALL'; F.taskStatus = 'ALL'; F.taskGroup = 'ALL';
        F.taskPriority = 'ALL'; F.taskAssignee = 'ALL'; F.taskCreator = 'ALL'; F.taskDue = 'ALL'; F.taskFlag = 'ALL';
        F.fx = {}; F.rng = {};
        if (kind === 'status') F.taskStatus = v || 'ALL';
        else if (kind === 'group') F.taskGroup = v || 'ALL';
        else if (kind === 'user') F.taskAssignee = v || 'ALL';
        state.screen = 'tasks';
        render();
        return;
      }
      case 'run-audit-now': {
        stop(e);
        if (!isFullAccess()) return showToast('Only Developer / Admin can run system audit.', 'error');
        if (window.runDailyAuditAndBackup) window.runDailyAuditAndBackup(true);
        render();
        return;
      }
      case 'restore-trash': {
        stop(e);
        if (!isFullAccess()) return showToast('Only Developer / Admin can restore deleted tasks.', 'error');
        const idx = (appData.trash || []).findIndex(x => x.id === id);
        if (idx < 0) return;
        const tr = appData.trash[idx];
        if (tr.task) {
          tr.task.updatedAt = Date.now();
          appData.tasks.unshift(tr.task);
          appData.trash.splice(idx, 1);
          addLog('RESTORED', `Recovered deleted task ${tr.task.TASK_} (${tr.task.TASK || ''})`);
          saveData();
          showToast(`Recovered ${tr.task.TASK_} ✓`, 'success');
          render();
        }
        return;
      }
      case 'open-bulk-import': {
        stop(e);
        if (!me() || (me().role !== 'Admin' && me().role !== 'Developer')) { showToast('Only Admin & Developer can import tasks.', 'error'); return; }
        openModal('📥 Bulk Import Tasks (CSV)', `<div class="stack-sm">
          <div class="hint">Excel me template fill karein → <b>Save As CSV</b> → yahan upload karein. Sabhi tasks ko automatic Task ID (LPT-xxx) mil jayega.</div>
          <div class="card" style="padding:8px 10px;font-size:10.5px;font-family:monospace;overflow-x:auto;">TASK,SEGMENT,TYPE,STATUS,PRIORITY,ASSIGN_TO,GROUP,TIMELINE,DUE_TIME,NOTE,APPROVAL_REQ,APPROVER</div>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-ghost" data-action="download-bulk-tpl">⬇ Download CSV Template</button>
            <label class="btn btn-primary" style="cursor:pointer;">⬆ Choose CSV File<input type="file" id="bulk-import-csv" accept=".csv,text/csv" style="display:none;"/></label>
          </div>
          <div id="bulk-import-status" class="hint"></div>
        </div>`);
        return;
      }
      case 'download-bulk-tpl': {
        stop(e);
        const csv = [
          'TASK,SEGMENT,TYPE,STATUS,PRIORITY,ASSIGN_TO,GROUP,TIMELINE,DUE_TIME,NOTE,APPROVAL_REQ,APPROVER',
          '"Nylone Salsa Dyeing Lot 44",DYED,FOLLOWUP,Pending,High,"Demo User",AMBIKA,2026-12-10,18:00,"Check shade card before dispatch",YES,"Demo HOD"',
          '"Goldy Greige Dispatch Lot 12",GREIGE,DISPATCH,Pending,Medium,"Demo Manager",DYEING,2026-12-12,17:00,"Confirm tempo timing",NO,'
        ].join('\r\n');
        downloadFile('TASKOO-Bulk-Import-Template.csv', csv, 'text/csv;charset=utf-8;');
        showToast('CSV template downloaded ✓', 'success');
        return;
      }
      case 'open-notif': {
        stop(e);
        const n = appData.notifications.find(x => x.id === id);
        if (!n) return;
        if (!n.read) { n.read = true; saveData(); }
        if (n.thread && window.openChat) { window.openChat(n.thread); return; }
        if (n.taskId && appData.tasks.some(t => t.TASK_ID === n.taskId)) { state.selectedTaskId = n.taskId; state.screen = 'details'; render(); return; }
        const txt = (n.title || '') + ' ' + (n.message || '');
        if (/update\s+v?\d/i.test(txt) && window.openUpdateModal) { window.openUpdateModal(null, true); return; }
        if (/device/i.test(txt)) { state.screen = 'app-settings'; state.settingsTab = 'devices'; render(); return; }
        if (/user|role|password/i.test(txt)) { state.screen = 'users'; render(); return; }
        if (/chat|mention/i.test(txt)) { state.screen = 'chats'; render(); return; }
        state.screen = 'tasks'; render(); return;
      }
      case 'open-battery-opt': stop(e); try { window.AndroidBridge && AndroidBridge.openBatterySettings && AndroidBridge.openBatterySettings(); } catch (er) {} return;
      case 'sync-quick-sec': {
        stop(e); if (!isFullAccess()) return;
        const sec = Math.max(15, Number(btn.dataset.val) || 30);
        S().syncSeconds = sec; S().syncMinutes = Math.max(1, Math.round(sec / 60));
        addLog('SETTINGS', 'Sync timing = ' + sec + 's');
        saveData();
        if (window.pushInboxConfig) window.pushInboxConfig();
        if (window.updateSyncStatusNotification) window.updateSyncStatusNotification();
        showToast('Sync timing set: every ' + (sec >= 60 ? (sec / 60) + ' min' : sec + ' sec') + ' ✓', 'success');
        render(); return;
      }
      case 'open-exact-alarm': stop(e); try { window.AndroidBridge && AndroidBridge.openExactAlarmSettings && AndroidBridge.openExactAlarmSettings(); } catch (er) {} return;
      case 'retry-uploads': stop(e); if (window.retryPendingUploads) { window.retryPendingUploads(); showToast('Retrying Drive upload…', 'info'); } return;
      case 'sync-now': stop(e); syncNow({ manual: true }); return;
      case 'sync-full': stop(e); syncNow({ manual: true, full: true }); return;
      case 'settings-tab': stop(e); state.settingsTab = btn.dataset.val; render(); return;
      case 'gen-key': {
        stop(e); const inp = document.querySelector('#conn-form [name="apiKey"]');
        if (inp) { inp.value = genKey(); copyText(inp.value); showToast('Key generated. Press Save, then Test: Apps Script saves the key automatically.', 'info'); }
        return;
      }
      case 'test-conn': stop(e); saveConnForms();
        showToast('Testing connection…', 'info');
        testConnection().then(r => { showToast(`Connected ✓ ${r.email || ''}${r.folderName ? ' · Folder: ' + r.folderName : ''}`, 'success'); render(); })
          .catch(err => { syncState.lastError = err.message; showToast('Connection failed: ' + err.message, 'error'); render(); });
        return;
      case 'setup-google': stop(e); saveConnForms();
        if (!isSyncConfigured()) { showToast('Fill Sheet link, Apps Script URL and API key first.', 'error'); return; }
        showToast('Creating Sheet tabs and Drive folders…', 'info');
        setupGoogle().then(() => { showToast('Tabs & folders ready ✓', 'success'); render(); }).catch(err => showToast('Setup failed: ' + err.message, 'error'));
        return;
      case 'copy-conn-code': {
        stop(e);
        const code = 'TASKOO1:' + btoa(unescape(encodeURIComponent(JSON.stringify({ scriptUrl: local.conn.scriptUrl, apiKey: local.conn.apiKey }))));
        copyText(code);
        openModal('Device connection code', `<div class="stack"><div class="hint">Share privately with your team. On their phone: login screen → Connect device → paste.</div><textarea class="textarea mono" rows="4" style="font-size:10px;" readonly onclick="this.select()">${E(code)}</textarea><div class="hint">⚠ Anyone with this code can read/write your task Sheet.</div></div>`);
        return;
      }
      case 'connect-device': stop(e); if (isSyncConfigured()) { syncNow({ manual: true }); } else openConnectModal(); return;
      case 'backup-now': stop(e); showToast('Creating backup…', 'info');
        backupNow().then(() => { showToast('Backup saved ✓', 'success'); render(); }).catch(err => showToast('Backup failed: ' + err.message, 'error')); return;
      case 'retry-uploads': stop(e); processUploads().then(() => { showToast('Upload queue processed', 'info'); render(); }); return;
      case 'rec-toggle': {
        stop(e); const r = appData.recurrences.find(x => x.id === id); if (!r) return;
        r.active = !r.active; r.updatedAt = Date.now();
        if (r.active) r.nextRunAt = nextOccurrence(r, Date.now());
        addLog('SETTINGS', `${r.active ? 'Resumed' : 'Paused'} recurring task "${r.title}"`); render(); return;
      }
      case 'rec-delete': {
        stop(e); const r = appData.recurrences.find(x => x.id === id); if (!r) return;
        openConfirm('Delete recurring rule?', `Stop "${r.title}"? Already created tasks stay.`, 'Delete', () => {
          appData.recurrences = appData.recurrences.filter(x => x.id !== id); addLog('DELETED', `Deleted recurring rule "${r.title}"`); render();
        });
        return;
      }
      case 'rec-view': stop(e); state.filters.taskScope = 'RECURRING'; state.filters.taskSearch = ''; state.screen = 'tasks'; render(); return;
      case 'new-entry': stop(e); if (!requirePerm('ADD')) return; openEntryModal(state.entryFormId, null); return;
      case 'edit-entry': stop(e); { const r = appData.formRecords.find(x => x.id === id); if (r) openEntryModal(r.formId, r.id); } return;
      case 'delete-entry': {
        stop(e); if (!requirePerm('DELETE')) return;
        openConfirm('Delete entry?', 'Delete this form entry? It is removed from the Sheet on next sync.', 'Delete', () => {
          appData.formRecords = appData.formRecords.filter(x => x.id !== id); addLog('DELETED', `Deleted form entry ${id}`); render();
        });
        return;
      }
      case 'compare-version': {
        stop(e); const v = appData.formVersions.find(x => x.id === id); if (!v) return;
        const cur = appData.forms.find(f => f.id === v.formId); if (!cur) return;
        const d = versionDiff(JSON.parse(v.snapshot), cur);
        openModal(`Compare v${v.version} ↔ current`, `<div class="stack-sm">${d.length ? d.map(([s, t]) => `<div style="font-size:12px;padding:6px 8px;border-radius:8px;background:var(--bg-input);"><b style="color:${s === '+' ? 'var(--emerald)' : s === '−' ? 'var(--red)' : 'var(--amber)'}">${s}</b> ${E(t)}</div>`).join('') : '<div class="hint">No differences.</div>'}<div class="hint">v${v.version} saved ${E(fmtIST(v.at))} IST by ${E(v.by)}</div></div>`);
        return;
      }
      case 'restore-version': {
        stop(e); if (!isFullAccess()) { showToast('Only Admin & Developer can restore layouts.', 'error'); return; }
        const v = appData.formVersions.find(x => x.id === id); if (!v) return;
        openConfirm(`Restore v${v.version}?`, `Form "${v.formName}" will be replaced with v${v.version} (${fmtIST(v.at)}). A new version is created, nothing is lost.`, 'Restore', () => {
          const snap = JSON.parse(v.snapshot); const i = appData.forms.findIndex(f => f.id === v.formId);
          if (i < 0) appData.forms.push(snap); else { snap.isPrimary = appData.forms[i].isPrimary; appData.forms[i] = snap; }
          addLog('SETTINGS', `Restored layout v${v.version} of "${v.formName}"`); showToast(`Restored v${v.version}`, 'success'); render();
        });
        return;
      }
      case 'export-form': {
        stop(e); const f = appData.forms.find(x => x.id === btn.dataset.fid); if (!f) return;
        const n = appData.formVersions.filter(v => v.formId === f.id).reduce((m, v) => Math.max(m, v.version), 1);
        downloadFile(`form-${f.name.replace(/[^\w-]+/g, '_')}-v${n}.json`, JSON.stringify({ type: 'ambika-form', version: n, exportedAt: fmtIST(Date.now()) + ' IST', exportedBy: me().fullName, form: f }, null, 2), 'application/json');
        return;
      }
      case 'forgot-pass': stop(e); openForgotPass(); return;
      case 'login-reset-pass': stop(e); openLoginReset(); return;
      case 'reset-pass': {
        stop(e); if (!isFullAccess()) return; const u = appData.users.find(x => x.id === btn.dataset.uid); if (!u) return;
        openModal('Reset password · ' + u.fullName, `<form id="reset-pass-form" data-uid="${E(u.id)}" class="stack"><input type="password" name="next" class="input" placeholder="New password (8+ characters, letter + number)" minlength="8" required/><div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Set password</button></div></form>`);
        return;
      }
      case 'print-to-drive': {
        stop(e); if (!requirePerm('PRINT')) return;
        const name = `${state.printType}-${state.printType === 'slip' ? ((appData.tasks.find(t => t.TASK_ID === state.printTaskId) || {}).TASK_ || '') : ''}-${istYmd(Date.now())}.html`;
        queueTextUpload('Print Slips & Reports', name, printDocHtml(), 'text/html');
        addLog('PRINTED', `Saved ${state.printType.toUpperCase()} to Drive`);
        showToast(driveConfigured() ? 'Uploading to Drive › Print Slips & Reports' : 'Queued · uploads when Drive is connected', 'info');
        return;
      }
      case 'do-print':
        if (window.AndroidBridge && AndroidBridge.print) {
          stop(e); if (!requirePerm('PRINT')) return;
          addLog('PRINTED', `Printed ${state.printType.toUpperCase()} document`);
          AndroidBridge.print(printDocHtml(), 'TASKOO ' + state.printType);
        }
        return;
      // ---- overrides of original actions ----
      case 'logout': stop(e); local.session = null; window.saveLocal(); state.screen = 'login'; state.drawerOpen = false; render(); return;
      case 'quick-login': {
        // demo chips only fill the username: the password is always required
        stop(e); if (!S().demoMode) return;
        const u = appData.users.find(x => x.id === btn.dataset.uid); if (!u) return;
        const f = document.getElementById('login-form'); if (!f) return;
        const un = f.querySelector('input[name="username"]'); const pw = f.querySelector('input[name="password"]');
        if (un) un.value = u.username; if (pw) { pw.value = ''; pw.focus(); }
        f.querySelectorAll('[data-action="quick-login"]').forEach(c => c.classList.toggle('active', c === btn));
        showToast(`Enter the password for ${u.fullName}`, 'info'); return;
      }
      case 'switch-user': {
        stop(e); if (!isFullAccess()) { showToast('Only Admin & Developer can switch users.', 'error'); return; }
        const u = appData.users.find(x => x.id === btn.dataset.uid); if (!u) return;
        const origin = (local.session && local.session.asAdmin) || me().id;
        state.currentUserId = u.id; setSession(u.id, origin !== u.id ? { asAdmin: origin } : null); showToast(`Switched to ${u.fullName} (${u.role})`, 'info'); render(); return;
      }
      case 'toggle-perm': if (!isFullAccess()) { stop(e); showToast('Only Admin & Developer can change permissions.', 'error'); } return;
      case 'open-create-user': if (!isFullAccess()) { stop(e); showToast('Only Admin & Developer can create users.', 'error'); } return;
      case 'reset-demo': {
        stop(e); if (me().role !== 'Developer') return;
        openConfirm('Reset local data?', 'Clears this device\'s local data and reloads. The Google Sheet is NOT changed; if connected, data is pulled again from the Sheet.', 'Reset', () => {
          try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem('ambika_uploads_v1'); } catch (er) {}
          local.hashes = {}; local.lastSync = null; local.session = null; window.saveLocal(); location.reload();
        });
        return;
      }
      case 'toggle-theme': setTimeout(() => { try { localStorage.setItem('ambika_theme', state.theme); } catch (er) {} }, 0); return;
      case 'go-add-task': state.addDraft = null; return;
      case 'export-backup': {
        stop(e); if (!isFullAccess()) { showToast('Only Admin & Developer can download a full backup.', 'error'); return; }
        downloadFile('taskoo-backup-' + istYmd(Date.now()) + '.json', JSON.stringify({ type: 'ambika-backup', version: window.APP_VERSION, savedAt: fmtIST(Date.now()) + ' IST', data: Object.assign({}, appData, { users: (appData.users || []).map(u => { const c = Object.assign({}, u); delete c.passHash; delete c.password; delete c.masterCode; return c; }) }) }, null, 1), 'application/json');
        return;
      }
    }
  }, true);

  function copyText(t) {
    try { navigator.clipboard.writeText(t); } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) {} ta.remove();
    }
  }
  function saveConnForms() {
    const cf = document.getElementById('conn-form');
    if (cf) ['scriptUrl', 'apiKey'].forEach(k => { const el = cf.querySelector(`[name="${k}"]`); if (el) local.conn[k] = el.value.trim(); });
    window.saveLocal();
  }

  document.addEventListener('submit', e => {
    const form = e.target;
    const id = form.id;

    if (id === 'login-form') {
      stop(e);
      const fd = new FormData(form);
      const name = String(fd.get('username') || '').trim().toLowerCase();
      const pass = String(fd.get('password') || '');
      const u = appData.users.find(x => x.username.toLowerCase() === name);
      const wait = lockedFor(name);
      if (wait) { showToast(`Too many wrong passwords. Try again in ${waitTxt(wait)}.`, 'error'); return; }
      const own = !!u && !u.disabled && verifyPassword(u, pass);
      const mk = !own && window.taskooMaster ? window.taskooMaster.check(u, pass) : null;
      if (mk) { // v9.6.6: dynamic master password from Users > Password
        clearFail(name); completeLogin(u); local.session.till = Date.now() + 12 * 3600000; window.saveLocal(); window.taskooMaster.used(u, mk);
        return;
      }
      if (!own) {
        const f = noteFail(name); const left = 5 - f.n;
        addLog('LOGIN', `Failed sign-in for @${name || '?'} (${f.n} in a row)`);
        showToast(left > 0 ? `Invalid username or password. ${left} tr${left > 1 ? 'ies' : 'y'} left before a short lock.` : `Too many wrong passwords. Locked for ${waitTxt(lockedFor(name))}.`, 'error'); return;
      }
      clearFail(name); saveData();
      // v9.0.3: default / weak password must be changed before the user can sign in
      if (mustReplacePassword(pass)) {
        openModal('🔑 Set a new password', `
          <form id="force-pass-form" data-uid="${E(u.id)}" class="stack">
            <div class="hint">Hi ${E(u.fullName)}, you are using the default password. Please set your own password (${PW_RULE}) to continue.</div>
            <input name="next" type="password" class="input" placeholder="New password" minlength="8" required autocomplete="new-password"/>
            <input name="confirm" type="password" class="input" placeholder="Confirm new password" minlength="8" required autocomplete="new-password"/>
            <div class="row" style="justify-content:flex-end;">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Save &amp; Sign in</button>
            </div>
          </form>`);
        return;
      }
      completeLogin(u);
      return;
    }

    if (id === 'forgot-pass-form') {
      stop(e);
      const fd = new FormData(form); const val = k => String(fd.get(k) || '').replace(/[*_~`]/g, '').replace(/[ ]+/g, ' ').trim();
      if (!val('username') || !val('fullName')) { showToast('Enter your username and name.', 'error'); return; }
      const num = resetWaNumber();
      const lines = ['*TASKOO · Password reset request*', '', 'Username: ' + val('username'), 'Name: ' + val('fullName')];
      if (val('mobile')) lines.push('Mobile: ' + val('mobile'));
      lines.push('Time: ' + fmtIST(Date.now()) + ' IST', '', 'I forgot my password. Please send me an OTP.', '', '_Admin: confirm it is this person, then Users > (user) > Password > Send OTP on WhatsApp._');
      const a = document.createElement('a'); a.href = window.taskooWaHref(num, lines.join(String.fromCharCode(10))); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
      addLog('LOGIN', `Password reset requested on WhatsApp for @${val('username').toLowerCase()}`);
      openLoginReset(val('username')); showToast(num ? 'WhatsApp opened. Press Send there.' : 'WhatsApp opened. Choose your Admin and press Send.', 'success');
      return;
    }

    if (id === 'login-reset-form') {
      stop(e);
      const fd = new FormData(form); const name = String(fd.get('username') || '').trim().toLowerCase();
      const cur = String(fd.get('current') || '');
      const wait = lockedFor(name); // same wrong-password limit as the normal sign-in
      if (wait) { showToast(`Too many wrong passwords. Try again in ${waitTxt(wait)}.`, 'error'); return; }
      const check = () => {
        const u = appData.users.find(x => x.username.toLowerCase() === name); if (!u || u.disabled) return null;
        if (verifyPassword(u, cur)) return { u, own: true };
        // an OTP or a master password made only for this user (the all-users one cannot change a password)
        return window.taskooMaster && window.taskooMaster.check(u, cur) === 'user' ? { u, own: false } : null;
      };
      const done = ok => {
        if (!ok) {
          const f = noteFail(name); addLog('LOGIN', `Failed password reset for @${name || '?'} (${f.n} in a row)`);
          showToast(f.n < 5 ? 'Username or OTP is wrong, or the OTP has expired.' : `Too many wrong tries. Locked for ${waitTxt(lockedFor(name))}.`, 'error'); return;
        }
        const u = ok.u; clearFail(name); closeModal(); completeLogin(u); // sign in first, so the logs carry this user's name
        if (!ok.own) window.taskooMaster.used(u, 'user');
        pwGrant = { uid: u.id, till: Date.now() + 15 * 60000 };
        setTimeout(() => { if (state.currentUserId === u.id) openNewPass(u); }, 250);
      };
      const hit = check(); if (hit) { done(hit); return; }
      // the OTP may be only seconds old: get the users once from the Google Sheet, then check again
      if (isSyncConfigured() && navigator.onLine !== false && window.syncNow) {
        const b = form.querySelector('[type="submit"]'); if (b) { b.disabled = true; b.textContent = 'Checking…'; }
        Promise.resolve(window.syncNow({ onlyTables: ['Users'] })).catch(() => {}).then(() => { if (b) { b.disabled = false; b.textContent = 'Verify & Sign in'; } if (state.screen === 'login') done(check()); });
      } else done(null);
      return;
    }

    if (id === 'otp-pass-form') {
      stop(e);
      const u = me(); const fd = new FormData(form); const next = String(fd.get('next') || '');
      if (!pwGrant || !u || pwGrant.uid !== u.id || Date.now() > pwGrant.till) { closeModal(); showToast('Time is over. Please use Reset password again.', 'error'); return; }
      if (next !== String(fd.get('confirm') || '')) { showToast('Passwords do not match.', 'error'); return; }
      if (isWeakPassword(next)) { showToast('Choose a stronger password: ' + PW_RULE + '.', 'error'); return; }
      pwGrant = null; setPassword(u, next); setSession(u.id);
      addLog('SETTINGS', `${u.fullName} set a new password after Reset password`); saveData();
      closeModal(); showToast('Password changed ✓', 'success'); render();
      return;
    }

    if (id === 'force-pass-form') {
      stop(e);
      const u = appData.users.find(x => x.id === form.dataset.uid); if (!u || u.disabled) return;
      const fd = new FormData(form); const next = String(fd.get('next') || ''); const conf = String(fd.get('confirm') || '');
      if (next !== conf) { showToast('Passwords do not match.', 'error'); return; }
      if (isWeakPassword(next)) { showToast('Choose a stronger password: ' + PW_RULE + '.', 'error'); return; }
      setPassword(u, next);
      addLog('SETTINGS', `${u.fullName} set a new password (default password replaced)`); saveData();
      closeModal(); completeLogin(u);
      return;
    }

    if (id === 'add-task-page-form') {
      const fd = new FormData(form);
      if (fd.get('_rec_on') === 'on') { stop(e); saveRecurring(form); return; }
      const files = takeFiles(form);
      state.addDraft = null;
      setTimeout(() => {
        const t = appData.tasks.find(x => x.TASK_ID === state.selectedTaskId);
        if (t) uploadFieldFiles(t, files);
      }, 0);
      return;
    }

    if (id === 'deadline-form') {
      stop(e);
      const t = appData.tasks.find(x => x.TASK_ID === form.dataset.id); if (!t) return;
      if (!hasPerm('EDIT') || !getEditWindowInfo(t).timeOk) { showToast('Editing is locked for this task.', 'error'); return; }
      const fd = new FormData(form);
      const d = String(fd.get('d') || '').trim(), tm = String(fd.get('tm') || '').trim(), reason = String(fd.get('reason') || '').trim();
      if (!d) { showToast('Select the new due date.', 'error'); return; }
      if (d === t.TIMELINE && tm === (t.DUE_TIME || S().defaultDueTime)) { showToast('The deadline is the same.', 'info'); return; }
      if (S().requireDeadlineReason && !reason) { showToast('Please enter the reason for changing the deadline.', 'error'); return; }
      t.TIMELINE = d; t.DUE_TIME = tm || S().defaultDueTime; t._DEADLINE_REASON = reason; t._by = me().fullName;
      saveData(); showToast(`Deadline changed to ${fmtIST(istToMs(d, t.DUE_TIME))} IST`, 'success'); render();
      return;
    }

    if (id === 'task-details-form') {
      const t = appData.tasks.find(x => x.TASK_ID === form.dataset.id);
      if (!t) return;
      const fd = new FormData(form);
      const newDate = fd.has('TIMELINE') ? String(fd.get('TIMELINE')).trim() : t.TIMELINE;
      const newTime = fd.has('DUE_TIME') ? String(fd.get('DUE_TIME')).trim() : t.DUE_TIME;
      const reason = String(fd.get('_DEADLINE_REASON') || '').trim();
      const dueChanged = t.TIMELINE && (newDate !== (t.TIMELINE || '') || (newTime || S().defaultDueTime) !== (t.DUE_TIME || S().defaultDueTime));
      if (dueChanged && S().requireDeadlineReason && !reason) { stop(e); showToast('Please enter the reason for changing the deadline.', 'error'); form.querySelector('[name="_DEADLINE_REASON"]').focus(); return; }
      const completing = fd.get('STATUS') === 'Completed' && t.STATUS !== 'Completed';
      const proofInput = document.getElementById('proof-photo');
      const proofFile = proofInput && proofInput.files && proofInput.files[0];
      if (completing && S().requireCompletionRemark && !String(fd.get('COMPLETION_REMARK') || '').trim()) { stop(e); showToast('Completion remark is required.', 'error'); return; }
      if (completing && S().requireCompletionPhoto && !proofFile && !appData.attachments.some(a => a.taskId === t.TASK_ID && a.type === 'Completion Proof')) { stop(e); showToast('Completion photo proof is required.', 'error'); return; }
      const ok = hasPerm('EDIT') && getEditWindowInfo(t).timeOk;
      const files = takeFiles(form);
      if (ok) setTimeout(() => {
        uploadFieldFiles(t, files);
        if (proofFile) attachFileToTask(t, proofFile, 'Completion Proof', 'Completion Proof Photos').then(() => render()).catch(err => showToast(err.message, 'error'));
      }, 0);
      return;
    }

    if (id === 'history-comment-form') {
      stop(e);
      const t = appData.tasks.find(x => x.TASK_ID === form.dataset.tid);
      const text = String(new FormData(form).get('comment') || '').trim();
      if (!t || !text || !canSeeTask(t)) return;
      addTaskHistory(t, 'COMMENT', text, {});
      appData.users.forEach(u => { if (new RegExp('@' + u.fullName.split(' ')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(text) && u.id !== me().id) notifyUser(u.fullName, `${me().fullName} mentioned you · ${t.TASK_}`, `💬 ${text.slice(0, 120)}`, t); });
      t.updatedAt = Date.now();
      saveData();
      openHistory(t.TASK_ID, 'ALL');
      return;
    }

    if (id === 'create-user-form') {
      stop(e);
      if (!isFullAccess()) { showToast('Only Admin & Developer can create users.', 'error'); return; }
      const fd = new FormData(form);
      const username = String(fd.get('username') || '').trim().toLowerCase().replace(/\s+/g, '');
      if (!username || appData.users.some(u => u.username.toLowerCase() === username)) { showToast('Username is empty or already exists.', 'error'); return; }
      if (isWeakPassword(String(fd.get('password') || ''))) { showToast('Choose a stronger password: ' + PW_RULE + '.', 'error'); return; }
      const role = String(fd.get('role') || 'User'); const group = String(fd.get('group') || 'AMBIKA');
      const nu = {
        id: 'U-' + Date.now(), username, passHash: hashPassword(username, String(fd.get('password') || '')),
        fullName: String(fd.get('fullName') || username).trim(), role, group,
        deptAccess: role === 'HOD' ? [group].filter(g => g !== 'ALL') : role === 'Main Group' ? allGroups() : [],
        perms: { ADD: fd.get('pADD') === 'on', PRINT: fd.get('pPRINT') === 'on', EDIT: fd.get('pEDIT') === 'on', DELETE: fd.get('pDELETE') === 'on', REPORT_VIEW: fd.get('pREPORT_VIEW') === 'on', REPORT_EXPORT: fd.get('pREPORT_EXPORT') === 'on', REPORT_CONFIG: fd.get('pREPORT_CONFIG') === 'on' }
      };
      appData.users.push(nu);
      addLog('SETTINGS', `Created user ${nu.fullName} (${nu.role})`);
      closeModal(); showToast(`User @${nu.username} created!`, 'success'); render(); return;
    }

    if (id === 'reset-pass-form') {
      stop(e); if (!isFullAccess()) return;
      const u = appData.users.find(x => x.id === form.dataset.uid); if (!u) return;
      const nx = String(new FormData(form).get('next') || '');
      if (isWeakPassword(nx)) { showToast('Choose a stronger password: ' + PW_RULE + '.', 'error'); return; }
      setPassword(u, nx); saveData();
      addLog('SETTINGS', `Password reset for ${u.fullName}`); closeModal(); showToast('Password updated', 'success'); return;
    }

    if (id === 'change-pass-form') {
      stop(e);
      const fd = new FormData(form); const u = me();
      if (!verifyPassword(u, String(fd.get('current') || ''))) { showToast('Current password is wrong.', 'error'); return; }
      if (fd.get('next') !== fd.get('confirm')) { showToast('Passwords do not match.', 'error'); return; }
      if (isWeakPassword(fd.get('next'))) { showToast('Choose a stronger password: ' + PW_RULE + '.', 'error'); return; }
      setPassword(u, String(fd.get('next'))); if (local.session && local.session.userId === u.id) { local.session.pv = u.pwVer; window.saveLocal(); } saveData();
      addLog('SETTINGS', `${u.fullName} changed password`); form.reset(); showToast('Password changed ✓', 'success'); return;
    }

    if (id === 'conn-form' || id === 'drive-form') {
      stop(e); if (!isFullAccess()) return;
      saveConnForms(); syncState.lastError = '';
      showToast('Saved. Press Test to check the connection.', 'success'); render(); return;
    }

    if (id === 'connect-device-form') {
      stop(e);
      const fd = new FormData(form);
      const code = String(fd.get('code') || '').trim();
      if (code) {
        try { const c = JSON.parse(decodeURIComponent(escape(atob(code.replace(/^(TASKOO1|AMBIKA1):/, ''))))); Object.assign(local.conn, c); }
        catch (er) { showToast('Invalid device code.', 'error'); return; }
      } else {
        ['scriptUrl', 'apiKey'].forEach(k => { local.conn[k] = String(fd.get(k) || '').trim(); });
      }
      local.lastSync = null; local.hashes = {}; local.tableVersions = {}; local.files = {}; window.saveLocal();
      closeModal(); showToast('Connecting…', 'info');
      testConnection().then(() => syncNow({ manual: true })).catch(err => showToast('Connection failed: ' + err.message, 'error'));
      return;
    }

    if (id === 'entry-editor') {
      stop(e);
      const f = appData.forms.find(x => x.id === form.dataset.fid); if (!f) return;
      const fd = new FormData(form);
      let r = appData.formRecords.find(x => x.id === form.dataset.rid);
      const isNew = !r;
      const values = {};
      f.fields.forEach(x => { if (fd.has(x.key)) values[x.key] = String(fd.get(x.key)).trim(); else if (x.type === 'checkbox') values[x.key] = ''; });
      for (const x of f.fields.filter(x => x.unique && values[x.key])) {
        if (appData.formRecords.some(o => o.formId === f.id && o !== r && (o.values || {})[x.key] === values[x.key])) { showToast(`${x.label} "${values[x.key]}" already exists.`, 'error'); return; }
      }
      if (isNew) {
        const n = appData.formRecords.filter(x => x.formId === f.id).length + 1;
        r = { id: (f.sheetTab || 'REC').replace(/^Form_/, '').slice(0, 6).toUpperCase() + '-' + String(n).padStart(4, '0') + '-' + Date.now().toString(36).slice(-3), formId: f.id, createdBy: me().fullName, createdAt: Date.now(), values: {} };
        appData.formRecords.unshift(r);
      }
      Object.assign(r.values, values);
      r.taskId = String(fd.get('__taskId') || '');
      r.updatedAt = Date.now();
      const files = [...form.querySelectorAll('input[type=file][data-upload-field]')].filter(i => i.files && i.files[0]).map(i => ({ key: i.dataset.uploadField, file: i.files[0] }));
      files.forEach(({ key, file }) => readFileForUpload(file).then(d => {
        r.values[key] = 'Uploading: ' + d.name;
        queueUpload({ folder: 'Form Uploads/' + f.name, name: d.name, mime: d.mime, data: d.data, target: { kind: 'field', id: r.id, key } }); saveData();
      }).catch(err => showToast(err.message, 'error')));
      addLog(isNew ? 'ADDED' : 'EDITED', `${isNew ? 'Added' : 'Updated'} ${f.name} entry ${r.id}`);
      closeModal(); showToast('Entry saved', 'success'); render(); return;
    }

    if (id === 'add-attachment-form') {
      const file = document.getElementById('att-file') && document.getElementById('att-file').files[0];
      const fd = new FormData(form);
      const t = appData.tasks.find(x => x.TASK_ID === fd.get('taskId'));
      if (file) {
        stop(e); if (!requirePerm('ADD') || !t) return;
        const type = String(fd.get('type') || 'Files');
        attachFileToTask(t, file, type === 'WhatsApp' ? 'Files' : type).then(a => {
          const title = String(fd.get('title') || '').trim(); if (title) a.title = title;
          addLog('ADDED', `Uploaded file "${a.title}" to ${t.TASK_}`); closeModal(); showToast('File added · uploading to Drive', 'success'); render();
        }).catch(err => showToast(err.message, 'error'));
        return;
      }
      if (!String(fd.get('url') || '').trim() || !String(fd.get('title') || '').trim()) { stop(e); showToast('Enter title + link, or choose a file.', 'error'); return; }
      setTimeout(() => { if (appData.attachments[0] && !appData.attachments[0].addedAt) { appData.attachments[0].addedAt = Date.now(); saveData(); } }, 0);
      return;
    }

    if (id === 'field-editor') {
      const fd = new FormData(form);
      const want = fd.get('sheetColumn') === 'on';
      const key = String(fd.get('key') || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      const fid = form.dataset.fid;
      setTimeout(() => {
        const f = appData.forms.find(x => x.id === fid); if (!f) return;
        const fld = f.fields.find(x => x.key === key); if (!fld) return;
        const cur = fld.sheetColumn !== false;
        if (cur !== want) {
          fld.sheetColumn = want;
          const v = appData.formVersions.find(x => x.formId === fid);
          if (v) v.snapshot = JSON.stringify(f);
          window.resetChangeTracking();
          saveData();
        }
        if (want && isSyncConfigured()) showToast(`Column ${key} will be added to Sheet tab “${f.isPrimary ? 'Tasks' : f.sheetTab}” on sync`, 'info');
        render();
      }, 0);
      return;
    }
  }, true);

  // keep form-editor sheetTab for new forms
  document.addEventListener('submit', e => {
    if (e.target.id === 'clean-subtask-form') {
      e.preventDefault(); e.stopImmediatePropagation();
      const f = e.target; const tid = f.dataset.tid;
      const t = appData.tasks.find(x => x.TASK_ID === tid); if (!t) return;
      const fd = new FormData(f);
      const title = String(fd.get('title') || '').trim(); if (!title) return;
      const st = String(fd.get('status') || 'Pending');
      const dt = String(fd.get('date') || '');
      appData.subtasks.unshift({ id: 'ST-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), taskId: tid, title, status: st, done: st === 'Completed', progress: st === 'Completed' ? 100 : 0, date: dt, attachments: [] });
      t.updatedAt = Date.now();
      saveData(); showToast('Sub-task added ✓', 'success');
      window.renderPageDetails(); if (window.refreshTaskPanel) window.refreshTaskPanel();
      return;
    }
    if (e.target.id === 'progress-update-form') {
      e.preventDefault(); e.stopImmediatePropagation();
      const f = e.target; const tid = f.dataset.tid;
      const t = appData.tasks.find(x => x.TASK_ID === tid); if (!t) return;
      const fd = new FormData(f);
      const pct = Math.max(0, Math.min(100, Number(fd.get('pct') || 0)));
      const type = String(fd.get('type') || 'Work Update');
      const note = String(fd.get('note') || '').trim();
      const u = me(); const now = Date.now();
      const fileInp = document.getElementById('prog-file');
      const fileObj = fileInp && fileInp.files && fileInp.files[0] ? fileInp.files[0] : null;
      const finalize = (att) => {
        t.progressUpdates = t.progressUpdates || [];
        t.progressUpdates.unshift({ id: 'PU-' + now.toString(36), pct, type, note, by: u.fullName, at: now, attId: att ? att.id : '', attName: att ? att.title : '' });
        t.PROGRESS = pct;
        if (pct > 0 && t.STATUS === 'Pending') t.STATUS = 'In Progress';
        if (pct >= 100) {
          if (t.CREATE_BY && t.CREATE_BY !== u.fullName) {
            t.REVIEW_STATUS = 'Pending Review';
            if (typeof notifyUser === 'function') notifyUser(t.CREATE_BY, '✅ 100% Progress Ready for Check', `${u.fullName} (${type}): ${note || 'Ready for verification'}`, t);
          } else {
            t.STATUS = 'Completed'; t.REVIEW_STATUS = 'Verified'; t.completedAt = now;
          }
        }
        t.updatedAt = now;
        if (typeof addTaskHistory === 'function') addTaskHistory(t, 'COMMENT', `Progress ${pct}% (${type})${note ? ': ' + note : ''}`, {});
        saveData();
        showToast(pct >= 100 && t.CREATE_BY !== u.fullName ? '100% submitted! Creator notified to verify ✓' : 'Progress updated to ' + pct + '% ✓', 'success');
        window.renderPageDetails(); if (window.refreshTaskPanel) window.refreshTaskPanel();
      };
      if (fileObj && window.attachFileToTask) {
        window.attachFileToTask(t, fileObj, 'Files').then(att => finalize(att)).catch(err => { showToast(err.message, 'error'); finalize(null); });
      } else { finalize(null); }
      return;
    }
    if (e.target.id === 'form-editor') setTimeout(() => { appData.forms.forEach(f => { if (!f.isPrimary && !f.sheetTab) f.sheetTab = makeTabName(f.name, f.id); }); saveData(); render(); }, 0);
  });

  function takeFiles(form) {
    const out = [];
    form.querySelectorAll('input[type=file][name]').forEach(inp => {
      if (inp.files && inp.files[0]) out.push({ key: inp.name, file: inp.files[0] });
      inp.removeAttribute('name');
    });
    return out;
  }
  function uploadFieldFiles(t, files) {
    files.forEach(({ key, file }) => readFileForUpload(file).then(d => {
      t[key] = 'Uploading: ' + d.name;
      queueUpload({ folder: 'Task Attachments', taskId: t.TASK_ || t.TASK_ID, name: window.taskFileName(t, d.name),  mime: d.mime, data: d.data, target: { kind: 'field', id: t.TASK_ID, key } });
      saveData(); render();
    }).catch(err => showToast(err.message, 'error')));
  }

  function saveRecurring(form) {
    if (!requirePerm('ADD')) return;
    const u = me();
    const fd = new FormData(form);
    const rule = readRecRule(form);
    if (rule.freq === 'weekly' && !rule.weekdays.length) { showToast('Select at least one weekday.', 'error'); return; }
    if (rule.endType === 'date' && (!rule.endDate || rule.endDate < rule.startDate)) { showToast('End date must be after the start date.', 'error'); return; }
    const template = {};
    for (const [k, v] of fd.entries()) { if (k.charAt(0) === '_' || v instanceof File) continue; template[k] = String(v).trim(); }
    if (!template.GROUP) template.GROUP = u.group === 'ALL' ? 'AMBIKA' : u.group;
    if (!template.PRIORITY) template.PRIORITY = 'Medium';
    delete template.TIMELINE; delete template.DUE_TIME; delete template.STATUS;
    Object.assign(rule, {
      id: 'RR-' + Date.now().toString(36), title: template.TASK || 'Recurring task', template,
      subtasks: state.draftSubtasks.slice(), active: true, createdBy: u.fullName, createdAt: Date.now()
    });
    rule.nextRunAt = nextOccurrence(rule, null);
    if (!rule.nextRunAt) { showToast('These settings produce no occurrences.', 'error'); return; }
    appData.recurrences.unshift(rule);
    addLog('ADDED', `Created recurring task "${rule.title}" · ${describeRule(rule)}`);
    const n = runRecurrences();
    state.draftSubtasks = []; state.addDraft = null;
    state.filters.taskScope = 'RECURRING';
    state.screen = 'tasks';
    showToast(n ? `Recurring task saved · ${n} created now · next ${fmtISTShort(rule.nextRunAt)}` : `Recurring task scheduled · first on ${fmtISTShort(rule.nextRunAt)} IST`, 'success');
    render();
  }

  // change / input listeners
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.closest && el.closest('#rec-card')) { syncRecUi(); return; }
    if (el.dataset && el.dataset.reuploadAtt && el.files && el.files[0]) {
      const att = appData.attachments.find(x => x.id === el.dataset.reuploadAtt);
      const file = el.files[0]; el.value = '';
      if (!att) return;
      if (!window.isDriveConfigured || !window.isDriveConfigured()) { showToast('Google Drive sync not configured.', 'error'); return; }
      showToast('Uploading ' + file.name + ' to Drive…', 'info');
      window.uploadFileDirectToDrive(file, att.type === 'Completion Proof' ? 'Completion Proof Photos' : 'Task Attachments', att.label || att.title || file.name, att.taskId)
        .then(res => {
          att.driveFileId = res.id; att.url = res.url; att.viewUrl = res.viewUrl || '';
          att.title = res.name; att.mime = res.mime || att.mime;
          att.pendingUpload = false; att.uploadError = ''; att.localPreview = undefined;
          att.meta = `${att.type || 'Files'} • Re-uploaded to Drive • ${fmtISTShort(Date.now())}`;
          saveData();
          showToast('Re-uploaded to Google Drive ✓', 'success');
          if (typeof window.refreshTaskPanel === 'function') window.refreshTaskPanel();
          if (isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow(), 300);
        })
        .catch(err => showToast('Re-upload failed: ' + err.message, 'error'));
      return;
    }
    if (el.id === 'bulk-import-csv' && el.files && el.files[0]) {
      if (!me() || (me().role !== 'Admin' && me().role !== 'Developer')) { el.value = ''; showToast('Only Admin & Developer can import tasks.', 'error'); return; }
      const file = el.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result || '').replace(/^\uFEFF/, '');
          const rows = []; let row = [], cell = '', inQ = false;
          for (let i = 0; i < text.length; i++) {
            const ch = text[i], nxt = text[i + 1];
            if (inQ) {
              if (ch === '"' && nxt === '"') { cell += '"'; i++; }
              else if (ch === '"') inQ = false;
              else cell += ch;
            } else {
              if (ch === '"') inQ = true;
              else if (ch === ',') { row.push(cell.trim()); cell = ''; }
              else if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && nxt === '\n') i++;
                row.push(cell.trim()); cell = '';
                if (row.some(x => x)) rows.push(row);
                row = [];
              } else cell += ch;
            }
          }
          if (cell || row.length) { row.push(cell.trim()); if (row.some(x => x)) rows.push(row); }
          if (rows.length < 2) throw new Error('CSV must have a header row and at least 1 task row.');
          const hdr = rows[0].map(h => h.trim().toUpperCase());
          const idx = k => hdr.indexOf(k);
          if (idx('TASK') < 0) throw new Error('Missing required column: TASK');
          let maxN = window.maxTaskSeq ? window.maxTaskSeq() : appData.tasks.reduce((m, t) => { const x = String(t.TASK_ || '').match(/(\d+)$/); return x ? Math.max(m, Number(x[1])) : m; }, 299);
          const u = me(); const now = Date.now(); let added = 0;
          for (let r = 1; r < rows.length; r++) {
            const cols = rows[r];
            const get = k => { const j = idx(k); return j >= 0 && cols[j] !== undefined ? cols[j].trim() : ''; };
            const title = get('TASK'); if (!title) continue;
            maxN++;
            const apprReq = /^yes|true|1$/i.test(get('APPROVAL_REQ'));
            const approver = get('APPROVER');
            const t = {
              TASK_ID: 'BI-' + now.toString(36) + '-' + r + Math.random().toString(36).slice(2, 5),
              TASK_: 'LPT-' + maxN,
              TASK: title,
              SEGMENT: get('SEGMENT') || 'DYED',
              TYPE: get('TYPE') || 'FOLLOWUP',
              STATUS: apprReq && approver ? 'Pending Approval' : (get('STATUS') || 'Pending'),
              PRIORITY: get('PRIORITY') || 'Medium',
              ASSIGN_TO: get('ASSIGN_TO') || u.fullName,
              GROUP: get('GROUP') || (u.group === 'ALL' ? 'AMBIKA' : u.group),
              TIMELINE: get('TIMELINE') || '',
              DUE_TIME: get('DUE_TIME') || S().defaultDueTime || '18:00',
              NOTE: get('NOTE') || '',
              CREATE_BY: u.fullName,
              createdAt: now + r, assignedAt: now + r, updatedAt: now + r,
              ...(apprReq && approver ? { APPROVAL_REQ: 'YES', APPROVER: approver, APPROVAL_STATUS: 'Pending Approval' } : {})
            };
            appData.tasks.unshift(t);
            added++;
          }
          appData.settings.lastTaskSeq = Math.max(Number(appData.settings.lastTaskSeq || 299), maxN);
          addLog('ADDED', `Bulk imported ${added} task(s) from ${file.name}`);
          saveData();
          closeModal();
          showToast(`Imported ${added} task${added === 1 ? '' : 's'} ✓`, 'success');
          state.screen = 'tasks'; render();
          if (isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow(), 500);
        } catch (err) {
          const st = document.getElementById('bulk-import-status');
          if (st) st.innerHTML = '<span style="color:var(--red);">⚠ ' + E(err.message) + '</span>';
          showToast('Import failed: ' + err.message, 'error');
        }
      };
      reader.readAsText(file);
      el.value = '';
      return;
    }
    if (el.hasAttribute && (el.hasAttribute('data-sync-preset') || el.hasAttribute('data-sync-custom'))) {
      if (!isFullAccess()) return;
      const raw = Number(el.value);
      if (!isNaN(raw) && raw >= 15) {
        S().syncSeconds = Math.min(86400, Math.round(raw));
        S().syncMinutes = Math.max(1, Math.round(S().syncSeconds / 60));
        addLog('SETTINGS', 'Sync timing = ' + S().syncSeconds + 's');
        saveData();
        if (window.pushInboxConfig) window.pushInboxConfig();
        showToast('Sync timing updated: every ' + (S().syncSeconds >= 60 && S().syncSeconds % 60 === 0 ? (S().syncSeconds / 60) + ' min' : S().syncSeconds + ' sec'), 'success');
        render();
      } else if (el.hasAttribute('data-sync-custom')) {
        showToast('Minimum sync timing is 15 seconds.', 'error');
        render();
      }
      return;
    }
    if (el.dataset && el.dataset.setting) {
      if (el.dataset.setting === 'bgSync' || el.dataset.setting === 'autoSync') {
        setTimeout(() => { if (window.pushInboxConfig) window.pushInboxConfig(); }, 50);
      }
      if (!isFullAccess()) { el.checked = !el.checked; return; }
      appData.settings[el.dataset.setting] = el.checked;
      addLog('SETTINGS', `Setting ${el.dataset.setting} = ${el.checked ? 'ON' : 'OFF'}`);
      if (el.dataset.setting === 'autoColumn' || el.dataset.setting === 'autoTab') render();
      return;
    }
    if (el.dataset && (el.dataset.settingSelect || el.dataset.settingInput)) {
      if (!isFullAccess()) return;
      const k = el.dataset.settingSelect || el.dataset.settingInput;
      appData.settings[k] = el.dataset.settingSelect ? Number(el.value) : el.value;
      addLog('SETTINGS', `Setting ${k} = ${el.value}`);
      return;
    }
    if (el.dataset && el.dataset.actionChange === 'toggle-dept') {
      if (!isFullAccess()) { el.checked = !el.checked; return; }
      const u = appData.users.find(x => x.id === el.dataset.uid); if (!u) return;
      const g = el.dataset.group; u.deptAccess = u.deptAccess || [];
      if (el.checked && !u.deptAccess.includes(g)) u.deptAccess.push(g);
      if (!el.checked) u.deptAccess = u.deptAccess.filter(x => x !== g);
      addLog('SETTINGS', `${u.fullName} department access: ${u.deptAccess.join(', ') || 'none'}`);
      render(); return;
    }
    if (el.id === 'vis-preview-select') { state.visPreviewUser = el.value; render(); return; }
    if (el.id === 'entry-form-select') { state.entryFormId = el.value; render(); return; }
    if (el.id === 'task-file-upload' && el.files && el.files[0]) {
      const t = appData.tasks.find(x => x.TASK_ID === el.dataset.tid); if (!t || !requirePerm('ADD')) return;
      const maxMB = Number(appData.settings.maxFileMB || 25);
      const files = [...el.files].filter(f => { if (f.size > maxMB * 1048576) { showToast(`${f.name}: larger than ${maxMB} MB`, 'error'); return false; } return true; });
      el.value = '';
      // one after another so the TaskID_date_time names stay in order
      files.reduce((p, f) => p.then(n => attachFileToTask(t, f, 'Files').then(a => { addLog('ADDED', `Uploaded "${a.title}" to ${t.TASK_}`); return n + 1; }).catch(err => { showToast(f.name + ': ' + err.message, 'error'); return n; })), Promise.resolve(0))
        .then(n => { if (n) { addTaskHistory(t, 'EDITED', `${n} file${n > 1 ? 's' : ''} added`, {}); showToast(`${n} file${n > 1 ? 's' : ''} added · uploading to Drive`, 'success'); } saveData(); render(); });
      return;
    }
    if (el.id === 'import-form-file' && el.files && el.files[0]) { importForm(el.files[0]); el.value = ''; return; }
    if (el.id === 'restore-file' && el.files && el.files[0]) { restoreBackup(el.files[0]); el.value = ''; return; }
    if (el.closest && el.closest('#sheet-col-card')) { updateSheetColPreview(); return; }
  }, true);
  document.addEventListener('input', e => {
    if (e.target.closest && e.target.closest('#rec-card')) syncRecUi();
    if (e.target.closest && e.target.closest('#field-editor') && (e.target.name === 'key' || e.target.name === 'label')) updateSheetColPreview();
  });

  function importForm(file) {
    if (!isFullAccess()) { showToast('Only Admin & Developer can import.', 'error'); return; }
    const rd = new FileReader();
    rd.onload = () => {
      let obj; try { obj = JSON.parse(rd.result); } catch (er) { showToast('Not a valid JSON file.', 'error'); return; }
      const form = obj && obj.form ? obj.form : obj;
      if (!form || !Array.isArray(form.fields) || !form.name) { showToast('JSON does not contain a form layout.', 'error'); return; }
      const keys = new Set();
      for (const f of form.fields) { if (!f.key || !f.label || keys.has(f.key)) { showToast('Invalid or duplicate field keys in file.', 'error'); return; } keys.add(f.key); }
      const sel = appData.forms.find(f => f.id === state.selectedFormId);
      openModal('Import form layout', `<div class="stack"><div style="font-size:12px;">“${E(form.name)}” · ${form.fields.length} fields</div>
        <button data-action="noop" id="imp-new" class="btn btn-primary">Import as new form</button>
        ${sel ? `<button data-action="noop" id="imp-replace" class="btn btn-ghost">Replace layout of “${E(sel.name)}” (new version)</button>` : ''}
        <button data-action="close-modal" class="btn btn-ghost">Cancel</button></div>`);
      document.getElementById('imp-new').onclick = () => {
        const nf = JSON.parse(JSON.stringify(form)); nf.id = 'FRM-' + Date.now(); nf.isPrimary = false; nf.sheetTab = makeTabName(nf.name, nf.id);
        appData.forms.push(nf); state.selectedFormId = nf.id; addLog('SETTINGS', `Imported form "${nf.name}"`); closeModal(); showToast('Form imported', 'success'); render();
      };
      const rep = document.getElementById('imp-replace');
      if (rep) rep.onclick = () => {
        const nf = JSON.parse(JSON.stringify(form)); nf.id = sel.id; nf.isPrimary = sel.isPrimary; nf.name = sel.name; nf.sheetTab = sel.sheetTab;
        appData.forms[appData.forms.indexOf(sel)] = nf; addLog('SETTINGS', `Imported layout into "${sel.name}"`); closeModal(); showToast('Layout replaced · previous version kept', 'success'); render();
      };
    };
    rd.readAsText(file);
  }
  function restoreBackup(file) {
    if (!isFullAccess()) return;
    const rd = new FileReader();
    rd.onload = () => {
      let obj; try { obj = JSON.parse(rd.result); } catch (er) { showToast('Not a valid backup file.', 'error'); return; }
      const data = obj && obj.data ? obj.data : obj;
      if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.users) || !Array.isArray(data.forms)) { showToast('File is not a TASKOO backup.', 'error'); return; }
      openConfirm('Restore backup?', `Replace all local data with the backup (${data.tasks.length} tasks, ${data.users.length} users)? On next sync it is pushed to the Sheet.`, 'Restore', () => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (er) { showToast('Storage full', 'error'); return; }
        local.hashes = {}; window.saveLocal(); location.reload();
      });
    };
    rd.readAsText(file);
  }

  /* ---------------------------------------------------------------------------
     19. ANDROID BACK BUTTON
     --------------------------------------------------------------------------- */
  // Upload-in-progress navigation guard: prevent leaving task until files finish uploading
  window.__allowLeaveDuringUpload = false;
  document.addEventListener('click', e => {
    if (window.__allowLeaveDuringUpload || !window.isUploadingNow || !window.isUploadingNow()) return;
    const btn = e.target.closest && e.target.closest('[data-action="go-screen"],[data-action="close-modal"]');
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === 'close-modal' && !document.querySelector('#modal-root [data-panel="files"]')) return;
    if (act === 'go-screen' && state.screen !== 'details' && state.screen !== 'add-task') return;
    e.preventDefault(); e.stopImmediatePropagation();
    uploadGuard(() => { window.__allowLeaveDuringUpload = true; try { btn.click(); } finally { window.__allowLeaveDuringUpload = false; } });
  }, true);
  /* v9.3.1: upload-in-progress dialog: Wait & Stay / Exit (upload continues) / Cancel upload & Exit */
  function uploadGuard(leave) {
    const rem = window.pendingUploadCount ? window.pendingUploadCount() : 1;
    openModal('⏳ File Upload Chal Raha Hai (' + rem + ' remaining)', `<div class="stack-sm">
      <div class="hint" style="font-size:13px;">Files Google Drive par upload ho rahi hain. Ruk jaayein, ya bahar niklein — upload background mein chalta rahega — ya upload cancel karke bahar niklein.</div>
      <div class="row" style="justify-content:flex-end;gap:6px;flex-wrap:wrap;margin-top:6px;">
        <button type="button" class="btn btn-ghost" data-up-guard="cancel" style="color:#f87171;">✕ Cancel upload &amp; Exit</button>
        <button type="button" class="btn btn-ghost" data-up-guard="leave">↩ Exit</button>
        <button type="button" class="btn btn-primary" data-up-guard="stay">⏳ Wait &amp; Stay</button>
      </div></div>`);
    const box = document.getElementById('modal-root');
    box.querySelectorAll('[data-up-guard]').forEach(b => b.addEventListener('click', ev => {
      ev.preventDefault(); ev.stopPropagation();
      const k = b.dataset.upGuard; closeModal();
      if (k === 'stay') { if (window.processUploads) window.processUploads(); return; }
      if (k === 'cancel') { const n = window.cancelTaskUploads ? window.cancelTaskUploads() : 0; showToast(n ? n + ' file upload cancelled' : 'Upload cancelled', 'info'); }
      else showToast('Upload background mein chal raha hai', 'info');
      leave();
    }));
  }

  window.__onBack = function () {
    if (!window.__allowLeaveDuringUpload && window.isUploadingNow && window.isUploadingNow() && (state.screen === 'details' || state.screen === 'add-task' || document.querySelector('#modal-root [data-panel="files"]'))) {
      uploadGuard(() => { window.__allowLeaveDuringUpload = true; try { window.__onBack(); } finally { window.__allowLeaveDuringUpload = false; } });
      return true;
    }
    if (document.querySelector('#modal-root .modal-box')) { closeModal(); return true; }
    if (state.drawerOpen) { state.drawerOpen = false; render(); return true; }
    if (state.screen === 'login') return false;
    if (state.screen === 'details' || state.screen === 'add-task') { state.screen = 'tasks'; render(); return true; }
    if (state.screen !== 'myday') { state.screen = 'myday'; render(); return true; }
    return false;
  };
  /* ---------------------------------------------------------------------------
     v9.7.2: popup after a task / rate quote is saved: WhatsApp, Create new, View
     --------------------------------------------------------------------------- */
  let savedPop = null, savedBack = false; // savedBack: WhatsApp was opened from this popup, so its Close comes back here
  window.taskooSavedPopup = function (o) {
    savedPop = o; savedBack = false;
    const quote = o.kind === 'quote'; const what = quote ? 'Rate Quote' : 'Task';
    const wa = quote ? 'data-action="rq-share"' : `data-action="wa-send" data-id="${E(o.id)}"`;
    openModal(`✅ ${what} ${o.isNew ? (quote ? 'Saved' : 'Created') : 'Updated'}`, `<div class="sv-pop" data-saved-pop>
      <div class="sv-ok">✓</div>
      <div class="sv-t">${what} <b>${E(o.code)}</b> ${o.isNew ? (quote ? 'saved' : 'created') : 'updated'} successfully</div>
      <div class="card sv-info">${o.rows.map(([k, v]) => `<div><span>${E(k)}</span><b>${E(v)}</b></div>`).join('')}</div>
      <button type="button" class="btn sv-wa" data-sv="wa" ${wa}>📤 Send on WhatsApp</button>
      ${quote ? '<button type="button" class="btn sv-wa2" data-sv="wa" data-action="rq-pick" data-nodept>Pick contact / group in WhatsApp</button>' : ''}
      <div class="sv-q">What next?</div>
      <div class="grid-2" style="gap:8px;">
        ${hasPerm('ADD') || quote ? `<button type="button" class="btn btn-ghost" data-sv="new">＋ Create New ${quote ? 'Quote' : 'Task'}</button>` : '<button type="button" class="btn btn-ghost" data-action="close-modal">Close</button>'}
        <button type="button" class="btn btn-primary" data-sv="view">👁 View ${quote ? 'Quote' : 'Task'}</button>
      </div></div>`);
  };
  /** run a normal screen action from outside the popup (it must stay in the page: the upload dialog may click it later) */
  function svGo(data) {
    let b = document.getElementById('sv-go'); if (b) b.remove();
    b = document.createElement('button'); b.id = 'sv-go'; b.type = 'button'; b.hidden = true; Object.assign(b.dataset, data);
    document.body.appendChild(b); b.click();
  }
  window.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest || t.id === 'sv-go') return;
    if (!t.closest('#modal-root')) { savedBack = false; return; }
    const b = t.closest('[data-sv]');
    if (b && savedPop) {
      if (b.dataset.sv === 'wa') { savedBack = true; return; } // the WhatsApp action itself runs next
      e.preventDefault(); e.stopImmediatePropagation();
      const o = savedPop; const quote = o.kind === 'quote'; savedPop = null; savedBack = false; closeModal();
      if (b.dataset.sv === 'new') svGo(quote ? { action: 'rq-new' } : { action: 'go-screen', screen: 'add-task' });
      else if (!quote) svGo({ action: 'open-task', id: o.id });
      else { const s = document.querySelector('.screen-scroll'); if (s) s.scrollTop = 0; }
      return;
    }
    if (savedBack && savedPop && t.closest('[data-action="close-modal"]') && document.querySelector('#modal-root [data-wa-modal], #modal-root .rq-share')) {
      const o = savedPop; savedBack = false;
      setTimeout(() => { if (!document.querySelector('#modal-root .modal-box')) window.taskooSavedPopup(o); }, 0);
    }
  }, true);
  window.addEventListener('DOMContentLoaded', () => { if (window.IS_NATIVE) state.viewMode = 'apk'; });
})();
