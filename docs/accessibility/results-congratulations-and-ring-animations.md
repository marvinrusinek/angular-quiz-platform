# Results page animations: Congratulations image (#22), percentage ring (#23), score counters (#24), sequential stars (#25)

Both are GSAP (the lazily loaded chunk the app already uses), keyed on the ATTEMPT, and decorative: nothing is added to the accessibility tree and the exposed-text
groups (Narrator rectangles) are unchanged.

## Congratulations image (TODO #22): `statistics/congratulations-celebration.ts`

- Only the Congratulations `<img>`; it exists only for a score of 80 % or more, which is always a pass by the existing "Passed" rule (over 60 %). "Not Bad" (60-79 %)
  and "Try Again" are never animated. No threshold was added or changed.
- Scale 0.60 to 1 over 2.5 s with `elastic.out(1.3, 0.8)`, a 500 ms fade, centred. The image is held at opacity 0 for at most 1.5 s while GSAP loads and the picture decodes
  (its box is reserved by width / height, so no layout shift); the animation starts two frames later so the group's exposed-text fit is measured at full size.
- Once per attempt: sessionStorage `congratsCelebratedAttempt` = attempt id, written before it plays (refresh, theme change and section switches never replay it). A retake
  has a new attempt id; the Results page's Restart keeps the attempt id, so `clearResultsUiState()` clears the marker.

## Percentage ring (TODO #23): `statistics/score-visual/ring-animation.ts`

- The decorative `circle.ring-progress` only: `stroke-dashoffset` from empty (377) to the final value over 2 s, `power2.inOut`, in the ring's existing direction. GSAP writes the
  style (no per-frame Angular state); the number stays at the final value as static text and the exposed text is "N% Score" the whole time. A CSS `transition` on
  `stroke-dashoffset` that used to sit on the circle was removed (it would fight GSAP); the colour transition stays.
- ANY score (pass or fail), once per attempt: sessionStorage `ringAnimatedAttempt`; cleared by Restart from Results like the marker above. Reduced motion shows the final ring at once;
  0 % has nothing to fill and is not held; the tween is cancelled on destroy.
- The ring is decided in `ngOnInit` (before the first render) and held EMPTY, so the final ring never flashes first. `afterNextRender` needs the component's injector there.
- Coordination: when the Congratulations animation will play (an excellent score, not yet celebrated, motion allowed) the ring waits for it to begin and starts 0.2 s later
  (`celebrateCongratulations` got an `onStart` callback; its own settings are unchanged). Otherwise it starts at once. The wait is bounded (2 s), so the ring can never stay empty.

## Score counters (TODO #24): `statistics/score-visual/score-visual.component.ts`

- The percentage in the ring and the four breakdown counts (Correct, Incorrect, Timed Out, Unanswered) count up from 0 on the SAME tween as the #23 ring: `animateRing` takes an optional
  `onProgress(ratio)` (the eased progress, called every frame), so ring and numbers cannot drift apart, share one GSAP load, one 2 s `power2.inOut`, one start gate (0.2 s after the
  Congratulations animation when it plays) and the same `ringAnimatedAttempt` marker. `CountUpDirective` (the hero counters) was deliberately not extended.
- The numbers are written straight into the existing text nodes of the hidden visible copy (no Angular work per frame). Before the animation the visible numbers are held at 0
  (`shown*` computeds), exactly like the ring. When the tween ends, or GSAP fails or times out, or the component is destroyed, `ringHeld` is released and Angular renders the final
  values, so a counter is never left at 0 or at an intermediate value. A counter whose final value is 0 is never written. If every value is 0 nothing is held or tweened; with a 0 %
  score but unanswered questions the (ring 377 to 377) tween still runs so the breakdown counts up.
- Accessibility: the exposed text ("82% Score" and the four breakdown lines) always carries the FINAL values; counting only touches the aria-hidden visible copy. Grouping, wording and
  the exposed-text structure are unchanged, there are no new focusable items.
- Width reserved at the final value: each number element carries `data-final` and a zero-height hidden `::after` copy sets its width, with tabular numerals, so counting never changes
  a width, the alignment or the group's Narrator rectangle (row widths measured constant: 102.6 / 114.9 / 125.9 / 152.7 px).
