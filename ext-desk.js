/* TASKOO v8.2 — ext-desk.js
   1. Animation effects (Off / Subtle / Smooth, effect + speed from My Settings)
   2. Vibrate on button tap (haptics)
   3. Desktop web app: full-window layout with a fixed side menu (wide screens),
      full-screen phone layout in a phone browser, installable as an app (PWA) when hosted. */
(function () {
  'use strict';
  const NATIVE = !!window.AndroidBridge;
  const root = document.documentElement;

  /* ---------------------------------------------------------------------------
     CSS
     --------------------------------------------------------------------------- */
  const css = `
  :root{--anim-k:1}
  /* ---- animations ---- */
  html[data-anim="off"] *,html[data-anim="off"] *::before,html[data-anim="off"] *::after{animation:none!important;transition:none!important}
  @keyframes scrSlide{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
  @keyframes scrFade{from{opacity:0}to{opacity:1}}
  @keyframes scrZoom{from{opacity:0;transform:scale(.965)}to{opacity:1;transform:none}}
  @keyframes scrRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
  @keyframes cardIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes popIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
  html:not([data-anim="off"]) .scr-in{animation:scrSlide calc(.24s * var(--anim-k)) cubic-bezier(.2,.7,.2,1) both}
  html[data-anim-style="fade"]:not([data-anim="off"]) .scr-in{animation-name:scrFade}
  html[data-anim-style="zoom"]:not([data-anim="off"]) .scr-in{animation-name:scrZoom}
  html[data-anim-style="rise"]:not([data-anim="off"]) .scr-in{animation-name:scrRise}
  html[data-anim="subtle"] .scr-in{animation-duration:calc(.14s * var(--anim-k))!important}
  html[data-anim="smooth"] .scr-in > .card,html[data-anim="smooth"] .scr-in > .stack > .card,html[data-anim="smooth"] .scr-in .task-card{animation:cardIn calc(.32s * var(--anim-k)) cubic-bezier(.2,.7,.2,1) both}
  ${Array.from({ length: 10 }, (_, i) => `html[data-anim="smooth"] .scr-in > .card:nth-child(${i + 1}),html[data-anim="smooth"] .scr-in .task-card:nth-child(${i + 1}){animation-delay:calc(${(i * 0.035).toFixed(3)}s * var(--anim-k))}`).join('\n  ')}
  html[data-anim="smooth"] .modal-box{animation:popIn calc(.22s * var(--anim-k)) cubic-bezier(.2,.8,.2,1) both}
  html[data-anim="smooth"] button,html[data-anim="smooth"] .btn,html[data-anim="smooth"] .task-card{transition:transform calc(.12s * var(--anim-k)) ease,background-color .15s,border-color .15s,box-shadow .15s}
  html[data-anim="smooth"] button:active:not(:disabled),html[data-anim="smooth"] .btn:active,html[data-anim="smooth"] .task-card:active{transform:scale(.965)}
  html[data-anim="smooth"] .task-card:hover{box-shadow:0 6px 18px rgba(0,0,0,.18)}

  .set-row .font-seg{display:inline-flex;flex:none;gap:4px}
  .set-row .font-seg button{flex:none;width:auto;min-width:0;white-space:nowrap;overflow:visible}
  /* ---- phone browser (not the APK): use the whole screen like the app ---- */
  html.webphone .top-preview-bar{display:none}
  html.webphone .main-stage{padding:0;min-height:100vh}
  html.webphone .apk-frame{max-width:none;width:100%;height:100vh;height:100dvh;min-height:0;border:none;border-radius:0;box-shadow:none}
  html.webphone .apk-statusbar{display:none}

  /* ---- desktop ---- */
  html.desk .top-preview-bar{display:none}
  html.desk body{overflow:hidden}
  html.desk .main-stage{padding:0;min-height:100vh;display:block}
  html.desk .apk-frame{max-width:none;max-height:none;width:100%;height:100vh;height:100dvh;min-height:100vh;border:none;border-radius:0;box-shadow:none;
    display:grid;grid-template-columns:252px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;margin:0}
  html.desk .apk-frame.no-side{grid-template-columns:minmax(0,1fr)}
  html.desk .apk-statusbar{display:none}
  html.desk .desk-side{grid-column:1;grid-row:1 / -1;display:flex;flex-direction:column;background:var(--bg-card);border-right:1px solid var(--border);overflow:hidden;height:100vh;height:100dvh;min-height:0}
  html.desk .desk-side .desk-brand{display:flex;align-items:center;gap:10px;padding:14px 14px 6px;flex-shrink:0}
  html.desk .desk-side .desk-brand b{font-size:14px;letter-spacing:.3px}
  html.desk .desk-side .desk-brand small{display:block;font-size:10.5px;color:var(--text-muted);font-weight:600}
  html.desk .desk-side .drawer-head{display:none}
  html.desk .desk-side .drawer-nav{flex:1;overflow-y:auto;min-height:0;padding:4px 8px}
  html.desk .desk-side .drawer-footer{flex-shrink:0;padding:8px 12px 12px;border-top:1px solid var(--border);background:var(--bg-card)}
  html.desk .apk-frame > :not(.desk-side):not(.drawer-backdrop):not(#modal-root){grid-column:-2}
  html.desk .app-header{padding-left:max(20px,calc((100% - 1180px)/2));padding-right:max(20px,calc((100% - 1180px)/2))}
  html.desk .app-header [data-action="open-drawer"]{display:none}
  html.desk .screen-scroll{padding:18px max(20px,calc((100% - 1180px)/2)) 30px}
  html.desk .bottom-bar,html.desk .drawer-backdrop{display:none!important}
  html.desk .desk-narrow{max-width:980px;margin:0 auto}
  html.desk .task-list-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:10px;align-items:start}
  html.desk .task-list-grid > *{margin:0!important}
  html.desk .desk-preview{border:1px solid var(--border);background:var(--bg-input);color:var(--text-muted);border-radius:9px;padding:4px 9px;font-size:11px;font-weight:700;cursor:pointer}
  html.desk .modal-box{max-width:620px}
  /* login: centred card (desktop and wide phone browsers / tablets) */
  html:not(.native) .apk-frame.login-screen .screen-scroll > *{max-width:460px;margin-left:auto;margin-right:auto}
  html.desk .apk-frame.no-side .screen-scroll{display:flex;align-items:center;justify-content:center}
  html.desk .apk-frame.no-side .screen-scroll > *{width:100%;max-width:440px;min-height:0!important;height:auto!important}
  `;
  const st = document.createElement('style'); st.id = 'ext-desk-css'; st.textContent = css;
  document.head.appendChild(st);

  /* ---------------------------------------------------------------------------
     1. HAPTICS — small buzz on taps (My Settings › Vibration)
     --------------------------------------------------------------------------- */
  function prefs() { try { return window.userPrefs ? window.userPrefs() : {}; } catch (e) { return {}; } }
  function buzz(force) {
    const p = prefs();
    if (!force && (p.haptics === false || state.screen === 'login')) return;
    const lvl = p.hapticLevel || 'light';
    const ms = (window.ambikaVib && window.ambikaVib.haptic[lvl]) || 10;
    try {
      if (NATIVE && typeof AndroidBridge.haptic === 'function') AndroidBridge.haptic(ms, lvl === 'strong' ? 255 : lvl === 'medium' ? 150 : 70);
      else if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }
  window.ambikaHaptic = buzz;
  let lastBuzz = 0;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('button:not(:disabled), [data-action], a.btn, .drawer-item, .switch, input[type=checkbox]');
    if (!el) return;
    const now = Date.now(); if (now - lastBuzz < 60) return; lastBuzz = now;
    buzz(false);
  }, true);

  /* ---------------------------------------------------------------------------
     2. DESKTOP / PHONE-BROWSER LAYOUT
     --------------------------------------------------------------------------- */
  const PREVIEW_KEY = 'ambika_preview_mode';
  function wide() { return window.innerWidth >= 900; }
  // Developer can switch back to the phone preview; everyone else gets the real app layout
  function initialMode() {
    if (NATIVE) return 'apk';
    let saved = ''; try { saved = localStorage.getItem(PREVIEW_KEY) || ''; } catch (e) {}
    if (/[?&]preview=1/.test(location.search)) saved = 'apk';
    if (saved === 'apk' || saved === 'overview') return saved;
    return 'desk';
  }
  if (!NATIVE) state.viewMode = initialMode();
  window.addEventListener('DOMContentLoaded', () => { if (!NATIVE && state.viewMode !== 'apk' && state.viewMode !== 'overview') state.viewMode = 'desk'; });

  let lastScreen = null, lastTask = null;
  const baseRender = window.render;
  window.render = function () {
    if (state.viewMode === 'full') state.viewMode = 'desk';
    const desk = !NATIVE && state.viewMode === 'desk';
    const big = desk && wide();
    root.classList.toggle('desk', big);
    root.classList.toggle('webphone', desk && !big);
    if (desk) state.viewMode = 'apk';
    let out;
    try { out = baseRender.apply(this, arguments); }
    finally { if (desk) state.viewMode = 'desk'; }
    const frame = document.querySelector('#main-stage .apk-frame');
    if (frame) {
      frame.classList.toggle('login-screen', state.screen === 'login');
      if (big) decorateDesk(frame);
      // screen-change animation (only when the screen or the open task changes)
      const sc = frame.querySelector('.screen-scroll');
      const key = state.screen + '|' + (state.screen === 'details' ? state.selectedTaskId : '');
      if (sc && lastScreen !== null && key !== lastScreen && !root.hasAttribute('data-anim-skip')) sc.classList.add('scr-in');
      lastScreen = key;
    }
    if (!desk) addDeskButton();
    return out;
  };

  function decorateDesk(frame) {
    const login = state.screen === 'login';
    frame.classList.toggle('no-side', login);
    if (login) return;
    const side = document.createElement('aside');
    side.className = 'desk-side';
    const canAdd = typeof hasPerm === 'function' ? hasPerm('ADD') : true;
    side.innerHTML = `<div class="desk-brand"><div class="brand-logo">T</div><div><b>TASKOO</b><small>Task Management v${window.APP_VERSION || ''}</small></div></div>`
      + (canAdd ? `<div style="padding:6px 12px 4px;"><button type="button" data-action="go-screen" data-screen="add-task" class="btn btn-primary" style="width:100%;justify-content:center;padding:8px 10px;font-size:12px;">＋ Add New Task</button></div>` : '')
      + window.renderSideMenuContent();
    frame.insertBefore(side, frame.firstChild);
    // readable width for forms & card screens; wide grid for task list & dashboard
    const sc = frame.querySelector('.screen-scroll');
    if (sc && !['tasks', 'dashboard', 'login'].includes(state.screen)) Array.from(sc.children).forEach(c => c.classList.add('desk-narrow'));
    if (sc && state.screen === 'tasks') {
      const cards = sc.querySelectorAll('.task-card');
      if (cards.length > 1) {
        const parent = cards[0].parentElement;
        if (parent && parent !== sc && Array.from(parent.children).filter(c => c.classList.contains('task-card')).length === cards.length) parent.classList.add('task-list-grid');
      }
    }
    const right = frame.querySelector('.app-header-right');
    if (right && window.electronAPI && !right.querySelector('[data-desk-tray]')) {
      right.insertAdjacentHTML('beforeend', '<button type="button" class="desk-preview" data-action="minimize-to-tray" data-desk-tray title="Minimize to Windows System Tray (keep running in background)" style="color:#10B981;border-color:rgba(16,185,129,.35);">↓ Tray</button>');
    }
    if (right && !right.querySelector('[data-desk-logout]')) {
      right.insertAdjacentHTML('beforeend', '<button type="button" class="desk-preview" data-action="logout" data-desk-logout title="Logout / Switch Account" style="color:#F87171;border-color:rgba(248,113,113,.35);">↪ Logout</button>');
    }
    if (right && getCurrentUser().role === 'Developer' && !right.querySelector('.desk-preview:not([data-desk-logout])')) {
      right.insertAdjacentHTML('afterbegin', '<button type="button" class="desk-preview" data-action="desk-preview" title="Phone (APK) preview">📱 Mobile View</button>');
    }
  }

  // In the phone preview top bar: replace "Full Screen" with "Desktop app"
  function addDeskButton() {
    const full = document.querySelector('#top-bar [data-mode="full"]');
    if (full) { full.setAttribute('data-mode', 'desk'); full.lastChild && (full.lastChild.textContent = ' Desktop app'); }
  }

  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-action="desk-preview"], [data-action="set-mode"]');
    if (!el) return;
    if (el.dataset.action === 'desk-preview') {
      e.preventDefault(); e.stopPropagation();
      state.viewMode = 'apk'; try { localStorage.setItem(PREVIEW_KEY, 'apk'); } catch (er) {}
      render(); return;
    }
    const m = el.dataset.mode;
    try { localStorage.setItem(PREVIEW_KEY, m === 'desk' || m === 'full' ? '' : m); } catch (er) {}
  }, true);

  let rz = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { if (state.viewMode === 'desk' && root.classList.contains('desk') !== wide()) { root.setAttribute('data-anim-skip', ''); render(); root.removeAttribute('data-anim-skip'); } }, 150);
  });

  /* ---------------------------------------------------------------------------
     3. INSTALL AS DESKTOP APP (PWA) — only when served from a website (https / localhost)
     --------------------------------------------------------------------------- */
  if (!NATIVE && /^https?:$/.test(location.protocol)) {
    const add = (tag, attrs) => { const el = document.createElement(tag); Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k])); document.head.appendChild(el); };
    if (!document.querySelector('link[rel="manifest"]')) add('link', { rel: 'manifest', href: 'manifest.webmanifest' });
    if (!document.querySelector('link[rel="apple-touch-icon"]')) add('link', { rel: 'apple-touch-icon', href: 'icon-192.png' });
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
    }
    let deferred = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; window.ambikaCanInstall = true; if (state.screen === 'my-settings' || state.screen === 'app-settings') render(); });
    window.ambikaInstall = function () {
      if (!deferred) { showToast('Use the browser menu › "Install TASKOO" (Chrome / Edge)', 'info'); return; }
      deferred.prompt(); deferred.userChoice.finally(() => { deferred = null; window.ambikaCanInstall = false; });
    };
    window.addEventListener('appinstalled', () => showToast('TASKOO installed as a desktop app ✓', 'success'));
  }
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-action="install-app"]');
    if (!el) return; e.preventDefault(); e.stopPropagation();
    if (window.ambikaInstall) window.ambikaInstall(); else showToast('Open the hosted web app link in Chrome or Edge to install it.', 'info');
  }, true);

  /* 3b. HIGHLIGHT ANIMATIONS: Pending, In Progress, Due/Overdue, Notifications & Bell */
  (function injectStatusAnimations() {
    if (document.getElementById('taskoo-anim-css')) return;
    const st = document.createElement('style');
    st.id = 'taskoo-anim-css';
    st.textContent = `
      
  #taskoo-alarm-overlay{position:fixed;inset:0;z-index:9999;background:rgba(7,11,22,0.92);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;animation:tkFadeIn .25s ease}
  #taskoo-alarm-overlay::before{content:'';position:fixed;inset:-30%;background:radial-gradient(circle,rgba(239,68,68,.24),transparent 58%);animation:tkBreathe 1.8s ease-in-out infinite;pointer-events:none}
  .tk-alarm-card{position:relative;width:100%;max-width:410px;background:var(--bg-card,#111827);border:1px solid rgba(239,68,68,.45);border-radius:22px;padding:18px;box-shadow:0 24px 64px rgba(0,0,0,.6);animation:tkPopIn .4s cubic-bezier(.2,1.2,.3,1)}
  .tk-alarm-head{display:flex;align-items:center;gap:12px}
  .tk-ring-bell{position:relative;width:48px;height:48px;display:flex;align-items:center;justify-content:center;font-size:28px;flex:none;animation:tkBellShake 0.9s ease-in-out infinite;transform-origin:50% 15%}
  .tk-ring-bell::before,.tk-ring-bell::after{content:'';position:absolute;top:10px;width:10px;height:26px;border:3px solid #EF4444;border-radius:50%;animation:tkWave 1s ease-in-out infinite}
  .tk-ring-bell::before{left:-2px;border-right:0;border-top-color:transparent;border-bottom-color:transparent}
  .tk-ring-bell::after{right:-2px;border-left:0;border-top-color:transparent;border-bottom-color:transparent}
  .tk-alarm-timer{margin-left:auto;background:rgba(239,68,68,.15);border:1px solid rgba(239,68,68,.4);color:#FCA5A5;border-radius:999px;padding:4px 11px;font-size:12.5px;font-weight:800;font-variant-numeric:tabular-nums}
  .tk-alarm-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
  .tk-alarm-open{grid-column:1/-1;background:linear-gradient(135deg,#2563EB,#3B82F6);color:#fff;border:0;border-radius:999px;padding:13px;font-size:14px;font-weight:800;cursor:pointer;animation:tkGlowB 1.8s ease-in-out infinite}
  .tk-alarm-btn{border-radius:999px;padding:11px 10px;font-size:12.5px;font-weight:700;cursor:pointer;border:1px solid var(--border);background:var(--bg-input);color:var(--text)}
  @keyframes tkBellShake{0%,100%{transform:rotate(0)}15%{transform:rotate(16deg)}30%{transform:rotate(-14deg)}45%{transform:rotate(10deg)}60%{transform:rotate(-8deg)}75%{transform:rotate(4deg)}}
  @keyframes tkWave{0%,100%{opacity:.25;transform:scale(.9)}50%{opacity:1;transform:scale(1.12)}}
  @keyframes tkBreathe{0%,100%{transform:scale(.85);opacity:.45}50%{transform:scale(1.1);opacity:1}}
  @keyframes tkPopIn{from{opacity:0;transform:scale(.84) translateY(24px)}to{opacity:1;transform:none}}
  @keyframes tkFadeIn{from{opacity:0}to{opacity:1}}
  @keyframes tkGlowB{0%,100%{box-shadow:0 0 0 0 rgba(59,130,246,.55)}50%{box-shadow:0 0 0 10px rgba(59,130,246,0)}}

      @keyframes pulsePending {
        0%, 100% { box-shadow: 0 0 0 0 rgba(245,158,11,0.45); filter: brightness(1); }
        50% { box-shadow: 0 0 10px 2px rgba(245,158,11,0.35); filter: brightness(1.18); }
      }
      @keyframes pulseProgress {
        0%, 100% { box-shadow: 0 0 0 0 rgba(59,130,246,0.45); filter: brightness(1); }
        50% { box-shadow: 0 0 10px 2px rgba(59,130,246,0.4); filter: brightness(1.18); }
      }
      @keyframes pulseOverdue {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.55); transform: scale(1); }
        50% { box-shadow: 0 0 12px 2px rgba(239,68,68,0.45); transform: scale(1.03); }
      }
      @keyframes bellSwing {
        0%, 75%, 100% { transform: rotate(0deg); }
        80% { transform: rotate(14deg); }
        85% { transform: rotate(-12deg); }
        90% { transform: rotate(8deg); }
        95% { transform: rotate(-6deg); }
      }
      @keyframes notifSlideIn {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes textGlowDue {
        0%, 100% { color: #F87171; }
        50% { color: #FCA5A5; text-shadow: 0 0 8px rgba(239,68,68,0.5); }
      }
      .badge-amber, .anim-pending {
        animation: pulsePending 2.2s ease-in-out infinite;
        font-weight: 800 !important;
      }
      .badge-blue {
        animation: pulseProgress 2.4s ease-in-out infinite;
        font-weight: 800 !important;
      }
      .badge-red {
        animation: pulseOverdue 1.7s ease-in-out infinite;
        font-weight: 800 !important;
      }
      .lv-row.over {
        border-left: 3px solid #EF4444 !important;
        background: linear-gradient(90deg, rgba(239,68,68,0.10), transparent 65%);
      }
      .notif-item { animation: notifSlideIn .28s ease-out; transition: transform .15s ease; }
      .notif-item:active { transform: scale(0.985); }
      .notif-due {
        border-left: 3.5px solid #EF4444 !important;
        background: rgba(239,68,68,0.12) !important;
        animation: pulseOverdue 2s ease-in-out infinite;
      }
      .notif-appr {
        border-left: 3.5px solid #F59E0B !important;
        background: rgba(245,158,11,0.12) !important;
        animation: pulsePending 2.2s ease-in-out infinite;
      }
      .notif-done {
        border-left: 3.5px solid #10B981 !important;
        background: rgba(16,185,129,0.11) !important;
      }
      .notif-new {
        border-left: 3.5px solid #3B82F6 !important;
        background: rgba(59,130,246,0.11) !important;
        animation: pulseProgress 2.4s ease-in-out infinite;
      }
      .txt-due-pulse { animation: textGlowDue 1.6s ease-in-out infinite; }
      .bell-btn:has(.bell-dot) svg, .bell-btn:has(.bell-badge) svg, [data-screen="notifications"]:has(.badge) svg {
        transform-origin: top center;
        animation: bellSwing 3s ease-in-out infinite;
      }
      .btn:active, .card[data-action]:active { transform: scale(0.97); transition: transform .1s ease; }
      .anim-card { animation: notifSlideIn .22s ease-out; }
    `;
    document.head.appendChild(st);
  })();

  /* 4. SCROLL & ACCORDION PRESERVATION across same-screen re-renders */
  let _lastRenderKey = '';
  const _outerRender = window.render;
  window.render = function () {
    const key = [state.screen, state.selectedTaskId || '', state.settingsTab || '', state.tmTab || '', state.tmUser || '', state.tmDetTab || ''].join('|');
    const sameView = key === _lastRenderKey;
    const sc0 = document.querySelector('.screen-scroll');
    const prevScroll = sameView && sc0 ? sc0.scrollTop : 0;
    const winScroll = sameView ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
    const mod0 = document.querySelector('#modal-root .modal-body');
    const prevModScroll = mod0 ? mod0.scrollTop : 0;
    const openDetails = new Set();
    if (sameView) {
      document.querySelectorAll('.screen-scroll details').forEach((d, idx) => {
        if (d.open) openDetails.add(idx);
      });
    }
    const res = _outerRender.apply(this, arguments);
    _lastRenderKey = key;
    if (sameView) {
      if (openDetails.size) {
        document.querySelectorAll('.screen-scroll details').forEach((d, idx) => {
          if (openDetails.has(idx)) d.open = true;
        });
      }
      const restore = () => {
        const sc1 = document.querySelector('.screen-scroll');
        if (sc1 && prevScroll > 0) sc1.scrollTop = prevScroll;
        if (winScroll > 0) window.scrollTo(0, winScroll);
        const mod1 = document.querySelector('#modal-root .modal-body');
        if (mod1 && prevModScroll > 0) mod1.scrollTop = prevModScroll;
      };
      restore();
      requestAnimationFrame(restore);
    }
    return res;
  };
})();
