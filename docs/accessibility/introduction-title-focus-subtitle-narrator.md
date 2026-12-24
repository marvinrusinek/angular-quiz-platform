# Introduction title focus and the subtitle (Narrator Scan Mode), TODO #27/#28 follow-up

## Symptom
On the Introduction page the subtitle ("How well versed are you in X? / Take the quiz and find out!") wraps onto two lines. When Narrator's
cursor started on the quiz title, Down Arrow into the subtitle read it word by word with small individual rectangles. When the cursor started on
the Angular Quiz Platform logo, the whole subtitle was announced with one full rectangle.

## Not a regression
The subtitle markup and the `IntroExposedTextDirective` were untouched by #27/#28. Text-range geometry measured on the live site (before) and on
localhost (after) was identical, at 1350 px and 390 px: one text node, full-width line rectangles, no nested spans, no animation on the subtitle.

## What was tried (real Narrator, owner-tested)
| Experiment | Result |
| --- | --- |
| subtitle exposed text `clone` -> `justify` (the metadata group's mode) | still word by word after the title |
| remove `tabindex="0"` from the subtitle group | still word by word |
| focus the title only after the entry animation finished (`@slideLeftToRight.done` + safety timer) | still word by word |
| **do not focus the title programmatically at all** | **PASS: reading starts at the logo, the subtitle is one announcement with one full rectangle** |

## Cause and fix
The trigger was the programmatic `focus()` on the `h1[tabindex=-1]` that ran when the quiz data arrived. With focus parked on the heading, Narrator
steps to the next text by text-selection, which it draws word by word on the subtitle's exposed text. With no programmatic focus the next stop is
reached by element and gets the full rectangle.

The permanent fix removes that call (and its `#introTitle` view child, one-shot guard and unused imports). The native `<h1 matCardTitle tabindex="-1">`
is unchanged; the subtitle markup, animations and visual layout are unchanged. The entry scroll-to-top is unchanged.

## Trade-off
The title is no longer announced by a focus move on entry; Narrator starts at the top of the page (the logo) and reaches the title with Down Arrow.
This is the same pattern as the Interview Detail header (`h1` never focused; every neighbour a group with one exposed text node).

## Do not retry
Mode changes, removing the subtitle tabindex and delaying the focus until the animation settled were all measured not to help.

## 2026-12-24 owner verification
The Introduction page was re-verified with Narrator after the metadata wording change (the count is now lowercase, e.g. "10 questions", and the duration reads "Max: N minutes" visibly and "maximum N minutes" spoken, rounded up to whole minutes): the metadata group announcement, its rectangle, the other groups' announcements and rectangles, and Start Quiz activation all PASSED. No code change was needed.
