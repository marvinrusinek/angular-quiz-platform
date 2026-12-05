import { routes } from './quiz-routing.routes';
import { interviewHistoryFragmentGuard } from '../features/interview/guards/interview-history-fragment-guard';
import { BackendInterviewResultGuard } from '../features/interview/guards/backend-interview-result-guard';

/**
 * Interview History and Interview Report are lazy-loaded. Only HOW the component is loaded changed: paths, order,
 * guards and `runGuardsAndResolvers` are as before, and the guards themselves stay eager (they run before the chunk is
 * fetched, so a refused URL never downloads the page).
 */
const LAZY = [
  { path: 'interview/history', component: 'InterviewHistoryComponent' },
  { path: 'interview/report/:sessionId', component: 'InterviewReportComponent' }
] as const;

describe('Interview History and Interview Report routes', () => {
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

  it('History keeps its fragment guard and re-runs it on every navigation', () => {
    const route = routes.find((r) => r.path === 'interview/history')!;
    expect(route.canActivate).toEqual([interviewHistoryFragmentGuard]);
    expect(route.runGuardsAndResolvers).toBe('always');
  });

  it('Report keeps the Results guard, so it stays exactly as fail-closed as Results', () => {
    const report = routes.find(
      (r) => r.path === 'interview/report/:sessionId'
    )!;
    const results = routes.find(
      (r) => r.path === 'interview/results/:sessionId'
    )!;
    expect(report.canActivate).toEqual([BackendInterviewResultGuard]);
    expect(report.canActivate).toEqual(results.canActivate);
  });

  it('keeps the route order: id-less report redirect right after the report route, History before History detail', () => {
    const paths = routes.map((r) => r.path);
    expect(paths.indexOf('interview/report')).toBe(
      paths.indexOf('interview/report/:sessionId') + 1
    );
    expect(paths.indexOf('interview/history')).toBeLessThan(
      paths.indexOf('interview/history/:id')
    );
    expect(routes.find((r) => r.path === 'interview/report')).toMatchObject({
      redirectTo: 'interview',
      pathMatch: 'full'
    });
  });

  it('leaves Results and Session guarded (they are lazy too since Phase 3C)', () => {
    for (const p of [
      'interview/session/:sessionId',
      'interview/results/:sessionId'
    ]) {
      const r = routes.find((x) => x.path === p)!;
      expect(r.canActivate?.length ?? 0).toBeGreaterThan(0);
    }
  });
});
