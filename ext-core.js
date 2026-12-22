/* =============================================================================
   TASKOO Task Management — v8 extension: CORE
   IST time, data migration, automatic task history, visibility rules,
   recurring tasks, reminders & escalation, password hashing.
   Loaded after the main inline script; overrides some of its global functions.
   ============================================================================= */
(function () {
  'use strict';

  const APP_VERSION = window.TASKOO_VERSION || '9.0.3';
  window.APP_VERSION = APP_VERSION;
  const IST = 'Asia/Kolkata';
  const LOCAL_KEY = 'ambika_local_v1';
  const NATIVE = !!(window.AndroidBridge) || /[?&]native=1/.test(location.search);
  window.IS_NATIVE = NATIVE;

  /* ---------------------------------------------------------------------------
     1. IST DATE/TIME HELPERS
     --------------------------------------------------------------------------- */
  const fmtParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: true, weekday: 'short'
  });
  function istParts(ms) {
    const o = {};
    fmtParts.formatToParts(new Date(ms)).forEach(p => { o[p.type] = p.value; });
    o.dayPeriod = String(o.dayPeriod || '').toUpperCase();
    return o;
  }
  function toMs(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return v;
    const n = Date.parse(v);
    return isNaN(n) ? null : n;
  }
  /** "04/12/2026 · 09:30 AM" */
  function fmtIST(v) {
    const ms = toMs(v); if (ms === null) return '—';
    const p = istParts(ms);
    return `${p.day}/${p.month}/${p.year} · ${p.hour}:${p.minute} ${p.dayPeriod}`;
  }
  /** "04/12 09:30 AM" */
  function fmtISTShort(v) {
    const ms = toMs(v); if (ms === null) return '—';
    const p = istParts(ms);
    return `${p.day}/${p.month} ${p.hour}:${p.minute} ${p.dayPeriod}`;
  }
  function fmtISTTime(v) {
    const ms = toMs(v); if (ms === null) return '—';
    const p = istParts(ms);
    return `${p.hour}:${p.minute} ${p.dayPeriod}`;
  }
  function fmtISTDay(v) {
    const ms = toMs(v); if (ms === null) return '—';
    const p = istParts(ms);
    return `${p.weekday} ${p.day}/${p.month}/${p.year}`;
  }
  const ymdFmt = new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' });
  const hmFmt = new Intl.DateTimeFormat('en-GB', { timeZone: IST, hour: '2-digit', minute: '2-digit', hour12: false });
  function istYmd(ms) { return ymdFmt.format(new Date(ms)); }
  function istHm(ms) { return hmFmt.format(new Date(ms)).replace(/^24:/, '00:'); }
  function istToMs(ymd, hm) {
    if (!ymd) return null;
    const t = /^\d{2}:\d{2}/.test(hm || '') ? hm.slice(0, 5) : '00:00';
    const n = Date.parse(`${ymd}T${t}:00+05:30`);
    return isNaN(n) ? null : n;
  }
  function relTime(ms) {
    const d = Date.now() - ms, a = Math.abs(d);
    const m = Math.round(a / 60000), h = Math.round(a / 3600000), dd = Math.round(a / 86400000);
    const s = a < 3600000 ? `${m}m` : a < 86400000 ? `${h}h` : `${dd}d`;
    return d >= 0 ? `${s} ago` : `in ${s}`;
  }
  Object.assign(window, { fmtIST, fmtISTShort, fmtISTTime, fmtISTDay, istYmd, istHm, istToMs, relTime, toMs });

  // Day arithmetic on YYYY-MM-DD strings (calendar days, timezone independent)
  function dayNum(ymd) { const [y, m, d] = ymd.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
  function fromDayNum(n) { const d = new Date(n * 86400000); return d.toISOString().slice(0, 10); }
  function dowOf(ymd) { return (dayNum(ymd) + 4) % 7; } // 0 = Sunday
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  window.dayNum = dayNum; window.fromDayNum = fromDayNum; window.dowOf = dowOf;

  // Override the original label helper so every new log uses IST.
  window.nowLabel = function () { return fmtIST(Date.now()) + ' IST'; };

  /* ---------------------------------------------------------------------------
     2. SHA-256 (works on file:// where crypto.subtle is unavailable)
     --------------------------------------------------------------------------- */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    const utf8 = unescape(encodeURIComponent(ascii));
    const words = []; const len = utf8.length * 8;
    const hash = [], k = [];
    let primeCounter = 0; const isComposite = {};
    for (let c = 2; primeCounter < 64; c++) {
      if (!isComposite[c]) {
        for (let i = 0; i < 313; i += c) isComposite[i] = c;
        hash[primeCounter] = (Math.pow(c, .5) * 4294967296) | 0;
        k[primeCounter++] = (Math.pow(c, 1 / 3) * 4294967296) | 0;
      }
    }
    let s = utf8 + '\x80';
    while (s.length % 64 - 56) s += '\x00';
    for (let i = 0; i < s.length; i++) {
      const j = s.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((len / Math.pow(2, 32)) | 0);
    words[words.length] = (len | 0);
    let H = hash.slice(0, 8);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16); const old = H;
      H = H.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = H[0], e = H[4];
        const t1 = H[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & H[5]) ^ ((~e) & H[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
        H = [(t1 + t2) | 0].concat(H); H[4] = (H[4] + t1) | 0; H.length = 8;
      }
      for (let i = 0; i < 8; i++) H[i] = (H[i] + old[i]) | 0;
    }
    let out = '';
    for (let i = 0; i < 8; i++) for (let j = 3; j + 1; j--) { const b = (H[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
    return out;
  }
  /* v9.6.0 SECURITY: passwords are stored as PBKDF2-HMAC-SHA256 (100,000 rounds, random salt per user).
     Old SHA-256 hashes still work and are upgraded to PBKDF2 at the next successful sign-in. */
  function legacyHash(username, password) { return sha256('ambika:' + String(username).toLowerCase() + ':' + String(password)); }
  const SHA_K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const SHA_IV = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  function shaBlock(H, W) {
    for (let i = 16; i < 64; i++) {
      const x = W[i - 15], y = W[i - 2];
      W[i] = (W[i - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + W[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
    }
    let a = H[0] | 0, b = H[1] | 0, c = H[2] | 0, d = H[3] | 0, e = H[4] | 0, f = H[5] | 0, g = H[6] | 0, h = H[7] | 0;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + SHA_K[i] + W[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  function shaRun(init, prefixLen, bytes) { // hash `bytes` after `prefixLen` (multiple of 64) already-compressed bytes
    const H = new Uint32Array(init), W = new Uint32Array(64);
    const padLen = ((bytes.length + 9 + 63) >> 6) << 6; const buf = new Uint8Array(padLen); buf.set(bytes); buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer); const bits = (prefixLen + bytes.length) * 8;
    dv.setUint32(padLen - 4, bits >>> 0); dv.setUint32(padLen - 8, Math.floor(bits / 4294967296));
    for (let o = 0; o < padLen; o += 64) { for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4); shaBlock(H, W); }
    return H;
  }
  const wordsToBytes = w => { const b = new Uint8Array(w.length * 4); const dv = new DataView(b.buffer); w.forEach((x, i) => dv.setUint32(i * 4, x)); return b; };
  const toHex = b => Array.from(b, x => (x < 16 ? '0' : '') + x.toString(16)).join('');
  const fromHex = h => new Uint8Array((String(h).match(/../g) || []).map(x => parseInt(x, 16)));
  function pbkdf2Hex(password, salt, iter) {
    let key = new TextEncoder().encode(String(password));
    if (key.length > 64) key = wordsToBytes(shaRun(SHA_IV, 0, key));
    const W = new Uint32Array(64), IS = new Uint32Array(SHA_IV), OS = new Uint32Array(SHA_IV);
    const pad = (st, x) => { const blk = new Uint8Array(64); blk.set(key); for (let i = 0; i < 64; i++) blk[i] ^= x; const dv = new DataView(blk.buffer); for (let i = 0; i < 16; i++) W[i] = dv.getUint32(i * 4); shaBlock(st, W); };
    pad(IS, 0x36); pad(OS, 0x5c);
    const msg = new Uint8Array(salt.length + 4); msg.set(salt); msg[salt.length + 3] = 1;
    const u = shaRun(OS, 64, wordsToBytes(shaRun(IS, 64, msg)));
    const T = new Uint32Array(u), H = new Uint32Array(8);
    for (let n = 1; n < iter; n++) {
      H.set(IS); for (let i = 0; i < 8; i++) W[i] = u[i]; W[8] = 0x80000000; W.fill(0, 9, 15); W[15] = 768; shaBlock(H, W);
      u.set(OS); for (let i = 0; i < 8; i++) W[i] = H[i]; W[8] = 0x80000000; W.fill(0, 9, 15); W[15] = 768; shaBlock(u, W);
      for (let i = 0; i < 8; i++) T[i] ^= u[i];
    }
    return toHex(wordsToBytes(T));
  }
  const PW_ITER = 100000;
  function makePassHash(password) {
    const salt = new Uint8Array(16); crypto.getRandomValues(salt);
    return 'pbkdf2$' + PW_ITER + '$' + toHex(salt) + '$' + pbkdf2Hex(password, salt, PW_ITER);
  }
  const isNewHash = h => /^pbkdf2\$\d+\$[0-9a-f]+\$[0-9a-f]{64}$/.test(String(h || ''));
  function checkHash(u, password) {
    if (!u || !u.passHash) return false;
    if (isNewHash(u.passHash)) { const p = u.passHash.split('$'); return pbkdf2Hex(password, fromHex(p[2]), Number(p[1])) === p[3]; }
    return u.passHash === legacyHash(pwName(u), password);
  }
  /** checks the password; an old-format hash is upgraded on success (same password, nothing else changes) */
  function verifyPassword(u, password) {
    if (!checkHash(u, password)) return false;
    if (!isNewHash(u.passHash)) { u.passHash = makePassHash(password); u.pwWeak = String(password) === '1234'; delete u.pwName; u.updatedAt = Date.now(); }
    return true;
  }
  /** sets a new password (bumps pwVer so other signed-in devices are signed out) */
  function setPassword(u, password) { u.passHash = makePassHash(password); u.pwWeak = String(password) === '1234'; delete u.pwName; u.pwVer = (Number(u.pwVer) || 0) + 1; u.pwAt = Date.now(); u.updatedAt = Date.now(); }
  /** still on the default password 1234? (no slow hashing for new-format hashes) */
  function isDefaultPw(u) { if (!u || !u.passHash) return false; return isNewHash(u.passHash) ? u.pwWeak === true : u.passHash === legacyHash(pwName(u), '1234'); }
  function hashPassword(username, password) { return makePassHash(password); }
  Object.assign(window, { makePassHash, verifyPassword, setPassword, isDefaultPw, pbkdf2Hex, isNewPassHash: isNewHash });
  /** v9.3.0: name the password hash was made with (stays the old username after a username rename) */
  /** WhatsApp link (wa.me, as before v9.5.3) */
  function waHref(phone, text) {
    const p = String(phone || '').replace(/\D/g, '');
    return 'https://wa.me/' + p + '?text=' + encodeURIComponent(String(text || ''));
  }
  window.taskooWaHref = waHref;
  function pwName(u) { return (u && (u.pwName || u.username)) || ''; }
  window.pwName = pwName;
  window.sha256 = sha256; window.hashPassword = hashPassword;
  function quickHash(str) { // fast non-crypto hash for change detection
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36) + ':' + str.length;
  }
  window.quickHash = quickHash;

  /* ---------------------------------------------------------------------------
     3. DEVICE-LOCAL STATE (connection, session, sync bookkeeping)
     --------------------------------------------------------------------------- */
  const local = (() => {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') || {}; } catch (e) { return {}; }
  })();
  local.conn = Object.assign({ sheetUrl: '', driveUrl: '', scriptUrl: '', apiKey: '' }, local.conn || {});
  local.hashes = local.hashes || {};
  local.notified = local.notified || {};
  local.folders = local.folders || {};
  local.tabCounts = local.tabCounts || {};
  local.syncedHeaders = local.syncedHeaders || {};
  local.tableVersions = local.tableVersions || {};
  local.files = local.files || {};
  window.localState = local;
  window.saveLocal = function () { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(local)); } catch (e) {} };

  /* ---------------------------------------------------------------------------
     4. DATA MIGRATION (v7 -> v8)
     --------------------------------------------------------------------------- */
  const DEFAULT_SETTINGS = {
    autoSync: true, syncMinutes: 5, syncSeconds: 60, bgSync: true, syncOnSave: true,
    autoTab: true, autoColumn: true, renameHeader: true,
    maxFileMB: 25, compressPhotos: true, autoBackup: true, backupHour: 23, keepBackupDays: 30, wifiOnly: false,
    remind1Day: true, remind1Hour: true, remindOverdue4h: false, escalateHours: 24,
    requireDeadlineReason: true, requireCompletionRemark: true, requireCompletionPhoto: false,
    defaultDueTime: '18:00', demoMode: false, sessionDays: 30
  };
  appData.settings = Object.assign({}, DEFAULT_SETTINGS, appData.settings || {});
  appData.taskHistory = appData.taskHistory || [];
  appData.recurrences = appData.recurrences || [];
  if (!Array.isArray(appData.trash)) appData.trash = [];
  function maxTaskSeq() {
    let m = Number(appData.settings.lastTaskSeq || 299);
    const scan = code => { const x = String(code || '').match(/LPT-(\d+)/i); if (x) m = Math.max(m, Number(x[1])); };
    (appData.tasks || []).forEach(t => scan(t.TASK_));
    (appData.trash || []).forEach(tr => scan(tr.task && tr.task.TASK_));
    (appData.taskHistory || []).forEach(h => scan(h.taskCode));
    return m;
  }
  window.maxTaskSeq = maxTaskSeq;
  window.nextTaskCode = function () { return 'LPT-' + (maxTaskSeq() + 1); };
  appData.formVersions = appData.formVersions || [];
  appData.formRecords = appData.formRecords || [];
  appData.notifications = appData.notifications || [];
  appData.timelineHistory = appData.timelineHistory || [];
  appData.reminderHistory = appData.reminderHistory || [];
  appData.devices = appData.devices || [];
  appData.alertLog = appData.alertLog || [];
  appData.chat = appData.chat || [];

  function migrate() {
    const now = Date.now();
    const pf = getPrimaryForm();
    if (pf) {
      const has = k => pf.fields.some(f => f.key === k);
      const idxOf = k => pf.fields.findIndex(f => f.key === k);
      if (!has('PRIORITY')) {
        const at = idxOf('STATUS');
        pf.fields.splice(at >= 0 ? at + 1 : pf.fields.length, 0,
          { id: 'F-PRIORITY', key: 'PRIORITY', label: 'Priority', type: 'select', options: 'Low,Medium,High,Urgent', defaultValue: 'Medium', required: false, show: true });
      }
      if (!has('DUE_TIME')) {
        const at = idxOf('TIMELINE');
        pf.fields.splice(at >= 0 ? at + 1 : pf.fields.length, 0,
          { id: 'F-DUE_TIME', key: 'DUE_TIME', label: 'Due Time (IST)', type: 'time', defaultValue: appData.settings.defaultDueTime, required: false, show: true });
      }
      const tl = pf.fields.find(f => f.key === 'TIMELINE');
      if (tl && tl.label === 'Timeline Date') tl.label = 'Due Date';
    }
    appData.forms.forEach(f => {
      if (!f.isPrimary && !f.sheetTab) f.sheetTab = makeTabName(f.name, f.id);
      if (!f.createdAt) f.createdAt = now;
    });
    // Users: hash passwords, department access, ensure ids
    appData.users.forEach(u => {
      if (u.password !== undefined) { u.passHash = makePassHash(u.password); u.pwWeak = String(u.password) === '1234'; delete u.password; }
      if (!Array.isArray(u.deptAccess)) {
        if (u.role === 'HOD') u.deptAccess = [u.group].filter(g => g && g !== 'ALL');
        else if (u.role === 'Main Group') u.deptAccess = allGroups();
        else u.deptAccess = [];
      }
    });
    // Tasks: timestamps + synthesized history for old data
    appData.tasks.forEach(t => {
      t.createdAt = Number(t.createdAt || now);
      if (!t.assignedAt) t.assignedAt = t.createdAt;
      if (!t.PRIORITY) t.PRIORITY = 'Medium';
      if (t.TIMELINE && !t.DUE_TIME) t.DUE_TIME = appData.settings.defaultDueTime;
      if (t.STATUS === 'Completed' && !t.completedAt) t.completedAt = t.createdAt;
      if (!appData.taskHistory.some(h => h.taskId === t.TASK_ID)) {
        appData.taskHistory.push(
          { id: 'H-' + t.TASK_ID + '-c', taskId: t.TASK_ID, taskCode: t.TASK_, type: 'CREATED', text: 'Task created', at: t.createdAt, by: t.CREATE_BY || 'Admin' },
          { id: 'H-' + t.TASK_ID + '-a', taskId: t.TASK_ID, taskCode: t.TASK_, type: 'ASSIGNED', text: 'Assigned to ' + (t.ASSIGN_TO || '-'), at: t.assignedAt, by: t.CREATE_BY || 'Admin' }
        );
      }
    });
    // Logs: numeric timestamp for sorting/sync
    appData.logs.forEach((l, i) => { if (!l.at) l.at = now - i * 60000; });
    appData.taskHistory.sort((a, b) => b.at - a.at);
    // Initial layout version for every form
    appData.forms.forEach(f => {
      if (!appData.formVersions.some(v => v.formId === f.id)) {
        appData.formVersions.push({ id: 'FV-' + f.id + '-1', formId: f.id, formName: f.name, version: 1, at: now, by: 'System', note: 'Initial layout', snapshot: JSON.stringify(f) });
      }
    });
  }
  function allGroups() {
    const s = new Set();
    appData.users.forEach(u => { if (u.group && u.group !== 'ALL') s.add(u.group); });
    appData.tasks.forEach(t => { if (t.GROUP) s.add(t.GROUP); });
    const gf = getPrimaryForm() && getPrimaryForm().fields.find(f => f.key === 'GROUP');
    if (gf) String(gf.options || '').split(',').map(x => x.trim()).filter(Boolean).forEach(g => s.add(g));
    return [...s];
  }
  function makeTabName(name, id) {
    const base = 'Form_' + String(name || 'Form').replace(/[^A-Za-z0-9]+/g, '').slice(0, 24);
    const used = new Set(appData.forms.map(f => f.sheetTab).filter(Boolean));
    let n = base || ('Form_' + id); let i = 2;
    while (used.has(n)) n = base + '_' + (i++);
    return n;
  }
  window.allGroups = allGroups; window.makeTabName = makeTabName;
  migrate();

  /* ---------------------------------------------------------------------------
     5. TASK HELPERS
     --------------------------------------------------------------------------- */
  function taskDueMs(t) { return t && t.TIMELINE ? istToMs(t.TIMELINE, t.DUE_TIME || appData.settings.defaultDueTime) : null; }
  function isClosed(t) { return t.STATUS === 'Completed' || t.STATUS === 'CANCEL'; }
  function isOverdue(t) { const d = taskDueMs(t); return !!d && d < Date.now() && !isClosed(t); }
  function revisedCount(t) { return appData.timelineHistory.filter(h => h.taskId === t.TASK_ID).length; }
  function historyOf(id) { return appData.taskHistory.filter(h => h.taskId === id && h.type !== 'RECEIPT_RX').sort((a, b) => b.at - a.at); }
  function lastActivity(t) { return historyOf(t.TASK_ID)[0] || null; }
  function teamName(g) { return g + ' Team'; }
  /** A user's groups: main group + extra groups set in Users › Groups (u.groups). */
  function memberGroups(u) { const out = []; [u && u.group].concat((u && u.groups) || []).forEach(g => { if (g && g !== 'ALL' && !out.includes(g)) out.push(g); }); return out; }
  window.memberGroups = memberGroups;
  /** ASSIGN_TO can hold several names: "Demo User, Demo Manager" (multi-assign). */
  function assigneesOf(t) { return String((t && t.ASSIGN_TO) || '').split(',').map(s => s.trim()).filter(Boolean); }
  function assigneeMatches(t, u) { if (!u) return false; const meN = String(u.fullName || '').trim().toLowerCase(); const gs = memberGroups(u).map(g => teamName(g).trim().toLowerCase()); return assigneesOf(t).some(a => { const al = a.toLowerCase(); return al === meN || gs.includes(al); }); }
  function priorityBadge(p) { return ({ Urgent: 'badge-red', High: 'badge-red', Medium: 'badge-amber', Low: 'badge-gray' })[p] || 'badge-gray'; }
  Object.assign(window, { taskDueMs, isClosed, isOverdue, revisedCount, historyOf, lastActivity, teamName, assigneesOf, assigneeMatches, priorityBadge });

  function hist(t, type, text, extra) {
    extra = extra || {};
    appData.taskHistory.unshift(Object.assign({
      id: 'H-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
      taskId: t.TASK_ID, taskCode: t.TASK_, type, text,
      at: extra.at || Date.now(), by: extra.by || getCurrentUser().fullName
    }, extra.oldValue !== undefined ? { oldValue: extra.oldValue } : {},
       extra.newValue !== undefined ? { newValue: extra.newValue } : {},
       extra.reason ? { reason: extra.reason } : {},
       extra.note ? { note: extra.note } : {}));
    if (appData.taskHistory.length > 8000) appData.taskHistory.length = 8000;
  }
  window.addTaskHistory = hist;

  /* ---------------------------------------------------------------------------
     6. AUTOMATIC CHANGE TRACKING (wraps saveData)
     Every save compares tasks & forms with the last snapshot and records
     created / assigned / status / deadline / field changes with IST time + user.
     --------------------------------------------------------------------------- */
  const TRACK_SKIP = new Set(['TASK_ID', 'TASK_', 'STATUS', 'receipts', 'progressUpdates', 'PROGRESS', 'REVIEW_STATUS', 'APPROVAL_REQ', 'APPROVER', 'APPROVAL_STATUS', 'APPROVED_BY', 'APPROVED_AT', 'APPROVAL_REMARK', 'ASSIGN_TO', 'TIMELINE', 'DUE_TIME', 'createdAt', 'assignedAt', 'startedAt', 'completedAt', 'reminderCount', 'attachments', 'lastReminderAt', 'escalatedAt', 'lastAutoReminderAt', 'scheduledFor', 'recurrenceId', 'COMPLETION_REMARK', 'progress', 'CREATE_BY', 'updatedAt']);
  function snapTasks() { const m = new Map(); appData.tasks.forEach(t => m.set(t.TASK_ID, JSON.parse(JSON.stringify(t)))); return m; }
  function snapForms() { const m = new Map(); appData.forms.forEach(f => m.set(f.id, JSON.stringify(f))); return m; }
  let prevTasks = snapTasks();
  let prevForms = snapForms();
  let inDiff = false;
  const dueKey = t => t.TIMELINE ? `${t.TIMELINE} ${t.DUE_TIME || appData.settings.defaultDueTime}` : '';
  const dueLabel = k => { if (!k) return '—'; const [d, tm] = k.split(' '); return fmtISTShort(istToMs(d, tm)); };

  function diffTasks() {
    const now = Date.now();
    const me = getCurrentUser().fullName;
    const cur = new Set();
    appData.tasks.forEach(t => {
      cur.add(t.TASK_ID);
      const reason = String(t._DEADLINE_REASON || '').trim();
      const by = t._by || me;
      const note = t._createdNote || '';
      const createdIn = String(t._CREATED_AT || '');
      Object.keys(t).forEach(k => { if (k.charAt(0) === '_') delete t[k]; });
      const p = prevTasks.get(t.TASK_ID);
      if (!p) {
        t.createdAt = Number(t.createdAt || now);
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(createdIn)) { const ms = istToMs(createdIn.slice(0, 10), createdIn.slice(11, 16)); if (ms) t.createdAt = ms; }
        // Guarantee Task No never repeats or collides
        const usedCodes = new Set(appData.tasks.filter(x => x !== t).map(x => String(x.TASK_ || '').toUpperCase()));
        (appData.trash || []).forEach(tr => { if (tr.task && tr.task.TASK_) usedCodes.add(String(tr.task.TASK_).toUpperCase()); });
        if (!t.TASK_ || usedCodes.has(String(t.TASK_).toUpperCase())) { t.TASK_ = window.nextTaskCode(); }
        const seqM = String(t.TASK_ || '').match(/LPT-(\d+)/i);
        if (seqM) appData.settings.lastTaskSeq = Math.max(Number(appData.settings.lastTaskSeq || 299), Number(seqM[1]));
        if (!t.assignedAt) t.assignedAt = t.createdAt;
        if (!t.CREATE_BY) t.CREATE_BY = me;
        if (t.TIMELINE && !t.DUE_TIME) t.DUE_TIME = appData.settings.defaultDueTime;
        hist(t, 'CREATED', 'Task created', { by, at: t.createdAt, note });
        if (t.ASSIGN_TO) hist(t, 'ASSIGNED', 'Assigned to ' + t.ASSIGN_TO, { by, at: t.createdAt });
        if (!t.recurrenceId) { if (t.APPROVAL_STATUS === 'Pending Approval' && t.APPROVER) { notifyUser(t.APPROVER, '✅ Approval needed', `By ${by} · For ${t.ASSIGN_TO || '-'}`, t); } else { assigneesOf(t).filter(a => a !== by).forEach(a => notifyUser(a, 'New task assigned', `By ${by}`, t)); } }
        if (t.STATUS === 'In Progress' && !t.startedAt) t.startedAt = now;
        if (t.STATUS === 'Completed' && !t.completedAt) t.completedAt = now;
        t.updatedAt = now;
        return;
      }
      let changed = false;
      if (p.STATUS !== t.STATUS) {
        changed = true;
        let txt = `Status: ${p.STATUS || '-'} → ${t.STATUS}`;
        t.statusAt = now; // v9.5.7: when the status last changed (a stale device cannot undo a newer status)
        if (t.STATUS === 'In Progress' && !t.startedAt) { t.startedAt = now; txt += ' · Started'; }
        if (t.STATUS === 'Completed') { t.completedAt = now; } // v9.5.7: no "Completed · Completed"
        if (p.STATUS === 'Completed' && t.STATUS !== 'Completed') { t.completedAt = null; txt += ' · Re-opened'; }
        // v9.5.7: "Verified & Completed" already wrote its own entry — no second one
        const skipH = window.__skipStatusHist && window.__skipStatusHist.delete(t.TASK_ID);
        if (!skipH) hist(t, 'STATUS', txt, { by, oldValue: p.STATUS, newValue: t.STATUS, note: t.STATUS === 'Completed' && t.COMPLETION_REMARK ? 'Remark: ' + t.COMPLETION_REMARK : '' });
        if (t.STATUS === 'Completed') notifyUser(t.CREATE_BY, 'Task completed', `Completed by ${by}`, t);
      }
      if (p.ASSIGN_TO !== t.ASSIGN_TO) {
        changed = true;
        t.assignedAt = now;
        hist(t, 'ASSIGNED', `Reassigned: ${p.ASSIGN_TO || '-'} → ${t.ASSIGN_TO || '-'}`, { by, oldValue: p.ASSIGN_TO, newValue: t.ASSIGN_TO });
        const before = assigneesOf(p);
        assigneesOf(t).filter(a => !before.includes(a)).forEach(a => notifyUser(a, 'New task assigned', `By ${by}`, t));
      }
      const pd = dueKey(p), nd = dueKey(t);
      if (pd !== nd) {
        changed = true;
        if (pd) {
          appData.timelineHistory.unshift({ id: 'TL-' + now + '-' + Math.random().toString(36).slice(2, 6), taskId: t.TASK_ID, taskCode: t.TASK_, oldDate: pd, newDate: nd, changedBy: by, changedAt: new Date(now).toISOString(), reason });
          hist(t, 'DEADLINE', 'Deadline revised', { by, oldValue: dueLabel(pd), newValue: dueLabel(nd), reason });
          appData.logs.unshift({ id: 'LG-' + now + '-' + Math.floor(Math.random() * 999), time: nowLabel(), at: now, user: by, group: getCurrentUser().group, action: 'TIMELINE', detail: `${t.TASK_} deadline ${dueLabel(pd)} → ${dueLabel(nd)}${reason ? ' (' + reason + ')' : ''}` });
        } else {
          hist(t, 'DEADLINE', 'Deadline set', { by, newValue: dueLabel(nd) });
        }
      }
      const fieldsChanged = Object.keys(Object.assign({}, p, t)).filter(k => !TRACK_SKIP.has(k) && k.charAt(0) !== '_' && JSON.stringify(p[k] ?? '') !== JSON.stringify(t[k] ?? ''));
      if (fieldsChanged.length) {
        changed = true;
        const labels = fieldsChanged.map(k => { const f = getPrimaryForm().fields.find(x => x.key === k); return f ? f.label : k; });
        hist(t, 'EDITED', 'Updated: ' + labels.slice(0, 6).join(', ') + (labels.length > 6 ? ' …' : ''), { by });
      }
      if (changed) t.updatedAt = now;
    });
    prevTasks.forEach((p, id) => {
      if (!cur.has(id)) {
        hist(p, 'DELETED', 'Task deleted', {});
        appData.trash = appData.trash || [];
        if (!appData.trash.some(tr => tr.task && tr.task.TASK_ID === id)) {
          appData.trash.unshift({
            id: 'TR-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 5),
            kind: 'task', deletedAt: now, deletedBy: me,
            task: JSON.parse(JSON.stringify(p))
          });
          if (appData.trash.length > 500) appData.trash.length = 500;
        }
      }
    });
    prevTasks = snapTasks();
  }

  function diffForms() {
    const now = Date.now();
    const me = getCurrentUser().fullName;
    const lastLog = appData.logs[0];
    const note = lastLog && lastLog.action === 'SETTINGS' && (now - (lastLog.at || 0)) < 5000 ? lastLog.detail : 'Layout updated';
    appData.forms.forEach(f => {
      if (!f.isPrimary && !f.sheetTab) f.sheetTab = makeTabName(f.name, f.id);
      const prevJson = prevForms.get(f.id);
      const json = JSON.stringify(f);
      if (prevJson === json) return;
      // field key renamed (same field id, new key) -> migrate stored values
      if (prevJson && appData.settings.renameHeader) {
        const old = JSON.parse(prevJson);
        f.fields.forEach(nf => {
          const of = old.fields.find(x => x.id === nf.id);
          if (of && of.key !== nf.key) {
            if (f.isPrimary) appData.tasks.forEach(t => { if (t[of.key] !== undefined && t[nf.key] === undefined) { t[nf.key] = t[of.key]; delete t[of.key]; } });
            appData.formRecords.filter(r => r.formId === f.id).forEach(r => { if (r.values && r.values[of.key] !== undefined) { r.values[nf.key] = r.values[of.key]; delete r.values[of.key]; } });
          }
        });
      }
      const versions = appData.formVersions.filter(v => v.formId === f.id);
      const n = versions.reduce((m, v) => Math.max(m, v.version), 0) + 1;
      const ver = { id: 'FV-' + f.id + '-' + n + '-' + now.toString(36), formId: f.id, formName: f.name, version: n, at: now, by: me, note: prevJson ? note : 'Form created', snapshot: JSON.stringify(f) };
      appData.formVersions.unshift(ver);
      if (typeof window.queueTextUpload === 'function') {
        window.queueTextUpload('Form Layouts', `${f.name.replace(/[^\w\- ]+/g, '')} v${n}.json`, JSON.stringify({ type: 'ambika-form', version: n, savedAt: fmtIST(now) + ' IST', savedBy: me, form: f }, null, 2), 'application/json', { kind: 'formVersion', id: ver.id });
      }
    });
    prevForms = snapForms();
  }

  const _origSaveData = window.saveData;
  const saveHooks = [];
  window.onSaveHook = fn => saveHooks.push(fn);
  window.saveData = function () {
    if (!inDiff) {
      inDiff = true;
      try { diffTasks(); diffForms(); } catch (e) { console.error('diff failed', e); }
      inDiff = false;
    }
    _origSaveData();
    saveHooks.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  };
  // Snapshot again after the main script's own boot-time mutations.
  window.resetChangeTracking = function () { prevTasks = snapTasks(); prevForms = snapForms(); };

  // Logs with numeric timestamp
  window.addLog = function (action, detail) {
    const u = getCurrentUser();
    appData.logs.unshift({ id: 'LG-' + Date.now() + '-' + Math.floor(Math.random() * 999), time: nowLabel(), at: Date.now(), user: u.fullName, group: u.group, action, detail });
    if (appData.logs.length > 3000) appData.logs.length = 3000;
    saveData();
  };
  // Deadline changes are recorded by diffTasks (with reason + time), not here.
  window.recordTimelineChange = function () {};

  /* ---------------------------------------------------------------------------
     7. NOTIFICATIONS & REMINDERS
     --------------------------------------------------------------------------- */
  function usersMatching(name) {
    if (!name) return [];
    return appData.users.filter(u => !u.disabled && (u.fullName === name || memberGroups(u).some(g => name === teamName(g))));
  }
  /* Task notifications carry one tagged line per field; each phone shows only the fields its user picked
     (My Settings › Notifications), and the lock screen can show fewer. */
  const NOTIF_FIELDS = [['no', '🔢', 'Task no'], ['date', '🗓', 'Date'], ['task', '📝', 'Task'], ['assign', '👤', 'Assigned'], ['due', '⏰', 'Due'], ['priority', '⚡', 'Priority'], ['status', '📌', 'Status'], ['group', '🏷', 'Group'], ['by', '✍', 'Created by']];
  function taskNotifText(t, head) {
    const due = taskDueMs(t);
    const v = { no: t.TASK_, date: t.createdAt ? fmtISTShort(t.createdAt) : '', task: t.TASK, assign: t.ASSIGN_TO, due: due ? fmtISTShort(due) + (isOverdue(t) ? ' (overdue)' : '') : '', priority: t.PRIORITY, status: t.STATUS, group: t.GROUP, by: t.CREATE_BY };
    const lines = head ? [String(head)] : [];
    NOTIF_FIELDS.forEach(([k, ic, l]) => { if (v[k]) lines.push(ic + ' ' + l + ': ' + String(v[k]).replace(/\s*\n\s*/g, ' ')); });
    return lines.join('\n');
  }
  /** Keeps the header lines and the tagged lines whose field is in `keys` (old untagged messages stay whole). */
  function filterNotifText(text, keys) {
    if (!Array.isArray(keys)) return String(text || '');
    return String(text || '').split('\n').filter(line => { const f = NOTIF_FIELDS.find(x => line.indexOf(x[1] + ' ' + x[2] + ':') === 0); return !f || keys.includes(f[0]); }).join('\n');
  }
  Object.assign(window, { NOTIF_FIELDS, taskNotifText, filterNotifText });
  function notifyUser(name, title, message, t) {
    if (String(name || '').indexOf(',') >= 0) { const seen = new Set(); String(name).split(',').map(s => s.trim()).filter(Boolean).forEach(n => usersMatching(n).forEach(u => { if (!seen.has(u.id)) { seen.add(u.id); notifyUser(u.fullName, title, message, t); } })); return; }
    usersMatching(name).forEach(u => {
      const fullTitle = (t && t.TASK_ && String(title || '').indexOf(t.TASK_) < 0) ? (t.TASK_ + ' · ' + title) : title;
      appData.notifications.unshift({ id: 'NT-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), taskId: t ? t.TASK_ID : '', title: fullTitle, message: t ? taskNotifText(t, message) : message, due: t ? taskDueMs(t) || 0 : 0, createdAt: new Date().toISOString(), read: false, forUser: u.fullName });
      if (u.id === state.currentUserId) { if (t && window.startTaskRing) window.startTaskRing(appData.notifications[0]); else nativeNotify(title, appData.notifications[0].message); }
    });
    if (appData.notifications.length > 1000) appData.notifications.length = 1000;
  }
  function nativeNotify(title, body) {
    try { if (window.AndroidBridge && AndroidBridge.notify) AndroidBridge.notify(String(title), String(body)); } catch (e) {}
  }
  window.notifyUser = notifyUser; window.nativeNotify = nativeNotify;

  window.sendReminder = function (task, opts) {
    opts = opts || {};
    const now = Date.now();
    task.reminderCount = Number(task.reminderCount || 0) + 1;
    task.lastReminderAt = now;
    const by = opts.by || getCurrentUser().fullName;
    const channels = ['App'].concat(window.AndroidBridge ? ['Android'] : []);
    appData.reminderHistory.unshift({ id: 'RM-' + now + '-' + Math.random().toString(36).slice(2, 6), taskId: task.TASK_ID, taskCode: task.TASK_, sentBy: by, sentAt: new Date(now).toISOString(), channels, count: task.reminderCount, auto: !!opts.auto });
    hist(task, 'REMINDER', `Reminder #${task.reminderCount} sent${opts.auto ? ' (auto)' : ''}`, { by, note: 'To ' + (task.ASSIGN_TO || '-') + ' · ' + channels.join(' + ') });
    notifyUser(task.ASSIGN_TO, `Reminder #${task.reminderCount} · ${task.TASK_}`, `From ${by}`, task);
    if (!opts.auto) {
      appData.logs.unshift({ id: 'LG-' + now + '-' + Math.floor(Math.random() * 999), time: nowLabel(), at: now, user: by, group: getCurrentUser().group, action: 'REMINDER', detail: `Reminder #${task.reminderCount} sent for ${task.TASK_}` });
    }
    task.updatedAt = now;
    saveData();
    if (!opts.auto) { showToast(`Reminder #${task.reminderCount} sent to ${task.ASSIGN_TO || 'assignee'}`, 'success'); render(); }
  };

  /* ---------------------------------------------------------------------------
     8. VISIBILITY RULES
     Creator: own created · Assigned: own assigned (incl. team) · HOD/Main Group:
     permitted departments · Admin: all · Developer: full access
     --------------------------------------------------------------------------- */
  function isFullAccess(u) { u = u || getCurrentUser(); return u.role === 'Admin' || u.role === 'Developer'; }
  function deptsOf(u) { return (u.role === 'HOD' || u.role === 'Main Group') ? (u.deptAccess || []) : []; }
  function canSeeTask(t, u) {
    u = u || getCurrentUser();
    if (isFullAccess(u)) return true;
    if (t.CREATE_BY === u.fullName || t.APPROVER === u.fullName || assigneeMatches(t, u)) return true;
    return deptsOf(u).includes(t.GROUP);
  }
  function visibilityReason(t, u) {
    u = u || getCurrentUser();
    if (t.CREATE_BY === u.fullName && assigneeMatches(t, u)) return 'Created & Assigned';
    if (t.CREATE_BY === u.fullName) return 'Created';
    if (assigneeMatches(t, u)) return 'Assigned';
    if (isFullAccess(u)) return u.role;
    if (deptsOf(u).includes(t.GROUP)) return 'Department';
    return '';
  }
  Object.assign(window, { isFullAccess, deptsOf, canSeeTask, visibilityReason });
  window.canSeeAllGroups = function () { return isFullAccess(); };
  window.getVisibleTasks = function () { const u = getCurrentUser(); return appData.tasks.filter(t => canSeeTask(t, u)); };
  window.getVisibleAttachments = function () {
    const u = getCurrentUser();
    if (isFullAccess(u)) return appData.attachments;
    const ids = new Set(getVisibleTasks().map(t => t.TASK_ID));
    return appData.attachments.filter(a => ids.has(a.taskId) || a.owner === u.fullName);
  };
  window.getVisibleLogs = function () {
    const u = getCurrentUser();
    if (isFullAccess(u)) return appData.logs;
    const d = deptsOf(u);
    return appData.logs.filter(l => l.user === u.fullName || d.includes(l.group));
  };
  window.getVisibleHistory = function (taskId) {
    const t = appData.tasks.find(x => x.TASK_ID === taskId);
    if (t && !canSeeTask(t)) return [];
    return historyOf(taskId);
  };

  /* ---------------------------------------------------------------------------
     9. RECURRING TASKS
     --------------------------------------------------------------------------- */
  function occursOn(rule, ymd) {
    const start = rule.startDate;
    const dd = dayNum(ymd) - dayNum(start);
    if (dd < 0) return false;
    const dow = dowOf(ymd);
    const interval = Math.max(1, Number(rule.interval || 1));
    if (rule.freq === 'daily') {
      if (dd % interval !== 0) return false;
      if (rule.skipSunday && dow === 0) return false;
      return true;
    }
    if (rule.freq === 'weekly') {
      const wd = (rule.weekdays && rule.weekdays.length) ? rule.weekdays.map(Number) : [dowOf(start)];
      if (!wd.includes(dow)) return false;
      if (rule.skipSunday && dow === 0) return false;
      const mondayOf = n => n - ((n + 3) % 7); // day number of that week's Monday
      const weeks = Math.round((mondayOf(dayNum(ymd)) - mondayOf(dayNum(start))) / 7);
      return weeks % interval === 0;
    }
    if (rule.freq === 'monthly') {
      const [ys, ms] = start.split('-').map(Number);
      const [y, m, d] = ymd.split('-').map(Number);
      // the occurrence for a given month may have shifted (Sunday -> Monday) into the next day
      const check = (yy, mm) => {
        const months = (yy - ys) * 12 + (mm - ms);
        if (months < 0 || months % interval !== 0) return null;
        const dim = daysInMonth(yy, mm);
        const target = rule.monthDay === 'last' ? dim : Math.min(Number(rule.monthDay || Number(start.slice(8, 10))), dim);
        let tYmd = `${yy}-${String(mm).padStart(2, '0')}-${String(target).padStart(2, '0')}`;
        if (rule.skipSunday && dowOf(tYmd) === 0) tYmd = fromDayNum(dayNum(tYmd) + 1);
        return tYmd;
      };
      const a = check(y, m);
      if (a === ymd) return true;
      if (d === 1) { const pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y; if (check(py, pm) === ymd) return true; }
      return false;
    }
    return false;
  }
  /** First occurrence strictly after afterMs (or at/after start when afterMs is null). */
  function nextOccurrence(rule, afterMs, generatedSoFar) {
    const gen = generatedSoFar !== undefined ? generatedSoFar : Number(rule.generated || 0);
    if (rule.endType === 'count' && gen >= Number(rule.endCount || 0)) return null;
    const startMs = istToMs(rule.startDate, rule.time);
    const from = afterMs === null || afterMs === undefined ? startMs - 1 : afterMs;
    let day = dayNum(istYmd(Math.max(from, startMs - 86400000)));
    const limit = 400 * Math.max(1, Number(rule.interval || 1));
    for (let i = 0; i < limit; i++, day++) {
      const ymd = fromDayNum(day);
      if (rule.endType === 'date' && rule.endDate && ymd > rule.endDate) return null;
      if (!occursOn(rule, ymd)) continue;
      const occ = istToMs(ymd, rule.time);
      if (occ > from) return occ;
    }
    return null;
  }
  function previewOccurrences(rule, n) {
    const out = []; let after = null; let gen = Number(rule.generated || 0);
    for (let i = 0; i < n; i++) {
      const o = nextOccurrence(rule, after, gen);
      if (!o) break;
      out.push(o); after = o; gen++;
    }
    return out;
  }
  function describeRule(r) {
    const iv = Math.max(1, Number(r.interval || 1));
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let s = r.freq === 'daily' ? (iv === 1 ? 'Daily' : `Every ${iv} days`)
      : r.freq === 'weekly' ? (iv === 1 ? 'Weekly' : `Every ${iv} weeks`) + ' on ' + (r.weekdays || []).map(d => names[d]).join(', ')
        : (iv === 1 ? 'Monthly' : `Every ${iv} months`) + ' on ' + (r.monthDay === 'last' ? 'last day' : 'day ' + r.monthDay);
    s += ' · ' + fmtISTTime(istToMs(r.startDate, r.time));
    if (r.endType === 'date') s += ' · until ' + r.endDate.split('-').reverse().join('/');
    if (r.endType === 'count') s += ` · ${r.endCount} times`;
    return s;
  }
  function createTaskFromRule(rule, occMs) {
    const due = occMs + Math.max(0, Number(rule.dueAfterHours || 0)) * 3600000;
    const t = Object.assign({}, rule.template, {
      TASK_ID: (rule.id + '-' + occMs.toString(36)).replace(/[^\w-]/g, ''),
      TASK_: nextTaskCode(),
      CREATE_BY: rule.createdBy,
      STATUS: 'Pending',
      createdAt: Date.now(),
      scheduledFor: occMs,
      recurrenceId: rule.id,
      TIMELINE: istYmd(due),
      DUE_TIME: istHm(due),
      reminderCount: 0,
      attachments: [],
      _by: 'System (Recurrence)',
      _createdNote: 'Auto-created · ' + describeRule(rule)
    });
    if (appData.tasks.some(x => x.TASK_ID === t.TASK_ID)) return null; // already generated (other device)
    appData.tasks.unshift(t);
    if (rule.copySubtasks !== false) {
      (rule.subtasks || []).forEach((title, i) => appData.subtasks.push({ id: 'ST-' + t.TASK_ID + '-' + i, taskId: t.TASK_ID, title, date: istYmd(occMs), status: 'Pending', progress: 0, attachments: [], done: false }));
    }
    notifyUser(t.ASSIGN_TO, 'Recurring task created', '', t);
    return t;
  }
  function runRecurrences() {
    const now = Date.now();
    let created = 0;
    appData.recurrences.forEach(rule => {
      if (!rule.active) return;
      if (rule.nextRunAt === undefined) rule.nextRunAt = nextOccurrence(rule, null);
      let guard = 0;
      while (rule.nextRunAt && rule.nextRunAt <= now && guard < 31) {
        if (createTaskFromRule(rule, rule.nextRunAt)) created++;
        rule.generated = Number(rule.generated || 0) + 1;
        rule.lastRunAt = rule.nextRunAt;
        rule.nextRunAt = nextOccurrence(rule, rule.nextRunAt);
        rule.updatedAt = now;
        guard++;
      }
      if (!rule.nextRunAt && rule.active) { rule.active = false; rule.finished = true; rule.updatedAt = now; }
    });
    if (created) {
      appData.logs.unshift({ id: 'LG-' + now, time: nowLabel(), at: now, user: 'System', group: 'ALL', action: 'ADDED', detail: `Recurrence created ${created} task(s)` });
      saveData();
    }
    return created;
  }
  Object.assign(window, { nextOccurrence, previewOccurrences, describeRule, runRecurrences, occursOn });

  /* ---------------------------------------------------------------------------
     10. AUTOMATION LOOP: due reminders, overdue reminders, escalation
     --------------------------------------------------------------------------- */
  function checkAutomation() {
    if (state.screen === 'login') return;
    const s = appData.settings;
    const now = Date.now();
    const me = getCurrentUser();
    let dirty = false;
    /* v9.5.7: auto reminders / escalation change the shared task — only with fresh data from the Sheet,
       so a device that was closed for hours cannot remind about (and re-open) a task completed meanwhile */
    const fresh = !(window.isSyncConfigured && isSyncConfigured()) || (window.__lastPullOk && now - window.__lastPullOk < 15 * 60000);
    appData.tasks.forEach(t => {
      if (isClosed(t)) return;
      const due = taskDueMs(t);
      if (!due) return;
      // Device notifications for my own tasks (once per threshold)
      if (assigneeMatches(t, me) || t.CREATE_BY === me.fullName) {
        const marks = [];
        if (s.remind1Day) marks.push(['1d', due - 86400000, 'Due tomorrow']);
        if (s.remind1Hour) marks.push(['1h', due - 3600000, 'Due in 1 hour']);
        marks.forEach(([k, at, label]) => {
          const key = t.TASK_ID + ':' + k + ':' + due;
          if (now >= at && now < due && !local.notified[key]) {
            local.notified[key] = now;
            appData.notifications.unshift({ id: 'NT-' + now + '-' + k + Math.random().toString(36).slice(2, 5), taskId: t.TASK_ID, title: label + ' · ' + t.TASK_, message: taskNotifText(t, ''), createdAt: new Date(now).toISOString(), read: false, forUser: me.fullName });
            if (!window.AndroidBridge) nativeNotify(label + ' · ' + t.TASK_, taskNotifText(t, ''));
            dirty = true;
          }
        });
      }
      if (due >= now) return;
      // Overdue: auto reminder every 4h
      if (fresh && s.remindOverdue4h && now - Math.max(due, Number(t.lastAutoReminderAt || 0)) >= 4 * 3600000) {
        t.lastAutoReminderAt = now;
        sendReminder(t, { auto: true, by: 'System' });
        dirty = true;
      }
      // Escalation to HOD after N hours overdue
      if (fresh && !t.escalatedAt && now - due >= Number(s.escalateHours || 24) * 3600000) {
        t.escalatedAt = now;
        const hods = appData.users.filter(u => (u.role === 'HOD' || u.role === 'Main Group') && (u.deptAccess || []).includes(t.GROUP));
        const names = hods.map(u => u.fullName);
        hist(t, 'ESCALATED', `Escalated to ${names.length ? names.join(', ') : 'Admin'}`, { by: 'System', note: `Overdue ${Math.round((now - due) / 3600000)}h` });
        (names.length ? names : appData.users.filter(u => u.role === 'Admin').map(u => u.fullName))
          .forEach(n => notifyUser(n, '⚠ Task escalated · ' + t.TASK_, `Overdue since ${fmtISTShort(due)}`, t));
        t.updatedAt = now;
        dirty = true;
      }
    });
    const created = runRecurrences();
    Object.keys(local.notified).forEach(k => { if (now - local.notified[k] > 30 * 86400000) delete local.notified[k]; });
    window.saveLocal();
    if (dirty) saveData();
    if ((dirty || created) && ['tasks', 'myday', 'notifications'].includes(state.screen) && !document.querySelector('#modal-root .modal-box') && !window.isTyping()) render();
    window.scheduleNativeReminders();
  }
  function isTyping() { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName); }
  window.isTyping = isTyping;

  let lastScheduleJson = '';
  function scheduleNativeReminders() {
    if (!window.AndroidBridge || !AndroidBridge.scheduleReminders) return;
    const s = appData.settings, me = getCurrentUser(), now = Date.now();
    const items = [];
    appData.tasks.forEach(t => {
      if (isClosed(t) || !(assigneeMatches(t, me) || t.CREATE_BY === me.fullName)) return;
      const due = taskDueMs(t); if (!due) return;
      if (s.remind1Day && due - 86400000 > now) items.push({ at: due - 86400000, title: 'Due tomorrow · ' + t.TASK_, body: (t.TASK || '') + ' · ' + fmtISTShort(due) });
      if (s.remind1Hour && due - 3600000 > now) items.push({ at: due - 3600000, title: 'Due in 1 hour · ' + t.TASK_, body: (t.TASK || '') + ' · ' + fmtISTShort(due) });
      if (due > now) items.push({ at: due, title: 'Task due now · ' + t.TASK_, body: t.TASK || '' });
    });
    items.sort((a, b) => a.at - b.at);
    const json = JSON.stringify(items.slice(0, 60).map((x, i) => Object.assign({ id: 1000 + i }, x)));
    if (json === lastScheduleJson) return;
    lastScheduleJson = json;
    try { AndroidBridge.scheduleReminders(json); } catch (e) {}
  }
  window.scheduleNativeReminders = scheduleNativeReminders;
  window.checkAutomation = checkAutomation;

  /* ---------------------------------------------------------------------------
     11. SESSION: start at login unless a user is remembered on this device
     --------------------------------------------------------------------------- */
  // v9.6.0: a remembered sign-in ends after N days without use, or when the password was changed elsewhere
  const sessionOk = (s, u) => { const days = Number(appData.settings.sessionDays); const idle = Date.now() - (s.last || s.at || 0);
    if (s.till && Date.now() > s.till) return false; // v9.6.6: signed in with a master password (12 hours)
    return (!days || idle < days * 86400000) && (Number(s.pv) || 0) === (Number(u.pwVer) || 0); };
  window.taskooSessionOk = sessionOk;
  const remembered = local.session && appData.users.find(u => u.id === local.session.userId && !u.disabled && !isDefaultPw(u) && sessionOk(local.session, u));
  if (local.session && !remembered) { local.session = null; window.saveLocal(); }
  if (remembered) { state.currentUserId = remembered.id; state.screen = 'myday'; }
  else { state.screen = 'login'; }
  if (NATIVE) { state.viewMode = 'apk'; document.documentElement.classList.add('native'); }
  try { const th = localStorage.getItem('ambika_theme'); if (th) state.theme = th; } catch (e) {}

  _origSaveData(); // persist migration
  window.resetChangeTracking();
  setInterval(checkAutomation, 60000);
  window.addEventListener('DOMContentLoaded', () => setTimeout(checkAutomation, 1500));
})();
