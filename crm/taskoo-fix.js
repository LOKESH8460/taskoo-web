/* TASKOO CRM — fix layer v11.167.0-F2.
 * Loaded after the app. It only wraps existing functions; it never changes saved data except
 * removing HTML tags from user names (stored XSS fix). Safe to load twice. */
(function () {
  'use strict';
  if (window.__taskooFixF2) return;
  window.__taskooFixF2 = true;
  var FIX = 'F2';
  window.TASKOO_FIX_LEVEL = FIX;

  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isNativeAndroid = !!window.AndroidBridge;

  /* ---------- 1. Stored XSS: a user's full name with HTML ran as code in Settings → Users. ---------- */
  // The app keeps its data in a global `let state` (not window.state): read it through the global scope.
  function appState() { try { return (0, eval)('typeof state !== "undefined" ? state : null'); } catch (e) { return null; } }
  var TAG_RE = /[<>]/;
  function cleanText(v) { return typeof v === 'string' && TAG_RE.test(v) ? v.replace(/<[^>]*>?/g, '').replace(/[<>]/g, '') : v; }
  function cleanUsers() {
    try {
      var st = appState();
      if (!st || !Array.isArray(st.salespersons)) return;
      st.salespersons.forEach(function (u) {
        if (!u) return;
        ['fullName', 'username', 'department', 'segment', 'region', 'reportsTo', 'role'].forEach(function (k) { u[k] = cleanText(u[k]); });
      });
    } catch (e) {}
  }
  function wrap(name, before, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__tkWrapped) return;
    var w = function () {
      if (before) try { before.apply(this, arguments); } catch (e) {}
      var r = orig.apply(this, arguments);
      if (after) try { after.apply(this, arguments); } catch (e) {}
      return r;
    };
    w.__tkWrapped = true;
    try { Object.keys(orig).forEach(function (k) { w[k] = orig[k]; }); } catch (e) {}
    window[name] = w;
  }
  ['navigate', 'renderAll', 'render', 'renderSettings'].forEach(function (n) { wrap(n, cleanUsers, scheduleFix); });
  wrap('saveState', cleanUsers, null);
  cleanUsers();

  /* ---------- 2. Contrast guard: dark-theme accent colours drawn on light surfaces. ---------- */
  function parse(c) { var m = String(c).match(/[\d.]+/g); return m ? m.map(Number) : null; }
  function lum(rgb) { return rgb.slice(0, 3).reduce(function (a, v, i) { v /= 255; v = v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); return a + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function bgOf(el) {
    while (el && el.nodeType === 1) {
      var st = getComputedStyle(el);
      if (st.backgroundImage && st.backgroundImage !== 'none') return null; // gradient / picture: colour unknown, leave it
      var c = parse(st.backgroundColor);
      if (c && (c.length < 4 || c[3] > 0.85)) return c;
      el = el.parentElement;
    }
    return null;
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function fixContrast(root) {
    var n = 0;
    var list = (root || document).querySelectorAll('span,button,label,a,td,th,p,small,strong,b,div,h1,h2,h3,h4');
    for (var i = 0; i < list.length && n < 900; i++) {
      var el = list[i];
      if (!el.offsetParent) continue;
      var hasText = false;
      for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.textContent.trim().length > 1) { hasText = true; break; }
      if (!hasText) continue;
      n++;
      var cs = getComputedStyle(el);
      var fg = parse(cs.color), bg = bgOf(el);
      if (!fg || !bg || (fg.length > 3 && fg[3] < 0.4)) continue;
      if (el.__tkC === bg.join(',')) continue; // already fixed for this background
      if (ratio(fg, bg) >= 3.2) continue;
      // Move the text colour toward black (light surface) or white (dark surface) until it reads well.
      var light = ratio([0, 0, 0], bg) >= ratio([255, 255, 255], bg), f = fg.slice(0, 3); // go toward whichever extreme reads better
      for (var k = 0; k < 12 && ratio(f, bg) < 4.5; k++) f = f.map(function (v) { return light ? Math.round(v * 0.82) : Math.round(v + (255 - v) * 0.22); });
      el.style.setProperty('color', 'rgb(' + f.join(',') + ')', 'important');
      el.__tkC = bg.join(',');
    }
  }

  /* ---------- 3. Login suggestion panel showing only "No matches". ---------- */
  function fixLoginPanel() {
    document.querySelectorAll('.ui-dl-panel').forEach(function (p) {
      var onlyEmpty = p.children.length === 1 && p.firstElementChild && p.firstElementChild.classList.contains('ui-dl-empty');
      p.classList.toggle('tk-only-empty', !!onlyEmpty);
    });
    document.documentElement.classList.add('tk-dl-hide-empty');
  }

  /* ---------- 4. Left-over "Ambika CRM" product name in TASKOO screens. ---------- */
  function fixBrand(root) {
    var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null);
    var t;
    while ((t = w.nextNode())) {
      if (t.nodeValue.indexOf('Ambika CRM') >= 0 || t.nodeValue.indexOf('Ambika Sales CRM') >= 0) {
        t.nodeValue = t.nodeValue.replace(/Ambika Sales CRM|Ambika CRM/g, 'TASKOO CRM');
      }
    }
  }

  var fixT = 0;
  function scheduleFix() {
    if (fixT) return;
    fixT = setTimeout(function () {
      fixT = 0;
      try { fixLoginPanel(); } catch (e) {}
      try { fixBrand(); } catch (e) {}
      try { fixContrast(); } catch (e) {}
    }, 250);
  }
  new MutationObserver(scheduleFix).observe(document.documentElement, { childList: true, subtree: true });
  scheduleFix();

  /* ---------- 5. Sound: Safari / iOS start every AudioContext "suspended" until a tap. ---------- */
  var contexts = [];
  ['AudioContext', 'webkitAudioContext'].forEach(function (n) {
    var AC = window[n];
    if (typeof AC !== 'function' || AC.__tk) return;
    var W = function () { var c = new (Function.prototype.bind.apply(AC, [null].concat([].slice.call(arguments))))(); contexts.push(c); if (contexts.length > 8) contexts.shift(); return c; };
    W.prototype = AC.prototype; W.__tk = true;
    window[n] = W;
  });
  function unlock() { contexts.forEach(function (c) { if (c.state === 'suspended') try { c.resume(); } catch (e) {} }); }
  ['touchend', 'pointerup', 'keydown'].forEach(function (e) { document.addEventListener(e, unlock, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) unlock(); });
  // iPhone has no vibration motor API: make sure calls never throw.
  if (!navigator.vibrate) try { navigator.vibrate = function () { return false; }; } catch (e) {}

  /* ---------- 6. Notifications through the service worker (needed on iPhone, Android Chrome PWA). ---------- */
  var swReg = null;
  if ('serviceWorker' in navigator && !isNativeAndroid && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(function (r) { swReg = r; }).catch(function () {});
    navigator.serviceWorker.ready.then(function (r) { swReg = r; }).catch(function () {});
  }
  var NativeN = window.Notification;
  if (NativeN && !isNativeAndroid) {
    var ctorWorks = true;
    if (isIOS) ctorWorks = false; // iOS web apps only show notifications from the service worker
    var Shim = function (title, opts) {
      opts = opts || {};
      if (ctorWorks) { try { return new NativeN(title, opts); } catch (e) { ctorWorks = false; } }
      if (NativeN.permission === 'granted' && swReg && swReg.showNotification) {
        swReg.showNotification(title, Object.assign({ icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }, opts)).catch(function () {});
      }
      return { close: function () {}, addEventListener: function () {}, onclick: null };
    };
    Object.defineProperty(Shim, 'permission', { get: function () { return NativeN.permission; } });
    Shim.requestPermission = function (cb) {
      var p = NativeN.requestPermission ? NativeN.requestPermission() : Promise.resolve(NativeN.permission);
      if (p && p.then) return p.then(function (x) { if (cb) cb(x); return x; });
      return Promise.resolve(p);
    };
    window.Notification = Shim;
  }

  /* ---------- 7. iPhone: ask for notification permission from a tap (Safari refuses it otherwise). ---------- */
  if (isIOS && NativeN && NativeN.permission === 'default' && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) {
    var asked = false;
    document.addEventListener('touchend', function () {
      if (asked) return; asked = true;
      try { NativeN.requestPermission(); } catch (e) {}
    }, { once: true, passive: true });
  }

  /* ---------- 8. CSV / Excel formula injection (F2): a party name like =HYPERLINK("http://...") ran as a
   * formula when the export was opened in Excel. Cells starting with = + @ (or - that is not a number) get a
   * leading apostrophe, so Excel shows them as text. Real numbers such as -5 or 12.50 are not touched. ---------- */
  var DANGER = /^[=+@\t\r]|^-(?![\d.,\s]*$)/;
  var NUM = /^[-+]?[\d,]*\.?\d+%?$/;
  function safeCell(v) { return (v && DANGER.test(v) && !NUM.test(v)) ? "'" + v : v; }
  function fixCsv(text) {
    var out = '', i = 0, n = text.length, field = '', inQ = false, wasQ = false, atStart = true;
    function flush(endCh) {
      var fixed = safeCell(field);
      out += (wasQ || fixed !== field) ? '"' + fixed.replace(/"/g, '""') + '"' : fixed;
      out += endCh; field = ''; inQ = false; wasQ = false; atStart = true;
    }
    while (i < n) {
      var ch = text.charAt(i);
      if (inQ) {
        if (ch === '"') { if (text.charAt(i + 1) === '"') { field += '"'; i += 2; } else { inQ = false; i++; } continue; }
        field += ch; i++; continue;
      }
      if (atStart && ch === '\ufeff') { out += ch; i++; continue; }
      if (atStart && ch === '"') { inQ = true; wasQ = true; atStart = false; i++; continue; }
      atStart = false;
      if (ch === ',') { flush(','); i++; continue; }
      if (ch === '\r' && text.charAt(i + 1) === '\n') { flush('\r\n'); i += 2; continue; }
      if (ch === '\n') { flush('\n'); i++; continue; }
      field += ch; i++;
    }
    if (field !== '' || wasQ) flush('');
    return out;
  }
  function fixHtmlXls(html) {
    return html.replace(/(<t[dh]\b[^>]*>)(\s*)([^<]*)/gi, function (m, tag, sp, txt) {
      var t = txt.replace(/&amp;/g, '&').replace(/&#43;/g, '+').replace(/&#61;/g, '=');
      if (!(DANGER.test(t) && !NUM.test(t))) return m;
      var tag2 = /mso-number-format/i.test(tag) ? tag : tag.replace(/>$/, ' style="mso-number-format:\'\\@\'">').replace(/style="([^"]*)" style="/, 'style="$1;');
      return tag2 + sp + "'" + txt;
    });
  }
  var NativeBlob = window.Blob;
  if (NativeBlob && !NativeBlob.__tk) {
    var TkBlob = function (parts, opts) {
      try {
        var type = String((opts && opts.type) || '').toLowerCase();
        if (Array.isArray(parts) && parts.length && parts.every(function (x) { return typeof x === 'string'; })) {
          if (/csv/.test(type)) parts = [fixCsv(parts.join(''))];
          else if (/excel|ms-excel|spreadsheetml/.test(type) && /<t[dh]\b/i.test(parts.join(''))) parts = [fixHtmlXls(parts.join(''))];
        }
      } catch (e) {}
      return new NativeBlob(parts, opts);
    };
    TkBlob.prototype = NativeBlob.prototype; TkBlob.__tk = true;
    window.Blob = TkBlob;
  }

  /* ---------- 9. Slow network (2G / GPRS): give the big first sync enough time. ----------
     A full "pull" for Admin / Accounts can be several MB. The app gives it 90 s; on GPRS that is not
     enough, so the pull failed, started again from zero and failed again (data used every time).
     After one timed-out call, or when the phone reports a 2G line, calls get up to 5 minutes for 30 minutes. */
  (function () {
    if (typeof window.apiCall !== 'function' || window.apiCall.__tkSlow) return;
    var orig = window.apiCall, slowUntil = 0;
    function slowNet() {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      return (c && /2g$/.test(String(c.effectiveType || ''))) || Date.now() < slowUntil;
    }
    var w = function (action, body, timeout) {
      var t = timeout || 65000;
      if (slowNet()) t = Math.max(t, action === 'pull' || action === 'pull_all' ? 300000 : 150000);
      return orig.call(this, action, body || {}, t).catch(function (e) {
        if (e && (e.name === 'AbortError' || /abort/i.test(String(e.message || '')))) slowUntil = Date.now() + 30 * 60000;
        throw e;
      });
    };
    w.__tkSlow = true;
    window.apiCall = w;
  })();
})();
