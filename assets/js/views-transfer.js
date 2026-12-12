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
    parts: [],
    share: null,
    usb: null,
    lastKind: 'export'
  };

  const IMAGE_EXT = /\.(jpe?g|png|heic|heif|gif|webp|tiff?|bmp|avif)$/i;
  const VIDEO_EXT = /\.(mp4|mov|m4v|avi|mkv|webm|3gp|hevc)$/i;
  const MAX_EDGE = 4096;
  const ZIP_PART = 400 * 1024 * 1024;      // one browser ZIP part
  const SHARE_MAX = 1024 * 1024 * 1024;    // one Wi-Fi link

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
    T.parts = [];
    T.share = null;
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
    T.parts = [];
    T.share = null;
    A.refresh();
  }

  /* A browser ZIP is capped near 400 MB. A large batch is split into parts
     instead of stopping, so big videos and photo sets still export. */
  function planParts(entries, limit) {
    const parts = [];
    let cur = null;
    entries.forEach((e) => {
      const size = e.data.byteLength + 160 + e.name.length;
      if (!cur || (cur.entries.length && cur.bytes + size > limit)) {
        cur = { entries: [], bytes: 0 };
        parts.push(cur);
      }
      cur.entries.push(e);
      cur.bytes += size;
    });
    return parts;
  }

  async function stopShare() {
    const agent = A.agent();
    if (agent && agent.shareStop) { try { await agent.shareStop(); } catch (e) { /* link already closed */ } }
    T.share = null;
    A.refresh();
  }

  async function shareOverWifi() {
    const agent = A.agent();
    if (!agent || typeof agent.shareMedia !== 'function') {
      A.toast('The Wi-Fi link needs the Aurora desktop agent', 'warn', 7000);
      return;
    }
    if (!T.parts.length) { A.toast('Export the batch first, then send the ZIP over Wi-Fi', 'warn'); return; }
    const total = T.parts.reduce((n, p) => n + p.size, 0);
    if (total > SHARE_MAX) {
      A.toast('The Wi-Fi link sends up to 1 GB at a time. Export fewer items, or use Save to folder.', 'warn', 9000);
      return;
    }
    A.toast('Preparing the Wi-Fi link…', 'info', 4000);
    try {
      const files = [];
      for (const p of T.parts) {
        const data = new Uint8Array(await p.blob.arrayBuffer());
        files.push({ name: p.name, data });
      }
      const r = await agent.shareMedia({ files, label: qInfo().label + ' · ' + files.length + ' ZIP file' + (files.length === 1 ? '' : 's') });
      if (!r || r.ok !== true) throw new Error((r && r.error) || 'The agent could not start the Wi-Fi link.');
      T.share = r;
      A.copy(r.url);
      A.toast('Wi-Fi link ready and copied. Open it on the iPhone on the same Wi-Fi.', 'ok', 10000);
    } catch (e) {
      A.toast(e.message || 'The Wi-Fi link failed', 'bad', 9000);
    }
    A.refresh();
  }

  async function usbCopy() {
    const agent = A.agent();
    if (!agent || typeof agent.mediaUsb !== 'function') {
      A.toast('USB copy needs the Aurora desktop agent', 'warn', 7000);
      return;
    }
    const dest = await agent.pickFolder();
    if (!dest) return;
    T.usb = { busy: true, ok: false, text: '' };
    A.refresh();
    try {
      const r = await agent.mediaUsb({ dest });
      const ok = !!(r && r.ok === true && r.verified === true);
      const done = ok ? ('Checked all ' + (r.files || r.count) + ' files · ' + r.count + ' originals · ' + A.fmtBytes(r.bytes) + ' → ' + r.dest) : ((r && r.error) || 'The USB copy did not finish.');
      T.usb = { busy: false, ok, text: r && r.note && ok ? (done + ' · ' + r.note) : done, dest: ok && r.dest ? r.dest : '' };
      A.toast(ok ? 'Copied and checked ' + (r.files || r.count) + ' files' : T.usb.text, ok ? 'ok' : 'bad', ok ? 10000 : 20000);
    } catch (e) {
      T.usb = { busy: false, ok: false, text: e.message };
      A.toast(e.message, 'bad', 9000);
    }
    A.refresh();
  }

  async function openUsbFolder() {
    const agent = A.agent();
    const dest = T.usb && T.usb.dest;
    if (!agent || typeof agent.openPath !== 'function' || !dest) return;
    const r = await agent.openPath(dest);
    if (!r || r.ok !== true) A.toast((r && r.error) || 'Aurora could not open that folder.', 'warn', 8000);
  }

  async function processBatch(mode, dirHandle) {
    if (T.busy) return;
    if (!T.files.length) { A.toast('Add photos or videos first', 'warn'); return; }
    const limit = A.premium.limits().items;
    if (T.files.length > limit) {
      A.toast('This batch is over the ' + limit + '-item limit', 'bad');
      return;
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
    T.parts = [];
    if (T.share) {
      const ag = A.agent();
      if (ag && ag.shareStop) { try { await ag.shareStop(); } catch (e) { /* link already closed */ } }
      T.share = null;
    }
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
      const parts = planParts(entries, ZIP_PART);
      const base = 'aurora-' + T.tab + '-' + new Date().toISOString().slice(0, 10);
      T.parts = [];
      let bytes = 0;
      for (let i = 0; i < parts.length; i++) {
        const name = base + (parts.length > 1 ? '-part' + (i + 1) + 'of' + parts.length : '') + '.zip';
        const blob = A.zipWrite(parts[i].entries);
        parts[i].entries.forEach((e) => { e.data = null; });
        T.parts.push({ name, blob, size: blob.size });
        bytes += blob.size;
        A.download(blob, name);
        if (i < parts.length - 1) await new Promise((r) => setTimeout(r, 1200));
      }
      T.result = { kind: 'zip', count: finished, bytes, quality: qInfo().label, ms: Date.now() - T.started, name: base, parts: T.parts.length };
      T.phase = finished ? 'Done' : 'Stopped';
      A.toast(parts.length > 1 ? parts.length + ' ZIP parts ready — ' + A.fmtBytes(bytes) : 'ZIP ready — ' + A.fmtBytes(bytes), 'ok', 7000);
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
      <div class="hint mt-10"><b>Original</b> copies the exact photo file, so it keeps full resolution and metadata. High, Standard and Small re-encode the photo and drop EXIF metadata, including location. Videos always keep the original file; browsers cannot re-encode video reliably, so Aurora does not claim to.</div>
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

  function deliveryCard() {
    const agent = A.agent();
    const parts = T.parts || [];
    const total = parts.reduce((n, p) => n + p.size, 0);
    const usb = T.usb;
    const dot = (title, sub) => `<div class="tl-item"><div class="tl-dot"></div><div class="tl-title">${title}</div><div class="tl-sub">${sub}</div></div>`;

    if (!agent) {
      return A.ui.card({
        title: 'Wired and Wi-Fi',
        sub: 'These routes work today, without the agent',
        body: `<div class="timeline">
          ${dot('Wired · USB cable', 'Windows: File Explorer → Apple iPhone → Internal Storage → DCIM. Mac: Image Capture. The HEIC and MOV files you copy are the originals.')}
          ${dot('Wi-Fi · no cable', 'iPhone → PC: AirDrop or iCloud Photos. PC → iPhone: AirDrop. iOS has no local file server, so a web page cannot read the camera roll over Wi-Fi.')}
        </div>
        <div class="hint mt-10">The Aurora desktop agent adds a one-click USB copy and a private Wi-Fi link to the iPhone.</div>
        <button class="btn btn-sm btn-ghost btn-block mt-10" data-media="downloads">${A.icon('download', 13)} Get the desktop agent</button>`
      });
    }

    return A.ui.card({
      title: 'Wired and Wi-Fi',
      sub: 'Desktop agent connected · original files',
      body: `<div class="timeline">
        ${dot('Wired · USB cable', 'Copy the whole camera roll to this PC. Unlock the phone and tap Trust first. Aurora makes a new folder named iPhone-date-time and checks every file before it says the copy is done.')}
        <button class="btn btn-sm mt-10" data-media="usb" ${usb && usb.busy ? 'disabled' : ''}>${A.icon('download', 13)} ${usb && usb.busy ? 'Copying…' : 'Copy from iPhone (USB)'}</button>
        ${usb && usb.text ? `<div class="hint mt-10">${A.esc(usb.text)}</div>` : ''}
        ${usb && usb.ok && usb.dest ? `<button class="btn btn-sm btn-ghost btn-block mt-8" data-media="openfolder">${A.icon('folder', 13)} Open the copied folder</button>` : ''}
        ${dot('Wi-Fi · same network', parts.length ? 'Send the exported ZIP to the iPhone with a private link on this network. Nothing leaves your home.' : 'Export a batch first, then send the ZIP to the iPhone over Wi-Fi.')}
        <button class="btn btn-sm mt-10" data-media="wifi" ${!parts.length ? 'disabled' : ''}>${A.icon('wifi', 13)} Send ${parts.length ? A.fmtBytes(total) : 'ZIP'} over Wi-Fi</button>
        ${T.share ? `<div class="hint mt-10"><b>Open this on the iPhone:</b> <span class="mono">${A.esc(T.share.url)}</span></div>
        <div class="row mt-10" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm" data-media="copyurl">${A.icon('link', 13)} Copy link</button>
          <button class="btn btn-sm btn-ghost" data-media="stopshare">Stop link</button>
        </div>` : ''}
      </div>
      <div class="hint mt-10">On the iPhone, Safari saves the ZIP in Files → Downloads. Tap it to unzip, tap Select, then Share → Save Images/Videos. A browser cannot write to Photos directly.</div>`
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
      ${A.fmtBytes(r.bytes)} · ${r.quality}${r.parts > 1 ? ' · ' + r.parts + ' ZIP parts' : ''} · ${fmtSpeed(r.bytes, r.ms)}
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
                : `The ZIP is built in this browser and split into 400 MB parts, so a large batch still exports. ${live ? 'Premium can write straight to a folder with no ZIP copy in memory.' : 'You can also write straight to a folder with no ZIP copy in memory.'}`}</div>`
          })}
        </div>

        <div class="stack">
          ${qualityCard()}
          ${laneCard()}
          ${deliveryCard()}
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
      else if (act === 'wifi') await shareOverWifi();
      else if (act === 'usb') await usbCopy();
      else if (act === 'openfolder') await openUsbFolder();
      else if (act === 'copyurl') A.copy(T.share.url);
      else if (act === 'stopshare') await stopShare();
      else if (act === 'downloads') location.hash = '#/downloads';
      else if (act === 'copylink') A.copy(location.origin + location.pathname + '#/transfer');
    };
    if (dz.dataset.bound) return;
    dz.dataset.bound = '1';
  }

  A.register('transfer', { title: 'Media transfer', render: draw });
})();
