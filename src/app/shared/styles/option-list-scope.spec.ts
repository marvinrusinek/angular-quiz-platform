import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * TODO #73 guard: the shared option-list partial now stretches the native input over the whole option row. Its rules are GLOBAL (both consumers use
 * ViewEncapsulation.None), so they must only ever touch the option-list classes, and the Interview REVIEW screen (its own markup, no inputs) must never
 * pick them up or depend on the partial.
 */
const root = join(process.cwd(), 'src', 'app');
const read = (...p: string[]): string => readFileSync(join(root, ...p), 'utf8').replace(/\r\n/g, '\n');

describe('the shared option-list partial (TODO #73)', () => {
  const partial = read('shared', 'styles', '_option-list.scss');
  const stripped = partial.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('every top-level rule is about the option-list classes (a global input / label / ::before rule would leak into the whole app)', () => {
    const selectors = stripped
      .split('\n')
      .filter((line) => /^[.\[@]/.test(line) && /[{,]\s*$/.test(line))
      .map((line) => line.trim());
    expect(selectors.length).toBeGreaterThan(20);
    for (const s of selectors) expect(s).toMatch(/^(\.io-|\.visually-hidden|\[data-theme='dark'\] \.io-|\[data-theme='dark'\] \{|@media \(forced-colors: active\))/);
    expect(stripped).not.toMatch(/^input[\s,{[]/m);
    expect(stripped).not.toMatch(/^label[\s,{]/m);
    expect(stripped).not.toContain('.po-list');
  });

  it('stretches the native input over the row and draws the control with the label pseudo-elements (not extra elements, so no extra reading stops)', () => {
    expect(stripped).toMatch(/\.io-input \{[^}]*position: absolute;[^}]*opacity: 0;/);
    expect(stripped).toContain('.io-option::before');
    expect(stripped).toContain('.io-option::after');
    expect(stripped).toContain('@media (forced-colors: active)');
  });
});

describe('Interview Review is not touched by the option-list partial (TODO #73)', () => {
  const html = read('features', 'interview', 'components', 'interview-review', 'interview-review.component.html');
  const scss = read('features', 'interview', 'components', 'interview-review', 'interview-review.component.scss');

  it('uses its own rv-option markup: no io- classes, no option-list partial, no inputs', () => {
    expect(html).not.toMatch(/io-(option|input|text|list)/);
    expect(scss).not.toContain('option-list');
    expect(html).not.toMatch(/<input[\s>]/);
    expect(html).toContain('rv-option');
  });

  it('only the two answer-option components use the partial', () => {
    const consumers = [
      read('features', 'interview', 'components', 'interview-options', 'interview-options.component.scss'),
      read('features', 'weak-areas-practice', 'components', 'practice-options', 'practice-options.component.scss')
    ];
    for (const css of consumers) expect(css).toContain("@use '../../../../shared/styles/option-list';");
  });
});
