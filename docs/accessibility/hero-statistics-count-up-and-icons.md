# Hero statistics: count-up timing (TODO #10) and icons (TODO #18)

The Quiz Selection hero shows five statistics (Topics, Questions, Beginner, Intermediate, Advanced). Each is a `role="group"` whose visible
number, icon and label are hidden from assistive technology (`aria-hidden`, `data-intro-visible`), and one transparent exposed text node
("20 Topics") carries the spoken phrase and draws the Narrator rectangle (`IntroExposedTextDirective`, mode `cover`).

## TODO #10: the count-up finished before you could see it

- **Cause (measured):** `CountUpDirective` started counting at first render, but the stats fade in later through CSS (`qd-hero-fade`
  520 ms, delays 700 / 780 / 860 / 940 / 1020 ms on `.stat`). At 0.02 s the counters already read 4 and 33 at 0% opacity, and a stat was
  50% visible only at ~0.78 s, by which point it already showed its final value.
- **Fix:** the directive takes `countUpFollows=".stat"` and waits for that ancestor's computed CSS `animation-delay` (0 when there is no
  match or the ancestor is not animating), so the CSS stays the single source of truth. All five counters (Advanced included) use it, with
  no hand-tuned delays in the template.
- **Follows its input:** a signal `effect` reacts to later target changes (statistics arriving from the API after the bundled seed): it
  counts from the number on screen to the new target, does nothing when the rounded target is unchanged, shows a non-positive first target
  at once and still animates a later real value. Timer and animation frame are cancelled on change and on destroy. Reduced motion shows the
  value immediately.
- **Narrator:** unchanged by design. Counting only touches the hidden visible copy; the exposed phrase always carries the final numbers.

## TODO #18: icons (Option B)

- Icon to the LEFT of the number, label centred underneath. Topics `layers` (blue), Questions `help_outline` (purple), Beginner `eco` (green),
  Intermediate `trending_up` (amber), Advanced `local_fire_department` (red).
- The self-hosted, subsetted `material-icons.woff2` has no `local_fire_department` (its ligature renders as plain text), so that one icon is
  a bundled SVG registered through `MatIconRegistry` (`hero-stat-icons.ts`), the same pattern as the theme toggle icons. No library added.
- **Centring:** the number is centred in its own stat box (0 px offset, measured on all five stats, desktop and phone, both themes). The
  icon sits in a zero-width slot just before the number, so it adds no width of its own; the figure is only as wide as the number. Spacing
  comes from three variables (`--stat-icon-size`, `--stat-icon-gap`, `--stat-icon-clearance`), with no per-stat offsets.
- **Box widths:** only as much room as the icon needs is added, as margins on the figure (not padding), so Beginner, Intermediate and Advanced
  keep their widths. On desktop Topics grows 112 to 123 px and Questions 120 to 144 px; phone widths are unchanged. The owner approved this.
- **No shifting during the count-up:** each number reserves its final digit count (`min-width` in `ch`, tabular numerals).
- **Narrator rectangles (lesson):** the exposed rectangle is computed from the boxes of the visible content. A wider figure box (a `width:
  100%` grid) inflated it and misaligned Topics/Advanced, so the figure must stay as wide as the number and extra room goes in margins.
  Measured: the exposed text range covers the visible number, label and icon on all 20 checks (5 stats x desktop/phone x light/dark).
