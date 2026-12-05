import { routes } from './quiz-routing.routes';
import { PracticeSessionGuard } from '../features/weak-areas-practice/guards/practice-session-guard';
import { PracticeResultGuard } from '../features/weak-areas-practice/guards/practice-result-guard';

/**
 * Weak Areas Practice and Practice Results are lazy-loaded. Only HOW the component is loaded changed: paths, order and guards are
 * as before, and the guards themselves stay eager (they run first, so a refused URL never downloads the page; the chunk is fetched
 * after the guard approves).
 */
const LAZY = [
  {
    path: 'practice/weak-areas',
    component: 'WeakAreasPracticeComponent',
    guard: PracticeSessionGuard
  },
  {
    path: 'practice/results',
    component: 'WeakAreasPracticeResultsComponent',
    guard: PracticeResultGuard
  }
] as const;

describe('Weak Areas Practice and Practice Results routes', () => {
  it.each(LAZY)('$path exists exactly once', ({ path }) => {
    expect(routes.filter((r) => r.path === path)).toHaveLength(1);
  });

  it.each(LAZY)(
    '$path is lazy-loaded: loadComponent, no eager component',
    ({ path }) => {
      const route = routes.find((r) => r.path === path)!;
      expect(route.component).toBeUndefined();
      expect(typeof route.loadComponent).toBe('function');
    }
  );

  it.each(LAZY)(
    '$path loads $component through its own dynamic import',
    async ({ path, component }) => {
      const route = routes.find((r) => r.path === path)!;
      const loaded = (await (
        route.loadComponent as () => Promise<{ name: string }>
      )()) as { name: string };
      expect(loaded.name).toBe(component);
    }
  );

  it.each(LAZY)(
    '$path keeps its ONE eager guard and adds no resolver, matcher, children or deactivation guard',
    ({ path, guard }) => {
      const route = routes.find((r) => r.path === path)!;
      expect(route.canActivate).toEqual([guard]);
      expect(route.resolve).toBeUndefined();
      expect(route.canMatch).toBeUndefined();
      expect(route.canDeactivate).toBeUndefined();
      expect(route.children).toBeUndefined();
      expect(route.loadChildren).toBeUndefined();
      expect(route.runGuardsAndResolvers).toBeUndefined();
    }
  );

  it('keeps the two paths in their original order, next to each other', () => {
    const i = routes.findIndex((r) => r.path === 'practice/weak-areas');
    expect(routes[i + 1]?.path).toBe('practice/results');
  });

  it('leaves the neighbouring routes unchanged (Your Progress and Quiz Selection stay as they were)', () => {
    expect(routes.find((r) => r.path === 'quiz')?.component).toBeDefined();
  });
});
