import { test, expect, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * TODO #64: every Topic Quiz tile image really LOADS and DECODES and is not blank, at desktop, tablet and phone sizes, and every generated thumbnail file is a
 * valid, non-blank WebP. (Checking only that the tile boxes have the right size missed the Angular-CLI 450 and 600 px thumbnails, which were written blank.)
 * The enlargement dialog keeps the ORIGINAL full-resolution image.
 */

const THUMBS = readdirSync(join(process.cwd(), 'src', 'assets', 'images', 'thumbs')).filter((f) => f.endsWith('.webp'));

/** Draws a decoded image to a small canvas and counts pixels that differ from the top-left pixel: a blank (uniform or black) image has almost none. */
const NON_BLANK = `(img) => {
  const c = document.createElement('canvas');
  c.width = Math.min(img.naturalWidth, 240);
  c.height = Math.min(img.naturalHeight, 168);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 40) n++;
  return n;
}`;

async function openTiles(page: Page, width: number, height: number, dpr: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto('/quiz');
  await page.locator('.quiz-tile').first().waitFor({ state: 'visible', timeout: 30_000 });
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 350) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120)); // the lazy tiles load as they come into view
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(2500);
  void dpr;
}

for (const [name, width, height, dpr] of [
  ['desktop 1440', 1440, 900, 1],
  ['tablet 768', 768, 1000, 2],
  ['phone 390', 390, 844, 3]
] as const) {
  test.describe(`tile images, ${name}`, () => {
    test.use({ deviceScaleFactor: dpr });

    test('every Topic Quiz tile image loads, decodes and is not blank (and none fails to download)', async ({ page }) => {
      const failed: string[] = [];
      page.on('response', (r) => {
        if (/assets\/images/.test(r.url()) && r.status() >= 400) failed.push(r.status() + ' ' + r.url());
      });
      page.on('requestfailed', (r) => {
        if (/assets\/images/.test(r.url())) failed.push('FAILED ' + r.url());
      });
      await openTiles(page, width, height, dpr);
      const rows = await page.evaluate(async (fn) => {
        const nonBlank = eval(fn) as (img: HTMLImageElement) => number;
        return Promise.all(
          Array.from(document.querySelectorAll<HTMLImageElement>('.quiz-tile:not(.interview-tile) img.quiz-tile__image')).map(async (img) => {
            let decoded = true;
            try {
              await img.decode();
            } catch {
              decoded = false;
            }
            const box = img.getBoundingClientRect();
            return {
              title: img.closest('.quiz-tile')?.querySelector('.quiz-title')?.textContent?.trim() ?? '',
              current: img.currentSrc.split('/').pop(),
              complete: img.complete,
              decoded,
              natural: img.naturalWidth > 0 && img.naturalHeight > 0,
              nonBlank: decoded ? nonBlank(img) : 0,
              ratio: +(box.width / box.height).toFixed(2)
            };
          })
        );
      }, NON_BLANK);
      // One image per rendered tile. The e2e harness serves the synthetic fixture catalog (7 quizzes), not the 20 production tiles; the
      // 20 production images are covered by the generated-thumbnail test below (60 files = 20 tiles x 3 widths).
      const tileCount = await page.locator('.quiz-tile:not(.interview-tile)').count();
      expect(tileCount).toBeGreaterThan(0);
      expect(rows).toHaveLength(tileCount);
      for (const r of rows) expect({ ...r, ok: r.complete && r.decoded && r.natural && r.nonBlank > 30 }).toMatchObject({ ok: true });
      expect(new Set(rows.map((r) => r.ratio))).toEqual(new Set([1.43])); // every box is 10:7
      expect(failed).toEqual([]);
    });
  });
}

test('every generated thumbnail file (all 60) is served, decodes and is not blank', async ({ page }) => {
  await page.goto('/quiz');
  await page.locator('.quiz-tile').first().waitFor({ state: 'visible', timeout: 30_000 });
  expect(THUMBS).toHaveLength(60); // 20 tiles x 300, 450, 600
  const bad = await page.evaluate(
    async ({ names, fn }) => {
      const nonBlank = eval(fn) as (img: HTMLImageElement) => number;
      const problems: string[] = [];
      for (const n of names) {
        const res = await fetch('/assets/images/thumbs/' + n);
        if (res.status !== 200 || !(res.headers.get('content-type') ?? '').includes('webp')) problems.push(n + ': HTTP ' + res.status);
        const img = new Image();
        img.src = '/assets/images/thumbs/' + n + '?v=' + Date.now();
        try {
          await img.decode();
        } catch {
          problems.push(n + ': does not decode');
          continue;
        }
        if (nonBlank(img) < 30) problems.push(n + ': BLANK');
      }
      return problems;
    },
    { names: THUMBS, fn: NON_BLANK }
  );
  expect(bad).toEqual([]);
});

test('the enlargement dialog still opens the ORIGINAL full-resolution image, not a thumbnail', async ({ page }) => {
  await openTiles(page, 1440, 900, 1);
  await page.locator('.quiz-tile:not(.interview-tile) .quiz-tile__zoom').nth(1).click();
  const img = page.locator('.cdk-overlay-container img').first();
  await img.waitFor({ state: 'visible', timeout: 10_000 });
  const src = (await img.getAttribute('src')) ?? '';
  // The dialog shows an ORIGINAL asset, never a generated thumbnail. (The harness catalog's tiles use the placeholder original, an SVG.)
  expect(src).toMatch(/assets\/images\/[a-z-]+\.(webp|svg)$/);
  expect(src).not.toContain('/thumbs/');
  // And the originals the production tiles open are full resolution: Angular Forms' WebP original is the 880 px file, not a 300-600 px thumbnail.
  const formsWidth = await page.evaluate(async () => {
    const original = new Image();
    original.src = '/assets/images/forms.webp?v=' + Date.now();
    await original.decode();
    return original.naturalWidth;
  });
  expect(formsWidth).toBeGreaterThan(600);
});
