import { SharedOptionBindingService } from './shared-option-binding.service';

/**
 * Selections rebuilt from the persisted earned verdict after a page refresh (the pre-load reset leaves nothing else to restore):
 * a perfect question, a question resolved with a wrong pick (mixed answers), and a partially answered question. Each pick keeps the
 * server's own judgment; a mixed question is flagged so it is never classified as perfect.
 */
const QIDX = 2;
const option = (text: string): any => ({ option: { text, optionId: text } });

function rebuild(
  verdict: Record<string, unknown> | null,
  opts: { multi?: boolean; revisitDisplay?: boolean; comp?: any } = {}
): any[] {
  const fake: any = {
    quizService: {
      quizId: 'q',
      getQuestionsInDisplayOrder: () =>
        Array.from({ length: 5 }, (_, i) => ({ questionText: `Q${i}` }))
    },
    verdicts: { verdictFor: () => verdict },
    questionResolution: {
      resolveQuestionState: () => ({ isMultiAnswer: opts.multi !== false })
    },
    selectedOptionService: {
      hasRevisitDisplay: () => !!opts.revisitDisplay,
      getRevisitDisplayTexts: () => undefined
    },
    revisitSnapshotIsThesePicks: (SharedOptionBindingService.prototype as any)
      .revisitSnapshotIsThesePicks,
    singleAnswerSelectionFromVerdict: (
      SharedOptionBindingService.prototype as any
    ).singleAnswerSelectionFromVerdict
  };
  const comp = opts.comp ?? {
    optionBindings: () => ['a', 'b', 'c', 'd'].map(option)
  };
  return (
    SharedOptionBindingService.prototype as any
  ).selectionsFromEarnedVerdict.call(fake, QIDX, comp);
}

const verdict = (
  phase: string,
  picks: Array<[string, boolean]>,
  extra: Record<string, unknown> = {}
) => ({
  phase,
  isResolvedCorrect: phase === 'resolved' ? true : null,
  remainingCorrectCount: 0,
  selectedVerdicts: new Map(picks),
  ...extra
});

describe('selections rebuilt from the earned verdict', () => {
  it('all correct: every pick is correct and the question is not flagged as having a wrong pick', () => {
    const r = rebuild(
      verdict('resolved', [
        ['a', true],
        ['b', true],
        ['c', true]
      ])
    );
    expect(r.map((x) => x.correct)).toEqual([true, true, true]);
    expect(r.every((x) => x._hasWrongPick === false)).toBe(true);
    expect(r.every((x) => x._restorePartial === false)).toBe(true);
  });

  it('correct, wrong, correct, correct: all picks kept, each with its own judgment, flagged as mixed (never perfect)', () => {
    const r = rebuild(
      verdict('resolved', [
        ['a', true],
        ['b', false],
        ['c', true],
        ['d', true]
      ])
    );
    expect(r).toHaveLength(4);
    expect(r.find((x) => x.text === 'b').correct).toBe(false);
    expect(r.filter((x) => x.correct)).toHaveLength(3);
    expect(r.every((x) => x._hasWrongPick === true)).toBe(true);
    expect(r[r.length - 1].correct).toBe(true); // the message record is a correct pick
  });

  it('wrong pick first, then the correct ones: same picks, flagged as mixed', () => {
    const r = rebuild(
      verdict('resolved', [
        ['b', false],
        ['a', true],
        ['c', true],
        ['d', true]
      ])
    );
    expect(r).toHaveLength(4);
    expect(r.every((x) => x._hasWrongPick === true)).toBe(true);
  });

  it("partially answered: the picks keep the player's own order (the last pick is the last click)", () => {
    const r = rebuild(
      verdict('incomplete', [
        ['a', true],
        ['b', false]
      ])
    );
    expect(r.map((x) => x.text)).toEqual(['a', 'b']);
    expect(r.every((x) => x._restorePartial === true)).toBe(true);
    expect(r[r.length - 1].correct).toBe(false);
  });

  it('partially answered, all picks correct', () => {
    const r = rebuild(
      verdict('incomplete', [
        ['a', true],
        ['c', true]
      ])
    );
    expect(r.map((x) => x.correct)).toEqual([true, true]);
    expect(r.every((x) => x._hasWrongPick === false)).toBe(true);
  });

  it('a partial question that an ordinary revisit already remembers is left to that path', () => {
    expect(
      rebuild(verdict('incomplete', [['a', true]]), { revisitDisplay: true })
    ).toEqual([]);
  });

  it('unresolved, errored or absent verdicts rebuild nothing', () => {
    expect(rebuild(verdict('checking', [['a', true]]))).toEqual([]);
    expect(rebuild(verdict('error', [['a', true]]))).toEqual([]);
    expect(rebuild(null)).toEqual([]);
  });

  it('a resolved-incorrect verdict rebuilds nothing', () => {
    expect(
      rebuild({
        ...verdict('resolved', [['a', false]]),
        isResolvedCorrect: false
      })
    ).toEqual([]);
  });
});

