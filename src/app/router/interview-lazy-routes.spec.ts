import { routes } from './quiz-routing.routes';

/**
 * Interview Builder and Interview History Detail are lazy-loaded (each its own chunk, like Your Progress and the
 * Certificate pages). Only HOW the component is loaded changed: paths, parameters, order and (absent) guards are as before.
 */
const LAZY = [
  { path: 'interview', component: 'BuildYourInterviewComponent' },
  {
    path: 'interview/history/:id',
    component: 'InterviewHistoryDetailComponent'
  }
] as const;

describe('Interview Builder and History Detail routes', () => {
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
    '$path stays unguarded with no resolver, matcher or data',
    ({ path }) => {
      const route = routes.find((r) => r.path === path)!;
      expect(route.canActivate).toBeUndefined();
      expect(route.canMatch).toBeUndefined();
      expect(route.canDeactivate).toBeUndefined();
      expect(route.resolve).toBeUndefined();
      expect(route.data).toBeUndefined();
    }
  );

  it('keeps the History detail route after the History list and keeps the :id parameter', () => {
    const paths = routes.map((r) => r.path);
    expect(paths.indexOf('interview/history')).toBeGreaterThan(-1);
    expect(paths.indexOf('interview/history')).toBeLessThan(
      paths.indexOf('interview/history/:id')
    );
  });

  it('leaves the neighbouring routes as they were (session and results stay guarded; Readiness and Trends stay lazy)', () => {
    for (const p of [
      'interview/session/:sessionId',
      'interview/results/:sessionId'
    ]) {
      const r = routes.find((x) => x.path === p)!;
      expect(r.canActivate?.length ?? 0).toBeGreaterThan(0); // (both are lazy since Phase 3C; see interview-session-results-lazy-routes.spec.ts)
    }
    expect(
      typeof routes.find((r) => r.path === 'interview/readiness')!.loadComponent
    ).toBe('function');
    expect(
      typeof routes.find((r) => r.path === 'interview/trends')!.loadComponent
    ).toBe('function');
  });
});
