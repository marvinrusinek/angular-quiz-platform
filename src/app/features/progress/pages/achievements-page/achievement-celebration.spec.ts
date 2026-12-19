import { celebrateAchievement, CELEBRATED_UP_TO_KEY, FEATURE_EPOCH_ISO, newlyEarned, readWatermark, writeWatermark } from './achievement-celebration';

const rec = (id: string, iso: string) => ({ id, earnedAt: iso }) as any;
const EPOCH = '2026-12-19T01:48:00.000Z';
const at = (offsetMs: number) => new Date(Date.parse(EPOCH) + offsetMs).toISOString();
const DAY = 24 * 3600 * 1000;

describe('newlyEarned (TODO #78: celebrate NEW achievements only, from the existing earned records)', () => {
  it('after the watermark only: an achievement earned before it is not celebrated again', () => {
    const wm = at(DAY);
    expect(newlyEarned([rec('a', at(DAY - 3_600_000)), rec('b', at(DAY + 1_000))], wm, EPOCH).map((r) => r.id)).toEqual(['b']);
  });
  it('nothing new since the last celebration: nothing to celebrate (a refresh or a later visit does not replay)', () => {
    expect(newlyEarned([rec('a', at(1000))], at(DAY), EPOCH)).toEqual([]);
  });
  it('with no watermark yet: earned AFTER the release stays eligible however long ago (a week later is still new); earned before the release never celebrates', () => {
    const recs = [rec('history', at(-1000)), rec('long-ago-history', at(-30 * DAY)), rec('after', at(1000)), rec('after-a-week-ago', at(2 * DAY))];
    expect(newlyEarned(recs, null, EPOCH).map((r) => r.id)).toEqual(['after', 'after-a-week-ago']);
  });
  it('a malformed watermark behaves like none; nothing earned gives nothing; the default epoch is the release constant', () => {
    expect(newlyEarned([rec('r', at(5000))], 'not a date', EPOCH)).toHaveLength(1);
    expect(newlyEarned([], null, EPOCH)).toEqual([]);
    expect(Date.parse(FEATURE_EPOCH_ISO)).toBe(Date.parse(EPOCH));
  });
});

describe('watermark storage', () => {
  beforeEach(() => localStorage.clear());
  it('round-trips and is absent on a fresh profile', () => {
    expect(readWatermark()).toBeNull();
    writeWatermark('2026-12-18T12:00:00.000Z');
    expect(localStorage.getItem(CELEBRATED_UP_TO_KEY)).toBe('2026-12-18T12:00:00.000Z');
    expect(readWatermark()).toBe('2026-12-18T12:00:00.000Z');
  });
});

describe('celebrateAchievement', () => {
  afterEach(() => jest.useRealTimers());
  const fakeGsap = () => {
    const tween = { kill: jest.fn() };
    const fromTo = jest.fn(() => tween);
    return { gsap: { fromTo } as any, tween, fromTo };
  };

  it('a short, subtle entrance (scale 0.85 to 1 and a fade, 0.7 s) that leaves nothing on the element', async () => {
    const { gsap, fromTo } = fakeGsap();
    const el = document.createElement('div');
    celebrateAchievement(el, Promise.resolve(gsap));
    await Promise.resolve();
    await Promise.resolve();
    expect(fromTo).toHaveBeenCalledTimes(1);
    const [, from, to] = fromTo.mock.calls[0] as unknown as [unknown, any, any];
    expect(from).toEqual({ opacity: 0, scale: 0.85 });
    expect(to).toMatchObject({ opacity: 1, scale: 1, duration: 0.7, clearProps: 'opacity,transform' });
  });

  it('cancel kills the tween and clears the element (component destruction)', async () => {
    const { gsap, tween } = fakeGsap();
    const el = document.createElement('div');
    const cancel = celebrateAchievement(el, Promise.resolve(gsap));
    await Promise.resolve();
    await Promise.resolve();
    cancel();
    expect(tween.kill).toHaveBeenCalled();
    expect(el.style.opacity).toBe('');
  });

  it('if GSAP cannot load the element is just shown (never left hidden)', async () => {
    const el = document.createElement('div');
    celebrateAchievement(el, Promise.resolve(null));
    await Promise.resolve();
    await Promise.resolve();
    expect(el.style.opacity).toBe('');
  });
});
