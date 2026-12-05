import { Routes } from '@angular/router';

import { CERTIFICATES_ROUTES } from '../features/certificates/certificates.routes';
import { INTERVIEW_ROUTES } from '../features/interview/interview.routes';
import { PROGRESS_ROUTES } from '../features/progress/progress.routes';
import { QUIZ_SELECTION_ROUTES } from '../features/quiz-selection/quiz-selection.routes';
import { TOPIC_QUIZ_ROUTES } from '../features/topic-quiz/topic-quiz.routes';
import { WEAK_AREAS_PRACTICE_ROUTES } from '../features/weak-areas-practice/weak-areas-practice.routes';

/**
 * The application route table, composed from one route file per feature. ORDER MATTERS (the first match wins), so the features are
 * listed in the order the table always had: the more specific `interview/certificate*` paths sit after the `interview*` ones that
 * cannot capture them. Lazy loading (`loadComponent` / `loadChildren`), guards and the selective Quiz Session prefetch are defined in
 * the feature route files and are unchanged.
 */
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'quiz',
    pathMatch: 'full'
  },
  ...QUIZ_SELECTION_ROUTES,
  ...TOPIC_QUIZ_ROUTES,
  ...INTERVIEW_ROUTES,
  ...CERTIFICATES_ROUTES,
  ...WEAK_AREAS_PRACTICE_ROUTES,
  ...PROGRESS_ROUTES,
  // Backward compatibility redirects
  { path: 'select', redirectTo: 'quiz', pathMatch: 'full' },
  {
    path: 'intro/:quizId',
    redirectTo: 'quiz/intro/:quizId',
    pathMatch: 'full'
  },
  {
    path: 'question/:quizId/:questionIndex',
    redirectTo: 'quiz/question/:quizId/:questionIndex',
    pathMatch: 'full'
  },
  {
    path: 'results/:quizId',
    redirectTo: 'quiz/results/:quizId',
    pathMatch: 'full'
  }
];
