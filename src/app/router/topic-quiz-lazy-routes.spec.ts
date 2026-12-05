import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, type Route } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './quiz-routing.routes';
import { QuizGuard } from '../features/topic-quiz/guards/quiz-guard';
import { QuizResultGuard } from '../features/topic-quiz/guards/quiz-result-guard';
import { QUIZ_SESSION_ROUTES } from '../features/topic-quiz/session/quiz-session.routes';
import { QuizResolverService } from '@features/topic-quiz/session/flow/quiz-resolver.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';

/**
 * Introduction and Results are lazy components (Phase 5). The Topic Quiz question route is a lazy ROUTE CONFIG (Phase 6C): its guard,
 * resolver and AnswerComponent provider live in quiz-session.routes.ts, which also loads QuizComponent lazily. Only HOW each piece is
 * loaded changed: paths, parameters, guards and resolver are as before.
 */
const LAZY = [
  { path: 'quiz/intro/:quizId', component: 'IntroductionComponent' },
  { path: 'quiz/results/:quizId', component: 'ResultsComponent' }
] as const;
const QUIZ_PATH = 'quiz/question/:quizId/:questionIndex';

describe('Topic Quiz routes: Introduction and Results are lazy components, the quiz is a lazy route config', () => {
  it.each(LAZY)('$path exists exactly once', ({ path }) => {
    expect(routes.filter((r) => r.path === path)).toHaveLength(1);
  });

  it.each(LAZY)(
    '$path is lazy: loadComponent, no eager component',
    ({ path }) => {
      const route = routes.find((r) => r.path === path)!;
      expect(route.component).toBeUndefined();
      expect(typeof route.loadComponent).toBe('function');
    }
  );

  it.each(LAZY)(
    '$path loads $component through its own dynamic import',
    async ({ path, component }) => {
      const route = routes.find((r) => r.path === path)!;
      const loaded = (await (
        route.loadComponent as () => Promise<{ name: string }>
      )()) as { name: string };
      expect(loaded.name).toBe(component);
    }
  );

  it('the quiz question path exists exactly once and is a lazy ROUTE CONFIG (loadChildren, no eager component, no guards on the parent)', () => {
    expect(routes.filter((r) => r.path === QUIZ_PATH)).toHaveLength(1);
    const route = routes.find((r) => r.path === QUIZ_PATH)!;
    expect(route.component).toBeUndefined();
    expect(route.loadComponent).toBeUndefined();
    expect(typeof route.loadChildren).toBe('function');
    expect(route.canActivate).toBeUndefined(); // the guard now lives in the child, with the component
  });

  it('the quiz route config loads exactly the QUIZ_SESSION_ROUTES, whose single route loads QuizComponent through its own dynamic import', async () => {
    const route = routes.find((r) => r.path === QUIZ_PATH)!;
    const loaded = await (
      route.loadChildren as () => Promise<typeof QUIZ_SESSION_ROUTES>
    )();
    expect(loaded).toBe(QUIZ_SESSION_ROUTES);
    expect(QUIZ_SESSION_ROUTES).toHaveLength(1);
    const child = QUIZ_SESSION_ROUTES[0];
    expect(child.path).toBe('');
    expect(child.component).toBeUndefined();
    const component = (await (
      child.loadComponent as () => Promise<{ name: string }>
    )()) as { name: string };
    expect(component.name).toBe('QuizComponent');
  });

  it('keeps Quiz Selection (the landing page) EAGER', () => {
    expect(routes.find((r) => r.path === 'quiz')?.component).toBeDefined();
  });

  it("keeps the quiz route's guard, resolver and always-rerun policy exactly as they were", () => {
    const route = QUIZ_SESSION_ROUTES[0]; // Quiz Session: the guard / resolver now live on the child route with the component
    expect(route.canActivate).toEqual([QuizGuard]);
    expect(route.resolve).toEqual({ quizData: QuizResolverService });
    expect(route.runGuardsAndResolvers).toBe('always');
  });

  it("keeps the Results route's guard and always-rerun policy exactly as they were", () => {
    const route = routes.find((r) => r.path === 'quiz/results/:quizId')!;
    expect(route.canActivate).toEqual([QuizResultGuard]);
    expect(route.runGuardsAndResolvers).toBe('always');
    expect(route.resolve).toBeUndefined();
  });

  it('keeps the Introduction route unguarded, as before', () => {
    const route = routes.find((r) => r.path === 'quiz/intro/:quizId')!;
    expect(route.canActivate).toBeUndefined();
    expect(route.resolve).toBeUndefined();
  });

  it('keeps the legacy redirects pointing at the same targets', () => {
    const redirects = Object.fromEntries(
      routes.filter((r) => r.redirectTo).map((r) => [r.path, r.redirectTo])
    );
    expect(redirects['intro/:quizId']).toBe('quiz/intro/:quizId');
    expect(redirects['question/:quizId/:questionIndex']).toBe(
      'quiz/question/:quizId/:questionIndex'
    );
    expect(redirects['results/:quizId']).toBe('quiz/results/:quizId');
  });

  it('has 17 lazy routes in total: 16 lazy components plus the Quiz Session route config', () => {
    expect(
      routes.filter((r) => typeof r.loadComponent === 'function').length
    ).toBe(16);
    expect(
      routes.filter((r) => typeof r.loadChildren === 'function').length
    ).toBe(1);
  });
});

