import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * TODO #26: the browser-tab favicon is its own pair of files (the Angular logo with a black check badge, scripts/generate-favicon.js). It used to be
 * icons/icon-96x96.png, the same file as a PWA install icon, so the install icons must stay untouched and separate from it.
 */
const SRC = join(__dirname, '..', '..', '..');
const read = (p: string): string => readFileSync(join(SRC, p), 'utf8');

describe('favicon (TODO #26)', () => {
  const html = read('index.html');

  it('index.html points the tab icon at the three favicon files (16, 32, 96 px, each drawn at its own size), with relative hrefs so the GitHub Pages <base> applies', () => {
    expect(html).toContain('<link rel="icon" type="image/png" sizes="16x16" href="icons/favicon-16x16.png"/>');
    expect(html).toContain('<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32x32.png"/>');
    expect(html).toContain('<link rel="icon" type="image/png" sizes="96x96" href="icons/favicon-96x96.png"/>');
    expect(html).not.toMatch(/rel="icon"[^>]*href="\//); // never a root-absolute href
    expect(html).not.toContain('href="icons/icon-96x96.png"'); // no longer the PWA install icon (note: "favicon-96x96" also contains "icon-96x96")
  });

  it('all three favicon files exist and are PNGs of their own size', () => {
    for (const f of ['favicon-16x16.png', 'favicon-32x32.png', 'favicon-96x96.png']) {
      const file = join(SRC, 'icons', f);
      expect(existsSync(file)).toBe(true);
      const bytes = readFileSync(file);
      expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
      const size = Number(f.match(/-(\d+)x/)![1]);
      expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([size, size]); // the PNG header's width and height
    }
  });

  it('the generator keeps the approved design (logo tucked lower-left, check in the upper-right corner) and renders reproducibly', () => {
    const script = readFileSync(join(SRC, '..', 'scripts', 'generate-favicon.js'), 'utf8');
    // the approved "N1": the logo 12.4 px tall at the lower-left (16 px units) and a 2.4 px black check with a 0.9 px white outline
    expect(script).toContain('const LOGO = { x: 0.2, y: 3.5, h: 12.4 };');
    expect(script).toContain('points: [[9.8, 3.4], [12.0, 6.0], [15.4, 1.0]], width: 2.4, outline: 0.9');
    // each size is drawn natively, in all three sizes
    expect(script).toContain('const SIZES = [16, 32, 96];');
    // software rasterisation: with the GPU path Chromium anti-aliases the 16 px canvas differently, so the pixels were not reproducible
    expect(script).toContain("args: ['--disable-gpu']");
  });

  it('the PWA install icons and the manifest are untouched: they still reference icon-*.png, never the favicon files', () => {
    const manifest = read('manifest.webmanifest');
    expect(manifest).not.toContain('favicon');
    for (const n of ['72x72', '96x96', '128x128', '144x144', '152x152', '192x192', '384x384', '512x512']) {
      expect(manifest).toContain(`icons/icon-${n}.png`);
      expect(existsSync(join(SRC, 'icons', `icon-${n}.png`))).toBe(true);
    }
  });
});
