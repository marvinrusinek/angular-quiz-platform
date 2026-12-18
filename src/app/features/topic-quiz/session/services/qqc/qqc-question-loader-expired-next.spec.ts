import { QqcQuestionLoaderService } from './qqc-question-loader.service';

/**
 * TODO #81: after a refresh an UNANSWERED question that had already expired came back with Next DISABLED (the pre-load reset only kept Next for a completed question).
 * An expired question never blocks progression (see blocksIntermediateProgression), so its durable verdict keeps Next enabled.
 */
describe('QqcQuestionLoaderService.performPreLoadReset Next for an expired question (TODO #81)', () => {
  const QUIZ = 'forms';
  const TEXT = 'What is the first step?';
  function build(persistedPhase: string | null, livePhase = 'idle') {
    sessionStorage.clear();
    if (persistedPhase) sessionStorage.setItem('earnedVerdicts:v1:' + QUIZ, JSON.stringify({ v: 1, quizId: QUIZ, entries: [{ questionText: TEXT, phase: persistedPhase, selectedVerdicts: [], isResolvedCorrect: null }] }));
    const next = { setNextButtonState: jest.fn(), reset: jest.fn() };
    const svc = Object.create(QqcQuestionLoaderService.prototype) as any;
    Object.assign(svc, {
      resetExplanationForLoad: jest.fn(),
      quizStateService: { setLoading: jest.fn(), setAnswerSelected: jest.fn() },
      selectedOptionService: { clearSelectionsForQuestion: jest.fn(), setAnswered: jest.fn() },
      nextButtonStateService: next,
      questionVerdictService: { verdictFor: () => ({ phase: livePhase, selectedVerdicts: new Map() }) },
      quizService: { quizId: QUIZ, getQuestionsInDisplayOrder: () => [{ questionText: TEXT }] }
    });
    svc.performPreLoadReset({ shouldPreserveVisualState: false, shouldKeepExplanationVisible: false, currentQuestionIndex: 0 });
    return next;
  }

  it('a durable EXPIRED verdict (persisted: the store is still empty right after a refresh) keeps Next enabled', () => {
    const n = build('expired');
    expect(n.setNextButtonState).toHaveBeenCalledWith(true);
    expect(n.reset).not.toHaveBeenCalled();
  });
  it('the live store saying expired counts too', () => {
    const n = build(null, 'expired');
    expect(n.setNextButtonState).toHaveBeenCalledWith(true);
  });
  it.each([['no verdict', null], ['a partial attempt', 'incomplete'], ['a wrong-only resolved verdict', 'resolved']])('%s: Next is reset as before', (_n, phase) => {
    const n = build(phase as string | null);
    expect(n.reset).toHaveBeenCalled();
    expect(n.setNextButtonState).not.toHaveBeenCalledWith(true);
  });
});
