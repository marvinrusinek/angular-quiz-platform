import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideHttpClient,
  withFetch,
  withInterceptors
} from '@angular/common/http';
import { provideRouter, withPreloading } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  ErrorHandler,
  inject,
  isDevMode,
  provideAppInitializer,
  provideZonelessChangeDetection
} from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';

import { routes } from './app/router/quiz-routing.routes';
import { QuizSessionPrefetchStrategy } from './app/core/routing/quiz-session-prefetch';
import { AppComponent } from './app/app.component';
import { PwaUpdateService } from '@shared/services/pwa-update.service';
import {
  GlobalErrorHandler,
  installGlobalErrorLogging
} from '@shared/utils/error-logging';
import { installCloudflareAnalytics } from '@shared/utils/cloudflare-analytics';
import { isQuizSelectionPath, warmGsap } from './app/features/quiz-selection/pages/quiz-selection/logo-entrance';
import {
  provideApiBaseUrl,
  provideInterviewApiBaseUrl
} from '@shared/tokens/api-base-url.token';
import { apiErrorInterceptor } from '@shared/http/api-error.interceptor';
import { provideApiTopicQuizVerdictAdapter } from '@features/topic-quiz/session/services/verdict/verdict-adapter';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';

installGlobalErrorLogging();
// Non-critical and self-contained: loads the Cloudflare beacon on the production host only,
// never throws, and does not wait on anything before Angular bootstraps.
installCloudflareAnalytics();
// TODO #21: opening Quiz Selection directly: start fetching the lazy GSAP chunk now, in parallel with the app starting up, so it is ready before the header logo's
// first paint (see features/quiz-selection/pages/quiz-selection/logo-entrance.ts). Every other page skips it.
if (isQuizSelectionPath(location.pathname, new URL(document.baseURI).pathname)) warmGsap();

bootstrapApplication(AppComponent, {
  providers: [
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideZonelessChangeDetection(),
    // NOTE: no provideClientHydration() here. This app is client-only (static
    // GitHub Pages build, no SSR), so there is never serialized server state to
    // hydrate from. Angular 22 warns about exactly that combination (NG0505),
    // and the provider did nothing for us, so it is gone rather than silenced.
    provideHttpClient(withFetch(), withInterceptors([apiErrorInterceptor])),
    // Base URLs for this app's two permanent backends. Provided centrally so
    // no service or component hard-codes a host. Node/Topic Quiz and
    // Spring/Interview Mode are separate tokens — see api-base-url.token.ts.
    provideApiBaseUrl(),
    provideInterviewApiBaseUrl(),
    // Topic Quiz correctness comes from POST /check, not from option.correct.
    // The token defaults to the LOCAL adapter so the unit suite needs no HTTP
    // mock; the running application opts into the API here, and there is no
    // fallback to the local answer key if the API is unreachable.
    provideApiTopicQuizVerdictAdapter(),
    provideRouter(routes, withPreloading(QuizSessionPrefetchStrategy)),
    provideAnimations(),
    // S6p: the client-bank fetch that used to run here (an APP_INITIALIZER
    // GET of assets/data/quiz.json, populating the quiz-data-cache module for
    // QuizService.quizInitialState et al.) is removed along with the asset
    // and every remaining production consumer of that cache — see the Stage
    // 14 S6p final report. quiz-data-cache.ts's module state now simply
    // stays at its own empty defaults for the app's whole lifetime.
    /**
     * Purge Interview storage keys that must no longer exist on disk.
     *
     * `interviewSession` (v1) held a full generated assessment INCLUDING the
     * answer key; `interviewResultRefs:v1` briefly held read-only bearer
     * tokens. Removing them from the code is not enough — a returning user
     * still has the values in their browser, so they are deleted on startup.
     * Idempotent, and scoped to an explicit key list.
     */
    provideAppInitializer(() => {
      const removed = inject(
        InterviewSessionReferenceStorage
      ).purgeLegacyKeys();
      if (removed.length > 0) {
        console.log(
          `[bootstrap] purged legacy Interview keys: ${removed.join(', ')}`
        );
      }
    }),
    // Prompt deployed users to reload onto a freshly-deployed bundle.
    provideAppInitializer(() => inject(PwaUpdateService).init()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    })
  ]
}).catch((err: any) => console.error(err));
