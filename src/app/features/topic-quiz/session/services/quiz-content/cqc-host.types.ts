import type { ActivatedRoute } from '@angular/router';
import type { BehaviorSubject, Observable, Subscription } from 'rxjs';
import type { CombinedQuestionDataType, Option, QuizQuestion } from '@shared/models';
import type { ChangeDetectorRef, DestroyRef, InputSignal, OutputEmitterRef, Signal, WritableSignal } from '@angular/core';
import type { ExplanationTextService } from '@features/topic-quiz/session/services/explanation/explanation-text.service';
import type { QuizDataService } from '@features/topic-quiz/session/data/quizdata.service';
import type { QuizQuestionComponent } from '@features/topic-quiz/session/components/question/quiz-question/quiz-question.component';
import type { QuizQuestionManagerService } from '@features/topic-quiz/session/flow/quizquestionmgr.service';
import type { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import type { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import type { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import type { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';

/**
 * What the extracted services use of QuizContentComponent (the typed host pattern). It exists so the services depend on this contract and not on the
 * component class, which imports them: that removes a type-only import cycle. QuizContentComponent is assignable to it, and adding a member the
 * services need is a one-line change here.
 */
export interface CqcHost {
  _eagerFetRetryTimers: any[];
  _fetDisplayedThisSession: Set<number>;
  _fetLocked: boolean;
  _fetLockedForIndex: number;
  _lastDisplayedText: string;
  _lastQuestionTextByIndex: Map<number, string>;
  _lockedForIndex: number;
  _postRefreshCleanedIndices?: Set<number> | undefined;
  _refreshInitialIdx: number | null;
  _refreshInitialLoadConsumed: boolean | null;
  activatedRoute: ActivatedRoute;
  activeFetText$: Observable<string>;
  calculateCombinedQuestionData: (currentQuizData: CombinedQuestionDataType, numberOfCorrectAnswers: number, isExplanationDisplayed: boolean, formattedExplanation: string) => CombinedQuestionDataType;
  cdRef: ChangeDetectorRef;
  combineCurrentQuestionAndOptions: () => Observable<{ currentQuestion: QuizQuestion | null; currentOptions: Option[]; explanation: string; currentIndex: number; }>;
  combinedSub?: Subscription | undefined;
  correctAnswersTextSig: WritableSignal<string>;
  currentIndex: number;
  currentQuestion$: Observable<QuizQuestion | null>;
  currentQuestionIndexValue: number;
  currentQuestionSig: WritableSignal<QuizQuestion | null>;
  destroyRef: DestroyRef;
  emitContentAvailableState: () => void;
  explanationTextService: ExplanationTextService;
  haveSameOptionOrder: (left?: Option[], right?: Option[]) => boolean;
  initializeComponent: () => Promise<void>;
  isContentAvailable$: Observable<boolean>;
  isContentAvailableChange: OutputEmitterRef<boolean>;
  isExplanationTextDisplayed$: Observable<boolean>;
  lastQuestionIndexForReset: number;
  loadQuestion: (quizId: string, zeroBasedIndex: number) => Promise<void>;
  loadQuizDataFromRoute: () => void;
  numberOfCorrectAnswers$: Observable<string>;
  questionIndex: InputSignal<number>;
  questionIndexSig: WritableSignal<number>;
  questionIndexSubject: BehaviorSubject<number>;
  questionToDisplay$: InputSignal<Observable<string | null> | null>;
  quizDataService: QuizDataService;
  quizQuestionComponent: Signal<QuizQuestionComponent | undefined>;
  quizQuestionManagerService: QuizQuestionManagerService;
  quizService: QuizService;
  quizStateService: QuizStateService;
  resetExplanationService: () => void;
  resetExplanationView: () => void;
  resetInitialState: () => void;
  selectedOptionService: SelectedOptionService;
  setCombinedQuestionData$: (v: Observable<CombinedQuestionDataType> | null) => void;
  setQuizId: (v: string) => void;
  setupContentAvailability: () => void;
  setupQuestionResetSubscription: () => void;
  timedOutIdxSig: WritableSignal<number>;
  timedOutIdxSubject: BehaviorSubject<number>;
  timerService: TimerService;
  updateCorrectAnswersDisplay: (question: QuizQuestion | null) => Observable<void>;
}
