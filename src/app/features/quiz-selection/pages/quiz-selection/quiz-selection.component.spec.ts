import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WeakAreasService } from '@features/progress/services/weak-areas.service';
import { TopicPerformanceHistoryService } from '@features/progress/services/topic-performance-history.service';
import { PracticeSessionService } from '@features/weak-areas-practice/services/practice-session.service';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { provideRouter, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import {
  API_BASE_URL,
  INTERVIEW_API_BASE_URL
} from '@core/tokens/api-base-url.token';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';
import { CountUpDirective } from '@features/quiz-selection/directives/count-up.directive';
import { openImagePreview } from '@features/quiz-selection/components/image-preview-dialog/open-image-preview';
import { QuizSelectionComponent } from './quiz-selection.component';

// TODO #19: the lazy opener is mocked: these tests pin the tile button, not the dialog (see image-preview-dialog.component.spec.ts).
jest.mock('@features/quiz-selection/components/image-preview-dialog/open-image-preview', () => ({
  openImagePreview: jest.fn().mockResolvedValue(undefined)
}));
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { AchievementService } from '@features/progress/services/achievements/achievement.service';
import { ProgressService } from '@features/progress/services/progress.service';
import { BestScoreService } from '@features/progress/services/best-score.service';
import { LearningPathService } from '@features/progress/services/learning-path/learning-path.service';
import { DifficultyRecommendationService } from '@features/progress/services/learning-path/difficulty-recommendation.service';
import { SessionEngagementService } from '@features/topic-quiz/session/state/session-engagement.service';
import { TopicQuizMetadataService } from '@core/api/topic-quiz-metadata.service';
import { InterviewWarmupCoordinatorService } from '@features/interview/services/interview-warmup-coordinator.service';
import { QuizStatus } from '@shared/models';

/**
 * S6o bank-absence regression coverage for QuizSelectionComponent.
 *
 * ROOT DEFECT this guards against: the catalog previously came from
 * `QuizDataService.quizzesSig`, populated only by `loadQuizzes()` — a full
 * fetch of the answer-bearing `quiz.json`. This spec never touches
 * QuizDataService/`quizzesSig`/`loadQuizzes()` at all — only
 * TopicQuizMetadataService (mocked as real API metadata would arrive) plus
 * sessionStorage, proving the catalog, search, sort, question counts, and
 * status all work with the client bank completely absent.
 */
describe('QuizSelectionComponent — bank-absence catalog (S6o)', () => {
  let router: { navigate: jest.Mock };

  const difficultyMap = new Map<string, string | null>([
    ['create-first-app', 'beginner'],
    ['dependency-injection', 'intermediate'],
    ['performance', 'advanced']
  ]);
  const milestoneMap = new Map<string, string>([
    ['create-first-app', 'Create Your First App'],
    ['dependency-injection', 'Dependency Injection'],
    ['performance', 'Performance']
  ]);
  const summaryMap = new Map<string, string>([
    ['create-first-app', 'Get started with Angular.'],
    ['dependency-injection', 'Learn DI.'],
    ['performance', 'Optimize your app.']
  ]);
  const questionCountMap = new Map<string, number | null>([
    ['create-first-app', 5],
    ['dependency-injection', 7],
    ['performance', 9]
  ]);
  const imageMap = new Map<string, string>();
  const factsMap = new Map<string, readonly string[]>();
  const teaserMap = new Map<string, string>();

  beforeEach(() => teaserMap.clear());

  const makeMetadataApi = (): any => ({
    load: jest.fn(() =>
      of([
        { quizId: 'create-first-app' },
        { quizId: 'dependency-injection' },
        { quizId: 'performance' }
      ])
    ),
    difficultyByQuiz: signal(difficultyMap),
    milestoneByQuiz: signal(milestoneMap),
    teaserByQuiz: signal(teaserMap),
    summaryByQuiz: signal(summaryMap),
    imageByQuiz: signal(imageMap),
    factsByQuiz: signal(factsMap),
    questionCountByQuiz: signal(questionCountMap),
    imageFor: (id: string) => imageMap.get(id) ?? '',
    factsFor: (id: string) => factsMap.get(id) ?? []
  });

  function configureTestBed(): void {
    router = { navigate: jest.fn().mockResolvedValue(true) };

    TestBed.configureTestingModule({
      providers: [
        QuizSelectionComponent,
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: makeMetadataApi() },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        },
        { provide: Router, useValue: router }
      ]
    });
  }

  // Clears storage, configures TestBed, THEN instantiates — so a test can
  // seed sessionStorage/localStorage after this and before ngOnInit() runs.
  function setup(): QuizSelectionComponent {
    sessionStorage.clear();
    localStorage.clear();
    configureTestBed();
    return TestBed.inject(QuizSelectionComponent);
  }

  it('renders the full catalog from metadata alone — no QuizDataService/quizzesSig ever touched', () => {
    const comp = setup();
    comp.ngOnInit();

    const list = comp.quizzes();
    expect(list.length).toBe(3);
    const byId = new Map(list.map((q) => [q.quizId, q]));
    expect(byId.get('dependency-injection')?.milestone).toBe(
      'Dependency Injection'
    );
    expect(byId.get('dependency-injection')?.summary).toBe('Learn DI.');
    expect(byId.get('dependency-injection')?.difficulty).toBe('intermediate');
  });

  it('derives question counts from metadata questionCount, not .questions.length', () => {
    const comp = setup();
    comp.ngOnInit();

    expect(comp.quizStats().questionCount).toBe(5 + 7 + 9);
    expect(comp.quizStats().quizCount).toBe(3);
  });

  it('search matches by milestone word-start, case-insensitively', () => {
    const comp = setup();
    comp.ngOnInit();

    comp.searchTerm.set('dep');
    expect(comp.displayedQuizzes().map((q) => q.quizId)).toEqual([
      'dependency-injection'
    ]);

    comp.searchTerm.set('');
    expect(comp.displayedQuizzes().length).toBe(3);

    comp.searchTerm.set('nonexistent-topic');
    expect(comp.displayedQuizzes().length).toBe(0);
  });

  describe('tile teasers (Phase 3): the tile shows the teaser, the summary stays the fallback', () => {
    const DI_TEASER =
      'Find out how confidently you can wire up your Angular services.';

    function mountWithTeasers(): QuizSelectionComponent {
      teaserMap.set('dependency-injection', DI_TEASER);
      teaserMap.set('performance', '   '); // whitespace only: never used
      const comp = setup();
      comp.ngOnInit();
      return comp;
    }

    it('shows the teaser, and the summary when the teaser is missing or blank', () => {
      const comp = mountWithTeasers();
      const byId = new Map(comp.quizzes().map((q) => [q.quizId, q]));
      expect(comp.tileDescription(byId.get('dependency-injection'))).toBe(
        DI_TEASER
      );
      expect(comp.tileDescription(byId.get('create-first-app'))).toBe(
        'Get started with Angular.'
      );
      expect(comp.tileDescription(byId.get('performance'))).toBe(
        'Optimize your app.'
      );
    });

    it('keeps the full summary on the quiz itself (the Introduction page reads it)', () => {
      const comp = mountWithTeasers();
      const di = comp
        .quizzes()
        .find((q) => q.quizId === 'dependency-injection')!;
      expect(di.summary).toBe('Learn DI.');
      expect(di.teaser).toBe(DI_TEASER);
    });

    it('the tile accessible name uses the SAME text as the tile (teaser or fallback), never both', () => {
      const comp = mountWithTeasers();
      const byId = new Map(comp.quizzes().map((q) => [q.quizId, q]));
      const withTeaser = comp.tileAriaLabel(byId.get('dependency-injection')!);
      expect(withTeaser).toContain(DI_TEASER);
      expect(withTeaser).not.toContain('Learn DI.');
      const fallback = comp.tileAriaLabel(byId.get('create-first-app')!);
      expect(fallback).toContain('Get started with Angular.');
    });

    it('search matches the quiz TITLE only — never the teaser or the summary', () => {
      const comp = mountWithTeasers();
      const ids = (term: string): string[] => {
        comp.searchTerm.set(term);
        return comp.displayedQuizzes().map((q) => q.quizId);
      };
      expect(ids('dep')).toEqual(['dependency-injection']); // title
      expect(ids('confidently')).toEqual([]); // teaser text is not searched
      expect(ids('optimize')).toEqual([]); // summary text is not searched
      expect(ids('learn')).toEqual([]); // neither is the summary of a quiz that also has a teaser
      expect(ids('learn confidently')).toEqual([]);
      expect(ids('nonexistent-topic')).toEqual([]);
    });

    it('the tile template renders tileDescription, and the Introduction page never uses teasers', () => {
      const html = readFileSync(
        join(
          process.cwd(),
          'src/app/features/quiz-selection/pages/quiz-selection/quiz-selection.component.html'
        ),
        'utf8'
      );
      expect(html).toContain('tileDescription(quiz)');
      expect(html).not.toContain('quiz?.summary');
      const intro = readFileSync(
        join(
          process.cwd(),
          'src/app/features/topic-quiz/introduction/pages/introduction/introduction.component.ts'
        ),
        'utf8'
      );
      expect(intro).not.toContain('teaser');
    });
  });

  describe('completion semantics: Completed means every question was answered', () => {
    function mountWithProgress(): QuizSelectionComponent {
      const comp = setup();
      comp.ngOnInit();
      (
        TestBed.inject(SessionEngagementService) as unknown as {
          engaged: () => boolean;
        }
      ).engaged = () => true;
      (
        TestBed.inject(ProgressService) as unknown as {
          getQuizProgress: jest.Mock;
        }
      ).getQuizProgress.mockReturnValue([
        {
          quizId: 'create-first-app',
          completed: false,
          status: 'incomplete',
          answered: 3,
          total: 5,
          bestScore: 40
        },
        {
          quizId: 'dependency-injection',
          completed: true,
          status: 'completed',
          answered: null,
          total: null,
          bestScore: 90
        },
        {
          quizId: 'performance',
          completed: false,
          status: 'not-started',
          answered: null,
          total: null,
          bestScore: null
        }
      ]);
      return comp;
    }

    it('maps each quiz to completed, incomplete (with its real answered / total) or not-started, with the best score independent', () => {
      const progress = mountWithProgress().quizCardProgress();
      expect(progress.get('create-first-app')).toEqual({
        state: 'incomplete',
        bestScore: 40,
        answered: 3,
        total: 5
      });
      expect(progress.get('dependency-injection')).toEqual({
        state: 'completed',
        bestScore: 90,
        answered: null,
        total: null
      });
      expect(progress.get('performance')).toEqual({
        state: 'not-started',
        bestScore: null,
        answered: null,
        total: null
      });
    });

    it('the tile accessible name says Incomplete with the answered count and the best score, Completed with the score, or Not Started', () => {
      const comp = mountWithProgress();
      const byId = new Map(comp.quizzes().map((q) => [q.quizId, q]));
      const incomplete = comp.tileAriaLabel(byId.get('create-first-app')!);
      expect(incomplete).toContain('Incomplete');
      expect(incomplete).toContain('3 of 5 answered');
      expect(incomplete).toContain('Best 40%');
      expect(incomplete).not.toContain('Completed');
      const completed = comp.tileAriaLabel(byId.get('dependency-injection')!);
      expect(completed).toContain('Completed');
      expect(completed).toContain('Best 90%');
      const notStarted = comp.tileAriaLabel(byId.get('performance')!);
      expect(notStarted).toContain('Not Started');
      expect(notStarted).not.toContain('Best');
    });

    it('recommendations and the learning path treat an INCOMPLETE quiz as not completed (and not resumable)', () => {
      const comp = mountWithProgress();
      comp.learningPath();
      const recommend = (
        TestBed.inject(LearningPathService) as unknown as {
          recommend: jest.Mock;
        }
      ).recommend;
      const [, completed, inProgress] = recommend.mock.calls[
        recommend.mock.calls.length - 1
      ] as [unknown, Set<string>, Set<string>];
      expect([...completed]).toEqual(['dependency-injection']);
      expect([...inProgress]).toEqual([]);
    });
  });

  it('sorts by difficulty rank then alphabetically within each group (difficulty primary)', () => {
    const comp = setup();
    comp.ngOnInit();

    comp.sortPrimary.set('difficulty');
    comp.sortDifficulty.set('asc');
    comp.sortAlpha.set('az');
    expect(comp.displayedQuizzes().map((q) => q.quizId)).toEqual([
      'create-first-app',
      'dependency-injection',
      'performance'
    ]);

    comp.sortDifficulty.set('desc');
    expect(comp.displayedQuizzes().map((q) => q.quizId)).toEqual([
      'performance',
      'dependency-injection',
      'create-first-app'
    ]);
  });

  it('defaults to ONE alphabetical A–Z list across every difficulty (regression: A–Z used to stay grouped by difficulty)', () => {
    const comp = setup();
    comp.ngOnInit();

    expect(comp.sortPrimary()).toBe('alpha');
    expect(comp.sortAlpha()).toBe('az');
    const titles = comp
      .displayedQuizzes()
      .map((q) => (q.milestone ?? '').toLowerCase());
    expect(titles).toEqual([...titles].sort((x, y) => x.localeCompare(y)));
    comp.sortAlpha.set('za');
    const reversed = comp
      .displayedQuizzes()
      .map((q) => (q.milestone ?? '').toLowerCase());
    expect(reversed).toEqual([...titles].reverse());
  });

  it('reads completed/started status from sessionStorage alone, never a bank Quiz.status', () => {
    const comp = setup();
    sessionStorage.setItem(
      'completedQuizIds',
      JSON.stringify(['create-first-app'])
    );
    sessionStorage.setItem(
      'startedQuizIds',
      JSON.stringify(['dependency-injection'])
    );
    comp.ngOnInit();

    const byId = new Map(comp.quizzes().map((q) => [q.quizId, q]));
    expect(byId.get('create-first-app')?.status).toBe(QuizStatus.COMPLETED);
    expect(byId.get('dependency-injection')?.status).toBe(QuizStatus.STARTED);
    expect(byId.get('performance')?.status).toBeUndefined();

    expect(comp.isCompleted(byId.get('create-first-app'))).toBe(true);
    expect(comp.isCompleted(byId.get('dependency-injection'))).toBe(false);
  });

  it('onSelect marks a not-started quiz STARTED (sessionStorage-derived, no bank write) and navigates to Introduction', async () => {
    const comp = setup();
    comp.ngOnInit();

    await comp.onSelect('performance', 0);

    expect(router.navigate).toHaveBeenCalledWith(['intro/', 'performance']);
    const started = JSON.parse(
      sessionStorage.getItem('startedQuizIds') ?? '[]'
    );
    expect(started).toContain('performance');
  });

  it('onSelect routes a completed quiz to Results instead of Introduction', async () => {
    const comp = setup();
    sessionStorage.setItem(
      'completedQuizIds',
      JSON.stringify(['create-first-app'])
    );
    comp.ngOnInit();

    await comp.onSelect('create-first-app', 0);

    expect(router.navigate).toHaveBeenCalledWith([
      'results/',
      'create-first-app'
    ]);
  });
});

/**
 * Your Progress visibility gate — `showSelectionProgress`.
 *
 * ROOT DEFECT this guards against: a Custom or preset Interview completed
 * WITHOUT ever touching a Topic Quiz tile left "Your Progress" (and the
 * Performance Insights section inside it) hidden, despite the attempt already
 * being durably recorded in `interviewAttemptHistory:v2` and ready to display.
 * The Interview Mode entry point on this page (the promo card's "Start
 * Building") is plain navigation and deliberately never calls
 * `sessionEngagement.markEngaged()` or touches Topic-Quiz sessionStorage, so
 * the pre-fix gate — `engaged() || hasAccessedQuizzes() ||
 * achievementsEarned() > 0` — had no path to becoming true from Interview
 * activity alone.
 *
 * The fix adds one more OR clause reading the EXISTING, already-reactive
 * `InterviewHistoryService.history()` signal — no new storage key, no
 * duplicated state, no synchronization mechanism. These tests use the REAL
 * `InterviewHistoryService` (root-provided, localStorage-backed, no HTTP
 * dependency) rather than a stub, so "persisted" here means genuinely
 * persisted through the same store Performance Insights reads.
 */
describe('QuizSelectionComponent — Your Progress visibility gate', () => {
  let router: { navigate: jest.Mock };

  const makeMetadataApi = (): any => ({
    load: jest.fn(() => of([{ quizId: 'create-first-app' }])),
    difficultyByQuiz: signal(new Map([['create-first-app', 'beginner']])),
    milestoneByQuiz: signal(
      new Map([['create-first-app', 'Create Your First App']])
    ),
    teaserByQuiz: signal(new Map<string, string>()),
    summaryByQuiz: signal(
      new Map([['create-first-app', 'Get started with Angular.']])
    ),
    imageByQuiz: signal(new Map()),
    factsByQuiz: signal(new Map()),
    questionCountByQuiz: signal(new Map([['create-first-app', 5]])),
    imageFor: () => '',
    factsFor: () => []
  });

  /** `engaged`/`achievementsEarned` are the ONLY two OR clauses stubbed per test; the
   *  rest of the gate — hasAccessedQuizzes() (sessionStorage) and the new Interview
   *  clause (the REAL, unstubbed InterviewHistoryService) — is driven by real storage. */
  function configureTestBed(
    opts: { engaged?: boolean; earnedAchievements?: number } = {}
  ): void {
    router = { navigate: jest.fn().mockResolvedValue(true) };
    // Reset first so setup() may be called more than once per test — needed
    // for the "reinitialization" case, which deliberately builds a second,
    // independent component/service graph to prove the Interview record
    // (not any in-memory state) is what keeps the gate open.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        QuizSelectionComponent,
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: opts.earnedAchievements ?? 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: {
            engaged: () => opts.engaged ?? false,
            markEngaged: jest.fn()
          }
        },
        { provide: TopicQuizMetadataService, useValue: makeMetadataApi() },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        },
        { provide: Router, useValue: router }
        // InterviewHistoryService: intentionally NOT stubbed — the real,
        // root-provided, localStorage-backed service is used, so a seeded
        // `interviewAttemptHistory:v2` is read exactly as production does.
      ]
    });
  }

  // Clears storage, configures TestBed, THEN instantiates — mirrors the
  // bank-absence block's setup() so a test can seed localStorage beforehand.
  function setup(opts?: {
    engaged?: boolean;
    earnedAchievements?: number;
  }): QuizSelectionComponent {
    configureTestBed(opts);
    const comp = TestBed.inject(QuizSelectionComponent);
    comp.ngOnInit();
    return comp;
  }

  /** A minimal, valid interviewAttemptHistory:v2 store `validateAttemptEntry` accepts. */
  function seedInterviewHistory(over: Record<string, unknown> = {}): void {
    localStorage.setItem(
      'interviewAttemptHistory:v2',
      JSON.stringify({
        version: 2,
        attempts: [
          {
            id: 'att_1',
            completedAt: '2026-08-01T10:00:00.000Z',
            score: 7,
            totalQuestions: 10,
            percentage: 70,
            completionReason: 'submitted',
            ...over
          }
        ]
      })
    );
  }

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  describe('Weak Areas card handler (guarded route)', () => {
    type Wire = {
      weak?: boolean;
      attempts?: number;
      insufficient?: boolean;
      start?: () => Promise<boolean>;
    };
    const wire = (o: Wire = {}) => {
      const comp = setup();
      const wa = TestBed.inject(WeakAreasService);
      jest.spyOn(wa, 'hasWeakTopics').mockReturnValue(o.weak ?? false);
      jest
        .spyOn(wa, 'mergedAttempts')
        .mockReturnValue(new Array(o.attempts ?? 0).fill({}) as never);
      jest
        .spyOn(wa, 'hasInsufficientData')
        .mockReturnValue(o.insufficient ?? false);
      const start = jest
        .spyOn(TestBed.inject(PracticeSessionService), 'start')
        .mockImplementation(o.start ?? (() => Promise.resolve(true)));
      const announce = jest
        .spyOn(TestBed.inject(LiveAnnouncer), 'announce')
        .mockResolvedValue(undefined);
      return { comp, start, announce };
    };
    const neverToProgress = () =>
      expect(router.navigate).not.toHaveBeenCalledWith(['/progress']);

    it('starts the session BEFORE navigating to the guarded route', async () => {
      const order: string[] = [];
      const { comp, start } = wire({
        weak: true,
        attempts: 3,
        start: async () => {
          order.push('start');
          return true;
        }
      });
      router.navigate.mockImplementation(async () => {
        order.push('navigate');
        return true;
      });
      await comp.onPracticeWeakAreas();
      expect(start).toHaveBeenCalledTimes(1);
      expect(order).toEqual(['start', 'navigate']);
      expect(router.navigate).toHaveBeenCalledWith(['/practice/weak-areas']);
      expect(comp.weakAreasMessage()).toBe('');
      expect(comp.weakAreasBusy()).toBe(false);
    });

    it('classifies the four availability states from existing signals', () => {
      expect(wire({ weak: true, attempts: 2 }).comp.weakAreasState()).toBe(
        'ready'
      );
      expect(wire({ attempts: 0 }).comp.weakAreasState()).toBe('no-history');
      expect(
        wire({ attempts: 2, insufficient: true }).comp.weakAreasState()
      ).toBe('insufficient');
      expect(
        wire({ attempts: 2, insufficient: false }).comp.weakAreasState()
      ).toBe('no-weak');
    });

    it.each([
      ['no-history', { attempts: 0 }, /no quiz history/i],
      [
        'insufficient',
        { attempts: 2, insufficient: true },
        /at least 3 questions/i
      ],
      [
        'no-weak',
        { attempts: 2, insufficient: false },
        /No weak areas right now/i
      ]
    ] as [string, Wire, RegExp][])(
      'stays on the dashboard with a clear message: %s',
      async (_name, o, text) => {
        const { comp, start, announce } = wire(o);
        await comp.onPracticeWeakAreas();
        expect(start).not.toHaveBeenCalled();
        expect(router.navigate).not.toHaveBeenCalled();
        expect(comp.weakAreasMessage()).toMatch(text);
        expect(announce).toHaveBeenCalledWith(
          comp.weakAreasMessage(),
          'polite'
        );
      }
    );

    it('start() returning false shows the failure message and stays put', async () => {
      const { comp, announce } = wire({
        weak: true,
        attempts: 3,
        start: () => Promise.resolve(false)
      });
      await comp.onPracticeWeakAreas();
      expect(router.navigate).not.toHaveBeenCalled();
      neverToProgress();
      expect(comp.weakAreasMessage()).toMatch(
        /could not load your practice questions/i
      );
      expect(announce).toHaveBeenCalledWith(comp.weakAreasMessage(), 'polite');
      expect(comp.weakAreasBusy()).toBe(false);
    });

    it('start() throwing is handled the same way and clears busy', async () => {
      const { comp } = wire({
        weak: true,
        attempts: 3,
        start: () => Promise.reject(new Error('boom'))
      });
      await expect(comp.onPracticeWeakAreas()).resolves.toBeUndefined();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(comp.weakAreasMessage()).toMatch(
        /could not load your practice questions/i
      );
      expect(comp.weakAreasBusy()).toBe(false);
    });

    it('is busy while starting and ignores duplicate clicks', async () => {
      let release!: (v: boolean) => void;
      const { comp, start, announce } = wire({
        weak: true,
        attempts: 3,
        start: () => new Promise<boolean>((r) => (release = r))
      });
      const first = comp.onPracticeWeakAreas();
      expect(comp.weakAreasBusy()).toBe(true);
      await comp.onPracticeWeakAreas(); // ignored
      await comp.onPracticeWeakAreas(); // ignored
      expect(start).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith(
        'Preparing your practice session',
        'polite'
      );
      release(true);
      await first;
      expect(comp.weakAreasBusy()).toBe(false);
      expect(router.navigate).toHaveBeenCalledTimes(1);
    });

    it('allows a retry after a failure and clears the old message', async () => {
      let ok = false;
      const { comp, start } = wire({
        weak: true,
        attempts: 3,
        start: () => Promise.resolve(ok)
      });
      await comp.onPracticeWeakAreas();
      expect(comp.weakAreasMessage()).not.toBe('');
      ok = true;
      await comp.onPracticeWeakAreas();
      expect(start).toHaveBeenCalledTimes(2);
      expect(comp.weakAreasMessage()).toBe('');
      expect(router.navigate).toHaveBeenCalledWith(['/practice/weak-areas']);
    });
  });

  describe('Star on GitHub thank-you', () => {
    afterEach(() => jest.useRealTimers());

    it('starts hidden, shows after a click, then clears itself', () => {
      jest.useFakeTimers();
      const comp = setup();
      expect(comp.starThanks()).toBe(false);
      comp.onStarClick();
      expect(comp.starThanks()).toBe(true);
      jest.advanceTimersByTime(8000);
      expect(comp.starThanks()).toBe(false);
    });

    it('a second click restarts the timer instead of clearing early', () => {
      jest.useFakeTimers();
      const comp = setup();
      comp.onStarClick();
      jest.advanceTimersByTime(5000);
      comp.onStarClick();
      jest.advanceTimersByTime(5000);
      expect(comp.starThanks()).toBe(true);
      jest.advanceTimersByTime(3000);
      expect(comp.starThanks()).toBe(false);
    });
  });

  it('is HIDDEN with no qualifying state at all', () => {
    const comp = setup();
    expect(comp.showSelectionProgress()).toBe(false);
  });

  it('remains VISIBLE on session engagement alone (existing behavior, untouched)', () => {
    const comp = setup({ engaged: true });
    expect(comp.showSelectionProgress()).toBe(true);
  });

  it('remains VISIBLE on accessed Topic Quiz sessionStorage alone (existing behavior, untouched)', () => {
    sessionStorage.setItem(
      'startedQuizIds',
      JSON.stringify(['create-first-app'])
    );
    const comp = setup();
    expect(comp.showSelectionProgress()).toBe(true);
  });

  it('is VISIBLE with a persisted Interview attempt alone — no Topic Quiz required (THE FIX)', () => {
    seedInterviewHistory();
    const comp = setup();
    expect(comp.showSelectionProgress()).toBe(true);
  });

  it('does NOT distinguish a preset Interview attempt from a custom one', () => {
    seedInterviewHistory({
      configKind: 'preset',
      presetId: 'junior',
      presetName: 'Junior Angular Developer',
      configuredDifficulty: undefined
    });
    const comp = setup();
    expect(comp.showSelectionProgress()).toBe(true);
  });

  it('stays sufficient across a fresh reinitialization (durable, not session-scoped, state)', () => {
    seedInterviewHistory();
    // First "load" of the page.
    expect(setup().showSelectionProgress()).toBe(true);
    // A second, independent instantiation — as a page reload creates a brand
    // new component/service graph — reads the SAME persisted store, with
    // sessionEngagement back to its default false and no sessionStorage
    // survived a real reload. Only the durable Interview record is why this
    // stays true.
    expect(setup().showSelectionProgress()).toBe(true);
  });

  it('a malformed/empty Interview store is NOT sufficient (no false positive)', () => {
    localStorage.setItem(
      'interviewAttemptHistory:v2',
      JSON.stringify({ version: 2, attempts: [] })
    );
    expect(setup().showSelectionProgress()).toBe(false);

    localStorage.setItem('interviewAttemptHistory:v2', 'not json');
    expect(setup().showSelectionProgress()).toBe(false);
  });
});

