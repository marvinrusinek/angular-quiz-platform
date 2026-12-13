# TODO #64 — Image loading and performance: Phase 1 baseline (2026-12-12)

Baseline = the deployed production app at main `cb1bb86b` / gh-pages `b6238929`
(`https://marvinrusinek.github.io/angular-quiz-platform/`). Nothing was changed to take these measurements.

## Method (reproducible)
- **Lighthouse 12.6.1** via `npx -y lighthouse@12.6.1` (not a project dependency), performance category only, simulated throttling (Lighthouse's
  defaults: mobile = Moto G Power / slow 4G, desktop preset), **3 runs per form factor, median reported**, headless Chrome, against the live site
  ROOT (HTTP 200; the app routes itself to `/quiz`). GitHub Pages serves every deep link with HTTP 404 (the SPA fallback), which Lighthouse
  refuses, so deep links were measured with Playwright instead. Script: `image-baseline-2026-12-12/run-lh.sh`, summary `lh-sum.cjs`.
- **Playwright + browser performance APIs** (`img-measure.cjs`, `results-measure.cjs`): cold context, service worker blocked, LCP / layout-shift
  observers, resource timing, each `<img>`'s natural vs rendered size, loading and fetchpriority. Mobile = 412x823 @1.75, desktop = 1350x940.
- Not measured / limits: warm-service-worker and offline passes (service-worker behaviour was read from `ngsw-config.json` only); a localhost
  copy cannot be used because the backend's CORS allow-list rejects other origins; Lighthouse run-to-run spread is large on mobile (56/66/66).

## Results: `/quiz` (Quiz Selection), production
| | Mobile (median of 3) | Desktop (median of 3) |
|---|---|---|
| Performance score | 66 (56/66/66) | 96 (96/97/94) |
| FCP | 2389 ms | 524 ms |
| **LCP** | **4669 ms** | **1212 ms** |
| TBT | 448 ms | 31 ms |
| **CLS** | **0.000** | **0.000** |
| Total transferred | 580 KB | 734 KB |
| Image requests / KB | 11 / 122 KB (21%) | 24 / 276 KB (38%) |

- **The LCP element is the hero `<h1 id="qd-hero-title">` text, not an image** (mobile and desktop). LCP phases: image Load Delay 0 ms, Load Time 0 ms;
  the time is TTFB + Render Delay (mobile 1853 + 2741 ms, desktop 173 + 1039 ms). `prioritize-lcp-image`, `lcp-lazy-loaded`,
  `unsized-images` (score 1), `modern-image-formats` (1), `uses-optimized-images` (1), `offscreen-images` (1): no findings.
- **`uses-responsive-images`: 79 KiB (mobile), 244 KiB (desktop).** Tiles show at 150x105 CSS px (desktop) / 300x210 (mobile) but load the 880 px
  originals (material.webp 64 KB, angular-cli 38, typescript 37, templates 34, create-first-app 21...). 6 tiles are eager, the rest lazy (on desktop
  all 22 image requests happen within ~0.5 s). The header logo is 495x144 (27 KB) shown at 117x34 .. 172x50 (about 3 to 4x oversized).
- Tile `<img>` elements carry no width/height attributes but sit in a CSS-sized box: CLS is 0 and Lighthouse's `unsized-images` passes.
- Logo: no `priority`; the browser already requests it at High priority (above the fold, eager), and it is not the LCP element.
- **Two remote TTF fonts are preloaded on EVERY page** (`index.html`, raw.githubusercontent.com): DjbUpOnTheScoreboard 46 KB + LucidaUnicodeCalligraphy
  54 KB = 100 KB at High priority, on pages that do not use them (they are for the quiz scoreboard and the Results "congratulations" text).
  Experiment (Lighthouse with those two URLs blocked, 3 runs each): total bytes -100 KB; LCP mobile 4669 -> 4446 ms, desktop 1212 -> 1038 ms;
  but FCP/Speed Index moved the other way and the scores did not improve (66 -> 64, 96 -> 95): a certain byte saving, inconclusive timing.

