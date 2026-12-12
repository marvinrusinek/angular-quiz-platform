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

  it('keeps trying while nothing is restored (the data may not be ready yet), but stops at a safety cap and never loops', () => {
    const h = host();
    for (let i = 0; i < 100; i++) run(h);
    expect(h.rehydrateUiFromState.mock.calls.length).toBeGreaterThan(1); // not a single early attempt
    expect(h.rehydrateUiFromState.mock.calls.length).toBeLessThanOrEqual(25);
  });

  it('stops as soon as the restore took effect (an option is selected)', () => {
    let selected = false;
    const h = host({
      optionBindings: () => [
        { isSelected: selected },
        { isSelected: selected }
      ],
      rehydrateUiFromState: jest.fn(() => {
        selected = true;
      })
    });
    run(h);
    run(h);
    run(h);
    expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
  });

  it('also restores when the option bindings are built AFTER the verdict is available (they wake the effect too)', () => {
    let built = false;
    const h = host({
      optionBindings: () =>
        built ? [{ isSelected: false }, { isSelected: false }] : []
    });
    run(h); // verdict present, no bindings yet
    expect(h.rehydrateUiFromState).not.toHaveBeenCalled();
    built = true;
    run(h); // the bindings appear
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
  describe('partially answered and mixed-answer questions', () => {
    const incomplete = (remaining: number): any => ({
      phase: 'incomplete',
      isResolvedCorrect: null,
      remainingCorrectCount: remaining,
      selectedVerdicts: new Map([
        ['a', true],
        ['b', false]
      ])
    });
    const resolvedMixed = {
      phase: 'resolved',
      isResolvedCorrect: true,
      selectedVerdicts: new Map([
        ['a', true],
        ['b', false],
        ['c', true]
      ])
    };

    it('restores a partial question (picks judged, correct answers still missing)', () => {
      verdictFor.mockReturnValue(incomplete(2));
      const h = host();
      run(h);
      expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
    });

    it('restores a resolved question that holds a wrong pick (mixed answers)', () => {
      verdictFor.mockReturnValue(resolvedMixed);
      const h = host();
      run(h);
      expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
    });

    it('restores a single-answer question resolved with a WRONG pick (the question stays open for the retry)', () => {
      verdictFor.mockReturnValue({
        phase: 'resolved',
        isResolvedCorrect: false,
        selectedVerdicts: new Map([['b', false]])
      });
      const h = host();
      run(h);
      expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
    });

    it('does not restore a resolved verdict that holds no pick', () => {
      verdictFor.mockReturnValue({
        phase: 'resolved',
        isResolvedCorrect: false,
        selectedVerdicts: new Map()
      });
      const h = host();
      run(h);
      expect(h.rehydrateUiFromState).not.toHaveBeenCalled();
    });

    it('does not restore an incomplete verdict that holds no pick', () => {
      verdictFor.mockReturnValue({
        ...incomplete(3),
        selectedVerdicts: new Map()
      });
      const h = host();
      run(h);
      expect(h.rehydrateUiFromState).not.toHaveBeenCalled();
    });

    it('repaints a restored partial question when its remaining count changes, so the message shows the verdict count', () => {
      let selected = false;
      verdictFor.mockReturnValue(incomplete(3)); // the count of a transient check
      const h = host({
        optionBindings: () => [
          { isSelected: selected },
          { isSelected: selected }
        ],
        rehydrateUiFromState: jest.fn(() => {
          selected = true;
        })
      });
      run(h);
      expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
      run(h); // same count, already painted: nothing
      expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(1);
      verdictFor.mockReturnValue(incomplete(1)); // the earned count arrives
      run(h);
      expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(2);
      run(h);
      expect(h.rehydrateUiFromState).toHaveBeenCalledTimes(2);
    });

    it('never repaints a question the player is answering (a click)', () => {
      verdictFor.mockReturnValue(incomplete(1));
      const h = host({
        hasUserClicked: () => true,
        optionBindings: () => [{ isSelected: true }, { isSelected: false }]
      });
      run(h);
      expect(h.rehydrateUiFromState).not.toHaveBeenCalled();
    });
  });
});
