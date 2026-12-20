import { TestBed } from '@angular/core/testing';

import { QuestionResolutionService } from './question-resolution.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { TopicQuizTypeRegistry } from '@features/topic-quiz/session/services/api/topic-quiz-type-registry.service';

/**
 * REGRESSION: a fully answered multiple-answer question lost its highlight after a browser refresh. The refresh load clears the
 * question's selections (the pre-load reset) and the other "perfect" signals (the multi-perfect flag, the score map) are in-memory
 * only, so nothing could say the question was perfect. The persisted earned verdict still knows how each pick was judged.
 */
describe('QuestionResolutionService — perfect multi-answer question after a refresh (selections cleared)', () => {
  let service: QuestionResolutionService;
  let verdictFor: jest.Mock;

  const QIDX = 6;
  const verdict = (over: Record<string, unknown>) => ({
    phase: 'resolved',
    selectedOptionTexts: [],
    selectedVerdicts: new Map<string, boolean>(),
    earlierPickVerdicts: new Map<string, boolean>(),
    remainingCorrectCount: 0,
    correctOptionTexts: [],
    explanation: null,
    isResolvedCorrect: true,
    ...over
  });

  beforeEach(() => {
    sessionStorage.clear();
    verdictFor = jest.fn();
    TestBed.configureTestingModule({
      providers: [
        QuestionResolutionService,
        {
          provide: QuizService,
          useValue: {
            quizId: 'quiz-1',
            isQuestionResolved: jest.fn().mockReturnValue(false),
            isMultiAnswerPerfect: jest.fn().mockReturnValue(false), // in-memory flag: gone after a refresh
            questionCorrectness: new Map<number, boolean>(), // in-memory score map: gone after a refresh
            getQuestionsInDisplayOrder: jest.fn().mockReturnValue(
              Array.from({ length: 8 }, (_, i) => ({
                questionText: `Q${i}`,
                type: 'multiple'
              }))
            ),
            questions: []
          }
        },
        {
          provide: SelectedOptionService,
          // the selections were cleared by the pre-load reset
          useValue: {
            getSelectedOptionsForQuestion: jest.fn().mockReturnValue([])
          }
        },
        { provide: QuestionVerdictService, useValue: { verdictFor } },
        {
          provide: TopicQuizTypeRegistry,
          useValue: { isMultiAnswer: jest.fn().mockReturnValue(true) }
        }
      ]
    });
    service = TestBed.inject(QuestionResolutionService);
  });

  const resolve = (opts: { includeSelections?: boolean } = {}) =>
    service.resolveQuestionState(QIDX, { includeDot: false, ...opts });

  it('is fullyResolvedCorrect from the earned verdict alone when every pick was judged correct', () => {
    verdictFor.mockReturnValue(
      verdict({
        selectedVerdicts: new Map([
          ['a', true],
          ['b', true],
          ['c', true]
        ])
      })
    );

    const res = resolve();
    expect(res.liveSel).toEqual([]); // no selections to inspect
    expect(res.fullyResolvedCorrect).toBe(true);
  });

  it('is NOT perfect when any pick was judged wrong (the superset-tolerant verdict does not make it perfect)', () => {
    verdictFor.mockReturnValue(
      verdict({
        selectedVerdicts: new Map([
          ['a', true],
          ['b', true],
          ['c', true],
          ['d', false]
        ])
      })
    );

    expect(resolve().fullyResolvedCorrect).toBe(false);
  });

  it('is NOT perfect when the verdict holds no picks at all', () => {
    verdictFor.mockReturnValue(verdict({ selectedVerdicts: new Map() }));
    expect(resolve().fullyResolvedCorrect).toBe(false);
  });

  it('is NOT perfect for a partially answered question (correct picks so far, one still outstanding)', () => {
    verdictFor.mockReturnValue(
      verdict({
        phase: 'incomplete',
        isResolvedCorrect: null,
        remainingCorrectCount: 1,
        selectedVerdicts: new Map([
          ['a', true],
          ['b', true]
        ])
      })
    );

    expect(resolve().fullyResolvedCorrect).toBe(false);
  });

  it('is NOT perfect when there is no verdict for the question', () => {
    verdictFor.mockReturnValue(null);
    expect(resolve().fullyResolvedCorrect).toBe(false);
  });

  it('leaves the includeSelections:false callers exactly as before (they never derive "perfect" from picks)', () => {
    verdictFor.mockReturnValue(
      verdict({ selectedVerdicts: new Map([['a', true]]) })
    );
    expect(resolve({ includeSelections: false }).fullyResolvedCorrect).toBe(
      false
    );
  });
});
