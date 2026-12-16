type Gsap = typeof import('gsap').gsap;
type ScrollTriggerPlugin = typeof import('gsap/ScrollTrigger').ScrollTrigger;

/**
 * TODO #66: only on viewports at least 761 px wide AND 521 px high, with no reduced-motion preference. One media query, so a resize or a preference change at runtime
 * (phone to desktop, rotating, the OS setting) switches the effect on or off by itself.
 */
export const PARALLAX_QUERY = '(min-width: 761px) and (min-height: 521px) and (prefers-reduced-motion: no-preference)';
/** How far (px) each decorative layer travels, down, over the hero's scroll: it lags the page, so it reads as sitting behind it. */
// TEMPORARY (visual comparison, TODO #66): 100 / 160 / 60 px; the previous 50 / 80 px was too hard to see.
export const DOT_TRAVEL_PX = 100;
export const RING_TRAVEL_PX = 160;
/** The decorative laptop illustration (not the `.qd-hero__art` wrapper, whose CSS entrance animation owns its transform): it drifts down 60 px relative to the scrolling hero. */
export const LAPTOP_TRAVEL_PX = 60;

/** A decorative layer and how far (px, down) it drifts over the hero's scroll. */
export interface ParallaxLayer {
  el: HTMLElement;
  travel: number;
}

/** The ScrollTrigger plugin, fetched on demand (its own lazy chunk), never as part of the initial bundle. */
export const loadScrollTrigger = (): Promise<ScrollTriggerPlugin | null> =>
  import('gsap/ScrollTrigger').then((m) => m.ScrollTrigger).catch(() => null);

/**
 * Subtle scroll-driven parallax for the Quiz Selection hero: the decorative layers (the dot grid, the soft ring and the laptop illustration: aria-hidden, no text, no controls) drift down by their own distance (see `layers`) while the hero scrolls up under the sticky header. GSAP ScrollTrigger scrubs `y` (a compositor transform) from scroll position 0 to the moment the hero's bottom reaches the
 * bottom of the sticky header (`topOffset`, its height), so the whole travel happens while the hero is still visible; nothing is pinned, and the hero's copy, statistics, laptop and
 * controls are never touched.
 *
 * Safe by construction: nothing is loaded unless the viewport is eligible (ScrollTrigger is fetched only then); if GSAP or ScrollTrigger cannot be loaded the hero simply stays static;
 * leaving the eligible range (a resize, a rotation, reduced motion switched on) reverts every tween and ScrollTrigger and clears the inline transforms; entering it later starts it.
 * The returned function stops everything (destroy / route change): it is safe to call at any time, including while a load is still pending.
 */
export function startHeroParallax(
  hero: HTMLElement,
  layers: ParallaxLayer[],
  gsapPromise: Promise<Gsap | null>,
  loadPlugin: () => Promise<ScrollTriggerPlugin | null> = loadScrollTrigger,
  /** The height of the sticky header the hero scrolls under (read when ScrollTrigger measures, so a taller header is followed). */
  topOffset: () => number = () => 0
): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const query = window.matchMedia(PARALLAX_QUERY);
  let disposed = false;
  let starting = false;
  let context: { revert(): void } | null = null;

  const enable = async (): Promise<void> => {
    if (disposed || starting || context) return;
    starting = true;
    try {
      const [gsap, scrollTrigger] = await Promise.all([gsapPromise, loadPlugin()]);
      // the world may have changed while the chunks loaded: destroyed, or no longer eligible
      if (disposed || !query.matches || context || !gsap || !scrollTrigger) return;
      gsap.registerPlugin(scrollTrigger);
      context = gsap.context(() => {
        const trigger = { trigger: hero, start: 0, end: () => `bottom top+=${Math.round(topOffset())}`, scrub: true, invalidateOnRefresh: true };
        for (const layer of layers) gsap.to(layer.el, { y: layer.travel, ease: 'none', scrollTrigger: { ...trigger } });
      }, hero);
    } finally {
      starting = false;
    }
  };

  const disable = (): void => {
    context?.revert(); // kills the tweens and their ScrollTriggers and clears the inline styles they wrote
    context = null;
  };

  const onChange = (): void => {
    if (query.matches) void enable();
    else disable();
  };
  query.addEventListener('change', onChange);
  if (query.matches) void enable();

  return () => {
    disposed = true;
    query.removeEventListener('change', onChange);
    disable();
  };
}
