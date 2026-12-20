import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

/**
 * Architecture boundaries (restructuring, M2).
 *
 * The application is organised into feature AREAS plus app-wide infrastructure:
 *
 *   core          app-wide singletons and infrastructure (@core/*)
 *   shared        reusable UI, models and utilities (@shared/*)
 *   selection     Quiz Selection and its dashboard
 *   introduction  Topic Quiz introduction
 *   quiz-session     Topic Quiz session (question components, quiz state and flow, verdicts, timer, explanation)
 *   results       Topic Quiz results
 *   interview     Interview Mode
 *   practice      Weak Areas Practice
 *   certificates  Interview certificates
 *   progress      Your Progress, scores, achievements
 *
 * Rules (checked on the source imports of src/app; type-only imports are ignored, they are erased at build time):
 *   1. core and shared/ui never import a feature area.
 *   2. One feature may import another only along the documented, reasoned dependencies below (there are no other exceptions). Anything else is a NEW coupling:
 *      move the shared piece to @shared / @core, or add the dependency here with a reason.
 *
 * The classifier understands today's layout (feature code still lives under shared/services, components and containers) AND the planned
 * features/ folders, so these tests keep working as features move.
 */

const SRC = join(process.cwd(), 'src', 'app');

type Area =
  | 'core'
  | 'shared-ui'
  | 'shared'
  | 'app-shell'
  | 'selection'
  | 'introduction'
  | 'quiz-session'
  | 'results'
  | 'interview'
  | 'practice'
  | 'certificates'
  | 'progress';

const FEATURES: readonly Area[] = [
  'selection',
  'introduction',
  'quiz-session',
  'results',
  'interview',
  'practice',
  'certificates',
  'progress'
];
const isFeature = (a: Area): boolean => FEATURES.includes(a);

