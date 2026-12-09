# Quiz Selection hamburger navigation: architecture decision and Narrator findings

Status: accepted 2026-12-09 (verified by the owner with Windows Narrator). Component:
`src/app/features/quiz-selection/components/quiz-nav-menu/`.

## Decision
The hamburger navigation is a **disclosure**: a menu button (`aria-expanded`, `aria-controls`) that shows a `<nav aria-label="Main menu">`
panel. The panel has three named groups, each titled by a real `<h2>` (not focusable). **All eight entries are native `<button>`s**; the six
link entries navigate through the router (`router.navigateByUrl`) and the other two act on the page (All Topic Quizzes, Dark/Light Mode).
There are no `menu`/`menuitem` roles. The last entry is the theme switch: moon + "Dark Mode" in the light theme, sun + "Light Mode" in the dark theme.

## Acceptance criteria this satisfies (all verified manually with Windows Narrator, Scan Mode and Tab)
1. No "item X of 8" positional announcement for any entry.
2. TOPIC QUIZZES, INTERVIEW MODE and PREFERENCES are announced as separate reading stops (real headings, not focusable).
3. All eight entries show the full-width Narrator rectangle.
4. All eight entries show the rounded focus rectangle.
5. Tab/Shift+Tab, Enter/Space, Escape (focus returns to the menu button) and outside-click dismissal work.
6. Visual design, fade-only entrance animation and the dynamic theme label/icon are unchanged.

## Why not the alternatives
| Option | Result |
|---|---|
| Angular Aria menu (`role=menu`/`menuitem`) | Every entry has both rectangles, but Chrome computes PositionInSet/SizeOfSet for every `menuitem` and Narrator says "item X of 8". No valid ARIA attribute turns it off; `aria-setsize=-1` would falsify a known total; one menu per section gives "1 of 3" etc. |
| Disclosure with native links (Prototype A) | Positions gone (UIA -1/-1), but in Narrator Scan Mode a link reached right after another link gets text selection instead of real focus: collapsed rectangle, no focus ring (Achievements, Interview History/Readiness, Topic Trends). Same behavior as the Learning Resources page. |
| Disclosure with all buttons + real `<h2>` (this decision) | Both rectangles on all eight entries and separate heading stops. |
| Toolbar semantics | Rejected as inappropriate for navigation. |

## UIA evidence (headed Chrome, Windows UI Automation, read-only)
- Angular Aria menu: every entry PositionInSet 1..8, SizeOfSet 8 (also the Menu itself, SizeOfSet 8). The page and `@angular/aria` supply no
  `aria-posinset`/`aria-setsize`; Chrome computes them for any `menuitem`.
- This implementation: all eight entries are `Button`, PositionInSet = -1, SizeOfSet = -1, focusable, one 756x111 (UIA px) rectangle each;
  the three headings are separate `heading` text elements with full-width rectangles, not focusable; zero `MenuItem` controls.
- Root cause of the link failure: not application focus management (Tab with Scan Mode off was perfect on every entry). It is how Narrator
  Scan Mode treats a native link that follows another link (selection only, no `FocusChanged`), as recorded in the Learning Resources investigation.

## Tradeoffs accepted
- Link entries are announced as **buttons**, not links.
- No open-in-new-tab, middle-click/Ctrl+click or "copy link address" on these entries (navigation is programmatic).
- The first entry of a section no longer carries an `aria-describedby` to its heading (the real heading is its own stop, so it would be read twice).

## Recoverable alternatives (outside the repo)
`Desktop/a11y-patches/task4-theme-menu-checkpoint/` (Angular Aria + theme entry), `prototype-a-disclosure-2026-12-09/` (native links, with
FINDINGS.md), `prototype-c-all-button-2026-12-09/` (this implementation, as verified).

## Do not retry
Roving-focus tricks, extra separators, ul/li lists, font-weight alternation, CDK overlay, aria-hidden headings, animation changes, exposed-text
on headings and anchors with `role=button` were all evaluated for the link-after-link failure and did not fix it (see the Narrator investigation notes).
