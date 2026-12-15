import { gsap } from 'gsap';

import {
  RING_AFTER_CONGRATULATIONS_S,
  RING_ANIMATED_ATTEMPT_KEY,
  RING_CIRCUMFERENCE,
  RING_DURATION,
  RING_EASE,
  animateRing,
  clearRingAnimated,
  hasRingAnimated,
  markRingAnimated,
  ringOffsetFor
} from './ring-animation';

type Gsap = typeof gsap;

const until = async (cond: () => boolean, ms = 4000): Promise<void> => {
  const start = Date.now();
  while (!cond() && Date.now() - start < ms) await new Promise((r) => setTimeout(r, 5));
};

describe('score ring animation (TODO #23)', () => {
  let ring: SVGCircleElement;
  let fromTo: jest.SpyInstance;

  beforeEach(() => {
    ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    document.body.appendChild(ring);
    fromTo = jest.spyOn(gsap, 'fromTo');
    sessionStorage.clear();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    gsap.globalTimeline.clear();
    ring.remove();
  });

  it('settings: 2 s, power2.inOut, 0.2 s after the Congratulations animation, the existing circumference 377', () => {
    expect([RING_DURATION, RING_EASE, RING_AFTER_CONGRATULATIONS_S, RING_CIRCUMFERENCE]).toEqual([2, 'power2.inOut', 0.2, 377]);
  });

  it.each([
    [0, 377],
    [29, 377 - 377 * 0.29],
    [50, 188.5],
    [100, 0]
  ])('the final dash offset for %i %% is the existing formula (%d)', (pct, expected) => {
    expect(ringOffsetFor(pct)).toBeCloseTo(expected, 6);
  });

  it('clamps and tolerates bad input (never a ring outside 0-100 %)', () => {
    expect(ringOffsetFor(-5)).toBe(377);
    expect(ringOffsetFor(250)).toBe(0);
    expect(ringOffsetFor(NaN)).toBe(377);
  });

  it('fills from empty to the final offset on the ring only, with no delay when the Congratulations animation is not playing', async () => {
    const done = jest.fn();
    animateRing(ring, ringOffsetFor(50), Promise.resolve(gsap), null, done);
    await until(() => fromTo.mock.calls.length > 0);
    expect(fromTo).toHaveBeenCalledTimes(1);
    expect(fromTo.mock.calls[0][0]).toBe(ring);
    expect(fromTo.mock.calls[0][1]).toEqual({ strokeDashoffset: 377 });
    expect(fromTo.mock.calls[0][2]).toMatchObject({ strokeDashoffset: 188.5, duration: 2, ease: 'power2.inOut', delay: 0 });
    expect(done).not.toHaveBeenCalled(); // not before it has filled
  });

  it('reports the EASED progress of the same tween on every frame (TODO #24: the counters follow it), ending at exactly 1', async () => {
    const seen: number[] = [];
    const done = jest.fn();
    jest.spyOn(gsap, 'fromTo').mockRestore();
    animateRing(ring, ringOffsetFor(50), Promise.resolve(gsap), null, done, (r) => seen.push(r));
    await until(() => done.mock.calls.length > 0, 6000);
    expect(done).toHaveBeenCalledWith(true);
    expect(seen.length).toBeGreaterThan(5);
    expect(seen[seen.length - 1]).toBe(1);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0);
    expect([...seen].sort((x, y) => x - y)).toEqual(seen); // monotonic
  }, 10000);

  it('waits for the Congratulations animation to begin, then starts 0.2 s later', async () => {
    let begin!: () => void;
    const gate = new Promise<void>((resolve) => (begin = resolve));
    animateRing(ring, ringOffsetFor(80), Promise.resolve(gsap), gate, jest.fn());
    await new Promise((r) => setTimeout(r, 120));
    expect(fromTo).not.toHaveBeenCalled(); // the Congratulations animation has not begun
    begin();
    await until(() => fromTo.mock.calls.length > 0);
    expect(fromTo.mock.calls[0][2]).toMatchObject({ delay: 0.2 });
  });

  it('never waits forever for the Congratulations animation: after the bound the ring starts anyway', async () => {
    jest.useFakeTimers();
    try {
      animateRing(ring, ringOffsetFor(80), Promise.resolve(gsap), new Promise<void>(() => undefined), jest.fn());
      await jest.advanceTimersByTimeAsync(2100);
      expect(fromTo).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('reports done(true) when the fill finishes, with the final offset left on the ring', async () => {
    const done = jest.fn();
    animateRing(ring, ringOffsetFor(100), Promise.resolve(gsap), null, done);
    await until(() => fromTo.mock.calls.length > 0);
    (fromTo.mock.calls[0][2] as { onComplete: () => void }).onComplete();
    expect(done).toHaveBeenCalledWith(true);
    await until(() => ring.style.strokeDashoffset === '0' || ring.getAttribute('style')?.includes('stroke-dashoffset: 0') === true, 4500);
  });

  it('GSAP cannot be loaded: done(false) at once, so the final ring is shown', async () => {
    const done = jest.fn();
    animateRing(ring, ringOffsetFor(50), Promise.resolve(null), null, done);
    await until(() => done.mock.calls.length > 0);
    expect(done).toHaveBeenCalledWith(false);
    expect(fromTo).not.toHaveBeenCalled();
  });

  it('cancelled (component destroyed): nothing starts, or the running tween is killed, and done is never called', async () => {
    const done = jest.fn();
    const cancel = animateRing(ring, ringOffsetFor(50), Promise.resolve(gsap), null, done);
    cancel();
    await new Promise((r) => setTimeout(r, 60));
    expect(fromTo).not.toHaveBeenCalled();

    const cancel2 = animateRing(ring, ringOffsetFor(50), Promise.resolve(gsap), null, done);
    await until(() => fromTo.mock.calls.length > 0);
    expect(gsap.getTweensOf(ring).length).toBeGreaterThan(0);
    cancel2();
    expect(gsap.getTweensOf(ring)).toHaveLength(0);
    expect(done).not.toHaveBeenCalled();
  });

  it('remembers the animated attempt in sessionStorage: refresh-safe, per attempt, clearable for a restart from Results', () => {
    expect(hasRingAnimated('att_1')).toBe(false);
    markRingAnimated('att_1');
    expect(sessionStorage.getItem(RING_ANIMATED_ATTEMPT_KEY)).toBe('att_1');
    expect(hasRingAnimated('att_1')).toBe(true);
    expect(hasRingAnimated('att_2')).toBe(false); // a retake with a new attempt id animates again
    clearRingAnimated(); // a restart from the Results page keeps the attempt id
    expect(hasRingAnimated('att_1')).toBe(false);
  });

  it('survives unavailable storage', () => {
    for (const m of ['getItem', 'setItem', 'removeItem'] as const) {
      jest.spyOn(Storage.prototype, m).mockImplementation(() => {
        throw new Error('blocked');
      });
    }
    expect(hasRingAnimated('x')).toBe(false);
    expect(() => markRingAnimated('x')).not.toThrow();
    expect(() => clearRingAnimated()).not.toThrow();
  });
});
