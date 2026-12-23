import { signal } from '@angular/core';

import { QuestionType } from '@shared/models';

import { OptionUiSyncEffectsService } from '@features/topic-quiz/session/services/shared-option/option-ui-sync-effects.service';

import { SharedOptionComponent } from './shared-option.component';

/**
 * WHAT THE APP TELLS THE SERVER THE USER SELECTED.
 *
 * `syncUiSelectedTexts` publishes the current question's selected option texts,
 * and that set is what `submitToVerdictService` sends to POST /check. So this
 * function decides the CONTENT OF THE USER'S ANSWER, not just a highlight.
 *
 * It used to count any option carrying `option.highlight`. Auto-reveal — the
 * all-incorrects-exhausted path — paints the correct options with `highlight`
 * while deliberately leaving `selected`/`isSelected` on the clicked option
 * only. So revealing the answers to the user also SUBMITTED them as the user's
 * answer, and the backend correctly returned `resolved` for a question nobody
 * had answered.
 *
 * Measured on DI Q3 (3 correct, 1 wrong):
 *
 *     clicked: the single wrong option
 *     submitted BEFORE: [wrong, correct, correct, correct] -> resolved
 *     submitted AFTER:  [wrong]                            -> incomplete
 *
 * These tests drive the real publisher against a minimal host, because the
 * boundary being defended is this function's own logic.
 */

type Binding = {
  isSelected?: boolean;
  _autoRevealedCorrect?: boolean;
  option: {
    text: string;
    selected?: boolean;
    highlight?: boolean;
    showIcon?: boolean;
    _autoRevealedCorrect?: boolean;
  };
};

/** Invoke the real method with a minimal host and capture what it publishes. */
function publish(
  bindings: Binding[],
  revisitSnapshot?: ReadonlySet<string>
): string[] {
  let captured: string[] = [];
  const host = {
    getActiveQuestionIndex: () => 2,
    optionBindings: () => bindings,
    // S6k: syncUiSelectedTexts() only publishes when bindings were built for
    // the CURRENTLY active question — matching getActiveQuestionIndex() here
    // is what lets these tests reach the publishing logic under test.
    optionBindingsQuestionIndex: () => 2,
    selectedOptionService: {
      getRevisitDisplayTexts: () => revisitSnapshot,
      setUiSelectedTextsForQuestion: (_i: number, texts: string[]) => {
        captured = [...texts];
      }
    }
  };
  (SharedOptionComponent.prototype as any).syncUiSelectedTexts.call(host);
  return captured;
}

/** Exactly what applyAutoRevealBindings produces: clicked=wrong, 3 revealed. */
function afterAutoReveal(): Binding[] {
  return [
    {
      isSelected: false,
      _autoRevealedCorrect: true,
      option: {
        text: 'DI is a technique',
        selected: false,
        highlight: true,
        showIcon: true,
        _autoRevealedCorrect: true
      }
    },
    {
      isSelected: true,
      _autoRevealedCorrect: false,
      option: {
        text: 'DI always leads to perf gains',
        selected: true,
        highlight: true,
        showIcon: true
      }
    },
    {
      isSelected: false,
      _autoRevealedCorrect: true,
      option: {
        text: 'DI helps reduce coupling',
        selected: false,
        highlight: true,
        showIcon: true,
        _autoRevealedCorrect: true
      }
    },
    {
      isSelected: false,
      _autoRevealedCorrect: true,
      option: {
        text: 'DI makes mocking easy',
        selected: false,
        highlight: true,
        showIcon: true,
        _autoRevealedCorrect: true
      }
    }
  ];
}

describe('auto-revealed options are not part of the user answer', () => {
  it('submits ONLY the option the user clicked', () => {
    expect(publish(afterAutoReveal())).toEqual([
      'DI always leads to perf gains'
    ]);
  });

  it('excludes every revealed correct option', () => {
    const submitted = publish(afterAutoReveal());

    for (const revealed of [
      'DI is a technique',
      'DI helps reduce coupling',
      'DI makes mocking easy'
    ]) {
      expect(submitted).not.toContain(revealed);
    }
  });

  it('is not fooled when only the option carries the reveal flag', () => {
    // The binding-level and option-level flags are written together, but the
    // set is the user's answer — either marker must be enough to exclude it.
    const bindings = afterAutoReveal().map((b) => ({
      ...b,
      _autoRevealedCorrect: false
    }));

    expect(publish(bindings)).toEqual(['DI always leads to perf gains']);
  });
});

