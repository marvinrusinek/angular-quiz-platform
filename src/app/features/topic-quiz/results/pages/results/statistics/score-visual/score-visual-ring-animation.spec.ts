import { TestBed } from '@angular/core/testing';

import { ScoreVisualComponent } from './score-visual.component';
import { animateRing, markRingAnimated, RING_ANIMATED_ATTEMPT_KEY } from './ring-animation';

// The fill itself is covered in ring-animation.spec.ts: here it is a spy, so these tests pin WHEN the ring animates and what the component renders.
jest.mock('./ring-animation', () => ({
  ...jest.requireActual('./ring-animation'),
  animateRing: jest.fn()
}));

function mockMotion(reduced: boolean): void {
  window.matchMedia = ((q: string) => ({
    matches: q.includes('prefers-reduced-motion') ? reduced : false,
    media: q,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    onchange: null,
    dispatchEvent: () => false
  })) as unknown as typeof window.matchMedia;
}

function render(inputs: { percentage: number; attemptId?: string; ringStartAfter?: Promise<void> | null; level?: 'excellent' | 'good' | 'poor' }) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [ScoreVisualComponent] });
  const fixture = TestBed.createComponent(ScoreVisualComponent);
  fixture.componentRef.setInput('percentage', inputs.percentage);
  fixture.componentRef.setInput('feedbackLevel', inputs.level ?? 'good');
  if (inputs.attemptId !== undefined) fixture.componentRef.setInput('attemptId', inputs.attemptId);
  if (inputs.ringStartAfter !== undefined) fixture.componentRef.setInput('ringStartAfter', inputs.ringStartAfter);
  fixture.detectChanges();
  TestBed.tick();
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const prog = () => root.querySelector('.ring-progress') as SVGCircleElement;
  return { fixture, root, prog, offset: () => parseFloat(prog().style.strokeDashoffset) };
}

