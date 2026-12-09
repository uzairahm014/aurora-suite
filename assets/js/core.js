/* ============================================================
   Aurora core — state, router, UI primitives, cert vault, signer API
   Classic script (no modules) so index.html runs from file:// too.
   ============================================================ */
(function () {
  'use strict';
  const A = (window.A = window.A || {});
  A.version = '2.0.0';
  A.build = '2026.12.09';

  /* ---------------------------------------------------------- dom */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  A.$ = $; A.$$ = $$;
  A.h = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  A.b64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin);
  };
  A.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);
  A.uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

  /* Matches the signer's fingerprint format: SHA-256 hex, first 32 chars. */
  A.fingerprint = async function (buf) {
    if (!crypto || !crypto.subtle) return null;
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  };

  /* ---------------------------------------------------------- icons */
  const P = {
    overview: '<path d="M4 13h6V4H4v9Zm10 7h6v-9h-6v9ZM4 20h6v-4H4v4Zm10-11h6V4h-6v5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    sign: '<path d="M4 17.5c3.5.6 5.2-9.6 8.2-9.6 2 0 1.5 5.2 3.4 5.2 1.3 0 1.9-2.6 4.4-2.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M4 20.5h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    store: '<path d="M5 9h14l-1 11H6L5 9Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    cert: '<path d="M7 3.5h7l4 4V17a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m9 12.5 2 2 3.6-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 6.5h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    jailbreak: '<path d="M12 3.5 5 6.5v5c0 4.3 3 8 7 9 4-1 7-4.7 7-9v-5l-7-3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 8v4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="15.7" r=".9" fill="currentColor"/>',
    settings: '<circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 3.5v2M12 18.5v2M20.5 12h-2M5.5 12h-2M17.9 6.1l-1.4 1.4M7.5 16.5l-1.4 1.4M17.9 17.9l-1.4-1.4M7.5 7.5 6.1 6.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    search: '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    upload: '<path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    download: '<path d="M12 4v12m0 0 4.5-4.5M12 16l-4.5-4.5M4 18v1.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    alert: '<path d="M12 4.5 21 20H3l9-15.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 10v4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.1" r="1" fill="currentColor"/>',
    shield: '<path d="M12 3.5 5 6.5v5c0 4.3 3 8 7 9 4-1 7-4.7 7-9v-5l-7-3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    key: '<circle cx="8.5" cy="12" r="3.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 12h8m-3 0v3m-2.5-3v2.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    device: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10.5 18.4h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M8 5.5 18.5 12 8 18.5v-13Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    pause: '<path d="M9 5.5v13M15 5.5v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    star: '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8L12 3.6Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    battery: '<rect x="2.5" y="8" width="16" height="8" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M20.5 10.5v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="4.5" y="10" width="8" height="4" rx="1" fill="currentColor"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2A1.8 1.8 0 0 0 9.2 21h5.6a1.8 1.8 0 0 0 1.8-1.8L17.5 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    edit: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17l-1 3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m14.5 6.5 3 3" stroke="currentColor" stroke-width="1.7"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="10" r="1.6" fill="currentColor"/><path d="m4.5 17 4.6-4.3 3.4 3 2.8-2.4 4.2 3.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    link: '<path d="M10 13.8a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.4 6.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M14 10.2a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.2-1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    external: '<path d="M14 4.5h5.5V10M19 5 11 13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 14.5v4a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    chevron: '<path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    rocket: '<path d="M13.5 4.5c3.4-.5 6 2.1 5.5 5.5-.4 2.7-4.3 6.6-7 8.2l-3.7-3.7c1.6-2.7 5.5-6.6 8.2-8.2l-3 -1.8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 15.5c-1.6.6-2.5 2-2.5 4 2 0 3.4-.9 4-2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.8-1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    wifi: '<path d="M4 9.5a12 12 0 0 1 16 0M7 13a8 8 0 0 1 10 0M10 16.4a3.6 3.6 0 0 1 4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/>',
    clock: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    folder: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.8l1.7 2h7.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-9Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    code: '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5l-3 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    sparkles: '<path d="M12 3.5 13.6 9 19 10.6 13.6 12.2 12 17.7 10.4 12.2 5 10.6 10.4 9 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 16.5 18.8 19l2.5.8-2.5.8L18 23l-.8-2.4-2.5-.8 2.5-.8.8-2.5Z" fill="currentColor"/>',
    apple: '<path d="M15.9 12.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.7-3.1.7-.6 0-1.6-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.2 1 8.2.7 1 1.5 2.1 2.6 2 1-.1 1.4-.7 2.7-.7s1.6.7 2.7.6c1.1 0 1.9-1 2.6-2 .8-1.1 1.1-2.2 1.2-2.3-.1 0-2.4-.9-2.4-3.1ZM13.9 6.3c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.6-1.1 1.7-.9 2.6 1 .1 2-.5 2.6-1.2Z" fill="currentColor"/>',
    windows: '<path d="M4 6.2 10.6 5v6.1H4V6.2Zm7.7-1.4L20.5 3.5v7.6h-8.8V4.8ZM4 12.4h6.6v6.2L4 17.4v-5Zm7.7 0h8.8v7.7l-8.8-1.3v-6.4Z" fill="currentColor"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15 5.5H6.7A2.2 2.2 0 0 0 4.5 7.7V16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    more: '<circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/>',
    globe: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.6 12h16.8M12 3.5c2.4 2.4 3.6 5.4 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.4-3.6-8.5S9.6 5.9 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    bolt: '<path d="M13.5 3 5.5 13.5H11l-.5 7.5 8-10.5H13l.5-7.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    box: '<path d="M12 3.2 20 7v10l-8 3.8L4 17V7l8-3.8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m4 7 8 3.8L20 7M12 10.8V20.8" fill="none" stroke="currentColor" stroke-width="1.4"/>',
    info: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 11v5.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="8" r="1" fill="currentColor"/>',
    users: '<circle cx="9" cy="8.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 19.5c.6-3 2.8-4.7 5.5-4.7s4.9 1.7 5.5 4.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M16 5.7a3.1 3.1 0 0 1 0 5.6M17.5 15.2c1.6.4 2.7 1.9 3 4.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
  };
  A.icon = (name, size = 18) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${P[name] || P.info}</svg>`;

  /* ---------------------------------------------------------- formatting */
  A.fmtBytes = (n) => {
    if (!n && n !== 0) return '—';
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB', 'TB'];
    let i = -1, v = n;
    do { v /= 1024; i++; } while (v >= 1024 && i < u.length - 1);
    return (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + ' ' + u[i];
  };
  A.fmtNum = (n) => Number(n || 0).toLocaleString();
  A.timeAgo = (ts) => {
    if (!ts) return 'never';
    const s = Math.max(1, (Date.now() - ts) / 1000);
    if (s < 60) return Math.floor(s) + 's ago';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 2592000) return Math.floor(s / 86400) + 'd ago';
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };
  A.fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
  A.daysUntil = (d) => (d ? Math.ceil((new Date(d).getTime() - Date.now()) / 86400000) : null);

  /* ---------------------------------------------------------- persistence */
  const KEY = 'aurora.state.v1';
  A.defaults = () => ({
    v: 1,
    settings: {
      signerUrl: '',
      autoRotate: true,
      autoRefresh: true,
      pollMinutes: 15,
      adminUser: 'admin1234',
      adminPass: '1234',
      signerToken: '',
      usePool: false,
      displayName: '',
      concurrency: 3,
      installMode: 'ota',
      transferQuality: 'standard'
    },
    premium: {
      tier: 'free', source: '', subscriptionId: '', customerId: '',
      until: null, activatedAt: null, lastCheck: 0
    },
    certs: [],
    jobs: [],
    sources: [
      { id: 'src_open', name: 'Aurora Open Library', url: 'catalog/apps.json', enabled: true, builtin: true },
      { id: 'src_gh', name: 'GitHub Releases (IPA)', url: '', enabled: false },
      { id: 'src_custom', name: 'Custom feed', url: '', enabled: false }
    ],
    log: [],
    admin: false,
    stats: { signed: 0, failed: 0, lastRun: null }
  });

  A.state = A.defaults();
  A.load = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (!s || s.v !== 1) return;
      A.state = Object.assign(A.defaults(), s);
      A.state.settings = Object.assign(A.defaults().settings, s.settings || {});
      A.state.premium = Object.assign(A.defaults().premium, s.premium || {});
      A.state.admin = false; // never restore an unlocked console across reloads
      if (!Array.isArray(A.state.sources) || !A.state.sources.length) A.state.sources = A.defaults().sources;
    } catch (e) { console.warn('[aurora] state load failed', e); }
  };
  A.save = function () {
    try {
      const snap = JSON.parse(JSON.stringify(A.state));
      (snap.jobs || []).forEach((j) => {
        if (j.iconUrl && String(j.iconUrl).indexOf('blob:') === 0) j.iconUrl = null;
        delete j.file;
        delete j.iconBlob;
        if (['reading', 'signing', 'uploading', 'installing'].indexOf(j.status) > -1) {
          j.status = 'ready';
          j.stage = 'Interrupted — re-run';
          j.progress = 0;
        }
      });
      localStorage.setItem(KEY, JSON.stringify(snap));
    } catch (e) { /* quota or unavailable */ }
  };
  A.reset = function () {
    localStorage.removeItem(KEY);
    localStorage.removeItem('aurora.iphone100.v1');
    A.state = A.defaults();
    A.save();
  };
  A.logEvent = function (text, kind = 'info') {
    A.state.log.unshift({ id: A.uid('log'), t: Date.now(), text, kind });
    A.state.log = A.state.log.slice(0, 120);
    A.save();
  };

  /* ---------------------------------------------------------- events */
  const subs = new Map();
  A.bus = {
    on(evt, fn) { (subs.get(evt) || subs.set(evt, []).get(evt)).push(fn); return () => A.bus.off(evt, fn); },
    off(evt, fn) { const a = subs.get(evt); if (a) { const i = a.indexOf(fn); if (i > -1) a.splice(i, 1); } },
    emit(evt, data) { (subs.get(evt) || []).forEach((f) => { try { f(data); } catch (e) { console.error(e); } }); }
  };

  /* ---------------------------------------------------------- toasts */
  A.toast = function (msg, opts) {
    opts = typeof opts === 'string' ? { type: opts } : opts || {};
    const type = opts.type || 'info';
    const ico = { ok: 'check', bad: 'x', warn: 'alert', info: 'info' }[type] || 'info';
    const host = document.getElementById('toasts');
    const el = A.h(`<div class="toast ${type}" role="status">
      <span class="toast-ico">${A.icon(ico, 17)}</span>
      <div class="toast-body">${opts.title ? `<b>${A.esc(opts.title)}</b><br>` : ''}${A.esc(msg)}</div>
    </div>`);
    host.appendChild(el);
    const ttl = opts.timeout == null ? 4200 : opts.timeout;
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 320); };
    if (ttl > 0) setTimeout(kill, ttl);
    el.addEventListener('click', kill);
    return kill;
  };

  /* ---------------------------------------------------------- sheet */
  A.sheet = function (cfg) {
    const root = document.getElementById('sheet-root');
    const back = A.h(`<div class="sheet-backdrop" role="dialog" aria-modal="true" aria-label="${A.esc(cfg.title || 'Dialog')}">
      <div class="sheet-panel ${cfg.wide ? 'wide' : ''}">
        <div class="sheet-head">
          <div><h3>${A.esc(cfg.title || '')}</h3>${cfg.sub ? `<p>${cfg.sub}</p>` : ''}</div>
          <button class="modal-close" aria-label="Close">${A.icon('x', 16)}</button>
        </div>
        <div class="sheet-body"></div>
        ${cfg.footer ? '<div class="sheet-foot"></div>' : ''}
      </div>
    </div>`);
    const body = $('.sheet-body', back);
    if (typeof cfg.body === 'string') body.innerHTML = cfg.body; else if (cfg.body) body.appendChild(cfg.body);
    if (cfg.footer) {
      const f = $('.sheet-foot', back);
      if (typeof cfg.footer === 'string') f.innerHTML = cfg.footer; else f.appendChild(cfg.footer);
    }
    const close = () => {
      back.style.opacity = '0';
      setTimeout(() => back.remove(), 200);
      document.removeEventListener('keydown', onKey);
      if (cfg.onClose) cfg.onClose();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    $('.modal-close', back).addEventListener('click', close);
    back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
    root.appendChild(back);
    if (cfg.onMount) cfg.onMount(body, close);
    return close;
  };

  A.confirm = function (cfg) {
    return new Promise((resolve) => {
      let settled = false;
      let close = () => {};
      const finish = (value) => {
        if (settled) return;
        settled = true;
        close();
        resolve(value);
      };
      const foot = A.h(`<div class="row" style="gap:9px">
        <button class="btn btn-ghost" data-no>Cancel</button>
        <button class="btn ${cfg.danger ? 'btn-danger' : 'btn-primary'}" data-yes>${A.esc(cfg.ok || 'Confirm')}</button>
      </div>`);
      close = A.sheet({
        title: cfg.title,
        sub: cfg.body,
        footer: foot,
        onClose: () => { if (!settled) { settled = true; resolve(false); } }
      });
      $('[data-no]', foot).onclick = () => finish(false);
      $('[data-yes]', foot).onclick = () => finish(true);
    });
  };

  /* ---------------------------------------------------------- clipboard */
  A.copy = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
      A.toast('Copied to clipboard', 'ok');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); A.toast('Copied to clipboard', 'ok'); } catch (e2) { A.toast('Copy failed — select manually', 'bad'); }
      ta.remove();
    }
  };

  /* ---------------------------------------------------------- router */
  A.views = A.views || {};
  A.routes = A.routes || {};
  A.current = 'overview';
  A.register = function (route, def) { A.routes[route] = def; };
  A.go = function (route, opts) {
    if (!A.routes[route]) route = 'overview';
    if (location.hash.slice(2) !== route) {
      history.pushState(null, '', '#/' + route);
    }
    A.current = route;
    A.render(opts);
    const sc = document.getElementById('view-scroll');
    if (sc) sc.scrollTop = 0;
    window.scrollTo(0, 0);
    closeRail();
  };
  A.render = function () {
    const def = A.routes[A.current];
    if (!def) return;
    const view = document.getElementById('view');
    const crumb = document.getElementById('crumb-current');
    if (crumb) crumb.textContent = def.title || A.current;
    document.title = (def.title ? def.title + ' · ' : '') + 'Aurora';
    view.innerHTML = '';
    try {
      def.render(view);
    } catch (err) {
      console.error('[aurora] render failed on ' + A.current, err);
      view.innerHTML = `<div class="empty" style="padding:70px 20px">
        <div class="empty-ico" style="border-color:rgba(251,113,133,.3);color:#ffa9b6">${A.icon('alert', 22)}</div>
        <strong>This page hit an error</strong>
        <span>${A.esc(err && err.message ? err.message : String(err))}</span>
        <button class="btn btn-sm mt-10" onclick="A.render()">${A.icon('refresh', 14)} Retry</button>
      </div>`;
    }
    A.$$('#rail-nav .nav-item').forEach((n) => n.classList.toggle('active', n.dataset.route === A.current));
    if (def.mounted) requestAnimationFrame(() => def.mounted(view));
    A.bus.emit('render', A.current);
  };
  A.refresh = () => A.render();

  const closeRail = () => {
    const rail = document.getElementById('rail');
    const scrim = document.querySelector('.rail-scrim');
    if (rail) rail.classList.remove('open');
    if (scrim) scrim.classList.remove('show');
  };
  A.closeRail = closeRail;

  /* ---------------------------------------------------------- cert vault (IndexedDB) */
  const VaultDB = (() => {
    let dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise((res, rej) => {
        if (!('indexedDB' in window)) return rej(new Error('IndexedDB unavailable'));
        const req = indexedDB.open('aurora-vault', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id' });
        };
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
      });
      return dbp;
    }
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction('files', mode);
        const store = t.objectStore('files');
        const out = fn(store);
        t.oncomplete = () => res(out && out.result !== undefined ? out.result : undefined);
        t.onerror = () => rej(t.error);
      });
    };
    return {
      put: (rec) => tx('readwrite', (s) => s.put(rec)),
      get: (id) => tx('readonly', (s) => s.get(id)),
      del: (id) => tx('readwrite', (s) => s.delete(id)),
      clear: () => tx('readwrite', (s) => s.clear())
    };
  })();
  A.vault = VaultDB;

  /* ---------------------------------------------------------- certs */
  A.certs = {
    all() { return A.state.certs; },
    byId(id) { return A.state.certs.find((c) => c.id === id); },
    healthy(c) {
      if (!c) return false;
      if (c.revoked) return false;
      if (c.status === 'revoked' || c.status === 'blocked') return false;
      const d = A.daysUntil(c.expiresAt);
      return d == null ? true : d > 0;
    },
    sorted() {
      return A.state.certs.slice().sort((a, b) => {
        const ha = A.certs.healthy(a) ? 0 : 1, hb = A.certs.healthy(b) ? 0 : 1;
        if (ha !== hb) return ha - hb;
        const da = a.expiresAt ? new Date(a.expiresAt).getTime() : 0;
        const db = b.expiresAt ? new Date(b.expiresAt).getTime() : 0;
        if (db !== da) return db - da;
        return (b.addedAt || 0) - (a.addedAt || 0);
      });
    },
    active() {
      const s = A.settings();
      if (s.usePool && A.apiBase()) return A.certs.pool();
      if (s.activeCertId) {
        const c = A.certs.byId(s.activeCertId);
        if (A.certs.healthy(c)) return c;
      }
      return A.certs.sorted().find((c) => A.certs.healthy(c)) || null;
    },
    pool() {
      return { id: '__pool__', label: 'Signer pool (auto)', teamId: 'signer', expiresAt: null, hasFiles: false, pooled: true };
    },
    /* One rule for every sign entry point: the vault cert, the selected pool,
       or the pool when a signer is linked and no local cert exists. */
    resolveForSigning() {
      const cert = A.certs.active();
      if (cert) return cert;
      return A.apiBase() ? A.certs.pool() : null;
    },
    add(meta) {
      const c = Object.assign({
        id: A.uid('cert'), label: 'Untitled certificate', teamId: '—', teamName: '—',
        expiresAt: null, addedAt: Date.now(), lastCheck: 0, status: 'unverified',
        revoked: false, source: 'upload', wildcard: false, appIdPrefix: '', hasFiles: false
      }, meta);
      A.state.certs.push(c);
      A.save();
      A.logEvent(`Certificate added: ${c.label}`, 'ok');
      return c;
    },
    remove(id) {
      A.state.certs = A.state.certs.filter((c) => c.id !== id);
      const s = A.settings();
      if (s.activeCertId === id) delete s.activeCertId;
      if (A._secrets) delete A._secrets[id];
      A.vault.del(id).catch(() => {});
      A.save();
    },
    mark(id, patch) {
      const c = A.certs.byId(id);
      if (!c) return;
      Object.assign(c, patch, { lastCheck: Date.now() });
      A.save();
      A.bus.emit('certs', c);
    },
    /* Local heuristic health pass. Real revocation truth comes from the signer / Apple CRL via backend. */
    /* Merge revocation/block state reported by the signer's feed. */
    applyRemote(list) {
      if (!Array.isArray(list) || !list.length) return 0;
      const byFp = new Map();
      list.forEach((c) => { if (c && c.fingerprint) byFp.set(String(c.fingerprint).toLowerCase(), c); });
      let changed = 0;
      A.state.certs.forEach((c) => {
        const r = c.fingerprint ? byFp.get(String(c.fingerprint).toLowerCase()) : null;
        if (!r) return;
        if (!!c.revoked !== !!r.revoked || !!c.blocked !== !!r.blocked) changed++;
        c.revoked = !!r.revoked;
        c.blocked = !!r.blocked;
        if (c.revoked) c.status = 'revoked';
        else if (c.blocked) c.status = 'blocked';
        else if (c.status === 'revoked' || c.status === 'blocked') c.status = 'active';
      });
      if (changed) A.save();
      return changed;
    },

    async checkAll() {
      const res = { checked: 0, revoked: 0, expired: 0, rotated: null, remote: 0 };
      A.state.certs.forEach((c) => {
        res.checked++;
        const d = A.daysUntil(c.expiresAt);
        if (c.revoked) { c.status = 'revoked'; res.revoked++; }
        else if (d != null && d <= 0) { c.status = 'expired'; res.expired++; }
        else if (c.status !== 'blocked') { c.status = 'active'; }
        c.lastCheck = Date.now();
      });

      if (A.apiBase()) {
        try {
          const remote = await A.api.certs();
          A._remoteCerts = remote.certs || [];
          A._revocationFeed = !!remote.revocationFeed;
          res.remote = A.certs.applyRemote(A._remoteCerts);
          if (res.remote) res.revoked = A.state.certs.filter((c) => c.revoked).length;
        } catch (e) {
          A._remoteCerts = null;
        }
      } else {
        A._remoteCerts = null;
      }

      A.state.settings.lastCertCheck = Date.now();
      A.save();
      A.bus.emit('certs', null);
      return res;
    },
    rotationTick() {
      const s = A.settings();
      if (!s.autoRotate || s.usePool) return null;
      const cur = A.certs.active();
      const best = A.certs.sorted().find((c) => A.certs.healthy(c));
      if (!cur && best) {
        s.activeCertId = best.id; A.save();
        A.logEvent(`Auto-selected signing identity → ${best.label}`, 'ok');
        return best;
      }
      if (cur && best && best.id !== cur.id) {
        const curExp = cur.expiresAt ? new Date(cur.expiresAt).getTime() : 0;
        const bestExp = best.expiresAt ? new Date(best.expiresAt).getTime() : 0;
        if (!A.certs.healthy(cur) || bestExp > curExp + 86400000) {
          s.activeCertId = best.id; A.save();
          A.logEvent(`Rotated signing identity → ${best.label}`, 'ok');
          return best;
        }
      }
      return null;
    }
  };

  /* ---------------------------------------------------------- provisioning profile parsing */
  A.certs.parseProvision = function (buf) {
    const bytes = new Uint8Array(buf);
    let text = '';
    for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
    const start = text.indexOf('<?xml');
    const end = text.lastIndexOf('</plist>');
    if (start < 0 || end < 0) throw new Error('No plist found in provisioning profile');
    const xml = text.slice(start, end + 8);
    const doc = A.plist.parseXML(xml);
    const ent = doc.Entitlements || {};
    const teamArr = doc.TeamIdentifier || [];
    const appId = ent['application-identifier'] || '';
    const teamId = teamArr[0] || (appId.split('.')[0] || '—');
    const devices = doc.ProvisionedDevices || [];
    const exp = doc.ExpirationDate ? new Date(doc.ExpirationDate) : null;
    const created = doc.CreationDate ? new Date(doc.CreationDate) : null;
    const name = doc.Name || 'Provisioning profile';
    const wildcard = /\.\*$/.test(appId);
    const isEnterprise = doc.ProvisionsAllDevices === true;
    return {
      name, teamId, appId, devices, expiresAt: exp ? exp.toISOString() : null,
      createdAt: created ? created.toISOString() : null, wildcard,
      platforms: doc.Platform || [], isEnterprise,
      entitlements: Object.keys(ent).slice(0, 12)
    };
  };

  /* ---------------------------------------------------------- settings */
  A.settings = function () { return A.state.settings; };
  A.apiBase = function () { return (A.state.settings.signerUrl || '').replace(/\/+$/, ''); };
  A.agent = function () { return window.auroraAgent || null; };

  /* ---------------------------------------------------------- same-origin API */
  /* A Vercel deployment carries /api/health. Probe it once. The probe never
     claims a signer: it only records that the Aurora API answered. */
  A.siteApi = '';
  A.siteHealth = null;
  A.detectSiteApi = async function () {
    if (!/^https?:$/.test(location.protocol)) return false;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch(new URL('api/health', location.href), {
        headers: { accept: 'application/json' }, cache: 'no-store', signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!res.ok || !/json/i.test(res.headers.get('content-type') || '')) return false;
      const data = await res.json();
      if (!data || data.ok !== true || !data.capabilities) return false;
      A.siteApi = location.origin;
      A.siteHealth = data;
      return true;
    } catch (e) { return false; }
  };
  A.useSiteApi = function () {
    A.settings().signerUrl = location.origin;
    A.save();
    if (A.siteHealth) A._signerHealth = A.siteHealth;
    A.bus.emit('certs', null);
  };

  /* ---------------------------------------------------------- signer API */
  A.api = {
    async fetch(path, opts = {}) {
      const base = A.apiBase();
      if (!base) throw new Error('No signer configured');
      const headers = Object.assign({}, opts.headers || {});
      const token = A.settings().signerToken;
      if (token) headers['x-aurora-token'] = token;
      const res = await fetch(base + path, Object.assign({ credentials: 'omit' }, opts, { headers }));
      if (!res.ok) {
        let msg = res.status + ' ' + res.statusText;
        try { const j = await res.json(); if (j.error) msg = j.error; } catch (e) {}
        if (res.status === 401) msg = 'Signer rejected the request — check the signer token and admin credentials in Settings';
        throw new Error(msg);
      }
      return res.json();
    },
    /* Basic auth header for the signer's admin routes. */
    adminAuth() {
      const s = A.settings();
      return { Authorization: 'Basic ' + btoa(s.adminUser + ':' + s.adminPass) };
    },
    health() { return A.api.fetch('/api/health'); },
    certs() { return A.api.fetch('/api/certs'); },
    async sign(formData, onProgress) {
      const base = A.apiBase();
      if (!base) throw new Error('No signer configured');
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', base + '/api/sign');
        xhr.responseType = 'json';
        const token = A.settings().signerToken;
        if (token) xhr.setRequestHeader('x-aurora-token', token);
        if (xhr.upload && onProgress) xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response || {});
          else reject(new Error((xhr.response && xhr.response.error) || 'Signing failed (' + xhr.status + ')'));
        };
        xhr.onerror = () => reject(new Error('Network error contacting signer'));
        xhr.send(formData);
      });
    },
    async jobStatus(id) { return A.api.fetch('/api/jobs/' + encodeURIComponent(id)); }
  };

  /* ---------------------------------------------------------- device */
  A.device = {
    detect() {
      const ua = navigator.userAgent || '';
      const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const m = ua.match(/OS (\d+)[_.](\d+)(?:[_.](\d+))?/);
      const v = m ? m[1] + '.' + m[2] + (m[3] ? '.' + m[3] : '') : null;
      return {
        isIOS, iosVersion: v, ua,
        platform: isIOS ? 'iOS' : /Android/.test(ua) ? 'Android' : /Win/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'macOS' : 'Web',
        screen: `${screen.width}×${screen.height}`, dpr: devicePixelRatio || 1,
        touch: navigator.maxTouchPoints > 0,
        model: isIOS ? (/iPad/.test(ua) ? 'iPad' : /iPod/.test(ua) ? 'iPod touch' : 'iPhone') : null
      };
    },
    status() {
      const d = A.device.detect();
      const agent = A.agent();
      if (agent) return { connected: true, via: 'USB agent', name: agent.deviceName || 'iPhone', os: agent.iosVersion || d.iosVersion, ...d };
      if (d.isIOS) return { connected: true, via: 'This phone (browser)', name: d.model, os: d.iosVersion, ...d };
      return { connected: false, via: 'Not linked', name: 'No device', os: d.iosVersion, ...d };
    }
  };

  /* ---------------------------------------------------------- install */
  A.hostOf = function (u) {
    try { return new URL(u).host; } catch (e) { return u || '—'; }
  };

  A.install = {
    urlFor(job) {
      return job && job.installUrl ? job.installUrl : null;
    },
    /* Respects the user's install mode: USB agent, or OTA through iOS. */
    async auto(job) {
      const mode = A.settings().installMode;
      if (mode === 'usb') {
        if (!A.agent()) { A.toast('USB installs need the desktop agent', 'warn'); return false; }
        return A.install.agentInstall(job);
      }
      if (!job.installUrl && A.agent()) return A.install.agentInstall(job);
      return A.install.ota(job);
    },
    async ota(job) {
      const url = A.install.urlFor(job);
      if (!url) { A.toast('No install URL yet — sign the build first', 'warn'); return false; }
      const itms = 'itms-services://?action=download-manifest&url=' + encodeURIComponent(url);
      A.toast('Handing off to iOS installer…', 'info');
      location.href = itms;
      return true;
    },
    async agentInstall(job) {
      const a = A.agent();
      if (!a || !a.installIpa) { A.toast('Desktop agent not connected', 'warn'); return false; }
      try {
        const r = await a.installIpa(job.signedPath || job.id);
        A.toast('Installed via agent', 'ok');
        return r;
      } catch (e) { A.toast('Agent install failed: ' + e.message, 'bad'); return false; }
    }
  };

  /* ---------------------------------------------------------- hash routes */
  window.addEventListener('hashchange', () => {
    const r = location.hash.replace(/^#\/?/, '') || 'overview';
    if (r !== A.current) { A.current = r; A.render(); }
  });
  window.addEventListener('popstate', () => {
    const r = location.hash.replace(/^#\/?/, '') || 'overview';
    A.current = r; A.render();
  });
})();
