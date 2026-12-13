# Interview Readiness and Topic Trends with Windows Narrator (TODO #17A, #17B)

**Status: COMPLETED, verified by the owner with Narrator (2026-12-12).** Pages: `/interview/readiness` (Interview Readiness) and
`/interview/trends` (Topic Trends); the Interview History Detail "Topic Performance" list got a layout fix in the same release.

## 17A: the Topic Trends button on Interview Readiness got only a text-sized rectangle

- **Cause:** the page's navigation items were two consecutive native anchors. In Narrator Scan Mode a link reached right after another
  link gets a text selection instead of real focus, so its rectangle is the text, not the button (the Interview History link, reached after
  plain text, got real focus and the full rectangle). The DOM, CSS and UIA tree of the two links were identical. This is the same Narrator
  behaviour recorded in `hamburger-menu-navigation.md` and the Learning Resources notes.
- **Ruled out:** the global `.start-announcer` live region after the last link (the owner removed it from the DOM and nothing changed);
  exposed text on anchors (already tried and failed for the hamburger).
- **Fix:** the items are native `<button type="button" routerLink>` (the same as "View Summary" on Interview History), with
  `button.insight-btn` inheriting the page font. Pixel-identical to the links. Announced as "button". Only the Readiness page was
  changed; the Trends page's own two links were left alone.

## 17B: Appearance History (the expanded table on each Topic Trends card)

Required: one Down Arrow stop per data row, announcing "December 12, 2026, 100 percent, 1 out of 1, View Interview number 25" (no "#",
which Narrator reads as "hashtag"), one full rectangle per row, and a caption and column headings that are each one stop.

Final design (all topics, one template, `interview-topic-trends.component.*`):
- A **CSS table made of `div`s** (`display: table / table-row / table-cell`), not a `<table>`, inside one **unnamed** `role="group"`.
- Each data row: its date, score and correct-count cells are `aria-hidden`; a **native `<button>`** is stretched over the whole row
  (`position: absolute; inset: 0` on a `position: relative` row, transparent), and its one exposed text node (the exposed-text pattern,
  `cover` mode, `exposedTextBox="group"`, `exposedSingleRow`) is the row sentence and the button's name. The visible "View Interview #25"
  is a styled copy in the last cell; no `<time>` element (Chromium exposes it with its own "time" role).
- The caption and the column headings are each ONE exposed stop; the heading row is the group of its own exposed text (a hidden,
  out-of-flow measurement copy keeps the table from gaining a cell).
- Pixel-identical to the original `<table>` in light and dark, on desktop and phone; horizontal scroll inside the box unchanged.

### Accepted trade-offs
- No native table semantics for this list: no "table", "row N" or "column header" announcements and no Narrator table-navigation
  commands (the owner accepted this).
- Rows are announced as "button", not "link", and have no `href` (no open-in-new-tab, middle-click or "copy link address"). Space also
  activates them (a real link activates on Enter only), which is harmless.
- The group is unnamed, so the topic name is not announced when entering the rows (the card's heading and the caption give that context).

### Unsuccessful experiments (do not repeat)
| Attempt | Result |
|---|---|
| Real `<table>`, each row's native `<a>` stretched over the row with exposed text | Rows after the first are links reached after a link: partial rectangles |
| `aria-label` on the data cells to keep cell names | Each labelled cell became its own Scan Mode stop ("D", "3", "1") |
| Emptied cells (children `aria-hidden`) | An empty cell is exposed as a "?" embedded-object stop |
| `role="presentation"` on the data rows (and their cells) inside a real `<table>` | Chrome ignores it: the `row` element stays exposed, and Narrator announced "row" as a stop of its own (two Down Arrow presses per row) |
| CSS-table `div`s with a NAMED group (`aria-label` = topic + "appearance history") | One stop per row, but the FIRST row's rectangle was partial (rows 2 and 3 full). Unnamed group fixed it, matching the Interview History card groups |
| `role="link"` on the row button (to say "link") | Rows 2 and 3 lost their full rectangle and Narrator said "link" before the whole row. Reverted. "Link" on only the words "View Interview number N" would need a second stop per row |
| Passive focus recorder | Not needed in the end; the DOM geometry and UIA of rows 1..3 were identical, so the difference was only in how Narrator arrived at row 1 |

Method notes: a UIA probe (control view, Line units, rectangles) is necessary but NOT sufficient. It cannot show whether Narrator will give an
element real focus or only a text selection, so every change here was confirmed by the owner with Narrator.

## Interview History Detail: Topic Performance alignment

On `/interview/history/:id` the topic rows' progress bars and scores did not line up. Each `.topic-row` was its own grid
(`1fr 2fr auto`), so its `auto` score column took that row's own text width ("1/1 · 100%" vs "12/20 · 60%") and shifted the bar's start and
width from row to row (e.g. bars started at 518 to 523 px and were 338 to 348 px wide). The fix is on wide screens only (`min-width: 601px`):
`.topic-list` defines the three columns once (`1fr 2fr max-content`) and each row adopts them with `grid-template-columns: subgrid`. The
rows stay the same list items (their `aria-label` and the announcements are untouched); the phone layout already aligned and is unchanged.
