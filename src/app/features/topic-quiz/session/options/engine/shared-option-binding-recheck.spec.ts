import { SharedOptionBindingService } from './shared-option-binding.service';

/**
 * TODO #76 follow-up: after a refresh the page re-checks the restored answer, and while that /check is in flight the verdict is in the `checking` phase (it still carries
 * the pick it judged). The single-answer restore ignored `checking`, so the restored pick's red/green was cleared and came back, with a colour transition, when the
 * reply landed: the options turned red one after another instead of together. A pending re-check keeps the pick it already judged.
 */
describe('SharedOptionBindingService single-answer restore while the re-check is pending (TODO #76 follow-up)', () => {
  const TEXT = 'Config';
  function build(phase: string, pick: boolean, resolvedCorrect: boolean | null) {
    const svc = Object.create(SharedOptionBindingService.prototype) as any;
    svc.quizService = { quizId: 'forms', getQuestionsInDisplayOrder: () => [{ questionText: 'Q' }] };
    svc.verdicts = {
      verdictFor: () => ({ phase, selectedVerdicts: new Map([[TEXT, pick]]), selectedOptionTexts: [], isResolvedCorrect: resolvedCorrect })
    };
    svc.questionResolution = { resolveQuestionState: () => ({ isMultiAnswer: false }) };
    svc.selectedOptionService = {};
    const comp = { optionBindings: () => [{ option: { text: 'Import' } }, { option: { text: TEXT } }] };
    return { svc, comp };
  }
  const restore = (svc: any, comp: any) => svc.selectionsFromEarnedVerdict(0, comp);

  it.each([
    ['resolved', false, false],
    ['incomplete', false, null],
    ['checking', false, false], // the pending re-check of a wrong pick: restored exactly like the settled verdict
    ['checking', true, true] // the pending re-check of the right pick
  ])('%s with a %s pick: the pick is restored', (phase, pick, correct) => {
    const { svc, comp } = build(phase, pick as boolean, correct as boolean | null);
    const picks = restore(svc, comp);
    expect(picks).toHaveLength(1);
    expect(picks[0]).toMatchObject({ text: TEXT, displayIndex: 1, highlight: true, showIcon: true, correct: pick === true && correct === true });
  });

  it('an unanswered question (idle) and a failed check still restore nothing', () => {
    for (const phase of ['idle', 'error']) {
      const { svc, comp } = build(phase, false, null);
      expect(restore(svc, comp)).toEqual([]);
    }
  });

  it('an incomplete verdict holding a correct pick is still not restored as a single-answer pick', () => {
    const { svc, comp } = build('incomplete', true, null);
    expect(restore(svc, comp)).toEqual([]);
  });
});
