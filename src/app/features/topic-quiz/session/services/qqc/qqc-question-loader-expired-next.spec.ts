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

describe('QqcQuestionLoaderService.applyInitialNextState (TODO #81: Next is not disabled again once the options render, for an expired question)', () => {
  const QUIZ = 'dependency-injection';
  const TEXT = 'Which of the following are true?';
  function build(persisted: boolean, livePhase = 'idle') {
    sessionStorage.clear();
    if (persisted) sessionStorage.setItem('earnedVerdicts:v1:' + QUIZ, JSON.stringify({ v: 1, quizId: QUIZ, entries: [{ questionText: TEXT, phase: 'expired', selectedVerdicts: [], isResolvedCorrect: null }] }));
    const svc = Object.create(QqcQuestionLoaderService.prototype) as any;
    Object.assign(svc, {
      quizStateService: { setAnswerSelected: jest.fn() },
      selectedOptionService: { setAnswered: jest.fn() },
      nextButtonStateService: { setNextButtonState: jest.fn() },
      questionVerdictService: { verdictFor: () => ({ phase: livePhase }) },
      quizService: { quizId: QUIZ, getQuestionsInDisplayOrder: () => [{ questionText: 'a' }, { questionText: 'b' }, { questionText: TEXT }] }
    });
    svc.applyInitialNextState(2);
    return svc;
  }

  it('a normal question still starts with Next disabled until the first selection (unchanged)', () => {
    const s = build(false);
    expect(s.nextButtonStateService.setNextButtonState).toHaveBeenCalledWith(false);
    expect(s.quizStateService.setAnswerSelected).toHaveBeenCalledWith(false);
    expect(s.selectedOptionService.setAnswered).not.toHaveBeenCalled();
  });
  it('an expired question (persisted: the store is empty right after a refresh, unanswered multiple answer) ENABLES Next without touching the answered state', () => {
    const s = build(true);
    expect(s.nextButtonStateService.setNextButtonState).not.toHaveBeenCalledWith(false);
    expect(s.nextButtonStateService.setNextButtonState).toHaveBeenCalledWith(true);
    expect(s.selectedOptionService.setAnswered).not.toHaveBeenCalled(); // the answered state is left alone (it would wake the Next stream)
  });
  it('the live store saying expired counts too', () => {
    const s = build(false, 'expired');
    expect(s.nextButtonStateService.setNextButtonState).not.toHaveBeenCalledWith(false);
  });
});
