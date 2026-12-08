/* Aurora Studio — shell, Discover, Themes, Wallpapers. */
(function () {
  'use strict';
  const A = window.A;
  const E = A.studioEngine;
  const S = () => E.st();

  const TABS = [
    ['discover', 'Discover'], ['themes', 'Themes'], ['wallpapers', 'Wallpapers'],
    ['tweaks', 'Tweaks'], ['fonts', 'Fonts'], ['widgets', 'Widgets'],
    ['customise', 'Customise'], ['ai', 'AI Studio'], ['prefs', 'Settings']
  ];

  const $ = (h) => A.h(h);
  const miniSpec = (t) => ({ effect: t.wallpaper, palette: t.palette, speed: 0.7, depth: true, timeReactive: false });

  /* ---------------- shared ---------------- */
  function themeCard(t, opts) {
    const fav = S().favorites.includes(t.id);
    return `<article class="th-card" data-theme="${A.esc(t.id)}">
      <div class="th-thumb"><canvas data-mini="${A.esc(t.id)}" width="220" height="150"></canvas>
        <button class="th-fav ${fav ? 'on' : ''}" data-fav="${A.esc(t.id)}" aria-label="Favourite">${A.icon('star', 14)}</button>
        ${t.demo ? '<span class="th-demo">Demo</span>' : '<span class="th-demo own">Yours</span>'}
      </div>
      <div class="th-meta">
        <div class="th-name">${A.esc(t.name)}</div>
        <div class="th-sub">${A.esc(t.author)} · ${A.esc(t.category)}</div>
        <div class="th-rate">${'★'.repeat(Math.round(t.rating || 0))}${'☆'.repeat(5 - Math.round(t.rating || 0))} <span>${t.rating ? t.rating.toFixed(1) : 'new'}</span></div>
      </div>
      <div class="th-actions">
        <button class="btn btn-sm btn-primary" data-apply="${A.esc(t.id)}">Apply</button>
        <button class="btn btn-sm btn-ghost" data-export="${A.esc(t.id)}">${A.icon('download', 13)}</button>
      </div>
    </article>`;
  }

  function mountMinis(host) {
    requestAnimationFrame(() => {
      host.querySelectorAll('canvas[data-mini]').forEach((c) => {
        const t = A.studioThemes.find((x) => x.id === c.dataset.mini) || (A.state.studio.customThemes || []).find((x) => x.id === c.dataset.mini);
        if (!t) return;
        try { E.render(c, miniSpec(t), 900); } catch (e) {}
      });
    });
  }

  function applyTheme(id) {
    const t = allThemes().find((x) => x.id === id);
    if (!t) return;
    const s = S();
    s.themeId = t.id;
    s.wallpaper = Object.assign({}, s.wallpaper, { effect: t.wallpaper, palette: t.palette.slice() });
    s.font.family = t.font;
    s.icons.style = t.icon;
    const pack = A.studioIconPacks.find((p) => p.style === t.icon) || A.studioIconPacks[0];
    s.icons.packId = pack.id;
    A.save();
    A.toast(`${t.name} applied · ${s.wallpaper.effect} wallpaper`, 'ok');
    A.refresh();
  }

  function allThemes() {
    return A.studioThemes.concat(A.state.studio.customThemes || []);
  }
  A.studioUI = A.studioUI || {};
  A.studioUI.allThemes = allThemes;
  A.studioUI.applyTheme = applyTheme;
  A.studioUI.themeCard = themeCard;
  A.studioUI.mountMinis = mountMinis;
  A.studioUI.miniSpec = miniSpec;
  A.studioUI.TABS = TABS;

  /* ---------------- theme detail sheet ---------------- */
  A.studioUI.openTheme = function (id) {
    const t = allThemes().find((x) => x.id === id);
    if (!t) return;
    const s = S();
    const mine = s.reviews[t.id] || { rating: 0, text: '' };
    const body = $(`<div class="stack">
      <canvas data-big class="wp-preview" style="aspect-ratio:16/10;border-radius:18px"></canvas>
      <div class="row" style="gap:6px;flex-wrap:wrap">${t.palette.map((c) => `<span class="swatch" style="background:${c}"></span>`).join('')}
        <span class="badge">${A.esc(t.font)}</span><span class="badge">${A.esc(t.icon)} icons</span><span class="badge">${A.esc(t.wallpaper)}</span></div>
      <p class="hint">${A.esc(t.desc || '')}</p>
      <div class="stat-line"><span>Author</span><b>${A.esc(t.author)}</b></div>
      <div class="stat-line"><span>Category</span><b>${A.esc(t.category)}</b></div>
      <div class="stat-line"><span>Rating</span><b>${t.rating ? t.rating.toFixed(1) + ' / 5' : 'No ratings yet'}</b></div>
      ${(t.tags || []).length ? `<div class="row" style="gap:6px;flex-wrap:wrap">${t.tags.map((x) => `<span class="chip">#${A.esc(x)}</span>`).join('')}</div>` : ''}
      <div class="divider"></div>
      <div class="field"><label class="label">Your rating</label>
        <div class="row" style="gap:4px" data-stars>${[1, 2, 3, 4, 5].map((n) => `<button class="star-btn ${mine.rating >= n ? 'on' : ''}" data-star="${n}">★</button>`).join('')}</div></div>
      <div class="field"><label class="label">Review</label><textarea class="input" rows="2" data-review placeholder="Saved on this device only">${A.esc(mine.text || '')}</textarea></div>
      <div class="hint">${t.demo ? 'Demo content shipped with Aurora. Reviews and favourites stay in this browser.' : 'Your own generated theme.'}</div>
    </div>`);
    const foot = $(`<div class="row"><button class="btn btn-ghost" data-fav2>${A.icon('star', 14)} Favourite</button><button class="btn btn-ghost" data-exp>${A.icon('download', 14)} Export</button><button class="btn btn-primary" data-use>Apply theme</button></div>`);
    const close = A.sheet({ title: t.name, sub: t.author, body, footer: foot });
    const big = body.querySelector('[data-big]');
    const paint = () => E.render(big, miniSpec(t), 900);
    requestAnimationFrame(paint);
    body.querySelectorAll('[data-star]').forEach((b) => {
      b.onclick = () => {
        const rating = +b.dataset.star;
        s.reviews[t.id] = { rating, text: body.querySelector('[data-review]').value };
        t.rating = rating;
        A.save();
        body.querySelectorAll('[data-star]').forEach((x) => x.classList.toggle('on', +x.dataset.star <= rating));
        A.toast('Rating saved locally', 'ok');
      };
    });
    body.querySelector('[data-review]').onchange = (e) => {
      s.reviews[t.id] = Object.assign({ rating: 0, text: '' }, s.reviews[t.id], { text: e.target.value });
      A.save();
    };
    foot.querySelector('[data-fav2]').onclick = () => {
      const i = s.favorites.indexOf(t.id);
      i >= 0 ? s.favorites.splice(i, 1) : s.favorites.push(t.id);
      A.save(); A.toast(i >= 0 ? 'Removed from favourites' : 'Added to favourites', 'ok'); close(); A.refresh();
    };
    foot.querySelector('[data-exp]').onclick = () => {
      A.downloadText(E.exportTheme(t), t.id + '.aurora.json', 'application/json');
      A.toast('Theme file exported', 'ok');
    };
    foot.querySelector('[data-use]').onclick = () => { applyTheme(t.id); close(); };
  };

  /* ---------------- Discover ---------------- */
  function discoverTab() {
    const s = S();
    const t = allThemes().find((x) => x.id === s.themeId) || A.studioThemes[0];
    const featured = A.studioTweaks.filter((x) => x.req === 'stock' || x.req === 'shortcuts').slice(0, 3);
    return `<div class="stack">
      <div class="notice notice-info">${A.icon('info', 15)}<div><b>${A.studioMeta.target}</b> · Studio previews run at up to ~80 fps to stay smooth on a 120 Hz panel. Items marked <span class="badge">Stock iOS</span> work with a normal install. Anything that needs a jailbreak is labelled and will not pretend to work.</div></div>

      <section class="hero-studio">
        <div class="hero-copy">
          <div class="eyebrow">Current theme</div>
          <h2>${A.esc(t.name)}</h2>
          <p>${A.esc(t.desc || '')}</p>
          <div class="row" style="gap:6px;flex-wrap:wrap">${t.palette.map((c) => `<span class="swatch" style="background:${c}"></span>`).join('')}</div>
          <div class="row mt-14" style="gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" data-act="open-wp">${A.icon('play', 14)} Open wallpaper</button>
            <button class="btn btn-ghost" data-act="shuffle">${A.icon('sparkles', 14)} Shuffle</button>
            <button class="btn btn-ghost" data-act="export-current">${A.icon('download', 14)} Export</button>
          </div>
        </div>
        <div class="hero-canvas"><canvas data-hero></canvas></div>
      </section>

      <div class="grid g-4 stats-grid">
        <div class="tile"><div class="tile-num">${allThemes().length}</div><div class="tile-lbl">Themes</div></div>
        <div class="tile"><div class="tile-num">${A.studioWallpapers.length}</div><div class="tile-lbl">Live effects</div></div>
        <div class="tile"><div class="tile-num">${A.studioTweaks.length}</div><div class="tile-lbl">Tweaks listed</div></div>
        <div class="tile"><div class="tile-num">${A.studioTweaks.filter((x) => A.studioCompat(x).ok).length}</div><div class="tile-lbl">Usable today</div></div>
      </div>

      <div class="row between"><h3 class="h3">Trending themes</h3><button class="btn btn-sm btn-ghost" data-goto="themes">See all</button></div>
      <div class="th-grid">${A.studioThemes.slice(0, 6).map((x) => themeCard(x)).join('')}</div>

      <div class="row between"><h3 class="h3">Try one thing</h3></div>
      <div class="grid g-2">
        ${A.ui.card({ title: 'Live wallpaper lab', sub: '10 animated engines', body: `<p class="hint">Particles, liquid, neon grid, starfield, radar and more. Export a 4K still, or a set of frames for a Shortcuts automation.</p><button class="btn btn-sm mt-10" data-goto="wallpapers">Open lab</button>` })}
        ${A.ui.card({ title: 'Icon Forge', sub: 'PNG export + ZIP', body: `<p class="hint">Design icons, download a ready ZIP and add them with Shortcuts — the only supported route without a jailbreak.</p><button class="btn btn-sm mt-10" data-goto="customise">Open editor</button>` })}
        ${A.ui.card({ title: 'Tweak library', sub: 'Honest compatibility', body: `<p class="hint">Every entry states its install method. Entries that need a jailbreak say so and stay disabled.</p><button class="btn btn-sm mt-10" data-goto="tweaks">Browse library</button>` })}
        ${A.ui.card({ title: 'Theme generator', sub: 'Runs on this device', body: `<p class="hint">Describe a look and get a real palette, font, icon style and animated wallpaper. No API key needed.</p><button class="btn btn-sm mt-10" data-goto="ai">Open AI Studio</button>` })}
      </div>

      <div class="row between"><h3 class="h3">Works on iOS 27 today</h3></div>
      <div class="grid g-3">${featured.map((x) => `<div class="tweak-mini">${A.ui.badge('ok', A.studioReq(x.req).t)}<div class="strong mt-6">${A.esc(x.name)}</div><div class="tiny muted">${A.esc(x.desc)}</div><button class="btn btn-sm btn-ghost mt-10" data-tweak="${A.esc(x.id)}">Details</button></div>`).join('')}</div>
    </div>`;
  }

  /* ---------------- Themes ---------------- */
  function themesTab() {
    const s = S();
    const q = (A._studioSearch || '').toLowerCase();
    const favOnly = A._studioFav;
    let list = allThemes();
    if (favOnly) list = list.filter((t) => s.favorites.includes(t.id));
    if (q) list = list.filter((t) => (t.name + ' ' + t.category + ' ' + (t.tags || []).join(' ') + ' ' + (t.desc || '')).toLowerCase().includes(q));
    const cats = ['All'].concat([...new Set(allThemes().map((t) => t.category))]);
    const cat = A._studioCat || 'All';
    if (cat !== 'All') list = list.filter((t) => t.category === cat);
    return `<div class="stack">
      <div class="row between wrap" style="gap:10px">
        <div class="row" style="gap:8px;flex:1;min-width:220px">
          <input class="input" placeholder="Search themes, tags, authors" data-search value="${A.esc(A._studioSearch || '')}">
          <button class="btn btn-ghost" data-act="favfilter" title="Favourites">${A.icon('star', 15)} ${favOnly ? 'All' : 'Faves'}</button>
        </div>
        <div class="row" style="gap:8px">
          <label class="btn btn-ghost">${A.icon('upload', 14)} Import<input type="file" accept=".json,application/json" data-import hidden></label>
          <button class="btn btn-primary" data-goto="ai">${A.icon('sparkles', 14)} Generate</button>
        </div>
      </div>
      <div class="chips">${cats.map((c) => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${A.esc(c)}">${A.esc(c)}</button>`).join('')}</div>
      ${list.length ? `<div class="th-grid">${list.map((t) => themeCard(t)).join('')}</div>` : A.ui.empty('search', 'No themes match', 'Clear the search or the category filter.')}
      <div class="hint">Ratings and download counts on bundled themes are demo values. Your own ratings, favourites and reviews are stored on this device.</div>
    </div>`;
  }

  /* ---------------- Wallpapers ---------------- */
  function wallpapersTab() {
    const s = S();
    const w = s.wallpaper;
    const fx = E.FX[w.effect] ? w.effect : 'aurora';
    return `<div class="stack">
      <div class="grid g-wp">
        <div class="wp-stage">
          <div class="device">
            <div class="notch"></div>
            <canvas data-wp class="wp-live"></canvas>
            <div class="wp-clock"><div class="wc-time">9:41</div><div class="wc-date">Monday 8 December</div></div>
          </div>
          <div class="row mt-12" style="gap:8px;justify-content:center;flex-wrap:wrap">
            <button class="btn btn-sm" data-act="toggle-play">${A.icon('pause', 13)} Pause</button>
            <button class="btn btn-sm" data-act="shuffle">${A.icon('sparkles', 13)} Shuffle</button>
            <button class="btn btn-sm btn-primary" data-act="export-4k">${A.icon('download', 13)} Export 4K</button>
          </div>
        </div>
        <div class="stack">
          ${A.ui.card({ title: 'Effect', sub: '10 real canvas engines', body: `<div class="fx-grid">${A.studioWallpapers.map((x) => `<button class="fx-tile ${x.kind === fx ? 'on' : ''}" data-fx="${x.kind}">
            <canvas data-fxmini="${x.kind}" width="120" height="80"></canvas><span>${A.esc(x.name)}</span></button>`).join('')}</div>` })}
          ${A.ui.card({ title: 'Palette & motion', body: `
            <div class="row" style="gap:10px">
              ${w.palette.map((c, i) => `<div class="field" style="flex:1"><label class="label">Colour ${i + 1}</label><input type="color" class="color" value="${c}" data-pal="${i}"></div>`).join('')}
            </div>
            <div class="field mt-10"><label class="label">Speed <span class="muted" data-speedv>${(w.speed || 1).toFixed(1)}×</span></label>
              <input type="range" min="0.2" max="2.5" step="0.1" value="${w.speed || 1}" data-speed></div>
            <div class="switch-row"><div class="switch-text"><strong>Depth vignette</strong><span>Dark edge falloff for an OLED look.</span></div><button class="switch ${w.depth ? 'on' : ''}" data-toggle="depth"></button></div>
            <div class="switch-row"><div class="switch-text"><strong>Time reactive</strong><span>Cooler at night, warmer at dusk.</span></div><button class="switch ${w.timeReactive ? 'on' : ''}" data-toggle="timeReactive"></button></div>
            <div class="switch-row"><div class="switch-text"><strong>Weather reactive</strong><span>Shifts the palette from the live reading in ${A.esc(S().widget.city || 'London')}.</span></div><button class="switch ${w.weather ? 'on' : ''}" data-toggle="weather"></button></div>
            ${w.weather ? `<div class="hint" style="color:var(--txt-3)">${A.esc(w.weatherLabel || 'Fetching weather…')}</div>` : ''}
          ` })}
        </div>
      </div>

      <div class="grid g-2">
        ${A.ui.card({ title: 'Import your own', sub: 'Image or video', body: `
          <label class="drop small"><input type="file" accept="image/*,video/*" data-import-media hidden><div>${A.icon('upload', 18)}<div class="strong mt-6">Drop an image or video</div><div class="tiny muted">Image becomes a wallpaper. Video gives a poster frame.</div></div></label>
          <div data-media-preview class="mt-12"></div>
          <div class="hint mt-10">iOS does not let apps set an animated wallpaper. Export a still, or a Live Photo with a third-party tool, then set it in Photos.</div>` })}
        ${A.ui.card({ title: 'Playlist & schedule', sub: 'Runs through Shortcuts', body: `
          <div class="row" style="gap:8px"><button class="btn btn-sm" data-act="playlist-add">${A.icon('plus', 14)} Add current</button>
          <button class="btn btn-sm btn-ghost" data-act="playlist-run">${A.icon('play', 14)} Next</button>
          <button class="btn btn-sm btn-ghost" data-act="schedule">${A.icon('clock', 14)} Schedule</button></div>
          <div class="mt-12" data-playlist>${playlistList()}</div>
          <div class="hint mt-10">iOS blocks apps from changing the wallpaper on their own. Aurora writes the plan; a Personal Automation does the switch.</div>` })}
      </div>
    </div>`;
  }

  function playlistList() {
    const list = S().playlist || [];
    if (!list.length) return '<div class="hint">No wallpapers saved yet.</div>';
    return list.map((p, i) => `<div class="stat-line"><span>${A.esc(p.name || p.effect)}</span><b class="row" style="gap:6px"><button class="btn btn-sm btn-ghost" data-pl-play="${i}">Load</button><button class="btn btn-sm btn-ghost" data-pl-del="${i}">✕</button></b></div>`).join('');
  }
  A.studioUI.playlistList = playlistList;

  /* ---------------- editors for lock / home (used by Customise) ---------------- */
  function renderLock(canvas, opts) {
    const w = opts.w || 390, h = opts.h || 844;
    const ctx = canvas.getContext('2d');
    E.render(canvas, Object.assign({ palette: S().wallpaper.palette, speed: 0 }, S().wallpaper), opts.time || 900, { w, h });
    ctx.save();
    ctx.fillStyle = opts.color || '#ffffff';
    ctx.textAlign = 'center';
    const cy = (opts.clockY || 34) / 100 * h;
    ctx.font = `700 ${Math.round((opts.clockSize || 96) * (w / 390))}px "${opts.clockFamily || 'SF Pro Rounded'}", -apple-system, sans-serif`;
    ctx.fillText(opts.timeLabel || '9:41', w / 2, cy);
    ctx.font = `500 ${Math.round(15 * (w / 390))}px "${opts.clockFamily || 'SF Pro Rounded'}", -apple-system, sans-serif`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(opts.dateLabel || 'Monday 8 December', w / 2, cy + 34);
    ctx.globalAlpha = 1;
    const pills = opts.pills || [];
    let x = w * 0.12;
    const pw = (w * 0.76) / Math.max(1, pills.length) - 8;
    pills.forEach((p) => {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, cy + 58, pw, 42, 12); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = `600 ${Math.round(12 * (w / 390))}px -apple-system, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(p, x + 10, cy + 84);
      x += pw + 8;
    });
    ctx.restore();
  }

  function renderHome(canvas, opts) {
    const w = 390, h = 844;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    E.render(canvas, Object.assign({}, S().wallpaper, { speed: 0 }), 900, { w, h });
    const s = S();
    const cols = 4, rows = 6;
    const pad = 26, gapX = 16, gapY = 20;
    const size = (w - pad * 2 - gapX * (cols - 1)) / cols;
    const labels = ['Mail', 'Maps', 'Music', 'Photos', 'Notes', 'Files', 'Clock', 'Camera', 'App Store', 'Wallet', 'Health', 'Home', 'Podcasts', 'Books', 'Shortcuts', 'Settings', 'Weather', 'Calendar', 'Fitness', 'Reminders', 'Stocks', 'Translate', 'Tips', 'Contacts'];
    for (let i = 0; i < cols * rows - 2; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      const x = pad + c * (size + gapX), y = 90 + r * (size + 26 + gapY);
      E.drawIcon(ctx, x, y, size, { style: s.icons.style, shape: s.icons.shape, tint: s.icons.tint, accent2: s.wallpaper.palette[0], glyph: labels[i].slice(0, 1) });
      if (opts.labels !== false) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.textAlign = 'center';
        ctx.font = '500 11px -apple-system, "SF Pro Text", sans-serif';
        ctx.fillText(labels[i], x + size / 2, y + size + 14);
      }
    }
    // dock
    const dockY = h - 96;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(18, dockY, w - 36, 78, 26); ctx.fill(); }
    ['Phone', 'Safari', 'Messages', 'Photos'].forEach((n, i) => {
      E.drawIcon(ctx, 34 + i * 88, dockY + 9, 60, { style: s.icons.style, shape: s.icons.shape, tint: s.icons.tint, accent2: s.wallpaper.palette[1], glyph: n.slice(0, 1) });
    });
  }

  A.studioUI.renderLock = renderLock;
  A.studioUI.renderHome = renderHome;
  A.studioUI.heroSpec = () => Object.assign({}, S().wallpaper);

  /* ---------------- route ---------------- */
  let tab = 'discover';
  function draw(host) {
    E.stop();
    const s = S();
    const body = tab === 'discover' ? discoverTab()
      : tab === 'themes' ? themesTab()
      : tab === 'wallpapers' ? wallpapersTab()
      : tab === 'tweaks' ? A.studioViews.tweaks()
      : tab === 'fonts' ? A.studioViews.fonts()
      : tab === 'widgets' ? A.studioViews.widgets()
      : tab === 'customise' ? A.studioViews.customise()
      : tab === 'ai' ? A.studioViews.ai()
      : A.studioViews.prefs();

    host.innerHTML = `
      ${A.ui.head({
        eyebrow: 'Studio',
        title: 'Make iOS look like yours.',
        sub: 'Themes, live wallpapers, icons, fonts and widgets — previewed for real, exported as files you can use, with every install method labelled honestly.',
        actions: `<button class="btn btn-ghost" data-act="shuffle">${A.icon('sparkles', 15)} Surprise me</button>
                  <button class="btn btn-primary" data-act="open-wp">${A.icon('play', 15)} Wallpaper</button>`
      })}
      <div class="seg seg-wrap" style="margin-bottom:18px">${TABS.map(([id, label]) => `<button class="${tab === id ? 'active' : ''}" data-stab="${id}">${label}</button>`).join('')}</div>
      <div id="studio-body">${body}</div>`;

    const inner = host.querySelector('#studio-body');
    host.querySelectorAll('[data-stab]').forEach((b) => {
      b.onclick = () => { tab = b.dataset.stab; s.tab = tab; A.save(); draw(host); };
    });

    mountMinis(host);

    const hero = host.querySelector('canvas[data-hero]');
    if (hero) {
      requestAnimationFrame(() => {
        E.play(hero, () => Object.assign({}, S().wallpaper));
      });
    }
    const wp = host.querySelector('canvas[data-wp]');
    if (wp) {
      requestAnimationFrame(() => E.play(wp, () => Object.assign({}, S().wallpaper)));
    }
    host.querySelectorAll('canvas[data-fxmini]').forEach((c) => {
      requestAnimationFrame(() => E.render(c, { effect: c.dataset.fxmini, palette: S().wallpaper.palette, speed: 0.6, depth: true }, 1200));
    });

    /* delegated actions */
    host.onclick = (e) => {
      const t = e.target;
      const stab = t.closest('[data-stab]');
      if (stab) { tab = stab.dataset.stab; S().tab = tab; A.save(); draw(host); return; }
      const nav = t.closest('[data-goto]');
      if (nav) { tab = nav.dataset.goto; S().tab = tab; A.save(); draw(host); host.scrollIntoView({ block: 'start' }); return; }
      if (t.closest('[data-act="open-wp"]')) { tab = 'wallpapers'; S().tab = tab; A.save(); draw(host); return; }
      if (t.closest('[data-act="shuffle"]')) { shuffle(); A.toast('Shuffled a new look', 'ok'); A.refresh(); return; }
      if (t.closest('[data-act="export-current"]')) { const th = allThemes().find((x) => x.id === S().themeId) || A.studioThemes[0]; A.downloadText(E.exportTheme(th), th.id + '.aurora.json', 'application/json'); A.toast('Exported ' + th.name, 'ok'); return; }
      if (t.closest('[data-act="toggle-play"]')) { togglePlay(t.closest('[data-act="toggle-play"]'), host); return; }
      if (t.closest('[data-act="export-4k"]')) { exportWallpaper(); return; }
      if (t.closest('[data-act="favfilter"]')) { A._studioFav = !A._studioFav; draw(host); return; }
      if (t.closest('[data-act="playlist-add"]')) { addPlaylist(); draw(host); return; }
      if (t.closest('[data-act="playlist-run"]')) { runPlaylist(); A.refresh(); return; }
      if (t.closest('[data-act="schedule"]')) { A.studioViews.scheduleSheet(); return; }
      const pl = t.closest('[data-pl-play]');
      if (pl) { const p = S().playlist[+pl.dataset.plPlay]; if (p) { Object.assign(S().wallpaper, p.spec); A.save(); A.refresh(); } return; }
      const pd = t.closest('[data-pl-del]');
      if (pd) { S().playlist.splice(+pd.dataset.plDel, 1); A.save(); draw(host); return; }
      const apply = t.closest('[data-apply]');
      if (apply) { applyTheme(apply.dataset.apply); return; }
      const exp = t.closest('[data-export]');
      if (exp) { const th = allThemes().find((x) => x.id === exp.dataset.export); A.downloadText(E.exportTheme(th), th.id + '.aurora.json', 'application/json'); A.toast('Theme file exported', 'ok'); return; }
      const fav = t.closest('[data-fav]');
      if (fav) { e.stopPropagation(); const id = fav.dataset.fav; const s2 = S(); const i = s2.favorites.indexOf(id); i >= 0 ? s2.favorites.splice(i, 1) : s2.favorites.push(id); A.save(); fav.classList.toggle('on'); return; }
      const card = t.closest('[data-theme]');
      if (card && !t.closest('button')) { A.studioUI.openTheme(card.dataset.theme); return; }
      const fx = t.closest('[data-fx]');
      if (fx) { S().wallpaper.effect = fx.dataset.fx; A.save(); draw(host); return; }
      const cat = t.closest('[data-cat]');
      if (cat) { A._studioCat = cat.dataset.cat; draw(host); return; }
      const tw = t.closest('[data-tweak]');
      if (tw) { A.studioViews.tweakSheet(tw.dataset.tweak); return; }
      const toggle = t.closest('[data-toggle]');
      if (toggle) {
        const k = toggle.dataset.toggle;
        S().wallpaper[k] = !S().wallpaper[k];
        A.save();
        draw(host);
        if (k === 'weather' && S().wallpaper.weather) A.studioUI.weatherTint();
        return;
      }
    };

    host.oninput = (e) => {
      const t = e.target;
      if (t.matches('[data-search]')) { A._studioSearch = t.value; clearTimeout(A._studioSearchT); A._studioSearchT = setTimeout(() => draw(host), 200); return; }
      if (t.matches('[data-pal]')) { S().wallpaper.palette[+t.dataset.pal] = t.value; A.save(); return; }
      if (t.matches('[data-speed]')) { S().wallpaper.speed = +t.value; const v = host.querySelector('[data-speedv]'); if (v) v.textContent = (+t.value).toFixed(1) + '×'; A.save(); return; }
    };

    const imp = host.querySelector('[data-import]');
    if (imp) imp.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = E.parseTheme(text);
        S().customThemes = S().customThemes || [];
        S().customThemes.push(parsed.theme);
        if (parsed.config) Object.assign(S(), { icons: Object.assign(S().icons, parsed.config.icons || {}), clock: Object.assign(S().clock, parsed.config.clock || {}), font: Object.assign(S().font, parsed.config.font || {}) });
        A.save();
        A.toast('Imported ' + parsed.theme.name, 'ok');
        draw(host);
      } catch (err) { A.toast('Import failed: ' + err.message, 'bad'); }
    };

    const media = host.querySelector('[data-import-media]');
    if (media) media.onchange = (e) => importMedia(e.target.files[0], host);

    if (A.studioViews && A.studioViews.wire) A.studioViews.wire(host);
  }

  /* ---------------- actions ---------------- */
  function shuffle() {
    const s = S();
    const t = A.studioThemes[Math.floor(Math.random() * A.studioThemes.length)];
    const fx = A.studioWallpapers[Math.floor(Math.random() * A.studioWallpapers.length)];
    const pal = t.palette.slice().sort(() => Math.random() - 0.5);
    s.wallpaper = Object.assign({}, s.wallpaper, { effect: fx.kind, palette: pal });
    s.themeId = t.id;
    s.icons.style = t.icon;
    A.save();
  }

  function togglePlay(btn, host) {
    const c = host.querySelector('canvas[data-wp]');
    if (!c) return;
    if (A._studioPaused) {
      A._studioPaused = false;
      E.play(c, () => Object.assign({}, S().wallpaper));
      btn.innerHTML = A.icon('pause', 13) + ' Pause';
    } else {
      A._studioPaused = true;
      E.stop();
      btn.innerHTML = A.icon('play', 13) + ' Play';
    }
  }

  function exportWallpaper() {
    const canvas = document.createElement('canvas');
    canvas.width = 1170; canvas.height = 2532;
    const ctx = canvas.getContext('2d');
    const spec = Object.assign({}, S().wallpaper);
    E.render(canvas, spec, 4200, { w: 1170, h: 2532 });
    canvas.toBlob((blob) => {
      A.download(blob, 'aurora-wallpaper-' + spec.effect + '-1170x2532.png');
      A.toast('4K-ready PNG exported (1170×2532)', 'ok');
    }, 'image/png');
  }

  function addPlaylist() {
    const s = S();
    s.playlist = s.playlist || [];
    s.playlist.push({ name: A.studioWallpapers.find((x) => x.kind === s.wallpaper.effect)?.name || s.wallpaper.effect, spec: JSON.parse(JSON.stringify(s.wallpaper)) });
    A.save();
    A.toast('Added to playlist', 'ok');
  }

  function runPlaylist() {
    const s = S();
    if (!s.playlist || !s.playlist.length) { A.toast('Playlist is empty', 'warn'); return; }
    s.playlist.push(s.playlist.shift());
    Object.assign(s.wallpaper, s.playlist[0].spec);
    A.save();
    A.toast('Next: ' + (s.playlist[0].name || 'wallpaper'), 'ok');
  }

  async function importMedia(file, host) {
    if (!file) return;
    const box = host.querySelector('[data-media-preview]');
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      box.innerHTML = `<video src="${url}" controls playsinline style="width:100%;border-radius:14px"></video>
        <div class="row mt-10" style="gap:8px"><button class="btn btn-sm" data-frame>Capture poster frame</button><span class="tiny muted">iOS cannot set a video wallpaper.</span></div>`;
      box.querySelector('[data-frame]').onclick = () => {
        const v = box.querySelector('video');
        const c = document.createElement('canvas');
        c.width = 1170; c.height = 2532;
        const ctx = c.getContext('2d');
        const scale = Math.max(c.width / v.videoWidth, c.height / v.videoHeight);
        const dw = v.videoWidth * scale, dh = v.videoHeight * scale;
        ctx.drawImage(v, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
        c.toBlob((b) => { A.download(b, 'aurora-poster.png'); A.toast('Poster frame exported', 'ok'); }, 'image/png');
      };
    } else {
      box.innerHTML = `<img src="${url}" alt="Imported wallpaper" style="width:100%;border-radius:14px">
        <div class="row mt-10" style="gap:8px"><label class="tiny muted">Zoom</label><input type="range" min="100" max="180" value="120" data-zoom style="flex:1"><button class="btn btn-sm" data-img-export>Export 4K</button></div>`;
      const img = box.querySelector('img');
      box.querySelector('[data-img-export]').onclick = () => {
        const z = +box.querySelector('[data-zoom]').value / 100;
        const c = document.createElement('canvas');
        c.width = 1170; c.height = 2532;
        const ctx = c.getContext('2d');
        const scale = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight) * z;
        const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
        ctx.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
        c.toBlob((b) => { A.download(b, 'aurora-my-wallpaper.png'); A.toast('Exported your image at 1170×2532', 'ok'); }, 'image/png');
      };
    }
  }

  A.studioUI.weatherTint = async function () {
    try {
      const w = await E.weather(S().widget.city || 'London');
      const tint = /rain|shower|thunder/i.test(w.text) ? '#4f6bff'
        : /cloud|fog/i.test(w.text) ? '#8a93a8'
        : /snow/i.test(w.text) ? '#dff6ff' : '#ffb35c';
      S().wallpaper.weatherTint = tint;
      S().wallpaper.weatherLabel = `${w.city}: ${w.temp}° ${w.text} · palette shifted`;
      A.save();
      A.toast('Weather palette: ' + w.text + ', ' + w.temp + '°', 'ok');
      A.refresh();
    } catch (err) {
      S().wallpaper.weather = false; A.save();
      A.toast('Weather unavailable: ' + err.message, 'warn');
      A.refresh();
    }
  };

  A.studioUI.exportWallpaper = exportWallpaper;
  A.studioUI.importMedia = importMedia;

  A.register('studio', { title: 'Studio', render: draw });
  A.studioRender = draw;
})();
