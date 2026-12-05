import { TestBed } from '@angular/core/testing';

import { BackendInterviewTimerService } from './backend-interview-timer.service';

describe('BackendInterviewTimerService — anchoring to the server response', () => {
  let timer: BackendInterviewTimerService;
  let now = 0;
  let expired: number;

  beforeEach(() => {
    jest.useFakeTimers();
    now = 0;
    TestBed.resetTestingModule();
    timer = TestBed.inject(BackendInterviewTimerService);
    timer.setClock(() => now);
    expired = 0;
    timer.expired$.subscribe(() => expired++);
  });
  afterEach(() => {
    timer.stop();
    jest.useRealTimers();
  });

  it('exposes the monotonic clock it measures on', () => {
    now = 1234;
    expect(timer.nowMs()).toBe(1234);
  });

  it('with no stamp, anchors to now (unchanged behaviour)', () => {
    now = 5_000;
    timer.syncFromServer(900, 900);
    expect(timer.remainingSeconds()).toBe(900);
  });

  it('with a stamp, time since the response counts: 900 s at t=0, initialised at t=30 s => 870', () => {
    now = 30_000;
    timer.syncFromServer(900, 900, 0);
    expect(timer.remainingSeconds()).toBe(870);
    expect(expired).toBe(0);
  });

  it('a stamp of exactly 0 is a real stamp, not "missing"', () => {
    now = 10_000;
    timer.syncFromServer(100, 900, 0);
    expect(timer.remainingSeconds()).toBe(90);
  });

  it('clamps at zero and expires immediately, ONCE, when the time ran out before initialisation', () => {
    now = 60_000;
    timer.syncFromServer(10, 900, 0);
    expect(timer.remainingSeconds()).toBe(0);
    expect(expired).toBe(1);
    jest.advanceTimersByTime(5_000);
    expect(expired).toBe(1); // no interval left running, no second emission
  });

  it('a stamp can only lower the display, never raise it above the server remaining time', () => {
    now = 0;
    timer.syncFromServer(900, 900, 0);
    expect(timer.remainingSeconds()).toBeLessThanOrEqual(900);
  });

  it('re-syncing (resume) replaces the anchor and restarts ONE interval, never two', () => {
    now = 0;
    timer.syncFromServer(100, 900, 0);
    now = 20_000;
    timer.syncFromServer(70, 900, 15_000); // a newer response, stamped at t=15 s
    expect(timer.remainingSeconds()).toBe(65);
    now = 100_000;
    jest.advanceTimersByTime(1_000);
    expect(expired).toBe(1); // one interval, one expiry
  });
});
