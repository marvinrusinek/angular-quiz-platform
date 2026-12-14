import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { QuizMetadata, QuizStatus, Resource } from '@shared/models';

import { TopicQuizMetadataService } from '@shared/services/api/topic-quiz-metadata.service';
import {
  TopicQuizResourcesService,
  type ResourcesResult
} from '@shared/services/api/topic-quiz-resources.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { celebrateCongratulations, hasCelebrated, markCelebrated } from './congratulations-celebration';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';
import { wasQuestionAttempted } from '@shared/utils/question-attempt';

import { IntroExposedTextDirective } from '../../../../../../directives/intro-exposed-text.directive';
import { ScoreVisualComponent } from './score-visual/score-visual.component';
import { QuizResourcesComponent } from './quiz-resources/quiz-resources.component';

@Component({
  selector: 'aqp-results-statistics',
  standalone: true,
  imports: [
    IntroExposedTextDirective,
    QuizResourcesComponent,
    ScoreVisualComponent
  ],
  templateUrl: './statistics.component.html',
  styleUrls: ['./statistics.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatisticsComponent implements OnInit {
  // ── injects ─────────────────────────────────────────────────────
  private readonly metadataApi = inject(TopicQuizMetadataService);
  private readonly quizService = inject(QuizService);
  private readonly timerService = inject(TimerService);
  private readonly verdicts = inject(QuestionVerdictService);
  private readonly resourcesApi = inject(TopicQuizResourcesService);
  private readonly cdRef = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  /** The Congratulations image (only rendered for an excellent score, i.e. a pass by the existing rules): TODO #22 celebrates it, once per passing attempt. */
  private readonly congratsImg = viewChild<ElementRef<HTMLImageElement>>('congratsImg');
  private cancelCelebration: (() => void) | null = null;
  /** TODO #23: resolved when the Congratulations animation starts (or can not play); the score ring starts 0.2 s after it. */
  private congratsStarted: () => void = () => undefined;
  private readonly congratsStartedPromise = new Promise<void>((resolve) => (this.congratsStarted = resolve));
  /** Snapshot at creation: will the Congratulations animation play for this attempt (it has not celebrated yet, motion is allowed)? */
  private readonly congratsMayPlay = this.congratsCanPlayNow();
  /** The attempt the score ring and the celebration are keyed on. */
  readonly attemptId = this.quizService.getCurrentAttemptId?.() || 'attempt'; // (optional call: some unit-test doubles of QuizService have no attempt id)
  /** For the score ring: when the Congratulations animation is going to play, the ring waits for it to begin (then adds 0.2 s); otherwise it starts at once. */
  readonly ringStartAfter = computed<Promise<void> | null>(() => (this.feedbackLevel() === 'excellent' && this.congratsMayPlay ? this.congratsStartedPromise : null));

  // ── inputs ──────────────────────────────────────────────────────
  // Signal input aliased to "quizId" so parent template binding stays the same.
  // Internal code may reassign the backing field, so we mirror via effect().
  readonly quizIdInput = input<string>('', { alias: 'quizId' });
  readonly viewMode = input<'score' | 'resources' | 'all'>('all');

  // ── remaining variables ─────────────────────────────────────────
  readonly quizId = signal('');

  // S6a: metadata comes from TopicQuizMetadataService (API-backed), not
  // QuizDataService's bundled bank. The panel no longer waits on the
  // metadata fetch to know a quiz is selected — `quizId()` is already
  // resolved synchronously in initComponent(), and milestoneFor() degrades
  // to the id itself if the metadata call is still in flight or fails.
  readonly selectedQuiz = computed(() => !!this.quizId());

  readonly milestoneName = computed(() =>
    this.metadataApi.milestoneFor(this.quizId())
  );

  readonly quizMetadata = signal<Partial<QuizMetadata>>({});
  /**
   * The Learning Resources load. The existing service stays the one place that requests, validates and maps the response
   * (`ok` with a list, or `failed`); this only decides WHEN it runs and what is shown meanwhile.
   *
   *  - No quiz id: no request (the resource stays idle).
   *  - A new quiz id: the request for the previous one is cancelled, and its late response is never applied.
   *  - `reload()` (Try again) is the retry. The installed runtime refuses it while a load is already running.
   */
  private readonly resourcesLoad = rxResource<
    ResourcesResult,
    string | undefined
  >({
    params: () => this.quizId() || undefined,
    stream: ({ params }) =>
      this.resourcesApi.loadResourcesResult(params as string)
  });

  /** What the Resources view says: loading, ready (links or none) or could-not-load. */
  readonly resourcesStatus = computed<'loading' | 'ready' | 'failed'>(() => {
    // No quiz to load for: nothing is requested and the view shows its normal empty state.
    if (!this.quizId()) return 'ready';

    const status = this.resourcesLoad.status();
    // `value()` is read ONLY once the load has resolved, never in the error state (where it throws) and never while a
    // different quiz's load, or a reload, is still running.
    if (status === 'resolved') {
      return this.resourcesLoad.value()?.status === 'ok' ? 'ready' : 'failed';
    }
    if (status === 'error') return 'failed';
    // idle (the request is about to start), loading and reloading all show the existing loading state.
    return 'loading';
  });

  /** The links to show: only a resolved, successful load for the CURRENT quiz id. */
  readonly resources = computed<Resource[]>(() => {
    if (!this.quizId() || this.resourcesLoad.status() !== 'resolved') return [];
    const result = this.resourcesLoad.value();
    return result?.status === 'ok' ? result.resources : [];
  });

  readonly completionTimeSig = signal(0);
  readonly elapsedMinutes = computed(() =>
    Math.floor(this.completionTimeSig() / 60)
  );
  readonly elapsedSeconds = computed(() => this.completionTimeSig() % 60);
  readonly percentage = computed(() => this.quizMetadata().percentage ?? 0);

  // ── score breakdown (Correct / Incorrect / Timed Out) ───────────
  readonly totalCount = computed(() => this.quizMetadata().totalQuestions ?? 0);
  readonly correctCount = computed(
    () => this.quizMetadata().correctAnswersCount?.() ?? 0
  );
  readonly timedOutCount = computed(() => this.countTimedOutQuestions());
  /**
   * Questions the player never attempted. A skipped question (a quiz finished from the last question, jumping past earlier ones)
   * is reported as Unanswered, not as an incorrect answer. Nothing is invented for it: no answer, no expiry, no credit.
   * Attempted = the backend has a verdict for it (correct, incorrect, partial or expired) or an answer was recorded; a question
   * that timed out is counted under Timed Out, not here.
   */
  readonly unansweredCount = computed(() => {
    this.verdicts.states(); // re-evaluate as verdicts arrive
    const total = this.totalCount();
    const timedOut = this.timedOutIndices();
    let count = 0;
    for (let i = 0; i < total; i++) {
      if (timedOut.has(i)) continue;
      if (!this.wasAttempted(i)) count++;
    }
    return count;
  });
  readonly incorrectCount = computed(() =>
    Math.max(
      0,
      this.totalCount() - this.correctCount() - this.unansweredCount()
    )
  );

  readonly feedbackLevel = computed<'excellent' | 'good' | 'poor'>(() => {
    const pct = this.percentage();
    if (pct >= 80) return 'excellent';
    if (pct >= 60) return 'good';
    return 'poor';
  });

  readonly starCount = computed(() => {
    const pct = this.percentage();
    if (pct >= 90) return 5;
    if (pct >= 75) return 4;
    if (pct >= 60) return 3;
    if (pct >= 40) return 2;
    return 1;
  });

  readonly questionLabel = computed(() =>
    this.quizMetadata().totalQuestions === 1 ? 'question' : 'questions'
  );

  readonly minuteLabel = computed(() =>
    this.elapsedMinutes() === 1 ? 'minute' : 'minutes'
  );
  readonly secondLabel = computed(() =>
    this.elapsedSeconds() === 1 ? 'second' : 'seconds'
  );

  /** Congratulations / Not Bad / Try Again — matches the feedback image's wording. */
  readonly feedbackTitle = computed(() => {
    const level = this.feedbackLevel();
    if (level === 'excellent') return $localize`Congratulations`;
    if (level === 'good') return $localize`Not Bad`;
    return $localize`Try Again`;
  });

  // 'all' mode shows the resource links inside the feedback block for low
  // scores; those are interactive, so that case is never wrapped as one graphic.
  readonly feedbackGrouped = computed(
    () => !(this.viewMode() === 'all' && this.feedbackLevel() === 'poor')
  );

  /** The visible score sentence; also the second line of the exposed text. */
  readonly feedbackScoreText = computed(
    () =>
      $localize`You scored ${this.correctCount()} out of ${this.totalCount()} ${this.questionLabel()} correctly.`
  );

  /**
   * What Narrator reads for the feedback image and the score sentence: one
   * line for the image's feedback and one for the sentence, e.g. "Try Again!"
   * then "You scored 2 out of 7 questions correctly.". Exposed as ONE text
   * item by the group (see IntroExposedTextDirective).
   */
  readonly feedbackExposedText = computed(() =>
    [`${this.feedbackTitle()}!`, this.feedbackScoreText()].join('\n')
  );

  /** The elapsed-time sentence: the visible text and the exposed text share it. */
  readonly elapsedText = computed(
    () =>
      $localize`Completed in ${this.elapsedMinutes()} ${this.minuteLabel()} and ${this.elapsedSeconds()} ${this.secondLabel()}.`
  );

  CONGRATULATIONS =
    'https://raw.githubusercontent.com/marvinrusinek/angular-9-quiz-app/master/src/assets/images/congratulations.jpg';
  NOT_BAD =
    'https://raw.githubusercontent.com/marvinrusinek/angular-9-quiz-app/master/src/assets/images/not-bad.jpg';
  TRY_AGAIN =
    'https://raw.githubusercontent.com/marvinrusinek/angular-9-quiz-app/master/src/assets/images/try-again.jpeg';

  constructor() {
    // TODO #22: when the Congratulations image appears for an attempt that has not celebrated yet, play the GSAP celebration (see congratulations-celebration.ts).
    // Keyed on the attempt, not the element: switching Results sections re-creates the image, a refresh reloads it, and neither replays it.
    effect(() => {
      const img = this.congratsImg()?.nativeElement;
      if (img) untracked(() => this.celebrate(img));
    });
    this.destroyRef.onDestroy(() => this.cancelCelebration?.());

    let firstRun = true;
    effect(() => {
      const incoming = this.quizIdInput();
      if (incoming) this.quizId.set(incoming);
      if (firstRun) {
        firstRun = false;
        return;
      }
      this.initComponent();
    });
  }

  ngOnInit(): void {
    this.initComponent();
  }

  private congratsCanPlayNow(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return !hasCelebrated(this.quizService.getCurrentAttemptId?.() || 'attempt');
  }

  /** Plays the celebration for this attempt's Congratulations image, at most once (the attempt is marked before it plays, so a refresh mid-animation does not replay). */
  private celebrate(img: HTMLImageElement): void {
    this.cancelCelebration?.(); // a re-created image (a section switch) takes over from a running one
    this.cancelCelebration = null;
    // reduced motion is the application's animation preference: no animation, and nothing is hidden
    if (typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (hasCelebrated(this.attemptId)) return;
    markCelebrated(this.attemptId);
    const gsapPromise = import('gsap').then((m) => m.gsap).catch(() => null); // the lazy GSAP chunk
    this.cancelCelebration = celebrateCongratulations(img, gsapPromise, () => this.congratsStarted());
  }

  calculateElapsedTime(): void {
    const completionTime = this.quizMetadata().completionTime ?? 0;
    this.completionTimeSig.set(completionTime);
  }

  calculatePercentageOfCorrectlyAnsweredQuestions(): number {
    const total = this.quizService.totalQuestions();
    if (total === 0) return 0; // Prevent NaN

    return Math.round(
      (100 * this.quizService.correctAnswersCountSig()) / total
    );
  }

  private initComponent(): void {
    // Priority: Input quizId > Service quizId > Stored quizId
    if (!this.quizId()) {
      this.quizId.set(
        this.quizService.quizId || localStorage.getItem('quizId') || ''
      );
    }

    // Populate milestoneFor()'s backing signal. Shared, at-most-once-per-page
    // request — safe to call from every consumer.
    this.metadataApi
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();

    // Elapsed time from the LIVE timer (valid on fresh completion).
    let totalElapsedTime = this.timerService.calculateTotalElapsedTime(
      this.timerService.elapsedTimes
    );

    // Fallback: if elapsedTimes is empty, use the direct completionTime property
    if (totalElapsedTime === 0 && this.timerService.completionTime > 0) {
      totalElapsedTime = this.timerService.completionTime;
    }

    const qid = this.quizId() || this.quizService.quizId;
    if (totalElapsedTime > 0) {
      // Fresh path: persist the EXACT value we display, durably (localStorage,
      // keyed by qid) and into the snapshot, so a later revisit can read it back
      // with the same qid.
      this.timerService.setDurableCompletionTime(qid, totalElapsedTime);
      this.quizService.patchFinalResultCompletionTime(totalElapsedTime);
    } else {
      // Revisit path: the live timer was cleared on leaving Results. Read the
      // elapsed time from the durable per-quiz store (survives leaving Results),
      // falling back to the snapshot.
      totalElapsedTime =
        this.timerService.getDurableCompletionTime(qid) ||
        this.quizService.getFinalResultSnapshot()?.completionTime ||
        0;
    }

    // Initialize quizMetadata in initComponent when service data is available
    this.quizMetadata.set({
      totalQuestions: this.quizService.totalQuestions(),
      totalQuestionsAttempted: this.quizService.totalQuestions(),
      correctAnswersCount: this.quizService.correctAnswersCountSig,
      percentage: this.calculatePercentageOfCorrectlyAnsweredQuestions(),
      completionTime: totalElapsedTime
    });

    // RESOURCES COME FROM THE API, NOT THE LOCAL BANK.
    //
    // This used to be `quizService.loadResourcesForQuiz()` reading the
    // `resources` block of `assets/data/quiz.json` — the last consumer of that
    // block, and therefore one of the things keeping the public asset alive.
    //
    // Deliberately NOT awaited or gated on: the rest of the statistics panel
    // renders from data it already has, and a slow or failed resources call
    // must not delay or break it. The service resolves to an empty list on any
    // failure, so the panel behaves exactly as it does for the twelve quizzes
    // that have no links. (The request itself is `resourcesLoad`, driven by `quizId()`.)
    this.calculateElapsedTime();
    this.sendQuizStatusToQuizService();

    this.cdRef.markForCheck();
  }

  /** Try again after a failed load. A reload is ignored while a load is already running. */
  retryResources(): void {
    this.resourcesLoad.reload();
  }

  private timedOutIndices(): Set<number> {
    const set = new Set<number>();
    if (!this.timerService.isCountdown()) return set;
    const duration = this.timerService.timePerQuestion;
    if (duration <= 0) return set;
    const elapsed = this.timerService.elapsedTimes ?? [];
    for (let i = 0; i < this.totalCount(); i++)
      if ((elapsed[i] ?? 0) >= duration) set.add(i);
    return set;
  }

  private wasAttempted(index: number): boolean {
    return wasQuestionAttempted(this.quizService, this.verdicts, index);
  }

  private countTimedOutQuestions(): number {
    if (!this.timerService.isCountdown()) return 0;
    const duration = this.timerService.timePerQuestion;
    if (duration <= 0) return 0;
    const elapsed = this.timerService.elapsedTimes ?? [];
    let count = 0;
    for (let i = 0; i < this.totalCount(); i++) {
      if ((elapsed[i] ?? 0) >= duration) count++;
    }
    return count;
  }

  private sendQuizStatusToQuizService(): void {
    this.quizService.setQuizStatus(QuizStatus.COMPLETED);
  }
}
