/* TASKOO v9.3.0 — ext-report.js
   Dashboard & Reports, upgraded: filters (date range · segment · department · person), KPI tiles, daily trend
   (created vs completed, hover for numbers), status split, overdue aging, Segment / Department / Person
   performance tables (sortable, tap to open the tasks), MoM summary, CSV exports and a printable report.
   Every number uses only the tasks the signed-in user may see (same scope as before). */
(function () {
  'use strict';
  const E = escapeHtml;
  const me = () => getCurrentUser();
  const DAY = 86400000;
  const SEG = () => window.taskooSegments;
  const R = () => (state.rep = state.rep || { range: '30d', from: '', to: '', seg: 'ALL', dept: 'ALL', user: 'ALL', status: 'ALL', prio: 'ALL', creator: 'ALL', q: '', sort: { t: 'user', k: 'total', d: -1 }, trend: 30 });

  const css = document.createElement('style');
  css.textContent = `
  .rep-root{--rp-s1:#338ced;--rp-s2:#e76624;--rp-good:#10B981;--rp-warn:#F59E0B;--rp-bad:#EF4444;--rp-grid:rgba(148,163,184,.18);--rp-gap:var(--bg-card,#1E293B)}
  [data-theme="light"] .rep-root,html[data-ui="light"] .rep-root{--rp-s1:#257de0;--rp-s2:#f47230;--rp-good:#059669;--rp-warn:#B45309;--rp-bad:#DC2626;--rp-grid:rgba(15,23,42,.10);--rp-gap:#fff}
  .rep-filters{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .rep-filters select,.rep-filters input{padding:6px 8px;font-size:12px;border-radius:9px;border:1px solid var(--border);background:var(--bg-input);color:inherit}
  .rep-filters .on{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
  .rep-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}
  .rep-kpi{color:var(--text-main);padding:10px 11px;cursor:pointer;text-align:left}
  .rep-kpi .k{font-size:10.5px;color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:.3px}
  .rep-kpi .v{font-size:22px;font-weight:800;margin-top:3px;line-height:1.1}
  .rep-kpi .s{font-size:10.5px;color:var(--text-muted);margin-top:2px}
  .rep-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}
  .rep-legend{display:flex;gap:12px;font-size:11px;color:var(--text-muted);align-items:center}
  .rep-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
  .rep-chart{position:relative}
  .rep-chart svg{display:block;width:100%;height:auto;overflow:visible}
  .rep-tip{position:absolute;pointer-events:none;background:var(--bg-card,#0F172A);border:1px solid var(--border);border-radius:8px;padding:6px 8px;font-size:11px;box-shadow:0 6px 18px rgba(0,0,0,.3);white-space:nowrap;z-index:5;display:none}
  .rep-tbl{width:100%;border-collapse:collapse;font-size:12px}
  .rep-tbl th{font-size:10.5px;color:var(--text-muted);font-weight:700;text-align:right;padding:6px 6px;border-bottom:1px solid var(--border);cursor:pointer;white-space:nowrap;user-select:none}
  .rep-tbl th:first-child,.rep-tbl td:first-child{text-align:left}
  .rep-tbl td{padding:7px 6px;border-bottom:1px solid var(--border-subtle);text-align:right;white-space:nowrap}
  .rep-tbl tr[data-action]{cursor:pointer}
  .rep-tbl tr[data-action]:hover td{background:rgba(148,163,184,.08)}
  .rep-bar{display:inline-block;width:64px;height:7px;border-radius:4px;background:var(--rp-grid);vertical-align:middle;margin-left:6px;overflow:hidden}
  .rep-bar b{display:block;height:100%;border-radius:4px;background:var(--rp-s1)}
  .rep-stack{display:flex;height:14px;border-radius:7px;overflow:hidden;gap:2px;background:transparent}
  .rep-stack span{display:block;height:100%}
  .rep-scroll{overflow-x:auto}
  .rep-pill{display:inline-flex;align-items:center;gap:4px;font-size:11px}
  .rep-tr-wrap{overflow:auto;max-height:560px;border:1px solid var(--border);border-radius:10px}
  .rep-tr{border-collapse:collapse;font-size:12px;min-width:100%}
  .rep-tr th{position:sticky;top:0;z-index:1;background:var(--bg-input);font-size:10.5px;color:var(--text-muted);font-weight:700;text-align:left;padding:7px 8px;border-bottom:1px solid var(--border);white-space:nowrap}
  .rep-tr td{padding:6px 8px;border-bottom:1px solid var(--border-subtle);white-space:nowrap;vertical-align:top}
  .rep-tr td.wrap{white-space:normal;min-width:180px;max-width:320px}
  .rep-tr tbody tr{cursor:pointer}
  .rep-tr tbody tr:hover td{background:rgba(148,163,184,.08)}
  .rep-cols{position:relative}
  .rep-cols>summary{list-style:none}
  .rep-cols>summary::-webkit-details-marker{display:none}
  .rep-cols-p{position:absolute;right:0;top:calc(100% + 4px);z-index:30;background:var(--bg-card,#1E293B);border:1px solid var(--border);border-radius:10px;padding:8px 10px;box-shadow:0 10px 26px rgba(0,0,0,.3);max-height:360px;overflow:auto;min-width:220px;display:flex;flex-direction:column;gap:3px}
  .rep-cols-p label{display:flex;gap:7px;align-items:center;font-size:12px;cursor:pointer;white-space:nowrap}
  .rep-pill i{width:9px;height:9px;border-radius:50%;display:inline-block}
  `;
  document.head.appendChild(css);

  /* ---------- data ---------- */
  const assignees = t => (typeof assigneesOf === 'function' ? assigneesOf(t) : String(t.ASSIGN_TO || '').split(',').map(s => s.trim()).filter(Boolean));
  const closed = t => t.STATUS === 'Completed' || t.STATUS === 'CANCEL';
  const dueMs = t => (typeof taskDueMs === 'function' ? taskDueMs(t) : (t.TIMELINE ? Date.parse(t.TIMELINE + 'T23:59:00+05:30') : null));
  const overdue = t => { const d = dueMs(t); return !!d && d < Date.now() && !closed(t); };
  const doneOnTime = t => { if (t.STATUS !== 'Completed') return null; const d = dueMs(t); if (!d || !t.completedAt) return null; return t.completedAt <= d; };
  function rangeBounds() {
    const r = R(); const now = Date.now(); const today = istYmd(now);
    const ist = new Date(now + 5.5 * 3600000); const dow = (ist.getUTCDay() + 6) % 7;
    switch (r.range) {
      case 'today': return [today, today];
      case '7d': return [istYmd(now - 6 * DAY), today];
      case 'week': return [istYmd(now - dow * DAY), today];
      case 'month': return [today.slice(0, 8) + '01', today];
      case '30d': return [istYmd(now - 29 * DAY), today];
      case '90d': return [istYmd(now - 89 * DAY), today];
      case 'custom': return [r.from || '0000-01-01', r.to || '9999-12-31'];
      default: return ['0000-01-01', '9999-12-31'];
    }
  }
  function scopeTasks() { return (window.getVisibleTasks ? window.getVisibleTasks() : appData.tasks).filter(t => t.STATUS !== 'Pending Approval' || true); }
  function filtered() {
    const r = R(); const [a, b] = rangeBounds();
    const segDepts = r.seg !== 'ALL' && SEG() ? SEG().groupsOf(r.seg) : null;
    return scopeTasks().filter(t => {
      const c = t.createdAt ? istYmd(t.createdAt) : (t.TIMELINE || '');
      if (c && (c < a || c > b)) return false;
      if (r.seg !== 'ALL' && t.SEGMENT !== r.seg && !(segDepts && segDepts.length && !t.SEGMENT && segDepts.includes(t.GROUP))) return false;
      if (r.dept !== 'ALL' && t.GROUP !== r.dept) return false;
      if (r.user !== 'ALL' && !assignees(t).includes(r.user)) return false;
      // v9.5.7: more filters (used by the KPIs, tables, task report and every export)
      if (r.status && r.status !== 'ALL' && (r.status === 'OPEN' ? closed(t) : r.status === 'OVERDUE' ? !overdue(t) : t.STATUS !== r.status)) return false;
      if (r.prio && r.prio !== 'ALL' && t.PRIORITY !== r.prio) return false;
      if (r.creator && r.creator !== 'ALL' && t.CREATE_BY !== r.creator) return false;
      if (r.q) { const q = r.q.toLowerCase(); if (!Object.keys(t).some(k => typeof t[k] === 'string' && t[k].toLowerCase().includes(q))) return false; }
      return true;
    });
  }
  function stat(list) {
    const s = { total: list.length, pending: 0, prog: 0, done: 0, cancel: 0, overdue: 0, dueToday: 0, onTime: 0, late: 0, hrs: [] };
    const today = istYmd(Date.now());
    list.forEach(t => {
      if (t.STATUS === 'Completed') s.done++; else if (t.STATUS === 'In Progress') s.prog++; else if (t.STATUS === 'CANCEL') s.cancel++; else s.pending++;
      if (overdue(t)) s.overdue++;
      if (t.TIMELINE === today && !closed(t)) s.dueToday++;
      const ot = doneOnTime(t); if (ot === true) s.onTime++; else if (ot === false) s.late++;
      if (t.STATUS === 'Completed' && t.completedAt && t.createdAt && t.completedAt > t.createdAt) s.hrs.push((t.completedAt - t.createdAt) / 3600000);
    });
    s.open = s.pending + s.prog;
    const base = s.total - s.cancel;
    s.donePct = base ? Math.round(s.done * 100 / base) : 0;
    s.onTimePct = s.onTime + s.late ? Math.round(s.onTime * 100 / (s.onTime + s.late)) : null;
    s.avgH = s.hrs.length ? s.hrs.reduce((x, y) => x + y, 0) / s.hrs.length : null;
    return s;
  }
  const fmtDur = h => (h === null ? '—' : h < 24 ? `${Math.round(h)} h` : `${(h / 24).toFixed(1)} d`);
  const pct = v => (v === null ? '—' : v + '%');

  function groupBy(list, keyFn) {
    const m = new Map();
    list.forEach(t => [].concat(keyFn(t)).forEach(k => { k = k || '—'; if (!m.has(k)) m.set(k, []); m.get(k).push(t); }));
    return [...m.entries()].map(([k, l]) => Object.assign({ name: k }, stat(l)));
  }

  /* ---------- charts (plain SVG) ---------- */
  function trendSvg(list) {
    const n = R().trend; const now = Date.now();
    const days = []; for (let i = n - 1; i >= 0; i--) days.push(istYmd(now - i * DAY));
    const idx = new Map(days.map((d, i) => [d, i]));
    const cr = days.map(() => 0), dn = days.map(() => 0);
    list.forEach(t => {
      if (t.createdAt) { const i = idx.get(istYmd(t.createdAt)); if (i !== undefined) cr[i]++; }
      if (t.completedAt && t.STATUS === 'Completed') { const i = idx.get(istYmd(t.completedAt)); if (i !== undefined) dn[i]++; }
    });
    const max = Math.max(1, ...cr, ...dn);
    const W = 640, H = 170, L = 26, B = 22, T = 8, plotW = W - L - 4, plotH = H - B - T;
    const slot = plotW / n, bw = Math.max(2, Math.min(9, (slot - 4) / 2));
    const y = v => T + plotH - (v / max) * plotH;
    const ticks = [0, Math.ceil(max / 2), max].filter((v, i, a) => a.indexOf(v) === i);
    const bar = (x, v, cls) => { if (!v) return ''; const h = Math.max(2, (v / max) * plotH); const r = Math.min(4, bw / 2); return `<path class="${cls}" d="M${x},${T + plotH} v${-(h - r)} q0,${-r} ${r},${-r} h${bw - 2 * r} q${r},0 ${r},${r} v${h - r} z"/>`; };
    let marks = '';
    days.forEach((d, i) => {
      const x0 = L + i * slot + (slot - (2 * bw + 2)) / 2;
      marks += `<g data-rep-day="${i}">${bar(x0, cr[i], 'c1')}${bar(x0 + bw + 2, dn[i], 'c2')}<rect x="${L + i * slot}" y="${T}" width="${slot}" height="${plotH}" fill="transparent"/></g>`;
    });
    const labelEvery = Math.ceil(n / 7);
    const xl = days.map((d, i) => (i % labelEvery === 0 || i === n - 1) ? `<text x="${L + i * slot + slot / 2}" y="${H - 6}" text-anchor="middle">${d.slice(8, 10)}/${d.slice(5, 7)}</text>` : '').join('');
    const grid = ticks.map(v => `<line x1="${L}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 3}" text-anchor="end">${v}</text>`).join('');
    const sumC = cr.reduce((a, b) => a + b, 0), sumD = dn.reduce((a, b) => a + b, 0);
    return { html: `<div class="rep-chart" data-rep-trend='${E(JSON.stringify({ days, cr, dn }))}'>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tasks created and completed per day, last ${n} days">
        <style>.g line{stroke:var(--rp-grid);stroke-width:1}.g text,.x text{fill:var(--text-muted);font-size:10px}.c1{fill:var(--rp-s1)}.c2{fill:var(--rp-s2)}</style>
        <g class="g">${grid}</g><g>${marks}</g><g class="x">${xl}</g>
      </svg><div class="rep-tip"></div></div>`, sumC, sumD };
  }
  function statusStack(s) {
    const parts = [['Completed', s.done, 'var(--rp-good)', '✓'], ['In Progress', s.prog, 'var(--rp-s1)', '▶'], ['Pending', s.pending, 'var(--rp-warn)', '⏳'], ['Cancelled', s.cancel, 'var(--text-muted)', '✕']].filter(p => p[1]);
    const tot = parts.reduce((a, p) => a + p[1], 0) || 1;
    return `<div class="rep-stack" role="img" aria-label="Status split">${parts.map(p => `<span title="${p[0]}: ${p[1]}" style="width:${p[1] * 100 / tot}%;background:${p[2]};"></span>`).join('')}</div>
      <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:7px;">${parts.map(p => `<span class="rep-pill"><i style="background:${p[2]}"></i>${p[3]} ${p[0]} <b>${p[1]}</b> <span class="hint">(${Math.round(p[1] * 100 / tot)}%)</span></span>`).join('')}</div>`;
  }
  function agingHtml(list) {
    const now = Date.now(); const b = [['≤ 1 day', 0], ['2–3 days', 0], ['4–7 days', 0], ['> 7 days', 0]];
    list.filter(overdue).forEach(t => { const d = (now - dueMs(t)) / DAY; b[d <= 1 ? 0 : d <= 3 ? 1 : d <= 7 ? 2 : 3][1]++; });
    const max = Math.max(1, ...b.map(x => x[1]));
    return b.map(([l, v], i) => `<div class="row-between" style="font-size:12px;gap:8px;margin-top:5px;"><span style="width:70px;">${l}</span>
      <span style="flex:1;height:10px;border-radius:5px;background:var(--rp-grid);overflow:hidden;"><span style="display:block;height:100%;width:${v * 100 / max}%;background:var(--rp-bad);opacity:${0.45 + i * 0.18};border-radius:5px;"></span></span><b style="width:26px;text-align:right;">${v}</b></div>`).join('');
  }

  /* ---------- tables ---------- */
  function table(kind, rows, label) {
    const r = R(); const so = r.sort.t === kind ? r.sort : { k: 'total', d: -1 };
    const cols = [['name', label], ['total', 'Total'], ['open', 'Open'], ['done', 'Done'], ['overdue', 'Overdue'], ['donePct', 'Done %'], ['onTimePct', 'On time'], ['avgH', 'Avg time']];
    rows = rows.slice().sort((a, b) => { const x = a[so.k], y = b[so.k]; if (so.k === 'name') return so.d * String(x).localeCompare(String(y)); return so.d * ((x === null ? -1 : x) - (y === null ? -1 : y)); });
    const drill = kind === 'user' ? 'user' : kind === 'dept' ? 'group' : 'segment';
    return `<div class="rep-scroll"><table class="rep-tbl"><thead><tr>${cols.map(([k, l]) => `<th data-action="rep-sort" data-t="${kind}" data-k="${k}">${E(l)}${so.k === k ? (so.d < 0 ? ' ↓' : ' ↑') : ''}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(x => `<tr data-action="rep-drill" data-kind="${drill}" data-val="${E(x.name)}">
        <td><b>${E(x.name)}</b></td><td>${x.total}</td><td>${x.open}</td><td>${x.done}</td>
        <td style="color:${x.overdue ? 'var(--rp-bad)' : 'inherit'};font-weight:${x.overdue ? 800 : 400};">${x.overdue ? '⚠ ' + x.overdue : 0}</td>
        <td>${x.donePct}%<span class="rep-bar"><b style="width:${x.donePct}%;"></b></span></td>
        <td>${pct(x.onTimePct)}</td><td>${fmtDur(x.avgH)}</td></tr>`).join('') || `<tr><td colspan="8" class="hint" style="text-align:center;padding:14px;">No tasks for these filters.</td></tr>`}</tbody></table></div>`;
  }

  /* ---------- page ---------- */
  function filterBar() {
    const r = R(); const S = SEG();
    const segs = S ? S.all() : [];
    const depts = r.seg !== 'ALL' && S && S.groupsOf(r.seg).length ? S.groupsOf(r.seg) : allGroups();
    const people = [...new Set(scopeTasks().flatMap(assignees))].sort();
    const fopt = k => { const pf = window.getPrimaryForm && getPrimaryForm(); const f = pf && pf.fields.find(x => x.key === k); return String((f && f.options) || '').split(',').map(x => x.trim()).filter(Boolean); };
    const statuses = [...new Set(fopt('STATUS').concat(scopeTasks().map(t => t.STATUS)).filter(Boolean))];
    const prios = [...new Set(fopt('PRIORITY').concat(scopeTasks().map(t => t.PRIORITY)).filter(Boolean))];
    const creators = [...new Set(scopeTasks().map(t => t.CREATE_BY).filter(Boolean))].sort();
    const ranges = [['today', 'Today'], ['7d', 'Last 7 days'], ['week', 'This week'], ['month', 'This month'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'], ['all', 'All time'], ['custom', 'Custom…']];
    const sel = (key, list, allLbl) => `<select data-rep-f="${key}" class="${r[key] !== 'ALL' ? 'on' : ''}"><option value="ALL">${allLbl}</option>${list.map(v => `<option ${r[key] === v ? 'selected' : ''}>${E(v)}</option>`).join('')}</select>`;
    return `<div class="rep-filters">
      <select data-rep-f="range" class="${r.range !== 'all' ? 'on' : ''}">${ranges.map(([v, l]) => `<option value="${v}" ${r.range === v ? 'selected' : ''}>📅 ${l}</option>`).join('')}</select>
      ${r.range === 'custom' ? `<input type="date" data-rep-f="from" value="${E(r.from)}"/><input type="date" data-rep-f="to" value="${E(r.to)}"/>` : ''}
      ${segs.length ? sel('seg', segs, '🧩 All segments') : ''}
      ${sel('dept', depts, '🏷 All departments')}
      ${sel('user', people, '👤 Everyone')}
      <select data-rep-f="status" class="${r.status !== 'ALL' ? 'on' : ''}">${[['ALL', '🔘 Any status'], ['OPEN', 'Open (not done)'], ['OVERDUE', '⚠ Overdue']].concat(statuses.map(x => [x, x])).map(([v, l]) => `<option value="${E(v)}" ${r.status === v ? 'selected' : ''}>${E(l)}</option>`).join('')}</select>
      ${prios.length ? sel('prio', prios, '⚑ Any priority') : ''}
      ${sel('creator', creators, '✍ Any creator')}
      <input type="search" data-rep-f="q" value="${E(r.q || '')}" placeholder="🔍 Search tasks…" style="min-width:150px;"/>
      ${r.seg !== 'ALL' || r.dept !== 'ALL' || r.user !== 'ALL' || r.status !== 'ALL' || r.prio !== 'ALL' || r.creator !== 'ALL' || r.q || r.range !== '30d' ? '<button type="button" class="btn btn-ghost" data-action="rep-reset" style="padding:5px 10px;font-size:11.5px;">✕ Reset</button>' : ''}
    </div>`;
  }
  function renderReport() {
    const u = me(); const list = filtered(); const s = stat(list); const r = R();
    const [a, b] = rangeBounds();
    const rangeTxt = r.range === 'all' ? 'All time' : `${a.slice(8, 10)}/${a.slice(5, 7)}/${a.slice(0, 4)} – ${b.slice(8, 10)}/${b.slice(5, 7)}/${b.slice(0, 4)}`;
    const tr = trendSvg(scopeTasks().filter(t => (r.seg === 'ALL' || t.SEGMENT === r.seg) && (r.dept === 'ALL' || t.GROUP === r.dept) && (r.user === 'ALL' || assignees(t).includes(r.user))));
    const segRows = groupBy(list, t => t.SEGMENT);
    const deptRows = groupBy(list, t => t.GROUP);
    const userRows = groupBy(list, t => (assignees(t).length ? assignees(t) : ['Unassigned']));
    const moms = (appData.mom || []).filter(m => m.date && m.date >= a && m.date <= b && (u.role === 'Admin' || u.role === 'Developer' || [m.createdBy, m.leadBy].concat(m.attendees || [], m.regarding || []).includes(u.fullName)));
    const momPts = moms.reduce((n, m) => n + (m.points || []).length, 0);
    const momTasks = moms.reduce((n, m) => n + (m.points || []).filter(p => p.taskId).length, 0);
    const kpi = (k, v, sub, color, drill, val) => `<button type="button" class="card rep-kpi" ${drill ? `data-action="rep-drill" data-kind="${drill}" data-val="${E(val || '')}"` : 'data-action="noop"'}><div class="k">${k}</div><div class="v" style="color:${color || 'inherit'};">${v}</div><div class="s">${sub || '&nbsp;'}</div></button>`;
    const full = u.role === 'Admin' || u.role === 'Developer' || u.role === 'HOD' || u.role === 'Main Group';
    return `<div class="stack rep-root">
      <div class="card stack-sm">
        <div class="row-between" style="gap:8px;flex-wrap:wrap;">
          <div><b style="font-size:15px;">📊 Dashboard &amp; Reports</b><div class="hint">${E(rangeTxt)} · ${full ? 'All departments' : 'Your tasks &amp; departments'} · ${list.length} task(s)</div></div>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            ${hasPerm('REPORT_EXPORT') ? `<button type="button" class="btn btn-ghost" data-action="rep-csv" style="padding:6px 10px;font-size:11.5px;">⬇ Task report (all fields)</button><button type="button" class="btn btn-ghost" data-action="rep-csv-sum" style="padding:6px 10px;font-size:11.5px;">⬇ Summary CSV</button>` : '<span class="badge badge-gray">Export restricted</span>'}
            ${hasPerm('PRINT') ? '<button type="button" class="btn btn-ghost" data-action="rep-print" style="padding:6px 10px;font-size:11.5px;">🖨 Print report</button>' : ''}
            ${hasPerm('REPORT_CONFIG') ? '<button type="button" class="btn btn-ghost" data-action="go-users" style="padding:6px 10px;font-size:11.5px;">🔐 Permissions</button>' : ''}
          </div>
        </div>
        ${filterBar()}
      </div>
      <div class="rep-kpis">
        ${kpi('Total', s.total, s.cancel ? s.cancel + ' cancelled' : 'in range', '', 'status', 'ALL')}
        ${kpi('⏳ Pending', s.pending, '', 'var(--rp-warn)', 'status', 'Pending')}
        ${kpi('▶ In progress', s.prog, '', 'var(--rp-s1)', 'status', 'In Progress')}
        ${kpi('✓ Completed', s.done, s.donePct + '% of tasks', 'var(--rp-good)', 'status', 'Completed')}
        ${kpi('⚠ Overdue', s.overdue, s.open ? Math.round(s.overdue * 100 / s.open) + '% of open' : '', s.overdue ? 'var(--rp-bad)' : '', 'flag', 'overdue')}
        ${kpi('📅 Due today', s.dueToday, 'still open', '', 'flag', 'today')}
        ${kpi('⏱ On time', pct(s.onTimePct), s.onTime + s.late ? `${s.onTime} of ${s.onTime + s.late} done by due` : 'no due dates yet', '', '', '')}
        ${kpi('⌛ Avg time', fmtDur(s.avgH), 'create → complete', '', '', '')}
      </div>
      <div class="rep-grid2">
        <div class="card stack-sm">
          <div class="row-between" style="gap:6px;flex-wrap:wrap;"><b style="font-size:13px;">📈 Daily trend</b>
            <span class="row" style="gap:5px;">${[14, 30, 90].map(n => `<button type="button" class="btn ${r.trend === n ? 'btn-primary' : 'btn-ghost'}" data-action="rep-trend" data-val="${n}" style="padding:3px 8px;font-size:11px;">${n}d</button>`).join('')}</span></div>
          <div class="rep-legend"><span><i style="background:var(--rp-s1)"></i>Created <b>${tr.sumC}</b></span><span><i style="background:var(--rp-s2)"></i>Completed <b>${tr.sumD}</b></span></div>
          ${tr.html}
        </div>
        <div class="card stack-sm">
          <b style="font-size:13px;">🧭 Status split</b>
          ${s.total ? statusStack(s) : '<div class="hint">No tasks for these filters.</div>'}
          <div style="border-top:1px solid var(--border-subtle);margin-top:8px;padding-top:8px;"><b style="font-size:13px;">⚠ Overdue aging</b><div class="hint" style="font-size:10.5px;">How long open tasks are past their due time</div>${agingHtml(list)}</div>
        </div>
      </div>
      ${segRows.some(x => x.name !== '—') ? `<div class="card stack-sm"><b style="font-size:13px;">🧩 Segment-wise performance</b>${table('seg', segRows, 'Segment')}</div>` : ''}
      <div class="card stack-sm"><b style="font-size:13px;">🏷 Department-wise performance</b>${table('dept', deptRows, 'Department')}</div>
      <div class="card stack-sm"><b style="font-size:13px;">👤 Person-wise performance</b><div class="hint" style="font-size:10.5px;">A task assigned to several people counts for each of them. Tap a row to open those tasks.</div>${table('user', userRows, 'Person')}</div>
      ${taskReport(list)}
      ${(appData.mom || []).length ? `<div class="card stack-sm"><div class="row-between"><b style="font-size:13px;">📝 Meetings (MoM)</b><button type="button" class="btn btn-ghost" data-action="go-screen" data-screen="mom" style="padding:3px 9px;font-size:11px;">Open MoM ›</button></div>
        <div class="rep-kpis">${kpi('Meetings', moms.length, 'in range', '', '', '')}${kpi('Points', momPts, 'discussed', '', '', '')}${kpi('Tasks from MoM', momTasks, momPts ? Math.round(momTasks * 100 / momPts) + '% of points' : '', '', '', '')}${kpi('Open MoM', moms.filter(m => m.status !== 'DONE' && m.status !== 'CANCEL').length, 'not done', '', '', '')}</div></div>` : ''}
      <div class="hint" style="font-size:10.5px;text-align:center;">Range filters by task created date. On time = completed before its due date &amp; time. Avg time = created → completed.</div>
    </div>`;
  }

  /* ---------- exports / print ---------- */
  const csvCell = v => { v = String(v === null || v === undefined ? '' : v); v = /^[=+\-@\t\r]/.test(v) && !/^[-+]?\d+(\.\d+)?$/.test(v) ? "'" + v : v; /* v9.6.0: no Excel formulas */ return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const csv = rows => '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\n');
  function tasksCsv() {
    const rows = [['TASK_NO', 'TASK', 'SEGMENT', 'DEPARTMENT', 'ASSIGN_TO', 'STATUS', 'PRIORITY', 'CREATED_BY', 'CREATED_IST', 'DUE_IST', 'COMPLETED_IST', 'OVERDUE', 'ON_TIME']];
    filtered().forEach(t => { const ot = doneOnTime(t); rows.push([t.TASK_, t.TASK, t.SEGMENT, t.GROUP, t.ASSIGN_TO, t.STATUS, t.PRIORITY, t.CREATE_BY, t.createdAt ? fmtIST(t.createdAt) : '', dueMs(t) ? fmtIST(dueMs(t)) : '', t.completedAt ? fmtIST(t.completedAt) : '', overdue(t) ? 'YES' : '', ot === null ? '' : ot ? 'YES' : 'NO']); });
    return csv(rows);
  }
  /* ---------- v9.5.7: Task report — every field, filter-wise export ---------- */
  const fmtMs = ms => (ms ? fmtIST(ms) : '');
  const dmyS = v => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? `${String(v).slice(8, 10)}/${String(v).slice(5, 7)}/${String(v).slice(0, 4)}` : String(v || ''));
  /** all columns: Task No, every field of the task form (custom fields too), then the system columns */
  function repCols() {
    const pf = window.getPrimaryForm && getPrimaryForm();
    const ff = ((pf && pf.fields) || []).filter(f => f.key && f.key !== 'TASK_').map(f => [f.key, f.label || f.key, t => { const v = t[f.key]; if (Array.isArray(v)) return v.join(', '); return f.type === 'date' ? dmyS(v) : (v === undefined || v === null ? '' : String(v)); }]);
    const has = k => ff.some(x => x[0] === k);
    const sys = [
      ['CREATE_BY', 'Created by', t => t.CREATE_BY || ''],
      ['_CREATED', 'Created (IST)', t => fmtMs(t.createdAt)],
      ['_DUE', 'Due (IST)', t => fmtMs(dueMs(t))],
      ['_STARTED', 'Started (IST)', t => fmtMs(t.startedAt)],
      ['_COMPLETED', 'Completed (IST)', t => (t.STATUS === 'Completed' ? fmtMs(t.completedAt) : '')],
      ['PROGRESS', 'Progress %', t => (t.PROGRESS === undefined || t.PROGRESS === '' ? '' : String(t.PROGRESS))],
      ['REVIEW_STATUS', 'Review', t => t.REVIEW_STATUS || ''],
      ['APPROVAL_STATUS', 'Approval', t => [t.APPROVAL_STATUS, t.APPROVER].filter(Boolean).join(' · ')],
      ['_OVERDUE', 'Overdue', t => (overdue(t) ? 'YES' : '')],
      ['_ONTIME', 'On time', t => { const o = doneOnTime(t); return o === null ? '' : o ? 'YES' : 'NO'; }],
      ['_REVISED', 'Deadline revised', t => String(window.revisedCount ? revisedCount(t) : 0)],
      ['_REMINDERS', 'Reminders', t => String(Number(t.reminderCount || 0))],
      ['_SUBTASKS', 'Sub-tasks (done/total)', t => { const s = (appData.subtasks || []).filter(x => x.taskId === t.TASK_ID); return s.length ? `${s.filter(x => x.done).length}/${s.length}` : ''; }],
      ['_FILES', 'Files', t => String((t.attachments || []).length || '')],
      ['COMPLETION_REMARK', 'Completion remark', t => t.COMPLETION_REMARK || ''],
      ['_LAST', 'Last activity', t => { const h = window.lastActivity && lastActivity(t); return h ? `${fmtIST(h.at)} · ${h.text}` : ''; }]
    ].filter(c => !has(c[0]));
    return [['TASK_', 'Task No', t => t.TASK_ || '']].concat(ff, sys);
  }
  const DEF_HIDE = ['WHATSAPP_LINK', 'ATT_GOOGLE_LINK', '_STARTED', 'APPROVAL_STATUS', '_SUBTASKS', '_FILES', 'COMPLETION_REMARK', 'REVIEW_STATUS'];
  function shownCols() {
    const u = me(); const hide = (u && u.prefs && Array.isArray(u.prefs.repHide)) ? u.prefs.repHide : DEF_HIDE;
    return repCols().filter(c => !hide.includes(c[0]));
  }
  function taskReport(list) {
    const all = repCols(); const cols = shownCols(); const keys = new Set(cols.map(c => c[0]));
    const limit = state.repAll ? list.length : 200;
    const stBadge = s => s === 'Completed' ? 'badge-emerald' : s === 'In Progress' ? 'badge-blue' : s === 'CANCEL' ? 'badge-red' : 'badge-amber';
    return `<div class="card stack-sm" id="rep-tasks">
      <div class="row-between" style="gap:8px;flex-wrap:wrap;">
        <div><b style="font-size:13px;">📋 Task report — all fields</b><div class="hint" style="font-size:10.5px;">${list.length} task(s) for the filters above · ${cols.length} of ${all.length} columns shown · export always has every column</div></div>
        <span class="row" style="gap:6px;flex-wrap:wrap;">
          <details class="rep-cols"><summary class="btn btn-ghost" style="padding:5px 10px;font-size:11.5px;">☰ Columns</summary><div class="rep-cols-p">
            ${all.map(c => `<label><input type="checkbox" data-rep-col="${E(c[0])}" ${keys.has(c[0]) ? 'checked' : ''} ${c[0] === 'TASK_' ? 'disabled' : ''}/> ${E(c[1])}</label>`).join('')}
            <div class="row" style="gap:6px;margin-top:6px;"><button type="button" class="btn btn-ghost" data-action="rep-cols-all" style="padding:3px 8px;font-size:11px;">All</button><button type="button" class="btn btn-ghost" data-action="rep-cols-def" style="padding:3px 8px;font-size:11px;">Default</button></div>
          </div></details>
          ${hasPerm('REPORT_EXPORT') ? '<button type="button" class="btn btn-primary" data-action="rep-csv" style="padding:5px 10px;font-size:11.5px;">⬇ Export report (Excel)</button>' : ''}
          ${hasPerm('PRINT') ? '<button type="button" class="btn btn-ghost" data-action="rep-print-tasks" style="padding:5px 10px;font-size:11.5px;">🖨 Print</button>' : ''}
        </span>
      </div>
      <div class="rep-tr-wrap"><table class="rep-tr"><thead><tr>${cols.map(c => `<th>${E(c[1])}</th>`).join('')}</tr></thead><tbody>
        ${list.slice(0, limit).map(t => `<tr data-action="open-task" data-id="${E(t.TASK_ID)}">${cols.map(c => { const v = c[2](t); if (c[0] === 'STATUS') return `<td><span class="badge ${stBadge(v)}">${E(v)}</span></td>`; if (c[0] === 'TASK_') return `<td><b style="color:var(--rp-s1)">${E(v)}</b></td>`; if (c[0] === '_OVERDUE' && v) return '<td style="color:var(--rp-bad);font-weight:800;">⚠ YES</td>'; return `<td${/NOTE|TASK$|REMARK|_LAST/.test(c[0]) ? ' class="wrap"' : ''}>${E(v)}</td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="hint" style="text-align:center;padding:14px;">No tasks for these filters.</td></tr>`}
      </tbody></table></div>
      ${list.length > limit ? `<button type="button" class="btn btn-ghost" data-action="rep-show-all" style="font-size:12px;">Show all ${list.length} tasks</button>` : ''}
    </div>`;
  }
  function fullCsv() {
    const cols = repCols(); const rows = [cols.map(c => c[1])];
    filtered().forEach(t => rows.push(cols.map(c => c[2](t))));
    return csv(rows);
  }
  function printTasks() {
    if (!hasPerm('PRINT')) return requirePerm('PRINT');
    const list = filtered(); const cols = shownCols(); const r = R(); const [a, b] = rangeBounds();
    const info = [r.range === 'all' ? 'All time' : dmy(a) + ' – ' + dmy(b), r.seg !== 'ALL' && 'Segment: ' + r.seg, r.dept !== 'ALL' && 'Department: ' + r.dept, r.user !== 'ALL' && 'Person: ' + r.user, r.status !== 'ALL' && 'Status: ' + r.status, r.prio !== 'ALL' && 'Priority: ' + r.prio, r.creator !== 'ALL' && 'Created by: ' + r.creator, r.q && 'Search: ' + r.q].filter(Boolean).join(' · ');
    const html = `<div style="font-family:Arial,sans-serif;color:#111;"><h2 style="margin:0 0 4px;">TASKOO — Task Report</h2>
      <div style="font-size:11px;color:#555;">${E(info)} · ${list.length} task(s) · Printed ${E(fmtIST(Date.now()))} IST by ${E(me().fullName)}</div>
      <table style="margin-top:10px;"><tr>${cols.map(c => `<th>${E(c[1])}</th>`).join('')}</tr>${list.map(t => `<tr>${cols.map(c => `<td>${E(c[2](t))}</td>`).join('')}</tr>`).join('')}</table></div>`;
    addLog('PRINTED', 'Printed task report');
    const full = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>TASKOO Task Report</title><style>@page{size:landscape}body{padding:12px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #CBD5E1;padding:3px 5px;font-size:9.5px;text-align:left;vertical-align:top}th{background:#F1F5F9}</style></head><body>${html}</body></html>`;
    if (window.AndroidBridge && AndroidBridge.print) { AndroidBridge.print(full, 'TASKOO Task Report'); return; }
    const area = document.getElementById('print-area'); if (!area) return;
    area.innerHTML = '<style>@page{size:landscape}</style>' + html;
    try { window.print(); } catch (e) { showToast('Print failed', 'error'); }
  }
  function summaryCsv() {
    const list = filtered(); const rows = [['TYPE', 'NAME', 'TOTAL', 'OPEN', 'DONE', 'OVERDUE', 'DONE_%', 'ON_TIME_%', 'AVG_HOURS']];
    const push = (type, arr) => arr.forEach(x => rows.push([type, x.name, x.total, x.open, x.done, x.overdue, x.donePct, x.onTimePct === null ? '' : x.onTimePct, x.avgH === null ? '' : x.avgH.toFixed(1)]));
    push('ALL', [Object.assign({ name: 'All' }, stat(list))]);
    push('SEGMENT', groupBy(list, t => t.SEGMENT)); push('DEPARTMENT', groupBy(list, t => t.GROUP)); push('PERSON', groupBy(list, t => (assignees(t).length ? assignees(t) : ['Unassigned'])));
    return csv(rows);
  }
  function printReport() {
    if (!hasPerm('PRINT')) return requirePerm('PRINT');
    const list = filtered(); const s = stat(list); const [a, b] = rangeBounds(); const r = R();
    const tbl = (title, rows, label) => `<h3 style="margin:14px 0 4px;font-size:13px;">${E(title)}</h3><table><tr><th>${E(label)}</th><th>Total</th><th>Open</th><th>Done</th><th>Overdue</th><th>Done %</th><th>On time</th><th>Avg time</th></tr>${rows.sort((x, y) => y.total - x.total).map(x => `<tr><td>${E(x.name)}</td><td>${x.total}</td><td>${x.open}</td><td>${x.done}</td><td>${x.overdue}</td><td>${x.donePct}%</td><td>${pct(x.onTimePct)}</td><td>${fmtDur(x.avgH)}</td></tr>`).join('')}</table>`;
    const html = `<div style="font-family:Arial,sans-serif;color:#111;"><h2 style="margin:0 0 4px;">TASKOO — Dashboard Report</h2>
      <div style="font-size:11px;color:#555;">Range: ${r.range === 'all' ? 'All time' : E(dmy(a) + ' – ' + dmy(b))}${r.seg !== 'ALL' ? ' · Segment: ' + E(r.seg) : ''}${r.dept !== 'ALL' ? ' · Department: ' + E(r.dept) : ''}${r.user !== 'ALL' ? ' · Person: ' + E(r.user) : ''} · Printed ${E(fmtIST(Date.now()))} IST by ${E(me().fullName)}</div>
      <table style="margin-top:10px;"><tr><th>Total</th><th>Pending</th><th>In progress</th><th>Completed</th><th>Overdue</th><th>Due today</th><th>On time</th><th>Avg time</th></tr>
      <tr><td>${s.total}</td><td>${s.pending}</td><td>${s.prog}</td><td>${s.done} (${s.donePct}%)</td><td>${s.overdue}</td><td>${s.dueToday}</td><td>${pct(s.onTimePct)}</td><td>${fmtDur(s.avgH)}</td></tr></table>
      ${tbl('Segment-wise', groupBy(list, t => t.SEGMENT), 'Segment')}${tbl('Department-wise', groupBy(list, t => t.GROUP), 'Department')}${tbl('Person-wise', groupBy(list, t => (assignees(t).length ? assignees(t) : ['Unassigned'])), 'Person')}</div>`;
    addLog('PRINTED', 'Printed dashboard report');
    const full = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>TASKOO Report</title><style>body{padding:16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #CBD5E1;padding:5px 7px;font-size:11px;text-align:left}th{background:#F1F5F9}</style></head><body>${html}</body></html>`;
    if (window.AndroidBridge && AndroidBridge.print) { AndroidBridge.print(full, 'TASKOO Report'); return; }
    const area = document.getElementById('print-area'); if (!area) return;
    area.innerHTML = html;
    try { window.print(); } catch (e) { showToast('Print failed', 'error'); }
  }
  const dmy = ymd => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;

  /* ---------- wiring ---------- */
  const _active = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'dashboard' && me() && (!window.canSeePage || window.canSeePage('dashboard'))) return renderReport();
    return _active();
  };
  function stopEv(e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  document.addEventListener('change', e => {
    const el = e.target; if (!el.dataset) return;
    if (el.dataset.repCol) { // v9.5.7: show / hide a task report column
      stopEv(e); const u = me(); u.prefs = u.prefs || {};
      const hide = new Set(Array.isArray(u.prefs.repHide) ? u.prefs.repHide : DEF_HIDE);
      if (el.checked) hide.delete(el.dataset.repCol); else hide.add(el.dataset.repCol);
      u.prefs.repHide = [...hide]; window.saveData(); render();
      setTimeout(() => { const d = document.querySelector('.rep-cols'); if (d) d.open = true; }, 30); return;
    }
    if (!el.dataset.repF) return;
    stopEv(e); const r = R(); r[el.dataset.repF] = el.value;
    if (el.dataset.repF === 'seg') r.dept = 'ALL';
    if (el.dataset.repF === 'range' && el.value === 'custom' && !r.from) { r.from = istYmd(Date.now() - 29 * DAY); r.to = istYmd(Date.now()); }
    render();
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action^="rep-"]'); if (!b) return;
    stopEv(e); const r = R(); const a = b.dataset.action;
    if (a === 'rep-reset') { state.rep = null; render(); return; }
    if (a === 'rep-trend') { r.trend = Number(b.dataset.val) || 30; render(); return; }
    if (a === 'rep-sort') { const k = b.dataset.k, t = b.dataset.t; r.sort = r.sort.t === t && r.sort.k === k ? { t, k, d: -r.sort.d } : { t, k, d: k === 'name' ? 1 : -1 }; render(); return; }
    if (a === 'rep-csv') { if (!hasPerm('REPORT_EXPORT')) return requirePerm('REPORT_EXPORT'); downloadFile(`TASKOO-Task-Report-${istYmd(Date.now())}.csv`, fullCsv(), 'text/csv;charset=utf-8'); addLog('EXPORTED', `Task report (${filtered().length} tasks, all fields)`); return; }
    if (a === 'rep-print-tasks') { printTasks(); return; }
    if (a === 'rep-show-all') { state.repAll = true; render(); return; }
    if (a === 'rep-cols-all' || a === 'rep-cols-def') { const u = me(); u.prefs = u.prefs || {}; u.prefs.repHide = a === 'rep-cols-all' ? [] : DEF_HIDE.slice(); window.saveData(); render(); setTimeout(() => { const d = document.querySelector('.rep-cols'); if (d) d.open = true; }, 30); return; }
    if (a === 'rep-csv-sum') { if (!hasPerm('REPORT_EXPORT')) return requirePerm('REPORT_EXPORT'); downloadFile(`taskoo-summary-${istYmd(Date.now())}.csv`, summaryCsv(), 'text/csv'); addLog('EXPORTED', 'Dashboard summary CSV'); return; }
    if (a === 'rep-print') { printReport(); return; }
    if (a === 'rep-drill') {
      const kind = b.dataset.kind, v = b.dataset.val; const F = state.filters;
      Object.assign(F, { taskSearch: '', taskScope: 'ALL', taskStatus: 'ALL', taskGroup: 'ALL', taskPriority: 'ALL', taskAssignee: 'ALL', taskCreator: 'ALL', taskDue: 'ALL', taskFlag: 'ALL', fx: {}, rng: {} });
      if (kind === 'status') F.taskStatus = v || 'ALL';
      else if (kind === 'group') F.taskGroup = v === '—' ? 'ALL' : v;
      else if (kind === 'user') F.taskAssignee = v === 'Unassigned' ? 'ALL' : v;
      else if (kind === 'segment') { if (v !== '—') F.fx = { SEGMENT: v }; }
      else if (kind === 'flag') { if (v === 'overdue') F.taskScope = 'OVERDUE'; else if (v === 'today') F.taskScope = 'TODAY'; }
      // keep the report's other filters on the task list
      if (kind !== 'group' && r.dept !== 'ALL') F.taskGroup = r.dept;
      if (kind !== 'user' && r.user !== 'ALL') F.taskAssignee = r.user;
      if (kind !== 'segment' && r.seg !== 'ALL') F.fx = Object.assign({}, F.fx, { SEGMENT: r.seg });
      state.screen = 'tasks'; render(); return;
    }
  }, true);
  // hover tooltip on the trend chart
  document.addEventListener('mousemove', e => {
    const g = e.target.closest && e.target.closest('[data-rep-day]');
    const box = e.target.closest && e.target.closest('[data-rep-trend]');
    document.querySelectorAll('.rep-tip').forEach(t => { if (!box || !box.contains(t)) t.style.display = 'none'; });
    if (!g || !box) return;
    const d = JSON.parse(box.dataset.repTrend); const i = +g.dataset.repDay; const tip = box.querySelector('.rep-tip');
    const day = d.days[i];
    tip.innerHTML = `<b>${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}</b><br><span style="color:var(--rp-s1)">■</span> Created ${d.cr[i]}<br><span style="color:var(--rp-s2)">■</span> Completed ${d.dn[i]}`;
    const rb = box.getBoundingClientRect(); tip.style.display = 'block';
    let x = e.clientX - rb.left + 12; if (x + tip.offsetWidth > rb.width) x = e.clientX - rb.left - tip.offsetWidth - 12;
    tip.style.left = x + 'px'; tip.style.top = Math.max(0, e.clientY - rb.top - 40) + 'px';
  });
  document.addEventListener('click', e => { // tap support for phones
    const g = e.target.closest && e.target.closest('[data-rep-day]'); if (!g) return;
    g.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: e.clientX, clientY: e.clientY }));
  });
  window.taskooReport = { filtered, stat, groupBy, summaryCsv, tasksCsv };
})();
