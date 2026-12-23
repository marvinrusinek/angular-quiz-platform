import { OptionBindings } from '@features/topic-quiz/session/models/OptionBindings.model';

import { selectedTextsForSubmission } from './shared-option-selection';

const b = (
  text: string,
  over: { isSelected?: boolean; selected?: boolean; highlight?: boolean } = {},
  revealed = false
): OptionBindings =>
  ({
    isSelected: over.isSelected ?? false,
    _autoRevealedCorrect: revealed,
    option: {
      text,
      selected: over.selected ?? false,
      highlight: over.highlight ?? false,
      _autoRevealedCorrect: revealed
    }
  }) as unknown as OptionBindings;

const picked = (text: string) =>
  b(text, { isSelected: true, selected: true, highlight: true });

describe('selectedTextsForSubmission', () => {
  it('counts a selection, and a highlight-only earlier pick', () => {
    expect(
      selectedTextsForSubmission(
        [b('old', { highlight: true }), picked('new'), b('idle')],
        null,
        undefined
      )
    ).toEqual(['old', 'new']);
  });

  it('does not count a revealed option, unless the user also selected it', () => {
    expect(
      selectedTextsForSubmission(
        [b('shown', { highlight: true }, true), picked('mine')],
        true,
        undefined
      )
    ).toEqual(['mine']);
    expect(
      selectedTextsForSubmission(
        [b('both', { isSelected: true, selected: true }, true)],
        true,
        undefined
      )
    ).toEqual(['both']);
  });

  it('single-answer: the explicit pick wins, and only the newest is kept', () => {
    expect(
      selectedTextsForSubmission(
        [b('left', { highlight: true }), picked('a'), picked('b')],
        false,
        new Set(['before'])
      )
    ).toEqual(['b']);
  });

  it('single-answer with no explicit pick keeps the newest highlighted one', () => {
    expect(
      selectedTextsForSubmission(
        [b('x', { highlight: true }), b('y', { highlight: true })],
        false,
        undefined
      )
    ).toEqual(['y']);
  });

  it('multi-answer and undeclared: picks first, then the snapshot', () => {
    for (const declared of [true, null]) {
      expect(
        selectedTextsForSubmission([picked('a')], declared, new Set(['z']))
      ).toEqual(['a', 'z']);
    }
  });

  it('ignores bindings without text, and returns [] for no bindings', () => {
    expect(
      selectedTextsForSubmission([picked(''), picked('ok')], null, null)
    ).toEqual(['ok']);
    expect(selectedTextsForSubmission([], false, undefined)).toEqual([]);
  });
});
