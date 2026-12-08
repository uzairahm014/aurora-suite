import { cors, json, proxy, signerBase, VERSION } from '../lib/util.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method === 'GET') {
    if (!signerBase()) {
      return json(res, 200, {
        certs: [],
        version: VERSION,
        note: 'No signer attached. Upload certificates in the app; they stay in the browser vault until a signer is configured.'
      });
    }
    try { return await proxy(req, res, '/certs'); }
    catch (e) { return json(res, 502, { error: 'Signer unreachable: ' + e.message, certs: [] }); }
  }
  if (req.method === 'POST') {
    if (!signerBase()) return json(res, 503, { error: 'Signer not configured', code: 'SIGNER_REQUIRED' });
    try { return await proxy(req, res, '/certs'); }
    catch (e) { return json(res, 502, { error: 'Signer unreachable: ' + e.message }); }
  }
  json(res, 405, { error: 'GET or POST only' });
}
