/* Aurora guide helper: offline status line and saved step progress.
   Works on the plain guide pages. No upload, no account, storage on the device only. */
(function () {
  'use strict';

  var STORE = 'aurora.progress.v1';
  var page = location.pathname.replace(/\/+$/, '') || '/index.html';

  /* ---------- styles ---------- */
  var css = ''
    + '.ap-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 18px;padding:12px 14px;border:1px solid #232a3d;border-radius:14px;background:#0e1119;color:#e8ecf6;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;position:sticky;top:8px;z-index:20;box-shadow:0 6px 20px #06070ccc;backdrop-filter:blur(8px)}'
    + '.ap-bar b{font-weight:600}'
    + '.ap-track{flex:1 1 120px;min-width:80px;height:6px;border-radius:99px;background:#1b2131;overflow:hidden}'
    + '.ap-track i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#6ee7ff,#7c5cff 55%,#ff4ecd);transition:width .2s}'
    + '.ap-net{font-size:12px;color:#8b93a7;display:flex;align-items:center;gap:6px}'
    + '.ap-net:before{content:"";width:7px;height:7px;border-radius:99px;background:#8b93a7;display:inline-block}'
    + '.ap-net[data-state="ready"]:before{background:#3ee08f}'
    + '.ap-net[data-state="offline"]{color:#ffc46b}'
    + '.ap-net[data-state="offline"]:before{background:#ffb020}'
    + '.ap-reset{appearance:none;border:1px solid #232a3d;background:#141a28;color:#e8ecf6;font:inherit;font-size:13px;padding:6px 11px;border-radius:9px;cursor:pointer}'
    + '.ap-done{appearance:none;margin-left:10px;border:1px solid #2c344a;background:#141a28;color:#aeb7cc;font:inherit;font-size:12px;padding:3px 9px;border-radius:8px;cursor:pointer;vertical-align:baseline;white-space:nowrap}'
    + '.ap-done[aria-pressed="true"]{border-color:#3ee08f;color:#0a120c;background:#3ee08f}'
    + 'li.ap-ticked{color:#9fb0c8}'
    + 'li.ap-ticked .ap-done{background:#3ee08f}'
    + '@media(max-width:430px){.ap-bar{font-size:13px;padding:10px 12px}.ap-net{width:100%}}';

  function addCss() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ---------- storage ---------- */
  function readAll() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function readPage() {
    var all = readAll();
    var list = all[page];
    return Array.isArray(list) ? list : [];
  }
  function writePage(list) {
    var all = readAll();
    if (list.length) all[page] = list; else delete all[page];
    try { localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) { /* private mode */ }
  }

  function hash(text) {
    var h = 5381;
    var s = String(text || '').trim().slice(0, 80);
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  /* ---------- progress ---------- */
  function steps() {
    var main = document.querySelector('main') || document.body;
    return Array.prototype.slice.call(main.querySelectorAll('ol > li')).filter(function (li) {
      // Skip a list that holds other lists (the toolkit cards), navigation and empty rows.
      return !li.closest('nav') && !li.querySelector('ol') && !li.querySelector('.ap-done') && (li.textContent || '').trim().length > 3;
    });
  }

  function build() {
    var list = steps();
    var host = document.querySelector('main') || document.body;
    if (!list.length) {
      // A page with no steps still gets the offline line.
      var only = document.createElement('div');
      only.className = 'ap-bar';
      only.innerHTML = '<span class="ap-net">Saving this page…</span>';
      host.insertBefore(only, host.firstChild);
      netLine();
      return;
    }
    var done = readPage();
    var bar = document.createElement('div');
    bar.className = 'ap-bar';
    bar.innerHTML = '<b class="ap-count">0 of 0 steps done</b><div class="ap-track"><i></i></div>'
      + '<button class="ap-reset" type="button">Start over</button><span class="ap-net">Saving this page…</span>';
    host.insertBefore(bar, host.firstChild);

    var count = bar.querySelector('.ap-count');
    var fill = bar.querySelector('.ap-track i');

    list.forEach(function (li) {
      var id = hash(li.textContent);
      li.dataset.apId = id;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'ap-done';
      button.textContent = 'Done';
      button.setAttribute('aria-label', 'Mark this step done');
      button.addEventListener('click', function () {
        var current = readPage();
        var at = current.indexOf(id);
        if (at === -1) current.push(id); else current.splice(at, 1);
        writePage(current);
        paint();
      });
      li.appendChild(button);
    });

    function paint() {
      var saved = readPage();
      var ticked = 0;
      list.forEach(function (li) {
        var on = saved.indexOf(li.dataset.apId) !== -1;
        li.classList.toggle('ap-ticked', on);
        var b = li.querySelector('.ap-done');
        if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'Ticked' : 'Done'; }
        if (on) ticked++;
      });
      var total = list.length;
      count.textContent = ticked + ' of ' + total + ' steps done';
      fill.style.width = (total ? Math.round((ticked / total) * 100) : 0) + '%';
      document.documentElement.dataset.stepsDone = String(ticked);
      document.documentElement.dataset.stepsTotal = String(total);
    }

    bar.querySelector('.ap-reset').addEventListener('click', function () {
      writePage([]);
      paint();
    });

    paint();
  }

  /* ---------- offline status ---------- */
  function netLine() {
    var el = document.querySelector('.ap-net');
    if (!el) return;
    if (!navigator.onLine) {
      el.dataset.state = 'offline';
      el.textContent = 'You are offline · saved pages still open';
    } else if (el.dataset.cached === '1') {
      el.dataset.state = 'ready';
      el.textContent = 'Offline ready · this page is saved';
    } else {
      el.dataset.state = 'saving';
      el.textContent = 'Saving this page for offline use…';
    }
  }

  function offline() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) {
      var el = document.querySelector('.ap-net');
      if (el) { el.dataset.state = 'offline'; el.textContent = 'Offline save needs the live site over https'; }
      return;
    }
    navigator.serviceWorker.register('/sw.js').then(function (reg) {
      var ready = navigator.serviceWorker.ready;
      var mark = function () {
        var el = document.querySelector('.ap-net');
        if (el) el.dataset.cached = '1';
        netLine();
      };
      if (navigator.serviceWorker.controller) mark();
      else navigator.serviceWorker.addEventListener('controllerchange', mark);
      ready.then(function () {
        if (reg.active) mark();
      });
    }).catch(function () {
      var el = document.querySelector('.ap-net');
      if (el) { el.dataset.state = 'offline'; el.textContent = 'Offline save is off in this browser'; }
    });
    window.addEventListener('online', netLine);
    window.addEventListener('offline', netLine);
  }

  function start() {
    addCss();
    build();
    offline();
    netLine();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
