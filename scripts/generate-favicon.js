/**
 * Generates the browser-tab favicon: the Angular logo (src/icons/icon-512x512.png, never modified) with a bold black checkmark badge
 * overlapping its upper-right corner. The badge extends slightly beyond the logo and has a thin white outline so it stays visible on dark
 * browser tabs. The logo underneath keeps its exact shape and gradient colours; the background stays transparent. The PWA install icons
 * (src/icons/icon-*.png) are NOT touched: the tab icon used to be icon-96x96.png itself and now has its own files.
 *
 *   node scripts/generate-favicon.js [--preview <out.png>]
 *
 * Output: src/icons/favicon-32x32.png and src/icons/favicon-96x96.png (Chromium canvas, progressive halving for a clean downscale).
 * Needs only the `playwright` dev dependency's Chromium.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ICONS = path.join(__dirname, '..', 'src', 'icons');
const SIZES = [32, 96];

// Coordinates are in the 512 px logo's space. BADGE (shipped): a large check over the upper-right corner of the shield (its corner is at
// about x 442, y 124) reaching beyond the logo, black with a thin white outline.
const BADGE = { points: [[352, 124], [397, 176], [468, 76]], width: 56, outline: 9 };
// INSHAPE (the previous proposal, preview only): a smaller black check clipped to the logo's opaque pixels.
const INSHAPE = { points: [[350, 141], [375, 172], [424, 128]], width: 36 };

async function main() {
  const previewAt = process.argv.indexOf('--preview');
  const previewOut = previewAt > -1 ? process.argv[previewAt + 1] : null;
  const original = fs.readFileSync(path.join(ICONS, 'icon-512x512.png')).toString('base64');

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 2 });
  await page.goto('about:blank');

  const out = await page.evaluate(async ({ data, badge, inshape, sizes }) => {
    const blob = await (await fetch('data:image/png;base64,' + data)).blob();
    const bmp = await createImageBitmap(blob);
    const trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    const draw = (mode) => {
      const c = new OffscreenCanvas(512, 512);
      const g = c.getContext('2d');
      g.drawImage(bmp, 0, 0);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      if (mode === 'inshape') {
        g.globalCompositeOperation = 'source-atop'; // only where the logo is already opaque
        g.strokeStyle = '#000000';
        g.lineWidth = inshape.width;
        trace(g, inshape.points);
        g.stroke();
      } else if (mode === 'badge') {
        trace(g, badge.points);
        g.strokeStyle = '#ffffff'; // thin outline: the same path, wider, underneath
        g.lineWidth = badge.width + badge.outline * 2;
        g.stroke();
        g.strokeStyle = '#000000';
        g.lineWidth = badge.width;
        g.stroke();
      }
      return c;
    };
    const down = (canvas, size) => {
      let cur = canvas;
      while (cur.width / 2 >= size) {
        const next = new OffscreenCanvas(cur.width / 2, cur.height / 2);
        const g = next.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(cur, 0, 0, next.width, next.height);
        cur = next;
      }
      if (cur.width !== size) {
        const last = new OffscreenCanvas(size, size);
        const g = last.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(cur, 0, 0, size, size);
        cur = last;
      }
      return cur;
    };
    const toB64 = async (canvas) => {
      const buf = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const files = {};
    for (const size of sizes) files[size] = await toB64(down(draw('badge'), size));
    const sets = {};
    for (const mode of ['none', 'inshape', 'badge']) {
      sets[mode] = { big: await toB64(draw(mode)) };
      for (const s of [16, 32, 48, 96]) sets[mode][s] = await toB64(down(draw(mode), s));
    }
    return { files, sets };
  }, { data: original, badge: BADGE, inshape: INSHAPE, sizes: SIZES });

  for (const size of SIZES) {
    const file = path.join(ICONS, `favicon-${size}x${size}.png`);
    fs.writeFileSync(file, Buffer.from(out.files[size], 'base64'));
    console.log(`${path.relative(process.cwd(), file)}  ${fs.statSync(file).size} B`);
  }

  if (previewOut) {
    const img = (b64, w, pix) => `<img src="data:image/png;base64,${b64}" style="width:${w}px;height:${w}px;image-rendering:${pix ? 'pixelated' : 'auto'}">`;
    const row = (label, set, bg, fg) => `<div class="box" style="background:${bg};color:${fg}"><b>${label}</b>${[16, 32, 48, 96].map((s) => `<span class="cell">${img(set[s], s, true)}<i>${s}px</i></span>`).join('')}</div>`;
    const zoom = (set, bg, fg) => `<div class="box" style="background:${bg};color:${fg}"><b>real pixels, 6x</b>${[16, 32].map((s) => `<span class="cell">${img(set[s], s * 6, true)}<i>${s}px</i></span>`).join('')}</div>`;
    const tab = (b64, label, bg, fg, tabbg) => `<div class="tab" style="background:${bg};color:${fg}"><div class="tabc" style="background:${tabbg}"><img src="data:image/png;base64,${b64}" style="width:16px;height:16px"><span>Angular Quiz Platform</span></div><i>${label}</i></div>`;
    const col = (title, set) => `<div class="col"><h2>${title}</h2>${img(set.big, 200, false)}<div style="height:12px"></div>${row('light theme', set, '#ffffff', '#222')}${zoom(set, '#ffffff', '#222')}${row('dark theme', set, '#202124', '#ddd')}${zoom(set, '#202124', '#ddd')}${tab(set[16], 'tab, light', '#dee1e6', '#222', '#ffffff')}${tab(set[16], 'tab, dark', '#202124', '#ddd', '#35363a')}</div>`;
    const html = `<html><body style="margin:0;font:13px Segoe UI,Arial;background:#f3f3f6;padding:20px">
      <style>.col{display:inline-block;vertical-align:top;margin-right:18px}.box{padding:10px 14px;margin:0 0 10px;border-radius:8px;border:1px solid #8884;display:flex;align-items:center;gap:16px}.cell{display:inline-flex;flex-direction:column;align-items:center;gap:4px}.cell i,.tab i{font-size:11px;opacity:.7;font-style:normal}h2{margin:0 0 10px;font-size:15px}.tab{padding:10px 14px;margin:0 0 10px;border-radius:8px;border:1px solid #8884;display:flex;align-items:center;gap:14px}.tabc{display:flex;gap:8px;align-items:center;padding:7px 12px;border-radius:8px 8px 0 0;min-width:170px}</style>
      ${col('ORIGINAL (today)', out.sets.none)}${col('CURRENT proposal (in-shape black check)', out.sets.inshape)}${col('NEW: corner badge + white outline', out.sets.badge)}</body></html>`;
    await page.setContent(html);
    await page.screenshot({ path: previewOut, fullPage: true });
    console.log('preview:', previewOut);
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
