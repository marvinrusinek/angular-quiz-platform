import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { TopicQuizResourcesService } from '@features/topic-quiz/session/services/api/topic-quiz-resources.service';
import { API_BASE_URL } from '@core/tokens/api-base-url.token';
import { API_TARGET } from '@core/http/api-target';
import * as quizDataCache from '@shared/quiz-data-cache';

/**
 * Results-page resource links, from the API, as an `httpResource`.
 *
 * These links were the LAST piece of the quiz bank with no source outside `assets/data/quiz.json`, which is what made them a blocker for
 * deleting that asset. The property that matters most here is therefore negative: a failure must produce no links, never a read of the
 * local bank. They are also supplemental, so unlike `TopicQuizQuestionsService` this one does not fail closed: an HTTP failure is the
 * resource's `error` status (the view says "could not be loaded"), while an empty or unexpected body is a RESOLVED empty list.
 */

const BASE = 'https://api.test/api';

let service: TopicQuizResourcesService;
let http: HttpTestingController;
const seen: { url: string; target: unknown }[] = [];

const recordInterceptor: HttpInterceptorFn = (req, next) => {
  seen.push({ url: req.url, target: req.context.get(API_TARGET) });
  return next(req);
};

beforeEach(() => {
  seen.length = 0;
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([recordInterceptor])),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: BASE }
    ]
  });
  service = TestBed.inject(TopicQuizResourcesService);
  http = TestBed.inject(HttpTestingController);
});

afterEach(() => http.verify());

const urlFor = (quizId: string) => `${BASE}/quizzes/${quizId}/resources`;

/** Creates the resource for a quiz id (in an injection context, as a component field would) and lets the request go out. */
function load(quizId: string | undefined) {
  const id = signal<string | undefined>(quizId);
  const ref = TestBed.runInInjectionContext(() => service.loadResources(() => id()));
  TestBed.tick();
  return { ref, id };
}

async function resolve(ref: ReturnType<typeof load>['ref']) {
  await TestBed.inject(ApplicationRef).whenStable();
  TestBed.tick();
  return ref;
}

describe('loading resources', () => {
  it("requests the quiz's resources endpoint with GET", async () => {
    load('rxjs');
    const req = http.expectOne(urlFor('rxjs'));
    expect(req.request.method).toBe('GET');
    req.flush({ quizId: 'rxjs', resources: [] });
  });

  it('maps title, url and host', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush({
      quizId: 'rxjs',
      resources: [{ title: 'RxJS docs', url: 'https://rxjs.dev', host: 'RxJS website' }]
    });
    await resolve(ref);
    expect(ref.status()).toBe('resolved');
    expect(ref.value()).toEqual([{ title: 'RxJS docs', url: 'https://rxjs.dev', host: 'RxJS website' }]);
  });

  it('PRESERVES SERVER ORDER — it does not sort', async () => {
    // The endpoint orders by `display_order`, which is the source array order. Re-sorting here would silently reorder the rendered panel.
    const { ref } = load('router');
    http.expectOne(urlFor('router')).flush({
      quizId: 'router',
      resources: [
        { title: 'Zebra', url: 'https://z.test', host: 'Z' },
        { title: 'Apple', url: 'https://a.test', host: 'A' },
        { title: 'Mango', url: 'https://m.test', host: 'M' }
      ]
    });
    await resolve(ref);
    expect(ref.value()!.map((r) => r.title)).toEqual(['Zebra', 'Apple', 'Mango']);
  });

  it('encodes the quiz id', async () => {
    const { ref } = load('a b/c');
    http.expectOne(`${BASE}/quizzes/a%20b%2Fc/resources`).flush({ quizId: 'a b/c', resources: [] });
    await resolve(ref);
    expect(ref.status()).toBe('resolved');
  });

  it('makes no request for an empty or missing quiz id, and stays idle', async () => {
    const empty = load('');
    const none = load(undefined);
    http.expectNone(`${BASE}/quizzes//resources`);
    expect(empty.ref.status()).toBe('idle');
    expect(none.ref.status()).toBe('idle');
  });

  it('goes through the HttpClient interceptors, tagged API_TARGET node', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush({ quizId: 'rxjs', resources: [] });
    await resolve(ref);
    expect(seen).toEqual([{ url: urlFor('rxjs'), target: 'node' }]);
  });
});

