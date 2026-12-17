import type { ImageLoaderConfig } from '@angular/common';

/**
 * Responsive WebP thumbnails for the Quiz Selection tiles and the header logo (TODO #64). All 20 Topic Quiz tiles (9 WebP and 11 SVG
 * illustrations) have 10:7 thumbnails at 300x210, 450x315 and 600x420, normalised so every tile shows its artwork at a consistent scale, centred,
 * with the same padding (see `scripts/generate-thumbnails.js`).
 *
 * The files are produced by `scripts/generate-thumbnails.js`; the lists below MUST match them (responsive-image.spec.ts fails if they drift).
 * The originals are never replaced: the Introduction page and the image enlargement dialog keep using them at full resolution, and every image
 * without generated thumbnails (the placeholder, API images that are absolute URLs or not listed here) is served exactly as before.
 *
 * Used as an `IMAGE_LOADER` provided by components that opt in, NOT globally: with any loader, NgOptimizedImage generates a `srcset` for
 * every image it renders, which must not touch the Introduction page's full-resolution priority images.
 */

/** Widths (px) of the generated tile thumbnails (heights 210, 315 and 420: exactly 10:7). */
export const TILE_THUMBNAIL_WIDTHS = [300, 450, 600] as const;

/** The tile illustrations that have generated thumbnails: file name (without extension, under assets/images) and the format of the original. */
export const TILE_THUMBNAIL_SOURCES: Readonly<Record<string, 'webp' | 'svg'>> = {
  'angular-cli': 'webp',
  'change-detection': 'svg',
  'component-architecture': 'svg',
  'component-tree': 'webp',
  'create-first-app': 'webp',
  'dependency-injection': 'webp',
  'dependency-injection-advanced': 'svg',
  'design-patterns': 'svg',
  directives: 'svg',
  forms: 'webp',
  http: 'svg',
  material: 'webp',
  performance: 'svg',
  pipes: 'svg',
  router: 'webp',
  rxjs: 'svg',
  signals: 'svg',
  templates: 'webp',
  testing: 'svg',
  typescript: 'webp'
};

/** The tile illustrations that have generated thumbnails (file names without extension, under assets/images). */
export const TILE_THUMBNAIL_NAMES: readonly string[] = Object.keys(TILE_THUMBNAIL_SOURCES);

export const LOGO_NAME = 'angular-quiz-platform-logo';
/** Width (px) of the generated logo thumbnail; the 495 px original serves denser screens. */
export const LOGO_THUMBNAIL_WIDTH = 330;

/** `ngSrcset` value for a tile that has thumbnails: "300w, 450w, 600w". */
export const TILE_SRCSET = TILE_THUMBNAIL_WIDTHS.map((w) => `${w}w`).join(', ');
/** `ngSrcset` value for the logo: the thumbnail, then the original for denser screens. */
export const LOGO_SRCSET = `${LOGO_THUMBNAIL_WIDTH}w, 495w`;

// Only RELATIVE app assets are mapped: an absolute URL (another host) has no thumbnails there, so it is never rewritten.
const APP_IMAGE = /^assets\/images\/([a-z0-9-]+)\.(webp|svg)$/;

/** The generated-thumbnail name of a RELATIVE tile illustration whose name AND format are both listed, else null. */
function tileThumbnailName(url: string | null | undefined): string | null {
  const m = url ? APP_IMAGE.exec(url) : null;
  return m !== null && TILE_THUMBNAIL_SOURCES[m[1]] === m[2] ? m[1] : null;
}

/** True when `url` is a tile illustration that has generated thumbnails. */
export function hasTileThumbnails(url: string | null | undefined): boolean {
  return tileThumbnailName(url) !== null;
}

/**
 * NgOptimizedImage loader. No width requested (a plain `src`): unchanged. Tile illustration with thumbnails: the smallest generated
 * thumbnail that is at least the requested width, or the original when more is asked than the largest thumbnail has. The logo: its
 * 330 px thumbnail up to 330, the original above. Everything else: unchanged.
 */
export function responsiveImageLoader(config: ImageLoaderConfig): string {
  const { src, width } = config;
  if (!width) return src;
  const tile = tileThumbnailName(src);
  if (tile) {
    const w = TILE_THUMBNAIL_WIDTHS.find((x) => x >= width);
    return w ? `assets/images/thumbs/${tile}-${w}.webp` : src;
  }
  if (src === `assets/images/${LOGO_NAME}.webp` && width <= LOGO_THUMBNAIL_WIDTH) {
    return `assets/images/${LOGO_NAME}-${LOGO_THUMBNAIL_WIDTH}.webp`;
  }
  return src;
}
