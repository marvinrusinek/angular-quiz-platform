import { Subject, Subscription } from 'rxjs';

import { TimerService } from './timer.service';

/**
 * T4a: TimerService listens to `selectedOptionService.stopTimer$` twice, from the constructor (`setupTimer`, then `listenForCorrectSelections`). Both handlers stay, in
 * this order, because they are order-coupled: the first calls stopTimer(force), which records the elapsed time but is blocked by the anti-thrash guard inside the
 * first question seconds; the second (`handleStopTimerSignal`) then stops with authority, bypassing that guard. Before the fix both assigned the same field, so the first
 * Subscription was orphaned and ngOnDestroy released only the second.
 *
 * The real methods on a minimal instance (the class's field initialisers and constructor are not run), as in elapsed-time-recording.spec.ts.
 */
function service(running: boolean) {
  const stopTimer$ = new Subject<void>();
  const calls: string[] = [];
  const t: any = Object.create(TimerService.prototype);
  t.selectedOptionService = { stopTimer$ };
  t.isTimerRunning = running;
  t.timerSubscription = null;
  // the field that owns the subscriptions (initialised by the class itself in the app)
  t.stopTimerSignalSubscriptions = new Subscription();
  t.stopTimer = jest.fn((_cb: unknown, opts: unknown) => {
    calls.push(`stopTimer(${JSON.stringify(opts)})`);
  });
  t.handleStopTimerSignal = jest.fn(() => {
    calls.push('handleStopTimerSignal');
  });
  // the constructor's two calls, in order
  t.setupTimer();
  t.listenForCorrectSelections();
  return { t, stopTimer$, calls };
}

describe('TimerService stopTimer$ handlers (T4a)', () => {
  it('a running timer: both handlers run, the stopTimer(force) one first and then handleStopTimerSignal', () => {
    const { stopTimer$, calls } = service(true);
    stopTimer$.next();
    expect(calls).toEqual(['stopTimer({"force":true})', 'handleStopTimerSignal']);
  });

  it('a timer that is not running: neither handler acts', () => {
    const { stopTimer$, calls } = service(false);
    stopTimer$.next();
    expect(calls).toEqual([]);
  });

  it('ngOnDestroy releases BOTH subscriptions (the first was orphaned before)', () => {
    const { t, stopTimer$, calls } = service(true);
    t.ngOnDestroy();
    stopTimer$.next();
    expect(calls).toEqual([]);
    expect(stopTimer$.observed).toBe(false);
  });
});
