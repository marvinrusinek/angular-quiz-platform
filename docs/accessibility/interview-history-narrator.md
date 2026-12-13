# Interview History (list and detail) with Windows Narrator (TODO #16)

**Status: COMPLETED, manually verified by the owner with Narrator (2026-12-12). NO code change.**
Pages: `src/app/features/interview/pages/interview-history/` (list, `/interview/history`) and
`src/app/features/interview/pages/interview-history-detail/` (`/interview/history/:id`).

## Verified structure (all announcements and rectangles accepted)

List page
- `h1` "Interview History" has `tabindex="-1"` and is focused once on entry; announced once.
- The theme toggle follows the heading (it is the hamburger-style text button from TODO #6, "Dark Mode" / "Light Mode").
- Summary statistics: each is a `role="group"` with the visible label and value hidden from AT (`data-intro-visible`, `aria-hidden`) and ONE
  exposed text phrase (`IntroExposedTextDirective`), so one stop and one rectangle. `dl` has `role="none"` and no name.
- Filters: `ngToolbar` group "Filter interviews by completion", toggle buttons with `aria-pressed` (no radio semantics, no "1 of 3").
- Cards: list and items are `role="none"` (no "1 of 20"); the card heading is "Interview number N, Submitted|Time Expired" (the visible "#"
  is hidden, so no "hashtag"); kind and date are one stop (plain text, not `<time>`); Score / Duration / Difficulty / Topics are each one stop.
- Review Answers (link) and View Summary (button) per card; footer links; the scroll chevron appears only when the page scrolls.

Detail page
- Narrator-verified "variant 82" header (released 2026-11-26, main `47cdf411`): theme toggle first in the DOM and shown right with CSS
  `order`; eyebrow, `h1` and date are sibling groups with exposed text; a plain `div`, not `<header>`; the `h1` has no `tabindex` and is
  never focused. Rule: group every neighbour of the `h1`.
- Score hero and the six statistics: one stop each. Performance Context, the embedded Review Answers (or the "unavailable" note and the
  "Loading your answers" status) and "Back to Interview History" were checked, and the unknown-id "Interview not found" state.

## Inspection notes raised before verification, all accepted as-is by the owner

These were observations, not defects, and nothing was changed: the Detail page's `<section aria-labelledby>` regions ("Performance
Context", "Review Answers"); the card Review Answers link's `aria-label` "Review answers for Interview #25" (with "#"); the repeated
"View Summary, button" without card context; no result-count announcement when the History filter changes (only the empty "No interviews
match this filter" status); the list `h1` being programmatically focused on entry. If any of these is ever revisited, test one change at
a time with Narrator (see the Quiz Review filter status in `quiz-review-accordion-narrator.md` for the pattern used there).

## Evidence

103 Jest tests across 7 spec files (the `interview-history-*a11y.spec.ts` files pin the structure) passed at the time of the inspection.
The last markup change on these pages was before the verification; the only later change that reaches them is the shared theme toggle
(TODO #6, `322325bb`), which this verification also covered.
