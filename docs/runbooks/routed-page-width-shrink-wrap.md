# Routed pages that shrink to their content: the `<main>` flex row (found 2026-12-20)

## Root cause
`app.component.scss` has `main { display: flex; justify-content: center; }`. A flex container's children are flex items, so every routed page's HOST element (`<aqp-interview-history-detail>`, `<aqp-interview-history>`, ...) is a flex item with `width: auto` and `flex: 0 1 auto`. Such an item is only as wide as its **max-content**: the widest thing it contains. A page container inside it with `max-width: 760px; margin: 20px auto` therefore does NOT fill 760 px; `max-width` is only a ceiling. A page with wide content (long paragraphs, wide lists) happens to reach the cap, a compact one does not. Putting `width: 100%` on the inner container does not help (a percentage cannot widen the host it is inside); the width has to be on the host.

**Interview History Detail:** the compact summary card was only about 402 px wide on the owner's page at a 1196 px viewport (313 px in the "Interview not found" state, and on phones the page was narrower than the screen). First the cap was raised from 680 px to 760 px to match Interview History, Topic Trends and Readiness (the 680 had been copied from Interview Results), which did not change the width because of the shrink-wrap above.

## Fix (Interview History Detail only)
- `max-width: 680px` -> `760px` on `.interview-history-detail`.
- A host rule: `aqp-interview-history-detail { display: block; width: 100%; }`. The tag selector is used because the component has `ViewEncapsulation.None` (`:host` matches nothing there).

Verified: the not-found state went 313 px -> 760 px (full available width below 760) at 1196, 1280, 768, 390 and 320 px; phones now use the full width; no page-level horizontal overflow; valid-data pages unchanged (already 760 px); 18 Jest tests pass; owner confirmed 760 px on the real page.

## Not changed here
No global layout change (`main` is untouched). Other pages are audited separately: see the audit section below when it is added.
