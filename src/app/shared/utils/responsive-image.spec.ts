import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  hasTileThumbnails,
  LOGO_NAME,
  LOGO_THUMBNAIL_WIDTH,
  responsiveImageLoader,
  TILE_SRCSET,
  TILE_THUMBNAIL_NAMES,
  TILE_THUMBNAIL_SOURCES,
  TILE_THUMBNAIL_WIDTHS
} from './responsive-image';

/** The pixel size of a WebP file (lossy VP8, lossless VP8L or extended VP8X), read from its header. */
function webpSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 }; // VP8X
}

const IMAGES = join(__dirname, '..', '..', '..', 'assets', 'images');

describe('responsive images (TODO #64)', () => {
  describe('the generated files and the lists never drift apart', () => {
    it('every listed tile has a thumbnail file at every width, and the original is still there (the Introduction page and the enlargement dialog use it)', () => {
      expect(TILE_THUMBNAIL_NAMES).toHaveLength(20); // every Topic Quiz tile: 9 WebP and 11 SVG illustrations
      for (const name of TILE_THUMBNAIL_NAMES) {
        expect(existsSync(join(IMAGES, name + '.' + TILE_THUMBNAIL_SOURCES[name]))).toBe(true);
        for (const w of TILE_THUMBNAIL_WIDTHS) {
          expect(existsSync(join(IMAGES, 'thumbs', name + '-' + w + '.webp'))).toBe(true);
        }
      }
    });

    it('every tile thumbnail is exactly 10:7: 300x210, 450x315 and 600x420', () => {
      const heights: Record<number, number> = { 300: 210, 450: 315, 600: 420 };
      for (const name of TILE_THUMBNAIL_NAMES) {
        for (const w of TILE_THUMBNAIL_WIDTHS) {
          expect({ name, w, ...webpSize(join(IMAGES, 'thumbs', name + '-' + w + '.webp')) }).toEqual({ name, w, width: w, height: heights[w] });
        }
      }
    });

    it('no thumbnail is blank or truncated: a bigger thumbnail of the same picture is always a bigger file (the Angular-CLI 450 and 600 px thumbnails were once written blank, 838 and 1,044 bytes next to a 10 kB 300 px one)', () => {
      const bytes = (name: string, w: number): number => readFileSync(join(IMAGES, 'thumbs', name + '-' + w + '.webp')).length;
      for (const name of TILE_THUMBNAIL_NAMES) {
        const [small, medium, large] = TILE_THUMBNAIL_WIDTHS.map((w) => bytes(name, w));
        expect({ name, ok: small > 400 && medium > small && large > medium }).toEqual({ name, ok: true });
        expect({ name, ok: medium < small * 4 && large < medium * 4 }).toEqual({ name, ok: true }); // and no absurd jump either
      }
    });

    it('there are no thumbnail files that are not in the list', () => {
      const expected = TILE_THUMBNAIL_NAMES.flatMap((n) => TILE_THUMBNAIL_WIDTHS.map((w) => n + '-' + w + '.webp')).sort();
      expect(readdirSync(join(IMAGES, 'thumbs')).sort()).toEqual(expected);
    });

    it('the logo thumbnail exists next to the untouched original', () => {
      expect(existsSync(join(IMAGES, LOGO_NAME + '-' + LOGO_THUMBNAIL_WIDTH + '.webp'))).toBe(true);
      expect(existsSync(join(IMAGES, LOGO_NAME + '.webp'))).toBe(true);
    });
  });

  describe('hasTileThumbnails', () => {
    it('is true only for a relative app asset that has thumbnails', () => {
      expect(hasTileThumbnails('assets/images/material.webp')).toBe(true);
      expect(hasTileThumbnails('assets/images/http.svg')).toBe(true); // the SVG tiles have thumbnails too (the original SVG still serves the enlargement dialog)
      expect(hasTileThumbnails('assets/images/http.webp')).toBe(false); // the name AND the format must match the listed original
      expect(hasTileThumbnails('assets/images/material.svg')).toBe(false);
      expect(hasTileThumbnails('assets/images/quiz-placeholder.svg')).toBe(false);
      expect(hasTileThumbnails('assets/images/unknown-topic.webp')).toBe(false);
      expect(hasTileThumbnails('https://example.com/assets/images/material.webp')).toBe(false); // another host has no thumbnails
      expect(hasTileThumbnails('/assets/images/material.webp')).toBe(false);
      expect(hasTileThumbnails('assets/images/thumbs/material-300.webp')).toBe(false);
      expect(hasTileThumbnails(null)).toBe(false);
      expect(hasTileThumbnails('')).toBe(false);
    });

    it('the srcset value lists every generated width', () => {
      expect(TILE_SRCSET).toBe('300w, 450w, 600w');
    });
  });

  describe('responsiveImageLoader', () => {
    const load = (src: string, width?: number): string => responsiveImageLoader({ src, width });

    it('leaves any image unchanged when no width is requested (a plain src)', () => {
      expect(load('assets/images/material.webp')).toBe('assets/images/material.webp');
      expect(load('assets/images/angular-quiz-platform-logo.webp')).toBe('assets/images/angular-quiz-platform-logo.webp');
    });

    it('maps a tile to the smallest thumbnail that is at least the requested width', () => {
      expect(load('assets/images/material.webp', 150)).toBe('assets/images/thumbs/material-300.webp');
      expect(load('assets/images/material.webp', 300)).toBe('assets/images/thumbs/material-300.webp');
      expect(load('assets/images/material.webp', 301)).toBe('assets/images/thumbs/material-450.webp');
      expect(load('assets/images/material.webp', 450)).toBe('assets/images/thumbs/material-450.webp');
      expect(load('assets/images/material.webp', 600)).toBe('assets/images/thumbs/material-600.webp');
    });

    it('serves the ORIGINAL when more than the largest thumbnail is requested', () => {
      expect(load('assets/images/material.webp', 601)).toBe('assets/images/material.webp');
      expect(load('assets/images/material.webp', 1080)).toBe('assets/images/material.webp');
    });

    it('maps an SVG tile to its generated WebP thumbnails, and never touches the SVG original itself', () => {
      expect(load('assets/images/http.svg', 150)).toBe('assets/images/thumbs/http-300.webp');
      expect(load('assets/images/dependency-injection-advanced.svg', 450)).toBe('assets/images/thumbs/dependency-injection-advanced-450.webp');
      expect(load('assets/images/http.svg', 601)).toBe('assets/images/http.svg');
      expect(load('assets/images/http.svg')).toBe('assets/images/http.svg'); // a plain src is unchanged
    });

    it('falls back to the original for anything without thumbnails (placeholder, other hosts, unknown names, a listed name in the wrong format)', () => {
      for (const src of ['assets/images/http.webp', 'assets/images/quiz-placeholder.svg', 'assets/images/unknown-topic.webp', 'https://example.com/assets/images/material.webp']) {
        expect(load(src, 300)).toBe(src);
      }
    });

    it('maps the logo to its 330 px thumbnail up to 330 px and to the original above', () => {
      expect(load('assets/images/angular-quiz-platform-logo.webp', 330)).toBe('assets/images/angular-quiz-platform-logo-330.webp');
      expect(load('assets/images/angular-quiz-platform-logo.webp', 200)).toBe('assets/images/angular-quiz-platform-logo-330.webp');
      expect(load('assets/images/angular-quiz-platform-logo.webp', 495)).toBe('assets/images/angular-quiz-platform-logo.webp');
    });
  });
});
