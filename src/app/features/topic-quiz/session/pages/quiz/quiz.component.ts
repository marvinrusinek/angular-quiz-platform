import {
  AfterViewInit,
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { NgClass } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Observable, Subscription } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltip, MatTooltipModule } from '@angular/material/tooltip';

import { SK_SAVED_QUESTION_INDEX } from '@shared/constants/session-keys';

import {
  Option,
  QuestionPayload,
  Quiz,
  QuizQuestion,
  QuizQuestionEvent,
  SelectedOption
} from '@shared/models';

import { NextButtonStateService } from '@features/topic-quiz/session/state/next-button-state.service';
import { QuizDotStatusService } from '@features/topic-quiz/session/flow/quiz-dot-status.service';
import { QuizNavigationService } from '@features/topic-quiz/session/flow/quiz-navigation.service';
import { QuizPersistenceService } from '@features/topic-quiz/session/state/quiz-persistence.service';
import {
  hasResultsReachedMarker,
  writeResultsReachedMarker
} from '@features/topic-quiz/session/state/results-reached-marker';
import {
  questionIndexFromPath,
  returnedToLastQuestionIndex,
  shouldShowResults
} from '@features/topic-quiz/session/state/results-visibility';
import { QuizProgressionService } from '@features/topic-quiz/session/flow/quiz-progression.service';
import { TopicQuizAttemptService } from '@features/topic-quiz/session/services/verdict/topic-quiz-attempt.service';
import { QuizResetService } from '@features/topic-quiz/session/flow/quiz-reset.service';
import { QuizRouteService } from '@features/topic-quiz/session/flow/quiz-route.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { TopicQuizTypeRegistry } from '@features/topic-quiz/session/services/api/topic-quiz-type-registry.service';
import { QuizQuestionManagerService } from '@features/topic-quiz/session/flow/quizquestionmgr.service';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { AnswerAnnouncementCoordinatorService } from '@features/topic-quiz/session/services/shared-option/answer-announcement-coordinator.service';
import { QuizSetupService } from '@features/topic-quiz/session/flow/quiz-setup.service';
import { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import {
  SHOW_RESULTS_MSG,
  SelectionMessageService
} from '@features/topic-quiz/session/services/selection-message/selection-message.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';

import { QuizContentComponent } from './quiz-content/quiz-content.component';
import { QuizHeaderComponent } from './quiz-header/quiz-header.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../../components/dialogs/confirm-dialog/confirm-dialog.component';
import { QuizQuestionComponent } from '../../components/question/quiz-question/quiz-question.component';
import { ScoreboardComponent } from '../../components/scoreboard/scoreboard.component';
import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';
import { CodeSnippetComponent } from '@shared/ui/code-snippet/code-snippet.component';
import { SharedOptionComponent } from '../../components/question/answer/shared-option-component/shared-option.component';

import { QUESTION_ROUTE_REGEX } from '@shared/constants/route-patterns';

import { ChangeRouteAnimation } from '@features/topic-quiz/animations/animations';
import { withCorrectCountBanner } from '@shared/utils/correct-count-banner';
import { loadedNavigationType } from '@shared/utils/direct-entry';
import { focusWithRing } from '@shared/utils/focus-ring';
import {
  arrivalFocusTarget,
  shouldFocusAdvanceOnRevisit
} from './revisit-advance-focus';
import { norm } from '@shared/utils/text-norm';
import { swallow } from '@shared/utils/error-logging';
import { verdictStateForDisplayIndex } from '@features/topic-quiz/session/services/verdict/authorized-correctness';
import {
  buildVerdictNotice,
  type VerdictNotice
} from '@features/topic-quiz/session/services/verdict/verdict-notice';
import {
  blocksIntermediateProgression,
  questionBlocksResults
} from '@features/topic-quiz/session/services/verdict/progression-gate';
import { topicQuizDocumentTitle } from '@shared/utils/topic-quiz-document-title';
import { isNextEnabled } from './next-enabled';
import { VerdictNoticeComponent } from '../../components/verdict-notice/verdict-notice.component';

const INFO_ICON_COLOR = '#1e90ff';

type AnimationState = 'animationStarted' | 'none';

@Component({
  selector: 'aqp-quiz-component',
  standalone: true,
  imports: [
    NgClass,
    MatCardModule,
    MatIconModule,
    MatTooltipModule,
    QuizQuestionComponent,
    QuizHeaderComponent,
    QuizContentComponent,
    ScoreboardComponent,
    CodeSnippetComponent,
    VerdictNoticeComponent,
    IntroExposedTextDirective
  ],
  templateUrl: './quiz.component.html',
  styleUrls: ['./quiz.component.scss'],
  animations: [ChangeRouteAnimation.changeRoute],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'onGlobalKey($event)',
    '(window:focus)': 'onWindowFocus()',
    '(window:scroll)': 'onWindowScroll()',
    '(window:resize)': 'onWindowResize()'
  }
})
export class QuizComponent implements OnInit, AfterViewInit {
  // ── injects ─────────────────────────────────────────────────────
  private readonly dialog = inject(MatDialog);
  private readonly dotStatusService = inject(QuizDotStatusService);
  private readonly nextButtonStateService = inject(NextButtonStateService);
  private readonly quizNavigationService = inject(QuizNavigationService);
  private readonly quizPersistence = inject(QuizPersistenceService);
  private readonly progressionService = inject(QuizProgressionService);
  private readonly topicQuizAttempts = inject(TopicQuizAttemptService);
  private readonly quizResetService = inject(QuizResetService);
  private readonly quizRouteService = inject(QuizRouteService);
  public readonly quizService = inject(QuizService);
  private readonly topicQuizTypeRegistry = inject(TopicQuizTypeRegistry);
  private readonly quizQuestionManagerService = inject(
    QuizQuestionManagerService
  );
  private readonly verdicts = inject(QuestionVerdictService);
  private readonly quizSetupService = inject(QuizSetupService);
  public readonly quizStateService = inject(QuizStateService);
  private readonly selectedOptionService = inject(SelectedOptionService);
  private readonly selectionMessageService = inject(SelectionMessageService);
  private readonly timerService = inject(TimerService);
  public readonly activatedRoute = inject(ActivatedRoute);
  public readonly cdRef = inject(ChangeDetectorRef);
  public readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly answerAnnouncementCoordinator = inject(
    AnswerAnnouncementCoordinatorService
  );
  private readonly documentTitle = inject(Title);

  /**
   * The document title captured the FIRST time this instance ever applies
   * a quiz-specific title — the real pre-quiz value (normally the static
   * "Angular Quiz Platform" from index.html), restored on destroy. Captured
   * only once (never overwritten by a later quiz-title write) so a genuine
   * quiz-to-quiz change mid-instance still restores to the true original,
   * not to an intermediate quiz title.
   */
  private originalDocumentTitle: string | null = null;

  // ── viewChilds ──────────────────────────────────────────────────
  readonly quizQuestionComponent = viewChild(QuizQuestionComponent);
  readonly quizHeader = viewChild(QuizHeaderComponent);
  // Pre-existing, independently broken: `<aqp-shared-option>` lives several
  // component-template boundaries below this one (QuizComponent -> ... ->
  // AnswerComponent -> SharedOptionComponent), so a viewChild query from
  // here can never resolve it — confirmed live, not assumed. Kept only
  // because quiz-setup.service.ts's restart flow still references it
  // (`host.sharedOptionComponent?.()?.generateOptionBindings()`, itself
  // therefore already a silent no-op); out of scope for the navigation-
  // speech fix this field's removal would otherwise be part of.
  readonly sharedOptionComponent = viewChild(SharedOptionComponent);
  readonly nextButtonTooltip = viewChild<MatTooltip>('nextButton');
  private readonly nextButtonEl =
    viewChild<ElementRef<HTMLButtonElement>>('nextBtnEl');
  private readonly showResultsButtonEl =
    viewChild<ElementRef<HTMLButtonElement>>('showResultsBtn');

