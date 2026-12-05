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
 *   quiz-play     Topic Quiz play (question components, quiz state and flow, verdicts, timer, explanation)
 *   results       Topic Quiz results
 *   interview     Interview Mode
 *   practice      Weak Areas Practice
 *   certificates  Interview certificates
 *   progress      Your Progress, scores, achievements
 *
 * Rules (checked on the source imports of src/app; type-only imports are ignored, they are erased at build time):
 *   1. core and shared/ui never import a feature area.
 *   2. One feature may import another only along the documented, reasoned dependencies below. Anything else is a NEW coupling:
 *      move the shared piece to @shared / @core, or add the dependency here with a reason.
 *
 * The classifier understands today's layout (feature code still lives under shared/services, components and containers) AND the planned
 * features/ folders, so these tests keep working as features move.
 */

const SRC = join(process.cwd(), 'src', 'app');

type Area =
  | 'core' | 'shared-ui' | 'shared' | 'app-shell'
  | 'selection' | 'introduction' | 'quiz-play' | 'results' | 'interview' | 'practice' | 'certificates' | 'progress';

const FEATURES: readonly Area[] = ['selection', 'introduction', 'quiz-play', 'results', 'interview', 'practice', 'certificates', 'progress'];
const isFeature = (a: Area): boolean => FEATURES.includes(a);

