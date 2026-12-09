/* =============================================================================
   TASKOO Task Management — v8 extension: GOOGLE SHEETS + DRIVE SYNC
   Talks to the bundled Google Apps Script web app (see google-apps-script/Code.gs).
   - Every collection becomes a Sheet tab; every form field becomes a column.
   - Row-level merge by ID with last-writer-wins (_u timestamp).
   - Files / form layouts / backups are uploaded to Drive sub-folders.
   ============================================================================= */
(function () {
  'use strict';
  const local = window.localState;
  const UPLOAD_KEY = 'ambika_uploads_v1';

  /* ---------------------------------------------------------------------------
     1. HELPERS
     --------------------------------------------------------------------------- */
  function extractSheetId(v) {
    const s = String(v || '').trim();
    const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]{20,})/) || s.match(/^([a-zA-Z0-9-_]{25,})$/);
    return m ? m[1] : '';
  }
  function extractFolderId(v) {
    const s = String(v || '').trim();
    const m = s.match(/\/folders\/([a-zA-Z0-9-_]{10,})/) || s.match(/[?&]id=([a-zA-Z0-9-_]{10,})/) || s.match(/^([a-zA-Z0-9-_]{20,})$/);
    return m ? m[1] : '';
  }
  // The Drive folder (and every Sheet file in it) is fixed inside Code.gs: the app only needs the Web App URL + key.
  function isConfigured() { const c = local.conn; return !!(c.scriptUrl && c.apiKey); }
  function driveConfigured() { return isConfigured(); }
  function online() {
    try { if (window.AndroidBridge && AndroidBridge.isOnline) return AndroidBridge.isOnline(); } catch (e) {}
    return navigator.onLine !== false;
  }
  function onWifi() {
    try { if (window.AndroidBridge && AndroidBridge.isWifi) return AndroidBridge.isWifi(); } catch (e) {}
    return true;
  }
  Object.assign(window, { extractSheetId, extractFolderId, isSyncConfigured: isConfigured, driveConfigured, isOnline: online });

  /* ---------------------------------------------------------------------------
     2. TRANSPORT: native bridge (no CORS) or fetch
     --------------------------------------------------------------------------- */
  const pending = {};
  window.__nativeHttpDone = function (id, status, text) {
    const p = pending[id]; if (!p) return;
    delete pending[id];
    if (status <= 0) p.rej(new Error(text || 'Network error')); else p.res(text);
  };
  function parseReply(text) {
    let j;
    try { j = JSON.parse(text); } catch (e) {
      if (/<html|<!DOCTYPE/i.test(text || '')) throw new Error('Apps Script returned a web page. Deploy it as Web app with access "Anyone" and use the /exec URL.');
      throw new Error('Unexpected reply from Apps Script');
    }
    if (!j.ok) { if (window.taskooDeviceGate && /^DEVICE_/.test(j.error || '')) window.taskooDeviceGate(j.error, j.device); throw new Error(j.error || 'Apps Script error'); }
    if (window.taskooDeviceGate) window.taskooDeviceGate('', j.device); // v9.6.0: device approved / approval off
    return j;
  }
  function callScript(payload) {
    const c = local.conn;
    if (!c.scriptUrl) return Promise.reject(new Error('Apps Script Web App URL is not set'));
    if (!online()) return Promise.reject(new Error('Offline'));
    const dev = window.deviceIdentity ? window.deviceIdentity() : {};
    const u = (typeof getCurrentUser === 'function' && state.screen !== 'login') ? getCurrentUser() : null;
    // v9.6.0: devKey = this device's own secret (device approval); share = Drive sharing for new uploads
    const body = JSON.stringify(Object.assign({ key: c.apiKey, client: 'ambika-' + (window.APP_VERSION || ''), deviceId: dev.id || '', devKey: window.taskooDevKey ? window.taskooDevKey() : '', devName: dev.name || dev.model || '',
      share: appData.settings.driveShare === 'private' ? 'private' : 'link', by: u ? u.fullName : '' }, payload));
    if (window.AndroidBridge && AndroidBridge.httpPost) {
      return new Promise((res, rej) => {
        const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        pending[id] = { res, rej };
        setTimeout(() => { if (pending[id]) { delete pending[id]; rej(new Error('Request timed out')); } }, 180000);
        AndroidBridge.httpPost(id, c.scriptUrl, body);
      }).then(parseReply);
    }
    return fetch(c.scriptUrl, { method: 'POST', body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' })
      .then(r => r.text()).then(parseReply);
  }
  window.callScript = callScript;

  /* ---------------------------------------------------------------------------
     3. TABLE DEFINITIONS (what goes into which Sheet tab)
     --------------------------------------------------------------------------- */
  const D = v => (v === null || v === undefined || v === '') ? '' : fmtIST(v);
  const SYSTEM_TASK_COLS = [
    ['CREATE_BY', t => t.CREATE_BY || ''],
    ['CREATED_AT', t => D(t.createdAt)],
    ['ASSIGNED_AT', t => D(t.assignedAt)],
    ['STARTED_AT', t => D(t.startedAt)],
    ['COMPLETED_AT', t => D(t.completedAt)],
    ['DUE_AT', t => D(taskDueMs(t))],
    ['REMINDER_COUNT', t => String(t.reminderCount || 0)],
    ['LAST_REMINDER_AT', t => D(t.lastReminderAt)],
    ['TIMELINE_REVISED', t => String(revisedCount(t))],
    ['ESCALATED_AT', t => D(t.escalatedAt)],
    ['RECURRENCE_ID', t => t.recurrenceId || ''],
    ['COMPLETION_REMARK', t => t.COMPLETION_REMARK || ''],
    ['PROGRESS_%', t => String(taskProgress(t))],
    ['RECEIVED_AT', t => { const r = window.getTaskReceipts ? window.getTaskReceipts(t) : (t.receipts || {}); return Object.keys(r).filter(k => r[k] && r[k].receivedAt).map(k => k + ': ' + D(r[k].receivedAt)).join(' | '); }],
    ['READ_AT', t => { const r = window.getTaskReceipts ? window.getTaskReceipts(t) : (t.receipts || {}); return Object.keys(r).filter(k => r[k] && r[k].readAt).map(k => k + ': ' + D(r[k].readAt)).join(' | '); }],
    ['APPROVAL_STATUS', t => t.APPROVAL_STATUS || ''],
    ['APPROVER', t => t.APPROVER || ''],
    ['APPROVED_BY', t => t.APPROVED_BY || ''],
    ['APPROVED_AT', t => D(t.APPROVED_AT)],
    ['APPROVAL_REMARK', t => t.APPROVAL_REMARK || ''],
    ['UPDATED_AT', t => D(t.updatedAt || t.createdAt)]
  ];
  function sheetFields(form) { return form.fields.filter(f => f.sheetColumn !== false && (appData.settings.autoColumn || (local.syncedHeaders[form.isPrimary ? 'Tasks' : form.sheetTab] || []).includes(f.key))); }
  window.sheetFields = sheetFields;

  function taskColumns() {
    const pf = getPrimaryForm();
    const cols = [['TASK_ID', t => t.TASK_ID], ['TASK_', t => t.TASK_ || '']];
    const seen = new Set(['TASK_ID', 'TASK_']);
    sheetFields(pf).forEach(f => { if (!seen.has(f.key)) { seen.add(f.key); cols.push([f.key, t => t[f.key] === undefined ? '' : String(t[f.key])]); } });
    SYSTEM_TASK_COLS.forEach(c => { if (!seen.has(c[0])) cols.push(c); });
    return cols;
  }
  window.taskSheetColumns = taskColumns;

  function strip(o, keys) { const c = Object.assign({}, o); keys.forEach(k => delete c[k]); return c; }

  function buildTables() {
    const tables = [];
    const add = (name, idKey, list, cols, opts) => tables.push(Object.assign({ name, idKey, list, cols, mode: 'merge' }, opts || {}));
    add('Tasks', 'TASK_ID', appData.tasks, taskColumns(), { collection: 'tasks', editable: true, editKeys: sheetFields(getPrimaryForm()).map(f => f.key), sort: (a, b) => (b.createdAt || 0) - (a.createdAt || 0) });
    add('SubTasks', 'id', appData.subtasks, [['ID', s => s.id], ['TASK_ID', s => s.taskId], ['TASK_CODE', s => (appData.tasks.find(t => t.TASK_ID === s.taskId) || {}).TASK_ || ''], ['TITLE', s => s.title], ['STATUS', s => s.status || ''], ['PROGRESS_%', s => String(s.progress ?? 0)], ['DATE', s => s.date || ''], ['FILES', s => (s.attachments || []).map(a => a.title + ' ' + a.url).join(' | ')]], { collection: 'subtasks' });
    add('TaskHistory', 'id', appData.taskHistory, [['ID', h => h.id], ['TASK_ID', h => h.taskId], ['TASK_CODE', h => h.taskCode || ''], ['TYPE', h => h.type], ['DETAIL', h => h.text], ['OLD_VALUE', h => h.oldValue || ''], ['NEW_VALUE', h => h.newValue || ''], ['REASON', h => h.reason || ''], ['NOTE', h => h.note || ''], ['BY', h => h.by], ['AT_IST', h => D(h.at)]], { collection: 'taskHistory', sort: (a, b) => b.at - a.at });
    add('Recurrence', 'id', appData.recurrences, [['ID', r => r.id], ['TITLE', r => r.title || ''], ['RULE', r => describeRule(r)], ['FREQUENCY', r => r.freq], ['INTERVAL', r => String(r.interval)], ['START', r => D(istToMs(r.startDate, r.time))], ['ENDS', r => r.endType === 'date' ? 'On ' + r.endDate : r.endType === 'count' ? 'After ' + r.endCount : 'Never'], ['ASSIGN_TO', r => (r.template || {}).ASSIGN_TO || ''], ['GROUP', r => (r.template || {}).GROUP || ''], ['GENERATED', r => String(r.generated || 0)], ['NEXT_RUN', r => D(r.nextRunAt)], ['ACTIVE', r => r.active ? 'YES' : 'NO'], ['CREATED_BY', r => r.createdBy || '']], { collection: 'recurrences' });
    add('Forms', 'id', appData.forms, [['FORM_ID', f => f.id], ['NAME', f => f.name], ['PRIMARY', f => f.isPrimary ? 'YES' : 'NO'], ['SHEET_TAB', f => f.isPrimary ? 'Tasks' : (f.sheetTab || '')], ['FIELDS', f => String(f.fields.length)], ['FIELD_KEYS', f => f.fields.map(x => x.key).join(', ')], ['DESCRIPTION', f => f.description || '']], { collection: 'forms' });
    const fieldRows = [];
    appData.forms.forEach(f => f.fields.forEach((x, i) => fieldRows.push({ id: f.id + ':' + x.id, form: f.name, x, i })));
    add('FormFields', 'id', fieldRows, [['FORM', r => r.form], ['ORDER', r => String(r.i + 1)], ['KEY', r => r.x.key], ['LABEL', r => r.x.label], ['TYPE', r => r.x.type], ['REQUIRED', r => r.x.required ? 'YES' : 'NO'], ['SHOW', r => r.x.show === false ? 'NO' : 'YES'], ['OPTIONS', r => r.x.options || ''], ['DEFAULT', r => r.x.defaultValue || ''], ['SHEET_COLUMN', r => r.x.sheetColumn === false ? 'NO' : 'YES']], { mode: 'replace' });
    add('FormVersions', 'id', appData.formVersions, [['ID', v => v.id], ['FORM', v => v.formName], ['VERSION', v => 'v' + v.version], ['SAVED_AT', v => D(v.at)], ['SAVED_BY', v => v.by], ['NOTE', v => v.note || ''], ['DRIVE_FILE', v => v.driveUrl || '']], { collection: 'formVersions' });
    add('Users', 'id', appData.users, [['USER_ID', u => u.id], ['USERNAME', u => u.username], ['FULL_NAME', u => u.fullName], ['EMAIL', u => u.email || ''], ['MOBILE', u => u.mobile || ''], ['ROLE', u => u.role], ['ROLE_NAME', u => u.title || u.role], ['GROUP', u => u.group], ['SEGMENTS', u => (u.segments || []).join(', ')], ['ALSO_IN_GROUPS', u => (u.groups || []).join(', ')], ['DEPT_ACCESS', u => (u.deptAccess || []).join(', ')], ['PERMISSIONS', u => Object.keys(u.perms || {}).filter(k => u.perms[k]).join(', ')], ['DEVICES', u => String((appData.devices || []).filter(d => d.userId === u.id).length)], ['THEME', u => (u.prefs || {}).theme || ''], ['FONT_SIZE_%', u => String((u.prefs || {}).fontScale || 100)], ['ALARM_SOUND', u => (u.prefs || {}).alarmSound || ''], ['ACTIVE', u => u.disabled ? 'NO' : 'YES']], { collection: 'users' });
    add('Devices', 'id', appData.devices || [], [['ROW_ID', d => d.id], ['DEVICE_ID', d => d.deviceId], ['DEVICE_NAME', d => d.name || ''], ['MODEL', d => d.model || ''], ['PLATFORM', d => d.platform || ''], ['OS_VERSION', d => d.os || ''], ['APP_VERSION', d => d.appVersion || ''], ['USER', d => d.userName || ''], ['USERNAME', d => d.username || ''], ['EMAIL', d => d.email || ''], ['MOBILE', d => d.mobile || ''], ['STATUS', d => d.status || 'Active'], ['NOTIFICATIONS', d => d.notifPermission || ''], ['ALARM_SOUND', d => d.alarmSound || ''], ['FIRST_SEEN', d => D(d.firstSeen)], ['LAST_SEEN', d => D(d.lastSeen)], ['LAST_SYNC', d => D(d.lastSync)], ['LOGINS', d => String(d.logins || 0)]], { collection: 'devices', editable: true, editKeys: ['DEVICE_NAME', 'STATUS'], cellMap: { DEVICE_NAME: 'name', STATUS: 'status' }, sort: (a, b) => (b.lastSeen || 0) - (a.lastSeen || 0) });
    const settingsRows = Object.keys(appData.settings).map(k => ({ id: k, k, v: appData.settings[k] }));
    const segRows = (window.taskooSegments ? window.taskooSegments.all() : []).map(sg => ({ id: sg, sg }));
    add('Segments', 'id', segRows, [['SEGMENT', r => r.sg], ['GROUPS', r => window.taskooSegments.groupsOf(r.sg).join(', ')], ['USERS', r => appData.users.filter(u => (u.segments || []).includes(r.sg)).map(u => u.fullName).join(', ')], ['TASKS', r => String(appData.tasks.filter(t => t.SEGMENT === r.sg).length)]], { mode: 'replace' });
    add('Settings', 'id', settingsRows, [['KEY', r => r.k], ['VALUE', r => r.v && typeof r.v === 'object' ? JSON.stringify(r.v) : String(r.v)]], { collection: 'settings' });
    add('Dashboard', 'id', dashboardRows(), [['SECTION', r => r.section], ['METRIC', r => r.metric], ['VALUE', r => String(r.value)], ['UPDATED_AT_IST', () => D(Date.now())]], { mode: 'replace' });
    add('Logs', 'id', appData.logs, [['ID', l => l.id], ['AT_IST', l => l.at ? D(l.at) : l.time], ['USER', l => l.user], ['GROUP', l => l.group], ['ACTION', l => l.action], ['DETAIL', l => l.detail]], { collection: 'logs', sort: (a, b) => (b.at || 0) - (a.at || 0) });
    add('Attachments', 'id', appData.attachments, [['ID', a => a.id], ['TASK_ID', a => a.taskId], ['TASK_CODE', a => a.taskCode || ''], ['TYPE', a => a.type], ['FILE_NAME', a => a.title], ['PREVIEW_LINK', a => window.drivePreviewUrl(a.driveFileId || a.url) || a.url || ''], ['ORIGINAL_NAME', a => a.originalName || ''], ['FOLDER', a => a.driveFileId ? (a.type === 'Completion Proof' ? 'Completion Proof Photos' : 'Task Attachments') : ''], ['DRIVE_FILE_ID', a => a.driveFileId || ''], ['UPLOAD_STATUS', a => a.pendingUpload ? 'Pending upload' : (a.driveFileId ? 'In Drive' : 'Link')], ['OWNER', a => a.owner || ''], ['GROUP', a => a.group || ''], ['ADDED_AT', a => D(a.addedAt)]], { collection: 'attachments' });
    add('Reminders', 'id', appData.reminderHistory, [['ID', r => r.id], ['TASK_ID', r => r.taskId], ['TASK_CODE', r => r.taskCode], ['REMINDER_NO', r => String(r.count || '')], ['SENT_BY', r => r.sentBy], ['SENT_AT', r => D(r.sentAt)], ['CHANNELS', r => (r.channels || []).join(', ')], ['AUTO', r => r.auto ? 'YES' : 'NO']], { collection: 'reminderHistory' });
    add('DeadlineChanges', 'id', appData.timelineHistory, [['ID', h => h.id], ['TASK_ID', h => h.taskId], ['TASK_CODE', h => h.taskCode], ['OLD_DEADLINE', h => h.oldDate], ['NEW_DEADLINE', h => h.newDate], ['REASON', h => h.reason || ''], ['CHANGED_BY', h => h.changedBy], ['CHANGED_AT', h => D(h.changedAt)]], { collection: 'timelineHistory' });
    add('AlertLog', 'id', appData.alertLog || [], [['ALERT_ID', a => a.id], ['TYPE', a => a.kindLabel || a.kind], ['TASK_ID', a => a.taskId || ''], ['TASK_CODE', a => a.taskCode || ''], ['TITLE', a => a.title || ''], ['MESSAGE', a => a.body || ''], ['TO_USER', a => a.toUser || ''], ['DEVICE', a => a.deviceName || ''], ['DEVICE_ID', a => a.deviceId || ''], ['CHANNEL', a => a.channel || ''], ['SOUND', a => a.sound || ''], ['SCHEDULED_FOR', a => D(a.scheduledFor)], ['STATUS', a => a.status || ''], ['DELIVERED_AT', a => D(a.deliveredAt)], ['OPENED_AT', a => D(a.openedAt)], ['SNOOZED', a => String(a.snoozeCount || 0)], ['DISMISSED_AT', a => D(a.dismissedAt)], ['CREATED_AT', a => D(a.createdAt)], ['TRAIL', a => (a.trail || []).map(x => x.s + ' ' + fmtISTShort(x.at)).join(' → ')]], { collection: 'alertLog', sort: (a, b) => (b.createdAt || 0) - (a.createdAt || 0) });
    add('Chat', 'id', appData.chat || [], [['MSG_ID', m => m.id], ['THREAD', m => m.thread], ['TASK_CODE', m => m.taskCode || ''], ['FROM', m => m.fromName || ''], ['TO', m => m.toName || ''], ['MESSAGE', m => m.deleted ? '(deleted)' : (m.text || '')], ['ATTACHMENT', m => m.attName || ''], ['REPLY_TO', m => m.replyTo || ''], ['MENTIONS', m => (m.mentions || []).join(', ')], ['SENT_AT_IST', m => D(m.at)], ['EDITED_AT', m => D(m.editedAt)], ['DELETED', m => m.deleted ? 'YES' : '']], { collection: 'chat', sort: (a, b) => (a.at || 0) - (b.at || 0) });
    appData.mom = appData.mom || [];
    const momD = v => (/^\d{4}-\d{2}-\d{2}/.test(v || '') ? String(v).replace('T', ' ') : '');
    add('MoM', 'id', appData.mom, [['MOM_ID', m => m.id], ['MEETING_ID', m => m.code || ''], ['DATE', m => m.date || ''], ['START_TIME', m => m.start || ''], ['CLOSING_TIME', m => m.close || ''], ['DURATION', m => (window.taskooMom ? window.taskooMom.duration(m.start, m.close) : '')], ['REGARDING_PERSON', m => (m.regarding || []).join(', ')], ['ATTENDED_PERSONS', m => (m.attendees || []).join(', ')], ['LEAD_BY', m => m.leadBy || ''], ['AGENDA', m => m.agenda || ''], ['SEGMENT', m => m.segment || ''], ['DEPARTMENT', m => m.department || ''], ['PR', m => momD(m.pr)], ['STATUS', m => m.status || ''], ['POINTS', m => String((m.points || []).length)], ['TASKS', m => (m.points || []).map(p => (appData.tasks.find(t => t.TASK_ID === p.taskId) || {}).TASK_).filter(Boolean).join(', ')], ['CREATED_BY', m => m.createdBy || ''], ['CREATED_AT', m => D(m.createdAt)], ['UPDATED_AT', m => D(m.updatedAt || m.createdAt)]], { collection: 'mom', sort: (a, b) => (b.createdAt || 0) - (a.createdAt || 0) });
    const momPts = [];
    appData.mom.forEach(m => (m.points || []).forEach((p, i) => momPts.push({ id: m.id + ':' + (p.id || i), m, p, i })));
    add('MoMPoints', 'id', momPts, [['MEETING_ID', r => r.m.code || ''], ['MEETING_DATE', r => r.m.date || ''], ['SR', r => String(r.i + 1)], ['DATE_TIME', r => momD(r.p.at)], ['TOPIC', r => r.p.topic || ''], ['DISCUSS', r => r.p.discuss || ''], ['CONCERN_PERSON', r => r.p.concern || ''], ['TYPE', r => r.p.type || ''], ['TIME_LINE', r => r.p.timeline || ''], ['TASK_CODE', r => (appData.tasks.find(t => t.TASK_ID === r.p.taskId) || {}).TASK_ || ''], ['STATUS', r => r.m.status || '']], { mode: 'replace' });
    const QT = window.taskooQuote;
    add('RateQuotes', 'id', appData.quotes || [], [['RATE_QUOTE_ID', q => String(q.no || '')], ['DATE_TIME', q => QT ? QT.dmyTime(q.dateTime) : (q.dateTime || '')], ['SALES_PERSON', q => QT ? QT.salesName(q) : (q.salesPerson || '')], ['SALES_PERSON_NAME', q => QT ? QT.salesFull(q) : ''], ['SEGMENT', q => q.segment || ''], ['DEPARTMENT', q => q.department || ''], ['NOTES', q => q.notes || ''], ['PURPOSE', q => q.purpose || ''], ['TAG', q => q.tag || ''], ['VALID_DATE', q => q.validDate || ''], ['STATUS', q => QT ? (QT.validity(q).k === 'exp' ? 'EXPIRED' : 'VALID') : ''], ['WHATSAPP_SENT_TO', q => (q.shares || []).map(x => (x.name ? x.name + ' ' : '') + '+' + x.phone).join(', ')], ['WHATSAPP_SENT', q => String((q.shares || []).length)], ['CREATED_BY', q => QT ? QT.creatorName(q) : (q.createdBy || '')], ['CREATED_BY_NAME', q => q.createdBy || ''], ['CREATED_AT', q => D(q.createdAt)], ['UPDATED_AT', q => D(q.updatedAt || q.createdAt)]], { collection: 'quotes', editable: true, editKeys: ['NOTES', 'PURPOSE', 'TAG', 'VALID_DATE'], cellMap: { NOTES: 'notes', PURPOSE: 'purpose', TAG: 'tag', VALID_DATE: 'validDate' }, sort: (a, b) => (Number(b.no) || 0) - (Number(a.no) || 0) });
    add('Trash', 'id', appData.trash || [], [['ID', r => r.id], ['TASK_CODE', r => (r.task && r.task.TASK_) || ''], ['TASK', r => (r.task && r.task.TASK) || ''], ['DELETED_BY', r => r.deletedBy || ''], ['DELETED_AT_IST', r => D(r.deletedAt)]], { collection: 'trash', sort: (a, b) => (b.deletedAt || 0) - (a.deletedAt || 0) });
    add('Notifications', 'id', appData.notifications, [['ID', n => n.id], ['FOR_USER', n => n.forUser || 'ALL'], ['TITLE', n => n.title], ['MESSAGE', n => n.message], ['TASK_ID', n => n.taskId || ''], ['CREATED_AT', n => D(n.createdAt)], ['READ', n => n.read ? 'YES' : 'NO']], { collection: 'notifications' });
    if (appData.settings.autoTab) {
      appData.forms.filter(f => !f.isPrimary && f.sheetTab).forEach(f => {
        const fields = sheetFields(f);
        const cols = [['RECORD_ID', r => r.id], ['TASK_ID', r => r.taskId || ''], ['TASK_CODE', r => (appData.tasks.find(t => t.TASK_ID === r.taskId) || {}).TASK_ || '']]
          .concat(fields.map(x => [x.key, r => (r.values || {})[x.key] === undefined ? '' : String(r.values[x.key])]))
          .concat([['CREATED_BY', r => r.createdBy || ''], ['CREATED_AT', r => D(r.createdAt)], ['UPDATED_AT', r => D(r.updatedAt || r.createdAt)]]);
        add(f.sheetTab, 'id', appData.formRecords.filter(r => r.formId === f.id), cols, { collection: 'formRecords', formId: f.id, editable: true, editKeys: fields.map(x => x.key), valuesObj: true });
      });
    }
    return tables;
  }
  window.buildSyncTables = buildTables;

  function dashboardRows() {
    const rows = []; const T = appData.tasks; const now = Date.now();
    const push = (section, metric, value) => rows.push({ id: section + ':' + metric, section, metric, value });
    push('Summary', 'Total tasks', T.length);
    ['Pending', 'In Progress', 'Completed', 'CANCEL'].forEach(s => push('Summary', s, T.filter(t => t.STATUS === s).length));
    push('Summary', 'Overdue', T.filter(isOverdue).length);
    const today = istYmd(now);
    push('Summary', 'Due today', T.filter(t => t.TIMELINE === today && !isClosed(t)).length);
    push('Summary', 'Completed last 7 days', T.filter(t => t.completedAt && now - t.completedAt < 7 * 86400000).length);
    push('Summary', 'Active recurring rules', appData.recurrences.filter(r => r.active).length);
    const groups = {}; const users = {};
    T.forEach(t => {
      const g = t.GROUP || 'OTHER'; groups[g] = groups[g] || { total: 0, done: 0, overdue: 0 };
      groups[g].total++; if (t.STATUS === 'Completed') groups[g].done++; if (isOverdue(t)) groups[g].overdue++;
      (assigneesOf(t).length ? assigneesOf(t) : ['Unassigned']).forEach(a => { users[a] = users[a] || { total: 0, done: 0, overdue: 0 };
      users[a].total++; if (t.STATUS === 'Completed') users[a].done++; if (isOverdue(t)) users[a].overdue++; });
    });
    Object.keys(groups).forEach(g => push('Group-wise', g, `${groups[g].total} total · ${groups[g].done} done · ${groups[g].overdue} overdue`));
    Object.keys(users).forEach(u => push('User-wise', u, `${users[u].total} total · ${users[u].done} done · ${users[u].overdue} overdue`));
    return rows;
  }

  /* ---------------------------------------------------------------------------
     4. SYNC ENGINE
     --------------------------------------------------------------------------- */
  let syncing = false;
  let syncTimer = null;
  const syncState = { status: 'idle', message: '', lastError: '' };
  window.syncState = syncState;

  function rowFor(tbl, obj) {
    const cells = {};
    tbl.cols.forEach(([h, fn]) => { try { cells[h] = fn(obj); } catch (e) { cells[h] = ''; } });
    return cells;
  }
  const stripPreviewJson = o => JSON.stringify(o, (k, v) => k === 'localPreview' ? undefined : v);
  let dirtyMemo = { at: 0, n: 0 };
  function dirtyCount() {
    if (!isConfigured()) return 0;
    if (Date.now() - dirtyMemo.at < 2500) return dirtyMemo.n;
    let n = 0;
    try {
      buildTables().forEach(tbl => {
        if (tbl.mode !== 'merge') return;
        const hs = local.hashes[tbl.name] || {};
        const ids = new Set();
        tbl.list.forEach(o => { const id = String(o[tbl.idKey]); ids.add(id); if (hs[id] !== quickHash(stripPreviewJson(o))) n++; });
        Object.keys(hs).forEach(id => { if (!ids.has(id)) n++; });
      });
    } catch (e) {}
    dirtyMemo = { at: Date.now(), n };
    return n;
  }
  window.syncDirtyCount = dirtyCount;
  window.onSaveHook(() => { dirtyMemo.at = 0; });

  let currentSync = null, queuedSync = null;
  /** Runs a sync; if one is already running, queues exactly one follow-up run. */
  /* v9.6.0 FIELD MERGE: for these tables the app remembers the last version it got from the Sheet ("base")
     and sends only the fields it changed, so two people editing different fields of one task both keep their change. */
  const MERGE_TABLES = ['Tasks', 'SubTasks', 'MoM', 'RateQuotes'];
  let syncBase = {};
  const baseReady = (window.taskooKV ? window.taskooKV.get('syncBase').then(v => { if (v && typeof v === 'object') syncBase = v; }) : Promise.resolve()).catch(() => {});
  let baseTimer = null;
  function saveBase() { if (!window.taskooKV || baseTimer) return; baseTimer = setTimeout(() => { baseTimer = null; window.taskooKV.putMany({ syncBase }).catch(() => {}); }, 1000); }
  function changedKeys(cur, base) {
    const out = []; const keys = new Set(Object.keys(cur).concat(Object.keys(base)));
    keys.forEach(k => { if (k === 'localPreview') return; if (JSON.stringify(cur[k]) !== JSON.stringify(base[k])) out.push(k); });
    return out;
  }
  /* v9.6.0 ARCHIVE: old closed tasks (and their history, files, reminders…) stay in the Google Sheet but are not
     kept on this device, so the app stays fast. Their ids are remembered (IndexedDB) so they are not deleted
     from the Sheet and not downloaded again. A task that is reopened / changed by someone comes back. */
  let archIds = {};
  const archReady = (window.taskooKV ? window.taskooKV.get('archIds').then(v => { if (v && typeof v === 'object') archIds = v; }) : Promise.resolve()).catch(() => {});
  const isArch = (tbl, id) => !!(archIds[tbl] && archIds[tbl][id]);
  let archTimer = null;
  function saveArch() { if (!window.taskooKV || archTimer) return; archTimer = setTimeout(() => { archTimer = null; window.taskooKV.putMany({ archIds }).catch(() => {}); }, 500); }
  const archivedSkip = (tbl, id, obj) => {
    const a = archIds[tbl] && archIds[tbl][id]; if (!a) return false;
    if (tbl === 'Tasks' && obj && (!isClosed(obj) || Number(obj.updatedAt || 0) > a)) {
      delete archIds[tbl][id];
      // bring back its history, files… on the next sync
      Object.keys(ARCH_CHILD).forEach(ct => { const m = archIds[ct]; if (!m) return; Object.keys(m).forEach(cid => { if (m[cid] === id) delete m[cid]; }); local.maxU = local.maxU || {}; local.maxU[ct] = 0; });
      saveArch(); return false;
    }
    return true;
  };
  const ARCH_CHILD = { SubTasks: 'subtasks', TaskHistory: 'taskHistory', Attachments: 'attachments', Reminders: 'reminderHistory', DeadlineChanges: 'timelineHistory' };
  /** archives closed tasks older than N days that are already saved in the Sheet */
  function runArchive(force) {
    const days = Number(appData.settings.archiveDays || 0);
    if (!days || !isConfigured() || !local.lastSync) return 0;
    if (!force && local.archiveAt && Date.now() - local.archiveAt < 6 * 3600000) return 0;
    local.archiveAt = Date.now();
    const cut = Date.now() - days * 86400000, hsT = local.hashes.Tasks || {};
    // v9.6.0: notifications and alerts older than 60 days are only kept in the Sheet
    const oldCut = Date.now() - 60 * 86400000; let trimmed = 0;
    [['Notifications', 'notifications'], ['AlertLog', 'alertLog']].forEach(([tbl, key]) => {
      const hs = local.hashes[tbl] || {}; const list = appData[key] || [];
      const keep = list.filter(o => { const ts = Number(o && (o.createdAt || o.at) || 0); if (ts && ts < oldCut && hs[String(o.id)] === quickHash(stripPreviewJson(o))) { (archIds[tbl] = archIds[tbl] || {})[String(o.id)] = 'old'; delete hs[String(o.id)]; trimmed++; return false; } return true; });
      if (keep.length !== list.length) appData[key] = keep;
    });
    if (trimmed) { saveArch(); saveData(); }
    const old = appData.tasks.filter(t => isClosed(t) && Number(t.completedAt || t.updatedAt || t.createdAt || 0) < cut && Number(t.updatedAt || 0) < cut
      && hsT[t.TASK_ID] === quickHash(stripPreviewJson(t))); // only what the Sheet already has
    if (!old.length) { window.saveLocal(); return 0; }
    const ids = new Set(old.map(t => String(t.TASK_ID))), now = Date.now();
    const mark = (tbl, id, val) => { (archIds[tbl] = archIds[tbl] || {})[id] = val || now; if (local.hashes[tbl]) delete local.hashes[tbl][id]; if (syncBase[tbl]) delete syncBase[tbl][id]; };
    ids.forEach(id => mark('Tasks', id));
    appData.tasks = appData.tasks.filter(t => !ids.has(String(t.TASK_ID)));
    Object.keys(ARCH_CHILD).forEach(tbl => {
      const key = ARCH_CHILD[tbl], list = appData[key] || [], hs = local.hashes[tbl] || {};
      const keep = [];
      list.forEach(o => { if (o && ids.has(String(o.taskId)) && hs[String(o.id)] === quickHash(stripPreviewJson(o))) mark(tbl, String(o.id), String(o.taskId)); else keep.push(o); });
      appData[key] = keep;
    });
    saveArch(); saveBase(); window.saveLocal(); saveData();
    addLog('SETTINGS', `Archived ${old.length} closed task${old.length > 1 ? 's' : ''} older than ${days} days (kept in the Google Sheet)`);
    return old.length;
  }
  function archiveCount() { return Object.keys(archIds.Tasks || {}).length; }
  function restoreArchive() { archIds = {}; saveArch(); local.archiveAt = Date.now(); window.saveLocal(); return syncNow({ manual: true }); }
  window.taskooArchive = { run: runArchive, count: archiveCount, restore: restoreArchive };
  let coldOk = false;
  function syncNow(opts) {
    // v9.6.0: wait until the big lists are read back from IndexedDB (else they would look deleted)
    if (!coldOk) return Promise.all([window.__coldReady || Promise.resolve(), baseReady, archReady]).then(() => {
      coldOk = true;
      // v9.6.0: big lists missing on this device → pull them again instead of deleting them in the Sheet
      const T = { taskHistory: 'TaskHistory', logs: 'Logs', alertLog: 'AlertLog', notifications: 'Notifications', chat: 'Chat', formVersions: 'FormVersions', reminderHistory: 'Reminders', timelineHistory: 'DeadlineChanges', trash: 'Trash', attachments: 'Attachments' };
      (window.__coldLost || []).forEach(k => { const n = T[k]; if (!n) return; delete local.hashes[n]; if (local.maxU) delete local.maxU[n]; delete local.tableVersions[n]; console.warn('TASKOO: re-downloading ' + n); });
      window.__coldLost = []; window.saveLocal();
      return syncNow(opts);
    });
    if (currentSync) {
      if (!queuedSync) queuedSync = currentSync.then(() => { queuedSync = null; return syncNow(opts); });
      return queuedSync;
    }
    currentSync = runSync(opts || {}).finally(() => { currentSync = null; });
    return currentSync;
  }
  function runSync(opts) {
    opts = opts || {};
    if (!isConfigured()) { if (opts.manual) showToast('Set the Apps Script Web App URL and API key in Settings first.', 'error'); return Promise.resolve(false); }
    if (syncing) return Promise.resolve(false);
    if (!online()) { syncState.status = 'offline'; if (opts.manual) showToast('Offline · changes are queued and will sync later.', 'info'); refreshSyncBadges(); return Promise.resolve(false); }
    syncing = true; syncState.status = 'syncing'; refreshSyncBadges();
    const now = Date.now();
    const allTables = buildTables();
    const onlySet = Array.isArray(opts.onlyTables) && opts.onlyTables.length ? new Set(opts.onlyTables) : null;
    const tables = onlySet && local.lastSync && !opts.full ? allTables.filter(t => onlySet.has(t.name)) : allTables;
    // First sync on this device: pull only, so local demo data never overwrites the shared Sheet.
    const firstPull = !local.lastSync && !opts.full;
    const sentHashes = {};
    const payloadTables = tables.map(tbl => {
      const headers = tbl.cols.map(c => c[0]);
      if (firstPull) return { name: tbl.name, mode: tbl.mode === 'replace' ? 'skip' : 'merge', headers, upserts: [], deletes: [] };
      if (tbl.mode === 'replace') return { name: tbl.name, mode: 'replace', headers, rows: tbl.list.map(o => rowFor(tbl, o)) };
      const hs = local.hashes[tbl.name] || {};
      const sh = sentHashes[tbl.name] = {};
      const ids = new Set(); const upserts = [];
      tbl.list.forEach(o => {
        const id = String(o[tbl.idKey]); ids.add(id);
        const json = stripPreviewJson(o); const h = quickHash(json); sh[id] = h;
        if (opts.full || hs[id] !== h) {
          const up = { _id: id, _u: now, _json: json, cells: rowFor(tbl, o) };
          const b = MERGE_TABLES.includes(tbl.name) && syncBase[tbl.name] && syncBase[tbl.name][id];
          if (b && !opts.full) { try { const chg = changedKeys(JSON.parse(json), b); if (chg.length) up.chg = chg; } catch (e) {} }
          upserts.push(up);
        }
      });
      const deletes = Object.keys(hs).filter(id => !ids.has(id) && !isArch(tbl.name, id));
      const since = opts.manual || opts.full ? '' : (local.tableVersions[tbl.name] || '');
      // v9.6.0 SPEED: ask only for rows changed since the last pull (server time); a manual sync gets everything
      local.maxU = local.maxU || {};
      const sinceU = opts.manual || opts.full || !Object.keys(hs).length ? 0 : Number(local.maxU[tbl.name] || 0);
      return { name: tbl.name, mode: 'merge', headers, upserts, deletes, since, sinceU, editable: !!tbl.editable };
    });
    return callScript({ action: 'sync', tables: payloadTables })
      .then(res => {
        applyPull(tables, res.tables || {}, sentHashes, firstPull);
        local.lastSync = Date.now(); window.__lastPullOk = Date.now();
        Object.keys(res.tables || {}).forEach(n => {
          const r = res.tables[n];
          local.tabCounts[n] = (r.count !== undefined ? r.count : (r.rows || []).length);
          if (r.version) local.tableVersions[n] = r.version;
          if (r.maxU !== undefined) { local.maxU = local.maxU || {}; local.maxU[n] = r.needFull ? 0 : Number(r.maxU) || 0; }
          if (r.url) local.files[n] = r.url;
        });
        tables.forEach(t => { local.syncedHeaders[t.name] = t.cols.map(c => c[0]); });
        syncState.status = 'ok'; syncState.lastError = '';
        window.saveLocal();
        if (firstPull) { syncing = false; return runSync({ manual: false }).then(() => true); }
        return processUploads().then(() => true);
      })
      .catch(err => {
        syncState.status = 'error'; syncState.lastError = err.message;
        if (opts.manual) showToast('Sync failed: ' + err.message, 'error');
        return false;
      })
      .finally(() => {
        syncing = false; dirtyMemo.at = 0; refreshSyncBadges();
        if (opts.manual && syncState.status === 'ok') showToast('Synced with Google Sheets ✓', 'success');
        if (syncState.status === 'ok' && typeof window.onSynced === 'function') { try { window.onSynced(); } catch (e) {} }
        if (syncState.status === 'ok') { try { runArchive(false); } catch (e) { console.error('archive', e); } }
        if (!document.querySelector('#modal-root .modal-box') && !window.isTyping()) render();
      });
  }
  window.syncNow = syncNow;

  function applyPull(tables, remote, sentHashes, firstPull) {
    const suppress = window.suppressSyncHook = true;
    const keepStatus = {};
    tables.forEach(tbl => {
      if (tbl.mode !== 'merge') return;
      const r = remote[tbl.name];
      if (!r || !Array.isArray(r.rows)) return;
      if (firstPull && !(r.delta ? r.ids || [] : r.rows).length) return; // empty tab: local data will be pushed next
      const sent = sentHashes[tbl.name] || {};
      const useBase = MERGE_TABLES.includes(tbl.name); const base = useBase ? (syncBase[tbl.name] = syncBase[tbl.name] || {}) : null;
      const mergedIds = new Set(r.merged || []);
      // v9.4.0: use the LIVE list — a delete made while the request was in flight replaces the array
      const live = tbl.collection && tbl.collection !== 'settings' && tbl.collection !== 'formRecords' && Array.isArray(appData[tbl.collection]) ? appData[tbl.collection] : null;
      const localList = live || tbl.list;
      const goneIds = [];
      const localById = new Map(localList.map(o => [String(o[tbl.idKey]), o]));
      const out = []; const seen = new Set();
      // v9.6.0 delta reply: rows not sent are unchanged → keep the local copy
      if (r.delta && Array.isArray(r.ids)) {
        const inDelta = new Set(r.rows.map(x => String(x._id)));
        r.ids.forEach(rid => {
          const id = String(rid); if (inDelta.has(id)) return;
          const lo = localById.get(id); seen.add(id);
          if (lo) out.push(lo); else if (!isArch(tbl.name, id) && sent[id] === undefined) r.needFull = true; // missing here: get everything next time
        });
      }
      r.rows.forEach(row => {
        const id = String(row._id);
        seen.add(id);
        const lo = localById.get(id);
        if (!lo && isArch(tbl.name, id)) { let ob = null; try { ob = JSON.parse(row._json); } catch (e) {} if (archivedSkip(tbl.name, id, ob)) return; }
        // v9.4.0: deleted locally while the request was in flight -> stay deleted (the next sync sends the delete)
        if (!lo && sent[id] !== undefined && !firstPull) { goneIds.push(id); return; }
        // changed locally while the request was in flight -> keep local
        if (lo && sent[id] !== undefined && quickHash(stripPreviewJson(lo)) !== sent[id]) { out.push(lo); return; }
        let obj;
        try { obj = row._json ? JSON.parse(row._json) : null; } catch (e) { obj = null; }
        if (!obj) {
          if (!lo) return; obj = lo;
        } else if (useBase) { try { base[id] = JSON.parse(row._json); } catch (e) {} } // what the Sheet has now
        if (mergedIds.has(id)) (keepStatus[tbl.name] = keepStatus[tbl.name] || new Set()).add(id); // server merged fields → rewrite its Sheet cells
        if (tbl.name === 'Tasks' && lo && (lo.receipts || obj.receipts)) {
          const merged = Object.assign({}, obj.receipts || {});
          Object.keys(lo.receipts || {}).forEach(k => {
            const a = merged[k] || {}, b = lo.receipts[k] || {};
            merged[k] = {
              receivedAt: (a.receivedAt && b.receivedAt) ? Math.min(a.receivedAt, b.receivedAt) : (a.receivedAt || b.receivedAt || 0),
              readAt: (a.readAt && b.readAt) ? Math.min(a.readAt, b.readAt) : (a.readAt || b.readAt || 0)
            };
          });
          obj.receipts = merged;
        }
        /* v9.5.7: a device with old data must not undo a newer status (e.g. Completed → In Progress).
           Keep the status that was changed last and send it again on the next sync. */
        if (tbl.name === 'Tasks' && lo && obj !== lo && Number(lo.statusAt || 0) > Number(obj.statusAt || 0) && lo.STATUS !== obj.STATUS) {
          ['STATUS', 'statusAt', 'completedAt', 'startedAt', 'REVIEW_STATUS', 'PROGRESS', 'COMPLETION_REMARK'].forEach(k => { if (lo[k] !== undefined) obj[k] = lo[k]; });
          obj.updatedAt = Math.max(Number(obj.updatedAt || 0), Number(lo.updatedAt || 0)) + 1;
          (keepStatus[tbl.name] = keepStatus[tbl.name] || new Set()).add(id);
        }
        if (tbl.editable && row.cells) {
          (tbl.editKeys || []).forEach(k => {
            if (!(k in row.cells)) return;
            const cell = row.cells[k] === null || row.cells[k] === undefined ? '' : String(row.cells[k]);
            if (tbl.valuesObj) { obj.values = obj.values || {}; const cur = obj.values[k] === undefined ? '' : String(obj.values[k]); if (cell !== cur) obj.values[k] = cell; }
            else { const ok = (tbl.cellMap && tbl.cellMap[k]) || k; const cur = obj[ok] === undefined ? '' : String(obj[ok]); if (cell !== cur) obj[ok] = cell; }
          });
        }
        out.push(obj);
      });
      // keep local objects created after the request was built
      if (!firstPull) localList.forEach(o => { const id = String(o[tbl.idKey]); if (!seen.has(id) && sent[id] === undefined && !(local.hashes[tbl.name] || {})[id]) out.push(o); });
      if (tbl.sort) out.sort(tbl.sort);
      // write back into appData
      if (tbl.name === 'Tasks') {
        const seenCodes = new Map();
        // Keep oldest createdAt task's code; if a newer distinct TASK_ID collided offline, assign next unique code
        const byAge = [...out].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        byAge.forEach(t => {
          const code = String(t.TASK_ || '').trim().toUpperCase();
          if (!code) return;
          if (!seenCodes.has(code)) { seenCodes.set(code, t.TASK_ID); return; }
          if (seenCodes.get(code) !== t.TASK_ID) {
            let maxN = Number((appData.settings && appData.settings.lastTaskSeq) || 305);
            out.concat(appData.trash || []).forEach(x => { const m = String((x && x.TASK_) || '').match(/LPT-(\d+)/i); if (m) maxN = Math.max(maxN, parseInt(m[1], 10)); });
            let cand = 'LPT-' + (maxN + 1);
            while (seenCodes.has(cand.toUpperCase())) { maxN++; cand = 'LPT-' + (maxN + 1); }
            t.TASK_ = cand; t.updatedAt = Date.now();
            seenCodes.set(cand.toUpperCase(), t.TASK_ID);
            if (appData.settings) appData.settings.lastTaskSeq = maxN + 1;
          }
        });
      }
      if (tbl.collection === 'settings') {
        out.forEach(o => { if (o.k && o.k !== '__proto__' && o.k !== 'constructor' && o.k !== 'prototype') appData.settings[o.k] = o.v; });
      } else if (tbl.collection === 'formRecords') {
        appData.formRecords = appData.formRecords.filter(x => x.formId !== tbl.formId).concat(out);
      } else if (tbl.collection) {
        appData[tbl.collection] = out;
      }
      const hs = {};
      out.forEach(o => { hs[String(o[tbl.idKey])] = quickHash(stripPreviewJson(o)); });
      if (useBase) { const keep = new Set(out.map(o => String(o[tbl.idKey]))); Object.keys(base).forEach(id => { if (!keep.has(id)) delete base[id]; }); saveBase(); }
      goneIds.forEach(id => { hs[id] = 'deleted'; }); // keeps the id known, so the next sync sends its delete
      if (keepStatus[tbl.name]) keepStatus[tbl.name].forEach(id => { hs[id] = 'resend'; }); // v9.5.7: push the kept status
      local.hashes[tbl.name] = hs;
    });
    // if current user was removed or disabled remotely, sign out cleanly instead of switching accounts
    const curUser = appData.users.find(u => u.id === state.currentUserId);
    if (state.screen !== 'login' && (!curUser || curUser.disabled)) {
      local.session = null; window.saveLocal();
      state.currentUserId = null; state.screen = 'login';
      if (typeof showToast === 'function') showToast('Account removed or disabled. Please sign in again.', 'error');
    }
    if (!appData.forms.length) appData.forms = buildSeedData().forms;
    if (typeof window.resetChangeTracking === 'function') window.resetChangeTracking();
    if (typeof window.safePersistAppData === 'function') window.safePersistAppData();
    else { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appData)); } catch (e) {} }
    window.suppressSyncHook = false;
  }

  function scheduleSync() {
    if (window.suppressSyncHook || !isConfigured() || !appData.settings.syncOnSave) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncNow(), 4000);
  }
  window.onSaveHook(scheduleSync);
  window.onSaveHook(() => refreshSyncBadges());
  function getSyncIntervalMs() {
    const s = Number(appData.settings.syncSeconds);
    if (s && s >= 15) return s * 1000;
    const m = Math.max(1, Number(appData.settings.syncMinutes || 5));
    return m * 60000;
  }
  window.getSyncIntervalMs = getSyncIntervalMs;
  setInterval(() => {
    if (!appData.settings.autoSync || !isConfigured()) return;
    if (!local.lastSync || Date.now() - local.lastSync >= getSyncIntervalMs()) syncNow();
  }, 5000);
  const syncOnResume = () => {
    if (!appData.settings.autoSync || !isConfigured() || !online()) return;
    if (!local.lastSync || Date.now() - local.lastSync >= 10000) syncNow();
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(syncOnResume, 400); });
  window.addEventListener('focus', () => setTimeout(syncOnResume, 600));
  window.addEventListener('online', () => setTimeout(() => syncNow(), 1500));
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { if (isConfigured()) syncNow(); }, 2500));

  function refreshSyncBadges() {
    document.querySelectorAll('[data-sync-badge]').forEach(el => { el.innerHTML = syncBadgeHtml(); });
  }
  function syncBadgeHtml() {
    if (!isConfigured()) return '<span class="badge badge-gray" title="Google Sheet not connected">☁ Local</span>';
    if (syncState.status === 'syncing') return '<span class="badge badge-blue">⟳ Syncing</span>';
    if (!online()) return '<span class="badge badge-amber">📶 Offline</span>';
    if (syncState.status === 'error') return `<span class="badge badge-red" title="${escapeHtml(syncState.lastError)}">⚠ Sync error</span>`;
    const n = dirtyCount();
    return n ? `<span class="badge badge-amber">⟳ ${n} pending</span>` : '<span class="badge badge-emerald">● Synced</span>';
  }
  window.syncBadgeHtml = syncBadgeHtml;
  window.isUploadingNow = () => uploading || (uploads.length + memoryOnly.length > 0);
  function syncTimesHtml() {
    if (!isConfigured()) return '☁ Local only · Google Sheet not connected';
    const lastTxt = local.lastSync ? fmtISTShort(local.lastSync) : 'Never';
    if (!appData.settings.autoSync) return `✓ Last sync: <b>${lastTxt}</b> · Auto sync OFF`;
    const iv = getSyncIntervalMs();
    const nextAt = (local.lastSync || Date.now()) + iv;
    const remSec = Math.max(0, Math.ceil((nextAt - Date.now()) / 1000));
    const remTxt = remSec >= 60 ? Math.floor(remSec / 60) + 'm ' + (remSec % 60) + 's' : remSec + 's';
    return `✓ Last sync: <b>${lastTxt}</b> · Next: <b>${fmtISTTime(nextAt)}</b> (${remTxt})`;
  }
  window.syncTimesHtml = syncTimesHtml;
  function auditStampIST() {
    const p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return `${p.year}-${p.month}-${p.day}_${String(p.hour).replace(/^24$/, '00')}-${p.minute}-${p.second}`;
  }
  function buildAuditSummary() {
    const T = appData.tasks || [];
    const seen = new Set(), dups = [];
    T.forEach(t => { const k = String(t.TASK_ || '').toUpperCase(); if (k && seen.has(k)) dups.push(k); seen.add(k); });
    const badAtts = (appData.attachments || []).filter(a => a.pendingUpload || a.uploadError).length;
    const sizeKB = Math.round(JSON.stringify(appData).length / 1024);
    return {
      at: Date.now(), day: istYmd(Date.now()),
      totalTasks: T.length,
      openTasks: T.filter(t => !isClosed(t)).length,
      completedTasks: T.filter(t => t.STATUS === 'Completed').length,
      overdueTasks: T.filter(isOverdue).length,
      pendingApproval: T.filter(t => t.APPROVAL_STATUS === 'Pending Approval').length,
      users: (appData.users || []).length,
      attachments: (appData.attachments || []).length,
      interruptedUploads: badAtts,
      chatMessages: (appData.chat || []).length,
      trashCount: (appData.trash || []).length,
      duplicateTaskNos: dups,
      lastTaskSeq: Number(appData.settings.lastTaskSeq || (window.maxTaskSeq ? window.maxTaskSeq() : 299)),
      storageKB: sizeKB,
      healthy: dups.length === 0 && badAtts === 0
    };
  }
  function buildAuditReportHtml(s, stamp) {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>TASKOO Daily Audit · ${stamp}</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#0f172a}h1{font-size:20px;margin-bottom:4px}.meta{color:#64748b;font-size:13px;margin-bottom:16px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;font-size:13px}th{background:#f1f5f9}.ok{color:#059669;font-weight:700}.warn{color:#dc2626;font-weight:700}</style></head><body>
<h1>🛡 TASKOO Daily System Audit Report</h1>
<div class="meta">Generated: ${fmtIST(s.at)} IST · Folder: Backups/${stamp} · Status: <span class="${s.healthy ? 'ok' : 'warn'}">${s.healthy ? 'HEALTHY (Zero Data Loss)' : 'ATTENTION NEEDED'}</span></div>
<table><tr><th>Metric</th><th>Value</th></tr>
<tr><td>Total Tasks</td><td>${s.totalTasks} (${s.openTasks} open · ${s.completedTasks} completed · ${s.overdueTasks} overdue)</td></tr>
<tr><td>Pending Approval</td><td>${s.pendingApproval}</td></tr>
<tr><td>Highest Task Sequence (Never Repeat)</td><td>LPT-${s.lastTaskSeq}</td></tr>
<tr><td>Duplicate Task Numbers</td><td class="${s.duplicateTaskNos.length ? 'warn' : 'ok'}">${s.duplicateTaskNos.length ? s.duplicateTaskNos.join(', ') : '0 (Clean)'}</td></tr>
<tr><td>Users / Attachments / Chat</td><td>${s.users} users · ${s.attachments} files · ${s.chatMessages} messages</td></tr>
<tr><td>Interrupted / Pending Uploads</td><td class="${s.interruptedUploads ? 'warn' : 'ok'}">${s.interruptedUploads}</td></tr>
<tr><td>Recycle Bin (Recoverable Deleted Tasks)</td><td>${s.trashCount}</td></tr>
<tr><td>Local Storage Size</td><td>${s.storageKB} KB</td></tr>
</table></body></html>`;
  }
  window.runDailyAuditAndBackup = function (manual) {
    const stamp = auditStampIST();
    const folder = 'Backups/' + stamp;
    const summary = buildAuditSummary();
    const reportHtml = buildAuditReportHtml(summary, stamp);
    const backupJson = JSON.stringify({ exportedAt: new Date().toISOString(), appVersion: window.APP_VERSION || '', audit: summary, data: appData }, null, 2);
    local.lastAudit = Object.assign({ folder, stamp }, summary);
    window.saveLocal();
    if (driveConfigured()) {
      queueTextUpload(folder, 'Audit_Report_' + stamp + '.html', reportHtml, 'text/html', { kind: 'audit' });
      queueTextUpload(folder, 'Full_Backup_' + stamp + '.json', backupJson, 'application/json', { kind: 'backup' });
      if (manual && typeof showToast === 'function') showToast('Audit & Backup queued → ' + folder + ' ✓', 'success');
    } else if (manual) {
      downloadFile('Audit_Report_' + stamp + '.html', reportHtml, 'text/html');
      downloadFile('Full_Backup_' + stamp + '.json', backupJson, 'application/json');
      if (typeof showToast === 'function') showToast('Audit & Backup downloaded locally ✓', 'success');
    }
    return { folder, summary };
  };
  function maybeAutoDailyAudit() {
    if (!driveConfigured() || !online()) return;
    const today = istYmd(Date.now());
    if (local.lastAudit && local.lastAudit.day === today) return;
    window.runDailyAuditAndBackup(false);
  }
  setTimeout(maybeAutoDailyAudit, 8000);
  setInterval(maybeAutoDailyAudit, 3600000);
  const _origRefreshBadges = refreshSyncBadges;
  refreshSyncBadges = function () {
    _origRefreshBadges();
    document.querySelectorAll('[data-sync-times]').forEach(el => { el.innerHTML = syncTimesHtml(); });
  };
  setInterval(() => {
    document.querySelectorAll('[data-sync-times]').forEach(el => { el.innerHTML = syncTimesHtml(); });
  }, 5000);
  window.refreshSyncBadges = refreshSyncBadges;

  /* ---------------------------------------------------------------------------
     5. DRIVE UPLOADS (queue survives app restarts for small files)
     --------------------------------------------------------------------------- */
  let uploads = [];
  try { uploads = JSON.parse(localStorage.getItem(UPLOAD_KEY) || '[]') || []; } catch (e) { uploads = []; }
  const memoryOnly = []; // large files that do not fit in storage: kept until the app closes
  function saveUploads() {
    try { localStorage.setItem(UPLOAD_KEY, JSON.stringify(uploads)); }
    catch (e) {
      // storage full -> keep the newest item in memory only
      const last = uploads.pop(); if (last) memoryOnly.push(last);
      try { localStorage.setItem(UPLOAD_KEY, JSON.stringify(uploads)); } catch (e2) {}
    }
  }
  /** Bytes of a file that is still waiting for its Drive upload (used for WhatsApp sharing). */
  /** Drops a file that was deleted before its Drive upload finished. */
  window.cancelUploadOf = attId => {
    const hit = u => u.target && u.target.id === attId;
    const n = uploads.length; uploads = uploads.filter(u => !hit(u)); if (uploads.length !== n) saveUploads();
    for (let i = memoryOnly.length - 1; i >= 0; i--) if (hit(memoryOnly[i])) memoryOnly.splice(i, 1);
  };
  /** v9.3.1: drops every task file still waiting for upload (user chose "Cancel upload & Exit"). Backups/audits stay queued. */
  window.cancelTaskUploads = () => {
    const isTaskFile = u => u.target && (u.target.kind === 'attachment' || u.target.kind === 'proof');
    const ids = uploads.concat(memoryOnly).filter(isTaskFile).map(u => u.target.id);
    uploads = uploads.filter(u => !isTaskFile(u)); saveUploads();
    for (let i = memoryOnly.length - 1; i >= 0; i--) if (isTaskFile(memoryOnly[i])) memoryOnly.splice(i, 1);
    const gone = (appData.attachments || []).filter(a => ids.includes(a.id) && !a.driveFileId);
    if (gone.length) {
      appData.attachments = appData.attachments.filter(a => !gone.includes(a));
      gone.forEach(a => { const t = appData.tasks.find(x => x.TASK_ID === a.taskId); if (t && typeof addTaskHistory === 'function') addTaskHistory(t, 'DELETED', 'Upload cancelled: ' + (a.title || a.name || 'file'), {}); });
      if (typeof addLog === 'function') addLog('DELETED', 'Upload cancelled: ' + gone.length + ' file(s)');
      window.saveData();
    }
    return gone.length;
  };
  window.pendingUploadOf = attId => uploads.concat(memoryOnly).find(u => u.target && u.target.id === attId) || null;
  function queueUpload(item) {
    item.id = item.id || 'UP-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    item.queuedAt = Date.now();
    if (item.data && item.data.length > 2500000) memoryOnly.push(item); else { uploads.push(item); saveUploads(); }
    setTimeout(processUploads, 300);
    return item.id;
  }
  function queueTextUpload(folder, name, text, mime, target) {
    const b64 = btoa(unescape(encodeURIComponent(text)));
    return queueUpload({ folder, name, mime: mime || 'text/plain', data: b64, target });
  }
  window.queueUpload = queueUpload; window.queueTextUpload = queueTextUpload;
  window.pendingUploadCount = () => uploads.length + memoryOnly.length;

  let uploading = false;
  function processUploads() {
    if (uploading || !driveConfigured() || !online()) return Promise.resolve();
    if (appData.settings.wifiOnly && !onWifi()) return Promise.resolve();
    const all = uploads.concat(memoryOnly);
    if (!all.length) return Promise.resolve();
    uploading = true;
    function refreshUploadUi() {
      try {
        refreshSyncBadges();
        const openPanel = document.querySelector('#modal-root [data-panel]');
        if (openPanel && state.screen === 'details' && typeof window.renderPageDetails === 'function') {
          window.renderPageDetails();
          if (typeof window.refreshTaskPanel === 'function') window.refreshTaskPanel();
        } else if (!document.querySelector('#modal-root .modal-box') && !(window.isTyping && window.isTyping())) {
          if (typeof render === 'function') render();
        }
      } catch (e) {}
    }
    const attempted = new Set();
    const next = () => {
      const item = uploads.find(u => !attempted.has(u.id)) || memoryOnly.find(u => !attempted.has(u.id));
      if (!item) return Promise.resolve();
      attempted.add(item.id);
      return callScript({ action: 'upload', folder: item.folder, name: item.name, mimeType: item.mime, base64: item.data, taskId: item.taskId || '' })
        .then(res => {
          applyUploadResult(item, res);
          const i = uploads.indexOf(item); if (i >= 0) { uploads.splice(i, 1); saveUploads(); }
          const j = memoryOnly.indexOf(item); if (j >= 0) memoryOnly.splice(j, 1);
          refreshUploadUi();
          return next();
        })
        .catch(err => {
          item.attempts = (item.attempts || 0) + 1;
          item.lastError = err && err.message ? err.message : String(err);
          syncState.lastError = 'Upload (' + (item.name || 'file') + '): ' + item.lastError;
          const tg = item.target || {};
          const att = (tg.kind === 'attachment' || tg.kind === 'proof') ? appData.attachments.find(x => x.id === tg.id) : null;
          if (att) {
            att.uploadError = item.lastError;
            if (item.attempts >= 5) {
              att.pendingUpload = false;
              att.meta = 'Upload failed · ' + item.lastError;
              if (typeof showToast === 'function') showToast('Upload failed (' + (att.title || 'file') + '): ' + item.lastError, 'error');
            }
            saveData();
          }
          const i = uploads.indexOf(item);
          if (i >= 0) {
            uploads.splice(i, 1);
            if (item.attempts < 5) uploads.push(item);
            saveUploads();
          }
          const j = memoryOnly.indexOf(item);
          if (j >= 0) {
            memoryOnly.splice(j, 1);
            if (item.attempts < 5) memoryOnly.push(item);
          }
          refreshUploadUi();
          return next();
        });
    };
    return next().finally(() => {
      uploading = false;
      refreshUploadUi();
      if (uploads.some(u => !attempted.has(u.id)) || memoryOnly.some(u => !attempted.has(u.id))) {
        setTimeout(processUploads, 250);
      } else if (uploads.length || memoryOnly.length) {
        setTimeout(processUploads, 4000);
      }
    });
  }
  window.processUploads = processUploads;
  window.retryPendingUploads = function () { uploads.concat(memoryOnly).forEach(u => { u.attempts = 0; }); if (uploading) return; processUploads(); };
  function applyUploadResult(item, res) {
    const tg = item.target || {};
    if (tg.kind === 'attachment' || tg.kind === 'proof') {
      const a = appData.attachments.find(x => x.id === tg.id);
      if (a) { a.driveFileId = res.id; a.url = window.drivePreviewUrl(res.id) || res.url; a.viewUrl = res.viewUrl || ''; if (res.name) a.title = res.name; a.mime = a.mime || item.mime; a.pendingUpload = false; a.uploadError = ''; a.localPreview = undefined; a.meta = `${a.type} • Uploaded to Drive • ${fmtISTShort(Date.now())}`;
        // an empty Google Drive Link field gets the first uploaded file's link (all links are listed under the field)
        const t = tg.kind === 'attachment' && appData.tasks.find(x => x.TASK_ID === a.taskId);
        if (t && !String(t.ATT_GOOGLE_LINK || '').trim()) { t.ATT_GOOGLE_LINK = a.url; t.updatedAt = Date.now(); }
      }
    } else if (tg.kind === 'field') {
      const t = appData.tasks.find(x => x.TASK_ID === tg.id);
      const link = (res.id && window.drivePreviewUrl(res.id)) || res.url;
      if (t) t[tg.key] = link;
      const r = appData.formRecords.find(x => x.id === tg.id);
      if (r) { r.values = r.values || {}; r.values[tg.key] = link; }
    } else if (tg.kind === 'formVersion') {
      const v = appData.formVersions.find(x => x.id === tg.id);
      if (v) v.driveUrl = res.url;
    } else if (tg.kind === 'backup') {
      local.lastBackup = { at: Date.now(), url: res.url, size: item.data.length * 0.75 };
      window.saveLocal();
    }
    saveData();
  }

  /** Reads a File, compresses images, enforces the max size, returns {name,mime,data(base64)} */
  function readFileForUpload(file, opts) {
    opts = opts || {};
    const maxMB = Number(appData.settings.maxFileMB || 25);
    if (file.size > maxMB * 1048576) return Promise.reject(new Error(`File is larger than ${maxMB} MB`));
    const isImg = /^image\/(jpeg|png|webp)/.test(file.type);
    if (isImg && (appData.settings.compressPhotos || opts.forceCompress)) {
      return new Promise((res, rej) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          const max = 1600; let w = img.naturalWidth, h = img.naturalHeight;
          if (Math.max(w, h) > max) { const s = max / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          const dataUrl = c.toDataURL('image/jpeg', 0.72);
          res({ name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: dataUrl.split(',')[1], preview: c.toDataURL('image/jpeg', 0.35) });
        };
        img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read image')); };
        img.src = url;
      });
    }
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res({ name: file.name, mime: file.type || 'application/octet-stream', data: String(r.result).split(',')[1] });
      r.onerror = () => rej(new Error('Could not read file'));
      r.readAsDataURL(file);
    });
  }
  window.readFileForUpload = readFileForUpload;
  window.isDriveConfigured = () => driveConfigured();
  window.uploadFileDirectToDrive = function (file, folder, nameHint, taskId) {
    return readFileForUpload(file, { forceCompress: true }).then(info => {
      const ext = (info.name.match(/\.[A-Za-z0-9]{1,6}$/) || [''])[0];
      const base = (nameHint || info.name.replace(/\.[A-Za-z0-9]{1,6}$/, '')).replace(/[\/:*?"<>|]+/g, '-');
      const finalName = ext && !base.toLowerCase().endsWith(ext.toLowerCase()) ? base + ext : base;
      const attempt = n => callScript({ action: 'upload', folder: folder || 'Task Attachments', name: finalName, mimeType: info.mime, base64: info.data, taskId: taskId || '' })
        .then(res => {
          if (!res || (!res.id && !res.url)) throw new Error('Invalid Drive response');
          return {
            id: res.id || '',
            url: (res.id && window.drivePreviewUrl(res.id)) || res.url || '',
            viewUrl: res.viewUrl || '',
            name: res.name || finalName,
            mime: info.mime,
            originalName: file.name
          };
        })
        .catch(err => {
          if (n < 3) return new Promise(r => setTimeout(r, 1200)).then(() => attempt(n + 1));
          throw err;
        });
      return attempt(1);
    });
  };

  /** Drive link that opens the file's preview: https://drive.google.com/file/d/<id>/preview */
  window.drivePreviewUrl = function (idOrUrl) {
    const s = String(idOrUrl || '');
    const m = s.match(/\/file\/d\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/) || s.match(/^([\w-]{20,})$/);
    return m ? 'https://drive.google.com/file/d/' + m[1] + '/preview' : '';
  };
  /** File name for a task upload: <TaskID>_<yyyy-mm-dd>_<HH-mm-ss>.<ext> (IST); a 2nd file in the same second gets _2 … */
  let lastStamp = '', stampSeq = 0;
  window.taskFileName = function (task, origName, tag) {
    const p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    const stamp = `${p.year}-${p.month}-${p.day}_${String(p.hour).replace(/^24$/, '00')}-${p.minute}-${p.second}`;
    stampSeq = stamp === lastStamp ? stampSeq + 1 : 1; lastStamp = stamp;
    const ext = (String(origName || '').match(/\.([A-Za-z0-9]{1,6})$/) || [, 'bin'])[1].toLowerCase();
    const code = String(task.TASK_ || task.TASK_ID || 'TASK').replace(/[^\w-]+/g, '-');
    return `${code}${tag ? '_' + tag : ''}_${stamp}${stampSeq > 1 ? '_' + stampSeq : ''}.${ext}`;
  };

  /** Adds an attachment record for a task and uploads the file straight into the Drive folder (no per-task folder). */
  window.attachFileToTask = function (task, file, type, folderRoot) {
    return readFileForUpload(file).then(f => {
      const isProof = type === 'Completion Proof';
      const name = window.taskFileName(task, f.name, isProof ? 'PROOF' : '');
      const a = {
        id: 'AT-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), taskId: task.TASK_ID, taskCode: task.TASK_, group: task.GROUP,
        owner: getCurrentUser().fullName, type: type || 'Files', title: name, originalName: f.name, mime: f.mime, url: '', pendingUpload: true, addedAt: Date.now(),
        localPreview: f.preview || (/^image\//.test(f.mime) && f.data.length < 150000 ? 'data:' + f.mime + ';base64,' + f.data : undefined),
        meta: `${type || 'Files'} • Waiting for Drive upload`
      };
      appData.attachments.unshift(a);
      queueUpload({ folder: folderRoot || (isProof ? 'Completion Proof Photos' : 'Task Attachments'), taskId: task.TASK_ || task.TASK_ID, name, mime: f.mime, data: f.data, target: { kind: isProof ? 'proof' : 'attachment', id: a.id } });
      saveData();
      if (!driveConfigured()) showToast('Saved offline. It will upload when Google Drive is connected.', 'info');
      return a;
    });
  };

  /* ---------------------------------------------------------------------------
     6. FILE SAVE / PRINT ON ANDROID
     --------------------------------------------------------------------------- */
  const _origDownload = window.downloadFile;
  window.downloadFile = function (filename, content, mime) {
    if (window.AndroidBridge && AndroidBridge.saveFile) {
      try {
        const b64 = btoa(unescape(encodeURIComponent(content)));
        const where = AndroidBridge.saveFile(filename, b64, mime || 'text/plain');
        if (/^ERROR:/.test(where || '')) throw new Error(where.slice(6).trim());
        showToast(where ? 'Saved to ' + where : 'Saved ' + filename, 'success');
      } catch (e) { showToast('Could not save file: ' + e.message, 'error'); }
    } else {
      _origDownload(filename, content, mime);
    }
    if (driveConfigured() && /\.(csv|json)$/i.test(filename) && !/backup/i.test(filename)) {
      queueTextUpload('Exports', filename.replace(/(\.\w+)$/, ' ' + istYmd(Date.now()) + '$1'), content, mime);
    }
  };

  /* ---------------------------------------------------------------------------
     7. CONNECTION ACTIONS (used by the Settings screen)
     --------------------------------------------------------------------------- */
  window.testConnection = function () {
    return callScript({ action: 'ping' }).then(res => {
      local.account = res.email || '';
      local.folderName = res.folderName || '';
      local.folderUrl = res.folderUrl || '';
      if (res.folders) local.folders = res.folders;
      Object.keys(res.files || {}).forEach(n => { local.files[n] = res.files[n].url; local.tabCounts[n] = res.files[n].rows; });
      window.saveLocal();
      return res;
    });
  };
  window.setupGoogle = function () {
    return callScript({ action: 'setup', backupHour: Number(appData.settings.backupHour || 23), keepDays: Number(appData.settings.keepBackupDays || 30), autoBackup: !!appData.settings.autoBackup })
      .then(res => { local.folders = res.folders || {}; local.folderUrl = res.folderUrl || local.folderUrl; local.folderName = res.folderName || local.folderName; window.saveLocal(); return syncNow({ full: true }).then(() => res); });
  };
  window.backupNow = function () {
    const json = JSON.stringify(Object.assign({ type: 'ambika-backup', version: window.APP_VERSION, savedAt: fmtIST(Date.now()) + ' IST' }, { data: appData }), null, 1);
    if (!driveConfigured()) { downloadFile('taskoo-backup-' + istYmd(Date.now()) + '.json', json, 'application/json'); return Promise.resolve(); }
    // Code.gs packs taskoo-data.json + a CSV of every Sheet file into one ZIP in Drive › Backups
    return callScript({ action: 'backup', content: json, keepDays: Number(appData.settings.keepBackupDays || 30) })
      .then(res => { local.lastBackup = { at: Date.now(), url: res.url, name: res.name, size: res.size || json.length }; window.saveLocal(); return res; });
  };
  window.listDriveBackups = function () { return callScript({ action: 'backups' }).then(r => r.backups || []); };
  window.fetchDriveBackup = function (id) { return callScript({ action: 'restore', id }).then(r => r.content);
  };
  // Daily automatic JSON backup from the app (the Apps Script also copies the whole Sheet daily)
  setInterval(() => {
    const s = appData.settings;
    if (!s.autoBackup || !driveConfigured() || !isFullAccess()) return;
    const now = Date.now();
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date(now));
    if (Number(p) < Number(s.backupHour || 23)) return;
    if (local.lastBackup && istYmd(local.lastBackup.at) === istYmd(now)) return;
    window.backupNow().catch(() => {});
  }, 10 * 60000);
})();