describe('genuine user selections still submit', () => {
  it('submits a normally selected option', () => {
    const submitted = publish([
      {
        isSelected: true,
        option: { text: 'map', selected: true, highlight: true }
      },
      {
        isSelected: false,
        option: { text: 'Subject', selected: false, highlight: false }
      }
    ]);

    expect(submitted).toEqual(['map']);
  });

  it('submits every option of a genuinely completed multi-answer question', () => {
    const submitted = publish([
      {
        isSelected: true,
        option: { text: 'map', selected: true, highlight: true }
      },
      {
        isSelected: false,
        option: { text: 'Subject', selected: false, highlight: false }
      },
      {
        isSelected: true,
        option: { text: 'filter', selected: true, highlight: true }
      }
    ]);

    expect(submitted).toEqual(['map', 'filter']);
  });

  it('keeps an earlier pick that only carries `highlight` after a binding rebuild', () => {
    // A previously-clicked WRONG option keeps highlight but is not revealed;
    // dropping it would under-report the user's answer.
    const submitted = publish([
      {
        isSelected: false,
        option: {
          text: 'Subject',
          selected: false,
          highlight: true,
          showIcon: true
        }
      },
      {
        isSelected: true,
        option: { text: 'map', selected: true, highlight: true }
      }
    ]);

    expect(submitted).toEqual(['Subject', 'map']);
  });

  it('still submits a correct option the USER picked, even once revealed', () => {
    // Clicked AND revealed: `selected` is true, so it is a real answer.
    const submitted = publish([
      {
        isSelected: true,
        _autoRevealedCorrect: true,
        option: {
          text: 'map',
          selected: true,
          highlight: true,
          _autoRevealedCorrect: true
        }
      }
    ]);

    expect(submitted).toEqual(['map']);
  });
});

describe('the revisit snapshot carries real prior picks', () => {
  it('unions the first-visit selections', () => {
    const submitted = publish(
      [
        {
          isSelected: true,
          option: { text: 'map', selected: true, highlight: true }
        }
      ],
      new Set(['filter'])
    );

    expect(submitted).toContain('map');
    expect(submitted).toContain('filter');
  });

  it('does not resurrect revealed options through a rebuild after revisit', () => {
    const submitted = publish(afterAutoReveal(), new Set<string>());

    expect(submitted).toEqual(['DI always leads to perf gains']);
  });
});

/**
 * The guards, the single-answer rule and the failure path around the
 * publisher. Characterized before the selection logic moved out of the
 * component, so the same expectations hold on both sides of that move.
 */
