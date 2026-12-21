import { Routes } from '@angular/router';

import { AnswerComponent } from './components/question/answer/answer-component/answer.component';

import { ANSWER_COMPONENT } from '@shared/tokens/answer-component.token';
import { DynamicComponentService } from '@features/topic-quiz/session/services/ui/dynamic-component.service';
import { QuizResolverService } from '@features/topic-quiz/session/flow/quiz-resolver.service';

import { quizGuard } from '../guards/quiz-guard';
import { QUIZ_SESSION_PREFETCH_TAG } from '@core/routing/quiz-session-prefetch';

/**
 * Quiz Session: the lazy composition root of the Topic Quiz question page.
 *
 * `AnswerComponent` is created at runtime by `DynamicComponentService`, which cannot import it (AnswerComponent extends BaseQuestion,
 * which injects that service: a cycle). The class is therefore handed to the service through the `ANSWER_COMPONENT` token. That used
 * to be provided from `main.ts`, which put AnswerComponent and everything it reaches (the question components, the quiz-session
 * services, Material checkbox / radio) into the INITIAL bundle. This route file is a file nothing else imports, so it can import
 * AnswerComponent statically, outside the cycle, exactly as main.ts did, and it only loads with the quiz.
 *
 * The token and the service that reads it are provided TOGETHER in the route's environment injector (a root DynamicComponentService
 * would look the token up at root and not find it). Every consumer, QuizQuestionComponent and AnswerComponent through BaseQuestion,
 * lives inside this route. All shared state services (quiz, selection, timer, verdicts) stay at root.
 */
export const QUIZ_SESSION_ROUTES: Routes = [
  {
    path: '',
    providers: [
      { provide: ANSWER_COMPONENT, useValue: AnswerComponent },
      DynamicComponentService
    ],
    loadComponent: () =>
      import('./pages/quiz/quiz.component').then((m) => m.QuizComponent),
    canActivate: [quizGuard],
    resolve: { quizData: QuizResolverService },
    runGuardsAndResolvers: 'always',
    data: { prefetch: QUIZ_SESSION_PREFETCH_TAG }
  }
];
