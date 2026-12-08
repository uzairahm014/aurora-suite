import { cors, json, proxy } from '../../lib/util.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const id = req.query?.id || (req.url.split('/').pop() || '').split('?')[0];
  try {
    await proxy(req, res, '/manifest/' + encodeURIComponent(id));
  } catch (e) {
    json(res, 502, { error: 'Manifest unavailable: ' + e.message });
  }
}
