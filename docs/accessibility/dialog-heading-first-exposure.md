# Dialog heading-first exposure (Windows Narrator)

**Status: resolved and verified manually** with Windows Narrator in Chrome on the Interview Mode "Submit Assessment?" dialog
(2026-12-06, a Junior interview). Implemented in
`src/app/features/interview/components/interview-submit-dialog/interview-submit-confirmation.component.ts`.

## The problem

When the dialog opened, the heading was focused and announced, but Narrator's reading position then moved on to the first
statistic row ("Answered"). The goal was:

- "Submit Assessment?" announced once, with the heading level announced once;
- the first blue rectangle fully around the heading;
- Narrator stays on the heading instead of jumping to the Answered row;
- Down Arrow then steps through each following element individually.

## What did not work

About 25 variants, all of them changing the heading, its role, its accessible name or how it gets focus: a native `<dialog>` with
`showModal()` (including the browser's own `autofocus`), an `inert` closed state, a two-phase "expose, then focus", a hybrid span
heading, a single `role="heading"` element, `tabindex="0"`, `aria-label`, `aria-labelledby`, `aria-activedescendant` (not a
supported pattern for `role="dialog"`) and an opener that is destroyed on open. The recorded snapshots are in
`C:\wtlocal\diagnostics-baselines` (local only).

One clue: a plain-text heading in a native dialog did hold focus, while the exposed-text heading did not, so the problem was
not the heading element but what was exposed *around* it at the moment it was focused.

## What worked: heading-first exposure

While the dialog opens, **only the heading is in the accessibility tree**.

1. `open()` puts the dialog in a `settling` state: the statistics (`dl`), the marked-for-review note, the confirmation message and
   the buttons get the `inert` attribute. They are still laid out and painted exactly as before, but they are not focusable and
   not exposed to assistive technology.
2. The dialog is exposed (card un-inerted, background `aria-hidden`), and in the next render hook the heading is focused once.
3. `SUBMIT_DIALOG_SETTLE_MS` (500 ms) after that focus call the `inert` attributes are removed and the rest of the dialog joins
   the accessibility tree. Narrator is already on the heading, so Down Arrow moves through Answered, Unanswered, Time remaining,
   the message, Continue Assessment and Submit Assessment one at a time.

Nothing visible changes: same layout, same grouped statistics and full rectangles, same confirmation text and buttons.

## Lifecycle rules (all covered by tests)

- The delay is cancelled when the dialog closes (Continue, Submit, Escape), when the owner dismisses it (timer expiry) and when the
  component is destroyed. A cancelled or stale delay can never release a later opening.
- The release only happens while the dialog is still open, and `closed` still reports exactly once per opening (`dismiss()` reports
  nothing: the timer-expiry path submits by itself, once).
- Closing puts the dialog back into the settling state, so every opening starts heading-only.
- Releasing the delay changes no text node, adds no live region and moves no focus, so it causes no extra announcement.
- Focus returns to the element that opened the dialog on every close path.

## Limitations of the 500 ms delay

- It is empirical. There is no event that says Narrator has finished announcing, so a much slower screen-reader setup could in
  theory still move on. If that is ever reported, raise `SUBMIT_DIALOG_SETTLE_MS` before changing the structure.
- For the first half second the statistics cannot be read and the buttons cannot be clicked; Escape still closes the dialog.
  Pressing Down Arrow before the release finds nothing after the heading, so a second press is needed.
- It is a `setTimeout`, so in a background tab it can fire late. That only delays the release.
- Browsers without `inert` ignore it and expose everything at once, which is the old behaviour.
- Verified with Narrator in Chrome only. Other screen readers (NVDA, JAWS, VoiceOver, TalkBack) get the rest of the dialog half a
  second later and are not known to need the staging.

## Using the pattern for another dialog

If a dialog's heading is announced but the screen reader's cursor then moves on to later content: keep the heading as the only
exposed content while it is focused, mark everything after it `inert` (not `display: none`, so layout and measured text boxes are
unchanged), and release it after a short delay that is cancelled on close, dismiss and destroy. Keep the release free of DOM text
changes and focus moves. Do not add `aria-live` announcements for it.
