import { TestBed } from '@angular/core/testing';
import type { CanActivateFn } from '@angular/router';

/**
 * Test support: runs a functional route guard inside the TestBed injection context, so a spec can call it the way the router does
 * (`inject()` works) while keeping its `guard.canActivate(route, state)` call sites. Not imported by application code.
 */
/** The result is `any` on purpose: each spec asserts on its own guard's concrete result (boolean, UrlTree or Promise of either). */
export function guardUnderTest(guard: CanActivateFn): {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  canActivate: (route?: unknown, state?: unknown) => any;
} {
  return {
    canActivate: (route = {}, state = {}) =>
      TestBed.runInInjectionContext(() => guard(route as never, state as never))
  };
}