describe('score ring: animated fill, once per attempt (TODO #23)', () => {
  const realMatchMedia = window.matchMedia;
  const animate = animateRing as jest.Mock;
  let cancel: jest.Mock;

  beforeEach(() => {
    sessionStorage.clear();
    mockMotion(false);
    cancel = jest.fn();
    animate.mockReset().mockReturnValue(cancel);
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
    sessionStorage.clear();
  });

  it.each([
    [0, 377],
    [50, 188.5],
    [100, 0]
  ])('with no animation (no attempt, or reduced motion) a %i %% ring shows its final progress at once (offset %d)', (pct, expected) => {
    expect(render({ percentage: pct }).offset()).toBeCloseTo(expected, 4); // no attempt id: no identity, no animation
    mockMotion(true);
    expect(render({ percentage: pct, attemptId: 'att_1' }).offset()).toBeCloseTo(expected, 4);
    expect(animate).not.toHaveBeenCalled();
  });

  it('animates for any score, passing or failing: the ring is held EMPTY first, then filled, and shows the final value when done', () => {
    for (const [pct, level] of [[100, 'excellent'], [50, 'good'], [20, 'poor']] as const) {
      animate.mockClear();
      sessionStorage.clear();
      const t = render({ percentage: pct, attemptId: 'att_1', level });
      expect(animate).toHaveBeenCalledTimes(1);
      expect(t.offset()).toBe(377); // held empty: the final ring never flashes first
      const [ring, finalOffset, , startAfter, onDone] = animate.mock.calls[0];
      expect(ring).toBe(t.prog());
      expect(finalOffset).toBeCloseTo(377 - 377 * (pct / 100), 6);
      expect(startAfter).toBeNull();
      onDone(true); // the fill has finished
      t.fixture.detectChanges();
      expect(t.offset()).toBeCloseTo(377 - 377 * (pct / 100), 4);
    }
  });

  it('a 0 % ring has nothing to fill: it is not held and nothing animates', () => {
    const t = render({ percentage: 0, attemptId: 'att_1' });
    expect(animate).not.toHaveBeenCalled();
    expect(t.offset()).toBe(377);
    expect(sessionStorage.getItem(RING_ANIMATED_ATTEMPT_KEY)).toBe('att_1');
  });

  it('GSAP cannot be loaded: the callback shows the final ring', () => {
    const t = render({ percentage: 75, attemptId: 'att_1' });
    animate.mock.calls[0][4](false);
    t.fixture.detectChanges();
    expect(t.offset()).toBeCloseTo(377 - 377 * 0.75, 4);
  });

  it('marks the attempt before it plays and does not animate again: a refresh, a theme change or a section switch re-creates the ring for the same attempt', () => {
    render({ percentage: 80, attemptId: 'att_1' });
    expect(sessionStorage.getItem(RING_ANIMATED_ATTEMPT_KEY)).toBe('att_1');
    animate.mockClear();
    const again = render({ percentage: 80, attemptId: 'att_1' }); // a new component, the same attempt
    expect(animate).not.toHaveBeenCalled();
    expect(again.offset()).toBeCloseTo(377 - 377 * 0.8, 4); // the final ring straight away, never held empty
    document.documentElement.setAttribute('data-theme', 'dark');
    again.fixture.detectChanges();
    document.documentElement.setAttribute('data-theme', 'light');
    again.fixture.detectChanges();
    expect(animate).not.toHaveBeenCalled();
  });

  it('animates again for a retake (a new attempt id) and for a restart from Results (marker cleared, same attempt id)', () => {
    render({ percentage: 80, attemptId: 'att_1' });
    animate.mockClear();
    render({ percentage: 40, attemptId: 'att_2' });
    expect(animate).toHaveBeenCalledTimes(1);
    animate.mockClear();
    sessionStorage.removeItem(RING_ANIMATED_ATTEMPT_KEY); // what the Results page's Restart does
    render({ percentage: 40, attemptId: 'att_2' });
    expect(animate).toHaveBeenCalledTimes(1);
  });

  it('does not animate an attempt that was already marked', () => {
    markRingAnimated('att_9');
    render({ percentage: 80, attemptId: 'att_9' });
    expect(animate).not.toHaveBeenCalled();
  });

  it('coordinates with the Congratulations animation: the start gate it is given is passed to the fill', () => {
    const gate = Promise.resolve();
    render({ percentage: 100, attemptId: 'att_1', level: 'excellent', ringStartAfter: gate });
    expect(animate.mock.calls[0][3]).toBe(gate);
  });

  it('cancels the fill when the component is destroyed', () => {
    const t = render({ percentage: 60, attemptId: 'att_1' });
    expect(cancel).not.toHaveBeenCalled();
    t.fixture.destroy();
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('keeps the number and the accessible text at the FINAL value the whole time, with the accessibility markup unchanged', () => {
    const t = render({ percentage: 64, attemptId: 'att_1' });
    expect(t.offset()).toBe(377); // the ring is mid-animation (held empty)
    const group = t.root.querySelector('.circular-score') as HTMLElement;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.hasAttribute('aria-label')).toBe(false);
    expect(group.querySelector('[role="img"]')).toBeNull();
    const visible = group.querySelector('[data-intro-visible]') as HTMLElement;
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    expect(visible.querySelector('.percentage')!.textContent!.trim()).toBe('0%'); // the visible number is held at 0 and counted up by the same tween (TODO #24)
    expect(visible.querySelector('.percentage')!.getAttribute('data-final')).toBe('64%');
    const exposed = group.querySelector('.intro-exposed-text') as HTMLElement;
    expect(exposed.childNodes).toHaveLength(1);
    expect(exposed.textContent).toBe('64% Score'); // announced at once, never an intermediate value
    expect(exposed.closest('[aria-hidden="true"]')).toBeNull();
    expect(group.querySelector('[tabindex]')).toBeNull();
    // only the decorative circle's style is bound: the SVG, the other circle and the dimensions are untouched
    const svg = group.querySelector('svg.score-ring') as SVGElement;
    expect(svg.getAttribute('viewBox')).toBe('0 0 140 140');
    expect(group.querySelector('.ring-bg')!.getAttribute('r')).toBe('60');
    expect(t.prog().getAttribute('r')).toBe('60');
    expect(t.prog().style.strokeDasharray).toBe('377');
  });
});
