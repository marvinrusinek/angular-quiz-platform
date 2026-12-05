import { Routes } from '@angular/router';

import { QUIZ_PLAY_PREFETCH_TAG } from '../core/routing/quiz-play-prefetch';
import { QuizSelectionComponent } from '../features/quiz-selection/pages/quiz-selection/quiz-selection.component';
import { BackendInterviewSessionGuard } from '../features/interview/guards/backend-interview-session-guard';

import { QuizResultGuard } from '../features/topic-quiz/guards/quiz-result-guard';
import { PracticeSessionGuard } from '../features/weak-areas-practice/guards/practice-session-guard';
import { PracticeResultGuard } from '../features/weak-areas-practice/guards/practice-result-guard';
import { BackendInterviewResultGuard } from '../features/interview/guards/backend-interview-result-guard';
import { interviewHistoryFragmentGuard } from '../features/interview/guards/interview-history-fragment-guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'quiz',
    pathMatch: 'full'
  },
  {
    path: 'quiz',
    component: QuizSelectionComponent
  },
  // Introduction, the Topic Quiz and its Results are lazy-loaded: each has its own chunk, fetched on first navigation (and precached
  // by the service worker), so none of them is part of the initial bundle. Only HOW the component is loaded changed: paths,
  // parameters, guards and resolvers are as before. The guards / resolver stay eager and run first, so a refused URL (for example
  // Results for a quiz that was never completed) never downloads the chunk.
  {
    path: 'quiz/intro/:quizId',
    loadComponent: () =>
      import('../features/topic-quiz/introduction/pages/introduction/introduction.component').then((m) => m.IntroductionComponent)
  },
  {
    path: 'quiz/question/:quizId/:questionIndex',
    // Quiz Play is a lazy ROUTE CONFIG (see quiz-play.routes.ts): its guard, resolver and AnswerComponent provider live there.
    loadChildren: () => import('../features/topic-quiz/play/quiz-play.routes').then((m) => m.QUIZ_PLAY_ROUTES),
    // Preloaded only on request from the Introduction (see quiz-play-prefetch.ts); never on the landing page.
    data: { prefetch: QUIZ_PLAY_PREFETCH_TAG }
  },
  {
    path: 'quiz/results/:quizId',
    loadComponent: () => import('../features/topic-quiz/results/pages/results/results.component').then((m) => m.ResultsComponent),
    canActivate: [QuizResultGuard],
    runGuardsAndResolvers: 'always'
  },

  // Interview Mode — Build Your Interview configuration page. Lazy-loaded (its own
  // chunk, fetched on first navigation and precached by the service worker), so it is
  // not part of the initial bundle. Unguarded, as before.
  {
    path: 'interview',
    loadComponent: () =>
      import('../features/interview/pages/build-your-interview/build-your-interview.component').then(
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
      import('../features/interview/pages/interview-session/interview-session.component').then(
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
      import('../features/interview/pages/interview-results/interview-results.component').then(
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
      import('../features/interview/pages/interview-report/interview-report.component').then(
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
      import('../features/interview/pages/interview-history/interview-history.component').then(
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
      import(
        '../features/interview/pages/interview-readiness-page/interview-readiness-page.component'
      ).then((m) => m.InterviewReadinessPageComponent)
  },
  {
    path: 'interview/trends',
    loadComponent: () =>
      import(
        '../features/interview/pages/interview-topic-trends-page/interview-topic-trends-page.component'
      ).then((m) => m.InterviewTopicTrendsPageComponent)
  },
  {
    path: 'interview/history/:id',
    loadComponent: () =>
      import('../features/interview/pages/interview-history-detail/interview-history-detail.component').then(
        (m) => m.InterviewHistoryDetailComponent
      )
  },
  // Angular Interview Master Certificate — the certificate view. Read-only and
  // deep-linkable; shows a friendly locked state until it has been unlocked.
  // The three certificate pages are lazy-loaded (one chunk each, fetched on first
  // navigation and precached by the service worker), so they are not part of the
  // initial bundle. Paths, order and behaviour are unchanged; the routes are unguarded.
  {
    path: 'interview/certificate',
    loadComponent: () =>
      import('../features/certificates/pages/interview-certificate/interview-certificate.component').then(
        (m) => m.InterviewCertificateComponent
      )
  },
  // Required name/verified-email claim form (new issuance, or recovery of an
  // existing one via the same form). More specific path listed first.
  {
    path: 'interview/certificate/claim',
    loadComponent: () =>
      import('../features/certificates/pages/interview-certificate-claim/interview-certificate-claim.component').then(
        (m) => m.InterviewCertificateClaimComponent
      )
  },
  // The emailed verification link's confirmation page. Reads the raw token
  // from the URL FRAGMENT only — see the component's own doc comment for why
  // it never auto-verifies on load.
  {
    path: 'interview/certificate/verify',
    loadComponent: () =>
      import('../features/certificates/pages/interview-certificate-verify/interview-certificate-verify.component').then(
        (m) => m.InterviewCertificateVerifyComponent
      )
  },

  // Weak Areas Practice — untimed learning session generated from the user's
  // calculated weak topics. Guarded: the session is created by the Practice
  // action, never by navigating to the URL; direct/stale access redirects to
  // Quiz Selection. A refresh passes because the session rehydrates from
  // sessionStorage before the guard runs. Lazy-loaded (its own chunk, fetched only after the guard approves, and precached by the
  // service worker); the guard stays eager, so a refused URL never downloads the page.
  {
    path: 'practice/weak-areas',
    loadComponent: () =>
      import('../features/weak-areas-practice/pages/weak-areas-practice/weak-areas-practice.component').then(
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
      import('../features/weak-areas-practice/pages/weak-areas-practice-results/weak-areas-practice-results.component').then(
        (m) => m.WeakAreasPracticeResultsComponent
      ),
    canActivate: [PracticeResultGuard]
  },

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
      import('../features/progress/pages/progress-page/progress-page.component').then(
        (m) => m.ProgressPageComponent
      )
  },
  // Backward compatibility redirects
  { path: 'select', redirectTo: 'quiz', pathMatch: 'full' },
  { path: 'intro/:quizId', redirectTo: 'quiz/intro/:quizId', pathMatch: 'full' },
  {
    path: 'question/:quizId/:questionIndex',
    redirectTo: 'quiz/question/:quizId/:questionIndex',
    pathMatch: 'full'
  },
  { path: 'results/:quizId', redirectTo: 'quiz/results/:quizId', pathMatch: 'full' }
];
