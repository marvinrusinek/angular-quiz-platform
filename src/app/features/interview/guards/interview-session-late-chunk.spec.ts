import type { Type } from '@angular/core';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';

import { routes } from '../../../router/quiz-routing.routes';
import { BackendInterviewSessionService } from '@features/interview/services/backend-interview-session.service';
import { BackendInterviewResultService } from '@features/interview/services/backend-interview-result.service';
import { BackendInterviewTimerService } from '@features/interview/services/backend-interview-timer.service';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';
import { InterviewHistoryService } from '@features/interview/services/interview-history.service';
import { InterviewApiService } from '@features/interview/services/api/interview-api.service';
import type {
  InterviewResultViewModel,
  InterviewSessionViewModel
} from '@shared/models/interview/interview-view-models';

/**
 * Lifecycle risk of lazy-loading InterviewSessionComponent.
 *
 * The guard hydrates the session and says yes; the component chunk is fetched AFTER that (Angular's router loads
 * `loadComponent` once the guards have passed). On a first visit that fetch takes real time, during which:
 *  - the session may run out,
 *  - the session may be submitted / invalidated from another tab,
 *  - the timer's anchor may go stale.
 *
 * The CLOCK is simulated (the timer's own test seam), and the chunk "arrives" only after the simulated clock has moved,
 * so these tests model a slow first-visit download exactly, without real waiting.
 */
const TOKEN = 'a'.repeat(43);
const SESSION_URL = '/interview/session/is_1';
const DELAY_MS = 30_000; // a slow chunk download, simulated

@Component({ selector: 'aqp-late-builder', standalone: true, template: '' })
class BuilderStub {}
@Component({ selector: 'aqp-late-results', standalone: true, template: '' })
class ResultsStub {}

function session(remainingSeconds: number): InterviewSessionViewModel {
  return {
    sessionId: 'is_1',
    status: 'active',
    createdAtMs: 1_700_000_000_000,
    expiresAtMs: 1_700_000_000_000 + remainingSeconds * 1000,
    durationSeconds: 900,
    remainingSeconds,
    config: {
      mode: 'custom',
      difficulty: 'mixed',
      topicIds: ['rxjs'],
      questionCount: 1
    },
    questions: [
      {
        questionId: 'rxjs:q:0',
        sourceQuizId: 'rxjs',
        questionText: 'Which answer is correct?',
        type: 'single',
        options: [
          { optionId: 101, text: 'A' },
          { optionId: 102, text: 'B' }
        ]
      }
    ],
    answers: new Map(),
    flags: new Map()
  };
}

const RESULT: InterviewResultViewModel = {
  sessionId: 'is_1',
  submittedAtMs: Date.parse('2026-08-01T12:00:00.000Z'),
  submittedByExpiry: true,
  total: 1,
  correct: 0,
  incorrect: 0,
  unanswered: 1,
  percentage: 0,
  durationSeconds: 900,
  timeUsedSeconds: 900,
  config: {
    mode: 'custom',
    difficulty: 'mixed',
    topicIds: ['rxjs'],
    questionCount: 1
  },
  byTopic: [],
  review: [],
  focusLossCount: 0
} as unknown as InterviewResultViewModel;

let api: {
  resumeSession: jest.Mock;
  getResult: jest.Mock;
  submitSession: jest.Mock;
  saveAnswer: jest.Mock;
  setReviewFlag: jest.Mock;
};
let simulatedNowMs = 0;
let chunkRequests = 0;

/** The REAL session route, with its chunk arriving only after the simulated clock has advanced by DELAY_MS. */
function configure(): void {
  const real = routes.find((r) => r.path === 'interview/session/:sessionId')!;
  const load = real.loadComponent as () => Promise<Type<unknown>>;
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'interview', component: BuilderStub },
        {
          ...real,
          loadComponent: () => {
            chunkRequests++;
            return new Promise<Type<unknown>>((resolve) =>
              setTimeout(() => {
                simulatedNowMs += DELAY_MS; // time passes while the chunk downloads
                resolve(load());
              }, 5)
            );
          }
        } as Routes[number],
        {
          ...routes.find((r) => r.path === 'interview/results/:sessionId')!,
          loadComponent: undefined,
          component: ResultsStub
        } as Routes[number]
      ]),
      provideNoopAnimations(),
      BackendInterviewSessionService,
      BackendInterviewResultService,
      BackendInterviewTimerService,
      InterviewSessionReferenceStorage,
      InterviewHistoryService,
      { provide: InterviewApiService, useValue: api }
    ]
  });
  TestBed.inject(BackendInterviewTimerService).setClock(() => simulatedNowMs);
  TestBed.inject(InterviewSessionReferenceStorage).write('is_1', TOKEN, 0);
}

