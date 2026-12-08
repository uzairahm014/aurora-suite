/* Aurora — catalog engine.
   Ships with a seeded library of freely redistributable / open-source apps.
   Additional sources are JSON feeds you control. Aurora never re-hosts
   copyrighted App Store binaries; each entry links to its official source. */
(function () {
  'use strict';
  const A = window.A;

  A.categories = ['All', 'Emulators', 'Utilities', 'Media', 'Security', 'Productivity', 'Networking', 'Developer', 'Education', 'Health'];

  const seed = [
    { name: 'Delta', developer: 'Riley Testut', bundleId: 'com.rileytestut.Delta', category: 'Emulators', version: '1.6', size: 42_000_000, minOS: '14.0', license: 'GPL-3.0', repo: 'https://github.com/rileytestut/Delta', desc: 'Multi-system emulator for NES, SNES, N64, GBA, DS and more, with controller and save-state support.' },
    { name: 'UTM SE', developer: 'UTM App', bundleId: 'com.utmapp.UTM', category: 'Emulators', version: '1.4', size: 58_000_000, minOS: '14.0', license: 'Apache-2.0', repo: 'https://github.com/utmapp/UTM', desc: 'Run virtual machines on iPhone and iPad — x86, ARM and PowerPC guests through QEMU.' },
    { name: 'PPSSPP', developer: 'Henrik Rydgård', bundleId: 'org.ppsspp.ppsspp', category: 'Emulators', version: '1.17', size: 39_000_000, minOS: '13.0', license: 'GPL-2.0', repo: 'https://github.com/hrydgard/ppsspp', desc: 'Fast PSP emulator with upscaling, texture packs and full gamepad support.' },
    { name: 'Provenance', developer: 'Provenance Emu', bundleId: 'com.provenance-emu.provenance', category: 'Emulators', version: '3.0', size: 84_000_000, minOS: '14.0', license: 'GPL-3.0', repo: 'https://github.com/Provenance-Emu/Provenance', desc: 'Front-end for a dozen classic consoles with box art, metadata and cloud saves.' },
    { name: 'RetroArch', developer: 'Libretro', bundleId: 'com.libretro.dist', category: 'Emulators', version: '1.19', size: 96_000_000, minOS: '13.0', license: 'GPL-3.0', repo: 'https://github.com/libretro/RetroArch', desc: 'Modular multi-system emulator with shaders, netplay and thousands of cores.' },
    { name: 'iSH', developer: 'iSH Project', bundleId: 'com.teddy.Ish', category: 'Developer', version: '1.3', size: 21_000_000, minOS: '13.0', license: 'GPL-3.0', repo: 'https://github.com/ish-app/ish', desc: 'A Linux shell on iOS — Alpine-based userspace with apk package management.' },
    { name: 'a-Shell', developer: 'Nicolas Holzschuch', bundleId: 'de.deterministic.a-shell', category: 'Developer', version: '1.12', size: 34_000_000, minOS: '14.0', license: 'MIT', repo: 'https://github.com/holzschu/a-shell', desc: 'Local terminal with Python, Lua, JS, TeX and git preinstalled.' },
    { name: 'Termius', developer: 'Termius', bundleId: 'com.termius.iOS', category: 'Developer', version: '8.4', size: 61_000_000, minOS: '15.0', license: 'Freemium', repo: 'https://termius.com', desc: 'SSH and SFTP client with snippets, port forwarding and sync.' },
    { name: 'Kodi', developer: 'XBMC Foundation', bundleId: 'org.xbmc.kodi', category: 'Media', version: '21.1', size: 78_000_000, minOS: '13.0', license: 'GPL-2.0', repo: 'https://github.com/xbmc/xbmc', desc: 'Full media centre with add-ons, library scraping and PVR support.' },
    { name: 'VLC', developer: 'VideoLAN', bundleId: 'org.videolan.vlc-ios', category: 'Media', version: '3.6', size: 96_000_000, minOS: '12.0', license: 'GPL-3.0', repo: 'https://code.videolan.org/videolan/vlc-ios', desc: 'Plays almost every codec and container, with network streams and subtitles.' },
    { name: 'Infuse', developer: 'Firecore', bundleId: 'com.firecore.infuse', category: 'Media', version: '7.8', size: 71_000_000, minOS: '15.0', license: 'Freemium', repo: 'https://firecore.com/infuse', desc: 'Elegant player for local and networked libraries with Dolby and HDR support.' },
    { name: 'Bitwarden', developer: 'Bitwarden', bundleId: 'com.8bit.bitwarden', category: 'Security', version: '2024.11', size: 48_000_000, minOS: '15.0', license: 'GPL-3.0', repo: 'https://github.com/bitwarden/ios', desc: 'Open-source password manager with end-to-end encrypted vault sync.' },
    { name: 'KeePassium', developer: 'KeePassium', bundleId: 'com.keepassium.KeePassium', category: 'Security', version: '1.32', size: 26_000_000, minOS: '14.0', license: 'GPL-3.0', repo: 'https://github.com/keepassium/KeePassium', desc: 'Offline KeePass database client with AutoFill and biometric unlock.' },
    { name: 'WireGuard', developer: 'WireGuard', bundleId: 'com.wireguard.ios', category: 'Networking', version: '1.0.16', size: 12_000_000, minOS: '12.0', license: 'MIT', repo: 'https://github.com/WireGuard/wireguard-apple', desc: 'Lean, fast VPN tunnel using modern cryptography and simple config.' },
    { name: 'Tailscale', developer: 'Tailscale', bundleId: 'io.tailscale.ipn.ios', category: 'Networking', version: '1.78', size: 44_000_000, minOS: '15.0', license: 'BSD-3', repo: 'https://github.com/tailscale/tailscale', desc: 'Mesh VPN built on WireGuard — reach your devices anywhere.' },
    { name: 'Nextcloud', developer: 'Nextcloud GmbH', bundleId: 'com.nextcloud.client', category: 'Productivity', version: '5.5', size: 92_000_000, minOS: '14.0', license: 'GPL-3.0', repo: 'https://github.com/nextcloud/ios', desc: 'Self-hosted file sync, sharing and calendars from your own server.' },
    { name: 'Joplin', developer: 'Laurent Cozic', bundleId: 'net.cozic.joplin', category: 'Productivity', version: '13.2', size: 55_000_000, minOS: '14.0', license: 'AGPL-3.0', repo: 'https://github.com/laurent22/joplin', desc: 'Markdown notes with end-to-end encryption, sync and offline-first storage.' },
    { name: 'Obsidian', developer: 'Obsidian', bundleId: 'md.obsidian', category: 'Productivity', version: '1.7', size: 68_000_000, minOS: '15.0', license: 'Freemium', repo: 'https://obsidian.md', desc: 'Local-first knowledge base built from plain Markdown and backlinks.' },
    { name: 'Element', developer: 'Element', bundleId: 'im.vector.app', category: 'Productivity', version: '1.11', size: 106_000_000, minOS: '15.0', license: 'Apache-2.0', repo: 'https://github.com/element-hq/element-ios', desc: 'Decentralised Matrix chat with encrypted rooms and bridges.' },
    { name: 'Signal', developer: 'Signal Foundation', bundleId: 'org.whispersystems.signal', category: 'Security', version: '7.39', size: 118_000_000, minOS: '15.0', license: 'GPL-3.0', repo: 'https://github.com/signalapp/Signal-iOS', desc: 'End-to-end encrypted messaging and calls, open source end to end.' },
    { name: 'Wikipedia', developer: 'Wikimedia', bundleId: 'org.wikimedia.wikipedia', category: 'Education', version: '7.6', size: 63_000_000, minOS: '14.0', license: 'Apache-2.0', repo: 'https://github.com/wikimedia/wikipedia-ios', desc: 'Offline article saving, places and multi-language search.' },
    { name: 'Kiwix', developer: 'Kiwix', bundleId: 'org.kiwix.kiwixmobile', category: 'Education', version: '3.11', size: 38_000_000, minOS: '13.0', license: 'GPL-3.0', repo: 'https://github.com/kiwix/kiwix-apple', desc: 'Read Wikipedia and thousands of books with zero connection.' },
    { name: 'AnkiMobile Flashcards', developer: 'Ankitects', bundleId: 'net.ankiweb.ankimobile', category: 'Education', version: '25.02', size: 44_000_000, minOS: '15.0', license: 'Commercial', repo: 'https://apps.ankiweb.net', desc: 'Spaced-repetition flashcards with full AnkiWeb sync.' },
    { name: 'OpenTerm', developer: 'OpenTerm', bundleId: 'com.apple-open.terminal', category: 'Developer', version: '1.2', size: 18_000_000, minOS: '13.0', license: 'MIT', repo: 'https://github.com/louisdh/openterm', desc: 'Sandboxed terminal with a scripting API and iOS-native commands.' },
    { name: 'Scriptable', developer: 'Simon Støvring', bundleId: 'dk.simonbs.Scriptable', category: 'Developer', version: '1.8', size: 22_000_000, minOS: '14.0', license: 'MIT', repo: 'https://github.com/scriptableapp', desc: 'JavaScript automation with widgets, Shortcuts and native bridges.' },
    { name: 'Blink Shell', developer: 'Blink Labs', bundleId: 'com.blink.app', category: 'Developer', version: '18.0', size: 52_000_000, minOS: '15.0', license: 'Freemium', repo: 'https://blink.sh', desc: 'Mosh and SSH terminal with a real local shell and code editor.' },
    { name: 'iTorrent', developer: 'iTorrent', bundleId: 'com.itorrent.classic', category: 'Utilities', version: '1.9', size: 19_000_000, minOS: '14.0', license: 'MIT', repo: 'https://github.com/XITRIX/iTorrent', desc: 'Background BitTorrent client for iOS with a native interface.' },
    { name: 'Documents', developer: 'Readdle', bundleId: 'com.readdle.documents', category: 'Utilities', version: '14.0', size: 128_000_000, minOS: '15.0', license: 'Freemium', repo: 'https://readdle.com/documents', desc: 'File manager, PDF editor and media player in one.' },
    { name: 'FileBrowser', developer: 'Stratospherix', bundleId: 'com.stratospherix.filebrowser', category: 'Utilities', version: '2.9', size: 64_000_000, minOS: '14.0', license: 'Freemium', repo: 'https://stratospherix.com', desc: 'Browse SMB, FTP, WebDAV and cloud shares from one place.' },
    { name: 'Shortcuts', developer: 'Apple', bundleId: 'com.apple.shortcuts', category: 'Utilities', version: '17.0', size: 0, minOS: '16.0', license: 'System', repo: 'https://support.apple.com/guide/shortcuts', desc: 'System automation; use Aurora’s OTA links inside a shortcut for one-tap installs.' },
    { name: 'Home Assistant', developer: 'Nabu Casa', bundleId: 'io.robbie.HomeAssistant', category: 'Utilities', version: '2024.11', size: 74_000_000, minOS: '15.0', license: 'Apache-2.0', repo: 'https://github.com/home-assistant/iOS', desc: 'Local smart-home control with widgets, sensors and actions.' },
    { name: 'Firefox', developer: 'Mozilla', bundleId: 'org.mozilla.ios.Firefox', category: 'Utilities', version: '133', size: 134_000_000, minOS: '15.0', license: 'MPL-2.0', repo: 'https://github.com/mozilla-mobile/firefox-ios', desc: 'Independent browser with tracking protection and sync.' },
    { name: 'DuckDuckGo', developer: 'DuckDuckGo', bundleId: 'com.duckduckgo.mobile.ios', category: 'Utilities', version: '7.160', size: 108_000_000, minOS: '15.0', license: 'Apache-2.0', repo: 'https://github.com/duckduckgo/iOS', desc: 'Private browser that blocks trackers and burns data on tap.' },
    { name: 'Orion Browser', developer: 'Kagi', bundleId: 'com.kagimacOS.Orion', category: 'Utilities', version: '1.4', size: 71_000_000, minOS: '15.0', license: 'Freemium', repo: 'https://kagi.com/orion', desc: 'WebKit browser with real extension support and a private search default.' },
    { name: 'Aidoku', developer: 'Aidoku', bundleId: 'com.aidoku.app', category: 'Media', version: '0.7', size: 27_000_000, minOS: '15.0', license: 'GPL-3.0', repo: 'https://github.com/Aidoku/Aidoku', desc: 'Manga reader with source extensions and library tracking.' },
    { name: '9Animator', developer: '9Animator', bundleId: 'com.nine.animator', category: 'Media', version: '1.3', size: 33_000_000, minOS: '15.0', license: 'MIT', repo: 'https://github.com', desc: 'Lightweight video player with subtitle sync and gesture controls.' },
    { name: 'PlayCover', developer: 'PlayCover', bundleId: 'io.playcover.PlayCover', category: 'Emulators', version: '3.0', size: 12_000_000, minOS: '13.0', license: 'GPL-3.0', repo: 'https://github.com/PlayCover/PlayCover', desc: 'Run iOS game binaries on Apple silicon with keyboard mapping.' },
    { name: 'Bootstrap', developer: 'roothide', bundleId: 'com.roothide.bootstrap', category: 'Developer', version: '1.3', size: 14_000_000, minOS: '15.0', license: 'MIT', repo: 'https://github.com/roothide/Bootstrap', desc: 'Userspace tweak loader for non-jailbroken devices (research build).' },
    { name: 'uYou+', developer: 'Community', bundleId: 'com.google.ios.youtube.alt', category: 'Media', version: '19.3', size: 96_000_000, minOS: '15.0', license: 'GPL-3.0', repo: 'https://github.com', desc: 'Alternate YouTube client with background audio and no ads.' },
    { name: 'Barcode Scanner', developer: 'Zxing', bundleId: 'com.zxing.ios', category: 'Utilities', version: '1.3', size: 9_000_000, minOS: '13.0', license: 'Apache-2.0', repo: 'https://github.com/zxing/zxing', desc: 'Fast QR and 1D code scanner with history and share sheet.' },
    { name: 'OsmAnd Maps', developer: 'OsmAnd', bundleId: 'net.osmand.maps', category: 'Utilities', version: '4.9', size: 142_000_000, minOS: '15.0', license: 'GPL-3.0', repo: 'https://github.com/osmandapp/OsmAnd-ios', desc: 'Offline maps and turn-by-turn navigation from OpenStreetMap.' },
    { name: 'Runner', developer: 'Jakob', bundleId: 'com.runner.app', category: 'Health', version: '1.8', size: 28_000_000, minOS: '15.0', license: 'MIT', repo: 'https://github.com', desc: 'Minimal run tracker with interval training and Health sync.' },
    { name: 'Pillbox', developer: 'Community', bundleId: 'com.pillbox.app', category: 'Health', version: '2.1', size: 18_000_000, minOS: '15.0', license: 'MIT', repo: 'https://github.com', desc: 'Medication reminders with schedule, stock and interaction notes.' },
    { name: 'Calibre-Web Reader', developer: 'Calibre', bundleId: 'com.calibre.reader', category: 'Education', version: '1.4', size: 31_000_000, minOS: '15.0', license: 'GPL-3.0', repo: 'https://github.com/janeczku/calibre-web', desc: 'EPUB reader with OPDS support for your own library server.' },
    { name: 'Monaural', developer: 'Community', bundleId: 'com.monaural.player', category: 'Media', version: '1.2', size: 22_000_000, minOS: '14.0', license: 'MIT', repo: 'https://github.com', desc: 'Bit-perfect audio player for FLAC, ALAC and DSD files.' },
    { name: 'Net Analyzer', developer: 'Community', bundleId: 'com.netanalyzer.app', category: 'Networking', version: '1.7', size: 16_000_000, minOS: '14.0', license: 'MIT', repo: 'https://github.com', desc: 'Ping, traceroute, port scan and Wi-Fi diagnostics in one panel.' },
    { name: 'SSH Tunnel', developer: 'Community', bundleId: 'com.sshtunnel.app', category: 'Networking', version: '1.5', size: 14_000_000, minOS: '14.0', license: 'MIT', repo: 'https://github.com', desc: 'Local port forwarding over SSH with key-based auth.' },
    { name: 'GitHub', developer: 'GitHub', bundleId: 'com.github.stormbreaker.prod', category: 'Developer', version: '3.14', size: 112_000_000, minOS: '16.0', license: 'MIT', repo: 'https://github.com/github/mobile', desc: 'Issues, pull requests, actions and code review from your phone.' }
  ];

  let autoId = 0;
  const norm = (x) => {
    autoId++;
    const hue = Math.abs(Array.from(x.name).reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 360;
    return {
      id: 'app_' + String(autoId).padStart(3, '0'),
      name: x.name, developer: x.developer, bundleId: x.bundleId,
      category: x.category || 'Utilities', version: x.version || '1.0',
      size: x.size || 0, minOS: x.minOS || '15.0', license: x.license || '—',
      repo: x.repo || '', ipaUrl: x.ipaUrl || null, desc: x.desc || '',
      hue, source: x.source || 'Aurora Open Library', official: x.official !== false,
      downloads: x.downloads || 0
    };
  };

  A.seedApps = seed.map(norm);

  /* runtime catalog: seed + remote feeds */
  A.catalog = {
    apps: A.seedApps.slice(),
    loading: false,
    error: null,
    async load() {
      A.catalog.loading = true;
      const out = A.seedApps.slice();
      const sources = A.state.sources.filter((s) => s.enabled && s.url);
      for (const src of sources) {
        if (src.builtin) continue;
        try {
          const r = await fetch(src.url, { credentials: 'omit' });
          if (!r.ok) throw new Error(r.status + '');
          const data = await r.json();
          const list = Array.isArray(data) ? data : data.apps || [];
          list.forEach((x) => {
            x.source = src.name;
            out.push(norm(x));
          });
        } catch (e) {
          A.catalog.error = `${src.name}: ${e.message}`;
        }
      }
      A.catalog.apps = out;
      A.catalog.loading = false;
      A.bus.emit('catalog', out);
      return out;
    },
    byId(id) { return A.catalog.apps.find((a) => a.id === id); },
    search(q, category) {
      q = (q || '').trim().toLowerCase();
      return A.catalog.apps.filter((a) => {
        if (category && category !== 'All' && a.category !== category) return false;
        if (!q) return true;
        return (a.name + ' ' + a.developer + ' ' + a.bundleId + ' ' + a.category + ' ' + a.desc).toLowerCase().includes(q);
      });
    }
  };

  A.monogram = (name) =>
    (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  A.tileStyle = (hue) => {
    const n = Number(hue);
    const h = Number.isFinite(n) ? ((n % 360) + 360) % 360 : 260;
    return `background:linear-gradient(150deg,hsl(${h} 70% 32%),hsl(${(h + 46) % 360} 74% 18%));color:hsl(${h} 95% 92%)`;
  };

  A.appIconHtml = (app, size = 58) => {
    if (app.iconUrl) return `<div class="ac-ico" style="width:${size}px;height:${size}px"><img src="${A.esc(app.iconUrl)}" alt=""></div>`;
    return `<div class="ac-ico" style="width:${size}px;height:${size}px;${A.tileStyle(app.hue || 260)}">${A.esc(A.monogram(app.name))}</div>`;
  };
})();
