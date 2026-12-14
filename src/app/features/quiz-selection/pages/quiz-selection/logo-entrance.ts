type Gsap = typeof import('gsap').gsap;
type Tween = ReturnType<Gsap['fromTo']>;

export const LOGO_DURATION = 0.85; // 850 ms
export const LOGO_SCALE_FROM = 0.85;
export const LOGO_EASE = 'power3.inOut'; // eases in and out: no abrupt start or stop, no overshoot
/** When GSAP arrives after the logo was already painted, the entrance starts from this gentler state (a 3 px, 30 % step instead of 0.85 / 0) so there is no abrupt shrink or blink. */
export const LOGO_LATE_SCALE_FROM = 0.92;
export const LOGO_LATE_OPACITY_FROM = 0.7;
const CLEAR = 'opacity,transform,transformOrigin';

/**
 * TODO #21: the header logo's entrance (GSAP), replacing the former CSS `slideUp` on the logo wrapper. Plays once; the caller runs it in the component's first
 * render and calls the returned function on destroy.
 *
 * The animated element is the IMAGE inside the focusable logo wrapper (`.qd-brand__name`, tabindex -1), so the wrapper (the element Narrator moves focus onto, and
 * whose box is its rectangle) is never transformed, not even mid-animation. When the entrance ends nothing is left on the image (no opacity, no transform, not even
 * an identity matrix: see docs/accessibility/header-logo-slogan-theme-toggle-narrator.md).
 *
 * - GSAP is never waited for with the logo hidden. If GSAP is already here before the logo's first paint (`wasPainted()` is still false), the full entrance
 *   runs, from opacity 0 and scale 0.85 (the fade is LCP-safe: the logo is not an LCP candidate, the hero heading is, measured on desktop and phone), so there is
 *   no flash. If GSAP arrives after the logo was already painted, the same 850 ms ease runs from a much gentler start (scale 0.92, opacity 0.7: a 3 px, 30 % step, not
 *   0.85 / 0), because shrinking or blanking a logo that is already on screen would be an abrupt jump or a blink. `warmGsap()` makes that rare: main.ts starts the GSAP chunk loading at bootstrap when the page is Quiz
 *   Selection, in parallel with the app starting up and the route's data loading, and the component reads the loaded module synchronously (`gsapIfLoaded()`),
 *   so GSAP normally starts before the logo's first paint. Awaiting `import()` instead always settles after the first frame, even for a loaded chunk.
 * - If GSAP cannot be loaded (`null`) the logo is simply shown, as it always was.
 */
export function playLogoEntrance(img: HTMLElement, gsapPromise: Promise<Gsap | null>, wasPainted: () => boolean, gsapNow: Gsap | null = null): () => void {
  let cancelled = false;
  let tween: Tween | null = null;
  let gsapRef: Gsap | null = null;

  const start = (gsap: Gsap, late: boolean): void => {
    gsapRef = gsap;
    tween = gsap.fromTo(
      img,
      { opacity: late ? LOGO_LATE_OPACITY_FROM : 0, scale: late ? LOGO_LATE_SCALE_FROM : LOGO_SCALE_FROM, transformOrigin: '50% 50%' },
      {
        opacity: 1,
        scale: 1,
        duration: LOGO_DURATION,
        ease: LOGO_EASE,
        lazy: false, // write the starting state NOW, not on GSAP's next tick: no frame can show the logo at full size before the entrance starts
        clearProps: CLEAR,
        onComplete: () => {
          tween = null;
        }
      }
    );
  };

  if (gsapNow) {
    // GSAP is already loaded (warmGsap): start synchronously, before the browser can paint the logo, so it never shows at full size first
    start(gsapNow, false);
  } else {
    // awaiting import() always takes longer than a frame, so this path normally finds the logo already painted
    void gsapPromise.then((gsap) => {
      if (!gsap || cancelled) return;
      gsapRef = gsap;
      start(gsap, wasPainted()); // already on screen: the gentle version, no abrupt shrink, no blink
    });
  }

  return () => {
    cancelled = true;
    tween?.kill();
    tween = null;
    if (gsapRef) gsapRef.set(img, { clearProps: CLEAR });
  };
}

/**
 * Starts fetching the lazy GSAP chunk (a no-op under prefers-reduced-motion) so it is in the module cache by the time the header renders. Called from main.ts
 * only when the page being opened is Quiz Selection, so no other page pays for it. The component's own
 * `import('gsap')` then resolves at once, before the logo's first paint.
 */
export function warmGsap(): void {
  if (typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  void import('gsap')
    .then((m) => {
      loaded = m.gsap;
    })
    .catch(() => undefined);
}

let loaded: Gsap | null = null;

/** GSAP if the early fetch has finished, else null (read synchronously: awaiting `import()` is too slow to beat the first paint). */
export function gsapIfLoaded(): Gsap | null {
  return loaded;
}

/** True when `pathname` is the Quiz Selection page (`/`, `/quiz` or `/select`, relative to the app's base path). */
export function isQuizSelectionPath(pathname: string, basePath: string): boolean {
  const base = basePath.endsWith('/') ? basePath : basePath + '/';
  const relative = pathname + '/' === base ? '/' : pathname.startsWith(base) ? '/' + pathname.slice(base.length) : pathname;
  return /^\/(quiz|select)?\/?$/.test(relative);
}
