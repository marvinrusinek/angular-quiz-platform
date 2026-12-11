import { TestBed } from '@angular/core/testing';
import { Observable, Subject, throwError } from 'rxjs';

import { QuestionVerdictService } from './question-verdict.service';
import type { QuestionCheckResult } from './question-verdict.types';
import { TOPIC_QUIZ_VERDICT_ADAPTER } from './verdict-adapter';

/**
 * REGRESSION: after a browser refresh a finished question lost its restored answer whenever the page's own re-check (`POST /check`)
 * failed (HTTP 429 from the throttle, a network failure or a server error): the confirmed verdict was overwritten with the `error`
 * phase. The refresh re-sends the SAME answer the server already judged as correct, so:
 *   - an identical re-submission of a confirmed-correct answer is answered from the confirmed verdict, without a request;
 *   - a failed re-check that adds nothing (the same picks, or fewer) puts the confirmed verdict back instead of `error`;
 *   - a new, changed or unconfirmed answer is still validated by the server and still fails as an error.
 */
const QUIZ = 'fixture-gadgets';
const Q1 = 'Which gadget modes use the least power?';

const RESOLVED_CORRECT = {
  status: 'resolved',
  correct: true,
  correctOptionTexts: ['sleep', 'idle'],
  explanation: 'Both modes power down the radio.'
} as QuestionCheckResult;
const RESOLVED_INCORRECT = {
  status: 'resolved',
  correct: false,
  correctOptionTexts: ['sleep'],
  explanation: 'e'
} as QuestionCheckResult;

let verdicts: QuestionVerdictService;
let calls: string[][];
let next: (() => Observable<QuestionCheckResult>) | null;
let responses: Subject<QuestionCheckResult>[];

beforeEach(() => {
  sessionStorage.clear();
  calls = [];
  responses = [];
  next = null;
  TestBed.configureTestingModule({
    providers: [
      {
        provide: TOPIC_QUIZ_VERDICT_ADAPTER,
        useValue: {
          check: (_quiz: string, _q: string, texts: readonly string[]) => {
            calls.push([...texts]);
            if (next) return next();
            const s = new Subject<QuestionCheckResult>();
            responses.push(s);
            return s.asObservable();
          },
          revealExpired: () => new Subject<never>().asObservable()
        }
      }
    ]
  });
  verdicts = TestBed.inject(QuestionVerdictService);
});

/** Confirm an answer the normal way: submit, then let the server answer. */
function confirm(texts: string[], result: QuestionCheckResult): void {
  verdicts.checkAnswer(QUIZ, Q1, texts).subscribe({ error: () => undefined });
  responses[responses.length - 1]!.next(result);
}

describe('a confirmed-correct answer re-submitted unchanged (the refresh case)', () => {
  it('is answered from the confirmed verdict: no request, and the same result the server gave', () => {
    confirm(['sleep', 'idle'], RESOLVED_CORRECT);
    expect(calls).toHaveLength(1);

    let result: QuestionCheckResult | undefined;
    verdicts
      .checkAnswer(QUIZ, Q1, ['idle', 'sleep'])
      .subscribe((r) => (result = r));

    expect(calls).toHaveLength(1); // no second request
    expect(result).toEqual(RESOLVED_CORRECT);
    const state = verdicts.verdictFor(QUIZ, Q1);
    expect(state.phase).toBe('resolved'); // never flipped to `checking`
    expect(state.isResolvedCorrect).toBe(true);
  });

  it('keeps the stored verdict independent of the result it hands out', () => {
    confirm(['sleep', 'idle'], RESOLVED_CORRECT);
    let result: any;
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep', 'idle'])
      .subscribe((r) => (result = r));
    result.correctOptionTexts.push('TAMPERED');
    expect(verdicts.verdictFor(QUIZ, Q1).correctOptionTexts).toEqual([
      'sleep',
      'idle'
    ]);
  });

  it('is NOT skipped for a confirmed-INCORRECT answer (only a confirmed-correct one is trusted)', () => {
    confirm(['sleep'], RESOLVED_INCORRECT);
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep'])
      .subscribe({ error: () => undefined });
    expect(calls).toHaveLength(2);
  });

  it('is NOT skipped for a changed or additional pick: the server validates it', () => {
    confirm(['sleep', 'idle'], RESOLVED_CORRECT);
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep', 'idle', 'turbo'])
      .subscribe({ error: () => undefined });
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual(['sleep', 'idle', 'turbo']);
  });
});

