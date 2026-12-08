/* Aurora — plist parser (XML + binary bplist00). No dependencies. */
(function () {
  'use strict';
  const A = window.A;

  function readLong(dv, off, size) {
    let v = 0;
    for (let i = 0; i < size; i++) v = v * 256 + dv.getUint8(off + i);
    return v;
  }

  function parseBinary(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const len = bytes.length;
    let magic = '';
    for (let i = 0; i < 8; i++) magic += String.fromCharCode(bytes[i]);
    if (magic !== 'bplist00') throw new Error('Not a binary plist');
    const offsetSize = bytes[len - 26];
    const refSize = bytes[len - 25];
    const topObject = readLong(dv, len - 16, 8);
    const offsetTableOffset = readLong(dv, len - 8, 8);
    const cache = new Map();

    const offsetOf = (i) => readLong(dv, offsetTableOffset + i * offsetSize, offsetSize);

    function readLength(off, info) {
      if (info !== 0x0f) return { len: info, start: off + 1 };
      const m = dv.getUint8(off + 1);
      const n = 1 << (m & 0x0f);
      return { len: readLong(dv, off + 2, n), start: off + 2 + n };
    }

    function parseObj(index) {
      if (cache.has(index)) return cache.get(index);
      const off = offsetOf(index);
      if (off >= len) return null;
      const marker = dv.getUint8(off);
      const type = marker >> 4;
      const info = marker & 0x0f;
      let val = null;
      switch (type) {
        case 0x0:
          val = info === 0x8 ? false : info === 0x9 ? true : null;
          break;
        case 0x1: {
          const n = 1 << info;
          val = readLong(dv, off + 1, n);
          break;
        }
        case 0x2: {
          const n = 1 << info;
          val = n === 4 ? dv.getFloat32(off + 1) : dv.getFloat64(off + 1);
          break;
        }
        case 0x3:
          val = new Date((dv.getFloat64(off + 1) + 978307200) * 1000);
          break;
        case 0x4: {
          const r = readLength(off, info);
          val = bytes.slice(r.start, r.start + r.len);
          break;
        }
        case 0x5: {
          const r = readLength(off, info);
          let s = '';
          for (let i = 0; i < r.len; i++) s += String.fromCharCode(dv.getUint8(r.start + i));
          val = s;
          break;
        }
        case 0x6: {
          const r = readLength(off, info);
          let s = '';
          for (let i = 0; i < r.len; i++) s += String.fromCharCode(dv.getUint16(r.start + i * 2));
          val = s;
          break;
        }
        case 0x8:
          val = readLong(dv, off + 1, info + 1);
          break;
        case 0xa:
        case 0xc: {
          const r = readLength(off, info);
          const arr = [];
          val = arr;
          for (let i = 0; i < r.len; i++) arr.push(parseObj(readLong(dv, r.start + i * refSize, refSize)));
          break;
        }
        case 0xd: {
          const r = readLength(off, info);
          const obj = {};
          val = obj;
          for (let i = 0; i < r.len; i++) {
            const k = parseObj(readLong(dv, r.start + i * refSize, refSize));
            const v = parseObj(readLong(dv, r.start + (r.len + i) * refSize, refSize));
            obj[String(k)] = v;
          }
          break;
        }
        default:
          val = null;
      }
      cache.set(index, val);
      return val;
    }

    return parseObj(topObject);
  }

  function nodeVal(node) {
    const tag = node.tagName;
    if (tag === 'dict') {
      const out = {};
      const kids = Array.from(node.children);
      for (let i = 0; i < kids.length; i += 2) {
        if (kids[i].tagName !== 'key') continue;
        out[kids[i].textContent] = nodeVal(kids[i + 1]);
      }
      return out;
    }
    if (tag === 'array') return Array.from(node.children).map(nodeVal);
    if (tag === 'string' || tag === 'key') return node.textContent;
    if (tag === 'integer') return parseInt(node.textContent, 10);
    if (tag === 'real') return parseFloat(node.textContent);
    if (tag === 'true') return true;
    if (tag === 'false') return false;
    if (tag === 'data') return node.textContent.trim();
    if (tag === 'date') return node.textContent.trim();
    return node.textContent;
  }

  function parseXML(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const err = doc.querySelector('parsererror');
    if (err) throw new Error('Malformed plist XML');
    const root = doc.documentElement;
    const top = root.tagName === 'plist' ? root.firstElementChild : root;
    if (!top) throw new Error('Empty plist');
    return nodeVal(top);
  }

  A.plist = {
    parse(input) {
      if (typeof input === 'string') return parseXML(input);
      const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
      let head = '';
      for (let i = 0; i < Math.min(8, bytes.length); i++) head += String.fromCharCode(bytes[i]);
      if (head === 'bplist00') return parseBinary(bytes);
      const dec = new TextDecoder('utf-8', { fatal: false });
      return parseXML(dec.decode(bytes));
    },
    parseXML,
    parseBinary
  };
})();
