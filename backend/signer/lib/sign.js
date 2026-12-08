import AdmZip from 'adm-zip';
import plist from 'plist';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';

const run = promisify(execFile);

export function zsignPath() {
  return process.env.ZSIGN_PATH || 'zsign';
}

export async function hasZsign() {
  try {
    await run(zsignPath(), ['-v'], { timeout: 5000 });
    return true;
  } catch (e) {
    return e.code !== 'ENOENT';
  }
}

function readInfo(ipaPath) {
  const zip = new AdmZip(ipaPath);
  const entry = zip.getEntries().find((e) => /^Payload\/[^/]+\.app\/Info\.plist$/.test(e.entryName));
  if (!entry) throw new Error('IPA has no Payload/*.app/Info.plist');
  return { zip, entry, info: plist.parse(zip.readAsText(entry)) };
}

/**
 * Signs an IPA with zsign.
 * Icon replacement, bundle id and display name are delegated to zsign's own
 * flags (`-I`, `-b`, `-n`) — the upstream implementation fixes up Info.plist
 * and clears CFBundleIconName so the new icon actually takes effect.
 */
export async function signIpa(opts) {
  const { ipaPath, p12Path, provPath, password = '', bundleId, displayName, iconPath, outIpa, onStage } = opts;
  const stage = (name, pct) => onStage && onStage(name, pct);

  stage('Validating archive', 10);
  const { info } = readInfo(ipaPath);

  const originalBundleId = info.CFBundleIdentifier || '';
  const version = info.CFBundleShortVersionString || info.CFBundleVersion || '1.0';
  const title = displayName || info.CFBundleDisplayName || info.CFBundleName || 'Application';

  if (iconPath) {
    stage('Applying icon', 24);
    const iconBuf = await fs.readFile(iconPath);
    if (iconBuf.length > 4 * 1024 * 1024) throw new Error('Icon must be under 4 MB');
  }

  stage('Codesigning Mach-O', 55);
  const args = ['-k', p12Path, '-m', provPath, '-o', outIpa, ipaPath];
  if (password) args.push('-p', password);
  if (bundleId) args.push('-b', bundleId);
  if (displayName) args.push('-n', displayName);
  if (iconPath) args.push('-I', iconPath);

  let stderr = '';
  try {
    const out = await run(zsignPath(), args, { timeout: 8 * 60 * 1000, maxBuffer: 8 * 1024 * 1024 });
    stderr = out.stderr || '';
  } catch (e) {
    const msg = (e.stderr || e.message || '').toString().slice(0, 900);
    if (e.code === 'ENOENT') throw new Error('zsign is not installed in this container. Rebuild the image with the provided Dockerfile.');
    throw new Error('zsign failed: ' + msg);
  }

  stage('Verifying signature', 88);
  const stat = await fs.stat(outIpa).catch(() => null);
  if (!stat || stat.size < 1024) throw new Error('zsign produced no output. ' + stderr.slice(0, 400));

  stage('Packaging', 95);
  return {
    bundleId: bundleId || originalBundleId,
    version,
    title,
    size: stat.size,
    log: stderr.slice(0, 2000)
  };
}

export async function inspectIpa(ipaPath) {
  const { info } = readInfo(ipaPath);
  return {
    bundleId: info.CFBundleIdentifier,
    version: info.CFBundleShortVersionString || info.CFBundleVersion,
    title: info.CFBundleDisplayName || info.CFBundleName,
    minOS: info.MinimumOSVersion
  };
}
