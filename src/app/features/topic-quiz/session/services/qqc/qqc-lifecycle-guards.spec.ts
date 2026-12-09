import { Subject } from 'rxjs';

import { QqcOrchDisplayService } from './qqc-orch-display.service';
import { QqcOrchExplanationService } from './qqc-orch-explanation.service';
import { QqcOrchLifecycleService } from './qqc-orch-lifecycle.service';

/**
 * Regression: NG0953 ("Unexpected emit for destroyed OutputRef") when a SECOND quiz started. A question component that was destroyed
 * before its data arrived stayed subscribed (the subscription was never tied to the component) and wrote into the dead component when
 * the next quiz's question arrived. Every asynchronous continuation of the QQC orchestrators must stop with the component.
 */
function makeHost(over: Record<string, unknown> = {}) {
  const destroyCallbacks: Array<() => void> = [];
  const settable = <T>(initial: T) =>
    Object.assign(
      jest.fn(() => initial),
      { set: jest.fn() }
    );
  const host: any = {
    _isDestroyed: false,
    destroyRef: {
      onDestroy: (cb: () => void) => {
        destroyCallbacks.push(cb);
        return () => undefined;
      }
    },
    currentQuestionIndex: () => 0,
    currentQuestion: settable<unknown>(null),
    optionsToDisplay: settable<unknown[]>([]),
    explanationToDisplay: settable(''),
    displayExplanation: settable(false),
    showExplanationChange: { emit: jest.fn() },
    explanationToDisplayChange: { emit: jest.fn() },
    shuffleOptions: false,
    currentOptions: [],
    cdRef: { markForCheck: jest.fn() },
    updateShouldRenderOptions: jest.fn(),
    markRenderReady: jest.fn(),
    quizService: {
      nextOptionsSig: { set: jest.fn() },
      getQuestionByIndex: jest.fn()
    },
    displayStateManager: {
      buildOptionsWithCorrectness: jest.fn(() => [{ text: 'a' }]),
      applyDisplayOrder: (o: unknown[]) => o,
      computeRenderReadiness: () => true,
      prepareOptionSwap: jest.fn(() => ({
        needsSwap: true,
        formGroup: {},
        serialized: 's',
        cleanedOptions: []
      }))
    },
    renderReady: settable(false),
    finalRenderReady: settable(false),
    ...over
  };
  const destroy = (): void => {
    host._isDestroyed = true;
    destroyCallbacks.forEach((cb) => cb());
  };
  return { host, destroy };
}

describe('QQC orchestrator async continuations stop with the component', () => {
  describe('runSetQuestionOptions (the original NG0953)', () => {
    it('writes the question and options while the component is alive', () => {
      const question$ = new Subject<any>();
      const { host } = makeHost();
      host.quizService.getQuestionByIndex = jest.fn(() => question$);

      new QqcOrchDisplayService().runSetQuestionOptions(host);
      question$.next({ questionText: 'Q', options: [] });

      expect(host.currentQuestion.set).toHaveBeenCalledTimes(1);
      expect(host.optionsToDisplay.set).toHaveBeenCalledTimes(1);
    });

    it('a question that arrives AFTER the component was destroyed (the next quiz) writes nothing, and the subscription is released', () => {
      const question$ = new Subject<any>();
      const { host, destroy } = makeHost();
      host.quizService.getQuestionByIndex = jest.fn(() => question$);

      new QqcOrchDisplayService().runSetQuestionOptions(host);
      expect(question$.observed).toBe(true);
      destroy(); // navigated away before the data arrived
      expect(question$.observed).toBe(false); // tied to THIS component's lifecycle

      question$.next({ questionText: 'next quiz Q1', options: [] });
      expect(host.currentQuestion.set).not.toHaveBeenCalled();
      expect(host.optionsToDisplay.set).not.toHaveBeenCalled();
      expect(host.quizService.nextOptionsSig.set).not.toHaveBeenCalled();
    });

    it('repeated visits do not accumulate live subscriptions', () => {
      const question$ = new Subject<any>();
      for (let i = 0; i < 3; i++) {
        const { host, destroy } = makeHost();
        host.quizService.getQuestionByIndex = jest.fn(() => question$);
        new QqcOrchDisplayService().runSetQuestionOptions(host);
        destroy();
      }
      expect(question$.observed).toBe(false);
    });
  });

  describe('timers', () => {
    afterEach(() => jest.useRealTimers());

    it('the deferred render-ready pass after an option swap does nothing once destroyed', () => {
      jest.useFakeTimers();
      const { host, destroy } = makeHost();
      host.questionForm = null;
      host.lastSerializedOptions = '';
      host.sharedOptionComponent = () => undefined;

      new QqcOrchDisplayService().runUpdateOptionsSafely(host, []);
      destroy();
      jest.advanceTimersByTime(10);

      expect(host.markRenderReady).not.toHaveBeenCalled();
    });

    it('the delayed explanation update neither awaits nor emits through a destroyed component', async () => {
      jest.useFakeTimers();
      const { host, destroy } = makeHost();
      host.explanationDisplay = {
        performUpdateExplanationDisplay: jest.fn(async () => ({
          explanationToDisplay: 'x'
        }))
      };

      await Object.create(
        QqcOrchExplanationService.prototype
      ).runUpdateExplanationDisplay(host, true);
      destroy(); // destroyed inside the 50ms wait
      await jest.advanceTimersByTimeAsync(100);

      expect(
        host.explanationDisplay.performUpdateExplanationDisplay
      ).not.toHaveBeenCalled();
      expect(host.explanationToDisplayChange.emit).not.toHaveBeenCalled();
    });
  });

  describe('data bootstrap (QqcOrchLifecycleService)', () => {
    it('late question data and late options are dropped once destroyed', async () => {
      const options$ = new Subject<any[]>();
      let resolveWait!: (v: unknown) => void;
      const { host, destroy } = makeHost();
      host.questionLoader = {
        waitForQuestionData: jest.fn(
          () => new Promise((r) => (resolveWait = r))
        )
      };
      host.quizService.quizId = 'q';
      host.quizService.getCurrentOptions = jest.fn(() => options$);
      host.currentQuestionIndex = Object.assign(() => 0, { set: jest.fn() });
      host.initializeForm = jest.fn();
      host.questionForm = { updateValueAndValidity: jest.fn() };

      (new QqcOrchLifecycleService() as any).bootstrapQuestionData(host);
      destroy();
      resolveWait({
        currentQuestion: { questionText: 'Q' },
        currentQuestionIndex: 0,
        optionsToDisplay: []
      });
      await Promise.resolve();
      await Promise.resolve();

      expect(host.currentQuestion.set).not.toHaveBeenCalled();
      expect(host.initializeForm).not.toHaveBeenCalled();
      expect(options$.observed).toBe(false);
    });
  });
});
