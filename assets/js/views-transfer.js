/* Aurora — Media transfer: export photos/videos, prepare an import for iPhone. */
(function () {
  'use strict';
  const A = window.A;

  const T = {
    tab: 'export',
    filter: 'all',
    files: [],
    busy: false,
    done: 0,
    failed: 0,
    bytesIn: 0,
    bytesOut: 0,
    started: 0,
    phase: '',
    result: null,
    lastKind: 'export'
  };

  const IMAGE_EXT = /\.(jpe?g|png|heic|heif|gif|webp|tiff?|bmp|avif)$/i;
  const VIDEO_EXT = /\.(mp4|mov|m4v|avi|mkv|webm|3gp|hevc)$/i;
  const MAX_EDGE = 4096;
  const ZIP_LIMIT = 400 * 1024 * 1024;

  const kindOf = (file) => {
    if (file.type && file.type.startsWith('image/')) return 'image';
    if (file.type && file.type.startsWith('video/')) return 'video';
    if (IMAGE_EXT.test(file.name)) return 'image';
    if (VIDEO_EXT.test(file.name)) return 'video';
    return null;
  };

  const extOf = (name) => {
    const m = String(name || '').match(/\.[^.]+$/);
    return m ? m[0].toLowerCase() : '';
  };

  const baseOf = (name) => String(name || 'media')
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'media';

  const fmtSpeed = (bytes, ms) => {
    if (!ms || ms < 250) return '—';
    const mb = bytes / 1048576;
    const s = ms / 1000;
    return (mb / s).toFixed(1) + ' MB/s';
  };

  function currentQuality() {
    return A.premium.chosenQuality();
  }

  function qInfo() {
    return A.premium.QUALITIES[currentQuality()] || A.premium.QUALITIES.standard;
  }

  function filteredFiles() {
    if (T.filter === 'all') return T.files;
    return T.files.filter((f) => f.type === T.filter);
  }

  function addFiles(fileList) {
    const limit = A.premium.limits().items;
    const incoming = Array.from(fileList || []).filter((f) => kindOf(f));
    if (!incoming.length) {
      A.toast('Choose photos or videos', 'warn');
      return;
    }
    const room = Math.max(0, limit - T.files.length);
    if (!room) {
      if (A.premium.isLive() && !A.premium.isPro()) A.premium.openUpgrade('The free plan moves 100 items per transfer. Premium moves 500.');
      else A.toast('This transfer is full. Export it, then start a new one.', 'warn');
      return;
    }
    const add = incoming.slice(0, room);
    add.forEach((file, i) => {
      T.files.push({
        id: A.uid('media'),
        file,
        type: kindOf(file),
        status: 'ready',
        note: '',
        outName: '',
        outSize: 0,
        order: T.files.length + i
      });
    });
    T.result = null;
    if (!T.busy) {
      T.done = 0; T.failed = 0; T.bytesIn = 0; T.bytesOut = 0; T.phase = ''; T.started = 0; T.total = 0;
    }
    if (incoming.length > room) {
      const extra = incoming.length - room;
      A.toast(`${extra} item${extra === 1 ? '' : 's'} skipped — the ${A.premium.planName()} limit is ${limit} per transfer.`, 'warn', 7000);
    } else {
      A.toast(`${add.length} item${add.length === 1 ? '' : 's'} added`, 'ok');
    }
    A.refresh();
  }

  function pickFiles() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,video/*,.heic,.heif,.mov,.m4v';
    input.multiple = true;
    input.onchange = () => addFiles(input.files);
    input.click();
  }

  /* ───────────────────────── file conversion ───────────────────────── */
  async function original(item, note) {
    const data = new Uint8Array(await item.file.arrayBuffer());
    return {
      name: String(item.order + 1).padStart(3, '0') + '-' + baseOf(item.file.name) + extOf(item.file.name),
      data,
      note: note || 'Original file'
    };
  }

  async function convert(item, quality) {
    if (item.type === 'video') {
      return original(item, 'Video · original file (no re-encode)');
    }
    const q = A.premium.QUALITIES[quality] || A.premium.QUALITIES.standard;
    if (quality === 'original' || q.q == null) return original(item, 'Image · original file');

    let bmp = null;
    try { bmp = await createImageBitmap(item.file); }
    catch (e) {
      return original(item, 'Browser could not decode this image; original kept');
    }
    try {
      const longest = Math.max(bmp.width, bmp.height);
      const scale = longest > MAX_EDGE ? MAX_EDGE / longest : 1;
      const w = Math.max(1, Math.round(bmp.width * scale));
      const h = Math.max(1, Math.round(bmp.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bmp, 0, 0, w, h);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', q.q));
      if (!blob) return original(item, 'Conversion failed; original kept');
      const data = new Uint8Array(await blob.arrayBuffer());
      return {
        name: String(item.order + 1).padStart(3, '0') + '-' + baseOf(item.file.name) + '.jpg',
        data,
        note: `${q.label} JPEG${scale < 1 ? ' · edge capped at ' + MAX_EDGE + 'px' : ''}`
      };
    } finally {
      if (bmp && bmp.close) bmp.close();
    }
  }

  /* ───────────────────────── progress paint ───────────────────────── */
  function paintFileList() {
    const host = document.getElementById('media-files');
    if (!host) return;
    const list = filteredFiles();
    if (!T.files.length) {
      host.innerHTML = `<div class="empty" style="padding:34px 18px">
        <div class="empty-ico">${A.icon('image', 20)}</div>
        <strong>No media selected</strong>
        <span>Choose photos, videos or both. Files stay in this browser until you export them.</span>
      </div>`;
      return;
    }
    if (!list.length) {
      host.innerHTML = `<div class="hint center" style="padding:24px">No ${T.filter === 'image' ? 'photos' : 'videos'} in this batch.</div>`;
      return;
    }
    host.innerHTML = list.map((f) => {
      const status = f.status === 'working' ? A.ui.badge('info', 'Working')
        : f.status === 'done' ? A.ui.badge('ok', 'Done')
        : f.status === 'failed' ? A.ui.badge('bad', 'Failed')
        : A.ui.badge('muted', 'Ready');
      return `<div class="media-row" data-mid="${A.esc(f.id)}">
        <span class="media-ico ${f.type}">${A.icon(f.type === 'video' ? 'play' : 'image', 16)}</span>
        <div class="media-main">
          <div class="media-name truncate">${A.esc(f.file.name)}</div>
          <div class="media-meta">${A.esc(f.type)} · ${A.fmtBytes(f.file.size)}${f.note ? ' · ' + A.esc(f.note) : ''}</div>
        </div>
        ${status}
        <button class="icon-btn" data-mrm="${A.esc(f.id)}" title="Remove" ${T.busy ? 'disabled' : ''}>${A.icon('x', 14)}</button>
      </div>`;
    }).join('');
  }

  function paintProgress() {
    const host = document.getElementById('media-progress');
    if (!host) return;
    if (!T.busy && !T.done) { host.innerHTML = ''; return; }
    const pct = T.total ? Math.round((T.done / T.total) * 100) : 0;
    const speed = fmtSpeed(T.bytesOut, Date.now() - T.started);
    host.innerHTML = `<div class="media-progress">
      <div class="fp-top"><span>${A.esc(T.phase || 'Working')}</span><span class="mono">${T.done} / ${T.total} · ${pct}%</span></div>
      <div class="fp-bar"><i style="width:${Math.max(2, pct)}%"></i></div>
      <div class="media-stats">
        <span>In ${A.fmtBytes(T.bytesIn)}</span>
        <span>Out ${A.fmtBytes(T.bytesOut)}</span>
        <span>${speed}</span>
        <span>${T.failed ? T.failed + ' failed' : 'No failures'}</span>
      </div>
    </div>`;
  }

  /* ───────────────────────── batch ───────────────────────── */
  function resetBatch() {
    T.files = [];
    T.done = T.failed = T.bytesIn = T.bytesOut = 0;
    T.phase = '';
    T.result = null;
    A.refresh();
  }

  async function processBatch(mode, dirHandle) {
    if (T.busy) return;
    if (!T.files.length) { A.toast('Add photos or videos first', 'warn'); return; }
    const limit = A.premium.limits().items;
    if (T.files.length > limit) {
      A.toast('This batch is over the ' + limit + '-item limit', 'bad');
      return;
    }
    if (mode === 'zip') {
      const total = T.files.reduce((n, f) => n + f.file.size, 0);
      if (total > ZIP_LIMIT) {
        A.toast('This batch is ' + A.fmtBytes(total) + '. A browser ZIP is limited to 400 MB. Split the batch' + (A.premium.isPro() ? ' or use Save to folder.' : ' or unlock Premium for folder export.'), 'warn', 9000);
        return;
      }
    }

    const pro = A.premium.isPro();
    const quality = currentQuality();
    const paral = mode === 'folder' && pro ? 4 : pro ? 3 : 1;
    const results = [];
    let cursor = 0;

    T.busy = true;
    T.done = T.failed = T.bytesIn = T.bytesOut = 0;
    T.started = Date.now();
    T.total = T.files.length;
    T.phase = 'Preparing ' + T.total + ' item' + (T.total === 1 ? '' : 's');
    T.files.forEach((f) => { f.status = 'ready'; f.note = ''; f.outSize = 0; });
    T.result = null;
    paintFileList();
    paintProgress();

    async function worker() {
      while (cursor < T.files.length) {
        const item = T.files[cursor++];
        item.status = 'working';
        paintFileList();
        try {
          const out = await convert(item, quality);
          item.status = 'done';
          item.outSize = out.data.byteLength;
          item.outName = out.name;
          item.note = out.note;
          T.bytesIn += item.file.size;
          T.bytesOut += out.data.byteLength;
          T.done++;
          if (mode === 'folder' && dirHandle) {
            const fh = await dirHandle.getFileHandle(out.name, { create: true });
            const w = await fh.createWritable();
            await w.write(out.data);
            await w.close();
            out.data = null;
          } else {
            results.push({ item, out });
          }
        } catch (e) {
          item.status = 'failed';
          item.note = e.message;
          T.failed++;
          T.done++;
        }
        paintFileList();
        paintProgress();
      }
    }

    await Promise.all(Array.from({ length: Math.max(1, paral) }, worker));
    T.phase = 'Finishing';
    paintProgress();

    const finished = T.files.filter((f) => f.status === 'done').length;
    if (mode === 'folder') {
      T.result = { kind: 'folder', count: finished, bytes: T.bytesOut, quality: qInfo().label, ms: Date.now() - T.started };
      T.phase = finished ? 'Done' : 'Stopped';
      T.busy = false;
      A.refresh();
      A.toast(`${finished} item${finished === 1 ? '' : 's'} written to the chosen folder`, finished ? 'ok' : 'warn', 7000);
      return;
    }

    if (!results.length) {
      T.busy = false;
      T.phase = 'Stopped';
      paintProgress();
      A.refresh();
      A.toast('No files could be exported. Check the errors above.', 'bad');
      return;
    }

    T.phase = 'Building ZIP';
    paintProgress();
    try {
      const entries = results.sort((a, b) => a.item.order - b.item.order).map(({ out }) => ({
        name: 'Aurora Media/' + out.name,
        data: out.data
      }));
      const blob = A.zipWrite(entries);
      const name = 'aurora-' + T.tab + '-' + new Date().toISOString().slice(0, 10) + '.zip';
      A.download(blob, name);
      T.result = { kind: 'zip', count: finished, bytes: blob.size, quality: qInfo().label, ms: Date.now() - T.started, name };
      T.phase = finished ? 'Done' : 'Stopped';
      A.toast('ZIP ready — ' + A.fmtBytes(blob.size), 'ok', 6000);
    } catch (e) {
      T.result = { kind: 'error', error: e.message };
      A.toast('Could not build the ZIP: ' + e.message, 'bad', 8000);
    }
    T.busy = false;
    A.refresh();
  }

  async function saveFolder() {
    if (!A.premium.isPro()) {
      A.premium.openUpgrade('Saving straight to a folder is a Premium feature. It avoids a giant ZIP in memory.');
      return;
    }
    if (!window.showDirectoryPicker) {
      A.toast('This browser cannot write to a folder. Use the ZIP button, or Chrome/Edge on desktop.', 'warn', 7000);
      return;
    }
    let dir;
    try {
      dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'aurora-media' });
    } catch (e) { return; }
    await processBatch('folder', dir);
  }

  /* ───────────────────────── page ───────────────────────── */
  function qualityCard() {
    const pro = A.premium.isPro();
    const live = A.premium.isLive();
    const current = currentQuality();
    const list = ['original', 'high', 'standard', 'small'];
    return A.ui.card({
      title: 'Quality',
      sub: !live ? 'All qualities are free during launch' : pro ? 'Applies to photos in this batch' : 'Free plan uses Standard quality',
      body: `<div class="q-list">
        ${list.map((id) => {
          const q = A.premium.QUALITIES[id];
          const locked = live && !pro && q.premium;
          return `<button class="q-row ${current === id ? 'on' : ''} ${locked ? 'locked' : ''}" data-q="${id}">
            <span class="q-dot">${current === id ? A.icon('check', 12) : ''}</span>
            <span class="q-main"><b>${q.label}</b><span>${q.note}</span></span>
            ${locked ? `<span class="badge badge-acc">${A.icon('lock', 10)} Premium</span>` : ''}
          </button>`;
        }).join('')}
      </div>
      <div class="hint mt-10">Photo conversion removes EXIF metadata, including location. Videos are copied as the original file; browsers cannot re-encode video reliably, so Aurora does not claim to.</div>
      ${live && !pro ? `<button class="btn btn-sm btn-ghost btn-block mt-10" data-media="upgrade">${A.icon('star', 13)} Unlock all qualities</button>` : ''}`
    });
  }

  function laneCard() {
    const pro = A.premium.isPro();
    const live = A.premium.isLive();
    const limit = A.premium.limits().items;
    return A.ui.card({
      title: !live ? 'Launch lane' : pro ? 'Premium lane' : 'Free lane',
      sub: !live ? 'All free · no ads · fast batch · priority signing' : pro ? 'No ads · faster batch · priority signing' : 'Ads on · one item at a time',
      actions: !live ? A.ui.badge('ok', 'Active') : pro ? A.ui.badge('ok', 'Active') : `<span class="badge badge-acc">£3/mo</span>`,
      body: `<div class="stack" style="gap:9px">
        <div class="stat-line"><span>Items this transfer</span><b>${limit}</b></div>
        <div class="stat-line"><span>Processing</span><b>${pro ? 'up to 4 at once' : '1 at a time'}</b></div>
        <div class="stat-line"><span>Quality choice</span><b>${pro ? 'all four' : 'standard'}</b></div>
        <div class="stat-line"><span>Signing queue</span><b>${pro ? 'priority' : 'standard'}</b></div>
      </div>
      ${pro ? `<div class="hint mt-10">${!live ? 'This is the launch lane: everything is unlocked and there is no ad. ' : ''}The measured speed appears after every batch. It depends on this device, the files and the browser, so Aurora shows the real number instead of a promise.</div>`
        : `<button class="btn btn-primary btn-block mt-12" data-media="upgrade">${A.icon('star', 14)} Get Premium — £3/month</button>`}`
    });
  }

  function resultCard() {
    if (!T.result) return '';
    if (T.result.kind === 'error') {
      return `<div class="notice notice-bad">${A.icon('alert', 15)}<div>${A.esc(T.result.error)}</div></div>`;
    }
    const r = T.result;
    return `<div class="notice notice-ok">
      ${A.icon('check', 15)}
      <div><b>${r.count} item${r.count === 1 ? '' : 's'} ${r.kind === 'folder' ? 'saved' : 'zipped'}.</b>
      ${A.fmtBytes(r.bytes)} · ${r.quality} · ${fmtSpeed(r.bytes, r.ms)}
      ${r.kind === 'zip' ? '<br><span class="tiny">On iPhone: open Files → Downloads → tap the ZIP → share the items → Save Images/Videos. A browser cannot write to Photos directly.</span>' : ''}
      ${T.lastKind === 'import' ? '<br><span class="tiny">Import steps: send this ZIP to the iPhone with AirDrop or iCloud Drive, extract it in Files, then Share → Save Images/Videos.</span>' : ''}
      </div></div>`;
  }

  function draw(host) {
    const pro = A.premium.isPro();
    const live = A.premium.isLive();
    const limit = A.premium.limits().items;
    const isImport = T.tab === 'import';
    const totalSize = T.files.reduce((n, f) => n + f.file.size, 0);
    const q = qInfo();

    host.innerHTML = `
      ${A.ui.head({
        eyebrow: 'Media transfer',
        title: isImport ? 'Bring videos and photos to the iPhone.' : 'Take photos and videos off the phone.',
        sub: isImport
          ? 'Pick media on this device, convert it to the quality you choose, then move the finished files to the iPhone. iOS does not let a web page write to Photos, so Aurora gives you the exact Files route.'
          : (live
            ? 'Pick photos and videos, choose the quality, and save a ZIP or write straight to a folder. Free moves up to 100 items; Premium moves 500.'
            : 'Every feature is free during launch. Pick photos and videos, choose any quality, and move up to 500 items in one transfer.'),
        actions: `<span class="badge ${pro ? 'badge-ok' : 'badge-muted'}">${A.premium.planName()} · ${limit} per transfer</span>`
      })}

      <div class="row between wrap" style="gap:10px;margin-bottom:16px">
        <div class="seg" data-media-tab>
          <button class="${T.tab === 'export' ? 'active' : ''}" data-tab="export">${A.icon('download', 13)} Export</button>
          <button class="${T.tab === 'import' ? 'active' : ''}" data-tab="import">${A.icon('upload', 13)} Import</button>
        </div>
        <div class="chip-row">
          ${[['all', 'All'], ['image', 'Photos'], ['video', 'Videos']].map(([id, label]) => `<button class="chip ${T.filter === id ? 'active' : ''}" data-filter="${id}">${label}</button>`).join('')}
        </div>
      </div>

      <div class="grid g-2-1">
        <div class="stack">
          ${A.ui.card({
            body: `<div class="dropzone" id="media-drop">
              <div class="dz-icon">${A.icon(isImport ? 'upload' : 'image', 24)}</div>
              <div class="dz-title">${isImport ? 'Choose photos or videos to prepare' : 'Drop photos and videos here'}</div>
              <div class="dz-hint">${T.files.length} of ${limit} selected · ${A.fmtBytes(totalSize)} · parsed on this device</div>
              <div class="dz-tags"><span>Photos</span><span>Videos</span><span>${q.label}</span><span>${!live ? 'Free launch' : pro ? 'Fast lane' : 'Free lane'}</span></div>
            </div>`
          })}

          ${A.ui.card({
            title: isImport ? 'Media to prepare' : 'Selected media',
            sub: `${T.files.length} of ${limit} · ${A.fmtBytes(totalSize)}`,
            actions: T.files.length ? `<button class="btn btn-sm btn-ghost" data-media="clear" ${T.busy ? 'disabled' : ''}>${A.icon('trash', 13)} Clear</button>` : '',
            body: `<div id="media-files" class="media-list"></div>`
          })}

          ${A.ui.card({
            title: isImport ? 'Prepare the import' : 'Export',
            sub: T.busy ? 'Working — keep this tab open' : `${q.label} · ${A.fmtBytes(totalSize)} in`,
            body: `<div id="media-progress"></div>
              ${resultCard()}
              <div class="media-summary">
                <div><span class="kpi-label">Items</span><b>${T.files.length}</b></div>
                <div><span class="kpi-label">Input</span><b>${A.fmtBytes(totalSize)}</b></div>
                <div><span class="kpi-label">Quality</span><b>${A.esc(q.label)}</b></div>
              </div>
              <div class="row mt-14" style="gap:8px;flex-wrap:wrap">
                <button class="btn btn-primary" data-media="run" ${T.busy || !T.files.length ? 'disabled' : ''}>
                  ${A.icon(isImport ? 'upload' : 'download', 15)}
                  ${T.busy ? 'Working…' : (isImport ? 'Prepare ' : 'Export ') + T.files.length + ' item' + (T.files.length === 1 ? '' : 's') + ' as ZIP'}
                </button>
                ${pro && window.showDirectoryPicker && T.tab === 'export' ? `<button class="btn btn-ghost" data-media="folder" ${T.busy || !T.files.length ? 'disabled' : ''}>${A.icon('folder', 14)} Save to folder</button>` : ''}
                ${isImport ? `<button class="btn btn-ghost" data-media="copylink">${A.icon('link', 14)} Copy this page</button>` : ''}
              </div>
              <div class="hint mt-10">${isImport
                ? 'The iPhone cannot receive files straight from a web page. Send the ZIP with AirDrop or iCloud Drive, open it in Files, then Share → Save Images/Videos. That is the supported route.'
                : `The ZIP is built in this browser. A browser ZIP is limited to 400 MB. ${live ? 'Premium can write straight to a folder with no ZIP copy in memory.' : 'You can also write straight to a folder with no ZIP copy in memory.'}`}</div>`
          })}
        </div>

        <div class="stack">
          ${qualityCard()}
          ${laneCard()}
          ${A.ui.card({
            title: 'What is actually happening',
            body: `<div class="timeline">
              ${[
                ['Choose', 'Aurora reads only the files you pick. Nothing is uploaded.'],
                ['Convert', pro ? 'Photos are decoded, resized to a 4096 px edge if needed, and encoded at the quality you chose.' : 'Photos are encoded at 80% JPEG, with a 4096 px edge cap.'],
                ['Package', `Files are zipped in this tab, or written directly to a folder${live ? ' on Premium' : ''}.`],
                ['Move', 'On iPhone, the ZIP lands in Files. You choose Save Images/Videos. A website cannot do that last step for you.']
              ].map(([t, s], i) => `<div class="tl-item ${i === 3 ? 'ok' : ''}"><div class="tl-dot"></div><div class="tl-title">${i + 1} · ${t}</div><div class="tl-sub">${s}</div></div>`).join('')}
            </div>`
          })}
        </div>
      </div>`;

    paintFileList();
    paintProgress();

    const dz = host.querySelector('#media-drop');
    dz.onclick = pickFiles;
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('drag');
      addFiles(e.dataTransfer.files);
    });

    host.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => { T.tab = b.dataset.tab; A.refresh(); };
    });
    host.querySelectorAll('[data-filter]').forEach((b) => {
      b.onclick = () => {
        T.filter = b.dataset.filter;
        host.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('active', x === b));
        paintFileList();
      };
    });
    host.querySelectorAll('[data-q]').forEach((b) => {
      b.onclick = () => {
        if (A.premium.setQuality(b.dataset.q)) A.refresh();
      };
    });
    host.onclick = async (e) => {
      const rm = e.target.closest('[data-mrm]');
      if (rm) {
        T.files = T.files.filter((f) => f.id !== rm.dataset.mrm);
        T.result = null;
        A.refresh();
        return;
      }
      const b = e.target.closest('[data-media]');
      if (!b) return;
      const act = b.dataset.media;
      if (act === 'run') { T.lastKind = T.tab; await processBatch('zip'); }
      else if (act === 'folder') await saveFolder();
      else if (act === 'clear') resetBatch();
      else if (act === 'upgrade') A.premium.openUpgrade('Premium moves 500 items, adds all quality levels and removes the ads.');
      else if (act === 'copylink') A.copy(location.origin + location.pathname + '#/transfer');
    };
    if (dz.dataset.bound) return;
    dz.dataset.bound = '1';
  }

  A.register('transfer', { title: 'Media transfer', render: draw });
})();
