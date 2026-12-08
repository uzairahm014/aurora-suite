import dns from 'node:dns/promises';
import net from 'node:net';

/** Rejects loopback, RFC1918, CGNAT, link-local and IPv6 ULA ranges. */
export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  const v = String(ip).toLowerCase();
  if (v === '::1' || v === '::') return true;
  if (v.startsWith('fe80') || v.startsWith('fc') || v.startsWith('fd')) return true;
  if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7));
  return false;
}

export async function assertPublicUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('Invalid URL'); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('Only http(s) URLs are allowed');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || /\.(local|internal|localhost)$/i.test(host)) {
    throw new Error('Refusing to fetch a private host');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Refusing to fetch a private address');
    return u;
  }
  const addrs = await dns.lookup(host, { all: true, verbatim: true });
  if (!addrs.length) throw new Error('Host did not resolve');
  for (const a of addrs) if (isPrivateIp(a.address)) throw new Error('Refusing to fetch a private address');
  return u;
}

/** Fetches a URL, validating every redirect hop against the guard. */
export async function fetchPublic(url, maxHops = 3) {
  let current = url;
  for (let i = 0; i <= maxHops; i++) {
    const u = await assertPublicUrl(current);
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(90000) });
    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.get('location');
      if (!loc) throw new Error('Redirect without a location header');
      current = new URL(loc, u).toString();
      continue;
    }
    return r;
  }
  throw new Error('Too many redirects');
}
