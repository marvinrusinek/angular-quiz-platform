# Quiz Selection sticky header (TODO #65)

The Quiz Selection header (`.qd-header`) stays at the top of the viewport while the page scrolls. CSS only: no scroll listener, no GSAP, no markup change.

## Implementation (`quiz-selection.component.scss`)

- `.qd-header { position: sticky; top: 0; z-index: 30 }`. The z-index, the opaque background (white, or the dark surface), the gradient bottom edge and the shadow are unchanged. The header stays in the normal flow, so nothing shifts
  (it keeps its height and the hero still starts below it).
- Why it works with no other change: `html` is the only scroller (`overflow-x: hidden`, `overflow-y: auto`), `body` uses `overflow: clip` (no scroll container), `main` is a plain flex row, and nothing between the header
  and the viewport clips or transforms. (`.qd-hero` has `overflow: hidden`, but it is a sibling, not an ancestor.)
- **Focus not obscured (WCAG 2.4.11) and Browse:** `:root:has(.quiz-dashboard)` gets `scroll-padding-top`, next to the existing `scroll-padding-bottom: 88px` for the chevron. The values are the header's measured
  heights WITH the 8 s "Thanks for supporting" status line shown (+22 px; +40 px where it wraps at 320 px):

  | Viewport | Header | With the thanks line | scroll-padding-top |
  | --- | --- | --- | --- |
  | above 760 px | 75 px | 97 px | 100 px |
  | 601-760 px | 94 px | 116 px | 120 px |
  | up to 600 px | 78-95 px | 100-117 px | 120 px |
  | 320 px | 95 px | 135 px | 140 px |

  Without it, moving focus upward with Shift+Tab left controls under the header (measured, and pinned by the browser tests). \`browseQuizzes()\`'s \`scrollIntoView({ block: 'start' })\` also honours it.
- **Short viewports:** at \`max-height: 520px\` (landscape phones) the header is \`position: relative\` again (a 75-117 px sticky header would take a quarter or more of the height and cover focused controls) and the extra
  top padding is reset to 0.
- **Hamburger menu:** the panel is \`position: absolute\` inside the header (z-index 50 within the header's stacking context, \`max-height: calc(100vh - 110px)\`), so it moves with the stuck header: measured, it opens at the same offset
  from the header whether or not the page is scrolled, and stays inside the viewport.

## Narrator

The DOM, reading order, exposed-text groups (logo, slogan, theme toggle, Star, Menu) and focus behaviour are unchanged; sticky is not a transform, so it does not recreate the stale-offset problem seen with transform
animations. Manual Narrator verification while the header is stuck (logo, slogan and hamburger rectangles, announcements, focus order): **PASSED, owner, desktop, 2026-12-24** (TODO #65). Mobile verification is separate and still pending.

## Compatibility with TODO #66 (hero parallax)

The header is a sibling above the hero, composited by the browser, and sits at z-index 30, above anything a parallax effect puts inside the hero (those layers live in the hero's own stacking context). A scroll-driven hero effect
should offset its start by the header's measured height (\`getBoundingClientRect().height\`: 75-135 px depending on breakpoint and the thanks line), or use the same \`scroll-padding-top\` values.

## Tests

\`e2e/quiz-selection-sticky-header.spec.ts\` (real browser geometry and keyboard, no CSS string assertions): the header stays at top 0 and keeps its height while scrolling (desktop 1350, tablet 820, phone 375, opaque);
60 Tab then 60 Shift+Tab never leave a focused control under it; Browse lands below it; the menu panel keeps its offset and stays in the viewport; the taller header with the thanks line; no sticky at 520 px high or less;
the bottom padding is kept with the responsive top padding; light and dark. A negative control (the same tests with \`scroll-padding-top\` forced to 0) fails the keyboard tests, so they do catch an obscured focus.
