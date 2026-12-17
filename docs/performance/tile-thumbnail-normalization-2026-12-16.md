# TODO #64: Quiz tile thumbnail normalisation (2026-12-16)

Follow-up to `image-loading-results-2026-12-12.md`. **The broader #64 work stays open**: the rest of the image optimisation, the NG02955 "LCP image not marked priority" warning (it appears in dev with the old and the new assets) and the performance audit.

## Why

All 20 Topic Quiz tiles already rendered in an identical 10:7 box (`aspect-ratio: 300 / 210`, `object-fit: cover`): 150 x 105 on desktop, 120 x 84 on tablet, 300 x 210 on a phone, measured with no deviation. They still looked uneven because the SOURCE pictures differ: ratios from 1.13 to 2.30, and several have a lot of blank margin (Forms and Router about 30 % blank at the bottom, HTTP 33 %). `cover` crops the wide banners' sides (text cut off) and leaves the whitespace-heavy ones small.

## What changed

- `scripts/generate-thumbnails.js` now writes exactly **10:7 thumbnails for all 20 tiles** (9 WebP and 11 SVG illustrations) at **300 x 210, 450 x 315 and 600 x 420**, 60 files in `src/assets/images/thumbs/`. Per illustration (an SVG is rasterised at 4x first): find the artwork's bounding box (pixels differing from the top-left background colour by more than 10, plus a 1 % margin); a full-bleed picture (the artwork covers more than 97 % of both sides: Material, Templates, Angular-CLI) is filled into the canvas like `cover` did; anything else is trimmed and fitted uniformly (no distortion) inside the canvas minus 6 % padding, centred, on its own background colour so the tile looks seamless. The 600 x 420 canvas is encoded and downscaled for the smaller widths (WebP, quality 0.8). The header logo thumbnail is unchanged.
- `src/app/shared/utils/responsive-image.ts`: `TILE_THUMBNAIL_SOURCES` lists every tile with the format of its original; `hasTileThumbnails` and the loader map both WebP and SVG tiles (name AND format must match; a plain `src` and the originals are never rewritten).
- Unchanged: the responsive CSS, `tileSizes` (`(max-width: 760px) 300px, 150px`), the image-loading behaviour, and **every original**. The SVG tiles keep the original SVG as their `src`, which is what the enlargement dialog opens (the dialog never uses a thumbnail); the Introduction page uses `disableOptimizedSrcset` and is unaffected.

## The generator bug (found in review: the Angular-CLI tile showed nothing)

The first version composed each picture on an `OffscreenCanvas` and drew it into three output canvases (300, 450, 600), encoding each. After the first encode the next drawings intermittently came out completely BLACK, which the encoder wrote as a tiny file: `angular-cli-450.webp` and `angular-cli-600.webp` were 838 and 1,044 bytes (the 300 px one 10,342 B). The files were served 200 and decoded, so only a look at the pixels showed it; the earlier checks measured box sizes and the srcset, not content.

**Fix**: the composed picture is a regular DOM canvas (as the preview script had used), and the generator now REFUSES to write a blank thumbnail (it samples every output for pixels that differ from the background and throws). All 60 files were then verified to serve, decode, be WebP and be non-blank.

## Regression tests

- Jest (`responsive-image.spec.ts`): every tile has thumbnails at all three widths and its original (`webp` or `svg`); every thumbnail is exactly 300x210, 450x315 or 600x420 (parsed from the WebP header); a bigger thumbnail is always a bigger file with no absurd jump (the blank pair was 838 / 1,044 B beside 10 kB); SVG tiles map to thumbnails and a listed name in the wrong format does not.
- `quiz-selection.component.spec.ts`: an SVG tile gets the srcset and sizes while its `src` stays the original SVG.
- `e2e/quiz-tile-images.spec.ts` (real browser): at 1440 px, 768 px at 2x and 390 px at 3x all 20 tile images are complete, decoded, non-blank, in 10:7 boxes with no failed download; all 60 thumbnail files are served, decode and are non-blank; the enlargement dialog opens the original (880 px, not a thumbnail).
- **Negative control** (isolated: the real `angular-cli-450.webp` was temporarily replaced by a black 808-byte WebP, the tests run, the file restored byte-identically): the Jest size test failed and the "all 60 thumbnails" browser test failed with `angular-cli-450.webp: BLANK`. The three viewport tests passed because at those densities the tile picks the 300 / 600 px file, not the 450 one: they guard what is displayed, the 60-file test guards every file.

## Asset size trade-off (measured)

| | Before | After |
|---|---|---|
| 9 WebP thumbnail sets (all 3 widths) | 254,608 B | 256,888 B (+2,280 B) |
| 11 SVG-derived thumbnail sets (all 3 widths), new | none | 251,160 B |
| Net added on disk and in the service-worker precache | | **+253,440 B** |
| One visitor, 20 tiles, one width each: 300 px | 79,543 B | 102,302 B (+22,759 B) |
| 450 px | 114,621 B | 163,654 B (+49,033 B) |
| 600 px | 155,781 B | 242,092 B (+86,311 B) |

"Before" for an SVG tile is its original SVG (the 11 originals total 31,779 B and stay in place). A phone at 3x loads the 600 px files; a desktop at 1x the 300 px ones.

## Verification and what is still open

The owner visually approved the result on localhost (dark mode good, light mode acceptable, Angular-CLI displays, the tiles look more consistent). Still open under #64: the broader image optimisation, the LCP warning and the performance audit.
