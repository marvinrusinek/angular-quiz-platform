import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import { QqcOrchLifecycleService } from './qqc-orch-lifecycle.service';

/**
 * TODO #87: after the question component's first load, `quizStateService.loading` stayed true.
 *
 * runOnInit AWAITS `host.loadQuestion()` (whose `finally` sets loading false) and only then runs bootstrapAndInitialize, whose seed step
 * (`setupFirstQuestionData`) sets loading TRUE. Nothing paired that with a false, so the flag was true for the rest of the page's life
 * (on a plain first load and after a refresh alike). The bootstrap must hand the flag back when it finishes, unless a load is genuinely
 * in flight, and the true it sets for the duration of the initialisation must stay.
 */
describe('QqcOrchLifecycleService: loading flag after the bootstrap (TODO #87)', () => {
  let service: QqcOrchLifecycleService;
  let state: QuizStateService;

  // bootstrapAndInitialize calls the SUPER class ngOnInit through Object.getPrototypeOf(Object.getPrototypeOf(host)).
  const makeHost = (over: Record<string, unknown> = {}): any => {
    const superProto = { ngOnInit: jest.fn() };
    const host = Object.create(Object.create(superProto));
    return Object.assign(host, {
    question: () => null,
    options: () => [],
    data: { set: jest.fn() },
    questionLoader: { buildInitialData: jest.fn() },
    initializeForm: jest.fn(),
    isLoading: signal(false), // the component's own in-flight flag (runLoadQuestion sets it)
    quizStateService: state,
    initializeQuiz: jest.fn(async () => undefined),
    initializeQuizDataAndRouting: jest.fn(async () => undefined),
    populateOptionsToDisplay: jest.fn(),
    ...over
    });
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    state = TestBed.inject(QuizStateService);
    service = new QqcOrchLifecycleService();
    // The phases that are not about the loading flag.
    for (const name of [
      'setupRenderReadyStream',
      'bootstrapComponentState',
      'bootstrapQuestionData',
      'applyFirstQuestion',
      'pushInitialSelectionMessage',
      'wirePostLoadSubscriptions'
    ]) {
      jest.spyOn(service as any, name).mockImplementation(() => undefined);
    }
  });

  const bootstrap = (host: any): Promise<void> => (service as any).bootstrapAndInitialize(host);

  it('leaves loading false when the bootstrap finishes and no load is in flight (the first load had already completed)', async () => {
    state.setLoading(false); // runLoadQuestion's finally, before the bootstrap
    await bootstrap(makeHost());
    expect(state.isLoading()).toBe(false);
  });

  it('keeps loading true while the initialisation awaits run (the original seed is unchanged)', async () => {
    let during: boolean | null = null;
    const host = makeHost({
      initializeQuiz: jest.fn(async () => {
        during = state.isLoading();
      })
    });
    await bootstrap(host);
    expect(during).toBe(true);
  });

  it('does not touch the flag when a load is genuinely in flight at the end of the bootstrap', async () => {
    const host = makeHost();
    host.isLoading.set(true); // a newer runLoadQuestion owns the flag now
    await bootstrap(host);
    expect(state.isLoading()).toBe(true);
  });

  it('does not clear a loading flag that a navigation owns (QuizNavigationService sets navigating + loading, and clears both itself)', async () => {
    const host = makeHost({
      initializeQuiz: jest.fn(async () => {
        state.setNavigating(true); // the user navigated while the bootstrap was still initialising
        state.setLoading(true);
      })
    });
    await bootstrap(host);
    expect(state.isLoading()).toBe(true);
    state.setNavigating(false);
    state.setLoading(false); // the navigation's own finally
    expect(state.isLoading()).toBe(false);
  });

  it('does not clear a flag taken by a (non-preserved) load that STARTS during the bootstrap', async () => {
    const host = makeHost({
      initializeQuizDataAndRouting: jest.fn(async () => {
        host.isLoading.set(true); // applyLoadingState: a new load marks itself in flight and sets loading
        state.setLoading(true);
      })
    });
    await bootstrap(host);
    expect(state.isLoading()).toBe(true);
  });

  it('still hands the flag back when a bootstrap step throws', async () => {
    const host = makeHost({
      initializeQuiz: jest.fn(async () => {
        throw new Error('boom');
      })
    });
    await bootstrap(host);
    expect(state.isLoading()).toBe(false);
  });
});
