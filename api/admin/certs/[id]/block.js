import { cors, json, proxy, signerBase, checkAdmin } from '../../../../lib/util.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!checkAdmin(req)) {
    res.setHeader('www-authenticate', 'Basic realm="Aurora Admin"');
    return json(res, 401, { error: 'Admin credentials required' });
  }
  if (!signerBase()) return json(res, 503, { error: 'Signer not configured', code: 'SIGNER_REQUIRED' });
  const id = req.query?.id || (req.url.split('/').slice(-2)[0] || '');
  try {
    await proxy(req, res, '/admin/certs/' + encodeURIComponent(id) + '/block');
  } catch (e) {
    json(res, 502, { error: 'Signer unreachable: ' + e.message });
  }
}
