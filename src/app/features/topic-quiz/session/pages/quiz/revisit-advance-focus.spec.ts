import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  RevisitAdvanceFocusInput,
  shouldFocusAdvanceOnRevisit
} from './revisit-advance-focus';

/**
 * Topic Quiz: coming BACK to a resolved question puts focus on the button that moves on (Next, or Show Results on the final
 * question). The rule is pure, so Previous, keyboard navigation and the question dots (all of which arrive the same way: the arrival
 * focus on the header logo, then the arrival announcement) are covered by the same cases; an unresolved question never gets it.
 */
const ELIGIBLE: RevisitAdvanceFocusInput = {
  arrived: true,
  arrivalAnnouncementBaseline: 4,
  announced: 5, // the arrival announcement has been delivered
  alreadyFocusedThisArrival: false,
  phase: 'resolved',
  isResolvedCorrect: true,
  answeredThisVisit: false,
  liveTimerExpiry: false,
  destinationEnabled: true
};
const rule = (over: Partial<RevisitAdvanceFocusInput> = {}): boolean =>
  shouldFocusAdvanceOnRevisit({ ...ELIGIBLE, ...over });

describe('revisiting a resolved question focuses Next / Show Results', () => {
  describe('which questions qualify (the backend verdict decides)', () => {
    it('a previously CORRECTLY answered question qualifies', () => {
      expect(rule()).toBe(true);
    });

    it('a previously TIMED-OUT question (the backend `expired` verdict) qualifies', () => {
      expect(rule({ phase: 'expired', isResolvedCorrect: null })).toBe(true);
      expect(rule({ phase: 'expired', isResolvedCorrect: false })).toBe(true);
    });

    it.each([
      ['idle (unanswered)', 'idle', null],
      ['a check in flight', 'checking', null],
      ['a partial multi-answer attempt', 'incomplete', false],
      ['a check that failed', 'error', null],
      ['a resolved WRONG answer', 'resolved', false],
      ['no verdict at all', undefined, undefined]
    ] as const)('does NOT qualify: %s', (_label, phase, correct) => {
      expect(rule({ phase, isResolvedCorrect: correct })).toBe(false);
    });
  });

  describe('it is a revisit by in-quiz navigation, once per arrival', () => {
    it('waits for the arrival focus on the header logo (Previous, Next, dots and keyboard all arrive through it)', () => {
      expect(rule({ arrived: false })).toBe(false);
    });

    it('waits until the arrival announcement has been DELIVERED, so it is neither talked over nor repeated', () => {
      expect(rule({ announced: 4 })).toBe(false); // queued, not yet delivered
      expect(rule({ announced: 3 })).toBe(false);
      expect(rule({ announced: 5 })).toBe(true);
      expect(rule({ announced: 9 })).toBe(true);
    });

    it('never on the INITIAL arrival (cold start, reload, back from Results): it has no arrival announcement', () => {
      expect(rule({ arrivalAnnouncementBaseline: null })).toBe(false);
    });

    it('only once per arrival', () => {
      expect(rule({ alreadyFocusedThisArrival: true })).toBe(false);
    });

    it('not for an answer given on THIS visit: focusAdvanceOnCorrectResolution owns that', () => {
      expect(rule({ answeredThisVisit: true })).toBe(false);
    });

    it('not for the LIVE timer expiry of this visit: its explanation and announcement own that', () => {
      expect(rule({ phase: 'expired', isResolvedCorrect: null, liveTimerExpiry: true })).toBe(false);
    });
  });

  describe('the destination must be ready', () => {
    it('waits while Next is disabled (or Show Results is hidden / not allowed) and qualifies the moment it is enabled', () => {
      expect(rule({ destinationEnabled: false })).toBe(false);
      expect(rule({ destinationEnabled: true })).toBe(true);
    });

    it('applies to the FINAL question too: the caller passes "Show Results shown and allowed" as the destination', () => {
      // Show Results on the last question: the same rule, a different button (see the wiring tests below).
      expect(rule({ destinationEnabled: true, phase: 'expired', isResolvedCorrect: null })).toBe(true);
      expect(rule({ destinationEnabled: false, phase: 'expired', isResolvedCorrect: null })).toBe(false);
    });
  });

  it('a full navigation sequence: arrive, announce, focus once, then nothing more for that arrival', () => {
    let focusedThisArrival = false;
    const step = (over: Partial<RevisitAdvanceFocusInput>): boolean => {
      const go = shouldFocusAdvanceOnRevisit({ ...ELIGIBLE, alreadyFocusedThisArrival: focusedThisArrival, ...over });
      if (go) focusedThisArrival = true;
      return go;
    };
    expect(step({ arrived: false, announced: 4 })).toBe(false); // navigating, logo not focused yet
    expect(step({ announced: 4 })).toBe(false); // logo focused, arrival announcement queued
    expect(step({ announced: 5, destinationEnabled: false })).toBe(false); // delivered, Next not enabled yet
    expect(step({ announced: 5 })).toBe(true); // enabled: focus Next, once
    expect(step({ announced: 5 })).toBe(false);
    expect(step({ announced: 6 })).toBe(false); // later announcements do not re-focus
    // leaving and coming back is a new arrival: a fresh baseline and a fresh latch
    focusedThisArrival = false;
    expect(step({ arrivalAnnouncementBaseline: 6, announced: 6 })).toBe(false);
    expect(step({ arrivalAnnouncementBaseline: 6, announced: 7 })).toBe(true);
  });
});

