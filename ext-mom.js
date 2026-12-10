/* TASKOO v9.1.0 — ext-mom.js
   MoM (Minutes of Meeting): create / edit meetings with discussion points, print in the company MoM format,
   share on WhatsApp, and turn points into TASKOO tasks. Data lives in appData.mom and syncs to the
   "TASKOO - MoM" Sheet file (plus a flat "MoMPoints" tab for reports). */
(function () {
  'use strict';
  const E = escapeHtml;
  const S = () => appData.settings;
  const me = () => getCurrentUser();
  appData.mom = appData.mom || [];

  const STATUSES = ['PENDING', 'IN PROGRESS', 'DONE', 'CANCEL'];
  const OLD_TYPES = ['DISCUSS', 'ACTION', 'DECISION', 'FOLLOWUP', 'INFO'];
  /** v9.4.1: point types = the task form's Type options (TASK, DISCUSSION, IDEA…) */
  function TYPES_() { const pf = getPrimaryForm && getPrimaryForm(); const f = pf && pf.fields.find(x => x.key === 'TYPE'); const o = String((f && f.options) || '').split(',').map(x => x.trim()).filter(Boolean); return o.length ? o : OLD_TYPES; }
  const isTaskType = t => /^task$/i.test(String(t || '').trim());
  const plus2 = () => istYmd(Date.now() + 2 * 86400000);
  const DEFAULT_COMPANY = 'Your Company Pvt. Ltd.';

  ICONS.mom = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1zM8 6H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-2M8 11h8M8 15h5"/></svg>';
  window.registerMenuItem({ id: 'mom', label: 'MoM Meetings', icon: 'mom', roles: ['User', 'HOD', 'Main Group', 'Admin', 'Developer'], place: 'side' }, 'tasks');

  /* ---------- helpers ---------- */
  const pad = n => String(n).padStart(2, '0');
  const company = () => String(S().momCompany || DEFAULT_COMPANY);
  const isFull = u => { u = u || me(); return !!u && (u.role === 'Admin' || u.role === 'Developer'); };
  const lc = s => String(s || '').trim().toLowerCase();
  const splitNames = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
  const activeUsers = () => appData.users.filter(u => !u.disabled && u.role !== 'Developer').map(u => u.fullName).filter(Boolean);
  function nowParts() {
    const ms = Date.now();
    const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(ms)).replace(/^24:/, '00:');
    return { ymd: istYmd(ms), hms: t };
  }
  const dmy = ymd => (/^\d{4}-\d{2}-\d{2}/.test(ymd || '') ? `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}` : '');
  const hms = t => (/^\d{2}:\d{2}/.test(t || '') ? (t.length === 5 ? t + ':00' : t.slice(0, 8)) : '');
  const dmyTime = v => { v = String(v || ''); if (!/^\d{4}-\d{2}-\d{2}/.test(v)) return ''; const tm = v.slice(11); return (dmy(v.slice(0, 10)) + (tm ? ' ' + hms(tm) : '')).trim(); };
  const secs = t => { const m = String(t || '').match(/^(\d{2}):(\d{2})(?::(\d{2}))?/); return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) : null; };
  function duration(start, close) {
    const a = secs(start), b = secs(close);
    if (a === null || b === null) return '';
    let d = b - a; if (d < 0) d += 86400;
    return `${pad(Math.floor(d / 3600))}:${pad(Math.floor(d % 3600 / 60))}:${pad(d % 60)}`;
  }
  function segOptions() {
    const pf = getPrimaryForm && getPrimaryForm();
    const f = pf && pf.fields.find(x => x.key === 'SEGMENT');
    return splitNames(f && f.options);
  }
  function nextCode() {
    let n = Number(S().lastMomSeq || 0);
    appData.mom.forEach(m => { const x = String(m.code || '').match(/(\d+)$/); if (x) n = Math.max(n, +x[1]); });
    return { code: 'MOM_ID_' + (n + 1), seq: n + 1 };
  }
  function involves(m, u) {
    u = u || me(); if (!u) return false;
    if (isFull(u)) return true;
    const n = lc(u.fullName);
    return lc(m.createdBy) === n || lc(m.leadBy) === n || (m.regarding || []).some(x => lc(x) === n) || (m.attendees || []).some(x => lc(x) === n) ||
      (m.points || []).some(p => splitNames(p.concern).some(x => lc(x) === n));
  }
  const canEdit = m => isFull() || lc(m.createdBy) === lc(me().fullName) || lc(m.leadBy) === lc(me().fullName);
  const canDelete = m => isFull() || lc(m.createdBy) === lc(me().fullName);
  const visible = () => appData.mom.filter(m => involves(m)).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
  const statusBadge = s => ({ DONE: 'badge-emerald', 'IN PROGRESS': 'badge-blue', CANCEL: 'badge-red' })[s] || 'badge-amber';

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .mom-doc{font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;padding:14px 16px;min-width:720px}
  .mom-doc h1{font-weight:400;font-size:28px;text-align:center;margin:4px 0 18px;letter-spacing:.2px;color:#111}
  .mom-doc table{width:100%;border-collapse:collapse}
  .mom-doc .mom-head td{border:1px solid #222;font-size:11.5px;padding:5px 7px;vertical-align:top;text-transform:uppercase}
  .mom-doc .mom-head td.k{width:13%}
  .mom-doc .mom-head td.k2{width:12%}
  .mom-doc .mom-head td.v2{width:12%}
  .mom-doc .mom-head td.dept{text-align:center;font-size:12.5px}
  .mom-doc .mom-pts{margin-top:14px}
  .mom-doc .mom-pts th{background:#000;color:#fff;font-size:12px;font-weight:700;padding:9px 6px;border:1px solid #000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .mom-doc .mom-pts td{border:1px solid #222;font-size:11px;padding:6px;vertical-align:top}
  .mom-doc .c-date{color:#1D4ED8}.mom-doc .c-topic{color:#1D4ED8;text-transform:uppercase}
  .mom-doc .c-person{color:#7F1D1D;text-transform:uppercase}.mom-doc .c-type{color:#B91C1C;text-transform:uppercase}
  .mom-doc .c-disc{white-space:pre-line}
  .mom-doc .mom-foot{margin-top:10px;font-size:10px;color:#555;display:flex;justify-content:space-between}
  .mom-preview{overflow-x:auto;border-radius:10px;border:1px solid var(--border);background:#fff}
  .mom-card{padding:11px 12px;cursor:pointer}
  .mom-card:hover{border-color:var(--primary,#3b82f6)}
  .mom-chips{display:flex;flex-wrap:wrap;gap:5px}
  .mom-chips label{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;background:var(--bg-input);border:1px solid var(--border);font-size:11.5px;cursor:pointer}
  .mom-chips input{margin:0}
  .mom-pt{padding:9px 10px;background:var(--bg-input)}
  .mom-pt .grid-2{gap:6px}
  .mom-sr{display:inline-flex;width:22px;height:22px;border-radius:50%;align-items:center;justify-content:center;background:var(--primary,#3b82f6);color:#fff;font-size:11px;font-weight:800}
  @media print{#print-area .mom-doc{min-width:0;padding:0}}
  /* v9.3.1 minimal editor + points table */
  .mom-chips label:has(input:checked){background:var(--primary,#3b82f6);border-color:var(--primary,#3b82f6);color:#fff}
  .mom-chips label input{display:none}
  .mom-min .input,.mom-min .select{padding:7px 9px;font-size:12.5px}
  .mom-min details>summary{cursor:pointer;font-size:12px;color:var(--text-muted);list-style:none;padding:4px 0}
  .mom-min details>summary::-webkit-details-marker{display:none}
  .mom-tw{overflow-x:auto;border:1px solid var(--border);border-radius:10px}
  .mom-tbl{width:100%;min-width:920px;border-collapse:collapse;font-size:12px}
  .mom-tbl th{background:var(--bg-input);color:var(--text-muted);font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;padding:7px 6px;text-align:left;border-bottom:1px solid var(--border);white-space:nowrap}
  .mom-tbl td{border-bottom:1px solid var(--border);padding:3px 4px;vertical-align:top}
  .mom-tbl tr:last-child td{border-bottom:0}
  .mom-tbl td.sr{width:34px;text-align:center;font-weight:800;color:var(--text-muted);padding-top:9px}
  .mom-tbl input,.mom-tbl select,.mom-tbl textarea{width:100%;background:transparent;border:1px solid transparent;border-radius:6px;color:inherit;font:inherit;padding:5px 6px;box-sizing:border-box}
  .mom-tbl input:focus,.mom-tbl select:focus,.mom-tbl textarea:focus{border-color:var(--primary,#3b82f6);background:var(--bg-input);outline:0}
  .mom-tbl select{appearance:auto}
  .mom-tbl select option{background:var(--bg-card,#1e293b);color:var(--text,#e2e8f0)}
  .mom-tbl textarea{resize:vertical;min-height:30px;field-sizing:content}
  .mom-tbl .x{background:none;border:0;color:var(--text-muted);cursor:pointer;font-size:14px;padding:6px}
  .mom-tbl .x:hover{color:var(--red,#ef4444)}
  .mom-addrow{width:100%;justify-content:center;border-style:dashed !important}
  /* v9.4.3 points: cards on phones, one row per point on wide screens */
  .mp-wrap{container-type:inline-size;display:flex;flex-direction:column;gap:8px}
  .mp-head{display:none}
  .mp-row{display:grid;grid-template-columns:1fr 1fr;grid-template-areas:'sr sr' 'at at' 'topic tl' 'disc disc' 'con type';gap:6px 8px;padding:10px;border:1px solid var(--border);border-radius:12px;background:var(--bg-input);position:relative}
  .mp-c{min-width:0;display:flex;flex-direction:column;gap:2px}
  .mp-c small{font-size:10px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--text-muted)}
  .mp-row input,.mp-row select,.mp-row textarea{width:100%;box-sizing:border-box;background:var(--bg-card,transparent);border:1px solid var(--border);border-radius:8px;color:inherit;font:inherit;font-size:12.5px;padding:7px 8px;min-height:34px}
  .mp-row input:focus,.mp-row select:focus,.mp-row textarea:focus{border-color:var(--primary,#3b82f6);outline:0;box-shadow:0 0 0 3px rgba(59,130,246,.15)}
  .mp-row select option{background:var(--bg-card,#1e293b);color:var(--text,#e2e8f0)}
  .mp-row textarea{resize:vertical;min-height:38px;field-sizing:content;line-height:1.4}
  .mp-sr{grid-column:1/-1;flex-direction:row;align-items:center;gap:10px;padding-right:34px}
  .mp-no{display:inline-flex;width:24px;height:24px;border-radius:50%;background:var(--primary,#3b82f6);color:#fff;font-size:11.5px;font-weight:800;align-items:center;justify-content:center;flex:none}
  .mp-pr{display:inline-flex;align-items:center;gap:4px;font-size:12px;cursor:pointer;color:var(--text-muted)}
  .mp-pr input{width:16px !important;height:16px;min-height:0 !important;padding:0 !important;margin:0}
  .mp-sr{grid-area:sr}.mp-at{grid-area:at}.mp-topic{grid-area:topic}.mp-tl{grid-area:tl}.mp-disc{grid-area:disc}.mp-con{grid-area:con}.mp-type{grid-area:type}
  .mp-x{position:absolute;top:6px;right:6px}
  .mp-row .x{background:none;border:0;color:var(--text-muted);cursor:pointer;font-size:15px;padding:6px 8px;border-radius:8px}
  .mp-row .x:hover{color:var(--red,#ef4444);background:rgba(239,68,68,.1)}
  .mp-task{margin-top:4px;justify-content:center;white-space:nowrap;font-size:11px !important;padding:5px 8px !important}
  span.mp-task{display:block;text-align:center}
  @container (min-width: 560px){
    .mp-row{grid-template-columns:1.3fr 1fr 1fr;grid-template-areas:'sr sr sr' 'at topic tl' 'con type type' 'disc disc disc'}
  }
  @container (min-width: 800px){
    .mp-wrap{gap:0;border:1px solid var(--border);border-radius:12px;overflow:hidden}
    .mp-head,.mp-row{grid-template-columns:40px 190px minmax(110px,1fr) minmax(140px,1.2fr) 150px 140px 34px}
    .mp-head{display:grid;gap:6px;padding:8px 10px;background:var(--bg-input);border-bottom:1px solid var(--border);font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:var(--text-muted)}
    .mp-row{gap:6px;border:0;border-bottom:1px solid var(--border);border-radius:0;background:transparent;padding:7px 10px;align-items:start}
    .mp-row:last-child{border-bottom:0}
    .mp-row:hover{background:var(--bg-input)}
    .mp-c small{display:none}
    .mp-row{grid-template-areas:'sr at topic con type tl x' 'sr disc disc disc disc disc x'}
    .mp-x{grid-area:x}
    .mp-disc textarea{min-height:34px}
    .mp-sr{flex-direction:column;align-items:center;gap:4px;padding:4px 0 0}
    .mp-pr span{display:none}
    .mp-x{position:static}
    .mp-row input,.mp-row select,.mp-row textarea{background:transparent;border-color:transparent}
    .mp-row:hover input,.mp-row:hover select,.mp-row:hover textarea{border-color:var(--border)}
  }
  .mom-dd{position:relative}
  .mom-dd>summary{list-style:none;cursor:pointer;background:var(--bg-input);border:1px solid var(--border);border-radius:10px;padding:8px 30px 8px 10px;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:20px}
  .mom-dd>summary::-webkit-details-marker{display:none}
  .mom-dd>summary::after{content:'▾';position:absolute;right:11px;top:9px;color:var(--text-muted);transition:transform .15s}
  .mom-dd[open]>summary::after{transform:rotate(180deg)}
  .mom-dd>summary b{display:inline-flex;min-width:20px;height:20px;border-radius:999px;background:var(--primary,#3b82f6);color:#fff;font-size:11px;align-items:center;justify-content:center;margin-right:6px;padding:0 5px}
  .mom-dd .dd-ph{color:var(--text-muted)}
  .mom-dd[open]>summary{border-color:var(--primary,#3b82f6);box-shadow:0 0 0 3px rgba(59,130,246,.15)}
  .mom-dd .dd-panel{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:40;border:1px solid var(--border);border-radius:12px;background:var(--bg-card,#1e293b);box-shadow:0 12px 32px rgba(0,0,0,.35);padding:6px;min-width:240px}
  .mom-dd .dd-q{width:100%;box-sizing:border-box;background:var(--bg-input);border:1px solid var(--border);border-radius:8px;color:inherit;padding:7px 9px;font-size:12.5px;margin-bottom:4px}
  .mom-dd .dd-list{max-height:250px;overflow:auto}
  .mom-dd .dd-list label{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:9px;font-size:12.5px;cursor:pointer}
  .mom-dd .dd-list label:hover{background:var(--bg-input)}
  .mom-dd .dd-list label.on{background:rgba(59,130,246,.14)}
  .mom-dd .dd-list input{display:none}
  .mom-dd .dd-av{width:26px;height:26px;border-radius:50%;background:var(--primary,#3b82f6);color:#fff;font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none}
  .mom-dd .dd-nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mom-dd .dd-ck{width:18px;height:18px;border-radius:5px;border:2px solid var(--text-muted);display:flex;align-items:center;justify-content:center;font-size:11px;color:transparent;flex:none}
  .mom-dd .dd-list label.on .dd-ck{background:var(--primary,#3b82f6);border-color:var(--primary,#3b82f6);color:#fff}
  .mom-dd .dd-foot{display:flex;gap:5px;align-items:center;justify-content:flex-end;border-top:1px solid var(--border);margin-top:4px;padding-top:6px}
  .mom-dd .dd-foot .dd-cnt{margin-right:auto}
  .mom-dd .dd-foot .btn{padding:5px 11px;font-size:11.5px}
  .mp-row.np>.mp-c:not(.mp-sr){opacity:.45}
  .mom-tbl input[type=checkbox]{width:16px;height:16px;margin:8px auto 0;display:block;cursor:pointer}
  `;
  document.head.appendChild(css);

  /* ---------- print document ---------- */
  const taskCodeOf = p => { const t = p.taskId && appData.tasks.find(x => x.TASK_ID === p.taskId); return t ? t.TASK_ : ''; };
  function docHtml(m) {
    const pts = (m.points || []).filter(p => p.print !== false);
    return `<div class="mom-doc">
      <h1>${E(company())}(MoM)</h1>
      <table class="mom-head">
        <tr><td class="k">Meeting ID:</td><td>${E(m.code || '')}</td><td class="k2">Date :</td><td class="v2">${E(dmy(m.date))}</td></tr>
        <tr><td class="k" rowspan="2">Regarding Person :</td><td rowspan="2">${E((m.regarding || []).join(', '))}</td><td class="k2">Start Time :</td><td class="v2">${E(hms(m.start))}</td></tr>
        <tr><td class="k2">Closing Time :</td><td class="v2">${E(hms(m.close))}</td></tr>
        <tr><td class="k" rowspan="2">Atten Person:</td><td rowspan="2">${E((m.attendees || []).join(', '))}</td><td class="k2">Duration :</td><td class="v2">${E(duration(m.start, m.close))}</td></tr>
        <tr><td class="k2">Segment :</td><td class="v2">${E(m.segment || '')}</td></tr>
        <tr><td class="k">Lead By:</td><td>${E(m.leadBy || '')}</td><td class="k2">Department :</td><td class="v2">${E(m.department || '')}</td></tr>
        <tr><td class="k" rowspan="2">Agenda :</td><td rowspan="2">${E(m.agenda || '')}</td><td class="k2">Status :</td><td class="v2">${E(m.status || '')}</td></tr>
        <tr><td class="dept" colspan="2">${E(m.department ? m.department + ' DEPARTMENT' : '')}</td></tr>
      </table>
      <table class="mom-pts">
        <thead><tr><th style="width:5%">SR</th><th style="width:12%">DATE</th><th style="width:14%">TOPIC</th><th>DISCUSS</th><th style="width:14%">CONCERN PERSON</th><th style="width:9%">TYPE</th><th style="width:10%">TIME LINE</th></tr></thead>
        <tbody>${pts.length ? pts.map((p, i) => `<tr>
          <td style="text-align:center">${i + 1}</td>
          <td class="c-date">${E(dmyTime(p.at))}</td>
          <td class="c-topic">${E(p.topic || '')}</td>
          <td class="c-disc">${E(p.discuss || '')}</td>
          <td class="c-person">${E(p.concern || '')}</td>
          <td class="c-type">${E(p.type || '')}${taskCodeOf(p) ? `<br><b>${E(taskCodeOf(p))}</b>` : ''}</td>
          <td>${E(dmy(p.timeline))}</td></tr>`).join('') : '<tr><td colspan="7" style="text-align:center;color:#777">No points</td></tr>'}</tbody>
      </table>
      <div class="mom-foot"><span>Prepared by: ${E(m.createdBy || '')}</span><span>Printed: ${E(fmtIST(Date.now()))} IST · TASKOO</span></div>
    </div>`;
  }
  function fullDocHtml(m) {
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${E(m.code || 'MoM')}</title><style>@page{size:A4 landscape;margin:10mm}body{margin:0}${css.textContent}</style></head><body>${docHtml(m)}</body></html>`;
  }
  function printMom(m) {
    if (!hasPerm('PRINT')) return requirePerm('PRINT');
    addLog('PRINTED', `Printed MoM ${m.code}`);
    if (window.AndroidBridge && AndroidBridge.print) { AndroidBridge.print(fullDocHtml(m), 'TASKOO ' + m.code); return; }
    const area = document.getElementById('print-area');
    if (!area) return;
    let pageCss = document.getElementById('mom-page-css');
    if (!pageCss) { pageCss = document.createElement('style'); pageCss.id = 'mom-page-css'; document.head.appendChild(pageCss); }
    pageCss.textContent = '@page{size:A4 landscape;margin:10mm}';
    area.innerHTML = docHtml(m);
    try { window.print(); } catch (e) { showToast('Print failed — use Download.', 'error'); }
    setTimeout(() => { pageCss.textContent = ''; }, 1500);
  }
  function waText(m) {
    const L = [`*${company()} — MoM*`, `🆔 ${m.code}  ·  📅 ${dmy(m.date)}`];
    if (m.start || m.close) L.push(`⏱ ${hms(m.start) || '-'} → ${hms(m.close) || '-'}${duration(m.start, m.close) ? ' (' + duration(m.start, m.close) + ')' : ''}`);
    if (m.agenda) L.push(`📋 Agenda: ${m.agenda}`);
    if (m.leadBy) L.push(`👤 Lead by: ${m.leadBy}`);
    if ((m.attendees || []).length) L.push(`👥 Attended: ${m.attendees.join(', ')}`);
    if (m.segment || m.department) L.push(`🏷 ${[m.segment, m.department].filter(Boolean).join(' · ')}`);
    (m.points || []).filter(p => p.print !== false).forEach((p, i) => {
      if (i === 0) L.push('', '*Points*');
      L.push(`${i + 1}. ${p.topic ? '[' + p.topic + '] ' : ''}${p.discuss || ''}${p.concern ? ' — 👤 ' + p.concern : ''}${p.timeline ? ' · ⏰ ' + dmy(p.timeline) : ''}${p.type ? ' · ' + p.type : ''}${taskCodeOf(p) ? ' · ✅ ' + taskCodeOf(p) : ''}`);
    });
    L.push('', `Status: ${m.status || '-'}`);
    return L.join('\n');
  }

  /* ---------- draft handling ---------- */
  function newDraft() {
    const n = nowParts();
    return { id: '', code: '', date: n.ymd, start: '', close: '', regarding: [], attendees: [], regardingOther: '', attendeesOther: '', leadBy: me().fullName, agenda: '', segment: '', pr: '', status: 'PENDING', department: '', points: [] };
  }
  function toDraft(m) {
    const d = JSON.parse(JSON.stringify(m));
    const users = new Set(activeUsers().map(lc));
    ['regarding', 'attendees'].forEach(k => {
      d[k + 'Other'] = (d[k] || []).filter(x => !users.has(lc(x))).join(', ');
      d[k] = (d[k] || []).filter(x => users.has(lc(x)));
    });
    d.points = d.points || [];
    return d;
  }
  function newPoint() { const n = nowParts(); const T = TYPES_(); return { id: 'P' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: `${n.ymd}T${n.hms}`, topic: '', discuss: '', concern: '', type: T.find(x => /discuss/i.test(x)) || T[0], timeline: plus2(), taskId: '' }; }
  function collect(d) {
    const out = Object.assign({}, d);
    ['regarding', 'attendees'].forEach(k => {
      const seen = new Set(); out[k] = (d[k] || []).concat(splitNames(d[k + 'Other'])).filter(x => { const l = lc(x); if (seen.has(l)) return false; seen.add(l); return true; });
      delete out[k + 'Other'];
    });
    out.points = (d.points || []).filter(p => String(p.topic || '').trim() || String(p.discuss || '').trim() || String(p.concern || '').trim()).map(p => Object.assign({}, p, { topic: String(p.topic || '').trim(), discuss: String(p.discuss || '').trim(), concern: String(p.concern || '').trim() }));
    ['agenda', 'leadBy', 'department'].forEach(k => { out[k] = String(out[k] || '').trim(); });
    return out;
  }

  /* ---------- screens ---------- */
  function renderList() {
    const tab = state.momTab || 'ALL';
    const all = visible();
    const list = tab === 'ALL' ? all : all.filter(m => (tab === 'OPEN' ? m.status !== 'DONE' && m.status !== 'CANCEL' : m.status === tab));
    const open = all.filter(m => m.status !== 'DONE' && m.status !== 'CANCEL').length;
    return `<div class="stack">
      <div class="card row-between" style="gap:8px;flex-wrap:wrap;">
        <div><b style="font-size:15px;">📝 MoM — Minutes of Meeting</b><div class="hint">${all.length} meeting(s) · ${open} open · ${E(company())}</div></div>
        <div class="row" style="gap:6px;">
          ${isFull() ? '<button type="button" class="btn btn-ghost" data-action="mom-company" style="padding:6px 10px;font-size:11.5px;" title="Company name on MoM print">⚙ Company</button>' : ''}
          <button type="button" class="btn btn-primary" data-action="mom-new" style="padding:7px 12px;">＋ New MoM</button>
        </div>
      </div>
      <input class="input" id="mom-search" placeholder="🔍 Search meeting ID, agenda, person, topic…" value="${E(state.momQ || '')}"/>
      <div class="tm-tabs">
        ${[['ALL', 'All'], ['OPEN', 'Open'], ['DONE', 'Done'], ['CANCEL', 'Cancelled']].map(([v, l]) => `<button type="button" data-action="mom-tab" data-val="${v}" class="${tab === v ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      <div class="stack-sm" id="mom-list">
      ${list.map(m => {
        const hay = [m.code, m.agenda, m.leadBy, m.department, m.segment, (m.regarding || []).join(' '), (m.attendees || []).join(' '), (m.points || []).map(p => p.topic + ' ' + p.discuss + ' ' + p.concern).join(' ')].join(' ').toLowerCase();
        const tasks = (m.points || []).filter(p => p.taskId).length;
        return `<div class="card mom-card anim-card" data-action="mom-open" data-id="${E(m.id)}" data-hay="${E(hay)}" style="border-left:3px solid ${m.status === 'DONE' ? '#10B981' : m.status === 'CANCEL' ? '#EF4444' : '#F59E0B'};">
          <div class="row-between" style="gap:6px;">
            <span class="row" style="gap:5px;"><span class="badge badge-blue">${E(m.code)}</span><span class="badge ${statusBadge(m.status)}">${E(m.status || 'PENDING')}</span></span>
            <span class="hint" style="font-size:11px;">📅 ${E(dmy(m.date))}${m.start ? ' · ' + E(hms(m.start).slice(0, 5)) : ''}</span>
          </div>
          <div style="font-size:13.5px;font-weight:800;margin-top:5px;">${E(m.agenda || 'No agenda')}</div>
          <div class="hint" style="font-size:11.5px;margin-top:3px;">👤 Lead: ${E(m.leadBy || '-')} · 👥 ${(m.attendees || []).length} attended · 💬 ${(m.points || []).length} point(s)${tasks ? ' · ✅ ' + tasks + ' task(s)' : ''}${m.department ? ' · 🏢 ' + E(m.department) : ''}</div>
        </div>`;
      }).join('') || `<div class="card hint" style="text-align:center;padding:26px;">No MoM yet. Tap <b>＋ New MoM</b> to record a meeting.</div>`}
      </div>
    </div>`;
  }

  function renderView(m) {
    const ed = canEdit(m);
    const open = (m.points || []).filter(p => p.concern && !p.taskId && isTaskType(p.type)).length;
    const wa = window.taskooWaHref('', waText(m));
    return `<div class="stack">
      <div class="card stack-sm">
        <div class="row-between" style="gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost" data-action="mom-back" style="padding:5px 10px;font-size:12px;">‹ All MoM</button>
          <span class="row" style="gap:5px;"><span class="badge badge-blue">${E(m.code)}</span><span class="badge ${statusBadge(m.status)}">${E(m.status || 'PENDING')}</span></span>
        </div>
        <div class="grid-2" style="gap:6px;">
          ${ed ? `<button type="button" class="btn btn-primary" data-action="mom-edit" data-id="${E(m.id)}">✏ Edit</button>` : ''}
          <button type="button" class="btn btn-ghost" data-action="mom-print" data-id="${E(m.id)}">🖨 Print</button>
          <a class="btn btn-wa" href="${E(wa)}" target="_blank" rel="noopener" data-mom-wa="${E(m.id)}" style="text-decoration:none;justify-content:center;grid-column:1/-1;background:#25D366;color:#fff;">📤 Pick contact / group in WhatsApp</a>
          <button type="button" class="btn btn-ghost" data-action="mom-download" data-id="${E(m.id)}">⬇ Download</button>
          ${ed && open ? `<button type="button" class="btn btn-ghost" data-action="mom-tasks-all" data-id="${E(m.id)}" style="grid-column:1/-1;">✅ Create tasks for ${open} TASK point(s)</button>` : ''}
          ${canDelete(m) ? `<button type="button" class="btn btn-danger" data-action="mom-delete" data-id="${E(m.id)}" style="grid-column:1/-1;">🗑 Delete MoM</button>` : ''}
        </div>
      </div>
      ${(m.points || []).some(p => p.taskId) ? `<div class="card stack-sm"><b style="font-size:13px;">✅ Tasks from this meeting</b>${m.points.filter(p => p.taskId).map(p => {
        const t = appData.tasks.find(x => x.TASK_ID === p.taskId);
        return `<div class="row-between" style="font-size:12px;gap:6px;"><span>${t ? `<span class="badge badge-blue">${E(t.TASK_)}</span> ${E(t.TASK || '')}` : '<span class="hint">Task deleted</span>'}</span>${t ? `<span class="row" style="gap:5px;"><span class="badge badge-gray">${E(t.STATUS || '')}</span><button type="button" class="btn btn-ghost" data-action="open-task" data-id="${E(t.TASK_ID)}" style="padding:3px 8px;font-size:11px;">Open ›</button></span>` : ''}</div>`;
      }).join('')}</div>` : ''}
      <div class="mom-preview">${docHtml(m)}</div>
      <div class="hint" style="font-size:10.5px;text-align:center;">Created by ${E(m.createdBy || '-')} · ${E(fmtISTShort(m.createdAt))}${m.updatedAt && m.updatedAt !== m.createdAt ? ' · Updated ' + E(fmtISTShort(m.updatedAt)) + (m.updatedBy ? ' by ' + E(m.updatedBy) : '') : ''}</div>
    </div>`;
  }

  /** v9.6.3: Regarding list = people of the segment (and of the department when one is picked: Segment ∩ Department) */
  function peopleFor(d) {
    const seg = d.segment, dep = d.department, T = window.taskooSegments;
    const mg = u => (window.memberGroups ? memberGroups(u) : [u.group]);
    let list = appData.users.filter(u => !u.disabled && u.role !== 'Developer');
    if (seg && T) {
      if (dep && T.deptUsers) { const ok = new Set(T.deptUsers(dep, seg).map(u => u.id)); list = list.filter(u => ok.has(u.id)); }
      else {
        const anySeg = appData.users.some(u => T.userSegments(u).length);
        const gs = T.formGroups ? T.formGroups(seg) : T.groupsOf(seg);
        list = list.filter(u => anySeg ? T.userSegments(u).includes(seg) : mg(u).some(g => gs.includes(g)));
      }
    } else if (dep) list = list.filter(u => mg(u).includes(dep));
    return list.sort((a, b) => a.fullName.localeCompare(b.fullName)).map(u => u.fullName);
  }
  /** v9.6.3: names picked in Regarding (+ the typed "other" names) — Attended and Concern choose from these */
  function regardingNames(d) {
    const other = String(d.regardingOther || '').split(',').map(x => x.trim()).filter(Boolean);
    return [...new Set((d.regarding || []).concat(other))];
  }
  function deptOptions(d) {
    const all = window.allGroups ? allGroups() : [];
    const T = window.taskooSegments;
    const gs = d.segment && T ? (T.formGroups ? T.formGroups(d.segment) : T.groupsOf(d.segment)) : [];
    return gs.length ? gs : all;
  }
  function ddHtml(kind, d, label) {
    const sel = d[kind] || []; const selL = new Set(sel.map(lc));
    const att = kind === 'attendees'; // v9.6.3: Attended = chosen from the Regarding people
    const names = [...new Set((att ? regardingNames(d) : peopleFor(d)).concat(sel))];
    const ph = att ? (regardingNames(d).length ? 'Select from Regarding…' : 'First pick people in Regarding') : d.segment ? `Select from ${d.segment}…` : 'Select people…';
    const sum = sel.length ? `<b>${sel.length}</b> <span>${E(sel.join(', '))}</span>` : `<span class="dd-ph">${E(ph)}</span>`;
    return `<div data-dd-wrap="${kind}"><label class="label">${label}</label><details class="mom-dd" data-dd="${kind}"><summary>${sum}</summary><div class="dd-panel">
        <input class="dd-q" data-dd-q placeholder="🔍 Search name…" autocomplete="off"/>
        <div class="dd-list">${names.map(n => `<label class="${selL.has(lc(n)) ? 'on' : ''}"><input type="checkbox" data-mchip="${kind}" value="${E(n)}" ${selL.has(lc(n)) ? 'checked' : ''}/><span class="dd-av">${E(n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</span><span class="dd-nm">${E(n)}</span><span class="dd-ck">✓</span></label>`).join('') || `<div class="hint" style="padding:10px;">${att ? 'Pick people in 🎯 Regarding first — Attended is chosen from them.' : `No user in ${E([d.segment, d.department].filter(Boolean).join(' + ') || 'this list')}. Add users to the segment in Team › Segments.`}</div>`}</div>
        <div class="dd-foot"><span class="hint dd-cnt">${sel.length} selected</span><button type="button" class="btn btn-ghost" data-action="mom-dd-clear">Clear</button><button type="button" class="btn btn-ghost" data-action="mom-dd-all">Select all</button><button type="button" class="btn btn-primary" data-action="mom-dd-done">Done</button></div>
      </div></details>
      <input class="input" data-mf="${kind}Other" value="${E(d[kind + 'Other'] || '')}" placeholder="+ Other names (comma separated)" style="margin-top:4px;padding:5px 8px;font-size:11.5px;"/></div>`;
  }
  function ddRefresh(det) {
    if (!det) return; const kind = det.dataset.dd; const v = state.momDraft ? (state.momDraft[kind] || []) : [];
    const sm = det.querySelector('summary'); const segN = state.momDraft && state.momDraft.segment;
    const ph = kind === 'attendees' ? (regardingNames(state.momDraft || {}).length ? 'Select from Regarding…' : 'First pick people in Regarding') : segN ? 'Select from ' + segN + '…' : 'Select people…';
    if (sm) sm.innerHTML = v.length ? `<b>${v.length}</b> <span>${E(v.join(', '))}</span>` : `<span class="dd-ph">${E(ph)}</span>`;
    det.querySelectorAll('.dd-list label').forEach(l => { const c = l.querySelector('input'); l.classList.toggle('on', !!(c && c.checked)); });
    const cnt = det.querySelector('.dd-cnt'); if (cnt) cnt.textContent = v.length + ' selected';
  }
  function chipsHtml(kind, d) {
    const sel = new Set((d[kind] || []).map(lc));
    return `<div class="mom-chips">${activeUsers().map(n => `<label><input type="checkbox" data-mchip="${kind}" value="${E(n)}" ${sel.has(lc(n)) ? 'checked' : ''}/>${E(n)}</label>`).join('') || '<span class="hint">No users</span>'}</div>
      <input class="input" data-mf="${kind}Other" value="${E(d[kind + 'Other'] || '')}" placeholder="+ Other names (comma separated)" style="margin-top:4px;padding:5px 8px;font-size:11.5px;"/>`;
  }
  function pointRow(p, i) {
    const t = p.taskId && appData.tasks.find(x => x.TASK_ID === p.taskId);
    const types = [...new Set(TYPES_().concat(p.type ? [p.type] : []))];
    const act = t ? `<span class="badge badge-blue mp-task" title="${E(t.TASK || '')}">✅ ${E(t.TASK_)}</span>`
      : isTaskType(p.type) ? `<button type="button" class="btn btn-primary mp-task" data-action="mom-pt-task" data-idx="${i}">⚡ Create task</button>` : '';
    return `<div class="mp-row ${p.print === false ? 'np' : ''}" data-mpt="${i}">
      <div class="mp-c mp-sr"><span class="mp-no">${i + 1}</span><label class="mp-pr" title="Show in print / WhatsApp"><input type="checkbox" data-mp="${i}" data-mk="print" ${p.print !== false ? 'checked' : ''}/><span>🖨</span></label></div>
      <div class="mp-c mp-at"><small>Date &amp; time</small><input type="datetime-local" step="1" data-mp="${i}" data-mk="at" value="${E(String(p.at || '').slice(0, 19))}"/></div>
      <div class="mp-c mp-topic"><small>Topic</small><input list="mom-topics" data-mp="${i}" data-mk="topic" value="${E(p.topic || '')}" placeholder="Topic"/></div>
      <div class="mp-c mp-disc"><small>Discuss</small><textarea rows="1" data-mp="${i}" data-mk="discuss" placeholder="What was discussed / decided…">${E(p.discuss || '')}</textarea></div>
      <div class="mp-c mp-con"><small>Concern</small><input list="mom-concern" data-mp="${i}" data-mk="concern" value="${E(p.concern || '')}" placeholder="Who"/></div>
      <div class="mp-c mp-type"><small>Type</small><select data-mp="${i}" data-mk="type">${types.map(x => `<option ${p.type === x ? 'selected' : ''}>${E(x)}</option>`).join('')}</select>${act}</div>
      <div class="mp-c mp-tl"><small>Time line</small><input type="date" data-mp="${i}" data-mk="timeline" value="${E(p.timeline || '')}"/></div>
      <div class="mp-c mp-x"><button type="button" class="x" data-action="mom-del-point" data-idx="${i}" title="Remove point ${i + 1}">✕</button></div>
    </div>`;
  }
  function renderEditor(d) {
    const topics = [...new Set((S().momTopics || []).concat(appData.mom.flatMap(m => (m.points || []).map(p => p.topic))).filter(Boolean))].slice(0, 120);
    const depts = [...new Set(appData.mom.map(m => m.department).filter(Boolean).concat(window.allGroups ? window.allGroups() : []))];
    const pts = d.points || [];
    const dur = duration(d.start, d.close);
    const extra = [d.leadBy && 'Lead: ' + d.leadBy, d.status].filter(Boolean).join(' · ');
    return `<form id="mom-form" class="stack mom-min" data-mom-form autocomplete="off">
      <div class="card row-between" style="gap:6px;padding:8px 10px;">
        <button type="button" class="btn btn-ghost" data-action="mom-cancel" style="padding:5px 10px;font-size:12px;">‹ Cancel</button>
        <b style="font-size:13.5px;">${d.id ? 'Edit ' + E(d.code) : '📝 New MoM'} <span class="hint" style="font-weight:400;">${d.id ? '' : E(nextCode().code)}</span></b>
        <button type="submit" class="btn btn-primary" style="padding:6px 14px;">💾 Save</button>
      </div>
      <div class="card stack-sm">
        <input class="input" data-mf="agenda" maxlength="400" value="${E(d.agenda || '')}" placeholder="Agenda * — e.g. MONTHLY GENERAL MEETING" required style="font-size:14px;font-weight:600;"/>
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;">
          <input type="date" class="input" data-mf="date" value="${E(d.date || '')}" required style="flex:1 1 130px;"/>
          <div class="row" style="gap:3px;flex:1 1 150px;"><input type="time" step="1" class="input" data-mf="start" value="${E(d.start || '')}" title="Start time"/><button type="button" class="btn btn-ghost" data-action="mom-now" data-k="start" style="padding:5px 8px;font-size:11px;" title="Start now">▶</button></div>
          <div class="row" style="gap:3px;flex:1 1 150px;"><input type="time" step="1" class="input" data-mf="close" value="${E(d.close || '')}" title="Closing time"/><button type="button" class="btn btn-ghost" data-action="mom-now" data-k="close" style="padding:5px 8px;font-size:11px;" title="End now">⏹</button></div>
          <span class="hint" id="mom-dur" style="white-space:nowrap;">${dur ? '⏱ ' + E(dur) : ''}</span>
        </div>
        <div class="grid-2" style="gap:6px;">
          <div><label class="label">Segment</label><select class="select" data-mf="segment"><option value="">— All —</option>${segOptions().map(s => `<option ${d.segment === s ? 'selected' : ''}>${E(s)}</option>`).join('')}</select></div>
          <div><label class="label">Department</label><select class="select" data-mf="department"><option value="">— All —</option>${[...new Set(deptOptions(d).concat(d.department ? [d.department] : []))].map(g => `<option ${d.department === g ? 'selected' : ''}>${E(g)}</option>`).join('')}</select></div>
          ${ddHtml('regarding', d, '🎯 Regarding')}
          ${ddHtml('attendees', d, '👥 Attended')}
        </div>
        <details>
          <summary>⚙ More details${extra ? ' — ' + E(extra) : ''} ▾</summary>
          <div class="grid-2" style="gap:6px;margin-top:6px;">
            <div><label class="label">Lead by</label><input class="input" list="mom-people" data-mf="leadBy" value="${E(d.leadBy || '')}"/></div>
            <div><label class="label">Status</label><select class="select" data-mf="status">${STATUSES.map(s => `<option ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
          </div>
        </details>
      </div>
      <div class="card stack-sm">
        <div class="row-between"><b style="font-size:13px;">💬 Points (${pts.length})</b><span class="hint">Enter = next point</span></div>
        ${pts.length ? `<div class="mp-wrap"><div class="mp-head"><span>#</span><span>Date &amp; time</span><span>Topic</span><span>Concern</span><span>Type</span><span>Time line</span><span></span></div>${pts.map(pointRow).join('')}</div>` : ''}
        <button type="button" class="btn btn-ghost mom-addrow" data-action="mom-add-point">＋ Add point ${pts.length + 1}</button>
      </div>
      <datalist id="mom-people">${(peopleFor(d).length ? peopleFor(d) : activeUsers()).map(n => `<option value="${E(n)}"></option>`).join('')}</datalist>
      <datalist id="mom-concern">${concernOpts(d)}</datalist>
      <datalist id="mom-topics">${topics.map(n => `<option value="${E(n)}"></option>`).join('')}</datalist>
      <datalist id="mom-depts">${depts.map(n => `<option value="${E(n)}"></option>`).join('')}</datalist>
    </form>`;
  }

  function renderMom() {
    if (state.momDraft) return renderEditor(state.momDraft);
    const m = state.momView && appData.mom.find(x => x.id === state.momView);
    if (m && involves(m)) return renderView(m);
    state.momView = null;
    return renderList();
  }

  const _active = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'mom' && me() && (!window.canSeePage || window.canSeePage('mom'))) return renderMom();
    return _active();
  };
  const _title = window.getScreenTitle;
  window.getScreenTitle = function () {
    if (state.screen === 'mom') return state.momDraft ? (state.momDraft.id ? 'Edit MoM' : 'New MoM') : 'MoM Meetings';
    return _title();
  };

  /* ---------- tasks from points ---------- */
  function uniqueTaskCode() {
    const used = new Set();
    (appData.tasks || []).concat(appData.trash || []).forEach(x => { if (x && x.TASK_) used.add(String(x.TASK_).trim().toUpperCase()); });
    let code = window.nextTaskCode(); let guard = 0;
    while (used.has(code.toUpperCase()) && guard++ < 500) { const x = code.match(/^(.*?)(\d+)$/); code = x ? x[1] + (parseInt(x[2], 10) + 1) : 'LPT-' + (Date.now() % 100000); }
    const s = code.match(/LPT-(\d+)/i); if (s) S().lastTaskSeq = Math.max(Number(S().lastTaskSeq || 0), parseInt(s[1], 10));
    return code;
  }
  function taskFromPoint(m, p) {
    const u = me();
    const firstConcern = splitNames(p.concern)[0] || '';
    const cu = appData.users.find(x => lc(x.fullName) === lc(firstConcern));
    const pf = getPrimaryForm();
    const typeOpts = splitNames((pf.fields.find(f => f.key === 'TYPE') || {}).options);
    const title = (p.topic ? p.topic + ' — ' : '') + (p.discuss || '');
    const t = {
      TASK_ID: Math.random().toString(16).slice(2, 10) + Date.now().toString(36).slice(-4),
      TASK_: uniqueTaskCode(),
      TASK: title.length > 140 ? title.slice(0, 137) + '…' : title,
      CREATE_BY: u.fullName,
      ASSIGN_TO: p.concern,
      GROUP: (m.department && (!window.allGroups || allGroups().includes(m.department))) ? m.department : (cu && cu.group && cu.group !== 'ALL' ? cu.group : (u.group === 'ALL' ? ((window.allGroups && allGroups()[0]) || '') : u.group)),
      SEGMENT: m.segment || '',
      TYPE: typeOpts.find(x => isTaskType(x)) || (typeOpts.includes('FOLLOWUP') ? 'FOLLOWUP' : (typeOpts[0] || '')),
      STATUS: 'Pending',
      TIMELINE: p.timeline || plus2(),
      NOTE: `From ${m.code} · ${m.agenda || ''}${p.discuss ? '\n' + p.discuss : ''}`,
      createdAt: Date.now(),
      _createdNote: 'Created from MoM ' + m.code
    };
    appData.tasks.unshift(t);
    p.taskId = t.TASK_ID;
    return t;
  }
  function createTasks(m, idxs) {
    if (!requirePerm('ADD')) return;
    const made = [];
    idxs.forEach(i => { const p = m.points[i]; if (p && p.concern && !p.taskId) made.push(taskFromPoint(m, p)); });
    if (!made.length) return showToast('No points with a concern person left.', 'info');
    m.updatedAt = Date.now(); m.updatedBy = me().fullName;
    addLog('ADDED', `Created ${made.length} task(s) from MoM ${m.code}: ${made.map(t => t.TASK_).join(', ')}`);
    window.saveData();
    render();
    showToast(`✅ ${made.length} task(s) created: ${made.map(t => t.TASK_).join(', ')}`, 'success');
  }

  /* ---------- events ---------- */
  function stopEv(e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  function syncDraftFromDom() {
    const d = state.momDraft; const f = document.getElementById('mom-form'); if (!d || !f) return;
    f.querySelectorAll('[data-mf]').forEach(el => { d[el.dataset.mf] = el.value; });
    f.querySelectorAll('[data-mp]').forEach(el => { const p = d.points[+el.dataset.mp]; if (!p) return; if (el.type === 'checkbox') { p[el.dataset.mk] = el.checked; return; } if (el.dataset.mk === 'atTime') p.at = (d.date || nowParts().ymd) + 'T' + (el.value.length === 5 ? el.value + ':00' : (el.value || '00:00:00')); else p[el.dataset.mk] = el.value; });
    ['regarding', 'attendees'].forEach(k => { d[k] = [...f.querySelectorAll(`[data-mchip="${k}"]:checked`)].map(x => x.value); });
  }
  function concernOpts(d) { const r = regardingNames(d); return (r.length ? r : (peopleFor(d).length ? peopleFor(d) : activeUsers())).map(n => `<option value="${E(n)}"></option>`).join(''); }
  /** v9.6.3: Regarding changed → Attended keeps only Regarding people; its list and the Concern list follow */
  function regardingChanged() {
    const d = state.momDraft; const f = document.getElementById('mom-form'); if (!d || !f) return;
    const ok = new Set(regardingNames(d).map(lc));
    d.attendees = (d.attendees || []).filter(n => ok.has(lc(n)));
    const w = f.querySelector('[data-dd-wrap="attendees"]');
    if (w) { const other = (w.querySelector('[data-mf="attendeesOther"]') || {}).value; w.outerHTML = ddHtml('attendees', d, '👥 Attended'); const n = f.querySelector('[data-mf="attendeesOther"]'); if (n && other !== undefined) n.value = other; }
    const dl = document.getElementById('mom-concern'); if (dl) dl.innerHTML = concernOpts(d);
  }
  function onEdit(e) {
    if (!state.momDraft || !e.target.closest || !e.target.closest('[data-mom-form]')) return;
    syncDraftFromDom();
    if (e.type === 'change' && (e.target.dataset.mf === 'segment' || e.target.dataset.mf === 'department')) {
      const d = state.momDraft;
      if (e.target.dataset.mf === 'segment' && d.department && !deptOptions(d).includes(d.department)) d.department = '';
      const okR = new Set(peopleFor(d).map(lc)); d.regarding = (d.regarding || []).filter(n => okR.has(lc(n))); // v9.6.3
      const okA = new Set(regardingNames(d).map(lc)); d.attendees = (d.attendees || []).filter(n => okA.has(lc(n)));
      render(); return;
    }
    if (e.type === 'change' && e.target.dataset.mchip) ddRefresh(e.target.closest('details'));
    if ((e.type === 'change' && e.target.dataset.mchip === 'regarding') || e.target.dataset.mf === 'regardingOther') regardingChanged();
    if (e.type === 'change' && e.target.dataset.mk === 'print') { const tr = e.target.closest('[data-mpt]'); if (tr) tr.classList.toggle('np', !e.target.checked); }
    if (e.target.dataset.mf === 'start' || e.target.dataset.mf === 'close') { const o = document.getElementById('mom-dur'); if (o) { const v = duration(state.momDraft.start, state.momDraft.close); o.textContent = v ? '⏱ ' + v : ''; } }
  }
  document.addEventListener('input', onEdit, true);
  document.addEventListener('input', e => {
    if (!e.target.matches || !e.target.matches('[data-dd-q]')) return;
    const q = lc(e.target.value);
    e.target.closest('.dd-panel').querySelectorAll('.dd-list label').forEach(l => { l.style.display = !q || lc(l.textContent).includes(q) ? '' : 'none'; });
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-dd-q]')) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('click', e => {
    document.querySelectorAll('details.mom-dd[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.mom-dd') && d.open) { document.querySelectorAll('details.mom-dd[open]').forEach(o => { if (o !== d) o.open = false; }); const q = d.querySelector('[data-dd-q]'); if (q) setTimeout(() => q.focus(), 30); } }, true);
  // v9.3.1: Enter in a point field (not Shift+Enter in Discuss) adds the next point instead of saving the form
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !state.momDraft || !e.target.closest) return;
    const f = e.target.closest('[data-mom-form]'); if (!f) return;
    if (e.target.tagName === 'TEXTAREA' && e.target.dataset.mk !== 'discuss') return;
    e.preventDefault();
    if (e.target.dataset.mp !== undefined) { const b = f.querySelector('[data-action="mom-add-point"]'); if (b) b.click(); }
  }, true);
  document.addEventListener('change', onEdit, true);
  document.addEventListener('input', e => {
    if (e.target.id !== 'mom-search') return;
    state.momQ = e.target.value; const q = lc(state.momQ);
    document.querySelectorAll('#mom-list [data-hay]').forEach(c => { c.style.display = !q || c.dataset.hay.includes(q) ? '' : 'none'; });
  }, true);
  // re-apply the search filter after any re-render
  const _render = window.render;
  window.render = function () {
    _render();
    if (state.screen === 'mom' && state.momQ && !state.momDraft && !state.momView) {
      const q = lc(state.momQ);
      document.querySelectorAll('#mom-list [data-hay]').forEach(c => { c.style.display = c.dataset.hay.includes(q) ? '' : 'none'; });
    }
  };

  document.addEventListener('click', e => {
    const wa = e.target.closest && e.target.closest('a[data-mom-wa]');
    if (wa) { const m = appData.mom.find(x => x.id === wa.dataset.momWa); if (m) addLog('WHATSAPP', `MoM ${m.code} shared on WhatsApp`); return; }
    const btn = e.target.closest && e.target.closest('[data-action^="mom-"]');
    if (!btn) return;
    const act = btn.dataset.action;
    const m = btn.dataset.id ? appData.mom.find(x => x.id === btn.dataset.id) : null;
    stopEv(e);
    switch (act) {
      case 'mom-tab': state.momTab = btn.dataset.val; render(); return;
      case 'mom-new': state.momDraft = newDraft(); state.momView = null; render(); return;
      case 'mom-open': state.momView = btn.dataset.id; render(); return;
      case 'mom-back': state.momView = null; render(); return;
      case 'mom-edit': if (m && canEdit(m)) { state.momDraft = toDraft(m); render(); } return;
      case 'mom-cancel': openConfirm('Discard changes?', 'Unsaved changes in this MoM will be lost.', 'Discard', () => { state.momDraft = null; closeModal(); render(); }); return;
      case 'mom-now': { syncDraftFromDom(); const d = state.momDraft; const n = nowParts(); d[btn.dataset.k] = n.hms; if (btn.dataset.k === 'start' && !d.date) d.date = n.ymd; if (btn.dataset.k === 'close' && d.status === 'PENDING') d.status = 'DONE'; render(); return; }
      case 'mom-add-point': {
        syncDraftFromDom(); state.momDraft.points.push(newPoint()); render();
        setTimeout(() => { const all = document.querySelectorAll('[data-mpt]'); const last = all[all.length - 1]; if (last) { last.scrollIntoView({ block: 'center' }); const ta = last.querySelector('[data-mk="topic"]'); if (ta) ta.focus(); } }, 30);
        return;
      }
      case 'mom-pt-task': {
        syncDraftFromDom(); const i = +btn.dataset.idx; const p = state.momDraft.points[i];
        if (!p) return;
        if (!String(p.concern || '').trim()) { showToast('Point ' + (i + 1) + ': enter the Concern person first.', 'error'); const el = document.querySelector(`[data-mp="${i}"][data-mk="concern"]`); if (el) el.focus(); return; }
        if (!requirePerm('ADD')) return;
        const pid = p.id; const saved = saveDraft(true); if (!saved) return;
        const idx = saved.points.findIndex(x => x.id === pid);
        if (idx >= 0) { createTasks(saved, [idx]); state.momDraft = toDraft(saved); render(); }
        return;
      }
      case 'mom-dd-all': case 'mom-dd-clear': {
        const det = btn.closest('details'); if (!det) return;
        det.querySelectorAll('.dd-list label').forEach(l => { if (l.style.display === 'none') return; const c = l.querySelector('input'); if (c) c.checked = act === 'mom-dd-all'; });
        syncDraftFromDom(); ddRefresh(det); if (det.dataset.dd === 'regarding') regardingChanged(); return;
      }
      case 'mom-dd-done': { const det = btn.closest('details'); if (det) det.open = false; return; }
      case 'mom-del-point': syncDraftFromDom(); state.momDraft.points.splice(+btn.dataset.idx, 1); render(); return;
      case 'mom-print': if (m) printMom(m); return;
      case 'mom-download': if (m) { downloadFile(`${m.code}-${m.date || istYmd(Date.now())}.html`, fullDocHtml(m), 'text/html'); if (window.queueTextUpload && hasPerm('PRINT')) window.queueTextUpload('Print Slips & Reports', `${m.code}-${m.date || ''}.html`, fullDocHtml(m), 'text/html'); } return;
      case 'mom-tasks-all': if (m && canEdit(m)) { const idxs = m.points.map((p, i) => (p.concern && !p.taskId && isTaskType(p.type) ? i : -1)).filter(i => i >= 0); openConfirm('Create tasks', `Create ${idxs.length} task(s) — one for each TASK point with a concern person? Time line becomes the task due date.`, 'Create tasks', () => { closeModal(); createTasks(m, idxs); }); } return;
      case 'mom-delete': if (m && canDelete(m)) openConfirm('Delete MoM', `Delete ${m.code} (${m.agenda || ''})? Tasks already created stay.`, 'Delete', () => {
        appData.mom = appData.mom.filter(x => x.id !== m.id); state.momView = null;
        addLog('DELETED', `Deleted MoM ${m.code}`); window.saveData(); closeModal(); render(); showToast('MoM deleted', 'success');
      }); return;
      case 'mom-company': if (isFull()) openModal('MoM company name', `<form id="mom-company-form" class="stack"><input class="input" name="name" maxlength="80" value="${E(company())}" required/><div class="hint">Shown as the title of every MoM print: “${E(company())}(MoM)”.</div><div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div></form>`); return;
    }
  }, true);

  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'mom-topics-form') {
      stopEv(e); if (!isFull()) return;
      const list = [...new Set(String(new FormData(f).get('topics') || '').split(/\n|,/).map(x => x.trim().toUpperCase()).filter(Boolean))].slice(0, 200);
      S().momTopics = list; addLog('SETTINGS', `MoM topics: ${list.length}`); window.saveData(); showToast(`✓ ${list.length} MoM topic(s) saved`, 'success'); render(); return;
    }
    if (f.id === 'mom-company-form') {
      stopEv(e); const v = String(new FormData(f).get('name') || '').trim(); if (!v) return;
      S().momCompany = v; addLog('SETTINGS', 'MoM company name: ' + v); window.saveData(); closeModal(); render(); return;
    }
    if (f.id !== 'mom-form' || !state.momDraft) return;
    stopEv(e);
    saveDraft();
  }, true);
  function saveDraft(keepEditing) {
    syncDraftFromDom();
    const d = collect(state.momDraft);
    if (!d.date) { showToast('Select the meeting date.', 'error'); return null; }
    if (!d.agenda) { showToast('Enter the agenda.', 'error'); return null; }
    const now = Date.now(); const u = me();
    let m = d.id && appData.mom.find(x => x.id === d.id);
    if (m) {
      if (!canEdit(m)) { showToast('Only the creator, lead or Admin can edit this MoM.', 'error'); return null; }
      Object.assign(m, d, { id: m.id, code: m.code, createdBy: m.createdBy, createdAt: m.createdAt, updatedAt: now, updatedBy: u.fullName });
      addLog('EDITED', `Updated MoM ${m.code}`);
    } else {
      const c = nextCode();
      m = Object.assign({}, d, { id: 'MOM-' + now.toString(36) + Math.random().toString(36).slice(2, 6), code: c.code, createdBy: u.fullName, createdAt: now, updatedAt: now });
      S().lastMomSeq = c.seq;
      appData.mom.unshift(m);
      addLog('ADDED', `Added MoM ${m.code} (${m.agenda})`);
    }
    state.momDraft = keepEditing ? toDraft(m) : null; state.momView = m.id;
    window.saveData();
    render();
    if (!keepEditing) showToast(`✅ ${m.code} saved`, 'success');
    return m;
  }

  const _settingsPage = window.renderPageSettings;
  if (_settingsPage) window.renderPageSettings = function () {
    const h = _settingsPage.apply(this, arguments);
    if (!isFull()) return h;
    const card = `<form id="mom-topics-form" class="card stack-sm"><div class="row-between"><strong style="font-size:12px;">📝 MoM topic list</strong><span class="hint">${(S().momTopics || []).length} topics</span></div>
      <div class="hint">One topic per line. Shown as the Topic list in MoM points (users can still type a new one).</div>
      <textarea name="topics" class="textarea" rows="5" placeholder="MILL PENDING&#10;DISPATCH&#10;PAYMENT">${E((S().momTopics || []).join('\n'))}</textarea>
      <div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">✓ Save topics</button></div></form>`;
    const k = h.lastIndexOf('</div>');
    return k > 0 ? h.slice(0, k) + card + h.slice(k) : h + card;
  };
  window.taskooMom = { docHtml, fullDocHtml, waText, duration };
})();
