import { gsap } from 'gsap';

import { isQuizSelectionPath, LOGO_DURATION, LOGO_EASE, LOGO_LATE_OPACITY_FROM, LOGO_LATE_SCALE_FROM, LOGO_SCALE_FROM, playLogoEntrance, warmGsap } from './logo-entrance';

type Gsap = typeof gsap;

const until = async (cond: () => boolean, ms = 3000): Promise<void> => {
  const start = Date.now();
  while (!cond() && Date.now() - start < ms) await new Promise((r) => setTimeout(r, 5));
};

describe('playLogoEntrance (TODO #21)', () => {
  let fromTo: jest.SpyInstance;
  let img: HTMLElement;

  beforeEach(() => {
    fromTo = jest.spyOn(gsap, 'fromTo');
    img = document.createElement('img');
    document.body.appendChild(img);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    gsap.globalTimeline.clear();
    img.remove();
  });

  it('constants: 850 ms, scale 0.85 to 1, power3.inOut (no overshoot, no bounce)', () => {
    expect([LOGO_DURATION, LOGO_SCALE_FROM, LOGO_EASE]).toEqual([0.85, 0.85, 'power3.inOut']);
  });

  it('GSAP ready before the first paint: the full entrance (opacity 0 to 1, scale 0.85 to 1, 850 ms power3.inOut, centred), starting hidden so nothing flashes', async () => {
    playLogoEntrance(img, Promise.resolve(gsap), () => false);
    await Promise.resolve();
    await Promise.resolve(); // the promise has resolved, but no animation frame has run yet
    const opacityRightAfterTheCall = img.style.opacity; // what the very first frame shows
    expect(fromTo).toHaveBeenCalledTimes(1);
    const [target, from, to] = fromTo.mock.calls[0];
    expect(target).toBe(img);
    expect(from).toEqual({ opacity: 0, scale: 0.85, transformOrigin: '50% 50%' });
    expect(to).toMatchObject({ opacity: 1, scale: 1, duration: 0.85, ease: 'power3.inOut', lazy: false, clearProps: 'opacity,transform,transformOrigin' });
    expect(opacityRightAfterTheCall).toBe('0'); // the starting state is inline from the first frame
  });

  it('GSAP arrives after the logo was already painted: the same 850 ms power3.inOut from a gentle start (scale 0.92, opacity 0.7), never 0.85 / 0', async () => {
    playLogoEntrance(img, Promise.resolve(gsap), () => true);
    await until(() => fromTo.mock.calls.length > 0);
    const [, from, to] = fromTo.mock.calls[0];
    expect(from).toEqual({ opacity: LOGO_LATE_OPACITY_FROM, scale: LOGO_LATE_SCALE_FROM, transformOrigin: '50% 50%' });
    expect([LOGO_LATE_OPACITY_FROM, LOGO_LATE_SCALE_FROM]).toEqual([0.7, 0.92]);
    expect(to).toMatchObject({ opacity: 1, scale: 1, duration: 0.85, ease: 'power3.inOut' });
  });

  it('leaves nothing on the image when the entrance ends: no opacity, no transform, not even an identity matrix', async () => {
    playLogoEntrance(img, Promise.resolve(gsap), () => false);
    await until(() => fromTo.mock.calls.length > 0);
    await until(() => !(img.getAttribute('style') ?? '').match(/opacity|transform/), 3000);
    expect(img.getAttribute('style') ?? '').not.toMatch(/opacity|transform|scale|matrix/);
  });

  it('GSAP already loaded (warmed at bootstrap): the entrance starts synchronously, even if the logo counts as painted, so it never shows at full size first', () => {
    playLogoEntrance(img, new Promise<Gsap>(() => undefined), () => true, gsap);
    expect(fromTo).toHaveBeenCalledTimes(1); // no await needed: nothing can be painted in between
    expect(img.style.opacity).toBe('0');
    expect(fromTo.mock.calls[0][1]).toEqual({ opacity: 0, scale: 0.85, transformOrigin: '50% 50%' });
  });

  it('GSAP cannot be loaded: the logo is simply shown, untouched', async () => {
    playLogoEntrance(img, Promise.resolve(null), () => false);
    await new Promise((r) => setTimeout(r, 30));
    expect(fromTo).not.toHaveBeenCalled();
    expect(img.getAttribute('style')).toBeNull();
  });

  it('cancelled before GSAP arrives: nothing starts', async () => {
    let resolve!: (g: Gsap) => void;
    const cancel = playLogoEntrance(img, new Promise<Gsap>((r) => (resolve = r)), () => false);
    cancel();
    resolve(gsap);
    await new Promise((r) => setTimeout(r, 30));
    expect(fromTo).not.toHaveBeenCalled();
    expect(img.getAttribute('style')).toBeNull();
  });

  it('cancelled mid-entrance (component destroyed): the tween is killed and the image is cleared', async () => {
    const cancel = playLogoEntrance(img, Promise.resolve(gsap), () => false);
    await until(() => fromTo.mock.calls.length > 0);
    expect(gsap.getTweensOf(img)).toHaveLength(1);
    cancel();
    expect(gsap.getTweensOf(img)).toHaveLength(0);
    expect(img.getAttribute('style') ?? '').not.toMatch(/opacity|transform/);
  });
});

describe('isQuizSelectionPath (TODO #21)', () => {
  it('is true for the Quiz Selection page only, with or without the GitHub Pages base path', () => {
    for (const [path, base] of [['/', '/'], ['/quiz', '/'], ['/quiz/', '/'], ['/select', '/'], ['/angular-quiz-platform/', '/angular-quiz-platform/'], ['/angular-quiz-platform/quiz', '/angular-quiz-platform/'], ['/angular-quiz-platform', '/angular-quiz-platform/']]) {
      expect(isQuizSelectionPath(path, base)).toBe(true);
    }
    for (const [path, base] of [['/quiz/intro/forms', '/'], ['/quiz/question/forms/1', '/'], ['/interview', '/'], ['/angular-quiz-platform/quiz/intro/forms', '/angular-quiz-platform/'], ['/angular-quiz-platform/interview/history', '/angular-quiz-platform/']]) {
      expect(isQuizSelectionPath(path, base)).toBe(false);
    }
  });
});

describe('warmGsap (TODO #21)', () => {
  const realMatchMedia = window.matchMedia;
  const mock = (reduced: boolean): void => {
    window.matchMedia = ((q: string) => ({ matches: q.includes('prefers-reduced-motion') ? reduced : false, media: q, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
  };
  afterEach(() => {
    window.matchMedia = realMatchMedia;
  });

  it('never throws, with or without motion and without matchMedia', () => {
    mock(false);
    expect(() => warmGsap()).not.toThrow();
    mock(true);
    expect(() => warmGsap()).not.toThrow();
    (window as { matchMedia?: unknown }).matchMedia = undefined;
    expect(() => warmGsap()).not.toThrow();
  });
});
