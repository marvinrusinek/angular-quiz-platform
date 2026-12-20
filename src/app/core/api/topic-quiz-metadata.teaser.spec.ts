import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { API_BASE_URL } from '@core/tokens/api-base-url.token';
import { TopicQuizMetadataService } from '@core/api/topic-quiz-metadata.service';

const BASE = 'http://api.test/api';

describe('TopicQuizMetadataService: tile teasers', () => {
  let http: HttpTestingController;
  let service: TopicQuizMetadataService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: BASE },
        TopicQuizMetadataService
      ]
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(TopicQuizMetadataService);
  });

  afterEach(() => http.verify());

  const flush = (quizzes: unknown[]): void => {
    http.expectOne(BASE + '/quizzes').flush({ quizzes });
  };

  it('paints the bundled teaser BEFORE the API answers, so the tile text does not change when it does', () => {
    service.load().subscribe();
    expect(service.teaserFor('rxjs')).toBe('Challenge yourself to think reactively with RxJS.');
    flush([{ quizId: 'rxjs', teaser: 'Challenge yourself to think reactively with RxJS.', summary: 's' }]);
    expect(service.teaserFor('rxjs')).toBe('Challenge yourself to think reactively with RxJS.');
  });

  it('takes the teaser from the response, trimmed, and keeps the summary separate', () => {
    service.load().subscribe();
    flush([{ quizId: 'rxjs', summary: 'The long summary.', teaser: '  A fresh teaser.  ' }]);
    expect(service.teaserFor('rxjs')).toBe('A fresh teaser.');
    expect(service.summaryFor('rxjs')).toBe('The long summary.');
  });

  it('has no teaser for null, empty, whitespace-only or non-string values (the tile then shows the summary)', () => {
    service.load().subscribe();
    flush([
      { quizId: 'a', summary: 's', teaser: null },
      { quizId: 'b', summary: 's', teaser: '' },
      { quizId: 'c', summary: 's', teaser: '   ' },
      { quizId: 'd', summary: 's', teaser: 42 },
      { quizId: 'e', summary: 's' }
    ]);
    for (const id of ['a', 'b', 'c', 'd', 'e']) {
      expect(service.teaserFor(id)).toBe('');
      expect(service.teaserByQuiz().has(id)).toBe(false);
      expect(service.summaryFor(id)).toBe('s');
    }
  });

  it('keeps the bundled teaser when the response has no teaser field at all (a backend that predates it)', () => {
    service.load().subscribe();
    flush([{ quizId: 'rxjs', summary: 'The long summary.' }]);
    expect(service.teaserFor('rxjs')).toBe('Challenge yourself to think reactively with RxJS.');
    expect(service.summaryFor('rxjs')).toBe('The long summary.');
  });

  it('an explicit null or blank teaser still means no teaser: the database stays authoritative', () => {
    service.load().subscribe();
    flush([{ quizId: 'rxjs', summary: 's', teaser: null }, { quizId: 'pipes', summary: 's', teaser: '   ' }]);
    expect(service.teaserFor('rxjs')).toBe('');
    expect(service.teaserFor('pipes')).toBe('');
  });

  it('a failed load keeps the bundled teasers, never blanks them', () => {
    service.load().subscribe();
    http.expectOne(BASE + '/quizzes').error(new ProgressEvent('error'));
    expect(service.teaserFor('rxjs')).not.toBe('');
  });

  it('an unknown quiz has no teaser', () => {
    expect(service.teaserFor('not-a-real-quiz-xyz')).toBe('');
    expect(service.teaserFor(null)).toBe('');
    expect(service.teaserFor(undefined)).toBe('');
  });
});