describe('selection message after a partial question is restored', () => {
  const refresh = (comp: any, qIndex = 6) => {
    const emitFromClick = jest.fn();
    const setOptionsSnapshot = jest.fn();
    const fake: any = {
      selectionMessageService: { emitFromClick, setOptionsSnapshot },
      quizService: { totalQuestions: () => 8 }
    };
    (SharedOptionBindingService.prototype as any).refreshSelectionMessage.call(
      fake,
      comp,
      qIndex
    );
    return { emitFromClick, setOptionsSnapshot };
  };

  it('asks the existing selection-message logic for the message, as a click does (instead of leaving the fresh-question prompt)', () => {
    const options = [{ text: 'a', selected: true }, { text: 'b' }];
    const { emitFromClick, setOptionsSnapshot } = refresh({
      optionsToDisplay: options,
      currentQuestion: () => ({ type: 'multiple' })
    });
    expect(setOptionsSnapshot).toHaveBeenCalledWith(options);
    expect(emitFromClick).toHaveBeenCalledWith(
      expect.objectContaining({
        index: 6,
        totalQuestions: 8,
        canonicalOptions: options
      })
    );
  });

  it('does nothing without options, and never throws', () => {
    expect(
      refresh({ optionsToDisplay: [] }).emitFromClick
    ).not.toHaveBeenCalled();
    expect(() => refresh({ optionsToDisplay: null })).not.toThrow();
  });
});

describe('a partial question and the revisit snapshot the restore seeds', () => {
  const run = (snapshot: string[] | undefined) => {
    const fake: any = {
      quizService: {
        quizId: 'q',
        getQuestionsInDisplayOrder: () =>
          Array.from({ length: 5 }, (_, i) => ({ questionText: `Q${i}` }))
      },
      verdicts: {
        verdictFor: () => ({
          phase: 'incomplete',
          isResolvedCorrect: null,
          remainingCorrectCount: 1,
          selectedVerdicts: new Map([
            ['a', true],
            ['b', true]
          ])
        })
      },
      questionResolution: {
        resolveQuestionState: () => ({ isMultiAnswer: true })
      },
      selectedOptionService: {
        hasRevisitDisplay: () => snapshot !== undefined,
        getRevisitDisplayTexts: () => (snapshot ? new Set(snapshot) : undefined)
      },
      revisitSnapshotIsThesePicks: (SharedOptionBindingService.prototype as any)
        .revisitSnapshotIsThesePicks
    };
    return (
      SharedOptionBindingService.prototype as any
    ).selectionsFromEarnedVerdict.call(fake, 2, {
      optionBindings: () =>
        ['a', 'b', 'c'].map((text) => ({ option: { text } }))
    });
  };

  it('rebuilds when there is no snapshot (a fresh refresh)', () => {
    expect(run(undefined)).toHaveLength(2);
  });

  it('rebuilds again when the snapshot is exactly the picks the restore seeded (a later repaint is not blocked)', () => {
    expect(run(['a', 'b'])).toHaveLength(2);
  });

  it("leaves it to the revisit path when the snapshot is a revisit's own record (different picks)", () => {
    expect(run(['a'])).toEqual([]);
  });
});

