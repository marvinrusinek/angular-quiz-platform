import { Routes } from '@angular/router';

import { QuizSelectionComponent } from './pages/quiz-selection/quiz-selection.component';

/**
 * Quiz Selection: the landing page. It is the one EAGER page (the app opens on it), so its component is imported statically here
 * and stays in the initial bundle, exactly as before.
 */
export const QUIZ_SELECTION_ROUTES: Routes = [
  {
    path: 'quiz',
    component: QuizSelectionComponent
  }
];
