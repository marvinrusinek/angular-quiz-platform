# Topic Quiz Results: Quiz Review accordion with Windows Narrator (TODO #14)

**Status: COMPLETED, verified by the owner with Narrator.** Component:
`src/app/features/topic-quiz/results/pages/results/accordion/` (CDK accordion, native button headers; it has not been a Material
expansion panel since `deddfeeb`).

## The bug

In Scan Mode, after expanding a question, Down Arrow read the question text again instead of going on to the answers.

**Cause (from the real UIA tree).** Each header button held its text as several separate UIA text elements: the "Question #1:" leader,
the question text, and, because the question wraps, one more text line. After announcing the button itself ("Question #1: ..., button,
expanded"), Narrator stepped into the button's own text pieces, so the question was read again, in fragments, before the answers.
A button whose content is one text node (the Star and Menu buttons) does not do this.

## The fix (header)

- The header's text is ONE exposed text item, the app's established pattern (`IntroExposedTextDirective`, `cover` mode): the styled
  visible title (leader, question, "(N correct answers)", timed-out badge) is `aria-hidden` (`data-intro-visible`), and one transparent
  text node laid over it carries the whole sentence, which is also the button's name.
- The sentence is built once by `AccordionComponent.questionHeaderName()`: `Question #N: <text>`, then `(N correct answers)` when there is
  more than one, then `Timed out` when the question ran out of time. The question text is exposed exactly once and is not hidden.
- `.qr-content` is `position: relative` to anchor the overlay. That made `.qr-content` the containing block of the plus/minus icon
  (`position: absolute; left: 0; margin-left: 25px`), which had been placed against the header's edge, so the icon moved by the header's
  side padding. The padding is now `--qr-pad-x` (24px; 2px in the mobile rule, with `!important` like the mobile padding) and the icon uses
  `left: calc(-1 * var(--qr-pad-x))`, which puts it exactly where it was (desktop 25..45px, phone 4..24px).
- `$localize` gotcha: a colon straight after a bare placeholder reads as a metadata block ("Unterminated $localize metadata block"), so
  the placeholders are named (`${n}:number::`).
- The gray header tint is the original Material-style state layer (hover 0.08, focus-visible 0.10) and is unchanged (measured identical to
  the committed version in light and dark, in all four states).

## Secondary fixes

- `aria-controls` is set only while a header is expanded (its target, `#qr-body-N`, only exists then); it used to point at a missing id.
- The decorative `timer_off` icons (the badge and the "Ran out of time" summary) are `aria-hidden`; "Timed out" stays in the spoken text.
- Filter result announcement: one persistent visually hidden `role="status"` (`aria-live="polite"`, atomic). It is empty until the filter
  CHANGES, then says "Showing 5 incorrect questions", "Showing all 10 questions" or "No unanswered questions to review"; selecting the
  same filter again changes nothing, so nothing is repeated. Focus never moves.
- Headings: the outer `h2 "Quiz Review"` (results page) is the section heading. The accordion's inner `h3 "Quiz Review (10 questions)"`
  repeated it and added a pointless level, so it is removed, together with its count: the "All (N)" filter button (one text node, label
  and count read together) already carries the total. The unused `headerLabel` input, the parent binding and `updateHeaderLabel()` /
  `headerLabel` in `results.component.ts` were removed (no other consumers). The old line also said ", SHUFFLED" when shuffle was on;
  that wording no longer appears in this section.
- The leftover spacing: the "Ran out of time" line, now the first item, has `margin: 0 0 15px` (was -6px top, which pulled it under the
  heading).

## Deliberately unchanged

The answer rows (accepted earlier): each row's trailing ", Correct" is its own UIA line inside the same text element. Keyboard
navigation (Arrow, Home, End, Enter, Space), focus handling, animations, light/dark themes and the mobile layout.

## Verification

Jest pins the structure (one reachable text item per header, the complete name, `aria-controls`, the icons, the status region, the
absence of an inner heading, the one-text-node filter buttons). The real UIA tree was probed in Chrome (one text child, no extra stop
after the header), and the owner confirmed Narrator announcements, rectangles, plus/minus positioning and filters by hand.
