/* Creates test-fixtures/Sample.ipa so the ZIP + plist pipeline can be verified. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'backend/signer/package.json'));
const AdmZip = require('adm-zip');

const root = process.cwd();
const out = path.join(root, 'test-fixtures');
fs.mkdirSync(out, { recursive: true });

const info = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleIdentifier</key><string>com.aurora.sample</string>
  <key>CFBundleName</key><string>Sample</string>
  <key>CFBundleDisplayName</key><string>Aurora Sample</string>
  <key>CFBundleShortVersionString</key><string>2.3.1</string>
  <key>CFBundleVersion</key><string>231</string>
  <key>CFBundleExecutable</key><string>Sample</string>
  <key>MinimumOSVersion</key><string>15.0</string>
  <key>CFBundleSupportedPlatforms</key><array><string>iPhoneOS</string></array>
  <key>UIDeviceFamily</key><array><integer>1</integer><integer>2</integer></array>
</dict>
</plist>`;

// 16x16 RGBA PNG (valid, tiny) so icon extraction can be exercised.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');

const zip = new AdmZip();
zip.addFile('Payload/Sample.app/Info.plist', Buffer.from(info));
zip.addFile('Payload/Sample.app/Sample', Buffer.from('#!/bin/sh\necho sample\n'));
zip.addFile('Payload/Sample.app/AppIcon60x60@2x.png', png);
zip.addFile('Payload/Sample.app/Assets.car', Buffer.from('fake-asset-catalog'));
zip.addFile('Payload/Sample.app/en.lproj/Localizable.strings', Buffer.from('"hello" = "Hello";\n'));
zip.writeZip(path.join(out, 'Sample.ipa'));
console.log('fixture →', path.join('test-fixtures', 'Sample.ipa'));
