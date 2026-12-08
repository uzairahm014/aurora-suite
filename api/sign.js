import { cors, json, proxy, signerBase } from '../lib/util.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (!signerBase()) {
    return json(res, 503, {
      error: 'Signing requires the Aurora signer (zsign). Deploy signer/ and set SIGNER_URL, or point the frontend directly at the signer.',
      code: 'SIGNER_REQUIRED'
    });
  }
  try {
    await proxy(req, res, '/sign');
  } catch (e) {
    json(res, 502, { error: 'Signer request failed: ' + e.message });
  }
}