  /**
   * Focus follows a CORRECT answer to the button that moves on: Next, or Show Results on the final question. A hand-off only: nothing
   * advances. The same pattern as Weak Areas Practice (a resolution seen on this visit, focus once, in the render hook, no timer), with
   * Topic Quiz's own rules:
   *  - only a backend-CONFIRMED correct resolution (single answer correct, or every required answer of a multi-answer question); a
   *    partial selection, a wrong answer and a timer expiry never move focus;
   *  - only for an answer given on THIS visit (`wasInteractedThisVisit`), or for a browser RELOAD of this very question whose restored
   *    verdict is already correct (focus is restored once the arrival focus is in place). A revisit (Previous / Next / dots) and a typed
   *    or bookmarked URL are neither, so they never move focus;
   *  - for an answer given now, only after the outcome has been ANNOUNCED (the persistent announcer's next delivery), so the feedback /
   *    explanation is not talked over by the button name (a reload has no new outcome to announce);
   *  - the destination must be enabled (Next) or shown and allowed (Show Results);
   *  - once per resolution: the latch is released when the question is no longer resolved-correct (restart, new attempt).
   */
  /**
   * The persistent visual cue on Next / Show Results (a gentle CSS pulse, see quiz.component.scss): ON while this question is
   * backend-confirmed CORRECT, or EXPIRED, and its way forward is open. Derived entirely from signals that already exist (the verdict, the timer,
   * the buttons' own enabled rules), so nothing new is stored and it comes back by itself when a refresh restores the verdict. It does
   * not depend on keyboard focus, and a wrong answer, a partial selection or a timer expiry never turn it on.
   */
  advanceCue(): boolean {
    const state = this.currentVerdictState();
    const resolvedCorrect =
      state?.phase === 'resolved' && state.isResolvedCorrect === true;
    // TODO #81: an EXPIRED question (a normal expiry, or the expiry restored after a refresh) also marks its open way forward. A wrong or partial selection
    // while the timer is running, a pending check and a verification error never do.
    const expired = state?.phase === 'expired';
    if (!resolvedCorrect && !expired) return false;
    if (resolvedCorrect && this.currentQuestionTimerExpired()) return false;
    return this.shouldShowNextButton()
      ? this.nextButtonEnabled()
      : this.shouldShowResultsButton && this.resultsButtonEnabled;
  }

  private focusedForResolutionIndex: number | null = null;
  private seqWhenResolved: number | null = null;
  /**
   * The announcement count seen while THIS question's current answer was being verified (phase `checking`). ariaNotify() delivers the outcome
   * in the same flush that the verdict resolves, so "announced after resolution" can already be true when the resolution is first seen
   * (the completing pick of a multi-answer question). Anything counted after this baseline belongs to the answer being resolved; an earlier
   * partial or wrong answer's announcement does not (each answer re-enters `checking` and moves the baseline). Per question index.
   */
  private checkingBaseline: { idx: number; seq: number; focused: Element | null } | null = null;
  private readonly focusAdvanceOnCorrectResolution = effect(() => {
    const idx = this.currentQuestionIndex();
    const state = this.currentVerdictState();
    const announced = this.answerAnnouncementCoordinator.announcementSeq();
    if (state?.phase === 'checking')
      this.checkingBaseline = { idx, seq: announced, focused: document.activeElement };
    const resolvedCorrect =
      state?.phase === 'resolved' && state.isResolvedCorrect === true;
    if (!resolvedCorrect) {
      this.seqWhenResolved = null;
      if (this.focusedForResolutionIndex === idx)
        this.focusedForResolutionIndex = null;
      return;
    }
    if (this.seqWhenResolved === null) this.seqWhenResolved = announced;
    if (this.focusedForResolutionIndex === idx) return;
    if (this.currentQuestionTimerExpired()) return;
    // Two ways in. (1) An answer given on THIS visit: wait until its outcome has been announced. (2) A browser RELOAD of this question
    // (the direct-entry question): the restored correct verdict is the state, there is no new outcome to announce, and the arrival
    // focus on the header logo must already be in place so Next is focused AFTER it, not stolen by it. A revisit (Previous / Next /
    // dots) is neither: it clears the direct entry, so it never moves focus.
    const answeredNow = this.quizStateService.wasInteractedThisVisit(idx);
    const restoredByReload =
      !answeredNow &&
      loadedNavigationType() === 'reload' &&
      this.quizNavigationService.directEntryIndexSig() === idx &&
      this.arrivalFocusedIndex() === idx;
    if (!answeredNow && !restoredByReload) return;
    const announcedBaseline =
      this.checkingBaseline?.idx === idx ? this.checkingBaseline.seq : this.seqWhenResolved;
    if (answeredNow && announced <= announcedBaseline) return; // the outcome has not been announced yet
    const isLast = !this.shouldShowNextButton();
    const enabled = isLast
      ? this.shouldShowResultsButton && this.resultsButtonEnabled
      : this.nextButtonEnabled();
    if (!enabled) return;
    this.focusedForResolutionIndex = idx;
    afterNextRender(
      () => {
        const button = (
          isLast ? this.showResultsButtonEl() : this.nextButtonEl()
        )?.nativeElement;
        if (!button || button.disabled) return;
        // The user may have moved to another question since this was queued: never take focus back.
        if (this.currentQuestionIndex() !== idx) return;
        // Nor from a control the user moved to on this question while the answer was still being verified (the element that held focus
        // when the check began, still in the page, no longer has it).
        const held = this.checkingBaseline?.idx === idx ? this.checkingBaseline.focused : null;
        if (held?.isConnected && document.activeElement !== held) return;
        // A visible ring even though this focus is programmatic (a mouse click on an option makes :focus-visible not match); kept for
        // as long as the button really holds focus, including across a window blur (see focusWithRing).
        focusWithRing(button, 'auto-focus-ring');
      },
      { injector: this.injector }
    );
  });
  // The projected question heading (declared in THIS component's own
  // template at quiz.component.html, even though it ends up rendered
  // inside QuizContentComponent's projection slot).
  readonly qTextHeading = viewChild<ElementRef<HTMLHeadingElement>>('qText');

  // Identity latch for the route-focus effect below: the question index
  // this component last moved focus FOR. Gates on currentQuestionIndex()
  // actually changing to a NEW value — not a one-shot boolean — so Next/
  // Previous (which reuse this same instance) refocus too, while an
  // answer click, a feedback update, or a timer tick (none of which change
  // this index) never re-trigger it.
  // The question whose arrival focus has SUCCEEDED (set only after the logo really holds focus), and the one whose
  // attempt is queued for after the next render (so repeated effect runs queue it only once).
  private lastFocusedQuestionIndex: number | null = null;
  private pendingFocusIndex: number | null = null;
  /** The question whose arrival focus (the header logo) has been placed; a signal so the Next-focus restore after a refresh can wait for it. */
  private readonly arrivalFocusedIndex = signal<number | null>(null);
  /**
   * Set with `arrivalFocusedIndex`, for an arrival by in-quiz navigation only (Previous, Next, the dots, the keyboard): the element that
   * holds the arrival focus (the header logo), and the announcement count BEFORE the question-arrival announcement was queued. Both are
   * null for the initial arrival (a cold start, a reload, "back to the last question"), which has no arrival announcement.
   */
  private arrivalFocusElement: Element | null = null;
  private arrivalAnnouncementBaseline: number | null = null;

