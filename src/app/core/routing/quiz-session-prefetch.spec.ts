import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  withPreloading,
  type Route
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom, of, throwError } from 'rxjs';

import {
  QUIZ_SESSION_PREFETCH_TAG,
  QuizSessionPrefetchStrategy
} from './quiz-session-prefetch';

@Component({
  selector: 'aqp-pf-landing',
  standalone: true,
  template: 'landing'
})
class Landing {}
@Component({ selector: 'aqp-pf-intro', standalone: true, template: 'intro' })
class Intro {}
@Component({ selector: 'aqp-pf-quiz', standalone: true, template: 'quiz' })
class QuizStub {}
@Component({ selector: 'aqp-pf-other', standalone: true, template: 'other' })
class Other {}

const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++)
    await new Promise((resolve) => setTimeout(resolve, 5));
};

function setConnection(value: unknown): void {
  Object.defineProperty(globalThis.navigator, 'connection', {
    value,
    configurable: true
  });
}

describe('QuizSessionPrefetchStrategy.preload (the router hook)', () => {
  const strategy = (): QuizSessionPrefetchStrategy => {
    TestBed.resetTestingModule();
    return TestBed.inject(QuizSessionPrefetchStrategy);
  };
  const tagged: Route = {
    path: 'q',
    data: { prefetch: QUIZ_SESSION_PREFETCH_TAG }
  };

  it('says no (and loads nothing) until the Introduction has asked, even for the tagged route', async () => {
    const load = jest.fn(() => of('loaded'));
    expect(await firstValueFrom(strategy().preload(tagged, load))).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });
});

describe('Quiz Session prefetch through the real router', () => {
  let loadChildren: jest.Mock;
  let loadQuizComponent: jest.Mock;
  let loadOther: jest.Mock;
  let guard: jest.Mock;
  let resolver: jest.Mock;
  let visitedIntro: boolean;

  const setup = (failChildren = false): void => {
    visitedIntro = false;
    loadChildren = jest.fn(() =>
      failChildren
        ? Promise.reject(new Error('chunk failed'))
        : Promise.resolve(childRoutes())
    );
    loadQuizComponent = jest.fn(() => Promise.resolve(QuizStub));
    loadOther = jest.fn(() => Promise.resolve(Other));
    guard = jest.fn(() => true);
    resolver = jest.fn(() => 'data');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: '', component: Landing },
            { path: 'intro', component: Intro },
            { path: 'other', loadComponent: loadOther },
            {
              path: 'quiz',
              loadChildren,
              data: { prefetch: QUIZ_SESSION_PREFETCH_TAG }
            }
          ],
          withPreloading(QuizSessionPrefetchStrategy)
        )
      ]
    });
  };
  const childRoutes = (): Route[] => [
    {
      path: '',
      loadComponent: loadQuizComponent,
      canActivate: [guard],
      resolve: { quizData: resolver },
      data: { prefetch: QUIZ_SESSION_PREFETCH_TAG }
    }
  ];

  afterEach(() => setConnection(undefined));

  it('does NOT prefetch on the landing page, and is not a global preload (nothing is loaded until the Introduction asks)', async () => {
    setup();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    await settle();
    expect(loadChildren).not.toHaveBeenCalled();
    expect(loadQuizComponent).not.toHaveBeenCalled();
    expect(loadOther).not.toHaveBeenCalled();
  });

  it('after the Introduction asks: loads the route config AND QuizComponent once, and nothing else', async () => {
    setup();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/intro');
    visitedIntro = true;
    TestBed.inject(QuizSessionPrefetchStrategy).request();
    await settle();
    expect(visitedIntro).toBe(true);
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(loadQuizComponent).toHaveBeenCalledTimes(1);
    expect(loadOther).not.toHaveBeenCalled(); // an untagged lazy route is never preloaded
  });

  it('prefetch only DOWNLOADS: no guard, no resolver, no navigation to the quiz', async () => {
    setup();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/intro');
    TestBed.inject(QuizSessionPrefetchStrategy).request();
    await settle();
    expect(loadChildren).toHaveBeenCalled();
    expect(guard).not.toHaveBeenCalled();
    expect(resolver).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/intro');
  });

  it('is idempotent and never downloads twice: repeated requests, later navigations and the real Start Quiz navigation reuse it', async () => {
    setup();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/intro');
    const strategy = TestBed.inject(QuizSessionPrefetchStrategy);
    strategy.request();
    strategy.request();
    await settle();
    await harness.navigateByUrl('/');
    await harness.navigateByUrl('/intro');
    strategy.request();
    await settle();
    await harness.navigateByUrl('/quiz'); // the user presses Start Quiz
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(loadQuizComponent).toHaveBeenCalledTimes(1);
    expect(guard).toHaveBeenCalledTimes(1); // the guard runs as always, at navigation time
    expect(resolver).toHaveBeenCalledTimes(1);
  });

  it('reduced-data connections (Save-Data) get no prefetch; Start Quiz still works and loads it normally', async () => {
    setup();
    setConnection({ saveData: true });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/intro');
    TestBed.inject(QuizSessionPrefetchStrategy).request();
    await settle();
    expect(loadChildren).not.toHaveBeenCalled();
    await harness.navigateByUrl('/quiz');
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/quiz');
  });

  it.each(['slow-2g', '2g'])(
    'a %s connection gets no prefetch',
    async (effectiveType) => {
      setup();
      setConnection({ effectiveType });
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/intro');
      TestBed.inject(QuizSessionPrefetchStrategy).request();
      await settle();
      expect(loadChildren).not.toHaveBeenCalled();
    }
  );

  it('a FAILED prefetch is harmless: nothing throws, and Start Quiz simply loads it again the normal way', async () => {
    setup(true);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/intro');
    expect(() =>
      TestBed.inject(QuizSessionPrefetchStrategy).request()
    ).not.toThrow();
    await settle();
    expect(loadChildren).toHaveBeenCalledTimes(1);
    loadChildren.mockImplementation(() => Promise.resolve(childRoutes())); // the network recovers
    await harness.navigateByUrl('/quiz');
    expect(loadChildren).toHaveBeenCalledTimes(2);
    expect(TestBed.inject(Router).url).toBe('/quiz');
  });

  it('Start Quiz does not wait for, or depend on, an incomplete prefetch', async () => {
    setup();
    let release!: () => void;
    loadChildren.mockImplementation(
      () =>
        new Promise<Route[]>(
          (resolve) => (release = () => resolve(childRoutes()))
        )
    );
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/intro');
    TestBed.inject(QuizSessionPrefetchStrategy).request();
    await settle(); // the prefetch is still downloading
    const navigation = harness.navigateByUrl('/quiz'); // the user clicks Start Quiz right now
    await settle();
    release();
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/quiz');
  });

  it('prefetch errors from the preload hook are contained (the strategy swallows a failing load)', async () => {
    TestBed.resetTestingModule();
    const strategy = TestBed.inject(QuizSessionPrefetchStrategy);
    (strategy as unknown as { requested: boolean }).requested = true;
    const result = await firstValueFrom(
      strategy.preload(
        { path: 'q', data: { prefetch: QUIZ_SESSION_PREFETCH_TAG } },
        () => throwError(() => new Error('boom'))
      ),
      { defaultValue: 'completed-empty' }
    );
    expect(result).toBe('completed-empty');
  });
});