/**
 * "View Your Progress" — the entry point that REPLACED the embedded dashboard.
 *
 * Your Progress is now its own page (/progress, ProgressPageComponent), which has
 * an empty state, so its entry here is ALWAYS available and deliberately not
 * behind `showSelectionProgress`. That gate is KEPT — including the Step 1
 * Interview-history clause — because it still governs what remains on this
 * screen: the achievements row, the Recommended Next Quiz, the difficulty
 * recommendation and the per-tile progress lines.
 *
 * These render the real template (fixture), with the REAL, unstubbed
 * InterviewHistoryService so "persisted Interview history" is genuinely read
 * from storage, seeded BEFORE the component exists (the history loads once).
 */
describe('QuizSelectionComponent — Your Progress entry point', () => {
  let navigateByUrl: jest.SpyInstance;
  const markEngaged = jest.fn();

  const makeMetadataApi = (): any => ({
    load: jest.fn(() => of([{ quizId: 'create-first-app' }])),
    difficultyByQuiz: signal(new Map([['create-first-app', 'beginner']])),
    milestoneByQuiz: signal(
      new Map([['create-first-app', 'Create Your First App']])
    ),
    teaserByQuiz: signal(new Map<string, string>()),
    summaryByQuiz: signal(
      new Map([['create-first-app', 'Get started with Angular.']])
    ),
    imageByQuiz: signal(new Map<string, string>()),
    factsByQuiz: signal(new Map<string, readonly string[]>()),
    questionCountByQuiz: signal(new Map([['create-first-app', 5]])),
    imageFor: () => '',
    factsFor: () => []
  });

  function render(
    opts: { engaged?: boolean; seed?: () => void } = {}
  ): ComponentFixture<QuizSelectionComponent> {
    sessionStorage.clear();
    localStorage.clear();
    markEngaged.mockClear();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => opts.engaged ?? false, markEngaged }
        },
        { provide: TopicQuizMetadataService, useValue: makeMetadataApi() },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        }
        // InterviewHistoryService: intentionally NOT stubbed.
      ]
    });
    opts.seed?.();
    navigateByUrl = jest
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);

    const fixture = TestBed.createComponent(QuizSelectionComponent);
    fixture.detectChanges();
    return fixture;
  }

  const seedInterview = (over: Record<string, unknown> = {}): void => {
    localStorage.setItem(
      'interviewAttemptHistory:v2',
      JSON.stringify({
        version: 2,
        attempts: [
          {
            id: 'att_1',
            completedAt: '2026-08-01T10:00:00.000Z',
            score: 7,
            totalQuestions: 10,
            percentage: 70,
            completionReason: 'submitted',
            ...over
          }
        ]
      })
    );
  };
  const q = (
    f: ComponentFixture<QuizSelectionComponent>,
    sel: string
  ): HTMLElement | null => f.nativeElement.querySelector(sel);

  afterEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  describe('the old "View Your Progress" link is gone', () => {
    it('is not rendered, with no progress or with progress', () => {
      for (const opts of [{}, { engaged: true }]) {
        const f = render(opts);
        expect(q(f, 'a.progress-entry__link')).toBeNull();
        expect(q(f, '.progress-entry')).toBeNull();
        expect(f.nativeElement.textContent).not.toContain('View Your Progress');
      }
    });

    it('a user with no progress has no /progress link on this screen outside the menu', () => {
      const f = render();
      expect(q(f, 'aqp-dashboard-progress')).toBeNull();
      // The hamburger menu has a deliberate "Your Progress" entry (hidden while the menu is closed); the old card link must stay gone.
      const outsideTheMenu = Array.from(
        f.nativeElement.querySelectorAll(
          'a[href="/progress"]'
        ) as NodeListOf<Element>
      ).filter((anchor) => !anchor.closest('aqp-quiz-nav-menu'));
      expect(outsideTheMenu).toHaveLength(0);
    });
  });

  describe('the Your Progress card keeps its "View Progress" action', () => {
    it('keeps one native View Progress button in the progress card', () => {
      const f = render({ engaged: true });
      const buttons = f.nativeElement.querySelectorAll('button.dp__link');
      expect(buttons).toHaveLength(1);
      expect(buttons[0].type).toBe('button');
      expect((buttons[0].textContent ?? '').replace(/\s+/g, ' ')).toContain(
        'View Progress'
      );
      expect(q(f, 'aqp-dashboard-progress')?.contains(buttons[0])).toBe(true);
    });

    it('navigates to /progress with NO side effects: no engagement, no storage, no history change', () => {
      const f = render({ engaged: true });
      const before = {
        local: JSON.stringify({ ...localStorage }),
        session: JSON.stringify({ ...sessionStorage })
      };

      (q(f, 'button.dp__link') as HTMLButtonElement).click();

      expect(navigateByUrl).toHaveBeenCalledTimes(1);
      expect(navigateByUrl.mock.calls[0][0].toString()).toBe('/progress');
      expect(markEngaged).not.toHaveBeenCalled();
      expect(JSON.stringify({ ...localStorage })).toBe(before.local);
      expect(JSON.stringify({ ...sessionStorage })).toBe(before.session);
    });

    it('still appears with persisted Interview history alone', () => {
      const f = render({ seed: () => seedInterview() });
      expect(q(f, 'button.dp__link')).not.toBeNull();
      expect(q(f, '.achievements-summary-row')).not.toBeNull();
    });
  });

  describe('no "You accessed N quizzes" message', () => {
    const quizzesAccessed = (
      f: ComponentFixture<QuizSelectionComponent>,
      n: number,
      of: number
    ) => {
      f.componentInstance.totalQuizCountSig.set(of);
      f.componentInstance.accessedCount.set(n);
      f.detectChanges();
    };

    it('is never rendered, however many quizzes were accessed', () => {
      const f = render({ engaged: true });
      for (const [n, of] of [
        [0, 20],
        [1, 20],
        [5, 20],
        [19, 20]
      ]) {
        quizzesAccessed(f, n, of);
        expect(q(f, '.accessed-banner')).toBeNull();
        expect(f.nativeElement.textContent).not.toMatch(
          /You accessed|Keep going/
        );
      }
    });

    it('does not appear next to the Your Progress card (the reported case)', () => {
      const f = render({ engaged: true });
      quizzesAccessed(f, 1, 20);
      expect(q(f, 'aqp-dashboard-progress')).not.toBeNull();
      expect(f.nativeElement.textContent).not.toContain('You accessed');
    });

    it('the accessed count still drives the progress gate', () => {
      const f = render({
        seed: () =>
          sessionStorage.setItem(
            'startedQuizIds',
            JSON.stringify(['create-first-app'])
          )
      });
      expect(f.componentInstance.accessedCount()).toBe(1);
      expect(f.componentInstance.hasAccessedQuizzes()).toBe(true);
      expect(f.componentInstance.showSelectionProgress()).toBe(true);
      expect(q(f, 'aqp-dashboard-progress')).not.toBeNull();
    });

    it('keeps the achievement completion message once ALL quizzes are accessed', () => {
      const f = render({ engaged: true });
      quizzesAccessed(f, 20, 20);
      const banner = q(f, '.accessed-banner');
      expect(banner).not.toBeNull();
      expect(banner!.textContent).toBe(
        f.componentInstance.completionParts().headline
      );
      expect(banner!.textContent).not.toMatch(/You accessed|Keep going/);
    });
  });

  describe('the embedded dashboard is gone', () => {
    it.each([
      ['a new user', {}],
      ['an engaged user', { engaged: true }],
      ['a user with Interview history', { seed: () => seedInterview() }]
    ] as [string, { engaged?: boolean; seed?: () => void }][])(
      'is not rendered for %s',
      (_label, opts) => {
        const f = render(opts);
        expect(q(f, 'app-progress-panel')).toBeNull();
        expect(q(f, 'mat-expansion-panel')).toBeNull();
        expect(q(f, 'aqp-progress-summary')).toBeNull();
        expect(q(f, 'aqp-performance-insights')).toBeNull();
      }
    );
  });

  describe('showSelectionProgress still gates the content that remains on this screen', () => {
    it('hides it all for a new user', () => {
      const f = render();
      expect(q(f, '.achievements-summary-row')).toBeNull();
      expect(q(f, 'aqp-recommended-next-quiz')).toBeNull();
      expect(q(f, 'aqp-difficulty-recommendation')).toBeNull();
      expect(q(f, 'aqp-quiz-card-progress')).toBeNull();
    });

    it('shows it all on session engagement (existing behavior, untouched)', () => {
      const f = render({ engaged: true });
      expect(q(f, '.achievements-summary-row')).not.toBeNull();
      expect(q(f, 'aqp-recommended-next-quiz')).not.toBeNull();
      expect(q(f, 'aqp-difficulty-recommendation')).not.toBeNull();
      expect(q(f, 'aqp-quiz-card-progress')).not.toBeNull();
    });

    it('shows it all on persisted Interview history alone — the Step 1 fix, intact', () => {
      const f = render({ seed: () => seedInterview() });
      expect(q(f, '.achievements-summary-row')).not.toBeNull();
      expect(q(f, 'aqp-recommended-next-quiz')).not.toBeNull();
      expect(q(f, 'aqp-quiz-card-progress')).not.toBeNull();
    });

    it('treats a preset Interview attempt the same as a custom one', () => {
      const f = render({
        seed: () =>
          seedInterview({
            configKind: 'preset',
            presetId: 'junior',
            presetName: 'Junior Angular Developer'
          })
      });
      expect(q(f, '.achievements-summary-row')).not.toBeNull();
    });

    it('an empty Interview store does NOT open the gate (no false positive)', () => {
      const f = render({
        seed: () =>
          localStorage.setItem(
            'interviewAttemptHistory:v2',
            JSON.stringify({ version: 2, attempts: [] })
          )
      });
      expect(q(f, '.achievements-summary-row')).toBeNull();
    });
  });
});

/**
 * Accessibility regression coverage for the quiz-tile keyboard-operability fix.
 *
 * ROOT DEFECT this guards against: the tile's ENTIRE clickable surface was a
 * plain `<div class="quiz-tile" (click)="onSelect(...)">` with no `tabindex`,
 * `role`, or keydown handler — a keyboard-only or screen-reader user could not
 * reach or activate it at all. The fix adds a real `<button type="button">`
 * (`.quiz-tile__activate`) as a full-tile overlay, so native browser semantics
 * (Tab reachability, Enter/Space activation) apply for free.
 *
 * Native Enter/Space-to-click activation for a real <button> is supplied by
 * the BROWSER's own interaction layer, which jsdom does not simulate — a
 * dispatched `keydown` on a jsdom button does not synthesize a `click`. That
 * half of the contract is verified in Playwright
 * (e2e/quiz-selection-tile-a11y.spec.ts), not here. This spec proves the
 * structural/DOM-level half: a real, focusable, correctly-labelled button
 * exists and drives the exact same onSelect() path a click always has.
 */
