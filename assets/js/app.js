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
    const run = () => {
      const v = q.value.trim();
      if (!v) return;
      A._store.q = v; A._store.page = 1;
      A.go('store');
      setTimeout(() => { const i = document.getElementById('store-q'); if (i) { i.value = v; i.focus(); } }, 60);
    };
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
    document.getElementById('btn-help').onclick = () => A.go('docs');
    document.getElementById('btn-quick-sign').onclick = () => A.pickIpa();
    document.getElementById('device-pill').onclick = () => A.linkSheet();
    const plan = document.getElementById('plan-pill');
    if (plan) plan.onclick = () => A.premium.isLive() ? A.go('premium') : A.premium.openLaunchSheet();

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); q.select(); }
      if (e.key === 'Escape') { A.closeRail(); }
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
    A.current = A.routes[route] ? route : 'overview';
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
