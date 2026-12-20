import { OptionItemComponent } from './option-item.component';

/**
 * BUG (found in the #87 manual test, pre-existing): TypeScript Q1 (single answer). Pick a WRONG option, let the timer expire. The wrong pick stays red, the correct option gets
 * the check icon but NOT the green highlight.
 *
 * Why: at expiry the timeout stamp correctly puts `correct-option` on the correct option's binding and marks it stamped. But getOptionClasses() asks the REVISIT logic first, and
 * for a wrong single-answer question (`fullyResolvedWrong`) it clears the classes of every option the player has not clicked THIS session (`_userHasClicked` is per option):
 * exactly the correct option. A live expiry is a reveal, not a revisit (OptionItemTimerStateService.isStamped is true only for a LIVE expiry), so the revisit clearing must not apply.
 */
function make(opts: { stamped: boolean; clicked?: boolean; cssClasses: Record<string, boolean> }) {
  const c = Object.create(OptionItemComponent.prototype) as any;
  c.binding = () => ({
    option: { text: 'Opt' },
    cssClasses: opts.cssClasses,
    _timerExpiredStamped: opts.stamped,
    _timerExpiredStampedForIndex: 0
  });
  c._userHasClicked = opts.clicked ?? false;
  c.currentQuestionIndex = () => 0;
  c.feedbackPolicy = { isDeferred: () => false };
  c.resolveQuestionIndex = () => 0;
  c.questionResolution = {
    resolveQuestionState: () => ({
      fullyResolvedCorrect: false,
      fullyResolvedWrong: true, // a wrong single-answer pick sets the dot to "wrong"
      revealedCorrectOptionTexts: new Set<string>(),
      selectedVerdicts: new Map<string, boolean>(),
      earlierPickVerdicts: new Map<string, boolean>(),
      isMultiAnswer: false
    }),
    isEarlierWrongSinglePick: () => false
  };
  c.selectedOptionService = { hasRevisitDisplay: () => false };
  c.timerState = { isStamped: () => opts.stamped, isStampedCorrect: () => false };
  return c;
}
const on = (o: Record<string, boolean>) => Object.entries(o).filter(([, v]) => v).map(([k]) => k).sort();

describe('OptionItemComponent: a LIVE expiry after a wrong pick reveals the correct option', () => {
  it('the correct option (never clicked) keeps the correct-option class the expiry stamp gave it', () => {
    const c = make({ stamped: true, cssClasses: { 'correct-option': true, 'locked-option': true } });
    expect(on(c.getOptionClasses())).toEqual(['correct-option', 'locked-option']);
  });

  it('the wrong pick stays red', () => {
    const c = make({
      stamped: true,
      clicked: true,
      cssClasses: { 'incorrect-option': true, selected: true, 'selected-option': true, highlighted: true, 'locked-option': true }
    });
    expect(c.getOptionClasses()['incorrect-option']).toBe(true);
  });

  it('a REVISIT (the stamp is not trusted) still clears the unclicked option: a revisit is not a reveal', () => {
    const c = make({ stamped: false, cssClasses: { 'correct-option': true, 'locked-option': true } });
    expect(c.getOptionClasses()['correct-option']).toBeFalsy();
  });
});