describe('syncUiSelectedTexts: what is published, and when', () => {
  const sel = (text: string, over: Partial<Binding['option']> = {}): Binding => ({
    isSelected: true,
    option: { text, selected: true, highlight: true, ...over }
  });
  const leftover = (text: string): Binding => ({
    isSelected: false,
    option: { text, selected: false, highlight: true }
  });
  const idle = (text: string): Binding => ({
    isSelected: false,
    option: { text, selected: false, highlight: false }
  });

  /** Runs the real method; `published` is null when nothing was published. */
  function run(
    bindings: Binding[],
    opts: {
      type?: QuestionType;
      active?: number;
      stampedFor?: number | null;
      snapshot?: ReadonlySet<string>;
      snapshotThrows?: boolean;
    } = {}
  ) {
    const calls: Array<[number, string[]]> = [];
    const host = {
      getActiveQuestionIndex: () => ('active' in opts ? opts.active : 2),
      optionBindings: () => bindings,
      optionBindingsQuestionIndex: () =>
        opts.stampedFor === undefined ? 2 : opts.stampedFor,
      getQuestionAtDisplayIndex: () =>
        opts.type === undefined ? null : { type: opts.type },
      selectedOptionService: {
        getRevisitDisplayTexts: () => {
          if (opts.snapshotThrows) throw new Error('boom');
          return opts.snapshot;
        },
        setUiSelectedTextsForQuestion: (i: number, texts: string[]) => {
          calls.push([i, [...texts]]);
        }
      }
    };
    (SharedOptionComponent.prototype as any).syncUiSelectedTexts.call(host);
    return calls;
  }

  it('publishes under the active question index', () => {
    expect(run([sel('a')])).toEqual([[2, ['a']]]);
  });

  it('publishes nothing until the bindings were built for THIS question', () => {
    expect(run([sel('a')], { stampedFor: 1 })).toEqual([]);
    expect(run([sel('a')], { stampedFor: null })).toEqual([]);
  });

  it('publishes nothing without a usable active question index', () => {
    expect(run([sel('a')], { active: -1, stampedFor: -1 })).toEqual([]);
    expect(run([sel('a')], { active: null as never, stampedFor: 2 })).toEqual([]);
  });

  it('skips bindings that have no option text', () => {
    expect(run([sel(''), { isSelected: true, option: undefined as never }, sel('b')]))
      .toEqual([[2, ['b']]]);
  });

  it('publishes an empty selection when nothing is selected', () => {
    expect(run([idle('a'), idle('b')])).toEqual([[2, []]]);
  });

  describe('a declared single-answer or true/false question has ONE selection', () => {
    for (const type of [QuestionType.SingleAnswer, QuestionType.TrueFalse]) {
      it(`${type}: an explicit pick beats a highlight-only leftover, and only the newest is kept`, () => {
        expect(run([leftover('first'), sel('second')], { type })).toEqual([
          [2, ['second']]
        ]);
        expect(run([sel('x'), sel('y')], { type })).toEqual([[2, ['y']]]);
      });
    }

    it('with no explicit pick, falls back to the newest highlighted option', () => {
      expect(
        run([leftover('a'), leftover('b')], { type: QuestionType.SingleAnswer })
      ).toEqual([[2, ['b']]]);
    });

    it('never adds the revisit snapshot', () => {
      expect(
        run([sel('now')], {
          type: QuestionType.SingleAnswer,
          snapshot: new Set(['before'])
        })
      ).toEqual([[2, ['now']]]);
    });

    it('with nothing selected publishes an empty set', () => {
      expect(
        run([idle('a')], {
          type: QuestionType.SingleAnswer,
          snapshot: new Set(['before'])
        })
      ).toEqual([[2, []]]);
    });
  });

  describe('a multi-answer or undeclared question keeps every pick plus the snapshot', () => {
    for (const type of [QuestionType.MultipleAnswer, undefined]) {
      it(`${type ?? 'undeclared'}: live picks first, then the first-visit snapshot, not de-duplicated`, () => {
        expect(
          run([sel('a'), idle('b'), sel('c')], {
            type,
            snapshot: new Set(['a', 'z'])
          })
        ).toEqual([[2, ['a', 'c', 'a', 'z']]]);
      });
    }

    it('an undeclared type is never treated as single', () => {
      expect(run([sel('a'), sel('b')])).toEqual([[2, ['a', 'b']]]);
    });
  });

  /**
   * PREVIOUS-NAVIGATION /check 400. Going Q1 -> Q2 -> Q1 -> Q2, the bindings
   * shown for Q1 were installed without re-stamping optionBindingsQuestionIndex,
   * so it still read "Q2" (an earlier visit). When Next then made Q2 the active
   * question, the guard saw stamp === active and published Q1's selection under
   * Q2's identity: POST /check { Q2 text, [Q1 option] }, which the backend (rightly)
   * rejects with 400 "Invalid submission". The bindings must be shown to belong to
   * the question before they are published for it.
   */
  describe('bindings that belong to a different question', () => {
    const q2 = (type?: QuestionType) =>
      ({
        type,
        options: [{ text: 'integer' }, { text: 'number' }, { text: 'string' }]
      }) as never;

    function runWith(bindings: Binding[], question: unknown) {
      const calls: Array<[number, string[]]> = [];
      const host = {
        getActiveQuestionIndex: () => 1,
        optionBindings: () => bindings,
        optionBindingsQuestionIndex: () => 1, // stale stamp from the earlier Q2 visit
        getQuestionAtDisplayIndex: () => question,
        selectedOptionService: {
          getRevisitDisplayTexts: () => undefined,
          setUiSelectedTextsForQuestion: (i: number, texts: string[]) => {
            calls.push([i, [...texts]]);
          }
        }
      };
      (SharedOptionComponent.prototype as any).syncUiSelectedTexts.call(host);
      return calls;
    }

    it("never publishes another question's selection under this question", () => {
      expect(runWith([sel(':')], q2())).toEqual([]);
    });

    it('publishes normally when the bindings are its own options', () => {
      expect(runWith([sel('number'), idle('integer')], q2())).toEqual([
        [1, ['number']]
      ]);
    });

    it('matches option text case- and space-insensitively', () => {
      expect(runWith([sel('  Number ')], q2())).toEqual([[1, ['  Number ']]]);
    });

    it('with no resolvable question, keeps the existing behaviour', () => {
      expect(runWith([sel(':')], null)).toEqual([[1, [':']]]);
    });
  });

  it('a failing read is swallowed and nothing is published', () => {
    expect(() => run([sel('a')], { snapshotThrows: true })).not.toThrow();
    expect(run([sel('a')], { snapshotThrows: true })).toEqual([]);
  });
});

