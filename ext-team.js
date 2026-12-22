/* TASKOO Task Management — Team: users page (tabs per user), custom roles, groups, role-wise edit time limit,
 * multi-assign picker, WhatsApp message templates, login password-eye fix.
 * Loaded after ext-chat.js and before ext-desk.js. */
(function () {
  'use strict';
  const E = escapeHtml;
  const S = () => appData.settings;
  const me = () => getCurrentUser();
  const BASE_ROLES = ['User', 'HOD', 'Main Group', 'Admin', 'Developer'];
  const DEFAULT_LIMITS = { 'User': 5, 'HOD': 1440, 'Main Group': 10080, 'Admin': 43200, 'Developer': -1 }; // minutes, -1 = anytime
  const DEFAULT_TEMPLATES = [
    { id: 'WT-new', name: 'New task', text: '🆕 *New task {task_id}*\n{task}\n👤 Assigned to: {assignee}\n📅 Due: {due}\n⚡ Priority: {priority}\n📝 {note}\n📎 *Files ({files_count}):*{files}\n— {me} · TASKOO' },
    { id: 'WT-rem', name: 'Reminder', text: '⏰ *Reminder · {task_id}*\n{task}\n📅 Due: {due} ({due_in})\nStatus: {status}\nPlease update the task. — {me}' },
    { id: 'WT-dl', name: 'Deadline changed', text: '📅 *Deadline changed · {task_id}*\n{task}\nNew due: {due}\nReason: {deadline_reason}\n— {me}' },
    { id: 'WT-done', name: 'Completed', text: '✅ *{task_id} completed*\n{task}\nRemark: {remark}\n📎 *Files ({files_count}):*{files}\n— {me}' },
    { id: 'WT-files', name: 'Files', text: '📎 *Files · {task_id}*\n{task}{files}\n— {me}' }
  ];
  const OLD_DEFAULTS = {
    'WT-new': '🆕 *New task {task_id}*\n{task}\n👤 Assigned to: {assignee}\n📅 Due: {due}\n⚡ Priority: {priority}\n📝 {note}\n— {me} · TASKOO',
    'WT-done': '✅ *{task_id} completed*\n{task}\nRemark: {remark}\n— {me}'
  };
  const PLACEHOLDERS = [['task_id', 'Task no.'], ['task', 'Task'], ['status', 'Status'], ['priority', 'Priority'], ['due', 'Due date & time'], ['due_in', 'Time left / overdue'], ['assignee', 'Assigned to'], ['group', 'Group'], ['created_by', 'Created by'], ['note', 'Note'], ['remark', 'Completion remark'], ['deadline_reason', 'Deadline reason'], ['me', 'Your name'], ['date', "Today's date"], ['files', 'File names + links (ticked files)'], ['files_count', 'Number of files'], ['drive_link', 'Google Drive link field']];
  /* v9.5.9: task details (dates, progress, counts) — filled from the task itself */
  const DETAIL_PH = [['created', 'Created date & time'], ['created_date', 'Created date'], ['created_time', 'Created time'], ['assigned_at', 'Assigned date & time'],
    ['started', 'Started date & time'], ['completed', 'Completed date & time'], ['updated', 'Last updated'], ['due_date', 'Due date'], ['due_time', 'Due time'],
    ['progress', 'Progress %'], ['review', 'Review status'], ['approval', 'Approval status'], ['approver', 'Approver'], ['reminders', 'Reminders sent'],
    ['revised', 'Deadline revised (times)'], ['subtasks', 'Sub-tasks done / total'], ['overdue', 'Overdue (YES)'], ['last_activity', 'Last activity'], ['time', 'Time now'],
    /* v9.6.3: more task details */
    ['reminder_count', 'Reminder count (0 when none)'], ['last_reminder', 'Last reminder date & time'], ['escalated', 'Escalated date & time'],
    ['approved_by', 'Approved by'], ['approved_at', 'Approved date & time'], ['approval_remark', 'Approval remark'],
    ['received_by', 'Received by (name · time)'], ['read_by', 'Read by (name · time)'], ['subtask_list', 'Sub-task list'],
    ['comments', 'Comments (count)'], ['last_comment', 'Last comment'], ['attachments', 'All files (count)'], ['recurring', 'Repeats (recurring rule)'],
    ['days_open', 'Days since created'], ['status_icon', 'Status with icon']];

  // settings defaults (set only when missing so synced values win)
  if (!Array.isArray(S().roles)) S().roles = [];
  if (!S().roleEditLimits || typeof S().roleEditLimits !== 'object') S().roleEditLimits = Object.assign({}, DEFAULT_LIMITS);
  if (!Array.isArray(S().waTemplates) || !S().waTemplates.length) S().waTemplates = DEFAULT_TEMPLATES.map(t => Object.assign({}, t));
  else if (!S().waFilesV) { // v8.5: add file links to untouched default templates, add the "Files" template
    S().waTemplates = S().waTemplates.map(t => OLD_DEFAULTS[t.id] && t.text === OLD_DEFAULTS[t.id] ? Object.assign({}, t, { text: DEFAULT_TEMPLATES.find(d => d.id === t.id).text }) : t);
    if (!S().waTemplates.some(t => t.id === 'WT-files')) S().waTemplates = S().waTemplates.concat(Object.assign({}, DEFAULT_TEMPLATES.find(d => d.id === 'WT-files')));
  }
  S().waFilesV = 1;
  if (S().multiAssign === undefined) S().multiAssign = true;
  if (S().extendReopens === undefined) S().extendReopens = true;

  const sw = (on, extra) => `<label class="sw"><input type="checkbox" ${on ? 'checked' : ''} ${extra || ''}/><span></span></label>`;
  const stopEv = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const admin = () => isFullAccess();
  const isDev = () => me().role === 'Developer';
  const userById = id => appData.users.find(u => u.id === id);

  const css = document.createElement('style');
  css.textContent = `
  .tm-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
  .tm-tabs button{flex-shrink:0;padding:7px 13px;border-radius:999px;border:1px solid var(--border);background:var(--bg-input);color:var(--text-muted);font-size:12px;font-weight:700;cursor:pointer}
  .tm-tabs button.on{background:var(--primary);border-color:var(--primary);color:#fff}
  .tm-sub{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:var(--bg-input);border-radius:12px;padding:4px}
  .tm-sub button{padding:8px 4px;border:0;border-radius:9px;background:transparent;color:var(--text-muted);font-size:11.5px;font-weight:800;cursor:pointer}
  .tm-sub button.on{background:var(--bg-card);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.18)}
  .tm-user{display:flex;align-items:center;gap:10px;padding:9px 4px;border:0;border-bottom:1px solid var(--border-subtle);background:transparent;color:inherit;width:100%;text-align:left;cursor:pointer}
  .tm-user:last-child{border-bottom:0}
  .tm-av{width:38px;height:38px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12.5px;color:#fff;background:var(--primary)}
  .tm-av.lg{width:52px;height:52px;font-size:16px}
  .tm-mid{flex:1;min-width:0}
  .tm-name{font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tm-badges{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
  .tm-kv{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;font-size:12px}
  .tm-kv span{color:var(--text-muted)}
  .tm-kv b{font-weight:700;word-break:break-word}
  .tm-dev{border:1px solid var(--border);border-radius:12px;padding:9px 10px}
  .tm-role{border-bottom:1px solid var(--border-subtle);padding:9px 0;display:flex;flex-direction:column;gap:6px}
  .tm-role:last-child{border-bottom:0}
  .tm-lim{display:flex;gap:6px;align-items:center}
  .tm-lim input{width:74px}
  .tm-lim select,.tm-lim input{padding:5px 7px;font-size:12px;min-height:30px}
  .ma-box{display:flex;flex-wrap:wrap;gap:6px;padding:6px;border:1px solid var(--border);border-radius:10px;background:var(--bg-input);max-height:150px;overflow-y:auto}
  .ma-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;border:1px solid var(--border);background:var(--bg-card);font-size:12px;font-weight:700;cursor:pointer;user-select:none}
  .ma-chip input{display:none}
  .ma-chip.on{background:var(--primary);border-color:var(--primary);color:#fff}
  .ma-chip.team{border-style:dashed}
  .ma-chip.dis{opacity:.6;cursor:not-allowed}
  .ma-sum{font-size:11px;color:var(--text-muted);margin-top:4px}
  .file-row{flex-wrap:wrap;row-gap:6px}.file-row>div:nth-child(2){flex:1 1 calc(100% - 60px)!important}.file-row>div:nth-child(2)>div:first-child{white-space:normal!important;word-break:break-all}.file-row .file-acts{margin-left:48px}
  .ma-row{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:6px}
  .ma-dd{display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden}
  .ma-dd-txt{overflow:hidden;text-overflow:ellipsis}.ma-car{transition:transform .15s}[data-ma-wrap].open .ma-car{transform:rotate(180deg)}
  .ma-panel{margin-top:6px;border:1px solid var(--primary);border-radius:12px;background:var(--bg-card);padding:6px;box-shadow:0 10px 24px rgba(0,0,0,.25)}
  .ma-list{max-height:240px;overflow-y:auto;margin:6px 0}
  .ma-opt{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:9px;cursor:pointer;user-select:none}
  .ma-opt:hover{background:var(--bg-input)}.ma-opt input{display:none}.ma-opt.on{background:rgba(59,130,246,.14)}
  .ma-av{width:28px;height:28px;border-radius:50%;background:var(--primary);color:#fff;display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;flex-shrink:0}.ma-av.team{background:var(--purple,#8b5cf6)}
  .ma-nm{flex:1;min-width:0;font-size:12.5px;font-weight:700}.ma-nm small{display:block;font-weight:500;color:var(--text-muted);font-size:10.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ma-ck{width:20px;height:20px;border-radius:6px;border:1.5px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:12px;color:transparent;flex-shrink:0}.ma-opt.on .ma-ck{background:var(--primary);border-color:var(--primary);color:#fff}
  .ma-foot{display:flex;gap:6px;justify-content:flex-end}.ma-foot .btn{padding:5px 11px;font-size:11.5px}
  .ma-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
  .ma-tag{display:inline-flex;align-items:center;gap:4px;padding:3px 4px 3px 10px;border-radius:999px;background:var(--primary);color:#fff;font-size:11.5px;font-weight:700}.ma-tag.team{background:var(--purple,#8b5cf6)}
  .ma-tag button{border:none;background:rgba(255,255,255,.22);color:#fff;width:18px;height:18px;border-radius:50%;cursor:pointer;line-height:1;font-size:13px;padding:0}
  .wa-tpls{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
  .wa-tpls button{flex-shrink:0;padding:6px 12px;border-radius:999px;border:1px solid var(--border);background:var(--bg-input);color:var(--text-muted);font-size:12px;font-weight:700;cursor:pointer}
  .wa-tpls button.on{background:#25D366;border-color:#25D366;color:#fff}
  .wa-to{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border-subtle)}
  .wa-to:last-child{border-bottom:0}
  .btn-wa2{background:#25D366;color:#fff;border:0;text-decoration:none;padding:6px 12px;border-radius:10px;font-size:12px;font-weight:800;white-space:nowrap}
  .ph-chips{display:flex;flex-wrap:wrap;gap:4px}
  .wa-files{border:1px solid var(--border);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:4px}
  .wa-file{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--border-subtle);cursor:pointer}
  .wa-file:last-of-type{border-bottom:0}
  .wa-file input{width:17px;height:17px;accent-color:#25D366;flex-shrink:0}
  .wa-fi{font-size:18px;flex-shrink:0}
  .btn-wa2[disabled]{opacity:.5}
  .ph-chips code{font-size:10.5px;padding:2px 6px;border-radius:6px;background:var(--bg-input);border:1px solid var(--border);cursor:pointer}
  .ph-chips code:hover{border-color:#25D366}
  .ph-chips code.ph-ff span{font-family:inherit;color:var(--text-muted);margin-left:3px}
  `;
  document.head.appendChild(css);

  /* =========================================================================
     1. LOGIN: the eye button must not clear the username / password
     ========================================================================= */
  window.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="toggle-login-pass"]'); if (!b) return;
    stopEv(e);
    const inp = b.parentElement && b.parentElement.querySelector('input[name="password"]'); if (!inp) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password'; state.showLoginPass = show;
    b.style.color = show ? 'var(--primary)' : 'var(--text-muted)';
    try { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (er) {}
  }, true);

  /* =========================================================================
     2. ROLES: built-in access level + custom role names, edit time limit per role
     ========================================================================= */
  const customRoles = () => S().roles.filter(r => r && r.name && !BASE_ROLES.includes(r.name));
  const roleName = u => (u && (u.title || u.role)) || 'User';
  function limitOf(name, base) {
    const L = S().roleEditLimits || {};
    if (name === 'Developer' || base === 'Developer') return -1;
    if (L[name] !== undefined && L[name] !== null && L[name] !== '') return Number(L[name]);
    if (base && L[base] !== undefined) return Number(L[base]);
    return DEFAULT_LIMITS[base || name] !== undefined ? DEFAULT_LIMITS[base || name] : 5;
  }
  const limitOfUser = u => limitOf(roleName(u), u.role);
  function limitLabel(min) {
    min = Number(min);
    if (min < 0) return 'Anytime';
    if (min === 0) return 'No editing';
    if (min % 10080 === 0) return (min / 10080) + (min === 10080 ? ' week' : ' weeks');
    if (min % 1440 === 0) return (min / 1440) + (min === 1440 ? ' day' : ' days');
    if (min % 60 === 0) return (min / 60) + (min === 60 ? ' hour' : ' hours');
    return min + ' min';
  }
  function splitLimit(min) {
    min = Number(min);
    if (min < 0) return [0, 'any'];
    if (min && min % 1440 === 0) return [min / 1440, 'day'];
    if (min && min % 60 === 0) return [min / 60, 'hour'];
    return [min, 'min'];
  }
  const UNIT = { min: 1, hour: 60, day: 1440 };
  window.roleNameOf = roleName;
  window.roleEditLimitLabel = u => limitLabel(limitOfUser(u || me()));

  /** Extra edit time after a deadline extension: the task re-opens for the days that were added. */
  function extensionWindow(task) {
    if (S().extendReopens === false) return 0;
    const h = appData.timelineHistory.find(x => x.taskId === task.TASK_ID); // newest first
    if (!h || !h.oldDate || !h.newDate) return 0;
    const ms = k => { const [d, tm] = String(k).split(' '); return istToMs(d, tm || S().defaultDueTime) || 0; };
    const extra = ms(h.newDate) - ms(h.oldDate);
    if (extra <= 0) return 0;
    return new Date(h.changedAt).getTime() + extra;
  }
  window.getEditWindowInfo = function (task) {
    const u = me();
    if (task && task.CREATE_BY && u && u.role !== 'Developer' && task.CREATE_BY !== u.fullName) {
      return { allowed: false, timeOk: false, label: 'Edit Locked (Creator Only)', short: 'Creator Only', remainingMs: 0 };
    }
    const min = limitOfUser(u);
    if (min < 0) return { allowed: hasPerm('EDIT'), timeOk: true, label: 'Edit: Anytime', short: 'Anytime', remainingMs: Infinity };
    const until = Math.max(Number(task.createdAt || 0) + min * 60000, extensionWindow(task));
    const remaining = until - Date.now();
    if (remaining <= 0) return { allowed: false, timeOk: false, label: 'Edit Locked (Time Expired)', short: 'Edit Locked', remainingMs: 0 };
    const secs = Math.floor(remaining / 1000);
    const days = Math.floor(secs / 86400), hrs = Math.floor((secs % 86400) / 3600), mins = Math.floor((secs % 3600) / 60), s = secs % 60;
    const fmt = days > 0 ? `${days}d ${hrs}h left` : hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m ${String(s).padStart(2, '0')}s left`;
    const ext = until > Number(task.createdAt || 0) + min * 60000 ? ' (deadline extended)' : '';
    return { allowed: hasPerm('EDIT'), timeOk: true, label: `Edit Window: ${fmt}${ext}`, short: `Edit: ${fmt}`, remainingMs: remaining };
  };

  // custom roles appear in the menu role list (they start with the same pages as their access level)
  const P = window.ambikaPlus;
  function syncMenuRoles() { if (P && Array.isArray(P.menuRoles)) customRoles().forEach(r => { if (!P.menuRoles.includes(r.name)) P.menuRoles.splice(P.menuRoles.length - 1, 0, r.name); }); }
  syncMenuRoles();
  const _render = window.render;
  window.render = function () {
    syncMenuRoles(); // roles can arrive by sync
    const u = state.screen !== 'login' && appData.users.find(x => x.id === state.currentUserId);
    if (u && u.disabled) { // an Admin turned this account off: sign out on this device too
      if (window.localState) { window.localState.session = null; window.saveLocal && window.saveLocal(); }
      state.screen = 'login'; setTimeout(() => showToast('Your account was turned off by the Admin.', 'error'), 0);
    }
    return _render.apply(this, arguments);
  };
  function addRoleToMenu(name, base) {
    if (P && Array.isArray(P.menuRoles) && !P.menuRoles.includes(name)) P.menuRoles.splice(P.menuRoles.length - 1, 0, name);
    Object.values(S().menu || {}).forEach(c => { if (c && Array.isArray(c.roles) && c.roles.includes(base) && !c.roles.includes(name)) c.roles.push(name); });
  }

  /* =========================================================================
     3. GROUPS (options of the Group field)
     ========================================================================= */
  const groupField = () => getPrimaryForm() && getPrimaryForm().fields.find(f => f.key === 'GROUP');
  /* ---- v9.2.0 SEGMENTS: Segment → several Groups; users get segments, then groups of those segments ---- */
  const segField = () => getPrimaryForm() && getPrimaryForm().fields.find(f => f.key === 'SEGMENT');
  const splitOpts = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
  const normName = v => String(v || '').trim().toUpperCase().replace(/,/g, ' ').replace(/\s+/g, ' ');
  function segMap() { const m = S().segments; return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; }
  function allSegments() {
    const s = new Set(Object.keys(segMap()));
    const f = segField(); if (f) splitOpts(f.options).forEach(x => s.add(x));
    appData.users.forEach(u => (u.segments || []).forEach(x => x && s.add(x)));
    return [...s];
  }
  const segGroups = name => [...new Set((segMap()[name] || []).filter(Boolean))];
  /** groups a user may pick for these segments (no segment = every group) */
  function groupsForSegments(list) {
    list = (list || []).filter(Boolean);
    if (!list.length) return allGroups();
    const out = new Set(); list.forEach(sg => segGroups(sg).forEach(g => out.add(g)));
    return allGroups().filter(g => out.has(g)).concat([...out].filter(g => !allGroups().includes(g)));
  }
  const segmentsOfGroup = g => allSegments().filter(sg => segGroups(sg).includes(g));
  const userSegments = u => [...new Set(((u && u.segments) || []).filter(Boolean))];
  function setSegGroups(name, groups) { const m = Object.assign({}, segMap()); m[name] = [...new Set(groups.filter(Boolean))]; S().segments = m; }
  function segUse(sg) { return { users: appData.users.filter(u => userSegments(u).includes(sg)).length, tasks: appData.tasks.filter(t => t.SEGMENT === sg).length, groups: segGroups(sg).length }; }
  function addSegment(name) {
    name = normName(name);
    if (!name) return showToast('Enter a segment name.', 'error');
    if (allSegments().some(x => x.toUpperCase() === name)) return showToast('This segment already exists.', 'error');
    const f = segField(); if (f) f.options = splitOpts(f.options).concat(name).join(',');
    setSegGroups(name, []);
    state.tmSegOpen = name;
    addLog('SETTINGS', `Segment added: ${name}`); saveData(); showToast(`Segment ${name} added — now tick its groups`, 'success'); render();
  }
  /** v9.6.2: departments to offer for a segment in the task form — the ones ticked in Team › Segments, or (none
      ticked yet) the departments of the people who have this segment */
  function segFormGroups(sg) {
    if (!sg) return [];
    const set = segGroups(sg); if (set.length) return set;
    const out = new Set(); appData.users.forEach(u => { if (!u.disabled && userSegments(u).includes(sg)) memberGroups(u).forEach(g => out.add(g)); });
    return allGroups().filter(g => out.has(g)).concat([...out].filter(g => !allGroups().includes(g)));
  }
  /** v9.6.2: people of a department who also belong to the segment (Segment ∩ Department). If nobody in that
      department has a segment set yet, the segment does not filter (so nobody vanishes before segments are set). */
  function segDeptUsers(g, sg) {
    const inG = appData.users.filter(u => !u.disabled && (g === 'ALL' || memberGroups(u).includes(g)));
    if (!sg || !inG.some(u => userSegments(u).length)) return inG;
    return inG.filter(u => userSegments(u).includes(sg));
  }
  window.taskooSegments = { all: allSegments, groupsOf: segGroups, groupsForSegments, segmentsOfGroup, userSegments, formGroups: segFormGroups, deptUsers: segDeptUsers };
  function addGroup(name) {
    name = String(name || '').trim().toUpperCase().replace(/,/g, ' ').replace(/\s+/g, ' ');
    if (!name) return showToast('Enter a group name.', 'error');
    if (allGroups().some(g => g.toUpperCase() === name)) return showToast('This group already exists.', 'error');
    const f = groupField(); if (!f) return showToast('The Group field is missing in the task form.', 'error');
    f.options = String(f.options || '').split(',').map(s => s.trim()).filter(Boolean).concat(name).join(',');
    addLog('SETTINGS', `Group added: ${name}`); saveData(); showToast(`Group ${name} added`, 'success'); render();
  }
  function groupUse(g) { return { users: appData.users.filter(u => memberGroups(u).includes(g)).length, tasks: appData.tasks.filter(t => t.GROUP === g).length }; }
  /** Adds / removes a user from a group (main group stays; extra groups live in u.groups). */
  function setMember(u, g, on) {
    if (g === u.group && !on) { showToast(`${g} is ${u.fullName}'s main group. Change the main group in the user's Contact tab.`, 'error'); return false; }
    const list = (u.groups || []).filter(x => x !== g && x !== u.group);
    if (on && g !== u.group) list.push(g);
    u.groups = list; u.updatedAt = Date.now();
    addLog('SETTINGS', `${u.fullName} ${on ? 'added to' : 'removed from'} group ${g}`); return true;
  }

  /* =========================================================================
     4. MULTI-ASSIGN picker (ASSIGN_TO keeps "Name A, Name B" in one column)
     ========================================================================= */
  window.multiAssignInput = function (f, val, dis, span, label, help) {
    const allowedGroups = (() => {
      const u = me(); if (!u || isFullAccess(u)) return allGroups();
      const set = new Set([u.group].concat(u.groups || [], u.deptAccess || []).filter(g => g && g !== 'ALL'));
      const list = allGroups().filter(g => set.has(g));
      return list.length ? list : [...set];
    })();
    const chosen = splitNames(val);
    const gs = chosen.map(n => { const m = /^(.*) Team$/.exec(n); if (m) return [m[1]]; const u = appData.users.find(x => x.fullName === n); return u ? memberGroups(u) : []; });
    const grpChoices = allowedGroups.length > 1 ? ['ALL'].concat(allowedGroups) : allowedGroups;
    const g0 = gs.length ? (gs[0].find(g => allowedGroups.includes(g) && gs.every(l => l.includes(g))) || grpChoices[0] || 'ALL') : (grpChoices[0] || 'ALL');
    return `<div class="${span || 'col-span-full'}" data-ma-wrap>${label}
      <input type="hidden" name="${E(f.key)}" value="${E(chosen.join(', '))}" data-multi-assign ${f.required ? 'data-req="1"' : ''}/>
      <div class="ma-row">
        <select class="select ma-grp" data-ma-group ${dis} title="First pick a group">${grpChoices.map(g => `<option value="${E(g)}" ${g === g0 ? 'selected' : ''}>${g === 'ALL' ? (isFullAccess() ? '🏷 All groups' : '🏷 My groups') : '🏷 ' + E(g) + ' (' + membersOf(g).length + ')'}</option>`).join('')}</select>
        <button type="button" class="select ma-dd" data-ma-toggle ${dis}><span class="ma-dd-txt">${E(ddText(chosen))}</span><span class="ma-car">▾</span></button>
      </div>
      <div class="ma-panel" hidden>
        <input class="input ma-q" data-ma-q placeholder="🔍 Search user" autocomplete="off"/>
        <div class="ma-list"></div>
        <div class="ma-foot"><button type="button" class="btn btn-ghost" data-ma-clear>Clear</button><button type="button" class="btn btn-ghost" data-ma-all>Select all</button><button type="button" class="btn btn-primary" data-ma-done>Done</button></div>
      </div>
      <div class="ma-tags">${tagsHtml(chosen, dis)}</div>${help}</div>`;
  };
  function splitNames(v) { return String(v || '').split(',').map(s => s.trim()).filter(Boolean); }
  function membersOf(g) { return appData.users.filter(u => !u.disabled && memberGroups(u).includes(g)); }
  function ddText(list) { return list.length ? (list.length === 1 ? list[0] : list[0] + ' +' + (list.length - 1) + ' more') : 'Select users…'; }
  function tagsHtml(list, dis) { return list.map(n => `<span class="ma-tag ${/ Team$/.test(n) ? 'team' : ''}">${/ Team$/.test(n) ? '👥 ' : ''}${E(n)}${dis ? '' : `<button type="button" data-ma-x="${E(n)}" aria-label="Remove">×</button>`}</span>`).join(''); }
  function maFill(wrap) {
    const g = wrap.querySelector('[data-ma-group]').value;
    const q = String((wrap.querySelector('[data-ma-q]') || {}).value || '').toLowerCase();
    const chosen = splitNames(wrap.querySelector('[data-multi-assign]').value);
    const uMe = me();
    let myGrps = (!uMe || isFullAccess(uMe)) ? allGroups() : [...new Set([uMe.group].concat(uMe.groups || [], uMe.deptAccess || []).filter(x => x && x !== 'ALL'))];
    const segLimit = String(wrap.dataset.segGroups || '').split(',').filter(Boolean); // v9.2.0: segment picked → only its departments
    if (segLimit.length) myGrps = myGrps.filter(x => segLimit.includes(x));
    const seg = wrap.dataset.seg || ''; // v9.6.2: Segment ∩ Department
    const users = (g === 'ALL'
      ? segDeptUsers('ALL', seg).filter(u => (isFullAccess(uMe) && !segLimit.length) || memberGroups(u).some(x => myGrps.includes(x)))
      : segDeptUsers(g, seg));
    const teams = g === 'ALL' ? myGrps : [g];
    const opt = (n, sub, team) => `<label class="ma-opt ${chosen.includes(n) ? 'on' : ''}"><input type="checkbox" data-ma value="${E(n)}" ${chosen.includes(n) ? 'checked' : ''}/><span class="ma-av ${team ? 'team' : ''}">${team ? '👥' : E(n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</span><span class="ma-nm">${E(n)}${team ? `<small>${E(sub)}</small>` : ''}</span><span class="ma-ck">✓</span></label>`;
    void teams; // v9.3.0: no "whole team" rows — people only (an old "X Team" pick still shows below so it can be removed)
    const rows = []
      .concat(users.filter(u => !q || (u.fullName + ' ' + roleName(u)).toLowerCase().includes(q)).map(u => opt(u.fullName, roleName(u) + ' · ' + (memberGroups(u).join(', ') || '-'), false)));
    // people already chosen from another group stay visible so they can be removed
    chosen.filter(n => !rows.some(r => r.indexOf('value="' + E(n) + '"') >= 0) && (!q || n.toLowerCase().includes(q))).forEach(n => rows.push(opt(n, 'other group', / Team$/.test(n))));
    chosen.forEach(n => { const i = rows.findIndex(r => r.indexOf('value="' + E(n) + '"') >= 0 && r.indexOf('other group') >= 0); if (i >= 0 && seg) rows[i] = rows[i].replace('other group', 'not in ' + E(seg) + ' · ' + (g === 'ALL' ? 'these departments' : E(g))); });
    wrap.querySelector('.ma-list').innerHTML = rows.join('') || `<div class="hint" style="padding:10px;">${seg ? 'Nobody is in both ' + E(seg) + ' and ' + (g === 'ALL' ? 'these departments' : E(g)) + '. Set each person’s segments in Users › Segments.' : g === 'ALL' ? 'No user found.' : 'No user in ' + E(g) + ' yet. Add members in Users › 🏷 Groups.'}</div>`;
  }
  /** v9.6.2: after Segment / Department changes, remove picked people who are not in both any more */
  function maPrune(wrap) {
    if (!wrap) return;
    const g = (wrap.querySelector('[data-ma-group]') || {}).value || 'ALL';
    const ok = new Set(segDeptUsers(g, wrap.dataset.seg || '').map(u => u.fullName));
    const list = splitNames(wrap.querySelector('[data-multi-assign]').value);
    const keep = list.filter(n => / Team$/.test(n) || ok.has(n));
    if (keep.length !== list.length) { maSet(wrap, keep); showToast(`Removed ${list.length - keep.length} person${list.length - keep.length === 1 ? '' : 's'} not in this segment & department`, 'info'); }
  }
  /** v9.6.2: group option counts follow the segment */
  function maCounts(wrap) {
    const sel = wrap && wrap.querySelector('[data-ma-group]'); if (!sel) return;
    [...sel.options].forEach(o => { if (o.value !== 'ALL') o.textContent = '🏷 ' + o.value + ' (' + segDeptUsers(o.value, wrap.dataset.seg || '').length + ')'; });
  }
  window.taskooMaSync = function (wrap, seg, fromUser) {
    if (!wrap) return;
    const changed = (wrap.dataset.seg || '') !== (seg || '');
    wrap.dataset.seg = seg || '';
    maCounts(wrap);
    if (changed && fromUser) maPrune(wrap);
    if (changed && !wrap.querySelector('.ma-panel').hidden) maFill(wrap);
  };
  function maSet(wrap, list) {
    wrap.querySelector('[data-multi-assign]').value = list.join(', ');
    wrap.querySelector('.ma-dd-txt').textContent = ddText(list);
    wrap.querySelector('.ma-tags').innerHTML = tagsHtml(list, '');
    if (!wrap.querySelector('.ma-panel').hidden) maFill(wrap);
  }
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-ma-toggle],[data-ma-done],[data-ma-clear],[data-ma-all],[data-ma-x]');
    if (!el) return;
    const wrap = el.closest('[data-ma-wrap]'); if (!wrap) return;
    e.preventDefault(); e.stopPropagation();
    const panel = wrap.querySelector('.ma-panel');
    const hid = wrap.querySelector('[data-multi-assign]');
    if (el.hasAttribute('data-ma-toggle')) {
      if (el.disabled) return;
      panel.hidden = !panel.hidden; wrap.classList.toggle('open', !panel.hidden);
      if (!panel.hidden) { maFill(wrap); }
    } else if (el.hasAttribute('data-ma-done')) { panel.hidden = true; wrap.classList.remove('open'); }
    else if (el.hasAttribute('data-ma-clear')) maSet(wrap, []);
    else if (el.hasAttribute('data-ma-all')) {
      const list = splitNames(hid.value);
      wrap.querySelectorAll('.ma-list input[data-ma]').forEach(c => { if (!/ Team$/.test(c.value) && !list.includes(c.value)) list.push(c.value); });
      maSet(wrap, list);
    } else if (el.hasAttribute('data-ma-x')) maSet(wrap, splitNames(hid.value).filter(n => n !== el.getAttribute('data-ma-x')));
  }, true);
  document.addEventListener('input', e => { const el = e.target; if (el.matches && el.matches('[data-ma-q]')) { e.stopPropagation(); maFill(el.closest('[data-ma-wrap]')); } }, true);
  document.addEventListener('change', e => {
    const el = e.target; if (!el.matches) return;
    if (el.matches('input[data-ma]')) {
      e.stopPropagation();
      const wrap = el.closest('[data-ma-wrap]'); if (!wrap) return;
      let list = splitNames(wrap.querySelector('[data-multi-assign]').value).filter(n => n !== el.value);
      if (el.checked) list.push(el.value);
      maSet(wrap, list); return;
    }
    if (el.matches('[data-ma-group]')) { // group first → its users; the task's Group field follows
      e.stopPropagation();
      const wrap = el.closest('[data-ma-wrap]');
      const form = wrap.closest('form');
      const gsel = form && form.querySelector('select[name="GROUP"]');
      if (gsel && !gsel.disabled && el.value !== 'ALL' && [...gsel.options].some(o => o.value === el.value)) gsel.value = el.value;
      const panel = wrap.querySelector('.ma-panel'); panel.hidden = false; wrap.classList.add('open'); maPrune(wrap); maFill(wrap); return;
    }
    if (el.matches('select[name="GROUP"]')) { // Group field changed → assign picker shows that group
      const form = el.closest('form'); const sel = form && form.querySelector('[data-ma-group]');
      if (sel && [...sel.options].some(o => o.value === el.value)) { sel.value = el.value; const w = sel.closest('[data-ma-wrap]'); maPrune(w); if (!w.querySelector('.ma-panel').hidden) maFill(w); }
    }
  }, true);
  // Add Task and Task Details draw their own <select name="ASSIGN_TO">: swap it for the picker
  const ASSIGN_RE = /<div class="([^"]*)">(<label class="label">[^<]*<\/label>)<select name="ASSIGN_TO"([^>]*)>([\s\S]*?)<\/select><\/div>/;
  function swapAssign(h, valueOf) {
    if (S().multiAssign === false) return h;
    const m = h.match(ASSIGN_RE); if (!m) return h;
    const f = getPrimaryForm().fields.find(x => x.key === 'ASSIGN_TO') || { key: 'ASSIGN_TO' };
    const sel = (m[4].match(/<option value="([^"]*)" selected>/) || [])[1] || '';
    const val = valueOf ? valueOf() : sel.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    const req = /required/.test(m[3]);
    return h.replace(ASSIGN_RE, window.multiAssignInput(Object.assign({}, f, { required: req || f.required }), val, /disabled/.test(m[3]) ? 'disabled' : '', m[1], m[2], ''));
  }
  const _addTaskPage = window.renderPageAddTask;
  window.renderPageAddTask = function () { return swapAssign(_addTaskPage.apply(this, arguments)); };
  const _detailsPage = window.renderPageDetails;
  window.renderPageDetails = function () {
    const h = _detailsPage.apply(this, arguments);
    const t = appData.tasks.find(x => x.TASK_ID === state.selectedTaskId);
    return swapAssign(h, () => (t ? t.ASSIGN_TO || '' : ''));
  };

  window.addEventListener('submit', e => {
    const h = e.target.querySelector && e.target.querySelector('[data-multi-assign][data-req]');
    if (h && !String(h.value || '').trim()) { stopEv(e); showToast('Select at least one person to assign the task.', 'error'); }
  }, true);

  /* =========================================================================
     5. WHATSAPP templates + links
     ========================================================================= */
  function waNumber(s) {
    let d = String(s || '').replace(/[^\d]/g, '');
    if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    if (d.length === 10) d = '91' + d;
    return d.length >= 11 ? d : '';
  }
  function mobileOf(u) {
    if (u.mobile) return u.mobile;
    const d = (appData.devices || []).find(x => x.userId === u.id && x.mobile);
    return d ? d.mobile : '';
  }
  function dueIn(t) {
    const d = taskDueMs(t); if (!d) return '';
    if (isClosed(t)) return t.STATUS;
    const diff = d - Date.now(), m = Math.round(Math.abs(diff) / 60000), h = Math.round(m / 60);
    const txt = h >= 48 ? Math.round(h / 24) + ' days' : m >= 90 ? h + ' hours' : m + ' min';
    return diff < 0 ? 'overdue by ' + txt : txt + ' left';
  }
  /* task files: links go into {files}; the ticked files can also be sent as real files */
  const filesOf = t => appData.attachments.filter(a => a.taskId === t.TASK_ID && (a.driveFileId || a.url || a.pendingUpload || a.localPreview));
  const driveIdOf = a => a.driveFileId || (String(a.url || '').match(/\/file\/d\/([\w-]{10,})/) || String(a.url || '').match(/[?&]id=([\w-]{10,})/) || [])[1] || '';
  const linkOf = a => (a.driveFileId || driveIdOf(a) ? 'https://drive.google.com/file/d/' + driveIdOf(a) + '/preview' : ((window.drivePreviewUrl && window.drivePreviewUrl(a.url)) || safeUrl(a.url) || ''));
  const canSendFile = a => !!(a.pendingUpload || driveIdOf(a) || (a.localPreview && /^data:/.test(a.localPreview)));
  const fileIcon = a => /^image\//.test(a.mime || '') || /\.(jpe?g|png|gif|webp|heic)$/i.test(a.title || '') ? '🖼' : /pdf/i.test(a.mime || a.title || '') ? '📕' : /sheet|excel|csv|xls/i.test(a.mime || a.title || '') ? '📊' : '📄';
  const nameOf = a => a.label || a.title || a.originalName || 'file';
  /** File name sent to WhatsApp: the edited name, keeping the real extension (photo.jpg, report.pdf…). */
  function shareName(a, fallback) {
    const ext = (String(a.title || fallback || '').match(/\.[A-Za-z0-9]{1,6}$/) || [''])[0];
    const n = String(a.label || a.title || fallback || 'file').replace(/[\\/:*?"<>|]+/g, '-');
    return ext && !n.toLowerCase().endsWith(ext.toLowerCase()) ? n + ext : n;
  }
  function chosenFiles(t) {
    const all = filesOf(t);
    const sel = state.waFiles && state.waFiles.task === t.TASK_ID ? state.waFiles.ids : all.map(a => a.id);
    return all.filter(a => sel.includes(a.id));
  }
  /** v9.5.8: every field of the task form (fields added later show up by themselves) */
  function formFieldsWa() { const pf = window.getPrimaryForm && getPrimaryForm(); return ((pf && pf.fields) || []).filter(f => f && f.key); }
  function fillTemplate(text, t) {
    const last = appData.timelineHistory.find(h => h.taskId === t.TASK_ID);
    const fl = chosenFiles(t);
    const v = {
      task_id: t.TASK_, task: t.TASK, status: t.STATUS, priority: t.PRIORITY, due: taskDueMs(t) ? fmtIST(taskDueMs(t)) : '',
      due_in: dueIn(t), assignee: t.ASSIGN_TO, group: t.GROUP, created_by: t.CREATE_BY, note: t.NOTE, remark: t.COMPLETION_REMARK,
      deadline_reason: last ? last.reason : '', me: me().fullName, date: fmtIST(Date.now()).split(',')[0],
      files: fl.length ? '\n' + fl.map(a => '• ' + nameOf(a) + (linkOf(a) ? '\n  ' + linkOf(a) : ' (uploading…)')).join(fl.length > 1 ? '\n\n\n' : '\n') : '',
      files_count: fl.length ? String(fl.length) : '', drive_link: (window.drivePreviewUrl && window.drivePreviewUrl(t.ATT_GOOGLE_LINK)) || safeUrl(t.ATT_GOOGLE_LINK) || ''
    };
    // v9.5.9: task details
    const dt = ms => (ms ? fmtIST(ms) : ''); const part = (ms, i) => (ms ? String(fmtIST(ms)).split(' · ')[i] || '' : '');
    const dueMsV = taskDueMs(t); const subs = (appData.subtasks || []).filter(x => x.taskId === t.TASK_ID); const la = window.lastActivity && lastActivity(t);
    Object.assign(v, {
      date: fmtIST(Date.now()).split(' · ')[0], time: fmtIST(Date.now()).split(' · ')[1] || '',
      created: dt(t.createdAt), created_date: part(t.createdAt, 0), created_time: part(t.createdAt, 1), assigned_at: dt(t.assignedAt),
      started: dt(t.startedAt), completed: t.STATUS === 'Completed' ? dt(t.completedAt) : '', updated: dt(t.updatedAt),
      due_date: part(dueMsV, 0), due_time: part(dueMsV, 1), progress: t.PROGRESS === undefined || t.PROGRESS === '' ? '' : t.PROGRESS + '%',
      review: t.REVIEW_STATUS || '', approval: t.APPROVAL_STATUS || '', approver: t.APPROVER || '', reminders: Number(t.reminderCount || 0) ? String(t.reminderCount) : '',
      revised: window.revisedCount && revisedCount(t) ? String(revisedCount(t)) : '', subtasks: subs.length ? `${subs.filter(x => x.done).length}/${subs.length}` : '',
      overdue: window.isOverdue && isOverdue(t) ? 'YES' : '', last_activity: la ? `${fmtIST(la.at)} · ${la.text}` : ''
    });
    // v9.6.3: more task details
    const rc = window.getTaskReceipts ? getTaskReceipts(t) : (t.receipts || {});
    const rcList = k => Object.keys(rc || {}).filter(n => rc[n] && rc[n][k]).map(n => n + ' · ' + fmtIST(rc[n][k])).join(', ');
    const th = (appData.taskHistory || []).filter(h => h.taskId === t.TASK_ID);
    const cm = th.filter(h => h.type === 'COMMENT' && !/^WhatsApp:/.test(h.text || ''));
    const rule = t.recurrenceId && (appData.recurrences || []).find(r => r.id === t.recurrenceId);
    const icon = { Pending: '⏳', 'In Progress': '🔄', Completed: '✅', Cancelled: '❌', Hold: '⏸', 'On Hold': '⏸' }[t.STATUS] || '📌';
    Object.assign(v, {
      reminders: String(Number(t.reminderCount || 0)), reminder_count: String(Number(t.reminderCount || 0)),
      revised: String(window.revisedCount ? revisedCount(t) || 0 : 0),
      last_reminder: dt(t.lastReminderAt), escalated: dt(t.escalatedAt),
      approved_by: t.APPROVED_BY || '', approved_at: dt(t.APPROVED_AT), approval_remark: t.APPROVAL_REMARK || '',
      received_by: rcList('receivedAt'), read_by: rcList('readAt'),
      subtask_list: subs.length ? '\n' + subs.map(x => (x.done ? '✅ ' : '◻ ') + (x.title || '')).join('\n') : '',
      comments: String(cm.length), last_comment: cm.length ? `${cm[0].by || ''}: ${cm[0].text || ''}`.replace(/^: /, '') : '',
      attachments: String(filesOf(t).length),
      recurring: rule ? (typeof describeRule === 'function' ? describeRule(rule) : (window.describeRule ? window.describeRule(rule) : 'Yes')) : '',
      days_open: t.createdAt ? String(Math.max(0, Math.floor((Date.now() - t.createdAt) / 86400000))) : '',
      status_icon: t.STATUS ? icon + ' ' + t.STATUS : ''
    });
    const val = k => {
      let x = v[k] !== undefined ? v[k] : t[k] !== undefined ? t[k] : t[String(k).toUpperCase()];
      if (x === undefined || x === null) return '';
      if (Array.isArray(x)) x = x.join(', ');
      // v9.5.8: form fields — dates as dd/mm/yyyy
      const ff = formFieldsWa().find(f => f.key === k || f.key === String(k).toUpperCase());
      if (ff && ff.type === 'date' && /^\d{4}-\d{2}-\d{2}/.test(String(x))) { const d = String(x); x = d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); }
      return (k === 'files' || k === 'subtask_list') ? String(x).replace(/\s+$/, '') : String(x).trim();
    };
    const outStr = String(text || '').split('\n').map(line => {
      const keys = []; const out = line.replace(/\{([A-Za-z0-9_]+)\}/g, (m, k) => { keys.push(k); return val(k); });
      return keys.length && keys.every(k => !val(k)) ? null : out; // drop a line whose fields are all empty
    }).filter(l => l !== null).join('\n').trim();
    return (t && t.TASK_ && outStr.indexOf(t.TASK_) < 0) ? ('📌 *' + t.TASK_ + '*\n' + outStr) : outStr;
  }
  function recipientsOf(t) {
    const out = [], seen = new Set();
    const addU = (u, why) => { if (!u || seen.has(u.id)) return; seen.add(u.id); out.push({ name: u.fullName, why, num: waNumber(mobileOf(u)) }); };
    assigneesOf(t).forEach(a => appData.users.filter(u => !u.disabled && (u.fullName === a || memberGroups(u).some(g => teamName(g) === a))).forEach(u => addU(u, 'Assigned')));
    addU(appData.users.find(u => u.fullName === t.CREATE_BY), 'Created');
    const m = String(t.WHATSAPP_LINK || '').match(/wa\.me\/(\d{8,15})/);
    if (m && !out.some(r => r.num === m[1])) out.push({ name: 'Task WhatsApp no.', why: 'Link', num: m[1] });
    return out;
  }
  const waUrl = (num, text) => window.taskooWaHref(num, text); // not wa.me: its redirect breaks emoji
  function pickTemplate(t) {
    const L = S().waTemplates;
    const want = state.waTpl && L.find(x => x.id === state.waTpl);
    if (want) return want;
    const by = n => L.find(x => x.name.toLowerCase().indexOf(n) >= 0);
    return (t.STATUS === 'Completed' && by('complet')) || (isOverdue(t) && by('remind')) || L[0];
  }
  function waModalHtml(t) {
    const tpl = pickTemplate(t);
    const text = fillTemplate(tpl ? tpl.text : '', t);
    const rec = recipientsOf(t);
    return `<div class="stack-sm" data-wa-modal="${E(t.TASK_ID)}">
      <div class="wa-tpls">${S().waTemplates.map(x => `<button type="button" data-action="wa-tpl" data-val="${E(x.id)}" class="${tpl && tpl.id === x.id ? 'on' : ''}">${E(x.name)}</button>`).join('')}</div>
      <textarea id="wa-text" class="textarea" rows="8" style="font-size:12.5px;" data-auto="${E(text)}">${E(text)}</textarea>
      ${filesBlock(t)}
      <div class="label" style="margin:2px 0 0;">Send to</div>
      <div>${rec.map(r => `<div class="wa-to"><div class="tm-av" style="width:30px;height:30px;font-size:10.5px;background:#25D366;">${E(String(r.name).split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</div>
        <div class="tm-mid"><div class="tm-name" style="font-size:12.5px;">${E(r.name)} <span class="hint">· ${E(r.why)}</span></div><div class="hint">${r.num ? '+' + E(r.num) : 'No mobile number saved'}</div></div>
        <a class="btn-wa2" href="${E(waUrl(r.num, text))}" target="_blank" rel="noopener" data-wa-num="${E(r.num)}" data-wa-log="${E(r.name)}">${r.num ? 'Send ↗' : 'Pick chat ↗'}</a></div>`).join('')}
        <div class="wa-to"><input id="wa-other" class="input" type="tel" placeholder="Other mobile no. (10 digits)" style="flex:1;"/><a class="btn-wa2" href="${E(waUrl('', text))}" target="_blank" rel="noopener" data-wa-num="" data-wa-other data-wa-log="other number">Send ↗</a></div>
        <div class="wa-to"><a class="btn-wa2" style="flex:1;justify-content:center;text-align:center;padding:10px 12px;font-size:13px;" href="${E(waUrl('', text))}" target="_blank" rel="noopener" data-wa-num="" data-wa-log="WhatsApp contact / group">📤 Pick contact / group in WhatsApp</a></div>
      </div>
      <div class="row" style="gap:6px;justify-content:space-between;flex-wrap:wrap;">
        <button type="button" class="btn btn-ghost" data-action="wa-copy" style="font-size:11.5px;">📋 Copy message</button>
        <button type="button" class="btn btn-ghost" data-action="wa-copy-link" style="font-size:11.5px;">🔗 Copy WhatsApp link</button>
        ${admin() ? `<button type="button" class="btn btn-ghost" data-action="wa-manage" style="font-size:11.5px;">✎ Templates</button>` : ''}
      </div>
      <div class="hint">Mobile numbers come from Users › Contact & Device. You can edit the message before sending.</div>
    </div>`;
  }
  function copyTextSafe(txt) {
    const s = String(txt || '');
    if (!s) return false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(s).catch(() => {}); } } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = s; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      return true;
    } catch (e) { return false; }
  }
  function guessMime(name, mime) {
    const m = String(mime || '').trim().toLowerCase();
    if (m && m !== 'application/octet-stream') return m;
    const ext = (String(name || '').toLowerCase().match(/\.([a-z0-9]{1,6})$/) || [])[1] || '';
    const map = {
      pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
      gif: 'image/gif', webp: 'image/webp', heic: 'image/heic',
      xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      csv: 'text/csv', doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      txt: 'text/plain', zip: 'application/zip', mp4: 'video/mp4', mp3: 'audio/mpeg'
    };
    return map[ext] || m || 'application/octet-stream';
  }
  const isImgFile = a => /^image\//.test(guessMime(a.title || a.originalName || '', a.mime));
  const waBytesCache = {};
  async function cachedFileBytes(a) {
    if (waBytesCache[a.id]) return waBytesCache[a.id];
    const fb = await fileBytes(a);
    fb.mime = guessMime(fb.name, fb.mime);
    waBytesCache[a.id] = fb;
    return fb;
  }
  function preloadWaFiles(t) {
    chosenFiles(t).filter(canSendFile).forEach(a => {
      if (!waBytesCache[a.id]) cachedFileBytes(a).catch(() => {});
    });
  }
  function ensureWaFlow(t) {
    if (!state.waFlow || state.waFlow.task !== t.TASK_ID) {
      state.waFlow = { task: t.TASK_ID, done: [], toNum: '' };
    }
    return state.waFlow;
  }
  function buildWaSteps(t) {
    const sendable = chosenFiles(t).filter(canSendFile);
    const imgs = sendable.filter(isImgFile);
    const docs = sendable.filter(a => !isImgFile(a));
    const steps = [];
    if (!docs.length) {
      if (imgs.length) steps.push({ key: 'imgs', short: `${imgs.length} Photo${imgs.length > 1 ? 's' : ''} + Text`, label: `🖼 Send ${imgs.length} Photo${imgs.length > 1 ? 's' : ''} + Task Details`, kind: 'files', items: imgs });
      return steps;
    }
    if (imgs.length) {
      steps.push({ key: 'imgs', short: `${imgs.length} Photo${imgs.length > 1 ? 's' : ''} + Text`, label: `🖼 Send ${imgs.length} Photo${imgs.length > 1 ? 's' : ''} + Task Details`, kind: 'files', items: imgs });
    } else {
      steps.push({ key: 'text', short: 'Task Details', label: '💬 Send Task Details + Links', kind: 'text' });
    }
    docs.forEach((d, idx) => {
      const nm = nameOf(d);
      const shortNm = nm.length > 18 ? nm.slice(0, 15) + '…' : nm;
      steps.push({ key: 'doc:' + d.id, short: shortNm, label: `${fileIcon(d)} Send ${nm}`, kind: 'files', items: [d] });
    });
    return steps;
  }
  function filesBlock(t) {
    const all = filesOf(t); if (!all.length) return '';
    const chosen = chosenFiles(t);
    const sel = chosen.map(a => a.id);
    const nSend = chosen.filter(canSendFile).length;
    const flow = ensureWaFlow(t);
    const steps = buildWaSteps(t);
    const doneSet = new Set(flow.done || []);
    const nextIdx = steps.findIndex(st => !doneSet.has(st.key));
    const doneCount = steps.filter(st => doneSet.has(st.key)).length;
    const allDone = steps.length > 0 && nextIdx === -1;
    const curStep = nextIdx >= 0 ? steps[nextIdx] : null;
    const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
    const recWithNum = recipientsOf(t).filter(r => r.num);
    setTimeout(() => preloadWaFiles(t), 120);
    return `<div class="wa-files">
      <div class="row-between"><div class="label" style="margin:0;">📎 Files (${sel.length}/${all.length} ticked)</div><button type="button" class="btn btn-ghost" data-action="wa-files-all" style="padding:3px 9px;font-size:10.5px;">${sel.length === all.length ? 'None' : 'All'}</button></div>
      ${all.map(a => `<label class="wa-file"><input type="checkbox" data-wa-file="${E(a.id)}" ${sel.includes(a.id) ? 'checked' : ''}/><span class="wa-fi">${fileIcon(a)}</span><span class="tm-mid"><span class="tm-name" style="font-size:12px;display:block;">${E(nameOf(a))}</span><span class="hint">${a.pendingUpload ? 'Waiting for Drive upload' : !linkOf(a) ? 'Link only' : canSendFile(a) ? 'Link + file' : 'Link only'}</span></span></label>`).join('')}
      ${steps.length > 1 && recWithNum.length ? `<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:4px;align-items:center;"><span class="hint" style="font-size:11px;">To:</span>
        <button type="button" class="btn ${!flow.toNum ? 'btn-primary' : 'btn-ghost'}" data-action="wa-pick-to" data-val="" data-nodept style="padding:3px 8px;font-size:10.5px;">📤 Pick contact / group</button>
        ${recWithNum.map(r => `<button type="button" class="btn ${flow.toNum === r.num ? 'btn-primary' : 'btn-ghost'}" data-action="wa-pick-to" data-val="${E(r.num)}" style="padding:3px 8px;font-size:10.5px;">${E(r.name)}</button>`).join('')}
      </div>` : ''}
      ${steps.length > 1 ? `<div style="margin-top:6px;">
        <div class="row-between" style="font-size:11px;margin-bottom:4px;"><b>${allDone ? `✓ All ${steps.length} sent!` : `Step ${nextIdx + 1} of ${steps.length}`}</b><span class="hint">${doneCount}/${steps.length} done${doneCount ? ' · <a href="#" data-action="wa-flow-reset" style="color:var(--accent);">↺ Reset</a>' : ''}</span></div>
        <div style="height:5px;border-radius:99px;background:var(--border);overflow:hidden;margin-bottom:6px;"><div style="height:100%;width:${pct}%;background:#25D366;transition:width .25s;"></div></div>
      </div>` : ''}
      ${allDone
        ? `<button type="button" class="btn btn-ghost" data-action="wa-flow-reset" style="width:100%;padding:10px;font-size:13px;border-color:#25D366;color:#25D366;">✓ All Sent! Tap to send again</button>`
        : `<button type="button" class="btn btn-wa2" data-action="wa-step-next" style="width:100%;padding:11px;font-size:13px;margin-top:4px;" ${curStep ? '' : 'disabled'}>${curStep ? (steps.length > 1 ? `▶ Step ${nextIdx + 1}/${steps.length}: ` : '') + E(curStep.label) : 'Tick a file to send'}</button>`}
      ${steps.length > 1 ? `<div class="row" style="gap:4px;flex-wrap:wrap;margin-top:5px;">${steps.map((st, idx) => {
        const isDone = doneSet.has(st.key), isCur = idx === nextIdx;
        return `<button type="button" data-action="wa-step-jump" data-val="${E(st.key)}" style="border:1px solid ${isDone ? '#25D366' : isCur ? 'var(--accent)' : 'var(--border)'};background:${isDone ? 'rgba(37,211,102,.12)' : isCur ? 'rgba(59,130,246,.12)' : 'transparent'};color:var(--text);border-radius:99px;padding:3px 8px;font-size:10.5px;cursor:pointer;">${isDone ? '✓ ' : (idx + 1) + '. '}${E(st.short)}</button>`;
      }).join('')}</div>` : ''}
      ${sel.length > nSend ? `<div class="hint">🔗 ${sel.length - nSend} link${sel.length - nSend === 1 ? '' : 's'} included in message text.</div>` : ''}
    </div>`;
  }
  function b64ToBlob(b64, mime) {
    const bin = atob(b64); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime || 'application/octet-stream' });
  }
  async function fileBytes(a) {
    const p = window.pendingUploadOf && window.pendingUploadOf(a.id);
    if (p && p.data) return { name: shareName(a, p.name), mime: p.mime || a.mime, base64: p.data };
    const id = driveIdOf(a);
    if (id && isSyncConfigured()) {
      const r = await window.callScript({ action: 'file', id });
      if (r && r.ok && r.base64) return { name: shareName(a, r.name), mime: r.mimeType || a.mime, base64: r.base64 };
      throw new Error((r && r.error) || 'Could not get the file from Drive');
    }
    if (a.localPreview && /^data:/.test(a.localPreview)) {
      const m = a.localPreview.match(/^data:([^;]+);base64,(.*)$/);
      if (m) return { name: shareName(a, 'photo.jpg'), mime: m[1], base64: m[2] };
    }
    throw new Error(id ? 'Connect Google Sheets to get files from Drive' : 'This file is not available');
  }
  async function sendWithFiles(t, customList, triggerBtn, toNum) {
    const text = (document.getElementById('wa-text') || {}).value || '';
    const list = (customList || chosenFiles(t)).filter(canSendFile);
    if (!list.length) return showToast('Tick at least one file that can be sent.', 'error');
    const btn = triggerBtn || document.querySelector('[data-action="wa-step-next"]');
    const oldTxt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Preparing…'; }
    const files = [], failed = [];
    for (const a of list) {
      try { files.push(await cachedFileBytes(a)); }
      catch (er) { failed.push((a.title || 'file') + ': ' + (/Unknown action|action/i.test(er.message) ? 'update Code.gs (Deploy › New version)' : er.message)); }
    }
    if (btn) { btn.disabled = false; btn.textContent = oldTxt; }
    if (failed.length) showToast('Not sent: ' + failed.join(' · '), 'error');
    if (!files.length) return false;
    const total = files.reduce((n, f) => n + f.base64.length * 0.75, 0);
    if (total > 60 * 1024 * 1024) { showToast('Files are too big to share together (over 60 MB).', 'error'); return false; }
    const desk = !window.AndroidBridge && window.electronAPI && window.electronAPI.shareFilesToWhatsApp;
    if (text && !desk) copyTextSafe(text); // v9.6.1: desktop sends the text in the WhatsApp link; copying it here could replace the files on the clipboard
    const num = toNum || waNumber((document.getElementById('wa-other') || {}).value);
    let how = '';
    if (window.AndroidBridge && AndroidBridge.shareFiles) {
      const payload = num ? { text, files, num } : { text, files };
      const r = String(AndroidBridge.shareFiles(JSON.stringify(payload)) || '');
      if (/^ERROR/.test(r)) { showToast('Share failed: ' + r.slice(6), 'error'); return false; }
      how = /whatsapp/.test(r) ? 'WhatsApp' : 'share menu';
    } else if (window.electronAPI && window.electronAPI.shareFilesToWhatsApp) {
      // v9.5.6 desktop app: files go to the clipboard as files → Ctrl+V in the WhatsApp chat attaches photo / PDF
      const r = await window.electronAPI.shareFilesToWhatsApp({ url: waUrl(num, text), files: files.map(f => ({ name: f.name, base64: f.base64 })) });
      if (!r || !r.ok) { showToast('Could not prepare the files: ' + ((r && r.error) || 'unknown error'), 'error'); return false; }
      how = r.copied ? 'clipboard (Ctrl+V)' : 'folder';
      pasteNote(r.count, r.copied, r.names || files.map(f => f.name));
    } else {
      const fobjs = files.map(f => new File([b64ToBlob(f.base64, f.mime)], f.name, { type: f.mime || 'application/octet-stream' }));
      if (navigator.canShare && navigator.canShare({ files: fobjs })) {
        try { await navigator.share({ files: fobjs, text }); how = 'share menu'; }
        catch (er) { if (er && er.name === 'AbortError') return; how = ''; }
      }
      if (!how) { // desktop browser without file sharing: download the files, open WhatsApp with the text
        fobjs.forEach(f => { const u = URL.createObjectURL(f); const l = document.createElement('a'); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); });
        window.open(waUrl('', text), '_blank', 'noopener');
        showToast('Files downloaded. Attach them in the WhatsApp chat (📎).', 'info');
        how = 'download + WhatsApp';
      }
    }
    addTaskHistory(t, 'COMMENT', `WhatsApp: ${files.length} file${files.length === 1 ? '' : 's'} + message shared (${how})`, {});
    addLog('WHATSAPP', `${t.TASK_} shared ${files.length} file(s) on WhatsApp`);
    saveData();
  }
  /** v9.5.6: tell the user how to attach the files in WhatsApp Desktop / Web */
  function pasteNote(n, copied, names) {
    const api = window.electronAPI || {};
    const drag = api.dragSharedFile && (names || []).length
      ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">${names.map((nm, i) => `<span draggable="true" data-wa-drag="${i}" title="Drag into the WhatsApp chat" style="cursor:grab;user-select:none;border:1px dashed #25D366;border-radius:8px;padding:4px 8px;font-size:11.5px;background:rgba(37,211,102,.12);">${/\.pdf$/i.test(nm) ? '📕' : /\.(jpe?g|png|gif|webp)$/i.test(nm) ? '🖼' : '📄'} ${E(nm)}</span>`).join('')}</div>
        <div class="hint" style="margin-top:4px;">PDF not attaching with Ctrl + V? <b>Drag</b> the file above into the WhatsApp chat, or press <b>Copy again</b>.</div>` : '';
    const msg = copied
      ? `📎 <b>${n} file${n === 1 ? '' : 's'} copied.</b> WhatsApp opens now — in the chat press <b>Ctrl + V</b>, the photo / PDF gets attached, then press <b>Send</b>.${drag}`
      : `📎 <b>${n} file${n === 1 ? '' : 's'} saved.</b> Drag the file${n === 1 ? '' : 's'} into the WhatsApp chat.${drag}`;
    showToast(copied ? 'Files copied — press Ctrl+V in the WhatsApp chat' : 'Files saved — drag them into WhatsApp', 'success');
    setTimeout(() => {
      const box = document.querySelector('[data-wa-modal]'); if (!box) return;
      const old = box.querySelector('.wa-paste-note'); if (old) old.remove();
      box.insertAdjacentHTML('afterbegin', `<div class="wa-paste-note" style="border:1px solid #25D366;background:rgba(37,211,102,.1);border-radius:10px;padding:9px 11px;font-size:12.5px;line-height:1.45;display:flex;gap:8px;align-items:flex-start;"><span style="flex:1;">${msg}</span><span style="display:flex;flex-direction:column;gap:4px;">${api.copySharedFilesAgain ? '<button type="button" class="btn btn-ghost" data-action="wa-copy-again" style="padding:3px 8px;font-size:11px;white-space:nowrap;">📋 Copy again</button>' : ''}<button type="button" class="btn btn-ghost" data-action="wa-show-files" style="padding:3px 8px;font-size:11px;white-space:nowrap;">📂 Show files</button></span></div>`);
    }, 120);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="wa-show-files"]'); if (!b) return;
    stopEv(e); if (window.electronAPI && window.electronAPI.showSharedFiles) window.electronAPI.showSharedFiles();
  }, true);
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-action="wa-copy-again"]'); if (!b) return;
    stopEv(e); const r = await window.electronAPI.copySharedFilesAgain();
    showToast(r && r.ok ? `${r.count} file${r.count === 1 ? '' : 's'} copied — press Ctrl+V in the WhatsApp chat` : 'Could not copy — drag the file into WhatsApp instead', r && r.ok ? 'success' : 'error');
  }, true);
  /* v9.6.1: drag a file chip from TASKOO into the WhatsApp chat (real file drag, like from File Explorer) */
  document.addEventListener('dragstart', e => {
    const c = e.target.closest && e.target.closest('[data-wa-drag]'); if (!c || !window.electronAPI || !window.electronAPI.dragSharedFile) return;
    e.preventDefault(); window.electronAPI.dragSharedFile(Number(c.dataset.waDrag));
  }, true);
  function rebuildWa(t) {
    const box = document.querySelector('[data-wa-modal]'); if (!box) return;
    const ta = document.getElementById('wa-text');
    const edited = ta && ta.value !== ta.dataset.auto ? ta.value : null; // keep the user's own edits
    box.outerHTML = waModalHtml(t);
    if (edited !== null) { const n = document.getElementById('wa-text'); n.value = edited; refreshWaLinks(); }
  }
  function openWa(id) {
    const t = appData.tasks.find(x => x.TASK_ID === id); if (!t) return;
    if (!canSeeTask(t)) return showToast('You cannot see this task.', 'error');
    state.waFiles = null;
    openModal('💬 WhatsApp · ' + t.TASK_, waModalHtml(t));
  }
  function refreshWaLinks() {
    const box = document.querySelector('[data-wa-modal]'); const ta = document.getElementById('wa-text'); if (!box || !ta) return;
    const other = waNumber((document.getElementById('wa-other') || {}).value);
    box.querySelectorAll('a[data-wa-num]').forEach(a => { a.href = waUrl(a.hasAttribute('data-wa-other') ? other : a.dataset.waNum, ta.value); });
  }
  document.addEventListener('input', e => { if (e.target.id === 'wa-text' || e.target.id === 'wa-other') refreshWaLinks(); }, true);
  document.addEventListener('change', e => {
    const el = e.target; if (!el.dataset || !el.dataset.waFile) return;
    const box = el.closest('[data-wa-modal]'); const t = box && appData.tasks.find(x => x.TASK_ID === box.dataset.waModal); if (!t) return;
    const ids = [...box.querySelectorAll('[data-wa-file]:checked')].map(x => x.dataset.waFile);
    state.waFiles = { task: t.TASK_ID, ids }; rebuildWa(t);
  }, true);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[data-wa-log]'); if (!a) return;
    if (a.hasAttribute('data-wa-other') && !waNumber((document.getElementById('wa-other') || {}).value)) { stopEv(e); showToast('Enter a valid 10-digit mobile number.', 'error'); return; }
    const box = a.closest('[data-wa-modal]'); const t = box && appData.tasks.find(x => x.TASK_ID === box.dataset.waModal); if (!t) return;
    const tpl = pickTemplate(t);
    addTaskHistory(t, 'COMMENT', `WhatsApp sent to ${a.dataset.waLog}${tpl ? ' · ' + tpl.name : ''}`, {});
    addLog('WHATSAPP', `${t.TASK_} WhatsApp message to ${a.dataset.waLog}`);
    saveData();
  }, true);

  /* v9.5.8: tap a {field} chip → inserted into the last template text box used */
  let lastTplBox = null;
  document.addEventListener('focusin', e => { if (e.target && e.target.matches && e.target.matches('textarea[data-wa-tpl-field="text"]')) lastTplBox = e.target; });
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('[data-wa-ph]'); if (!c) return;
    const ta = lastTplBox && document.body.contains(lastTplBox) ? lastTplBox : document.querySelector('textarea[data-wa-tpl-field="text"]:not([disabled])');
    const ph = '{' + c.dataset.waPh + '}';
    if (!ta || ta.disabled) { copyTextSafe(ph); showToast(ph + ' copied', 'success'); return; }
    stopEv(e);
    const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? ta.value.length;
    ta.value = ta.value.slice(0, a) + ph + ta.value.slice(b);
    ta.focus(); ta.setSelectionRange(a + ph.length, a + ph.length);
    ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new Event('change', { bubbles: true }));
  }, true);
  function waTab(can) {
    const L = S().waTemplates;
    const dis = can ? '' : 'disabled';
    return `<div class="card stack-sm">
        <div class="row-between"><div><b>💬 WhatsApp message templates</b><div class="hint">Used by the WhatsApp button on every task. Fields in { } are filled in automatically.</div></div>
        ${can ? '<button class="btn btn-primary" data-action="wa-tpl-add" style="padding:5px 10px;font-size:11px;">＋ Template</button>' : ''}</div>
        <div class="ph-chips">${PLACEHOLDERS.map(([k, l]) => `<code title="${E(l)}" data-wa-ph="${E(k)}">{${k}}</code>`).join('')}</div>
        <div class="label" style="margin:4px 0 0;">🕒 Task details</div>
        <div class="ph-chips">${DETAIL_PH.map(([k, l]) => `<code class="ph-ff" title="${E(l)}" data-wa-ph="${E(k)}">{${k}} <span>${E(l)}</span></code>`).join('')}</div>
        <div class="label" style="margin:4px 0 0;">📝 Task form fields <span class="hint" style="font-weight:400;">(${formFieldsWa().length} · a field you add to the form shows here too)</span></div>
        <div class="ph-chips">${formFieldsWa().map(f => `<code class="ph-ff" title="${E(f.label || f.key)}" data-wa-ph="${E(f.key)}">{${E(f.key)}} <span>${E(f.label || f.key)}</span></code>`).join('') || '<span class="hint">No form fields</span>'}</div>
        <div class="hint">Tap a field to put it in the template you are editing. A line is left out when all its fields are empty.</div>
      </div>
      ${L.map(x => `<div class="card stack-sm">
        <div class="row" style="gap:6px;"><input class="input" data-wa-tpl-field="name" data-id="${E(x.id)}" value="${E(x.name)}" maxlength="30" ${dis} style="font-weight:800;"/>
        ${can && L.length > 1 ? `<button class="btn btn-ghost" data-action="wa-tpl-del" data-id="${E(x.id)}" style="padding:5px 9px;" title="Delete">🗑</button>` : ''}</div>
        <textarea class="textarea" rows="6" data-wa-tpl-field="text" data-id="${E(x.id)}" ${dis} style="font-size:12px;">${E(x.text)}</textarea>
      </div>`).join('')}
      ${can ? '<div class="row" style="justify-content:flex-end;"><button class="btn btn-ghost" data-action="wa-tpl-reset" style="font-size:11px;">↺ Restore default templates</button></div>' : ''}`;
  }
  const _extra = window.renderSettingsExtra;
  window.renderSettingsExtra = function (tab, can) { return tab === 'wa' ? waTab(isFullAccess()) : _extra.apply(this, arguments); };
  document.addEventListener('change', e => {
    const el = e.target; if (!el.dataset || !el.dataset.waTplField) return;
    if (!admin()) return;
    const x = S().waTemplates.find(t => t.id === el.dataset.id); if (!x) return;
    x[el.dataset.waTplField] = el.dataset.waTplField === 'name' ? (el.value.trim() || 'Template') : el.value;
    S().waTemplates = S().waTemplates.slice(); addLog('SETTINGS', `WhatsApp template "${x.name}" saved`); saveData(); showToast('Template saved', 'success');
  }, true);

  /* =========================================================================
     6. USERS PAGE: Users · Roles · Groups, and per user: Contact & Device · Role · Password
     ========================================================================= */
  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4', '#EC4899', '#84CC16'];
  const colorOf = s => { let h = 0; String(s).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return COLORS[h % COLORS.length]; };
  const ini = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const weakPw = u => isDefaultPw(u);
  const devsOf = u => (appData.devices || []).filter(d => d.userId === u.id).sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0));
  function lastSeen(u) {
    const ls = Math.max(0, ...devsOf(u).map(d => Number(d.lastSeen) || 0));
    if (!ls) return 'never signed in on a device';
    return Date.now() - ls < 3 * 60000 ? 'online now' : 'last seen ' + fmtISTShort(ls);
  }
  function roleOptions(sel, allowDev) {
    const opts = BASE_ROLES.filter(r => r !== 'Developer' || allowDev).map(r => ({ v: r, l: r, base: r }))
      .concat(customRoles().map(r => ({ v: 'C:' + r.name, l: r.name, base: r.base })));
    return opts.map(o => `<option value="${E(o.v)}" ${o.v === sel ? 'selected' : ''}>${E(o.l)}${o.l !== o.base ? ' (like ' + E(o.base) + ')' : ''} · edit ${E(limitLabel(limitOf(o.l, o.base)))}</option>`).join('');
  }
  const roleValueOf = u => (u.title && !BASE_ROLES.includes(u.title) ? 'C:' + u.title : u.role);
  function applyRoleValue(u, v) {
    const old = roleName(u);
    if (String(v).indexOf('C:') === 0) {
      const r = customRoles().find(x => x.name === v.slice(2)); if (!r) return false;
      u.role = r.base; u.title = r.name;
    } else { u.role = v; delete u.title; }
    if ((u.role === 'HOD' || u.role === 'Main Group') && !(u.deptAccess || []).length) u.deptAccess = u.role === 'HOD' ? [u.group].filter(g => g && g !== 'ALL') : allGroups();
    u.updatedAt = Date.now();
    addLog('SETTINGS', `${u.fullName} role: ${old} → ${roleName(u)}`);
    return true;
  }

  function userRow(u) {
    const ds = devsOf(u);
    return `<button class="tm-user" data-action="tm-user" data-id="${E(u.id)}">
      ${u.avatar ? `<img class="tm-av" src="${E(u.avatar)}" alt="" style="object-fit:cover;"/>` : `<div class="tm-av" style="background:${colorOf(u.id)}">${E(ini(u.fullName))}</div>`}
      <div class="tm-mid"><div class="tm-name">${E(u.fullName)}</div><div class="hint">@${E(u.username)} · ${E(roleName(u))} · ${userSegments(u).length ? '🧩 ' + E(userSegments(u).join(', ')) + ' · ' : ''}${E(memberGroups(u).join(', ') || u.group || '-')}</div></div>
      <div class="tm-badges">${u.disabled ? '<span class="badge badge-gray">Disabled</span>' : ''}${weakPw(u) ? '<span class="badge badge-red">1234</span>' : ''}<span class="badge badge-gray">📱 ${ds.length}</span><span style="color:var(--text-muted);">›</span></div>
    </button>`;
  }

  function multiGroupPickerHtml(selected, opts) {
    opts = opts || {};
    const seg = opts.kind === 'seg';
    const ic = seg ? '🧩' : '🏷';
    const list = [...new Set((selected || []).filter(g => g && g !== 'ALL'))];
    const uid = opts.uid || '';
    const dis = opts.disabled ? 'disabled' : '';
    const allG = [...new Set((opts.items || (seg ? allSegments() : allGroups())).concat(list))];
    const lbl = list.length ? (list.length === 1 ? ic + ' ' + list[0] : ic + ' ' + list[0] + ' +' + (list.length - 1) + ' more') : (seg ? 'Select segments… (none = all groups)' : 'Select groups…');
    return `<div data-mg-wrap data-mg-uid="${E(uid)}" data-mg-kind="${seg ? 'seg' : 'group'}">
      ${opts.name ? `<input type="hidden" name="${E(opts.name)}" value="${E(list.join(','))}" data-mg-val/>` : ''}
      <button type="button" class="select ma-dd" data-mg-toggle ${dis} style="width:100%;"><span class="ma-dd-txt">${E(lbl)}</span><span class="ma-car">▾</span></button>
      <div class="ma-panel" hidden>
        <input class="input ma-q" data-mg-q placeholder="🔍 Search ${seg ? 'segment' : 'group'}…" autocomplete="off"/>
        <div class="ma-list">${allG.map(g => `<label class="ma-opt ${list.includes(g) ? 'on' : ''}" data-mg-item="${E(g.toLowerCase())}"><input type="checkbox" data-mg-cb value="${E(g)}" ${list.includes(g) ? 'checked' : ''} ${dis}/><span class="ma-av team">${ic}</span><span class="ma-nm">${E(g)}</span>${seg ? `<span class="hint" style="font-size:10px;margin-left:auto;">${E(segGroups(g).join(', ') || 'no groups yet')}</span>` : ''}<span class="ma-ck">✓</span></label>`).join('') || `<div class="hint" style="padding:8px;">${seg ? 'No segment yet — add one in Team › Segments.' : 'No group for the selected segment(s) — add groups to the segment in Team › Segments.'}</div>`}</div>
        <div class="ma-foot"><button type="button" class="btn btn-ghost" data-mg-all>Select all</button><button type="button" class="btn btn-primary" data-mg-done>Done</button></div>
      </div>
      <div class="ma-tags" style="margin-top:5px;">${list.map(g => `<span class="ma-tag">${ic} ${E(g)}${dis ? '' : `<button type="button" data-mg-x="${E(g)}" aria-label="Remove">×</button>`}</span>`).join('')}</div>
    </div>`;
  }
  /** Saves a user's segments; groups that do not belong to the new segments are dropped (at least 1 stays). */
  function applySegmentsToUser(u, list) {
    const clean = [...new Set((list || []).filter(Boolean))];
    u.segments = clean;
    const allowed = groupsForSegments(clean);
    const keep = memberGroups(u).filter(g => allowed.includes(g));
    if (keep.length) { u.group = keep[0]; u.groups = keep.slice(1); }
    else if (clean.length) showToast('Now select a group of ' + clean.join(', ') + ' for ' + u.fullName + '.', 'info');
    u.updatedAt = Date.now();
    addLog('SETTINGS', `${u.fullName} segments: ${clean.join(', ') || '(none)'}`);
    saveData();
    return true;
  }
  function groupPickerForSegments(segs, selected, opts) {
    const allowed = groupsForSegments(segs);
    return multiGroupPickerHtml(selected, Object.assign({}, opts, { items: allowed }));
  }
  function applyMultiGroupsToUser(u, list) {
    const clean = [...new Set((list || []).filter(g => g && g !== 'ALL'))];
    if (!clean.length) { showToast('User must belong to at least 1 group.', 'error'); return false; }
    u.group = clean[0];
    u.groups = clean.slice(1);
    u.updatedAt = Date.now();
    addLog('SETTINGS', `${u.fullName} groups updated: ${clean.join(', ')}`);
    saveData();
    return true;
  }
  function mgSyncWrap(wrap, nextList) {
    const clean = [...new Set((nextList || []).filter(g => g && g !== 'ALL'))];
    const uid = wrap.dataset.mgUid;
    if (wrap.dataset.mgKind === 'seg') {
      if (uid) { const u = userById(uid); if (u && applySegmentsToUser(u, clean)) render(); return; }
      const hidS = wrap.querySelector('[data-mg-val]'); if (hidS) hidS.value = clean.join(',');
      wrap.outerHTML = multiGroupPickerHtml(clean, { kind: 'seg', name: hidS ? hidS.name : '' });
      // refresh the group picker of the same form: only groups of the chosen segments
      const form = document.getElementById('tm-create-user');
      const gw = form && form.querySelector('[data-mg-wrap][data-mg-kind="group"]');
      if (gw) {
        const allowed = groupsForSegments(clean);
        const cur = String((gw.querySelector('[data-mg-val]') || {}).value || '').split(',').filter(g => g && allowed.includes(g));
        gw.outerHTML = groupPickerForSegments(clean, cur.length ? cur : allowed.slice(0, 1), { name: 'multiGroups' });
      }
      return;
    }
    if (uid) {
      const u = userById(uid);
      if (!u || !applyMultiGroupsToUser(u, clean)) return;
      render();
      return;
    }
    const hid = wrap.querySelector('[data-mg-val]');
    if (hid) hid.value = clean.join(',');
    const txt = wrap.querySelector('.ma-dd-txt');
    if (txt) txt.textContent = clean.length ? (clean.length === 1 ? '🏷 ' + clean[0] : '🏷 ' + clean[0] + ' +' + (clean.length - 1) + ' more') : 'Select groups…';
    wrap.querySelectorAll('[data-mg-cb]').forEach(cb => { cb.checked = clean.includes(cb.value); cb.closest('.ma-opt').classList.toggle('on', cb.checked); });
    const tags = wrap.querySelector('.ma-tags');
    if (tags) tags.innerHTML = clean.map(g => `<span class="ma-tag">🏷 ${E(g)}<button type="button" data-mg-x="${E(g)}" aria-label="Remove">×</button></span>`).join('');
  }
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    const tog = t.closest('[data-mg-toggle]');
    if (tog) {
      stopEv(e); const w = tog.closest('[data-mg-wrap]'); const p = w.querySelector('.ma-panel');
      document.querySelectorAll('[data-mg-wrap] .ma-panel').forEach(x => { if (x !== p) x.hidden = true; });
      p.hidden = !p.hidden; if (!p.hidden) { const q = w.querySelector('[data-mg-q]'); if (q) { q.value = ''; w.querySelectorAll('[data-mg-item]').forEach(i => i.hidden = false); q.focus(); } }
      return;
    }
    const done = t.closest('[data-mg-done]');
    if (done) { stopEv(e); done.closest('[data-mg-wrap]').querySelector('.ma-panel').hidden = true; return; }
    const allB = t.closest('[data-mg-all]');
    if (allB) {
      stopEv(e); const w = allB.closest('[data-mg-wrap]');
      const vals = [...w.querySelectorAll('[data-mg-cb]')].map(cb => cb.value);
      mgSyncWrap(w, vals);
      return;
    }
    const rm = t.closest('[data-mg-x]');
    if (rm) {
      stopEv(e); const w = rm.closest('[data-mg-wrap]');
      const cur = [...w.querySelectorAll('[data-mg-cb]:checked')].map(cb => cb.value).filter(v => v !== rm.dataset.mgX);
      mgSyncWrap(w, cur);
      return;
    }
    if (!t.closest('[data-mg-wrap]')) document.querySelectorAll('[data-mg-wrap] .ma-panel').forEach(x => x.hidden = true);
  }, true);
  document.addEventListener('change', e => {
    const cb = e.target; if (!cb.matches || !cb.matches('input[data-mg-cb]')) return;
    stopEv(e); const w = cb.closest('[data-mg-wrap]');
    const cur = [...w.querySelectorAll('[data-mg-cb]:checked')].map(x => x.value);
    if (!cur.length && w.dataset.mgKind !== 'seg') { cb.checked = true; showToast('Select at least 1 group.', 'error'); return; }
    mgSyncWrap(w, cur);
  }, true);
  document.addEventListener('input', e => {
    const q = e.target; if (!q.matches || !q.matches('[data-mg-q]')) return;
    const v = String(q.value || '').trim().toLowerCase();
    q.closest('[data-mg-wrap]').querySelectorAll('[data-mg-item]').forEach(el => { el.hidden = !!(v && !el.dataset.mgItem.includes(v)); });
  }, true);
  function contactTab(u, edit) {
    const ro = edit ? '' : 'disabled';
    const ds = devsOf(u);
    const badge = st => `<span class="badge ${st === 'Blocked' ? 'badge-red' : st === 'Pending' ? 'badge-amber' : 'badge-emerald'}">${E(st || 'Active')}</span>`;
    return `<div class="card stack-sm">
        <div class="row-between"><div class="label" style="margin:0;">📇 Contact</div>${(edit || u.id === me().id) ? `<span class="row" style="gap:5px;"><label class="btn btn-ghost" style="padding:3px 9px;font-size:11px;cursor:pointer;">📷 ${u.avatar ? 'Change' : 'Add'} photo<input type="file" data-avatar-uid="${E(u.id)}" accept="image/*" style="display:none;"/></label>${u.avatar ? `<button type="button" class="btn btn-ghost" data-action="avatar-remove" data-id="${E(u.id)}" style="padding:3px 7px;font-size:11px;">✕</button>` : ''}</span>` : ''}</div>
        <div class="grid-2"><div><label class="label">Email</label><input class="input" type="email" data-user-field="email" data-uid="${E(u.id)}" value="${E(u.email || '')}" placeholder="name@company.com" ${ro}/></div>
        <div><label class="label">Mobile no. (WhatsApp)</label><input class="input" type="tel" data-user-field="mobile" data-uid="${E(u.id)}" value="${E(u.mobile || '')}" placeholder="10-digit mobile" ${ro}/></div></div>
        <div><label class="label">Username</label><div class="row" style="gap:6px;"><input class="input" value="@${E(u.username)}" disabled style="flex:1;"/>${edit && (u.role !== 'Developer' || isDev()) ? `<button type="button" class="btn btn-ghost" data-action="tm-rename-user" data-id="${E(u.id)}" style="padding:6px 10px;font-size:11.5px;white-space:nowrap;">✏ Rename</button>` : ''}</div></div>
        <div><label class="label">🧩 Segments (Multi-Select · ${userSegments(u).length} selected)</label>${multiGroupPickerHtml(userSegments(u), { kind: 'seg', uid: u.id, disabled: !edit })}</div>
        <div><label class="label">🏷 Groups ${userSegments(u).length ? 'of ' + E(userSegments(u).join(', ')) : ''} (Multi-Select · ${memberGroups(u).length} selected)</label>${groupPickerForSegments(userSegments(u), memberGroups(u), { uid: u.id, disabled: !edit })}
        ${memberGroups(u).some(g => !groupsForSegments(userSegments(u)).includes(g)) ? `<div class="hint" style="color:var(--amber,#F59E0B);margin-top:3px;">⚠ ${E(memberGroups(u).filter(g => !groupsForSegments(userSegments(u)).includes(g)).join(', '))} is not in the selected segment(s).</div>` : ''}</div>
        ${edit && u.id !== me().id ? `<div class="set-row"><span>Account active<div class="hint">Turn off to stop this user from signing in</div></span>${sw(!u.disabled, `data-tm-active="${E(u.id)}"`)}</div>` : ''}
      </div>
      <div class="card stack-sm">
        <div class="row-between"><div class="label" style="margin:0;">📱 Devices (${ds.length})</div><span class="hint">${E(lastSeen(u))}</span></div>
        ${ds.length ? ds.map(d => `<div class="tm-dev stack-sm">
          <div class="row-between"><b style="font-size:12.5px;">${E(d.name || d.model || 'Device')}</b>${badge(d.status)}</div>
          <div class="tm-kv"><span>Device ID</span><b class="mono">${E(d.deviceId || '')}</b><span>Model</span><b>${E(d.model || '-')} · ${E(d.platform || '')} ${E(d.os || '')}</b><span>App</span><b>v${E(d.appVersion || '-')}</b>
          <span>First seen</span><b>${d.firstSeen ? E(fmtISTShort(d.firstSeen)) : '—'}</b><span>Last seen</span><b>${d.lastSeen ? E(fmtISTShort(d.lastSeen)) : '—'}</b><span>Logins</span><b>${E(String(d.logins || 0))}</b></div>
          ${edit ? `<div class="row" style="gap:6px;flex-wrap:wrap;">${d.status !== 'Active' ? `<button data-action="dev-set" data-id="${E(d.id)}" data-val="Active" class="btn btn-primary" style="padding:4px 10px;font-size:11px;">✓ Approve</button>` : ''}${d.status !== 'Blocked' ? `<button data-action="dev-set" data-id="${E(d.id)}" data-val="Blocked" class="btn btn-ghost" style="padding:4px 10px;font-size:11px;">⛔ Block</button>` : ''}<button data-action="dev-remove" data-id="${E(d.id)}" class="btn btn-ghost" style="padding:4px 10px;font-size:11px;">🗑 Remove</button></div>` : ''}
        </div>`).join('') : '<div class="hint">No device yet. A device is added when this user signs in on a phone or computer.</div>'}
      </div>`;
  }

  function roleTab(u, edit) {
    const canSet = edit && u.id !== me().id && (u.role !== 'Developer' || isDev());
    const depts = u.role === 'HOD' || u.role === 'Main Group';
    return `<div class="card stack-sm">
        <div class="label" style="margin:0;">🎭 Role</div>
        <select class="select" data-tm-role="${E(u.id)}" ${canSet ? '' : 'disabled'}>${roleOptions(roleValueOf(u), isDev())}</select>
        <div class="tm-kv"><span>Can see</span><b>${u.role === 'Admin' || u.role === 'Developer' ? 'All tasks' : depts ? 'Own + department tasks' : 'Tasks created by or assigned to them'}</b>
        <span>Edit time limit</span><b>${E(limitLabel(limitOfUser(u)))} after the task is created${S().extendReopens !== false && limitOfUser(u) >= 0 ? ' · plus the extra days when a deadline is extended' : ''}</b></div>
        ${u.id === me().id && edit ? '<div class="hint">You cannot change your own role.</div>' : ''}
      </div>
      ${depts ? `<div class="card stack-sm"><div class="label" style="margin:0;">🏢 Department access</div>
        ${allGroups().map(g => `<div class="set-row"><span>${E(g)}</span>${sw((u.deptAccess || []).includes(g), `data-action-change="toggle-dept" data-uid="${E(u.id)}" data-group="${E(g)}" ${edit ? '' : 'disabled'}`)}</div>`).join('')}</div>` : ''}
      ${window.permPanelHtml ? `<div class="card">${window.permPanelHtml(u)}</div>` : ''}`;
  }

  function passTab(u, edit) {
    const self = u.id === me().id;
    return `<div class="card stack-sm">
        <div class="label" style="margin:0;">🔑 Password</div>
        ${weakPw(u) ? '<div class="hint" style="color:var(--red);font-weight:700;">⚠ Still uses the default password 1234. Set a new one.</div>' : '<div class="hint">✓ A personal password is set.</div>'}
        ${edit && !self ? `<form id="reset-pass-form" data-uid="${E(u.id)}" class="stack-sm">
          <div style="position:relative;"><input type="password" name="next" class="input" placeholder="New password (8+ characters, letter + number)" minlength="8" required style="padding-right:40px;"/><button type="button" data-action="tm-eye" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--text-muted);cursor:pointer;">${ICONS.eye}</button></div>
          <button type="submit" class="btn btn-primary">🔑 Set new password</button>
          <div class="hint">Tell ${E(u.fullName)} the new password privately.</div></form>` : ''}
        ${self ? `<form id="change-pass-form" class="stack-sm">
          <input type="password" name="current" class="input" placeholder="Current password" required/>
          <div class="grid-2"><input type="password" name="next" class="input" placeholder="New password (8+ characters, letter + number)" minlength="8" required/><input type="password" name="confirm" class="input" placeholder="Confirm" minlength="4" required/></div>
          <button type="submit" class="btn btn-primary">Change my password</button></form>` : ''}
      </div>
      ${edit && !self && !u.disabled && window.taskooMaster ? window.taskooMaster.card(u) : ''}
      ${edit && !self && !u.disabled ? `<div class="card row-between"><div><b>Sign in as ${E(u.fullName)}</b><div class="hint">Check what this user sees (Admin / Developer)</div></div><button data-action="switch-user" data-uid="${E(u.id)}" class="btn btn-ghost" style="font-size:11.5px;">↪ Switch</button></div>` : ''}
      ${edit && !self && u.role !== 'Developer' ? `<div class="card row-between"><div><b>Delete user</b><div class="hint">Tasks keep the name. Better: turn the account off in Contact & Device.</div></div><button data-action="tm-del-user" data-id="${E(u.id)}" class="btn btn-danger" style="font-size:11.5px;">🗑 Delete</button></div>` : ''}`;
  }

  function userDetail(u, edit) {
    const t = state.tmDetTab || 'contact';
    return `<div class="card stack-sm">
        ${edit ? '<button class="btn btn-ghost" data-action="tm-back" style="align-self:flex-start;padding:4px 10px;font-size:11.5px;">← All users</button>' : ''}
        <div class="row" style="gap:12px;">${u.avatar ? `<img class="tm-av lg" src="${E(u.avatar)}" alt="" style="object-fit:cover;"/>` : `<div class="tm-av lg" style="background:${colorOf(u.id)}">${E(ini(u.fullName))}</div>`}
        <div class="tm-mid"><div style="font-size:16px;font-weight:800;">${E(u.fullName)}</div><div class="hint">@${E(u.username)} · ${E(lastSeen(u))}</div>
        <div class="row" style="gap:4px;margin-top:4px;flex-wrap:wrap;"><span class="badge badge-blue">${E(roleName(u))}</span>${userSegments(u).map(sg => `<span class="badge badge-purple">🧩 ${E(sg)}</span>`).join('')}${(memberGroups(u).length ? memberGroups(u) : [u.group || '-']).map(g => `<span class="badge badge-gray">🏷 ${E(g)}</span>`).join('')}${u.disabled ? '<span class="badge badge-red">Disabled</span>' : ''}</div></div></div>
        <div class="tm-sub">${[['contact', '📇 Contact & Device'], ['role', '🎭 Role & Access'], ['pass', '🔑 Password']].map(([k, l]) => `<button data-action="tm-det-tab" data-val="${k}" class="${t === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      </div>
      ${t === 'role' ? roleTab(u, edit) : t === 'pass' ? passTab(u, edit) : contactTab(u, edit)}`;
  }

  function rolesTab() {
    const row = (name, base, custom) => {
      const [n, unit] = splitLimit(limitOf(name, base));
      const users = appData.users.filter(u => roleName(u) === name).length;
      const fixed = base === 'Developer';
      return `<div class="tm-role" data-role-row="${E(name)}">
        <div class="row-between"><div><b>${E(name)}</b> ${custom ? `<span class="badge badge-purple">custom · like ${E(base)}</span>` : '<span class="badge badge-gray">built-in</span>'}</div><span class="hint">👤 ${users}</span></div>
        <div class="row-between" style="gap:8px;flex-wrap:wrap;"><span class="hint">Edit time limit</span>
        ${fixed ? '<b style="color:var(--emerald);font-size:12px;">Anytime</b>' : `<div class="tm-lim"><input class="input" type="number" min="0" step="1" value="${unit === 'any' ? '' : n}" data-role-lim-n ${unit === 'any' ? 'disabled' : ''}/>
          <select class="select" data-role-lim-u><option value="min" ${unit === 'min' ? 'selected' : ''}>minutes</option><option value="hour" ${unit === 'hour' ? 'selected' : ''}>hours</option><option value="day" ${unit === 'day' ? 'selected' : ''}>days</option><option value="any" ${unit === 'any' ? 'selected' : ''}>anytime</option></select>
          ${custom ? `<button class="btn btn-ghost" data-action="tm-role-del" data-val="${E(name)}" style="padding:4px 8px;" title="Delete role">🗑</button>` : ''}</div>`}</div>
      </div>`;
    };
    return `<div class="card stack-sm">
        <div class="label" style="margin:0;">🎭 Roles & edit time limit</div>
        <div class="hint">How long after creating a task a user of this role can still edit it.</div>
        ${BASE_ROLES.map(r => row(r, r, false)).join('')}
        ${customRoles().map(r => row(r.name, r.base, true)).join('')}
      </div>
      <div class="card stack-sm">
        <div class="set-row"><span>Deadline extension re-opens the task<div class="hint">When a deadline is moved later by N days, users can edit the task again for those N days</div></span>${sw(S().extendReopens !== false, 'data-tm-setting="extendReopens"')}</div>
        <div class="set-row"><span>Assign a task to several people<div class="hint">Tick more than one person (or a team) in "Assign To"</div></span>${sw(S().multiAssign !== false, 'data-tm-setting="multiAssign"')}</div>
      </div>
      <form id="tm-role-form" class="card stack-sm">
        <div class="label" style="margin:0;">＋ Add a role</div>
        <div class="grid-2"><input name="name" class="input" placeholder="Role name, e.g. Supervisor" maxlength="24" required/>
        <select name="base" class="select">${BASE_ROLES.filter(r => r !== 'Developer').map(r => `<option value="${r}">Access like ${r}</option>`).join('')}</select></div>
        <div class="tm-lim"><span class="hint">Edit limit</span><input name="n" class="input" type="number" min="0" value="1"/><select name="u" class="select"><option value="min">minutes</option><option value="hour">hours</option><option value="day" selected>days</option><option value="any">anytime</option></select></div>
        <button type="submit" class="btn btn-primary">Add role</button>
      </form>`;
  }

  function groupsTab() {
    return `<div class="card stack-sm">
        <div class="label" style="margin:0;">🏷 Groups</div>
        <div class="hint">Users of a group show in Assign To after the group is picked. A user can be in several groups.</div>
        ${allGroups().map(g => { const n = groupUse(g); const open = state.tmGroupOpen === g; const mem = appData.users.filter(u => !u.disabled && memberGroups(u).includes(g)); return `<div style="padding:8px 0;border-bottom:1px solid var(--border-subtle);">
          <div class="row-between"><div><b>${E(g)}</b><div class="hint">${segmentsOfGroup(g).length ? '🧩 ' + E(segmentsOfGroup(g).join(', ')) + ' · ' : ''}👤 ${n.users} users · 📋 ${n.tasks} tasks</div></div>
          <div class="row" style="gap:5px;"><button class="btn ${open ? 'btn-primary' : 'btn-ghost'}" data-action="tm-group-open" data-val="${E(g)}" style="padding:4px 9px;font-size:11px;">${open ? '✓ Done' : '👤 Members'}</button>
          <button class="btn btn-ghost" data-action="tm-group-rename" data-val="${E(g)}" style="padding:4px 9px;font-size:11px;" title="Rename group safely">✏ Rename</button>
          ${n.users || n.tasks ? '' : `<button class="btn btn-ghost" data-action="tm-group-del" data-val="${E(g)}" style="padding:4px 9px;font-size:11px;">🗑</button>`}</div></div>
          ${open ? `<div class="nf-chips" style="margin-top:6px;">${appData.users.filter(u => !u.disabled).map(u => { const on = memberGroups(u).includes(g); const main = u.group === g; return `<label class="nf-chip ${on ? 'on' : ''}" title="${main ? 'Main group' : ''}"><input type="checkbox" data-tm-member="${E(g)}" data-uid="${E(u.id)}" ${on ? 'checked' : ''} ${main ? 'disabled' : ''}/>${main ? '★ ' : ''}${E(u.fullName)}</label>`; }).join('')}</div><div class="hint" style="margin-top:4px;">★ = main group (change it in the user's Contact tab).</div>`
          : `<div class="hint" style="margin-top:3px;">${mem.length ? mem.map(u => E(u.fullName)).join(', ') : 'No members yet'}</div>`}</div>`; }).join('')}
      </div>
      <form id="tm-group-form" class="card stack-sm">
        <div class="label" style="margin:0;">＋ Add a group</div>
        <div class="row" style="gap:6px;"><input name="g" class="input" placeholder="Group name, e.g. WEAVING" maxlength="24" required/><button type="submit" class="btn btn-primary">Add</button></div>
        <div class="hint">New groups appear in the task form, user settings and reports.</div>
      </form>`;
  }

  function segmentsTab() {
    const segs = allSegments();
    return `<div class="card stack-sm">
        <div class="label" style="margin:0;">🧩 Segments</div>
        <div class="hint">Segment → Groups. One segment can have many groups. In a user's settings the segment is picked first, then only its groups are offered.</div>
        ${segs.map(sg => { const n = segUse(sg); const gs = segGroups(sg); const open = state.tmSegOpen === sg; const usersOpen = state.tmSegUsers === sg; const mem = appData.users.filter(u => !u.disabled && userSegments(u).includes(sg)); return `<div style="padding:8px 0;border-bottom:1px solid var(--border-subtle);">
          <div class="row-between" style="gap:6px;flex-wrap:wrap;"><div><b>🧩 ${E(sg)}</b><div class="hint">🏷 ${n.groups} groups · 👤 ${n.users} users · 📋 ${n.tasks} tasks</div></div>
          <div class="row" style="gap:5px;flex-wrap:wrap;"><button class="btn ${open ? 'btn-primary' : 'btn-ghost'}" data-action="tm-seg-open" data-val="${E(sg)}" style="padding:4px 9px;font-size:11px;">${open ? '✓ Done' : '🏷 Groups'}</button>
          <button class="btn ${usersOpen ? 'btn-primary' : 'btn-ghost'}" data-action="tm-seg-users" data-val="${E(sg)}" style="padding:4px 9px;font-size:11px;">${usersOpen ? '✓ Done' : '👤 Users'}</button>
          <button class="btn btn-ghost" data-action="tm-seg-rename" data-val="${E(sg)}" style="padding:4px 9px;font-size:11px;">✏ Rename</button>
          ${n.users || n.tasks ? '' : `<button class="btn btn-ghost" data-action="tm-seg-del" data-val="${E(sg)}" style="padding:4px 9px;font-size:11px;" title="Delete segment">🗑</button>`}</div></div>
          ${open ? `<div class="nf-chips" style="margin-top:6px;">${allGroups().map(g => `<label class="nf-chip ${gs.includes(g) ? 'on' : ''}"><input type="checkbox" data-tm-seg-group="${E(sg)}" value="${E(g)}" ${gs.includes(g) ? 'checked' : ''}/>🏷 ${E(g)}</label>`).join('') || '<span class="hint">No groups yet — add them in the Groups tab.</span>'}</div><div class="hint" style="margin-top:4px;">Tick the groups that belong to ${E(sg)}. A group can be in more than one segment.</div>`
          : `<div class="row" style="gap:4px;flex-wrap:wrap;margin-top:4px;">${gs.map(g => `<span class="badge badge-gray">🏷 ${E(g)}</span>`).join('') || '<span class="hint">No groups yet — tap 🏷 Groups.</span>'}</div>`}
          ${usersOpen ? `<div class="nf-chips" style="margin-top:6px;">${appData.users.filter(u => !u.disabled).map(u => `<label class="nf-chip ${userSegments(u).includes(sg) ? 'on' : ''}"><input type="checkbox" data-tm-seg-user="${E(sg)}" data-uid="${E(u.id)}" ${userSegments(u).includes(sg) ? 'checked' : ''}/>${E(u.fullName)}</label>`).join('')}</div>`
          : (mem.length ? `<div class="hint" style="margin-top:3px;">👤 ${mem.map(u => E(u.fullName)).join(', ')}</div>` : '')}
        </div>`; }).join('') || '<div class="hint">No segment yet.</div>'}
      </div>
      <form id="tm-seg-form" class="card stack-sm">
        <div class="label" style="margin:0;">＋ Add a segment</div>
        <div class="row" style="gap:6px;"><input name="s" class="input" placeholder="Segment name, e.g. DYED" maxlength="24" required/><button type="submit" class="btn btn-primary">Add</button></div>
        <div class="hint">New segments also appear in the task form (Segment) and MoM.</div>
      </form>`;
  }

  window.renderPageUsers = function () {
    const u0 = me();
    if (!admin()) return `<div class="stack">${userDetail(u0, false)}</div>`;
    const tab = state.tmTab || 'users';
    const sel = state.tmUser && userById(state.tmUser);
    const weak = appData.users.filter(x => !x.disabled && weakPw(x));
    const active = appData.users.filter(x => !x.disabled);
    let body;
    if (tab === 'roles') body = rolesTab();
    else if (tab === 'segments') body = segmentsTab();
    else if (tab === 'groups') body = groupsTab();
    else if (sel) body = userDetail(sel, true);
    else {
      const q = String(state.tmSearch || '').toLowerCase();
      const list = appData.users.filter(x => !q || (x.fullName + ' ' + x.username + ' ' + roleName(x) + ' ' + memberGroups(x).join(' ') + ' ' + userSegments(x).join(' ')).toLowerCase().indexOf(q) >= 0);
      body = `<div class="card stack-sm">
        <input id="tm-search" class="input" placeholder="🔍 Search name, role, group" value="${E(state.tmSearch || '')}"/>
        <div>${list.map(userRow).join('') || '<div class="hint">No user found.</div>'}</div></div>`;
    }
    return `<div class="stack">
      <div class="card row-between"><div><b style="font-size:15px;">👥 Team</b><div class="hint">${active.length} active users · ${customRoles().length + BASE_ROLES.length} roles · ${allSegments().length} segments · ${allGroups().length} groups</div></div>
        <button data-action="open-create-user" class="btn btn-primary" style="padding:6px 11px;font-size:11.5px;">＋ User</button></div>
      ${weak.length && !sel ? `<div class="card" style="border-color:var(--red);background:rgba(239,68,68,.08);"><b style="color:var(--red);">⚠ ${weak.length} user${weak.length > 1 ? 's' : ''} still use the default password 1234</b><div class="hint">${weak.map(x => E(x.fullName)).join(', ')} · open the user › 🔑 Password.</div></div>` : ''}
      <div class="tm-tabs">${[['users', `👥 Users (${appData.users.length})`], ['roles', `🎭 Roles (${customRoles().length + BASE_ROLES.length})`], ['segments', `🧩 Segments (${allSegments().length})`], ['groups', `🏷 Groups (${allGroups().length})`]].map(([k, l]) => `<button data-action="tm-tab" data-val="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${body}
    </div>`;
  };

  // create user: roles incl. custom, groups from settings
  window.openCreateUserModal = function () {
    if (!admin()) return showToast('Only Admin & Developer can create users.', 'error');
    const perm = (k, l, on) => `<label class="perm-item"><span>${l}</span><label class="sw"><input type="checkbox" name="p${k}" ${on ? 'checked' : ''}/><span></span></label></label>`;
    openModal('Create user', `<form id="tm-create-user" class="stack-sm">
      <div><label class="label">Full name *</label><input name="fullName" class="input" required placeholder="e.g. Suresh Patel" maxlength="40"/></div>
      <div class="grid-2"><div><label class="label">Username *</label><input name="username" class="input" required placeholder="suresh" maxlength="24"/></div>
      <div><label class="label">Password *</label><input name="password" type="password" class="input" required minlength="8" placeholder="8+ characters, letter + number"/></div></div>
      <div class="grid-2"><div><label class="label">Mobile no.</label><input name="mobile" type="tel" class="input" placeholder="10-digit mobile"/></div>
      <div><label class="label">Email</label><input name="email" type="email" class="input" placeholder="optional"/></div></div>
      <div><label class="label">Role</label><select name="role" class="select">${roleOptions('User', isDev())}</select></div>
      <div><label class="label">🧩 Segments (Multi-Select)</label>${multiGroupPickerHtml([], { kind: 'seg', name: 'multiSegments' })}</div>
      <div><label class="label">🏷 Groups (Multi-Select) * <span class="hint">— pick segment first to see its groups</span></label>${multiGroupPickerHtml([allGroups()[0]].filter(Boolean), { name: 'multiGroups' })}</div>
      <div class="perm-grid">${perm('ADD', 'Add task', true)}${perm('EDIT', 'Edit task', true)}${perm('PRINT', 'Print', true)}${perm('DELETE', 'Delete task', false)}${perm('REPORT_VIEW', 'View reports', true)}${perm('REPORT_EXPORT', 'Export reports', false)}</div>
      <div class="hint">More permissions later in the user › 🎭 Role & Access.</div>
      <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Create user</button></div>
    </form>`);
  };

  /* events */
  document.addEventListener('input', e => {
    if (e.target.id === 'tm-search') {
      state.tmSearch = e.target.value;
      const pos = e.target.selectionStart; render();
      const n = document.getElementById('tm-search'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} }
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action]'); if (!b) return;
    const a = b.dataset.action, id = b.dataset.id, val = b.dataset.val;
    switch (a) {
      case 'tm-tab': stopEv(e); state.tmTab = val; state.tmUser = null; render(); return;
      case 'tm-user': stopEv(e); state.tmUser = id; state.tmDetTab = 'contact'; render(); document.querySelector('.screen-scroll') && (document.querySelector('.screen-scroll').scrollTop = 0); return;
      case 'tm-back': stopEv(e); state.tmUser = null; render(); return;
      case 'tm-member-all': {
        stopEv(e); if (!admin()) return;
        const u = userById(id); if (!u) return;
        u.groups = allGroups().filter(g => g !== u.group); u.updatedAt = Date.now();
        addLog('SETTINGS', `${u.fullName} added to all groups (${u.groups.length + 1})`); saveData(); showToast('Added to all groups ✓', 'success'); render(); return;
      }
      case 'tm-member-clear': {
        stopEv(e); if (!admin()) return;
        const u = userById(id); if (!u) return;
        u.groups = []; u.updatedAt = Date.now();
        addLog('SETTINGS', `${u.fullName} extra groups cleared`); saveData(); showToast('Kept primary group only ✓', 'info'); render(); return;
      }
      case 'tm-det-tab': stopEv(e); state.tmDetTab = val; render(); return;
      case 'tm-eye': { stopEv(e); const i = b.parentElement.querySelector('input'); if (i) i.type = i.type === 'password' ? 'text' : 'password'; return; }
      case 'tm-role-del': {
        stopEv(e); if (!admin()) return;
        if (appData.users.some(u => roleName(u) === val)) return showToast('Move the users of this role to another role first.', 'error');
        openConfirm('Delete role?', `Role "${val}" will be removed.`, 'Delete', () => {
          S().roles = S().roles.filter(r => r.name !== val); const L = Object.assign({}, S().roleEditLimits); delete L[val]; S().roleEditLimits = L;
          Object.values(S().menu || {}).forEach(c => { if (c && Array.isArray(c.roles)) c.roles = c.roles.filter(r => r !== val); });
          if (P && P.menuRoles) { const i = P.menuRoles.indexOf(val); if (i >= 0) P.menuRoles.splice(i, 1); }
          addLog('SETTINGS', `Role deleted: ${val}`); saveData(); render();
        });
        return;
      }
      case 'tm-group-open': stopEv(e); state.tmGroupOpen = state.tmGroupOpen === val ? null : val; render(); return;
      case 'tm-rename-user': {
        stopEv(e); if (!admin()) return;
        const u = userById(id); if (!u || (u.role === 'Developer' && !isDev())) return;
        openModal('✏ Rename username · ' + u.fullName, `<form id="tm-rename-user-form" data-uid="${E(u.id)}" class="stack-sm">
          <div class="hint">Current username: <b>@${E(u.username)}</b>. The user signs in with the new username and the <b>same password</b>. Tasks, chats and history are not affected.</div>
          <input name="username" class="input" required maxlength="24" value="${E(u.username)}" autocomplete="off" pattern="[A-Za-z0-9._\-]{3,24}" title="3–24 letters, numbers, . _ -"/>
          <div class="hint">3–24 characters: letters, numbers, dot, underscore or dash. Saved in small letters.</div>
          <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">✓ Rename</button></div>
        </form>`);
        return;
      }
      case 'tm-seg-open': stopEv(e); state.tmSegOpen = state.tmSegOpen === val ? null : val; render(); return;
      case 'tm-seg-users': stopEv(e); state.tmSegUsers = state.tmSegUsers === val ? null : val; render(); return;
      case 'tm-seg-del': {
        stopEv(e); if (!admin()) return;
        const n = segUse(val); if (n.users || n.tasks) return showToast('This segment is in use.', 'error');
        const f = segField(); if (f) f.options = splitOpts(f.options).filter(x => x !== val).join(',');
        const m = Object.assign({}, segMap()); delete m[val]; S().segments = m;
        addLog('SETTINGS', `Segment removed: ${val}`); saveData(); render(); return;
      }
      case 'tm-seg-rename': {
        stopEv(e); if (!admin()) return;
        const n = segUse(val);
        openModal('✏ Rename Segment · ' + val, `<form id="tm-seg-rename-form" data-old="${E(val)}" class="stack-sm">
          <div class="hint">${n.users} user(s), ${n.tasks} task(s) and ${n.groups} group link(s) will be updated.</div>
          <input name="newName" class="input" required maxlength="24" value="${E(val)}" autocomplete="off"/>
          <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">✓ Rename</button></div>
        </form>`);
        return;
      }
      case 'tm-group-rename': {
        stopEv(e); if (!admin()) return;
        const oldG = String(val || '').trim();
        if (!oldG) return;
        const oldTeam = teamName(oldG);
        const uCnt = appData.users.filter(u => u.group === oldG || (u.groups || []).includes(oldG) || (u.deptAccess || []).includes(oldG)).length;
        const tCnt = appData.tasks.filter(t => t.GROUP === oldG || assigneesOf(t).includes(oldTeam)).length;
        const rCnt = (appData.recurrences || []).filter(r => r.template && (r.template.GROUP === oldG || String(r.template.ASSIGN_TO || '').includes(oldTeam))).length;
        const aCnt = (appData.attachments || []).filter(a => a.group === oldG).length;
        const lCnt = (appData.logs || []).filter(l => l.group === oldG).length;
        openModal('✏ Rename Group · ' + oldG, `<form id="tm-group-rename-form" data-old="${E(oldG)}" class="stack-sm">
          <div class="card stack-sm" style="background:var(--bg-input);padding:10px 12px;">
            <div style="font-size:12px;font-weight:800;">🔍 Pre-Check Impact Summary (Zero Data Loss)</div>
            <div class="tm-kv" style="font-size:11.5px;">
              <span>Current Group</span><b>🏷 ${E(oldG)}</b>
              <span>Affected Users</span><b>👤 ${uCnt} user(s)</b>
              <span>Affected Tasks</span><b>📋 ${tCnt} task(s)</b>
              <span>Recurring Rules</span><b>🔁 ${rCnt} rule(s)</b>
              <span>Files &amp; Logs</span><b>📎 ${aCnt} file(s) · 📜 ${lCnt} log(s)</b>
            </div>
            <div class="hint" style="font-size:11px;">Rename karne par in sabhi records me group name automatically update ho jayega — koi data delete ya duplicate nahi hoga.</div>
          </div>
          <div>
            <label class="label">New Group Name *</label>
            <input name="newName" class="input" required maxlength="24" value="${E(oldG)}" placeholder="e.g. WEAVING" autocomplete="off"/>
            <div class="hint" style="margin-top:3px;">Existing group names: ${allGroups().map(E).join(', ')}</div>
          </div>
          <label class="row" style="gap:7px;font-size:11.5px;cursor:pointer;">
            <input type="checkbox" name="confirm" required/>
            <span>I verified the impact above and want to rename <b>${E(oldG)}</b> everywhere.</span>
          </label>
          <div class="row" style="justify-content:flex-end;gap:6px;">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">✓ Confirm Rename</button>
          </div>
        </form>`);
        return;
      }
      case 'tm-group-del': {
        stopEv(e); if (!admin()) return;
        const n = groupUse(val); if (n.users || n.tasks) return showToast('This group is in use.', 'error');
        const f = groupField(); if (f) f.options = String(f.options || '').split(',').map(s => s.trim()).filter(g => g && g !== val).join(',');
        { const m = Object.assign({}, segMap()); Object.keys(m).forEach(k => { m[k] = (m[k] || []).filter(x => x !== val); }); S().segments = m; }
        addLog('SETTINGS', `Group removed: ${val}`); saveData(); render(); return;
      }
      case 'tm-del-user': {
        stopEv(e); if (!admin()) return;
        const u = userById(id); if (!u || u.id === me().id || u.role === 'Developer') return;
        openConfirm('Delete user?', `${u.fullName} (@${u.username}) will be deleted. Their tasks stay.`, 'Delete', () => {
          appData.users = appData.users.filter(x => x.id !== u.id);
          addLog('SETTINGS', `User deleted: ${u.fullName}`); state.tmUser = null; saveData(); render();
        });
        return;
      }
      case 'wa-send': stopEv(e); openWa(id); return;
      case 'wa-files-task': stopEv(e); openWa(id); { const t = appData.tasks.find(x => x.TASK_ID === id); if (t) { const tpl = S().waTemplates.find(x => x.id === 'WT-files'); if (tpl) { state.waTpl = tpl.id; const box = document.querySelector('[data-wa-modal]'); if (box) box.outerHTML = waModalHtml(t); } } } return;
      case 'wa-file': {
        stopEv(e); const at = appData.attachments.find(x => x.id === id); if (!at) return;
        openWa(at.taskId); const t = appData.tasks.find(x => x.TASK_ID === at.taskId); if (!t) return;
        const tpl = S().waTemplates.find(x => x.id === 'WT-files'); if (tpl) state.waTpl = tpl.id;
        state.waFiles = { task: t.TASK_ID, ids: [at.id] }; const box = document.querySelector('[data-wa-modal]'); if (box) box.outerHTML = waModalHtml(t);
        return;
      }
      case 'att-edit': {
        stopEv(e); const at = appData.attachments.find(x => x.id === id); if (!at || !canEditFile(at)) return;
        openModal('✏ Edit file', `<form id="att-edit-form" data-id="${E(at.id)}" class="stack-sm">
          <div><label class="label">Name</label><input name="label" class="input" value="${E(nameOf(at))}" maxlength="120" required/></div>
          <div><label class="label">Note</label><input name="note" class="input" value="${E(at.note || '')}" maxlength="200" placeholder="e.g. Final shade card"/></div>
          ${!at.driveFileId && !at.pendingUpload ? `<div><label class="label">Link</label><input name="url" class="input" type="url" value="${E(at.url || '')}" placeholder="https://…"/></div>` : `<div class="hint">Drive file: ${E(at.title)} (the Drive copy keeps this name)</div>`}
          <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div></form>`);
        return;
      }
      case 'att-del': {
        stopEv(e); const at = appData.attachments.find(x => x.id === id); if (!at || !canEditFile(at)) return;
        openConfirm('Delete file?', `${nameOf(at)} will be removed from the task${at.driveFileId ? ' and moved to the Google Drive bin (it can be restored from Drive for 30 days)' : ''}.`, 'Delete', () => {
          appData.attachments = appData.attachments.filter(x => x.id !== at.id);
          if (window.cancelUploadOf) window.cancelUploadOf(at.id);
          const t = appData.tasks.find(x => x.TASK_ID === at.taskId);
          if (t) addTaskHistory(t, 'DELETED', `File deleted: ${nameOf(at)}`, {});
          addLog('DELETED', `File deleted: ${nameOf(at)}${t ? ' (' + t.TASK_ + ')' : ''}`);
          saveData(); render(); showToast('File deleted', 'success');
          const did = driveIdOf(at);
          if (did && isSyncConfigured()) window.callScript({ action: 'trash', id: did }).then(r => { if (!r || !r.ok) showToast('Removed from task. Drive copy kept' + (r && r.error ? ': ' + r.error : ' (update Code.gs)'), 'info'); }).catch(() => showToast('Removed from task. Drive copy kept (update Code.gs).', 'info'));
        });
        return;
      }
      case 'add-link-open': {
        stopEv(e); const i = b.dataset.idx; const l = i !== undefined ? (state.addLinks || [])[Number(i)] : null;
        openModal(l ? '✏ Edit link' : '＋ Add link', `<form id="add-link-form" data-idx="${i !== undefined ? E(i) : ''}" class="stack-sm">
          <div><label class="label">Name</label><input name="label" class="input" value="${E(l ? l.label : '')}" placeholder="e.g. Shade card photo" maxlength="120" required/></div>
          <div><label class="label">Link</label><input name="url" class="input" type="url" value="${E(l ? l.url : '')}" placeholder="https://drive.google.com/…" required/></div>
          <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">${l ? 'Save' : 'Add'}</button></div></form>`);
        return;
      }
      case 'add-link-del': stopEv(e); (state.addLinks || []).splice(Number(b.dataset.idx), 1); render(); return;
      case 'add-file-edit': {
        stopEv(e); const f = state.addFiles && state.addFiles[Number(b.dataset.idx)]; if (!f) return;
        openModal('✏ Edit file', `<form id="add-file-edit-form" data-idx="${E(b.dataset.idx)}" class="stack-sm">
          <div><label class="label">Name</label><input name="label" class="input" value="${E(f._label || f.name)}" maxlength="120" required/></div>
          <div><label class="label">Note</label><input name="note" class="input" value="${E(f._note || '')}" maxlength="200"/></div>
          <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div></form>`);
        return;
      }
      case 'wa-tpl': {
        stopEv(e); state.waTpl = val;
        const box = document.querySelector('[data-wa-modal]'); const t = box && appData.tasks.find(x => x.TASK_ID === box.dataset.waModal);
        if (t) box.outerHTML = waModalHtml(t); // a new template replaces the text
        return;
      }
      case 'wa-files-all': {
        stopEv(e); const box = document.querySelector('[data-wa-modal]'); const t = box && appData.tasks.find(x => x.TASK_ID === box.dataset.waModal); if (!t) return;
        const all = filesOf(t).map(a => a.id); state.waFiles = { task: t.TASK_ID, ids: chosenFiles(t).length === all.length ? [] : all }; rebuildWa(t); return;
      }
      case 'wa-pick-to': {
        stopEv(e); const box = document.querySelector('[data-wa-modal]'); const t = box && appData.tasks.find(x => x.TASK_ID === box.dataset.waModal); if (!t) return;
        ensureWaFlow(t).toNum = val || ''; rebuildWa(t); return;
      }
      case 'wa-flow-reset': {
        stopEv(e); const box = document.querySelector('[data-wa-modal]'); const t = box && appData.tasks.find(x => x.TASK_ID === box.dataset.waModal); if (!t) return;
        ensureWaFlow(t).done = []; rebuildWa(t); return;
      }
      case 'wa-step-next':
      case 'wa-step-jump': {
        stopEv(e); const box = document.querySelector('[data-wa-modal]'); const t = box && appData.tasks.find(x => x.TASK_ID === box.dataset.waModal); if (!t) return;
        const flow = ensureWaFlow(t);
        const steps = buildWaSteps(t);
        const st = b.dataset.action === 'wa-step-jump' ? steps.find(x => x.key === val) : steps.find(x => !flow.done.includes(x.key));
        if (!st) return;
        const num = flow.toNum || waNumber((document.getElementById('wa-other') || {}).value);
        const finish = () => {
          if (!flow.done.includes(st.key)) flow.done.push(st.key);
          rebuildWa(t);
        };
        if (st.kind === 'text') {
          const ta = document.getElementById('wa-text'); const txt = ta ? ta.value : '';
          if (!txt.trim()) return showToast('Task details text is empty.', 'error');
          copyTextSafe(txt);
          if (window.AndroidBridge && AndroidBridge.shareFiles) {
            const r = String(AndroidBridge.shareFiles(JSON.stringify(num ? { text: txt, files: [], num } : { text: txt, files: [] })) || '');
            if (/^ERROR/.test(r)) window.location.href = waUrl(num, txt);
          } else { window.open(waUrl(num, txt), '_blank', 'noopener'); }
          finish();
        } else {
          sendWithFiles(t, st.items, b, num).then(ok => { if (ok !== false) finish(); }).catch(er => showToast(er.message, 'error'));
        }
        return;
      }
      case 'wa-copy': { stopEv(e); const ta = document.getElementById('wa-text'); copyTextSafe(ta ? ta.value : ''); showToast('Message copied', 'success'); return; }
      case 'wa-copy-link': { stopEv(e); const ta = document.getElementById('wa-text'); try { navigator.clipboard.writeText(waUrl('', ta ? ta.value : '')); } catch (er) {} showToast('WhatsApp link copied', 'success'); return; }
      case 'wa-manage': stopEv(e); closeModal(); state.screen = 'app-settings'; state.settingsTab = 'wa'; render(); return;
      case 'wa-tpl-add': stopEv(e); if (!admin()) return; S().waTemplates = S().waTemplates.concat({ id: 'WT-' + Date.now().toString(36), name: 'New template', text: '{task_id} · {task}\nDue: {due}\n— {me}' }); saveData(); render(); return;
      case 'wa-tpl-del': stopEv(e); if (!admin()) return; S().waTemplates = S().waTemplates.filter(x => x.id !== id); saveData(); render(); return;
      case 'wa-tpl-reset': stopEv(e); if (!admin()) return; openConfirm('Restore default templates?', 'Your own templates will be replaced.', 'Restore', () => { S().waTemplates = DEFAULT_TEMPLATES.map(t => Object.assign({}, t)); saveData(); render(); }); return;
    }
  }, true);

  document.addEventListener('change', e => {
    const el = e.target; if (!el.dataset) return;
    if (el.dataset.tmRole) {
      const u = userById(el.dataset.tmRole); if (!u || !admin() || u.id === me().id) return;
      if (el.value === 'Developer' && !isDev()) { showToast('Only a Developer can make a Developer.', 'error'); render(); return; }
      if (applyRoleValue(u, el.value)) { saveData(); showToast(`${u.fullName} is now ${roleName(u)}`, 'success'); render(); }
      return;
    }
    if (el.dataset.tmGroup) {
      const u = userById(el.dataset.tmGroup); if (!u || !admin()) return;
      addLog('SETTINGS', `${u.fullName} group: ${u.group} → ${el.value}`); u.group = el.value; u.groups = (u.groups || []).filter(g => g !== el.value); u.updatedAt = Date.now(); saveData(); showToast('Group saved', 'success'); render(); return;
    }
    if (el.dataset.tmSegGroup) {
      if (!admin()) { el.checked = !el.checked; return; }
      const sg = el.dataset.tmSegGroup; const cur = segGroups(sg);
      setSegGroups(sg, el.checked ? cur.concat(el.value) : cur.filter(g => g !== el.value));
      addLog('SETTINGS', `Segment ${sg} ${el.checked ? '+' : '−'} group ${el.value}`); saveData(); render(); return;
    }
    if (el.dataset.tmSegUser) {
      const u = userById(el.dataset.uid); if (!u || !admin()) return;
      const sg = el.dataset.tmSegUser; const cur = userSegments(u);
      applySegmentsToUser(u, el.checked ? cur.concat(sg) : cur.filter(x => x !== sg)); render(); return;
    }
    if (el.dataset.tmMember) {
      const u = userById(el.dataset.uid); if (!u || !admin()) return;
      if (setMember(u, el.dataset.tmMember, el.checked)) saveData();
      render(); return;
    }
    if (el.dataset.tmActive) {
      const u = userById(el.dataset.tmActive); if (!u || !admin() || u.id === me().id) return;
      u.disabled = !el.checked; u.updatedAt = Date.now(); addLog('SETTINGS', `${u.fullName} ${u.disabled ? 'disabled' : 'enabled'}`); saveData(); render(); return;
    }
    if (el.dataset.tmSetting) {
      if (!admin()) { el.checked = !el.checked; return; }
      S()[el.dataset.tmSetting] = el.checked; addLog('SETTINGS', `${el.dataset.tmSetting} = ${el.checked}`); saveData(); render(); return;
    }
    if (el.matches('[data-role-lim-n],[data-role-lim-u]')) {
      if (!admin()) return;
      const row = el.closest('[data-role-row]'); const name = row.dataset.roleRow;
      const unit = row.querySelector('[data-role-lim-u]').value; const n = Math.max(0, Math.floor(Number(row.querySelector('[data-role-lim-n]').value) || 0));
      const L = Object.assign({}, S().roleEditLimits); L[name] = unit === 'any' ? -1 : n * UNIT[unit]; S().roleEditLimits = L;
      addLog('SETTINGS', `Edit time limit for ${name}: ${limitLabel(L[name])}`); saveData(); showToast(`${name}: edit ${limitLabel(L[name])}`, 'success'); render();
    }
  }, true);

  window.addEventListener('submit', e => {
    const f = e.target; if (!f.id) return;
    if (f.id === 'tm-role-form') {
      stopEv(e); if (!admin()) return;
      const fd = new FormData(f); const name = String(fd.get('name') || '').trim().replace(/\s+/g, ' ');
      const base = String(fd.get('base') || 'User'); const unit = String(fd.get('u')); const n = Math.max(0, Math.floor(Number(fd.get('n')) || 0));
      if (!name) return;
      if (BASE_ROLES.concat(customRoles().map(r => r.name)).some(r => r.toLowerCase() === name.toLowerCase())) return showToast('This role already exists.', 'error');
      S().roles = customRoles().concat({ name, base });
      const L = Object.assign({}, S().roleEditLimits); L[name] = unit === 'any' ? -1 : n * UNIT[unit]; S().roleEditLimits = L;
      addRoleToMenu(name, base);
      addLog('SETTINGS', `Role added: ${name} (like ${base}, edit ${limitLabel(L[name])})`); saveData(); showToast(`Role ${name} added`, 'success'); render(); return;
    }
    if (f.id === 'tm-group-form') { stopEv(e); if (!admin()) return; addGroup(new FormData(f).get('g')); return; }
    if (f.id === 'tm-rename-user-form') {
      stopEv(e); if (!admin()) return;
      const u = userById(f.dataset.uid); if (!u || (u.role === 'Developer' && !isDev())) return;
      const nu = String(new FormData(f).get('username') || '').trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,24}$/.test(nu)) return showToast('Username: 3–24 letters, numbers, . _ - only.', 'error');
      if (nu === u.username.toLowerCase()) return closeModal();
      if (appData.users.some(x => x.id !== u.id && String(x.username).toLowerCase() === nu)) return showToast('Username @' + nu + ' is already taken.', 'error');
      const old = u.username;
      if (!u.pwName) u.pwName = old; // password hash keeps working
      u.username = nu; u.updatedAt = Date.now();
      (appData.devices || []).forEach(d => { if (d.userId === u.id || d.username === old) { d.username = nu; d.updatedAt = Date.now(); } });
      addLog('SETTINGS', `Username renamed: @${old} → @${nu} (${u.fullName})`);
      saveData(); closeModal(); showToast(`@${old} → @${nu} ✓ — password unchanged`, 'success'); render(); return;
    }
    if (f.id === 'tm-seg-form') { stopEv(e); if (!admin()) return; addSegment(new FormData(f).get('s')); return; }
    if (f.id === 'tm-seg-rename-form') {
      stopEv(e); if (!admin()) return;
      const oldS = String(f.dataset.old || ''); const newS = normName(new FormData(f).get('newName'));
      if (!newS || newS === oldS) return closeModal();
      if (allSegments().some(x => x.toUpperCase() === newS.toUpperCase())) return showToast('Segment "' + newS + '" already exists.', 'error');
      const sf = segField(); if (sf) sf.options = splitOpts(sf.options).map(x => x === oldS ? newS : x).join(',');
      const m = Object.assign({}, segMap()); m[newS] = m[oldS] || []; delete m[oldS]; S().segments = m;
      const now = Date.now();
      appData.users.forEach(u => { if (userSegments(u).includes(oldS)) { u.segments = [...new Set(u.segments.map(x => x === oldS ? newS : x))]; u.updatedAt = now; } });
      (appData.tasks || []).concat(appData.trash || []).forEach(t => { if (t.SEGMENT === oldS) { t.SEGMENT = newS; t.updatedAt = now; } });
      (appData.recurrences || []).forEach(r => { if (r.template && r.template.SEGMENT === oldS) r.template.SEGMENT = newS; });
      (appData.mom || []).forEach(x => { if (x.segment === oldS) { x.segment = newS; x.updatedAt = now; } });
      if (state.tmSegOpen === oldS) state.tmSegOpen = newS;
      addLog('SETTINGS', `Segment renamed: ${oldS} → ${newS}`); saveData(); closeModal(); showToast(`Segment renamed: ${oldS} → ${newS} ✓`, 'success'); render(); return;
    }
    if (f.id === 'tm-group-rename-form') {
      stopEv(e); if (!admin()) return;
      const oldG = String(f.dataset.old || '').trim();
      const newG = String(new FormData(f).get('newName') || '').trim().toUpperCase().replace(/,/g, ' ').replace(/\s+/g, ' ');
      if (!oldG || !newG) return showToast('Enter a valid group name.', 'error');
      if (newG.toUpperCase() === oldG.toUpperCase()) return showToast('New name is the same as the current name.', 'error');
      if (allGroups().some(g => g.toUpperCase() === newG.toUpperCase())) return showToast('Group "' + newG + '" already exists! Choose a unique name to avoid confusion.', 'error');
      const oldTeam = teamName(oldG), newTeam = teamName(newG);
      const swapAssignTeam = s => String(s || '').split(',').map(x => { const t = x.trim(); return t === oldTeam ? newTeam : t; }).filter(Boolean).join(', ');
      // 1. Update GROUP field options across all forms
      (appData.forms || []).forEach(frm => (frm.fields || []).forEach(fld => {
        if (fld.key === 'GROUP' && fld.options) {
          fld.options = String(fld.options).split(',').map(s => { const x = s.trim(); return x === oldG ? newG : x; }).filter(Boolean).join(',');
        }
      }));
      // 2. Update Users (primary group, extra multi-groups, deptAccess)
      const now = Date.now();
      appData.users.forEach(u => {
        let ch = false;
        if (u.group === oldG) { u.group = newG; ch = true; }
        if (Array.isArray(u.groups) && u.groups.includes(oldG)) { u.groups = [...new Set(u.groups.map(x => x === oldG ? newG : x))].filter(x => x !== u.group); ch = true; }
        if (Array.isArray(u.deptAccess) && u.deptAccess.includes(oldG)) { u.deptAccess = [...new Set(u.deptAccess.map(x => x === oldG ? newG : x))]; ch = true; }
        if (ch) u.updatedAt = now;
      });
      // 3. Update Tasks & Trash
      (appData.tasks || []).concat(appData.trash || []).forEach(t => {
        let ch = false;
        if (t.GROUP === oldG) { t.GROUP = newG; ch = true; }
        if (t.ASSIGN_TO && assigneesOf(t).includes(oldTeam)) { t.ASSIGN_TO = swapAssignTeam(t.ASSIGN_TO); ch = true; }
        if (ch) t.updatedAt = now;
      });
      // 4. Update Recurring rules, Attachments, Logs
      (appData.recurrences || []).forEach(r => {
        if (r.template) {
          if (r.template.GROUP === oldG) r.template.GROUP = newG;
          if (r.template.ASSIGN_TO && String(r.template.ASSIGN_TO).includes(oldTeam)) r.template.ASSIGN_TO = swapAssignTeam(r.template.ASSIGN_TO);
        }
      });
      (appData.attachments || []).forEach(a => { if (a.group === oldG) a.group = newG; });
      { const m = Object.assign({}, segMap()); Object.keys(m).forEach(k => { m[k] = [...new Set((m[k] || []).map(x => x === oldG ? newG : x))]; }); S().segments = m; }
      (appData.logs || []).forEach(l => { if (l.group === oldG) l.group = newG; });
      if (state.tmGroupOpen === oldG) state.tmGroupOpen = newG;
      if (state.filters && state.filters.taskGroup === oldG) state.filters.taskGroup = newG;
      addLog('SETTINGS', `Group renamed: ${oldG} → ${newG}`);
      saveData();
      closeModal();
      showToast(`Group renamed: ${oldG} → ${newG} ✓`, 'success');
      if (window.isSyncConfigured && window.isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow(), 300);
      render();
      return;
    }
    if (f.id === 'tm-create-user') {
      stopEv(e); if (!admin()) return;
      const fd = new FormData(f);
      const username = String(fd.get('username') || '').trim().toLowerCase().replace(/\s+/g, '');
      const pw = String(fd.get('password') || '');
      if (!username || appData.users.some(u => u.username.toLowerCase() === username)) return showToast('Username is empty or already exists.', 'error');
      if (isWeakPassword(pw)) return showToast('Choose a stronger password: ' + (window.TASKOO_PW_RULE || 'at least 8 characters, with a letter and a number') + '.', 'error');
      const fullName = String(fd.get('fullName') || username).trim();
      if (appData.users.some(u => u.fullName.toLowerCase() === fullName.toLowerCase())) return showToast('A user with this full name already exists.', 'error');
      const roleV = String(fd.get('role') || 'User');
      if (roleV === 'Developer' && !isDev()) return showToast('Only a Developer can make a Developer.', 'error');
      const pickedGrps = [...new Set(String(fd.get('multiGroups') || '').split(',').map(x => x.trim()).filter(Boolean))];
      const mainGrp = pickedGrps[0] || allGroups()[0] || '';
      const extraGrps = pickedGrps.slice(1).filter(g => g !== mainGrp);
      const pickedSegs = [...new Set(String(fd.get('multiSegments') || '').split(',').map(x => x.trim()).filter(Boolean))];
      const nu = { id: 'U-' + Date.now(), username, passHash: hashPassword(username, pw), fullName, role: 'User', group: mainGrp, groups: extraGrps, segments: pickedSegs, mobile: String(fd.get('mobile') || '').trim(), email: String(fd.get('email') || '').trim(), deptAccess: pickedGrps.length ? pickedGrps : [], perms: {} };
      ['ADD', 'EDIT', 'PRINT', 'DELETE', 'REPORT_VIEW', 'REPORT_EXPORT'].forEach(k => { nu.perms[k] = fd.get('p' + k) === 'on'; });
      Object.assign(nu.perms, { REPORT_CONFIG: false, DEADLINE_CHANGE: nu.perms.EDIT, SEND_REMINDER: true, UPLOAD_FILES: true, CHAT_VIEW: true, CHAT_SEND: true, CHAT_DM: true, CHAT_FILES: true, CHAT_DELETE_ANY: false });
      applyRoleValue(nu, roleV);
      if (nu.role === 'Admin' || nu.role === 'Developer') nu.perms.CHAT_DELETE_ANY = true;
      appData.users.push(nu);
      addLog('SETTINGS', `Created user ${nu.fullName} (${roleName(nu)})`);
      closeModal(); saveData(); state.tmTab = 'users'; state.tmUser = nu.id; state.tmDetTab = 'contact';
      showToast(`User @${nu.username} created`, 'success'); render(); return;
    }
    if (f.id === 'reset-pass-form') {
      const v = String(new FormData(f).get('next') || '');
      if (isWeakPassword(v)) { stopEv(e); showToast('Choose a stronger password: ' + (window.TASKOO_PW_RULE || 'at least 8 characters, with a letter and a number') + '.', 'error'); return; }
      setTimeout(() => { if (state.screen === 'users') render(); }, 0);
    }
  }, true);

  /* Files & Attachments: who can edit / delete, and the edit forms */
  function canEditFile(a) { const u = me(); return !!u && (isFullAccess(u) || a.owner === u.fullName); }
  window.canEditFile = canEditFile;
  window.addEventListener('submit', e => {
    const f = e.target; if (!f || !f.id) return;
    if (f.id === 'att-edit-form') {
      stopEv(e); const at = appData.attachments.find(x => x.id === f.dataset.id); if (!at || !canEditFile(at)) return;
      const label = f.label.value.trim(), note = f.note.value.trim(), url = f.url ? safeUrl(f.url.value.trim()) : null;
      if (f.url && f.url.value.trim() && !url) return showToast('Enter a valid https:// link.', 'error');
      const old = nameOf(at); at.label = label; at.note = note; if (url) at.url = url; at.updatedAt = Date.now();
      const t = appData.tasks.find(x => x.TASK_ID === at.taskId);
      if (t) addTaskHistory(t, 'EDITED', old !== label ? `File renamed: ${old} → ${label}` : `File edited: ${label}`, {});
      saveData(); closeModal(); render(); showToast('File saved', 'success'); return;
    }
    if (f.id === 'add-link-form') {
      stopEv(e); const url = safeUrl(f.url.value.trim()); if (!url) return showToast('Enter a valid https:// link.', 'error');
      state.addLinks = state.addLinks || []; const l = { label: f.label.value.trim(), url };
      if (f.dataset.idx !== '') state.addLinks[Number(f.dataset.idx)] = l; else state.addLinks.push(l);
      closeModal(); render(); return;
    }
    if (f.id === 'add-file-edit-form') {
      stopEv(e); const x = state.addFiles && state.addFiles[Number(f.dataset.idx)]; if (!x) return;
      x._label = f.label.value.trim(); x._note = f.note.value.trim(); closeModal(); render(); return;
    }
  }, true);
})();
