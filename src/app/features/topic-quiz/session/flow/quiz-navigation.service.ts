import { Service, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, Observable, of, Subject } from 'rxjs';
import { catchError, take } from 'rxjs/operators';

import { Option, QuestionType, QuizQuestion } from '@shared/models';
import {
  directEntryIndexFromNavigation,
  loadedDocumentUrl
} from '@shared/utils/direct-entry';

import { ExplanationTextService } from '@features/topic-quiz/session/services/explanation/explanation-text.service';
import { NextButtonStateService } from '@features/topic-quiz/session/state/next-button-state.service';
import { QqcQuestionLoaderService } from '@features/topic-quiz/session/services/qqc/qqc-question-loader.service';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { QuizDataService } from '@features/topic-quiz/session/data/quizdata.service';
import { QuizQuestionManagerService } from '@features/topic-quiz/session/flow/quizquestionmgr.service';
import { TopicQuizTypeRegistry } from '@features/topic-quiz/session/services/api/topic-quiz-type-registry.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';
import {
  SK_CORRECT_ANSWERS_COUNT,
  SK_SAVED_QUESTION_INDEX,
  SK_SELECTED_OPTIONS_MAP,
  SK_USER_ANSWERS
} from '@shared/constants/session-keys';

import { bannerCorrectCount } from '@shared/utils/question-type-authority';
import { swallow } from '@shared/utils/error-logging';
import {
  landedQuestionIndex,
  offsetTargetIndex,
  questionRouteUrl,
  readQuestionNumberFromRoute,
  readQuizIdFromRoute,
  resolveQuizId,
  resultsRouteUrl
} from './quiz-navigation.routing';
import { QuizNavigationStateSyncService } from './quiz-navigation-state-sync.service';

@Service()
export class QuizNavigationService {
  // ── injects ─────────────────────────────────────────────────────
  private activatedRoute = inject(ActivatedRoute);
  private explanationTextService = inject(ExplanationTextService);
  private nextButtonStateService = inject(NextButtonStateService);
  private quizDataService = inject(QuizDataService);
  private quizQuestionLoaderService = inject(QqcQuestionLoaderService);
  private quizQuestionManagerService = inject(QuizQuestionManagerService);
  private topicQuizTypeRegistry = inject(TopicQuizTypeRegistry);
  private questionVerdictService = inject(QuestionVerdictService);
  private quizService = inject(QuizService);
  private quizStateService = inject(QuizStateService);
  private stateSync = inject(QuizNavigationStateSyncService);
  private router = inject(Router);
  private selectedOptionService = inject(SelectedOptionService);
  private timerService = inject(TimerService);

  // ── signals ─────────────────────────────────────────────────────
  /** Signal-first source of truth for backward-navigation state */
  readonly isNavigatingToPreviousSig = signal<boolean>(false);
  private readonly isNavigatingToPrevious$ = toObservable(
    this.isNavigatingToPreviousSig
  );

  /**
   * The question (0-based index) the browser landed on by DIRECT URL ENTRY — the app's first navigation was
   * /quiz/question/:quizId/:index (typed, bookmarked or reloaded) — until the user moves to another question in the app.
   * While it names the question on screen the heading shows that question's TEXT, never a restored explanation; it does
   * not alter selections, verdicts, deadlines, option locks or any navigation guard. null for in-app arrivals.
   */
  readonly directEntryIndexSig = signal<number | null>(
    directEntryIndexFromNavigation(
      this.router.getCurrentNavigation?.(),
      loadedDocumentUrl()
    )
  );

  /** Leaving the direct-entry question (any in-app navigation) ends the direct-entry state. */
  clearDirectEntry(): void {
    if (this.directEntryIndexSig() !== null) this.directEntryIndexSig.set(null);
  }

  /**
   * The shared start of every navigation, in this order: flag the arrival as a revisit-style navigation (the display pipeline reads
   * it to show question text, not the FET), end direct-entry, then optionally hide the explanation and forget the "interacted this
   * visit" mark of the destination question. Each caller keeps its own error handling around the call.
   */
  private beginNavigation(
    opts: { hideExplanation?: boolean; clearInteractedAt?: number } = {}
  ): void {
    this.isNavigatingToPreviousSig.set(true);
    this.clearDirectEntry();
    if (opts.hideExplanation) {
      this.explanationTextService.setShouldDisplayExplanation(false);
    }
    if (opts.clearInteractedAt !== undefined) {
      this.quizStateService.clearInteractedThisVisit(opts.clearInteractedAt);
    }
  }

