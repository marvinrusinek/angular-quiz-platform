import type { ActivatedRoute } from '@angular/router';
import type { ChangeDetectorRef, DestroyRef, Signal, WritableSignal } from '@angular/core';
import type { Option, QuestionPayload, Quiz, QuizQuestion, SelectedOption } from '@shared/models';
import type { MatTooltip } from '@angular/material/tooltip';
import type { Observable, Subscription } from 'rxjs';
import type { QuizInitializationService } from '@features/topic-quiz/session/flow/quiz-initialization.service';
import type { QuizQuestionComponent } from '@features/topic-quiz/session/components/question/quiz-question/quiz-question.component';
import type { QqcQuestionLoaderService } from '@features/topic-quiz/session/services/qqc/qqc-question-loader.service';
import type { SharedOptionComponent } from '@features/topic-quiz/session/components/question/answer/shared-option-component/shared-option.component';

type AnimationState = 'animationStarted' | 'none';

/**
 * What the extracted services use of QuizComponent (the typed host pattern). It exists so the services depend on this contract and not on the
 * component class, which imports them: that removes a type-only import cycle. QuizComponent is assignable to it, and adding a member the
 * services need is a one-line change here.
 */
export interface QuizSetupHost {
  _lastClickTime: number;
  _lastOptionId: number;
  _processingOptionClick: boolean;
  activatedRoute: ActivatedRoute;
  advanceToNextQuestion: () => Promise<void>;
  advanceToPreviousQuestion: () => Promise<void>;
  advanceToResults: () => void;
  animationStateSig: WritableSignal<AnimationState>;
  answeredQuestionIndices: Set<number>;
  answers: WritableSignal<Option[]>;
  cdRef: ChangeDetectorRef;
  checkScrollIndicator: () => void;
  combinedQuestionData: WritableSignal<QuestionPayload | null>;
  currentQuestion: WritableSignal<QuizQuestion | null>;
  currentQuestionIndex: WritableSignal<number>;
  destroyRef: DestroyRef;
  explanationToDisplay: WritableSignal<string>;
  getDotClass: (index: number) => string;
  getSelectionsForQuestion: (index: number) => SelectedOption[];
  hasOptionsLoaded: WritableSignal<boolean>;
  initializeQuestionIndex: () => void;
  initializeQuizId: () => Promise<string | null>;
  isNavigatedByUrl: WritableSignal<boolean>;
  isQuizDataLoaded: WritableSignal<boolean>;
  isQuizLoaded: WritableSignal<boolean>;
  lastLoggedIndex: number;
  markQuestionAnswered: (index: number) => void;
  navigatingToResults: WritableSignal<boolean>;
  nextButtonEnabled: Signal<boolean>;
  nextButtonTooltip: Signal<MatTooltip | undefined>;
  normalizeQuestionIndex: (rawIndex: number | undefined) => number;
  optionsToDisplaySig: WritableSignal<Option[]>;
  previousIndex: WritableSignal<number | null>;
  progressSig: WritableSignal<number>;
  question: WritableSignal<QuizQuestion | null>;
  questionIndex: WritableSignal<number>;
  questionToDisplaySig: WritableSignal<string>;
  questions: WritableSignal<QuizQuestion[]>;
  questions$: Observable<QuizQuestion[]>;
  questionsArray: WritableSignal<QuizQuestion[]>;
  quiz: WritableSignal<Quiz | null>;
  quizAlreadyInitialized: WritableSignal<boolean>;
  quizId: WritableSignal<string>;
  quizInitializationService: QuizInitializationService;
  quizQuestionComponent: Signal<QuizQuestionComponent | undefined>;
  quizQuestionLoaderService: QqcQuestionLoaderService;
  resetQuestionState: () => void;
  selectedQuiz: WritableSignal<Quiz | null>;
  sharedOptionComponent: Signal<SharedOptionComponent | undefined>;
  shouldRenderOptions: WritableSignal<boolean>;
  shouldShowNextButton: Signal<boolean>;
  shouldShowResultsButton: boolean;
  subscriptions: Subscription;
  totalQuestions: WritableSignal<number>;
  updateDotStatus: (index: number) => void;
}
