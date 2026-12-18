import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';

import { QuestionVerdictService } from './question-verdict.service';
import type { QuestionCheckResult } from './question-verdict.types';
import { TOPIC_QUIZ_VERDICT_ADAPTER } from './verdict-adapter';

/**
 * TODO #81: after a refresh the page re-sends the restored pick to /check. For a question that had already EXPIRED the server (stateless receipts, a brand-new
 * receipt) answered "resolved, wrong", which overwrote the expired verdict, so a second refresh restarted the timer. An expired question cannot be answered any more:
 * a re-submission is answered from the expired verdict, with no request and no change to it.
 */
const QUIZ = 'forms';
const Q = 'What is the first step?';
let calls: number;
function boot(): QuestionVerdictService {
  calls = 0;
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [{ provide: TOPIC_QUIZ_VERDICT_ADAPTER, useValue: { check: () => { calls++; return new Subject<QuestionCheckResult>().asObservable(); }, revealExpired: () => new Subject<never>().asObservable() } }]
  });
  return TestBed.inject(QuestionVerdictService);
}
const persistExpired = () =>
  sessionStorage.setItem('earnedVerdicts:v1:' + QUIZ, JSON.stringify({ v: 1, quizId: QUIZ, entries: [{ questionText: Q, phase: 'expired', selectedVerdicts: [['wrong pick', false]], isResolvedCorrect: null, correctOptionTexts: ['right'], explanation: 'because' }] }));

beforeEach(() => sessionStorage.clear());

it('a re-submission (the same pick, or none: the refresh artifact) of an EXPIRED question is answered from it: no request, the verdict is untouched', () => {
  persistExpired();
  const svc = boot();
  svc.rehydrateEarnedVerdicts(QUIZ, [Q]);
  for (const picks of [['wrong pick'], []]) {
    let result: any;
    svc.checkAnswer(QUIZ, Q, picks).subscribe((r) => (result = r));
    expect(result).toMatchObject({ status: 'expired', correctOptionTexts: ['right'], explanation: 'because' });
  }
  expect(calls).toBe(0);
  const state = svc.verdictFor(QUIZ, Q);
  expect(state.phase).toBe('expired');
  expect([...state.selectedVerdicts]).toEqual([['wrong pick', false]]);
});

it('a question that has NOT expired is still checked by the server exactly as before', () => {
  const svc = boot();
  svc.checkAnswer(QUIZ, Q, ['x']).subscribe({ error: () => undefined });
  expect(calls).toBe(1);
  expect(svc.verdictFor(QUIZ, Q).phase).toBe('checking');
});

describe('revealExpiredQuestion for an already-EXPIRED question (TODO #81: the "We couldn\'t verify your answer" notice)', () => {
  it('is answered from the expired verdict: no request, nothing changes (an expiry that was already settled is not verified again)', () => {
    sessionStorage.clear();
    persistExpired();
    const svc = boot();
    svc.rehydrateEarnedVerdicts(QUIZ, [Q]);
    let revealCalls = 0;
    (TestBed.inject(TOPIC_QUIZ_VERDICT_ADAPTER) as any).revealExpired = () => { revealCalls++; return new Subject<never>().asObservable(); };
    let result: any;
    svc.revealExpiredQuestion(QUIZ, Q).subscribe((r) => (result = r));
    expect(result).toMatchObject({ status: 'expired', correctOptionTexts: ['right'], explanation: 'because' });
    expect(revealCalls).toBe(0);
    expect(svc.verdictFor(QUIZ, Q).phase).toBe('expired');
  });

  it('a question that has NOT been revealed still asks the server (a genuine failure is still an error)', () => {
    sessionStorage.clear();
    const svc = boot();
    let revealCalls = 0;
    (TestBed.inject(TOPIC_QUIZ_VERDICT_ADAPTER) as any).revealExpired = () => { revealCalls++; return new Subject<never>().asObservable(); };
    svc.revealExpiredQuestion(QUIZ, Q).subscribe({ error: () => undefined });
    expect(revealCalls).toBe(1);
  });
});

describe('an expiry that is only in the PERSISTED snapshot (the store not rehydrated yet, right after a refresh) is not re-verified either', () => {
  it('revealExpiredQuestion answers from the persisted expired verdict with no request (multi-answer: the /check with a fresh receipt answered "incomplete" and raised the notice)', () => {
    sessionStorage.clear();
    persistExpired();
    const svc = boot(); // NOT rehydrated: the store is still idle
    let revealCalls = 0;
    (TestBed.inject(TOPIC_QUIZ_VERDICT_ADAPTER) as any).revealExpired = () => { revealCalls++; return new Subject<never>().asObservable(); };
    let result: any;
    svc.revealExpiredQuestion(QUIZ, Q).subscribe((r) => (result = r));
    expect(result).toMatchObject({ status: 'expired', correctOptionTexts: ['right'], explanation: 'because' });
    expect(revealCalls).toBe(0);
  });

  it('checkAnswer with the refresh artifact (an empty selection) is answered from the persisted expired verdict too, and does not send a request', () => {
    sessionStorage.clear();
    persistExpired();
    const svc = boot();
    let result: any;
    svc.checkAnswer(QUIZ, Q, []).subscribe((r) => (result = r));
    expect(result).toMatchObject({ status: 'expired' });
    expect(calls).toBe(0);
  });
});
