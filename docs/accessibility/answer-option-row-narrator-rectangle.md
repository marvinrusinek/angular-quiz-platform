# Answer options: the Narrator rectangle covers the whole row (TODO #73)

Applies to **Weak Areas Practice** and **Interview Mode**, which share `src/app/shared/styles/_option-list.scss`.

## The problem

In Windows Narrator Scan Mode, Down Arrow on an answer option outlined only the radio circle (or the checkbox square), not the answer row. Narrator draws its rectangle around the UI Automation bounding box of the
native control; in these two features that was the visible 18 x 18 px `<input>` inside a flex row. The Topic Quiz options did not have the problem: `quiz-question.component.scss` ("ensure click region covers full option box")
stretches the native input over the whole option and draws the control separately, so the input's bounding box IS the row.

## The fix (CSS only, in the shared partial)

- `.io-option` is `position: relative`; `.io-input` is `position: absolute` over the whole row (inset -1 px, so it matches the row's border box), `opacity: 0`, `margin: 0`, `cursor: pointer`
  (`default` when disabled). Measured: the input's bounding box equals the row's to within 1 px for radios and checkboxes.
- The visible control is drawn by the row's `::before` (an 18 px box: circle for radio, 3 px radius square for checkbox) and `::after` (the radio's dot, or the checkbox's tick, via `clip-path`). Pseudo-elements are not in the
  accessibility tree, so there are no extra reading stops. Both are 18 px flex items exactly where the input used to be (`::after` overlays `::before` with `margin-left: -30px`: 18 + 12 gap - 30), so spacing and dimensions are
  unchanged: the text still starts 47 px into the row.
- Checked, disabled, dark mode (`[data-theme='dark']`) and Windows forced colors (`@media (forced-colors: active)`: system colors, shapes drawn with borders and `clip-path`, never a gradient or shadow) each have their own look.
  The drawn control approximates Chrome's native control with the accent color; compare it visually if the theme changes.
- Unchanged: the native `<input type="radio|checkbox">` and its `aria-label` name, checked and disabled state, keyboard behaviour (Tab, arrow keys in a radio group, Space), the radiogroup / group roles and hint, the aria-hidden
  visible text, selection and persistence, and the existing full-row `:has(input:focus-visible)` outline (3 px, offset 2 px).
- Scope: the partial's rules are global (both consumers use `ViewEncapsulation.None`), so every rule is about the `.io-` classes. An earlier Weak Areas-only version scoped to a `po-list` class was verified first, then the same
  rules were moved into the partial for both features and the class removed.

## Not affected

Interview Review (`rv-option` markup, no inputs, does not use the partial), the Topic Quiz options (Material components, own styles), and every other page.

## Tests

- `e2e/weak-areas-practice-options.spec.ts` (17) and `e2e/interview-options-row-rectangle.spec.ts` (10): real-browser geometry (input = row), unchanged layout, semantics and names, click anywhere on the row, keyboard (Tab / arrows / Space),
  focus outline, disabled state, light / dark / forced colors, Interview answer persistence across Next / Previous / refresh. Isolated: a session is seeded into sessionStorage and every `/api/` request is answered by a mock, so no
  backend or database is touched.
- `src/app/shared/styles/option-list-scope.spec.ts`: the partial's rules are all `.io-` scoped, the input stretch and the pseudo-element drawing are present, and Interview Review neither uses nor depends on the partial.

## Manual verification

The owner verified in Windows Narrator (Chrome, Scan Mode) that the whole answer row now has the rectangle in Weak Areas Practice for radio options, and reported being satisfied with the manual Narrator testing of the shared fix
for both features. (Individual checks beyond the Weak Areas radio rectangle were not itemised.)
