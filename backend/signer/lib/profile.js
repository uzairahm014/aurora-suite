import plist from 'plist';

/* A .mobileprovision is a CMS envelope containing an XML plist. */
export function parseProfile(buf) {
  const text = Buffer.from(buf).toString('latin1');
  const start = text.indexOf('<?xml');
  const end = text.lastIndexOf('</plist>');
  if (start < 0 || end < 0) throw new Error('Provisioning profile does not contain a plist');
  const xml = text.slice(start, end + 8);
  const p = plist.parse(xml);
  const ent = p.Entitlements || {};
  const team = (p.TeamIdentifier && p.TeamIdentifier[0]) || String(ent['application-identifier'] || '').split('.')[0];
  return {
    name: p.Name || 'Provisioning profile',
    teamId: team || '—',
    appId: ent['application-identifier'] || '',
    expiresAt: p.ExpirationDate ? new Date(p.ExpirationDate).toISOString() : null,
    createdAt: p.CreationDate ? new Date(p.CreationDate).toISOString() : null,
    devices: (p.ProvisionedDevices || []).length,
    enterprise: p.ProvisionsAllDevices === true,
    platforms: p.Platform || [],
    getTaskAllow: ent['get-task-allow'] === true
  };
}
