const { chromium } = require('playwright'); const BASE = process.argv[2] || 'https://marvinrusinek.github.io/angular-quiz-platform';
const FF = { mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36' }, desktop: { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 } };
const INIT = () => { window.__lcp = []; window.__cls = 0; window.__shifts = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp.push({ t: Math.round(e.startTime), size: e.size, tag: e.element?.tagName, id: e.element?.id, cls: (e.element?.className || '').toString().slice(0, 40), url: e.url || '', txt: (e.element?.textContent || '').trim().slice(0, 30) }); }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), src: (e.sources || []).map(s => (s.node?.tagName || '') + '.' + ((s.node?.className || '') + '').toString().slice(0, 30)).join(',') }); } }).observe({ type: 'layout-shift', buffered: true }); };
async function snapshot(p, label) {
  await p.waitForTimeout(3500);
  const r = await p.evaluate(() => { const vh = innerHeight; const imgs = [...document.images].map(i => { const b = i.getBoundingClientRect(); return { src: (i.currentSrc || i.src).replace(/https?:\/\/[^/]+\/(angular-quiz-platform\/)?/, ''), loading: i.loading, fp: i.getAttribute('fetchpriority') || '', nat: i.naturalWidth + 'x' + i.naturalHeight, shown: Math.round(b.width) + 'x' + Math.round(b.height), w: b.width, h: b.height, top: Math.round(b.top), vis: b.width > 0 && getComputedStyle(i).visibility !== 'hidden', hasWH: i.hasAttribute('width') && i.hasAttribute('height'), alt: i.alt, nw: i.naturalWidth, nh: i.naturalHeight, ar: i.hasAttribute('width') }; });
    const res = performance.getEntriesByType('resource').filter(e => /\.(webp|png|jpe?g|svg|gif|ico|ttf|woff2?)(\?|$)/i.test(e.name) || e.initiatorType === 'img').map(e => ({ n: e.name.replace(/https?:\/\/[^/]+\/(angular-quiz-platform\/)?/, '').slice(0, 90), kb: +(e.transferSize / 1024).toFixed(1), enc: +(e.encodedBodySize / 1024).toFixed(1), t: Math.round(e.startTime), d: Math.round(e.duration), init: e.initiatorType }));
    return { lcp: window.__lcp.slice(-1)[0], lcpAll: window.__lcp.length, cls: +window.__cls.toFixed(4), shifts: window.__shifts.slice(0, 5), imgs, res, vh, vw: innerWidth }; });
  console.log('\n######## ' + label);
  console.log(' LCP:', JSON.stringify(r.lcp), '| CLS:', r.cls, r.shifts.length ? JSON.stringify(r.shifts) : '');
  const tot = r.res.filter(x => !/ttf|woff/.test(x.n)).reduce((s, x) => s + x.kb, 0);
  console.log(' image requests:', r.res.filter(x => !/ttf|woff/.test(x.n)).length, '| transferred', Math.round(tot), 'KB | fonts:', r.res.filter(x => /ttf|woff/.test(x.n)).map(x => x.n.split('/').pop() + ' ' + x.kb + 'KB').join(', '));
  for (const i of r.imgs.filter(i => i.vis || i.src)) { const ratio = i.w ? (i.nw / i.w).toFixed(2) : '-'; const rq = r.res.find(x => i.src.endsWith(x.n.split('/').slice(-2).join('/')) || x.n === i.src); console.log('  ' + i.src.slice(0, 54).padEnd(54), 'nat', i.nat.padEnd(9), 'shown', i.shown.padEnd(9), 'x' + ratio.padEnd(5), i.loading.padEnd(6), 'fp=' + (i.fp || '-').padEnd(4), 'wh=' + (i.hasWH ? 'y' : 'N'), 'top=' + String(i.top).padEnd(5), rq ? rq.kb + 'KB@' + rq.t + 'ms' : 'no-res-entry'); }
  return r;
}
(async () => { const b = await chromium.launch();
  for (const ff of ['mobile', 'desktop']) {
    const c = await b.newContext({ ...FF[ff], serviceWorkers: 'block' }); await c.addInitScript(INIT); const p = await c.newPage();
    await p.goto(BASE + '/quiz', { waitUntil: 'load' }); await snapshot(p, ff + ' /quiz (cold)');
    for (const id of ['material', 'typescript', 'create-first-app']) { const c2 = await b.newContext({ ...FF[ff], serviceWorkers: 'block' }); await c2.addInitScript(INIT); const p2 = await c2.newPage(); await p2.goto(BASE + '/quiz/intro/' + id, { waitUntil: 'load' }); await snapshot(p2, ff + ' /quiz/intro/' + id + ' (cold deep link)'); await c2.close(); }
    await c.close(); }
  await b.close(); })();
