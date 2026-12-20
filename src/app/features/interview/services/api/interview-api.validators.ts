import { dtoReaders } from '@core/http/dto-guards';
import type {
  ActiveInterviewAnswerDto,
  ActiveInterviewOptionDto,
  ActiveInterviewQuestionDto,
  ActiveInterviewSessionDto,
  CodeSnippetDto,
  InterviewPerformanceBucketDto,
  InterviewResultDto,
  InterviewReviewOptionDto,
  InterviewReviewQuestionDto,
  InterviewSessionConfigDto,
  SaveInterviewAnswerResponse,
  SetReviewFlagResponse
} from '@shared/models/api/interview-api.dto';

/**
 * Boundary validators for the Interview API response bodies (T11). Each one takes the body as `unknown`, checks every field the client
 * reads (nested objects and arrays included), and returns it typed, or throws a `DtoShapeError` BEFORE any mapper or any application state
 * sees it. See `@core/http/dto-guards` for the shared rules: optional fields may be absent or null, unknown extra fields are ignored, and
 * errors carry the DTO name and path, never a value.
 *
 * The contracts are the Spring records (`com.quizbackend.interview.dto`, `@JsonInclude(NON_NULL)`) and the Node `session.dto.ts`, which send
 * the same shapes. A string union the UI does not branch on (a code-snippet language) is checked as a string, so a backend that adds a value
 * later is not turned into an outage.
 */

const QUESTION_TYPES = ['single', 'multiple', 'trueFalse'] as const;

function readers(dto: string) {
  const r = dtoReaders(dto);

  const numberArray = (value: unknown, path: string) => r.array(value, path, r.number);
  const stringArray = (value: unknown, path: string) => r.array(value, path, r.string);

  const option = (value: unknown, path: string): ActiveInterviewOptionDto & InterviewReviewOptionDto => {
    const o = r.record(value, path);
    return { optionId: r.number(o['optionId'], `${path}.optionId`), text: r.string(o['text'], `${path}.text`) };
  };

  const codeSnippet = (value: unknown, path: string): CodeSnippetDto => {
    const c = r.record(value, path);
    const filename = r.optional(c['filename'], `${path}.filename`, r.string);
    return {
      language: r.string(c['language'], `${path}.language`) as CodeSnippetDto['language'],
      code: r.string(c['code'], `${path}.code`),
      ...(filename !== undefined ? { filename } : {})
    };
  };

  const config = (value: unknown, path: string): InterviewSessionConfigDto => {
    const c = r.record(value, path);
    const presetId = r.optional(c['presetId'], `${path}.presetId`, r.string);
    const difficulty = r.optional(c['difficulty'], `${path}.difficulty`, r.string);
    return {
      mode: r.literal(c['mode'], `${path}.mode`, 'preset', 'custom'),
      ...(presetId !== undefined ? { presetId } : {}),
      ...(difficulty !== undefined ? { difficulty } : {}),
      topicIds: stringArray(c['topicIds'], `${path}.topicIds`),
      questionCount: r.number(c['questionCount'], `${path}.questionCount`)
    };
  };

  return { ...r, numberArray, stringArray, option, codeSnippet, config };
}

function activeQuestion(
  r: ReturnType<typeof readers>,
  value: unknown,
  path: string
): ActiveInterviewQuestionDto {
  const q = r.record(value, path);
  const snippet = r.optional(q['codeSnippet'], `${path}.codeSnippet`, r.codeSnippet);
  return {
    questionId: r.string(q['questionId'], `${path}.questionId`),
    sourceQuizId: r.string(q['sourceQuizId'], `${path}.sourceQuizId`),
    questionText: r.string(q['questionText'], `${path}.questionText`),
    type: r.literal(q['type'], `${path}.type`, ...QUESTION_TYPES),
    options: r.array(q['options'], `${path}.options`, r.option),
    flagged: r.boolean(q['flagged'], `${path}.flagged`),
    ...(snippet ? { codeSnippet: snippet } : {})
  };
}

/** `POST /interview-sessions` and `GET /interview-sessions/:id`. `sessionToken` is present on creation only. */
export function parseActiveSession(body: unknown): ActiveInterviewSessionDto {
  const r = readers('ActiveInterviewSession');
  const s = r.record(body, 'session');
  const sessionToken = r.optional(s['sessionToken'], 'session.sessionToken', r.string);
  return {
    sessionId: r.string(s['sessionId'], 'session.sessionId'),
    ...(sessionToken !== undefined ? { sessionToken } : {}),
    status: r.literal(s['status'], 'session.status', 'active'),
    createdAt: r.string(s['createdAt'], 'session.createdAt'),
    expiresAt: r.string(s['expiresAt'], 'session.expiresAt'),
    durationSeconds: r.number(s['durationSeconds'], 'session.durationSeconds'),
    remainingSeconds: r.number(s['remainingSeconds'], 'session.remainingSeconds'),
    config: r.config(s['config'], 'session.config'),
    questions: r.array(s['questions'], 'session.questions', (v, p) => activeQuestion(r, v, p)),
    answers: r.array(s['answers'], 'session.answers', (v, p): ActiveInterviewAnswerDto => {
      const a = r.record(v, p);
      return {
        questionId: r.string(a['questionId'], `${p}.questionId`),
        selectedOptionIds: r.numberArray(a['selectedOptionIds'], `${p}.selectedOptionIds`)
      };
    })
  };
}

