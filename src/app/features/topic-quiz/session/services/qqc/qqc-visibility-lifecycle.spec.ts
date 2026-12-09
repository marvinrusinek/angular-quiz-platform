import { EMPTY, Subject } from 'rxjs';

import { QuizSetupService } from '../../flow/quiz-setup.service';
import { QqcOrchExplanationService } from './qqc-orch-explanation.service';
import { QqcOrchLifecycleService } from './qqc-orch-lifecycle.service';

/**
 * Regression: NG0953 on tab return after leaving a quiz question. The visibility listener used to be removed with a
 * different `.bind()` function than the one registered, so every quiz visit leaked a live document listener, and the
 * async restore wrote (and emitted) through a destroyed component.
 */
describe('question visibility handling and teardown', () => {
  const tabChange = (hidden: boolean): void => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden
    });
    document.dispatchEvent(new Event('visibilitychange'));
  };

  function makeHost() {
    const destroyCallbacks: Array<() => void> = [];
    const host: any = {
      _isDestroyed: false,
      destroyRef: {
        onDestroy: (cb: () => void) => {
          destroyCallbacks.push(cb);
          return () => undefined;
        }
      },
      lifecycle: { createRenderReadyObservable: () => EMPTY },
      nextButtonStateService: { cleanupNextButtonStateStream: jest.fn() },
      onVisibilityChange: jest.fn(async () => undefined)
    };
    return {
      host,
      destroy: (svc: QqcOrchLifecycleService) => {
        host._isDestroyed = true;
        svc.runOnDestroy(host);
      }
    };
  }
  const register = (svc: QqcOrchLifecycleService, host: unknown): void =>
    (svc as any).setupRenderReadyStream(host);

  afterEach(() => tabChange(false));

  describe('the document listener (QqcOrchLifecycleService)', () => {
    it('runs the active question exactly once per tab change', () => {
      const svc = new QqcOrchLifecycleService();
      const { host, destroy } = makeHost();
      register(svc, host);

      tabChange(true);
      tabChange(false);
      expect(host.onVisibilityChange).toHaveBeenCalledTimes(2); // once per event, not twice
      destroy(svc);
    });

    it('is fully removed on destroy: repeated quiz visits leave no listener behind', () => {
      const svc = new QqcOrchLifecycleService();
      const visits = [makeHost(), makeHost(), makeHost()];
      for (const visit of visits) {
        register(svc, visit.host);
        visit.destroy(svc);
      }
      const live = makeHost();
      register(svc, live.host);

      tabChange(true);
      expect(live.host.onVisibilityChange).toHaveBeenCalledTimes(1);
      for (const visit of visits)
        expect(visit.host.onVisibilityChange).not.toHaveBeenCalled();
      live.destroy(svc);
    });

    it("does not remove another component's listener", () => {
      const svc = new QqcOrchLifecycleService();
      const a = makeHost();
      const b = makeHost();
      register(svc, a.host);
      register(svc, b.host);
      a.destroy(svc);

      tabChange(true);
      expect(a.host.onVisibilityChange).not.toHaveBeenCalled();
      expect(b.host.onVisibilityChange).toHaveBeenCalledTimes(1);
      b.destroy(svc);
    });

    it('a handler that is still registered ignores a destroyed question', () => {
      const svc = new QqcOrchLifecycleService();
      const { host } = makeHost();
      register(svc, host);
      host._isDestroyed = true; // destroyed, listener not yet removed

      tabChange(true);
      expect(host.onVisibilityChange).not.toHaveBeenCalled();
      svc.runOnDestroy(host);
    });
  });

  describe('the async restore (QqcOrchExplanationService.runOnVisibilityChange)', () => {
    function restoreHost(over: Record<string, unknown> = {}) {
      const host: any = {
        _isDestroyed: false,
        quizId: () => 'q1',
        currentQuestionIndex: () => 0,
        currentQuestion: () => null,
        optionsToDisplay: Object.assign(() => [], { set: jest.fn() }),
        displayMode: { set: jest.fn() },
        feedbackText: { set: jest.fn() },
        displayExplanation: Object.assign(() => false, { set: jest.fn() }),
        correctMessage: () => '',
        explanationTextService: {},
        feedbackManager: { restoreFeedbackState: jest.fn() },
        safeSetDisplayState: jest.fn(),
        normalizeIndex: (i: number) => i,
        navigationHandler: {
          persistStateOnHide: jest.fn(),
          resetExplanationStateOnHide: jest.fn(),
          captureElapsedOnHide: jest.fn(async () => undefined),
          handleFastPathExpiry: jest.fn(async () => ({
            shouldExpire: false,
            expiredIndex: 0
          })),
          performFullVisibilityRestore: jest.fn(async () => ({
            displayMode: 'question',
            optionsToDisplay: [],
            feedbackText: 'x',
            shouldShowExplanation: false
          })),
          refreshExplanationStatePostRestore: jest.fn()
        },
        ...over
      };
      return host;
    }
    const svc = (): QqcOrchExplanationService =>
      Object.create(QqcOrchExplanationService.prototype);

    it('a destroyed question writes nothing when the tab goes hidden', async () => {
      const host = restoreHost({ _isDestroyed: true });
      jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

      await svc().runOnVisibilityChange(host);
      expect(host.navigationHandler.persistStateOnHide).not.toHaveBeenCalled();
    });

    it('a question destroyed WHILE the restore runs does not write or emit afterwards', async () => {
      const host = restoreHost();
      host.navigationHandler.performFullVisibilityRestore = jest.fn(
        async () => {
          host._isDestroyed = true; // navigated to Results mid-restore
          return {
            displayMode: 'question',
            optionsToDisplay: [],
            feedbackText: 'x',
            shouldShowExplanation: false
          };
        }
      );
      jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
      jest.useFakeTimers();

      await svc().runOnVisibilityChange(host);
      jest.advanceTimersByTime(2000);
      jest.useRealTimers();

      expect(host.feedbackText.set).not.toHaveBeenCalled();
      expect(host.displayMode.set).not.toHaveBeenCalled();
      expect(host.safeSetDisplayState).not.toHaveBeenCalled();
      expect(
        host.navigationHandler.refreshExplanationStatePostRestore
      ).not.toHaveBeenCalled();
    });

    it('a live question still restores and refreshes as before', async () => {
      const host = restoreHost();
      jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
      jest.useFakeTimers();

      await svc().runOnVisibilityChange(host);
      jest.advanceTimersByTime(2000);
      jest.useRealTimers();

      expect(host.feedbackText.set).toHaveBeenCalledWith('x');
      expect(host.safeSetDisplayState).toHaveBeenCalledTimes(1);
      expect(
        host.navigationHandler.refreshExplanationStatePostRestore
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('QuizSetupService.wireConstructor page-visibility subscription', () => {
    it('stops reacting once the quiz page is destroyed (no subscriber per visit)', () => {
      const visibility$ = new Subject<boolean>();
      const handleVisibilityChange = jest.fn(() => false);
      const destroyCallbacks: Array<() => void> = [];
      const self: any = {
        sharedVisibilityService: {
          pageVisibility$: visibility$.asObservable()
        },
        quizVisibilityRestoreService: { handleVisibilityChange },
        selectedOptionService: { isQuestionAnswered: () => true }
      };
      const host: any = {
        destroyRef: {
          onDestroy: (cb: () => void) => {
            destroyCallbacks.push(cb);
            return () => undefined;
          }
        },
        quizQuestionComponent: () => undefined,
        currentQuestion: () => null,
        optionsToDisplaySig: () => [],
        explanationToDisplay: () => '',
        combinedQuestionData: null,
        cdRef: { markForCheck: jest.fn() },
        currentQuestionIndex: () => 0
      };
      try {
        QuizSetupService.prototype.wireConstructor.call(self, host); // later wiring needs more collaborators than this test provides
      } catch {
        /* the visibility subscription above is established before that point */
      }

      visibility$.next(true);
      expect(handleVisibilityChange).toHaveBeenCalledTimes(1);

      destroyCallbacks.forEach((cb) => cb());
      visibility$.next(true);
      visibility$.next(false);
      expect(handleVisibilityChange).toHaveBeenCalledTimes(1);
    });
  });
});
