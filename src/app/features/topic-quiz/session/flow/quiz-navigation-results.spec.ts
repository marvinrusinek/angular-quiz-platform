import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { SK_RESULTS_REACHED_ATTEMPT } from '@shared/constants/session-keys';
import { QuizNavigationService } from './quiz-navigation.service';
import { ExplanationTextService } from '@features/topic-quiz/session/services/explanation/explanation-text.service';
import { NextButtonStateService } from '@features/topic-quiz/session/state/next-button-state.service';
import { OptionLockStateService } from '@features/topic-quiz/session/state/option-lock-state.service';
import { QqcQuestionLoaderService } from '@features/topic-quiz/session/services/qqc/qqc-question-loader.service';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { QuizDataService } from '@features/topic-quiz/session/data/quizdata.service';
import { QuizQuestionManagerService } from '@features/topic-quiz/session/flow/quizquestionmgr.service';
import { TopicQuizTypeRegistry } from '@features/topic-quiz/session/services/api/topic-quiz-type-registry.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';
import { TopicQuizAttemptService } from '@features/topic-quiz/session/services/verdict/topic-quiz-attempt.service';

/** A stand-in whose every other member is a jest.fn() (the service has many collaborators, none relevant to Show Results). */
function stub<T extends object>(overrides: T = {} as T): any {
  return new Proxy(overrides as any, {
    get: (target, prop) => {
      if (prop === 'then') return undefined;
      if (!(prop in target)) target[prop] = typeof prop === 'string' ? jest.fn() : undefined;
      return target[prop];
    }
  });
}

/**
 * Show Results sequence: finalize the attempt, record elapsed time and stop the timer, mark the Results round trip, navigate to Results,
 * in that order (the order QuizComponent.advanceToResults always had, now owned by the navigation service).
 */
describe('QuizNavigationService.finishAttemptAndGoToResults', () => {
  let calls: string[];
  let service: QuizNavigationService;
  let finalizeAttempt: jest.Mock;
  let navigateByUrl: jest.Mock;
  let attemptId: string;

  function setup(finalize: () => unknown = () => of(null)): void {
    calls = [];
    attemptId = 'att-1';
    finalizeAttempt = jest.fn((id: string) => {
      calls.push('finalize:' + id);
      return finalize();
    });
    navigateByUrl = jest.fn((url: string) => {
      calls.push('navigate:' + url);
      return Promise.resolve(true);
    });
    const timer = stub({
      isTimerRunning: true,
      stopTimer: jest.fn(() => calls.push('stopTimer'))
    });
    const quizService = stub({
      getCurrentQuestionIndex: jest.fn().mockReturnValue(4),
      getCurrentAttemptId: jest.fn(() => attemptId)
    });
    TestBed.configureTestingModule({
      providers: [
        QuizNavigationService,
        { provide: Router, useValue: { url: '/', navigateByUrl } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
        { provide: ExplanationTextService, useValue: stub() },
        { provide: NextButtonStateService, useValue: stub() },
        { provide: OptionLockStateService, useValue: stub() },
        { provide: QqcQuestionLoaderService, useValue: stub() },
        { provide: QuestionVerdictService, useValue: stub() },
        { provide: QuizDataService, useValue: stub() },
        { provide: QuizQuestionManagerService, useValue: stub() },
        { provide: TopicQuizTypeRegistry, useValue: stub() },
        { provide: QuizService, useValue: quizService },
        { provide: QuizStateService, useValue: stub() },
        { provide: SelectedOptionService, useValue: stub() },
        { provide: TimerService, useValue: timer },
        { provide: TopicQuizAttemptService, useValue: { finalizeAttempt } }
      ]
    });
    service = TestBed.inject(QuizNavigationService);
    jest.spyOn(service as any, 'recordCurrentElapsed').mockImplementation(() => calls.push('elapsed'));
  }

  beforeEach(() => sessionStorage.removeItem(SK_RESULTS_REACHED_ATTEMPT));
  afterEach(() => {
    jest.restoreAllMocks();
    sessionStorage.removeItem(SK_RESULTS_REACHED_ATTEMPT);
  });

  it('finalizes, records elapsed time and stops the timer, marks the round trip, then navigates, in that order', () => {
    setup();
    const resultsQuizId = jest.fn(() => 'typescript');

    service.finishAttemptAndGoToResults({ currentQuestionIndex: 9, finalizeQuizId: 'typescript', resultsQuizId });

    expect(calls).toEqual(['finalize:typescript', 'elapsed', 'stopTimer', 'navigate:/quiz/results/typescript']);
    expect(sessionStorage.getItem(SK_RESULTS_REACHED_ATTEMPT)).toBe('typescript|att-1');
    expect(resultsQuizId).toHaveBeenCalledTimes(1);
  });

  it('writes the marker before it navigates (the Results page reads it)', () => {
    setup();
    navigateByUrl.mockImplementation((url: string) => {
      calls.push('marker-at-navigate:' + sessionStorage.getItem(SK_RESULTS_REACHED_ATTEMPT));
      return Promise.resolve(true);
    });

    service.finishAttemptAndGoToResults({ currentQuestionIndex: 0, finalizeQuizId: 'q', resultsQuizId: () => 'q' });

    expect(calls[calls.length - 1]).toBe('marker-at-navigate:q|att-1');
  });

  it('a refused or failed finalize never blocks Results', () => {
    setup(() => throwError(() => new Error('refused')));

    expect(() =>
      service.finishAttemptAndGoToResults({ currentQuestionIndex: 0, finalizeQuizId: 'q', resultsQuizId: () => 'q' })
    ).not.toThrow();
    expect(navigateByUrl).toHaveBeenCalledWith('/quiz/results/q');
  });

  it('skips finalize when there is no quiz id to finalize, and does not navigate or mark when no Results id can be resolved', () => {
    setup();

    service.finishAttemptAndGoToResults({ currentQuestionIndex: 0, finalizeQuizId: '', resultsQuizId: () => '' });

    expect(finalizeAttempt).not.toHaveBeenCalled();
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(SK_RESULTS_REACHED_ATTEMPT)).toBeNull();
    expect(calls).toEqual(['elapsed', 'stopTimer']); // elapsed time is still recorded and the timer stopped, as before
  });
});