describe('QuizSelectionComponent — tile keyboard accessibility', () => {
  let router: { navigate: jest.Mock };

  const difficultyMap = new Map<string, string | null>([
    ['create-first-app', 'beginner']
  ]);
  const milestoneMap = new Map<string, string>([
    ['create-first-app', 'Create Your First App']
  ]);
  const summaryMap = new Map<string, string>([
    ['create-first-app', 'Get started with Angular.']
  ]);
  const questionCountMap = new Map<string, number | null>([
    ['create-first-app', 5]
  ]);
  const imageMap = new Map<string, string>();
  const factsMap = new Map<string, readonly string[]>();

  const makeMetadataApi = (): any => ({
    load: jest.fn(() => of([{ quizId: 'create-first-app' }])),
    difficultyByQuiz: signal(difficultyMap),
    milestoneByQuiz: signal(milestoneMap),
    teaserByQuiz: signal(new Map<string, string>()),
    summaryByQuiz: signal(summaryMap),
    imageByQuiz: signal(imageMap),
    factsByQuiz: signal(factsMap),
    questionCountByQuiz: signal(questionCountMap),
    imageFor: (id: string) => imageMap.get(id) ?? '',
    factsFor: (id: string) => factsMap.get(id) ?? []
  });

  function render(): {
    fixture: ComponentFixture<QuizSelectionComponent>;
    comp: QuizSelectionComponent;
  } {
    sessionStorage.clear();
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: makeMetadataApi() },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        }
      ]
    });

    // Real Router (via provideRouter) so RouterLink/RouterLinkActive on the
    // status-icon link and the tile work exactly as they do in the app;
    // navigate() itself is spied rather than replaced, so onSelect()'s real
    // call still resolves.
    router = {
      navigate: jest
        .spyOn(TestBed.inject(Router), 'navigate')
        .mockResolvedValue(true) as any
    };

    const fixture = TestBed.createComponent(QuizSelectionComponent);
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance };
  }

  it("renders the tile's activation control as a real native <button>, not a non-semantic clickable container", () => {
    const { fixture } = render();
    const activateBtn: HTMLElement | null = fixture.nativeElement.querySelector(
      '.quiz-tile:not(.interview-tile) .quiz-tile__activate'
    );

    expect(activateBtn).not.toBeNull();
    expect(activateBtn!.tagName).toBe('BUTTON');
    expect(activateBtn!.getAttribute('type')).toBe('button');
  });

  describe('tile image preview button (TODO #19)', () => {
    const imageButtons = (fixture: ComponentFixture<QuizSelectionComponent>): HTMLButtonElement[] =>
      Array.from(fixture.nativeElement.querySelectorAll('.quiz-tile:not(.interview-tile) .quiz-tile__zoom'));

    it('puts ONE native button over every thumbnail, named "Enlarge <title> image", with no icon and never nested in the tile button or a link', () => {
      const { fixture } = render();
      const buttons = imageButtons(fixture);
      const tiles = fixture.nativeElement.querySelectorAll('.quiz-tile:not(.interview-tile)');
      expect(buttons.length).toBeGreaterThan(0);
      expect(buttons).toHaveLength(tiles.length);
      for (const b of buttons) {
        expect(b.tagName).toBe('BUTTON');
        expect(b.getAttribute('type')).toBe('button');
        expect(b.getAttribute('aria-label')).toMatch(/^Enlarge .+ image$/);
        expect(b.closest('button.quiz-tile__activate')).toBeNull();
        expect(b.closest('a')).toBeNull();
        expect(b.parentElement?.classList.contains('quiz-tile__media')).toBe(true); // it covers the thumbnail
        expect(b.querySelector('mat-icon')).toBeNull(); // the magnifier icon is gone
        expect(b.textContent?.trim()).toBe('');
      }
    });

    it('clicking it opens the preview with the tile title and original image, restores focus to itself, and never navigates or selects the quiz', () => {
      const { fixture, comp } = render();
      const select = jest.spyOn(comp, 'onSelect');
      (openImagePreview as jest.Mock).mockClear();
      const button = imageButtons(fixture)[0];
      button.click();
      expect(openImagePreview).toHaveBeenCalledTimes(1);
      const [, data, trigger] = (openImagePreview as jest.Mock).mock.calls[0];
      expect(data.title).toBeTruthy();
      expect(data.imageUrl).toBeTruthy();
      expect(trigger).toBe(button);
      expect(select).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('leaves exactly two controls per tile (the full-card button and the image button) and no leftover magnifier, hit layer or tooltip trigger', () => {
      const { fixture } = render();
      const tile = fixture.nativeElement.querySelector('.quiz-tile:not(.interview-tile)') as HTMLElement;
      const stops = Array.from(tile.querySelectorAll<HTMLElement>('a[href], button, input, select, [tabindex]')).filter((e) => e.getAttribute('tabindex') !== '-1');
      expect(stops.map((e) => (e.classList.contains('quiz-tile__activate') ? 'activate' : e.classList.contains('quiz-tile__zoom') ? 'image' : 'other')).sort()).toEqual(['activate', 'image']);
      expect(tile.querySelector('.quiz-tile__zoom-hit')).toBeNull();
      expect(tile.querySelector('.quiz-tile__zoom mat-icon')).toBeNull();
    });

    // TODO #75: Narrator's Down Arrow follows the DOM, so the tile button comes BEFORE the thumbnail's Enlarge button (Tab order too); the Enlarge button stays a separate, reachable control.
    it('puts the full-tile button BEFORE the thumbnail image button in the DOM (and so in the Tab order), for every tile', () => {
      const { fixture } = render();
      const tiles = Array.from(fixture.nativeElement.querySelectorAll('.quiz-tile:not(.interview-tile)') as NodeListOf<HTMLElement>);
      expect(tiles.length).toBeGreaterThan(0);
      for (const tile of tiles) {
        const activate = tile.querySelector('.quiz-tile__activate') as HTMLElement;
        const zoom = tile.querySelector('.quiz-tile__zoom') as HTMLElement;
        expect(activate.compareDocumentPosition(zoom) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(zoom.getAttribute('tabindex')).not.toBe('-1'); // still keyboard reachable
        expect(zoom.hasAttribute('aria-hidden')).toBe(false); // and not hidden from assistive technology
      }
    });

    it('does not change the tile button or its accessible name', () => {
      const { fixture } = render();
      const tile = fixture.nativeElement.querySelector('.quiz-tile:not(.interview-tile)') as HTMLElement;
      const activate = tile.querySelector('button.quiz-tile__activate') as HTMLElement;
      expect(activate.getAttribute('aria-label')).toBeTruthy();
      expect(activate.getAttribute('aria-label')).not.toMatch(/Enlarge/);
      expect(activate.querySelector('.quiz-tile__zoom')).toBeNull();
    });
  });

  // NARRATOR (header slogan): "Learn • Practice • Assess • Improve" is ONE reading stop with ONE rectangle. The coloured words and
  // bullets are the visible copy, hidden from assistive technology; ONE transparent text node holds the whole phrase (the certificate
  // statement's approach, mode "clone"). Plain inline spans on their own, and a scaled overlay, were read in fragments (and the logo
  // repeated). Narrator behaviour is verified by hand; this pins the structure.
  describe('header slogan: one phrase, one stop, one box', () => {
    const SLOGAN = 'Learn • Practice • Assess • Improve';
    const collapse = (text: string | null): string =>
      (text ?? '').split(' ').filter(Boolean).join(' ');
    const slogan = (
      fixture: ComponentFixture<QuizSelectionComponent>
    ): HTMLElement =>
      fixture.nativeElement.querySelector('.qd-brand__tagline') as HTMLElement;

    it('is a paragraph of the aria-hidden coloured copy and exactly ONE exposed text node holding the whole phrase', () => {
      const { fixture } = render();
      const el = slogan(fixture);
      expect(el.tagName).toBe('P');
      expect(el.children.length).toBe(2);
      const visible = el.children[0] as HTMLElement;
      expect(visible.hasAttribute('data-intro-visible')).toBe(true);
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      const exposed = el.children[1] as HTMLElement;
      expect(exposed.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed.hasAttribute('aria-hidden')).toBe(false);
      expect(exposed.textContent).toBe(SLOGAN);
      expect(el.querySelectorAll('.intro-exposed-text').length).toBe(1);
      // the exposed copy is plain text: no inline spans to be separate stops
      expect(exposed.children.length).toBe(0);
    });

    it('keeps four coloured words and three bullets in the visible copy, none of it a stop of its own', () => {
      const { fixture } = render();
      const el = slogan(fixture);
      const visible = el.children[0] as HTMLElement;
      expect(collapse(visible.textContent)).toBe(SLOGAN);
      expect(
        Array.from(visible.querySelectorAll('.tw:not(.tw--dot)')).map(
          (word) => word.textContent
        )
      ).toEqual(['Learn', 'Practice', 'Assess', 'Improve']);
      expect(visible.querySelectorAll('.tw--dot').length).toBe(3);
      for (const part of Array.from(el.querySelectorAll('.tw'))) {
        expect(part.closest('[aria-hidden="true"]')).toBe(visible);
      }
      // not a list, no heading level, nothing focusable
      expect(
        el.querySelector('ul, ol, li, h1, h2, h3, a, button, [tabindex]')
      ).toBeNull();
    });

    it('uses the clone layout (the typography of the visible copy, no scaling), like the certificate statement', () => {
      const { fixture } = render();
      const el = slogan(fixture);
      const exposedDirective = fixture.debugElement
        .queryAll(By.directive(IntroExposedTextDirective))
        .find((element) => element.nativeElement.parentElement === el)
        ?.injector.get(IntroExposedTextDirective);
      expect(exposedDirective).toBeDefined();
      expect(exposedDirective!.mode()).toBe('clone');
    });

    it('lays the words out inline (not inline-block) and animates the paragraph as a whole (stylesheet)', () => {
      const sheet = readFileSync(
        join(__dirname, 'quiz-selection.component.scss'),
        'utf8'
      );
      const word = sheet.indexOf('.qd-brand__tagline .tw {');
      expect(word).toBeGreaterThan(-1);
      const rule = sheet.slice(word, sheet.indexOf('}', word));
      expect(rule).toContain('display: inline;');
      expect(rule).not.toContain('inline-block');
      expect(rule).not.toContain('animation');
    });

    it('releases the slogan once its entrance has played (fill mode backwards, never both/forwards), and the logo wrapper has no CSS animation (its entrance is GSAP)', () => {
      const sheet = readFileSync(
        join(__dirname, 'quiz-selection.component.scss'),
        'utf8'
      );
      expect(sheet).toContain('animation: qd-word-in 640ms cubic-bezier(0.22, 1, 0.36, 1) 250ms backwards;');
      // the logo wrapper is animated by GSAP (logo-entrance.ts), not by a CSS animation layered under it
      expect(sheet).not.toContain('animation: slideUp');
      expect(sheet).not.toMatch(/\.qd-brand__name\s*\{[^}]*animation:/);
      // and no entrance animation on the slogan keeps a fill of both/forwards
      expect(sheet).not.toContain(
        'animation: qd-word-in 640ms cubic-bezier(0.22, 1, 0.36, 1) 250ms both'
      );
    });
  });

  // TODO #10: the hero numbers counted while their stats were still invisible (the CSS fade-in starts 700-1020 ms after render). Every
  // counter now follows its own stat's entrance (the CSS animation-delay on .stat), all five count up, and each counts up to exactly
  // the number its exposed (spoken) text carries, so Narrator only ever hears the final statistics.
  describe('hero statistics: five counters that follow their stat entrance', () => {
    it('EVERY statistic (topics, questions and each difficulty level, Advanced included) uses the count-up directive, following its .stat, with no hand-tuned delay', () => {
      const { fixture } = render();
      const stats = fixture.nativeElement.querySelectorAll('.stat').length;
      expect(stats).toBeGreaterThanOrEqual(3); // topics + questions + at least one level (the real catalog has five)
      const counters = fixture.debugElement.queryAll(
        By.directive(CountUpDirective)
      );
      expect(counters).toHaveLength(stats);
      for (const counter of counters) {
        const directive = counter.injector.get(CountUpDirective);
        expect(directive.countUpFollows()).toBe('.stat');
        expect(directive.countUpDelay()).toBe(0); // the stagger comes from the CSS delays, not from the template
        expect(counter.nativeElement.closest('.stat')).not.toBeNull();
      }
      expect(
        fixture.nativeElement.querySelectorAll('.stat .stat-num').length
      ).toBe(stats);
    });

    it('each counter counts up to exactly the number its exposed (spoken) text carries', () => {
      const { fixture } = render();
      const counters = fixture.debugElement.queryAll(
        By.directive(CountUpDirective)
      );
      const spoken: number[] = [];
      const targets: number[] = [];
      for (const counter of counters) {
        const stat = counter.nativeElement.closest('.stat') as HTMLElement;
        const phrase = (
          stat.querySelector('.intro-exposed-text')?.textContent ?? ''
        ).trim();
        spoken.push(parseInt(phrase, 10));
        targets.push(counter.injector.get(CountUpDirective).aqpCountUp());
      }
      expect(targets).toEqual(spoken);
      expect(targets.every((n) => Number.isFinite(n))).toBe(true);
    });

    it('the animated numbers live only in the hidden visible copy, never in the exposed text', () => {
      const { fixture } = render();
      for (const num of Array.from(
        fixture.nativeElement.querySelectorAll('.stat .stat-num')
      ) as HTMLElement[]) {
        expect(num.closest('[data-intro-visible][aria-hidden="true"]')).not.toBeNull();
        expect(num.closest('.intro-exposed-text')).toBeNull();
      }
    });
  });

  // TODO #18: each hero statistic carries a decorative icon to the LEFT of its animated number (Option B), the label centred underneath.
  // Topics layers (blue), Questions help_outline (purple), Beginner eco (green), Intermediate trending_up (amber), Advanced
  // local_fire_department (red; a bundled SVG, because the self-hosted icon font has no flame). The icons never reach assistive technology.
  describe('hero statistic icons', () => {
    const EXPECTED: Array<[string, string, string]> = [
      ['stat--topics', 'layers', '#7dd3fc'],
      ['stat--questions', 'help_outline', '#c4b5fd'],
      ['level-beginner', 'eco', '#86efac'],
      ['level-intermediate', 'trending_up', '#fcd34d'],
      ['level-advanced', '(flame svg)', '#ff8a80']
    ];
    const statByClass = (
      fixture: ComponentFixture<QuizSelectionComponent>,
      cls: string
    ): HTMLElement | null =>
      fixture.nativeElement.querySelector(`.quiz-stats .stat.${cls}`);

    it('every statistic has its icon to the left of its number, in the figure above the label', () => {
      const { fixture } = render();
      let found = 0;
      for (const [cls, glyph] of EXPECTED) {
        const stat = statByClass(fixture, cls);
        if (!stat) continue; // the test catalog may lack a difficulty level; the real one has all five
        found++;
        const figure = stat.querySelector('.stat-visible > .stat-figure') as HTMLElement;
        expect(figure).not.toBeNull();
        const parts = Array.from(figure.children).map((c) => c.className.split(' ')[0]);
        expect(parts).toEqual(['stat-icon-slot', 'stat-num']); // the icon's slot first = to the left of the number
        expect(figure.querySelector('.stat-icon-slot > .stat-icon')).not.toBeNull();
        const icon = figure.querySelector('mat-icon') as HTMLElement;
        if (glyph === '(flame svg)') {
          expect(icon.getAttribute('data-mat-icon-name')).toBe('hero-stat-fire');
        } else {
          expect((icon.textContent ?? '').trim()).toBe(glyph);
        }
        // the label is the figure's sibling, underneath
        expect(figure.nextElementSibling?.classList.contains('stat-label')).toBe(true);
      }
      expect(found).toBeGreaterThanOrEqual(3);
    });

    it('every icon is aria-hidden and sits inside the hidden visible copy, never in the exposed (spoken) text', () => {
      const { fixture } = render();
      const icons = Array.from(
        fixture.nativeElement.querySelectorAll('.quiz-stats .stat-icon')
      ) as HTMLElement[];
      expect(icons.length).toBeGreaterThanOrEqual(3);
      for (const icon of icons) {
        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(icon.closest('[data-intro-visible][aria-hidden="true"]')).not.toBeNull();
        expect(icon.closest('.intro-exposed-text')).toBeNull();
      }
      // the spoken phrases are unchanged: the number and the label only, no icon name
      for (const stat of Array.from(
        fixture.nativeElement.querySelectorAll('.quiz-stats .stat')
      ) as HTMLElement[]) {
        const spoken = (stat.querySelector('.intro-exposed-text')?.textContent ?? '').split(' ').filter(Boolean).join(' ').trim();
        expect(spoken).toMatch(/^[0-9]+ [A-Za-z]+$/);
        expect(spoken).not.toMatch(/layers|help_outline|eco|trending|fire/i);
      }
    });

    it('each number reserves its final digit count (tabular numerals), so counting up never shifts the stat', () => {
      const { fixture, comp } = render();
      expect(comp.statDigits(0)).toBe(1);
      expect(comp.statDigits(8)).toBe(1);
      expect(comp.statDigits(20)).toBe(2);
      expect(comp.statDigits(186)).toBe(3);
      expect(comp.statDigits(1000)).toBe(4);
      expect(comp.statDigits(-3)).toBe(1);
      for (const num of Array.from(
        fixture.nativeElement.querySelectorAll('.quiz-stats .stat-num')
      ) as HTMLElement[]) {
        const stat = num.closest('.stat') as HTMLElement;
        const digits = parseInt(
          (stat.querySelector('.intro-exposed-text')?.textContent ?? '').trim(),
          10
        ).toString().length;
        expect(num.style.minWidth).toBe(`${digits}ch`);
      }
    });

    it('the icon colours are the specified ones, the font-less flame is registered once, and dividers/entrance animation hooks are untouched (stylesheet)', () => {
      const sheet = readFileSync(
        join(__dirname, 'quiz-selection.component.scss'),
        'utf8'
      );
      for (const [cls, , colour] of EXPECTED) {
        const selector = cls.startsWith('level-') ? `.stat.${cls} {` : `.${cls} {`;
        const open = sheet.indexOf(selector);
        expect(open).toBeGreaterThan(-1);
        const rule = sheet.slice(open, sheet.indexOf('}', open));
        expect(rule).toContain(`--stat-icon: ${colour};`);
      }
      const divider = sheet.indexOf('.stat-divider {');
      expect(divider).toBeGreaterThan(-1);
      expect(sheet.slice(divider, sheet.indexOf('}', divider))).toContain('display: none;'); // the retired dividers stay retired
      expect(sheet).toContain('.stat-figure {');
      // the number is centred in its box (the figure is only as wide as the number, centred by .stat), and the icon takes no width of
      // its own (a zero-width slot)
      const slot = sheet.indexOf('.stat-icon-slot {');
      expect(slot).toBeGreaterThan(-1);
      expect(sheet.slice(slot, sheet.indexOf('}', slot))).toContain('width: 0;');
    });
  });

  // NARRATOR (header logo): the logo wrapper is focusable by Narrator (tabindex="-1") the way Star on GitHub, Menu and the hero heading are,
  // so Narrator moves focus onto it instead of steering a text cursor through text that does not contain a leading image. It is never a Tab
  // stop. Narrator behaviour is verified by hand; this pins the structure.
  describe('header logo: native image in a programmatically focusable wrapper', () => {
    const wrapper = (
      fixture: ComponentFixture<QuizSelectionComponent>
    ): HTMLElement =>
      fixture.nativeElement.querySelector('.qd-brand__name') as HTMLElement;

    it('is a native image with its alt text in a wrapper with tabindex -1 (no Tab stop, no role, no extra text)', () => {
      const { fixture } = render();
      const el = wrapper(fixture);
      expect(el.getAttribute('tabindex')).toBe('-1');
      expect(el.hasAttribute('role')).toBe(false);
      expect(el.children.length).toBe(1);
      const img = el.querySelector('img') as HTMLImageElement;
      expect(img.getAttribute('alt')).toBe('Angular Quiz Platform');
      expect(img.hasAttribute('aria-hidden')).toBe(false);
      expect((el.textContent ?? '').trim()).toBe('');
    });

    it('is not focused by the page itself', () => {
      const { fixture } = render();
      expect(document.activeElement).not.toBe(wrapper(fixture));
    });

    describe('GSAP entrance (TODO #21)', () => {
      const realMatchMedia = window.matchMedia;
      const mockMotion = (reduced: boolean): void => {
        window.matchMedia = ((q: string) => ({ matches: q.includes('prefers-reduced-motion') ? reduced : false, media: q, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
      };
      afterEach(() => {
        window.matchMedia = realMatchMedia;
        jest.restoreAllMocks();
      });

      it('animates the IMAGE once (never the focusable wrapper), however often the page updates, and changes nothing the wrapper or the image carries for Narrator', async () => {
        mockMotion(false);
        const { gsap } = await import('gsap');
        const fromTo = jest.spyOn(gsap, 'fromTo');
        const { fixture } = render();
        const img = wrapper(fixture).querySelector('img') as HTMLImageElement;
        const attrsBefore = [wrapper(fixture).outerHTML.replace(/ style="[^"]*"/g, '')];
        for (let i = 0; i < 20 && !fromTo.mock.calls.some((c) => c[0] === img); i++) await new Promise((r) => setTimeout(r, 20));
        expect(fromTo.mock.calls.filter((c) => c[0] === img)).toHaveLength(1);
        expect(fromTo.mock.calls.some((c) => c[0] === wrapper(fixture))).toBe(false); // the wrapper (Narrator's focus target and rectangle) is never transformed
        // theme changes, repeated change detection and unrelated updates do not replay it
        document.documentElement.setAttribute('data-theme', 'dark');
        document.documentElement.setAttribute('data-theme', 'light');
        fixture.detectChanges();
        fixture.detectChanges();
        await new Promise((r) => setTimeout(r, 60));
        expect(fromTo.mock.calls.filter((c) => c[0] === img)).toHaveLength(1);
        expect([wrapper(fixture).outerHTML.replace(/ style="[^"]*"/g, '')]).toEqual(attrsBefore);
        expect(wrapper(fixture).getAttribute('tabindex')).toBe('-1');
        expect(img.getAttribute('alt')).toBe('Angular Quiz Platform');
        expect(wrapper(fixture).getAttribute('style')).toBeNull();
      });

      it('reduced motion: no entrance, the logo is untouched', async () => {
        mockMotion(true);
        const { gsap } = await import('gsap');
        const fromTo = jest.spyOn(gsap, 'fromTo');
        const { fixture } = render();
        await new Promise((r) => setTimeout(r, 60));
        const img = wrapper(fixture).querySelector('img') as HTMLImageElement;
        expect(fromTo.mock.calls.some((c) => c[0] === img)).toBe(false);
        expect(img.getAttribute('style')).toBeNull();
      });
    });

    it('suppresses the browser focus outline on the logo wrapper only (stylesheet)', () => {
      const sheet = readFileSync(
        join(__dirname, 'quiz-selection.component.scss'),
        'utf8'
      );
      const open = sheet.indexOf('.qd-brand__name {');
      // the rule ends at its closing brace after the nested focus-visible block
      const rule = sheet.slice(open, sheet.indexOf('.qd-brand__tagline', open));
      expect(rule).toContain('&:focus-visible');
      expect(rule).toContain('outline: none;');
    });
  });

  // TODO #84: the header icons read, left to right and in DOM / Tab order: GitHub, theme toggle, hamburger menu. The GitHub control is a native button
  // that opens the repository through window.open; Narrator behaviour is verified by hand.
  it('puts the GitHub button first, then the shared theme toggle, then the menu, in the header actions, with the first two controls intact', () => {
    const { fixture } = render();
    const actions = fixture.nativeElement.querySelector(
      '.qd-header__actions'
    ) as HTMLElement;
    expect(
      Array.from(actions.children).map((c) => c.tagName.toLowerCase())
    ).toEqual(['button', 'aqp-theme-toggle', 'aqp-quiz-nav-menu']); // GitHub, theme toggle, then the menu button last, on the right
    const toggle = actions.querySelector(
      'aqp-theme-toggle button'
    ) as HTMLButtonElement;
    expect(toggle.getAttribute('aria-label')).toMatch(
      /^(Dark|Light) Mode$/
    );
    const star = actions.querySelector('button.qd-star') as HTMLButtonElement;
    expect(star.getAttribute('type')).toBe('button');
    expect(star.getAttribute('aria-labelledby')).toBe(
      'qd-star-label qd-star-new-tab'
    );
    expect(
      star.hasAttribute('href') ||
        star.hasAttribute('target') ||
        star.hasAttribute('rel')
    ).toBe(false);
    expect(
      star.querySelector('.qd-star__icon')?.getAttribute('aria-hidden')
    ).toBe('true');
    expect(star.querySelector('#qd-star-label')?.textContent?.trim()).toBe(
      'Star on GitHub'
    );
    expect(star.querySelector('#qd-star-new-tab')?.hasAttribute('hidden')).toBe(
      true
    );
    // DOM order (and so Tab order): the GitHub button PRECEDES the theme toggle.
    expect(
      star.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('activating the GitHub button opens the repository in a new tab without opener or referrer, then thanks the user', () => {
    jest.useFakeTimers();
    const open = jest.spyOn(window, 'open').mockImplementation(() => null);
    const { fixture, comp } = render();
    const star = fixture.nativeElement.querySelector(
      '.qd-header__actions button.qd-star'
    ) as HTMLButtonElement;
    expect(comp.starThanks()).toBe(false);
    star.click();
    fixture.detectChanges();
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(
      'https://github.com/marvinrusinek/angular-quiz-platform',
      '_blank',
      'noopener,noreferrer'
    );
    expect(comp.starThanks()).toBe(true);
    expect(
      fixture.nativeElement.querySelector('.qd-star-thanks')?.textContent
    ).toContain('Thanks for supporting');
    jest.advanceTimersByTime(8000);
    expect(comp.starThanks()).toBe(false);
    open.mockRestore();
    jest.useRealTimers();
  });

  it("the button's accessible name is ONE punctuated aria-label built from the tile's own content", () => {
    const { fixture } = render();
    const tile: HTMLElement = fixture.nativeElement.querySelector(
      '.quiz-tile:not(.interview-tile)'
    );
    const activateBtn = tile.querySelector(
      '.quiz-tile__activate'
    ) as HTMLElement;
    const label = activateBtn.getAttribute('aria-label') ?? '';

    // A single aria-label: no competing aria-labelledby.
    expect(activateBtn.hasAttribute('aria-labelledby')).toBe(false);
    expect(
      label.startsWith('Create Your First App. Get started with Angular.')
    ).toBe(true);
    expect(label.endsWith('.')).toBe(false); // a final period is spoken ("dot") before "button"
    expect(label).not.toMatch(/\.\./); // never a doubled period

    // The same content, still on screen but hidden from the tree so it is not read a second time.
    const count = tile.querySelector('.qd-pill');
    const badge = tile.querySelector('.difficulty-badge');
    if (count) expect(label).toContain(count.textContent!.trim());
    if (badge) expect(label).toContain(badge.textContent!.trim());
    for (const el of [
      tile.querySelector('.quiz-title'),
      tile.querySelector('.quiz-summary'),
      count,
      badge,
      tile.querySelector('aqp-quiz-card-progress')
    ]) {
      if (el) expect(el.getAttribute('aria-hidden')).toBe('true');
    }
    expect(activateBtn.hasAttribute('aria-hidden')).toBe(false);
    expect(tile.hasAttribute('aria-hidden')).toBe(false);
  });

  it('tileAriaLabel joins the fields with periods, leaves optional fields out and never doubles punctuation', () => {
    const { comp } = render();
    const withProgress = comp.showSelectionProgress();
    const notStarted = withProgress ? '. Not Started' : '';
    const full = {
      quizId: 'zz',
      milestone: 'RxJS',
      summary: 'Streams and operators.',
      questionCount: 10,
      difficulty: 'advanced'
    } as any;
    const bare = {
      quizId: 'zz',
      milestone: 'RxJS',
      summary: 'Streams and operators'
    } as any;
    const one = {
      quizId: 'zz',
      milestone: 'RxJS',
      summary: 'Streams.',
      questionCount: 1,
      difficulty: 'beginner'
    } as any;

    expect(comp.tileAriaLabel(full)).toBe(
      'RxJS. Streams and operators. 10 questions. Advanced' + notStarted
    );
    expect(comp.tileAriaLabel(bare)).toBe(
      'RxJS. Streams and operators' + notStarted
    );
    expect(comp.tileAriaLabel(one)).toBe(
      'RxJS. Streams. 1 question. Beginner' + notStarted
    ); // singular
    expect(comp.tileAriaLabel(full)).not.toMatch(/\.\./);
  });

  it('activating the tile button invokes the SAME onSelect() path a mouse click always has', () => {
    const { fixture, comp } = render();
    const spy = jest.spyOn(comp, 'onSelect');
    const activateBtn: HTMLElement = fixture.nativeElement.querySelector(
      '.quiz-tile:not(.interview-tile) .quiz-tile__activate'
    );

    activateBtn.click();

    expect(spy).toHaveBeenCalledWith('create-first-app', 0);
  });

  it('the outer tile container itself no longer owns the click handler — only the button does', () => {
    const { fixture, comp } = render();
    const spy = jest.spyOn(comp, 'onSelect');
    const tile: HTMLElement = fixture.nativeElement.querySelector(
      '.quiz-tile:not(.interview-tile)'
    );

    // Dispatched directly on the container, NOT the button — before the fix
    // this alone called onSelect(); after the fix, activation lives solely on
    // .quiz-tile__activate, so this must NOT fire it.
    tile.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(spy).not.toHaveBeenCalled();
  });
});

/**
 * Tile-image loading regression coverage for the CSS-background -> real
 * <img>/NgOptimizedImage conversion, and its later HYBRID revision.
 *
 * ROOT DEFECT #1 this guards against: a live-production, throttled-mobile
 * measurement found all 20 tile CSS background-images firing within an 83ms
 * window regardless of scroll position — a CSS background has no
 * lazy-loading hook.
 *
 * ROOT DEFECT #2 (found on a REAL phone after the all-lazy fix shipped):
 * all-lazy was too conservative — images appeared one at a time while
 * scrolling. A three-way cold-cache mobile comparison (0 / 3 / 6 eager
 * tiles) showed N=3 still left `first-6-decoded` timing out (only 3 of the
 * first 6 were eager) while N=6 resolved it (~9.7s vs. never) with no
 * material header-logo LCP regression. A FOURTH comparison then found
 * `loading="eager"` (fetchpriority stays "auto") beats Angular `priority`
 * (fetchpriority="high") at the same N=6: the 6 tiles no longer contend
 * with the header logo — the only `priority`/"high" image and the real LCP
 * element — for the browser's elevated-priority queue, dropping
 * first-six-decoded further to ~8.4s with no LCP regression — see the
 * commit message for the full numbers.
 *
 * `priorityTileCount` is the resulting hybrid: the first N tiles of
 * whatever is CURRENTLY DISPLAYED (bound to the live `@for` index, so
 * search/sort correctly re-targets) load eagerly; the rest stay lazy.
 */
describe('QuizSelectionComponent — tile image loading (NgOptimizedImage conversion)', () => {
  let router: { navigate: jest.Mock };

  // 9 quizzes so priorityTileCount's default (6) has both a priority side
  // (indices 0-5) and a lazy side (6-8) to assert against in the same fixture.
  const quizIds = [
    'typescript',
    'create-first-app',
    'templates',
    'dependency-injection',
    'component-tree',
    'router',
    'material',
    'forms',
    'performance'
  ];
  const difficultyMap = new Map<string, string | null>([
    ['typescript', 'beginner'],
    ['create-first-app', 'beginner'],
    ['templates', 'beginner'],
    ['dependency-injection', 'intermediate'],
    ['component-tree', 'intermediate'],
    ['router', 'intermediate'],
    ['material', 'intermediate'],
    ['forms', 'intermediate'],
    ['performance', 'advanced']
  ]);
  const milestoneMap = new Map<string, string>([
    ['typescript', 'TypeScript'],
    ['create-first-app', 'Create Your First App'],
    ['templates', 'Templates'],
    ['dependency-injection', 'Dependency Injection'],
    ['component-tree', 'Component Trees'],
    ['router', 'Angular Router'],
    ['material', 'Angular Material'],
    ['forms', 'Angular Forms'],
    ['performance', 'Performance']
  ]);
  const summaryMap = new Map<string, string>([
    ['typescript', 'Types make JS safer.'],
    ['create-first-app', 'Get started with Angular.'],
    ['templates', 'Expressive templates.'],
    ['dependency-injection', 'Learn DI.'],
    ['component-tree', 'A tree of components.'],
    ['router', 'Navigate between views.'],
    ['material', 'Material Design components.'],
    ['forms', 'Template-driven and reactive forms.'],
    ['performance', 'Optimize your app.']
  ]);
  const questionCountMap = new Map<string, number | null>([
    ['typescript', 10],
    ['create-first-app', 5],
    ['templates', 10],
    ['dependency-injection', 7],
    ['component-tree', 7],
    ['router', 7],
    ['material', 7],
    ['forms', 11],
    ['performance', 9]
  ]);
  const imageMap = new Map<string, string>([
    ['typescript', 'assets/images/typescript.webp'],
    ['create-first-app', 'assets/images/create-first-app.webp'],
    ['templates', 'assets/images/templates.webp'],
    ['dependency-injection', 'assets/images/dependency-injection.webp'],
    ['component-tree', 'assets/images/component-tree.webp'],
    ['router', 'assets/images/router.webp'],
    ['material', 'assets/images/material.webp'],
    ['forms', 'assets/images/forms.webp'],
    ['performance', 'assets/images/performance.svg']
  ]);
  const factsMap = new Map<string, readonly string[]>();

  const makeMetadataApi = (): any => ({
    load: jest.fn(() => of(quizIds.map((quizId) => ({ quizId })))),
    difficultyByQuiz: signal(difficultyMap),
    milestoneByQuiz: signal(milestoneMap),
    teaserByQuiz: signal(new Map<string, string>()),
    summaryByQuiz: signal(summaryMap),
    imageByQuiz: signal(imageMap),
    factsByQuiz: signal(factsMap),
    questionCountByQuiz: signal(questionCountMap),
    imageFor: (id: string) => imageMap.get(id) ?? '',
    factsFor: (id: string) => factsMap.get(id) ?? []
  });

  function render(): {
    fixture: ComponentFixture<QuizSelectionComponent>;
    comp: QuizSelectionComponent;
  } {
    sessionStorage.clear();
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: makeMetadataApi() },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        }
      ]
    });

    router = {
      navigate: jest
        .spyOn(TestBed.inject(Router), 'navigate')
        .mockResolvedValue(true) as any
    };

    const fixture = TestBed.createComponent(QuizSelectionComponent);
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance };
  }

  function tileImages(
    fixture: ComponentFixture<QuizSelectionComponent>
  ): HTMLImageElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll(
        '.quiz-tile:not(.interview-tile) .quiz-tile__image'
      )
    );
  }

  it('renders a real <img> per tile, not a CSS background — no [style.background]/[style.background-image] on the tile', () => {
    const { fixture } = render();
    const tile: HTMLElement = fixture.nativeElement.querySelector(
      '.quiz-tile:not(.interview-tile)'
    );
    const img = tileImages(fixture)[0];

    expect(img).toBeTruthy();
    expect(img.tagName).toBe('IMG');
    // jsdom reflects an unset inline background as '', never a url(...).
    expect(tile.style.backgroundImage).toBeFalsy();
  });

  it('exactly the first priorityTileCount tiles are loading="eager" (fetchpriority stays "auto"); the rest stay lazy', () => {
    const { fixture, comp } = render();
    const imgs = tileImages(fixture);

    expect(imgs.length).toBe(quizIds.length);
    expect(comp.priorityTileCount).toBe(6);

    imgs.forEach((img, i) => {
      // Deliberately loading="eager", NOT Angular `priority` — measured to
      // free the header logo (the only `priority`/fetchpriority="high"
      // image on the page) from contending with 6 tile fetches for the
      // browser's elevated-priority queue. No tile should ever read
      // fetchpriority="high" — that would mean `priority` crept back in.
      expect(img.getAttribute('fetchpriority')).not.toBe('high');
      if (i < comp.priorityTileCount) {
        expect(img.getAttribute('loading')).toBe('eager');
      } else {
        expect(img.getAttribute('loading')).toBe('lazy');
      }
    });
  });

  it('the header logo is the only high-priority image (eager, fetchpriority high, with its dimensions and srcset), so it leads the queue ahead of the tiles', () => {
    const { fixture } = render();
    const logo = (fixture.nativeElement as HTMLElement).querySelector('img.qd-brand__img')!;
    expect(logo.getAttribute('loading')).toBe('eager');
    expect(logo.getAttribute('fetchpriority')).toBe('high');
    expect(logo.getAttribute('width')).toBe('495');
    expect(logo.getAttribute('height')).toBe('144');
    expect(logo.getAttribute('srcset')).toContain('330w');
    expect(logo.getAttribute('sizes')).toBe('(max-width: 760px) 117px, 172px');
  });

  it('tile images are purely decorative: alt="" and aria-hidden, never a repeated quiz title', () => {
    const { fixture } = render();
    for (const img of tileImages(fixture)) {
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('tile images carry the .quiz-tile__image class the pointer-events: none SCSS rule targets', () => {
    // jsdom does not load/compile component SCSS (see this file's own note
    // above on native browser interaction not being simulated) — the actual
    // computed pointer-events: none is verified live in Playwright, alongside
    // the click-target/overlay-stacking check. This asserts the structural
    // hook the CSS rule depends on: the class is present on every tile image.
    const { fixture } = render();
    for (const img of tileImages(fixture)) {
      expect(img.classList.contains('quiz-tile__image')).toBe(true);
    }
  });

  it('tileImageUrl() passes a safe local/https path through unchanged', () => {
    const { comp } = render();
    const quiz: any = { quizId: 'dependency-injection' };
    expect(comp.tileImageUrl(quiz)).toBe(
      'assets/images/dependency-injection.webp'
    );
  });

  it('tileImageUrl() fails closed to the local placeholder for an unsafe/injection-shaped value', () => {
    const { comp } = render();
    const unsafe: any = { quizId: 'unsafe', image: 'javascript:alert(1)' };
    expect(comp.tileImageUrl(unsafe)).toBe(
      'assets/images/quiz-placeholder.svg'
    );

    const injection: any = {
      quizId: 'injection',
      image: 'assets/x.png"); background:red; --x:("'
    };
    expect(comp.tileImageUrl(injection)).toBe(
      'assets/images/quiz-placeholder.svg'
    );
  });

  // TODO #64: responsive tile thumbnails. The thumbnails are separate files; the originals stay for the Introduction page.
  it('a tile with generated thumbnails gets a 300w/450w/600w srcset of the THUMBNAILS and a sizes hint; src stays the original', () => {
    const { fixture } = render();
    const img = tileImages(fixture).find((i) => (i.getAttribute('src') ?? '').includes('/material.webp'))!;
    const srcset = img.getAttribute('srcset') ?? '';
    expect(srcset).toContain('assets/images/thumbs/material-300.webp 300w');
    expect(srcset).toContain('assets/images/thumbs/material-450.webp 450w');
    expect(srcset).toContain('assets/images/thumbs/material-600.webp 600w');
    expect(img.getAttribute('sizes')).toContain('(max-width: 760px) 300px, 150px'); // lazy images carry NgOptimizedImage's own 'auto, ' prefix
    expect(img.getAttribute('src')).toBe('assets/images/material.webp');
  });

  it('an SVG tile (TODO #64) gets the same normalised thumbnails as a WebP tile, while its src stays the original SVG (the enlargement dialog keeps it)', () => {
    const { fixture } = render();
    const img = tileImages(fixture).find((i) => (i.getAttribute('src') ?? '').includes('performance.svg'))!;
    expect(img.getAttribute('src')).toBe('assets/images/performance.svg'); // the original, unchanged
    expect(img.getAttribute('srcset')).toContain('assets/images/thumbs/performance-300.webp 300w');
    expect(img.getAttribute('srcset')).toContain('assets/images/thumbs/performance-600.webp 600w');
    expect(img.getAttribute('sizes')).toContain('(max-width: 760px) 300px, 150px'); // lazy images carry NgOptimizedImage's own 'auto, ' prefix
  });

  it('tileSrcset / tileSizes: only an image with generated thumbnails is given a srcset; others get undefined', () => {
    const { comp } = render();
    for (const url of ['assets/images/forms.webp', 'assets/images/http.svg']) {
      expect(comp.tileSrcset(url)).toBe('300w, 450w, 600w');
      expect(comp.tileSizes(url)).toBe('(max-width: 760px) 300px, 150px');
    }
    for (const url of ['assets/images/quiz-placeholder.svg', 'https://example.com/a.webp', 'assets/images/http.webp']) {
      expect(comp.tileSrcset(url)).toBeUndefined();
      expect(comp.tileSizes(url)).toBeUndefined();
    }
  });

  it('search still renders the CORRECT image for whichever quiz remains displayed', () => {
    const { fixture, comp } = render();
    comp.searchTerm.set('dep');
    fixture.detectChanges();

    const imgs = tileImages(fixture);
    expect(imgs.length).toBe(1);
    expect(imgs[0].getAttribute('ngSrc') ?? imgs[0].src).toContain(
      'dependency-injection.webp'
    );
  });

  it("sort still renders each tile's image matched to ITS OWN quiz, not a stale/shifted index", () => {
    const { fixture, comp } = render();
    comp.sortDifficulty.set('asc');
    comp.sortAlpha.set('az');
    fixture.detectChanges();

    const order = comp.displayedQuizzes().map((q) => q.quizId);
    const imgs = tileImages(fixture);
    expect(imgs.length).toBe(order.length);

    for (let i = 0; i < order.length; i++) {
      const expected = imageMap.get(order[i])!;
      const actual = imgs[i].getAttribute('ngSrc') ?? imgs[i].src;
      expect(actual).toContain(expected.split('/').pop()!);
    }
  });

  it('eager loading follows the CURRENT DISPLAYED POSITION after a sort, not the original quiz identity', () => {
    const { fixture, comp } = render();

    // Whichever quiz sorts into position 0 pre-sort was NOT necessarily
    // eager (e.g. 'performance' starts last, index 8, lazy). After sorting
    // it to the front, it must become eager — this is a property of the
    // SLOT, not of a particular quizId.
    comp.sortPrimary.set('difficulty');
    comp.sortDifficulty.set('desc'); // advanced first -> 'performance' moves to index 0
    comp.sortAlpha.set('az');
    fixture.detectChanges();

    const order = comp.displayedQuizzes().map((q) => q.quizId);
    expect(order[0]).toBe('performance');

    const imgs = tileImages(fixture);
    imgs.forEach((img, i) => {
      const expectedEager = i < comp.priorityTileCount;
      expect(img.getAttribute('loading') === 'eager').toBe(expectedEager);
      expect(img.getAttribute('fetchpriority')).not.toBe('high');
    });
  });

  it('eager loading follows the CURRENT DISPLAYED POSITION after a search narrows the list', () => {
    const { fixture, comp } = render();

    // Narrow to fewer results than priorityTileCount — every remaining tile
    // should be eager (all positions are < 6), none should be stranded
    // on lazy just because of its ORIGINAL, pre-filter index.
    comp.searchTerm.set('a'); // matches several milestones containing "a"
    fixture.detectChanges();

    const order = comp.displayedQuizzes().map((q) => q.quizId);
    expect(order.length).toBeGreaterThan(0);
    expect(order.length).toBeLessThanOrEqual(6);

    const imgs = tileImages(fixture);
    for (const img of imgs) {
      expect(img.getAttribute('loading')).toBe('eager');
      expect(img.getAttribute('fetchpriority')).not.toBe('high');
    }
  });
});

/**
 * Early Spring warm-up: QuizSelectionComponent is the earliest screen a user
 * reaches, so it now starts InterviewWarmupCoordinatorService's `/health`
 * ping on its OWN `ngOnInit`, well before Interview Mode's own Builder.
 * Uses REAL HttpClient (via HttpTestingController) and the REAL
 * TopicQuizMetadataService/InterviewWarmupCoordinatorService — unlike the
 * describe blocks above (which mock both) — so these tests can observe the
 * ACTUAL, independent HTTP requests this component fires on init: one to
 * Node (topic metadata) and one to Spring (the warm-up ping), and prove
 * neither blocks the other or this component's own rendering.
 */
describe('QuizSelectionComponent — early Spring warm-up', () => {
  function render(): {
    fixture: ComponentFixture<QuizSelectionComponent>;
    http: HttpTestingController;
  } {
    sessionStorage.clear();
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://node.test/api' },
        { provide: INTERVIEW_API_BASE_URL, useValue: 'http://spring.test/api' },
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        }
      ]
    });

    const fixture = TestBed.createComponent(QuizSelectionComponent);
    const http = TestBed.inject(HttpTestingController);
    return { fixture, http };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('initiates the Spring warm-up exactly once on init', () => {
    const { fixture, http } = render();
    fixture.detectChanges(); // ngOnInit

    const healthReqs = http.match(
      (req) => req.url === 'http://spring.test/api/health'
    );
    expect(healthReqs).toHaveLength(1);
    expect(healthReqs[0].request.method).toBe('GET');
    healthReqs[0].flush({ status: 'UP' });

    http
      .match((req) => req.url === 'http://node.test/api/quizzes')
      .forEach((r) => r.flush({ quizzes: [] }));
  });

  it('rendering and Node /quizzes metadata loading are not blocked by the Spring warm-up — both outstanding at once, warm-up left unresolved', () => {
    const { fixture, http } = render();
    fixture.detectChanges();

    // Both requests exist simultaneously, before either is flushed.
    const healthReq = http.expectOne(
      (req) => req.url === 'http://spring.test/api/health'
    );
    const metadataReq = http.expectOne(
      (req) => req.url === 'http://node.test/api/quizzes'
    );

    // Resolve Node's FIRST, while Spring's warm-up is left deliberately
    // unresolved — the page must already be fully rendered regardless.
    metadataReq.flush({ quizzes: [] });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.quiz-grid')).not.toBeNull();

    // Clean up the still-open warm-up so afterEach's verify() passes.
    healthReq.flush({ status: 'UP' });
  });

  it('a Spring warm-up failure never surfaces an error outside Interview Mode', () => {
    const { fixture, http } = render();
    fixture.detectChanges();

    const healthReq = http.expectOne(
      (req) => req.url === 'http://spring.test/api/health'
    );
    expect(() =>
      healthReq.error(new ProgressEvent('error'), {
        status: 503,
        statusText: 'Service Unavailable'
      })
    ).not.toThrow();

    // Nothing on this Node-owned page reacts to it at all.
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.quiz-grid')).not.toBeNull();

    http
      .match((req) => req.url === 'http://node.test/api/quizzes')
      .forEach((r) => r.flush({ quizzes: [] }));
  });

  it('destroying QuizSelectionComponent does NOT cancel the app-scoped in-flight warm-up', () => {
    const { fixture, http } = render();
    fixture.detectChanges();

    const healthReq = http.expectOne(
      (req) => req.url === 'http://spring.test/api/health'
    );
    expect(() => fixture.destroy()).not.toThrow();
    expect(healthReq.cancelled).toBe(false);

    // Still resolvable after destruction, with no observable effect.
    expect(() => healthReq.flush({ status: 'UP' })).not.toThrow();

    http
      .match((req) => req.url === 'http://node.test/api/quizzes')
      .forEach((r) => r.flush({ quizzes: [] }));
  });

  it('the warm-up never goes to Node, and Node metadata never goes to Spring', () => {
    const { fixture, http } = render();
    fixture.detectChanges();

    expect(
      http.match((req) => req.url === 'http://node.test/api/health')
    ).toHaveLength(0);
    expect(
      http.match((req) => req.url === 'http://spring.test/api/quizzes')
    ).toHaveLength(0);

    http
      .expectOne((req) => req.url === 'http://spring.test/api/health')
      .flush({ status: 'UP' });
    http
      .match((req) => req.url === 'http://node.test/api/quizzes')
      .forEach((r) => r.flush({ quizzes: [] }));
  });
});

/**
 * Sort controls: the toolbar now has ONE Difficulty toggle button and ONE
 * alphabetical toggle button (`[ Difficulty ↑ ]  [ A–Z ]`) in place of a label,
 * an ↑/↓ button pair and an A–Z / Z–A dropdown. The ORDERING is unchanged and
 * so is the state: two independent dimensions the component already owned —
 * difficulty is the primary grouping (by RANK, not by the difficulty strings) and
 * A–Z / Z–A orders quizzes WITHIN each difficulty group. Everything below drives
 * the REAL rendered buttons and reads the REAL rendered tile order.
 *
 * Two quizzes per difficulty, listed in an order that is neither sorted nor
 * reversed, so "within each difficulty" is genuinely exercised.
 */
describe('QuizSelectionComponent — sort controls (Difficulty / A–Z toggle buttons)', () => {
  const CATALOG: ReadonlyArray<
    readonly [id: string, title: string, difficulty: string]
  > = [
    ['components', 'Angular Components', 'beginner'],
    ['bindings', 'Angular Bindings', 'beginner'],
    ['signals', 'Angular Signals', 'intermediate'],
    ['directives', 'Angular Directives', 'intermediate'],
    ['performance', 'Performance Tuning', 'advanced'],
    ['architecture', 'Angular Architecture', 'advanced']
  ];

  // Difficulty direction first, alphabetical direction second. Worked out by
  // hand: rank groups Beginner < Intermediate < Advanced, then title A–Z / Z–A.
  // ONE alphabetical list across every difficulty (A–Z primary): no grouping.
  const FLAT_AZ = [
    'architecture',
    'bindings',
    'components',
    'directives',
    'signals',
    'performance'
  ];
  const FLAT_ZA = [...FLAT_AZ].reverse();
  const ASC_AZ = [
    'bindings',
    'components',
    'directives',
    'signals',
    'architecture',
    'performance'
  ];
  const ASC_ZA = [
    'components',
    'bindings',
    'signals',
    'directives',
    'performance',
    'architecture'
  ];
  const DESC_AZ = [
    'architecture',
    'performance',
    'directives',
    'signals',
    'bindings',
    'components'
  ];
  const DESC_ZA = [
    'performance',
    'architecture',
    'signals',
    'directives',
    'components',
    'bindings'
  ];
  const AZ = 'A–Z';
  const ZA = 'Z–A';

  function render(seed?: () => void): {
    fixture: ComponentFixture<QuizSelectionComponent>;
    comp: QuizSelectionComponent;
  } {
    sessionStorage.clear();
    localStorage.clear();
    seed?.();

    const metadataApi: any = {
      load: jest.fn(() => of(CATALOG.map(([quizId]) => ({ quizId })))),
      difficultyByQuiz: signal(
        new Map<string, string | null>(CATALOG.map(([id, , d]) => [id, d]))
      ),
      milestoneByQuiz: signal(
        new Map<string, string>(CATALOG.map(([id, t]) => [id, t]))
      ),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(
        new Map<string, string>(CATALOG.map(([id]) => [id, `About ${id}.`]))
      ),
      imageByQuiz: signal(new Map<string, string>()),
      factsByQuiz: signal(new Map<string, readonly string[]>()),
      questionCountByQuiz: signal(
        new Map<string, number | null>(CATALOG.map(([id]) => [id, 5]))
      ),
      imageFor: () => '',
      factsFor: () => []
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadataApi },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        }
      ]
    });

    const fixture = TestBed.createComponent(QuizSelectionComponent);
    fixture.componentInstance.sortPrimary.set('difficulty'); // these tests cover the difficulty-GROUPED sort; the default is one A–Z list
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance };
  }

  // ── reading and driving the REAL rendered controls / tiles ─────────
  type Ctx = ReturnType<typeof render>;
  const el = ({ fixture }: Ctx): HTMLElement => fixture.nativeElement;
  const difficultyBtn = (c: Ctx): HTMLButtonElement =>
    el(c).querySelector('.toolbar .sort-btn--difficulty')!;
  const alphaBtn = (c: Ctx): HTMLButtonElement =>
    el(c).querySelector('.toolbar .sort-btn--alpha')!;
  const btnText = (b: HTMLButtonElement): string =>
    b.querySelector('.sort-btn__text')!.textContent!.trim();
  const arrow = (c: Ctx): string =>
    difficultyBtn(c).querySelector('mat-icon')!.textContent!.trim();
  /** The tile order the USER sees, as quiz ids (via the rendered titles). */
  const renderedIds = (c: Ctx): string[] =>
    Array.from(el(c).querySelectorAll('.quiz-title')).map((t) => {
      const title = t.textContent!.trim();
      return CATALOG.find(([, ttl]) => ttl === title)![0];
    });
  const click = (c: Ctx, btn: HTMLButtonElement): void => {
    btn.click();
    c.fixture.detectChanges();
  };

  it('renders ONE Difficulty button and ONE alphabetical button — no "Sort by difficulty:" label, no ↑/↓ pair, no dropdown', () => {
    const c = render();
    const toolbarSort = el(c).querySelector('.toolbar aqp-quiz-sort')!;

    expect(toolbarSort.querySelectorAll('button')).toHaveLength(2);
    expect(toolbarSort.querySelector('select')).toBeNull();
    expect(toolbarSort.textContent).not.toContain('Sort by difficulty:');
    expect(btnText(difficultyBtn(c))).toBe('Difficulty');
    expect(arrow(c)).toBe('arrow_upward');
    expect(btnText(alphaBtn(c))).toBe(AZ);
  });

  describe('Difficulty ordering — by RANK, never by the difficulty strings', () => {
    it('Difficulty ↑: Beginner → Intermediate → Advanced', () => {
      const c = render();

      expect(renderedIds(c)).toEqual(ASC_AZ);
      expect(c.comp.displayedQuizzes().map((q) => q.difficulty)).toEqual([
        'beginner',
        'beginner',
        'intermediate',
        'intermediate',
        'advanced',
        'advanced'
      ]);
    });

    it('Difficulty ↓: Advanced → Intermediate → Beginner', () => {
      const c = render();
      click(c, difficultyBtn(c));

      expect(renderedIds(c)).toEqual(DESC_AZ);
      expect(c.comp.displayedQuizzes().map((q) => q.difficulty)).toEqual([
        'advanced',
        'advanced',
        'intermediate',
        'intermediate',
        'beginner',
        'beginner'
      ]);
    });

    it('is NOT a plain alphabetical sort of the strings (that would put "advanced" before "beginner")', () => {
      const c = render();

      const firstGroup = c.comp
        .displayedQuizzes()
        .slice(0, 2)
        .map((q) => q.difficulty);
      expect(firstGroup).toEqual(['beginner', 'beginner']);
      const alphabeticalStrings = [...CATALOG.map(([, , d]) => d)].sort();
      expect(alphabeticalStrings[0]).toBe('advanced'); // what a string sort would have led with
      expect(c.comp.displayedQuizzes()[0].difficulty).not.toBe(
        alphabeticalStrings[0]
      );
    });
  });

  describe('the buttons toggle', () => {
    it('Difficulty: ↑ ↔ ↓ — arrow, accessible name and tile order all follow', () => {
      const c = render();
      expect([arrow(c), difficultyBtn(c).getAttribute('aria-label')]).toEqual([
        'arrow_upward',
        'Sort by difficulty ascending'
      ]);

      click(c, difficultyBtn(c));
      expect([arrow(c), difficultyBtn(c).getAttribute('aria-label')]).toEqual([
        'arrow_downward',
        'Sort by difficulty descending'
      ]);
      expect(renderedIds(c)).toEqual(DESC_AZ);
      expect(c.comp.sortDifficulty()).toBe('desc');

      click(c, difficultyBtn(c));
      expect([arrow(c), difficultyBtn(c).getAttribute('aria-label')]).toEqual([
        'arrow_upward',
        'Sort by difficulty ascending'
      ]);
      expect(renderedIds(c)).toEqual(ASC_AZ);
      expect(c.comp.sortDifficulty()).toBe('asc');
    });

    it('A–Z ↔ Z–A: choosing it makes ONE alphabetical list across every difficulty; pressing it again reverses that list', () => {
      const c = render(); // difficulty-grouped mode is primary here
      expect(renderedIds(c)).toEqual(ASC_AZ);
      expect([
        btnText(alphaBtn(c)),
        alphaBtn(c).getAttribute('aria-label')
      ]).toEqual([AZ, 'Sort alphabetically A to Z. Select to sort Z to A.']);

      // First press: the A–Z sort becomes primary and KEEPS its direction (A–Z), no grouping.
      click(c, alphaBtn(c));
      expect(c.comp.sortPrimary()).toBe('alpha');
      expect(btnText(alphaBtn(c))).toBe(AZ);
      expect(renderedIds(c)).toEqual(FLAT_AZ);
      expect(c.comp.sortAlpha()).toBe('az');

      // Second press flips it to Z–A, still one list.
      click(c, alphaBtn(c));
      expect([
        btnText(alphaBtn(c)),
        alphaBtn(c).getAttribute('aria-label')
      ]).toEqual([ZA, 'Sort alphabetically Z to A. Select to sort A to Z.']);
      expect(renderedIds(c)).toEqual(FLAT_ZA);
      expect(c.comp.sortAlpha()).toBe('za');

      click(c, alphaBtn(c));
      expect(btnText(alphaBtn(c))).toBe(AZ);
      expect(renderedIds(c)).toEqual(FLAT_AZ);
    });

    it('switching between the two: activating the other sort keeps ITS direction, pressing the primary one flips it, and the order follows every time', () => {
      const c = render();
      const step = (
        btn: HTMLButtonElement,
        expected: string[],
        primary: string,
        difficulty: string,
        alpha: string
      ): void => {
        click(c, btn);
        expect(renderedIds(c)).toEqual(expected);
        expect([
          c.comp.sortPrimary(),
          c.comp.sortDifficulty(),
          c.comp.sortAlpha()
        ]).toEqual([primary, difficulty, alpha]);
      };

      expect(renderedIds(c)).toEqual(ASC_AZ);
      step(difficultyBtn(c), DESC_AZ, 'difficulty', 'desc', 'az'); // primary: flips
      step(alphaBtn(c), FLAT_AZ, 'alpha', 'desc', 'az'); // activates, keeps A–Z, no grouping
      step(alphaBtn(c), FLAT_ZA, 'alpha', 'desc', 'za'); // primary: flips
      step(difficultyBtn(c), DESC_ZA, 'difficulty', 'desc', 'za'); // activates, keeps descending
      step(difficultyBtn(c), ASC_ZA, 'difficulty', 'asc', 'za'); // primary: flips
      step(alphaBtn(c), FLAT_ZA, 'alpha', 'asc', 'za'); // activates, keeps Z–A
      step(alphaBtn(c), FLAT_AZ, 'alpha', 'asc', 'az'); // primary: flips
    });

    it('keeps keyboard focus on the pressed button after it re-renders (the old ↑/↓ pair disabled the pressed button)', () => {
      const c = render();
      document.body.appendChild(el(c)); // focus needs an attached element
      const btn = difficultyBtn(c);
      btn.focus();
      click(c, btn);

      expect(difficultyBtn(c).disabled).toBe(false);
      expect(document.activeElement).toBe(difficultyBtn(c));
      el(c).remove();
    });
  });

  describe('A–Z is one alphabetical list (regression: it used to stay grouped by difficulty)', () => {
    it('the component defaults to alpha-primary, A–Z: Angular Architecture … Performance Tuning', () => {
      const c = render(() => localStorage.clear());
      c.comp.sortPrimary.set('alpha'); // render() pins grouped mode for the legacy tests; the real default is asserted in the next test
      c.fixture.detectChanges();
      expect(renderedIds(c)).toEqual(FLAT_AZ);
      // difficulties are interleaved, i.e. not grouped
      expect(c.comp.displayedQuizzes().map((q) => q.difficulty)).toEqual([
        'advanced',
        'beginner',
        'beginner',
        'intermediate',
        'intermediate',
        'advanced'
      ]);
    });

    it('Z–A is the exact reverse single list', () => {
      const c = render();
      click(c, alphaBtn(c)); // A–Z primary
      click(c, alphaBtn(c)); // Z–A
      expect(renderedIds(c)).toEqual(FLAT_ZA);
    });

    it('sorting never mutates the source collection', () => {
      const c = render();
      const before = c.comp.quizzes()!.map((q) => q.quizId);
      click(c, alphaBtn(c));
      click(c, alphaBtn(c));
      click(c, difficultyBtn(c));
      expect(c.comp.quizzes()!.map((q) => q.quizId)).toEqual(before);
    });

    it('a saved primary-sort choice is restored', () => {
      const c = render(() => {
        localStorage.setItem('quizSortPrimary', 'alpha');
        localStorage.setItem('quizSortAlpha', 'za');
      });
      expect(renderedIds(c)).toEqual(FLAT_ZA);
    });
  });

  describe('search is by quiz title only', () => {
    it('does not match words that appear only in a teaser or summary, and clearing restores the sorted list', () => {
      const c = render();
      click(c, alphaBtn(c)); // flat A–Z
      c.comp.quizzes()!.forEach((q) => {
        (q as any).teaser = 'zebra teaser words';
        (q as any).summary = 'zebra summary words';
      });
      c.comp.searchTerm.set('zebra');
      c.fixture.detectChanges();
      expect(renderedIds(c)).toEqual([]);

      c.comp.searchTerm.set('');
      c.fixture.detectChanges();
      expect(renderedIds(c)).toEqual(FLAT_AZ);
    });

    it('stays case-insensitive, partial and multi-word, composes with a difficulty filter and sorting', () => {
      const c = render();
      c.comp.searchTerm.set('ANGULAR sig');
      c.fixture.detectChanges();
      expect(renderedIds(c)).toEqual(['signals']);
      c.comp.searchTerm.set('ang');
      c.comp.difficultyFilter.set('beginner');
      click(c, alphaBtn(c)); // flat A–Z within the filter
      expect(renderedIds(c)).toEqual(['bindings', 'components']);
      click(c, alphaBtn(c)); // Z–A
      expect(renderedIds(c)).toEqual(['components', 'bindings']);
    });
  });

  describe('search and sorting together', () => {
    it('search narrows the list and every sort combination still orders the survivors correctly', () => {
      const c = render();
      c.comp.searchTerm.set('angular'); // word-start match: everything except "Performance Tuning"
      c.fixture.detectChanges();

      expect(renderedIds(c)).toEqual(
        ASC_AZ.filter((id) => id !== 'performance')
      );
      click(c, difficultyBtn(c));
      expect(renderedIds(c)).toEqual(
        DESC_AZ.filter((id) => id !== 'performance')
      );
      click(c, alphaBtn(c)); // activates A–Z: one list, no grouping
      expect(renderedIds(c)).toEqual(
        FLAT_AZ.filter((id) => id !== 'performance')
      );
      click(c, alphaBtn(c)); // flips to Z–A
      expect(renderedIds(c)).toEqual(
        FLAT_ZA.filter((id) => id !== 'performance')
      );
      click(c, difficultyBtn(c)); // activates Difficulty, keeps ↓, Z–A inside each group
      expect(renderedIds(c)).toEqual(
        DESC_ZA.filter((id) => id !== 'performance')
      );
    });

    it('sorting never changes the search term, and the search never changes the sort state', () => {
      const c = render();
      c.comp.searchTerm.set('angular');
      c.fixture.detectChanges();

      click(c, difficultyBtn(c));
      click(c, alphaBtn(c));
      click(c, alphaBtn(c));
      expect(c.comp.searchTerm()).toBe('angular');

      c.comp.searchTerm.set('');
      c.fixture.detectChanges();
      expect([c.comp.sortDifficulty(), c.comp.sortAlpha()]).toEqual([
        'desc',
        'za'
      ]);
    });

    it('a search with no matches shows nothing; clearing it restores the list in the CURRENT sort order', () => {
      const c = render();
      click(c, difficultyBtn(c)); // desc / az

      c.comp.searchTerm.set('zzz-no-such-topic');
      c.fixture.detectChanges();
      expect(renderedIds(c)).toEqual([]);
      click(c, alphaBtn(c)); // buttons keep working over an empty result (A–Z becomes primary)
      click(c, alphaBtn(c)); // Z–A

      c.comp.searchTerm.set('');
      c.fixture.detectChanges();
      expect(renderedIds(c)).toEqual(FLAT_ZA);
    });

    it('search matches only the title (not the difficulty), exactly as before', () => {
      const c = render();
      c.comp.searchTerm.set('advanced'); // a difficulty, not a title word
      c.fixture.detectChanges();

      expect(renderedIds(c)).toEqual([]);
    });
  });

  describe('persistence is unchanged', () => {
    it('stores the two directions and which sort is primary', () => {
      const c = render();
      expect([
        localStorage.getItem('quizSortDifficulty'),
        localStorage.getItem('quizSortAlpha'),
        localStorage.getItem('quizSortPrimary')
      ]).toEqual(['asc', 'az', 'difficulty']);

      click(c, difficultyBtn(c)); // primary: flips to descending
      click(c, alphaBtn(c)); // activates the A–Z sort, direction kept
      c.fixture.detectChanges();
      expect([
        localStorage.getItem('quizSortDifficulty'),
        localStorage.getItem('quizSortAlpha'),
        localStorage.getItem('quizSortPrimary')
      ]).toEqual(['desc', 'az', 'alpha']);

      click(c, alphaBtn(c)); // primary: flips
      c.fixture.detectChanges();
      expect(localStorage.getItem('quizSortAlpha')).toBe('za');
    });

    it('restores a saved preference and the buttons show it', () => {
      const c = render(() => {
        localStorage.setItem('quizSortDifficulty', 'desc');
        localStorage.setItem('quizSortAlpha', 'za');
      });

      expect(renderedIds(c)).toEqual(DESC_ZA);
      expect([arrow(c), btnText(alphaBtn(c))]).toEqual(['arrow_downward', ZA]);
      expect(difficultyBtn(c).getAttribute('aria-label')).toBe(
        'Sort by difficulty descending'
      );
      expect(alphaBtn(c).getAttribute('aria-label')).toBe(
        'Sort alphabetically Z to A. Select to sort A to Z.'
      );
    });

    it('ignores a corrupt saved value and falls back to the defaults', () => {
      const c = render(() => {
        localStorage.setItem('quizSortDifficulty', 'sideways');
        localStorage.setItem('quizSortAlpha', 'qq');
      });

      expect(renderedIds(c)).toEqual(ASC_AZ);
    });
  });
});

