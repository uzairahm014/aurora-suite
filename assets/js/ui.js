/* Aurora — shared UI helpers */
(function () {
  'use strict';
  const A = window.A;

  function ensureDefs() {
    if (document.getElementById('aurora-defs')) return;
    const div = document.createElement('div');
    div.id = 'aurora-defs';
    div.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    div.innerHTML = `<svg width="0" height="0" aria-hidden="true"><defs>
      <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#6ee7ff"/><stop offset=".5" stop-color="#7c5cff"/><stop offset="1" stop-color="#ff4ecd"/>
      </linearGradient>
    </defs></svg>`;
    document.body.appendChild(div);
  }

  const badge = (kind, text, dot) =>
    `<span class="badge badge-${kind}">${dot === false ? '' : '<span class="bd"></span>'}${A.esc(text)}</span>`;

  const head = (cfg) => `
    <div class="page-head">
      <div>
        ${cfg.eyebrow ? `<div class="eyebrow">${A.esc(cfg.eyebrow)}</div>` : ''}
        <h1 class="page-title">${cfg.title}</h1>
        ${cfg.sub ? `<p class="page-sub">${cfg.sub}</p>` : ''}
      </div>
      ${cfg.actions ? `<div class="head-actions">${cfg.actions}</div>` : ''}
    </div>`;

  const card = (cfg) => `
    <section class="card ${cfg.cls || ''}" ${cfg.id ? `id="${cfg.id}"` : ''}>
      ${cfg.title ? `<div class="card-head"><div>
        <div class="card-title">${cfg.title}</div>
        ${cfg.sub ? `<div class="card-sub">${cfg.sub}</div>` : ''}
      </div>${cfg.actions || ''}</div>` : ''}
      <div class="card-body">${cfg.body || ''}</div>
    </section>`;

  const empty = (icon, title, sub, action) => `
    <div class="empty">
      <div class="empty-ico">${A.icon(icon, 22)}</div>
      <strong>${A.esc(title)}</strong>
      <span>${sub}</span>
      ${action || ''}
    </div>`;

  const ring = (pct, label, size = 78) => {
    ensureDefs();
    const r = (size - 9) / 2;
    const c = 2 * Math.PI * r;
    const dash = Math.max(0.001, Math.min(1, pct)) * c;
    return `<div class="ring" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="5"/>
        <circle class="ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="5"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c - dash).toFixed(1)}"/>
      </svg>
      <div class="ring-label">${label}</div>
    </div>`;
  };

  const spark = (canvas, values, hue = 265) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 120, h = canvas.clientHeight || 52;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    if (!values.length) return;
    const max = Math.max(...values), min = Math.min(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => [ (i / (values.length - 1 || 1)) * w, h - 4 - ((v - min) / span) * (h - 12) ]);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `hsla(${hue},90%,68%,.28)`);
    grad.addColorStop(1, 'hsla(265,90%,60%,0)');
    ctx.beginPath();
    ctx.moveTo(0, h);
    pts.forEach(([x, y], i) => { if (i === 0) ctx.lineTo(x, y); else ctx.lineTo(x, y); });
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = `hsl(${hue},92%,70%)`;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    const last = pts[pts.length - 1];
    ctx.beginPath(); ctx.arc(last[0] - 1, last[1], 2, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  };

  const copyBlock = (code) => `
    <div class="codeblock"><button class="code-copy" type="button">Copy</button>${A.esc(code)}</div>`;

  A.ui = { ensureDefs, badge, head, card, empty, ring, spark, copyBlock };

  /* delegated copy buttons */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.code-copy');
    if (!b) return;
    const code = b.parentElement.textContent.replace(/^Copy/, '').trim();
    A.copy(code);
  });
})();
