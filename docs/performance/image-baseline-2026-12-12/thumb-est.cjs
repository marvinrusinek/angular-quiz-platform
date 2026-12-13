const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
 await p.goto('https://marvinrusinek.github.io/angular-quiz-platform/quiz', { waitUntil: 'networkidle' });
 const names = ['material', 'angular-cli', 'typescript', 'templates', 'create-first-app', 'dependency-injection', 'router', 'forms', 'component-tree', 'angular-quiz-platform-logo'];
 const res = await p.evaluate(async ({ names }) => {
  const out = [];
  for (const n of names) {
   const url = 'assets/images/' + n + '.webp'; const blob = await (await fetch(url)).blob(); const bmp = await createImageBitmap(blob);
   const row = { n, orig: blob.size, nat: bmp.width + 'x' + bmp.height, w: {} };
   const widths = n.includes('logo') ? [240, 330, 495] : [300, 450, 600];
   for (const w of widths) { const h = Math.round(bmp.height * w / bmp.width); const c = new OffscreenCanvas(w, h); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, w, h);
    const q = {}; for (const quality of [0.8, 0.7]) { const bl = await c.convertToBlob({ type: 'image/webp', quality }); q[quality] = bl.size; } row.w[w] = q; }
   out.push(row); }
  return out; }, { names });
 let tot = { orig: 0, 300: 0, 450: 0, 600: 0 };
 for (const r of res) { console.log(r.n.padEnd(28), 'orig', String(r.orig).padStart(6) + 'B', r.nat.padEnd(8), Object.entries(r.w).map(([w, q]) => w + 'w q80=' + q[0.8] + ' q70=' + q[0.7]).join('  '));
  if (!r.n.includes('logo')) { tot.orig += r.orig; for (const w of [300, 450, 600]) tot[w] += r.w[w][0.8]; } }
 console.log('\nTILE TOTAL (9 webp tiles): orig', tot.orig, 'B | @300w q80', tot[300], 'B (-' + Math.round((1 - tot[300] / tot.orig) * 100) + '%) | @450w', tot[450], 'B (-' + Math.round((1 - tot[450] / tot.orig) * 100) + '%) | @600w', tot[600], 'B (-' + Math.round((1 - tot[600] / tot.orig) * 100) + '%)');
 await b.close(); })();
