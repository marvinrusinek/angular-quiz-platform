import { swallow } from '@shared/utils/error-logging';

type Gsap = typeof import('gsap').gsap;
type Tween = ReturnType<Gsap['to']>;

/** Initial scale 0.60 to 1 over 2.5 s with an elastic spring (it overshoots 1 and wobbles back, settling gradually), and a 500 ms fade-in. */
export const CELEBRATION_SCALE_FROM = 0.6;
export const CELEBRATION_DURATION = 2.5; // 2.5 s
export const CELEBRATION_EASE = 'elastic.out(1.3, 0.8)';
export const CELEBRATION_FADE_DURATION = 0.5; // 500 ms
export const CELEBRATION_FADE_EASE = 'power1.out';
/** Never keep the image hidden longer than this while GSAP / the picture load; after it the image is just shown. */
export const CELEBRATION_MAX_WAIT_MS = 1500;
const GSAP_WAIT_MS = 800;

/** sessionStorage key: the attempt whose Congratulations image has already been celebrated. Same lifetime as the attempt id itself. */
export const CELEBRATED_ATTEMPT_KEY = 'congratsCelebratedAttempt';

export function hasCelebrated(attemptId: string): boolean {
  try {
    return sessionStorage.getItem(CELEBRATED_ATTEMPT_KEY) === attemptId;
  } catch (err: unknown) {
    swallow('congratulations-celebration.ts#hasCelebrated', err);
    return false;
  }
}

export function markCelebrated(attemptId: string): void {
  try {
    sessionStorage.setItem(CELEBRATED_ATTEMPT_KEY, attemptId);
  } catch (err: unknown) {
    // storage unavailable: the celebration still plays once for this page visit
    swallow('congratulations-celebration.ts#markCelebrated', err);
  }
}

/** Called when the user restarts from the Results page (that path does not mint a new attempt id), so the next passing completion celebrates again. */
export function clearCelebrated(): void {
  try {
    sessionStorage.removeItem(CELEBRATED_ATTEMPT_KEY);
  } catch (err: unknown) {
    swallow('congratulations-celebration.ts#clearCelebrated', err);
  }
}

/**
 * TODO #22: the Congratulations image's celebration (GSAP): scale 0.60 to 1 over 2.5 s with an `elastic.out(1.3, 0.8)` spring (it overshoots 1 and wobbles back, settling gradually), and a 500 ms
 * fade-in over the first part of it, centred. ONLY that one `<img>` is touched.
 *
 * The caller has already decided this attempt should celebrate. While GSAP loads and the picture decodes the image is held at opacity 0 (its box is reserved by the
 * width / height attributes, so there is no layout shift), for at most CELEBRATION_MAX_WAIT_MS; if GSAP is not ready by then, or cannot be loaded, the image is simply
 * shown. The animation starts two frames after the hold so the group's exposed-text fit (which measures client rectangles, transforms included) has run at full size.
 * When it ends nothing is left on the image. Returns a cancel function (kills the tweens and clears the image) for component destruction or a re-created image.
 */
export function celebrateCongratulations(img: HTMLImageElement, gsapPromise: Promise<Gsap | null>, onStart: () => void = () => undefined): () => void {
  let cancelled = false;
  let scaleTween: Tween | null = null;
  let fadeTween: Tween | null = null;
  let gsapRef: Gsap | null = null;

  img.style.opacity = '0';
  img.style.transformOrigin = '50% 50%';

  const frame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));
  const timeout = <T>(ms: number, value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), ms));
  const pictureReady: Promise<void> =
    typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve();

  void Promise.all([
    Promise.race([gsapPromise, timeout<Gsap | null>(Math.min(GSAP_WAIT_MS, CELEBRATION_MAX_WAIT_MS), null)]),
    Promise.race([pictureReady, timeout<void>(CELEBRATION_MAX_WAIT_MS, undefined)]),
    frame().then(frame)
  ]).then(([gsap]) => {
    if (cancelled) return;
    if (!gsap) {
      release(); // GSAP slow or failed: the image is shown as it is
      onStart(); // nothing will play: do not keep the score ring waiting for it (TODO #23)
      return;
    }
    gsapRef = gsap;
    scaleTween = gsap.fromTo(
      img,
      { scale: CELEBRATION_SCALE_FROM },
      {
        scale: 1,
        duration: CELEBRATION_DURATION,
        ease: CELEBRATION_EASE,
        clearProps: 'transform,transformOrigin',
        onComplete: () => {
          scaleTween = null;
        }
      }
    );
    onStart(); // the score ring starts 0.2 s after this (TODO #23)
    fadeTween = gsap.to(img, {
      opacity: 1,
      duration: CELEBRATION_FADE_DURATION,
      ease: CELEBRATION_FADE_EASE,
      clearProps: 'opacity',
      onComplete: () => {
        fadeTween = null;
      }
    });
  });

  function release(): void {
    img.style.opacity = '';
    img.style.transformOrigin = '';
  }

  return () => {
    cancelled = true;
    onStart(); // a cancelled celebration must not keep the ring waiting either
    scaleTween?.kill();
    fadeTween?.kill();
    scaleTween = fadeTween = null;
    if (gsapRef) gsapRef.set(img, { clearProps: 'opacity,transform,transformOrigin' });
    release();
  };
}
