const { chromium } = require('playwright');
(async () => { const b = await chromium.launch();
 for (const [tag, base] of [['before(live)', 'https://marvinrusinek.github.io/angular-quiz-platform'], ['after(dev)', 'http://localhost:4200']]) {
  const c = await b.newContext({ viewport: { width: 1350, height: 940 }, serviceWorkers: 'block' }); const p = await c.newPage(); const reqs = [];
  p.on('response', r => { if (/twitter\.svg|email\.svg/.test(r.url())) reqs.push(r.status() + ' ' + r.url().replace(/https?:\/\//, '').slice(0, 90)); });
  await p.goto(base + '/quiz', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500); await p.locator('.quiz-tile:not(.interview-tile)').filter({ hasText: /TypeScript/i }).first().click(); await p.waitForTimeout(1500);
  const st = p.locator('.start-btn').first(); if (await st.count()) await st.click(); await p.locator('.option-row').first().waitFor({ timeout: 30000 });
  for (let i = 0; i < 40 && !/\/quiz\/results\//.test(p.url()); i++) { await p.locator('.option-row').first().click().catch(() => {}); await p.waitForTimeout(400); const r = p.locator('.show-results-btn'); const x = p.locator('.nav-btn[aria-label="Next Question"]'); if (await r.count() && await r.first().isEnabled().catch(() => false)) { await r.first().click(); await p.waitForTimeout(500); } else if (await x.count() && await x.first().isEnabled().catch(() => false)) { await x.first().click(); await p.waitForTimeout(300); } }
  await p.waitForURL(/\/quiz\/results\//); await p.waitForTimeout(4000);
  const btn = p.locator('a.twitter-share-button').first(); const n = await btn.count();
  if (n) { await btn.scrollIntoViewIfNeeded(); await p.waitForTimeout(800); const info = await btn.evaluate(e => { const cs = getComputedStyle(e); return { bg: cs.backgroundImage.replace(/https?:\/\/[^/]+/, '').slice(0, 90), size: cs.backgroundSize, pos: cs.backgroundPosition, box: Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height) }; }); console.log(tag.padEnd(13), JSON.stringify(info), '| requests:', reqs); await btn.screenshot({ path: 'share-' + tag.slice(0, 5) + '.png' }); }
  else console.log(tag, 'no twitter button on the results page (challenge section not shown for this run)');
  await c.close(); }
 await b.close(); })();
