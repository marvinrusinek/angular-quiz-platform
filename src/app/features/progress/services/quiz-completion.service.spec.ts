import { TestBed } from '@angular/core/testing';

import { SK_QUIZ_BEST_SCORES, SK_QUIZ_COMPLETION } from '@shared/constants/session-keys';
import { BestScoreService } from './best-score.service';
import { QuizCompletionService } from './quiz-completion.service';

/**
 * Completed = every question ANSWERED at least once (correct or not), whatever the score. A best score exists as soon as the
 * Results page is reached, so it says nothing about completion by itself.
 */
describe('QuizCompletionService', () => {
  let completion: QuizCompletionService;
  let best: BestScoreService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.resetTestingModule();
    completion = TestBed.inject(QuizCompletionService);
    best = TestBed.inject(BestScoreService);
  });

  /** What the Results page does: completion first, then the best score. */
  const finish = (quizId: string, answered: number, total: number, score: number): void => {
    completion.recordAttempt(quizId, answered, total);
    best.recordBestScore(quizId, score);
  };

  it('a quiz nobody has finished is not started', () => {
    expect(completion.state('rxjs')).toBe('not-started');
    expect(completion.isCompleted('rxjs')).toBe(false);
    expect(completion.progress('rxjs')).toBeNull();
  });

  it('every question answered is COMPLETED, whatever the score (even 0%)', () => {
    finish('rxjs', 10, 10, 0);
    expect(completion.state('rxjs')).toBe('completed');
    expect(completion.progress('rxjs')).toBeNull();
    expect(best.getBestScore('rxjs')).toBe(0);
  });

  it('a result with unanswered questions is INCOMPLETE, and a best score alone does not complete it', () => {
    finish('rxjs', 7, 10, 70);
    expect(best.isCompleted('rxjs')).toBe(true); // the old rule would have said completed
    expect(completion.state('rxjs')).toBe('incomplete');
    expect(completion.isCompleted('rxjs')).toBe(false);
    expect(completion.progress('rxjs')).toEqual({ answered: 7, total: 10 });
  });

  it('keeps the BEST answered count of an incomplete quiz, never lowering it', () => {
    finish('rxjs', 6, 10, 40);
    finish('rxjs', 8, 10, 60);
    finish('rxjs', 5, 10, 30);
    expect(completion.progress('rxjs')).toEqual({ answered: 8, total: 10 });
    expect(best.getBestScore('rxjs')).toBe(60); // the best score is independent
  });

  it('once completed, a later incomplete attempt never removes the completion', () => {
    finish('rxjs', 10, 10, 50);
    finish('rxjs', 2, 10, 10);
    expect(completion.state('rxjs')).toBe('completed');
    expect(best.getBestScore('rxjs')).toBe(50);
  });

  it('an incomplete quiz becomes completed the first time every question is answered', () => {
    finish('rxjs', 7, 10, 70);
    finish('rxjs', 10, 10, 20);
    expect(completion.state('rxjs')).toBe('completed');
  });

  it('GRANDFATHERS a legacy record: a best score with no completion record stays completed', () => {
    localStorage.setItem(SK_QUIZ_BEST_SCORES, JSON.stringify({ rxjs: 85 }));
    expect(completion.state('rxjs')).toBe('completed');
    expect(completion.isCompleted('rxjs')).toBe(true);
  });

  it('a legacy-completed quiz stays completed after a new INCOMPLETE attempt', () => {
    localStorage.setItem(SK_QUIZ_BEST_SCORES, JSON.stringify({ rxjs: 85 }));
    completion.recordAttempt('rxjs', 3, 10); // before the best score is written, as the Results page does
    best.recordBestScore('rxjs', 30);
    expect(completion.state('rxjs')).toBe('completed');
    expect(best.getBestScore('rxjs')).toBe(85);
  });

  it('grandfathers records seeded from the older highScoresLocal list too', () => {
    localStorage.setItem('highScoresLocal', JSON.stringify([{ quizId: 'pipes', score: 60 }]));
    expect(completion.state('pipes')).toBe('completed');
  });

  it('recording is idempotent', () => {
    completion.recordAttempt('rxjs', 7, 10, 1);
    const once = localStorage.getItem(SK_QUIZ_COMPLETION);
    completion.recordAttempt('rxjs', 7, 10, 1);
    expect(localStorage.getItem(SK_QUIZ_COMPLETION)).toBe(once);
  });

  it('ignores impossible input and clamps the answered count to the total', () => {
    completion.recordAttempt('', 5, 10);
    completion.recordAttempt('a', 5, 0);
    completion.recordAttempt('b', 5, Number.NaN);
    expect(completion.state('a')).toBe('not-started');
    expect(completion.state('b')).toBe('not-started');
    completion.recordAttempt('c', 99, 10); // more than the total: clamped, so fully answered
    expect(completion.state('c')).toBe('completed');
    completion.recordAttempt('d', -4, 10);
    expect(completion.progress('d')).toEqual({ answered: 0, total: 10 });
  });

  it('survives a malformed store', () => {
    localStorage.setItem(SK_QUIZ_COMPLETION, '{not json');
    expect(completion.state('rxjs')).toBe('not-started');
    localStorage.setItem(SK_QUIZ_COMPLETION, JSON.stringify({ rxjs: { completed: 'yes' }, pipes: null, ok: { completed: false, answered: 2, total: 5, updatedAt: 1 } }));
    expect(completion.state('rxjs')).toBe('not-started');
    expect(completion.state('ok')).toBe('incomplete');
  });
});
