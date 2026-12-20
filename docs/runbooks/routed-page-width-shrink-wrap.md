# Routed pages that shrink to their content: the `<main>` flex row (found 2026-12-20)

## Root cause
`app.component.scss` has `main { display: flex; justify-content: center; }`. A flex container's children are flex items, so every routed page's HOST element (`<aqp-interview-history-detail>`, `<aqp-interview-history>`, ...) is a flex item with `width: auto` and `flex: 0 1 auto`. Such an item is only as wide as its **max-content**: the widest thing it contains. A page container inside it with `max-width: 760px; margin: 20px auto` therefore does NOT fill 760 px; `max-width` is only a ceiling. A page with wide content (long paragraphs, wide lists) happens to reach the cap, a compact one does not. Putting `width: 100%` on the inner container does not help (a percentage cannot widen the host it is inside); the width has to be on the host.

**Interview History Detail:** the compact summary card was only about 402 px wide on the owner's page at a 1196 px viewport (313 px in the "Interview not found" state, and on phones the page was narrower than the screen). First the cap was raised from 680 px to 760 px to match Interview History, Topic Trends and Readiness (the 680 had been copied from Interview Results), which did not change the width because of the shrink-wrap above.

## Fix (Interview History Detail only)
- `max-width: 680px` -> `760px` on `.interview-history-detail`.
- A host rule: `aqp-interview-history-detail { display: block; width: 100%; }`. The tag selector is used because the component has `ViewEncapsulation.None` (`:host` matches nothing there).

Verified: the not-found state went 313 px -> 760 px (full available width below 760) at 1196, 1280, 768, 390 and 320 px; phones now use the full width; no page-level horizontal overflow; valid-data pages unchanged (already 760 px); 18 Jest tests pass; owner confirmed 760 px on the real page.

## Audit of the other Interview history pages (2026-12-20)
Measured container width against min(760, available) for Interview History, Readiness and Topic Trends, in four data states (empty, 1 attempt / 1 topic, 3 attempts / 2 topics, 12 attempts / 4 topics) at 1196 (2x), 1280, 768, 390 and 320 px, plus the dry run of the fix.
- **Topic Trends and Readiness: correct in every state and width.** `interview-insight-page.scss` already gives both hosts `display: block; width: 100%` (with a comment describing this very shrink-wrap).
- **Interview History was the only one affected:** at 768 px and wider it was 588 px wide when empty and 715 px otherwise, never the 760 px cap (phones were fine). Fix: the same host rule, `aqp-interview-history { display: block; width: 100%; }`, by tag selector because the component uses `ViewEncapsulation.None`. After it: 760 px at 1196 and 1280, the full available width at 768 and below, no page-level overflow, light and dark, empty and populated; 85 Jest tests pass. Owner verified it visually on the real page.

## Not audited / not changed
No global layout change (`main` is untouched). Other routed pages (Interview Results and Session, which are deliberately 680 px assessment cards, Report, Build Your Interview, the Certificate pages, Weak Areas and so on) were not audited; apply the same check to a page if it ever looks narrower than its siblings. Mobile verification of the Detail and History pages is pending the next deployment.
