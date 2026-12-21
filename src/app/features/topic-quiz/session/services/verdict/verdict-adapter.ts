import { InjectionToken, inject, type Provider } from '@angular/core';

import { ApiTopicQuizVerdictAdapter } from './api-verdict.adapter';
import { LocalTopicQuizVerdictAdapter } from './local-verdict.adapter.service';
import type { TopicQuizVerdictAdapter } from './question-verdict.types';

/**
 * Where a Topic Quiz verdict comes from.
 *
 * `QuestionVerdictService` owns the STATE MACHINE — phases, stale-response
 * ordering, what consumers may read. An adapter owns only the answer to
 * "is this selection correct?", which is the part that moves from the browser
 * to the server.
 *
 * Both methods are asynchronous even though the local adapter resolves
 * immediately. That is deliberate: the API adapter cannot be synchronous, and a
 * seam that pretends otherwise would let synchronous assumptions leak back into
 * consumers — which is exactly the coupling this migration exists to remove.
 *
 * An adapter must never expose the answer key beyond what these DTOs carry. In
 * particular it must not offer a "what are the correct options for this
 * question?" method: reveals are authorized per question, by an answer or by
 * expiry, and never in bulk.
 */
/** Re-exported from `question-verdict.types` (where it lives so the two adapters can use it without importing this file, which imports them). */
export type { TopicQuizVerdictAdapter } from './question-verdict.types';

export const TOPIC_QUIZ_VERDICT_ADAPTER =
  new InjectionToken<TopicQuizVerdictAdapter>('TOPIC_QUIZ_VERDICT_ADAPTER', {
    providedIn: 'root',
    factory: () => inject(LocalTopicQuizVerdictAdapter)
  });

/**
 * Select the API adapter for the running application.
 *
 * The token's default stays LOCAL so the unit suite keeps working without an
 * HTTP mock in every spec. Production opts in HERE, once, at bootstrap — which
 * is also the only place worth auditing to answer "where do verdicts come
 * from?".
 *
 * There is deliberately no fallback to the local adapter when the API is
 * unreachable. A fallback would read the answer key that is about to leave the
 * bundle, so it would work in testing and fail silently in production the day
 * the asset is deleted. An error state is the honest outcome.
 */
export function provideApiTopicQuizVerdictAdapter(): Provider {
  return {
    provide: TOPIC_QUIZ_VERDICT_ADAPTER,
    useExisting: ApiTopicQuizVerdictAdapter
  };
}
