import { NEVER, Subject } from 'rxjs';

import { QuizSetupService } from './quiz-setup.service';

/**
 * REGRESSION: after a browser refresh, a partially answered multi-answer question showed "Select 1 more correct answer to
 * continue..." until the player switched tabs and came back: the tab-return handler pushed the fresh-question baseline ("Select all
 * that apply") because the refresh had cleared the selections, so the question read as "not answered". A question whose verdict
 * already holds picks is not fresh, and keeps its message; an untouched question still gets its baseline.
 */
function setup(verdict: unknown, isAnswered = false) {
  const visibility = new Subject<boolean>();
  const forceBaseline = jest.fn();
  const fake: any = {
    sharedVisibilityService: { pageVisibility$: visibility },
    quizVisibilityRestoreService: { handleVisibilityChange: () => false },
    selectedOptionService: {
      isQuestionAnswered: () => isAnswered,
      selectedOption$: NEVER
    },
    dotStatusService: { timedOutFetForced: new Set<number>() },
    selectionMessageService: { forceBaseline },
    verdicts: { verdictFor: () => verdict },
    quizService: {
      quizId: 'quiz-1',
      getQuestionsInDisplayOrder: () =>
        Array.from({ length: 8 }, (_, i) => ({ questionText: `Q${i}` })),
      questions: [],
      quizReset$: NEVER,
      questions$: NEVER,
      currentQuestion$: NEVER
    },
    dataService: {}
  };
  const host: any = {
    destroyRef: { onDestroy: () => () => undefined },
    quizQuestionComponent: () => undefined,
    currentQuestionIndex: () => 6,
    currentQuestion: () => null,
    optionsToDisplaySig: () => [],
    explanationToDisplay: () => '',
    combinedQuestionData: undefined,
    questionsArray: () => [],
    subscriptions: { add: jest.fn() },
    cdRef: { markForCheck: jest.fn() }
  };
  (QuizSetupService.prototype as any).wireConstructor.call(fake, host);
  return { visibility, forceBaseline };
}

const picks = (phase: string) => ({
  phase,
  selectedVerdicts: new Map([['a', true]])
});

describe('tab return: the selection message of a restored question', () => {
  it("keeps a restored partial question's message (its verdict holds picks): no baseline is pushed", () => {
    const { visibility, forceBaseline } = setup(picks('incomplete'));
    visibility.next(false); // the tab becomes visible
    expect(forceBaseline).not.toHaveBeenCalled();
  });

  it("keeps a restored finished question's message too", () => {
    const { visibility, forceBaseline } = setup(picks('resolved'));
    visibility.next(false);
    expect(forceBaseline).not.toHaveBeenCalled();
  });

  it('still pushes the baseline for an untouched question (no picks in its verdict)', () => {
    const { visibility, forceBaseline } = setup({
      phase: 'idle',
      selectedVerdicts: new Map()
    });
    visibility.next(false);
    expect(forceBaseline).toHaveBeenCalledWith(6);
  });

  it('does nothing when the tab is hidden', () => {
    const { visibility, forceBaseline } = setup({
      phase: 'idle',
      selectedVerdicts: new Map()
    });
    visibility.next(true);
    expect(forceBaseline).not.toHaveBeenCalled();
  });

  it('does nothing for a question that is already answered', () => {
    const { visibility, forceBaseline } = setup(
      { phase: 'idle', selectedVerdicts: new Map() },
      true
    );
    visibility.next(false);
    expect(forceBaseline).not.toHaveBeenCalled();
  });
});
