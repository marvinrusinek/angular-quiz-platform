import { gsap } from 'gsap';

import { revealStars, STAR_DURATION_S, STAR_EASE, STAR_STAGGER_S } from './star-reveal';

const until = async (cond: () => boolean, ms = 5000): Promise<void> => {
  const start = Date.now();
  while (!cond() && Date.now() - start < ms) await new Promise((r) => setTimeout(r, 10));
};

function makeStars(): HTMLElement[] {
  const wrap = document.createElement('div');
  document.body.appendChild(wrap);
  return [1, 2, 3, 4, 5].map((n) => {
    const s = document.createElement('span');
    s.className = 'star';
    s.textContent = '⭐';
    wrap.appendChild(s);
    return s;
  });
}

describe('sequential star reveal (TODO #25)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    gsap.globalTimeline.clear();
    document.body.innerHTML = '';
  });

  it('settings: 150 ms stagger, 350 ms per star, a back-ease bounce', () => {
    expect([STAR_STAGGER_S, STAR_DURATION_S, STAR_EASE]).toEqual([0.15, 0.35, 'back.out(2.2)']);
  });

  it.each([0, 1, 2, 3, 4, 5])('%i earned stars: earned stars start left to right 150 ms apart, the rest fade in together without a bounce', (earned) => {
    const stars = makeStars();
    const fromTo = jest.spyOn(gsap.core.Timeline.prototype, 'fromTo');
    const onStart = jest.fn();
    revealStars(stars, earned, gsap, onStart, jest.fn());
    expect(onStart).toHaveBeenCalledTimes(1);

    const earnedCalls = fromTo.mock.calls.filter((c) => !Array.isArray(c[0]));
    expect(earnedCalls).toHaveLength(earned);
    earnedCalls.forEach((c, i) => {
      expect(c[0]).toBe(stars[i]);
      expect(c[1]).toMatchObject({ opacity: 0, scale: 0.4, rotation: -25 });
      expect(c[2]).toMatchObject({ opacity: 1, scale: 1, rotation: 0, duration: 0.35, ease: 'back.out(2.2)' });
      expect(c[3]).toBeCloseTo(i * 0.15, 6);
    });
    const emptyCalls = fromTo.mock.calls.filter((c) => Array.isArray(c[0]));
    if (earned === 5) {
      expect(emptyCalls).toHaveLength(0);
    } else {
      expect(emptyCalls).toHaveLength(1);
      expect(emptyCalls[0][0]).toEqual(stars.slice(earned)); // all the remaining stars in ONE tween
      expect(emptyCalls[0][2]).toMatchObject({ duration: 0.35, ease: 'power1.out' }); // a fade, no bounce
      expect(emptyCalls[0][3]).toBeCloseTo(earned === 0 ? 0 : (earned - 1) * 0.15 + 0.35, 6); // after the last earned star, or at once for 0
    }
  });

  it('writes the start state at once (hidden, small) so un-hiding never flashes the final stars', () => {
    const stars = makeStars();
    revealStars(stars, 3, gsap, jest.fn(), jest.fn());
    expect(stars[0].style.opacity).toBe('0');
    expect(stars[4].style.opacity).toBe('0');
  });

  it('ends with every inline style cleared (the stylesheet draws the final stars) and reports done once', async () => {
    const stars = makeStars();
    const done = jest.fn();
    revealStars(stars, 2, gsap, jest.fn(), done);
    await until(() => done.mock.calls.length > 0);
    expect(done).toHaveBeenCalledTimes(1);
    for (const s of stars) {
      expect(s.style.opacity).toBe('');
      expect(s.style.transform).toBe('');
      expect(s.style.transition).toBe('');
    }
  });

  it('cancel kills the timeline and leaves the final stars (no inline styles), without reporting done', async () => {
    const stars = makeStars();
    const done = jest.fn();
    const cancel = revealStars(stars, 5, gsap, jest.fn(), done);
    cancel();
    await new Promise((r) => setTimeout(r, 150));
    expect(done).not.toHaveBeenCalled();
    for (const s of stars) expect(s.getAttribute('style') ?? '').not.toContain('opacity');
  });
});
