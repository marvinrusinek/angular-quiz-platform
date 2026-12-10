import { TestBed } from '@angular/core/testing';

import { OptionFeedbackEffectsService } from './option-feedback-effects.service';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';

/**
 * REGRESSION: after a browser refresh a finished multi-answer question was only restored if its earned verdict happened to be
 * available when the option bindings were built. The verdict's arrival now re-runs the existing rehydrate, once per question, and only
 * for a question the verdict resolved correct where the player has not clicked and nothing is selected.
 */
describe('OptionFeedbackEffectsService — restore from the earned verdict', () => {
  let service: OptionFeedbackEffectsService;
  let verdictFor: jest.Mock;

  const QIDX = 6;
  const resolvedCorrect = {
    phase: 'resolved',
    isResolvedCorrect: true,
    selectedVerdicts: new Map([['a', true]])
  };

  const host = (over: Record<string, unknown> = {}): any => ({
    quizService: {
      quizId: 'quiz-1',
      getQuestionsInDisplayOrder: () =>
        Array.from({ length: 8 }, (_, i) => ({ questionText: `Q${i}` }))
    },
    optionBindings: () => [{ isSelected: false }, { isSelected: false }],
    hasUserClicked: () => false,
    resolveCurrentQuestionIndex: () => QIDX,
    rehydrateUiFromState: jest.fn(),
    ...over
  });
  const run = (h: any): void => (service as any).restoreFromEarnedVerdict(h);

  beforeEach(() => {
    verdictFor = jest.fn().mockReturnValue(resolvedCorrect);
    TestBed.configureTestingModule({
      providers: [
        OptionFeedbackEffectsService,
        {
          provide: QuestionVerdictService,
          useValue: { verdictFor, states: () => new Map() }
        }
      ]
    });
    service = TestBed.inject(OptionFeedbackEffectsService);
  });

  it('re-runs the rehydrate for a perfect question with nothing selected (the refresh case)', () => {
    const h = host();
    run(h);
    expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
    expect(h.rehydrateUiFromState).toHaveBeenCalledWith(
      'earned-verdict-arrival'
    );
  });

  it('runs once per question, not on every verdict update', () => {
    const h = host();
    run(h);
    run(h);
    run(h);
    expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
  });

  it('does nothing when an option is already selected (a live click flow or an ordinary revisit)', () => {
    const h = host({
      optionBindings: () => [{ isSelected: true }, { isSelected: false }]
    });
    run(h);
    expect(h.rehydrateUiFromState).not.toHaveBeenCalled();
  });

  it('does nothing once the player has clicked, or while there are no bindings yet', () => {
    const clicked = host({ hasUserClicked: () => true });
    run(clicked);
    expect(clicked.rehydrateUiFromState).not.toHaveBeenCalled();

    const none = host({ optionBindings: () => [] });
    run(none);
    expect(none.rehydrateUiFromState).not.toHaveBeenCalled();
  });

  it('does nothing for a partial, wrong, timed-out or unknown question', () => {
    for (const v of [
      {
        phase: 'incomplete',
        isResolvedCorrect: null,
        selectedVerdicts: new Map()
      },
      {
        phase: 'resolved',
        isResolvedCorrect: false,
        selectedVerdicts: new Map()
      },
      {
        phase: 'expired',
        isResolvedCorrect: null,
        selectedVerdicts: new Map()
      },
      null
    ]) {
      verdictFor.mockReturnValue(v);
      const h = host();
      run(h);
      expect(h.rehydrateUiFromState).not.toHaveBeenCalled();
    }
  });
});