@Component({ selector: 'aqp-stub-intro', standalone: true, template: 'intro' })
class IntroStub {}
@Component({
  selector: 'aqp-stub-results',
  standalone: true,
  template: 'results'
})
class ResultsStub {}
@Component({ selector: 'aqp-stub-quiz', standalone: true, template: 'quiz' })
class QuizStub {}
@Component({
  selector: 'aqp-stub-selection',
  standalone: true,
  template: 'selection'
})
class SelectionStub {}

describe('Topic Quiz routes: the chunk is fetched only AFTER the guard approves, and a slow chunk is tolerated', () => {
  let resultChunkLoads: number;
  let introChunkLoads: number;
  let releaseResultChunk: (() => void) | null;
  let valid: boolean;

  /** The real guard and path/param shape, with the three chunk loaders replaced by observable stand-ins. */
  const testRoutes = (): Route[] => {
    const real = (path: string) => routes.find((r) => r.path === path)!;
    return [
      { path: 'quiz', component: SelectionStub },
      {
        path: 'quiz/intro/:quizId',
        loadComponent: () => {
          introChunkLoads++;
          return Promise.resolve(IntroStub);
        }
      },
      {
        path: 'quiz/question/:quizId/:questionIndex',
        loadComponent: () => Promise.resolve(QuizStub),
        runGuardsAndResolvers: QUIZ_SESSION_ROUTES[0].runGuardsAndResolvers
      },
      {
        path: 'quiz/results/:quizId',
        canActivate: real('quiz/results/:quizId').canActivate,
        runGuardsAndResolvers: real('quiz/results/:quizId')
          .runGuardsAndResolvers,
        loadComponent: () => {
          resultChunkLoads++;
          // a slow first-visit download: the chunk arrives only when the test releases it
          return new Promise((resolve) => {
            releaseResultChunk = () => resolve(ResultsStub);
          });
        }
      }
    ];
  };

  beforeEach(() => {
    resultChunkLoads = 0;
    introChunkLoads = 0;
    releaseResultChunk = null;
    valid = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter(testRoutes()),
        {
          provide: QuizService,
          useValue: {
            hasValidResultFor: (id: string) => valid && id === 'rxjs'
          }
        }
      ]
    });
  });

  it('invalid Results navigation (no completed attempt) redirects to the intro WITHOUT downloading the Results chunk', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/quiz/results/rxjs');
    expect(TestBed.inject(Router).url).toBe('/quiz/intro/rxjs');
    expect(resultChunkLoads).toBe(0);
    expect(introChunkLoads).toBe(1); // only the page the user was actually sent to
  });

  it('a result for a DIFFERENT quiz is refused the same way, without the chunk', async () => {
    valid = true; // rxjs is completed ...
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/quiz/results/signals'); // ... but signals is not
    expect(TestBed.inject(Router).url).toBe('/quiz/intro/signals');
    expect(resultChunkLoads).toBe(0);
  });

  it('a Results URL with no quiz id matches no route, so it never downloads the chunk', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/quiz/results').catch(() => undefined);
    expect(resultChunkLoads).toBe(0);
  });

  it('a VALID completed result downloads the chunk exactly once, only after the guard says yes, and renders when it arrives', async () => {
    valid = true;
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/quiz/results/rxjs');
    await Promise.resolve();
    await Promise.resolve();
    expect(resultChunkLoads).toBe(1);
    expect(TestBed.inject(Router).url).not.toBe('/quiz/results/rxjs'); // still waiting on the chunk: nothing committed yet

    releaseResultChunk!();
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/quiz/results/rxjs');
    expect(harness.routeNativeElement?.textContent).toContain('results');
    expect(resultChunkLoads).toBe(1);
  });

  it('a slow chunk does not change the guard decision: the result stays valid while it downloads', async () => {
    valid = true;
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/quiz/results/rxjs');
    await Promise.resolve();
    await Promise.resolve();
    valid = false; // state changes while the chunk is still arriving: the guard already decided, so the navigation completes
    releaseResultChunk!();
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/quiz/results/rxjs');
  });

  it('revisiting a loaded lazy route does not fetch its chunk again (the router caches it)', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/quiz/intro/rxjs');
    await harness.navigateByUrl('/quiz');
    await harness.navigateByUrl('/quiz/intro/rxjs');
    await harness.navigateByUrl('/quiz/intro/signals');
    expect(introChunkLoads).toBe(1);
  });

  it('stepping between questions of one quiz reuses the loaded Quiz component (no remount, no second download)', async () => {
    const harness = await RouterTestingHarness.create();
    const first = await harness.navigateByUrl('/quiz/question/rxjs/0');
    const second = await harness.navigateByUrl('/quiz/question/rxjs/1');
    expect(second).toBe(first); // same component instance: timers and quiz state survive Next / Previous
  });
});
