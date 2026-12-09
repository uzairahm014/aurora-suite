/* Aurora — Certificate vault, auto-rotation, Apple DNS, admin */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, empty, ring, copyBlock } = A.ui;

  let tab = 'vault';
  const TABS = [
    ['vault', 'Certificate vault'],
    ['rotation', 'Auto-rotation'],
    ['dns', 'Apple DNS & trust'],
    ['admin', 'Admin']
  ];

  /* ───────────────────────── upload flow ───────────────────────── */
  A.certUploadSheet = function (opts) {
    opts = opts || {};
    const body = A.h(`<div class="stack">
      <div class="notice notice-warn">${A.icon('shield', 15)}<div>Only upload certificates you are authorised to use. Aurora stores them in this browser's IndexedDB — never on a server unless you explicitly send a job to your own signer.<br><b>Aurora never asks for your Apple ID email, password or two-factor code.</b> A .p12 is a certificate file, not your account login. If someone asks for your Apple login, it is phishing.</div></div>
      <div class="field"><label class="label">Label</label>
        <input class="input" data-label placeholder="Acme Distribution 2026"></div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label class="label">Certificate (.p12)</label>
          <label class="dropzone" style="padding:20px 14px;cursor:pointer">
            <div class="dz-icon" style="width:40px;height:40px;margin-bottom:8px">${A.icon('key', 18)}</div>
            <div class="small strong" data-p12name>Choose .p12 / .pfx</div>
            <div class="tiny muted mt-6">Private key + certificate</div>
            <input type="file" accept=".p12,.pfx" hidden data-p12>
          </label></div>
        <div class="field"><label class="label">Provisioning profile</label>
          <label class="dropzone" style="padding:20px 14px;cursor:pointer">
            <div class="dz-icon" style="width:40px;height:40px;margin-bottom:8px">${A.icon('cert', 18)}</div>
            <div class="small strong" data-provname>Choose .mobileprovision</div>
            <div class="tiny muted mt-6">Defines the App ID + devices</div>
            <input type="file" accept=".mobileprovision,.provisionprofile" hidden data-prov>
          </label></div>
      </div>
      <div class="field"><label class="label">P12 password</label>
        <input class="input" type="password" data-pw placeholder="Leave blank if the key has no password" autocomplete="new-password">
        <div class="hint">Held in memory for this session only. You'll be asked again after a reload.</div></div>
      <div class="hint" data-provinfo></div>
    </div>`);
    const foot = A.h(`<div class="row"><button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-save>${A.icon('upload', 14)} Add to vault</button></div>`);
    const close = A.sheet({ title: 'Add signing identity', sub: 'Certificate + provisioning profile', body, footer: foot, wide: true });

    let p12File = null, provFile = null, parsed = null;
    const p12Input = body.querySelector('[data-p12]');
    const provInput = body.querySelector('[data-prov]');
    p12Input.onchange = () => {
      p12File = p12Input.files[0];
      if (p12File) body.querySelector('[data-p12name]').textContent = p12File.name;
    };
    provInput.onchange = async () => {
      provFile = provInput.files[0];
      if (!provFile) return;
      body.querySelector('[data-provname]').textContent = provFile.name;
      try {
        parsed = A.certs.parseProvision(await provFile.arrayBuffer());
        const info = body.querySelector('[data-provinfo]');
        info.innerHTML = `<div class="notice notice-ok">${A.icon('check', 15)}<div>
          <b>${A.esc(parsed.name)}</b> · Team ${A.esc(parsed.teamId)}<br>
          App ID ${A.esc(parsed.appId)} · expires ${A.fmtDate(parsed.expiresAt)}<br>
          ${parsed.isEnterprise ? 'Enterprise (all devices)' : (parsed.devices.length ? parsed.devices.length + ' registered devices' : 'App Store / ad-hoc without device list')}
        </div></div>`;
        if (!body.querySelector('[data-label]').value) body.querySelector('[data-label]').value = parsed.name;
      } catch (e) {
        body.querySelector('[data-provinfo]').innerHTML = `<div class="notice notice-bad">${A.icon('alert', 15)}<div>${A.esc(e.message)}</div></div>`;
      }
    };

    foot.querySelector('[data-cancel]').onclick = close;
    foot.querySelector('[data-save]').onclick = async () => {
      if (!p12File && !opts.metaOnly) { A.toast('Choose a .p12 first', 'warn'); return; }
      if (!parsed) { A.toast('Choose a provisioning profile so Aurora can read the team and expiry', 'warn'); return; }
      const label = body.querySelector('[data-label]').value.trim() || parsed.name;
      const password = body.querySelector('[data-pw]').value;
      const p12Buf = p12File ? await p12File.arrayBuffer() : null;
      let fingerprint = null;
      if (p12Buf) {
        try { fingerprint = await A.fingerprint(p12Buf); }
        catch (e) { /* WebCrypto unavailable; revocation matching will rely on the signer */ }
      }
      const cert = A.certs.add({
        label, teamId: parsed.teamId, teamName: parsed.name, appId: parsed.appId,
        expiresAt: parsed.expiresAt, status: 'active', revoked: false,
        wildcard: parsed.wildcard, hasFiles: !!p12File, fingerprint,
        p12Name: p12File ? p12File.name : null, provName: provFile ? provFile.name : null,
        deviceCount: parsed.devices.length, enterprise: parsed.isEnterprise,
        source: opts.admin ? 'admin' : 'upload'
      });
      if (p12Buf || provFile) {
        try {
          await A.vault.put({
            id: cert.id,
            p12: p12Buf,
            prov: provFile ? await provFile.arrayBuffer() : null
          });
        } catch (e) { A.toast('Could not store key material: ' + e.message, 'bad'); }
      }
      if (password) { A._secrets = A._secrets || {}; A._secrets[cert.id] = password; }
      const s = A.settings();
      if (!s.activeCertId || !A.certs.healthy(A.certs.byId(s.activeCertId))) s.activeCertId = cert.id;
      A.save();
      close();
      A.toast('Certificate added to vault', 'ok');
      A.refresh();
    };
  };

  /* ───────────────────────── health checks ───────────────────────── */
  A.runCertCheck = async function (loud) {
    if (loud) A.toast('Checking certificate health…', 'info');
    const res = await A.certs.checkAll();
    const rotated = A.certs.rotationTick();
    if (rotated) A.toast('Rotated signing identity → ' + rotated.label, 'ok');
    else if (res.remote) A.toast(`${res.remote} certificate${res.remote === 1 ? '' : 's'} changed by the revocation feed`, 'warn');
    else if (loud) A.toast(`Checked ${res.checked} certificate${res.checked === 1 ? '' : 's'}`, 'ok');
    A.bus.emit('certs', null);
    A.refresh();
    return res;
  };

  /* ───────────────────────── vault tab ───────────────────────── */
  function vaultTab() {
    const certs = A.certs.sorted();
    const active = A.certs.active();
    const healthy = certs.filter((c) => A.certs.healthy(c)).length;
    return `
      <div class="grid g-2-1">
        <div class="stack">
          ${card({
            title: 'Your certificates',
            sub: certs.length ? `${healthy} healthy of ${certs.length}` : 'Nothing in the vault',
            actions: `<button class="btn btn-sm btn-primary" data-act="add">${A.icon('plus', 14)} Add</button>`,
            body: certs.length ? `<div class="stack" style="gap:9px">${certs.map((c) => {
              const days = A.daysUntil(c.expiresAt);
              const ok = A.certs.healthy(c);
              const isActive = active && active.id === c.id;
              return `<div class="cert">
                <div class="cert-ico" style="${ok ? '' : 'background:rgba(251,113,133,.1);border-color:rgba(251,113,133,.25);color:#ffb0bc'}">${A.icon(ok ? 'shield' : 'alert', 18)}</div>
                <div class="cert-main">
                  <div class="cert-name">${A.esc(c.label)} ${isActive ? badge('ok', 'Active') : ''} ${c.source === 'admin' ? badge('acc', 'Admin') : ''}</div>
                  <div class="cert-meta">
                    <span>Team <b class="mono">${A.esc(c.teamId)}</b></span>
                    <span>${c.expiresAt ? 'expires ' + A.fmtDate(c.expiresAt) : 'no expiry data'}</span>
                    ${days != null ? `<span class="${days < 14 ? 'hint bad' : ''}">${days > 0 ? days + 'd left' : 'expired'}</span>` : ''}
                    ${c.deviceCount ? `<span>${c.deviceCount} devices</span>` : ''}
                  </div>
                </div>
                <div class="cert-actions">
                  ${isActive ? '' : `<button class="btn btn-sm btn-ghost" data-use="${c.id}">Use</button>`}
                  <button class="icon-btn" data-check="${c.id}" title="Check">${A.icon('refresh', 15)}</button>
                  <button class="icon-btn" data-del="${c.id}" title="Remove">${A.icon('trash', 14)}</button>
                </div>
              </div>`;
            }).join('')}</div>`
            : empty('key', 'No certificates yet',
              'Aurora needs a .p12 and the matching .mobileprovision. Add several — it will always sign with the freshest non-revoked one.',
              `<button class="btn btn-primary mt-10" data-act="add">${A.icon('upload', 14)} Upload certificate</button>`)
          })}
          ${A._remoteCerts && A._remoteCerts.length ? card({
            title: 'Signer pool',
            sub: 'Certificates available on your signing server',
            body: `<div class="stack" style="gap:8px">${A._remoteCerts.map((c) => `<div class="cert" style="padding:11px">
              <div class="cert-ico">${A.icon('key', 16)}</div>
              <div class="cert-main"><div class="cert-name">${A.esc(c.label || c.name || 'Certificate')}</div>
              <div class="cert-meta"><span class="mono">${A.esc(c.teamId || c.id || '')}</span><span>${c.expiresAt ? A.fmtDate(c.expiresAt) : ''}</span></div></div>
              ${badge(c.revoked ? 'bad' : 'ok', c.revoked ? 'Revoked' : 'Usable')}
            </div>`).join('')}</div>`
          }) : ''}
        </div>
        <div class="stack">
          ${card({ title: 'Key hygiene', body: `
            <div class="stack" style="gap:10px">
              ${[
                ['lock', 'Never share a .p12', 'One leaked key can sign malware in your team’s name and get every cert revoked.'],
                ['refresh', 'Rotate before expiry', 'Aurora flips to the newest healthy cert automatically when auto-rotation is on.'],
                ['shield', 'Revocation matters', 'Apple revokes wildly abused certs. A revoked cert makes every app it signed unlaunchable.']
              ].map(([i, t, s]) => `<div class="row" style="gap:10px;align-items:flex-start">
                <div class="kpi-ico" style="margin-top:2px">${A.icon(i, 15)}</div>
                <div><div class="small strong">${t}</div><div class="tiny muted">${s}</div></div>
              </div>`).join('')}
            </div>` })}
          ${card({ title: 'Shared uploads', sub: 'Let other people contribute certificates', body: `
            <p class="hint">Anyone with this page can open the vault and add <b>their own</b> certificate. Uploads are tagged so an admin can review them. Aurora never asks for, or accepts, someone else’s private key on your behalf.</p>
            <div class="row mt-14" style="gap:8px">
              <button class="btn btn-sm" data-act="copy-link">${A.icon('link', 14)} Copy upload link</button>
              <button class="btn btn-sm btn-ghost" data-tab="admin">${A.icon('users', 14)} Review</button>
            </div>` })}
        </div>
      </div>`;
  }

  /* ───────────────────────── rotation tab ───────────────────────── */
  function rotationTab() {
    const s = A.settings();
    const logs = A.state.log.filter((l) => /cert|rotat|revok/i.test(l.text)).slice(0, 8);
    const healthy = A.state.certs.filter((c) => A.certs.healthy(c)).length;
    return `<div class="grid g-2-1">
      <div class="stack">
        ${card({ title: 'Automatic certificate rotation', sub: 'Always sign with the freshest usable identity', body: `
          <div class="stack">
            <div class="switch-row" style="padding-top:0">
              <div class="switch-text"><strong>Auto-rotate on every run</strong><span>Before each signing job, pick the healthiest certificate in the vault. If the active one is revoked or expiring first, switch immediately.</span></div>
              <button class="switch ${s.autoRotate ? 'on' : ''}" data-toggle="autoRotate"></button>
            </div>
            <div class="switch-row">
              <div class="switch-text"><strong>Continuous health polling</strong><span>Re-check expiry and revocation while the app is open, and pull the signer’s certificate pool.</span></div>
              <button class="switch ${s.autoRefresh ? 'on' : ''}" data-toggle="autoRefresh"></button>
            </div>
            <div class="field"><label class="label">Poll interval</label>
              <select class="select" data-poll>
                ${[5, 15, 30, 60, 240].map((m) => `<option value="${m}" ${s.pollMinutes === m ? 'selected' : ''}>Every ${m} minutes</option>`).join('')}
              </select></div>
            <div class="divider"></div>
            <div class="grid g3" style="gap:10px">
              <div><div class="kpi-label">Healthy</div><div class="kpi-value" style="font-size:22px">${healthy}</div></div>
              <div><div class="kpi-label">Last check</div><div class="small strong mt-10">${s.lastCertCheck ? A.timeAgo(s.lastCertCheck) : 'never'}</div></div>
              <div><div class="kpi-label">Next</div><div class="small strong mt-10">${s.autoRefresh ? 'in ' + s.pollMinutes + 'm' : 'paused'}</div></div>
            </div>
            <div class="stat-line mt-10"><span>Revocation feed</span><b>${A.apiBase() ? (A._revocationFeed ? 'configured' : 'not configured') : 'no signer'}</b></div>
            <div class="hint">The signer pulls <span class="mono">REVOCATION_FEED_URL</span> (a JSON list of revoked SHA-256 fingerprints) every 10 minutes and before each job. Certificates matching it are dropped from rotation automatically. Apple publishes no simple per-certificate revocation API, so this is the integration point.</div>
            <button class="btn btn-primary mt-14" data-act="check">${A.icon('refresh', 14)} Run check now</button>
          </div>` })}
        ${card({ title: 'How rotation decides', body: `
          <div class="timeline">
            <div class="tl-item ok"><div class="tl-dot"></div><div class="tl-title">1 · Filter</div><div class="tl-sub">Drop revoked, blocked and expired certificates.</div></div>
            <div class="tl-item ok"><div class="tl-dot"></div><div class="tl-title">2 · Rank</div><div class="tl-sub">Newest expiry first, then most recently added. More runway wins.</div></div>
            <div class="tl-item ok"><div class="tl-dot"></div><div class="tl-title">3 · Switch</div><div class="tl-sub">If the incumbent is unhealthy, or another cert has 24h more runway, switch and log it.</div></div>
            <div class="tl-item"><div class="tl-dot"></div><div class="tl-title">4 · Remember</div><div class="tl-sub">The override is stored, so the same identity is used until something better appears.</div></div>
          </div>` })}
      </div>
      ${card({ title: 'Certificate activity', sub: 'Rotation and revocation events', body: logs.length
        ? `<div class="timeline">${logs.map((l) => `<div class="tl-item ${l.kind === 'ok' ? 'ok' : l.kind === 'bad' ? 'bad' : ''}">
            <div class="tl-dot"></div><div class="tl-title">${A.esc(l.text)}</div><div class="tl-sub">${A.timeAgo(l.t)}</div></div>`).join('')}</div>`
        : '<div class="hint">No certificate events yet. Health checks are logged here.</div>' })}
    </div>`;
  }

  /* ───────────────────────── DNS tab ───────────────────────── */
  const ENDPOINTS = [
    ['Apple Developer', 'https://developer.apple.com/'],
    ['OCSP responder', 'https://ocsp.apple.com/'],
    ['Push (APNs)', 'https://courier.push.apple.com/'],
    ['Asset CDN', 'https://appldnld.apple.com/']
  ];

  function dnsTab() {
    const rows = A._dnsResults || null;
    return `<div class="grid g-2-1">
      <div class="stack">
        ${card({ title: 'Apple connectivity', sub: 'Installs fail silently when these are blocked', actions: `<button class="btn btn-sm" data-act="dns">${A.icon('wifi', 14)} Test</button>`, body: `
          <div class="stack" style="gap:8px">
            ${ENDPOINTS.map(([name, url]) => {
              const r = rows && rows[url];
              return `<div class="stat-line"><span>${name}<br><span class="tiny mono muted">${url}</span></span>
                <span>${r == null ? badge('muted', 'Untested') : r.ok ? badge('ok', r.ms + ' ms') : badge('bad', 'Blocked')}</span></div>`;
            }).join('')}
          </div>
          <div class="notice notice-warn mt-14">${A.icon('alert', 15)}<div>If <b>ocsp.apple.com</b> or the push host is blocked by a Pi-hole, AdGuard or a VPN DNS, iOS cannot validate the signature and the app installs but refuses to launch. Allow-list them before blaming the certificate.</div></div>` })}
        ${card({ title: 'DNS for over-the-air installs', sub: 'Point a domain at your Vercel deployment', body: `
          <p class="hint" style="margin-bottom:12px">iOS fetches <span class="mono">manifest.plist</span> over HTTPS and requires a valid TLS certificate. Use a real domain — a bare IP or self-signed cert will be rejected.</p>
          <table class="matrix">
            <thead><tr><th>Type</th><th>Host</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td class="mono">CNAME</td><td class="mono">manifest</td><td class="mono">cname.vercel-dns.com</td></tr>
              <tr><td class="mono">A</td><td class="mono">@</td><td class="mono">76.76.21.21</td></tr>
              <tr><td class="mono">TXT</td><td class="mono">_aurora</td><td class="mono">site-id</td></tr>
            </tbody>
          </table>
          <div class="hint mt-14">The signer builds every manifest link from <span class="mono">PUBLIC_BASE_URL</span> (set it when you start or deploy the signer). Point that at your HTTPS origin so installs keep working after a redeploy.</div>` })}
      </div>
      <div class="stack">
        ${card({ title: 'Trust the developer', sub: 'One-time, on the device', body: `
          <div class="timeline">
            <div class="tl-item"><div class="tl-dot"></div><div class="tl-title">Install the signed IPA</div><div class="tl-sub">Open the manifest link in Safari.</div></div>
            <div class="tl-item"><div class="tl-dot"></div><div class="tl-title">Settings → General → VPN &amp; Device Management</div><div class="tl-sub">Find your team name under Enterprise App.</div></div>
            <div class="tl-item ok"><div class="tl-dot"></div><div class="tl-title">Trust “&lt;Team Name&gt;”</div><div class="tl-sub">Then launch the app. If it still fails, the cert is revoked.</div></div>
          </div>` })}
        ${card({ title: 'Developer Mode', sub: 'iOS 16 and later', body: `<p class="hint">For development-signed builds, enable <b>Settings → Privacy &amp; Security → Developer Mode</b> and reboot. Ad-hoc and enterprise builds do not need it.</p>` })}
      </div>
    </div>`;
  }

  /* ───────────────────────── admin tab ───────────────────────── */
  function adminTab() {
    if (!A.state.admin) {
      return `<div class="gate">
        <div class="mark">${A.icon('lock', 20)}</div>
        <h2>Admin console</h2>
        <p>Review uploaded certificates, block a compromised identity and force a rotation. Credentials live in Settings and are stored locally.</p>
        <form data-gate class="stack" style="gap:12px">
          <div class="field"><label class="label">Username</label><input class="input" name="u" autocomplete="username" value="${A.esc(A.settings().adminUser)}"></div>
          <div class="field"><label class="label">Password</label><input class="input" type="password" name="p" autocomplete="current-password"></div>
          <button class="btn btn-primary btn-block" type="submit">${A.icon('unlock', 15)} Unlock</button>
        </form>
        <div class="notice notice-warn mt-18">${A.icon('alert', 15)}<div>This gate is client-side only. For a public deployment, set <span class="mono">ADMIN_USER</span> / <span class="mono">ADMIN_PASS</span> on the server and change the defaults — anyone can read local storage.</div></div>
      </div>`;
    }
    const certs = A.state.certs;
    const pool = A._remoteCerts;
    return `<div class="grid g-2-1">
      <div class="stack">
        ${card({
          title: 'Signer pool',
          sub: pool ? `${pool.length} certificate${pool.length === 1 ? '' : 's'} on ${A.hostOf(A.apiBase())}` : (A.apiBase() ? 'Loading from the signer…' : 'No signer connected'),
          actions: `<button class="btn btn-sm btn-primary" data-act="pool-upload">${A.icon('upload', 14)} Upload to pool</button>`,
          body: pool && pool.length ? `<table class="matrix"><thead><tr><th>Certificate</th><th>Team</th><th>Expires</th><th>State</th><th></th></tr></thead><tbody>
            ${pool.map((c) => `<tr>
              <td><div class="small strong">${A.esc(c.label || 'Certificate')}</div><div class="tiny muted mono">${A.esc((c.fingerprint || '').slice(0, 16))}…</div></td>
              <td class="mono small">${A.esc(c.teamId || '—')}</td>
              <td class="small">${c.expiresAt ? A.fmtDate(c.expiresAt) : '—'}</td>
              <td>${c.revoked ? badge('bad', 'Revoked') : c.blocked ? badge('warn', 'Blocked') : badge('ok', 'Usable')}</td>
              <td class="right"><button class="btn btn-sm btn-ghost" data-pool-block="${A.esc(c.id)}" data-next="${c.blocked ? '0' : '1'}">${c.blocked ? 'Allow' : 'Block'}</button></td>
            </tr>`).join('')}
          </tbody></table>`
            : empty('key', A.apiBase() ? 'Pool is empty' : 'No signer connected', A.apiBase() ? 'Upload a certificate and every client that points at this signer can use it. Set CERT_PASS_&lt;id&gt; on the server so it can unlock the key.' : 'Set the signer URL in Settings to manage the shared pool.')
        })}
        ${card({ title: 'Local vault', sub: `${certs.length} uploaded · ${certs.filter((c) => c.source === 'upload').length} from users`, actions: `<button class="btn btn-sm" data-act="admin-add">${A.icon('plus', 14)} Local upload</button>`, body: certs.length ? `
          <table class="matrix"><thead><tr><th>Certificate</th><th>Team</th><th>Source</th><th>Status</th><th></th></tr></thead><tbody>
          ${certs.map((c) => `<tr>
            <td><div class="small strong">${A.esc(c.label)}</div><div class="tiny muted mono">${A.esc(c.appId || '—')}</div></td>
            <td class="mono small">${A.esc(c.teamId)}</td>
            <td>${c.source === 'admin' ? badge('acc', 'Admin') : badge('muted', 'User')}</td>
            <td>${c.status === 'blocked' ? badge('bad', 'Blocked') : A.certs.healthy(c) ? badge('ok', 'Healthy') : badge('warn', c.status)}</td>
            <td class="right"><button class="btn btn-sm btn-ghost" data-block="${c.id}">${c.status === 'blocked' ? 'Allow' : 'Block'}</button></td>
          </tr>`).join('')}
          </tbody></table>` : empty('users', 'No uploads yet', 'Certificate submissions from users will appear here for review.') })}
        ${card({ title: 'Admin actions', body: `<div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm" data-act="check">${A.icon('refresh', 14)} Re-check all</button>
          <button class="btn btn-sm btn-ghost" data-act="export">${A.icon('download', 14)} Export audit log</button>
          <button class="btn btn-sm btn-danger" data-act="logout">${A.icon('lock', 14)} Lock console</button>
        </div>` })}
      </div>
      <div class="stack">
        ${card({ title: 'Session', body: `<div class="stat-line"><span>Signed in as</span><b>${A.esc(A.settings().adminUser)}</b></div>
          <div class="stat-line"><span>Storage</span><b>Local + IndexedDB</b></div>
          <div class="stat-line"><span>Signer</span><b>${A.esc(A.hostOf(A.apiBase()) || 'not connected')}</b></div>
          <div class="hint mt-10">Change credentials in Settings → Security, and set <span class="mono">ADMIN_USER</span> / <span class="mono">ADMIN_PASS</span> on the signer. In production the signer disables admin unless ADMIN_PASS is set.</div>` })}
      </div>
    </div>`;
  }

  /* ───────────────────────── page ───────────────────────── */
  function draw(host) {
    host.innerHTML = `
      ${head({
        eyebrow: 'Identity',
        title: 'Certificates & trust.',
        sub: 'Your keys stay yours. Aurora signs with the newest healthy certificate, watches for revocation, and tells you plainly when Apple’s services are unreachable.',
        actions: `<button class="btn btn-ghost" data-act="check">${A.icon('refresh', 15)} Health check</button>
                  <button class="btn btn-primary" data-act="add">${A.icon('upload', 15)} Add certificate</button>`
      })}
      <div class="seg" style="margin-bottom:18px">
        ${TABS.map(([id, label]) => `<button class="${tab === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('')}
      </div>
      <div id="cert-tabbody">
        ${tab === 'vault' ? vaultTab() : tab === 'rotation' ? rotationTab() : tab === 'dns' ? dnsTab() : adminTab()}
      </div>`;

    const body = host.querySelector('#cert-tabbody');

    if (tab === 'admin' && A.state.admin && A.apiBase() && !A._poolLoaded) {
      A._poolLoaded = true;
      A.api.certs().then((r) => {
        A._remoteCerts = r.certs || [];
        A._revocationFeed = !!r.revocationFeed;
        draw(host);
      }).catch(() => { A._poolLoaded = false; });
    }

    host.onclick = async (e) => {
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) { tab = tabBtn.dataset.tab; draw(host); return; }
      const t = e.target.closest('[data-act]');
      if (t) {
        const act = t.dataset.act;
        if (act === 'add') A.certUploadSheet({});
        else if (act === 'admin-add') A.certUploadSheet({ admin: true });
        else if (act === 'pool-upload') A.poolUploadSheet();
        else if (act === 'check') A.runCertCheck(true);
        else if (act === 'dns') {
          t.disabled = true; t.innerHTML = A.icon('refresh', 14) + ' Testing…';
          await runDns();
          draw(host);
        } else if (act === 'copy-link') A.copy(location.origin + location.pathname + '#/certs');
        else if (act === 'logout') { A.state.admin = false; A.save(); draw(host); A.toast('Console locked', 'info'); }
        else if (act === 'export') {
          const blob = new Blob([JSON.stringify(A.state.log, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'aurora-audit-' + Date.now() + '.json'; a.click();
        }
        return;
      }
      const pb = e.target.closest('[data-pool-block]');
      if (pb) {
        pb.disabled = true;
        try {
          await A.api.fetch('/api/admin/certs/' + encodeURIComponent(pb.dataset.poolBlock) + '/block', {
            method: 'POST',
            headers: Object.assign({ 'content-type': 'application/json' }, A.api.adminAuth()),
            body: JSON.stringify({ blocked: pb.dataset.next === '1' })
          });
          A.toast('Pool certificate updated', 'ok');
          A._poolLoaded = false;
          await A.runCertCheck(false);
          draw(host);
        } catch (err) {
          A.toast(err.message, 'bad');
          pb.disabled = false;
        }
        return;
      }
      const use = e.target.closest('[data-use]');
      if (use) { A.settings().activeCertId = use.dataset.use; A.save(); draw(host); A.toast('Signing identity switched', 'ok'); return; }
      const chk = e.target.closest('[data-check]');
      if (chk) {
        const c = A.certs.byId(chk.dataset.check);
        if (!c) return;
        chk.disabled = true;
        await A.runCertCheck(false);
        const fresh = A.certs.byId(c.id) || c;
        const hit = (A._remoteCerts || []).find((r) => r.fingerprint && fresh.fingerprint && String(r.fingerprint).toLowerCase() === String(fresh.fingerprint).toLowerCase());
        const good = A.certs.healthy(fresh);
        A.toast(hit
          ? `${fresh.label}: ${fresh.revoked ? 'revoked by the feed' : fresh.blocked ? 'blocked on the signer' : 'healthy on the signer'}`
          : `${fresh.label}: ${good ? 'healthy' : 'needs attention'}${fresh.expiresAt ? ' · expires ' + A.fmtDate(fresh.expiresAt) : ''}${A.apiBase() ? ' · not in the signer pool' : ' · checked locally'}`, good ? 'ok' : 'warn');
        draw(host);
        return;
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        const c = A.certs.byId(del.dataset.del);
        if (!c) return;
        const ok = await A.confirm({ title: 'Remove certificate?', body: `“${A.esc(c.label)}” and its key material will be deleted from this browser. Signed apps are unaffected.`, ok: 'Remove', danger: true });
        if (ok) { A.certs.remove(c.id); draw(host); A.toast('Certificate removed', 'ok'); }
        return;
      }
      const block = e.target.closest('[data-block]');
      if (block) {
        const c = A.certs.byId(block.dataset.block);
        c.status = c.status === 'blocked' ? 'active' : 'blocked';
        A.save(); draw(host);
        A.logEvent(`${c.status === 'blocked' ? 'Blocked' : 'Unblocked'} ${c.label}`, c.status === 'blocked' ? 'bad' : 'ok');
        return;
      }
      const tog = e.target.closest('[data-toggle]');
      if (tog) {
        const k = tog.dataset.toggle;
        A.settings()[k] = !A.settings()[k];
        A.save(); draw(host);
        A.toast(k + ' ' + (A.settings()[k] ? 'enabled' : 'disabled'), 'ok');
        return;
      }
    };
    const poll = body.querySelector('[data-poll]');
    if (poll) poll.onchange = () => { A.settings().pollMinutes = Number(poll.value); A.save(); A.restartPolling(); A.toast('Poll interval updated', 'ok'); };

    const gate = body.querySelector('[data-gate]');
    if (gate) gate.onsubmit = (e) => {
      e.preventDefault();
      const u = gate.u.value.trim(), p = gate.p.value;
      if (u === A.settings().adminUser && p === A.settings().adminPass) {
        A.state.admin = true; A.save(); draw(host); A.toast('Admin console unlocked', 'ok');
        A.logEvent('Admin signed in', 'ok');
      } else {
        A.toast('Wrong username or password', 'bad');
        A.logEvent('Failed admin sign-in attempt', 'bad');
      }
    };
  }

  async function runDns() {
    const out = {};
    await Promise.all(ENDPOINTS.map(async ([, url]) => {
      const t0 = performance.now();
      try {
        const ctl = new AbortController();
        const to = setTimeout(() => ctl.abort(), 6000);
        await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctl.signal });
        clearTimeout(to);
        out[url] = { ok: true, ms: Math.round(performance.now() - t0) };
      } catch (e) {
        out[url] = { ok: false, ms: null };
      }
    }));
    A._dnsResults = out;
  }

  A.poolUploadSheet = function () {
    const body = A.h(`<div class="stack">
      <div class="notice notice-info">${A.icon('shield', 15)}<div>This uploads to your signer, so every client that uses the pool can sign with it. The request uses the admin credentials from Settings.</div></div>
      <div class="field"><label class="label">Label</label><input class="input" data-label placeholder="Team distribution 2026"></div>
      <div class="field"><label class="label">Certificate (.p12)</label><input class="input" type="file" accept=".p12,.pfx" data-p12></div>
      <div class="field"><label class="label">Provisioning profile</label><input class="input" type="file" accept=".mobileprovision,.provisionprofile" data-prov></div>
      <div class="hint">The signer never stores the .p12 password. After the upload it returns an id — set <span class="mono">CERT_PASS_&lt;id&gt;</span> in the signer environment so it can unlock the key.</div>
    </div>`);
    const foot = A.h(`<div class="row"><button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-save>${A.icon('upload', 14)} Upload to signer</button></div>`);
    const close = A.sheet({ title: 'Upload to signer pool', sub: A.hostOf(A.apiBase()) || 'No signer configured', body, footer: foot });
    foot.querySelector('[data-cancel]').onclick = close;
    foot.querySelector('[data-save]').onclick = async (ev) => {
      const btn = ev.currentTarget;
      const p12 = body.querySelector('[data-p12]').files[0];
      const prov = body.querySelector('[data-prov]').files[0];
      if (!p12 || !prov) { A.toast('Choose both the .p12 and the profile', 'warn'); return; }
      if (!A.apiBase()) { A.toast('Set the signer URL first', 'warn'); return; }
      btn.disabled = true;
      btn.innerHTML = A.icon('refresh', 14) + ' Uploading…';
      const fd = new FormData();
      fd.append('p12', p12);
      fd.append('provision', prov);
      fd.append('label', body.querySelector('[data-label]').value.trim() || p12.name.replace(/\.p12$/i, ''));
      try {
        const out = await A.api.fetch('/api/admin/certs', { method: 'POST', headers: A.api.adminAuth(), body: fd });
        const id = out && out.cert && out.cert.id;
        A.toast('Uploaded to the signer pool' + (id ? ' · set CERT_PASS_' + id : ''), 'ok', 9000);
        A.logEvent('Pool certificate uploaded' + (id ? ' (' + id + ')' : ''), 'ok');
        A._poolLoaded = false;
        close();
        await A.runCertCheck(false);
        A.refresh();
      } catch (err) {
        A.toast('Pool upload failed: ' + err.message, 'bad');
        btn.disabled = false;
        btn.innerHTML = A.icon('upload', 14) + ' Upload to signer';
      }
    };
  };

  A.register('certs', { title: 'Certificates', render: draw });
})();
