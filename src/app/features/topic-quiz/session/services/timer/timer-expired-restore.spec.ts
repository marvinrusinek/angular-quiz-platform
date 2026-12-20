import { TimerService } from './timer.service';

/**
 * TODO #81: after a page refresh the question restarted a fresh 30 s countdown even though the player's durable verdict said it had already EXPIRED (the server's
 * receipts are stateless, so a refresh was handing out a brand-new deadline): the timer restarted, the explanation, the red pick and the locks were lost. A
 * question whose durable verdict is expired now comes back expired on arrival, with no new run, exactly like returning to a question after its deadline.
 */
describe('TimerService.restartForQuestion with an expired durable verdict (TODO #81)', () => {
  const QUIZ = 'forms';
  const TEXT = 'What is the first step?';

  function build(opts: { live?: string; persisted?: string | null; sameQuestionAlreadyExpired?: boolean } = {}) {
    sessionStorage.clear();
    if (opts.persisted) {
      sessionStorage.setItem('earnedVerdicts:v1:' + QUIZ, JSON.stringify({ v: 1, quizId: QUIZ, entries: [{ questionText: TEXT, phase: opts.persisted, selectedVerdicts: [['x', false]], isResolvedCorrect: opts.persisted === 'resolved' ? true : null }] }));
    }
    const svc = Object.create(TimerService.prototype) as any;
    svc.quizService = { quizId: QUIZ, currentQuestionIndex: 0, getQuestionsInDisplayOrder: () => [{ questionText: TEXT }], questions: [{ questionText: TEXT }] };
    svc.expiredThisPage = new Set();
    svc.verdicts = { verdictFor: () => ({ phase: opts.live ?? 'idle', selectedVerdicts: new Map() }) };
    const sets: Record<string, number[]> = { expiredOnArrival: [], expiredFor: [] };
    svc.expiredOnArrivalSig = { set: (v: number) => sets["expiredOnArrival"].push(v) };
    return { svc, sets };
  }

  it('isExpiredInDurableVerdict: the live verdict OR the persisted snapshot says expired', () => {
    expect(build({ live: 'expired' }).svc.isExpiredInDurableVerdict(0)).toBe(true);
    expect(build({ persisted: 'expired' }).svc.isExpiredInDurableVerdict(0)).toBe(true);
  });

  it.each([
    ['nothing stored, idle', {}],
    ['a resolved verdict (answered)', { persisted: 'resolved' }],
    ['a live resolved verdict', { live: 'resolved' }],
    ['a partial attempt', { persisted: 'incomplete' }]
  ])('not expired for %s', (_n, o) => {
    expect(build(o as any).svc.isExpiredInDurableVerdict(0)).toBe(false);
  });

  it('no quiz id or no question text: false (nothing guessed)', () => {
    const { svc } = build({ persisted: 'expired' });
    svc.quizService.quizId = '';
    expect(svc.isExpiredInDurableVerdict(0)).toBe(false);
    svc.quizService.quizId = QUIZ;
    svc.quizService.getQuestionsInDisplayOrder = () => [];
    svc.quizService.questions = [];
    expect(svc.isExpiredInDurableVerdict(0)).toBe(false);
  });
});

describe('TimerService.restartForQuestion scoping (TODO #81)', () => {
  const QUIZ = 'forms';
  const TEXT = 'What is the first step?';
  function build(hasDeadline: boolean) {
    sessionStorage.clear();
    sessionStorage.setItem('earnedVerdicts:v1:' + QUIZ, JSON.stringify({ v: 1, quizId: QUIZ, entries: [{ questionText: TEXT, phase: 'expired', selectedVerdicts: [], isResolvedCorrect: null }] }));
    const svc = Object.create(TimerService.prototype) as any;
    svc.quizService = { quizId: QUIZ, currentQuestionIndex: 0, getQuestionsInDisplayOrder: () => [{ questionText: TEXT }], questions: [{ questionText: TEXT }] };
    svc.verdicts = { verdictFor: () => ({ phase: 'idle', selectedVerdicts: new Map() }) };
    svc.expiredThisPage = new Set(hasDeadline ? [0] : []);
    svc._deadlineByQuestion = new Map([[0, Date.now() - 1000]]);
    svc._runningForQuestion = -1;
    svc.isTimerRunning = false;
    svc.hasExpiredForRun = false;
    svc.stoppedForQuestion = new Set();
    svc.beginRunIfQuizChanged = jest.fn();
    svc.hasRecordedCorrectCompletion = () => false;
    svc.expiredForQuestionIndexSig = Object.assign(() => -1, { set: jest.fn() });
    svc.expiredOnArrivalSig = Object.assign(() => -1, { set: jest.fn() });
    svc.restoreExpiredAfterRefresh = jest.fn();
    svc.stopTimer = jest.fn();
    svc.resetTimer = jest.fn();
    svc.resetTimerFlagsFor = jest.fn();
    svc.startTimerUntil = jest.fn();
    svc.expireImmediately = jest.fn();
    return svc;
  }

  it('after a REFRESH (nothing expired for it in this page load) an expired durable verdict restores the expired state', () => {
    const svc = build(false);
    svc.restartForQuestion(0);
    expect(svc.restoreExpiredAfterRefresh).toHaveBeenCalledWith(0);
    expect(svc.startTimerUntil).not.toHaveBeenCalled();
  });

  it('a revisit WITHIN the session (it expired in this page load) is NOT a refresh restore: it expires on arrival, never a countdown (TODO #87 follow-up: no longer left to the stored deadline, which a refresh re-issues as a future one)', () => {
    const svc = build(true);
    svc.restartForQuestion(0);
    expect(svc.restoreExpiredAfterRefresh).not.toHaveBeenCalled();
    expect(svc.expireImmediately).toHaveBeenCalledWith(0);
    expect(svc.startTimerUntil).not.toHaveBeenCalled();
  });
});
