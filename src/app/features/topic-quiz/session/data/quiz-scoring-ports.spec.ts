import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { QuizScoringService } from './quiz-scoring.service';
import { QuizService } from './quiz.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { provideApiBaseUrl } from '@core/tokens/api-base-url.token';

/**
 * The scoring ports. QuizScoringService cannot import QuizService or SelectedOptionService (they import it), so each owner binds itself in its own
 * constructor. These tests pin that the binding happens, happens before any scoring use, and that a missing binding is loud rather than silent.
 */
type Internals = { questionSource: unknown; selectionSource: unknown };

beforeEach(() => {
  TestBed.resetTestingModule();
  localStorage.clear();
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      provideApiBaseUrl('http://test.local/api'),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})), params: of({}), snapshot: { paramMap: convertToParamMap({}), params: {} } } }
    ]
  });
});
afterEach(() => jest.restoreAllMocks());

describe('QuizService binds the question source', () => {
  it('creating QuizService binds itself as scoring’s question source (the same singleton)', () => {
    const quiz = TestBed.inject(QuizService);
    const scoring = TestBed.inject(QuizScoringService);
    expect((scoring as unknown as Internals).questionSource).toBe(quiz);
  });

  it('binds BEFORE its constructor restores the persisted score (the first scoring use)', () => {
    const order: string[] = [];
    jest.spyOn(QuizScoringService.prototype, 'bindQuestionSource').mockImplementation(function (this: QuizScoringService, source) {
      order.push('bind');
      (this as unknown as Internals).questionSource = source;
    });
    jest.spyOn(QuizScoringService.prototype, 'restoreScoreFromPersistence').mockImplementation(() => void order.push('restore'));
    TestBed.inject(QuizService);
    expect(order.indexOf('bind')).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('bind')).toBeLessThan(order.indexOf('restore'));
  });

  it('after a restore of a persisted session the source still answers from the live QuizService (no stale copy)', () => {
    const quiz = TestBed.inject(QuizService);
    const scoring = TestBed.inject(QuizScoringService);
    const spy = jest.spyOn(quiz, 'getQuestionsInDisplayOrder').mockReturnValue([{ questionText: 'Q one?' }] as never);
    scoring.creditResolvedQuestion('some-quiz', 'Q one?');
    expect(spy).toHaveBeenCalled(); // read through the port on every call, never cached
  });
});

describe('SelectedOptionService binds the selection source', () => {
  it('creating SelectedOptionService binds itself as scoring’s selection source', () => {
    const selected = TestBed.inject(SelectedOptionService);
    const scoring = TestBed.inject(QuizScoringService);
    expect((scoring as unknown as Internals).selectionSource).toBe(selected);
  });
});

describe('a missing question source is loud, never silently wrong', () => {
  it('credits nothing, logs the reason once, and does not throw', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const scoring = TestBed.inject(QuizScoringService); // QuizService deliberately NOT created: nothing bound
    expect((scoring as unknown as Internals).questionSource).toBeNull();
    expect(() => scoring.creditResolvedQuestion('q', 'Question?')).not.toThrow();
    scoring.creditResolvedQuestion('q', 'Question?');
    expect(scoring.questionCorrectness.size).toBe(0);
    expect(scoring.correctCountSig()).toBe(0);
    const messages = error.mock.calls.map((c) => String(c[0]));
    expect(messages.filter((m) => m.includes('question source is not bound'))).toHaveLength(1); // once, not per call
  });
});