/** `POST …/submit` and `GET …/result`: the frozen result, with the review. */
export function parseResult(body: unknown): InterviewResultDto {
  const r = readers('InterviewResult');
  const s = r.record(body, 'result');
  const performance = r.record(s['performance'], 'result.performance');
  return {
    sessionId: r.string(s['sessionId'], 'result.sessionId'),
    status: r.literal(s['status'], 'result.status', 'submitted'),
    submittedAt: r.string(s['submittedAt'], 'result.submittedAt'),
    submittedByExpiry: r.boolean(s['submittedByExpiry'], 'result.submittedByExpiry'),
    total: r.number(s['total'], 'result.total'),
    answered: r.number(s['answered'], 'result.answered'),
    unanswered: r.number(s['unanswered'], 'result.unanswered'),
    correct: r.number(s['correct'], 'result.correct'),
    incorrect: r.number(s['incorrect'], 'result.incorrect'),
    percentage: r.number(s['percentage'], 'result.percentage'),
    durationSeconds: r.number(s['durationSeconds'], 'result.durationSeconds'),
    timeUsedSeconds: r.number(s['timeUsedSeconds'], 'result.timeUsedSeconds'),
    timeRemainingSeconds: r.number(s['timeRemainingSeconds'], 'result.timeRemainingSeconds'),
    config: r.config(s['config'], 'result.config'),
    performance: {
      byTopic: r.array(
        performance['byTopic'],
        'result.performance.byTopic',
        (v, p): InterviewPerformanceBucketDto => {
          const b = r.record(v, p);
          return {
            topicId: r.string(b['topicId'], `${p}.topicId`),
            title: r.string(b['title'], `${p}.title`),
            correct: r.number(b['correct'], `${p}.correct`),
            incorrect: r.number(b['incorrect'], `${p}.incorrect`),
            unanswered: r.number(b['unanswered'], `${p}.unanswered`),
            total: r.number(b['total'], `${p}.total`),
            percentage: r.number(b['percentage'], `${p}.percentage`)
          };
        }
      )
    },
    review: r.array(s['review'], 'result.review', (v, p): InterviewReviewQuestionDto => {
      const q = r.record(v, p);
      const snippet = r.optional(q['codeSnippet'], `${p}.codeSnippet`, r.codeSnippet);
      return {
        questionId: r.string(q['questionId'], `${p}.questionId`),
        sourceQuizId: r.string(q['sourceQuizId'], `${p}.sourceQuizId`),
        questionText: r.string(q['questionText'], `${p}.questionText`),
        type: r.literal(q['type'], `${p}.type`, ...QUESTION_TYPES),
        options: r.array(q['options'], `${p}.options`, r.option),
        selectedOptionIds: r.numberArray(q['selectedOptionIds'], `${p}.selectedOptionIds`),
        correctOptionIds: r.numberArray(q['correctOptionIds'], `${p}.correctOptionIds`),
        explanation: r.string(q['explanation'], `${p}.explanation`),
        flagged: r.boolean(q['flagged'], `${p}.flagged`),
        ...(snippet ? { codeSnippet: snippet } : {})
      };
    })
  };
}

/** `PUT …/answers/:questionId`. */
export function parseSaveAnswerResponse(body: unknown): SaveInterviewAnswerResponse {
  const r = readers('SaveInterviewAnswerResponse');
  const s = r.record(body, 'response');
  if (s['saved'] !== true) r.fail('response.saved', 'true');
  return {
    saved: true,
    questionId: r.string(s['questionId'], 'response.questionId'),
    selectedOptionIds: r.numberArray(s['selectedOptionIds'], 'response.selectedOptionIds'),
    answeredCount: r.number(s['answeredCount'], 'response.answeredCount'),
    questionCount: r.number(s['questionCount'], 'response.questionCount')
  };
}

/** `PUT …/review/:questionId`. */
export function parseReviewFlagResponse(body: unknown): SetReviewFlagResponse {
  const r = readers('SetReviewFlagResponse');
  const s = r.record(body, 'response');
  return {
    questionId: r.string(s['questionId'], 'response.questionId'),
    flagged: r.boolean(s['flagged'], 'response.flagged')
  };
}
