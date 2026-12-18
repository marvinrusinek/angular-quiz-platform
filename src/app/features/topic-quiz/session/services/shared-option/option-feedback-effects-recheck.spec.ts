import { OptionFeedbackEffectsService } from './option-feedback-effects.service';

/**
 * TODO #76 follow-up: after a refresh the page re-checks the restored answer; while that /check is in flight the verdict is in the `checking` phase and still carries the
 * pick it judged. The "repaint from the earned verdict" effect ignored `checking`, so when the option bindings were rebuilt in that window the restored pick stayed
 * unpainted until the reply landed (seconds on a slow network), while the earlier picks (painted from the display history) were already red: the options turned red
 * one after another. A pending re-check of a SINGLE-answer question is now restorable like the settled verdict.
 */
describe('OptionFeedbackEffectsService.restoreFromEarnedVerdict while a re-check is pending (TODO #76 follow-up)', () => {
  function build(phase: string, size: number, multi: boolean) {
    const svc = Object.create(OptionFeedbackEffectsService.prototype) as any;
    svc.verdicts = {
      states: () => new Map(),
      verdictFor: () => ({ phase, selectedVerdicts: new Map(Array.from({ length: size }, (_, i) => ['p' + i, false])), remainingCorrectCount: 1 })
    };
    svc.earnedPartialRemaining = new WeakMap();
    svc.earnedRestoreAttempts = new WeakMap();
    const rehydrate = jest.fn();
    const h = {
      optionBindings: () => [{ isSelected: false }, { isSelected: false }],
      hasUserClicked: () => false,
      resolveCurrentQuestionIndex: () => 0,
      quizService: { quizId: 'forms', getQuestionsInDisplayOrder: () => [{ questionText: 'Q' }] },
      isMultiMode: multi,
      rehydrateUiFromState: rehydrate
    };
    return { svc, h, rehydrate };
  }

  it.each([
    ['resolved', 1, false, true],
    ['incomplete', 1, false, true],
    ['checking', 1, false, true], // the pending re-check of a single-answer question: restored
    ['expired', 1, false, true], // TODO #81: an expired single-answer question keeps its pick
    ['expired', 1, true, true], // multi-answer too
    ['checking', 0, false, false], // nothing judged yet: nothing to restore
    ['checking', 1, true, false], // a multi-answer question in flight keeps today's behaviour
    ['idle', 0, false, false],
    ['error', 1, false, false]
  ])('%s with %s judged pick(s), multi=%s -> restore=%s', (phase, size, multi, expected) => {
    const { svc, h, rehydrate } = build(phase as string, size as number, multi as boolean);
    svc.restoreFromEarnedVerdict(h);
    expect(rehydrate.mock.calls.length > 0).toBe(expected);
  });
});
