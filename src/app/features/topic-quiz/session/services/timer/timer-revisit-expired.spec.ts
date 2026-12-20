import { TimerService } from './timer.service';

/**
 * BUG (found in the #87 manual test, pre-existing): TypeScript quiz. Let a question expire, REFRESH the page, go Next, then Previous: the expired question's countdown
 * restarted (about 0:24 left, options unlocked).
 *
 * After a refresh the receipts are stateless, so the new page load stores a FRESH, future deadline for the question while its durable verdict is still `expired`.
 * restoreExpiredAfterRefresh marks it expired and adds it to `expiredThisPage`; going Next clears `expiredForQuestionIndexSig`; on Previous the "restore after a refresh" branch
 * is skipped (the question IS in expiredThisPage) and restartForQuestion fell through to `startTimerUntil(<the fresh deadline>)`. Without a refresh the stored deadline is the old,
 * already-past one, so the same fall-through ended in expireImmediately: that is why only the refresh case broke.
 *
 * A question whose durable verdict is expired is over: returning to it never starts a countdown, whatever deadline a re-issued receipt left for it.
 */
function make(over: Record<string, unknown> = {}) {
  const t: any = Object.create(TimerService.prototype);
  t.beginRunIfQuizChanged = jest.fn();
  t._runningForQuestion = -1;
  t.isTimerRunning = false;
  t.hasExpiredForRun = false;
  t.stoppedForQuestion = new Set<number>();
  t.hasRecordedCorrectCompletion = () => false;
  t.expiredForQuestionIndexSig = Object.assign(() => -1, { set: jest.fn() });
  t.expiredOnArrivalSig = Object.assign(() => -1, { set: jest.fn() });
  t.expiredThisPage = new Set<number>();
  t.isExpiredInDurableVerdict = () => false;
  t.restoreExpiredAfterRefresh = jest.fn();
  t.expireImmediately = jest.fn();
  t.startTimerUntil = jest.fn();
  t.stopTimer = jest.fn();
  t.resetTimer = jest.fn();
  t.resetTimerFlagsFor = jest.fn();
  t._deadlineByQuestion = new Map<number, number>();
  return Object.assign(t, over);
}

describe('TimerService.restartForQuestion: an expired question is never restarted', () => {
  it('REVISIT after a refresh-restored expiry (in expiredThisPage, durable verdict expired, a fresh FUTURE deadline stored): expires on arrival, no countdown', () => {
    const t = make({
      expiredThisPage: new Set([0]),
      isExpiredInDurableVerdict: (i: number) => i === 0
    });
    t._deadlineByQuestion.set(0, Date.now() + 25_000); // re-issued by the refresh's /questions/start
    t.restartForQuestion(0);
    expect(t.expireImmediately).toHaveBeenCalledWith(0);
    expect(t.startTimerUntil).not.toHaveBeenCalled();
    expect(t.restoreExpiredAfterRefresh).not.toHaveBeenCalled();
  });

  it('the FIRST arrival after a refresh (not yet in expiredThisPage) still takes the restore path', () => {
    const t = make({ isExpiredInDurableVerdict: (i: number) => i === 0 });
    t.restartForQuestion(0);
    expect(t.restoreExpiredAfterRefresh).toHaveBeenCalledWith(0);
    expect(t.expireImmediately).not.toHaveBeenCalled();
    expect(t.startTimerUntil).not.toHaveBeenCalled();
  });

  it('a question that has NOT expired still starts its countdown from its deadline', () => {
    const t = make();
    const deadline = Date.now() + 20_000;
    t._deadlineByQuestion.set(3, deadline);
    t.restartForQuestion(3);
    expect(t.startTimerUntil).toHaveBeenCalledWith(deadline);
    expect(t.expireImmediately).not.toHaveBeenCalled();
  });

  it('a live-expired question revisited in the same page (expiredFor === index) keeps its existing promote-to-arrival branch', () => {
    const set = jest.fn();
    const t = make({
      expiredForQuestionIndexSig: Object.assign(() => 2, { set: jest.fn() }),
      expiredOnArrivalSig: Object.assign(() => -1, { set })
    });
    t.restartForQuestion(2);
    expect(set).toHaveBeenCalledWith(2);
    expect(t.expireImmediately).not.toHaveBeenCalled();
    expect(t.startTimerUntil).not.toHaveBeenCalled();
  });
});
