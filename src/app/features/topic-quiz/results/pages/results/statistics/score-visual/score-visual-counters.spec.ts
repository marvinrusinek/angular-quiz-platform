import { TestBed } from '@angular/core/testing';

import { ScoreVisualComponent } from './score-visual.component';
import { animateRing } from './ring-animation';

// TODO #24: the ring's tween also drives the counters. animateRing is a spy here; its onDone (arg 4) and onProgress (arg 5) are called by the tests.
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

interface Counts { pct: number; correct: number; incorrect: number; timedOut: number; unanswered: number }

function render(c: Counts, attemptId = 'att_1') {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [ScoreVisualComponent] });
  const fixture = TestBed.createComponent(ScoreVisualComponent);
  fixture.componentRef.setInput('percentage', c.pct);
  fixture.componentRef.setInput('correctCount', c.correct);
  fixture.componentRef.setInput('incorrectCount', c.incorrect);
  fixture.componentRef.setInput('timedOutCount', c.timedOut);
  fixture.componentRef.setInput('unansweredCount', c.unanswered);
  fixture.componentRef.setInput('attemptId', attemptId);
  fixture.detectChanges();
  TestBed.tick();
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const text = (sel: string): string => (root.querySelector(sel) as HTMLElement).textContent!.trim();
  const shown = () => ({
    pct: text('.percentage'),
    rows: ['.correct', '.incorrect', '.timed-out', '.unanswered'].map((s) => text(`.breakdown-item${s} .bd-text`))
  });
  return { fixture, root, shown, exposedBreakdown: () => text('.score-breakdown .intro-exposed-text'), exposedPct: () => text('.circular-score .intro-exposed-text') };
}

const MIXED: Counts = { pct: 55, correct: 6, incorrect: 3, timedOut: 0, unanswered: 2 };

describe('score counters: counted up by the ring tween (TODO #24)', () => {
  const realMatchMedia = window.matchMedia;
  const animate = animateRing as jest.Mock;

  beforeEach(() => {
    sessionStorage.clear();
    mockMotion(false);
    animate.mockReset().mockReturnValue(jest.fn());
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
    sessionStorage.clear();
  });

  it('holds the visible numbers at 0 while the ring is held, and keeps the accessible text FINAL', () => {
    const t = render(MIXED);
    expect(t.shown()).toEqual({ pct: '0%', rows: ['0 Correct', '0 Incorrect', '0 Timed Out', '0 Unanswered'] });
    expect(t.exposedPct()).toBe('55% Score');
    expect(t.exposedBreakdown()).toBe('6 Correct\n3 Incorrect\n0 Timed Out\n2 Unanswered');
  });

  it('writes each counter from the tween progress, never touching a counter whose final value is 0', () => {
    const t = render(MIXED);
    const onProgress = animate.mock.calls[0][5] as (r: number) => void;
    onProgress(0.5);
    expect(t.shown()).toEqual({ pct: '28%', rows: ['3 Correct', '2 Incorrect', '0 Timed Out', '1 Unanswered'] });
    // the accessible text did not change mid-animation
    expect(t.exposedPct()).toBe('55% Score');
    expect(t.exposedBreakdown()).toBe('6 Correct\n3 Incorrect\n0 Timed Out\n2 Unanswered');
    onProgress(1);
    expect(t.shown()).toEqual({ pct: '55%', rows: ['6 Correct', '3 Incorrect', '0 Timed Out', '2 Unanswered'] });
  });

  it('shows every final value when the fill is done (including after a failure, which also calls onDone)', () => {
    const t = render(MIXED);
    (animate.mock.calls[0][4] as (a: boolean) => void)(false); // GSAP failed or timed out
    t.fixture.detectChanges();
    expect(t.shown()).toEqual({ pct: '55%', rows: ['6 Correct', '3 Incorrect', '0 Timed Out', '2 Unanswered'] });
  });

  it('shows the final values at once for reduced motion, and for an attempt that was already animated (no replay)', () => {
    mockMotion(true);
    expect(render(MIXED).shown().pct).toBe('55%');
    expect(animate).not.toHaveBeenCalled();
    mockMotion(false);
    render(MIXED, 'att_2'); // animates, marks att_2
    expect(animate).toHaveBeenCalledTimes(1);
    const again = render(MIXED, 'att_2'); // refresh / revisit
    expect(animate).toHaveBeenCalledTimes(1);
    expect(again.shown().rows).toEqual(['6 Correct', '3 Incorrect', '0 Timed Out', '2 Unanswered']);
  });

  it('with every value 0 there is nothing to hold or tween', () => {
    const t = render({ pct: 0, correct: 0, incorrect: 0, timedOut: 0, unanswered: 0 });
    expect(animate).not.toHaveBeenCalled();
    expect(t.shown()).toEqual({ pct: '0%', rows: ['0 Correct', '0 Incorrect', '0 Timed Out', '0 Unanswered'] });
  });

  it('still counts the breakdown when the percentage is 0 (only Unanswered > 0)', () => {
    const t = render({ pct: 0, correct: 0, incorrect: 0, timedOut: 0, unanswered: 7 });
    expect(animate).toHaveBeenCalledTimes(1);
    expect(t.shown().rows[3]).toBe('0 Unanswered');
    (animate.mock.calls[0][5] as (r: number) => void)(1);
    expect(t.shown().rows[3]).toBe('7 Unanswered');
    expect(t.shown().pct).toBe('0%');
  });

  it('reserves the final width (data-final) and leaves the icons static', () => {
    const t = render(MIXED);
    expect(t.root.querySelector('.percentage')!.getAttribute('data-final')).toBe('55%');
    expect(t.root.querySelector('.breakdown-item.correct .bd-text')!.getAttribute('data-final')).toBe('6 Correct');
    const icons = () => Array.from(t.root.querySelectorAll('.bd-icon')).map((i) => i.textContent);
    const before = icons();
    (animate.mock.calls[0][5] as (r: number) => void)(0.3);
    expect(icons()).toEqual(before);
  });

  it('a final score of 100 % gets the smaller three-digit size from the FINAL value (set while the visible number is still 0, so it cannot jump when the count reaches 100); other scores do not', () => {
    const full = render({ pct: 100, correct: 7, incorrect: 0, timedOut: 0, unanswered: 0 });
    const pctEl = full.root.querySelector('.percentage') as HTMLElement;
    expect(pctEl.textContent!.trim()).toBe('0%'); // held at 0
    expect(pctEl.classList.contains('percentage--full')).toBe(true);
    (animate.mock.calls[0][5] as (r: number) => void)(0.5);
    expect(pctEl.classList.contains('percentage--full')).toBe(true); // unchanged mid-count
    for (const pct of [0, 82, 99]) {
      const other = render({ pct, correct: 5, incorrect: 1, timedOut: 0, unanswered: 0 }, `att_full_${pct}`);
      expect(other.root.querySelector('.percentage')!.classList.contains('percentage--full')).toBe(false);
    }
  });
});
