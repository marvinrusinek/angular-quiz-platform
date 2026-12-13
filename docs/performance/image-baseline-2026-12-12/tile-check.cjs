const { chromium } = require('playwright'); const URL = process.argv[2] || 'http://localhost:4200/quiz';
(async () => { const b = await chromium.launch();
 for (const [label, o] of [['desktop 1x', { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 }], ['desktop 2x', { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 2 }], ['phone 1.75x', { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true }], ['phone 3x', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true }]]) {
  const c = await b.newContext({ ...o, serviceWorkers: 'block' }); const p = await c.newPage(); const logs = []; const img = [];
  p.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/CORS|ERR_FAILED|Failed to load resource|health/.test(m.text())) logs.push(m.text().slice(0, 160)); });
  p.on('response', r => { if (/assets\/images\/.*\.webp/.test(r.url())) img.push(r.url().split('/images/')[1] + ' ' + (r.headers()['content-length'] || '?')); });
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500); await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 250)); } scrollTo(0, 0); }); await p.waitForTimeout(1500);
  const rows = await p.evaluate(() => [...document.querySelectorAll('.quiz-tile__image')].map(i => ({ cur: (i.currentSrc || i.src).split('/images/')[1], nat: i.naturalWidth, box: Math.round(i.getBoundingClientRect().width), sizes: i.sizes, hasSrcset: !!i.srcset })));
  const webp = rows.filter(r => /\.webp$/.test(r.cur || '')); const svg = rows.filter(r => /\.svg$/.test(r.cur || ''));
  console.log('\n== ' + label + ' | tiles ' + rows.length + ' (webp ' + webp.length + ', svg ' + svg.length + ') | box widths ' + [...new Set(rows.map(r => r.box))].join(','));
  console.log('   webp picks:', webp.slice(0, 4).map(r => r.cur + '(nat ' + r.nat + ')').join(' | '));
  console.log('   svg srcset?', svg.some(r => r.hasSrcset) ? 'YES (unexpected)' : 'no (original kept)', '| network webp:', img.length, 'files, orig-named requests:', img.filter(x => !/thumbs\//.test(x) && !/logo/.test(x)).length);
  if (logs.length) console.log('   LOGS:', logs.slice(0, 3)); await c.close(); }
 await b.close();})();
