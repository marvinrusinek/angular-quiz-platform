import { QuizDotStatusService } from './quiz-dot-status.service';

/**
 * TODO #80 (red dot): a single-answer question answered WRONG (timer still running, the question still open) never wrote dot_confirmed_* (a pending verdict persists
 * nothing by design) and, until the player leaves it, no persisted dot status either. After a typed URL or a refresh the dot fell back to "pending": the red was
 * lost. The AUTHORIZED verdict (earned-verdict snapshot, written when the server answers) already says how the question was judged, so the dot falls back to it
 * before giving up. Only a RESOLVED verdict counts; a pending/partial/expired/unknown question is still "pending" (nothing is guessed).
 */
describe('QuizDotStatusService dot from the earned verdict (TODO #80)', () => {
  const QUIZ = 'forms';
  const TEXT = 'What is the first step?';
  const entry = (phase: string, correct: boolean | null, text = TEXT) => ({ questionText: text, phase, selectedVerdicts: [['x', correct === true]], isResolvedCorrect: correct });
  const store = (entries: unknown[]) => sessionStorage.setItem('earnedVerdicts:v1:' + QUIZ, JSON.stringify({ v: 1, quizId: QUIZ, entries }));

  function build() {
    const svc = Object.create(QuizDotStatusService.prototype) as any;
    svc.quizService = { getQuestionsInDisplayOrder: () => [{ questionText: TEXT }, { questionText: 'Q2' }], questions: [{ questionText: TEXT }, { questionText: 'Q2' }] };
    svc.selectedOptionService = { clickConfirmedDotStatus: new Map() };
    svc.persistence = { setPersistedDotStatus: jest.fn(), getPersistedDotStatus: () => null };
    return svc;
  }
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  it.each([
    ['a resolved WRONG verdict -> wrong (the red dot)', entry('resolved', false), 'wrong'],
    ['a resolved CORRECT verdict -> correct', entry('resolved', true), 'correct'],
    ['an expired verdict WITH a wrong pick -> wrong (TODO #81)', entry('expired', false), 'wrong'],
    ['an expired verdict with NO pick -> nothing', { ...entry('expired', null), selectedVerdicts: [] }, null],
    ['a partial (incomplete) verdict -> nothing', { ...entry('incomplete', null), remainingCorrectCount: 1 }, null]
  ])('%s', (_n, e, expected) => {
    store([e]);
    expect(build().dotFromEarnedVerdict(QUIZ, 0)).toBe(expected);
  });

  it('no snapshot, another question, another quiz, no question text: null', () => {
    const svc = build();
    expect(svc.dotFromEarnedVerdict(QUIZ, 0)).toBeNull();
    store([entry('resolved', false, 'Some other question')]);
    expect(svc.dotFromEarnedVerdict(QUIZ, 0)).toBeNull();
    store([entry('resolved', false)]);
    expect(svc.dotFromEarnedVerdict('router', 0)).toBeNull();
    expect(svc.dotFromEarnedVerdict(QUIZ, 7)).toBeNull();
    expect(svc.dotFromEarnedVerdict('', 0)).toBeNull();
  });

  it('resolveUnscoredNoEval falls back to the earned verdict, but keeps its own sources first', () => {
    store([entry('resolved', false)]);
    const svc = build();
    const cache = new Map();
    const ctx: any = { index: 0, quizId: QUIZ, dotStatusCache: cache, pendingDotStatusOverrides: new Map(), pendingOverrideStatus: undefined, previousCached: undefined, localStatus: null };
    expect(svc.resolveUnscoredNoEval(ctx)).toBe('wrong');
    // a confirmed click status still wins over the verdict
    svc.selectedOptionService.clickConfirmedDotStatus.set(0, 'correct');
    expect(svc.resolveUnscoredNoEval({ ...ctx, dotStatusCache: new Map() })).toBe('correct');
  });

  let interacted = false;
  it.each([[false], [true]])('getDotClass (current question, interacted=%s, interaction state lost or kept) uses the earned verdict, and still says plain "current" without one', (flag) => {
    interacted = flag;
    const svc = build();
    svc.quizStateService = { hasUserInteracted: () => interacted };
    svc.persistence.getPersistedDotStatus = () => null;
    const params: any = { index: 0, quizId: QUIZ, currentQuestionIndex: 0, dotStatusCache: new Map(), pendingDotStatusOverrides: new Map(), activeDotClickStatus: new Map(), timerExpiredUnanswered: new Set() };
    svc.selectedOptionService.lastClickedCorrectByQuestion = new Map();
    expect(svc.getDotClass(params)).toBe('current');
    store([entry('expired', false)]);
    expect(svc.getDotClass(params)).toBe('wrong current');
    store([entry('resolved', true)]);
    expect(svc.getDotClass(params)).toBe('correct current');
  });

  it('isExpiredUnanswered (TODO #81): the timed-out dot marker comes back after a refresh for an expired question with NO pick only', () => {
    const svc = build();
    store([{ ...entry('expired', null), selectedVerdicts: [] }]);
    expect(svc.isExpiredUnanswered(QUIZ, 0)).toBe(true);
    store([entry('expired', false)]); // it has a wrong pick: not "unanswered"
    expect(svc.isExpiredUnanswered(QUIZ, 0)).toBe(false);
    store([entry('resolved', true)]);
    expect(svc.isExpiredUnanswered(QUIZ, 0)).toBe(false);
    sessionStorage.clear();
    expect(svc.isExpiredUnanswered(QUIZ, 0)).toBe(false);
    expect(svc.isExpiredUnanswered('', 0)).toBe(false);
  });

  it('with no evidence anywhere the dot is still pending', () => {
    const svc = build();
    const ctx: any = { index: 0, quizId: QUIZ, dotStatusCache: new Map(), pendingDotStatusOverrides: new Map(), previousCached: undefined, localStatus: null };
    expect(svc.resolveUnscoredNoEval(ctx)).toBe('pending');
  });
});
