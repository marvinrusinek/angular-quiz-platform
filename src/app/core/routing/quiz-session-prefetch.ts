import {
  inject,
  Injector,
  onIdle,
  runInInjectionContext,
  Service
} from '@angular/core';
import type { Route } from '@angular/router';
import { PreloadingStrategy, RouterPreloader } from '@angular/router';
import { catchError, EMPTY, Observable, of } from 'rxjs';

import { swallow } from '@shared/utils/error-logging';

/** Route `data` marker for the Quiz Session route config AND its component (the only routes this strategy ever preloads). */
export const QUIZ_SESSION_PREFETCH_TAG = 'quiz-session';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Selective prefetch of the lazy Quiz Session route (its route config AND `QuizComponent`).
 *
 * Quiz Session is deliberately NOT in the landing page's download. The user's next step from the Introduction is Start Quiz, so the
 * Introduction asks for it after it has rendered and the browser is idle; the Start Quiz click then finds the code already there.
 *
 * It is NOT `PreloadAllModules`: the router's preloader consults this strategy for every lazy route after every navigation, and the
 * strategy answers "no" for everything except the tagged Quiz Session routes, and "no" for those too until the Introduction has asked.
 * Preloading only DOWNLOADS code. It never runs guards or resolvers, never creates the route's injector, and starts no timers, quiz
 * state or question requests.
 */
@Service()
export class QuizSessionPrefetchStrategy implements PreloadingStrategy {
  private readonly injector = inject(Injector);
  private requested = false;

  /** Router preloader hook: runs after every navigation, so it must be cheap and must say "no" until requested. */
  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (!this.requested || route.data?.['prefetch'] !== QUIZ_SESSION_PREFETCH_TAG)
      return of(null);
    // A failed download is harmless: Start Quiz simply loads it the normal way, which retries.
    return load().pipe(catchError(() => EMPTY));
  }

  /**
   * Called by the Introduction after it renders. Idempotent. Skipped on reduced-data connections (Save-Data, 2G); otherwise it
   * waits for browser idle time, then asks the router to preload. Every failure is swallowed: this can never affect the page.
   */
  request(): void {
    if (this.requested || this.reducedData()) return;
    this.requested = true;
    try {
      runInInjectionContext(this.injector, () => onIdle())
        .then(() => {
          // The router skips anything already loaded, so a repeated run never downloads twice.
          this.injector
            .get(RouterPreloader)
            .preload()
            .subscribe({
              error: (e: unknown) => swallow('quiz-session-prefetch#preload', e)
            });
        })
        .catch((e: unknown) => swallow('quiz-session-prefetch#idle', e));
    } catch (e: unknown) {
      swallow('quiz-session-prefetch#request', e);
    }
  }

  private reducedData(): boolean {
    const connection = (
      globalThis.navigator as
        | (Navigator & { connection?: NetworkInformationLike })
        | undefined
    )?.connection;
    return (
      connection?.saveData === true ||
      connection?.effectiveType === 'slow-2g' ||
      connection?.effectiveType === '2g'
    );
  }
}
