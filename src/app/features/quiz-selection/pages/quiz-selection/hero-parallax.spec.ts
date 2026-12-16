import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { DOT_TRAVEL_PX, LAPTOP_TRAVEL_PX, PARALLAX_QUERY, RING_TRAVEL_PX, startHeroParallax } from './hero-parallax';

type Listener = () => void;

/** A controllable matchMedia: `set(true/false)` flips the match and fires the change listeners, like a resize or an OS setting change. */
function mockMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<Listener>();
  const queries: string[] = [];
  const mql = {
    get matches() {
      return matches;
    },
    media: '',
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
    addListener: () => undefined,
    removeListener: () => undefined,
    onchange: null,
    dispatchEvent: () => false
  };
  window.matchMedia = ((q: string) => {
    queries.push(q);
    return mql;
  }) as unknown as typeof window.matchMedia;
  return {
    queries,
    listenerCount: () => listeners.size,
    set: (v: boolean) => {
      matches = v;
      listeners.forEach((l) => l());
    }
  };
}

const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
};

describe('hero parallax (TODO #66)', () => {
  const realMatchMedia = window.matchMedia;
  let hero: HTMLElement;
  let dots: HTMLElement;
  let ring: HTMLElement;
  let laptop: HTMLElement;
  /** The three decorative layers, with the approved distances (the production wiring is in the component). */
  const layers = () => [
    { el: dots, travel: DOT_TRAVEL_PX },
    { el: ring, travel: RING_TRAVEL_PX },
    { el: laptop, travel: LAPTOP_TRAVEL_PX }
  ];
  let loadPlugin: jest.Mock;

  beforeEach(() => {
    document.body.innerHTML = '<section class="hero"><span class="dots"></span><span class="ring"></span><div class="art"><div class="laptop"></div></div></section>';
    hero = document.querySelector('.hero') as HTMLElement;
    dots = document.querySelector('.dots') as HTMLElement;
    ring = document.querySelector('.ring') as HTMLElement;
    laptop = document.querySelector('.laptop') as HTMLElement;
    loadPlugin = jest.fn(() => Promise.resolve(ScrollTrigger));
  });
  afterEach(() => {
    ScrollTrigger.getAll().forEach((t) => t.kill());
    gsap.globalTimeline.clear();
    window.matchMedia = realMatchMedia;
    document.body.innerHTML = '';
  });

  it('is eligible only at 761 px wide or more AND 521 px high or more AND with no reduced-motion preference (one media query)', () => {
    expect(PARALLAX_QUERY).toBe('(min-width: 761px) and (min-height: 521px) and (prefers-reduced-motion: no-preference)');
    expect([DOT_TRAVEL_PX, RING_TRAVEL_PX, LAPTOP_TRAVEL_PX]).toEqual([100, 160, 60]); // the approved distances
  });

  it('an ineligible viewport (phone, short, reduced motion): nothing is loaded and nothing is created, but it listens for the viewport becoming eligible', async () => {
    const media = mockMedia(false);
    const stop = startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin);
    await settle();
    expect(media.queries).toContain(PARALLAX_QUERY);
    expect(loadPlugin).not.toHaveBeenCalled(); // ScrollTrigger is not even fetched
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(media.listenerCount()).toBe(1);
    stop();
    expect(media.listenerCount()).toBe(0);
  });

  it('an eligible viewport: ScrollTrigger is fetched once and scrubs the dot grid by 100 px, the ring by 160 px and the laptop by 60 px, from scroll 0 until the hero bottom reaches the bottom of the sticky header, with no pinning', async () => {
    mockMedia(true);
    startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin);
    await settle();
    expect(loadPlugin).toHaveBeenCalledTimes(1);
    const triggers = ScrollTrigger.getAll();
    expect(triggers).toHaveLength(3);
    for (const t of triggers) {
      expect(t.trigger).toBe(hero);
      expect(t.vars.start).toBe(0);
      expect((t.vars.end as () => string)()).toBe('bottom top+=0');
      expect(t.vars.scrub).toBe(true);
      expect(t.vars.pin).toBeUndefined();
    }
    expect(gsap.getTweensOf(dots)[0].vars.y).toBe(100);
    expect(gsap.getTweensOf(ring)[0].vars.y).toBe(160);
    expect(gsap.getTweensOf(laptop)[0].vars.y).toBe(60);
    // the laptop's WRAPPER (which owns the CSS entrance animation's transform) is never targeted
    expect(gsap.getTweensOf(document.querySelector('.art'))).toHaveLength(0);
    expect(gsap.getTweensOf(dots)[0].vars.ease).toBe('none');
    // only the two decorative layers are targeted: never the hero itself
    expect(gsap.getTweensOf(hero)).toHaveLength(0);
  });

  it('the end follows the sticky header height it is given (read when measuring)', async () => {
    mockMedia(true);
    let h = 75;
    startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin, () => h);
    await settle();
    const end = ScrollTrigger.getAll()[0].vars.end as () => string;
    expect(end()).toBe('bottom top+=75');
    h = 117; // the header grew (the thanks line)
    expect(end()).toBe('bottom top+=117');
  });

  it('the initial appearance is unchanged: before any scroll the layers sit at y 0 (and the ring keeps its own CSS centring, since GSAP never reads a CSS transform)', async () => {
    mockMedia(true);
    ring.style.transform = ''; // the stylesheet centres the ring with a margin, so there is no transform for GSAP to replace
    startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin);
    await settle();
    expect(gsap.getProperty(dots, 'y')).toBe(0);
    expect(gsap.getProperty(ring, 'y')).toBe(0);
    expect(gsap.getProperty(laptop, 'y')).toBe(0);
  });

  it('stopping (component destroyed / route change) kills every tween and ScrollTrigger and clears the inline styles', async () => {
    mockMedia(true);
    const stop = startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin);
    await settle();
    expect(ScrollTrigger.getAll()).toHaveLength(3);
    ScrollTrigger.getAll()[0].animation?.progress(0.5);
    stop();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(gsap.getTweensOf(dots)).toHaveLength(0);
    expect(gsap.getTweensOf(ring)).toHaveLength(0);
    expect(gsap.getTweensOf(laptop)).toHaveLength(0);
    for (const el of [dots, ring, laptop]) expect(el.getAttribute('style') ?? '').not.toContain('translate');
  });

  it('stopped while the chunks are still loading: nothing is created afterwards', async () => {
    mockMedia(true);
    let resolvePlugin!: (p: typeof ScrollTrigger) => void;
    const slow = jest.fn(() => new Promise<typeof ScrollTrigger>((r) => (resolvePlugin = r)));
    const stop = startHeroParallax(hero, layers(), Promise.resolve(gsap), slow);
    await settle();
    stop();
    resolvePlugin(ScrollTrigger);
    await settle();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(gsap.getTweensOf(dots)).toHaveLength(0);
  });

  it('GSAP or ScrollTrigger cannot be loaded: nothing happens, no error, the hero stays static', async () => {
    mockMedia(true);
    const noGsap = startHeroParallax(hero, layers(), Promise.resolve(null), loadPlugin);
    await settle();
    noGsap();
    const noPlugin = startHeroParallax(hero, layers(), Promise.resolve(gsap), jest.fn(() => Promise.resolve(null)));
    await settle();
    noPlugin();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(dots.getAttribute('style')).toBeNull();
    expect(ring.getAttribute('style')).toBeNull();
  });

  it('a resize or preference change at runtime: leaving the eligible range reverts everything, re-entering it starts again (the plugin is fetched once per start, not while it is running)', async () => {
    const media = mockMedia(true);
    const stop = startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin);
    await settle();
    expect(ScrollTrigger.getAll()).toHaveLength(3);

    media.set(false); // rotated to a short viewport / reduced motion switched on / shrunk to a phone
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(dots.getAttribute('style') ?? '').not.toContain('translate');

    media.set(true);
    await settle();
    expect(ScrollTrigger.getAll()).toHaveLength(3);
    media.set(true); // a repeated event while running creates nothing extra
    await settle();
    expect(ScrollTrigger.getAll()).toHaveLength(3);
    stop();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(media.listenerCount()).toBe(0);
  });

  it('starts from a phone-sized viewport that later becomes eligible, fetching ScrollTrigger only then', async () => {
    const media = mockMedia(false);
    const stop = startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin);
    await settle();
    expect(loadPlugin).not.toHaveBeenCalled();
    media.set(true);
    await settle();
    expect(loadPlugin).toHaveBeenCalledTimes(1);
    expect(ScrollTrigger.getAll()).toHaveLength(3);
    stop();
  });

  it('without matchMedia it does nothing and returns a safe stop function', () => {
    (window as unknown as { matchMedia?: unknown }).matchMedia = undefined;
    const stop = startHeroParallax(hero, layers(), Promise.resolve(gsap), loadPlugin);
    expect(() => stop()).not.toThrow();
    expect(loadPlugin).not.toHaveBeenCalled();
  });

  it('works with any set of layers (a hero without the laptop drifts only the two background layers)', async () => {
    mockMedia(true);
    const stop = startHeroParallax(hero, layers().slice(0, 2), Promise.resolve(gsap), loadPlugin);
    await settle();
    expect(ScrollTrigger.getAll()).toHaveLength(2);
    expect(gsap.getTweensOf(laptop)).toHaveLength(0);
    stop();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });
});
