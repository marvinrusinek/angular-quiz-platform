import { Routes } from '@angular/router';

export const PROGRESS_ROUTES: Routes = [
  // Your Progress — aggregate performance across attempts and modes (Results is
  // ONE attempt; Interview History is individual Interview attempts). Top-level
  // rather than under results/, where `results/:quizId` would capture it as a quiz
  // id. Deliberately UNGUARDED: a user with no history gets an empty state, not a
  // redirect, so the URL always works. Lazy-loaded like Interview Readiness and Topic
  // Trends: its own chunk, fetched on first navigation (and precached by the service
  // worker), so it is not part of the initial bundle.
  {
    path: 'progress',
    loadComponent: () =>
      import('./pages/progress-page/progress-page.component').then(
        (m) => m.ProgressPageComponent
      )
  }
];