  /**
   * Revisiting a RESOLVED question moves focus to the button that moves on, like answering it does (focusAdvanceOnCorrectResolution
   * above, which owns an answer given on THIS visit and a reload): Next, or Show Results on the final question.
   *  - resolved means what the backend says: a confirmed CORRECT resolution or an `expired` verdict (a timed-out question). Nothing
   *    else (unanswered, a wrong or partial answer, a check in flight or failed) ever gets this focus;
   *  - a revisit only: an arrival by in-quiz navigation (the arrival focus on the header logo is in place and its arrival announcement has
   *    been DELIVERED, so the button name is neither talked over nor repeated). Not an answer given on this visit, not the live expiry
   *    of this visit (the explanation and its announcement own that), and not the initial arrival;
   *  - the destination must be enabled (Next) or shown and allowed (Show Results), and rendered: the focus call is in the render hook;
   *  - once per arrival, and only if the user has not moved focus since the arrival focus (a Tab, a click).
   * Nothing is restarted, re-verified, re-announced or scored: it only moves focus. The persistent pulse (advanceCue) is unchanged.
   */
  private revisitFocusedFor: number | null = null;
  private readonly focusAdvanceOnResolvedRevisit = effect(() => {
    const idx = this.currentQuestionIndex();
    const state = this.currentVerdictState();
    const announced = this.answerAnnouncementCoordinator.announcementSeq();
    const arrived = this.arrivalFocusedIndex() === idx;
    // Leaving the question ends its arrival: coming back later is a new one.
    if (this.revisitFocusedFor !== null && this.revisitFocusedFor !== idx)
      this.revisitFocusedFor = null;
    const isLast = !this.shouldShowNextButton();
    const destinationEnabled = isLast
      ? this.shouldShowResultsButton && this.resultsButtonEnabled
      : this.nextButtonEnabled();
    if (
      !shouldFocusAdvanceOnRevisit({
        arrived,
        arrivalAnnouncementBaseline: this.arrivalAnnouncementBaseline,
        announced,
        alreadyFocusedThisArrival: this.revisitFocusedFor === idx,
        phase: state?.phase,
        isResolvedCorrect: state?.isResolvedCorrect,
        answeredThisVisit: this.quizStateService.wasInteractedThisVisit(idx),
        liveTimerExpiry: this.isLiveTimerExpiryForCurrentQuestion(),
        destinationEnabled
      })
    )
      return;
    this.revisitFocusedFor = idx;
    afterNextRender(
      () => {
        if (this.currentQuestionIndex() !== idx) return;
        // The user moved on since the arrival focus (a Tab, a click): never take focus back.
        const active = document.activeElement;
        if (
          active &&
          active !== document.body &&
          active !== this.arrivalFocusElement
        )
          return;
        const button = (
          isLast ? this.showResultsButtonEl() : this.nextButtonEl()
        )?.nativeElement;
        if (!button || button.disabled) return;
        focusWithRing(button, 'auto-focus-ring');
      },
      { injector: this.injector }
    );
  });

  // ── remaining variables ─────────────────────────────────────────
  readonly currentQuestion = signal<QuizQuestion | null>(null);
  readonly quiz = signal<Quiz | null>(null);
  readonly quizId = signal<string>('');
  readonly question = signal<QuizQuestion | null>(null);
  readonly questions = signal<QuizQuestion[]>([]);
  readonly questionsArray = signal<QuizQuestion[]>([]);
  readonly questionsList = this.quizService.questionsSig;
  readonly answers = signal<Option[]>([]);
  readonly selectionMessage = this.selectionMessageService.selectionMessageSig;

  /**
   * The CURRENT question's backend verdict state, or null if it has none yet.
   *
   * `this.verdicts.states()` is read FIRST, unconditionally, purely to put
   * QuestionVerdictService's reactive state signal into this computed's
   * dependency set before anything else runs. `verdictStateForDisplayIndex`
   * below reads `quizService.quizId`/`getQuestionsInDisplayOrder()` as plain,
   * NON-reactive property/method access and early-returns `null` when either
   * is momentarily unavailable (e.g. a brief window right after Restart, while
   * the route/quizId is still settling) — a computed's dependency set is only
   * what it read on its LAST run, so if that early return fires on the FIRST
   * evaluation, `_states` is never read at all, and the verdict later
   * resolving correctly can never invalidate this memo again: Next stays
   * stuck on whatever this computed decided that one time, forever. Reading
   * the signal unconditionally first — regardless of which branch the helper
   * below then takes — guarantees this computed re-evaluates on every future
   * verdict change no matter how the FIRST evaluation went.
   */
  private readonly currentVerdictState = computed(() => {
    this.verdicts.states();
    return verdictStateForDisplayIndex(
      this.quizService,
      this.currentQuestionIndex(),
      this.verdicts
    );
  });

  /**
   * May the user move past this INTERMEDIATE question — Next, keyboard
   * advancement, and a forward dot-jump all read exactly this. Backend-verdict
   * only: never `option.correct`, never any other client-side answer data.
   *
   * A DIFFERENT, deliberately separate policy governs the FINAL question's
   * own submission — see `finalQuestionCanSubmit` below. Conflating the two
   * would make either "a partial multi-answer question is not a permitted way
   * to leave THIS question" (here) or "Results does not require the last
   * answer to be correct" (there) an unreadable special case of the other.
   *
   * See `blocksIntermediateProgression` for the rule: at least one option selected with a completed backend response (a
   * resolved or incomplete verdict, correct or not), or a server-confirmed `expired` phase, unblocks. Nothing selected
   * (including after deselecting everything), a check still in flight, or a failed check blocks. Leaving this way
   * never marks an incorrect or partial answer correct, awards nothing and reveals no explanation.
   *
   * Timer expiry is checked FIRST, ahead of the verdict, for the same reason
   * the keyboard handler already carried its own `timerExpired` check
   * (quiz-setup.service.ts): once the countdown has run out for this question,
   * progression must not wait on `revealExpiredQuestion()` — which may still be
   * pending, or could itself fail — that request only fetches the reveal text,
   * it does not gate advancing. This preserves the existing timer-expiry
   * behavior unchanged; it does not introduce a new bypass, because expiry is
   * server-authorized (the signed per-question deadline), not a client claim.
   */
  readonly currentVerdictBlocksProgression = computed<boolean>(() => {
    if (this.currentQuestionTimerExpired()) return false;
    const state = this.currentVerdictState();
    return blocksIntermediateProgression(
      state?.phase,
      (state?.selectedOptionTexts.length ?? 0) > 0,
      state?.isResolvedCorrect ?? null
    );
  });

  /**
   * May the FINAL question submit to Results? The SAME rule as every earlier question: a backend-verified attempt (correct, incorrect
   * or partial) or an authoritative expired verdict. Unanswered, in-flight, failed, or a local timeout the server has not
   * confirmed, blocks Results. Unlike Next (`currentVerdictBlocksProgression`), a local timer expiry is not enough here.
   */
  readonly finalQuestionCanSubmit = computed<boolean>(() => {
    const state = this.currentVerdictState();
    return !questionBlocksResults(
      state?.phase,
      (state?.selectedOptionTexts.length ?? 0) > 0,
      state?.isResolvedCorrect ?? null
    );
  });

  /**
   * Has the timer already run out for the CURRENT question? Read directly by
   * both computeds above (not only through one of them), so Next and Results
   * share the identical expiry carve-out.
   */
  private currentQuestionTimerExpired(): boolean {
    return (
      this.timerService.expiredForQuestionIndexSig() ===
      this.quizService.getCurrentQuestionIndex()
    );
  }

