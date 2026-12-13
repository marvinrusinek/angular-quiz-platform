const { chromium } = require('playwright');
const RUN = async (label, base) => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1350, height: 940 }, serviceWorkers: 'allow' }); const p = await c.newPage();
  await p.goto(base + '/quiz', { waitUntil: 'networkidle' });
  // the app registers the service worker when stable (up to 30 s)
  for (let i = 0; i < 50; i++) { const ready = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active); }).catch(() => false); if (ready) break; await p.waitForTimeout(1000); }
  await p.waitForTimeout(3000);
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
  const controlled = await p.evaluate(() => !!navigator.serviceWorker.controller);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 250)); } scrollTo(0, 0); }); await p.waitForTimeout(2500);
  // WARM: reload again and read where the images came from
  const warm = []; p.on('response', r => { if (/\.(webp|svg)(\?|$)/.test(r.url()) && r.url().includes('/assets/images/')) warm.push({ u: r.url().split('/images/')[1], fromSW: r.fromServiceWorker() }); });
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 250)); } scrollTo(0, 0); }); await p.waitForTimeout(2000);
  const sw = warm.filter(w => w.fromSW).length;
  // OFFLINE
  await c.setOffline(true); await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(4000);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 250)); } scrollTo(0, 0); }); await p.waitForTimeout(2500);
  const off = await p.evaluate(() => { const imgs = [...document.images]; const ok = imgs.filter(i => i.complete && i.naturalWidth > 0); const tiles = [...document.querySelectorAll('.quiz-tile__image')]; const t = tiles.filter(i => i.complete && i.naturalWidth > 0); const logo = document.querySelector('.qd-brand__img'); return { pageLoaded: !!document.querySelector('.quiz-dashboard'), imgsOk: ok.length + '/' + imgs.length, tilesOk: t.length + '/' + tiles.length, logoOk: !!(logo && logo.complete && logo.naturalWidth > 0), logo: (logo?.currentSrc || '').split('/images/')[1] }; });
  console.log(label.padEnd(8), 'SW controlling:', controlled, '| WARM reload: images from the service worker', sw + '/' + warm.length, '| OFFLINE:', JSON.stringify(off));
  await b.close();
};
(async () => { await RUN('BEFORE', 'http://localhost:4301/angular-quiz-platform'); await RUN('AFTER', 'http://localhost:4300/angular-quiz-platform'); })();
