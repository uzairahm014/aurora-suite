/* Builds iphone-tools.html from assets/js/iphone-data.js.
   Run: npm run build:iphone
   The page carries every item as real HTML so crawlers and readers get the text. */
import fs from 'node:fs';

const code = fs.readFileSync('assets/js/iphone-data.js', 'utf8');
const sandbox = { window: {} };
new Function('window', code)(sandbox.window);
const data = sandbox.window.AURORA_IPHONE;
if (!data || !Array.isArray(data.tools)) throw new Error('iphone-data.js did not define AURORA_IPHONE');
const { categories, tools } = data;
if (tools.length !== 300) throw new Error('Expected 300 tools, got ' + tools.length);
if (new Set(tools.map((t) => t.id)).size !== tools.length) throw new Error('Tool ids are not unique');
for (const t of tools) {
  if (!categories.some((c) => c.id === t.cat)) throw new Error('Unknown category on ' + t.id);
  if (!t.title || !t.why || !Array.isArray(t.steps) || t.steps.length < 2) throw new Error('Incomplete item ' + t.id);
}
for (const c of categories) {
  const n = tools.filter((t) => t.cat === c.id).length;
  if (n !== 30) throw new Error('Expected 30 items in ' + c.id + ', got ' + n);
}

const BASE = 'https://aurora-suite.vercel.app';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const title = '300 iPhone Tips, Fixes and Tools — Aurora';
const desc = '300 practical iPhone fixes: battery, storage, Wi-Fi, privacy, camera, backup and signing. Current iOS 27 menu paths, with the model limits stated. Free, no account.';
let n = 0;
const sections = categories.map((c) => {
  const items = tools.filter((t) => t.cat === c.id);
  return `<section id="${c.id}"><div class="wrap">
    <div class="tip-cat-head">
      <p class="kicker">${esc(c.label)}</p>
      <p class="tip-cat-blurb">${esc(c.blurb)}</p>
    </div>
    <ol class="tip-list">${items.map((t) => {
      n++;
      return `<li class="tip-item" id="tip-${esc(t.id)}">
        <div class="tip-num">${String(n).padStart(2, '0')}</div>
        <div class="tip-body">
          <h3>${esc(t.title)}</h3>
          <p>${esc(t.why)}</p>
          <ol class="tip-steps">${t.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
          ${t.note ? `<p class="tip-note">Note: ${esc(t.note)}</p>` : ''}
        </div>
      </li>`;
    }).join('')}    </ol>
    <p class="tip-top"><a href="#top">Back to top ↑</a></p>
  </div></section>`;
}).join('\n');

const jsonld = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ItemList',
      name: '300 useful things an iPhone can do',
      description: desc,
      numberOfItems: tools.length,
      url: BASE + '/iphone-tools.html',
      itemListElement: tools.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: t.title,
        url: BASE + '/iphone-tools.html#tip-' + t.id
      }))
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Aurora', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: BASE + '/guides.html' },
        { '@type': 'ListItem', position: 3, name: 'iPhone 300', item: BASE + '/iphone-tools.html' }
      ]
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        { '@type': 'Question', name: 'Are these iPhone tips free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. The guide and the Aurora app are free while the live launch counter is below 100,000. No Apple ID is needed.' } },
        { '@type': 'Question', name: 'Do these steps work on every iPhone?', acceptedAnswer: { '@type': 'Answer', text: 'The paths match iOS 27. The 50 newest items were checked against Apple support pages on 11 December 2026, and older items were checked earlier. On iOS 26 and earlier, some settings sit in Display & Brightness or under Settings > Photos. A few items name the model or version they need. If a menu is missing, your iPhone does not have that feature.' } },
        { '@type': 'Question', name: 'Does Aurora upload my photos?', acceptedAnswer: { '@type': 'Answer', text: 'No. Media transfer and the iPhone 300 calculators run in the browser. Files leave the machine only when you send a build to a signer you configured.' } }
      ]
    }
  ]
};

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#06070c">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${BASE}/iphone-tools.html">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Aurora">
<meta property="og:title" content="300 iPhone tips, fixes and tools">
<meta property="og:description" content="Battery, storage, Wi-Fi, privacy, camera, backup and signing: 300 steps that take about a minute each.">
<meta property="og:url" content="${BASE}/iphone-tools.html">
<meta property="og:image" content="${BASE}/assets/img/aurora-social.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="300 iPhone tips, fixes and tools">
<meta name="twitter:description" content="Battery, storage, Wi-Fi, privacy, camera, backup and signing, with exact menu paths.">
<meta name="twitter:image" content="${BASE}/assets/img/aurora-social.png">
<link rel="stylesheet" href="assets/pages.css">
<script type="application/ld+json">
${JSON.stringify(jsonld, null, 2)}
</script>
</head>
<body>