  /**
   * A LIVE timer expiry for the CURRENT question only — mirrors
   * heading-inputs.ts's own `isTimedOut` exactly (excluding a stale
   * "already expired before this visit" revisit via `expiredOnArrivalSig`,
   * per that file's own comment), NOT the simpler check above.
   *
   * No longer drives any heading ARIA: the heading is never a live region (its role changing at expiry made Narrator read the first
   * option after the explanation). A genuine timeout's explanation is spoken through the persistent announcer instead, from
   * QuizContentComponent (AnswerAnnouncementCoordinatorService.announceTimeoutExplanation).
   */
  /**
   * The explanation a LIVE timer expiry revealed for the CURRENT question, as plain text; '' otherwise. While it is set, the heading's
   * visible copy is hidden from assistive technology and ONE exposed text node carries this text (the verified exposed-text pattern),
   * so Narrator reads the whole explanation as one phrase inside one rectangle instead of one stop / rectangle per wrapped line.
   */
  readonly timeoutExplanationSpoken = computed<string>(() => {
    const explanation = this.answerAnnouncementCoordinator.timeoutExplanation();
    return explanation &&
      explanation.index === this.currentQuestionIndex() &&
      this.isLiveTimerExpiryForCurrentQuestion()
      ? explanation.text
      : '';
  });

  readonly isLiveTimerExpiryForCurrentQuestion = computed<boolean>(() => {
    const idx = this.currentQuestionIndex();
    const efi = this.timerService.expiredForQuestionIndexSig?.();
    const eoa = this.timerService.expiredOnArrivalSig?.();
    return efi === idx && eoa !== idx;
  });

  /**
   * Recovery notice for a FAILED (or timed-out) answer check.
   *
   * A failed `/check` is never a verdict — nothing is scored and nothing
   * advances — but silently leaving the question blocked was a dead end. This
   * says so, and offers a retry of the CURRENT question's unchanged selection.
   * When the failure is on another question, it says that instead (Results stays
   * unavailable until that one is retried). Null when nothing has failed.
   */
  readonly verdictNotice = computed<VerdictNotice | null>(() => {
    const current = this.currentVerdictState();
    const quizId = this.quizId() || this.quizService.quizId || undefined;
    return buildVerdictNotice(
      current?.phase,
      this.verdicts.hasFailedVerdicts(quizId)
    );
  });

  /** Resend the failed check for the current question. No-op unless it actually failed. */
  retryVerdictCheck(): void {
    this.selectedOptionService.retryVerdict(this.currentQuestionIndex());
  }
  combinedQuestionData = signal<QuestionPayload | null>(null);
  readonly questionIndex = signal<number>(0);
  readonly currentQuestionIndex = signal<number>(0);
  readonly totalQuestions = signal<number>(0);
  readonly progressSig = signal<number>(0);
  questionToDisplaySig = signal<string>('');
  readonly optionsToDisplaySig = signal<Option[]>([]);
  readonly explanationToDisplay = signal<string>('');
  readonly isQuizLoaded = signal<boolean>(false);
  readonly isQuizDataLoaded = signal<boolean>(false);
  public isQuizRenderReadySig = signal<boolean>(false);
  readonly quizAlreadyInitialized = signal<boolean>(false);
  readonly hasOptionsLoaded = signal<boolean>(false);
  public readonly shouldRenderOptions = signal<boolean>(false);
  readonly previousIndex = signal<number | null>(null);
  readonly isNavigatedByUrl = signal<boolean>(false);
  readonly navigatingToResults = signal<boolean>(false);
  /**
   * Clicking an option enables the legacy `isButtonEnabled` signal on its own
   * (single: deterministic on first click; multi: on any selection) — before
   * the backend has said anything about correctness. `currentVerdictBlocksProgression`
   * is the override: it is backend-verdict-only and wins whenever it says no,
   * regardless of what the click-time signal already set.
   */
  readonly nextButtonEnabled = computed(() =>
    isNextEnabled(
      this.nextButtonStateService.isButtonEnabled(),
      this.currentVerdictBlocksProgression(),
      this.currentVerdictState()?.phase
    )
  );
  animationStateSig = signal<AnimationState>('none');

  combinedQuestionDataView = computed(() => {
    const payload = this.combinedQuestionData();

    // REACTIVITY FIX: track the questions signal so this computed re-runs when
    // quiz data finishes loading. The URL-override below reads the plain
    // `quizService.questions` GETTER (not a signal), so without this the gate
    // can compute once with no data, return empty options (@if fails, the
    // question component never renders), and never recompute when data arrives
    // — the cold-load "options never show" bug (worse on slow envs).
    this.quizService.questionsSig();

    // URL-AUTHORITATIVE OVERRIDE: when the user has navigated directly to
    // /question/{quizId}/{N}, the URL is the only source we trust. Any
    // payload whose question doesn't match the URL question is a stale
    // emission (typically Q1 leaking through during the multi-step
    // initialization chain) and must NOT render. We synthesize the
    // payload from the URL-resolved question instead.
    try {
      const m = window.location.pathname.match(QUESTION_ROUTE_REGEX);
      if (m) {
        const urlIdx = Number(m[1]) - 1;
        const urlQ = this.quizService.questions?.[urlIdx];
        if (urlQ?.options?.length) {
          const urlText = norm(urlQ.questionText);
          const payloadText = norm(payload?.question?.questionText);
          if (!payloadText || urlText !== payloadText) {
            return {
              question: urlQ,
              options: urlQ.options,
              explanation: urlQ.explanation ?? ''
            };
          }
        }
      }
    } catch (err: unknown) {
      swallow('quiz.component.ts', err); /* non-browser env */
    }

    if (!payload?.question) return payload;

    const shuffled = this.quizService.shuffledQuestions;
    const isShuffleActive =
      this.quizService.isShuffleEnabled() && shuffled?.length > 0;
    if (isShuffleActive) {
      const idx = this.currentQuestionIndex() ?? 0;
      const correctQ = shuffled[idx];
      if (correctQ) {
        // ALWAYS use shuffled data when shuffle is active
        return {
          question: correctQ,
          options: correctQ.options ?? [],
          explanation: correctQ.explanation ?? ''
        };
      }
    }
    return payload;
  });

  // Derive the displayed question text from the URL-authoritative
  // combinedQuestionDataView rather than questionToDisplaySig directly.
  // questionToDisplaySig is written from many code paths (some still
  // emit Q1's text on direct URL nav to /question/.../5), and binding
  // its raw stream caused Q1's question text to render alongside Q5's
  // options. The view computed already enforces the URL question, so
  // routing the text through it makes both pieces consistent.
  // Also re-attaches the "(Select N correct answers)" banner for
  // multi-answer questions — the inline display path would otherwise
  // drop it because we're synthesising from raw URL question data.
  readonly questionToDisplayTextView = computed(() => {
    const view = this.combinedQuestionDataView();
    const baseText = (
      view?.question?.questionText ??
      this.questionToDisplaySig() ??
      ''
    ).trim();
    if (!baseText) return '';

    // THE COUNT IS DECLARED, NOT COUNTED.
    //
    // This filtered `option.correct` over the rendered options, which made the
    // banner an answer-key derivative: API-sourced options carry no `correct`,
    // so the count was always 0 and the banner silently vanished. It is also
    // why a shuffled question needed a canonical re-lookup by text before the
    // first selection — the view's options were empty and the count collapsed.
    //
    // `correctCount` is CARDINALITY, not identity: how many options are right,
    // never which. `/questions` ships it deliberately (the number has always
    // been on screen before the user answers), and TopicQuizTypeRegistry stores
    // it keyed by question text — so this is a metadata read, and neither the
    // options nor the pristine bank are consulted at all.
    //
    // FAILS CLOSED. `null` means the API has not told us, and an undeclared
    // count renders NO banner rather than a reconstructed one. Showing nothing
    // is the same state every single-answer question is already in.
    const declaredCount = this.topicQuizTypeRegistry.correctCountOf(baseText);
    if (declaredCount === null || declaredCount <= 1) return baseText;

    // Both helpers already exist and are the single sources of truth for their
    // half: the manager owns the wording and pluralisation, `withCorrectCountBanner`
    // owns the markup that downstream code detects by class.
    const banner =
      this.quizQuestionManagerService.getNumberOfCorrectAnswersText(
        declaredCount,
        view?.options?.length
      );
    return withCorrectCountBanner(baseText, banner);
  });