/**
 * OWNERSHIP COMES FROM THE BINDINGS' SOURCE.
 *
 * Bindings pushed by the parent are stamped with the question they were BUILT
 * for (their source), not with whichever question is active when they arrive.
 * Two questions with identical option texts (True/False) cannot be told apart
 * by content, so this is what keeps Q1's selection from being published under
 * Q2 after Previous then Next.
 */
describe('bindings pushed by the parent carry their source question', () => {
  const trueFalse = (picked: 'True' | 'False' | null): Binding[] =>
    ['True', 'False'].map((text) => ({
      isSelected: text === picked,
      option: { text, selected: text === picked, highlight: text === picked }
    }));

  const question = {
    type: QuestionType.TrueFalse,
    options: [{ text: 'True' }, { text: 'False' }]
  };

  /** One SOC host whose state is shared by the install step and the sync step. */
  function makeHost(
    pushed: Binding[],
    owner: number | null | undefined,
    stamp: number | null,
    active: number
  ) {
    const calls: Array<[number, string[]]> = [];
    const host: any = {
      optionBindings: signal<Binding[]>([]),
      optionBindingsInput: () => pushed,
      optionBindingsOwnerInput: () => owner,
      optionBindingsQuestionIndex: signal<number | null>(stamp),
      getActiveQuestionIndex: () => active,
      getQuestionAtDisplayIndex: () => question,
      selectedOptionService: {
        getRevisitDisplayTexts: () => undefined,
        setUiSelectedTextsForQuestion: (i: number, texts: string[]) => {
          calls.push([i, [...texts]]);
        }
      }
    };
    return { host, calls };
  }
  const install = (host: unknown) =>
    (OptionUiSyncEffectsService.prototype as any).applyOptionBindingsSync.call(
      {},
      host
    );
  const sync = (host: unknown) =>
    (SharedOptionComponent.prototype as any).syncUiSelectedTexts.call(host);

  it('Q1 -> Q2 -> Q1 -> Q2 with IDENTICAL True/False options never publishes the Q1 pick for Q2', () => {
    // The earlier Q2 visit left the stamp at 1; Previous pushes Q1's bindings
    // (owner 0) while Q1 is active...
    const { host, calls } = makeHost(trueFalse('True'), 0, 1, 0);
    install(host);
    expect(host.optionBindingsQuestionIndex()).toBe(0);
    sync(host);
    expect(calls).toEqual([[0, ['True']]]); // Q1's own selection, under Q1

    // ...then Next makes Q2 active before Q2's bindings arrive.
    calls.length = 0;
    host.getActiveQuestionIndex = () => 1;
    sync(host);
    expect(calls).toEqual([]);

    // Q2's own bindings (owner 1) then publish under Q2.
    host.optionBindingsInput = () => trueFalse('False');
    host.optionBindingsOwnerInput = () => 1;
    install(host);
    sync(host);
    expect(calls).toEqual([[1, ['False']]]);
  });

  it('replacement bindings of UNKNOWN source clear the stamp, so a stale one cannot authorize them', () => {
    // Stale stamp 1 from an earlier Q2 visit; unknown-source Q1 bindings arrive
    // and then Q2 (identical True/False options) becomes active.
    for (const owner of [null, undefined]) {
      const { host, calls } = makeHost(trueFalse('True'), owner, 1, 0);
      install(host);
      expect(host.optionBindingsQuestionIndex()).toBeNull();

      host.getActiveQuestionIndex = () => 1;
      sync(host);
      expect(calls).toEqual([]);
    }
  });

  it('the same bindings array arriving again keeps its stamp, even with an unknown source', () => {
    const pushed = trueFalse('True');
    const { host } = makeHost(pushed, null, 0, 0);
    host.optionBindings.set(pushed);

    install(host);

    expect(host.optionBindingsQuestionIndex()).toBe(0);
  });

  it('installs the pushed bindings themselves', () => {
    const pushed = trueFalse('False');
    const { host } = makeHost(pushed, 2, null, 2);
    install(host);
    expect(host.optionBindings()).toBe(pushed);
    expect(host.optionBindingsQuestionIndex()).toBe(2);
  });
});
