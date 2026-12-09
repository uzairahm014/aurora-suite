/* Aurora — Premium plan, ads and licence checks.
   Free: ads, one signing job at a time, 100 media items, standard quality.
   Premium: £3/month, no ads, 500 items, any quality, Smart Flash, priority queue. */
(function () {
  'use strict';
  const A = window.A;

  const PRICE = { amount: 3, currency: 'GBP', label: '£3', period: 'month' };
  const LIMITS = {
    free: { items: 100, concurrency: 1, ads: true, smartFlash: false, priority: false, qualities: ['standard'] },
    premium: { items: 500, concurrency: 4, ads: false, smartFlash: true, priority: true, qualities: ['original', 'high', 'standard', 'small'] }
  };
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

  function isPro() {
    const p = state();
    if (!p || p.tier !== 'premium') return false;
    const until = untilTime(p.until);
    if (until != null && until < Date.now()) return false;
    return true;
  }

  function limits() {
    return isPro() ? LIMITS.premium : LIMITS.free;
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
    } catch (e) {
      A._monetisation = {
        ok: false,
        price: { amount: 300, currency: 'GBP', label: '£3' },
        checkout: false,
        licenceKeys: false,
        ads: {}
      };
    }
    return A._monetisation;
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
  let adsenseLoaded = false;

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
      adsenseLoaded = true;
    }
    return `<div class="ad-network">
      <span class="ad-tag">Ad</span>
      <ins class="adsbygoogle" style="display:block" data-ad-client="${A.esc(cfg.adsenseClient)}" data-ad-slot="${A.esc(cfg.adsenseSlot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>
    </div>`;
  }

  function paintAdStrip() {
    const host = document.getElementById('ad-strip');
    if (!host) return;
    if (isPro() || !document.body || document.body.classList.contains('ad-off')) {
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
    openUpgrade,
    badge: () => (isPro() ? 'Premium' : 'Free'),
    boot
  };

  function openUpgrade(reason) {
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
    paintAdStrip();
    loadConfig().then(() => paintAdStrip()).catch(() => {});
    const params = new URLSearchParams(location.search);
    const sid = params.get('premium_session');
    if (sid) {
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
      verifySession(sid).then(() => {
        A.toast('Payment received. Premium is active.', 'ok', 8000);
        if (A.current === 'premium') A.refresh();
      }).catch((err) => A.toast('Could not verify the payment: ' + err.message, 'bad', 9000));
    } else if (isPro()) {
      const p = state();
      if (p.subscriptionId && Date.now() - (p.lastCheck || 0) > 6 * 60 * 60 * 1000) {
        refreshStatus().catch(() => {});
      }
    }
    A.bus.on('render', () => { /* the strip is part of the shell, not the view */ });
  }
})();
