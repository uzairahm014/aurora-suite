/* Aurora — Jailbreak status. Honest by design: no fake exploits. */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, empty } = A.ui;

  const MATRIX = [
    { os: 'iOS 27 beta 3 → 27.x', devices: 'All', state: 'soon', note: 'No public jailbreak. Aurora tracks releases and will surface one only when it is independently verified.' },
    { os: 'iOS 26.0 → 26.x', devices: 'All', state: 'soon', note: 'No public jailbreak exists. Signing and OTA install still work normally.' },
    { os: 'iOS 18.4 → 18.7', devices: 'All', state: 'soon', note: 'No public jailbreak.' },
    { os: 'iOS 18.0 → 18.3', devices: 'A12+', state: 'research', note: 'Research tooling only, unstable, device-dependent. Not recommended on a daily phone.' },
    { os: 'iOS 17.0 → 17.7', devices: 'A12+', state: 'research', note: 'Partial research coverage. Expect reboots and broken updates.' },
    { os: 'iOS 16.0 → 16.7', devices: 'A11 and older', state: 'legacy', note: 'checkm8-based tools (palera1n) are hardware exploits — they cannot be patched by Apple but stop at the SEP boundary.' },
    { os: 'iOS 15.0 → 15.8', devices: 'A11 and older', state: 'legacy', note: 'Same hardware path.' },
    { os: 'Any version · signing', devices: 'All', state: 'ok', note: 'Aurora’s core job — sign and install — has never required a jailbreak.' }
  ];

  const kind = { ok: 'ok', soon: 'info', research: 'warn', legacy: 'acc' };
  const label = { ok: 'Available', soon: 'Coming soon', research: 'Research only', legacy: 'Legacy hardware' };

  function lookup(device, os) {
    const major = parseInt((os || '0').split('.')[0], 10) || 0;
    const old = /SE|6s|7|8|X\b/i.test(device);
    if (major >= 26) return { state: 'soon', text: 'No public jailbreak exists for iOS ' + os + '. There is nothing Aurora can install that would change that — and anything claiming otherwise is a scam or malware.' };
    if (major >= 18) return { state: 'research', text: 'No reliable jailbreak for iOS ' + os + '. Research tooling for 18.0–18.3 is experimental and device-dependent.' };
    if (major >= 16) {
      return old
        ? { state: 'legacy', text: 'checkm8 hardware exploit territory. On an A11-or-older device, palera1n-class tooling may work up to iOS 16. Do not attempt this without a full backup.' }
        : { state: 'soon', text: 'iOS ' + os + ' on this device class has no public path. Newer chips are not vulnerable to checkm8.' };
    }
    return { state: 'soon', text: 'iOS ' + os + ' is below the signing window for most tooling. Aurora will not attempt anything automatically.' };
  }

  function draw(host) {
    const d = A.device.detect();
    const result = A._jbResult || null;
    host.innerHTML = `
      ${head({
        eyebrow: 'Device security',
        title: 'Jailbreak status, told straight.',
        sub: 'Aurora will never fake a “device pwned” screen. Here is exactly what exists, what does not, and what Aurora will do the day that changes.',
        actions: `<button class="btn btn-ghost" data-act="docs">${A.icon('info', 15)} Read the policy</button>`
      })}

      <section class="card" style="margin-bottom:18px;border-color:rgba(245,181,68,.28);background:linear-gradient(150deg,rgba(245,181,68,.09),rgba(255,255,255,.012))">
        <div style="padding:20px 22px;display:flex;gap:14px;align-items:flex-start">
          <div class="kpi-ico" style="border-color:rgba(245,181,68,.3);color:#f6cf8d;background:rgba(245,181,68,.12)">${A.icon('alert', 18)}</div>
          <div>
            <div class="row" style="gap:9px;flex-wrap:wrap"><strong style="font-size:14px">No public jailbreak for iOS 26 or iOS 27 beta 3</strong>${badge('warn', 'Coming soon')}</div>
            <p class="hint mt-6" style="max-width:78ch">A jailbreak needs a kernel or boot-chain vulnerability plus a working bypass for Pointer Authentication, TrustCache and the Secure Enclave. None of that is public for these versions. Anything you install that claims to do it is malware or a scam — including “signed” profiles.</p>
          </div>
        </div>
      </section>

      <div class="grid g-2-1">
        <div class="stack">
          ${card({
            title: 'Compatibility matrix',
            sub: 'Reflects publicly documented state · updated with each release',
            body: `<table class="matrix">
              <thead><tr><th>iOS range</th><th>Devices</th><th>Status</th></tr></thead>
              <tbody>${MATRIX.map((r) => `<tr>
                <td class="ver">${A.esc(r.os)}<div class="tiny muted" style="max-width:46ch;margin-top:3px;font-weight:400">${A.esc(r.note)}</div></td>
                <td class="small muted">${A.esc(r.devices)}</td>
                <td>${badge(kind[r.state], label[r.state])}</td>
              </tr>`).join('')}</tbody>
            </table>`
          })}
          ${card({
            title: 'Check this device',
            sub: 'A read-only lookup — nothing is modified',
            body: `
              <div class="notice notice-info">${A.icon('shield', 15)}<div>Aurora does not attempt exploits from a browser. This panel matches your device and iOS version against the public matrix and tells you the truth, even when the answer is “not possible”.</div></div>
              <div class="grid g2 mt-14" style="gap:12px">
                <div class="field"><label class="label">Device</label>
                  <select class="select" data-dev>
                    ${['iPhone 16 Pro', 'iPhone 16', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14', 'iPhone SE (3rd gen)', 'iPhone 11', 'iPhone X', 'iPhone 8', 'iPad Pro (M4)', 'iPad Air', 'Other'].map((x) => `<option ${d.model && x.includes(d.model) ? 'selected' : ''}>${x}</option>`).join('')}
                  </select></div>
                <div class="field"><label class="label">iOS version</label>
                  <input class="input mono" data-os value="${A.esc(d.iosVersion || '27.0')}" placeholder="27.0"></div>
              </div>
              <button class="btn btn-primary mt-14" data-act="check">${A.icon('search', 14)} Check compatibility</button>
              ${result ? `<div class="notice notice-${result.state === 'legacy' ? 'warn' : result.state === 'research' ? 'warn' : 'info'} mt-14">
                ${A.icon(result.state === 'legacy' || result.state === 'research' ? 'alert' : 'info', 15)}
                <div><b>${label[result.state]}</b><br>${A.esc(result.text)}</div></div>` : ''}`
          })}
        </div>
        <div class="stack">
          ${card({ title: 'Coming soon', sub: 'What ships when it exists', body: `
            <div class="timeline">
              <div class="tl-item"><div class="tl-dot"></div><div class="tl-title">Verified status feed</div><div class="tl-sub">Signed JSON from Aurora, so a stale page can’t claim support that doesn’t exist.</div></div>
              <div class="tl-item"><div class="tl-dot"></div><div class="tl-title">Device-scoped guidance</div><div class="tl-sub">Chip, SEP and iOS build awareness — never a one-size-fits-all button.</div></div>
              <div class="tl-item"><div class="tl-dot"></div><div class="tl-title">Backup gate</div><div class="tl-sub">A local backup must be verified before any tool is allowed to run.</div></div>
              <div class="tl-item"><div class="tl-dot"></div><div class="tl-title">Reversible by default</div><div class="tl-sub">Restore path documented before the first modification, not after.</div></div>
            </div>
            <button class="btn btn-block mt-14 ${A.state.jbWait ? 'btn-ok' : ''}" data-act="wait">${A.state.jbWait ? A.icon('check', 14) + ' On the list' : A.icon('sparkles', 14) + ' Notify me'}</button>
            <div class="hint mt-10">Stored locally. No email needed.</div>` })}
          ${card({ title: 'Safety', body: `<div class="stack" style="gap:10px">
            ${[
              ['phone', 'Not on your daily phone', 'A failed exploit can bootloop a device. Use a spare.'],
              ['clock', 'Check the signing window', 'If Apple stops signing the version you need, you cannot downgrade.'],
              ['shield', 'Backups first', 'An encrypted local backup is the only reliable undo.'],
              ['lock', 'No “profiles”', 'A jailbreak is never installed by trusting a configuration profile.']
            ].map(([i, t, s]) => `<div class="row" style="gap:10px;align-items:flex-start">
              <div class="kpi-ico" style="margin-top:1px">${A.icon(i, 14)}</div>
              <div><div class="small strong">${t}</div><div class="tiny muted">${s}</div></div></div>`).join('')}
            </div>` })}
        </div>
      </div>`;

    host.onclick = (e) => {
      const t = e.target.closest('[data-act]');
      if (!t) return;
      if (t.dataset.act === 'check') {
        const dev = host.querySelector('[data-dev]').value;
        const os = host.querySelector('[data-os]').value.trim() || '0';
        A._jbResult = lookup(dev, os);
        draw(host);
      } else if (t.dataset.act === 'wait') {
        A.state.jbWait = !A.state.jbWait; A.save();
        A.toast(A.state.jbWait ? 'You’re on the local notify list' : 'Removed from list', 'ok');
        draw(host);
      } else if (t.dataset.act === 'docs') {
        A.go('docs');
      }
    };
  }

  A.register('jailbreak', { title: 'Jailbreak', render: draw });
})();
