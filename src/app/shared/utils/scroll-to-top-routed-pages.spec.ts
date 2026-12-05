import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Consistency guard for "a routed page opens at the TOP, and a Back/Forward return keeps the browser's own position".
 *
 * The router does not reset or restore scroll (no `scrollPositionRestoration`), so each page that is a navigation target does it
 * through ONE shared helper, scrollToTopOnEntry(), which runs after the first render (so it also holds for lazy-loaded and
 * asynchronously rendered pages) and skips `popstate`. This pins that every such page uses the helper and none carries its own
 * `window.scrollTo(...)` copy (a copy scrolled on Back/Forward too, defeating the browser's restoration).
 */
const ROOT = join(process.cwd(), 'src', 'app');

const ROUTED_PAGES = [
  'features/interview/pages/build-your-interview/build-your-interview.component.ts',
  'features/interview/pages/interview-session/interview-session.component.ts',
  'features/interview/pages/interview-results/interview-results.component.ts',
  'features/interview/pages/interview-report/interview-report.component.ts',
  'features/interview/pages/interview-history/interview-history.component.ts',
  'features/interview/pages/interview-history-detail/interview-history-detail.component.ts',
  'features/interview/pages/interview-readiness-page/interview-readiness-page.component.ts',
  'features/interview/pages/interview-topic-trends-page/interview-topic-trends-page.component.ts',
  'features/certificates/pages/interview-certificate/interview-certificate.component.ts',
  'features/certificates/pages/interview-certificate-claim/interview-certificate-claim.component.ts',
  'features/certificates/pages/interview-certificate-verify/interview-certificate-verify.component.ts',
  'features/topic-quiz/introduction/pages/introduction/introduction.component.ts',
  'features/weak-areas-practice/pages/weak-areas-practice/weak-areas-practice.component.ts',
  'features/weak-areas-practice/pages/weak-areas-practice-results/weak-areas-practice-results.component.ts'
];

describe('routed pages open at the top through the one shared helper', () => {
  const source = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

  it.each(ROUTED_PAGES)(
    '%s calls scrollToTopOnEntry() from its constructor',
    (rel) => {
      const src = source(rel);
      expect(src).toMatch(
        /import \{ scrollToTopOnEntry \} from '@shared\/utils\/scroll-to-top-on-entry';/
      );
      const ctor = src.indexOf('constructor()');
      expect(ctor).toBeGreaterThan(-1);
      expect(src.indexOf('scrollToTopOnEntry();', ctor)).toBeGreaterThan(ctor);
    }
  );

  it.each(ROUTED_PAGES)(
    '%s has no inline window.scrollTo copy (the helper owns it)',
    (rel) => {
      const code = source(rel)
        .split('\n')
        .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*'))
        .join('\n');
      expect(code).not.toMatch(/window\.scrollTo\(\{ top: 0, left: 0/);
    }
  );
});