/**
 * Difficulty FILTER: a Material select beside the sort buttons —
 * `[ All Difficulties ▾ ] [ Difficulty ↑ ] [ A–Z ]` — that decides WHICH quizzes
 * are shown. It is independent of the two sort dimensions (which decide their
 * ORDER, unchanged: difficulty is the primary grouping, A–Z / Z–A orders within
 * each difficulty) and composes with search: a quiz must satisfy both.
 *
 * Everything below drives the REAL rendered select, search box and sort buttons
 * and reads the REAL rendered tile order. Two quizzes per difficulty, listed
 * unsorted, so "within a difficulty" is genuinely exercised.
 */
describe('QuizSelectionComponent — difficulty filter', () => {
  type Row = readonly [id: string, title: string, difficulty: string];
  const CATALOG: ReadonlyArray<Row> = [
    ['components', 'Angular Components', 'beginner'],
    ['bindings', 'Angular Bindings', 'beginner'],
    ['signals', 'Angular Signals', 'intermediate'],
    ['directives', 'Angular Directives', 'intermediate'],
    ['performance', 'Performance Tuning', 'advanced'],
    ['architecture', 'Angular Architecture', 'advanced']
  ];

  // Worked out by hand. Sort orders when ALL difficulties are shown …
  const ASC_AZ = [
    'bindings',
    'components',
    'directives',
    'signals',
    'architecture',
    'performance'
  ];
  const ASC_ZA = [
    'components',
    'bindings',
    'signals',
    'directives',
    'performance',
    'architecture'
  ];
  const DESC_AZ = [
    'architecture',
    'performance',
    'directives',
    'signals',
    'bindings',
    'components'
  ];
  const DESC_ZA = [
    'performance',
    'architecture',
    'signals',
    'directives',
    'components',
    'bindings'
  ];
  // … and the members of each single difficulty, A–Z then Z–A.
  const ONLY: Record<
    'beginner' | 'intermediate' | 'advanced',
    { az: string[]; za: string[] }
  > = {
    beginner: {
      az: ['bindings', 'components'],
      za: ['components', 'bindings']
    },
    intermediate: {
      az: ['directives', 'signals'],
      za: ['signals', 'directives']
    },
    advanced: {
      az: ['architecture', 'performance'],
      za: ['performance', 'architecture']
    }
  };
  const LABEL: Record<string, string> = {
    all: 'All Difficulties',
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced'
  };

  // Test double for Angular CDK's LiveAnnouncer (2026-10-17): the real
  // service appends its own singleton element to `document.body`, outside
  // any component's template, and writes to it asynchronously (its own
  // internal 100ms timer, run outside the Angular zone) — not something a
  // synchronous `fixture.detectChanges()` can observe directly. Mocking it
  // lets tests assert exactly what the COMPONENT is responsible for (did
  // it ask to announce the right message, at the right time, and never a
  // stale one) without claiming anything about whether an AT actually
  // speaks it — that remains a manual-only claim.
  function createLiveAnnouncerMock() {
    const calls: Array<{ type: 'announce' | 'clear'; message?: string }> = [];
    return {
      announce: jest.fn((message: string) => {
        calls.push({ type: 'announce', message });
        return Promise.resolve();
      }),
      clear: jest.fn(() => {
        calls.push({ type: 'clear' });
      }),
      _calls: calls
    };
  }
  type LiveAnnouncerMock = ReturnType<typeof createLiveAnnouncerMock>;

  async function render(catalog: ReadonlyArray<Row> = CATALOG) {
    sessionStorage.clear();
    localStorage.clear();
    const liveAnnouncer = createLiveAnnouncerMock();

    const metadataApi: any = {
      load: jest.fn(() => of(catalog.map(([quizId]) => ({ quizId })))),
      difficultyByQuiz: signal(
        new Map<string, string | null>(catalog.map(([id, , d]) => [id, d]))
      ),
      milestoneByQuiz: signal(
        new Map<string, string>(catalog.map(([id, t]) => [id, t]))
      ),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(
        new Map<string, string>(catalog.map(([id]) => [id, `About ${id}.`]))
      ),
      imageByQuiz: signal(new Map<string, string>()),
      factsByQuiz: signal(new Map<string, readonly string[]>()),
      questionCountByQuiz: signal(
        new Map<string, number | null>(catalog.map(([id]) => [id, 5]))
      ),
      imageFor: () => '',
      factsFor: () => []
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadataApi },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        },
        { provide: LiveAnnouncer, useValue: liveAnnouncer }
      ]
    });

    const fixture = TestBed.createComponent(QuizSelectionComponent);
    fixture.componentInstance.sortPrimary.set('difficulty'); // these tests cover the difficulty-GROUPED sort; the default is one A–Z list
    fixture.detectChanges();
    await fixture.whenStable(); // MatSelect applies its initial selection in a microtask
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, catalog, liveAnnouncer };
  }

  type Ctx = Awaited<ReturnType<typeof render>>;
  const el = (c: Ctx): HTMLElement => c.fixture.nativeElement;
  const selectHost = (c: Ctx): HTMLSelectElement =>
    el(c).querySelector('.toolbar aqp-quiz-difficulty-filter select')!;
  const selectShows = (c: Ctx): string =>
    (selectHost(c).options[selectHost(c).selectedIndex]?.textContent ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  const difficultyBtn = (c: Ctx): HTMLButtonElement =>
    el(c).querySelector('.toolbar .sort-btn--difficulty')!;
  const alphaBtn = (c: Ctx): HTMLButtonElement =>
    el(c).querySelector('.toolbar .sort-btn--alpha')!;
  const searchInput = (c: Ctx): HTMLInputElement =>
    el(c).querySelector('.toolbar aqp-quiz-search input')!;
  const titles = (c: Ctx): string[] =>
    Array.from(el(c).querySelectorAll('.quiz-title')).map((t) =>
      t.textContent!.trim()
    );
  const renderedIds = (c: Ctx): string[] =>
    titles(c).map((title) => c.catalog.find(([, ttl]) => ttl === title)![0]);
  const noResults = (c: Ctx): HTMLElement[] =>
    Array.from(el(c).querySelectorAll<HTMLElement>('.no-results'));
  // The CURRENT announcement state (2026-10-17): the component now calls
  // Angular CDK's LiveAnnouncer, mocked above, instead of writing to its
  // own DOM span. "Not announcing" means the LAST call was `.clear()` (or
  // nothing has been called yet), not that some element's text is empty.
  const announcement = (c: Ctx): string | null => {
    const calls = c.liveAnnouncer._calls;
    const last = calls[calls.length - 1];
    return last && last.type === 'announce'
      ? (last.message ?? '').replace(/\s+/g, ' ').trim() || null
      : null;
  };

  async function settle(c: Ctx): Promise<void> {
    c.fixture.detectChanges();
    await c.fixture.whenStable();
    c.fixture.detectChanges();
  }
  /** Choose an option in the REAL (native) select, the way the browser reports it: set the value, fire "change". */
  async function chooseDifficulty(
    c: Ctx,
    value: 'all' | 'beginner' | 'intermediate' | 'advanced'
  ): Promise<void> {
    selectHost(c).value = value;
    selectHost(c).dispatchEvent(new Event('change', { bubbles: true }));
    await settle(c);
  }
  /** Type into the REAL search box. */
  async function search(c: Ctx, term: string): Promise<void> {
    const input = searchInput(c);
    input.value = term;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(c);
  }
  const flatAz = (c: Ctx): string[] =>
    [...c.catalog]
      .sort((a, b) => a[1].toLowerCase().localeCompare(b[1].toLowerCase()))
      .map(([id]) => id);
  const flatZa = (c: Ctx): string[] => flatAz(c).reverse();
  async function press(c: Ctx, btn: HTMLButtonElement): Promise<void> {
    btn.click();
    await settle(c);
  }

  describe('default', () => {
    it('starts on "All Difficulties" and shows every quiz, exactly as before the filter existed', async () => {
      const c = await render();

      expect(c.comp.difficultyFilter()).toBe('all');
      expect(selectShows(c)).toBe('All Difficulties');
      expect(renderedIds(c)).toEqual(ASC_AZ);
      expect(renderedIds(c)).toHaveLength(6);
    });

    it('sits with the sort controls — [ filter ] [ Difficulty ] [ A–Z ] — and is independent of them', async () => {
      const c = await render();

      const group = el(c).querySelector('.toolbar .toolbar-controls')!;
      expect(
        Array.from(group.children).map((e) => e.tagName.toLowerCase())
      ).toEqual(['aqp-quiz-difficulty-filter', 'aqp-quiz-sort']);
      expect(
        el(c).querySelectorAll('.toolbar aqp-quiz-sort button')
      ).toHaveLength(2); // the sort control is unchanged
    });
  });

  describe('filtering by a single difficulty', () => {
    it.each([
      ['beginner', ['bindings', 'components']],
      ['intermediate', ['directives', 'signals']],
      ['advanced', ['architecture', 'performance']]
    ] as const)('%s shows ONLY %s quizzes', async (difficulty, expectedIds) => {
      const c = await render();
      await chooseDifficulty(c, difficulty);

      expect(c.comp.difficultyFilter()).toBe(difficulty);
      expect(selectShows(c)).toBe(LABEL[difficulty]);
      expect(renderedIds(c)).toEqual(expectedIds);
      expect(
        c.comp.displayedQuizzes().every((q) => q.difficulty === difficulty)
      ).toBe(true);
    });

    it('returning to "All Difficulties" restores every quiz, in the current two-dimensional order', async () => {
      const c = await render();
      await chooseDifficulty(c, 'advanced');
      expect(renderedIds(c)).toHaveLength(2);

      await chooseDifficulty(c, 'all');
      expect(selectShows(c)).toBe('All Difficulties');
      expect(renderedIds(c)).toEqual(ASC_AZ);

      // …and it is still the full two-dimensional sort, not something the filter flattened.
      await press(c, difficultyBtn(c));
      await press(c, alphaBtn(c));
      await press(c, alphaBtn(c));
      expect(renderedIds(c)).toEqual(flatZa(c));
    });

    it('a quiz with no difficulty shows under "All Difficulties" only', async () => {
      const c = await render([...CATALOG, ['mystery', 'Mystery Topic', '']]);
      expect(renderedIds(c)).toContain('mystery');

      for (const d of ['beginner', 'intermediate', 'advanced'] as const) {
        await chooseDifficulty(c, d);
        expect(renderedIds(c)).not.toContain('mystery');
      }
      await chooseDifficulty(c, 'all');
      expect(renderedIds(c)).toContain('mystery');
    });
  });

  describe('composes with the sort dimensions', () => {
    it.each(['beginner', 'intermediate', 'advanced'] as const)(
      '%s + A–Z: only that difficulty, alphabetical',
      async (difficulty) => {
        const c = await render();
        await chooseDifficulty(c, difficulty);

        expect(c.comp.sortAlpha()).toBe('az');
        expect(renderedIds(c)).toEqual(ONLY[difficulty].az);
      }
    );

    it.each(['beginner', 'intermediate', 'advanced'] as const)(
      '%s + Z–A: only that difficulty, reverse-alphabetical',
      async (difficulty) => {
        const c = await render();
        c.comp.sortAlpha.set('za');
        await settle(c);
        await chooseDifficulty(c, difficulty);

        expect(c.comp.sortAlpha()).toBe('za');
        expect(renderedIds(c)).toEqual(ONLY[difficulty].za);
      }
    );

    it('toggling A–Z / Z–A while a difficulty is selected reorders within it and keeps the selection', async () => {
      const c = await render();
      await chooseDifficulty(c, 'intermediate');

      await press(c, alphaBtn(c)); // activates A–Z, direction kept
      expect(renderedIds(c)).toEqual(ONLY.intermediate.az);
      await press(c, alphaBtn(c));
      expect(renderedIds(c)).toEqual(ONLY.intermediate.za);
      await press(c, alphaBtn(c));
      expect(renderedIds(c)).toEqual(ONLY.intermediate.az);
      expect(selectShows(c)).toBe('Intermediate');
    });

    it('changing Difficulty ↑/↓ while one difficulty is selected does not break the filtered results', async () => {
      const c = await render();
      await chooseDifficulty(c, 'intermediate');

      await press(c, difficultyBtn(c)); // ↓
      expect(c.comp.sortDifficulty()).toBe('desc');
      expect(renderedIds(c)).toEqual(ONLY.intermediate.az); // same single group, same order
      await press(c, difficultyBtn(c)); // ↑
      expect(c.comp.sortDifficulty()).toBe('asc');
      expect(renderedIds(c)).toEqual(ONLY.intermediate.az);
      expect(selectShows(c)).toBe('Intermediate');

      // The direction chosen meanwhile is remembered: back on All it groups accordingly.
      await press(c, difficultyBtn(c)); // ↓ again
      await chooseDifficulty(c, 'all');
      expect(renderedIds(c)).toEqual(DESC_AZ);
    });

    it('with All Difficulties the two-dimensional sort behaves exactly as before, in every combination', async () => {
      const c = await render();
      await chooseDifficulty(c, 'all');

      expect(renderedIds(c)).toEqual(ASC_AZ);
      await press(c, difficultyBtn(c));
      expect(renderedIds(c)).toEqual(DESC_AZ);
      await press(c, alphaBtn(c)); // A–Z primary: ONE list across all difficulties
      expect(renderedIds(c)).toEqual(flatAz(c));
      await press(c, alphaBtn(c));
      expect(renderedIds(c)).toEqual(flatZa(c));
      await press(c, difficultyBtn(c)); // Difficulty primary again, keeps ↓
      expect(renderedIds(c)).toEqual(DESC_ZA);
      await press(c, difficultyBtn(c));
      expect(renderedIds(c)).toEqual(ASC_ZA);
    });

    it('choosing a filter never alters either sort dimension — in memory or in storage', async () => {
      const c = await render();
      await press(c, difficultyBtn(c));
      await press(c, alphaBtn(c));
      await press(c, alphaBtn(c)); // desc / za
      const sortKeys = {
        d: localStorage.getItem('quizSortDifficulty'),
        a: localStorage.getItem('quizSortAlpha')
      };
      expect(sortKeys).toEqual({ d: 'desc', a: 'za' });

      for (const d of [
        'beginner',
        'advanced',
        'intermediate',
        'all'
      ] as const) {
        await chooseDifficulty(c, d);
        expect([c.comp.sortDifficulty(), c.comp.sortAlpha()]).toEqual([
          'desc',
          'za'
        ]);
        expect([
          localStorage.getItem('quizSortDifficulty'),
          localStorage.getItem('quizSortAlpha')
        ]).toEqual(['desc', 'za']);
      }
    });
  });

  describe('composes with search', () => {
    it.each([
      ['intermediate', 'angular', ['directives', 'signals']],
      ['beginner', 'angular', ['bindings', 'components']],
      ['advanced', 'angular', ['architecture']], // "Performance Tuning" fails the search
      ['advanced', 'perf', ['performance']],
      ['beginner', 'perf', []] // the search matches, but not in this difficulty
    ] as const)(
      '%s + search "%s" keeps only quizzes that satisfy BOTH',
      async (difficulty, term, expectedIds) => {
        const c = await render();
        await chooseDifficulty(c, difficulty);
        await search(c, term);

        expect(renderedIds(c)).toEqual(expectedIds);
      }
    );

    it('the order of the two actions does not matter', async () => {
      const a = await render();
      await search(a, 'angular');
      await chooseDifficulty(a, 'intermediate');
      const searchFirst = renderedIds(a);
      TestBed.resetTestingModule();

      const b = await render();
      await chooseDifficulty(b, 'intermediate');
      await search(b, 'angular');

      expect(searchFirst).toEqual(['directives', 'signals']);
      expect(renderedIds(b)).toEqual(searchFirst);
    });

    it('clearing the search keeps the selected difficulty (it does not fall back to everything)', async () => {
      const c = await render();
      await chooseDifficulty(c, 'intermediate');
      await search(c, 'sig');
      expect(renderedIds(c)).toEqual(['signals']);

      await search(c, '');

      expect(renderedIds(c)).toEqual(ONLY.intermediate.az);
      expect(selectShows(c)).toBe('Intermediate');
      expect(c.comp.difficultyFilter()).toBe('intermediate');
    });

    it('changing the difficulty never clears or alters the search field', async () => {
      const c = await render();
      await search(c, 'angular');

      for (const d of ['beginner', 'advanced', 'all'] as const) {
        await chooseDifficulty(c, d);
        expect(c.comp.searchTerm()).toBe('angular');
        expect(searchInput(c).value).toBe('angular');
      }
    });

    it('the search box still works with the default filter exactly as before', async () => {
      const c = await render();
      await search(c, 'angular');

      expect(renderedIds(c)).toEqual(
        ASC_AZ.filter((id) => id !== 'performance')
      );
    });
  });

  describe('empty results use the ONE existing no-results element', () => {
    it('search AND filter together: names both in the VISIBLE text, and the SAME announcer (LiveAnnouncer) carries that message — no second, competing live region', async () => {
      const c = await render();
      await chooseDifficulty(c, 'beginner');
      await search(c, 'perf');

      expect(renderedIds(c)).toEqual([]);
      expect(noResults(c)).toHaveLength(1);
      expect(noResults(c)[0].textContent!.trim()).toBe(
        'No quizzes match your search and difficulty filter.'
      );
      // .no-results is no longer its own live region (no role/aria-live) —
      // it's purely the visible text. The ONE announcer says the same
      // message, consolidating what used to be two competing regions.
      expect([
        noResults(c)[0].getAttribute('role'),
        noResults(c)[0].getAttribute('aria-live')
      ]).toEqual([null, null]);
      expect(announcement(c)).toBe(
        'No quizzes match your search and difficulty filter.'
      );
    });

    it('search alone: the existing visible message, unchanged, and the announcer carries it too', async () => {
      const c = await render();
      await search(c, 'zzz-no-such-topic');

      expect(noResults(c)).toHaveLength(1);
      expect(noResults(c)[0].textContent!.trim()).toBe(
        'No quizzes match your search.'
      );
      expect(announcement(c)).toBe('No quizzes match your search.');
    });

    it('filter alone (a difficulty with no quizzes): names the difficulty filter', async () => {
      const c = await render(CATALOG.filter(([, , d]) => d !== 'advanced'));
      await chooseDifficulty(c, 'advanced');

      expect(renderedIds(c)).toEqual([]);
      expect(noResults(c)).toHaveLength(1);
      expect(noResults(c)[0].textContent!.trim()).toBe(
        'No quizzes match the selected difficulty.'
      );
      expect(announcement(c)).toBe('No quizzes match the selected difficulty.');
    });

    it('is purely visible text now (no role/aria-live of its own), and goes away when the results come back', async () => {
      const c = await render();
      await chooseDifficulty(c, 'beginner');
      await search(c, 'perf');
      const message = noResults(c)[0];
      expect([
        message.getAttribute('role'),
        message.getAttribute('aria-live')
      ]).toEqual([null, null]);

      await chooseDifficulty(c, 'all'); // "perf" now matches Performance Tuning
      expect(noResults(c)).toHaveLength(0);
      expect(renderedIds(c)).toEqual(['performance']);
      expect(announcement(c)).toBe('1 quiz found');
    });

    it('is not shown when there is simply nothing to filter yet (catalog empty)', async () => {
      const c = await render([]);
      expect(noResults(c)).toHaveLength(0);
    });
  });

  describe('announcing the result count', () => {
    it('is silent on a normal page load (default filter, no search)', async () => {
      const c = await render();
      expect(announcement(c)).toBeNull();
    });

    it('announces the count when the difficulty filter narrows the list', async () => {
      const c = await render();
      await chooseDifficulty(c, 'beginner');
      expect(announcement(c)).toBe('2 quizzes found');

      await chooseDifficulty(c, 'all');
      expect(announcement(c)).toBeNull();
    });

    it('still announces while searching, as before', async () => {
      const c = await render();
      await search(c, 'sig');
      expect(announcement(c)).toBe('1 quiz found');
    });

    /**
     * HISTORY, 2026-10-17: the previous hand-rolled span's own DOM-node
     * identity (destroyed/recreated vs. persistent) was tested directly
     * here, because that span lived in THIS component's own template and
     * an earlier confirmed defect involved exactly that (an `@if`-wrapped
     * span getting its first content inserted atomically). Angular CDK's
     * `LiveAnnouncer` makes that defect class structurally impossible:
     * its live element is a singleton appended directly to
     * `document.body` by the SERVICE itself, never part of ANY Angular
     * component's template — there is nothing for this component's own
     * change detection to destroy or recreate. That guarantee now comes
     * from the library, not from an assertion in this file.
     */
    it('preserves input focus while typing', async () => {
      const c = await render();
      const input = searchInput(c);
      input.focus();
      expect(document.activeElement).toBe(input);

      await search(c, 'sig');

      expect(document.activeElement).toBe(input);
    });

    it('announces exactly once for a single search, not once per unrelated change-detection pass', async () => {
      const c = await render();
      await search(c, 'sig');
      expect(announcement(c)).toBe('1 quiz found');
      const announceCallsAfterSearch =
        c.liveAnnouncer.announce.mock.calls.length;

      // Trigger a change-detection pass with nothing relevant different
      // (same search term, same results) — effect()s only re-run when a
      // TRACKED signal's value actually changes, so this must not add
      // another announce() call.
      c.fixture.detectChanges();

      expect(c.liveAnnouncer.announce.mock.calls.length).toBe(
        announceCallsAfterSearch
      );
      expect(announcement(c)).toBe('1 quiz found');
    });

    it('clearing via keyboard (select-all + delete) silences the announcement', async () => {
      const c = await render();
      await search(c, 'sig');
      expect(announcement(c)).toBe('1 quiz found');

      await search(c, '');
      expect(announcement(c)).toBeNull();
    });

    it('clearing via the clear button silences the announcement (a different entry point into the same handler)', async () => {
      const c = await render();
      await search(c, 'sig');
      expect(announcement(c)).toBe('1 quiz found');

      const clearBtn = el(c).querySelector(
        '.toolbar aqp-quiz-search .clear-btn'
      ) as HTMLButtonElement;
      expect(clearBtn).not.toBeNull();
      await press(c, clearBtn);
      expect(announcement(c)).toBeNull();
      expect(c.comp.searchTerm()).toBe('');
    });

    it('combines search AND difficulty filter correctly when results remain — uses the real combined count, not either filter alone', async () => {
      const c = await render();
      await chooseDifficulty(c, 'beginner');
      expect(announcement(c)).toBe('2 quizzes found'); // difficulty alone

      await search(c, 'comp');
      expect(announcement(c)).toBe('1 quiz found'); // narrowed further by search too
      expect(renderedIds(c)).toEqual(['components']);
    });

    it('re-announces the same text when the search term changes but the resulting count does not — intentional with LiveAnnouncer, unlike the old raw-span idempotent guard', async () => {
      const c = await render();
      await search(c, 'sig'); // matches exactly 'signals'
      expect(announcement(c)).toBe('1 quiz found');
      const callsAfterFirst = c.liveAnnouncer.announce.mock.calls.length;

      await search(c, 'signa'); // still matches exactly 'signals' — same count, same text
      expect(announcement(c)).toBe('1 quiz found');
      // `searchTerm` itself changed value, so the effect re-runs and calls
      // announce() again with the identical message — CDK's own
      // clear-then-set pattern is specifically designed to make even a
      // repeated, unchanged message reliably re-announced by ATs that
      // might not notice an unchanged live-region text node.
      expect(c.liveAnnouncer.announce.mock.calls.length).toBeGreaterThan(
        callsAfterFirst
      );
    });

    it('preserves input focus when selecting a difficulty too', async () => {
      const c = await render();
      selectHost(c).focus();
      await chooseDifficulty(c, 'beginner');
      // The native select keeps focus when its value changes — confirm the select (not some other
      // element) is still focused, i.e. the toolbar is not disrupted.
      expect(document.activeElement).toBe(selectHost(c));
    });

    /**
     * The gap found during final review, 2026-10-17: `restoreSortPreference()`
     * restores a saved search term from sessionStorage via `searchTerm.set()`
     * directly — bypassing `onSearchTermChange()` entirely. Without
     * `syncSearchAnnouncementEffect`, the announcement span would stay
     * empty even though the grid correctly shows the restored, filtered
     * results. NOT manually Narrator-retested — this only proves the
     * DOM ends up correct, per the component's own comment on that effect.
     */
    it('a search term restored from a previous session (not typed) still populates the announcement, via the sync effect', async () => {
      // render()'s own setup clears sessionStorage before creating the
      // component — seeding it has to happen AFTER that clear but
      // BEFORE ngOnInit reads it, so this builds the fixture directly
      // rather than through the shared helper.
      localStorage.clear();
      sessionStorage.clear();
      sessionStorage.setItem('quizSearchTerm', 'sig');

      const metadataApi: any = {
        load: jest.fn(() => of(CATALOG.map(([quizId]) => ({ quizId })))),
        difficultyByQuiz: signal(
          new Map<string, string | null>(CATALOG.map(([id, , d]) => [id, d]))
        ),
        milestoneByQuiz: signal(
          new Map<string, string>(CATALOG.map(([id, t]) => [id, t]))
        ),
        teaserByQuiz: signal(new Map<string, string>()),
        summaryByQuiz: signal(
          new Map<string, string>(CATALOG.map(([id]) => [id, `About ${id}.`]))
        ),
        imageByQuiz: signal(new Map<string, string>()),
        factsByQuiz: signal(new Map<string, readonly string[]>()),
        questionCountByQuiz: signal(
          new Map<string, number | null>(CATALOG.map(([id]) => [id, 5]))
        ),
        imageFor: () => '',
        factsFor: () => []
      };

      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideNoopAnimations(),
          {
            provide: QuizService,
            useValue: {
              setQuizId: jest.fn(),
              setQuizStatus: jest.fn(),
              setCompletedQuizId: jest.fn(),
              setCheckedShuffle: jest.fn(),
              returnQuizSelectionParams: () => ({
                startedQuizId: '',
                continueQuizId: '',
                quizCompleted: false
              }),
              quizCompleted: false
            }
          },
          {
            provide: AchievementService,
            useValue: {
              evaluate: jest.fn(() => []),
              summary: () => ({ earned: 0, total: 6 }),
              earnedIds: () => new Set()
            }
          },
          {
            provide: ProgressService,
            useValue: {
              getProgressSummary: jest.fn(() => ({})),
              getQuizProgress: jest.fn(() => [])
            }
          },
          {
            provide: BestScoreService,
            useValue: { getBestScores: () => ({}) }
          },
          {
            provide: LearningPathService,
            useValue: {
              recommend: jest.fn(() => ({
                recommendation: null,
                allComplete: false,
                totalCount: 0
              }))
            }
          },
          {
            provide: DifficultyRecommendationService,
            useValue: { recommend: jest.fn(() => null) }
          },
          {
            provide: SessionEngagementService,
            useValue: { engaged: () => false, markEngaged: jest.fn() }
          },
          { provide: TopicQuizMetadataService, useValue: metadataApi },
          {
            provide: InterviewWarmupCoordinatorService,
            useValue: { warmUp: jest.fn(() => of(undefined)) }
          },
          { provide: LiveAnnouncer, useValue: createLiveAnnouncerMock() }
        ]
      });

      const fixture = TestBed.createComponent(QuizSelectionComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const root = fixture.nativeElement as HTMLElement;
      const input = root.querySelector(
        '.toolbar aqp-quiz-search input'
      ) as HTMLInputElement;
      const liveAnnouncer = TestBed.inject(
        LiveAnnouncer
      ) as unknown as LiveAnnouncerMock;

      expect(input.value).toBe('sig');
      const last = liveAnnouncer._calls[liveAnnouncer._calls.length - 1];
      expect(last).toEqual({ type: 'announce', message: '1 quiz found' });
    });

    /**
     * Second half of the same gap: the catalog itself loads
     * asynchronously. A restored search term can be set before real
     * quiz data exists, so the announcement must catch up once the
     * catalog actually arrives — not stay stuck on whatever was true
     * (nothing) at restore time.
     */
    it('catches up once the catalog arrives asynchronously, for a search term already restored', async () => {
      sessionStorage.setItem('quizSearchTerm', 'sig');

      const metadataApi: any = {
        load: jest.fn(() => of(CATALOG.map(([quizId]) => ({ quizId })))),
        difficultyByQuiz: signal(new Map<string, string | null>()),
        milestoneByQuiz: signal(new Map<string, string>()),
        teaserByQuiz: signal(new Map<string, string>()),
        summaryByQuiz: signal(new Map<string, string>()),
        imageByQuiz: signal(new Map<string, string>()),
        factsByQuiz: signal(new Map<string, readonly string[]>()),
        questionCountByQuiz: signal(new Map<string, number | null>()),
        imageFor: () => '',
        factsFor: () => []
      };

      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideNoopAnimations(),
          {
            provide: QuizService,
            useValue: {
              setQuizId: jest.fn(),
              setQuizStatus: jest.fn(),
              setCompletedQuizId: jest.fn(),
              setCheckedShuffle: jest.fn(),
              returnQuizSelectionParams: () => ({
                startedQuizId: '',
                continueQuizId: '',
                quizCompleted: false
              }),
              quizCompleted: false
            }
          },
          {
            provide: AchievementService,
            useValue: {
              evaluate: jest.fn(() => []),
              summary: () => ({ earned: 0, total: 6 }),
              earnedIds: () => new Set()
            }
          },
          {
            provide: ProgressService,
            useValue: {
              getProgressSummary: jest.fn(() => ({})),
              getQuizProgress: jest.fn(() => [])
            }
          },
          {
            provide: BestScoreService,
            useValue: { getBestScores: () => ({}) }
          },
          {
            provide: LearningPathService,
            useValue: {
              recommend: jest.fn(() => ({
                recommendation: null,
                allComplete: false,
                totalCount: 0
              }))
            }
          },
          {
            provide: DifficultyRecommendationService,
            useValue: { recommend: jest.fn(() => null) }
          },
          {
            provide: SessionEngagementService,
            useValue: { engaged: () => false, markEngaged: jest.fn() }
          },
          { provide: TopicQuizMetadataService, useValue: metadataApi },
          {
            provide: InterviewWarmupCoordinatorService,
            useValue: { warmUp: jest.fn(() => of(undefined)) }
          },
          { provide: LiveAnnouncer, useValue: createLiveAnnouncerMock() }
        ]
      });

      const fixture = TestBed.createComponent(QuizSelectionComponent);
      fixture.detectChanges();
      const liveAnnouncer = TestBed.inject(
        LiveAnnouncer
      ) as unknown as LiveAnnouncerMock;

      // Catalog is still empty at this point — restored search term, but
      // no matching quizzes exist yet, so the announcement is correctly
      // silent (not a wrong non-zero count): the last call, if any, must
      // not be an `announce()` with real text.
      const lastBefore = liveAnnouncer._calls[liveAnnouncer._calls.length - 1];
      expect(lastBefore?.type).not.toBe('announce');

      // The catalog "arrives" now.
      metadataApi.difficultyByQuiz.set(
        new Map(CATALOG.map(([id, , d]) => [id, d]))
      );
      metadataApi.milestoneByQuiz.set(
        new Map(CATALOG.map(([id, t]) => [id, t]))
      );
      metadataApi.questionCountByQuiz.set(
        new Map(CATALOG.map(([id]) => [id, 5]))
      );
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const lastAfter = liveAnnouncer._calls[liveAnnouncer._calls.length - 1];
      expect(lastAfter).toEqual({ type: 'announce', message: '1 quiz found' });
    });

    it('navigate-away/back safety: destroying and recreating the component leaves a correct, working announcer (fresh state, no stale carryover)', async () => {
      const first = await render();
      await search(first, 'sig');
      expect(announcement(first)).toBe('1 quiz found');

      first.fixture.destroy();
      TestBed.resetTestingModule();

      const second = await render();
      expect(announcement(second)).toBeNull(); // fresh instance, fresh mock, fresh state

      await search(second, 'sig');
      expect(announcement(second)).toBe('1 quiz found');
    });
  });

  describe('persistence', () => {
    it('is NOT persisted: nothing about the filter reaches storage, and every visit starts on "All Difficulties"', async () => {
      const c = await render();
      await chooseDifficulty(c, 'advanced');

      const keys = [
        ...Object.keys(localStorage),
        ...Object.keys(sessionStorage)
      ];
      expect(keys.filter((k) => /filter/i.test(k))).toEqual([]);
      expect(
        Object.values({ ...localStorage, ...sessionStorage })
      ).not.toContain('advanced');

      TestBed.resetTestingModule(); // a fresh visit
      const fresh = await render();
      expect(fresh.comp.difficultyFilter()).toBe('all');
      expect(selectShows(fresh)).toBe('All Difficulties');
      expect(renderedIds(fresh)).toEqual(ASC_AZ);
    });
  });

  describe('keyboard and accessibility', () => {
    it('is a native select named "Filter quizzes by difficulty" that exposes the selected value', async () => {
      const c = await render();

      expect(selectHost(c).tagName).toBe('SELECT');
      expect(selectHost(c).hasAttribute('role')).toBe(false);
      expect(selectHost(c).getAttribute('aria-label')).toBe(
        'Filter quizzes by difficulty'
      );
      expect(selectShows(c)).toBe('All Difficulties');

      await chooseDifficulty(c, 'advanced');
      expect(selectShows(c)).toBe('Advanced'); // the state is text, not just colour
    });

    it('can be operated from the keyboard: the browser changes the native select value and the list follows', async () => {
      const c = await render();
      selectHost(c).focus();
      expect(document.activeElement).toBe(selectHost(c));

      // The browser reports a keyboard choice (arrow keys, type-ahead) as a change of the native select.
      await chooseDifficulty(c, 'beginner');

      expect(c.comp.difficultyFilter()).toBe('beginner');
      expect(renderedIds(c)).toEqual(ONLY.beginner.az);
      expect(document.activeElement).toBe(selectHost(c)); // focus is kept
    });

    it('sits in the normal tab order alongside the search box and the two sort buttons', async () => {
      const c = await render();
      const focusable = [
        searchInput(c),
        selectHost(c),
        difficultyBtn(c),
        alphaBtn(c)
      ];

      expect(focusable.every((e) => e.tabIndex >= 0)).toBe(true);
      const order = Array.from(
        el(c).querySelectorAll(
          '.toolbar input, .toolbar select, .toolbar .sort-btn'
        )
      );
      expect(order.slice(0, 4)).toEqual(focusable);
    });
  });
});

