const { chromium } = require('playwright'); const B = 'http://localhost:4200';
(async () => { const b = await chromium.launch();
 for (const [label, o] of [['desktop 1x', { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 }], ['desktop 1.5x', { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1.5 }], ['desktop 2x', { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 2 }], ['phone 2.6x', { viewport: { width: 412, height: 823 }, deviceScaleFactor: 2.6, isMobile: true }]]) {
  const c = await b.newContext({ ...o, serviceWorkers: 'block' }); const p = await c.newPage(); const errs = [];
  p.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/CORS|ERR_FAILED|Failed to load resource|health/.test(m.text())) errs.push(m.text().slice(0, 150)); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message.slice(0, 150)));
  const logoOf = async (sel) => p.evaluate((s) => { const i = document.querySelector(s); return i ? (i.currentSrc || i.src).split('/images/')[1] + ' shown ' + Math.round(i.getBoundingClientRect().width) + 'x' + Math.round(i.getBoundingClientRect().height) : 'none'; }, sel);
  await p.goto(B + '/quiz', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500); const sel = await logoOf('.qd-brand__img');
  await p.goto(B + '/quiz/intro/material', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500); const intro = await logoOf('mat-card-header img.header-image'); const topic = await logoOf('img.quiz-topic-image'); const topicSet = await p.evaluate(() => document.querySelector('img.quiz-topic-image')?.srcset || '(no srcset)');
  console.log(label.padEnd(13), '| selection:', sel, '| intro logo:', intro, '| intro topic:', topic, topicSet === '(no srcset)' ? '[no srcset: original]' : '[SRCSET PRESENT]', errs.length ? '| ERRORS ' + JSON.stringify(errs.slice(0, 2)) : '| no errors');
  await c.close(); }
 // quiz header (question page) + results via a short UI run on desktop
 const c = await b.newContext({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, serviceWorkers: 'block' }); const p = await c.newPage(); const errs = [];
 p.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/CORS|ERR_FAILED|Failed to load resource|health/.test(m.text())) errs.push(m.text().slice(0, 150)); });
 await p.goto(B + '/quiz', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500); await p.locator('.quiz-tile:not(.interview-tile)').filter({ hasText: /TypeScript/i }).first().click(); await p.waitForTimeout(1500);
 const st = p.locator('.start-btn').first(); if (await st.count()) await st.click(); await p.locator('.option-row').first().waitFor({ timeout: 30000 }); await p.waitForTimeout(1500);
 console.log('quiz header logo:', await p.evaluate(() => { const i = document.querySelector('img.header-image'); return i ? (i.currentSrc || i.src).split('/images/')[1] + ' alt="' + i.alt + '" aria-hidden=' + i.getAttribute('aria-hidden') : 'none'; }));
 for (let i = 0; i < 40 && !/\/quiz\/results\//.test(p.url()); i++) { await p.locator('.option-row').first().click().catch(() => {}); await p.waitForTimeout(450); const r = p.locator('.show-results-btn'); const x = p.locator('.nav-btn[aria-label="Next Question"]'); if (await r.count() && await r.first().isEnabled().catch(() => false)) { await r.first().click(); await p.waitForTimeout(600); } else if (await x.count() && await x.first().isEnabled().catch(() => false)) { await x.first().click(); await p.waitForTimeout(350); } }
 await p.waitForURL(/\/quiz\/results\//); await p.waitForTimeout(3500);
 console.log('results header logo:', await p.evaluate(() => { const i = document.querySelector('button img.header-image, img.header-image'); return i ? (i.currentSrc || i.src).split('/images/')[1] + ' alt="' + i.alt + '"' : 'none'; }), errs.length ? 'ERRORS ' + JSON.stringify(errs.slice(0, 2)) : '| no errors');
 await b.close(); })();
