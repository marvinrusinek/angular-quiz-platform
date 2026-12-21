import { DestroyRef, Injector, signal, createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of } from 'rxjs';

import { QuizSetupDataService } from './quiz-setup-data.service';
import { QuizDataService } from '@features/topic-quiz/session/data/quizdata.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import { QuizContentLoaderService } from './quiz-content-loader.service';
import { ExplanationTextService } from '@features/topic-quiz/session/services/explanation/explanation-text.service';
import { NextButtonStateService } from '@features/topic-quiz/session/state/next-button-state.service';
import { QuizQuestionDataService } from './quiz-question-data.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';

/**
 * T4: the data service's long-lived stream subscriptions are owned by the host. Streams from root services keep emitting after the page is gone;
 * once the host's DestroyRef fires they must no longer write to the host.
 */
describe('QuizSetupDataService subscriptions are owned by the host', () => {
  let service: QuizSetupDataService;
  const questions$ = new Subject<unknown[]>();
  const current$ = new Subject<unknown>();
  let destroy: () => void;
  let host: Record<string, unknown>;

  beforeEach(() => {
    const stateSvc = { setQuestionState: jest.fn(), createDefaultQuestionState: jest.fn(() => ({})) };
    TestBed.configureTestingModule({
      providers: [
        { provide: ExplanationTextService, useValue: {} },
        { provide: NextButtonStateService, useValue: {} },
        { provide: QuizContentLoaderService, useValue: {} },
        { provide: QuizDataService, useValue: { getQuestionsForQuiz: () => questions$ } },
        { provide: QuizQuestionDataService, useValue: {} },
        { provide: QuizService, useValue: { getCurrentQuestion: () => current$ } },
        { provide: QuizStateService, useValue: stateSvc },
        { provide: Router, useValue: {} },
        { provide: SelectedOptionService, useValue: {} },
        { provide: TimerService, useValue: {} }
      ]
    });
    service = TestBed.runInInjectionContext(() => new QuizSetupDataService());
    const env = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
    const destroyRef = env.get(DestroyRef);
    destroy = () => env.destroy();
    host = {
      quizId: signal('q'),
      currentQuestionIndex: signal(0),
      currentQuestion: signal<unknown>(null),
      isQuizDataLoaded: signal(false),
      destroyRef,
      cdRef: { markForCheck: jest.fn() },
      questions$: undefined
    };
  });

  it('initializeQuestionStreams: emissions after destroy do not touch the host', () => {
    service.initializeQuestionStreams(host as never);
    questions$.next([{ questionText: 'A' }]);
    expect((host['currentQuestion'] as ReturnType<typeof signal>)()).toEqual({ questionText: 'A' });
    destroy();
    questions$.next([{ questionText: 'LATE' }]);
    expect((host['currentQuestion'] as ReturnType<typeof signal>)()).toEqual({ questionText: 'A' });
  });

  it('loadQuizQuestionsForCurrentQuiz: a late emission after destroy does not flip the loaded flag or apply questions', () => {
    const applySpy = jest.spyOn(service as never, 'applyQuestionsFromSession').mockImplementation(() => undefined as never);
    service.loadQuizQuestionsForCurrentQuiz(host as never);
    destroy();
    questions$.next([{ questionText: 'LATE' }]);
    expect(applySpy).not.toHaveBeenCalled();
    expect((host['isQuizDataLoaded'] as ReturnType<typeof signal>)()).toBe(false);
  });

  it('handleNavigationToQuestion: a late current-question emission after destroy is ignored', async () => {
    const restore = jest.fn();
    (service as unknown as { quizContentLoaderService: unknown }).quizContentLoaderService = { restoreSelectionState: restore };
    const p = service.handleNavigationToQuestion(host as never, 1);
    destroy();
    current$.next({ type: 'single', questionText: 'LATE' });
    await p.catch(() => undefined);
    expect(restore).not.toHaveBeenCalled();
  });
});
