import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';

import { of } from 'rxjs';

import { INTERVIEW_API_BASE_URL } from '@shared/tokens/api-base-url.token';
import { InterviewApiService } from '@features/interview/services/api/interview-api.service';

import { BuildYourInterviewComponent } from './build-your-interview.component';
import { InterviewCatalogService } from '@features/interview/services/interview-catalog.service';
import { QuizStartSpinnerService } from '@shared/services/ui/quiz-start-spinner.service';
import { setQuizDataCache } from '@shared/quiz-data-cache';
import { findInterviewPreset, Quiz } from '@shared/models';
// S6p (Angular Stage 14): src/assets/data/quiz.json was deleted — the
// production client no longer bundles/fetches any answer-bearing bank. This
// explicit, test-only fixture replaces it; it lives under shared/testing/,
// is imported only from specs, and is never reachable from main.ts's build
// graph, so it does not get bundled into the production artifact.
//
// Stage 13: the fixture is EXPLICITLY SYNTHETIC — question/option text is
// freshly authored placeholder content, not sampled from the canonical bank.
// Only quizId/milestone/difficulty/per-quiz question count are real public
// catalog metadata (already served by GET /api/quizzes).
import quizData from '@shared/testing/quiz-catalog-fixture.json';

const SYNTHETIC_CATALOG = ((quizData as { quizzes?: unknown[] }).quizzes ??
  quizData) as Quiz[];

/**
 * What the BACKEND catalogue reports. Mutable so a test can simulate a bank
 * too small to fill a preset — the old setQuizDataCache() trick no longer
 * applies, because the builder does not read the local quiz bank.
 */
let catalogQuizzes: Quiz[] = SYNTHETIC_CATALOG;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asTopic = (quiz: Quiz) => ({
  id: quiz.quizId,
  name: quiz.milestone,
  difficulty: quiz.difficulty as string,
  questionCount: quiz.questions?.length ?? 0
});

/**
 * Stage 9C: the builder creates the assessment on the BACKEND. The fixture
 * deliberately carries no correctness and no explanation.
 */
const createSession = jest.fn();
const CREATED = {
  sessionToken: 'a'.repeat(43),
  session: {
    sessionId: 'is_preset_1',
    status: 'active' as const,
    createdAtMs: 1_700_000_000_000,
    expiresAtMs: 1_700_000_900_000,
    durationSeconds: 900,
    remainingSeconds: 900,
    config: {
      mode: 'preset' as const,
      presetId: 'junior',
      topicIds: ['typescript'],
      questionCount: 15
    },
    questions: [
      {
        questionId: 'typescript:q:0',
        sourceQuizId: 'typescript',
        questionText: 'Q?',
        type: 'single' as const,
        options: [
          { optionId: 101, text: 'a' },
          { optionId: 102, text: 'b' }
        ]
      }
    ],
    answers: new Map<string, readonly number[]>()
  }
};

/**
 * `catalogLoading` lets ONE test simulate the cold-Node-metadata window
 * (Phase 1's own diagnosed root cause) without needing a real async
 * HttpTestingController round trip in this file's otherwise-synchronous
 * render() helper — see the "Checking topic availability…" test below,
 * which is the regression test for the false-negative capacity message
 * this task's audit found.
 */
