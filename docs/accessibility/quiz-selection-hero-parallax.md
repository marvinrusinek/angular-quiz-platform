# Quiz Selection hero parallax (TODO #66)

A scroll-driven parallax on the hero's three DECORATIVE layers, with GSAP ScrollTrigger. Nothing else moves: the heading, subtitle, statistics, controls and the sticky header (TODO #65) are never transformed.

## What moves (approved distances)

| Layer | Element | Travel (down) |
| --- | --- | --- |
| Dot grid | `.qd-hero__dots` | **100 px** |
| Soft ring | `.qd-hero__ring` | **160 px** |
| Laptop illustration | `.qd-hero__art .qd-laptop` | **60 px** |

- Scrubbed with the scroll position: `start: 0`, `end: () => 'bottom top+=' + headerHeight` (the hero's bottom reaches the bottom of the sticky header, measured when ScrollTrigger refreshes, so the thanks line's taller header is
  followed), `scrub: true`, `ease: 'none'`, `invalidateOnRefresh: true`, no pinning. The layers therefore lag the page and read as sitting behind it. One ScrollTrigger per layer, no scroll listener of ours.
- History: 20 / 36 px, then 50 / 80 px, were measured and were too hard to see. Measured at 1350 px: the hero is 384 px tall, the scroll range is 0-402 px, and the hero is 78 / 52 / 26 / 0 % visible below the header at 25 / 50 / 75 / 100 %
  of it, so a layer only lags the page by travel / 402 of the scroll speed (50 px = 12 %). The decoration itself was also faint, so the dot grid went from 22 % to **35 %** alpha and the ring border from 16 % to **28 %**
  (readability checked: the dots are masked out toward the heading, about 11 % white under the end of the subtitle, white text still about 6:1; light and dark).
- The laptop is moved INSIDE its `.qd-hero__art` wrapper: the wrapper keeps its `qd-hero-art-in` CSS entrance animation (fill `both`, which would override a GSAP transform on the same element), the laptop has no animation.
  Measured: the wrapper's transform stays the animation's identity while the laptop moves.

## Layers and coverage

- The dot grid and the ring were `::before` / `::after` pseudo-elements; GSAP cannot animate those (and animating a CSS variable would restyle the whole hero every frame). They are now two real `aria-hidden` spans in `.qd-hero__bg`,
  identical to look at scroll 0 (the transform is `translate(0, 0)`).
- No blank edges: the dot layer starts **120 px** above the hero (exactly five 24 px dot tiles, so the grid keeps its alignment) and the hero's `overflow: hidden` clips it (19 px of cover is left at full travel). The ring is centred with
  `margin-top: -220px` (half its 440 px height), NOT `transform: translateY(-50%)`, so GSAP owns the transform and the centring cannot be lost.
- Measured at 1350, 1024 and 820 px, light and dark: the laptop stays fully inside the hero (at least 45 px clear below it at full travel at 1350 px), never overlaps the copy or the statistics, and there is no horizontal overflow
  (transforms do not affect layout).

## When it runs (`hero-parallax.ts`)

- One media query: `(min-width: 761px) and (min-height: 521px) and (prefers-reduced-motion: no-preference)`. Phones, short viewports and reduced motion get the static hero.
- ScrollTrigger is its own lazy chunk (44.4 kB raw, 16.5 kB transfer), fetched ONLY when the viewport is eligible, after first render (tested in the browser: not requested on a phone or a short viewport, requested when the viewport
  becomes eligible).
- Runtime changes use the media query's `change` event: resizing to a phone, rotating, or switching reduced motion on reverts every tween and ScrollTrigger and clears the inline transforms; re-entering the eligible range starts again.
- If GSAP or ScrollTrigger cannot be loaded, nothing happens: the hero stays static and usable (tested with the chunk blocked: no page error). Destroying the component (route change) stops everything, including while a load is pending.
- API: `startHeroParallax(hero, layers: { el, travel }[], gsapPromise, loadPlugin?, topOffset?)`, called from `startHeroParallaxAfterRender()` in the component (afterNextRender) and cleaned up with its `DestroyRef`.

## Accessibility

Transforms apply only to `aria-hidden` decorative elements (the two new spans and the laptop inside the already aria-hidden `.qd-hero__art`): no text, no controls, not ancestors of the copy. Reading order, the exposed-text groups and
their Narrator rectangles, focus and keyboard behaviour, the existing entrance animations and the count-up counters are unchanged. **Manual Windows Narrator verification of the hero while scrolling is PENDING.**

## Bundle (production build; before = the #65 release ed4b6704)

| | main | Initial total | Transfer (main / initial) |
| --- | --- | --- | --- |
| before | 450.06 kB | 571.79 kB | 99.48 / 110.64 kB |
| after | 451.67 kB | 573.40 kB | 99.93 / 111.08 kB |
| change | +1.61 kB | +1.61 kB | +0.45 / +0.44 kB |

Plus ONE new lazy chunk, ScrollTrigger: 44.39 kB raw / 16.54 kB transfer, fetched only on eligible viewports (the artifact now has 155 files instead of 154). The initial cost is the module, the template and the three-layer wiring.

## Tests

- `hero-parallax.spec.ts` (12, real GSAP and ScrollTrigger): eligibility and the approved distances, lazy fetch only when eligible, the layer-based signature, start / end / no pin, the end following the header height, the unchanged initial
  appearance, the laptop wrapper never targeted, cleanup, stopped while loading, load failures, runtime viewport and preference changes, any set of layers, no matchMedia.
- `e2e/quiz-selection-hero-parallax.spec.ts` (16 in a real browser): movement while the hero is under the header (all three layers), no blank edge / overflow / layout shift, the laptop inside the hero and clear of the copy and statistics,
  the CSS entrance animation intact on the wrapper, the foreground and header untouched, counters, dark mode, route navigation, phone, short viewport, reduced motion switched on live, resizing, lazy loading, chunk-load failure.
- The 16 sticky-header browser tests were run alongside.