/** Path (relative to src/app, forward slashes) -> area. First match wins. */
export function areaOf(path: string): Area {
  const p = path.split('\\').join('/');
  // planned layout
  if (/^core\//.test(p)) return 'core';
  if (/^shared\/(ui|styles)\//.test(p)) return 'shared-ui';
  if (/^features\/quiz-selection\//.test(p)) return 'selection';
  if (/^features\/topic-quiz\/introduction\//.test(p)) return 'introduction';
  if (/^features\/topic-quiz\/play\//.test(p)) return 'quiz-play';
  if (/^features\/topic-quiz\/results\//.test(p)) return 'results';
  if (/^features\/interview\//.test(p)) return 'interview';
  if (/^features\/weak-areas-practice\//.test(p)) return 'practice';
  if (/^features\/certificates\//.test(p)) return 'certificates';
  if (/^features\/progress\//.test(p)) return 'progress';
  // today's layout
  if (/certificate/i.test(p)) return 'certificates';
  // reusable pieces that several features share are 'shared', not owned by the first feature that used them
  if (/^components\/code-snippet\/|^shared\/services\/features\/assessment\//.test(p)) return 'shared';
  // Your Progress owns the progress UI and the achievements / scores it aggregates
  if (/^components\/(performance-insights|progress-summary)\/|^shared\/services\/achievements\//.test(p)) return 'progress';
  if (/^containers\/quiz-selection|^components\/(dashboard-|quiz-card|quiz-search|quiz-sort|quiz-difficulty|recommended-next|difficulty-recommendation|achievements-summary)/.test(p)) return 'selection';
  if (/^containers\/introduction\//.test(p)) return 'introduction';
  if (/^containers\/(quiz\/|scoreboard)|^components\/(question|verdict-notice)|^shared\/services\/(features\/(qqc|shared-option|explanation|selection-message|feedback|quiz-content|answer|timer|verdict)|options|flow|state|data)\//.test(p)) return 'quiz-play';
  if (/^containers\/results|^components\/(achievement|quiz-fact)|^shared\/services\/features\/results/.test(p)) return 'results';
  if (/^containers\/interview|^components\/interview|^shared\/services\/(interview|features\/interview)/.test(p)) return 'interview';
  if (/^containers\/practice|^components\/practice|^shared\/services\/features\/practice/.test(p)) return 'practice';
  if (/^containers\/progress|^shared\/services\/(progress|features\/learning-path)/.test(p)) return 'progress';
  if (/^router\/|^app\./.test(p)) return 'app-shell';
  return 'shared';
}

/** Runtime module specifiers of a source file (type-only imports/exports are skipped). */
export function specifiersOf(source: string): string[] {
  const out: string[] = [];
  const staticRe = /(?:^|\n)\s*(import|export)\s+(type\s+)?(?:[\w*${}\s,]+?\s+from\s+)?['"]([^'"]+)['"]/g;
  for (const m of source.matchAll(staticRe)) if (!m[2]) out.push(m[3]);
  for (const m of source.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push(m[1]);
  return out;
}

/** Resolve a specifier to a path relative to src/app, or null for packages / unresolvable ones. */
export function resolveSpecifier(spec: string, fromFile: string, fileExists: (abs: string) => boolean = existsSync): string | null {
  let base: string;
  if (spec.startsWith('.')) base = resolve(dirname(fromFile), spec);
  else if (spec.startsWith('@shared/')) base = join(SRC, 'shared', spec.slice('@shared/'.length));
  else if (spec.startsWith('@core/')) base = join(SRC, 'core', spec.slice('@core/'.length));
  else if (spec.startsWith('@features/')) base = join(SRC, 'features', spec.slice('@features/'.length));
  else return null;
  for (const candidate of [`${base}.ts`, join(base, 'index.ts')]) if (fileExists(candidate)) return relative(SRC, candidate).split('\\').join('/');
  return null;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.ts$/.test(name) && !/\.spec\.ts$/.test(name) ? [full] : [];
  });
}

interface Edge { from: string; to: string; fromArea: Area; toArea: Area }

function collectEdges(): Edge[] {
  const edges: Edge[] = [];
  for (const file of sourceFiles(SRC)) {
    const from = relative(SRC, file).split('\\').join('/');
    for (const spec of specifiersOf(readFileSync(file, 'utf8'))) {
      const to = resolveSpecifier(spec, file);
      if (to) edges.push({ from, to, fromArea: areaOf(from), toArea: areaOf(to) });
    }
  }
  return edges;
}

/**
 * The documented feature-to-feature dependencies. Each is a one-way "consumes" relationship that exists for a reason; anything not
 * listed is a new coupling and fails the test.
 */
export const ALLOWED_FEATURE_DEPENDENCIES: Record<string, readonly string[]> = {
  // Results shows the outcome of a quiz that Quiz Play produced, plus the progress it earned.
  results: ['quiz-play', 'progress'],
  // The Introduction starts a quiz.
  introduction: ['quiz-play'],
  // Quiz Selection reads progress, quiz state, interview history and certificate status for its dashboard cards, and launches Weak Areas.
  selection: ['progress', 'quiz-play', 'interview', 'certificates', 'practice'],
  // Weak Areas Practice reuses the quiz verdict machinery and reads progress history.
  practice: ['quiz-play', 'progress'],
  // Certificates are earned from Interview history and achievements.
  certificates: ['interview', 'progress'],
  // Progress aggregates Interview attempts and links to Weak Areas Practice.
  progress: ['interview', 'practice'],
  // Interview Mode offers the certificate it can earn and records achievements.
  interview: ['certificates', 'progress']
};

/**
 * Known leaks, tolerated ONLY until the migration step that fixes them (M3). Each is a module that lives in one feature but is used by
 * others; the fix is to move it to @core / @shared / its real owner. New entries must not be added.
 */
export const KNOWN_LEAKS_UNTIL_M3: readonly string[] = [
  'containers/introduction/intro-exposed-text.directive.ts', // shared accessibility directive (interview, results, selection use it)
  'shared/services/features/interview/feedback-policy.service.ts', // app-wide feedback policy (quiz-play uses it)
  'shared/services/features/results/completed-review-store.service.ts' // quiz data (quiz-play owns it)
];

describe('architecture boundaries: classifier and resolver', () => {
  it('maps today\'s and the planned locations to the same areas', () => {
    expect(areaOf('shared/services/data/quiz.service.ts')).toBe('quiz-play');
    expect(areaOf('features/topic-quiz/play/data/quiz.service.ts')).toBe('quiz-play');
    expect(areaOf('containers/interview/interview-session/interview-session.component.ts')).toBe('interview');
    expect(areaOf('features/interview/session/interview-session.component.ts')).toBe('interview');
    expect(areaOf('components/practice/practice-options/practice-options.component.ts')).toBe('practice');
    expect(areaOf('features/weak-areas-practice/practice-options.component.ts')).toBe('practice');
    expect(areaOf('shared/services/interview/interview-certificate.service.ts')).toBe('certificates');
    expect(areaOf('core/feedback/feedback-policy.service.ts')).toBe('core');
    expect(areaOf('shared/ui/intro-exposed-text.directive.ts')).toBe('shared-ui');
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
    expect(specifiersOf(src).sort()).toEqual(['./a', './c', './lazy', './side-effect']);
  });

  it('resolves relative and @alias specifiers and ignores packages', () => {
    const exists = (p: string): boolean => p.split('\\').join('/').endsWith('/shared/utils/x.ts') || p.split('\\').join('/').endsWith('/core/y/index.ts');
    expect(resolveSpecifier('@shared/utils/x', join(SRC, 'containers/a.ts'), exists)).toBe('shared/utils/x.ts');
    expect(resolveSpecifier('@core/y', join(SRC, 'containers/a.ts'), exists)).toBe('core/y/index.ts');
    expect(resolveSpecifier('../shared/utils/x', join(SRC, 'containers/a.ts'), exists)).toBe('shared/utils/x.ts');
    expect(resolveSpecifier('@angular/core', join(SRC, 'a.ts'), exists)).toBeNull();
  });
});

describe('architecture boundaries: the application source', () => {
  const edges = collectEdges();

  it('scans a real tree (guards against the test passing because it found nothing)', () => {
    expect(edges.length).toBeGreaterThan(1500);
    expect(new Set(edges.map((e) => e.fromArea)).size).toBeGreaterThanOrEqual(8);
  });

  it('core and shared/ui never import a feature area', () => {
    const bad = edges.filter((e) => (e.fromArea === 'core' || e.fromArea === 'shared-ui') && isFeature(e.toArea));
    expect(bad.map((e) => `${e.from} -> ${e.to} (${e.toArea})`)).toEqual([]);
  });

  it('features depend on each other only along the documented dependencies', () => {
    const found = new Map<string, string[]>();
    for (const e of edges) {
      if (!isFeature(e.fromArea) || !isFeature(e.toArea) || e.fromArea === e.toArea) continue;
      if ((ALLOWED_FEATURE_DEPENDENCIES[e.fromArea] ?? []).includes(e.toArea)) continue;
      if (KNOWN_LEAKS_UNTIL_M3.includes(e.to)) continue;
      const key = `${e.fromArea} -> ${e.toArea}`;
      (found.get(key) ?? found.set(key, []).get(key)!).push(`${e.from} -> ${e.to}`);
    }
    const report = [...found.entries()].map(([k, v]) => `${k}: ${v.slice(0, 3).join(' | ')}${v.length > 3 ? ` (+${v.length - 3} more)` : ''}`);
    expect(report).toEqual([]);
  });

  it('every known leak is still imported across features (delete an entry the moment its fix lands)', () => {
    const stillLeaking = new Set(edges.filter((e) => isFeature(e.fromArea) && isFeature(e.toArea) && e.fromArea !== e.toArea && KNOWN_LEAKS_UNTIL_M3.includes(e.to)).map((e) => e.to));
    expect([...KNOWN_LEAKS_UNTIL_M3].filter((m) => !stillLeaking.has(m))).toEqual([]);
  });

  it('every documented dependency is still used (a stale entry would hide a future coupling)', () => {
    const used = new Set(edges.filter((e) => isFeature(e.fromArea) && isFeature(e.toArea) && e.fromArea !== e.toArea).map((e) => `${e.fromArea} -> ${e.toArea}`));
    const stale = Object.entries(ALLOWED_FEATURE_DEPENDENCIES).flatMap(([from, tos]) => tos.filter((to) => !used.has(`${from} -> ${to}`)).map((to) => `${from} -> ${to}`));
    expect(stale).toEqual([]);
  });
});
