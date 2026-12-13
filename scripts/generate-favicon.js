/**
 * Generates the browser-tab favicons: the Angular logo (src/icons/icon-512x512.png, never modified) with a black checkmark in the upper-right corner
 * and a thin white outline (so it stays visible on dark browser tabs). The logo is scaled down and tucked into the lower-left of the canvas so the
 * upper-right corner is free for the check: the "A" and its central triangular opening stay recognisable and the check overlaps only the tip of the
 * right leg. The logo keeps its shape and gradient colours; the background stays transparent. The PWA install icons (src/icons/icon-*.png) are NOT
 * touched: the tab icon used to be icon-96x96.png itself and now has its own files.
 *
 *   node scripts/generate-favicon.js
 *
 * Output: src/icons/favicon-16x16.png, favicon-32x32.png and favicon-96x96.png.
 *
 * Each size is optimised independently: the logo is scaled to that size (progressive halving, high quality) and the check is drawn NATIVELY at that
 * pixel size, not shrunk from a larger one. All geometry is in 16 px units and scaled per size. Needs only the `playwright` dev dependency's Chromium.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ICONS = path.join(__dirname, '..', 'src', 'icons');
const SIZES = [16, 32, 96];

// The shield's bounding box inside the 512 px art (the art has transparent margins).
const SRC = { x: 66, y: 55, w: 380, h: 400 };
// The approved design ("N1"), in 16 px units: the logo 12.4 px tall at the lower-left; a black check (stroke 2.4, 0.9 white outline each side) whose
// short arm starts on the tip of the right leg and whose long arm runs to the corner of the icon.
const LOGO = { x: 0.2, y: 3.5, h: 12.4 };
const CHECK = { points: [[9.8, 3.4], [12.0, 6.0], [15.4, 1.0]], width: 2.4, outline: 0.9 };

async function main() {
  const original = fs.readFileSync(path.join(ICONS, 'icon-512x512.png')).toString('base64');
  // --disable-gpu: software rasterisation, so the pixels are reproducible. With the GPU path Chromium anti-aliases the tiny 16 px canvas slightly
  // differently (found while matching the approved preview), and a favicon this small is decided by single pixels.
  const browser = await chromium.launch({ args: ['--disable-gpu'] });
  const page = await browser.newPage();
  await page.goto('about:blank');

  const files = await page.evaluate(async ({ data, src, logo, check, sizes }) => {
    const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
    // Progressive halving of the cropped shield down to about the destination size, then one final draw.
    const drawLogo = (g, dx, dy, dw, dh) => {
      let cur = new OffscreenCanvas(src.w, src.h);
      cur.getContext('2d').drawImage(bmp, src.x, src.y, src.w, src.h, 0, 0, src.w, src.h);
      while (cur.width / 2 >= dw && cur.height / 2 >= dh) {
        const next = new OffscreenCanvas(Math.round(cur.width / 2), Math.round(cur.height / 2));
        const n = next.getContext('2d');
        n.imageSmoothingQuality = 'high';
        n.drawImage(cur, 0, 0, next.width, next.height);
        cur = next;
      }
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(cur, dx, dy, dw, dh);
    };
    const toB64 = async (canvas) => {
      const buf = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      return btoa(s);
    };
    const out = {};
    for (const size of sizes) {
      const k = size / 16;
      const canvas = new OffscreenCanvas(size, size);
      const g = canvas.getContext('2d');
      drawLogo(g, logo.x * k, logo.y * k, logo.h * (src.w / src.h) * k, logo.h * k);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      const trace = () => {
        g.beginPath();
        check.points.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
      };
      trace();
      g.strokeStyle = '#ffffff'; // the thin outline: the same path, wider, underneath
      g.lineWidth = (check.width + check.outline * 2) * k;
      g.stroke();
      trace();
      g.strokeStyle = '#000000';
      g.lineWidth = check.width * k;
      g.stroke();
      out[size] = await toB64(canvas);
    }
    return out;
  }, { data: original, src: SRC, logo: LOGO, check: CHECK, sizes: SIZES });

  for (const size of SIZES) {
    const file = path.join(ICONS, `favicon-${size}x${size}.png`);
    fs.writeFileSync(file, Buffer.from(files[size], 'base64'));
    console.log(`${path.relative(process.cwd(), file)}  ${fs.statSync(file).size} B`);
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
