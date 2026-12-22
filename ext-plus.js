/* =============================================================================
   TASKOO Task Management — v8.1 extension
   - 7 themes + font size (saved per user, follows the user to every phone)
   - Device registry: unique device ID, mobile name, email, mobile no., per user
   - Device approval / block by Admin
   - Due alarms with ringtone, vibration, snooze (native) + Alert Log tracking
   ============================================================================= */
(function () {
  'use strict';
  const local = window.localState;
  const E = escapeHtml;
  const S = () => appData.settings;
  const me = () => getCurrentUser();
  const NATIVE = !!window.AndroidBridge;
  function bridge(fn) {
    const args = Array.prototype.slice.call(arguments, 1);
    try { if (window.AndroidBridge && typeof AndroidBridge[fn] === 'function') return AndroidBridge[fn].apply(AndroidBridge, args); } catch (e) {}
    return undefined;
  }
  if (S().deviceApproval === undefined) S().deviceApproval = false;
  local.devReg = local.devReg || {};
  local.notifAck = local.notifAck || {};

  /* ---------------------------------------------------------------------------
     1. THEMES
     --------------------------------------------------------------------------- */
  const THEMES = [
    { id: 'dark', name: 'Navy Dark', sw: ['#0F172A', '#1E293B', '#2563EB'], bar: '#0F172A' },
    { id: 'light', name: 'Light', sw: ['#F1F5F9', '#FFFFFF', '#2563EB'], bar: '#F1F5F9', light: true },
    { id: 'amoled', name: 'AMOLED Black', sw: ['#000000', '#0D0D0D', '#3B82F6'], bar: '#000000' },
    { id: 'ocean', name: 'Ocean Blue', sw: ['#052A3F', '#0A3A55', '#0EA5E9'], bar: '#052A3F' },
    { id: 'forest', name: 'Forest Green', sw: ['#072016', '#0D2E20', '#16A34A'], bar: '#072016' },
    { id: 'royal', name: 'Royal Purple', sw: ['#170F2E', '#241843', '#7C3AED'], bar: '#170F2E' },
    { id: 'sunset', name: 'Sunset Orange', sw: ['#24130A', '#33200F', '#EA580C'], bar: '#24130A' },
    { id: 'crimson', name: 'Crimson Red', sw: ['#1F0A0E', '#2E1016', '#DC2626'], bar: '#1F0A0E' },
    { id: 'teal', name: 'Teal', sw: ['#031F1E', '#08302E', '#14B8A6'], bar: '#031F1E' },
    { id: 'indigo', name: 'Midnight Indigo', sw: ['#0B1030', '#141B45', '#6366F1'], bar: '#0B1030' },
    { id: 'rose', name: 'Rose', sw: ['#230C1A', '#331426', '#EC4899'], bar: '#230C1A' },
    { id: 'gold', name: 'Black Gold', sw: ['#14110A', '#211C10', '#EAB308'], bar: '#14110A' },
    { id: 'coffee', name: 'Coffee', sw: ['#1C140F', '#2A1F17', '#B45309'], bar: '#1C140F' },
    { id: 'graphite', name: 'Graphite', sw: ['#111113', '#1C1C1F', '#A1A1AA'], bar: '#111113' },
    { id: 'sky', name: 'Sky Light', sw: ['#E0F2FE', '#FFFFFF', '#0284C7'], bar: '#E0F2FE', light: true },
    { id: 'mint', name: 'Mint Light', sw: ['#DCFCE7', '#FFFFFF', '#059669'], bar: '#DCFCE7', light: true },
    { id: 'blush', name: 'Blush Light', sw: ['#FCE7F3', '#FFFFFF', '#DB2777'], bar: '#FCE7F3', light: true },
    { id: 'cream', name: 'Cream Paper', sw: ['#F5EEDC', '#FFFBF0', '#B45309'], bar: '#F5EEDC', light: true }
  ];
  const themeVars = (app, base, card, hover, border, primary, primaryHover, muted) =>
    `--bg-app:${app};--bg-base:${base};--bg-card:${card};--bg-card-hover:${hover};--bg-input:${base};--border:${border};--primary:${primary};--primary-hover:${primaryHover};${muted ? '--text-muted:' + muted + ';' : ''}`;
  const FONT_STEPS = [85, 90, 100, 110, 120, 130];

  const css = document.createElement('style');
  css.textContent = `
  [data-theme="amoled"]{${themeVars('#000000', '#000000', '#0D0D0D', '#1A1A1A', '#262626', '#2563EB', '#3B82F6')}--border-subtle:rgba(255,255,255,.08)}
  [data-theme="ocean"]{${themeVars('#031B2A', '#052A3F', '#0A3A55', '#0F4A6B', '#1D5F84', '#0EA5E9', '#38BDF8', '#9CC7DD')}--border-subtle:rgba(125,211,252,.14)}
  [data-theme="forest"]{${themeVars('#04140C', '#072016', '#0D2E20', '#13402C', '#1F5A40', '#16A34A', '#22C55E', '#9CC9B0')}--border-subtle:rgba(134,239,172,.12)}
  [data-theme="royal"]{${themeVars('#0F0A1F', '#170F2E', '#241843', '#2F2058', '#3F2D72', '#7C3AED', '#8B5CF6', '#B9A8E0')}--border-subtle:rgba(196,181,253,.14)}
  [data-theme="crimson"]{${themeVars('#170609', '#1F0A0E', '#2E1016', '#3D1620', '#57212E', '#DC2626', '#EF4444', '#D7A9B0')}--border-subtle:rgba(252,165,165,.13)}
  [data-theme="teal"]{${themeVars('#021615', '#031F1E', '#08302E', '#0D403D', '#175A55', '#14B8A6', '#2DD4BF', '#9ACFC9')}--border-subtle:rgba(94,234,212,.13)}
  [data-theme="indigo"]{${themeVars('#070B22', '#0B1030', '#141B45', '#1C2558', '#2A3577', '#6366F1', '#818CF8', '#A9AFE0')}--border-subtle:rgba(165,180,252,.14)}
  [data-theme="rose"]{${themeVars('#190812', '#230C1A', '#331426', '#441B33', '#5E2848', '#EC4899', '#F472B6', '#DDAAC6')}--border-subtle:rgba(249,168,212,.13)}
  [data-theme="gold"]{${themeVars('#0C0A05', '#14110A', '#211C10', '#2D2616', '#443A1F', '#CA8A04', '#EAB308', '#CFC29A')}--border-subtle:rgba(253,224,71,.12)}
  [data-theme="coffee"]{${themeVars('#140E0A', '#1C140F', '#2A1F17', '#382A1F', '#4D3A2B', '#B45309', '#D97706', '#CDB8A4')}--border-subtle:rgba(253,186,116,.12)}
  [data-theme="graphite"]{${themeVars('#0A0A0B', '#111113', '#1C1C1F', '#26262A', '#3A3A40', '#71717A', '#A1A1AA', '#A1A1AA')}--border-subtle:rgba(255,255,255,.08)}
  [data-theme="sky"]{${themeVars('#E0F2FE', '#F0F9FF', '#FFFFFF', '#F8FCFF', '#BAE6FD', '#0284C7', '#0EA5E9', '#475569')}--text-main:#0C1E2E;--text-dim:#64748B;--border-subtle:rgba(2,132,199,.14);--shadow-card:0 4px 14px rgba(2,132,199,.10)}
  [data-theme="mint"]{${themeVars('#DCFCE7', '#F0FDF4', '#FFFFFF', '#F7FEF9', '#BBF7D0', '#059669', '#10B981', '#3F5F4E')}--text-main:#0B2318;--text-dim:#5F7A6B;--border-subtle:rgba(5,150,105,.14);--shadow-card:0 4px 14px rgba(5,150,105,.10)}
  [data-theme="blush"]{${themeVars('#FCE7F3', '#FDF2F8', '#FFFFFF', '#FFF7FB', '#FBCFE8', '#DB2777', '#EC4899', '#6B4659')}--text-main:#2A0E1D;--text-dim:#8A6577;--border-subtle:rgba(219,39,119,.13);--shadow-card:0 4px 14px rgba(219,39,119,.09)}
  [data-theme="cream"]{${themeVars('#EFE6CF', '#F5EEDC', '#FFFBF0', '#FFF8E8', '#E2D3B0', '#B45309', '#D97706', '#6B5B45')}--text-main:#2B2116;--text-dim:#857358;--border-subtle:rgba(120,90,40,.15);--shadow-card:0 4px 14px rgba(120,90,40,.10)}
  [data-theme="sunset"]{${themeVars('#1A0D06', '#24130A', '#33200F', '#432A14', '#5C3A1C', '#EA580C', '#F97316', '#D9B79A')}--border-subtle:rgba(253,186,116,.14)}
  .tabs-wrap{flex-wrap:wrap}.tabs-wrap button{flex:1 1 31%;padding:7px 4px}
  .theme-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
  .theme-card{border:2px solid var(--border);border-radius:12px;padding:8px;background:var(--bg-input);cursor:pointer;text-align:left;color:var(--text-main);font-size:11px;font-weight:700}
  .theme-card.on{border-color:var(--primary);box-shadow:0 0 0 2px rgba(37,99,235,.25)}
  .theme-card .swatch{display:flex;height:28px;border-radius:7px;overflow:hidden;margin-bottom:6px;border:1px solid rgba(128,128,128,.25)}
  .theme-card .swatch i{flex:1}
  .font-seg{display:flex;gap:4px;flex-wrap:wrap}.font-seg button{flex:1;min-width:46px;padding:7px 0;border-radius:8px;border:1px solid var(--border);background:var(--bg-input);color:var(--text-main);cursor:pointer;font-weight:800}
  .font-seg button.on{background:var(--primary);border-color:var(--primary);color:#fff}
  .nf-chips{display:flex;flex-wrap:wrap;gap:5px}.nf-chip{display:inline-flex;align-items:center;gap:4px;padding:5px 9px;border-radius:999px;border:1px solid var(--border);background:var(--bg-input);font-size:11.5px;font-weight:700;cursor:pointer;user-select:none}.nf-chip input{display:none}.nf-chip.on{background:var(--primary);border-color:var(--primary);color:#fff}
  .nf-prev{border:1px dashed var(--border);border-radius:10px;padding:8px 10px;font-size:11.5px;line-height:1.5;background:var(--bg-input)}.nf-prev.lock{background:#0b1220;color:#e2e8f0;border-style:solid}.nf-prev b{display:block;margin-bottom:2px}
  .dev-card{border:1px solid var(--border);border-radius:12px;padding:10px;background:var(--bg-input)}
  .dev-card.me{border-color:var(--primary)}
  .kv2{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:11.5px}.kv2 span:nth-child(odd){color:var(--text-muted)}
  .stat-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:6px}
  .stat-row div{background:var(--bg-input);border:1px solid var(--border);border-radius:10px;padding:7px;text-align:center}
  .stat-row b{display:block;font-size:17px}.stat-row span{font-size:9.5px;color:var(--text-muted);font-weight:700;text-transform:uppercase}
  .alert-row{padding:8px 0;border-bottom:1px solid var(--border-subtle);font-size:11.5px}
  .trail{font-size:10px;color:var(--text-dim);margin-top:2px}
  /* compact + minimal look: task list, add task, task details */
  .flt-row{display:flex;gap:6px}
  .flt-row .flt{flex:1;min-width:0;padding:6px 8px;font-size:11.5px;border-radius:9px;background:var(--bg-input);border:1px solid var(--border);color:var(--text-main,inherit);font-weight:600}
  .flt-row .flt.on{border-color:var(--primary);color:#60A5FA}
  .list-meta{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--text-muted)}
  .list-meta b{color:var(--text-main,inherit)}
  .list-meta a{color:#60A5FA}
  .mini-btn{padding:2px 8px;font-size:10.5px;border-radius:7px;border:1px solid var(--border);background:transparent;color:var(--text-muted);cursor:pointer}
  .task-card.mini{padding:9px 11px;gap:5px;cursor:pointer}
  .task-card.mini .mini-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .task-card.mini .mini-title{font-size:13px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .task-card.mini .mini-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:10.5px;color:var(--text-muted)}
  .task-card.mini .badge{font-size:9.5px;padding:1px 6px}
  .chip-row::-webkit-scrollbar{display:none}
  .dc .stack{gap:8px}
  .dc .card{padding:10px 11px;gap:6px}
  .dc .grid-2{gap:6px 8px}
  .dc .label{font-size:9.5px;margin-bottom:2px;letter-spacing:.03em}
  .dc .input,.dc .select{padding:6px 9px;font-size:12px;min-height:32px}
  .dc .textarea{padding:6px 9px;font-size:12px;min-height:44px}
  .dc [data-timer-mode=banner]{padding:6px 10px!important;font-size:11px!important;border-radius:9px!important}
  .dc .kv-grid{grid-template-columns:1fr 1fr;gap:3px 10px}
  .dc .kv{background:none!important;border:0!important;padding:2px 0!important;display:flex;align-items:baseline;gap:6px;min-width:0}
  .dc .kv.empty{display:none}
  .dc .kv .k{font-size:9px;flex-shrink:0}
  .dc .kv .v{font-size:11.5px;margin:0;white-space:normal;overflow:visible}
  .dc .btn{padding:7px 10px;font-size:12px}
  .dc #task-details-form>.row-between:first-child>span:last-child{display:none}
  .dc .progress-track{height:5px}
  .dc-bar{display:flex;justify-content:flex-end;margin-bottom:-2px}
  .dc>.dc-bar{height:0;margin:0;position:relative;z-index:2}
  .dc>.dc-bar .mini-btn{position:absolute;right:8px;top:5px;background:var(--bg-card)}
  .dc [data-timer-mode=banner]>span:last-child{visibility:hidden}
  .track-strip .ts-input{background:transparent;border:1px dashed var(--border);border-radius:6px;color:var(--text-main,inherit);font-weight:700;font-size:11px;padding:1px 4px;max-width:170px}
  .bottom-bar{display:flex;border-top:1px solid var(--border);background:var(--bg-card);padding:3px 2px calc(3px + env(safe-area-inset-bottom));flex-shrink:0}
  .apk-frame .bottom-bar{padding-bottom:14px}
  .bottom-bar button{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 2px;border:0;background:transparent;color:var(--text-muted);font-size:9.5px;font-weight:700;cursor:pointer;border-radius:8px}
  .bottom-bar button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bottom-bar button.on{color:#60A5FA;background:rgba(37,99,235,.12)}
  .menu-row{display:grid;grid-template-columns:1fr auto;gap:6px;padding:8px 0;border-bottom:1px solid var(--border-subtle)}
  .menu-roles{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;grid-column:1/-1}
  .menu-roles label{display:flex;align-items:center;gap:3px}
  .track-strip{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:7px 10px;border-radius:10px;background:var(--bg-input);border:1px solid var(--border-subtle);font-size:11px;color:var(--text-muted)}
  .track-strip b{color:var(--text-main,inherit);font-weight:700}
  .track-strip .ts-sep{opacity:.4}
  .track-strip .ts-btn{margin-left:auto;padding:2px 8px;font-size:10.5px;border-radius:7px;border:1px solid var(--border);background:transparent;color:inherit;cursor:pointer}
  #add-task-page-form.compact{gap:8px}
  #add-task-page-form.compact .card{padding:10px 11px;gap:6px}
  #add-task-page-form.compact .grid-2{gap:6px 8px}
  #add-task-page-form.compact .label{font-size:9.5px;margin-bottom:2px;letter-spacing:.03em}
  #add-task-page-form.compact .input,#add-task-page-form.compact .select{padding:6px 9px;font-size:12px;min-height:32px}
  #add-task-page-form.compact .textarea{padding:6px 9px;font-size:12px;min-height:48px}
  #add-task-page-form.compact button[type=submit]{padding:10px!important}
  .add-file-chip{display:flex;align-items:center;gap:7px;padding:5px 8px;border-radius:9px;background:var(--bg-input);border:1px solid var(--border-subtle);font-size:11px}
  .add-file-chip img{width:28px;height:28px;border-radius:6px;object-fit:cover}
  .drive-files{margin-top:4px;display:flex;flex-direction:column;gap:2px;font-size:10.5px}
  .drive-files a{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .file-row{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border-subtle)}
  .file-thumb{width:40px;height:40px;flex-shrink:0;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-input);display:flex;align-items:center;justify-content:center;font-size:18px;overflow:hidden;padding:0;cursor:pointer;color:inherit}
  .file-thumb img{width:100%;height:100%;object-fit:cover}
  .file-preview{width:100%;height:62vh;border:0;border-radius:10px;background:#fff}
  .file-preview-img{max-width:100%;max-height:62vh;display:block;margin:0 auto;border-radius:10px}
  .modal-box:has(.file-preview),.modal-box:has(.file-preview-img){max-width:900px;width:96vw}
  #device-gate{position:fixed;inset:0;z-index:9000;background:var(--bg-app);display:flex;align-items:center;justify-content:center;padding:20px}
  #device-gate .card{max-width:360px;width:100%;text-align:center}
  `;
  document.head.appendChild(css);

  /* ---------------------------------------------------------------------------
     2. USER PREFERENCES (theme, font, alarm) — stored on the user, synced
     --------------------------------------------------------------------------- */
  const PREF_DEFAULTS = { theme: 'dark', lastDark: 'dark', fontScale: 100, alarmSound: 'alarm', alarmUri: '', alarmTitle: '', vibrate: true, insistent: true, snoozeMin: 10, notifyAssign: true, notifyMention: true, notifyEscalation: true, appSound: true,
    vibPattern: 'normal', notifVibrate: true, haptics: true, hapticLevel: 'light', anim: 'smooth', animStyle: 'slide', animSpeed: 'normal', lockShow: 'full', lockPopup: true, notifFields: ['no', 'date', 'task', 'assign', 'due'], lockFields: ['no', 'task', 'due'] };
  const VIB_PATTERNS = { short: [300], normal: [800, 400, 800, 400, 800], long: [1500, 500, 1500, 500, 1500], pulse: [200, 150, 200, 150, 200, 150, 200, 600, 200, 150, 200, 150, 200], heartbeat: [120, 100, 300, 700, 120, 100, 300, 700, 120, 100, 300] };
  const VIB_LABELS = [['short', 'Short buzz'], ['normal', 'Normal'], ['long', 'Long'], ['pulse', 'Pulse (fast)'], ['heartbeat', 'Heartbeat']];
  const HAPTIC_MS = { light: 8, medium: 18, strong: 35 };
  window.ambikaVib = { patterns: VIB_PATTERNS, haptic: HAPTIC_MS };
  const SOUNDS = [['alarm', '⏰ Alarm tone (loud)'], ['ringtone', '📞 Phone ringtone'], ['notification', '🔔 Notification sound'], ['custom', '🎵 Choose from phone…'], ['silent', '📳 Silent (vibrate only)']];
  function prefsOf(u) { return Object.assign({}, PREF_DEFAULTS, (u && u.prefs) || {}); }
  function soundLabel(p) {
    if (p.alarmSound === 'custom') return p.alarmTitle ? '🎵 ' + p.alarmTitle : '🎵 Custom';
    return (SOUNDS.find(s => s[0] === p.alarmSound) || SOUNDS[0])[1];
  }
  function loggedIn() { return state.screen !== 'login' && !!appData.users.find(u => u.id === state.currentUserId); }
  function setPrefs(obj) {
    const u = me();
    u.prefs = Object.assign({}, u.prefs || {}, obj);
    u.updatedAt = Date.now();
    saveData();
    applyPrefs();
  }
  function applyPrefs() {
    let p;
    if (loggedIn()) p = prefsOf(me());
    else {
      p = Object.assign({}, PREF_DEFAULTS);
      try { p.theme = localStorage.getItem('ambika_theme') || 'dark'; p.fontScale = Number(localStorage.getItem('ambika_font') || 100); } catch (e) {}
    }
    const lock = themeLock();
    if (lock) p.theme = lock; // Developer fixed one theme for every user
    const th = THEMES.find(t => t.id === p.theme) || THEMES[0];
    state.theme = th.id;
    applyBrand();
    document.documentElement.setAttribute('data-theme', th.id);
    try { localStorage.setItem('ambika_theme', th.id); localStorage.setItem('ambika_font', String(p.fontScale)); } catch (e) {}
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', th.bar);
    bridge('setStatusBarColor', th.bar, !!th.light);
    const scale = FONT_STEPS.includes(Number(p.fontScale)) ? Number(p.fontScale) : 100;
    if (NATIVE && window.AndroidBridge.setTextZoom) { bridge('setTextZoom', scale); document.documentElement.style.zoom = ''; }
    else document.documentElement.style.zoom = scale === 100 ? '' : String(scale / 100);
    const root = document.documentElement;
    root.setAttribute('data-anim', p.anim || 'smooth');
    root.setAttribute('data-anim-style', p.animStyle || 'slide');
    root.style.setProperty('--anim-k', String({ fast: 0.6, normal: 1, slow: 1.6 }[p.animSpeed] || 1));
    if (loggedIn()) bridge('setAlarmPrefs', JSON.stringify({ sound: p.alarmSound, uri: p.alarmUri, title: p.alarmTitle, vibrate: !!p.vibrate, insistent: true, snoozeMin: Number(p.snoozeMin) || 10,
      vibPattern: VIB_PATTERNS[p.vibPattern] || VIB_PATTERNS.normal, vibName: p.vibPattern || 'normal', notifVibrate: !!p.notifVibrate, lockShow: p.lockShow || 'full', lockPopup: p.lockPopup !== false, notifFields: p.notifFields, lockFields: p.lockFields, fieldTags: (window.NOTIF_FIELDS || []).map(f => [f[0], f[1] + ' ' + f[2] + ':']) }));
    if (window.taskooUi) window.taskooUi.paint();
  }
  window.applyUserPrefs = applyPrefs;
  window.myNotifKeys = () => (loggedIn() ? prefsOf(me()).notifFields : null);

  /* ---------------------------------------------------------------------------
     2b. DEVELOPER: one fixed theme for all users + app icon / logo for everyone
     --------------------------------------------------------------------------- */
  function themeLock() { const ui = window.taskooUi && window.taskooUi.theme(); if (ui) return ui; /* v9.7.0: Theme Studio */ const l = S().themeLock; return l && l.on && THEMES.some(t => t.id === l.theme) ? l.theme : ''; }
  window.themeLock = themeLock;
  let brandApplied = null;
  function applyBrand() {
    const icon = S().brandIcon || '';
    if (icon === brandApplied) return;
    brandApplied = icon;
    let st = document.getElementById('brand-css');
    if (!st) { st = document.createElement('style'); st.id = 'brand-css'; document.head.appendChild(st); }
    st.textContent = icon ? `.brand-logo{background:#fff url("${icon}") center/cover no-repeat!important;color:transparent!important;text-shadow:none!important;overflow:hidden}` : '';
    let fav = document.querySelector('link[rel="icon"]');
    if (!fav) { fav = document.createElement('link'); fav.rel = 'icon'; document.head.appendChild(fav); }
    fav.href = icon || DEFAULT_FAVICON;
    if (NATIVE) bridge('setBrandIcon', icon ? icon.split(',')[1] || '' : '');
  }
  window.applyBrand = applyBrand;
  function avatarFromFile(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
        const g = c.getContext('2d'); const sz = Math.min(img.width, img.height);
        g.drawImage(img, (img.width - sz) / 2, (img.height - sz) / 2, sz, sz, 0, 0, n, n);
        URL.revokeObjectURL(url);
        let out = c.toDataURL('image/jpeg', 0.8);
        if (out.length > 22000) out = c.toDataURL('image/jpeg', 0.55);
        resolve(out);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Not a valid image')); };
      img.src = url;
    });
  }
  window.avatarFromFile = avatarFromFile;
  window.APP_VERSION = window.TASKOO_VERSION || window.APP_VERSION;
  function cmpVer(a, b) {
    const pa = String(a || '0').replace(/^v/i, '').split('.').map(x => parseInt(x, 10) || 0);
    const pb = String(b || '0').replace(/^v/i, '').split('.').map(x => parseInt(x, 10) || 0);
    const n = Math.max(pa.length, pb.length);
    for (let i = 0; i < n; i++) {
      const da = pa[i] || 0, db = pb[i] || 0;
      if (da !== db) return da > db ? 1 : -1;
    }
    return 0;
  }
  // v9.0.5: separate update entries per platform (Windows EXE / Android APK).
  // Legacy top-level version/url = Android APK (older APKs read only those fields).
  function updatePlatform() { return window.electronAPI ? 'windows' : (NATIVE ? 'android' : 'web'); }
  window.updatePlatform = updatePlatform;
  function platformUpdate(up, plat) {
    if (!up) return null;
    const base = { notes: up.notes, force: !!up.force, publishedAt: up.publishedAt, publishedBy: up.publishedBy };
    if (plat === 'windows') return up.windows && up.windows.version ? Object.assign(base, up.windows, { platform: 'windows' }) : null;
    if (plat === 'android') {
      if (up.android && up.android.version) return Object.assign(base, up.android, { platform: 'android' });
      return up.version ? Object.assign(base, { version: up.version, url: up.url, platform: 'android' }) : null;
    }
    return null; // web app always loads the latest files
  }
  function getAvailableUpdate() {
    const u = platformUpdate(S().appUpdate, updatePlatform());
    if (!u || !u.version || !u.url) return null;
    if (cmpVer(u.version, window.APP_VERSION) > 0) return u;
    return null;
  }
  window.cmpVer = cmpVer;
  function updateActionHtml(avail) {
    if (!avail) return '';
    if (avail.platform === 'windows') return `<button type="button" data-action="desk-install-update" class="btn btn-primary" style="width:100%;justify-content:center;padding:10px;background:#10B981;">⬇ Download &amp; Install v${E(avail.version)} (auto)</button>`;
    const url = safeUrl(avail.url);
    return url ? `<a href="${E(url)}" target="_blank" rel="noopener" class="btn btn-primary" style="width:100%;justify-content:center;text-decoration:none;padding:10px;background:#10B981;">⬇ Download &amp; Install APK v${E(avail.version)}</a>` : '<div class="hint">Update link missing.</div>';
  }
  function publishFieldsHtml(up) {
    const a = up.android || (up.version ? { version: up.version, url: up.url } : {});
    const w = up.windows || {};
    return `
        <div class="card stack-sm" style="padding:9px 10px;background:var(--bg-input);">
          <b style="font-size:12px;">🤖 Android APK</b>
          <div class="grid-2">
            <div><label class="label">APK Version</label><input name="a_version" class="input" placeholder="e.g. 9.0.5" value="${E(a.version || '')}"/></div>
            <div><label class="label">APK Link (Google Drive)</label><input name="a_url" type="url" class="input" placeholder="https://drive.google.com/file/d/…/view" value="${E(a.url || '')}"/></div>
          </div>
        </div>
        <div class="card stack-sm" style="padding:9px 10px;background:var(--bg-input);">
          <b style="font-size:12px;">🪟 Windows EXE (auto install)</b>
          <div class="grid-2">
            <div><label class="label">EXE Version</label><input name="w_version" class="input" placeholder="e.g. 9.0.5" value="${E(w.version || '')}"/></div>
            <div><label class="label">TASKOO-Setup .exe Link (Google Drive)</label><input name="w_url" type="url" class="input" placeholder="https://drive.google.com/file/d/…/view" value="${E(w.url || '')}"/></div>
          </div>
          <div><label class="label">Setup .exe SHA-256 (from the .sha256.txt file next to the EXE)</label><input name="w_sha256" class="input mono" style="font-size:11px;" pattern="[A-Fa-f0-9]{64}" placeholder="64 characters" value="${E(w.sha256 || '')}"/></div>
          <div class="hint" style="font-size:10.5px;">Drive file must be shared as <b>Anyone with the link → Viewer</b>. The desktop app checks the SHA-256 before installing.</div>
        </div>
        <div><label class="label">📁 Google Drive "TASKOO App Versions" folder link</label><input name="folderUrl" type="url" class="input" placeholder="https://drive.google.com/drive/folders/…" value="${E(up.folderUrl || '')}"/></div>
        <div style="display:flex;align-items:center;"><label class="row" style="gap:6px;font-size:12px;cursor:pointer;"><input type="checkbox" name="force" ${up.force ? 'checked' : ''}/> Force update (mandatory)</label></div>`;
  }
  function versionsFolderBtn(up) {
    const u = up && up.folderUrl ? safeUrl(up.folderUrl) : '';
    return u ? `<a href="${E(u)}" target="_blank" rel="noopener" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;text-decoration:none;">📁 Versions folder</a>` : '';
  }
  window.getAvailableUpdate = getAvailableUpdate;
  let _shownUpdateVer = '';
  function openUpdateModal(up, manual) {
    up = up || getAvailableUpdate();
    if (!up) { if (manual) showToast('You are on the latest version (v' + window.APP_VERSION + ') ✓', 'success'); return; }
    _shownUpdateVer = up.version;
    const url = safeUrl(up.url);
    openModal('🚀 New Update Available · v' + up.version, `<div class="stack-sm">
      <div class="row-between"><span class="badge badge-gray">Current: v${E(window.APP_VERSION)}</span><span class="badge badge-emerald">New: v${E(up.version)}</span></div>
      ${up.notes ? `<div class="card" style="padding:9px 11px;font-size:12px;white-space:pre-line;"><b>What's New:</b>
${E(up.notes)}</div>` : ''}
      ${up.force ? '<div class="hint" style="color:var(--red);font-weight:700;">⚠ Mandatory update — please install to continue smoothly.</div>' : ''}
      ${updateActionHtml(up)}
      ${up.force ? '' : '<button type="button" class="btn btn-ghost" data-action="close-modal" style="width:100%;justify-content:center;">Later</button>'}
    </div>`);
  }
  window.openUpdateModal = openUpdateModal;
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f && f.id === 'alarm-rules-form') {
      e.preventDefault(); e.stopImmediatePropagation();
      const fd = new FormData(f);
      const syncSec = Math.max(10, Number(fd.get('syncSec') || 30));
      S().syncSeconds = syncSec;
      S().syncMinutes = Math.max(1, Math.round(syncSec / 60));
      S().recallMin = Math.max(1, Number(fd.get('recallMin') || 2));
      S().snoozeMin = Math.max(1, Number(fd.get('snoozeMin') || 10));
      S().silenceMin = Math.max(1, Number(fd.get('silenceMin') || 5));
      S().lateMin = Math.max(1, Number(fd.get('lateMin') || 5));
      S().ringSec = Math.max(5, Number(fd.get('ringSec') || 60));
      S().dateFmt = String(fd.get('dateFmt') || 'DMY');
      setPrefs({ snoozeMin: S().snoozeMin });
      addLog('SETTINGS', `Alarm rules updated (sync ${syncSec}s, recall ${S().recallMin}m, snooze ${S().snoozeMin}m)`);
      saveData();
      pushInboxConfig();
      if (window.updateSyncStatusNotification) window.updateSyncStatusNotification();
      showToast('Alarm & Monitor rules saved ✓', 'success');
      render();
      return;
    }
    if (!f || f.id !== 'publish-update-form') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!me() || me().role !== 'Developer') return showToast('Only Developer can publish updates.', 'error');
    const fd = new FormData(f);
    const val = k => String(fd.get(k) || '').trim();
    const aVer = val('a_version').replace(/^v/i, ''), aUrl = val('a_url');
    const wVer = val('w_version').replace(/^v/i, ''), wUrl = val('w_url'), wSha = val('w_sha256').toLowerCase();
    const notes = val('notes'); const force = !!fd.get('force'); const folderUrl = val('folderUrl');
    if (!(aVer && aUrl) && !(wVer && wUrl)) return showToast('Enter version + link for Android APK and/or Windows EXE.', 'error');
    if ((aVer && !aUrl) || (!aVer && aUrl)) return showToast('Android: both version and APK link are needed.', 'error');
    if ((wVer && !wUrl) || (!wVer && wUrl)) return showToast('Windows: both version and EXE link are needed.', 'error');
    if (wVer && !/^[a-f0-9]{64}$/.test(wSha)) return showToast('Windows: SHA-256 of the Setup .exe is required (64 characters).', 'error');
    const prev = S().appUpdate || {};
    const android = aVer ? { version: aVer, url: aUrl } : (prev.android || null);
    const windows = wVer ? { version: wVer, url: wUrl, sha256: wSha } : (prev.windows || null);
    const version = android ? android.version : (prev.version || ''); const url = android ? android.url : (prev.url || '');
    S().appUpdate = { version, url, notes, force, folderUrl, android, windows, publishedAt: Date.now(), publishedBy: me().fullName };
    const label = [aVer ? 'APK v' + aVer : '', wVer ? 'EXE v' + wVer : ''].filter(Boolean).join(' + ');
    appData.settings.updatedAt = Date.now();
    const sendNotif = !!fd.get('sendNotif');
    const pickedUsers = fd.getAll('notifyUsers').map(x => String(x).trim()).filter(Boolean);
    let notifiedCount = 0;
    if (sendNotif) {
      const targets = pickedUsers.length
        ? appData.users.filter(u => !u.disabled && pickedUsers.includes(u.fullName))
        : appData.users.filter(u => !u.disabled && u.id !== me().id);
      targets.forEach(u => {
        if (typeof notifyUser === 'function') {
          notifyUser(u.fullName, '🚀 New TASKOO Update ' + label, (notes || 'Open App Update to install the latest version'), null);
          notifiedCount++;
        }
      });
    }
    addLog('SETTINGS', 'Published app update ' + label + (sendNotif ? ` (notified ${notifiedCount} user(s))` : ' (silent)'));
    saveData();
    if (window.isSyncConfigured && window.isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow(), 300);
    showToast(sendNotif ? `Update ${label} published · ${notifiedCount} user(s) notified ✓` : `Update ${label} published silently (no notification sent) ✓`, 'success');
    render();
  }, true);
  function checkAutoUpdatePopup() {
    if (!loggedIn()) return;
    const up = getAvailableUpdate();
    if (!up) return;
    if (up.version !== _shownUpdateVer && !document.querySelector('#modal-root .modal-box')) {
      setTimeout(() => { if (!document.querySelector('#modal-root .modal-box')) openUpdateModal(up, false); }, 700);
    }
  }
  function updatePublishCard() {
    const up = S().appUpdate || {};
    const avail = getAvailableUpdate();
    const isDevRole = me() && me().role === 'Developer';
    return `<div class="card stack-sm">
      <div class="row-between">
        <div><b>🚀 App Updates</b><div class="hint">Installed: <b>v${E(window.APP_VERSION)}</b>${up.version ? ' · Latest published: <b>v' + E(up.version) + '</b>' : ''}</div></div>
        <button type="button" class="btn btn-ghost" data-action="check-app-update" style="padding:4px 9px;font-size:11px;">🔄 Check</button>
      </div>
      ${avail ? `<button type="button" class="btn btn-primary" data-action="open-app-update" style="background:#10B981;">⬇ Update Available: v${E(avail.version)} — Tap to Install</button>` : ''}
      ${isDevRole ? `<form id="publish-update-form" class="stack-sm" style="margin-top:6px;padding-top:8px;border-top:1px solid var(--border-subtle);">
        <div class="label" style="margin:0;">Developer: Publish New Update to All Users</div>
        ${publishFieldsHtml(up)}
        <div><label class="label">What's New / Release Notes</label><textarea name="notes" rows="2" class="textarea" placeholder="New features & bug fixes…" maxlength="500">${E(up.notes || '')}</textarea></div>
        <div class="card stack-sm" style="padding:8px 10px;background:var(--bg-input);">
          <label class="row" style="gap:7px;font-size:12px;font-weight:700;cursor:pointer;">
            <input type="checkbox" name="sendNotif" checked onchange="const b=this.closest('form').querySelector('.upd-notif-targets');if(b)b.style.display=this.checked?'':'none';"/>
            <span>🔔 Users ko update notification bhejna hai?</span>
          </label>
          <div class="upd-notif-targets stack-sm" style="margin-top:4px;">
            <div class="hint" style="font-size:10.5px;">Select users to notify (leave empty = All active users):</div>
            <div class="nf-chips">${appData.users.filter(x => !x.disabled && x.id !== me().id).map(x => `<label class="nf-chip"><input type="checkbox" name="notifyUsers" value="${E(x.fullName)}"/>${E(x.fullName)}</label>`).join('') || '<span class="hint">No other active users.</span>'}</div>
          </div>
        </div>
        <button type="submit" class="btn btn-primary">🚀 Publish Update</button>
      </form>` : ''}
    </div>`;
  }
  window.saveUserAvatar = function (uid, dataUrl) {
    const u = appData.users.find(x => x.id === uid);
    if (!u) return;
    if (u.id !== me().id && !isFullAccess()) return showToast('Not allowed', 'error');
    u.avatar = dataUrl || '';
    u.updatedAt = Date.now();
    addLog('SETTINGS', u.fullName + (dataUrl ? ' updated profile photo' : ' removed profile photo'));
    saveData();
    showToast(dataUrl ? 'Profile photo updated ✓' : 'Profile photo removed', 'success');
    render();
  };
  function myAvatarCard() {
    const u = me(); if (!u) return '';
    const ini = String(u.fullName || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    return `<div class="card row-between" style="gap:12px;">
      <div class="row" style="gap:11px;min-width:0;">
        ${u.avatar
          ? `<img src="${E(u.avatar)}" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none;border:2px solid var(--border);"/>`
          : `<div style="width:46px;height:46px;border-radius:50%;background:var(--accent);color:#fff;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;flex:none;">${E(ini)}</div>`}
        <div style="min-width:0;"><b style="font-size:13.5px;">${E(u.fullName)}</b><div class="hint">@${E(u.username)} · ${E(u.role)}</div></div>
      </div>
      <div class="row" style="gap:5px;flex:none;">
        <label class="btn btn-primary" style="padding:5px 10px;font-size:11px;cursor:pointer;">📷 Photo<input type="file" data-avatar-uid="${E(u.id)}" accept="image/*" style="display:none;"/></label>
        ${u.avatar ? `<button type="button" class="btn btn-ghost" data-action="avatar-remove" data-id="${E(u.id)}" style="padding:5px 8px;font-size:11px;">✕</button>` : ''}
      </div>
    </div>`;
  }
  const DEFAULT_FAVICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563EB"/><stop offset="1" stop-color="#0F172A"/></linearGradient></defs><rect x="3" y="3" width="58" height="58" rx="15" fill="url(#g)"/><rect x="18" y="15" width="28" height="36" rx="5" fill="#F8FAFC"/><rect x="25" y="11" width="14" height="8" rx="3" fill="#93C5FD"/><path d="M24 34l6 6 10-11" stroke="#16A34A" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  // picture -> small square PNG (fits in one Sheet cell, syncs to every phone / computer)
  function iconFromFile(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const n = 160, c = document.createElement('canvas'); c.width = c.height = n;
        const g = c.getContext('2d'); const sz = Math.min(img.width, img.height);
        g.drawImage(img, (img.width - sz) / 2, (img.height - sz) / 2, sz, sz, 0, 0, n, n);
        URL.revokeObjectURL(url);
        let out = c.toDataURL('image/png');
        if (out.length > 45000) out = c.toDataURL('image/jpeg', 0.85);
        if (out.length > 45000) out = c.toDataURL('image/jpeg', 0.6);
        resolve(out);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Not a picture')); };
      img.src = url;
    });
  }
  function brandCard() {
    const icon = S().brandIcon || '';
    return `<div class="card stack-sm">
      <div><b>🖼 App icon / logo</b><div class="hint">Shown for every user: header, side menu, login screen, browser tab and phone notifications. Square picture works best (PNG / JPG).</div></div>
      <div class="row" style="gap:12px;align-items:center;">
        <div class="brand-logo" style="width:64px;height:64px;font-size:24px;border-radius:16px;flex:none;">T</div>
        <div class="stack-sm" style="flex:1;min-width:0;">
          <label class="btn btn-primary" style="cursor:pointer;justify-content:center;">⬆ Upload new icon<input type="file" id="brand-icon-file" accept="image/*" style="display:none;"/></label>
          ${icon ? '<button class="btn btn-ghost" data-action="brand-reset">↺ Use default TASKOO icon</button>' : ''}
          ${NATIVE && icon ? '<button class="btn btn-ghost" data-action="brand-shortcut">📲 Add this icon to the home screen</button>' : ''}
        </div>
      </div>
      <div class="hint">The phone's app-drawer icon and the Windows .exe icon are built into the installer and stay TASKOO. On phones, "Add this icon to the home screen" places a shortcut with your logo.</div>
    </div>`;
  }
  function themeLockCard() {
    const l = S().themeLock || {};
    return `<div class="card stack-sm">
      <div class="set-row"><span><b>🔒 Same theme for all users</b><div class="hint">When on, every user gets this theme and cannot change it.</div></span>${sw(!!l.on, 'data-theme-lock="on"')}</div>
      <div class="set-row"><span>Theme for everyone</span><select class="select" data-theme-lock="theme" style="width:auto;padding:4px 8px;">${THEMES.filter(t => !t.studio).map(t => `<option value="${t.id}" ${(l.theme || state.theme) === t.id ? 'selected' : ''}>${E(t.name)}</option>`).join('')}</select></div>
    </div>`;
  }
  function saveThemeLock(patch) {
    if (me().role !== 'Developer') return;
    S().themeLock = Object.assign({ on: false, theme: state.theme }, S().themeLock || {}, patch);
    addLog('SETTINGS', 'Theme for all users: ' + (S().themeLock.on ? (THEMES.find(t => t.id === S().themeLock.theme) || {}).name : 'off'));
    saveData(); applyPrefs(); render();
  }
  window.userPrefs = () => prefsOf(me());

  /* ---------------------------------------------------------------------------
     3. DEVICE IDENTITY (unique per phone / browser)
     --------------------------------------------------------------------------- */
  const DEV_KEY = 'ambika_device_v1';
  let dev = {};
  try { dev = JSON.parse(localStorage.getItem(DEV_KEY) || '{}') || {}; } catch (e) { dev = {}; }
  function saveDev() { try { localStorage.setItem(DEV_KEY, JSON.stringify(dev)); } catch (e) {} }
  (function initDevice() {
    let info = null;
    try { info = NATIVE && AndroidBridge.deviceInfo ? JSON.parse(AndroidBridge.deviceInfo()) : null; } catch (e) { info = null; }
    if (info && info.androidId) {
      // Android ID is stable for this app on this phone (survives app updates)
      if (!dev.id || dev.source !== 'android') dev.id = 'AMB-' + sha256('ambika-device:' + info.androidId).slice(0, 12).toUpperCase();
      dev.source = 'android';
      dev.model = [info.manufacturer, info.model].filter(Boolean).join(' ').trim();
      dev.platform = 'Android';
      dev.os = 'Android ' + (info.release || '') + (info.sdk ? ' (SDK ' + info.sdk + ')' : '');
    } else {
      if (!dev.id) {
        const a = new Uint8Array(6);
        if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else a.forEach((_, i) => { a[i] = Math.random() * 256; });
        dev.id = 'AMB-' + Array.from(a, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
        dev.source = 'browser';
      }
      const ua = navigator.userAgent || '';
      const os = /Android ([\d.]+)/.exec(ua) ? 'Android ' + /Android ([\d.]+)/.exec(ua)[1] : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows NT/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown';
      const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
      dev.model = dev.model || (br + ' on ' + os);
      dev.platform = /Android|iPhone|iPad/.test(ua) ? 'Mobile browser' : 'Desktop browser';
      dev.os = os;
    }
    dev.name = dev.name || dev.model || 'My device';
    dev.createdAt = dev.createdAt || Date.now();
    saveDev();
  })();
  window.deviceIdentity = () => dev;

  function notifPerm() {
    const n = bridge('notifPermission');
    if (n) return n;
    if (NATIVE) return 'granted';
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') return 'granted';
    if (local.winAudioUnlocked) return 'audio-only';
    return typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  }

  /* ---------------------------------------------------------------------------
     4. DEVICE REGISTRY (Devices sheet): one row per device + user
     --------------------------------------------------------------------------- */
  function rowId(u) { return dev.id + ':' + u.id; }
  function myRow(u) { u = u || me(); return appData.devices.find(d => d.id === rowId(u)); }
  function needsApproval(u) { return !!S().deviceApproval && !isFullAccess(u); }
  function touchDevice(reason) {
    if (!loggedIn()) return;
    const u = me(); const now = Date.now(); const p = prefsOf(u);
    let row = myRow(u); let changed = false;
    if (!row) {
      row = { id: rowId(u), deviceId: dev.id, userId: u.id, firstSeen: now, logins: 0, status: needsApproval(u) ? 'Pending' : 'Active' };
      appData.devices.unshift(row);
      addLog('DEVICE', `${u.fullName} signed in on new device ${dev.name} (${dev.id})${row.status === 'Pending' ? ' · waiting for approval' : ''}`);
      if (row.status === 'Pending') appData.users.filter(x => isFullAccess(x)).forEach(a => notifyUser(a.fullName, '📱 New device waiting for approval', `${u.fullName} · ${dev.name} · ${dev.id}`));
      changed = true;
    }
    const fields = { deviceId: dev.id, userId: u.id, name: dev.name, model: dev.model, platform: dev.platform, os: dev.os, appVersion: window.APP_VERSION, userName: u.fullName, username: u.username, email: u.email || '', mobile: u.mobile || '', notifPermission: notifPerm(), alarmSound: soundLabel(p) };
    Object.keys(fields).forEach(k => { if (row[k] !== fields[k]) { row[k] = fields[k]; changed = true; } });
    if (reason === 'login') { row.logins = Number(row.logins || 0) + 1; row.lastLoginAt = now; changed = true; }
    if (!row.lastSeen || now - row.lastSeen > 15 * 60000) { row.lastSeen = now; changed = true; }
    if (reason === 'sync' && (!row.lastSync || now - row.lastSync > 15 * 60000)) { row.lastSync = now; changed = true; }
    if (changed) { row.updatedAt = now; saveData(); }
  }
  window.touchDevice = touchDevice;
  function gateState() {
    if (!loggedIn() || isFullAccess()) return '';
    if (appData.devices.some(d => d.deviceId === dev.id && d.status === 'Blocked' && d.blockAll)) return 'blocked';
    const row = myRow();
    if (!row) return '';
    if (row.status === 'Blocked') return 'blocked';
    if (row.status === 'Pending') return 'pending';
    return '';
  }

  /* ---------------------------------------------------------------------------
     5. ALERT LOG (AlertLog sheet): every reminder / alarm / push, with its trail
     --------------------------------------------------------------------------- */
  const KIND_LABEL = { DUE_1D: 'Due tomorrow', DUE_1H: 'Due in 1 hour', DUE_NOW: 'Due now · alarm', ASSIGNED: 'Task assigned', MENTION: 'Mention', ESCALATION: 'Escalation', REMINDER: 'Reminder', DEVICE: 'Device', TEST: 'Test alarm', OTHER: 'Notification' };
  const KIND_ICON = { DUE_1D: '📅', DUE_1H: '⏳', DUE_NOW: '⏰', ASSIGNED: '📌', MENTION: '💬', ESCALATION: '⚠', REMINDER: '🔔', DEVICE: '📱', TEST: '🧪', OTHER: '🔔' };
  const STATUS_BADGE = { Scheduled: 'badge-blue', Sent: 'badge-blue', Delivered: 'badge-emerald', Opened: 'badge-emerald', Snoozed: 'badge-amber', Dismissed: 'badge-gray', Missed: 'badge-red', Cancelled: 'badge-gray', Failed: 'badge-red' };
  function kindFromTitle(t) {
    t = String(t || '').toLowerCase();
    if (t.indexOf('due tomorrow') >= 0) return 'DUE_1D';
    if (t.indexOf('due in 1 hour') >= 0) return 'DUE_1H';
    if (t.indexOf('due now') >= 0) return 'DUE_NOW';
    if (t.indexOf('escalat') >= 0) return 'ESCALATION';
    if (t.indexOf('mention') >= 0) return 'MENTION';
    if (t.indexOf('assign') >= 0 || t.indexOf('new task') >= 0) return 'ASSIGNED';
    if (t.indexOf('reminder') >= 0) return 'REMINDER';
    if (t.indexOf('device') >= 0) return 'DEVICE';
    return 'OTHER';
  }
  function alertUpsert(id, base, status, at) {
    const now = at || Date.now();
    let a = appData.alertLog.find(x => x.id === id);
    if (!a) { a = Object.assign({ id, createdAt: now, trail: [], snoozeCount: 0 }, base || {}); appData.alertLog.unshift(a); }
    else if (base) Object.keys(base).forEach(k => { if (base[k] !== undefined && base[k] !== '') a[k] = base[k]; });
    if (status && (a.status !== status || status === 'Snoozed')) {
      a.status = status; a.statusAt = now;
      a.trail = (a.trail || []).concat([{ s: status, at: now }]).slice(-12);
      if (status === 'Delivered' && !a.deliveredAt) a.deliveredAt = now;
      if (status === 'Opened') { a.openedAt = a.openedAt || now; if (!a.deliveredAt) a.deliveredAt = now; }
      if (status === 'Snoozed') a.snoozeCount = Number(a.snoozeCount || 0) + 1;
      if (status === 'Dismissed') a.dismissedAt = now;
    }
    a.updatedAt = now;
    if (appData.alertLog.length > 3000) appData.alertLog.length = 3000;
    return a;
  }
  window.alertUpsert = alertUpsert;

  // Notifications created on this device -> "Sent" rows (assignment, mention, escalation, reminders)
  const seenNotif = new Set(appData.notifications.map(n => n.id));
  window.onSaveHook(() => {
    if (window.suppressSyncHook) return;
    const fresh = appData.notifications.filter(n => !seenNotif.has(n.id));
    if (!fresh.length) return;
    fresh.forEach(n => seenNotif.add(n.id));
    const u = loggedIn() ? me() : null;
    let added = false;
    fresh.forEach(n => {
      const kind = kindFromTitle(n.title);
      const t = n.taskId ? appData.tasks.find(x => x.TASK_ID === n.taskId) : null;
      const self = u && n.forUser === u.fullName;
      alertUpsert('AL-' + n.id, { kind, kindLabel: KIND_LABEL[kind], taskId: n.taskId || '', taskCode: t ? t.TASK_ : '', title: n.title, body: n.message, toUser: n.forUser || 'ALL', by: u ? u.fullName : 'System', channel: self ? 'In-app' : 'In-app + phone push', deviceId: self ? dev.id : '', deviceName: self ? dev.name : '' }, self ? 'Delivered' : 'Sent');
      if (self) local.notifAck[n.id] = 1;
      added = true;
    });
    if (added) setTimeout(() => saveData(), 0);
  });

  // Notifications that arrived from other phones (via sync) -> Delivered on this device + phone notification
  function ackIncoming(showPush) {
    if (!loggedIn()) return;
    const u = me(); const p = prefsOf(u);
    let dirty = false;
    appData.notifications.forEach(n => {
      seenNotif.add(n.id);
      if (n.forUser !== u.fullName || local.notifAck[n.id]) return;
      local.notifAck[n.id] = 1;
      if (Date.now() - new Date(n.createdAt).getTime() > 3 * 86400000) return; // old: no alert row
      const kind = kindFromTitle(n.title);
      alertUpsert('AL-' + n.id, { kind, kindLabel: KIND_LABEL[kind], taskId: n.taskId || '', title: n.title, body: n.message, toUser: u.fullName, deviceId: dev.id, deviceName: dev.name }, 'Delivered');
      dirty = true;
      const allowed = (kind === 'ASSIGNED' && p.notifyAssign) || (kind === 'MENTION' && p.notifyMention) || (kind === 'ESCALATION' && p.notifyEscalation) || !['ASSIGNED', 'MENTION', 'ESCALATION'].includes(kind);
      if (showPush && allowed && !n.read && Date.now() - new Date(n.createdAt).getTime() < 3 * 86400000) {
        startTaskRing(n);
      }
    });
    const keys = Object.keys(local.notifAck);
    if (keys.length > 3000) keys.slice(0, keys.length - 2000).forEach(k => delete local.notifAck[k]);
    window.saveLocal();
    if (dirty) saveData();
  }

  /* ---------------------------------------------------------------------------
     6. DUE ALARMS: schedule on the phone + log every alert
     --------------------------------------------------------------------------- */
  function hashInt(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 10000 + (Math.abs(h) % 900000000); }
  function buildDueItems() {
    const s = S(), u = me(), now = Date.now();
    const items = [];
    appData.tasks.forEach(t => {
      if (isClosed(t) || !(assigneeMatches(t, u) || t.CREATE_BY === u.fullName)) return;
      const due = taskDueMs(t); if (!due) return;
      [['DUE_1D', due - 86400000, s.remind1Day, 'Due tomorrow'], ['DUE_1H', due - 3600000, s.remind1Hour, 'Due in 1 hour'], ['DUE_NOW', due, true, 'Task due now']].forEach(([kind, at, on, label]) => {
        if (!on || at <= now) return;
        const alertId = 'AD-' + dev.id.slice(4, 10) + '-' + t.TASK_ID + '-' + kind + '-' + due.toString(36);
        const lk = ALARM_LOOK[kind] || ALARM_LOOK.OTHER;
        items.push({ alertId, id: hashInt(alertId), at: dndEnd(at, u), kind, alarm: true, taskId: t.TASK_ID, title: `${lk[0]} ${label} · ${t.TASK_}`, body: window.filterNotifText ? window.filterNotifText(window.taskNotifText(t, ''), prefsOf(u).notifFields) : window.taskNotifText(t, '') });
      });
    });
    items.sort((a, b) => a.at - b.at);
    return items.slice(0, 60);
  }
  let lastScheduleJson = '';
  window.scheduleNativeReminders = function () {
    if (!loggedIn()) return;
    const items = buildDueItems();
    const p = prefsOf(me()); const now = Date.now();
    const ids = new Set(items.map(i => i.alertId));
    let dirty = false;
    items.forEach(i => {
      const ex = appData.alertLog.find(a => a.id === i.alertId);
      if (ex) { if (ex.status === 'Cancelled') { alertUpsert(ex.id, { scheduledFor: i.at }, 'Scheduled'); dirty = true; } return; }
      const t = appData.tasks.find(x => x.TASK_ID === i.taskId);
      alertUpsert(i.alertId, { kind: i.kind, kindLabel: KIND_LABEL[i.kind], taskId: i.taskId, taskCode: t ? t.TASK_ : '', title: i.title, body: i.body, toUser: me().fullName, by: 'System', deviceId: dev.id, deviceName: dev.name, channel: NATIVE ? (i.alarm ? 'Phone alarm (ringtone)' : 'Phone notification') : 'In-app (browser)', sound: i.alarm ? soundLabel(p) : '🔔 Notification sound', scheduledFor: i.at }, 'Scheduled');
      dirty = true;
    });
    appData.alertLog.forEach(a => {
      if (a.deviceId !== dev.id || a.toUser !== me().fullName || a.status !== 'Scheduled' || !/^AD-/.test(a.id) || ids.has(a.id)) return;
      if (a.scheduledFor > now) { alertUpsert(a.id, null, 'Cancelled'); dirty = true; }
    });
    const json = JSON.stringify(items);
    if (json !== lastScheduleJson) { lastScheduleJson = json; bridge('scheduleReminders', json); }
    if (dirty) saveData();
  };

  // Browser (no phone app): show due alerts while the page is open; mark missed ones
  function browserTick() {
    if (NATIVE || !loggedIn()) return;
    const now = Date.now(); let dirty = false;
    appData.alertLog.forEach(a => {
      if (a.deviceId !== dev.id || a.toUser !== me().fullName || a.status !== 'Scheduled' || !a.scheduledFor || a.scheduledFor > now) return;
      if (now - a.scheduledFor < 5 * 60000) { alertUpsert(a.id, null, 'Delivered'); browserAlert(a.title, a.body, a.kind === 'DUE_NOW'); }
      else alertUpsert(a.id, { note: 'App was closed' }, 'Missed');
      dirty = true;
    });
    if (dirty) { saveData(); if (state.screen === 'app-settings' && !window.isTyping()) render(); }
  }
  let audioCtx = null, _titleFlashInt = null;
  const _origDocTitle = document.title || 'TASKOO';
  function flashTabTitle(msg) {
    if (NATIVE) return;
    clearInterval(_titleFlashInt);
    let on = true;
    _titleFlashInt = setInterval(() => {
      document.title = on ? ('🔔 ' + msg) : _origDocTitle;
      on = !on;
    }, 800);
  }
  function stopFlashTabTitle() {
    clearInterval(_titleFlashInt);
    _titleFlashInt = null;
    if (!NATIVE) document.title = _origDocTitle;
  }
  function beep(seconds) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      const end = audioCtx.currentTime + (seconds || 2.4);
      for (let t = audioCtx.currentTime, k = 0; t < end; t += 0.6, k++) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'square'; o.frequency.value = k % 2 ? 880 : 1175;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.42);
      }
    } catch (e) {}
  }
  function browserAlert(title, body, loud) {
    const p = loggedIn() ? prefsOf(me()) : PREF_DEFAULTS;
    if (p.appSound && p.alarmSound !== 'silent') beep(loud ? 4 : 1.2);
    try { if (navigator.vibrate && p.vibrate) navigator.vibrate(loud ? [600, 300, 600, 300, 600] : [300]); } catch (e) {}
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body, tag: title }); } catch (e) {}
    showToast('🔔 ' + title + (body ? ' · ' + body : ''), 'info');
  }

  // Phone: events from alarms / notifications while the app was closed (fired, opened, snoozed, stopped)
  const EV_STATUS = { fired: 'Delivered', shown: 'Delivered', opened: 'Opened', snoozed: 'Snoozed', dismissed: 'Dismissed', stopped: 'Dismissed', failed: 'Failed' };
  function drainNativeEvents() {
    if (!NATIVE) return;
    let evs = [];
    try { evs = JSON.parse(bridge('drainEvents') || '[]') || []; } catch (e) { evs = []; }
    if (!evs.length) return;
    evs.forEach(ev => {
      const st = EV_STATUS[ev.ev]; if (!st || !ev.alertId) return;
      const base = { deviceId: dev.id, deviceName: dev.name };
      if (!appData.alertLog.some(a => a.id === ev.alertId)) Object.assign(base, { kind: kindFromTitle(ev.title), kindLabel: KIND_LABEL[kindFromTitle(ev.title)], title: ev.title || '', body: ev.body || '', toUser: loggedIn() ? me().fullName : '', channel: ev.channel || 'Phone notification' });
      if (ev.ev === 'snoozed' && ev.until) base.snoozedUntil = ev.until;
      alertUpsert(ev.alertId, base, st, Number(ev.at) || Date.now());
      if (/^AL-/.test(ev.alertId)) local.notifAck[ev.alertId.slice(3)] = 1;
    });
    window.saveLocal();
    saveData();
  }
  window.__nativeEvents = drainNativeEvents;

  function pushInboxConfig() {
    const c = local.conn;
    const u = loggedIn() ? me() : null;
    const p = u ? prefsOf(u) : PREF_DEFAULTS;
    const bgOn = S().bgSync !== false && S().autoSync !== false;
    const syncSec = Math.max(15, Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60)));
    bridge('setInboxConfig', JSON.stringify({ scriptUrl: c.scriptUrl || '', apiKey: c.apiKey || '', user: u ? u.fullName : '', deviceId: dev.id, enabled: !!(u && c.scriptUrl && c.apiKey && bgOn), syncSeconds: syncSec, since: Date.now() - 6 * 3600000, notifyAssign: p.notifyAssign, notifyMention: p.notifyMention, notifyEscalation: p.notifyEscalation }));
  }
  window.pushInboxConfig = pushInboxConfig;

  /* ---------------------------------------------------------------------------
     7. LIFECYCLE: login detection, sync hook, timers
     --------------------------------------------------------------------------- */
  let lastUser = null;
  const _normN = s => String(s || '').trim().toLowerCase();
  function getTaskReceipts(t) {
    const out = {}; // keyed by display name; lookup via _normN
    const normMap = {};
    const put = (rawName, rx, rd) => {
      const nm = String(rawName || '').trim();
      if (!nm) return;
      const k = _normN(nm);
      const canon = normMap[k] || (normMap[k] = nm);
      const cur = out[canon] || (out[canon] = { receivedAt: 0, readAt: 0 });
      if (rx && (!cur.receivedAt || rx < cur.receivedAt)) cur.receivedAt = rx;
      if (rd && (!cur.readAt || rd < cur.readAt)) cur.readAt = rd;
      if (cur.readAt && (!cur.receivedAt || cur.readAt < cur.receivedAt)) cur.receivedAt = cur.readAt;
    };
    if (!t) return out;
    // Seed canonical assignee names first so display casing matches ASSIGN_TO
    (typeof assigneesOf === 'function' ? assigneesOf(t) : []).forEach(a => {
      const nm = String(a || '').trim();
      if (nm) normMap[_normN(nm)] = nm;
    });
    // 1. Merge t.receipts
    Object.keys(t.receipts || {}).forEach(k => {
      const r = t.receipts[k];
      if (r) put(k, Number(r.receivedAt || 0), Number(r.readAt || 0));
    });
    // 2. Merge conflict-free per-user TaskHistory receipt rows + real assignee actions (never overwritten!)
    const assigneeNorms = new Set((typeof assigneesOf === 'function' ? assigneesOf(t) : []).map(_normN));
    (appData.taskHistory || []).forEach(h => {
      if (!h || h.taskId !== t.TASK_ID) return;
      if (h.type === 'RECEIPT_RX') put(h.by, Number(h.at || 0), 0);
      else if (h.type === 'RECEIPT_RD') put(h.by, Number(h.at || 0), Number(h.at || 0));
      else if (h.type === 'COMMENT' && /^Task read by /i.test(String(h.text || ''))) put(h.by || String(h.text).replace(/^Task read by /i, ''), Number(h.at || 0), Number(h.at || 0));
      else if (h.by && _normN(h.by) !== _normN(t.CREATE_BY) && assigneeNorms.has(_normN(h.by)) && !['CREATED', 'ASSIGNED', 'REMINDER', 'ESCALATION'].includes(h.type)) {
        put(h.by, Number(h.at || 0), Number(h.at || 0));
      }
    });
    return out;
  }
  window.getTaskReceipts = getTaskReceipts;
  function upsertReceiptHist(t, u, kind, now) {
    const id = 'RCPT_' + kind + '_' + t.TASK_ID + '_' + u.id;
    if ((appData.taskHistory || []).some(h => h.id === id)) return false;
    appData.taskHistory.unshift({
      id, taskId: t.TASK_ID, taskCode: t.TASK_ || '',
      type: kind === 'RD' ? 'RECEIPT_RD' : 'RECEIPT_RX',
      text: (kind === 'RD' ? 'Task read by ' : 'Task delivered to ') + u.fullName,
      at: now, by: u.fullName
    });
    return true;
  }
  /* v9.4.0: Do Not Disturb (per user) + alarm look per kind (like notifications) */
  function istMin(ms) { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(ms || Date.now())); const g = t => +(p.find(x => x.type === t) || { value: 0 }).value; return (g('hour') % 24) * 60 + g('minute'); }
  function dndRange(u) { const p = prefsOf(u || me()); if (!p.dndOn) return null; const hm = v => { const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; }; const a = hm(p.dndFrom || '23:00'), b = hm(p.dndTo || '08:00'); return a === null || b === null || a === b ? null : [a, b]; }
  function inDnd(ms, u) { const r = dndRange(u); if (!r) return false; const m = istMin(ms); return r[0] < r[1] ? (m >= r[0] && m < r[1]) : (m >= r[0] || m < r[1]); }
  /** first moment after `ms` that is outside DND (to move a scheduled alarm out of silent hours) */
  function dndEnd(ms, u) { let t = ms; for (let i = 0; i < 24 * 60 && inDnd(t, u); i++) t += 60000; return t; }
  window.taskooInDnd = (ms, u) => !!(loggedIn() && inDnd(ms || Date.now(), u));
  const ALARM_LOOK = {
    DUE_NOW: ['⏰', 'Task due now', '#F59E0B'], DUE_1H: ['⏳', 'Due in 1 hour', '#F59E0B'], DUE_1D: ['📅', 'Due tomorrow', '#3B82F6'],
    ASSIGNED: ['🆕', 'New task assigned', '#10B981'], REMINDER: ['🔔', 'Reminder', '#8B5CF6'], ESCALATION: ['⚠', 'Escalation', '#EF4444'],
    MENTION: ['💬', 'Mention', '#06B6D4'], DEVICE: ['📱', 'Device', '#64748B'], TEST: ['🧪', 'Test alarm', '#64748B'], OTHER: ['🔔', 'TASKOO Alert', '#F59E0B']
  };
  function alarmKind(entry) {
    const t = String(entry.title || '');
    if (/overdue/i.test(t)) return 'ESCALATION';
    if (/update/i.test(t) && !entry.taskId) return 'OTHER';
    return kindFromTitle(t);
  }
  /** body lines filtered to the fields this user picked for notifications */
  function alarmBody(entry) { const p = prefsOf(me()); return window.filterNotifText ? window.filterNotifText(entry.body || '', p.notifFields) : (entry.body || ''); }
  window.taskooAlarmLook = e => { const k = alarmKind(e); return { kind: k, look: ALARM_LOOK[k] || ALARM_LOOK.OTHER }; };
  const _ringing = {}; // key (taskId || notifId) -> { notifId, alertId, title, body, taskId, lastAt }
  function fireRingOnce(entry) {
    entry.lastAt = Date.now();
    if (inDnd(Date.now())) { entry.dndHeld = true; return; } // silent hours: rings when they end (re-ring loop)
    entry.dndHeld = false;
    const lk = ALARM_LOOK[alarmKind(entry)] || ALARM_LOOK.OTHER;
    const tObj = entry.taskId ? appData.tasks.find(x => x.TASK_ID === entry.taskId) : null;
    const niceTitle = lk[0] + ' ' + lk[1] + (tObj && tObj.TASK_ ? ' · ' + tObj.TASK_ : '');
    const payload = JSON.stringify({
      alertId: entry.alertId, id: entry.notifId,
      title: niceTitle, body: alarmBody(entry),
      taskId: entry.taskId || '', alarm: true, at: Date.now() + 200
    });
    if (NATIVE && window.AndroidBridge && AndroidBridge.testAlarm) {
      bridge('testAlarm', payload);
    } else if (!NATIVE) {
      flashTabTitle(niceTitle);
      browserAlert(niceTitle, alarmBody(entry), true);
    }
  }
  let _alarmTimerInt = null, _activeAlarmKey = null;
  function closeAlarmOverlay() {
    stopFlashTabTitle();
    try { if (window.electronAPI && window.electronAPI.stopAlarmFlash) window.electronAPI.stopAlarmFlash(); } catch (e) {}
    if (_alarmTimerInt) { clearInterval(_alarmTimerInt); _alarmTimerInt = null; }
    _activeAlarmKey = null;
    const el = document.getElementById('taskoo-alarm-overlay');
    if (el) el.remove();
  }
  function showFullScreenAlarmCard(entry) {
    if (!entry) return;
    closeAlarmOverlay();
    _activeAlarmKey = entry.key;
    try { if (window.electronAPI && window.electronAPI.wakeForAlarm) window.electronAPI.wakeForAlarm({ title: entry.title || 'TASKOO Alarm', body: entry.body || '', taskId: entry.taskId || '' }); } catch (e) {}
    const t = entry.taskId ? appData.tasks.find(x => x.TASK_ID === entry.taskId) : null;
    const KIND = alarmKind(entry), LK = ALARM_LOOK[KIND] || ALARM_LOOK.OTHER;
    const snoozeMin = Number(S().snoozeMin || (me() && prefsOf(me()).snoozeMin) || 10);
    const silenceMin = Number(S().silenceMin || 5);
    const startedAt = entry.startedAt || (entry.startedAt = Date.now());
    const fmtDur = ms => { const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    const ov = document.createElement('div');
    ov.id = 'taskoo-alarm-overlay';
    ov.innerHTML = `<div class="tk-alarm-card">
      <div class="tk-alarm-head">
        <div class="tk-ring-bell">${LK[0]}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:17px;font-weight:800;line-height:1.2;">${E(LK[1])}</div>
          <div style="font-size:12px;color:${LK[2]};font-weight:700;margin-top:2px;">● ${KIND === 'ASSIGNED' ? 'New task for you' : KIND === 'REMINDER' ? 'Reminder · ringing until opened' : KIND === 'ESCALATION' ? 'Needs attention now' : 'Ringing until opened'}</div>
        </div>
        <div class="tk-alarm-timer" id="tk-alarm-clock">${fmtDur(Date.now() - startedAt)}</div>
      </div>
      <div style="margin:14px 0 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        ${t && t.TASK_ ? `<span class="badge badge-blue" style="font-size:13.5px;font-weight:800;padding:5px 10px;">🆔 ${E(t.TASK_)}</span>` : ''}
        <span style="font-size:15px;font-weight:700;line-height:1.3;">${E(t ? (t.TASK || entry.title) : entry.title)}</span>
      </div>
      ${alarmBody(entry) ? `<div class="card" style="padding:9px 11px;font-size:12.5px;background:var(--bg-input);margin-bottom:8px;white-space:pre-line;border-left:3px solid ${LK[2]};">${E(alarmBody(entry))}</div>` : ''}
      ${t ? `<div class="hint" style="font-size:11.5px;">👤 ${E(t.ASSIGN_TO || '-')} · 🏷 ${E(t.GROUP || '-')}${t.TIMELINE ? ' · 📅 Due ' + E(t.TIMELINE) : ''}</div>` : ''}
      <div class="tk-alarm-acts">
        <button type="button" class="tk-alarm-open" data-action="tk-alarm-open" data-id="${E(entry.taskId || entry.key)}">✅ Open Task &amp; Stop Ring</button>
        <button type="button" class="tk-alarm-btn" data-action="tk-alarm-snooze" data-id="${E(entry.key)}" data-val="${snoozeMin}">⏰ Snooze ${snoozeMin}m</button>
        <button type="button" class="tk-alarm-btn" data-action="tk-alarm-mute" data-id="${E(entry.key)}" data-val="${silenceMin}">🔕 Silence ${silenceMin}m</button>
      </div>
      <div class="hint" style="text-align:center;font-size:10.5px;margin-top:8px;">Mute/Snooze karne par task PENDING raha to alarm dobara bajega.</div>
    </div>`;
    document.body.appendChild(ov);
    _alarmTimerInt = setInterval(() => {
      const ck = document.getElementById('tk-alarm-clock');
      if (ck) ck.textContent = fmtDur(Date.now() - startedAt);
      else closeAlarmOverlay();
    }, 1000);
  }
  window.showFullScreenAlarmCard = showFullScreenAlarmCard;
  function startTaskRing(n) {
    if (!n) return;
    const key = n.taskId || n.id || ('NT-' + Date.now());
    const alertId = 'AL-' + (n.id || key);
    const notifId = hashInt(alertId);
    const entry = { key, notifId, alertId, title: n.title || 'TASKOO Task Alert', body: n.message || '', taskId: n.taskId || '', lastAt: 0, startedAt: Date.now(), snoozedUntil: 0 };
    _ringing[key] = entry;
    const tObj = entry.taskId ? appData.tasks.find(x => x.TASK_ID === entry.taskId) : null;
    const lateMs = Number(S().lateMin || 5) * 60000;
    const createdMs = n.createdAt ? new Date(n.createdAt).getTime() : Date.now();
    if (Date.now() - createdMs > lateMs) monLog('MISSED', tObj ? tObj.TASK_ : '', entry.title);
    monLog('FIRED', tObj ? tObj.TASK_ : '', entry.title);
    fireRingOnce(entry);
    if (loggedIn() && !document.hidden && !inDnd(Date.now())) showFullScreenAlarmCard(entry);
  }
  function stopTaskRinging(taskIdOrNotifId) {
    if (!taskIdOrNotifId) return;
    const keys = Object.keys(_ringing).filter(k => k === taskIdOrNotifId || _ringing[k].taskId === taskIdOrNotifId || _ringing[k].alertId === 'AL-' + taskIdOrNotifId);
    keys.forEach(k => {
      const entry = _ringing[k];
      delete _ringing[k];
      if (_activeAlarmKey === k) closeAlarmOverlay();
      try { if (NATIVE && window.AndroidBridge && AndroidBridge.cancelNotification) AndroidBridge.cancelNotification(entry.notifId); } catch (e) {}
    });
    let dirty = false;
    (appData.notifications || []).forEach(n => {
      if (!n.read && (n.taskId === taskIdOrNotifId || n.id === taskIdOrNotifId)) {
        n.read = true; dirty = true;
        try { if (NATIVE && window.AndroidBridge && AndroidBridge.cancelNotification) AndroidBridge.cancelNotification(hashInt('AL-' + n.id)); } catch (e) {}
      }
    });
    if (dirty) saveData();
  }
  window.startTaskRing = startTaskRing;
  window.stopTaskRinging = stopTaskRinging;
  window.__ringingMap = _ringing;
  // Continuous re-ring guard every 45s (prevents OnePlus/ColorOS/Samsung from auto-muting FLAG_INSISTENT before user taps!)
  setInterval(() => {
    if (!loggedIn()) return;
    const now = Date.now();
    Object.keys(_ringing).forEach(k => {
      const entry = _ringing[k];
      if (!entry) return;
      if (state.screen === 'details' && entry.taskId && state.selectedTaskId === entry.taskId) { stopTaskRinging(entry.taskId); return; }
      if (entry.snoozedUntil && now < entry.snoozedUntil) return;
      if (inDnd(now)) { entry.dndHeld = true; return; }
      if (entry.dndHeld) { entry.dndHeld = false; monLog('DND END', '', entry.title); fireRingOnce(entry); if (!document.hidden) showFullScreenAlarmCard(entry); return; }
      if (entry.snoozedUntil && now >= entry.snoozedUntil) { entry.snoozedUntil = 0; monLog('AUTO RECALL', '', entry.title); fireRingOnce(entry); if (!document.hidden) showFullScreenAlarmCard(entry); return; }
      const recallMs = Math.max(43000, Number(S().recallMin || 2) * 60000);
      if (now - entry.lastAt >= 43000) { if (now - entry.lastAt >= recallMs) monLog('AUTO RECALL', '', entry.title); fireRingOnce(entry); if (!document.hidden && !document.getElementById('taskoo-alarm-overlay')) showFullScreenAlarmCard(entry); }
    });
  }, 15000);

  function markReceivedTasks() {
    if (!loggedIn()) return;
    const u = me(); if (!u) return;
    let changed = false; const now = Date.now();
    appData.tasks.forEach(t => {
      if (_normN(t.CREATE_BY) === _normN(u.fullName) || !assigneeMatches(t, u)) return;
      const merged = getTaskReceipts(t);
      const myKey = Object.keys(merged).find(k => _normN(k) === _normN(u.fullName));
      const existingRx = myKey ? merged[myKey].receivedAt : 0;
      const rxTime = existingRx || now;
      if (upsertReceiptHist(t, u, 'RX', rxTime)) changed = true;
      t.receipts = t.receipts || {};
      const rec = t.receipts[u.fullName] || (t.receipts[u.fullName] = {});
      if (!rec.receivedAt) { rec.receivedAt = rxTime; t.updatedAt = Math.max(Number(t.updatedAt || 0), now); changed = true; }
    });
    if (changed) {
      saveData();
      if (window.isSyncConfigured && window.isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow({ onlyTables: ['TaskHistory', 'Tasks'] }), 400);
    }
  }
  function markTaskRead(t) {
    if (!loggedIn() || !t) return;
    stopTaskRinging(t.TASK_ID);
    const u = me(); if (!u || _normN(t.CREATE_BY) === _normN(u.fullName) || !assigneeMatches(t, u)) return;
    const merged = getTaskReceipts(t);
    const myKey = Object.keys(merged).find(k => _normN(k) === _normN(u.fullName));
    const existingRd = myKey ? merged[myKey].readAt : 0;
    const now = Date.now();
    const rdTime = existingRd || now;
    const rxTime = (myKey && merged[myKey].receivedAt) ? merged[myKey].receivedAt : rdTime;
    let changed = false;
    if (upsertReceiptHist(t, u, 'RX', rxTime)) changed = true;
    if (upsertReceiptHist(t, u, 'RD', rdTime)) changed = true;
    t.receipts = t.receipts || {};
    const rec = t.receipts[u.fullName] || (t.receipts[u.fullName] = {});
    if (!rec.receivedAt) { rec.receivedAt = rxTime; changed = true; }
    if (!rec.readAt) { rec.readAt = rdTime; t.updatedAt = Math.max(Number(t.updatedAt || 0), now); changed = true; }
    if (changed) {
      saveData();
      if (state.screen === 'details' && state.selectedTaskId === t.TASK_ID && !window.isTyping()) setTimeout(() => { if (!window.isTyping()) render(); }, 0);
      if (window.isSyncConfigured && window.isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow({ onlyTables: ['TaskHistory', 'Tasks'] }), 150);
    }
  }
  window.markTaskRead = markTaskRead;
  // Trigger markTaskRead immediately on ANY task open or quick panel interaction (window capture fires BEFORE document stopImmediatePropagation!)
  window.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-action="open-task"], [data-action="open-panel"], [data-action="open-notif"]');
    if (!b || !loggedIn()) return;
    const tid = b.dataset.id || b.dataset.taskId || (b.dataset.action === 'open-notif' && (appData.notifications.find(n => n.id === b.dataset.id) || {}).taskId);
    if (b.dataset.action === 'open-notif' && b.dataset.id) stopTaskRinging(b.dataset.id);
    if (!tid) return;
    stopTaskRinging(tid);
    const t = appData.tasks.find(x => x.TASK_ID === tid);
    if (t) markTaskRead(t);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && loggedIn() && state.screen === 'details' && state.selectedTaskId) {
      const t = appData.tasks.find(x => x.TASK_ID === state.selectedTaskId);
      if (t) markTaskRead(t);
    }
  });
  function recurringInfoHtml(t) {
    if (!t || !t.recurrenceId) return '';
    const r = (appData.recurrences || []).find(x => x.id === t.recurrenceId);
    if (!r) return `<div class="card row-between" style="margin:6px 0;padding:8px 10px;"><span style="font-size:12px;"><b>🔁 Recurring Task</b> <span class="hint">· Rule ID: ${E(t.recurrenceId)}</span></span><button type="button" class="btn btn-ghost" data-action="go-screen" data-screen="recurring" style="padding:3px 8px;font-size:11px;">Manage ›</button></div>`;
    const ends = r.endType === 'date' ? 'Ends ' + r.endDate : r.endType === 'count' ? 'After ' + r.endCount + ' runs' : 'Never ends';
    return `<div class="card stack-sm" style="margin:6px 0;padding:9px 12px;border-color:rgba(139,92,246,.45);background:rgba(139,92,246,.07);">
      <div class="row-between">
        <b style="font-size:12px;">🔁 Recurring Task Details</b>
        <span class="row" style="gap:5px;"><span class="badge ${r.active ? 'badge-emerald' : 'badge-gray'}">${r.active ? 'Active' : 'Paused'}</span><button type="button" class="btn btn-ghost" data-action="go-screen" data-screen="recurring" style="padding:2px 7px;font-size:10.5px;">Manage ›</button></span>
      </div>
      <div style="font-size:11.5px;">${typeof describeRule === 'function' ? E(describeRule(r)) : E(r.freq || '')} · <b>${E(ends)}</b></div>
      <div class="hint" style="font-size:10.5px;">Next run: <b>${r.nextRunAt ? E(fmtISTShort(r.nextRunAt)) : '—'}</b> · Generated: <b>${Number(r.generated || 0)}</b> task(s)</div>
    </div>`;
  }
  function approvalGateHtml(t) {
    if (!t || (!t.APPROVAL_REQ && !t.APPROVAL_STATUS)) return '';
    const u = me();
    const st = t.APPROVAL_STATUS || 'Pending Approval';
    const canAct = st === 'Pending Approval' && u && (u.fullName === t.APPROVER || isFullAccess(u));
    const badge = st === 'Approved'
      ? `<span class="badge badge-emerald">✅ Approved</span>`
      : st === 'Rejected'
        ? `<span class="badge badge-red">❌ Rejected</span>`
        : `<span class="badge badge-amber">⏳ Pending Approval</span>`;
    return `<div class="card stack-sm" style="margin:6px 0;padding:10px 12px;border-color:${st === 'Pending Approval' ? 'rgba(245,158,11,.5)' : st === 'Approved' ? 'rgba(16,185,129,.45)' : 'rgba(239,68,68,.45)'};">
      <div class="row-between"><b style="font-size:12.5px;">✅ Approval Workflow</b>${badge}</div>
      <div class="hint">Approver: <b>${E(t.APPROVER || '-')}</b>${t.APPROVED_BY ? ` · Action by <b>${E(t.APPROVED_BY)}</b> (${E(fmtISTShort(t.APPROVED_AT))})` : ''}</div>
      ${t.APPROVAL_REMARK ? `<div class="hint">📝 ${E(t.APPROVAL_REMARK)}</div>` : ''}
      ${canAct ? `<input id="appr-remark" class="input" placeholder="Approval remark (optional)…" maxlength="200" style="padding:6px 8px;font-size:12px;"/>
        <div class="grid-2" style="gap:6px;">
          <button type="button" class="btn btn-primary" data-action="appr-decide" data-id="${E(t.TASK_ID)}" data-val="Approved" style="background:#10B981;">✅ Approve &amp; Pass</button>
          <button type="button" class="btn btn-danger" data-action="appr-decide" data-id="${E(t.TASK_ID)}" data-val="Rejected">❌ Reject</button>
        </div>` : (st === 'Pending Approval' ? '<div class="hint">⏳ Activity approver ke approval ke baad aage pass hogi.</div>' : '')}
    </div>`;
  }
  function receiptCardHtml(t) {
    if (!t) return '';
    const who = (typeof assigneesOf === 'function' ? assigneesOf(t) : []).filter(a => a && _normN(a) !== _normN(t.CREATE_BY));
    const recs = getTaskReceipts(t);
    const seen = new Set(); const names = [];
    who.concat(Object.keys(recs)).forEach(nm => {
      const k = _normN(nm);
      if (!k || k === _normN(t.CREATE_BY) || seen.has(k)) return;
      seen.add(k); names.push(nm);
    });
    if (!names.length) return '';
    const rows = names.map(nm => {
      const rk = Object.keys(recs).find(k => _normN(k) === _normN(nm));
      const r = rk ? recs[rk] : {};
      return { nm, r };
    });
    const rdCnt = rows.filter(x => x.r.readAt).length;
    const rxCnt = rows.filter(x => x.r.receivedAt || x.r.readAt).length;
    return `<details class="card" style="margin:6px 0;padding:7px 11px;">
      <summary class="row-between" style="cursor:pointer;list-style:none;gap:8px;">
        <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">📩 Delivery &amp; Read</span>
        <span class="row" style="gap:5px;align-items:center;">
          <span class="badge ${rdCnt === rows.length ? 'badge-emerald' : 'badge-gray'}" style="font-size:10px;padding:2px 6px;">👁 ${rdCnt}/${rows.length}</span>
          <span class="badge ${rxCnt === rows.length ? 'badge-amber' : 'badge-gray'}" style="font-size:10px;padding:2px 6px;">✓✓ ${rxCnt}/${rows.length}</span>
          <span class="hint" style="font-size:11px;">▾</span>
        </span>
      </summary>
      <div style="margin-top:6px;padding-top:5px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:4px;">
        ${rows.map(({ nm, r }) => {
          const dot = r.readAt ? '<span style="color:#10B981;font-weight:800;">👁</span>' : r.receivedAt ? '<span style="color:#F59E0B;font-weight:800;">✓✓</span>' : '<span style="color:var(--text-dim);">⏳</span>';
          const tm = r.readAt ? E(fmtISTShort(r.readAt)) : r.receivedAt ? E(fmtISTShort(r.receivedAt)) : 'Pending';
          const lbl = r.readAt ? 'Read' : r.receivedAt ? 'Delivered' : '';
          return `<div class="row-between" style="gap:8px;font-size:11.5px;padding:2px 0;">
            <span style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1;">${E(nm)}</span>
            <span class="row" style="gap:5px;flex-shrink:0;font-size:10.5px;color:var(--text-muted);">${dot} <span>${lbl ? lbl + ' · ' : ''}${tm}</span></span>
          </div>`;
        }).join('')}
      </div>
    </details>`;
  }
  function onLogin() {
    applyPrefs();
    const isNewLogin = local.session && local.session.at && local.lastCountedLogin !== local.session.at;
    if (isNewLogin) local.lastCountedLogin = local.session.at;
    touchDevice(isNewLogin ? 'login' : 'seen');
    pushInboxConfig();
    ackIncoming(false);
    markReceivedTasks();
    window.scheduleNativeReminders();
    checkAutoUpdatePopup();
    const u = me();
    if (!local.devReg[u.id] && (!u.email || !u.mobile || dev.name === dev.model)) setTimeout(() => { if (loggedIn() && !document.querySelector('#modal-root .modal-box')) openRegisterModal(); }, 600);
  }
  function updateSyncStatusNotification() {
    if (!NATIVE || !window.AndroidBridge) return;
    if (S().syncNotifBar === false) {
      try { if (AndroidBridge.cancelNotification) AndroidBridge.cancelNotification(777001); } catch (e) {}
      return;
    }
    if (!window.isSyncConfigured || !window.isSyncConfigured()) return;
    const sec = Math.max(15, Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60)));
    const intLbl = sec >= 60 && sec % 60 === 0 ? (sec / 60) + 'm' : sec + 's';
    const lastMs = (window.localState && window.localState.lastSync) || Date.now();
    const nextMs = lastMs + sec * 1000;
    const fmtT = ms => new Date(ms).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
    const title = '☁ TASKOO · Synced ✓ (every ' + intLbl + ')';
    const body = 'Last sync: ' + fmtT(lastMs) + ' · Next: ' + fmtT(nextMs);
    try {
      if (AndroidBridge.testAlarm) {
        bridge('testAlarm', JSON.stringify({ alertId: 'SYNC_STATUS', id: 777001, at: Date.now() + 150, title, body, alarm: false, kind: 'SYNC' }));
      }
    } catch (e) {}
  }
  window.updateSyncStatusNotification = updateSyncStatusNotification;
  window.onSynced = function () {
    ackIncoming(true);
    markReceivedTasks();
    touchDevice('sync');
    drainNativeEvents();
    pushInboxConfig();
    checkAutoUpdatePopup();
    updateSyncStatusNotification();
  };

  const _render = window.render;
  window.render = function () {
    _render();
    try { decorateDriveField(); decorateChrome(); } catch (e) {}
    if (loggedIn()) {
      if (lastUser !== state.currentUserId) { lastUser = state.currentUserId; setTimeout(onLogin, 0); }
      if (state.screen === 'notifications') {
        const u = me(); let dirty = false;
        appData.notifications.forEach(n => {
          if (n.forUser !== u.fullName) return;
          const a = appData.alertLog.find(x => x.id === 'AL-' + n.id);
          if (a && a.status !== 'Opened' && !n.read) { alertUpsert(a.id, { deviceId: dev.id, deviceName: dev.name }, 'Opened'); dirty = true; }
        });
        if (dirty) setTimeout(() => saveData(), 0);
      }
    } else if (lastUser !== null) {
      lastUser = null; applyPrefs(); pushInboxConfig();
    }
    // device gate (pending approval / blocked)
    const g = gateState();
    let gate = document.getElementById('device-gate');
    if (!g) { if (gate) gate.remove(); return; }
    if (!gate) { gate = document.createElement('div'); gate.id = 'device-gate'; document.body.appendChild(gate); }
    gate.innerHTML = `<div class="card stack">
      <div style="font-size:40px;">${g === 'pending' ? '⏳' : '⛔'}</div>
      <b style="font-size:16px;">${g === 'pending' ? 'Waiting for Admin approval' : 'This device is blocked'}</b>
      <div class="hint">${g === 'pending' ? 'Admin must approve this mobile in Settings › Devices. Then press Check again.' : 'Contact your Admin to unblock this mobile.'}</div>
      <div class="kv2" style="text-align:left;margin:4px auto;"><span>Device</span><b>${E(dev.name)}</b><span>Device ID</span><b class="mono">${E(dev.id)}</b><span>User</span><b>${E(me().fullName)}</b></div>
      <div class="row" style="gap:6px;justify-content:center;"><button data-action="gate-check" class="btn btn-primary">⟳ Check again</button><button data-action="logout" class="btn btn-ghost">Logout</button></div>
    </div>`;
  };

  setInterval(() => { browserTick(); drainNativeEvents(); }, 20000);
  setInterval(() => { if (loggedIn()) touchDevice('seen'); }, 5 * 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { drainNativeEvents(); if (loggedIn()) touchDevice('seen'); } });
  window.addEventListener('DOMContentLoaded', () => { applyPrefs(); setTimeout(() => { drainNativeEvents(); browserTick(); }, 1200); });
  applyPrefs();

  /* ---------------------------------------------------------------------------
     8. REGISTER THIS MOBILE (first login on a device)
     --------------------------------------------------------------------------- */
  function openRegisterModal() {
    const u = me();
    openModal('📱 Register this mobile', `
      <form id="device-reg-form" class="stack">
        <div class="hint">Har mobile ki unique ID banti hai. Admin Settings › Devices me dekh sakte hain kaun kis mobile se login hai.</div>
        <div class="kv2"><span>Device ID</span><b class="mono">${E(dev.id)}</b><span>Model</span><b>${E(dev.model)}</b><span>User</span><b>${E(u.fullName)} (${E(u.username)})</b></div>
        <div><label class="label">Mobile name</label><input name="name" class="input" value="${E(dev.name)}" maxlength="40" required placeholder="e.g. Office phone"/></div>
        <div><label class="label">Email</label><input name="email" type="email" class="input" value="${E(u.email || '')}" placeholder="name@company.com"/></div>
        <div><label class="label">Mobile number</label><input name="mobile" type="tel" class="input" value="${E(u.mobile || '')}" placeholder="10-digit mobile" pattern="[0-9+ ]{10,15}"/></div>
        <div class="row" style="justify-content:flex-end;"><button type="button" class="btn btn-ghost" data-action="reg-skip">Later</button><button type="submit" class="btn btn-primary">${ICONS.save} Save</button></div>
      </form>`);
  }

  /* ---------------------------------------------------------------------------
     9. SETTINGS TABS: My Settings · Devices · Alert Log
     --------------------------------------------------------------------------- */
  const sw = (on, extra) => `<label class="sw"><input type="checkbox" ${on ? 'checked' : ''} ${extra || ''}/><span></span></label>`;
  window.renderSettingsExtra = function (tab) {
    if (tab === 'devices') return devicesTab();
    if (tab === 'alerts') return alertsTab();
    if (tab === 'menu') return menuTab();
    return myTab();
  };

  function myTab() {
    const u = me(); const p = prefsOf(u); const s = S();
    const perm = notifPerm();
    return `
      ${myAvatarCard()}
      ${updatePublishCard()}
      ${alarmRulesCardHtml()}
      ${u.role === 'Developer' ? brandCard() : ''}
      <form id="profile-form" class="card stack-sm">
        <div class="row" style="gap:10px;"><div class="avatar" style="width:40px;height:40px;border-radius:12px;background:var(--primary);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;">${E((u.fullName || '?')[0])}</div>
          <div><b>${E(u.fullName)}</b><div class="hint">${E(u.username)} · ${E(u.role)} · ${E((window.memberGroups ? memberGroups(u) : [u.group]).filter(Boolean).join(', ') || '-')}</div></div></div>
        <div class="grid-2"><div><label class="label">Email</label><input name="email" type="email" class="input" value="${E(u.email || '')}" placeholder="name@company.com"/></div>
          <div><label class="label">Mobile number</label><input name="mobile" type="tel" class="input" value="${E(u.mobile || '')}" placeholder="10-digit mobile" pattern="[0-9+ ]{10,15}"/></div></div>
        <button type="submit" class="btn btn-primary">${ICONS.save} Save profile</button>
      </form>
      <div class="card stack-sm">
        <div class="row-between"><div class="label" style="margin:0;">🎨 Theme</div><span class="hint">${THEMES.filter(t => !t.studio).length} themes · saved for you on every phone</span></div>
        ${window.taskooUi && window.taskooUi.theme() ? '<div class="hint" style="color:var(--amber);">🔒 Theme and animations are set by the Admin in Theme Studio for all users.</div>' : themeLock() ? `<div class="hint" style="color:var(--amber);">🔒 Theme is fixed by the Developer for all users${u.role === 'Developer' ? ' · picking one here changes it for everyone' : ''}.</div>` : ''}
        <div class="theme-grid">${THEMES.filter(t => !t.studio).map(t => `<button data-action="set-theme" data-val="${t.id}" class="theme-card ${state.theme === t.id ? 'on' : ''}" ${themeLock() && u.role !== 'Developer' ? 'disabled style="opacity:.55;cursor:not-allowed;"' : ''}><div class="swatch">${t.sw.map(c => `<i style="background:${c}"></i>`).join('')}</div>${state.theme === t.id ? '✓ ' : ''}${E(t.name)}</button>`).join('')}</div>
      </div>
      <div class="card stack-sm">
        <div class="row-between"><div class="label" style="margin:0;">🔠 Font size</div><b>${p.fontScale}%</b></div>
        <div class="font-seg">${FONT_STEPS.map(f => `<button data-action="set-font" data-val="${f}" class="${Number(p.fontScale) === f ? 'on' : ''}" style="font-size:${Math.round(11 * f / 100)}px;">${f === 100 ? 'A' : f < 100 ? 'A−' : 'A+'}<div style="font-size:9px;font-weight:600;">${f}%</div></button>`).join('')}</div>
        <div class="hint">Preview: “LPT-304 · Shade card approval · Due today 06:00 PM IST”</div>
      </div>
      <div class="card stack-sm">
        <div class="label" style="margin:0;">⏰ Due alarm & notifications (this user)</div>
        <div class="set-row"><span>Alarm sound when task is due</span><select class="select" data-pref-select="alarmSound" style="width:auto;padding:4px 8px;max-width:190px;">${SOUNDS.filter(x => x[0] !== 'custom' || NATIVE).map(([k, l]) => `<option value="${k}" ${p.alarmSound === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        ${p.alarmSound === 'custom' ? `<div class="set-row"><span class="hint">🎵 ${E(p.alarmTitle || 'Not chosen')}</span><button data-action="pick-ringtone" class="btn btn-ghost" style="padding:4px 9px;">Change</button></div>` : ''}
        <div class="set-row"><span>Keep ringing until I tap it</span>${sw(p.insistent, 'data-pref="insistent"')}</div>
        <div class="set-row"><span>Show alarm on lock screen<div class="hint">Full-screen alarm with Snooze / Stop, even when the phone is locked</div></span>${sw(p.lockPopup !== false, 'data-pref="lockPopup"')}</div>
        <div class="set-row"><span>Snooze for</span><select class="select" data-pref-select="snoozeMin" style="width:auto;padding:4px 8px;">${[5, 10, 15, 30, 60].map(m => `<option value="${m}" ${Number(p.snoozeMin) === m ? 'selected' : ''}>${m} min</option>`).join('')}</select></div>
        <div class="set-row"><span>Sound in app</span>${sw(p.appSound, 'data-pref="appSound"')}</div>
        <div class="hint">Alerts: ${s.remind1Day ? '1 day before · ' : ''}${s.remind1Hour ? '1 hour before · ' : ''}<b>at due time (alarm)</b>${s.remindOverdue4h ? ' · every 4h when overdue' : ''} · set by Admin in General.</div>
        <button data-action="test-alarm" class="btn btn-primary">🧪 Test alarm (5 sec)</button>
      </div>
      ${notifFieldsCard(p)}
      <div class="card stack-sm">
        <div class="label" style="margin:0;">📳 Vibration</div>
        <div class="set-row"><span>Vibrate with due alarm</span>${sw(p.vibrate, 'data-pref="vibrate"')}</div>
        <div class="set-row"><span>Alarm vibration pattern</span><select class="select" data-pref-select="vibPattern" style="width:auto;padding:4px 8px;" ${p.vibrate ? '' : 'disabled'}>${VIB_LABELS.map(([k, l]) => `<option value="${k}" ${p.vibPattern === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="set-row"><span>Vibrate with other notifications</span>${sw(p.notifVibrate, 'data-pref="notifVibrate"')}</div>
        <div class="set-row"><span>Vibrate on button tap<div class="hint">Small buzz when you tap buttons</div></span>${sw(p.haptics, 'data-pref="haptics"')}</div>
        <div class="set-row"><span>Tap buzz strength</span><div class="font-seg" style="width:auto;">${[['light', 'Light'], ['medium', 'Medium'], ['strong', 'Strong']].map(([k, l]) => `<button data-action="set-haptic" data-val="${k}" class="${p.hapticLevel === k ? 'on' : ''}" ${p.haptics ? '' : 'disabled'} style="padding:5px 10px;">${l}</button>`).join('')}</div></div>
        <button data-action="test-vibrate" class="btn btn-ghost">📳 Test vibration</button>
        ${NATIVE ? '' : '<div class="hint">In a desktop browser there is no vibration; it works on phones (APK and Chrome on Android).</div>'}
      </div>
      <div class="card stack-sm">
        <div class="label" style="margin:0;">✨ Animation effects</div>
        <div class="set-row"><span>Animations</span><div class="font-seg" style="width:auto;">${[['off', 'Off'], ['subtle', 'Subtle'], ['smooth', 'Smooth']].map(([k, l]) => `<button data-action="set-anim" data-key="anim" data-val="${k}" class="${(p.anim || 'smooth') === k ? 'on' : ''}" style="padding:5px 10px;">${l}</button>`).join('')}</div></div>
        <div class="set-row"><span>Screen change effect</span><select class="select" data-pref-select="animStyle" style="width:auto;padding:4px 8px;" ${p.anim === 'off' ? 'disabled' : ''}>${[['slide', 'Slide'], ['fade', 'Fade'], ['zoom', 'Zoom'], ['rise', 'Rise up']].map(([k, l]) => `<option value="${k}" ${p.animStyle === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="set-row"><span>Speed</span><div class="font-seg" style="width:auto;">${[['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']].map(([k, l]) => `<button data-action="set-anim" data-key="animSpeed" data-val="${k}" class="${(p.animSpeed || 'normal') === k ? 'on' : ''}" ${p.anim === 'off' ? 'disabled' : ''} style="padding:5px 10px;">${l}</button>`).join('')}</div></div>
        <div class="hint">Off = fastest on old phones. Smooth adds card and button effects too.</div>
      </div>
      ${NATIVE || /[?&]exe=1/.test(location.search) ? '' : `<div class="card stack-sm">
        <div class="label" style="margin:0;">🖥 Desktop app</div>
        <div class="hint">On a computer the app opens full-window with the menu on the left. Open the hosted link in Chrome or Edge and press Install to get a TASKOO icon on the desktop.</div>
        <button data-action="install-app" class="btn btn-ghost">⬇ Install on this computer</button>
      </div>`}
      <div class="card stack-sm">
        <div class="label" style="margin:0;">Push me when</div>
        <div class="set-row"><span>A task is assigned to me</span>${sw(p.notifyAssign, 'data-pref="notifyAssign"')}</div>
        <div class="set-row"><span>Someone @mentions me</span>${sw(p.notifyMention, 'data-pref="notifyMention"')}</div>
        <div class="set-row"><span>A task is escalated to me</span>${sw(p.notifyEscalation, 'data-pref="notifyEscalation"')}</div>
      </div>
      <div class="card stack-sm">
        <div class="label" style="margin:0;">Phone permissions</div>
        <div class="set-row"><span>Notifications</span>${perm === 'granted' ? '<span class="badge badge-emerald">Allowed</span>' : `<button data-action="notif-allow" class="btn btn-ghost" style="padding:4px 9px;">${perm === 'denied' ? 'Blocked · Open settings' : 'Allow'}</button>`}</div>
        ${NATIVE ? `<div class="set-row"><span>Ring on time in background<div class="hint">Battery saver can delay alarms (Xiaomi, Vivo, Oppo…)</div></span><button data-action="battery-settings" class="btn btn-ghost" style="padding:4px 9px;">Allow</button></div>
        <div class="set-row"><span>Alarm over lock screen</span>${bridge('canFullScreen') === false ? '<button data-action="fullscreen-settings" class="btn btn-ghost" style="padding:4px 9px;">Allow</button>' : '<span class="badge badge-emerald">On</span>'}</div>
        <div class="set-row"><span>Exact alarm time</span>${bridge('canExactAlarm') === false ? '<button data-action="exact-alarm-settings" class="btn btn-ghost" style="padding:4px 9px;">Allow</button>' : '<span class="badge badge-emerald">On</span>'}</div>` : '<div class="hint">In the browser, alerts sound only while this page is open. Install the APK for real phone alarms.</div>'}
      </div>`;
  }

  /* What a phone notification and the lock screen show (per user) */
  function notifFieldsCard(p) {
    const F = window.NOTIF_FIELDS || [];
    const chips = (key, list, dis) => `<div class="nf-chips">${F.map(([k, ic, l]) => `<label class="nf-chip ${list.includes(k) ? 'on' : ''} ${dis ? 'dis' : ''}"><input type="checkbox" data-nf="${key}" value="${k}" ${list.includes(k) ? 'checked' : ''} ${dis ? 'disabled' : ''}/>${ic} ${E(l)}</label>`).join('')}</div>`;
    const lk = p.lockShow || 'full';
    const sample = { no: 'LPT-309', date: '04/12 05:38 PM', task: 'KYC FORM', assign: 'Demo HOD', due: '05/12 06:00 PM', priority: 'Medium', status: 'Pending', group: 'AMBIKA', by: 'Developer' };
    const prev = keys => F.filter(f => keys.includes(f[0])).map(f => `${f[1]} ${f[2]}: ${sample[f[0]]}`).join('<br>');
    const lockKeys = lk === 'full' ? p.notifFields : lk === 'fields' ? p.notifFields.filter(k => p.lockFields.includes(k)) : [];
    return `<div class="card stack-sm">
        <div class="label" style="margin:0;">🔔 Notification shows</div>
        ${chips('notifFields', p.notifFields, false)}
        <div class="nf-prev"><b>New task assigned</b><div>${prev(p.notifFields) || '<i>Only the title</i>'}</div></div>
        <div class="label" style="margin:6px 0 0;">🔒 Lock screen shows</div>
        <div class="font-seg" style="width:100%;">${[['full', 'Same'], ['fields', 'Pick fields'], ['hide', '"New alert" only'], ['secret', 'Nothing']].map(([k, l]) => `<button data-action="set-lockshow" data-val="${k}" class="${lk === k ? 'on' : ''}" style="padding:6px 4px;flex:1;font-size:11px;">${l}</button>`).join('')}</div>
        ${lk === 'fields' ? chips('lockFields', p.lockFields, false) : ''}
        <div class="nf-prev lock"><b>${lk === 'secret' ? '— nothing on the lock screen —' : lk === 'hide' ? 'TASKOO · New task alert' : 'New task assigned'}</b><div>${lk === 'hide' ? 'Unlock to see details' : prev(lockKeys)}</div></div>
        <div class="hint">Applies to this phone's notifications and the full-screen alarm. Task no, date, task, assigned and due are on by default.</div>
        ${NATIVE ? '<button data-action="test-notif" class="btn btn-ghost">🔔 Test notification</button>' : ''}
      </div>`;
  }

  function devicesTab() {
    const admin = isFullAccess();
    const list = appData.devices.filter(d => admin || d.userId === me().id).slice().sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0));
    const row = myRow();
    const now = Date.now();
    const stats = [
      ['Devices', new Set(list.map(d => d.deviceId)).size],
      ['Active 24h', new Set(list.filter(d => now - (d.lastSeen || 0) < 86400000).map(d => d.deviceId)).size],
      ['Pending', list.filter(d => d.status === 'Pending').length],
      ['Blocked', list.filter(d => d.status === 'Blocked').length]
    ];
    const badge = st => `<span class="badge ${st === 'Blocked' ? 'badge-red' : st === 'Pending' ? 'badge-amber' : 'badge-emerald'}">${E(st || 'Active')}</span>`;
    return `
      <div class="card stack-sm dev-card me">
        <div class="row-between"><b>📱 This device</b>${badge(row ? row.status : 'Active')}</div>
        <div class="kv2">
          <span>Device ID</span><b class="mono">${E(dev.id)} <button data-action="copy-device-id" class="btn btn-ghost" style="padding:1px 6px;font-size:10px;">Copy</button></b>
          <span>Model</span><b>${E(dev.model)}</b>
          <span>Platform</span><b>${E(dev.platform)} · ${E(dev.os)}</b>
          <span>App</span><b>v${E(window.APP_VERSION)}</b>
          <span>User</span><b>${E(me().fullName)} · ${E(me().email || 'no email')} · ${E(me().mobile || 'no mobile')}</b>
          <span>Notifications</span><b>${E(notifPerm())}</b>
          <span>First seen</span><b>${row ? E(fmtISTShort(row.firstSeen)) : '—'}</b>
          <span>Last sync</span><b>${row && row.lastSync ? E(fmtISTShort(row.lastSync)) : '—'}</b>
        </div>
        <div class="row" style="gap:6px;"><input id="dev-name-input" class="input" value="${E(dev.name)}" maxlength="40" placeholder="Mobile name"/><button data-action="rename-device" class="btn btn-primary">${ICONS.save}</button></div>
      </div>
      ${admin ? `<div class="card stack-sm"><div class="set-row"><span>New mobiles need Admin approval<div class="hint">Admin & Developer are never blocked</div></span>${sw(S().deviceApproval, 'data-setting="deviceApproval"')}</div></div>` : ''}
      <div class="stat-row">${stats.map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      <div class="card stack-sm">
        <div class="row-between"><div class="label" style="margin:0;">${admin ? 'All devices · user-wise' : 'My devices'}</div><button data-action="export-devices" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;">${ICONS.download} CSV</button></div>
        ${list.map(d => `<div class="dev-card ${d.deviceId === dev.id ? 'me' : ''}">
          <div class="row-between"><div><b>${E(d.name || d.model || 'Device')}</b>${d.deviceId === dev.id ? ' <span class="badge badge-blue">this</span>' : ''}<div class="hint mono">${E(d.deviceId)}</div></div>${badge(d.status)}</div>
          <div class="kv2" style="margin-top:4px;"><span>User</span><b>${E(d.userName || '')} (${E(d.username || '')})</b><span>Email</span><b>${E(d.email || '—')}</b><span>Mobile</span><b>${E(d.mobile || '—')}</b><span>Model</span><b>${E(d.model || '')} · ${E(d.os || '')}</b><span>App</span><b>v${E(d.appVersion || '')} · ${E(d.alarmSound || '')}</b><span>Last seen</span><b>${d.lastSeen ? E(relTime(d.lastSeen)) + ' · ' + E(fmtISTShort(d.lastSeen)) : '—'} · ${Number(d.logins || 0)} logins</b></div>
          ${admin ? `<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:6px;">
            ${d.status === 'Pending' ? `<button data-action="dev-set" data-id="${E(d.id)}" data-val="Active" class="btn btn-primary" style="padding:4px 9px;font-size:11px;">✓ Approve</button>` : ''}
            ${d.status === 'Blocked' ? `<button data-action="dev-set" data-id="${E(d.id)}" data-val="Active" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;">Unblock</button>` : `<button data-action="dev-set" data-id="${E(d.id)}" data-val="Blocked" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;color:#FCA5A5;">⛔ Block user here</button>`}
            ${d.deviceId !== dev.id ? `<button data-action="dev-block-all" data-id="${E(d.deviceId)}" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;color:#FCA5A5;">Block whole mobile</button>` : ''}
            <button data-action="dev-remove" data-id="${E(d.id)}" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;">Remove</button>
          </div>` : ''}
        </div>`).join('') || '<div class="hint">No devices yet. Each phone appears here after its first login.</div>'}
      </div>`;
  }

  function alertsTab() {
    const admin = isFullAccess();
    const f = state.alertFilter || 'all';
    const uf = state.alertUser || '';
    let list = appData.alertLog.filter(a => admin || a.toUser === me().fullName || a.by === me().fullName);
    const counts = {}; list.forEach(a => { counts[a.status] = (counts[a.status] || 0) + 1; });
    if (uf) list = list.filter(a => a.toUser === uf);
    if (f !== 'all') list = list.filter(a => a.status === f);
    const statuses = ['Scheduled', 'Sent', 'Delivered', 'Opened', 'Snoozed', 'Dismissed', 'Missed', 'Cancelled'];
    return `
      <div class="stat-row">${['Scheduled', 'Delivered', 'Opened', 'Snoozed', 'Missed'].map(s => `<div><b>${counts[s] || 0}</b><span>${s}</span></div>`).join('')}</div>
      <div class="card stack-sm">
        <div class="row" style="gap:4px;flex-wrap:wrap;">${['all'].concat(statuses).map(s => `<button data-action="alert-filter" data-val="${s}" class="badge ${f === s ? 'badge-blue' : 'badge-gray'}" style="cursor:pointer;border:none;">${s === 'all' ? 'All' : s}${s !== 'all' && counts[s] ? ' ' + counts[s] : ''}</button>`).join('')}</div>
        ${admin ? `<select class="select" data-alert-user style="padding:5px 8px;"><option value="">All users</option>${appData.users.map(u => `<option value="${E(u.fullName)}" ${uf === u.fullName ? 'selected' : ''}>${E(u.fullName)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="card">
        <div class="row-between"><div class="label" style="margin:0;">Alert Log · ${list.length}</div><button data-action="export-alerts" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;">${ICONS.download} CSV</button></div>
        ${list.slice(0, 150).map(a => `<div class="alert-row">
          <div class="row-between"><b>${/^[A-Za-z0-9]/.test(a.title || '') ? (KIND_ICON[a.kind] || '🔔') + ' ' : ''}${E(a.title || a.kindLabel || '')}</b><span class="badge ${STATUS_BADGE[a.status] || 'badge-gray'}">${E(a.status || '')}</span></div>
          <div class="hint">${E(a.kindLabel || '')} · To ${E(a.toUser || '-')}${a.deviceName ? ' · 📱 ' + E(a.deviceName) : ''} · ${E(a.channel || '')}${a.sound ? ' · ' + E(a.sound) : ''}</div>
          <div class="hint">${a.scheduledFor ? 'For ' + E(fmtISTShort(a.scheduledFor)) + ' · ' : ''}Created ${E(fmtISTShort(a.createdAt))}${a.snoozeCount ? ' · snoozed ' + a.snoozeCount + '×' : ''}${a.taskId && appData.tasks.some(t => t.TASK_ID === a.taskId) ? ` · <a href="#" data-action="open-task" data-id="${E(a.taskId)}" style="color:#60A5FA;">${E(a.taskCode || 'Open task')}</a>` : ''}</div>
          <div class="trail">${(a.trail || []).map(x => E(x.s) + ' ' + E(fmtISTTime(x.at))).join(' → ')}</div>
        </div>`).join('') || '<div class="hint" style="padding:8px 0;">No alerts yet.</div>'}
      </div>`;
  }

  /* ---------------------------------------------------------------------------
     10. USERS PAGE: email + mobile + devices per user (Admin)
     --------------------------------------------------------------------------- */
  const _users = window.renderPageUsers;
  window.renderPageUsers = function () {
    const h = _users();
    if (!isFullAccess()) return h;
    const card = `<div class="card stack-sm">
      <div class="row-between"><span class="label" style="margin:0;">📇 Contact & devices (user-wise)</span><button data-action="settings-go-devices" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;">📱 Devices</button></div>
      ${appData.users.map(u => { const ds = appData.devices.filter(d => d.userId === u.id); return `<div style="padding:7px 0;border-bottom:1px solid var(--border-subtle);">
        <div class="row-between"><b style="font-size:12px;">${E(u.fullName)} <span class="hint">${E(u.username)} · ${E(u.role)}</span></b><span class="badge badge-gray">📱 ${ds.length}</span></div>
        <div class="grid-2" style="margin-top:4px;"><input class="input" type="email" data-user-field="email" data-uid="${E(u.id)}" value="${E(u.email || '')}" placeholder="Email" style="padding:6px 8px;font-size:11.5px;"/><input class="input" type="tel" data-user-field="mobile" data-uid="${E(u.id)}" value="${E(u.mobile || '')}" placeholder="Mobile no." style="padding:6px 8px;font-size:11.5px;"/></div>
        ${ds.length ? `<div class="hint" style="margin-top:3px;">${ds.map(d => `${E(d.name || d.model)} <span class="mono">${E(d.deviceId)}</span> · ${E(d.status || 'Active')}`).join('<br>')}</div>` : ''}
      </div>`; }).join('')}</div>`;
    const anchor = '<!-- Live Permissions Matrix -->';
    return h.indexOf(anchor) >= 0 ? h.replace(anchor, card + anchor) : h + card;
  };

  /* ---------------------------------------------------------------------------
     11. EVENTS
     --------------------------------------------------------------------------- */
  function csvOf(rows) { return rows.map(r => r.map(v => { v = String(v === undefined || v === null ? '' : v); const s = /^[=+\-@\t\r]/.test(v) && !/^[-+]?\d+(\.\d+)?$/.test(v) ? "'" + v : v; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n'); }
  function testAlarm() {
    const p = prefsOf(me()); const now = Date.now();
    const alertId = 'AT-' + now.toString(36);
    alertUpsert(alertId, { kind: 'TEST', kindLabel: KIND_LABEL.TEST, title: 'Test alarm · TASKOO', body: 'Ringtone check from Settings', toUser: me().fullName, by: me().fullName, deviceId: dev.id, deviceName: dev.name, channel: NATIVE ? 'Phone alarm (ringtone)' : 'In-app (browser)', sound: soundLabel(p), scheduledFor: now + 5000 }, 'Scheduled');
    saveData();
    if (NATIVE && window.AndroidBridge.testAlarm) {
      bridge('testAlarm', JSON.stringify({ alertId, id: hashInt(alertId), at: now + 5000, title: 'Test alarm · TASKOO', body: 'Ringtone check from Settings', alarm: true, kind: 'TEST' }));
      showToast('Alarm will ring in 5 seconds. Lock the screen to test.', 'info');
    } else {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (e) {} }
      showToast('Alarm in 5 seconds…', 'info');
      setTimeout(() => { alertUpsert(alertId, null, 'Delivered'); browserAlert('Test alarm · TASKOO', 'Ringtone check from Settings', true); if (typeof showFullScreenAlarmCard === 'function') showFullScreenAlarmCard({ key: alertId, notifId: hashInt(alertId), alertId, title: 'Test alarm · TASKOO', body: 'Ringtone check from Settings', taskId: '', lastAt: Date.now(), startedAt: Date.now() }); saveData(); if (state.screen === 'app-settings') render(); }, 5000);
    }
  }

  /* ---------------------------------------------------------------------------
     ADD TASK: compact look, tracking strip (created date/time + user), attachments
     --------------------------------------------------------------------------- */
  state.addFiles = state.addFiles || [];
  const _addTaskPage = window.renderPageAddTask;
  window.renderPageAddTask = function () {
    let h = _addTaskPage();
    const u = me(); const compact = prefsOf(u).addCompact !== false;
    // due date/time start equal to the create date/time (both can be changed)
    const nowMs = Date.now(), nowYmd = istYmd(nowMs), nowHm = istHm(nowMs);
    h = h.replace(/(name="TIMELINE"[^>]*?value=")[^"]*"/, '$1' + nowYmd + '"').replace(/(name="DUE_TIME"[^>]*?value=")[^"]*"/, '$1' + nowHm + '"');
    h = h.replace(/<span class="badge badge-blue">LPT-\d+<\/span>/, `<span class="badge badge-gray" style="font-size:11px;">🆔 Auto on Save</span>`);
    h = h.replace('<form id="add-task-page-form" class="stack">', `<form id="add-task-page-form" class="stack${compact ? ' compact' : ''}">
      <div class="track-strip">
        <span class="badge badge-gray" style="font-size:11px;padding:3px 8px;">🆔 Task ID: Auto on Save</span><span class="ts-sep">|</span>
        <span>🕒 Created <input type="datetime-local" id="add-created-at" name="_CREATED_AT" class="ts-input" value="${nowYmd}T${nowHm}"/> IST</span><span class="ts-sep">|</span>
        <span>👤 By ${canPickCreator(u) ? `<select name="CREATE_BY" class="ts-input" title="Created by — pick who this task is from" style="max-width:190px;">${creatorChoices(u.fullName).map(n => `<option ${n === u.fullName ? 'selected' : ''}>${E(n)}</option>`).join('')}</select>` : `<b>${E(u.fullName)}</b>`} <span class="hint">(${E(u.role)})</span></span>
        <button type="button" class="ts-btn" data-action="toggle-add-compact">${compact ? '☰ Normal' : '▤ Compact'}</button>
      </div>`);
    const card = addFilesCard();
    const sub = h.indexOf('<!-- Integrated Add Sub-Tasks Section -->'), rec = h.indexOf('<div id="rec-card"');
    const i = sub > 0 ? sub : rec > 0 ? rec : h.lastIndexOf('<button type="submit"');
    if (i > 0) h = h.slice(0, i) + card + h.slice(i);
    return h;
  };
  /* ---- v9.6.4: "Created by" can be picked on Add Task and changed later in Task Details ---- */
  function canPickCreator(u) { u = u || me(); return !!u && (isFullAccess(u) || u.role === 'HOD' || u.role === 'Main Group'); }
  function canChangeCreator(t, u) { u = u || me(); return !!(u && t) && (canPickCreator(u) || _normN(t.CREATE_BY) === _normN(u.fullName)); }
  function creatorChoices(cur) {
    const meU = me();
    const names = appData.users.filter(x => !x.disabled && (x.role !== 'Developer' || (meU && meU.role === 'Developer'))).map(x => x.fullName).sort((a, b) => a.localeCompare(b));
    return [...new Set((cur ? [cur] : []).concat(names))];
  }
  window.taskooCreatorBtn = t => canChangeCreator(t) ? ` <button type="button" class="btn btn-ghost" data-action="change-creator" data-id="${E(t.TASK_ID)}" style="padding:1px 7px;font-size:10.5px;margin-left:4px;" title="Change Created by">✎ Change</button>` : '';
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="change-creator"],[data-action="save-creator"]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const t = appData.tasks.find(x => x.TASK_ID === b.dataset.id); if (!t) return;
    if (!canChangeCreator(t)) return showToast('You cannot change who created this task.', 'error');
    if (b.dataset.action === 'change-creator') {
      openModal('👤 Created by · ' + t.TASK_, `<div class="stack-sm">
        <div class="hint">Now: <b>${E(t.CREATE_BY || '-')}</b>. The new name gets the task's creator rights (review, approval notes, "created by me" list).</div>
        <select class="select" id="creator-pick">${creatorChoices(t.CREATE_BY).map(n => `<option ${n === t.CREATE_BY ? 'selected' : ''}>${E(n)}</option>`).join('')}</select>
        <div class="row" style="justify-content:flex-end;gap:6px;"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="button" class="btn btn-primary" data-action="save-creator" data-id="${E(t.TASK_ID)}">Save</button></div>
      </div>`);
      return;
    }
    const nv = String((document.getElementById('creator-pick') || {}).value || '').trim();
    if (!nv || nv === t.CREATE_BY) { closeModal(); return; }
    if (!creatorChoices(t.CREATE_BY).includes(nv)) return showToast('Pick a user from the list.', 'error');
    const old = t.CREATE_BY || '-';
    t.CREATE_BY = nv; t.updatedAt = Date.now();
    appData.taskHistory.unshift({ id: 'H-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), taskId: t.TASK_ID, taskCode: t.TASK_, type: 'EDIT', text: `Created by changed: ${old} → ${nv}`, by: me().fullName, at: Date.now() });
    if (typeof addLog === 'function') addLog('TASK', `${t.TASK_} created by changed: ${old} → ${nv}`);
    if (nv !== me().fullName && typeof notifyUser === 'function') notifyUser(nv, `👤 You are now the creator of ${t.TASK_}`, `Changed by ${me().fullName}`, t);
    closeModal(); saveData(); showToast(`Created by → ${nv}`, 'success'); render();
  }, true);
  function addFilesCard() {
    const list = state.addFiles; const links = state.addLinks = state.addLinks || [];
    const icon = f => /^image\//.test(f.type) ? '🖼' : /pdf/i.test(f.type || f.name) ? '📄' : /sheet|excel|csv|xls/i.test(f.type || f.name) ? '📊' : /word|docx?$/i.test(f.type || f.name) ? '📝' : '📎';
    return `<div class="card stack-sm" id="add-files-card">
      <div class="row-between" style="flex-wrap:wrap;gap:6px;"><span style="font-size:12px;font-weight:800;">📎 Files & Attachments (${list.length + links.length})</span>
        <span class="row" style="gap:5px;"><label class="btn btn-primary" style="padding:5px 10px;cursor:pointer;">⬆ Upload files<input type="file" id="add-task-files" multiple style="display:none"/></label><button type="button" data-action="add-link-open" class="btn btn-ghost" style="padding:5px 9px;">＋ Link</button></span></div>
      ${list.map((f, i) => `<div class="file-row">
          <button type="button" class="file-thumb" ${f._thumb ? `data-action="preview-add-file" data-idx="${i}"` : ''} title="Preview image">${f._thumb ? `<img src="${E(f._thumb)}" alt=""/>` : icon(f)}</button>
          <div style="min-width:0;flex:1;">
            <div style="font-size:11.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(f._label || f.name)}</div>
            ${f._note ? `<div class="hint" style="font-size:10.5px;">📝 ${E(f._note)}</div>` : ''}
            <div class="hint" style="font-size:10px;"><span class="badge badge-gray" style="margin-right:4px;">Files</span>${E(me().fullName)} · ${(f.size / 1048576).toFixed(f.size > 1048576 ? 1 : 2)} MB</div>
          </div>
          <span class="row file-acts" style="gap:3px;flex-shrink:0;">
            <button type="button" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;" data-action="add-file-edit" data-idx="${i}" title="Edit name / note">✏️</button>
            <button type="button" class="btn btn-ghost" style="padding:3px 7px;font-size:11px;color:#F87171;" data-action="remove-add-file" data-idx="${i}" title="Delete">🗑</button>
          </span>
        </div>`).join('')}
      ${links.map((l, i) => `<div class="add-file-chip"><span style="font-size:16px;">🔗</span>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(l.label)} <span class="hint">· ${E(l.url.replace(/^https?:\/\//, ''))}</span></span>
          <button type="button" class="btn-icon" style="width:24px;height:24px;" data-action="add-link-open" data-idx="${i}" title="Edit">✏️</button>
          <button type="button" class="btn-icon" style="width:24px;height:24px;color:#F87171;" data-action="add-link-del" data-idx="${i}" title="Remove">✕</button></div>`).join('')}
      ${list.length + links.length ? '' : '<div class="hint">Photo, PDF, Excel, Word… pick many at once. Saved to Drive › Task Attachments as <b>TaskID_date_time</b>.</div>'}
    </div>`;
  }
  // live clock in the strip while the Add Task screen is open
  // created time follows the clock until someone edits it; due date/time follow the created time until edited
  setInterval(() => {
    const el = document.getElementById('add-created-at'); if (!el || el.dataset.touched || document.activeElement === el) return;
    const n = Date.now(); const v = istYmd(n) + 'T' + istHm(n); if (el.value !== v) { el.value = v; followCreated(el.form); }
  }, 15000);
  function followCreated(form) {
    if (!form) return; const v = form.querySelector('[name="_CREATED_AT"]').value; if (!v) return;
    const d = form.querySelector('[name="TIMELINE"]'), t = form.querySelector('[name="DUE_TIME"]');
    if (d && !d.dataset.touched) d.value = v.slice(0, 10);
    if (t && !t.dataset.touched) t.value = v.slice(11, 16);
  }
  document.addEventListener('input', e => {
    const el = e.target; if (!el.form || el.form.id !== 'add-task-page-form') return;
    if (el.name === '_CREATED_AT') { el.dataset.touched = '1'; followCreated(el.form); }
    else if (el.name === 'TIMELINE' || el.name === 'DUE_TIME') el.dataset.touched = '1';
  }, true);

  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id !== 'add-task-files' || !el.files) return;
    const maxMB = Number(S().maxFileMB || 25);
    [...el.files].forEach(f => {
      if (f.size > maxMB * 1048576) { showToast(`${f.name}: larger than ${maxMB} MB`, 'error'); return; }
      if (state.addFiles.length >= 20) { showToast('Up to 20 files at once.', 'error'); return; }
      if (/^image\//.test(f.type)) { try { f._thumb = URL.createObjectURL(f); } catch (er) {} }
      state.addFiles.push(f);
    });
    el.value = ''; render();
  }, true);

  // PRE-SAVE DRIVE UPLOAD GATE: Do NOT save the task until 100% of attached files finish uploading to Google Drive!
  let _preUploadRunning = false;
  function runPreSaveDriveUploads(form) {
    if (_preUploadRunning) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Internet offline! Sabhi images Drive me upload hone ke baad hi task save hoga.', 'error');
      return;
    }
    _preUploadRunning = true;
    const files = state.addFiles.slice();
    const statuses = files.map(f => f._uploadedDriveRes ? { state: 'done', msg: 'Uploaded ✓' } : { state: 'wait', msg: 'Waiting…' });
    const renderProg = (finished, failedCount) => {
      const doneCount = statuses.filter(s => s.state === 'done').length;
      const pct = files.length ? Math.round((doneCount / files.length) * 100) : 100;
      const rows = files.map((f, idx) => {
        const st = statuses[idx];
        const icon = st.state === 'done' ? '✅' : st.state === 'up' ? '⏳' : st.state === 'err' ? '❌' : '🕒';
        const col = st.state === 'done' ? '#10B981' : st.state === 'err' ? '#EF4444' : 'var(--text-muted)';
        return `<div class="row-between" style="gap:8px;font-size:11.5px;padding:4px 0;border-bottom:1px solid var(--border-subtle);">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1;">${icon} ${E(f._label || f.name)}</span>
          <span style="flex-shrink:0;font-size:10.5px;color:${col};font-weight:700;">${E(st.msg)}</span>
        </div>`;
      }).join('');
      const modalBody = `<div class="stack-sm">
        <div class="row-between"><b style="font-size:12.5px;">${finished && failedCount ? '⚠ Kuch files upload nahi hui' : '☁ Google Drive me upload ho raha hai…'}</b><span class="badge ${failedCount ? 'badge-red' : 'badge-blue'}">${doneCount} / ${files.length} (${pct}%)</span></div>
        <div class="progress-track" style="height:8px;"><div class="progress-fill" style="width:${pct}%;background:${failedCount ? '#EF4444' : '#10B981'};transition:width .25s;"></div></div>
        <div class="hint" style="font-size:11px;">Jab tak sabhi files Drive me upload nahi hoti, task save nahi hoga. Please wait…</div>
        <div style="max-height:220px;overflow-y:auto;">${rows}</div>
        ${finished && failedCount ? `<div class="grid-2" style="gap:8px;margin-top:4px;">
          <button type="button" class="btn btn-ghost" data-action="preup-cancel">Cancel (Form par rukein)</button>
          <button type="button" class="btn btn-primary" data-action="preup-retry" style="background:#10B981;">🔄 Retry Failed (${failedCount})</button>
        </div>` : ''}
      </div>`;
      openModal('☁ Uploading Files (' + doneCount + '/' + files.length + ')', modalBody);
      // Hide modal X close button while uploading so user cannot accidentally close mid-upload
      const xBtn = document.querySelector('#modal-root [data-action="close-modal"]');
      if (xBtn) xBtn.style.display = (finished && failedCount) ? '' : 'none';
    };

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    let idx = 0;
    const step = () => {
      while (idx < files.length && files[idx]._uploadedDriveRes) { statuses[idx] = { state: 'done', msg: 'Uploaded ✓' }; idx++; }
      if (idx >= files.length) {
        _preUploadRunning = false;
        const failedCount = statuses.filter(s => s.state === 'err').length;
        if (failedCount > 0) {
          renderProg(true, failedCount);
          return;
        }
        // ALL 100% UPLOADED -> Now save task cleanly!
        form._preUploadedFiles = files.map(f => Object.assign({}, f._uploadedDriveRes, { _label: f._label || '', _note: f._note || '' }));
        if (typeof closeModal === 'function') closeModal();
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        return;
      }
      const cur = idx++;
      const f = files[cur];
      statuses[cur] = { state: 'up', msg: 'Uploading…' };
      renderProg(false, 0);
      const hintName = (f._label || ('TASK_' + stamp + '_' + (cur + 1)));
      window.uploadFileDirectToDrive(f, 'Task Attachments', hintName, '')
        .then(res => {
          f._uploadedDriveRes = res;
          statuses[cur] = { state: 'done', msg: 'Uploaded ✓' };
          renderProg(false, 0);
          step();
        })
        .catch(err => {
          statuses[cur] = { state: 'err', msg: String(err && err.message || 'Failed').slice(0, 26) };
          renderProg(false, 0);
          step();
        });
    };
    window._retryPreSaveUploads = () => runPreSaveDriveUploads(form);
    renderProg(false, 0);
    step();
  }

  window.addEventListener('submit', e => {
    const form = e.target;
    if (!form || form.id !== 'add-task-page-form') return;
    // Check required multi-assign first so we don't upload if form is invalid
    const reqMa = form.querySelector && form.querySelector('[data-multi-assign][data-req]');
    if (reqMa && !String(reqMa.value || '').trim()) return;
    if (form.checkValidity && !form.checkValidity()) return;

    const hasFiles = state.addFiles && state.addFiles.length > 0;
    const driveOn = !!(window.isDriveConfigured && window.isDriveConfigured());
    if (hasFiles && driveOn && !form._preUploadedFiles) {
      e.preventDefault();
      e.stopImmediatePropagation();
      runPreSaveDriveUploads(form);
      return;
    }

    const preUploaded = form._preUploadedFiles || null;
    delete form._preUploadedFiles;
    const files = preUploaded ? [] : (state.addFiles || []).slice();
    const links = (state.addLinks || []).slice();
    if (!preUploaded && !files.length && !links.length) return;
    const before = new Set(appData.tasks.map(x => x.TASK_ID));
    const who = me().fullName;
    setTimeout(() => {
      const t = appData.tasks.filter(x => !before.has(x.TASK_ID)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
      if (!t) return;
      state.addFiles = []; state.addLinks = [];
      links.forEach(l => appData.attachments.unshift({ id: 'AT-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), taskId: t.TASK_ID, taskCode: t.TASK_, group: t.GROUP, owner: who, type: 'Link', title: l.label, label: l.label, url: l.url, addedAt: Date.now(), meta: 'Link' }));
      if (preUploaded && preUploaded.length) {
        preUploaded.forEach((r, i) => {
          const att = {
            id: 'AT-' + Date.now().toString(36) + '-' + i + Math.random().toString(36).slice(2, 5),
            taskId: t.TASK_ID, taskCode: t.TASK_, group: t.GROUP, owner: who,
            type: 'Files', title: r.name, label: r._label || r.name, note: r._note || '',
            originalName: r.originalName || r.name, mime: r.mime || '',
            driveFileId: r.id, url: r.url, viewUrl: r.viewUrl || '',
            pendingUpload: false, uploadError: '',
            addedAt: Date.now(), meta: 'Files • Uploaded to Drive • ' + fmtISTShort(Date.now())
          };
          appData.attachments.unshift(att);
          if (!String(t.ATT_GOOGLE_LINK || '').trim() && r.url) t.ATT_GOOGLE_LINK = r.url;
        });
        addLog('ADDED', `Uploaded ${preUploaded.length} file(s) to Drive for ${t.TASK_}`);
        saveData();
        if (window.isSyncConfigured && window.isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow(), 300);
        return;
      }
      if (links.length) saveData();
      if (files.length) {
        files.reduce((p, f) => p.then(out => window.attachFileToTask(t, f, 'Files').then(a => { if (f._label) a.label = f._label; if (f._note) a.note = f._note; out.push(a); return out; }).catch(err => { showToast(f.name + ': ' + err.message, 'error'); return out; })), Promise.resolve([]))
          .then(list => { const n = list.filter(Boolean).length; if (n) { addLog('ADDED', `Uploaded ${n} file(s) to ${t.TASK_}`); } render(); });
      }
    }, 30);
  }, true);

  // Google Drive Link field: list every Drive file of the task under it
  function decorateDriveField() {
    if (state.screen !== 'details') return;
    const inp = document.querySelector('#task-details-form [name="ATT_GOOGLE_LINK"]'); if (!inp) return;
    const files = appData.attachments.filter(a => a.taskId === state.selectedTaskId && (a.driveFileId || a.pendingUpload));
    if (!files.length || inp.parentNode.querySelector('.drive-files')) return;
    const box = document.createElement('div'); box.className = 'drive-files';
    box.innerHTML = files.map(a => {
      const link = window.attachmentLink(a);
      return a.pendingUpload ? `<span class="hint">⏳ ${E(a.title)} · uploading…</span>`
        : `<span class="row" style="gap:5px;min-width:0;"><button type="button" class="btn-icon" style="width:20px;height:20px;font-size:11px;" data-action="preview-file" data-id="${E(a.id)}">👁</button><a href="${E(link)}" target="_blank" rel="noopener" title="${E(link)}">🔗 ${E(a.title)}</a></span>`;
    }).join('');
    inp.parentNode.appendChild(box);
  }

  /* ---------------------------------------------------------------------------
     DYNAMIC MENU (Developer): who sees each page, and where (side menu / bottom bar / both / hidden)
     --------------------------------------------------------------------------- */
  const MENU_ROLES = ['User', 'HOD', 'Main Group', 'Admin', 'Developer'];
  const DEV_ONLY = ['form-entries', 'attachments', 'print', 'users', 'settings', 'app-settings'];
  const PLACES = [['side', 'Side menu'], ['bottom', 'Bottom bar'], ['both', 'Side + Bottom'], ['hidden', 'Hidden']];
  if (!SIDE_TABS.some(t => t.id === 'my-settings')) SIDE_TABS.push({ id: 'my-settings', label: 'My Settings', icon: 'settings' });
  const MASTER = SIDE_TABS.slice();
  function menuCfg() {
    const saved = S().menu || {};
    return MASTER.map((t, i) => {
      const c = saved[t.id] || {};
      return Object.assign({}, t, {
        roles: Array.isArray(c.roles) ? c.roles : DEV_ONLY.includes(t.id) ? ['Developer'] : t.id === 'theme-studio' ? ['Admin', 'Developer'] : t.id === 'my-settings' ? MENU_ROLES.filter(r => r !== 'Developer') : MENU_ROLES.slice(),
        place: c.place || 'side', order: typeof c.order === 'number' ? c.order : i
      });
    }).sort((a, b) => a.order - b.order);
  }
  function canSee(id, u) {
    u = u || me(); if (!u) return false;
    if (u.role === 'Developer') return true;
    if (id === 'theme-studio' && u.role !== 'Admin' && u.role !== 'Developer') return false; // only an Admin can change the look
    const pa = (u.pageAccess || {})[id];
    if (pa === 'allow') return true;
    if (pa === 'deny') return false;
    const c = menuCfg().find(x => x.id === id);
    return !c || c.roles.includes(u.title && MENU_ROLES.includes(u.title) ? u.title : u.role); // custom role name first
  }
  window.registerMenuItem = function (item, afterId) {
    if (MASTER.some(t => t.id === item.id)) return;
    const i = MASTER.findIndex(t => t.id === afterId);
    MASTER.splice(i >= 0 ? i + 1 : MASTER.length, 0, item);
  };
  window.ambikaPlus = { inDnd: (ms, u) => inDnd(ms, u), prefsOf: u => prefsOf(u), setPrefs: o => setPrefs(o), themes: THEMES, menuRoles: MENU_ROLES, pages: () => MASTER.slice() };
  window.canSeePage = canSee;
  function menuItems(where) {
    const u = me(); if (!u) return [];
    const isDesk = where === 'side' && document.documentElement.classList.contains('desk');
    return menuCfg().filter(c => {
      if (!canSee(c.id, u)) return false;
      if (u.role === 'Developer' && c.id === 'app-settings' && c.place === 'hidden') return where === 'side';
      if (isDesk) return c.place !== 'hidden';
      return c.place === where || c.place === 'both';
    });
  }
  const _sideMenu = window.renderSideMenuContent;
  window.renderSideMenuContent = function () {
    if (!me()) return _sideMenu();
    const keep = SIDE_TABS.slice();
    SIDE_TABS.splice(0, SIDE_TABS.length, ...menuItems('side'));
    try { return _sideMenu(); } finally { SIDE_TABS.splice(0, SIDE_TABS.length, ...keep); }
  };
  function bottomBarHtml() {
    const items = menuItems('bottom').slice(0, 5);
    if (!items.length) return '';
    return `<nav class="bottom-bar">${items.map(c => `<button data-action="go-screen" data-screen="${E(c.id)}" class="${state.screen === c.id ? 'on' : ''}">${ICONS[c.icon] || ''}<span>${E(c.label.replace(/ ·.*$/, ''))}</span></button>`).join('')}</nav>`;
  }
  function decorateChrome() {
    if (!loggedIn()) return;
    const sc = document.querySelector('.screen-scroll');
    if (sc && !sc.parentNode.querySelector(':scope > .bottom-bar')) { const html = bottomBarHtml(); if (html) sc.insertAdjacentHTML('afterend', html); }
    document.querySelectorAll('.dc .kv').forEach(k => { const v = k.querySelector('.v'); if (v && /^[—-]?$/.test(v.textContent.trim())) k.classList.add('empty'); });
    const badge = document.querySelector('.app-header-right [data-screen="users"]');
    if (badge && !canSee('users')) badge.dataset.screen = 'my-settings';
  }
  const _activeScreen = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'my-settings' && loggedIn()) return `<div class="stack">${window.renderSettingsExtra('my')}</div>`;
    if (loggedIn() && MASTER.some(t => t.id === state.screen) && !canSee(state.screen)) {
      return `<div class="card" style="text-align:center;padding:26px 16px;"><div style="font-size:26px;">🔒</div><div style="font-weight:800;margin-top:6px;">Locked</div><div class="hint" style="margin-top:4px;">This page is only for Developer. Developer can give access in Settings › 🧭 Menu.</div></div>`;
    }
    return _activeScreen();
  };
  window.registerMenuItem({ id: 'approvals', label: 'Approvals', icon: 'shield', roles: ['User', 'HOD', 'Main Group', 'Admin', 'Developer'], place: 'side' }, 'tasks');
  function renderApprovalsScreen() {
    const u = me(); if (!u) return '';
    const tab = state.apprTab || 'pending';
    const allAppr = appData.tasks.filter(t => t.APPROVAL_REQ === 'YES' || t.APPROVAL_STATUS);
    const forMe = allAppr.filter(t => (t.APPROVAL_STATUS || 'Pending Approval') === 'Pending Approval' && (t.APPROVER === u.fullName || isFullAccess(u)));
    const mine = allAppr.filter(t => t.CREATE_BY === u.fullName);
    const hist = allAppr.filter(t => t.APPROVAL_STATUS === 'Approved' || t.APPROVAL_STATUS === 'Rejected');
    const list = tab === 'mine' ? mine : tab === 'history' ? hist : forMe;
    return `<div class="stack">
      <div class="card row-between">
        <div><b style="font-size:15px;">✅ Approvals Center</b><div class="hint">${forMe.length} pending for your action · ${mine.length} requested by you</div></div>
        ${forMe.length ? `<span class="badge badge-amber anim-pending">${forMe.length} Pending</span>` : '<span class="badge badge-emerald">All clear</span>'}
      </div>
      <div class="tm-tabs">
        <button type="button" data-action="appr-tab" data-val="pending" class="${tab === 'pending' ? 'on' : ''}">⏳ Pending (${forMe.length})</button>
        <button type="button" data-action="appr-tab" data-val="mine" class="${tab === 'mine' ? 'on' : ''}">📤 My Requests (${mine.length})</button>
        <button type="button" data-action="appr-tab" data-val="history" class="${tab === 'history' ? 'on' : ''}">📋 History (${hist.length})</button>
      </div>
      ${list.map(t => {
        const st = t.APPROVAL_STATUS || 'Pending Approval';
        const canAct = st === 'Pending Approval' && (t.APPROVER === u.fullName || isFullAccess(u));
        const atts = appData.attachments.filter(a => a.taskId === t.TASK_ID).length;
        const badgeCls = st === 'Approved' ? 'badge-emerald' : st === 'Rejected' ? 'badge-red' : 'badge-amber anim-pending';
        return `<div class="card stack-sm anim-card" style="padding:11px 12px;border-left:3px solid ${st === 'Approved' ? '#10B981' : st === 'Rejected' ? '#EF4444' : '#F59E0B'};">
          <div class="row-between" style="gap:6px;">
            <span class="row" style="gap:5px;"><span class="badge badge-blue">${E(t.TASK_)}</span><span class="badge ${badgeCls}">${E(st)}</span></span>
            <button type="button" class="btn btn-ghost" data-action="open-task" data-id="${E(t.TASK_ID)}" style="padding:3px 8px;font-size:11px;">👁 Full Details ›</button>
          </div>
          <div style="font-size:13.5px;font-weight:800;">${E(t.TASK || 'Untitled Task')}</div>
          <div class="tm-kv" style="font-size:11.5px;">
            <span>Created by</span><b>${E(t.CREATE_BY || '-')}</b>
            <span>Assign to</span><b>${E(t.ASSIGN_TO || '-')}</b>
            <span>Group / Type</span><b>${E(t.GROUP || '-')} · ${E(t.SEGMENT || '')} ${E(t.TYPE || '')}</b>
            <span>Due (IST)</span><b>${t.TIMELINE ? E(fmtISTShort(taskDueMs(t))) : '—'}</b>
            <span>Approver</span><b>${E(t.APPROVER || '-')}</b>
            <span>Files</span><b>📎 ${atts} file(s)</b>
          </div>
          ${t.NOTE ? `<div class="card" style="padding:7px 9px;font-size:11.5px;background:var(--bg-input);">📝 ${E(t.NOTE)}</div>` : ''}
          ${t.APPROVED_BY ? `<div class="hint" style="font-size:11px;">${st === 'Approved' ? '✅' : '❌'} ${E(st)} by <b>${E(t.APPROVED_BY)}</b> · ${E(fmtISTShort(t.APPROVED_AT))}${t.APPROVAL_REMARK ? ' · “' + E(t.APPROVAL_REMARK) + '”' : ''}</div>` : ''}
          ${canAct ? `<div class="stack-sm" style="margin-top:4px;padding-top:6px;border-top:1px solid var(--border-subtle);">
            <input id="appr-rem-${E(t.TASK_ID)}" class="input" placeholder="Approval remark (optional)…" maxlength="200" style="padding:6px 8px;font-size:12px;"/>
            <div class="grid-2" style="gap:6px;">
              <button type="button" class="btn btn-primary" data-action="appr-decide" data-id="${E(t.TASK_ID)}" data-val="Approved" style="background:#10B981;">✅ Approve &amp; Pass</button>
              <button type="button" class="btn btn-danger" data-action="appr-decide" data-id="${E(t.TASK_ID)}" data-val="Rejected">❌ Reject</button>
            </div>
          </div>` : ''}
        </div>`;
      }).join('') || `<div class="card hint" style="text-align:center;padding:24px;">No ${tab === 'pending' ? 'pending approvals' : tab === 'mine' ? 'approval requests' : 'approval history'} yet.</div>`}
    </div>`;
  }
  const _activeScreenAppr = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'approvals' && loggedIn()) return renderApprovalsScreen();
    return _activeScreenAppr();
  };
  const _screenTitle = window.getScreenTitle;
  window.registerMenuItem({ id: 'app-update', label: 'App Update', icon: 'download', roles: ['User', 'HOD', 'Main Group', 'Admin', 'Developer'], place: 'side' }, 'approvals');
  function renderAppUpdateScreen() {
    const up = S().appUpdate || {};
    const avail = getAvailableUpdate();
    const isDevRole = me() && me().role === 'Developer';
    const url = avail && avail.url ? safeUrl(avail.url) : '';
    return `<div class="stack">
      <div class="card stack-sm">
        <div class="row-between">
          <div><b style="font-size:15px;">🚀 App Update Center</b><div class="hint">Version status &amp; update (${updatePlatform() === 'windows' ? 'Windows EXE — auto install' : updatePlatform() === 'android' ? 'Android APK' : 'Web — always latest'})</div></div>
          <div class="row" style="gap:5px;">${isDevRole ? versionsFolderBtn(up) : ''}<button type="button" class="btn btn-ghost" data-action="check-app-update" style="padding:5px 10px;font-size:11.5px;">🔄 Check Now</button></div>
        </div>
        <div class="grid-2" style="gap:8px;margin-top:4px;">
          <div class="card" style="padding:10px;text-align:center;background:var(--bg-input);">
            <div class="hint" style="font-size:10.5px;">INSTALLED VERSION</div>
            <div style="font-size:18px;font-weight:800;margin-top:3px;color:var(--accent);">v${E(window.APP_VERSION)}</div>
            <div class="hint" style="font-size:10px;margin-top:2px;">Currently using</div>
          </div>
          <div class="card ${avail ? 'notif-done' : ''}" style="padding:10px;text-align:center;background:var(--bg-input);">
            <div class="hint" style="font-size:10.5px;">NEW VERSION AVAILABLE</div>
            <div style="font-size:18px;font-weight:800;margin-top:3px;color:${avail ? '#10B981' : 'var(--text-muted)'};">${avail ? 'v' + E(avail.version) : (up.version ? 'v' + E(up.version) : 'v' + E(window.APP_VERSION))}</div>
            <div class="hint" style="font-size:10px;margin-top:2px;">${avail ? '🚀 Ready to install' : '✓ Up to date'}</div>
          </div>
        </div>
        ${avail ? `
          <div class="card stack-sm" style="background:rgba(16,185,129,0.08);border-color:rgba(16,185,129,0.35);padding:10px 12px;">
            <div class="row-between"><b style="color:#10B981;">✨ Update v${E(avail.version)} Available</b>${avail.force ? '<span class="badge badge-red">Mandatory</span>' : '<span class="badge badge-emerald">New</span>'}</div>
            ${avail.notes ? `<div style="font-size:12px;white-space:pre-line;">${E(avail.notes)}</div>` : ''}
            ${avail.publishedAt ? `<div class="hint" style="font-size:10.5px;">Published ${E(fmtISTShort(avail.publishedAt))}${avail.publishedBy ? ' by ' + E(avail.publishedBy) : ''}</div>` : ''}
            ${updateActionHtml(avail)}
          </div>` : `<div class="hint" style="text-align:center;padding:4px 0;">You are using the latest version of TASKOO (v${E(window.APP_VERSION)}).</div>`}
        <div class="hint" data-sync-times style="font-size:10.5px;text-align:center;padding-top:4px;border-top:1px solid var(--border-subtle);">${window.syncTimesHtml ? window.syncTimesHtml() : ''}</div>
      </div>
      ${isDevRole ? `<div class="card stack-sm">
        <b>🛠 Developer: Publish New Update</b>
        <div class="hint">Publish karne par sabhi active users ko automatic notification aur update banner mil jayega.</div>
        <form id="publish-update-form" class="stack-sm" style="margin-top:4px;">
          ${publishFieldsHtml(up)}
          <div><label class="label">What's New / Release Notes</label><textarea name="notes" rows="2" class="textarea" placeholder="New features & bug fixes…" maxlength="500">${E(up.notes || '')}</textarea></div>
        <div class="card stack-sm" style="padding:8px 10px;background:var(--bg-input);">
          <label class="row" style="gap:7px;font-size:12px;font-weight:700;cursor:pointer;">
            <input type="checkbox" name="sendNotif" checked onchange="const b=this.closest('form').querySelector('.upd-notif-targets');if(b)b.style.display=this.checked?'':'none';"/>
            <span>🔔 Users ko update notification bhejna hai?</span>
          </label>
          <div class="upd-notif-targets stack-sm" style="margin-top:4px;">
            <div class="hint" style="font-size:10.5px;">Select users to notify (leave empty = All active users):</div>
            <div class="nf-chips">${appData.users.filter(x => !x.disabled && x.id !== me().id).map(x => `<label class="nf-chip"><input type="checkbox" name="notifyUsers" value="${E(x.fullName)}"/>${E(x.fullName)}</label>`).join('') || '<span class="hint">No other active users.</span>'}</div>
          </div>
        </div>
          <button type="submit" class="btn btn-primary">🚀 Publish Update</button>
        </form>
      </div>` : ''}
    </div>`;
  }

  /* === v8.9.8: ALARM AI MONITOR & SETTINGS === */
  function monStats() {
    local.monStats = local.monStats || { fired: 0, missed: 0, logs: [] };
    if (!Array.isArray(local.monStats.logs)) local.monStats.logs = [];
    return local.monStats;
  }
  function monLog(ev, taskCode, detail) {
    const ms = monStats();
    const tStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
    ms.logs.unshift({ time: tStr, event: ev, id: taskCode || '', detail: detail || '' });
    if (ms.logs.length > 60) ms.logs.length = 60;
    if (ev === 'FIRED' || ev === 'AUTO RECALL') ms.fired = Number(ms.fired || 0) + 1;
    if (ev === 'MISSED') ms.missed = Number(ms.missed || 0) + 1;
    window.saveLocal();
  }
  window.monStats = monStats;
  window.monLog = monLog;

  window.registerMenuItem({ id: 'monitor', label: 'Monitor', icon: 'chart', roles: ['User', 'HOD', 'Main Group', 'Admin', 'Developer'], place: 'side' }, 'tasks');

  function renderMonitorScreen() {
    const running = S().bgSync !== false && S().autoSync !== false;
    const sec = Math.max(10, Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60)));
    const recallM = Math.max(1, Number(S().recallMin || 2));
    const lastMs = (window.localState && window.localState.lastSync) || 0;
    const nextMs = lastMs ? lastMs + sec * 1000 : 0;
    const leftSec = nextMs ? Math.max(0, Math.ceil((nextMs - Date.now()) / 1000)) : null;
    const ms = monStats();
    const np = notifPerm();
    const canFsi = NATIVE ? (bridge('canFullScreen') !== false) : true;
    const ringingCnt = Object.keys(_ringing || {}).length;
    const fmtT = t => t ? fmtISTShort(t) : 'Never';
    return `<div class="stack">
      <div class="card stack-sm">
        <div class="row-between">
          <div><b style="font-size:15px;">📡 Live Monitor</b><div class="hint">Sync every ${sec < 60 ? sec + 's' : Math.round(sec / 60) + 'm'} · ${recallM}m auto-recall on PENDING</div></div>
          <span class="badge ${running ? 'badge-emerald' : 'badge-red'}">${running ? '● RUNNING' : '● STOPPED'}</span>
        </div>
        ${window.electronAPI ? `<div class="card row-between" style="padding:8px 11px;border-color:rgba(16,185,129,.45);background:rgba(16,185,129,.09);gap:8px;flex-wrap:wrap;">
          <div><b style="font-size:12px;color:#10B981;">🖥️ Windows System Tray Background Active</b><div class="hint" style="font-size:11px;">Close (✕) karne par app System Tray me background me chalta rahega — Monitor &amp; Alarms 24×7 active.</div></div>
          <button type="button" class="btn btn-ghost" data-action="minimize-to-tray" style="font-size:11px;padding:5px 10px;border-color:rgba(16,185,129,.45);color:#10B981;">↓ Minimize to Tray</button>
        </div>` : ''}
        ${np === 'granted' ? '' : np === 'audio-only' ? `<div class="card row-between" style="padding:7px 10px;border-color:rgba(16,185,129,.45);background:rgba(16,185,129,.08);"><span style="font-size:11.5px;color:#10B981;font-weight:700;">🔊 Desktop Alarm Sound &amp; Full-Screen Popup Active ✓</span><span class="hint" style="font-size:10px;">${location.protocol === 'file:' ? 'file:// mode' : 'Browser'}</span></div>` : `<div class="card row-between" style="padding:8px 10px;border-color:rgba(245,158,11,.5);background:rgba(245,158,11,.08);"><span style="font-size:11.5px;">⚠ Click <b>Allow</b> to enable Desktop Alarm Sound &amp; Notifications.</span><button type="button" class="btn btn-primary" data-action="notif-allow" style="padding:4px 9px;font-size:11px;">Allow</button></div>`}
        ${!canFsi ? `<div class="card row-between" style="padding:8px 10px;border-color:rgba(245,158,11,.5);background:rgba(245,158,11,.08);"><span style="font-size:11.5px;">⚠ Full-screen alarm permission is off.</span><button type="button" class="btn btn-primary" data-action="fullscreen-settings" style="padding:4px 9px;font-size:11px;">Allow</button></div>` : ''}
        <div class="grid-2" style="gap:8px;">
          <div class="card" style="padding:9px;background:var(--bg-input);"><div class="hint" style="font-size:10px;">NEXT CHECK</div><div id="mon-next-check" style="font-size:16px;font-weight:800;margin-top:2px;">${running ? (leftSec !== null ? leftSec + ' sec' : 'Ready') : 'Stopped'}</div></div>
          <div class="card" style="padding:9px;background:var(--bg-input);"><div class="hint" style="font-size:10px;">LAST SYNC</div><div style="font-size:13px;font-weight:700;margin-top:4px;">${E(fmtT(lastMs))}</div></div>
        </div>
        <div class="grid-3" style="gap:6px;text-align:center;">
          <div class="card" style="padding:8px;background:var(--bg-input);"><div class="hint" style="font-size:10px;">FIRED</div><b style="font-size:15px;color:#10B981;">${ms.fired || 0}</b></div>
          <div class="card" style="padding:8px;background:var(--bg-input);"><div class="hint" style="font-size:10px;">MISSED</div><b style="font-size:15px;color:#EF4444;">${ms.missed || 0}</b></div>
          <div class="card" style="padding:8px;background:var(--bg-input);"><div class="hint" style="font-size:10px;">RINGING</div><b style="font-size:15px;color:#F59E0B;">${ringingCnt}</b></div>
        </div>
        <div class="grid-2" style="gap:8px;">
          <button type="button" class="btn btn-primary" data-action="mon-start" ${running ? 'disabled' : ''} style="background:#10B981;">▶ Start Monitoring</button>
          <button type="button" class="btn btn-danger" data-action="mon-stop" ${running ? '' : 'disabled'}>■ Stop</button>
        </div>
        <button type="button" class="btn btn-ghost" data-action="sync-now" style="width:100%;">⟳ Retry Sync Now</button>
      </div>
      <div class="card stack-sm">
        <div class="row-between"><b>📱 Background Monitoring</b><span class="badge ${running ? 'badge-emerald' : 'badge-gray'}">${running ? 'Active' : 'Off'}</span></div>
        <div class="hint">${running ? 'Active in background with live sync notification bar.' : 'Tap Start Monitoring to resume background checks.'}</div>
        ${NATIVE ? `<div class="grid-2" style="gap:6px;"><button type="button" class="btn btn-ghost" data-action="battery-settings" style="font-size:11px;">🔋 Battery Settings</button><button type="button" class="btn btn-ghost" data-action="exact-alarm-settings" style="font-size:11px;">⏰ Exact Alarms</button></div>` : ''}
      </div>
      <div class="card stack-sm">
        <div class="row-between"><b>📜 Recent Alert Activity</b><span class="hint">${ms.logs.length} event(s)</span></div>
        <div style="max-height:220px;overflow-y:auto;">${ms.logs.length ? ms.logs.slice(0, 25).map(l => `<div style="padding:4px 0;border-bottom:1px solid var(--border-subtle);font-size:11px;display:flex;gap:6px;"><span class="mono hint">${E(l.time)}</span><b>${E(l.event)}</b>${l.id ? `<span class="badge badge-blue" style="font-size:9.5px;padding:1px 5px;">${E(l.id)}</span>` : ''}<span class="hint" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(l.detail)}</span></div>`).join('') : '<div class="hint">No alert events yet.</div>'}</div>
        <div class="grid-2" style="gap:6px;">
          <button type="button" class="btn btn-ghost" data-action="mon-reset-stats" style="font-size:11px;">↺ Reset Counters</button>
          <button type="button" class="btn btn-ghost" data-action="mon-clear-logs" style="font-size:11px;">🗑 Clear Logs</button>
        </div>
      </div>
    </div>`;
  }
  setInterval(() => {
    const el = document.getElementById('mon-next-check');
    if (!el) return;
    const running = S().bgSync !== false && S().autoSync !== false;
    const sec = Math.max(10, Number(S().syncSeconds || (Number(S().syncMinutes || 5) * 60)));
    const lastMs = (window.localState && window.localState.lastSync) || 0;
    const left = lastMs ? Math.max(0, Math.ceil((lastMs + sec * 1000 - Date.now()) / 1000)) : null;
    el.textContent = running ? (left !== null ? left + ' sec' : 'Ready') : 'Stopped';
  }, 1000);

  function alarmRulesCardHtml() {
    const s = S();
    const u = me(); const p = prefsOf(u);
    const syncSec = Number(s.syncSeconds || (Number(s.syncMinutes || 5) * 60));
    const syncOpts = [[10,'10 sec'],[15,'15 sec'],[20,'20 sec'],[30,'30 sec'],[60,'1 min'],[120,'2 min'],[300,'5 min']].map(([v, l]) => `<option value="${v}" ${syncSec === v ? 'selected' : ''}>${l}</option>`).join('');
    return `<form id="alarm-rules-form" class="card stack-sm">
      <div class="row-between"><b>⏱ Alarm &amp; Monitor Rules</b><span class="badge badge-blue">Alarm AI</span></div>
      <div class="grid-2" style="gap:8px;">
        <div><label class="label">Sync every</label><select name="syncSec" class="select">${syncOpts}</select></div>
        <div><label class="label">Auto-recall (min)</label><input name="recallMin" type="number" min="1" max="120" class="input" value="${Number(s.recallMin || 2)}"/></div>
        <div><label class="label">Snooze (min)</label><input name="snoozeMin" type="number" min="1" max="120" class="input" value="${Number(s.snoozeMin || p.snoozeMin || 10)}"/></div>
        <div><label class="label">Silence / Mute (min)</label><input name="silenceMin" type="number" min="1" max="120" class="input" value="${Number(s.silenceMin || 5)}"/></div>
        <div><label class="label">Missed if late (min)</label><input name="lateMin" type="number" min="1" max="120" class="input" value="${Number(s.lateMin || 5)}"/></div>
        <div><label class="label">Ring duration (sec)</label><input name="ringSec" type="number" min="5" max="300" class="input" value="${Number(s.ringSec || 60)}"/></div>
      </div>
      <div><label class="label">Date format</label><select name="dateFmt" class="select"><option value="DMY" ${s.dateFmt !== 'MDY' ? 'selected' : ''}>DD/MM/YYYY (07/12/2026)</option><option value="MDY" ${s.dateFmt === 'MDY' ? 'selected' : ''}>MM/DD/YYYY (12/07/2026)</option></select></div>
      <div class="grid-2" style="gap:6px;">
        <button type="submit" class="btn btn-primary">✓ Save Rules</button>
        <button type="button" class="btn btn-ghost" data-action="test-alarm">🔔 Test Alarm</button>
      </div>
    </form>`;
  }

  const _activeScreenUpd = window.renderActiveScreen;
  window.renderActiveScreen = function () {
    if (state.screen === 'app-update' && loggedIn()) return renderAppUpdateScreen();
    if (state.screen === 'monitor' && loggedIn()) return renderMonitorScreen();
    return _activeScreenUpd();
  };
  window.getScreenTitle = function () { return state.screen === 'my-settings' ? 'My Settings' : state.screen === 'approvals' ? 'Approvals' : state.screen === 'app-update' ? 'App Update' : state.screen === 'monitor' ? 'Monitor' : _screenTitle(); };

  function menuTab() {
    if (me().role !== 'Developer') return '<div class="card hint">Only Developer can change the menu.</div>';
    const list = menuCfg();
    const placeTag = { side: 'Side', bottom: 'Bottom', both: 'Both', hidden: 'Hidden' };
    const placeColor = { side: 'var(--accent)', bottom: '#10B981', both: '#10B981', hidden: 'var(--text-muted)' };
    return `<div class="stack-sm" style="gap:10px;">
      <details class="card" style="padding:10px 12px;">
        <summary class="row-between" style="cursor:pointer;list-style:none;"><b style="font-size:13px;">🖼 Branding &amp; Theme Lock</b><span class="hint">${S().brandIcon ? 'Custom icon' : 'Default'} · ${themeLock() ? 'Locked' : 'Free'}</span></summary>
        <div class="stack-sm" style="margin-top:10px;">${brandCard()}${themeLockCard()}</div>
      </details>

      <div class="card stack-sm" style="padding:10px 12px;gap:6px;">
        <div class="row-between" style="padding-bottom:4px;">
          <div><b style="font-size:13.5px;">🧭 Menu &amp; Pages</b><div class="hint">Tap any page to set roles &amp; placement</div></div>
          <button type="button" class="btn btn-ghost" style="padding:4px 9px;font-size:11px;" data-action="menu-reset">↺ Reset</button>
        </div>
        ${list.map((c, i) => {
          const roleCnt = c.roles.length;
          return `<details style="border:1px solid var(--border-subtle);border-radius:10px;padding:7px 10px;">
            <summary class="row-between" style="cursor:pointer;list-style:none;gap:8px;">
              <div class="row" style="gap:7px;min-width:0;flex:1;">
                <span style="opacity:.75;flex:none;">${ICONS[c.icon] || ''}</span>
                <span style="font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${E(c.label)}</span>
              </div>
              <div class="row" style="gap:5px;flex:none;">
                <span style="font-size:10.5px;font-weight:700;color:${placeColor[c.place] || 'var(--text-muted)'};background:var(--bg-input);padding:2px 7px;border-radius:99px;">${placeTag[c.place] || c.place}</span>
                <span class="hint" style="font-size:10.5px;">${roleCnt}R</span>
              </div>
            </summary>
            <div class="stack-sm" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border-subtle);gap:7px;">
              <div class="row-between" style="gap:6px;flex-wrap:wrap;">
                <span style="display:inline-flex;gap:3px;background:var(--bg-input);padding:2px;border-radius:8px;">
                  ${[['both','Both'],['side','Side'],['bottom','Bottom'],['hidden','Hide']].map(([k, l]) => `<button type="button" data-action="menu-place-set" data-id="${E(c.id)}" data-val="${k}" style="border:none;background:${c.place === k ? 'var(--accent)' : 'transparent'};color:${c.place === k ? '#fff' : 'var(--text-muted)'};font-size:10.5px;font-weight:${c.place === k ? 700 : 500};padding:3px 8px;border-radius:6px;cursor:pointer;">${l}</button>`).join('')}
                </span>
                <span class="row" style="gap:4px;">
                  <button type="button" class="btn-icon" style="width:26px;height:26px;" data-action="menu-move" data-id="${E(c.id)}" data-val="-1" ${i === 0 ? 'disabled' : ''}>▲</button>
                  <button type="button" class="btn-icon" style="width:26px;height:26px;" data-action="menu-move" data-id="${E(c.id)}" data-val="1" ${i === list.length - 1 ? 'disabled' : ''}>▼</button>
                </span>
              </div>
              <div class="nf-chips" style="gap:5px;">
                ${MENU_ROLES.map(r => {
                  const on = r === 'Developer' || c.roles.includes(r);
                  return `<label class="nf-chip ${on ? 'on' : ''}" style="padding:3px 8px;font-size:11px;margin:0;"><input type="checkbox" data-menu-role="${E(c.id)}" value="${E(r)}" ${on ? 'checked' : ''} ${r === 'Developer' ? 'disabled checked' : ''}/>${E(r)}</label>`;
                }).join('')}
              </div>
            </div>
          </details>`;
        }).join('')}
        <div class="hint" style="margin-top:2px;">Bottom bar shows up to 5 pages. Locked pages stay hidden even via direct link.</div>
      </div>

      <details class="card" style="padding:10px 12px;">
        <summary class="row-between" style="cursor:pointer;list-style:none;"><b style="font-size:13px;">📋 Task Details Layout &amp; Key Dates</b><span class="hint">Customize</span></summary>
        <div class="stack-sm" style="margin-top:10px;">
          ${detailsLayoutCard()}
          <div class="stack-sm">
            <div><b style="font-size:12px;">Key Dates</b> <span class="hint">(pick up to 6)</span></div>
            <div class="nf-chips">${window.KD_ITEMS.map(([k, l]) => { const sel = Array.isArray(S().keyDates) && S().keyDates.length ? S().keyDates : window.KD_DEFAULT; const on = sel.includes(k); return `<label class="nf-chip ${on ? 'on' : ''}" style="padding:3px 8px;font-size:11px;margin:0;"><input type="checkbox" data-kd="${k}" ${on ? 'checked' : ''}/>${E(l)}</label>`; }).join('')}</div>
          </div>
        </div>
      </details>
    </div>`;
  }
  function saveMenu(list) {
    const out = {};
    list.forEach((c, i) => { out[c.id] = { roles: c.roles, place: c.place, order: i }; });
    appData.settings.menu = out; appData.settings.updatedAt = Date.now();
    addLog('SETTINGS', 'Menu & page access changed'); saveData(); render();
  }
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.taskFilter) { state.filters[el.dataset.taskFilter] = el.value; render(); return; }
    if (el.dataset.taskRng) { state.filters.rng = Object.assign({}, state.filters.rng, { [el.dataset.taskRng]: el.value }); render(); return; }
    if (el.hasAttribute('data-lv-closed')) { state.filters.closedLast = !!el.checked; render(); return; }
    if (el.dataset.taskFx) { state.filters.fx = Object.assign({}, state.filters.fx, { [el.dataset.taskFx]: el.value }); render(); return; }
    if (el.hasAttribute('data-lv-sort')) { setPrefs({ listSort: el.value }); render(); return; }
    if (el.dataset.lvField) {
      const cur = Array.isArray(prefsOf(me()).listFields) ? prefsOf(me()).listFields : ['created', 'by', 'assign', 'due', 'reminders', 'revised', 'last', 'progress', 'subtasks'];
      const list = cur.filter(k => k !== el.dataset.lvField); if (el.checked) list.push(el.dataset.lvField);
      setPrefs({ listFields: list }); render(); return;
    }
    if (el.dataset.dl && me() && me().role === 'Developer') {
      const c = dlCfg(); const g = el.dataset.dl;
      c[g] = el.checked ? (c[g] || []).filter(x => x !== el.value) : [...new Set((c[g] || []).concat(el.value))];
      saveDl(c); return;
    }
    if (el.dataset.kd && me() && me().role === 'Developer') {
      let sel = (Array.isArray(S().keyDates) && S().keyDates.length ? S().keyDates : window.KD_DEFAULT).slice();
      if (el.checked) { if (sel.length >= 6) { showToast('Maximum 6 key dates (2 rows).', 'error'); el.checked = false; return; } sel.push(el.dataset.kd); }
      else sel = sel.filter(k => k !== el.dataset.kd);
      appData.settings.keyDates = window.KD_ITEMS.map(x => x[0]).filter(k => sel.includes(k));
      addLog('SETTINGS', 'Task details key dates changed'); saveData(); render(); return;
    }
    if (me() && me().role === 'Developer' && (el.dataset.menuPlace || el.dataset.menuRole)) {
      const list = menuCfg();
      if (el.dataset.menuPlace) list.find(c => c.id === el.dataset.menuPlace).place = el.value;
      else {
        const c = list.find(x => x.id === el.dataset.menuRole);
        c.roles = el.checked ? [...new Set(c.roles.concat(el.value))] : c.roles.filter(r => r !== el.value);
      }
      saveMenu(list);
    }
  }, true);

  /* TASK DETAILS LAYOUT (Developer): sections, panel buttons (order), action buttons, fields */
  const DL_SECTIONS = [['banner', 'Edit time banner'], ['keyDates', 'Key Dates'], ['tools', 'Panel buttons'], ['actions', 'Action buttons']];
  const DL_TOOLS = [['history', '🕘 History'], ['files', '📎 Files'], ['subs', '☑ Sub-tasks'], ['rem', '🔔 Reminders'], ['dl', '⏱ Deadline'], ['chat', '💬 Chat']];
  const DL_ACTS = [['save', 'Save'], ['print', 'Print'], ['delete', 'Delete'], ['whatsapp', 'WhatsApp'], ['link', 'Link']];
  function dlCfg() {
    const c = Object.assign({ hide: [], toolsOrder: DL_TOOLS.map(x => x[0]), toolsHide: [], actHide: [], fieldHide: [] }, S().detailsLayout || {});
    DL_TOOLS.forEach(([k]) => { if (!c.toolsOrder.includes(k)) c.toolsOrder.push(k); });
    return c;
  }
  function saveDl(c) { appData.settings.detailsLayout = c; addLog('SETTINGS', 'Task details layout changed'); saveData(); render(); }
  function detailsLayoutCard() {
    const c = dlCfg();
    const chk = (group, k, l) => `<label><input type="checkbox" data-dl="${group}" value="${E(k)}" ${!(c[group] || []).includes(k) ? 'checked' : ''}/>${E(l)}</label>`;
    const fields = (getPrimaryForm().fields || []).filter(f => f.show !== false);
    return `<div class="card stack-sm">
      <div class="row-between"><div><b>🧩 Task details layout</b><div class="hint">Choose what the Task Details page shows. Ticked = shown.</div></div>
        <button class="btn btn-ghost" style="padding:5px 10px;font-size:11px;" data-action="dl-reset">↺ Default</button></div>
      <div class="label">Sections</div><div class="menu-roles">${DL_SECTIONS.map(([k, l]) => chk('hide', k, l)).join('')}</div>
      <div class="label">Panel buttons (order with ▲▼)</div>
      ${c.toolsOrder.map((k, i) => { const l = (DL_TOOLS.find(x => x[0] === k) || [k, k])[1]; return `<div class="row-between" style="font-size:12px;padding:2px 0;"><label class="row" style="gap:5px;"><input type="checkbox" data-dl="toolsHide" value="${k}" ${!c.toolsHide.includes(k) ? 'checked' : ''}/>${E(l)}</label>
        <span class="row" style="gap:3px;"><button class="btn-icon" style="width:24px;height:24px;" data-action="dl-move" data-id="${k}" data-val="-1" ${i === 0 ? 'disabled' : ''}>▲</button><button class="btn-icon" style="width:24px;height:24px;" data-action="dl-move" data-id="${k}" data-val="1" ${i === c.toolsOrder.length - 1 ? 'disabled' : ''}>▼</button></span></div>`; }).join('')}
      <div class="label">Action buttons</div><div class="menu-roles">${DL_ACTS.map(([k, l]) => chk('actHide', k, l)).join('')}</div>
      <div class="label">Form fields on Task Details</div><div class="menu-roles">${fields.map(f => chk('fieldHide', f.key, f.label)).join('')}</div>
      <div class="hint">Hidden fields keep their saved values. Add Task still shows every field set in Form &amp; Field Settings.</div>
    </div>`;
  }
  window.applyDetailsLayout = function () {
    const c = dlCfg();
    const hideEl = (el, on) => { if (el) el.style.display = on ? 'none' : ''; };
    hideEl(document.querySelector('[data-timer-mode="banner"]'), c.hide.includes('banner'));
    const bar = document.querySelector('.dc-bar');
    if (bar && c.hide.includes('banner')) { bar.style.cssText = 'height:auto;position:static;margin:0 0 -4px;display:flex;justify-content:flex-end;'; const b = bar.querySelector('.mini-btn'); if (b) b.style.position = 'static'; }
    const kdCard = document.querySelector('.kd-card');
    if (kdCard) {
      hideEl(kdCard.querySelector('.kd-grid'), c.hide.includes('keyDates'));
      const tools = kdCard.querySelector('.kd-tools');
      if (tools) {
        hideEl(tools, c.hide.includes('tools'));
        const keyOf = b => b.dataset.action === 'open-history' ? 'history' : b.dataset.action === 'open-chat' ? 'chat' : b.dataset.val;
        let n = 0;
        [...tools.children].forEach(b => { const k = keyOf(b); const off = c.toolsHide.includes(k); b.style.display = off ? 'none' : ''; b.style.order = c.toolsOrder.indexOf(k); if (!off) n++; });
        tools.style.gridTemplateColumns = `repeat(${Math.max(1, n)},minmax(0,1fr))`;
      }
      hideEl(kdCard, c.hide.includes('keyDates') && c.hide.includes('tools'));
    }
    const row = document.querySelector('.act-row');
    if (row) {
      hideEl(row, c.hide.includes('actions'));
      const map = { save: row.querySelector('[type="submit"]'), print: row.querySelector('[data-action="quick-print-task"]'), delete: row.querySelector('[data-action="delete-task"]'), whatsapp: row.querySelector('[data-act="whatsapp"]'), link: row.querySelector('[data-act="link"]') };
      let n = 0; Object.keys(map).forEach(k => { const off = c.actHide.includes(k); hideEl(map[k], off); if (map[k] && !off) n++; });
      row.style.gridTemplateColumns = `repeat(${Math.max(1, n)},minmax(0,1fr))`;
    }
    const form = document.getElementById('task-details-form');
    if (form) c.fieldHide.forEach(k => {
      form.querySelectorAll(`[name="${k}"]`).forEach(inp => { inp.removeAttribute('required'); const w = inp.closest('.grid-2 > div'); hideEl(w, true); });
    });
  };

  /* TASK DETAILS: compact + minimal look + Delivery/Read Receipts */
  const _detailsPage = window.renderPageDetails;
  window.renderPageDetails = function () {
    const curT = appData.tasks.find(x => x.TASK_ID === state.selectedTaskId);
    if (curT && state.screen === 'details') setTimeout(() => markTaskRead(curT), 50);
    const h = _detailsPage();
    const compact = prefsOf(me()).detailsCompact !== false;
    const rc = receiptCardHtml(curT);
    const ac = approvalGateHtml(curT);
    const recCard = recurringInfoHtml(curT);
    const revBanner = (curT && curT.REVIEW_STATUS === 'Pending Review' && curT.STATUS !== 'Completed' && me() && (curT.CREATE_BY === me().fullName || me().role === 'Developer'))
      ? `<div class="card row-between" style="margin:6px 0;padding:9px 12px;border-color:rgba(16,185,129,.55);background:rgba(16,185,129,.08);gap:8px;">
          <div><b style="font-size:12px;color:#10B981;">✅ 100% Progress Ready for Check</b><div class="hint">Tap Progress tab to Complete or raise a Query</div></div>
          <button type="button" class="btn btn-primary" data-action="open-panel" data-val="prog" data-id="${E(curT.TASK_ID)}" style="padding:5px 10px;font-size:11px;background:#10B981;">Check ›</button>
        </div>` : '';
    const imgStrip = taskImagesStripHtml(curT);
    return `<div class="${compact ? 'dc' : ''}"><div class="dc-bar"><button type="button" class="mini-btn" data-action="toggle-details-compact">${compact ? '☰ Normal' : '▤ Compact'}</button></div>${ac}${revBanner}${recCard}${rc}${imgStrip}${h}</div>`;
  };

  function isImageAtt(a) {
    return !!(a && (/^image\//.test(a.mime || '') || /\.(jpe?g|png|gif|webp|heic|bmp)$/i.test(a.title || a.originalName || '') || a.localPreview));
  }
  function driveIdOfAtt(a) {
    if (!a) return '';
    return a.driveFileId || (String(a.url || '').match(/\/file\/d\/([\w-]{10,})/) || String(a.url || '').match(/[?&]id=([\w-]{10,})/) || [])[1] || '';
  }
  function imgSrcOfAtt(a, sz) {
    if (a.localPreview) return a.localPreview;
    const fid = driveIdOfAtt(a);
    if (fid) return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(fid) + '&sz=w' + (sz || 1600);
    return safeUrl(a.url) || '';
  }
  function taskImagesStripHtml(t) {
    if (!t) return '';
    const imgs = (appData.attachments || []).filter(a => a.taskId === t.TASK_ID && isImageAtt(a) && (driveIdOfAtt(a) || a.localPreview || safeUrl(a.url)));
    if (!imgs.length) return '';
    return `<div class="card" style="margin:6px 0;padding:8px 10px;">
      <div class="row-between" style="margin-bottom:6px;">
        <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">🖼 Image Previews (${imgs.length})</span>
        <button type="button" class="btn btn-ghost" data-action="open-panel" data-val="files" data-id="${E(t.TASK_ID)}" style="padding:2px 8px;font-size:10.5px;">All Files ›</button>
      </div>
      <div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch;">
        ${imgs.map(a => {
          const src = imgSrcOfAtt(a, 320);
          const fid = driveIdOfAtt(a);
          const fb = fid ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(fid)}=w320` : '';
          return `<button type="button" data-action="preview-file" data-id="${E(a.id)}" style="flex:0 0 auto;width:64px;height:64px;border-radius:10px;overflow:hidden;border:1px solid var(--border);background:var(--bg-input);padding:0;cursor:pointer;position:relative;" title="${E(a.label || a.title)}">
            <img src="${E(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="if(this.dataset.fb&&!this.dataset.tried){this.dataset.tried='1';this.src=this.dataset.fb;}else{this.replaceWith(document.createTextNode('🖼'));}" data-fb="${E(fb)}"/>
          </button>`;
        }).join('')}
      </div>
    </div>`;
  }

  /** In-app file preview: instant native <img> with Prev/Next gallery for images, Drive /preview iframe for PDFs/docs. */
  function previewFile(id) {
    const at = appData.attachments.find(x => x.id === id); if (!at) return;
    const link = window.attachmentLink(at);
    const fid = driveIdOfAtt(at);
    const isImg = isImageAtt(at);
    const siblings = (appData.attachments || []).filter(a => a.taskId === at.taskId && isImageAtt(a) && (driveIdOfAtt(a) || a.localPreview || safeUrl(a.url)));
    const curIdx = siblings.findIndex(a => a.id === at.id);
    const prevId = curIdx > 0 ? siblings[curIdx - 1].id : '';
    const nextId = curIdx >= 0 && curIdx < siblings.length - 1 ? siblings[curIdx + 1].id : '';
    let body = '';
    if (isImg && (at.localPreview || fid || safeUrl(at.url))) {
      const src = imgSrcOfAtt(at, 1600);
      const fb = fid ? 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(fid) + '=w1600' : '';
      body = `<div style="background:#0b1020;border-radius:10px;padding:6px;text-align:center;">
        <img class="file-preview-img" src="${E(src)}" alt="${E(at.title)}" referrerpolicy="no-referrer" style="max-height:66vh;object-fit:contain;" data-fb="${E(fb)}" onerror="if(this.dataset.fb&&!this.dataset.tried){this.dataset.tried='1';this.src=this.dataset.fb;}"/>
      </div>`;
    } else if (link && /\/preview$/.test(link)) {
      body = `<iframe class="file-preview" src="${E(link)}" allow="autoplay" referrerpolicy="no-referrer"></iframe>`;
    } else {
      body = link ? `<div class="hint">This is a web link, not a Drive file.</div>` : '<div class="hint">No preview yet.</div>';
    }
    const navBar = siblings.length > 1 ? `<div class="row-between" style="gap:8px;margin-top:2px;">
      <button type="button" class="btn btn-ghost" ${prevId ? `data-action="preview-file" data-id="${E(prevId)}"` : 'disabled'} style="padding:5px 12px;font-size:12px;">‹ Prev</button>
      <span class="hint" style="font-size:11.5px;font-weight:700;">🖼 ${curIdx + 1} / ${siblings.length}</span>
      <button type="button" class="btn btn-ghost" ${nextId ? `data-action="preview-file" data-id="${E(nextId)}"` : 'disabled'} style="padding:5px 12px;font-size:12px;">Next ›</button>
    </div>` : '';
    openModal('👁 ' + (at.label || at.title), `
      <div class="stack-sm">
        ${body}${navBar}
        <div class="hint">${E(at.type)} · ${E(at.taskCode || '')} · ${E(at.owner || '')} · ${E(fmtIST(at.addedAt))} IST${at.pendingUpload ? ' · <b>Uploading to Drive…</b>' : ''}</div>
        ${link ? `<div class="row" style="gap:6px;flex-wrap:wrap;">
          <input class="input mono" style="flex:1;min-width:200px;font-size:11px;" readonly value="${E(link)}" onclick="this.select()"/>
          <button type="button" class="btn btn-ghost" data-action="copy-file-link" data-id="${E(at.id)}">🔗 Copy link</button>
          <a class="btn btn-primary" style="text-decoration:none;" href="${E(link)}" target="_blank" rel="noopener">Open ${ICONS.external}</a></div>` : ''}
      </div>`);
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]'); if (!el) return;
    const a = el.dataset.action, id = el.dataset.id, val = el.dataset.val;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    switch (a) {
      case 'set-theme': stop(); if (window.taskooUi && window.taskooUi.theme()) { showToast('🔒 The look is set by the Admin in Theme Studio', 'info'); return; } if (themeLock()) { if (me().role === 'Developer') saveThemeLock({ theme: val }); else showToast('🔒 Theme is fixed by the Developer', 'info'); return; } { const th = THEMES.find(t => t.id === val); setPrefs(th && !th.light ? { theme: val, lastDark: val } : { theme: val }); render(); } return;
      case 'toggle-theme': stop(); if (window.taskooUi && window.taskooUi.theme()) { showToast('🔒 The look is set by the Admin in Theme Studio', 'info'); return; } if (themeLock() && loggedIn()) { if (me().role === 'Developer') { const cur = THEMES.find(t => t.id === state.theme) || THEMES[0]; saveThemeLock({ theme: cur.light ? (prefsOf(me()).lastDark || 'dark') : 'light' }); } else showToast('🔒 Theme is fixed by the Developer', 'info'); return; } { const p = prefsOf(me()); const cur = THEMES.find(t => t.id === state.theme) || THEMES[0]; if (loggedIn()) setPrefs(cur.light ? { theme: p.lastDark || 'dark' } : { theme: 'light', lastDark: cur.id }); else { try { localStorage.setItem('ambika_theme', cur.light ? 'dark' : 'light'); } catch (er) {} applyPrefs(); } render(); } return;
      case 'set-font': stop(); setPrefs({ fontScale: Number(val) }); render(); return;
      case 'tk-alarm-open': {
        stop();
        const tid = el.dataset.id;
        stopTaskRinging(tid);
        closeAlarmOverlay();
        const t = appData.tasks.find(x => x.TASK_ID === tid);
        if (t) { monLog('OPENED', t.TASK_, t.TASK || ''); state.selectedTaskId = t.TASK_ID; state.screen = 'details'; markTaskRead(t); render(); }
        return;
      }
      case 'tk-alarm-snooze': {
        stop();
        const key = el.dataset.id;
        const mins = Math.max(1, Number(el.dataset.val) || 10);
        const entry = _ringing[key];
        if (entry) {
          entry.snoozedUntil = Date.now() + mins * 60000;
          monLog('SNOOZED', '', entry.title + ' (' + mins + 'm)');
          try { if (NATIVE && window.AndroidBridge && AndroidBridge.cancelNotification) AndroidBridge.cancelNotification(entry.notifId); } catch (e) {}
        }
        closeAlarmOverlay();
        showToast(`Alarm snoozed ${mins} min · rings again while Pending ⏰`, 'info');
        return;
      }
      case 'tk-alarm-mute': {
        stop();
        const key = el.dataset.id;
        const mins = Math.max(1, Number(el.dataset.val || S().silenceMin || 5));
        const entry = _ringing[key];
        if (entry) {
          entry.snoozedUntil = Date.now() + mins * 60000;
          monLog('SILENCED', '', entry.title + ' (' + mins + 'm)');
          try { if (NATIVE && window.AndroidBridge && AndroidBridge.cancelNotification) AndroidBridge.cancelNotification(entry.notifId); } catch (e) {}
        }
        closeAlarmOverlay();
        showToast(`Silenced ${mins} min · auto-recall while unread 🔕`, 'info');
        return;
      }
      case 'mon-start': stop(); S().bgSync = true; S().autoSync = true; saveData(); pushInboxConfig(); if (window.syncNow) window.syncNow({ quiet: true }); showToast('Monitoring started ✓', 'success'); render(); return;
      case 'mon-stop': stop(); S().bgSync = false; saveData(); pushInboxConfig(); showToast('Monitoring stopped', 'info'); render(); return;
      case 'mon-reset-stats': stop(); { const ms = monStats(); ms.fired = 0; ms.missed = 0; window.saveLocal(); showToast('Counters reset ✓', 'info'); render(); } return;
      case 'mon-clear-logs': stop(); { const ms = monStats(); ms.logs = []; window.saveLocal(); showToast('Monitor logs cleared', 'info'); render(); } return;
      case 'preup-retry': stop(); if (typeof window._retryPreSaveUploads === 'function') window._retryPreSaveUploads(); return;
      case 'preup-cancel': stop(); _preUploadRunning = false; if (typeof closeModal === 'function') closeModal(); return;
      case 'check-app-update': stop(); openUpdateModal(null, true); return;
      case 'open-app-update': stop(); openUpdateModal(null, false); return;
      case 'appr-tab': stop(); state.apprTab = el.dataset.val; render(); return;
      case 'appr-decide': {
        stop();
        const t = appData.tasks.find(x => x.TASK_ID === el.dataset.id);
        const decision = el.dataset.val;
        const u = me();
        if (!t || !u || (u.fullName !== t.APPROVER && !isFullAccess(u))) return showToast('Only the Approver or Admin can approve.', 'error');
        const remark = ((document.getElementById('appr-rem-' + t.TASK_ID) || document.getElementById('appr-remark') || {}).value || '').trim();
        t.APPROVAL_STATUS = decision;
        t.APPROVED_BY = u.fullName;
        t.APPROVED_AT = Date.now();
        t.APPROVAL_REMARK = remark;
        t.STATUS = decision === 'Approved' ? 'Pending' : 'CANCEL';
        t.updatedAt = Date.now();
        if (typeof addTaskHistory === 'function') addTaskHistory(t, 'STATUS', `${decision} by ${u.fullName}${remark ? ' — ' + remark : ''}`, { newValue: t.STATUS });
        addLog('APPROVAL', `${t.TASK_} ${decision} by ${u.fullName}`);
        if (decision === 'Approved') {
          const who = (typeof assigneesOf === 'function' ? assigneesOf(t) : []).filter(a => a && a !== u.fullName);
          who.forEach(a => { if (typeof notifyUser === 'function') notifyUser(a, 'New task assigned (Approved)', `Approved by ${u.fullName} · ${t.TASK || ''}`, t); });
          if (t.CREATE_BY && t.CREATE_BY !== u.fullName && typeof notifyUser === 'function') notifyUser(t.CREATE_BY, '✅ Task Approved', `Approved by ${u.fullName} — passed to ${t.ASSIGN_TO || 'team'}`, t);
          showToast('Approved! Activity passed to assignee ✓', 'success');
        } else {
          if (t.CREATE_BY && t.CREATE_BY !== u.fullName && typeof notifyUser === 'function') notifyUser(t.CREATE_BY, '❌ Approval Rejected', `Rejected by ${u.fullName}${remark ? ': ' + remark : ''}`, t);
          showToast('Task rejected', 'info');
        }
        saveData();
        if (window.isSyncConfigured && window.isSyncConfigured()) setTimeout(() => window.syncNow && window.syncNow(), 400);
        render();
        return;
      }
      case 'avatar-remove': stop(); window.saveUserAvatar(el.dataset.id, ''); return;
      case 'test-alarm': stop(); testAlarm(); return;
      case 'set-lockshow': stop(); setPrefs({ lockShow: val }); render(); return;
      case 'test-notif': stop(); { const t = window.getVisibleTasks().find(x => !isClosed(x)) || appData.tasks[0]; nativeNotify('🧪 Test · New task assigned', t ? window.taskNotifText(t, 'This is how a task alert looks') : 'TASKOO test'); showToast('Test notification sent. Lock the phone to check the lock screen.', 'info'); } return;
      case 'test-vibrate': stop(); { const p = prefsOf(me()); const pat = VIB_PATTERNS[p.vibPattern] || VIB_PATTERNS.normal; if (NATIVE) bridge('vibrate', JSON.stringify(pat)); else { try { navigator.vibrate && navigator.vibrate(pat); } catch (er) {} } showToast('📳 ' + ((VIB_LABELS.find(v => v[0] === p.vibPattern) || VIB_LABELS[1])[1]), 'info'); } return;
      case 'brand-reset': stop(); if (me().role === 'Developer') { delete S().brandIcon; addLog('SETTINGS', 'App icon reset to default'); saveData(); applyBrand(); render(); } return;
      case 'brand-shortcut': stop(); bridge('pinShortcut', (S().brandIcon || '').split(',')[1] || '', 'TASKOO'); return;
      case 'set-haptic': stop(); setPrefs({ hapticLevel: val }); if (window.ambikaHaptic) window.ambikaHaptic(true); render(); return;
      case 'set-anim': stop(); setPrefs({ [el.dataset.key]: val }); render(); return;
      case 'fullscreen-settings': stop(); bridge('openFullScreenSettings'); return;
      case 'pick-ringtone': stop(); bridge('pickRingtone', prefsOf(me()).alarmUri || ''); return;
      case 'notif-allow': stop();
        if (NATIVE) { bridge('requestNotifPermission'); return; }
        beep(0.15);
        local.winAudioUnlocked = true;
        window.saveLocal();
        if (location.protocol === 'file:') {
          showToast('Desktop Alarm Sound & Full-Screen Card enabled ✓ (Windows toast popups require Electron .exe or https://)', 'success');
          render();
          return;
        }
        if (typeof Notification !== 'undefined' && Notification.requestPermission) {
          try {
            const p = Notification.requestPermission(st => { if (st === 'denied') showToast('Browser notifications blocked in site settings — Desktop Alarm Sound is active ✓', 'info'); render(); });
            if (p && p.then) p.then(st => { if (st === 'denied') showToast('Browser notifications blocked in site settings — Desktop Alarm Sound is active ✓', 'info'); else if (st === 'granted') showToast('Notifications & Alarm Sound enabled ✓', 'success'); render(); });
          } catch (er) { render(); }
        } else {
          showToast('Desktop Alarm Sound enabled ✓', 'success');
          render();
        }
        return;
      case 'preview-file': stop(); previewFile(id); return;
      case 'preview-add-file': stop(); {
        const idx = Number(el.dataset.idx);
        const f = state.addFiles && state.addFiles[idx];
        if (f && f._thumb) {
          openModal('👁 ' + (f._label || f.name), `<div class="stack-sm" style="text-align:center;">
            <img class="file-preview-img" src="${E(f._thumb)}" alt="${E(f.name)}" style="max-height:68vh;object-fit:contain;"/>
            <div class="hint">${E(f.name)} · ${(f.size / 1048576).toFixed(2)} MB</div>
          </div>`);
        }
      } return;
      case 'toggle-details-compact': stop(); setPrefs({ detailsCompact: prefsOf(me()).detailsCompact === false }); render(); return;
      case 'menu-move': stop(); if (me().role === 'Developer') { const list = menuCfg(); const i = list.findIndex(c => c.id === id); const j = i + Number(val); if (j >= 0 && j < list.length) { const [x] = list.splice(i, 1); list.splice(j, 0, x); saveMenu(list); } } return;
      case 'dl-move': stop(); if (me().role === 'Developer') { const c = dlCfg(); const i = c.toolsOrder.indexOf(id), j = i + Number(val); if (i >= 0 && j >= 0 && j < c.toolsOrder.length) { c.toolsOrder.splice(j, 0, c.toolsOrder.splice(i, 1)[0]); saveDl(c); } } return;
      case 'dl-reset': stop(); if (me().role === 'Developer') { delete appData.settings.detailsLayout; addLog('SETTINGS', 'Task details layout reset'); saveData(); render(); } return;
      case 'menu-place-set': {
        stop(); if (me().role !== 'Developer') return;
        const list = menuCfg(); const item = list.find(x => x.id === el.dataset.id);
        if (item) { item.place = el.dataset.val; saveMenu(list); }
        return;
      }
      case 'menu-reset': stop(); if (me().role === 'Developer') { delete appData.settings.menu; addLog('SETTINGS', 'Menu reset to default'); saveData(); render(); } return;
      case 'toggle-add-compact': stop(); setPrefs({ addCompact: prefsOf(me()).addCompact === false }); render(); return;
      case 'remove-add-file': stop(); { const f = state.addFiles.splice(Number(el.dataset.idx), 1)[0]; if (f && f._thumb) { try { URL.revokeObjectURL(f._thumb); } catch (er) {} } render(); } return;
      case 'copy-file-link': stop(); {
        const at = appData.attachments.find(x => x.id === id); const link = at && window.attachmentLink(at);
        if (link) { try { navigator.clipboard.writeText(link); } catch (er) {} showToast('Link copied: ' + link, 'info'); }
      } return;
      case 'battery-settings': stop(); bridge('openBatterySettings'); return;
      case 'exact-alarm-settings': stop(); bridge('openExactAlarmSettings'); return;
      case 'copy-device-id': stop(); try { navigator.clipboard.writeText(dev.id); } catch (er) {} showToast('Device ID copied: ' + dev.id, 'info'); return;
      case 'rename-device': {
        stop(); const inp = document.getElementById('dev-name-input'); const v = inp ? inp.value.trim() : '';
        if (!v) return;
        dev.name = v.slice(0, 40); saveDev(); touchDevice('seen');
        appData.devices.filter(d => d.deviceId === dev.id).forEach(d => { d.name = dev.name; d.updatedAt = Date.now(); });
        saveData(); showToast('Mobile name saved', 'success'); render(); return;
      }
      case 'dev-set': {
        stop(); if (!isFullAccess()) return;
        const d = appData.devices.find(x => x.id === id); if (!d) return;
        d.status = val; if (val === 'Active') d.blockAll = false; d.updatedAt = Date.now();
        addLog('DEVICE', `${val === 'Active' ? 'Approved/unblocked' : 'Blocked'} ${d.userName} on ${d.name} (${d.deviceId})`);
        if (val === 'Active') notifyUser(d.userName, '📱 Device approved', `${d.name} can now use TASKOO`);
        saveData(); render(); return;
      }
      case 'dev-block-all': {
        stop(); if (!isFullAccess()) return;
        openConfirm('Block whole mobile?', `Every user on device ${id} will be blocked.`, 'Block', () => {
          appData.devices.filter(x => x.deviceId === id).forEach(x => { x.status = 'Blocked'; x.blockAll = true; x.updatedAt = Date.now(); });
          addLog('DEVICE', `Blocked device ${id} for all users`); saveData(); render();
        });
        return;
      }
      case 'dev-remove': {
        stop(); if (!isFullAccess()) return;
        openConfirm('Remove device row?', 'It appears again if this user signs in on that mobile.', 'Remove', () => {
          appData.devices = appData.devices.filter(x => x.id !== id); addLog('DEVICE', `Removed device row ${id}`); saveData(); render();
        });
        return;
      }
      case 'alert-filter': stop(); state.alertFilter = val; render(); return;
      case 'export-alerts': {
        stop();
        const rows = [['Alert ID', 'Type', 'Title', 'Message', 'To user', 'Device', 'Channel', 'Sound', 'Scheduled for (IST)', 'Status', 'Delivered (IST)', 'Opened (IST)', 'Snoozed', 'Created (IST)', 'Trail']]
          .concat(appData.alertLog.filter(x => isFullAccess() || x.toUser === me().fullName).map(x => [x.id, x.kindLabel, x.title, x.body, x.toUser, x.deviceName, x.channel, x.sound, x.scheduledFor ? fmtIST(x.scheduledFor) : '', x.status, x.deliveredAt ? fmtIST(x.deliveredAt) : '', x.openedAt ? fmtIST(x.openedAt) : '', x.snoozeCount || 0, fmtIST(x.createdAt), (x.trail || []).map(t => t.s + ' ' + fmtIST(t.at)).join(' > ')]));
        downloadFile('taskoo-alert-log.csv', csvOf(rows), 'text/csv'); return;
      }
      case 'export-devices': {
        stop();
        const rows = [['Device ID', 'Mobile name', 'Model', 'Platform', 'OS', 'App', 'User', 'Username', 'Email', 'Mobile', 'Status', 'First seen (IST)', 'Last seen (IST)', 'Logins']]
          .concat(appData.devices.filter(d => isFullAccess() || d.userId === me().id).map(d => [d.deviceId, d.name, d.model, d.platform, d.os, d.appVersion, d.userName, d.username, d.email, d.mobile, d.status, d.firstSeen ? fmtIST(d.firstSeen) : '', d.lastSeen ? fmtIST(d.lastSeen) : '', d.logins || 0]));
        downloadFile('taskoo-devices.csv', csvOf(rows), 'text/csv'); return;
      }
      case 'load-backups': stop(); state.driveBackups = 'loading'; render();
        listDriveBackups().then(b => { state.driveBackups = b; render(); }).catch(err => { state.driveBackups = null; showToast('Could not list backups: ' + err.message, 'error'); render(); });
        return;
      case 'restore-drive-backup': {
        stop(); if (!isFullAccess()) return;
        const name = el.dataset.name;
        openConfirm('Restore from Drive?', `Replace all data with “${name}”? It is pushed to every Sheet file on the next sync.`, 'Restore', () => {
          showToast('Downloading backup…', 'info');
          fetchDriveBackup(id).then(text => {
            const obj = JSON.parse(text); const data = obj && obj.data ? obj.data : obj;
            if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.users)) throw new Error('Not a TASKOO backup');
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            local.hashes = {}; local.tableVersions = {}; window.saveLocal();
            addLog('RESTORE', 'Restored ' + name);
            location.reload();
          }).catch(err => showToast('Restore failed: ' + err.message, 'error'));
        });
        return;
      }
      case 'gate-check': stop(); showToast('Checking with Admin…', 'info'); syncNow({ manual: true }).then(() => render()); return;
      case 'reg-skip': stop(); local.devReg[me().id] = 'later'; window.saveLocal(); closeModal(); return;
      case 'settings-go-devices': stop(); state.settingsTab = 'devices'; state.screen = 'app-settings'; render(); return;
      case 'logout': setTimeout(() => { applyPrefs(); pushInboxConfig(); bridge('scheduleReminders', '[]'); lastScheduleJson = '[]'; }, 0); return;
    }
  }, true);

  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.themeLock) { e.stopPropagation(); saveThemeLock(el.dataset.themeLock === 'on' ? { on: !!el.checked } : { theme: el.value }); return; }
    if (el.dataset && el.dataset.avatarUid && el.files && el.files[0]) {
      const uid = el.dataset.avatarUid;
      avatarFromFile(el.files[0]).then(url => window.saveUserAvatar(uid, url)).catch(er => showToast(er.message, 'error'));
      el.value = '';
      return;
    }
    if (el.id === 'brand-icon-file' && el.files && el.files[0]) {
      e.stopPropagation();
      if (me().role !== 'Developer') return;
      iconFromFile(el.files[0]).then(d => { S().brandIcon = d; addLog('SETTINGS', 'App icon changed'); saveData(); applyBrand(); render(); showToast('App icon updated for all users ✓', 'success'); })
        .catch(() => showToast('Please choose a picture (PNG / JPG)', 'error'));
      return;
    }
    if (el.dataset.nf) {
      const k = el.dataset.nf; const list = (prefsOf(me())[k] || []).filter(x => x !== el.value);
      if (el.checked) list.push(el.value);
      const order = (window.NOTIF_FIELDS || []).map(f => f[0]);
      setPrefs({ [k]: order.filter(x => list.includes(x)) }); render(); return;
    }
    if (el.dataset.pref) { setPrefs({ [el.dataset.pref]: !!el.checked }); if (/^notify/.test(el.dataset.pref)) pushInboxConfig(); return; }
    if (el.dataset.prefSelect) {
      const k = el.dataset.prefSelect; const v = k === 'snoozeMin' ? Number(el.value) : el.value;
      setPrefs({ [k]: v });
      if (k === 'alarmSound' && v === 'custom') bridge('pickRingtone', prefsOf(me()).alarmUri || '');
      touchDevice('seen'); render(); return;
    }
    if (el.hasAttribute('data-alert-user')) { state.alertUser = el.value; render(); return; }
    if (el.dataset.userField && isFullAccess()) {
      const u = appData.users.find(x => x.id === el.dataset.uid); if (!u) return;
      u[el.dataset.userField] = el.value.trim(); u.updatedAt = Date.now();
      appData.devices.filter(d => d.userId === u.id).forEach(d => { d.email = u.email || ''; d.mobile = u.mobile || ''; d.updatedAt = Date.now(); });
      saveData(); showToast('Saved', 'success');
    }
  }, true);

  document.addEventListener('submit', e => {
    const form = e.target;
    if (form.id === 'profile-form' || form.id === 'device-reg-form') {
      e.preventDefault(); e.stopPropagation();
      const fd = new FormData(form); const u = me();
      u.email = String(fd.get('email') || '').trim(); u.mobile = String(fd.get('mobile') || '').trim(); u.updatedAt = Date.now();
      if (form.id === 'device-reg-form') {
        dev.name = String(fd.get('name') || dev.name).trim().slice(0, 40) || dev.model; saveDev();
        local.devReg[u.id] = Date.now(); window.saveLocal(); closeModal();
      }
      appData.devices.filter(d => d.userId === u.id).forEach(d => { d.email = u.email; d.mobile = u.mobile; d.updatedAt = Date.now(); });
      saveData(); touchDevice('seen');
      showToast(form.id === 'device-reg-form' ? 'Mobile registered ✓' : 'Profile saved', 'success'); render();
    }
  }, true);

  // Native callback after the ringtone picker
  window.__ringtonePicked = function (uri, title) {
    if (!uri) { if (prefsOf(me()).alarmSound === 'custom' && !prefsOf(me()).alarmUri) setPrefs({ alarmSound: 'alarm' }); render(); return; }
    setPrefs({ alarmSound: 'custom', alarmUri: uri, alarmTitle: title || 'Custom tone' });
    touchDevice('seen'); showToast('Alarm tone: ' + (title || 'Custom'), 'success'); render();
  };
  window.__permissionChanged = function () { touchDevice('seen'); if (state.screen === 'app-settings') render(); };

  /* Windows Electron System Tray Bridge */
  if (window.electronAPI) {
    try {
      if (window.electronAPI.onTrayCommand) {
        window.electronAPI.onTrayCommand(cmd => {
          if (cmd === 'open-monitor') { state.screen = 'monitor'; render(); }
          else if (cmd === 'sync-now') { if (typeof window.syncNow === 'function') window.syncNow(true); }
        });
      }
      setInterval(() => {
        try {
          if (!window.electronAPI || !window.electronAPI.updateTrayStatus) return;
          const ringN = (typeof activeAlarms !== 'undefined' && activeAlarms) ? activeAlarms.size : 0;
          const stTxt = ringN > 0 ? ('🔔 ' + ringN + ' ALARM RINGING!') : ('Running · Live Monitor Active');
          window.electronAPI.updateTrayStatus('TASKOO v' + window.APP_VERSION + ' — ' + stTxt);
        } catch (e) {}
      }, 15000);
    } catch (e) {}
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-action="minimize-to-tray"]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (window.electronAPI && window.electronAPI.minimizeToTray) window.electronAPI.minimizeToTray();
  }, true);
})();