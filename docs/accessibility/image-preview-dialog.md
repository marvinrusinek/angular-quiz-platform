# Quiz tile image preview dialog (TODO #19)

Clicking a Quiz Selection tile's thumbnail (a native image button) opens a modal preview of the quiz's ORIGINAL image, with zoom controls. Two earlier approaches were tried
and rejected by the owner because the picture was still too small: a GSAP hover zoom clipped inside the tile box, and a full-image hover enlargement
(limited to about 118 % because the free space around a 150 x 105 thumbnail is only a few pixels). The dialog replaced both and they were removed.

## Pieces

| Piece | File |
| --- | --- |
| The thumbnail as a native image button | `quiz-selection.component.{html,scss,ts}` (`button.quiz-tile__zoom`, `openPreview()`) |
| Lazy opener (MatDialog, the component and GSAP all by `import()`) | `src/app/features/quiz-selection/components/image-preview-dialog/open-image-preview.ts` |
| The dialog (reusable; takes `{ title, imageUrl, imageAlt? }`) | `src/app/features/quiz-selection/components/image-preview-dialog/image-preview-dialog.component.{ts,html,scss,spec.ts}` |

It is not wired into IntroductionComponent yet; the opener is one call (`openImagePreview(injector, { title, imageUrl }, triggerButton)`).

## Behaviour

- **Zoom model.** Zoom is a percentage of the image's NATIVE pixels (100 % = actual size). Presets 25, 50, 75, 100, 125, 150, 200, 300, 400, 500, 600, 800.
  "Fit" is a separate state (the image contained in the viewport, never enlarged past native size): the dialog opens there and "Reset" returns to it. The
  dropdown shows "Fit (NN%)" or "Custom (NN%)" when the size is not a preset, and the native size is shown as "Original W x H px".
- **Custom size.** Width and height fields (px) set the one scale, so the original aspect ratio always holds. Values outside 25-800 % of native, empty and
  non-integer input are rejected with a message and the field reverts.
- **Navigation.** A zoomed image scrolls (wheel, touch, arrow keys on the focusable viewport) and can be dragged with the mouse; the header and toolbar stay put.
- **State** is Angular Signals (`scale`, `percent`, computed `canZoomIn / canZoomOut / canReset / canActualSize`, `layerSize`).
- **GSAP**, 250 ms `power2.out` everywhere: dialog entrance (opacity 0 to 1, scale 0.9 to 1), exit (closing waits for it) and every zoom transition. A zoom step
  is a FLIP (the layer takes its new layout size at once and animates its transform from the old visual size), one tween at a time. Material's own enter and exit
  animations are off (durations 0) so the two never compete; `disableClose` is set so Escape, the backdrop and the close button all go through `close()` and
  play the exit. `prefers-reduced-motion`: no animation anywhere.
- **Loading.** The original image is requested only when the dialog opens; the tiles keep their optimized WebP thumbnails (#64). The dialog, Material's dialog and
  GSAP are lazy chunks. A load failure shows an alert message.

## Accessibility findings (Windows Narrator, Chrome; owner-verified)

1. **Title focus and one rectangle.** The title is the dialog's name (`mat-dialog-title`, so MatDialog's `aria-labelledby` stays) and the initial focus target
   (`autoFocus: 'first-heading'`, `tabindex="-1"`, not a Tab stop, focused once by the CDK; the component never calls `focus()`). It uses the project's verified
   heading recipe (`dialog-heading-first-exposure.md`): the visible copy is `aria-hidden` and ONE transparent text node holds the whole title
   (`IntroExposedTextDirective`, cover, single row), so it is announced as one phrase inside one rectangle.
2. **The entrance must not skew the title measurement.** The directive measures with client rectangles, which include transforms, and the entrance scales the panel
   from 0.9. The panel starts at opacity 0 and the entrance begins only after fonts are ready and two frames have passed (the directive fits in the first render and
   again on its first ResizeObserver callback). Measured: the exposed rectangle (117 x 18) equals the visible title at full size. This is not a focus delay.
3. **Zoom level dropdown is ONE stop.** It used to sit in a `<label>` beside a visually-hidden "Zoom level" span; the span was its own Scan Mode stop, then the
   select announced its name again. The native `<select>` now carries `aria-label="Zoom level"` and the wrapper is a plain span. Accessibility snapshot:
   `combobox "Zoom level"` with the selected option, and no standalone "Zoom level" text.
4. **Intermediate zoom values are never announced.** The percentage is a plain control value, not a live region; one polite status message ("Zoom 125%, 1100 by 584
   pixels") is written only after a zoom animation has finished.
5. **The thumbnail is the button.** A transparent native `<button>` covers the whole thumbnail (a sibling of, never inside, the tile's full-card button), named "Enlarge <title> image", with `cursor: zoom-in` across the image, mouse, touch, Enter and Space, and a focus ring around the thumbnail. Its box (the Narrator and focus rectangle) is the thumbnail itself. There is no icon, no hover animation and no tooltip. The tile has exactly two controls (the full-card button and this one); the completed-tile test expects those two.
6. **Focus** returns to the image button on every dismissal.

If Narrator ever moves past the title to the first control, the next step is the 500 ms heading-first `inert` delay used by the Submit and Confirm dialogs.

## Pitfalls found while building it

- `backdropClass` REPLACES Material's default `cdk-overlay-dark-backdrop`; pass both or the page behind is not dimmed.
- `overwrite: 'auto'` does not clear tweens that have not rendered yet (a burst of events stacks); `overwrite: true` does.
- `inject(DestroyRef)` inside an `afterNextRender` callback resolves the ROOT injector (the cleanup would leak); capture it in the constructor.
- A fit-to-window image must subtract the viewport padding or it scrolls at 100 %.

## Bundle impact (production build)

GSAP core (a separate lazy chunk, about 70 kB raw / 27 kB gzip) and the dialog component (about 17 kB) are absent from everything the app loads at start.
What the app loads at start is `main` plus every chunk `main` imports statically, which is larger than the "Initial total" the build prints (that figure counts
only main, polyfills and styles). Measured with the same command on c009b056 and on this change: 917.3 kB to 922.3 kB, +5.0 kB = the tile button, the reveal
directive and the opener.

The printed "Initial total" fell from 612.9 kB to 570.3 kB with no code removed. It is an accounting artefact: the CDK overlay, portal and scrolling modules (about
55 kB) were part of `main.js`; the new lazy dialog chunk imports them too, so esbuild moved them into a shared chunk that `main` still imports statically. Total
startup JavaScript did not fall.

## Tests

`image-preview-dialog.component.spec.ts` (title focus and exposed text, controls named, dismissal, zoom model and presets, custom dimensions, motion, cleanup,
keyboard, the single dropdown stop), `open-image-preview.spec.ts`, `tile-zoom-reveal.directive.spec.ts`, and the tile tests in
`quiz-selection.component.spec.ts`.

## History of the tile control

First a corner magnifier icon that faded in on hover (a GSAP reveal directive), then a transparent hit layer over the thumbnail plus the icon; both were replaced by the single native thumbnail button above, which needs no directive, no icon and no extra layer. The reveal directive and its spec were removed.