describe('a failed re-check of a confirmed-correct answer (HTTP 429, network failure, server error)', () => {
  const failures: Array<[string, unknown]> = [
    ['HTTP 429 (throttled)', { status: 429 }],
    ['a network failure', new TypeError('Failed to fetch')],
    ['a server error (500)', { status: 500 }]
  ];

  it.each(failures)(
    'keeps the confirmed verdict when the empty re-submission a refresh leaves fails with %s',
    (_name, error) => {
      confirm(['sleep', 'idle'], RESOLVED_CORRECT);
      next = () => throwError(() => error);

      let failed = false;
      verdicts
        .checkAnswer(QUIZ, Q1, [])
        .subscribe({ error: () => (failed = true) });

      expect(failed).toBe(true); // the caller still learns the request failed
      const state = verdicts.verdictFor(QUIZ, Q1);
      expect(state.phase).toBe('resolved');
      expect(state.isResolvedCorrect).toBe(true);
      expect(state.correctOptionTexts).toEqual(['sleep', 'idle']);
      expect([...state.selectedVerdicts.keys()]).toEqual(
        expect.arrayContaining(['sleep', 'idle'])
      );
    }
  );

  it('also keeps it for a smaller, non-empty re-submission that fails', () => {
    confirm(['sleep', 'idle'], RESOLVED_CORRECT);
    next = () => throwError(() => ({ status: 429 }));
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep'])
      .subscribe({ error: () => undefined });
    expect(verdicts.verdictFor(QUIZ, Q1).phase).toBe('resolved');
  });

  it('does NOT hide a genuine failure for a NEW answer on that question: it is still an error', () => {
    confirm(['sleep', 'idle'], RESOLVED_CORRECT);
    next = () => throwError(() => ({ status: 429 }));
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep', 'idle', 'turbo'])
      .subscribe({ error: () => undefined });
    expect(verdicts.verdictFor(QUIZ, Q1).phase).toBe('error');
  });

  it('does NOT hide a failure for an unconfirmed first answer', () => {
    next = () => throwError(() => ({ status: 500 }));
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep'])
      .subscribe({ error: () => undefined });
    expect(verdicts.verdictFor(QUIZ, Q1).phase).toBe('error');
  });

  it('does NOT protect a confirmed-INCORRECT answer: its failed re-check is still an error', () => {
    confirm(['sleep'], RESOLVED_INCORRECT);
    next = () => throwError(() => ({ status: 429 }));
    verdicts.checkAnswer(QUIZ, Q1, []).subscribe({ error: () => undefined });
    expect(verdicts.verdictFor(QUIZ, Q1).phase).toBe('error');
  });

  it('does not re-announce or re-save the restored verdict as a new arrival', () => {
    confirm(['sleep', 'idle'], RESOLVED_CORRECT);
    const arrivals = jest.fn();
    verdicts.terminalVerdicts$.subscribe(arrivals);
    next = () => throwError(() => ({ status: 429 }));
    verdicts.checkAnswer(QUIZ, Q1, []).subscribe({ error: () => undefined });
    expect(arrivals).not.toHaveBeenCalled();
  });
});

describe('restoring the earned verdict after a reload', () => {
  const persist = (): void => {
    // what a refresh finds in sessionStorage: written by the verdict service when the answer was confirmed
    confirm(['sleep', 'idle'], RESOLVED_CORRECT);
  };

  it('replaces a verdict that only records a failed check (the check failed before the restore ran)', () => {
    persist();
    // a fresh page: new service, persisted state present, then a check fails before the restore
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: TOPIC_QUIZ_VERDICT_ADAPTER,
          useValue: {
            check: () => throwError(() => ({ status: 429 })),
            revealExpired: () => throwError(() => ({ status: 429 }))
          }
        }
      ]
    });
    const fresh = TestBed.inject(QuestionVerdictService);
    fresh
      .checkAnswer(QUIZ, Q1, ['sleep', 'idle'])
      .subscribe({ error: () => undefined });
    expect(fresh.verdictFor(QUIZ, Q1).phase).toBe('error');

    const restored = fresh.rehydrateEarnedVerdicts(QUIZ, [Q1]);

    expect(restored).toBe(1);
    expect(fresh.verdictFor(QUIZ, Q1).phase).toBe('resolved');
    expect(fresh.verdictFor(QUIZ, Q1).isResolvedCorrect).toBe(true);
  });

  it('never replaces a live verdict that holds real information', () => {
    persist();
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep'])
      .subscribe({ error: () => undefined }); // live `checking`
    const before = verdicts.verdictFor(QUIZ, Q1);
    verdicts.rehydrateEarnedVerdicts(QUIZ, [Q1]);
    expect(verdicts.verdictFor(QUIZ, Q1)).toBe(before);
  });
});