/**
 * Catalog stats accessible phrase. Each statistic is its own group: the visible number and label are hidden from AT
 * and the group exposes ONE text item (IntroExposedTextDirective) holding the final, localized phrase. This replaced
 * the earlier off-screen `.visually-hidden` copy, so there is no second accessible copy. Narrator behaviour is
 * verified by hand, not here; these tests pin the structure and the text.
 */
describe('QuizSelectionComponent — catalog stats accessible phrase (grouped candidate)', () => {
  const difficultyMap = new Map<string, string | null>([
    ['create-first-app', 'beginner'],
    ['dependency-injection', 'intermediate'],
    ['performance', 'advanced']
  ]);
  const milestoneMap = new Map<string, string>([
    ['create-first-app', 'Create Your First App'],
    ['dependency-injection', 'Dependency Injection'],
    ['performance', 'Performance']
  ]);
  const summaryMap = new Map<string, string>([
    ['create-first-app', 'Get started with Angular.'],
    ['dependency-injection', 'Learn DI.'],
    ['performance', 'Optimize your app.']
  ]);
  const questionCountMap = new Map<string, number | null>([
    ['create-first-app', 5],
    ['dependency-injection', 7],
    ['performance', 9]
  ]);
  const imageMap = new Map<string, string>();
  const factsMap = new Map<string, readonly string[]>();

  function render(): {
    fixture: ComponentFixture<QuizSelectionComponent>;
    comp: QuizSelectionComponent;
    metadataApi: any;
  } {
    sessionStorage.clear();
    localStorage.clear();

    const metadataApi: any = {
      load: jest.fn(() =>
        of([
          { quizId: 'create-first-app' },
          { quizId: 'dependency-injection' },
          { quizId: 'performance' }
        ])
      ),
      difficultyByQuiz: signal(difficultyMap),
      milestoneByQuiz: signal(milestoneMap),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(summaryMap),
      imageByQuiz: signal(imageMap),
      factsByQuiz: signal(factsMap),
      questionCountByQuiz: signal(questionCountMap),
      imageFor: (id: string) => imageMap.get(id) ?? '',
      factsFor: (id: string) => factsMap.get(id) ?? []
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadataApi },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        }
      ]
    });

    const fixture = TestBed.createComponent(QuizSelectionComponent);
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, metadataApi };
  }

  function statEl(
    fixture: ComponentFixture<QuizSelectionComponent>,
    labelText: string
  ): HTMLElement {
    const stats = Array.from(
      fixture.nativeElement.querySelectorAll('.quiz-stats .stat')
    ) as HTMLElement[];
    const match = stats.find(
      (s) => s.querySelector('.stat-label')?.textContent?.trim() === labelText
    );
    if (!match) throw new Error(`No .stat found with label "${labelText}"`);
    return match;
  }

  /** The one exposed text item of a stat group (the IntroExposedTextDirective host). */
  function exposedText(stat: HTMLElement): HTMLElement {
    const hosts = stat.querySelectorAll(':scope > .intro-exposed-text');
    expect(hosts).toHaveLength(1);
    return hosts[0] as HTMLElement;
  }

  it('exposes each number+label as ONE exposed text item of its own group, with the final count', () => {
    const { fixture } = render();

    const quizzesStat = statEl(fixture, 'Topics');
    expect(quizzesStat.getAttribute('role')).toBe('group');
    expect(exposedText(quizzesStat).textContent).toBe('3 Topics');

    const questionsStat = statEl(fixture, 'Questions');
    expect(questionsStat.getAttribute('role')).toBe('group');
    expect(exposedText(questionsStat).textContent).toBe('21 Questions');

    const beginnerStat = statEl(fixture, 'Beginner');
    expect(beginnerStat.getAttribute('role')).toBe('group');
    expect(exposedText(beginnerStat).textContent).toBe('1 Beginner');
  });

  it('does not keep a second, off-screen accessible copy of any statistic', () => {
    const { fixture } = render();
    const strip = fixture.nativeElement.querySelector(
      '.quiz-stats'
    ) as HTMLElement;
    expect(strip.querySelectorAll('.visually-hidden')).toHaveLength(0);
    // one exposed item per statistic (quizzes, questions, three difficulty levels), no more
    expect(strip.querySelectorAll('.intro-exposed-text')).toHaveLength(5);
  });

  it('hides the visible number and label as one unit from the accessibility tree, without hiding them visually', () => {
    const { fixture } = render();
    const quizzesStat = statEl(fixture, 'Topics');

    const visible = quizzesStat.querySelector(
      ':scope > [data-intro-visible]'
    ) as HTMLElement;
    expect(visible).not.toBeNull();
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    const num = visible.querySelector('.stat-num') as HTMLElement;
    const label = visible.querySelector('.stat-label') as HTMLElement;
    expect(num).not.toBeNull();
    expect(label).not.toBeNull();
    // The font reference the exposed text is fitted to.
    expect(label.hasAttribute('data-intro-font-ref')).toBe(true);
    // Visually present: nothing is display:none / hidden, only excluded from the accessibility tree.
    for (const el of [visible, num, label]) {
      expect(el.style.display).not.toBe('none');
      expect(el.hasAttribute('hidden')).toBe(false);
    }
  });

  it('keeps the dividers decorative and does not combine the strip into one group', () => {
    const { fixture } = render();
    const strip = fixture.nativeElement.querySelector(
      '.quiz-stats'
    ) as HTMLElement;
    const dividers = Array.from(
      strip.querySelectorAll('.stat-divider')
    ) as HTMLElement[];
    expect(dividers.length).toBeGreaterThan(0);
    expect(
      dividers.every((d) => d.getAttribute('aria-hidden') === 'true')
    ).toBe(true);
    // Every statistic is its own group; the strip itself is not one.
    const stats = Array.from(strip.querySelectorAll('.stat')) as HTMLElement[];
    expect(stats).toHaveLength(5);
    expect(stats.every((s) => s.getAttribute('role') === 'group')).toBe(true);
    expect(strip.getAttribute('role')).not.toBe('group');
    // Not a live region: the exposed text is refitted as the page settles, which a live region would announce.
    expect([
      strip.getAttribute('role'),
      strip.getAttribute('aria-live')
    ]).toEqual([null, null]);
    // No stat group is nested in another.
    expect(strip.querySelectorAll('.stat .stat')).toHaveLength(0);
  });

  it('adds no new Tab stop anywhere in the stats row', () => {
    const { fixture } = render();
    const focusable = fixture.nativeElement.querySelectorAll(
      '.quiz-stats [tabindex]'
    );
    expect(focusable.length).toBe(0);
    const groupRoles = Array.from(
      fixture.nativeElement.querySelectorAll('.quiz-stats [role="group"]')
    ) as HTMLElement[];
    // role="group" exists (on each .stat) but none of them carry a tabindex — a role alone never adds focusability.
    expect(groupRoles.length).toBeGreaterThan(0);
    expect(groupRoles.every((el) => !el.hasAttribute('tabindex'))).toBe(true);
  });

  it('stays synchronized when the underlying catalog changes after first render', () => {
    const { fixture, metadataApi } = render();
    expect(exposedText(statEl(fixture, 'Topics')).textContent).toBe('3 Topics');

    // Simulate a catalog update: a NEW quiz lands in the metadata signals.
    const newDifficulty = new Map(difficultyMap);
    newDifficulty.set('rxjs', 'advanced');
    const newQuestionCount = new Map(questionCountMap);
    newQuestionCount.set('rxjs', 12);
    const newMilestone = new Map(milestoneMap);
    newMilestone.set('rxjs', 'RxJS');
    metadataApi.difficultyByQuiz.set(newDifficulty);
    metadataApi.questionCountByQuiz.set(newQuestionCount);
    metadataApi.milestoneByQuiz.set(newMilestone);
    fixture.detectChanges();

    expect(exposedText(statEl(fixture, 'Topics')).textContent).toBe('4 Topics');
    expect(exposedText(statEl(fixture, 'Questions')).textContent).toBe(
      '33 Questions'
    );
    const advancedStats = Array.from(
      fixture.nativeElement.querySelectorAll('.quiz-stats .stat.level-advanced')
    ) as HTMLElement[];
    expect(advancedStats).toHaveLength(1);
    expect(exposedText(advancedStats[0]).textContent).toBe('2 Advanced');
  });

  it('preserves aqpCountUp ownership of the visible .stat-num text', () => {
    const { fixture } = render();
    const quizzesStat = statEl(fixture, 'Topics');
    const num = quizzesStat.querySelector('.stat-num');
    expect(num?.getAttribute('aqpCountUp')).toBeNull(); // Angular input, not a static attr
    // aqpCountUp is still bound on the same element; the figure (icon + number) and the label keep their order, inside the hidden
    // visible wrapper, followed by the one exposed text item.
    const childFirstClass = Array.from(quizzesStat.children).map(
      (c) => c.className.split(' ')[0]
    );
    expect(childFirstClass).toEqual(['stat-visible', 'intro-exposed-text']);
    const visibleChildren = Array.from(
      quizzesStat.querySelector('.stat-visible')!.children
    ).map((c) => c.className.split(' ')[0]);
    expect(visibleChildren).toEqual(['stat-figure', 'stat-label']); // Option B: the figure (icon + number) above the centred label
  });

  it('Advanced counts up like the other statistics (TODO #10), in the same number element, and its exposed phrase carries the final count', () => {
    const { fixture } = render();
    const advanced = fixture.nativeElement.querySelector(
      '.quiz-stats .stat.level-advanced'
    ) as HTMLElement;
    const visibleChildren = Array.from(
      advanced.querySelector('.stat-visible')!.children
    ).map((c) => c.className.split(' ')[0]);
    expect(visibleChildren).toEqual(['stat-figure', 'stat-label']); // Option B: the figure (icon + number) above the centred label // same element, class and order as the others
    const num = advanced.querySelector('.stat-num') as HTMLElement;
    // driven by the counter like every other statistic ...
    const directive = fixture.debugElement
      .queryAll(By.directive(CountUpDirective))
      .find((d) => d.nativeElement === num)
      ?.injector.get(CountUpDirective);
    expect(directive).toBeDefined();
    expect(directive!.countUpFollows()).toBe('.stat');
    // ... while the exposed phrase already carries the settled value, whatever the counter currently shows
    expect(exposedText(advanced).textContent).toBe(
      `${directive!.aqpCountUp()} Advanced`
    );
    // every statistic's number element is the animated node
    for (const label of ['Topics', 'Questions', 'Beginner', 'Intermediate']) {
      expect(statEl(fixture, label).querySelector('.stat-num')).not.toBeNull();
    }
  });

  it('exposes the final count from the data, not the counter animation tick (the visible number is the only animated node)', () => {
    const { fixture } = render();
    const quizzesStat = statEl(fixture, 'Topics');
    const num = quizzesStat.querySelector('.stat-num') as HTMLElement;
    // whatever the counter currently shows, the exposed phrase already carries the settled value
    num.textContent = '0';
    fixture.detectChanges();
    expect(exposedText(quizzesStat).textContent).toBe('3 Topics');
    // the animated node is inside the hidden wrapper; the exposed node is outside it
    expect(
      quizzesStat.querySelector('[data-intro-visible]')!.contains(num)
    ).toBe(true);
    expect(
      quizzesStat
        .querySelector('[data-intro-visible]')!
        .contains(exposedText(quizzesStat))
    ).toBe(false);
  });

  it('reads the hero subtitle and the version note together as ONE passage', () => {
    const { fixture } = render();
    const group = fixture.nativeElement.querySelector(
      '.qd-hero__intro'
    ) as HTMLElement;
    expect(group).not.toBeNull();
    expect(group.getAttribute('role')).toBe('group');
    expect(group.hasAttribute('tabindex')).toBe(false);

    const visible = group.querySelector(
      ':scope > [data-intro-visible]'
    ) as HTMLElement;
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    // both visible paragraphs live inside the hidden wrapper, unchanged
    expect(visible.querySelector('p.qd-hero__sub')).not.toBeNull();
    expect(visible.querySelector('p.version-note')!.textContent!.trim()).toBe(
      'Questions updated for Angular 22'
    );
    expect(
      visible
        .querySelector('p.qd-hero__sub')!
        .hasAttribute('data-intro-width-ref')
    ).toBe(true);

    const exposed = group.querySelectorAll(':scope > .intro-exposed-text');
    expect(exposed).toHaveLength(1);
    expect(exposed[0].textContent).toBe(
      'Topic quizzes, interview practice, and focused review to build your Angular skills. Questions updated for Angular 22.'
    );
  });
});

