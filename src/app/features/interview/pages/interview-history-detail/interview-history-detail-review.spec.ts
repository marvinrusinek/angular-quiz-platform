import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { ApplicationRef } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { INTERVIEW_API_BASE_URL, provideApiBaseUrl } from '@core/tokens/api-base-url.token';
import { InterviewAttemptHistoryEntry } from '@shared/models';
import type { InterviewResultDto } from '@shared/models/api/interview-api.dto';
import { SK_INTERVIEW_HISTORY } from '@shared/constants/session-keys';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';
import { InterviewHistoryDetailComponent } from './interview-history-detail.component';

/**
 * The past review (`GET /interview-sessions/:id/result`) on the Interview History Detail page, loaded through an httpResource.
 * Pins: summary-only without a matching session reference, bearer header, one request per attempt, previous-attempt data never shown for
 * another attempt, cancellation, silent failure and destruction.
 */

const BASE = 'http://spring.test/api';
const TOKEN = 'a'.repeat(43);
const resultUrl = (sessionId: string) => `${BASE}/interview-sessions/${sessionId}/result`;

function entry(id: string, sessionId: string, i: number): InterviewAttemptHistoryEntry {
  return {
    id,
    sessionId,
    completedAt: `2026-07-${String(10 + i).padStart(2, '0')}T10:00:00.000Z`,
    score: 1,
    totalQuestions: 2,
    percentage: 50,
    completionReason: 'submitted',
    durationSeconds: 300,
    configuredDifficulty: 'mixed',
    selectedTopicIds: ['rxjs'],
    topicPerformance: [{ topicId: 'rxjs', topicName: 'RxJS', correct: 1, total: 2, percentage: 50 }]
  };
}

function resultDto(sessionId: string): InterviewResultDto {
  return {
    sessionId,
    status: 'submitted',
    submittedAt: '2026-07-10T10:05:00.000Z',
    submittedByExpiry: false,
    total: 2,
    answered: 1,
    unanswered: 1,
    correct: 1,
    incorrect: 0,
    percentage: 50,
    durationSeconds: 900,
    timeUsedSeconds: 300,
    timeRemainingSeconds: 600,
    config: { mode: 'custom', difficulty: 'mixed', topicIds: ['rxjs'], questionCount: 2 },
    performance: {
      byTopic: [{ topicId: 'rxjs', title: 'RxJS', correct: 1, incorrect: 0, unanswered: 1, total: 2, percentage: 50 }]
    },
    review: [
      {
        questionId: 'rxjs:q:0',
        sourceQuizId: 'rxjs',
        questionText: 'Which answer is correct?',
        type: 'single',
        options: [
          { optionId: 101, text: 'A' },
          { optionId: 102, text: 'B' }
        ],
        selectedOptionIds: [101],
        correctOptionIds: [101],
        explanation: 'Because A.',
        flagged: false
      }
    ]
  } as InterviewResultDto;
}

let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
let http: HttpTestingController;

function render(id: string, opts: { origin?: string } = {}): ComponentFixture<InterviewHistoryDetailComponent> {
  TestBed.resetTestingModule();
  params = new BehaviorSubject(convertToParamMap({ id }));
  TestBed.configureTestingModule({
    imports: [InterviewHistoryDetailComponent],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: params, snapshot: { fragment: null } } },
      provideHttpClient(),
      provideHttpClientTesting(),
      provideApiBaseUrl('http://test.local/api'),
      { provide: INTERVIEW_API_BASE_URL, useValue: opts.origin ?? BASE }
    ]
  });
  http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(InterviewHistoryDetailComponent);
  fixture.detectChanges();
  return fixture;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await TestBed.inject(ApplicationRef).whenStable();
  fixture.detectChanges();
}

/** One synchronous change-detection pass: use it while a request is still open (whenStable would wait for it). */
function tick(fixture: ComponentFixture<unknown>): void {
  fixture.detectChanges();
}

const text = (f: ComponentFixture<unknown>) => (f.nativeElement as HTMLElement).textContent ?? '';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem(
    SK_INTERVIEW_HISTORY,
    JSON.stringify({ version: 2, attempts: [entry('a1', 'is_one', 1), entry('a2', 'is_two', 2)] })
  );
});
afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function activeReference(sessionId: string): void {
  new InterviewSessionReferenceStorage().write(sessionId, TOKEN);
}