  /** Records the timer's current elapsed time (0 when none) against a question index. */
  private recordCurrentElapsed(index: number): void {
    const elapsed = this.timerService.elapsedTimeSig() ?? 0;
    this.timerService.recordElapsed(index, elapsed);
  }

  // ── properties ──────────────────────────────────────────────────
  private quizId = '';

  isNavigating = false;
  quizCompleted = false;

  private navigationSuccessSubject = new Subject<void>();
  navigationSuccess$ = this.navigationSuccessSubject.asObservable();

  private navigatingBackSubject = new Subject<boolean>();
  navigatingBack$ = this.navigatingBackSubject.asObservable();

  private navigationToQuestionSubject = new Subject<{
    question: QuizQuestion;
    options: Option[];
  }>();
  public navigationToQuestion$ =
    this.navigationToQuestionSubject.asObservable();

  private explanationResetSubject = new Subject<void>();
  explanationReset$ = this.explanationResetSubject.asObservable();

  private resetUIForNewQuestionSubject = new Subject<void>();
  resetUIForNewQuestion$ = this.resetUIForNewQuestionSubject.asObservable();

  private renderResetSubject = new Subject<void>();
  renderReset$ = this.renderResetSubject.asObservable();

  // ── public methods ──────────────────────────────────────────────

  public async advanceToNextQuestion(): Promise<boolean> {
    if (this.isNavigating) return false;

    // Record elapsed time for current question before navigating
    const currentIndex = this.quizService.getCurrentQuestionIndex();
    if (currentIndex >= 0) {
      // Get elapsed time from the timer's current value if not already stored
      this.recordCurrentElapsed(currentIndex);
    }

    try {
      this.stateSync.resetExplanationAndState();
    } catch (err: unknown) {
      console.error(
        'QuizNavigationService.advanceToNextQuestion explanation reset failed:',
        err
      );
    }

    return await this.navigateWithOffset(1); // defer navigation until state is clean
  }

  public async advanceToPreviousQuestion(): Promise<boolean> {
    // Signal backward navigation so display pipeline suppresses FET
    this.beginNavigation();

    try {
      // Do not wipe everything; only clear transient display flags if necessary
      this.quizStateService.setLoading(false);

      this.explanationTextService.setShouldDisplayExplanation(false);
    } catch (err: unknown) {
      swallow('quiz-navigation.service.ts', err);
    }

    const result = await this.navigateWithOffset(-1);

    // The flag is NOT reset on a timer — it stays set so the revisited question
    // keeps its question text until the user actually answers again (cleared via
    // setIsNavigatingToPrevious(false) on a genuine option selection). The old
    // ~500ms reset is what let the FET watchdog re-assert the FET "a second
    // later" on revisit.

    return result;
  }

  private async navigateWithOffset(offset: number): Promise<boolean> {
    const currentRouteIndex = this.readQuestionIndexFromRouterSnapshot();

    // Simple Bounds Safety (only check min)
    const targetIndex = offsetTargetIndex(currentRouteIndex, offset);
    if (targetIndex === null) return false;

    return this.navigateToQuestion(targetIndex);
  }