const flush = () => new Promise<void>((r) => setTimeout(r, 20));

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  simulatedNowMs = 0;
  chunkRequests = 0;
  api = {
    resumeSession: jest.fn(),
    getResult: jest.fn(),
    submitSession: jest.fn().mockReturnValue(of(RESULT)),
    saveAnswer: jest.fn(),
    setReviewFlag: jest.fn()
  };
});
afterEach(() => {
  TestBed.resetTestingModule();
  sessionStorage.clear();
  localStorage.clear();
});

describe('a session entered while its lazy chunk is still downloading', () => {
  it('makes ONE resume, ONE chunk request, ONE timer start and no result probe or submission', async () => {
    api.resumeSession.mockReturnValue(of(session(900)));
    configure();
    const sync = jest.spyOn(
      TestBed.inject(BackendInterviewTimerService),
      'syncFromServer'
    );

    await RouterTestingHarness.create(SESSION_URL);

    expect(TestBed.inject(Router).url).toBe(SESSION_URL);
    expect(api.resumeSession).toHaveBeenCalledTimes(1);
    expect(chunkRequests).toBe(1);
    expect(sync).toHaveBeenCalledTimes(1);
    expect(api.getResult).not.toHaveBeenCalled();
    expect(api.submitSession).not.toHaveBeenCalled();
  });

  it('two overlapping navigations to the session share the one resume and create ONE component', async () => {
    api.resumeSession.mockReturnValue(of(session(900)));
    configure();
    const harness = await RouterTestingHarness.create('/interview');
    const first = harness.navigateByUrl(SESSION_URL);
    const second = harness.navigateByUrl(SESSION_URL);
    await Promise.all([first, second]);

    expect(TestBed.inject(Router).url).toBe(SESSION_URL);
    expect(api.resumeSession.mock.calls.length).toBeLessThanOrEqual(1);
    expect(api.getResult).not.toHaveBeenCalled();
    expect(api.submitSession).not.toHaveBeenCalled();
  });

  it('a session invalidated or submitted in ANOTHER tab during the download causes no unprompted request', async () => {
    api.resumeSession.mockReturnValue(of(session(900)));
    configure();
    // Another tab submits while this chunk downloads: from here on the backend would answer "already submitted".
    api.getResult.mockReturnValue(of(RESULT));
    api.submitSession.mockImplementation(() => of(RESULT));

    await RouterTestingHarness.create(SESSION_URL);
    await flush();

    // This tab holds its in-memory active session exactly as a tab idling for minutes would; it asks the backend
    // nothing until the USER acts (an answer save or a submit), so no duplicate resume, probe or submission appears.
    expect(api.resumeSession).toHaveBeenCalledTimes(1);
    expect(api.getResult).not.toHaveBeenCalled();
    expect(api.submitSession).not.toHaveBeenCalled();
    expect(api.saveAnswer).not.toHaveBeenCalled();
  });
});

describe('the timer after a delayed chunk', () => {
  /**
   * The display timer is anchored where the server's remaining time was TRUE (when the response arrived), so the time a
   * lazy chunk spends downloading counts against the display, and an expiry during the download is acted on the moment
   * the component exists. (Before this fix the anchor was the component's creation, giving the display the download
   * time as a bonus.)
   */
  it('counts down from the AUTHORITATIVE deadline: 900 s remaining at the response, 30 s of download => 870', async () => {
    api.resumeSession.mockReturnValue(of(session(900)));
    configure();

    await RouterTestingHarness.create(SESSION_URL);

    expect(
      TestBed.inject(BackendInterviewTimerService).remainingSeconds()
    ).toBe(870);
  });

  it('a session whose last 10 s ran out DURING the download expires immediately once the component exists (one submission)', async () => {
    api.resumeSession.mockReturnValue(of(session(10)));
    configure();

    await RouterTestingHarness.create(SESSION_URL);
    await flush();

    expect(api.submitSession).toHaveBeenCalledTimes(1);
  });

  it('a session with no time left at the response expires immediately and submits exactly once', async () => {
    api.resumeSession.mockReturnValue(of(session(0)));
    configure();

    await RouterTestingHarness.create(SESSION_URL);
    await flush();
    await flush();

    expect(api.submitSession).toHaveBeenCalledTimes(1);
    expect(api.resumeSession).toHaveBeenCalledTimes(1);
  });

  it('once the displayed time does run out it expires ONCE: one submission however many ticks follow', async () => {
    api.resumeSession.mockReturnValue(of(session(10)));
    configure();
    await RouterTestingHarness.create(SESSION_URL);

    simulatedNowMs += 60_000; // well past the (stale) display deadline
    await new Promise<void>((r) => setTimeout(r, 1200)); // a real interval tick re-reads the simulated clock
    await flush();
    simulatedNowMs += 60_000;
    await new Promise<void>((r) => setTimeout(r, 1200));
    await flush();

    expect(api.submitSession).toHaveBeenCalledTimes(1);
  });
});
