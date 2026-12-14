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
import { celebrateCongratulations, clearCelebrated, CELEBRATED_ATTEMPT_KEY } from './congratulations-celebration';

// The celebration itself is covered in congratulations-celebration.spec.ts: here it is a spy, so these tests pin WHEN it runs.
jest.mock('./congratulations-celebration', () => ({
  ...jest.requireActual('./congratulations-celebration'),
  celebrateCongratulations: jest.fn()
}));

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
  const root = fixture.nativeElement as HTMLElement;
  return { fixture, root, settle, setView: (v: 'score' | 'resources' | 'all') => { fixture.componentRef.setInput('viewMode', v); settle(); } };
}

describe('Results: the Congratulations image celebrates a passing attempt (TODO #22)', () => {
  const realMatchMedia = window.matchMedia;
  const celebrate = celebrateCongratulations as jest.Mock;
  let cancel: jest.Mock;

  beforeEach(() => {
    sessionStorage.clear();
    mockMotion(false);
    cancel = jest.fn();
    celebrate.mockReset().mockReturnValue(cancel);
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
    sessionStorage.clear();
  });

  it('celebrates the Congratulations image, once, for a passing attempt (7 of 7), and keeps its markup unchanged', () => {
    const { root } = build(7, 7);
    const img = root.querySelector('img.feedback-img--excellent') as HTMLImageElement;
    expect(celebrate).toHaveBeenCalledTimes(1);
    expect(celebrate.mock.calls[0][0]).toBe(img);
    expect(sessionStorage.getItem(CELEBRATED_ATTEMPT_KEY)).toBe('att_1'); // marked before it plays
    expect(img.getAttribute('alt')).toBe("Photo of 'Congratulations'");
    expect(img.getAttribute('title')).toBe('Congratulations');
    expect([img.getAttribute('width'), img.getAttribute('height'), img.getAttribute('loading')]).toEqual(['180', '180', 'lazy']);
    expect(img.hasAttribute('tabindex') || img.hasAttribute('role') || img.hasAttribute('aria-hidden')).toBe(false);
  });

  it('does not celebrate a fail or the encouragement image: 5 of 7 (Not Bad) and 2 of 7 (Try Again) leave their images alone', () => {
    for (const correct of [5, 2, 0, 4]) {
      celebrate.mockClear();
      const { root } = build(correct, 7);
      expect(celebrate).not.toHaveBeenCalled();
      for (const img of Array.from(root.querySelectorAll('img.feedback-img'))) expect(img.getAttribute('style')).toBeNull();
    }
    expect(sessionStorage.getItem(CELEBRATED_ATTEMPT_KEY)).toBeNull();
  });

  it('uses the existing rules: the Congratulations image (so the celebration) exists exactly from 80 %, and every such score is a pass of the existing "Passed" test (> 60 %)', () => {
    for (let correct = 0; correct <= 20; correct++) {
      const pct = Math.round((100 * correct) / 20);
      celebrate.mockClear();
      sessionStorage.clear(); // each score is its own attempt here
      build(correct, 20);
      const excellent = pct >= 80;
      expect(celebrate.mock.calls.length).toBe(excellent ? 1 : 0);
      if (excellent) expect(pct).toBeGreaterThan(60); // Passed
    }
  });

  it('does not replay when switching Results sections, however often the image is re-created, or on unrelated updates', () => {
    const { fixture, setView } = build(7, 7);
    expect(celebrate).toHaveBeenCalledTimes(1);
    setView('resources'); // the score view (and the image) is removed
    setView('score'); // and created again
    setView('all');
    setView('score');
    fixture.detectChanges();
    TestBed.tick();
    expect(celebrate).toHaveBeenCalledTimes(1);
  });

  it('does not replay on theme changes', () => {
    const { fixture } = build(7, 7);
    document.documentElement.setAttribute('data-theme', 'dark');
    fixture.detectChanges();
    document.documentElement.setAttribute('data-theme', 'light');
    fixture.detectChanges();
    TestBed.tick();
    expect(celebrate).toHaveBeenCalledTimes(1);
  });

  it('does not replay on a refresh of the same attempt (a new page load, the attempt already celebrated)', () => {
    build(7, 7, 'att_1');
    expect(celebrate).toHaveBeenCalledTimes(1);
    celebrate.mockClear();
    build(7, 7, 'att_1'); // the refreshed page: a new component, the same attempt, sessionStorage intact
    expect(celebrate).not.toHaveBeenCalled();
  });

  it('celebrates again for a retake that passes: a new attempt, or a restart from the Results page (same attempt id, marker cleared)', () => {
    build(7, 7, 'att_1');
    celebrate.mockClear();
    build(7, 7, 'att_2'); // a retake with a new attempt id
    expect(celebrate).toHaveBeenCalledTimes(1);
    celebrate.mockClear();
    clearCelebrated(); // the Results page's Restart does this and keeps the attempt id
    build(7, 7, 'att_2');
    expect(celebrate).toHaveBeenCalledTimes(1);
  });

  it('a retake that FAILS does not celebrate, even after an earlier pass', () => {
    build(7, 7, 'att_1');
    celebrate.mockClear();
    build(2, 7, 'att_2');
    expect(celebrate).not.toHaveBeenCalled();
  });

  it('does not need a newly unlocked achievement: nothing here reads achievements', () => {
    // the component has no achievement dependency to satisfy: it celebrated above with none provided
    build(7, 7, 'att_9');
    expect(celebrate).toHaveBeenCalledTimes(1);
  });

  it('reduced motion: no celebration and nothing is marked or hidden', () => {
    mockMotion(true);
    const { root } = build(7, 7);
    expect(celebrate).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(CELEBRATED_ATTEMPT_KEY)).toBeNull();
    expect(root.querySelector('img.feedback-img--excellent')!.getAttribute('style')).toBeNull();
  });

  it('cancels the celebration when the component is destroyed', () => {
    const { fixture } = build(7, 7);
    expect(cancel).not.toHaveBeenCalled();
    fixture.destroy();
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('a re-created image takes over from a running celebration (the old one is cancelled first)', () => {
    const { setView } = build(7, 7);
    setView('resources');
    setView('score'); // the new image: the attempt is already marked, so nothing starts, but the old run is cancelled
    expect(cancel).toHaveBeenCalled();
  });

  describe('coordination with the score ring (TODO #23)', () => {
    it('hands the ring a gate that resolves when the celebration begins, only when it is going to play (an excellent score, not yet celebrated, motion allowed)', async () => {
      const { fixture } = build(7, 7);
      const gate = fixture.componentInstance.ringStartAfter();
      expect(gate).not.toBeNull();
      let open = false;
      void gate!.then(() => (open = true));
      await Promise.resolve();
      expect(open).toBe(false); // not before the celebration begins
      const onStart = celebrate.mock.calls[0][2] as () => void; // the callback the celebration calls when it starts
      onStart();
      await Promise.resolve();
      expect(open).toBe(true);
    });

    it('gives the ring no gate (it starts at once) when no Congratulations animation will play: a Not Bad or Try Again score, an already celebrated attempt, reduced motion', () => {
      expect(build(5, 7).fixture.componentInstance.ringStartAfter()).toBeNull();
      expect(build(2, 7).fixture.componentInstance.ringStartAfter()).toBeNull();
      build(7, 7, 'att_1'); // celebrates and marks
      expect(build(7, 7, 'att_1').fixture.componentInstance.ringStartAfter()).toBeNull(); // the refreshed page
      mockMotion(true);
      expect(build(7, 7, 'att_new').fixture.componentInstance.ringStartAfter()).toBeNull();
    });

    it('passes the attempt id to the ring', () => {
      const { root } = build(7, 7, 'att_ring');
      expect(root.querySelector('aqp-score-visual')).not.toBeNull();
      expect(sessionStorage.getItem('ringAnimatedAttempt')).toBe('att_ring'); // the ring marked the attempt it was given
    });
  });

  it('changes nothing else: the feedback group, its exposed text and the score sentence are as before', () => {
    const { root } = build(7, 7);
    const group = root.querySelector('.score-feedback-group') as HTMLElement;
    expect(group.getAttribute('role')).toBe('group');
    expect(root.querySelector('.score-feedback-group .intro-exposed-text')!.textContent).toBe('Congratulations!\nYou scored 7 out of 7 questions correctly.');
    expect(root.querySelectorAll('.score-feedback-group .intro-exposed-text')).toHaveLength(1);
  });
});
