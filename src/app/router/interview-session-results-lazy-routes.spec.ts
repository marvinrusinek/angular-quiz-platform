import { routes } from './quiz-routing.routes';
import { BackendInterviewSessionGuard } from '../features/interview/guards/backend-interview-session-guard';
import { BackendInterviewResultGuard } from '../features/interview/guards/backend-interview-result-guard';

/**
 * Interview Session and Interview Results are lazy-loaded. Only HOW the component is loaded changed: paths, parameters,
 * order and guards are as before, and the guards themselves stay eager (they run first, so a refused URL never downloads
 * the page; the chunk is fetched after the guard approves).
 */
const LAZY = [
  {
    path: 'interview/session/:sessionId',
    component: 'InterviewSessionComponent',
    guard: BackendInterviewSessionGuard
  },
  {
    path: 'interview/results/:sessionId',
    component: 'InterviewResultsComponent',
    guard: BackendInterviewResultGuard
  }
] as const;

describe('Interview Session and Interview Results routes', () => {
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

  it('keeps the id-less legacy paths as redirects to the builder', () => {
    for (const p of ['interview/session', 'interview/results']) {
      expect(routes.find((r) => r.path === p)).toMatchObject({
        redirectTo: 'interview',
        pathMatch: 'full'
      });
    }
  });

  it('keeps the route order: session, id-less session redirect, results, id-less results redirect, report', () => {
    const paths = routes.map((r) => r.path);
    const order = [
      'interview/session/:sessionId',
      'interview/session',
      'interview/results/:sessionId',
      'interview/results',
      'interview/report/:sessionId'
    ].map((p) => paths.indexOf(p));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
  });
});
