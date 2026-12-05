import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

/**
 * Path aliases (architecture restructuring, M1). One entry in tsconfig.json feeds the compiler, the Angular build (tsconfig.app.json
 * extends it), the spec build (tsconfig.spec.json extends it) and Jest (its moduleNameMapper is derived from the same entry), so the
 * aliases cannot drift between tools. StackBlitz runs `ng serve`, which reads the same tsconfig.
 */
describe('path aliases', () => {
  const root = process.cwd();
  const tsconfig = ts.readConfigFile(
    join(root, 'tsconfig.json'),
    ts.sys.readFile
  ).config;
  const paths = tsconfig.compilerOptions.paths as Record<string, string[]>;

  it('defines @core, @features and the existing @shared alias', () => {
    expect(paths['@core/*']).toEqual(['./src/app/core/*']);
    expect(paths['@features/*']).toEqual(['./src/app/features/*']);
    expect(paths['@shared/*']).toEqual(['./src/app/shared/*']);
  });

  it('uses no baseUrl (deprecated), so every alias is relative to tsconfig.json', () => {
    expect(tsconfig.compilerOptions.baseUrl).toBeUndefined();
  });

  it('is the one source for the app build, the spec build and Jest', () => {
    for (const file of ['tsconfig.app.json', 'tsconfig.spec.json']) {
      expect(
        ts.readConfigFile(join(root, file), ts.sys.readFile).config.extends
      ).toBe('./tsconfig.json');
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mapper = require(join(root, 'jest.config.js'))
      .moduleNameMapper as Record<string, string>;
    expect(mapper['^@core/(.*)$']).toBe('<rootDir>/src/app/core/$1');
    expect(mapper['^@features/(.*)$']).toBe('<rootDir>/src/app/features/$1');
    expect(mapper['^@shared/(.*)$']).toBe('<rootDir>/src/app/shared/$1');
  });

  it('the Angular build reads tsconfig.app.json (and so these aliases)', () => {
    const angular = JSON.parse(
      readFileSync(join(root, 'angular.json'), 'utf8')
    );
    expect(angular.projects.demo.architect.build.options.tsConfig).toBe(
      'tsconfig.app.json'
    );
  });

  it('keeps the TypeScript resolver and the Jest mapper in agreement for an existing @shared module', () => {
    const { options } = ts.convertCompilerOptionsFromJson(
      tsconfig.compilerOptions,
      root
    );
    const resolved = ts.resolveModuleName(
      '@shared/utils/focus-ring',
      join(root, 'src/app/x.ts'),
      { ...options, pathsBasePath: root },
      ts.sys
    );
    expect(
      resolved.resolvedModule?.resolvedFileName.split('\\').join('/')
    ).toMatch(/src\/app\/shared\/utils\/focus-ring\.ts$/);
  });
});
