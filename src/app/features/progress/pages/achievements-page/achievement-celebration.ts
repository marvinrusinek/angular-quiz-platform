import type { EarnedAchievement } from '@shared/models/achievement.model';
import { swallow } from '@shared/utils/error-logging';

type Gsap = typeof import('gsap').gsap;
type Tween = ReturnType<Gsap['fromTo']>;

/** localStorage: the instant up to which newly earned achievements have already been celebrated on the Achievements page (a watermark, not a second achievement list). */
export const CELEBRATED_UP_TO_KEY = 'celebratedUpTo';
/**
 * The instant this feature shipped (the release). With no watermark yet, an achievement is NEW when it was earned AFTER this instant, however long ago that was: it stays eligible until
 * the player visits the Achievements page. Everything earned before it is history and never celebrates. Set to the release time; it is a constant, no stored state.
 */
export const FEATURE_EPOCH_ISO = '2026-12-19T01:48:00.000Z';

/** The achievements earned AFTER the watermark (or, with none, after the release instant): the ones to celebrate. Pure; reads only the existing earned records. */
export function newlyEarned(
  records: readonly EarnedAchievement[],
  watermarkIso: string | null,
  epochIso: string = FEATURE_EPOCH_ISO
): EarnedAchievement[] {
  const parsed = watermarkIso ? Date.parse(watermarkIso) : NaN;
  const threshold = Number.isFinite(parsed) ? parsed : Date.parse(epochIso);
  return records.filter((r) => Date.parse(r.earnedAt) > threshold);
}

export function readWatermark(): string | null {
  try {
    return localStorage.getItem(CELEBRATED_UP_TO_KEY);
  } catch (err: unknown) {
    swallow('achievement-celebration.ts#readWatermark', err);
    return null;
  }
}

export function writeWatermark(iso: string): void {
  try {
    localStorage.setItem(CELEBRATED_UP_TO_KEY, iso);
  } catch (err: unknown) {
    swallow('achievement-celebration.ts#writeWatermark', err); // storage unavailable: it still celebrates once for this page visit
  }
}

export const CELEBRATION_DURATION = 0.7; // s, short
export const CELEBRATION_SCALE_FROM = 0.85; // subtle
export const CELEBRATION_EASE = 'back.out(1.4)';
const GSAP_WAIT_MS = 800;

/**
 * A short, subtle GSAP entrance for the celebration (scale 0.85 to 1 and fade in over 0.7 s). The caller has already decided to celebrate and handled reduced motion. The element is
 * held at opacity 0 only while GSAP loads (at most 800 ms; if it cannot load the element is simply shown). Nothing is left on the element when it ends. Returns a cancel function
 * (kills the tween and clears the element) for component destruction.
 */
export function celebrateAchievement(el: HTMLElement, gsapPromise: Promise<Gsap | null>): () => void {
  let cancelled = false;
  let tween: Tween | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  el.style.opacity = '0';
  const show = (): void => {
    el.style.opacity = '';
  };
  timer = setTimeout(() => {
    if (!tween) show();
  }, GSAP_WAIT_MS);
  void gsapPromise.then((gsap) => {
    if (cancelled) return;
    if (!gsap) return show();
    tween = gsap.fromTo(
      el,
      { opacity: 0, scale: CELEBRATION_SCALE_FROM },
      { opacity: 1, scale: 1, duration: CELEBRATION_DURATION, ease: CELEBRATION_EASE, clearProps: 'opacity,transform' }
    );
    if (timer) clearTimeout(timer);
  });
  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
    tween?.kill();
    el.style.opacity = '';
    el.style.transform = '';
  };
}
