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
const ROOT = join(process.cwd(), 'src', 'app', 'containers');

const ROUTED_PAGES = [
  'interview/build-your-interview/build-your-interview.component.ts',
  'interview/interview-session/interview-session.component.ts',
  'interview/interview-results/interview-results.component.ts',
  'interview/interview-report/interview-report.component.ts',
  'interview/interview-history/interview-history.component.ts',
  'interview/interview-history-detail/interview-history-detail.component.ts',
  'interview/interview-readiness-page/interview-readiness-page.component.ts',
  'interview/interview-topic-trends-page/interview-topic-trends-page.component.ts',
  'interview/interview-certificate/interview-certificate.component.ts',
  'interview/interview-certificate-claim/interview-certificate-claim.component.ts',
  'interview/interview-certificate-verify/interview-certificate-verify.component.ts',
  'introduction/introduction.component.ts',
  'practice/weak-areas-practice/weak-areas-practice.component.ts',
  'practice/weak-areas-practice-results/weak-areas-practice-results.component.ts'
];

describe('routed pages open at the top through the one shared helper', () => {
  const source = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

  it.each(ROUTED_PAGES)('%s calls scrollToTopOnEntry() from its constructor', (rel) => {
    const src = source(rel);
    expect(src).toMatch(/import \{ scrollToTopOnEntry \} from '@shared\/utils\/scroll-to-top-on-entry';/);
    const ctor = src.indexOf('constructor()');
    expect(ctor).toBeGreaterThan(-1);
    expect(src.indexOf('scrollToTopOnEntry();', ctor)).toBeGreaterThan(ctor);
  });

  it.each(ROUTED_PAGES)('%s has no inline window.scrollTo copy (the helper owns it)', (rel) => {
    const code = source(rel)
      .split('\n')
      .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*'))
      .join('\n');
    expect(code).not.toMatch(/window\.scrollTo\(\{ top: 0, left: 0/);
  });
});