describe('History Detail: the past review', () => {
  it('asks the server ONCE, with the bearer header, for the attempt whose session reference is stored, and shows the review', async () => {
    activeReference('is_one');
    const fixture = render('a1');
    tick(fixture);
    const req = http.expectOne(resultUrl('is_one'));
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(fixture.componentInstance.reviewLoading()).toBe(true);
    req.flush(resultDto('is_one'));
    await settle(fixture);
    expect(fixture.componentInstance.reviewLoading()).toBe(false);
    expect(fixture.componentInstance.hasReview()).toBe(true);
    expect(fixture.componentInstance.pastResult()?.sessionId).toBe('is_one');
    http.expectNone(resultUrl('is_one'));
  });

  it('is SUMMARY-ONLY, with no request, when no session reference is stored', async () => {
    const fixture = render('a1');
    await settle(fixture);
    http.expectNone(() => true);
    expect(fixture.componentInstance.reviewLoading()).toBe(false);
    expect(fixture.componentInstance.pastResult()).toBeNull();
    expect(fixture.componentInstance.hasReview()).toBe(false);
    expect(text(fixture)).toContain('no longer accessible');
  });

  it('is summary-only when the stored reference belongs to ANOTHER session', async () => {
    activeReference('is_two');
    const fixture = render('a1');
    await settle(fixture);
    http.expectNone(() => true);
    expect(fixture.componentInstance.hasReview()).toBe(false);
  });

  it('makes no request, and stays summary-only, when no Spring origin is configured', async () => {
    activeReference('is_one');
    const fixture = render('a1', { origin: '' });
    await settle(fixture);
    http.expectNone(() => true);
    expect(fixture.componentInstance.reviewLoading()).toBe(false);
    expect(fixture.componentInstance.hasReview()).toBe(false);
  });

  it('stays silent on an HTTP failure: no review, not loading, the explanatory note, no thrown error', async () => {
    activeReference('is_one');
    const fixture = render('a1');
    tick(fixture);
    http.expectOne(resultUrl('is_one')).flush('gone', { status: 404, statusText: 'Not Found' });
    await settle(fixture);
    expect(fixture.componentInstance.reviewLoading()).toBe(false);
    expect(fixture.componentInstance.pastResult()).toBeNull();
    expect(fixture.componentInstance.hasReview()).toBe(false);
    expect(text(fixture)).toContain('no longer accessible');
  });

  it("never shows the previous attempt's review for a newly selected attempt", async () => {
    activeReference('is_one');
    const fixture = render('a1');
    tick(fixture);
    http.expectOne(resultUrl('is_one')).flush(resultDto('is_one'));
    await settle(fixture);
    expect(fixture.componentInstance.hasReview()).toBe(true);

    // Another attempt, whose session is not the stored one: its page is summary-only, with nothing left from the first.
    params.next(convertToParamMap({ id: 'a2' }));
    await settle(fixture);
    expect(fixture.componentInstance.pastResult()).toBeNull();
    expect(fixture.componentInstance.hasReview()).toBe(false);
    http.expectNone(() => true);
  });

  it('a late response for the previous attempt is never applied after the attempt changes', async () => {
    activeReference('is_one');
    const fixture = render('a1');
    tick(fixture);
    const first = http.expectOne(resultUrl('is_one'));

    params.next(convertToParamMap({ id: 'a2' }));
    tick(fixture);
    // The first request is either cancelled or, if the runtime lets it finish, ignored: either way nothing is shown for attempt two.
    if (!first.cancelled) first.flush(resultDto('is_one'));
    await new Promise((resolve) => setTimeout(resolve));
    tick(fixture);
    expect(fixture.componentInstance.pastResult()).toBeNull();
    expect(fixture.componentInstance.hasReview()).toBe(false);
    expect(fixture.componentInstance.reviewLoading()).toBe(false);
  });

  it('cancels an in-flight request when the page is destroyed', async () => {
    activeReference('is_one');
    const fixture = render('a1');
    tick(fixture);
    const req = http.expectOne(resultUrl('is_one'));
    fixture.destroy();
    expect(req.cancelled).toBe(true);
  });
});
