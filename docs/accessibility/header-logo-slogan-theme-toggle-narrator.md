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
