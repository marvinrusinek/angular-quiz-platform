import { readPayload } from '@features/topic-quiz/session/services/verdict/earned-verdict-storage';
import { TimerService } from './timer.service';

jest.mock(
  '@features/topic-quiz/session/services/verdict/earned-verdict-storage',
  () => ({ readPayload: jest.fn(() => []) })
);

/**
 * REGRESSION: after a page refresh in the middle of a quiz the Results page showed too little elapsed time. The time of every
 * question answered so far was recorded in memory only (sessionStorage got just the final total), and the refresh also wiped the
 * stored times when the new service started a "new run" for the quiz it had simply been reloaded into.
 *
 *   - every elapsed time is recorded through `recordElapsed`, and saved the moment it is known;
 *   - a recorded time is never overwritten or added to (no double counting);
 *   - a refresh of the SAME run keeps the stored times; a restart, another quiz or a finished run does not.
 */
const QUIZ = 'dependency-injection';
const readPayloadMock = readPayload as unknown as jest.Mock;

/** The real TimerService methods on a minimal instance (the class's field initialisers are not run). */
function service(over: Record<string, unknown> = {}): any {
  const t: any = Object.create(TimerService.prototype);
  t.elapsedTimes = [];
  t.completionTime = 0;
  t._runQuizId = null;
  t.quizService = { quizId: QUIZ };
  t.timerSubscription = null;
  t.stoppedForQuestion = new Set<number>();
  t._deadlineByQuestion = new Map<number, number>();
  t.expiredForQuestionIndexSig = { set: jest.fn() };
  t.expiredOnArrivalSig = { set: jest.fn() };
  t.elapsedTimeSig = Object.assign(() => 0, { set: jest.fn() });
  return Object.assign(t, over);
}
const stored = (): number[] =>
  JSON.parse(sessionStorage.getItem('elapsedTimes') ?? '[]');

beforeEach(() => {
  sessionStorage.clear();
  readPayloadMock.mockReturnValue([]);
});

describe('TimerService.recordElapsed', () => {
  it('records the time and saves it immediately (with the quiz it belongs to)', () => {
    const t = service({ _runQuizId: QUIZ });
    expect(t.recordElapsed(0, 4)).toBe(true);
    expect(t.recordElapsed(2, 7)).toBe(true);
    expect(t.elapsedTimes[0]).toBe(4);
    expect(t.elapsedTimes[2]).toBe(7);
    expect(stored()[0]).toBe(4);
    expect(stored()[2]).toBe(7);
    expect(sessionStorage.getItem('elapsedTimesQuizId')).toBe(QUIZ);
  });

  it('never overwrites or adds to a time already recorded for the question (no double counting)', () => {
    const t = service({ _runQuizId: QUIZ });
    t.recordElapsed(1, 5);
    expect(t.recordElapsed(1, 9)).toBe(false);
    expect(t.recordElapsed(1, 1)).toBe(false);
    expect(t.elapsedTimes[1]).toBe(5);
    expect(stored()[1]).toBe(5);
  });

  it('ignores a missing, zero, negative or non-numeric time and a bad question index', () => {
    const t = service({ _runQuizId: QUIZ });
    expect(t.recordElapsed(0, 0)).toBe(false);
    expect(t.recordElapsed(0, -3)).toBe(false);
    expect(t.recordElapsed(0, NaN)).toBe(false);
    expect(t.recordElapsed(0, '4' as any)).toBe(false);
    expect(t.recordElapsed(-1, 4)).toBe(false);
    expect(t.recordElapsed(NaN, 4)).toBe(false);
    expect(t.elapsedTimes).toEqual([]);
    expect(sessionStorage.getItem('elapsedTimes')).toBeNull();
  });

  it('records the answered question through the same path (recordElapsedForAnsweredQuestion)', () => {
    const t = service({
      _runQuizId: QUIZ,
      elapsedTimeSig: () => 6
    });
    t.recordElapsedForAnsweredQuestion(3);
    t.recordElapsedForAnsweredQuestion(3);
    expect(t.elapsedTimes[3]).toBe(6);
    expect(stored()[3]).toBe(6);
  });

  it('sums to exactly the recorded times, whatever order they arrive in', () => {
    const t = service({ _runQuizId: QUIZ });
    [
      [2, 4],
      [0, 3],
      [1, 5],
      [1, 99],
      [2, 99]
    ].forEach(([i, s]) => t.recordElapsed(i, s));
    expect(t.calculateTotalElapsedTime(t.elapsedTimes)).toBe(3 + 5 + 4);
  });
});

