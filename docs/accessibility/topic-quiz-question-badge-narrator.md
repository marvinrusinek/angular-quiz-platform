# Topic Quiz question badge ("Question N of 10") with Windows Narrator (TODO #15)

**Status: COMPLETED with NO code change (2026-12-12). Monitoring note open for one unreproduced intermittent rectangle.**
Component: `src/app/features/topic-quiz/session/components/scoreboard/` (`scoreboard.component.html|scss|ts`).

## Owner's manual findings (Scan Mode)

- The whole badge is announced together ("Question 3 of 10").
- Up Arrow and Down Arrow normally highlight a rectangle around the entire badge.
- On ONE occasion, Up Arrow highlighted only the question number instead of the whole badge.

## Investigation (read-only)

- **Markup:** one `<span class="scoreboard__badge" role="status">` containing two sibling spans, `.badge-full` ("Question 3 of 10")
  and `.badge-short` ("Q 3 of 10"). Each is ONE interpolated text node (`badgeFullText()` / `badgeShortText()`); the inactive one is
  `display: none` (<=600px swaps them), so it is not exposed. No overlay, no animation, no transform on the badge or its grid.
- **UIA (headed Chrome, `--force-renderer-accessibility`, three consecutive questions):** the badge is exactly one Scan Mode Line,
  "Question N of 10", enclosing element a `text`, one bounding rectangle (573x77 device px), identical every question. Reading order:
  Score button, the badge, Timer button, the question text. Up Arrow from the question text therefore goes question -> Timer -> badge.
- **After Next:** the same elements and the same text nodes are reused; only the text value changes in place.
- **Wrapping ruled out:** the badge stays on a single line box at every viewport width 320..1280px and at 200..500% zoom (desktop
  `white-space: normal` but the grid's centre column is `auto`; mobile is `nowrap`). So "Question 3" cannot be split from "of 10" by a wrap.
- **Interview Mode comparison:** the interview badge uses the exposed-text pattern (`interview-progress`: aria-hidden visible copy + one
  transparent text node) because its visible text was several pieces ("Question", the number, "of", the total). The Topic Quiz badge is
  already one text node, so it already has the same structure without an overlay.
- **Not a structural defect:** separate text nodes, text ranges and layout properties were checked and none explains a number-only rectangle.

## Hypothesis (NOT proven)

A transient Narrator/Chrome UIA effect. The badge is `role="status"` (a live region) whose text is rewritten in place on every question
change, and the neighbouring Timer button's text changes every second. A rectangle computed while such an update was in flight could be
stale or partial. Same family as the deferred "Narrator rectangle drifts on scroll" finding. A rewrite to the exposed-text pattern would
add overlay machinery to something already a single text node, so it was NOT done.

## If it recurs: capture this

1. Did it happen right after pressing Next or Previous (the text had just changed), or on an idle page?
2. Which key and from where: Up Arrow arriving from the Timer button, Down Arrow from the Score button, or from the question text?
3. Desktop or mobile width (full "Question N of 10" or the short "Q N of 10" form), and the browser zoom level.
4. Which part was highlighted (only "Question N", only the number, only "of 10"), and whether pressing the same key again fixed it.
5. Whether the Timer was running (a timed quiz) or not.
6. With a reproducible case, run the UIA line probe at that moment (Line, rectangles and enclosing element for the badge and its
   neighbours), as in `Desktop\a11y-focus-recorder` / the headed probe used here, and compare the rectangle with the Line text.

Only if a structural cause is then found should a change be made. Interview Mode is not to be touched for this.