/**
 * Search: token matching (any order, non-consecutive, distinct title words).
 *
 * Every search word must be the START of its own title word; order and adjacency no longer matter
 * ("angular f" and "forms angular" both find "Angular Forms"; "forms" does not match inside "Platforms").
 * Driven through the component's own `searchTerm` / `difficultyFilter` signals and read back from `displayedQuizzes()`.
 */
describe('QuizSelectionComponent — search (token matching)', () => {
  const catalog: Array<[id: string, title: string, difficulty: string]> = [
    ['forms', 'Angular Forms', 'intermediate'],
    ['change-detection', 'Change Detection', 'advanced'],
    ['create-first-app', 'Create Your First App', 'beginner'],
    [
      'dependency-injection-advanced',
      'Dependency Injection Advanced',
      'advanced'
    ],
    ['getting-started', 'Getting Started with Angular Forms', 'beginner'],
    ['platforms', 'Cross Platforms Guide', 'beginner']
  ];
  const ALL = catalog.map(([id]) => id).sort();

  function setup(): QuizSelectionComponent {
    sessionStorage.clear();
    localStorage.clear();
    const metadata: any = {
      load: jest.fn(() => of(catalog.map(([quizId]) => ({ quizId })))),
      difficultyByQuiz: signal(new Map(catalog.map(([id, , d]) => [id, d]))),
      milestoneByQuiz: signal(new Map(catalog.map(([id, t]) => [id, t]))),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(
        new Map(catalog.map(([id]) => [id, `About ${id}.`]))
      ),
      imageByQuiz: signal(new Map<string, string>()),
      factsByQuiz: signal(new Map<string, readonly string[]>()),
      questionCountByQuiz: signal(new Map(catalog.map(([id]) => [id, 5]))),
      imageFor: () => '',
      factsFor: () => []
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        QuizSelectionComponent,
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadata },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        },
        {
          provide: Router,
          useValue: { navigate: jest.fn().mockResolvedValue(true) }
        }
      ]
    });
    const comp = TestBed.inject(QuizSelectionComponent);
    comp.ngOnInit();
    return comp;
  }

  const found = (comp: QuizSelectionComponent, term: string): string[] => {
    comp.searchTerm.set(term);
    return comp
      .displayedQuizzes()
      .map((q) => q.quizId)
      .sort();
  };
  const ANGULAR_FORMS = ['forms', 'getting-started'];

  it('an empty search shows every quiz', () => {
    const comp = setup();
    expect(found(comp, '')).toEqual(ALL);
  });

  it.each([
    ['ang', ANGULAR_FORMS],
    ['angular', ANGULAR_FORMS],
    ['forms', ANGULAR_FORMS],
    ['dep', ['dependency-injection-advanced']],
    ['inj', ['dependency-injection-advanced']],
    ['adv', ['dependency-injection-advanced']],
    ['change', ['change-detection']]
  ])(
    'single-word prefix "%s" still matches the start of ANY title word',
    (term, expected) => {
      expect(found(setup(), term)).toEqual(expected);
    }
  );

  it.each([
    ['angular f', ANGULAR_FORMS],
    ['angular for', ANGULAR_FORMS],
    ['angular forms', ANGULAR_FORMS],
    ['ang for', ANGULAR_FORMS],
    ['dependency inj', ['dependency-injection-advanced']],
    ['injection adv', ['dependency-injection-advanced']],
    ['change det', ['change-detection']]
  ])('multi-word "%s" matches word prefixes', (term, expected) => {
    expect(found(setup(), term)).toEqual(expected);
  });

  it('a multi-word search can match words that start LATER in a longer title', () => {
    const comp = setup();
    expect(found(comp, 'with angular f')).toEqual(['getting-started']);
    expect(found(comp, 'started with angular')).toEqual(['getting-started']);
    expect(found(comp, 'with ang')).toEqual(['getting-started']);
  });

  it('is case-insensitive', () => {
    const comp = setup();
    expect(found(comp, 'ANGULAR F')).toEqual(ANGULAR_FORMS);
    expect(found(comp, 'Angular Forms')).toEqual(ANGULAR_FORMS);
    expect(found(comp, 'DEPENDENCY inj')).toEqual([
      'dependency-injection-advanced'
    ]);
  });

  it('ignores leading, trailing and repeated whitespace', () => {
    const comp = setup();
    expect(found(comp, ' angular f ')).toEqual(ANGULAR_FORMS);
    expect(found(comp, '   angular    f   ')).toEqual(ANGULAR_FORMS);
    expect(found(comp, '\tangular\tf\n')).toEqual(ANGULAR_FORMS);
  });

  it('keeps word boundaries: a search word must START a title word', () => {
    const comp = setup();
    expect(found(comp, 'ange')).toEqual([]); // inside "cHANGE Detection"
    expect(found(comp, 'orms')).toEqual([]); // inside "Angular fORMS"
    expect(found(comp, 'forms')).not.toContain('platforms'); // "Platforms" contains "forms" but does not start with it
    // "angularf" is "Angular" + the start of "Forms": an EXACT joined match.
    expect(found(comp, 'angularf')).toEqual(ANGULAR_FORMS);
    expect(comp.searchMatchMode()).toBe('exact');
  });

  it('INTENTIONAL CHANGE: word order and adjacency no longer matter', () => {
    const comp = setup();
    expect(found(comp, 'forms angular')).toEqual(ANGULAR_FORMS);
    expect(found(comp, 'started angular')).toEqual(['getting-started']);
    expect(found(comp, 'detection change')).toEqual(['change-detection']);
    expect(found(comp, 'getting forms')).toEqual(['getting-started']);
  });

  it('each search word needs its OWN title word', () => {
    const comp = setup();
    expect(found(comp, 'angular angular')).toEqual([]);
    expect(found(comp, 'forms forms')).toEqual([]);
  });

  it('empty, whitespace-only and punctuation-only searches match all', () => {
    const comp = setup();
    expect(found(comp, '   ')).toEqual(ALL);
    expect(found(comp, '!!!')).toEqual(ALL);
    expect(found(comp, ' - . , ')).toEqual(ALL);
  });

  it('a punctuation-only search is inactive: no result announcement', () => {
    const comp = setup();
    comp.searchTerm.set('!!!');
    expect(comp.searchResultAnnouncementSig()).toBe('');
    comp.searchTerm.set('   ');
    expect(comp.searchResultAnnouncementSig()).toBe('');
    comp.searchTerm.set('angular');
    expect(comp.searchResultAnnouncementSig()).toBe('2 quizzes found');
    // With only the difficulty filter narrowing, punctuation adds nothing.
    comp.difficultyFilter.set('advanced');
    comp.searchTerm.set('!!!');
    expect(comp.searchResultAnnouncementSig()).toBe('2 quizzes found');
    expect(comp.noResultsMessage()).toBe(
      'No quizzes match the selected difficulty.'
    );
  });

  it('a non-matching term shows nothing', () => {
    const comp = setup();
    expect(found(comp, 'nonexistent-topic')).toEqual([]);
    expect(found(comp, 'zzz')).toEqual([]);
    expect(found(comp, 'angular zzz')).toEqual([]);
  });

  it('searches the title only: not the teaser, the summary or the difficulty', () => {
    const comp = setup();
    // every summary starts "About ...": summaries are NOT searched, so nothing matches
    expect(found(comp, 'about')).toEqual([]);
    // the difficulty is still not searchable text
    expect(found(comp, 'intermediate')).toEqual([]);
    expect(found(comp, 'beginner')).toEqual([]);
  });

  it('combines with the difficulty filter (a quiz must satisfy both)', () => {
    const comp = setup();
    comp.searchTerm.set('angular');
    comp.difficultyFilter.set('intermediate');
    expect(comp.displayedQuizzes().map((q) => q.quizId)).toEqual(['forms']);
    comp.difficultyFilter.set('beginner');
    expect(comp.displayedQuizzes().map((q) => q.quizId)).toEqual([
      'getting-started'
    ]);
    comp.difficultyFilter.set('advanced');
    expect(comp.displayedQuizzes()).toEqual([]);

    comp.searchTerm.set('angular f');
    comp.difficultyFilter.set('all');
    expect(
      comp
        .displayedQuizzes()
        .map((q) => q.quizId)
        .sort()
    ).toEqual(ANGULAR_FORMS);

    comp.searchTerm.set('');
    comp.difficultyFilter.set('advanced');
    expect(
      comp
        .displayedQuizzes()
        .map((q) => q.quizId)
        .sort()
    ).toEqual(['change-detection', 'dependency-injection-advanced']);
  });

  describe('typo fallback (close matches)', () => {
    it('shows close matches only when nothing matches exactly', () => {
      const comp = setup();
      comp.searchTerm.set('dependancy');
      expect(comp.searchMatchMode()).toBe('close');
      expect(comp.showingCloseMatches()).toBe(true);
      expect(comp.displayedQuizzes().map((q) => q.quizId)).toEqual([
        'dependency-injection-advanced'
      ]);
    });

    it('never mixes: an exact hit anywhere suppresses fuzzy results', () => {
      const comp = setup();
      comp.searchTerm.set('angular');
      expect(comp.searchMatchMode()).toBe('exact');
      expect(comp.showingCloseMatches()).toBe(false);
      expect(found(comp, 'angular').sort()).toEqual(ANGULAR_FORMS);
    });

    it('a difficulty filter hiding the exact hit does not trigger fuzzy', () => {
      const comp = setup();
      comp.searchTerm.set('angular');
      comp.difficultyFilter.set('advanced');
      expect(comp.searchMatchMode()).toBe('exact');
      expect(comp.displayedQuizzes()).toEqual([]);
      expect(comp.showingCloseMatches()).toBe(false);
    });

    it('applies the difficulty filter to close matches', () => {
      const comp = setup();
      comp.searchTerm.set('detecton');
      expect(comp.displayedQuizzes().map((q) => q.quizId)).toEqual([
        'change-detection'
      ]);
      comp.difficultyFilter.set('beginner');
      expect(comp.displayedQuizzes()).toEqual([]);
      expect(comp.showingCloseMatches()).toBe(false);
    });

    it('does not fuzzy-match short words or unrelated words', () => {
      const comp = setup();
      expect(found(comp, 'chnage')).toEqual(['change-detection']); // swap, 6
      expect(found(comp, 'fors')).toEqual([]); // 4 letters: swaps only
      expect(found(comp, 'fmo')).toEqual([]); // 3 letters: exact only
      expect(found(comp, 'react')).toEqual([]);
      expect(comp.searchMatchMode()).toBe('exact');
    });

    it('four-letter swaps are close matches (fomr, tmep, cahn)', () => {
      const comp = setup();
      expect(found(comp, 'fomr')).toEqual(ANGULAR_FORMS);
      expect(comp.searchMatchMode()).toBe('close');
      expect(found(comp, 'cahn')).toEqual(['change-detection']);
      expect(comp.searchMatchMode()).toBe('close');
      expect(comp.searchResultAnnouncementSig()).toBe(
        'No exact matches. 1 close match shown'
      );
    });

    it('joined words are exact matches and suppress fuzzy catalog-wide', () => {
      const comp = setup();
      expect(found(comp, 'angularf')).toEqual(ANGULAR_FORMS);
      expect(comp.searchMatchMode()).toBe('exact');
      expect(comp.showingCloseMatches()).toBe(false);
      expect(comp.searchResultAnnouncementSig()).toBe('2 quizzes found');
      expect(found(comp, 'angularfo')).toEqual(ANGULAR_FORMS);
      expect(found(comp, 'changede')).toEqual(['change-detection']);
      expect(comp.searchMatchMode()).toBe('exact');
      // A joined word uses up the words it spans.
      expect(found(comp, 'angularf forms')).toEqual([]);
    });

    it('announces close matches distinctly and exactly once per state', () => {
      const comp = setup();
      comp.searchTerm.set('dependancy');
      expect(comp.searchResultAnnouncementSig()).toBe(
        'No exact matches. 1 close match shown'
      );
      comp.searchTerm.set('angualr');
      expect(comp.searchResultAnnouncementSig()).toBe(
        'No exact matches. 2 close matches shown'
      );
      comp.searchTerm.set('angular');
      expect(comp.searchResultAnnouncementSig()).toBe('2 quizzes found');
      comp.searchTerm.set('');
      expect(comp.searchResultAnnouncementSig()).toBe('');
    });

    it('keeps the empty-state message when even fuzzy finds nothing', () => {
      const comp = setup();
      comp.searchTerm.set('zzzzzz');
      expect(comp.displayedQuizzes()).toEqual([]);
      expect(comp.noResultsMessage()).toBe('No quizzes match your search.');
    });

    it('inactive searches never enter close mode', () => {
      const comp = setup();
      for (const term of ['', '   ', '!!!']) {
        comp.searchTerm.set(term);
        expect(comp.searchMatchMode()).toBe('exact');
        expect(comp.showingCloseMatches()).toBe(false);
      }
    });
  });

  it('the no-results message still names the search when nothing matches', () => {
    const comp = setup();
    comp.searchTerm.set('zzz angular');
    expect(comp.displayedQuizzes()).toEqual([]);
    expect(comp.noResultsMessage()).toBe('No quizzes match your search.');
    comp.difficultyFilter.set('advanced');
    expect(comp.noResultsMessage()).toBe(
      'No quizzes match your search and difficulty filter.'
    );
  });
});

