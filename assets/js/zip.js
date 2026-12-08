/* Aurora — zero-dependency ZIP reader + IPA inspection.
   Supports stored (0) and deflate (8) entries. No zip64 (IPAs < 4 GB). */
(function () {
  'use strict';
  const A = window.A;
  const dec = new TextDecoder('utf-8');
  const MAX_BYTES = 1024 * 1024 * 1024; // 1 GB safety cap

  async function open(file) {
    if (file.size > MAX_BYTES) throw new Error('File is larger than 1 GB');
    const buf = new Uint8Array(await file.arrayBuffer());
    const dv = new DataView(buf.buffer);
    let eocd = -1;
    const floor = Math.max(0, buf.length - 66000);
    for (let i = buf.length - 22; i >= floor; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Not a valid ZIP archive');
    const count = dv.getUint16(eocd + 10, true);
    const cdOffset = dv.getUint32(eocd + 16, true);
    if (cdOffset >= buf.length) throw new Error('Corrupt ZIP directory');
    let p = cdOffset;
    const entries = [];
    const index = new Map();
    for (let i = 0; i < count; i++) {
      if (p + 46 > buf.length || dv.getUint32(p, true) !== 0x02014b50) break;
      const flags = dv.getUint16(p + 8, true);
      const method = dv.getUint16(p + 10, true);
      const crc = dv.getUint32(p + 16, true);
      const csize = dv.getUint32(p + 20, true);
      const usize = dv.getUint32(p + 24, true);
      const nameLen = dv.getUint16(p + 28, true);
      const extraLen = dv.getUint16(p + 30, true);
      const commentLen = dv.getUint16(p + 32, true);
      const localOffset = dv.getUint32(p + 42, true);
      const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
      const entry = { name, method, csize, usize, crc, localOffset, encrypted: !!(flags & 1), isDir: name.endsWith('/') };
      entries.push(entry);
      index.set(name, entry);
      p += 46 + nameLen + extraLen + commentLen;
    }
    if (!entries.length) throw new Error('ZIP has no entries');

    async function read(entryOrName) {
      const e = typeof entryOrName === 'string' ? index.get(entryOrName) : entryOrName;
      if (!e) throw new Error('Entry not found');
      if (e.encrypted) throw new Error('Encrypted entries are not supported');
      const lh = e.localOffset;
      if (lh + 30 > buf.length || dv.getUint32(lh, true) !== 0x04034b50) throw new Error('Bad local header for ' + e.name);
      const nameLen = dv.getUint16(lh + 26, true);
      const extraLen = dv.getUint16(lh + 28, true);
      const start = lh + 30 + nameLen + extraLen;
      const data = buf.subarray(start, start + e.csize);
      if (e.method === 0) return data.slice();
      if (e.method !== 8) throw new Error('Unsupported compression method ' + e.method);
      if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot decompress ZIP entries');
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }

    return { entries, index, read, file, raw: buf };
  }

  /* ---------- IPA metadata ---------- */
  async function inspectIpa(file, onStep) {
    const step = (s) => onStep && onStep(s);
    step('Reading archive');
    const z = await open(file);
    let infoEntry = z.entries.find((e) => /^Payload\/[^/]+\.app\/Info\.plist$/i.test(e.name));
    if (!infoEntry) {
      // Maybe it's a raw .app zipped differently
      const alt = z.entries.find((e) => /Info\.plist$/i.test(e.name) && !/Watch\//.test(e.name));
      if (!alt) throw new Error('No Payload/*.app/Info.plist — this is not an iOS .ipa');
      infoEntry = alt;
    }
    step('Parsing Info.plist');
    const plist = A.plist.parse(await z.read(infoEntry));
    const appDir = infoEntry.name.replace(/Info\.plist$/i, '');

    let iconUrl = null;
    const pngs = z.entries
      .filter((e) => !e.isDir && /\.png$/i.test(e.name) && (e.name.startsWith(appDir) || /^iTunesArtwork$/i.test(e.name)))
      .sort((a, b) => b.usize - a.usize);
    const iconEntries = pngs.filter((e) => /icon|appicon|itunesartwork/i.test(e.name));
    const chosen = iconEntries[0] || pngs[0];
    if (chosen) {
      try {
        step('Extracting icon');
        const bytes = await z.read(chosen);
        iconUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
      } catch (e) { /* icon optional */ }
    }

    return {
      name: plist.CFBundleDisplayName || plist.CFBundleName || file.name.replace(/\.ipa$/i, ''),
      bundleId: plist.CFBundleIdentifier || '—',
      version: plist.CFBundleShortVersionString || plist.CFBundleVersion || '—',
      build: plist.CFBundleVersion || '—',
      minOS: plist.MinimumOSVersion || '—',
      platform: plist.CFBundleSupportedPlatforms || [],
      executable: plist.CFBundleExecutable || '—',
      deviceFamily: plist.UIDeviceFamily || [],
      iconUrl,
      size: file.size,
      entryCount: z.entries.length,
      fileName: file.name,
      appDir
    };
  }

  /* ---------- Icon bone: square PNG via canvas ---------- */
  async function readImageMeta(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error('Could not decode image'));
        i.src = url;
      });
      return { img, url, width: img.naturalWidth, height: img.naturalHeight };
    } catch (e) { URL.revokeObjectURL(url); throw e; }
  }

  async function squareIcon(file, size = 1024) {
    const { img, url } = await readImageMeta(file);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - s) / 2;
    const sy = (img.naturalHeight - s) / 2;
    ctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
    URL.revokeObjectURL(url);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    return { blob, url: URL.createObjectURL(blob), size };
  }

  A.zip = { open, inspectIpa, readImageMeta, squareIcon };
})();
