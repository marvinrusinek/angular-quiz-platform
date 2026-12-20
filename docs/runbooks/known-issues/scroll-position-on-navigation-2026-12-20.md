# Pages not opening from the top on navigation: investigation 2026-12-20 (PENDING, not reproduced)

**Status: PENDING until the owner can reproduce it. No scrolling code was changed and no further testing is planned until then.**

## How scrolling works today
- The Angular router has no scroll handling (`provideRouter(routes, withPreloading(...))` only: no `scrollPositionRestoration`, no `withInMemoryScrolling`).
- Every routed page resets itself with the shared `scrollToTopOnEntry()` (`shared/utils/scroll-to-top-on-entry.ts`): it calls `window.scrollTo({ top: 0, left: 0 })` once in `afterNextRender` of the page's first render. A Back/Forward navigation (`trigger === 'popstate'`) is deliberately left alone, so the browser keeps its own position. All 18 routed pages (Introduction, the Topic Quiz pages, Weak Areas, Progress, Achievements, the Interview pages and the Certificate pages) use it or an equivalent `window.scrollTo`.
- Nothing in the app calls `history.back()` / `location.back()`; "back" buttons are router navigations.

## Measured (headless Chrome on the dev server, starting from the bottom of a long page; `scrollY` sampled every animation frame for 3 s; desktop 1196x800 and phone 390x844)
- Quiz Selection -> Introduction, Introduction -> Q1, Interview Builder -> Session, Interview History -> Detail, Detail -> History, History <-> Topic Trends: **every router-driven navigation ends at y = 0.** The only non-zero reading is one 16 ms frame in which the URL has already changed but the previous page is still painted at its old offset, before the reset runs (not perceptible).
- Browser Back from Detail to History (History scrolled to y = 3008): History ended at y = 28 on desktop and 0 on a phone: neither the old position nor a clean top, because restoration runs before the page's content has its full height. Browser Forward to Detail: y = 0. The Introduction page was not scrollable at those viewport sizes with that quiz, so its Back/reload rows tell nothing.
- Starting an Interview session took about 5.7 s in this setup (session creation); the Builder stays on screen meanwhile.

## Not reproduced; remaining suspects
1. Browser Back/Forward or reload (left to the browser by design; restoration can land mid-page when content renders late).
2. A link to the page already shown (same URL: no navigation, no reset).
3. Real devices (iOS Safari, URL-bar collapse, slower lazy-chunk timing) that headless Chrome does not show.
4. Something scrolling the page after the reset (a `focus()` without `preventScroll`, `scrollIntoView`).

## To diagnose when it happens
Ask for: the exact from-page and to-page, device and browser, and whether it was a link, a button or the browser's Back. A console snippet that logs every `scroll`, `scrollTo`, `scrollIntoView` and `focus()` call with its caller (stack) was given to the owner; its output will show whether the page is reset and what moves it afterwards. Probe scripts (outside the repo): Desktop\a11y-patches\scroll-top-probe.js, scroll-frames-probe.js, scroll-popstate-probe.js.
