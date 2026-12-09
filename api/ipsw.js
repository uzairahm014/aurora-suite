import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { json, cors } from '../lib/util.js';
import {
  IPSW_DEVICE_IDS, IPSW_SOURCE, isIpswDevice,
  normalizeIpswDevice, sortDevices, fetchIpswJson
} from '../lib/ipsw.js';

const SNAPSHOT_FILE = fileURLToPath(new URL('../catalog/ipsw.json', import.meta.url));
const TTL = 10 * 60 * 1000;
const cache = new Map();

function snapshot() {
  try { return JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8')); }
  catch (e) { return null; }
}

function send(res, code, body, maxAge) {
  if (maxAge) res.setHeader('cache-control', `public, s-maxage=${maxAge}, stale-while-revalidate=3600`);
  return json(res, code, body);
}

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return json(res, 405, { error: 'GET only' });

  const url = new URL(req.url, 'http://localhost');
  const deviceId = (url.searchParams.get('device') || '').trim();
  const wantsDevices = url.searchParams.get('devices') === '1';

  if (!deviceId && !wantsDevices) {
    return send(res, 200, {
      ok: true,
      source: IPSW_SOURCE,
      devices: IPSW_DEVICE_IDS,
      usage: {
        devices: '/api/ipsw?devices=1',
        device: '/api/ipsw?device=iPhone10,3'
      },
      note: 'Metadata only. IPSW files download from Apple. Signed means Apple still allows that build to install.'
    }, 3600);
  }

  if (deviceId && !isIpswDevice(deviceId)) {
    return json(res, 400, { error: 'Unknown iPhone identifier. This API covers iPhone 2G through iPhone X.' });
  }

  try {
    if (wantsDevices) {
      const hit = cache.get('devices');
      if (hit && Date.now() - hit.at < TTL) {
        res.setHeader('x-aurora-cache', 'hit');
        return send(res, 200, hit.body, 600);
      }
      const raw = await fetchIpswJson(`${IPSW_SOURCE}/devices?type=iPhone`);
      const devices = sortDevices((raw || [])
        .filter((d) => isIpswDevice(d.identifier))
        .map((d) => ({ id: d.identifier, name: d.name || d.identifier })));
      const body = { ok: true, source: 'ipsw.me', fetchedAt: new Date().toISOString(), devices, totals: { devices: devices.length } };
      cache.set('devices', { at: Date.now(), body });
      return send(res, 200, body, 600);
    }

    const key = 'd:' + deviceId;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL) {
      res.setHeader('x-aurora-cache', 'hit');
      return send(res, 200, hit.body, 600);
    }

    const raw = await fetchIpswJson(`${IPSW_SOURCE}/device/${encodeURIComponent(deviceId)}?type=ipsw`);
    const body = {
      ok: true,
      source: 'ipsw.me',
      fetchedAt: new Date().toISOString(),
      device: normalizeIpswDevice(raw)
    };
    cache.set(key, { at: Date.now(), body });
    return send(res, 200, body, 600);
  } catch (e) {
    const snap = snapshot();
    if (snap) {
      if (wantsDevices) {
        const devices = sortDevices((snap.devices || []).map((d) => ({ id: d.id, name: d.name })));
        return send(res, 200, {
          ok: true, stale: true, source: 'snapshot', generatedAt: snap.generatedAt,
          devices, totals: { devices: devices.length },
          note: 'ipsw.me is unreachable. This is the bundled snapshot; signing status may have changed.'
        }, 60);
      }
      const found = (snap.devices || []).find((d) => d.id === deviceId);
      if (found) {
        return send(res, 200, {
          ok: true, stale: true, source: 'snapshot', generatedAt: snap.generatedAt,
          device: {
            id: found.id, name: found.name, firmwares: found.firmwares || [],
            totals: {
              firmwares: (found.firmwares || []).length,
              signed: (found.firmwares || []).filter((f) => f.g).length,
              latest: found.firmwares?.[0]?.v || null,
              latestSigned: (found.firmwares || []).find((f) => f.g) || null
            }
          },
          note: 'ipsw.me is unreachable. This is the bundled snapshot; signing status may have changed.'
        }, 60);
      }
    }
    return json(res, 502, {
      error: 'The Apple firmware index is unreachable right now.',
      detail: e.message,
      code: 'IPSW_UPSTREAM'
    });
  }
}
