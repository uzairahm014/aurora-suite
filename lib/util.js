/* Aurora API — shared helpers */
export const VERSION = '2.0.0';

export function signerBase() {
  return (process.env.SIGNER_URL || '').replace(/\/+$/, '');
}

export function json(res, code, body) {
  res.statusCode = code;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  if (!res.hasHeader('cache-control')) res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}

export function cors(req, res) {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-methods', 'GET,POST,OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type,x-aurora-admin,authorization');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

export async function readBody(req, limit = 4 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('Payload too large for the serverless proxy — upload directly to the signer');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function adminCreds() {
  const user = process.env.ADMIN_USER || 'admin1234';
  // Fail closed in production: the default password only exists for local use.
  const pass = process.env.ADMIN_PASS || (process.env.NODE_ENV === 'production' ? null : '1234');
  return { user, pass };
}

export function checkAdmin(req) {
  const { user, pass } = adminCreds();
  if (!pass) return false;
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return false;
  const [u, p] = Buffer.from(header.slice(6), 'base64').toString('utf8').split(':');
  return u === user && p === pass;
}

export async function proxy(req, res, path, opts = {}) {
  const base = signerBase();
  if (!base) {
    json(res, 503, {
      error: 'No signer configured. Set SIGNER_URL to your Aurora signer, or point the frontend directly at it.',
      code: 'NO_SIGNER'
    });
    return;
  }
  const headers = {};
  if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (process.env.SIGNER_TOKEN) headers['x-aurora-token'] = process.env.SIGNER_TOKEN;

  let body;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = opts.body !== undefined ? opts.body : await readBody(req);
  }
  const upstream = await fetch(base + path, { method: req.method, headers, body, redirect: 'manual' });
  const type = upstream.headers.get('content-type') || 'application/json';
  const buf = Buffer.from(await upstream.arrayBuffer());
  res.statusCode = upstream.status;
  res.setHeader('content-type', type);
  res.setHeader('cache-control', 'no-store');
  if (upstream.headers.get('content-disposition')) res.setHeader('content-disposition', upstream.headers.get('content-disposition'));
  res.end(buf);
}
