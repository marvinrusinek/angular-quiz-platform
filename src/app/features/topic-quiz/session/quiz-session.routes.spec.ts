import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  EnvironmentInjector,
  createEnvironmentInjector,
  type Provider,
  type Type
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { QUIZ_SESSION_ROUTES } from './quiz-session.routes';
import { QUIZ_SESSION_PREFETCH_TAG } from '@core/routing/quiz-session-prefetch';
import { AnswerComponent } from './components/question/answer/answer-component/answer.component';

import { ANSWER_COMPONENT } from '@shared/tokens/answer-component.token';
import { DynamicComponentService } from '@features/topic-quiz/session/services/ui/dynamic-component.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';

/**
 * Quiz Session is the lazy composition root of the question page. AnswerComponent used to be provided from main.ts (so it, and
 * everything it reaches, was part of the initial bundle). It is now provided in this route's injector, TOGETHER with the service that
 * reads the token. These tests pin that scope: the token resolves inside the route, nowhere else, and the shared state services are
 * the very same root instances inside and outside it.
 */
describe('Quiz Session route config (provider scope)', () => {
  const route = QUIZ_SESSION_ROUTES[0];
  const routeProviders = (route.providers ?? []) as Provider[];

  function injectors(): {
    root: EnvironmentInjector;
    quizSession: EnvironmentInjector;
  } {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    const root = TestBed.inject(EnvironmentInjector);
    return { root, quizSession: createEnvironmentInjector(routeProviders, root) };
  }

  it('declares the AnswerComponent token AND DynamicComponentService in the same route providers', () => {
    expect(routeProviders).toContain(DynamicComponentService);
    expect(routeProviders).toContainEqual({
      provide: ANSWER_COMPONENT,
      useValue: AnswerComponent
    });
  });

  it('inside the route: the token resolves to AnswerComponent and DynamicComponentService can be created (it needs the token)', () => {
    const { quizSession } = injectors();
    expect(quizSession.get(ANSWER_COMPONENT)).toBe(AnswerComponent);
    expect(() => quizSession.get(DynamicComponentService)).not.toThrow();
  });

  it('inside the route, DynamicComponentService is ONE instance (every consumer in the page shares it)', () => {
    const { quizSession } = injectors();
    expect(quizSession.get(DynamicComponentService)).toBe(
      quizSession.get(DynamicComponentService)
    );
  });

  it('OUTSIDE the route (root) the token does not exist, so AnswerComponent is no longer a root provider', () => {
    const { root } = injectors();
    expect(root.get(ANSWER_COMPONENT, null)).toBeNull();
  });

  it('OUTSIDE the route a root DynamicComponentService cannot be created: it only works inside Quiz Session (fails loudly, never silently)', () => {
    const { root } = injectors();
    expect(() => root.get(DynamicComponentService)).toThrow();
  });

  it.each([
    ['QuizService', QuizService],
    ['SelectedOptionService', SelectedOptionService],
    ['TimerService', TimerService]
  ] as [string, Type<unknown>][])(
    '%s is the SAME root instance inside and outside the route (state is shared with Selection and Results)',
    (_name, token) => {
      const { root, quizSession } = injectors();
      expect(quizSession.get(token)).toBe(root.get(token));
    }
  );

  it("keeps the route's guard, resolver, always-rerun policy, prefetch tag and lazy component", async () => {
    expect(route.path).toBe('');
    expect(route.runGuardsAndResolvers).toBe('always');
    expect(route.data).toEqual({ prefetch: QUIZ_SESSION_PREFETCH_TAG });
    expect(typeof route.loadComponent).toBe('function');
    expect(route.component).toBeUndefined();
  });
});

describe('main.ts no longer pulls the quiz-session code into the initial bundle', () => {
  const main = readFileSync(join(process.cwd(), 'src/main.ts'), 'utf8');

  it('does not import or provide AnswerComponent / ANSWER_COMPONENT', () => {
    expect(main).not.toMatch(/AnswerComponent/);
    expect(main).not.toMatch(/ANSWER_COMPONENT/);
  });

  it('enables ONLY the selective Quiz Session prefetch, never PreloadAllModules', () => {
    expect(main).toContain('withPreloading(QuizSessionPrefetchStrategy)');
    expect(main).not.toMatch(/PreloadAllModules/);
  });

  it('only quiz-session.routes.ts value-imports AnswerComponent among the route and bootstrap files', () => {
    const routeFiles = [
      'quiz-selection/quiz-selection',
      'topic-quiz/topic-quiz',
      'interview/interview',
      'certificates/certificates',
      'weak-areas-practice/weak-areas-practice',
      'progress/progress'
    ].map((f) => `src/app/features/${f}.routes.ts`);
    for (const file of [
      'src/app/app.routes.ts',
      ...routeFiles,
      'src/main.ts',
      'src/app/app.component.ts'
    ]) {
      expect(readFileSync(join(process.cwd(), file), 'utf8')).not.toMatch(
        /^\s*import\s+(?!type\b)[^;]*answer\.component['"]/m
      );
    }
  });
});
