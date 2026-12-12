/* Aurora — first-run welcome and the file verifier.
   The welcome screen appears once in the Windows app. "Check this file" hashes
   the running EXE (through the agent bridge) and compares it with version.json. */
(function () {
  'use strict';
  const A = window.A;
  const { head, card } = A.ui;

  function browserOnly() {
    return !(window.auroraAgent && typeof window.auroraAgent.checkBuild === 'function');
  }

  /* ───────────────────────── welcome ───────────────────────── */
  function drawWelcome(host) {
    const agent = window.auroraAgent;
    host.innerHTML = `
      <div class="card pad" style="max-width:680px">
        <div class="kpi-ico" style="width:44px;height:44px;border-radius:14px;margin-bottom:16px">${A.icon('shield', 20)}</div>
        <h1 style="margin:0 0 6px;font-size:26px;line-height:1.2">Welcome to Aurora</h1>
        <p class="hint" style="margin:0 0 18px">This screen shows once. You can open it again from Settings.</p>

        <div class="stack" style="gap:12px">
          <div class="row" style="gap:10px;align-items:flex-start">
            <span class="badge badge-acc" style="min-width:22px;justify-content:center">1</span>
            <span class="small">Aurora signs and installs iOS apps, moves photos and videos, and restores Apple-signed iOS. Everything runs on this PC.</span>
          </div>
          <div class="row" style="gap:10px;align-items:flex-start">
            <span class="badge badge-acc" style="min-width:22px;justify-content:center">2</span>
            <span class="small">Windows may warn because this file is not signed. Press <b>More info</b>, then <b>Run anyway</b>. That is the normal path for this build.</span>
          </div>
          <div class="row" style="gap:10px;align-items:flex-start">
            <span class="badge badge-acc" style="min-width:22px;justify-content:center">3</span>
            <span class="small">You can check this file first. The check hashes the app you are running and compares it with the official build.</span>
          </div>
        </div>

        <div class="row mt-18" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary" id="wv-check">${A.icon('check', 15)} Check this file</button>
          <a class="btn" href="#/verify" id="wv-verify">${A.icon('code', 15)} Verify another file</a>
          <button class="btn btn-ghost" id="wv-start">Start Aurora</button>
        </div>

        <div id="wv-out" class="mt-14" aria-live="polite"></div>
        <p class="hint mt-14">Official sizes and hashes: <a href="https://aurora-suite.vercel.app/version.json" target="_blank" rel="noopener">version.json</a> · <a href="https://github.com/uzairahm014/aurora-suite/releases/tag/v2.1.0" target="_blank" rel="noopener">release notes</a></p>
      </div>`;

    const out = host.querySelector('#wv-out');
    const btn = host.querySelector('#wv-check');

    host.querySelector('#wv-start').addEventListener('click', function () {
      try { history.replaceState(null, '', location.pathname + '#/overview'); } catch (e) { /* file:// quirk */ }
      A.go('overview');
    });

    btn.addEventListener('click', async function () {
      if (!agent || typeof agent.checkBuild !== 'function') {
        out.innerHTML = `<div class="notice notice-info">${A.icon('info', 15)}<div>Open the Windows app to run this check. In a browser, use <a href="#/verify">Verify a file</a> and compare with the release notes.</div></div>`;
        return;
      }
      btn.disabled = true;
      btn.innerHTML = 'Checking…';
      out.innerHTML = '<p class="hint">Hashing the running file and reading version.json…</p>';
      let r = null;
      try { r = await agent.checkBuild(); } catch (e) { r = { ok: false, error: e && e.message ? e.message : String(e) }; }
      btn.disabled = false;
      btn.innerHTML = A.icon('check', 15) + ' Check this file';
      if (!r || !r.self) {
        out.innerHTML = `<div class="notice notice-warn">${A.icon('alert', 15)}<div>The check did not run: ${A.esc((r && r.error) || 'unknown error')}</div></div>`;
        return;
      }
      const official = r.official ? r.official.sha256 : '';
      const line = (label, value) => `<div class="stat-line"><span>${label}</span><b class="mono" style="word-break:break-all;font-size:11.5px">${A.esc(value || 'not listed')}</b></div>`;
      out.innerHTML = `
        ${r.ok
          ? `<div class="notice notice-ok">${A.icon('check', 15)}<div><b>This file matches the official build.</b>${r.version ? ' Aurora ' + A.esc(r.version) + '.' : ''}</div></div>`
          : `<div class="notice notice-warn">${A.icon('alert', 15)}<div><b>This file does not match. Do not use it.</b>${r.error ? ' ' + A.esc(r.error) : ''}</div></div>`}
        ${line('Your file', r.self.name)}
        ${line('Your SHA-256', r.self.sha256)}
        ${line('Official SHA-256', official)}
        <div class="hint mt-10">Compared with <span class="mono">version.json</span> on aurora-suite.vercel.app.</div>`;
    });

    document.documentElement.dataset.welcome = 'shown';
  }

  /* ───────────────────────── verify a file ───────────────────────── */
  async function sha256(file) {
    const buf = await file.arrayBuffer();
    if (!window.crypto || !crypto.subtle) throw new Error('This browser cannot hash files');
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function drawVerify(host) {
    host.innerHTML = `
      ${head({
        eyebrow: 'Verify',
        title: 'Verify a file',
        sub: 'Pick any file. Aurora shows its SHA-256 so you can compare it with the release notes.',
        actions: `<a class="btn btn-ghost" href="https://aurora-suite.vercel.app/version.json" target="_blank" rel="noopener">${A.icon('link', 15)} version.json</a>`
      })}
      <div class="card pad" style="max-width:680px">
        <label class="label" for="vf-input">The file to check</label>
        <input class="input" type="file" id="vf-input" style="padding:10px">
        <div class="hint mt-10">Nothing is uploaded. The hash is computed on this machine, and the file is read once.</div>
        <div id="vf-out" class="mt-16" aria-live="polite"><p class="hint">No file yet.</p></div>
      </div>`;

    const input = host.querySelector('#vf-input');
    const out = host.querySelector('#vf-out');

    input.addEventListener('change', async function () {
      const file = input.files && input.files[0];
      if (!file) { out.innerHTML = '<p class="hint">No file yet.</p>'; return; }
      out.innerHTML = `<p class="hint">Hashing ${A.esc(file.name)}…</p>`;
      let hash = '';
      try { hash = await sha256(file); } catch (e) {
        out.innerHTML = `<div class="notice notice-warn">${A.icon('alert', 15)}<div>${A.esc(e.message)}</div></div>`;
        return;
      }
      document.documentElement.dataset.verifyHash = hash;
      out.innerHTML = `
        <div class="stat-line"><span>File</span><b class="mono" style="word-break:break-all">${A.esc(file.name)}</b></div>
        <div class="stat-line"><span>Size</span><b>${A.fmtBytes(file.size)}</b></div>
        <div class="label mt-12">SHA-256</div>
        <div class="mono" id="vf-hash" style="word-break:break-all;font-size:12.5px;padding:12px;border:1px solid #232a3d;border-radius:10px;background:#0a0d15">${hash}</div>
        <div class="row mt-10" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm" id="vf-copy">${A.icon('code', 14)} Copy the hash</button>
          <a class="btn btn-sm btn-ghost" href="https://aurora-suite.vercel.app/version.json" target="_blank" rel="noopener">Compare with version.json</a>
        </div>`;
      out.querySelector('#vf-copy').addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(hash).then(() => A.toast('Hash copied', 'ok'), () => A.toast('Copy failed', 'bad'));
        } else {
          A.toast('Copy is not available here', 'bad');
        }
      });
    });
  }

  A.register('welcome', { title: 'Welcome', render: drawWelcome });
  A.register('verify', { title: 'Verify a file', render: drawVerify });
})();
