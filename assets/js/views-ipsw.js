/* Aurora — IPSW library. Every iPhone up to X, every published iOS build.
   Data: catalog/ipsw.json (bundled snapshot) + /api/ipsw for live signing. */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, empty } = A.ui;

  const S = { device: 'iPhone10,3', version: 'all', signedOnly: false, q: '', busy: false };

  /* Shared loader used by the IPSW and Flash tabs. */
  A.ipswStore = {
    data: null,
    source: 'snapshot',
    stale: true,
    error: null,
    promise: null,
    async load(force) {
      if (this.data && !force) return this.data;
      if (this.promise) return this.promise;
      this.promise = (async () => {
        try {
          const res = await fetch('catalog/ipsw.json', { cache: 'no-store' });
          if (!res.ok) throw new Error('catalog/ipsw.json → ' + res.status);
          const data = await res.json();
          if (!data || !Array.isArray(data.devices) || !data.devices.length) throw new Error('The IPSW snapshot is empty');
          this.data = data;
          this.error = null;
          this.stale = true;
          this.source = 'snapshot';
          return data;
        } catch (e) {
          this.error = e;
          throw e;
        } finally {
          this.promise = null;
        }
      })();
      return this.promise;
    },
    devices() { return (this.data && this.data.devices) || []; },
    device(id) { return this.devices().find((d) => d.id === id) || null; },
    totals() {
      const d = this.devices();
      return {
        devices: d.length,
        firmwares: d.reduce((n, x) => n + (x.firmwares || []).length, 0),
        signed: d.reduce((n, x) => n + (x.firmwares || []).filter((f) => f.g).length, 0)
      };
    },
    async refresh(id) {
      if (!A.siteApi) throw new Error('Live signing data needs the deployed Aurora API. This build is using its bundled snapshot.');
      const res = await fetch(new URL('api/ipsw?device=' + encodeURIComponent(id), A.siteApi + '/'), { cache: 'no-store' });
      if (!res.ok) {
        let msg = 'API returned ' + res.status;
        try { const j = await res.json(); if (j.error) msg = j.error; } catch (e) {}
        throw new Error(msg);
      }
      const body = await res.json();
      if (!body.ok || !body.device) throw new Error('The API returned no firmware data');
      const list = this.devices();
      const i = list.findIndex((d) => d.id === id);
      const next = {
        id: body.device.id,
        name: body.device.name,
        firmwares: body.device.firmwares || []
      };
      if (i > -1) list[i] = next; else list.push(next);
      this.source = body.source || 'ipsw.me';
      this.stale = !!body.stale;
      this.fetchedAt = body.fetchedAt || null;
      return next;
    }
  };

  const major = (v) => String(v || '').split('.')[0];
  const fwDate = (d) => {
    if (!d) return '—';
    const dt = new Date(d + 'T00:00:00Z');
    return isNaN(dt) ? d : dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  function deviceOptions() {
    return A.ipswStore.devices().map((d) =>
      `<option value="${A.esc(d.id)}" ${d.id === S.device ? 'selected' : ''}>${A.esc(d.name)} · ${A.esc(d.id)}</option>`
    ).join('');
  }

  function current() {
    return A.ipswStore.device(S.device) || A.ipswStore.devices()[0] || { id: '', name: 'No device', firmwares: [] };
  }

  function filteredFirmwares(dev) {
    const q = S.q.trim().toLowerCase();
    return (dev.firmwares || []).filter((f) => {
      if (S.signedOnly && !f.g) return false;
      if (S.version !== 'all' && major(f.v) !== S.version) return false;
      if (q && !(f.v + ' ' + f.b).toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function rowsHtml(dev) {
    const list = filteredFirmwares(dev);
    if (!list.length) {
      return `<tr><td colspan="6">${empty('search', 'No builds match', 'Clear the search or the signing filter. This device still has ' + (dev.firmwares || []).length + ' builds in the full list.')}</td></tr>`;
    }
    const newest = list.find((f) => f.g);
    return list.map((f) => {
      const safeUrl = /^https:\/\//i.test(f.u) ? f.u : '';
      const isNewestSigned = newest && f.v === newest.v && f.b === newest.b;
      return `<tr>
        <td class="ver">${A.esc(f.v)}${isNewestSigned ? ' <span class="badge badge-ok">Newest signed</span>' : ''}
          <div class="tiny muted">${A.esc(f.b || '—')}</div></td>
        <td class="hide-sm">${A.esc(fwDate(f.d))}</td>
        <td class="hide-sm mono">${A.fmtBytes(f.s)}</td>
        <td>${f.g ? badge('ok', 'Signed') : badge('muted', 'Unsigned')}</td>
        <td>
          <div class="fw-actions">
            ${safeUrl ? `<a class="btn btn-sm" href="${A.esc(safeUrl)}" target="_blank" rel="noopener noreferrer">${A.icon('download', 13)} IPSW</a>` : '<span class="tiny muted">No link</span>'}
            ${f.h ? `<button class="btn btn-sm btn-ghost" data-copy="${A.esc(f.h)}" title="Copy SHA-256">SHA</button>` : ''}
          </div>
        </td>
      </tr>`;
    }).join('');
  }

  function paint(host) {
    const dev = current();
    const list = filteredFirmwares(dev);
    const rows = host.querySelector('#fw-rows');
    if (rows) rows.innerHTML = rowsHtml(dev);
    const count = host.querySelector('#fw-count');
    if (count) count.textContent = `${list.length} of ${(dev.firmwares || []).length} builds`;
    const latest = host.querySelector('#fw-latest');
    if (latest) {
      const s = (dev.firmwares || []).find((f) => f.g);
      latest.innerHTML = s ? `<b>${A.esc(s.v)}</b> <span class="tiny muted">is the newest build Apple still signs.</span>` : '<span class="hint warn">Apple signs no build for this device right now.</span>';
    }
  }

  function render(host) {
    const data = A.ipswStore.data;
    if (!data) {
      host.innerHTML = head({ eyebrow: 'Firmware', title: 'IPSW library' }) + `<div class="center" style="padding:60px">${A.icon('refresh', 22)}<div class="hint mt-10">Loading firmware index…</div></div>`;
      A.ipswStore.load().then(() => A.render()).catch((e) => {
        host.innerHTML = head({ eyebrow: 'Firmware', title: 'IPSW library' }) + empty('alert', 'Firmware index did not load', A.esc(e.message) + '<br>Serve the folder over HTTP. Browsers block local JSON from <span class="mono">file://</span>.', '<button class="btn mt-10" onclick="A.render()">Retry</button>');
      });
      return;
    }

    if (!A.ipswStore.device(S.device)) S.device = (A.ipswStore.devices()[0] || {}).id || '';
    const dev = current();
    const totals = A.ipswStore.totals();
    const majors = Array.from(new Set((dev.firmwares || []).map((f) => major(f.v)))).sort((a, b) => Number(b) - Number(a));
    const signedNow = (dev.firmwares || []).filter((f) => f.g).length;
    const when = data.generatedAt ? new Date(data.generatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'unknown date';

    host.innerHTML = `
      ${head({
        eyebrow: 'Firmware library',
        title: 'Every iPhone. Every iOS build.',
        sub: 'Apple’s own IPSW files for iPhone 2G through iPhone X — every published version, one place. Signed means Apple still allows that build to install today.',
        actions: `<button class="btn btn-ghost" data-act="refresh">${A.icon('refresh', 15)} Check signing</button>`
      })}

      <div class="grid g4 fw-stats" style="margin-bottom:18px">
        <div class="tile"><div class="tile-num">${totals.devices}</div><div class="tile-lbl">iPhone variants</div></div>
        <div class="tile"><div class="tile-num">${A.fmtNum(totals.firmwares)}</div><div class="tile-lbl">IPSW builds</div></div>
        <div class="tile"><div class="tile-num">${totals.signed}</div><div class="tile-lbl">Signed right now</div></div>
        <div class="tile"><div class="tile-num" style="font-size:16px">${A.esc(when)}</div><div class="tile-lbl">Snapshot date</div></div>
      </div>

      <div class="notice notice-info" style="margin-bottom:16px">
        ${A.icon('shield', 16)}
        <div><b>Signed</b> builds install now. <b>Unsigned</b> builds are still downloadable, but Apple will not authorise them — they need saved SHSH2 blobs and a separate restore tool. Aurora never bypasses Apple signing.<br>
        <span class="tiny">IPSW files download from Apple’s CDN. Sizes go up to about 6 GB.</span></div>
      </div>

      ${card({
        title: 'Find a build',
        sub: 'Choose a phone, then filter by iOS version or signing state',
        body: `
          <div class="fw-toolbar">
            <div class="field" style="flex:1;min-width:240px">
              <label class="label" for="fw-device">iPhone</label>
              <select class="select" id="fw-device">${deviceOptions()}</select>
            </div>
            <div class="field" style="min-width:130px">
              <label class="label" for="fw-version">iOS</label>
              <select class="select" id="fw-version">
                <option value="all">All versions</option>
                ${majors.map((m) => `<option value="${m}" ${S.version === m ? 'selected' : ''}>iOS ${m}</option>`).join('')}
              </select>
            </div>
            <div class="field" style="min-width:190px">
              <label class="label" for="fw-q">Search</label>
              <input class="input" id="fw-q" value="${A.esc(S.q)}" placeholder="Version or build" autocomplete="off">
            </div>
            <div class="field" style="justify-content:flex-end">
              <button class="btn ${S.signedOnly ? 'btn-primary' : 'btn-ghost'}" data-act="signed" style="height:39px">${A.icon('check', 14)} Signed only</button>
            </div>
          </div>

          <div class="row between mt-14" style="gap:12px;flex-wrap:wrap">
            <div class="row" style="gap:9px;flex-wrap:wrap">
              ${badge('acc', dev.id)}
              ${signedNow ? badge('ok', signedNow + ' signed now') : badge('warn', 'Nothing signed now')}
              <span class="tiny muted" id="fw-count">${(dev.firmwares || []).length} builds</span>
            </div>
            <div class="tiny muted" id="fw-latest"></div>
          </div>

          <div class="fw-scroll mt-12">
            <table class="matrix fw-table">
              <thead><tr><th>iOS / build</th><th class="hide-sm">Released</th><th class="hide-sm">Size</th><th>Apple signing</th><th>Download</th></tr></thead>
              <tbody id="fw-rows">${rowsHtml(dev)}</tbody>
            </table>
          </div>

          <div class="tiny muted mt-12">
            Source: ${A.ipswStore.source === 'ipsw.me' ? 'ipsw.me live' : 'bundled snapshot'} · ${totals.devices} variants, ${A.fmtNum(totals.firmwares)} builds.
            ${A.ipswStore.stale ? 'Signing status can change; press <b>Check signing</b> before you flash.' : 'Just refreshed from Apple’s firmware index.'}
          </div>`
      })}

      <div class="grid g2 mt-18">
        ${card({ title: 'Signed vs unsigned', sub: 'What the badge really means', body: `
          <p class="hint">Every IPSW is a full, original Apple firmware image. The file is not the problem — the <b>signature window</b> is. Apple’s TSS server signs an install only for the builds it still allows. When Apple stops signing a version, the same IPSW stops installing even though the download still works.</p>
          <p class="hint mt-10">Aurora checks the signing state before every install. If a build is unsigned, the Flash tab locks. There is no honest switch that changes that.</p>` })}
        ${card({ title: 'Save the hash', sub: 'Check the file you downloaded', body: `
          <p class="hint">Each build lists Apple’s SHA-256. On Windows run <span class="mono">certutil -hashfile file.ipsw SHA256</span>. On macOS run <span class="mono">shasum -a 256 file.ipsw</span>. Compare before you restore.</p>
          <div class="notice notice-warn mt-12">${A.icon('alert', 15)}<div>A restore or downgrade can erase the phone. Make a backup first. The Flash tab walks you through it.</div></div>
          <button class="btn btn-sm mt-12" data-act="flash">${A.icon('bolt', 14)} Open Flash iOS</button>` })}
      </div>`;

    paint(host);

    const devSel = host.querySelector('#fw-device');
    devSel.onchange = () => {
      S.device = devSel.value; S.version = 'all'; S.q = '';
      A.render();
    };
    host.querySelector('#fw-version').onchange = (e) => { S.version = e.target.value; paint(host); };
    let timer = null;
    host.querySelector('#fw-q').oninput = (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => { S.q = e.target.value; paint(host); }, 140);
    };
    host.querySelector('[data-act="signed"]').onclick = () => { S.signedOnly = !S.signedOnly; A.render(); };
    host.querySelector('[data-act="flash"]').onclick = () => A.go('flash');

    host.querySelector('[data-act="refresh"]').onclick = async (e) => {
      const btn = e.currentTarget;
      if (S.busy) return;
      S.busy = true;
      btn.disabled = true;
      btn.classList.add('loading');
      try {
        await A.ipswStore.refresh(S.device);
        A.toast('Signing status refreshed', 'ok');
        A.render();
      } catch (err) {
        A.toast(err.message, 'warn');
      } finally {
        S.busy = false;
        btn.disabled = false;
        btn.classList.remove('loading');
      }
    };

    host.onclick = (e) => {
      const copy = e.target.closest('[data-copy]');
      if (copy) { A.copy(copy.dataset.copy); }
    };
  }

  A.register('ipsw', { title: 'IPSW library', render });
})();
