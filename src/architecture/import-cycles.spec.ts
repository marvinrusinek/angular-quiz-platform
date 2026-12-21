import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Import-cycle gate. Runs the project's cycle analyser (scripts/analyze-import-cycles.js: static `import` and `export ... from`, including
 * type-only imports) and fails on any import cycle that is not in the baseline below. The baseline can only SHRINK: when the remaining group is
 * broken, delete it here (and the test then requires zero cycles).
 *
 * The one remaining group is a genuine RUNTIME cycle around QuizService (the services inject it while it imports them); it needs QuizService's
 * shared state split out (the T13 decomposition) and is deliberately not hidden behind dynamic imports or Injector lookups.
 */
const BASELINE: readonly (readonly string[])[] = [
  [
    'features/topic-quiz/session/data/quiz-scoring.service.ts',
    'features/topic-quiz/session/data/quiz-session-manager.service.ts',
    'features/topic-quiz/session/data/quiz.service.ts',
    'features/topic-quiz/session/flow/quiz-progression.service.ts',
    'features/topic-quiz/session/services/verdict/authorized-correctness.ts',
    'features/topic-quiz/session/state/answer-evaluation.service.ts',
    'features/topic-quiz/session/state/option-feedback-state.service.ts',
    'features/topic-quiz/session/state/option-id-resolver.service.ts',
    'features/topic-quiz/session/state/selectedoption.service.ts',
    'features/topic-quiz/session/state/selection-crud.service.ts'
  ]
];

describe('import cycles', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'cycles-')), 'cycles.json');
  execFileSync(process.execPath, [join(process.cwd(), 'scripts', 'analyze-import-cycles.js'), '--json', out], { stdio: 'ignore' });
  const found = JSON.parse(readFileSync(out, 'utf8')) as string[][];

  it('introduces no import cycle beyond the known baseline', () => {
    const known = new Set(BASELINE.flat());
    const unknown = found.filter((group) => group.some((file) => !known.has(file)));
    expect(unknown).toEqual([]);
  });

  it('the baseline only shrinks: every baseline group still exists (delete it from the baseline once it is broken)', () => {
    const stale = BASELINE.filter((base) => !found.some((group) => base.every((file) => group.includes(file))));
    expect(stale.map((g) => g[0])).toEqual([]);
  });
});