describe('a page refresh in the middle of a run', () => {
  const persistRun = (times: number[], quizId = QUIZ) => {
    sessionStorage.setItem('elapsedTimes', JSON.stringify(times));
    sessionStorage.setItem('elapsedTimesQuizId', quizId);
  };

  it('keeps the times recorded before the refresh (same quiz, run still being resumed)', () => {
    persistRun([3, 4, 5]);
    readPayloadMock.mockReturnValue([{ questionText: 'Q1' }]);
    const t = service({ elapsedTimes: [3, 4, 5] }); // what the new service read from sessionStorage
    t.beginRunIfQuizChanged();
    expect(t.elapsedTimes).toEqual([3, 4, 5]);
    expect(stored()).toEqual([3, 4, 5]);
    expect(t._runQuizId).toBe(QUIZ);
  });

  it('keeps accumulating on top of the restored times', () => {
    persistRun([3, 4]);
    readPayloadMock.mockReturnValue([{ questionText: 'Q1' }]);
    const t = service({ elapsedTimes: [3, 4] });
    t.beginRunIfQuizChanged();
    t.recordElapsed(2, 6);
    t.recordElapsed(0, 50); // an answered question's time is never replaced
    expect(t.calculateTotalElapsedTime(t.elapsedTimes)).toBe(3 + 4 + 6);
    expect(stored()).toEqual([3, 4, 6]);
  });

  it('does NOT keep them when the run is over (no earned-verdict snapshot: finished, left or restarted)', () => {
    persistRun([3, 4, 5]);
    readPayloadMock.mockReturnValue([]);
    const t = service({ elapsedTimes: [3, 4, 5] });
    t.beginRunIfQuizChanged();
    expect(t.elapsedTimes).toEqual([]);
    expect(stored()).toEqual([]);
  });

  it("does NOT hand one quiz's times to another quiz", () => {
    persistRun([3, 4, 5], 'rxjs');
    readPayloadMock.mockReturnValue([{ questionText: 'Q1' }]);
    const t = service({ elapsedTimes: [3, 4, 5] });
    t.beginRunIfQuizChanged();
    expect(t.elapsedTimes).toEqual([]);
  });

  it('does NOT keep them when this service has already run a quiz (a switch inside the page)', () => {
    persistRun([3, 4, 5]);
    readPayloadMock.mockReturnValue([{ questionText: 'Q1' }]);
    const t = service({ elapsedTimes: [3, 4, 5], _runQuizId: 'rxjs' });
    t.beginRunIfQuizChanged();
    expect(t.elapsedTimes).toEqual([]);
  });

  it('with nothing recorded there is nothing to keep, and the run still starts', () => {
    readPayloadMock.mockReturnValue([{ questionText: 'Q1' }]);
    const t = service();
    t.beginRunIfQuizChanged();
    expect(t.elapsedTimes).toEqual([]);
    expect(t._runQuizId).toBe(QUIZ);
  });
});

describe('a restart', () => {
  it('clears every recorded time, in memory and in storage', () => {
    sessionStorage.setItem('elapsedTimes', JSON.stringify([3, 4, 5]));
    sessionStorage.setItem('elapsedTimesQuizId', QUIZ);
    const t = service({ elapsedTimes: [3, 4, 5], _runQuizId: QUIZ });
    t.beginNewRun();
    expect(t.elapsedTimes).toEqual([]);
    expect(stored()).toEqual([]);
  });

  it('starts the restarted run from nothing: its own times are the only ones saved', () => {
    const t = service({ elapsedTimes: [3, 4, 5], _runQuizId: QUIZ });
    t.beginNewRun();
    t.recordElapsed(0, 2);
    expect(t.calculateTotalElapsedTime(t.elapsedTimes)).toBe(2);
    expect(stored()).toEqual([2]);
  });

  it('clearTimerState removes the saved times and the quiz they belonged to', () => {
    sessionStorage.setItem('elapsedTimes', JSON.stringify([3]));
    sessionStorage.setItem('elapsedTimesQuizId', QUIZ);
    sessionStorage.setItem('completionTime', '3');
    const t = service({ elapsedTimes: [3] });
    t.clearTimerState();
    expect(sessionStorage.getItem('elapsedTimes')).toBeNull();
    expect(sessionStorage.getItem('elapsedTimesQuizId')).toBeNull();
    expect(sessionStorage.getItem('completionTime')).toBeNull();
  });
});
