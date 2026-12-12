/* Aurora guide helper: offline status line and saved step progress.
   Works on the plain guide pages. No upload, no account, storage on the device only. */
(function () {
  'use strict';

  var STORE = 'aurora.progress.v1';
  var page = location.pathname.replace(/\/+$/, '') || '/index.html';

  /* ---------- styles ---------- */
  var css = ''
    + '.ap-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 18px;padding:12px 14px;border:1px solid #232a3d;border-radius:14px;background:#0e1119;color:#e8ecf6;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
    + '.ap-bar.ap-sticky{position:sticky;top:8px;z-index:20;box-shadow:0 6px 20px #06070ccc;backdrop-filter:blur(8px)}'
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
    + 'li.ap-flash{outline:2px solid #7c5cff;outline-offset:6px;border-radius:8px}'
    + 'li.ap-ticked .ap-done{background:#3ee08f}'
    + '.ap-search{position:relative;margin:0 0 10px;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
    + '.ap-search .ap-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}'
    + '.ap-search input{width:100%;padding:12px 14px;border-radius:12px;border:1px solid #232a3d;background:#0a0d15;color:#e8ecf6;font:inherit;font-size:15px;min-height:44px}'
    + ':focus-visible{outline:3px solid #8fb4ff;outline-offset:2px}'
    + 'a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #8fb4ff;outline-offset:2px}'
    + '.pnav a,.pnav .pbtn{display:inline-flex;align-items:center;min-height:44px;padding:0 10px}'
    + '.pfoot a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:0 4px}'
    + '.tip-jump a{display:inline-flex;align-items:center;min-height:44px;padding:0 6px}'
    + 'a.btn,button.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 14px}'
    + 'summary{min-height:44px;display:flex;align-items:center}'
    + '.ap-done{min-height:44px;min-width:44px;padding:6px 12px}'
    + '.ap-reset{min-height:44px;padding:8px 12px}'
    + '.mi-next{display:inline-flex;align-items:center;min-height:44px}'
    + 'select,input[type=text],input[type=search],input[type=date]{min-height:44px}'
    + '.ap-search input::placeholder{color:#6f7789}'
    + '.ap-hits{margin-top:8px;border:1px solid #232a3d;border-radius:12px;background:#0e1119;overflow:hidden}'
    + '.ap-hits[hidden]{display:none}'
    + '.ap-count-hits{margin:0;padding:8px 12px;font-size:12px;color:#8b93a7;border-bottom:1px solid #1b2131}'
    + '.ap-none{margin:0;padding:12px;font-size:13px;color:#ffc46b}'
    + '.ap-hit{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:10px 12px;border-bottom:1px solid #1b2131;text-decoration:none;color:#e8ecf6}'
    + '.ap-hit:last-child{border-bottom:0}'
    + '.ap-hit-page{font-weight:600;font-size:13px}'
    + '.ap-hit-kind{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#8b93a7;border:1px solid #232a3d;border-radius:6px;padding:2px 6px;align-self:start}'
    + '.ap-hit-sec{grid-column:1/-1;font-size:12px;color:#8fb4ff}'
    + '.ap-hit-text{grid-column:1/-1;font-size:12.5px;color:#a9b2c6}'
    + '.ap-install{border:1px solid #2c344a;border-radius:14px;background:#0e1119;padding:14px;margin:0 0 12px;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#e8ecf6}'
    + '.ap-install b{display:block;font-size:15px;margin-bottom:4px}'
    + '.ap-install p{margin:0 0 10px;color:#c3cade;font-size:13.5px}'
    + '.ap-install .ap-install-actions{display:flex;gap:8px;flex-wrap:wrap}'
    + '.ap-install button{appearance:none;border:1px solid #2c344a;background:#141a28;color:#e8ecf6;font:inherit;font-size:13px;padding:10px 12px;border-radius:10px;cursor:pointer;min-height:44px}'
    + '.ap-install button.ap-primary{background:linear-gradient(135deg,#6ee7ff,#7c5cff 55%,#ff4ecd);color:#08090f;border:0;font-weight:600}'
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
    try {
      localStorage.setItem(STORE, JSON.stringify(all));
      localStorage.setItem('aurora.progress.savedAt', new Date().toISOString());
    } catch (e) { /* private mode */ }
  }

  function hash(text) {
    // The build script uses the same normalise step, so saved ticks still match.
    var h = 5381;
    var s = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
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
    bar.className = 'ap-bar ap-sticky';
    bar.innerHTML = '<b class="ap-count">0 of 0 steps done</b><div class="ap-track"><i></i></div>'
      + '<button class="ap-reset" type="button">Start over</button><span class="ap-net">Saving this page…</span>';
    host.insertBefore(bar, host.firstChild);

    var count = bar.querySelector('.ap-count');
    var fill = bar.querySelector('.ap-track i');

    list.forEach(function (li, n) {
      var id = hash(li.textContent);
      li.dataset.apId = id;
      li.dataset.apIndex = String(n + 1);
      if (!li.id) li.id = 'ap-step-' + (n + 1);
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

    // /my-iphone links to the next unticked step as page.html#ap-step-N.
    if (/^#ap-step-\d+$/.test(location.hash)) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) {
        setTimeout(function () {
          target.scrollIntoView({ block: 'center' });
          target.classList.add('ap-flash');
          setTimeout(function () { target.classList.remove('ap-flash'); }, 2600);
        }, 120);
      }
    }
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

  /* ---------- search every page ---------- */
  var index = null;
  var loading = null;

  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch('/search-index.json').then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (json) {
        index = (json && json.entries) || [];
        return index;
      });
    }
    return loading;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function snippet(text, terms) {
    var low = text.toLowerCase();
    var at = -1;
    terms.forEach(function (t) { var i = low.indexOf(t); if (i !== -1 && (at === -1 || i < at)) at = i; });
    if (at === -1) at = 0;
    var start = Math.max(0, at - 50);
    var cut = text.slice(start, start + 170);
    return (start > 0 ? '… ' : '') + cut + (start + 170 < text.length ? ' …' : '');
  }

  function find(query) {
    var terms = String(query || '').toLowerCase().split(/\s+/).filter(function (t) { return t.length > 1; });
    if (!terms.length || !index) return [];
    var hits = [];
    index.forEach(function (e) {
      var text = (e.p + ' ' + e.s + ' ' + e.x).toLowerCase();
      for (var i = 0; i < terms.length; i++) if (text.indexOf(terms[i]) === -1) return;
      var score = 0;
      terms.forEach(function (t) {
        if ((e.s || '').toLowerCase().indexOf(t) !== -1) score += 3;
        if (e.k === 'title') score += 2;
        if (e.k === 'step') score += 1;
        if (e.k === 'answer') score += 1;
      });
      hits.push({ e: e, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    return hits.slice(0, 12).map(function (h) { return h.e; });
  }

  function searchBar() {
    var host = document.querySelector('main') || document.body;
    var box = document.createElement('div');
    box.className = 'ap-search';
    box.innerHTML = '<label class="ap-sr" for="ap-q">Search every guide</label>'
      + '<input id="ap-q" type="search" autocomplete="off" aria-label="Search every guide" placeholder="Search every guide: phone, step or answer">'
      + '<div class="ap-hits" hidden></div>';
    host.insertBefore(box, host.firstChild);
    var input = box.querySelector('#ap-q');
    var hits = box.querySelector('.ap-hits');
    var timer = null;

    function paint(list, query) {
      if (!query.trim()) { hits.hidden = true; hits.innerHTML = ''; return; }
      var terms = query.toLowerCase().split(/\s+/).filter(Boolean);
      if (!list.length) {
        hits.hidden = false;
        hits.innerHTML = '<p class="ap-none">No match for “' + escapeHtml(query) + '”. Try a shorter word.</p>';
        return;
      }
      hits.hidden = false;
      hits.innerHTML = '<p class="ap-count-hits">' + list.length + ' result' + (list.length === 1 ? '' : 's') + '</p>'
        + list.map(function (e) {
          var kind = e.k === 'step' ? 'Step' : e.k === 'answer' ? 'Answer' : 'Title';
          return '<a class="ap-hit" href="/' + encodeURIComponent(e.u) + '">'
            + '<span class="ap-hit-page">' + escapeHtml(e.p) + '</span>'
            + '<span class="ap-hit-kind">' + kind + '</span>'
            + '<span class="ap-hit-sec">' + escapeHtml(e.s || '') + '</span>'
            + '<span class="ap-hit-text">' + escapeHtml(snippet(e.x, terms)) + '</span>'
            + '</a>';
        }).join('');
    }

    function run() {
      var q = input.value;
      if (!q.trim()) { paint([], q); return; }
      loadIndex().then(function () {
        paint(find(q), q);
      }).catch(function () {
        hits.hidden = false;
        hits.innerHTML = '<p class="ap-none">The search list did not load. Open the page once with the network on.</p>';
      });
    }

    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(run, 140);
    });
    input.addEventListener('focus', function () { loadIndex().catch(function () {}); });
    document.documentElement.dataset.searchReady = '1';
  }

  /* ---------- add to home screen ---------- */
  function installHint() {
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) return;
    var KEY = 'aurora.install.v1';
    var state = null;
    try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { state = null; }
    if (state && state.hide) return;
    if (state && state.until && Date.parse(state.until) > Date.now()) return;

    var m = (navigator.userAgent.match(/OS (\d+)[._]/) || [])[1];
    var major = m ? Number(m) : 0;
    var steps = major >= 16
      ? 'Tap the Share button, scroll down, tap Add to Home Screen, then tap Add.'
      : 'Tap the Share button, then tap Add to Home Screen, then tap Add.';
    var where = major ? 'iPhone on iOS ' + major + ' · Safari' : 'iPhone · Safari';
    var other = /CriOS|EdgiOS|FxiOS/.test(navigator.userAgent)
      ? ' This browser cannot add a site to the home screen. Open the page in Safari, then use the same three taps.'
      : '';

    var host = document.querySelector('main') || document.body;
    var box = document.createElement('div');
    box.className = 'ap-install';
    box.innerHTML = '<b>Add Aurora to your home screen</b>'
      + '<p><span class="ap-install-where">' + where + '</span>: ' + steps + other + '</p>'
      + '<div class="ap-install-actions">'
      + '<button type="button" class="ap-primary" data-install="once">Got it</button>'
      + '<button type="button" data-install="later">Hide for 7 days</button>'
      + '<button type="button" data-install="never">Don\'t show again</button>'
      + '</div>';
    host.insertBefore(box, host.firstChild);
    document.documentElement.dataset.installHint = 'shown';

    function save(patch) {
      try { localStorage.setItem(KEY, JSON.stringify(patch)); } catch (e) { /* private mode */ }
      box.remove();
      document.documentElement.dataset.installHint = 'hidden';
    }
    box.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-install]');
      if (!btn) return;
      var kind = btn.dataset.install;
      if (kind === 'never') save({ hide: true });
      else if (kind === 'later') save({ until: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() });
      else save({ until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() });
    });
  }

  function start() {
    addCss();
    installHint();
    searchBar();
    build();
    offline();
    netLine();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
