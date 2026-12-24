# Results "Email a Friend": Narrator Scan Mode rectangle (TODO #79) — RESOLVED 2026-12-24 (consecutive native buttons)

**Resolution (owner-verified with Narrator, 2026-12-24):** the two share controls in `ChallengeComponent` are now consecutive native `<button type="button" mat-stroked-button>` elements (`openShare()` calls `window.open(href, '_blank', 'noopener,noreferrer')`), not links. Both get the full Narrator rectangle and the rounded focus ring in Scan Mode and are announced correctly. The sections below are the history that led here (the problem was Narrator's handling of a link that follows a link, not anything specific to Email a Friend); the "OUTSTANDING" wording in them is superseded by the section at the end.

---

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

## 2026-12-20 round 2 + one-shot UIA inspection (owner-approved, read-only, visible Chrome): Chrome's data is CORRECT and IDENTICAL; Narrator does not draw
**Round 2 (structure variants, Narrator, owner):** none of eight variants gave the second link a full rectangle: both inline-flex and block-level links, each link in its own `div`, `p` or `li`, stacked or side by side, three adjacent links, and plain text between the links (`Desktop\a11y-patches\email-narrator-repro\repro2.html`). Layout and wrapper structure are therefore ruled out, in addition to label, scheme, order, icon, framework and CSS.

**UIA inspection** (`uia.html` + `uia-inspect.ps1`, one run; no SetFocus, no Invoke, no input, no events, no recording; own Chrome window on a temporary profile with `--force-renderer-accessibility`; display scale 250%, so 44 CSS px = 110 device px). Four links: G1 [Share on X][Email a Friend] adjacent, G2 Email a Friend alone after a heading (Narrator: FULL), G3 Share on X alone.

| Property | G1 Share on X (1st) | G1 Email a Friend (2nd, NONE) | G2 Email a Friend (alone, FULL) | G3 Share on X (alone) |
|---|---|---|---|---|
| ControlType / LocalizedControlType | Hyperlink / link | Hyperlink / link | Hyperlink / link | Hyperlink / link |
| Name | Share on X | Email a Friend | Email a Friend | Share on X |
| BoundingRectangle (device px) | 350x110 | 410x110 | 409x110 | 350x110 |
| IsOffscreen / IsEnabled / IsKeyboardFocusable | False / True / True | False / True / True | False / True / True | False / True / True |
| Patterns | Invoke, Value, ScrollItem | Invoke, Value, ScrollItem | Invoke, Value, ScrollItem | Invoke, Value, ScrollItem |
| Children | 0 | 0 | 0 | 0 |
| Parent | Document | Document | Document | Document |
| Previous sibling | Text (heading) | **Hyperlink** | Text (heading) | Text (heading) |
| TextRange(link) / enclosing Word / Line | text only (196x53), no icon | text only (256x53) | text only (255x53) | text only (196x53) |
| Enclosing Paragraph rects | text + 1x53 end marker | text + 1x56 end marker | text + 1x56 end marker | text only |

Conclusions:
- **Chrome exposes correct bounds.** Each link's BoundingRectangle is exactly its pill (icon + label, 44 CSS px high), on screen, enabled and focusable; the failing 2nd link's data is the same as the working standalone Email a Friend's, down to the text ranges and the paragraph end marker. There is no structural or bounds difference to fix in the page.
- **The only difference found** is the previous sibling: a Hyperlink (failing) versus a heading text (working). That agrees with the earlier recordings (Learning Resources, Achievements, Interview History/Readiness): Narrator Scan Mode does not give a link that directly follows a link the full-control rectangle. Narrator fails to draw despite correct bounds.
- Why FULL happens at all: a link's UIA element rectangle is the whole pill (350x110), but its Scan Mode TEXT range is only the label (196x53, icon excluded). A full rectangle therefore comes from Narrator focusing the element, not from the text range; for a link after a link Narrator selects the text range (or nothing) instead.
- Not measurable with this one-shot read: Scan Mode vs Tab differences (they are Narrator's decisions at navigation time, not properties of the element). If this is ever reopened, that needs a Narrator-event capture, which was not approved.

Status unchanged: TODO #79 stays OPEN (deferred). No application change is warranted by this evidence; the Results page design and behaviour are preserved. Files (outside the repository): Desktop\a11y-patches\email-narrator-repro\{uia.html, uia-inspect.ps1, uia-result.txt}.

## 2026-12-20 round 3 + brief Narrator event capture (owner-approved, scoped, stopped by the owner after ~40 s): the mechanism is Narrator's, not Email a Friend's
**Round 3 (owner, Narrator Scan Mode):** none of S1..S7 gave Email a Friend a full rectangle when it was the second control; the Round 2 "G2 works" result did NOT reproduce (S1 is the same three-link structure and fails); in S6 ([Email a Friend][Print]) the FIRST link, Email a Friend, gets the full rectangle and the second, Print, does not.

**Capture** (`narrator-capture.ps1`, armed on one Chrome window showing `repro3.html`; UIA FocusChanged, TextSelectionChanged and HasKeyboardFocus events on that page plus the rectangle of Narrator's own overlay window `HighlightCursorClass`; no keystrokes; stopped on request, no Tab pass captured; result: `narrator-capture-result.txt`). Device px:

| Navigation | UIA focus event on the link | Narrator highlight |
|---|---|---|
| FIRST link of a run, reached from the heading above it (Share on X in S1/S3/S4/S5/S7, Print in S2, **Email a Friend in S6**) | **yes** (FocusChanged to the Hyperlink, hasFocus) | element rect plus 4 px on each side, e.g. element 60,792 350x111 -> highlight 56,788 358x119 = FULL; Email in S6 409x111 -> 417x119 |
| SECOND / THIRD link, reached from the link before it (Email in S1/S3/S4/S5; Print in S1/S6; Share in S2; the no-href anchor in S4) | **no** | a collapsed text caret (TextSelectionChanged, text="", 1x54) at the start of the link's text, then at most a WORD-sized highlight (95x62, 118x62) stepping word by word (41, 85, 81, 84 wide); for Email in S1 no new highlight is drawn at all |

Conclusions:
- **Narrator targets the link ELEMENT (UIA focus, full rectangle) only for the first link of a run; for a link reached from another link it moves a TEXT selection (text range), whatever the link is** (label, scheme, icon, even a non-link anchor behave the same). Email a Friend is not special; it only looks special on the Results page because it is the second share link there.
- Chrome's bounds are correct and identical for failing and working links (section above), the rectangle for the first link is exactly element + 4 px, and the structure variants of Round 2 (block/inline-flex, div/p/li wrappers, text between) and Round 3 (a third link, a button, a non-link anchor after the pair) did not change which element Narrator focuses. There is therefore no page-side markup or CSS change that the evidence supports; the "G2 works" result was not reproducible and is treated as an observation error or Narrator state.
- Not captured: the Tab pass (recording stopped early at the owner's request). With Tab, Chrome gives real keyboard focus to each link and the app's own rounded `:focus-visible` ring shows; that part is unaffected.

Decision: no application change. The Results page design, icons, mailto link and keyboard behaviour are preserved. TODO #79 stays OPEN (partially complete). If it is ever reopened the question is no longer "what is wrong with this link" but whether Narrator can be made to focus a link that follows another link, which would need a Narrator-side change or a different control pattern the owner has already rejected (filler, buttons).

## 2026-12-20 real-page UIA inspection + manual tests: investigation CLOSED for today, #79 stays PENDING

**Manual test 1 (real Results page, Narrator, Scan Mode OFF, Tab):** Email a Friend shows BOTH the Narrator rectangle and the rounded focus ring. So the link element, its focus, its announcement and its styling are correct; the defect is specific to **Down Arrow in Scan Mode**.

**One-shot read-only UIA inspection of the REAL page (Share on X vs Email a Friend):** identical control type (Hyperlink), patterns (Invoke, Value, ScrollItem), focusability, zero children, same parent group and ancestors. One structural difference: Email a Friend is the last element before the fixed "Scroll down" button (`.scroll-indicator`), so its enclosing text paragraph was `Email a Friend | Scroll down | <object marker>`, while Share on X's was just `Share on X`.

**Manual test 2 (hide the Scroll down indicator via the console, then Down Arrow in Scan Mode):** FAILED. Email a Friend still gets no rectangle. The indicator is therefore not the (sole) cause. The follow-up inspection to confirm the paragraph became isolated could not run (the page had been closed), so that point is unverified. Per the owner's instruction, nothing further was tried.

**Status:** no markup or CSS change was made for #79. Native link, announcement, activation, Tab navigation and visual design are unchanged. Remaining facts for a future attempt: Tab works; Scan Mode Down Arrow moves a text selection, not element focus, for a link that follows a link (standalone reproductions); the failure also occurs with the indicator hidden. Do not repeat experiments A-D, rounds 1-3, or the indicator-hiding test.

## 2026-12-24 resolution: consecutive native buttons (owner-verified)
**Standalone test first** (`Desktopa11y-patchesemail-narrator-reproepro-buttons.html`, no app change): two consecutive native buttons with the app's icons, labels and pill styling both got the full rectangle, the rounded focus ring and uninterrupted announcements in Scan Mode, while the control section (the same two as consecutive links) reproduced the original missing rectangle. This is consistent with the capture above: Narrator focuses a control after another control when it is a button, but gives a link that follows a link only a text selection. It also matches the hamburger menu's all-button decision (docs/accessibility/hamburger-menu-navigation.md).

**Why buttons are semantically appropriate:** both controls perform an action (open a share composer in a new window, or hand a prefilled message to the mail client) rather than navigate within the app. Trade-offs accepted: the role is announced as "button" instead of "link", and the link-only browser affordances (copy link address, middle-click) are gone. The Summary Statistics share icons are separate and unchanged.

**Implementation:** `challenge.component.html` / `.ts` (buttons, `openShare()`), `challenge.component.scss` (`cursor: pointer`, the only visual difference measured against the live links; size, spacing, border, radius, font and colours in light and dark, desktop and phone width, were identical), new `challenge.component.spec.ts` (6 tests: native consecutive buttons with no extra ARIA/tabindex, accessible names, icons decorative, both targets opened with `_blank` + `noopener,noreferrer`, share text still carries score/topic/site link). Enter and Space each open the right target; Tab order is Share on X, Email a Friend; Shift+Tab goes back.

**Manual verification (owner, localhost then to be re-checked live):** both buttons announce correctly with full rectangles; Email a Friend opens the Windows mailto application chooser with no unwanted blank browser tab.

**Do not repeat:** the earlier rejected experiments (A-D, SVG, a single Email-only button after a link, filler, tabindex, ARIA roles, forced focus, hiding the scroll indicator) remain rejected; the consecutive-buttons pattern is the accepted solution.
