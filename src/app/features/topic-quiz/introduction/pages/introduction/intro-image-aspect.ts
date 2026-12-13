/**
 * Intrinsic dimensions (px; SVG = viewBox) of the topic artwork under assets/images, used ONLY to reserve the intro image's box on
 * narrow screens before the file loads: the box takes the artwork's own aspect ratio, so nothing is cropped, letterboxed or shifted
 * when it loads. A spec compares every entry with the real file, so a replaced image cannot silently drift from this table.
 * An image that is not listed here (e.g. a new topic) falls back to the placeholder's 400:270 box; it still renders undistorted
 * (`object-fit: contain`), it just may letterbox until it is added.
 */
export const INTRO_IMAGE_DIMENSIONS: Readonly<
  Record<string, readonly [number, number]>
> = {
  'angular-cli.webp': [880, 491],
  'change-detection.svg': [620, 460],
  'component-architecture.svg': [600, 450],
  'component-tree.webp': [880, 406],
  'create-first-app.webp': [880, 385],
  'dependency-injection-advanced.svg': [620, 450],
  'dependency-injection.webp': [880, 382],
  'design-patterns.svg': [600, 360],
  'directives.svg': [600, 430],
  'forms.webp': [880, 467],
  'http.svg': [620, 460],
  'material.webp': [880, 778],
  'performance.svg': [620, 460],
  'pipes.svg': [600, 340],
  'quiz-placeholder.svg': [400, 270],
  'router.webp': [880, 492],
  'rxjs.svg': [620, 460],
  'signals.svg': [620, 460],
  'templates.webp': [880, 564],
  'testing.svg': [620, 460],
  'typescript.webp': [893, 603]
};

/**
 * Images that are the topic artwork centred on a plain white landscape canvas (so the 400x270 desktop box is filled, undistorted and
 * uncropped). On narrow screens the box keeps the artwork's own shape instead and `object-fit: cover` trims the white padding,
 * so the phone layout shows exactly the original square artwork. Value = the artwork's shape without the padding.
 */
export const INTRO_PADDED_IMAGE_BOX: Readonly<
  Record<string, readonly [number, number]>
> = {
  'typescript.webp': [599, 603]
};

const FALLBACK: readonly [number, number] = [400, 270];

function fileOf(url: string | null | undefined): string {
  return (url ?? '').split(/[?#]/)[0].split('/').pop() ?? '';
}

/** CSS `aspect-ratio` value ("880 / 491") for an image URL such as `assets/images/angular-cli.webp`. */
export function introImageAspectRatio(url: string | null | undefined): string {
  const file = fileOf(url);
  const [w, h] =
    INTRO_PADDED_IMAGE_BOX[file] ?? INTRO_IMAGE_DIMENSIONS[file] ?? FALLBACK;
  return `${w} / ${h}`;
}

/**
 * The FILE's own width / height (the whole canvas, padding included), as a plain number: wide screens size the box from it so the box is exactly
 * the image and nothing is letterboxed (see the 900px rule in introduction.component.scss). Unknown images use the 400:270 placeholder ratio.
 */
export function introImageCanvasRatio(url: string | null | undefined): number {
  const [w, h] = INTRO_IMAGE_DIMENSIONS[fileOf(url)] ?? FALLBACK;
  return Math.round((w / h) * 10000) / 10000;
}

/** True for artwork on a padded landscape canvas (see INTRO_PADDED_IMAGE_BOX). */
export function introImageIsPadded(url: string | null | undefined): boolean {
  return fileOf(url) in INTRO_PADDED_IMAGE_BOX;
}
