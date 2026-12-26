import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';

import { QuizNavigationService } from './quiz-navigation.service';
import { QuizNavigationStateSyncService } from './quiz-navigation-state-sync.service';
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

/**
 * Characterization of QuizNavigationService's advance / navigate / reset / results paths: the ORDER and FREQUENCY of the side effects
 * its collaborators receive, plus the navigation flags. These pin today's behaviour so the service can be decomposed without changing
 * it; they describe what the code does, they are not a statement of what it ideally should do.
 */

/** Every collaborator call, in order, as "collaborator.method". */
let log: string[];
/** Arguments of every logged call, by "collaborator.method". */
let args: Record<string, unknown[][]>;

/**
 * A stand-in for one collaborator: each method call is logged (name + arguments) and runs the matching override, or does nothing.
 * Non-function overrides (values, signals) are returned as they are and not logged. Unknown properties read as undefined.
 */
function collaborator(name: string, impl: Record<string, any> = {}): any {
  const cache: Record<string, any> = {};
  return new Proxy(
    {},
    {
      set: (_t, prop, value) => {
        if (typeof prop === 'string') {
          impl[prop] = value; // the service assigns plain fields (userAnswers = [])
          delete cache[prop];
        }
        return true;
      },
      get: (_t, prop) => {
        if (typeof prop !== 'string' || prop === 'then') return undefined;
        if (prop in cache) return cache[prop];
        const key = `${name}.${prop}`;
        const hasImpl = prop in impl;
        if (hasImpl && typeof impl[prop] !== 'function') return impl[prop];
        const logged = METHODS.has(key);
        const fn = jest.fn((...a: unknown[]) => {
          if (logged) {
            log.push(key);
            (args[key] ??= []).push(a);
          }
          return hasImpl ? impl[prop](...a) : undefined;
        });
        cache[prop] = fn;
        return fn;
      }
    }
  );
}

/** Collaborator methods the service calls on a no-op stand-in (anything else reads as undefined, like a missing member). */
const METHODS = new Set<string>([
  'timer.recordElapsed',
  'data.prepareQuizSession',
  'timer.stopTimer',
  'timer.resetTimer',
  'timer.resetTimerFlagsFor',
  'explanation.resetExplanationState',
  'explanation.setShouldDisplayExplanation',
  'explanation.setIsExplanationTextDisplayed',
  'explanation.closeAllGates',
  'quizState.setDisplayState',
  'quizState.setLoading',
  'quizState.setNavigating',
  'quizState.setExplanationReady',
  'quizState.clearInteractedThisVisit',
  'loader.clearQA',
  'loader.resetUI',
  'quizState.setAnswered',
  'timer.restartForQuestion',
  'selected.captureRevisitDisplay',
  'loader.waitForDomStable',
  'loader.emitQuestionTextSafely',
  'selected.setAnswered',
  'selected.resetSelectionState',
  'selected.clearAllSelectionsForQuiz',
  'selected.clearSelectionsForQuestion',
  'quiz.resetScore',
  'quiz.clearAllAnswerState',
  'quiz.setQuizId',
  'quiz.clearAnswerStateAt',
  'quiz.setCurrentQuestionIndex',
  'quiz.setCurrentQuestion',
  'quiz.updateBadgeText',
  'verdicts.clearAll',
  'verdicts.clearEarnedVerdicts',
  'nextButton.reset'
]);

const QUESTIONS = [1, 2, 3, 4].map((n) => ({
  questionText: `Q${n} text`,
  options: [{ text: `a${n}` }]
}));