function render(
  catalogLoading = false
): ComponentFixture<BuildYourInterviewComponent> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [BuildYourInterviewComponent],
    providers: [
      // Register the real target so startInterview()'s navigation resolves.
      // Stage 9C navigates to the id-bearing route.
      provideRouter([
        { path: 'interview/session', children: [] },
        { path: 'interview/session/:sessionId', children: [] }
      ]),
      // Stage 9C: the builder now creates the session through the API.
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: INTERVIEW_API_BASE_URL, useValue: 'http://test.local/api' },
      {
        provide: InterviewApiService,
        useValue: { createSession, warmUp: () => of(undefined) }
      },
      /**
       * Topic metadata comes from the BACKEND now. These tests are about preset
       * behaviour, not catalogue loading, so the catalogue is provided already
       * populated — the real service fetches asynchronously, which this file's
       * synchronous render() helper cannot await.
       */
      {
        provide: InterviewCatalogService,
        useValue: {
          // While "loading", capacity reads as zero everywhere — exactly
          // like the real service before its first response arrives — so
          // this single flag exercises the same code path a genuinely cold
          // Node request would.
          topics: () => (catalogLoading ? [] : catalogQuizzes.map(asTopic)),
          loading: signal(catalogLoading),
          unavailable: signal(false),
          load: async () => void 0,
          reload: async () => void 0,
          topicsFor: (difficulty: string | null) => {
            if (!difficulty || catalogLoading) return [];
            return catalogQuizzes
              .filter(
                (quiz) =>
                  difficulty === 'mixed' || quiz.difficulty === difficulty
              )
              .map(asTopic);
          },
          availableQuestions: (ids: readonly string[]) =>
            catalogLoading
              ? 0
              : SYNTHETIC_CATALOG.filter((quiz) =>
                  ids.includes(quiz.quizId)
                ).reduce((sum, quiz) => sum + (quiz.questions?.length ?? 0), 0),
          questionsByDifficulty: (ids: readonly string[]) => {
            const byDifficulty: Record<string, number> = {
              beginner: 0,
              intermediate: 0,
              advanced: 0
            };
            if (catalogLoading) return byDifficulty;
            const counted = new Set<string>();
            for (const quiz of catalogQuizzes) {
              if (!ids.includes(quiz.quizId) || counted.has(quiz.quizId))
                continue;
              counted.add(quiz.quizId);
              const key = quiz.difficulty as string;
              if (key in byDifficulty)
                byDifficulty[key] += quiz.questions?.length ?? 0;
            }
            return byDifficulty;
          }
        }
      },
      {
        provide: QuizStartSpinnerService,
        useValue: {
          showForStart: () => ({
            minimumElapsed: Promise.resolve(),
            hide: () => void 0,
            forceCancel: () => void 0
          })
        }
      }
    ]
  });
  const fixture = TestBed.createComponent(BuildYourInterviewComponent);
  fixture.detectChanges();
  return fixture;
}

const text = (el: HTMLElement): string => el.textContent ?? '';

