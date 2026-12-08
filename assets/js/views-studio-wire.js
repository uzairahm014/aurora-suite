/* Aurora Studio — interaction wiring for the editor tabs. */
(function () {
  'use strict';
  const A = window.A;
  const E = A.studioEngine;
  const S = () => E.st();
  const V = A.studioViews;

  const APPS = ['Mail', 'Maps', 'Music', 'Photos', 'Notes', 'Files', 'Clock', 'Camera', 'Wallet', 'Health', 'Shortcuts', 'Settings'];

  V.wire = function (host) {
    if (A._studioTimer) { clearInterval(A._studioTimer); A._studioTimer = null; }
    const is = (sel) => host.querySelector(sel);
    /* Attach to the body node, which is rebuilt on every render, so listeners
       never stack up across tab switches. */
    const root = host.querySelector('#studio-body') || host;

    /* ---- paint the editors ---- */
    const lock = is('canvas[data-lock]');
    if (lock) requestAnimationFrame(() => paintLock(lock));
    const home = is('canvas[data-home]');
    if (home) requestAnimationFrame(() => paintHome(home));

    const wg = is('canvas[data-widget]');
    if (wg) {
      const paint = () => V.drawWidget(wg, Object.assign({}, S().widget), A._widgetData);
      requestAnimationFrame(paint);
      A._studioTimer = setInterval(paint, 1000);
      if (S().widget.id === 'weather') loadWeather();
      if (S().widget.id === 'battery') loadBattery();
    }
    const gen = is('canvas[data-gen]');
    if (gen && A._studioGen) requestAnimationFrame(() => E.play(gen, () => ({ effect: A._studioGen.wallpaper, palette: A._studioGen.palette, speed: 0.8, depth: true })));
    const gen2 = is('canvas[data-studio-gen]');
    if (gen2 && A._studioGen) requestAnimationFrame(() => E.render(gen2, { effect: A._studioGen.wallpaper, palette: A._studioGen.palette, speed: 0.6, depth: true }, 900));

    /* usage */
    const usage = is('[data-usage]');
    if (usage && navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then((e) => { usage.textContent = ((e.usage || 0) / 1048576).toFixed(1) + ' MB'; }).catch(() => { usage.textContent = 'n/a'; });
    }

    /* ---- click ---- */
    root.addEventListener('click', (e) => {
      const t = e.target;

      if (t.closest('[data-act="only-compatible"]')) { A._tweakOnly = !A._tweakOnly; A.refresh(); return; }
      const tc = t.closest('[data-tcat]');
      if (tc) { A._tweakCat = tc.dataset.tcat; A.refresh(); return; }
      const tw = t.closest('.tweak-card[data-tweak]');
      if (tw && !t.closest('[data-act="only-compatible"]')) { V.tweakSheet(tw.dataset.tweak); return; }

      const fc = t.closest('[data-fcat]');
      if (fc) { A._fontCat = fc.dataset.fcat; A.refresh(); return; }
      const sf = t.closest('[data-setfont]');
      if (sf) { S().font.family = sf.dataset.setfont; A.save(); A.refresh(); A.toast('Type set to ' + sf.dataset.setfont, 'ok'); return; }
      const uf = t.closest('[data-usefont]');
      if (uf) { S().font.family = uf.dataset.usefont; A.save(); A.refresh(); return; }
      if (t.closest('[data-act="export-css"]')) { exportCss(); return; }
      if (t.closest('[data-act="save-pair"]')) { savePair(); return; }

      const wid = t.closest('[data-widget-id]');
      if (wid) { S().widget.id = wid.dataset.widgetId; A.save(); A.refresh(); return; }
      const ws = t.closest('[data-wsize]');
      if (ws) { S().widget.size = ws.dataset.wsize; A.save(); A.refresh(); return; }
      const wst = t.closest('[data-wstyle]');
      if (wst) { S().widget.style = wst.dataset.wstyle; A.save(); A.refresh(); return; }
      if (t.closest('[data-act="weather"]')) { loadWeather(true); return; }
      if (t.closest('[data-act="widget-export"]')) { exportWidget(); return; }
      if (t.closest('[data-act="widget-fps"]')) { testFps(); return; }

      const pill = t.closest('[data-pill]');
      if (pill) {
        const s2 = S();
        s2.pills = s2.pills || ['Weather', 'Battery'];
        const i = s2.pills.indexOf(pill.dataset.pill);
        i >= 0 ? s2.pills.splice(i, 1) : s2.pills.push(pill.dataset.pill);
        A.save();
        A.refresh();
        return;
      }
      const ds = t.closest('[data-delsched]');
      if (ds) {
        S().schedules.splice(+ds.dataset.delsched, 1);
        A.save();
        const list = document.querySelector('[data-schedlist]');
        if (list && V.scheduleList) list.innerHTML = V.scheduleList();
        return;
      }
      if (t.closest('[data-act="lock-export"]')) { exportLock(); return; }
      if (t.closest('[data-act="home-export"]')) { exportHome(); return; }
      if (t.closest('[data-act="pack-download"]')) { downloadPack(); return; }
      if (t.closest('[data-act="save-theme"]')) { saveTheme(); return; }

      if (t.closest('[data-act="generate"]')) { generate(); return; }
      const ex = t.closest('[data-example]');
      if (ex) { A._studioPrompt = ex.dataset.example; A.refresh(); return; }
      if (t.closest('[data-act="apply-gen"]')) { applyGen(); return; }
      if (t.closest('[data-act="save-gen"]')) { saveGen(); return; }
      if (t.closest('[data-act="export-gen"]')) { exportGen(); return; }
      if (t.closest('[data-act="doc"]')) { diagnose(); return; }

      const pt = t.closest('[data-ptoggle]');
      if (pt) { const k = pt.dataset.ptoggle; if (k === 'timeReactive') S().wallpaper.timeReactive = !S().wallpaper.timeReactive; else S()[k] = !S()[k]; A.save(); A.refresh(); return; }
      if (t.closest('[data-act="export-all"]')) { exportAllLocal(); return; }
      if (t.closest('[data-act="reset-studio"]')) { resetStudio(); return; }
      if (t.closest('[data-act="export-plan"]')) { V.exportPlan(); return; }
      const auto = t.closest('[data-automation]');
      if (auto) { V.addAutomation(auto.dataset.automation); return; }
      const dp = t.closest('[data-delpair]');
      if (dp) { S().pairs.splice(+dp.dataset.delpair, 1); A.save(); A.refresh(); return; }
      const snd = t.closest('[data-sound]');
      if (snd) { V.playSound(snd.dataset.sound); return; }
      const hap = t.closest('[data-haptic]');
      if (hap) { V.haptic(hap.dataset.haptic); return; }
      if (t.closest('[data-act="copy-steps"]')) { V.copySteps(); return; }
      if (t.closest('[data-act="cloud-auth"]')) { V.cloudAuth(); return; }
      if (t.closest('[data-act="cloud-publish"]')) { V.cloudPublish(); return; }
      if (t.closest('[data-act="cloud-pull"]')) { V.cloudPull(); return; }
      if (t.closest('[data-go]')) { A.go(t.closest('[data-go]').dataset.go); return; }

      /* clock animated redraw after colour change */
      const cl = t.closest('[data-clock]');
      if (cl && cl.tagName === 'SELECT') { S().clock[cl.dataset.clock] = cl.value; A.save(); const c = is('canvas[data-lock]'); if (c) paintLock(c); }
    });

    /* ---- input ---- */
    root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches('[data-tsearch]')) { A._tweakSearch = t.value; clearTimeout(A._twT); A._twT = setTimeout(() => A.refresh(), 180); return; }
      if (t.matches('[data-prompt]')) { A._studioPrompt = t.value; return; }
      if (t.matches('[data-ai]')) {
        const k = t.dataset.ai;
        if (k === 'endpoint' || k === 'model') S().ai[k] = t.value.trim();
        else if (k === 'city') S().widget.city = t.value.trim();
        A.save();
        return;
      }
      if (t.matches('[data-clock]')) {
        const k = t.dataset.clock;
        S().clock[k] = k === 'color' || k === 'family' ? t.value : +t.value;
        A.save();
        const c = is('canvas[data-lock]');
        if (c) paintLock(c);
        const lbl = t.parentElement.querySelector('.muted');
        if (lbl && (k === 'size' || k === 'y')) lbl.textContent = k === 'size' ? t.value + 'px' : t.value + '%';
        return;
      }
      if (t.matches('[data-newtheme]')) {
        const key = t.dataset.newtheme;
        if (key === 'name') S().icons._name = t.value;
        else if (key === 'font') S().font.family = t.value;
        else if (key === 'effect') S().wallpaper.effect = t.value;
        A.save();
        return;
      }
      if (t.matches('[data-city]')) { S().widget.city = t.value.trim(); A.save(); return; }
      if (t.matches('[data-topt]')) {
        const wrap = t.closest('[data-tweak-opt]');
        if (wrap) {
          const id = wrap.dataset.tweakOpt;
          S().tweakOptions = S().tweakOptions || {};
          S().tweakOptions[id] = S().tweakOptions[id] || {};
          S().tweakOptions[id][t.dataset.topt] = t.value;
          A.save();
        }
        return;
      }
      if (t.matches('[data-cloud]')) { A._cloud = A._cloud || {}; A._cloud[t.dataset.cloud] = t.value.trim(); return; }
      if (t.matches('[data-icon]')) {
        const k = t.dataset.icon;
        S().icons[k] = t.value;
        A.save();
        const c = is('canvas[data-home]');
        if (c) paintHome(c);
        return;
      }
      if (t.matches('[data-fontscale]')) { S().font.scale = +t.value; A.save(); const v = is('[data-fs]'); if (v) v.textContent = t.value + '%'; const d = is('.type-demo'); if (d) d.style.fontSize = Math.round(28 * t.value / 100) + 'px'; return; }
      if (t.matches('[data-fonttrack]')) { S().font.tracking = +t.value; A.save(); const v = is('[data-ft]'); if (v) v.textContent = (+t.value).toFixed(2) + 'em'; const d = is('.type-demo'); if (d) d.style.letterSpacing = t.value + 'em'; return; }
    });

    root.addEventListener('change', async (e) => {
      const t = e.target;
      if (t.matches('[data-newtheme]')) {
        const key = t.dataset.newtheme;
        if (key === 'name') S().icons._name = t.value;
        else if (key === 'font') S().font.family = t.value;
        else if (key === 'effect') S().wallpaper.effect = t.value;
        A.save();
        return;
      }
      if (t.matches('[data-fontfile]')) {
        try {
          const rec = await E.loadFont(t.files[0]);
          A.toast('Font loaded: ' + rec.name, 'ok');
          A.refresh();
        } catch (err) { A.toast('Font import failed: ' + err.message, 'bad'); }
      }
      if (t.matches('[data-widget-id]')) return;
    });

    /* media import lives on the wallpapers tab */
  };

  /* ---------------- painters ---------------- */
  function paintLock(c) {
    const s = S();
    requestAnimationFrame(() => {
      A.studioUI.renderLock(c, {
        w: 390, h: 844, clockFamily: s.clock.family, clockSize: s.clock.size,
        clockY: s.clock.y, color: s.clock.color,
        pills: (s.pills || ['Weather', 'Battery'])
      });
    });
  }
  function paintHome(c) {
    const s = S();
    requestAnimationFrame(() => A.studioUI.renderHome(c, { labels: true }));
  }

  function loadWeather(manual) {
    const city = S().widget.city || 'London';
    E.weather(city).then((d) => {
      A._widgetData = d;
      const el = document.querySelector('[data-wstatus]');
      if (el) el.textContent = `${d.city} · ${d.temp}° ${d.text} · live from Open-Meteo`;
      const c = document.querySelector('canvas[data-widget]');
      if (c) V.drawWidget(c, Object.assign({}, S().widget), d);
      if (manual) A.toast(`Weather loaded for ${d.city}`, 'ok');
    }).catch((err) => {
      const el = document.querySelector('[data-wstatus]');
      if (el) el.textContent = 'Weather failed: ' + err.message;
      if (manual) A.toast('Weather failed: ' + err.message, 'bad');
    });
  }

  async function loadBattery() {
    if (!navigator.getBattery) { A._widgetData = null; return; }
    try {
      const b = await navigator.getBattery();
      A._widgetData = { level: b.level, charging: b.charging };
      const c = document.querySelector('canvas[data-widget]');
      if (c) V.drawWidget(c, Object.assign({}, S().widget), A._widgetData);
    } catch (e) {}
  }

  /* ---------------- exports ---------------- */
  function exportLock() {
    const s = S();
    const c = document.createElement('canvas');
    A.studioUI.renderLock(c, {
      w: 1170, h: 2532, clockFamily: s.clock.family, clockSize: s.clock.size,
      clockY: s.clock.y, color: s.clock.color, pills: s.pills || ['Weather', 'Battery']
    });
    c.toBlob((b) => { A.download(b, 'aurora-lock-' + s.clock.family.replace(/\s+/g, '-') + '.png'); A.toast('Lock wallpaper exported (1170×2532)', 'ok'); }, 'image/png');
  }

  function exportHome() {
    const src = document.createElement('canvas');
    A.studioUI.renderHome(src, { labels: true });
    const c = document.createElement('canvas');
    c.width = 1170; c.height = 2532;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(src, 0, 0, 1170, 2532);
    c.toBlob((b) => { A.download(b, 'aurora-home-mockup.png'); A.toast('Home screen mockup exported', 'ok'); }, 'image/png');
  }

  function exportWidget() {
    const c = document.createElement('canvas');
    V.drawWidget(c, Object.assign({}, S().widget), A._widgetData);
    c.toBlob((b) => { A.download(b, 'aurora-widget-' + S().widget.id + '.png'); A.toast('Widget exported at 2×', 'ok'); }, 'image/png');
  }

  function exportCss() {
    const s = S();
    const css = `/* Aurora type sheet */\n:root {\n  --aurora-display: "${s.font.family}", -apple-system, sans-serif;\n  --aurora-scale: ${s.font.scale || 100}%;\n  --aurora-tracking: ${s.font.tracking || 0}em;\n}\n.aurora-display { font-family: var(--aurora-display); letter-spacing: var(--aurora-tracking); }\n`;
    A.downloadText(css, 'aurora-type.css', 'text/css');
    A.toast('Type sheet exported', 'ok');
  }

  function savePair() {
    const s = S();
    s.pairs = s.pairs || [];
    s.pairs.push({ display: s.font.family, body: 'SF Pro Text', at: Date.now() });
    A.save();
    A.toast('Pairing saved', 'ok');
  }

  async function downloadPack() {
    const s = S();
    const spec = { style: s.icons.style, shape: s.icons.shape, tint: s.icons.tint, accent2: s.wallpaper.palette[0] };
    const files = [];
    for (const app of APPS) {
      const c = E.iconCanvas(Object.assign({}, spec, { glyph: app[0] }), 512);
      const blob = await E.blobOf(c);
      const buf = new Uint8Array(await blob.arrayBuffer());
      files.push({ name: `Icons/${app}.png`, data: buf });
    }
    files.push({ name: 'theme.json', data: JSON.stringify({ format: 'aurora.icons', style: s.icons.style, shape: s.icons.shape, tint: s.icons.tint, apps: APPS }, null, 2) });
    files.push({ name: 'README.txt', data: 'Aurora icon pack\n\n1. Unzip these PNG files into the Files app.\n2. Open Shortcuts -> new shortcut -> Add Action -> Open App.\n3. Choose the app, tap the shortcut icon -> Choose Photo -> pick the matching PNG.\n4. Rename the shortcut, then Share -> Add to Home Screen.\n\niOS does not let apps replace system icons directly. This is the supported route.\n' });
    const zip = A.zipWrite(files);
    A.download(zip, 'aurora-icons-' + s.icons.style + '.zip');
    A.toast('Icon pack ZIP exported (' + APPS.length + ' icons)', 'ok');
  }

  function saveTheme() {
    const s = S();
    const name = (s.icons._name || 'My Theme').trim() || 'My Theme';
    const theme = {
      id: 'own-' + Date.now().toString(36), name, author: 'You', category: 'Custom',
      palette: s.wallpaper.palette.slice(), wallpaper: s.wallpaper.effect, font: s.font.family,
      icon: s.icons.style, tags: ['custom'], desc: 'Made in Aurora Studio.', demo: false, rating: null, downloads: 0
    };
    s.customThemes = s.customThemes || [];
    s.customThemes.push(theme);
    s.themeId = theme.id;
    A.save();
    A.toast('Theme saved to your library', 'ok');
    A.refresh();
  }

  function exportCurrent() {
    const s = S();
    const theme = A.studioUI.allThemes().find((x) => x.id === s.themeId) || A.studioThemes[0];
    A.downloadText(E.exportTheme(theme), theme.id + '.aurora.json', 'application/json');
    A.toast('Theme file exported', 'ok');
  }

  /* ---------------- AI ---------------- */
  async function generate() {
    const prompt = (A._studioPrompt || '').trim();
    if (prompt.length < 4) { A.toast('Describe the look first', 'warn'); return; }
    const s = S();
    A._studioGen = null;
    if (s.ai.endpoint) {
      try {
        A._studioGen = await E.remoteGenerate(prompt, s.ai.endpoint, s.ai.model);
      } catch (err) {
        A.toast('Model endpoint failed: ' + err.message + ' — used the local generator', 'warn');
        A._studioGen = E.generate(prompt);
      }
    } else {
      A._studioGen = E.generate(prompt);
    }
    A.refresh();
  }

  function applyGen() {
    const g = A._studioGen;
    if (!g) return;
    const s = S();
    s.wallpaper.effect = g.wallpaper;
    s.wallpaper.palette = g.palette.slice();
    s.font.family = g.font;
    s.icons.style = g.icon;
    s.customThemes = s.customThemes || [];
    if (!s.customThemes.find((x) => x.id === g.id)) s.customThemes.push(g);
    s.themeId = g.id;
    A.save();
    A.toast('Generated theme applied', 'ok');
    A.refresh();
  }

  function saveGen() {
    const g = A._studioGen;
    if (!g) return;
    const s = S();
    s.customThemes = s.customThemes || [];
    if (!s.customThemes.find((x) => x.id === g.id)) s.customThemes.push(g);
    A.save();
    A.toast('Saved to Themes', 'ok');
    A.refresh();
  }

  function exportGen() {
    const g = A._studioGen;
    if (!g) return;
    A.downloadText(E.exportTheme(g), g.id + '.aurora.json', 'application/json');
    A.toast('Theme JSON exported', 'ok');
  }

  function diagnose() {
    const sel = document.querySelector('[data-doc]');
    const t = A.studioTweaks.find((x) => x.id === (sel && sel.value));
    if (!t) return;
    const c = A.studioCompat(t);
    A._docOut = `<div class="notice ${c.ok ? 'notice-info' : 'notice-warn'}">${A.icon(c.ok ? 'info' : 'alert', 15)}<div><b>${A.esc(t.name)}</b><br>${A.esc(c.reason)}</div></div>
      <div class="stat-line"><span>Requirement</span><b>${A.esc(A.studioReq(t.req).t)}</b></div>
      <div class="stat-line"><span>Dependencies</span><b>${t.deps && t.deps.length ? A.esc(t.deps.join(', ')) : 'none'}</b></div>
      <div class="hint mt-8">${A.esc(A.studioReq(t.req).note)}</div>`;
    const out = document.querySelector('[data-docout]');
    if (out) out.innerHTML = A._docOut;
  }

  /* ---------------- fps test ---------------- */
  function testFps() {
    let frames = 0;
    const start = performance.now();
    const tick = () => {
      frames++;
      if (performance.now() - start < 1000) requestAnimationFrame(tick);
      else {
        const fps = Math.round(frames * 1000 / (performance.now() - start));
        A._studioFps = fps;
        A.toast('Measured ' + fps + ' fps in this browser', fps >= 55 ? 'ok' : 'warn');
        const c = document.querySelector('canvas[data-widget]');
        if (c) V.drawWidget(c, Object.assign({}, S().widget), A._widgetData);
      }
    };
    requestAnimationFrame(tick);
  }

  /* ---------------- data ---------------- */
  function exportAllLocal() {
    const s = JSON.parse(JSON.stringify(S()));
    A.downloadText(JSON.stringify({ format: 'aurora.studio', version: 2, exportedAt: new Date().toISOString(), studio: s }, null, 2), 'aurora-studio-data.json', 'application/json');
    A.toast('Studio data exported', 'ok');
  }

  function resetStudio() {
    A.confirm({
      title: 'Reset Studio?',
      body: 'This clears themes, favourites, plan entries and preview settings. Certificates and signing jobs stay.',
      confirmText: 'Reset',
      danger: true
    }).then((ok) => {
      if (!ok) return;
      A.state.studio = JSON.parse(JSON.stringify(E.DEFAULTS));
      A.save();
      A.toast('Studio reset', 'ok');
      A.refresh();
    });
  }
})();
