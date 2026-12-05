import { Routes } from '@angular/router';

import { BackendInterviewResultGuard } from './guards/backend-interview-result-guard';
import { BackendInterviewSessionGuard } from './guards/backend-interview-session-guard';
import { interviewHistoryFragmentGuard } from './guards/interview-history-fragment-guard';

/** Interview Mode (the certificate pages have their own routes: features/certificates/certificates.routes.ts). */
export const INTERVIEW_ROUTES: Routes = [
  // Interview Mode — Build Your Interview configuration page. Lazy-loaded (its own
  // chunk, fetched on first navigation and precached by the service worker), so it is
  // not part of the initial bundle. Unguarded, as before.
  {
    path: 'interview',
    loadComponent: () =>
      import('./pages/build-your-interview/build-your-interview.component').then(
        (m) => m.BuildYourInterviewComponent
      )
  },
  // Backend-backed Interview session. The builder creates the assessment on the
  // server and navigates here with the (non-secret) session id; the bearer
  // token stays in sessionStorage. BackendInterviewSessionGuard is the SINGLE
  // hydration path — it resumes once and routes on the outcome.
  {
    path: 'interview/session/:sessionId',
    // Lazy: the guard stays eager and unchanged, so a refused URL never downloads the session code; the chunk is
    // fetched after the guard approves.
    loadComponent: () =>
      import('./pages/interview-session/interview-session.component').then(
        (m) => m.InterviewSessionComponent
      ),
    canActivate: [BackendInterviewSessionGuard]
  },
  // Legacy id-less path: send anyone holding an old link back to the builder.
  { path: 'interview/session', redirectTo: 'interview', pathMatch: 'full' },
  // Interview Results ("Assessment Complete"). The path carries the NON-SECRET
  // session id and nothing else — no token, score, percentage or answers in the
  // URL, query, fragment or router state. The guard loads the frozen backend
  // result through the one shared pipeline the page then renders.
  {
    path: 'interview/results/:sessionId',
    // Lazy; the guard stays eager (see the session route).
    loadComponent: () =>
      import('./pages/interview-results/interview-results.component').then(
        (m) => m.InterviewResultsComponent
      ),
    canActivate: [BackendInterviewResultGuard]
  },
  // Id-less legacy path: nothing identifies which attempt to show.
  { path: 'interview/results', redirectTo: 'interview', pathMatch: 'full' },
  // Interview Report — a print-friendly record of THIS finalized attempt. Behind the
  // SAME guard as Results, so it inherits its fail-closed behaviour: an unfinished
  // session is sent back to the session, an unauthorized or unknown one to the
  // builder, and it can never be a way to read answers early. No new API.
  {
    path: 'interview/report/:sessionId',
    // Lazy: the guard stays eager and unchanged (it runs BEFORE this chunk is fetched, so a refused URL never loads
    // the report code); the component is fetched on first successful navigation.
    loadComponent: () =>
      import('./pages/interview-report/interview-report.component').then(
        (m) => m.InterviewReportComponent
      ),
    canActivate: [BackendInterviewResultGuard]
  },
  { path: 'interview/report', redirectTo: 'interview', pathMatch: 'full' },
  // Interview History — read-only record of past attempts. Deep-linkable (reads
  // the durable history store); no session/result required. `:id` reopens ONE
  // attempt's read-only summary. More specific path is listed first.
  // Old `/interview/history#topic-trends` links are redirected by the guard.
  {
    path: 'interview/history',
    // Lazy; the fragment guard stays eager (it redirects old #topic-trends links before the chunk is needed).
    loadComponent: () =>
      import('./pages/interview-history/interview-history.component').then(
        (m) => m.InterviewHistoryComponent
      ),
    canActivate: [interviewHistoryFragmentGuard],
    // A fragment change on an already-open History page (an old tab, a
    // history entry) is not a params change: re-run the guard so it redirects.
    runGuardsAndResolvers: 'always'
  },
  // Interview Readiness and Topic Trends used to be sections of Interview
  // History; each is now its own lazy-loaded page (its own chunk, fetched on
  // first navigation).
  {
    path: 'interview/readiness',
    loadComponent: () =>
      import('./pages/interview-readiness-page/interview-readiness-page.component').then(
        (m) => m.InterviewReadinessPageComponent
      )
  },
  {
    path: 'interview/trends',
    loadComponent: () =>
      import('./pages/interview-topic-trends-page/interview-topic-trends-page.component').then(
        (m) => m.InterviewTopicTrendsPageComponent
      )
  },
  {
    path: 'interview/history/:id',
    loadComponent: () =>
      import('./pages/interview-history-detail/interview-history-detail.component').then(
        (m) => m.InterviewHistoryDetailComponent
      )
  }
];
