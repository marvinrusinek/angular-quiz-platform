import { focusWithRing } from './focus-ring';

describe('focusWithRing', () => {
  let button: HTMLButtonElement;
  let other: HTMLButtonElement;

  beforeEach(() => {
    document.body.innerHTML =
      '<button id="a">Next</button><button id="b">Other</button>';
    button = document.getElementById('a') as HTMLButtonElement;
    other = document.getElementById('b') as HTMLButtonElement;
  });

  it('focuses the control once and shows the ring', () => {
    const focus = jest.spyOn(button, 'focus');
    focusWithRing(button, 'ring');
    expect(focus).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(button);
    expect(button.classList.contains('ring')).toBe(true);
  });

  it('keeps the ring while the control stays focused, even if the WINDOW blurs (another app, a screen reader) and comes back', () => {
    focusWithRing(button, 'ring');
    // A window blur fires `blur` on the focused element but leaves it as document.activeElement.
    button.dispatchEvent(new FocusEvent('blur'));
    expect(document.activeElement).toBe(button);
    expect(button.classList.contains('ring')).toBe(true);
    button.dispatchEvent(new FocusEvent('blur')); // and again: the listener must still be there, and still not remove it
    button.dispatchEvent(new FocusEvent('focus'));
    expect(button.classList.contains('ring')).toBe(true);
  });

  it('removes the ring when focus REALLY moves elsewhere (an intentional user focus change is respected, not fought)', () => {
    focusWithRing(button, 'ring');
    other.focus();
    expect(document.activeElement).toBe(other);
    expect(button.classList.contains('ring')).toBe(false);
  });

  it('never takes focus back: after the user moves on, nothing refocuses the control', () => {
    const focus = jest.spyOn(button, 'focus');
    focusWithRing(button, 'ring');
    other.focus();
    other.blur();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(document.activeElement).not.toBe(button);
  });

  it('a second ring after the first has gone works the same way (no stale listener left behind)', () => {
    focusWithRing(button, 'ring');
    other.focus();
    expect(button.classList.contains('ring')).toBe(false);
    focusWithRing(button, 'ring');
    expect(button.classList.contains('ring')).toBe(true);
    button.dispatchEvent(new FocusEvent('blur')); // window blur
    expect(button.classList.contains('ring')).toBe(true);
    other.focus();
    expect(button.classList.contains('ring')).toBe(false);
  });
});
