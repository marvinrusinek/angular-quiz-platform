# TODO #64 — Image loading: implementation and before/after results (2026-12-12)

Baseline and method: `image-loading-baseline-2026-12-12.md`. Everything below is on localhost, uncommitted.

## What was implemented
1. **Quiz tile thumbnails.** `scripts/generate-thumbnails.js` (uses the Chromium Playwright already installs; no new dependency) writes
   `src/assets/images/thumbs/<name>-300|450|600.webp` for the 9 WebP tile illustrations (aspect ratio kept; the tile's `object-fit: cover` crops as
   before). `src/app/shared/utils/responsive-image.ts` is the `IMAGE_LOADER` (+ the lists); it is provided on `QuizSelectionComponent` only, and each tile
   `<img>` gets `ngSrcset="300w, 450w, 600w"` and `sizes="(max-width: 760px) 300px, 150px"`. Tiles without thumbnails (the 11 SVG tiles, the placeholder,
   any absolute or unlisted API image) keep their single original file (`disableOptimizedSrcset`). The `<img>` is keyed on its URL (`@for (url of [tileImageUrl(quiz)]; track url)`)
   because the URL changes when the API answers and NgOptimizedImage forbids changing `ngSrcset`/`sizes` after init.
   - **Introduction is untouched:** it keeps the originals (`ngSrc` + `fill` + `priority`), no loader there, so no thumbnail can reach it.
2. **Logo.** `angular-quiz-platform-logo-330.webp` (16,974 B vs 27,086 B, quality 0.92, visually indistinguishable). `srcset="…-330.webp 330w, …logo.webp 495w"`:
   the 330 px file up to ~1.9x, the 495 px original on denser screens. Quiz Selection (already a plain `<img>`) got `srcset`/`sizes`; Introduction, Results and
   the quiz header (NgOptimizedImage) got `ngSrcset="330w, 495w"`, `sizes="172px"` and `loading="eager"` plus the loader. No `priority` (the LCP element is the hero heading).
   `loading="eager"` is required there: Angular prepends `sizes="auto, …"` to a lazy image and Chrome then resolved the 495 px original before layout (measured).
   Alt text and `aria-hidden` are unchanged.
