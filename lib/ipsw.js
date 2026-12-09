/* Aurora — IPSW metadata helpers shared by the API and the build script.
   Metadata comes from ipsw.me; the firmware files stay on Apple's CDN. */

export const IPSW_SOURCE = 'https://api.ipsw.me/v4';

/* Every iPhone up to and including iPhone X. */
export const IPSW_DEVICE_IDS = [
  'iPhone1,1', 'iPhone1,2', 'iPhone2,1',
  'iPhone3,1', 'iPhone3,2', 'iPhone3,3',
  'iPhone4,1',
  'iPhone5,1', 'iPhone5,2', 'iPhone5,3', 'iPhone5,4',
  'iPhone6,1', 'iPhone6,2',
  'iPhone7,1', 'iPhone7,2',
  'iPhone8,1', 'iPhone8,2', 'iPhone8,4',
  'iPhone9,1', 'iPhone9,3', 'iPhone9,2', 'iPhone9,4',
  'iPhone10,1', 'iPhone10,4', 'iPhone10,2', 'iPhone10,5',
  'iPhone10,3', 'iPhone10,6'
];

const DEVICE_ORDER = new Map(IPSW_DEVICE_IDS.map((id, i) => [id, i]));

export function isIpswDevice(id) {
  return typeof id === 'string' && DEVICE_ORDER.has(id);
}

export function normalizeFirmware(fw) {
  return {
    v: String(fw.version || ''),
    b: String(fw.buildid || ''),
    s: Number(fw.filesize || 0),
    h: String(fw.sha256sum || ''),
    u: String(fw.url || ''),
    d: String(fw.releasedate || '').slice(0, 10),
    g: fw.signed === true
  };
}

export function sortFirmwares(list) {
  return list.sort((a, b) => {
    const pa = a.v.split('.').map(Number), pb = b.v.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pb[i] || 0) - (pa[i] || 0);
      if (diff) return diff;
    }
    return String(b.d).localeCompare(String(a.d));
  });
}

export function normalizeIpswDevice(d) {
  const firmwares = sortFirmwares((d.firmwares || []).filter((f) => f && f.url && f.version).map(normalizeFirmware));
  return {
    id: String(d.identifier || ''),
    name: String(d.name || d.identifier || ''),
    firmwares,
    totals: {
      firmwares: firmwares.length,
      signed: firmwares.filter((f) => f.g).length,
      latest: firmwares[0] ? firmwares[0].v : null,
      latestSigned: firmwares.find((f) => f.g) || null
    }
  };
}

export function sortDevices(list) {
  return list.sort((a, b) => (DEVICE_ORDER.get(a.id) ?? 999) - (DEVICE_ORDER.get(b.id) ?? 999));
}

export async function fetchIpswJson(url, timeout = 9000) {
  const r = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'Aurora/2.0 (+https://github.com/uzairahm014/aurora-suite)' },
    signal: AbortSignal.timeout(timeout)
  });
  if (!r.ok) throw new Error(`ipsw.me returned ${r.status}`);
  return r.json();
}
