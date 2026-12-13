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

  it('index.html points the tab icon at the two favicon files, with relative hrefs so the GitHub Pages <base> applies', () => {
    expect(html).toContain('<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32x32.png"/>');
    expect(html).toContain('<link rel="icon" type="image/png" sizes="96x96" href="icons/favicon-96x96.png"/>');
    expect(html).not.toMatch(/rel="icon"[^>]*href="\//); // never a root-absolute href
    expect(html).not.toContain('href="icons/icon-96x96.png"'); // no longer the PWA install icon (note: "favicon-96x96" also contains "icon-96x96")
  });

  it('both favicon files exist and are PNGs', () => {
    for (const f of ['favicon-32x32.png', 'favicon-96x96.png']) {
      const file = join(SRC, 'icons', f);
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file).subarray(1, 4).toString('ascii')).toBe('PNG');
    }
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
