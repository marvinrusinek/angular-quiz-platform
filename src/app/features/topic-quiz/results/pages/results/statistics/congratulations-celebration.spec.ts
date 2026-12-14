import { gsap } from 'gsap';

import {
  CELEBRATED_ATTEMPT_KEY,
  CELEBRATION_DURATION,
  CELEBRATION_EASE,
  CELEBRATION_FADE_DURATION,
  CELEBRATION_SCALE_FROM,
  celebrateCongratulations,
  clearCelebrated,
  hasCelebrated,
  markCelebrated
} from './congratulations-celebration';

type Gsap = typeof gsap;

const until = async (cond: () => boolean, ms = 3000): Promise<void> => {
  const start = Date.now();
  while (!cond() && Date.now() - start < ms) await new Promise((r) => setTimeout(r, 5));
};

describe('congratulations celebration (TODO #22)', () => {
  let img: HTMLImageElement;
  let fromTo: jest.SpyInstance;
  let to: jest.SpyInstance;

  beforeEach(() => {
    img = document.createElement('img');
    document.body.appendChild(img);
    fromTo = jest.spyOn(gsap, 'fromTo');
    to = jest.spyOn(gsap, 'to');
    sessionStorage.clear();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    gsap.globalTimeline.clear();
    img.remove();
  });

  it('is initial scale 0.60 to 1 over 2.5 s with elastic.out(1.3, 0.8) (it overshoots 1 and settles exactly at 1), a 500 ms fade, centred', () => {
    expect([CELEBRATION_SCALE_FROM, CELEBRATION_DURATION, CELEBRATION_EASE, CELEBRATION_FADE_DURATION]).toEqual([0.6, 2.5, 'elastic.out(1.3, 0.8)', 0.5]);
    const ease = gsap.parseEase(CELEBRATION_EASE);
    let peak = 0;
    for (let t = 0; t <= 1; t += 0.005) peak = Math.max(peak, CELEBRATION_SCALE_FROM + (1 - CELEBRATION_SCALE_FROM) * ease(t));
    expect(peak).toBeGreaterThan(1.02); // an overshoot above the final size (about 1.035)...
    expect(peak).toBeLessThan(1.4); // ...that stays within the room reserved for it (see the stylesheet)
    expect(ease(1)).toBe(1); // it ends exactly at scale 1
  });

  it('holds the image at opacity 0 at once (no flash), then plays the scale and the fade on that one image', async () => {
    celebrateCongratulations(img, Promise.resolve(gsap));
    expect(img.style.opacity).toBe('0');
    expect(img.style.transformOrigin).toBe('50% 50%');
    await until(() => fromTo.mock.calls.length > 0 && to.mock.calls.length > 0);
    expect(fromTo.mock.calls[0][0]).toBe(img);
    expect(fromTo.mock.calls[0][1]).toEqual({ scale: 0.6 });
    expect(fromTo.mock.calls[0][2]).toMatchObject({ scale: 1, duration: 2.5, ease: 'elastic.out(1.3, 0.8)', clearProps: 'transform,transformOrigin' });
    expect(to.mock.calls[0][0]).toBe(img);
    expect(to.mock.calls[0][1]).toMatchObject({ opacity: 1, duration: 0.5, ease: 'power1.out', clearProps: 'opacity' });
  });

  it('leaves nothing on the image when it ends', async () => {
    celebrateCongratulations(img, Promise.resolve(gsap));
    await until(() => fromTo.mock.calls.length > 0);
    await until(() => !(img.getAttribute('style') ?? '').match(/opacity|transform|scale|matrix/), 3500);
    expect(img.getAttribute('style') ?? '').not.toMatch(/opacity|transform|scale|matrix/);
  });

  it('GSAP cannot be loaded: the image is shown as it is (no hidden image left behind)', async () => {
    celebrateCongratulations(img, Promise.resolve(null));
    await until(() => img.style.opacity === '');
    expect(img.getAttribute('style') ?? '').not.toMatch(/opacity|transform/);
    expect(fromTo).not.toHaveBeenCalled();
  });

  it('GSAP never arrives: after the bounded wait the image is shown, never hidden for good', async () => {
    jest.useFakeTimers();
    try {
      celebrateCongratulations(img, new Promise<Gsap | null>(() => undefined));
      expect(img.style.opacity).toBe('0');
      await jest.advanceTimersByTimeAsync(900); // GSAP_WAIT 800 ms + the two frames
      expect(img.style.opacity).toBe('');
      expect(fromTo).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('cancelled before it plays (component destroyed): nothing starts and the image is cleared', async () => {
    const cancel = celebrateCongratulations(img, Promise.resolve(gsap));
    cancel();
    await new Promise((r) => setTimeout(r, 80));
    expect(fromTo).not.toHaveBeenCalled();
    expect(img.getAttribute('style') ?? '').not.toMatch(/opacity|transform/);
  });

  it('cancelled mid-animation: the tweens are killed and the image is cleared', async () => {
    const cancel = celebrateCongratulations(img, Promise.resolve(gsap));
    await until(() => fromTo.mock.calls.length > 0);
    expect(gsap.getTweensOf(img).length).toBeGreaterThan(0);
    cancel();
    expect(gsap.getTweensOf(img)).toHaveLength(0);
    expect(img.getAttribute('style') ?? '').not.toMatch(/opacity|transform/);
  });

  it('remembers the celebrated attempt in sessionStorage: refresh-safe, per attempt, clearable for a restart from Results', () => {
    expect(hasCelebrated('att_1')).toBe(false);
    markCelebrated('att_1');
    expect(sessionStorage.getItem(CELEBRATED_ATTEMPT_KEY)).toBe('att_1');
    expect(hasCelebrated('att_1')).toBe(true);
    expect(hasCelebrated('att_2')).toBe(false); // a new attempt (a retake) celebrates again
    clearCelebrated(); // restart from the Results page keeps the attempt id: forget it
    expect(hasCelebrated('att_1')).toBe(false);
  });

  it('survives unavailable storage', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(hasCelebrated('x')).toBe(false);
    expect(() => markCelebrated('x')).not.toThrow();
    expect(() => clearCelebrated()).not.toThrow();
  });
});