/**
 * Recommendation and tile state never promise a resume. Opening a quiz (tile
 * click / Introduction) is ACCESS tracking only; Topic Quizzes cannot resume,
 * so nothing may say "Continue" or "In Progress" for an unfinished quiz.
 * Question 1 navigation from the Introduction is covered by
 * introduction.component.spec.ts (resetUIAndNavigate(0)).
 */
describe('QuizSelectionComponent — no resume promise (recommendation + tile state)', () => {
  const catalog: Array<[id: string, title: string, difficulty: string]> = [
    ['create-first-app', 'Create Your First App', 'beginner'],
    ['templates', 'Templates', 'beginner'],
    ['directives', 'Directives', 'beginner']
  ];
  let router: { navigate: jest.Mock };

  function setup(): QuizSelectionComponent {
    sessionStorage.clear();
    localStorage.clear();
    router = { navigate: jest.fn().mockResolvedValue(true) };
    const metadata: any = {
      load: jest.fn(() => of(catalog.map(([quizId]) => ({ quizId })))),
      difficultyByQuiz: signal(new Map(catalog.map(([id, , d]) => [id, d]))),
      milestoneByQuiz: signal(new Map(catalog.map(([id, t]) => [id, t]))),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(
        new Map(catalog.map(([id]) => [id, 'About ' + id]))
      ),
      imageByQuiz: signal(new Map<string, string>()),
      factsByQuiz: signal(new Map<string, readonly string[]>()),
      questionCountByQuiz: signal(new Map(catalog.map(([id]) => [id, 5]))),
      imageFor: () => '',
      factsFor: () => []
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        QuizSelectionComponent,
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => true, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadata },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        },
        { provide: Router, useValue: router }
        // LearningPathService is deliberately REAL: it is the unit under test.
      ]
    });
    const comp = TestBed.inject(QuizSelectionComponent);
    comp.ngOnInit();
    return comp;
  }

  const rec = (comp: QuizSelectionComponent) =>
    comp.learningPath().recommendation;
  const stateOf = (comp: QuizSelectionComponent, id: string) =>
    comp.quizCardProgress().get(id)?.state;
  const noResumeWording = (comp: QuizSelectionComponent): void => {
    const r = rec(comp);
    expect(r?.actionLabel).toBe('Start Quiz');
    expect(r?.reason ?? '').not.toMatch(/left off|continue/i);
  };

  it('never-opened quiz: not started, recommends the intro quiz with "Start Quiz"', () => {
    const comp = setup();
    expect(stateOf(comp, 'directives')).toBe('not-started');
    expect(rec(comp)?.quizId).toBe('create-first-app');
    noResumeWording(comp);
    expect(comp.accessedCount()).toBe(0);
  });

  it('Introduction-only visit: still "Start Quiz"; access is tracked separately', async () => {
    const comp = setup();
    await comp.onSelect('directives', 0);

    // Navigates to the Introduction of that quiz (Start there begins at Q1).
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['intro/', 'directives']);

    // Access tracking is intact: counter + sessionStorage keep the quiz id.
    expect(comp.accessedCount()).toBe(1);
    expect(
      JSON.parse(sessionStorage.getItem('startedQuizIds') ?? '[]')
    ).toEqual(['directives']);

    // ...but it is NOT presented as a resumable attempt.
    expect(stateOf(comp, 'directives')).toBe('not-started');
    expect(comp.quizCardProgress().get('directives')?.state).not.toBe(
      'in-progress'
    );
    noResumeWording(comp);
    for (const [, entry] of comp.quizCardProgress()) {
      expect(entry.state).not.toBe('in-progress');
    }
  });

  it('partially answered quiz: leftover answer data does not create "Continue"', async () => {
    const comp = setup();
    await comp.onSelect('directives', 0);
    // What an abandoned, half-answered run leaves behind.
    localStorage.setItem('savedQuestionIndex', '3');
    localStorage.setItem(
      'selectedOptionsMap',
      JSON.stringify({ 0: [1], 1: [2] })
    );
    sessionStorage.setItem('userAnswers', JSON.stringify([1, 2]));

    expect(stateOf(comp, 'directives')).toBe('not-started');
    noResumeWording(comp);
    // Opening it again still goes to the Introduction, not a question.
    await comp.onSelect('directives', 0);
    expect(router.navigate).toHaveBeenLastCalledWith(['intro/', 'directives']);
  });

  it('completed quiz: unchanged — completed state, follow-up recommendation, Results', async () => {
    const comp = setup();
    sessionStorage.setItem(
      'completedQuizIds',
      JSON.stringify(['create-first-app'])
    );
    comp.ngOnInit(); // re-read sessionStorage

    expect(stateOf(comp, 'create-first-app')).toBe('completed');
    expect(rec(comp)?.quizId).toBe('templates'); // follow-up of the completed quiz
    noResumeWording(comp);

    await comp.onSelect('create-first-app', 0);
    expect(router.navigate).toHaveBeenLastCalledWith([
      'results/',
      'create-first-app'
    ]);
  });

  it('accessed-quizzes counter still counts every opened quiz (and completed ones)', async () => {
    const comp = setup();
    await comp.onSelect('directives', 0);
    await comp.onSelect('templates', 1);
    await comp.onSelect('directives', 0); // same quiz again: no double count
    expect(comp.accessedCount()).toBe(2);
    expect(
      JSON.parse(sessionStorage.getItem('startedQuizIds') ?? '[]').sort()
    ).toEqual(['directives', 'templates']);
    // Nothing is promoted to a resumable state.
    for (const [, entry] of comp.quizCardProgress()) {
      expect(entry.state).toBe('not-started');
    }
  });

  it('the opened quiz is still recommended only on its merits, never as "Continue"', async () => {
    const comp = setup();
    sessionStorage.setItem(
      'completedQuizIds',
      JSON.stringify(['create-first-app', 'templates'])
    );
    comp.ngOnInit();
    await comp.onSelect('directives', 0); // opened, not completed
    expect(rec(comp)?.quizId).toBe('directives'); // next in the topic order
    noResumeWording(comp);
  });
});

