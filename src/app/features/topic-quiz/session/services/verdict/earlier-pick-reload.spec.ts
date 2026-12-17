import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';

import { QuestionVerdictService } from './question-verdict.service';
import type { QuestionCheckResult } from './question-verdict.types';
import { TOPIC_QUIZ_VERDICT_ADAPTER } from './verdict-adapter';

/**
 * TODO #76: a single-answer question answered with several DISTINCT wrong picks keeps every one of them red (the verdict's display history, earlierPickVerdicts) in
 * a session, but the earned-verdict snapshot persisted only the LAST pick, so after a refresh only that one came back red (and in wrong-then-right, a refresh lost
 * the wrong pick's red on Q2+). The display history is part of what the player already saw, so it is persisted and restored with the verdict.
 */
const QUIZ = 'forms';
const Q = 'What is the first step?';
const WRONG = { status: 'resolved', correct: false, correctOptionTexts: [], explanation: '' } as unknown as QuestionCheckResult;
const RIGHT = { status: 'resolved', correct: true, correctOptionTexts: ['right'], explanation: 'because' } as QuestionCheckResult;

let responses: Subject<QuestionCheckResult>[];
function boot(): QuestionVerdictService {
  responses = [];
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      {
        provide: TOPIC_QUIZ_VERDICT_ADAPTER,
        useValue: {
          check: () => { const s = new Subject<QuestionCheckResult>(); responses.push(s); return s.asObservable(); },
          revealExpired: () => new Subject<never>().asObservable()
        }
      }
    ]
  });
  return TestBed.inject(QuestionVerdictService);
}
function pick(svc: QuestionVerdictService, text: string, result: QuestionCheckResult): void {
  svc.checkAnswer(QUIZ, Q, [text]).subscribe({ error: () => undefined });
  responses[responses.length - 1]!.next(result);
}
const keys = (m: ReadonlyMap<string, boolean> | undefined) => [...(m ?? [])];

beforeEach(() => sessionStorage.clear());

describe.each([
  ['wrong-only', ['a', 'b'], [] as string[]],
  ['wrong-wrong-wrong', ['a', 'b', 'c'], [] as string[]],
  ['wrong then right', ['a', 'b'], ['right']]
])('earlier wrong picks survive a reload: %s', (_n, wrongs, rights) => {
  it('every earlier pick keeps its exact text and false verdict after a reload; the current pick is the last one', () => {
    const live = boot();
    for (const w of wrongs) pick(live, w, WRONG);
    for (const r of rights) pick(live, r, RIGHT);
    const current = rights.length ? rights[0] : wrongs[wrongs.length - 1];
    const earlier = [...wrongs.filter((w) => w !== current)];
    expect(keys(live.verdictFor(QUIZ, Q).earlierPickVerdicts).map(([t]) => t).sort()).toEqual(earlier.slice().sort());

    // a refresh: a new service instance, only sessionStorage survives
    const reloaded = boot();
    reloaded.rehydrateEarnedVerdicts(QUIZ, [Q]);
    const state = reloaded.verdictFor(QUIZ, Q);
    expect(keys(state.earlierPickVerdicts).sort()).toEqual(earlier.map((t) => [t, false] as [string, boolean]).sort());
    expect([...state.selectedVerdicts.keys()]).toEqual([current]);
  });
});

it('a question with no earlier picks stores and restores none (nothing invented)', () => {
  const live = boot();
  pick(live, 'right', RIGHT);
  const reloaded = boot();
  reloaded.rehydrateEarnedVerdicts(QUIZ, [Q]);
  expect(keys(reloaded.verdictFor(QUIZ, Q).earlierPickVerdicts)).toEqual([]);
});

it('a malformed persisted history is ignored without losing the verdict', () => {
  const live = boot();
  pick(live, 'a', WRONG);
  pick(live, 'b', WRONG);
  const raw = JSON.parse(sessionStorage.getItem('earnedVerdicts:v1:' + QUIZ)!);
  raw.entries[0].earlierPickVerdicts = [['a', 'not-a-boolean']];
  sessionStorage.setItem('earnedVerdicts:v1:' + QUIZ, JSON.stringify(raw));
  const reloaded = boot();
  reloaded.rehydrateEarnedVerdicts(QUIZ, [Q]);
  expect(keys(reloaded.verdictFor(QUIZ, Q).earlierPickVerdicts)).toEqual([]);
  expect(reloaded.verdictFor(QUIZ, Q).phase).toBe('resolved');
});
