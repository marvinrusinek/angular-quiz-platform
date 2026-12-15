import { TestBed } from '@angular/core/testing';
import { gsap } from 'gsap';

import { RING_ANIMATED_ATTEMPT_KEY } from './ring-animation';
import { ScoreVisualComponent } from './score-visual.component';
import { STARS_GSAP_WAIT_MS } from './star-reveal';

/**
 * The STARS_GSAP_WAIT_MS fallback (TODO #25): the stars are held invisible while GSAP loads, but never for longer than 1.5 s. startStars is driven directly with a
 * controllable promise (the real component hands it the lazy import); the automatic start is suppressed so the test owns the single call.
 */
type Internals = { starsStarted: boolean; startStars(p: Promise<typeof gsap | null>): void };

function mockMotion(): void {
  window.matchMedia = ((q: string) => ({
    matches: false,
    media: q,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    onchange: null,
    dispatchEvent: () => false
  })) as unknown as typeof window.matchMedia;
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

/** A refresh (ring marker set): the stars are held, and nothing has started them yet. */
function renderHeld(stars = 3) {
  sessionStorage.setItem(RING_ANIMATED_ATTEMPT_KEY, 'att_fb');
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [ScoreVisualComponent] });
  const fixture = TestBed.createComponent(ScoreVisualComponent);
  const inst = fixture.componentInstance as unknown as Internals;
  inst.starsStarted = true; // blocks the automatic start in afterNextRender; reset below so the test makes the one real call
  fixture.componentRef.setInput('percentage', stars * 20);
  fixture.componentRef.setInput('correctCount', stars);
  fixture.componentRef.setInput('starCount', stars);
  fixture.componentRef.setInput('attemptId', 'att_fb');
  fixture.detectChanges();
  TestBed.tick();
  fixture.detectChanges();
  inst.starsStarted = false;
  const root = fixture.nativeElement as HTMLElement;
  const rating = root.querySelector('.star-rating') as HTMLElement;
  const starEls = Array.from(root.querySelectorAll<HTMLElement>('.star-visible .star'));
  return {
    fixture,
    inst,
    starEls,
    held: () => {
      fixture.detectChanges();
      return rating.classList.contains('stars-held');
    },
    exposed: () => root.querySelector('.star-rating .intro-exposed-text')!.textContent,
    untouched: () => starEls.every((s) => !s.style.opacity && !s.style.transform && !s.style.transition),
    snapshot: () => root.innerHTML
  };
}

