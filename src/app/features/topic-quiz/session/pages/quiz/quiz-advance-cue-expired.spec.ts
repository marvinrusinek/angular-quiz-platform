import { QuizComponent } from './quiz.component';

/**
 * TODO #81: the existing Next / Show Results pulse (advanceCue) was ON only for a confirmed-correct answer. It now also marks an EXPIRED question (a normal timer expiry
 * and the expiry restored after a refresh): its way forward is open. The animation itself (style, speed, reduced motion) is untouched. It stays OFF for a wrong or partial
 * selection while the timer runs, for a verification error, and for a disabled button.
 */
describe('QuizComponent.advanceCue for an expired question (TODO #81)', () => {
  function build(o: { phase: string; correct?: boolean | null; timerExpired?: boolean; showNext?: boolean; nextEnabled?: boolean; showResults?: boolean; resultsEnabled?: boolean }) {
    const c = Object.create(QuizComponent.prototype) as any;
    c.currentVerdictState = () => ({ phase: o.phase, isResolvedCorrect: o.correct ?? null });
    c.currentQuestionTimerExpired = () => o.timerExpired ?? false;
    c.shouldShowNextButton = () => o.showNext ?? true;
    c.nextButtonEnabled = () => o.nextEnabled ?? true;
    Object.defineProperty(c, 'shouldShowResultsButton', { get: () => o.showResults ?? false });
    Object.defineProperty(c, 'resultsButtonEnabled', { get: () => o.resultsEnabled ?? false });
    return c.advanceCue() as boolean;
  }

  it('an EXPIRED question (live or restored after a refresh, single or multiple answer: the verdict is expired) pulses Next once it is enabled', () => {
    expect(build({ phase: 'expired', timerExpired: true })).toBe(true);
    expect(build({ phase: 'expired', timerExpired: false })).toBe(true); // restored after a refresh: no live timer expiry flag
  });

  it('an expired FINAL question pulses Show Results, once it is enabled', () => {
    expect(build({ phase: 'expired', showNext: false, showResults: true, resultsEnabled: true })).toBe(true);
    expect(build({ phase: 'expired', showNext: false, showResults: true, resultsEnabled: false })).toBe(false);
    expect(build({ phase: 'expired', showNext: false, showResults: false, resultsEnabled: true })).toBe(false);
  });

  it('a DISABLED Next never pulses', () => {
    expect(build({ phase: 'expired', nextEnabled: false })).toBe(false);
  });

  it.each([
    ['a partial selection while the timer is running', { phase: 'incomplete' }],
    ['a wrong pick while the timer is running (resolved, not correct)', { phase: 'resolved', correct: false }],
    ['a pending check', { phase: 'checking' }],
    ['a verification error', { phase: 'error' }],
    ['nothing answered', { phase: 'idle' }]
  ])('%s: no pulse', (_n, o) => {
    expect(build(o as any)).toBe(false);
  });

  it('the existing behaviour is unchanged: a confirmed-correct answer pulses, but not once the timer has expired on it', () => {
    expect(build({ phase: 'resolved', correct: true })).toBe(true);
    expect(build({ phase: 'resolved', correct: true, timerExpired: true })).toBe(false);
  });
});