describe('a quiz with no resources', () => {
  it('is a RESOLVED empty list, not a failure', async () => {
    const { ref } = load('signals');
    http.expectOne(urlFor('signals')).flush({ quizId: 'signals', resources: [] });
    await resolve(ref);
    expect(ref.status()).toBe('resolved');
    expect(ref.value()).toEqual([]);
  });
});

describe('an HTTP failure is the error status; an odd body is an empty list', () => {
  it('is `error` on a server error', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush('boom', { status: 500, statusText: 'Server Error' });
    await resolve(ref);
    expect(ref.status()).toBe('error');
  });

  it('is `error` on 404', async () => {
    const { ref } = load('nope');
    http.expectOne(urlFor('nope')).flush('missing', { status: 404, statusText: 'Not Found' });
    await resolve(ref);
    expect(ref.status()).toBe('error');
  });

  it('is `error` on a network failure', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).error(new ProgressEvent('network error'));
    await resolve(ref);
    expect(ref.status()).toBe('error');
  });

  it('drops malformed items instead of rendering blanks', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush({
      quizId: 'rxjs',
      resources: [
        { title: 'Good', url: 'https://good.test', host: 'G' },
        { title: '', url: 'https://no-title.test', host: 'X' },
        { title: 'No url', url: '', host: 'X' },
        null,
        { title: 'No host', url: 'https://no-host.test' }
      ]
    });
    await resolve(ref);
    expect(ref.value()).toEqual([
      { title: 'Good', url: 'https://good.test', host: 'G' },
      { title: 'No host', url: 'https://no-host.test', host: '' }
    ]);
  });

  it('a body that is not the expected shape is RESOLVED and empty (the empty state), NOT an error', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush({ quizId: 'rxjs' });
    await resolve(ref);
    expect(ref.status()).toBe('resolved');
    expect(ref.value()).toEqual([]);
  });

  it('a body that is not an object at all is RESOLVED and empty', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush(null);
    await resolve(ref);
    expect(ref.status()).toBe('resolved');
    expect(ref.value()).toEqual([]);
  });
});

describe('cancellation, stale responses and reload', () => {
  it('a different quiz id cancels the first request, and its late response is never applied', async () => {
    const { ref, id } = load('rxjs');
    const first = http.expectOne(urlFor('rxjs'));
    id.set('router');
    TestBed.tick();
    expect(first.cancelled).toBe(true);
    http.expectOne(urlFor('router')).flush({
      quizId: 'router',
      resources: [{ title: 'Router', url: 'https://r.test', host: 'R' }]
    });
    await resolve(ref);
    expect(ref.value()!.map((r) => r.title)).toEqual(['Router']);
  });

  it('reload() requests again once the load has finished', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush('boom', { status: 500, statusText: 'Server Error' });
    await resolve(ref);
    expect(ref.status()).toBe('error');
    ref.reload();
    TestBed.tick();
    http.expectOne(urlFor('rxjs')).flush({ quizId: 'rxjs', resources: [] });
    await resolve(ref);
    expect(ref.status()).toBe('resolved');
  });

  it('reload() is ignored while a load is already running: no second request', async () => {
    const { ref } = load('rxjs');
    const req = http.expectOne(urlFor('rxjs'));
    expect(ref.reload()).toBe(false);
    TestBed.tick();
    http.expectNone(urlFor('rxjs'));
    req.flush({ quizId: 'rxjs', resources: [] });
  });
});

describe('THE LOCAL BANK IS NEVER READ', () => {
  it('does not touch the quiz-data cache on success', async () => {
    const spy = jest.spyOn(quizDataCache, 'getQuizData');
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush({
      quizId: 'rxjs',
      resources: [{ title: 'A', url: 'https://a.test', host: 'A' }]
    });
    await resolve(ref);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('does not touch the quiz-data cache on FAILURE — empty is not a fallback', async () => {
    // The whole point of the slice. An error path that reached for the local bank would pass every test and then break the day the asset
    // is deleted.
    const spy = jest.spyOn(quizDataCache, 'getQuizData');
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush('boom', { status: 500, statusText: 'Server Error' });
    await resolve(ref);
    expect(ref.status()).toBe('error');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('issues no request to any local asset path', async () => {
    const { ref } = load('rxjs');
    http.expectOne(urlFor('rxjs')).flush({ quizId: 'rxjs', resources: [] });
    await resolve(ref);
    http.expectNone('assets/data/quiz.json');
    http.expectNone('/assets/data/quiz.json');
  });
});
