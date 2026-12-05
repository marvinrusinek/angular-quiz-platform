import { Routes } from '@angular/router';

import { QUIZ_SESSION_PREFETCH_TAG } from '@core/routing/quiz-session-prefetch';
import { QuizResultGuard } from './guards/quiz-result-guard';

/**
 * Topic Quiz: Introduction, Play and Results.
 *
 * Introduction, the Topic Quiz and its Results are lazy-loaded: each has its own chunk, fetched on first navigation (and precached
 * by the service worker), so none of them is part of the initial bundle. Only HOW the component is loaded changed: paths,
 * parameters, guards and resolvers are as before. The guards / resolver stay eager and run first, so a refused URL (for example
 * Results for a quiz that was never completed) never downloads the chunk.
 */
export const TOPIC_QUIZ_ROUTES: Routes = [
  {
    path: 'quiz/intro/:quizId',
    loadComponent: () =>
      import('./introduction/pages/introduction/introduction.component').then(
        (m) => m.IntroductionComponent
      )
  },
  {
    path: 'quiz/question/:quizId/:questionIndex',
    // Quiz Session is a lazy ROUTE CONFIG (see session/quiz-session.routes.ts): its guard, resolver and AnswerComponent provider live there.
    loadChildren: () =>
      import('./session/quiz-session.routes').then((m) => m.QUIZ_SESSION_ROUTES),
    // Preloaded only on request from the Introduction (see core/routing/quiz-session-prefetch.ts); never on the landing page.
    data: { prefetch: QUIZ_SESSION_PREFETCH_TAG }
  },
  {
    path: 'quiz/results/:quizId',
    loadComponent: () =>
      import('./results/pages/results/results.component').then(
        (m) => m.ResultsComponent
      ),
    canActivate: [QuizResultGuard],
    runGuardsAndResolvers: 'always'
  }
];
