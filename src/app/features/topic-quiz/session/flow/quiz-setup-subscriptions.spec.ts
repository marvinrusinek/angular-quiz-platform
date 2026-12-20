import { NEVER, Subject, Subscription } from 'rxjs';

import { QuizSetupService } from './quiz-setup.service';

/**
 * T4b: wireConstructor subscribed to two root-service streams (selectedOption$, currentQuestion$) WITHOUT adding them to host.subscriptions, so every
 * QuizComponent that was ever created kept its handlers alive for the life of the app: after leaving a quiz and entering another, the DESTROYED host still
 * received every selection (markQuestionAnswered, updateDotStatus) and question change. Its 10 ms setTimeout could also still fire after the host was destroyed.
 * Both subscriptions now belong to host.subscriptions, which QuizSetupService.runOnDestroy unsubscribes, and the pending timer is cancelled with them.
 */
function makeStreams() {
  return {
    selection$: new Subject<any[]>(),
    question$: new Subject<any>()
  };
}

function wire(streams: ReturnType<typeof makeStreams>) {
  const fake: any = {
    sharedVisibilityService: { pageVisibility$: NEVER },
    quizVisibilityRestoreService: { handleVisibilityChange: () => false },
    selectedOptionService: { isQuestionAnswered: () => false, selectedOption$: streams.selection$ },
    dotStatusService: { timedOutFetForced: new Set<number>() },
    selectionMessageService: { forceBaseline: jest.fn() },
    verdicts: { verdictFor: () => null },
    quizService: {
      quizId: 'quiz-1',
      questions: [],
      quizReset$: NEVER,
      questions$: NEVER,
      currentQuestion$: streams.question$
    },
    dataService: {}
  };
  const currentQuestion: any = Object.assign(() => null, { set: jest.fn() });
  const host: any = {
    destroyRef: { onDestroy: () => () => undefined },
    quizQuestionComponent: () => undefined,
    currentQuestionIndex: () => 2,
    currentQuestion,
    markQuestionAnswered: jest.fn(),
    updateDotStatus: jest.fn(),
    optionsToDisplaySig: () => [],
    explanationToDisplay: () => '',
    questionsArray: () => [],
    subscriptions: new Subscription(),
    cdRef: { markForCheck: jest.fn() }
  };
  (QuizSetupService.prototype as any).wireConstructor.call(fake, host);
  return host;
}

describe('QuizSetupService.wireConstructor: selection and question streams belong to the host (T4b)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('while the host is alive: a selection marks the question answered and updates its dot; a new question is applied after 10 ms', () => {
    const s = makeStreams();
    const host = wire(s);
    s.selection$.next([{ questionIndex: 4 }]);
    expect(host.markQuestionAnswered).toHaveBeenCalledWith(4);
    expect(host.updateDotStatus).toHaveBeenCalledWith(4);

    const q = { questionText: 'Q' };
    s.question$.next(q);
    expect(host.currentQuestion.set).toHaveBeenLastCalledWith(null);
    jest.advanceTimersByTime(10);
    expect(host.currentQuestion.set).toHaveBeenLastCalledWith({ ...q });
  });

  it('after the host is destroyed (host.subscriptions.unsubscribe), selections and question changes no longer reach it', () => {
    const s = makeStreams();
    const host = wire(s);
    host.subscriptions.unsubscribe();
    s.selection$.next([{ questionIndex: 1 }]);
    s.question$.next({ questionText: 'Q' });
    jest.advanceTimersByTime(50);
    expect(host.markQuestionAnswered).not.toHaveBeenCalled();
    expect(host.updateDotStatus).not.toHaveBeenCalled();
    expect(host.currentQuestion.set).not.toHaveBeenCalled();
  });

  it('repeated quiz entry: a destroyed first host is not updated while the second host is', () => {
    const s = makeStreams(); // the same root-service streams, as in the app
    const first = wire(s);
    first.subscriptions.unsubscribe(); // the user leaves the quiz
    const second = wire(s); // and enters another one
    s.selection$.next([{ questionIndex: 3 }]);
    expect(first.markQuestionAnswered).not.toHaveBeenCalled();
    expect(first.updateDotStatus).not.toHaveBeenCalled();
    expect(second.markQuestionAnswered).toHaveBeenCalledTimes(1);
    expect(second.updateDotStatus).toHaveBeenCalledTimes(1);
  });

  it('a question applied just before destruction does not run its pending 10 ms callback on the destroyed host', () => {
    const s = makeStreams();
    const host = wire(s);
    s.question$.next({ questionText: 'Q' }); // sets null now, schedules the real value in 10 ms
    expect(host.currentQuestion.set).toHaveBeenCalledTimes(1);
    host.subscriptions.unsubscribe(); // destroyed before the timer fires
    jest.advanceTimersByTime(50);
    expect(host.currentQuestion.set).toHaveBeenCalledTimes(1); // still only the null
  });

  it('timers of questions applied while alive still all fire (the teardown only cancels what is pending at destruction)', () => {
    const s = makeStreams();
    const host = wire(s);
    s.question$.next({ questionText: 'A' });
    jest.advanceTimersByTime(10);
    s.question$.next({ questionText: 'B' });
    jest.advanceTimersByTime(10);
    expect(host.currentQuestion.set).toHaveBeenLastCalledWith({ questionText: 'B' });
    expect(host.currentQuestion.set).toHaveBeenCalledTimes(4); // null, A, null, B
  });
});