describe('QuizNavigationService characterization', () => {
  let service: QuizNavigationService;
  let router: any;
  let quizService: any;
  let timer: any;
  let quizState: any;
  let explanation: any;
  let selected: any;
  let verdicts: any;
  let dataService: any;
  let routeParams: Record<string, string | null>;
  let elapsed: number | null;
  let timerRunning: boolean;
  let currentIndex: number;
  const sync = () => TestBed.inject(QuizNavigationStateSyncService);

  /** Position of the first router.navigateByUrl in the log (everything before it is the navigation preamble). */
  const navigateAt = (): number => log.indexOf('router.navigateByUrl');
  const before = (): string[] => log.slice(0, navigateAt());
  const countOf = (key: string): number => log.filter((k) => k === key).length;
  const callsOf = (key: string): unknown[][] => args[key] ?? [];
  const inOrder = (keys: string[]): void => {
    let from = -1;
    for (const k of keys) {
      const at = log.indexOf(k, from + 1);
      expect(`${k} @${at}`).not.toMatch(/@-1$/);
      expect(at).toBeGreaterThan(from);
      from = at;
    }
  };

  function setup(
    opts: {
      routerUrl?: string;
      navigate?: (url: string) => Promise<boolean>;
      landOn?: (url: string) => string;
      quizImpl?: Record<string, any>;
      quizId?: string;
      route?: Record<string, string | null>;
    } = {}
  ): void {
    TestBed.resetTestingModule();
    log = [];
    args = {};
    elapsed = 4.5;
    timerRunning = false;
    currentIndex = 0;
    routeParams = opts.route ?? { questionIndex: '2', quizId: 'q' };

    router = {
      url: opts.routerUrl ?? '/quiz/question/q/2',
      routerState: {
        snapshot: { root: { paramMap: { get: () => null }, firstChild: null } }
      },
      navigateByUrl: jest.fn(async (url: string, ...rest: unknown[]) => {
        log.push('router.navigateByUrl');
        (args['router.navigateByUrl'] ??= []).push([url, ...rest]);
        const result = opts.navigate ? await opts.navigate(url) : true;
        if (result && url.startsWith('/quiz/question/'))
          router.url = opts.landOn ? opts.landOn(url) : url;
        return result;
      })
    };
    quizService = collaborator('quiz', {
      quizId: opts.quizId ?? 'q',
      questionCorrectness: new Map<number, boolean>([[0, true]]),
      selectedOptionsMap: new Map([[0, []]]),
      userAnswers: [1],
      answers: [1],
      getCurrentQuestionIndex: () => currentIndex,
      getQuestionByIndex: (i: number) => of(QUESTIONS[i]),
      getActiveQuiz: () => ({ questions: QUESTIONS }),
      ...opts.quizImpl
    });
    timer = collaborator('timer', {
      elapsedTimeSig: () => elapsed,
      get isTimerRunning() {
        return timerRunning;
      }
    });
    quizState = collaborator('quizState');
    explanation = collaborator('explanation');
    selected = collaborator('selected', {
      getSelectionHistoryTextsForQuestion: () => [],
      uiSelectedTextsForQuestion: () => null,
      getSelectedOptionsForQuestion: () => []
    });
    verdicts = collaborator('verdicts');
    dataService = collaborator('data', {
      prepareQuizSession: () => of([])
    });
    const loader = collaborator('loader', {
      waitForDomStable: () => Promise.resolve(),
      quietZoneUntilSig: { set: jest.fn() },
      questionToDisplaySig: { set: jest.fn() }
    });

    TestBed.configureTestingModule({
      providers: [
        QuizNavigationService,
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: { get: (n: string) => routeParams[n] ?? null } }
          }
        },
        { provide: ExplanationTextService, useValue: explanation },
        { provide: NextButtonStateService, useValue: collaborator('nextButton') },
        { provide: OptionLockStateService, useValue: collaborator('lock') },
        { provide: QqcQuestionLoaderService, useValue: loader },
        { provide: QuestionVerdictService, useValue: verdicts },
        { provide: QuizDataService, useValue: dataService },
        { provide: QuizQuestionManagerService, useValue: collaborator('mgr') },
        { provide: TopicQuizTypeRegistry, useValue: collaborator('registry') },
        { provide: QuizService, useValue: quizService },
        { provide: QuizStateService, useValue: quizState },
        { provide: SelectedOptionService, useValue: selected },
        { provide: TimerService, useValue: timer },
        { provide: TopicQuizAttemptService, useValue: { finalizeAttempt: jest.fn(() => of(null)) } }
      ]
    });
    service = TestBed.inject(QuizNavigationService);
  }

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  describe('advanceToNextQuestion', () => {
    it('does nothing and returns false while a navigation is already in flight', async () => {
      setup();
      service.isNavigating = true;

      expect(await service.advanceToNextQuestion()).toBe(false);

      expect(log).toEqual([]);
    });

    it('records the leaving question time, then resets the explanation state, then navigates to the next route question', async () => {
      setup({ route: { questionIndex: '2', quizId: 'q' } });
      currentIndex = 1;

      expect(await service.advanceToNextQuestion()).toBe(true);

      expect(callsOf('timer.recordElapsed')[0]).toEqual([1, 4.5]);
      inOrder([
        'timer.recordElapsed',
        'explanation.resetExplanationState',
        'quizState.setDisplayState',
        'loader.clearQA',
        'router.navigateByUrl'
      ]);
      // route question 2 + 1 => question 3 => URL /3
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/3');
      // the pre-navigation reset: this exact sequence, once (the navigation then resets again once it has landed)
      expect(before().slice(0, 4)).toEqual([
        'timer.recordElapsed',
        'explanation.resetExplanationState',
        'quizState.setDisplayState',
        'loader.clearQA'
      ]);
      expect(callsOf('quizState.setDisplayState')[0]).toEqual([
        { mode: 'question', answered: false }
      ]);
    });

    it('records 0 when no elapsed time is available, and records nothing when there is no current question', async () => {
      setup();
      currentIndex = 0;
      elapsed = null;
      await service.advanceToNextQuestion();
      expect(callsOf('timer.recordElapsed')[0]).toEqual([0, 0]);

      setup();
      currentIndex = -1;
      await service.advanceToNextQuestion();
      expect(countOf('timer.recordElapsed')).toBe(0);
    });

    it('still navigates when the pre-navigation explanation reset throws (the error is logged, not propagated)', async () => {
      setup();
      explanation.resetExplanationState.mockImplementationOnce(() => {
        throw new Error('reset failed');
      });

      expect(await service.advanceToNextQuestion()).toBe(true);

      expect(console.error).toHaveBeenCalledWith(
        'QuizNavigationService.advanceToNextQuestion explanation reset failed:',
        expect.any(Error)
      );
      expect(countOf('router.navigateByUrl')).toBe(1);
    });

    it('leaves isNavigating false once the navigation has finished', async () => {
      setup();

      await service.advanceToNextQuestion();

      expect(service.isNavigating).toBe(false);
      expect(callsOf('quizState.setNavigating')).toEqual([[true], [false]]);
    });
  });

  describe('advanceToPreviousQuestion', () => {
    it('on the first question: returns false, never navigates, but has already flagged the previous-navigation state and hidden the explanation', async () => {
      setup({ route: { questionIndex: '1', quizId: 'q' } });

      expect(await service.advanceToPreviousQuestion()).toBe(false);

      expect(countOf('router.navigateByUrl')).toBe(0);
      expect(service.isNavigatingToPreviousSig()).toBe(true);
      expect(callsOf('quizState.setLoading')).toEqual([[false]]);
      expect(callsOf('explanation.setShouldDisplayExplanation')).toEqual([[false]]);
    });

    it('flags previous-navigation, ends direct-entry, clears loading and hides the explanation BEFORE navigating', async () => {
      setup({ route: { questionIndex: '3', quizId: 'q' } });
      service.directEntryIndexSig.set(2);

      expect(await service.advanceToPreviousQuestion()).toBe(true);

      expect(service.directEntryIndexSig()).toBeNull();
      expect(service.isNavigatingToPreviousSig()).toBe(true);
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/2');
      // order of the first two preamble effects, then the navigation's own preamble and its explanation resets
      expect(before().slice(0, 2)).toEqual([
        'quizState.setLoading',
        'explanation.setShouldDisplayExplanation'
      ]);
    });

    it('applies the explanation-hide preamble twice (its own, then navigateToQuestion\'s), then the forced display reset', async () => {
      setup({ route: { questionIndex: '3', quizId: 'q' } });

      await service.advanceToPreviousQuestion();

      const hides = callsOf('explanation.setShouldDisplayExplanation');
      expect(hides.slice(0, 3)).toEqual([
        [false],
        [false],
        [false, { force: true }]
      ]);
      // and the interacted-this-visit flag of the question being moved to is cleared exactly once, before the navigation
      expect(callsOf('quizState.clearInteractedThisVisit')).toEqual([[1]]);
      expect(log.indexOf('quizState.clearInteractedThisVisit')).toBeLessThan(
        navigateAt()
      );
    });
  });

  describe('navigateToQuestion (direct navigation)', () => {
    it('runs the full pre-navigation preamble in this order, once, then flags the navigation as in progress', async () => {
      setup();

      await service.navigateToQuestion(2);

      expect(before().slice(0, 10)).toEqual([
        'explanation.setShouldDisplayExplanation', // preamble: hide
        'quizState.clearInteractedThisVisit', // preamble: forget the interaction on the target
        'explanation.setShouldDisplayExplanation', // resetRenderStateBeforeNavigation (forced)
        'explanation.setIsExplanationTextDisplayed',
        'explanation.closeAllGates',
        'quizState.setDisplayState',
        'quizState.setExplanationReady',
        'selected.captureRevisitDisplay', // revisit capture of the source
        'quizState.setNavigating',
        'quizState.setLoading'
      ]);
      expect(callsOf('explanation.setShouldDisplayExplanation')[0]).toEqual([false]);
      expect(callsOf('explanation.setShouldDisplayExplanation')[1]).toEqual([
        false,
        { force: true }
      ]);
      expect(callsOf('quizState.clearInteractedThisVisit')).toEqual([[2]]);
      expect(callsOf('quizState.setNavigating')[0]).toEqual([true]);
      expect(callsOf('quizState.setLoading')[0]).toEqual([true]);
      expect(service.isNavigatingToPreviousSig()).toBe(true);
    });

    it('ends direct-entry on any in-app navigation', async () => {
      setup();
      service.directEntryIndexSig.set(0);

      await service.navigateToQuestion(1);

      expect(service.directEntryIndexSig()).toBeNull();
    });

    it('is "navigating" while the router works and resets every navigation flag afterwards, on success', async () => {
      let during: boolean | undefined;
      setup({
        navigate: async () => {
          during = service.isNavigating;
          return true;
        }
      });

      expect(await service.navigateToQuestion(2)).toBe(true);

      expect(during).toBe(true);
      expect(service.isNavigating).toBe(false);
      expect(callsOf('quizState.setNavigating').slice(-1)[0]).toEqual([false]);
      expect(callsOf('quizState.setLoading').slice(-1)[0]).toEqual([false]);
    });

    it('returns false and still resets the flags when the router reports the navigation as unsuccessful (nothing is committed)', async () => {
      setup({ navigate: async () => false });

      expect(await service.navigateToQuestion(2)).toBe(false);

      expect(service.isNavigating).toBe(false);
      expect(callsOf('quizState.setNavigating').slice(-1)[0]).toEqual([false]);
      expect(callsOf('quizState.setLoading').slice(-1)[0]).toEqual([false]);
      expect(countOf('quiz.setCurrentQuestionIndex')).toBe(0);
      expect(countOf('timer.resetTimerFlagsFor')).toBe(0);
    });

    it('returns false, logs, and resets the flags when the navigation throws', async () => {
      setup({
        navigate: async () => {
          throw new Error('router blew up');
        }
      });

      expect(await service.navigateToQuestion(2)).toBe(false);

      expect(console.error).toHaveBeenCalledWith(
        'QuizNavigationService.navigateToQuestion navigation failed:',
        expect.any(Error)
      );
      expect(service.isNavigating).toBe(false);
      expect(callsOf('quizState.setLoading').slice(-1)[0]).toEqual([false]);
    });

    it('after landing: stops and resets the timer, commits the landed index, resets the UI and explanation state, then emits the question', async () => {
      setup({ route: { questionIndex: '1', quizId: 'q' } });

      expect(await service.navigateToQuestion(2)).toBe(true);

      expect(callsOf('timer.stopTimer')[0]).toEqual([undefined, { force: true }]);
      expect(callsOf('quiz.setCurrentQuestionIndex')[0]).toEqual([2]);
      expect(callsOf('timer.resetTimerFlagsFor')).toEqual([[2]]);
      expect(callsOf('selected.setAnswered')[0]).toEqual([false, true]);
      inOrder([
        'router.navigateByUrl',
        'timer.stopTimer',
        'timer.resetTimer',
        'timer.resetTimerFlagsFor',
        'quiz.setCurrentQuestionIndex',
        'explanation.resetExplanationState',
        'selected.setAnswered',
        'nextButton.reset',
        'loader.resetUI',
        'loader.emitQuestionTextSafely'
      ]);
      expect(callsOf('loader.emitQuestionTextSafely')[0]).toEqual(['Q3 text', 2]);
    });

    it('re-navigating to the question already shown first bounces through "/" so the route re-activates', async () => {
      setup({ routerUrl: '/quiz/question/q/3' });
      currentIndex = 2;

      await service.navigateToQuestion(2);

      expect(callsOf('router.navigateByUrl')[0]).toEqual([
        '/',
        { skipLocationChange: true }
      ]);
      expect(callsOf('router.navigateByUrl')[1][0]).toBe('/quiz/question/q/3');
    });
  });

  describe('resetUIAndNavigate', () => {
    it('returns false without navigating when no quiz id can be resolved', async () => {
      setup({ quizId: '', route: { quizId: null, questionIndex: null } });

      expect(await service.resetUIAndNavigate(1)).toBe(false);

      expect(countOf('router.navigateByUrl')).toBe(0);
    });

    it('for a later question: flags previous-navigation, ends direct-entry, clears the target interaction, hydrates, commits and navigates', async () => {
      setup();
      service.directEntryIndexSig.set(1);

      expect(await service.resetUIAndNavigate(2)).toBe(true);

      expect(service.directEntryIndexSig()).toBeNull();
      expect(service.isNavigatingToPreviousSig()).toBe(true);
      expect(callsOf('quizState.clearInteractedThisVisit')).toEqual([[2]]);
      expect(callsOf('data.prepareQuizSession')[0]).toEqual(['q']);
      expect(callsOf('quiz.setCurrentQuestionIndex')).toEqual([[2]]);
      expect(callsOf('quiz.setCurrentQuestion')[0][0]).toBe(QUESTIONS[2]);
      expect(callsOf('quiz.updateBadgeText')).toEqual([[3, 4]]);
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/3');
      inOrder([
        'quizState.clearInteractedThisVisit',
        'data.prepareQuizSession',
        'quiz.setCurrentQuestionIndex',
        'quiz.setCurrentQuestion',
        'quiz.updateBadgeText',
        'router.navigateByUrl'
      ]);
    });

    it('for a later question: leaves score, selections, verdicts and stored attempt state alone', async () => {
      setup();
      localStorage.setItem('questionCorrectness', 'keep');

      await service.resetUIAndNavigate(2);

      expect(countOf('quiz.resetScore')).toBe(0);
      expect(countOf('selected.resetSelectionState')).toBe(0);
      expect(countOf('verdicts.clearAll')).toBe(0);
      expect(quizService.questionCorrectness.size).toBe(1);
      expect(localStorage.getItem('questionCorrectness')).toBe('keep');
    });

    it('for the first question: starts the attempt clean (score, answers, selections, verdicts, stored state), in order, before hydrating', async () => {
      setup();
      localStorage.setItem('questionCorrectness', 'x');

      await service.resetUIAndNavigate(0);

      expect(quizService.questionCorrectness.size).toBe(0);
      expect(quizService.selectedOptionsMap.size).toBe(0);
      expect(quizService.userAnswers).toEqual([]);
      expect(quizService.answers).toEqual([]);
      expect(callsOf('selected.clearAllSelectionsForQuiz')).toEqual([['q']]);
      expect(callsOf('verdicts.clearEarnedVerdicts')).toEqual([['q']]);
      expect(localStorage.getItem('questionCorrectness')).toBeNull();
      inOrder([
        'quizState.clearInteractedThisVisit',
        'quiz.resetScore',
        'selected.resetSelectionState',
        'selected.clearAllSelectionsForQuiz',
        'quiz.clearAllAnswerState',
        'verdicts.clearAll',
        'verdicts.clearEarnedVerdicts',
        'data.prepareQuizSession',
        'quiz.setCurrentQuestionIndex',
        'router.navigateByUrl'
      ]);
    });

    it('adopts an override quiz id when it differs from the service\'s', async () => {
      setup();

      await service.resetUIAndNavigate(1, 'other');

      expect(callsOf('quiz.setQuizId')).toEqual([['other']]);
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/other/2');
    });

    it('resolves true without navigating when the router is already on that question URL', async () => {
      setup({ routerUrl: '/quiz/question/q/3' });

      expect(await service.resetUIAndNavigate(2)).toBe(true);

      expect(countOf('router.navigateByUrl')).toBe(0);
    });

    it('returns false and logs when the router reports the navigation as unsuccessful or throws', async () => {
      setup({ navigate: async () => false });
      expect(await service.resetUIAndNavigate(2)).toBe(false);

      setup({
        navigate: async () => {
          throw new Error('nope');
        }
      });
      expect(await service.resetUIAndNavigate(2)).toBe(false);
      expect(console.error).toHaveBeenCalledWith(
        'QuizNavigationService.resetUIAndNavigate navigation failed:',
        expect.any(Error)
      );
    });
  });

  /** A route-snapshot node: its own params and an optional first child. */
  const node = (params: Record<string, string | null>, firstChild: any = null): any => ({
    paramMap: { get: (n: string) => params[n] ?? null },
    firstChild
  });

  describe('route resolution (question index, quiz id, landed index, URLs)', () => {
    it('the current route question comes from the ACTIVE route first, ignoring the snapshot tree', async () => {
      setup({ route: { questionIndex: '4', quizId: 'q' } });
      router.routerState.snapshot.root = node({ questionIndex: '9' });

      await service.advanceToNextQuestion();

      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/5');
    });

    it('when the active route has none, walks the snapshot tree root-first through firstChild and takes the first valid value', async () => {
      setup({ route: { questionIndex: null, quizId: 'q' } });
      router.routerState.snapshot.root = node({}, node({ questionIndex: '4' }, node({ questionIndex: '8' })));

      await service.advanceToNextQuestion();

      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/5');
    });

    it('skips non-numeric, zero and negative values (active route and tree alike) and keeps walking', async () => {
      setup({ route: { questionIndex: 'abc', quizId: 'q' } });
      router.routerState.snapshot.root = node(
        { questionIndex: '0' },
        node({ questionIndex: '-2' }, node({ questionIndex: '2' }))
      );

      await service.advanceToNextQuestion();

      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/3');
    });

    it('parses a leading number the way parseInt does ("3x" is 3)', async () => {
      setup({ route: { questionIndex: '3x', quizId: 'q' } });

      await service.advanceToNextQuestion();

      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/4');
    });

    it('with no usable value anywhere, falls back to the service\'s current question (0-based) + 1', async () => {
      setup({ route: { questionIndex: null, quizId: 'q' } });
      currentIndex = 2;

      await service.advanceToNextQuestion();

      // route question = 2 + 1 = 3, next = 4
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/4');
    });

    it('previous: the offset target is route question - 1; a target below question 1 does not navigate', async () => {
      setup({ route: { questionIndex: '2', quizId: 'q' } });
      expect(await service.advanceToPreviousQuestion()).toBe(true);
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/q/1');

      setup({ route: { questionIndex: null, quizId: 'q' } });
      currentIndex = 0; // fallback route question 1 => target 0
      expect(await service.advanceToPreviousQuestion()).toBe(false);
      expect(countOf('router.navigateByUrl')).toBe(0);
    });

    it('resolveEffectiveQuizId: override, then the service, then the cached id, then the route, then storage, then null', () => {
      setup({ quizId: '', route: { quizId: null, questionIndex: null } });
      expect(service.resolveEffectiveQuizId('given')).toBe('given');
      // the override is now cached and wins over an empty service id
      expect(service.resolveEffectiveQuizId()).toBe('given');

      setup({ quizId: 'svc' });
      expect(service.resolveEffectiveQuizId()).toBe('svc');

      setup({ quizId: '', route: { quizId: 'active', questionIndex: null } });
      expect(service.resolveEffectiveQuizId()).toBe('active');
      expect(callsOf('quiz.setQuizId')).toEqual([['active']]);

      setup({ quizId: '', route: { quizId: null, questionIndex: null } });
      router.routerState.snapshot.root = node({}, node({}, node({ quizId: 'deep' })));
      expect(service.resolveEffectiveQuizId()).toBe('deep');
      expect(callsOf('quiz.setQuizId')).toEqual([['deep']]);

      setup({ quizId: '', route: { quizId: null, questionIndex: null } });
      localStorage.setItem('quizId', 'stored');
      expect(service.resolveEffectiveQuizId()).toBe('stored');
      expect(callsOf('quiz.setQuizId')).toEqual([['stored']]);

      setup({ quizId: '', route: { quizId: null, questionIndex: null } });
      localStorage.removeItem('quizId');
      expect(service.resolveEffectiveQuizId()).toBeNull();
    });

    it('the committed question is the one named by the landed URL; an unusable landed URL keeps the requested index', async () => {
      setup({ landOn: () => '/quiz/question/q/4?tab=1#x' });
      await service.navigateToQuestion(1);
      expect(callsOf('quiz.setCurrentQuestionIndex')[0]).toEqual([3]);

      for (const landed of [
        '/quiz/question/q/0',
        '/quiz/question/q/abc',
        '/quiz/question/q/',
        '/somewhere/else'
      ]) {
        setup({ landOn: () => landed });
        await service.navigateToQuestion(1);
        expect(callsOf('quiz.setCurrentQuestionIndex')[0]).toEqual([1]);
      }
    });

    it('builds the question URL as /quiz/question/<quizId>/<index + 1> and the Results URL as /quiz/results/<quizId>', async () => {
      setup({ quizId: 'my-quiz', route: { quizId: 'my-quiz', questionIndex: '1' } });
      await service.navigateToQuestion(6);
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/question/my-quiz/7');

      setup({ quizId: 'my-quiz' });
      service.navigateToResults();
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/results/my-quiz');
    });
  });

  describe('quiz id resolution: precedence, laziness, cache and service synchronization', () => {
    const noRoute = { quizId: null, questionIndex: null };

    it('an override wins, is cached, and is NOT pushed to the quiz service', () => {
      setup({ quizId: 'svc', route: noRoute });

      expect(service.resolveEffectiveQuizId('given')).toBe('given');

      expect(countOf('quiz.setQuizId')).toBe(0);
      // the cache now holds it: with an empty service id it is returned
      quizService.quizId = '';
      expect(service.resolveEffectiveQuizId()).toBe('given');
    });

    it('the service id wins over a stale cache and replaces it', () => {
      setup({ quizId: 'svc', route: noRoute });
      service.resolveEffectiveQuizId('old'); // cache = old
      quizService.quizId = 'new';

      expect(service.resolveEffectiveQuizId()).toBe('new');

      quizService.quizId = '';
      expect(service.resolveEffectiveQuizId()).toBe('new'); // the cache was updated
      expect(countOf('quiz.setQuizId')).toBe(0);
    });

    it('a cached id is returned without touching the route, storage or the service setter', () => {
      setup({ quizId: '', route: noRoute });
      service.resolveEffectiveQuizId('kept');
      Object.defineProperty(router, 'routerState', {
        get: () => {
          throw new Error('route must not be read');
        }
      });
      const read = jest.spyOn(Storage.prototype, 'getItem');

      expect(service.resolveEffectiveQuizId()).toBe('kept');

      expect(read).not.toHaveBeenCalled();
      expect(countOf('quiz.setQuizId')).toBe(0);
    });

    it('a route id is cached and pushed to the service, and storage is not read', () => {
      setup({ quizId: '', route: { quizId: 'from-route', questionIndex: null } });
      const read = jest.spyOn(Storage.prototype, 'getItem');

      expect(service.resolveEffectiveQuizId()).toBe('from-route');

      expect(callsOf('quiz.setQuizId')).toEqual([['from-route']]);
      expect(read).not.toHaveBeenCalled();
      quizService.quizId = '';
      expect(service.resolveEffectiveQuizId()).toBe('from-route'); // cached
      expect(countOf('quiz.setQuizId')).toBe(1);
    });

    it('a stored id is the last resort: cached and pushed to the service', () => {
      setup({ quizId: '', route: noRoute });
      localStorage.setItem('quizId', 'from-storage');

      expect(service.resolveEffectiveQuizId()).toBe('from-storage');

      expect(callsOf('quiz.setQuizId')).toEqual([['from-storage']]);
    });

    it('unreadable storage is swallowed and resolves to null', () => {
      setup({ quizId: '', route: noRoute });
      jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('denied');
      });

      expect(service.resolveEffectiveQuizId()).toBeNull();
      expect(countOf('quiz.setQuizId')).toBe(0);
    });

    it('Results navigation prefers the cached id over the service id (cache first)', async () => {
      setup({ quizId: 'svc', route: noRoute });
      service.resolveEffectiveQuizId('cached');
      quizService.quizId = 'newer';

      service.navigateToResults();

      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/results/cached');
    });

    it('Results navigation with an empty cache resolves like everything else (service id, then route, then storage)', () => {
      setup({ quizId: 'svc', route: noRoute });
      service.navigateToResults();
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/results/svc');

      setup({ quizId: '', route: { quizId: 'r', questionIndex: null } });
      service.navigateToResults();
      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/results/r');
    });

    it('a navigation caches the id it used, so a later empty service id still resolves', async () => {
      setup({ quizId: 'q', route: noRoute });
      await service.navigateToQuestion(1);
      quizService.quizId = '';

      expect(service.resolveEffectiveQuizId()).toBe('q');
    });
  });

  describe('stale-state clearing: was the question scored correct (original vs shuffled index)', () => {
    /** Runs the stale-state clearing from source question 0 to the destination; returns what it did. */
    function run(dest: number, quizImpl: Record<string, any> = {}) {
      setup({ quizImpl });
      currentIndex = 0;
      sync().clearStaleNavigationState(dest);
      return {
        preserved: callsOf('selected.clearSelectionsForQuestion'),
        wiped: callsOf('quiz.clearAnswerStateAt').map((c) => c[0])
      };
    }
    const shuffled = (map: (q: string, i: number) => unknown, extra = {}) => {
      const toOriginalIndex = jest.fn(map);
      const impl: Record<string, any> = {
        isShuffleEnabled: () => true,
        shuffledQuestions: QUESTIONS,
        scoringService: { quizShuffleService: { toOriginalIndex } },
        ...extra
      };
      return { impl, toOriginalIndex };
    };
    const neither = [
      [0, false],
      [2, false]
    ];

    it('unshuffled: a question scored under its own index keeps its selection history; others are cleared and wiped', () => {
      const r = run(2, { questionCorrectness: new Map([[0, true]]) });

      expect(r.preserved).toEqual([
        [0, true], // source question was scored correct
        [2, false] // destination was not
      ]);
      // the destination is wiped (not scored); the scored source is not
      expect(r.wiped).toEqual([2]);
    });

    it('a destination scored correct is neither cleared of history nor wiped', () => {
      const r = run(2, { questionCorrectness: new Map([[2, true]]) });

      expect(r.preserved).toEqual([
        [0, false],
        [2, true]
      ]);
      expect(r.wiped).toEqual([0]);
    });

    it('with no scoring data at all, nothing counts as scored and nothing throws', () => {
      for (const questionCorrectness of [undefined, null, new Map()]) {
        const r = run(2, { questionCorrectness });
        expect(r.preserved).toEqual(neither);
        expect(r.wiped).toEqual([2, 0]);
      }
    });

    it('shuffled: a display index is mapped to its ORIGINAL index before the scoring check', () => {
      const { impl, toOriginalIndex } = shuffled((_q, i) => (i === 2 ? 1 : 3), {
        questionCorrectness: new Map([[1, true]]) // original 1 scored
      });

      const r = run(2, impl);

      expect(toOriginalIndex).toHaveBeenCalledWith('q', 2);
      expect(toOriginalIndex).toHaveBeenCalledWith('q', 0);
      expect(r.preserved).toEqual([
        [0, false], // display 0 -> original 3, not scored
        [2, true] // display 2 -> original 1, scored
      ]);
      expect(r.wiped).toEqual([0]);
    });

    it('a direct hit on the display index wins without any mapping', () => {
      const { impl, toOriginalIndex } = shuffled(() => 99, {
        questionCorrectness: new Map([
          [0, true],
          [2, true]
        ])
      });

      const r = run(2, impl);

      expect(toOriginalIndex).not.toHaveBeenCalled();
      expect(r.preserved).toEqual([
        [0, true],
        [2, true]
      ]);
      expect(r.wiped).toEqual([]);
    });

    it('the mapping is used only when shuffling is on AND shuffled questions exist', () => {
      const off = shuffled(() => 1, {
        questionCorrectness: new Map([[1, true]])
      });
      off.impl['isShuffleEnabled'] = () => false;
      expect(run(2, off.impl).preserved).toEqual(neither);
      expect(off.toOriginalIndex).not.toHaveBeenCalled();

      const empty = shuffled(() => 1, {
        questionCorrectness: new Map([[1, true]])
      });
      empty.impl['shuffledQuestions'] = [];
      expect(run(2, empty.impl).preserved).toEqual(neither);
      expect(empty.toOriginalIndex).not.toHaveBeenCalled();
    });

    it('the quiz id for the mapping comes from the service, else lastQuizId in storage, else no mapping', () => {
      const a = shuffled(() => 1, {
        quizId: '',
        questionCorrectness: new Map([[1, true]])
      });
      localStorage.setItem('lastQuizId', 'last');
      expect(run(2, a.impl).preserved[1]).toEqual([2, true]);
      expect(a.toOriginalIndex).toHaveBeenCalledWith('last', 2);

      localStorage.removeItem('lastQuizId');
      const b = shuffled(() => 1, {
        quizId: '',
        questionCorrectness: new Map([[1, true]])
      });
      expect(run(2, b.impl).preserved).toEqual(neither);
      expect(b.toOriginalIndex).not.toHaveBeenCalled();
    });

    it('an unusable mapping (null, negative, not a number, throwing, no scoring service) counts as not scored', () => {
      for (const mapped of [null, undefined, -1, 'x']) {
        const m = shuffled(() => mapped as never, {
          questionCorrectness: new Map([[1, true]])
        });
        expect(run(2, m.impl).preserved).toEqual(neither);
      }

      const boom = shuffled(
        () => {
          throw new Error('mapping failed');
        },
        { questionCorrectness: new Map([[1, true]]) }
      );
      expect(run(2, boom.impl).preserved).toEqual(neither);

      const none = shuffled(() => 1, {
        questionCorrectness: new Map([[1, true]])
      });
      none.impl['scoringService'] = undefined;
      expect(run(2, none.impl).preserved).toEqual(neither);
    });

    it('a mapped original index of 0 is valid (it is "not negative")', () => {
      const m = shuffled(() => 0, {
        questionCorrectness: new Map([[0, true]])
      });

      // destination 2 is not directly scored, but maps to original 0, which is
      expect(run(2, m.impl).preserved[1]).toEqual([2, true]);
    });
  });

  describe('state sync: revisit capture, destination answered state, explanation reset', () => {
    /** Display texts captured for the source question (the last capture). */
    const captured = () => callsOf('selected.captureRevisitDisplay');

    it('revisit capture: unions the live-signal texts and the selection history', () => {
      setup();
      currentIndex = 1;
      selected.uiSelectedTextsForQuestion = () => new Set(['a', 'b']);
      selected.getSelectionHistoryTextsForQuestion = () => ['b', 'c'];

      sync().captureRevisitDisplayForSource(3);

      expect(captured()).toEqual([[1, ['a', 'b', 'c']]]);
    });

    it('revisit capture: falls back to the selected options only when no text was found', () => {
      setup();
      currentIndex = 1;
      selected.getSelectedOptionsForQuestion = () => [
        { text: 'x', selected: true },
        { text: 'y', highlight: true },
        { text: 'z', showIcon: true },
        { text: 'plain' },
        { text: '', selected: true },
        null
      ];

      sync().captureRevisitDisplayForSource(3);

      expect(captured()).toEqual([[1, ['x', 'y', 'z']]]);

      const spy = jest.fn(() => []);
      selected.getSelectedOptionsForQuestion = spy;
      selected.getSelectionHistoryTextsForQuestion = () => ['h'];
      sync().captureRevisitDisplayForSource(3);
      expect(spy).not.toHaveBeenCalled();
    });

    it('revisit capture: records an empty set when nothing was selected', () => {
      setup();
      currentIndex = 2;

      sync().captureRevisitDisplayForSource(0);

      expect(captured()).toEqual([[2, []]]);
    });

    it('revisit capture: does nothing for a negative source or the same question', () => {
      setup();
      currentIndex = -1;
      sync().captureRevisitDisplayForSource(0);
      currentIndex = 2;
      sync().captureRevisitDisplayForSource(2);

      expect(captured()).toEqual([]);
    });

    it('revisit capture: a failing read is swallowed', () => {
      setup();
      currentIndex = 1;
      selected.uiSelectedTextsForQuestion = () => {
        throw new Error('boom');
      };

      expect(() =>
        sync().captureRevisitDisplayForSource(3)
      ).not.toThrow();
      expect(captured()).toEqual([]);
    });

    it('destination state: always restarts the timer first, then enables Next only when answered', () => {
      setup();
      quizState.isQuestionAnswered = () => true;

      sync().applyDestinationAnsweredState(2);

      expect(callsOf('timer.restartForQuestion')).toEqual([[2]]);
      expect(callsOf('quizState.setAnswered')).toEqual([[true]]);
      expect(callsOf('selected.setAnswered')).toEqual([[true, true]]);
      inOrder([
        'timer.restartForQuestion',
        'quizState.setAnswered',
        'selected.setAnswered'
      ]);
    });

    it('destination state: an unanswered destination is restarted but never disabled', () => {
      setup();
      quizState.isQuestionAnswered = () => false;

      sync().applyDestinationAnsweredState(2);

      expect(callsOf('timer.restartForQuestion')).toEqual([[2]]);
      expect(countOf('quizState.setAnswered')).toBe(0);
      expect(countOf('selected.setAnswered')).toBe(0);
    });

    it('explanation + state reset: resets the explanation, shows question mode, clears the Q&A, in that order', () => {
      setup();

      sync().resetExplanationAndState();

      expect(log).toEqual([
        'explanation.resetExplanationState',
        'quizState.setDisplayState',
        'loader.clearQA'
      ]);
      expect(callsOf('quizState.setDisplayState')).toEqual([
        [{ mode: 'question', answered: false }]
      ]);
    });

    it('explanation display reset: forced hide, gates closed, text cleared, question mode, not ready', () => {
      setup();
      const questionToDisplaySig = { set: jest.fn() };
      (service as any).quizQuestionLoaderService.questionToDisplaySig =
        questionToDisplaySig;

      service.resetRenderStateBeforeNavigation(3);

      expect(log).toEqual([
        'explanation.setShouldDisplayExplanation',
        'explanation.setIsExplanationTextDisplayed',
        'explanation.closeAllGates',
        'quizState.setDisplayState',
        'quizState.setExplanationReady'
      ]);
      expect(callsOf('explanation.setShouldDisplayExplanation')).toEqual([
        [false, { force: true }]
      ]);
      expect(callsOf('explanation.setIsExplanationTextDisplayed')).toEqual([
        [false]
      ]);
      expect(questionToDisplaySig.set).toHaveBeenCalledWith('');
      expect(callsOf('quizState.setExplanationReady')).toEqual([[false]]);
    });

    it('explanation display reset: a failing question-text clear does not stop the rest', () => {
      setup();
      (service as any).quizQuestionLoaderService.questionToDisplaySig = {
        set: () => {
          throw new Error('boom');
        }
      };

      service.resetRenderStateBeforeNavigation(0);

      expect(countOf('quizState.setExplanationReady')).toBe(1);
    });
  });

  describe('fresh attempt (first question) and question fetch', () => {
    it('first question: writes and removes exactly the stored attempt keys', async () => {
      setup();
      for (const k of ['questionCorrectness', 'selectedOptionsMap', 'userAnswers'])
        localStorage.setItem(k, 'old');
      sessionStorage.setItem('selectedOptionsMap', 'old');
      localStorage.setItem('savedQuestionIndex', '5');
      localStorage.setItem('correctAnswersCount', '5');

      await service.resetUIAndNavigate(0);

      expect(localStorage.getItem('savedQuestionIndex')).toBe('0');
      expect(localStorage.getItem('correctAnswersCount')).toBe('0');
      expect(localStorage.getItem('questionCorrectness')).toBeNull();
      expect(localStorage.getItem('selectedOptionsMap')).toBeNull();
      expect(localStorage.getItem('userAnswers')).toBeNull();
      expect(sessionStorage.getItem('selectedOptionsMap')).toBeNull();
    });

    it('first question: a failing storage does not stop the navigation', async () => {
      setup();
      const spy = jest
        .spyOn(Storage.prototype, 'setItem')
        .mockImplementation(() => {
          throw new Error('quota');
        });

      try {
        expect(await service.resetUIAndNavigate(0)).toBe(true);
      } finally {
        spy.mockRestore();
      }
      expect(countOf('router.navigateByUrl')).toBe(1);
    });

    describe('fetchAndEmitQuestion', () => {
      const run = async (index: number, quizImpl: Record<string, any> = {}) => {
        setup({ quizImpl });
        const byIndex = new Map([[1, { next: jest.fn() }]]);
        const gate = new Map([[1, { next: jest.fn() }]]);
        const sig = { set: jest.fn() };
        // the real service has no such subjects (the stand-in would invent them)
        explanation.shouldDisplayExplanationSubject = undefined;
        explanation.isExplanationTextDisplayedSubject = undefined;
        explanation._byIndex = byIndex;
        explanation._gate = gate;
        explanation.formattedExplanationSig = sig;
        const banner = jest.fn();
        quizService.updateCorrectAnswersText = banner;
        const result = await (service as any).fetchAndEmitQuestion(index);
        return { result, byIndex, gate, sig, banner };
      };

      it('commits the index, clears explanation caches, emits the trimmed text', async () => {
        const r = await run(2);

        expect(callsOf('quiz.setCurrentQuestionIndex')).toEqual([[2]]);
        expect(explanation._activeIndex).toBe(2);
        expect(r.sig.set).toHaveBeenCalledWith('');
        expect(r.byIndex.get(1)!.next).toHaveBeenCalledWith('');
        expect(r.gate.get(1)!.next).toHaveBeenCalledWith(false);
        expect(callsOf('loader.emitQuestionTextSafely')).toEqual([
          ['Q3 text', 2]
        ]);
        expect(r.result.fresh).toBe(QUESTIONS[2]);
        expect(r.result.explanationRaw).toBe('');
      });

      it('releases the loader freeze before emitting', async () => {
        await run(0);
        const loader = (service as any).quizQuestionLoaderService;

        expect(loader._frozen).toBe(false);
        expect(loader._isVisualFrozen).toBe(false);
        expect(loader._renderFreezeUntil).toBe(0);
        expect(loader.quietZoneUntilSig.set).toHaveBeenCalled();
      });

      it('returns null, and changes nothing, when the question is missing', async () => {
        const r = await run(0, { getQuestionByIndex: () => of(null) });

        expect(r.result).toBeNull();
        expect(countOf('quiz.setCurrentQuestionIndex')).toBe(0);
        expect(countOf('loader.emitQuestionTextSafely')).toBe(0);
      });

      it('a failing explanation-cache reset is logged and the emit still happens', async () => {
        setup();
        explanation.shouldDisplayExplanationSubject = undefined;
        explanation.isExplanationTextDisplayedSubject = undefined;
        explanation._byIndex = { values: () => { throw new Error('boom'); } };
        quizService.updateCorrectAnswersText = jest.fn();

        const result = await (service as any).fetchAndEmitQuestion(1);

        expect(console.error).toHaveBeenCalledWith(
          'QuizNavigationService.fetchAndEmitQuestion FET cache reset failed:',
          expect.any(Error)
        );
        expect(result.fresh).toBe(QUESTIONS[1]);
        expect(countOf('loader.emitQuestionTextSafely')).toBe(1);
      });
    });
  });

  describe('Results navigation', () => {
    it('recordElapsedAndGoToResults records the service\'s current question (not the argument), stops a running timer, and completes the quiz', () => {
      setup();
      currentIndex = 3;
      timerRunning = true;

      service.recordElapsedAndGoToResults(99);

      expect(callsOf('timer.recordElapsed')).toEqual([[3, 4.5]]);
      expect(callsOf('timer.stopTimer')[0][1]).toEqual({ force: true });
      expect(service.quizCompleted).toBe(true);
      // recording happens before the timer is stopped
      expect(log.indexOf('timer.recordElapsed')).toBeLessThan(
        log.indexOf('timer.stopTimer')
      );
    });

    it('recordElapsedAndGoToResults records 0 for missing elapsed time and does not stop a timer that is not running', () => {
      setup();
      elapsed = null;
      timerRunning = false;

      service.recordElapsedAndGoToResults(1);

      expect(callsOf('timer.recordElapsed')).toEqual([[0, 0]]);
      expect(countOf('timer.stopTimer')).toBe(0);
      expect(service.quizCompleted).toBe(true);
    });

    it('navigateToResults goes to the quiz\'s Results route and marks the quiz completed before the router resolves', async () => {
      let completedWhileNavigating: boolean | undefined;
      setup({
        navigate: async () => {
          completedWhileNavigating = service.quizCompleted;
          return true;
        }
      });

      service.navigateToResults();
      await Promise.resolve();

      expect(callsOf('router.navigateByUrl')[0][0]).toBe('/quiz/results/q');
      expect(completedWhileNavigating).toBe(true);
    });

    it('navigateToResults is a no-op once the quiz is completed, and works again after resetForNewQuiz', async () => {
      setup();

      service.navigateToResults();
      service.navigateToResults();
      expect(countOf('router.navigateByUrl')).toBe(1);

      service.isNavigating = true;
      service.resetForNewQuiz();
      expect(service.quizCompleted).toBe(false);
      expect(service.isNavigating).toBe(false);

      service.navigateToResults();
      expect(countOf('router.navigateByUrl')).toBe(2);
    });

    it('navigateToResults with no resolvable quiz id does nothing and does not complete the quiz', () => {
      setup({ quizId: '', route: { quizId: null, questionIndex: null } });

      service.navigateToResults();

      expect(countOf('router.navigateByUrl')).toBe(0);
      expect(service.quizCompleted).toBe(false);
    });

    it('navigateToResults warns on a cancelled navigation and logs a failed one, without throwing', async () => {
      setup({ navigate: async () => false });
      service.navigateToResults();
      await new Promise((r) => setTimeout(r));
      expect(console.warn).toHaveBeenCalledWith(
        'Quiz navigation was cancelled:',
        expect.objectContaining({ routePath: '/quiz/results/q' })
      );

      setup({
        navigate: async () => {
          throw new Error('boom');
        }
      });
      service.navigateToResults();
      await new Promise((r) => setTimeout(r));
      expect(console.error).toHaveBeenCalledWith(
        'Quiz navigation failed:',
        expect.objectContaining({ routePath: '/quiz/results/q' })
      );
    });
  });
});
