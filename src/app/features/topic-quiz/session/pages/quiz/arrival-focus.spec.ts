import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ArrivalFocusInput, arrivalFocusTarget } from './revisit-advance-focus';

/**
 * Topic Quiz arrival focus: the QUESTION TEXT, like Interview Mode, except where Next / Show Results takes focus after the arrival
 * focus (a resolved revisit, a reload), which keeps the header logo so the question text is never focused just before that button.
 */
const base: ArrivalFocusInput = {
  isInitialArrival: false,
  reloaded: false,
  phase: undefined,
  isResolvedCorrect: undefined,
  answeredThisVisit: false,
  liveTimerExpiry: false
};
const target = (over: Partial<ArrivalFocusInput> = {}) => arrivalFocusTarget({ ...base, ...over });

describe('arrivalFocusTarget', () => {
  it('starting the quiz (the initial arrival) focuses the question text', () => {
    expect(target({ isInitialArrival: true })).toBe('question-text');
  });

  it('Next, Previous, the dots and the arrow keys to an UNRESOLVED question focus the question text', () => {
    expect(target()).toBe('question-text');
    expect(target({ phase: 'pending' as never })).toBe('question-text');
    expect(target({ phase: 'resolved', isResolvedCorrect: false })).toBe('question-text');
  });

  it('a revisit of a correctly resolved or a timed-out question never focuses the text (Next / Show Results follows)', () => {
    expect(target({ phase: 'resolved', isResolvedCorrect: true })).toBe('header-logo');
    expect(target({ phase: 'expired' })).toBe('header-logo');
  });

  it('a question answered or expired on THIS visit is not a revisit', () => {
    expect(target({ phase: 'resolved', isResolvedCorrect: true, answeredThisVisit: true })).toBe('question-text');
    expect(target({ phase: 'expired', liveTimerExpiry: true })).toBe('question-text');
  });

  it('a browser reload keeps its existing arrival (the restored verdict is focused by the reload rule)', () => {
    expect(target({ isInitialArrival: true, reloaded: true })).toBe('header-logo');
  });
});

describe('how the Topic Quiz page uses it (pinned in the source)', () => {
  const src = readFileSync(
    join(process.cwd(), 'src/app/features/topic-quiz/session/pages/quiz/quiz.component.ts'),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const branch = /if \(target === 'question-text'\) \{[\s\S]*?\n          \}\n/.exec(src)![0];

  it('focuses the question heading without scrolling, blurring first so the same node still raises a focus event', () => {
    expect(branch).toContain('this.qTextHeading()?.nativeElement');
    expect(branch).toContain('text.blur()');
    expect(branch).toContain('text.focus({ preventScroll: true })');
    expect(branch.indexOf('text.blur()')).toBeLessThan(branch.indexOf('text.focus('));
  });

  it('brings the page to the top (instantly) BEFORE the text takes focus, so the smooth scroll that follows has nothing left to do', () => {
    expect(branch).toContain('window.scrollY > 0');
    expect(branch).toContain("behavior: 'instant'");
    expect(branch.indexOf('window.scrollTo(')).toBeLessThan(branch.indexOf('text.focus('));
  });

  it('consumes the arrival only when the text really holds focus, and queues no second (arrival) announcement', () => {
    expect(branch).toContain('if (!text?.textContent?.trim()) return;');
    expect(branch).toContain('if (document.activeElement !== text) return;');
    expect(branch).not.toContain('announceQuestionArrival');
    expect(branch).toContain('this.arrivalFocusedIndex.set(idx)');
  });

  it('the legacy header-logo arrival (with its announcement) still follows for a resolved revisit and a reload', () => {
    expect(src).toContain('if (!this.quizHeader()?.focusLogo()) return;');
    expect(src).toContain('this.answerAnnouncementCoordinator.announceQuestionArrival();');
  });

  it('the question heading stays out of the Tab order (tabindex -1)', () => {
    const html = readFileSync(
      join(process.cwd(), 'src/app/features/topic-quiz/session/pages/quiz/quiz.component.html'),
      'utf8'
    );
    expect(/<h3\s+#qText\s+tabindex="-1"/.test(html)).toBe(true);
  });

  it('Interview Mode is not touched', () => {
    const interview = readFileSync(
      join(process.cwd(), 'src/app/features/interview/pages/interview-session/interview-session.component.ts'),
      'utf8'
    );
    expect(interview).not.toContain('arrivalFocusTarget');
  });
});

describe('the focused question text reaches the bordered question box (pinned in the stylesheet)', () => {
  const scss = readFileSync(
    join(process.cwd(), 'src/app/features/topic-quiz/session/pages/quiz/quiz.component.scss'),
    'utf8'
  ).replace(/\r\n/g, '\n');

  it('the box names its own border and padding, and the mobile padding changes the names, not a second copy of the numbers', () => {
    expect(scss).toMatch(/--qb-border:\s*2px;\s*--qb-pad-y:\s*10px;\s*--qb-pad-x:\s*15px;/);
    expect(scss).toContain('padding: var(--qb-pad-y) var(--qb-pad-x);');
    expect(scss).toContain('border: var(--qb-border) solid');
    expect(scss).toMatch(/--qb-pad-y:\s*8px;\s*--qb-pad-x:\s*12px;/);
  });

  it('the heading takes the box\'s border + padding as its own padding and cancels it with an equal negative margin (the text does not move)', () => {
    expect(scss).toMatch(/\.question-box > h3 \{[^}]*--qb-edge-y: calc\(var\(--qb-pad-y\) \+ var\(--qb-border\)\);[^}]*--qb-edge-x: calc\(var\(--qb-pad-x\) \+ var\(--qb-border\)\);/);
    expect(scss).toMatch(/margin: calc\(-1 \* var\(--qb-edge-y\)\) calc\(-1 \* var\(--qb-edge-x\)\) 0;\s*padding: var\(--qb-edge-y\) var\(--qb-edge-x\) 0;/);
  });

  it('only the LAST child reaches the bottom border (a code snippet or an expiry explanation after it keeps the heading\'s bottom at the text)', () => {
    expect(scss).toMatch(/\.question-box > h3:last-child \{\s*margin-bottom: calc\(-1 \* var\(--qb-edge-y\)\);\s*padding-bottom: var\(--qb-edge-y\);/);
  });
});
