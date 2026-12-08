/* Aurora Studio — Tweaks, Fonts, Widgets, Customise, AI, Settings. */
(function () {
  'use strict';
  const A = window.A;
  const E = A.studioEngine;
  const S = () => E.st();
  const $ = (h) => A.h(h);

  const V = {};
  A.studioViews = V;

  /* =============== TWEAKS =============== */

  V.tweaks = function () {
    const q = (A._tweakSearch || '').toLowerCase();
    const cat = A._tweakCat || 'All';
    let list = A.studioTweaks.filter((t) => (cat === 'All' || t.cat === cat) && (!q || (t.name + ' ' + t.desc + ' ' + t.cat).toLowerCase().includes(q)));
    if (A._tweakOnly) list = list.filter((t) => A.studioCompat(t).ok);
    return `<div class="stack">
      <div class="row between wrap" style="gap:10px">
        <input class="input" style="flex:1;min-width:220px" placeholder="Search ${A.studioTweaks.length} tweaks" data-tsearch value="${A.esc(A._tweakSearch || '')}">
        <button class="btn btn-ghost ${A._tweakOnly ? 'active' : ''}" data-act="only-compatible">${A.icon('check', 14)} Only usable</button>
      </div>
      <div class="chips">${A.studioTweakCats.map((c) => `<button class="chip ${c === cat ? 'on' : ''}" data-tcat="${A.esc(c)}">${A.esc(c)}</button>`).join('')}</div>
      <div class="notice notice-warn">${A.icon('alert', 15)}<div>No iOS 27 jailbreak exists. Entries marked <b>Rootless</b> or <b>Rootful</b> show their source and settings, but Aurora does not install them and says so. Nothing here claims to be installed.</div></div>
      <div class="tweak-grid">${list.map((t) => {
        const c = A.studioCompat(t);
        return `<article class="tweak-card" data-tweak="${A.esc(t.id)}">
          <div class="tc-head">${A.ui.badge(c.ok ? 'ok' : 'bad', A.studioReq(t.req).t)}<span class="tiny muted">v${A.esc(t.version)}</span></div>
          <div class="strong mt-8">${A.esc(t.name)}</div>
          <div class="tiny muted">${A.esc(t.desc)}</div>
          <div class="tc-foot"><span class="chip">${A.esc(t.cat)}</span><span class="tiny ${c.ok ? 'ok-text' : 'bad-text'}">${c.ok ? 'Compatible' : 'Not on this iOS'}</span></div>
        </article>`;
      }).join('')}</div>
    </div>`;
  };

  V.tweakSheet = function (id) {
    const t = A.studioTweaks.find((x) => x.id === id);
    if (!t) return;
    const c = A.studioCompat(t);
    const s = S();
    const planned = (s.plan || []).includes(t.id);
    const saved = (S().tweakOptions || {})[t.id] || {};
    const optsHtml = (t.options || []).map((o) => {
      const v = saved[o.key] !== undefined ? saved[o.key] : o.value;
      if (o.type === 'range') return `<div class="field"><label class="label">${A.esc(o.label)} <span class="muted" data-toptv>${A.esc(String(v))}</span></label><input type="range" min="${o.min}" max="${o.max}" value="${v}" data-topt="${o.key}"></div>`;
      if (o.type === 'select') return `<div class="field"><label class="label">${A.esc(o.label)}</label><select class="select" data-topt="${o.key}">${o.options.map((x) => `<option ${x === v ? 'selected' : ''}>${A.esc(x)}</option>`).join('')}</select></div>`;
      return `<div class="switch-row"><div class="switch-text"><strong>${A.esc(o.label)}</strong></div><button class="switch" data-topt="${o.key}"></button></div>`;
    }).join('');
    const body = $(`<div class="stack" data-tweak-opt="${A.esc(t.id)}">
      <div class="row" style="gap:8px;flex-wrap:wrap">${A.ui.badge(c.ok ? 'ok' : 'bad', A.studioReq(t.req).t)}<span class="chip">${A.esc(t.cat)}</span><span class="chip">v${A.esc(t.version)}</span><span class="chip">${A.esc(t.author)}</span></div>
      <div class="notice ${c.ok ? 'notice-info' : 'notice-warn'}">${A.icon(c.ok ? 'info' : 'alert', 15)}<div><b>${c.ok ? 'Works on this iOS' : 'Blocked on this iOS'}</b> — ${A.esc(c.reason)}</div></div>
      <p class="hint">${A.esc(t.desc)}</p>
      <div class="stat-line"><span>Install method</span><b>${A.esc(A.studioReq(t.req).t)}</b></div>
      <div class="stat-line"><span>Dependencies</span><b>${t.deps && t.deps.length ? A.esc(t.deps.join(', ')) : 'None'}</b></div>
      <div class="stat-line"><span>Version</span><b>${A.esc(t.version)}</b></div>
      ${optsHtml ? `<div class="divider"></div><div class="label">Configuration</div>${optsHtml}` : ''}
      ${t.install ? `<div class="divider"></div><div class="label">Install</div><p class="hint">${A.esc(t.install)}</p>` : ''}
      ${t.uninstall ? `<div class="label">Uninstall</div><p class="hint">${A.esc(t.uninstall)}</p>` : ''}
      <div class="hint">Preview art is generated in this app — no screenshot is borrowed or invented.</div>
    </div>`);
    const foot = $(`<div class="row"><button class="btn btn-ghost" data-close>Close</button>
      <button class="btn ${planned ? 'btn-ghost' : 'btn-primary'}" data-plan ${c.ok ? '' : 'disabled'}>${planned ? 'Remove from plan' : (c.ok ? 'Add to plan' : 'Unavailable')}</button></div>`);
    const close = A.sheet({ title: t.name, sub: A.studioReq(t.req).t, body, footer: foot });
    body.querySelectorAll('[data-topt]').forEach((el) => {
      const store = () => {
        const s2 = S();
        s2.tweakOptions = s2.tweakOptions || {};
        s2.tweakOptions[t.id] = s2.tweakOptions[t.id] || {};
        s2.tweakOptions[t.id][el.dataset.topt] = el.value;
        A.save();
        const lbl = el.parentElement && el.parentElement.querySelector('[data-toptv]');
        if (lbl) lbl.textContent = el.value;
      };
      el.addEventListener('input', store);
      el.addEventListener('change', store);
    });
    foot.querySelector('[data-close]').onclick = close;
    const plan = foot.querySelector('[data-plan]');
    plan.onclick = () => {
      const arr = S().plan = S().plan || [];
      const i = arr.indexOf(t.id);
      if (i >= 0) arr.splice(i, 1); else arr.push(t.id);
      A.save();
      A.toast(i >= 0 ? 'Removed from plan' : 'Added to your plan — nothing was installed', 'ok');
      close();
      A.refresh();
    };
  };

  /* =============== FONTS =============== */
  V.fonts = function () {
    const s = S();
    const q = (A._fontCat || 'All');
    const list = A.studioFonts.filter((f) => q === 'All' || f.cat === q);
    const custom = s.customFonts || [];
    return `<div class="stack">
      <div class="grid g-2">
        ${A.ui.card({ title: 'Type scale', sub: 'Live preview', body: `
          <div class="type-demo" style="font-family:'${A.esc(s.font.family)}', -apple-system;font-size:${Math.round(28 * (s.font.scale || 100) / 100)}px;letter-spacing:${s.font.tracking || 0}em">Aurora Studio</div>
          <div class="hint">The quick brown fox jumps over the lazy dog. 0123456789</div>
          <div class="field mt-12"><label class="label">Size <span class="muted" data-fs>${s.font.scale || 100}%</span></label><input type="range" min="80" max="160" value="${s.font.scale || 100}" data-fontscale></div>
          <div class="field"><label class="label">Letter spacing <span class="muted" data-ft>${(s.font.tracking || 0).toFixed(2)}em</span></label><input type="range" min="-0.05" max="0.2" step="0.01" value="${s.font.tracking || 0}" data-fonttrack></div>
          <button class="btn btn-sm mt-6" data-act="export-css">${A.icon('download', 14)} Export CSS</button>` })}
        ${A.ui.card({ title: 'Import a font', sub: 'TTF or OTF', body: `
          <label class="drop small"><input type="file" accept=".ttf,.otf,.woff,.woff2" data-fontfile hidden><div>${A.icon('upload', 18)}<div class="strong mt-6">Drop a font file</div><div class="tiny muted">Previewed in this browser only.</div></div></label>
          <div class="mt-12 stack" style="gap:6px">${custom.length ? custom.map((f) => `<div class="stat-line"><span style="font-family:'${f.family}'">${A.esc(f.name)}</span><b><button class="btn btn-sm btn-ghost" data-usefont="${A.esc(f.family)}">Use</button></b></div>`).join('') : '<div class="hint">No fonts imported.</div>'}</div>
          <div class="hint mt-10">Apps cannot install fonts system-wide. A configuration profile or a rootless jailbreak is required; Aurora does not claim otherwise.</div>` })}
      </div>
      <div class="chips"><button class="chip ${q === 'All' ? 'on' : ''}" data-fcat="All">All</button>${[...new Set(A.studioFonts.map((f) => f.cat))].map((c) => `<button class="chip ${q === c ? 'on' : ''}" data-fcat="${A.esc(c)}">${A.esc(c)}</button>`).join('')}</div>
      <div class="font-grid">${list.map((f) => `<button class="font-card ${s.font.family === f.family ? 'on' : ''}" data-setfont="${A.esc(f.family)}">
        <div class="fc-sample" style="font-family:'${A.esc(f.family)}', -apple-system">Aa</div>
        <div class="fc-name">${A.esc(f.name)}</div><div class="tiny muted">${A.esc(f.cat)} · ${A.esc(f.note)}</div>
      </button>`).join('')}</div>
      ${A.ui.card({ title: 'Pairings', sub: 'Display + body', body: `<div class="stack">${[['SF Pro Rounded', 'SF Pro Display'], ['Futura', 'Helvetica Neue'], ['Didot', 'Georgia'], ['Menlo', 'SF Pro Display']].map(([a, b]) => `<div class="stat-line"><span style="font-family:'${a}'">${a}</span><b style="font-family:'${b}'">${b}</b></div>`).join('')}</div><button class="btn btn-sm mt-10" data-act="save-pair">${A.icon('plus', 14)} Save this pairing</button>
        ${(s.pairs || []).length ? `<div class="mt-12 stack" style="gap:4px">${s.pairs.map((p, i) => `<div class="stat-line"><span style="font-family:'${A.esc(p.display)}'">${A.esc(p.display)}</span><b><button class="btn btn-sm btn-ghost" data-delpair="${i}">✕</button></b></div>`).join('')}</div>` : '<div class="hint mt-10">No pairings saved yet.</div>'}` })}
    </div>`;
  };

  /* =============== WIDGETS =============== */
  const WIDGET_SIZES = { small: [170, 170], medium: [360, 170], large: [360, 376] };

  function drawWidget(canvas, opt, data) {
    const [w, h] = WIDGET_SIZES[opt.size] || WIDGET_SIZES.medium;
    canvas.width = w * 2; canvas.height = h * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    const pal = S().wallpaper.palette;
    const g = ctx.createLinearGradient(0, 0, w, h);
    if (opt.style === 'minimal') { g.addColorStop(0, 'rgba(8,10,16,0.92)'); g.addColorStop(1, 'rgba(8,10,16,0.92)'); }
    else if (opt.style === 'neon') { g.addColorStop(0, 'rgba(6,8,14,0.9)'); g.addColorStop(1, E.rgba(pal[1], 0.22)); }
    else { g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0.05)'); }
    ctx.fillStyle = g;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(0, 0, w, h, 22); ctx.fill(); } else ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = opt.style === 'neon' ? E.rgba(pal[0], 0.75) : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(0.5, 0.5, w - 1, h - 1, 22); ctx.stroke(); }

    const tint = pal[0];
    ctx.fillStyle = tint;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const pad = 16;

    if (opt.type === 'clock') {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      ctx.font = `700 ${opt.size === 'small' ? 44 : 56}px "SF Pro Rounded", -apple-system, sans-serif`;
      ctx.fillStyle = '#fff';
      ctx.fillText(hh + ':' + mm, pad, h / 2 + 10);
      ctx.font = '500 12px -apple-system, sans-serif';
      ctx.fillStyle = E.rgba('#ffffff', 0.7);
      ctx.fillText(d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }), pad, h / 2 + 34);
      // seconds arc
      ctx.strokeStyle = E.rgba(tint, 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w - 40, h / 2, 20, -Math.PI / 2, -Math.PI / 2 + (d.getSeconds() / 60) * Math.PI * 2);
      ctx.stroke();
    } else if (opt.type === 'weather') {
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.fillStyle = E.rgba('#ffffff', 0.75);
      ctx.fillText(data && data.city ? data.city : 'Weather', pad, pad + 16);
      ctx.font = '700 46px "SF Pro Rounded", -apple-system, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(data && data.temp != null ? data.temp + '°' : '—', pad, h / 2 + 18);
      ctx.font = '500 13px -apple-system, sans-serif';
      ctx.fillStyle = E.rgba(tint, 0.95);
      ctx.fillText(data ? data.text : 'Set a city', pad, h - pad);
      if (data) {
        ctx.font = '500 12px -apple-system, sans-serif';
        ctx.fillStyle = E.rgba('#ffffff', 0.65);
        ctx.fillText('H ' + data.hi + '°  L ' + data.lo + '°', pad, h - pad - 18);
      }
    } else if (opt.type === 'battery') {
      const lvl = data && data.level != null ? Math.round(data.level * 100) : null;
      ctx.font = '700 42px "SF Pro Rounded", -apple-system, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(lvl == null ? '—' : lvl + '%', pad, h / 2 + 8);
      ctx.font = '500 12px -apple-system, sans-serif';
      ctx.fillStyle = E.rgba('#ffffff', 0.7);
      ctx.fillText(lvl == null ? 'Battery API not exposed' : (data.charging ? 'Charging' : 'On battery'), pad, h / 2 + 30);
      ctx.strokeStyle = E.rgba(tint, 0.5);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(w - 40, h / 2, 22, 0, Math.PI * 2);
      ctx.stroke();
      if (lvl != null) {
        ctx.strokeStyle = tint;
        ctx.beginPath();
        ctx.arc(w - 40, h / 2, 22, -Math.PI / 2, -Math.PI / 2 + (lvl / 100) * Math.PI * 2);
        ctx.stroke();
      }
    } else if (opt.type === 'calendar') {
      const d = new Date();
      ctx.font = '600 13px -apple-system, sans-serif';
      ctx.fillStyle = E.rgba('#ffffff', 0.7);
      ctx.fillText(d.toLocaleDateString(undefined, { weekday: 'long' }).toUpperCase(), pad, pad + 16);
      ctx.font = '700 64px "SF Pro Rounded", -apple-system, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(String(d.getDate()), pad, h / 2 + 26);
      ctx.font = '600 15px -apple-system, sans-serif';
      ctx.fillStyle = tint;
      ctx.fillText(d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), pad, h - pad);
      if (opt.size === 'large') {
        ctx.font = '500 13px -apple-system, sans-serif';
        for (let i = 0; i < 4; i++) {
          const dd = new Date(d.getTime() + (i + 1) * 86400000);
          ctx.fillStyle = E.rgba('#ffffff', 0.72);
          ctx.fillText(dd.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }), pad, h / 2 + 70 + i * 22);
        }
      }
    } else if (opt.type === 'system') {
      ctx.font = '600 12px -apple-system, sans-serif';
      ctx.fillStyle = E.rgba('#ffffff', 0.7);
      ctx.fillText('THIS DEVICE', pad, pad + 14);
      const rows = [['Screen', window.screen.width + '×' + window.screen.height], ['DPR', (window.devicePixelRatio || 1).toFixed(1) + '×'], ['Cores', navigator.hardwareConcurrency || '—'], ['Refresh', (A._studioFps ? A._studioFps + ' fps' : 'tap to test')]];
      rows.forEach((r, i) => {
        ctx.font = '600 13px -apple-system, sans-serif';
        ctx.fillStyle = E.rgba('#ffffff', 0.6);
        ctx.fillText(r[0], pad, pad + 42 + i * 26);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'right';
        ctx.fillText(String(r[1]), w - pad, pad + 42 + i * 26);
        ctx.textAlign = 'left';
      });
    } else if (opt.type === 'theme') {
      ctx.font = '700 26px "SF Pro Rounded", -apple-system, sans-serif';
      ctx.fillStyle = '#fff';
      const th = A.studioUI.allThemes().find((x) => x.id === S().themeId);
      ctx.fillText(th ? th.name : 'Aurora', pad, h / 2);
      ctx.font = '500 12px -apple-system, sans-serif';
      ctx.fillStyle = tint;
      ctx.fillText(S().wallpaper.effect, pad, h / 2 + 22);
    } else {
      ctx.font = '700 22px "SF Pro Rounded", -apple-system, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(opt.type === 'music' ? 'Now Playing' : 'Photo', pad, h / 2);
      ctx.font = '500 12px -apple-system, sans-serif';
      ctx.fillStyle = E.rgba('#ffffff', 0.65);
      ctx.fillText(opt.type === 'music' ? 'Live data needs the WidgetKit build' : 'Pick an image in the iOS widget', pad, h / 2 + 22);
    }
  }

  V.widgets = function () {
    const s = S();
    const w = s.widget;
    return `<div class="stack">
      <div class="grid g-2">
        <div class="stack">
          ${A.ui.card({ title: 'Preview', sub: `${w.size} · ${w.style}`, body: `<div class="widget-stage"><canvas data-widget></canvas></div>
            <div class="row mt-12" style="gap:8px;flex-wrap:wrap">
              <button class="btn btn-sm" data-act="widget-export">${A.icon('download', 13)} Export PNG</button>
              <button class="btn btn-sm" data-act="widget-fps">${A.icon('refresh', 13)} Test refresh</button>
            </div>` }) }
        </div>
        <div class="stack">
          ${A.ui.card({ title: 'Widget', body: `<div class="fx-grid">${A.studioWidgets.map((x) => `<button class="fx-tile ${x.id === w.id ? 'on' : ''}" data-widget-id="${x.id}"><span class="wt-glyph">${A.esc(x.name[0])}</span><span>${A.esc(x.name)}</span></button>`).join('')}</div>` })}
          ${A.ui.card({ title: 'Style & size', body: `
            <div class="field"><label class="label">Size</label><div class="seg small">${Object.keys(WIDGET_SIZES).map((k) => `<button class="${w.size === k ? 'active' : ''}" data-wsize="${k}">${k}</button>`).join('')}</div></div>
            <div class="field"><label class="label">Material</label><div class="seg small">${['glass', 'minimal', 'neon'].map((k) => `<button class="${w.style === k ? 'active' : ''}" data-wstyle="${k}">${k}</button>`).join('')}</div></div>
            <div class="field"><label class="label">Weather city</label><div class="row" style="gap:8px"><input class="input" data-city value="${A.esc(w.city || '')}" placeholder="London"><button class="btn btn-sm" data-act="weather">Load</button></div>
              <div class="hint" data-wstatus>Open-Meteo supplies live data. No key, no fake values.</div></div>` })}
        </div>
      </div>
      <div class="grid g-3">${A.studioWidgets.map((x) => `<div class="tweak-mini"><div class="strong">${A.esc(x.name)}</div><div class="tiny muted">${x.live ? 'Live data' : 'Static preview'} · ${x.sizes.join(' / ')}</div></div>`).join('')}</div>
      <div class="notice notice-info">${A.icon('info', 15)}<div>The WidgetKit sources ship in <span class="mono">ios/AuroraWidgets</span>. An app cannot draw widgets on the system Home Screen by itself — iOS requires a WidgetKit extension, and that ships in the Xcode project.</div></div>
    </div>`;
  };

  /* =============== CUSTOMISE =============== */
  V.customise = function () {
    const s = S();
    return `<div class="stack">
      <div class="grid g-2">
        ${A.ui.card({ title: 'Lock screen', sub: 'Preview + export', body: `
          <div class="phone-frame"><canvas data-lock></canvas></div>
          <div class="grid g-2 mt-12" style="gap:10px">
            <div class="field"><label class="label">Clock font</label><select class="select" data-clock="family">${A.studioFonts.map((f) => `<option ${f.family === s.clock.family ? 'selected' : ''}>${A.esc(f.family)}</option>`).join('')}</select></div>
            <div class="field"><label class="label">Colour</label><input type="color" class="color" data-clock="color" value="${s.clock.color}"></div>
          </div>
          <div class="field"><label class="label">Clock size <span class="muted">${s.clock.size}px</span></label><input type="range" min="60" max="140" value="${s.clock.size}" data-clock="size"></div>
          <div class="field"><label class="label">Clock height <span class="muted">${s.clock.y}%</span></label><input type="range" min="12" max="55" value="${s.clock.y}" data-clock="y"></div>
          <div class="row" style="gap:6px;flex-wrap:wrap">${['Weather', 'Battery', 'Calendar', 'Music'].map((p) => `<button class="chip ${(s.pills || []).includes(p) ? 'on' : ''}" data-pill="${p}">${p}</button>`).join('')}</div>
          <button class="btn btn-sm mt-10" data-act="lock-export">${A.icon('download', 13)} Export wallpaper</button>
          <div class="hint mt-8">iOS sets the real clock. This export is a wallpaper image; the widget row is a design reference.</div>` }) }
        ${A.ui.card({ title: 'Home screen', sub: 'Icon + layout preview', body: `
          <div class="phone-frame"><canvas data-home></canvas></div>
          <div class="grid g-2 mt-12" style="gap:10px">
            <div class="field"><label class="label">Icon style</label><select class="select" data-icon="style">${A.studioIconPacks.map((p) => `<option value="${p.style}" ${p.style === s.icons.style ? 'selected' : ''}>${A.esc(p.name)}</option>`).join('')}</select></div>
            <div class="field"><label class="label">Shape</label><select class="select" data-icon="shape">${A.studioShapes.map((x) => `<option ${x === s.icons.shape ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label class="label">Accent</label><input type="color" class="color" data-icon="tint" value="${s.icons.tint}"></div>
          <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-act="home-export">${A.icon('download', 13)} Export mockup</button><button class="btn btn-sm btn-primary" data-act="pack-download">${A.icon('download', 13)} Icon pack ZIP</button></div>
          <div class="hint mt-8">iOS cannot restyle system icons. Shortcuts launchers are the supported method; the ZIP contains every icon as PNG.</div>` }) }
      </div>

      ${A.ui.card({ title: 'Theme editor', sub: 'Your own theme', body: `
        <div class="grid g-2" style="gap:12px">
          <div class="field"><label class="label">Name</label><input class="input" data-newtheme="name" value="${A.esc(s.icons._name || 'My Theme')}"></div>
          <div class="field"><label class="label">Font</label><select class="select" data-newtheme="font">${A.studioFonts.map((f) => `<option ${f.family === s.font.family ? 'selected' : ''}>${A.esc(f.family)}</option>`).join('')}</select></div>
        </div>
        <div class="row mt-10" style="gap:10px">${s.wallpaper.palette.map((c, i) => `<div class="field" style="flex:1"><label class="label">Colour ${i + 1}</label><input type="color" class="color" value="${c}" data-pal="${i}"></div>`).join('')}</div>
        <div class="field mt-10"><label class="label">Wallpaper effect</label><select class="select" data-newtheme="effect">${A.studioWallpapers.map((x) => `<option value="${x.kind}" ${x.kind === s.wallpaper.effect ? 'selected' : ''}>${A.esc(x.name)}</option>`).join('')}</select></div>
        <div class="row mt-10" style="gap:8px"><button class="btn btn-sm btn-primary" data-act="save-theme">${A.icon('plus', 14)} Save theme</button><button class="btn btn-sm" data-act="export-current">${A.icon('download', 14)} Export</button></div>` }) }

      <div class="grid g-2">
        ${A.ui.card({ title: 'Control Centre', sub: 'Preview only', body: `<div class="cc-preview">${['Wi-Fi', 'Bluetooth', 'Focus', 'Music'].map((x) => `<div class="cc-tile"><span>${A.esc(x)}</span><b>On</b></div>`).join('')}<div class="cc-slider"><div class="cc-fill" style="width:64%"></div></div><div class="cc-slider"><div class="cc-fill" style="width:38%"></div></div></div>
          <div class="hint mt-10">iOS does not let apps restyle Control Centre. On a jailbroken device a rootless tweak can; none exists for iOS 27.</div>` }) }
        ${A.ui.card({ title: 'Status bar', sub: 'Preview only', body: `<div class="sb-preview"><span>9:41</span><span class="sb-right">${A.icon('wifi', 13)} ${A.icon('battery', 18)} 82%</span></div>
                    <div class="hint mt-10">The system status bar is protected. A jailbreak tweak can change it; Aurora only previews.</div>` })}
      </div>

      <div class="grid g-2">
        ${A.ui.card({ title: 'Gestures', sub: 'What your phone allows', body: `<div class="stack" style="gap:6px">${A.studioGestures.map((g) => { const ok = g.support === 'stock' || g.support === 'shortcuts'; return `<div class="stat-line"><span>${A.esc(g.name)}</span><b>${A.ui.badge(ok ? 'ok' : 'bad', A.studioReq(g.support).t)}</b></div>`; }).join('')}</div>
          <div class="hint mt-10">Back Tap and Shortcuts actions are real. Edge and shake gestures need a rootless jailbreak, which iOS 27 does not have.</div>` })}
        ${A.ui.card({ title: 'Sounds & haptics', sub: 'Generated, not sampled', body: `<div class="stack" style="gap:6px">${A.studioSounds.map((x) => `<div class="stat-line"><span>${A.esc(x.name)}</span><b class="row" style="gap:6px"><button class="btn btn-sm btn-ghost" data-sound="${x.id}">${A.icon('play', 13)} Play</button></b></div>`).join('')}</div>
          <div class="row mt-10" style="gap:6px;flex-wrap:wrap"><button class="btn btn-sm" data-haptic="light">Light tap</button><button class="btn btn-sm" data-haptic="success">Success</button><button class="btn btn-sm" data-haptic="error">Error</button></div>
          <div class="hint mt-10">Browser vibration only. Real haptics need the native app; ringtones export through GarageBand.</div>` })}
      </div>
    </div>`;
  };

  /* =============== AI =============== */
  V.ai = function () {
    const s = S();
    const gen = A._studioGen;
    return `<div class="stack">
      ${A.ui.card({ title: 'Describe a look', sub: 'Runs locally by default', body: `
        <textarea class="input" rows="3" data-prompt placeholder="Make my iPhone look like a futuristic cyberpunk gaming phone with neon animations and glass icons">${A.esc(A._studioPrompt || '')}</textarea>
        <div class="row mt-10" style="gap:6px;flex-wrap:wrap">${['Cyberpunk neon with glass icons', 'Calm OLED black and a serif font', 'Sunset retro gaming HUD', 'Space theme with a starfield'].map((x) => `<button class="chip" data-example="${A.esc(x)}">${A.esc(x)}</button>`).join('')}</div>
        <div class="row mt-12" style="gap:8px"><button class="btn btn-primary" data-act="generate">${A.icon('sparkles', 15)} Generate theme</button><span class="tiny muted">${s.ai.endpoint ? 'Using your model endpoint' : 'Local generator · no network calls'}</span></div>
        <div class="hint mt-8">The local generator maps words to real palettes, fonts, icon styles and wallpapers. It is not a language model and does not pretend to be one. Add your own proxy endpoint below to use a model.</div>` })}

      ${gen ? `<div class="grid g-2">
        <div class="stack">${A.ui.card({ title: gen.name, sub: 'Generated theme', body: `<canvas data-gen class="wp-preview" style="aspect-ratio:16/10;border-radius:16px"></canvas>
          <div class="row mt-10" style="gap:6px;flex-wrap:wrap">${gen.palette.map((c) => `<span class="swatch" style="background:${c}"></span>`).join('')}</div>
          <div class="stack mt-10" style="gap:4px">${(gen.reasons || []).map((r) => `<div class="tiny muted">· ${A.esc(r)}</div>`).join('')}</div>
          <div class="row mt-12" style="gap:8px"><button class="btn btn-sm btn-primary" data-act="apply-gen">Apply</button><button class="btn btn-sm" data-act="save-gen">Save</button><button class="btn btn-sm btn-ghost" data-act="export-gen">Export</button></div>` }) }</div>
        <div class="stack">${A.ui.card({ title: 'Full configuration', body: `<pre class="codeblock" style="max-height:340px;overflow:auto">${A.esc(JSON.stringify({ theme: { name: gen.name, palette: gen.palette, font: gen.font, icons: gen.icon, wallpaper: gen.wallpaper }, install: ['Export the wallpaper', 'Download the icon pack', 'Add icons with Shortcuts'] }, null, 2))}</pre>` }) }</div>
      </div>` : ''}

      <div class="grid g-2">
        ${A.ui.card({ title: 'Model endpoint', sub: 'Optional', body: `
          <div class="field"><label class="label">OpenAI-compatible base URL</label><input class="input mono" data-ai="endpoint" value="${A.esc(s.ai.endpoint || '')}" placeholder="https://your-proxy.example.com/v1"></div>
          <div class="field"><label class="label">Model</label><input class="input mono" data-ai="model" value="${A.esc(s.ai.model || '')}" placeholder="gpt-4o-mini"></div>
          <div class="hint">Point this at your own proxy. Aurora never stores an API key in the browser — put the key on the server. Leave it empty to stay fully offline.</div>` }) }
        ${A.ui.card({ title: 'Compatibility doctor', sub: 'Ask before you install', body: `
          <div class="field"><label class="label">Tweak</label><select class="select" data-doc>${A.studioTweaks.map((t) => `<option value="${A.esc(t.id)}">${A.esc(t.name)}</option>`).join('')}</select></div>
          <button class="btn btn-sm" data-act="doc">${A.icon('shield', 14)} Check</button>
          <div class="mt-12" data-docout>${A._docOut || '<div class="hint">Pick an entry to see why it can or cannot work.</div>'}</div>` }) }
      </div>
    </div>`;
  };

  /* =============== SETTINGS =============== */
  V.prefs = function () {
    const s = S();
    return `<div class="stack">
      <div class="grid g-2">
        ${A.ui.card({ title: 'Preview', body: `
          <div class="switch-row"><div class="switch-text"><strong>Reduce motion</strong><span>Fewer particles and slower animation.</span></div><button class="switch ${s.reduceMotion ? 'on' : ''}" data-ptoggle="reduceMotion"></button></div>
          <div class="switch-row"><div class="switch-text"><strong>Time reactive wallpapers</strong><span>Shift the palette by hour.</span></div><button class="switch ${s.wallpaper.timeReactive ? 'on' : ''}" data-ptoggle="timeReactive"></button></div>
          <div class="field mt-10"><label class="label">Default weather city</label><input class="input" data-ai="city" value="${A.esc(s.widget.city || '')}" placeholder="London"></div>` }) }
        ${A.ui.card({ title: 'Your data', body: `
          <div class="stat-line"><span>Themes generated</span><b>${(s.customThemes || []).length}</b></div>
          <div class="stat-line"><span>Favourites</span><b>${(s.favorites || []).length}</b></div>
          <div class="stat-line"><span>Plan entries</span><b>${(s.plan || []).length}</b></div>
          <div class="stat-line"><span>Storage used</span><b data-usage>checking…</b></div>
          <div class="row mt-12" style="gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-act="export-all">${A.icon('download', 14)} Export all</button><button class="btn btn-sm btn-ghost" data-act="reset-studio">${A.icon('refresh', 14)} Reset Studio</button></div>` }) }
      </div>
      <div class="notice notice-info">${A.icon('info', 15)}<div><b>Honest limits.</b> iOS 27 has no jailbreak. An app cannot set an animated wallpaper, restyle system icons, change the status bar or install fonts system-wide. Aurora exports files and writes Shortcuts steps for everything iOS allows, and labels the rest.</div></div>
      <div class="grid g-3">
        ${A.ui.card({ title: 'Deliverables', body: `<p class="hint">iOS, tweak, backend and web sources ship in the project ZIP. Checksums are in <span class="mono">SHA256SUMS.txt</span>.</p>` })}
        ${A.ui.card({ title: 'Docs', body: `<p class="hint">Compatibility, testing and API notes live in <span class="mono">docs/</span>.</p><button class="btn btn-sm mt-10" data-go="docs">Open docs</button>` })}
        ${A.ui.card({ title: 'Reset', body: `<p class="hint">Clears Studio state only. Certificates and jobs are untouched.</p>` })}
      </div>

      <div class="grid g-2">
        ${A.ui.card({ title: 'Automation plans', sub: 'Runs through Shortcuts', body: `<div class="stack" style="gap:6px">${A.studioAutomations.map((x) => `<div class="stat-line"><span><b>${A.esc(x.name)}</b><br><span class="tiny muted">${A.esc(x.trigger)} → ${A.esc(x.action)}</span></span><b><button class="btn btn-sm btn-ghost" data-automation="${x.id}">${A.icon('plus', 13)} Add</button></b></div>`).join('')}</div>
          <div class="row mt-10" style="gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-act="export-plan">${A.icon('download', 13)} Export plan</button><button class="btn btn-sm btn-ghost" data-act="copy-steps">${A.icon('copy', 13)} Copy steps</button></div>
          <div class="hint mt-10">${(s.automations || []).length} plan entries · ${(s.schedules || []).length} schedules. iOS runs them as Personal Automations; an app cannot run them in the background.</div>` })}
        ${A.ui.card({ title: 'Studio account', sub: 'Optional cloud sync', body: `
          <div class="field"><label class="label">Studio API URL</label><input class="input mono" data-cloud="endpoint" value="${A.esc((A._cloud || {}).endpoint || '')}" placeholder="http://127.0.0.1:8790"></div>
          <div class="grid g-2" style="gap:8px"><div class="field"><label class="label">Email</label><input class="input" data-cloud="email" autocomplete="email"></div><div class="field"><label class="label">Password</label><input class="input" type="password" data-cloud="password" autocomplete="current-password"></div></div>
          <div class="row mt-10" style="gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-act="cloud-auth">${A.icon('key', 13)} Sign in / register</button><button class="btn btn-sm" data-act="cloud-publish">${A.icon('upload', 13)} Publish theme</button><button class="btn btn-sm btn-ghost" data-act="cloud-pull">${A.icon('refresh', 13)} Pull store</button></div>
          <div class="hint mt-10">${A._cloudToken ? 'Signed in. Token kept in memory for this tab only.' : 'No account yet. The first account on a fresh server becomes admin.'}</div>` })}
      </div>
    </div>`;
  };

  /* =============== SCHEDULE + PLAN =============== */
  V.scheduleSheet = function () {
    const s = S();
    const body = $(`<div class="stack">
      <div class="field"><label class="label">Trigger</label><select class="select" data-sched="trigger">
        ${['Sunrise (07:00)', 'Morning (09:00)', 'Sunset (18:30)', 'Night (21:00)', 'Midnight (00:00)'].map((x) => `<option>${x}</option>`).join('')}
      </select></div>
      <div class="field"><label class="label">Wallpaper</label><select class="select" data-sched="effect">
        ${A.studioWallpapers.map((x) => `<option value="${x.kind}" ${x.kind === s.wallpaper.effect ? 'selected' : ''}>${A.esc(x.name)}</option>`).join('')}
      </select></div>
      <div class="field"><label class="label">Repeat</label><select class="select" data-sched="days">${['Every day', 'Weekdays', 'Weekend'].map((x) => `<option>${x}</option>`).join('')}</select></div>
      <div class="hint">iOS runs this as a Personal Automation in Shortcuts. Aurora writes the schedule; it cannot change the wallpaper in the background.</div>
      <div class="divider"></div>
      <div class="label">Saved schedules</div>
      <div data-schedlist>${scheduleList()}</div>
    </div>`);
    const foot = $(`<div class="row"><button class="btn btn-ghost" data-exp>${A.icon('download', 13)} Export plan</button><button class="btn btn-primary" data-save>${A.icon('plus', 13)} Add schedule</button></div>`);
    const close = A.sheet({ title: 'Wallpaper schedule', sub: 'Shortcuts automation', body, footer: foot });
    body.addEventListener('click', (e) => {
      const del = e.target.closest('[data-delsched]');
      if (!del) return;
      S().schedules.splice(+del.dataset.delsched, 1);
      A.save();
      body.querySelector('[data-schedlist]').innerHTML = scheduleList();
    });
    foot.querySelector('[data-exp]').onclick = () => exportPlan();
    foot.querySelector('[data-save]').onclick = () => {
      const trigger = body.querySelector('[data-sched="trigger"]').value;
      const effect = body.querySelector('[data-sched="effect"]').value;
      const days = body.querySelector('[data-sched="days"]').value;
      S().schedules = S().schedules || [];
      S().schedules.push({ trigger, effect, days, createdAt: Date.now() });
      A.save();
      body.querySelector('[data-schedlist]').innerHTML = scheduleList();
      A.toast('Schedule saved — add it in Shortcuts', 'ok');
    };
    void close;
  };

  function scheduleList() {
    const list = S().schedules || [];
    if (!list.length) return '<div class="hint">No schedules yet.</div>';
    return list.map((x, i) => `<div class="stat-line"><span>${A.esc(x.trigger)} · ${A.esc(x.days)}</span><b class="row" style="gap:6px"><span class="tiny muted">${A.esc(x.effect)}</span><button class="btn btn-sm btn-ghost" data-delsched="${i}">✕</button></b></div>`).join('');
  }

  function addAutomation(id) {
    const a = A.studioAutomations.find((x) => x.id === id);
    if (!a) return;
    S().automations = S().automations || [];
    S().automations.push({ id: a.id, name: a.name, trigger: a.trigger, action: a.action, createdAt: Date.now() });
    A.save();
    A.toast(a.name + ' added to your plan', 'ok');
    A.refresh();
  }

  function planText() {
    const s = S();
    const lines = ['Aurora automation plan', '']; 
    (s.automations || []).forEach((a) => lines.push('• ' + a.name + ': ' + a.trigger + ' → ' + a.action));
    (s.schedules || []).forEach((x) => lines.push('• Wallpaper: ' + x.trigger + ' (' + x.days + ') → ' + x.effect));
    lines.push('', 'Setup: Shortcuts → Automation → New Automation → choose the trigger → Add Action → Set Wallpaper (or Open App) → pick the exported image.');
    return lines.join('\n');
  }

  function exportPlan() {
    const s = S();
    A.downloadText(JSON.stringify({ format: 'aurora.automation-plan', version: 1, automations: s.automations || [], schedules: s.schedules || [], steps: planText() }, null, 2), 'aurora-plan.json', 'application/json');
    A.toast('Automation plan exported', 'ok');
  }

  function copySteps() {
    const text = planText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => A.toast('Steps copied to clipboard', 'ok')).catch(() => A.toast('Clipboard blocked by the browser', 'warn'));
    } else A.toast('Clipboard not available', 'warn');
  }

  /* =============== SOUND + HAPTICS =============== */
  let audioCtx = null;
  function playSound(id) {
    const snd = A.studioSounds.find((x) => x.id === id);
    if (!snd) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      let at = audioCtx.currentTime;
      snd.notes.forEach((freq) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = snd.wave;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.22, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + snd.dur + 0.18);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(at);
        osc.stop(at + snd.dur + 0.2);
        at += snd.dur;
      });
      A.toast('Playing ' + snd.name, 'ok');
    } catch (err) { A.toast('Audio unavailable: ' + err.message, 'warn'); }
  }

  function haptic(kind) {
    if (!navigator.vibrate) { A.toast('This browser does not expose haptics', 'warn'); return; }
    const pattern = kind === 'success' ? [12, 40, 18] : kind === 'error' ? [40, 60, 40] : [14];
    navigator.vibrate(pattern);
    A.toast('Haptic sent: ' + kind, 'ok');
  }

  /* =============== CLOUD SYNC =============== */
  function cloudBase() {
    return ((A._cloud || {}).endpoint || '').replace(/\/+$/, '');
  }

  async function cloudCall(path, opts) {
    const base = cloudBase();
    if (!base) throw new Error('Set the Studio API URL first');
    const headers = Object.assign({ 'content-type': 'application/json' }, (opts && opts.headers) || {});
    if (A._cloudToken) headers.authorization = 'Bearer ' + A._cloudToken;
    const res = await fetch(base + path, Object.assign({ headers }, opts));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || (res.status + ' ' + res.statusText));
    return data;
  }

  async function cloudAuth() {
    const c = A._cloud || {};
    if (!c.email || !c.password) { A.toast('Email and password required', 'warn'); return; }
    try {
      let out;
      try { out = await cloudCall('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: c.email, password: c.password }) }); }
      catch (err) { out = await cloudCall('/api/auth/register', { method: 'POST', body: JSON.stringify({ email: c.email, password: c.password }) }); }
      A._cloudToken = out.token;
      A.toast('Signed in as ' + out.user.displayName + ' (' + out.user.role + ')', 'ok');
      A.refresh();
    } catch (err) { A.toast('Cloud sign-in failed: ' + err.message, 'bad'); }
  }

  async function cloudPublish() {
    if (!A._cloudToken) { A.toast('Sign in first', 'warn'); return; }
    const s = S();
    const theme = A.studioUI.allThemes().find((x) => x.id === s.themeId) || A.studioThemes[0];
    try {
      const out = await cloudCall('/api/themes', { method: 'POST', body: JSON.stringify({
        name: theme.name, category: theme.category, description: theme.desc, palette: theme.palette,
        wallpaper: theme.wallpaper, font: theme.font, icon: theme.icon, tags: theme.tags
      }) });
      A.toast('Published “' + out.theme.name + '” to the store', 'ok');
    } catch (err) { A.toast('Publish failed: ' + err.message, 'bad'); }
  }

  async function cloudPull() {
    try {
      const out = await cloudCall('/api/themes?sort=new');
      A._cloudThemes = out.themes;
      A.toast(out.count + ' themes pulled from the store', 'ok');
    } catch (err) { A.toast('Pull failed: ' + err.message, 'bad'); }
  }

  V.scheduleList = scheduleList;
  V.playSound = playSound;
  V.haptic = haptic;
  V.addAutomation = addAutomation;
  V.exportPlan = exportPlan;
  V.copySteps = copySteps;
  V.cloudAuth = cloudAuth;
  V.cloudPublish = cloudPublish;
  V.cloudPull = cloudPull;

  A.studioViews.drawWidget = drawWidget;
})();
