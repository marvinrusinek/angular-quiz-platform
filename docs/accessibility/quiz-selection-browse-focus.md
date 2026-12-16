# Quiz Selection: "Topic Quizzes" / Browse moves focus to the first Topic Quiz (TODO #74)

## The problem

With Windows Narrator in Scan Mode, pressing Space on the "Topic Quizzes - Practice by Angular topic" mode card scrolled the page to the quiz grid but left Narrator's cursor (and DOM focus) on the card: the user was not taken to a Topic Quiz.

## Root cause

The card is a native `<button>` in `dashboard-feature-cards` whose click emits `browse`; the page handled it with `browseQuizzes('all')`, which only called `scrollIntoView` on the Browse section. Nothing moved focus. Space, Enter and mouse all fire the same `click`, so all of them scrolled without moving focus. The same method also serves the navigation menu's "All Topic Quizzes" item and the recommendation card's "Browse" button, so they had the same gap. (Interview Mode and Weak Areas Practice navigate to another route, where the route focus management takes over.)
The sticky header (TODO #65) and the hero parallax (TODO #66) are not involved: the scroll already honours the header's `scroll-padding-top`, and the parallax only moves decorative layers.

## The fix (`quiz-selection.component.ts`, `browseQuizzes()`; plus `tabindex="-1"` on the section heading)

- Focus goes to the **first rendered Topic Quiz**: `.qd-browse .quiz-tile:not(.interview-tile) .quiz-tile__activate` (the grid's first tile is the Interview Mode card, which is not a Topic Quiz). It is the first RENDERED tile, so it follows the search / difficulty / sort controls. `focus({ preventScroll: true })`: the scroll is the only scroll.
- If no quiz matches, the **section heading** (`#qd-browse-title`, `tabindex="-1"`: programmatically focusable only, never a Tab stop) takes focus.
- Scroll: smooth, or immediate under `prefers-reduced-motion: reduce`. It scrolls to the section; if the first quiz would then sit below the fold (phones, where the section's heading and toolbar take much of the screen) it scrolls to that quiz instead, so the focused tile is always on screen, below the sticky header.
- Nothing visual changes: the tile is the existing full-card rounded button with its existing 3 px `:focus-visible` outline. The outline is NOT forced; if keyboard-less activation (Narrator's Space) turns out not to show it, forcing it is a follow-up.

## Tests

`e2e/quiz-selection-browse-focus.spec.ts` (17, real browser): Space, Enter and click on the mode card at desktop, tablet and phone widths, and the menu's Browse, each end with focus on the first Topic Quiz's button, scrolled, fully visible below the sticky header, and never on the Interview Mode tile; the focused quiz follows the search filter; no match focuses the heading (and it is not a Tab stop); reduced motion scrolls immediately and still moves focus; the existing rounded 3 px outline is unchanged; the Interview Mode card still opens the interview builder. The 16 sticky-header tests are re-run alongside.

## Manual verification

The owner reported that manual Windows Narrator testing of #74 passed (Space on the mode card now takes the Narrator cursor to the first Topic Quiz). Individual checks beyond that were not itemised.