describe('QuizComponent wiring of the revisit focus (pinned in the source)', () => {
  const dir = join(process.cwd(), 'src/app/features/topic-quiz/session/pages/quiz');
  const ts = readFileSync(join(dir, 'quiz.component.ts'), 'utf8').replace(/\r\n/g, '\n');
  const flat = (x: string): string => x.replace(/\s+/g, '');
  const effect = /private readonly focusAdvanceOnResolvedRevisit = effect\(\(\) => \{[\s\S]*?\n  \}\);/.exec(ts)![0];

  it('reads only existing state: the backend verdict, the announcement count, the arrival focus and the buttons\' own enabled rules', () => {
    for (const token of [
      'this.currentVerdictState()',
      'this.answerAnnouncementCoordinator.announcementSeq()',
      'this.arrivalFocusedIndex()',
      'this.nextButtonEnabled()',
      'this.shouldShowResultsButton && this.resultsButtonEnabled'
    ]) {
      expect(flat(effect)).toContain(flat(token));
    }
  });

  it('chooses Show Results on the final question and Next otherwise, and focuses with the existing helper and ring', () => {
    expect(flat(effect)).toContain(flat('const isLast = !this.shouldShowNextButton();'));
    expect(flat(effect)).toContain(flat('isLast ? this.showResultsButtonEl() : this.nextButtonEl()'));
    expect(flat(effect)).toContain(flat("focusWithRing(button, 'auto-focus-ring');"));
  });

  it('focuses in the render hook, with no timer, and never advances, answers, restarts or checks anything', () => {
    expect(effect).toContain('afterNextRender(');
    expect(effect).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
    expect(effect).not.toMatch(
      /advanceToNextQuestion|advanceToResults|router\.navigate|\.click\(\)|timerService|startTimer|retryVerdict|selectedOptionService|scor/i
    );
  });

  it('never takes focus back from a user who has moved on since the arrival focus, and ignores a superseded question', () => {
    expect(flat(effect)).toContain(flat('if (this.currentQuestionIndex() !== idx) return;'));
    expect(flat(effect)).toContain(flat('active !== document.body && active !== this.arrivalFocusElement'));
  });

  it('is latched once per arrival and the latch is released when the question changes', () => {
    expect(flat(effect)).toContain(flat('alreadyFocusedThisArrival: this.revisitFocusedFor === idx'));
    expect(flat(effect)).toContain(flat('this.revisitFocusedFor = idx;'));
    expect(flat(effect)).toContain(flat('if (this.revisitFocusedFor !== null && this.revisitFocusedFor !== idx)'));
  });

  it('the arrival effect records the baseline (null for the initial arrival) and the focus holder BEFORE it announces', () => {
    const arrival = /this\.arrivalFocusElement = document\.activeElement;[\s\S]*?announceQuestionArrival\(\);/.exec(ts)![0];
    expect(flat(arrival)).toContain(flat('this.arrivalFocusElement = document.activeElement;'));
    expect(flat(arrival)).toContain(flat('this.arrivalAnnouncementBaseline = isInitialArrival ? null : this.answerAnnouncementCoordinator.announcementSeq();'));
    expect(arrival.indexOf('arrivalAnnouncementBaseline')).toBeLessThan(arrival.indexOf('announceQuestionArrival()'));
    expect(arrival.indexOf('arrivalAnnouncementBaseline')).toBeLessThan(arrival.indexOf('arrivalFocusedIndex.set(idx)'));
  });

  it('the existing answer-now / reload focus effect and the persistent pulse are unchanged', () => {
    expect(ts).toContain('private readonly focusAdvanceOnCorrectResolution = effect(() => {');
    expect(flat(ts)).toContain(flat('if (answeredNow) return;')); // an answer given now never takes focus; only the reload restore does
    expect(flat(ts)).toContain(flat('if (!restoredByReload) return;'));
    expect(flat(ts)).toContain(flat('advanceCue(): boolean {'));
    // TODO #81: the pulse also marks an EXPIRED question; the confirmed-correct condition itself is unchanged.
    expect(flat(ts)).toContain(flat("state?.phase === 'resolved' && state.isResolvedCorrect === true"));
    expect(flat(ts)).toContain(flat("if (!resolvedCorrect && !expired) return false;"));
  });

  it('is Topic Quiz only: Interview Mode is not touched', () => {
    const interview = readFileSync(
      join(process.cwd(), 'src/app/features/interview/pages/interview-session/interview-session.component.ts'),
      'utf8'
    );
    expect(interview).not.toContain('revisit-advance-focus');
    expect(interview).not.toContain('focusAdvanceOnResolvedRevisit');
  });
});
