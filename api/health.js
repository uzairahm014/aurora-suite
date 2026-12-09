import { json, cors, signerBase, VERSION } from '../lib/util.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return json(res, 405, { error: 'GET only' });

  const base = signerBase();
  let signer = null;
  if (base) {
    try {
      const t0 = Date.now();
      const r = await fetch(base + '/health', { signal: AbortSignal.timeout(4000) });
      if (r.ok) signer = await r.json();
      signer = Object.assign({ reachable: r.ok, latencyMs: Date.now() - t0 }, signer || {});
    } catch (e) {
      signer = { reachable: false, error: e.message };
    }
  }

  json(res, 200, {
    ok: true,
    version: VERSION,
    zsign: !!(signer && signer.zsign),
    signer: signer,
    capabilities: {
      catalog: true,
      ipsw: true,
      proxy: !!base,
      signing: !!(signer && signer.reachable && signer.zsign)
    }
  });
}
