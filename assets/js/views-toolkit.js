/* Aurora — iPhone 300: 300 practical fixes, four live calculators and saved progress.
   The localStorage key keeps "iphone100" so ticks saved before the 50 new items still load. */
(function () {
  'use strict';
  const A = window.A;
  const D = window.AURORA_IPHONE;
  const { head, card, ring } = A.ui;

  const KEY = 'aurora.iphone100.v1';
  const ROUTE_LABEL = {
    sign: 'Open signing studio', certs: 'Open certificates', transfer: 'Open media transfer',
    studio: 'Open Studio', store: 'Open library', ipsw: 'Open IPSW library',
    flash: 'Open Flash iOS', docs: 'Read the docs'
  };

  const PAGE_SIZE = 24;
  const T = { q: '', cat: 'all', done: {}, calc: {}, limit: PAGE_SIZE };
  let hostRef = null;

  function loadDone() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        D.tools.forEach((t) => { if (raw[t.id] === true) T.done[t.id] = true; });
      }
    } catch (e) { /* storage unavailable */ }
  }
  function saveDone() {
    try { localStorage.setItem(KEY, JSON.stringify(T.done)); } catch (e) { /* quota */ }
  }
  function doneCount() { return D.tools.filter((t) => T.done[t.id]).length; }
  function catOf(id) { return D.categories.find((c) => c.id === id) || D.categories[0]; }

  function defaults() {
    Object.assign(T.calc, {
      free: 20, photos: 15, videos: 10, apps: 8,
      mah: 3300, pct: 20, watt: 20,
      minutes: 10, mbps: 50,
      gb: 64, up: 50
    });
  }

  const num = (v, min, max) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  };
  const gb = (n) => (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + ' GB';

  function storageResult() {
    const need = T.calc.photos + T.calc.videos + T.calc.apps;
    const spare = T.calc.free - need;
    const fits = spare >= 0;
    return {
      tone: fits ? 'ok' : 'bad',
      text: fits ? 'Fits with ' + gb(spare) + ' spare' : 'Over by ' + gb(Math.abs(spare)),
      sub: gb(need) + ' new data · ' + gb(T.calc.free) + ' free'
    };
  }
  function chargeResult() {
    const wh = (T.calc.mah / 1000) * 3.85;
    const missing = Math.max(0, 100 - T.calc.pct) / 100;
    const hours = (wh * missing) / (T.calc.watt * 0.8);
    const mins = Math.round(hours * 60);
    return {
      tone: 'info',
      text: mins <= 0 ? 'Already full' : mins < 60 ? mins + ' min' : Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min',
      sub: T.calc.pct + '% to full · ' + T.calc.watt + ' W charger · 80% efficiency'
    };
  }
  function videoResult() {
    const size = (T.calc.minutes * 60 * T.calc.mbps) / 8 / 1024;
    return {
      tone: 'info',
      text: gb(size),
      sub: T.calc.minutes + ' min at ' + T.calc.mbps + ' Mbps'
    };
  }
  function backupResult() {
    const secs = Math.round((T.calc.gb * 1024 * 8) / T.calc.up);
    const txt = secs < 60 ? secs + ' s' : secs < 3600
      ? Math.round(secs / 60) + ' min'
      : Math.floor(secs / 3600) + ' h ' + Math.round((secs % 3600) / 60) + ' min';
    return {
      tone: 'info',
      text: txt,
      sub: gb(T.calc.gb) + ' at ' + T.calc.up + ' Mbps upload'
    };
  }

  function calcCard(id, title, sub, fields, resultFn) {
    const r = resultFn();
    return `<section class="tk-calc" aria-labelledby="calc-${id}">
      <div class="tk-calc-head"><div><h3 id="calc-${id}">${title}</h3><p>${sub}</p></div></div>
      <div class="tk-fields">${fields.map((f) => `
        <label class="tk-field"><span>${f.label}</span>
          <input class="input" type="number" inputmode="decimal" min="${f.min}" max="${f.max}" step="${f.step || 1}"
            data-calc="${f.key}" value="${T.calc[f.key]}" aria-label="${f.label}">
        </label>`).join('')}</div>
      <div class="tk-result ${r.tone}" id="calc-out-${id}" aria-live="polite">
        <b>${r.text}</b><span>${r.sub}</span>
      </div>
    </section>`;
  }

  function calcPanel() {
    return `<div class="tk-calcs">
      ${calcCard('storage', 'Will it fit?', 'Add up a photo and video import before you copy it.', [
        { key: 'free', label: 'Free GB', min: 0, max: 8000, step: 0.5 },
        { key: 'photos', label: 'Photos GB', min: 0, max: 8000, step: 0.5 },
        { key: 'videos', label: 'Videos GB', min: 0, max: 8000, step: 0.5 },
        { key: 'apps', label: 'Apps GB', min: 0, max: 8000, step: 0.5 }
      ], storageResult)}
      ${calcCard('charge', 'Charge time', 'Estimate a charge from the battery size and charger watts.', [
        { key: 'mah', label: 'Battery mAh', min: 500, max: 12000, step: 50 },
        { key: 'pct', label: 'Charge now %', min: 0, max: 100 },
        { key: 'watt', label: 'Charger W', min: 5, max: 240, step: 1 }
      ], chargeResult)}
      ${calcCard('video', 'Video size', 'Check storage before a long recording.', [
        { key: 'minutes', label: 'Minutes', min: 0, max: 1440 },
        { key: 'mbps', label: 'Bitrate Mbps', min: 1, max: 400, step: 1 }
      ], videoResult)}
      ${calcCard('backup', 'Backup time', 'Estimate a photo backup over your upload speed.', [
        { key: 'gb', label: 'Data GB', min: 0, max: 8000, step: 0.5 },
        { key: 'up', label: 'Upload Mbps', min: 1, max: 10000, step: 1 }
      ], backupResult)}
    </div>`;
  }

  function matches(t) {
    const cat = catOf(t.cat);
    if (T.cat !== 'all' && t.cat !== T.cat) return false;
    if (!T.q) return true;
    const hay = (t.title + ' ' + t.why + ' ' + t.steps.join(' ') + ' ' + t.tags + ' ' + cat.label).toLowerCase();
    const flat = hay.replace(/-/g, '');
    return T.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w) || flat.includes(w.replace(/-/g, '')));
  }

  function toolCard(t, index) {
    const cat = catOf(t.cat);
    const done = !!T.done[t.id];
    return `<article class="tk-card ${done ? 'is-done' : ''}" id="tool-${t.id}" data-tool="${t.id}">
      <div class="tk-top">
        <span class="tk-cat">${A.esc(cat.label)}</span>
        <span class="tk-num">${String(index + 1).padStart(3, '0')}</span>
      </div>
      <h3>${A.esc(t.title)}</h3>
      <p class="tk-why">${A.esc(t.why)}</p>
      <ol class="tk-steps">${t.steps.map((s) => `<li>${A.esc(s)}</li>`).join('')}</ol>
      ${t.note ? `<div class="tk-note">${A.icon('info', 13)}<span>${A.esc(t.note)}</span></div>` : ''}
      <div class="tk-foot">
        ${t.route ? `<button class="btn btn-sm btn-ghost" data-tk-go="${t.route}">${A.esc(ROUTE_LABEL[t.route] || 'Open')}</button>` : '<span></span>'}
        <div class="tk-actions">
          <button class="tk-icon" data-tk-copy="${t.id}" title="Copy the steps" aria-label="Copy the steps for ${A.esc(t.title)}">${A.icon('copy', 14)}</button>
          <button class="tk-done ${done ? 'on' : ''}" data-tk-done="${t.id}" aria-pressed="${done}">
            ${done ? A.icon('check', 13) + ' Done' : 'Mark done'}
          </button>
        </div>
      </div>
    </article>`;
  }

  function listHtml() {
    const all = D.tools.map((t, i) => ({ t, i })).filter(({ t }) => matches(t));
    const filtered = T.q !== '' || T.cat !== 'all';
    const rows = filtered ? all : all.slice(0, T.limit);
    if (!rows.length) {
      return `<div class="empty" style="grid-column:1/-1">
        <div class="empty-ico">${A.icon('search', 22)}</div>
        <strong>No match</strong>
        <span>Try “battery”, “wifi”, “photos”, “backup” or “sign”.</span>
        <button class="btn btn-sm mt-10" data-tk-clear>Show all ${D.tools.length}</button>
      </div>`;
    }
    const more = rows.length < all.length
      ? `<div class="tk-more"><button class="btn" data-tk-more>Show ${Math.min(PAGE_SIZE, all.length - rows.length)} more</button><span>${rows.length} of ${all.length} shown</span></div>`
      : '';
    return rows.map(({ t, i }) => toolCard(t, i)).join('') + more;
  }

  function countText() {
    const total = D.tools.filter(matches).length;
    const visible = (T.q || T.cat !== 'all') ? total : Math.min(T.limit, total);
    return visible === D.tools.length ? 'All ' + D.tools.length + ' items'
      : visible === total ? total + ' of ' + D.tools.length + ' shown'
      : visible + ' of ' + total + ' shown';
  }

  function refreshList() {
    if (!hostRef) return;
    const list = hostRef.querySelector('#tk-list');
    const count = hostRef.querySelector('#tk-count');
    if (list) list.innerHTML = listHtml();
    if (count) count.textContent = countText();
  }

  function refreshAll() {
    if (!hostRef) return;
    hostRef.innerHTML = viewHtml();
    bind();
    if (T.q) {
      const q = hostRef.querySelector('#tk-q');
      if (q) { q.value = T.q; q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    }
  }

  function progressHtml() {
    const n = doneCount();
    const pct = n / D.tools.length;
    return `<div class="tk-progress">
      ${ring(pct, n + '/' + D.tools.length, 64)}
      <div class="tk-progress-body">
        <b>${n === 0 ? 'Start with one fix' : n === D.tools.length ? 'All ' + D.tools.length + ' done' : n + ' of ' + D.tools.length + ' done'}</b>
        <span>Progress is saved in this browser only. No account.</span>
        <div class="tk-bar"><i style="width:${(pct * 100).toFixed(1)}%"></i></div>
      </div>
    </div>`;
  }

  function viewHtml() {
    return `
      ${head({
        eyebrow: 'iPhone 300',
        title: '300 iPhone fixes, one minute each.',
        sub: 'Every item is a real setting or workflow with the current menu path. The 50 newest were checked against Apple support on 11 December 2026. Four calculators check storage, charge time, video size and backup time. Tick items off as you go.',
        actions: `<button class="btn btn-ghost" data-tk-reset>${A.icon('refresh', 15)} Reset progress</button>
                  <button class="btn btn-primary" data-tk-print>${A.icon('download', 15)} Open printable page</button>`
      })}
      <div class="grid g-2-1">
        <div class="card"><div class="card-body">${progressHtml()}</div></div>
        <div class="card"><div class="card-body tk-count-card">
          <div class="tk-count-big">${D.tools.length}</div>
          <div><b>practical items</b><span>10 groups of 30 · newest 50 checked 11 Dec 2026</span></div>
        </div></div>
      </div>
      ${card({
        title: 'Quick calculators', sub: 'All maths runs in this browser. Nothing is uploaded.',
        body: calcPanel()
      })}
      <section class="card mt-18">
        <div class="card-head"><div>
          <div class="card-title">The list</div>
          <div class="card-sub" id="tk-count" aria-live="polite">${countText()}</div>
        </div></div>
        <div class="card-body">
          <div class="tk-toolbar">
            <div class="searchbox">${A.icon('search', 16)}
              <input class="input" id="tk-q" type="search" placeholder="Search battery, wifi, photos, backup, sign…" autocomplete="off" value="${A.esc(T.q)}" aria-label="Search the 300 iPhone items">
            </div>
            <div class="tk-chips" role="group" aria-label="Filter by category">
              <button class="chip ${T.cat === 'all' ? 'active' : ''}" data-tk-cat="all" aria-pressed="${T.cat === 'all'}">All</button>
              ${D.categories.map((c) => `<button class="chip ${T.cat === c.id ? 'active' : ''}" data-tk-cat="${c.id}" aria-pressed="${T.cat === c.id}">${A.esc(c.label)}</button>`).join('')}
            </div>
          </div>
          <div class="tk-grid" id="tk-list">${listHtml()}</div>
          <div class="tk-end">${A.icon('info', 14)} Paths match iOS 27. On iOS 26 and earlier, some settings sit in Display & Brightness or under Settings → Photos. Items that need a specific model say so. Aurora never asks for an Apple ID password.</div>
        </div>
      </section>
      <div class="notice notice-info mt-18">
        ${A.icon('info', 15)}
        <div>This page is a guide, not a promise that every setting exists on every model. If a menu is missing, your iPhone or iOS version does not have that feature.</div>
      </div>`;
  }

  function calcRefresh() {
    if (!hostRef) return;
    const set = (id, r) => {
      const el = hostRef.querySelector('#calc-out-' + id);
      if (!el) return;
      el.className = 'tk-result ' + r.tone;
      el.innerHTML = `<b>${r.text}</b><span>${r.sub}</span>`;
    };
    set('storage', storageResult());
    set('charge', chargeResult());
    set('video', videoResult());
    set('backup', backupResult());
  }

  function bind() {
    if (!hostRef) return;
    const q = hostRef.querySelector('#tk-q');
    if (q) {
      q.addEventListener('input', () => { T.q = q.value.trim(); refreshList(); });
      q.addEventListener('keydown', (e) => { if (e.key === 'Escape') { T.q = ''; q.value = ''; refreshList(); } });
    }

    hostRef.onclick = (e) => {
      const cat = e.target.closest('[data-tk-cat]');
      if (cat) {
        T.cat = cat.dataset.tkCat;
        hostRef.querySelectorAll('[data-tk-cat]').forEach((b) => {
          b.classList.toggle('active', b === cat);
          b.setAttribute('aria-pressed', String(b === cat));
        });
        refreshList();
        return;
      }
      if (e.target.closest('[data-tk-more]')) {
        T.limit += PAGE_SIZE;
        refreshList();
        return;
      }
      const go = e.target.closest('[data-tk-go]');
      if (go) { A.go(go.dataset.tkGo); return; }
      const cp = e.target.closest('[data-tk-copy]');
      if (cp) {
        const t = D.tools.find((x) => x.id === cp.dataset.tkCopy);
        if (t) A.copy(t.title + '\n' + t.steps.map((s, i) => (i + 1) + '. ' + s).join('\n'));
        return;
      }
      const dn = e.target.closest('[data-tk-done]');
      if (dn) {
        const id = dn.dataset.tkDone;
        T.done[id] = !T.done[id];
        if (!T.done[id]) delete T.done[id];
        saveDone();
        const item = D.tools.find((x) => x.id === id);
        const cardEl = hostRef.querySelector('[data-tool="' + id + '"]');
        if (cardEl) cardEl.classList.toggle('is-done', !!T.done[id]);
        dn.classList.toggle('on', !!T.done[id]);
        dn.setAttribute('aria-pressed', String(!!T.done[id]));
        dn.innerHTML = T.done[id] ? A.icon('check', 13) + ' Done' : 'Mark done';
        const p = hostRef.querySelector('.tk-progress');
        if (p) p.outerHTML = progressHtml();
        A.toast(T.done[id] ? 'Done: ' + item.title : 'Reopened: ' + item.title, T.done[id] ? 'ok' : 'info');
        return;
      }
      if (e.target.closest('[data-tk-clear]')) {
        T.q = ''; T.cat = 'all'; refreshAll(); return;
      }
      if (e.target.closest('[data-tk-reset]')) {
        if (!Object.keys(T.done).length) { A.toast('Progress is already empty', 'info'); return; }
        A.confirm({ title: 'Reset the ' + D.tools.length + ' list?', body: 'Every tick will be cleared. The items themselves stay.', ok: 'Reset progress', danger: true })
          .then((ok) => { if (!ok) return; T.done = {}; saveDone(); refreshAll(); A.toast('Progress cleared', 'ok'); });
        return;
      }
      if (e.target.closest('[data-tk-print]')) {
        const url = location.protocol === 'file:' ? 'https://aurora-suite.vercel.app/iphone-tools.html' : 'iphone-tools.html';
        window.open(url, '_blank', 'noopener');
      }
    };

    hostRef.oninput = (e) => {
      const input = e.target.closest('[data-calc]');
      if (!input) return;
      const key = input.dataset.calc;
      const limits = { free: [0, 8000], photos: [0, 8000], videos: [0, 8000], apps: [0, 8000], mah: [500, 12000], pct: [0, 100], watt: [5, 240], minutes: [0, 1440], mbps: [1, 400], gb: [0, 8000], up: [1, 10000] };
      const lim = limits[key] || [0, 100000];
      T.calc[key] = num(input.value, lim[0], lim[1]);
      calcRefresh();
    };
  }

  A.renderToolkit = function (host) {
    hostRef = host;
    if (!Object.keys(T.calc).length) defaults();
    loadDone();
    host.innerHTML = viewHtml();
    bind();
  };

  A.register('toolkit', { title: 'iPhone 300', render: A.renderToolkit });
})();
