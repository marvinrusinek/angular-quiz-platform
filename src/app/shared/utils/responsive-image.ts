import type { ImageLoaderConfig } from '@angular/common';

/**
 * Responsive WebP thumbnails for the Quiz Selection tiles and the header logo (TODO #64, measured: the 9 tile images shrink from
 * 233,724 B to 47,650 B at 300 px, 82,842 B at 450 px and 124,002 B at 600 px).
 *
 * The files are produced by `scripts/generate-thumbnails.js`; the lists below MUST match them (responsive-image.spec.ts fails if they drift).
 * The originals are never replaced: the Introduction page keeps using them at full resolution, and every image without generated
 * thumbnails (the SVG tiles, the placeholder, API images that are absolute URLs or not listed here) is served exactly as before.
 *
 * Used as an `IMAGE_LOADER` provided by components that opt in, NOT globally: with any loader, NgOptimizedImage generates a `srcset` for
 * every image it renders, which must not touch the Introduction page's full-resolution priority images.
 */

/** Widths (px) of the generated tile thumbnails. */
export const TILE_THUMBNAIL_WIDTHS = [300, 450, 600] as const;

/** The tile illustrations that have generated thumbnails (file names without extension, under assets/images). */
export const TILE_THUMBNAIL_NAMES: readonly string[] = [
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

export const LOGO_NAME = 'angular-quiz-platform-logo';
/** Width (px) of the generated logo thumbnail; the 495 px original serves denser screens. */
export const LOGO_THUMBNAIL_WIDTH = 330;

/** `ngSrcset` value for a tile that has thumbnails: "300w, 450w, 600w". */
export const TILE_SRCSET = TILE_THUMBNAIL_WIDTHS.map((w) => `${w}w`).join(', ');
/** `ngSrcset` value for the logo: the thumbnail, then the original for denser screens. */
export const LOGO_SRCSET = `${LOGO_THUMBNAIL_WIDTH}w, 495w`;

// Only RELATIVE app assets are mapped: an absolute URL (another host) has no thumbnails there, so it is never rewritten.
const APP_WEBP = /^assets\/images\/([a-z0-9-]+)\.webp$/;

/** True when `url` is a tile illustration that has generated thumbnails. */
export function hasTileThumbnails(url: string | null | undefined): boolean {
  const m = url ? APP_WEBP.exec(url) : null;
  return m !== null && TILE_THUMBNAIL_NAMES.includes(m[1]);
}

/**
 * NgOptimizedImage loader. No width requested (a plain `src`): unchanged. Tile illustration with thumbnails: the smallest generated
 * thumbnail that is at least the requested width, or the original when more is asked than the largest thumbnail has. The logo: its
 * 330 px thumbnail up to 330, the original above. Everything else: unchanged.
 */
export function responsiveImageLoader(config: ImageLoaderConfig): string {
  const { src, width } = config;
  if (!width) return src;
  const m = APP_WEBP.exec(src);
  if (!m) return src;
  const name = m[1];
  if (TILE_THUMBNAIL_NAMES.includes(name)) {
    const w = TILE_THUMBNAIL_WIDTHS.find((x) => x >= width);
    return w ? `assets/images/thumbs/${name}-${w}.webp` : src;
  }
  if (name === LOGO_NAME && width <= LOGO_THUMBNAIL_WIDTH) {
    return `assets/images/${LOGO_NAME}-${LOGO_THUMBNAIL_WIDTH}.webp`;
  }
  return src;
}