describe('stars: the GSAP wait fallback (TODO #25)', () => {
  const realMatchMedia = window.matchMedia;
  let timeline: jest.SpyInstance;
  let setSpy: jest.SpyInstance;
  let clearSpy: jest.SpyInstance;
  /** The id of the 1.5 s wait timer (the setTimeout call with STARS_GSAP_WAIT_MS). */
  const waitTimer = (): unknown => setSpy.mock.results[setSpy.mock.calls.findIndex((c) => c[1] === STARS_GSAP_WAIT_MS)].value;
  const waitTimerCleared = (): boolean => clearSpy.mock.calls.some((c) => c[0] === waitTimer());

  beforeEach(() => {
    sessionStorage.clear();
    mockMotion();
    jest.useFakeTimers();
    timeline = jest.spyOn(gsap, 'timeline');
    setSpy = jest.spyOn(globalThis, 'setTimeout');
    clearSpy = jest.spyOn(globalThis, 'clearTimeout');
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    window.matchMedia = realMatchMedia;
    sessionStorage.clear();
  });

  it('GSAP never resolves: the stars stay held until 1.5 s, then all five show their final look, and no animation ever runs', async () => {
    const t = renderHeld(3);
    expect(t.held()).toBe(true);
    expect(t.exposed()).toBe('3 Stars');
    t.inst.startStars(new Promise(() => undefined));

    jest.advanceTimersByTime(STARS_GSAP_WAIT_MS - 1);
    await flush();
    expect(t.held()).toBe(true); // still waiting, boxes kept
    expect(t.exposed()).toBe('3 Stars'); // the final rating, throughout

    jest.advanceTimersByTime(1);
    await flush();
    expect(t.held()).toBe(false);
    expect(t.starEls).toHaveLength(5);
    expect(t.starEls.filter((s) => s.classList.contains('filled'))).toHaveLength(3);
    expect(t.starEls.filter((s) => s.classList.contains('empty'))).toHaveLength(2);
    expect(t.untouched()).toBe(true); // no inline style: the stylesheet draws the final stars
    expect(t.exposed()).toBe('3 Stars');
    expect(timeline).not.toHaveBeenCalled();
  });

  it('GSAP fails to load (the import rejects and is caught to null): the final stars are shown at once, the wait timer is cleared, not left to fire', async () => {
    const t = renderHeld(5);
    expect(t.held()).toBe(true);
    t.inst.startStars(Promise.resolve(null));
    expect(waitTimerCleared()).toBe(false); // armed
    await flush();
    expect(waitTimerCleared()).toBe(true); // cleared as soon as GSAP settled, with no time advanced (not left to fire)
    expect(t.held()).toBe(false);
    expect(t.untouched()).toBe(true);
    expect(t.exposed()).toBe('5 Stars');
    expect(timeline).not.toHaveBeenCalled();
  });

  it('GSAP rejects (the raw promise rejects): no unhandled rejection, the wait timer is cleared and the final stars show', async () => {
    const t = renderHeld(3);
    t.inst.startStars(Promise.reject(new Error('chunk failed')));
    expect(waitTimerCleared()).toBe(false);
    await flush();
    expect(waitTimerCleared()).toBe(true);
    expect(t.held()).toBe(false);
    expect(t.untouched()).toBe(true);
    expect(t.exposed()).toBe('3 Stars');
    expect(timeline).not.toHaveBeenCalled();
  });

  it('GSAP resolves in time: the wait timer is cleared at once and the real reveal runs', async () => {
    const t = renderHeld(2);
    t.inst.startStars(Promise.resolve(gsap));
    expect(waitTimerCleared()).toBe(false);
    await flush();
    expect(waitTimerCleared()).toBe(true);
    expect(timeline).toHaveBeenCalledTimes(1);
    t.fixture.destroy();
  });

  it('GSAP resolves AFTER the timeout: no late animation and no duplicate reveal', async () => {
    const t = renderHeld(2);
    let resolveLate!: (g: typeof gsap) => void;
    t.inst.startStars(new Promise<typeof gsap>((resolve) => (resolveLate = resolve)));
    jest.advanceTimersByTime(STARS_GSAP_WAIT_MS); // the wait fires
    await flush();
    expect(waitTimerCleared()).toBe(true); // and its id is released
    expect(t.held()).toBe(false);
    const settled = t.snapshot();

    resolveLate(gsap); // GSAP arrives late
    await flush();
    jest.advanceTimersByTime(2000);
    await flush();
    expect(timeline).not.toHaveBeenCalled(); // no late reveal
    expect(t.untouched()).toBe(true);
    expect(t.snapshot()).toBe(settled); // the DOM did not change at all
    expect(t.held()).toBe(false);
    expect(t.exposed()).toBe('2 Stars');

    t.inst.startStars(Promise.resolve(gsap)); // a second call in the same instance is ignored (once per instance)
    await flush();
    expect(timeline).not.toHaveBeenCalled();
  });

  it('destroyed while waiting: the wait timer is cleared at once, and there is no late DOM change or animation', async () => {
    const t = renderHeld(4);
    let resolveLate!: (g: typeof gsap) => void;
    t.inst.startStars(new Promise<typeof gsap>((resolve) => (resolveLate = resolve)));
    expect(waitTimerCleared()).toBe(false);
    expect(t.held()).toBe(true);
    const before = t.snapshot();

    t.fixture.destroy();
    expect(waitTimerCleared()).toBe(true); // destroying the component cleared the wait timer immediately, before it could fire
    jest.advanceTimersByTime(STARS_GSAP_WAIT_MS + 500);
    await flush();
    resolveLate(gsap);
    await flush();
    jest.advanceTimersByTime(1000);
    await flush();

    expect(timeline).not.toHaveBeenCalled();
    expect(t.snapshot()).toBe(before); // nothing was written to the destroyed component's DOM
  });
});
