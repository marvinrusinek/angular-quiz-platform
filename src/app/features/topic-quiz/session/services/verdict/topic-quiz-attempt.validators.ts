import { dtoReaders } from '@core/http/dto-guards';

/**
 * Boundary validators for the two Topic Quiz attempt responses that used to be trusted on a TypeScript generic (T11). Contracts: the Node
 * routes `POST /quizzes/:quizId/questions/start` (`{ questionReceipt, startedAt, expiresAt }`) and `POST /quizzes/:quizId/review`
 * (`{ quizId, questions: [{ questionText, correctOptionTexts, explanation }] }`). Unknown extra fields are ignored and never copied; errors
 * carry the DTO name and path only (see `@core/http/dto-guards`). The caller maps a failure to the existing `QuestionVerdictError`.
 */

export interface QuestionStartBody {
  readonly questionReceipt: string;
  readonly startedAt: number;
  readonly expiresAt: number;
}

export interface TopicQuizReviewBody {
  readonly quizId: string;
  readonly questions: readonly {
    readonly questionText: string;
    readonly correctOptionTexts: readonly string[];
    readonly explanation: string;
  }[];
}

export function parseQuestionStart(body: unknown): QuestionStartBody {
  const r = dtoReaders('QuestionStartResponse');
  const s = r.record(body, 'response');
  const receipt = r.string(s['questionReceipt'], 'response.questionReceipt');
  if (receipt.length === 0) r.fail('response.questionReceipt', 'a non-empty string');
  return {
    questionReceipt: receipt,
    startedAt: r.number(s['startedAt'], 'response.startedAt'),
    expiresAt: r.number(s['expiresAt'], 'response.expiresAt')
  };
}

export function parseTopicQuizReview(body: unknown): TopicQuizReviewBody {
  const r = dtoReaders('TopicQuizReview');
  const s = r.record(body, 'response');
  return {
    quizId: r.string(s['quizId'], 'response.quizId'),
    questions: r.array(s['questions'], 'response.questions', (v, p) => {
      const q = r.record(v, p);
      return {
        questionText: r.string(q['questionText'], `${p}.questionText`),
        correctOptionTexts: r.array(q['correctOptionTexts'], `${p}.correctOptionTexts`, r.string),
        explanation: r.string(q['explanation'], `${p}.explanation`)
      };
    })
  };
}
