/* Aurora — Flash iOS over USB through the desktop agent.
   One click for signed builds. Unsigned builds stay locked: no fake bypass. */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, empty } = A.ui;

  const F = {
    device: 'iPhone10,3',
    build: '',
    erase: false,
    running: false,
    result: null,
    log: []
  };
  const AGENT = { loaded: false, tools: null, devices: [], error: null, udid: '' };
  let offFlash = null;

  const key = (f) => (f ? f.v + '|' + f.b : '');
  const cmpVer = (a, b) => {
    const pa = String(a || '').split('.').map(Number), pb = String(b || '').split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d;
    }
    return 0;
  };

  function dev() { return A.ipswStore.device(F.device) || A.ipswStore.devices()[0] || { id: '', name: 'No device', firmwares: [] }; }
  function fw() {
    const d = dev();
    return (d.firmwares || []).find((f) => key(f) === F.build) || (d.firmwares || []).find((f) => f.g) || (d.firmwares || [])[0] || null;
  }
  function selectedAgentDevice() {
    return AGENT.devices.find((d) => d.udid === AGENT.udid) || AGENT.devices[0] || null;
  }

  function agentHtml() {
    if (!A.agent()) {
      return `<div class="notice notice-warn">${A.icon('alert', 15)}<div><b>The desktop agent is not connected.</b><br>
        A browser cannot talk to a USB cable. Install the Aurora desktop app on Windows or macOS, connect the phone, then reload this tab.<br>
        <button class="btn btn-sm mt-10" data-act="downloads">${A.icon('download', 13)} Open Downloads</button></div></div>`;
    }
    if (!AGENT.loaded) {
      return `<div class="hint">Checking USB tools and connected phones…</div>`;
    }
    if (AGENT.error) {
      return `<div class="notice notice-bad">${A.icon('alert', 15)}<div>${A.esc(AGENT.error)}</div></div>`;
    }
    const tool = AGENT.tools && AGENT.tools.idevicerestore;
    return `
      <div class="row between" style="gap:10px;flex-wrap:wrap">
        <div class="row" style="gap:8px">
          ${badge('ok', 'Agent connected')}
          ${tool ? badge('ok', 'idevicerestore') : badge('warn', 'idevicerestore missing')}
        </div>
        <button class="btn btn-sm btn-ghost" data-act="rescan">${A.icon('refresh', 13)} Rescan</button>
      </div>
      ${tool ? '' : `<div class="notice notice-warn mt-12">${A.icon('info', 15)}<div><b>Add idevicerestore to the agent.</b><br>
        Put <span class="mono">idevicerestore.exe</span> in <span class="mono">resources/bin</span> next to the app, or add it to PATH. The agent does not download tools by itself.</div></div>`}
      ${AGENT.devices.length ? `
        <div class="field mt-14"><label class="label">Connected phone</label>
          <select class="select" id="fl-udid">
            ${AGENT.devices.map((d) => `<option value="${A.esc(d.udid)}" ${d.udid === AGENT.udid ? 'selected' : ''}>${A.esc(d.name || 'iPhone')} · ${A.esc(d.model || '')} · iOS ${A.esc(d.iosVersion || '?')}${d.battery ? ' · ' + A.esc(d.battery) : ''}</option>`).join('')}
          </select>
        </div>` : `<div class="notice notice-info mt-12">${A.icon('device', 15)}<div>No phone found. Connect it with a data cable, unlock it, and press <b>Trust</b>. Then rescan.</div></div>`}`;
  }

  function paintAgent(host) {
    const box = host.querySelector('#agent-body');
    if (box) box.innerHTML = agentHtml();
    const sel = host.querySelector('#fl-udid');
    if (sel) sel.onchange = () => { AGENT.udid = sel.value; paintAction(host); };
    const rescan = host.querySelector('[data-act="rescan"]');
    if (rescan) rescan.onclick = () => { AGENT.loaded = false; AGENT.error = null; AGENT.devices = []; loadAgent(host); };
    const dl = host.querySelector('[data-act="downloads"]');
    if (dl) dl.onclick = () => A.go('downloads');
    paintAction(host);
  }

  async function loadAgent(host) {
    paintAgent(host);
    const a = A.agent();
    if (!a) return;
    if (AGENT.loaded && AGENT.tools && !AGENT.error) return;
    try {
      const [tools, list] = await Promise.all([
        a.flashTools ? a.flashTools() : Promise.resolve({ ok: false, error: 'This agent build is older. Use the current desktop app.' }),
        a.listDevices ? a.listDevices() : Promise.resolve({ ok: false, devices: [], error: 'This agent build cannot list devices.' })
      ]);
      AGENT.tools = tools && tools.ok ? tools : { idevicerestore: false, error: tools && tools.error };
      AGENT.devices = (list && list.devices) || [];
      AGENT.error = list && !list.ok ? (list.error || 'Could not list devices') : null;
      if (!AGENT.udid && AGENT.devices[0]) AGENT.udid = AGENT.devices[0].udid;
      const first = AGENT.devices.find((d) => A.ipswStore.device(d.model));
      if (first && !AGENT.loaded) {
        F.device = first.model;
        F.build = '';
      }
      AGENT.loaded = true;
    } catch (e) {
      AGENT.error = e.message;
      AGENT.loaded = true;
    }
    paintAgent(host);
    const deviceSel = host.querySelector('#fl-device');
    if (deviceSel && deviceSel.value !== F.device) {
      A.render();
      return;
    }
    const fwSel = host.querySelector('#fl-build');
    if (fwSel) fwSel.innerHTML = firmwareOptions();
  }

  function firmwareOptions() {
    const d = dev();
    return (d.firmwares || []).map((f) => `<option value="${A.esc(key(f))}" ${key(f) === F.build ? 'selected' : ''}>iOS ${A.esc(f.v)} · ${A.esc(f.b)} · ${f.g ? 'signed' : 'unsigned'}</option>`).join('');
  }

  function isDowngrade(target, current) {
    if (!current || !target) return false;
    return cmpVer(target.v, current) < 0;
  }

  function paintStatus(host) {
    const d = dev();
    const build = fw();
    const status = host.querySelector('#fl-status');
    if (!status) return;
    if (!build) {
      status.innerHTML = `<div class="notice notice-warn">${A.icon('alert', 15)}<div>No firmware for this phone.</div></div>`;
      return;
    }
    const current = selectedAgentDevice();
    const down = current && isDowngrade(build, current.iosVersion);
    status.innerHTML = `
      <div class="row" style="gap:8px;flex-wrap:wrap">
        ${build.g ? badge('ok', 'Apple signs this build') : badge('bad', 'Not signed by Apple')}
        ${badge('muted', A.fmtBytes(build.s))}
        ${badge('muted', build.d || 'no date')}
        ${down ? badge('warn', 'Downgrade') : ''}
      </div>
      <div class="hint mt-10">${A.esc(d.name)} · iOS ${A.esc(build.v)} (${A.esc(build.b)})</div>
      ${build.g
        ? `<div class="notice notice-ok mt-12">${A.icon('check', 15)}<div>This build can install now. The agent will check Apple’s signing again before it starts, then verify the SHA-256 of the file.</div></div>`
        : `<div class="notice notice-bad mt-12">${A.icon('lock', 15)}<div><b>Aurora will not install this build.</b> Apple stopped signing it. Downloading the IPSW is legal and useful for research, but iOS will reject the restore. There is no legitimate client-side bypass.</div></div>`}
      ${down ? `<div class="notice notice-warn mt-12">${A.icon('alert', 15)}<div><b>This is older than the phone’s current iOS.</b> A downgrade always erases the phone. Back up first; there is no data-preserving downgrade.</div></div>` : ''}`;
  }

  function paintAction(host) {
    const build = fw();
    const current = selectedAgentDevice();
    const down = current && isDowngrade(build, current.iosVersion);
    const backup = ['bk1', 'bk2', 'bk3'].every((id) => host.querySelector('#' + id) && host.querySelector('#' + id).checked);
    const ready = !!(A.agent() && AGENT.tools && AGENT.tools.idevicerestore && AGENT.devices.length && build && build.g && backup);
    const btn = host.querySelector('#fl-start');
    if (!btn) return;
    btn.disabled = !ready || F.running;
    btn.classList.toggle('btn-primary', ready && !F.running);
    btn.classList.toggle('btn-ghost', !ready);
    btn.innerHTML = F.running
      ? `${A.icon('refresh', 15)} Restoring…`
      : build && !build.g
        ? `${A.icon('lock', 15)} Locked — build is unsigned`
        : `${A.icon('bolt', 15)} Restore this iPhone`;
    const why = host.querySelector('#fl-why');
    if (why) {
      why.textContent = !A.agent() ? 'Connect the desktop agent.'
        : !AGENT.tools || !AGENT.tools.idevicerestore ? 'Add idevicerestore to the agent.'
        : !AGENT.devices.length ? 'Connect and trust an iPhone.'
        : !build || !build.g ? 'Pick a signed build.'
        : !backup ? 'Tick the three backup checks.'
        : down ? 'Ready — this downgrade will erase the phone.' : 'Ready — an update keeps data when Apple allows it.';
    }
    const eraseBox = host.querySelector('#fl-erase');
    if (eraseBox && down) eraseBox.checked = true;
  }

  function render(host) {
    if (!A.ipswStore.data) {
      host.innerHTML = head({ eyebrow: 'Flash', title: 'Flash iOS' }) + `<div class="center" style="padding:60px">${A.icon('refresh', 22)}<div class="hint mt-10">Loading firmware index…</div></div>`;
      A.ipswStore.load().then(() => A.render()).catch((e) => {
        host.innerHTML = head({ eyebrow: 'Flash', title: 'Flash iOS' }) + empty('alert', 'Firmware index did not load', A.esc(e.message), '<button class="btn mt-10" onclick="A.render()">Retry</button>');
      });
      return;
    }
    if (!A.ipswStore.device(F.device)) F.device = (A.ipswStore.devices()[0] || {}).id || '';
    const d = dev();
    if (!(d.firmwares || []).some((f) => key(f) === F.build)) {
      const pick = (d.firmwares || []).find((f) => f.g) || (d.firmwares || [])[0];
      F.build = pick ? key(pick) : '';
    }
    const build = fw();
    const current = selectedAgentDevice();
    const tool = AGENT.tools && AGENT.tools.idevicerestore;

    host.innerHTML = `
      ${head({
        eyebrow: 'Flash iOS',
        title: 'Put a signed iOS back on the phone.',
        sub: 'One click for builds Apple still signs. The agent downloads the IPSW, verifies it, and restores over USB. A downgrade or erase wipes the phone — back up first.',
        actions: `<a class="btn btn-ghost" href="downloads/Aurora/aurora-windows.zip" download>${A.icon('windows', 15)} Get the agent</a>`
      })}

      <div class="notice notice-warn" style="margin-bottom:16px">
        ${A.icon('alert', 16)}
        <div><b>Back up before you start.</b> Use iCloud or a computer backup. An update to a signed newer iOS can keep your data. A downgrade, a clean restore, or a failed restore can erase the phone. Aurora cannot recover data that iOS wipes.<br>
                <span class="tiny">USB restore needs the desktop agent. A browser alone cannot flash a phone. Aurora never asks for your Apple ID or password.</span></div></div>

      <div class="grid g-2-1">
        <div class="stack">
          ${card({
            title: 'Smart Flash iOS',
            sub: !A.premium.isLive() ? 'Free during launch · one guided pick for the connected iPhone' : A.premium.isPro() ? 'Premium · one guided pick for the connected iPhone' : 'Premium feature · £3/month',
            actions: A.premium.isPro()
              ? `<button class="btn btn-sm btn-primary" data-act="smart">${A.icon('bolt', 14)} Smart pick</button>`
              : `<button class="btn btn-sm" data-act="smart-upgrade">${A.icon('star', 13)} Unlock</button>`,
            body: `<p class="hint">Reads the model of the trusted iPhone, finds the newest iOS build Apple still signs for it, checks the published hash, and fills steps 1 and 3 for you. You still complete the backup checks. It does not save blobs, bypass activation, or fake a signature.</p>
              ${A.premium.isPro() ? `<div class=hint><b>${A.premium.isLive() ? 'Faster lane:' : 'Free during launch:'}</b> ${A.premium.isLive() ? 'Premium sign jobs' : 'every sign job'} goes to the front of the signer queue. iOS still controls the install download speed.</div>` : '<div class=hint>Free users can still pick the phone and build by hand below. Smart Flash only removes the guesswork.</div>'}`
          })}

          ${card({ title: '1 · Choose the phone and build', sub: 'The list is every IPSW Apple published for this model', body: `
            <div class="grid g2" style="gap:12px">
              <div class="field"><label class="label" for="fl-device">iPhone</label>
                <select class="select" id="fl-device">${A.ipswStore.devices().map((x) => `<option value="${A.esc(x.id)}" ${x.id === F.device ? 'selected' : ''}>${A.esc(x.name)} · ${A.esc(x.id)}</option>`).join('')}</select></div>
              <div class="field"><label class="label" for="fl-build">iOS build</label>
                <select class="select" id="fl-build">${firmwareOptions()}</select></div>
            </div>
            <div id="fl-status" class="mt-14"></div>
            <div class="row mt-14" style="gap:8px;flex-wrap:wrap">
              ${build ? `<a class="btn btn-sm" href="${A.esc(build.u)}" target="_blank" rel="noopener noreferrer">${A.icon('download', 13)} Download IPSW (${A.fmtBytes(build.s)})</a>` : ''}
              ${build && build.h ? `<button class="btn btn-sm btn-ghost" data-copy="${A.esc(build.h)}">${A.icon('copy', 13)} Copy SHA-256</button>` : ''}
              <button class="btn btn-sm btn-ghost" data-act="open-ipsw">${A.icon('search', 13)} Browse all builds</button>
            </div>` })}

          ${card({ title: '2 · Back up and confirm', sub: 'All three checks are required', body: `
            <div class="backup-list">
              <label class="backup-item"><input type="checkbox" id="bk1"><span><b>I made a full backup.</b> iCloud backup finished, or Finder / Apple Devices made an encrypted local backup.</span></label>
              <label class="backup-item"><input type="checkbox" id="bk2"><span><b>The phone is connected and trusted.</b> A data cable, unlocked screen, and “Trust This Computer” accepted.</span></label>
              <label class="backup-item"><input type="checkbox" id="bk3"><span><b>I accept the risk.</b> A downgrade or erase deletes all data. Aurora does not promise data recovery.</span></label>
            </div>
            <label class="backup-item mt-10" style="border-color:rgba(251,113,133,.28)"><input type="checkbox" id="fl-erase" ${F.erase ? 'checked' : ''}><span><b>Erase the phone first.</b> Clean install. This always deletes everything. Leave it off for a data-preserving update.</span></label>` })}

          ${card({ title: '3 · Restore', sub: 'Runs on your computer, over USB', body: `
            <div id="agent-body">${agentHtml()}</div>
            <div class="row between mt-16" style="gap:10px;flex-wrap:wrap">
              <div class="tiny muted" id="fl-why">Checking the agent…</div>
              <button class="btn btn-ghost" id="fl-start" disabled>${A.icon('bolt', 15)} Restore this iPhone</button>
            </div>
            <div class="flash-progress" id="fl-progress" style="display:none">
              <div class="fp-top"><span id="fp-phase">Starting</span><span class="mono" id="fp-pct">0%</span></div>
              <div class="fp-bar"><i id="fp-fill"></i></div>
              <div class="fp-log mono" id="fl-log"></div>
            </div>
            <div id="fl-result" class="mt-12">${F.result ? `<div class="notice ${F.result.ok ? 'notice-ok' : 'notice-bad'}">${A.icon(F.result.ok ? 'check' : 'alert', 15)}<div>${A.esc(F.result.msg)}</div></div>` : ''}</div>` })}
        </div>

        <div class="stack">
          ${card({ title: 'The honest limits', sub: 'Read this before a downgrade', body: `
            <p class="hint"><b>Only Apple-signed builds install.</b> Apple controls a signing server (TSS). When Apple closes a version, the original IPSW will not restore, no matter what app you use.</p>
            <p class="hint mt-10"><b>“Signed old iOS” is not something an app can create.</b> If you saved SHSH2 blobs while Apple still signed a version, a separate tool such as FutureRestore may use them on some chips. Aurora does not generate, download or reuse blobs. It will not fake a signature.</p>
            <p class="hint mt-10"><b>Data:</b> iOS supports update installs only to newer signed builds. Downgrades erase. There is no supported way around that.</p>` })}

          ${card({ title: 'What the agent does', sub: 'No hidden magic', body: `
            <div class="timeline">
              ${[
                ['Check', 'Asks Apple’s firmware index whether the selected build is still signed. Fails closed if it cannot check.'],
                ['Download', 'Downloads the IPSW from Apple’s CDN to a temp folder.'],
                ['Verify', 'Hashes the file with SHA-256 and compares it with Apple’s published hash.'],
                ['Restore', 'Runs idevicerestore with your UDID. Without the erase flag it asks iOS for an update restore.'],
                ['Report', 'Shows the real output. No fake success screen.']
              ].map(([t, s], i) => `<div class="tl-item ${i === 4 ? 'ok' : ''}"><div class="tl-dot"></div><div class="tl-title">${i + 1} · ${t}</div><div class="tl-sub">${s}</div></div>`).join('')}
            </div>` })}

          ${card({ title: 'Tool check', sub: 'What this machine has', body: `
            <div class="stat-line"><span>Desktop agent</span><b>${A.agent() ? 'connected' : 'not connected'}</b></div>
            <div class="stat-line"><span>idevicerestore</span><b>${tool ? 'found' : 'missing'}</b></div>
            <div class="stat-line"><span>USB device</span><b>${current ? A.esc(current.name || 'iPhone') : 'none'}</b></div>
            <div class="stat-line"><span>Current iOS</span><b>${current ? A.esc(current.iosVersion || '?') : '—'}</b></div>
            <div class="hint mt-10">Missing tools? Put the binaries in <span class="mono">resources/bin</span> or PATH. See <span class="mono">desktop/resources/bin/README.md</span>.</div>` })}
        </div>
      </div>`;

    paintStatus(host);
    paintAction(host);

    const devSel = host.querySelector('#fl-device');
    devSel.onchange = () => { F.device = devSel.value; F.build = ''; A.render(); };
    const fwSel = host.querySelector('#fl-build');
    fwSel.onchange = () => { F.build = fwSel.value; paintStatus(host); paintAction(host); };
    host.querySelector('[data-act="open-ipsw"]').onclick = () => A.go('ipsw');
    const smart = host.querySelector('[data-act="smart"]');
    if (smart) smart.onclick = () => smartFlash();
    const smartUp = host.querySelector('[data-act="smart-upgrade"]');
    if (smartUp) smartUp.onclick = () => A.premium.openUpgrade('Smart Flash picks the newest Apple-signed iOS for the connected iPhone and fills the restore.');
    host.querySelectorAll('#bk1,#bk2,#bk3,#fl-erase').forEach((el) => {
      el.onchange = () => { F.erase = host.querySelector('#fl-erase').checked; paintAction(host); };
    });
    host.querySelector('[data-copy]')?.addEventListener('click', (e) => A.copy(e.currentTarget.dataset.copy));
    host.querySelector('#fl-start').onclick = () => start(host);

    loadAgent(host);

    if (offFlash) offFlash();
    if (A.agent() && A.agent().onFlash) {
      offFlash = A.agent().onFlash((p) => {
        const box = document.getElementById('fl-progress');
        if (!box) return;
        box.style.display = '';
        const pct = Math.max(0, Math.min(100, Math.round(p.percent || 0)));
        document.getElementById('fp-fill').style.width = pct + '%';
        document.getElementById('fp-pct').textContent = pct + '%';
        document.getElementById('fp-phase').textContent = p.phase || 'Working';
        if (p.message) {
          F.log.push(p.message);
          F.log = F.log.slice(-40);
          document.getElementById('fl-log').textContent = F.log.join('\n');
        }
      });
    }
  }

  async function smartFlash() {
    if (!A.premium.isPro()) {
      A.premium.openUpgrade('Smart Flash picks the newest Apple-signed iOS for the connected iPhone and fills the restore. It never bypasses Apple signing.');
      return;
    }
    if (!A.agent()) {
      A.toast('Connect the Aurora desktop agent so it can read the phone model over USB', 'warn', 7000);
      return;
    }
    if (!AGENT.loaded) {
      const host = document.getElementById('view');
      if (host) await loadAgent(host);
    }
    const current = selectedAgentDevice();
    if (!current || !current.model) {
      A.toast('No trusted iPhone found. Connect it, unlock it, press Trust, then rescan.', 'warn', 7000);
      return;
    }
    const store = A.ipswStore.device(current.model);
    if (!store) {
      A.toast('This model (' + current.model + ') is not in the firmware index yet.', 'warn', 7000);
      return;
    }
    const signed = (store.firmwares || []).filter((f) => f.g).sort((a, b) => cmpVer(b.v, a.v));
    const best = signed[0];
    if (!best) {
      A.toast('Apple signs no iOS build for this model right now. Nothing was changed.', 'bad', 7000);
      return;
    }
    F.device = current.model;
    F.build = key(best);
    F.erase = false;
    A.render();
    A.toast('Smart Flash picked iOS ' + best.v + ' (' + best.b + ') — Apple still signs it. Complete the three backup checks, then restore.', 'ok', 10000);
  }

  async function start(host) {
    const build = fw();
    const a = A.agent();
    const current = selectedAgentDevice();
    if (!build || !build.g) { A.toast('This build is not signed by Apple', 'bad'); return; }
    if (!a || !a.flashIpsw) { A.toast('Desktop agent required', 'warn'); return; }
    if (!AGENT.tools || !AGENT.tools.idevicerestore) { A.toast('Add idevicerestore to the agent first', 'warn'); return; }
    if (!current) { A.toast('Connect and trust an iPhone first', 'warn'); return; }
    if (!['bk1', 'bk2', 'bk3'].every((id) => host.querySelector('#' + id).checked)) {
      A.toast('Complete the backup checks first', 'warn'); return;
    }
    const down = isDowngrade(build, current.iosVersion);
    const erase = host.querySelector('#fl-erase').checked || down;
    const ok = await A.confirm({
      title: erase ? 'Erase and restore this iPhone?' : 'Restore this iPhone?',
      danger: erase,
      ok: 'Yes, ' + (erase ? 'erase and restore' : 'restore'),
      body: `<b>${A.esc(current.name || 'iPhone')}</b> → iOS ${A.esc(build.v)} (${A.esc(build.b)}).<br><br>` +
        (erase ? 'This <b>erases all data</b> on the phone. The backup is your only copy.' : 'This asks iOS for an update restore. Data is kept only if iOS supports it. A backup is still required.') +
        '<br><br>The download can take a long time. Keep the cable connected.'
    });
    if (!ok) return;

    F.running = true; F.result = null; F.log = [];
    paintAction(host);
    const box = host.querySelector('#fl-progress');
    box.style.display = '';
    host.querySelector('#fl-log').textContent = '';
    document.getElementById('fp-fill').style.width = '0%';
    document.getElementById('fp-phase').textContent = 'Checking Apple signing';
    try {
      const r = await a.flashIpsw({
        url: build.u,
        sha256: build.h,
        version: build.v,
        build: build.b,
        device: F.device,
        udid: current.udid,
        erase
      });
      F.result = r.ok
        ? { ok: true, msg: 'Restore finished. ' + (r.output ? r.output.slice(0, 500) : 'The phone restarts on its own. Keep it on the cable until it reaches the Home screen.') }
        : { ok: false, msg: r.error || 'Restore failed. Read the log above.' };
      if (r.ok) A.toast('Restore finished', 'ok');
    } catch (e) {
      F.result = { ok: false, msg: e.message };
      A.toast('Restore failed', 'bad');
    }
    F.running = false;
    await new Promise((r) => setTimeout(r, 300));
    A.render();
  }

  A.register('flash', { title: 'Flash iOS', render });
})();
