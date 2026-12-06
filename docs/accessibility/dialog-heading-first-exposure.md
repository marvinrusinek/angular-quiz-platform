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

## Material dialogs: what was tried for the shortcut-row rectangles

The Interview Mode Keyboard Shortcuts dialog is a Material dialog. Its heading focus and heading-first exposure work (verified
with Narrator). The eight shortcut rows, each an exposed-text group (one phrase, e.g. "Left arrow key, Previous Question"), did
not get complete Narrator rectangles. What has been tried, in order:

1. **`justify` layout, row box (`exposedTextBox="group"`)**: the first version. The rectangles did not cover the whole row.
2. **Removing Material's scale-in animation: did NOT help.** Material starts the dialog surface at `transform: scale(0.8)` and
   removes it one animation frame after attach. The exposed text is measured with `getBoundingClientRect()` (which includes
   transforms) when it first renders and only re-measured on a resize, so measuring at 80% looked like a plausible cause of
   rectangles about 20% short. A modifier panel class that set `.mat-mdc-dialog-surface { transform: none; }` for this dialog
   made no visible difference in the Narrator test, so it was reverted. The scale-in is still a real hazard in principle
   (anything measured during it is measured at 80%), but it is **not** what made these rectangles short.
3. **`cover` layout, row box, the description as the font reference (current experiment).** `justify` squeezes one line to the
   row height with very tight letter-spacing for the long phrases; `cover` lays the phrase out the way it wraps on screen and
   spreads the lines over the whole row box (keycaps included). Result: see the status line at the end of this section.

Status of the shortcut rows: **open**. If `cover` also fails, the remaining ideas are shortening the spoken phrases, exposing
the key and the description as separate stops inside one group, or building this dialog as a plain-div dialog like the Submit
Assessment one (laid out and fitted while closed) instead of a Material dialog.

### Round 3 result and the multiline fix (Interview Mode Keyboard Shortcuts rows)

With the `cover` layout the heading and the single-line shortcut rows had complete rectangles; the two-line rows did not. Comparison
with the multiline exposed-text groups that work (the Interview Review option rows) showed two differences, now applied:

- **Font / width reference.** `cover` wraps the spoken phrase at the width of the element marked `data-intro-font-ref`, then
  spreads those lines over the whole box. The rows marked the description (`dd`), which is narrower than the row because the
  keycaps sit beside it, so the phrase wrapped at the wrong width and was stretched into a wider box. The reference is now the
  whole visible row wrapper (`.ksd-row-visible`, set to the description's 15px so the font is unchanged).
- **Justification.** The working groups set `text-justify: inter-character` so every line, short and last lines included, fills the
  full width; the default word-only justification left short lines short.

Status: awaiting the Narrator retest of the two-line rows.

### Round 4: the group box must HUG the visible content

Requirement (user): the rectangle runs from the left edge of the keycaps to the end of the description text, and from the top of the
content to the bottom of the last line, for single-line and multiline rows alike. Until then the exposed box was the whole row
`div`: as wide as the dialog even when the description is short, and 5px taller than the content on each side (row padding).
The `cover` layout fills whatever box it is given, so the fix is geometric, not typographic:

- Each row now has an inner group box (`.ksd-row-box`, `role="group"`) that is `width: fit-content; max-width: 100%` with no padding or
  margin, holding exactly the visible row and the exposed text. The outer `.ksd-row` keeps its padding, so the spacing between
  rows on screen is unchanged. The box is the Narrator group (`exposedTextBox="group"`), so the exposed text covers the content
  rectangle and nothing else.
- The visible row (`.ksd-row-visible`) is the font / width reference, so the phrase wraps at the same width as the box it is
  stretched into (no re-wrap, no extra lines).
- Compared with the Submit Assessment statistics, whose group box is the padded, tinted row itself: there the visible box IS the
  row, so a full-width group box is right. Here the visible content is narrower than the row, so the group must hug it.

Status: awaiting the Narrator retest of all eight rows.

### Round 5: re-measure the rows once the dialog is open

Round 4 hugging boxes were still a little short in width and height for the two-line rows. Reading the whole history again, one
explanation fits every round: Material starts the dialog surface at `scale(0.8)` and removes it only when the open animation is
over; the exposed text is fitted when it first renders, with `getBoundingClientRect()` (transform included), and nothing
re-measures afterwards. A full-width row box (round 3) therefore still enclosed short single-line content at 80% of its width
but not a two-line row, and a content-hugging box (round 4) is short by ~20% for every row. The earlier "remove the scale" test
changed the transform AND was combined with the `justify` layout, so it could not separate the two causes.

Fix, without touching the animation: `IntroExposedTextDirective.refit()` (a public re-measure) is called for the eight shortcut
rows when `MatDialogRef.afterOpened()` fires, i.e. when the open animation has finished. The rows are still `inert` then (settling
lasts 500 ms, the animation 150 ms), so the rewritten text is not in the accessibility tree; the heading, which is focused and being
read, is never re-fitted. The geometry is therefore computed from the final visible content, not from fixed dimensions.

Status: awaiting the Narrator retest. If the rows are still short, the scale is not the cause either and the next step is to look at
how many lines the spoken phrase wraps into versus the visible text.

### Round 6 result and the "sometimes too tall" cause (measured, not guessed)

After the re-measure fix, two-line rows were good, single-line rows needed a little width (`exposedBoxSlackEm`, half an em, capped at
the free room in the parent) and the Up/Down row a little height (`exposedBoxSlackYEm`). Then the Tab row was "too tall" although
nothing had touched it. A one-off headless layout measurement (DOM rectangles of the exposed text versus the visible content, no
screen-reader tooling) showed why: the result differed from load to load.

- The `cover` layout scales the font up so the lines span the box, but the letter-spacing is fixed and does not scale, so the long
  first line sometimes overshoots its box and wraps into an EXTRA line: 3 exposed lines instead of 2, rectangle 81px tall in a 48px
  row. Whether it wrapped varied between loads, so a row could look too short in one test and too tall in the next.
  Fix: the directive input `exposedKeepLines` shrinks the font again until the text has only the lines that were laid out. Set on
  the eight rows only; it does nothing when no extra line appeared.
- `MatDialogRef.afterOpened()` can fire a frame before the surface's scale transition has really reached 1, so a re-measure was
  sometimes about 4% small. The re-measure now waits (frame by frame, at most 20) until the surface has no transform.

Measured afterwards, three loads in a row, identical each time: every row has exactly 2 exposed lines; Tab row 410.3 x 48px; Up/Down
row the same width with 3.7px extra above and below; single-line rows exactly their row height plus the half-em of width.
Lesson: when a Narrator rectangle is "sometimes" wrong, measure the exposed text's line count and rectangle against the visible
content instead of changing the geometry blindly.

### Final outcome: Interview Mode Keyboard Shortcuts dialog (verified with Narrator in Chrome, 2026-12-06)

Heading focus and announcement, and the rectangles and announcements of all eight shortcut rows, are correct. What the verified
version consists of (the statuses in the rounds above that say "awaiting retest" are superseded by this):

- **Heading:** exposed-text `h2` (`tabindex="-1"`), focused by the CDK with `autoFocus: 'first-heading'`; no `ariaDescribedBy`; heading-first
  exposure (content and Close button `inert` until 500 ms after the heading focus, 2 s fallback).
- **Rows:** each row is an inner `.ksd-row-box[role=group]` that hugs the visible content (`fit-content`, no padding), exposing ONE
  phrase in the `cover` layout over the group box; the whole visible row is the font / width reference; `text-justify: inter-character`.
- **Geometry fixes that mattered, in order of discovery:** (1) re-measure the rows after the dialog is open, because Material
  scales the surface from 80% and nothing else re-measures (`IntroExposedTextDirective.refit()`, called on `afterOpened()`, and
  waiting until the surface has no transform); (2) half an em of width for hugging single-line rows (`exposedBoxSlackEm`);
  (3) a quarter em of height above and below for the Up/Down row (`exposedBoxSlackYEm`); (4) `exposedKeepLines`, so the scaled
  text can never wrap into an extra line, which had made a row intermittently far too tall; (5) one exposed line for the last,
  single-line row (`exposedSingleRow`), whose second exposed line reached below the row.
- **What did not help:** removing Material's scale-in animation, and the `justify` layout.
- **Method that finally worked:** measure the exposed text's line count and rectangle against the visible content in a headless
  browser (DOM rectangles, no screen-reader tooling) instead of changing geometry blindly. Narrator results on a developer machine
  can differ from a headless run (fonts, display scaling), so every change was still confirmed with Narrator.
- **Limitations:** the 0.5 em / 0.25 em allowances are tuned values verified on one machine; Narrator in Chrome only; the subtitle,
  section headings and notes are ordinary text (their rectangles are not exposed-text groups).

## Interview Mode "Assessment focus lost" dialog (same recipe, one new lesson)

Problem: Narrator initially focused the paragraph, not the heading. Applied: exposed-text `h2` (`tabindex="-1"`, single-row cover layout),
`autoFocus: 'first-heading'` when the session page opens it, and heading-first exposure (the message and the button `inert` until 500 ms
after the heading is focused, 2 s fallback). Text, the single button, focus-loss tracking, the timer and focus restoration are unchanged.

New lesson (measured with a headless layout probe): the exposed heading was fitted at 80% size, because Material starts the dialog surface
at `scale(0.8)` and measures happen in the first render. A panel-class CSS rule such as `.my-dialog .mat-mdc-dialog-surface { transform: none }`
does NOT fix this for a single-line heading: the CDK adds `panelClass` to the overlay pane AFTER it has rendered the dialog, so the surface
starts at 0.8 and then transitions to none (0.8, 0.907, none at 0, 80, 250 ms), and the heading is measured in that first frame. What works,
without rewriting the heading's text while it is focused: the dialog component sets `transform: none` and `transition: none` on its own
`.mat-mdc-dialog-surface` in its first `afterNextRender` hook, which runs before the exposed-text fit and the CDK's initial focus.
Measured afterwards: exposed rectangle = visible heading (within 0.3 px).

Applied the same surface fix to the Interview Mode Keyboard Shortcuts dialog (its heading rectangle did not completely surround the heading): in Interview
mode only, the component clears `transform` and `transition` on its own `.mat-mdc-dialog-surface` in its first `afterNextRender` hook. Measured afterwards:
focus on the heading, surface transform `none`, exposed heading rectangle left 34 / top 4 / right 390 / bottom 36 around the visible icon and text
(34 / 8 / 389.8 / 32); the eight rows keep their approved geometry (Tab row 0..48, Up/Down row -3.7..51.8, last row one line 0..23).

### Topic Quiz Keyboard Shortcuts dialog (same component, same treatment)

The Topic Quiz mode of the shared dialog now gets exactly what Interview Mode got: an exposed-text heading ("Keyboard Shortcuts") that the CDK focuses
(`autoFocus: 'first-heading'`, no `ariaDescribedBy`, set by QuizHeaderComponent), heading-first exposure (content and Close button inert until 500 ms after
the heading focus, 2 s fallback), the surface scale cleared in the first render hook, and seven rows (keys 1 to 4, the left and right arrows, Esc), each ONE
group box exposing ONE phrase (for example "1 key, Select option 1") in the cover layout, with the post-open re-measure, the half-em width allowance and
keepLines; the last row exposes a single line. Measured in a headless browser (two loads): focus on the heading, surface transform none, exposed heading
enclosing the visible icon and text, every row exactly its row height plus the width allowance, focus restored to the opener after Escape.

### Topic Quiz "Restart the quiz?" confirmation (ConfirmDialogComponent)

Same recipe, applied to the generic themed confirmation (only opened by the Restart Quiz button): exposed-text heading (`tabindex="-1"`, focused by the CDK via
`autoFocus: 'first-heading'`, single-row cover), the message as ONE exposed phrase (cover, content box, `exposedKeepLines`, inside a paragraph that keeps the old
look), the message and the buttons inert until 500 ms after the heading focus (2 s fallback), and the component clears Material's scale-in on its own surface in
the first render hook. `restoreFocus: true` returns focus to the Restart Quiz button for Cancel, Escape and Restart. Measured in a headless browser (three loads):
focus on the heading, surface transform none, exposed heading and message rectangles equal to the visible text within 0.3 px, Cancel and Escape restore focus.