describe('a server-confirmed PARTIAL verdict and a failed re-check (the refresh of a partially answered question)', () => {
  const INCOMPLETE = {
    status: 'incomplete',
    remainingCorrectCount: 1,
    selectedVerdicts: [
      { text: 'sleep', correct: true },
      { text: 'turbo', correct: false }
    ]
  } as QuestionCheckResult;

  const confirmPartial = (): void => {
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep', 'turbo'])
      .subscribe({ error: () => undefined });
    responses[responses.length - 1]!.next(INCOMPLETE);
  };
  const fail = (code: unknown) => (next = () => throwError(() => code));

  it('starts from a confirmed incomplete verdict holding both judged picks', () => {
    confirmPartial();
    const s = verdicts.verdictFor(QUIZ, Q1);
    expect(s.phase).toBe('incomplete');
    expect([...s.selectedVerdicts.keys()].sort()).toEqual(['sleep', 'turbo']);
    expect(s.remainingCorrectCount).toBe(1);
  });

  it.each([
    ['429', { status: 429 }],
    ['a network failure', new TypeError('Failed to fetch')],
    ['500', { status: 500 }]
  ])(
    'keeps the confirmed partial verdict (picks, judgments, remaining count) when the same picks fail to re-check with %s',
    (_n, code) => {
      confirmPartial();
      const before = verdicts.verdictFor(QUIZ, Q1);
      fail(code);
      verdicts
        .checkAnswer(QUIZ, Q1, ['sleep', 'turbo'])
        .subscribe({ error: () => undefined });
      const s = verdicts.verdictFor(QUIZ, Q1);
      expect(s.phase).toBe('incomplete');
      expect(s.remainingCorrectCount).toBe(1);
      expect(s.selectedVerdicts.get('sleep')).toBe(true);
      expect(s.selectedVerdicts.get('turbo')).toBe(false);
      expect(s).toBe(before);
    }
  );

  it('also keeps it for fewer picks, including the empty re-submission a refresh leaves', () => {
    confirmPartial();
    fail({ status: 429 });
    verdicts.checkAnswer(QUIZ, Q1, []).subscribe({ error: () => undefined });
    expect(verdicts.verdictFor(QUIZ, Q1).phase).toBe('incomplete');
  });

  it('is NOT skipped when identical: the server is still asked what remains', () => {
    confirmPartial();
    const callsBefore = calls.length;
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep', 'turbo'])
      .subscribe({ error: () => undefined });
    expect(calls.length).toBe(callsBefore + 1);
  });

  it('still validates a NEW pick: a failure of it is an error, never a confirmation', () => {
    confirmPartial();
    fail({ status: 500 });
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep', 'turbo', 'idle'])
      .subscribe({ error: () => undefined });
    expect(verdicts.verdictFor(QUIZ, Q1).phase).toBe('error');
  });

  it('earns nothing: a restored partial verdict is not terminal, resolved or credited', () => {
    confirmPartial();
    const terminal = jest.fn();
    verdicts.terminalVerdicts$.subscribe(terminal);
    fail({ status: 429 });
    verdicts
      .checkAnswer(QUIZ, Q1, ['sleep', 'turbo'])
      .subscribe({ error: () => undefined });
    expect(terminal).not.toHaveBeenCalled();
    expect(verdicts.verdictFor(QUIZ, Q1).isResolvedCorrect).not.toBe(true);
  });

  it('falls back to the earned (persisted) partial verdict when an earlier in-flight check left the store in `checking` (several checks in a row on a refresh)', () => {
    confirmPartial();
    // a fresh page: the persisted entry exists, but the store holds a live `checking` from the first check of the refresh
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: TOPIC_QUIZ_VERDICT_ADAPTER,
          useValue: {
            check: (_q: string, _t: string, texts: readonly string[]) =>
              texts.length === 1
                ? new Subject<QuestionCheckResult>().asObservable() // stays in flight
                : throwError(() => ({ status: 429 })),
            revealExpired: () => new Subject<never>().asObservable()
          }
        }
      ]
    });
    const fresh = TestBed.inject(QuestionVerdictService);
    fresh
      .checkAnswer(QUIZ, Q1, ['sleep'])
      .subscribe({ error: () => undefined }); // leaves `checking`
    expect(fresh.verdictFor(QUIZ, Q1).phase).toBe('checking');
    fresh
      .checkAnswer(QUIZ, Q1, ['sleep', 'turbo'])
      .subscribe({ error: () => undefined }); // fails
    const s = fresh.verdictFor(QUIZ, Q1);
    expect(s.phase).toBe('incomplete');
    expect(s.selectedVerdicts.get('turbo')).toBe(false);
  });
});
