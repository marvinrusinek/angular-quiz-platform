import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The GitHub Pages deployment path is named in two places that must agree:
 * the production `baseHref` (what the built app and its service worker are
 * served under) and the default URL the live service-worker verification
 * checks. Renaming the repository changes the path, and a half-updated pair
 * would verify the wrong site while the build points somewhere else.
 */
describe('deployment path', () => {
  const read = (file: string): string =>
    readFileSync(join(process.cwd(), file), 'utf8');

  const baseHref = (): string => {
    const angular = JSON.parse(read('angular.json'));
    const build = angular.projects.demo.architect.build;
    return build.configurations.production.baseHref as string;
  };

  it('the production base href is a single-segment path with both slashes', () => {
    expect(baseHref()).toMatch(/^\/[a-z0-9-]+\/$/);
  });

  it('the live verification script checks the same path the app is built for', () => {
    const script = read('scripts/verify-live-ngsw.js');
    const m = script.match(
      /process\.argv\[2\] \|\| '(https:\/\/[^']+)'/
    );

    expect(m).not.toBeNull();
    expect(new URL(m![1]).pathname + '/').toBe(baseHref());
  });
});