## Results: Quiz Intro `/quiz/intro/<id>` (deep link, Playwright)
- LCP element = the topic image (`<img>` eager, `fetchpriority=high`, already prioritised), 372 to 1696 ms depending on image and form factor; CLS 0.
  material.webp is the heaviest (64 KB, shown 360x318 mobile / 400x270 desktop, natural 880x778). The logo here is lazy, 165x48 from the 495x144 file.
  (The intro images stay at full resolution, as required.)

## Results: Results page (Playwright, a TypeScript quiz completed)
- LCP element is again the page `<h1>`; CLS 0 for the image that was shown (try-again, 300x300).
- Feedback photos are **remote JPGs** on raw.githubusercontent.com (owner's other repo `angular-9-quiz-app`): congratulations.jpg 640x540 (51.7 KB),
  not-bad.jpg 300x425 (8.2 KB, portrait), try-again.jpeg 300x300 (20.8 KB). `loading="lazy"`, no width/height, no `object-fit`
  (`fill`), displayed in a 180x180 circle with `border-radius: 50%`.
  - Desktop: every photo is forced to 180x180, so the two non-square photos are squashed (not-bad 300x425 is heavily distorted).
  - **Mobile (<= 600 px): the global `img { height: auto !important }` turns the circle into an ellipse**: congratulations 180x153, not-bad 180x252.
    With no reserved size, those two also shift layout when they load (a CLS risk; not measured because the quiz was completed with a low score).

## External assets / PWA (read from the config)
- `ngsw-config.json` assetGroups only match same-origin files: the remote photos, the remote fonts (`@font-face` in `styles.scss`, `_variables.scss`)
  and the share-button backgrounds (`_variables.scss:39-41`: facebook.gif, twitter.svg, email.svg from raw.githubusercontent) are never cached and
  do not work offline. Local `assets/images/twitter.svg` and `email.svg` already exist; there is no local facebook.gif.
- Fonts: the two remote fonts are the owner's repo copies. DjbUpOnTheScoreboard is a hobby display font; **Lucida Unicode Calligraphy is a
  commercial (Microsoft/Bitstream) font**: confirm a licence before self-hosting it (hosting it publicly from another repo is already happening).

## Measured savings estimate for thumbnails (WebP re-encode in Chromium, quality 0.8; `thumb-est.cjs`)
| Tile images (9 WebP) | Total | vs original 233,724 B |
|---|---|---|
| 300 px wide | 47,650 B | -80% |
| 450 px wide | 82,842 B | -65% |
| 600 px wide | 124,002 B | -47% |
Logo 495 px (27,086 B) -> 330 px 14,232 B, 240 px 9,304 B. Real encodes are expected to be the same or smaller.
Per page load: desktop (DPR 1, 300 px candidates) about -186 KB of 734 KB; mobile (600 px candidates) about -36 KB of 580 KB.

## Recommended order (measured justification)
1. **Quiz tile thumbnails** (largest, `uses-responsive-images` 244 KiB desktop / 79 KiB mobile): 300/450/600 px WebP + `ngSrcset`/`sizes`
   through a loader (tile URLs come from the API: derive the thumbnail name by convention, SVG tiles pass through untouched).
2. **Header logo**: a ~330 px WebP + srcset (about -13 KB on every page). NgOptimizedImage `priority` is NOT justified: the logo is not the LCP element.
   Only the stale "priority" comments need fixing (see the audit).
3. **Results feedback photos**: self-host 360x360 WebP, add width/height, fix the mobile ellipse/CLS. Needs the owner's decision on square crop vs
   keeping today's stretched look, and confirmation that the owner holds the rights to the photos.
4. **Share-button icons** to local SVGs (offline), small.
5. **Fonts**: stop preloading on pages that do not use them or self-host; -100 KB but timing inconclusive, and Lucida needs a licence check first.
- Not image related but dominant: the mobile LCP is the hero `<h1>` (render delay 2.7 s); that is the hero entrance/animation design, out of scope.
