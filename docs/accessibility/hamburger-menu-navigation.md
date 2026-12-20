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
7. Pressing Down Arrow in Scan Mode past the last entry (Dark Mode / Light Mode) closes the panel automatically and moves on to the hero
   heading, with one Narrator rectangle on the heading (verified by the owner 2026-12-13; see "Dismissal when the reading cursor leaves the menu").

## Dismissal when the reading cursor leaves the menu (TODO #5, verified 2026-12-13)
The panel closes on Escape (focus returns to the menu button), an outside click, and when keyboard focus leaves the component (`focusout`
with a `relatedTarget` outside it: Tab past the last entry, Shift+Tab before the button). The remaining case is Narrator Scan Mode Down Arrow
from the last entry to the hero heading.
- **What a real Narrator recording showed** (`Desktop/a11y-focus-recorder/dom-recorder-menu.js`, with polling): Scan Mode moves real DOM focus
  across FOCUSABLE controls (a `focusout`/`focusin` pair per entry, ending on the last entry), but the step onto a NON-focusable element raises
  no DOM event at all: no focus change, no `selectionchange`, no polled selection change, no ArrowDown keydown (Narrator consumes arrow keys in
  Scan Mode). So there is no page-side signal for a virtual-cursor move onto non-focusable content. A `document:selectionchange` dismissal
  handler was tried and removed for that reason. Do not retry selectionchange, polling, timeouts or forced focus.
- **The fix:** the hero heading `<h1 id="qd-hero-title">` is focusable (`tabindex="-1"`, no Tab stop, never focused by code). Narrator moves focus
  onto a focusable element it lands on, so focus leaves the last entry for an element outside the component and the existing `focusout`
  handler closes the panel. Nothing else was added to the menu.
- **The focus outline:** a focused heading would get the browser's default `outline: auto` (a stepped outline around the text lines), which
  overlapped Narrator's own rectangle (two rectangles on the heading). `.qd-hero__title:focus-visible { outline: none; }` removes it for this
  one heading only; no other heading and no global focus style changed. Keyboard users cannot reach the heading with Tab, and Narrator's rectangle
  marks the focus for screen-reader users.
- **Two dismissal paths stay distinct:** the reading cursor moving on closes the panel WITHOUT moving focus to the menu button; Escape closes it
  AND restores focus to the menu button.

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

## 2026-12-20: the left bar follows the hovered or focused entry (CSS only)
The gradient bar on the left of an entry used to mark the current page, which on Quiz Selection (the only page that has the menu) was always "All Topic Quizzes". It is now a focused-item indicator: every entry (all 8, including the Appearance entry; section headings are not entries) draws its own bar through `::before`, hidden until the entry is hovered or focused (`:hover` / `:focus`, so it also follows a screen reader's focus). With nothing hovered or focused, which is also the state each time the panel is reopened, the bar sits beside the first entry, All Topic Quizzes; a hovered entry wins over a stale keyboard focus elsewhere, so there is one bar at a time. The current page (`.is-current`) keeps its tint and bold weight and `aria-current="page"`. No markup, script or ARIA change; the focus rectangles, announcements, keyboard handling and panel animation are untouched; the bar fades and scales in 150 ms (off under `prefers-reduced-motion`) and is a solid `Highlight` in forced-colors mode. Verified headlessly in light and dark (21 checks: default, hover on each entry, Tab on each entry, hover over stale focus, reopen), and by the owner. Narrator and mobile verification of the menu remain pending until the next deployment.