/**
 * "Recommended for Review": once every quiz is complete, the completed quiz
 * whose LATEST valid topic-quiz attempt scored lowest. History only; never a
 * best-score fallback. Pure rules are covered in review-candidate.spec.ts.
 */
describe('QuizSelectionComponent — Recommended for Review', () => {
  const catalog: Array<[id: string, title: string, difficulty: string]> = [
    ['forms', 'Forms', 'intermediate'],
    ['pipes', 'Pipes', 'beginner'],
    ['http', 'HTTP', 'advanced']
  ];
  const IDS = catalog.map(([id]) => id);
  let router: { navigate: jest.Mock };

  const rec = (
    topicId: string,
    correct: number,
    total: number,
    completedAt: string,
    source = 'topic-quiz'
  ) => ({
    attemptId: source + ':' + topicId + ':' + completedAt,
    source,
    completedAt,
    topicId,
    topicName: topicId,
    correct,
    total
  });

  function setup(opts: { completed?: string[]; records?: unknown[] } = {}) {
    sessionStorage.clear();
    localStorage.clear();
    sessionStorage.setItem(
      'completedQuizIds',
      JSON.stringify(opts.completed ?? IDS)
    );
    if (opts.records) {
      localStorage.setItem(
        'topicPerformanceHistory:v1',
        JSON.stringify({ version: 1, records: opts.records })
      );
    }
    router = { navigate: jest.fn().mockResolvedValue(true) };
    const metadata: any = {
      load: jest.fn(() => of(catalog.map(([quizId]) => ({ quizId })))),
      difficultyByQuiz: signal(new Map(catalog.map(([id, , d]) => [id, d]))),
      milestoneByQuiz: signal(new Map(catalog.map(([id, tt]) => [id, tt]))),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(
        new Map(catalog.map(([id]) => [id, 'About ' + id]))
      ),
      imageByQuiz: signal(new Map<string, string>()),
      factsByQuiz: signal(new Map<string, readonly string[]>()),
      questionCountByQuiz: signal(new Map(catalog.map(([id]) => [id, 5]))),
      imageFor: () => '',
      factsFor: () => []
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        QuizSelectionComponent,
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => true, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadata },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        },
        { provide: Router, useValue: router }
        // LearningPathService and TopicPerformanceHistoryService are REAL.
      ]
    });
    const comp = TestBed.inject(QuizSelectionComponent);
    comp.ngOnInit();
    return comp;
  }

  const D1 = '2026-10-01T10:00:00.000Z';
  const D2 = '2026-10-02T10:00:00.000Z';
  const D3 = '2026-10-03T10:00:00.000Z';

  it('recommends the lowest latest score when every quiz is complete', () => {
    const comp = setup({
      records: [
        rec('forms', 9, 10, D1),
        rec('pipes', 4, 10, D1),
        rec('http', 7, 10, D1)
      ]
    });
    expect(comp.learningPath().allComplete).toBe(true);
    expect(comp.reviewRecommendation()).toEqual({
      quizId: 'pipes',
      title: 'Pipes',
      difficulty: 'beginner',
      latestPercent: 40,
      completedAt: D1
    });
  });

  it('keeps the Learning Path Complete state (no next-quiz recommendation)', () => {
    const comp = setup({ records: [rec('pipes', 4, 10, D1)] });
    const lp = comp.learningPath();
    expect(lp.allComplete).toBe(true);
    expect(lp.recommendation).toBeNull();
    expect(lp.totalCount).toBe(3);
  });

  it('is absent while any quiz is incomplete', () => {
    const comp = setup({
      completed: ['forms', 'pipes'],
      records: [rec('forms', 1, 10, D1), rec('pipes', 2, 10, D1)]
    });
    expect(comp.learningPath().allComplete).toBe(false);
    expect(comp.reviewRecommendation()).toBeNull();
  });

  it('is absent when there is no valid history (no best-score fallback)', () => {
    expect(setup().reviewRecommendation()).toBeNull();
    expect(
      setup({
        records: [rec('pipes', 0, 0, D1), rec('forms', 3, 10, 'nope')]
      }).reviewRecommendation()
    ).toBeNull();
  });

  it('skips completed quizzes without history and ignores malformed records', () => {
    const comp = setup({
      records: [
        rec('forms', 6, 10, D1),
        rec('http', 99, 10, D1), // correct > total: ignored
        { not: 'a record' },
        rec('pipes', 0, 10, D1, 'weak-areas-practice') // excluded source
      ]
    });
    const r = comp.reviewRecommendation();
    expect(r?.quizId).toBe('forms');
    expect(r?.latestPercent).toBe(60);
  });

  it('uses the latest attempt, not the best', () => {
    const comp = setup({
      records: [
        rec('pipes', 10, 10, D1), // best
        rec('pipes', 5, 10, D3), // latest
        rec('forms', 7, 10, D2),
        rec('http', 8, 10, D2)
      ]
    });
    expect(comp.reviewRecommendation()?.quizId).toBe('pipes');
    expect(comp.reviewRecommendation()?.latestPercent).toBe(50);
  });

  it('a retake updates the recommendation reactively', () => {
    const comp = setup({
      records: [
        rec('forms', 6, 10, D1),
        rec('pipes', 4, 10, D1),
        rec('http', 8, 10, D1)
      ]
    });
    expect(comp.reviewRecommendation()?.quizId).toBe('pipes');
    // Pipes retaken and improved; the history signal drives the computed.
    TestBed.inject(TopicPerformanceHistoryService).record(
      'quiz:pipes:retake',
      'topic-quiz',
      [{ topicId: 'pipes', topicName: 'Pipes', correct: 10, total: 10 }]
    );
    expect(comp.reviewRecommendation()?.quizId).toBe('forms');
    expect(comp.reviewRecommendation()?.latestPercent).toBe(60);
  });

  it('breaks ties deterministically', () => {
    const records = [
      rec('forms', 5, 10, D2),
      rec('pipes', 5, 10, D1),
      rec('http', 9, 10, D1)
    ];
    expect(setup({ records }).reviewRecommendation()?.quizId).toBe('pipes');
    expect(
      setup({ records: [...records].reverse() }).reviewRecommendation()?.quizId
    ).toBe('pipes');
  });

  it('survives a reload: the same result is rebuilt from stored history', () => {
    const records = [
      rec('forms', 3, 10, D1),
      rec('pipes', 8, 10, D1),
      rec('http', 9, 10, D1)
    ];
    const first = setup({ records }).reviewRecommendation();
    const reloaded = setup({ records }).reviewRecommendation();
    expect(reloaded).toEqual(first);
    expect(reloaded?.quizId).toBe('forms');
  });

  it('"Review Quiz" opens the quiz Introduction, never Results', async () => {
    const comp = setup({ records: [rec('pipes', 4, 10, D1)] });
    await comp.onReviewQuiz(comp.reviewRecommendation()!.quizId);
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['intro/', 'pipes']);
    expect(router.navigate).not.toHaveBeenCalledWith(['results/', 'pipes']);
  });

  it('reviewing does not write quiz-access tracking or change progress', async () => {
    const comp = setup({ records: [rec('pipes', 4, 10, D1)] });
    const before = sessionStorage.getItem('startedQuizIds');
    await comp.onReviewQuiz('pipes');
    expect(sessionStorage.getItem('startedQuizIds')).toBe(before);
    expect(comp.learningPath().allComplete).toBe(true);
    expect(comp.reviewRecommendation()?.quizId).toBe('pipes');
  });

  it('ignores an empty quiz id', async () => {
    const comp = setup({ records: [rec('pipes', 4, 10, D1)] });
    await comp.onReviewQuiz('');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});

/**
 * The old tile slide-in trigger is gone. This renders the real template with
 * NO animations provider: a leftover `[@trigger]` binding would throw
 * ("Please include either BrowserAnimationsModule or NoopAnimationsModule").
 */
describe('QuizSelectionComponent — renders without the old slide-in animation', () => {
  const catalog: Array<[id: string, title: string]> = [
    ['forms', 'Forms'],
    ['pipes', 'Pipes']
  ];
  let navigate: jest.SpyInstance;

  function render(): ComponentFixture<QuizSelectionComponent> {
    sessionStorage.clear();
    localStorage.clear();
    const metadata: any = {
      load: jest.fn(() => of(catalog.map(([quizId]) => ({ quizId })))),
      difficultyByQuiz: signal(
        new Map(catalog.map(([id]) => [id, 'beginner']))
      ),
      milestoneByQuiz: signal(new Map(catalog.map(([id, tt]) => [id, tt]))),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(
        new Map(catalog.map(([id]) => [id, 'About ' + id]))
      ),
      imageByQuiz: signal(new Map<string, string>()),
      factsByQuiz: signal(new Map<string, readonly string[]>()),
      questionCountByQuiz: signal(new Map(catalog.map(([id]) => [id, 5]))),
      imageFor: () => '',
      factsFor: () => []
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => false, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadata },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        }
        // NOTE: no provideAnimations / provideNoopAnimations on purpose.
      ]
    });
    navigate = jest
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    const f = TestBed.createComponent(QuizSelectionComponent);
    f.detectChanges();
    return f;
  }

  it('renders every topic tile immediately, with no animation machinery', () => {
    const f = render();
    const tiles = f.nativeElement.querySelectorAll(
      '.quiz-tile:not(.interview-tile)'
    );
    expect(tiles).toHaveLength(2);
    expect(f.componentInstance).not.toHaveProperty('animationStateSig');
    expect(f.componentInstance).not.toHaveProperty('animationDoneHandler');
  });

  it('topic tiles stay interactive and open their Introduction', async () => {
    const f = render();
    const first = f.nativeElement.querySelector(
      '.quiz-tile:not(.interview-tile) .quiz-tile__activate'
    ) as HTMLButtonElement;
    expect(first.tagName).toBe('BUTTON');
    first.click();
    await f.whenStable();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][0][0]).toBe('intro/');
  });

  describe('Interview Mode card', () => {
    const card = (f: any): HTMLElement =>
      f.nativeElement.querySelector('.interview-tile');
    const control = (f: any): HTMLButtonElement =>
      card(f).querySelector('.quiz-tile__activate')!;
    const nameOf = (b: HTMLElement): string =>
      (b.getAttribute('aria-labelledby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

    it('is ONE native button, like the topic tiles, named by the visible card text', () => {
      const f = render();
      document.body.appendChild(f.nativeElement);
      f.detectChanges();

      expect(card(f).querySelectorAll('button')).toHaveLength(1);
      expect(control(f).tagName).toBe('BUTTON');
      expect(control(f).getAttribute('type')).toBe('button');
      expect(card(f).hasAttribute('role')).toBe(false);
      // The referenced text is hidden from the tree (so it is not read twice) but still names the button.
      for (const id of [
        'interview-card-eyebrow',
        'interview-card-title',
        'interview-card-sub',
        'interview-card-cta'
      ]) {
        expect(document.getElementById(id)!.getAttribute('aria-hidden')).toBe(
          'true'
        );
      }
      expect(control(f).hasAttribute('aria-hidden')).toBe(false);
      expect(card(f).hasAttribute('aria-hidden')).toBe(false);
      expect(nameOf(control(f))).toBe(
        'Interview Mode Are you interview ready? Build a timed, mixed-topic Angular interview. Start Building'
      );
      f.nativeElement.remove();
    });

    it('the call to action is part of the button name but is not a second control', () => {
      const f = render();
      const cta = card(f).querySelector('.interview-tile__cta')!;

      expect(cta.tagName).toBe('SPAN');
      expect(cta.getAttribute('aria-hidden')).toBe('true');
      expect(cta.textContent!.trim()).toBe('Start Building');
    });

    it('activating the card goes to the Interview builder', async () => {
      const f = render();
      control(f).click();
      await f.whenStable();

      expect(navigate).toHaveBeenCalledWith(['/interview']);
    });
  });

  it('re-renders on signal changes without any animation callback', () => {
    const f = render();
    f.componentInstance.searchTerm.set('pipes');
    f.detectChanges();
    expect(
      f.nativeElement.querySelectorAll('.quiz-tile:not(.interview-tile)')
    ).toHaveLength(1);
  });
});

/**
 * A completed tile shows ONE check. When the progress footer is shown, its Completed badge (only the badge, not the score or bar) is the
 * link to Results, but only when Results can open (a stored result for exactly this quiz, see QuizResultGuard); the corner check is not
 * rendered. Incomplete tiles keep their own icons and never get a check.
 */
describe('QuizSelectionComponent — completed tile has one check', () => {
  const ids = ['done-quiz', 'open-quiz'] as const;

  function render(opts: { engaged: boolean; resultFor?: string }) {
    sessionStorage.clear();
    localStorage.clear();
    sessionStorage.setItem('completedQuizIds', JSON.stringify(['done-quiz']));
    const milestone = new Map<string, string>([
      ['done-quiz', 'Done Quiz'],
      ['open-quiz', 'Open Quiz']
    ]);
    const metadataApi: any = {
      load: jest.fn(() => of(ids.map((quizId) => ({ quizId })))),
      difficultyByQuiz: signal(
        new Map<string, string | null>(ids.map((i) => [i, 'beginner']))
      ),
      milestoneByQuiz: signal(milestone),
      teaserByQuiz: signal(new Map<string, string>()),
      summaryByQuiz: signal(
        new Map<string, string>(ids.map((i) => [i, `About ${i}.`]))
      ),
      imageByQuiz: signal(new Map<string, string>()),
      factsByQuiz: signal(new Map<string, readonly string[]>()),
      questionCountByQuiz: signal(
        new Map<string, number | null>(ids.map((i) => [i, 5]))
      ),
      imageFor: () => '',
      factsFor: () => []
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: QuizService,
          useValue: {
            setQuizId: jest.fn(),
            setQuizStatus: jest.fn(),
            setCompletedQuizId: jest.fn(),
            setCheckedShuffle: jest.fn(),
            returnQuizSelectionParams: () => ({
              startedQuizId: '',
              continueQuizId: '',
              quizCompleted: false
            }),
            hasValidResultFor: (id: string) => id === opts.resultFor,
            quizCompleted: false
          }
        },
        {
          provide: AchievementService,
          useValue: {
            evaluate: jest.fn(() => []),
            summary: () => ({ earned: 0, total: 6 }),
            earnedIds: () => new Set()
          }
        },
        {
          provide: ProgressService,
          useValue: {
            getProgressSummary: jest.fn(() => ({})),
            getQuizProgress: jest.fn(() => [])
          }
        },
        { provide: BestScoreService, useValue: { getBestScores: () => ({}) } },
        {
          provide: LearningPathService,
          useValue: {
            recommend: jest.fn(() => ({
              recommendation: null,
              allComplete: false,
              totalCount: 0
            }))
          }
        },
        {
          provide: DifficultyRecommendationService,
          useValue: { recommend: jest.fn(() => null) }
        },
        {
          provide: SessionEngagementService,
          useValue: { engaged: () => opts.engaged, markEngaged: jest.fn() }
        },
        { provide: TopicQuizMetadataService, useValue: metadataApi },
        {
          provide: InterviewWarmupCoordinatorService,
          useValue: { warmUp: jest.fn(() => of(undefined)) }
        }
      ]
    });
    const fixture = TestBed.createComponent(QuizSelectionComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const tile = (title: string): HTMLElement =>
      Array.from(
        el.querySelectorAll<HTMLElement>('.quiz-tile:not(.interview-tile)')
      ).find((t) =>
        t.querySelector('.quiz-title')?.textContent?.includes(title)
      )!;
    const checks = (t: HTMLElement): string[] =>
      Array.from(t.querySelectorAll('mat-icon'))
        .map((i) => i.textContent!.trim())
        .filter((x) => x === 'done' || x === 'check_circle');
    return { fixture, tile, checks };
  }

  it('result available: one check, and ONLY the Completed badge is the Results link', () => {
    const { tile, checks } = render({ engaged: true, resultFor: 'done-quiz' });
    const done = tile('Done Quiz');

    expect(checks(done)).toEqual(['check_circle']);
    expect(done.querySelector('.status-icon a')).toBeNull();
    const link = done.querySelector<HTMLAnchorElement>(
      'aqp-quiz-card-progress a.quiz-card-progress__link'
    )!;
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('/results/done-quiz');
    expect(link.getAttribute('aria-label')).toBe(
      'Completed — View Results, Done Quiz'
    );
    expect(link.textContent).toContain('Completed');
    expect(link.textContent).not.toMatch(/Best|%/); // the score and bar are not part of the link
    expect(done.querySelectorAll('aqp-quiz-card-progress a')).toHaveLength(1);
  });

  it('the badge link is exposed: no aria-hidden ancestor, no nested interactive element, score and bar stay decorative', () => {
    const { tile } = render({ engaged: true, resultFor: 'done-quiz' });
    const done = tile('Done Quiz');
    const link = done.querySelector<HTMLElement>('a.quiz-card-progress__link')!;

    for (let n: HTMLElement | null = link; n; n = n.parentElement) {
      expect(n.getAttribute('aria-hidden')).not.toBe('true');
    }
    expect(
      link.querySelector('a, button, input, select, textarea, [tabindex]')
    ).toBeNull();
    for (const part of ['.quiz-card-progress__track']) {
      expect(done.querySelector(part)!.getAttribute('aria-hidden')).toBe(
        'true'
      );
    }
  });

  it('no stored result for this quiz: one check, NO Results link (it would only redirect to the Introduction), footer stays decorative', () => {
    const { tile, checks } = render({ engaged: true });
    const done = tile('Done Quiz');

    expect(checks(done)).toEqual(['check_circle']);
    expect(done.querySelector('a.quiz-card-progress__link')).toBeNull();
    expect(done.querySelector('.status-icon a')).toBeNull();
    expect(
      done.querySelector('aqp-quiz-card-progress')!.getAttribute('aria-hidden')
    ).toBe('true');
  });

  it('the corner Results link is only replaced when the completed footer is actually shown, and the badge link only when Results can open', () => {
    const progress = new Map([['a', { state: 'completed' }]]);
    const call = (showing: boolean, hasResult: boolean, quizId = 'a') => ({
      showing: QuizSelectionComponent.prototype.hasCompletedFooterLink.call(
        {
          showSelectionProgress: () => showing,
          quizCardProgress: () => progress
        } as any,
        { quizId } as any
      ),
      link: QuizSelectionComponent.prototype.completedResultsLink.call(
        {
          hasCompletedFooterLink: (q: any) =>
            QuizSelectionComponent.prototype.hasCompletedFooterLink.call(
              {
                showSelectionProgress: () => showing,
                quizCardProgress: () => progress
              } as any,
              q
            ),
          quizService: { hasValidResultFor: () => hasResult }
        } as any,
        { quizId } as any
      )
    });

    expect(call(true, true)).toEqual({
      showing: true,
      link: ['/results/', 'a']
    });
    expect(call(true, false)).toEqual({ showing: true, link: null });
    expect(call(false, true)).toEqual({ showing: false, link: null }); // footer hidden: the corner link stays
    expect(call(true, true, 'unknown')).toEqual({ showing: false, link: null });
  });

  it('no stored result: the status is still announced by the tile button (Completed + Best), with no extra tab stop', () => {
    const { tile } = render({ engaged: true });
    const done = tile('Done Quiz');
    const name = done
      .querySelector('.quiz-tile__activate')!
      .getAttribute('aria-label')!;

    expect(name).toMatch(/. Completed(.|$)/);
    // exactly two controls in the tile: the full-card button and the thumbnail's enlarge button (TODO #19); nothing in the footer or corner takes focus
    const stops = Array.from(
      done.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, [tabindex]'
      )
    ).filter((e) => e.getAttribute('tabindex') !== '-1');
    expect(stops).toHaveLength(2);
    expect(stops.map((e) => (e.classList.contains('quiz-tile__activate') ? 'activate' : e.classList.contains('quiz-tile__zoom') ? 'zoom' : 'other')).sort()).toEqual(['activate', 'zoom']);
    // and the decorative footer is hidden so the status is not read twice
    expect(
      done.querySelector('aqp-quiz-card-progress')!.getAttribute('aria-hidden')
    ).toBe('true');
  });

  it('the corner Results link is never offered when the guard would redirect to the Introduction', () => {
    const unavailable = (route: string[], hasResult: boolean): boolean =>
      QuizSelectionComponent.prototype.isCornerResultsUnavailable.call(
        {
          getLinkRouterLink: () => route,
          quizService: { hasValidResultFor: () => hasResult }
        } as any,
        { quizId: 'a' } as any
      );

    expect(unavailable(['/results/', 'a'], false)).toBe(true); // would only redirect: no link
    expect(unavailable(['/results/', 'a'], true)).toBe(false); // Results can open: link stays
    expect(unavailable(['/intro/', 'a'], false)).toBe(false); // play / continue links are unaffected
  });

  it('an incomplete tile has no check and no completed link', () => {
    const { tile, checks } = render({ engaged: true, resultFor: 'done-quiz' });
    const open = tile('Open Quiz');

    expect(checks(open)).toEqual([]);
    expect(open.querySelector('a.quiz-card-progress__link')).toBeNull();
    expect(open.querySelector('.status-icon a')).toBeNull();
  });
});
