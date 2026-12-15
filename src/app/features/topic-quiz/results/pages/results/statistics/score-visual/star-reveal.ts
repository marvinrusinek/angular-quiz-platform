type Gsap = typeof import('gsap').gsap;

/** TODO #25 timing: earned stars one after another, left to right. */
export const STAR_STAGGER_S = 0.15;
export const STAR_DURATION_S = 0.35;
export const STAR_EASE = 'back.out(2.2)';
/** The stars are never held invisible for longer than this while GSAP loads. */
export const STARS_GSAP_WAIT_MS = 1500;
const STAR_START = { opacity: 0, scale: 0.4, rotation: -25 };

/**
 * Sequential star reveal (GSAP), decorative stars only. The caller has already decided this attempt animates, holds the stars invisible (visibility, so their boxes and the
 * group's Narrator rectangle stay), and calls this once the ring / counters have actually finished. Each EARNED star pops in (scale up from 0.4, a slight rotation, a back-ease
 * bounce) 150 ms after the previous one, 350 ms each; the remaining EMPTY stars then fade in together (no bounce) to their normal dimmed look. With 0 earned stars all five empty
 * stars fade in. Everything GSAP writes is cleared at the end, so the stars end exactly as the stylesheet draws them. Returns a cancel function (kills the timeline and clears the
 * inline styles, leaving the final stars). `onStart` is called after the start state is written, so the caller can un-hide the stars without a flash of the final state.
 */
export function revealStars(stars: HTMLElement[], earned: number, gsap: Gsap, onStart: () => void, onDone: () => void): () => void {
  const earnedStars = stars.slice(0, Math.max(0, Math.min(earned, stars.length)));
  const emptyStars = stars.slice(earnedStars.length);
  const emptyOpacity = emptyStars.length ? parseFloat(getComputedStyle(emptyStars[0]).opacity) || 0.3 : 0.3;
  const clear = 'opacity,scale,rotation,transform,transition';
  let done = false;
  const finish = (): void => {
    if (done) return;
    done = true;
    onDone();
  };

  const tl = gsap.timeline({ onComplete: finish });
  earnedStars.forEach((star, i) => {
    tl.fromTo(
      star,
      { ...STAR_START, transition: 'none' },
      { opacity: 1, scale: 1, rotation: 0, duration: STAR_DURATION_S, ease: STAR_EASE, clearProps: clear, lazy: false },
      i * STAR_STAGGER_S
    );
  });
  if (emptyStars.length) {
    const at = earnedStars.length ? (earnedStars.length - 1) * STAR_STAGGER_S + STAR_DURATION_S : 0;
    tl.fromTo(
      emptyStars,
      { opacity: 0, transition: 'none' },
      { opacity: emptyOpacity, duration: STAR_DURATION_S, ease: 'power1.out', clearProps: clear, lazy: false },
      at
    );
  }
  onStart();

  return () => {
    done = true;
    tl.kill();
    gsap.set(stars, { clearProps: clear });
  };
}
