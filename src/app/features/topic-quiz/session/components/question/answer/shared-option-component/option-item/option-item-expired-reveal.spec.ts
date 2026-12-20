import { OptionItemComponent } from './option-item.component';

/**
 * An EXPIRED question (the authoritative verdict's phase is 'expired') keeps its expiry reveal wherever it is shown (live, after a refresh, on Next / Previous):
 * every authorized correct option is green with a check, the player's own wrong picks are red with a cross, every other option stays neutral. The source is the verdict, not the
 * binding stamp (which is not trusted on a revisit). A question that has not expired keeps its existing rules.
 */
type Phase = 'expired' | 'resolved' | 'idle';

function make(
  optionText: string,
  opts: { phase: Phase; correct: string[]; own?: Record<string, boolean> }
) {
  const c = Object.create(OptionItemComponent.prototype) as any;
  c.binding = () => ({ option: { text: optionText }, cssClasses: { 'locked-option': true }, optionIcon: '' });
  c.feedbackPolicy = { isDeferred: () => false };
  c.currentQuestionIndex = () => 0;
  c.resolveQuestionIndex = () => 0;
  c._userHasClicked = false;
  c.quizService = {
    quizId: 'quiz',
    currentQuestionIndex: 0,
    getQuestionsInDisplayOrder: () => [{ questionText: 'Question one?' }],
    questions: [{ questionText: 'Question one?' }]
  };
  c.verdicts = {
    verdictFor: () => ({ phase: opts.phase, correctOptionTexts: opts.correct, selectedVerdicts: new Map() }),
    verdictForOption: (_q: string, _t: string, text: string) => opts.own?.[text] ?? null
  };
  c.questionResolution = {
    resolveQuestionState: () => ({
      fullyResolvedCorrect: false,
      fullyResolvedWrong: true,
      revealedCorrectOptionTexts: new Set<string>(),
      selectedVerdicts: new Map<string, boolean>(),
      earlierPickVerdicts: new Map<string, boolean>(),
      isMultiAnswer: false
    }),
    isEarlierWrongSinglePick: () => false
  };
  c.selectedOptionService = { hasRevisitDisplay: () => false };
  c.timerState = { isStamped: () => false, isStampedCorrect: () => false }; // a revisit: the stamp is NOT trusted
  return c;
}
const on = (o: Record<string, boolean>) => Object.entries(o).filter(([, v]) => v).map(([k]) => k).sort();

describe('OptionItemComponent: the expiry reveal comes from the authorized verdict (stamp not trusted)', () => {
  const single = { phase: 'expired' as Phase, correct: ['Alpha'], own: { Beta: false } }; // picked Beta (wrong), Alpha is the answer

  it('single answer, wrong pick: the correct option is green with a check, even though it was never clicked', () => {
    const c = make('Alpha', single);
    expect(on(c.getOptionClasses())).toEqual(['correct-option', 'locked-option']);
    expect(c.getOptionIcon()).toBe('check');
  });

  it('single answer, wrong pick: the pick stays red with a cross and selected', () => {
    const c = make('Beta', single);
    expect(on(c.getOptionClasses())).toEqual(['highlighted', 'incorrect-option', 'locked-option', 'selected', 'selected-option']);
    expect(c.getOptionIcon()).toBe('close');
  });

  it('single answer, wrong pick: an unselected incorrect option stays neutral', () => {
    const c = make('Gamma', single);
    expect(on(c.getOptionClasses())).toEqual(['locked-option']);
  });

  it('unanswered at expiry: the correct option is green, nothing is red or selected', () => {
    const base = { phase: 'expired' as Phase, correct: ['Alpha'] };
    expect(on(make('Alpha', base).getOptionClasses())).toEqual(['correct-option', 'locked-option']);
    expect(on(make('Beta', base).getOptionClasses())).toEqual(['locked-option']);
  });

  it('multiple answer, partial at expiry: EVERY authorized correct option is green (picked or not); a wrong pick is red; the rest neutral', () => {
    const multi = { phase: 'expired' as Phase, correct: ['A', 'B', 'C'], own: { A: true, D: false } };
    expect(on(make('A', multi).getOptionClasses())).toEqual(['correct-option', 'highlighted', 'locked-option', 'selected', 'selected-option']); // picked, correct
    expect(on(make('B', multi).getOptionClasses())).toEqual(['correct-option', 'locked-option']); // missed correct: still revealed
    expect(on(make('C', multi).getOptionClasses())).toEqual(['correct-option', 'locked-option']);
    expect(on(make('D', multi).getOptionClasses())).toContain('incorrect-option'); // picked wrong
    expect(on(make('E', multi).getOptionClasses())).toEqual(['locked-option']); // unselected incorrect
  });

  it('a question that has NOT expired is untouched: no reveal of an unselected correct option', () => {
    for (const phase of ['resolved', 'idle'] as Phase[]) {
      const c = make('Alpha', { phase, correct: ['Alpha'] });
      // the revisit logic's own rules apply (here it clears the unclicked option of a wrong question), never the expiry reveal
      expect(c.getOptionClasses()['correct-option']).toBeFalsy();
    }
  });
});