3. **Results feedback photos.** Licensing could not be established (the three JPGs are hosted in the owner's other repo, origin unknown), so they are NOT self-hosted.
   Only the geometry is corrected, in CSS: `object-fit: cover` (undistorted square crop), `aspect-ratio: 1 / 1` (the global `<600px img { height: auto !important }` no longer
   makes ellipses: congratulations was 180x153 and not-bad 180x252 on a phone, now all 180x180), `width="180" height="180"`, and a right-anchored crop for the wide
   "CONGRATULATIONS". The circular mask still trims the corners a little (as it always did).
4. **Share icons.** The Twitter and email button backgrounds use the bundled `src/assets/images/twitter.svg` / `email.svg` (byte-identical content to the remote files they replace;
   only line endings differ). The Twitter button is pixel-identical; the files are bundled as hashed `media/*.svg`, which the service worker caches. `$twitter-path`/`$email-path`
   were removed from `_variables.scss`. The `.facebook` rule still points at the remote `facebook.gif`: no local counterpart exists and no template renders it.
5. **Fonts: deferred** (as instructed).

## Results (identical local static servers, same throttling; BEFORE = the deployed cb1bb86b build, AFTER = this tree's production build)
| `/quiz` | Mobile before -> after | Desktop before -> after |
|---|---|---|
| Image requests / KB | 11 / 122 KB -> 11 / 76 KB (**-46 KB, -38%**) | 24 / 276 KB -> 24 / 84 KB (**-192 KB, -70%**) |
| Total transferred | 570 -> 525 KB (-45 KB) | 724 -> 533 KB (**-191 KB, -26%**) |
| `uses-responsive-images` | est. 79 KiB -> 14 KiB | est. 244 KiB -> 12 KiB |
| LCP (median) | 5336 -> 5307 ms | 1302 -> 1225 ms (4 interleaved runs each) |
| Performance score (median) | 58 -> 57 (noise; runs 58/63/58 vs 57/57/60) | 92 -> 95 (4 interleaved runs each) |
| TBT (median) | 525 -> 545 ms | 66 -> 30 ms (4 interleaved runs each) |
| CLS | 0.000 -> 0.000 | 0.000 -> 0.000 |
- The LCP element is the hero `<h1>` text, so image changes cannot move LCP much; the effect is bytes, bandwidth and the responsive-images audit. Lighthouse scores vary a lot run to run
  (one "after" desktop run scored 73, but so did a "before" run 82); no regression was seen in 4 interleaved desktop runs per build.
- Per page: the 6 eager mobile tiles now pick `-600.webp` (material 64 KB -> 35 KB); desktop picks `-300.webp` (150 px x2 density) for every tile; the phone at 3x picks `-600` (a little soft by design).
  Intro pages are unchanged except the logo (27 KB -> 17 KB at 1x/1.5x). The Introduction topic image still loads the original with no srcset.
- **Warm cache and offline (service worker enabled, Chromium):** both builds are controlled by the service worker after the first load, warm reloads are served by it, and OFFLINE all 22 images
  load (20 tiles + logo + angular.svg); the new build serves the thumbnails and the 330 px logo from the service worker cache.

## Not changed / left as findings
- Remote fonts (100 KB preloaded on every page) and their licences; the `ngsw` `/favicon.ico` entry; unused `backpack.svg`; the hero entrance timing that dominates the mobile LCP.
- Dev-only console warning "sanitizing HTML stripped some content" on question 4 of the TypeScript quiz (question text HTML; unrelated to images).
- Introduction desktop image sizing (e.g. Dependency Injection could be larger) is in the TODO #27/#28 scope and was NOT changed.

## Deferred items (documented for later; nothing here was changed)

### Font optimization (deferred by the owner)
- `index.html` preloads two REMOTE TrueType fonts on every page, at High priority, from `raw.githubusercontent.com/marvinrusinek/angular-9-quiz-app`:
  `DjbUpOnTheScoreboard.ttf` (46 KB) and `LucidaUnicodeCalligraphy.ttf` (54 KB). They are only used by the quiz scoreboard and the Results "congratulations"
  text, so on Quiz Selection and most other pages they are 100 KB of unused High-priority traffic. The `@font-face` rules are in `styles.scss`, the URLs in `_variables.scss`.
- Measured (Lighthouse with those two requests blocked, 3 runs each): total bytes -100 KB, LCP about -170 to -220 ms, but FCP and Speed Index were not better and the
  score did not improve (66 -> 64 mobile, 96 -> 95 desktop): a certain byte saving with inconclusive timing.
- They are never cached by the service worker (it only matches same-origin files), so they fail offline.
- Options when it is picked up: stop preloading on pages that do not use the fonts; or self-host (same-origin, cached, offline) after the licence check below.
- **Licence check required first:** `Lucida Unicode Calligraphy` is a commercial (Microsoft/Bitstream) font, and `DjbUpOnTheScoreboard` is a display font whose terms are not recorded.
  Establish that the project may redistribute both before copying them into `src/assets/fonts`.

### Remote Results feedback photos (not self-hosted: licensing unverified)
- `congratulations.jpg` (640x540, 51.7 KB), `not-bad.jpg` (300x425, 8.2 KB) and `try-again.jpeg` (300x300, 20.8 KB) are loaded from the owner's other repository
  (`angular-9-quiz-app`). Their origin and licence are not documented, and ownership must not be assumed, so they were NOT copied into this repository or re-encoded.
- What was done instead (geometry only): undistorted square crops (`object-fit: cover`, `aspect-ratio: 1 / 1`, `width`/`height` 180) so the circle stays round on a phone and
  reserves its space; a right-anchored crop for the wide "CONGRATULATIONS".
- Still true: they are remote, lazy, uncached by the service worker and unavailable offline; the circular mask trims the corners a little.
- When the rights to each photo are confirmed (or replacements with a known licence are chosen): self-host as ~360x360 WebP, add them to the same thumbnail script, and keep the CSS above.
- Also remote and unaffected: the `.facebook` share rule (`facebook.gif`; no template renders it).
