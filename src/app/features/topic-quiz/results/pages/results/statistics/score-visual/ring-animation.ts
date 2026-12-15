import { swallow } from '@shared/utils/error-logging';

type Gsap = typeof import('gsap').gsap;
type Tween = ReturnType<Gsap['fromTo']>;

/** The ring's circumference, 2 * PI * 60: a full dash offset is an empty ring, 0 is a full one. */
export const RING_CIRCUMFERENCE = 377;
export const RING_DURATION = 2; // 2 s
export const RING_EASE = 'power2.inOut';
/** When the Congratulations animation is playing too, the ring starts this long after it begins. */
export const RING_AFTER_CONGRATULATIONS_S = 0.2;
/** The ring is never held empty for longer than this while GSAP loads (or the Congratulations animation is yet to start); after it the final ring is shown. */
export const RING_MAX_WAIT_MS = 2000;
const GSAP_WAIT_MS = 1500;

/** sessionStorage key: the attempt whose ring has already been animated. Same lifetime as the attempt id itself. */
export const RING_ANIMATED_ATTEMPT_KEY = 'ringAnimatedAttempt';

export function hasRingAnimated(attemptId: string): boolean {
  try {
    return sessionStorage.getItem(RING_ANIMATED_ATTEMPT_KEY) === attemptId;
  } catch (err: unknown) {
    swallow('ring-animation.ts#hasRingAnimated', err);
    return false;
  }
}

export function markRingAnimated(attemptId: string): void {
  try {
    sessionStorage.setItem(RING_ANIMATED_ATTEMPT_KEY, attemptId);
  } catch (err: unknown) {
    // storage unavailable: the ring still animates once for this page visit
    swallow('ring-animation.ts#markRingAnimated', err);
  }
}

/** Called when the user restarts from the Results page (that path does not mint a new attempt id), so the next completed attempt animates again. */
export function clearRingAnimated(): void {
  try {
    sessionStorage.removeItem(RING_ANIMATED_ATTEMPT_KEY);
  } catch (err: unknown) {
    swallow('ring-animation.ts#clearRingAnimated', err);
  }
}

/** The dash offset that draws `percentage` of the ring (the existing formula: 377 - 377 * percentage / 100). */
export function ringOffsetFor(percentage: number): number {
  const pct = Math.min(100, Math.max(0, Number.isFinite(percentage) ? percentage : 0));
  return RING_CIRCUMFERENCE - RING_CIRCUMFERENCE * (pct / 100);
}

/**
 * TODO #23: fills the score ring (GSAP) from empty to the final percentage over 2 s with `power2.inOut`, in the ring's existing direction (the same
 * `stroke-dashoffset`, so the existing -90 degree rotation and the existing fill direction are unchanged). ONLY the decorative `<circle>` inside the aria-hidden ring is
 * touched: the number, the exposed "N% Score" text, the SVG and every dimension stay as they are, and Angular is never involved per frame (GSAP writes the style).
 *
 * The caller has already decided this attempt should animate and holds the ring empty. If `startAfter` is given (the Congratulations animation is playing too), the
 * ring starts 0.2 s after that animation begins. If GSAP is not ready within the bound, or cannot be loaded, `onDone(false)` is called at once so the final ring is shown.
 * `onDone(true)` is called when the fill has finished. Returns a cancel function (kills the tween) for component destruction.
 */
export function animateRing(
  ring: SVGElement,
  finalOffset: number,
  gsapPromise: Promise<Gsap | null>,
  startAfter: Promise<void> | null,
  onDone: (animated: boolean) => void,
  /** TODO #24: called on every frame with the EASED progress (0 to 1) of the same tween, so the counters stay in lockstep with the ring. */
  onProgress?: (ratio: number) => void
): () => void {
  let cancelled = false;
  let tween: Tween | null = null;
  let finished = false;
  const finish = (animated: boolean): void => {
    if (finished || cancelled) return;
    finished = true;
    onDone(animated);
  };
  const timeout = <T>(ms: number, value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), ms));

  void Promise.all([
    Promise.race([gsapPromise, timeout<Gsap | null>(GSAP_WAIT_MS, null)]),
    startAfter ? Promise.race([startAfter, timeout<void>(RING_MAX_WAIT_MS, undefined)]) : Promise.resolve()
  ]).then(([gsap]) => {
    if (cancelled) return;
    if (!gsap) {
      finish(false); // GSAP slow or failed: the final ring is shown
      return;
    }
    tween = gsap.fromTo(
      ring,
      { strokeDashoffset: RING_CIRCUMFERENCE },
      {
        strokeDashoffset: finalOffset,
        duration: RING_DURATION,
        ease: RING_EASE,
        delay: startAfter ? RING_AFTER_CONGRATULATIONS_S : 0,
        onUpdate(this: { ratio: number }) {
          onProgress?.(this.ratio);
        },
        onComplete: () => {
          tween = null;
          finish(true);
        }
      }
    );
  });

  return () => {
    cancelled = true;
    tween?.kill();
    tween = null;
  };
}
