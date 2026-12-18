import { SharedOptionBindingService } from './shared-option-binding.service';

/**
 * REGRESSION: after a browser refresh a fully answered multiple-answer question showed no highlight, no checked boxes and no lock,
 * because the rehydrate found no saved selections (the refresh load clears them). The picks of a PERFECTLY answered MULTI-answer
 * question are rebuilt from the persisted earned verdict; nothing else is ever rebuilt that way.
 */
describe('SharedOptionBindingService — selections rebuilt from the earned verdict', () => {
  const QIDX = 6;
  const verdict = (over: Record<string, unknown> = {}) => ({
    phase: 'resolved',
    isResolvedCorrect: true,
    selectedVerdicts: new Map<string, boolean>([
      ['@Optional lets a dependency resolve to null', true],
      ['@SkipSelf starts at the parent', true],
      ['@Self restricts to this injector', true]
    ]),
    ...over
  });

  function rebuild(opts: {
    verdict: unknown;
    isMulti?: boolean;
    withBindings?: boolean;
  }) {
    const self: any = {
      singleAnswerSelectionFromVerdict: (
        SharedOptionBindingService.prototype as any
      ).singleAnswerSelectionFromVerdict,
      quizService: {
        quizId: 'quiz-1',
        getQuestionsInDisplayOrder: () =>
          Array.from({ length: 8 }, (_, i) => ({ questionText: `Q${i}` }))
      },
      verdicts: { verdictFor: jest.fn().mockReturnValue(opts.verdict) },
      questionResolution: {
        resolveQuestionState: jest
          .fn()
          .mockReturnValue({ isMultiAnswer: opts.isMulti !== false })
      }
    };
    const options = [
      { optionId: 11, text: '@Optional lets a dependency resolve to null' },
      { optionId: 12, text: '@SkipSelf starts at the parent' },
      { optionId: 13, text: '@Self restricts to this injector' },
      { optionId: 14, text: '@Host makes it available to every injector' }
    ];
    const comp =
      opts.withBindings === false
        ? undefined
        : { optionBindings: () => options.map((option) => ({ option })) };
    return (
      SharedOptionBindingService.prototype as any
    ).selectionsFromEarnedVerdict.call(self, QIDX, comp) as any[];
  }

  it('rebuilds one complete selected record per correct pick of a perfect multi-answer question', () => {
    const saved = rebuild({ verdict: verdict() });

    expect(saved.map((s) => s.text)).toEqual([
      '@Optional lets a dependency resolve to null',
      '@SkipSelf starts at the parent',
      '@Self restricts to this injector'
    ]);
    for (const [i, s] of saved.entries()) {
      expect(s).toEqual(
        expect.objectContaining({
          selected: true,
          highlight: true,
          showIcon: true,
          correct: true,
          questionIndex: QIDX,
          displayIndex: i, // matched to its real option
          optionId: 11 + i, // the real option's own fields
          _fromEarnedVerdict: true
        })
      );
    }
  });

  it('still rebuilds the picks when the option bindings are not available yet (no option fields to copy)', () => {
    const saved = rebuild({ verdict: verdict(), withBindings: false });
    expect(saved).toHaveLength(3);
    expect(
      saved.every((s) => s._fromEarnedVerdict === true && s.selected === true)
    ).toBe(true);
  });

  it('rebuilds nothing for a single-answer question that holds several picks (a single-answer verdict judges exactly one pick; its own rebuild is covered in earned-verdict-selections.spec.ts)', () => {
    expect(rebuild({ verdict: verdict(), isMulti: false })).toEqual([]);
  });

  it('rebuilds a resolved question that holds a wrong pick (mixed answers): every pick kept with its own judgment, flagged so it is never classified as perfect', () => {
    const picks = new Map<string, boolean>([
      ['@Optional lets a dependency resolve to null', true],
      ['@Host makes it available to every injector', false],
      ['@SkipSelf starts at the parent', true],
      ['@Self restricts to this injector', true]
    ]);
    const saved = rebuild({ verdict: verdict({ selectedVerdicts: picks }) });
    expect(saved).toHaveLength(4);
    expect(saved.every((s) => s._hasWrongPick === true)).toBe(true);
    expect(saved.find((s) => s.text.startsWith('@Host'))!.correct).toBe(false);
    expect(saved[saved.length - 1].correct).toBe(true);
  });

  it('rebuilds a partially answered question with the own pick order of the player', () => {
    const picks = new Map<string, boolean>([
      ['@Optional lets a dependency resolve to null', true],
      ['@Host makes it available to every injector', false]
    ]);
    const saved = rebuild({
      verdict: verdict({
        phase: 'incomplete',
        isResolvedCorrect: null,
        remainingCorrectCount: 2,
        selectedVerdicts: picks
      })
    });
    expect(saved.map((s) => s.correct)).toEqual([true, false]);
    expect(saved.every((s) => s._restorePartial === true)).toBe(true);
  });

  it('rebuilds nothing for an unresolved, expired, incorrect, pick-less or unknown question', () => {
    // TODO #81: an EXPIRED multi-answer question with judged picks IS rebuilt (flagged _restoreExpired); with no picks it rebuilds nothing.
    const expiredPicks = rebuild({
      verdict: verdict({ phase: 'expired', isResolvedCorrect: null })
    });
    expect(expiredPicks.length).toBeGreaterThan(0);
    expect(expiredPicks.every((s) => s._restoreExpired === true)).toBe(true);
    expect(
      rebuild({
        verdict: verdict({ phase: 'expired', isResolvedCorrect: null, selectedVerdicts: new Map() })
      })
    ).toEqual([]);
    expect(
      rebuild({
        verdict: verdict({ phase: 'checking', isResolvedCorrect: null })
      })
    ).toEqual([]);
    expect(rebuild({ verdict: verdict({ isResolvedCorrect: false }) })).toEqual(
      []
    );
    expect(
      rebuild({ verdict: verdict({ selectedVerdicts: new Map() }) })
    ).toEqual([]);
    expect(rebuild({ verdict: null })).toEqual([]);
  });
});
