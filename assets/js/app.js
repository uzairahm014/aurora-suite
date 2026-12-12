/* Aurora — boot, chrome, global interactions */
(function () {
  'use strict';
  const A = window.A;

  const NAV = [
    { group: 'Workspace' },
    { route: 'overview', label: 'Overview', icon: 'overview' },
    { route: 'sign', label: 'Signing studio', icon: 'sign', badge: () => A.state.jobs.filter((j) => ['ready', 'signing', 'queued'].includes(j.status)).length },
    { route: 'store', label: 'Library', icon: 'store' },
    { route: 'transfer', label: 'Media transfer', icon: 'image' },
    { route: 'toolkit', label: 'iPhone 300', icon: 'apple' },
    { route: 'studio', label: 'Studio', icon: 'sparkles' },
    { route: 'certs', label: 'Certificates', icon: 'cert', badge: () => A.state.certs.length },
    { group: 'Firmware' },
    { route: 'ipsw', label: 'IPSW library', icon: 'download' },
    { route: 'flash', label: 'Flash iOS', icon: 'bolt' },
    { group: 'System' },
    { route: 'jailbreak', label: 'Jailbreak', icon: 'jailbreak', badgeText: 'soon' },
    { route: 'downloads', label: 'Downloads', icon: 'box' },
    { route: 'docs', label: 'Documentation', icon: 'code' },
    { route: 'premium', label: 'Premium', icon: 'star', badgeText: '£3', when: () => A.premium.isLive() },
    { route: 'settings', label: 'Settings', icon: 'settings' }
  ];

  function paintNav() {
    const host = document.getElementById('rail-nav');
    host.innerHTML = NAV.filter((n) => !n.when || n.when()).map((n) => {
      if (n.group) return `<div class="nav-group">${n.group}</div>`;
      const b = n.badge ? n.badge() : 0;
      const badge = n.badgeText ? `<span class="nav-badge">${n.badgeText}</span>` : b ? `<span class="nav-badge">${b}</span>` : '';
      return `<a class="nav-item" href="#/${n.route}" data-route="${n.route}">
        <span class="nav-ico">${A.icon(n.icon, 18)}</span>
        <span class="nav-label">${n.label}</span>${badge}
      </a>`;
    }).join('');
    hookNav();
  }

  function hookNav() {
    A.$$('#rail-nav .nav-item').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        A.go(a.dataset.route);
      });
    });
  }

  function paintChrome() {
    const st = A.device.status();
    const pill = document.getElementById('device-pill');
    if (pill) {
      pill.classList.toggle('on', st.connected);
      pill.querySelector('.dp-text').textContent = st.connected
        ? (st.via === 'USB agent' ? st.name : 'This phone')
        : 'No device';
    }
    const ls = document.getElementById('link-state');
    if (ls) {
      const online = !!A.apiBase() || !!A.agent() || !!A.siteApi;
      ls.classList.toggle('on', online);
      ls.querySelector('.link-label').textContent = A.agent()
        ? 'Agent connected'
        : A.apiBase() ? 'Signer linked'
        : A.siteApi ? 'API linked'
        : 'Standalone';
    }
    const plan = document.getElementById('plan-pill');
    if (plan) {
      const live = A.premium.isLive();
      const pro = A.premium && A.premium.isPro();
      plan.classList.toggle('launch', !live);
      plan.classList.toggle('on', live && pro);
      plan.classList.toggle('pro', live && pro);
      plan.querySelector('.dp-text').textContent = live ? (pro ? 'Premium' : 'Free plan') : A.premium.counterLabel();
      plan.title = live
        ? (pro ? 'Premium is active — open your plan' : 'Free plan — see Premium')
        : 'Free launch — open the live counter';
    }
    const ver = document.getElementById('ver');
    if (ver) ver.textContent = A.version;
    A.$$('#rail-nav .nav-item').forEach((n) => n.classList.toggle('active', n.dataset.route === A.current));
    A.$$('[data-route]').forEach((b) => {
      if (b.closest('#rail-nav')) return;
      b.onclick = (e) => { e.preventDefault(); A.go(b.dataset.route); };
    });
  }

  /* ---------- rail ---------- */
  function initRail() {
    const rail = document.getElementById('rail');
    const collapse = document.getElementById('rail-collapse');
    const toggle = document.getElementById('nav-toggle');
    const scrim = document.createElement('div');
    scrim.className = 'rail-scrim';
    /* The scrim must share the app's stacking context, or it paints above
       the fixed rail and swallows every menu tap on mobile. */
    document.querySelector('.app').appendChild(scrim);

    if (localStorage.getItem('aurora.rail') === 'min') document.querySelector('.app').classList.add('rail-min');

    collapse.addEventListener('click', () => {
      const app = document.querySelector('.app');
      app.classList.toggle('rail-min');
      localStorage.setItem('aurora.rail', app.classList.contains('rail-min') ? 'min' : 'full');
    });
    toggle.addEventListener('click', () => {
      rail.classList.add('open');
      scrim.classList.add('show');
    });
    scrim.addEventListener('click', A.closeRail);
  }

  /* ---------- global drag & drop ---------- */
  function initDrop() {
    const overlay = document.getElementById('drop-overlay');
    let depth = 0;
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    window.addEventListener('dragenter', (e) => {
      if (!hasFiles(e)) return;
      depth++;
      overlay.classList.add('show');
    });
    window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
    window.addEventListener('dragleave', (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) overlay.classList.remove('show');
    });
    window.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0; overlay.classList.remove('show');
      if (e.dataTransfer.files.length) A.queue.addFiles(e.dataTransfer.files);
    });
  }

  /* ---------- topbar ---------- */
  function initTopbar() {
    const q = document.getElementById('global-search');
    const panel = document.getElementById('global-search-results');
    const standalone = location.protocol === 'file:';
    const guide = (name) => (standalone ? 'https://aurora-suite.vercel.app/' : '/') + name;
    const pages = [
      { route: 'sign', title: 'Signing studio', sub: 'Sign and install an IPA', icon: 'sign', terms: 'sign signing ipa install codesign certificate sideload install app ios iphone ipad apple' },
      { route: 'certs', title: 'Certificates', sub: 'Add a .p12 and .mobileprovision', icon: 'cert', terms: 'certificate cert p12 mobileprovision profile udid signing identity password ios iphone' },
      { route: 'transfer', title: 'Media transfer', sub: 'Export and import photos and videos', icon: 'image', terms: 'photos videos media transfer export import quality zip folder camera roll save iphone ipad pc windows mac computer' },
      { route: 'toolkit', title: 'iPhone 300', sub: '300 iPhone fixes, tips and calculators', icon: 'apple', boost: 2, terms: 'iphone 300 tips tricks fixes help how to settings battery charging storage space wifi network privacy camera photos backup icloud transfer calculator checklist security accessibility facetime hotspot imessage ringtone shortcuts check in translate qr udid magsafe shared album' },
      { route: 'flash', title: 'Flash iOS', sub: 'Restore an Apple-signed IPSW', icon: 'bolt', boost: 3, terms: 'flash restore ipsw firmware signed apple usb downgrade update iphone ipad' },
      { route: 'ipsw', title: 'IPSW library', sub: 'Firmware for iPhone 2G to iPhone X', icon: 'download', terms: 'ipsw firmware ios build download apple signed iphone ipad x' },
      { route: 'downloads', title: 'Downloads', sub: 'Windows EXE and unsigned IPA', icon: 'box', boost: 5, terms: 'download windows exe mac dmg ipa installer portable app ios iphone' },
      { route: 'docs', title: 'Documentation', sub: 'Setup, limits and compatibility', icon: 'code', terms: 'docs guide help setup compatibility requirements ios iphone' },
      { route: 'studio', title: 'Studio', sub: 'Themes, icons, wallpapers and widgets', icon: 'sparkles', terms: 'theme studio wallpaper icon font widget customise design' },
      { route: 'store', title: 'Library', sub: 'Browse open-source apps', icon: 'store', terms: 'apps library catalog open source app store' },
      { route: 'jailbreak', title: 'Jailbreak status', sub: 'What is and is not possible', icon: 'jailbreak', terms: 'jailbreak ios 17 18 27 rootless tweak' },
      { route: 'settings', title: 'Settings', sub: 'Signer, device and preferences', icon: 'settings', terms: 'settings signer url device preferences auto refresh' },
      { route: 'premium', title: 'Free launch', sub: 'Live counter and the 100,000 switch', icon: 'star', terms: 'free launch 100000 premium price plan ads upgrade pay', when: () => !A.premium.isLive() },
      { route: 'premium', title: 'Premium plan', sub: 'Price, limits and billing', icon: 'star', terms: 'premium price plan ads upgrade billing stripe licence', when: () => A.premium.isLive() },
      { href: guide('ios-signing.html'), title: 'iOS signing guide', sub: 'Certificate, profile and USB install', icon: 'code', terms: 'guide how to sign ipa install ios certificate sideload certificate profile udid iphone' },
      { href: guide('transfer-media.html'), title: 'iPhone media guide', sub: 'Move photos and videos in both directions', icon: 'code', terms: 'guide how to transfer photos videos iphone ipad media export import pc windows' },
      { href: guide('flash-ios.html'), title: 'IPSW restore guide', sub: 'Apple signing, data loss and USB restore', icon: 'code', terms: 'guide how to flash restore ios ipsw firmware signed data loss iphone ipad' },
      { href: guide('iphone-tools.html'), title: 'iPhone 300 guide', sub: '300 practical iPhone fixes with menu paths', icon: 'code', terms: 'iphone 300 tips tricks fixes battery storage wifi privacy camera backup settings help guide' },
      { href: guide('guides.html'), title: 'All Aurora guides', sub: 'Signing, media and firmware help', icon: 'code', terms: 'guide guides help read manual tutorial' }
    ];
    let results = [];

    function hide() {
      if (!panel) return;
      panel.hidden = true;
      q.setAttribute('aria-expanded', 'false');
    }

    function pageResults(v) {
      const words = v.toLowerCase().split(/\s+/).filter(Boolean);
      return pages
        .filter((p) => !p.when || p.when())
        .map((p) => {
          const title = p.title.toLowerCase();
          const hay = title + ' ' + p.sub.toLowerCase() + ' ' + p.terms;
          if (!words.every((w) => hay.includes(w))) return null;
          let score = p.boost || 0;
          if (title.includes(v.toLowerCase())) score += 6;
          for (const w of words) if (title.includes(w)) score += 3;
          return Object.assign({}, p, { kind: p.href ? 'Guide' : 'Page', score });
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);
    }

    function appResults(v) {
      if (!A.catalog || !Array.isArray(A.catalog.apps)) return [];
      return A.catalog.search(v).slice(0, 4).map((app) => ({
        app, title: app.name, sub: app.category + ' · ' + app.developer, kind: 'App', icon: 'store'
      }));
    }

    function hit(r, i) {
      return `<button type="button" class="gs-hit" role="option" data-gs-hit="${i}">
        <span class="gs-ico">${A.icon(r.icon || 'search', 15)}</span>
        <span class="gs-txt"><b>${A.esc(r.title)}</b><small>${A.esc(r.sub)}</small></span>
        <span class="gs-kind">${r.kind}</span>
      </button>`;
    }

    function render(v) {
      results = pageResults(v).concat(appResults(v));
      if (!panel) return;
      if (!results.length) {
        panel.innerHTML = `<div class="gs-empty">No page or app matches <b>${A.esc(v)}</b>.<br>Press Enter to search the app library.</div>`;
      } else {
        const pageHits = results.filter((r) => r.kind !== 'App');
        const appHits = results.filter((r) => r.kind === 'App');
        panel.innerHTML = (pageHits.length ? `<div class="gs-sec">Pages and guides</div>` + pageHits.map((r, i) => hit(r, i)).join('') : '') +
          (appHits.length ? `<div class="gs-sec">Apps</div>` + appHits.map((r, i) => hit(r, pageHits.length + i)).join('') : '');
      }
      panel.hidden = false;
      q.setAttribute('aria-expanded', 'true');
    }

    function go(r) {
      if (!r) return;
      hide();
      if (r.route) A.go(r.route);
      else if (r.href) window.open(r.href, '_blank', 'noopener');
      else if (r.app) {
        const v = q.value.trim();
        A._store.q = v; A._store.page = 1;
        A.go('store');
        setTimeout(() => { const i = document.getElementById('store-q'); if (i) { i.value = v; i.focus(); } }, 80);
      }
    }

    function storeSearch(v) {
      A._store.q = v; A._store.page = 1;
      A.go('store');
      setTimeout(() => { const i = document.getElementById('store-q'); if (i) { i.value = v; i.focus(); } }, 80);
    }

    function run() {
      const v = q.value.trim();
      if (!v) return;
      if (!results.length) render(v);
      if (results[0]) go(results[0]);
      else storeSearch(v);
    }

    if (q) {
      q.addEventListener('input', () => {
        const v = q.value.trim();
        if (!v) { results = []; hide(); return; }
        render(v);
      });
      q.addEventListener('focus', () => { if (q.value.trim()) render(q.value.trim()); });
      q.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); run(); }
        if (e.key === 'Escape') hide();
      });
    }
    if (panel) {
      panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-gs-hit]');
        if (!b) return;
        go(results[Number(b.dataset.gsHit)]);
      });
    }
    document.addEventListener('click', (e) => { if (!e.target.closest('.topbar-search')) hide(); });

    document.getElementById('btn-help').onclick = () => A.go('docs');
    document.getElementById('btn-quick-sign').onclick = () => A.pickIpa();
    document.getElementById('device-pill').onclick = () => A.linkSheet();
    const plan = document.getElementById('plan-pill');
    if (plan) plan.onclick = () => A.premium.isLive() ? A.go('premium') : A.premium.openLaunchSheet();

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); q.select(); }
      if (e.key === 'Escape') { A.closeRail(); hide(); }
    });
  }

  /* ---------- polling ---------- */
  A.restartPolling = function () {
    if (A._pollTimer) clearInterval(A._pollTimer);
    const s = A.settings();
    if (!s.autoRefresh) return;
    A._pollTimer = setInterval(async () => {
      await A.certs.checkAll();
      const rotated = A.certs.rotationTick();
      if (rotated) {
        A.toast('Rotated to ' + rotated.label, 'ok');
        paintChrome();
        if (A.current === 'overview' || A.current === 'certs') A.refresh();
      }
    }, Math.max(1, s.pollMinutes || 15) * 60000);
  };

  /* ---------- boot ---------- */
  function boot() {
    A.load();
    A.premium.boot();
    (A.state.jobs || []).forEach((j) => {
      if (['reading', 'signing', 'uploading', 'installing'].includes(j.status)) { j.status = 'ready'; j.stage = 'Interrupted'; j.progress = 0; }
    });
    paintNav();
    initRail();
    initDrop();
    initTopbar();

    const route = (location.hash.replace(/^#\/?/, '') || 'overview');
    // The Windows app opens with ?welcome=1 on its first run.
    const firstRun = new URLSearchParams(location.search).has('welcome');
    A.current = firstRun && A.routes.welcome ? 'welcome' : A.routes[route] ? route : 'overview';
    if (!location.hash) history.replaceState(null, '', '#/' + A.current);
    A.render();
    paintChrome();

    A.detectSiteApi().then((ok) => {
      if (!ok) return;
      paintChrome();
      if (A.current === 'settings') A.refresh();
    });

    A.catalog.load().then(() => {
      const b = document.querySelector('[data-route="store"] .nav-badge');
      if (A.current === 'store') A.refresh();
    });
    A.restartPolling();

    const detectAgent = () => {
      if (window.auroraAgent) {
        paintChrome();
        A.toast('Desktop agent connected', 'ok');
        if (A.current === 'flash') A.refresh();
        return true;
      }
      return false;
    };
    if (!detectAgent()) setTimeout(detectAgent, 1200);

    A.bus.on('job', () => paintNav());
    A.bus.on('certs', () => paintChrome());
    A.bus.on('premium', () => { paintChrome(); paintNav(); });
    A.bus.on('launch', () => { paintChrome(); paintNav(); A.refresh(); });
    A.bus.on('launch:data', () => {
      paintChrome();
      if (A.current === 'overview' || A.current === 'premium') A.refresh();
    });

    if (A.agent() && A.agent().onCert) {
      A.agent().onCert((p) => {
        A.toast('Certificate detected: ' + p.file, 'info', 7000);
        A.logEvent('Detected ' + p.file + ' in the watch folder', 'ok');
      });
    }

    window.addEventListener('hashchange', () => { paintChrome(); });
    window.A_ready = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