describe('BuildYourInterviewComponent — Quick Setup presets', () => {
  beforeEach(() => {
    // Restore the full catalogue — the starvation tests mutate it, and without
    // this the next test inherits a bank too small to fill any preset.
    catalogQuizzes = SYNTHETIC_CATALOG;
    setQuizDataCache(SYNTHETIC_CATALOG, []);
    sessionStorage.clear();
    createSession.mockReset();
    createSession.mockReturnValue(of(CREATED));
  });

  it('offers Custom plus the three role presets as pressed-state buttons in a group named Quick Setup', () => {
    const el = render().nativeElement as HTMLElement;
    const group = el.querySelector('fieldset.quick-setup');
    expect(group).not.toBeNull();
    expect(group?.querySelector(':scope > legend')?.textContent?.trim()).toBe(
      'Quick Setup'
    );
    const labels = [...(group?.querySelectorAll('button.chip') ?? [])].map(
      (l) => text(l as HTMLElement).trim()
    );
    expect(labels).toEqual(['Custom', 'Junior', 'Mid-Level', 'Senior']);
  });

  it('selects Custom by default and shows no preset preview', () => {
    const fixture = render();
    const el = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance.selectedPresetId()).toBe('custom');
    expect(fixture.componentInstance.isCustom()).toBe(true);
    expect(el.querySelector('.preset-preview')).toBeNull();
  });

  it('communicates the selected state programmatically, not by colour alone', () => {
    const fixture = render();
    const el = fixture.nativeElement as HTMLElement;
    const pressed = () =>
      [...el.querySelectorAll('.quick-setup button.chip')].map((b) =>
        b.getAttribute('aria-pressed')
      );
    expect(pressed()).toEqual(['true', 'false', 'false', 'false']); // Custom

    fixture.componentInstance.selectPreset('senior');
    fixture.detectChanges();
    expect(pressed()).toEqual(['false', 'false', 'false', 'true']); // Senior
  });

  it.each([
    ['junior', 'Junior Angular Developer', '15', '20'],
    ['mid-level', 'Mid-Level Angular Developer', '20', '30'],
    ['senior', 'Senior Angular Developer', '25', '40']
  ] as const)(
    'previews %s with name, description, count and duration',
    (id, name, count, minutes) => {
      const fixture = render();
      fixture.componentInstance.selectPreset(id);
      fixture.detectChanges();

      const preview = fixture.nativeElement.querySelector(
        '.preset-preview'
      ) as HTMLElement;
      expect(preview).not.toBeNull();
      expect(text(preview)).toContain(name);
      expect(text(preview)).toContain(findInterviewPreset(id)!.description);
      expect(text(preview)).toContain(count);
      expect(text(preview)).toContain(minutes);
    }
  );

  it('shows the resolved difficulty MIX as counts, not percentages', () => {
    const fixture = render();
    fixture.componentInstance.selectPreset('mid-level');
    fixture.detectChanges();
    const mix = text(
      fixture.nativeElement.querySelector('.preset-preview__mix') as HTMLElement
    );
    expect(mix).toContain('4 Beginner');
    expect(mix).toContain('12 Intermediate');
    expect(mix).toContain('4 Advanced');
    expect(mix).not.toContain('%');
  });

  it('lists the preset topic names', () => {
    const fixture = render();
    fixture.componentInstance.selectPreset('junior');
    fixture.detectChanges();
    expect(fixture.componentInstance.presetTopicNames().length).toBe(
      findInterviewPreset('junior')!.topicIds.length
    );
    expect(
      text(
        fixture.nativeElement.querySelector(
          '.preset-preview__topics'
        ) as HTMLElement
      )
    ).toContain('Topics:');
  });

  it('always shows the representativeness disclaimer', () => {
    const el = render().nativeElement as HTMLElement;
    expect(text(el)).toContain('Preset mixes are representative');
  });

  it('selecting a preset does NOT auto-start the interview', () => {
    const fixture = render();
    fixture.componentInstance.selectPreset('senior');
    fixture.detectChanges();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('Start uses the SELECTED preset rather than the Custom config', async () => {
    const fixture = render();
    fixture.componentInstance.selectPreset('mid-level');
    fixture.detectChanges();
    await fixture.componentInstance.startInterview();

    // Stage 9C: the preset goes to the BACKEND as just its id.
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(createSession).toHaveBeenCalledWith(
      { mode: 'preset', presetId: 'mid-level' },
      expect.stringMatching(UUID_RE)
    );
  });

  // REGRESSION: the Start button bound to startDisabled(), which only describes
  // the CUSTOM configuration — so selecting a preset with Custom left untouched
  // left the button disabled and the preset unstartable. Earlier tests called
  // startInterview() directly and never saw it; these assert the real button.
  it('ENABLES the real Start button as soon as a preset is selected', () => {
    const fixture = render();
    const el = fixture.nativeElement as HTMLElement;
    const button = () =>
      el.querySelector<HTMLButtonElement>('button.start-interview-btn')!;

    // Custom with nothing configured → correctly disabled.
    expect(button().disabled).toBe(true);

    for (const id of ['junior', 'mid-level', 'senior'] as const) {
      fixture.componentInstance.selectPreset(id);
      fixture.detectChanges();
      expect(button().disabled).toBe(false);
    }

    // Back to an unconfigured Custom → disabled again.
    fixture.componentInstance.selectPreset('custom');
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
  });

  it('clicking the real Start button begins the selected preset', async () => {
    const fixture = render();
    fixture.componentInstance.selectPreset('junior');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button.start-interview-btn'
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(createSession).toHaveBeenCalledTimes(1);
    expect(createSession).toHaveBeenCalledWith(
      { mode: 'preset', presetId: 'junior' },
      expect.stringMatching(UUID_RE)
    );
  });

  it('keeps the real Start button DISABLED when a preset cannot be filled', () => {
    // Starve the BACKEND catalogue — the builder no longer reads the local bank.
    catalogQuizzes = SYNTHETIC_CATALOG.map((q) => ({
      ...q,
      questions: (q.questions ?? []).slice(0, 1)
    })) as Quiz[];
    const fixture = render();
    fixture.componentInstance.selectPreset('senior');
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'button.start-interview-btn'
    ) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('preserves an in-progress Custom configuration while previewing a preset', () => {
    const fixture = render();
    const comp = fixture.componentInstance;

    // Build up a partial Custom configuration.
    comp.setDifficulty('intermediate');
    fixture.detectChanges();
    comp.toggleTopic('router', true);
    comp.toggleTopic('http', true);
    comp.setCount(10);
    fixture.detectChanges();

    // Wander through the presets…
    comp.selectPreset('senior');
    fixture.detectChanges();
    comp.selectPreset('junior');
    fixture.detectChanges();

    // …and back to Custom: everything is exactly as it was left.
    comp.selectPreset('custom');
    fixture.detectChanges();
    expect(comp.isCustom()).toBe(true);
    expect(comp.difficulty()).toBe('intermediate');
    expect([...comp.selectedTopicIds()].sort()).toEqual(['http', 'router']);
    expect(comp.questionCount()).toBe(10);
  });

  it('Custom start sends a custom backend request', async () => {
    const fixture = render();
    const comp = fixture.componentInstance;
    comp.setDifficulty('beginner');
    fixture.detectChanges();
    comp.toggleTopic('typescript', true);
    comp.toggleTopic('templates', true);
    comp.setCount(10);
    fixture.detectChanges();

    await comp.startInterview();
    // Custom now sends exactly the four permitted fields to the backend.
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(createSession).toHaveBeenCalledWith(
      {
        mode: 'custom',
        difficulty: 'beginner',
        topicIds: ['typescript', 'templates'],
        questionCount: 10
      },
      expect.stringMatching(UUID_RE)
    );
  });

  it('every preset is startable against the real question bank', () => {
    const fixture = render();
    for (const id of ['junior', 'mid-level', 'senior'] as const) {
      fixture.componentInstance.selectPreset(id);
      fixture.detectChanges();
      expect(fixture.componentInstance.presetStartDisabled()).toBe(false);
      expect(fixture.componentInstance.presetInvalidReason()).toBe('');
    }
  });

  it('disables Start and explains the shortfall when capacity is insufficient', () => {
    // Starve the bank so no preset can be filled.
    // Starve the BACKEND catalogue — the builder no longer reads the local bank.
    catalogQuizzes = SYNTHETIC_CATALOG.map((q) => ({
      ...q,
      questions: (q.questions ?? []).slice(0, 1)
    })) as Quiz[];

    const fixture = render();
    fixture.componentInstance.selectPreset('senior');
    fixture.detectChanges();

    expect(fixture.componentInstance.presetStartDisabled()).toBe(true);
    const reason = fixture.componentInstance.presetInvalidReason();
    expect(reason).toContain('25'); // required
    expect(reason).toMatch(/Only \d+ of the 25/); // available vs required
  });

  /**
   * REGRESSION for the false-negative this task's Phase 1 audit found: while
   * the catalog is still loading (a genuine cold Node request, NOT a
   * duplicate fetch — see InterviewCatalogService's own doc comment for the
   * measured ~12s cold-start cost), every topic's question count reads as
   * zero, which previously made presetInvalidReason() claim "Only 0 of the
   * 25 questions ... are available" — a capacity claim that was simply
   * UNKNOWN, not actually insufficient. The Start button correctly stays
   * disabled throughout regardless (capacity genuinely cannot be confirmed
   * yet); only the MISLEADING error text is what this fix suppresses.
   */
  it('shows a neutral loading message instead of a false "not enough questions" error while the catalog is still loading', () => {
    const fixture = render(/* catalogLoading */ true);
    fixture.componentInstance.selectPreset('senior');
    fixture.detectChanges();

    expect(fixture.componentInstance.presetStartDisabled()).toBe(true); // still correctly disabled — capacity unknown
    expect(fixture.componentInstance.presetInvalidReason()).toBe(''); // NOT "Only 0 of the 25..."

    const preview = fixture.nativeElement.querySelector(
      '.preset-preview'
    ) as HTMLElement;
    expect(text(preview)).toContain('Checking topic availability');
    expect(text(preview)).not.toContain('Only 0');
  });
});

/**
 * Narrator: duplicate reading stops and grouped statistics. Interactive controls keep their
 * native element and get their full name from aria-label; the visible duplicate text is
 * hidden from assistive technology.
 */
describe('BuildYourInterviewComponent — Narrator reading stops', () => {
  beforeEach(() => {
    catalogQuizzes = SYNTHETIC_CATALOG;
    setQuizDataCache(SYNTHETIC_CATALOG, []);
    sessionStorage.clear();
    createSession.mockReset();
    createSession.mockReturnValue(of(CREATED));
  });

  const exposed = (root: Element): string[] =>
    [...root.querySelectorAll('.intro-exposed-text')].map(
      (n) => n.textContent ?? ''
    );

  it('preset buttons are native buttons named by their text, with one pressed, no radio set', () => {
    const el = render().nativeElement as HTMLElement;
    const buttons = [
      ...el.querySelectorAll<HTMLButtonElement>('.quick-setup button.chip')
    ];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual([
      'Custom',
      'Junior',
      'Mid-Level',
      'Senior'
    ]);
    for (const b of buttons) {
      expect(b.tagName).toBe('BUTTON');
      expect(b.type).toBe('button');
      expect(b.hasAttribute('aria-label')).toBe(false); // the visible text is the name: no duplicate stop
      expect(b.hasAttribute('aria-hidden')).toBe(false);
      expect(b.querySelector('[aria-hidden]')).toBeNull();
    }
    expect(
      el.querySelector(
        '.quick-setup input[type="radio"], .quick-setup [role="radiogroup"]'
      )
    ).toBeNull();
    expect(
      buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').length
    ).toBe(1);
  });

  it('preset buttons are mutually exclusive on click, and Space/Enter activate them (native button)', () => {
    const fixture = render();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = () => [
      ...el.querySelectorAll<HTMLButtonElement>('.quick-setup button.chip')
    ];
    buttons()[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selectedPresetId()).toBe('mid-level');
    expect(buttons().map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
      'false'
    ]);
    buttons()[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.isCustom()).toBe(true);
    expect(buttons().map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false'
    ]);
    for (const b of buttons()) expect(b.tabIndex).not.toBe(-1);
  });

  it('difficulty options are pressed-state buttons in a group named Difficulty, one pressed', () => {
    const fixture = render();
    fixture.componentInstance.setDifficulty('intermediate');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const group = el.querySelector(
      '[role="group"][aria-label="Difficulty"]'
    ) as HTMLElement;
    const buttons = [
      ...group.querySelectorAll<HTMLButtonElement>('button.chip')
    ];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual([
      'Beginner',
      'Intermediate',
      'Advanced',
      'Mixed'
    ]);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false'
    ]);
    for (const b of buttons) {
      expect(b.hasAttribute('aria-label')).toBe(false);
      expect(b.querySelector('[aria-hidden]')).toBeNull();
    }
    expect(el.querySelector('input[name="difficulty"]')).toBeNull();
    buttons[3].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.difficulty()).toBe('mixed');
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'false',
      'true'
    ]);
  });

  it('names each topic checkbox "<topic>, <n> questions" with no separate count stop', () => {
    const fixture = render();
    fixture.componentInstance.setDifficulty('beginner');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const boxes = [
      ...el.querySelectorAll<HTMLInputElement>(
        '.topic-check input[type="checkbox"]'
      )
    ];
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      const label = box.closest('label') as HTMLElement;
      const name = label.querySelector('.topic-name')?.textContent?.trim();
      const count = label.querySelector('.topic-count')?.textContent?.trim();
      const expected =
        count === '1' ? `${name}, 1 question` : `${name}, ${count} questions`;
      expect(box.getAttribute('aria-label')).toBe(expected);
      expect(
        label.querySelector('.topic-name')?.getAttribute('aria-hidden')
      ).toBe('true');
      expect(
        label.querySelector('.topic-count')?.getAttribute('aria-hidden')
      ).toBe('true');
      expect(box.disabled).toBe(false);
    }
  });

  it('keeps topic checkbox state and toggling', () => {
    const fixture = render();
    fixture.componentInstance.setDifficulty('beginner');
    fixture.detectChanges();
    const box = (fixture.nativeElement as HTMLElement).querySelector(
      '.topic-check input'
    ) as HTMLInputElement;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.componentInstance.selectedTopicIds().length).toBe(1);
    expect(box.checked).toBe(true);
  });

  it('Quick Setup is the original fieldset: a native legend holding a plain h2, and a plain-text hint', () => {
    const el = render().nativeElement as HTMLElement;
    const fieldset = el.querySelector(
      'fieldset.builder-section.quick-setup'
    ) as HTMLElement;
    const legend = fieldset.querySelector(':scope > legend') as HTMLElement;
    const title = legend.querySelector('h2') as HTMLElement;
    expect(title.textContent?.trim()).toBe('Quick Setup');
    expect(title.children.length).toBe(0);
    expect(legend.querySelector('.intro-exposed-text')).toBeNull();
    const hint = fieldset.querySelector(
      ':scope > p.builder-hint'
    ) as HTMLElement;
    expect(hint.textContent?.trim()).toBe(
      'Choose a role-based preset or build your own interview.'
    );
    // The fieldset is the one named group; the button row is not a second one.
    expect(fieldset.querySelector('.option-row')?.hasAttribute('role')).toBe(
      false
    );
  });

  it('toggle buttons hold their label as direct text (like the History filters), no child element', () => {
    const el = render().nativeElement as HTMLElement;
    for (const b of el.querySelectorAll('.chip--toggle'))
      expect(b.children.length).toBe(0);
  });

  it('groups each Interview preview statistic (label + value) as its own stop', () => {
    const fixture = render();
    fixture.componentInstance.setDifficulty('beginner');
    fixture.detectChanges();
    const preview = (fixture.nativeElement as HTMLElement).querySelector(
      '.interview-preview'
    ) as HTMLElement;
    const groups = [
      ...preview.querySelectorAll<HTMLElement>('.preview-item[role="group"]')
    ];
    expect(groups.length).toBe(4);
    expect(groups.map((g) => exposed(g))).toEqual([
      ['Difficulty, Beginner'],
      ['Topics, 0'],
      [expect.stringMatching(/^Questions, \d+$/)],
      [expect.stringMatching(/^Duration, \d+ min$/)]
    ]);
    // Not one stop for the whole preview.
    expect(exposed(preview).length).toBe(4);
    for (const g of groups) {
      expect(
        g.querySelector('[data-intro-visible]')?.getAttribute('aria-hidden')
      ).toBe('true');
    }
  });

  it('updates the preview statistics when the configuration changes', () => {
    const fixture = render();
    fixture.componentInstance.setDifficulty('beginner');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const read = () =>
      exposed(el.querySelector('.interview-preview') as HTMLElement);
    expect(read()[0]).toBe('Difficulty, Beginner');
    fixture.componentInstance.setDifficulty('advanced');
    fixture.detectChanges();
    expect(read()[0]).toBe('Difficulty, Advanced');
    fixture.componentInstance.selectAllTopics();
    fixture.detectChanges();
    expect(read()[1]).toMatch(/^Topics, [1-9]\d*$/);
  });

  it('shows "not selected" for the dash when no difficulty is chosen', () => {
    const el = render().nativeElement as HTMLElement;
    const first = el.querySelector(
      '.interview-preview .preview-item'
    ) as HTMLElement;
    expect(exposed(first)).toEqual(['Difficulty, not selected']);
  });

  it('groups the preset preview statistics too', () => {
    const fixture = render();
    fixture.componentInstance.selectPreset('junior');
    fixture.detectChanges();
    const grid = (fixture.nativeElement as HTMLElement).querySelector(
      '.preset-preview .preview-grid'
    ) as HTMLElement;
    expect(exposed(grid)).toEqual([
      expect.stringMatching(/^Questions, \d+$/),
      expect.stringMatching(/^Duration, \d+ min$/)
    ]);
  });

  it('gives the Difficulty statistic the same two-row cover markup as the Your Progress stats', () => {
    const el = render().nativeElement as HTMLElement;
    const diff = el.querySelector(
      '.interview-preview .preview-item'
    ) as HTMLElement;
    const visible = diff.querySelector('[data-intro-visible]') as HTMLElement;
    expect(visible.querySelector('dt')).not.toBeNull();
    expect(visible.querySelector('dd')).not.toBeNull();
    expect(visible.hasAttribute('data-intro-width-ref')).toBe(false);
  });

  it.each(['junior', 'mid-level', 'senior'] as const)(
    'reads the %s preset title and description as ONE stop, keeping the h3',
    (id) => {
      const fixture = render();
      fixture.componentInstance.selectPreset(id);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const preset = findInterviewPreset(id)!;
      const heading = el.querySelector(
        '.preset-preview h3#preset-preview-heading'
      ) as HTMLElement;
      expect(heading).not.toBeNull();
      expect(heading.closest('[role="group"]')).not.toBeNull();
      expect(
        [...heading.querySelectorAll('.intro-exposed-text')].map(
          (n) => n.textContent
        )
      ).toEqual([
        preset.name + '.' + String.fromCharCode(10) + preset.description
      ]);
      const visible = heading.querySelector(
        '[data-intro-visible]'
      ) as HTMLElement;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(
        visible.querySelector('.preset-preview__name')?.textContent?.trim()
      ).toBe(preset.name);
      expect(
        visible
          .querySelector('.preset-preview__description')
          ?.textContent?.trim()
      ).toBe(preset.description);
      // The section stays labelled by the heading.
      expect(
        el.querySelector('.preset-preview')?.getAttribute('aria-labelledby')
      ).toBe('preset-preview-heading');
    }
  );

  it.each(['junior', 'mid-level', 'senior'] as const)(
    'reads the %s "Topics:" label and whole list as ONE stop',
    (id) => {
      const fixture = render();
      fixture.componentInstance.selectPreset(id);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const names = fixture.componentInstance.presetTopicNames();
      expect(names.length).toBeGreaterThan(1);
      const group = el
        .querySelector('.preset-preview__topics')!
        .closest('[role="group"]') as HTMLElement;
      expect(
        [...group.querySelectorAll('.intro-exposed-text')].map(
          (n) => n.textContent
        )
      ).toEqual(['Topics: ' + names.join(', ')]);
      expect(
        group.querySelector('[data-intro-visible]')?.getAttribute('aria-hidden')
      ).toBe('true');
      // The visible paragraph keeps its label and list for sighted users.
      expect(
        group.querySelector('.preset-preview__label')?.textContent?.trim()
      ).toBe('Topics:');
      expect(
        group.querySelector('.preset-preview__topics')?.textContent
      ).toContain(names[0]);
    }
  );
});
