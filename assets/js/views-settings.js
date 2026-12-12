/* Aurora — Settings, downloads, documentation */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, copyBlock } = A.ui;

  /* ───────────────────────── settings ───────────────────────── */
  function drawSettings(host) {
    const s = A.settings();
    host.innerHTML = `
      ${head({
        eyebrow: 'Configuration',
        title: 'Settings',
        sub: 'One signer, your certificates, your data. Change anything here without touching code.',
        actions: `<button class="btn btn-ghost" data-act="export">${A.icon('download', 15)} Export</button>
                  <button class="btn btn-primary" data-act="save">${A.icon('check', 15)} Save changes</button>`
      })}
      <div class="grid g2">
        <div class="stack">
          ${card({ title: 'Signing server', sub: 'Where codesign actually runs', body: `
            <div class="field"><label class="label">Signer base URL</label>
              <input class="input mono" data-set="signerUrl" value="${A.esc(s.signerUrl)}" placeholder="https://signer.yourdomain.com">
              <div class="hint">The Vercel API can proxy signing and serve manifests; the signer queues the jobs. <b>zsign</b> needs a real process. Run the Docker signer or the Windows agent and point this at it. Vercel caps request bodies at ~4 MB, so point large IPAs at the signer directly.</div>
              ${A.siteApi ? `<div class="notice notice-info mt-10">${A.icon('info', 15)}<div><b>This deployment has the Aurora API.</b> ${A.siteHealth && A.siteHealth.capabilities && A.siteHealth.capabilities.proxy ? 'A signer proxy is configured.' : 'Set <span class="mono">SIGNER_URL</span> in Vercel to attach a signer, or paste the address of your Docker signer above.'}</div></div>` : ''}</div>
            <div class="field mt-14"><label class="label">Signer token <span class="muted">(optional)</span></label>
              <input class="input mono" data-set="signerToken" value="${A.esc(s.signerToken)}" placeholder="x-aurora-token value" autocomplete="off">
              <div class="hint">Sent as <span class="mono">x-aurora-token</span> on every request. Required when the signer sets <span class="mono">SIGNER_TOKEN</span>.</div></div>
            <div class="notice notice-info mt-14">${A.icon('info', 15)}<div>Manifest links are built by the signer from its own <span class="mono">PUBLIC_BASE_URL</span>. Set that when you deploy the signer — it must be a public HTTPS origin the phone can reach.</div></div>
            <div class="row mt-14" style="gap:8px;flex-wrap:wrap">
              <button class="btn btn-sm" data-act="test">${A.icon('wifi', 14)} Test connection</button>
              ${A.siteApi && !A.apiBase() ? `<button class="btn btn-sm btn-ghost" data-act="use-site" ${A.siteHealth && A.siteHealth.capabilities && A.siteHealth.capabilities.proxy ? '' : 'disabled title="Add SIGNER_URL in Vercel first"'}>${A.icon('link', 14)} Use this site's API</button>` : ''}
              <button class="btn btn-sm btn-ghost" data-act="downloads">${A.icon('box', 14)} Get the signer</button>
            </div>
            <div class="stat-line mt-14"><span>Status</span><b>${A._signerHealth ? 'online · ' + A._signerHealth.version : A.apiBase() ? 'not tested' : A.siteApi ? 'Aurora API · no signer' : 'not configured'}</b></div>
            ${A._signerHealth ? `<div class="stat-line"><span>zsign</span><b>${A._signerHealth.zsign ? 'available' : 'missing'}</b></div>` : ''}
          ` })}
          ${card({ title: 'Signing defaults', body: `
            <div class="grid g2" style="gap:12px">
              <div class="field"><label class="label">Display name override</label>
                <input class="input" data-set="displayName" value="${A.esc(s.displayName)}" placeholder="Keep bundle name"></div>
              <div class="field"><label class="label">Parallel signers</label>
                <select class="select" data-num="concurrency">${[1, 2, 3, 4].map((n) => `<option ${s.concurrency === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
              <div class="field"><label class="label">Install method</label>
                <select class="select" data-set="installMode">
                  <option value="ota" ${s.installMode === 'ota' ? 'selected' : ''}>Over the air (itms-services)</option>
                  <option value="usb" ${s.installMode === 'usb' ? 'selected' : ''}>USB agent</option>
                </select></div>
            </div>
            <div class="switch-row mt-10">
              <div class="switch-text"><strong>Use the signer certificate pool</strong><span>Sign with the newest usable certificate on the server instead of a local vault cert. The signer needs <span class="mono">CERT_PASS_&lt;id&gt;</span> for that certificate.</span></div>
              <button class="switch ${s.usePool ? 'on' : ''}" data-act="toggle-pool"></button>
            </div>` })}
          ${card({ title: 'Data', body: `
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <button class="btn btn-sm" data-act="export">${A.icon('download', 14)} Export state</button>
              <button class="btn btn-sm btn-ghost" data-act="import">${A.icon('upload', 14)} Import</button>
              <button class="btn btn-sm btn-danger" data-act="reset">${A.icon('trash', 14)} Reset everything</button>
            </div>
            <div class="hint mt-10">Export contains certificate metadata, never private keys. Keys live in IndexedDB.</div>` })}
        </div>
        <div class="stack">
          ${card({ title: 'Security', sub: 'Admin console credentials', body: `
            <div class="notice notice-warn">${A.icon('alert', 15)}<div>The default credentials (<b>admin1234 / 1234</b>) are fine for a local tool. Before deploying publicly, change them here <b>and</b> set the same values as <span class="mono">ADMIN_USER</span> / <span class="mono">ADMIN_PASS</span> on the server.</div></div>
            <div class="grid g2 mt-14" style="gap:12px">
              <div class="field"><label class="label">Username</label><input class="input" data-set="adminUser" value="${A.esc(s.adminUser)}"></div>
              <div class="field"><label class="label">Password</label><input class="input" type="password" data-set="adminPass" value="${A.esc(s.adminPass)}"></div>
            </div>
            <div class="switch-row mt-10">
              <div class="switch-text"><strong>Auto-rotate signing identity</strong><span>Pick the freshest non-revoked certificate before every job.</span></div>
              <button class="switch ${s.autoRotate ? 'on' : ''}" data-act="toggle-rotate"></button>
            </div>` })}
          ${card({ title: 'About', body: `
            <div class="stat-line"><span>Version</span><b>${A.version}</b></div>
            <div class="stat-line"><span>Build</span><b>${A.build}</b></div>
            <div class="stat-line"><span>Storage</span><b>local + IndexedDB</b></div>
            <div class="stat-line"><span>Agent</span><b>${A.agent() ? 'connected' : 'not installed'}</b></div>
            <div class="row mt-14" style="gap:8px;flex-wrap:wrap">
              <button class="btn btn-sm" data-act="downloads">${A.icon('box', 14)} Downloads</button>
              <button class="btn btn-sm btn-ghost" data-act="docs">${A.icon('code', 14)} Documentation</button>
            </div>` })}
        </div>
      </div>`;

    const collect = () => {
      host.querySelectorAll('[data-set]').forEach((el) => { A.settings()[el.dataset.set] = el.value.trim(); });
      host.querySelectorAll('[data-num]').forEach((el) => { A.settings()[el.dataset.num] = Number(el.value); });
      if (!A.settings().signerUrl) A._remoteCerts = null;
      A.save();
    };
    host.onclick = async (e) => {
      const t = e.target.closest('[data-act]');
      if (!t) return;
      const act = t.dataset.act;
      if (act === 'save') { collect(); A.toast('Settings saved', 'ok'); }
      else if (act === 'test') {
        collect();
        if (!A.apiBase()) { A.toast('Enter a signer URL first', 'warn'); return; }
        t.disabled = true;
        try {
          A._signerHealth = await A.api.health();
          const caps = A._signerHealth.capabilities;
          if (caps) A.toast(caps.signing ? 'API online — signer ready' : 'API online — no signer attached', caps.signing ? 'ok' : 'warn');
          else A.toast('Signer online' + (A._signerHealth.version ? ' · v' + A._signerHealth.version : ''), 'ok');
        } catch (err) { A._signerHealth = null; A.toast('Cannot reach signer: ' + err.message, 'bad'); }
        t.disabled = false;
        drawSettings(host);
      } else if (act === 'use-site') {
        collect();
        A.useSiteApi();
        A.toast('Signer proxy set to this site', 'ok');
        drawSettings(host);
      } else if (act === 'export') {
        const blob = new Blob([JSON.stringify(A.state, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'aurora-state.json'; a.click();
      } else if (act === 'import') {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = '.json';
        inp.onchange = async () => {
          try {
            const data = JSON.parse(await inp.files[0].text());
            A.state = Object.assign(A.defaults(), data);
            A.save(); A.refresh(); A.toast('State imported', 'ok');
          } catch (err) { A.toast('Invalid file', 'bad'); }
        };
        inp.click();
      } else if (act === 'reset') {
        const ok = await A.confirm({ title: 'Reset Aurora?', body: 'Certificates, jobs and settings on this browser will be cleared. Key material in IndexedDB is removed too.', ok: 'Reset', danger: true });
        if (ok) { await A.vault.clear().catch(() => {}); A.reset(); A.go('overview'); A.toast('Reset complete', 'ok'); }
      } else if (act === 'toggle-rotate') {
        A.settings().autoRotate = !A.settings().autoRotate; A.save(); drawSettings(host);
      } else if (act === 'toggle-pool') {
        A.settings().usePool = !A.settings().usePool; A.save(); drawSettings(host);
        A.toast(A.settings().usePool ? 'Server pool selected for signing' : 'Local vault selected for signing', 'ok');
      } else if (act === 'downloads') A.go('downloads');
      else if (act === 'docs') A.go('docs');
    };
  }

  /* ───────────────────────── downloads ───────────────────────── */
  const DOCKER_CMD = [
    'docker build -t aurora-signer ./aurora-signer',
    'docker run -d --name aurora-signer \\',
    '  -p 8787:8787 \\',
    '  -e PUBLIC_BASE_URL=https://signer.example.com \\',
    '  -e ADMIN_USER=admin1234 \\',
    '  -e ADMIN_PASS=change-me \\',
    '  -e REVOCATION_FEED_URL=https://example.com/revoked.json \\',
    '  -v aurora-data:/data \\',
    '  aurora-signer'
  ].join('\n');

  function drawDownloads(host) {
    const cards = [
      {
        icon: 'apple', title: 'Aurora for iPhone', file: 'aurora-ios.zip',
        sub: 'SwiftUI companion · builds an unsigned .ipa',
        body: 'A native client for the same signing API: queue a build, watch progress, and install with one iOS confirmation per app. The GitHub Actions workflow builds it on a macOS runner and exports an .ipa you can sign with your own certificate.',
        tags: ['SwiftUI', 'iOS 16.2+', '.ipa']
      },
      {
        icon: 'windows', title: 'Aurora for Windows', file: 'aurora-windows.zip',
        sub: 'Electron agent · portable .exe',
        body: 'Talks to the phone over USB. The built portable EXE bundles idevicerestore, ideviceinstaller and zsign with their DLLs, so you can sign with your own certificate and install without a server. Only the Apple USB driver is extra.',
        tags: ['Electron', 'Win 10+', '.exe']
      },
      {
        icon: 'box', title: 'Signer service', file: 'aurora-signer.zip',
        sub: 'Node + zsign · Docker ready',
        body: 'The only component that needs to run continuously. Drop it on any VPS, Raspberry Pi or NAS with Docker. Per-job certificates are deleted after use; pool certificates stay in its data volume so the pool can sign. Delete the volume to remove them.',
        tags: ['Docker', 'Node 20', 'zsign']
      },
      {
        icon: 'code', title: 'Backend API', file: 'aurora-backend.zip',
        sub: 'Vercel functions · signer · Studio API',
        body: 'The API handlers, shared helpers, Docker signer and Studio cloud API source. Use it to host the API yourself, or to read exactly how the proxy works.',
        tags: ['Vercel', 'Node 20', 'API']
      },
      {
        icon: 'jailbreak', title: 'Tweak source', file: 'aurora-tweak-source.zip',
        sub: 'Theos rootless · iOS 15–16 only',
        body: 'A labelled rootless tweak template with a preference bundle. It builds with Theos. No jailbreak exists for iOS 17–27, so Aurora does not claim this installs there.',
        tags: ['Theos', 'rootless', 'source']
      },
      {
        icon: 'code', title: 'Complete source', file: 'aurora-complete.zip',
        sub: 'Every file · docs and workflows',
        body: 'The whole repository: web app, API, signer, Studio API, iOS sources, tweak, desktop agent, workflows and docs. Use this when you want to change the code.',
        tags: ['all files', 'docs', 'workflows']
      }
    ];
    // Inside the desktop agent the archives are not shipped, so the links use the live site.
    const dlBase = location.protocol === 'file:' ? 'https://aurora-suite.vercel.app/' : '';
    const dlAttr = dlBase ? ' target="_blank" rel="noopener"' : ' download';
    const dlHref = (f) => dlBase + 'downloads/Aurora/' + f;
    host.innerHTML = `
      ${head({
        eyebrow: 'Downloads',
        title: 'Take Aurora with you.',
        sub: 'Six source bundles, the unsigned IPA and the Windows portable EXE. This build is 2.1.0; the macOS DMG is not rebuilt yet and stays on the v2.0.0 release.',
        actions: `<button class="btn btn-ghost" data-act="docs">${A.icon('code', 15)} Build guide</button>`
      })}
      <div class="notice ${A.settings().signerUrl ? 'notice-info' : 'notice-warn'} mt-14" style="margin-bottom:16px">${A.icon(A.settings().signerUrl ? 'info' : 'alert', 15)}<div>${A.settings().signerUrl
        ? '<b>Upload your certificate, then sign.</b> Add your own <b>.p12</b> and <b>.mobileprovision</b> in Certificates, or let the signer pool sign. Drop the <b>.ipa</b> in Signing studio and press Sign.'
        : '<b>Signing is off on this deployment.</b> Connect a signer first (<span class="mono">SIGNER_URL</span> or the Windows agent with zsign), then add <b>your own</b> certificate in Certificates. Until then <span class="mono">/api/sign</span> returns 503; Aurora never fakes a signature.'}</div></div>
      <div id="built-host"></div>
      <div class="grid g-3">
        ${cards.map((c) => `<section class="card pad hover">
          <div class="kpi-ico" style="width:40px;height:40px;border-radius:12px;margin-bottom:14px">${A.icon(c.icon, 19)}</div>
          <div class="card-title">${c.title}</div>
          <div class="card-sub">${c.sub}</div>
          <p class="hint mt-10" style="min-height:78px">${c.body}</p>
          <div class="tag-row" style="margin:12px 0 16px">${c.tags.map((t) => `<span class="badge badge-muted">${t}</span>`).join('')}</div>
          <a class="btn btn-primary btn-block" href="${dlBase}downloads/Aurora/${c.file}"${dlBase ? ' target="_blank" rel="noopener"' : ' download'}>${A.icon('download', 15)} Download source</a>
        </section>`).join('')}
      </div>

      <div class="grid g-2-1 mt-18">
        ${card({ title: 'Deploy to Vercel', sub: 'Live at aurora-suite.vercel.app', body: copyBlock(
          '# live site: https://aurora-suite.vercel.app\n' +
          '# from the downloads/Aurora folder\n' +
          'unzip aurora-vercel.zip -d aurora\n' +
          'cd aurora\n' +
          'npx vercel link --yes --project aurora-suite\n' +
          'npx vercel deploy --prod --yes\n\n' +
          '# optional: attach your signer\n' +
          'vercel env add SIGNER_URL production') +
          '<div class="hint mt-10">The live project already sets <span class="mono">ADMIN_USER</span> and <span class="mono">ADMIN_PASS</span>. The bundle holds the app, the API, the catalog and these downloads. Without <span class="mono">SIGNER_URL</span> the API answers <span class="mono">/api/health</span> and <span class="mono">/api/catalog</span>, but signing returns <span class="mono">503</span>. It never fakes a signature.</div><a class="btn btn-sm mt-10" href="https://aurora-suite.vercel.app" target="_blank" rel="noopener">Open the live site</a> <a class="btn btn-sm btn-ghost mt-10" href="' + dlHref('DEPLOY.md') + '"' + dlAttr + '>DEPLOY.md</a>' })}
        ${card({ title: 'Verify the files', sub: 'SHA-256', body: `<p class="hint">Every file is hashed after packaging and checked again by re-hashing. Built binaries are included when they are present.</p><a class="btn btn-sm btn-block mt-10" href="${dlBase}downloads/Aurora/SHA256SUMS.txt"${dlBase ? ' target="_blank" rel="noopener"' : ' download'}>${A.icon('download', 14)} SHA256SUMS.txt</a><a class="btn btn-sm btn-ghost btn-block mt-10" href="https://github.com/uzairahm014/aurora-suite/blob/main/downloads/Aurora/SHA256SUMS.txt" target="_blank" rel="noopener">${A.icon('code', 14)} View the checksums on GitHub</a><div class="hint mt-10">Run <span class="mono">sha256sum -c SHA256SUMS.txt</span> inside downloads/Aurora. This bundle copy covers the 9 files served here; the release copy also covers the DMG and aurora-vercel.zip.</div>` })}
      </div>

      <div class="grid g2 mt-18">
        ${card({ title: 'What is actually inside', sub: 'No signed app binary is shipped', body: `
          <p class="hint">An .ipa and an .exe must be compiled and, for iOS, signed with a certificate Apple trusts. Aurora ships the complete source plus three GitHub Actions workflows. They build an unsigned IPA, a portable EXE and a DMG on GitHub's runners.</p>
          <div class="stack mt-14" style="gap:8px">
            ${[
              ['1', 'Push the repo to GitHub'],
              ['2', 'Actions → “Build IPA” runs on macos-15 and uploads Aurora-unsigned.ipa'],
              ['3', 'Actions → “Build EXE” and “Build macOS DMG” upload Aurora-Portable-2.1.0.exe and Aurora-2.1.0-arm64.dmg'],
              ['4', 'Download the artefacts, then sign the unsigned IPA with your own cert in Aurora']
            ].map(([n, t]) => `<div class="row" style="gap:10px"><span class="badge badge-acc" style="min-width:20px;justify-content:center">${n}</span><span class="small">${t}</span></div>`).join('')}
          </div>` })}
        ${card({ title: 'Run the signer', sub: 'Build from the unzipped source', body: copyBlock(DOCKER_CMD) + '<div class="hint mt-10">Then set the signer URL in Settings to <span class="mono">http://YOUR-PC:8787</span>. For OTA installs, expose it through HTTPS (Vercel proxy or Cloudflare Tunnel). No prebuilt image is published.</div>' })}
      </div>`;

    const built = [
      { file: 'Aurora-unsigned.ipa', icon: 'apple', name: 'Aurora unsigned IPA', note: 'iOS 16.2+ · arm64 · sign it before install', badge: 'Unsigned' },
      { file: 'Aurora-Portable-2.1.0.exe', icon: 'windows', name: 'Aurora portable EXE', note: 'Windows 10+ · USB restore tools bundled · 2.1.0', badge: 'Portable' },
      { file: 'Aurora-2.1.0-arm64.dmg', icon: 'apple', name: 'Aurora macOS DMG', note: 'Apple silicon agent · add libimobiledevice with Homebrew', badge: 'arm64' }
    ];
    Promise.all([
      fetch(dlBase + 'downloads/Aurora/built.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { files: [] })).catch(() => ({ files: [] })),
      fetch(dlBase + 'version.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { files: [] })).catch(() => ({ files: [] }))
    ]).then(([manifest, vers]) => {
      const holder = host.querySelector('#built-host');
      if (!holder) return;
      const byName = new Map(built.map((b) => [b.file, b]));
      const served = (manifest.files || [])
        .filter((f) => f && byName.has(f.file))
        .map((f) => ({ ...byName.get(f.file), size: Number(f.size || 0), sha: f.sha256 || '' }));
      // The DMG is about 100 MB, too big for the deploy bundle. version.json carries
      // its size, hash and the release link, so the card stays true.
      const dmg = ((vers && vers.files) || []).find((f) => f && f.url && /-arm64\.dmg$/.test(f.file));
      const have = served.concat(dmg ? [{
        ...(byName.get(dmg.file) || { file: dmg.file, icon: 'apple', name: 'Aurora macOS DMG', note: 'Apple silicon agent', badge: 'arm64' }),
        size: Number(dmg.size || 0), sha: dmg.sha256 || '', url: dmg.url
      }] : []);
      if (!have.length) { holder.remove(); return; }
      holder.style.marginBottom = '18px';
      holder.innerHTML = card({
        title: 'Built and ready',
        sub: 'Present in this downloads folder · not signed by Apple',
        body: `<div class="stack" style="gap:9px">${have.map((b) => `<div class="row between" style="gap:12px;flex-wrap:wrap">
          <div class="row" style="gap:10px;min-width:0">
            <span class="kpi-ico">${A.icon(b.icon, 16)}</span>
            <div style="min-width:0"><div class="small strong">${b.name}</div><div class="tiny muted">${b.note}${b.size ? ' · ' + A.fmtBytes(b.size) : ''}</div>${b.sha ? `<div class="tiny muted mono" style="word-break:break-all">SHA-256 ${b.sha}</div>` : ''}</div>
          </div>
                      <div class="row" style="gap:7px"><span class="badge badge-warn">${b.badge}</span><a class="btn btn-sm" href="${b.url || dlBase + 'downloads/Aurora/' + b.file}"${dlBase || b.url ? ' target="_blank" rel="noopener"' : ' download'}>${A.icon('download', 13)} Download</a></div>
        </div>`).join('')}</div>
        <div class="hint mt-12">These files are built by GitHub Actions. This site serves the unsigned IPA and the Windows EXE. The macOS DMG opens from the <a href="https://github.com/uzairahm014/aurora-suite/releases/tag/v2.1.0" target="_blank" rel="noopener">v2.1.0 release</a>: it is too large for this bundle, so the size and SHA-256 above come from <a href="/version.json" target="_blank" rel="noopener">version.json</a>.</div>`
      });
    });
  }

  /* ───────────────────────── docs ───────────────────────── */
  function drawDocs(host) {
    host.innerHTML = `
      ${head({ eyebrow: 'Documentation', title: 'How Aurora works', sub: 'The honest architecture, end to end.' })}
      <div class="grid g-2-1">
        <div class="stack">
          ${card({ title: 'The pipeline', body: `
            <div class="timeline">
              ${[
                ['Read', 'Your browser parses the IPA with a built-in ZIP reader: Info.plist, bundle ID, version, icon. Nothing is uploaded during this step.'],
                ['Preflight', 'Aurora checks the certificate expiry, the provisioning profile, the App ID and the device list before a single byte moves.'],
                ['Sign', 'The IPA is uploaded to <b>your</b> signer. zsign applies the certificate, entitlements and any icon overrides, then repackages.'],
                ['Publish', 'The signer returns an HTTPS manifest.plist plus the signed IPA. Aurora stores the links, not the binary.'],
                ['Install', 'iOS opens itms-services, verifies the signature, and installs. Aurora chains prompts so a batch feels like one action.']
              ].map(([t, s], i) => `<div class="tl-item ${i === 4 ? 'ok' : ''}"><div class="tl-dot"></div>
                <div class="tl-title">${i + 1} · ${t}</div><div class="tl-sub">${s}</div></div>`).join('')}
            </div>` })}
          ${card({ title: 'Deploying to Vercel', body: copyBlock(
            '# one bundle deploys the app and the API\n' +
            'unzip aurora-vercel.zip -d aurora\n' +
            'cd aurora\n' +
            'npx vercel deploy --prod\n\n' +
            '# then add these in Vercel → Settings → Environment Variables\n' +
            '# SIGNER_URL   https://your-signer.example.com\n' +
            '# SIGNER_TOKEN the token your signer expects\n' +
            '# ADMIN_USER   your admin name\n' +
            '# ADMIN_PASS   a long password') +
            '<div class="hint mt-10">The app, Studio, catalog and downloads work with no variables. The signing proxy and admin routes need <span class="mono">SIGNER_URL</span>. Serverless functions cannot run zsign, so real codesigning stays on your Docker signer.</div>' })}
          ${card({ title: 'Certificate rotation', body: `<p class="hint">Every run, Aurora ranks the vault: unhealthy certs are dropped, then newest expiry wins, then newest upload. If the incumbent loses, the switch is logged and the next job uses the new identity. Polling re-runs this on an interval and merges the signer’s pool when one is connected.</p>` })}
        </div>
        <div class="stack">
          ${card({ title: 'Why not a jailbreak?', body: `<p class="hint">Because none exists for iOS 26/27, and inventing one would be a lie. Aurora’s jailbreak page is a status tracker: it reports what is publicly available per iOS range and refuses to run anything it cannot verify. Signing needs no jailbreak at all.</p>` })}
          ${card({ title: 'Why no scraped store?', body: `<p class="hint">Decrypting and redistributing App Store binaries is copyright infringement and breaks the terms of the sites that host them. Aurora ships a curated index of open-source software plus a feed loader, so you can point it at any catalogue you have the right to use.</p>` })}
          ${card({ title: 'Security model', body: `<div class="stack" style="gap:8px">
            <div class="stat-line"><span>Keys</span><b>IndexedDB, this browser</b></div>
            <div class="stat-line"><span>Passwords</span><b>memory only</b></div>
            <div class="stat-line"><span>Transport</span><b>your signer, HTTPS</b></div>
            <div class="stat-line"><span>Admin gate</span><b>local · replace in prod</b></div>
          </div><div class="hint mt-10">For a public deployment, terminate TLS at the signer, set real admin credentials and keep the API behind the same origin as the frontend.</div>` })}
        </div>
      </div>`;
  }

  A.register('settings', { title: 'Settings', render: drawSettings });
  A.register('downloads', { title: 'Downloads', render: drawDownloads });
  A.register('docs', { title: 'Documentation', render: drawDocs });
})();
