/* Aurora — Library / app catalogue */
(function () {
  'use strict';
  const A = window.A;
  const { head, card, badge, empty } = A.ui;

  const S = (A._store = { q: '', cat: 'All', sort: 'popular', page: 1, per: 24 });

  function filtered() {
    let list = A.catalog.search(S.q, S.cat);
    if (S.sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (S.sort === 'size') list.sort((a, b) => b.size - a.size);
    else list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0) || a.name.localeCompare(b.name));
    return list;
  }

  function cardHtml(app) {
    return `<article class="app-card" data-app="${app.id}" tabindex="0" role="button" aria-label="${A.esc(app.name)}">
      <span class="ac-badge">${A.esc(app.category)}</span>
      ${A.appIconHtml(app, 58)}
      <div>
        <div class="ac-name">${A.esc(app.name)}</div>
        <div class="ac-dev">${A.esc(app.developer)}</div>
      </div>
      <div class="ac-foot">
        <span class="ac-meta">${app.size ? A.fmtBytes(app.size) : 'Source'} · iOS ${A.esc(app.minOS)}+</span>
        <span class="btn btn-sm">Get</span>
      </div>
    </article>`;
  }

  function syncGrid(host) {
    const list = filtered();
    const shown = list.slice(0, S.page * S.per);
    const grid = host.querySelector('#appgrid');
    grid.innerHTML = shown.length ? shown.map(cardHtml).join('') : '';
    const more = host.querySelector('#more-wrap');
    if (more) {
      more.innerHTML = shown.length < list.length
        ? `<div class="center mt-18"><button class="btn" data-act="more">Load ${Math.min(S.per, list.length - shown.length)} more · ${list.length - shown.length} remaining</button></div>`
        : `<div class="center mt-18 tiny muted">${list.length} title${list.length === 1 ? '' : 's'} · add a feed source to pull thousands more</div>`;
    }
    const count = host.querySelector('#result-count');
    if (count) count.textContent = `${list.length} result${list.length === 1 ? '' : 's'}`;
  }

  function render(host) {
    const total = A.catalog.apps.length;
    host.innerHTML = `
      ${head({
        eyebrow: 'Library',
        title: 'Sign something great.',
        sub: 'A curated index of open-source and freely distributable iOS software. Every entry links to its official source — Aurora never re-hosts someone else’s binary.',
        actions: `<button class="btn btn-ghost" data-act="sources">${A.icon('globe', 15)} Sources</button>
                  <button class="btn btn-primary" data-act="pick">${A.icon('upload', 15)} Add your own IPA</button>`
      })}

      <section class="card" style="overflow:hidden;margin-bottom:18px">
        <div style="padding:22px 24px;display:flex;align-items:center;gap:20px;flex-wrap:wrap;background:
          radial-gradient(120% 200% at 0% 0%,rgba(124,92,255,.28),transparent 55%),
          radial-gradient(100% 200% at 100% 0%,rgba(110,231,255,.18),transparent 55%),
          linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.01))">
          <div style="flex:1;min-width:240px">
            <div class="row" style="gap:8px">${badge('acc', 'Curated')}${badge('muted', total + ' titles')}</div>
            <h2 style="font-size:20px;letter-spacing:-.03em;font-weight:660;margin-top:10px">Source to home screen, in one flow</h2>
            <p class="hint" style="max-width:56ch;margin-top:6px">Open an entry and Aurora takes you to the official build. Drop that .ipa in the studio, sign it with your certificate, and iOS installs it. Add a feed with direct <span class="mono">ipaUrl</span> entries and your signer can fetch, sign and publish in one step.</p>
          </div>
          <div class="row" style="gap:8px">
            <button class="btn btn-primary" data-act="pick">${A.icon('plus', 15)} Sign an IPA</button>
          </div>
        </div>
      </section>

      <div class="store-bar">
        <div class="searchbox" style="flex:1;min-width:200px">
          ${A.icon('search', 16)}
          <input class="input" id="store-q" placeholder="Search ${total} apps, developers, bundle IDs…" value="${A.esc(S.q)}" autocomplete="off">
        </div>
        <select class="select" id="store-sort" style="width:auto">
          <option value="popular" ${S.sort === 'popular' ? 'selected' : ''}>Popular</option>
          <option value="az" ${S.sort === 'az' ? 'selected' : ''}>A → Z</option>
          <option value="size" ${S.sort === 'size' ? 'selected' : ''}>Largest first</option>
        </select>
        <span class="tiny muted" id="result-count">${total} results</span>
      </div>
      <div class="cat-row" style="margin-bottom:16px">
        ${A.categories.map((c) => `<button class="chip ${c === S.cat ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('')}
      </div>

      <div class="app-grid" id="appgrid"></div>
      <div id="more-wrap"></div>

      <div class="grid g3 mt-24">
        ${card({ title: 'Owned IPAs', sub: 'Already signed in this session', body: (() => {
          const s = A.state.jobs.filter((j) => j.status === 'signed' || j.status === 'installed');
          return s.length
            ? `<div class="stack" style="gap:8px">${s.slice(0, 4).map((j) => `<div class="row" style="gap:10px"><div class="job-ico" style="width:32px;height:32px;border-radius:9px;font-size:12px">${j.iconUrl ? `<img src="${A.esc(j.iconUrl)}">` : A.esc(A.monogram(j.name))}</div><div class="truncate small" style="flex:1">${A.esc(j.name)}</div><button class="btn btn-sm" data-install="${j.id}">Install</button></div>`).join('')}</div>`
            : '<div class="hint">Nothing signed yet. Drop an IPA in the signing studio.</div>';
        })() })}
        ${card({ title: 'Sources', sub: 'Where the index comes from', body: `<div class="stack" style="gap:8px">
            ${A.state.sources.map((s) => `<div class="row between"><span class="small ${s.enabled ? '' : 'muted'}">${A.esc(s.name)}</span>${s.enabled ? badge('ok', 'On') : badge('muted', 'Off')}</div>`).join('')}
          </div><button class="btn btn-sm btn-ghost mt-14" data-act="sources">Manage feeds</button>` })}
        ${card({ title: 'Why curated?', sub: 'The honest bit', body: `<p class="hint">Sites like decrypt.day and arm converter publish decrypted App Store binaries. Scraping those would mean redistributing copyrighted software and breaking their terms, so Aurora ships a source-feed system instead: point it at any JSON index you have the right to use, and the same install flow works for thousands of titles.</p>` })}
      </div>`;

    syncGrid(host);

    const q = host.querySelector('#store-q');
    let t = null;
    q.oninput = () => {
      clearTimeout(t);
      t = setTimeout(() => { S.q = q.value; S.page = 1; syncGrid(host); }, 140);
    };
    host.querySelector('#store-sort').onchange = (e) => { S.sort = e.target.value; S.page = 1; syncGrid(host); };

    host.onclick = (e) => {
      const cat = e.target.closest('[data-cat]');
      if (cat) {
        S.cat = cat.dataset.cat; S.page = 1;
        host.querySelectorAll('[data-cat]').forEach((c) => c.classList.toggle('active', c === cat));
        syncGrid(host); return;
      }
      const appEl = e.target.closest('[data-app]');
      if (appEl) { A.storeSheet(appEl.dataset.app); return; }
      const inst = e.target.closest('[data-install]');
      if (inst) {
        const j = A.state.jobs.find((x) => x.id === inst.dataset.install);
        if (j) A.install.auto(j);
        return;
      }
      const t2 = e.target.closest('[data-act]');
      if (!t2) return;
      if (t2.dataset.act === 'sources') A.sourcesSheet();
      else if (t2.dataset.act === 'more') { S.page++; syncGrid(host); }
      else if (t2.dataset.act === 'pick') A.pickIpa();
    };
  }

  A.storeSheet = function (id) {
    const app = A.catalog.byId(id);
    if (!app) return;
    const installed = A.state.jobs.some((j) => j.bundleId === app.bundleId && ['signed', 'installed'].includes(j.status));
    const body = A.h(`<div class="stack">
      <div class="row" style="gap:16px;align-items:flex-start">
        ${A.appIconHtml(app, 76)}
        <div style="flex:1;min-width:0">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <strong style="font-size:17px;letter-spacing:-.02em">${A.esc(app.name)}</strong>
            ${installed ? badge('ok', 'Signed') : ''}
            ${app.license === 'System' ? badge('muted', 'System') : badge('info', app.license)}
          </div>
          <div class="hint">${A.esc(app.developer)} · ${A.esc(app.category)}</div>
          <div class="row" style="gap:14px;margin-top:10px">
            <span class="tiny muted">v${A.esc(app.version)}</span>
            <span class="tiny muted">${app.size ? A.fmtBytes(app.size) : '—'}</span>
            <span class="tiny muted">iOS ${A.esc(app.minOS)}+</span>
          </div>
        </div>
      </div>
      <p style="font-size:13px;line-height:1.65;color:var(--txt-2)">${A.esc(app.desc)}</p>
      <div class="divider" style="margin:4px 0"></div>
      <div class="stat-line"><span>Bundle ID</span><b class="truncate" style="max-width:62%">${A.esc(app.bundleId)}</b></div>
      <div class="stat-line"><span>Source</span><b class="truncate" style="max-width:62%">${A.esc(app.source)}</b></div>
      <div class="stat-line"><span>Distribution</span><b>${app.ipaUrl ? 'Direct IPA' : 'Official repository'}</b></div>
      <div class="notice notice-info mt-10">${A.icon('info', 15)}<div>${app.ipaUrl
        ? 'Aurora will ask your signer to download this build, sign it, and return an install manifest.'
        : 'Open the official source, download the IPA, then drop it into the signing studio. Aurora will not mirror copyrighted binaries.'}</div></div>
    </div>`);
    const foot = A.h(`<div class="row" style="gap:8px;flex-wrap:wrap">
      <button class="btn btn-ghost" data-src>${A.icon('external', 14)} Open source</button>
      <button class="btn btn-ghost" data-copy>${A.icon('copy', 14)} Bundle ID</button>
      <button class="btn btn-primary" data-get>${A.icon('download', 14)} Sign &amp; install</button>
    </div>`);
    const close = A.sheet({ title: 'App details', sub: 'Library entry', body, footer: foot, wide: false });
    foot.querySelector('[data-src]').onclick = () => {
      if (app.repo) window.open(app.repo, '_blank', 'noopener');
      else A.toast('No source link for this entry', 'warn');
    };
    foot.querySelector('[data-copy]').onclick = () => A.copy(app.bundleId);
    foot.querySelector('[data-get]').onclick = () => { close(); A.storeGet(app); };
  };

  A.storeGet = async function (app) {
    if (!app.ipaUrl) {
      if (app.repo) window.open(app.repo, '_blank', 'noopener');
      A.toast('Download the IPA from the source, then drop it here', 'info', 6000);
      A.go('sign');
      return;
    }
    if (!A.apiBase()) {
      A.toast('Connect a signer to fetch and sign remote builds', 'warn');
      A.go('settings');
      return;
    }
    const cert = A.certs.active();
    if (!cert) { A.toast('Add a signing certificate first', 'warn'); A.go('certs'); return; }

    const password = await A.queue.secretFor(cert);
    if (password == null) return;
    const rec = await A.vault.get(cert.id).catch(() => null);
    const fd = new FormData();
    fd.append('url', app.ipaUrl);
    fd.append('displayName', app.name);
    fd.append('password', password);
    fd.append('certId', cert.id);
    if (rec && rec.p12) fd.append('p12', new Blob([rec.p12]), cert.p12Name || 'cert.p12');
    if (rec && rec.prov) fd.append('provision', new Blob([rec.prov]), cert.provName || 'profile.mobileprovision');

    try {
      A.toast('Signer is fetching ' + app.name + '…', 'info');
      const out = await A.api.fetch('/api/sign-url', { method: 'POST', body: fd });
      const job = {
        id: A.uid('job'), fileName: app.name + '.ipa', name: app.name, bundleId: app.bundleId,
        version: app.version, size: app.size, status: 'signing', progress: 12,
        stage: 'Fetching from source', createdAt: Date.now(), iconUrl: null, remoteJobId: out.jobId
      };
      A.state.jobs.unshift(job);
      A.save();
      A.go('sign');
      A.queue.poll(job, out.jobId).then(() => {
        job.iconUrl = null;
        A.state.stats.signed = (A.state.stats.signed || 0) + 1;
        A.save(); A.updateJobRow(job);
        A.toast(job.name + ' signed', 'ok');
      }).catch((e) => {
        job.status = 'failed'; job.note = e.message; A.save(); A.updateJobRow(job);
        A.toast('Signing failed: ' + e.message, 'bad');
      });
    } catch (e) {
      A.toast('Signer could not fetch: ' + e.message, 'bad');
    }
  };

  A.sourcesSheet = function () {
    const body = A.h(`<div class="stack">
      <div class="notice notice-info">${A.icon('globe', 15)}<div>A source is any HTTPS URL returning <span class="mono">{ "apps": [ … ] }</span> or a bare array. Each app needs at least <span class="mono">name</span>, <span class="mono">bundleId</span> and <span class="mono">repo</span> or <span class="mono">ipaUrl</span>.</div></div>
      <div class="stack" style="gap:8px" id="src-list">
        ${A.state.sources.map((s) => `<div class="row" style="gap:10px;padding:9px 11px;border:1px solid var(--line);border-radius:11px">
          <div style="flex:1;min-width:0">
            <div class="small strong truncate">${A.esc(s.name)}</div>
            <div class="tiny muted mono truncate">${A.esc(s.url || 'no URL')}</div>
          </div>
          ${s.builtin ? badge('muted', 'Built-in') : `<button class="switch ${s.enabled ? 'on' : ''}" data-toggle="${s.id}"></button><button class="icon-btn" data-del="${s.id}">${A.icon('trash', 14)}</button>`}
        </div>`).join('')}
      </div>
      <div class="divider"></div>
      <div class="field"><label class="label">Add a feed</label>
        <div class="row" style="gap:8px"><input class="input" data-new-url placeholder="https://example.com/aurora-index.json"><button class="btn" data-add>Add</button></div>
        <div class="hint">Only add indexes you have the right to use. Aurora does not host or mirror binaries.</div></div>
    </div>`);
    const close = A.sheet({ title: 'Catalog sources', sub: 'Extend the library with your own feeds', body });
    body.onclick = async (e) => {
      const tg = e.target.closest('[data-toggle]');
      if (tg) {
        const s = A.state.sources.find((x) => x.id === tg.dataset.toggle);
        s.enabled = !s.enabled; A.save(); tg.classList.toggle('on', s.enabled);
        await A.catalog.load(); A.refresh(); return;
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        A.state.sources = A.state.sources.filter((x) => x.id !== del.dataset.del);
        A.save(); close(); A.sourcesSheet(); return;
      }
      if (e.target.closest('[data-add]')) {
        const url = body.querySelector('[data-new-url]').value.trim();
        if (!/^https?:\/\//.test(url)) { A.toast('Enter a full https:// URL', 'warn'); return; }
        A.state.sources.push({ id: A.uid('src'), name: new URL(url).hostname, url, enabled: true });
        A.save();
        await A.catalog.load();
        close(); A.sourcesSheet(); A.refresh();
        A.toast('Source added · ' + A.catalog.apps.length + ' titles indexed', 'ok');
      }
    };
  };

  A.register('store', { title: 'Library', render });
})();
