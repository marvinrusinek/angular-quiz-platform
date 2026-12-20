import { Service, inject } from '@angular/core';
import { HttpResourceRef, httpResource } from '@angular/common/http';

import { API_BASE_URL } from '@core/tokens/api-base-url.token';
import type { Resource } from '@shared/models';
import { apiContext } from '@core/http/api-target';

/**
 * The Results-page "Brush up your knowledge" links, from the private API.
 *
 * ── Why this exists ────────────────────────────────────────────────
 *
 * These links were the last piece of `assets/data/quiz.json` with no source
 * anywhere else — they live in a top-level `resources` block in that file, so
 * the quiz-bank migration did not carry them, and they blocked removing the
 * public asset in both the Angular and backend stages. They now come from
 * `GET /api/quizzes/:quizId/resources`, served from PostgreSQL.
 *
 * ── Why this one does NOT fail closed ──────────────────────────────
 *
 * `TopicQuizQuestionsService` throws on failure, deliberately: questions the
 * client cannot load mean there is no quiz to play. Resources are supplemental
 * — an optional panel on a results page — so a failed load must not take the
 * results screen with it. It resolves to an EMPTY LIST instead.
 *
 * Empty is not a fallback. There is no read of the local bank here, by any
 * path: the panel simply has nothing to show, exactly as it already does for
 * the twelve quizzes that have no links at all. Pinned by
 * `topic-quiz-resources.service.spec.ts`.
 */

interface QuizResourceDto {
  readonly title: string;
  readonly url: string;
  readonly host: string;
}

interface QuizResourcesBody {
  readonly quizId: string;
  readonly resources: readonly QuizResourceDto[];
}

/**
 * Map the response, dropping anything malformed. Never throws: an unexpected body is an EMPTY list (the normal empty state), which is how it
 * stays apart from an HTTP failure (the resource's `error` status, shown as "could not be loaded").
 *
 * Named field by field rather than spread, matching the questions service: a field the server later added would not reach a consumer.
 * Server order is preserved — the endpoint sorts by `display_order` and nothing re-sorts here.
 */
export function parseResources(body: unknown): Resource[] {
  const list = (body as QuizResourcesBody | null | undefined)?.resources;
  if (!Array.isArray(list)) return [];

  const out: Resource[] = [];
  for (const resource of list as readonly (QuizResourceDto | null | undefined)[]) {
    if (!resource || typeof resource.title !== 'string' || !resource.title) continue;
    if (typeof resource.url !== 'string' || !resource.url) continue;
    out.push({
      title: resource.title,
      url: resource.url,
      host: typeof resource.host === 'string' ? resource.host : ''
    });
  }
  return out;
}

@Service()
export class TopicQuizResourcesService {
  private readonly apiBaseUrl = inject(API_BASE_URL);

  /**
   * The reactive load of one quiz's resource links, as an `httpResource` (call it in an injection context, such as a component field).
   *
   *  - No quiz id: no request (the resource stays idle).
   *  - A new quiz id: the request for the previous one is cancelled, and its late response is never applied.
   *  - `reload()` is the retry; the runtime refuses it while a load is already running.
   *  - `resolved` carries the (possibly empty) list; an HTTP failure is `error`. Never reads the local bank.
   *
   * The request still goes through HttpClient, so the interceptors run, and it carries the `API_TARGET` tag.
   */
  loadResources(quizId: () => string | undefined): HttpResourceRef<Resource[] | undefined> {
    return httpResource<Resource[]>(
      () => {
        const id = quizId();
        if (!id) return undefined;
        return {
          url: `${this.apiBaseUrl}/quizzes/${encodeURIComponent(id)}/resources`,
          context: apiContext('node')
        };
      },
      { parse: parseResources }
    );
  }
}
