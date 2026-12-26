# Topic Quiz: feedback, announcements and navigation with Narrator

**Status (2026-12-26): implemented; the `vNLN` baseline was verified by the owner with Narrator; the navigation-button fixes (`vNLNB`) are
awaiting owner Narrator verification. Two issues stay OPEN (see below).**

## What the approved implementation does

Compared with the previously deployed code, and each part verified by the owner with Narrator (Chrome, Scan Mode) unless noted:

1. **Complete spoken sequence through `document.ariaNotify()`** (`AnswerAnnouncementCoordinatorService.writeAnnouncement`). A browser that has it
   speaks the feedback and, for a completed answer, the explanation, and leaves the persistent live region EMPTY, so nothing is spoken twice and no
   announcer text is left as a reading stop. A browser without it keeps the clear-then-restore live-region write (unchanged). The selection message
   is NOT part of the automatic speech (the original composer), so it is announced only once.
2. **No unwanted "Cap O" / "Cap Y" cues.** They came from the live-region text writes plus the heading replacement; they do not occur with
   `ariaNotify()`. (Standalone investigation: node-identity-preserving updates and `ariaNotify` both removed them.)
3. **Automatic focus on Next / Show Results after a correct answer: RESTORED (2026-12-26), a known trade-off.** The Narrator release had removed it,
   because it fired when the announcer was written and could cut the explanation short (Narrator cannot report when it has finished
   speaking). It is back on request: a single correct answer, the completing pick of a multiple-answer question (Next) and the final question
   (Show Results) move focus to the button that moves on, once per resolution; partial and wrong answers, timer expiry and a revisit of an
   unresolved question never do. With `ariaNotify()` the outcome is delivered in the same flush that the verdict resolves, so the gate recognises
   the announcement made for THIS answer by the count seen while it was being verified (`checkingBaseline`), per question. A queued hand-off
   is dropped if the user moved to another question, or to another control, before it ran. **Known trade-off, accepted by the owner:** the
   focus change can interrupt Narrator's feedback and explanation (FET) announcements. Reworking this so Next is focused without interrupting
   them is an OPEN accessibility item for the next investigation. The pulsing cue on Next is unchanged and independent of focus.
4. **Initial focus on the question text** is no longer lost to the header logo after an earlier refresh of the tab. The reload exception now applies
   only to a reload that actually loaded THIS question (`directEntryIndexSig() === idx`); `loadedNavigationType()` describes the document, so it
   stayed `'reload'` for the whole tab session.
5. **Symbol-only answer options are announced by name** (`shared/utils/spoken-symbols.ts`, `OptionService.getOptionAccessibleName`): `1. :` is
   named `1. colon`, `;` semicolon, `!` exclamation mark, `&` ampersand, plus common programming operators. Only the control's accessible name
   changes; the visible text, the stored option text and the answer sent to the backend are unchanged. Options with letters or digits keep their
   old names; an unnamed symbol keeps its literal text.
6. **Navigation buttons** (Previous / Restart / Next / Show Results; awaiting owner verification): decorative icons are `aria-hidden`; the Previous
   and Next tooltip text equals the accessible name (a differing tooltip became an `aria-describedby` description, so the name was read twice); a
   solid `:focus-visible` outline gives keyboard focus a rounded ring, as in the Interview paginator. Disabled behaviour is unchanged.
7. **The selection message keeps its original plain `<span>`.** It receives a full Narrator rectangle in this combination (owner-verified).

Not changed: wording, visibility conditions, scoring, timer, progression, the FET position, the visual layout, Interview Mode.

## OPEN ISSUE 1: the feedback text is read again with Down Arrow after the FET

After the feedback and the explanation have been announced, the first Down Arrow(s) reach the colon option and then the visible feedback text again
instead of the selection message. Expected by the owner: feedback, FET, Down Arrow to the selection message (full rectangle), Down Arrow to Next.

What is established:
- The reading order after the answer, from the question heading: group, radio 1 (selected), the visible feedback text (inserted into the group, directly
  after the selected option), radios 2-4 (disabled), the selection message, Next. A standalone page that behaved well has exactly the same stops.
- Narrator's cursor is not moved by a live announcement or a notification. It is on, or just before, the selected option, so the feedback line is the
  next stop. Between the cursor and the message there are always the feedback line and options 2-4, which must stay (feedback and every answer stay
  accessible); so "the message is the next stop" cannot be met without moving the cursor (programmatic focus) or hiding content.