- Breakdown icons: decorative Material icons (aria-hidden, inside the hidden copy, static) replace the old symbols: `check_circle_outline` green, `highlight_off` red, `schedule` amber,
  `radio_button_unchecked` gray; 22 px, 6 px gap, centred on the text.
- Correct green: `#15803d` in light mode (4.5:1 on the card), `#4ade80` in dark mode; Incorrect `#ff6b6b` and the gray rows `#b8b8b8` in dark mode only.
- **The "50 px layout shift" is NOT a shift**: it is two intentional CSS entrance rises (the card's `slideUp` 30 px, 0.5 s, in `results.component.scss`, plus `.score-grid`'s `slideInUp` 20 px,
  0.5 s after 0.2 s, in `statistics.component.scss`). Both are transforms; nothing reflows. Left as is.
- **Percentage centring bug fixed**: the `scorePopIn` keyframes (applied to `.percentage`) contained `translate(-50%, -50%)`, which belongs to its parent `.score-value`, so the number
  sat about 49 px left and 21 px up of centre after the animation (pre-existing; present on the #23 release). The keyframes now only scale.

## Sequential star reveal (TODO #25): `statistics/score-visual/star-reveal.ts`

- GSAP, the decorative `.star-visible .star` elements only (the five ⭐, sizes, colours, filled shadows and the dimmed empty look are the stylesheet's; the old CSS `starReveal` animation and its delays are gone).
  Earned stars pop in left to right: 150 ms stagger, 350 ms each, scale 0.4 to 1, rotation -25 to 0, `back.out(2.2)` bounce. The remaining empty stars then fade in TOGETHER (no bounce) to their normal 0.3
  opacity; with 0 earned stars all five fade in at once (the app's `starCount` rule shows at least 1 star, so that path is unit-tested only). Every inline style GSAP wrote (opacity, scale, rotation, transform,
  transition) is cleared at the end, so the stars end exactly as the stylesheet draws them.
- Held with `visibility: hidden` (`.stars-held`) so the boxes, the group size (252 x 45 px, constant) and the Narrator rectangle never change; the exposed "N Stars" / "1 Star" text is final from the first render.
- **Eligibility is decoupled from the persistent `ringAnimatedAttempt` marker.** The ring and counters still play once per attempt (the marker); the stars play once per component INSTANCE (`starsStarted`):
  - a newly completed quiz: the stars wait for the ring's tween to ACTUALLY finish (`animateRing`'s `onDone(true)`), then reveal;
  - a refresh / revisit (marker already set): no ring, counter or Congratulations replay, and the stars reveal as soon as the component has rendered (`afterNextRender`) and GSAP is ready;
  - a theme change never creates a new instance, so it never replays (tested).
  Reduced motion shows the final stars at once. The wait for GSAP is bounded (`STARS_GSAP_WAIT_MS` = 1.5 s), after which the final stars are shown; the same shared GSAP promise as the ring is used (no second import).
  The 1.5 s wait timer is cleared as soon as GSAP settles (resolved OR rejected, via a caught race) and immediately when the component is destroyed, so it never outlives its purpose; a GSAP that
  resolves after the timeout starts nothing (the stars were already shown final, and the reveal is once per instance). Covered by `score-visual-stars-gsap-fallback.spec.ts` (never resolves, fails,
  rejects, resolves in time, resolves late, destroyed while waiting; the timer's cleanup is asserted through a `clearTimeout` spy on the wait timer's own id).
  Timeline cleanup on destroy. Restart from Results clears the marker, so a retake plays the full sequence again.

## Percentage ring spacing and the 100 % size (with TODO #25)

- `.percentage` has `padding: 5px 0` (vertical breathing room); the value and the "Score" label are still centred together by `.score-value` (measured offset 0 in x and y at every frame, 0 / 80 / 100 %, light and
  dark, desktop and phone). Ring diameter, stroke width, the 42 px / 34 px / 32 px sizes of every other score, the GSAP animations and the exposed "N% Score" text are unchanged.
- "100%" is three digits and measured 126 px wide in a ring whose inner clear width is 123 px (it touched the stroke). A FINAL score of 100 % now gets `percentage--full`: 36 px (29 px at the 600 px breakpoint, 27 px at
  the 480 px one, the same ratio). The class comes from the final `percentage()` input, never the animated counter, so it is already set while the visible number is 0 and nothing changes size when the count
  reaches 100. Measured clearance per side at 100 %: 7.5 px (desktop), 18 px (600 px breakpoint), 13.5 px (phone); other scores keep 12-33 px.

## Results page: theme toggle and dark mode (with TODO #24)

- The shared `aqp-theme-toggle` (same component and service as the other pages) sits at the left of the Results header, immediately right of the hamburger (grid column 100 px | title | 170 px logo;
  Tab order hamburger, toggle, logo). Switching theme does not touch the score components, so no GSAP animation restarts (0 DOM mutations measured).
- Why the page ignored dark mode: the card was a hard-coded `rgba(255,255,255,.75) !important`, the page gradient fixed, and many text colours fixed dark blue / black. They now use the shared
  theme variables (`--bg-card-alpha`, `--bg-card-border`, `--shadow-glass`, `--bg-gradient-*`, `--text-*`) plus `:host-context([data-theme='dark'])` blocks in the results, statistics,
  score-visual, accordion (Quiz Review), summary report/stats and challenge styles. Resources: `#1e293b` / `#1d4ed8` (light) and `#e2e8f0` / `#93c5fd` (dark) as local custom properties; the 🔗 emoji
  markers are unchanged.

## Manual verification

**2026-12-24, owner (Windows Narrator + Chrome, desktop, GitHub Pages): PASSED for TODO #24 and #25.** The score breakdown (one group rectangle, icons never announced, final values read), the stars ("N Stars"), the Results `h1` alignment and announcement, and the general focus order all behave correctly. The standalone Results theme toggle no longer exists (removed 2026-12-20; the theme switch is the Appearance entry in the Results hamburger menu, verified separately), so the old toggle items below are superseded. **Still pending:** mobile Narrator verification (separate), and the dark-mode review of every Results section on a real device.

Original list, kept for the record (NOT yet passed when written):

- Windows Narrator: the score breakdown group rectangle with the new icons; "82% Score" and the breakdown read at their final values during the animation; the theme toggle announced as
  "Dark Mode, button" in light and "Light Mode, button" in dark; the toggle's Narrator rectangle and rounded focus ring; heading announcements and the Results h1 alignment after the header change;
  the Resources links in both themes.
- Dark-mode visual review of every Results section on a real device (headless screenshots only so far); a full dark-mode redesign of the Results card remains a separate future TODO.
- The hero count-up spec failed once under full-suite load (passes alone, 14/14); tracked separately, not investigated.

## Known limitations and follow-ups (found while testing, not fixed)

1. **Cold-load delay.** GSAP is not preloaded on the Results page. The ring (and the Congratulations image) are held empty / invisible until the chunk arrives, and the ring then
   starts 0.2 s after the Congratulations animation begins. On a cold dev server that was measured at 2-3 s after the page appears (warm loads start sooner); both holds are
   bounded (1.5 s for GSAP, 2 s for the ring's gate), after which the final state is simply shown. Possible follow-up: warm the GSAP chunk at bootstrap on the Results URL (as
   `main.ts` does for Quiz Selection with `warmGsap()`), or when the last question is reached.
2. **The ~50 px movement at load** was investigated: it is the intentional card and score-grid entrance rises (see the #24 section), not a layout shift.
3. Narrator was verified by the owner for #22 and #23 with the markup unchanged; the headless checks here cannot see Narrator's own rectangles.

## Tests

`congratulations-celebration.spec.ts`, `statistics-congratulations-celebration.spec.ts` (the pass-only trigger, no replay on section / theme / refresh, retake and restart, the ring's
gate), `score-visual/ring-animation.spec.ts` (the fill, the gate, failure, cancel, the marker) and `score-visual/score-visual-ring-animation.spec.ts` (final values at 0 / 50 / 100 %,
held empty then final, once per attempt, unchanged accessibility markup).