  // ── Template getters ──────────────────────────────────────────
  readonly showPaging = computed(
    () => this.isQuizDataLoaded() && this.totalQuestions() > 0
  );

  readonly shouldShowPrevButton = computed(
    () => this.getEffectiveQuestionIndex() > 0
  );

  readonly shouldShowRestartButton = computed(() => {
    const idx = this.getEffectiveQuestionIndex();
    const serviceCount = this.quizService.questions?.length || 0;
    const effectiveTotal = Math.max(this.totalQuestions(), serviceCount);
    return idx > 0 && idx <= effectiveTotal - 1;
  });

  readonly shouldShowNextButton = computed(() => {
    const serviceCount = this.quizService.questions?.length || 0;
    const effectiveTotal = Math.max(this.totalQuestions(), serviceCount);
    return this.getEffectiveQuestionIndex() < effectiveTotal - 1;
  });

  questions$: Observable<QuizQuestion[]> = this.quizService.questions$;
  currentQuestion$ = this.quizStateService.currentQuestion$;
  subscriptions: Subscription = new Subscription();
  public questionToDisplay$ = toObservable(this.questionToDisplayTextView);
  displayState$ = this.quizStateService.displayState$;
  lastLoggedIndex = -1;
  public answeredQuestionIndices = new Set<number>();
  public _processingOptionClick = false;
  public _lastClickTime = 0;
  public _lastOptionId = -1;
  private scrollIndicatorEl: HTMLElement | null = null;

  constructor() {
    this.quizSetupService.wireConstructor(this);

    // Re-assert SHOW_RESULTS_MSG when the user lands back on the last question
    // from Results. Runs as the index/total signals settle after the rebuild.
    effect(() => this.restoreShowResultsMessageOnReturn());

    // Browser tab title fix: the document title set by index.html
    // ("Angular Quiz Platform") never updated for a Topic Quiz in progress — it
    // stayed generic through Introduction, every question, and Next/
    // Previous. `quizService.selectedQuizSig()` is the SAME root-singleton
    // signal IntroductionComponent already populates with the full `Quiz`
    // object (via `setSelectedQuiz()`) before the user ever reaches this
    // component, and `quiz-content-loader.service.ts` populates it
    // independently too (covers a direct deep-link entry that skips
    // Introduction). Reading it here — rather than loading quiz metadata a
    // second time — needs no new network call and can never expose an
    // answer or explanation: `milestone` is the same public catalog name
    // already shown on the Introduction page and the Quiz Selection tile.
    // Driven by the signal (not a one-shot constructor read) so a genuine
    // quiz-to-quiz change, however unlikely under the current routing,
    // still updates the title rather than leaving a stale one.
    effect(() => {
      const milestone = this.quizService.selectedQuizSig()?.milestone;
      if (!milestone) return;
      const next = topicQuizDocumentTitle(milestone);
      if (this.documentTitle.getTitle() === next) return;
      if (this.originalDocumentTitle === null) {
        this.originalDocumentTitle = this.documentTitle.getTitle();
      }
      this.documentTitle.setTitle(next);
    });

    // Start each question at the existing top-left logo link, including
    // initial entry and Next/Previous. Same-question answer, feedback and
    // timer updates must not reclaim focus. No Tab-order changes or
    // window-focus handlers are needed.
    // Keep the existing Next/Previous arrival announcement; cold entry
    // still uses focus alone. Narrator speech and cursor geometry need a
    // manual retest with this new focus target.
    effect(() => {
      const idx = this.currentQuestionIndex();
      const qa = this.combinedQuestionDataView();
      // Reading the header signal makes this effect run again when the header is created, so an attempt that found no
      // header is retried then — no timers or polling.
      this.quizHeader();
      const ready = !!qa?.options?.length;
      if (!ready) return;
      if (
        idx === this.lastFocusedQuestionIndex ||
        idx === this.pendingFocusIndex
      )
        return;
      const isInitialArrival = this.lastFocusedQuestionIndex === null;
      this.pendingFocusIndex = idx;

      // afterNextRender's callback is automatically cancelled by Angular if
      // `this.injector` (this component) is destroyed before the next
      // render happens — e.g. the user navigates away to Results entirely
      // while this is still pending — so no extra destroy-guard is needed.
      // It also runs strictly AFTER OptionInteractionEffectsService's own
      // Q→Q cleanup (a synchronous effect that clears the announcer on
      // every index change) has already run for this SAME transition, so
      // that cleanup's clear can never land after this write and wipe it
      // out — the two are different effects on different components, with
      // no other ordering guarantee between them.
      afterNextRender(
        () => {
          this.pendingFocusIndex = null;
          // Ignore a queued transition superseded by faster navigation.
          if (this.currentQuestionIndex() !== idx) return;
          // The arrival focus goes to the QUESTION TEXT (like Interview Mode), except for a resolved revisit and a reload, which keep the
          // header logo so Next / Show Results takes focus after it (see arrivalFocusTarget). Nothing is consumed if the target could not
          // be focused (not rendered yet, no header): the effect retries when its inputs next change.
          const verdict = this.currentVerdictState();
          const target = arrivalFocusTarget({
            isInitialArrival,
            reloaded:
              loadedNavigationType() === 'reload' &&
              this.quizNavigationService.directEntryIndexSig() === idx,
            phase: verdict?.phase,
            isResolvedCorrect: verdict?.isResolvedCorrect,
            answeredThisVisit: this.quizStateService.wasInteractedThisVisit(idx),
            liveTimerExpiry: this.isLiveTimerExpiryForCurrentQuestion()
          });
          if (target === 'question-text') {
            const text = this.qTextHeading()?.nativeElement;
            if (!text?.textContent?.trim()) return;
            // The page is brought to the top BEFORE the text takes focus (as Interview Mode does): Next / Previous / the dots scroll
            // there smoothly after the navigation settles, which is after this focus, and Narrator's rectangle is drawn where the text
            // is at the moment of focus, so a scroll that follows leaves it behind. At the top already, that later scroll does nothing.
            if (window.scrollY > 0) {
              window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
            }
            // The same heading node serves every question: blur first so that a real focus event reaches Narrator for the new one.
            if (document.activeElement === text) text.blur();
            text.focus({ preventScroll: true });
            if (document.activeElement !== text) return;
            // The focus itself announces the question: no second (arrival) announcement, and no revisit focus (it is unresolved).
            this.arrivalFocusElement = text;
            this.arrivalAnnouncementBaseline = null;
            this.lastFocusedQuestionIndex = idx;
            this.arrivalFocusedIndex.set(idx);
            return;
          }
          if (!this.quizHeader()?.focusLogo()) return;
          // For the revisit focus (focusAdvanceOnResolvedRevisit): who holds the arrival focus, and the announcement count before this
          // arrival's own announcement is queued. Only an in-quiz navigation announces its arrival.
          this.arrivalFocusElement = document.activeElement;
          this.arrivalAnnouncementBaseline = isInitialArrival
            ? null
            : this.answerAnnouncementCoordinator.announcementSeq();
          this.lastFocusedQuestionIndex = idx;
          this.arrivalFocusedIndex.set(idx);
          if (!isInitialArrival) {
            this.answerAnnouncementCoordinator.announceQuestionArrival();
          }
        },
        { injector: this.injector }
      );
    });

    this.destroyRef.onDestroy(() => {
      this.removeScrollIndicator();
      this.quizSetupService.runOnDestroy(this);
      // Never leave the tab titled for a quiz the user has left — restores
      // whatever was genuinely there before THIS instance ever changed it.
      if (this.originalDocumentTitle !== null) {
        this.documentTitle.setTitle(this.originalDocumentTitle);
        this.originalDocumentTitle = null;
      }
    });
  }

