import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { arrivalFocusTarget } from './revisit-advance-focus';

/**
 * The reload exception of the arrival focus (a reloaded question keeps the header-logo focus, so Next can take focus after it) must apply ONLY to
 * a reload that actually loaded THIS question. `loadedNavigationType()` describes the DOCUMENT: after any refresh of the tab (even of the quiz
 * selection page) it stays 'reload' for the whole session, so every later arrival (a fresh quiz start, Next, Previous) used to land on the logo.
 * The page now asks the direct-entry marker as well, which is cleared by in-app navigation.
 */
describe('arrival focus: the reload exception is scoped to the reloaded question', () => {
  const ts = readFileSync(
    join(process.cwd(), 'src/app/features/topic-quiz/session/pages/quiz/quiz.component.ts'),
    'utf8'
  ).replace(/\r\n/g, '\n');
  const squash = (x: string): string => x.replace(/\s+/g, '');

  it("the 'reloaded' input requires the document reload AND that this question is the direct entry", () => {
    expect(squash(ts)).toContain(
      squash(
        "reloaded: loadedNavigationType() === 'reload' && this.quizNavigationService.directEntryIndexSig() === idx,"
      )
    );
  });

  it('a page that was NOT loaded onto this question never gets the logo arrival, whatever the document type is', () => {
    const base = {
      isInitialArrival: true,
      phase: undefined,
      isResolvedCorrect: undefined,
      answeredThisVisit: false,
      liveTimerExpiry: false
    } as const;

    expect(arrivalFocusTarget({ ...base, reloaded: false })).toBe('question-text'); // what the scoped flag now yields
    expect(arrivalFocusTarget({ ...base, reloaded: true })).toBe('header-logo'); // the reloaded question itself keeps its restore
  });
});
