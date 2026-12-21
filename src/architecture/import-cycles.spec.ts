import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Import-cycle gate. Runs the project's cycle analyser (scripts/analyze-import-cycles.js: static `import` and `export ... from`, including
 * type-only imports) and fails on ANY import cycle. There is no baseline: the last group (the QuizService runtime cycle) was removed by binding
 * the question and selection ports on QuizScoringService instead of importing the services that own that state.
 */
describe('import cycles', () => {
  it('there are none', () => {
    const out = join(mkdtempSync(join(tmpdir(), 'cycles-')), 'cycles.json');
    execFileSync(process.execPath, [join(process.cwd(), 'scripts', 'analyze-import-cycles.js'), '--json', out], { stdio: 'ignore' });
    const found = JSON.parse(readFileSync(out, 'utf8')) as string[][];
    expect(found).toEqual([]);
  });
});
