# Results "Email a Friend": Narrator Scan Mode rectangle (TODO #79) — OUTSTANDING, not fixed

**Status (2026-12-18):** the native `mailto:` link (with its inline SVG icon) is kept. In Windows Narrator + Chrome, Scan Mode ON, Down Arrow, "Share on X" gets the full-control rectangle and "Email a Friend" does not. Restart Quiz / Select Quiz (buttons) work.

## What was tried and found
- DOM / Chrome AX tree: the two links are identical except the href scheme and the icon path (`link "<name>"` with one StaticText child).
- UIA (visible system Chrome, one-shot, read-only): both are `Hyperlink`, focusable, InvokePattern, one `Text` child whose rectangle spans icon + label (199x37 / 264x37 device px); no TextPattern on the element. The Restart/Select buttons are `Button`s with NO children.
- UIA document TextPattern: every control (both links, both buttons) is ONE uninterrupted phrase; the enclosing line text is just the label. No embedded-object split. Diagnostic button variants built in the live DOM (the failed "svg inside the label" pattern, the Restart pattern with the svg outside the label, the Restart pattern with a mat-icon, and an exact Restart clone) were UIA-identical (Button, name one phrase, no children).
- Native `<button>` conversion (experiment, reverted): Narrator spoke "Email a button Friend" and still drew no full rectangle. UIA shows nothing that explains the split announcement; it was NOT reproducible through UIA.

## Likely cause (inferred, not proven)
Email follows another link. Earlier recordings (Learning Resources, Achievements, Interview History/Readiness) showed Narrator Scan Mode Down Arrow gives a link that follows a link only a text selection, not focus, so no full rectangle / rounded ring; a link after a heading or a button gets focus. See `project_learning_resources_narrator`.

## Rejected (do not repeat)
SVG instead of a font icon; a native `<button>` that sets `location.href`; filler/separator elements, `tabindex`, ARIA roles, forced focus.

## Options if revisited
Accept (usable by keyboard and Narrator; only the highlight is missing), or separate the two share links with a non-link control (user previously rejected filler).

## Deferred to 2026-12-19: investigation plan (outstanding follow-up under #79)
1. Review the 2026-11-03 and 2026-11-17 Results sharing accessibility findings (see `Desktop\a11y-sharing-icons-backup-2026-11-03`, `a11y-patches`, and the memory notes for the Results sharing icons).
2. Compare the previous and current sharing implementations.
3. In an isolated diagnostic variant (live DOM only, no source change), REVERSE the two share links (Email first, Share on X second) to see whether the missing rectangle follows the control (Email) or its position (second consecutive link).
4. Do not repeat the rejected experiments listed above.

## 2026-12-19 diagnostic experiments A–D (all UNSUCCESSFUL; all reverted, nothing committed or deployed)
Manual Windows Narrator + Chrome, Scan Mode ON, Down Arrow. In every experiment Share on X passed (full rectangle, rounded focus ring, correct announcement) and Email a Friend failed the rectangle and ring.

| Exp | Change (diagnostic only) | Result for Email a Friend |
|---|---|---|
| A | Reversed the DOM and visual order (Email first, Share on X second) | Email still failed in first position; Share on X still passed in second. The problem FOLLOWS THE CONTROL, not the position: the consecutive-link hypothesis alone is insufficient. Announcement was also wrong. |
| B | Visible label "Send Email" (accessible name follows) | Still failed. Announced "link Send Email". Label wording / Word-unit expansion of "Email a …" is not the cause. |
| C | Same https x.com href as Share on X (original label, SVG, classes) | Still failed. Announced "link Email a Friend". The `mailto:` scheme is not the cause. |
| D | Exact structural clone of the Share on X anchor (classes, X SVG, wrappers, attributes); only the label and the mailto href differ. Rendered DOM verified: identical normalized outerHTML, zero computed-style differences on the anchor and all descendants, no pseudo-element differences, identical Material wrappers, 168x44 | Still failed. |

Combined with the earlier findings (yesterday's SVG-instead-of-ligature change, the native `<button>` experiment that produced "Email a button Friend", and UIA inspections showing identical Hyperlink/Text structures and full-control rectangles), order, label wording, href scheme, icon, classes, CSS and DOM/wrapper structure are each ruled out individually. In experiment D only the label text and the href differed from the working control, and B and C already tried each alone; the combination was never tried (label AND mailto together is exactly what D left).

Possibly relevant, unverified: the failure appears tied to something about the Email a Friend link that the DOM/UIA structure does not show (for example how Narrator/Chrome treat a `mailto:` link target, or its label text, in combination). The passive DOM/UIA recorders (`dom-recorder.js`, `focus.exe`) were prepared for a real Narrator session (HWND 1837396) but the owner chose manual comparisons instead and no recording was taken.

## Status
TODO #79 is PARTIALLY COMPLETE: the Results navigation modernization, X sharing and borders are done and deployed (main 73b4e237 / gh-pages 5cb236d1). The Email a Friend Narrator rectangle, rounded focus ring and announcement issue is OUTSTANDING. Further experimentation stopped for 2026-12-19. Do not retry A–D.

## 2026-12-20 standalone reproduction: the problem reproduces OUTSIDE Angular and Material — #79 DEFERRED
A plain HTML page (no Angular, no Material, no scripts, no ARIA; two pill-styled links side by side, each with an inline SVG icon and a label) was walked with Windows Narrator + Chrome, Scan Mode ON, Down Arrow. Result per section (rectangle around the whole control):

| # | Second link | Result |
|---|---|---|
| 1 | "Email a Friend", `mailto:` (neighbour link before it) | NONE |
| 2 | "Email a Friend", `https:` (neighbour link before it) | NONE |
| 3 | "Share on X" label, `mailto:` (neighbour link before it) | NONE |
| 4 | "Share on X", `https:` (neighbour link before it; the control that works in the app) | NONE |
| 5 | "Email a Friend", `mailto:`, alone after a heading (no neighbour link) | FULL |
| 6 | "Send a Message", `https:` (neighbour link before it) | NONE |

What this establishes:
- The missing rectangle is reproduced with the Angular and Material layers removed, with the label changed, and with the scheme changed. The label wording, the `mailto:` scheme, the icon, the framework and the app's CSS are not the cause (this agrees with experiments A–D of 2026-12-19).
- A link that is the SECOND consecutive link gets no full rectangle in this reproduction (sections 1–4 and 6), whatever it says or points to; the same `mailto:` link on its own after a heading gets the full rectangle (section 5). That points to a Narrator Scan Mode behaviour for consecutive links (or the layout of two adjacent inline links), which matches the earlier recordings for Learning Resources, Achievements and Interview History/Readiness.
- Section 4 failing here although the same pair works in the app means the app's page differs from the bare page in a way the reproduction did not capture; that difference was not identified (the app's links are wrapped in Material containers, and in the app "Share on X" is the second link AND works). So the reproduction proves the symptom is not specific to Email a Friend's content, but it does not by itself explain why Share on X passes in the app.

Decision (owner, 2026-12-20): the Results page design and behaviour are preserved unchanged; further investigation of #79 is DEFERRED, and TODO #79 stays OPEN on the TODO list (partially complete). The Email a Friend link remains usable by keyboard and Narrator; only the full-control highlight is missing. Reproduction file (kept outside the repository): Desktop\a11y-patches\email-narrator-repro\repro.html. Do not retry the rejected experiments (A–D, SVG, native button, filler, tabindex, ARIA roles, forced focus). If #79 is reopened, start from this table, not from more in-app markup changes.
