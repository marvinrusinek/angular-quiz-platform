# Quiz Selection header: logo, slogan and theme toggle with Windows Narrator

Released as `322325bb` (gh-pages `d0ece91`, rollback tag `gh-pages-rollback-2026-12-13c-before-322325bb`).
TODO #7 (logo and slogan) and TODO #6 (theme toggle) are both completed and verified by the owner with Narrator (announcements,
Narrator rectangles and the toggle's rounded focus rectangle).

## What Narrator does now

Scan Mode Down Arrow from the top of `/quiz`:

1. The logo, once, with one rectangle around the logo.
2. The slogan "Learn • Practice • Assess • Improve", as one phrase with one rectangle.
3. The theme toggle, "Dark Mode, button" in the light theme and "Light Mode, button" in the dark theme.

Up Arrow goes back the same way. The logo is not a Tab stop; the first Tab stop is still the toggle.

## Root causes and fixes

### Logo (a bare leading image)

- Chrome's UI Automation puts an image that is the first content of the document **outside the document text range**
  (`RangeFromChild(img).CompareEndpoints(Start, DocumentRange, Start)` was -1; the document text began at the slogan). Narrator stepping
  from that image into the slogan beside it read the logo mixed with fragments of the slogan ("graphic L graphic Learn Practice Assess
  graphic Improve").
- The Certificate page's logo is fine because real text ("← Interview History") precedes it in the document.
- Chrome always writes a newline after an image in the text, so any character placed next to the image (zero-width space, word joiner,
  before or after it) becomes its own paragraph and an **extra Narrator stop**. Do not use a hidden character.
- Fix: the logo wrapper `.qd-brand__name` has `tabindex="-1"` (never a Tab stop, never focused by code) so Narrator moves focus onto it,
  the same technique as the hero heading (see `hamburger-menu-navigation.md`). Its `:focus-visible` outline is suppressed, scoped to that
  wrapper, so the browser outline does not overlap Narrator's rectangle. With it the logo is inside the document text and the next
  Down Arrow is the slogan.

### Slogan

- The words and bullets are the visible copy (`aria-hidden`, `data-intro-visible`, `&bull;` separators, coloured inline spans). One
  transparent text node holding the whole phrase is laid over it with `IntroExposedTextDirective` in `clone` mode (the same typography,
  the certificate statement's approach).
- The earlier `cover` + single-row overlay scaled the font and letter-spacing; Narrator read it in fragments.
- Inline-block words are separate Scan Mode stops (the hero heading words are), so the visible words are plain `display: inline` spans
  and the entrance animation plays on the whole slogan, not word by word.
- Exposing the coloured spans directly (a single visible paragraph, no overlay) also failed in Narrator although UIA reported one Line.

### Header entrance animations (logo and slogan)

- `animation-fill-mode: both` left the finished animation applying `transform: matrix(1,0,0,1,0,0)` to the logo wrapper and the slogan
  for as long as the page was open. The two elements Narrator mishandled were exactly the two with that transform. Now `backwards`
  (the end state equals the natural style, so nothing changes visually). This alone fixed the slogan announcement.
- Disabling the logo animation entirely made no difference to the logo.

### Theme toggle ("Button S")

- An icon-only button with only an `aria-label` has a UIA Line of one character ("S"). The button now also holds its name as real
  text, the hamburger trigger label's visually-hidden rule (`.qd-menu__trigger-label`) positioned inside the circle, and the aria-label,
  tooltip and text are all the same string ("Dark Mode" / "Light Mode", the mode it switches to). Equal strings stop Material's tooltip
  adding an `aria-describedby` duplicate.
- Rejected for the toggle: a transparent full-size or horizontally scaled overlay (Narrator rectangle never complete), an unpositioned
  visually-hidden label (its text range runs out of the button).

## Measurements and tools

- Chrome UIA checks used: document text and `RangeFromChild` position, Line and Paragraph units from the document start, enclosing
  element and bounding rectangles. A single UIA Line is NOT proof that Narrator behaves; every fix here was confirmed by the owner.
- Passive recorders: `Desktop\a11y-focus-recorder\focus.exe`, `focus2.exe` (adds the selected line's text and bounds, structure and
  property changes) and `dom-recorder.js`. Narrator moves DOM focus onto focusable elements (Star on GitHub, Menu, the hero heading) and
  only moves its text selection for plain text and unfocusable controls.

## Related open issue

Issue #18 (`issue-18-narrator-image-repeat.md`): a topic image is sometimes announced several times. The leading-image finding above is a
possible related mechanism but is not proven for that page.

## Logo entrance: GSAP (TODO #21)

The header logo's entrance is GSAP (`features/quiz-selection/pages/quiz-selection/logo-entrance.ts`, wired in `quiz-selection.component.ts`), replacing the CSS
`animation: slideUp 0.5s ease-out backwards` that used to sit on `.qd-brand__name`. The shared `slideUp` keyframes stay (the Results card uses them), and the slogan's
CSS entrance is untouched.

- **What animates:** the `<img class="qd-brand__img">` inside the wrapper, never the focusable wrapper `.qd-brand__name` (the element Narrator moves focus onto, whose box is
  its rectangle). Measured in the real page: the wrapper's transform stays `none` and its width constant for the whole entrance. When it ends nothing is left on the image
  (`clearProps`: no opacity, no transform, not even an identity matrix, the failure mode recorded above for `animation-fill-mode: both`). `tabindex="-1"`, the alt text and the
  slogan overlay are unchanged.
- **Configuration:** scale 0.85 to 1, opacity to 1, **850 ms, `power3.inOut`**, centred (`transformOrigin: 50% 50%`). No bounce, rotation or overshoot.
- **Plays once** per component instance: not on theme changes, the hamburger menu, search / sort / filter or the image preview dialog (none of them recreates the header).
  `prefers-reduced-motion` (the app's animation preference): no entrance and no GSAP warm-up. The tween is killed and the image cleared on destroy.
- **LCP:** the LCP element on `/quiz` is the hero `<h1>` (measured on desktop and phone, dev server and the live build), not the logo, so the fade cannot affect LCP.
- **Never hidden while GSAP loads, never blank.** If GSAP can be used before the logo's first paint, the entrance runs from opacity 0. If GSAP arrives after the logo has
  already painted (the usual case when the API answers faster than the GSAP chunk downloads), the same 850 ms ease runs from a gentler start (scale 0.92, opacity 0.7: a 3 px,
  30 % step) so there is no abrupt shrink or blink. If GSAP cannot be loaded the logo simply shows.

### Why the start timing looks the way it does (findings)

- `afterNextRender` fires about 90 ms AFTER the browser has painted the logo (component DOM is created in one task, the first change-detection tick comes later), so the
  start is queued as a microtask in the constructor's task instead, with the first render hook as a fallback.
- `await import('gsap')` settles after the first frame even when the chunk is already loaded, so the component also reads the module synchronously (`gsapIfLoaded()`) once an
  early fetch has finished. `main.ts` calls `warmGsap()` at bootstrap, only when the page being opened is Quiz Selection (`isQuizSelectionPath`), so no other page pays for it.
- GSAP renders a new tween's first frame lazily (next tick); `lazy: false` writes the starting state at once so no frame can show the logo at full size before it starts.
- Locally the entrance usually takes the gentle path (the API is faster than the chunk); on a real network with a slower API the clean opacity-0 path should be more common.
  The earlier variant that SKIPPED the entrance when GSAP was late made it invisible in practice, which is why the gentle path exists.

Tests: `logo-entrance.spec.ts` (both paths, the end state with nothing left, GSAP failure, cancel / cleanup, the base-path logic) and the logo block in
`quiz-selection.component.spec.ts` (the image is animated once and never the wrapper, no replay on theme changes or repeated change detection, reduced motion).
