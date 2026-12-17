/**
 * Generates the responsive WebP thumbnails used by the Quiz Selection tiles and the header logo.
 *
 *   node scripts/generate-thumbnails.js            (needs the `playwright` dev dependency's Chromium; no other dependency)
 *
 * The originals in src/assets/images are NEVER modified (the Introduction page and the image enlargement dialog keep using them at full
 * resolution). The thumbnails are written next to them:
 *   src/assets/images/thumbs/<name>-300.webp | -450.webp | -600.webp   (quiz tile illustrations: 300x210, 450x315, 600x420)
 *   src/assets/images/angular-quiz-platform-logo-330.webp              (header logo for 1x to ~1.9x screens; the 495 px original serves denser ones)
 *
 * TODO #64: ALL 20 Topic Quiz tiles (9 WebP and 11 SVG illustrations) get exactly 10:7 thumbnails, so every tile shows its artwork at a consistent
 * scale, centred, with the same padding and no cropping or distortion. Per illustration (an SVG is first rasterised at 4x its size):
 *   - find the artwork's bounding box (every pixel that differs from the background colour sampled at the top-left corner by more than 10), plus
 *     a 1 % margin so soft edges are never clipped;
 *   - a full-bleed picture (the artwork covers more than 97 % of both sides) is filled into the 10:7 canvas like the tile's `object-fit: cover`
 *     did (centred, no padding);
 *   - anything else is trimmed to its bounding box and fitted uniformly (no distortion) inside the canvas minus 6 % padding on every side,
 *     centred, on the illustration's own background colour (so the tile looks seamless).
 * The 600x420 canvas is encoded, and downscaled for 450x315 and 300x210. Encoding runs in Chromium (OffscreenCanvas.convertToBlob, i.e. libwebp),
 * with high-quality smoothing.
 * The lists below must match src/app/shared/utils/responsive-image.ts; its spec fails if the files and the list drift apart.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const IMAGES = path.join(__dirname, '..', 'src', 'assets', 'images');
/** The tile illustrations: file name (under assets/images) of every Topic Quiz tile. */
const TILE_SOURCES = [
  'angular-cli.webp',
  'change-detection.svg',
  'component-architecture.svg',
  'component-tree.webp',
  'create-first-app.webp',
  'dependency-injection.webp',
  'dependency-injection-advanced.svg',
  'design-patterns.svg',
  'directives.svg',
  'forms.webp',
  'http.svg',
  'material.webp',
  'performance.svg',
  'pipes.svg',
  'router.webp',
  'rxjs.svg',
  'signals.svg',
  'templates.webp',
  'testing.svg',
  'typescript.webp'
];
const TILE_WIDTHS = [300, 450, 600];
const TILE_QUALITY = 0.8;
const TILE_RATIO = 10 / 7; // 300 x 210
const TILE_PADDING = 0.06;
const LOGO = { name: 'angular-quiz-platform-logo', width: 330, quality: 0.92 };