  async ngOnInit(): Promise<void> {
    return this.quizSetupService.runOnInit(this);
  }

  async ngAfterViewInit(): Promise<void> {
    return this.quizSetupService.runAfterViewInit(this);
  }

  async onGlobalKey(event: KeyboardEvent): Promise<void> {
    return this.quizSetupService.runOnGlobalKey(this, event);
  }

  onWindowFocus(): void {
    if (!this.quizStateService.isLoading()) {
      const idx = this.quizService.getCurrentQuestionIndex();
      const total = this.totalQuestions();
      if (idx >= 0 && idx < total) {
        this.quizService.updateBadgeText(idx + 1, total);
      }
      this.cdRef.markForCheck();
    }
  }

  onWindowScroll(): void {
    this.checkScrollIndicator();
  }

  onWindowResize(): void {
    this.checkScrollIndicator();
  }

  checkScrollIndicator(): void {
    const quizCard = document.querySelector('.quiz-card');
    if (!quizCard) {
      this.removeScrollIndicator();
      return;
    }
    const cardRect = quizCard.getBoundingClientRect();
    const shouldShow = cardRect.bottom - window.innerHeight > 80;
    if (shouldShow && !this.scrollIndicatorEl) {
      this.createScrollIndicator();
    } else if (!shouldShow && this.scrollIndicatorEl) {
      this.removeScrollIndicator();
    }
  }

