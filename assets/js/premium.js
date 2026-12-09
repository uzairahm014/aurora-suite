/* Aurora — launch counter, plan and ads.
   Launch: every feature free until 100,000 people. No ads, 500 items, any
   quality, Smart Flash and the fast signing lane for everyone.
   After 100,000 (and only when a payment route exists): free plan has ads,
   one signing job at a time, 100 media items and Standard quality. Premium is
   £3/month with no ads, 500 items, all qualities, Smart Flash and priority. */
(function () {
  'use strict';
  const A = window.A;

  const PRICE = { amount: 3, currency: 'GBP', label: '£3', period: 'month' };
  const LIMITS = {
    free: { items: 100, concurrency: 1, ads: true, smartFlash: false, priority: false, qualities: ['standard'] },
    premium: { items: 500, concurrency: 4, ads: false, smartFlash: true, priority: true, qualities: ['original', 'high', 'standard', 'small'] },
    launch: { items: 500, concurrency: 4, ads: false, smartFlash: true, priority: true, qualities: ['original', 'high', 'standard', 'small'] }
  };
  const STANDALONE = location.protocol === 'file:';
  let launch = {
    target: 100000, users: 0, counterReady: false, reached: false,
    paymentsReady: false, premiumLive: false, freeAccess: true, phase: 'launch'
  };
  let launchTimer = null;
  let visitSent = false;
  const QUALITIES = {
    original: { label: 'Original', note: 'No re-encode · keeps metadata', q: null, premium: true },
    high: { label: 'High', note: 'JPEG 90% · removes metadata', q: 0.9, premium: true },
    standard: { label: 'Standard', note: 'JPEG 80% · free plan', q: 0.8, premium: false },
    small: { label: 'Small', note: 'JPEG 60% · saves space', q: 0.6, premium: true }
  };

  const state = () => A.state.premium;
  const untilTime = (v) => {
    if (!v) return null;
    const t = typeof v === 'number' ? v : Date.parse(v);
    return Number.isFinite(t) ? t : null;
  };

  /* Until the milestone and a payment route are both real, every gate is open.
     A missing counter must fail open, never fake a lock or a number. */
  function isLive() {
    return !!(launch && launch.premiumLive && launch.counterReady);
  }

  function freeAccess() {
    return !isLive();
  }

  function isPro() {
    if (freeAccess()) return true;
    const p = state();
    if (!p || p.tier !== 'premium') return false;
    const until = untilTime(p.until);
    if (until != null && until < Date.now()) return false;
    return true;
  }

  function limits() {
    return freeAccess() ? LIMITS.launch : (isPro() ? LIMITS.premium : LIMITS.free);
  }

  function planName() {
    return isLive() ? (isPro() ? 'Premium' : 'Free') : 'Free launch';
  }

  function formatCount(n) {
    return launch.counterReady ? A.fmtNum(n) : '—';
  }

  function counterLabel() {
    if (STANDALONE) return 'All free';
    return formatCount(launch.users) + ' / ' + A.fmtNum(launch.target || 100000);
  }

  function pct() {
    if (!launch.counterReady) return 0;
    return Math.max(0, Math.min(100, (Number(launch.users) / (launch.target || 100000)) * 100));
  }

  function applyLaunch(data) {
    if (!data || typeof data !== 'object') return;
    const beforePhase = launch.phase;
    const beforeUsers = launch.users;
    const beforeReady = launch.counterReady;
    launch = Object.assign({
      target: 100000, users: 0, counterReady: false, reached: false,
      paymentsReady: false, premiumLive: false, freeAccess: true, phase: 'launch'
    }, data);
    launch.freeAccess = !(launch.premiumLive && launch.counterReady);
    paintLaunchStrip();
    paintAdStrip();
    const phaseChanged = beforePhase !== launch.phase;
    const dataChanged = beforeUsers !== launch.users || beforeReady !== launch.counterReady;
    if (phaseChanged) {
      A.bus.emit('launch', Object.assign({}, launch));
    } else if (dataChanged) {
      A.bus.emit('launch:data', Object.assign({}, launch));
    }
  }

  function chosenQuality() {
    const q = A.settings().transferQuality;
    if (!limits().qualities.includes(q)) return 'standard';
    return q;
  }

  function setQuality(id) {
    if (!limits().qualities.includes(id)) {
      openUpgrade('Quality choice is a Premium feature.');
      return false;
    }
    A.settings().transferQuality = id;
    A.save();
    A.bus.emit('premium');
    return true;
  }

  function activate(data) {
    const previous = state() || {};
    A.state.premium = Object.assign({
      tier: 'free', source: 'stripe', subscriptionId: '', customerId: '',
      until: null, activatedAt: null, lastCheck: 0
    }, previous, {
      tier: 'premium',
      source: data.source || 'stripe',
      subscriptionId: data.subscriptionId || previous.subscriptionId || '',
      customerId: data.customerId || previous.customerId || '',
      until: data.until || null,
      activatedAt: Date.now(),
      lastCheck: Date.now()
    });
    A.save();
    A.bus.emit('premium');
    paintAdStrip();
    A.toast('Premium is on. Ads are off and the premium tools are unlocked.', 'ok', 6000);
  }

  function deactivate(reason) {
    A.state.premium = {
      tier: 'free', source: '', subscriptionId: '', customerId: '',
      until: null, activatedAt: null, lastCheck: Date.now()
    };
    A.save();
    A.bus.emit('premium');
    paintAdStrip();
    A.toast(reason || 'Premium ended. The free plan is active.', 'info');
  }

  /* ───────────────────────── server ───────────────────────── */
  async function loadConfig(force) {
    if (A._monetisation && !force) return A._monetisation;
    try {
      const res = await fetch(new URL('api/premium/config', location.href), { cache: 'no-store', headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error('Config returned ' + res.status);
      A._monetisation = await res.json();
      applyLaunch(A._monetisation.launch);
    } catch (e) {
      A._monetisation = {
        ok: false,
        price: { amount: 300, currency: 'GBP', label: '£3' },
        checkout: false,
        licenceKeys: false,
        ads: {},
        launch: Object.assign({}, launch)
      };
    }
    return A._monetisation;
  }

  async function refreshLaunch() {
    if (STANDALONE) return launch;
    try {
      const res = await fetch(new URL('api/premium/launch', location.href), {
        cache: 'no-store', headers: { accept: 'application/json' }
      });
      if (!res.ok) return launch;
      const data = await res.json();
      if (data.ok && data.launch) applyLaunch(data.launch);
    } catch (e) { /* keep the last known state; never fake a number */ }
    return launch;
  }

  async function visit() {
    if (visitSent || STANDALONE) return;
    visitSent = true;
    try {
      const res = await fetch(new URL('api/premium/visit', location.href), {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: '{}'
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && data.launch) applyLaunch(data.launch);
    } catch (e) { /* offline or static file: the free launch is the safe default */ }
  }

  function startLaunchPolling() {
    if (launchTimer) clearInterval(launchTimer);
    launchTimer = setInterval(() => { if (!document.hidden) refreshLaunch(); }, 60000);
  }

  async function post(path, body) {
    const res = await fetch(new URL(path, location.href), {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body || {})
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok || data.ok === false) {
      const err = new Error(data.error || ('Request failed (' + res.status + ')'));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function checkout() {
    const data = await post('api/premium/checkout', { plan: 'premium' });
    if (!data.url) throw new Error('The payment provider did not return a checkout link');
    location.href = data.url;
  }

  async function verifyKey(key) {
    const data = await post('api/premium/verify', { key: String(key || '').trim() });
    activate({ source: 'key', until: data.until });
    return data;
  }

  async function verifySession(sessionId) {
    const data = await post('api/premium/verify', { sessionId });
    activate({ source: 'stripe', subscriptionId: data.subscriptionId, customerId: data.customerId, until: data.until });
    return data;
  }

  async function refreshStatus() {
    const p = state();
    if (!p.subscriptionId) throw new Error('No subscription ID is stored in this browser');
    const data = await post('api/premium/verify', { subscriptionId: p.subscriptionId });
    activate({ source: 'stripe', subscriptionId: data.subscriptionId || p.subscriptionId, customerId: data.customerId || p.customerId, until: data.until });
    return data;
  }

  async function openPortal() {
    const p = state();
    if (!p.customerId) throw new Error('No billing customer is stored. Use the link in your payment receipt.');
    const data = await post('api/premium/portal', { customerId: p.customerId });
    if (!data.url) throw new Error('The payment provider did not return a billing link');
    location.href = data.url;
  }

  /* ───────────────────────── free launch ───────────────────────── */
  function shareText() {
    return 'Aurora — sign and install iOS apps with your own certificate, move photos and videos, and flash Apple-signed iOS. Every feature is free while we grow.';
  }

  function shareUrl() {
    return location.origin + location.pathname;
  }

  function share(kind) {
    const text = shareText();
    const url = shareUrl();
    if (kind === 'copy') { A.copy(text + '\n' + url); return; }
    let href = '';
    if (kind === 'whatsapp') href = 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url);
    else if (kind === 'x') href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url);
    else if (kind === 'reddit') href = 'https://www.reddit.com/submit?url=' + encodeURIComponent(url) + '&title=' + encodeURIComponent('Aurora — free iOS signing and media suite');
    else if (kind === 'email') href = 'mailto:?subject=' + encodeURIComponent('Aurora — free iOS signing suite') + '&body=' + encodeURIComponent(text + '\n' + url);
    if (href) window.open(href, '_blank', 'noopener');
  }

  function shareRow() {
    return `<div class="launch-share">
      <button class="btn btn-sm btn-primary" data-share="whatsapp">${A.icon('globe', 13)} WhatsApp</button>
      <button class="btn btn-sm" data-share="x">${A.icon('external', 13)} X</button>
      <button class="btn btn-sm" data-share="reddit">${A.icon('users', 13)} Reddit</button>
      <button class="btn btn-sm btn-ghost" data-share="email">${A.icon('link', 13)} Email</button>
      <button class="btn btn-sm btn-ghost" data-share="copy">${A.icon('copy', 13)} Copy link</button>
    </div>`;
  }

  function launchCard() {
    if (isLive() || STANDALONE) return '';
    const grace = launch.phase === 'grace';
    const ready = launch.counterReady;
    return A.ui.card({
      title: grace ? '100,000 reached.' : 'Free while we grow.',
      sub: ready
        ? `${formatCount(launch.users)} of ${A.fmtNum(launch.target)} people have opened Aurora`
        : 'Connecting the live counter',
      actions: `<span class="badge badge-ok">${A.icon('check', 11)} All features free</span>`,
      body: `
        <div class="launch-big">
          <div class="launch-number">${ready ? formatCount(launch.users) : '—'}<span>/ ${A.fmtNum(launch.target)}</span></div>
          <div class="launch-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${launch.target}" aria-valuenow="${ready ? launch.users : 0}"><i style="width:${pct()}%"></i></div>
        </div>
        <p class="hint mt-12">${grace
          ? 'The milestone is here. Premium turns on when a payment route is connected; until then every feature stays free.'
          : 'Every feature is unlocked until 100,000 people join: no ads, 500 items per transfer, all qualities, Smart Flash and the faster signing lane. No card needed.'}</p>
        <div class="hint mt-6">One count per browser per 30 days. No account and no personal data.</div>
        ${shareRow()}
        <button class="btn btn-sm btn-ghost mt-10" data-launch-share>How the switch works</button>`
    });
  }

  function paintLaunchStrip() {
    const host = document.getElementById('launch-strip');
    if (!host) return;
    if (isLive() || STANDALONE) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    const grace = launch.phase === 'grace';
    const ready = launch.counterReady;
    host.innerHTML = `<div class="launch-strip-inner">
      <div class="launch-strip-copy">
        <span class="launch-kicker">${A.icon('rocket', 13)} Launch mode · all free</span>
        <strong>${grace ? '100,000 people reached. Premium is waiting for payment setup.' : 'Every feature is free until 100,000 people join.'}</strong>
        <span class="launch-sub">${ready ? `${formatCount(launch.users)} / ${A.fmtNum(launch.target)} people · no card` : 'Live counter connecting — all features stay free'}</span>
      </div>
      <div class="launch-meter" aria-hidden="true"><i style="width:${pct()}%"></i></div>
      <div class="launch-strip-actions">
        <span class="launch-count">${ready ? formatCount(launch.users) : '—'}<small>people</small></span>
        <button class="btn btn-sm btn-primary" data-launch-share>${A.icon('users', 13)} Share</button>
      </div>
    </div>`;
    host.hidden = false;
  }

  function openLaunchSheet() {
    if (isLive()) return openUpgrade('');
    const grace = launch.phase === 'grace';
    const ready = launch.counterReady;
    const body = A.h(`<div class="stack">
      <div class="launch-sheet-head">
        <div class="launch-number">${ready ? formatCount(launch.users) : '—'}<span>/ ${A.fmtNum(launch.target)}</span></div>
        <span class="badge badge-ok">${A.icon('check', 11)} All features free</span>
      </div>
      <div class="launch-bar"><i style="width:${pct()}%"></i></div>
      <p class="hint">${grace
        ? 'The 100,000 milestone is reached. Premium switches on automatically when a payment route is connected. Until then, nothing locks and nobody pays.'
        : 'Aurora is free while we grow. At 100,000 people, the paid plan switches on automatically: free users get ads and the 100-item Standard limit, and Premium adds no ads, 500 items, all qualities, Smart Flash and the faster lane. No card is needed today.'}</p>
      <p class="hint">The counter adds one per browser every 30 days. It uses no account and stores no personal data. It is an approximate reach number, not a billing meter.</p>
      ${shareRow()}
      <div class="notice notice-info">${A.icon('info', 15)}<div>Share the live site, not a copied build. Every new person moves the counter and unlocks the next stage.</div></div>
      <div class="notice notice-warn">${A.icon('shield', 15)}<div><b>Aurora never asks for your Apple ID email, password or 2FA code.</b> A .p12 certificate is a file, not your account login. Keep it private.</div></div>
    </div>`);
    A.sheet({ title: 'Free launch', sub: grace ? 'Milestone reached' : 'Everything is unlocked', body, wide: true });
  }

  function drawLaunchPage(host) {
    loadConfig().then(() => { if (A.current === 'premium') paintLaunchStrip(); });
    host.innerHTML = `
      ${A.ui.head({
        eyebrow: 'Launch',
        title: 'All features are free.',
        sub: 'Aurora is in its free launch. Premium is off until 100,000 people join and a payment route is connected.',
        actions: `<button class="btn btn-primary" data-launch-share>${A.icon('users', 15)} Share Aurora</button>`
      })}
      ${launchCard()}`;
    const crumb = document.getElementById('crumb-current');
    if (crumb) crumb.textContent = 'Launch';
    document.title = 'Launch · Aurora';
  }

  document.addEventListener('click', (e) => {
    const shareBtn = e.target.closest('[data-share]');
    if (shareBtn) { share(shareBtn.dataset.share); return; }
    const open = e.target.closest('[data-launch-share]');
    if (open) openLaunchSheet();
  });

  /* ───────────────────────── ads ───────────────────────── */
  const HOUSE_ADS = [
    {
      title: 'Aurora Premium — £3/month',
      text: 'No ads, 500-item transfers, any quality, Smart Flash and a priority signing queue.',
      cta: 'See Premium', act: 'upgrade'
    },
    {
      title: 'Aurora for Windows',
      text: 'USB installs, device details and Apple-signed restores through the desktop agent.',
      cta: 'Open Downloads', act: 'downloads'
    },
    {
      title: 'Your source, your keys',
      text: 'The whole suite is open on GitHub. Read the code before you trust it.',
      cta: 'View source', act: 'github'
    }
  ];
  let adTimer = null;
  let adIndex = 0;

  function networkAd() {
    const cfg = A._monetisation && A._monetisation.ads;
    if (!cfg || !cfg.adsenseClient || !cfg.adsenseSlot) return null;
    if (!document.querySelector('script[data-aurora-adsense]')) {
      const s = document.createElement('script');
      s.async = true;
      s.dataset.auroraAdsense = '1';
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.adsenseClient);
      s.crossOrigin = 'anonymous';
      document.head.appendChild(s);
    }
    return `<div class="ad-network">
      <span class="ad-tag">Ad</span>
      <ins class="adsbygoogle" style="display:block" data-ad-client="${A.esc(cfg.adsenseClient)}" data-ad-slot="${A.esc(cfg.adsenseSlot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>
    </div>`;
  }

  function paintAdStrip() {
    const host = document.getElementById('ad-strip');
    if (!host) return;
    if (isPro() || !document.body) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    host.hidden = false;
    const cfg = A._monetisation || {};
    const sponsor = cfg.ads && cfg.ads.sponsorText && cfg.ads.sponsorUrl
      ? { title: cfg.ads.sponsorText, text: 'Sponsored link', cta: 'Visit', act: 'sponsor', url: cfg.ads.sponsorUrl }
      : null;
    const list = sponsor ? [sponsor].concat(HOUSE_ADS) : HOUSE_ADS;
    const net = networkAd();
    if (net) {
      host.innerHTML = net;
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
      return;
    }
    const ad = list[adIndex % list.length];
    adIndex++;
    host.innerHTML = `<div class="ad-inner">
      <span class="ad-tag">Ad</span>
      <div class="ad-copy"><b>${A.esc(ad.title)}</b><span>${A.esc(ad.text)}</span></div>
      <button class="btn btn-sm ${ad.act === 'upgrade' ? 'btn-primary' : 'btn-ghost'}" data-ad-act="${ad.act}">${A.esc(ad.cta)}</button>
    </div>`;
    if (adTimer) clearInterval(adTimer);
    adTimer = setInterval(() => {
      if (!document.hidden && !isPro()) paintAdStrip();
    }, 18000);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ad-act]');
    if (!b) return;
    const act = b.dataset.adAct;
    if (act === 'upgrade') openUpgrade();
    else if (act === 'downloads') A.go('downloads');
    else if (act === 'github') window.open('https://github.com/uzairahm014/aurora-suite', '_blank', 'noopener');
    else if (act === 'sponsor') {
      const cfg = A._monetisation && A._monetisation.ads;
      if (cfg && cfg.sponsorUrl) window.open(cfg.sponsorUrl, '_blank', 'noopener');
    }
  });

  /* ───────────────────────── upgrade sheet ───────────────────────── */
  function benefitList() {
    return `
      <div class="stack" style="gap:9px">
        ${[
          ['No ads', 'The sponsor strip disappears across the whole app.'],
          ['500 items per transfer', 'Free accounts move up to 100 photos or videos at a time.'],
          ['Pick the quality', 'Original, High (90%), Standard (80%) or Small (60%).'],
          ['Faster lane', 'Up to 4 signing jobs at once, and priority on the signer queue when it is busy.'],
          ['Smart Flash iOS', 'Picks the newest Apple-signed iOS for the connected iPhone and fills the restore. It never bypasses Apple signing.'],
          ['Same signing', 'Free and Premium use the same certificate flow. Premium does not fake a signature.']
        ].map(([t, s]) => `<div class="row" style="gap:10px;align-items:flex-start">
          <span class="pv-check">${A.icon('check', 12)}</span>
          <div style="min-width:0"><div class="small strong">${t}</div><div class="tiny muted">${s}</div></div>
        </div>`).join('')}
      </div>`;
  }

  A.premium = {
    PRICE, LIMITS, QUALITIES,
    isPro, limits, chosenQuality, setQuality, activate, deactivate,
    loadConfig, checkout, verifyKey, verifySession, refreshStatus, openPortal, paintAdStrip,
    openUpgrade, isLive, freeAccess, planName, counterLabel, launchCard, paintLaunchStrip,
    openLaunchSheet, refreshLaunch, launchState: () => Object.assign({}, launch),
    badge: () => (isLive() ? (isPro() ? 'Premium' : 'Free') : 'Free launch'),
    boot
  };

  function openUpgrade(reason) {
    if (!isLive()) return openLaunchSheet();
    if (isPro()) return openAccountSheet();
    const body = A.h(`<div class="stack">
      <div class="pv-hero">
        <div>
          <div class="pv-kicker">Aurora Premium</div>
          <div class="pv-price">${PRICE.label}<span>/ month</span></div>
          <div class="tiny muted">Cancel any time. Billed every month in GBP.</div>
        </div>
        <span class="pv-badge">${A.icon('star', 14)} No ads</span>
      </div>
      ${reason ? `<div class="notice notice-info">${A.icon('info', 15)}<div>${A.esc(reason)}</div></div>` : ''}
      ${benefitList()}
      <div class="divider"></div>
      <div class="pv-pay" data-pay>
        <div class="hint">Checking how card payments are connected on this deployment…</div>
      </div>
      <details class="pv-key">
        <summary>I have a licence key</summary>
        <div class="field mt-10">
          <label class="label">Licence key</label>
          <div class="row" style="gap:8px"><input class="input mono" data-key placeholder="AURORA-XXXX-XXXX"><button class="btn" data-keygo>Unlock</button></div>
          <div class="hint">A licence key is checked by this site's server. It is not sent anywhere else.</div>
        </div>
      </details>
      <div class="notice notice-warn">
        ${A.icon('shield', 15)}
        <div><b>Card data never touches Aurora.</b> A hosted payment page takes the card details and sends a receipt back. Aurora never asks for your Apple ID email, password or two-factor code. If a site asks for those, it is phishing.</div>
      </div>
    </div>`);
    const close = A.sheet({ title: 'Unlock Premium', sub: '£3 per month · cancel any time', body, wide: true });

    loadConfig().then((cfg) => {
      const pay = body.querySelector('[data-pay]');
      if (!pay) return;
      if (cfg.checkout) {
        pay.innerHTML = `<button class="btn btn-primary btn-block btn-lg" data-paygo>${A.icon('apple', 16)} Continue to secure checkout — ${PRICE.label}/month</button>
          <div class="hint center mt-10">You will leave Aurora for the payment page. The £3 is charged monthly.</div>`;
        pay.querySelector('[data-paygo]').onclick = async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.innerHTML = A.icon('refresh', 15) + ' Opening checkout…';
          try { await checkout(); }
          catch (err) {
            btn.disabled = false;
            btn.innerHTML = 'Continue to secure checkout';
            A.toast('Checkout is not available: ' + err.message, 'bad', 8000);
          }
        };
      } else {
        pay.innerHTML = `<div class="notice notice-warn">${A.icon('alert', 15)}<div><b>Card checkout is not connected on this deployment yet.</b><br>
          The owner must add <span class="mono">STRIPE_SECRET_KEY</span> in Vercel before the £3/month button can take a card. Use a licence key below if you have one.</div></div>`;
      }
    });

    const go = async () => {
      const key = body.querySelector('[data-key]').value.trim();
      if (!key) { A.toast('Enter a licence key first', 'warn'); return; }
      const btn = body.querySelector('[data-keygo]');
      btn.disabled = true;
      btn.textContent = 'Checking…';
      try {
        await verifyKey(key);
        close();
        A.refresh();
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Unlock';
        A.toast(err.message, 'bad', 7000);
      }
    };
    body.querySelector('[data-keygo]').onclick = go;
    body.querySelector('[data-key]').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  function openAccountSheet() {
    const p = state();
    const until = untilTime(p.until);
    const body = A.h(`<div class="stack">
      <div class="pv-hero">
        <div>
          <div class="pv-kicker">Premium is active</div>
          <div class="pv-price">${PRICE.label}<span>/ month</span></div>
          <div class="tiny muted">${until ? 'Paid through ' + A.fmtDate(until) : 'Active on this browser'}</div>
        </div>
        <span class="pv-badge">${A.icon('check', 14)} No ads</span>
      </div>
      ${benefitList()}
      <div class="divider"></div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn" data-pm-refresh>${A.icon('refresh', 14)} Refresh status</button>
        <button class="btn btn-ghost" data-pm-portal>${A.icon('link', 14)} Manage subscription</button>
        <button class="btn btn-ghost" data-pm-off>Turn off on this browser</button>
      </div>
      <div class="hint">“Manage subscription” opens the payment provider's billing page. Cancelling stops future charges; Premium stays on until the paid period ends.</div>
    </div>`);
    const close = A.sheet({ title: 'Aurora Premium', sub: 'Your plan', body, wide: true });
    body.querySelector('[data-pm-refresh]').onclick = async (e) => {
      e.currentTarget.disabled = true;
      try { await refreshStatus(); close(); A.toast('Premium status is current', 'ok'); A.refresh(); }
      catch (err) { e.currentTarget.disabled = false; A.toast(err.message, 'bad'); }
    };
    body.querySelector('[data-pm-portal]').onclick = async (e) => {
      e.currentTarget.disabled = true;
      try { await openPortal(); }
      catch (err) { e.currentTarget.disabled = false; A.toast(err.message, 'warn', 7000); }
    };
    body.querySelector('[data-pm-off]').onclick = () => {
      close();
      deactivate('Premium is off on this browser. Your subscription is not cancelled.');
    };
  }

  /* ───────────────────────── page ───────────────────────── */
  function drawPremium(host) {
    if (!isLive()) return drawLaunchPage(host);
    loadConfig().then(() => { if (A.current === 'premium') paintAdStrip(); });
    const pro = isPro();
    const p = state();
    const until = untilTime(p.until);
    const rows = [
      ['Price', 'Free', '£3 / month'],
      ['Ads', 'Sponsor strip', 'None'],
      ['Media transfer', '100 photos or videos', '500 photos or videos'],
      ['Transfer quality', 'Standard (80%)', 'Original, High, Standard or Small'],
      ['Signing lane', '1 job at a time', 'Up to 4 jobs + priority queue'],
      ['Smart Flash iOS', 'Locked', 'Included'],
      ['Signing & install', 'Included', 'Included — same real signature'],
      ['Apple ID', 'Never needed', 'Never needed']
    ];
    host.innerHTML = `
      ${A.ui.head({
        eyebrow: 'Plan',
        title: 'Premium. £3 a month.',
        sub: 'Remove the ads, move more media, choose the quality, and unlock Smart Flash. Signing stays honest on both plans.',
        actions: `<button class="btn btn-ghost" data-pm-act="limits">${A.icon('info', 15)} Plan limits</button>`
      })}
      <div class="grid g-2-1">
        <div class="stack">
          ${A.ui.card({
            title: pro ? 'Premium is active' : 'Your plan',
            sub: pro ? (until ? 'Paid through ' + A.fmtDate(until) : 'Active on this browser') : 'Free plan',
            actions: pro ? '' : `<span class="badge badge-acc">£3 / month</span>`,
            body: pro ? `
              <div class="pv-status">
                <span class="pv-check big">${A.icon('check', 20)}</span>
                <div><div class="strong">Ads are off and the premium tools are unlocked.</div>
                <div class="hint">Up to 500 items per transfer, all four quality levels, Smart Flash and the priority signing lane.</div></div>
              </div>
              <div class="row mt-14" style="gap:8px;flex-wrap:wrap">
                <button class="btn btn-primary" data-pm-act="account">${A.icon('star', 15)} Manage Premium</button>
                <button class="btn btn-ghost" data-pm-act="refresh">${A.icon('refresh', 14)} Refresh status</button>
              </div>`
            : `
              <div class="pv-free">
                <div><div class="kpi-label">Free plan</div><div class="kpi-value" style="font-size:26px">100<span> items</span></div>
                  <div class="hint mt-10">Per transfer. Standard quality. Ads on. One signing job at a time.</div></div>
                <div><div class="kpi-label">Premium</div><div class="kpi-value" style="font-size:26px">500<span> items</span></div>
                  <div class="hint mt-10">Per transfer. Any quality. No ads. Faster lane.</div></div>
              </div>
              <button class="btn btn-primary btn-block btn-lg mt-16" data-pm-act="upgrade">${A.icon('star', 16)} Start Premium — £3/month</button>
              <div class="hint center mt-10">Cancel any time. Hosted checkout handles the card.</div>`
          })}
          ${A.ui.card({
            title: 'What each plan gets',
            body: `<div class="pv-table">
              <div class="pv-row pv-head"><span>Feature</span><span>Free</span><span>Premium</span></div>
              ${rows.map(([f, a, b]) => `<div class="pv-row"><span>${f}</span><span>${a}</span><span class="pv-strong">${b}</span></div>`).join('')}
            </div>`
          })}
          ${A.ui.card({
            title: 'Honest limits',
            body: `<p class="hint"><b>Premium cannot make iOS install faster than Apple allows.</b> It puts your signing job first when the signer queue is busy, and it runs up to four jobs at once. The iOS install itself still uses your Wi-Fi or mobile data.</p>
              <p class="hint mt-10"><b>Smart Flash only uses Apple-signed firmware.</b> It picks the newest build Apple still signs for the connected iPhone. It does not save blobs, bypass activation, or fake a restore.</p>
              <p class="hint mt-10"><b>Premium is not needed to sign or install.</b> Both plans use your own certificate and the same signer. The paid part is convenience and capacity.</p>`
          })}
        </div>
        <div class="stack">
          ${A.ui.card({
            title: 'Monetisation that is visible',
            sub: 'No surprise charges',
            body: `<div class="stack" style="gap:10px">
              ${[
                ['globe', 'Ads for free users', 'The sponsor strip is labelled “Ad” and disappears on Premium.'],
                ['lock', 'No card details here', 'The hosted checkout takes them. Aurora sees a receipt, not your card.'],
                ['refresh', 'Cancel any time', 'Use Manage subscription. Premium runs to the end of the paid month.'],
                ['shield', 'No Apple credentials', 'Aurora never asks for your Apple ID or 2FA code. Certificates are files, not logins.']
              ].map(([i, t, s]) => `<div class="row" style="gap:10px;align-items:flex-start">
                <span class="kpi-ico">${A.icon(i, 15)}</span>
                <div><div class="small strong">${t}</div><div class="tiny muted">${s}</div></div>
              </div>`).join('')}
            </div>`
          })}
          ${A.ui.card({
            title: 'Need a licence key?',
            body: `<p class="hint">A key unlocks Premium without a card. It is checked by the site's server against the configured key list. Keys are not posted to Aurora or to any other service.</p>
            <button class="btn btn-sm mt-12" data-pm-act="key">${A.icon('key', 14)} Enter a key</button>`
          })}
        </div>
      </div>`;

    host.querySelectorAll('[data-pm-act]').forEach((b) => {
      b.onclick = () => {
        const act = b.dataset.pmAct;
        if (act === 'upgrade' || act === 'key') openUpgrade(act === 'key' ? 'Unlock with a licence key.' : '');
        else if (act === 'account') openAccountSheet();
        else if (act === 'refresh') {
          b.disabled = true;
          refreshStatus().then(() => { A.toast('Premium status is current', 'ok'); A.refresh(); })
            .catch((err) => { b.disabled = false; A.toast(err.message, 'warn', 7000); });
        } else if (act === 'limits') {
          A.sheet({
            title: 'Plan limits',
            body: `<div class="stack">
              <div class="stat-line"><span>Free batch</span><b>100 items</b></div>
              <div class="stat-line"><span>Premium batch</span><b>500 items</b></div>
              <div class="stat-line"><span>Free quality</span><b>Standard 80%</b></div>
              <div class="stat-line"><span>Premium quality</span><b>Original · 90 · 80 · 60</b></div>
              <div class="stat-line"><span>Free signing</span><b>1 at a time</b></div>
              <div class="stat-line"><span>Premium signing</span><b>up to 4 + priority</b></div>
              <div class="hint">The batch limit applies to one transfer. You can start another transfer after it finishes. Videos keep their original file; browsers cannot reliably re-encode video, and Aurora will not pretend to.</div>
            </div>`
          });
        }
      };
    });
  }

  A.register('premium', { title: 'Premium', render: drawPremium });

  /* ───────────────────────── boot ───────────────────────── */
  function boot() {
    paintLaunchStrip();
    paintAdStrip();
    startLaunchPolling();
    loadConfig()
      .then(() => {
        paintLaunchStrip();
        paintAdStrip();
        /* The shell registers its launch listener during boot. Tell it once
           after the first config so the plan pill and overview card are not
           left on the pre-fetch “connecting” value. */
        setTimeout(() => A.bus.emit('launch:data', Object.assign({}, launch)), 0);
        visit();
      })
      .catch(() => { paintLaunchStrip(); paintAdStrip(); });
    const params = new URLSearchParams(location.search);
    const sid = params.get('premium_session');
    if (sid) {
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
      if (isLive()) {
        verifySession(sid).then(() => {
          A.toast('Payment received. Premium is active.', 'ok', 8000);
          if (A.current === 'premium') A.refresh();
        }).catch((err) => A.toast('Could not verify the payment: ' + err.message, 'bad', 9000));
      }
    } else if (isLive() && isPro()) {
      const p = state();
      if (p.subscriptionId && Date.now() - (p.lastCheck || 0) > 6 * 60 * 60 * 1000) {
        refreshStatus().catch(() => {});
      }
    }
    A.bus.on('launch', () => { paintChromeSoon(); });
  }

  function paintChromeSoon() {
    setTimeout(() => { paintLaunchStrip(); paintAdStrip(); }, 0);
  }
})();