/** Path (relative to src/app, forward slashes) -> area. First match wins. */
export function areaOf(path: string): Area {
  const p = path.split('\\').join('/');
  // planned layout
  if (/^core\//.test(p)) return 'core';
  if (/^shared\/(ui|styles)\//.test(p)) return 'shared-ui';
  if (/^features\/quiz-selection\//.test(p)) return 'selection';
  if (/^features\/topic-quiz\/introduction\//.test(p)) return 'introduction';
  if (/^features\/topic-quiz\/session\//.test(p)) return 'quiz-session';
  if (/^features\/topic-quiz\/results\//.test(p)) return 'results';
  if (/^features\/interview\//.test(p)) return 'interview';
  if (/^features\/weak-areas-practice\//.test(p)) return 'practice';
  if (/^features\/certificates\//.test(p)) return 'certificates';
  if (/^features\/progress\//.test(p)) return 'progress';
  // today's layout
  if (/certificate/i.test(p)) return 'certificates';
  // reusable pieces that several features share are 'shared', not owned by the first feature that used them
  if (
    /^components\/code-snippet\/|^shared\/services\/features\/assessment\//.test(
      p
    )
  )
    return 'shared';
  // Your Progress owns the progress UI and the achievements / scores it aggregates
  if (
    /^components\/(performance-insights|progress-summary)\/|^shared\/services\/achievements\//.test(
      p
    )
  )
    return 'progress';
  if (
    /^containers\/quiz-selection|^components\/(dashboard-|quiz-card|quiz-search|quiz-sort|quiz-difficulty|recommended-next|difficulty-recommendation|achievements-summary)/.test(
      p
    )
  )
    return 'selection';
  if (/^containers\/introduction\//.test(p)) return 'introduction';
  if (
    /^containers\/(quiz\/|scoreboard)|^components\/(question|verdict-notice)|^shared\/services\/(features\/(qqc|shared-option|explanation|selection-message|feedback|quiz-content|answer|timer|verdict)|options|flow|state|data)\//.test(
      p
    )
  )
    return 'quiz-session';
  if (
    /^containers\/results|^components\/(achievement|quiz-fact)|^shared\/services\/features\/results/.test(
      p
    )
  )
    return 'results';
  if (
    /^containers\/interview|^components\/interview|^shared\/services\/(interview|features\/interview)/.test(
      p
    )
  )
    return 'interview';
  if (
    /^containers\/practice|^components\/practice|^shared\/services\/features\/practice/.test(
      p
    )
  )
    return 'practice';
  if (
    /^containers\/progress|^shared\/services\/(progress|features\/learning-path)/.test(
      p
    )
  )
    return 'progress';
  if (/^router\/|^app\./.test(p)) return 'app-shell';
  return 'shared';
}

/**
 * Module specifiers of a source file. By default only RUNTIME ones: type-only imports/exports (`import type`, `export type`) are skipped. With `includeTypeOnly` they
 * count too (TODO T2: a shared -> feature dependency is a coupling even when the import is erased at build time).
 */
export function specifiersOf(
  source: string,
  options: { includeTypeOnly?: boolean } = {}
): string[] {
  const out: string[] = [];
  const staticRe =
    /(?:^|\n)\s*(import|export)\s+(type\s+)?(?:[\w*${}\s,]+?\s+from\s+)?['"]([^'"]+)['"]/g;
  for (const m of source.matchAll(staticRe))
    if (!m[2] || options.includeTypeOnly) out.push(m[3]);
  for (const m of source.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g))
    out.push(m[1]);
  return out;
}

/** Resolve a specifier to a path relative to src/app, or null for packages / unresolvable ones. */
export function resolveSpecifier(
  spec: string,
  fromFile: string,
  fileExists: (abs: string) => boolean = existsSync
): string | null {
  let base: string;
  if (spec.startsWith('.')) base = resolve(dirname(fromFile), spec);
  else if (spec.startsWith('@shared/'))
    base = join(SRC, 'shared', spec.slice('@shared/'.length));
  else if (spec.startsWith('@core/'))
    base = join(SRC, 'core', spec.slice('@core/'.length));
  else if (spec.startsWith('@features/'))
    base = join(SRC, 'features', spec.slice('@features/'.length));
  else return null;
  for (const candidate of [`${base}.ts`, join(base, 'index.ts')])
    if (fileExists(candidate))
      return relative(SRC, candidate).split('\\').join('/');
  return null;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.ts$/.test(name) && !/\.spec\.ts$/.test(name) ? [full] : [];
  });
}

export interface Edge {
  from: string;
  to: string;
  fromArea: Area;
  toArea: Area;
}

function collectEdges(includeTypeOnly = false): Edge[] {
  const edges: Edge[] = [];
  for (const file of sourceFiles(SRC)) {
    const from = relative(SRC, file).split('\\').join('/');
    for (const spec of specifiersOf(readFileSync(file, 'utf8'), {
      includeTypeOnly
    })) {
      const to = resolveSpecifier(spec, file);
      if (to)
        edges.push({ from, to, fromArea: areaOf(from), toArea: areaOf(to) });
    }
  }
  return edges;
}

/**
 * The documented feature-to-feature dependencies. Each is a one-way "consumes" relationship that exists for a reason; anything not
 * listed is a new coupling and fails the test.
 */
export const ALLOWED_FEATURE_DEPENDENCIES: Record<string, readonly string[]> = {
  // Results shows the outcome of a quiz that Quiz Session produced, plus the progress it earned.
  results: ['quiz-session', 'progress'],
  // The Introduction starts a quiz.
  introduction: ['quiz-session'],
  // Quiz Selection reads progress, quiz state, interview history and certificate status for its dashboard cards, and launches Weak Areas.
  selection: ['progress', 'quiz-session', 'interview', 'certificates', 'practice'],
  // Weak Areas Practice reuses the quiz verdict machinery and reads progress history.
  practice: ['quiz-session', 'progress'],
  // Certificates are earned from Interview history and achievements.
  certificates: ['interview', 'progress'],
  // Progress aggregates Interview attempts and links to Weak Areas Practice. Its Achievements page shows the same achievements catalog the
  // Results screen shows, reusing that presentational component unchanged instead of copying it.
  progress: ['interview', 'practice', 'results'],
  // Interview Mode offers the certificate it can earn and records achievements.
  interview: ['certificates', 'progress']
};

/**
 * TODO T2: nothing under shared/ (shared/ui and shared/styles included) may depend on a feature area or on core, counting type-only imports. The four exceptions below
 * are the dependencies that exist today, all into the Topic Quiz verdict code that the shared utilities were written around. They are TEMPORARY: the folder
 * restructure (T8/T9) moves those utilities next to the verdict services, which removes every entry. Each entry is an exact "from -> to" pair (paths relative to src/app); an entry that
 * is no longer used fails the test, and any other shared -> feature / shared -> core edge fails it.
 */
export const TEMPORARY_SHARED_TO_FEATURE: readonly string[] = [
  'shared/utils/heading-inputs.ts -> features/topic-quiz/session/services/verdict/authorized-correctness.ts',
  'shared/utils/question-attempt.ts -> features/topic-quiz/session/services/verdict/authorized-correctness.ts',
  'shared/utils/question-attempt.ts -> features/topic-quiz/session/services/verdict/question-verdict.service.ts', // import type
  'shared/utils/verdict-notice.ts -> features/topic-quiz/session/services/verdict/question-verdict.types.ts' // import type
];

/**
 * "from -> to" for every edge that leaves shared/ for a feature or for core. The target is judged by where it LIVES (features/ or core/), not by areaOf():
 * the classifier also keeps today's legacy rules (for example any path containing "certificate" is the certificates area), which would misread shared models.
 */
export function sharedBoundaryViolations(edges: readonly Edge[]): string[] {
  return edges
    .filter(
      (e) =>
        e.from.startsWith('shared/') &&
        (e.to.startsWith('features/') || e.to.startsWith('core/'))
    )
    .map((e) => `${e.from} -> ${e.to}`);
}

/** Exceptions that no edge uses any more. */
export function staleExceptions(
  violations: readonly string[],
  exceptions: readonly string[]
): string[] {
  return exceptions.filter((x) => !violations.includes(x));
}

describe('architecture boundaries: classifier and resolver', () => {
  it("maps today's and the planned locations to the same areas", () => {
    expect(areaOf('features/topic-quiz/session/data/quiz.service.ts')).toBe(
      'quiz-session'
    );
    expect(areaOf('features/topic-quiz/session/data/quiz.service.ts')).toBe(
      'quiz-session'
    );
    expect(
      areaOf(
        'features/interview/pages/interview-session/interview-session.component.ts'
      )
    ).toBe('interview');
    expect(
      areaOf('features/interview/session/interview-session.component.ts')
    ).toBe('interview');
    expect(
      areaOf(
        'components/practice/practice-options/practice-options.component.ts'
      )
    ).toBe('practice');
    expect(
      areaOf('features/weak-areas-practice/practice-options.component.ts')
    ).toBe('practice');
    expect(
      areaOf('shared/services/interview/interview-certificate.service.ts')
    ).toBe('certificates');
    expect(areaOf('core/feedback/feedback-policy.service.ts')).toBe('core');
    expect(areaOf('directives/intro-exposed-text.directive.ts')).toBe('shared');
    expect(areaOf('shared/utils/focus-ring.ts')).toBe('shared');
    expect(areaOf('router/quiz-routing.routes.ts')).toBe('app-shell');
  });

  it('reads runtime specifiers only: static, re-export and dynamic imports count, type-only ones do not', () => {
    const src = [
      "import { A } from './a';",
      "import type { B } from './b';",
      "export { C } from './c';",
      "export type { D } from './d';",
      "import './side-effect';",
      "const x = import('./lazy');"
    ].join('\n');
    expect(specifiersOf(src).sort()).toEqual([
      './a',
      './c',
      './lazy',
      './side-effect'
    ]);
  });

  it('resolves relative and @alias specifiers and ignores packages', () => {
    const exists = (p: string): boolean =>
      p.split('\\').join('/').endsWith('/shared/utils/x.ts') ||
      p.split('\\').join('/').endsWith('/core/y/index.ts');
    expect(
      resolveSpecifier('@shared/utils/x', join(SRC, 'containers/a.ts'), exists)
    ).toBe('shared/utils/x.ts');
    expect(
      resolveSpecifier('@core/y', join(SRC, 'containers/a.ts'), exists)
    ).toBe('core/y/index.ts');
    expect(
      resolveSpecifier(
        '../shared/utils/x',
        join(SRC, 'containers/a.ts'),
        exists
      )
    ).toBe('shared/utils/x.ts');
    expect(
      resolveSpecifier('@angular/core', join(SRC, 'a.ts'), exists)
    ).toBeNull();
  });
});

describe('architecture boundaries: the application source', () => {
  const edges = collectEdges();

  it('scans a real tree (guards against the test passing because it found nothing)', () => {
    expect(edges.length).toBeGreaterThan(1500);
    expect(new Set(edges.map((e) => e.fromArea)).size).toBeGreaterThanOrEqual(
      8
    );
  });

  it('core and shared/ui never import a feature area', () => {
    const bad = edges.filter(
      (e) =>
        (e.fromArea === 'core' || e.fromArea === 'shared-ui') &&
        isFeature(e.toArea)
    );
    expect(bad.map((e) => `${e.from} -> ${e.to} (${e.toArea})`)).toEqual([]);
  });

  it('features depend on each other only along the documented dependencies', () => {
    const found = new Map<string, string[]>();
    for (const e of edges) {
      if (
        !isFeature(e.fromArea) ||
        !isFeature(e.toArea) ||
        e.fromArea === e.toArea
      )
        continue;
      if ((ALLOWED_FEATURE_DEPENDENCIES[e.fromArea] ?? []).includes(e.toArea))
        continue;
      const key = `${e.fromArea} -> ${e.toArea}`;
      (found.get(key) ?? found.set(key, []).get(key)!).push(
        `${e.from} -> ${e.to}`
      );
    }
    const report = [...found.entries()].map(
      ([k, v]) =>
        `${k}: ${v.slice(0, 3).join(' | ')}${v.length > 3 ? ` (+${v.length - 3} more)` : ''}`
    );
    expect(report).toEqual([]);
  });

  it('every documented dependency is still used (a stale entry would hide a future coupling)', () => {
    const used = new Set(
      edges
        .filter(
          (e) =>
            isFeature(e.fromArea) &&
            isFeature(e.toArea) &&
            e.fromArea !== e.toArea
        )
        .map((e) => `${e.fromArea} -> ${e.toArea}`)
    );
    const stale = Object.entries(ALLOWED_FEATURE_DEPENDENCIES).flatMap(
      ([from, tos]) =>
        tos
          .filter((to) => !used.has(`${from} -> ${to}`))
          .map((to) => `${from} -> ${to}`)
    );
    expect(stale).toEqual([]);
  });
});

describe('architecture boundaries: shared must not depend on features or core (TODO T2)', () => {
  const edge = (from: string, to: string): Edge => ({
    from,
    to,
    fromArea: areaOf(from),
    toArea: areaOf(to)
  });

  it('counts type-only imports for these rules, and only for them (the default is unchanged)', () => {
    const src = [
      "import { A } from './a';",
      "import type { B } from './b';",
      "export type { D } from './d';"
    ].join('\n');
    expect(specifiersOf(src)).toEqual(['./a']);
    expect(specifiersOf(src, { includeTypeOnly: true }).sort()).toEqual([
      './a',
      './b',
      './d'
    ]);
  });

  describe('negative controls (the rules really detect a violation)', () => {
    it('reports shared -> feature, including shared/ui', () => {
      expect(
        sharedBoundaryViolations([
          edge('shared/utils/new-util.ts', 'features/interview/services/x.ts'),
          edge('shared/ui/button.ts', 'features/progress/services/y.ts')
        ])
      ).toEqual([
        'shared/utils/new-util.ts -> features/interview/services/x.ts',
        'shared/ui/button.ts -> features/progress/services/y.ts'
      ]);
    });

    it('reports shared -> core, including shared/ui', () => {
      expect(
        sharedBoundaryViolations([
          edge('shared/utils/new-util.ts', 'core/routing/quiz-session-prefetch.ts'),
          edge('shared/ui/button.ts', 'core/feedback/feedback-policy.service.ts')
        ])
      ).toEqual([
        'shared/utils/new-util.ts -> core/routing/quiz-session-prefetch.ts',
        'shared/ui/button.ts -> core/feedback/feedback-policy.service.ts'
      ]);
    });

    it('allows the permitted directions (feature -> shared, feature -> core, core -> shared, shared -> shared)', () => {
      expect(
        sharedBoundaryViolations([
          edge('features/interview/a.ts', 'shared/utils/b.ts'),
          edge('features/interview/a.ts', 'core/tokens/c.ts'),
          edge('core/http/d.ts', 'shared/utils/e.ts'),
          edge('shared/utils/f.ts', 'shared/models/g.ts')
        ])
      ).toEqual([]);
    });

    it('a stale temporary exception is reported', () => {
      expect(
        staleExceptions(
          ['shared/utils/a.ts -> features/x/y.ts'],
          [
            'shared/utils/a.ts -> features/x/y.ts',
            'shared/utils/gone.ts -> features/x/z.ts'
          ]
        )
      ).toEqual(['shared/utils/gone.ts -> features/x/z.ts']);
    });
  });

  describe('the application source', () => {
    const violations = sharedBoundaryViolations(collectEdges(true));

    it('shared (including shared/ui) imports no feature area and no core, except the four recorded temporary exceptions', () => {
      expect(
        violations.filter((v) => !TEMPORARY_SHARED_TO_FEATURE.includes(v))
      ).toEqual([]);
    });

    it('every temporary exception is still used (a stale entry fails)', () => {
      expect(staleExceptions(violations, TEMPORARY_SHARED_TO_FEATURE)).toEqual(
        []
      );
    });

    it('records exactly four temporary exceptions', () => {
      expect(TEMPORARY_SHARED_TO_FEATURE).toHaveLength(4);
    });
  });
});
