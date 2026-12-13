import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  hasTileThumbnails,
  LOGO_NAME,
  LOGO_THUMBNAIL_WIDTH,
  responsiveImageLoader,
  TILE_SRCSET,
  TILE_THUMBNAIL_NAMES,
  TILE_THUMBNAIL_WIDTHS
} from './responsive-image';

const IMAGES = join(__dirname, '..', '..', '..', 'assets', 'images');

describe('responsive images (TODO #64)', () => {
  describe('the generated files and the lists never drift apart', () => {
    it('every listed tile has a thumbnail file at every width, and the original is still there (the Introduction page uses it)', () => {
      for (const name of TILE_THUMBNAIL_NAMES) {
        expect(existsSync(join(IMAGES, name + '.webp'))).toBe(true);
        for (const w of TILE_THUMBNAIL_WIDTHS) {
          expect(existsSync(join(IMAGES, 'thumbs', name + '-' + w + '.webp'))).toBe(true);
        }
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
      expect(hasTileThumbnails('assets/images/http.svg')).toBe(false); // SVG tiles scale on their own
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

    it('falls back to the original for anything without thumbnails (SVG, placeholder, other hosts, unknown names)', () => {
      for (const src of ['assets/images/http.svg', 'assets/images/quiz-placeholder.svg', 'assets/images/unknown-topic.webp', 'https://example.com/assets/images/material.webp']) {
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