describe('single-answer questions rebuilt from the earned verdict', () => {
  const single = (
    verdict: Record<string, unknown> | null,
    comp: any = {
      optionBindings: () => ['a', 'b', 'c', 'd'].map(option)
    }
  ): any[] => rebuild(verdict, { multi: false, comp });

  const resolvedWrong = {
    phase: 'resolved',
    isResolvedCorrect: false,
    remainingCorrectCount: 0,
    selectedVerdicts: new Map([['b', false]])
  };
  const resolvedRight = {
    phase: 'resolved',
    isResolvedCorrect: true,
    remainingCorrectCount: 0,
    selectedVerdicts: new Map([['c', true]])
  };

  it('a wrong pick is rebuilt as an incorrect, selected record that leaves the question open (flagged for the retry restore)', () => {
    const r = single(resolvedWrong);
    expect(r).toHaveLength(1);
    expect(r[0]).toEqual(
      expect.objectContaining({
        text: 'b',
        selected: true,
        correct: false,
        displayIndex: 1,
        _fromEarnedVerdict: true,
        _restoreSingleWrong: true,
        _hasWrongPick: true
      })
    );
  });

  it('a correct pick is rebuilt as a correct record that is NOT flagged as a wrong pick', () => {
    const r = single(resolvedRight);
    expect(r).toHaveLength(1);
    expect(r[0]).toEqual(
      expect.objectContaining({
        text: 'c',
        correct: true,
        displayIndex: 2,
        _restoreSingleWrong: false,
        _hasWrongPick: false
      })
    );
  });

  it('rebuilds nothing when the options are not built yet, or for an unresolved / expired / pick-less verdict', () => {
    expect(single(resolvedWrong, { optionBindings: () => [] })).toEqual([]);
    // TODO #81: an EXPIRED question that holds a judged pick keeps it (flagged _restoreExpired, never the open retry); with nothing judged it restores nothing.
    const expiredPick = single({ ...resolvedWrong, phase: 'expired', isResolvedCorrect: null });
    expect(expiredPick).toHaveLength(1);
    expect(expiredPick[0]).toMatchObject({ _restoreExpired: true, _restoreSingleWrong: false });
    expect(
      single({ ...resolvedWrong, phase: 'expired', isResolvedCorrect: null, selectedVerdicts: new Map() })
    ).toEqual([]);
    // TODO #76 follow-up: a pending re-check (`checking`) keeps the pick it already judged restored, so the restored colours do not wait for the reply; with nothing judged it
    // still rebuilds nothing (see the pick-less case below).
    expect(single({ ...resolvedWrong, phase: 'checking' })).toHaveLength(1);
    expect(
      single({ ...resolvedWrong, phase: 'checking', selectedVerdicts: new Map() })
    ).toEqual([]);
    expect(single({ ...resolvedWrong, selectedVerdicts: new Map() })).toEqual(
      []
    );
    expect(single(null)).toEqual([]);
  });

  it('a resolved wrong verdict is still NOT rebuilt for a multi-answer question', () => {
    expect(
      rebuild({ ...resolvedWrong, isResolvedCorrect: false }, { multi: true })
    ).toEqual([]);
  });
});

describe('a multi-answer question that EXPIRED keeps the picks the player made (TODO #81)', () => {
  const expired = { phase: 'expired', isResolvedCorrect: null, selectedVerdicts: new Map([['good', true], ['bad', false]]), selectedOptionTexts: [] };

  it('every judged pick is rebuilt, each with its own judgment, flagged _restoreExpired', () => {
    const picks = rebuild(expired, { multi: true });
    expect(picks.map((p) => p.text).sort()).toEqual(['bad', 'good']);
    expect(picks.every((p) => p._restoreExpired === true)).toBe(true);
    expect(picks.find((p) => p.text === 'good')!.correct).toBe(true);
    expect(picks.find((p) => p.text === 'bad')!.correct).toBe(false);
  });

  it('an expired multi-answer question with no pick rebuilds nothing', () => {
    expect(rebuild({ ...expired, selectedVerdicts: new Map() }, { multi: true })).toEqual([]);
  });
});