async function main() {
  fs.mkdirSync(path.join(IMAGES, 'thumbs'), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('about:blank');

  const toBase64 = `
    async function encode(canvas, quality) {
      const out = await canvas.convertToBlob({ type: 'image/webp', quality });
      const buf = new Uint8Array(await out.arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      return btoa(s);
    }`;

  let before = 0;
  let after = 0;
  for (const file of TILE_SOURCES) {
    const name = file.replace(/\.\w+$/, '');
    const input = fs.readFileSync(path.join(IMAGES, file));
    const mime = file.endsWith('.svg') ? 'image/svg+xml' : 'image/webp';
    const results = await page.evaluate(
      async ({ data, mime, widths, quality, ratio, padding, toBase64Src }) => {
        // eslint-disable-next-line no-eval
        const encode = eval('(' + toBase64Src.replace(/^\s*async function encode/, 'async function') + ')');
        const img = await new Promise((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = () => reject(new Error('cannot decode the image'));
          i.src = 'data:' + mime + ';base64,' + data;
        });
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        // the raster everything is cropped from: an SVG at 4x its size (its own drawImage source rectangle is in viewBox units), a bitmap as is
        const up = mime === 'image/svg+xml' ? 4 : 1;
        const aw = Math.round(nw * up);
        const ah = Math.round(nh * up);
        const cv = document.createElement('canvas');
        cv.width = aw;
        cv.height = ah;
        const g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, aw, ah);
        const d = g.getImageData(0, 0, aw, ah).data;
        const px = (x, y) => {
          const k = (y * aw + x) * 4;
          return [d[k], d[k + 1], d[k + 2], d[k + 3]];
        };
        const bg = px(1, 1);
        const diff = (q) => (q[3] < 20 && bg[3] < 20 ? 0 : Math.max(Math.abs(q[0] - bg[0]), Math.abs(q[1] - bg[1]), Math.abs(q[2] - bg[2]), Math.abs(q[3] - bg[3])));
        let minX = aw, minY = ah, maxX = -1, maxY = -1;
        for (let y = 0; y < ah; y++) {
          for (let x = 0; x < aw; x++) {
            if (diff(px(x, y)) > 10) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        const m = Math.round(Math.min(aw, ah) * 0.01);
        minX = Math.max(0, minX - m);
        minY = Math.max(0, minY - m);
        maxX = Math.min(aw - 1, maxX + m);
        maxY = Math.min(ah - 1, maxY + m);
        const sw = maxX - minX + 1;
        const sh = maxY - minY + 1;
        const fullBleed = sw / aw > 0.97 && sh / ah > 0.97;

        const W = Math.max(...widths);
        const H = Math.round(W / ratio);
        // A regular (DOM) canvas, not an OffscreenCanvas: this composed picture is drawn into several output canvases, each of which is encoded, and
        // with an OffscreenCanvas as the source the second and third drawings intermittently came out completely BLACK once the first had been encoded (the
        // Angular-CLI 450 and 600 px thumbnails were written blank). The guard below also refuses to write a blank thumbnail.
        const full = document.createElement('canvas');
        full.width = W;
        full.height = H;
        const o = full.getContext('2d');
        o.fillStyle = bg[3] < 20 ? '#fff' : 'rgb(' + bg[0] + ',' + bg[1] + ',' + bg[2] + ')';
        o.fillRect(0, 0, W, H);
        o.imageSmoothingEnabled = true;
        o.imageSmoothingQuality = 'high';
        if (fullBleed) {
          let rw = aw;
          let rh = aw / ratio;
          if (rh > ah) {
            rh = ah;
            rw = ah * ratio;
          }
          o.drawImage(cv, (aw - rw) / 2, (ah - rh) / 2, rw, rh, 0, 0, W, H);
        } else {
          const s = Math.min((W * (1 - 2 * padding)) / sw, (H * (1 - 2 * padding)) / sh);
          const dw = sw * s;
          const dh = sh * s;
          o.drawImage(cv, minX, minY, sw, sh, (W - dw) / 2, (H - dh) / 2, dw, dh);
        }
        const out = {};
        for (const w of widths) {
          const h = Math.round(w / ratio);
          const c = new OffscreenCanvas(w, h);
          const cg = c.getContext('2d', { willReadFrequently: true });
          cg.imageSmoothingEnabled = true;
          cg.imageSmoothingQuality = 'high';
          cg.drawImage(full, 0, 0, w, h);
          // never write a blank thumbnail: the artwork must leave at least a few pixels that differ from the background
          const sample = cg.getImageData(0, 0, w, h).data;
          let differing = 0;
          for (let k = 0; k < sample.length; k += 4) {
            if (Math.abs(sample[k] - sample[0]) + Math.abs(sample[k + 1] - sample[1]) + Math.abs(sample[k + 2] - sample[2]) > 40) differing++;
          }
          if (differing < (w * h) / 500) throw new Error('the ' + w + ' px thumbnail came out blank');
          out[w] = await encode(c, quality);
        }
        return { out, mode: fullBleed ? 'cover' : 'trim+fit' };
      },
      { data: input.toString('base64'), mime, widths: TILE_WIDTHS, quality: TILE_QUALITY, ratio: TILE_RATIO, padding: TILE_PADDING, toBase64Src: toBase64 }
    );
    let total = 0;
    for (const w of TILE_WIDTHS) {
      const bytes = Buffer.from(results.out[w], 'base64');
      fs.writeFileSync(path.join(IMAGES, 'thumbs', `${name}-${w}.webp`), bytes);
      total += bytes.length;
    }
    console.log(`thumbs/${name}-300|450|600.webp`.padEnd(52) + `${String(total).padStart(7)} B  ${results.mode.padEnd(9)} (original ${file}: ${input.length} B)`);
    before += input.length;
    after += total;
  }

  // the header logo: unchanged (downscaled, keeping its own aspect ratio)
  {
    const input = fs.readFileSync(path.join(IMAGES, `${LOGO.name}.webp`));
    const b64 = await page.evaluate(
      async ({ data, width, quality, toBase64Src }) => {
        // eslint-disable-next-line no-eval
        const encode = eval('(' + toBase64Src.replace(/^\s*async function encode/, 'async function') + ')');
        const blob = await (await fetch('data:image/webp;base64,' + data)).blob();
        const bmp = await createImageBitmap(blob);
        const w = Math.min(width, bmp.width);
        const h = Math.round((bmp.height * w) / bmp.width);
        const canvas = new OffscreenCanvas(w, h);
        const g = canvas.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(bmp, 0, 0, w, h);
        return encode(canvas, quality);
      },
      { data: input.toString('base64'), width: LOGO.width, quality: LOGO.quality, toBase64Src: toBase64 }
    );
    const bytes = Buffer.from(b64, 'base64');
    fs.writeFileSync(path.join(IMAGES, `${LOGO.name}-${LOGO.width}.webp`), bytes);
    console.log(`${(LOGO.name + '-' + LOGO.width + '.webp').padEnd(52)}${String(bytes.length).padStart(7)} B  (original ${LOGO.name}.webp: ${input.length} B)`);
  }
  await browser.close();
  console.log(`\nwrote ${TILE_SOURCES.length * TILE_WIDTHS.length + 1} files; the ${TILE_SOURCES.length} tile originals total ${before} B, their 3 thumbnails each ${after} B`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
