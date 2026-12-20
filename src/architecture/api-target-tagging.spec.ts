import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

/**
 * API_TARGET tagging (T3). Every request the app sends through HttpClient to one of its own backends carries `context: apiContext('node')`
 * or `apiContext('spring')`, and the tag matches the backend the file talks to: a service that injects INTERVIEW_API_BASE_URL is `spring`,
 * one that injects API_BASE_URL is `node`. The tag is only a hint (the interceptor re-checks the real URL), but a call that forgets it, or a
 * file that mixes the two backends, is caught here instead of silently going unobserved.
 */
describe('API_TARGET tagging of HttpClient requests', () => {
  const VERBS = new Set(['get', 'post', 'put', 'delete', 'patch']);
  const root = join(process.cwd(), 'src', 'app');

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return sourceFiles(full);
      return /\.ts$/.test(entry.name) && !/\.spec\.ts$/.test(entry.name)
        ? [full]
        : [];
    });
  }

  interface Site {
    readonly file: string;
    readonly line: number;
    readonly tag: string | null;
    readonly expected: 'node' | 'spring' | 'ambiguous';
  }

  const sites: Site[] = [];
  for (const file of sourceFiles(root)) {
    const text = readFileSync(file, 'utf8');
    if (!text.includes('HttpClient')) continue;
    const spring = text.includes('inject(INTERVIEW_API_BASE_URL)');
    const node = text.includes('inject(API_BASE_URL)');
    const expected = spring && node ? 'ambiguous' : spring ? 'spring' : 'node';
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const visit = (n: ts.Node): void => {
      if (
        ts.isCallExpression(n) &&
        ts.isPropertyAccessExpression(n.expression) &&
        VERBS.has(n.expression.name.text) &&
        ts.isPropertyAccessExpression(n.expression.expression) &&
        n.expression.expression.expression.kind === ts.SyntaxKind.ThisKeyword &&
        n.expression.expression.name.text === 'http'
      ) {
        const match = /apiContext\('(node|spring)'\)/.exec(n.getText(sf));
        sites.push({
          file: file
            .slice(root.length + 1)
            .split('\\')
            .join('/'),
          line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1,
          tag: match ? match[1] : null,
          expected
        });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }

  it('finds the HttpClient request sites (the scan itself works)', () => {
    // 25 until TopicQuizResourcesService moved to httpResource (checked by the httpResource scan below): 24 here + 1 there.
    expect(sites.length).toBeGreaterThanOrEqual(24);
  });

  it('every request carries an API_TARGET tag', () => {
    const untagged = sites
      .filter((s) => s.tag === null)
      .map((s) => `${s.file}:${s.line}`);
    expect(untagged).toEqual([]);
  });

  it('no file mixes the two backends (a tag could not be derived from its base URL token)', () => {
    const mixed = sites
      .filter((s) => s.expected === 'ambiguous')
      .map((s) => `${s.file}:${s.line}`);
    expect(mixed).toEqual([]);
  });

  it('each tag names the backend the file talks to (INTERVIEW_API_BASE_URL is spring, API_BASE_URL is node)', () => {
    const wrong = sites
      .filter((s) => s.tag !== null && s.tag !== s.expected)
      .map(
        (s) => `${s.file}:${s.line} tagged ${s.tag}, expected ${s.expected}`
      );
    expect(wrong).toEqual([]);
  });

  it('uses both targets', () => {
    expect(new Set(sites.map((s) => s.tag))).toEqual(
      new Set(['node', 'spring'])
    );
  });
});

/**
 * The same rule for `httpResource()`, which sends its requests through HttpClient too but never names `this.http`, so the scan above cannot
 * see it. A call to `httpResource(...)` or `httpResource.text(...)` (and the other sub-constructors) must carry `apiContext('node'|'spring')`
 * inside the call, matching the backend base URL the file injects. Scoped to those calls only; the HttpClient scan above is unchanged.
 */
describe('API_TARGET tagging of httpResource requests', () => {
  const root = join(process.cwd(), 'src', 'app');

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return sourceFiles(full);
      return /\.ts$/.test(entry.name) && !/\.spec\.ts$/.test(entry.name) ? [full] : [];
    });
  }

  interface Site {
    readonly file: string;
    readonly line: number;
    readonly tag: string | null;
    readonly expected: 'node' | 'spring' | 'ambiguous';
  }

  const isHttpResourceCall = (n: ts.CallExpression): boolean => {
    const callee = n.expression;
    if (ts.isIdentifier(callee)) return callee.text === 'httpResource';
    return (
      ts.isPropertyAccessExpression(callee) &&
      ts.isIdentifier(callee.expression) &&
      callee.expression.text === 'httpResource'
    );
  };

  const sites: Site[] = [];
  for (const file of sourceFiles(root)) {
    const text = readFileSync(file, 'utf8');
    if (!text.includes('httpResource')) continue;
    const spring = text.includes('inject(INTERVIEW_API_BASE_URL)');
    const node = text.includes('inject(API_BASE_URL)');
    const expected = spring && node ? 'ambiguous' : spring ? 'spring' : 'node';
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && isHttpResourceCall(n)) {
        const match = /apiContext\('(node|spring)'\)/.exec(n.getText(sf));
        sites.push({
          file: file
            .slice(root.length + 1)
            .split('\\')
            .join('/'),
          line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1,
          tag: match ? match[1] : null,
          expected
        });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }

  it('finds the httpResource request sites (the scan itself works)', () => {
    // TopicQuizResourcesService (node) and InterviewApiService.resultResource (spring).
    expect(sites.length).toBeGreaterThanOrEqual(2);
  });

  it('covers both targets', () => {
    expect(new Set(sites.map((s) => s.tag))).toEqual(new Set(['node', 'spring']));
  });

  it('every httpResource request carries an API_TARGET tag naming the backend the file talks to', () => {
    const problems = sites.flatMap((s) =>
      s.tag === null
        ? [`${s.file}:${s.line} is untagged`]
        : s.expected === 'ambiguous'
          ? [`${s.file}:${s.line} mixes both backends`]
          : s.tag !== s.expected
            ? [`${s.file}:${s.line} tagged ${s.tag}, expected ${s.expected}`]
            : []
    );
    expect(problems).toEqual([]);
  });
});
