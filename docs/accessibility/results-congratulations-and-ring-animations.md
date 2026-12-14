# Results page animations: Congratulations image (#22) and percentage ring (#23)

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

## Known limitations and follow-ups (found while testing, not fixed)

1. **Cold-load delay.** GSAP is not preloaded on the Results page. The ring (and the Congratulations image) are held empty / invisible until the chunk arrives, and the ring then
   starts 0.2 s after the Congratulations animation begins. On a cold dev server that was measured at 2-3 s after the page appears (warm loads start sooner); both holds are
   bounded (1.5 s for GSAP, 2 s for the ring's gate), after which the final state is simply shown. Possible follow-up: warm the GSAP chunk at bootstrap on the Results URL (as
   `main.ts` does for Quiz Selection with `warmGsap()`), or when the last question is reached.
2. **Possible layout shift.** In a headless run of the real Results page the score ring's box moved up by about 50 px over the first ~2 s (its size, the SVG size and the exposed-text
   rectangle stayed constant, and everything moved together). It was NOT compared with the build before #23, so it is unknown whether it predates the animation (something above the ring
   settling, for example a lazily loaded picture). Worth a before/after measurement.
3. Narrator was verified by the owner for #22 and #23 with the markup unchanged; the headless checks here cannot see Narrator's own rectangles.

## Tests

`congratulations-celebration.spec.ts`, `statistics-congratulations-celebration.spec.ts` (the pass-only trigger, no replay on section / theme / refresh, retake and restart, the ring's
gate), `score-visual/ring-animation.spec.ts` (the fill, the gate, failure, cancel, the marker) and `score-visual/score-visual-ring-animation.spec.ts` (final values at 0 / 50 / 100 %,
held empty then final, once per attempt, unchanged accessibility markup).
