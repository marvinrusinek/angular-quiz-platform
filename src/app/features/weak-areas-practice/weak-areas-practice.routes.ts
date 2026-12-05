import { Routes } from '@angular/router';

import { PracticeResultGuard } from './guards/practice-result-guard';
import { PracticeSessionGuard } from './guards/practice-session-guard';

export const WEAK_AREAS_PRACTICE_ROUTES: Routes = [
  // Weak Areas Practice — untimed learning session generated from the user's
  // calculated weak topics. Guarded: the session is created by the Practice
  // action, never by navigating to the URL; direct/stale access redirects to
  // Quiz Selection. A refresh passes because the session rehydrates from
  // sessionStorage before the guard runs. Lazy-loaded (its own chunk, fetched only after the guard approves, and precached by the
  // service worker); the guard stays eager, so a refused URL never downloads the page.
  {
    path: 'practice/weak-areas',
    loadComponent: () =>
      import('./pages/weak-areas-practice/weak-areas-practice.component').then(
        (m) => m.WeakAreasPracticeComponent
      ),
    canActivate: [PracticeSessionGuard]
  },
  // Practice Results. Guarded: requires a SUBMITTED session with a scored
  // result. The result is persisted with the session snapshot, so a refresh
  // re-renders the same score instead of recomputing it. Lazy-loaded like Weak Areas Practice; the guard stays eager.
  {
    path: 'practice/results',
    loadComponent: () =>
      import('./pages/weak-areas-practice-results/weak-areas-practice-results.component').then(
        (m) => m.WeakAreasPracticeResultsComponent
      ),
    canActivate: [PracticeResultGuard]
  }
];
