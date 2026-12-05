import { Routes } from '@angular/router';

import { AnswerComponent } from '../features/topic-quiz/play/components/question/answer/answer-component/answer.component';

import { ANSWER_COMPONENT } from '@shared/tokens/answer-component.token';
import { DynamicComponentService } from '@shared/services/ui/dynamic-component.service';
import { QuizResolverService } from '@features/topic-quiz/play/flow/quiz-resolver.service';

import { QuizGuard } from './guards/quiz-guard';
import { QUIZ_PLAY_PREFETCH_TAG } from './quiz-play-prefetch';

/**
 * Quiz Play: the lazy composition root of the Topic Quiz question page.
 *
 * `AnswerComponent` is created at runtime by `DynamicComponentService`, which cannot import it (AnswerComponent extends BaseQuestion,
 * which injects that service: a cycle). The class is therefore handed to the service through the `ANSWER_COMPONENT` token. That used
 * to be provided from `main.ts`, which put AnswerComponent and everything it reaches (the question components, the quiz-play
 * services, Material checkbox / radio) into the INITIAL bundle. This route file is a file nothing else imports, so it can import
 * AnswerComponent statically, outside the cycle, exactly as main.ts did, and it only loads with the quiz.
 *
 * The token and the service that reads it are provided TOGETHER in the route's environment injector (a root DynamicComponentService
 * would look the token up at root and not find it). Every consumer, QuizQuestionComponent and AnswerComponent through BaseQuestion,
 * lives inside this route. All shared state services (quiz, selection, timer, verdicts) stay at root.
 */
export const QUIZ_PLAY_ROUTES: Routes = [
  {
    path: '',
    providers: [{ provide: ANSWER_COMPONENT, useValue: AnswerComponent }, DynamicComponentService],
    loadComponent: () => import('../features/topic-quiz/play/pages/quiz/quiz.component').then((m) => m.QuizComponent),
    canActivate: [QuizGuard],
    resolve: { quizData: QuizResolverService },
    runGuardsAndResolvers: 'always',
    data: { prefetch: QUIZ_PLAY_PREFETCH_TAG }
  }
];
