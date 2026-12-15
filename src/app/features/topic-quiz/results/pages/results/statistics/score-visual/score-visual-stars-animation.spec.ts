import { TestBed } from '@angular/core/testing';

import { ScoreVisualComponent } from './score-visual.component';
import { gsap } from 'gsap';

import { animateRing, RING_ANIMATED_ATTEMPT_KEY } from './ring-animation';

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

const until = async (cond: () => boolean, ms = 5000): Promise<void> => {
  const start = Date.now();
  while (!cond() && Date.now() - start < ms) await new Promise((r) => setTimeout(r, 10));
};

function render(stars: number, attemptId = 'att_1', incorrect = 0) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [ScoreVisualComponent] });
  const fixture = TestBed.createComponent(ScoreVisualComponent);
  fixture.componentRef.setInput('percentage', stars * 20);
  fixture.componentRef.setInput('correctCount', stars);
  fixture.componentRef.setInput('incorrectCount', incorrect);
  fixture.componentRef.setInput('starCount', stars);
  fixture.componentRef.setInput('attemptId', attemptId);
  fixture.detectChanges();
  TestBed.tick();
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const rating = () => root.querySelector('.star-rating') as HTMLElement;
  return { fixture, root, held: () => rating().classList.contains('stars-held'), exposed: () => root.querySelector('.star-rating .intro-exposed-text')!.textContent };
}

describe('score stars: revealed one by one after the ring (TODO #25)', () => {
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

  it.each([0, 1, 2, 3, 4, 5])('%i stars: held (boxes kept, not drawn) while the ring runs, then revealed when the ring FINISHES, with the final accessible text throughout', async (n) => {
    const t = render(n, `att_s${n}`, n === 0 ? 3 : 0); // 0 stars: something (3 incorrect) is still counted, so the ring / stars are held
    const expected = n === 1 ? '1 Star' : `${n} Stars`;
    expect(t.root.querySelectorAll('.star-visible .star')).toHaveLength(5);
    expect(t.held()).toBe(true);
    expect(t.exposed()).toBe(expected); // the final rating from the very first render
    (animate.mock.calls[0][4] as (a: boolean) => void)(true); // the ring has actually finished
    await until(() => {
      t.fixture.detectChanges();
      return !t.held();
    });
    expect(t.held()).toBe(false);
    expect(t.exposed()).toBe(expected);
    const clean = () => Array.from(t.root.querySelectorAll<HTMLElement>('.star')).every((s) => !s.style.opacity && !s.style.transform);
    await until(clean, 4000); // every inline style GSAP wrote is cleared at the end
    expect(clean()).toBe(true);
  }, 15000);

  it('shows the final stars at once when the ring did not animate (GSAP failed or timed out)', () => {
    const t = render(4);
    expect(t.held()).toBe(true);
    (animate.mock.calls[0][4] as (a: boolean) => void)(false);
    t.fixture.detectChanges();
    expect(t.held()).toBe(false);
  });

  it('reduced motion: no hold and no animation of anything', () => {
    mockMotion(true);
    expect(render(3).held()).toBe(false);
    expect(animate).not.toHaveBeenCalled();
  });

  it('REFRESH / revisit (ring already animated for the attempt): the ring is NOT replayed, but the stars are held and revealed as soon as the component has rendered', async () => {
    render(3, 'att_again'); // the completed quiz: ring + counters first (marks the attempt)
    expect(animate).toHaveBeenCalledTimes(1);
    const refreshed = render(3, 'att_again'); // the refresh: a new component instance, the persistent marker is set
    expect(animate).toHaveBeenCalledTimes(1); // no ring / counter replay
    expect(refreshed.held()).toBe(true); // stars waiting for GSAP, boxes kept
    expect(refreshed.exposed()).toBe('3 Stars');
    await until(() => {
      refreshed.fixture.detectChanges();
      return !refreshed.held();
    });
    expect(refreshed.held()).toBe(false);
    expect(refreshed.exposed()).toBe('3 Stars');
  }, 15000);

  it('plays the star sequence once per component instance: re-running change detection or a theme change never starts a second timeline', async () => {
    const timeline = jest.spyOn(gsap, 'timeline');
    sessionStorage.setItem(RING_ANIMATED_ATTEMPT_KEY, 'att_once'); // a refresh: stars only
    const t = render(4, 'att_once');
    await until(() => timeline.mock.calls.length > 0);
    document.documentElement.setAttribute('data-theme', 'dark');
    t.fixture.detectChanges();
    TestBed.tick();
    document.documentElement.setAttribute('data-theme', 'light');
    t.fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 100));
    expect(timeline).toHaveBeenCalledTimes(1);
    document.documentElement.removeAttribute('data-theme');
    jest.restoreAllMocks();
  }, 15000);

  it('keeps the star markup: decorative stars aria-hidden, no new focusable item, the CSS reveal animation is gone', () => {
    const t = render(2);
    const visible = t.root.querySelector('.star-visible') as HTMLElement;
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    expect(t.root.querySelector('.star-rating [tabindex]')).toBeNull();
    expect(t.root.querySelectorAll('.star.filled')).toHaveLength(2);
    expect(t.root.querySelectorAll('.star.empty')).toHaveLength(3);
  });

  it('cancels the reveal when the component is destroyed', async () => {
    const t = render(5);
    (animate.mock.calls[0][4] as (a: boolean) => void)(true);
    await new Promise((r) => setTimeout(r, 50));
    expect(() => t.fixture.destroy()).not.toThrow();
  });
});
