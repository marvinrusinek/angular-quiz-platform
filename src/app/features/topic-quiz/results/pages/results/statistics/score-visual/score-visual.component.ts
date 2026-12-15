import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  signal,
  viewChild
} from '@angular/core';

type Gsap = typeof import('gsap').gsap;
import { MatIcon } from '@angular/material/icon';

import { IntroExposedTextDirective } from '../../../../../../../directives/intro-exposed-text.directive';
import { revealStars, STARS_GSAP_WAIT_MS } from './star-reveal';
import { animateRing, hasRingAnimated, markRingAnimated, ringOffsetFor } from './ring-animation';

/**
 * Presentational-only score visuals for the results screen: the circular SVG
 * score ring + percentage, the Correct/Incorrect/Timed-Out/Unanswered breakdown, the star
 * rating and the achievement badge. All numbers are computed by the parent
 * StatisticsComponent and passed in via signal inputs — this component holds NO
 * business logic. The host uses `display: contents` so its children participate
 * directly in the parent's `.score-col-visuals` flex column (identical layout).
 */
@Component({
  selector: 'aqp-score-visual',
  standalone: true,
  imports: [IntroExposedTextDirective, MatIcon],
  templateUrl: './score-visual.component.html',
  styleUrls: ['./score-visual.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ScoreVisualComponent implements OnInit {
  readonly percentage = input<number>(0);
  /** The attempt this ring belongs to: the ring fills once per attempt (TODO #23). Empty = no identity, no animation. */
  readonly attemptId = input<string>('');
  /** Set while the Congratulations animation is going to play: the ring then starts 0.2 s after that animation begins. */
  readonly ringStartAfter = input<Promise<void> | null>(null);
  private readonly ringEl = viewChild<ElementRef<SVGCircleElement>>('ringProgress');
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  // TODO #24: the visible numbers (percentage + four breakdown counts) are held at 0 together with the ring and counted up by the SAME tween.
  private readonly pctEl = viewChild<ElementRef<HTMLElement>>('pctEl');
  private readonly correctEl = viewChild<ElementRef<HTMLElement>>('correctEl');
  private readonly incorrectEl = viewChild<ElementRef<HTMLElement>>('incorrectEl');
  private readonly timedOutEl = viewChild<ElementRef<HTMLElement>>('timedOutEl');
  private readonly unansweredEl = viewChild<ElementRef<HTMLElement>>('unansweredEl');
  /** True while the ring is held EMPTY for its fill animation (decided before the first render, so the final ring never flashes first). */
  protected readonly ringHeld = signal(false);
  /** TODO #25: true while the stars wait for the ring / counters to finish and then reveal one by one (held from the start together with the ring). */
  protected readonly starsHeld = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The dash offset bound in the template: empty while held, else the final progress. GSAP writes the style itself while it fills. */
  readonly ringOffset = computed(() => (this.ringHeld() ? ringOffsetFor(0) : ringOffsetFor(this.percentage())));
  /** The visible percentage: 0 while held, else the final value. (The text Narrator reads, circleAria, is always final.) */
  readonly shownPercentage = computed(() => (this.ringHeld() ? 0 : this.percentage()));
  readonly feedbackLevel = input<'excellent' | 'good' | 'poor'>('poor');
  readonly correctCount = input<number>(0);
  readonly incorrectCount = input<number>(0);
  readonly timedOutCount = input<number>(0);
  /** Questions never attempted (and not timed out). The row only appears when there are some. */
  readonly unansweredCount = input<number>(0);
  readonly starCount = input<number>(0);
  readonly starsAria = computed(() => {
    const n = this.starCount();
    return n === 1 ? $localize`${n} Star` : $localize`${n} Stars`;
  });
  // The achievement badge: the visible icon and text, and the text Narrator reads,
  // all come from these signals. The icon is decorative and never announced.
  readonly badgeIcon = computed(() => {
    const level = this.feedbackLevel();
    if (level === 'excellent') return '🏆';
    if (level === 'good') return '🥈';
    return '💪';
  });
  readonly badgeText = computed(() => {
    const level = this.feedbackLevel();
    if (level === 'excellent') return $localize`Excellent Performance!`;
    if (level === 'good') return $localize`Good Job!`;
    return $localize`Keep Practicing!`;
  });
  /** The text Narrator reads: always the FINAL percentage, from the same input that draws the ring (never an animated value). */
  readonly circleAria = computed(() => $localize`${this.percentage()}% Score`);

  private cancelRing: (() => void) | null = null;
  private cancelStars: (() => void) | null = null;

  private destroyed = false;
  private starsStarted = false;
  private starsTimer: ReturnType<typeof setTimeout> | null = null;

  private clearStarsTimer(): void {
    if (this.starsTimer !== null) clearTimeout(this.starsTimer);
    this.starsTimer = null;
  }

  ngOnInit(): void {
    // TODO #23: decided here, before the first render, so a ring that will animate starts empty instead of flashing full. Reduced motion (the application's animation
    // preference), a ring already animated for this attempt (a refresh, a theme change, a section switch) and a 0 % ring all just show the final ring.
    if (typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const attemptId = this.attemptId();
    // The ring and the counters play once per attempt (the persistent marker); the STARS (TODO #25) are decoupled from it: they play for every new component instance (a
    // completed quiz AND a refresh / revisit), once per instance, and never again for a theme change (no new instance). When the ring plays, the stars wait for it to finish.
    const ringPlays = !!attemptId && !hasRingAnimated(attemptId);
    if (ringPlays) markRingAnimated(attemptId); // before it plays: a refresh mid-animation does not replay it
    const gsapPromise = import('gsap').then((m) => m.gsap).catch(() => null); // the lazy GSAP chunk, shared by the ring, the counters and the stars
    this.starsHeld.set(true);
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.clearStarsTimer();
      this.cancelRing?.();
      this.cancelStars?.();
    });
    if (!ringPlays || !this.hasAnythingToAnimate()) {
      // no ring / counter animation (a refresh, or nothing to count): the stars start as soon as the component has rendered and GSAP is ready
      afterNextRender(() => this.startStars(gsapPromise), { injector: this.injector });
      return;
    }
    this.ringHeld.set(true);
    afterNextRender(() => {
      const ring = this.ringEl()?.nativeElement;
      if (!ring) {
        this.ringHeld.set(false);
        this.starsHeld.set(false);
        return;
      }
      this.cancelRing = animateRing(
        ring,
        ringOffsetFor(this.percentage()),
        gsapPromise,
        this.ringStartAfter(),
        (animated) => {
          this.ringHeld.set(false);
          // the stars start when the ring has ACTUALLY finished (not on a timer); if the ring / GSAP failed, or the fill was skipped, the final stars are shown at once
          if (animated) this.startStars(gsapPromise);
          else this.starsHeld.set(false);
        },
        (ratio) => this.writeCounters(ratio)
      );
    }, { injector: this.injector }); // ngOnInit is not an injection context
  }
  /** Runs the sequential star reveal with the SAME GSAP promise as the ring (no second load); any problem shows the final stars. */
  private startStars(gsapPromise: Promise<Gsap | null>): void {
    if (this.starsStarted) return; // once per component instance
    this.starsStarted = true;
    // bounded wait: the stars are never held invisible for longer than this while GSAP loads (after it, the final stars are shown)
    // The timer is cleared as soon as GSAP settles (resolved or rejected) and when the component is destroyed, so it never outlives its purpose.
    const timeout = new Promise<null>((resolve) => {
      this.starsTimer = setTimeout(() => resolve(null), STARS_GSAP_WAIT_MS);
    });
    const bounded = Promise.race([gsapPromise.catch(() => null), timeout]);
    void bounded.then((gsap) => {
      this.clearStarsTimer();
      const stars = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.star-visible .star'));
      if (!gsap || stars.length === 0 || this.destroyed) {
        this.starsHeld.set(false);
        return;
      }
      this.cancelStars = revealStars(
        stars,
        this.starCount(),
        gsap,
        () => this.starsHeld.set(false),
        () => this.starsHeld.set(false)
      );
    });
  }

  private hasAnythingToAnimate(): boolean {
    return [this.percentage(), this.correctCount(), this.incorrectCount(), this.timedOutCount(), this.unansweredCount()].some((n) => n > 0);
  }

  /** Called every frame by the ring's tween with its eased progress: writes the counting numbers straight into the visible copy's existing text nodes (no Angular per frame). A counter whose final value is 0 is never written. */
  private writeCounters(ratio: number): void {
    const write = (el: ElementRef<HTMLElement> | undefined, final: number, text: (n: number) => string): void => {
      if (final <= 0) return;
      const node = el?.nativeElement.firstChild;
      if (node) node.nodeValue = text(Math.round(final * ratio));
    };
    write(this.pctEl(), this.percentage(), (n) => `${n}%`);
    write(this.correctEl(), this.correctCount(), (n) => $localize`${n} Correct`);
    write(this.incorrectEl(), this.incorrectCount(), (n) => $localize`${n} Incorrect`);
    write(this.timedOutEl(), this.timedOutCount(), (n) => $localize`${n} Timed Out`);
    write(this.unansweredEl(), this.unansweredCount(), (n) => $localize`${n} Unanswered`);
  }

  // The breakdown rows. The VISIBLE rows and the text Narrator reads both come
  // from these signals (the visible rows add their ✔ ✖ ⏱ symbol).
  readonly correctText = computed(
    () => $localize`${this.correctCount()} Correct`
  );
  readonly incorrectText = computed(
    () => $localize`${this.incorrectCount()} Incorrect`
  );
  readonly timedOutText = computed(
    () => $localize`${this.timedOutCount()} Timed Out`
  );
  readonly unansweredText = computed(
    () => $localize`${this.unansweredCount()} Unanswered`
  );
  /** The visible rows while the counters are held at 0 (else the final text). */
  readonly shownCorrectText = computed(() => (this.ringHeld() ? $localize`${0} Correct` : this.correctText()));
  readonly shownIncorrectText = computed(() => (this.ringHeld() ? $localize`${0} Incorrect` : this.incorrectText()));
  readonly shownTimedOutText = computed(() => (this.ringHeld() ? $localize`${0} Timed Out` : this.timedOutText()));
  readonly shownUnansweredText = computed(() => (this.ringHeld() ? $localize`${0} Unanswered` : this.unansweredText()));
  /** One line per visible row; the group exposes it as ONE text item. */
  readonly breakdownExposedText = computed(() =>
    [
      this.correctText(),
      this.incorrectText(),
      this.timedOutText(),
      this.unansweredText()
    ].join('\n')
  );
}
