import {
  afterNextRender,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  untracked
} from '@angular/core';

/**
 * Animates the host element's text from 0 up to a target number on first render, and from the number it currently shows to a new
 * target whenever the target changes later (for example when the API answers with different counts than the bundled seed).
 * Subtle by design: ~0.8s ease-out, and `prefers-reduced-motion` users see the value immediately, with no animation.
 *
 * Usage: <span [aqpCountUp]="quizStats().quizCount" countUpFollows=".stat"></span>
 * The directive owns the element's text content while animating.
 *
 * - First run: waits for `countUpFollows`' entrance animation (see below) plus `countUpDelay`, then counts 0 -> target.
 * - Later changes: no delay; counts from the shown value to the new target. A change that rounds to the same number does nothing,
 *   so nothing restarts for an unchanged value.
 * - A target of 0 or less is shown at once (nothing to count), and a later positive target still animates from there.
 * - A pending timer or animation frame is cancelled when the target changes and when the host is destroyed.
 */
@Directive({
  selector: '[aqpCountUp]',
  standalone: true
})
export class CountUpDirective {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The value to count up to. */
  readonly aqpCountUp = input.required<number>();
  /** Animation duration in milliseconds. */
  readonly countUpDuration = input(800);
  /** Extra delay before the FIRST count starts, on top of any entrance animation it follows. */
  readonly countUpDelay = input(0);
  /**
   * CSS selector of an ancestor whose entrance animation this counter should follow: the first count starts after that ancestor's CSS
   * `animation-delay`, so the number counts while its block fades in instead of finishing while it is still invisible. The CSS stays
   * the only place the delay is written down. No match, or an ancestor with no running animation, means no extra wait.
   */
  readonly countUpFollows = input<string | null>(null);

  /** The number currently on screen (what a change counts FROM). */
  private shown = 0;
  /** The last rounded target acted on, so an unchanged value never restarts anything. */
  private lastTarget: number | null = null;
  /** True once the first render has happened (DOM and window are safe to use from then on). */
  private rendered = false;
  private destroyed = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private frame: number | null = null;

  constructor() {
    // afterNextRender only runs in the browser, so DOM/window APIs are safe here.
    // Two phases: every counter's style READ (earlyRead) runs before any counter's WRITE. Reading after a write (the old order: `show(0)` then
    // getComputedStyle) forced a synchronous style recalculation for each counter during the first render.
    afterNextRender({
      earlyRead: () => this.readFirstWait(),
      write: (wait) => {
        this.rendered = true;
        this.run(this.target(), true, wait);
      }
    });

    // Later changes of the target (asynchronously arriving statistics). The first run above reads the latest value itself.
    effect(() => {
      const target = this.target();
      if (!this.rendered) return;
      untracked(() => this.run(target, false));
    });

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.cancel();
    });
  }

  private target(): number {
    return Math.round(this.aqpCountUp() ?? 0);
  }

  /**
   * The wait before the FIRST count (the followed entrance animation's CSS delay plus `countUpDelay`), computed in the read phase so that
   * `getComputedStyle` never follows a DOM write. 0 when nothing will animate (reduced motion, or nothing to count), exactly as `run` decides.
   */
  private readFirstWait(): number {
    if (this.prefersReducedMotion() || this.target() <= 0) return 0;
    return this.entranceDelayMs() + this.countUpDelay();
  }

  private prefersReducedMotion(): boolean {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true
    );
  }

  private run(target: number, first: boolean, firstWait?: number): void {
    if (this.destroyed) return;
    if (!first && target === this.lastTarget) return;
    this.lastTarget = target;
    this.cancel();

    const node = this.el.nativeElement;

    if (this.prefersReducedMotion() || target <= 0) {
      this.show(target);
      return;
    }

    const from = first ? 0 : this.shown;
    if (from === target) return;

    // The wait was READ before this write (see the constructor); a first run that did not come through the read phase computes it here, still
    // before the write.
    const wait = first ? (firstWait ?? this.entranceDelayMs() + this.countUpDelay()) : 0;

    // Show the starting number while waiting for this cell's turn.
    if (first) this.show(0);
    if (wait > 0) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.animate(node, from, target);
      }, wait);
    } else {
      this.animate(node, from, target);
    }
  }

  private animate(node: HTMLElement, from: number, target: number): void {
    const duration = this.countUpDuration();
    const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

    // Anchor `start` to the FIRST rAF timestamp, not performance.now(): the
    // frame timestamp passed to rAF can predate a performance.now() taken just
    // before requesting the frame, which made the first frame's progress go
    // slightly negative → easeOutCubic(<0) < 0 → a one-frame NEGATIVE number
    // before the count-up. Using the same clock (and clamping) keeps progress
    // in [0, 1], so the value is always between `from` and `target`.
    let start: number | null = null;
    const tick = (now: number): void => {
      this.frame = null;
      if (this.destroyed) return;
      if (start === null) start = now;
      const progress = Math.max(0, Math.min(1, (now - start) / duration));
      this.show(Math.round(from + (target - from) * easeOutCubic(progress)));
      if (progress < 1) {
        this.frame = requestAnimationFrame(tick);
      } else {
        this.show(target);
        // A little scale-bounce as the number lands (restarted if it lands again after a later change).
        node.classList.remove('count-up-pop');
        void node.offsetWidth;
        node.classList.add('count-up-pop');
      }
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** The CSS `animation-delay` (ms) of the ancestor this counter follows, or 0 when there is none or it is not animating. */
  private entranceDelayMs(): number {
    const selector = this.countUpFollows();
    if (!selector || typeof getComputedStyle !== 'function') return 0;
    try {
      const ancestor = this.el.nativeElement.closest(selector);
      if (!ancestor) return 0;
      const style = getComputedStyle(ancestor);
      // `animation-name: none` (reduced motion, print): the block is not fading in, so there is nothing to wait for.
      if (!style.animationName || style.animationName === 'none') return 0;
      const first = style.animationDelay.split(',')[0].trim();
      const value = parseFloat(first);
      if (!Number.isFinite(value) || value <= 0) return 0;
      return first.endsWith('ms') ? value : value * 1000;
    } catch {
      return 0;
    }
  }

  private show(value: number): void {
    this.shown = value;
    this.el.nativeElement.textContent = String(value);
  }

  private cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }
}
