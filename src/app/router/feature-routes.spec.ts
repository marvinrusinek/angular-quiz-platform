import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Route, Routes } from '@angular/router';

import { CERTIFICATES_ROUTES } from '../features/certificates/certificates.routes';
import { INTERVIEW_ROUTES } from '../features/interview/interview.routes';
import { PROGRESS_ROUTES } from '../features/progress/progress.routes';
import { QUIZ_SELECTION_ROUTES } from '../features/quiz-selection/quiz-selection.routes';
import { TOPIC_QUIZ_ROUTES } from '../features/topic-quiz/topic-quiz.routes';
import { WEAK_AREAS_PRACTICE_ROUTES } from '../features/weak-areas-practice/weak-areas-practice.routes';
import { routes } from './quiz-routing.routes';

/**
 * Per-feature route files (architecture restructuring, M5). The application route table is composed from one file per feature.
 * The table is ORDER-SENSITIVE (first match wins) and its public URLs must never change, so this pins the exact path list and
 * order, that every path has exactly one owner, and that the composition root carries no route logic of its own.
 */
const paths = (rs: Routes): (string | undefined)[] =>
  (rs as Route[]).map((r) => r.path);

describe('feature route files', () => {
  it('compose into the application table in the documented order, leaving every public URL unchanged', () => {
    expect(paths(routes)).toEqual([
      '',
      'quiz',
      'quiz/intro/:quizId',
      'quiz/question/:quizId/:questionIndex',
      'quiz/results/:quizId',
      'interview',
      'interview/session/:sessionId',
      'interview/session',
      'interview/results/:sessionId',
      'interview/results',
      'interview/report/:sessionId',
      'interview/report',
      'interview/history',
      'interview/readiness',
      'interview/trends',
      'interview/history/:id',
      'interview/certificate',
      'interview/certificate/claim',
      'interview/certificate/verify',
      'practice/weak-areas',
      'practice/results',
      'progress',
      'achievements',
      'select',
      'intro/:quizId',
      'question/:quizId/:questionIndex',
      'results/:quizId'
    ]);
  });

  it("every path has exactly one owner (no feature file repeats another feature's path)", () => {
    const all = [
      QUIZ_SELECTION_ROUTES,
      TOPIC_QUIZ_ROUTES,
      INTERVIEW_ROUTES,
      CERTIFICATES_ROUTES,
      WEAK_AREAS_PRACTICE_ROUTES,
      PROGRESS_ROUTES
    ].flatMap(paths);
    expect(new Set(all).size).toBe(all.length);
  });

  it('each feature file only declares paths of its own area', () => {
    expect(paths(QUIZ_SELECTION_ROUTES)).toEqual(['quiz']);
    expect(paths(TOPIC_QUIZ_ROUTES).every((p) => p?.startsWith('quiz/'))).toBe(
      true
    );
    expect(
      paths(INTERVIEW_ROUTES).every(
        (p) => p === 'interview' || p?.startsWith('interview/')
      )
    ).toBe(true);
    expect(
      paths(INTERVIEW_ROUTES).some((p) =>
        p?.startsWith('interview/certificate')
      )
    ).toBe(false);
    expect(
      paths(CERTIFICATES_ROUTES).every((p) =>
        p?.startsWith('interview/certificate')
      )
    ).toBe(true);
    expect(
      paths(WEAK_AREAS_PRACTICE_ROUTES).every((p) => p?.startsWith('practice/'))
    ).toBe(true);
    expect(paths(PROGRESS_ROUTES)).toEqual(['progress', 'achievements']);
  });

  it('only Quiz Selection is eager; every other page is lazy (loadComponent / loadChildren), as before', () => {
    const eager = [
      ...QUIZ_SELECTION_ROUTES,
      ...TOPIC_QUIZ_ROUTES,
      ...INTERVIEW_ROUTES,
      ...CERTIFICATES_ROUTES,
      ...WEAK_AREAS_PRACTICE_ROUTES,
      ...PROGRESS_ROUTES
    ].filter((r) => r.component !== undefined);
    expect(eager.map((r) => r.path)).toEqual(['quiz']);
  });

  it('the composition root declares no lazy loading or guards itself (they live in the feature files)', () => {
    const code = readFileSync(
      join(process.cwd(), 'src/app/router/quiz-routing.routes.ts'),
      'utf8'
    )
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(code).not.toMatch(
      /\bloadComponent\b|\bloadChildren\b|\bcanActivate\b|import\(/
    );
  });

  it('the Quiz Session prefetch tag is on the question route, and nowhere else in the table', () => {
    const tagged = (routes as Route[])
      .filter((r) => r.data?.['prefetch'] !== undefined)
      .map((r) => r.path);
    expect(tagged).toEqual(['quiz/question/:quizId/:questionIndex']);
  });
});