- Verified headless: with `ariaNotify` the announcer text is not in the tree. The announcement was dispatched 4-10 ms before the heading showed the
  explanation; waiting for the next render (still about 1 ms early) and for `ApplicationRef.whenStable()` (correct order) did NOT change what Down
  Arrow does.

Failed experiments, all reverted (do not repeat): a focusable hidden summary paragraph and the visible message group as focus targets (Narrator
announced the page title instead: the heading is the only focus target Narrator reads); focusing the visible feedback span (once while its entrance
animation had it at opacity 0: Narrator's highlight went to the taskbar; the feedback block fades in with the Angular `correctAnswer` animation);
a post-animation wait was prepared but not verified; removing the empty live region where `ariaNotify` exists (not verified; reverted with the others);
the message as an exposed-text group, a plain `role=group`, and a block `<p>` (none gave a rectangle that the plain span did not); relocating the
announcer after the navigation controls (options were skipped).

Possible directions for the QuizComponent refactoring (none verified): change the order of the feedback in the DOM with CSS `order` (options B/A: it
would not give "message next" either and breaks DOM/visual order parity); make the feedback part of the selected option's accessible description (its own
rectangle would go).

**Status of issue 1: OPEN. Not resolved by this release.** For the planned QuizComponent refactoring, reassess the architecture of answer feedback,
explanation rendering, selection messages and screen-reader announcements TOGETHER (they are currently produced by separate parts: the feedback component in the
options group, the question heading that becomes the explanation, the selection message in the footer, and the announcement coordinator), using Interview Mode
(deferred feedback; supporting text as `aria-describedby`; the question heading as the one focus target) as the accessibility reference where it applies. The
ultimate expected sequence stays: feedback, then the FET, then the selection message, then Next Question, with no regression in individual option navigation,
rectangles, scoring, timers or progression. Do not repeat the failed focus, timing, live-region-placement or DOM-order experiments listed above.

## OPEN ISSUE 2: the selected option's rectangle shifts when the FET expands

When the answer is correct the question heading is replaced by the explanation and grows (105 px to 186 px on TypeScript Q1), so every option, including
the focused one, moves down about 81 px about 0.1 s after the click. Narrator's highlight is in screen coordinates and is not redrawn for a pure layout
change, so it stays where the option was. The same family as the older, deferred "rectangle drifts on scroll" finding. Confirmed with a standalone page: the
drift appears with the heading growth and nothing else changes it. Options: reserve space (changes the layout, so not taken), make the highlight follow
(needs focus movement), or accept. Left open for the refactoring.

## Related, unresolved

- "Cap Y" before the feedback was heard in earlier versions that changed the composer and also without grouping; it is absent with `ariaNotify()` in this
  implementation. Kept here for the record.
- Options skipped before any answer was seen once during the experiments; the page exposes the same tree as the deployed one before an answer. The
  first-question timing (the heading takes focus about 30 ms before the options group exists; on every later question the group already exists) is
  identical in the deployed code and is the likely source of any intermittent first-question stop. A one-shot wait for the group was prepared but is
  not part of this implementation.

## Bisect log (owner Narrator verification, 2026-12-25 / 2026-12-26)

The first, larger rework (always-question-text arrival focus, no logo exceptions, no hand-offs at all, announcer moved after the navigation controls,
message grouping, options-wait) FAILED (options skipped) and was bisected against the deployed code. Results: `v0` (deployed) OK; `vL` (logo fix only) OK
but the full speech sequence is required; `vCNL` (announcer composition + no answer-now hand-off + logo fix) speech OK, "Cap Y" heard; `vCNLM` message
group: "Cap" + letter, message repeated; `vCNLMA` + announcer relocation: options skipped; `vCNLS` / `vCNLMS` focusable summary targets: page title
announced; `vCNLG` / `vNLG` / `vNLM` / `vNLP` message grouping variants: no rectangle; `vNLN` (original composer + `ariaNotify` + the above): VERIFIED.

## Manual verification checklist (owner)

TypeScript Q1 and Q2, a few fresh starts: question text focus; options group rectangle; each option announced and rectangled, symbols by name; after a
correct answer the feedback then the explanation, no Cap cues, nothing taking focus; the selection message with a full rectangle; Next announced;
Previous / Next / Show Results names and rectangles, Tab / Shift+Tab, Enter / Space; incorrect answer, partial multiple-answer, timer expiry, revisits.
