import type { Type } from '@angular/core';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../../../router/quiz-routing.routes';
import { PracticeSessionService } from '@features/weak-areas-practice/services/practice-session.service';

/**
 * Lifecycle of lazy-loading the two Practice pages.
 *
 *  1. A REFUSED URL (the guard redirects) must never download the page: the guard runs first and loadComponent is only called
 *     once it approves.
 *  2. An APPROVED visit downloads the page exactly once, and the persisted session / result the guard approved on is still there when
 *     the (slow) chunk arrives: lazy loading adds a gap between "approved" and "rendered", and nothing may be lost in it.
 *
 * The REAL routes and the REAL guards are used; only the chunk is replaced by a counted, delayed stub.
 */
const hasSession = signal(false);
const hasResult = signal(false);
const sessionStub = {
  hasSession,
  hasResult
} as unknown as PracticeSessionService;

@Component({ selector: 'aqp-late-quiz', standalone: true, template: '' })
class QuizStub {}
@Component({
  selector: 'aqp-late-practice',
  standalone: true,
  template: '<h1 id="stub-heading">Practice</h1>'
})
class PageStub {}

const requests: Record<string, number> = {
  'practice/weak-areas': 0,
  'practice/results': 0
};

/** The real route, with a counted chunk that "arrives" after a short real delay. */
function lazyStub(
  path: 'practice/weak-areas' | 'practice/results'
): Routes[number] {
  const real = routes.find((r) => r.path === path)!;
  return {
    ...real,
    loadComponent: () => {
      requests[path]++;
      return new Promise<Type<unknown>>((resolve) =>
        setTimeout(() => resolve(PageStub), 5)
      );
    }
  } as Routes[number];
}

async function visit(url: string): Promise<string> {
  TestBed.resetTestingModule();
  requests['practice/weak-areas'] = 0;
  requests['practice/results'] = 0;
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'quiz', component: QuizStub },
        lazyStub('practice/weak-areas'),
        lazyStub('practice/results')
      ]),
      { provide: PracticeSessionService, useValue: sessionStub }
    ]
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return TestBed.inject(Router).url;
}

describe('Practice routes: guard redirects never download a chunk; approved visits download exactly one', () => {
  beforeEach(() => {
    hasSession.set(false);
    hasResult.set(false);
  });

  it('no session, no result: /practice/weak-areas redirects to Quiz Selection and downloads NOTHING', async () => {
    expect(await visit('/practice/weak-areas')).toBe('/quiz');
    expect(requests).toEqual({
      'practice/weak-areas': 0,
      'practice/results': 0
    });
  });

  it('no session, no result: /practice/results redirects to Quiz Selection and downloads NOTHING', async () => {
    expect(await visit('/practice/results')).toBe('/quiz');
    expect(requests).toEqual({
      'practice/weak-areas': 0,
      'practice/results': 0
    });
  });

  it('a SUBMITTED session sent forward: weak-areas never downloads; only the Results chunk is fetched, once', async () => {
    hasResult.set(true);
    expect(await visit('/practice/weak-areas')).toBe('/practice/results');
    expect(requests).toEqual({
      'practice/weak-areas': 0,
      'practice/results': 1
    });
  });

  it('an ACTIVE session sent back: results never downloads; only the Weak Areas chunk is fetched, once', async () => {
    hasSession.set(true);
    expect(await visit('/practice/results')).toBe('/practice/weak-areas');
    expect(requests).toEqual({
      'practice/weak-areas': 1,
      'practice/results': 0
    });
  });

  it('an approved Weak Areas visit downloads its chunk exactly once, renders it, and the session is still there when it arrives', async () => {
    hasSession.set(true);
    expect(await visit('/practice/weak-areas')).toBe('/practice/weak-areas');
    expect(requests['practice/weak-areas']).toBe(1);
    expect(requests['practice/results']).toBe(0);
    expect(hasSession()).toBe(true); // the persisted state the guard approved on survived the download gap
    expect(document.querySelector('#stub-heading')).not.toBeNull();
  });

  it('an approved Results visit downloads its chunk exactly once and the result is still there when it arrives', async () => {
    hasResult.set(true);
    expect(await visit('/practice/results')).toBe('/practice/results');
    expect(requests['practice/results']).toBe(1);
    expect(requests['practice/weak-areas']).toBe(0);
    expect(hasResult()).toBe(true);
  });
});