  scrollToBottom(): void {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth'
    });
  }

  async initializeQuizId(): Promise<string | null> {
    let quizId = this.quizService.getCurrentQuizId();
    if (!quizId) {
      const routeQuizId = this.activatedRoute.snapshot.paramMap.get('quizId');
      if (routeQuizId) {
        quizId = routeQuizId;
        this.quizService.setQuizId(routeQuizId);
      }
    }
    if (!quizId) {
      await this.router.navigate(['/select']);
      return null;
    }
    return quizId;
  }

  initializeQuestionIndex(): void {
    const idx = this.quizRouteService.getRouteQuestionIndex(
      this.activatedRoute,
      this.router
    );
    this.currentQuestionIndex.set(idx);
    this.quizService.setCurrentQuestionIndex(idx);
    try {
      localStorage.setItem(SK_SAVED_QUESTION_INDEX, JSON.stringify(idx));
    } catch (err: unknown) {
      console.error('Failed to persist question index to localStorage:', err);
    }
  }

  public normalizeQuestionIndex(rawIndex: number | undefined): number {
    const current = this.currentQuestionIndex();
    if (!Number.isInteger(rawIndex)) return current;
    const idx = Number(rawIndex);
    const total = this.totalCount;
    if (idx === current) return idx;
    if (idx === current + 1) return current;
    if (total > 0 && idx >= total && idx - 1 >= 0 && idx - 1 < total)
      return idx - 1;
    return idx;
  }

  public onOptionSelected(
    option: SelectedOption,
    isUserAction: boolean = true
  ): Promise<void> {
    return this.quizSetupService.onOptionSelected(this, option, isUserAction);
  }

  resetQuestionState(): void {
    this.quizResetService.resetQuestionServiceState();
    this.currentQuestion.set(null);
    this.question.set(null);
    this.optionsToDisplaySig.set([]);
    this.quizQuestionComponent()?.resetFeedback?.();
    this.quizQuestionComponent()?.resetState?.();
    this.cdRef.markForCheck();
  }

  /**
   * Is a score-relevant verdict still pending, or failed?
   *
   * Delegates to the verdict service, which owns the state — scoring readiness
   * must not be re-derived per call site or the two gates could disagree.
   */
  /**
   * May Results NOT be shown/submitted right now?
   *
   * Two layers: a quiz-wide BACKSTOP (any question's check still in flight or
   * failed — see `QuestionVerdictService.hasBlockingVerdicts`'s own doc for
   * why this should be unreachable for an EARLIER question once the
   * intermediate gate is in place, and exists mainly for the acknowledged
   * direct-route bypass), and the FINAL question's own selection-based
   * submission policy (`finalQuestionCanSubmit` — the same rule: a backend-verified attempt or an authoritative expiry).
   */
  private hasBlockingVerdicts(): boolean {
    const quizId = this.quizId() || this.quizService.quizId || undefined;
    if (this.verdicts.hasBlockingVerdicts(quizId)) return true;
    return !this.finalQuestionCanSubmit();
  }

  /**
   * RESULTS: shown AND enabled once the LAST question's own answer is backend-verified.
   *
   *  - VISIBLE (`shouldShowResultsButton`): this is the last question and ITS OWN answer has been backend-verified (any selected
   *    option the backend has answered: correct, incorrect or partial) or it carries an authoritative expired verdict.
   *  - ENABLED / allowed (`resultsButtonEnabled`, enforced again by `advanceToResults`): the same, plus the safeguards: no check
   *    anywhere in flight or failed.
   *
   * Earlier questions are NOT required to be answered, however the last question was reached (typed URL, progress dot, Next).
   * Skipped questions stay exactly what they are, unanswered: nothing is fabricated for them (no answer, no expiry, no
   * completion, no credit), and nothing reveals an explanation for an incorrect or partial answer.
   */
  public get resultsButtonEnabled(): boolean {
    return this.resultsEligible();
  }

  private resultsEligible(): boolean {
    return !this.hasBlockingVerdicts();
  }

  public get shouldShowResultsButton(): boolean {
    const serviceCount = this.quizService.questions?.length || 0;
    const effectiveTotal = Math.max(this.totalQuestions(), serviceCount);
    const idx = this.getEffectiveQuestionIndex();
    // The URL is authoritative for "which question am I on". On a rebuilt
    // component (browser Back from Results) `getEffectiveQuestionIndex()` can
    // still read 0 while the payload settles, which would never re-show the button.
    const urlIdx = this.getUrlQuestionIndex();
    // The rules live in results-visibility.ts. Every reactive read stays HERE, and the marker and the verdict are passed as thunks so they
    // are read exactly when they were before: only on the last question, the marker first (coming back from Results this must not depend
    // on the rebuilt component's question payload), then THIS question's own verified answer. Visibility, not eligibility: whole-quiz
    // eligibility is `resultsButtonEnabled`.
    return shouldShowResults({
      effectiveTotal,
      idx,
      urlIdx,
      hasReachedResults: () => this.hasReachedResultsThisAttempt(),
      canSubmitFinal: () => this.finalQuestionCanSubmit()
    });
  }

  // ── Results round-trip marker ───────────────────────────────────
  // Written on the way to Results, read when the user comes back to the last
  // question. Scoped to `<quizId>|<attemptId>` so it is self-invalidating:
  // Restart Quiz and a fresh attempt both mint a new attempt id, which stops a
  // stale marker from surfacing Show Results on an unanswered last question.

  /** 0-based question index straight off the URL, or -1 when unavailable. */
  private getUrlQuestionIndex(): number {
    try {
      return questionIndexFromPath(window.location.pathname);
    } catch (err: unknown) {
      swallow('quiz.component#getUrlQuestionIndex', err);
      return -1;
    }
  }

  private activeQuizId(): string {
    return (
      this.quizId() ||
      this.quizService.quizId ||
      this.activatedRoute.snapshot.paramMap.get('quizId') ||
      ''
    );
  }

  private markResultsReached(quizId: string): void {
    writeResultsReachedMarker(
      quizId,
      () => this.quizService.getCurrentAttemptId()
    );
  }

  private restoreShowResultsMessageOnReturn(): void {
    // Reactive deps. Reading the message itself is what makes this self-healing:
    // if the init/reset cascade later stomps it with a baseline, this effect
    // re-runs and re-asserts, instead of a one-shot write that gets lost.
    const currentMsg = this.selectionMessage();
    this.quizService.questionsSig();
    const signalIdx = this.currentQuestionIndex();
    const total = Math.max(
      this.totalQuestions(),
      this.quizService.questions?.length || 0
    );
    if (total <= 0) return;

    const idx = returnedToLastQuestionIndex(
      this.getUrlQuestionIndex(),
      signalIdx,
      total
    );
    if (idx === null) return;

    if (!this.hasReachedResultsThisAttempt()) return;

    // Once the user clicks on the restored question the normal pipeline owns
    // the message again — stop asserting so we never fight a real selection.
    if (this.quizStateService._hasUserInteracted?.has(idx)) return;
    if (currentMsg === SHOW_RESULTS_MSG) return;

    untracked(() => {
      // `selectionMessageSig` is keyed on quizService.currentQuestionIndexSig(),
      // so an override pushed at `idx` is ignored while that index is still the
      // stale 0 from the missed NavigationEnd. Repair it first — this is the
      // same pair of writes the route handler performs, just not skipped.
      if (this.currentQuestionIndex() !== idx)
        this.currentQuestionIndex.set(idx);
      if (this.quizService.getCurrentQuestionIndex() !== idx) {
        this.quizService.setCurrentQuestionIndex(idx);
      }

      this.selectionMessageService.forceNextButtonMessage(idx, {
        isLastQuestion: true
      });
      this.cdRef.markForCheck();
    });
  }

  private hasReachedResultsThisAttempt(): boolean {
    return hasResultsReachedMarker(
      this.activeQuizId(),
      () => this.quizService.getCurrentAttemptId()
    );
  }

  public handleQuizQuestionEvent(event: QuizQuestionEvent): void {
    switch (event.type) {
      case 'answer':
        // A genuine answer ends the "navigated here" state, so the FET may show
        // for the current view. The nav flag stays set across navigation (no
        // timer reset) and is cleared here on a real selection.
        this.quizNavigationService.setIsNavigatingToPrevious(false);
        this.quizSetupService.selectedAnswer(this, event.payload);
        break;
      case 'optionSelected':
        this.quizNavigationService.setIsNavigatingToPrevious(false);
        if (event.payload && (event.payload as any).option) {
          void this.onOptionSelected((event.payload as any).option);
        } else {
          void this.onOptionSelected(event.payload as any);
        }
        break;
      case 'explanationToDisplayChange':
        this.quizSetupService.onExplanationChanged(
          this,
          event.payload,
          event.index
        );
        break;
      case 'showExplanationChange':
        if (event.payload) {
          this.quizStateService.setDisplayState({
            mode: 'explanation',
            answered: true
          });
        }
        break;
    }
  }

  public async advanceToNextQuestion(): Promise<void> {
    // Independently enforced — never relies solely on the button's disabled
    // attribute, since the keyboard path (ArrowRight/Enter) calls this directly.
    if (this.currentVerdictBlocksProgression()) return;
    this.unlockNextQuestion();
    await this.quizSetupService.advanceQuestion(this, 'next');
    this.scrollToTop();
  }

  /**
   * Record that the attempt has reached a question, so QuizGuard accepts its route. Next and keyboard advancement record the one
   * immediately after the current question (the default); a forward dot-jump records exactly the question it names. The single
   * writer of the marker for the component. Guarded by the SAME `currentVerdictBlocksProgression`
   * this method already checked, so a call here always means the shared
   * progression gate just agreed to let the user leave.
   */
  private unlockNextQuestion(
    throughOneBased = this.currentQuestionIndex() + 2
  ): void {
    const quizId = this.quizId() || this.quizService.quizId || undefined;
    if (!quizId) return;
    const total = Math.max(
      this.totalQuestions(),
      this.quizService.questions?.length ?? 0,
      1
    );
    // The route is 1-based and currentQuestionIndex() is 0-based: by default the question UNLOCKED is the one right after the
    // current route position (Next); a dot click passes the exact question it names.
    this.progressionService.unlockThrough(quizId, throughOneBased, total);
  }
  public async advanceToPreviousQuestion(): Promise<void> {
    await this.quizSetupService.advanceQuestion(this, 'previous');
    this.scrollToTop();
  }

  // On question navigation, bring the new question to the top of the page (the
  // user may have scrolled down to the last option before pressing Next/Prev).
  private scrollToTop(): void {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      swallow('quiz.component#scrollToTop', err);
    }
  }
  public advanceToResults(): void {
    if (this.navigatingToResults()) return;

    // FINALIZATION GATE. Both entry points (this button and the keyboard
    // shortcut in quiz-setup.service) funnel through here, so the invariant is
    // enforced once rather than duplicated per caller.
    //
    // Scoring must not run while a check is in flight or has failed: the result
    // would either come from a superseded verdict or from the local answer key.
    // The button is DISABLED in the same states (`resultsButtonEnabled`), so this is a backstop rather than the primary UX.
    if (!this.resultsEligible()) return;

    this.navigatingToResults.set(true);

    // Show Results FINALIZES the attempt through the server (skipped questions allowed). It does not wait: the Results page's
    // review waits for it. A refusal or failure just means the review stays unavailable; it never blocks or changes Results.
    const finalizeQuizId = this.quizId() || this.quizService.quizId || '';
    if (finalizeQuizId) {
      this.topicQuizAttempts
        .finalizeAttempt(finalizeQuizId)
        .subscribe({ error: () => undefined });
    }

    // Record elapsed time and stop timer (no navigation from service)
    this.quizNavigationService.recordElapsedAndGoToResults(
      this.currentQuestionIndex()
    );

    // Navigate to results from the component
    const quizId =
      this.quizId() ||
      this.quizService.quizId ||
      this.quizService.getCurrentQuizId() ||
      this.activatedRoute.snapshot.paramMap.get('quizId') ||
      '';
    if (quizId) {
      this.markResultsReached(quizId);
      this.router.navigateByUrl(`/quiz/results/${quizId}`);
    }
  }

  restartQuiz(): void {
    // Guard against accidental clicks mid-quiz — restart wipes every
    // answer + reschedules the timer. A themed confirm dialog matches
    // the app (incl. dark mode) instead of the native confirm() box.
    const ref = this.dialog.open<
      ConfirmDialogComponent,
      ConfirmDialogData,
      boolean
    >(ConfirmDialogComponent, {
      width: '360px',
      panelClass: 'themed-confirm-dialog',
      // Narrator: the CDK focuses the dialog heading (tabindex -1) instead of the container; see ConfirmDialogComponent. Closing (Cancel,
      // Escape or Restart) returns focus to the Restart Quiz button that opened it.
      autoFocus: 'first-heading',
      restoreFocus: true,
      // The dialog is named by the inner heading (the outer title box is only layout).
      ariaLabelledBy: 'confirm-dialog-title',
      data: {
        title: 'Restart the quiz?',
        message: 'Your progress will be lost.',
        confirmText: 'Restart',
        cancelText: 'Cancel',
        confirmColor: 'warn'
      }
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      // Restart = a NEW attempt → new attempt id so the retake records its own
      // High Scores row. This only resets the active attempt; the persistent
      // highScoresLocal history is intentionally left untouched.
      this.quizService.startNewAttempt();
      // A restarted attempt must relock every question past 1 — the new
      // attemptId alone already makes the OLD marker invalid on read, but
      // clearing it too avoids leaving a stale, unreadable record behind.
      this.progressionService.clear();
      this.quizSetupService.restartQuiz(this);
    });
  }

  // ── Progress / dots ────────────────────────────────────────────
  updateProgressValue(): void {
    const total = this.totalCount;
    if (total <= 0) {
      this.cdRef.markForCheck();
      return;
    }
    this.progressSig.set(
      Math.round((this.answeredQuestionIndices.size / total) * 100)
    );
    try {
      sessionStorage.setItem('quizProgress', String(this.progressSig()));
      sessionStorage.setItem('quizProgressQuizId', this.quizId());
      sessionStorage.setItem(
        'answeredQuestionIndices',
        JSON.stringify([...this.answeredQuestionIndices])
      );
    } catch (err: unknown) {
      console.error('Failed to persist quiz progress to sessionStorage:', err);
    }
    this.cdRef.markForCheck();
  }

  /**
   * Marks a question as answered. Always recomputes progress from the
   * authoritative selectedOptionsMap (every entry with selections counts
   * as answered). This bypasses brittle index-passing through several
   * layers — the progress %% no longer depends on `index` matching the
   * caller's understanding of the current question.
   */
  public markQuestionAnswered(index: number): void {
    const liveIdx = this.quizService?.currentQuestionIndex;
    const effectiveIdx =
      Number.isFinite(liveIdx) && liveIdx >= 0 ? liveIdx : index;
    if (effectiveIdx >= 0) this.answeredQuestionIndices.add(effectiveIdx);

    // Always merge the live selectedOptionsMap so any question that has
    // had at least one option committed counts toward the progress %%,
    // regardless of which path called us first.
    try {
      const map = this.selectedOptionService?.selectedOptionsMap;
      if (map) {
        for (const [qIdx, selections] of map) {
          if (Array.isArray(selections) && selections.length > 0 && qIdx >= 0) {
            this.answeredQuestionIndices.add(qIdx);
          }
        }
      }
    } catch (err: unknown) {
      swallow('quiz.component.ts', err); /* ignore */
    }

    this.updateProgressValue();
  }

  getSelectionsForQuestion(index: number): SelectedOption[] {
    return this.dotStatusService.getSelectionsForQuestion({
      index,
      ...this._dotParams
    });
  }

  getQuestionStatus(
    index: number,
    options?: { forceRecompute?: boolean }
  ): 'correct' | 'wrong' | 'pending' {
    return this.dotStatusService.getQuestionStatusSimple({
      index,
      ...this._dotParams,
      options
    });
  }

  updateDotStatus(index: number): void {
    this.dotStatusService.timerExpiredUnanswered.delete(index);
    let status = this.getQuestionStatus(index, { forceRecompute: true });

    // Override with confirmed click status when it's more authoritative
    const confirmed =
      this.selectedOptionService.clickConfirmedDotStatus.get(index);
    if (confirmed === 'correct' || confirmed === 'wrong') {
      if (
        status === 'pending' ||
        (status === 'wrong' && confirmed === 'correct')
      ) {
        status = confirmed;
      }
    }

    this.dotStatusService.dotStatusCache.set(index, status);
    this.cdRef.markForCheck();
  }

  getDotClass(index: number): string {
    return this.dotStatusService.getDotClassSimple({
      index,
      ...this._dotParams
    });
  }

  // True only when this question's countdown ran out with no answer
  // committed — distinct from the generic 'pending' (unanswered) state.
  isDotTimedOut(index: number): boolean {
    return (
      this.dotStatusService.timerExpiredUnanswered.has(index) ||
      this.dotStatusService.isExpiredUnanswered(this.quizId(), index)
    );
  }

  navigateToDot(index: number): void {
    if (!this.isDotClickable(index)) return;
    // A dot opens EXACTLY the question it names, including unanswered questions ahead. The click already passed `isDotClickable`
    // (the same gate as Next), so the target is recorded as reached for this attempt; QuizGuard then accepts the route instead of
    // redirecting it to the next unlocked question. Skipped questions in between stay untouched: no answer, verdict or score.
    if (index > this.currentQuestionIndex()) this.unlockNextQuestion(index + 1);
    this.dotStatusService.clearForIndex(index);
    this.selectedOptionService.lastClickedCorrectByQuestion.clear();
    this.quizPersistence.clearPersistedDotStatus(this.quizId(), index);
    this.selectedOptionService.resetLocksForQuestion(index);
    // Route through the navigation service (same path as Next/Prev) so the
    // destination question is fetched and EMITTED — a raw router.navigate only
    // changes the URL and leaves the displayed question unchanged.
    void this.quizNavigationService
      .navigateToQuestion(index)
      .then(() => this.scrollToTop());
  }

  /**
   * A pagination dot opens exactly the question it names, forward or backward, whether or not the current question is answered.
   * The answer/timer restriction belongs to Next (`currentVerdictBlocksProgression`), not to skipping with the dots. Only question
   * bounds apply. Leaving a question mid-check or after a failed check is safe: the verification stays attached to its own question,
   * the failure stays recoverable there, and Results stays unavailable until it is retried.
   */
  isDotClickable(index: number): boolean {
    const total = Math.max(
      this.totalQuestions(),
      this.quizService.questions?.length ?? 0
    );
    return (
      Number.isInteger(index) && index >= 0 && (total <= 0 || index < total)
    );
  }

  // Read the URL question index — used as a fallback when
  // this.currentQuestionIndex hasn't propagated yet during URL/dot
  // navigation. The button-visibility getters depend on the index
  // matching the URL, otherwise Prev/Restart/Show-Results all
  // disappear on direct URL nav to a non-Q1 question.
  private getEffectiveQuestionIndex(): number {
    const signalIdx = this.currentQuestionIndex();

    // The URL is authoritative. On a component rebuilt by a navigation that
    // created it (browser Back from Results, or a direct deep link) the
    // NavigationEnd that carries the index can fire before this component's
    // route subscription exists, leaving `currentQuestionIndex` at 0. Every
    // nav-button computed reads this, which is why a stale 0 kept the Next
    // button visible on the last question.
    const urlIdx = this.getUrlQuestionIndex();
    if (urlIdx < 0) return signalIdx;

    const total = Math.max(
      this.totalQuestions(),
      this.quizService.questions?.length || 0
    );
    if (total > 0 && urlIdx >= total) return signalIdx;

    return urlIdx;
  }

  private createScrollIndicator(): void {
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;bottom:20px;left:0;right:0;margin:0 auto;z-index:9999;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,0.95);box-shadow:0 4px 12px rgba(0,0,0,0.25);display:flex;justify-content:center;align-items:center;cursor:pointer;animation:scrollBounce 2s infinite;';
    // Build the icon with DOM APIs rather than innerHTML. The markup was a fixed
    // literal (INFO_ICON_COLOR is a module constant, no user/quiz data), so this
    // is not an XSS fix — it removes the app's last raw innerHTML write, which is
    // exactly what a Trusted Types policy (require-trusted-types-for 'script')
    // rejects at runtime. Rendered output is byte-for-byte equivalent.
    const icon = document.createElement('i');
    icon.className = 'material-icons';
    icon.style.fontSize = '32px';
    icon.style.color = INFO_ICON_COLOR;
    icon.textContent = 'keyboard_arrow_down';
    el.appendChild(icon);
    el.addEventListener('click', () => this.scrollToBottom());
    document.body.appendChild(el);
    this.scrollIndicatorEl = el;
  }

  private removeScrollIndicator(): void {
    if (this.scrollIndicatorEl) {
      this.scrollIndicatorEl.remove();
      this.scrollIndicatorEl = null;
    }
  }

  private get totalCount(): number {
    return this.dotStatusService.computeTotalCount(
      this.totalQuestions(),
      this.quizService.questions?.length || 0,
      this.quiz()?.questions?.length || 0
    );
  }

  private get _dotParams() {
    return {
      quizId: this.quizId(),
      currentQuestionIndex: this.currentQuestionIndex(),
      optionsToDisplay: this.optionsToDisplaySig(),
      currentQuestion: this.currentQuestion(),
      questionsArray: this.questionsArray()
    };
  }
}
