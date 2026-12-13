/**
 * Generates the responsive WebP thumbnails used by the Quiz Selection tiles and the header logo.
 *
 *   node scripts/generate-thumbnails.js            (needs the `playwright` dev dependency's Chromium; no other dependency)
 *
 * The originals in src/assets/images are NEVER modified (the Introduction page keeps using them at full resolution). The thumbnails are
 * written next to them:
 *   src/assets/images/thumbs/<name>-300.webp | -450.webp | -600.webp   (quiz tile illustrations)
 *   src/assets/images/angular-quiz-platform-logo-330.webp              (header logo for 1x to ~1.9x screens; the 495 px original serves denser ones)
 *
 * Encoding runs in Chromium (OffscreenCanvas.convertToBlob, i.e. libwebp), downscaling with high-quality smoothing and keeping each
 * image's own aspect ratio (no crop: the tile's `object-fit: cover` crops exactly as it does for the original).
 * The lists below must match src/app/shared/utils/responsive-image.ts; its spec fails if the files and the list drift apart.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const IMAGES = path.join(__dirname, '..', 'src', 'assets', 'images');
const TILE_NAMES = [
  'angular-cli',
  'component-tree',
  'create-first-app',
  'dependency-injection',
  'forms',
  'material',
  'router',
  'templates',
  'typescript'
];
const TILE_WIDTHS = [300, 450, 600];
const TILE_QUALITY = 0.8;
const LOGO = { name: 'angular-quiz-platform-logo', width: 330, quality: 0.92 };

async function main() {
  const jobs = [];
  for (const n of TILE_NAMES) for (const w of TILE_WIDTHS) jobs.push({ src: `${n}.webp`, out: path.join('thumbs', `${n}-${w}.webp`), width: w, quality: TILE_QUALITY });
  jobs.push({ src: `${LOGO.name}.webp`, out: `${LOGO.name}-${LOGO.width}.webp`, width: LOGO.width, quality: LOGO.quality });
  fs.mkdirSync(path.join(IMAGES, 'thumbs'), { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('about:blank');
  let before = 0;
  let after = 0;
  for (const j of jobs) {
    const input = fs.readFileSync(path.join(IMAGES, j.src));
    const b64 = await page.evaluate(
      async ({ data, width, quality }) => {
        const blob = await (await fetch('data:image/webp;base64,' + data)).blob();
        const bmp = await createImageBitmap(blob);
        const w = Math.min(width, bmp.width);
        const h = Math.round((bmp.height * w) / bmp.width);
        const canvas = new OffscreenCanvas(w, h);
        const g = canvas.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(bmp, 0, 0, w, h);
        const out = await canvas.convertToBlob({ type: 'image/webp', quality });
        const buf = new Uint8Array(await out.arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        return btoa(s);
      },
      { data: input.toString('base64'), width: j.width, quality: j.quality }
    );
    const bytes = Buffer.from(b64, 'base64');
    fs.writeFileSync(path.join(IMAGES, j.out), bytes);
    console.log(`${j.out.padEnd(48)} ${String(bytes.length).padStart(6)} B   (original ${j.src}: ${input.length} B)`);
    if (!j.src.includes('logo')) { before += input.length; after += bytes.length; }
  }
  await browser.close();
  console.log(`\nwrote ${jobs.length} files`);
}

main().catch((e) => { console.error(e); process.exit(1); });
