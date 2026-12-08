import { cors, json, proxy, signerBase, checkAdmin } from '../../lib/util.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (!checkAdmin(req)) {
    res.setHeader('www-authenticate', 'Basic realm="Aurora Admin"');
    return json(res, 401, { error: 'Admin credentials required' });
  }
  if (!signerBase()) return json(res, 503, { error: 'Signer not configured', code: 'SIGNER_REQUIRED' });
  try {
    await proxy(req, res, '/admin/certs');
  } catch (e) {
    json(res, 502, { error: 'Signer unreachable: ' + e.message });
  }
}
