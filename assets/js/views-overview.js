/* Aurora — Overview */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, empty, ring, spark } = A.ui;

  function stats() {
    const jobs = A.state.jobs;
    const signed = A.state.stats.signed || 0;
    const queue = jobs.filter((j) => ['queued', 'preflight', 'signing', 'uploading'].includes(j.status)).length;
    const certs = A.state.certs;
    const healthy = certs.filter((c) => A.certs.healthy(c)).length;
    const active = A.certs.active();
    return { signed, queue, certs: certs.length, healthy, active };
  }

  function deviceCard() {
    const d = A.device.status();
    const agent = A.agent();
    const isIOS = d.isIOS;
    return card({
      title: 'Device link',
      sub: agent ? 'Desktop agent connected over USB' : isIOS ? 'Safari on this iPhone' : 'No USB device attached',
      actions: `<button class="btn btn-sm btn-ghost" data-act="link">${A.icon('link', 14)} ${isIOS ? 'Install tips' : 'Link phone'}</button>`,
      body: `
        <div class="row" style="gap:14px;align-items:center">
          <div class="job-ico" style="width:52px;height:52px;border-radius:14px">${A.icon('device', 24)}</div>
          <div style="flex:1;min-width:0">
            <div class="row" style="gap:8px">
              <strong style="font-size:14px">${A.esc(d.name || 'No device')}</strong>
              ${d.connected ? badge('ok', 'Connected') : badge('muted', 'Offline')}
            </div>
            <div class="tiny muted mt-6">${A.esc(d.via)}${d.os ? ` · iOS ${A.esc(d.os)}` : ''}${d.model ? ` · ${A.esc(d.model)}` : ''}</div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="grid g2" style="gap:10px">
          <div class="stat-line" style="padding-top:0"><span>Screen</span><b>${A.esc(d.screen || '—')}</b></div>
          <div class="stat-line" style="padding-top:0"><span>Viewport</span><b>${innerWidth}×${innerHeight}</b></div>
        </div>
        ${agent ? '' : `<div class="notice notice-info mt-14">${A.icon('info', 15)}<div>USB detection needs the desktop agent. Install <b>Aurora for Windows</b> to read UDID, battery and installed profiles over the cable — read-only unless you start a job.</div></div>`}
        <div class="row mt-14" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm" data-act="agent">${A.icon('windows', 14)} Get Windows agent</button>
          <button class="btn btn-sm btn-ghost" data-act="ipa">${A.icon('apple', 14)} Get iPhone IPA</button>
        </div>`
    });
  }

  function compatCard() {
    const rows = [
      ['iOS 27 beta 3+', 'soon', 'No public jailbreak'],
      ['iOS 26.x', 'soon', 'No public jailbreak'],
      ['iOS 18.4 – 18.7', 'research', 'Partial research tooling'],
      ['iOS 17.0 – 18.3', 'research', 'Device-dependent'],
      ['Signing & install', 'ok', 'Works on all versions']
    ];
    const kind = { ok: 'ok', soon: 'info', research: 'warn', bad: 'bad' };
    const text = { ok: 'Available', soon: 'Coming soon', research: 'Research', bad: 'Unsupported' };
    return card({
      title: 'Version support',
      sub: 'Signing works everywhere; kernel-level jailbreak does not.',
      actions: `<button class="linklike" data-act="jailbreak">Details</button>`,
      body: `<div class="stack" style="gap:2px">${rows.map(([v, s, note]) => `
        <div class="stat-line"><span style="display:flex;align-items:center;gap:9px">
          <span class="mono" style="color:var(--txt)">${v}</span>
        </span><span style="display:flex;align-items:center;gap:10px">
          <span class="tiny muted" style="font-family:var(--font)">${note}</span>${badge(kind[s], text[s])}
        </span></div>`).join('')}</div>`
    });
  }

  function setupCard() {
    const hasCert = A.state.certs.length > 0 || !!A.apiBase();
    const hasSigner = !!A.state.settings.signerUrl;
    const hasApp = !!A.agent();
    const steps = [
      { done: hasCert, title: 'Add a signing identity', sub: 'Your .p12 + .mobileprovision, or the linked signer pool.', act: 'certs', cta: 'Add cert' },
      { done: hasSigner, title: 'Connect a signer', sub: 'Run the Aurora signer (Docker/VPS) or the desktop agent. It performs the actual codesign.', act: 'settings', cta: 'Configure' },
      { done: hasApp, title: 'Install the companion app', sub: 'Optional: USB installs and UDID readout from the Windows agent.', act: 'apps', cta: 'Downloads' }
    ];
    const pct = steps.filter((s) => s.done).length / steps.length;
    return card({
      title: 'Finish setup',
      sub: `${steps.filter((s) => s.done).length} of ${steps.length} complete`,
      body: `
        <div class="row" style="gap:14px;margin-bottom:14px">
          ${ring(pct, Math.round(pct * 100) + '%', 54)}
          <div class="tiny muted">Aurora is local-first. Nothing is uploaded until you press <b style="color:var(--txt)">Sign</b>, and then only to the signer you configured.</div>
        </div>
        <div class="stack" style="gap:8px">${steps.map((s) => `
          <div class="row" style="gap:10px;padding:9px 11px;border:1px solid var(--line);border-radius:11px;background:rgba(255,255,255,.02)">
            <span style="flex:0 0 20px;height:20px;border-radius:50%;display:grid;place-items:center;border:1px solid ${s.done ? 'rgba(61,220,151,.45)' : 'var(--line-2)'};background:${s.done ? 'rgba(61,220,151,.15)' : 'transparent'};color:${s.done ? 'var(--ok)' : 'var(--txt-3)'}">
              ${s.done ? A.icon('check', 12) : A.icon('chevron', 12)}
            </span>
            <div style="flex:1;min-width:0">
              <div class="small strong">${s.title}</div>
              <div class="tiny muted truncate">${s.sub}</div>
            </div>
            ${s.done ? '' : `<button class="btn btn-sm btn-ghost" data-act="${s.act}">${s.cta}</button>`}
          </div>`).join('')}</div>`
    });
  }

  function pipelineCard() {
    const jobs = A.state.jobs.slice(0, 5);
    return card({
      cls: '',
      title: 'Signing pipeline',
      sub: jobs.length ? `${A.state.jobs.length} job${A.state.jobs.length === 1 ? '' : 's'} in this session` : 'Batch drop IPAs to begin',
      actions: `<button class="btn btn-sm btn-primary" data-act="new">${A.icon('plus', 14)} New job</button>`,
      body: jobs.length
        ? `<div class="joblist">${jobs.map((j) => A.signJobRow(j)).join('')}</div>
           <div class="row mt-14" style="justify-content:flex-end"><button class="linklike" data-act="sign">Open signing studio →</button></div>`
        : empty('sign', 'Nothing queued yet',
            'Drop one or many <b>.ipa</b> files anywhere on this page. Aurora reads the bundle, pulls the icon and prepares entitlements before signing.',
            `<button class="btn btn-sm mt-10" data-act="new">${A.icon('upload', 14)} Choose IPA files</button>`)
    });
  }

  function identityCard() {
    const c = A.certs.active();
    const s = A.settings();
    if (!c) {
      const pooled = !!A.apiBase();
      return card({
        title: 'Signing identity',
        sub: pooled ? 'Signer pool' : 'No certificate loaded',
        actions: `<button class="btn btn-sm" data-act="certs">${A.icon('plus', 14)} ${pooled ? 'Open' : 'Add'}</button>`,
        body: pooled
          ? empty('key', 'The signer holds the certificate',
            'Drop an IPA and press Sign. The linked signer picks its freshest healthy certificate, so there is no certificate upload in this browser.',
            `<button class="btn btn-sm btn-primary mt-10" data-act="new">${A.icon('upload', 14)} Choose an IPA</button>`)
          : empty('key', 'No signing identity',
            'Add your Apple Development or Distribution certificate. Aurora monitors expiry and revocation, and rotates automatically when a fresher cert appears.',
            `<button class="btn btn-sm btn-primary mt-10" data-act="certs">${A.icon('upload', 14)} Upload certificate</button>`)
      });
    }
    const days = A.daysUntil(c.expiresAt);
    const total = 365;
    const pct = days == null ? 1 : Math.max(0, Math.min(1, days / total));
    const tone = days != null && days < 14 ? 'bad' : days != null && days < 45 ? 'warn' : 'ok';
    return card({
      title: 'Signing identity',
      sub: s.autoRotate ? 'Auto-rotation is on' : 'Auto-rotation is off',
      actions: `<button class="btn btn-sm btn-ghost" data-act="refresh-certs">${A.icon('refresh', 14)}</button>`,
      body: `
        <div class="row" style="gap:16px;align-items:center">
          ${ring(pct, days == null ? '∞' : days, 72)}
          <div style="flex:1;min-width:0">
            <div class="small strong truncate" title="${A.esc(c.label)}">${A.esc(c.label)}</div>
            <div class="tiny muted mt-6">Team ${A.esc(c.teamId || '—')}</div>
            <div class="row mt-6" style="gap:6px">
              ${badge(tone, days == null ? 'No expiry data' : days + ' days left')}
              ${c.wildcard ? badge('acc', 'Wildcard') : ''}
            </div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="stat-line"><span>Profile expires</span><b>${A.fmtDate(c.expiresAt)}</b></div>
        <div class="stat-line"><span>Last health check</span><b>${A.timeAgo(c.lastCheck)}</b></div>
        <div class="stat-line"><span>App ID</span><b class="truncate" style="max-width:60%">${A.esc(c.appId || '—')}</b></div>
        <div class="switch-row">
          <div class="switch-text"><strong>Auto-rotate</strong><span>Switch to the freshest non-revoked cert in the vault.</span></div>
          <button class="switch ${s.autoRotate ? 'on' : ''}" data-act="toggle-rotate" aria-label="Auto rotate"></button>
        </div>`
    });
  }

  A.renderOverview = function (host) {
    const st = stats();
    const sparkData = (n) => Array.from({ length: 12 }, (_, i) => 4 + Math.sin(i * 1.2 + n) * 3 + i * 0.6 + (i === 11 ? n : 0));
    host.innerHTML = `
      ${head({
        eyebrow: 'Control room',
        title: 'Everything ready to sign.',
        sub: 'Batch sign IPAs with your own certificate, swap icons, and push installs over the air — from a PC or straight from the phone.',
        actions: `<button class="btn btn-ghost" data-act="refresh-certs">${A.icon('refresh', 15)} Health check</button>
                  <button class="btn btn-primary" data-act="new">${A.icon('plus', 15)} New signing job</button>`
      })}

      ${A.premium.launchCard()}

      <div class="grid g4">
        <div class="card kpi hover" data-act="sign">
          <div class="kpi-top"><div class="kpi-label">Signed builds</div><div class="kpi-ico">${A.icon('shield', 15)}</div></div>
          <div class="kpi-value">${A.fmtNum(st.signed)}<small>total</small></div>
          <div class="kpi-foot">${A.state.stats.failed ? `<span class="delta down">${A.state.stats.failed} failed</span>` : '<span class="delta">stable</span>'} this session</div>
          <canvas class="spark" data-spark="${st.signed}"></canvas>
        </div>
        <div class="card kpi hover" data-act="certs">
          <div class="kpi-top"><div class="kpi-label">Active identity</div><div class="kpi-ico">${A.icon('key', 15)}</div></div>
          <div class="kpi-value">${st.healthy}<small>/ ${st.certs} certs</small></div>
          <div class="kpi-foot">${st.active ? badge('ok', 'Ready to sign') : badge('warn', 'Add a certificate')}</div>
          <canvas class="spark" data-spark="${st.healthy + 3}"></canvas>
        </div>
        <div class="card kpi hover" data-act="sign">
          <div class="kpi-top"><div class="kpi-label">In queue</div><div class="kpi-ico">${A.icon('clock', 15)}</div></div>
          <div class="kpi-value">${st.queue}<small>jobs</small></div>
          <div class="kpi-foot">${st.queue ? badge('info', 'Processing') : badge('muted', 'Idle')}</div>
          <canvas class="spark" data-spark="${st.queue + 1}"></canvas>
        </div>
        <div class="card kpi hover" data-act="store">
          <div class="kpi-top"><div class="kpi-label">Library</div><div class="kpi-ico">${A.icon('store', 15)}</div></div>
          <div class="kpi-value">${A.fmtNum(A.catalog.apps.length)}<small>titles</small></div>
          <div class="kpi-foot">${badge('acc', A.state.sources.filter((s) => s.enabled).length + ' sources')}</div>
          <canvas class="spark" data-spark="${7}"></canvas>
        </div>
      </div>

      <div class="grid g-2-1 mt-18">${pipelineCard()}${identityCard()}</div>
      <div class="grid g-2-1 mt-18">${deviceCard()}${compatCard()}</div>
      <div class="grid g2 mt-18">${setupCard()}
        <section class="card">
          <div class="card-head"><div><div class="card-title">Quick actions</div><div class="card-sub">The three things people actually do</div></div></div>
          <div class="card-body">
            <div class="grid g2" style="gap:10px">
              ${[
                ['upload', 'Batch sign IPAs', 'Drop files, press sign, install.', 'new'],
                ['store', 'Browse library', 'Open-source apps you can sign.', 'store'],
                ['key', 'Manage certificates', 'Upload, monitor, auto-rotate.', 'certs'],
                ['device', 'Jailbreak status', 'Honest compatibility matrix.', 'jailbreak']
              ].map(([ico, t, s, act]) => `
                <button class="card pad hover" style="text-align:left;border-radius:14px" data-act="${act}">
                  <div class="kpi-ico" style="margin-bottom:10px">${A.icon(ico, 16)}</div>
                  <div class="small strong">${t}</div>
                  <div class="tiny muted mt-6">${s}</div>
                </button>`).join('')}
            </div>
          </div>
        </section>
      </div>`;

    A.$$('canvas.spark', host).forEach((c, i) => spark(c, sparkData(i), 250 + i * 22));

    host.onclick = (e) => {
      const t = e.target.closest('[data-act]');
      if (!t) return;
      const act = t.dataset.act;
      if (act === 'new') A.pickIpa();
      else if (act === 'sign') A.go('sign');
      else if (act === 'store') A.go('store');
      else if (act === 'certs') A.go('certs');
      else if (act === 'jailbreak') A.go('jailbreak');
      else if (act === 'settings') A.go('settings');
      else if (act === 'refresh-certs') A.runCertCheck(true);
      else if (act === 'toggle-rotate') {
        A.settings().autoRotate = !A.settings().autoRotate;
        A.save(); A.refresh();
        A.toast('Auto-rotation ' + (A.settings().autoRotate ? 'enabled' : 'disabled'), 'ok');
      } else if (act === 'link') A.linkSheet();
      else if (act === 'agent') A.go('downloads');
      else if (act === 'ipa') A.go('downloads');
      else if (act === 'apps') A.go('downloads');
    };
  };

  A.register('overview', { title: 'Overview', render: A.renderOverview });
})();
