import { inject, Service } from '@angular/core';

import { SK_QUIZ_COMPLETION } from '@shared/constants/session-keys';
import { readLocalJson, writeLocalJson } from '@shared/utils/local-storage';
import { BestScoreService } from './best-score.service';
import {
  clampAnsweredCount,
  isFullyAnswered
} from '../utils/quiz-completion-progress';

export type QuizCompletionState = 'not-started' | 'incomplete' | 'completed';

/**
 * What is known about a quiz's finished attempts.
 *  - completed: every question was ANSWERED at least once (correct or not). Never taken away.
 *  - answered / total: for a quiz that is not completed, the most questions answered in any finished attempt.
 */
export interface QuizCompletionRecord {
  completed: boolean;
  answered: number;
  total: number;
  updatedAt: number;
}

export type QuizCompletionStore = Record<string, QuizCompletionRecord>;

/**
 * The single owner of "was this topic quiz COMPLETED", which means every question was answered. A score says nothing about
 * that: a result and a best score exist as soon as the Results page is reached, even with skipped or timed-out questions.
 *
 * Rules (agreed):
 *  - a correct, incorrect or genuinely recorded partial answer counts as answered; a skipped question, and a timed-out one
 *    with no recorded answer, do not (see countAnsweredQuestions);
 *  - once completed, a quiz stays completed: a later attempt with unanswered questions never removes it;
 *  - a quiz with a best score but NO record here predates this store and is GRANDFATHERED as completed;
 *  - the best score is independent of all of this and is still recorded by BestScoreService.
 *
 * Dependency direction: BestScoreService -> QuizCompletionService -> Progress, Achievements, Quiz Selection.
 */
@Service()
export class QuizCompletionService {
  private readonly bestScoreService = inject(BestScoreService);

  /**
   * Record a finished attempt. Idempotent (a repeat changes nothing), and a recorded completion is never removed.
   * Call it BEFORE the attempt's best score is written, so a first-ever attempt is not mistaken for a legacy record.
   */
  recordAttempt(
    quizId: string,
    answered: number,
    total: number,
    now = Date.now()
  ): void {
    if (!quizId || !Number.isFinite(total) || total <= 0) return;
    const answeredNow = clampAnsweredCount(answered, total);
    const store = this.readRaw();
    const previous = store[quizId];
    const legacyCompleted =
      previous === undefined && this.hasLegacyBestScore(quizId);
    const completed =
      isFullyAnswered(answeredNow, total) ||
      previous?.completed === true ||
      legacyCompleted;
    store[quizId] = {
      completed,
      answered: completed
        ? total
        : Math.max(previous?.answered ?? 0, answeredNow),
      total,
      updatedAt: now
    };
    writeLocalJson(SK_QUIZ_COMPLETION, store);
  }

  /** completed, incomplete (a finished attempt with unanswered questions) or not-started. */
  state(quizId: string): QuizCompletionState {
    const record = this.readRaw()[quizId];
    if (record) return record.completed ? 'completed' : 'incomplete';
    return this.hasLegacyBestScore(quizId) ? 'completed' : 'not-started';
  }

  isCompleted(quizId: string): boolean {
    return this.state(quizId) === 'completed';
  }

  /** Answered / total for an INCOMPLETE quiz (real recorded data); null otherwise. */
  progress(quizId: string): { answered: number; total: number } | null {
    const record = this.readRaw()[quizId];
    return record && !record.completed
      ? { answered: record.answered, total: record.total }
      : null;
  }

  /** A best score recorded before this store existed (key presence = finished under the old rule). */
  private hasLegacyBestScore(quizId: string): boolean {
    return Object.prototype.hasOwnProperty.call(
      this.bestScoreService.getBestScores(),
      quizId
    );
  }

  private readRaw(): QuizCompletionStore {
    const raw = readLocalJson<unknown>(SK_QUIZ_COMPLETION, {});
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: QuizCompletionStore = {};
    for (const [quizId, value] of Object.entries(
      raw as Record<string, unknown>
    )) {
      const v = value as Partial<QuizCompletionRecord> | null;
      if (
        v &&
        typeof v.completed === 'boolean' &&
        typeof v.answered === 'number' &&
        Number.isFinite(v.answered) &&
        v.answered >= 0 &&
        typeof v.total === 'number' &&
        Number.isFinite(v.total) &&
        v.total > 0
      ) {
        out[quizId] = {
          completed: v.completed,
          answered: Math.min(v.answered, v.total),
          total: v.total,
          updatedAt: typeof v.updatedAt === 'number' ? v.updatedAt : 0
        };
      }
    }
    return out;
  }
}
