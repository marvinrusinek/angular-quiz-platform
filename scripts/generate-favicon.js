/**
 * Generates the browser-tab favicons: the Angular logo (src/icons/icon-512x512.png, never modified) with a bold black checkmark badge over its
 * upper-right corner and a thin white outline (so it stays visible on dark browser tabs). The logo underneath keeps its shape and gradient colours;
 * the background stays transparent. The PWA install icons (src/icons/icon-*.png) are NOT touched: the tab icon used to be icon-96x96.png itself
 * and now has its own files.
 *
 *   node scripts/generate-favicon.js
 *
 * Output: src/icons/favicon-16x16.png, favicon-32x32.png and favicon-96x96.png.
 *
 * Each size is optimised independently: the logo is downscaled to that size (progressive halving, high quality), and the check is then drawn NATIVELY
 * at that pixel size, not shrunk from the large one. A 16 px tab icon has only about 4 px of check if the 512 px art is simply downscaled; drawn at
 * 16 px with a 3 px stroke it is a clear tick. The check geometry is in 16 px units and scaled per size. Needs only the `playwright` dev
 * dependency's Chromium.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ICONS = path.join(__dirname, '..', 'src', 'icons');
const SIZES = [16, 32, 96];

// The approved check ("Option A, bold, classic proportions"), in 16 px units: short arm down-right, long arm up-right (it runs to the corner of the
// icon), black stroke 3.0 with a 1.0 white outline on each side.
const CHECK = { points: [[6, 5.5], [9, 8.5], [14.5, 2]], width: 3.0, outline: 1.0 };

async function main() {
  const original = fs.readFileSync(path.join(ICONS, 'icon-512x512.png')).toString('base64');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('about:blank');

  const files = await page.evaluate(async ({ data, check, sizes }) => {
    const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
    const down = (size) => {
      let cur = new OffscreenCanvas(512, 512);
      cur.getContext('2d').drawImage(bmp, 0, 0);
      while (cur.width / 2 >= size) {
        const next = new OffscreenCanvas(cur.width / 2, cur.height / 2);
        const g = next.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(cur, 0, 0, next.width, next.height);
        cur = next;
      }
      if (cur.width !== size) {
        const last = new OffscreenCanvas(size, size);
        const g = last.getContext('2d');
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
    const out = {};
    for (const size of sizes) {
      const k = size / 16;
      const canvas = down(size);
      const g = canvas.getContext('2d');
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
  }, { data: original, check: CHECK, sizes: SIZES });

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
