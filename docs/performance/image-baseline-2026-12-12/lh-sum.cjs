const fs = require('fs'); const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const ff of ['mobile', 'desktop']) {
  const rs = [1, 2, 3].map(i => JSON.parse(fs.readFileSync(`lh-root-${ff}-${i}.json`, 'utf8')));
  const g = (r, id) => r.audits[id];
  const num = id => rs.map(r => g(r, id)?.numericValue ?? NaN);
  console.log(`\n=== ${ff.toUpperCase()} (3 runs, final url ${rs[0].finalDisplayedUrl})`);
  console.log(' perf score   :', rs.map(r => Math.round(r.categories.performance.score * 100)).join(' / '), '| median', med(rs.map(r => Math.round(r.categories.performance.score * 100))));
  for (const [n, id, u] of [['FCP', 'first-contentful-paint', 'ms'], ['LCP', 'largest-contentful-paint', 'ms'], ['TBT', 'total-blocking-time', 'ms'], ['CLS', 'cumulative-layout-shift', ''], ['SpeedIdx', 'speed-index', 'ms'], ['TTI', 'interactive', 'ms'], ['total bytes', 'total-byte-weight', 'B']]) { const v = num(id); console.log(' ' + n.padEnd(12) + ':', v.map(x => id === 'cumulative-layout-shift' ? x.toFixed(3) : Math.round(x)).join(' / '), '| median', id === 'cumulative-layout-shift' ? med(v).toFixed(3) : Math.round(med(v)), u); }
  const r = rs[1]; const lcpEl = g(r, 'largest-contentful-paint-element');
  const items = lcpEl?.details?.items?.[0]?.items || [];
  console.log(' LCP element  :', items.map(i => (i.node?.snippet || '').slice(0, 110)).join(' | ') || '-', '| phases:', (lcpEl?.details?.items?.[1]?.items || []).map(p => p.phase + '=' + Math.round(p.timing) + 'ms').join(' '));
  for (const id of ['prioritize-lcp-image', 'lcp-lazy-loaded', 'unsized-images', 'uses-responsive-images', 'modern-image-formats', 'uses-optimized-images', 'offscreen-images', 'preload-lcp-image', 'font-display', 'render-blocking-resources', 'layout-shifts', 'non-composited-animations']) { const a = g(r, id); if (!a) continue; const it = a.details?.items || []; console.log(' ' + id.padEnd(26), '| score', a.score, '|', a.displayValue || '', '| items', it.length, it.slice(0, 4).map(i => (i.url || i.node?.snippet || i.label || '').toString().replace(/https?:\/\/[^/]+\/(angular-quiz-platform\/)?/, '').slice(0, 52) + (i.wastedBytes ? ' (' + Math.round(i.wastedBytes / 1024) + 'KB waste)' : '')).join(' ; ')); }
  const nr = g(r, 'network-requests').details.items; const imgs = nr.filter(i => /image/i.test(i.resourceType) || /\.(webp|png|jpe?g|svg|gif|ico)(\?|$)/i.test(i.url));
  const tot = imgs.reduce((s, i) => s + (i.transferSize || 0), 0);
  console.log(` IMAGES (${imgs.length}, ${Math.round(tot / 1024)} KB transferred of ${Math.round(nr.reduce((s, i) => s + (i.transferSize || 0), 0) / 1024)} KB total):`);
  imgs.sort((a, b) => b.transferSize - a.transferSize).slice(0, 16).forEach(i => console.log('   ' + String(Math.round(i.transferSize / 1024)).padStart(4) + ' KB  prio=' + (i.priority || '-').padEnd(9) + ' ' + i.url.replace(/https?:\/\/[^/]+\//, '').slice(0, 78)));
}