  public async navigateToQuestion(index: number): Promise<boolean> {
    // Suppress the FET / explanation on EVERY navigation. This is exactly what
    // advanceToPreviousQuestion did, which is why ArrowLeft/Previous showed the
    // question text while a dot (which calls navigateToQuestion directly) showed
    // the FET. Doing it here — the common funnel for Prev/Next buttons, dots and
    // both arrow keys — makes all navigation methods behave identically: the
    // heading reverts to question text on revisit. The FET belongs to the live
    // answer view only; selections/scoring state is untouched.
    try {
      // Set the same backward-nav flag advanceToPreviousQuestion sets — the
      // displayText pipeline reads it (resolveDisplayText) to render question
      // text instead of the FET. Setting it here for EVERY navigation is what
      // makes dots and Next behave like ArrowLeft/Previous.
      // Arriving at a question is a fresh visit: drop any "interacted this visit"
      // mark for it so a previously-answered question shows its question text on
      // return (re-set only when the user clicks again this visit).
      this.beginNavigation({ hideExplanation: true, clearInteractedAt: index });
    } catch (err: unknown) {
      swallow('quiz-navigation.service.ts', err);
    }

    // HARD reset render state before route change
    this.resetRenderStateBeforeNavigation(index);

    try {
      return await this.performNavigation(index);
    } catch (err: unknown) {
      console.error(
        'QuizNavigationService.navigateToQuestion navigation failed:',
        err
      );
      return false;
    } finally {
      this.isNavigating = false;
      this.quizStateService.setNavigating(false);
      this.quizStateService.setLoading(false);
      // The nav flag is intentionally NOT reset here — it stays set so the
      // revisited question keeps its question text until the user answers again
      // (cleared in setIsNavigatingToPrevious(false) on a genuine selection).
    }
  }

  // The navigation body: route, reset timer/state, fetch+emit, finalize.
  // Returns false on a failed router nav or fetch. Throws propagate to
  // navigateToQuestion's catch; its finally always clears the navigating flags.
  private async performNavigation(requestedIndex: number): Promise<boolean> {
    let index = requestedIndex;
    // Snapshot the CURRENT (source) question's selections for revisit repaint,
    // BEFORE router nav updates the index and the selection stores are cleared.
    // Display-only — does NOT feed the selection stores the auto-reveal reads.
    this.stateSync.captureRevisitDisplayForSource(index);

    // Set navigating state
    this.isNavigating = true;
    this.quizStateService.setNavigating(true);
    this.quizStateService.setLoading(true);

    // Perform Router Navigation
    const navSuccess = await this.performRouterNavigation(index);
    if (!navSuccess) return false;

    // The router may have LANDED somewhere other than where we asked: QuizGuard redirects a locked forward target (a dot beyond the
    // next unlocked question) to the furthest question the attempt has earned, and that redirect still resolves as a successful
    // navigation. Everything below (current-question index, timer, fetch+emit) must follow the question actually on screen; using
    // the requested index made the service hold the locked target's question while the URL and view showed another one, so the
    // next answer was submitted with the wrong question text and the backend rejected it ('Invalid submission'), which then
    // blocked Results as an unverifiable answer.
    index = this.resolveLandedQuestionIndex(requestedIndex);

    // Reset timer state before emitting the new index to avoid immediate expiry
    this.timerService.stopTimer(undefined, { force: true });
    this.timerService.resetTimer();
    this.timerService.resetTimerFlagsFor(index);

    this.stateSync.clearStaleNavigationState(index);

    // Update Service State (Index) - Update AFTER router nav success
    this.quizService.setCurrentQuestionIndex(index);

    // Reset UI States for New Question
    this.stateSync.resetExplanationAndState();
    this.selectedOptionService.setAnswered(false, true);

    // Clear all option selections when navigating to new question
    this.nextButtonStateService.reset();
    this.quizQuestionLoaderService.resetUI();

    // Fetch New Question Data
    const fresh = await this.fetchAndEmitQuestion(index);
    if (!fresh) return false;

    this.stateSync.applyDestinationAnsweredState(index);

    // Finalize
    this.notifyNavigationSuccess();
    // Selection message is derived automatically via
    // SelectionMessageService.computedNavMessage (a computed signal that
    // re-fires whenever currentQuestionIndexSig changes). No imperative
    // push needed here — and the dot-nav path benefits the same way.

    return true;
  }


  /** 0-based index of the question the router actually settled on (the requested one unless a guard redirected). */
  private resolveLandedQuestionIndex(requestedIndex: number): number {
    return landedQuestionIndex(this.router.url, requestedIndex);
  }

  private async performRouterNavigation(index: number): Promise<boolean> {
    const quizId = this.resolveEffectiveQuizId();
    if (!quizId) return false;

    this.quizId = quizId;
    this.quizService.setQuizId(quizId);

    const routeUrl = questionRouteUrl(quizId, index);
    const currentUrl = this.router.url;
    const currentIndex = this.quizService.getCurrentQuestionIndex();

    // Handle same-URL reload scenario
    if (currentIndex === index && currentUrl === routeUrl) {
      await this.router.navigateByUrl('/', { skipLocationChange: true });
    }

    const navSuccess = await this.router.navigateByUrl(routeUrl);
    return navSuccess;
  }

