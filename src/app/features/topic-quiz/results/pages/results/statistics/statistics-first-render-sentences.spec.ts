import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { StatisticsComponent } from './statistics.component';
import { TopicQuizMetadataService } from '@shared/services/api/topic-quiz-metadata.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';
import { API_BASE_URL } from '@shared/tokens/api-base-url.token';

const QUIZ_ID = 'router';

function mockMotion(reduced: boolean): void {
  window.matchMedia = ((q: string) => ({
    matches: q.includes('prefers-reduced-motion') ? reduced : false,
    media: q,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    onchange: null,
    dispatchEvent: () => false
  })) as unknown as typeof window.matchMedia;
}

/** Renders the Statistics for `correct` of `total`, as attempt `attemptId`. */
function build(correct: number, total: number, attemptId = 'att_1', viewMode: 'score' | 'resources' | 'all' = 'score') {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [StatisticsComponent],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: 'https://api.test/api' },
      {
        provide: QuizService,
        useValue: {
          quizId: QUIZ_ID,
          totalQuestions: () => total,
          correctAnswersCountSig: signal(correct),
          getFinalResultSnapshot: () => null,
          patchFinalResultCompletionTime: () => undefined,
          setQuizStatus: () => undefined,
          getCurrentAttemptId: () => attemptId
        }
      },
      {
        provide: TimerService,
        useValue: {
          calculateTotalElapsedTime: () => 42,
          completionTime: 42,
          elapsedTimes: [10, 10, 10, 12],
          getDurableCompletionTime: () => 42,
          setDurableCompletionTime: () => undefined,
          isCountdown: () => false,
          timePerQuestion: 30
        }
      },
      { provide: TopicQuizMetadataService, useValue: { load: () => of([]), milestoneFor: (id: string) => id } }
    ]
  });
  const fixture = TestBed.createComponent(StatisticsComponent);
  fixture.componentRef.setInput('quizId', QUIZ_ID);
  fixture.componentRef.setInput('viewMode', viewMode);
  const settle = (): void => {
    fixture.detectChanges();
    TestBed.tick();
    TestBed.inject(HttpTestingController)
      .match(() => true)
      .forEach((r) => r.flush({ quizId: QUIZ_ID, resources: [] }));
    fixture.detectChanges();
  };
  settle();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}

/**
 * Regression guard (reported after TODO #24): on the first render of the Results score view, straight after completing a quiz and WITHOUT a refresh, both sentences
 * "You scored X out of Y questions correctly." and "Completed in M minutes and S seconds." must be in the DOM and visible, whatever GSAP is doing (not loaded yet, loading,
 * failed), in both themes, with reduced motion on or off, for passing and failing attempts. Nothing here flushes or awaits GSAP: it is the very first synchronous render.
 */
describe('Results: the score sentence and the elapsed-time sentence are there on the FIRST render (no refresh)', () => {
  const realMatchMedia = window.matchMedia;

  /** True when the element or an ancestor (up to the component root) is hidden through an inline style or the hidden attribute. */
  const hiddenInline = (el: HTMLElement, root: HTMLElement): boolean => {
    for (let n: HTMLElement | null = el; n && n !== root.parentElement; n = n.parentElement) {
      const s = n.style;
      if (n.hidden || s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return true;
    }
    return false;
  };

  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    window.matchMedia = realMatchMedia;
    document.documentElement.removeAttribute('data-theme');
    sessionStorage.clear();
  });

  it.each([
    ['light', false, 7, 7],
    ['dark', false, 7, 7],
    ['light', true, 7, 7],
    ['dark', true, 7, 7],
    ['light', false, 2, 7],
    ['dark', false, 2, 7],
    ['dark', true, 2, 7],
    ['light', false, 5, 7]
  ])('%s theme, reduced motion %s, %i of %i: both sentences are in the DOM, with their text, and not hidden', (theme, reduced, correct, total) => {
    document.documentElement.setAttribute('data-theme', theme);
    mockMotion(reduced);
    const { root } = build(correct, total, `att_first_${theme}_${reduced}_${correct}`);

    const score = root.querySelector('.your-score') as HTMLElement;
    const elapsed = root.querySelector('.elapsed-time') as HTMLElement;
    expect(score).not.toBeNull();
    expect(elapsed).not.toBeNull();
    expect(score.textContent!.trim()).toBe(`You scored ${correct} out of ${total} questions correctly.`);
    expect(elapsed.textContent!.trim()).toBe('Completed in 0 minutes and 42 seconds.');
    expect(hiddenInline(score, root)).toBe(false);
    expect(hiddenInline(elapsed, root)).toBe(false);

    // the grouped Narrator exposure is there too, with the same sentences (the visible copy is aria-hidden by design)
    expect(root.querySelector('.score-feedback-group .intro-exposed-text')!.textContent).toContain(`You scored ${correct} out of ${total} questions correctly.`);
    expect(root.querySelector('.time-group .intro-exposed-text')!.textContent).toContain('Completed in 0 minutes');
  });

  it('the sentences are rendered by the template itself, not by an animation or an effect: still there on a second change-detection pass with GSAP still pending', () => {
    mockMotion(false);
    const { root, fixture } = build(7, 7, 'att_first_pending');
    fixture.detectChanges();
    expect(root.querySelector('.your-score')!.textContent!.trim()).toBe('You scored 7 out of 7 questions correctly.');
    expect(root.querySelector('.elapsed-time')!.textContent!.trim()).toBe('Completed in 0 minutes and 42 seconds.');
  });
});