<header class="pnav"><div class="wrap pnav-in">
  <a class="pbrand" href="/"><span class="pmark"><svg viewBox="0 0 24 24"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6ee7ff"/><stop offset=".55" stop-color="#7c5cff"/><stop offset="1" stop-color="#ff4ecd"/></linearGradient></defs><path d="m12 2.3 2.85 6.85L21.7 12l-6.85 2.85L12 21.7l-2.85-6.85L2.3 12l6.85-2.85L12 2.3Z" fill="url(#g)"/></svg></span>Aurora</a>
  <nav aria-label="Main">
    <a href="/start">Start here</a>
    <a href="/my-iphone">My iPhone</a>
    <a href="ios-signing.html">Signing</a>
    <a href="transfer-media.html">Media transfer</a>
    <a href="flash-ios.html">Flash iOS</a>
    <a href="iphone-tools.html">iPhone 300</a>
    <a href="guides.html">Guides</a>
    <a class="pbtn" href="/#/overview">Open Aurora</a>
  </nav>
</div></header>

<main id="top">
  <section class="hero"><div class="wrap">
    <p class="kicker">iPhone 300</p>
    <h1>300 useful things <span class="grad">your iPhone can do.</span></h1>
    <p class="lead">Battery, storage, Wi-Fi, privacy, camera, backup and app signing. Each item is a real setting or workflow with the current menu path. The 50 newest were checked against Apple support on 11 December 2026 — about one minute each. All 300 are free to read.</p>
    <div class="cta-row">
      <a class="btn btn-primary" href="/#/toolkit">Open the tick-off list →</a>
      <a class="btn" href="/#/transfer">Move photos and videos</a>
    </div>
    <div class="note info"><b>Read this first:</b> paths match iOS 27. On iOS 26 and earlier, some settings sit in Display & Brightness or under Settings → Photos. Items that need a specific model say so. If a menu is missing, your iPhone does not have that feature. Aurora never asks for an Apple ID password.</div>
    <ul class="tip-jump">
      ${categories.map((c) => `<li><a href="#${c.id}">${esc(c.label)}</a></li>`).join('')}
    </ul>
  </div></section>

  ${sections}

  <div class="wrap"><div class="endcta">
    <div>
      <h2>Do the first ten in the app.</h2>
      <p>Tick items off, run the four calculators and open the matching Aurora tool. Progress stays in your browser.</p>
    </div>
    <a class="btn btn-primary" href="/#/toolkit">Open iPhone 300 →</a>
  </div></div>
</main>

<footer class="pfoot"><div class="wrap pfoot-in">
  <span>Aurora · iOS signing and media suite · <a href="/">aurora-suite.vercel.app</a> · Updated 10 December 2026</span>
  <span><a href="ios-signing.html">Signing</a><a href="transfer-media.html">Media</a><a href="flash-ios.html">Flash</a>    <a href="iphone-tools.html">iPhone 300</a><a href="guides.html">Guides</a></span>
</div></footer>
<script src="/assets/js/guide.js" defer></script>
</body>
</html>
`;

fs.writeFileSync('iphone-tools.html', html);
console.log('iphone-tools.html written: ' + tools.length + ' items, ' + categories.length + ' groups, ' + html.length + ' bytes');