  private async fetchAndEmitQuestion(index: number): Promise<any> {
    const fresh = await firstValueFrom(
      this.quizService.getQuestionByIndex(index)
    );
    if (!fresh) return null;

    this.quizService.setCurrentQuestionIndex(index);

    // Reset FET caches
    try {
      const ets: any = this.explanationTextService;
      ets._activeIndex = index;
      ets.formattedExplanationSig.set('');
      ets.shouldDisplayExplanationSubject?.next(false);
      ets.isExplanationTextDisplayedSubject?.next(false);

      if (ets._byIndex) {
        for (const subj of ets._byIndex.values()) subj?.next?.('');
      }

      if (ets._gate) {
        for (const gate of ets._gate.values()) gate?.next?.(false);
      }
    } catch (err: unknown) {
      console.error(
        'QuizNavigationService.fetchAndEmitQuestion FET cache reset failed:',
        err
      );
    }

    // Prepare text
    const isMulti =
      (fresh.type as any) === QuestionType.MultipleAnswer ||
      (Array.isArray(fresh.options) &&
        fresh.options.filter((o) => o.correct).length > 1);

    const trimmedQ = (fresh.questionText ?? '').trim();
    const explanationRaw = (fresh.explanation ?? '').trim();
    // DECLARED, not tallied — same rule as every other banner site. Unknown
    // omits the banner rather than counting `option.correct` locally.
    const bannerCount = bannerCorrectCount(
      isMulti,
      this.topicQuizTypeRegistry,
      fresh.questionText
    );
    const totalOpts = (fresh.options ?? []).length;

    const banner =
      bannerCount !== null
        ? this.quizQuestionManagerService.getNumberOfCorrectAnswersText(
            bannerCount,
            totalOpts
          )
        : '';

    // WAIT for DOM to stabilize before final emission
    const qqls = this.quizQuestionLoaderService;
    await qqls.waitForDomStable(32);

    qqls._frozen = false;
    qqls._isVisualFrozen = false;
    qqls._renderFreezeUntil = 0;
    qqls._quietZoneUntil = performance.now() - 1;
    qqls.quietZoneUntilSig?.set(qqls._quietZoneUntil);

    const ets: any = this.explanationTextService;
    ets._hardMuteUntil = performance.now() - 1;

    // Emit question and banner
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        try {
          qqls.emitQuestionTextSafely(trimmedQ, index);

          requestAnimationFrame(() => {
            this.quizService.updateCorrectAnswersText(banner);
          });

          resolve();
        } catch {
          qqls._frozen = false;
          qqls._isVisualFrozen = false;
          resolve();
        }
      });
    });

    return { fresh, explanationRaw };
  }

  public async resetUIAndNavigate(
    index: number,
    quizIdOverride?: string
  ): Promise<boolean> {
    try {
      const effectiveQuizId = this.resolveEffectiveQuizId(quizIdOverride);
      if (!effectiveQuizId) return false;

      if (quizIdOverride && this.quizService.quizId !== quizIdOverride) {
        this.quizService.setQuizId(quizIdOverride);
      }

      this.quizId = effectiveQuizId;

      // A fresh quiz-entry (QuizSelection → Intro → Start Quiz) is a NEW
      // PRESENTATION state, not a live completion event — exactly like
      // arriving via Next/Previous/a dot. Reusing the same "this is an
      // arrival, not a live answer" flags `navigateToQuestion` already sets
      // for that case means the heading's existing revisit guard
      // (`shouldShowFet`'s `isNavigatingToPrevious && !interactedThisVisit`
      // branch) also covers quiz re-entry, with no separate FET special-case
      // needed: a durably-earned verdict stays earned (and still renders
      // question text correctly, historical picks and all, exactly like any
      // other revisit) without forcing its reveal back open the instant the
      // question is merely landed on again.
      this.beginNavigation({ clearInteractedAt: index });

      // Fresh start guard: entering Q1 from intro/start should never reuse stale
      // same-tab score or selection state.
      if (index === 0) {
        this.quizService.resetScore();
        this.quizService.questionCorrectness.clear();
        this.quizService.selectedOptionsMap.clear();
        this.quizService.userAnswers = [];
        this.quizService.answers = [];
        this.selectedOptionService.resetSelectionState();
        this.selectedOptionService.clearAllSelectionsForQuiz(effectiveQuizId);

        // A DURABLY-COMPLETE QUESTION MUST NOT SURVIVE INTO A FRESH ATTEMPT.
        //
        // THE REGRESSION: selecting only 1 of 3 correct options on a
        // multi-answer question painted all 3 green immediately. Root cause —
        // this guard already resets score/selections for "entering Q1 fresh",
        // but never cleared the PARALLEL per-question completion authorities:
        // `_questionResolved` / `_multiAnswerCompletion` / `_multiAnswerPerfect`
        // (QuizService) and the durable verdict store (QuestionVerdictService,
        // which also backs `authorizedCorrectTexts`'s revealed-correct-set).
        // Completing a question once, then merely leaving to QuizSelection and
        // re-entering the SAME quiz (no explicit Restart), left both fully
        // populated from the EARLIER attempt. `getRevisitOptionClasses` reads
        // them unconditionally, so the first click of the NEW attempt read as
        // "already fully resolved" and painted the old reveal onto it.
        //
        // This is NOT a reopening of the earlier `resolveMultiPerfect` fix —
        // that fix stays intact (it still reads `isMultiAnswerPerfect`, never
        // the broader `isQuestionResolved`) and still correctly refuses to
        // treat a merely-RESOLVED question as PERFECT. This is a different gap
        // in the same family: `isMultiAnswerPerfect` was genuinely, correctly
        // true — just for an attempt that already ended, one this fresh start
        // never accounted for.
        //
        // Mirrors exactly what `QuizResetService`'s explicit-Restart path
        // already does (`clearAllAnswerState`, `questionVerdictService.clearAll`
        // + `clearEarnedVerdicts`) — this guard already intends "entering Q1
        // fresh" to mean a clean attempt, so completion/reveal state follows
        // the same rule its score/selection state already does. Scoped to the
        // "Start the Quiz!" button only (`resetUIAndNavigate`'s one caller) —
        // a genuine browser refresh mid-quiz never reaches this method, so the
        // refresh-restores-FET contract is untouched.
        this.quizService.clearAllAnswerState();
        this.questionVerdictService.clearAll();
        this.questionVerdictService.clearEarnedVerdicts(effectiveQuizId);

        try {
          localStorage.setItem(SK_SAVED_QUESTION_INDEX, '0');
          localStorage.setItem(SK_CORRECT_ANSWERS_COUNT, '0');
          localStorage.removeItem('questionCorrectness');
          localStorage.removeItem(SK_SELECTED_OPTIONS_MAP);
          localStorage.removeItem(SK_USER_ANSWERS);
          sessionStorage.removeItem(SK_SELECTED_OPTIONS_MAP);
        } catch (err: unknown) {
          swallow('quiz-navigation.service.ts', err);
        }
      }

      // Always ensure the quiz session is hydrated before attempting to access questions.
      await this.ensureSessionQuestions(effectiveQuizId);

      // Set question index in service so downstream subscribers know what we're targeting.
      this.quizService.setCurrentQuestionIndex(index);

      const question = await this.tryResolveQuestion(index);
      if (question) {
        this.quizService.setCurrentQuestion(question);

        const quiz = this.quizService.getActiveQuiz();
        const totalQuestions = quiz?.questions?.length ?? 0;
        if (totalQuestions > 0) {
          this.quizService.updateBadgeText(index + 1, totalQuestions);
        }
      }

      const routeUrl = questionRouteUrl(effectiveQuizId, index);
      if (this.router.url === routeUrl) return true;

      const navSuccess = await this.router.navigateByUrl(routeUrl);
      return navSuccess;
    } catch (err: unknown) {
      console.error(
        'QuizNavigationService.resetUIAndNavigate navigation failed:',
        err
      );
      return false;
    }
  }

  public resolveEffectiveQuizId(quizIdOverride?: string): string | null {
    const resolved = resolveQuizId({
      override: quizIdOverride,
      service: this.quizService.quizId,
      cached: this.quizId,
      fromRoute: () => this.readQuizIdFromRouterSnapshot(),
      fromStorage: () => this.readStoredQuizId()
    });
    if (!resolved) return null;

    this.quizId = resolved.quizId;

    // An id found only on the route or in storage is new to the quiz service
    if (resolved.source === 'route' || resolved.source === 'storage') {
      this.quizService.setQuizId(resolved.quizId);
    }

    return resolved.quizId;
  }

  private readStoredQuizId(): string | null {
    try {
      return localStorage.getItem('quizId');
    } catch (err) {
      swallow('quiz-navigation.service#1', err);
      return null;
    }
  }

  public async ensureSessionQuestions(quizId: string): Promise<void> {
    try {
      await firstValueFrom(
        this.quizDataService.prepareQuizSession(quizId).pipe(
          take(1),
          catchError(() => {
            return of([]);
          })
        )
      );
    } catch (err: unknown) {
      console.error(
        'QuizNavigationService.ensureSessionQuestions session hydration failed:',
        err
      );
    }
  }

  public async tryResolveQuestion(index: number): Promise<QuizQuestion | null> {
    try {
      return await firstValueFrom(
        this.quizService.getQuestionByIndex(index).pipe(
          catchError(() => {
            return of(null);
          })
        )
      );
    } catch (err: unknown) {
      console.error(
        'QuizNavigationService.tryResolveQuestion question resolution failed:',
        err
      );
      return null;
    }
  }


  public notifyNavigationSuccess(): void {
    this.navigationSuccessSubject.next();
  }

  private readQuizIdFromRouterSnapshot(): string | null {
    return readQuizIdFromRoute(
      this.activatedRoute.snapshot,
      () => this.router.routerState.snapshot.root
    );
  }

  private readQuestionIndexFromRouterSnapshot(): number {
    return (
      readQuestionNumberFromRoute(
        this.activatedRoute.snapshot,
        () => this.router.routerState.snapshot.root
      ) ??
      // Last-resort fallback to service index (0-based -> 1-based)
      (this.quizService.getCurrentQuestionIndex?.() ?? 0) + 1
    );
  }

  public resetRenderStateBeforeNavigation(_targetIndex: number): void {
    // Heading is rendered by the single-source headingHtml computed; the legacy
    // stamp-target-question-text + nav-lock MutationObserver (stampTargetQuestion
    // AndLock) are no longer needed and have been removed.
    this.stateSync.resetExplanationDisplayState();
  }


  /**
   * Records elapsed time for the leaving question, stops the timer,
   * and navigates to results. Returns true if navigation was triggered.
   */
  recordElapsedAndGoToResults(currentQuestionIndex: number): void {
    const idx =
      this.quizService.getCurrentQuestionIndex?.() ?? currentQuestionIndex;
    if (idx != null) this.recordCurrentElapsed(idx);
    if (this.timerService.isTimerRunning) {
      this.timerService.stopTimer(() => {}, { force: true });
    }
    this.quizCompleted = true;
  }

  navigateToResults(): void {
    if (this.quizCompleted) return;

    // Ensure we have a robust quizId
    const targetQuizId =
      this.quizId || this.resolveEffectiveQuizId() || this.quizService.quizId;
    if (!targetQuizId) return;

    this.quizCompleted = true;

    // Use correct route path: /quiz/results/:quizId (not just results/)
    const routePath = resultsRouteUrl(targetQuizId);

    this.router
      .navigateByUrl(routePath)
      .then((success) => {
        if (!success) {
          console.warn('Quiz navigation was cancelled:', {
            routePath,
            currentUrl: this.router.url
          });

          return;
        }
      })
      .catch((error) => {
        console.error('Quiz navigation failed:', {
          routePath,
          error
        });
      });
  }

  setIsNavigatingToPrevious(value: boolean): void {
    this.isNavigatingToPreviousSig.set(value);
  }

  getIsNavigatingToPrevious(): Observable<boolean> {
    return this.isNavigatingToPrevious$;
  }

  // Reset navigation state when switching quizzes
  resetForNewQuiz(): void {
    this.quizCompleted = false;
    this.isNavigating = false;
  }
}
