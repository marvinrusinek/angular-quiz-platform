# Quiz tile entrance animation (TODO #20)

The Quiz Selection tiles fade and rise in as they scroll into view. One directive does it: `src/app/features/quiz-selection/directives/tile-entrance.directive.ts`, on the tile grid
(`[aqpTileEntrance]="displayedQuizzes().length > 0"`). GSAP is the only animation library; it is the lazily loaded chunk already used by the image preview dialog.

## History (what was tried and why it changed)

1. **Page-load stagger** (opacity 0 to 1, 12 px up, 400 ms, 60 ms apart, first 10 tiles, grid held at opacity 0 until GSAP was ready). It ran, but nobody saw it:
   the grid sits below the header and hero, so only about 4 of the 21 tiles are on screen at load, they faded for about 0.4 s, and the hero was still animating.
   Measured, not guessed: Windows animations were ON (so `prefers-reduced-motion` was not the cause), the 600 ms GSAP fallback was not triggered, and no existing CSS
   animation touches the tiles.
2. **600 ms / 100 ms** made the load animation about 1 s long, still on tiles most people were not looking at.
3. **Viewport-triggered (final):** each tile animates when it scrolls into view.

## Final behaviour

- `IntersectionObserver` with `threshold: 0.15`: no scroll listener, no layout read. It watches the tiles that exist when the grid is first ready: the interview tile and
  every topic tile (no cap), once per page visit.
- Animation: opacity 0 to 1, 12 px up to 0, **600 ms, `power2.out`**, and a **100 ms stagger** between tiles that enter in the same observer callback (displayed order).
  The stagger is each tile's own `delay` (one tween per tile): stopping one tile of a multi-target GSAP stagger with `tween.kill(tile)` did not stop it, so a tile
  that received focus was overwritten by its group.
- **Tiles in the viewport at the first observation are left exactly as they are** (no flash, no LCP candidate delayed). Only tiles below the fold get the class
  `tile-entrance-hidden` (opacity 0 in `quiz-selection.component.scss`), never the grid. A consequence: on a tall window where every tile is visible at load, nothing animates.
- **No replay.** A revealed tile is unobserved, so scrolling back never replays it. Tiles created later (search / filter results, a re-sort that creates elements)
  are never observed or hidden, so they appear at once. Theme changes and the image preview dialog do nothing. A newly created page gets a fresh entrance.
- **Nothing is hidden unless it can be shown again.** GSAP is awaited before any tile is hidden; if GSAP fails to load, or `IntersectionObserver` is missing, or
  `prefers-reduced-motion: reduce` is set, every tile just stays visible. (There is no separate "application animation preference": the app's own preference is the
  media query.)
- While a tile animates, its CSS `transition` is set to `none` (the tile's transform transition would smooth every GSAP frame) and restored at the end. The inline
  opacity and transform are cleared when each tile finishes, so no transform is left on a tile.
- Cleanup: the observer is disconnected and every tween killed on destroy; the tiles' styles and class are cleared.

## Accessibility

Nothing is added to the accessibility tree: no `aria-hidden`, `inert`, `tabindex`, role, extra node, focus move or focus delay. Opacity and a transform are not part of
the tree, so each tile keeps its accessible names, its two controls (the full-card button and the image preview button) and its Narrator and focus rectangles (they are
measured on the settled tile). A tile that receives keyboard focus while hidden or animating is revealed and settled immediately. Verified in a headless browser only:
the Narrator check of the final behaviour is the owner's manual one (approved).

## Tests

`tile-entrance.directive.spec.ts` (a fake `IntersectionObserver`: eligibility and the 15 % threshold, the animation config and the per-tile stagger, once-only,
search / filter / theme, reduced motion, no `IntersectionObserver`, focus while waiting and mid-entrance, completion and destroy cleanup, a fresh grid) and
`tile-entrance.directive.failure.spec.ts` (GSAP fails to load: nothing is hidden, tiles stay functional).
