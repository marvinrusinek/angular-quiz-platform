import { routes } from './quiz-routing.routes';
import { interviewHistoryFragmentGuard } from '../features/interview/guards/interview-history-fragment-guard';

const find = (path: string) => routes.find((r) => r.path === path);

describe('Interview insight routes', () => {
  it.each([
    ['interview/readiness', 'InterviewReadinessPageComponent'],
    ['interview/trends', 'InterviewTopicTrendsPageComponent']
  ])(
    '%s is lazy-loaded: loadComponent, no eager component',
    async (path, className) => {
      const route = find(path)!;
      expect(route).toBeDefined();
      expect(route.component).toBeUndefined();
      expect(typeof route.loadComponent).toBe('function');
      const loaded = (await (
        route.loadComponent as () => Promise<{ name: string }>
      )()) as {
        name: string;
      };
      expect(loaded.name).toBe(className);
    }
  );

  it('Interview History is lazy-loaded but still redirects old fragment links through its (eager) guard', () => {
    const route = find('interview/history')!;
    expect(typeof route.loadComponent).toBe('function');
    expect(route.component).toBeUndefined();
    expect(route.canActivate).toContain(interviewHistoryFragmentGuard);
  });

  it('keeps the per-attempt history route in place (now lazy-loaded; see interview-lazy-routes.spec.ts)', () => {
    expect(typeof find('interview/history/:id')?.loadComponent).toBe(
      'function'
    );
  });
});
