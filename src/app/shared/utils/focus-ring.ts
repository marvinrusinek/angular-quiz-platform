/**
 * Focus a control and give it a persistent, prominent ring (CSS class) for as long as it genuinely holds focus.
 *
 * A programmatic focus that follows a mouse click does not match `:focus-visible`, so the ring is a class. The class is removed only
 * when focus really MOVES to something else. A `blur` event also fires when the whole WINDOW loses focus (another application, a
 * screen reader taking the foreground) while the control stays the focused element: removing the ring then would leave the control
 * focused but visually plain once the window returns. So a blur that leaves the control as `document.activeElement` is ignored.
 */
export function focusWithRing(control: HTMLElement, ringClass: string): void {
  control.classList.add(ringClass);
  const onBlur = (): void => {
    if (control.ownerDocument.activeElement === control) return; // window blur only: still the focused element
    control.classList.remove(ringClass);
    control.removeEventListener('blur', onBlur);
  };
  control.addEventListener('blur', onBlur);
  control.focus();
}
