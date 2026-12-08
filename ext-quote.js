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
  /** v9.5.2: several sales persons (the people the quote is sent to); old quotes kept one salesUserId */
  const salesIds = q => (Array.isArray(q.salesUserIds) ? q.salesUserIds : (q.salesUserId ? [q.salesUserId] : [])).filter(Boolean);
  const salesName = q => { const ids = salesIds(q); return ids.length ? ids.map(id => { const u = userById(id); return u ? u.username : ''; }).filter(Boolean).join(', ') || q.salesPerson || '' : (q.salesPerson || ''); };
  const salesFull = q => salesIds(q).map(id => { const u = userById(id); return u ? u.fullName : ''; }).filter(Boolean).join(', ');
  const creatorName = q => { const u = q.createdById && userById(q.createdById); return (u && u.username) || q.createdBy || ''; };
  function nextNo() {
    let n = Number(S().lastQuoteSeq || 0);
    appData.quotes.forEach(q => { n = Math.max(n, Number(q.no) || 0); });
    return n + 1;
  }
  const mine = (q, u) => { u = u || me(); return !!u && (salesIds(q).includes(u.id) || q.createdById === u.id || lc(q.createdBy) === lc(u.fullName)); };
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
  /* ---------- segment / department ---------- */
  const splitNames = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
  function segOptions() {
    const pf = getPrimaryForm && getPrimaryForm(); const f = pf && pf.fields.find(x => x.key === 'SEGMENT');
    const o = splitNames(f && f.options);
    return o;
  }
  function deptOptions(d) {
    const all = window.allGroups ? allGroups() : [];
    const gs = d.segment && window.taskooSegments ? taskooSegments.groupsOf(d.segment) : [];
    return gs.length ? gs : all;
  }
  /* same lists as the task create form: SEGMENT field options; GROUP = the departments this user may use */
  const pField = k => { const pf = getPrimaryForm && getPrimaryForm(); return pf && pf.fields.find(x => x.key === k); };
  const fieldLabel = (k, def) => { const f = pField(k); return (f && f.label) || def; };
  const fieldReq = k => { const f = pField(k); return !!(f && f.required); };
  /** like the task form: a segment with departments limits the list to them (ext-dept cascade) */
  function deptChoices(seg) {
    const base = deptBase(); const gs = seg && window.taskooSegments ? taskooSegments.groupsOf(seg) : [];
    return gs.length ? base.filter(g => gs.includes(g)) : base;
  }
  function deptBase() {
    const u = me(); const full = u && (u.role === 'Admin' || u.role === 'Developer');
    const own = full ? [] : [...new Set([u.group].concat(u.groups || [], u.deptAccess || []).filter(g => g && g !== 'ALL'))];
    if (own.length) return own;
    const f = pField('GROUP'); const o = splitNames(f && f.options);
    return o.length ? o : (window.allGroups ? allGroups() : []);
  }
  const groupsOfUser = u => (window.memberGroups ? memberGroups(u) : [u.group]);
  function inSeg(u, seg) {
    if (!seg || !window.taskooSegments) return true;
    const sg = taskooSegments.groupsOf(seg);
    return taskooSegments.userSegments(u).includes(seg) || groupsOfUser(u).some(g => sg.includes(g));
  }
  const inDept = (u, dep) => !!dep && groupsOfUser(u).includes(dep);
  /** every user; department members first, then the segment's users */
  function segUsers(d, list) {
    const sc = u => (inDept(u, d.department) ? 2 : 0) + (d.segment && inSeg(u, d.segment) ? 1 : 0);
    return list.slice().sort((a, b) => (sc(b) - sc(a)) || lc(a.username || a.fullName).localeCompare(lc(b.username || b.fullName)));
  }

  /** sales persons to pick: users of the chosen department (else of the segment, else everyone) */
  function eligible(d) {
    const list = appData.users.filter(u => !u.disabled && u.role !== 'Developer' && u.username);
    const f = d.department ? list.filter(u => inDept(u, d.department)) : d.segment ? list.filter(u => inSeg(u, d.segment)) : list;
    return f.sort((a, b) => lc(a.username).localeCompare(lc(b.username)));
  }
  function salesDd(d, dis) {
    const el = eligible(d); const sel = salesIds(d); const selSet = new Set(sel);
    const extra = sel.filter(id => !el.some(u => u.id === id)).map(userById).filter(Boolean);
    const all = el.concat(extra);
    const names = sel.map(id => { const u = userById(id); return u ? u.username : ''; }).filter(Boolean);
    const scope = d.department || d.segment;
    const ph = scope ? `Select from ${scope}…` : 'Select username…';
    const sum = names.length ? `<b>${names.length}</b> <span>${E(names.join(', '))}</span>` : `<span class="dd-ph">${E(ph)}</span>`;
    if (dis) return `<div class="input" style="display:flex;align-items:center;opacity:.75;">${names.length ? E(names.join(', ')) : '-'}</div>`;
    return `<details class="rq-dd" id="rq-sales-dd"><summary>${sum}</summary><div class="dd-panel">
      <input class="dd-q" data-rq-ddq placeholder="🔍 Search username…" autocomplete="off"/>
      <div class="dd-list">${all.map(u => `<label class="${selSet.has(u.id) ? 'on' : ''}" data-hay="${E(lc(u.username + ' ' + u.fullName))}"><input type="checkbox" data-rq-sp="${E(u.id)}" ${selSet.has(u.id) ? 'checked' : ''}/><span class="dd-av">${E(String(u.fullName || u.username).split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</span><span class="dd-nm"><b>${E(u.username)}</b><small>${E(u.fullName || '')}${normPhone(u.mobile) ? ' · 📱' : ''}</small></span><span class="dd-ck">✓</span></label>`).join('') || `<div class="hint" style="padding:10px;">No user in ${E(scope || 'the list')}. Add users to this department in Team.</div>`}</div>
      <div class="dd-foot"><span class="hint dd-cnt">${sel.length} selected</span><button type="button" class="btn btn-ghost" data-action="rq-sp-clear">Clear</button><button type="button" class="btn btn-ghost" data-action="rq-sp-all">Select all</button><button type="button" class="btn btn-primary" data-action="rq-sp-done">Done</button></div>
    </div></details>`;
  }

  /* ---------- WhatsApp templates ---------- */
  const PH = ['name', 'id', 'date', 'sales', 'sales_name', 'created_by', 'segment', 'department', 'purpose', 'notes', 'tag', 'valid', 'days_left'];
  const DEFAULT_TPLS = [
    { id: 'formal', name: 'Rate Quote — Formal', body: 'Dear {{name}},\n\nGreetings! Please find our rate quote below:\n\n🧾 *Rate Quote #{{id}}*\n📅 Date: {{date}}\n🏢 Segment: {{segment}}\n🏬 Department: {{department}}\n🎯 Purpose: {{purpose}}\n📝 Details: {{notes}}\n🏷 Tag: {{tag}}\n⏳ Valid till: *{{valid}}* ({{days_left}})\n\nFor any query please contact {{created_by}}.\n\nThank you.' },
    { id: 'short', name: 'Short', body: '*Rate Quote #{{id}}* · {{purpose}}\n{{notes}}\nValid till *{{valid}}* — {{created_by}}' },
    { id: 'remind', name: 'Validity reminder', body: 'Hello {{name}},\n\nGentle reminder: our *Rate Quote #{{id}}* ({{purpose}}) is valid till *{{valid}}* — {{days_left}}.\nPlease confirm before the validity ends.\n\n— {{created_by}}' },
    { id: 'hindi', name: 'Hinglish', body: 'Namaste {{name}} ji 🙏\n\nAapke liye *Rate Quote #{{id}}* taiyaar hai.\n📅 Tarikh: {{date}}\n🏢 Segment: {{segment}}\n🎯 Purpose: {{purpose}}\n📝 Details: {{notes}}\n⏳ Valid: *{{valid}}* tak ({{days_left}})\n\nKoi bhi sawaal ho to {{created_by}} se sampark karein. Dhanyavaad!' }
  ];
  const tpls = () => (Array.isArray(S().quoteWaTemplates) && S().quoteWaTemplates.length ? S().quoteWaTemplates : DEFAULT_TPLS);
  const canTpl = () => isFull() || me().role === 'HOD';
  function vars(q) {
    const dl = q.validDate ? daysBetween(today(), q.validDate) : null;
    return { id: String(q.no || ''), date: dmyTime(q.dateTime), sales: salesName(q), sales_name: salesFull(q) || salesName(q), created_by: creatorName(q), segment: q.segment || '', department: q.department || '', purpose: q.purpose || '', notes: q.notes || '', tag: q.tag || '', valid: dmy(q.validDate),
      days_left: dl === null ? '' : dl < 0 ? 'expired' : dl === 0 ? 'valid till today' : `${dl} day${dl === 1 ? '' : 's'} left` };
  }
  /** fill a template; a line whose placeholders are all empty is dropped. keepName leaves {{name}} for later. */
  function fill(body, q, keepName) {
    const V = vars(q);
    return String(body || '').split('\n').filter(line => {
      const ks = [...line.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]).filter(k => k !== 'name' && k in V);
      return !ks.length || ks.some(k => String(V[k]).trim());
    }).map(line => line.replace(/\{\{(\w+)\}\}/g, (m, k) => (k === 'name' ? (keepName ? m : 'Sir/Madam') : (k in V ? V[k] : m)))).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  const personal = (msg, name) => String(msg || '').replace(/\{\{name\}\}/g, name || 'Sir/Madam');
  const waText = q => fill(tpls()[0].body, q, false);
  const waLink = q => 'https://api.whatsapp.com/send?phone=&text=' + encodeURIComponent(waText(q));
  // v9.5.3: api.whatsapp.com directly — the wa.me redirect turns emoji into � (U+FFFD)
  /* v9.5.4: "Remove emoji" tick (per user) — strips emoji from the text that goes to WhatsApp */
  const noEmoji = () => { const u = me(); return !!(u && u.prefs && u.prefs.waNoEmoji); };
  const stripEmoji = t => String(t || '').replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}‍︎️⃣]/gu, '').replace(/^[ \t]+/gm, '').replace(/[ \t]{2,}/g, ' ');
  const outText = t => (noEmoji() ? stripEmoji(t) : String(t || ''));
  const waTo = (phone, text) => window.taskooWaHref(phone, outText(text));
  const noEmoBox = () => `<label class="rq-noemo" title="Send the WhatsApp message without emoji"><input type="checkbox" data-rq-noemo ${noEmoji() ? 'checked' : ''}/> Remove emoji</label>`;
  function normPhone(v) { let d = String(v || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '0') d = d.slice(1); if (d.length === 10) d = '91' + d; return d.length >= 11 && d.length <= 15 ? d : ''; }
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
  .rq-wa{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .rq-wa select{flex:1 1 110px;min-width:0}
  .rq-wa .rq-wabtn{white-space:nowrap;background:#25D366;color:#fff;border:0;border-radius:10px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .rq-wa .rq-wabtn:hover,.rq-wa .rq-pickbtn:hover{filter:brightness(1.05)}
  .rq-wa .rq-pickbtn{white-space:nowrap;background:#25D366;color:#fff;border:0;border-radius:10px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .rq-noemo{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted);cursor:pointer;white-space:nowrap;user-select:none}
  .rq-noemo input{width:16px;height:16px;margin:0}
  .rq-dd{position:relative}
  .rq-dd>summary{list-style:none;cursor:pointer;min-height:40px;box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:8px 34px 8px 12px;border:1px solid var(--border);border-radius:10px;background:var(--bg-input);font-size:13px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;position:relative}
  .rq-dd>summary::-webkit-details-marker{display:none}
  .rq-dd>summary::after{content:'▾';position:absolute;right:12px;top:50%;transform:translateY(-50%);color:var(--text-muted)}
  .rq-dd>summary b{background:var(--primary,#3b82f6);color:#fff;border-radius:999px;font-size:11px;padding:1px 7px;flex:none}
  .rq-dd>summary span{overflow:hidden;text-overflow:ellipsis}
  .rq-dd .dd-ph{color:var(--text-muted)}
  .rq-dd[open]>summary{border-color:var(--primary,#3b82f6);box-shadow:0 0 0 3px rgba(59,130,246,.15)}
  .rq-dd .dd-panel{position:absolute;z-index:60;left:0;right:0;top:calc(100% + 4px);background:var(--bg-card,#1e293b);border:1px solid var(--border);border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.35);padding:8px;display:flex;flex-direction:column;gap:6px}
  .rq-dd .dd-q{width:100%;box-sizing:border-box;border:1px solid var(--border);background:var(--bg-input);color:inherit;border-radius:8px;padding:8px 10px;font:inherit;font-size:12.5px}
  .rq-dd .dd-list{max-height:240px;overflow:auto;display:flex;flex-direction:column;gap:2px}
  .rq-dd .dd-list label{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;cursor:pointer;text-transform:none;font-weight:400;letter-spacing:0}
  .rq-dd .dd-list label:hover{background:var(--bg-input)}
  .rq-dd .dd-list label.on{background:rgba(59,130,246,.12)}
  .rq-dd .dd-list input{display:none}
  .rq-dd .dd-av{width:26px;height:26px;border-radius:50%;background:var(--bg-input);border:1px solid var(--border);display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;flex:none}
  .rq-dd label.on .dd-av{background:var(--primary,#3b82f6);border-color:var(--primary,#3b82f6);color:#fff}
  .rq-dd .dd-nm{display:flex;flex-direction:column;min-width:0;flex:1}
  .rq-dd .dd-nm b{font-size:12.5px}
  .rq-dd .dd-nm small{font-size:10.5px;color:var(--text-muted)}
  .rq-dd .dd-ck{color:var(--primary,#3b82f6);font-weight:800;visibility:hidden}
  .rq-dd label.on .dd-ck{visibility:visible}
  .rq-dd .dd-foot{display:flex;align-items:center;gap:6px;border-top:1px solid var(--border);padding-top:6px}
  .rq-dd .dd-foot .dd-cnt{flex:1;font-size:11.5px}
  .rq-dd .dd-foot .btn{padding:5px 10px;font-size:12px}
  .rq-card{cursor:pointer}
  .rq-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .rq-sh-row>label{display:block;font-size:11px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--text-muted);margin-bottom:5px}
  .rq-sh-row>label .hint{text-transform:none;font-weight:400;letter-spacing:0}
  .rq-ppl{max-height:210px;overflow:auto;border:1px solid var(--border);border-radius:10px;padding:4px}
  .rq-p{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;cursor:pointer}
  .rq-p:hover{background:var(--bg-input)}
  .rq-p.off{opacity:.5;cursor:not-allowed}
  .rq-p input{width:16px;height:16px;flex:none}
  .rq-p .rq-tagd{font-size:10px;font-weight:700;color:var(--primary,#3b82f6);border:1px solid currentColor;border-radius:6px;padding:0 5px}
  .rq-av{width:26px;height:26px;border-radius:50%;background:var(--primary,#3b82f6);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;flex:none}
  .rq-pn{display:flex;flex-direction:column;min-width:0;flex:1}
  .rq-pn b{font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rq-pn small{font-size:11px;color:var(--text-muted)}
  .rq-q{display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--border);border-radius:10px;margin-bottom:5px}
  .rq-q a{background:#25D366;color:#fff;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:700;text-decoration:none;white-space:nowrap}
  .rq-q.done a{background:transparent;color:#25D366;border:1px solid #25D366}
  .rq-q.next{border-color:#25D366;box-shadow:0 0 0 2px rgba(37,211,102,.18)}
  .rq-q.bad{border-color:#ef4444}
  .rq-msg{font-size:12.5px;line-height:1.45;resize:vertical;width:100%;box-sizing:border-box}
  .rq-shgrid{display:grid;grid-template-columns:1fr;gap:12px}
  @media (min-width:900px){.rq-shgrid{grid-template-columns:1fr 1fr}}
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
    return { no: nextNo(), dateTime: dt, salesUserIds: [], createdById: u.id, createdBy: u.fullName, segment: '', department: u.group && u.group !== 'ALL' ? u.group : '', notes: '', purpose: '', tag: '', validDate: addDays(ymdOf(dt), validDays()), validAuto: true };
  }
  const toDraft = q => Object.assign({}, q, { validAuto: false, salesUserIds: salesIds(q).slice() });
  function syncFromDom() {
    const d = state.quoteDraft; const f = document.getElementById('rq-form'); if (!d || !f) return;
    f.querySelectorAll('[data-rq]').forEach(el => {
      const k = el.dataset.rq;
      if (k === 'days') return;
      d[k] = el.value;
    });
  }
  function refreshDerived() {
    const d = state.quoteDraft; if (!d) return;
    const days = document.querySelector('[data-rq="days"]');
    if (days) days.value = d.validDate ? String(daysBetween(ymdOf(d.dateTime), d.validDate)) : '';
    document.querySelectorAll('.rq-chips [data-rq-plus]').forEach(b => b.classList.toggle('on', !!d.validDate && daysBetween(ymdOf(d.dateTime), d.validDate) === +b.dataset.rqPlus));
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
        const hay = ['#' + q.no, q.no, salesName(q), salesFull(q), creatorName(q), q.segment, q.department, q.purpose, q.tag, q.notes].join(' ').toLowerCase();
        return `<div class="card rq-card anim-card" data-action="rq-open" data-id="${E(q.id)}" data-hay="${E(hay)}" style="border-left:3px solid ${v.k === 'exp' ? '#EF4444' : '#10B981'};">
          <div class="row-between" style="gap:8px;">
            <span class="row" style="gap:8px;min-width:0;"><span class="rq-no">${E(q.no)}</span><span style="min-width:0;"><b style="font-size:13.5px;">${E(q.purpose || 'Rate quote')}</b><div class="hint" style="font-size:11.5px;">👤 ${E(salesName(q))} · 📅 ${E(dmyTime(q.dateTime))}${q.segment ? ' · 🏢 ' + E(q.segment) : ''}${q.department ? ' · ' + E(q.department) : ''}${(q.shares || []).length ? ' · 📤 ' + q.shares.length + ' sent' : ''}</div></span></span>
            <span class="row" style="gap:6px;"><span class="badge ${v.c}" style="white-space:nowrap;">${E(v.t)}</span><button type="button" class="btn btn-ghost" data-action="rq-share-card" data-id="${E(q.id)}" title="Send on WhatsApp" style="padding:4px 8px;font-size:13px;">📤</button></span>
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
    const T = tpls(); const tplSel = state.rqFormTpl && T.some(t => t.id === state.rqFormTpl) ? state.rqFormTpl : T[0].id;
    const creator = d.createdById ? userById(d.createdById) : null;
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
        <div class="rq-f"><label>${E(fieldLabel('SEGMENT', 'Segment'))}${fieldReq('SEGMENT') ? '<b>*</b>' : ''}</label><select name="SEGMENT" class="input" data-rq="segment" ${dis}><option value="">Select...</option>${[...new Set(segOptions().concat(d.segment ? [d.segment] : []))].map(x => `<option value="${E(x)}" ${d.segment === x ? 'selected' : ''}>${E(x)}</option>`).join('')}</select></div>
        <div class="rq-f"><label>${E(fieldLabel('GROUP', 'Department'))}${fieldReq('GROUP') ? '<b>*</b>' : ''}</label><select name="GROUP" class="input" data-rq="department" ${dis}><option value="">Select...</option>${[...new Set(deptChoices(d.segment).concat(d.department ? [d.department] : []))].map(x => `<option value="${E(x)}" ${d.department === x ? 'selected' : ''}>${E(x)}</option>`).join('')}</select></div>
        <div class="rq-f top"><label>Sales person<b>*</b></label><div>${salesDd(d, ro)}<div class="hint" style="font-size:11px;margin-top:4px;">${d.department ? `Users of ${E(d.department)}` : d.segment ? `Users of ${E(d.segment)} — pick a department to narrow` : 'Pick segment → department first to see its users'} · multi-select</div></div></div>
        <div class="rq-f top"><label>Valid date</label><div>
          <div class="rq-valid"><input class="input" type="date" data-rq="validDate" value="${E(d.validDate || '')}" ${dis}/>
            <span class="rq-days">= <input class="input" type="number" min="0" max="3650" data-rq="days" value="${E(days)}" ${dis}/> days</span></div>
          ${ro ? '' : `<div class="rq-chips" style="margin-top:6px;">${[7, 15, 25, 30, 45, 60].map(n => `<button type="button" data-rq-plus="${n}" class="${days === n ? 'on' : ''}">+${n} days</button>`).join('')}</div>`}
        </div></div>
        <div class="rq-f top"><label>Notes</label><textarea class="input" rows="2" data-rq="notes" style="resize:vertical;" ${dis}>${E(d.notes || '')}</textarea></div>
        <div class="rq-f"><label>Purpose</label><input class="input" list="rq-purposes" data-rq="purpose" value="${E(d.purpose || '')}" ${dis}/></div>
        <div class="rq-f"><label>Tag</label><input class="input" list="rq-tags" data-rq="tag" value="${E(d.tag || '')}" ${dis}/></div>
        <div class="rq-f"><label>Created by</label><input class="input" value="${E(creator ? creator.username + (creator.fullName ? ' — ' + creator.fullName : '') : (d.createdBy || ''))}" readonly tabindex="-1"/></div>
        <div class="rq-f"><label>WhatsApp</label><div class="rq-wa"><select class="input" id="rq-form-tpl" title="WhatsApp template">${T.map(t => `<option value="${E(t.id)}" ${t.id === tplSel ? 'selected' : ''}>📝 ${E(t.name)}</option>`).join('')}</select>${noEmoBox()}<button type="button" class="rq-wabtn" data-action="rq-share">📤 WhatsApp${salesIds(d).length > 1 ? ' (' + salesIds(d).length + ')' : ''}</button><button type="button" class="rq-pickbtn" data-action="rq-pick" data-nodept title="Choose any contact or group inside WhatsApp">📤 Pick contact / group in WhatsApp</button>${canTpl() ? '<button type="button" class="btn btn-ghost" data-action="rq-tpledit-form" title="Edit templates" style="padding:9px 11px;">⚙</button>' : ''}</div></div>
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
  function save(keep) {
    syncFromDom();
    const d = state.quoteDraft; const u = me(); const now = Date.now();
    if (!salesIds(d).length) { showToast('Select the sales person(s).', 'error'); return null; }
    if (!d.dateTime) { showToast('Enter the date & time.', 'error'); return null; }
    if (fieldReq('SEGMENT') && !d.segment) { showToast(`Select the ${fieldLabel('SEGMENT', 'segment').toLowerCase()}.`, 'error'); return null; }
    if (fieldReq('GROUP') && !d.department) { showToast(`Select the ${fieldLabel('GROUP', 'department').toLowerCase()}.`, 'error'); return null; }
    const sIds = salesIds(d);
    const data = { dateTime: String(d.dateTime).slice(0, 19), salesUserIds: sIds, salesUserId: sIds[0] || '', salesPerson: sIds.map(id => (userById(id) || {}).username).filter(Boolean).join(', '), segment: d.segment || '', department: d.department || '', notes: String(d.notes || '').trim(), purpose: String(d.purpose || '').trim(), tag: String(d.tag || '').trim().toUpperCase(), validDate: d.validDate || '' };
    let q = d.id && appData.quotes.find(x => x.id === d.id);
    if (q) {
      if (!canEdit(q)) { showToast('Only the creator, sales person or Admin can edit this quote.', 'error'); return null; }
      Object.assign(q, data, { updatedAt: now, updatedBy: u.fullName });
      addLog('EDITED', `Updated Rate Quote #${q.no}`);
    } else {
      const no = nextNo();
      q = Object.assign({ id: 'RQ-' + now.toString(36) + Math.random().toString(36).slice(2, 6), no, createdBy: u.fullName, createdById: u.id, createdAt: now, updatedAt: now }, data);
      S().lastQuoteSeq = no;
      appData.quotes.unshift(q);
      addLog('ADDED', `Added Rate Quote #${no} (${salesName(q)})`);
    }
    delete q.whatsapp;
    state.quoteDraft = keep ? toDraft(q) : null;
    window.saveData(); render();
    showToast(`✅ Rate Quote #${q.no} saved`, 'success');
    return q;
  }

  /* ---------- sales person dropdown ---------- */
  function spSummary() {
    const d = state.quoteDraft; const det = document.getElementById('rq-sales-dd'); if (!d || !det) return;
    const names = salesIds(d).map(id => (userById(id) || {}).username).filter(Boolean);
    const scope = d.department || d.segment;
    det.querySelector('summary').innerHTML = names.length ? `<b>${names.length}</b> <span>${E(names.join(', '))}</span>` : `<span class="dd-ph">${E(scope ? `Select from ${scope}…` : 'Select username…')}</span>`;
    const c = det.querySelector('.dd-cnt'); if (c) c.textContent = names.length + ' selected';
    det.querySelectorAll('[data-rq-sp]').forEach(x => { x.checked = salesIds(d).includes(x.dataset.rqSp); x.closest('label').classList.toggle('on', x.checked); });
    const wb = document.querySelector('.rq-wabtn'); if (wb) wb.textContent = '📤 WhatsApp' + (names.length > 1 ? ` (${names.length})` : '');
  }
  function spToggle(id, on) {
    const d = state.quoteDraft; let ids = salesIds(d).filter(x => x !== id); if (on) ids.push(id); d.salesUserIds = ids; spSummary();
  }
  document.addEventListener('click', e => { // outside click closes the dropdown
    const det = document.getElementById('rq-sales-dd');
    if (det && det.open && !e.target.closest('#rq-sales-dd')) det.open = false;
  }, true);
  document.addEventListener('input', e => {
    if (!e.target.matches || !e.target.matches('[data-rq-ddq]')) return;
    const v = lc(e.target.value); document.querySelectorAll('#rq-sales-dd .dd-list label').forEach(l => { l.style.display = !v || l.dataset.hay.includes(v) ? '' : 'none'; });
  }, true);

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
    const k = e.target.dataset && e.target.dataset.rq;
    if ((k === 'segment' || k === 'department') && state.quoteDraft) {
      syncFromDom(); const d = state.quoteDraft;
      clearTimeout(window.__rqSegT); window.__rqSegT = setTimeout(() => {
        const d = state.quoteDraft; if (!d) return; syncFromDom();
        if (k === 'segment') { const ok = deptChoices(d.segment); if (!ok.includes(d.department)) d.department = ok[0] || ''; }
        const el = eligible(d).map(u => u.id); d.salesUserIds = salesIds(d).filter(id => el.includes(id));
        render();
      }, 0); return;
    }
    if (e.target.matches && e.target.matches('[data-rq-noemo]')) {
      const u = me(); if (!u) return; u.prefs = u.prefs || {}; u.prefs.waNoEmoji = e.target.checked; u.updatedAt = Date.now();
      document.querySelectorAll('[data-rq-noemo]').forEach(x => { x.checked = e.target.checked; });
      window.saveData(); refreshQueue(); return;
    }
    if (e.target.id === 'rq-form-tpl') { state.rqFormTpl = e.target.value; return; }
    if (e.target.dataset && e.target.dataset.rqSp && state.quoteDraft) { spToggle(e.target.dataset.rqSp, e.target.checked); return; }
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
    const btn = e.target.closest('[data-action^="rq-"]');
    if (!btn) return;
    if (/^rq-(p-|copy$|tpl-)/.test(btn.dataset.action)) return; // WhatsApp window buttons: handled below
    stopEv(e);
    const q = btn.dataset.id ? appData.quotes.find(x => x.id === btn.dataset.id) : null;
    switch (btn.dataset.action) {
      case 'rq-tab': state.quoteTab = btn.dataset.val; render(); return;
      case 'rq-new': state.quoteDraft = newDraft(); render(); return;
      case 'rq-open': if (q && canSee(q)) { state.quoteDraft = toDraft(q); render(); } return;
      case 'rq-save': save(); return;
      case 'rq-sp-done': { const det = document.getElementById('rq-sales-dd'); if (det) det.open = false; return; }
      case 'rq-sp-clear': if (state.quoteDraft) { state.quoteDraft.salesUserIds = []; spSummary(); } return;
      case 'rq-sp-all': if (state.quoteDraft) { const vis = [...document.querySelectorAll('#rq-sales-dd .dd-list label')].filter(l => l.style.display !== 'none').map(l => l.querySelector('[data-rq-sp]').dataset.rqSp); state.quoteDraft.salesUserIds = [...new Set(salesIds(state.quoteDraft).concat(vis))]; spSummary(); } return;
      case 'rq-tpledit-form': { if (!canTpl()) return; const d = state.quoteDraft; const orig = d && d.id && appData.quotes.find(x => x.id === d.id); const x = orig && !canEdit(orig) ? orig : save(true); if (x) { openShare(x, { tpl: state.rqFormTpl }); renderTplEditor(); } return; }
      case 'rq-share': {
        const d = state.quoteDraft; if (!d) return;
        const orig = d.id && appData.quotes.find(x => x.id === d.id);
        const x = orig && !canEdit(orig) ? orig : save(true);
        if (!x) return;
        const tplId = state.rqFormTpl || tpls()[0].id;
        const R = salesIds(x).map(userById).filter(Boolean);
        const withNo = R.filter(u => normPhone(u.mobile));
        if (R.length === 1 && withNo.length === 1) { // one sales person: open WhatsApp straight away
          const u = withNo[0]; const t = tpls().find(z => z.id === tplId) || tpls()[0];
          const msg = personal(fill(t.body, x, true), u.fullName || u.username);
          logShare(x, u.fullName || u.username, normPhone(u.mobile), t.name);
          openExternal(waTo(normPhone(u.mobile), msg));
          return;
        }
        openShare(x, { tpl: tplId, sel: R.map(u => u.id) });
        return;
      }
      case 'rq-pick': { // v9.5.5: open WhatsApp without a number — choose any contact / group there
        const d = state.quoteDraft; if (!d) return;
        const orig = d.id && appData.quotes.find(x => x.id === d.id);
        const x = orig && !canEdit(orig) ? orig : save(true);
        if (!x) return;
        const t = tpls().find(z => z.id === (state.rqFormTpl || tpls()[0].id)) || tpls()[0];
        logShare(x, 'WhatsApp contact / group', '', t.name);
        addLog('WHATSAPP', `Rate Quote #${x.no} shared on WhatsApp`);
        openExternal(waTo('', personal(fill(t.body, x, true), '')));
        return;
      }
      case 'rq-share-card': if (q && canSee(q)) openShare(q); return;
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

  /* ---------- v9.5.1 WhatsApp: templates + send to many people ---------- */
  /** every active user with the mobile number saved in their profile (Team › user › Mobile no.) */
  function people(q) {
    const list = appData.users.filter(u => !u.disabled && u.role !== 'Developer');
    const sp = new Set(q ? salesIds(q) : []);
    return segUsers(q || {}, list).sort((a, b) => (sp.has(b.id) - sp.has(a.id))).map(u => ({ id: u.id, name: u.fullName || u.username, user: u.username || '', phone: normPhone(u.mobile), seg: inSeg(u, q && q.segment) && !!(q && q.segment), dep: inDept(u, q && q.department) }));
  }
  function parseExtra(t) {
    return String(t || '').split(/\n|;/).map(x => x.trim()).filter(Boolean).map((raw, i) => {
      const m = raw.match(/^(.*?)[\s,:\-–]*(\+?\d[\d\s\-]{8,})$/);
      return { id: 'x' + i, raw, name: m ? m[1].trim() : '', phone: normPhone(m ? m[2] : raw) };
    });
  }
  const shareQuote = () => state.rqShare && appData.quotes.find(x => x.id === state.rqShare.qid);
  function openShare(q, opt) {
    opt = opt || {};
    const prev = state.rqShare && state.rqShare.qid === q.id ? state.rqShare : null;
    state.rqShare = prev || { qid: q.id, tpl: tpls()[0].id, sel: [], extra: '', sent: {}, msg: null };
    if (opt.tpl && opt.tpl !== state.rqShare.tpl) { state.rqShare.tpl = opt.tpl; state.rqShare.msg = null; }
    if (opt.sel) state.rqShare.sel = opt.sel.slice();
    else if (!prev) state.rqShare.sel = salesIds(q).slice();
    renderShare();
  }
  function logShare(q, name, phone, tplName) {
    q.shares = (q.shares || []).concat({ name, phone, at: Date.now(), tpl: tplName || '', by: me().fullName }).slice(-200);
    q.updatedAt = Date.now();
    addLog('WHATSAPP', `Rate Quote #${q.no} sent to ${name || '+' + phone}`); window.saveData();
  }
  function openExternal(url) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
  function renderShare() {
    const sh = state.rqShare; const q = shareQuote(); if (!q) return;
    const T = tpls(); const t = T.find(x => x.id === sh.tpl) || T[0]; sh.tpl = t.id;
    const ppl = people(q); const sel = new Set(sh.sel);
    const msg = sh.msg !== null ? sh.msg : fill(t.body, q, true);
    const segN = ppl.filter(p => p.phone && (q.department ? p.dep : p.seg)).length;
    openModal(`📤 WhatsApp · Rate Quote #${E(q.no)}`, `<div class="stack rq-share">
      <div class="rq-shgrid">
        <div class="stack-sm">
          <div class="rq-sh-row"><label>Template</label><div class="row" style="gap:6px;"><select class="input" id="rq-tpl" style="flex:1;min-width:0;">${T.map(x => `<option value="${E(x.id)}" ${x.id === t.id ? 'selected' : ''}>${E(x.name)}</option>`).join('')}</select>${canTpl() ? '<button type="button" class="btn btn-ghost" data-action="rq-tpl-edit" style="padding:6px 10px;font-size:12px;white-space:nowrap;">⚙ Templates</button>' : ''}</div></div>
          <div class="rq-sh-row"><label>Message <span class="hint">· {{name}} becomes each person's name</span></label><textarea class="input rq-msg" id="rq-msg" rows="12">${E(msg)}</textarea></div>
        </div>
        <div class="stack-sm">
          <div class="rq-sh-row"><label>Send to <span class="hint" id="rq-sel-n"></span></label>
            <input class="input" id="rq-ppl-q" placeholder="🔍 Search name, username or number…" style="margin-bottom:6px;"/>
            <div class="rq-ppl">${ppl.map(p => `<label class="rq-p ${p.phone ? '' : 'off'}" data-hay="${E(lc(p.name + ' ' + p.user + ' ' + p.phone))}" title="${p.phone ? '' : 'Add a mobile number in Team › user'}"><input type="checkbox" data-rq-p="${E(p.id)}" ${p.phone ? '' : 'disabled'} ${sel.has(p.id) ? 'checked' : ''}/><span class="rq-av">${E((p.name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</span><span class="rq-pn"><b>${E(p.name)}</b><small>@${E(p.user)} · ${p.phone ? '+' + E(p.phone) : 'no mobile number'}</small></span>${p.dep ? '<span class="rq-tagd">DEPT</span>' : ''}</label>`).join('') || '<div class="hint" style="padding:10px;">No users.</div>'}</div>
            <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap;">
              ${segN ? `<button type="button" class="btn btn-ghost" data-action="rq-p-seg" style="padding:5px 10px;font-size:11.5px;">＋ ${E(q.department || q.segment)} (${segN})</button>` : ''}
              <button type="button" class="btn btn-ghost" data-action="rq-p-all" style="padding:5px 10px;font-size:11.5px;">Select all with number</button>
              <button type="button" class="btn btn-ghost" data-action="rq-p-none" style="padding:5px 10px;font-size:11.5px;">Clear</button>
            </div>
            <textarea class="input" id="rq-extra" rows="2" placeholder="Other numbers — one per line, e.g.  Ramesh 9876543210" style="margin-top:6px;font-size:12.5px;">${E(sh.extra)}</textarea>
          </div>
          <div class="rq-sh-row"><label>Send one by one <span class="hint">· WhatsApp opens for each person, tap Send there and come back</span></label><div id="rq-queue"></div></div>
        </div>
      </div>
      <div class="row" style="justify-content:space-between;gap:6px;flex-wrap:wrap;">
        <span class="row" style="gap:8px;"><button type="button" class="btn btn-ghost" data-action="rq-copy" style="padding:6px 10px;font-size:12px;">📋 Copy message</button>${noEmoBox()}</span>
        <span class="row" style="gap:6px;"><a class="btn" id="rq-any" target="_blank" rel="noopener" style="background:#25D366;color:#fff;padding:7px 12px;font-size:12px;text-decoration:none;">📤 Pick contact / group in WhatsApp</a><button type="button" class="btn btn-ghost" data-action="close-modal" style="padding:6px 12px;">Close</button></span>
      </div>
    </div>`);
    const box = document.querySelector('#modal-root .modal-box'); if (box) box.style.maxWidth = '980px';
    refreshQueue();
  }
  function recipients() {
    const sh = state.rqShare; const sel = new Set(sh.sel);
    return people(shareQuote()).filter(p => sel.has(p.id) && p.phone).concat(parseExtra(sh.extra));
  }
  function refreshQueue() {
    const sh = state.rqShare; const box = document.getElementById('rq-queue'); if (!sh || !box) return;
    const R = recipients(); const msg = sh.msg !== null ? sh.msg : (document.getElementById('rq-msg') || {}).value || '';
    const ok = R.filter(r => r.phone); const sent = ok.filter(r => sh.sent[r.phone]).length;
    const n = document.getElementById('rq-sel-n'); if (n) n.textContent = ok.length ? `· ${ok.length} selected` : '';
    const any = document.getElementById('rq-any'); if (any) any.href = waTo('', personal(msg, ''));
    const next = R.findIndex(r => r.phone && !sh.sent[r.phone]);
    box.innerHTML = R.length ? R.map((r, i) => r.phone
      ? `<div class="rq-q ${sh.sent[r.phone] ? 'done' : ''} ${i === next ? 'next' : ''}"><span class="rq-pn"><b>${E(r.name || '+' + r.phone)}</b><small>+${E(r.phone)}</small></span><a target="_blank" rel="noopener" href="${E(waTo(r.phone, personal(msg, r.name)))}" data-rq-send="${E(r.phone)}" data-name="${E(r.name)}">${sh.sent[r.phone] ? '✓ Sent · again' : 'Send ▶'}</a></div>`
      : `<div class="rq-q bad"><span class="rq-pn"><b>${E(r.raw)}</b><small>Not a valid mobile number</small></span></div>`).join('') +
      (ok.length > 1 ? `<div class="hint" style="font-size:11.5px;">${sent} / ${ok.length} sent${sent === ok.length ? ' ✅ all done' : ''}</div>` : '')
      : '<div class="hint" style="font-size:12px;padding:6px 0;">Tick people above or type numbers.</div>';
  }

  /* template editor */
  const tplCard = (t, i) => `<div class="card" data-tpl-i="${i}" style="padding:10px;"><div class="row" style="gap:6px;"><input class="input" data-tf="name" value="${E(t.name)}" placeholder="Template name" maxlength="60" style="flex:1;min-width:0;"/><button type="button" class="btn btn-ghost" data-action="rq-tpl-del" data-idx="${i}" title="Remove template" style="padding:6px 9px;">✕</button></div><textarea class="input rq-msg" data-tf="body" rows="7" style="margin-top:6px;">${E(t.body)}</textarea><input type="hidden" data-tf="id" value="${E(t.id)}"/></div>`;
  function renderTplEditor(list) {
    state.rqTpls = list || JSON.parse(JSON.stringify(tpls()));
    openModal('⚙ WhatsApp templates · Rate Quote', `<form id="rq-tpl-form" class="stack">
      <div class="hint" style="font-size:11.5px;line-height:1.7;">Placeholders: ${PH.map(x => `<code>{{${x}}}</code>`).join(' ')}<br>A line whose placeholders are all empty is left out automatically.</div>
      <div id="rq-tpl-list" class="stack-sm">${state.rqTpls.map(tplCard).join('')}</div>
      <button type="button" class="btn btn-ghost" data-action="rq-tpl-add">＋ Add template</button>
      <div class="row" style="justify-content:space-between;gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-ghost" data-action="rq-tpl-reset" style="font-size:12px;">↺ Default templates</button><span class="row" style="gap:6px;"><button type="button" class="btn btn-ghost" data-action="rq-tpl-back">Cancel</button><button type="submit" class="btn btn-primary">Save templates</button></span></div>
    </form>`);
    const box = document.querySelector('#modal-root .modal-box'); if (box) box.style.maxWidth = '760px';
  }
  const readTpls = () => [...document.querySelectorAll('#rq-tpl-list [data-tpl-i]')].map(c => ({ id: c.querySelector('[data-tf=id]').value, name: c.querySelector('[data-tf=name]').value.trim(), body: c.querySelector('[data-tf=body]').value }));
  const backToShare = () => { if (shareQuote()) { state.rqShare.msg = null; renderShare(); } else closeModal(); };

  document.addEventListener('input', e => {
    const sh = state.rqShare; if (!sh) return;
    const id = e.target.id;
    if (id === 'rq-msg') { sh.msg = e.target.value; refreshQueue(); }
    else if (id === 'rq-extra') { sh.extra = e.target.value; refreshQueue(); }
    else if (id === 'rq-ppl-q') { const v = lc(e.target.value); document.querySelectorAll('.rq-ppl [data-hay]').forEach(x => { x.style.display = !v || x.dataset.hay.includes(v) ? '' : 'none'; }); }
  }, true);
  document.addEventListener('change', e => {
    const sh = state.rqShare; if (!sh) return;
    if (e.target.id === 'rq-tpl') { sh.tpl = e.target.value; sh.msg = null; const q = shareQuote(); const t = tpls().find(x => x.id === sh.tpl); const ta = document.getElementById('rq-msg'); if (ta && q && t) ta.value = fill(t.body, q, true); refreshQueue(); return; }
    if (e.target.dataset && e.target.dataset.rqP) {
      const id = e.target.dataset.rqP; sh.sel = sh.sel.filter(x => x !== id); if (e.target.checked) sh.sel.push(id); refreshQueue();
    }
  }, true);
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const a = e.target.closest('a[data-rq-send]');
    if (a && state.rqShare) {
      const sh = state.rqShare; const q = shareQuote(); const ph = a.dataset.rqSend; const name = a.dataset.name || '';
      sh.sent[ph] = Date.now();
      if (q) { const t = tpls().find(x => x.id === sh.tpl); logShare(q, name, ph, t ? t.name : ''); }
      setTimeout(refreshQueue, 60); return; // let the link open first
    }
    if (e.target.closest('#rq-any')) { const q = shareQuote(); if (q) addLog('WHATSAPP', `Rate Quote #${q.no} shared on WhatsApp`); return; }
    const btn = e.target.closest('[data-action^="rq-"]'); if (!btn) return;
    const act = btn.dataset.action; const sh = state.rqShare;
    const ppl = () => people(shareQuote());
    const setSel = ids => { sh.sel = ids; document.querySelectorAll('[data-rq-p]').forEach(c => { c.checked = ids.includes(c.dataset.rqP); }); refreshQueue(); };
    switch (act) {
      case 'rq-p-all': stopEv(e); if (sh) setSel(ppl().filter(p => p.phone).map(p => p.id)); return;
      case 'rq-p-none': stopEv(e); if (sh) setSel([]); return;
      case 'rq-p-seg': { stopEv(e); if (!sh) return; const q = shareQuote(); setSel([...new Set(sh.sel.concat(ppl().filter(p => p.phone && (q.department ? p.dep : p.seg)).map(p => p.id)))]); return; }
      case 'rq-copy': {
        stopEv(e); const ta = document.getElementById('rq-msg'); const txt = outText(personal(ta ? ta.value : '', ''));
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => showToast('📋 Message copied', 'success')).catch(() => { if (ta) { ta.select(); document.execCommand('copy'); showToast('📋 Message copied', 'success'); } });
        return;
      }
      case 'rq-tpl-edit': stopEv(e); if (canTpl()) renderTplEditor(); return;
      case 'rq-tpl-back': stopEv(e); backToShare(); return;
      case 'rq-tpl-add': stopEv(e); renderTplEditor(readTpls().concat({ id: 't' + Date.now().toString(36), name: 'New template', body: 'Dear {{name}},\n\n*Rate Quote #{{id}}*\n{{purpose}}\nValid till {{valid}}\n\n— {{sales_name}}' })); setTimeout(() => { const l = document.querySelectorAll('#rq-tpl-list [data-tf=name]'); const x = l[l.length - 1]; if (x) { x.focus(); x.select(); } }, 30); return;
      case 'rq-tpl-del': { stopEv(e); const L = readTpls(); if (L.length <= 1) { showToast('Keep at least one template.', 'error'); return; } L.splice(+btn.dataset.idx, 1); renderTplEditor(L); return; }
      case 'rq-tpl-reset': stopEv(e); renderTplEditor(JSON.parse(JSON.stringify(DEFAULT_TPLS))); return;
    }
  }, true);
  document.addEventListener('submit', e => {
    if (e.target.id !== 'rq-tpl-form') return;
    stopEv(e); if (!canTpl()) return;
    const L = readTpls().filter(t => t.name && t.body.trim()).slice(0, 30);
    if (!L.length) { showToast('Add at least one template with a name and message.', 'error'); return; }
    const ids = new Set(); L.forEach(t => { if (!t.id || ids.has(t.id)) t.id = 't' + Math.random().toString(36).slice(2, 8); ids.add(t.id); });
    S().quoteWaTemplates = L; addLog('SETTINGS', `Rate Quote WhatsApp templates: ${L.length}`); window.saveData();
    showToast(`✓ ${L.length} template(s) saved`, 'success'); backToShare();
  }, true);

  window.taskooQuote = { waText, waLink, validity, salesName, salesFull, creatorName, dmyTime, fill, tpls };
})();
