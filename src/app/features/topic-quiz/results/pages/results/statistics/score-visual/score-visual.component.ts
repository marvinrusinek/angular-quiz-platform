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

import { IntroExposedTextDirective } from '../../../../../../../directives/intro-exposed-text.directive';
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
  imports: [IntroExposedTextDirective],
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
  /** True while the ring is held EMPTY for its fill animation (decided before the first render, so the final ring never flashes first). */
  protected readonly ringHeld = signal(false);
  /** The dash offset bound in the template: empty while held, else the final progress. GSAP writes the style itself while it fills. */
  readonly ringOffset = computed(() => (this.ringHeld() ? ringOffsetFor(0) : ringOffsetFor(this.percentage())));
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

  ngOnInit(): void {
    // TODO #23: decided here, before the first render, so a ring that will animate starts empty instead of flashing full. Reduced motion (the application's animation
    // preference), a ring already animated for this attempt (a refresh, a theme change, a section switch) and a 0 % ring all just show the final ring.
    const attemptId = this.attemptId();
    if (!attemptId || typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (hasRingAnimated(attemptId)) return;
    markRingAnimated(attemptId); // before it plays: a refresh mid-animation does not replay it
    if (this.percentage() <= 0) return; // nothing to fill
    this.ringHeld.set(true);
    const gsapPromise = import('gsap').then((m) => m.gsap).catch(() => null); // the lazy GSAP chunk
    afterNextRender(() => {
      const ring = this.ringEl()?.nativeElement;
      if (!ring) {
        this.ringHeld.set(false);
        return;
      }
      this.cancelRing = animateRing(ring, ringOffsetFor(this.percentage()), gsapPromise, this.ringStartAfter(), () => this.ringHeld.set(false));
    }, { injector: this.injector }); // ngOnInit is not an injection context
    this.destroyRef.onDestroy(() => this.cancelRing?.());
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
