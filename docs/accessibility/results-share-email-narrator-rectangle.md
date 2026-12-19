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
