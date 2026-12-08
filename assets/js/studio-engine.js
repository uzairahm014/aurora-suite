/* Aurora Studio — wallpaper renderer, theme generator, icon renderer, weather.
   All drawing is real canvas work. No stock images, no fake data. */
(function () {
  'use strict';
  const A = window.A;

  const DEFAULTS = {
    themeId: 'aurora-neon',
    wallpaper: { effect: 'aurora', palette: ['#6ee7ff', '#7c5cff', '#ff4ecd'], speed: 1, depth: true, weather: false, weatherTint: '#8a93a8', timeReactive: true },
    icons: { packId: 'glass', shape: 'squircle', style: 'glass', tint: '#7c5cff' },
    font: { family: 'SF Pro Display', scale: 100, tracking: 0 },
    clock: { family: 'SF Pro Rounded', size: 96, y: 34, color: '#ffffff', weight: 700 },
    widget: { id: 'clock', size: 'medium', style: 'glass', city: '' },
    ai: { endpoint: '', model: 'gpt-4o-mini' },
    favorites: [], reviews: {}, customFonts: [], plan: [], automations: [], pills: ['Weather', 'Battery'], pairs: [], schedules: [], tweakOptions: {}
  };

  /* Merge missing keys IN PLACE. Replacing nested objects here would discard
     writes such as `S().wallpaper.weather = true`, because the left and right
     sides of an assignment each call st(). */
  function st() {
    if (!A.state.studio) A.state.studio = JSON.parse(JSON.stringify(DEFAULTS));
    for (const k of Object.keys(DEFAULTS)) {
      const def = DEFAULTS[k];
      if (A.state.studio[k] === undefined) {
        A.state.studio[k] = JSON.parse(JSON.stringify(def));
      } else if (def && typeof def === 'object' && !Array.isArray(def)) {
        const cur = A.state.studio[k];
        if (!cur || typeof cur !== 'object') { A.state.studio[k] = JSON.parse(JSON.stringify(def)); continue; }
        for (const dk of Object.keys(def)) if (cur[dk] === undefined) cur[dk] = JSON.parse(JSON.stringify(def[dk]));
      }
    }
    return A.state.studio;
  }

  /* ---------------- colour ---------------- */
  function hexToRgb(hex) {
    const h = String(hex || '#7c5cff').replace('#', '');
    const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const v = parseInt(n.slice(0, 6), 16);
    return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
  }
  const rgba = (hex, a) => {
    const c = hexToRgb(hex);
    return `rgba(${c.r},${c.g},${c.b},${a})`;
  };
  const mix = (a, b, t) => {
    const A1 = hexToRgb(a), B1 = hexToRgb(b);
    const r = Math.round(A1.r + (B1.r - A1.r) * t);
    const g = Math.round(A1.g + (B1.g - A1.g) * t);
    const bl = Math.round(A1.b + (B1.b - A1.b) * t);
    return '#' + [r, g, bl].map((x) => x.toString(16).padStart(2, '0')).join('');
  };
  const lum = (hex) => {
    const c = hexToRgb(hex);
    return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
  };

  /* ---------------- wallpaper effects ---------------- */
  /* Room for the Reduce-motion preference: fewer particles, slower clock. */
  function motion() {
    const s = A.state && A.state.studio;
    return s && s.reduceMotion ? 0.35 : 1;
  }

  function base(ctx, w, h, palette, black) {
    const bg = black ? '#000000' : mix(palette[2] || '#0b0b12', '#05060a', 0.72);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, bg);
    g.addColorStop(1, '#04050a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  const FX = {
    aurora(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const cx = w * (0.3 + i * 0.2) + Math.sin(t * 0.22 + i * 2.1) * w * 0.24;
        const cy = h * (0.3 + 0.13 * i) + Math.cos(t * 0.18 + i) * h * 0.16;
        const rad = Math.max(w, h) * (0.45 + i * 0.1);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, rgba(p[i % p.length], 0.5));
        g.addColorStop(0.5, rgba(p[(i + 1) % p.length], 0.16));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalCompositeOperation = 'source-over';
    },

    particles(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      const n = Math.round(Math.min(120, Math.round((w * h) / 14000)) * motion());
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const seed = i * 12.9898;
        const depth = ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1;
        const x = ((Math.sin(seed * 1.7 + t * 0.12 * (0.4 + depth)) * 0.5 + 0.5) * w);
        const y = (((Math.cos(seed * 2.3) * 0.5 + 0.5) * h + t * 9 * (0.3 + depth)) % h);
        const r = 0.7 + depth * 2.1;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
        g.addColorStop(0, rgba(p[i % p.length], 0.85));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },

    waves(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      for (let layer = 0; layer < 5; layer++) {
        const amp = h * (0.03 + layer * 0.014);
        const baseY = h * (0.48 + layer * 0.09);
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) {
          const y = baseY + Math.sin(x / (w * 0.16) + t * (0.5 + layer * 0.12) + layer) * amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, baseY - amp, 0, h);
        g.addColorStop(0, rgba(p[layer % p.length], 0.32));
        g.addColorStop(1, rgba(p[(layer + 1) % p.length], 0.03));
        ctx.fillStyle = g;
        ctx.fill();
      }
    },

    neonGrid(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      const horizon = h * 0.56;
      const glow = ctx.createLinearGradient(0, horizon - h * 0.2, 0, horizon);
      glow.addColorStop(0, 'rgba(0,0,0,0)');
      glow.addColorStop(1, rgba(p[1], 0.35));
      ctx.fillStyle = glow;
      ctx.fillRect(0, horizon - h * 0.2, w, h * 0.2);

      ctx.strokeStyle = rgba(p[0], 0.5);
      ctx.lineWidth = Math.max(1, w / 900);
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * w * 0.035, horizon);
        ctx.lineTo(w / 2 + i * w * 0.42, h);
        ctx.stroke();
      }
      const scroll = (t * 0.22) % 1;
      for (let i = 0; i < 22; i++) {
        const k = (i + scroll) / 22;
        const y = horizon + Math.pow(k, 2.4) * (h - horizon);
        ctx.globalAlpha = 0.1 + k * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = rgba(p[2], 0.9);
      ctx.lineWidth = Math.max(1.4, w / 500);
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      ctx.lineTo(w, horizon);
      ctx.stroke();
      const sun = ctx.createRadialGradient(w / 2, horizon, 0, w / 2, horizon, w * 0.34);
      sun.addColorStop(0, rgba(p[2], 0.30));
      sun.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, horizon - w * 0.34, w, w * 0.34);
    },

    liquid(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const cx = w * 0.5 + Math.sin(t * (0.16 + i * 0.03) + i * 1.7) * w * 0.28;
        const cy = h * 0.55 + Math.cos(t * (0.13 + i * 0.04) + i * 2.2) * h * 0.24;
        const r = Math.min(w, h) * (0.2 + i * 0.045);
        const g = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
        g.addColorStop(0, rgba(p[i % p.length], 0.42));
        g.addColorStop(0.7, rgba(p[(i + 2) % p.length], 0.12));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },

    starfield(ctx, w, h, p, t) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      const n = Math.round(Math.min(220, Math.round((w * h) / 9000)) * motion());
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const seed = i * 7.31;
        const start = ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1;
        const z = (start + t * 0.045) % 1;
        const ang = seed * 2.399;
        const dist = Math.pow(z, 2) * Math.max(w, h) * 0.75;
        const x = w / 2 + Math.cos(ang) * dist;
        const y = h / 2 + Math.sin(ang) * dist;
        const size = 0.4 + z * 2.2;
        ctx.fillStyle = rgba(i % 5 === 0 ? p[0] : '#ffffff', 0.25 + z * 0.75);
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },

    gradientFlow(ctx, w, h, p, t) {
      const ang = t * 0.08;
      const x = Math.cos(ang) * w * 0.5 + w * 0.5;
      const y = Math.sin(ang) * h * 0.5 + h * 0.5;
      const g = ctx.createLinearGradient(w - x, h - y, x, y);
      g.addColorStop(0, mix(p[0], '#05060a', 0.55));
      g.addColorStop(0.45, mix(p[1], '#05060a', 0.35));
      g.addColorStop(1, mix(p[2], '#05060a', 0.6));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const g2 = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.6);
      g2.addColorStop(0, rgba(p[0], 0.22));
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    },

    radar(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      const cx = w / 2, cy = h * 0.52;
      const R = Math.min(w, h) * 0.42;
      ctx.strokeStyle = rgba(p[0], 0.28);
      ctx.lineWidth = Math.max(1, w / 800);
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (R * i) / 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
      ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
      ctx.stroke();
      const sweep = t * 1.1;
      const g = ctx.createConicGradient ? ctx.createConicGradient(sweep, cx, cy) : null;
      if (g) {
        g.addColorStop(0, rgba(p[0], 0.55));
        g.addColorStop(0.12, rgba(p[0], 0.05));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = rgba(p[0], 0.7);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
        ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.7;
        const d = R * (0.35 + (i % 3) * 0.18);
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        ctx.fillStyle = rgba(p[2], 0.7);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.5, w / 500), 0, Math.PI * 2);
        ctx.fill();
      }
    },

    matrix(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      const fontSize = Math.max(12, Math.round(w / 34));
      ctx.font = `600 ${fontSize}px Menlo, monospace`;
      ctx.textBaseline = 'top';
      const cols = Math.ceil(w / (fontSize * 0.9));
      const glyphs = 'アイウエオカキクケコ01ABCDEF<>/\\';
      for (let c = 0; c < cols; c++) {
        const seed = Math.sin(c * 91.7) * 43758.5453;
        const speed = 26 + ((seed % 1 + 1) % 1) * 46;
        const offset = ((seed % 1 + 1) % 1) * h;
        const head = ((t * speed + offset) % (h + 200)) - 100;
        for (let k = 0; k < 14; k++) {
          const y = head - k * fontSize * 1.15;
          if (y < -fontSize || y > h) continue;
          const ch = glyphs[Math.floor(Math.abs(Math.sin(c * 3.1 + k * 0.7)) * glyphs.length) % glyphs.length];
          ctx.fillStyle = rgba(k === 0 ? '#ffffff' : p[0], Math.max(0, 0.85 - k * 0.06));
          ctx.fillText(ch, c * fontSize * 0.9, y);
        }
      }
    },

    bokeh(ctx, w, h, p, t) {
      base(ctx, w, h, p);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < Math.round(16 * motion()); i++) {
        const seed = i * 3.77;
        const x = (((Math.sin(seed) * 0.5 + 0.5) * w) + Math.sin(t * 0.11 + i) * w * 0.05) % w;
        const y = (((Math.cos(seed) * 0.5 + 0.5) * h) + Math.cos(t * 0.09 + i) * h * 0.05) % h;
        const r = Math.min(w, h) * (0.04 + ((i % 5) / 5) * 0.11);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(p[i % p.length], 0.30));
        g.addColorStop(0.75, rgba(p[i % p.length], 0.12));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  };

  /* Optional time / weather reactivity: shift the palette by hour. */
  function reactivePalette(palette, spec) {
    if (!spec.timeReactive) return palette;
    const hr = new Date().getHours();
    const night = hr < 6 || hr >= 20;
    const dusk = hr >= 18 && hr < 20;
    if (night) return palette.map((c) => mix(c, '#0a1030', 0.42));
    if (dusk) return palette.map((c) => mix(c, '#ff7a3d', 0.22));
    return palette;
  }

  function render(canvas, spec, timeMs, size) {
    const dpr = size ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = size ? size.w : (canvas.clientWidth || 360);
    const h = size ? size.h : (canvas.clientHeight || 640);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = (timeMs / 1000) * (spec.speed == null ? 1 : spec.speed);
    let palette = reactivePalette(spec.palette || DEFAULTS.wallpaper.palette, spec);
    if (spec.weather && spec.weatherTint) palette = palette.map((c) => mix(c, spec.weatherTint, 0.22));
    const fx = FX[spec.effect] || FX.aurora;
    fx(ctx, w, h, palette, t);
    if (spec.depth) {
      const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, w, h);
    }
  }

  let raf = null;
  let current = null;
  function play(canvas, getSpec) {
    stop();
    current = { canvas, getSpec };
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { render(canvas, getSpec(), 0); return; }
    let last = 0;
    const loop = (ts) => {
      if (!canvas.isConnected) { stop(); return; }
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const cap = motion() < 1 ? 34 : 12;
      if (ts - last < cap) return; // cap ~80 fps, plenty for 120 Hz displays
      last = ts;
      render(canvas, getSpec(), ts);
    };
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    current = null;
  }

  /* ---------------- icon renderer ---------------- */
  function shapePath(ctx, x, y, s, shape) {
    const r = shape === 'circle' ? s / 2 : shape === 'rounded' ? s * 0.26 : s * 0.225;
    ctx.beginPath();
    if (shape === 'hex') {
      const cx = x + s / 2, cy = y + s / 2, R = s / 2;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      return;
    }
    if (ctx.roundRect) { ctx.roundRect(x, y, s, s, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + s, y, x + s, y + s, r);
    ctx.arcTo(x + s, y + s, x, y + s, r);
    ctx.arcTo(x, y + s, x, y, r);
    ctx.arcTo(x, y, x + s, y, r);
    ctx.closePath();
  }

  function drawIcon(ctx, x, y, s, opt) {
    const style = opt.style || 'glass';
    const tint = opt.tint || '#7c5cff';
    const accent2 = opt.accent2 || '#6ee7ff';
    const glyph = (opt.glyph || 'A').slice(0, 2).toUpperCase();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = s * 0.08;
    ctx.shadowOffsetY = s * 0.02;
    shapePath(ctx, x, y, s, opt.shape || 'squircle');

    if (style === 'neon') {
      ctx.fillStyle = '#05060a';
      ctx.fill();
      ctx.shadowColor = rgba(tint, 0.9);
      ctx.shadowBlur = s * 0.12;
      ctx.lineWidth = Math.max(1.5, s * 0.028);
      ctx.strokeStyle = tint;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    } else if (style === 'mono') {
      const g = ctx.createLinearGradient(x, y, x + s, y + s);
      g.addColorStop(0, tint);
      g.addColorStop(1, mix(tint, '#000000', 0.35));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    } else if (style === '3d') {
      const g = ctx.createLinearGradient(x, y, x, y + s);
      g.addColorStop(0, mix(tint, '#ffffff', 0.35));
      g.addColorStop(0.5, tint);
      g.addColorStop(1, mix(tint, '#000000', 0.55));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = Math.max(1, s * 0.012);
      ctx.stroke();
    } else if (style === 'minimal') {
      ctx.fillStyle = 'rgba(10,12,20,0.85)';
      ctx.fill();
      ctx.strokeStyle = rgba(tint, 0.85);
      ctx.lineWidth = Math.max(1.2, s * 0.02);
      ctx.stroke();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    } else if (style === 'solid') {
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    } else {
      const g = ctx.createLinearGradient(x, y, x + s, y + s);
      g.addColorStop(0, 'rgba(255,255,255,0.30)');
      g.addColorStop(0.45, rgba(tint, 0.42));
      g.addColorStop(1, rgba(accent2, 0.20));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1, s * 0.012);
      ctx.stroke();
      const hl = ctx.createLinearGradient(x, y, x, y + s * 0.5);
      hl.addColorStop(0, 'rgba(255,255,255,0.28)');
      hl.addColorStop(1, 'rgba(255,255,255,0)');
      shapePath(ctx, x, y, s, opt.shape || 'squircle');
      ctx.fillStyle = hl;
      ctx.fill();
    }

    const dark = style === 'mono' || style === 'solid' || style === '3d';
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.94)' : (lum(tint) > 0.6 ? '#0a0b12' : '#ffffff');
    ctx.font = `700 ${Math.round(s * 0.38)}px "SF Pro Rounded", "SF Pro Display", -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, x + s / 2, y + s / 2 + s * 0.02);
    ctx.restore();
  }

  function iconCanvas(opt, size) {
    const s = size || 512;
    const canvas = document.createElement('canvas');
    canvas.width = s; canvas.height = s;
    const ctx = canvas.getContext('2d');
    drawIcon(ctx, 0, 0, s, opt);
    return canvas;
  }

  const blobOf = (canvas) => new Promise((res) => canvas.toBlob(res, 'image/png'));

  /* ---------------- theme generator ---------------- */
  const KEYWORDS = [
    { re: /cyber|neon|glitch|hack|matrix/i, cat: 'Cyberpunk', palette: ['#00ffc6', '#00a3ff', '#ff00a8'], effect: 'neonGrid', font: 'Menlo', icon: 'neon', tag: 'cyberpunk' },
    { re: /gaming|gamer|fps|esport|hud/i, cat: 'Gaming', palette: ['#ff2d55', '#7c5cff', '#00e5ff'], effect: 'radar', font: 'Menlo', icon: 'neon', tag: 'gaming' },
    { re: /minimal|clean|simple|quiet|calm/i, cat: 'Minimal', palette: ['#ffffff', '#a3abc0', '#4a5164'], effect: 'gradientFlow', font: 'Helvetica Neue', icon: 'minimal', tag: 'minimal' },
    { re: /space|star|galaxy|cosmic|nasa/i, cat: 'Cosmic', palette: ['#c084fc', '#4f6bff', '#0b1020'], effect: 'starfield', font: 'Avenir Next', icon: 'glass', tag: 'space' },
    { re: /ocean|water|wave|liquid|aqua/i, cat: 'Fluid', palette: ['#6ee7ff', '#1e8a6e', '#0b3d33'], effect: 'waves', font: 'Avenir Next', icon: 'glass', tag: 'water' },
    { re: /sunset|warm|orange|sun|gold|amber/i, cat: 'Cinematic', palette: ['#ff9a3c', '#ff4ecd', '#7c5cff'], effect: 'bokeh', font: 'Futura', icon: '3d', tag: 'warm' },
    { re: /luxury|elegant|gold|premium|classy/i, cat: 'Luxury', palette: ['#ffd479', '#c98b2e', '#3a230b'], effect: 'bokeh', font: 'Didot', icon: '3d', tag: 'luxury' },
    { re: /black|oled|dark|stealth/i, cat: 'Minimal', palette: ['#0b0b0f', '#1b1b26', '#6ee7ff'], effect: 'starfield', font: 'SF Pro Display', icon: 'mono', tag: 'oled' },
    { re: /nature|forest|green|plant|mint/i, cat: 'Organic', palette: ['#9df9d3', '#54d6b1', '#0b3d33'], effect: 'liquid', font: 'Avenir Next', icon: 'rounded', tag: 'green' },
    { re: /retro|vapor|80s|synth/i, cat: 'Retro', palette: ['#ff4ecd', '#7c5cff', '#6ee7ff'], effect: 'neonGrid', font: 'Futura', icon: 'neon', tag: 'retro' }
  ];

  function localGenerate(prompt) {
    const text = String(prompt || '').toLowerCase();
    const hits = KEYWORDS.filter((k) => k.re.test(text));
    const base = hits[0] || KEYWORDS[0];
    const second = hits[1];
    const palette = second ? [base.palette[0], second.palette[0], mix(base.palette[1], second.palette[1], 0.5)] : base.palette.slice();
    const words = String(prompt || '').trim().split(/\s+/).filter((w) => w.length > 3).slice(0, 3);
    const name = words.length ? words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') : base.cat + ' Theme';
    const reasons = [];
    reasons.push('Matched “' + base.cat + '” styling from your description.');
    if (second) reasons.push('Blended a second influence: ' + second.cat + '.');
    reasons.push('Icon style: ' + base.icon + '. Font: ' + base.font + '.');
    reasons.push('Animated wallpaper: ' + base.effect + ', tuned for OLED black.');
    return {
      id: 'gen-' + Date.now().toString(36),
      name, category: base.cat, palette,
      wallpaper: base.effect, font: base.font, icon: base.icon,
      tags: [base.tag, 'generated'],
      desc: 'Generated on this device from: “' + String(prompt || '').slice(0, 120) + '”.',
      author: 'Aurora Studio (local)', demo: false, rating: null, downloads: 0,
      reasons
    };
  }

  async function remoteGenerate(prompt, endpoint, model) {
    const url = endpoint.replace(/\/+$/, '') + '/chat/completions';
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        temperature: 0.8,
        messages: [
          { role: 'system', content: 'You design iPhone themes. Reply with JSON only: {"name","category","palette":[3 hex],"wallpaper","font","icon","desc"}. wallpaper is one of aurora,particles,waves,neonGrid,liquid,starfield,gradientFlow,radar,matrix,bokeh. icon is one of glass,neon,mono,3d,minimal,solid. font is an iOS system font name.' },
          { role: 'user', content: String(prompt) }
        ]
      })
    });
    if (!res.ok) throw new Error('Model endpoint returned ' + res.status);
    const data = await res.json();
    const raw = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    const json = JSON.parse(String(raw).replace(/^```json\s*|```$/g, '').trim());
    return Object.assign(localGenerate(prompt), json, { id: 'gen-' + Date.now().toString(36), author: 'Aurora Studio (model)' });
  }

  /* ---------------- weather ---------------- */
  const weatherCache = new Map();
  async function weather(city) {
    const key = (city || 'London').trim();
    if (weatherCache.has(key) && Date.now() - weatherCache.get(key).at < 15 * 60 * 1000) return weatherCache.get(key).data;
    const geo = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=' + encodeURIComponent(key));
    const gj = await geo.json();
    const place = gj.results && gj.results[0];
    if (!place) throw new Error('City not found');
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`);
    const w = await r.json();
    const code = w.current.weather_code;
    const map = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 61: 'Rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm' };
    const data = {
      city: place.name, country: place.country_code,
      temp: Math.round(w.current.temperature_2m),
      humidity: w.current.relative_humidity_2m,
      wind: Math.round(w.current.wind_speed_10m),
      hi: Math.round(w.daily.temperature_2m_max[0]),
      lo: Math.round(w.daily.temperature_2m_min[0]),
      text: map[code] || 'Weather', at: Date.now()
    };
    weatherCache.set(key, { at: Date.now(), data });
    return data;
  }

  /* ---------------- fonts ---------------- */
  let fontSeq = 0;
  async function loadFont(file) {
    if (!file) throw new Error('No file');
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error('Use a TTF or OTF file');
    const family = 'AuroraCustom' + (++fontSeq) + Date.now().toString(36).slice(-3);
    const buf = await file.arrayBuffer();
    const face = new FontFace(family, buf);
    await face.load();
    document.fonts.add(face);
    const rec = { family, name: file.name.replace(/\.[^.]+$/, ''), size: file.size, addedAt: Date.now() };
    const s = st();
    s.customFonts.push(rec);
    A.save();
    return rec;
  }

  /* ---------------- export / import ---------------- */
  function exportTheme(theme) {
    const s = st();
    return JSON.stringify({
      format: 'aurora.theme', version: 2, exportedAt: new Date().toISOString(),
      theme: {
        id: theme.id, name: theme.name, author: theme.author, category: theme.category,
        palette: theme.palette, wallpaper: theme.wallpaper, font: theme.font, icon: theme.icon,
        tags: theme.tags, desc: theme.desc
      },
      config: { icons: s.icons, font: s.font, clock: s.clock, widget: s.widget }
    }, null, 2);
  }

  function parseTheme(text) {
    let j;
    try { j = JSON.parse(text); } catch (e) { throw new Error('Not valid JSON'); }
    if (!j || j.format !== 'aurora.theme' || !j.theme) throw new Error('Not an Aurora theme file');
    const t = j.theme;
    if (!Array.isArray(t.palette) || t.palette.length < 2) throw new Error('Theme palette is missing');
    if (!FX[t.wallpaper]) t.wallpaper = 'aurora';
    return { theme: Object.assign({ demo: false, rating: null, downloads: 0, tags: [] }, t), config: j.config || {} };
  }

  A.studioEngine = {
    st, render, play, stop, iconCanvas, blobOf, drawIcon,
    generate: localGenerate, remoteGenerate, weather, loadFont,
    exportTheme, parseTheme, hexToRgb, mix, rgba, lum, DEFAULTS, FX
  };
})();
