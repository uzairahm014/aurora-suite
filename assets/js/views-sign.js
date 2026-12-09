/* Aurora — Signing studio: batch queue, icon swap, install */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, empty } = A.ui;

  const STATUS = {
    queued: { k: 'muted', t: 'Queued' },
    reading: { k: 'info', t: 'Reading' },
    ready: { k: 'info', t: 'Ready' },
    signing: { k: 'acc', t: 'Signing' },
    uploading: { k: 'acc', t: 'Uploading' },
    signed: { k: 'ok', t: 'Signed' },
    installing: { k: 'acc', t: 'Installing' },
    installed: { k: 'ok', t: 'Installed' },
    failed: { k: 'bad', t: 'Failed' },
    'needs-cert': { k: 'warn', t: 'Needs certificate' },
    'needs-signer': { k: 'warn', t: 'Needs signer' }
  };

  A.signJobRow = function (j) {
    const s = STATUS[j.status] || STATUS.queued;
    const busy = ['reading', 'signing', 'uploading', 'installing'].includes(j.status);
    const done = ['signed', 'installed'].includes(j.status);
    const iconInner = j.iconUrl
      ? `<img src="${A.esc(j.iconUrl)}" alt="">`
      : A.esc(A.monogram(j.name || j.fileName || '?'));
    return `<div class="job ${done ? 'done' : ''}" data-job-id="${j.id}">
      <div class="job-ico">${iconInner}</div>
      <div class="job-main">
        <div class="job-name">${A.esc(j.displayName || j.name || j.fileName || 'Untitled IPA')}
          ${j.customIcon ? '<span class="badge badge-acc" style="font-size:9px;padding:0 5px">icon</span>' : ''}
          ${badge(s.k, s.t)}
        </div>
        <div class="job-meta">
          <span class="mono">${A.esc(j.bundleId || '—')}</span>
          <span>v${A.esc(j.version || '—')}</span>
          <span>${A.fmtBytes(j.size)}</span>
          ${j.stage ? `<span style="color:var(--txt-2)">${A.esc(j.stage)}</span>` : ''}
          ${j.note ? `<span style="color:var(--warn)">${A.esc(j.note)}</span>` : ''}
        </div>
        ${busy || (j.progress > 0 && j.progress < 100 && !done) ? `<div class="job-progress"><i style="width:${Math.max(2, j.progress || 0)}%"></i></div>` : ''}
      </div>
      <div class="job-actions">
        ${(j.status === 'ready' || j.status === 'needs-cert' || j.status === 'needs-signer' || j.status === 'failed') && j.file
          ? `<button class="btn btn-sm btn-primary" data-job-act="sign" data-id="${j.id}">${A.icon('play', 13)} Sign</button>` : ''}
        ${!j.file && !done
          ? `<button class="btn btn-sm" data-job-act="reattach" data-id="${j.id}" title="This job lost its file after a reload">${A.icon('upload', 13)} Re-add</button>` : ''}
        ${done && j.downloadUrl ? `<button class="btn btn-sm btn-ghost" data-job-act="download" data-id="${j.id}" title="Download signed IPA">${A.icon('box', 13)}</button>` : ''}
        ${done ? `<button class="btn btn-sm btn-ok" data-job-act="install" data-id="${j.id}">${A.icon('download', 13)} Install</button>` : ''}
        <button class="icon-btn" data-job-act="icon" data-id="${j.id}" title="Change icon">${A.icon('image', 16)}</button>
        <button class="icon-btn" data-job-act="edit" data-id="${j.id}" title="Edit metadata">${A.icon('edit', 16)}</button>
        <button class="icon-btn" data-job-act="remove" data-id="${j.id}" title="Remove">${A.icon('trash', 15)}</button>
      </div>
    </div>`;
  };

  A.updateJobRow = function (job) {
    const el = document.querySelector(`[data-job-id="${job.id}"]`);
    if (!el) return;
    const tmp = A.h(A.signJobRow(job));
    el.replaceWith(tmp);
  };

  /* ───────────────────────── queue engine ───────────────────────── */
  A.queue = {
    addFiles(files) {
      const list = Array.from(files || []).filter((f) => /\.ipa$/i.test(f.name) || /\.app$/i.test(f.name));
      if (!list.length) {
        A.toast('Only .ipa files can be queued', 'warn');
        return;
      }
      const created = list.map((file) => {
        const job = {
          id: A.uid('job'), fileName: file.name, name: file.name.replace(/\.ipa$/i, ''),
          bundleId: '', version: '', size: file.size, status: 'queued', progress: 0,
          stage: 'Waiting', note: '', createdAt: Date.now(), certId: null,
          iconUrl: null, customIcon: false, displayName: '', installUrl: null,
          file
        };
        A.state.jobs.unshift(job);
        return job;
      });
      A.save();
      A.toast(`${created.length} IPA${created.length > 1 ? 's' : ''} queued`, 'ok');
      if (A.current === 'sign') A.renderSecure(); else A.go('sign');
      created.forEach((job, i) => setTimeout(() => A.queue.inspect(job), i * 120));
    },

    async inspect(job) {
      if (!job.file) { job.note = 'Re-add the file after reload'; A.updateJobRow(job); return; }
      job.status = 'reading'; job.stage = 'Reading archive'; job.progress = 8;
      A.updateJobRow(job);
      try {
        const meta = await A.zip.inspectIpa(job.file, (step) => {
          job.stage = step; job.progress = Math.min(60, job.progress + 12); A.updateJobRow(job);
        });
        Object.assign(job, {
          name: meta.name, bundleId: meta.bundleId, version: meta.version,
          minOS: meta.minOS, iconUrl: meta.iconUrl, entryCount: meta.entryCount,
          status: 'ready', stage: 'Ready to sign', progress: 0, note: ''
        });
      } catch (e) {
        job.status = 'failed'; job.note = e.message; job.progress = 0; job.stage = 'Could not read';
        A.toast(job.fileName + ': ' + e.message, 'bad');
      }
      A.save();
      A.updateJobRow(job);
      A.bus.emit('job', job);
    },

    ensureCert(job) {
      if (A.settings().usePool && !A.apiBase()) {
        A.toast('The signer pool needs a signing server', 'warn');
        return null;
      }
      /* A linked signer with its own pool means the user uploads only an IPA. */
      const cert = A.certs.resolveForSigning();
      if (!cert) {
        job.status = 'needs-cert'; job.note = 'Add a signing certificate';
        A.updateJobRow(job);
        A.toast('Add a signing certificate first', 'warn');
        A.go('certs');
        return null;
      }
      return cert;
    },

    async secretFor(cert) {
      if (A._secrets && A._secrets[cert.id]) return A._secrets[cert.id];
      return new Promise((resolve) => {
        const body = A.h(`<div class="stack">
          <div class="notice notice-info">${A.icon('lock', 15)}<div>Enter the password for <b>${A.esc(cert.label)}</b>. It is used to unlock the .p12 for this signing run and is never written to disk.</div></div>
          <div class="field"><label class="label">P12 password</label>
            <input class="input" type="password" data-pw placeholder="••••••••" autocomplete="off"></div>
        </div>`);
        const foot = A.h(`<div class="row"><button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-ok>Unlock &amp; sign</button></div>`);
        const close = A.sheet({
          title: 'Unlock certificate', sub: 'Required to run codesign', body, footer: foot,
          onMount(b, done) {
            const inp = b.querySelector('[data-pw]');
            inp.focus();
            const go = () => {
              const v = inp.value;
              A._secrets = A._secrets || {};
              A._secrets[cert.id] = v;
              done(); resolve(v);
            };
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
            foot.querySelector('[data-ok]').onclick = go;
            foot.querySelector('[data-cancel]').onclick = () => { done(); resolve(null); };
          }
        });
      });
    },

    async sign(job) {
      if (!job) return;
      if (!job.file) { A.toast('File no longer in memory — re-add it', 'bad'); return; }
      const cert = A.queue.ensureCert(job);
      if (!cert) return;

      const agent = A.agent();
      const base = A.apiBase();
      if (!agent && !base) {
        job.status = 'needs-signer';
        job.note = 'Connect a signer to codesign';
        job.stage = 'Preflight complete';
        A.save(); A.updateJobRow(job);
        A.toast('No signer on this site — use the portable Windows EXE to sign locally', 'warn', 9000);
        return;
      }

      job.status = 'signing'; job.progress = 4; job.stage = 'Preparing payload'; job.note = '';
      A.updateJobRow(job);
      const displayName = job.displayName || A.settings().displayName || '';

      try {
        if (agent && agent.signIpa && cert.id !== '__pool__') {
          const rec = await A.vault.get(cert.id);
          if (!rec || !rec.p12) throw new Error('Certificate key material is not in the vault — re-upload the .p12');
          const password = await A.queue.secretFor(cert);
          if (password == null) throw new Error('Cancelled');
          job.stage = 'Handing to desktop agent'; job.progress = 20; A.updateJobRow(job);
          const res = await agent.signIpa({
            ipaData: await job.file.arrayBuffer(),
            fileName: job.fileName,
            p12: A.b64(rec.p12),
            provision: rec.prov ? A.b64(rec.prov) : null,
            password,
            displayName,
            bundleId: job.bundleIdOverride || '',
            iconBase64: job.iconBlob ? A.b64(await job.iconBlob.arrayBuffer()) : null
          });
          if (!res || res.ok === false) throw new Error((res && res.error) || 'Agent signing failed');
          job.status = 'signed'; job.progress = 100; job.stage = 'Signed';
          job.signedPath = res.path; job.installUrl = res.manifestUrl || null;
        } else {
          const fd = new FormData();
          fd.append('ipa', job.file, job.fileName);
          if (cert.id !== '__pool__') {
            const vaultRec = await A.vault.get(cert.id).catch(() => null);
            if (vaultRec && vaultRec.p12) fd.append('p12', new Blob([vaultRec.p12]), cert.p12Name || 'cert.p12');
            if (vaultRec && vaultRec.prov) fd.append('provision', new Blob([vaultRec.prov]), cert.provName || 'profile.mobileprovision');
            const password = await A.queue.secretFor(cert);
            if (password == null) throw new Error('Cancelled');
            fd.append('password', password);
          }
          fd.append('displayName', displayName);
          fd.append('bundleId', job.bundleIdOverride || '');
          if (A.premium.isPro()) fd.append('priority', '1');
          if (job.iconBlob) fd.append('icon', job.iconBlob, 'icon.png');


          job.stage = 'Uploading to signer'; job.progress = 12;
          A.updateJobRow(job);
          const out = await A.api.sign(fd, (pct) => {
            job.progress = 12 + Math.round(pct * 0.28);
            job.stage = 'Uploading to signer';
            A.updateJobRow(job);
          });
          if (out.jobId) await A.queue.poll(job, out.jobId);
          else {
            job.status = 'signed'; job.progress = 100; job.stage = 'Signed';
            job.installUrl = out.installUrl || null; job.downloadUrl = out.downloadUrl || null;
          }
        }
        if (job.status === 'signing') { job.status = 'signed'; job.progress = 100; job.stage = 'Signed'; }
        A.state.stats.signed = (A.state.stats.signed || 0) + 1;
        A.state.stats.lastRun = Date.now();
        A.logEvent(`Signed ${job.name} with ${cert.label}`, 'ok');
        A.save(); A.updateJobRow(job);
        A.toast(job.name + ' signed', 'ok');
      } catch (e) {
        job.status = 'failed'; job.note = e.message; job.stage = 'Signing failed';
        A.state.stats.failed = (A.state.stats.failed || 0) + 1;
        A.save(); A.updateJobRow(job);
        A.toast('Signing failed: ' + e.message, 'bad');
      }
    },

    async poll(job, serverId) {
      const stages = ['Verifying archive', 'Injecting icons', 'Applying entitlements', 'Signing Mach-O', 'Repackaging IPA', 'Publishing manifest'];
      let n = 0;
      const started = Date.now();
      while (Date.now() - started < 1000 * 60 * 10) {
        await new Promise((r) => setTimeout(r, 900));
        let s;
        try { s = await A.api.jobStatus(serverId); } catch (e) { continue; }
        n++;
        if (s.stage) job.stage = s.stage;
        else job.stage = stages[Math.min(stages.length - 1, Math.floor(n / 3))];
        if (typeof s.progress === 'number') job.progress = Math.max(40, Math.min(99, s.progress));
        A.updateJobRow(job);
        if (s.status === 'done' || s.status === 'signed') {
          job.status = 'signed'; job.progress = 100; job.stage = 'Signed';
          job.installUrl = s.installUrl || null; job.downloadUrl = s.downloadUrl || null;
          return;
        }
        if (s.status === 'failed') throw new Error(s.error || 'Signer reported failure');
      }
      throw new Error('Timed out waiting for signer');
    },

    async signAll() {
      const pending = A.state.jobs.filter((j) => j.file && ['ready', 'needs-cert', 'needs-signer', 'failed'].includes(j.status));
      if (!pending.length) { A.toast('Nothing ready to sign', 'warn'); return; }
      if (!A.certs.resolveForSigning()) { A.toast('Add a signing certificate first', 'warn'); A.go('certs'); return; }
      const cap = A.premium.isPro() ? 4 : 1;
      const conc = Math.max(1, Math.min(cap, A.settings().concurrency || 1));
      let idx = 0;
      const worker = async () => {
        while (idx < pending.length) {
          const j = pending[idx++];
          await A.queue.sign(j);
        }
      };
      await Promise.all(Array.from({ length: conc }, worker));
      const ok = pending.filter((j) => j.status === 'signed').length;
      A.toast(`${ok}/${pending.length} signed`, ok ? 'ok' : 'warn');
      A.renderSecure();
    },

    async installAll() {
      const ready = A.state.jobs.filter((j) => j.status === 'signed' && (j.installUrl || A.agent()));
      if (!ready.length) { A.toast('No signed builds to install', 'warn'); return; }
      if (A.settings().installMode === 'usb' || ready.every((j) => !j.installUrl)) {
        if (!A.agent()) {
          A.toast(A.settings().installMode === 'usb'
            ? 'USB installs need the desktop agent — switch to Over the air'
            : 'No install manifest and no agent — re-sign the build', 'warn');
          return;
        }
        for (const j of ready) await A.install.agentInstall(j);
        return;
      }
      A.installSheet(ready);
    }
  };

  /* ───────────────────────── install sheet ───────────────────────── */
  A.installSheet = function (jobs) {
    const isIOS = A.device.detect().isIOS;
    const rows = jobs.map((j, i) => `
      <div class="job" data-ijob="${j.id}">
        <div class="job-ico">${j.iconUrl ? `<img src="${j.iconUrl}" alt="">` : A.esc(A.monogram(j.name))}</div>
        <div class="job-main">
          <div class="job-name">${A.esc(j.displayName || j.name)}</div>
          <div class="job-meta"><span class="mono truncate" style="max-width:260px">${A.esc(j.installUrl || 'agent install')}</span></div>
        </div>
        <div class="job-actions">
          <button class="btn btn-sm ${i === 0 ? 'btn-primary' : 'btn-ghost'}" data-install="${j.id}">${i === 0 ? 'Install now' : 'Install'}</button>
          <button class="icon-btn" data-copy="${j.id}" title="Copy manifest URL">${A.icon('copy', 15)}</button>
        </div>
      </div>`).join('');
    const body = A.h(`<div class="stack">
      <div class="notice notice-info">${A.icon('info', 15)}<div>iOS shows one install confirmation at a time, so Aurora chains the prompts automatically. Tap <b>Install</b> on each sheet — you won't have to find the app again.</div></div>
      <div class="joblist">${rows}</div>
      ${isIOS ? '' : '<div class="hint">You are on a desktop — copy a manifest link and open it in Safari on the iPhone, or connect the Windows agent to push over USB.</div>'}
    </div>`);
    const foot = A.h(`<div class="row"><button class="btn btn-ghost" data-close>Close</button><button class="btn btn-primary" data-all>${A.icon('download', 14)} Install all (${jobs.length})</button></div>`);
    let timers = [];
    const clearTimers = () => timers.forEach(clearTimeout);
    const close = A.sheet({ title: 'Install queue', sub: 'Chained OTA installation', body, footer: foot, wide: true, onClose: clearTimers });
    const runOne = (j) => {
      if (!j.installUrl) { A.toast('No manifest for ' + j.name, 'warn'); return; }
      A.install.ota(j);
      j.status = 'installing';
      A.save();
    };
    body.onclick = (e) => {
      const b = e.target.closest('[data-install]');
      if (b) { runOne(jobs.find((j) => j.id === b.dataset.install)); return; }
      const c = e.target.closest('[data-copy]');
      if (c) { const j = jobs.find((x) => x.id === c.dataset.copy); A.copy(j.installUrl || ''); }
    };
    foot.querySelector('[data-close]').onclick = close;
    foot.querySelector('[data-all]').onclick = () => {
      clearTimers();
      jobs.forEach((j, i) => timers.push(setTimeout(() => runOne(j), i * 3200)));
      A.toast('Installing ' + jobs.length + ' apps in sequence', 'ok');
    };
  };

  /* ───────────────────────── sheets ───────────────────────── */
  A.iconSheet = function (job) {
    const body = A.h(`<div class="stack">
      <div class="row" style="gap:16px;align-items:center">
        <div class="job-ico" style="width:76px;height:76px;border-radius:18px" data-preview>
          ${job.iconUrl ? `<img src="${A.esc(job.iconUrl)}" alt="">` : A.esc(A.monogram(job.name))}
        </div>
        <div class="tiny muted">Drop a square PNG (1024×1024 recommended). Aurora centre-crops it and zsign replaces the primary icon PNGs referenced by Info.plist, clearing CFBundleIconName so the new icon takes effect.</div>
      </div>
      <div class="dropzone" data-iconzone>
        <div class="dz-icon">${A.icon('image', 22)}</div>
        <div class="dz-title">Drop an image</div>
        <div class="dz-hint">PNG, JPG or HEIC · square crops best</div>
      </div>
      <div class="switch-row">
        <div class="switch-text"><strong>Use bundle icon</strong><span>Keep the icon already inside the IPA.</span></div>
        <button class="switch ${job.customIcon ? '' : 'on'}" data-orig></button>
      </div>
    </div>`);
    const foot = A.h(`<div class="row"><button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-save>Save icon</button></div>`);
    let pending = null;
    const close = A.sheet({ title: 'Change app icon', sub: A.esc(job.name), body, footer: foot });
    const zone = body.querySelector('[data-iconzone]');
    const preview = body.querySelector('[data-preview]');
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    zone.onclick = () => input.click();
    input.onchange = () => input.files[0] && handle(input.files[0]);
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault(); zone.classList.remove('drag');
      if (e.dataTransfer.files[0]) handle(e.dataTransfer.files[0]);
    });
    async function handle(file) {
      try {
        const sq = await A.zip.squareIcon(file, 1024);
        pending = sq;
        preview.innerHTML = `<img src="${sq.url}" alt="">`;
        preview.style.width = preview.style.height = '76px';
        body.querySelector('[data-orig]').classList.remove('on');
      } catch (e) { A.toast(e.message, 'bad'); }
    }
    body.querySelector('[data-orig]').onclick = (e) => {
      e.currentTarget.classList.toggle('on');
      if (e.currentTarget.classList.contains('on')) {
        pending = null;
        preview.innerHTML = job.iconUrl ? `<img src="${A.esc(job.iconUrl)}" alt="">` : A.esc(A.monogram(job.name));
      }
    };
    foot.querySelector('[data-cancel]').onclick = close;
    foot.querySelector('[data-save]').onclick = () => {
      if (pending) {
        job.iconBlob = pending.blob;
        job.iconUrl = pending.url;
        job.customIcon = true;
        A.toast('Icon set — applied at signing', 'ok');
      } else {
        job.iconBlob = null; job.customIcon = false;
        A.toast('Using bundle icon', 'info');
      }
      A.save(); close(); A.updateJobRow(job);
    };
  };

  A.detailsSheet = function (job) {
    const body = A.h(`<div class="stack">
      <div class="field"><label class="label">Display name</label>
        <input class="input" data-name value="${A.esc(job.displayName || job.name || '')}" placeholder="${A.esc(job.name)}">
        <div class="hint">Shown under the icon on the home screen.</div></div>
      <div class="field"><label class="label">Bundle identifier</label>
        <input class="input mono" data-bid value="${A.esc(job.bundleIdOverride || job.bundleId || '')}" placeholder="com.example.app">
        <div class="hint">Only needed if the IPA conflicts with an installed app. Must match your provisioning profile.</div></div>
      <div class="stat-line"><span>Detected version</span><b>${A.esc(job.version || '—')}</b></div>
      <div class="stat-line"><span>Minimum iOS</span><b>${A.esc(job.minOS || '—')}</b></div>
      <div class="stat-line"><span>Size</span><b>${A.fmtBytes(job.size)}</b></div>
    </div>`);
    const foot = A.h(`<div class="row"><button class="btn btn-ghost" data-cancel>Cancel</button><button class="btn btn-primary" data-save>Apply</button></div>`);
    const close = A.sheet({ title: 'App details', sub: 'Metadata written at signing time', body, footer: foot });
    foot.querySelector('[data-cancel]').onclick = close;
    foot.querySelector('[data-save]').onclick = () => {
      job.displayName = body.querySelector('[data-name]').value.trim();
      job.bundleIdOverride = body.querySelector('[data-bid]').value.trim();
      A.save(); close(); A.updateJobRow(job);
    };
  };

  A.linkSheet = function () {
    const url = location.origin + location.pathname;
    const isLocal = /^(file:|http:\/\/localhost|http:\/\/127\.)/.test(location.href);
    const body = A.h(`<div class="stack">
      <div class="notice notice-warn">${A.icon('wifi', 15)}<div>${isLocal ? 'This page is running locally. A phone can only reach it over the same Wi-Fi once you serve it on your LAN, or deploy the frontend to Vercel.' : 'Open this link on the iPhone and add it to the home screen for a native-feeling app.'}</div></div>
      <div class="field"><label class="label">Aurora on your network</label>
        <div class="row"><input class="input mono" readonly value="${A.esc(url)}"><button class="btn btn-sm" data-copy>${A.icon('copy', 14)} Copy</button></div>
      </div>
      <ol style="margin:0;padding-left:18px;font-size:12.5px;line-height:2;color:var(--txt-2)">
        <li>Connect the iPhone to the same Wi-Fi as this computer.</li>
        <li>Open the link in Safari — not Chrome, installation needs Safari.</li>
        <li>Share → <b>Add to Home Screen</b> for the full-screen app.</li>
        <li>Sign an IPA, then press <b>Install</b> on the result.</li>
        <li>iOS asks to trust the developer in Settings → General → VPN &amp; Device Management.</li>
      </ol>
    </div>`);
    const close = A.sheet({ title: 'Install from your phone', sub: 'No PC needed after setup', body });
    body.querySelector('[data-copy]').onclick = () => A.copy(url);
  };

  /* ───────────────────────── page ───────────────────────── */
  function readinessCard() {
    const cert = A.certs.resolveForSigning();
    const signer = !!(A.apiBase() || A.agent());
    const pro = A.premium.isPro();
    const rows = [
      { ok: !!cert, title: 'Certificate', sub: cert ? cert.label : 'Upload your .p12 and .mobileprovision', act: 'certs', cta: 'Add cert' },
      { ok: signer, title: 'Signer', sub: signer ? (A.agent() ? 'Desktop agent connected' : 'Signer URL configured') : 'Run the signer or connect the Windows agent', act: 'settings', cta: 'Connect' }
    ];
    return card({
      title: 'Signing readiness',
      sub: cert && signer ? 'Ready — drop an IPA and press Sign' : 'Two steps before a real signature',
      actions: cert && signer ? badge('ok', 'Ready') : '',
      body: `<div class="stack" style="gap:8px">
        ${rows.map((r) => `<div class="row" style="gap:10px;padding:9px 11px;border:1px solid var(--line);border-radius:11px;background:rgba(255,255,255,.02)">
          <span class="pv-check" style="background:${r.ok ? 'rgba(61,220,151,.15)' : 'rgba(255,255,255,.04)'};border-color:${r.ok ? 'rgba(61,220,151,.4)' : 'var(--line-2)'};color:${r.ok ? '#8df0c3' : 'var(--txt-3)'}">${A.icon(r.ok ? 'check' : 'chevron', 11)}</span>
          <div style="flex:1;min-width:0"><div class="small strong">${r.title}</div><div class="tiny muted truncate">${A.esc(r.sub)}</div></div>
          ${r.ok ? '' : `<button class="btn btn-sm btn-ghost" data-act="${r.act}">${r.cta}</button>`}
        </div>`).join('')}
      </div>
      <div class="hint mt-10">A .p12 is a certificate file, not your Apple account. <b>Aurora never asks for your Apple ID email, password or 2FA code.</b> If a site asks for those, it is phishing.</div>
      ${pro ? '' : `<button class="btn btn-sm btn-ghost btn-block mt-10" data-act="premium">${A.icon('star', 13)} Premium adds a faster signing lane</button>`}`
    });
  }

  function optionsCard() {
    const s = A.settings();
    const active = A.certs.resolveForSigning();
    const poolOpt = A.apiBase()
      ? `<option value="__pool__" ${s.usePool ? 'selected' : ''}>Signer pool — server picks the freshest${A._remoteCerts && A._remoteCerts.length ? ' (' + A._remoteCerts.filter((c) => c.usable !== false).length + ' usable)' : ''}</option>`
      : '';
    const certOpts = A.state.certs.length
      ? A.certs.sorted().map((c) => `<option value="${c.id}" ${!s.usePool && active && c.id === active.id ? 'selected' : ''}>${A.esc(c.label)}${c.expiresAt ? ' · ' + A.fmtDate(c.expiresAt) : ''}${A.certs.healthy(c) ? '' : ' (unusable)'}</option>`).join('')
      : '<option value="">No certificates</option>';
    return card({
      title: 'Signing options',
      sub: 'Applied to every job in the queue',
      body: `
        <div class="stack" style="gap:14px">
          <div class="field"><label class="label">Signing identity</label>
            <select class="select" data-opt="activeCertId">
              <option value="" ${!s.usePool && !s.activeCertId ? 'selected' : ''}>Auto — freshest healthy cert</option>
              ${certOpts}
              ${poolOpt}
            </select>
            <div class="hint">${active ? `Using <b>${A.esc(active.label)}</b> · expires ${A.fmtDate(active.expiresAt)}` : (A.apiBase() ? 'The signer pool will sign; press Sign on a job.' : 'Add a certificate to enable signing.')}</div>
          </div>
          <div class="field"><label class="label">Display name override</label>
            <input class="input" data-opt="displayName" value="${A.esc(s.displayName || '')}" placeholder="Leave blank to keep bundle name"></div>
          <div class="field"><label class="label">Install method</label>
            <div class="seg" data-seg="installMode">
              <button data-val="ota" class="${s.installMode === 'ota' ? 'active' : ''}">Over the air</button>
              <button data-val="usb" class="${s.installMode === 'usb' ? 'active' : ''}">USB agent</button>
            </div>
            <div class="hint">${s.installMode === 'ota' ? 'Uses an itms-services manifest — works from the phone itself.' : 'Pushes to a cabled device through the Windows agent.'}</div>
          </div>
          <div class="field"><label class="label">Parallel signers · ${A.premium.isPro() ? Math.min(4, s.concurrency || 1) : 1}${A.premium.isPro() ? '' : ' (free plan)'}</label>
            <input type="range" min="1" max="${A.premium.isPro() ? 4 : 1}" step="1" value="${A.premium.isPro() ? Math.min(4, s.concurrency || 1) : 1}" data-range="concurrency" ${A.premium.isPro() ? '' : 'disabled'} style="width:100%;accent-color:#7c5cff">
            <div class="hint">${A.premium.isPro() ? (A.premium.isLive() ? 'Premium runs up to four jobs at once and asks the signer for the priority queue.' : 'Launch mode runs up to four jobs at once and asks the signer for the priority queue.') : 'The free plan runs one signing job at a time.'} ${A.premium.isLive() ? `<button class="linklike" data-act="premium">${A.premium.isPro() ? 'Manage plan' : 'Premium is £3/month'}</button>` : ''}</div></div>
        </div>`
    });
  }

  function certCard() {
    const c = A.certs.resolveForSigning();
    return card({
      title: 'Certificate',
      sub: c ? (c.pooled ? 'From the signer pool' : 'Loaded from the vault') : 'Nothing loaded',
      actions: `<button class="btn btn-sm btn-ghost" data-act="certs">${A.icon('key', 14)} Vault</button>`,
      body: c ? `
        <div class="cert" style="padding:12px">
          <div class="cert-ico">${A.icon('shield', 18)}</div>
          <div class="cert-main">
            <div class="cert-name">${A.esc(c.label)}</div>
            <div class="cert-meta"><span>Team ${A.esc(c.teamId)}</span><span>${c.expiresAt ? 'expires ' + A.fmtDate(c.expiresAt) : 'no expiry'}</span></div>
          </div>
          ${badge(A.certs.healthy(c) ? 'ok' : 'bad', A.certs.healthy(c) ? 'Healthy' : 'Unusable')}
        </div>
        <div class="hint mt-10">${c.pooled ? 'The signer picks the freshest usable certificate on its side. Nothing is sent from this browser.' : c.hasFiles ? 'Key material is stored locally in IndexedDB.' : 'Metadata only — upload the .p12 again to sign.'}</div>`
        : empty('key', 'No certificate', 'Upload a .p12 and .mobileprovision to start signing.', `<button class="btn btn-sm btn-primary mt-10" data-act="certs">Add certificate</button>`)
    });
  }

  A.renderSecure = function () {
    const host = document.getElementById('view');
    draw(host);
  };

  function draw(host) {
    const jobs = A.state.jobs;
    const counts = {
      ready: jobs.filter((j) => j.status === 'ready').length,
      signed: jobs.filter((j) => ['signed', 'installed'].includes(j.status)).length,
      working: jobs.filter((j) => ['reading', 'signing', 'uploading'].includes(j.status)).length
    };
    host.innerHTML = `
      ${head({
        eyebrow: 'Signing studio',
        title: 'Batch sign. Swap icons. Install.',
        sub: 'Drop as many IPAs as you like. Aurora reads each bundle locally, applies your certificate, repackages, and chains the install prompts so you only tap once per app.',
        actions: `<button class="btn btn-ghost" data-act="clear">${A.icon('trash', 15)} Clear finished</button>
                  <button class="btn btn-primary" data-act="signall">${A.icon('bolt', 15)} Sign all &amp; install</button>`
      })}
      <div class="grid g-2-1">
        <div class="stack">
          ${card({
            body: `
              <div class="dropzone" id="dz">
                <div class="dz-icon">${A.icon('upload', 24)}</div>
                <div class="dz-title">Drop IPAs here, or click to choose</div>
                <div class="dz-hint">Batch mode · any number of files · parsed on-device</div>
                <div class="dz-tags"><span>.ipa</span><span>.app (zipped)</span><span>One tap install</span><span>Icon swap</span></div>
              </div>`
          })}
          ${card({
            title: 'Queue',
            sub: `${jobs.length} job${jobs.length === 1 ? '' : 's'} · ${counts.ready} ready · ${counts.signed} signed${counts.working ? ' · ' + counts.working + ' working' : ''}`,
            actions: jobs.length ? `<button class="btn btn-sm" data-act="signall">${A.icon('play', 13)} Sign all</button>` : '',
            body: jobs.length
              ? `<div class="joblist" id="joblist">${jobs.map(A.signJobRow).join('')}</div>`
              : empty('box', 'Queue is empty', 'Your IPAs never leave this device until you press Sign. Metadata and icons are read locally with a built-in ZIP parser.')
          })}
        </div>
        <div class="stack">
          ${readinessCard()}
          ${(!A.agent() && !A.apiBase()) ? `<div class="notice notice-warn">${A.icon('alert', 15)}<div><b>This deployment has no signer.</b> You can add your certificate here, but the live site cannot codesign until a signer is connected. The portable Windows EXE bundles <span class="mono">zsign</span> and <span class="mono">ideviceinstaller</span>, so it can sign and install with your own .p12 and .mobileprovision over USB. <button class="btn btn-sm mt-10" data-act="agent">${A.icon('windows', 14)} Get the Windows EXE</button></div></div>` : ''}
          ${optionsCard()}
          ${certCard()}
          ${card({
            title: 'How the install cycle works',
            body: `<div class="timeline">
              ${[
                ['Read bundle', 'Bundle ID, version and icon are extracted from the IPA locally.', ''],
                ['Codesign', 'Your certificate signs the Mach-O, frameworks and entitlements.', ''],
                ['Publish manifest', 'A .plist manifest is served over HTTPS with the IPA.', ''],
                ['Chain installs', 'iOS prompts once per app; Aurora queues the next automatically.', 'ok']
              ].map(([t, s, cls]) => `<div class="tl-item ${cls}"><div class="tl-dot"></div><div class="tl-title">${t}</div><div class="tl-sub">${s}</div></div>`).join('')}
            </div>
            <div class="notice notice-warn mt-14">${A.icon('alert', 15)}<div>Installs require a <b>valid, non-revoked</b> certificate and a profile that includes either the device UDID or your team's devices. Aurora checks expiry, the profile and your revocation feed before every run.</div></div>`
          })}
        </div>
      </div>`;

    const dz = host.querySelector('#dz');
    dz.onclick = A.pickIpa;
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault(); dz.classList.remove('drag');
      A.queue.addFiles(e.dataTransfer.files);
    });

    host.querySelectorAll('[data-seg]').forEach((seg) => {
      seg.onclick = (e) => {
        const b = e.target.closest('[data-val]');
        if (!b) return;
        A.settings()[seg.dataset.seg] = b.dataset.val;
        A.save();
        seg.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      };
    });
    host.querySelectorAll('[data-opt]').forEach((el) => {
      el.onchange = () => {
        const k = el.dataset.opt;
        if (k === 'activeCertId' && el.value === '__pool__') {
          A.settings().usePool = true;
        } else if (k === 'activeCertId') {
          A.settings().usePool = false;
          A.settings()[k] = el.value;
        } else {
          A.settings()[k] = el.value;
        }
        A.save();
        if (k === 'activeCertId') A.refresh();
      };
    });
    const range = host.querySelector('[data-range]');
    if (range) range.oninput = () => {
      A.settings().concurrency = Number(range.value);
      A.save();
      range.closest('.field').querySelector('.label').textContent = 'Parallel signers · ' + range.value;
    };

    host.onclick = (e) => {
      const jobBtn = e.target.closest('[data-job-act]');
      if (jobBtn) {
        const job = A.state.jobs.find((j) => j.id === jobBtn.dataset.id);
        if (!job) return;
        const act = jobBtn.dataset.jobAct;
        if (act === 'sign') A.queue.sign(job);
        else if (act === 'install') A.install.auto(job);
        else if (act === 'reattach') A.reattach(job);
        else if (act === 'icon') A.iconSheet(job);
        else if (act === 'edit') A.detailsSheet(job);
        else if (act === 'download' && job.downloadUrl) window.open(job.downloadUrl, '_blank', 'noopener');
        else if (act === 'remove') {
          A.state.jobs = A.state.jobs.filter((x) => x.id !== job.id);
          A.save(); A.renderSecure();
        }
        return;
      }
      const t = e.target.closest('[data-act]');
      if (!t) return;
      const act = t.dataset.act;
      if (act === 'signall') A.queue.signAll().then(() => A.queue.installAll());
      else if (act === 'clear') {
        A.state.jobs = A.state.jobs.filter((j) => !['signed', 'installed', 'failed'].includes(j.status));
        A.save(); A.renderSecure(); A.toast('Queue cleared', 'ok');
      } else if (act === 'certs') A.go('certs');
      else if (act === 'settings') A.go('settings');
      else if (act === 'agent' || act === 'ipa') A.go('downloads');
      else if (act === 'premium') A.go('premium');
    };
  }

  A.reattach = function (job) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.ipa';
    input.onchange = () => {
      const f = input.files && input.files[0];
      if (!f) return;
      job.file = f;
      job.fileName = f.name;
      job.size = f.size;
      job.status = 'queued';
      job.progress = 0;
      job.note = '';
      A.save();
      A.queue.inspect(job);
      A.toast('File re-attached to ' + job.name, 'ok');
    };
    input.click();
  };

  A.pickIpa = function () {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.ipa,.app';
    input.multiple = true;
    input.onchange = () => A.queue.addFiles(input.files);
    input.click();
  };

  A.register('sign', { title: 'Signing studio', render: draw });
})();
