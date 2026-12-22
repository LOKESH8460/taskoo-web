/* TASKOO v9.7.0 — ext-studio.js
   Theme Studio (Admin / Developer): one look for the whole app — themes, colours, cards, sidebar, bottom bar,
   animations, login page, sounds, fonts and forms.
   - Nothing changes for anybody until the Admin presses "Apply to all users".
   - Until then the draft is a preview on the Admin's own device only (kept in memory).
   - The applied look is saved in Settings (appData.settings.uiStudio) and reaches every device with the sync. */
(function () {
  'use strict';
  const E = escapeHtml;
  const S = () => appData.settings;
  const root = document.documentElement;
  const NATIVE = !!window.AndroidBridge;
  const me = () => appData.users.find(u => u.id === state.currentUserId) || null;
  const stopEv = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  const canApply = () => { const u = me(); return !!u && (u.role === 'Admin' || u.role === 'Developer') && (!window.canSeePage || window.canSeePage('theme-studio')); };

  /* ---------------------------------------------------------------------------
     1. THEMES (Theme Studio only; hidden from "My Settings")
     --------------------------------------------------------------------------- */
  const T = (id, name, light, app, base, card, hover, border, primary, primary2, muted, text, dim) => ({ id, name, light, app, base, card, hover, border, primary, primary2, muted, text, dim });
  const PACK = [
    T('st-frost', 'Apple Frost', true, '#E8ECF1', '#F5F5F7', '#FFFFFF', '#F4F6F9', '#D2D6DC', '#0066CC', '#0077ED', '#515154', '#1D1D1F', '#6E6E73'),
    T('st-obsidian', 'Obsidian', false, '#050506', '#0B0B0F', '#15151B', '#1E1E26', '#2C2C36', '#6366F1', '#818CF8', '#A1A1B3', '#F4F4F8', '#7C7C8C'),
    T('st-ivory', 'Ivory', true, '#F0EBDD', '#FAF7EF', '#FFFFFF', '#FBF7EC', '#E0D8C3', '#7A5C2E', '#94733F', '#5F5644', '#2A2519', '#7A705C'),
    T('st-terracotta', 'Terracotta', true, '#F3EBE0', '#FAF6F0', '#FFFDF9', '#F6EFE6', '#E5CDB8', '#C8443F', '#D9534F', '#6F5A4E', '#2B1B14', '#84705F'),
    T('st-royalgold', 'Royal Gold', false, '#08090F', '#0E1018', '#181B27', '#222637', '#3A3622', '#D4A017', '#E8B923', '#C9BE9A', '#F8F4E6', '#948B6E'),
    T('st-violet', 'Violet', true, '#EDE7FB', '#F6F2FF', '#FFFFFF', '#F5F0FF', '#D9CCF5', '#6D28D9', '#7C3AED', '#5B4E78', '#1F1235', '#776A93'),
    T('st-cyber', 'Cyber Neon', false, '#03040A', '#070A14', '#0E1424', '#151D33', '#1F3A4D', '#00D4FF', '#4DE3FF', '#8FB8C9', '#EAFBFF', '#648A9B'),
    T('st-emerald', 'Emerald', false, '#03130D', '#071C14', '#0D2A1F', '#13382A', '#1F5541', '#10B981', '#34D399', '#9CCBB8', '#EFFCF6', '#6E9C8A'),
    T('st-midnight', 'Midnight Blue', false, '#050A18', '#0A1226', '#121D38', '#1A294C', '#2A3E69', '#2563EB', '#3B82F6', '#A3B5D6', '#F1F6FF', '#7288AE'),
    T('st-ocean', 'Ocean Breeze', true, '#DDEEF2', '#EFF8FA', '#FFFFFF', '#EEF7F9', '#BFDDE4', '#0E7490', '#0891B2', '#41626B', '#0C2A32', '#5C7C85'),
    T('st-sakura', 'Sakura', true, '#FBE8EE', '#FFF5F8', '#FFFFFF', '#FFF1F5', '#F3CBD8', '#BE185D', '#DB2777', '#6E4856', '#2C0F1B', '#8A6473'),
    T('st-slate', 'Slate Pro', true, '#E4E8EE', '#F3F5F8', '#FFFFFF', '#F2F5F9', '#CDD5DF', '#334155', '#475569', '#475569', '#0F172A', '#64748B')
  ];
  const varsOf = t => `--bg-app:${t.app};--bg-base:${t.base};--bg-card:${t.card};--bg-card-hover:${t.hover};--bg-input:${t.base};--border:${t.border};--primary:${t.primary};--primary-hover:${t.primary2};--text-muted:${t.muted};--text-main:${t.text};--text-dim:${t.dim};`
    + (t.light ? '--border-subtle:rgba(60,40,30,.12);--shadow-card:0 4px 14px rgba(30,30,50,.07);' : '--border-subtle:rgba(255,255,255,.09);--shadow-card:0 4px 16px rgba(0,0,0,.3);');
  const THEMES = window.ambikaPlus.themes;
  PACK.forEach(t => THEMES.push({ id: t.id, name: t.name, sw: [t.base, t.card, t.primary], bar: t.base, light: t.light, studio: true }));
  const CUSTOM = { id: 'st-custom', name: 'My colours', sw: ['#F5F5F7', '#FFFFFF', '#2563EB'], bar: '#F5F5F7', light: true, studio: true };
  THEMES.push(CUSTOM);

  /* ---------------------------------------------------------------------------
     2. CONFIG: every value is checked, so a bad value in the Sheet cannot break or inject anything
     --------------------------------------------------------------------------- */
  const FONTS = { system: ['System', '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Inter,Helvetica,Arial,sans-serif'], modern: ['Modern', '"Segoe UI Variable Text","SF Pro Text",Inter,"Segoe UI",Roboto,sans-serif'], easy: ['Easy read', 'Verdana,"DejaVu Sans","Noto Sans",sans-serif'], round: ['Rounded', '"SF Pro Rounded","Arial Rounded MT Bold",Nunito,"Trebuchet MS",Roboto,sans-serif'], serif: ['Classic serif', 'Georgia,Cambria,"Noto Serif","Times New Roman",serif'], narrow: ['Narrow', '"Bahnschrift SemiCondensed","Arial Narrow","Roboto Condensed",Arial,sans-serif'], mono: ['Mono', 'Consolas,"Cascadia Mono","Roboto Mono",Menlo,monospace'] };
  const OPT = { // key: [[value, label]…]; the first one is the default (= how TASKOO looks today)
    card: [['classic', 'Classic'], ['glass', 'Glass'], ['elevated', '3D Elevated'], ['flat', 'Minimal Flat'], ['neon', 'Neon Glow'], ['outline', 'Bold Outline']],
    corners: [['normal', 'Normal'], ['sharp', 'Sharp'], ['round', 'Round'], ['extra', 'Extra round']],
    bg: [['none', 'Plain'], ['soft', 'Soft gradient'], ['aurora', 'Aurora'], ['mesh', 'Colour mesh'], ['dots', 'Dots'], ['grid', 'Grid']],
    density: [['comfort', 'Comfort'], ['compact', 'Compact'], ['airy', 'Airy']],
    header: [['solid', 'Solid'], ['glass', 'Glass'], ['brand', 'Brand colour'], ['line', 'Accent line']],
    btnShape: [['normal', 'Normal'], ['pill', 'Pill'], ['square', 'Square']],
    btnStyle: [['solid', 'Solid'], ['gradient', 'Gradient'], ['raised', '3D raised']],
    nav: [['full', 'Full'], ['rail', 'Rail (icons)']],
    side: [['solid', 'Solid'], ['tint', 'Tinted'], ['brand', 'Brand colour'], ['dark', 'Always dark']],
    sideActive: [['soft', 'Soft'], ['fill', 'Filled'], ['bar', 'Side bar line']],
    bar: [['classic', 'Classic'], ['floating', 'Floating'], ['brand', 'Brand colour']],
    barActive: [['soft', 'Soft'], ['pill', 'Filled pill'], ['dot', 'Dot']],
    barText: [['on', 'Icon + name'], ['off', 'Only icons']],
    fx: [['subtle', 'Subtle'], ['ultra', 'Ultra'], ['off', 'Off']],
    move: [['slide', 'Slide'], ['fade', 'Fade'], ['zoom', 'Zoom'], ['rise', 'Rise up']],
    speed: [['normal', 'Normal'], ['fast', 'Fast'], ['slow', 'Slow']],
    particles: [['off', 'Off'], ['dots', 'Floating dots'], ['net', 'Connected net'], ['bubbles', 'Bubbles'], ['snow', 'Snow']],
    celebrate: [['off', 'Off'], ['on', 'On']],
    login: [['plain', 'Plain'], ['gradient', 'Brand gradient'], ['aurora', 'Aurora'], ['mesh', 'Colour mesh'], ['night', 'Night sky']],
    loginCard: [['solid', 'Solid'], ['glass', 'Glass'], ['glow', 'Glow']],
    sound: [['off', 'Off'], ['soft', 'Soft'], ['chime', 'Chime'], ['digital', 'Digital']],
    tap: [['off', 'Off'], ['on', 'On']],
    volume: [['mid', 'Medium'], ['low', 'Low'], ['high', 'High']],
    font: Object.keys(FONTS).map(k => [k, FONTS[k][0]]),
    field: [['outline', 'Outlined'], ['filled', 'Filled'], ['line', 'Underline']],
    label: [['caps', 'CAPITALS'], ['normal', 'Normal']]
  };
  const HEX = /^#[0-9a-f]{6}$/i;
  const txt = (v, n) => String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
  function norm(c) {
    c = c && typeof c === 'object' ? c : {}; const o = {};
    o.theme = THEMES.some(t => t.id === c.theme) ? c.theme : 'dark';
    o.accent = HEX.test(c.accent || '') ? c.accent.toLowerCase() : '';
    o.cBg = HEX.test(c.cBg || '') ? c.cBg : '#f5f5f7'; o.cCard = HEX.test(c.cCard || '') ? c.cCard : '#ffffff';
    Object.keys(OPT).forEach(k => { o[k] = OPT[k].some(x => x[0] === c[k]) ? c[k] : OPT[k][0][0]; });
    o.title = txt(c.title, 32); o.tagline = txt(c.tagline, 80);
    return o;
  }
  const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));
  const applied = () => { const a = S().uiStudio; return a && a.on && a.cfg ? norm(a.cfg) : null; };
  let draft = null; // preview on this device only
  const start = () => applied() || norm({ theme: state.theme && !/^st-/.test(state.theme) ? state.theme : 'dark' });
  const previewing = () => !!draft && canApply() && state.screen !== 'login';
  const active = () => previewing() ? draft : applied();

  /* ---- ready looks ---- */
  const LOOKS = [
    ['Classic TASKOO', { theme: 'dark' }],
    ['Terracotta 3D', { theme: 'st-terracotta', card: 'elevated', fx: 'ultra', corners: 'round', btnStyle: 'gradient', login: 'gradient', side: 'tint', barActive: 'pill' }],
    ['Apple Glass', { theme: 'st-frost', card: 'glass', bg: 'soft', header: 'glass', corners: 'extra', btnShape: 'pill', fx: 'ultra', move: 'zoom', bar: 'floating', login: 'aurora', loginCard: 'glass', font: 'modern' }],
    ['Cyber Neon', { theme: 'st-cyber', card: 'neon', bg: 'grid', fx: 'ultra', particles: 'net', header: 'line', login: 'night', loginCard: 'glow', sideActive: 'bar', sound: 'digital' }],
    ['Royal Gold', { theme: 'st-royalgold', card: 'elevated', bg: 'soft', btnStyle: 'gradient', side: 'dark', fx: 'ultra', login: 'night', loginCard: 'glow', header: 'line' }],
    ['Office Slate', { theme: 'st-slate', card: 'flat', density: 'compact', corners: 'sharp', fx: 'subtle', side: 'dark', sideActive: 'fill', label: 'normal' }],
    ['Emerald Aurora', { theme: 'st-emerald', card: 'glass', bg: 'aurora', header: 'glass', fx: 'ultra', move: 'rise', bar: 'floating', barActive: 'pill', login: 'aurora', loginCard: 'glass' }],
    ['Violet Pop', { theme: 'st-violet', card: 'elevated', corners: 'extra', btnShape: 'pill', btnStyle: 'gradient', side: 'brand', bar: 'brand', fx: 'ultra', celebrate: 'on', login: 'mesh', font: 'round' }]
  ];

  /* ---------------------------------------------------------------------------
     3. COLOUR MATH (readable text on every accent)
     --------------------------------------------------------------------------- */
  const rgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const hex = a => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  const lum = h => { const c = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
  const onColor = h => ratio('#ffffff', h) >= 3.6 ? '#ffffff' : '#111318';
  /** the accent moved towards black / white until it is readable as text on `bg` */
  function readable(h, bg) { const to = lum(bg) > .4 ? '#000000' : '#ffffff'; let c = h; for (let i = 0; i < 12 && ratio(c, bg) < 4.5; i++) c = mix(h, to, (i + 1) * .08); return c; }
  function deep(h) { let c = h; for (let i = 0; i < 14 && ratio('#ffffff', c) < 6.5; i++) c = mix(h, '#000000', (i + 1) * .065); return c; }

  /* ---------------------------------------------------------------------------
     4. CSS: only active when html has data-ui (= a look is applied or previewed)
     --------------------------------------------------------------------------- */
  const U = 'html[data-ui]';
  const css = document.createElement('style'); css.id = 'taskoo-studio-css';
  css.textContent = `
  :root{--accent:var(--primary)}
  ${PACK.map(t => `[data-theme="${t.id}"]{${varsOf(t)}}`).join('\n  ')}
  ${U} body,${U} button,${U} input,${U} select,${U} textarea{font-family:var(--ui-font)}
  ${U} .mono{font-family:Consolas,"Roboto Mono",Menlo,monospace}
  ${U} :is(.btn-primary,.fab,.chip.active,.font-seg button.on,.nf-chip.on,.rq-seg button.on,.rq-no,.avatar,.avatar-circle,.mode-btn.active){color:var(--on-primary)!important}
  ${U} :is(.drawer-item.active,.bottom-bar button.on,.list-meta a,.flt-row .flt.on){color:var(--ui-link)}
  ${U} .drawer-item.active,${U} .bottom-bar button.on{background:var(--ui-soft)}
  ${U} .badge-blue{background:var(--ui-soft);border-color:var(--ui-soft2);color:var(--ui-link)}
  ${U} .brand-logo{background:linear-gradient(135deg,var(--primary),var(--primary-hover));color:var(--on-primary);box-shadow:0 4px 14px var(--ui-soft2)}
  ${U} .drawer-profile{background:linear-gradient(135deg,var(--ui-soft2),transparent)}
  ${U} .fab{box-shadow:0 10px 24px var(--ui-soft2)}
  ${U} .theme-card.on{box-shadow:0 0 0 3px var(--ui-soft2)}
  ${U} [data-action="toggle-theme"]{display:none!important}
  ${U} :is(.btn,.input,.select,.textarea,button,a,summary):focus-visible{outline:2px solid var(--primary);outline-offset:2px}
  ${U} :is(.input,.select,.textarea):focus{border-color:var(--primary);box-shadow:0 0 0 3px var(--ui-soft)}
  ${U} .task-card{border-left-color:var(--primary)}
  ${U} .task-card.status-completed{border-left-color:var(--emerald)}${U} .task-card.status-pending{border-left-color:var(--amber)}${U} .task-card.status-cancel{border-left-color:var(--red)}

  /* status colours stay readable on light cards */
  html[data-ui="light"]{--amber:#a16207;--emerald:#047857;--red:#b91c1c}
  html[data-ui="light"] .badge-amber{color:#854d0e;background:#fef3c7;border-color:#f3d27a}
  html[data-ui="light"] .badge-emerald{color:#065f46;background:#d1fae5;border-color:#86dcb8}
  html[data-ui="light"] .badge-red{color:#991b1b;background:#fee2e2;border-color:#f3b0b0}
  html[data-ui="light"] .btn-danger{color:#b91c1c}
  /* corners */
  html[data-corners="sharp"]{--radius-lg:6px;--radius-md:4px;--radius-sm:3px;--ui-r:4px}
  html[data-corners="round"]{--radius-lg:22px;--radius-md:17px;--radius-sm:11px;--ui-r:13px}
  html[data-corners="extra"]{--radius-lg:30px;--radius-md:24px;--radius-sm:15px;--ui-r:17px}
  ${U}:not([data-corners="normal"]) :is(.btn,.btn-icon,.input,.select,.textarea,.drawer-item,.font-seg button,.theme-card,.rq-tile){border-radius:var(--ui-r)}
  /* buttons */
  html[data-btn-shape="pill"] :is(.btn,.font-seg button){border-radius:999px}
  html[data-btn-shape="square"] :is(.btn,.btn-icon,.font-seg button){border-radius:3px}
  html[data-btn-style="gradient"] :is(.btn-primary,.fab){background:linear-gradient(135deg,var(--primary),var(--ui-primary2))}
  html[data-btn-style="raised"] :is(.btn-primary,.fab,.btn-emerald){box-shadow:0 3px 0 rgba(0,0,0,.28),0 6px 14px var(--ui-soft2),inset 0 1px 0 rgba(255,255,255,.28)}
  html[data-btn-style="raised"] :is(.btn-primary,.fab,.btn-emerald):active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.28)}
  /* cards */
  html[data-card="flat"] :is(.card,.task-card){box-shadow:none;border-color:var(--border-subtle)}
  html[data-card="outline"] :is(.card,.task-card){box-shadow:none;border-width:2px}html[data-card="outline"] .task-card{border-left-width:5px}
  html[data-card="elevated"] :is(.card,.task-card){border-color:var(--border-subtle);box-shadow:0 1px 1px rgba(0,0,0,.06),0 4px 8px rgba(0,0,0,.07),0 14px 28px rgba(0,0,0,.09),inset 0 1px 0 rgba(255,255,255,var(--ui-shine))}
  html[data-card="neon"] :is(.card,.task-card){border-color:var(--ui-soft3);box-shadow:0 0 0 1px var(--ui-soft),0 0 18px var(--ui-soft)}
  html[data-card="glass"] :is(.card,.task-card){background:var(--ui-glass);border-color:var(--ui-soft2);box-shadow:0 8px 24px rgba(0,0,0,.08),inset 0 1px 0 rgba(255,255,255,var(--ui-shine))}
  /* density */
  html[data-density="compact"] .stack{gap:8px}html[data-density="compact"] .card{padding:9px 10px}html[data-density="compact"] .btn{padding:6px 10px}
  html[data-density="compact"] :is(.input,.select,.textarea){padding:6px 9px}html[data-density="compact"] .drawer-item{padding:6px 10px}html[data-density="compact"] .drawer-nav{gap:1px}
  html[data-density="airy"] .stack{gap:18px}html[data-density="airy"] .card{padding:19px}html[data-density="airy"] .btn{padding:11px 17px}html[data-density="airy"] :is(.input,.select,.textarea){padding:12px 14px}
  /* page background: one fixed layer behind the app */
  #ui-bg,#ui-fx{position:fixed;inset:0;z-index:-1;pointer-events:none}
  html[data-ui-layer]{background:var(--bg-base)}html[data-ui-layer] body{background:transparent}
  html[data-ui-layer]:is(.desk,.native,.webphone) :is(.main-stage,.apk-frame,.screen-scroll){background:transparent}
  :is(#ui-bg,.ui-bgp)[data-k="soft"]{background:linear-gradient(160deg,var(--ui-soft),transparent 45%,var(--ui-softb))}
  :is(#ui-bg,.ui-bgp)[data-k="aurora"]{background:radial-gradient(60% 50% at 12% 8%,var(--ui-soft3),transparent 70%),radial-gradient(50% 45% at 88% 22%,var(--ui-softb2),transparent 70%),radial-gradient(70% 45% at 55% 100%,var(--ui-soft2),transparent 70%)}
  :is(#ui-bg,.ui-bgp)[data-k="mesh"]{background:radial-gradient(38% 42% at 18% 22%,var(--ui-soft3),transparent 72%),radial-gradient(34% 38% at 82% 14%,var(--ui-softb2),transparent 72%),radial-gradient(40% 44% at 76% 84%,var(--ui-soft3),transparent 72%),radial-gradient(36% 40% at 16% 88%,var(--ui-softb2),transparent 72%)}
  :is(#ui-bg,.ui-bgp)[data-k="dots"]{background:radial-gradient(var(--ui-soft3) 1.2px,transparent 1.6px) 0 0/20px 20px}
  :is(#ui-bg,.ui-bgp)[data-k="grid"]{background:linear-gradient(var(--ui-soft) 1px,transparent 1px) 0 0/34px 34px,linear-gradient(90deg,var(--ui-soft) 1px,transparent 1px) 0 0/34px 34px}
  :is(#ui-bg,.ui-bgp)[data-k="gradient"]{background:linear-gradient(135deg,var(--ui-brand),var(--primary) 55%,var(--ui-primary2))}
  :is(#ui-bg,.ui-bgp)[data-k="night"]{background:radial-gradient(1.2px 1.2px at 20% 30%,#fff,transparent),radial-gradient(1.4px 1.4px at 70% 20%,#fff,transparent),radial-gradient(1px 1px at 45% 70%,#fff,transparent),radial-gradient(1.3px 1.3px at 85% 65%,#fff,transparent),radial-gradient(1px 1px at 10% 80%,#fff,transparent),radial-gradient(1px 1px at 58% 44%,#fff,transparent),linear-gradient(180deg,#05060f,#101a3a 70%,#24305e)}
  html[data-fx="ultra"]:not(.native) #ui-bg:is([data-k="aurora"],[data-k="mesh"]){inset:-12%;animation:uiDrift 26s ease-in-out infinite alternate}
  @keyframes uiDrift{from{transform:translate3d(-3%,-2%,0) scale(1)}to{transform:translate3d(3%,3%,0) scale(1.08)}}
  /* header */
  html[data-header="glass"] .app-header{background:var(--ui-glass);backdrop-filter:blur(14px) saturate(150%)}
  html[data-header="brand"] .app-header{background:linear-gradient(90deg,var(--ui-brand),var(--ui-brand2));border-color:transparent;color:#fff}
  html[data-header="brand"] .app-header :is(.btn-icon,.desk-preview,.badge,[data-sync-badge]){background:rgba(255,255,255,.14)!important;border-color:rgba(255,255,255,.28)!important;color:#fff!important}
  html[data-header="line"] .app-header{border-bottom:2px solid var(--primary);box-shadow:0 6px 18px -8px var(--ui-soft3)}
  /* sidebar */
  html[data-side="tint"] :is(.desk-side,.drawer-panel){background:linear-gradient(180deg,var(--ui-soft2),var(--ui-soft)),var(--bg-card)}
  html[data-side="brand"] :is(.desk-side,.drawer-panel),html[data-side="dark"] :is(.desk-side,.drawer-panel){--text-main:#fff;--text-muted:rgba(255,255,255,.8);--text-dim:rgba(255,255,255,.66);--border:rgba(255,255,255,.18);--border-subtle:rgba(255,255,255,.12);--bg-input:rgba(255,255,255,.1);--bg-card-hover:rgba(255,255,255,.13);--ui-link:#fff;--ui-soft:rgba(255,255,255,.18);color:#fff}
  html[data-side="brand"] :is(.desk-side,.drawer-panel){--bg-card:var(--ui-brand);background:linear-gradient(180deg,var(--ui-brand),var(--ui-brand2))}
  html[data-side="dark"] :is(.desk-side,.drawer-panel){--bg-card:#10131c;background:#10131c}
  html:is([data-side="brand"],[data-side="dark"]) .drawer-footer{background:transparent!important}
  html:is([data-side="brand"],[data-side="dark"]) :is(.desk-side,.drawer-panel) .btn-danger{color:#fff;background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.34)}
  html:is([data-side="brand"],[data-side="dark"]) :is(.desk-side,.drawer-panel) :is([style*="--emerald"],.badge-emerald){color:#a7f3d0!important}
  html[data-ui][data-side="brand"] :is(.desk-side,.drawer-panel) :is(.btn-primary,.avatar,.avatar-circle,.brand-logo){background:#fff!important;color:var(--ui-brand)!important}
  html[data-side-active="fill"] .drawer-item.active{background:var(--primary);color:var(--on-primary)}
  html[data-side-active="fill"][data-side="brand"] .drawer-item.active{background:#fff;color:var(--ui-brand)}
  html[data-side-active="bar"] .drawer-item.active{background:transparent;box-shadow:inset 3px 0 0 var(--primary);border-radius:0}
  html[data-side-active="bar"][data-side="brand"] .drawer-item.active{box-shadow:inset 3px 0 0 #fff}
  html[data-nav="rail"].desk .apk-frame:not(.no-side){grid-template-columns:74px minmax(0,1fr)}
  html[data-nav="rail"].desk .desk-side{overflow:hidden}
  html[data-nav="rail"].desk .desk-side :is(.desk-brand>div:last-child,.drawer-item-left>span,.drawer-item>span:not(.drawer-item-left):not(.chat-dot),.drawer-profile>div:last-child,[data-sync-times],[data-sync-badge]){display:none!important}
  html[data-nav="rail"].desk .desk-side .drawer-item{justify-content:center;position:relative;padding:11px 0}
  html[data-nav="rail"].desk .desk-side .drawer-item svg{width:19px;height:19px}
  html[data-nav="rail"].desk .desk-side :is(.desk-brand,.drawer-profile){justify-content:center;padding:12px 0}
  html[data-nav="rail"].desk .desk-side :is(.btn,.badge){font-size:0!important;gap:0;padding:9px 0!important;min-width:0}
  html[data-nav="rail"].desk .desk-side [data-screen="add-task"]::before{content:"＋";font-size:18px;line-height:1}
  html[data-nav="rail"].desk .desk-side .rail-hide{display:none!important}
  /* bottom bar */
  html[data-bar="floating"] .bottom-bar{margin:0 12px 12px;border:1px solid var(--border);border-radius:20px;box-shadow:0 10px 28px rgba(0,0,0,.24);padding:5px 6px!important}
  html[data-bar="brand"] .bottom-bar{background:linear-gradient(90deg,var(--ui-brand),var(--ui-brand2));border-color:transparent}
  html[data-bar="brand"] .bottom-bar button{color:rgba(255,255,255,.82)}html[data-bar="brand"] .bottom-bar button.on{color:#fff;background:rgba(255,255,255,.2)}
  html[data-bar-active="pill"] .bottom-bar button.on{background:var(--primary);color:var(--on-primary);border-radius:14px}
  html[data-bar-active="pill"][data-bar="brand"] .bottom-bar button.on{background:#fff;color:var(--ui-brand)}
  html[data-bar-active="dot"] .bottom-bar button.on{background:transparent;position:relative}html[data-bar-active="dot"] .bottom-bar button.on::after{content:"";width:5px;height:5px;border-radius:50%;background:currentColor}
  html[data-bar-text="off"] .bottom-bar button>span:not(.chat-dot){display:none}html[data-bar-text="off"] .bottom-bar button{padding:9px 2px}html[data-bar-text="off"] .bottom-bar svg{width:21px;height:21px}
  /* forms */
  html[data-field="filled"] :is(.input,.select,.textarea){background:var(--ui-soft);border-color:transparent;border-bottom:2px solid var(--ui-soft3)}
  html[data-field="line"] :is(.input,.select,.textarea){background-color:transparent;border-color:transparent;border-bottom:2px solid var(--border);border-radius:0;padding-left:4px}
  html[data-field="line"] :is(.input,.select,.textarea):focus{border-bottom-color:var(--primary);box-shadow:none}
  html[data-label="normal"] :is(.label,.rq-f>label){text-transform:none;letter-spacing:0;font-size:12px}

  /* login */
  html[data-login-on] .login-screen{color:var(--text-main);min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
  html[data-login-on] .login-screen .screen-scroll{flex:1;display:flex;flex-direction:column}html[data-login-on] .login-screen .screen-scroll>div{margin:auto;width:100%}
  html[data-login-card="glass"][data-login-on] .login-screen .screen-scroll>div>.card{background:var(--ui-glass);backdrop-filter:blur(18px) saturate(150%);border-color:rgba(255,255,255,.3);box-shadow:0 24px 60px rgba(0,0,0,.28)}
  html[data-login-card="glow"][data-login-on] .login-screen .screen-scroll>div>.card{border-color:var(--ui-soft3);box-shadow:0 0 0 1px var(--ui-soft2),0 0 46px var(--ui-soft3)}

  /* animations */
  html[data-fx="ultra"] .scr-in .stack>.card,html[data-fx="ultra"] .scr-in>.stack>.card{animation:uiIn calc(.46s * var(--anim-k)) cubic-bezier(.16,.9,.24,1.08) backwards}
  ${Array.from({ length: 8 }, (_, i) => `html[data-fx="ultra"] .scr-in .stack>.card:nth-child(${i + 1}){animation-delay:calc(${(i * .05).toFixed(2)}s * var(--anim-k))}`).join('')}
  @keyframes uiIn{from{opacity:0;transform:translateY(18px) scale(.975)}to{opacity:1;transform:none}}
  html[data-fx="ultra"] .modal-box{animation:uiPop calc(.34s * var(--anim-k)) cubic-bezier(.2,1.25,.35,1) backwards!important}
  @keyframes uiPop{from{opacity:0;transform:translateY(26px) scale(.92)}to{opacity:1;transform:none}}
  html[data-fx="ultra"] .modal-backdrop{animation:fadeIn .2s ease-out}
  html[data-fx="ultra"] .toast{animation:uiToast .42s cubic-bezier(.2,1.3,.35,1) backwards;position:relative;overflow:hidden}
  html[data-fx="ultra"] .toast::after{content:"";position:absolute;left:0;bottom:0;height:3px;width:100%;background:currentColor;opacity:.5;transform-origin:left;animation:uiBar 2.6s linear forwards}
  @keyframes uiToast{from{opacity:0;transform:translateX(50px) scale(.94)}to{opacity:1;transform:none}}
  @keyframes uiBar{to{transform:scaleX(0)}}
  html[data-fx="ultra"] .btn{position:relative;overflow:hidden;transition:transform .16s cubic-bezier(.2,.8,.2,1),box-shadow .2s,background-color .15s,filter .15s}
  html[data-fx="ultra"] .switch-knob{animation:uiKnob .24s cubic-bezier(.2,1.4,.4,1)}
  @keyframes uiKnob{from{transform:scale(.7)}to{transform:none}}
  html[data-fx="ultra"] .bottom-bar button.on svg{animation:uiHop .42s cubic-bezier(.2,1.4,.4,1)}
  @keyframes uiHop{40%{transform:translateY(-4px) scale(1.14)}}
  html[data-fx="ultra"] .login-screen .brand-logo{animation:uiFloat 4s ease-in-out infinite}
  @keyframes uiFloat{50%{transform:translateY(-6px) rotate(-3deg);box-shadow:0 14px 26px var(--ui-soft3)}}
  .ui-ripple{position:absolute;border-radius:50%;background:currentColor;opacity:.28;pointer-events:none;transform:translate(-50%,-50%) scale(0);animation:uiRip .6s ease-out forwards}
  @keyframes uiRip{to{transform:translate(-50%,-50%) scale(1);opacity:0}}
  @media (hover:hover){
    html[data-fx="ultra"] .btn:hover:not(:disabled){transform:translateY(-1px)}
    html[data-fx="ultra"] .btn-primary:hover:not(:disabled){box-shadow:0 8px 20px var(--ui-soft3)}
    html[data-fx="ultra"] :is(.task-card,.rq-card,.rq-tile,.theme-card,.st-look):hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(0,0,0,.16);transition:transform .2s cubic-bezier(.2,.8,.2,1),box-shadow .2s}
    html[data-fx="ultra"] .drawer-item:hover .drawer-item-left{transform:translateX(3px);transition:transform .16s}
  }
  html[data-fx="off"] #ui-bg{animation:none!important}

  /* studio page */
  .st-tabs{display:flex;gap:6px;flex-wrap:wrap;padding:6px;border-radius:14px;background:var(--bg-input);border:1px solid var(--border)}
  .st-tabs button{border:0;background:transparent;color:var(--text-muted);font-weight:800;font-size:12px;padding:9px 13px;border-radius:10px;cursor:pointer;white-space:nowrap}
  .st-tabs button:hover{background:var(--bg-card-hover);color:var(--text-main)}
  .st-tabs button.on{background:var(--primary);color:var(--on-primary,#fff);box-shadow:0 4px 12px rgba(0,0,0,.18)}
  .st-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:10px}
  .st-look{border:2px solid var(--border);border-radius:14px;padding:9px;background:var(--bg-input);color:var(--text-main);cursor:pointer;text-align:left;font-size:12px;font-weight:800}
  .st-look.on{border-color:var(--primary);box-shadow:0 0 0 3px var(--ui-soft2,rgba(37,99,235,.25))}
  .st-mini{height:66px;border-radius:9px;margin-bottom:7px;padding:8px;display:grid;grid-template-columns:20px 1fr;gap:6px;border:1px solid rgba(128,128,128,.28);overflow:hidden}
  .st-mini i{display:block;border-radius:4px}.st-mini div{display:flex;flex-direction:column;gap:5px}
  .st-row{display:grid;grid-template-columns:minmax(120px,190px) 1fr;gap:8px 14px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border-subtle)}
  .st-row:last-child{border-bottom:0}.st-row>b{font-size:12px}.st-row .font-seg button{flex:1 1 96px;font-size:12px;padding:9px 6px}
  @media (max-width:560px){.st-row{grid-template-columns:1fr}}
  .st-sw{width:28px;height:28px;border-radius:50%;border:2px solid var(--bg-card);box-shadow:0 0 0 1px var(--border);cursor:pointer;padding:0}.st-sw.on{box-shadow:0 0 0 3px var(--primary)}
  .st-pick{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--border);border-radius:11px;padding:6px 10px;background:var(--bg-input);font-size:12px;font-weight:700;cursor:pointer}
  .st-pick input{width:38px;height:24px;border:0;padding:0;background:none;cursor:pointer}
  .st-prev{border:1px dashed var(--border);border-radius:14px;padding:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;align-items:start}
  #ui-prevbar{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:70;display:flex;align-items:center;gap:8px;background:#111318;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:6px 8px 6px 14px;font-size:12px;font-weight:700;box-shadow:0 12px 32px rgba(0,0,0,.4);max-width:96vw;white-space:nowrap}
  .desk #ui-prevbar{bottom:18px}
  #ui-prevbar button{border:0;border-radius:999px;padding:7px 13px;font-size:12px;font-weight:800;cursor:pointer;background:#fff;color:#111318}#ui-prevbar button.x{background:rgba(255,255,255,.16);color:#fff}
  #ui-pal{position:fixed;inset:0;z-index:75;background:rgba(4,8,20,.55);display:flex;justify-content:center;align-items:flex-start;padding:12vh 14px}
  #ui-pal>div{width:100%;max-width:560px;background:var(--bg-card);color:var(--text-main);border:1px solid var(--border);border-radius:18px;box-shadow:0 30px 70px rgba(0,0,0,.5);overflow:hidden;animation:slideUp .16s ease-out}
  #ui-pal input{width:100%;border:0;border-bottom:1px solid var(--border);background:transparent;color:inherit;font-size:16px;padding:16px 18px;outline:none}
  #ui-pal ul{list-style:none;margin:0;padding:6px;max-height:46vh;overflow:auto}#ui-pal li{padding:10px 12px;border-radius:10px;cursor:pointer;font-size:13px;display:flex;justify-content:space-between;gap:10px}
  #ui-pal li>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ui-pal li.on{background:var(--primary);color:var(--on-primary,#fff)}#ui-pal li small{opacity:.7;flex:none}
  @media print{#ui-bg,#ui-fx,#ui-prevbar,#ui-pal,.ui-conf{display:none!important}}
  @media (prefers-reduced-motion:reduce){html[data-ui] *,html[data-ui] *::before,html[data-ui] *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
  `;
  document.head.appendChild(css);

  /* ---------------------------------------------------------------------------
     5. PAINT: put the active look on <html>
     --------------------------------------------------------------------------- */
  const ATTR = { corners: 'corners', card: 'card', density: 'density', header: 'header', btnShape: 'btn-shape', btnStyle: 'btn-style', nav: 'nav', side: 'side', sideActive: 'side-active', bar: 'bar', barActive: 'bar-active', barText: 'bar-text', fx: 'fx', field: 'field', label: 'label', loginCard: 'login-card' };
  const VARS = ['--primary', '--primary-hover', '--on-primary', '--ui-link', '--ui-soft', '--ui-soft2', '--ui-soft3', '--ui-softb', '--ui-softb2', '--ui-brand', '--ui-brand2', '--ui-primary2', '--ui-glass', '--ui-shine', '--ui-font'];
  const CVARS = ['--bg-app', '--bg-base', '--bg-card', '--bg-card-hover', '--bg-input', '--border', '--border-subtle', '--text-main', '--text-muted', '--text-dim'];
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
  const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  function toHex(v, d) { v = String(v || '').trim(); if (HEX.test(v)) return v; if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v.slice(1).split('').map(x => x + x).join(''); return d; }
  let painted = '';
  function layer(kind) {
    let b = document.getElementById('ui-bg');
    if (!kind || kind === 'none' || kind === 'plain') { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'ui-bg'; document.body.insertBefore(b, document.body.firstChild); }
    b.dataset.k = kind;
  }
  function paint() {
    const c = active(); const login = state.screen === 'login';
    const key = JSON.stringify([c, state.theme, login]);
    if (key === painted) return; painted = key;
    VARS.concat(CVARS).forEach(v => root.style.removeProperty(v));
    if (!c) {
      root.removeAttribute('data-ui'); Object.values(ATTR).forEach(a => root.removeAttribute('data-' + a)); root.removeAttribute('data-ui-layer'); root.removeAttribute('data-login-on');
      layer(null); particles('off'); return;
    }
    const set = (k, v) => root.style.setProperty(k, v);
    root.setAttribute('data-ui', '1');
    Object.keys(ATTR).forEach(k => root.setAttribute('data-' + ATTR[k], c[k]));
    if (c.theme === 'st-custom') {
      const dark = lum(c.cCard) < .35; const ink = dark ? '#f6f7fb' : '#14161c'; CUSTOM.light = !dark; CUSTOM.bar = c.cBg; CUSTOM.sw = [c.cBg, c.cCard, c.accent || '#2563eb'];
      set('--bg-app', mix(c.cBg, '#000000', dark ? .25 : .05)); set('--bg-base', c.cBg); set('--bg-input', c.cBg); set('--bg-card', c.cCard); set('--bg-card-hover', mix(c.cCard, ink, .06)); set('--border', mix(c.cCard, ink, .2));
      set('--border-subtle', rgba(ink, .12)); set('--text-main', ink); set('--text-muted', mix(ink, c.cCard, .32)); set('--text-dim', mix(ink, c.cCard, .42));
    }
    const cs = getComputedStyle(root); const card = toHex(cs.getPropertyValue('--bg-card'), '#1e293b');
    const p = c.accent || toHex(cs.getPropertyValue('--primary'), '#2563eb'); const p2 = c.accent ? mix(p, '#ffffff', .16) : toHex(cs.getPropertyValue('--primary-hover'), p);
    const dark = lum(card) < .35; const alt = shift(p);
    if (c.accent) { set('--primary', p); set('--primary-hover', p2); }
    root.setAttribute('data-ui', dark ? 'dark' : 'light');
    set('--on-primary', onColor(p)); set('--ui-link', readable(p, card));
    set('--ui-soft', rgba(p, dark ? .16 : .1)); set('--ui-soft2', rgba(p, dark ? .28 : .2)); set('--ui-soft3', rgba(p, dark ? .5 : .38)); set('--ui-softb', rgba(alt, .1)); set('--ui-softb2', rgba(alt, dark ? .3 : .26));
    const br = deep(p); set('--ui-brand', br); set('--ui-brand2', mix(br, '#000000', .28)); set('--ui-primary2', onColor(p) === '#ffffff' ? mix(p, '#000000', .22) : mix(p, '#ffffff', .3));
    set('--ui-glass', rgba(card, dark ? .7 : .74)); set('--ui-shine', dark ? '.06' : '.65'); set('--ui-font', FONTS[c.font][1]);
    // animations: the applied look replaces each user's own animation setting
    root.setAttribute('data-anim', c.fx === 'off' || reduced() ? 'off' : c.fx === 'subtle' ? 'subtle' : 'smooth'); root.setAttribute('data-anim-style', c.move);
    set('--anim-k', String({ fast: .6, normal: 1, slow: 1.6 }[c.speed]));
    if (reduced()) root.setAttribute('data-fx', 'off');
    const lb = login && c.login !== 'plain'; root.toggleAttribute('data-login-on', login);
    layer(login ? c.login : c.bg); particles(c.fx === 'off' ? 'off' : c.particles);
    root.toggleAttribute('data-ui-layer', lb || (!login && c.bg !== 'none') || (c.fx !== 'off' && c.particles !== 'off'));
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta && c.theme === 'st-custom') meta.setAttribute('content', c.cBg);
  }
  /** a neighbour hue for two-colour gradients */
  function shift(h) {
    let [r, g, b] = rgb(h).map(x => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let hu = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); hu = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; }
    hu = (hu * 60 + 48) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hu / 60) % 2 - 1)), m = l - c / 2;
    const v = hu < 60 ? [c, x, 0] : hu < 120 ? [x, c, 0] : hu < 180 ? [0, c, x] : hu < 240 ? [0, x, c] : hu < 300 ? [x, 0, c] : [c, 0, x]; return hex(v.map(q => (q + m) * 255));
  }
  window.taskooUi = { theme: () => { const c = active(); return c ? c.theme : ''; }, paint, cfg: active, norm };
  const repaint = () => { painted = ''; if (window.applyUserPrefs) window.applyUserPrefs(); paint(); };

  /* ---- particles: few, 30 fps, paused when the window is hidden ---- */
  let pk = 'off', raf = 0, dots = [], cv = null, lastT = 0;
  function particles(kind) {
    if (reduced()) kind = 'off'; if (kind === pk) return; pk = kind; cancelAnimationFrame(raf); raf = 0;
    if (kind === 'off') { if (cv) cv.remove(); cv = null; dots = []; return; }
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'ui-fx'; const b = document.getElementById('ui-bg'); document.body.insertBefore(cv, b ? b.nextSibling : document.body.firstChild); }
    size(); const n = Math.min(NATIVE ? 22 : 46, Math.round(innerWidth * innerHeight / 22000) + 10);
    dots = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: kind === 'bubbles' ? 5 + Math.random() * 16 : 1.2 + Math.random() * 2.2, vx: (Math.random() - .5) * .0006, vy: kind === 'snow' ? .0006 + Math.random() * .001 : kind === 'bubbles' ? -.0004 - Math.random() * .0008 : (Math.random() - .5) * .0006 }));
    raf = requestAnimationFrame(tick);
  }
  function size() { if (cv) { cv.width = innerWidth; cv.height = innerHeight; cv.style.width = '100%'; cv.style.height = '100%'; } }
  window.addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); raf = 0; if (!document.hidden && cv) raf = requestAnimationFrame(tick); });
  function tick(t) {
    if (!cv || document.hidden) { raf = 0; return; }
    raf = requestAnimationFrame(tick); if (t - lastT < 32) return; lastT = t;
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.clearRect(0, 0, w, h);
    const col = getComputedStyle(root).getPropertyValue('--primary').trim() || '#2563eb'; g.fillStyle = g.strokeStyle = pk === 'snow' && root.getAttribute('data-theme') && lum(toHex(getComputedStyle(root).getPropertyValue('--bg-card'), '#1e293b')) < .35 ? '#ffffff' : col;
    dots.forEach(d => { d.x = (d.x + d.vx + 1) % 1; d.y = (d.y + d.vy + 1) % 1; g.globalAlpha = pk === 'bubbles' ? .16 : .42; g.beginPath(); g.arc(d.x * w, d.y * h, d.r, 0, 6.283); pk === 'bubbles' ? g.stroke() : g.fill(); });
    if (pk === 'net') for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) { const a = dots[i], b = dots[j], q = Math.hypot((a.x - b.x) * w, (a.y - b.y) * h); if (q < 130) { g.globalAlpha = .22 * (1 - q / 130); g.beginPath(); g.moveTo(a.x * w, a.y * h); g.lineTo(b.x * w, b.y * h); g.stroke(); } }
    g.globalAlpha = 1;
  }

  /* ---- ripple, celebration, sounds ---- */
  document.addEventListener('pointerdown', e => {
    const c = active(); if (!c) return; const b = e.target.closest && e.target.closest('.btn,.drawer-item,.bottom-bar button,.st-tabs button'); if (!b || b.disabled) return;
    if (c.tap === 'on') tone('tap', c);
    if (c.fx !== 'ultra' || reduced() || !b.classList.contains('btn')) return;
    const r = b.getBoundingClientRect(); const z = Number(root.style.zoom) || 1; const s = document.createElement('span'); s.className = 'ui-ripple'; const d = Math.max(r.width, r.height) * 2.2 / z;
    s.style.cssText = `width:${d}px;height:${d}px;left:${(e.clientX - r.left) / z}px;top:${(e.clientY - r.top) / z}px`; b.appendChild(s); setTimeout(() => s.remove(), 650);
  }, { passive: true, capture: true });
  function confetti() {
    if (reduced()) return; const box = document.createElement('canvas'); box.className = 'ui-conf'; box.width = innerWidth; box.height = innerHeight; box.style.cssText = 'position:fixed;inset:0;z-index:95;pointer-events:none;width:100%;height:100%'; document.body.appendChild(box);
    const g = box.getContext('2d'); const cols = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', getComputedStyle(root).getPropertyValue('--primary').trim()];
    const ps = Array.from({ length: NATIVE ? 50 : 110 }, () => ({ x: innerWidth / 2, y: innerHeight * .42, vx: (Math.random() - .5) * 15, vy: -Math.random() * 13 - 3, a: Math.random() * 6, c: cols[Math.random() * cols.length | 0], s: 5 + Math.random() * 6 })); const t0 = performance.now();
    (function f(t) { const k = (t - t0) / 1600; if (k >= 1) return box.remove(); g.clearRect(0, 0, box.width, box.height); g.globalAlpha = Math.min(1, 2 - 2 * k); ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .42; p.a += .16; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); g.restore(); }); requestAnimationFrame(f); })(t0);
  }
  let ac = null;
  function tone(kind, c) {
    try { const u = me(); if (u && u.prefs && u.prefs.appSound === false) return; } catch (e) {}
    const pack = { soft: { ok: [[523, 0, .16], [659, .09, .2]], bad: [[220, 0, .22]], tap: [[600, 0, .03]], w: 'sine' }, chime: { ok: [[784, 0, .3], [988, .1, .3], [1319, .2, .5]], bad: [[330, 0, .2], [262, .14, .3]], tap: [[1200, 0, .03]], w: 'triangle' }, digital: { ok: [[880, 0, .07], [1175, .08, .1]], bad: [[196, 0, .1], [165, .12, .16]], tap: [[1500, 0, .02]], w: 'square' } };
    const p = pack[c.sound === 'off' ? 'soft' : c.sound]; const vol = { low: .03, mid: .07, high: .14 }[c.volume] * (p.w === 'square' ? .5 : 1) * (kind === 'tap' ? .5 : 1);
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      p[kind].forEach(([f, at, len]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = p.w; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02); });
    } catch (e) {}
  }
  const _toast = window.showToast;
  window.showToast = function (msg, type) {
    const r = _toast.apply(this, arguments); const c = active();
    if (c) { if (c.sound !== 'off' && type !== 'info') tone(type === 'error' ? 'bad' : 'ok', c); if (c.celebrate === 'on' && type !== 'error' && type !== 'info' && /complet/i.test(String(msg))) confetti(); }
    return r;
  };

  /* ---------------------------------------------------------------------------
     6. THE PAGE
     --------------------------------------------------------------------------- */
  ICONS.palette = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3a9 9 0 1 0 0 18c1.7 0 2.2-1.2 1.6-2.3-.7-1.3.1-2.7 1.6-2.7H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/></svg>';
  window.registerMenuItem({ id: 'theme-studio', label: 'Theme Studio', icon: 'palette', roles: ['Admin', 'Developer'], place: 'side' }, 'users');
  const TABS = [['looks', '⚡ Ready looks'], ['themes', '🎨 Themes'], ['cards', '🧊 Cards & Layout'], ['side', '🧭 Sidebar'], ['bar', '▭ Bottom bar'], ['anim', '✨ Animations'], ['login', '🔐 Login'], ['sound', '🔊 Sound'], ['forms', 'Aa Fonts & Forms'], ['hist', '🕘 History']];
  const ACC = ['#2563eb', '#c8443f', '#059669', '#7c3aed', '#e11d48', '#b45309', '#0e7490', '#4f46e5', '#0f766e', '#1e293b', '#ea580c', '#db2777'];
  const cur = () => draft || start();
  const when = ms => (ms ? fmtIST(ms) + ' IST' : '');
  const row = (k, label, hint) => { const c = cur(); return `<div class="st-row"><b>${label}${hint ? `<div class="hint" style="font-weight:500;">${hint}</div>` : ''}</b><div class="font-seg">${OPT[k].map(([v, l]) => `<button type="button" data-st-set="${k}" data-val="${v}" class="${c[k] === v ? 'on' : ''}"${k === 'font' ? ` style='font-family:${FONTS[v][1]}'` : ''}>${l}</button>`).join('')}</div></div>`; };
  const card = (title, sub, inner) => `<div class="card"><b style="font-size:14px;">${title}</b>${sub ? `<div class="hint" style="margin-top:2px;">${sub}</div>` : ''}<div style="margin-top:8px;">${inner}</div></div>`;
  const themeOf = id => THEMES.find(t => t.id === id) || THEMES[0];
  const mini = (id, acc) => { const [a, b, p] = themeOf(id).sw; const q = acc || p; return `<div class="st-mini" style="background:${a}"><i style="background:${b};border:1px solid ${q}55"></i><div><i style="height:9px;width:70%;background:${q}"></i><i style="height:15px;background:${b};border:1px solid ${q}44"></i><i style="height:9px;width:45%;background:${q}99"></i></div></div>`; };
  function contrastLine(c) {
    const cs = getComputedStyle(root); const p = c.accent || toHex(cs.getPropertyValue('--primary'), '#2563eb'); const r = ratio(p, onColor(p));
    return `<span class="badge ${r >= 4.5 ? 'badge-emerald' : 'badge-amber'}">${r >= 4.5 ? '✓' : '!'} Button text contrast ${r.toFixed(1)} : 1</span>`;
  }
  function tabBody(tab) {
    const c = cur();
    if (tab === 'looks') return card('⚡ Ready looks', 'One tap fills every tab. Change anything after that.', `<div class="st-grid">${LOOKS.map(([n, l], i) => `<button type="button" class="st-look ${same(c, Object.assign({ title: c.title, tagline: c.tagline }, l)) ? 'on' : ''}" data-st-look="${i}">${mini(l.theme, l.accent)}${E(n)}</button>`).join('')}</div>`);
    if (tab === 'themes') {
      const grid = list => `<div class="st-grid">${list.map(t => `<button type="button" class="st-look ${c.theme === t.id ? 'on' : ''}" data-st-set="theme" data-val="${t.id}">${mini(t.id)}${c.theme === t.id ? '✓ ' : ''}${E(t.name)}</button>`).join('')}</div>`;
      return card('🎨 Button & accent colour', 'Used for buttons, links, active items and highlights. Text on it turns dark or white by itself.', `<div class="row" style="gap:9px;flex-wrap:wrap;"><label class="st-pick"><input type="color" data-st-color="accent" value="${c.accent || toHex(getComputedStyle(root).getPropertyValue('--primary'), '#2563eb')}"/>Pick colour <span class="mono">${c.accent || 'theme default'}</span></label>${ACC.map(a => `<button type="button" class="st-sw ${c.accent === a ? 'on' : ''}" style="background:${a}" data-st-set="accent" data-val="${a}" aria-label="Accent ${a}"></button>`).join('')}<button type="button" class="btn btn-ghost" data-st-set="accent" data-val="">↺ Theme default</button>${contrastLine(c)}</div>`)
        + card(`✨ ${PACK.length} studio themes`, '', grid(THEMES.filter(t => t.studio && t.id !== 'st-custom')))
        + card('🖌 My own colours', 'Pick a background and a card colour. Text, borders and shades are worked out to stay readable.', `<div class="row" style="gap:9px;flex-wrap:wrap;"><label class="st-pick"><input type="color" data-st-color="cBg" value="${c.cBg}"/>Background</label><label class="st-pick"><input type="color" data-st-color="cCard" value="${c.cCard}"/>Card</label><button type="button" class="btn ${c.theme === 'st-custom' ? 'btn-primary' : 'btn-ghost'}" data-st-set="theme" data-val="st-custom">${c.theme === 'st-custom' ? '✓ In use' : 'Use my colours'}</button></div>`)
        + card('TASKOO themes', '', grid(THEMES.filter(t => !t.studio)));
    }
    if (tab === 'cards') return card('🧊 Cards & layout', '', row('card', 'Card style') + row('corners', 'Corners') + row('density', 'Spacing') + row('bg', 'Page background') + row('header', 'Top header') + row('btnShape', 'Button shape') + row('btnStyle', 'Button style'));
    if (tab === 'side') return card('🧭 Sidebar', 'Desktop side menu and the phone slide-out menu.', row('nav', 'Desktop menu', 'Rail shows only icons') + row('side', 'Colour') + row('sideActive', 'Open page'));
    if (tab === 'bar') return card('▭ Bottom bar', 'Phones. Choose which pages are on it in Settings › 🧭 Menu.', row('bar', 'Style') + row('barActive', 'Open page') + row('barText', 'Names'));
    if (tab === 'anim') return card('✨ Animations & effects', 'Phones that ask for reduced motion always get none.', row('fx', 'Level', 'Ultra: ripple, spring, lift, stagger') + row('move', 'Page change') + row('speed', 'Speed') + row('particles', 'Particles', 'Behind the page') + row('celebrate', 'Confetti', 'When a task is completed') + '<button type="button" class="btn btn-ghost" data-st-op="demo" style="margin-top:8px;">▶ Play a demo</button>');
    if (tab === 'login') return card('🔐 Login page', 'Seen by everybody before signing in.', row('login', 'Background') + row('loginCard', 'Card') + `<div class="st-row"><b>Title</b><input class="input" data-st-text="title" maxlength="32" placeholder="TASKOO" value="${E(c.title)}"/></div><div class="st-row"><b>Line below</b><input class="input" data-st-text="tagline" maxlength="80" placeholder="Sign in to your task management workspace" value="${E(c.tagline)}"/></div>`
      + `<div class="st-loginprev" style="position:relative;border-radius:16px;overflow:hidden;padding:26px 14px;margin-top:10px;border:1px solid var(--border);background:var(--bg-base);isolation:isolate;"><div class="ui-bgp" data-k="${c.login}" style="position:absolute;inset:0;z-index:-1;"></div><div class="card" style="max-width:260px;margin:auto;text-align:center;"><div class="brand-logo" style="margin:0 auto 8px;">T</div><b data-st-t1>${E(c.title || 'TASKOO')}</b><div class="hint" data-st-t2>${E(c.tagline || 'Sign in to your task management workspace')}</div><div class="btn btn-primary" style="width:100%;margin-top:10px;">Login</div></div></div>`);
    if (tab === 'sound') return card('🔊 Sound', 'Small sounds in the app. The due-task alarm is not changed. A user can still mute them in My Settings › Sound in app.', row('sound', 'Saved / error') + row('tap', 'Button tap') + row('volume', 'Volume') + '<div class="row" style="gap:6px;margin-top:8px;"><button type="button" class="btn btn-ghost" data-st-op="snd-ok">▶ Saved</button><button type="button" class="btn btn-ghost" data-st-op="snd-bad">▶ Error</button><button type="button" class="btn btn-ghost" data-st-op="snd-tap">▶ Tap</button></div>');
    if (tab === 'forms') return card('Aa Fonts & forms', 'Fonts come from each phone or PC, so nothing is downloaded. Font size stays each user\'s own choice.', row('font', 'Font') + row('field', 'Input boxes') + row('label', 'Field names'));
    const a = S().uiStudio, h = Array.isArray(S().uiStudioHist) ? S().uiStudioHist : [];
    return card('🕘 History', 'The last looks applied to all users. "Try" opens one as a preview.', (a && a.on ? `<div class="row-between" style="padding:9px 0;border-bottom:1px solid var(--border-subtle);"><span><b>${E(themeOf(norm(a.cfg).theme).name)}</b> <span class="badge badge-emerald">In use</span><div class="hint">${E(when(a.at))} · ${E(a.by || '')}</div></span></div>` : '')
      + (h.map((x, i) => `<div class="row-between" style="padding:9px 0;border-bottom:1px solid var(--border-subtle);"><span><b>${E(themeOf(norm(x.cfg).theme).name)}</b><div class="hint">${E(when(x.at))} · ${E(x.by || '')}</div></span><button type="button" class="btn btn-ghost" data-st-hist="${i}">👁 Try</button></div>`).join('') || (a && a.on ? '' : '<div class="hint">Nothing applied yet.</div>')));
  }
  function page() {
    const tab = state.stTab || 'looks'; const a = S().uiStudio; const on = !!(a && a.on); const ok = canApply();
    return `<div class="stack" data-no-guard>
      <div class="card row-between" style="gap:12px;flex-wrap:wrap;">
        <div style="min-width:0;flex:1 1 260px;"><b style="font-size:17px;">✨ Theme Studio</b> <span class="badge ${draft ? 'badge-amber' : on ? 'badge-emerald' : 'badge-gray'}">${draft ? 'Preview · not applied' : on ? 'Applied to all' : 'Not in use'}</span>
          <div class="hint" style="margin-top:3px;">${draft ? 'Only you see this, on this device. It reaches everybody after you press Apply.' : on ? `Applied by ${E(a.by || '')} · ${E(when(a.at))}` : 'Change anything below to preview it. Nothing changes for users until you apply.'}</div></div>
        <div class="row" style="gap:6px;flex-wrap:wrap;">${draft ? '<button type="button" class="btn btn-ghost" data-st-op="discard">↶ Discard</button>' : ''}${on && !draft ? '<button type="button" class="btn btn-ghost" data-st-op="stop">Turn off</button>' : ''}<button type="button" class="btn btn-primary" data-st-op="apply" ${ok && draft ? '' : 'disabled'}>🚀 Apply to all users</button></div></div>
      <div class="st-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-st-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="stack" id="st-body">${tabBody(tab)}</div>
      <div class="card"><b style="font-size:13px;">👁 Live preview</b><div class="st-prev" style="margin-top:8px;">
        <div class="stack-sm"><div class="row" style="gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-primary">✓ Save</button><button type="button" class="btn btn-ghost">Cancel</button><span class="badge badge-blue">Active</span></div><div><label class="label">Task name</label><input class="input" value="Shade card approval" readonly/></div></div>
        <div class="task-card"><div class="row-between"><b style="font-size:13px;">LPT-304 · Shade card approval</b><span class="badge badge-amber">Pending</span></div><div class="hint">Due today 06:00 PM · Sales</div><div class="progress-track"><div class="progress-fill" style="width:62%;background:var(--primary);"></div></div></div>
      </div></div></div>`;
  }
  const _active = window.renderActiveScreen;
  window.renderActiveScreen = function () { if (state.screen === 'theme-studio' && me() && canApply()) return page(); return _active.apply(this, arguments); };
  const _title = window.getScreenTitle;
  window.getScreenTitle = function () { return state.screen === 'theme-studio' ? 'Theme Studio' : _title.apply(this, arguments); };

  /* ---- after every render: login words, rail tooltips, preview bar ---- */
  function decorate() {
    const c = active();
    if (state.screen === 'login') {
      if (c && (c.title || c.tagline)) { const box = document.querySelector('.login-screen .brand-logo, #main-stage .brand-logo'); if (box && box.parentElement) { const [t, s] = [...box.parentElement.children].filter(x => x !== box); if (t && c.title) t.textContent = c.title; if (s && c.tagline) s.textContent = c.tagline; } }
    }
    if (c && c.nav === 'rail') document.querySelectorAll('.desk-side .drawer-item').forEach(b => { const s = b.querySelector('.drawer-item-left span'); if (s) { b.title = s.textContent; b.setAttribute('aria-label', s.textContent); } });
    if (c && c.nav === 'rail') { const side = document.querySelector('.desk-side'); if (side) { side.querySelectorAll('.drawer-footer .btn').forEach(b => { b.title = b.textContent.trim(); }); const ver = [...side.children].find(x => /App:/.test(x.textContent) && !x.querySelector('.drawer-item')); if (ver) ver.classList.add('rail-hide'); } }
    let bar = document.getElementById('ui-prevbar');
    if (previewing() && state.screen !== 'theme-studio') {
      if (!bar) { bar = document.createElement('div'); bar.id = 'ui-prevbar'; bar.innerHTML = '<span>👁 Preview · only you</span><button type="button" data-st-op="apply">🚀 Apply</button><button type="button" class="x" data-st-op="back">Edit</button><button type="button" class="x" data-st-op="discard" aria-label="Discard preview">✕</button>'; document.body.appendChild(bar); }
    } else if (bar) bar.remove();
  }
  let seen = '';
  const _render = window.render;
  window.render = function () {
    const stamp = JSON.stringify([S().uiStudio && S().uiStudio.at, S().uiStudio && S().uiStudio.on, state.currentUserId, state.screen === 'login', !!draft]);
    if (stamp !== seen) { seen = stamp; repaint(); }
    if (state.screen === 'login') draft = null;
    const r = _render.apply(this, arguments); try { decorate(); } catch (e) { console.error('studio', e); } return r;
  };
  // a look applied on another device: show it right after the sync, even while a form is open (only colours change, no refresh)
  const _synced = window.onSynced;
  window.onSynced = function () { const r = _synced && _synced.apply(this, arguments); if (!draft) { const a = S().uiStudio; const stamp = JSON.stringify([a && a.at, a && a.on, state.currentUserId, state.screen === 'login', false]); if (stamp !== seen) { seen = stamp; repaint(); } } return r; };

  /* ---------------------------------------------------------------------------
     7. ACTIONS
     --------------------------------------------------------------------------- */
  function change(patch) { if (!canApply()) return; draft = norm(Object.assign({}, cur(), patch)); const a = applied(); if (a && same(a, draft)) draft = null; repaint(); render(); }
  function save(cfg, on, note) {
    const u = me(); const old = S().uiStudio; const now = Date.now();
    if (old && old.on && old.cfg) S().uiStudioHist = [{ cfg: norm(old.cfg), at: old.at, by: old.by }].concat(Array.isArray(S().uiStudioHist) ? S().uiStudioHist : []).slice(0, 8);
    S().uiStudio = { on, cfg: norm(cfg), at: now, by: u.fullName }; draft = null;
    addLog('SETTINGS', note); saveData(); repaint(); render();
    if (window.isSyncConfigured && isSyncConfigured() && window.syncNow) window.syncNow();
  }
  function op(k) {
    const c = cur();
    if (k === 'snd-ok') return tone('ok', c); if (k === 'snd-bad') return tone('bad', c); if (k === 'snd-tap') return tone('tap', c);
    if (k === 'demo') { const s = document.querySelector('.screen-scroll'); if (s && c.fx !== 'off') { s.classList.remove('scr-in'); void s.offsetWidth; s.classList.add('scr-in'); } if (c.celebrate === 'on') confetti(); return showToast('This is how a message looks', 'success'); }
    if (!canApply()) return;
    if (k === 'back') { state.screen = 'theme-studio'; return render(); }
    if (k === 'discard') { draft = null; repaint(); return render(); }
    if (k === 'apply' && draft) return openConfirm('Apply to all users?', 'Every user, phone, desktop and web app gets this look after its next sync. Users cannot change the theme while it is on.', '🚀 Apply', () => { closeModal(); if (!canApply() || !draft) return; save(draft, true, `Theme Studio: look applied to all users (${themeOf(draft.theme).name})`); showToast('Applied to all users ✓', 'success'); });
    if (k === 'stop') return openConfirm('Turn off the common look?', 'Every user goes back to their own theme from My Settings. The look stays in History.', 'Turn off', () => { closeModal(); if (!canApply()) return; save(applied() || start(), false, 'Theme Studio: common look turned off'); showToast('Turned off. Users have their own theme again.', 'success'); });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-st-tab],[data-st-set],[data-st-look],[data-st-hist],[data-st-op]'); if (!b) return;
    stopEv(e); const d = b.dataset;
    if (d.stTab) { state.stTab = d.stTab; return render(); }
    if (d.stOp) return op(d.stOp);
    if (d.stLook !== undefined) { const c = cur(); draft = null; const l = LOOKS[+d.stLook]; if (!l || !canApply()) return; draft = norm(Object.assign({ title: c.title, tagline: c.tagline }, l[1])); const a = applied(); if (a && same(a, draft)) draft = null; repaint(); return render(); }
    if (d.stHist !== undefined) { const h = (S().uiStudioHist || [])[+d.stHist]; if (h) { state.stTab = 'looks'; change(norm(h.cfg)); } return; }
    if (d.stSet) { change({ [d.stSet]: d.val }); if (d.stSet === 'sound' && d.val !== 'off') tone('ok', cur()); }
  }, true);
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.stColor; if (!k) return; e.stopPropagation(); change(k === 'accent' ? { accent: e.target.value } : { [k]: e.target.value, theme: 'st-custom' }); }, true);
  document.addEventListener('input', e => {
    const k = e.target.dataset && e.target.dataset.stText; if (!k || !canApply()) return;
    const was = !!draft; draft = norm(Object.assign({}, cur(), { [k]: e.target.value })); const a = applied(); if (a && same(a, draft)) draft = null; painted = '';
    const t = document.querySelector(k === 'title' ? '[data-st-t1]' : '[data-st-t2]'); if (t) t.textContent = e.target.value || (k === 'title' ? 'TASKOO' : 'Sign in to your task management workspace');
    if (was !== !!draft) { const pos = e.target.selectionStart; repaint(); render(); const n = document.querySelector(`[data-st-text="${k}"]`); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
  }, true);

  /* ---------------------------------------------------------------------------
     8. QUICK SEARCH (Ctrl+K / ⌘K): open any page or task — part of an applied look
     --------------------------------------------------------------------------- */
  function results(q) {
    q = q.trim().toLowerCase(); const out = [];
    window.ambikaPlus.pages().forEach(p => { if ((!window.canSeePage || window.canSeePage(p.id)) && (!q || p.label.toLowerCase().includes(q))) out.push({ t: p.label, s: 'Page', go: () => { state.screen = p.id; } }); });
    if (q.length > 1) getVisibleTasks().filter(t => `${t.TASK_} ${t.TASK} ${t.ASSIGN_TO}`.toLowerCase().includes(q)).slice(0, 12).forEach(t => out.push({ t: `${t.TASK_} · ${t.TASK}`, s: t.STATUS, go: () => { state.selectedTaskId = t.TASK_ID; state.screen = 'details'; } }));
    return out.slice(0, 30);
  }
  function palette() {
    if (document.getElementById('ui-pal')) return; let list = [], i = 0;
    const el = document.createElement('div'); el.id = 'ui-pal'; el.innerHTML = '<div role="dialog" aria-label="Quick search"><input placeholder="🔍 Search a page or task…" aria-label="Search"/><ul></ul></div>'; document.body.appendChild(el);
    const inp = el.querySelector('input'), ul = el.querySelector('ul');
    const draw = () => { list = results(inp.value); i = Math.min(i, Math.max(0, list.length - 1)); ul.innerHTML = list.map((r, k) => `<li data-k="${k}" class="${k === i ? 'on' : ''}"><span>${E(r.t)}</span><small>${E(r.s)}</small></li>`).join('') || '<li><span>Nothing found</span></li>'; const on = ul.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
    const go = r => { if (!r) return; el.remove(); const f = () => { state.quoteDraft = null; state.momDraft = null; r.go(); render(); }; if (window.taskooEditing && window.taskooEditing()) openConfirm('Leave this page?', 'What you typed here is not saved.', 'Leave', () => { closeModal(); f(); }); else f(); };
    inp.addEventListener('input', () => { i = 0; draw(); });
    el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % (list.length || 1); draw(); } else if (e.key === 'Enter') { e.preventDefault(); go(list[i]); } });
    el.addEventListener('click', e => { e.stopPropagation(); if (e.target === el) return el.remove(); const li = e.target.closest('li[data-k]'); if (li) go(list[+li.dataset.k]); });
    draw(); inp.focus();
  }
  window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'k' && active() && me() && state.screen !== 'login' && !document.querySelector('#modal-root .modal-box')) { e.preventDefault(); palette(); } }, true);

  if (document.body) { repaint(); }
})();
